// LOCAL ONLY: Store backed by the local Postgres (petdesk_pro_local) with 001 + the Pro migration applied.
// Runs every query as role service_role, like the Edge Function on Supabase, so grants/RLS are exercised.
// Not deployed: on Supabase, index.ts implements the same Store with supabase-js.
import postgres from "npm:postgres@3.4.5";
import type { Account, Seat, Store } from "../../supabase/functions/petdesk/core.ts";

const ACC_COLS = ["license_hash", "license_last4", "plan", "gumroad_product_id", "gumroad_sale_id", "subscription_id", "email", "recurrence",
  "sale_timestamp", "status", "access_until", "agency_name", "seats", "session_nonce", "last_verified_at", "license_enc", "logo_path", "public_id", "alerts_seen_at"];
const iso = (v: any) => v instanceof Date ? v.toISOString() : v;
const accRow = (r: any): Account | null => r ? Object.fromEntries(Object.entries(r).map(([k, v]) => [k, iso(v)])) as Account : null;
const seatRow = (r: any): Seat | null => r ? Object.fromEntries(Object.entries(r).map(([k, v]) => [k, iso(v)])) as Seat : null;
const pRow = (r: any) => ({ ref: r.ref, route: r.route, langs: r.langs, client_ref: r.client_ref, created_at: iso(r.created_at), verify_id: r.verify_id ?? null, verify_status: r.verify_status ?? null, pet_name: r.pet_name ?? null });

export function pgStore(url = Deno.env.get("PETDESK_LOCAL_PG") || "postgres://postgres@localhost:54329/petdesk_pro_local") {
  const sql = postgres(url, { max: 1, onnotice: () => {}, connection: { application_name: "petdesk-pro-local" } });
  let ready: Promise<unknown> | null = null;
  const q = async () => { ready ??= sql`set role service_role`; await ready; return sql; };
  const store: Store & { end(): Promise<void>; sql: typeof sql } = {
    sql,
    async end() { await sql.end(); },
    async getByHash(h) { const s = await q(); return accRow((await s`select * from petdesk_accounts where license_hash=${h}`)[0]); },
    async getById(id) { const s = await q(); return accRow((await s`select * from petdesk_accounts where id=${id}`)[0]); },
    async upsert(a) {
      const s = await q(); const row: any = { ...a, updated_at: new Date().toISOString() };
      if (!row.agency_name) delete row.agency_name; // keep the saved agency name on re-login
      const cols = Object.keys(row).filter((k) => ACC_COLS.includes(k) || k === "updated_at");
      const upd = cols.filter((c) => c !== "license_hash");
      return accRow((await s`insert into petdesk_accounts ${s(row, cols)} on conflict (license_hash) do update set ${s(row, upd)} returning *`)[0])!;
    },
    async update(id, patch) {
      const s = await q(); const row: any = { ...patch, updated_at: new Date().toISOString() };
      const cols = Object.keys(row).filter((k) => ACC_COLS.includes(k) || k === "updated_at");
      await s`update petdesk_accounts set ${s(row, cols)} where id=${id}`;
    },
    async countPassports(id, period) { const s = await q(); return Number((await s`select count(*) n from petdesk_passports where account_id=${id} and period=${period}`)[0].n); },
    async issue(id, route, langs, clientRef, limit) {
      const s = await q();
      try { const r = (await s`select * from petdesk_issue_passport(${id}, ${s.json(route as any)}, ${langs}, ${clientRef}, ${limit})`)[0]; return { ref: r.ref, used: r.used, quota: r.quota }; }
      catch (e) { throw new Error((e as Error).message); }
    },
    async listPassports(id) {
      const s = await q();
      return (await s`select p.ref,p.route,p.langs,p.client_ref,p.created_at,v.verify_id,v.status verify_status,v.pet_name from petdesk_passports p
        left join petdesk_passport_verify v on v.passport_id=p.id where p.account_id=${id} order by p.created_at desc, p.id desc limit 20`).map(pRow);
    },
    async getPassport(id, ref) {
      const s = await q();
      const r = (await s`select p.ref,p.route,p.langs,p.client_ref,p.created_at,v.verify_id,v.status verify_status,v.pet_name from petdesk_passports p
        left join petdesk_passport_verify v on v.passport_id=p.id where p.account_id=${id} and p.ref=${ref}`)[0];
      return r ? pRow(r) : null;
    },
    async getWatch(id) { const s = await q(); return (await s`select slug from petdesk_watch where account_id=${id} order by created_at`).map((r) => r.slug); },
    async setWatch(id, slugs) {
      const s = await q();
      await s.begin(async (t: any) => { await t`delete from petdesk_watch where account_id=${id}`; for (const slug of slugs) await t`insert into petdesk_watch(account_id,slug) values (${id},${slug})`; });
    },
    async addEvent(resource, key, payload) {
      const s = await q();
      try { await s`insert into petdesk_gumroad_events(resource_name,dedupe_key,payload) values (${resource},${key},${s.json(payload as any)})`; return true; }
      catch (e: any) { if (e.code === "23505") return false; throw e; }
    },
    async bySubscription(sid) { const s = await q(); return accRow((await s`select * from petdesk_accounts where subscription_id=${sid}`)[0]); },
    // ---- Pro ----
    async getSeat(id) { const s = await q(); if (!/^[0-9a-f-]{36}$/.test(id)) return null; return seatRow((await s`select * from petdesk_seats where id=${id}`)[0]); },
    async getSeatByHash(h) { const s = await q(); return seatRow((await s`select * from petdesk_seats where key_hash=${h}`)[0]); },
    async listSeats(aid) { const s = await q(); return (await s`select * from petdesk_seats where account_id=${aid} and revoked_at is null order by created_at`).map((r) => seatRow(r)!); },
    async addSeat(aid, label, keyHash, last4) {
      const s = await q();
      try { return seatRow((await s`insert into petdesk_seats(account_id,label,key_hash,key_last4) values (${aid},${label},${keyHash},${last4}) returning *`)[0])!; }
      catch (e) { throw new Error((e as Error).message); }
    },
    async updateSeat(id, patch) {
      const s = await q(); const cols = Object.keys(patch).filter((k) => ["label", "key_hash", "key_last4", "session_nonce", "last_login_at", "revoked_at"].includes(k));
      try { await s`update petdesk_seats set ${s(patch as any, cols)} where id=${id}`; } catch (e) { throw new Error((e as Error).message); }
    },
    async issuePro(id, route, langs, clientRef, v, seatId) {
      const s = await q();
      try {
        const r = (await s`select * from petdesk_issue_passport_pro(${id}, ${s.json(route as any)}, ${langs}, ${clientRef}, ${v.pet_name}, ${v.species}, ${v.corridor}, ${v.agency}, ${v.verify_id}, ${seatId})`)[0];
        return { ref: r.ref, verify_id: r.verify_id, used: r.used };
      } catch (e) { throw new Error((e as Error).message); }
    },
    async updatePassport(aid: string, ref: string, route: any, langs: string[], clientRef: string, v: { pet_name: string; species: string; corridor: string }) {
      const s = await q();
      const p = (await s`select id from petdesk_passports where account_id=${aid} and ref=${ref}`)[0]; if (!p) return null;
      const updated_at = new Date().toISOString();
      await s`update petdesk_passports set route=${s.json({ ...route, _updated_at: updated_at })}, langs=${langs}, client_ref=${clientRef || null} where id=${p.id}`;
      const vr = (await s`update petdesk_passport_verify set pet_name=${v.pet_name}, species=${v.species}, corridor=${v.corridor} where passport_id=${p.id} returning verify_id`)[0];
      return { ref, verify_id: vr?.verify_id ?? null, updated_at };
    },
    async verifyPublic(vid) {
      const s = await q(); const r = (await s`select * from petdesk_verify_public(${vid})`)[0];
      if (!r) return null; return { ...r, date: r.date instanceof Date ? r.date.toISOString().slice(0, 10) : String(r.date) } as any;
    },
    async setVerifyStatus(aid, ref, status) {
      const s = await q();
      const r = await s`update petdesk_passport_verify v set status=${status} from petdesk_passports p where v.passport_id=p.id and p.account_id=${aid} and p.ref=${ref} returning v.verify_id`;
      return r.length > 0;
    },
    async getAlertSubs(id) { const s = await q(); return (await s`select slug from petdesk_alert_subs where account_id=${id} order by created_at, slug`).map((r) => r.slug); },
    async setAlertSubs(id, slugs) {
      const s = await q();
      await s.begin(async (t: any) => { await t`delete from petdesk_alert_subs where account_id=${id}`; if (slugs.length) await t`insert into petdesk_alert_subs ${t(slugs.map((slug) => ({ account_id: id, slug })))}`; });
    },
    async exportPassports(id, from, to) {
      const s = await q();
      return (await s`select * from petdesk_export_passports(${id}, ${from ?? null}::date, ${to ?? null}::date)`).map((r) => ({ ...r, issued_at: iso(r.issued_at) })) as any;
    },
    async badgePublic(pid) { const s = await q(); const r = (await s`select * from petdesk_badge_public(${pid})`)[0]; return r ? { agency: r.agency ?? "", active: r.active, member_since: iso(r.member_since)?.slice?.(0, 10) ?? String(r.member_since) } : null; },
  };
  return store;
}
