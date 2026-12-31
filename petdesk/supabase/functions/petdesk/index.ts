// Supabase Edge Function `petdesk` — deploy with:  supabase functions deploy petdesk --no-verify-jwt
// (--no-verify-jwt because the site only has the new publishable key; this function does its own
//  auth with the Gumroad license key + an HMAC session token.)
// Optional secrets (supabase secrets set ...): GUMROAD_STARTER_PRODUCT_IDS (default: the Starter id below),
//   DESK_SESSION_SECRET (default: derived from the service-role key), PETDESK_ALLOWED_ORIGINS (default: the
//   two production origins), PETDESK_PING_SECRET (no default: /gumroad-ping stays closed until it is set). SUPABASE_URL and
//   SUPABASE_SERVICE_ROLE_KEY are injected by Supabase automatically.
// ENTERPRISE · AGENCY (= plan "pro"; not deployed, local build 2026-12-05): GUMROAD_ENTERPRISE_PRODUCT_IDS (alias: GUMROAD_PRO_PRODUCT_IDS;
//   optional GUMROAD_SELLER_ID) — default: pricing.json enterprise.gumroad_product_ids (qwqzjq); formerly the tier stayed CLOSED
//   until Marc creates the Gumroad Pro product and this secret is set), PETDESK_SITE_BASE (default production site),
//   logos go to the private Storage bucket "petdesk-logos" (created 2026-12-06).
// ENTERPRISE real dated fares (local build 2026-12-05): TRAVELPAYOUTS_TOKEN (Travelpayouts dashboard > Profile > API token;
//   server-side only, never sent to the browser), TRAVELPAYOUTS_MARKER (default 793434), optional TRAVELPAYOUTS_TRS
//   (default 588802). Without the token cfg.fares stays unset: the "fares" action returns [] and no fares block is shown (never test data).
import { sbSeenStore } from "./seen_fares_sb.ts";
import { sbIgnavStore } from "./ignav_fares_sb.ts";
import { sbSerpStore, sbPublicRtStore } from "./serpapi_fares_sb.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { handle, type Store, type LogoStore } from "./core.ts";
import type { CrateStore } from "./crate.ts";
import { travelpayoutsProvider, travelpayoutsSearchUrl } from "./flights.ts";
import pricing from "./pricing.json" with { type: "json" };
import { alertMailer, ruleAlertActions } from "./rule_alerts.ts";
import { sbRulesStore } from "./rule_alerts_sb.ts";
import { usageActions, sbUsageStore } from "./usage.ts";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
// Passport columns + the Pro verify record (one-to-one, embedded by PostgREST; null for Starter passports).
const PSEL = "ref,route,langs,client_ref,created_at,petdesk_passport_verify(verify_id,status,pet_name)";
const flat = ({ petdesk_passport_verify: v, ...r }: any) => { const x = Array.isArray(v) ? v[0] : v;
  return { ...r, verify_id: x?.verify_id ?? null, verify_status: x?.status ?? null, pet_name: x?.pet_name ?? null }; };
const one = async (q: any) => { const { data, error } = await q; if (error) throw error; return data; };

const store: Store = {
  async getByHash(h) { return await one(sb.from("petdesk_accounts").select("*").eq("license_hash", h).maybeSingle()); },
  async getById(id) { return await one(sb.from("petdesk_accounts").select("*").eq("id", id).maybeSingle()); },
  async upsert(a) {
    const row = { ...a, updated_at: new Date().toISOString() } as any;
    if (!row.agency_name) delete row.agency_name; // keep the saved agency name on re-login
    return await one(sb.from("petdesk_accounts").upsert(row, { onConflict: "license_hash" }).select("*").single());
  },
  async update(id, patch) { await one(sb.from("petdesk_accounts").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id)); },
  async countPassports(id, period) {
    const { count, error } = await sb.from("petdesk_passports").select("id", { count: "exact", head: true }).eq("account_id", id).eq("period", period);
    if (error) throw error; return count ?? 0;
  },
  async issue(id, route, langs, clientRef, limit) {
    const { data, error } = await sb.rpc("petdesk_issue_passport", { p_account: id, p_route: route, p_langs: langs, p_client_ref: clientRef, p_limit: limit });
    if (error) throw new Error(error.message); return data[0];
  },
  async listPassports(id) {
    return (await one(sb.from("petdesk_passports").select(PSEL).eq("account_id", id).order("created_at", { ascending: false }).limit(20))).map(flat);
  },
  async getPassport(id, ref) {
    const r = await one(sb.from("petdesk_passports").select(PSEL).eq("account_id", id).eq("ref", ref).maybeSingle()); return r ? flat(r) : null;
  },
  async getWatch(id) { return (await one(sb.from("petdesk_watch").select("slug").eq("account_id", id).order("created_at"))).map((r: any) => r.slug); },
  async setWatch(id, slugs) {
    await one(sb.from("petdesk_watch").delete().eq("account_id", id));
    if (slugs.length) await one(sb.from("petdesk_watch").insert(slugs.map((slug) => ({ account_id: id, slug }))));
  },
  async addEvent(resource, key, payload) {
    const { error } = await sb.from("petdesk_gumroad_events").insert({ resource_name: resource, dedupe_key: key, payload });
    if (error && error.code === "23505") return false; if (error) throw error; return true;
  },
  async bySubscription(sid) { return await one(sb.from("petdesk_accounts").select("*").eq("subscription_id", sid).maybeSingle()); },
  // ---- Pro (migration 20261126000000_petdesk_pro.sql) ----
  async getSeat(id) { if (!/^[0-9a-f-]{36}$/.test(id)) return null; return await one(sb.from("petdesk_seats").select("*").eq("id", id).maybeSingle()); },
  async getSeatByHash(h) { return await one(sb.from("petdesk_seats").select("*").eq("key_hash", h).maybeSingle()); },
  async listSeats(aid) { return await one(sb.from("petdesk_seats").select("*").eq("account_id", aid).is("revoked_at", null).order("created_at")); },
  async addSeat(aid, label, keyHash, last4) {
    const { data, error } = await sb.from("petdesk_seats").insert({ account_id: aid, label, key_hash: keyHash, key_last4: last4 }).select("*").single();
    if (error) throw new Error(error.message); return data;
  },
  async updateSeat(id, patch) { const { error } = await sb.from("petdesk_seats").update(patch).eq("id", id); if (error) throw new Error(error.message); },
  async issuePro(id, route, langs, clientRef, v, seatId) {
    const { data, error } = await sb.rpc("petdesk_issue_passport_pro", { p_account: id, p_route: route, p_langs: langs, p_client_ref: clientRef,
      p_pet_name: v.pet_name, p_species: v.species, p_corridor: v.corridor, p_agency: v.agency, p_verify_id: v.verify_id, p_seat: seatId });
    if (error) throw new Error(error.message); return data[0];
  },
  async updatePassport(aid, ref, route, langs, clientRef, v) {
    const p = await one(sb.from("petdesk_passports").select("id").eq("account_id", aid).eq("ref", ref).maybeSingle()); if (!p) return null;
    const updated_at = new Date().toISOString();
    await one(sb.from("petdesk_passports").update({ route: { ...route, _updated_at: updated_at }, langs, client_ref: clientRef || null }).eq("id", p.id).select("id"));
    const vr = await one(sb.from("petdesk_passport_verify").update({ pet_name: v.pet_name, species: v.species, corridor: v.corridor }).eq("passport_id", p.id).select("verify_id"));
    return { ref, verify_id: vr[0]?.verify_id ?? null, updated_at };
  },
  async verifyPublic(vid) { const { data, error } = await sb.rpc("petdesk_verify_public", { p_verify_id: vid }); if (error) throw error; return data?.[0] ?? null; },
  async setVerifyStatus(aid, ref, status) {
    const p = await one(sb.from("petdesk_passports").select("id").eq("account_id", aid).eq("ref", ref).maybeSingle()); if (!p) return false;
    const r = await one(sb.from("petdesk_passport_verify").update({ status }).eq("passport_id", p.id).select("verify_id")); return r.length > 0;
  },
  async getAlertSubs(id) { return (await one(sb.from("petdesk_alert_subs").select("slug").eq("account_id", id).order("created_at").order("slug"))).map((r: any) => r.slug); },
  async setAlertSubs(id, slugs) {
    await one(sb.from("petdesk_alert_subs").delete().eq("account_id", id));
    if (slugs.length) await one(sb.from("petdesk_alert_subs").insert(slugs.map((slug) => ({ account_id: id, slug }))));
  },
  async exportPassports(id, from, to) { const { data, error } = await sb.rpc("petdesk_export_passports", { p_account: id, p_from: from ?? null, p_to: to ?? null }); if (error) throw error; return data; },
  async badgePublic(pid) { const { data, error } = await sb.rpc("petdesk_badge_public", { p_public_id: pid }); if (error) throw error; return data?.[0] ?? null; },
};

// Agency logos: private bucket "petdesk-logos" (created 2026-12-06, migration 20261206000000_petdesk_logos_bucket.sql).
const logoStore: LogoStore = {
  async put(path, bytes, contentType) {
    const { error } = await sb.storage.from("petdesk-logos").upload(path.replace(/^logos\//, ""), bytes, { contentType, upsert: true });
    if (error) throw error;
  },
  async get(path) {
    const { data, error } = await sb.storage.from("petdesk-logos").download(path.replace(/^logos\//, ""));
    if (error) return null; return new Uint8Array(await data.arrayBuffer());
  },
};

// Enterprise crate sizes: table petdesk_crates (migration 20261206120000_petdesk_crates.sql, NOT applied yet).
const CSEL = "id,created_at,pet_name,input,result";
const passportId = async (aid: string, ref: string) =>
  (await one(sb.from("petdesk_passports").select("id").eq("account_id", aid).eq("ref", ref).maybeSingle()))?.id ?? null;
const crateStore: CrateStore = {
  async save(aid, ref, rec, seatId) {
    const pid = await passportId(aid, ref); if (pid === null) return null;
    const r = await one(sb.from("petdesk_crates").insert({ account_id: aid, passport_id: pid, seat_id: seatId, pet_name: rec.pet_name, input: rec.input, result: rec.result }).select(CSEL).single());
    return { ...r, ref };
  },
  async list(aid, ref) {
    const pid = await passportId(aid, ref); if (pid === null) return [];
    return (await one(sb.from("petdesk_crates").select(CSEL).eq("account_id", aid).eq("passport_id", pid).order("created_at", { ascending: false }).limit(20))).map((r: any) => ({ ...r, ref }));
  },
};

// Pet Desk Starter product on Gumroad (public id, not a secret). The secret overrides it if set.
const STARTER_PRODUCT_ID = pricing.starter.gumroad_product_ids.join(",");
// Enterprise · Agency (plan "pro"): Gumroad product created by Marc 5 Dec 2026 (not published yet). Secrets override.
const ENTERPRISE_PRODUCT_IDS = pricing.enterprise.gumroad_product_ids.join(",");
// Session key: DESK_SESSION_SECRET if set; otherwise derived (HMAC-SHA256) from the service-role key
// that Supabase injects server-side, so the key is never weak or missing and never leaves the server.
async function sessionKey() {
  const own = Deno.env.get("DESK_SESSION_SECRET");
  if (own && own.length >= 32) return own;
  const sr = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (sr.length < 32) return "";
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(sr), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode("petdesk-session-v1"));
  return Array.from(new Uint8Array(s), (b) => b.toString(16).padStart(2, "0")).join("");
}

const cfg = {
  productIds: (Deno.env.get("GUMROAD_STARTER_PRODUCT_IDS") || STARTER_PRODUCT_ID).split(",").map((s) => s.trim()).filter(Boolean),
  verifyUrl: "https://api.gumroad.com/v2/licenses/verify",
  secret: await sessionKey(),
  origins: (Deno.env.get("PETDESK_ALLOWED_ORIGINS") || "https://petpolicycheck.com,https://www.petpolicycheck.com").split(","),
  pingSecret: Deno.env.get("PETDESK_PING_SECRET") || undefined,
  // Enterprise · Agency (prices: pricing.json). Internally the plan is still called "pro". Either secret works.
  proProductIds: [Deno.env.get("GUMROAD_ENTERPRISE_PRODUCT_IDS") || ENTERPRISE_PRODUCT_IDS, Deno.env.get("GUMROAD_PRO_PRODUCT_IDS") || ""].join(",").split(",").map((s) => s.trim()).filter(Boolean),
  sellerId: Deno.env.get("GUMROAD_SELLER_ID") || undefined,
  siteBase: Deno.env.get("PETDESK_SITE_BASE") || "https://petpolicycheck.com",
  logoStore,
  crateStore,
  // Enterprise rule-change alerts (migration 20261206120100_petdesk_rule_alerts.sql; daily scan = function petdesk-rules).
  // Email stays off unless PETDESK_ALERT_EMAIL=on + RESEND_API_KEY + PETDESK_ALERT_FROM are set.
  // Usage tracking (migration 20261216120000_petdesk_usage.sql): off until PETDESK_USAGE=on is set AFTER the migration is applied.
  usageTracking: Deno.env.get("PETDESK_USAGE") === "on",
  extraActions: usageActions(sbUsageStore(sb), ruleAlertActions(sbRulesStore(sb), { emailAvailable: !!alertMailer((k) => Deno.env.get(k) || undefined) })),
};

// 16/12/2026 recently seen prices (seen_fares.ts): planner action seen-fare (public, cached, rate-limited), Desk action fares,
// daily refresh action fares-refresh (pg_cron, x-petdesk-cron checked against the Vault secret). Needs migration 20261216180000.
(cfg as any).seenStore = sbSeenStore(sb);
(cfg as any).publicRtStore = sbPublicRtStore(sb);
(cfg as any).serpStore = sbSerpStore(sb);
(cfg as any).serpApiKey = Deno.env.get("SERPAPI_API_KEY") || null;
// 01/01/2027 Ignav live fares (prepared, not deployed): dormant until IGNAV_API_KEY is set and migration 20270101000000 applied.
(cfg as any).ignavStore = sbIgnavStore(sb);
(cfg as any).ignavApiKey = Deno.env.get("IGNAV_API_KEY") || null;
(cfg as any).cronOk = async (p: string) => { if (!p) return false; try { const { data, error } = await sb.rpc("petdesk_cron_secret_ok", { p }); return !error && data === true; } catch { return false; } };
// 19/12/2026 internal owner login (action auth-login): verify the Supabase Auth JWT server-side, then look up the internal account by email.
(cfg as any).authEmail = async (jwt: string) => { try { const { data, error } = await sb.auth.getUser(jwt); if (error || !data?.user?.email) return null; return String(data.user.email); } catch { return null; } };
(cfg as any).internalByEmail = async (email: string) => { const e = String(email || "").trim().toLowerCase(); if (!e) return null;
  const { data, error } = await sb.from("petdesk_accounts").select("*").eq("is_internal", true).ilike("email", e.replace(/[%_]/g, "")).limit(2);
  if (error || !data) return null; return data.find((r: any) => String(r.email || "").toLowerCase() === e) ?? null; };
const TP_TOKEN = Deno.env.get("TRAVELPAYOUTS_TOKEN");
(cfg as any).seenCfg = TP_TOKEN ? { token: TP_TOKEN, marker: Deno.env.get("TRAVELPAYOUTS_MARKER") || "793434", trs: Deno.env.get("TRAVELPAYOUTS_TRS") || "588802" } : null;
if (TP_TOKEN) { const tp = { token: TP_TOKEN, marker: Deno.env.get("TRAVELPAYOUTS_MARKER") || "793434",
  trs: Deno.env.get("TRAVELPAYOUTS_TRS") || "588802", cacheHours: 6 };
  (cfg as any).fares = travelpayoutsProvider(tp); (cfg as any).faresSearchUrl = travelpayoutsSearchUrl(tp); }

Deno.serve(async (req) => {
  try { return await handle(req, store, cfg); }
  catch (e) { console.error(e); return new Response(JSON.stringify({ error: "server" }), { status: 500, headers: { "content-type": "application/json" } }); }
});
