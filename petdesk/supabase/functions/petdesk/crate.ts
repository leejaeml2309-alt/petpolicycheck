// Pet Desk Enterprise — IATA crate size for dogs and cats (local build 2026-12-06, not deployed).
// Formula: IATA Live Animals Regulations (LAR), Container Requirement 1 (domestic cats and dogs), 52nd edition, January 2026,
//   "Guidance on Calculating Minimum Container Dimensions" (minimum INTERNAL dimensions, single animal):
//   length = A + ½ B · width = C × 2 · height E = D + bedding · snub-nosed breeds: container 10% larger.
//   https://www.iata.org/contentassets/b0016da92c86449f850fe9560827bbea/pet-container-requirements.pdf
//   (also https://www.iata.org/en/programs/cargo/live-animals/pets/). The feature was requested as "CR82"; in the LAR,
//   CR82 covers wild canids and felids (wolf, fox, lynx...), dogs and cats are CR1 — same A/B/C/D formula.
// Crate series: Petmate Sky Kennel inside / outside sizes in inches (same table as the public /crate-calculator/).
// The browser computes the same numbers for the live preview, but a SAVED crate is always recomputed here.

export const CRATE_SOURCE_URL = "https://www.iata.org/contentassets/b0016da92c86449f850fe9560827bbea/pet-container-requirements.pdf";
export const CRATE_METHOD = "IATA LAR CR1, 52nd edition (2026)";
const IN = 2.54;
export const CRATE_SERIES = [
  { n: 100, i: [18.75, 13.5, 14.5], e: [21, 16, 15] },
  { n: 200, i: [24.25, 18.25, 19.5], e: [28, 20.5, 21.5] },
  { n: 300, i: [29.5, 19.75, 23.5], e: [32, 22.5, 24] },
  { n: 400, i: [32.5, 22, 26], e: [36, 25, 27] },
  { n: 500, i: [36.25, 24.75, 28.8], e: [40, 27, 30] },
  { n: 700, i: [44, 29, 32.5], e: [48, 32, 35] },
];
export type CrateInput = { A: number; B: number; C: number; D: number; bedding: number; snub: boolean; kg: number | null };
export type CrateResult = {
  L: number; W: number; H: number;                   // minimum inside size, cm (rounded UP to 0.1 cm)
  series: number | null;                             // null = no standard crate is large enough (custom crate)
  inside_cm: number[] | null; outside_cm: number[] | null;
  volume_kg: number | null;                          // outside L×W×H (cm) ÷ 6000
  over14: boolean;                                   // CR1: animals over 14 kg must be crated individually
  method: string;
};
const up1 = (x: number) => Math.ceil(x * 10 - 1e-9) / 10;
const r1 = (x: number) => Math.round(x * 10) / 10;

export function crateSize(m: CrateInput): CrateResult {
  const k = m.snub ? 1.1 : 1;
  const L = up1((m.A + m.B / 2) * k), W = up1(m.C * 2 * k), H = up1((m.D + m.bedding) * k);
  const s = CRATE_SERIES.find((x) => x.i[0] * IN >= L - 1e-9 && x.i[1] * IN >= W - 1e-9 && x.i[2] * IN >= H - 1e-9) ?? null;
  const cm = (a: number[]) => a.map((v) => r1(v * IN));
  const out = s ? cm(s.e) : null;
  return { L, W, H, series: s ? s.n : null, inside_cm: s ? cm(s.i) : null, outside_cm: out,
    volume_kg: out ? r1(out[0] * out[1] * out[2] / 6000) : null, over14: m.kg !== null && m.kg > 14, method: CRATE_METHOD };
}

const num = (v: unknown, min: number, max: number): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v.replace(",", ".")) : NaN;
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 10) / 10 : null;
};
/** Validates browser input. Returns the clean input, or the name of the first bad field. */
export function readCrateInput(b: any): CrateInput | { bad: string } {
  const o: any = {};
  for (const f of ["A", "B", "C", "D"]) { const v = num(b?.[f], 1, 300); if (v === null) return { bad: f }; o[f] = v; }
  const bed = b?.bedding === undefined || b?.bedding === "" ? 0 : num(b.bedding, 0, 30); if (bed === null) return { bad: "bedding" };
  const kg = b?.kg === undefined || b?.kg === null || b?.kg === "" ? null : num(b.kg, 0.1, 150); if (kg === null && b?.kg !== undefined && b?.kg !== null && b?.kg !== "") return { bad: "kg" };
  return { A: o.A, B: o.B, C: o.C, D: o.D, bedding: bed, snub: b?.snub === true, kg };
}

export type CrateRecord = { id: string; ref: string; created_at: string; pet_name: string; input: CrateInput; result: CrateResult };
export interface CrateStore {
  /** Attach a crate record to the agency's client file `ref`. null = no such client file for this account. */
  save(accountId: string, ref: string, rec: { pet_name: string; input: CrateInput; result: CrateResult }, seatId: string | null): Promise<CrateRecord | null>;
  list(accountId: string, ref: string): Promise<CrateRecord[]>;
}

type Ctx = { accountId: string; seatId: string | null; store: { getPassport(id: string, ref: string): Promise<unknown | null> };
  crateStore?: CrateStore; reply: (status: number, body: unknown) => Response };
const cleanRef = (v: unknown) => String(v ?? "").replace(/[^A-Za-z0-9-]/g, "").slice(0, 40);

/** Enterprise-only actions (the caller checks the plan): crate-calc, crate-save, crate-list. */
export async function crateAction(action: string, body: any, c: Ctx): Promise<Response> {
  if (action === "crate-calc" || action === "crate-save") {
    const m = readCrateInput(body?.crate ?? {});
    if ("bad" in m) return c.reply(400, { error: "crate_input", field: m.bad });
    const result = crateSize(m);
    if (action === "crate-calc") return c.reply(200, { input: m, result });
    const ref = cleanRef(body?.ref); if (!ref) return c.reply(400, { error: "crate_ref" });
    if (!c.crateStore) return c.reply(503, { error: "crate_storage_not_configured" });
    if (!(await c.store.getPassport(c.accountId, ref))) return c.reply(404, { error: "not_found" });
    const pet_name = String(body?.pet_name ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 40);
    const rec = await c.crateStore.save(c.accountId, ref, { pet_name, input: m, result }, c.seatId);
    if (!rec) return c.reply(404, { error: "not_found" });
    return c.reply(200, { crate: rec });
  }
  if (action === "crate-list") {
    const ref = cleanRef(body?.ref); if (!ref) return c.reply(400, { error: "crate_ref" });
    if (!c.crateStore) return c.reply(200, { crates: [] });
    return c.reply(200, { crates: await c.crateStore.list(c.accountId, ref) });
  }
  return c.reply(404, { error: "action" });
}

/** In-memory CrateStore (local preview + tests). */
export function memoryCrateStore(): CrateStore & { _rows: any[] } {
  const rows: any[] = [];
  return {
    _rows: rows,
    async save(accountId, ref, rec, seatId) {
      const r = { id: crypto.randomUUID(), account_id: accountId, ref, seat_id: seatId, created_at: new Date().toISOString(), ...rec };
      rows.push(r); const { account_id: _a, seat_id: _s, ...pub } = r; return pub as CrateRecord;
    },
    async list(accountId, ref) {
      return rows.filter((r) => r.account_id === accountId && r.ref === ref).slice().reverse().slice(0, 20)
        .map(({ account_id: _a, seat_id: _s, ...pub }) => pub as CrateRecord);
    },
  };
}
