-- Migration: adds the Could-Have features (timer tracking, multi-currency) on top of
-- an already-applied supabase/schema.sql. Safe to run once against the existing database —
-- uses ADD COLUMN IF NOT EXISTS / CREATE TABLE IF NOT EXISTS / CREATE OR REPLACE so it's also
-- safe to re-run. Run in the Supabase SQL Editor.

-- ============================================================================
-- Multi-currency: currency column on clients and invoices
-- ============================================================================

alter table public.clients
  add column if not exists currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$');

alter table public.invoices
  add column if not exists currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$');

-- ============================================================================
-- Timer tracking: active_timers table + RLS
-- ============================================================================

create table if not exists public.active_timers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  description text,
  started_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id) -- one running timer per user
);

alter table public.active_timers enable row level security;

drop policy if exists "active_timers_owner_all" on public.active_timers;
create policy "active_timers_owner_all" on public.active_timers
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- generate_invoice(): replaced to also freeze the client's currency onto
-- the invoice (see supabase/schema.sql for the full function + comments).
-- ============================================================================

create or replace function public.generate_invoice(
  p_client_id uuid,
  p_entry_ids uuid[],
  p_invoice_number text,
  p_due_date date default null
)
returns public.invoices
language plpgsql
security invoker
as $$
declare
  v_user_id uuid := auth.uid();
  v_snapshot jsonb;
  v_total numeric(10, 2);
  v_currency text;
  v_invoice public.invoices;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  select c.currency into v_currency
  from public.clients c
  where c.id = p_client_id
    and c.user_id = v_user_id;

  if not found then
    raise exception 'Client not found';
  end if;

  with locked_entries as (
    select te.id, te.project_id, te.date, te.duration_minutes, te.description,
           p.name as project_name, p.billing_rate
    from public.time_entries te
    join public.projects p on p.id = te.project_id
    where te.id = any(p_entry_ids)
      and te.user_id = v_user_id
      and te.is_billed = false
      and p.client_id = p_client_id
    for update of te
  )
  select
    coalesce(jsonb_agg(jsonb_build_object(
      'time_entry_id', id,
      'project_id', project_id,
      'project_name', project_name,
      'date', date,
      'duration_minutes', duration_minutes,
      'description', description,
      'rate', billing_rate,
      'line_total', round((duration_minutes / 60.0) * billing_rate, 2)
    )), '[]'::jsonb),
    coalesce(sum(round((duration_minutes / 60.0) * billing_rate, 2)), 0)
  into v_snapshot, v_total
  from locked_entries;

  if jsonb_array_length(v_snapshot) = 0 then
    raise exception 'No eligible unbilled time entries for this client/selection';
  end if;

  insert into public.invoices (user_id, client_id, invoice_number, due_date, total_amount, currency, snapshot_json)
  values (v_user_id, p_client_id, p_invoice_number, p_due_date, v_total, v_currency, v_snapshot)
  returning * into v_invoice;

  update public.time_entries
  set is_billed = true, invoice_id = v_invoice.id
  where id = any(p_entry_ids)
    and user_id = v_user_id
    and is_billed = false;

  return v_invoice;
end;
$$;

-- ============================================================================
-- stop_timer(): converts a running timer into a time_entries row and removes
-- the active_timers row, in one transaction (see supabase/schema.sql for
-- the full function + comments).
-- ============================================================================

create or replace function public.stop_timer(
  p_timer_id uuid,
  p_duration_minutes int default null,
  p_description text default null
)
returns public.time_entries
language plpgsql
security invoker
as $$
declare
  v_user_id uuid := auth.uid();
  v_timer public.active_timers;
  v_duration int;
  v_entry public.time_entries;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_timer
  from public.active_timers
  where id = p_timer_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Timer not found';
  end if;

  if p_duration_minutes is not null then
    v_duration := p_duration_minutes;
  else
    v_duration := least(greatest(1, round(extract(epoch from (now() - v_timer.started_at)) / 60)::int), 1440);
  end if;

  if v_duration <= 0 or v_duration > 1440 then
    raise exception 'Duration must be between 1 minute and 24 hours';
  end if;

  insert into public.time_entries (user_id, project_id, date, duration_minutes, description)
  values (
    v_user_id,
    v_timer.project_id,
    (v_timer.started_at at time zone 'utc')::date,
    v_duration,
    coalesce(p_description, v_timer.description)
  )
  returning * into v_entry;

  delete from public.active_timers where id = v_timer.id;

  return v_entry;
end;
$$;
