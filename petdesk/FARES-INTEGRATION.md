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
