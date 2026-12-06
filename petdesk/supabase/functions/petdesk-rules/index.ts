// Supabase Edge Function `petdesk-rules` — the DAILY rule-change scan for Pet Desk Enterprise alerts.
// Deploy:  supabase functions deploy petdesk-rules --no-verify-jwt
// Called once a day by pg_cron (petdesk/sql/rule_alerts_cron.sql) with the header x-petdesk-cron.
// The caller is checked against the Vault secret 'petdesk_cron_secret' through the RPC petdesk_cron_secret_ok (service_role only);
// the env var PETDESK_CRON_SECRET (32+ chars) is an optional override. With neither, the scan stays closed (503).
// Env: PETDESK_SITE_BASE (default
//   production site). Optional email (off): PETDESK_ALERT_EMAIL=on + RESEND_API_KEY + PETDESK_ALERT_FROM.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected by Supabase. No secret value is ever logged or returned.
import { createClient } from "npm:@supabase/supabase-js@2";
import { alertMailer, runScan } from "../petdesk/rule_alerts.ts";
import { sbRulesStore } from "../petdesk/rule_alerts_sb.ts";

const env = (k: string) => Deno.env.get(k) || undefined;
const sb = createClient(env("SUPABASE_URL")!, env("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const rs = sbRulesStore(sb);
const base = (env("PETDESK_SITE_BASE") || "https://petpolicycheck.com").replace(/\/$/, "");
const j = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
function safeEq(a: string, b: string) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
// true/false = Vault answer (false also when no secret is stored yet); null = the RPC is unavailable (migration not applied).
async function vaultOk(p: string): Promise<boolean | null> {
  try { const { data, error } = await sb.rpc("petdesk_cron_secret_ok", { p }); return error ? null : data === true; } catch { return null; }
}
async function getJson(path: string) { const r = await fetch(base + path + "?t=" + Date.now(), { headers: { "cache-control": "no-cache" } }); if (!r.ok) throw new Error("data_" + r.status); return await r.json(); }

Deno.serve(async (req) => {
  const action = new URL(req.url).pathname.split("/").filter(Boolean).pop();
  const secret = env("PETDESK_CRON_SECRET");
  const envOn = !!secret && secret.length >= 32;
  if (action === "health") return j(200, { ok: true, service: "petdesk-rules", configured: { cron: envOn || (await vaultOk("")) !== null, email: !!alertMailer(env) } });
  if (action !== "scan" || req.method !== "POST") return j(404, { error: "not_found" });
  const given = req.headers.get("x-petdesk-cron") || "";
  if (envOn) { if (!safeEq(given, secret!)) return j(403, { error: "forbidden" }); }
  else {
    const v = await vaultOk(given);
    if (v === null) return j(503, { error: "not_configured" });
    if (!v) return j(403, { error: "forbidden" });
  }
  try {
    const [airlines, countries] = await Promise.all([getJson("/assets/data/planner/airlines.json"), getJson("/assets/data/planner/countries.json")]);
    const r = await runScan(rs, { airlines, countries }, new Date(), alertMailer(env));
    console.log("rule scan", JSON.stringify(r));
    return j(r.ok ? 200 : 409, r);
  } catch (e) { console.error("rule scan failed", (e as Error).message); return j(500, { error: "scan_failed" }); }
});
