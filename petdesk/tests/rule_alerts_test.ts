// Pet Desk Enterprise · rule-change alerts — tests (memory + LOCAL Postgres petdesk_alerts_local; PETDESK_SKIP_PG=1 = memory only).
//   deno test -A tests/rule_alerts_test.ts
// Gumroad and email are MOCKED (no network). The real site rule data (site/assets/data/planner/*.json) is used.
import { assert, assertEquals } from "jsr:@std/assert@1";
import { handle, type Cfg, type Store } from "../supabase/functions/petdesk/core.ts";
import { memoryStore } from "../supabase/functions/petdesk/memory.ts";
import { alertMailer, buildEmail, COUNTRY_FIELDS, AIRLINE_FIELDS, extractRules, memoryRulesStore, present, RULE_LANGS, ruleAlertActions, runScan,
  type Mailer, type RulesStore } from "../supabase/functions/petdesk/rule_alerts.ts";
import labels from "../supabase/functions/petdesk/rule_alerts_labels.json" with { type: "json" };
import { mockFetch } from "./fixtures.ts";
import { proFixtures, PK, PRO_PID, STARTER_PID } from "./pro_fixtures.ts";

const O = "https://petpolicycheck.com";
const ROOT = new URL("../../", import.meta.url).pathname;
const AIR = JSON.parse(await Deno.readTextFile(ROOT + "site/assets/data/planner/airlines.json"));
const CTRY = JSON.parse(await Deno.readTextFile(ROOT + "site/assets/data/planner/countries.json"));
const data = () => ({ airlines: structuredClone(AIR), countries: structuredClone(CTRY) });
const BACKENDS = Deno.env.get("PETDESK_SKIP_PG") ? ["memory"] : ["memory", "pg"];
const day = (n: number) => new Date(Date.UTC(2026, 11, 6 + n, 21));
const JARGON = /needs_review|fetcher|hash|snapshot|undefined|null|TODO|internal|as_stated|_as_/i;

async function makeStores(kind: string): Promise<{ store: Store; rs: RulesStore; done: () => Promise<void> }> {
  if (kind === "memory") { const store = memoryStore(); const dump = () => [...(store as any)._dump?.().accounts ?? []];
    const accs = new Map<string, any>(); const s: Store = { ...store, async upsert(a) { const r = await store.upsert(a); accs.set(r.id, r); return r; },
      async update(id, p) { await store.update(id, p); const r = await store.getById(id); if (r) accs.set(id, r); } };
    void dump; return { store: s, rs: memoryRulesStore(() => [...accs.values()]), done: async () => {} }; }
  const url = "postgres://postgres@localhost:54329/petdesk_alerts_local";
  const { pgStore } = await import("./local/pg_store.ts"); const { pgRulesStore } = await import("./local/pg_rules_store.ts");
  const { default: postgres } = await import("npm:postgres@3.4.5");
  const admin = postgres(url, { max: 1, onnotice: () => {} });
  await admin`truncate petdesk_accounts, petdesk_gumroad_events, petdesk_rule_snapshots, petdesk_rule_changes restart identity cascade`; await admin.end();
  const store = pgStore(url); const rs = pgRulesStore(url);
  return { store, rs, done: async () => { await store.end(); await rs.end(); } };
}
function t(name: string, fn: (store: Store, rs: RulesStore) => Promise<void>) {
  for (const b of BACKENDS) Deno.test({ name: `[${b}] ${name}`, sanitizeResources: false, sanitizeOps: false, async fn() {
    const { store, rs, done } = await makeStores(b); try { await fn(store, rs); } finally { await done(); } } });
}
function setup(store: Store, rs: RulesStore, emailAvailable = false, now = day(2)) {
  const cfg: Cfg = { productIds: [STARTER_PID], proProductIds: [PRO_PID], verifyUrl: "mock://v", secret: "test-session-key-0123456789abcdef0123456789",
    origins: [O], fetch: mockFetch(proFixtures(now.getTime()), []), now: () => now, siteBase: O, extraActions: ruleAlertActions(rs, { emailAvailable }) };
  return async (a: string, body: unknown) => {
    const r = await handle(new Request(`${O}/functions/v1/petdesk/${a}`, { method: "POST", headers: { origin: O, "content-type": "application/json" }, body: JSON.stringify(body) }), store, cfg);
    return { s: r.status, j: await r.json() };
  };
}
function changeAirFrance(d: any) { const af = d.airlines.find((a: any) => a.id === "air-france"); af.fees_as_stated = "EUR 70 to 200 per direction in the cabin (new 2027 rates)"; af.verified_date = "2026-12-07"; return d; }
function changeJapan(d: any) { const jp = d.countries.find((c: any) => c.id === "japan"); jp.requirements.waiting_period.as_stated = "At least 180 days after the blood sample. | New: the date must be on the certificate."; return d; }

Deno.test("rule data: every airline and country is read, with an official https source", () => {
  const r = extractRules(AIR, CTRY);
  assertEquals(r.filter((x) => x.kind === "airline").length, AIR.length); assertEquals(r.filter((x) => x.kind === "country").length, CTRY.length);
  for (const x of r) { assert(/^https:\/\//.test(x.source_url), x.slug + " source"); assert(x.name, x.slug + " name"); }
});
Deno.test("labels: every compared field has a plain label in the 7 languages, and the email strings exist", () => {
  for (const l of RULE_LANGS) {
    for (const k of Object.keys(AIRLINE_FIELDS)) assert((labels as any).airline[l][k] && (labels as any).airline[l][k] !== k, `airline ${l} ${k}`);
    for (const k of COUNTRY_FIELDS) assert((labels as any).country[l][k] && (labels as any).country[l][k] !== k, `country ${l} ${k}`);
    for (const c of CTRY) assert((labels as any).country_names[l][c.id], `country name ${l} ${c.id}`);
    for (const k of ["subject", "intro", "now", "before", "source", "desk", "foot"]) assert((labels as any).email[l][k], `email ${l} ${k}`);
  }
});
t("daily scan: first run is a baseline, same data or spacing-only edits raise nothing, a real change is recorded once", async (_s, rs) => {
  const r1 = await runScan(rs, data(), day(0)); assertEquals([r1.ok, r1.changed, r1.baseline], [true, 0, AIR.length + CTRY.length]);
  const r2 = await runScan(rs, data(), day(1)); assertEquals(r2.changed, 0);
  const sp = data(); sp.airlines[0].fees_as_stated = "  " + String(sp.airlines[0].fees_as_stated).replace(/ /g, "   ") + " ";
  assertEquals((await runScan(rs, sp, day(2))).changed, 0, "whitespace is not a rule change");
  const r3 = await runScan(rs, changeJapan(changeAirFrance(data())), day(3)); assertEquals(r3.changed, 2);
  assertEquals((await runScan(rs, changeJapan(changeAirFrance(data())), day(4))).changed, 0, "recorded once, not every day");
  const list = await rs.listChanges(["airline:air-france"], 10); assertEquals(list.length, 1);
  const c = list[0]; assertEquals(c.changes.map((f) => f.key), ["fees"]); assertEquals(c.changes[0].after, "EUR 70 to 200 per direction in the cabin (new 2027 rates)");
  assert(c.changes[0].before.length > 0 && c.changes[0].before !== c.changes[0].after); assertEquals(c.source_url, AIR.find((a: any) => a.id === "air-france").official_source_urls[0]);
  assertEquals(c.verified_date, "2026-12-07");
});
t("daily scan: a broken or half data file never raises false alerts", async (_s, rs) => {
  await runScan(rs, data(), day(0));
  const half = data(); half.airlines = half.airlines.slice(0, 10);
  const r = await runScan(rs, half, day(1)); assertEquals([r.ok, r.error, r.changed], [false, "data_incomplete", 0]);
  assertEquals((await runScan(rs, { airlines: null, countries: "x" }, day(1))).ok, false);
  assertEquals((await runScan(rs, data(), day(2))).changed, 0, "snapshots untouched by the refused run");
});
t("Desk: agency follows rules, sees only their changes with date, fields, official source; new flag and mark as read", async (store, rs) => {
  const call = setup(store, rs);
  const l = await call("login", { license_key: PK.monthly }); assertEquals(l.s, 200); const tok = l.j.token;
  await runScan(rs, data(), day(0));
  const tr = await call("rule-track", { token: tok, tracks: [{ kind: "airline", slug: "air-france" }, { kind: "country", slug: "japan" }, { kind: "airline", slug: "air-france" }, { kind: "planet", slug: "mars" }, { kind: "country", slug: "../x" }] });
  assertEquals(tr.s, 200); assertEquals(tr.j.tracks, [{ kind: "airline", slug: "air-france" }, { kind: "country", slug: "japan" }]);
  const d = changeJapan(changeAirFrance(data())); d.airlines.find((a: any) => a.id === "delta").fees_as_stated = "USD 150 each way"; await runScan(rs, d, day(1));
  for (const lang of RULE_LANGS) {
    const r = await call("rule-alerts", { token: tok, lang }); assertEquals(r.s, 200, lang);
    assertEquals(r.j.items.length, 2, lang + ": Delta is not followed"); assertEquals(r.j.new_count, 2);
    const jp = r.j.items.find((i: any) => i.slug === "japan");
    assertEquals(jp.fields[0].label, (labels as any).country[lang].waiting_period); assertEquals(jp.name, (labels as any).country_names[lang].japan);
    assert(/^https:\/\//.test(jp.source_url)); assertEquals(jp.date, day(1).toISOString().slice(0, 10));
    assertEquals(r.j.email, { available: false, on: false, can_edit: false }, "email hidden while off");
    const visible = JSON.stringify(r.j.items.map((i: any) => [i.name, i.fields.map((f: any) => f.label)]));
    assert(!JARGON.test(visible), lang + " no internal jargon in labels: " + visible);
  }
  await call("rule-alerts", { token: tok, lang: "en", mark_seen: true });
  assertEquals((await call("rule-alerts", { token: tok, lang: "en" })).j.new_count, 0);
  // a team seat reads the same agency alerts
  const add = await call("seat-add", { token: tok, label: "Desk 2" }); const m = await call("seat-login", { seat_key: add.j.seat_key });
  assertEquals((await call("rule-alerts", { token: m.j.token, lang: "fr" })).j.items.length, 2);
  // another agency sees nothing of this one
  const o = await call("login", { license_key: PK.second }); assertEquals((await call("rule-alerts", { token: o.j.token })).j.items, []);
});
t("Desk: Starter gets pro_only, no session gets 401, email toggle closed while email is off, owner-only when on", async (store, rs) => {
  const call = setup(store, rs);
  const st = await call("login", { license_key: "TRIAL000-AAAA1111-BBBB2222-CCCC3333" }); assertEquals(st.s, 200);
  assertEquals((await call("rule-alerts", { token: st.j.token })).j.error, "pro_only");
  assertEquals((await call("rule-track", { token: st.j.token, tracks: [] })).s, 403);
  assertEquals((await call("rule-alerts", { token: "nope" })).s, 401);
  const tok = (await call("login", { license_key: PK.monthly })).j.token;
  assertEquals((await call("rule-email", { token: tok, on: true })).j.error, "email_unavailable");
  const on = setup(store, rs, true);
  const tok2 = (await on("login", { license_key: PK.monthly })).j.token;
  const add = await on("seat-add", { token: tok2, label: "Front" }); const m = await on("seat-login", { seat_key: add.j.seat_key });
  assertEquals((await on("rule-email", { token: m.j.token, on: true })).j.error, "owner_only");
  assertEquals((await on("rule-email", { token: tok2, on: true, lang: "fr" })).s, 200);
  assertEquals((await on("rule-alerts", { token: tok2 })).j.email, { available: true, on: true, can_edit: true });
});
t("email path: only owners with email on who follow the rule get one, in their language, plain wording", async (store, rs) => {
  const call = setup(store, rs, true);
  const tok = (await call("login", { license_key: PK.monthly })).j.token;
  const tok2 = (await call("login", { license_key: PK.second })).j.token;
  await call("rule-track", { token: tok, tracks: [{ kind: "airline", slug: "air-france" }] }); await call("rule-email", { token: tok, on: true, lang: "fr" });
  await call("rule-track", { token: tok2, tracks: [{ kind: "country", slug: "uk" }] }); await call("rule-email", { token: tok2, on: true, lang: "en" });
  await runScan(rs, data(), day(0));
  const sent: { to: string; subject: string; text: string }[] = []; const mailer: Mailer = { async send(to, subject, text) { sent.push({ to, subject, text }); } };
  const r = await runScan(rs, changeAirFrance(data()), day(1), mailer); assertEquals([r.changed, r.emails], [1, 1]);
  assertEquals(sent[0].to, "agency@example.com"); assert(sent[0].subject.startsWith("Changement de règle animaux : Air France"), sent[0].subject);
  assert(sent[0].text.includes("Frais") && sent[0].text.includes("Maintenant : ".replace(" :", ":")) && sent[0].text.includes("https://"), sent[0].text);
  assert(!/needs_review|fetcher|hash|snapshot|undefined|null/i.test(sent[0].text), "no jargon in the email");
});
Deno.test("email path is OFF unless PETDESK_ALERT_EMAIL=on + RESEND_API_KEY + PETDESK_ALERT_FROM", () => {
  const e = (m: Record<string, string>) => (k: string) => m[k];
  assertEquals(alertMailer(e({})), null); assertEquals(alertMailer(e({ RESEND_API_KEY: "x", PETDESK_ALERT_FROM: "a@b.c" })), null);
  assertEquals(alertMailer(e({ PETDESK_ALERT_EMAIL: "on", RESEND_API_KEY: "x" })), null);
  assert(alertMailer(e({ PETDESK_ALERT_EMAIL: "on", RESEND_API_KEY: "x", PETDESK_ALERT_FROM: "a@b.c" })));
});
Deno.test("rule page link: local language page when it exists, English page otherwise; full text kept (no cut words)", () => {
  const long = "Pets must travel in a soft carrier that fits under the seat. The carrier counts as your personal item and must stay closed during the flight.";
  const c = { id: "1", kind: "airline" as const, slug: "finnair", name: "Finnair", detected_at: "2026-12-07T21:00:00.000Z", verified_date: null,
    changes: [{ key: "carrier", before: "Soft carrier only.", after: long }], source_url: "https://www.finnair.com/x", page_url: "https://petpolicycheck.com/airlines/finnair.html" };
  assertEquals(present(c, "fr", null).page_url, "https://petpolicycheck.com/airlines/finnair.html", "no /fr/ Finnair page yet");
  assertEquals(present({ ...c, slug: "air-france", page_url: "https://petpolicycheck.com/airlines/air-france.html" }, "fr", null).page_url, "https://petpolicycheck.com/fr/airlines/air-france.html");
  assertEquals(present(c, "en", null).fields[0].after, long);
  assert(buildEmail([c], "en").text.includes(long));
});
