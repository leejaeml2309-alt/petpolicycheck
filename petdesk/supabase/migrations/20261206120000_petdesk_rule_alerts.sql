-- Pet Desk Enterprise · rule-change alerts (local build 2026-12-06, NOT applied to the live project).
-- Additive only: new tables + 2 functions. Nothing existing is altered or dropped; Starter and the current
-- Desk keep working unchanged. Idempotent (safe to run twice). Requires 001 + 20261126000000_petdesk_pro.sql.
-- The daily schedule is NOT in this migration: see petdesk/sql/rule_alerts_cron.sql (go-ahead needed).

-- 1. Last seen version of each rule (one row per airline / country) -----------------------------
create table if not exists public.petdesk_rule_snapshots (
  kind       text not null check (kind in ('airline','country')),
  slug       text not null check (slug ~ '^[a-z0-9-]{2,40}$'),
  hash       text not null,                       -- sha256 of the client-relevant fields
  fields     jsonb not null,                      -- the fields as compared (wording as stated in the site data)
  checked_at timestamptz not null default now(),
  primary key (kind, slug)
);

-- 2. Dated changes found by the daily scan (shared by every agency) -------------------------------
create table if not exists public.petdesk_rule_changes (
  id            bigint generated always as identity primary key,
  kind          text not null check (kind in ('airline','country')),
  slug          text not null check (slug ~ '^[a-z0-9-]{2,40}$'),
  name          text not null,
  detected_at   timestamptz not null default now(),
  verified_date date,                              -- "checked against the official source on" (site data)
  changes       jsonb not null,                    -- [{key, before, after}]
  source_url    text not null default '',
  page_url      text not null default ''
);
create index if not exists petdesk_rule_changes_rule_idx on public.petdesk_rule_changes (kind, slug, detected_at desc);

-- 3. What each agency follows (no plan cap: Enterprise only, checked in the function) ---------
create table if not exists public.petdesk_rule_tracks (
  account_id uuid not null references public.petdesk_accounts(id) on delete cascade,
  kind       text not null check (kind in ('airline','country')),
  slug       text not null check (slug ~ '^[a-z0-9-]{2,40}$'),
  created_at timestamptz not null default now(),
  primary key (account_id, kind, slug)
);
-- Carry over the airlines Enterprise agencies already follow in the current Desk (petdesk_alert_subs).
insert into public.petdesk_rule_tracks (account_id, kind, slug, created_at)
  select s.account_id, 'airline', s.slug, s.created_at from public.petdesk_alert_subs s
  on conflict do nothing;

-- 4. Optional email (off by default; only used when the email path is switched on server-side) -----
create table if not exists public.petdesk_rule_email (
  account_id uuid primary key references public.petdesk_accounts(id) on delete cascade,
  email_on   boolean not null default false,
  lang       text not null default 'en' check (lang in ('en','es','fr','de','it','ja','ko')),
  updated_at timestamptz not null default now()
);

-- 5. One transaction per scan: upsert snapshots + insert changes, return the stored changes ------
create or replace function public.petdesk_rule_save_scan(p_snaps jsonb, p_changes jsonb)
returns setof public.petdesk_rule_changes
language plpgsql security invoker set search_path = public as $$
begin
  insert into petdesk_rule_snapshots (kind, slug, hash, fields, checked_at)
    select s->>'kind', s->>'slug', s->>'hash', s->'fields', (s->>'checked_at')::timestamptz from jsonb_array_elements(p_snaps) s
  on conflict (kind, slug) do update set hash = excluded.hash, fields = excluded.fields, checked_at = excluded.checked_at;
  return query
    insert into petdesk_rule_changes (kind, slug, name, detected_at, verified_date, changes, source_url, page_url)
      select c->>'kind', c->>'slug', c->>'name', (c->>'detected_at')::timestamptz, nullif(c->>'verified_date','')::date,
             c->'changes', coalesce(c->>'source_url',''), coalesce(c->>'page_url','')
        from jsonb_array_elements(p_changes) c
    returning *;
end $$;

-- Owners of active Enterprise accounts with email on who follow at least one of the changed rules.
create or replace function public.petdesk_rule_email_targets(p_keys text[])
returns table(account_id uuid, email text, lang text, keys text[])
language sql stable security invoker set search_path = public as $$
  select a.id, a.email, e.lang, array_agg(t.kind || ':' || t.slug order by t.kind, t.slug)
    from petdesk_rule_email e
    join petdesk_accounts a on a.id = e.account_id
    join petdesk_rule_tracks t on t.account_id = a.id and (t.kind || ':' || t.slug) = any(p_keys)
   where e.email_on and a.plan = 'pro' and a.status in ('active','cancelling') and a.email is not null
   group by a.id, a.email, e.lang
$$;

-- 6. Lock down (service_role only, like every other Pet Desk table) ----------------------------
alter table public.petdesk_rule_snapshots enable row level security;
alter table public.petdesk_rule_changes   enable row level security;
alter table public.petdesk_rule_tracks    enable row level security;
alter table public.petdesk_rule_email     enable row level security;
revoke all on public.petdesk_rule_snapshots, public.petdesk_rule_changes, public.petdesk_rule_tracks, public.petdesk_rule_email from anon, authenticated;
revoke all on function public.petdesk_rule_save_scan(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.petdesk_rule_email_targets(text[]) from public, anon, authenticated;
grant select, insert, update, delete on public.petdesk_rule_snapshots, public.petdesk_rule_changes, public.petdesk_rule_tracks, public.petdesk_rule_email to service_role;
grant execute on function public.petdesk_rule_save_scan(jsonb, jsonb) to service_role;
grant execute on function public.petdesk_rule_email_targets(text[]) to service_role;
