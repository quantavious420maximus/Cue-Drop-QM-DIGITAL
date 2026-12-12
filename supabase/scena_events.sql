-- The tables behind the live data path (POST /api/ingest/events). Run once in the Supabase SQL editor; it is safe to run again.
--
-- Raw events do NOT go into the single JSON row of scena_store. They are appended here, one row each, and a trigger keeps the
-- per-minute and per-day aggregates the Event Control screen reads, so a reader never scans events.
--
-- The day totals turn at 06:00 on the wall clock of Bucharest (the trigger below). A database set up before that change cut the day at 06:00 UTC:
-- run this file again BEFORE the app that reads the days at 06:00 Bucharest goes live. Rows already counted keep the key they were given.
--
-- Access: the same lock as scena_store. The app reaches these tables with the anon key plus the secret header `x-scena-key`
-- (policy function public.scena_key_ok()), or with the service role key, which bypasses row level security.
--
-- DEPENDS ON public.scena_key_ok(): that function belongs to the existing scena_store setup, and its SQL is not in this repository.
-- The policies below only CALL it (insert and select pass when it returns true). If the function does not exist yet, this file creates
-- a stub that returns false, which keeps the tables closed to the anon key (only the service role works) until the real one is installed.
-- Running this file never replaces an existing scena_key_ok().

do $$
begin
  if to_regprocedure('public.scena_key_ok()') is null then
    create function public.scena_key_ok() returns boolean language sql stable as 'select false';
  end if;
end
$$;

-- 1. The events, append only. The primary key is the producer's event id: sending the same id again is a no-op
--    (PostgREST: `Prefer: resolution=ignore-duplicates`, which is `on conflict do nothing`).
--    No wristband, no consent hash and no person is ever stored: the app checks their form and drops them.
create table if not exists public.scena_events (
  id          text primary key,
  source      text not null,
  kind        text not null check (kind in ('gate_scan', 'payment', 'stock_move', 'location_ping', 'staff_checkin', 'staff_gate')),
  ts          timestamptz not null,
  ref         text not null,
  n           integer not null default 1 check (n >= 1),
  amount      bigint not null default 0,
  payload     jsonb not null default '{}'::jsonb,
  received_at timestamptz not null default now()
);

-- A database made before the accreditation scans (kind staff_gate) keeps the older constraint until this runs. Safe to run again.
alter table public.scena_events drop constraint if exists scena_events_kind_check;
alter table public.scena_events add constraint scena_events_kind_check check (kind in ('gate_scan', 'payment', 'stock_move', 'location_ping', 'staff_checkin', 'staff_gate'));

create index if not exists scena_events_received_idx on public.scena_events (received_at desc);
create index if not exists scena_events_source_received_idx on public.scena_events (source, received_at desc);
create index if not exists scena_events_ts_idx on public.scena_events (ts);

-- 2. Per minute: kind is the series (gate_in, gate_out, payment, stock_move, location_ping, staff_checkin, staff_in, staff_out), count is the sum of the
--    weights `n`, amount the sum of amount * n (bani for payments, units for stock moves).
create table if not exists public.scena_event_minutes (
  minute timestamptz not null,
  kind   text not null,
  ref    text not null,
  count  bigint not null default 0,
  amount bigint not null default 0,
  primary key (minute, kind, ref)
);

-- 3. Per festival day (the day turns at 06:00 on the app's wall clock, which is the UTC fields of the instant): the running totals
--    for "entered since opening" and the stock level, which would otherwise need every minute of the day.
create table if not exists public.scena_event_days (
  day    date   not null,
  kind   text   not null,
  ref    text   not null,
  count  bigint not null default 0,
  amount bigint not null default 0,
  primary key (day, kind, ref)
);

-- 4. Refused events, counted per minute, source and reason (no payload): the producers page shows the top reasons.
create table if not exists public.scena_event_rejects (
  minute timestamptz not null,
  source text   not null,
  reason text   not null,
  count  bigint not null default 0,
  primary key (minute, source, reason)
);

-- The aggregates are kept by the insert itself. The trigger runs as the function owner (security definer), so it can write the aggregate
-- tables even though the caller (the anon key) may only insert events. `after insert ... for each row` fires only for rows that really
-- went in: a duplicate id is skipped by `on conflict do nothing` before it, so a replayed batch changes no aggregate.
create or replace function public.scena_events_aggregate() returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  s text;
  m timestamptz;
  d date;
begin
  s := case when new.kind = 'gate_scan' then (case when new.payload->>'dir' = 'out' then 'gate_out' else 'gate_in' end)
            when new.kind = 'staff_gate' then (case when new.payload->>'dir' = 'out' then 'staff_out' else 'staff_in' end)
            else new.kind end;
  -- the demo emitter's events carry an epoch (payload.epoch): its aggregates are kept apart (gate_in.e7), so a screen counts only the current
  -- epoch of the demo and every real producer's events (which have none) stay as they are
  if new.payload ? 'epoch' then
    s := s || '.e' || (new.payload->>'epoch');
  end if;
  m := date_trunc('minute', new.ts);
  -- the festival day turns at 06:00 on the wall clock of Bucharest (summer and winter time), as dayKeyOf in the app does
  d := ((new.ts at time zone 'Europe/Bucharest') - interval '6 hours')::date;

  insert into public.scena_event_minutes as t (minute, kind, ref, count, amount)
  values (m, s, new.ref, new.n, new.amount * new.n)
  on conflict (minute, kind, ref) do update set count = t.count + excluded.count, amount = t.amount + excluded.amount;

  insert into public.scena_event_days as t (day, kind, ref, count, amount)
  values (d, s, new.ref, new.n, new.amount * new.n)
  on conflict (day, kind, ref) do update set count = t.count + excluded.count, amount = t.amount + excluded.amount;

  return new;
end
$$;

drop trigger if exists scena_events_aggregate on public.scena_events;
create trigger scena_events_aggregate
  after insert on public.scena_events
  for each row execute function public.scena_events_aggregate();

-- Counting a refusal needs an increment, which a plain upsert cannot do; a function can. It checks the same key as the policies.
create or replace function public.scena_note_reject(p_source text, p_reason text, p_n integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (
    public.scena_key_ok()
    or coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') = 'service_role'
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.scena_event_rejects as t (minute, source, reason, count)
  values (date_trunc('minute', now()), left(p_source, 32), left(p_reason, 48), greatest(p_n, 0))
  on conflict (minute, source, reason) do update set count = t.count + excluded.count;
end
$$;

revoke all on function public.scena_note_reject(text, text, integer) from public;
grant execute on function public.scena_note_reject(text, text, integer) to anon, authenticated, service_role;

-- Row level security: on everywhere. The events accept an insert and a select only when scena_key_ok() passes; the aggregates
-- accept a select only (they are written by the trigger). Updates and deletes have no policy, so they are refused to the anon key.
alter table public.scena_events enable row level security;
alter table public.scena_event_minutes enable row level security;
alter table public.scena_event_days enable row level security;
alter table public.scena_event_rejects enable row level security;

drop policy if exists scena_events_insert on public.scena_events;
create policy scena_events_insert on public.scena_events for insert to anon, authenticated with check (public.scena_key_ok());
drop policy if exists scena_events_select on public.scena_events;
create policy scena_events_select on public.scena_events for select to anon, authenticated using (public.scena_key_ok());

drop policy if exists scena_event_minutes_select on public.scena_event_minutes;
create policy scena_event_minutes_select on public.scena_event_minutes for select to anon, authenticated using (public.scena_key_ok());
drop policy if exists scena_event_days_select on public.scena_event_days;
create policy scena_event_days_select on public.scena_event_days for select to anon, authenticated using (public.scena_key_ok());
drop policy if exists scena_event_rejects_select on public.scena_event_rejects;
create policy scena_event_rejects_select on public.scena_event_rejects for select to anon, authenticated using (public.scena_key_ok());

revoke all on table public.scena_events, public.scena_event_minutes, public.scena_event_days, public.scena_event_rejects from anon, authenticated;
grant select, insert on table public.scena_events to anon, authenticated;
grant select on table public.scena_event_minutes, public.scena_event_days, public.scena_event_rejects to anon, authenticated;

-- Retention (demo: keep 7 days). Call it from a scheduled job, for example once a night with pg_cron:
--   select cron.schedule('scena-events-purge', '17 4 * * *', $$select public.scena_events_purge()$$);
-- Day totals are kept 35 days; they are a few hundred rows a day.
create or replace function public.scena_events_purge() returns void
language sql
security definer
set search_path = public
as $$
  delete from public.scena_events where ts < now() - interval '7 days';
  delete from public.scena_event_minutes where minute < now() - interval '7 days';
  delete from public.scena_event_rejects where minute < now() - interval '7 days';
  delete from public.scena_event_days where day < (now() - interval '35 days')::date;
$$;
revoke all on function public.scena_events_purge() from public, anon, authenticated;
