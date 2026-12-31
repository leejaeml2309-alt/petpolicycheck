-- 01/01/2027 (Marc, 06:36): public.petdesk_ignav_fares = 12 h shared server-side cache for the public planner
-- live round-trip fares from Ignav (action live-fare of the petdesk Edge Function).
-- NOT APPLIED. Apply only after Marc's GO, together with the Edge Function secret IGNAV_API_KEY.
-- Service role only (RLS enabled, no anon/authenticated access).

create table if not exists public.petdesk_ignav_fares (
  key           text primary key,
  origin        text not null check (origin ~ '^[A-Z]{3}$'),
  destination   text not null check (destination ~ '^[A-Z]{3}$'),
  depart_date   text not null check (depart_date ~ '^\d{4}-\d{2}-\d{2}$'),
  return_date   text not null check (return_date ~ '^\d{4}-\d{2}-\d{2}$'),
  cabin_class   text not null default 'economy' check (cabin_class in ('economy', 'premium_economy', 'business', 'first')),
  fetched_at    timestamptz not null default now(),
  observed_at   timestamptz,
  status        text not null default 'ok' check (status in ('ok', 'error', 'empty')),
  fares         jsonb not null default '[]'::jsonb,
  suspended     jsonb not null default '[]'::jsonb,
  constraint petdesk_ignav_fares_arr check (jsonb_typeof(fares) = 'array'),
  constraint petdesk_ignav_fares_susp check (jsonb_typeof(suspended) = 'array')
);
create index if not exists petdesk_ignav_fares_fetched on public.petdesk_ignav_fares (fetched_at);
alter table public.petdesk_ignav_fares enable row level security;
revoke all on public.petdesk_ignav_fares from anon, authenticated;
grant select, insert, update, delete on public.petdesk_ignav_fares to service_role;
