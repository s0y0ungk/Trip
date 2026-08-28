-- Links checklist_items and expenses back to the schedule that created them
-- (itinerary "일정 추가/수정" modal's optional 준비물/경비 sub-forms), so
-- that flow can update-in-place / delete-removed / insert-new instead of
-- accumulating duplicate rows every time a schedule is edited.
--
-- Nullable and ON DELETE SET NULL on purpose: deleting a schedule must never
-- silently delete a prep item or expense the user already relies on in the
-- 준비물/경비 tabs — it only unlinks it (becomes an ordinary standalone item
-- there), matching this app's existing conservative stance of never
-- cascading a delete across tables. Safe to run more than once — every
-- statement below is idempotent.
--
-- No RLS changes needed: checklist_items_owner_all / expenses_owner_all
-- (see 0001_schema_rls.sql) already scope access via trip_id ->
-- trips.owner_id, which this new nullable column doesn't affect.

alter table public.checklist_items
  add column if not exists schedule_id uuid references public.schedules(id) on delete set null;

alter table public.expenses
  add column if not exists schedule_id uuid references public.schedules(id) on delete set null;

create index if not exists checklist_items_schedule_id_idx on public.checklist_items(schedule_id);
create index if not exists expenses_schedule_id_idx on public.expenses(schedule_id);
