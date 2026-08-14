-- Tickmint database schema
-- Run in the Supabase SQL editor (or via `supabase db push`) against a fresh project.
-- Implements the ER diagram in System_Design_Tickmint.md and the FR7/NFR6 invoice-snapshot
-- integrity rule from SRS_Tickmint.md.

-- ============================================================================
-- Tables
-- ============================================================================

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  email text not null,
  company text,
  default_rate numeric(10, 2) not null default 0 check (default_rate >= 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  name text not null,
  billing_rate numeric(10, 2) not null default 0 check (billing_rate >= 0),
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now()
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete restrict,
  invoice_number text not null,
  issue_date date not null default current_date,
  due_date date,
  status text not null default 'issued' check (status in ('issued', 'paid', 'void')),
  total_amount numeric(10, 2) not null default 0 check (total_amount >= 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  snapshot_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, invoice_number)
);

create table public.time_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  invoice_id uuid references public.invoices (id) on delete set null,
  date date not null,
  duration_minutes int not null check (duration_minutes > 0),
  description text,
  is_billed boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.active_timers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  description text,
  started_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id) -- one running timer per user
);

create index time_entries_project_id_idx on public.time_entries (project_id);
create index time_entries_unbilled_idx on public.time_entries (user_id, is_billed) where is_billed = false;
create index projects_client_id_idx on public.projects (client_id);
create index invoices_client_id_idx on public.invoices (client_id);

-- ============================================================================
-- Row-Level Security (NFR2 — auth.uid() = user_id on every table)
-- ============================================================================

alter table public.clients enable row level security;
alter table public.projects enable row level security;
alter table public.time_entries enable row level security;
alter table public.invoices enable row level security;
alter table public.active_timers enable row level security;

create policy "clients_owner_all" on public.clients
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "projects_owner_all" on public.projects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "time_entries_owner_all" on public.time_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "invoices_owner_all" on public.invoices
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "active_timers_owner_all" on public.active_timers
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- Invoice generation (FR7 / NFR6 / TD1)
--
-- Resolves TD1 from System_Design_Tickmint.md: the invoice insert and the
-- time_entries update happen inside one Postgres function, so a mid-flight
-- failure can never leave entries marked billed without a matching invoice.
-- SECURITY INVOKER means it runs as the calling user, so RLS above still
-- applies — this function does not bypass row-level security.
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

  -- Freeze the client's currency on the invoice so later currency edits on
  -- the client never retroactively change an issued invoice.
  select c.currency into v_currency
  from public.clients c
  where c.id = p_client_id
    and c.user_id = v_user_id;

  if not found then
    raise exception 'Client not found';
  end if;

  -- Build the frozen snapshot from current project rates, locking the rows
  -- so a concurrent rate change or double-generation can't race this read.
  -- The lock (FOR UPDATE) has to sit in its own non-aggregate query — Postgres
  -- rejects FOR UPDATE combined with aggregate functions in the same SELECT —
  -- so it's isolated in this CTE and the aggregation reads from that result.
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
-- Timer tracking (Could-Have 1)
--
-- Stopping a running timer converts it into a time_entries row and removes the
-- active_timers row. Like generate_invoice above, both steps happen inside one
-- function call so a mid-flight failure can never leave a timer running while
-- its entry was already created (which would double-count the time).
-- SECURITY INVOKER → RLS still applies.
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

  -- Lock the timer row so a double-clicked stop can't create two entries.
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
    -- Timers running for more than a day are treated as abandoned and
    -- clamped to 24 hours (matches the UI's max entry duration).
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
