# PetPolicyCheck Pro — Starter + Enterprise · Agency — PLAN / STATUS (5 Dec 2026, 11:10 KST)
LOCAL ONLY: no push, no merge, no Supabase deploy, nothing paid created. Branch `pro-enterprise-20261205` (worktree here), base origin/main 444be560d.
Audit WDDE-100: not found on the box or in my transcripts; reused S1/S2-RESULTS.md of petdesk-pro-20261126 instead.
Prices: single source `petdesk/supabase/functions/petdesk/pricing.json` (Starter $49/$468, Enterprise $249/$2,490) → `python3 petdesk/make_pro_page.py`.

| Step | Pts | Status |
|---|---|---|
| Replay Pro S1+S2 on origin/main (12 Desk pages: ?v conflicts only) | 0.5 | done |
| Function: Enterprise product (qwqzjq / env), ping activation + cancel/end/refund, mocked tests | 1.5 | done |
| Real sample client file (US→FR, dog, EN+ES, Test Agency logo) + fees/sources block | 1 | done |
| EN /pro/ from pro.md, Gumroad buttons, Coming soon, refund-policy EN | 2 | done |
| pricing.json single source + Desk status + tests | 0.5 | done |
| Fares integration point (Travelpayouts worker plugs in) | 0.5 | done (no provider) |
| Captures 1280/390 | 0.5 | done |
| FOLLOW-UPS (not blocking EN preview): /pro/ in ES FR DE IT JA KO from pro-i18n (≈1), 344 px pass (0.3), other-language refund/terms + sitewide Enterprise banner prices (≈1), Pro Desk strings ×5 langs (Traducteur), Privacy addition (S1-RESULTS.md), petdesk-logos bucket | ~3 | open |

## Gumroad (Marc logs in himself; I have no access and changed nothing)
Enterprise product (created by Marc, NOT published): permalink `petdesk-enterprise`, id `qwqzjq`.
- Type Membership · name `PetPolicyCheck Pro · Enterprise · Agency` · recurrences **Monthly $249**, **Yearly $2,490** (default Monthly) · **no free trial**.
- **License keys: ON** (Content tab → License key block) + text: open https://petpolicycheck.com/pro/desk/ and paste the key; access within 24–48 h.
- Refund policy text: same 14-day "every payment" text as Starter.
- Send me the long **product_id** shown in the License key block (e.g. `AbC…==`) → put in pricing.json / secret `GUMROAD_ENTERPRISE_PRODUCT_IDS`. `qwqzjq` is mapped now and the function retries verify with `product_permalink`, but only the real product_id is guaranteed for products created after 9 Jan 2023.
- Publish the product before /pro/ goes live (the button links to it; or set enterprise.gumroad_url "" → mailto fallback).
Starter (existing, `petdesk-starter`, product_id `Qtlp1phQoytjW-w_I-h0Og==`): Monthly $49 / Yearly $468, 1-month trial, license keys ON. Its page answers 200 and reports is_published=true (checked 10:47 KST); the « Start your free month » button stays OFF (`starter.buy_button_enabled`) until Marc confirms.
Ping (both products, account-wide, Settings → Advanced): `https://uouccgyeujtmbeeneuwq.supabase.co/functions/v1/petdesk/gumroad-ping?s=<PETDESK_PING_SECRET>`.
Yearly preselect `?yearly=true` is undocumented by Gumroad (buyer may need to pick Yearly at checkout).

## Risks
- metro-maplink / gates branches bump ?v on every page incl. */pro/index.html and */pro/desk/*: second merge rebases, take the higher ?v.
- seo-20261205 edits build.py and refund-policy footer (lang nav); Pro S2 also edits build.py → small merge. build.py was never run.
- Migration `20261126000000_petdesk_pro.sql` must be applied before the function deploy (Starter unaffected).
