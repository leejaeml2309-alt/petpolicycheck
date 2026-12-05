# Travelpayouts access — PetPolicyCheck (checked 2026-12-05 ~11:05 KST)

## 1. Token / marker found?
- **API token: NOT found.** Searched: box env vars (TRAVELPAYOUTS*, TP_*, AVIASALES*), the Pro worktree + other
  /workspace notes/configs, and the live Supabase project `uouccgyeujtmbeeneuwq` (petpolicycheck-forum).
  The deployed `petdesk` function (v1) only reads DESK_SESSION_SECRET, GUMROAD_STARTER_PRODUCT_IDS,
  PETDESK_ALLOWED_ORIGINS, PETDESK_PING_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY. The Supabase MCP cannot
  list secret names, and no Supabase CLI is logged in on the box, so the project's secret list itself is unverified.
- **Marker: found (public, already in old site links).** `marker=793434`, project/trs `588802`
  (old configs: `https://tp.media/r?marker=793434&trs=588802&p=4114&campaign_id=100&u=<aviasales url>`;
  Drive script `emrldtp.cc/NTg4ODAy.js?t=588802`). p=4114 = Aviasales program, campaign_id=100.
- Note: build.py says Travelpayouts/Emerald was **disabled on 2026-11-10** because of the *previous* billing provider's
  acceptable-use policy (Paddle). Billing is now Gumroad; Marc should confirm the partner links are OK again.
- **No live Data API test was possible** (no token). Nothing was signed, accepted or paid.

## 2. What Marc must copy
- Travelpayouts dashboard → **Profile (top right) → "API token"** section → copy the token.
- Supabase secrets to set (after Marc's OK):
  - `TRAVELPAYOUTS_TOKEN` = that token (server-side only, never in the client)
  - `TRAVELPAYOUTS_MARKER` = `793434` (or the marker shown in the dashboard)
  - optional `TRAVELPAYOUTS_TRS` = `588802`

## 3. Cached Data API (what we use for launch)
- Endpoint: `GET https://api.travelpayouts.com/aviasales/v3/prices_for_dates?origin=&destination=&departure_at=YYYY-MM-DD&one_way=true&direct=false&sorting=price&currency=usd&market=us&limit=30`
  header `X-Access-Token`. Returns the cheapest tickets "found by Aviasales users in the last 48 hours":
  price, airline (IATA), flight_number, departure_at, transfers, duration, link (append to https://www.aviasales.com).
  The docs do not list `found_at` for this endpoint → we use `found_at` when present, otherwise match it from
  `/v2/prices/month-matrix` (documented `found_at` per departure day), otherwise show "recorded within the last 48 h".
- Access: any registered partner token, free, no approval. Cache is user-search-based → some routes/dates are empty.
- Rate limits (support.travelpayouts.com "API rate limits", since 2024-06-14): prices_for_dates 600/min,
  month-matrix 300/min; HTTP 429 when exceeded; TP recommends caching ~24 h. We cache 6 h per route+date in memory
  + Postgres-free (function instance) and cap per-request routes.
- Prices are not guaranteed: final price confirmed on the partner site.

## 4. Live search (info only — NOT needed for today's launch)
- Aviasales Flight Search API (new version since 2025-11-01, `POST tickets-api.travelpayouts.com/search/affiliate/start`):
  **only for projects with ≥ 50,000 confirmed MAU**, no exceptions, pre-launch/projected traffic does not qualify.
  Apply via support with traffic screenshots, URL, algorithm, UI prototypes. Rules once granted: server-side only,
  user-initiated searches only, booking link generated only on click, ≥ 9 % search→click and ≥ 5 % click→purchase,
  results pages hidden from robots, 100 req/h per user IP by default. → **PCC does not qualify today.**

## 5. Alternatives (docs-based, no sign-up done)
- **Duffel** (duffel.com/pricing): no upfront fee; $3.00 per confirmed order + 1 % managed content + $2 per paid
  ancillary; searches free up to 1,500 searches per order, then $0.005/search (no orders = every search paid);
  2 % FX. It is a booking API (live NDC offers) — PCC would become the seller (needs a company/KYC, payments, support).
- Kiwi.com Tequila: closed to new partners since 2024 (affiliate links via Travelpayouts only).
- Amadeus Self-Service: free test env; production has per-call pricing after a free quota and requires a contract —
  note the self-service portal has been announced for decommission, check before relying on it.
- Recommendation: Travelpayouts Data API cache now (free, token only), revisit live search at 50k MAU.
