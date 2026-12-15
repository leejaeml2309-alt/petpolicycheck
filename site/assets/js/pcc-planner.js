/* PetPolicyCheck · /planner/ trip cost & itinerary generator (PCC 2.0) · 2026-12-03
   100% client-side: reads /assets/data/pcc-fees-rules.json (official fees, Field-Verified ranges, routes, estimate
   ranges: shared with /pet-travel-cost/) and /airlines/data/compare-airlines.json (verified airline rows).
   No external API, no key, nothing sent. Estimated ranges are always labelled as such, never as live prices. */
(function () {
  'use strict';
  var root = document.getElementById('pl2-app');
  if (!root) return;
  var LANG = root.getAttribute('data-lang') || 'en';
  var ALL = window.PCC_PLANNER_I18N || {};
  var S = ALL[LANG] || ALL.en || {};
  var EN = ALL.en || {};
  var LOC = { en: 'en-US', fr: 'fr-FR', de: 'de-DE', es: 'es-ES', it: 'it-IT', ja: 'ja-JP' }[LANG] || 'en-US';
  var PFX = LANG === 'en' ? '' : '/' + LANG;
  var DESTS = ['FR', 'GB', 'JP', 'DE'];
  var TIERS = ['eco', 'comfort', 'premium'];
  var R = null, AIR = {};

  function t(k, v) {
    var s = S[k] != null ? S[k] : (EN[k] != null ? EN[k] : k);
    if (v) Object.keys(v).forEach(function (n) { s = s.split('{' + n + '}').join(v[n]); });
    return s;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  var nf1 = new Intl.NumberFormat(LOC, { maximumFractionDigits: 1 });
  var cur = new Intl.NumberFormat(LOC, { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
  function usd(n) { return cur.format(Math.round(n)); }
  function rng(a, b) { return a === b ? usd(a) : usd(a) + '–' + usd(b); }
  function kg(n) { return nf1.format(Math.round(n * 10) / 10); }
  function lb(n) { return nf1.format(Math.round(n * 2.20462 * 10) / 10); }
  function loc(p) { return PFX + p; }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function parseD(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? new Date(s + 'T00:00:00Z') : null; }
  function addD(d, n) { var x = new Date(d.getTime()); x.setUTCDate(x.getUTCDate() + n); return x; }
  function fmtD(d) { return d.toLocaleDateString(LOC, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }); }
  function today() { var n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())); }
  function hav(a, b, c, d) {
    var r = Math.PI / 180, x = Math.sin((c - a) * r / 2), y = Math.sin((d - b) * r / 2);
    var h = x * x + Math.cos(a * r) * Math.cos(c * r) * y * y;
    return 2 * 6371 * Math.asin(Math.sqrt(h));
  }
  function r10(n) { return Math.round(n / 10) * 10; }

  /* ---------- state ---------- */
  var st = { from: 'JFK', to: 'FR', species: 'dog', weight: 6, carrier: 1.5, mode: 'cabin', date: '', titer: '', nights: 7, budget: 'all' };
  function readQuery() {
    var q = new URLSearchParams(location.search);
    var f = (q.get('from') || '').toUpperCase(); if (f && R.origins[f]) st.from = f;
    var to = (q.get('to') || '').toUpperCase(); if (to === 'UK') to = 'GB'; if (DESTS.indexOf(to) > -1) st.to = to;
    var sp = (q.get('species') || q.get('pet') || '').toLowerCase(); if (sp === 'dog' || sp === 'cat') st.species = sp;
    var w = parseFloat(q.get('weight')); if (w > 0 && w < 100) st.weight = w;
    var c = parseFloat(q.get('carrier')); if (c >= 0 && c < 30) st.carrier = c;
    var m = (q.get('mode') || '').toLowerCase(); if (m === 'cargo') m = 'hold'; if (m === 'cabin' || m === 'hold') st.mode = m;
    if (parseD(q.get('date'))) st.date = q.get('date');
    if (parseD(q.get('titer'))) st.titer = q.get('titer');
    var n = parseInt(q.get('nights'), 10); if (n > 0 && n < 61) st.nights = n;
    var b = (q.get('budget') || '').toLowerCase(); if (b === 'confort') b = 'comfort'; if (['eco', 'comfort', 'premium', 'all'].indexOf(b) > -1) st.budget = b;
  }
  function writeQuery() {
    var q = new URLSearchParams();
    q.set('from', st.from); q.set('to', st.to); q.set('species', st.species); q.set('weight', String(st.weight));
    if (st.carrier !== 1.5) q.set('carrier', String(st.carrier));
    q.set('mode', st.mode);
    if (st.date) q.set('date', st.date);
    if (st.titer && st.to === 'JP') q.set('titer', st.titer);
    if (st.nights !== 7) q.set('nights', String(st.nights));
    if (st.budget !== 'all') q.set('budget', st.budget);
    try { history.replaceState(null, '', location.pathname + '?' + q.toString() + location.hash); } catch (e) {}
  }

  /* ---------- rules ---------- */
  function fit(slug) {
    var a = AIR[slug], fee = (R.airline_fees || {})[slug] || {}, route = R.routes[st.to];
    var total = Math.round((st.weight + st.carrier) * 10) / 10;
    var o = { slug: slug, name: a ? (a.short || a.name) : slug, verified: a && a.verified_iso, page: loc('/airlines/' + slug + '.html'), fee: null };
    if (!a) { o.v = 'check'; o.why = t('r.cabin_unconf'); return o; }
    if (st.mode === 'hold') {
      o.fee = fee.hold_usd || null;
      if (fee.hold === 'yes') {
        if (fee.hold_max_kg && total > fee.hold_max_kg) { o.v = 'no'; o.why = t('r.hold_over', { total: kg(total), max: kg(fee.hold_max_kg) }); }
        else { o.v = 'yes'; o.why = fee.hold_max_kg ? t('r.hold_max', { max: kg(fee.hold_max_kg) }) : t('r.hold_yes'); }
      } else if (fee.hold === 'no') { o.v = 'no'; o.why = t('r.hold_no'); }
      else if (fee.hold === 'cargo') { o.v = 'check'; o.why = t('r.hold_cargo'); }
      else { o.v = 'check'; o.why = t('r.hold_check'); }
      return o;
    }
    o.fee = fee.cabin_usd || null;
    if (route && route.cabin_into === false) { o.v = 'no'; o.why = t('r.gb_cabin'); o.fee = null; return o; }
    if (a.cabin === 'no') { o.v = 'no'; o.why = t('r.cabin_no'); o.fee = null; return o; }
    if (a.cabin !== 'yes') { o.v = 'check'; o.why = t('r.cabin_unconf'); return o; }
    if (fee.region_limited) { o.v = 'check'; o.why = t('r.region'); return o; }
    var dims = (a.dims && a.dims[0] && a.dims[0].raw) || '';
    if ((a.weight_mode === 'max' || a.weight_mode === 'varies') && a.weight_kg) {
      var mx = a.weight_kg;
      if (total <= mx) { o.v = total > mx - 0.5 ? 'borderline' : 'yes'; o.why = t(o.v === 'yes' ? 'r.cabin_ok' : 'r.cabin_border', { total: kg(total), max: kg(mx) }); }
      else {
        o.v = 'no'; o.why = t('r.cabin_over', { total: kg(total), max: kg(mx) });
        var room = Math.round((mx - st.weight) * 10) / 10;
        if (room > 0.3) o.tip = t('r.tip', { kg: kg(room) });
      }
      return o;
    }
    if (a.weight_mode === 'nolimit') { o.v = 'yes'; o.why = t('r.cabin_nolimit', { size: dims || '—' }); return o; }
    o.v = 'check'; o.why = t('r.cabin_noweight'); return o;
  }
  var RANK = { yes: 0, borderline: 1, check: 2, no: 3 };

  function budget(best, rows) {
    var route = R.routes[st.to], E = R.estimates, O = R.official, F = R.field;
    var org = R.origins[st.from], a = route.arrival;
    var km = Math.round(hav(a.lat, a.lon, a.clat, a.clon) * (E.road_factor || 1.3));
    var zf = (E.zone_factor[st.to] || {})[org.zone] || 1;
    var tiers = st.budget === 'all' ? TIERS : [st.budget];
    var lines = [];
    // official
    if (best && best.fee) lines.push({ k: 'off', label: t('b.pet_fee', { airline: best.name }), v: function () { return [best.fee[0] * 2, best.fee[1] * 2]; } });
    else lines.push({ k: 'off', label: t('b.pet_fee_check', { airline: best ? best.name : '—' }), v: null, txt: t('fee.check') });
    var aph = route.needs_titer ? O.aphis_endorsement_1_2_tests_usd : O.aphis_endorsement_no_tests_usd;
    lines.push({ k: 'off', label: t(route.needs_titer ? 'b.aphis_t' : 'b.aphis'), v: function () { return [aph, aph]; } });
    if (st.species === 'dog') lines.push({ k: 'off', label: t('b.cdc'), v: function () { return [0, 0]; }, txt: t('b.free') });
    // field-verified
    lines.push({ k: 'fld', label: t('b.clinic'), v: function () { return F.clinic_health_certificate_usd; } });
    if (route.needs_titer && !st.titer) lines.push({ k: 'fld', label: t('b.favn'), v: function () { return F.clinic_favn_titer_usd; } });
    if (route.rules === 'gb') lines.push({ k: 'fld', label: t('b.reloc'), v: function () { return F.relocator_us_europe_uk_usd; } });
    // estimates
    lines.push({ k: 'est', label: function (tr) { return t('b.flight', { cls: t('cls.' + tr) }); }, v: function (tr) { var f = E.flight_rt[st.to][tr]; return [r10(f[0] * zf), r10(f[1] * zf)]; } });
    lines.push({ k: 'est', label: t('b.hotel', { n: st.nights }), v: function (tr) { var h = E.hotel_night[st.to][tr]; return [h[0] * st.nights, h[1] * st.nights]; } });
    lines.push({ k: 'est', label: t('b.taxi', { center: t('ctr.' + st.to), km: km }), v: function (tr) { var x = E.taxi_rate[tr], one = x.base + x.per_km * km; return [r10(one * 0.85 * 2), r10(one * 1.2 * 2)]; } });
    var tot = {}, off = {};
    tiers.forEach(function (tr) {
      tot[tr] = [0, 0]; off[tr] = [0, 0];
      lines.forEach(function (l) { if (!l.v) return; var v = l.v(tr); tot[tr][0] += v[0]; tot[tr][1] += v[1]; if (l.k === 'off') { off[tr][0] += v[0]; off[tr][1] += v[1]; } });
    });
    return { tiers: tiers, lines: lines, tot: tot, off: off, km: km };
  }

  function timeline() {
    var route = R.routes[st.to], D = parseD(st.date), out = [], warn = [];
    function by(n) { return D ? t('d.by', { date: fmtD(addD(D, -n)) }) : ''; }
    function win(a, b) { return D ? t('d.win', { a: fmtD(addD(D, -a)), b: fmtD(addD(D, -b)) }) : ''; }
    var now = today();
    if (D && D < now) warn.push({ c: 'bad', s: t('w.past') });
    if (route.rules === 'eu') {
      out.push({ s: t('eu.chip'), w: t('eu.chip.w'), d: by(21) });
      out.push({ s: t('eu.cert'), w: t('eu.cert.w'), d: win(10, 1) });
      out.push({ s: t('eu.arrive'), w: t('arr'), d: D ? fmtD(D) : '' });
      if (st.to === 'FR' && st.species === 'dog') out.push({ s: t('fr.cat1'), w: '', d: '', note: 1 });
      if (st.to === 'DE' && st.species === 'dog') out.push({ s: t('de.ban'), w: '', d: '', note: 1 });
    } else if (route.rules === 'gb') {
      out.push({ s: t('eu.chip'), w: t('eu.chip.w'), d: by(21) });
      out.push({ s: t('gb.route'), w: '', d: '' });
      out.push({ s: t('gb.cert'), w: t('gb.cert.w'), d: win(10, 1) });
      if (st.species === 'dog') out.push({ s: t('gb.tape'), w: t('gb.tape.w'), d: win(5, 1) });
    } else if (route.rules === 'jp') {
      var T = parseD(st.titer), earliest = T ? addD(T, 180) : addD(now, 210);
      out.push({ s: t('jp.rabies'), w: '', d: '' });
      out.push({ s: t('jp.draw'), w: '', d: T ? fmtD(T) : '' });
      out.push({ s: t('jp.wait'), w: t('jp.wait.w'), d: fmtD(earliest), hot: 1 });
      out.push({ s: t('jp.aqs'), w: t('jp.aqs.w'), d: by(40) });
      out.push({ s: t('jp.cert'), w: t('jp.cert.w'), d: win(10, 1) });
      if (T) { if (D && D < earliest) warn.push({ c: 'bad', s: t('w.jp_late', { date: fmtD(earliest) }) }); else if (D) warn.push({ c: 'ok', s: t('w.jp_ok', { date: fmtD(earliest) }) }); }
      else if (!D || D < earliest) warn.push({ c: 'bad', s: t('w.jp_scratch', { date: fmtD(earliest) }) });
    }
    if (st.species === 'dog') out.push({ s: t('ret.cdc'), w: '', d: '' });
    return { items: out, warn: warn };
  }

  /* ---------- render ---------- */
  var BADGE = { yes: 'is-ok', borderline: 'is-warn', check: 'is-chk', no: 'is-no' };
  function render() {
    if (!R) return;
    st.weight = Math.max(0.1, parseFloat($('pl2-w').value) || st.weight);
    var cw = parseFloat($('pl2-cw').value); st.carrier = isFinite(cw) && cw >= 0 ? cw : 1.5;
    st.from = $('pl2-from').value; st.to = $('pl2-to').value;
    st.date = $('pl2-date').value || ''; st.titer = $('pl2-titer').value || '';
    st.nights = Math.min(60, Math.max(1, parseInt($('pl2-n').value, 10) || 7));
    var route = R.routes[st.to], arr = route.arrival;
    $('pl2-titer-wrap').hidden = st.to !== 'JP';
    var tot = st.weight + st.carrier;
    $('pl2-total').textContent = t('in.total', { kg: kg(tot), lb: lb(tot) });
    $('pl2-wlb').textContent = lb(st.weight) + ' lb';
    $('pl2-cwlb').textContent = lb(st.carrier) + ' lb';
    [['pl2-sp', 'species'], ['pl2-mode', 'mode'], ['pl2-bud', 'budget']].forEach(function (p) {
      [].forEach.call($(p[0]).querySelectorAll('button'), function (b) { var on = b.getAttribute('data-v') === st[p[1]]; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    });

    var rows = route.airlines.map(fit).sort(function (x, y) { return RANK[x.v] - RANK[y.v]; });
    var okRows = rows.filter(function (r) { return r.v === 'yes' || r.v === 'borderline'; });
    var best = okRows.filter(function (r) { return r.fee; })[0] || okRows[0] || rows.filter(function (r) { return r.v === 'check' && r.fee; })[0] || rows.filter(function (r) { return r.v === 'check'; })[0] || null;
    if (best) rows = [best].concat(rows.filter(function (r) { return r !== best; }));
    var country = t('c.' + st.to);
    $('pl2-route').innerHTML = '<b>' + esc(st.from) + ' → ' + esc(arr.iata) + '</b> · ' + esc(country) + ' · ' + esc(t(st.species)) + ' ' + kg(st.weight) + ' kg · ' + esc(t('mode.' + st.mode));

    var h = '<table class="pl2-tbl pl2-air"><thead><tr><th>' + esc(t('col.airline')) + '</th><th>' + esc(t('col.verdict')) + '</th><th>' + esc(t('col.why')) + '</th><th>' + esc(t('col.fee')) + '</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      var fee = r.v === 'no' ? '—' : (r.fee ? t('fee.each', { fee: rng(r.fee[0], r.fee[1]) }) : t('fee.check'));
      h += '<tr' + (best && r.slug === best.slug ? ' class="is-best"' : '') + '><td data-l="' + esc(t('col.airline')) + '"><a href="' + esc(r.page) + '">' + esc(r.name) + '</a>' + (best && r.slug === best.slug ? ' <em class="pl2-best">' + esc(t('best')) + '</em>' : '') +
        (r.verified ? '<small>' + esc(t('verified', { date: fmtD(parseD(r.verified)) })) + '</small>' : '') + '</td>' +
        '<td data-l="' + esc(t('col.verdict')) + '"><span class="pl2-v ' + BADGE[r.v] + '">' + esc(t('v.' + r.v)) + '</span></td>' +
        '<td data-l="' + esc(t('col.why')) + '">' + esc(r.why) + (r.tip ? '<small class="pl2-tip">' + esc(r.tip) + '</small>' : '') + '</td>' +
        '<td data-l="' + esc(t('col.fee')) + '">' + esc(fee) + '</td></tr>';
    });
    h += '</tbody></table>';
    var warn = [];
    if (!rows.some(function (r) { return r.v === 'yes' || r.v === 'borderline'; })) warn.push({ c: 'bad', s: t('w.none') });
    if (st.mode === 'hold') warn.push({ c: 'info', s: t('w.snub') });
    $('pl2-airlines').innerHTML = '<p class="pl2-alert is-info pl2-route-note">' + esc(t('route.note')) + '</p>' + h;

    var B = budget(best, rows);
    var bh = '<p class="pl2-bsub">' + esc(t('b.sub', { n: st.nights })) + '</p><table class="pl2-tbl pl2-bud' + (B.tiers.length > 1 ? ' is-multi' : '') + '"><thead><tr><th>' + esc(t('b.item')) + '</th>';
    B.tiers.forEach(function (tr) { bh += '<th class="num">' + esc(t('tier.' + tr)) + '</th>'; });
    bh += '</tr></thead><tbody>';
    var TAG = { off: ['b.official', 'is-off'], fld: ['b.field', 'is-fld'], est: ['b.est', 'is-est'] };
    B.lines.forEach(function (l) {
      var lab = typeof l.label === 'function' ? l.label(B.tiers.length === 1 ? B.tiers[0] : 'eco') : l.label;
      if (typeof l.label === 'function' && B.tiers.length > 1) lab = t('b.flight', { cls: B.tiers.map(function (x) { return t('cls.' + x); }).join(' / ') });
      bh += '<tr><td><span class="pl2-tag ' + TAG[l.k][1] + '">' + esc(t(TAG[l.k][0])) + '</span> ' + esc(lab) + '</td>';
      B.tiers.forEach(function (tr) {
        var v = l.v ? l.v(tr) : null;
        bh += '<td class="num">' + (v ? (v[0] === 0 && v[1] === 0 && l.txt ? esc(l.txt) : esc(rng(v[0], v[1]))) : esc(l.txt || '—')) + '</td>';
      });
      bh += '</tr>';
    });
    bh += '</tbody><tfoot><tr class="pl2-tot"><th>' + esc(t('b.total')) + ' <span class="pl2-tag is-est">' + esc(t('b.est')) + '</span></th>';
    B.tiers.forEach(function (tr) { bh += '<td class="num">' + esc(rng(r10(B.tot[tr][0]), r10(B.tot[tr][1]))) + '</td>'; });
    bh += '</tr><tr class="pl2-off"><th>' + esc(t('b.total_off')) + '</th>';
    B.tiers.forEach(function (tr) { bh += '<td class="num">' + esc(rng(B.off[tr][0], B.off[tr][1])) + '</td>'; });
    bh += '</tr></tfoot></table><p class="pl2-disc">' + esc(t('b.disc')) + '</p>';
    $('pl2-budget').innerHTML = bh;

    var TL = timeline();
    var th = (st.date ? '' : '<p class="pl2-nodate">' + esc(t('t.nodate')) + '</p>') + '<ol class="pl2-tl">';
    TL.items.forEach(function (i) { th += '<li class="' + (i.note ? 'is-note' : '') + (i.hot ? ' is-hot' : '') + '"><span>' + esc(i.s) + (i.w ? ' <small>' + esc(i.w) + '</small>' : '') + '</span>' + (i.d ? '<b>' + esc(i.d) + '</b>' : '') + '</li>'; });
    th += '</ol>';
    $('pl2-timeline').innerHTML = th;
    $('pl2-warn').innerHTML = TL.warn.concat(warn).map(function (w) { return '<p class="pl2-alert is-' + w.c + '">' + esc(w.s) + '</p>'; }).join('');

    // CTAs
    var air = best ? best.slug : route.airlines[0];
    $('pl2-passport').href = loc('/passport/') + '?from=US&to=' + st.to + '&airline=' + encodeURIComponent(air) + '&pet=' + st.species + (st.date ? '&date=' + st.date : '') + '&airport=' + st.from;
    $('pl2-route-link').href = loc(route.route_page);
    $('pl2-titer-link').hidden = st.to !== 'JP';
    $('pl2-crate').href = loc('/crate-calculator/') + (st.mode === 'cabin' ? '#have-carrier' : '');
    [].forEach.call(document.querySelectorAll('.pl2-pass'), function (p) {
      var on = p.getAttribute('data-to') === st.to; p.classList.toggle('is-on', on);
    });
    writeQuery();
  }

  function seg(id, key) {
    $(id).addEventListener('click', function (e) {
      var b = e.target.closest('button[data-v]'); if (!b) return;
      st[key] = b.getAttribute('data-v'); render();
    });
  }
  function init() {
    readQuery();
    var fo = '';
    Object.keys(R.origins).forEach(function (k) { fo += '<option value="' + k + '">' + k + ' · ' + esc(R.origins[k].city) + '</option>'; });
    $('pl2-from').innerHTML = fo;
    $('pl2-to').innerHTML = DESTS.map(function (d) { return '<option value="' + d + '">' + esc(t('c.' + d)) + ' (' + R.routes[d].arrival.iata + ')</option>'; }).join('');
    $('pl2-from').value = st.from; $('pl2-to').value = st.to;
    $('pl2-w').value = st.weight; $('pl2-cw').value = st.carrier; $('pl2-n').value = st.nights;
    $('pl2-date').value = st.date; $('pl2-titer').value = st.titer;
    var td = iso(today()); $('pl2-date').min = td; $('pl2-titer').max = td;
    seg('pl2-sp', 'species'); seg('pl2-mode', 'mode'); seg('pl2-bud', 'budget');
    ['pl2-from', 'pl2-to', 'pl2-w', 'pl2-cw', 'pl2-date', 'pl2-titer', 'pl2-n'].forEach(function (id) {
      $(id).addEventListener('input', render); $(id).addEventListener('change', render);
    });
    root.classList.add('is-ready');
    render();
  }
  function getJSON(u) { return fetch(u, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }); }
  Promise.all([getJSON('/assets/data/pcc-fees-rules.json?v=20261203p'), getJSON('/airlines/data/compare-airlines.json?v=20261203p')]).then(function (x) {
    R = x[0];
    (x[1].airlines || []).forEach(function (a) { AIR[a.slug] = a; });
    init();
  }).catch(function () {
    var e = $('pl2-err'); if (e) { e.hidden = false; e.textContent = t('err.load'); }
  });
  window.PCC_PLANNER = { state: st, render: render };
})();
