/* PCC destination search · 16/12/2026 · shared by the planner (#pl2-to) and the Pet Desk (#gen-to).
   Bug fixed (reported 16/12/2026 08:44 KST): typing "paris" selected "Japan (HND)". The old filter kept every option whose label CONTAINED the text
   anywhere, picked the first one on each keystroke ("pa" -> Japan) and, when nothing matched any more ("par"), left that stale pick selected without a word.
   Rules now: exact or prefix match only (country names in the 6 languages, major city names, airport IATA codes); the country is selected only when exactly one
   country matches; several matches -> the list is filtered and the selection stays; no match -> localised notice and the selection from before the search is kept.
   Nothing is guessed: a city that is not in the data (e.g. Lisbon) gives the notice. Data: /assets/data/pcc-dest-aliases.json + the airport index. No external call. */
(function (w) {
  'use strict';
  var T = {
    en: { ph: 'Search a country, city or airport code', none: 'No destination found for “{q}”. Selection unchanged: {cur}.', many: '{n} destinations match “{q}”: choose one in the list.', one: '“{q}” → {c}' },
    fr: { ph: 'Chercher un pays, une ville ou un code aéroport', none: 'Aucune destination trouvée pour « {q} ». Sélection inchangée : {cur}.', many: '{n} destinations correspondent à « {q} » : choisissez-en une dans la liste.', one: '« {q} » → {c}' },
    es: { ph: 'Buscar un país, una ciudad o un código de aeropuerto', none: 'No se ha encontrado ningún destino para «{q}». Selección sin cambios: {cur}.', many: '{n} destinos coinciden con «{q}»: elija uno en la lista.', one: '«{q}» → {c}' },
    de: { ph: 'Land, Stadt oder Flughafencode suchen', none: 'Kein Reiseziel für „{q}“ gefunden. Auswahl unverändert: {cur}.', many: '{n} Reiseziele passen zu „{q}“: bitte eines in der Liste wählen.', one: '„{q}“ → {c}' },
    it: { ph: 'Cerca un paese, una città o un codice aeroportuale', none: 'Nessuna destinazione trovata per «{q}». Selezione invariata: {cur}.', many: '{n} destinazioni corrispondono a «{q}»: scegline una dall’elenco.', one: '«{q}» → {c}' },
    ja: { ph: '国・都市・空港コードで検索', none: '「{q}」に該当する目的地が見つかりません。選択は変更されていません：{cur}。', many: '「{q}」に該当する目的地が{n}件あります。一覧から選んでください。', one: '「{q}」 → {c}' }
  };
  var CSS = '.pcc-ds-note{display:block;margin:4px 0 0;font-size:.82rem;line-height:1.35;font-weight:500;color:inherit;opacity:.92}' +
    '.pcc-ds-note.is-none{font-weight:700;opacity:1;color:#ffd58a}.pcc-ds-note:empty{display:none}' +
    '.gen-field .pcc-ds-note{opacity:1}.gen-field .pcc-ds-note.is-none{color:#8a3300}' +
    'input.pcc-ds-q[aria-invalid="true"]{border-color:#ffd58a!important}' +
    '.pcc-ds-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}';
  function norm(s) {
    s = String(s == null ? '' : s);
    try { s = s.normalize('NFKC'); } catch (e) {}
    s = s.toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
    return s.replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/ł/g, 'l')
      .replace(/[’'\u2018\u0060´.,;:!?()\[\]{}"“”„«»「」\-–—_\/\\]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function fmt(s, v) { Object.keys(v).forEach(function (k) { s = s.split('{' + k + '}').join(v[k]); }); return s; }
  var cache = {};
  function loadAliases(url) {
    if (!url) return Promise.resolve(null);
    if (!cache[url]) cache[url] = fetch(url).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    return cache[url];
  }
  /* index: [{t: normalised term, c: country code, k: 'name' | 'city' | 'iata'}] restricted to the codes offered in the select */
  function buildIndex(codes, o, AL) {
    var have = {}; codes.forEach(function (c) { have[c] = 1; });
    var terms = [], owned = {};
    function add(t, c, k) { t = norm(t); if (t && have[c]) terms.push({ t: t, c: c, k: k }); }
    ((o.countries || [])).forEach(function (m) { if (m && m.names) Object.keys(m.names).forEach(function (l) { add(m.names[l], m.code, 'name'); }); });
    codes.forEach(function (c) { var opt = o.optionName && o.optionName(c); if (opt) add(opt, c, 'name'); });
    var CC = (AL && AL.countries) || {};
    Object.keys(CC).forEach(function (c) {
      (CC[c].names || []).forEach(function (x) { add(x, c, 'name'); });
      (CC[c].cities || []).forEach(function (x) { add(x, c, 'city'); owned[norm(x)] = 1; });
      (CC[c].iata || []).forEach(function (x) { add(x, c, 'iata'); owned['#' + norm(x)] = 1; });
    });
    /* airports of the departure index: city and IATA -> its country, unless the curated list already owns the term (e.g. Honolulu belongs to Hawaii) */
    ((o.airports) || []).forEach(function (a) {
      if (!a || !a.country) return;
      if (a.city && !owned[norm(a.city)]) add(a.city, a.country, 'city');
      if (a.iata && !owned['#' + norm(a.iata)]) add(a.iata, a.country, 'iata');
    });
    return terms;
  }
  /* -> { codes: [...], tier: 1 | 2 | 3 | 0 }. Tier 1: the full text is a country name, synonym or city. Tier 2: full IATA code or the start of a country name (2+ letters).
     Tier 3: the start of a city name (3+ letters). The first tier with a result wins. Matching is always from the START of the term, never inside it
     ("pa" no longer finds "Japan"), and a text that matches nothing returns no country at all. */
  function search(terms, q) {
    var n = norm(q), t1 = {}, t2 = {}, t3 = {};
    if (!n) return { codes: [], tier: 0 };
    terms.forEach(function (e) {
      if (e.t === n) { if (e.k === 'iata') t2[e.c] = 1; else t1[e.c] = 1; return; }
      if (e.k === 'iata' || e.t.indexOf(n) !== 0) return;      /* an IATA code matches only when typed in full */
      if (e.k === 'name' && n.length >= 2) t2[e.c] = 1;
      else if (e.k === 'city' && n.length >= 3) t3[e.c] = 1;
    });
    var tiers = [t1, t2, t3];
    for (var i = 0; i < 3; i++) { var k = Object.keys(tiers[i]); if (k.length) return { codes: k, tier: i + 1 }; }
    return { codes: [], tier: 0 };
  }
  function attach(sel, o) {
    o = o || {};
    if (!sel || document.getElementById(sel.id + '-q')) return null;
    var lang = T[o.lang] ? o.lang : 'en', L = T[lang];
    if (!document.getElementById('pcc-ds-css')) { var st = document.createElement('style'); st.id = 'pcc-ds-css'; st.textContent = CSS; document.head.appendChild(st); }
    var inp = document.createElement('input');
    inp.type = 'search'; inp.id = sel.id + '-q'; inp.className = (o.inputClass ? o.inputClass + ' ' : '') + 'pcc-ds-q'; inp.autocomplete = 'off';
    inp.setAttribute('autocapitalize', 'off'); inp.setAttribute('spellcheck', 'false');
    inp.setAttribute('aria-label', L.ph); inp.setAttribute('aria-controls', sel.id); inp.placeholder = L.ph;
    var note = document.createElement('span'); note.className = 'pcc-ds-note'; note.id = sel.id + '-note'; note.setAttribute('role', 'status'); note.setAttribute('aria-live', 'polite');
    inp.setAttribute('aria-describedby', note.id);
    sel.parentNode.insertBefore(inp, sel); sel.parentNode.appendChild(note);
    var terms = null, base = null;
    function names(c) { var op = [].filter.call(sel.options, function (x) { return x.value === c; })[0]; return op ? op.textContent.replace(/\s*\([A-Z]{3}\)\s*$/, '') : c; }
    if (!o.optionName) o.optionName = names;
    function optList() { return [].slice.call(sel.options); }
    var internal = false;
    function setValue(v) { if (sel.value === v) return; internal = true; sel.value = v; try { sel.dispatchEvent(new Event('change', { bubbles: true })); } finally { internal = false; } }
    function showOnly(codes) { optList().forEach(function (op) { var hit = !codes || codes.indexOf(op.value) > -1; op.hidden = !hit; op.disabled = !hit; }); }
    function apply() {
      var q = inp.value.trim();
      if (!q) { showOnly(null); note.textContent = ''; note.className = 'pcc-ds-note'; inp.removeAttribute('aria-invalid'); base = null; return; }
      if (!terms) { loadAliases(o.dataUrl).then(function (AL) { terms = buildIndex(optList().map(function (x) { return x.value; }), o, AL); apply(); }); return; }
      if (base === null) base = sel.value;                /* selection before this search started */
      var r = search(terms, q);
      if (norm(q).length < 2) { showOnly(r.codes.length ? r.codes : null); note.textContent = ''; note.className = 'pcc-ds-note'; inp.removeAttribute('aria-invalid'); setValue(base); return; } /* 1 letter: only narrows the list, never changes the selection */
      if (r.codes.length === 1) {
        showOnly(r.codes); setValue(r.codes[0]); inp.removeAttribute('aria-invalid');
        note.className = 'pcc-ds-note'; note.textContent = fmt(L.one, { q: q, c: names(r.codes[0]) });
      } else if (r.codes.length > 1) {
        showOnly(r.codes); setValue(base); inp.removeAttribute('aria-invalid');
        note.className = 'pcc-ds-note'; note.textContent = fmt(L.many, { n: r.codes.length, q: q });
      } else {
        showOnly([]); setValue(base); inp.setAttribute('aria-invalid', 'true');
        note.className = 'pcc-ds-note is-none'; note.textContent = fmt(L.none, { q: q, cur: names(sel.value) });
      }
    }
    sel.addEventListener('change', function () { if (inp.value.trim() && !internal) base = sel.value; });
    inp.addEventListener('input', apply);
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { var b = base; inp.value = ''; apply(); if (b !== null) setValue(b); }
      if (e.key === 'Enter') { e.preventDefault(); sel.focus(); }
      if (e.key === 'ArrowDown') { e.preventDefault(); sel.focus(); }
    });
    loadAliases(o.dataUrl).then(function (AL) { terms = buildIndex(optList().map(function (x) { return x.value; }), o, AL); if (inp.value.trim()) apply(); });
    return { input: inp, note: note, search: function (q) { return terms ? search(terms, q) : null; } };
  }
  w.PCCDestSearch = { attach: attach, norm: norm, _search: search, _buildIndex: buildIndex };
})(window);
