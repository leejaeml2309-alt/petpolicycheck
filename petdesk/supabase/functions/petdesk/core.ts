// Pet Desk (Starter + Pro) — access logic shared by the Edge Function and the local tests.
// Verification runs HERE (server side), never in the browser:
//   browser --license key--> Edge Function --POST /v2/licenses/verify--> Gumroad
// Docs: https://gumroad.com/help/article/76-license-keys (verify API, subscription_*_at fields)
//
// Starter (live): 1 seat (session_nonce rotation), 15 dual-language passports / month, watchlist of 5 airlines.
// Pro (local build, S1 2026-11-26): 5 seats (owner + 4 seat keys, 1 live device per seat), unlimited white-label
// passports with a public QR verify record (6 fields), unlimited airline rule-change alert subscriptions flagged
// from the dated Updates log, and hooks for logo / export / partner badge. No free trial on Pro.

import { getSeen, getPublicRoundTripFares, publicAffiliateSearchUrl, listedFares, monthOf, refreshSeen, cityOf, seenAllowed, validRoute, DEST_AIRPORTS, SEEN_SOURCE, SLUG_IATA, type SeenStore } from "./seen_fares.ts";
import { getSerpApiFares, serpPerAirline, SERP_SOURCE, type SerpStore } from "./serpapi_fares.ts";
import type { PublicRtStore } from "./serpapi_fares_sb.ts";
import { affiliateUrl, searchPath, type FlightsCfg } from "./flights.ts";
import { PET_AIRLINES } from "./pet_airlines.ts";
import { crateAction, type CrateStore } from "./crate.ts";
export type Plan = "starter" | "pro";
export type Account = {
  id: string; license_hash: string; license_last4: string; plan: Plan;
  gumroad_product_id: string; gumroad_sale_id?: string | null; subscription_id?: string | null;
  email?: string | null; recurrence?: string | null; sale_timestamp?: string | null;
  status: "trial" | "active" | "cancelling" | "ended" | "refunded"; access_until?: string | null;
  agency_name?: string | null; seats: number; session_nonce?: string | null;
  last_verified_at?: string | null;
  // Pro columns (migration 20261126000000_petdesk_pro.sql)
  license_enc?: string | null; logo_path?: string | null; public_id?: string | null; alerts_seen_at?: string | null;
  // 19/12/2026 internal owner account (migration 20261219120000): never re-verified against Gumroad.
  is_internal?: boolean | null;
  // 29/12/2026 beta access without Gumroad (migration 20261229130000): 30 days from the first login, server-side end date.
  is_beta?: boolean | null; beta_label?: string | null; beta_activated_at?: string | null; beta_revoked_at?: string | null;
};
export type Seat = {
  id: string; account_id: string; label: string; key_hash: string; key_last4: string;
  session_nonce?: string | null; created_at: string; last_login_at?: string | null; revoked_at?: string | null;
};
export type Route = { from: string; dep?: string; to: string; state?: string; airline?: string; pet?: string; date?: string; ret?: string; retdate?: string };
export type PassportRow = { ref: string; route: Route; langs: string[]; client_ref: string | null; created_at: string; verify_id?: string | null; verify_status?: string | null; pet_name?: string | null };
// The ONLY fields the public QR verify endpoint may return.
export const VERIFY_FIELDS = ["pet_name", "species", "corridor", "date", "agency", "status"] as const;
export type VerifyPublic = { pet_name: string; species: string; corridor: string; date: string; agency: string; status: string };
export type ExportRow = { ref: string; issued_at: string; from_country: string; to_country: string; airline: string | null; species: string | null;
  travel_date: string | null; langs: string; client_ref: string | null; pet_name: string | null; verify_status: string | null };

export interface Store {
  getByHash(h: string): Promise<Account | null>;
  getById(id: string): Promise<Account | null>;
  upsert(a: Partial<Account> & { license_hash: string }): Promise<Account>;
  update(id: string, patch: Partial<Account>): Promise<void>;
  countPassports(id: string, period: string): Promise<number>;
  issue(id: string, route: Route, langs: string[], clientRef: string, limit: number): Promise<{ ref: string; used: number; quota: number }>;
  listPassports(id: string): Promise<PassportRow[]>;
  getPassport(id: string, ref: string): Promise<PassportRow | null>;
  getWatch(id: string): Promise<string[]>;
  setWatch(id: string, slugs: string[]): Promise<void>;
  addEvent(resource: string, key: string, payload: unknown): Promise<boolean>;
  bySubscription(subId: string): Promise<Account | null>;
  // ---- Pro ----
  getSeat(id: string): Promise<Seat | null>;
  getSeatByHash(h: string): Promise<Seat | null>;
  listSeats(accountId: string): Promise<Seat[]>;               // active (not revoked) member seats
  addSeat(accountId: string, label: string, keyHash: string, last4: string): Promise<Seat>; // throws "seat_limit"
  updateSeat(id: string, patch: Partial<Seat>): Promise<void>; // un-revoking may throw "seat_limit"
  issuePro(id: string, route: Route, langs: string[], clientRef: string, v: { pet_name: string; species: string; corridor: string; agency: string; verify_id: string }, seatId: string | null): Promise<{ ref: string; verify_id: string; used: number }>;
  verifyPublic(verifyId: string): Promise<VerifyPublic | null>;
  setVerifyStatus(accountId: string, ref: string, status: "valid" | "revoked"): Promise<boolean>;
  getAlertSubs(id: string): Promise<string[]>;
  setAlertSubs(id: string, slugs: string[]): Promise<void>;
  exportPassports(id: string, from?: string | null, to?: string | null): Promise<ExportRow[]>;
  badgePublic(publicId: string): Promise<{ agency: string; active: boolean; member_since: string } | null>;
  // 16/12/2026 (Marc): recalculation updates the open client file (same ref, same QR verify_id, updated_at set)
  updatePassport?(accountId: string, ref: string, route: Route, langs: string[], clientRef: string, v: { pet_name: string; species: string; corridor: string }): Promise<{ ref: string; verify_id: string | null; updated_at: string } | null>;
}
// S2 hook: where agency logos go. Local = a folder; go-live = private Supabase Storage bucket "petdesk-logos".
export interface LogoStore {
  put(path: string, bytes: Uint8Array, contentType: string): Promise<void>;
  get(path: string): Promise<Uint8Array | null>;
}
function b64(bytes: Uint8Array) { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); }
async function logoDataUrl(cfg: Cfg, path: string | null | undefined) {
  if (!path || !cfg.logoStore) return null;
  try { const b = await cfg.logoStore.get(path); if (!b || !b.length) return null; return `data:image/${path.endsWith(".png") ? "png" : "jpeg"};base64,` + b64(b); } catch { return null; }
}
// ---- Flight fares integration point (Enterprise only) ----
// A provider (e.g. the Travelpayouts helper, server-side key) plugs in as cfg.fares. Each row MUST say where the
// price comes from and when it was collected; real=false rows are shown as « estimation » on the client file.
export type FareRow = { airline: string; date: string; price: number; currency: string; collected_at: string; source: string; source_url?: string | null; real: boolean;
  // optional (Travelpayouts provider): age basis of collected_at, flight number, pet acceptance from PCC airline data
  age_basis?: "found_at" | "within_48h"; flight?: string; pet?: { cabin: boolean; hold: boolean; policy_url: string; checked: string };
  near?: number; transfers?: number; trip_class?: number };   // nearest recorded fare: days from the chosen date (-3..3), airline shown on the partner site
export type FaresProvider = (route: Route) => Promise<FareRow[]>;
export function cleanFares(rows: unknown): FareRow[] {
  if (!Array.isArray(rows)) return [];
  return rows.slice(0, 20).flatMap((r: any) => {
    const price = Number(r?.price), w48 = r?.age_basis === "within_48h"; if (!r || !isFinite(price) || price <= 0 || !r.source || (!r.collected_at && !w48) || !r.date) return [];
    return [{ airline: String(r.airline || "").slice(0, 60), date: String(r.date).slice(0, 10), price, currency: String(r.currency || "USD").slice(0, 3).toUpperCase(),
      collected_at: String(r.collected_at || "").slice(0, 25), source: String(r.source).slice(0, 80), source_url: r.source_url ? String(r.source_url).slice(0, 300) : null, real: r.real === true,
      ...(w48 ? { age_basis: "within_48h" as const } : r.age_basis === "found_at" ? { age_basis: "found_at" as const } : {}),
      ...(r.flight ? { flight: String(r.flight).slice(0, 10) } : {}),
      ...(Number.isInteger(r.transfers) && r.transfers >= 0 && r.transfers < 6 ? { transfers: r.transfers as number } : {}),
      ...(r.trip_class === 0 ? { trip_class: 0 } : {}),
      ...(Number.isInteger(r.near) && Math.abs(r.near) <= 3 ? { near: r.near as number } : {}),
      ...(r.pet ? { pet: { cabin: !!r.pet.cabin, hold: !!r.pet.hold, policy_url: String(r.pet.policy_url || "").slice(0, 300), checked: String(r.pet.checked || "").slice(0, 10) } } : {}) }];
  });
}
export type UpdateItem = { slug: string; name: string; date: string; iso: string | null; text: string; src: string };
export type Cfg = {
  // 16/12/2026 recently seen prices (seen_fares.ts): Travelpayouts config (server-side token), cache store, cron caller check
  seenCfg?: FlightsCfg | null; seenStore?: SeenStore; publicRtStore?: PublicRtStore; serpApiKey?: string | null; serpStore?: SerpStore; cronOk?: (header: string) => Promise<boolean>;
  productIds: string[]; verifyUrl: string; secret: string; origins: string[];
  authEmail?: (jwt: string) => Promise<string | null>;
  internalByEmail?: (email: string) => Promise<Account | null>;
  pingSecret?: string; now?: () => Date; fetch?: typeof fetch; reverifyHours?: number;
  // Pro (all optional: with no Pro product id the Pro tier stays closed)
  proProductIds?: string[];         // Enterprise · Agency product ids (GUMROAD_ENTERPRISE_PRODUCT_IDS + legacy GUMROAD_PRO_PRODUCT_IDS)
  sellerId?: string;                 // optional GUMROAD_SELLER_ID: ignore pings from another seller
  siteBase?: string;                 // where /{lang}/updates.html and /verify/ live (default https://petpolicycheck.com)
  updatesFetch?: typeof fetch;       // fetch used for the public Updates page (defaults to fetch)
  logoStore?: LogoStore;
  crateStore?: CrateStore;           // Enterprise: IATA crate sizes attached to client files (crate.ts)
  fares?: FaresProvider;
  // Optional add-on actions (rule-change alerts, rule_alerts.ts). Called only after the session check; null = not mine.
  usageTracking?: boolean; // lot Pro 16/12/2026: announce usage_tracking in "me" only once the usage table exists
  extraActions?: (action: string, ctx: { account: Account; owner: boolean; pro: boolean; body: any; now: Date; markSeen: (iso: string) => Promise<void> }) => Promise<{ status: number; body: unknown } | null>;
  faresSearchUrl?: (route: Route) => string | null; // "Check live price" link for the route (affiliate), also used when the cache is empty             // Enterprise flight fares (Travelpayouts helper plugs in here); none = no fares block
};

// Printable passport languages that exist in the Passport engine today (passport-ui.js has ES and IT overlays).
// Add "fr" and "de" here once their overlays exist.
export const QUOTA = 15, WATCH_MAX = 5, LANGS = ["en", "es", "it"];
export const PRO_SEATS = 5;
// Not a plan limit: a guard against oversized requests. The Updates log covers ~40 airlines, far below this.
export const ALERTS_GUARD = 1000;
export const SPECIES = ["dog", "cat", "other"];
const SITE_LANGS: Record<string, string> = { en: "/", fr: "/fr/", es: "/es/", de: "/de/", it: "/it/", ja: "/ja/" };
const enc = new TextEncoder();

export async function sha256hex(s: string) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function b64u(b: Uint8Array | string) {
  const bytes = typeof b === "string" ? enc.encode(b) : b;
  let s = ""; bytes.forEach((x) => (s += String.fromCharCode(x)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function unb64uBytes(s: string) {
  s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
function unb64u(s: string) { return new TextDecoder().decode(unb64uBytes(s)); }
async function hmacRaw(secret: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
async function hmac(secret: string, msg: string) { return b64u(await hmacRaw(secret, msg)); }
function safeEq(a: string, b: string) {
  if (a.length !== b.length) return false; let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0;
}
export async function signToken(secret: string, p: { a: string; n: string; exp: number; s?: string }) {
  const body = b64u(JSON.stringify(p)); return body + "." + (await hmac(secret, body));
}
export async function readToken(secret: string, t: string, now: Date) {
  const [body, sig] = (t || "").split(".");
  if (!body || !sig || !safeEq(sig, await hmac(secret, body))) return null;
  try { const p = JSON.parse(unb64u(body)); return p.exp * 1000 > now.getTime() ? p : null; } catch { return null; }
}

// Pro: the license key is kept encrypted (AES-GCM, key derived from the server session secret) so the
// function can re-check Gumroad for team seats, who never see the key. Never returned, never logged.
async function aesKey(secret: string) {
  return crypto.subtle.importKey("raw", await hmacRaw(secret, "petdesk-license-enc-v1"), "AES-GCM", false, ["encrypt", "decrypt"]);
}
export async function sealKey(secret: string, key: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(secret), enc.encode(key)));
  return "v1." + b64u(iv) + "." + b64u(ct);
}
export async function openKey(secret: string, sealed: string | null | undefined) {
  try {
    const [v, iv, ct] = String(sealed || "").split("."); if (v !== "v1") return null;
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64uBytes(iv) }, await aesKey(secret), unb64uBytes(ct)));
  } catch { return null; }
}
const B32 = "abcdefghijklmnopqrstuvwxyz234567";
function randB32(n: number) { const r = crypto.getRandomValues(new Uint8Array(n)); return [...r].map((x) => B32[x & 31]).join(""); }
export const newVerifyId = () => randB32(20);                       // 100 bits
export const newSeatKey = () => "PDS-" + [0, 1, 2, 3].map(() => randB32(6).toUpperCase()).join("-"); // 120 bits
const SEAT_KEY_RE = /^PDS-[A-Z2-7]{6}-[A-Z2-7]{6}-[A-Z2-7]{6}-[A-Z2-7]{6}$/;
// 29/12/2026 beta codes: PDB- prefix, 24 base32 chars = 120 bits (crypto random), stored only as sha256.
export const BETA_CODE_RE = /^PDB-[A-Z2-7]{6}-[A-Z2-7]{6}-[A-Z2-7]{6}-[A-Z2-7]{6}$/;
export const BETA_DAYS = 30;
export const newBetaCode = () => "PDB-" + [0, 1, 2, 3].map(() => randB32(6).toUpperCase()).join("-");
// Normalise what a pro may type or paste: spaces removed, upper case, unicode dashes turned into "-".
export function normBetaCode(raw: unknown) {
  return String(raw ?? "").replace(/[\s\u00a0]+/g, "").replace(/[\u2010-\u2015\u2212]/g, "-").toUpperCase().slice(0, 64);
}
type BetaState = { ok: true } | { ok: false; error: "beta_revoked" | "ended" };
function betaState(a: Account, now: Date): BetaState {
  if (a.beta_revoked_at) return { ok: false, error: "beta_revoked" };
  if (a.status === "ended" || a.status === "refunded") return { ok: false, error: "ended" };
  if (a.access_until && new Date(a.access_until).getTime() <= now.getTime()) return { ok: false, error: "ended" };
  return { ok: true };
}

// A configured id may be Gumroad's product_id (e.g. "Qtlp1phQoytjW-w_I-h0Og==") or the short product
// permalink/id Gumroad shows (e.g. "qwqzjq"); both are matched against product_id, permalink, product_permalink.
export function planOf(cfg: Cfg, productId: string | undefined, ...alt: (string | undefined)[]): Plan | null {
  const ids = [productId, ...alt].filter(Boolean).map((x) => String(x).replace(/^https?:\/\/[^/]+\/l\//, ""));
  if (ids.some((x) => (cfg.proProductIds ?? []).includes(x))) return "pro";
  if (ids.some((x) => cfg.productIds.includes(x))) return "starter";
  return null;
}
const planOfP = (cfg: Cfg, p: any) => p ? planOf(cfg, p.product_id, p.permalink, p.product_permalink, p.short_product_id) : null;

// Map a Gumroad verify response to an access decision.
// subscription_*_at are "the membership end date, not the cancellation requested date" (help article 76).
// plan "pro": NO free trial, so the first month is plain "active".
export function decide(p: any, now: Date, plan: Plan = "starter") {
  if (!p) return { ok: false, status: "invalid" as const };
  if (p.refunded || p.chargebacked || p.disputed) return { ok: false, status: "refunded" as const };
  const ends = [p.subscription_ended_at, p.subscription_cancelled_at, p.subscription_failed_at].filter(Boolean).map((x: string) => new Date(x));
  if (ends.length) {
    const end = new Date(Math.min(...ends.map((d: Date) => d.getTime())));
    if (end.getTime() <= now.getTime()) return { ok: false, status: "ended" as const, access_until: end.toISOString() };
    return { ok: true, status: "cancelling" as const, access_until: end.toISOString() };
  }
  if (plan === "pro") return { ok: true, status: "active" as const };
  // Gumroad's trial lasts "28-31 days depending on the month" (help article 82): first calendar month = trial.
  const start = p.sale_timestamp ? new Date(p.sale_timestamp) : null;
  if (start) {
    const t = new Date(start); t.setUTCMonth(t.getUTCMonth() + 1);
    if (t.getTime() > now.getTime()) return { ok: true, status: "trial" as const, trial_ends_approx: t.toISOString() };
  }
  return { ok: true, status: "active" as const };
}

export async function gumroadVerify(cfg: Cfg, key: string) {
  const f = cfg.fetch ?? fetch;
  for (const pid of [...cfg.productIds, ...(cfg.proProductIds ?? [])]) {
    const r = await f(cfg.verifyUrl, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ product_id: pid, license_key: key, increment_uses_count: "false" }),
    });
    if (r.status === 404 && !/=$/.test(pid)) {
      // short id / permalink (e.g. "qwqzjq"): Gumroad's legacy product_permalink parameter
      await r.body?.cancel();
      const r2 = await f(cfg.verifyUrl, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ product_permalink: pid, license_key: key, increment_uses_count: "false" }) });
      if (r2.status === 404) { await r2.body?.cancel(); continue; }
      if (!r2.ok) throw new Error("gumroad_unavailable");
      const j2 = await r2.json(); if (j2 && j2.success && j2.purchase) return { short_product_id: pid, ...j2.purchase };
      continue;
    }
    if (r.status === 404) { await r.body?.cancel(); continue; }
    if (!r.ok) throw new Error("gumroad_unavailable");
    const j = await r.json();
    if (j && j.success && j.purchase) return j.purchase;
  }
  return null;
}

// ---- Updates log (/{lang}/updates.html): same source as the Starter watchlist, parsed server-side ----
const MONTHS: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
function strip(h: string) {
  return h.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
}
export function parseUpdates(html: string): UpdateItem[] {
  const ul = html.match(/<ul class="changes">([\s\S]*?)<\/ul>/); if (!ul) return [];
  return [...ul[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => {
    const li = m[1];
    const a = li.match(/<a href=['"](?:\.\.\/|\/)?(?:[a-z]{2}\/)?airlines\/([a-z0-9-]+)\.html['"]>([\s\S]*?)<\/a>/);
    const time = li.match(/<time>([\s\S]*?)<\/time>/);
    const src = [...li.matchAll(/<a href=['"](https?:[^'"]+)['"]/g)][0];
    const date = time ? strip(time[1]) : "";
    const d = date.match(/^([A-Za-z]{3})[a-z]*\.? (\d{1,2}), (\d{4})$/);
    const iso = d && MONTHS[d[1].toLowerCase()] !== undefined ? new Date(Date.UTC(+d[3], MONTHS[d[1].toLowerCase()], +d[2])).toISOString().slice(0, 10) : null;
    let text = strip(li.replace(/<time>[\s\S]*?<\/time>/, "").replace(a ? a[0] : "\u0000", ""));
    text = text.replace(/^\s*:\s*/, "").replace(/\s*source\s*(unofficial source)?\s*$/i, "").trim();
    return { slug: a ? a[1] : "", name: a ? strip(a[2]) : "", date, iso, text, src: src ? src[1] : "" };
  }).filter((u) => u.slug);
}
const updCache = new Map<string, { at: number; items: UpdateItem[] }>();
async function loadUpdates(cfg: Cfg, lang: string, now: Date) {
  const url = (cfg.siteBase ?? "https://petpolicycheck.com").replace(/\/$/, "") + (SITE_LANGS[lang] ?? "/") + "updates.html";
  const c = updCache.get(url); if (c && now.getTime() - c.at < 10 * 60e3) return c.items;
  const r = await (cfg.updatesFetch ?? fetch)(url); if (!r.ok) throw new Error("updates_unavailable");
  const items = parseUpdates(await r.text()); updCache.set(url, { at: now.getTime(), items }); return items;
}
export function _clearUpdatesCache() { updCache.clear(); }

const period = (d: Date) => d.toISOString().slice(0, 7);
const clean = (s: unknown, n: number) => String(s ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n);
const verifyUrl = (cfg: Cfg, id: string) => (cfg.siteBase ?? "https://petpolicycheck.com").replace(/\/$/, "") + "/verify/?v=" + id;

function json(status: number, body: unknown, origin: string | null, cfg: Cfg, extra: Record<string, string> = {}) {
  const h: Record<string, string> = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra };
  if (origin && (cfg.origins.includes(origin) || /^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(origin) || /^http:\/\/127\.0\.0\.1:\d+$/.test(origin))) {
    h["access-control-allow-origin"] = origin; h["vary"] = "Origin";
    h["access-control-allow-headers"] = "content-type, authorization, apikey, x-client-info";
    h["access-control-allow-methods"] = "GET, POST, OPTIONS";
  }
  return new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers: h });
}

async function summary(store: Store, a: Account, now: Date, seat: Seat | null = null) {
  const used = await store.countPassports(a.id, period(now));
  const pro = a.plan === "pro";
  const watch = pro ? await store.getAlertSubs(a.id) : await store.getWatch(a.id);
  const passports = await store.listPassports(a.id);
  const trialEnds = !pro && a.sale_timestamp ? (() => { const t = new Date(a.sale_timestamp!); t.setUTCMonth(t.getUTCMonth() + 1); return t.toISOString(); })() : null;
  const out: Record<string, unknown> = {
    plan: a.plan, status: a.status, access_until: a.access_until ?? null, trial_ends_approx: a.status === "trial" ? trialEnds : null,
    email_masked: a.email ? a.email.replace(/^(.).*(@.*)$/, "$1•••$2") : null, license_last4: seat ? null : a.license_last4,
    recurrence: a.recurrence ?? null, agency_name: a.agency_name ?? "", seats: a.seats,
    quota: { used, limit: pro ? null : QUOTA, period: period(now) }, watch, watch_max: pro ? null : WATCH_MAX, passports,
  };
  // Beta: tell the browser this is a dated beta access so the stations can honour access_until locally.
  if (a.is_beta === true) { out.beta = true; out.beta_activated_at = a.beta_activated_at ?? null; out.access_until = a.access_until ?? null; }

  if (pro) {
    const members = await store.listSeats(a.id);
    out.seats_used = 1 + members.length;
    out.role = seat ? "member" : "owner";
    out.seat_label = seat ? seat.label : null;
    out.alerts_seen_at = a.alerts_seen_at ?? null;
    out.has_logo = !!a.logo_path;
    if (seat) out.email_masked = null; // members don't see the owner's purchase email
  }
  return out;
}

const secretOk = (cfg: Cfg) => typeof cfg.secret === "string" && cfg.secret.length >= 32;

// ---- Gumroad Ping + resource subscriptions (form-encoded, unsigned → secret in the URL) ----
// Starter AND Enterprise (plan "pro"). The payload is only a TRIGGER: access is granted from a fresh
// /licenses/verify read (Gumroad's advice), never from the payload. A payload WITHOUT a license key
// (cancellation, subscription_ended, …) can only REDUCE access, never open it.
//   sale / subscription_restarted / subscription_updated (with key) → activation: the account is pre-created
//     (Enterprise: seats=5, unlimited client files) so the buyer's first Desk login just works.
//   refund / dispute / cancellation / subscription_ended → status refunded / cancelling / ended.
// Unknown product → ignored. Optional GUMROAD_SELLER_ID: pings from another seller are ignored.
const truthy = (v: unknown) => v === true || v === "true" || v === "1";
export async function handlePing(store: Store, cfg: Cfg, f: Record<string, string>, now: Date): Promise<string> {
  if (cfg.sellerId && f.seller_id && f.seller_id !== cfg.sellerId) return "ignored:seller";
  const rn = f.resource_name || "sale"; const key = f.sale_id || f.subscription_id || "";
  const fresh = await store.addEvent(rn, key + ":" + (f.refunded || "") + (f.disputed || "") + ":" + (f.cancelled_at || f.ended_at || f.restarted_at || f.updated_at || ""), f);
  if (!fresh) return "duplicate";
  const lk = String(f.license_key || "").trim().toUpperCase();
  let a: Account | null = null;
  if (lk) a = await store.getByHash(await sha256hex(lk));
  if (!a && f.subscription_id) a = await store.bySubscription(f.subscription_id);
  if (a && a.is_internal === true) return "ignored:internal"; // 19/12/2026 internal owner account is never changed by Gumroad events
  if (a && a.is_beta === true) return "ignored:beta"; // 29/12/2026 beta accounts are never changed by Gumroad events
  const pidPlan = planOf(cfg, f.product_id, f.permalink, f.product_permalink);
  if (!a && !pidPlan) return "ignored:product";
  // 1) Re-read from Gumroad when we have (or can decrypt) the license key.
  let k = lk; if (!k && a?.license_enc) k = (await openKey(cfg.secret, a.license_enc)) || "";
  if (k) {
    let p: any = null; try { p = await gumroadVerify(cfg, k); } catch { return "retry:gumroad_unavailable"; }
    const plan = planOfP(cfg, p);
    if (p && plan) {
      const d = decide(p, now, plan);
      const patch = { status: (d.ok ? d.status : d.status) as Account["status"], access_until: (d as any).access_until ?? null, last_verified_at: now.toISOString() };
      if (a) { await store.update(a.id, { ...patch, plan, seats: plan === "pro" ? PRO_SEATS : 1, gumroad_product_id: p.product_id, subscription_id: p.subscription_id ?? a.subscription_id ?? null }); return "updated:" + plan + ":" + patch.status; }
      if (!d.ok) return "ignored:not_active";
      await store.upsert({ license_hash: await sha256hex(k), license_last4: k.slice(-4), plan, gumroad_product_id: p.product_id,
        gumroad_sale_id: p.sale_id ?? null, subscription_id: p.subscription_id ?? null, email: p.email ?? null, recurrence: p.recurrence ?? null,
        sale_timestamp: p.sale_timestamp ?? null, ...patch, seats: plan === "pro" ? PRO_SEATS : 1, session_nonce: null,
        ...(plan === "pro" ? { license_enc: await sealKey(cfg.secret, k) } : {}) });
      return "activated:" + plan + ":" + patch.status;
    }
    if (!a) return "ignored:not_verified";
  }
  // 2) No key (or Gumroad doesn't know it): downgrade-only from the payload.
  if (!a) return "ignored:unknown_account";
  if (truthy(f.refunded) || truthy(f.disputed) || truthy(f.chargebacked) || rn === "refund" || rn === "dispute") {
    await store.update(a.id, { status: "refunded", last_verified_at: now.toISOString() }); return "downgraded:refunded";
  }
  const endIso = f.ended_at || (rn === "cancellation" ? (f.cancelled_at || null) : null);
  if (rn === "subscription_ended" || rn === "cancellation") {
    const end = endIso ? new Date(endIso) : now;
    const st = end.getTime() <= now.getTime() || rn === "subscription_ended" ? "ended" : "cancelling";
    if (a.status === "ended" || a.status === "refunded") return "unchanged:" + a.status;
    await store.update(a.id, { status: st, access_until: end.toISOString() }); return "downgraded:" + st;
  }
  return "noop";
}

export async function handle(req: Request, store: Store, cfg: Cfg): Promise<Response> {
  const now = cfg.now ? cfg.now() : new Date();
  const origin = req.headers.get("origin");
  const url = new URL(req.url);
  const action = url.pathname.split("/").filter(Boolean).pop() || "";
  if (req.method === "OPTIONS") { const r = json(200, {}, origin, cfg); return new Response(null, { status: 204, headers: r.headers }); }

  // Health check: no data, no secret values; only whether the function is configured.
  if (action === "health") {
    return json(200, { ok: true, service: "petdesk", configured: { session_key: secretOk(cfg), product_ids: cfg.productIds.length, pro_product_ids: (cfg.proProductIds ?? []).length, ping: !!cfg.pingSecret, fares: !!cfg.fares, serpapi: !!cfg.serpApiKey } }, origin, cfg);
  }

  // PUBLIC (no session): QR verification of a Pro passport. Returns EXACTLY the 6 allowed fields.
  // Any origin may read it (the QR is scanned by anyone); nothing else is exposed.
  if (action === "verify") {
    let v = url.searchParams.get("v") || "";
    if (!v && req.method === "POST") { try { v = String((await req.json()).v || ""); } catch { /* empty */ } }
    v = v.toLowerCase();
    const pub = { "access-control-allow-origin": "*" };
    if (!/^[a-z2-7]{20}$/.test(v)) return json(400, { error: "bad_verify_id" }, null, cfg, pub);
    const r = await store.verifyPublic(v);
    if (!r) return json(404, { error: "not_found" }, null, cfg, pub);
    const out: Record<string, string> = {}; for (const k of VERIFY_FIELDS) out[k] = String((r as any)[k] ?? "");
    return json(200, out, null, cfg, pub);
  }
  // PUBLIC (no session): S3 hook for the "Verified Pet-Friendly Partner" SUBSCRIPTION badge (not a venue audit).
  if (action === "badge-public") {
    const id = (url.searchParams.get("id") || "").toLowerCase();
    if (!/^[a-z0-9]{10,24}$/.test(id)) return json(400, { error: "bad_id" }, null, cfg, { "access-control-allow-origin": "*" });
    const b = await store.badgePublic(id);
    if (!b) return json(404, { error: "not_found" }, null, cfg, { "access-control-allow-origin": "*" });
    return json(200, { badge: "verified-pet-friendly-partner", kind: "subscription", agency: b.agency, active: b.active, member_since: b.member_since }, null, cfg, { "access-control-allow-origin": "*" });
  }

  // PUBLIC (no session, read-only, rate-limited): the single cheapest RECENTLY SEEN price for departure airport -> destination
  // country among the airlines listed by the planner. Token stays server-side; served from the cache (fetched on demand when stale).
  if (action === "seen-fare") {
    let b: any = {}; try { b = await req.clone().json(); } catch { b = {}; }
    const from = String(b.from || "").toUpperCase().slice(0, 8), to = String(b.to || "").toUpperCase().slice(0, 8);
    const destAp = String(b.dest_airport || "").toUpperCase().slice(0, 8);
    const depDate = /^\d{4}-\d{2}-\d{2}$/.test(String(b.depart_date || "")) ? String(b.depart_date) : "";
    const retDate = /^\d{4}-\d{2}-\d{2}$/.test(String(b.return_date || "")) ? String(b.return_date) : "";
    const slugs: string[] = Array.isArray(b.airlines) ? b.airlines.slice(0, 40).map((x: unknown) => String(x).toLowerCase().slice(0, 30)) : [];
    const cls = ["economy", "business", "first"].includes(b.cls) ? b.cls : "economy";
    // P1 (19/12/2026): airport-pair round-trip mode (exact dates first, then closest cached, pre-filled affiliate link)
    if (/^[A-Z]{3}$/.test(from) && /^[A-Z]{3}$/.test(destAp) && from !== destAp) {
      const search_url = publicAffiliateSearchUrl(cfg.seenCfg ?? null, from, destAp, depDate, retDate);
      if (cls !== "economy") return json(200, { status: "no_class", cls, source: SEEN_SOURCE, search_url }, origin, cfg);
      const ip = (req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "anon").split(",")[0].trim().slice(0, 64);
      if (!seenAllowed("ip:" + ip, now)) return json(200, { status: "busy", search_url }, origin, cfg);
      let res = await getPublicRoundTripFares(cfg.seenCfg ?? null, cfg.publicRtStore ?? null, from, destAp, depDate, retDate, now);
      const collect = (fares: typeof res.fares, into: Record<string, unknown>) => {
        if (slugs.length) {
          for (const s of slugs) {
            const iata = SLUG_IATA[s];
            if (!iata || iata === "VS" || into[s]) continue;
            const m = fares.find((x) => x.airline_iata === iata);
            if (m) into[s] = m;
          }
        } else {
          for (const m of fares) { if (m.airline_slug && m.airline_iata !== "VS" && !into[m.airline_slug]) into[m.airline_slug] = m; }
        }
      };
      const per: Record<string, unknown> = {};
      collect(res.fares, per);
      // 19/12/2026 p9 (Marc, ask-7fy6qg): no cached fare for the requested airlines on the exact airport pair ->
      // retry with the IATA city codes (JFK->ICN becomes NYC->SEL) and merge the fares found (exact-pair fares kept first).
      let city_fallback: string | null = null;
      if (!Object.keys(per).length) {
        const cFrom = cityOf(from), cDest = cityOf(destAp);
        if ((cFrom !== from || cDest !== destAp) && cFrom !== cDest) {
          const res2 = await getPublicRoundTripFares(cfg.seenCfg ?? null, cfg.publicRtStore ?? null, cFrom, cDest, depDate, retDate, now);
          collect(res2.fares, per);
          if (Object.keys(per).length) city_fallback = cFrom + "-" + cDest;
        }
      }
      const first = Object.values(per)[0] || null;
      return json(200, { status: first ? "ok" : "none", source: SEEN_SOURCE, fetched_at: res.fetched_at, cached: res.cached, search_url: res.search_url, fare: first, per_airline: per, ...(city_fallback ? { city_fallback } : {}) }, origin, cfg);
    }
    if (!validRoute(from, to)) return json(400, { error: "bad_route" }, origin, cfg);
    if (!cfg.seenStore) return json(200, { status: "off" }, origin, cfg);
    if (cls !== "economy") return json(200, { status: "no_class", cls }, origin, cfg);   // the Data API carries economy prices only
    const ip = (req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "anon").split(",")[0].trim().slice(0, 64);
    if (!seenAllowed("ip:" + ip, now)) return json(200, { status: "busy" }, origin, cfg);   // 200 + busy: no console error in the browser
    const e = await getSeen(cfg.seenCfg ?? null, cfg.seenStore, from, to, "", now);
    const listed = listedFares(e, slugs), f = listed[0];
    // 17/12/2026 comparison columns: optional per-airline seen fares (body.per_airline === true), keyed by the listed slug.
    // Additive and opt-in: callers that do not ask get exactly the previous answer.
    const pick = (x: any) => ({ airline_iata: x.airline_iata, airline_slug: x.airline_slug, price: x.price, currency: x.currency, departure_at: x.departure_at,
      transfers: x.transfers, origin_airport: x.origin_airport, destination_airport: x.destination_airport, collected_at: x.collected_at, url: x.url });
    const per: Record<string, unknown> | undefined = b.per_airline === true ? {} : undefined;
    if (per) for (const s of slugs) { const iata = SLUG_IATA[s]; const m = iata ? listed.find((x) => x.airline_iata === iata) : undefined; if (m) per[s] = pick(m); }
    if (!f) return json(200, { status: "none", fetched_at: e?.fetched_at ?? null, ...(per ? { per_airline: per } : {}) }, origin, cfg);
    return json(200, { status: "ok", source: SEEN_SOURCE, fetched_at: e!.fetched_at, fare: { airline_iata: f.airline_iata, airline_slug: f.airline_slug, price: f.price,
      currency: f.currency, departure_at: f.departure_at, transfers: f.transfers, origin_airport: f.origin_airport, destination_airport: f.destination_airport,
      collected_at: f.collected_at, url: f.url }, ...(per ? { per_airline: per } : {}) }, origin, cfg);
  }
  // CRON (pg_cron, once a day): refresh the seen-price cache. Caller checked against the Vault secret (x-petdesk-cron).
  if (action === "fares-refresh") {
    const ok = cfg.cronOk ? await cfg.cronOk(req.headers.get("x-petdesk-cron") || "") : false;
    if (!ok) return json(403, { error: "forbidden" }, origin, cfg);
    if (!cfg.seenStore || !cfg.seenCfg?.token) return json(200, { status: "off" }, origin, cfg);
    return json(200, { status: "ok", ...(await refreshSeen(cfg.seenCfg, cfg.seenStore, now)) }, origin, cfg);
  }

  // 29/12/2026 beta status (no session, read-only, never rotates the session): lets the site close the Pro stations
  // soon after Marc revokes a beta code, even if the 12 h session token has expired. Body: { beta_code }.
  if (action === "beta-status") {
    if (req.method !== "POST") return json(405, { error: "method" }, origin, cfg);
    let bb: any = {}; try { bb = await req.json(); } catch { /* empty */ }
    const code = normBetaCode(bb.beta_code);
    if (!BETA_CODE_RE.test(code)) return json(403, { error: "beta_unknown", active: false }, origin, cfg);
    const ba = await store.getByHash(await sha256hex(code));
    if (!ba || ba.is_beta !== true) return json(403, { error: "beta_unknown", active: false }, origin, cfg);
    const st = betaState(ba, now);
    if (!st.ok) return json(403, { error: st.error, active: false, access_until: ba.access_until ?? null }, origin, cfg);
    return json(200, { active: true, plan: ba.plan, access_until: ba.access_until ?? null }, origin, cfg);
  }

  // Fail closed: never sign or read sessions with a weak or missing key.
  if (!secretOk(cfg)) return json(503, { error: "not_configured" }, origin, cfg);

  // Optional phase 2: Gumroad resource-subscription callbacks (form-encoded). Secret in the URL,
  // because resource-subscription posts are not signed (https://gumroad.com/ping).
  if (action === "gumroad-ping") {
    if (!cfg.pingSecret || !safeEq(url.searchParams.get("s") || "", cfg.pingSecret)) return new Response("no", { status: 403 });
    const raw = await req.text(); const f = Object.fromEntries(new URLSearchParams(raw));
    const r = await handlePing(store, cfg, f, now);
    return new Response(r, { status: 200 });
  }

  if (req.method !== "POST") return json(405, { error: "method" }, origin, cfg);
  let body: any = {}; try { body = await req.json(); } catch { /* empty */ }
  const exp = Math.floor(now.getTime() / 1000) + 12 * 3600;

  // 19/12/2026 (Marc approved): internal owner login by Supabase Auth (email OTP code or magic link).
  // The JWT is verified server-side with Supabase Auth; only an active internal account with the same email gets a session.
  if (action === "auth-login") {
    const jwt = String(body.access_token || "");
    if (!jwt || jwt.length > 4096 || !cfg.authEmail || !cfg.internalByEmail) return json(401, { error: "auth_invalid" }, origin, cfg);
    let email: string | null = null;
    try { email = await cfg.authEmail(jwt); } catch { email = null; }
    if (!email) return json(401, { error: "auth_invalid" }, origin, cfg);
    const ia = await cfg.internalByEmail(email);
    // permanent internal access: Gumroad status (e.g. "cancelling") is ignored; only an ended/refunded internal row is refused.
    if (!ia || ia.is_internal !== true || ia.status === "ended" || ia.status === "refunded") return json(403, { error: "not_internal" }, origin, cfg);
    const nonce = crypto.randomUUID();
    await store.update(ia.id, { session_nonce: nonce });
    const itok = await signToken(cfg.secret, { a: ia.id, n: nonce, exp });
    return json(200, { token: itok, account: await summary(store, { ...ia, session_nonce: nonce }, now) }, origin, cfg);
  }

  if (action === "login") {
    // 29/12/2026 beta code (no Gumroad, no card): checked only against our own table.
    const betaIn = normBetaCode(body.license_key);
    if (betaIn.startsWith("PDB-")) {
      if (!BETA_CODE_RE.test(betaIn)) return json(400, { error: "bad_key_format" }, origin, cfg);
      let ba = await store.getByHash(await sha256hex(betaIn));
      if (!ba || ba.is_beta !== true) return json(403, { error: "invalid" }, origin, cfg);
      let st = betaState(ba, now);
      if (!st.ok) {
        if (st.error === "ended" && ba.status !== "ended" && ba.status !== "refunded") { await store.update(ba.id, { status: "ended" }); }
        return json(403, { error: st.error, access_until: ba.access_until ?? null }, origin, cfg);
      }
      const nonce = crypto.randomUUID();
      const patch: Partial<Account> = { session_nonce: nonce };
      if (!ba.beta_activated_at) { // first login starts the 30 days
        patch.beta_activated_at = now.toISOString();
        patch.access_until = new Date(now.getTime() + BETA_DAYS * 86400e3).toISOString();
        patch.status = "active";
      }
      await store.update(ba.id, patch);
      ba = (await store.getById(ba.id))!;
      st = betaState(ba, now);
      if (!st.ok) return json(403, { error: st.error, access_until: ba.access_until ?? null }, origin, cfg);
      const btok = await signToken(cfg.secret, { a: ba.id, n: nonce, exp });
      return json(200, { token: btok, account: await summary(store, ba, now) }, origin, cfg);
    }
    const key = clean(body.license_key, 64).toUpperCase();
    if (!/^[A-Z0-9]{8}-[A-Z0-9]{8}-[A-Z0-9]{8}-[A-Z0-9]{8}$/.test(key)) return json(400, { error: "bad_key_format" }, origin, cfg);
    let p: any; try { p = await gumroadVerify(cfg, key); } catch { return json(503, { error: "gumroad_unavailable" }, origin, cfg); }
    const plan = planOfP(cfg, p);
    const d = plan ? decide(p, now, plan) : decide(null, now);
    if (!d.ok) return json(403, { error: d.status, access_until: (d as any).access_until ?? null }, origin, cfg);
    const nonce = crypto.randomUUID();
    // 19/12/2026: the internal owner account keeps its permanent Pro access; a Gumroad login with its old key
    // must not rewrite plan/status/access_until (it had turned status back to "cancelling").
    const prev = await store.getByHash(await sha256hex(key));
    if (prev && prev.is_internal === true) {
      await store.update(prev.id, { session_nonce: nonce });
      const itok2 = await signToken(cfg.secret, { a: prev.id, n: nonce, exp });
      return json(200, { token: itok2, account: await summary(store, { ...prev, session_nonce: nonce }, now) }, origin, cfg);
    }
    const a = await store.upsert({
      license_hash: await sha256hex(key), license_last4: key.slice(-4), plan: plan!,
      gumroad_product_id: p.product_id, gumroad_sale_id: p.sale_id ?? null, subscription_id: p.subscription_id ?? null,
      email: p.email ?? null, recurrence: p.recurrence ?? null, sale_timestamp: p.sale_timestamp ?? null,
      status: d.status as Account["status"], access_until: (d as any).access_until ?? null, seats: plan === "pro" ? PRO_SEATS : 1, session_nonce: nonce,
      last_verified_at: now.toISOString(),
      ...(plan === "pro" ? { license_enc: await sealKey(cfg.secret, key) } : {}),
    });
    const token = await signToken(cfg.secret, { a: a.id, n: nonce, exp });
    return json(200, { token, account: await summary(store, a, now) }, origin, cfg);
  }

  // Pro team seat login: a seat key (given once by the owner). One live device per seat.
  if (action === "seat-login") {
    const sk = clean(body.seat_key, 40).toUpperCase();
    if (!SEAT_KEY_RE.test(sk)) return json(400, { error: "bad_seat_key" }, origin, cfg);
    const seat = await store.getSeatByHash(await sha256hex(sk));
    if (!seat || seat.revoked_at) return json(403, { error: "seat_revoked_or_unknown" }, origin, cfg);
    let a = await store.getById(seat.account_id);
    if (!a || a.plan !== "pro") return json(403, { error: "seat_revoked_or_unknown" }, origin, cfg);
    const chk = await recheck(a, store, cfg, now, "", true); if (chk instanceof Response) return withCors(chk, origin, cfg); a = chk;
    if (a.is_beta === true) { const st = betaState(a, now); if (!st.ok) return json(403, { error: st.error, access_until: a.access_until ?? null }, origin, cfg); }
    if (a.status === "ended" || a.status === "refunded") return json(403, { error: a.status, access_until: a.access_until ?? null }, origin, cfg);
    const nonce = crypto.randomUUID();
    await store.updateSeat(seat.id, { session_nonce: nonce, last_login_at: now.toISOString() });
    const token = await signToken(cfg.secret, { a: a.id, n: nonce, s: seat.id, exp });
    return json(200, { token, account: await summary(store, a, now, seat) }, origin, cfg);
  }

  // every other action needs a valid session: the owner's single session, or a Pro seat's session
  const tok = await readToken(cfg.secret, String(body.token || ""), now);
  if (!tok) return json(401, { error: "session" }, origin, cfg);
  let a = await store.getById(tok.a);
  let seat: Seat | null = null;
  if (tok.s) {
    seat = await store.getSeat(tok.s);
    if (!a || a.plan !== "pro" || !seat || seat.account_id !== a.id) return json(401, { error: "session" }, origin, cfg);
    if (seat.revoked_at) return json(401, { error: "seat_revoked" }, origin, cfg);
    if (seat.session_nonce !== tok.n) return json(401, { error: "session_replaced" }, origin, cfg);
  } else if (!a || a.session_nonce !== tok.n) return json(401, { error: "session_replaced" }, origin, cfg);
  if (a.is_beta === true) {
    const st = betaState(a, now);
    if (!st.ok) {
      if (st.error === "ended" && a.status !== "ended" && a.status !== "refunded") await store.update(a.id, { status: "ended" });
      return json(403, { error: st.error, access_until: a.access_until ?? null }, origin, cfg);
    }
  }

  if (action === "logout") {
    if (seat) await store.updateSeat(seat.id, { session_nonce: null }); else await store.update(a.id, { session_nonce: null });
    return json(200, { ok: true }, origin, cfg);
  }

  const chk = await recheck(a, store, cfg, now, String(body.license_key || ""), false); if (chk instanceof Response) return withCors(chk, origin, cfg); a = chk;
  if (a.status === "ended" || a.status === "refunded") return json(403, { error: a.status, access_until: a.access_until ?? null }, origin, cfg);
  const pro = a.plan === "pro", owner = !seat;
  const proOnly = () => json(403, { error: "pro_only" }, origin, cfg);
  const ownerOnly = () => json(403, { error: "owner_only" }, origin, cfg);

  // P1 (19/12/2026) Enterprise/Pro: real-time round-trip flight fares via SerpApi Google Flights (18h cache, Economy/Business/First).
  if (action === "pro-fares") {
    if (!pro) return json(403, { error: "enterprise_only" }, origin, cfg);
    const from = String(body.from || "").toUpperCase().slice(0, 8);
    const destAp = String(body.dest_airport || "").toUpperCase().slice(0, 8);
    const depDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.depart_date || "")) ? String(body.depart_date) : "";
    const retDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.return_date || "")) ? String(body.return_date) : "";
    const cls = ["economy", "business", "first"].includes(body.cls) ? body.cls : "economy";
    const slugs: string[] = Array.isArray(body.airlines) ? body.airlines.slice(0, 50).map((x: unknown) => String(x).toLowerCase().slice(0, 30)) : [];
    if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(destAp) || from === destAp || !depDate || !retDate) {
      return json(400, { error: "bad_route_or_dates" }, origin, cfg);
    }
    if (!cfg.serpStore) return json(200, { status: "off", source: SERP_SOURCE, per_airline: {} }, origin, cfg);
    const { entry, cached, unconfigured } = await getSerpApiFares(cfg.serpApiKey ?? null, cfg.serpStore, from, destAp, depDate, retDate, cls, now);
    if (unconfigured) return json(200, { status: "unconfigured", source: SERP_SOURCE, cls, per_airline: {}, search_url: entry?.search_url || null }, origin, cfg);
    const per = serpPerAirline(entry, slugs);
    const status = !entry ? "none" : entry.status === "error" ? "error" : Object.keys(per).length ? "ok" : "none";
    return json(200, { status, source: SERP_SOURCE, cached, fetched_at: entry?.fetched_at ?? null, cls, search_url: entry?.search_url || null, per_airline: per }, origin, cfg);
  }

  // Enterprise: dated flight fares for one of the agency's passports (route read server-side, never from the browser).
  if (action === "fares") {
    if (!pro) return json(403, { error: "enterprise_only" }, origin, cfg);
    const p = await store.getPassport(a.id, clean(body.ref, 40)); if (!p) return json(404, { error: "not_found" }, origin, cfg);
    // 16/12/2026: recently seen prices for EACH airline listed on the Desk (departure airport from the form, destination country
    // from the stored passport). Month of the travel date when given. Economy only (trip_class 0).
    if (cfg.seenStore) {
      const dep = String(body.dep || p.route.dep || "").toUpperCase().slice(0, 8), country = String(p.route.to || "").toUpperCase();
      const slugs: string[] = Array.isArray(body.airlines) ? body.airlines.slice(0, 40).map((x: unknown) => String(x).toLowerCase().slice(0, 30)) : [];
      if (!validRoute(dep, country)) return json(200, { fares: [], provider: "on", seen: true, error: "bad_route" }, origin, cfg);
      const month = monthOf(p.route.date);
      const e = await getSeen(cfg.seenCfg ?? null, cfg.seenStore, dep, country, month, now);
      const rows = cleanFares(listedFares(e, slugs).map((f) => ({ airline: (PET_AIRLINES[f.airline_iata]?.name || f.airline_slug || f.airline_iata) + " (" + f.airline_iata + ")",
        flight: f.airline_iata, date: f.departure_at.slice(0, 10), price: f.price, currency: f.currency, collected_at: f.collected_at, source: SEEN_SOURCE,
        source_url: f.url, real: true, transfers: f.transfers, trip_class: 0 })));
      const d0 = (DEST_AIRPORTS[country] || [])[0], sdate = p.route.date && /^\d{4}-\d{2}-\d{2}$/.test(p.route.date) ? p.route.date : "";
      const search_url = cfg.seenCfg && d0 && sdate ? affiliateUrl(cfg.seenCfg, "https://www.aviasales.com" + searchPath(dep, d0, sdate)) : null;
      return json(200, { fares: rows, provider: "on", seen: true, fetched_at: e?.fetched_at ?? null, search_url }, origin, cfg);
    }
    if (!cfg.fares) return json(200, { fares: [], provider: null }, origin, cfg);
    let rows: FareRow[] = []; try { rows = cleanFares(await cfg.fares(p.route)); } catch { return json(200, { fares: [], provider: "error" }, origin, cfg); }
    return json(200, { fares: rows, provider: "on", search_url: cfg.faresSearchUrl ? cfg.faresSearchUrl(p.route) : null }, origin, cfg);
  }
  if (action === "me") { const acc = await summary(store, a, now, seat); if (cfg.usageTracking) acc.usage_tracking = true; return json(200, { account: acc }, origin, cfg); }
  if (cfg.extraActions) {
    const acc = a; const r = await cfg.extraActions(action, { account: acc, owner, pro, body, now, markSeen: (iso) => store.update(acc.id, { alerts_seen_at: iso }) });
    if (r) return json(r.status, r.body, origin, cfg);
  }

  if (action === "passport") {
    const p = await store.getPassport(a.id, clean(body.ref, 40));
    if (!p) return json(404, { error: "no_passport" }, origin, cfg);
    if (p.route && (p.route as any)._updated_at) { // 16/12/2026: modification date kept inside the route JSON (no schema change)
      (p as any).updated_at = (p.route as any)._updated_at; const { _updated_at, ...rest } = p.route as any; p.route = rest; }
    if (!pro) return json(200, { passport: p, agency_name: a.agency_name ?? "" }, origin, cfg);
    return json(200, { passport: p, agency_name: a.agency_name ?? "", plan: "pro",
      white_label: { agency_name: a.agency_name ?? "", has_logo: !!a.logo_path, logo_data_url: await logoDataUrl(cfg, a.logo_path) },
      verify_url: p.verify_id ? verifyUrl(cfg, p.verify_id) : null }, origin, cfg);
  }

  if (action === "passport-update") { // 16/12/2026 (Marc): update the open Pro client file instead of issuing a new one
    if (!pro) return proOnly();
    if (!store.updatePassport) return json(404, { error: "action" }, origin, cfg);
    const ref = clean(body.ref, 40); if (!ref) return json(400, { error: "route" }, origin, cfg);
    const r = body.route || {};
    const route: Route = { from: clean(r.from, 40), to: clean(r.to, 40), state: clean(r.state, 40), airline: clean(r.airline, 40),
      pet: clean(r.pet, 10), date: clean(r.date, 10), ret: clean(r.ret, 10), retdate: clean(r.retdate, 10), ...(/^[A-Z]{3}$/.test(String(r.dep || "")) ? { dep: String(r.dep) } : {}) };
    if (!route.from || !route.to) return json(400, { error: "route" }, origin, cfg);
    const langs = Array.isArray(body.langs) ? body.langs.map((x: unknown) => clean(x, 2)) : [];
    if (langs.length !== 2 || langs[0] === langs[1] || !langs.every((l: string) => LANGS.includes(l))) return json(400, { error: "langs" }, origin, cfg);
    const pet_name = clean(body.pet_name, 40), species = clean(body.species || route.pet, 10).toLowerCase();
    if (!pet_name) return json(400, { error: "pet_name" }, origin, cfg);
    if (!SPECIES.includes(species)) return json(400, { error: "species" }, origin, cfg);
    const corridor = `${route.from}${route.state ? " (" + route.state + ")" : ""} → ${route.to}`.slice(0, 90);
    const out = await store.updatePassport(a.id, ref, route, langs, clean(body.client_ref, 60), { pet_name, species, corridor });
    if (!out) return json(404, { error: "no_passport" }, origin, cfg);
    return json(200, { ref: out.ref, updated_at: out.updated_at, verify_url: out.verify_id ? verifyUrl(cfg, out.verify_id) : null }, origin, cfg);
  }

  if (action === "profile") {
    if (!owner) return ownerOnly();
    await store.update(a.id, { agency_name: clean(body.agency_name, 80) });
    return json(200, { account: await summary(store, (await store.getById(a.id))!, now) }, origin, cfg);
  }

  if (action === "watch") {
    const slugs = Array.isArray(body.slugs) ? [...new Set(body.slugs.map((s: unknown) => clean(s, 40).toLowerCase()))] as string[] : [];
    if (slugs.some((s) => !/^[a-z0-9-]{2,40}$/.test(s))) return json(400, { error: "bad_slug" }, origin, cfg);
    if (pro) { // Pro: the watchlist IS the unlimited alert subscription list
      if (slugs.length > ALERTS_GUARD) return json(400, { error: "too_many" }, origin, cfg);
      await store.setAlertSubs(a.id, slugs); return json(200, { watch: slugs }, origin, cfg);
    }
    if (slugs.length > WATCH_MAX) return json(400, { error: "watch_limit", max: WATCH_MAX }, origin, cfg);
    await store.setWatch(a.id, slugs);
    return json(200, { watch: slugs }, origin, cfg);
  }

  if (action === "issue") {
    const r = body.route || {};
    const route: Route = { from: clean(r.from, 40), to: clean(r.to, 40), state: clean(r.state, 40), airline: clean(r.airline, 40),
      pet: clean(r.pet, 10), date: clean(r.date, 10), ret: clean(r.ret, 10), retdate: clean(r.retdate, 10), ...(/^[A-Z]{3}$/.test(String(r.dep || "")) ? { dep: String(r.dep) } : {}) };
    if (!route.from || !route.to) return json(400, { error: "route" }, origin, cfg);
    const langs = Array.isArray(body.langs) ? body.langs.map((x: unknown) => clean(x, 2)) : [];
    if (langs.length !== 2 || langs[0] === langs[1] || !langs.every((l: string) => LANGS.includes(l))) return json(400, { error: "langs" }, origin, cfg);
    if (pro) {
      // Unlimited white-label passport: agency name (+ logo if uploaded) and a QR verify record.
      const pet_name = clean(body.pet_name, 40), species = clean(body.species || route.pet, 10).toLowerCase();
      if (!pet_name) return json(400, { error: "pet_name" }, origin, cfg);
      if (!SPECIES.includes(species)) return json(400, { error: "species" }, origin, cfg);
      const agency = clean(a.agency_name, 80); if (!agency) return json(400, { error: "agency_name_required" }, origin, cfg);
      const corridor = `${route.from}${route.state ? " (" + route.state + ")" : ""} → ${route.to}`.slice(0, 90);
      const out = await store.issuePro(a.id, route, langs, clean(body.client_ref, 60), { pet_name, species, corridor, agency, verify_id: newVerifyId() }, seat?.id ?? null);
      return json(200, { ...out, quota: null, verify_url: verifyUrl(cfg, out.verify_id), white_label: { agency_name: agency, has_logo: !!a.logo_path } }, origin, cfg);
    }
    try {
      const out = await store.issue(a.id, route, langs, clean(body.client_ref, 60), QUOTA);
      return json(200, out, origin, cfg);
    } catch (e) {
      if (String((e as Error).message).includes("quota_reached")) return json(429, { error: "quota_reached", limit: QUOTA }, origin, cfg);
      throw e;
    }
  }

  // Enterprise: IATA crate size calculator + "save to client file" (crate.ts)
  if (action.startsWith("crate-")) return pro ? await crateAction(action, body, { accountId: a.id, seatId: seat?.id ?? null, store, crateStore: cfg.crateStore, reply: (s, o) => json(s, o, origin, cfg) }) : proOnly();

  // ------------------------------ Pro-only actions ------------------------------
  const PRO_ACTIONS = ["fares", "seats", "seat-add", "seat-revoke", "seat-reset", "passport-status", "alerts", "export", "logo", "logo-get", "badge"];
  if (PRO_ACTIONS.includes(action) && !pro) return proOnly();

  if (action === "seats") {
    const list = await store.listSeats(a.id);
    return json(200, { max: a.seats, used: 1 + list.length, owner: { role: "owner" },
      members: list.map((s) => ({ id: s.id, label: s.label, key_last4: s.key_last4, last_login_at: s.last_login_at ?? null, signed_in: !!s.session_nonce })) }, origin, cfg);
  }
  if (action === "seat-add") {
    if (!owner) return ownerOnly();
    const label = clean(body.label, 40); if (!label) return json(400, { error: "label" }, origin, cfg);
    const used = 1 + (await store.listSeats(a.id)).length;
    if (used >= a.seats) return json(409, { error: "seat_limit", max: a.seats, used, message: `All ${a.seats} seats are in use. Remove a seat first.` }, origin, cfg);
    const key = newSeatKey();
    try {
      const s = await store.addSeat(a.id, label, await sha256hex(key), key.slice(-4));
      return json(200, { seat: { id: s.id, label: s.label, key_last4: s.key_last4 }, seat_key: key, shown_once: true, used: used + 1, max: a.seats }, origin, cfg);
    } catch (e) {
      if (String((e as Error).message).includes("seat_limit")) return json(409, { error: "seat_limit", max: a.seats, used, message: `All ${a.seats} seats are in use. Remove a seat first.` }, origin, cfg);
      throw e;
    }
  }
  if (action === "seat-revoke" || action === "seat-reset") {
    if (!owner) return ownerOnly();
    const s = await store.getSeat(clean(body.seat_id, 40));
    if (!s || s.account_id !== a.id || s.revoked_at) return json(404, { error: "no_seat" }, origin, cfg);
    if (action === "seat-revoke") { await store.updateSeat(s.id, { revoked_at: now.toISOString(), session_nonce: null }); return json(200, { ok: true }, origin, cfg); }
    const key = newSeatKey(); // new key for the same seat; signs out its device
    await store.updateSeat(s.id, { key_hash: await sha256hex(key), key_last4: key.slice(-4), session_nonce: null });
    return json(200, { seat_key: key, shown_once: true }, origin, cfg);
  }
  if (action === "passport-status") {
    const st = clean(body.status, 10); if (st !== "valid" && st !== "revoked") return json(400, { error: "status" }, origin, cfg);
    const ok = await store.setVerifyStatus(a.id, clean(body.ref, 40), st);
    return ok ? json(200, { ok: true, status: st }, origin, cfg) : json(404, { error: "no_passport" }, origin, cfg);
  }
  if (action === "alerts") {
    const subs = await store.getAlertSubs(a.id);
    let items: UpdateItem[];
    try { items = await loadUpdates(cfg, clean(body.lang, 2) || "en", now); } catch { return json(503, { error: "updates_unavailable" }, origin, cfg); }
    const seen = a.alerts_seen_at ? a.alerts_seen_at.slice(0, 10) : null;
    const hits = items.filter((u) => subs.includes(u.slug)).map((u) => ({ ...u, new: !!(u.iso && (!seen || u.iso > seen)) }));
    if (body.mark_seen) await store.update(a.id, { alerts_seen_at: now.toISOString() });
    return json(200, { subscriptions: subs, items: hits, new_count: hits.filter((h) => h.new).length, seen_at: a.alerts_seen_at ?? null,
      source: "dated log at /updates.html" }, origin, cfg);
  }
  if (action === "export") { // S2 hook: passport log export, this agency only
    const rows = await store.exportPassports(a.id, clean(body.from, 10) || null, clean(body.to, 10) || null);
    if (clean(body.format, 4) === "csv") {
      const cols = ["ref", "issued_at", "from_country", "to_country", "airline", "species", "travel_date", "langs", "client_ref", "pet_name", "verify_status"];
      const q = (v: unknown) => { let s = v == null ? "" : String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
      const csv = [cols.join(","), ...rows.map((r: any) => cols.map((c) => q(r[c])).join(","))].join("\n") + "\n";
      return json(200, csv, origin, cfg, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="petdesk-passports.csv"' });
    }
    return json(200, { rows }, origin, cfg);
  }
  if (action === "logo-get") return json(200, { logo_data_url: await logoDataUrl(cfg, a.logo_path) }, origin, cfg);
  if (action === "logo") { // PNG/JPEG only (no SVG: script risk), max 200 KB
    if (!owner) return ownerOnly();
    if (body.remove === true) { await store.update(a.id, { logo_path: null }); return json(200, { ok: true, logo_path: null }, origin, cfg); }
    if (!cfg.logoStore) return json(503, { error: "logo_storage_not_configured" }, origin, cfg);
    let bytes: Uint8Array; try { bytes = unb64uBytes(String(body.data_b64 || "")); } catch { return json(400, { error: "logo_data" }, origin, cfg); }
    if (!bytes.length || bytes.length > 200 * 1024) return json(400, { error: "logo_size", max_kb: 200 }, origin, cfg);
    const png = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const jpg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (!png && !jpg) return json(400, { error: "logo_type", allowed: ["png", "jpg"] }, origin, cfg);
    const path = `logos/${a.id}.${png ? "png" : "jpg"}`;
    await cfg.logoStore.put(path, bytes, png ? "image/png" : "image/jpeg");
    await store.update(a.id, { logo_path: path });
    return json(200, { ok: true, logo_path: path }, origin, cfg);
  }
  if (action === "badge") { // S3 hook: subscription badge id (not a venue audit)
    if (!owner) return ownerOnly();
    let id = a.public_id; if (!id) { id = randB32(16).replace(/[^a-z0-9]/g, "a"); await store.update(a.id, { public_id: id }); }
    return json(200, { public_id: id, badge: "verified-pet-friendly-partner", kind: "subscription", active: a.status === "active" || a.status === "cancelling" }, origin, cfg);
  }
  return json(404, { error: "action" }, origin, cfg);
}

function withCors(r: Response, origin: string | null, cfg: Cfg) {
  if (origin && cfg.origins.includes(origin)) { r.headers.set("access-control-allow-origin", origin); r.headers.set("vary", "Origin"); }
  return r;
}

// Re-check Gumroad at most every N hours, and always when a known end date has passed.
// Starter: the browser re-sends the key it keeps for this session (unchanged).
// Pro: the function opens its sealed copy, so team seats (who never see the key) keep working.
async function recheck(a: Account, store: Store, cfg: Cfg, now: Date, bodyKey: string, seatLogin: boolean): Promise<Account | Response> {
  if (a.is_internal === true) return a; // 19/12/2026 internal owner: permanent access, no Gumroad recheck
  if (a.is_beta === true) { // 29/12/2026 beta: never checked against Gumroad; end date and revocation are enforced here
    const st = betaState(a, now);
    if (!st.ok && st.error === "ended" && a.status !== "ended" && a.status !== "refunded") { await store.update(a.id, { status: "ended" }); return (await store.getById(a.id))!; }
    return a;
  }
  const stale = !a.last_verified_at || now.getTime() - new Date(a.last_verified_at).getTime() > (cfg.reverifyHours ?? 6) * 3600e3;
  const passedEnd = a.access_until && new Date(a.access_until).getTime() <= now.getTime();
  const trialOver = a.plan === "starter" && a.status === "trial" && a.sale_timestamp && decide({ sale_timestamp: a.sale_timestamp }, now).status !== "trial";
  if (!(stale || passedEnd || trialOver) && !seatLogin) return a;
  if (!(stale || passedEnd) && seatLogin) return a;
  let key = "";
  if (a.plan === "pro") key = (await openKey(cfg.secret, a.license_enc)) ?? "";
  if (!key && bodyKey && (await sha256hex(bodyKey.toUpperCase())) === a.license_hash) key = bodyKey.toUpperCase();
  if (key) {
    const p = await gumroadVerify(cfg, key).catch(() => undefined);
    if (p !== undefined) {
      const d = decide(p, now, a.plan);
      await store.update(a.id, { status: d.status as any, access_until: (d as any).access_until ?? null, last_verified_at: now.toISOString() });
      return (await store.getById(a.id))!;
    }
    return a;
  }
  if (passedEnd) { await store.update(a.id, { status: "ended" }); return (await store.getById(a.id))!; }
  if (stale) return new Response(JSON.stringify({ error: a.plan === "pro" ? "owner_reverify" : "reverify" }), { status: 401, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
  return a;
}
