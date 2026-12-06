// RulesStore on Supabase (supabase-js, service role). Tables: migration 20261206120100_petdesk_rule_alerts.sql.
import type { RuleChange, RulesStore } from "./rule_alerts.ts";
const one = async (q: any) => { const { data, error } = await q; if (error) throw error; return data; };
const row = (r: any): RuleChange => ({ id: String(r.id), kind: r.kind, slug: r.slug, name: r.name, detected_at: new Date(r.detected_at).toISOString(),
  verified_date: r.verified_date ?? null, changes: r.changes, source_url: r.source_url, page_url: r.page_url });
export function sbRulesStore(sb: any): RulesStore {
  return {
    async getSnapshots() { return await one(sb.from("petdesk_rule_snapshots").select("kind,slug,hash,fields,checked_at")); },
    async saveScan(snaps, changes) { return (await one(sb.rpc("petdesk_rule_save_scan", { p_snaps: snaps, p_changes: changes }))).map(row); },
    async getTracks(aid) { return await one(sb.from("petdesk_rule_tracks").select("kind,slug").eq("account_id", aid).order("kind").order("slug")); },
    async setTracks(aid, tracks) {
      await one(sb.from("petdesk_rule_tracks").delete().eq("account_id", aid));
      if (tracks.length) await one(sb.from("petdesk_rule_tracks").insert(tracks.map((t) => ({ account_id: aid, kind: t.kind, slug: t.slug }))));
    },
    async listChanges(keys, limit) {
      if (!keys.length) return [];
      const or = keys.map((k) => { const [kind, slug] = k.split(":"); return `and(kind.eq.${kind},slug.eq.${slug})`; }).join(",");
      return (await one(sb.from("petdesk_rule_changes").select("*").or(or).order("detected_at", { ascending: false }).order("id", { ascending: false }).limit(limit))).map(row);
    },
    async getEmailPref(aid) { const r = await one(sb.from("petdesk_rule_email").select("email_on,lang").eq("account_id", aid).maybeSingle()); return r ? { on: r.email_on, lang: r.lang } : null; },
    async setEmailPref(aid, on, lang) { await one(sb.from("petdesk_rule_email").upsert({ account_id: aid, email_on: on, lang, updated_at: new Date().toISOString() }, { onConflict: "account_id" })); },
    async emailTargets(keys) { return await one(sb.rpc("petdesk_rule_email_targets", { p_keys: keys })); },
  };
}
