-- 19/12/2026 (Marc approved, ask-p5fium): permanent internal owner Pet Desk Pro (Enterprise · Agency) access.
-- Internal accounts are flagged so they can be excluded from real customer stats, and the petdesk function
-- never re-checks them against Gumroad (no expiring key).
alter table public.petdesk_accounts add column if not exists is_internal boolean not null default false;
comment on column public.petdesk_accounts.is_internal is 'Internal owner/team account: excluded from customer stats, never re-verified against Gumroad.';

update public.petdesk_accounts
   set is_internal = true, plan = 'pro', status = 'active', access_until = null, seats = 5, updated_at = now()
 where lower(email) = 'leejaeml2309@gmail.com';

-- Supabase Auth user for the email OTP / magic-link login (no password: sign-in only by emailed code or link).
do $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = 'leejaeml2309@gmail.com' limit 1;
  if uid is null then
    uid := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', 'leejaeml2309@gmail.com', null, now(),
            '{"provider":"email","providers":["email"]}'::jsonb,
            jsonb_build_object('sub', uid::text, 'email', 'leejaeml2309@gmail.com', 'email_verified', true), now(), now(),
            '', '', '', '');
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (uid::text, uid, jsonb_build_object('sub', uid::text, 'email', 'leejaeml2309@gmail.com', 'email_verified', true), 'email', now(), now(), now());
  end if;
end $$;
