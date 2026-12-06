// LOCAL ONLY: RulesStore on a local Postgres (001 + Pro migration + rule-alerts migration), queries as service_role.
import postgres from "npm:postgres@3.4.5";
import type { RuleChange, RulesStore } from "../../supabase/functions/petdesk/rule_alerts.ts";
const row = (r: any): RuleChange => ({ id: String(r.id), kind: r.kind, slug: r.slug, name: r.name, detected_at: new Date(r.detected_at).toISOString(),
  verified_date: r.verified_date ? new Date(r.verified_date).toISOString().slice(0, 10) : null, changes: r.changes, source_url: r.source_url, page_url: r.page_url });
export function pgRulesStore(url = Deno.env.get("PETDESK_ALERTS_PG") || "postgres://postgres@localhost:54329/petdesk_alerts_local") {
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  let ready: Promise<unknown> | null = null;
  const q = async () => { ready ??= sql`set role service_role`; await ready; return sql; };
  const s: RulesStore & { end(): Promise<void>; sql: typeof sql } = {
    sql, async end() { await sql.end(); },
    async getSnapshots() { const x = await q(); return (await x`select kind,slug,hash,fields,checked_at from petdesk_rule_snapshots`).map((r: any) => ({ ...r, checked_at: new Date(r.checked_at).toISOString() })); },
    async saveScan(snaps, changes) { const x = await q(); return (await x`select * from petdesk_rule_save_scan(${x.json(snaps as any)}, ${x.json(changes as any)})`).map(row); },
    async getTracks(aid) { const x = await q(); return [...await x`select kind,slug from petdesk_rule_tracks where account_id=${aid} order by kind,slug`] as any; },
    async setTracks(aid, tracks) { const x = await q(); await x.begin(async (t: any) => { await t`delete from petdesk_rule_tracks where account_id=${aid}`;
      if (tracks.length) await t`insert into petdesk_rule_tracks ${t(tracks.map((r) => ({ account_id: aid, kind: r.kind, slug: r.slug })), "account_id", "kind", "slug")}`; }); },
    async listChanges(keys, limit) { const x = await q(); return (await x`select * from petdesk_rule_changes where (kind || ':' || slug) = any(${keys}) order by detected_at desc, id desc limit ${limit}`).map(row); },
    async getEmailPref(aid) { const x = await q(); const r = (await x`select email_on,lang from petdesk_rule_email where account_id=${aid}`)[0]; return r ? { on: r.email_on, lang: r.lang } : null; },
    async setEmailPref(aid, on, lang) { const x = await q(); await x`insert into petdesk_rule_email (account_id,email_on,lang) values (${aid},${on},${lang}) on conflict (account_id) do update set email_on=excluded.email_on, lang=excluded.lang, updated_at=now()`; },
    async emailTargets(keys) { const x = await q(); return [...await x`select * from petdesk_rule_email_targets(${keys})`].map((r: any) => ({ account_id: r.account_id, email: r.email, lang: r.lang, keys: r.keys })); },
  };
  return s;
}
