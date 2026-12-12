-- The table behind SCENA_STORE=supabase: one row holds the whole demo state as a snapshot.
-- Run this once in the Supabase SQL editor of the project.

create table if not exists public.scena_store (
  id text primary key,
  version bigint not null,
  data jsonb not null
);

-- Row level security on and no policy at all: the public (anon) and signed-in keys can read and write nothing.
-- Only the service role key, which the server keeps in SUPABASE_SERVICE_ROLE_KEY, bypasses it.
alter table public.scena_store enable row level security;
alter table public.scena_store force row level security;

-- No grants for the browser-facing roles, as a second lock.
revoke all on table public.scena_store from anon, authenticated;
