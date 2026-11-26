// Smoke test of the running local stack (tests/local/stack.ts): real index.ts + supabase-js + PostgREST + Postgres.
// deno run -A tests/local/smoke_stack.ts   → prints only pass/fail lines (no keys, no tokens)
import { PK } from "../pro_fixtures.ts";
import { K_STARTER } from "../pro_keys.ts";
const F = "http://127.0.0.1:8000/petdesk/";
const call = async (a: string, b: unknown) => { const r = await fetch(F + a, { method: "POST", headers: { "content-type": "application/json", origin: "http://127.0.0.1:8765" }, body: JSON.stringify(b) }); const t = await r.text(); let j: any; try { j = JSON.parse(t); } catch { j = t; } return { s: r.status, j }; };
const res: Array<[string, boolean]> = []; const ok = (n: string, c: boolean) => res.push([n, !!c]);
const route = { from: "US", to: "JP", airline: "jal", pet: "cat", date: "2027-01-10" };

const h = await (await fetch(F + "health")).json(); ok("health: pro product configured", h.configured.pro_product_ids === 1);
const o = await call("login", { license_key: PK.yearly }); ok("pro yearly login → active, plan pro, 5 seats", o.s === 200 && o.j.account.plan === "pro" && o.j.account.status === "active" && o.j.account.seats === 5);
const T = o.j.token;
ok("agency name saved", (await call("profile", { token: T, agency_name: "Seoul Pet Movers" })).j.account.agency_name === "Seoul Pet Movers");
const keys: string[] = []; for (let i = 2; i <= 6; i++) { const r = await call("seat-add", { token: T, label: "Desk " + i }); if (r.s === 200) keys.push(r.j.seat_key); else ok("6th seat refused: " + r.j.error, i === 6 && r.s === 409 && r.j.error === "seat_limit"); }
ok("4 member seats created (5 with owner)", keys.length === 4);
const mt = await Promise.all(keys.map((k) => call("seat-login", { seat_key: k })));
ok("5 sessions live at once", (await Promise.all([T, ...mt.map((m) => m.j.token)].map((tk) => call("me", { token: tk })))).every((r) => r.s === 200));
let refs = 0, vid = ""; for (let i = 0; i < 30; i++) { const r = await call("issue", { token: mt[i % 4].j.token, route, langs: ["en", "it"], pet_name: "Lili", species: "cat" }); if (r.s === 200) { refs++; vid = r.j.verify_id; } }
ok("30 pro passports from 4 members, no quota", refs === 30);
const v = await (await fetch(F + "verify?v=" + vid)).json();
ok("verify: exactly 6 fields", JSON.stringify(Object.keys(v).sort()) === JSON.stringify(["agency", "corridor", "date", "pet_name", "species", "status"]));
ok("verify: values", v.agency === "Seoul Pet Movers" && v.corridor === "US → JP" && v.species === "cat" && v.status === "valid");
await call("watch", { token: T, slugs: ["jal", "delta", "united", "air-canada", "lufthansa", "alaska", "american", "korean-air"] });
const al = await call("alerts", { token: mt[0].j.token }); ok("alerts: 8 subscriptions (> Starter's 5), dated items flagged", al.s === 200 && al.j.subscriptions.length === 8 && al.j.items.length > 0);
const ex = await call("export", { token: T, format: "csv" }); ok("csv export: header + 30 rows", typeof ex.j === "string" && ex.j.trim().split("\n").length === 31);
const png = btoa(String.fromCharCode(0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 1, 2, 3));
const lg = await call("logo", { token: T, data_b64: png }); ok("logo stored in local folder bucket", lg.s === 200 && /^logos\/.+\.png$/.test(lg.j.logo_path));
const lgg = await call("logo-get", { token: mt[1].j.token }); ok("logo read back through storage (member seat)", lgg.s === 200 && String(lgg.j.logo_data_url).startsWith("data:image/png;base64,"));
const me0 = await call("me", { token: T }); const pref = me0.j.account.passports[0].ref;
const pp = await call("passport", { token: mt[2].j.token, ref: pref });
ok("passport (member): white-label logo + verify_url", pp.s === 200 && pp.j.plan === "pro" && String(pp.j.white_label.logo_data_url).startsWith("data:image/png") && /\/verify\/\?v=[a-z2-7]{20}$/.test(pp.j.verify_url));
ok("unlimited: me shows quota limit null", me0.j.account.quota.limit === null && me0.j.account.quota.used === 30);
const v2 = await (await fetch(F + "verify?v=" + pp.j.passport.verify_id)).json(); ok("verify via index.ts for that passport", v2.status === "valid" && v2.pet_name === "Lili");
const rv = await call("passport-status", { token: T, ref: pref, status: "revoked" }); const v3 = await (await fetch(F + "verify?v=" + pp.j.passport.verify_id)).json();
ok("revoked passport shows status revoked", rv.s === 200 && v3.status === "revoked" && Object.keys(v3).length === 6);
const rm = await call("seat-revoke", { token: T, seat_id: (await call("seats", { token: T })).j.members[0].id });
ok("removed seat is signed out at once", rm.s === 200 && (await call("me", { token: mt[0].j.token })).j.error === "seat_revoked");
for (const [k, err] of [[PK.expired, "ended"], [PK.refunded, "refunded"]] as const) { const r = await call("login", { license_key: k }); ok(`gumroad mock ${err}`, r.s === 403 && r.j.error === err); }
const st = await call("login", { license_key: "ACTIVE00-AAAA1111-BBBB2222-CCCC4444" });
let q = 0; for (let i = 0; i < 16; i++) { const r = await call("issue", { token: st.j.token, license_key: "ACTIVE00-AAAA1111-BBBB2222-CCCC4444", route, langs: ["en", "es"] }); if (r.s === 200) q++; else ok("starter 16th → " + r.j.error, r.j.error === "quota_reached"); }
ok("starter still 15/month", q === 15);
if (K_STARTER) { const r = await call("login", { license_key: K_STARTER }); ok("starter test key (test key file) → starter", r.s === 200 && r.j.account.plan === "starter"); }
for (const t of ["petdesk_passport_verify", "petdesk_seats", "petdesk_accounts"]) {
  const anon = await fetch(`http://127.0.0.1:54330/rest/v1/${t}?select=*`); const body = await anon.text();
  ok(`anon (no service key) denied on ${t}: HTTP ${anon.status}`, anon.status === 401 && body.includes("42501"));
}
for (const [n, c] of res) console.log(c ? "PASS" : "FAIL", n);
console.log(`${res.filter((r) => r[1]).length}/${res.length} passed`);
if (res.some((r) => !r[1])) Deno.exit(1);
