// Pet Desk Enterprise · rule-change alerts (local build 2026-12-06, NOT deployed).
// The agency picks the airline pet policies and country entry rules it follows. Once a day the scan
// (function `petdesk-rules`, called by pg_cron) reads the same public rule data the site uses
//   /assets/data/planner/airlines.json  and  /assets/data/planner/countries.json
// fingerprints the client-relevant fields of every rule, compares them with the last snapshot and records
// one dated change per rule (field, before, after, official source). The Desk lists the changes for the
// rules the agency follows. Email is optional and OFF unless cfg.mailer is set (see petdesk-rules/index.ts).
import labels from "./rule_alerts_labels.json" with { type: "json" };

export type RuleKind = "airline" | "country";
export type RuleRecord = { kind: RuleKind; slug: string; name: string; fields: Record<string, string>; source_url: string; page_url: string; verified_date: string | null };
export type Snapshot = { kind: RuleKind; slug: string; hash: string; fields: Record<string, string>; checked_at: string };
export type FieldChange = { key: string; before: string; after: string };
export type RuleChange = { id?: string; kind: RuleKind; slug: string; name: string; detected_at: string; verified_date: string | null;
  changes: FieldChange[]; source_url: string; page_url: string };
export type Track = { kind: RuleKind; slug: string };
export type EmailTarget = { account_id: string; email: string; lang: string; keys: string[] };

export interface RulesStore {
  getSnapshots(): Promise<Snapshot[]>;
  saveScan(snaps: Snapshot[], changes: RuleChange[], now: string): Promise<RuleChange[]>; // returns the stored changes (with id)
  getTracks(accountId: string): Promise<Track[]>;
  setTracks(accountId: string, tracks: Track[]): Promise<void>;
  listChanges(keys: string[], limit: number): Promise<RuleChange[]>;          // newest first; key = "kind:slug"
  getEmailPref(accountId: string): Promise<{ on: boolean; lang: string } | null>;
  setEmailPref(accountId: string, on: boolean, lang: string): Promise<void>;
  emailTargets(keys: string[]): Promise<EmailTarget[]>;                     // active Enterprise owners with email on, tracking any key
}
export type Mailer = { send(to: string, subject: string, text: string): Promise<void> };

export const RULE_LANGS = ["en", "es", "fr", "de", "it", "ja", "ko"];
export const TRACK_GUARD = 1000; // not a plan limit: request-size guard (the data has ~46 rules)
const SLUG_RE = /^[a-z0-9-]{2,40}$/;
export const AIRLINE_FIELDS: Record<string, (a: any) => unknown> = {
  cabin: (a) => a.cabin_as_stated,
  hold: (a) => [a.hold_or_cargo_as_stated, a.hold_limits_as_stated].filter(Boolean).join(" "),
  species: (a) => a.species_as_stated,
  weight: (a) => a.weight_as_stated,
  carrier: (a) => a.carrier_dimensions_as_stated,
  fees: (a) => a.fees_as_stated,
  brachy: (a) => a.restrictions?.brachycephalic_as_stated,
  breeds: (a) => a.restrictions?.breeds_as_stated,
  routes: (a) => a.restrictions?.routes_as_stated,
  service: (a) => a.service_animals_as_stated,
};
export const COUNTRY_FIELDS = ["microchip", "rabies_vaccine", "waiting_period", "titer_test", "health_certificate", "endorsement", "import_permit", "quarantine", "tapeworm_treatment"];

// Whitespace and the " | " list separator are not rule changes.
export const norm = (v: unknown) => String(v ?? "").replace(/\s*\|\s*/g, " ").replace(/\s+/g, " ").trim();
const first = (u: unknown) => (Array.isArray(u) && typeof u[0] === "string" && /^https:\/\//.test(u[0]) ? u[0] : "");

export function extractRules(airlines: unknown, countries: unknown): RuleRecord[] {
  const out: RuleRecord[] = [];
  for (const a of Array.isArray(airlines) ? airlines : []) {
    if (!a || !SLUG_RE.test(String(a.id))) continue;
    const fields: Record<string, string> = {}; for (const [k, f] of Object.entries(AIRLINE_FIELDS)) fields[k] = norm(f(a));
    out.push({ kind: "airline", slug: a.id, name: norm(a.name), fields, source_url: first(a.official_source_urls), page_url: String(a.page_url || ""), verified_date: a.verified_date ?? null });
  }
  for (const c of Array.isArray(countries) ? countries : []) {
    if (!c || !SLUG_RE.test(String(c.id))) continue;
    const fields: Record<string, string> = {}; for (const k of COUNTRY_FIELDS) fields[k] = norm(c.requirements?.[k]?.as_stated);
    out.push({ kind: "country", slug: c.id, name: norm(c.name), fields, source_url: first(c.official_source_urls), page_url: String(c.page_url || ""), verified_date: c.verified_date ?? null });
  }
  return out;
}
export async function fingerprint(fields: Record<string, string>) {
  const canon = JSON.stringify(Object.keys(fields).sort().map((k) => [k, fields[k]]));
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canon));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}
export const keyOf = (t: { kind: string; slug: string }) => `${t.kind}:${t.slug}`;

// Compare the current data with the last snapshots. A rule seen for the first time is only a baseline (no alert);
// a rule missing from today's data keeps its snapshot (no alert): only a changed wording is an alert.
export async function diffRules(prev: Snapshot[], current: RuleRecord[], now: string) {
  const byKey = new Map(prev.map((s) => [keyOf(s), s]));
  const snaps: Snapshot[] = []; const changes: RuleChange[] = []; let baseline = 0;
  for (const r of current) {
    const hash = await fingerprint(r.fields); const old = byKey.get(keyOf(r));
    snaps.push({ kind: r.kind, slug: r.slug, hash, fields: r.fields, checked_at: now });
    if (!old) { baseline++; continue; }
    if (old.hash === hash) continue;
    const keys = [...new Set([...Object.keys(old.fields), ...Object.keys(r.fields)])];
    const fc = keys.filter((k) => norm(old.fields[k]) !== norm(r.fields[k])).map((k) => ({ key: k, before: norm(old.fields[k]), after: norm(r.fields[k]) }));
    if (fc.length) changes.push({ kind: r.kind, slug: r.slug, name: r.name, detected_at: now, verified_date: r.verified_date, changes: fc, source_url: r.source_url, page_url: r.page_url });
  }
  return { snaps, changes, baseline };
}

const L = labels as any;
const lg = (lang: string) => (RULE_LANGS.includes(lang) ? lang : "en");
export function fieldLabel(kind: RuleKind, key: string, lang: string) { return L[kind]?.[lg(lang)]?.[key] ?? L[kind]?.en?.[key] ?? key; }
export function ruleName(kind: RuleKind, slug: string, name: string, lang: string) { return kind === "country" ? (L.country_names[lg(lang)]?.[slug] ?? name) : name; }
// Localised page link: /{lang}/airlines/x.html exists for en es fr de it ja; ko falls back to English.
function localPage(url: string, lang: string) {
  const l = lg(lang); const m = url.match(/^https:\/\/petpolicycheck\.com\/((?:airlines|countries)\/[a-z0-9-]+)\.html$/);
  if (l === "en" || l === "ko" || !m || (L.local_pages_missing[l] ?? []).includes(m[1])) return url;
  return url.replace(/^https:\/\/petpolicycheck\.com\//, `https://petpolicycheck.com/${l}/`);
}
export function present(c: RuleChange, lang: string, seen: string | null) {
  return { id: c.id ?? null, kind: c.kind, slug: c.slug, name: ruleName(c.kind, c.slug, c.name, lang), date: c.detected_at.slice(0, 10), verified_date: c.verified_date,
    fields: c.changes.map((f) => ({ key: f.key, label: fieldLabel(c.kind, f.key, lang), before: f.before, after: f.after })),
    source_url: c.source_url, page_url: localPage(c.page_url, lang), new: !seen || c.detected_at > seen };
}

// ---- Daily scan ----
export async function runScan(rs: RulesStore, data: { airlines: unknown; countries: unknown }, now: Date, mailer?: Mailer | null) {
  const current = extractRules(data.airlines, data.countries);
  const prev = await rs.getSnapshots();
  // Safety: a broken or half-published data file must never raise a wave of false alerts.
  if (!current.length || (prev.length && current.length < prev.length * 0.8)) return { ok: false, error: "data_incomplete", checked: current.length, changed: 0, baseline: 0, emails: 0 };
  const iso = now.toISOString();
  const { snaps, changes, baseline } = await diffRules(prev, current, iso);
  const stored = await rs.saveScan(snaps, changes, iso);
  let emails = 0;
  if (mailer && stored.length) {
    const targets = await rs.emailTargets(stored.map(keyOf));
    for (const t of targets) {
      const mine = stored.filter((c) => t.keys.includes(keyOf(c))); if (!mine.length) continue;
      const m = buildEmail(mine, t.lang);
      try { await mailer.send(t.email, m.subject, m.text); emails++; } catch (e) { console.error("alert email failed", (e as Error).message); }
    }
  }
  return { ok: true, checked: current.length, changed: stored.length, baseline, emails };
}
export function buildEmail(changes: RuleChange[], lang: string) {
  const E = L.email[lg(lang)] ?? L.email.en;
  const names = [...new Set(changes.map((c) => ruleName(c.kind, c.slug, c.name, lang)))];
  const subject = E.subject.replace("{names}", names.slice(0, 3).join(", ") + (names.length > 3 ? " …" : ""));
  const blocks = changes.map((c) => {
    const p = present(c, lang, null);
    return [`${p.name} · ${p.date}`, ...p.fields.map((f) => `- ${f.label}\n  ${E.now}: ${f.after || "—"}\n  ${E.before}: ${f.before || "—"}`), p.source_url ? `${E.source}: ${p.source_url}` : ""].filter(Boolean).join("\n");
  });
  return { subject, text: [E.intro, "", ...blocks.flatMap((b) => [b, ""]), E.desk + " https://petpolicycheck.com/pro/desk/", E.foot].join("\n") };
}

// ---- Desk actions (plugged into core.ts through cfg.extraActions) ----
export type ExtraCtx = { account: { id: string; plan: string; alerts_seen_at?: string | null; email?: string | null }; owner: boolean; pro: boolean; body: any; now: Date;
  markSeen: (iso: string) => Promise<void> };
export function ruleAlertActions(rs: RulesStore, opts: { emailAvailable: boolean }) {
  const ACTIONS = ["rule-alerts", "rule-track", "rule-email"];
  return async (action: string, ctx: ExtraCtx): Promise<{ status: number; body: unknown } | null> => {
    if (!ACTIONS.includes(action)) return null;
    if (!ctx.pro) return { status: 403, body: { error: "pro_only" } };
    const aid = ctx.account.id; const lang = lg(String(ctx.body?.lang || "en").slice(0, 2));
    if (action === "rule-track") {
      const raw = Array.isArray(ctx.body?.tracks) ? ctx.body.tracks : null;
      if (!raw) return { status: 400, body: { error: "tracks" } };
      if (raw.length > TRACK_GUARD) return { status: 400, body: { error: "too_many" } };
      const seen = new Set<string>(); const tracks: Track[] = [];
      for (const t of raw) { const kind = t?.kind, slug = String(t?.slug || "");
        if ((kind !== "airline" && kind !== "country") || !SLUG_RE.test(slug) || seen.has(kind + ":" + slug)) continue;
        seen.add(kind + ":" + slug); tracks.push({ kind, slug }); }
      await rs.setTracks(aid, tracks); return { status: 200, body: { tracks } };
    }
    if (action === "rule-email") {
      if (!ctx.owner) return { status: 403, body: { error: "owner_only" } };
      if (!opts.emailAvailable) return { status: 409, body: { error: "email_unavailable" } };
      await rs.setEmailPref(aid, ctx.body?.on === true, lang); return { status: 200, body: { email: { on: ctx.body?.on === true } } };
    }
    // rule-alerts
    const tracks = await rs.getTracks(aid);
    const seen = ctx.account.alerts_seen_at ?? null;
    const items = tracks.length ? (await rs.listChanges(tracks.map(keyOf), 100)).map((c) => present(c, lang, seen)) : [];
    if (ctx.body?.mark_seen) await ctx.markSeen(ctx.now.toISOString());
    const pref = opts.emailAvailable ? await rs.getEmailPref(aid) : null;
    return { status: 200, body: { tracks, items, new_count: items.filter((i) => i.new).length, seen_at: seen, names: L.country_names[lang],
      email: { available: opts.emailAvailable, on: !!pref?.on, can_edit: ctx.owner && opts.emailAvailable } } };
  };
}

// ---- In-memory RulesStore (tests and local preview) ----
export function memoryRulesStore(accounts?: () => { id: string; plan: string; status: string; email?: string | null }[]): RulesStore & { _changes: RuleChange[]; _snaps: Map<string, Snapshot> } {
  const snaps = new Map<string, Snapshot>(); const changes: RuleChange[] = []; const tracks = new Map<string, Track[]>(); const prefs = new Map<string, { on: boolean; lang: string }>();
  let seq = 0;
  return {
    _changes: changes, _snaps: snaps,
    async getSnapshots() { return [...snaps.values()]; },
    async saveScan(s, c) { for (const x of s) snaps.set(keyOf(x), x); const out = c.map((x) => ({ ...x, id: String(++seq) })); changes.push(...out); return out; },
    async getTracks(aid) { return tracks.get(aid) ?? []; },
    async setTracks(aid, t) { tracks.set(aid, t); },
    async listChanges(keys, limit) { return changes.filter((c) => keys.includes(keyOf(c))).sort((a, b) => b.detected_at.localeCompare(a.detected_at) || Number(b.id) - Number(a.id)).slice(0, limit); },
    async getEmailPref(aid) { return prefs.get(aid) ?? null; },
    async setEmailPref(aid, on, lang) { prefs.set(aid, { on, lang }); },
    async emailTargets(keys) {
      const acc = accounts ? accounts() : [];
      return acc.filter((a) => a.plan === "pro" && (a.status === "active" || a.status === "cancelling") && a.email && prefs.get(a.id)?.on)
        .map((a) => ({ account_id: a.id, email: a.email!, lang: prefs.get(a.id)!.lang, keys: (tracks.get(a.id) ?? []).map(keyOf).filter((k) => keys.includes(k)) }))
        .filter((t) => t.keys.length);
    },
  };
}

// ---- Email path (designed, OFF by default) ----
// On only when ALL are set server-side: PETDESK_ALERT_EMAIL=on, RESEND_API_KEY, PETDESK_ALERT_FROM (a verified sender).
// No mail provider is configured for petpolicycheck today, so the Desk hides the email option and the scan sends nothing.
export function alertMailer(env: (k: string) => string | undefined, f: typeof fetch = fetch): Mailer | null {
  const key = env("RESEND_API_KEY"), from = env("PETDESK_ALERT_FROM");
  if (env("PETDESK_ALERT_EMAIL") !== "on" || !key || !from) return null;
  return { async send(to, subject, text) {
    const r = await f("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, text }) });
    if (!r.ok) throw new Error("mail_" + r.status);
  } };
}
