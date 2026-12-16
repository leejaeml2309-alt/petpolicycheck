// SeenStore on Supabase (supabase-js, service role). Table: migration 20261216180000_petdesk_seen_fares.sql.
import type { SeenEntry, SeenStore } from "./seen_fares.ts";
const one = async (q: any) => { const { data, error } = await q; if (error) throw error; return data; };
const row = (r: any): SeenEntry => ({ key: r.key, origin: r.origin, country: r.country, month: r.month, fetched_at: new Date(r.fetched_at).toISOString(),
  status: r.status, fares: Array.isArray(r.fares) ? r.fares : [], accessed_at: r.accessed_at ? new Date(r.accessed_at).toISOString() : undefined });
export function sbSeenStore(sb: any): SeenStore {
  return {
    async get(key) { const r = await one(sb.from("petdesk_seen_fares").select("*").eq("key", key).maybeSingle()); return r ? row(r) : null; },
    async put(e) { await one(sb.from("petdesk_seen_fares").upsert({ key: e.key, origin: e.origin, country: e.country, month: e.month, fetched_at: e.fetched_at,
      status: e.status, fares: e.fares, accessed_at: e.accessed_at ?? e.fetched_at }, { onConflict: "key" })); },
    // only routes looked up in the last 14 days are refreshed by the daily cron
    async stale(iso, limit) { return (await one(sb.from("petdesk_seen_fares").select("*").lt("fetched_at", iso)
      .gte("accessed_at", new Date(Date.now() - 14 * 86400_000).toISOString()).order("fetched_at", { ascending: true }).limit(limit))).map(row); },
  };
}
