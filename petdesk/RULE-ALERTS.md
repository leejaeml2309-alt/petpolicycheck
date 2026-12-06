# Pet Desk Enterprise · rule-change alerts (local build 2026-12-06, NOT live)

What it does
- The agency picks the airline pet policies (35) and country entry rules (11) it follows, in the Desk panel
  « Rule-change alerts » (Enterprise only; replaces the old Updates-log alert card for Enterprise once the server answers).
- Daily job (`petdesk-rules/scan`, pg_cron 21:00 UTC = 06:00 Seoul): reads the public site data
  `/assets/data/planner/airlines.json` + `countries.json`, fingerprints the client-relevant fields of each rule
  (cabin, hold, species, weight, carrier size, fees, snub-nosed, breeds, routes, service animals; country: the 9 requirements),
  compares with the last snapshot, and records one dated change per rule: field, before, after, official source, our rule page.
  First run = baseline (no alert). Spacing-only edits are ignored. If the data is missing or shrinks by >20 %, the run is refused (no false alerts).
- The Desk lists the changes for the followed rules, newest first, « New » since the last « Mark all as read » (all seats of the agency see them).
- Email: designed but OFF. Turns on only with PETDESK_ALERT_EMAIL=on + RESEND_API_KEY + PETDESK_ALERT_FROM (no mail provider exists today).
  While off, the Desk shows no email option at all.

Files
- supabase/functions/petdesk/rule_alerts.ts (logic, labels, memory store, email builder), rule_alerts_labels.json (labels reused from planner-i18n.js + ko),
  rule_alerts_sb.ts (supabase-js store); core.ts: `cfg.extraActions` hook (6 lines); index.ts: wiring (5 lines)
- supabase/functions/petdesk-rules/index.ts (daily scan function, secret header)
- supabase/migrations/20261206120000_petdesk_rule_alerts.sql (additive; copies existing petdesk_alert_subs airlines into the new tracks)
- sql/rule_alerts_cron.sql (schedule, run by hand after go-ahead)
- site|static/assets/js/petdesk-alerts.js + one <script> line on the 6 Desk pages
- tests/rule_alerts_test.ts, tests/local/pg_rules_store.ts, tests/local/serve_alerts.ts (preview with SAMPLE changes)

Go-live order (each step needs Marc's go-ahead)
1. Apply the migration.  2. Deploy `petdesk` (new actions) and `petdesk-rules`.  3. Set PETDESK_CRON_SECRET (+ Vault copy), run sql/rule_alerts_cron.sql.
4. Push the site (panel appears only when step 2 is live).  Email: only if a provider is chosen and its secrets are set.
