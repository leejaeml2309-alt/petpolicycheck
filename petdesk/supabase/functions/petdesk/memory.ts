// In-memory Store used by the local preview server and tests
// (mirrors 001_petdesk_starter.sql + migrations/20261126000000_petdesk_pro.sql).
import type { Account, Route, Seat, Store } from "./core.ts";
export function memoryStore(): Store & { _dump(): any } {
  const acc = new Map<string, Account>(); const pass: any[] = []; const watch = new Map<string, string[]>(); const ev = new Set<string>();
  const seats = new Map<string, Seat>(); const verify = new Map<string, any>(); const subs = new Map<string, string[]>();
  const byHash = (h: string) => [...acc.values()].find((a) => a.license_hash === h) ?? null;
  const active = (aid: string, except?: string) => [...seats.values()].filter((s) => s.account_id === aid && !s.revoked_at && s.id !== except);
  const seatLimit = (aid: string, except?: string) => { const max = acc.get(aid)?.seats ?? 1; if (1 + active(aid, except).length + 1 > max) throw new Error("seat_limit"); };
  const strip = ({ account_id, period, id, issued_by, ...r }: any) => { const v = [...verify.values()].find((x) => x.passport_id === id);
    return { ...r, verify_id: v?.verify_id ?? null, verify_status: v?.status ?? null, pet_name: v?.pet_name ?? null }; };
  let seq = 0;
  return {
    async getByHash(h) { return byHash(h); },
    async getById(id) { return acc.get(id) ?? null; },
    async upsert(a) {
      const cur = byHash(a.license_hash);
      const row = { ...(cur ?? { id: crypto.randomUUID(), seats: 1, agency_name: "" }), ...a } as Account;
      if (cur && cur.agency_name && !a.agency_name) row.agency_name = cur.agency_name;
      if (row.plan === "pro" && row.status === "trial") throw new Error("petdesk_accounts_pro_no_trial");
      acc.set(row.id, row); return row;
    },
    async update(id, patch) { const a = acc.get(id); if (a) acc.set(id, { ...a, ...patch }); },
    async countPassports(id, period) { return pass.filter((p) => p.account_id === id && p.period === period).length; },
    async issue(id, route: Route, langs, clientRef, limit) {
      const period = new Date().toISOString().slice(0, 7);
      const used = pass.filter((p) => p.account_id === id && p.period === period).length;
      if (used >= limit) throw new Error("quota_reached");
      const ref = `PD-${period.replace("-", "")}-${id.replace(/-/g, "").slice(0, 4).toUpperCase()}-${String(used + 1).padStart(2, "0")}`;
      pass.push({ id: ++seq, account_id: id, period, ref, route, langs, client_ref: clientRef || null, created_at: new Date().toISOString() });
      return { ref, used: used + 1, quota: limit };
    },
    async listPassports(id) { return pass.filter((p) => p.account_id === id).slice(-20).reverse().map(strip); },
    async getPassport(id, ref) { const p = pass.find((x) => x.account_id === id && x.ref === ref); return p ? strip(p) : null; },
    async getWatch(id) { return watch.get(id) ?? []; },
    async setWatch(id, slugs) { watch.set(id, slugs); },
    async addEvent(r, k) { const s = r + "|" + k; if (ev.has(s)) return false; ev.add(s); return true; },
    async bySubscription(sid) { return [...acc.values()].find((a) => a.subscription_id === sid) ?? null; },
    // ---- Pro ----
    async getSeat(id) { return seats.get(id) ?? null; },
    async getSeatByHash(h) { return [...seats.values()].find((s) => s.key_hash === h) ?? null; },
    async listSeats(aid) { return active(aid).sort((x, y) => x.created_at.localeCompare(y.created_at)); },
    async addSeat(aid, label, keyHash, last4) {
      seatLimit(aid);
      const s: Seat = { id: crypto.randomUUID(), account_id: aid, label, key_hash: keyHash, key_last4: last4, session_nonce: null, created_at: new Date().toISOString(), last_login_at: null, revoked_at: null };
      seats.set(s.id, s); return s;
    },
    async updateSeat(id, patch) { const s = seats.get(id); if (!s) return; if (s.revoked_at && patch.revoked_at === null) seatLimit(s.account_id, id); seats.set(id, { ...s, ...patch }); },
    async issuePro(id, route, langs, clientRef, v, seatId) {
      const a = acc.get(id); if (!a || a.plan !== "pro" || !["active", "cancelling"].includes(a.status)) throw new Error("not_pro");
      const period = new Date().toISOString().slice(0, 7);
      const used = pass.filter((p) => p.account_id === id && p.period === period).length;
      const n = String(used + 1); const ref = `PP-${period.replace("-", "")}-${id.replace(/-/g, "").slice(0, 4).toUpperCase()}-${n.length < 3 ? n.padStart(3, "0") : n}`;
      const pid = ++seq;
      pass.push({ id: pid, account_id: id, period, ref, route, langs, client_ref: clientRef || null, created_at: new Date().toISOString(), issued_by: seatId });
      verify.set(v.verify_id, { verify_id: v.verify_id, passport_id: pid, pet_name: v.pet_name, species: v.species, corridor: v.corridor, issued_on: new Date().toISOString().slice(0, 10), agency_name: v.agency, status: "valid" });
      return { ref, verify_id: v.verify_id, used: used + 1 };
    },
    async updatePassport(aid: string, ref: string, route: Route, langs: string[], clientRef: string, v: { pet_name: string; species: string; corridor: string }) {
      const p = pass.find((x) => x.account_id === aid && x.ref === ref); if (!p) return null;
      const updated_at = new Date().toISOString();
      p.route = { ...route, _updated_at: updated_at }; p.langs = langs; p.client_ref = clientRef || null;
      const vr = [...verify.values()].find((x) => x.passport_id === p.id);
      if (vr) { vr.pet_name = v.pet_name; vr.species = v.species; vr.corridor = v.corridor; }
      return { ref, verify_id: vr?.verify_id ?? null, updated_at };
    },
    async verifyPublic(vid) { const v = verify.get(vid); return v ? { pet_name: v.pet_name, species: v.species, corridor: v.corridor, date: v.issued_on, agency: v.agency_name, status: v.status } : null; },
    async setVerifyStatus(aid, ref, status) {
      const p = pass.find((x) => x.account_id === aid && x.ref === ref); if (!p) return false;
      const v = [...verify.values()].find((x) => x.passport_id === p.id); if (!v) return false; v.status = status; return true;
    },
    async getAlertSubs(id) { return subs.get(id) ?? []; },
    async setAlertSubs(id, slugs) { subs.set(id, slugs); },
    async exportPassports(id) {
      return pass.filter((p) => p.account_id === id).map((p) => { const v = [...verify.values()].find((x) => x.passport_id === p.id);
        return { ref: p.ref, issued_at: p.created_at, from_country: p.route.from, to_country: p.route.to, airline: p.route.airline || null, species: v?.species ?? (p.route.pet || null),
          travel_date: p.route.date || null, langs: p.langs.join("+"), client_ref: p.client_ref, pet_name: v?.pet_name ?? null, verify_status: v?.status ?? null }; });
    },
    async badgePublic(pid) { const a = [...acc.values()].find((x) => x.public_id === pid); return a ? { agency: a.agency_name ?? "", active: a.plan === "pro" && ["active", "cancelling"].includes(a.status), member_since: "" } : null; },
    _dump() { return { acc: [...acc.values()], pass, watch: [...watch], seats: [...seats.values()], verify: [...verify.values()], subs: [...subs] }; },
  };
}
