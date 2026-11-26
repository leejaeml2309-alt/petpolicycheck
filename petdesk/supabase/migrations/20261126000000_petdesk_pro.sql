-- Pet Desk PRO tier — additive migration on top of petdesk/sql/001_petdesk_starter.sql
-- (001 is already live on project uouccgyeujtmbeeneuwq). LOCAL ONLY for now:
-- apply on live ONLY after Marc's OK. Safe to re-run (idempotent), never drops data,
-- never changes how Starter rows behave (Starter keeps 1 seat, 15/month, watchlist of 5).
--
-- Security model (unchanged): RLS on, NO policies for anon/authenticated; only the Edge
-- Function (service_role) reads/writes. The public QR verify and badge lookups go through
-- the Edge Function, which returns only the whitelisted columns.

-- 1. Accounts: allow plan 'pro' with up to 5 seats -------------------------------------
alter table public.petdesk_accounts drop constraint if exists petdesk_accounts_plan_check;
alter table public.petdesk_accounts add  constraint petdesk_accounts_plan_check check (plan in ('starter','pro'));
alter table public.petdesk_accounts drop constraint if exists petdesk_accounts_seats_check;
alter table public.petdesk_accounts add  constraint petdesk_accounts_seats_check
  check ((plan = 'starter' and seats = 1) or (plan = 'pro' and seats between 1 and 5));
-- Pro has no free trial: a Pro row can never be in 'trial'.
alter table public.petdesk_accounts drop constraint if exists petdesk_accounts_pro_no_trial;
alter table public.petdesk_accounts add  constraint petdesk_accounts_pro_no_trial check (plan <> 'pro' or status <> 'trial');

alter table public.petdesk_accounts
  add column if not exists license_enc    text,          -- PRO only: AES-GCM(license key) with a server-only key, so the
                                                          -- function can re-check Gumroad for team seats (who never see the key)
  add column if not exists logo_path      text check (logo_path is null or logo_path ~ '^logos/[0-9a-f-]{36}\.(png|jpg)$'),
                                                          -- S2 hook: object path in the private bucket "petdesk-logos" (local: a folder)
  add column if not exists public_id      text unique check (public_id is null or public_id ~ '^[a-z0-9]{10,24}$'),
                                                          -- S3 hook: id used by the public "Verified Pet-Friendly Partner" badge
  add column if not exists alerts_seen_at timestamptz;   -- updates dated after this are flagged "new" in the Desk

-- 2. Team seats (PRO): owner = the license holder (accounts.session_nonce), members here ---
create table if not exists public.petdesk_seats (
  id            uuid primary key default gen_random_uuid(),
  account_id    uuid not null references public.petdesk_accounts(id) on delete cascade,
  label         text not null check (char_length(label) between 1 and 40),  -- e.g. "Front desk 2"; no email needed
  key_hash      text not null unique,                    -- sha256 of the seat key (shown once to the owner)
  key_last4     text not null,
  session_nonce text,                                    -- 1 live device per seat; rotated on each seat login
  created_at    timestamptz not null default now(),
  last_login_at timestamptz,
  revoked_at    timestamptz
);
create index if not exists petdesk_seats_acc on public.petdesk_seats(account_id) where revoked_at is null;

-- Seat cap: owner + active members <= accounts.seats (5 for Pro, 1 for Starter => no members).
create or replace function public.petdesk_seat_limit() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare v_max int; v_active int;
begin
  if new.revoked_at is not null then return new; end if;
  perform pg_advisory_xact_lock(hashtext('seats:' || new.account_id::text));
  select seats into v_max from public.petdesk_accounts where id = new.account_id;
  select count(*) into v_active from public.petdesk_seats
   where account_id = new.account_id and revoked_at is null and id <> new.id;
  if 1 + v_active + 1 > coalesce(v_max, 1) then
    raise exception 'seat_limit' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists petdesk_seat_limit on public.petdesk_seats;
create trigger petdesk_seat_limit before insert or update of revoked_at on public.petdesk_seats
  for each row execute function public.petdesk_seat_limit();

-- 3. White-label passports + minimal public verification record -----------------------
alter table public.petdesk_passports add column if not exists issued_by uuid references public.petdesk_seats(id) on delete set null;

-- The QR code points to /verify/?v=<verify_id>. This table holds EXACTLY what the public
-- verify page may show, and nothing else: pet name, species, corridor, date, agency, status.
create table if not exists public.petdesk_passport_verify (
  verify_id   text primary key check (verify_id ~ '^[a-z2-7]{20}$'),   -- 100 random bits, not guessable
  passport_id bigint not null unique references public.petdesk_passports(id) on delete cascade,
  pet_name    text not null check (char_length(pet_name) between 1 and 40),
  species     text not null check (species in ('dog','cat','other')),
  corridor    text not null check (char_length(corridor) between 3 and 90),  -- e.g. "US → FR"
  issued_on   date not null,
  agency_name text not null check (char_length(agency_name) between 1 and 80),  -- snapshot at issue time
  status      text not null default 'valid' check (status in ('valid','revoked'))
);

-- Unlimited PRO passports: no quota; the advisory lock only keeps refs sequential.
create or replace function public.petdesk_issue_passport_pro(
  p_account uuid, p_route jsonb, p_langs text[], p_client_ref text,
  p_pet_name text, p_species text, p_corridor text, p_agency text, p_verify_id text, p_seat uuid default null)
returns table(ref text, verify_id text, used int)
language plpgsql security invoker set search_path = public as $$
declare v_period text := to_char(now() at time zone 'utc', 'YYYY-MM');
        v_used int; v_ref text; v_id bigint; v_n text;
begin
  if not exists (select 1 from petdesk_accounts where id = p_account and plan = 'pro'
                 and status in ('active','cancelling')) then
    raise exception 'not_pro' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtext(p_account::text));
  select count(*) into v_used from petdesk_passports where account_id = p_account and period = v_period;
  v_n := (v_used + 1)::text; if length(v_n) < 3 then v_n := lpad(v_n, 3, '0'); end if;  -- never truncates
  v_ref := 'PP-' || replace(v_period,'-','') || '-' || upper(substr(replace(p_account::text,'-',''),1,4)) || '-' || v_n;
  insert into petdesk_passports(account_id, period, ref, route, langs, client_ref, issued_by)
  values (p_account, v_period, v_ref, p_route, p_langs, nullif(p_client_ref,''), p_seat) returning id into v_id;
  insert into petdesk_passport_verify(verify_id, passport_id, pet_name, species, corridor, issued_on, agency_name)
  values (p_verify_id, v_id, p_pet_name, p_species, p_corridor, (now() at time zone 'utc')::date, p_agency);
  return query select v_ref, p_verify_id, v_used + 1;
end $$;

-- Public verify: the 6 allowed fields only (called by the Edge Function, never by the browser).
create or replace function public.petdesk_verify_public(p_verify_id text)
returns table(pet_name text, species text, corridor text, date date, agency text, status text)
language sql stable security invoker set search_path = public as $$
  select v.pet_name, v.species, v.corridor, v.issued_on, v.agency_name, v.status
    from petdesk_passport_verify v where v.verify_id = p_verify_id
$$;

-- 4. Unlimited rule-change alert subscriptions (PRO) ------------------------------------
-- Matched against the dated log at /{lang}/updates.html (same source as the Starter watchlist).
-- No count trigger on purpose (Starter's 5-airline cap lives on petdesk_watch only).
create table if not exists public.petdesk_alert_subs (
  account_id uuid not null references public.petdesk_accounts(id) on delete cascade,
  slug       text not null check (slug ~ '^[a-z0-9-]{2,40}$'),   -- airline slug, as in /airlines/<slug>.html
  created_at timestamptz not null default now(),
  primary key (account_id, slug)
);

-- 5. S2/S3 hooks --------------------------------------------------------------------------
-- CSV/JSON export of an agency's passport log (no verify_id, no other agency's rows).
create or replace function public.petdesk_export_passports(p_account uuid, p_from date default null, p_to date default null)
returns table(ref text, issued_at timestamptz, from_country text, to_country text, airline text, species text,
              travel_date text, langs text, client_ref text, pet_name text, verify_status text)
language sql stable security invoker set search_path = public as $$
  select p.ref, p.created_at, p.route->>'from', p.route->>'to', nullif(p.route->>'airline',''), coalesce(v.species, nullif(p.route->>'pet','')),
         nullif(p.route->>'date',''), array_to_string(p.langs, '+'), p.client_ref, v.pet_name, v.status
    from petdesk_passports p left join petdesk_passport_verify v on v.passport_id = p.id
   where p.account_id = p_account
     and (p_from is null or p.created_at >= p_from) and (p_to is null or p.created_at < p_to + 1)
   order by p.created_at, p.id
$$;

-- "Verified Pet-Friendly Partner" = a SUBSCRIPTION badge (active Pro plan), not a venue audit.
create or replace function public.petdesk_badge_public(p_public_id text)
returns table(agency text, active boolean, member_since date)
language sql stable security invoker set search_path = public as $$
  select a.agency_name, (a.plan = 'pro' and a.status in ('active','cancelling')), a.created_at::date
    from petdesk_accounts a where a.public_id = p_public_id
$$;

-- 6. Lock down -------------------------------------------------------------------------------
alter table public.petdesk_seats            enable row level security;
alter table public.petdesk_passport_verify  enable row level security;
alter table public.petdesk_alert_subs       enable row level security;
revoke all on public.petdesk_seats, public.petdesk_passport_verify, public.petdesk_alert_subs from anon, authenticated;
revoke all on function public.petdesk_seat_limit() from public, anon, authenticated;
revoke all on function public.petdesk_issue_passport_pro(uuid,jsonb,text[],text,text,text,text,text,text,uuid) from public, anon, authenticated;
revoke all on function public.petdesk_verify_public(text) from public, anon, authenticated;
revoke all on function public.petdesk_export_passports(uuid,date,date) from public, anon, authenticated;
revoke all on function public.petdesk_badge_public(text) from public, anon, authenticated;

grant select, insert, update, delete on public.petdesk_seats, public.petdesk_passport_verify, public.petdesk_alert_subs to service_role;
grant execute on function public.petdesk_seat_limit() to service_role;
grant execute on function public.petdesk_issue_passport_pro(uuid,jsonb,text[],text,text,text,text,text,text,uuid) to service_role;
grant execute on function public.petdesk_verify_public(text) to service_role;
grant execute on function public.petdesk_export_passports(uuid,date,date) to service_role;
grant execute on function public.petdesk_badge_public(text) to service_role;
