#!/usr/bin/env node
// Search regression tests (bugfix 2026-11-29): query -> expected top result URL, per language index.
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = process.argv[2] || path.join(root, 'site');
const code = fs.readFileSync(path.join(site, 'assets/site-search.js'), 'utf8');
const sb = { console, document: { readyState: 'complete', querySelectorAll: () => [], querySelector: () => null, getElementsByTagName: () => [], addEventListener: () => {} } };
sb.window = sb; sb.globalThis = sb; vm.runInNewContext(code, sb);
const { search } = sb.PPCSearch;
const idx = {}; const load = l => idx[l] || (idx[l] = JSON.parse(fs.readFileSync(path.join(site, `assets/search-index.${l}.json`), 'utf8')));
// [lang, query, expected top URL (string = exact match without #hash; RegExp ok), extra check]
const T = [
  ['en', 'usa map', '/countries/usa-map.html'],
  ['en', 'field reports', '/field-guides/'],
  ['en', 'japan', '/countries/japan.html'],
  ['en', 'japn', '/countries/japan.html'],
  ['en', 'south korea', '/countries/south-korea.html'],
  ['en', 'australia', '/countries/australia.html'],
  ['en', 'JFK', /^\/airport\/jfk/i],
  ['en', 'military', '/military/'],
  ['en', 'terminal', '/terminal/'],
  ['en', 'adoptions', '/adoptions/'],
  ['en', 'news', '/news/'],
  ['en', 'delta', '/airlines/delta.html'],
  ['en', 'esta', null, 'noFalseEsta'],
  ['en', 'hotels', null, 'noHotelsPro'],
  ['en', 'pro', null, 'noHotelsPro'],
  ['en', 'redirecting', null, 'empty'],
  ['fr', 'rapports de terrain', '/fr/field-guides/'],
  ['de', 'erfahrungsberichte', '/de/field-guides/'],
  ['es', 'japon', '/es/countries/japan.html'],
  ['ja', 'デルタ', '/ja/airlines/delta.html'],
  ['ja', '日本', '/ja/countries/japan.html'],
  ['fr', 'japon', '/fr/countries/japan.html'],
  ['de', 'japan', '/de/countries/japan.html'],
  ['it', 'giappone', '/it/countries/japan.html'],
  ['fr', 'jfk', /^\/fr\/airport\/jfk/i],
  ['en', 'paris', '/countries/france.html'],
  ['en', 'under seat', '/fit/'],
  ['en', 'lax', /^\/airport\/lax/i],
];
let fail = 0;
for (const [l, q, exp, extra] of T) {
  const ix = load(l); const r = search(ix, q); const top = r[0] ? r[0].page.u.split('#')[0] : '(none)';
  let ok = true, why = '';
  if (exp) ok = exp instanceof RegExp ? exp.test(top) : top === exp;
  if (extra === 'noFalseEsta') { const bad = r.filter(x => !/\besta\b/i.test(x.page.t + ' ' + x.page.h + ' ' + x.page.b + ' ' + (x.page.k||[]).join(' '))); ok = bad.length === 0; why = bad.map(x => x.page.u).slice(0, 4).join(', '); }
  if (extra === 'noHotelsPro') { const bad = r.filter(x => /^\/(hotels|pro)\//.test(x.page.u) || /Redirecting/i.test(x.page.t) || x.page.y === 'Hotels' || x.page.y === 'Pro'); ok = bad.length === 0; why = bad.map(x => x.page.u).slice(0, 4).join(', '); }
  if (extra === 'empty') { ok = r.length === 0; why = r.map(x => x.page.u).slice(0, 4).join(', '); }
  console.log(`${ok ? 'PASS' : 'FAIL'}  [${l}] ${JSON.stringify(q)} -> ${top}${exp ? '  (want ' + exp + ')' : ''}${why ? '  ' + why : ''}`);
  if (!ok) fail++;
}
// Index hygiene
for (const l of ['en', 'fr', 'es', 'de', 'it', 'ja']) {
  const ix = load(l); const P = ix.pages;
  const bad = P.filter(p => /Redirecting/i.test(p.t) || /^\/(?:(?:fr|es|de|it|ja)\/)?(hotels|pro)\//.test(p.u) || /ppc-pro-banner/.test(p.u));
  const unpref = l === 'en' ? [] : P.filter(p => !p.u.startsWith('/' + l + '/'));
  const ok = !bad.length && !unpref.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  [${l}] index hygiene: ${P.length} pages, generated ${ix.generated}, banned=${bad.length}${bad.length ? ' e.g. ' + bad.slice(0,3).map(p=>p.u).join(',') : ''}, unprefixed=${unpref.length}`);
  if (!ok) fail++;
}
console.log(fail ? `\n${fail} FAILED` : '\nALL PASS');
process.exit(fail ? 1 : 0);
