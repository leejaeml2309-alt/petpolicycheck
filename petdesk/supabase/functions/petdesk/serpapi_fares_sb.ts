// Supabase stores for public.petdesk_serpapi_fares (Pro 18h cache) and public.petdesk_public_rt_fares (Public 12h cache).
import type { SerpEntry, SerpStore } from "./serpapi_fares.ts";

export interface PublicRtEntry {
  key: string;
  origin: string;
  destination: string;
  depart_date: string;
  return_date: string;
  fetched_at: string;
  status: "ok" | "error" | "empty";
  fares: any[];
}

export interface PublicRtStore {
  get(key: string): Promise<PublicRtEntry | null>;
  put(e: PublicRtEntry): Promise<void>;
}

const one = async (q: any) => { const { data, error } = await q; if (error) throw error; return data; };

export function sbSerpStore(sb: any): SerpStore {
  return {
    async get(key) {
      const r = await one(sb.from("petdesk_serpapi_fares").select("*").eq("key", key).maybeSingle());
      if (!r) return null;
      return {
        key: r.key, origin: r.origin, destination: r.destination,
        depart_date: r.depart_date, return_date: r.return_date, travel_class: r.travel_class,
        fetched_at: r.fetched_at, status: r.status, search_url: r.search_url || "",
        fares: Array.isArray(r.fares) ? r.fares : [],
      };
    },
    async put(e: SerpEntry) {
      await one(sb.from("petdesk_serpapi_fares").upsert({
        key: e.key, origin: e.origin, destination: e.destination,
        depart_date: e.depart_date, return_date: e.return_date, travel_class: e.travel_class,
        fetched_at: e.fetched_at, status: e.status, search_url: e.search_url, fares: e.fares,
      }, { onConflict: "key" }));
    },
  };
}

export function sbPublicRtStore(sb: any): PublicRtStore {
  return {
    async get(key) {
      const r = await one(sb.from("petdesk_public_rt_fares").select("*").eq("key", key).maybeSingle());
      if (!r) return null;
      return {
        key: r.key, origin: r.origin, destination: r.destination,
        depart_date: r.depart_date, return_date: r.return_date,
        fetched_at: r.fetched_at, status: r.status,
        fares: Array.isArray(r.fares) ? r.fares : [],
      };
    },
    async put(e: PublicRtEntry) {
      await one(sb.from("petdesk_public_rt_fares").upsert({
        key: e.key, origin: e.origin, destination: e.destination,
        depart_date: e.depart_date, return_date: e.return_date,
        fetched_at: e.fetched_at, status: e.status, fares: e.fares,
      }, { onConflict: "key" }));
    },
  };
}
