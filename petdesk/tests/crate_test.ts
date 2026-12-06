// Pet Desk Enterprise — IATA crate size (crate.ts): formula, validation, and the crate-* actions
// (Enterprise only; saved records attach to the agency's own client file). Memory + local Postgres (set PETDESK_SKIP_PG=1 for memory only).
//   deno test -A tests/crate_test.ts
import { assert, assertEquals } from "jsr:@std/assert@1";
import { handle, type Store, type Cfg } from "../supabase/functions/petdesk/core.ts";
import { memoryStore } from "../supabase/functions/petdesk/memory.ts";
import { crateSize, readCrateInput, memoryCrateStore, type CrateStore } from "../supabase/functions/petdesk/crate.ts";
import { mockFetch } from "./fixtures.ts";
import { proFixtures, PK, PRO_PID, STARTER_PID } from "./pro_fixtures.ts";

const O = "https://petpolicycheck.com";
const BACKENDS = Deno.env.get("PETDESK_SKIP_PG") ? ["memory"] : ["memory", "pg"];

Deno.test("IATA LAR CR1 formula: L = A + B/2, W = C x 2, H = D + bedding; series pick; volume weight", () => {
  const r = crateSize({ A: 60, B: 22, C: 22, D: 42, bedding: 5, snub: false, kg: 14 });
  assertEquals([r.L, r.W, r.H], [71, 44, 47]);
  assertEquals(r.series, 300); assertEquals(r.inside_cm, [74.9, 50.2, 59.7]);
  assert(r.volume_kg! > 47 && r.volume_kg! < 48, "300 outside 81.3 x 57.2 x 61 / 6000 ≈ 47.3 kg");
  assertEquals(r.over14, false);
  assertEquals(crateSize({ A: 60, B: 22, C: 22, D: 42, bedding: 0, snub: false, kg: 14.5 }).over14, true);
});
Deno.test("snub-nosed: every minimum size 10% larger, rounded up to 0.1 cm", () => {
  const r = crateSize({ A: 40, B: 13, C: 15, D: 25, bedding: 5, snub: true, kg: 6 });
  assertEquals([r.L, r.W, r.H], [51.2, 33, 33]); assertEquals(r.series, 200);
  assertEquals(crateSize({ A: 40, B: 13, C: 15, D: 25, bedding: 5, snub: false, kg: 6 }).series, 100);
});
Deno.test("no standard crate large enough = custom crate (series null)", () => {
  const r = crateSize({ A: 110, B: 40, C: 35, D: 85, bedding: 5, snub: false, kg: null });
  assertEquals(r.series, null); assertEquals(r.volume_kg, null); assertEquals(r.L, 130);
});
Deno.test("input validation", () => {
  assertEquals(readCrateInput({ A: 60, B: "22", C: "22,5", D: 42 }), { A: 60, B: 22, C: 22.5, D: 42, bedding: 0, snub: false, kg: null });
  assertEquals(readCrateInput({ A: 0, B: 1, C: 1, D: 1 }), { bad: "A" });
  assertEquals(readCrateInput({ A: 50, B: 1, C: "x", D: 1 }), { bad: "C" });
  assertEquals(readCrateInput({ A: 50, B: 1, C: 1, D: 1, kg: "-3" }), { bad: "kg" });
});

async function makeStores(kind: string): Promise<{ store: Store; crates: CrateStore; done: () => Promise<void> }> {
  if (kind === "memory") return { store: memoryStore(), crates: memoryCrateStore(), done: async () => {} };
  const { pgStore } = await import("./local/pg_store.ts"); const { resetDb } = await import("./local/reset.ts");
  const { pgCrateStore } = await import("./local/pg_crate_store.ts");
  await resetDb(); const s = pgStore(); const c = pgCrateStore();
  return { store: s, crates: c, done: async () => { await s.end(); await c.end(); } };
}
for (const b of BACKENDS) Deno.test({ name: `[${b}] crate actions: Enterprise only, saved on the agency's own client file, recomputed server side`, sanitizeResources: false, sanitizeOps: false, async fn() {
  const { store, crates, done } = await makeStores(b);
  try {
    const cfg: Cfg = { productIds: [STARTER_PID], proProductIds: [PRO_PID], verifyUrl: "mock://v", secret: "test-session-key-0123456789abcdef0123456789",
      origins: [O], fetch: mockFetch(proFixtures()), siteBase: O, crateStore: crates };
    const call = async (a: string, body: unknown) => { const r = await handle(new Request(`${O}/functions/v1/petdesk/${a}`, { method: "POST", headers: { origin: O, "content-type": "application/json" }, body: JSON.stringify(body) }), store, cfg); return { s: r.status, j: await r.json() }; };
    const login = async (k: string, agency: string) => { const l = await call("login", { license_key: k }); assertEquals(l.s, 200); await call("profile", { token: l.j.token, agency_name: agency }); return l.j.token as string; };
    const tok = await login(PK.monthly, "Blue Sky Pet Relocation");
    const route = { from: "US", to: "FR", airline: "air-france", pet: "dog", date: "2027-03-15" };
    const iss = await call("issue", { token: tok, route, langs: ["en", "es"], pet_name: "Luna", species: "dog" }); assertEquals(iss.s, 200);
    const crate = { A: 60, B: 22, C: 22, D: 42, bedding: 5, snub: false, kg: 14 };
    const calc = await call("crate-calc", { token: tok, crate }); assertEquals(calc.s, 200); assertEquals(calc.j.result.series, 300);
    assertEquals((await call("crate-calc", { token: tok, crate: { ...crate, D: "" } })).j, { error: "crate_input", field: "D" });
    // the browser cannot forge the result: anything sent in "result" is ignored
    const sv = await call("crate-save", { token: tok, ref: iss.j.ref, pet_name: "Luna<script>", crate, result: { series: 100 } });
    assertEquals(sv.s, 200); assertEquals(sv.j.crate.result.series, 300); assertEquals(sv.j.crate.pet_name, "Lunascript"); assertEquals(sv.j.crate.ref, iss.j.ref);
    assertEquals((await call("crate-save", { token: tok, ref: "PP-000000-XXXX-999", crate })).s, 404, "unknown client file");
    const ls = await call("crate-list", { token: tok, ref: iss.j.ref }); assertEquals(ls.s, 200); assertEquals(ls.j.crates.length, 1);
    assertEquals(ls.j.crates[0].input, { A: 60, B: 22, C: 22, D: 42, bedding: 5, snub: false, kg: 14 });
    // a team seat can save too; another agency cannot see or attach to this client file
    const add = await call("seat-add", { token: tok, label: "Front desk 2" }); const m = await call("seat-login", { seat_key: add.j.seat_key });
    assertEquals((await call("crate-save", { token: m.j.token, ref: iss.j.ref, pet_name: "Luna", crate: { ...crate, snub: true } })).s, 200);
    assertEquals((await call("crate-list", { token: tok, ref: iss.j.ref })).j.crates.length, 2);
    const other = await login(PK.second, "Other Agency");
    assertEquals((await call("crate-list", { token: other, ref: iss.j.ref })).j.crates, []);
    assertEquals((await call("crate-save", { token: other, ref: iss.j.ref, crate })).s, 404);
    // Starter: refused
    const st = await call("login", { license_key: "ACTIVE00-AAAA1111-BBBB2222-CCCC4444" }); assertEquals(st.s, 200);
    assertEquals((await call("crate-calc", { token: st.j.token, crate })).j, { error: "pro_only" });
  } finally { await done(); }
} });
