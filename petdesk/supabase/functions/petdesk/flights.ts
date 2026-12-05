// Enterprise · Agency: REAL dated flight fares from the Aviasales / Travelpayouts Data API cache (server-side only).
// - Token: secret TRAVELPAYOUTS_TOKEN (never sent to the browser). Marker: TRAVELPAYOUTS_MARKER (affiliate tracking).
// - Fares are the exact cached prices returned by the API (not estimates). Each fare keeps the time the price was
//   recorded (found_at) so the UI can show its age; the price is confirmed at booking on the partner site.
// - Only airlines that accept pets (cabin or hold) in PCC's airline dataset are kept; the pet spot is always
//   "to confirm with the airline".
// Docs: https://support.travelpayouts.com/hc/en-us/articles/203956163-Aviasales-Data-API
//   v3/prices_for_dates (600 req/min) for airline + flight + price + link; v2/prices/month-matrix (300 req/min)
//   for found_at when prices_for_dates does not carry it. TP recommends caching results (~24 h); we cache 6 h.
import { PET_AIRLINES, type PetAirline } from "./pet_airlines.ts";

export const FARES_SOURCE = "Aviasales/Travelpayouts cache";
export type FlightsCfg = {
  token?: string; marker?: string; trs?: string;
  apiBase?: string;              // default https://api.travelpayouts.com
  cacheHours?: number;           // default 6
  fetch?: typeof fetch;
  fixture?: { label: string; prices_for_dates: unknown; month_matrix?: unknown }; // LOCAL ONLY: labelled test data
};
export type Fare = {
  airline_iata: string; airline_name: string; flight_number: string; departure_at: string;
  origin_airport: string; destination_airport: string; transfers: number | null; duration_min: number | null;
  price: number; currency: string;
  found_at: string | null;       // ISO time the price was recorded in the cache (null = not given by the API)
  found_at_basis: "api" | "month_matrix" | "within_48h";
  expires_at: string | null;
  source: string; live_price_url: string;
  pet: { cabin: boolean; hold: boolean; status: "to_confirm_with_airline"; cabin_fee: string; hold_note: string; policy_url: string; last_verified: string };
};
export type FaresResult = {
  configured: boolean; test_data: string | null; source: string; fetched_at: string; cached: boolean;
  origin: string; destination: string; date: string; currency: string; pet: string;
  fares: Fare[]; hidden_no_pet_data: number; search_url: string; error?: string;
  // Nearest recorded fares within ±3 days (month-matrix cache): the exact-day cache is often empty.
  nearby: NearFare[];
};
export type NearFare = { date: string; offset: number; price: number; currency: string; found_at: string; live_price_url: string };
export const NEAR_DAYS = 3;
function addDays(d: string, n: number) { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
function dayDiff(a: string, b: string) { return Math.round((Date.parse(a + "T12:00:00Z") - Date.parse(b + "T12:00:00Z")) / 86400000); }

const IATA = /^[A-Z]{3}$/, DATE = /^\d{4}-\d{2}-\d{2}$/;
const cache = new Map<string, { at: number; v: Omit<FaresResult, "cached"> }>();
export function _clearFaresCache() { cache.clear(); }

export function faresConfigured(c: FlightsCfg) { return !!(c.token || c.fixture); }

// Affiliate link (Travelpayouts tp.media redirect, Aviasales program p=4114) to the Aviasales results page,
// where the live price is shown. marker = PCC's Travelpayouts marker.
export function affiliateUrl(c: FlightsCfg, aviasalesUrl: string) {
  if (!c.marker) return aviasalesUrl;
  const q = new URLSearchParams({ marker: c.marker, p: "4114", u: aviasalesUrl, campaign_id: "100" });
  if (c.trs) q.set("trs", c.trs);
  return "https://tp.media/r?" + q.toString();
}
// Aviasales search URL: /search/<ORIGIN><DDMM><DEST>1  (1 adult, one way)
export function searchPath(o: string, d: string, date: string) { return `/search/${o}${date.slice(8, 10)}${date.slice(5, 7)}${d}1`; }

function petFit(a: PetAirline, pet: string) {
  const cabin = pet === "cat" ? a.cabin_cats : pet === "dog" ? a.cabin_dogs : (a.cabin_dogs || a.cabin_cats);
  return { cabin, hold: a.hold };
}

async function getJson(c: FlightsCfg, path: string, q: Record<string, string>) {
  const u = new URL((c.apiBase || "https://api.travelpayouts.com") + path);
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  const r = await (c.fetch || fetch)(u.toString(), { headers: { "X-Access-Token": c.token || "", "Accept-Encoding": "gzip, deflate" } });
  if (r.status === 429) throw new Error("rate_limited");
  if (!r.ok) throw new Error("upstream_" + r.status);
  return await r.json();
}

export async function getFares(c: FlightsCfg, p: { origin: string; destination: string; date: string; pet: string; currency?: string }, now: Date): Promise<FaresResult> {
  const origin = String(p.origin || "").toUpperCase(), destination = String(p.destination || "").toUpperCase();
  const date = String(p.date || ""), currency = (p.currency || "usd").toLowerCase(), pet = ["dog", "cat"].includes(p.pet) ? p.pet : "dog";
  if (!IATA.test(origin) || !IATA.test(destination) || origin === destination) throw new Error("bad_route");
  if (!DATE.test(date) || isNaN(Date.parse(date + "T00:00:00Z"))) throw new Error("bad_date");
  if (!/^[a-z]{3}$/.test(currency)) throw new Error("bad_currency");
  const search_url = affiliateUrl(c, "https://www.aviasales.com" + searchPath(origin, destination, date));
  const base = { configured: faresConfigured(c), test_data: c.token ? null : (c.fixture?.label ?? null), source: FARES_SOURCE,
    origin, destination, date, currency, pet, search_url };
  if (!faresConfigured(c)) return { ...base, fetched_at: now.toISOString(), cached: false, fares: [], hidden_no_pet_data: 0, nearby: [] };

  const key = [c.token ? "live" : "fx", origin, destination, date, currency].join("|");
  const ttl = (c.cacheHours ?? 6) * 3600_000, hit = cache.get(key);
  let raw: any, mm: any, fetched_at: string, cached = false;
  if (hit && now.getTime() - hit.at < ttl) { cached = true; return finalize({ ...hit.v, pet, search_url }, pet, true); }
  if (c.token) {
    raw = await getJson(c, "/aviasales/v3/prices_for_dates", { origin, destination, departure_at: date, one_way: "true",
      direct: "false", sorting: "price", unique: "false", currency, limit: "30", page: "1" });
  } else raw = c.fixture!.prices_for_dates;
  const rows: any[] = Array.isArray(raw?.data) ? raw.data : [];
  // month-matrix: found_at for exact-day rows AND the nearest recorded fares within ±NEAR_DAYS (one call per month touched)
  const exactDay = rows.filter((r) => String(r.departure_at || "").slice(0, 10) === date);
  if (!exactDay.length || exactDay.some((r) => !r.found_at)) {
    const months = [...new Set([addDays(date, -NEAR_DAYS), date, addDays(date, NEAR_DAYS)].map((d) => d.slice(0, 7)))];
    const parts: any[] = [];
    for (const mo of months) {
      try {
        const got = c.token ? await getJson(c, "/v2/prices/month-matrix", { origin, destination, month: mo + "-01", currency, show_to_affiliates: "true", limit: "31" })
                            : (mo === date.slice(0, 7) ? c.fixture!.month_matrix : null);
        if (got) parts.push(got);
      } catch { /* one month failing must not hide the other */ }
      if (!c.token) break;
    }
    mm = { data: parts.flatMap((g) => Array.isArray(g?.data) ? g.data : (Array.isArray(g) ? g : (g?.data && typeof g.data === "object" ? Object.values(g.data).flat() : []))) };
  }
  const mmRows: any[] = Array.isArray(mm?.data) ? mm.data : [];
  const mmDate = (x: any) => String(x?.depart_date || x?.departure_at || "").slice(0, 10);
  const mmPrice = (x: any) => Number(x?.value ?? x?.price);
  fetched_at = now.toISOString();
  const all: Fare[] = [];
  for (const r of rows) {
    const dep = String(r.departure_at || "");
    if (dep.slice(0, 10) !== date) continue;           // exact departure day only
    const price = Number(r.price); if (!isFinite(price) || price <= 0) continue;
    const iata = String(r.airline || "").toUpperCase();
    let found_at: string | null = r.found_at ? String(r.found_at) : null, basis: Fare["found_at_basis"] = found_at ? "api" : "within_48h";
    if (!found_at) {
      const same = mmRows.filter((x) => mmDate(x) === date && x.found_at);
      const m = same.find((x) => mmPrice(x) === price)
        || same.find((x) => String(x.airline || "").toUpperCase() === iata && iata)
        || same.find((x) => isFinite(mmPrice(x)) && Math.abs(mmPrice(x) - price) < 1);
      if (m) { found_at = String(m.found_at); basis = "month_matrix"; }
    }
    const link = String(r.link || searchPath(origin, destination, date));
    all.push({ airline_iata: iata, airline_name: "", flight_number: String(r.flight_number ?? ""), departure_at: dep,
      origin_airport: String(r.origin_airport || origin), destination_airport: String(r.destination_airport || destination),
      transfers: r.transfers ?? null, duration_min: r.duration_to ?? r.duration ?? null, price, currency: String(raw?.currency || currency).toLowerCase(),
      found_at, found_at_basis: basis, expires_at: r.expires_at ? String(r.expires_at) : null, source: FARES_SOURCE,
      live_price_url: affiliateUrl(c, "https://www.aviasales.com" + (link.startsWith("/") ? link : "/" + link)),
      pet: { cabin: false, hold: false, status: "to_confirm_with_airline", cabin_fee: "", hold_note: "", policy_url: "", last_verified: "" } });
  }
  const seenDay = new Set<string>(), nearby: NearFare[] = [];
  mmRows.map((x) => ({ x, d: mmDate(x), p: mmPrice(x) }))
    .filter(({ x, d, p }) => DATE.test(d) && Math.abs(dayDiff(d, date)) <= NEAR_DAYS && isFinite(p) && p > 0 && x.found_at)
    .sort((a, b) => Math.abs(dayDiff(a.d, date)) - Math.abs(dayDiff(b.d, date)) || a.p - b.p)
    .forEach(({ x, d, p }) => {
      if (seenDay.has(d) || nearby.length >= 4) return;
      if (d === date && all.length) return;                 // exact-day rows already shown with airline + flight
      seenDay.add(d);
      nearby.push({ date: d, offset: dayDiff(d, date), price: p, currency: String(mm?.currency || currency).toLowerCase(), found_at: String(x.found_at),
        live_price_url: affiliateUrl(c, "https://www.aviasales.com" + searchPath(origin, destination, d)) });
    });
  const v = { ...base, fetched_at, fares: all, hidden_no_pet_data: 0, nearby };
  cache.set(key, { at: now.getTime(), v });
  if (cache.size > 2000) cache.delete(cache.keys().next().value!);
  return finalize(v, pet, cached);
}

// Keep only airlines that accept this pet (cabin or hold) in PCC's dataset; attach the official fee + source.
function finalize(v: Omit<FaresResult, "cached">, pet: string, cached: boolean): FaresResult {
  let hidden = 0; const fares: Fare[] = [];
  for (const f of v.fares) {
    const a = PET_AIRLINES[f.airline_iata]; const fit = a ? petFit(a, pet) : null;
    if (!a || !fit || (!fit.cabin && !fit.hold)) { hidden++; continue; }
    fares.push({ ...f, airline_name: a.name, pet: { cabin: fit.cabin, hold: fit.hold, status: "to_confirm_with_airline",
      cabin_fee: a.cabin_fee, hold_note: a.hold_note, policy_url: a.policy_url, last_verified: a.last_verified } });
  }
  fares.sort((x, y) => x.price - y.price);
  return { ...v, cached, fares: fares.slice(0, 6), hidden_no_pet_data: hidden };
}

// Simple per-account limiter (function instance memory): protects the shared token budget.
const hits = new Map<string, number[]>();
export function faresAllowed(accountId: string, now: Date, max = 30, windowMs = 10 * 60_000) {
  const t = now.getTime(), arr = (hits.get(accountId) || []).filter((x) => t - x < windowMs);
  if (arr.length >= max) { hits.set(accountId, arr); return false; }
  arr.push(t); hits.set(accountId, arr); return true;
}
export function _clearFaresLimiter() { hits.clear(); }

// ---- Adapter to the petdesk fares integration point (core.ts Cfg.fares, FareRow) ----
// The route comes from the STORED passport (country codes + US state), so the IATA city codes are derived here.
const CITY: Record<string, string> = { US: "NYC", CA: "YTO", MX: "MEX", GB: "LON", DE: "FRA", DO: "SDQ", FR: "PAR", KR: "SEL", JP: "TYO" };
const STATE: Record<string, string> = { CA: "LAX", WA: "SEA", OR: "PDX", IL: "CHI", TX: "DFW", FL: "MIA", GA: "ATL", MA: "BOS", NY: "NYC", NJ: "NYC",
  HI: "HNL", CO: "DEN", NV: "LAS", AZ: "PHX", PA: "PHL", DC: "WAS", VA: "WAS", MD: "WAS", MN: "MSP", MI: "DTT", NC: "CLT", UT: "SLC" };
export function iataFor(route: { from?: string; to?: string; state?: string }) {
  const st = route.state && STATE[route.state];
  const o = (route.from === "US" && st) || CITY[route.from || ""] || "", d = (route.to === "US" && st) || CITY[route.to || ""] || "";
  return { o, d };
}
export function travelpayoutsProvider(c: FlightsCfg, now: () => Date = () => new Date()) {
  return async (route: { from?: string; to?: string; state?: string; date?: string; pet?: string }) => {
    const { o, d } = iataFor(route); if (!o || !d || o === d || !route.date || !DATE.test(route.date)) return [];
    const r = await getFares(c, { origin: o, destination: d, date: route.date, pet: route.pet || "dog" }, now());
    return r.fares.map((f) => ({ airline: `${f.airline_name} (${f.airline_iata})`, flight: f.airline_iata + f.flight_number, date: f.departure_at.slice(0, 10),
      price: f.price, currency: f.currency.toUpperCase(), collected_at: f.found_at || "", age_basis: (f.found_at ? "found_at" : "within_48h") as "found_at" | "within_48h",
      source: (r.test_data ? "TEST DATA · " : "") + FARES_SOURCE, source_url: f.live_price_url, real: true,
      pet: { cabin: f.pet.cabin, hold: f.pet.hold, policy_url: f.pet.policy_url, checked: f.pet.last_verified } }))
      .concat((r.nearby || []).map((n) => ({ airline: "", flight: "", date: n.date, price: n.price, currency: n.currency.toUpperCase(), collected_at: n.found_at,
        age_basis: "found_at" as const, source: (r.test_data ? "TEST DATA · " : "") + FARES_SOURCE, source_url: n.live_price_url, real: true, near: n.offset } as any)));
  };
}
export function travelpayoutsSearchUrl(c: FlightsCfg) {
  return (route: { from?: string; to?: string; state?: string; date?: string }) => {
    const { o, d } = iataFor(route); if (!o || !d || o === d || !route.date || !DATE.test(route.date)) return null;
    return affiliateUrl(c, "https://www.aviasales.com" + searchPath(o, d, route.date));
  };
}
