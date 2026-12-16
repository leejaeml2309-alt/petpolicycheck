// Pet Desk usage tracking (lot Pro 16/12/2026). Table: migration 20261216120000_petdesk_usage.sql (NOT applied yet).
// Action "usage" {feature}: counter per feature + last login date. No personal data, no dossier content.
// Any error (table missing, bad feature) answers 200 {ok:false}: the Desk never breaks because of tracking.
export const USAGE_FEATURES = ["login", "desk", "client_file", "planner", "titer", "crate", "comparator", "passport", "links", "guide", "example"];
export interface UsageStore { touch(accountId: string, feature: string): Promise<void>; }
export function sbUsageStore(sb: any): UsageStore {
  return { async touch(id, f) { const { error } = await sb.rpc("petdesk_usage_touch", { p_account: id, p_feature: f }); if (error) throw new Error(error.message); } };
}
type Extra = (action: string, ctx: any) => Promise<{ status: number; body: unknown } | null>;
export function usageActions(store: UsageStore, next?: Extra): Extra {
  return async (action, ctx) => {
    if (action !== "usage") return next ? await next(action, ctx) : null;
    const f = String(ctx?.body?.feature ?? "");
    if (!USAGE_FEATURES.includes(f)) return { status: 200, body: { ok: false } };
    try { await store.touch(ctx.account.id, f); return { status: 200, body: { ok: true } }; }
    catch { return { status: 200, body: { ok: false } }; }
  };
}
