// LOCAL PREVIEW (Pet Desk Pro, S2): serves ../site and mounts the real function logic (core.ts) at /fn/petdesk/*
// with the LOCAL Postgres store (petdesk_pro_local), the mocked Gumroad API (Starter + Pro fixtures) and a
// FOLDER standing in for the private Storage bucket "petdesk-logos" (go-live item):
//   petdesk/local-storage/petdesk-logos/<account-id>.png|jpg   (git-ignored)
//   deno run -A tests/local/serve_pro.ts [port=8766]    → http://127.0.0.1:8766/pro/desk/
import { handle, type LogoStore } from "../../supabase/functions/petdesk/core.ts";
import { mockFetch } from "../fixtures.ts";
import { proFixtures, PRO_PID, STARTER_PID } from "../pro_fixtures.ts";
import { pgStore } from "./pg_store.ts";
import { travelpayoutsProvider, travelpayoutsSearchUrl } from "../../supabase/functions/petdesk/flights.ts";
import { flightsFixture } from "../flights_fixture.ts";
import { memorySeenStore, _resetSeenLimits } from "../../supabase/functions/petdesk/seen_fares.ts";
import { seenMockFetch } from "../seen_mock.ts";

const port = Number(Deno.args[0] || 8766);
const root = new URL("../../../site/", import.meta.url).pathname;
const LOGOS = new URL("../../local-storage/petdesk-logos/", import.meta.url).pathname;
await Deno.mkdir(LOGOS, { recursive: true });
const logoStore: LogoStore = {
  async put(path, bytes) { await Deno.writeFile(LOGOS + path.replace(/^logos\//, ""), bytes); },
  async get(path) { try { return await Deno.readFile(LOGOS + path.replace(/^logos\//, "")); } catch { return null; } },
};
const origin = `http://127.0.0.1:${port}`;
const store = pgStore();
const cfg = { productIds: [STARTER_PID], proProductIds: [PRO_PID], verifyUrl: "mock://gumroad/v2/licenses/verify",
  secret: "local-preview-secret-not-for-prod-0123456789", origins: [origin, `http://localhost:${port}`], fetch: mockFetch(proFixtures()),
  siteBase: Deno.env.get("PETDESK_DEMO_SITEBASE") || origin, logoStore, updatesFetch: (async () => new Response(await Deno.readTextFile(root + "updates.html"))) as typeof fetch };
// Fares: PETDESK_FARES=fixture -> labelled TEST DATA (preview only); PETDESK_FARES=live -> TRAVELPAYOUTS_TOKEN from env.
const FM = Deno.env.get("PETDESK_FARES") || "";
if (FM) { const tp = FM === "live" ? { token: Deno.env.get("TRAVELPAYOUTS_TOKEN"), marker: "793434", trs: "588802" } : { fixture: flightsFixture(), marker: "793434", trs: "588802" };
  (cfg as any).fares = travelpayoutsProvider(tp); (cfg as any).faresSearchUrl = travelpayoutsSearchUrl(tp); }
// Recently seen prices (16/12/2026): PETDESK_SEEN=live -> real Travelpayouts Data API (TRAVELPAYOUTS_TOKEN from env);
// PETDESK_SEEN=mock -> deterministic MOCK answers (seen_mock.ts, enumeration/tests only). Cache in memory.
const SM = Deno.env.get("PETDESK_SEEN") || "";
if (SM) { (cfg as any).seenStore = memorySeenStore();
  (cfg as any).seenCfg = SM === "live" ? { token: Deno.env.get("TRAVELPAYOUTS_TOKEN"), marker: "793434", trs: "588802" } : { token: "mock", marker: "793434", trs: "588802", fetch: seenMockFetch() }; }
const types: Record<string, string> = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", json: "application/json", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", webp: "image/webp", woff2: "font/woff2", ico: "image/x-icon", xml: "application/xml", txt: "text/plain" };
Deno.serve({ port, hostname: "127.0.0.1" }, async (req) => {
  const u = new URL(req.url);
  if (u.pathname.startsWith("/fn/petdesk/")) { if (SM === "mock" && Deno.env.get("PETDESK_SEEN_NOLIMIT") === "1") _resetSeenLimits(); return handle(req, store, cfg); }   // NOLIMIT: local enumeration only
  let p = decodeURIComponent(u.pathname); if (p.endsWith("/")) p += "index.html";
  if (p.includes("..")) return new Response("no", { status: 400 });
  try { const b = await Deno.readFile(root + p.slice(1)); return new Response(b, { headers: { "content-type": types[p.split(".").pop()!] || "application/octet-stream" } }); }
  catch { try { return new Response(await Deno.readFile(root + "404.html"), { status: 404, headers: { "content-type": types.html } }); } catch { return new Response("404", { status: 404 }); } }
});
