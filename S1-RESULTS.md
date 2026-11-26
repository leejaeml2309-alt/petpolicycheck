# Pet Desk Pro — Session 1 results (Thu 26 Nov 2026, KST)

Local only. Nothing pushed, nothing deployed, no Gumroad product created, live Supabase (uouccgyeujtmbeeneuwq) untouched.
No secret in this file. The Starter test key is referred to only as "the test key file" and is never printed or stored.

- Worktree: `/workspace/petdesk-pro-20261126`, branch `petdesk-pro-20261126` (from `origin/main` 32531585, fetched 26/11).
- Stack: Postgres 17 cluster on the box (`/workspace/petdesk-pro-pgdata`, port 54329, db `petdesk_pro_local`), Deno 2.9.8,
  PostgREST 12.2.3 (static binary, `/tmp/postgrest`) in front of it for the supabase-js path. No Docker.
- Re-run everything: `petdesk/tests/local/run_all.sh`.

## What was built
| Piece | File |
|---|---|
| Additive, idempotent migration (Starter rows unchanged) | `petdesk/supabase/migrations/20261126000000_petdesk_pro.sql` |
| Function logic, Starter + Pro on the same `petdesk` function | `petdesk/supabase/functions/petdesk/core.ts` |
| Supabase entry (supabase-js store, Pro env vars, logo bucket hook) | `.../petdesk/index.ts` |
| In-memory store (tests / preview) | `.../petdesk/memory.ts` |
| Local Postgres store, local stack (PostgREST + proxy + folder "bucket"), smoke test | `petdesk/tests/local/*` |
| Gumroad Pro mock ($149/mo, $1,428/yr, no trial) | `petdesk/tests/pro_fixtures.ts` |
| Table-driven tests | `petdesk/tests/pro_test.ts`, `petdesk/tests/sql_pro_test.sql` |

Data model (new): `petdesk_accounts` gets plan `pro` (5 seats max, never `trial`), `license_enc`, `logo_path`, `public_id`,
`alerts_seen_at`; new tables `petdesk_seats`, `petdesk_passport_verify` (exactly the 6 public fields), `petdesk_alert_subs`;
functions `petdesk_issue_passport_pro` (no quota), `petdesk_verify_public`, `petdesk_export_passports`, `petdesk_badge_public`,
trigger `petdesk_seat_limit`. RLS on, no anon/authenticated policy, only service_role granted (same model as Starter).

Function (new actions): `seat-login`, `seats`, `seat-add`, `seat-revoke`, `seat-reset`, `passport-status`, `alerts`, `export`,
`logo`, `badge` (session) and `verify`, `badge-public` (public, no session). Pro tier stays CLOSED until
`GUMROAD_PRO_PRODUCT_IDS` is set (no default).

Seats design: the license holder is the owner seat (1 live device, same nonce rotation as Starter). The owner creates up to
4 member seats; each gets a seat key `PDS-…` shown once (only its hash is stored). One live device per seat: logging the
same seat in elsewhere signs the old device out (`session_replaced`). A 6th seat is refused with HTTP 409
`seat_limit` — "All 5 seats are in use. Remove a seat first." Owner can revoke or reset a seat. Members cannot manage seats,
the agency name or the logo.

## Test results (all local, Gumroad mocked)
| Suite | Result |
|---|---|
| Starter Deno tests, unchanged file (`core_test.ts`) | 10 / 10 pass |
| Pro Deno tests (`pro_test.ts`), 9 cases × 2 stores (memory + local Postgres) | 18 / 18 pass |
| Starter SQL checks (`sql_test.sql`) after the Pro migration | 4 / 4 pass |
| Pro SQL checks (`sql_pro_test.sql`) | 11 / 11 pass |
| Local stack smoke: real `index.ts` + supabase-js + PostgREST + Postgres | 20 / 20 pass |
| Mutation check (seats 5→6, Pro trial re-enabled) | tests fail as expected |

Covered: Pro vs Starter quota (Starter 15 then 429; Pro 120 in memory/pg, 150 in SQL, refs unique past 099), 5th seat ok /
6th refused (function + SQL trigger + un-revoke over cap), 5 devices live at once, unlimited passports, verify endpoint
returns exactly `pet_name, species, corridor, date, agency, status` (no client ref, email, airline, travel date, ref, key),
revoked status shown, alert subscriptions unlimited (all airlines + 200 more; Starter still 5), alerts matched on the real
`site/updates.html` with "new since last visit", Gumroad mock active / yearly / cancelling / expired / failed / refunded /
chargeback, refund or expiry mid-session closes owner AND member seats, the test key file still routes to Starter, anon
denied on every new table and function, migration applied twice without error. Secret scan: 0 files and 0 DB rows contain
the test key.

## Proposed /pro/ wording (alerts) — not published
Card line (replaces "Unlimited corridor rule-change alerts"):
> Unlimited airline rule-change alerts in your Desk: follow as many airlines as you need, and every dated change we log on our Updates page for them is flagged as new.

Hero (replaces "automated rule-change alerts"):
> … airline fee & carrier rules, and rule-change alerts flagged in your Desk from our dated Updates log …

FAQ:
> **How do rule-change alerts work?** We check airline pet policy pages and log each change we confirm, with its date and source, on our Updates page. In Pet Desk Pro you can follow any number of airlines. When you open your Desk, changes logged since your last visit are marked as new. Alerts are shown in your Desk only; we don't send emails or text messages, and a change appears once we have reviewed and logged it.

## Proposed Privacy addition (for S4) — not published
> **Pet Desk Pro: team seats, agency logo and passport verification (QR code).**
> *Team seats.* An agency on Pet Desk Pro can create up to 4 extra seats. For each seat we store the label the agency chooses (for example "Front desk 2"), a fingerprint (hash) of the seat key and its last 4 characters, and the time of the last sign-in. No email address is needed for a seat.
> *License key.* For Pro, we also keep an encrypted copy of the license key on our server so we can re-check the subscription with Gumroad for every seat. It is never shown to team members or sent to the browser.
> *Agency logo.* If the agency uploads a logo, we store the image to print it on its passports.
> *Passport verification.* Each Pro passport carries a QR code with a random identifier. Anyone who scans it can open a page on petpolicycheck.com that shows only: the pet's name, the species, the travel corridor (departure and destination country), the date the passport was issued, the issuing agency's name, and whether the passport is valid or has been revoked by the agency. It does not show the pet owner's name or contact details, the client reference, the airline, the travel dates, or any health or vaccination information. The agency enters the pet's name and can revoke a passport at any time. We keep these records with the agency's other Pet Desk account data (see above) and delete them with it.

The current Privacy text says "We store only a fingerprint (hash) of the key and its last 4 characters". That stays true for Starter but not for Pro, so the encrypted-key sentence is required if Marc accepts the design below.

## Promises that do not hold as written, and honest adjustments
1. **"Unlimited corridor rule-change alerts"**: the Updates log is per airline, not per corridor, and there is no email (no SMTP, Resend unwired). Built: unlimited airline subscriptions, flagged in the Desk. Wording adjusted above. A safety cap of 1,000 per request exists; the log covers about 40 airlines, so it never binds in practice.
2. **"CSV / JSON policy exports"** (current /pro/ card) means airline policy data. S1 built the agreed hook, a CSV/JSON export of the agency's own passport log. Policy-data export is not built: S3 should build it from `data/airlines/*.json` or reword the card to "CSV / JSON export of your passport log".
3. **Passport languages**: Pro inherits Starter's EN / ES / IT only.
4. **QR verification** works server-side, but the public `/verify/` page doesn't exist yet. Until S2 builds it, the QR URL `petpolicycheck.com/verify/?v=…` would 404.
5. **Team seats need an encrypted copy of the license key** (AES-GCM, server-only key), or members would be locked out at each 6-hour re-check until the owner signs in. This is a change from the Starter privacy line; Marc needs to decide. The fallback with no stored key is the `owner_reverify` error, already coded.
6. **"4-language Verified Pet-Friendly Partner badge"**: hook only (a subscription badge, explicitly not a venue audit). The 4 languages are not done.
7. **No free trial**: the code treats Pro as paid from day 1 whatever Gumroad says, but the Gumroad Pro product must be created without the trial option, or the first month would be unpaid.

## Blockers / inputs for S2
- Gumroad Pro product id (Manager/Marc), then `GUMROAD_PRO_PRODUCT_IDS` as a function secret at go-live.
- Marc's OK on the encrypted-key design (point 5) and on applying the migration to live.
- Private Storage bucket `petdesk-logos` to create at go-live (locally a folder: `petdesk/local-storage/petdesk-logos/`, git-ignored).
- S2 UI: seats panel, seat-key sign-in, alerts panel (the current `petdesk.js` caps the watchlist at 5 client-side and must lift this for Pro), logo upload, white-label `print.html` (logo + QR; needs a vendored QR library, no CDN), public `/verify/` page.
- `index.ts` was run locally through PostgREST + supabase-js, not on Supabase's Edge runtime. Run one check on a Supabase branch or staging before go-live.
