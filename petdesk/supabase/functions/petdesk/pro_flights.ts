// 01/01/2027 (Marc, 08:26): Pet Desk Pro flight search on Ignav, all airlines, no limit on the number of results.
// PROPOSED, NOT DEPLOYED. Used by the "pro-fares" action (core.ts). SerpApi stays only as a fallback.
// - Ignav entry = the same 12 h cache as the public planner (public.petdesk_ignav_fares). No extra Ignav call when the
//   planner already filled the cache for the same route / dates / class.
// - Rows: every airline of the entry: fares (PCC page) + suspended (Virgin Atlantic) + uncovered (no PCC page, kept with
//   their price since this change; older cache entries stored uncovered airlines without price -> skipped, never invented).
// - Order: nonstop first, then flights with stops; each group by ticket price ascending.
// - Booking: Aviasales only, with our affiliate marker. Exact-ticket link from the cached Aviasales round-trip fares
//   (public.petdesk_public_rt_fares) when the SAME ticket exists (same airline, exact dates, same airports, same stops),
//   otherwise the general Aviasales search of the route and dates. Cache reads only: never an upstream Aviasales call.
// - Direct flights to/from neighbouring airports of the same metro area: existing Ignav and Aviasales caches only.
import { getIgnavFares, ignavKey, IGNAV_TTL_H, IGNAV_SOURCE, type IgnavEntry, type IgnavFare, type IgnavLeg, type IgnavStore } from "./ignav_fares.ts";
import { cityOf, publicAffiliateSearchUrl, IATA_SLUG } from "./seen_fares.ts";
import { affiliateUrl, type FlightsCfg } from "./flights.ts";
import { PET_AIRLINES } from "./pet_airlines.ts";
import type { PublicRtStore } from "./serpapi_fares_sb.ts";

export type ProFlight = {
  airline_iata: string;
  airline_slug: string;
  airline_name: string;
  pcc_page: boolean;
  price: number;
  currency: string;
  nonstop: boolean;
  stops_max: number;
  outbound: IgnavLeg | null;
  inbound: IgnavLeg | null;
  departure_at: string;
  return_at: string;
  pet_suspended: boolean;
  nearby?: boolean;
  booking_url: string;
  booking_exact: boolean;
  source: string;
};

export function sortProFlights<T extends { nonstop: boolean; price: number; stops_max?: number; airline_name?: string }>(rows: T[]): T[] {
  return rows.slice().sort((a, b) => (a.nonstop === b.nonstop ? 0 : a.nonstop ? -1 : 1)
    || a.price - b.price || (a.stops_max ?? 0) - (b.stops_max ?? 0)
    || String(a.airline_name || "").localeCompare(String(b.airline_name || "")));
}

function legOf(u: any): IgnavLeg | null {
  if (!u || typeof u !== "object") return null;
  return {
    stops: Number(u.stops) || 0, nonstop: u.nonstop === true || !(Number(u.stops) > 0),
    from: String(u.from || ""), to: String(u.to || ""),
    depart_local: String(u.depart_local || ""), arrive_local: String(u.arrive_local || ""),
    duration_minutes: u.duration_minutes ?? null,
    via: Array.isArray(u.via) ? u.via.map(String) : [],
    flights: Array.isArray(u.flights) ? u.flights.map(String) : [],
    carriers: Array.isArray(u.carriers) ? u.carriers.map(String) : [],
  };
}

export function ignavProRows(e: IgnavEntry | null): ProFlight[] {
  if (!e) return [];
  const out: ProFlight[] = [];
  const seen = new Set<string>();
  const add = (f: any, pcc: boolean) => {
    const price = Number(f?.price);
    const iata = String(f?.airline_iata || "").toUpperCase();
    if (!iata || !isFinite(price) || price <= 0 || seen.has(iata)) return;
    const o = legOf(f.outbound), i = legOf(f.inbound);
    if (!o) return;
    seen.add(iata);
    const stops = Math.max(o.stops, i ? i.stops : 0);
    out.push({
      airline_iata: iata,
      airline_slug: pcc ? String(f.airline_slug || IATA_SLUG[iata] || "") : "",
      airline_name: String(f.airline_name || iata),
      pcc_page: pcc,
      price, currency: String(f.currency || "USD"),
      nonstop: stops === 0, stops_max: stops,
      outbound: o, inbound: i,
      departure_at: o.depart_local.slice(0, 10), return_at: i ? i.depart_local.slice(0, 10) : "",
      pet_suspended: f.pet_suspended === true || iata === "VS",
      booking_url: "", booking_exact: false, source: IGNAV_SOURCE,
    });
  };
  for (const f of e.fares || []) add(f as IgnavFare, true);
  for (const f of e.suspended || []) add(f as IgnavFare, true);
  for (const u of e.uncovered || []) add(u, false); // needs price + legs (stored from this change on)
  return sortProFlights(out);
}

// Detailed Aviasales ticket link (with t=...) of the fare's own airline -> affiliate link. "" otherwise.
export function exactTicket(c: FlightsCfg | null, link: string, airline: string): string {
  if (!link) return "";
  try {
    let target = "";
    if (link.startsWith("/") && !link.startsWith("//")) target = "https://www.aviasales.com" + link;
    else {
      const u = new URL(link);
      if (u.protocol === "https:" && u.hostname === "tp.media" && u.pathname === "/r") target = u.searchParams.get("u") || "";
      else target = link;
    }
    const t = new URL(target);
    if (t.protocol !== "https:" || (t.hostname !== "www.aviasales.com" && t.hostname !== "aviasales.com")) return "";
    const m = /[?&]t=([A-Z0-9]{2})/.exec(t.search);
    if (!m || m[1] !== airline) return "";
    const raw = "https://www.aviasales.com" + t.pathname + t.search;
    return c ? affiliateUrl(c, raw) : raw;
  } catch { return ""; }
}

export async function cachedAviasalesRows(
  store: PublicRtStore | null, origin: string, dest: string, dep: string, ret: string,
): Promise<any[]> {
  if (!store) return [];
  const pairs: [string, string][] = [[origin, dest]];
  const co = cityOf(origin), cd = cityOf(dest);
  for (const p of [[origin, cd], [co, dest], [co, cd]] as [string, string][]) {
    if (!pairs.some((q) => q[0] === p[0] && q[1] === p[1])) pairs.push(p);
  }
  const rows: any[] = [];
  for (const [o, d] of pairs) {
    try { const e = await store.get(`${o}|${d}|${dep}|${ret}`); if (e && Array.isArray(e.fares)) rows.push(...e.fares); } catch { /* cache read only */ }
  }
  return rows;
}

export function attachBooking(
  c: FlightsCfg | null, rows: ProFlight[], avia: any[], general: string, dep: string, ret: string,
): ProFlight[] {
  for (const f of rows) {
    let exact = "";
    const o = f.outbound;
    if (o) {
      const cands = avia.filter((r) => String(r?.airline_iata || "").toUpperCase() === f.airline_iata
        && r?.exact_dates === true
        && String(r?.departure_at || "").slice(0, 10) === dep
        && (!ret || String(r?.return_at || "").slice(0, 10) === ret)
        && String(r?.origin_airport || "") === o.from
        && String(r?.destination_airport || "") === o.to
        && (Number.isInteger(r?.transfers) ? r.transfers : null) === o.stops
        && r?.link);
      // Same itinerary; the cached Aviasales price may have moved since: closest price first.
      cands.sort((a, b) => Math.abs(Number(a.price) - f.price) - Math.abs(Number(b.price) - f.price));
      for (const r of cands) { exact = exactTicket(c, String(r.link || ""), f.airline_iata); if (exact) break; }
    }
    f.booking_url = exact || general;
    f.booking_exact = !!exact;
  }
  return rows;
}

export async function getProIgnavFlights(
  apiKey: string | null, store: IgnavStore | null, rtStore: PublicRtStore | null, c: FlightsCfg | null,
  origin: string, dest: string, dep: string, ret: string, cls: string, now: Date,
): Promise<{ rows: ProFlight[]; entry: IgnavEntry | null; cached: boolean; unconfigured: boolean }> {
  const r = await getIgnavFares(apiKey, store, origin, dest, dep, ret, cls, 1, now);
  const rows = ignavProRows(r.entry);
  const general = publicAffiliateSearchUrl(c, origin, dest, dep, ret);
  if (rows.length) attachBooking(c, rows, await cachedAviasalesRows(rtStore, origin, dest, dep, ret), general, dep, ret);
  const all = await addNearbyDirectFlights(store, rtStore, c, rows, origin, dest, dep, ret, cls, now);
  return { rows: all, entry: r.entry, cached: r.cached, unconfigured: !!r.unconfigured };
}

// SerpApi fallback rows (Google Flights): dates and stops only, SerpApi stores no times.
export function serpProRows(entry: any, general: string): ProFlight[] {
  const out: ProFlight[] = [];
  const seen = new Set<string>();
  for (const f of Array.isArray(entry?.fares) ? entry.fares : []) {
    const iata = String(f?.airline_iata || "").toUpperCase();
    const price = Number(f?.price);
    if (!iata || !isFinite(price) || price <= 0 || seen.has(iata)) continue;
    seen.add(iata);
    const stops = Number.isInteger(f.transfers) ? f.transfers : 0;
    out.push({
      airline_iata: iata, airline_slug: String(f.airline_slug || IATA_SLUG[iata] || ""),
      airline_name: String(f.airline_name || iata), pcc_page: !!(f.airline_slug || IATA_SLUG[iata]),
      price, currency: String(f.currency || "USD"), nonstop: stops === 0, stops_max: stops,
      outbound: { stops, nonstop: stops === 0, from: String(f.origin_airport || ""), to: String(f.destination_airport || ""), depart_local: String(f.departure_at || ""), arrive_local: "", duration_minutes: null, via: [], flights: [], carriers: [] },
      inbound: f.return_at ? { stops, nonstop: stops === 0, from: String(f.destination_airport || ""), to: String(f.origin_airport || ""), depart_local: String(f.return_at || ""), arrive_local: "", duration_minutes: null, via: [], flights: [], carriers: [] } : null,
      departure_at: String(f.departure_at || "").slice(0, 10), return_at: String(f.return_at || "").slice(0, 10),
      pet_suspended: iata === "VS", booking_url: "", booking_exact: false, source: "Google Flights (SerpApi)",
    });
  }
  return sortProFlights(out);
}

// Direct flights from / to neighbouring airports of the same metro area (same groups as the public planner).
// Cache reads only: no Ignav and no Aviasales upstream call.
const PRO_METROS = [["ICN","GMP"],["HND","NRT"],["LHR","LGW","STN","LTN","LCY"],["CDG","ORY","BVA"],["FCO","CIA"],["MXP","LIN","BGY"],["VCE","TSF"],["FRA","HHN"],["MNL","CRK"],["TFS","TFN"],["JFK","EWR","LGA"],["ORD","MDW"],["IAH","HOU"],["IAD","DCA"]];
function metroOf(a: string): string[] { return PRO_METROS.find((g) => g.includes(a)) || [a]; }
function near(a: string, b: string): boolean { return !!a && !!b && metroOf(b).includes(a); }

// Aviasales ticket: airline (2) + for each direction [departure, arrival] (10 digits each, local time encoded as UTC),
// duration (6 digits), airport sequence (3 letters each). Returns null when the format or the cached data disagree.
export function aviasalesTicketLegs(link: string, airline: string): IgnavLeg[] | null {
  try {
    let target = link;
    if (link.startsWith("/") && !link.startsWith("//")) target = "https://www.aviasales.com" + link;
    let u = new URL(target);
    if (u.hostname === "tp.media") { target = u.searchParams.get("u") || ""; u = new URL(target); }
    if (u.protocol !== "https:" || (u.hostname !== "www.aviasales.com" && u.hostname !== "aviasales.com")) return null;
    const t = (u.searchParams.get("t") || "").split("_")[0];
    if (!t.startsWith(airline)) return null;
    const m = /^(\d{10})(\d{10})(\d{6})((?:[A-Z]{3}){2,}?)(\d{10})(\d{10})(\d{6})((?:[A-Z]{3}){2,})$/.exec(t.slice(2));
    if (!m) return null;
    const local = (s: string) => new Date(Number(s) * 1000).toISOString().slice(0, 19);
    return [[m[1], m[2], m[3], m[4]], [m[5], m[6], m[7], m[8]]].map(([d, a, dur, route]) => {
      const ap = route.match(/[A-Z]{3}/g) || [];
      const stops = ap.length - 2;
      return { stops, nonstop: stops === 0, from: String(ap[0]), to: String(ap[ap.length - 1]), depart_local: local(d), arrive_local: local(a),
        duration_minutes: Number(dur), via: ap.slice(1, -1), flights: [], carriers: [airline] };
    });
  } catch { return null; }
}

export async function addNearbyDirectFlights(
  store: IgnavStore | null, rtStore: PublicRtStore | null, c: FlightsCfg | null, rows: ProFlight[],
  origin: string, dest: string, dep: string, ret: string, cls: string, now: Date,
): Promise<ProFlight[]> {
  if (!rows.length) return rows;
  try {
    const origins = metroOf(origin), dests = metroOf(dest);
    if (origins.length < 2 && dests.length < 2) return rows;
    const pairs: [string, string][] = [];
    for (const o of origins) for (const d of dests) pairs.push([o, d]);
    const co = origin === "BVA" ? "PAR" : cityOf(origin), cd = dest === "BVA" ? "PAR" : cityOf(dest);
    const avPairs = pairs.slice();
    for (const p of [[origin, cd], [co, dest], [co, cd]] as [string, string][]) {
      if (!avPairs.some((q) => q[0] === p[0] && q[1] === p[1])) avPairs.push(p);
    }
    const candidates: ProFlight[] = [];
    const valid = (f: ProFlight) => {
      const o = f.outbound, i = f.inbound;
      if (!o || !f.nonstop || !near(o.from, origin) || !near(o.to, dest)) return false;
      if (o.from === origin && o.to === dest) return false;
      if (o.depart_local.slice(0, 10) !== dep) return false;
      if (i && (i.depart_local.slice(0, 10) !== ret || i.stops !== 0 || !near(i.from, dest) || !near(i.to, origin))) return false;
      if (rows[0].currency && f.currency !== rows[0].currency) return false;
      return true;
    };
    const igEntries = await Promise.all(pairs.filter(([o, d]) => o !== origin || d !== dest).map(async ([o, d]) => {
      try { return store ? await store.get(ignavKey(o, d, dep, ret, cls, 1)) : null; } catch { return null; }
    }));
    for (const e of igEntries) {
      if (!e || e.status === "error") continue;
      const age = now.getTime() - Date.parse(e.fetched_at);
      if (!(age < IGNAV_TTL_H * 3600_000)) continue;
      for (const f of ignavProRows(e)) if (f.inbound && valid(f)) candidates.push(f);
    }
    const av: any[] = [];
    if (cls === "economy" && rtStore) {
      const entries = await Promise.all(avPairs.map(async ([o, d]) => {
        try { return await rtStore.get(o + "|" + d + "|" + dep + "|" + ret); } catch { return null; }
      }));
      for (const e of entries) if (e && Array.isArray(e.fares)) av.push(...e.fares);
      for (const r of av) {
        const iata = String(r?.airline_iata || "").toUpperCase(), price = Number(r?.price);
        if (!iata || !(price > 0) || r.exact_dates !== true || r.transfers !== 0) continue;
        if (String(r.departure_at || "").slice(0, 10) !== dep || String(r.return_at || "").slice(0, 10) !== ret) continue;
        const from = String(r.origin_airport || "").toUpperCase(), to = String(r.destination_airport || "").toUpperCase();
        const link = String(r.link || "");
        const ticket = link ? aviasalesTicketLegs(link, iata) : null;
        if (link) {
          // A detailed ticket is required to confirm that the RETURN is nonstop too.
          if (!ticket || ticket[0].from !== from || ticket[0].to !== to || ticket.some((l) => l.stops !== 0)) continue;
        } else continue;
        const slug = iata === "VS" ? "virgin-atlantic" : String(IATA_SLUG[iata] || "");
        const f: ProFlight = {
          airline_iata: iata, airline_slug: slug,
          airline_name: String(r.airline_name || PET_AIRLINES[iata]?.name || iata),
          pcc_page: !!slug, price, currency: String(r.currency || "USD").toUpperCase(),
          nonstop: true, stops_max: 0, outbound: ticket![0], inbound: ticket![1],
          departure_at: dep, return_at: ret, pet_suspended: iata === "VS",
          booking_url: "", booking_exact: false, source: "Aviasales",
        };
        if (valid(f)) {
          const exact = exactTicket(c, link, iata);
          f.booking_url = exact || publicAffiliateSearchUrl(c, from, to, dep, ret);
          f.booking_exact = !!exact;
          candidates.push(f);
        }
      }
    }
    const hasDirect = new Set(rows.filter((f) => f.nonstop).map((f) => f.airline_iata));
    candidates.sort((a, b) => a.price - b.price || (a.source === "Aviasales" ? 1 : 0) - (b.source === "Aviasales" ? 1 : 0));
    const added: ProFlight[] = [];
    for (const f of candidates) {
      if (hasDirect.has(f.airline_iata)) continue;
      hasDirect.add(f.airline_iata);
      f.nearby = true;
      if (f.source !== "Aviasales") attachBooking(c, [f], av, publicAffiliateSearchUrl(c, f.outbound!.from, f.outbound!.to, dep, ret), dep, ret);
      added.push(f);
    }
    return added.length ? sortProFlights(rows.concat(added)) : rows;
  } catch { return rows; }
}
