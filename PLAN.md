# PetPolicyCheck Pro · Enterprise · Agency ($149/mo · $1,490/yr) — PLAN (5 Dec 2026, KST)

LOCAL ONLY. No push, no merge, no Supabase deploy, nothing paid created. Worktree `/workspace/pcc-pro-20261205`,
branch `pro-enterprise-20261205` from `origin/main` 444be560d (fetched 10:45 KST).
Audit WDDE-100 itself was not found on the box (no file, not in my transcript); findings below reuse the S1/S2 result
files of the Pro branch + the brief (production Desk = Starter: 1 seat, 15 files/month, 5 airlines, EN/ES/IT; function
knows only the Starter product).

## Estimate: ~9 points (≈ 4–5 h) for the honest launch below. Full automation stays ~20–24 pts (not in scope).
| # | Step | Pts | Status |
|---|---|---|---|
| 1 | Replay Pro S1+S2 (e15d08a9, b01f0494, 4e2b63fa) on origin/main; resolve 12 Desk-page conflicts (asset ?v only) | 0.5 | DONE 10:45 (28855b96f, 179868ccc, 2b1da5451) |
| 2 | "Enterprise" naming on top of "pro" plan: `GUMROAD_ENTERPRISE_PRODUCT_IDS` (alias of `GUMROAD_PRO_PRODUCT_IDS`), price fixture $149 / $1,490 | 0.5 | |
| 3 | Ping handler: activation on `sale` (pre-provision account, seats=5, unlimited), cancel/ended/refund/dispute/restart by subscription_id or key, unknown product ignored; mocked ping tests Starter + Enterprise | 1.5 | |
| 4 | Local proof (Deno tests memory + local Postgres, browser e2e): 5 seats / 6th refused, unlimited files, logo PDF, fees+sources, dated checklist, EN/ES/IT | 1 | |
| 5 | ONE real sample client file (real PCC passport engine data, generic agency, no invented client) → PDF + PNG | 1 | |
| 6 | /pro/ EN redesign from Éditeur `pcc-texts-20261205/pro.md` (demo, 2 offers, Gumroad button behind `ENTERPRISE_GUMROAD_URL` with mailto fallback, Coming soon block, FAQ, legal), PCC design rules | 2 | |
| 7 | /pro/ in ES FR DE IT JA (+KO structure): keep existing translated strings, new keys `data-i18n-todo` → i18n-todo.md (no retranslation) | 1 | |
| 8 | Playwright 1280/390/344 × 7 langs (overflow, truncation, AA contrast), cmp site/static, node --check, ?v= bump | 1 | |
| 9 | Before/after composites + INDEX.md in /workspace/pcc-pro-shots/compare/ | 0.5 | |
| — | Travelpayouts real fares | — | NOT in launch: shown as « Coming soon » |

## Real vs « soon »
REAL (built + tested locally, live after Marc's « publie » + deploy):
- Up to 5 seats (owner + 4 seat keys, 1 live device per seat, 6th refused HTTP 409) — function + SQL trigger.
- Unlimited client files (passports) for Enterprise; Starter keeps 15/month.
- Client-file PDF with agency logo (upload in Desk; print sheet → browser "Save as PDF") + verification QR (/verify/).
- Route builder = the existing PCC Passport engine: official fees per airline/authority with cited source links.
- Dated checklist (reverse timeline from the travel date) inside the passport.
- Client files EN/ES/IT (two of three per file).
- Gumroad license verify + ping activation/cancel/refund for both Starter and Enterprise products.
SOON (labelled « Coming soon », no date): live client link, website widget, forms library, real flight fares (Travelpayouts).
REMOVED from copy: « 5–10 advisors », « 100% self-serve », IATA crate calculator bullet, email alerts, live link/widget/forms as included.
Known limits (honest notes, from S2): Pro Desk UI strings are EN inside the translated Desks (~60 strings to Traducteur);
"white-label" is co-branded (PetPolicyCheck footer stays); /verify/ is EN only; Privacy text needs the S1 addition
(encrypted key for Pro, seats, logo, QR record) before go-live.

## Gumroad (Marc must log in himself — I have no Gumroad access and create nothing)
New product, type **Membership**:
- Name: `PetPolicyCheck Pro · Enterprise · Agency`
- Permalink (custom URL): `petdesk-enterprise` → https://petpolicycheck.gumroad.com/l/petdesk-enterprise (404 today = free)
- One tier. Recurrences: **Monthly $149**, **Yearly $1,490**. Default Monthly. **No free trial.**
- **License keys: ON** (Content tab → License key block). Text under it: open https://petpolicycheck.com/pro/desk/ and paste the key; "Access enabled within 24 to 48 hours after payment".
- Refund policy: same 14-day text as Starter (every payment).
- After saving, send me the **product_id** (License key block) → secret `GUMROAD_ENTERPRISE_PRODUCT_IDS`. The permalink goes into `ENTERPRISE_GUMROAD_URL` on /pro/ (empty = mailto fallback).
- Ping (Settings → Advanced): `https://uouccgyeujtmbeeneuwq.supabase.co/functions/v1/petdesk/gumroad-ping?s=<PETDESK_PING_SECRET>` (one URL for the whole account; covers Starter + Enterprise). Resource subscriptions (via API, optional): sale, refund, dispute, cancellation, subscription_ended, subscription_restarted, subscription_updated.
- Starter product `petdesk-starter` (product_id Qtlp1phQoytjW-w_I-h0Og==): page is **published** (checked 10:47 KST, is_published=true, "$49+ a month"), but /pro/ shows it without price per Éditeur/Marc until he confirms.

## Risks / conflicts with open branches
- metro-maplink-20261205 and gates-20261205 touch every page incl. `*/pro/index.html` and `*/pro/desk/index.html` (ppc-metro / ticket-frames ?v= bumps only). Whoever merges second rebases; conflicts are asset-version lines → take the higher ?v on each line. My /pro/ rewrite keeps their asset lines untouched apart from the version they will bump.
- clinics-20261205, insurance-20261205: no file overlap. seo-20261205: no commit yet; its sitemap/footer work (build.py page()) may touch build.py, which the Pro S2 commit also edits (Desk page generator hook) → small merge, not run.
- Supabase: migration `20261126000000_petdesk_pro.sql` is additive/idempotent but must be applied to prod BEFORE the function deploy, else Enterprise logins fail (Starter unaffected). Review file, apply only after OK.
- Logo bucket `petdesk-logos` (private) must be created in Storage before deploy.
- Gumroad `?yearly=true` preselect is undocumented (same as Starter) → yearly button may land on monthly; buyer switches at checkout.
- « within 24–48 h »: activation is in fact immediate on license login; the 24–48 h wording is a safe promise.
