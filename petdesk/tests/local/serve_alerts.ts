// LOCAL PREVIEW ONLY (rule-change alerts): serves ../site with the real Desk logic (core.ts + rule_alerts.ts),
// an in-memory store, mocked Gumroad, and SAMPLE rule changes made on a copy of the site data (never real alerts).
//   deno run -A tests/local/serve_alerts.ts [port=8767]   → http://127.0.0.1:8767/pro/desk/  (key: PK.monthly)
import { handle } from "../../supabase/functions/petdesk/core.ts";
import { memoryStore } from "../../supabase/functions/petdesk/memory.ts";
import { memoryRulesStore, ruleAlertActions, runScan } from "../../supabase/functions/petdesk/rule_alerts.ts";
import { mockFetch } from "../fixtures.ts";
import { proFixtures, PRO_PID, STARTER_PID } from "../pro_fixtures.ts";

const port = Number(Deno.args[0] || 8767);
const root = new URL("../../../site/", import.meta.url).pathname;
const store = memoryStore(); const rs = memoryRulesStore();
const AIR = JSON.parse(await Deno.readTextFile(root + "assets/data/planner/airlines.json"));
const CTRY = JSON.parse(await Deno.readTextFile(root + "assets/data/planner/countries.json"));
const d = () => ({ airlines: structuredClone(AIR), countries: structuredClone(CTRY) });
await runScan(rs, d(), new Date("2026-12-01T21:00:00Z"));                       // baseline
const s1 = d(); s1.countries.find((c: any) => c.id === "japan").requirements.waiting_period.as_stated += " | Sample: the 180 days are counted from the day the lab receives the blood sample.";
await runScan(rs, s1, new Date("2026-12-03T21:00:00Z"));
const s2 = structuredClone(s1); const af = s2.airlines.find((a: any) => a.id === "air-france");
af.carrier_dimensions_as_stated = "Soft-sided bag, max 43 x 30 x 25 cm (sample change for this preview)"; af.verified_date = "2026-12-05";
await runScan(rs, s2, new Date("2026-12-05T21:00:00Z"));
const origin = `http://127.0.0.1:${port}`;
const cfg = { productIds: [STARTER_PID], proProductIds: [PRO_PID], verifyUrl: "mock://gumroad/v2/licenses/verify", secret: "local-preview-secret-not-for-prod-0123456789",
  origins: [origin], fetch: mockFetch(proFixtures()), siteBase: origin, updatesFetch: (async () => new Response(await Deno.readTextFile(root + "updates.html"))) as typeof fetch,
  extraActions: ruleAlertActions(rs, { emailAvailable: false }) };
const seeded = new Set<string>();
const types: Record<string, string> = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", json: "application/json", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", webp: "image/webp", woff2: "font/woff2", ico: "image/x-icon", xml: "application/xml", txt: "text/plain" };
Deno.serve({ port, hostname: "127.0.0.1" }, async (req) => {
  const u = new URL(req.url);
  if (u.pathname.startsWith("/fn/petdesk/")) {
    const r = await handle(req, store, cfg);
    if (u.pathname.endsWith("/login") && r.status === 200) { // demo agency: follows 4 rules, has read everything up to 4 Dec
      const j = await r.clone().json(); const b = j.token.split(".")[0].replace(/-/g, "+").replace(/_/g, "/");
      const id = JSON.parse(atob(b + "=".repeat((4 - b.length % 4) % 4))).a;
      if (!seeded.has(id)) { seeded.add(id);
        await rs.setTracks(id, [{ kind: "airline", slug: "air-france" }, { kind: "airline", slug: "delta" }, { kind: "country", slug: "france" }, { kind: "country", slug: "japan" }]);
        await store.update(id, { alerts_seen_at: "2026-12-04T09:00:00Z", agency_name: "Blue Sky Pet Travel" }); }
    }
    return r;
  }
  let p = decodeURIComponent(u.pathname); if (p.endsWith("/")) p += "index.html";
  try { const b = await Deno.readFile(root + p.slice(1)); return new Response(b, { headers: { "content-type": types[p.split(".").pop()!] || "application/octet-stream" } }); }
  catch { return new Response("404", { status: 404 }); }
});
