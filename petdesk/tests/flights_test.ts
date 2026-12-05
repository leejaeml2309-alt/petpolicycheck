// Enterprise fares: Deno tests with a mocked Travelpayouts API (no network) and the labelled fixture.
//   deno test -A tests/flights_test.ts
import { assert, assertEquals } from "jsr:@std/assert@1";
import { getFares, affiliateUrl, _clearFaresCache, _clearFaresLimiter, faresAllowed, FARES_SOURCE } from "../supabase/functions/petdesk/flights.ts";
import { flightsFixture, FX_DATE, FIXTURE_LABEL } from "./flights_fixture.ts";

const now = new Date("2026-12-05T02:00:00Z");
function mockTP(fx: ReturnType<typeof flightsFixture>, log: string[]) {
  return (async (u: string, init?: RequestInit) => {
    const url = new URL(u); log.push(url.pathname + "|" + (init?.headers as Record<string, string>)["X-Access-Token"]);
    if (url.pathname === "/aviasales/v3/prices_for_dates") return new Response(JSON.stringify(fx.prices_for_dates));
    if (url.pathname === "/v2/prices/month-matrix") return new Response(JSON.stringify(fx.month_matrix));
    return new Response("{}", { status: 404 });
  }) as typeof fetch;
}

Deno.test("token mode: exact prices, pet filter, found_at basis, server-side token, affiliate link, cache", async () => {
  _clearFaresCache(); const log: string[] = []; const fx = flightsFixture(now);
  const c = { token: "tok-test", marker: "793434", trs: "588802", fetch: mockTP(fx, log) };
  const r = await getFares(c, { origin: "nyc", destination: "PAR", date: FX_DATE, pet: "dog" }, now);
  assertEquals(r.configured, true); assertEquals(r.test_data, null); assertEquals(r.source, FARES_SOURCE);
  assertEquals(r.fares.map((f) => f.airline_iata), ["B6", "AF", "DL", "LH"]);       // XQ (unknown) + VS (no pets) hidden
  assertEquals(r.hidden_no_pet_data, 2);
  assertEquals(r.fares.map((f) => f.price), [421, 512, 538, 604]);                  // exact cached prices
  const af = r.fares[1]; assertEquals(af.found_at_basis, "month_matrix"); assert(af.found_at);
  assertEquals(r.fares[0].found_at_basis, "api"); assertEquals(r.fares[2].found_at_basis, "within_48h"); assertEquals(r.fares[2].found_at, null);
  assertEquals(af.airline_name, "Air France"); assertEquals(af.pet.status, "to_confirm_with_airline"); assert(af.pet.cabin && af.pet.hold);
  assert(af.pet.policy_url.startsWith("https://")); assert(af.pet.cabin_fee.length > 5);
  assert(af.live_price_url.startsWith("https://tp.media/r?marker=793434")); assert(af.live_price_url.includes("p=4114"));
  assert(decodeURIComponent(af.live_price_url).includes("https://www.aviasales.com/search/JFK1501CDG1"));
  assert(!JSON.stringify(r).includes("tok-test"));                                    // token never in the response
  assertEquals(log.length, 2); assert(log.every((l) => l.endsWith("|tok-test")));     // token only in the server header
  const r2 = await getFares(c, { origin: "NYC", destination: "PAR", date: FX_DATE, pet: "dog" }, new Date(now.getTime() + 3600_000));
  assertEquals(r2.cached, true); assertEquals(log.length, 2);                         // served from the 6 h cache
  const r3 = await getFares(c, { origin: "NYC", destination: "PAR", date: FX_DATE, pet: "dog" }, new Date(now.getTime() + 7 * 3600_000));
  assertEquals(r3.cached, false); assertEquals(log.length, 4);                        // cache expired -> refetch
});

Deno.test("cat: B6/AF/DL/LH all take cats in cabin; hold-only airline kept as hold", async () => {
  _clearFaresCache(); const fx = flightsFixture(now);
  fx.prices_for_dates.data.push({ ...fx.prices_for_dates.data[3], airline: "JL", flight_number: "0005", price: 700, found_at: now.toISOString() } as any);
  const r = await getFares({ token: "t", marker: "m", fetch: mockTP(fx, []) }, { origin: "NYC", destination: "PAR", date: FX_DATE, pet: "cat" }, now);
  const jl = r.fares.find((f) => f.airline_iata === "JL")!; assertEquals(jl.pet.cabin, false); assertEquals(jl.pet.hold, true);
});

Deno.test("fixture mode is labelled test data; unconfigured returns no prices; bad input rejected", async () => {
  _clearFaresCache();
  const r = await getFares({ fixture: flightsFixture(now), marker: "793434" }, { origin: "NYC", destination: "PAR", date: FX_DATE, pet: "dog" }, now);
  assertEquals(r.test_data, FIXTURE_LABEL); assertEquals(r.fares.length, 4);
  const u = await getFares({}, { origin: "NYC", destination: "PAR", date: FX_DATE, pet: "dog" }, now);
  assertEquals(u.configured, false); assertEquals(u.fares.length, 0);
  for (const bad of [{ origin: "NY", destination: "PAR", date: FX_DATE }, { origin: "NYC", destination: "NYC", date: FX_DATE }, { origin: "NYC", destination: "PAR", date: "2027-13-99" }])
    await getFares({ token: "t" }, { ...bad, pet: "dog" }, now).then(() => { throw new Error("should fail"); }, (e) => assert(String(e.message).startsWith("bad_")));
});

Deno.test("affiliate link without marker falls back to plain Aviasales; limiter", () => {
  assertEquals(affiliateUrl({}, "https://www.aviasales.com/x"), "https://www.aviasales.com/x");
  _clearFaresLimiter(); let ok = 0; for (let i = 0; i < 35; i++) if (faresAllowed("acc", now)) ok++; assertEquals(ok, 30);
});

// handle(): the integration point (cfg.fares) with the Travelpayouts provider; Enterprise only; token never leaks.
import { handle, type Cfg } from "../supabase/functions/petdesk/core.ts";
import { memoryStore } from "../supabase/functions/petdesk/memory.ts";
import { travelpayoutsProvider, iataFor } from "../supabase/functions/petdesk/flights.ts";
import { mockFetch } from "./fixtures.ts";
import { proFixtures, PK, PRO_PID, STARTER_PID } from "./pro_fixtures.ts";
Deno.test({ name: "handle: provider rows via cfg.fares; Starter refused; empty cache -> []; no token -> no provider", sanitizeResources: false, sanitizeOps: false, async fn() {
  _clearFaresCache();
  const O = "https://petpolicycheck.com", n = new Date(), store = memoryStore(), fx = flightsFixture(n);
  const cfg: Cfg = { productIds: [STARTER_PID], proProductIds: [PRO_PID], verifyUrl: "mock://v", secret: "test-session-key-0123456789abcdef0123456789",
    origins: [O], fetch: mockFetch(proFixtures(n.getTime())), now: () => n, siteBase: O,
    fares: travelpayoutsProvider({ token: "tok-secret-xyz", marker: "793434", trs: "588802", fetch: mockTP(fx, []) }, () => n) };
  const call = async (a: string, body: unknown) => { const r = await handle(new Request(`${O}/functions/v1/petdesk/${a}`, { method: "POST", headers: { origin: O, "content-type": "application/json" }, body: JSON.stringify(body) }), store, cfg); const t = await r.text(); return { s: r.status, t, j: JSON.parse(t) }; };
  const pro = await call("login", { license_key: PK.monthly }); assertEquals(pro.s, 200);
  await call("profile", { token: pro.j.token, agency_name: "Test Agency" });
  const iss = await call("issue", { token: pro.j.token, route: { from: "US", to: "FR", pet: "dog", date: FX_DATE }, langs: ["en", "es"], pet_name: "Milo" }); assertEquals(iss.s, 200);
  const r = await call("fares", { token: pro.j.token, ref: iss.j.ref }); assertEquals(r.s, 200); assertEquals(r.j.provider, "on");
  const exact = r.j.fares.filter((f: any) => f.near === undefined), near = r.j.fares.filter((f: any) => f.near !== undefined);
  assertEquals(exact.map((f: any) => f.price), [421, 512, 538, 604]);
  // nearest recorded fares within ±3 days (month-matrix), each with its own date + found_at; +4 days excluded
  assertEquals(near.map((f: any) => [f.date, f.near, f.price]), [["2027-01-16", 1, 479], ["2027-01-13", -2, 466], ["2027-01-18", 3, 452]]);
  assert(near.every((f: any) => f.collected_at && f.age_basis === "found_at" && f.source_url.includes("trs=588802") && decodeURIComponent(f.source_url).includes("NYC"))); assert(r.j.fares.every((f: any) => f.real === true));
  assertEquals(exact[0].age_basis, "found_at"); assertEquals(exact[2].age_basis, "within_48h"); assertEquals(exact[2].collected_at, "");
  assert(r.j.fares[1].source_url.startsWith("https://tp.media/r?marker=793434") && r.j.fares[1].source_url.includes("trs=588802"));
  assertEquals(r.j.fares[1].airline, "Air France (AF)"); assert(r.j.fares[1].pet.cabin && r.j.fares[1].pet.policy_url);
  assert(!r.t.includes("tok-secret-xyz"));
  // Empty cache on the route -> no rows (the client shows « No recent fare recorded » + Check live price)
  const iss2 = await call("issue", { token: pro.j.token, route: { from: "US", to: "FR", pet: "dog", date: "2027-02-01" }, langs: ["en", "es"], pet_name: "Milo" });
  const e = await call("fares", { token: pro.j.token, ref: iss2.j.ref }); assertEquals([e.s, e.j.fares.length, e.j.provider], [200, 0, "on"]);
  // exact day empty but nearby days recorded -> only nearby rows (here 2027-01-14: nearest first, cheaper first on a tie)
  const iss3 = await call("issue", { token: pro.j.token, route: { from: "US", to: "FR", pet: "dog", date: "2027-01-14" }, langs: ["en", "es"], pet_name: "Milo" });
  const nb = await call("fares", { token: pro.j.token, ref: iss3.j.ref });
  assertEquals(nb.j.fares.map((f: any) => [f.date, f.near]), [["2027-01-13", -1], ["2027-01-15", 1], ["2027-01-16", 2]]);
  const st = await call("login", { license_key: "TRIAL000-AAAA1111-BBBB2222-CCCC3333" });
  const s2 = await call("fares", { token: st.j.token, ref: iss.j.ref }); assertEquals(s2.s, 403);
  delete cfg.fares; const off = await call("fares", { token: pro.j.token, ref: iss.j.ref }); assertEquals([off.j.fares.length, off.j.provider], [0, null]);
  assertEquals(iataFor({ from: "US", state: "CA", to: "JP" }), { o: "LAX", d: "TYO" });
} });
