-- Pet Desk Enterprise: IATA crate sizes attached to a client file (petdesk_passports row).
-- Local build 2026-12-06 (cr82-20261206). NOT applied to Supabase yet: needs Marc's go-ahead. Safe to re-run.
-- Security model (same as the other petdesk_* tables): RLS on, no policies, nothing for anon/authenticated;
-- only the Edge Function (service_role) reads/writes.
create table if not exists public.petdesk_crates (
  id          uuid primary key default gen_random_uuid(),
  account_id  uuid not null references public.petdesk_accounts(id) on delete cascade,
  passport_id bigint not null references public.petdesk_passports(id) on delete cascade,
  seat_id     uuid references public.petdesk_seats(id) on delete set null,   -- null = the license holder
  pet_name    text not null default '' check (char_length(pet_name) <= 40),
  input       jsonb not null,    -- {A,B,C,D,bedding,snub,kg} in cm / kg, validated by the function
  result      jsonb not null,    -- recomputed server side (crate.ts): {L,W,H,series,inside_cm,outside_cm,volume_kg,over14,method}
  created_at  timestamptz not null default now()
);
create index if not exists petdesk_crates_file on public.petdesk_crates(account_id, passport_id, created_at desc);

alter table public.petdesk_crates enable row level security;
revoke all on public.petdesk_crates from anon, authenticated;
grant select, insert, delete on public.petdesk_crates to service_role;
