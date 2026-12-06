// LOCAL PREVIEW (Enterprise crate size, 2026-12-06): serves ../site and mounts the real function logic (core.ts + crate.ts)
// at /fn/petdesk/* with the in-memory stores, the mocked Gumroad API (Starter + Pro fixtures) and an in-memory logo bucket.
//   deno run -A tests/local/serve_crate.ts [port=8772]    → http://127.0.0.1:8772/pro/desk/
import { handle, type LogoStore } from "../../supabase/functions/petdesk/core.ts";
import { memoryStore } from "../../supabase/functions/petdesk/memory.ts";
import { memoryCrateStore } from "../../supabase/functions/petdesk/crate.ts";
import { mockFetch } from "../fixtures.ts";
import { proFixtures, PRO_PID, STARTER_PID } from "../pro_fixtures.ts";
const port = Number(Deno.args[0] || 8772);
const root = new URL("../../../site/", import.meta.url).pathname;
const logos = new Map<string, Uint8Array>();
const logoStore: LogoStore = { async put(p, b) { logos.set(p, b); }, async get(p) { return logos.get(p) ?? null; } };
const origin = `http://127.0.0.1:${port}`;
const store = memoryStore();
const cfg = { productIds: [STARTER_PID], proProductIds: [PRO_PID], verifyUrl: "mock://gumroad/v2/licenses/verify",
  secret: "local-preview-secret-not-for-prod-0123456789", origins: [origin, `http://localhost:${port}`], fetch: mockFetch(proFixtures()),
  siteBase: origin, logoStore, crateStore: memoryCrateStore(), updatesFetch: (async () => new Response(await Deno.readTextFile(root + "updates.html"))) as typeof fetch };
const types: Record<string, string> = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", json: "application/json", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", webp: "image/webp", woff2: "font/woff2", ico: "image/x-icon", xml: "application/xml", txt: "text/plain" };
Deno.serve({ port, hostname: "127.0.0.1" }, async (req) => {
  const u = new URL(req.url);
  if (u.pathname.startsWith("/fn/petdesk/")) return handle(req, store, cfg);
  let p = decodeURIComponent(u.pathname); if (p.endsWith("/")) p += "index.html";
  if (p.includes("..")) return new Response("no", { status: 400 });
  try { const b = await Deno.readFile(root + p.slice(1)); return new Response(b, { headers: { "content-type": types[p.split(".").pop()!] || "application/octet-stream" } }); }
  catch { try { return new Response(await Deno.readFile(root + "404.html"), { status: 404, headers: { "content-type": types.html } }); } catch { return new Response("404", { status: 404 }); } }
});
