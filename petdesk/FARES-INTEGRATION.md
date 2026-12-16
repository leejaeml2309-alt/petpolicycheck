# Enterprise flight fares — integration point (branch pro-enterprise-20261205)
Server (petdesk function, `core.ts`):
- `Cfg.fares?: FaresProvider` = `(route: Route) => Promise<FareRow[]>`. Wire the Travelpayouts helper in `index.ts`
  (`cfg.fares = travelpayoutsFares`, key read server-side from a Supabase secret, never sent to the browser).
- `FareRow = { airline, date (YYYY-MM-DD), price (number), currency (ISO 3), collected_at (ISO date), source, source_url?, real (boolean) }`.
  Rows are cleaned by `cleanFares()` (max 20; rows without price/date/source/collected_at dropped).
- Action `POST /petdesk/fares {token, ref}`: Enterprise only (403 `enterprise_only` for Starter); route is read from the
  stored passport (never from the browser). No provider → `{fares: [], provider: null}`; provider error → `{fares: [], provider: "error"}`.
Client (`petdesk-print.js` → `faresBlock`): renders "Flight fares" table (airline, flight date, price, price collected, source link)
above "Fees and official sources"; rows with `real:false` get the « estimation » chip. No rows → no block.
Tests: `petdesk/tests/ping_test.ts` → "fares action: Enterprise only; provider rows cleaned; no provider → []".
i18n keys (EN only, todo): pr_fares_h, pr_fares_airline, pr_fares_date, pr_fares_price, pr_fares_collected, pr_fares_source, pr_fares_est, pr_fares_note.

## 16/12/2026 — Recently seen prices (Aviasales / Travelpayouts Data API v3) — replaces estimates.flight_rt
Server only (token never in the browser): `seen_fares.ts` (+ `seen_fares_sb.ts` Supabase store).
- API: `/aviasales/v3/prices_for_dates` one_way=true, currency=usd, sorting=price, limit=100, one call per curated destination
  airport of the country (`DEST_AIRPORTS`), departure_at=YYYY-MM when the Desk file has a travel date. Cheapest row per airline kept:
  airline, price, departure_at (flight date), transfers (stops), origin/destination airport, collected_at = `search_date` of the
  result link (the day Aviasales saw the price), affiliate link tp.media (marker 793434, p=4114, trs 588802).
- Cache: table `petdesk_seen_fares` (migration 20261216180000, RLS on, service_role only), key ORIGIN|COUNTRY|month, TTL 24 h,
  on-demand fetch on miss (caps: 40 req / 10 min per caller IP, 120 upstream fetches / 10 min), daily refresh
  `POST /petdesk/fares-refresh` (header x-petdesk-cron checked by RPC petdesk_cron_secret_ok; SQL: petdesk/sql/seen_fares_cron.sql).
- Public action `POST /petdesk/seen-fare {from: IATA, to: country, airlines: [slugs], cls}` (free planner): ONLY the single cheapest
  seen fare among the listed airlines → `{status: ok, fare}`; `none` (clear message); `no_class` (Business/First: no seen price in this
  class); `busy` (rate limit); `off` (not configured). Never a range, never an in-house estimate.
- Desk `POST /petdesk/fares {token, ref, dep, airlines}` (Enterprise): one row per listed airline ("Name (IATA)", flight = IATA, date,
  price, collected_at, transfers, trip_class 0, source "Aviasales", source_url affiliate). `dep` falls back to the stored route.dep.
  Chosen airline's row goes into its total (PPCEstimate); printed in the client file (#gen-fares).
- Label everywhere: « prix constaté récemment, à confirmer » (6 languages). Never « live ».
- Tests: `tests/seen_fares_test.ts` (mocked API; `SEEN_LIVE=1` adds real calls JFK-CDG, ICN-MAD, LAX-NRT, ORD-MEX),
  `tests/local/seen_enum.ts` (all departure × destination pairs, mocked API), local preview `PETDESK_SEEN=mock|live` in serve_pro.ts.
