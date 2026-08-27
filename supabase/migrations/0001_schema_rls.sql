-- Owner-scoped Row Level Security for the TRIP app's 6 tables, built for
-- Supabase's anonymous-auth pattern (no login UI — every request carries an
-- anonymous-but-authenticated session; see src/services/supabaseClient.js).
-- Safe to run more than once against an already-configured database: every
-- statement here is idempotent (adds/replaces rather than erroring on
-- "already exists"), so this also works as the single source of truth for
-- setting up a brand-new Supabase project from scratch.
--
-- BEFORE RUNNING:
--   1. Dashboard -> Authentication -> Sign In / Providers -> enable
--      "Allow anonymous sign-ins". Without this, signInAnonymously() fails
--      and every query below is denied (no auth.uid() to match against).
--   2. If `trips` already has rows from before owner_id existed, backfill
--      them with a real owner_id before/after this runs — the column is
--      NOT NULL and a fresh/empty table has no rows to worry about.

-- ============================================================
-- 1. Ownership column + supporting constraint
-- ============================================================

alter table public.trips
  add column if not exists owner_id uuid not null default auth.uid() references auth.users(id);

-- `add column if not exists` is a no-op if the column already existed from
-- an earlier attempt — which would silently skip its DEFAULT too. Re-stated
-- unconditionally so the default is always correct regardless of history.
alter table public.trips
  alter column owner_id set default auth.uid();

-- Lets insertSchedule() upsert-on-(trip_id, date) atomically instead of
-- racing a separate select-then-insert when two schedule adds for the same
-- brand-new date land close together.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'itinerary_days_trip_date_key' and conrelid = 'public.itinerary_days'::regclass
  ) then
    alter table public.itinerary_days add constraint itinerary_days_trip_date_key unique (trip_id, date);
  end if;
end $$;

-- ============================================================
-- 2. Grants — separate from and required alongside RLS below.
-- "permission denied for table X" (as opposed to a row-level-security
-- message, or SELECT silently returning 0 rows) means the role has no base
-- GRANT on the table at all; RLS is never even reached. Tables created via
-- raw SQL (not the Table Editor UI) don't get this automatically. Nothing
-- is granted to `anon` — every query in this app already waits for an
-- authenticated (albeit anonymous) session before it fires.
-- ============================================================

grant usage on schema public to authenticated;

grant select, insert, update, delete on public.trips to authenticated;
grant select, insert, update, delete on public.itinerary_days to authenticated;
grant select, insert, update, delete on public.schedules to authenticated;
grant select, insert, update, delete on public.places to authenticated;
grant select, insert, update, delete on public.expenses to authenticated;
grant select, insert, update, delete on public.checklist_items to authenticated;

-- Covers any serial/bigserial id columns' sequences (harmless no-op if the
-- tables use uuid ids instead, i.e. there are none).
grant usage, select on all sequences in schema public to authenticated;

-- ============================================================
-- 3. RLS — enable on all 6 tables, then drop *every* existing policy on
-- each (by name, whatever they're called, however many there are — not
-- just one we recognize) before recreating exactly the one intended
-- policy. A single leftover policy from earlier dashboard/SQL-editor
-- experimentation is enough to silently break this: an extra PERMISSIVE
-- policy widens access unexpectedly, and RESTRICTIVE policies AND with
-- everything else, so one bad one blocks every request regardless of what
-- the "real" policy says. Dropping the full set first closes that gap for
-- good instead of only removing a policy that happens to share our name.
-- ============================================================

alter table public.trips enable row level security;
alter table public.itinerary_days enable row level security;
alter table public.schedules enable row level security;
alter table public.places enable row level security;
alter table public.expenses enable row level security;
alter table public.checklist_items enable row level security;

do $$
declare
  pol record;
begin
  for pol in select policyname from pg_policies where schemaname = 'public' and tablename = 'trips'
  loop
    execute format('drop policy %I on public.trips', pol.policyname);
  end loop;
end $$;

create policy "trips_owner_all" on public.trips
  for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

do $$
declare
  pol record;
begin
  for pol in select policyname from pg_policies where schemaname = 'public' and tablename = 'itinerary_days'
  loop
    execute format('drop policy %I on public.itinerary_days', pol.policyname);
  end loop;
end $$;

create policy "itinerary_days_owner_all" on public.itinerary_days
  for all
  using (exists (select 1 from public.trips where trips.id = itinerary_days.trip_id and trips.owner_id = auth.uid()))
  with check (exists (select 1 from public.trips where trips.id = itinerary_days.trip_id and trips.owner_id = auth.uid()));

do $$
declare
  pol record;
begin
  for pol in select policyname from pg_policies where schemaname = 'public' and tablename = 'schedules'
  loop
    execute format('drop policy %I on public.schedules', pol.policyname);
  end loop;
end $$;

-- schedules has no trip_id directly — scoped through itinerary_days.
create policy "schedules_owner_all" on public.schedules
  for all
  using (
    exists (
      select 1 from public.itinerary_days
      join public.trips on trips.id = itinerary_days.trip_id
      where itinerary_days.id = schedules.day_id and trips.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.itinerary_days
      join public.trips on trips.id = itinerary_days.trip_id
      where itinerary_days.id = schedules.day_id and trips.owner_id = auth.uid()
    )
  );

do $$
declare
  pol record;
begin
  for pol in select policyname from pg_policies where schemaname = 'public' and tablename = 'places'
  loop
    execute format('drop policy %I on public.places', pol.policyname);
  end loop;
end $$;

create policy "places_owner_all" on public.places
  for all
  using (exists (select 1 from public.trips where trips.id = places.trip_id and trips.owner_id = auth.uid()))
  with check (exists (select 1 from public.trips where trips.id = places.trip_id and trips.owner_id = auth.uid()));

do $$
declare
  pol record;
begin
  for pol in select policyname from pg_policies where schemaname = 'public' and tablename = 'expenses'
  loop
    execute format('drop policy %I on public.expenses', pol.policyname);
  end loop;
end $$;

create policy "expenses_owner_all" on public.expenses
  for all
  using (exists (select 1 from public.trips where trips.id = expenses.trip_id and trips.owner_id = auth.uid()))
  with check (exists (select 1 from public.trips where trips.id = expenses.trip_id and trips.owner_id = auth.uid()));

do $$
declare
  pol record;
begin
  for pol in select policyname from pg_policies where schemaname = 'public' and tablename = 'checklist_items'
  loop
    execute format('drop policy %I on public.checklist_items', pol.policyname);
  end loop;
end $$;

create policy "checklist_items_owner_all" on public.checklist_items
  for all
  using (exists (select 1 from public.trips where trips.id = checklist_items.trip_id and trips.owner_id = auth.uid()))
  with check (exists (select 1 from public.trips where trips.id = checklist_items.trip_id and trips.owner_id = auth.uid()));

-- Verify afterward — every table should show exactly one row:
--   select tablename, policyname, cmd, permissive from pg_policies
--   where schemaname = 'public' order by tablename;
