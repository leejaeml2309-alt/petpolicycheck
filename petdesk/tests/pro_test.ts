// Pet Desk PRO — table-driven tests. Every case runs twice: against the in-memory store and against the
// LOCAL Postgres (petdesk_pro_local, 001 + Pro migration, queries as service_role).
//   deno test -A tests/pro_test.ts            (set PETDESK_SKIP_PG=1 to run memory only)
// Gumroad is MOCKED (no network). No secret is printed: the Starter test key file is read but never logged.
import { assert, assertEquals } from "jsr:@std/assert@1";
import { handle, parseUpdates, VERIFY_FIELDS, _clearUpdatesCache, type Store, type Cfg } from "../supabase/functions/petdesk/core.ts";
import { memoryStore } from "../supabase/functions/petdesk/memory.ts";
import { mockFetch } from "./fixtures.ts";
import { proFixtures, PK, PRO_PID, STARTER_PID } from "./pro_fixtures.ts";
import { K_STARTER } from "./pro_keys.ts";

const O = "https://petpolicycheck.com";
const ROOT = new URL("../../", import.meta.url).pathname;
const UPDATES_HTML = await Deno.readTextFile(ROOT + "site/updates.html");
const AIRLINE_SLUGS = [...Deno.readDirSync(ROOT + "data/airlines")].map((f) => f.name.replace(/\.json$/, "")).sort();
const BACKENDS = Deno.env.get("PETDESK_SKIP_PG") ? ["memory"] : ["memory", "pg"];

async function makeStore(kind: string): Promise<{ store: Store; done: () => Promise<void> }> {
  if (kind === "memory") return { store: memoryStore(), done: async () => {} };
  const { pgStore } = await import("./local/pg_store.ts");
  const { resetDb } = await import("./local/reset.ts");
  await resetDb();
  const s = pgStore(); return { store: s, done: () => s.end() };
}
function setup(store: Store, now = new Date(), fx = proFixtures(now.getTime())) {
  const log: string[] = []; const logos = new Map<string, Uint8Array>();
  const cfg: Cfg = { productIds: [STARTER_PID], proProductIds: [PRO_PID], verifyUrl: "mock://v", secret: "test-session-key-0123456789abcdef0123456789",
    origins: [O], fetch: mockFetch(fx, log), now: () => now, pingSecret: "pp", siteBase: O,
    updatesFetch: (async () => new Response(UPDATES_HTML, { status: 200 })) as typeof fetch,
    logoStore: { async put(p, b) { logos.set(p, b); }, async get(p) { return logos.get(p) ?? null; } } };
  const call = async (a: string, body: unknown) => {
    const r = await handle(new Request(`${O}/functions/v1/petdesk/${a}`, { method: "POST", headers: { origin: O, "content-type": "application/json" }, body: JSON.stringify(body) }), store, cfg);
    const txt = await r.text(); let j: any; try { j = JSON.parse(txt); } catch { j = txt; } return { s: r.status, j, h: r.headers };
  };
  const get = async (path: string) => { const r = await handle(new Request(`${O}/functions/v1/petdesk/${path}`), store, cfg); return { s: r.status, j: await r.json(), h: r.headers }; };
  return { call, get, cfg, log, logos };
}
function t(name: string, fn: (store: Store) => Promise<void>) {
  for (const b of BACKENDS) Deno.test({ name: `[${b}] ${name}`, sanitizeResources: false, sanitizeOps: false, async fn() {
    const { store, done } = await makeStore(b); _clearUpdatesCache();
    try { await fn(store); } finally { await done(); }
  } });
}
const route = { from: "US", to: "FR", airline: "air-france", pet: "dog", date: "2026-12-20" };
async function proOwner(call: any, key = PK.monthly, agency = "Blue Sky Pet Relocation") {
  const l = await call("login", { license_key: key }); assertEquals(l.s, 200, "pro login");
  await call("profile", { token: l.j.token, agency_name: agency }); return l.j.token as string;
}

// 1. Gumroad mock: active / expired / refunded (+ yearly, cancelling, failed, chargeback), no Pro trial ----------
const GUMROAD_CASES: Array<[string, string, number, string, string]> = [
  // name, key, http, plan or "", status-or-error
  ["Pro monthly, day 3 = active (no free trial)", PK.monthly, 200, "pro", "active"],
  ["Pro yearly ($1,428) = active", PK.yearly, 200, "pro", "active"],
  ["Pro cancelled, period not over = cancelling", PK.cancelling, 200, "pro", "cancelling"],
  ["Pro expired (ended 2 days ago) = refused", PK.expired, 403, "", "ended"],
  ["Pro failed payment in the past = refused", PK.failed, 403, "", "ended"],
  ["Pro refunded = refused at once", PK.refunded, 403, "", "refunded"],
  ["Pro chargeback = refused at once", PK.chargeback, 403, "", "refunded"],
  ["Starter trial still = trial (unchanged)", "TRIAL000-AAAA1111-BBBB2222-CCCC3333", 200, "starter", "trial"],
  ["Unknown product = invalid", "OTHERPRD-AAAA1111-BBBB2222-CCCC9999", 403, "", "invalid"],
];
t("Gumroad mock matrix (active / expired / refunded …)", async (store) => {
  const { call, log } = setup(store);
  for (const [name, key, http, plan, st] of GUMROAD_CASES) {
    const r = await call("login", { license_key: key });
    assertEquals(r.s, http, name);
    if (http === 200) { assertEquals([r.j.account.plan, r.j.account.status], [plan, st], name); if (plan === "pro") assertEquals(r.j.account.trial_ends_approx, null, name + " (no trial date)"); }
    else assertEquals(r.j.error, st, name);
  }
  assert(log.every((l) => l.includes("increment_uses_count=false")), "never burns license uses");
});
t("Pro refund / expiry mid-session closes the owner AND every team seat (sealed-key re-check)", async (store) => {
  for (const [label, over, err] of [["refund", { refunded: true }, "refunded"], ["expiry", { subscription_ended_at: "PAST" }, "ended"]] as const) {
    const now = new Date(); const s = setup(store, now);
    const owner = await proOwner(s.call, PK.second, "Agency " + label);
    const add = await s.call("seat-add", { token: owner, label: "Desk 2" });
    const m = await s.call("seat-login", { seat_key: add.j.seat_key }); assertEquals(m.s, 200, label);
    const fx = proFixtures(now.getTime()); const p = { ...fx[PK.second], ...over } as any;
    if (p.subscription_ended_at === "PAST") p.subscription_ended_at = new Date(now.getTime() - 3600e3).toISOString();
    (s.cfg as any).fetch = mockFetch({ ...fx, [PK.second]: p });
    (s.cfg as any).now = () => new Date(now.getTime() + 7 * 3600e3);            // > 6 h: re-check due
    const r = await s.call("me", { token: m.j.token });                          // member never sends the license key
    assertEquals([r.s, r.j.error], [403, err], label + ": member blocked");
    assertEquals((await s.call("me", { token: owner })).j.error, err, label + ": owner blocked");
    assertEquals((await s.call("seat-login", { seat_key: add.j.seat_key })).j.error, err, label + ": seat re-login blocked");
  }
});

// 2. Quota: Starter 15 / month vs Pro unlimited ---------------------------------------------------------------
const QUOTA_CASES = [
  { name: "Starter: 15 ok, 16th refused", key: "ACTIVE00-AAAA1111-BBBB2222-CCCC4444", n: 16, okUntil: 15, limit: 15 },
  { name: "Pro: 120 ok, no limit (crosses ref 099→100)", key: PK.monthly, n: 120, okUntil: 120, limit: null },
];
t("Pro vs Starter quota", async (store) => {
  const { call } = setup(store);
  for (const c of QUOTA_CASES) {
    const tok = c.limit === null ? await proOwner(call, c.key) : (await call("login", { license_key: c.key })).j.token;
    const refs = new Set<string>();
    for (let i = 1; i <= c.n; i++) {
      const r = await call("issue", { token: tok, license_key: c.key, route, langs: ["en", "es"], pet_name: "Future", species: "dog", client_ref: "C-" + i });
      if (i <= c.okUntil) { assertEquals(r.s, 200, `${c.name} #${i}`); refs.add(r.j.ref); }
      else assertEquals([r.s, r.j.error], [429, "quota_reached"], `${c.name} #${i}`);
    }
    assertEquals(refs.size, c.okUntil, c.name + ": refs unique");
    const me = await call("me", { token: tok, license_key: c.key });
    assertEquals([me.j.account.quota.used, me.j.account.quota.limit], [c.okUntil, c.limit], c.name);
  }
});

// 3. Seats: 5 OK, 6th refused with a clear error; re-login bumps only that seat's old device ---------------------
t("5 seats ok, 6th refused; per-seat device bump; owner-only management", async (store) => {
  const { call } = setup(store);
  const owner = await proOwner(call);
  const keys: string[] = []; const toks: string[] = [owner];
  const SEAT_CASES = [["Desk 2", 200], ["Desk 3", 200], ["Desk 4", 200], ["Desk 5", 200], ["Desk 6", 409]] as const;
  for (const [label, http] of SEAT_CASES) {
    const r = await call("seat-add", { token: owner, label });
    assertEquals(r.s, http, label);
    if (http === 200) { keys.push(r.j.seat_key); assert(/^PDS-/.test(r.j.seat_key)); const l = await call("seat-login", { seat_key: r.j.seat_key }); assertEquals(l.s, 200); toks.push(l.j.token); }
    else { assertEquals(r.j.error, "seat_limit"); assertEquals([r.j.used, r.j.max], [5, 5]); assertEquals(r.j.message, "All 5 seats are in use. Remove a seat first."); }
  }
  for (const tk of toks) assertEquals((await call("me", { token: tk })).s, 200, "5 devices signed in at once");
  assertEquals((await call("seats", { token: owner })).j.used, 5);
  // same seat on a new device: old device bumped, others untouched
  const again = await call("seat-login", { seat_key: keys[0] });
  assertEquals((await call("me", { token: toks[1] })).j.error, "session_replaced");
  assertEquals((await call("me", { token: again.j.token })).s, 200);
  assertEquals((await call("me", { token: toks[2] })).s, 200);
  // owner on a new device bumps only the owner's old device
  const owner2 = (await call("login", { license_key: PK.monthly })).j.token;
  assertEquals((await call("me", { token: owner })).j.error, "session_replaced");
  assertEquals((await call("me", { token: toks[3] })).s, 200);
  // members cannot manage seats or the agency profile
  assertEquals((await call("seat-add", { token: toks[2], label: "x" })).j.error, "owner_only");
  assertEquals((await call("profile", { token: toks[2], agency_name: "x" })).j.error, "owner_only");
  // revoke frees a seat; revoked token is refused; a new seat can then be added
  const list = (await call("seats", { token: owner2 })).j.members;
  assertEquals((await call("seat-revoke", { token: owner2, seat_id: list[1].id })).s, 200);
  assertEquals((await call("me", { token: toks[2] })).j.error, "seat_revoked");
  assertEquals((await call("seat-login", { seat_key: keys[1] })).j.error, "seat_revoked_or_unknown");
  assertEquals((await call("seat-add", { token: owner2, label: "Desk 6" })).s, 200);
  assertEquals((await call("seat-add", { token: owner2, label: "Desk 7" })).j.error, "seat_limit");
  // reset: new key, old key dead, device signed out
  const reset = await call("seat-reset", { token: owner2, seat_id: list[2].id });
  assertEquals((await call("seat-login", { seat_key: keys[2] })).s, 403);
  assertEquals((await call("seat-login", { seat_key: reset.j.seat_key })).s, 200);
  // the store itself refuses a 6th active seat even if the function check is bypassed (SQL trigger in pg)
  let threw = ""; try { await store.addSeat((await store.getSeat(list[0].id))!.account_id, "Bypass", "h-bypass", "0000"); } catch (e) { threw = String((e as Error).message); }
  assert(threw.includes("seat_limit"), "store-level seat cap: " + threw);
});
t("Starter keeps 1 seat; Pro-only actions refused on Starter", async (store) => {
  const { call } = setup(store);
  const k = "ACTIVE00-AAAA1111-BBBB2222-CCCC4444";
  const a = (await call("login", { license_key: k })).j.token; const b = (await call("login", { license_key: k })).j.token;
  assertEquals((await call("me", { token: a, license_key: k })).j.error, "session_replaced");
  for (const act of ["seat-add", "seats", "alerts", "export", "logo", "badge", "passport-status"])
    assertEquals((await call(act, { token: b, license_key: k, label: "x" })).j.error, "pro_only", act);
});

// 4. Public verify: exactly 6 fields, nothing else -------------------------------------------------------------
t("verify endpoint returns only the 6 allowed fields", async (store) => {
  const { call, get } = setup(store);
  const owner = await proOwner(call);
  const r = await call("issue", { token: owner, route: { ...route, state: "CA" }, langs: ["en", "it"], pet_name: "Future", species: "dog", client_ref: "CLIENT-SECRET-REF" });
  assertEquals(r.s, 200); assertEquals(r.j.quota, null);
  assert(r.j.verify_url.startsWith(O + "/verify/?v=")); assertEquals(r.j.white_label.agency_name, "Blue Sky Pet Relocation");
  const v = await get("verify?v=" + r.j.verify_id);
  assertEquals(v.s, 200);
  assertEquals(Object.keys(v.j).sort(), [...VERIFY_FIELDS].sort());
  assertEquals(v.j, { pet_name: "Future", species: "dog", corridor: "US (CA) → FR", date: new Date().toISOString().slice(0, 10), agency: "Blue Sky Pet Relocation", status: "valid" });
  const raw = JSON.stringify(v.j);
  for (const leak of ["CLIENT-SECRET-REF", "agency@example.com", "air-france", "2026-12-20", r.j.ref, PK.monthly.slice(-4)]) assert(!raw.includes(leak), "no leak: " + leak);
  assertEquals(v.h.get("access-control-allow-origin"), "*");
  const VERIFY_CASES: Array<[string, number, string]> = [["verify?v=" + "a".repeat(20), 404, "not_found"], ["verify?v=short", 400, "bad_verify_id"], ["verify?v=" + r.j.ref, 400, "bad_verify_id"]];
  for (const [p, http, err] of VERIFY_CASES) { const x = await get(p); assertEquals([x.s, x.j.error], [http, err], p); }
  assertEquals((await call("passport-status", { token: owner, ref: r.j.ref, status: "revoked" })).s, 200);
  assertEquals((await get("verify?v=" + r.j.verify_id)).j.status, "revoked");
  // another agency cannot revoke it
  const other = await proOwner(call, PK.second, "Other Agency");
  assertEquals((await call("passport-status", { token: other, ref: r.j.ref, status: "valid" })).s, 404);
  // validation
  assertEquals((await call("issue", { token: owner, route, langs: ["en", "es"], species: "dog" })).j.error, "pet_name");
  assertEquals((await call("issue", { token: owner, route, langs: ["en", "es"], pet_name: "X", species: "horse" })).j.error, "species");
  const noAgency = (await call("login", { license_key: PK.yearly })).j.token;
  assertEquals((await call("issue", { token: noAgency, route, langs: ["en", "es"], pet_name: "X", species: "cat" })).j.error, "agency_name_required");
});

// 5. Alerts: unlimited subscriptions, flagged from the dated Updates log -------------------------------------------
t("alert subscriptions unlimited (Pro) vs watchlist 5 (Starter); matched on /updates.html", async (store) => {
  const { call } = setup(store, new Date("2026-11-26T04:00:00Z"));
  const owner = await proOwner(call);
  const many = [...AIRLINE_SLUGS, ...Array.from({ length: 200 }, (_, i) => "route-watch-" + i)];
  const ALERT_CASES: Array<[string, string[], number]> = [["all airlines", AIRLINE_SLUGS, 200], ["airlines + 200 more", many, 200], ["none", [], 200]];
  for (const [n, slugs, http] of ALERT_CASES) {
    const r = await call("watch", { token: owner, slugs }); assertEquals(r.s, http, n);
    assertEquals((await call("me", { token: owner })).j.account.watch.length, slugs.length, n);
  }
  const k = "ACTIVE00-AAAA1111-BBBB2222-CCCC4444"; const st = (await call("login", { license_key: k })).j.token;
  assertEquals((await call("watch", { token: st, license_key: k, slugs: AIRLINE_SLUGS.slice(0, 6) })).j.error, "watch_limit");
  // matching against the real Updates page
  await call("watch", { token: owner, slugs: AIRLINE_SLUGS });
  const all = parseUpdates(UPDATES_HTML); assert(all.length > 0, "updates parsed");
  const a1 = await call("alerts", { token: owner, mark_seen: true });
  assertEquals(a1.s, 200); assertEquals(a1.j.items.length, all.filter((u) => AIRLINE_SLUGS.includes(u.slug)).length);
  assert(a1.j.new_count > 0, "first visit: dated items are new");
  const a2 = await call("alerts", { token: owner });
  assertEquals(a2.j.new_count, 0, "after mark_seen nothing is new");
  assert(!JSON.stringify(a2.j).toLowerCase().includes("real-time"), "no real-time wording");
  // subset subscription only returns that airline
  await call("watch", { token: owner, slugs: ["delta"] });
  const a3 = await call("alerts", { token: owner }); assert(a3.j.items.every((i: any) => i.slug === "delta") && a3.j.items.length >= 1);
});

// 6. S2/S3 hooks: export (own rows only), logo (png/jpg only), badge (subscription) -----------------------------
t("hooks: export, logo, badge", async (store) => {
  const { call, get, logos } = setup(store);
  const owner = await proOwner(call); const other = await proOwner(call, PK.second, "Other Agency");
  await call("issue", { token: owner, route, langs: ["en", "es"], pet_name: "=HYPERLINK(1)", species: "cat", client_ref: "A,1" });
  await call("issue", { token: other, route, langs: ["en", "it"], pet_name: "Nope", species: "dog" });
  const j = await call("export", { token: owner, format: "json" }); assertEquals(j.j.rows.length, 1);
  const c = await call("export", { token: owner, format: "csv" });
  assert(c.h.get("content-type")!.startsWith("text/csv")); assert(c.j.includes("'=HYPERLINK(1)") && c.j.includes('"A,1"') && !c.j.includes("Nope"));
  const png = btoa(String.fromCharCode(0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0));
  const LOGO_CASES: Array<[string, string, number]> = [["png", png, 200], ["svg refused", btoa("<svg onload=alert(1)>"), 400], ["empty", "", 400]];
  for (const [n, d, http] of LOGO_CASES) assertEquals((await call("logo", { token: owner, data_b64: d })).s, http, n);
  assertEquals(logos.size, 1); assert([...logos.keys()][0].startsWith("logos/"));
  // the print sheet gets the logo (as a data URL) and the verify URL; members can read the logo, not change it
  const ref = (await call("me", { token: owner })).j.account.passports[0].ref;
  const ps = await call("passport", { token: owner, ref });
  assert(String(ps.j.white_label.logo_data_url).startsWith("data:image/png;base64,") && /\/verify\/\?v=[a-z2-7]{20}$/.test(ps.j.verify_url));
  const sk = (await call("seat-add", { token: owner, label: "Desk 2" })).j.seat_key; const mt = (await call("seat-login", { seat_key: sk })).j.token;
  assert(String((await call("logo-get", { token: mt })).j.logo_data_url).startsWith("data:image/png"));
  assertEquals((await call("logo", { token: mt, data_b64: png })).j.error, "owner_only");
  assertEquals((await call("logo", { token: owner, remove: true })).s, 200);
  assertEquals((await call("logo-get", { token: owner })).j.logo_data_url, null);
  assertEquals((await call("passport", { token: owner, ref })).j.white_label.logo_data_url, null);
  const b = await call("badge", { token: owner }); assertEquals([b.j.kind, b.j.active], ["subscription", true]);
  const pub = await get("badge-public?id=" + b.j.public_id); assertEquals([pub.s, pub.j.agency, pub.j.kind], [200, "Blue Sky Pet Relocation", "subscription"]);
});

// 7. The real Starter test key still logs in as Starter (key read from the test key file, never printed) -------
t("Starter test key (from the test key file) is routed to Starter, not Pro", async (store) => {
  if (!K_STARTER) { console.log("  (test key file not present: skipped)"); return; }
  const now = new Date(); const fx = proFixtures(now.getTime());
  fx[K_STARTER] = { ...fx["ACTIVE00-AAAA1111-BBBB2222-CCCC4444"] };
  const { call } = setup(store, now, fx);
  const r = await call("login", { license_key: K_STARTER });
  const ok = r.s === 200 && r.j.account?.plan === "starter" && r.j.account?.seats === 1;
  assert(ok, "starter key → starter plan, 1 seat"); // assert on a boolean so no value is printed on failure
});
