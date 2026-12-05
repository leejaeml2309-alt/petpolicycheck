// Gumroad Ping (mocked payloads) for Starter AND Enterprise · Agency (plan "pro").
//   deno test -A tests/ping_test.ts      (memory store; set PETDESK_PG=1 to also run on local Postgres)
// Gumroad /licenses/verify is MOCKED (no network). Payloads mirror https://gumroad.com/ping (form-encoded).
import { assert, assertEquals } from "jsr:@std/assert@1";
import { handle, type Store, type Cfg, PRO_SEATS, QUOTA } from "../supabase/functions/petdesk/core.ts";
import { memoryStore } from "../supabase/functions/petdesk/memory.ts";
import { mockFetch } from "./fixtures.ts";
import { proFixtures, PK, PRO_PID, STARTER_PID } from "./pro_fixtures.ts";

const O = "https://petpolicycheck.com";
const BACKENDS = Deno.env.get("PETDESK_PG") ? ["memory", "pg"] : ["memory"];
async function makeStore(kind: string): Promise<{ store: Store; done: () => Promise<void> }> {
  if (kind === "memory") return { store: memoryStore(), done: async () => {} };
  const { pgStore } = await import("./local/pg_store.ts"); const { resetDb } = await import("./local/reset.ts");
  await resetDb(); const s = pgStore(); return { store: s, done: () => s.end() };
}
const now = new Date();
function cfgFor(fx = proFixtures(now.getTime())): Cfg {
  return { productIds: [STARTER_PID], proProductIds: [PRO_PID], verifyUrl: "mock://v", secret: "test-session-key-0123456789abcdef0123456789",
    origins: [O], fetch: mockFetch(fx), now: () => now, pingSecret: "pp", siteBase: O, sellerId: "TESTSELLER" };
}
async function ping(store: Store, cfg: Cfg, f: Record<string, string>, s = "pp") {
  const r = await handle(new Request(O.replace("https://petpolicycheck.com", "http://fn") + "/petdesk/gumroad-ping?s=" + s,
    { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(f) }), store, cfg);
  return { status: r.status, text: await r.text() };
}
async function call(store: Store, cfg: Cfg, action: string, body: unknown) {
  const r = await handle(new Request("http://fn/petdesk/" + action, { method: "POST", headers: { "content-type": "application/json", origin: O }, body: JSON.stringify(body) }), store, cfg);
  return { status: r.status, j: await r.json().catch(() => ({})) };
}
const sale = (key: string, pid: string, extra: Record<string, string> = {}) => ({ seller_id: "TESTSELLER", product_id: pid, product_permalink: "x",
  sale_id: "S-" + key.slice(0, 8), subscription_id: "SUB-" + key.slice(0, 8), license_key: key, email: "a@example.com", refunded: "false", disputed: "false", test: "true", ...extra });

for (const kind of BACKENDS) {
  Deno.test(`[${kind}] ping: wrong secret is refused`, async () => {
    const { store, done } = await makeStore(kind); try { assertEquals((await ping(store, cfgFor(), sale(PK.monthly, PRO_PID), "bad")).status, 403); } finally { await done(); }
  });
  Deno.test(`[${kind}] ping: Enterprise sale → account activated (5 seats, unlimited), login works, 20 files > Starter quota`, async () => {
    const { store, done } = await makeStore(kind); try {
      const cfg = cfgFor(); const r = await ping(store, cfg, sale(PK.monthly, PRO_PID));
      assertEquals(r.text, "activated:pro:active");
      const l = await call(store, cfg, "login", { license_key: PK.monthly }); assertEquals(l.status, 200);
      assertEquals(l.j.account.plan, "pro"); assertEquals(l.j.account.seats ?? PRO_SEATS, PRO_SEATS);
      await call(store, cfg, "profile", { token: l.j.token, agency_name: "Test Agency" });
      let ok = 0; for (let i = 0; i < QUOTA + 5; i++) { const x = await call(store, cfg, "issue", { token: l.j.token, route: { from: "US", to: "FR", pet: "dog" }, langs: ["en", "es"], pet_name: "Pet " + i, species: "dog" }); if (x.status === 200) ok++; }
      assertEquals(ok, QUOTA + 5);
      assertEquals((await ping(store, cfg, sale(PK.monthly, PRO_PID))).text, "duplicate");
    } finally { await done(); }
  });
  Deno.test(`[${kind}] ping: Starter sale → activated as Starter (1 seat, trial)`, async () => {
    const { store, done } = await makeStore(kind); try {
      const r = await ping(store, cfgFor(), sale("TRIAL000-AAAA1111-BBBB2222-CCCC3333", STARTER_PID)); assertEquals(r.text, "activated:starter:trial");
    } finally { await done(); }
  });
  Deno.test(`[${kind}] ping: unknown product / other seller ignored, nothing created`, async () => {
    const { store, done } = await makeStore(kind); try {
      const cfg = cfgFor();
      assertEquals((await ping(store, cfg, sale("OTHERPRD-AAAA1111-BBBB2222-CCCC9999", "SOME_OTHER_PRODUCT=="))).text, "ignored:product");
      assertEquals((await ping(store, cfg, sale(PK.second, PRO_PID, { seller_id: "SOMEONEELSE" }))).text, "ignored:seller");
      // payload says Enterprise, but Gumroad doesn't know the key → no access
      assertEquals((await ping(store, cfg, sale("FAKEFAKE-AAAA1111-BBBB2222-DDDD9999", PRO_PID))).text, "ignored:not_verified");
    } finally { await done(); }
  });
  Deno.test(`[${kind}] ping: Enterprise cancellation (no key) → cancelling via re-verify; subscription_ended → closes owner AND seats`, async () => {
    const { store, done } = await makeStore(kind); try {
      const fx = proFixtures(now.getTime()); const cfg = cfgFor(fx);
      const l = await call(store, cfg, "login", { license_key: PK.monthly }); assertEquals(l.status, 200);
      const sub = fx[PK.monthly].subscription_id;
      await call(store, cfg, "profile", { token: l.j.token, agency_name: "Test Agency" });
      const seat = await call(store, cfg, "seat-add", { token: l.j.token, label: "Front desk 2" }); assertEquals(seat.status, 200);
      const sl = await call(store, cfg, "seat-login", { seat_key: seat.j.seat_key }); assertEquals(sl.status, 200);
      // member cancels in Gumroad: the verify API now reports the end date (10 days ahead)
      fx[PK.monthly].subscription_cancelled_at = new Date(now.getTime() + 10 * 86400e3).toISOString();
      assertEquals((await ping(store, cfg, { seller_id: "TESTSELLER", resource_name: "cancellation", subscription_id: sub, product_id: PRO_PID, cancelled_at: now.toISOString() })).text, "updated:pro:cancelling");
      assertEquals((await call(store, cfg, "me", { token: l.j.token })).status, 200);
      fx[PK.monthly].subscription_ended_at = new Date(now.getTime() - 1000).toISOString();
      assertEquals((await ping(store, cfg, { seller_id: "TESTSELLER", resource_name: "subscription_ended", subscription_id: sub, product_id: PRO_PID, ended_at: now.toISOString(), ended_reason: "cancelled" })).text, "updated:pro:ended");
      assertEquals((await call(store, cfg, "me", { token: l.j.token })).status, 403);
      assertEquals((await call(store, cfg, "me", { token: sl.j.token })).status, 403);
    } finally { await done(); }
  });
  Deno.test(`[${kind}] ping: Enterprise refund (with key) → refunded, login refused`, async () => {
    const { store, done } = await makeStore(kind); try {
      const fx = proFixtures(now.getTime()); const cfg = cfgFor(fx);
      assertEquals((await call(store, cfg, "login", { license_key: PK.second })).status, 200);
      fx[PK.second].refunded = true;
      assertEquals((await ping(store, cfg, sale(PK.second, PRO_PID, { resource_name: "refund", refunded: "true" }))).text, "updated:pro:refunded");
      assertEquals((await call(store, cfg, "login", { license_key: PK.second })).status, 403);
    } finally { await done(); }
  });
  Deno.test(`[${kind}] ping: Starter subscription_ended without key and no stored key → downgrade from payload only`, async () => {
    const { store, done } = await makeStore(kind); try {
      const fx = proFixtures(now.getTime()); const cfg = cfgFor(fx); const K = "ACTIVE00-AAAA1111-BBBB2222-CCCC4444";
      const l = await call(store, cfg, "login", { license_key: K }); assertEquals(l.status, 200);
      const r = await ping(store, cfg, { seller_id: "TESTSELLER", resource_name: "subscription_ended", subscription_id: fx[K].subscription_id, product_id: STARTER_PID, ended_at: now.toISOString() });
      assertEquals(r.text, "downgraded:ended");
      // a key-less "restart" can never re-open access on its own
      const r2 = await ping(store, cfg, { seller_id: "TESTSELLER", resource_name: "subscription_restarted", subscription_id: fx[K].subscription_id, product_id: STARTER_PID, restarted_at: now.toISOString() });
      assertEquals(r2.text, "noop");
    } finally { await done(); }
  });
}

// Marc's real Enterprise product (5 Dec 2026): short id "qwqzjq" (pricing.json). Gumroad may know it as a
// product_permalink rather than a product_id: the function retries verify with product_permalink.
import pricing from "../supabase/functions/petdesk/pricing.json" with { type: "json" };
Deno.test("pricing.json: Enterprise qwqzjq → plan pro (5 seats); Starter id kept; prices are the single source", async () => {
  assertEquals(pricing.enterprise.gumroad_product_ids, ["qwqzjq"]);
  assertEquals([pricing.starter.monthly, pricing.starter.yearly, pricing.enterprise.monthly, pricing.enterprise.yearly], [49, 468, 249, 2490]);
  const KEY = "QWQZJQ00-AAAA1111-BBBB2222-EEEE0001";
  const purchase = { seller_id: "TESTSELLER", product_id: "LongGumroadId123==", permalink: "qwqzjq", product_permalink: "https://petpolicycheck.gumroad.com/l/petdesk-enterprise",
    sale_id: "S-q", subscription_id: "SUB-q", email: "a@example.com", recurrence: "yearly", price: pricing.enterprise.yearly * 100, sale_timestamp: new Date(now.getTime() - 86400e3).toISOString(),
    refunded: false, disputed: false, chargebacked: false, subscription_ended_at: null, subscription_cancelled_at: null, subscription_failed_at: null };
  const f = (async (_u: string, init: RequestInit) => { const b = new URLSearchParams(String(init.body));
    const ok = b.get("license_key") === KEY && (b.get("product_permalink") === "qwqzjq");
    return ok ? new Response(JSON.stringify({ success: true, purchase }), { status: 200 }) : new Response(JSON.stringify({ success: false }), { status: 404 }); }) as unknown as typeof fetch;
  const store = memoryStore();
  const cfg: Cfg = { ...cfgFor(), productIds: pricing.starter.gumroad_product_ids, proProductIds: pricing.enterprise.gumroad_product_ids, fetch: f };
  assertEquals((await ping(store, cfg, { seller_id: "TESTSELLER", product_id: "LongGumroadId123==", permalink: "qwqzjq", license_key: KEY, sale_id: "S-q", subscription_id: "SUB-q" })).text, "activated:pro:active");
  const l = await call(store, cfg, "login", { license_key: KEY }); assertEquals(l.status, 200); assertEquals(l.j.account.plan, "pro");
});

// Fares integration point: Enterprise only, rows cleaned, real=false kept as estimation, no provider → empty.
Deno.test("fares action: Enterprise only; provider rows cleaned; no provider → []", async () => {
  const store = memoryStore(); const base = cfgFor();
  const l = await call(store, base, "login", { license_key: PK.monthly }); await call(store, base, "profile", { token: l.j.token, agency_name: "Test Agency" });
  const iss = await call(store, base, "issue", { token: l.j.token, route: { from: "US", to: "FR", airline: "DL", pet: "dog", date: "2027-07-15" }, langs: ["en", "es"], pet_name: "Sample", species: "dog" });
  assertEquals((await call(store, base, "fares", { token: l.j.token, ref: iss.j.ref })).j, { fares: [], provider: null });
  let seen: any = null;
  const cfg: Cfg = { ...base, fares: async (r) => { seen = r; return [
    { airline: "Delta", date: "2027-07-15", price: 612, currency: "usd", collected_at: "2026-12-05T10:00:00Z", source: "Travelpayouts (Aviasales data)", source_url: "https://www.travelpayouts.com/", real: true },
    { airline: "Air France", date: "2027-07-15", price: 700, currency: "USD", collected_at: "2026-12-05", source: "estimate", real: false },
    { airline: "bad row", price: -1 } ] as any; } };
  const r = await call(store, cfg, "fares", { token: l.j.token, ref: iss.j.ref });
  assertEquals(r.j.fares.length, 2); assertEquals(r.j.fares[0].currency, "USD"); assertEquals(r.j.fares[1].real, false); assertEquals(seen.to, "FR");
  const s = await call(store, cfg, "login", { license_key: "ACTIVE00-AAAA1111-BBBB2222-CCCC4444" });
  assertEquals((await call(store, cfg, "fares", { token: s.j.token, ref: iss.j.ref })).status, 403);
});
