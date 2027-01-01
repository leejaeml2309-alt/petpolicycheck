// Recently seen flight prices (Aviasales / Travelpayouts Data API v3 prices_for_dates), SERVER-SIDE ONLY.
// 16/12/2026 (Marc): replaces the in-house range estimates.flight_rt everywhere.
// - Token: secret TRAVELPAYOUTS_TOKEN, never sent to the browser. Marker/trs: affiliate link only.
// - Route = departure airport -> airports of the destination country (DEST_AIRPORTS). One API call per destination airport,
//   one_way, currency=usd, sorting=price. For each airline: its cheapest seen price, flight date, number of stops,
//   collection date (the API "search_date" carried in the result link; else the time we fetched it).
// - Prices are "seen recently, to confirm" (cached data), never "live". No price -> no number (never 0, never a range).
// - Cache: a SeenStore (Supabase table petdesk_seen_fares in production, memory in tests), fresh for 24 h,
//   refreshed every day by pg_cron (action fares-refresh) and on demand (cache miss, rate-limited).
import { affiliateUrl, type FlightsCfg } from "./flights.ts";

export const SEEN_SOURCE = "Aviasales";
export const SEEN_TTL_H = 24;

// Destination airports per country (IATA from the PCC country maps / destination files; main airports first, capped).
export const DEST_AIRPORTS: Record<string, string[]> = {
  US: ["JFK", "EWR", "LAX", "ORD", "MIA", "SFO", "ATL", "IAD", "BOS", "SEA", "DFW", "IAH"],
  CA: ["YYZ", "YVR", "YUL", "YYC"], FR: ["CDG", "ORY", "NCE", "LYS"], DE: ["FRA", "MUC", "BER", "DUS"],
  IT: ["FCO", "MXP", "VCE", "NAP"], ES: ["MAD", "BCN", "AGP", "PMI"], GB: ["LHR", "LGW", "MAN", "EDI"],
  JP: ["NRT", "HND", "KIX"], KR: ["ICN", "GMP", "PUS"], MX: ["MEX", "CUN", "GDL"], AU: ["SYD", "MEL", "BNE"],
  PH: ["MNL", "CEB"], TH: ["BKK", "HKT"], IN: ["DEL", "BOM", "BLR"], DO: ["PUJ", "SDQ"], HI: ["HNL", "OGG", "KOA"],
};
// PCC airline slugs -> IATA (Virgin Atlantic pet service suspended: never matched)
export const SLUG_IATA: Record<string, string> = {
  "aegean": "A3", "aeromexico": "AM", "air-canada": "AC", "air-europa": "UX", "air-france": "AF", "air-premia": "YP", "air-transat": "TS",
  "alaska": "AS", "american": "AA", "ana": "NH", "asiana": "OZ", "austrian": "OS", "avelo": "XP", "breeze": "MX", "british-airways": "BA",
  "brussels-airlines": "SN", "condor": "DE", "delta": "DL", "eurowings": "EW", "finnair": "AY", "frontier": "F9", "hawaiian": "HA",
  "iberia": "IB", "ita-airways": "AZ", "jal": "JL", "jeju-air": "7C", "jetblue": "B6", "klm": "KL", "korean-air": "KE", "lot": "LO",
  "lufthansa": "LH", "peach": "MM", "porter": "PD", "sas": "SK", "southwest": "WN", "spirit": "NK", "sun-country": "SY", "swiss": "LX",
  "tap-air-portugal": "TP", "tap": "TP", "tway": "TW", "united": "UA", "viva-aerobus": "VB", "volaris": "Y4", "westjet": "WS", "zipair": "ZG",
  "copa": "CM", "latam": "LA", "qatar": "QR", "turkish": "TK",
  // 01/01/2027: airlines with a PCC page missing from the fare mapping (tools/check_airline_sync.py). Virgin Atlantic stays unmapped: pet transport suspended.
  "aer-lingus": "EI", "air-india": "AI", "air-new-zealand": "NZ", "emirates": "EK", "eva-air": "BR", "philippine-airlines": "PR", "qantas": "QF", "qatar-airways": "QR", "singapore-airlines": "SQ", "thai-airways": "TG", "pegasus-airlines": "PC", "etihad-airways": "EY", "vueling": "VY", "cathay-pacific": "CX", "virgin-australia": "VA", "gol": "G3", "avianca": "AV", "china-airlines": "CI", "transavia": "HV", "starlux": "JX", "icelandair": "FI", "el-al": "LY", "vietnam-airlines": "VN", "air-china": "CA", "royal-air-maroc": "AT", "ethiopian-airlines": "ET", "south-african-airways": "SA", "egyptair": "MS", "kenya-airways": "KQ", "hong-kong-airlines": "HX", "wingo": "P5", "jetsmart": "JA", "ryanair": "FR", "easyjet": "U2", "norwegian": "DY", "wizz-air": "W6", "airbaltic": "BT", "saudia": "SV", "oman-air": "WY", "royal-jordanian": "RJ", "azul": "AD", "garuda-indonesia": "GA", "malaysia-airlines": "MH", "scoot": "TR", "fiji-airways": "FJ", "air-tahiti-nui": "TN", "indigo": "6E", "cebu-pacific": "5J", "bangkok-airways": "PG", "croatia-airlines": "OU", "air-serbia": "JU",
};
export const IATA_SLUG: Record<string, string> = Object.fromEntries(Object.entries(SLUG_IATA).filter(([s]) => s !== "tap").map(([s, i]) => [i, s]));

export type SeenFare = { airline_iata: string; airline_slug: string; price: number; currency: string; departure_at: string;
  transfers: number | null; origin_airport: string; destination_airport: string; collected_at: string; collected_basis: "search_date" | "fetched"; url: string };
export type SeenEntry = { key: string; origin: string; country: string; month: string; fetched_at: string; status: "ok" | "error"; fares: SeenFare[]; accessed_at?: string };
export interface SeenStore { get(key: string): Promise<SeenEntry | null>; put(e: SeenEntry): Promise<void>; stale(olderThanIso: string, limit: number): Promise<SeenEntry[]>; }

export function memorySeenStore(): SeenStore & { m: Map<string, SeenEntry> } {
  const m = new Map<string, SeenEntry>();
  return { m, async get(k) { return m.get(k) ?? null; }, async put(e) { m.set(e.key, e); },
    async stale(iso, limit) { return [...m.values()].filter((e) => e.fetched_at < iso).slice(0, limit); } };
}

const IATA = /^[A-Z]{3}$/, MONTH = /^\d{4}-\d{2}$/;
export function seenKey(origin: string, country: string, month: string) { return [origin, country, month || "any"].join("|"); }
export function validRoute(origin: string, country: string) { return IATA.test(origin) && !!DEST_AIRPORTS[country]; }

// "search_date=15122026" in the result link -> 2026-12-15 (the day the price was seen by Aviasales)
export function searchDateOf(link: string): string | null {
  const m = /[?&]search_date=(\d{2})(\d{2})(\d{4})/.exec(link || ""); if (!m) return null;
  const iso = m[3] + "-" + m[2] + "-" + m[1]; return isNaN(Date.parse(iso + "T00:00:00Z")) ? null : iso;
}

async function apiRows(c: FlightsCfg, origin: string, dest: string, month: string): Promise<any[]> {
  const u = new URL((c.apiBase || "https://api.travelpayouts.com") + "/aviasales/v3/prices_for_dates");
  const q: Record<string, string> = { origin, destination: dest, one_way: "true", direct: "false", currency: "usd", sorting: "price", unique: "false", limit: "100", page: "1" };
  if (month) q.departure_at = month;
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  const r = await (c.fetch || fetch)(u.toString(), { headers: { "X-Access-Token": c.token || "", "Accept-Encoding": "gzip, deflate" } });
  if (r.status === 429) throw new Error("rate_limited");
  if (!r.ok) throw new Error("upstream_" + r.status);
  const j = await r.json(); return Array.isArray(j?.data) ? j.data : [];
}

// Fetch every destination airport of the country, keep the cheapest price per airline.
export async function fetchSeen(c: FlightsCfg, origin: string, country: string, month: string, now: Date): Promise<SeenEntry> {
  const key = seenKey(origin, country, month), best = new Map<string, SeenFare>();
  let ok = 0, err = 0;
  for (const dest of DEST_AIRPORTS[country] || []) {
    if (dest === origin) continue;
    let rows: any[] = [];
    try { rows = await apiRows(c, origin, dest, month); ok++; } catch { err++; continue; }
    for (const r of rows) {
      const price = Number(r?.price), iata = String(r?.airline || "").toUpperCase();
      if (!isFinite(price) || price <= 0 || !/^[A-Z0-9]{2}$/.test(iata) || !r.departure_at) continue;
      const link = String(r.link || ""), sd = searchDateOf(link);
      const f: SeenFare = { airline_iata: iata, airline_slug: IATA_SLUG[iata] || "", price, currency: "USD", departure_at: String(r.departure_at),
        transfers: Number.isInteger(r.transfers) ? r.transfers : null, origin_airport: String(r.origin_airport || origin), destination_airport: String(r.destination_airport || dest),
        collected_at: sd || now.toISOString().slice(0, 10), collected_basis: sd ? "search_date" : "fetched",
        url: affiliateUrl(c, "https://www.aviasales.com" + (link.startsWith("/") ? link : "/search/" + origin + String(r.departure_at).slice(8, 10) + String(r.departure_at).slice(5, 7) + dest + "1")) };
      const prev = best.get(iata); if (!prev || f.price < prev.price) best.set(iata, f);
    }
  }
  const fares = [...best.values()].sort((a, b) => a.price - b.price);
  return { key, origin, country, month: month || "any", fetched_at: now.toISOString(), status: ok || !err ? "ok" : "error", fares };
}

// Limits: per caller (IP or account) and per instance for upstream fetches (protects the shared token budget).
const callerHits = new Map<string, number[]>(); let upstream: number[] = [];
export function seenAllowed(caller: string, now: Date, max = 40, windowMs = 10 * 60_000) {
  const t = now.getTime(), arr = (callerHits.get(caller) || []).filter((x) => t - x < windowMs);
  if (arr.length >= max) { callerHits.set(caller, arr); return false; }
  arr.push(t); callerHits.set(caller, arr); if (callerHits.size > 5000) callerHits.delete(callerHits.keys().next().value!); return true;
}
function upstreamAllowed(now: Date, max = 120, windowMs = 10 * 60_000) {
  const t = now.getTime(); upstream = upstream.filter((x) => t - x < windowMs); if (upstream.length >= max) return false; upstream.push(t); return true;
}
export function _resetSeenLimits() { callerHits.clear(); upstream = []; }

// Cached read; on a miss (or stale entry) fetch on demand when allowed. Never throws to the caller.
export async function getSeen(c: FlightsCfg | null, store: SeenStore, origin: string, country: string, month: string, now: Date,
  o: { fetch?: boolean } = {}): Promise<SeenEntry | null> {
  const key = seenKey(origin, country, month);
  let e: SeenEntry | null = null; try { e = await store.get(key); } catch { e = null; }
  const fresh = e && now.getTime() - Date.parse(e.fetched_at) < SEEN_TTL_H * 3600_000;
  if (fresh || !c || !c.token || o.fetch === false || !upstreamAllowed(now)) return e;
  try { const n = await fetchSeen(c, origin, country, month, now); if (n.status === "ok" || !e) { await store.put({ ...n, accessed_at: now.toISOString() }); return n; } }
  catch { /* keep the previous entry */ }
  return e;
}

// Daily refresh (pg_cron -> action fares-refresh): re-fetch entries older than 20 h, oldest first.
export async function refreshSeen(c: FlightsCfg, store: SeenStore, now: Date, limit = 150) {
  const old = await store.stale(new Date(now.getTime() - 20 * 3600_000).toISOString(), limit);
  let done = 0, failed = 0;
  for (const e of old) {
    try { const n = await fetchSeen(c, e.origin, e.country, e.month === "any" ? "" : e.month, now); if (n.status === "ok") { await store.put({ ...n, accessed_at: e.accessed_at }); done++; } else failed++; }
    catch { failed++; }
  }
  return { checked: old.length, refreshed: done, failed };
}

// Filter to the airlines LISTED for the route (slugs from the planner / Desk list); Virgin never.
export function listedFares(e: SeenEntry | null, slugs: string[]): SeenFare[] {
  if (!e || !Array.isArray(e.fares)) return [];
  const want = new Set(slugs.map((s) => SLUG_IATA[s]).filter(Boolean));
  return e.fares.filter((f) => want.has(f.airline_iata) && f.airline_iata !== "VS" && f.price > 0);
}
export function monthOf(date?: string) { const m = String(date || "").slice(0, 7); return MONTH.test(m) ? m : ""; }


// 19/12/2026 p9 (Marc, ask-7fy6qg): internal airport -> IATA city code map for multi-airport hubs.
// Used only as a server-side fallback for cached Aviasales fares; the visible airport lists are unchanged.
export const AIRPORT_CITY: Record<string, string> = {
  JFK: "NYC", EWR: "NYC", LGA: "NYC", ICN: "SEL", GMP: "SEL", CDG: "PAR", ORY: "PAR", HND: "TYO", NRT: "TYO",
  LHR: "LON", LGW: "LON", STN: "LON", LTN: "LON", ORD: "CHI", MDW: "CHI", IAD: "WAS", DCA: "WAS", BWI: "WAS",
  PEK: "BJS", PKX: "BJS", PVG: "SHA", SHA: "SHA", MXP: "MIL", LIN: "MIL", BGY: "MIL", FCO: "ROM", CIA: "ROM",
  GRU: "SAO", CGH: "SAO", VCP: "SAO", EZE: "BUE", AEP: "BUE", YYZ: "YTO", YTZ: "YTO", YUL: "YMQ", ARN: "STO", BMA: "STO",
  SVO: "MOW", DME: "MOW", VKO: "MOW", BKK: "BKK", DMK: "BKK", IAH: "HOU", HOU: "HOU", KIX: "OSA", ITM: "OSA", TPE: "TPE", TSA: "TPE",
};
export function cityOf(iata: string): string { return AIRPORT_CITY[iata] || iata; }

// ---- P1 (19/12/2026): Public Aviasales round-trip airport-pair fares ----
// Queries exact departure+return dates first; if missing for an airline, falls back to the closest real cached
// round-trip fare (same month, then any upcoming) with its real dates displayed + Aviasales affiliate link pre-filled
// on the user's EXACT dates.
export function searchPathRoundTrip(o: string, d: string, depDate: string, retDate: string): string {
  const okDep = /^\d{4}-\d{2}-\d{2}$/.test(depDate || "");
  const okRet = /^\d{4}-\d{2}-\d{2}$/.test(retDate || "");
  if (okDep && okRet) return `/search/${o}${depDate.slice(8, 10)}${depDate.slice(5, 7)}${d}${retDate.slice(8, 10)}${retDate.slice(5, 7)}1`;
  if (okDep) return `/search/${o}${depDate.slice(8, 10)}${depDate.slice(5, 7)}${d}1`;
  return `/search/${o}${d}1`;
}

export function publicAffiliateSearchUrl(c: FlightsCfg | null, origin: string, dest: string, depDate: string, retDate: string): string {
  const raw = "https://www.aviasales.com" + searchPathRoundTrip(origin, dest, depDate, retDate);
  return c ? affiliateUrl(c, raw) : raw;
}

export type PublicRtFare = SeenFare & { return_at: string; exact_dates: boolean };

async function apiRtRows(c: FlightsCfg, origin: string, dest: string, dep: string, ret: string): Promise<any[]> {
  const u = new URL((c.apiBase || "https://api.travelpayouts.com") + "/aviasales/v3/prices_for_dates");
  const q: Record<string, string> = {
    origin, destination: dest, currency: "usd", one_way: "false", sorting: "price", limit: "300", unique: "false",
  };
  if (dep) q.departure_at = dep;
  if (ret) q.return_at = ret;
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  const r = await (c.fetch || fetch)(u.toString(), { headers: { "X-Access-Token": c.token || "", "Accept-Encoding": "gzip, deflate" } });
  if (r.status === 429) throw new Error("rate_limited");
  if (!r.ok) throw new Error("upstream_" + r.status);
  const j = await r.json();
  return Array.isArray(j?.data) ? j.data : [];
}

function daysBetween(a: string, b: string): number {
  const ta = Date.parse(a + "T12:00:00Z"), tb = Date.parse(b + "T12:00:00Z");
  if (!isFinite(ta) || !isFinite(tb)) return 9999;
  return Math.abs(Math.round((ta - tb) / 86400_000));
}

// 01/01/2027 (Marc GO 08:21): keep the Travelpayouts link of the exact round-trip ticket so the planner can open that
// ticket on Aviasales ("Réserver chez [compagnie]"). Relative link -> https://www.aviasales.com + our affiliate marker,
// exactly like the one-way seen fares. Only a detailed ticket link (with t=...) whose ticket starts with the fare's own
// airline is kept; otherwise no link (the planner falls back to the general Aviasales search).
export function ticketAirlineOf(link: string): string | null {
  const m = /[?&]t=([A-Z0-9]{2})/.exec(link || ""); return m ? m[1] : null;
}
export function exactTicketLink(c: FlightsCfg | null, link: string, airline: string): string | null {
  if (!link || !link.startsWith("/") || !/[?&]t=/.test(link)) return null;
  const ta = ticketAirlineOf(link);
  if (!ta || ta !== airline) return null;
  const raw = "https://www.aviasales.com" + link;
  return c ? affiliateUrl(c, raw) : raw;
}

// Cached entries written before this change carry no ticket link. Add the link of the SAME cached ticket
// (same airline, price, dates, airports, stops) without changing any stored fare, price or order.
async function withCachedTicketLinks(
  c: FlightsCfg | null, fares: PublicRtFare[], origin: string, dest: string, depDate: string, retDate: string,
  store: { put(e: any): Promise<void> } | null, entry: any,
): Promise<PublicRtFare[]> {
  if (!fares.length || !depDate || !c || !c.token) return fares;
  if (!fares.some((f: any) => f.exact_dates === true && !f.link)) return fares;
  let rows: any[] = [];
  try { rows = await apiRtRows(c, origin, dest, depDate, retDate); } catch { return fares; }
  const out = fares.map((f: any) => {
    if (f.exact_dates !== true || f.link) return f;
    const cands = rows.filter((r) => String(r?.airline || "").toUpperCase() === f.airline_iata
      && isFinite(Number(r?.price)) && Number(r?.price) > 0
      && String(r?.departure_at || "").slice(0, 10) === String(f.departure_at || "").slice(0, 10)
      && String(r?.return_at || "").slice(0, 10) === String(f.return_at || "").slice(0, 10)
      && String(r?.origin_airport || origin) === f.origin_airport
      && String(r?.destination_airport || dest) === f.destination_airport
      && (Number.isInteger(r?.transfers) ? r.transfers : null) === (f.transfers ?? null));
    // Prefer a row whose ticket belongs to the fare's airline; otherwise "" (no exact link -> general search).
    // The cached price may have moved since the entry was stored: take the same-itinerary row closest in price.
    cands.sort((a, b) => Math.abs(Math.round(Number(a.price)) - f.price) - Math.abs(Math.round(Number(b.price)) - f.price));
    let link = "";
    for (const r of cands) { const tl = exactTicketLink(c, String(r.link || ""), f.airline_iata); if (tl) { link = tl; break; } }
    return { ...f, link };
  });
  if (store && entry) { try { await store.put({ ...entry, fares: out }); } catch {} }
  return out;
}

export async function getPublicRoundTripFares(
  c: FlightsCfg | null,
  store: { get(key: string): Promise<any>; put(e: any): Promise<void> } | null,
  origin: string,
  dest: string,
  depDate: string,
  retDate: string,
  now: Date
): Promise<{ fetched_at: string; fares: PublicRtFare[]; search_url: string; cached: boolean }> {
  const search_url = publicAffiliateSearchUrl(c, origin, dest, depDate, retDate);
  const dKey = depDate || "any", rKey = retDate || "any";
  const key = `${origin}|${dest}|${dKey}|${rKey}`;
  let e: any = null;
  if (store) { try { e = await store.get(key); } catch { e = null; } }
  const fresh = e && e.status !== "error" && (now.getTime() - Date.parse(e.fetched_at) < 12 * 3600_000);
  if (fresh) {
    const fares = await withCachedTicketLinks(c, e.fares || [], origin, dest, depDate, retDate, store, e);
    return { fetched_at: e.fetched_at, fares, search_url, cached: true };
  }
  if (!c || !c.token || !upstreamAllowed(now)) {
    return { fetched_at: e?.fetched_at || now.toISOString(), fares: e?.fares || [], search_url, cached: !!e };
  }

  const best = new Map<string, PublicRtFare & { _dist: number }>();
  const ingest = (rows: any[], exactPreferred: boolean) => {
    for (const r of rows) {
      const price = Number(r?.price), iata = String(r?.airline || "").toUpperCase();
      if (!isFinite(price) || price <= 0 || !/^[A-Z0-9]{2}$/.test(iata) || iata === "VS" || !r.departure_at) continue;
      const dStr = String(r.departure_at).slice(0, 10);
      const rStr = String(r.return_at || "").slice(0, 10);
      const isExact = exactPreferred && !!depDate && dStr === depDate && (!retDate || rStr === retDate);
      const dist = depDate ? daysBetween(dStr, depDate) + (retDate && rStr ? daysBetween(rStr, retDate) : 0) : 0;
      const link = String(r.link || ""), sd = searchDateOf(link);
      const fare: PublicRtFare & { _dist: number } = {
        airline_iata: iata,
        airline_slug: IATA_SLUG[iata] || "",
        price: Math.round(price),
        currency: "USD",
        departure_at: dStr,
        return_at: rStr,
        exact_dates: isExact,
        transfers: Number.isInteger(r.transfers) ? r.transfers : null,
        origin_airport: String(r.origin_airport || origin),
        destination_airport: String(r.destination_airport || dest),
        collected_at: sd || now.toISOString().slice(0, 10),
        collected_basis: sd ? "search_date" : "fetched",
        url: search_url,
        _dist: dist,
      };
      const tl = isExact ? exactTicketLink(c, link, iata) : null;
      if (tl) (fare as any).link = tl;
      const prev = best.get(iata);
      // Exact dates always win over closest cached; otherwise closest date wins, then lowest price
      if (!prev) { best.set(iata, fare); continue; }
      if (fare.exact_dates && !prev.exact_dates) { best.set(iata, fare); continue; }
      if (!fare.exact_dates && prev.exact_dates) continue;
      if (fare.exact_dates && prev.exact_dates) {
        if (fare.price < prev.price) best.set(iata, fare);
      } else {
        if (fare._dist < prev._dist || (fare._dist === prev._dist && fare.price < prev.price)) best.set(iata, fare);
      }
    }
  };

  try {
    // 1. Exact dates first
    if (depDate) {
      try { ingest(await apiRtRows(c, origin, dest, depDate, retDate), true); } catch {}
    }
    // 2. Closest cached in the same month (to fill airlines without exact-date hits)
    if (depDate && best.size < 6) {
      try { ingest(await apiRtRows(c, origin, dest, depDate.slice(0, 7), retDate ? retDate.slice(0, 7) : ""), false); } catch {}
    }
    // 3. Fallback: any upcoming round-trip cached fare on this exact airport pair
    if (best.size < 3) {
      try { ingest(await apiRtRows(c, origin, dest, "", ""), false); } catch {}
    }
    const fares: PublicRtFare[] = [...best.values()]
      .sort((a, b) => (a.exact_dates === b.exact_dates ? a.price - b.price : a.exact_dates ? -1 : 1))
      .map(({ _dist, ...rest }) => rest);
    const entry = {
      key, origin, destination: dest, depart_date: dKey, return_date: rKey,
      fetched_at: now.toISOString(), status: fares.length ? "ok" : "empty", fares,
    };
    if (store) { try { await store.put(entry); } catch {} }
    return { fetched_at: entry.fetched_at, fares, search_url, cached: false };
  } catch {
    return { fetched_at: e?.fetched_at || now.toISOString(), fares: e?.fares || [], search_url, cached: !!e };
  }
}
