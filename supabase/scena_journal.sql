-- The table the oldest events of the journal are moved to (CTO audit, item 11). Run it in the Supabase SQL editor; it is safe to run again, any number of times.
--
-- Until now the journal lived inside the one JSON row of scena_store, grew with every action and travelled with every write. From now on the app keeps the
-- newest 5000 events in that row and copies the older ones here, in batches, one row per event, before it leaves them out of the row. An event is therefore
-- always in the row or in this table, never in neither. Nothing else moves: every other collection stays in the row.
--
-- The table is append only. There is no update and no delete, for anybody: the grants and the policies below allow select and insert and nothing else.
-- A reset or a "bring back" does not delete rows here either: the row of scena_store names the generation (`gen`) its journal belongs to, and after a
-- reset or a restore it names a new one, so the rows of the old generation stay and are never read again.
--
-- Access: the same lock as scena_store and scena_events. The app reaches this table with the service role key, which bypasses row level security,
-- or with the anon key plus the secret header `x-scena-key` (the policy function public.scena_key_ok()).
--
-- DEPENDS ON public.scena_key_ok(), exactly as scena_events.sql does (see the note there). If it does not exist yet, this file creates a stub that returns
-- false, which keeps the table closed to the anon key (only the service role works). Running this file never replaces an existing scena_key_ok().
--
-- ORDER OF THE DEPLOY (the app works in either order; this one is the calm one):
--   1. Run this file once. The running app does not know the table yet and ignores it.
--   2. Deploy the app. It starts on the row exactly as it is (with the journal inside) and moves nothing until the journal passes 5500 events.
--   If the app is deployed first, it works too: its first attempt to move events finds no table, marks it on /regie/stare, keeps the journal in the row,
--   and tries again a minute later, until this file has been run.

do $$
begin
  if to_regprocedure('public.scena_key_ok()') is null then
    create function public.scena_key_ok() returns boolean language sql stable as 'select false';
  end if;
end
$$;

-- 1. The events. `store_row` is the row of scena_store the journal belongs to (SCENA_STORE_ROW: `main`, `stage`, `jury`), `gen` the generation (see above;
--    0 is kept for the copy made by step 3 below, which the app never reads), `seq` the event's own number, which is the order of the journal, and `id` the
--    event's id. The same event sent twice is the same key and is ignored (PostgREST: `Prefer: resolution=ignore-duplicates`, which is `on conflict do nothing`).
create table if not exists public.scena_journal (
  store_row   text        not null,
  gen         bigint      not null,
  seq         bigint      not null,
  id          text        not null,
  event       jsonb       not null,
  archived_at timestamptz not null default now(),
  primary key (store_row, gen, id)
);

create index if not exists scena_journal_order_idx on public.scena_journal (store_row, gen, seq, id);

-- 2. Row level security on, and the same lock as the events: a select and an insert pass only when scena_key_ok() does. Updates and deletes have no policy
--    and no grant, so they are refused to the anon key; the service role bypasses the policies, and the app never sends an update or a delete.
alter table public.scena_journal enable row level security;

drop policy if exists scena_journal_insert on public.scena_journal;
create policy scena_journal_insert on public.scena_journal for insert to anon, authenticated with check (public.scena_key_ok());
drop policy if exists scena_journal_select on public.scena_journal;
create policy scena_journal_select on public.scena_journal for select to anon, authenticated using (public.scena_key_ok());

revoke all on table public.scena_journal from anon, authenticated;
grant select, insert on table public.scena_journal to anon, authenticated;

-- 3. The one-off copy. It puts every event that is in the journal of a row of scena_store into this table, under generation 0, as a second copy made before
--    the app starts moving events by itself. It changes nothing in scena_store (the row keeps its journal), the app never reads generation 0, and a second
--    run inserts nothing new (`on conflict do nothing`). It is optional: the app does not need it. It is there so that, whatever happens to the cut, the whole
--    journal as it was before the first one exists twice. The copies of "Pornește de la zero" (rows `backup:...`) are left out.
insert into public.scena_journal (store_row, gen, seq, id, event)
select s.id,
       0,
       case when (e.value ->> 'seq') ~ '^[0-9]{1,15}$' then (e.value ->> 'seq')::bigint else e.ord end,
       e.value ->> 'id',
       e.value
from public.scena_store s
cross join lateral jsonb_array_elements(case when jsonb_typeof(s.data -> 'journal') = 'array' then s.data -> 'journal' else '[]'::jsonb end) with ordinality as e(value, ord)
where s.id not like 'backup:%'
  and (e.value ->> 'id') is not null
on conflict do nothing;

-- ROLLBACK (written, not run anywhere: read it twice before using it; only if the app is taken back to a build that does not know this table, and only if events were moved: `select count(*) from public.scena_journal where gen > 0`).
-- The older build reads the row as it is, so it shows only the newest events until the moved ones are put back. Put them back while no one is using the stage,
-- one row at a time (replace 'main' with the row name). It is not run by this file. It puts the moved events in front of the ones in the row, drops the two
-- counters that describe the archive and raises the version, so a copy of the app that holds the old version reloads. Check the `gen` first:
--   select (data -> 'collections' -> 'counters') from public.scena_store where id = 'main';   -- look for ["journal_gen", <n>]
-- then, with that number:
--   update public.scena_store s
--      set version = s.version + 1,
--          data = jsonb_set(
--                   jsonb_set(s.data, '{journal}', coalesce((select jsonb_agg(j.event order by j.seq, j.id) from public.scena_journal j where j.store_row = s.id and j.gen = <n> and not exists (select 1 from jsonb_array_elements(s.data -> 'journal') r where r ->> 'id' = j.id)), '[]'::jsonb) || (s.data -> 'journal')),
--                   '{collections,counters}',
--                   coalesce((select jsonb_agg(c) from jsonb_array_elements(s.data -> 'collections' -> 'counters') c where c ->> 0 not in ('journal_gen', 'journal_archived')), '[]'::jsonb))
--    where s.id = 'main';
-- The rows of this table stay where they are (append only); a later deploy of the new app starts a new generation by itself.
