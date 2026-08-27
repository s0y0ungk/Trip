-- Read-only trip sharing. Adds a `trip_shares` table (one row per active
-- share link) and a single SECURITY DEFINER function, `get_shared_trip`,
-- that is the ONLY way a non-owner can read a shared trip's data.
--
-- Why not a plain RLS SELECT policy (e.g. `using (is_active = true)`) on
-- trip_shares/trips/etc. instead: RLS policies decide "can this row be
-- seen", not "did the client's query filter by the exact secret token" —
-- a USING clause has no visibility into query predicates. A policy like
-- `using (is_active = true)` would let ANY authenticated (even anonymous)
-- session run `select * from trip_shares` with no filter and read out
-- every other trip's share_token directly. Bearer-token-style secret links
-- can't be expressed safely as row-visibility rules, so this uses a
-- function instead: it looks up `share_token = p_token` as an exact match
-- internally (no way to enumerate), runs as SECURITY DEFINER (bypasses RLS
-- for its own internal reads), and is the only sanctioned path to shared
-- data. None of the existing 6 tables' RLS from 0001_schema_rls.sql is
-- touched by this file.

create extension if not exists pgcrypto;

-- ============================================================
-- 1. trip_shares table
-- ============================================================

create table if not exists public.trip_shares (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  share_token text unique not null,
  is_active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists trip_shares_trip_id_idx on public.trip_shares(trip_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.trip_shares to authenticated;

alter table public.trip_shares enable row level security;

do $$
declare
  pol record;
begin
  for pol in select policyname from pg_policies where schemaname = 'public' and tablename = 'trip_shares'
  loop
    execute format('drop policy %I on public.trip_shares', pol.policyname);
  end loop;
end $$;

-- Only the owning trip's owner can create/list/deactivate its share links.
-- Nobody else can read trip_shares directly, at all — the only way for a
-- non-owner to reach shared data is through get_shared_trip() below, which
-- requires knowing the exact token.
create policy "trip_shares_owner_all" on public.trip_shares
  for all
  using (exists (select 1 from public.trips where trips.id = trip_shares.trip_id and trips.owner_id = auth.uid()))
  with check (exists (select 1 from public.trips where trips.id = trip_shares.trip_id and trips.owner_id = auth.uid()));

-- ============================================================
-- 2. get_shared_trip(token) — the sole read-only entry point for viewers
-- ============================================================

create or replace function public.get_shared_trip(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trip_id uuid;
  v_is_active boolean;
begin
  select trip_id, is_active into v_trip_id, v_is_active
  from public.trip_shares
  where share_token = p_token
  limit 1;

  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  if not v_is_active then
    return jsonb_build_object('status', 'inactive');
  end if;

  return jsonb_build_object(
    'status', 'ok',
    'trip', (select to_jsonb(t) - 'owner_id' from public.trips t where t.id = v_trip_id),
    'itineraryDays', (select coalesce(jsonb_agg(to_jsonb(d)), '[]'::jsonb) from public.itinerary_days d where d.trip_id = v_trip_id),
    'schedules', (
      select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb)
      from public.schedules s
      join public.itinerary_days d on d.id = s.day_id
      where d.trip_id = v_trip_id
    ),
    'places', (select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb) from public.places p where p.trip_id = v_trip_id),
    'expenses', (select coalesce(jsonb_agg(to_jsonb(e)), '[]'::jsonb) from public.expenses e where e.trip_id = v_trip_id),
    'checklistItems', (select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb) from public.checklist_items c where c.trip_id = v_trip_id)
  );
end;
$$;

-- Postgres functions are executable by PUBLIC by default — revoke that and
-- grant only to `authenticated` (this app always establishes an anonymous
-- *authenticated* session before any Supabase call; see supabaseClient.js).
revoke all on function public.get_shared_trip(text) from public;
grant execute on function public.get_shared_trip(text) to authenticated;
