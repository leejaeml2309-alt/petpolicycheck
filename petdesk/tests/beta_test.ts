// deno test -A tests/beta_test.ts — beta access without card (local, mocked Gumroad, in-memory store).
// Test codes below are fixtures generated for this test only; no real code is created.
import { assertEquals, assert } from "jsr:@std/assert@1";
import { handle, sha256hex, handlePing } from "../supabase/functions/petdesk/core.ts";
import { memoryStore } from "../supabase/functions/petdesk/memory.ts";
import { proFixtures, PK, PRO_PID } from "./pro_fixtures.ts";
import { mockFetch, STARTER_PID } from "./fixtures.ts";

const O = "https://petpolicycheck.com";
const DAY = 86400e3;
const B = {
  solo: "PDB-AAAAAA-BBBBBB-CCCCCC-DDDDDD",
  agency: "PDB-EEEEEE-FFFFFF-GGGGGG-HHHHHH",
  revoked: "PDB-JJJJJJ-KKKKKK-MMMMMM-NNNNNN",
  unknown: "PDB-PPPPPP-QQQQQQ-RRRRRR-SSSSSS",
};
const GUM_STARTER = "ACTIVE00-AAAA1111-BBBB2222-CCCC4444";

async function setup(start = new Date("2027-01-05T00:30:00Z")) {
  const clock = { now: new Date(start) };
  const store = memoryStore();
  const log: string[] = [];
  const cfg: any = { productIds: [STARTER_PID], proProductIds: [PRO_PID], verifyUrl: "mock://v", secret: "test-session-key-0123456789abcdef0123456789",
    origins: [O], fetch: mockFetch(proFixtures(start.getTime()), log), now: () => clock.now, pingSecret: "pp" };
  const call = async (a: string, body: unknown) => {
    const r = await handle(new Request(`${O}/functions/v1/petdesk/${a}`, { method: "POST", headers: { origin: O, "content-type": "application/json" }, body: JSON.stringify(body) }), store, cfg);
    return { s: r.status, j: await r.json().catch(() => ({})), h: r.headers };
  };
  const seed = async (code: string, plan: "starter" | "pro", label: string) => {
    await store.upsert({ license_hash: await sha256hex(code), license_last4: code.slice(-4), plan, gumroad_product_id: "beta", status: "active",
      seats: plan === "pro" ? 5 : 1, is_beta: true, beta_label: label, session_nonce: null } as any);
  };
  await seed(B.solo, "starter", "fixture solo");
  await seed(B.agency, "pro", "fixture agency");
  await seed(B.revoked, "starter", "fixture revoked");
  // internal owner (Timothy-like lifetime access is a Gumroad pro row; internal owner is Marc) — represented by a pro Gumroad login below
  return { clock, store, cfg, call, log };
}
const acct = (store: any, hash: string) => store._dump().acc.find((a: any) => a.license_hash === hash);

Deno.test("beta: valid Solo code opens access, plan starter, 30 days from first login, code not stored in clear", async () => {
  const { call, store, log } = await setup();
  const r = await call("login", { license_key: B.solo });
  assertEquals(r.s, 200);
  assertEquals(r.j.account.plan, "starter");
  assertEquals(r.j.account.beta, true);
  assertEquals(r.j.account.access_until, "2027-02-04T00:30:00.000Z");
  assertEquals(log.length, 0, "beta login never calls Gumroad");
  const row = acct(store, await sha256hex(B.solo));
  assert(!JSON.stringify(store._dump()).includes(B.solo), "plain code not stored");
  assertEquals(row.beta_label, "fixture solo");
  assert(!("beta_label" in r.j.account), "label not returned");
  const me = await call("me", { token: r.j.token });
  assertEquals(me.s, 200);
  assertEquals(me.j.account.beta, true);
});

Deno.test("beta: code typed with spaces or lower case is accepted", async () => {
  const { call } = await setup();
  const r = await call("login", { license_key: " pdb-aaaaaa - bbbbbb-cccccc-dddddd " });
  assertEquals(r.s, 200);
});

Deno.test("beta: Agency · Team code opens plan pro with 5 seats", async () => {
  const { call } = await setup();
  const r = await call("login", { license_key: B.agency });
  assertEquals(r.s, 200);
  assertEquals(r.j.account.plan, "pro");
  assertEquals(r.j.account.beta, true);
  assertEquals(r.j.account.seats, 5);
  const seats = await call("seats", { token: r.j.token });
  assertEquals(seats.s, 200);
});

Deno.test("beta: second login does not restart the 30 days; one device at a time", async () => {
  const { call, clock } = await setup();
  const a = await call("login", { license_key: B.solo });
  const b = await call("login", { license_key: B.solo }); // same day: the first 12 h token is still readable
  assertEquals(b.s, 200);
  assertEquals((await call("me", { token: a.j.token })).j.error, "session_replaced");
  assertEquals((await call("me", { token: b.j.token })).s, 200);
  clock.now = new Date(clock.now.getTime() + 10 * DAY);
  const c = await call("login", { license_key: B.solo });
  assertEquals(c.s, 200);
  assertEquals(c.j.account.access_until, a.j.account.access_until, "later login keeps the original end date");
});

Deno.test("beta: expired after 30 days, server refuses login and existing session", async () => {
  const { call, clock } = await setup();
  const a = await call("login", { license_key: B.solo });
  clock.now = new Date("2027-02-04T00:29:59Z");
  const again = await call("login", { license_key: B.solo });
  assertEquals(again.s, 200, "still valid one second before the end");
  clock.now = new Date("2027-02-04T00:30:00Z");
  const me = await call("me", { token: again.j.token });
  assertEquals(me.s, 403);
  assertEquals(me.j.error, "ended");
  const li = await call("login", { license_key: B.solo });
  assertEquals(li.s, 403);
  assertEquals(li.j.error, "ended");
  const st = await call("beta-status", { beta_code: B.solo });
  assertEquals(st.s, 403);
  assertEquals(st.j.error, "ended");
  void a;
});

Deno.test("beta: session older than 6 h is not sent to Gumroad and stays open before the end", async () => {
  const { call, clock, log } = await setup();
  const a = await call("login", { license_key: B.agency });
  clock.now = new Date(clock.now.getTime() + 7 * 3600e3);
  const me = await call("me", { token: a.j.token });
  assertEquals(me.s, 200);
  assertEquals(log.length, 0);
});

Deno.test("beta: revoked code is refused immediately, including an open session", async () => {
  const { call, store, clock } = await setup();
  const a = await call("login", { license_key: B.revoked });
  assertEquals(a.s, 200);
  const row = acct(store, await sha256hex(B.revoked));
  await store.update(row.id, { beta_revoked_at: clock.now.toISOString(), status: "ended", session_nonce: null } as any);
  const li = await call("login", { license_key: B.revoked });
  assertEquals(li.s, 403);
  assertEquals(li.j.error, "beta_revoked");
  const st = await call("beta-status", { beta_code: B.revoked });
  assertEquals(st.s, 403);
  assertEquals(st.j.error, "beta_revoked");
});

Deno.test("beta: revoked while the session is still open -> next call 403", async () => {
  const { call, store, clock } = await setup();
  const a = await call("login", { license_key: B.solo });
  const row = acct(store, await sha256hex(B.solo));
  await store.update(row.id, { beta_revoked_at: clock.now.toISOString() } as any); // nonce left as is
  const me = await call("me", { token: a.j.token });
  assertEquals(me.s, 403);
  assertEquals(me.j.error, "beta_revoked");
});

Deno.test("beta: unknown or malformed beta code refused", async () => {
  const { call } = await setup();
  const u = await call("login", { license_key: B.unknown });
  assertEquals(u.s, 403);
  assertEquals(u.j.error, "invalid");
  const m = await call("login", { license_key: "PDB-123" });
  assertEquals(m.s, 400);
  const st = await call("beta-status", { beta_code: B.unknown });
  assertEquals(st.s, 403);
  assertEquals(st.j.error, "beta_unknown");
});

Deno.test("beta-status: valid code is active and does not replace the open session", async () => {
  const { call } = await setup();
  const a = await call("login", { license_key: B.solo });
  const st = await call("beta-status", { beta_code: B.solo });
  assertEquals(st.s, 200);
  assertEquals(st.j.active, true);
  assertEquals(st.j.access_until, a.j.account.access_until);
  assertEquals(st.h.get("access-control-allow-origin"), O);
  assertEquals((await call("me", { token: a.j.token })).s, 200);
});

Deno.test("Gumroad keys unchanged: Solo starter, Agency pro, ended refused, no beta flag", async () => {
  const { call, log } = await setup();
  const s = await call("login", { license_key: GUM_STARTER });
  assertEquals(s.s, 200);
  assertEquals(s.j.account.plan, "starter");
  assert(!s.j.account.beta);
  const p = await call("login", { license_key: PK.monthly });
  assertEquals(p.s, 200);
  assertEquals(p.j.account.plan, "pro");
  assertEquals(p.j.account.status, "active");
  assert(!p.j.account.beta);
  assertEquals((await call("me", { token: p.j.token, license_key: PK.monthly })).s, 200);
  assertEquals((await call("login", { license_key: PK.expired })).s, 403);
  assertEquals((await call("login", { license_key: "nope" })).j.error, "bad_key_format");
  assert(log.length > 0, "Gumroad still consulted for license keys");
});

Deno.test("Gumroad ping cannot change a beta account", async () => {
  const { call, store, cfg, clock } = await setup();
  await call("login", { license_key: B.solo });
  const before = { ...acct(store, await sha256hex(B.solo)) };
  const res = await handlePing(store, cfg, { resource_name: "refund", license_key: B.solo, refunded: "true", sale_id: "X1" }, clock.now);
  assertEquals(res, "ignored:beta");
  const after = acct(store, await sha256hex(B.solo));
  assertEquals(after.status, before.status);
  assertEquals(after.access_until, before.access_until);
});

Deno.test("beta: client files stay stored after the end date", async () => {
  const { call, store, clock } = await setup();
  const a = await call("login", { license_key: B.agency });
  const row = acct(store, await sha256hex(B.agency));
  const prof = await call("profile", { token: a.j.token, agency_name: "Fixture Agency" });
  assertEquals(prof.s, 200);
  const iss = await call("issue", { token: a.j.token, route: { from: "US", to: "FR" }, langs: ["en", "es"], client_ref: "fixture", pet_name: "Fixture", species: "dog" });
  assert(iss.s === 200 || iss.s === 201, "issue status " + iss.s + " " + JSON.stringify(iss.j));
  const n1 = store._dump().pass.filter((p: any) => p.account_id === row.id).length;
  assertEquals(n1, 1);
  clock.now = new Date(clock.now.getTime() + 29 * DAY + 20 * 3600e3); // day 30, token still within its 12 h
  const late = await call("login", { license_key: B.agency });
  assertEquals(late.s, 200);
  clock.now = new Date(clock.now.getTime() + 5 * 3600e3); // past the 30-day end, token still valid
  assertEquals((await call("me", { token: late.j.token })).s, 403);
  const n2 = store._dump().pass.filter((p: any) => p.account_id === row.id).length;
  assertEquals(n2, 1, "files kept after expiry");
});
