#!/usr/bin/env bash
# Pet Desk Pro — S1 local test run (no Docker). Local Postgres cluster on :54329 (socket /tmp), db petdesk_pro_local.
# First time:  initdb -D /workspace/petdesk-pro-pgdata -U postgres --auth=trust
#              pg_ctl -D /workspace/petdesk-pro-pgdata -o "-p 54329 -k /tmp -c listen_addresses=localhost" -l /workspace/petdesk-pro-pgdata/server.log start
#              createdb -h /tmp -p 54329 -U postgres petdesk_pro_local
set -euo pipefail
cd "$(dirname "$0")/../.."
export PATH=/usr/lib/postgresql/17/bin:$PATH
P="psql -h /tmp -p 54329 -U postgres -v ON_ERROR_STOP=1 -q"
$P -d postgres -c "drop database if exists petdesk_pro_local" -c "create database petdesk_pro_local"
$P -d petdesk_pro_local -f tests/local/bootstrap.sql
$P -d petdesk_pro_local -f sql/001_petdesk_starter.sql 2>/dev/null           # = what is live today
$P -d petdesk_pro_local -f supabase/migrations/20261126000000_petdesk_pro.sql 2>/dev/null
$P -d petdesk_pro_local -f supabase/migrations/20261126000000_petdesk_pro.sql 2>/dev/null   # idempotent re-run
$P -d petdesk_pro_local -f supabase/migrations/20261206120000_petdesk_crates.sql 2>/dev/null   # Enterprise crate sizes (not applied live yet)
$P -d petdesk_pro_local -f supabase/migrations/20261206120100_petdesk_rule_alerts.sql 2>/dev/null   # Enterprise rule-change alerts (not applied live yet)
$P -d petdesk_pro_local -c "create schema if not exists vault; create table if not exists vault.secrets(name text, secret text); create or replace view vault.decrypted_secrets as select name, secret as decrypted_secret from vault.secrets" 2>/dev/null   # local stand-in for Supabase Vault
$P -d petdesk_pro_local -f supabase/migrations/20261206130000_petdesk_cron_vault.sql 2>/dev/null   # Enterprise cron caller check (Vault)
echo "== SQL: Starter checks";  $P -d petdesk_pro_local -f tests/sql_test.sql 2>&1 | grep -c "NOTICE:  ok" | sed 's/^/notices ok: /'
echo "== SQL: Pro checks";      $P -d petdesk_pro_local -f tests/sql_pro_test.sql 2>&1 | grep -c "NOTICE:  ok" | sed 's/^/notices ok: /'
echo "== Deno: Starter (unchanged tests) + Pro (memory + Postgres) + Gumroad ping Starter/Enterprise (memory + Postgres)"; deno test -A tests/core_test.ts tests/pro_test.ts tests/crate_test.ts tests/rule_alerts_test.ts 2>&1 | grep -E "passed|FAILED"; PETDESK_PG=1 deno test -A tests/ping_test.ts 2>&1 | grep -E "passed|FAILED"
echo "== Local stack: real index.ts + supabase-js + PostgREST + Postgres"
$P -d petdesk_pro_local -c "truncate petdesk_accounts, petdesk_gumroad_events restart identity cascade" 2>/dev/null
deno run -A tests/local/stack.ts > /tmp/petdesk-stack.log 2>&1 & SP=$!
for i in $(seq 1 50); do curl -s -o /dev/null http://127.0.0.1:8000/petdesk/health && break; sleep 0.2; done
deno run -A tests/local/smoke_stack.ts | tail -1
kill $SP; pkill -f /tmp/postgrest || true
echo "== Browser (S2): Desk seats / logo / white-label print + QR / public /verify/ (local preview :8766)"
pkill -f "tests/local/serve_pro.ts" || true
deno run -A tests/local/serve_pro.ts 8766 > /tmp/petdesk-serve-pro.log 2>&1 & VP=$!
for i in $(seq 1 50); do curl -s -o /dev/null http://127.0.0.1:8766/fn/petdesk/health && break; sleep 0.2; done
python3 tests/e2e_pro.py | tail -1
kill $VP
