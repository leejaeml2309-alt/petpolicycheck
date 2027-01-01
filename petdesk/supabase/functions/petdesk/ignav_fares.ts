// 01/01/2027 (Marc, 06:36): live round-trip fares for the PUBLIC planner via Ignav (https://ignav.com/docs).
// PREPARED, NOT DEPLOYED. Dormant until the Edge Function secret IGNAV_API_KEY exists: without it the action answers
// status "unconfigured" and the planner keeps the current Aviasales cached display.
// - One POST https://ignav.com/api/fares/round-trip per route / dates / class (outbound + inbound, price, times, segments).
// - Key sent only in the X-Api-Key header, server side. Never returned to the browser.
// - 12 h shared cache (table public.petdesk_ignav_fares, migration 20270101000000). The check time (fetched_at) is returned
//   so the planner can show "relevé à HH:MM".
// - Only airlines with a PCC airline page are returned publicly (IATA_SLUG). Other airlines are stored privately in uncovered
//   for the weekly "airlines to cover" report. Virgin Atlantic (VS) is kept but flagged pet_suspended.
// - Per airline: the cheapest itinerary; on equal price, the one with fewer stops.
import { IATA_SLUG } from "./seen_fares.ts";

export const IGNAV_TTL_H = 12;
export const IGNAV_URL = "https://ignav.com/api/fares/round-trip";
export const IGNAV_SOURCE = "Ignav";

export type IgnavLeg = {
  stops: number;
  nonstop: boolean;
  from: string;
  to: string;
  depart_local: string;
  arrive_local: string;
  duration_minutes: number | null;
  via: string[];
  flights: string[];
  carriers: string[];
};

export type IgnavFare = {
  airline_iata: string;
  airline_slug: string;
  airline_name: string;
  price: number;
  currency: string;
  price_status: string;
  cabin_class: string;
  outbound: IgnavLeg;
  inbound: IgnavLeg | null;
  nonstop: boolean;
  stops_max: number;
  pet_suspended: boolean;
  ignav_id: string;
};

export type IgnavUncovered = {
  airline_iata: string;
  airline_name: string;
  outbound: IgnavLeg;
  inbound: IgnavLeg | null;
  itinerary_count: number;
  // 01/01/2027 (Marc, 08:26) Pet Desk Pro shows every airline: price kept too (additive, the weekly report ignores it).
  price?: number;
  currency?: string;
  nonstop?: boolean;
  stops_max?: number;
};

export type IgnavEntry = {
  key: string;
  origin: string;
  destination: string;
  depart_date: string;
  return_date: string;
  cabin_class: string;
  fetched_at: string;
  observed_at: string | null;
  status: "ok" | "error" | "empty";
  fares: IgnavFare[];
  suspended: IgnavFare[];
  uncovered?: IgnavUncovered[] | null;
};

export interface IgnavStore {
  get(key: string): Promise<IgnavEntry | null>;
  put(e: IgnavEntry): Promise<void>;
}

export function memoryIgnavStore(): IgnavStore & { m: Map<string, IgnavEntry> } {
  const m = new Map<string, IgnavEntry>();
  return { m, async get(k) { return m.get(k) ?? null; }, async put(e) { m.set(e.key, e); } };
}

export function ignavKey(origin: string, dest: string, dep: string, ret: string, cls: string, adults: number): string {
  return `${origin}|${dest}|${dep}|${ret}|${cls}|${adults}`;
}

const up = (x: unknown) => String(x ?? "").toUpperCase();

export function ignavLeg(leg: any): IgnavLeg | null {
  const segs = Array.isArray(leg?.segments) ? leg.segments : [];
  if (!segs.length) return null;
  const first = segs[0], last = segs[segs.length - 1];
  const via = segs.slice(0, -1).map((s: any) => up(s?.arrival_airport)).filter(Boolean);
  return {
    stops: segs.length - 1,
    nonstop: segs.length === 1,
    from: up(first?.departure_airport),
    to: up(last?.arrival_airport),
    depart_local: String(first?.departure_time_local || ""),
    arrive_local: String(last?.arrival_time_local || ""),
    duration_minutes: Number.isFinite(Number(leg?.duration_minutes)) ? Number(leg.duration_minutes) : null,
    via,
    flights: segs.map((s: any) => `${up(s?.marketing_carrier_code)}${String(s?.flight_number ?? "")}`),
    carriers: segs.map((s: any) => up(s?.marketing_carrier_code)),
  };
}

// Marketing carrier of the itinerary = carrier of the first outbound segment, only if every segment (both directions)
// is marketed by the same airline. Mixed-carrier itineraries are not attributed to one airline.
export function ignavCarrier(it: any): string | null {
  if (it?.has_mixed_carriers) return null;
  const segs = [...(it?.outbound?.segments || []), ...(it?.inbound?.segments || [])];
  const codes = new Set(segs.map((s: any) => up(s?.marketing_carrier_code)).filter(Boolean));
  if (codes.size !== 1) return null;
  return [...codes][0];
}

export function ignavNormalize(data: any): { fares: IgnavFare[]; suspended: IgnavFare[] } {
  const byIata = new Map<string, IgnavFare>();
  const susp = new Map<string, IgnavFare>();
  for (const it of Array.isArray(data?.itineraries) ? data.itineraries : []) {
    const price = Number(it?.price?.amount);
    if (!isFinite(price) || price <= 0) continue;
    const out = ignavLeg(it?.outbound);
    if (!out) continue;
    const inb = it?.inbound ? ignavLeg(it.inbound) : null;
    const iata = ignavCarrier(it);
    if (!iata) continue;
    const slug = iata === "VS" ? "virgin-atlantic" : (IATA_SLUG[iata] || "");
    if (!slug) continue; // no PCC airline page -> not shown
    const f: IgnavFare = {
      airline_iata: iata, airline_slug: slug,
      airline_name: String(it?.outbound?.segments?.[0]?.marketing_carrier_name || iata),
      price: Math.round(price * 100) / 100, currency: up(it?.price?.currency || "USD"),
      price_status: String(it?.price?.status || ""), cabin_class: String(it?.cabin_class || ""),
      outbound: out, inbound: inb,
      nonstop: out.nonstop && (!inb || inb.nonstop),
      stops_max: Math.max(out.stops, inb ? inb.stops : 0),
      pet_suspended: iata === "VS",
      ignav_id: String(it?.ignav_id || ""),
    };
    const target = f.pet_suspended ? susp : byIata;
    const prev = target.get(iata);
    if (!prev || f.price < prev.price || (f.price === prev.price && f.stops_max < prev.stops_max)) target.set(iata, f);
  }
  const sort = (a: IgnavFare, b: IgnavFare) => a.price - b.price || a.stops_max - b.stops_max;
  return { fares: [...byIata.values()].sort(sort), suspended: [...susp.values()].sort(sort) };
}

// Server-side only: airlines without a PCC page, one record per airline. Never returned by live-fare.
export function ignavUncovered(data: any): IgnavUncovered[] {
  const byIata = new Map<string, IgnavUncovered>();
  const prices = new Map<string, number>();
  for (const it of Array.isArray(data?.itineraries) ? data.itineraries : []) {
    const price = Number(it?.price?.amount);
    if (!isFinite(price) || price <= 0) continue;
    const out = ignavLeg(it?.outbound);
    if (!out) continue;
    const iata = ignavCarrier(it);
    if (!iata || iata === "VS" || IATA_SLUG[iata]) continue;
    const prev = byIata.get(iata);
    const count = (prev?.itinerary_count || 0) + 1;
    if (!prev || price < (prices.get(iata) ?? Infinity)) {
      byIata.set(iata, {
        airline_iata: iata,
        airline_name: String(it?.outbound?.segments?.[0]?.marketing_carrier_name || iata),
        outbound: out,
        inbound: it?.inbound ? ignavLeg(it.inbound) : null,
        itinerary_count: count,
        price: Math.round(price * 100) / 100, currency: up(it?.price?.currency || "USD"),
      });
      prices.set(iata, price);
    } else {
      prev.itinerary_count = count;
    }
    const rec = byIata.get(iata)!;
    rec.stops_max = Math.max(rec.outbound.stops, rec.inbound ? rec.inbound.stops : 0);
    rec.nonstop = rec.stops_max === 0;
  }
  return [...byIata.values()].sort((a, b) => a.airline_iata.localeCompare(b.airline_iata));
}

export async function getIgnavFares(
  apiKey: string | null,
  store: IgnavStore | null,
  origin: string,
  dest: string,
  dep: string,
  ret: string,
  cls: string,
  adults: number,
  now: Date,
  fetcher: typeof fetch = fetch,
): Promise<{ entry: IgnavEntry | null; cached: boolean; unconfigured?: boolean; upstream_status?: number }> {
  const key = ignavKey(origin, dest, dep, ret, cls, adults);
  let e: IgnavEntry | null = null;
  try { e = store ? await store.get(key) : null; } catch { e = null; }
  const age = e ? now.getTime() - Date.parse(e.fetched_at) : Infinity;
  if (e && e.status !== "error" && age < IGNAV_TTL_H * 3600_000) return { entry: e, cached: true };
  if (!apiKey) return { entry: e, cached: !!e, unconfigured: !e };

  let upstream_status = 0;
  try {
    const r = await fetcher(IGNAV_URL, {
      method: "POST",
      headers: { "X-Api-Key": apiKey, "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ origin, destination: dest, departure_date: dep, return_date: ret, cabin_class: cls, adults, market: "US", max_results: 100 }),
    });
    upstream_status = r.status;
    if (!r.ok) throw new Error("ignav_" + r.status);
    const data = await r.json();
    const { fares, suspended } = ignavNormalize(data);
    const entry: IgnavEntry = {
      key, origin, destination: dest, depart_date: dep, return_date: ret, cabin_class: cls,
      fetched_at: now.toISOString(), observed_at: data?.observed_at ? String(data.observed_at) : null,
      status: fares.length || suspended.length ? "ok" : "empty", fares, suspended, uncovered: ignavUncovered(data),
    };
    try { if (store) await store.put(entry); } catch { /* cache write best-effort */ }
    return { entry, cached: false, upstream_status };
  } catch {
    // Upstream error (401 bad key, 402 trial exhausted, 429 rate limit...): serve the stale cache if any, never a made-up price.
    return { entry: e, cached: !!e, upstream_status };
  }
}
