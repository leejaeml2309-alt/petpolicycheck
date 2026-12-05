// Client-file estimate rule (site/assets/js/pcc-estimate.js): chosen-airline fare in the total, otherwise official fees only.
//   deno test -A tests/estimate_test.ts
import { assert, assertEquals } from "jsr:@std/assert@1";
const src = await Deno.readTextFile(new URL("../../site/assets/js/pcc-estimate.js", import.meta.url));
const mod: { exports: Record<string, unknown> } = { exports: {} };
new Function("module", "window", src)(mod, undefined);
const { estimate } = mod.exports as { estimate: (o: unknown) => { mode: string; total: number; fare: { price: number; date: string } | null; otherName?: string } };

const AF = { airline: "Air France (AF)", flight: "AF007", price: 512, date: "2027-01-12", collected_at: "2026-12-04T10:00:00Z" };
const TP = { airline: "TAP Air Portugal (TP)", flight: "TP212", price: 240, date: "2027-01-12", collected_at: "2026-12-01T12:43:00Z" };
const N1 = { airline: "", flight: "", price: 246, date: "2027-01-11", near: -1, collected_at: "2026-12-01T12:43:00Z" };
const N4 = { airline: "", flight: "", price: 100, date: "2027-01-16", near: 4, collected_at: "2026-12-01T12:43:00Z" };

Deno.test("chosen airline has a fare: it goes into the total, even if another airline is cheaper", () => {
  const r = estimate({ officialSum: 301, rows: [TP, AF, N1], chosenIata: "AF", chosenName: "Air France" });
  assertEquals(r.mode, "included"); assertEquals(r.total, 301 + 512); assertEquals(r.fare?.price, 512);
});
Deno.test("chosen airline fare must be within +-3 days (and the nearest one wins)", () => {
  const far = { ...AF, price: 400, near: 4 }, near2 = { ...AF, price: 450, near: 2 }, near1 = { ...AF, price: 470, near: -1 };
  assertEquals(estimate({ officialSum: 100, rows: [far], chosenIata: "AF" }).mode, "none");
  assertEquals(estimate({ officialSum: 100, rows: [far, near2, near1], chosenIata: "AF" }).fare?.price, 470);
});
Deno.test("another airline only: total is official fees only; cheapest fare is named and kept outside the total", () => {
  const r = estimate({ officialSum: 301, rows: [AF, TP], chosenIata: "BA", chosenName: "British Airways" });
  assertEquals(r.mode, "other"); assertEquals(r.total, 301); assertEquals(r.fare?.price, 240); assertEquals(r.otherName, "TAP Air Portugal");
});
Deno.test("nearby fares have no airline: cheapest shown without a name, never in the total; beyond 3 days ignored", () => {
  const r = estimate({ officialSum: 301, rows: [N4, N1], chosenIata: "AF", chosenName: "Air France" });
  assertEquals(r.mode, "other"); assertEquals(r.total, 301); assertEquals(r.fare?.price, 246); assertEquals(r.otherName, "");
});
Deno.test("no fare at all: official fees only", () => {
  for (const rows of [[], [N4]]) { const r = estimate({ officialSum: 301, rows, chosenIata: "AF" }); assertEquals(r.mode, "none"); assertEquals(r.total, 301); assertEquals(r.fare, null); }
});
Deno.test("no chosen airline: a fare never enters the total", () => {
  const r = estimate({ officialSum: 301, rows: [AF, TP], chosenIata: "" });
  assertEquals(r.total, 301); assert(r.mode === "other");
});
