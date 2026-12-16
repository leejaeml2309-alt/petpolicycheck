// Recently seen prices (seen_fares.ts) + actions seen-fare (public), fares (Desk, seen mode), fares-refresh (cron).
//   deno test -A tests/seen_fares_test.ts          (Travelpayouts API MOCKED, no network)
//   SEEN_LIVE=1 deno test -A tests/seen_fares_test.ts   (also real API calls, TRAVELPAYOUTS_TOKEN from the environment)
import { assert, assertEquals } from "jsr:@std/assert@1";
import { handle, type Cfg, type Store } from "../supabase/functions/petdesk/core.ts";
import { memoryStore } from "../supabase/functions/petdesk/memory.ts";
import { fetchSeen, getSeen, listedFares, memorySeenStore, searchDateOf, _resetSeenLimits, DEST_AIRPORTS } from "../supabase/functions/petdesk/seen_fares.ts";
import { mockFetch } from "./fixtures.ts";
import { proFixtures, PK, PRO_PID, STARTER_PID } from "./pro_fixtures.ts";

const O = "https://petpolicycheck.com", now = new Date("2026-12-16T10:00:00Z");
const row = (airline: string, price: number, dest: string, date: string, transfers = 1) => ({ airline, price, destination_airport: dest, origin_airport: "ICN",
  departure_at: date + "T09:40:00+09:00", transfers, flight_number: "1", link: "/search/ICN1406" + dest + "1?t=x&search_date=15122026&expected_price=" + price });
// Mock API: MAD -> KE 900 + MU 457 + TK 610 ; BCN -> KE 850 (cheaper KE) ; other airports empty
function apiMock(calls: string[]) {
  return (async (u: string | URL | Request) => {
    const url = new URL(String(u)); calls.push(url.searchParams.get("destination") + "|" + (url.searchParams.get("departure_at") || ""));
    assertEquals(url.searchParams.get("one_way"), "true"); assertEquals(url.searchParams.get("currency"), "usd"); assertEquals(url.searchParams.get("sorting"), "price");
    const d = url.searchParams.get("destination");
    const data = d === "MAD" ? [row("MU", 457, "MAD", "2027-01-20", 1), row("KE", 900, "MAD", "2027-01-22", 0), row("TK", 610, "MAD", "2027-02-02", 1)]
      : d === "BCN" ? [row("KE", 850, "BCN", "2027-01-25", 0), row("XX", 0, "BCN", "2027-01-25")] : [];
    return new Response(JSON.stringify({ data, currency: "usd", success: true }), { status: 200 });
  }) as typeof fetch;
}
const tp = (calls: string[]) => ({ token: "test-token", marker: "793434", trs: "588802", fetch: apiMock(calls) });

Deno.test("search_date in the result link = collection date", () => {
  assertEquals(searchDateOf("/search/X?t=1&search_date=15122026&a=1"), "2026-12-15"); assertEquals(searchDateOf("/search/X"), null);
});
Deno.test("fetchSeen: every destination airport of the country, cheapest per airline, stops, affiliate link; no 0 price", async () => {
  const calls: string[] = []; const e = await fetchSeen(tp(calls), "ICN", "ES", "", now);
  assertEquals(calls.length, DEST_AIRPORTS.ES.length);
  assertEquals(e.fares.map((f) => f.airline_iata + ":" + f.price), ["MU:457", "TK:610", "KE:850"]);
  const ke = e.fares.find((f) => f.airline_iata === "KE")!;
  assertEquals(ke.destination_airport, "BCN"); assertEquals(ke.transfers, 0); assertEquals(ke.collected_at, "2026-12-15"); assertEquals(ke.collected_basis, "search_date");
  assert(ke.url.startsWith("https://tp.media/r?") && ke.url.includes("marker=793434") && ke.url.includes("trs=588802"));
  assert(!JSON.stringify(e).includes("test-token"));
});
Deno.test("listedFares: only the airlines listed for the route (MU not listed); Virgin never", async () => {
  const e = await fetchSeen(tp([]), "ICN", "ES", "", now);
  assertEquals(listedFares(e, ["korean-air", "turkish"]).map((f) => f.airline_iata), ["TK", "KE"]);
  assertEquals(listedFares(e, ["virgin-atlantic"]), []); assertEquals(listedFares(null, ["turkish"]), []);
});
Deno.test("cache: second read within 24 h does not call the API; stale entry refetched", async () => {
  _resetSeenLimits(); const calls: string[] = [], st = memorySeenStore();
  await getSeen(tp(calls), st, "ICN", "ES", "", now); const n = calls.length;
  await getSeen(tp(calls), st, "ICN", "ES", "", new Date(now.getTime() + 3600_000)); assertEquals(calls.length, n);
  await getSeen(tp(calls), st, "ICN", "ES", "", new Date(now.getTime() + 25 * 3600_000)); assertEquals(calls.length, 2 * n);
});

function cfgFor(calls: string[], seenStore = memorySeenStore()): Cfg {
  return { productIds: [STARTER_PID], proProductIds: [PRO_PID], verifyUrl: "mock://v", secret: "test-session-key-0123456789abcdef0123456789",
    origins: [O], fetch: mockFetch(proFixtures(now.getTime())), now: () => now, siteBase: O, seenStore, seenCfg: tp(calls),
    cronOk: async (h) => h === "cron-secret-0123456789abcdef0123456789" };
}
async function call(store: Store, cfg: Cfg, action: string, body: unknown, headers: Record<string, string> = {}) {
  const r = await handle(new Request("http://fn/petdesk/" + action, { method: "POST", headers: { "content-type": "application/json", origin: O, ...headers }, body: JSON.stringify(body) }), store, cfg);
  return { status: r.status, j: await r.json().catch(() => ({})) };
}
Deno.test("seen-fare (public): single cheapest among listed airlines; none / no_class / bad_route; token never returned", async () => {
  _resetSeenLimits(); const st = memoryStore(), cfg = cfgFor([]);
  const ok = await call(st, cfg, "seen-fare", { from: "ICN", to: "ES", airlines: ["korean-air", "turkish"], cls: "economy" });
  assertEquals(ok.status, 200); assertEquals(ok.j.status, "ok"); assertEquals(ok.j.fare.airline_iata, "TK"); assertEquals(ok.j.fare.price, 610);
  assertEquals(ok.j.source, "Aviasales"); assertEquals(ok.j.fare.transfers, 1); assert(!("fares" in ok.j));
  assert(!JSON.stringify(ok.j).includes("test-token"));
  assertEquals((await call(st, cfg, "seen-fare", { from: "ICN", to: "ES", airlines: ["delta"] })).j.status, "none");
  assertEquals((await call(st, cfg, "seen-fare", { from: "ICN", to: "ES", airlines: ["turkish"], cls: "business" })).j.status, "no_class");
  assertEquals((await call(st, cfg, "seen-fare", { from: "ICNX", to: "ES" })).status, 400);
  assertEquals((await call(st, cfg, "seen-fare", { from: "ICN", to: "ZZ" })).status, 400);
  const off = await call(st, { ...cfg, seenStore: undefined }, "seen-fare", { from: "ICN", to: "ES", airlines: ["turkish"] }); assertEquals(off.j.status, "off");
});
Deno.test("seen-fare: per_airline (opt-in) gives each listed airline its own seen fare; absent without the flag", async () => {
  _resetSeenLimits(); const st = memoryStore(), cfg = cfgFor([]);
  const p = await call(st, cfg, "seen-fare", { from: "ICN", to: "ES", airlines: ["korean-air", "turkish", "delta"], cls: "economy", per_airline: true });
  assertEquals(p.j.status, "ok"); assertEquals(p.j.fare.airline_iata, "TK");
  assertEquals(p.j.per_airline.turkish.airline_iata, "TK"); assertEquals(p.j.per_airline.turkish.price, 610);
  assert(!("delta" in p.j.per_airline)); assert(!JSON.stringify(p.j).includes("test-token"));
  const plain = await call(st, cfg, "seen-fare", { from: "ICN", to: "ES", airlines: ["korean-air", "turkish"], cls: "economy" });
  assert(!("per_airline" in plain.j));
  const none = await call(st, cfg, "seen-fare", { from: "ICN", to: "ES", airlines: ["delta"], per_airline: true });
  assertEquals(none.j.status, "none"); assertEquals(Object.keys(none.j.per_airline).length, 0);
});
Deno.test("seen-fare: rate-limited per IP (200 status busy, no browser console error)", async () => {
  _resetSeenLimits(); const st = memoryStore(), cfg = cfgFor([]); let last: any = null;
  for (let i = 0; i < 41; i++) last = await call(st, cfg, "seen-fare", { from: "ICN", to: "ES", airlines: ["turkish"] }, { "x-forwarded-for": "9.9.9.9" });
  assertEquals(last.status, 200); assertEquals(last.j.status, "busy");
});
Deno.test("fares (Desk, seen mode): Enterprise only; one row per LISTED airline with dates, stops, Aviasales source", async () => {
  _resetSeenLimits(); const store = memoryStore(), calls: string[] = [], cfg = cfgFor(calls);
  const l = await call(store, cfg, "login", { license_key: PK.monthly }); await call(store, cfg, "profile", { token: l.j.token, agency_name: "Test Agency" });
  const iss = await call(store, cfg, "issue", { token: l.j.token, route: { from: "KR", to: "ES", airline: "korean-air", pet: "dog", date: "2027-01-20" }, langs: ["en", "es"], pet_name: "Sample", species: "dog" });
  const r = await call(store, cfg, "fares", { token: l.j.token, ref: iss.j.ref, dep: "ICN", airlines: ["korean-air", "turkish"] });
  assertEquals(r.status, 200); assertEquals(r.j.provider, "on"); assertEquals(r.j.seen, true);
  assert(r.j.fares.every((f: any) => / \([A-Z0-9]{2}\)$/.test(f.airline)));
  assertEquals(r.j.fares.map((f: any) => f.flight + ":" + f.price), ["TK:610", "KE:850"]);
  assertEquals(r.j.fares[1].transfers, 0); assertEquals(r.j.fares[1].source, "Aviasales"); assertEquals(r.j.fares[1].trip_class, 0); assertEquals(r.j.fares[1].date, "2027-01-25");
  assert(calls.every((c) => c.endsWith("|2027-01")));   // month of the travel date
  const s = await call(store, cfg, "login", { license_key: "ACTIVE00-AAAA1111-BBBB2222-CCCC4444" });
  assertEquals((await call(store, cfg, "fares", { token: s.j.token, ref: iss.j.ref, dep: "ICN" })).status, 403);
  // departure airport stored in the client file (route.dep) is used when the request has none (reopened file, print)
  const iss2 = await call(store, cfg, "issue", { token: l.j.token, route: { from: "KR", dep: "ICN", to: "ES", airline: "korean-air", pet: "dog", date: "2027-01-20" }, langs: ["en", "es"], pet_name: "Sample", species: "dog" });
  const r2 = await call(store, cfg, "fares", { token: l.j.token, ref: iss2.j.ref, airlines: ["korean-air"] });
  assertEquals(r2.j.fares.map((f: any) => f.flight), ["KE"]);
  const bad = await call(store, cfg, "issue", { token: l.j.token, route: { from: "KR", dep: "<x>", to: "ES", pet: "dog" }, langs: ["en", "es"], pet_name: "S", species: "dog" });
  assertEquals((await call(store, cfg, "passport", { token: l.j.token, ref: bad.j.ref })).j.passport.route.dep, undefined);
});
Deno.test("fares-refresh (cron): forbidden without the secret; refreshes stale entries", async () => {
  _resetSeenLimits(); const seen = memorySeenStore(), calls: string[] = [], cfg = cfgFor(calls, seen), store = memoryStore();
  assertEquals((await call(store, cfg, "fares-refresh", {})).status, 403);
  await seen.put({ key: "ICN|ES|any", origin: "ICN", country: "ES", month: "any", fetched_at: "2026-12-14T00:00:00Z", status: "ok", fares: [] });
  const r = await call(store, cfg, "fares-refresh", {}, { "x-petdesk-cron": "cron-secret-0123456789abcdef0123456789" });
  assertEquals(r.j.status, "ok"); assertEquals(r.j.refreshed, 1); assertEquals((await seen.get("ICN|ES|any"))!.fares.length, 3);
});
// Real API sample (local only): JFK-CDG, ICN-MAD, LAX-NRT, ORD-MEX
Deno.test({ name: "LIVE sample (SEEN_LIVE=1): real prices_for_dates per route", ignore: !Deno.env.get("SEEN_LIVE"), fn: async () => {
  const c = { token: Deno.env.get("TRAVELPAYOUTS_TOKEN"), marker: "793434", trs: "588802" };
  for (const [o, cc, d] of [["JFK", "FR", "CDG"], ["ICN", "ES", "MAD"], ["LAX", "JP", "NRT"], ["ORD", "MX", "MEX"]]) {
    const save = DEST_AIRPORTS[cc]; DEST_AIRPORTS[cc] = [d];
    try { const e = await fetchSeen(c, o, cc, "2027-01", new Date());
      console.log(o + "-" + d, e.status, e.fares.length + " airlines", e.fares.slice(0, 3).map((f) => f.airline_iata + " " + f.price + "$ " + f.departure_at.slice(0, 10) + " stops " + f.transfers + " seen " + f.collected_at).join(" | "));
      assert(e.fares.every((f) => f.price > 0)); assert(!JSON.stringify(e).includes(String(c.token)));
    } finally { DEST_AIRPORTS[cc] = save; }
  }
} });
