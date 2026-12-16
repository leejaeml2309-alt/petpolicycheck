/* PCC search for the destination and departure lists · 16/12/2026 (v2) · shared by the planner (#pl2-to, #pl2-from) and the Pet Desk (#gen-to, #gen-dep).
   Bugs fixed (Marc 16/12/2026 08:44 KST + live check 09:10 KST): typing "paris" selected "Japan (HND)"; "london" gave Germany or Australia; "xyzzy" gave Mexico or
   YXY Whitehorse; "parsi" silently gave CDG. Cause: the old filter kept every option whose label CONTAINED the text, selected the first visible option on each
   keystroke and, when nothing matched any more, left that stale pick selected (and the budget recalculated on it) without a word.
   Rules now:
   - matching is exact or from the START of a term only: country names in 6 languages + aliases (UK, USA, Angleterre...), city and airport names of the
     209 country-map airports, metro areas, IATA codes (in full);
   - a country / airport is selected only for a single clear match (departure: an exact city selects its main airport and lists the others);
   - several matches: the list is narrowed, the selection does not move;
   - no match: "No result", the selection (and so the budget) stays exactly as it was before the search;
   - typos ("frnace", "parsi") only give clickable suggestions, never a silent selection.
   Data: /assets/data/pcc-dest-aliases.json + the airport index pcc-airports.json + the country index. No external call. */
(function (w) {
  'use strict';
  var T = {
    en: { dest: 'Country, city, airport', dep: 'Airport, city or code', none: 'No result for “{q}”. Selection unchanged: {cur}.', many: '{n} results for “{q}”: choose in the list.', one: '“{q}” → {c}', sug: 'Did you mean:', other: 'Other airports:', pick: 'Choose:' },
    fr: { dest: 'Pays, ville, aéroport', dep: 'Aéroport, ville, code', none: 'Aucun résultat pour « {q} ». Sélection inchangée : {cur}.', many: '{n} résultats pour « {q} » : choisissez dans la liste.', one: '« {q} » → {c}', sug: 'Vouliez-vous dire :', other: 'Autres aéroports :', pick: 'Choisissez :' },
    es: { dest: 'País, ciudad, aeropuerto', dep: 'Aeropuerto o código', none: 'Ningún resultado para «{q}». Selección sin cambios: {cur}.', many: '{n} resultados para «{q}»: elija en la lista.', one: '«{q}» → {c}', sug: '¿Quiso decir:', other: 'Otros aeropuertos:', pick: 'Elija:' },
    de: { dest: 'Land, Stadt, Flughafen', dep: 'Flughafen, Stadt, Code', none: 'Kein Ergebnis für „{q}“. Auswahl unverändert: {cur}.', many: '{n} Ergebnisse für „{q}“: bitte in der Liste wählen.', one: '„{q}“ → {c}', sug: 'Meinten Sie:', other: 'Weitere Flughäfen:', pick: 'Bitte wählen:' },
    it: { dest: 'Paese, città, aeroporto', dep: 'Aeroporto, città, codice', none: 'Nessun risultato per «{q}». Selezione invariata: {cur}.', many: '{n} risultati per «{q}»: scegli dall’elenco.', one: '«{q}» → {c}', sug: 'Forse cercavi:', other: 'Altri aeroporti:', pick: 'Scegli:' },
    ja: { dest: '国・都市・空港', dep: '空港・都市・コード', none: '「{q}」の検索結果はありません。選択は変更されていません：{cur}。', many: '「{q}」の結果が{n}件あります。一覧から選んでください。', one: '「{q}」 → {c}', sug: 'もしかして：', other: 'ほかの空港：', pick: '選択：' }
  };
  var CSS = '.pcc-ds-note{display:block;margin:4px 0 0;font-size:.82rem;line-height:1.35;font-weight:500;color:inherit;opacity:.92}' +
    '.pcc-ds-note.is-none{font-weight:700;opacity:1;color:#ffd58a}.pcc-ds-note:empty{display:none}' +
    '.gen-field .pcc-ds-note{opacity:1}.gen-field .pcc-ds-note.is-none{color:#8a3300}' +
    '.pcc-ds-sug{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0 0;font-size:.8rem;font-weight:600}.pcc-ds-sug:empty{display:none}' +
    '.pcc-ds-sug button{font:inherit;font-weight:600;cursor:pointer;padding:4px 10px;min-height:32px;border-radius:999px;border:1.5px solid currentColor;background:transparent;color:inherit}' +
    '.pcc-ds-sug button:hover,.pcc-ds-sug button:focus-visible{background:rgba(255,213,138,.18);outline:2px solid #ffd58a;outline-offset:1px}' +
    'input.pcc-ds-q[aria-invalid="true"]{border-color:#ffd58a!important}' +
    '@media(max-width:480px){input.pcc-ds-q::placeholder{font-size:12px}}' +
    '@media(min-width:481px){input.pl2-search.pcc-ds-q{padding-left:5px;padding-right:5px}}'; /* 16/12/2026: placeholder fully readable at 390 */
  function norm(s) {
    s = String(s == null ? '' : s);
    try { s = s.normalize('NFKC'); } catch (e) {}
    s = s.toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
    return s.replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/ł/g, 'l')
      .replace(/[’'\u2018\u0060´.,;:!?()\[\]{}"“”„«»「」\-–—_\/\\·]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function fmt(s, v) { Object.keys(v).forEach(function (k) { s = s.split('{' + k + '}').join(v[k]); }); return s; }
  /* optimal string alignment distance (adjacent transposition = 1), capped */
  function dist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) {
      var rowMin = max + 1;
      for (j = 1; j <= b.length; j++) {
        var c = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        var v = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
        if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) v = Math.min(v, d[i - 2][j - 2] + 1);
        d[i][j] = v; if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
    }
    return d[a.length][b.length];
  }
  var cache = {};
  function getJson(url) {
    if (!url) return Promise.resolve(null);
    if (!cache[url]) cache[url] = fetch(url).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    return cache[url];
  }
  /* entries: {t: normalised term, c: option value, k: kind, r: rank (smaller = major)} restricted to the option values offered */
  function buildIndex(kind, codes, o, AL) {
    var have = {}; codes.forEach(function (c, i) { have[c] = i + 1; });
    var E = [], owned = {}, CC = (AL && AL.countries) || {};
    function add(t, c, k, r) { t = norm(t); if (t && have[c]) E.push({ t: t, c: c, k: k, r: r == null ? 500 + have[c] : r }); }
    var apts = (o.airports || []).filter(function (a) { return a && a.iata; });
    if (kind === 'dest') {
      (o.countries || []).forEach(function (m) { if (m && m.names) Object.keys(m.names).forEach(function (l) { add(m.names[l], m.code, 'name'); }); });
      codes.forEach(function (c) { var op = o.optionName && o.optionName(c); if (op) add(op, c, 'name'); });
      Object.keys(CC).forEach(function (c) {
        (CC[c].names || []).forEach(function (x) { add(x, c, 'name'); });
        (CC[c].cities || []).forEach(function (x) { add(x, c, 'city'); owned[norm(x)] = 1; });
        (CC[c].iata || []).forEach(function (x) { add(x, c, 'iata'); owned['#' + norm(x)] = 1; });
      });
      /* city, airport name and IATA of every map airport -> its country (a term the curated list owns keeps the curated country, e.g. Honolulu = Hawaii) */
      apts.forEach(function (a) {
        if (!a.country) return;
        if (a.city && !owned[norm(a.city)]) add(a.city, a.country, 'city');
        if (a.name) add(a.name, a.country, 'apt');
        if (!owned['#' + norm(a.iata)]) add(a.iata, a.country, 'iata');
      });
    } else {
      var byIata = {}; apts.forEach(function (a) { byIata[a.iata] = a; });
      ((AL && AL.metros) || []).forEach(function (m) {
        (m.airports || []).forEach(function (x, i) { (m.names || []).forEach(function (n) { add(n, x, 'metro', i); }); });
      });
      codes.forEach(function (c) {
        var a = byIata[c]; add(c, c, 'iata', 0);
        if (!a) { var op = o.optionName && o.optionName(c); if (op) add(op, c, 'apt'); return; }
        if (a.city) add(a.city, c, 'city');
        if (a.name) add(a.name, c, 'apt');
        var cn = (o.countries || []).filter(function (m) { return m.code === a.country; })[0];
        if (cn && cn.names) Object.keys(cn.names).forEach(function (l) { add(cn.names[l], c, 'name'); });
        if (CC[a.country]) (CC[a.country].names || []).forEach(function (x) { add(x, c, 'name'); });
      });
    }
    return E;
  }
  function wordPrefix(t, n) { return t.indexOf(n) === 0 || (' ' + t).indexOf(' ' + n) > -1; }
  /* -> {codes: [...] ordered major first, tier: 0-3, exactPlace: bool} */
  function search(kind, E, q) {
    var n = norm(q), t1 = {}, t2 = {}, t3 = {}, place = false;
    if (!n) return { codes: [], tier: 0 };
    function put(o, e) { if (o[e.c] == null || e.r < o[e.c]) o[e.c] = e.r; }
    E.forEach(function (e) {
      if (e.t === n) {
        if (e.k === 'iata' && kind === 'dest') { put(t2, e); return; }
        if (e.k === 'apt') { put(t1, e); return; }
        put(t1, e); if (e.k === 'city' || e.k === 'metro') place = true; return;
      }
      if (e.k === 'iata') return;                            /* an IATA code matches only when typed in full */
      if (e.k === 'name') { if (n.length >= 2 && e.t.indexOf(n) === 0) put(t2, e); return; }
      if (n.length >= 3 && (e.k === 'apt' ? wordPrefix(e.t, n) : e.t.indexOf(n) === 0)) put(t3, e);
    });
    var tiers = [t1, t2, t3];
    for (var i = 0; i < 3; i++) {
      var o = tiers[i], k = Object.keys(o);
      if (k.length) { k.sort(function (a, b) { return o[a] - o[b]; }); return { codes: k, tier: i + 1, exactPlace: i === 0 && place }; }
    }
    return { codes: [], tier: 0 };
  }
  /* typo suggestions: names / cities within 1 edit (2 from 8 letters); shown as buttons, never selected automatically */
  function suggest(kind, E, q) {
    var n = norm(q); if (n.length < 4) return [];
    var max = n.length >= 8 ? 2 : 1, best = {}, terms = {};
    E.forEach(function (e) {
      if (e.k === 'iata' || e.k === 'apt') return;
      var cand = e.t.length > n.length + max ? e.t.slice(0, n.length) : e.t; /* also the start of a longer name ("frnace" ~ "france") */
      var d = dist(n, cand, max); if (d > max) return;
      var key = e.c, sc = d * 1000 + e.r;
      if (best[key] == null || sc < best[key]) { best[key] = sc; terms[key] = e.t; }
    });
    return Object.keys(best).sort(function (a, b) { return best[a] - best[b]; }).slice(0, kind === 'dep' ? 5 : 3);
  }
  /* 16/12/2026 (Manager check, obs. 1): 1-2 letters never show "No result"; codes whose name / city / airport starts with those letters (suggestions only) */
  function prefixCodes(kind, E, q) {
    var n = norm(q), best = {}; if (!n) return [];
    E.forEach(function (e) {
      if (e.k === 'iata') { if (kind === 'dep' && e.t.indexOf(n) === 0) { if (best[e.c] == null || e.r < best[e.c]) best[e.c] = e.r; } return; }
      if (e.t.indexOf(n) === 0 || (e.k === 'apt' && wordPrefix(e.t, n))) { if (best[e.c] == null || e.r < best[e.c]) best[e.c] = e.r; }
    });
    return Object.keys(best).sort(function (a, b) { return best[a] - best[b]; });
  }
  function attach(sel, o) {
    o = o || {};
    if (!sel || document.getElementById(sel.id + '-q')) return null;
    var kind = o.kind === 'dep' ? 'dep' : 'dest';
    var L = T[o.lang] || T.en;
    if (!document.getElementById('pcc-ds-css')) { var st = document.createElement('style'); st.id = 'pcc-ds-css'; st.textContent = CSS; document.head.appendChild(st); }
    var inp = document.createElement('input');
    inp.type = 'search'; inp.id = sel.id + '-q'; inp.className = (o.inputClass ? o.inputClass + ' ' : '') + 'pcc-ds-q'; inp.autocomplete = 'off';
    inp.setAttribute('autocapitalize', 'off'); inp.setAttribute('spellcheck', 'false');
    var ph = o.placeholder || L[kind];
    inp.setAttribute('aria-label', ph); inp.setAttribute('aria-controls', sel.id); inp.placeholder = ph;
    var note = document.createElement('span'); note.className = 'pcc-ds-note'; note.id = sel.id + '-note'; note.setAttribute('role', 'status'); note.setAttribute('aria-live', 'polite');
    var sug = document.createElement('span'); sug.className = 'pcc-ds-sug'; sug.id = sel.id + '-sug';
    inp.setAttribute('aria-describedby', note.id);
    sel.parentNode.insertBefore(inp, sel); sel.parentNode.appendChild(note); sel.parentNode.appendChild(sug);
    var E = null, base = null, internal = false;
    var order = [].slice.call(sel.options);               /* original option order, restored when the search is cleared */
    function optList() { return [].slice.call(sel.options); }
    function label(c) { var op = optList().filter(function (x) { return x.value === c; })[0]; return op ? (kind === 'dest' ? op.textContent.replace(/\s*\([A-Z]{3}\)\s*$/, '') : op.textContent) : c; }
    if (!o.optionName) o.optionName = label;
    function setValue(v) { if (v == null || sel.value === v) return; internal = true; sel.value = v; try { sel.dispatchEvent(new Event('change', { bubbles: true })); } finally { internal = false; } }
    function restoreOrder() { order.forEach(function (op) { if (op.parentNode) op.parentNode.appendChild(op); }); }
    function showOnly(codes) {
      restoreOrder();
      optList().forEach(function (op) { var hit = !codes || codes.indexOf(op.value) > -1 || op.value === sel.value; op.hidden = !hit; op.disabled = !hit && op.value !== sel.value; });
      if (codes) codes.slice().reverse().forEach(function (c) { var op = optList().filter(function (x) { return x.value === c; })[0]; if (op && op.parentNode) op.parentNode.insertBefore(op, op.parentNode.firstChild); });
      [].forEach.call(sel.querySelectorAll('optgroup'), function (g) { g.hidden = ![].some.call(g.querySelectorAll('option'), function (x) { return !x.hidden; }); });
    }
    function chips(title, codes) {
      sug.innerHTML = '';
      if (!codes || !codes.length) return;
      var s = document.createElement('span'); s.textContent = title; sug.appendChild(s);
      codes.forEach(function (c) {
        var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-code', c); b.textContent = label(c);
        b.addEventListener('click', function () { setValue(c); base = c; note.className = 'pcc-ds-note'; note.textContent = fmt(L.one, { q: inp.value.trim(), c: label(c) }); inp.removeAttribute('aria-invalid'); showOnly(null); sug.innerHTML = ''; });
        sug.appendChild(b);
      });
    }
    function msg(cls, text) { note.className = 'pcc-ds-note' + (cls ? ' ' + cls : ''); note.textContent = text; if (cls === 'is-none') inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); }
    function apply() {
      var q = inp.value.trim();
      if (!q) { showOnly(null); msg('', ''); chips('', []); base = null; return; }
      if (!E) return;                                         /* index not ready yet: apply() runs again when it is */
      if (base === null) base = sel.value;                   /* selection before this search started */
      var r = search(kind, E, q);
      if (norm(q).length < 3 && !r.codes.length) { /* 1-2 letters without a match: never "No result"; suggestions starting with those letters, selection unchanged */
        var pc = prefixCodes(kind, E, q); setValue(base); showOnly(pc.length ? pc : null);
        if (pc.length > 1) { msg('', fmt(L.many, { n: pc.length, q: q })); chips(pc.length <= 6 ? L.pick : '', pc.length <= 6 ? pc : []); }
        else if (pc.length === 1) { msg('', ''); chips(L.pick, pc); }
        else { msg('', ''); chips('', []); }
        return;
      }
      if (norm(q).length < 2) { setValue(base); showOnly(r.codes.length ? r.codes : null); msg('', ''); chips('', []); return; } /* 1 character: never moves the selection */
      if (r.codes.length === 1) { setValue(r.codes[0]); showOnly(r.codes); msg('', fmt(L.one, { q: q, c: label(r.codes[0]) })); chips('', []); return; }
      if (r.codes.length > 1 && kind === 'dep' && r.exactPlace) { /* a city: its main airport, the others proposed */
        setValue(r.codes[0]); showOnly(r.codes); msg('', fmt(L.one, { q: q, c: label(r.codes[0]) })); chips(L.other, r.codes.slice(1, 6)); return;
      }
      if (r.codes.length > 1) { setValue(base); showOnly(r.codes); msg('', fmt(L.many, { n: r.codes.length, q: q })); chips(r.codes.length <= 6 ? L.pick : '', r.codes.length <= 6 ? r.codes : []); return; }
      setValue(base); showOnly(null);
      msg('is-none', fmt(L.none, { q: q, cur: label(sel.value) }));
      chips(L.sug, suggest(kind, E, q));
    }
    sel.addEventListener('change', function () { if (internal) return; if (inp.value.trim()) base = sel.value; });
    inp.addEventListener('input', apply);
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { var b = base; inp.value = ''; apply(); if (b !== null) setValue(b); }
      if (e.key === 'Enter') { e.preventDefault(); sel.focus(); }
      if (e.key === 'ArrowDown') { e.preventDefault(); sel.focus(); }
    });
    getJson(o.dataUrl).then(function (AL) { E = buildIndex(kind, order.map(function (x) { return x.value; }), o, AL); if (inp.value.trim()) apply(); });
    return { input: inp, note: note, ready: function () { return !!E; } };
  }
  w.PCCDestSearch = { attach: attach, norm: norm, _search: search, _suggest: suggest, _buildIndex: buildIndex };
})(window);
