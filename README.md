# Tickmint

Freelancer Time & Invoice Tracker — track billable hours across clients and projects, watch
earnings on a dashboard, and generate accurate, PDF-exportable invoices directly from tracked
time. Built as the CSCD 602 Advanced Software Engineering individual project (see
`SRS_Tickmint.md` and `System_Design_Tickmint.md` in the parent folder).

## Features

- **Auth** — email + password via Supabase Auth; session cookie refreshed by `src/proxy.ts`,
  which also gates the app (unauthenticated users are redirected to `/login`)
- **Clients** — full CRUD with name, email, company, default billing rate
- **Projects** — full CRUD, each linked to one client, with own billing rate and active/archived status
- **Time entries** — log date, duration, and notes against a project; edit and delete; `is_billed` flag tracks invoicing
- **Timer tracking** — start a timer from the projects or time-entries page; a live pill in the
  header shows elapsed time; stopping converts it into a time entry in one DB transaction
  (`stop_timer()`), with duration editable before saving
- **Invoices** — select a client + unbilled entries, preview line items, then generate. A Postgres
  function (`generate_invoice`) freezes a **snapshot** of line items/rates into `snapshot_json`,
  marks the entries billed, and inserts the invoice **in one transaction** — later rate changes
  never alter issued invoices and entries can never be double-billed
- **PDF export** — client-side rendering with `@react-pdf/renderer` (no headless browser,
  no serverless size/timeout concerns)
- **Dashboard** — total hours, earnings, unbilled amount, charts by client and project,
  filterable by client/project/date range
- **Security** — row-level security on every table (`auth.uid() = user_id`); all input validated
  with Zod on client and server

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) + TypeScript |
| Styling | Tailwind CSS 4 + shadcn/ui (Base UI primitives) |
| Auth / DB | Supabase (Auth + Postgres + Row-Level Security) |
| Forms | React Hook Form + Zod |
| Charts | Recharts |
| PDF | @react-pdf/renderer |
| Deployment | Vercel (app) + Supabase Cloud (DB/Auth) |

## Project structure

```
src/
  app/
    login/  register/          # auth pages
    (app)/                     # authenticated area (gated by proxy.ts)
      dashboard/  clients/  projects/  time-entries/
      invoices/  invoices/new/  invoices/[id]/
  components/
    layout/                    # auth shell, sidebar, page header, empty state
    dashboard/ clients/ projects/ time-entries/ invoices/
    ui/                        # shadcn/ui primitives
  lib/
    actions/                   # server actions (auth, clients, projects, time-entries, invoices)
    supabase/                  # browser + server clients
    validation/                # Zod schemas
  proxy.ts                     # session refresh + auth gate (Next.js 16's middleware)
supabase/
  schema.sql                   # tables, RLS policies, generate_invoice() function
```

## Getting started

**Prerequisites:** Node.js 20.19+ (22.x recommended), npm, and a Supabase project.

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.local.example .env.local
   ```
   Fill in both values from your Supabase project: **Project Settings → API**.
   Use the bare project URL (no `/rest/v1/` suffix).

3. **Apply the database schema**
   Open your Supabase project → **SQL Editor** → paste the contents of `supabase/schema.sql`
   → Run. This creates the tables, indexes, RLS policies, and the `generate_invoice()` function.
   (Re-running is safe — the function uses `create or replace`; tables are `create table`, so
   run it only on a fresh database or drop tables first.)

4. **Run the dev server**
   ```bash
   npm run dev
   ```
   Open http://localhost:3000 and register an account.

> **Note on account registration:** Supabase enables email confirmation by default, so new
> signups must click the emailed confirmation link before logging in. On the free tier the
> built-in mailer is rate-limited (~2–3 emails/hour) — if the email doesn't arrive, confirm the
> user manually: **Authentication → Users → ⋮ → Confirm user**. For local development you can
> also disable **Authentication → Sign In / Providers → Email → Confirm email**.

## Database schema

| Table | Purpose |
|---|---|
| `clients` | name, email, company, default_rate |
| `projects` | linked to a client, billing_rate, status |
| `time_entries` | date, duration_minutes, description, is_billed, invoice_id |
| `active_timers` | one running timer per user, project_id, started_at |
| `invoices` | invoice_number, issue/due dates, status, total_amount, snapshot_json |

All tables are scoped per user with RLS (`auth.uid() = user_id`) and cascade/restrict foreign
keys per the ER diagram in `System_Design_Tickmint.md`. Invoices reference a frozen JSON
snapshot of their line items — see the schema comments for the integrity rationale.

## Deploying to Vercel

1. Push this repo to GitHub and import it in Vercel (or use the Vercel CLI).
2. Add the same two environment variables (`NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`) under **Project → Settings → Environment Variables**.
3. The database already lives in Supabase Cloud — no migration step on deploy, just make sure
   `schema.sql` has been applied there.
4. Deploy and verify the public URL: register → log in → create data → generate an invoice PDF.
   The app must remain publicly accessible during the grading window (NFR4).

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the dev server (Turbopack) |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
