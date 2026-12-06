-- Pet Desk Enterprise · cron caller check against Supabase Vault (additive; creates ONE function, no secret in this file).
-- petdesk-rules calls this with the x-petdesk-cron header value. Only service_role can execute it.
-- The secret itself is created inside the database by petdesk/sql/rule_alerts_cron.sql (vault.create_secret, name 'petdesk_cron_secret').
create or replace function public.petdesk_cron_secret_ok(p text)
returns boolean
language plpgsql security definer stable
set search_path = public, vault, pg_temp as $$
declare s text; a bytea; b bytea; d int := 0; i int;
begin
  select decrypted_secret into s from vault.decrypted_secrets where name = 'petdesk_cron_secret' limit 1;
  if s is null or char_length(s) < 32 or p is null or p = '' then return false; end if;
  a := convert_to(s, 'UTF8'); b := convert_to(p, 'UTF8');
  d := (length(a) <> length(b))::int;
  for i in 0 .. length(a) - 1 loop
    d := d | (get_byte(a, i) # get_byte(b, least(i, greatest(length(b) - 1, 0))));
  end loop;
  return d = 0;
end $$;
revoke all on function public.petdesk_cron_secret_ok(text) from public, anon, authenticated;
grant execute on function public.petdesk_cron_secret_ok(text) to service_role;
