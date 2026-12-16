-- Daily refresh of the seen-price cache (run ONCE in the SQL editor after the migration 20261216180000 is applied
-- and the function petdesk is deployed). Reuses the Vault secret 'petdesk_cron_secret' (petdesk/sql/rule_alerts_cron.sql);
-- the secret value is never written here. Every day at 03:20 UTC: POST /functions/v1/petdesk/fares-refresh.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule('petdesk-seen-fares-refresh') where exists (select 1 from cron.job where jobname = 'petdesk-seen-fares-refresh');
select cron.schedule('petdesk-seen-fares-refresh', '20 3 * * *', $$
  select net.http_post(
    url := 'https://uouccgyeujtmbeeneuwq.supabase.co/functions/v1/petdesk/fares-refresh',
    headers := jsonb_build_object('content-type', 'application/json',
      'x-petdesk-cron', (select decrypted_secret from vault.decrypted_secrets where name = 'petdesk_cron_secret' limit 1)),
    body := '{}'::jsonb, timeout_milliseconds := 120000);
$$);
