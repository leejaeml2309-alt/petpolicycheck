-- P1 (19/12/2026):
-- 1) petdesk_serpapi_fares: 18h server-side cache for Pet Desk Pro SerpApi Google Flights round-trip fares (protects 250/month free quota).
-- 2) petdesk_public_rt_fares: 12h server-side cache for Public Planner Aviasales/Travelpayouts round-trip airport-pair fares.
-- Both tables are service_role only (RLS enabled, no anon/authenticated access).

create table if not exists public.petdesk_serpapi_fares (
  key           text primary key,
  origin        text not null check (origin ~ '^[A-Z]{3}$'),
  destination   text not null check (destination ~ '^[A-Z]{3}$'),
  depart_date   text not null check (depart_date ~ '^\d{4}-\d{2}-\d{2}$'),
  return_date   text not null check (return_date ~ '^\d{4}-\d{2}-\d{2}$'),
  travel_class  integer not null check (travel_class in (1, 3, 4)),
  fetched_at    timestamptz not null default now(),
  status        text not null default 'ok' check (status in ('ok', 'error', 'empty')),
  search_url    text,
  fares         jsonb not null default '[]'::jsonb,
  constraint petdesk_serpapi_fares_arr check (jsonb_typeof(fares) = 'array')
);
create index if not exists petdesk_serpapi_fares_fetched on public.petdesk_serpapi_fares (fetched_at);
alter table public.petdesk_serpapi_fares enable row level security;
revoke all on public.petdesk_serpapi_fares from anon, authenticated;
grant select, insert, update, delete on public.petdesk_serpapi_fares to service_role;

create table if not exists public.petdesk_public_rt_fares (
  key           text primary key,
  origin        text not null check (origin ~ '^[A-Z]{3}$'),
  destination   text not null check (destination ~ '^[A-Z]{3}$'),
  depart_date   text not null,
  return_date   text not null,
  fetched_at    timestamptz not null default now(),
  status        text not null default 'ok' check (status in ('ok', 'error', 'empty')),
  fares         jsonb not null default '[]'::jsonb,
  constraint petdesk_public_rt_fares_arr check (jsonb_typeof(fares) = 'array')
);
create index if not exists petdesk_public_rt_fares_fetched on public.petdesk_public_rt_fares (fetched_at);
alter table public.petdesk_public_rt_fares enable row level security;
revoke all on public.petdesk_public_rt_fares from anon, authenticated;
grant select, insert, update, delete on public.petdesk_public_rt_fares to service_role;
