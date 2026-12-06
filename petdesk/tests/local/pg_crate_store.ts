// LOCAL ONLY: CrateStore on the local Postgres (migration 20261206120000_petdesk_crates.sql), queried as service_role.
import postgres from "npm:postgres@3.4.5";
import type { CrateStore } from "../../supabase/functions/petdesk/crate.ts";
const iso = (v: any) => v instanceof Date ? v.toISOString() : v;
export function pgCrateStore(url = Deno.env.get("PETDESK_LOCAL_PG") || "postgres://postgres@localhost:54329/petdesk_pro_local") {
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  let ready: Promise<unknown> | null = null;
  const q = async () => { ready ??= sql`set role service_role`; await ready; return sql; };
  const pid = async (aid: string, ref: string) => { const db = await q(); const r = await db`select id from petdesk_passports where account_id=${aid} and ref=${ref}`; return r[0]?.id ?? null; };
  const row = (r: any, ref: string) => ({ id: r.id, ref, created_at: iso(r.created_at), pet_name: r.pet_name, input: r.input, result: r.result });
  const s: CrateStore & { end(): Promise<void> } = {
    async end() { await sql.end(); },
    async save(aid, ref, rec, seatId) {
      const p = await pid(aid, ref); if (p === null) return null; const db = await q();
      const r = (await db`insert into petdesk_crates (account_id, passport_id, seat_id, pet_name, input, result)
        values (${aid}, ${p}, ${seatId}, ${rec.pet_name}, ${db.json(rec.input as any)}, ${db.json(rec.result as any)}) returning id, created_at, pet_name, input, result`)[0];
      return row(r, ref);
    },
    async list(aid, ref) {
      const p = await pid(aid, ref); if (p === null) return []; const db = await q();
      return (await db`select id, created_at, pet_name, input, result from petdesk_crates where account_id=${aid} and passport_id=${p} order by created_at desc limit 20`).map((r: any) => row(r, ref));
    },
  };
  return s;
}
