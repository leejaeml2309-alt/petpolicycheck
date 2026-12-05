// LOCAL STACK (no Docker): runs the REAL Edge Function entry (index.ts, supabase-js) against
//   local Postgres :54329  <-  PostgREST :54331  <-  this proxy :54330 (/rest/v1 + a folder-backed /storage/v1)
// Gumroad and the public Updates page are intercepted here (mock), so nothing leaves the box.
//   deno run -A tests/local/stack.ts      → function on http://127.0.0.1:8000/petdesk/<action>
// The JWT secret is random per run and kept in memory only. Requires /tmp/postgrest (PostgREST 12 static binary).
import { proFixtures } from "../pro_fixtures.ts";
import { mockFetch } from "../fixtures.ts";
import { K_STARTER } from "../pro_keys.ts";

const ROOT = new URL("../../../", import.meta.url).pathname;
const LOGO_DIR = new URL("../../local-storage/petdesk-logos/", import.meta.url).pathname;
const enc = new TextEncoder();
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const jwtSecret = b64u(crypto.getRandomValues(new Uint8Array(32)));
async function jwt(role: string) {
  const h = b64u(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" }))), p = b64u(enc.encode(JSON.stringify({ role, exp: Math.floor(Date.now() / 1000) + 86400 })));
  const k = await crypto.subtle.importKey("raw", enc.encode(jwtSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return `${h}.${p}.` + b64u(new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(`${h}.${p}`))));
}

// 1. PostgREST
const pgrst = new Deno.Command("/tmp/postgrest", { env: {
  PGRST_DB_URI: "postgres://authenticator@localhost:54329/petdesk_pro_local", PGRST_DB_SCHEMAS: "public", PGRST_DB_ANON_ROLE: "anon",
  PGRST_JWT_SECRET: jwtSecret, PGRST_SERVER_PORT: "54331", PGRST_SERVER_HOST: "127.0.0.1", PGRST_LOG_LEVEL: "warn" }, stdout: "null", stderr: "inherit" }).spawn();
for (let i = 0; i < 50; i++) { try { const r = await fetch("http://127.0.0.1:54331/"); await r.body?.cancel(); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }

// 2. Proxy shaped like Supabase's gateway
await Deno.mkdir(LOGO_DIR, { recursive: true });
Deno.serve({ port: 54330, hostname: "127.0.0.1", onListen() {} }, async (req) => {
  const u = new URL(req.url);
  if (u.pathname.startsWith("/rest/v1/")) {
    const h = new Headers(req.headers); h.delete("host");
    return fetch("http://127.0.0.1:54331/" + u.pathname.slice(9) + u.search, { method: req.method, headers: h, body: req.body });
  }
  const m = u.pathname.match(/^\/storage\/v1\/object\/petdesk-logos\/([0-9a-f-]{36}\.(png|jpg))$/);
  if (m && req.method === "POST") { await Deno.writeFile(LOGO_DIR + m[1], new Uint8Array(await req.arrayBuffer())); return Response.json({ Key: "petdesk-logos/" + m[1] }); }
  if (m && req.method === "GET") { try { return new Response(await Deno.readFile(LOGO_DIR + m[1]), { headers: { "content-type": m[2] === "png" ? "image/png" : "image/jpeg" } }); } catch { return Response.json({ error: "not_found" }, { status: 404 }); } }
  return new Response("not found", { status: 404 });
});

// 3. Intercept Gumroad + the public Updates page (mock only)
const fx = proFixtures(); if (K_STARTER) fx[K_STARTER] = { ...fx["ACTIVE00-AAAA1111-BBBB2222-CCCC4444"] };
const gumroad = mockFetch(fx);
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (url.startsWith("https://api.gumroad.com/")) return gumroad(url, init);
  if (/^https:\/\/petpolicycheck\.com\/([a-z]{2}\/)?updates\.html$/.test(url)) return new Response(await Deno.readTextFile(ROOT + "site/updates.html"));
  if (/^https?:\/\/(?!127\.0\.0\.1)/.test(url)) throw new Error("blocked outbound fetch in local stack: " + new URL(url).host);
  return realFetch(input, init);
}) as typeof fetch;

// 4. The real function entry
Deno.env.set("SUPABASE_URL", "http://127.0.0.1:54330");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", await jwt("service_role"));
Deno.env.set("GUMROAD_STARTER_PRODUCT_IDS", "TEST_STARTER_PRODUCT_ID==");
Deno.env.set("GUMROAD_ENTERPRISE_PRODUCT_IDS", "TEST_PRO_PRODUCT_ID=="); // overrides the pricing.json default (qwqzjq) for the mocked stack
Deno.env.set("PETDESK_ALLOWED_ORIGINS", "http://127.0.0.1:8765");
await import("../../supabase/functions/petdesk/index.ts");
console.log("petdesk local stack ready on http://127.0.0.1:8000/petdesk/");
globalThis.addEventListener("unload", () => { try { pgrst.kill(); } catch { /* */ } });
