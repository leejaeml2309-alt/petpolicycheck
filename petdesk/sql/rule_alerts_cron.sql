-- Pet Desk Enterprise · daily rule-change scan schedule (Vault variant).
-- Order: migrations 20261206120100 + 20261206130000, then deploy petdesk-rules, then this file.
-- The cron secret is generated INSIDE the database and kept in Vault (never printed, never in git, no env var needed):
--   petdesk-rules checks the caller with public.petdesk_cron_secret_ok(); pg_net reads the same secret from vault.decrypted_secrets at run time.
-- Optional override: if the function secret PETDESK_CRON_SECRET (32+ chars) is set, it is used instead of Vault.
-- Runs every day at 21:00 UTC (06:00 Seoul). Safe to re-run (the secret is created only once).
create extension if not exists pg_cron;
create extension if not exists pg_net;
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'petdesk_cron_secret', 'Pet Desk rule scan caller secret')
  where not exists (select 1 from vault.secrets where name = 'petdesk_cron_secret');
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
-- Check:  select jobname, schedule, active from cron.job where jobname='petdesk-rule-scan';
--         select * from cron.job_run_details where jobid = (select jobid from cron.job where jobname='petdesk-rule-scan') order by start_time desc limit 5;
