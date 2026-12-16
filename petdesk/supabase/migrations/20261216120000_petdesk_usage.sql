-- Pet Desk: light per-account usage tracking (Marc, lot Pro 16/12/2026).
-- PREVIEW FILE — NOT APPLIED. Apply only after Marc's « publie »
-- (Supabase project uouccgyeujtmbeeneuwq). Until it is applied, the Edge Function
-- does not announce usage_tracking and the site sends nothing (fails silently).
--
-- What is stored: one row per Desk account = last login date + a counter per
-- feature used. NO personal data, NO dossier content, NO email, NO IP, NO pet name.
-- Security model (same as 001_petdesk_starter.sql): RLS ON, no policy for
-- anon/authenticated (deny-all); only the Edge Function (service_role) writes.

create table if not exists public.petdesk_usage (
  account_id    uuid primary key references public.petdesk_accounts(id) on delete cascade,
  last_login_at timestamptz,
  last_seen_at  timestamptz not null default now(),
  features      jsonb not null default '{}'::jsonb,   -- {"planner": 3, "client_file": 5, ...} counters only
  updated_at    timestamptz not null default now(),
  constraint petdesk_usage_features_obj check (jsonb_typeof(features) = 'object')
);

alter table public.petdesk_usage enable row level security;
-- (deliberately no policies: deny-all for anon and authenticated)
revoke all on public.petdesk_usage from anon, authenticated;

-- Atomic touch: whitelisted feature keys only; 'login' only updates last_login_at.
create or replace function public.petdesk_usage_touch(p_account uuid, p_feature text)
returns void
language plpgsql security invoker set search_path = public as $$
begin
  if p_feature not in ('login','desk','client_file','planner','titer','crate','comparator','passport','links','guide','example') then
    raise exception 'bad_feature' using errcode = 'P0001';
  end if;
  insert into petdesk_usage(account_id, last_login_at, last_seen_at, features)
  values (p_account,
          case when p_feature = 'login' then now() end,
          now(),
          case when p_feature = 'login' then '{}'::jsonb else jsonb_build_object(p_feature, 1) end)
  on conflict (account_id) do update set
    last_login_at = case when p_feature = 'login' then now() else petdesk_usage.last_login_at end,
    last_seen_at  = now(),
    features      = case when p_feature = 'login' then petdesk_usage.features
                    else jsonb_set(petdesk_usage.features, array[p_feature],
                         to_jsonb(coalesce((petdesk_usage.features ->> p_feature)::int, 0) + 1)) end,
    updated_at    = now();
end $$;
revoke all on function public.petdesk_usage_touch(uuid, text) from public, anon, authenticated;

grant select, insert, update, delete on public.petdesk_usage to service_role;
grant execute on function public.petdesk_usage_touch(uuid, text) to service_role;
