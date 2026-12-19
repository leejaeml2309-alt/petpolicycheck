// Pet Desk Pro: real-time round-trip flight prices via SerpApi Google Flights, SERVER-SIDE ONLY.
// 19/12/2026 (P1): 18h server-side cache in public.petdesk_serpapi_fares to protect the 250 searches/month free plan.
// travel_class: 1 = Economy, 3 = Business, 4 = First.
import { IATA_SLUG, SLUG_IATA } from "./seen_fares.ts";

export const SERP_SOURCE = "Google Flights (SerpApi)";
export const SERP_TTL_H = 18;

export type SerpFare = {
  airline_iata: string;
  airline_slug: string;
  airline_name: string;
  price: number;
  currency: string;
  departure_at: string;
  return_at: string;
  exact_dates: boolean;
  transfers: number | null;
  origin_airport: string;
  destination_airport: string;
  collected_at: string;
  url: string;
};

export type SerpEntry = {
  key: string;
  origin: string;
  destination: string;
  depart_date: string;
  return_date: string;
  travel_class: number;
  fetched_at: string;
  status: "ok" | "error" | "empty";
  search_url: string;
  fares: SerpFare[];
};

export interface SerpStore {
  get(key: string): Promise<SerpEntry | null>;
  put(e: SerpEntry): Promise<void>;
}

const NAME_TO_IATA: Record<string, string> = {
  "aegean": "A3", "aegean airlines": "A3", "aeromexico": "AM", "air canada": "AC", "air europa": "UX",
  "air france": "AF", "air premia": "YP", "air transat": "TS", "alaska": "AS", "alaska airlines": "AS",
  "american": "AA", "american airlines": "AA", "ana": "NH", "all nippon airways": "NH", "asiana": "OZ",
  "asiana airlines": "OZ", "austrian": "OS", "austrian airlines": "OS", "avelo": "XP", "avelo airlines": "XP",
  "breeze": "MX", "breeze airways": "MX", "british airways": "BA", "brussels airlines": "SN",
  "condor": "DE", "copa": "CM", "copa airlines": "CM", "delta": "DL", "delta air lines": "DL",
  "eurowings": "EW", "finnair": "AY", "frontier": "F9", "frontier airlines": "F9", "hawaiian": "HA",
  "hawaiian airlines": "HA", "iberia": "IB", "ita airways": "AZ", "jal": "JL", "japan airlines": "JL",
  "jeju air": "7C", "jetblue": "B6", "klm": "KL", "korean air": "KE", "latam": "LA", "latam airlines": "LA",
  "lot": "LO", "lot polish airlines": "LO", "lufthansa": "LH", "peach": "MM", "peach aviation": "MM",
  "porter": "PD", "porter airlines": "PD", "qatar": "QR", "qatar airways": "QR", "sas": "SK",
  "scandinavian airlines": "SK", "southwest": "WN", "southwest airlines": "WN", "spirit": "NK",
  "spirit airlines": "NK", "sun country": "SY", "sun country airlines": "SY", "swiss": "LX",
  "swiss international air lines": "LX", "tap air portugal": "TP", "tap portugal": "TP",
  "turkish airlines": "TK", "t'way air": "TW", "tway air": "TW", "united": "UA", "united airlines": "UA",
  "viva aerobus": "VB", "vivaaerobus": "VB", "volaris": "Y4", "westjet": "WS", "zipair": "ZG",
  "zipair tokyo": "ZG",
};

export function classToSerp(cls: string): 1 | 3 | 4 {
  if (cls === "business") return 3;
  if (cls === "first") return 4;
  return 1;
}

export function googleFlightsUrl(origin: string, dest: string, departDate: string, returnDate: string, cls: string): string {
  const c = cls === "business" ? " business class" : cls === "first" ? " first class" : "";
  const q = `Flights from ${origin} to ${dest} on ${departDate} returning ${returnDate}${c}`;
  return "https://www.google.com/travel/flights?q=" + encodeURIComponent(q);
}

function resolveIata(leg: any): string {
  const fn = String(leg?.flight_number || "").trim().toUpperCase();
  const m = fn.match(/^([A-Z0-9]{2})\s+\d+/);
  if (m && IATA_SLUG[m[1]]) return m[1];
  const nm = String(leg?.airline || "").trim().toLowerCase();
  if (NAME_TO_IATA[nm]) return NAME_TO_IATA[nm];
  for (const [k, v] of Object.entries(NAME_TO_IATA)) {
    if (nm.includes(k)) return v;
  }
  return m ? m[1] : "";
}

export function serpKey(origin: string, dest: string, departDate: string, returnDate: string, travelClass: number): string {
  return `${origin}|${dest}|${departDate}|${returnDate}|${travelClass}`;
}

export async function getSerpApiFares(
  apiKey: string | null,
  store: SerpStore,
  origin: string,
  dest: string,
  departDate: string,
  returnDate: string,
  cls: string,
  now: Date
): Promise<{ entry: SerpEntry | null; cached: boolean; unconfigured?: boolean }> {
  const tc = classToSerp(cls);
  const key = serpKey(origin, dest, departDate, returnDate, tc);
  const fallbackUrl = googleFlightsUrl(origin, dest, departDate, returnDate, cls);
  let e: SerpEntry | null = null;
  try { e = await store.get(key); } catch { e = null; }
  const fresh = e && e.status !== "error" && (now.getTime() - Date.parse(e.fetched_at) < SERP_TTL_H * 3600_000);
  if (fresh) return { entry: e, cached: true };
  if (!apiKey) return { entry: e, cached: !!e, unconfigured: !e };

  const u = new URL("https://serpapi.com/search.json");
  u.searchParams.set("engine", "google_flights");
  u.searchParams.set("departure_id", origin);
  u.searchParams.set("arrival_id", dest);
  u.searchParams.set("outbound_date", departDate);
  u.searchParams.set("return_date", returnDate);
  u.searchParams.set("type", "1"); // 1 = Round trip
  u.searchParams.set("travel_class", String(tc));
  u.searchParams.set("currency", "USD");
  u.searchParams.set("hl", "en");
  u.searchParams.set("api_key", apiKey);

  try {
    const r = await fetch(u.toString());
    if (!r.ok) throw new Error("serpapi_" + r.status);
    const data = await r.json();
    const searchUrl = String(data?.search_metadata?.google_flights_url || fallbackUrl);
    const groups = [...(Array.isArray(data?.best_flights) ? data.best_flights : []), ...(Array.isArray(data?.other_flights) ? data.other_flights : [])];
    const byIata = new Map<string, SerpFare>();
    for (const g of groups) {
      const price = Number(g?.price);
      if (!isFinite(price) || price <= 0) continue;
      const legs = Array.isArray(g?.flights) ? g.flights : [];
      if (!legs.length) continue;
      const iata = resolveIata(legs[0]);
      if (!iata || iata === "VS") continue; // Virgin Atlantic excluded
      const slug = IATA_SLUG[iata] || "";
      const transfers = Math.max(0, legs.length - 1);
      const prev = byIata.get(iata);
      if (!prev || price < prev.price || (price === prev.price && transfers < (prev.transfers ?? 99))) {
        byIata.set(iata, {
          airline_iata: iata,
          airline_slug: slug,
          airline_name: String(legs[0]?.airline || iata),
          price: Math.round(price),
          currency: "USD",
          departure_at: departDate,
          return_at: returnDate,
          exact_dates: true,
          transfers,
          origin_airport: String(legs[0]?.departure_airport?.id || origin),
          destination_airport: String(legs[legs.length - 1]?.arrival_airport?.id || dest),
          collected_at: now.toISOString(),
          url: searchUrl,
        });
      }
    }
    const fares = [...byIata.values()].sort((a, b) => a.price - b.price);
    const entry: SerpEntry = {
      key, origin, destination: dest, depart_date: departDate, return_date: returnDate,
      travel_class: tc, fetched_at: now.toISOString(), status: fares.length ? "ok" : "empty",
      search_url: searchUrl, fares,
    };
    try { await store.put(entry); } catch { /* cache write best-effort */ }
    return { entry, cached: false };
  } catch {
    const errEntry: SerpEntry = {
      key, origin, destination: dest, depart_date: departDate, return_date: returnDate,
      travel_class: tc, fetched_at: now.toISOString(), status: "error",
      search_url: fallbackUrl, fares: [],
    };
    return { entry: e || errEntry, cached: !!e };
  }
}

export function serpPerAirline(entry: SerpEntry | null, slugs: string[]): Record<string, SerpFare> {
  const out: Record<string, SerpFare> = {};
  if (!entry || !Array.isArray(entry.fares)) return out;
  const list = entry.fares;
  if (slugs.length) {
    for (const s of slugs) {
      const iata = SLUG_IATA[s];
      if (!iata || iata === "VS") continue;
      const m = list.find((f) => f.airline_iata === iata);
      if (m) out[s] = m;
    }
  } else {
    for (const f of list) {
      if (f.airline_slug && f.airline_iata !== "VS") out[f.airline_slug] = f;
    }
  }
  return out;
}
