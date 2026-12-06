-- Pet Desk Enterprise · daily rule-change scan schedule. NOT APPLIED: run only after Marc's go-ahead,
-- AFTER the migration 20261206120000_petdesk_rule_alerts.sql and `supabase functions deploy petdesk-rules`.
-- Needs the pg_cron and pg_net extensions (Supabase Dashboard > Database > Extensions) and the same random value
-- (32+ characters) stored twice, never in git:
--   1. as the function secret:  supabase secrets set PETDESK_CRON_SECRET=<value>
--   2. in Vault, so the cron job can read it:  select vault.create_secret('<value>', 'petdesk_cron_secret');
-- Runs every day at 21:00 UTC (06:00 Seoul), after the site's daily data refresh.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule('petdesk-rule-scan') where exists (select 1 from cron.job where jobname = 'petdesk-rule-scan');
select cron.schedule('petdesk-rule-scan', '0 21 * * *', $$
  select net.http_post(
    url     := 'https://uouccgyeujtmbeeneuwq.supabase.co/functions/v1/petdesk-rules/scan',
    headers := jsonb_build_object('content-type', 'application/json',
                 'x-petdesk-cron', (select decrypted_secret from vault.decrypted_secrets where name = 'petdesk_cron_secret')),
    body    := '{}'::jsonb,
    timeout_milliseconds := 30000)
$$);
-- First run = baseline (every rule is recorded, no alert). Alerts start with the first real change after that.
-- Check:  select * from cron.job_run_details where jobid = (select jobid from cron.job where jobname='petdesk-rule-scan') order by start_time desc limit 5;
