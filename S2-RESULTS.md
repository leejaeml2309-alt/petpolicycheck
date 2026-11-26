# Pet Desk Pro — Session 2 results (Thu 26 Nov 2026, KST)

Local only. Nothing pushed, no PR, nothing deployed. I didn't create a Gumroad product or touch the production Supabase project
(uouccgyeujtmbeeneuwq), SMTP, contact@ or any production secret. The Starter test key appears only as "the test key file": it is
read by local tests and never printed, logged or committed (scan: 0 files outside the key file itself).

- Worktree `/workspace/petdesk-pro-20261126`, branch `petdesk-pro-20261126` (S1 commit e15d08a9 → S2 commit: see `git log -1`, reported to parent).
- Marc's 13:08 decisions applied as given: approved alerts wording, export left to S3, badge left to S3, encrypted Pro key (Privacy update in S4).

## What landed
| Piece | Where |
|---|---|
| **Desk: 5 Pro seats.** Owner sees "n of 5 seats in use", adds a named seat (key `PDS-…` shown once, with Copy), sees each seat's role, last 4 characters, signed-in state and last sign-in, and can **New key** or **Remove** it (confirm dialog). A 6th seat is refused: « All 5 seats are in use. Remove a seat first. » Members sign in on the same Desk page with their seat key, see a read-only seat list and can't change seats, the agency name or the logo. A removed seat is signed out at once (« This seat key isn't valid any more… »). | `static/assets/js/petdesk.js`, `petdesk/make_desk_pages.py` → `static|site/{,fr/,es/,de/,it/,ja/}pro/desk/index.html` |
| **Agency logo upload** (owner only, PNG/JPEG ≤ 200 KB, preview, remove). Server checks the file signature; SVG is refused. | Desk + function actions `logo`, `logo-get` (new) |
| **White-label print**: header with agency logo, agency name, pet name, corridor, ref and a **verification QR**. The header repeats on the second language page, so every printed page carries logo + QR. Footer: « Co-branded passport issued by {agency} with PetPolicyCheck · Pet Desk Pro. » Shows a REVOKED banner if the agency revoked the passport. | `static/assets/js/petdesk-print.js`, `pro/desk/print.html` |
| **Vendored QR library**: qrcode-generator 2.0.4 (MIT, unmodified, licence header kept). No CDN: the print and verify pages made 0 third-party requests in the browser test. | `static/assets/js/vendor/qrcode-generator-2.0.4.js` + `README.md` |
| **Public `/verify/` page**: reads the 6-field record (pet name, species, corridor, date of issue, agency, status) with Valid / Revoked badge, not-found and bad-link states, and a « what this page shows » note. Marked noindex and `referrer: no-referrer`. GA is G-K45B2WNXMC with `page_location` sent **without** `?v=`, so the passport code never reaches analytics. | `petdesk/make_verify_page.py` → `static|site/verify/index.html`, `static/assets/js/petdesk-verify.js`; `build.py` keeps `/verify/` on a full rebuild |
| **5-airline cap lifted for Pro**: Pro uses the server `alerts` list (no cap) with the approved title « Unlimited airline rule-change alerts in your Desk », « new » tags since last visit and « Mark all as seen ». In the Desk only, no email. Starter keeps the 5 cap (checked). | `petdesk.js` |
| Pro status line ($149/month or $1,428/year, no trial), « n passports issued this month · unlimited on Pro », and a required pet-name field (it goes into the QR record). | `petdesk.js`, i18n |
| Local preview server: real `core.ts` + **local Postgres** + mocked Gumroad + **folder in place of the logos bucket** | `petdesk/tests/local/serve_pro.ts` |

Function changes (`core.ts`, `index.ts`): `LogoStore.get`, `logo-get` action, `logo` with `remove:true`; `passport` returns `white_label.logo_data_url` + `verify_url` for Pro. `index.ts` reads and writes the logo through Supabase Storage bucket `petdesk-logos` (to create at go-live).

### Local logo workaround (documented)
In this preview, logos are written to `petdesk/local-storage/petdesk-logos/<account-id>.png|jpg` (git-ignored) by
`serve_pro.ts` and by the local stack proxy (`tests/local/stack.ts` emulates `/storage/v1/object/petdesk-logos/…` POST/GET).
The function only stores a path such as `logos/<account-id>.png` and serves the image to the signed-in Desk / print sheet as a data URL.
Nothing in the customer promise changes; at go-live the same code talks to the private bucket.

## Tests (`petdesk/tests/local/run_all.sh`)
| Suite | S1 | S2 |
|---|---|---|
| Starter Deno (unchanged file) | 10/10 | 10/10 |
| Pro Deno (memory + local Postgres) | 18/18 | 18/18 (logo test extended: print data URL, member read-only, remove) |
| SQL Starter / Pro | 4 + 11 | 4 + 11 |
| Local stack, real `index.ts` + supabase-js + PostgREST + Postgres (staging-equivalent) | 20/20 | **26/26** (adds logo via storage, member passport with logo + verify_url, quota null after 30, verify + revoke, removed seat signed out) |
| Browser, Pro Desk / print / verify / Starter regression (`tests/e2e_pro.py`) | — | **35/35** |
| Starter browser e2e (existing `tests/e2e.py`, run from a copy writing to /tmp, port 8775) | — | **254/254** |

The browser test covers: owner sign-in, 4 seats added + 6th refused with message, 5 of 5 counter, logo upload, 8 airlines followed,
print sheet with logo, agency and QR, **QR decoded from the screenshot equals the verify URL**, both language copies plus repeated
header, print media keeps logo + QR, /verify/ shows the 6 items and no client ref, email or airline, not-found and bad-link
states, zero third-party requests, member seat sign-in / read-only / can issue, owner removes seat → member signed out and key
refused, 390 px with no horizontal overflow, Starter unchanged (h1, no Pro cards, 5-cap, 0 of 15).

## Screenshots (`/workspace/shots/petdesk-pro-s2-20261126/`)
- `seats-1280.png`, `seats-390.png`: seats UI (5/5 with the 6th refused at 1280; after a removal at 390). Seat keys are hidden in the shots.
- `desk-pro-full-1280.png`, `desk-pro-top-390.png`: Pro Desk.
- `print-whitelabel-1280.png`, `print-whitelabel-full-1280.png`, `print-whitelabel-390.png`: white-label print view (logo + QR).
- `verify-1280.png`, `verify-390.png`: public /verify/ page.
The logo in the shots is a demo file (`petdesk/tests/fixtures/demo-agency-logo.png`, "Blue Sky Pet Relocation (demo)").

## Local URLs / ports
- Preview (still running): http://127.0.0.1:8766/pro/desk/ · print `…/pro/desk/print.html?ref=…` · verify http://127.0.0.1:8766/verify/?v=…
  Function mounted at `/fn/petdesk/*`. Mock Pro keys are in `petdesk/tests/pro_fixtures.ts` (fake, e.g. `PROMONTH-…-DDDD0001`).
- Local Postgres 17 on :54329 (socket /tmp), db `petdesk_pro_local`, data dir `/workspace/petdesk-pro-pgdata`.
- Local stack (during `run_all.sh` only): `index.ts` on :8000, proxy :54330, PostgREST :54331.

## Leftover go-live items (need Marc's OK, not done)
1. Create the Gumroad Pro product **without a free trial**, then set `GUMROAD_PRO_PRODUCT_IDS` on the function.
2. Apply `petdesk/supabase/migrations/20261126000000_petdesk_pro.sql` to live.
3. Create the **private** Storage bucket `petdesk-logos` (no public access; only the function's service role reads and writes).
4. Deploy the function, then run one check on Supabase's Edge runtime itself. Here `index.ts` ran on local Deno behind
   PostgREST; I didn't create a Supabase branch or staging project because that would touch the production project.
5. Publish the Desk pages, `/verify/`, the new JS/CSS and the vendored QR library (merge to main + deploy).
6. S4: Privacy update (encrypted key, seats, logo, QR record; text proposed in S1-RESULTS.md) and /pro/ wording.

## Promise gaps / honest notes
- **Pro Desk text is English in FR / ES / DE / IT / JA.** The new Pro strings fall back to English inside the translated Desks, and `/verify/` exists in English only. Adjustment: Traducteur pass on ~60 strings + the verify page before go-live. No customer promise depends on it, but don't publish the non-EN Pro Desk as « translated ».
- **"White-label" is co-branded.** The passport body still says « Pet Travel Passport · petpolicycheck.com » and the footer names PetPolicyCheck. That matches the /pro/ card (« co-branded white-label »). A fully unbranded passport would need changes to the public Passport engine and is not built.
- **Species on the QR record**: the Desk offers dog / cat, the same as the passport engine. "Other" exists in the data model but has no passport content, so it isn't offered.
- No other promise needed changing: 5 seats, unlimited passports, QR verification with the 6 fields only, and unlimited in-Desk airline alerts all hold as written.
