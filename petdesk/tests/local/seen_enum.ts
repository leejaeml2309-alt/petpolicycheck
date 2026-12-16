// FULL ENUMERATION (local, MOCKED Travelpayouts API): every departure airport x destination country of the planner/Desk data.
//   node prices-audit/enum_groups.js <site> groups.csv   then   deno run -A tests/local/seen_enum.ts groups.csv out.csv
// For each pair: public action seen-fare (planner: ONE cheapest fare among the listed airlines, or status none) and the Desk
// fares action (one row per listed airline). Checks: price > 0, airline in the listed set, never a range, never 0.
import { handle, type Cfg } from "../../supabase/functions/petdesk/core.ts";
import { memoryStore } from "../../supabase/functions/petdesk/memory.ts";
import { memorySeenStore, _resetSeenLimits, DEST_AIRPORTS, SLUG_IATA } from "../../supabase/functions/petdesk/seen_fares.ts";
import { mockFetch } from "../fixtures.ts";
import { proFixtures, PK, PRO_PID, STARTER_PID } from "../pro_fixtures.ts";
import { seenMockFetch } from "../seen_mock.ts";
const [inp, outp] = Deno.args; const O = "https://petpolicycheck.com", now = new Date();
const cfg: Cfg = { productIds: [STARTER_PID], proProductIds: [PRO_PID], verifyUrl: "mock://v", secret: "enum-session-key-0123456789abcdef0123456789",
  origins: [O], fetch: mockFetch(proFixtures(now.getTime())), now: () => now, siteBase: O, seenStore: memorySeenStore(), seenCfg: { token: "mock", marker: "793434", trs: "588802", fetch: seenMockFetch() } };
const store = memoryStore();
async function call(action: string, body: unknown) { _resetSeenLimits();
  const r = await handle(new Request("http://fn/petdesk/" + action, { method: "POST", headers: { "content-type": "application/json", origin: O }, body: JSON.stringify(body) }), store, cfg);
  return { status: r.status, j: await r.json().catch(() => ({})) }; }
const l = await call("login", { license_key: PK.monthly }); await call("profile", { token: l.j.token, agency_name: "Enum" });
const refs: Record<string, string> = {};
const lines = (await Deno.readTextFile(inp)).trim().split("\n").slice(1);
const out: string[] = ["from,from_country,to,n_listed,planner_status,planner_airline,planner_price,desk_rows,desk_ok,issue"];
const C: Record<string, number> = {}; const inc = (k: string) => C[k] = (C[k] || 0) + 1;
for (const ln of lines) {
  const [from, fc, to, , , d, u] = ln.split(","); const listed = [...(d ? d.split("|") : []), ...(u ? u.split("|") : [])].filter((s) => s !== "virgin-atlantic");
  const iatas = new Set(listed.map((s) => SLUG_IATA[s]).filter(Boolean));
  if (!DEST_AIRPORTS[to]) { inc("dest_not_in_cache_list"); out.push([from, fc, to, listed.length, "NO_DEST_LIST", "", "", "", "", "dest missing"].join(",")); continue; }
  const p = await call("seen-fare", { from, to, airlines: listed, cls: "economy" });
  let issue = "";
  if (p.j.status === "ok") { const f = p.j.fare; if (!(f.price > 0)) issue += "price<=0;"; if (!iatas.has(f.airline_iata)) issue += "not_listed;"; if (!/^\d{4}-\d{2}-\d{2}/.test(f.departure_at)) issue += "no_date;"; if (!f.url.startsWith("https://tp.media/r?")) issue += "link;"; }
  else if (p.j.status !== "none") issue += "planner_status_" + p.j.status + ";";
  inc("planner_" + p.j.status);
  if (!refs[to]) { const iss = await call("issue", { token: l.j.token, route: { from: fc, to, pet: "dog", date: "2027-02-15" }, langs: ["en", "es"], pet_name: "Enum", species: "dog" }); refs[to] = iss.j.ref; }
  const dk = await call("fares", { token: l.j.token, ref: refs[to], dep: from, airlines: listed });
  const rows = dk.j.fares || []; const bad = rows.filter((r: any) => !(r.price > 0) || !iatas.has(r.flight) || !r.date || r.source !== "Aviasales");
  if (dk.status !== 200) issue += "desk_http_" + dk.status + ";"; if (bad.length) issue += "desk_bad_rows;";
  // planner cheapest == min of the Desk rows (same cache, same listed set) unless the month differs; Desk uses the travel month
  inc(rows.length ? "desk_rows" : "desk_empty_msg"); if (issue) inc("ISSUES");
  out.push([from, fc, to, listed.length, p.j.status, p.j.fare?.airline_iata || "", p.j.fare?.price || "", rows.length, bad.length ? "KO" : "OK", issue].join(","));
}
await Deno.writeTextFile(outp, out.join("\n") + "\n");
console.log("pairs", lines.length, JSON.stringify(C));
