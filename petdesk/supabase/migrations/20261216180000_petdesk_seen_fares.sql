-- Pet Desk / planner: cache of RECENTLY SEEN flight prices (Aviasales / Travelpayouts Data API), one row per
-- departure airport x destination country x month ("any" = upcoming dates). Written and read ONLY by the petdesk function
-- (service_role). No secret in this file. Daily refresh: petdesk/sql/seen_fares_cron.sql (pg_cron + pg_net).
create table if not exists public.petdesk_seen_fares (
  key         text primary key,                 -- "<ORIGIN>|<COUNTRY>|<YYYY-MM or any>"
  origin      text not null check (origin ~ '^[A-Z]{3}$'),
  country     text not null check (country ~ '^[A-Z]{2}$'),
  month       text not null check (month = 'any' or month ~ '^\d{4}-\d{2}$'),
  fetched_at  timestamptz not null default now(),
  accessed_at timestamptz not null default now(),
  status      text not null default 'ok' check (status in ('ok','error')),
  fares       jsonb not null default '[]'::jsonb, -- cheapest seen price per airline: [{airline_iata, price, currency, departure_at, transfers, collected_at, url, ...}]
  constraint petdesk_seen_fares_arr check (jsonb_typeof(fares) = 'array')
);
create index if not exists petdesk_seen_fares_fetched on public.petdesk_seen_fares (fetched_at);
alter table public.petdesk_seen_fares enable row level security;   -- no policy: anon/authenticated cannot read or write
revoke all on public.petdesk_seen_fares from anon, authenticated;
grant select, insert, update, delete on public.petdesk_seen_fares to service_role;
