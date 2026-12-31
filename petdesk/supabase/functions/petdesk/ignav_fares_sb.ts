// Supabase store for public.petdesk_ignav_fares (public planner live fares, 12 h shared cache).
import type { IgnavEntry, IgnavStore } from "./ignav_fares.ts";

const one = async (q: any) => { const { data, error } = await q; if (error) throw error; return data; };

export function sbIgnavStore(sb: any): IgnavStore {
  return {
    async get(key) {
      const r = await one(sb.from("petdesk_ignav_fares").select("*").eq("key", key).maybeSingle());
      if (!r) return null;
      return {
        key: r.key, origin: r.origin, destination: r.destination,
        depart_date: r.depart_date, return_date: r.return_date, cabin_class: r.cabin_class,
        fetched_at: r.fetched_at, observed_at: r.observed_at ?? null, status: r.status,
        fares: Array.isArray(r.fares) ? r.fares : [],
        suspended: Array.isArray(r.suspended) ? r.suspended : [],
        uncovered: Array.isArray(r.uncovered) ? r.uncovered : null,
      };
    },
    async put(e: IgnavEntry) {
      await one(sb.from("petdesk_ignav_fares").upsert({
        key: e.key, origin: e.origin, destination: e.destination,
        depart_date: e.depart_date, return_date: e.return_date, cabin_class: e.cabin_class,
        fetched_at: e.fetched_at, observed_at: e.observed_at, status: e.status, fares: e.fares, suspended: e.suspended, uncovered: e.uncovered ?? null,
      }, { onConflict: "key" }));
    },
  };
}
