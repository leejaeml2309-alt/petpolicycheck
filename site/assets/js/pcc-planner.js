/* PetPolicyCheck · /planner/ trip cost & itinerary generator (PCC 2.0) · 2026-12-03
   100% client-side: reads /assets/data/pcc-fees-rules.json (official fees, Field-Verified ranges, routes, estimate
   ranges: shared with /pet-travel-cost/) and /airlines/data/compare-airlines.json (verified airline rows).
   2026-12-15: departure and destination lists come from the generated indexes /assets/data/pcc-airports.json and
   /assets/data/pcc-countries.json (tools/gen_indexes.py). A departure x destination without verified data shows
   "not verified" and never an invented or extrapolated value. Verified data for new combinations: see R.combinations.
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
  var DESTS = ['FR', 'GB', 'JP', 'DE', 'PT', 'CH', 'NL', 'IE', 'GR', 'AT', 'BE', 'SG', 'NZ', 'BR', 'TR'];
  var BADTO = '';
  /* 01/01/2027: URL airport (from / arr) not offered in the planner lists -> never fall back silently to JFK / CDG. */
  var BADAP = [];
  var TIERS = ['eco', 'comfort', 'premium'];
  var R = null, AIR = {}, SDX = {};
  var SD_I18N = {
    en: {
      banner: 'Assistance dog mode: cabin weight, carrier size and pet fees ($0) do not apply for trained service dogs.',
      accepted: 'Trained service dog accepted in cabin ($0)',
      notice: 'Notice: ',
      forms: 'Forms: ',
      to_verify: 'To be confirmed with the airline',
      free: 'Free ($0)',
      guide_link: 'Service dog rules →',
      uk: 'UK arrival: approved routes & Animal Reception Centre (ARC) pre-clearance required.',
      ie: 'Ireland arrival: approved routes & advance arrival notification required.',
      au: 'Australia arrival: strict DAFF biosecurity permit & quarantine rules.',
      nz: 'New Zealand arrival: MPI import permit & biosecurity clearance required.',
      jp: 'Japan arrival: Animal Quarantine Service advance notice & rabies titer.',
      us: 'US international arrival: US DOT forms + CDC Dog Import Form (min. age 6 months).',
      ae: 'UAE arrival: MOCCAE import permit & veterinary clearance required.'
    },
    fr: {
      banner: 'Mode chien d’assistance : pas de limite de poids cabine, pas de sac de transport et frais animal = 0 $ pour les chiens d’assistance dressés.',
      accepted: 'Chien d’assistance dressé accepté en cabine (0 $)',
      notice: 'Délai : ',
      forms: 'Formulaires : ',
      to_verify: 'À vérifier auprès de la compagnie',
      free: 'Gratuit (0 $)',
      guide_link: 'Règles chien d’assistance →',
      uk: 'Arrivée Royaume-Uni : liaisons agréées et pré-accord Animal Reception Centre (ARC) obligatoires.',
      ie: 'Arrivée Irlande : liaisons agréées et notification préalable obligatoires.',
      au: 'Arrivée Australie : permis de biosécurité DAFF et quarantaine stricts.',
      nz: 'Arrivée Nouvelle-Zélande : permis d’importation MPI et contrôle biosécurité obligatoires.',
      jp: 'Arrivée Japon : notification Animal Quarantine Service et titrage antirabique.',
      us: 'Arrivée États-Unis (vol int.) : formulaires US DOT + CDC Dog Import Form (âge min. 6 mois).',
      ae: 'Arrivée Émirats : permis d’importation MOCCAE et contrôle vétérinaire obligatoires.'
    },
    es: {
      banner: 'Modo perro de asistencia: sin límite de peso en cabina, sin transportín y tarifa $0 para perros de asistencia entrenados.',
      accepted: 'Perro de asistencia entrenado aceptado en cabina ($0)',
      notice: 'Aviso: ',
      forms: 'Formularios: ',
      to_verify: 'Confirmar con la aerolínea',
      free: 'Gratis ($0)',
      guide_link: 'Reglas perro de asistencia →',
      uk: 'Llegada Reino Unido: rutas aprobadas y preautorización Animal Reception Centre (ARC).',
      ie: 'Llegada Irlanda: rutas aprobadas y notificación previa obligatoria.',
      au: 'Llegada Australia: permiso DAFF y cuarentena estricta.',
      nz: 'Llegada Nueva Zelanda: permiso MPI y control de bioseguridad.',
      jp: 'Llegada Japón: aviso Animal Quarantine Service y titulación antirrábica.',
      us: 'Llegada EE. UU. (int.): formularios US DOT + CDC Dog Import Form (edad mín. 6 meses).',
      ae: 'Llegada EAU: permiso MOCCAE y control veterinario.'
    },
    de: {
      banner: 'Assistenzhund-Modus: kein Kabinen-Gewichtslimit, keine Transporttasche und 0 $ Haustiergebühr für ausgebildete Assistenzhunde.',
      accepted: 'Ausgebildeter Assistenzhund in der Kabine akzeptiert (0 $)',
      notice: 'Frist: ',
      forms: 'Formulare: ',
      to_verify: 'Bei der Airline prüfen',
      free: 'Kostenlos (0 $)',
      guide_link: 'Assistenzhund-Regeln →',
      uk: 'Einreise UK: zugelassene Routen & ARC-Vorabgenehmigung erforderlich.',
      ie: 'Einreise Irland: zugelassene Routen & Voranmeldung erforderlich.',
      au: 'Einreise Australien: strenge DAFF-Biosecurity- & Quarantäneregeln.',
      nz: 'Einreise Neuseeland: MPI-Einfuhrgenehmigung erforderlich.',
      jp: 'Einreise Japan: Animal Quarantine Service Voranmeldung & Tollwuttiter.',
      us: 'Einreise USA (int.): US DOT-Formulare + CDC Dog Import Form (Mindestalter 6 Monate).',
      ae: 'Einreise VAE: MOCCAE-Einfuhrgenehmigung erforderlich.'
    },
    it: {
      banner: 'Modalità cane da assistenza: nessun limite di peso in cabina, nessun trasportino e tariffa 0 $ per cani da assistenza addestrati.',
      accepted: 'Cane da assistenza addestrato accettato in cabina (0 $)',
      notice: 'Preavviso: ',
      forms: 'Moduli: ',
      to_verify: 'Da verificare con la compagnia',
      free: 'Gratuito (0 $)',
      guide_link: 'Regole cane da assistenza →',
      uk: 'Arrivo Regno Unito: rotte approvate e pre-autorizzazione Animal Reception Centre (ARC).',
      ie: 'Arrivo Irlanda: rotte approvate e notifica anticipata obbligatoria.',
      au: 'Arrivo Australia: permesso DAFF e quarantena rigorosa.',
      nz: 'Arrivo Nuova Zelanda: permesso MPI e controllo biosicurezza.',
      jp: 'Arrivo Giappone: notifica Animal Quarantine Service e titolazione antirabbica.',
      us: 'Arrivo USA (int.): moduli US DOT + CDC Dog Import Form (età min. 6 mesi).',
      ae: 'Arrivo EAU: permesso MOCCAE e controllo veterinario.'
    },
    ja: {
      banner: '補助犬モード：訓練済み補助犬は客室重量制限・キャリー制限なし、ペット料金無料（$0）です。',
      accepted: '訓練済み補助犬の客室同伴可（無料）',
      notice: '事前申請: ',
      forms: '必要書類: ',
      to_verify: '航空会社へ要確認',
      free: '無料 ($0)',
      guide_link: '補助犬規定 →',
      uk: '英国到着：承認路線・Animal Reception Centre (ARC) 事前承認が必要。',
      ie: 'アイルランド到着：承認路線・事前通知が必要。',
      au: 'オーストラリア到着：DAFF検疫許可・厳格な検疫規定あり。',
      nz: 'ニュージーランド到着：MPI輸入許可が必要。',
      jp: '日本到着：動物検疫所への事前届出・狂犬病抗体検査が必要。',
      us: '米国到着（国際線）：US DOTフォーム＋CDC Dog Import Form（生後6か月以上）。',
      ae: 'UAE到着：MOCCAE輸入許可が必要。'
    },
    ko: {
      banner: '보조견 모드: 훈련된 보조견은 기내 중량·이동장 제한이 없으며 반려동물 요금이 무료($0)입니다.',
      accepted: '훈련된 보조견 기내 동반 가능 (무료)',
      notice: '사전 신청: ',
      forms: '필수 양식: ',
      to_verify: '항공사 확인 필요',
      free: '무료 ($0)',
      guide_link: '보조견 규정 →',
      uk: '영국 입국: 승인 노선 및 Animal Reception Centre (ARC) 사전 승인 필수.',
      ie: '아일랜드 입국: 승인 노선 및 사전 도착 통보 필수.',
      au: '호주 입국: DAFF 검역 허가 및 엄격한 검역 규정 적용.',
      nz: '뉴질랜드 입국: MPI 수입 허가 및 검역 심사 필수.',
      jp: '일본 입국: 동물검역소 사전 신고 및 광견병 항체가 검사 필수.',
      us: '미국 입국(국제선): US DOT 양식 + CDC Dog Import Form (생후 6개월 이상).',
      ae: 'UAE 입국: MOCCAE 수입 허가 및 수의 검역 필수.'
    }
  };
  function sdT() { return SD_I18N[LANG] || SD_I18N.en; }
  var SDTR = {};
  function sdVal(v) {
    var t0 = LANG !== 'en' && SDTR[LANG] && SDTR[LANG][v];
    return (t0 || v || '').replace(/\[\[|\]\]/g, function () { return ''; });
  }
  function sdCountryWarn(code) {
    var L = sdT(), m = { GB: L.uk, UK: L.uk, IE: L.ie, AU: L.au, NZ: L.nz, JP: L.jp, US: L.us, HI: L.us, AE: L.ae };
    return m[code] || '';
  }
  function syncServiceUi() {
    var isSd = st.mode === 'service';
    if (isSd) st.species = 'dog';
    var wEl = $('pl2-w'), cwEl = $('pl2-cw'), spEl = $('pl2-sp'), totEl = $('pl2-total');
    if (wEl && wEl.closest) { var wl = wEl.closest('label'); if (wl) wl.hidden = isSd; }
    if (cwEl && cwEl.closest) { var cwl = cwEl.closest('label'); if (cwl) cwl.hidden = isSd; }
    if (spEl && spEl.parentNode) spEl.parentNode.style.opacity = isSd ? '.55' : '';
    if (totEl) {
      if (isSd) {
        var cw = sdCountryWarn(st.to);
        totEl.innerHTML = '<span style="display:inline-block;padding:.35rem .65rem;background:#f6efe1;color:#0b2447;border:1.5px solid #0b2447;border-radius:8px;font-weight:700">' + esc(sdT().banner) + '</span>' +
          (cw ? '<br><span style="display:inline-block;margin-top:.35rem;padding:.35rem .65rem;background:#f6efe1;color:#962f24;border:1.5px solid #962f24;border-left:4px solid #962f24;border-radius:8px;font-weight:700">' + esc(cw) + '</span>' : '');
      }
    }
  }
  var APX = null, CTX = null, ALX = null; /* + generated airlines index */ /* generated airport / country indexes (null if unavailable) */
  var CUR = null;           /* resolved verified data of the current combination, null = not verified */
  var DEP = {}, DST = {};   /* departure / destination entries offered in the lists */
  var LEGACY_FROM = ['JFK', 'EWR', 'BOS', 'IAD', 'ATL', 'MIA', 'ORD', 'DFW', 'IAH', 'DEN', 'LAX', 'SFO', 'SEA']; /* the 13 original departures */
  var LEGACY_DESTS = DESTS.slice();

  function plannerFeeLabel() {
    var T = window.PCCCompare && window.PCCCompare.labels ? window.PCCCompare.labels(LANG) : null;
    var label = T && (st.species === 'cat' ? T.r_fee_cat : T.r_fee_dog);
    return label || t('col.fee');
  }
  function t(k, v) {
    var s = S[k] != null ? S[k] : (EN[k] != null ? EN[k] : k);
    if (v) Object.keys(v).forEach(function (n) { s = s.split('{' + n + '}').join(v[n]); });
    return s;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  var nf1 = new Intl.NumberFormat(LOC, { maximumFractionDigits: 1 });
  var cur = new Intl.NumberFormat(LOC, { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
  function usd(n) { return window.PCCPriceFormat ? window.PCCPriceFormat(n, LANG, 'USD') : cur.format(Math.round(n)); }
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
  var _defDep = iso(addD(today(), 30)), _defRet = iso(addD(today(), 37));
  var st = { from: 'JFK', arr: 'CDG', to: 'FR', species: 'dog', weight: 6, carrier: 1.5, mode: 'cabin', date: _defDep, retdate: _defRet, titer: '', nights: 7, budget: 'all', cls: 'economy', airline: '' };
  function readQuery() {
    var q = new URLSearchParams(location.search);
    BADAP = [];
    var f = (q.get('from') || '').toUpperCase(); if (f && (R.origins[f] || DEP[f])) st.from = f;
    else if (f && /^[A-Z]{3}$/.test(f)) { BADAP.push(f); st.from = ''; }
    var arr = (q.get('arr') || '').toUpperCase(); if (arr && DEP[arr]) { st.arr = arr; st.to = DEP[arr].country || st.to; }
    else if (arr && /^[A-Z]{3}$/.test(arr)) { BADAP.push(arr); st.arr = ''; }
    var to = (q.get('to') || '').toUpperCase(); if (to === 'UK') to = 'GB';
    if (to && !arr) { var mAp = Object.keys(DEP).find(function (k) { return DEP[k].country === to; }); if (mAp) { st.arr = mAp; st.to = to; } }
    var rd = q.get('retdate') || ''; if (/^\d{4}-\d{2}-\d{2}$/.test(rd)) st.retdate = rd;
    if (DESTS.indexOf(to) > -1 || DST[to]) { st.to = to; BADTO = ''; }
    else if (to) BADTO = to; /* unknown destination: never switch silently to another country */
    var sp = (q.get('species') || q.get('pet') || '').toLowerCase(); if (sp === 'dog' || sp === 'cat') st.species = sp;
    var w = parseFloat(q.get('weight')); if (w > 0 && w < 100) st.weight = w;
    var c = parseFloat(q.get('carrier')); if (c >= 0 && c < 30) st.carrier = c;
    var m = (q.get('mode') || '').toLowerCase(); if (m === 'cargo') m = 'hold'; if (m === 'assistance' || m === 'service-dog') m = 'service'; if (m === 'cabin' || m === 'hold' || m === 'service') st.mode = m;
    if (parseD(q.get('date'))) st.date = q.get('date');
    /* 01/01/2027: URL with ?date= but no ?retdate= kept the default return (today + 37 days), which can fall BEFORE the departure
       (e.g. date=2027-03-05 -> return 2027-02-07). Without an explicit return date, keep a round trip of 7 days after departure. */
    if (parseD(q.get('date')) && !/^\d{4}-\d{2}-\d{2}$/.test(rd) && st.retdate && st.date && st.retdate <= st.date) st.retdate = iso(addD(parseD(st.date), 7));
    if (parseD(q.get('titer'))) st.titer = q.get('titer');
    var n = parseInt(q.get('nights'), 10); if (n > 0 && n < 61) st.nights = n;
    var cl = (q.get('class') || '').toLowerCase(); if (cl === 'economie' || cl === 'économie' || cl === 'eco') cl = 'economy'; if (cl === 'premiere' || cl === 'première') cl = 'first';
    st.cls = CLASSES.indexOf(cl) > -1 ? cl : 'economy';
    var al = (q.get('airline') || '').toLowerCase(); if (/^[a-z0-9-]+$/.test(al)) { st.airline = al; st.airExplicit = true; }
    var cs = (q.get('cols') || '').toLowerCase().split(',').filter(function (x) { return /^[a-z0-9-]+$/.test(x); }).slice(0, 6); st.colPick = cs.length ? cs : [];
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

  /* ---------- verified data of a combination ----------
     Legacy (unchanged): the 13 original origins x the 4 original routes.
     New: R.combinations["FROM>TO"] with status "verified" (format: FORMAT-DONNEES.md). Anything else = not verified. */
  function resolve() {
    var f = st.from, d = st.to;
    if (LEGACY_FROM.indexOf(f) > -1 && LEGACY_DESTS.indexOf(d) > -1 && R.origins[f] && R.routes[d]) {
      return { origin: R.origins[f], route: R.routes[d], key: d, legacy: true };
    }
    var C = R.combinations && R.combinations[f + '>' + d];
    if (!C || C.status !== 'verified') return null;
    var key = C.estimate_key || d;
    var route = C.route || R.routes[key];
    var origin = C.origin || R.origins[f];
    var E = R.estimates || {};
    if (!origin || typeof origin.lat !== 'number' || typeof origin.lon !== 'number' || !origin.zone) return null;
    if (!route || !route.arrival || !Array.isArray(route.airlines) || !route.route_page) return null;
    if (!E.flight_rt || !E.flight_rt[key] || !E.hotel_night || !E.hotel_night[key]) return null;
    return { origin: origin, route: route, key: key, legacy: false };
  }

  /* ---------- rules ---------- */
  function fit(slug) {
    var a = AIR[slug], fee = (R.airline_fees || {})[slug] || {}, route = CUR.route;
    var total = Math.round((st.weight + st.carrier) * 10) / 10;
    var o = { slug: slug, name: a ? (a.short || a.name) : slug, verified: a && a.verified_iso, page: airlinePage(slug), fee: null };
    if (!a) {
      o.v = 'check'; o.why = t(st.mode === 'hold' ? 'r.hold_check' : 'r.cabin_unconf');
      if (st.mode === 'hold' && window.PCCAirlineFilter && window.PCCAirlineFilter.classify) {
        var h0 = classifyPair(slug).hold;
        if (h0 === 'yes') { o.v = 'yes'; o.why = t('r.hold_yes'); }
        else if (h0 === 'cargo') { o.why = t('r.hold_cargo'); }
        else if (h0 === 'no') { o.v = 'no'; o.why = t('r.hold_no'); }
      }
      return o;
    }
    if (st.mode === 'hold') {
      o.fee = fee.hold_usd || null;
      if (fee.hold === 'yes') {
        if (fee.hold_max_kg && total > fee.hold_max_kg) { o.v = 'no'; o.why = t('r.hold_over', { total: kg(total), max: kg(fee.hold_max_kg) }); }
        else { o.v = 'yes'; o.why = fee.hold_max_kg ? t('r.hold_max', { max: kg(fee.hold_max_kg) }) : t('r.hold_yes'); }
      } else if (fee.hold === 'no') { o.v = 'no'; o.why = t('r.hold_no'); }
      else if (fee.hold === 'cargo') { o.v = 'check'; o.why = t('r.hold_cargo'); }
      else { o.v = 'check'; o.why = t('r.hold_check'); }
      /* 15/12/2026 E8 residual: verdict follows the same hold status as the HOLD / CARGO column (shared classify) */
      if (window.PCCAirlineFilter && window.PCCAirlineFilter.classify) {
        var hs = classifyPair(slug).hold;
        if (hs === 'yes' && o.v === 'check') { o.v = 'yes'; if (o.why === t('r.hold_check')) o.why = t('r.hold_yes'); }
        else if (hs === 'cargo' && o.why === t('r.hold_check')) { o.why = t('r.hold_cargo'); }
        else if (hs === 'no' && o.v !== 'no') { o.v = 'no'; o.why = t('r.hold_no'); }
        else if ((hs === 'unverified' || hs === 'check') && o.v === 'yes') { o.v = 'check'; o.why = t('r.hold_check'); }
      }
      return o;
    }
    o.fee = fee.cabin_usd || null;
    if (slug === 'ana') { o.v = 'no'; o.why = t('r.cabin_no'); o.fee = null; return o; }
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
    var route = CUR.route, E = R.estimates, O = R.official, F = R.field;
    var org = CUR.origin, a = route.arrival;
    var km = Math.round(hav(a.lat, a.lon, a.clat, a.clon) * (E.road_factor || 1.3));
    var zf = (E.zone_factor[CUR.key] || {})[org.zone] || 1;
    var tiers = st.budget === 'all' ? TIERS : [st.budget];
    var lines = [];
    // official
    if (best && best.fee) lines.push({ k: 'off', label: t('b.pet_fee', { airline: best.name }), v: function () { return [best.fee[0] * 2, best.fee[1] * 2]; } });
    else lines.push({ k: 'off', label: t('b.pet_fee_check', { airline: best ? best.name : '—' }), v: null, txt: t('fee.check') });
    var aph = route.needs_titer ? O.aphis_endorsement_1_2_tests_usd : O.aphis_endorsement_no_tests_usd;
    lines.push({ k: 'off', label: t(route.needs_titer ? 'b.aphis_t' : 'b.aphis'), v: function () { return [aph, aph]; } });
    if (st.species === 'dog') lines.push({ k: 'off', label: t('b.cdc'), v: function () { return [0, 0]; }, txt: t('b.free') });
    // field-verified: same departure-country rule as the comparison table
    var voc = originCountry(st.from) || (org && org.country) || (LEGACY_FROM.indexOf(st.from) > -1 ? 'US' : null);
    var vl = window.PCCCompare && window.PCCCompare.vetLabel ? window.PCCCompare.vetLabel({ lang: LANG, pro: false, vetByOrigin: true, vetOrigin: voc || '' }) : null;
    var EVl = (E && E.vet && voc && E.vet[voc]) || null;
    if (EVl) EVl.forEach(function (x) { lines.push({ k: 'fld', label: x.label + (vl ? ' · ' + vl.yes : ''), v: x.usd ? function () { return x.usd; } : null, txt: vl ? vl.no : '—' }); });
    else if (voc === 'US') {
      lines.push({ k: 'fld', label: t('b.clinic') + (vl ? ' · ' + vl.yes : ''), v: function () { return F.clinic_health_certificate_usd; } });
      if (route.needs_titer && !st.titer) lines.push({ k: 'fld', label: t('b.favn') + (vl ? ' · ' + vl.yes : ''), v: function () { return F.clinic_favn_titer_usd; } });
    } else lines.push({ k: 'fld', label: vl ? vl.no : t('b.clinic'), v: null, txt: '—' });
    if (route.rules === 'gb') lines.push({ k: 'fld', label: t('b.reloc'), v: function () { return F.relocator_us_europe_uk_usd; } });
    // estimates
    /* 16/12/2026 Aviasales: the in-house flight_rt range is never shown as a price anymore (recently seen prices: renderPair / seenLoad) */
    /* P1: hotel removed */
    /* P1: taxi removed */
    var tot = {}, off = {};
    tiers.forEach(function (tr) {
      tot[tr] = [0, 0]; off[tr] = [0, 0];
      lines.forEach(function (l) { if (!l.v) return; var v = l.v(tr); tot[tr][0] += v[0]; tot[tr][1] += v[1]; if (l.k === 'off') { off[tr][0] += v[0]; off[tr][1] += v[1]; } });
    });
    return { tiers: tiers, lines: lines, tot: tot, off: off, km: km };
  }

  function timeline() {
    var route = CUR.route, D = parseD(st.date), out = [], warn = [];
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
  function hideBadTo() { var n = $('pl2-badto'); if (n) n.hidden = true; ['pl2-plan', 'pl2-budget', 'pl2-airlines'].forEach(function (id) { var e = $(id); if (e && e.getAttribute('data-badto')) { e.hidden = false; e.removeAttribute('data-badto'); } }); }
  function showBadTo() {
    var n = $('pl2-badto');
    if (!n) { n = document.createElement('p'); n.id = 'pl2-badto'; n.className = 'pl2-badto'; n.setAttribute('role', 'alert'); var f = $('pl2-arr') || $('pl2-to'); if (f && f.parentNode && f.parentNode.parentNode) f.parentNode.parentNode.insertBefore(n, f.parentNode.nextSibling); }
    n.textContent = t('k.badto', { code: BADTO }); n.hidden = false;
    ['pl2-plan', 'pl2-budget', 'pl2-airlines'].forEach(function (id) { var e = $(id); if (e) { e.hidden = true; e.setAttribute('data-badto', '1'); } });
    var sel = $('pl2-to'); if (sel) sel.value = '';
  }
  var BADAP_TXT = {
    en: 'Airport {codes} is not available in the planner yet. Please choose another airport.',
    fr: 'L’aéroport {codes} n’est pas encore disponible dans le planner. Choisissez un autre aéroport.',
    es: 'El aeropuerto {codes} aún no está disponible en el planificador. Elija otro aeropuerto.',
    it: 'L’aeroporto {codes} non è ancora disponibile nel planner. Scegli un altro aeroporto.',
    de: 'Der Flughafen {codes} ist im Planer noch nicht verfügbar. Bitte wählen Sie einen anderen Flughafen.',
    ja: '空港 {codes} はまだプランナーに登録されていません。別の空港を選択してください。',
    ko: '공항 {codes}은(는) 아직 플래너에서 지원되지 않습니다. 다른 공항을 선택해 주세요.'
  };
  function showBadAp() {
    var n = $('pl2-badto');
    if (!n) { n = document.createElement('p'); n.id = 'pl2-badto'; n.className = 'pl2-badto'; n.setAttribute('role', 'alert'); var f = $('pl2-arr') || $('pl2-to'); if (f && f.parentNode && f.parentNode.parentNode) f.parentNode.parentNode.insertBefore(n, f.parentNode.nextSibling); }
    n.textContent = (BADAP_TXT[LANG] || BADAP_TXT.en).split('{codes}').join(BADAP.join(', ')); n.hidden = false;
    n.setAttribute('data-pcc-unknown-airport', BADAP.join(','));
    ['pl2-plan', 'pl2-budget', 'pl2-airlines'].forEach(function (id) { var e = $(id); if (e) { e.hidden = true; e.setAttribute('data-badto', '1'); } });
    if (BADAP.length && !$('pl2-from').value) $('pl2-from').value = '';
    if ($('pl2-arr') && !st.arr) $('pl2-arr').value = '';
  }
  function render() {
    if (!R) return;
    if (window.PCCGate && window.PCCGate.hold()) return; /* 16/12/2026: result only changes on « Calculer mon plan » (pcc-gen2col.js) */
    st.weight = Math.max(0.1, parseFloat($('pl2-w').value) || st.weight);
    var cw = parseFloat($('pl2-cw').value); st.carrier = isFinite(cw) && cw >= 0 ? cw : 1.5;
    if (window.PCCCompare && window.PCCCompare.commitAirportCombos) window.PCCCompare.commitAirportCombos(); /* p13: typed airports committed before reading */
    st.from = $('pl2-from').value;
    if ($('pl2-arr')) { st.arr = $('pl2-arr').value; st.to = (DEP[st.arr] && DEP[st.arr].country) || st.to; } else if ($('pl2-to')) { st.to = $('pl2-to').value; }
    if (BADTO) { showBadTo(); return; }
    if (BADAP.length) { showBadAp(); return; }
    hideBadTo();
    st.date = ($('pl2-date') && $('pl2-date').value) || '';
    st.retdate = ($('pl2-retdate') && $('pl2-retdate').value) || '';
    st.titer = ($('pl2-titer') && $('pl2-titer').value) || '';
    st.nights = $('pl2-n') ? Math.min(60, Math.max(1, parseInt($('pl2-n').value, 10) || 7)) : 7;
    CUR = resolve();
    if (!CUR) { renderRules(); }
    else { renderLegacyCore(); }
    renderPair();
    syncClassButtons();
    if (window.PCCLayout && window.PCCLayout.planner) window.PCCLayout.planner();
    writeQuery2();
    return;
  }
  function renderLegacyCore() {
    root.classList.remove('is-unverified');
    var route = CUR.route, arr = route.arrival;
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
    var country = CUR.legacy ? t('c.' + st.to) : destName(st.to);
    $('pl2-route').innerHTML = '<b>' + esc(st.from) + ' → ' + esc(arr.iata) + '</b> · ' + esc(country) + ' · ' + (st.mode === 'service' ? esc(t('mode.service')) : esc(t(st.species)) + ' ' + kg(st.weight) + ' kg' + ' · ' + esc(t('mode.' + st.mode)));

    var h = '<table class="pl2-tbl pl2-air"><thead><tr><th>' + esc(t('col.airline')) + '</th><th>' + esc(t('col.verdict')) + '</th><th>' + esc(t('col.why')) + '</th><th>' + esc(plannerFeeLabel()) + '</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      var zf = zfee(r.slug);
      var fee = zf.state === 'verified' ? t('fee.each', { fee: zfeeText(zf) }) : zf.state === 'not_published' ? (window.PCCStatus ? window.PCCStatus.label('airline', LANG) : t('x.unverified')) : t('x.unverified');
      h += '<tr' + (best && r.slug === best.slug ? ' class="is-best"' : '') + '><td data-l="' + esc(t('col.airline')) + '">' + (r.page ? '<a href="' + esc(r.page) + '">' + esc(r.name) + '</a>' : '<span class="pl2-nolink">' + esc(r.name) + '</span>') + (best && r.slug === best.slug ? ' <em class="pl2-best">' + esc(t('best')) + '</em>' : '') +
        (r.verified ? '<small>' + esc(t('verified', { date: fmtD(parseD(r.verified)) })) + '</small>' : '') + '</td>' +
        '<td data-l="' + esc(t('col.verdict')) + '"><span class="pl2-v ' + BADGE[r.v] + '">' + esc(t('v.' + r.v)) + '</span></td>' +
        '<td data-l="' + esc(t('col.why')) + '">' + esc(r.why) + (r.tip ? '<small class="pl2-tip">' + esc(r.tip) + '</small>' : '') + '</td>' +
        '<td data-l="' + esc(plannerFeeLabel()) + '">' + unifiedFeeBlock(r.slug, zf) + '</td></tr>';
    });
    h += '</tbody></table>';
    var warn = [];
    if (!rows.some(function (r) { return r.v === 'yes' || r.v === 'borderline'; })) warn.push({ c: 'bad', s: t('w.none') });
    if (st.mode === 'hold') warn.push({ c: 'info', s: t('w.snub') });
    $('pl2-airlines').innerHTML = '<p class="pl2-sober-notice">' + esc(t('route.note')) + '</p>' + h;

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

  /* ---------- lists from the generated indexes (2026-12-15) ---------- */
  function coll(loc) { try { return new Intl.Collator(loc, { sensitivity: 'base' }); } catch (e) { return new Intl.Collator('en'); } }
  function depName(k) {
    if (R.origins[k]) return k + ' · ' + R.origins[k].city;           /* original labels kept */
    var a = DEP[k]; if (!a) return k;
    var c = (a.city && (a.city[LANG] || a.city.en)) || '';
    var nm = a.name && (a.name[LANG] || a.name.en);
    return k + ' · ' + (nm || c);                                     /* e.g. AUS · Austin-Bergstrom International */
  }
  var DO_NAMES = { en: 'Dominican Republic', fr: 'République dominicaine', de: 'Dominikanische Republik', es: 'República Dominicana', it: 'Repubblica Dominicana', ja: 'ドミニカ共和国' };
  var HI_NAMES = { en: 'Hawaii', es: 'Hawái', fr: 'Hawaï', de: 'Hawaii', it: 'Hawaii', ja: 'ハワイ' };
  function destName(code) {
    var c = DST[code]; if (!c) return t('c.' + code) !== 'c.' + code ? t('c.' + code) : code;
    return (c.names && (c.names[LANG] || c.names.en)) || c.slug;
  }
  function destLabel(code) {
    if (LEGACY_DESTS.indexOf(code) > -1 && R.routes[code]) return t('c.' + code) + ' (' + R.routes[code].arrival.iata + ')'; /* original labels kept */
    return destName(code);
  }
  function pageOf(entry) {
    if (!entry) return null;
    if (entry.pages && (entry.pages[LANG] || entry.pages.en)) return entry.pages[LANG] || entry.pages.en;
    return entry.rulePage ? (LANG === 'en' ? entry.rulePage : loc(entry.rulePage)) : null;
  }
  /* Airline page link: only when the generated index says the page exists (and is not noindex) in this
     language or in English; null = no link. If the index is unavailable, keep the legacy URL. */
  function airlinePage(slug) {
    if (!ALX || !ALX.airlines) return loc('/airlines/' + slug + '.html');
    var e = ALX.airlines.filter(function (a) { return a.slug === slug; })[0];
    return e ? pageOf(e) : null;
  }
  var GROUP_ORDER = ['US', 'CA', 'MX', 'JP', 'KR'];
  function groupName(cc) {
    var m = CTX && CTX.countries.filter(function (c) { return c.code === cc; })[0];
    if (m) return m.names[LANG] || m.names.en;
    return t('g.' + cc) !== 'g.' + cc ? t('g.' + cc) : t('g.ZZ');
  }
  /* IATA codes of the 97 published /airport/XXX/ guide pages (site/airport/XXX/), 26/12/2026 */
  var GUIDE_AIRPORTS = {ABQ: 1, AKL: 1, AMS: 1, ANC: 1, ATH: 1, ATL: 1, AUH: 1, AUS: 1, BCN: 1, BDL: 1, BHM: 1, BKK: 1, BNA: 1, BOG: 1, BOI: 1, BOS: 1, BRU: 1, BTV: 1, BWI: 1, BZN: 1, CDG: 1, CHS: 1, CLE: 1, CLT: 1, CMN: 1, CPT: 1, CRW: 1, DEL: 1, DEN: 1, DFW: 1, DSM: 1, DTW: 1, DUB: 1, DXB: 1, EWR: 1, FAR: 1, FCO: 1, FRA: 1, FSD: 1, GRU: 1, HKG: 1, HND: 1, HNL: 1, IAD: 1, IAH: 1, ICN: 1, ICT: 1, ILG: 1, IND: 1, IST: 1, JAC: 1, JAN: 1, JFK: 1, JNB: 1, KIX: 1, LAS: 1, LAX: 1, LHR: 1, LIS: 1, LIT: 1, MAD: 1, MCO: 1, MEL: 1, MEX: 1, MHT: 1, MIA: 1, MKE: 1, MNL: 1, MSP: 1, MSY: 1, MUC: 1, MXP: 1, NRT: 1, OKC: 1, OMA: 1, ORD: 1, PDX: 1, PHL: 1, PHX: 1, PVD: 1, PWM: 1, SAN: 1, SDF: 1, SEA: 1, SFO: 1, SIN: 1, SJO: 1, SLC: 1, STL: 1, SYD: 1, TPE: 1, VCE: 1, VIE: 1, YUL: 1, YVR: 1, YYZ: 1, ZRH: 1};
  function buildLists() {
    DEP = {}; DST = {};
    /* departures = every airport of our country maps (pcc-airports.json, generated from usa-airports.js + *-map-geo.js) */
    /* 02/01/2027 (Marc): every airport present on our maps, guides and airport pages is selectable (departure + arrival);
       the curated MAJOR_INTL list no longer trims the planner lists (40 codes of the 100-route sample were unreachable). */
    var _aps = (APX && APX.airports) ? APX.airports : [];
    _aps.forEach(function (a) { DEP[a.iata] = a; });
    /* 25/12/2026 generator sync (Marc): every airport that has a published /airport/XXX/ guide page is selectable in
       /planner/ (departure + arrival), even when the curated MAJOR_INTL list trims it (AUS, BNA, BTV, PDX, SAN).
       The planner still never links to /airport/ pages (gen_indexes check 4b). */
    if (APX && APX.airports) APX.airports.forEach(function (a) { if (a && a.iata && GUIDE_AIRPORTS[a.iata]) DEP[a.iata] = a; });
    if (!Object.keys(DEP).length) LEGACY_FROM.forEach(function (k) { DEP[k] = { iata: k, country: 'US', city: R.origins[k] ? R.origins[k].city : k, name: '' }; });
    if (CTX && CTX.countries) CTX.countries.forEach(function (c) { DST[c.code] = c; });
    /* destinations of the rules file (R.destinations, 15/12/2026: 14 countries + Hawaii) */
    if (R.destinations) Object.keys(R.destinations).forEach(function (code) {
      var dd = R.destinations[code];
      if (!DST[code]) DST[code] = { code: code, slug: code, names: {}, pages: {} };
      if (dd && dd.country_page && !DST[code].pages.en) {
        var cp = dd.country_page, pg = {};
        ['en', 'es', 'fr', 'de', 'it', 'ja'].forEach(function (l) { pg[l] = null; });
        pg.en = cp; DST[code].pages = pg; DST[code].rulePage = cp;
      }
      if (code === 'HI') DST[code].names = HI_NAMES;
    });
    LEGACY_DESTS.forEach(function (d) { if (!DST[d]) DST[d] = { code: d, slug: d, names: {}, pages: {} }; });
    /* 15/12/2026 independent check E5: same destinations as the Pet Desk, Dominican Republic included (desk data passport-data-desk.js, names desk-i18n.json) */
    if (!DST.DO) DST.DO = { code: 'DO', slug: 'dominican-republic', names: DO_NAMES, pages: {} };
    DESTS = Object.keys(DST);
  }
  function fillSelects() {
    var col = coll(LOC), fo = '', groups = {};
    Object.keys(DEP).forEach(function (k) { var g = DEP[k].country || 'ZZ'; (groups[g] = groups[g] || []).push(k); });
    var gk = Object.keys(groups).sort(function (a, b) {
      var ia = GROUP_ORDER.indexOf(a), ib = GROUP_ORDER.indexOf(b);
      if (a === 'ZZ') return 1; if (b === 'ZZ') return -1;
      if (ia > -1 || ib > -1) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      return col.compare(groupName(a), groupName(b));
    });
    var multi = gk.length > 1 && !!APX;
    gk.forEach(function (g) {
      var ks = groups[g].sort(function (a, b) { return col.compare(depName(a), depName(b)) || (a < b ? -1 : 1); });
      if (multi) fo += '<optgroup label="' + esc(groupName(g)) + '">';
      ks.forEach(function (k) { fo += '<option value="' + k + '" data-country="' + esc(g) + '" data-country-name="' + esc(groupName(g)) + '">' + esc(depName(k)) + '</option>'; }); /* p13: country for the grouped dropdown */
      if (multi) fo += '</optgroup>';
    });
    var blank = BADAP.length ? '<option value=""></option>' : '';
    $('pl2-from').innerHTML = blank + fo;
    if ($('pl2-arr')) $('pl2-arr').innerHTML = blank + fo;
    if ($('pl2-to')) { var dk = Object.keys(DST).sort(function (a, b) { return col.compare(destName(a), destName(b)); }); $('pl2-to').innerHTML = dk.map(function (d) { return '<option value="' + d + '">' + esc(destLabel(d)) + '</option>'; }).join(''); }
  }
  function norm(s) { s = String(s || '').toLowerCase(); try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {} return s; }

  /* ---------- not verified ---------- */

  /* ---------- entry / exit rules from R.destinations and R.origin_export (15/12/2026 data) ---------- */
  var RULE_ORDER = ['microchip', 'rabies_vaccine', 'rabies_wait', 'titer_test', 'health_certificate', 'endorsement', 'import_permit', 'quarantine', 'parasite_treatment', 'banned_breeds', 'cabin_into', 'key_deadlines', 'validity_advice'];
  function fmtDate(s) { var m = /^(\d{4}-\d{2}-\d{2})(?:[ T].*)?$/.exec(String(s || '')); var d = m ? parseD(m[1]) : null; return d ? fmtD(d) : esc(s || ''); }
  function valText(v) {
    if (v == null) return '';
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return esc(String(v));
    if (Array.isArray(v)) return '<ul class="pl2-rl">' + v.map(function (x) { return '<li>' + valText(x) + '</li>'; }).join('') + '</ul>';
    if (typeof v === 'object') {
      return '<ul class="pl2-rl">' + Object.keys(v).map(function (k) {
        var lab = t('k.' + k); if (lab === 'k.' + k) lab = k.replace(/_/g, ' ');
        var x = v[k];
        if (k === 'required' && typeof x === 'boolean') x = t(x ? 'k.yes' : 'k.no');
        return '<li><b>' + esc(lab) + ':</b> ' + valText(x) + '</li>';
      }).join('') + '</ul>';
    }
    return '';
  }
  function ruleRow(label, f, sources, field) {
    var ok = f && f.verified === true && f.value != null;
    var h = '<tr' + (field ? ' data-rule="' + esc(field) + '"' : '') + '><th scope="row">' + esc(label) + '</th><td>';
    var S = window.PCCStatus;
    if (!ok && S && S.isNotPublished(f, sources, field)) {
      /* verified:false + status not_published: sober grey shared label, official source kept */
      var meta0 = [], src0 = S.source(f, sources, field);
      if (src0) meta0.push('<a href="' + esc(src0) + '" rel="noopener" target="_blank">' + esc(t('x.source')) + '</a>');
      if (f.checked) meta0.push(esc(t('x.checked', { date: '' })) + ' ' + fmtDate(f.checked));
      h += S.badge('authority', LANG) + (meta0.length ? ' <small class="pl2-rmeta">' + meta0.join(' · ') + '</small>' : '');
      return h + '</td></tr>';
    }
    if (ok) {
      h += valText(f.value);
      /* note = internal reading note (data team), not displayed */
      var meta = [];
      if (f.source && /^https?:/.test(f.source)) meta.push('<a href="' + esc(f.source) + '" rel="noopener" target="_blank">' + esc(t('x.source')) + '</a>');
      if (f.checked) meta.push(esc(t('x.checked', { date: '' })) + ' ' + fmtDate(f.checked));
      h += '<span class="pl2-v is-ok pl2-rv">' + esc(t('x.verified')) + '</span>' + (meta.length ? ' <small class="pl2-rmeta">' + meta.join(' · ') + '</small>' : '');
    } else {
      h += '<span class="pl2-v is-chk pl2-rv">' + esc(t('x.unverified')) + '</span> <span class="pl2-rconf">' + esc(t('x.confirm')) + '</span>';
      /* note = internal reading note (data team), not displayed */
    }
    return h + '</td></tr>';
  }
  function ruleOrAdvice(obj, prefix, sources, k) {
    var f = obj[k];
    if (k === 'validity_advice' && f && f.value) {
      return '<tr data-rule="validity_advice"><th scope="row">' + esc(tAdvice('label')) + '</th><td>' +
        esc(f.value) + '<span class="pl2-v is-chk pl2-rv">' + esc(t('x.unverified')) + '</span></td></tr>';
    }
    return ruleRow(t(prefix + k), f, sources, k);
  }
  function tAdvice() {
    var labels = {"en": "Permit validity and health certificate timing", "fr": "Validité du permis et date du certificat sanitaire", "es": "Validez del permiso y fecha del certificado sanitario", "de": "Gültigkeit der Genehmigung und Datum des Gesundheitszeugnisses", "it": "Validità del permesso e data del certificato sanitario", "ja": "許可証の有効期限と健康証明書の発行時期", "ko": "허가증 유효 기간 및 건강증명서 발급 시기"};
    return labels[LANG] || labels.en;
  }
  function rulesTable(obj, prefix, sources) {
    var keys = Object.keys(obj || {});
    keys.sort(function (a, b) { var ia = RULE_ORDER.indexOf(a), ib = RULE_ORDER.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
    return '<table class="pl2-tbl pl2-rules"><tbody>' + keys.map(function (k) {
      var lab = t(prefix + k); if (lab === prefix + k) lab = k.replace(/_/g, ' ');
      return ruleOrAdvice(obj, prefix, sources, k);
    }).join('') + '</tbody></table>';
  }
  function originCountry(f) {
    var o = R.origins[f];
    if (o && o.country) return o.country;
    if (LEGACY_FROM.indexOf(f) > -1) return 'US';
    var a = DEP[f]; return a && a.country && a.country !== 'ZZ' ? a.country : null;
  }
  function renderRules() {
    root.classList.add('is-unverified');
    var tot = st.weight + st.carrier;
    $('pl2-total').textContent = t('in.total', { kg: kg(tot), lb: lb(tot) });
    $('pl2-wlb').textContent = lb(st.weight) + ' lb';
    $('pl2-cwlb').textContent = lb(st.carrier) + ' lb';
    $('pl2-titer-wrap').hidden = st.to !== 'JP';
    [['pl2-sp', 'species'], ['pl2-mode', 'mode'], ['pl2-bud', 'budget']].forEach(function (p) {
      [].forEach.call($(p[0]).querySelectorAll('button'), function (b) { var on = b.getAttribute('data-v') === st[p[1]]; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    });
    var dn = destName(st.to), dep = DEP[st.from], dst = DST[st.to];
    var depCity = R.origins[st.from] ? R.origins[st.from].city : (dep && dep.city ? (dep.city[LANG] || dep.city.en) : '');
    $('pl2-route').innerHTML = '<b translate="no">' + esc(st.from) + '</b>' + (depCity && depCity !== st.from ? ' · ' + esc(depCity) : '') + ' → ' + esc(dn) + ' · ' + (st.mode === 'service' ? esc(t('mode.service')) : esc(t(st.species)) + ' ' + kg(st.weight) + ' kg');
    var D = R.destinations && R.destinations[st.to];
    var entry = D && D.entry && D.entry[st.species];
    var links = [];
    var cp = pageOf(dst); if (cp) links.push('<a class="cc-ghost" href="' + esc(cp) + '">' + esc(t('u.country', { country: dn })) + '</a>');
    links.push('<a class="cc-ghost" href="' + esc(loc('/airlines/')) + '">' + esc(t('u.airlines')) + '</a>');
    var h;
    if (entry) {
      h = '<p class="pl2-rh">' + esc(t('x.entry', { country: dn, pet: t(st.species) })) + (D.authority ? ' <small>' + esc(D.authority) + '</small>' : '') + '</p>' +
        '<p class="pl2-rnote">' + esc(t('x.entrynote')) + '</p>' + rulesTable(st.to === 'PH' ? entry : entry, 'f.', D.sources);
      if (D.note) h += '<p class="pl2-rnote">' + esc(typeof D.note === 'string' ? D.note : '') + '</p>';
    } else {
      h = '<div class="pl2-unv"><p class="pl2-alert is-info pl2-unv-msg"><b>' + esc(t('u.title')) + '</b> ' + esc(t('u.text', { from: st.from, country: dn })) + '</p></div>';
    }
    h += '<p class="pl2-unv-links">' + links.join('') + '</p>';
    $('pl2-airlines').innerHTML = h;
    $('pl2-warn').innerHTML = '';
    /* exit rules of the departure country */
    var oc = originCountry(st.from), X = oc && R.origin_export && R.origin_export[oc];
    if (X && X.rules) {
      $('pl2-budget').innerHTML = '<p class="pl2-rh">' + esc(t('x.exit', { from: st.from })) + (X.authority ? ' <small>' + esc(X.authority) + '</small>' : '') + '</p>' + rulesTable(X.rules, 'f.', X.sources);
    } else {
      $('pl2-budget').innerHTML = '<p class="pl2-unv-short">' + esc(t('x.exit', { from: st.from })) + '</p><p class="pl2-unv-short"><span class="pl2-v is-chk">' + esc(t('x.unverified')) + '</span> ' + esc(t('x.confirm')) + '</p>';
    }
    /* budget and dated checklist: only for combinations with verified route data */
    $('pl2-timeline').innerHTML = '<p class="pl2-unv-short"><span class="pl2-v is-chk">' + esc(t('x.unverified')) + '</span> ' + esc(t('u.nobudget')) + '</p>';
    $('pl2-passport').href = loc('/passport/');
    $('pl2-route-link').href = cp || loc('/countries/');
    $('pl2-titer-link').hidden = st.to !== 'JP';
    $('pl2-crate').href = loc('/crate-calculator/') + (st.mode === 'cabin' ? '#have-carrier' : '');
    [].forEach.call(document.querySelectorAll('.pl2-pass'), function (p) { p.classList.remove('is-on'); });
    writeQuery();
  }

  function renderUnverified() {
    root.classList.add('is-unverified');
    var tot = st.weight + st.carrier;
    $('pl2-total').textContent = t('in.total', { kg: kg(tot), lb: lb(tot) });
    $('pl2-wlb').textContent = lb(st.weight) + ' lb';
    $('pl2-cwlb').textContent = lb(st.carrier) + ' lb';
    $('pl2-titer-wrap').hidden = st.to !== 'JP';
    [['pl2-sp', 'species'], ['pl2-mode', 'mode'], ['pl2-bud', 'budget']].forEach(function (p) {
      [].forEach.call($(p[0]).querySelectorAll('button'), function (b) { var on = b.getAttribute('data-v') === st[p[1]]; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    });
    var dn = destName(st.to), dep = DEP[st.from], dst = DST[st.to];
    var depCity = dep && dep.city ? (dep.city[LANG] || dep.city.en) : (R.origins[st.from] ? R.origins[st.from].city : '');
    $('pl2-route').innerHTML = '<b translate="no">' + esc(st.from) + '</b>' + (depCity && depCity !== st.from ? ' · ' + esc(depCity) : '') + ' → ' + esc(dn);
    var links = [];
    var cp = pageOf(dst); if (cp) links.push('<a class="cc-ghost" href="' + esc(cp) + '">' + esc(t('u.country', { country: dn })) + '</a>');
    links.push('<a class="cc-ghost" href="' + esc(loc('/airlines/')) + '">' + esc(t('u.airlines')) + '</a>');
    var box = '<div class="pl2-unv"><p class="pl2-alert is-info pl2-unv-msg"><b>' + esc(t('u.title')) + '</b> ' + esc(t('u.text', { from: st.from, country: dn })) + '</p>' +
      '<p class="pl2-unv-links">' + links.join('') + '</p></div>';
    $('pl2-airlines').innerHTML = box;
    $('pl2-warn').innerHTML = '';
    $('pl2-budget').innerHTML = '<p class="pl2-unv-short">' + esc(t('u.title')) + '</p>';
    $('pl2-timeline').innerHTML = '<p class="pl2-unv-short">' + esc(t('u.title')) + '</p>';
    $('pl2-passport').href = loc('/passport/');
    $('pl2-route-link').href = cp || loc('/countries/');
    $('pl2-titer-link').hidden = st.to !== 'JP';
    $('pl2-crate').href = loc('/crate-calculator/') + (st.mode === 'cabin' ? '#have-carrier' : '');
    [].forEach.call(document.querySelectorAll('.pl2-pass'), function (p) { p.classList.remove('is-on'); });
    writeQuery();
  }

  function seg(id, key) {
    $(id).addEventListener('click', function (e) {
      var b = e.target.closest('button[data-v]'); if (!b) return;
      st[key] = b.getAttribute('data-v'); render();
    });
  }

  /* ================= 15/12/2026 12:00-12:06 · pair airlines, airline selection, cabin class ================= */
  var ZNX = null;   /* airline-zones.json (lot7 parts 1+2 merged): fees by zone, banned zones */
  var CAX = null;   /* pcc-country-airlines.json: airlines documented as serving a destination country */
  var OPX = null;   /* pcc-airport-operators.json */
var DPX = null;   /* pcc-departure-countries.json: countries each airline is documented to fly from */
  var DRX = null;   /* pcc-direct-routes.json (PCC Manager lot5): confirmed direct routes, keyed FROM>TO */
  var IRX = null;   /* pcc-ignav-routes.json: persisted Ignav routes, direct or with stops */
  var CLX = null;   /* cabin-class.json (PCC Manager lot6): per-airline, per-class cabin acceptance */
  var CLASSES = ['economy', 'business', 'first'];
  var TRIP_CLASS = { economy: 0, business: 1, first: 2 };  /* Travelpayouts trip_class mapped from ?class= */  /* only economy has an existing ticket estimate; business/first: non vérifié */

  function cityOf(a) {
    if (!a || !a.city) return '';
    if (typeof a.city === 'string') return a.city;
    return a.city[LANG] || a.city.en || '';
  }
  depName = function (k) {
    var a = DEP[k];
    var c = cityOf(a) || (R.origins[k] && R.origins[k].city) || '';
    return c && c !== k ? k + ' · ' + c : k;
  };

  /* shared with Pet Desk: PCCAirlineFilter.pairGroups (pcc-airline-filter.js) */
  /* p13 (Marc, 19/12/2026): domestic route (same country, two different airports): only carriers of that country (US domestic: US carriers only) */
  var P13_DOMESTIC = {
    US: ['alaska', 'american', 'avelo', 'breeze', 'delta', 'frontier', 'hawaiian', 'jetblue', 'southwest', 'sun-country', 'united', 'allegiant'],
    CA: ['air-canada', 'westjet', 'porter', 'flair', 'air-transat'],
    MX: ['aeromexico', 'volaris', 'viva-aerobus'],
    BR: ['latam', 'gol', 'azul'],
    CO: ['avianca', 'latam', 'wingo', 'jetsmart'],
    FR: ['air-france', 'transavia', 'volotea', 'easyjet'],
    DE: ['lufthansa', 'eurowings', 'condor'],
    ES: ['iberia', 'vueling', 'air-europa', 'volotea', 'binter-canarias'],
    IT: ['ita-airways', 'volotea', 'neos', 'easyjet'],
    KR: ['korean-air', 'asiana', 'jeju-air', 'tway', 'tway-air', 'jin-air', 'air-busan', 'air-seoul', 'eastar-jet'],
    JP: ['ana', 'jal', 'peach', 'skymark', 'starflyer', 'air-do', 'solaseed-air'],
    IN: ['air-india', 'indigo', 'vistara', 'akasa-air', 'spicejet'],
    PH: ['philippine-airlines', 'cebgo', 'philippine-airasia'],
    AE: ['emirates', 'etihad-airways', 'air-arabia', 'flydubai'],
    TH: ['thai-airways', 'bangkok-airways', 'nok-air'],
    ZA: ['south-african-airways', 'flysafair']
  };
  function p13C(c) { return c === 'HI' ? 'US' : c; }
  function p13Domestic() { var dc = p13C(originCountry(st.from)), ac = p13C((DEP[st.arr] && DEP[st.arr].country) || st.to); return !!(dc && ac && dc === ac && st.from && st.arr && st.from !== st.arr); }
  function p13DomesticOk(slug, cc) {
    var L = P13_DOMESTIC[cc]; if (L) return L.indexOf(slug) > -1;
    var DC = DPX && DPX.airlines, e = DC && DC[slug]; if (!e || !e[cc] || !Array.isArray(e[cc]['*'])) return false;
    return e[cc]['*'].some(function (x) { return typeof x === 'string' && /airline of this country|national carrier/i.test(x); });
  }
  function pairAirlines() { var P = window.PCCAirlineFilter.pairGroups(st.from, st.to, { fees: R, countryAirlines: CAX, direct: DRX, depCountry: originCountry(st.from), departureCountries: DPX, operators: OPX, compare: { airlines: Object.keys(AIR).map(function (k) { return AIR[k]; }) } });
    if (p13Domestic()) { var cc = p13C(originCountry(st.from)), ok = function (x) { return p13DomesticOk(x, cc); }; P = { direct: P.direct.filter(ok), unconfirmed: P.unconfirmed.filter(ok), info: P.info, serves: P.serves, covered: P.covered }; }
    /* 01/01/2027 (Marc): persisted Ignav observations confirm this exact route, even when no live fare is available. */
    var saved = savedIgnavRoutes();
    if (saved.length) {
      P = Object.assign({}, P, { direct: P.direct.slice(), unconfirmed: P.unconfirmed.slice() });
      saved.forEach(function (r) {
        var x = r.airline;
        if (p13Domestic() && !p13DomesticOk(x, p13C(originCountry(st.from)))) return;
        var c = classifyPair(x);
        if (c.bucket === 'hidden' || c.bucket === 'unavailable') return;
        if (P.direct.indexOf(x) > -1) return;
        P.unconfirmed = P.unconfirmed.filter(function (y) { return y !== x; });
        (r.status === 'direct' ? P.direct : P.unconfirmed).push(x);
      });
    }
    /* 01/01/2027 price fix: « confirmed direct » was computed for the destination COUNTRY (directFor reads DRX[from][country]),
       so on domestic routes every airline with any nonstop from this airport inside the country was « confirmed direct »
       (SAN -> DTW: American via CLT, Delta via ATL, Breeze via CVG, Sun Country via MSP...). Keep only airlines whose documented
       nonstop from this departure area lands at the chosen arrival airport (same metro area). */
    if (st.arr && DRX && P.direct.length) {
      var keepD = [], moveU = [];
      P.direct.forEach(function (x) {
        if (directToArrival(x)) keepD.push(x); else moveU.push(x);
      });
      if (moveU.length) P = Object.assign({}, P, { direct: keepD, unconfirmed: moveU.concat(P.unconfirmed.filter(function (y) { return moveU.indexOf(y) < 0; })) });
    }
    return P; }
  function directToArrival(slug) {
    if (!DRX || !st.arr) return true;
    var deps = Object.keys(DRX).filter(function (d) { return d.charAt(0) !== '_' && nearAirport(d, st.from); });
    var documented = false;
    for (var i = 0; i < deps.length; i++) {
      var d = DRX[deps[i]]; if (!d || typeof d !== 'object' || Array.isArray(d)) continue;
      var keys = Object.keys(d);
      for (var j = 0; j < keys.length; j++) {
        var arr = d[keys[j]]; if (!Array.isArray(arr)) continue;
        for (var k = 0; k < arr.length; k++) {
          var x = arr[k];
          if (!x || x.airline !== slug || typeof x.source !== 'string' || !/^https?:\/\//.test(x.source)) continue;
          if (!x.dest_airport) return true;
          documented = true;
          if (nearAirport(x.dest_airport, st.arr)) return true;
        }
      }
    }
    /* Not documented from this airport at all (e.g. saved Ignav observation for this exact route): keep its status. */
    return !documented;
  }
  function hasPCCPage(slug) {
    if (!slug || typeof slug !== 'string') return false;
    if (!ALX || !ALX.airlines) return !!AIR[slug];
    var canonical = CA_NAMES_IGN[slug] || slug;
    return ALX.airlines.some(function (a) { return (a.slug === slug || a.slug === canonical) && a.has_page === true; });
  }
  var CA_NAMES_IGN = { tap: 'tap-air-portugal', 'LATAM Airlines': 'latam', 'GOL Linhas Aéreas': 'gol' };
  function savedIgnavRoutes() {
    if (!IRX || !Array.isArray(IRX.routes)) return [];
    return IRX.routes.filter(function (r) {
      if (!r || r.origin !== st.from || !r.airline || r.airline === 'virgin-atlantic' || !AIR[r.airline] || !hasPCCPage(r.airline)) return false;
      if (st.arr) return r.destination === st.arr;
      return r.destination_country === st.to;
    });
  }
  function ignavRoute(slug) {
    if (!slug || slug === 'virgin-atlantic' || !hasPCCPage(slug)) return null;
    var LV = liveRes(), f = LV && LV.per_airline ? LV.per_airline[slug] : null;
    if (f && f.price > 0 && st.cls === 'economy' && f.outbound) {
      var o = f.outbound;
      if (typeof o.stops === 'number' || typeof o.nonstop === 'boolean') {
        var direct = o.stops === 0 || (o.stops == null && o.nonstop === true);
        return { airline: slug, status: direct ? 'direct' : 'stops', stops: direct ? 0 : (o.stops || 1), via: o.via || [], live: true };
      }
    }
    var saved = savedIgnavRoutes();
    for (var i = 0; i < saved.length; i++) if (saved[i].airline === slug) return saved[i];
    return null;
  }
  function directFor(from, to) { return window.PCCAirlineFilter.directFor(DRX, from, to); }
  /* 15/12/2026 cible 2 point 3: Trinity Airways localised like the airline pages */
  var TW_LOC = {"fr": "Trinity Airways (anciennement T’way Air)", "de": "Trinity Airways (früher T’way Air)", "es": "Trinity Airways (antes T’way Air)", "it": "Trinity Airways (già T’way Air)", "ja": "Trinity Airways（旧T’way Air）"};
  function twName(n) { n = String(n == null ? '' : n); return (TW_LOC[LANG] && n.indexOf('formerly T’way Air') >= 0) ? n.replace(/Trinity Airways \(formerly T’way Air\)/g, TW_LOC[LANG]) : n; }
  function airlineName(slug) { var a = AIR[slug]; return twName(a ? (a.short || a.name) : ((R.airline_fees_detail || {})[slug] || {}).name || (ALX && (ALX.airlines || []).filter(function (x) { return x.slug === slug; })[0] || {}).name || slug); }

  /* per-class cabin acceptance: {state:'yes'|'no'|'not_published'|'unverified', src, checked} */
  function classAccept(slug) {
    if (st.cls === 'economy') {
      var rt = R.routes && R.routes[st.to];
      if (rt && rt.cabin_into === false) return { state: 'no' };
      var a = AIR[slug];
      if (!a || !a.cabin) return { state: 'unverified' };
      if (a.cabin === 'yes') return { state: 'yes', src: a.source_url, checked: a.verified_iso };
      if (a.cabin === 'no') return { state: 'no', src: a.source_url, checked: a.verified_iso };
      return { state: 'unverified' };
    }
    /* lot6 cabin-class.json via shared helper (never accepted by default) */
    return window.PCCAirlineFilter.classEntry(st.cls, slug, CLX);
  }
  function filterCtx(slug) {
    /* TAP explicitly records both cabin and hold transport. Cargo applies only to Lisbon–Luanda;
       the mention of cargo on that route must not classify every TAP route as cargo only. */
    var airline = AIR[slug];
    if ((slug === 'tap-air-portugal' || slug === 'tap') && airline && airline.hold === 'yes' &&
        /Lisbon[–-]Luanda pets always go as cargo\.\s*$/.test(String(airline.hold_text || ''))) {
      airline = Object.assign({}, airline);
      if (st.to === 'AO') airline.hold_text = 'Cargo only';
      else airline.hold_text = 'Yes. ' + String(airline.hold_text).replace(/Lisbon[–-]Luanda pets always go as cargo\.\s*$/, '').trim();
    }
    return { mode: st.mode, cls: st.cls, airline: airline, fee: (R.airline_fees || {})[slug] || {}, route: (R.routes && R.routes[st.to]) || {},
      originCountry: originCountry(st.from), destCountry: st.to, totalKg: Math.round((st.weight + st.carrier) * 10) / 10, cabinClass: CLX, zones: ZNX, from: st.from, toIata: null };
  }
  function classifyPair(slug) { return window.PCCAirlineFilter.classify(slug, filterCtx(slug)); }
  function statusHtml(state, src, checked) {
    var S = window.PCCStatus, h = '';
    if (state === 'yes' || state === 'verified') h = '<span class="pl2-v is-ok pl2-rv">' + esc(t('x.verified')) + '</span>';
    else if (state === 'no') h = '<span class="pl2-v is-no pl2-rv">' + esc(t('v.no')) + '</span>';
    else if (state === 'nocabin') h = '<span class="pl2-v is-no pl2-rv">' + esc(t('k.nocabin')) + '</span>';
    else if (state === 'restricted') h = '<span class="pl2-v is-chk pl2-rv">' + esc(t('k.restricted')) + '</span>';
    else if (state === 'not_published') h = S ? S.badge('airline', LANG) : '<span class="pcc-status-np">' + esc(t('x.unverified')) + '</span>';
    else h = '<span class="pl2-v is-chk pl2-rv">' + esc(t('x.unverified')) + '</span> <span class="pl2-rconf">' + esc(t('x.confirm_air')) + '</span>';
    var meta = [];
    if (src && /^https?:\/\//.test(src)) meta.push('<a href="' + esc(src) + '" rel="noopener" target="_blank">' + esc(t('x.source')) + '</a>');
    if (checked && state !== 'unverified') meta.push(esc(t('x.checked', { date: '' })) + ' ' + fmtDate(checked));
    return h + (meta.length ? ' <small class="pl2-rmeta">' + meta.join(' · ') + '</small>' : '');
  }

  function fitPair(slug) {
    var save = CUR;
    CUR = { route: (R.routes && R.routes[st.to]) || {}, origin: R.origins[st.from] || {}, key: st.to, legacy: false };
    var o;
    try { o = fit(slug); } catch (e) { o = { slug: slug, name: airlineName(slug), v: 'check', why: '', fee: null, page: airlinePage(slug) }; }
    CUR = save;
    o.name = airlineName(slug);
    return o;
  }
  function bestOf(rows) {
    var okRows = rows.filter(function (r) { return r.v === 'yes' || r.v === 'borderline'; });
    return okRows.filter(function (r) { return r.fee; })[0] || okRows[0] || rows.filter(function (r) { return r.v === 'check' && r.fee; })[0] || rows.filter(function (r) { return r.v === 'check'; })[0] || rows[0] || null;
  }

  function verdictHtml(slug, r) {
    var c = classifyPair(slug);
    if (c.over) {
      var h = '<span class="pl2-v is-no pl2-rv">' + esc(t('v.no')) + '</span><small class="pl2-tip pl2-over">' +
        esc(t(st.mode === 'hold' ? 'f.hold_over' : 'f.cabin_over', { max: kg(c.over.limit), pet: kg(st.weight), total: kg(c.over.total) })) + '</small>';
      if (c.over.tip) h += '<small class="pl2-tip pl2-overtip">' + esc(t(c.over.tip === 'hold' ? 'f.tip_hold' : 'f.tip_cabin')) + '</small>';
      return h;
    }
    return '<span class="pl2-v ' + BADGE[r.v] + '">' + esc(t('v.' + r.v)) + '</span>';
  }
  function plannerFeeSource(slug, z) {
    if (!z || !z.source) {
      if (slug === 'turkish') return 'https://www.turkishairlines.com/en-int/any-questions/traveling-with-pets/fees-for-carrying-pets/';
      return '';
    }
    return /^https?:\/\//.test(z.source) ? z.source : '';
  }
  /* Use only explicitly documented alternative prices; never calculate an exchange. */
  function quotedPlannerFee(z) {
    var existing = feeDisplay(z);
    if (!z || z.state !== 'verified' || !/^[A-Z]{3}$/.test(String(z.currency || ''))) return existing;
    var country = originCountry(st.from) || '';
    if (country === 'HI') country = 'US';
    var local = FEE_EURO[country] ? 'EUR' : (({ US:'USD', PR:'USD', VI:'USD', CA:'CAD', GB:'GBP', CH:'CHF', JP:'JPY', KR:'KRW', TR:'TRY', AU:'AUD', NZ:'NZD', SG:'SGD', BR:'BRL', MX:'MXN', DK:'DKK', NO:'NOK', SE:'SEK' })[country] || '');
    if (!local || local === z.currency) return existing;
    var q = String(z.official_quote || '').replace(/€/g, 'EUR');
    var cur = '(?:USD|EUR|CAD|GBP|CHF|KRW|JPY|AUD|NZD|SGD|MXN|BRL|TRY|CNY|DKK|NOK|SEK)';
    var num = '(?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?:\\.[0-9]+)?';
    var val = '(' + num + ')(?:\\s*[-–]\\s*(' + num + '))?';
    var pre = new RegExp('\\b(' + cur + ')\\s*' + val, 'g');
    var post = new RegExp('(?:^|[^0-9.,])' + val + '\\s*(' + cur + ')\\b', 'g');
    var n = function (v) { return v == null ? null : Number(v.replace(/,/g,'')); };
    var found = {};
    var add = function (c, a, b) {
      var key = String(a) + '/' + String(b);
      if (!found[c]) found[c] = {};
      found[c][key] = { lo:a, hi:b };
    };
    var m;
    while ((m = pre.exec(q))) add(m[1], n(m[2]), n(m[3]));
    while ((m = post.exec(q))) add(m[3], n(m[1]), n(m[2]));
    var base = z.amount != null ? z.base_amount : z.base_min;
    var baseMax = z.amount != null ? null : z.base_max;
    var primary = found[z.currency] ? Object.keys(found[z.currency]).map(function(k){return found[z.currency][k];}) : [];
    var candidates = found[local] ? Object.keys(found[local]).map(function(k){return found[local][k];}) : [];
    if (primary.length !== 1 || candidates.length !== 1) return existing;
    if (primary[0].lo !== base || primary[0].hi !== baseMax) return existing;
    var v = candidates[0];
    if ((z.amount != null) !== (v.hi == null)) return existing;
    var mult = z.businessRule ? 1 : (z.classMultiplier || 1);
    var r = function(x) { return x == null ? null : Math.round(x * mult * 100) / 100; };
    var out = Object.assign({}, z, { currency:local });
    out.amount = z.amount != null ? r(v.lo) : null;
    out.min = z.amount != null ? null : r(v.lo);
    out.max = z.amount != null ? null : r(v.hi);
    out.base_amount = z.amount != null ? v.lo : null;
    out.base_min = z.amount != null ? null : v.lo;
    out.base_max = z.amount != null ? null : v.hi;
    return out;
  }

  /* One fee presentation shared by the public planner cards and the airline catalogue. */
  function unifiedFee(slug, z) {
    var rtLabels = { en: 'Round trip: ', fr: 'Aller-retour : ', de: 'Hin- und Rückflug: ', es: 'Ida y vuelta: ', it: 'Andata e ritorno: ', ja: '往復：', ko: '왕복: ' };
    var money = function (text) {
      return String(text).replace(/(\d) ([A-Z]{3})\b/g, '$1\u00a0$2');
    };
    var rt = rtLabels[LANG] || rtLabels.en;
    var d = { source: plannerFeeSource(slug, z), sourceLabel: t('x.source'), known: false, oneWay: '', roundTrip: '', note: '' };
    if (z && z.state === 'verified' && zfeeText(z)) {
      var DZ = quotedPlannerFee(z), twice = Object.assign({}, DZ);
      ['amount','min','max'].forEach(function (k) {
        if (typeof DZ[k] === 'number') twice[k] = Math.round(DZ[k] * 200) / 100;
      });
      if (DZ.businessRule && DZ.calc_amount != null) twice.amount = Math.round(DZ.calc_amount * 200) / 100;
      d.known = true;
      d.oneWay = money(t('fee.each', { fee: zfeeText(DZ) }));
      d.roundTrip = rt + money(zfeeText(twice));
      d.note = z.businessRule ? t('f.tk_bus_rule') : z.classMultiplier ? t('f.class_mult', { cls: t('cls2.' + st.cls), pct: Math.round((z.classMultiplier - 1) * 100) }) : '';
    } else {
      d.oneWay = klmCheck(slug, z) ? (KLM_CHECK_TXT[LANG] || KLM_CHECK_TXT.en) : z && z.state === 'not_published' ? (window.PCCStatus ? window.PCCStatus.label('airline', LANG) : t('x.unverified')) : t('x.unverified');
      d.roundTrip = rt + '—';
    }
    return d;
  }
  function unifiedFeeBlock(slug, z) {
    var d = unifiedFee(slug, z);
    return '<div class="plfee plfee-block">' +
      '<b class="plfee-one' + (d.known ? '' : ' plfee-unknown') + '">' + esc(d.oneWay) + '</b>' +
      '<small class="plfee-round">' + esc(d.roundTrip) + '</small>' +
      (d.note ? '<small class="plfee-note">' + esc(d.note) + '</small>' : '') +
      (d.source ? '<a class="pl2-fee-source plfee-source" href="' + esc(d.source) + '" target="_blank" rel="noopener">' + esc(d.sourceLabel) + ' ↗</a>' : '<span class="plfee-source plfee-none">—</span>') +
      '</div>';
  }

  function airlineTable(slugs, sel, info, isDirect, syncRoutes) {
    if (!slugs.length) return '';
    /* PCC 2.0 Lot 2: sort verified/accepted airlines strictly ahead of unverified/To verify rows */
    var sortedSlugs = slugs.slice().sort(function (a, b) {
      var ra = fitPair(a), rb = fitPair(b);
      var za = zfee(a), zb = zfee(b);
      if (syncRoutes) return slugs.indexOf(a) - slugs.indexOf(b);
      var va = (RANK[ra.v] != null ? RANK[ra.v] : 9), vb = (RANK[rb.v] != null ? RANK[rb.v] : 9);
      if (va !== vb) return va - vb;
      var fa = za.state === 'verified' ? 0 : 1, fb = zb.state === 'verified' ? 0 : 1;
      if (fa !== fb) return fa - fb;
      return airlineName(a).localeCompare(airlineName(b));
    });
    var col3Head = st.mode === 'hold' ? esc(t('mode.hold')) : esc(t('col.why'));
    var h = '<table class="pl2-tbl pl2-air pl2-pair"><thead><tr><th>' + esc(t('col.airline')) + '</th><th>' + esc(t('col.verdict')) + '</th><th>' + col3Head + '</th><th>' + esc(plannerFeeLabel()) + '</th></tr></thead><tbody>';
    sortedSlugs.forEach(function (slug) {
      var r = fitPair(slug);
      var ca = classAccept(slug);
      /* 15/12/2026 independent check E8: in hold mode this column shows the hold status, never a cabin refusal */
      var hc = st.mode === 'hold' ? classifyPair(slug) : null;
      var holdCell = hc ? (hc.hold === 'yes' ? esc(t('r.hold_yes')) : hc.hold === 'cargo' ? esc(t('r.hold_cargo')) : hc.hold === 'no' ? esc(t('r.hold_no')) : esc(t('x.unverified'))) : '';
      var cabinRule = r.why ? esc(r.why) : (ca.state === 'no' ? esc(t('k.cabin_no')) : esc(t('x.unverified')));
      if (!hc && ca.state === 'no') cabinRule = esc(t('k.cabin_no'));
      if (!hc && ca.note && st.cls !== 'economy') cabinRule += '<small class="pl2-cnote"><b>' + esc(t('k.note_prefix')) + '</b> <span lang="en">' + esc(ca.note) + '</span></small>';
      var zf = zfee(slug);
      var fee = zf.state === 'verified' ? t('fee.each', { fee: zfeeText(zf) }) : zf.state === 'not_published' ? (window.PCCStatus ? window.PCCStatus.label('airline', LANG) : t('x.unverified')) : t('x.unverified');
      var on = sel === slug;
      var metaBits = [];
      if (r.page) metaBits.push('<a class="pl2-fiche" href="' + esc(r.page) + '">' + esc(t('k.fiche')) + '</a>');
      if (on) metaBits.push('<em class="pl2-best">' + esc(t('k.selected')) + '</em>');
      if (syncRoutes && syncRoutes[slug]) {
        if (syncRoutes[slug].html) metaBits.push('<span class="pl2-sync-tag is-' + syncRoutes[slug].kind + '">' + syncRoutes[slug].html + '</span>');
      } else if (isDirect && info[slug]) metaBits.push('<span class="pl2-dir-tag">' + esc(t('k.direct')) + '</span>');
      h += '<tr class="pl2-arow' + (on ? ' is-sel' : '') + '" data-airline="' + esc(slug) + '">' +
        '<td data-l="' + esc(t('col.airline')) + '"><div class="pl2-air-cell"><button type="button" class="pl2-asel" data-airline="' + esc(slug) + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span translate="no">' + esc(r.name) + '</span></button>' +
        (metaBits.length ? '<div class="pl2-air-meta">' + metaBits.join('') + '</div>' : '') + '</div></td>' +
        '<td data-l="' + esc(t('col.verdict')) + '">' + verdictHtml(slug, r) + '</td>' +
        '<td data-l="' + col3Head + '">' + (hc ? holdCell : cabinRule) + '</td>' +
        '<td data-l="' + esc(plannerFeeLabel()) + '">' + unifiedFeeBlock(slug, zf) + '</td></tr>';
    });
    return h + '</tbody></table>';
  }

  function feeDetail(slug) { return (R.airline_fees_detail || {})[slug] || null; }
  /* lot7 fee by zone (shared helper). Returns helper result. */
  /* 01/01/2027 16:14 (Marc « Hamburg Paris avec un prix pareil », 16:15 « Uniquement KLM a ce prix a cause des frais de 70 à 500 »):
     a global « all routes » range that mixes cabin, hold and intercontinental fees (KLM EUR 70-500) is never used as the pet fee
     of a short-haul cabin search (both ends in Europe, or domestic). No route-specific cabin fee in our data -> fee not verified. */
  var EUR_SHORT = { FR: 1, DE: 1, IT: 1, ES: 1, NL: 1, BE: 1, PT: 1, AT: 1, CH: 1, IE: 1, LU: 1, PL: 1, SE: 1, DK: 1, NO: 1, FI: 1, GR: 1, CZ: 1, HU: 1, GB: 1 };
  var US_TERR = { PR: 1, GU: 1, VI: 1, AS: 1, MP: 1 };
  function usDomesticTrip() {
    var o = originCountry(st.from), d = (DEP[st.arr] && DEP[st.arr].country) || st.to;
    var us = function (c) { return c === 'US' || c === 'HI' || !!US_TERR[c]; };
    return !!(o && d && us(o) && us(d));
  }
  var VET_NONE_TXT = {
    en: { eu: 'None required: EU pet passport (travel within the EU)', us: 'No export certificate for US domestic travel · Health certificate recommended (some airlines/states)', kr: 'No export certificate for domestic flights in South Korea' },
    fr: { eu: 'Aucun requis : passeport européen de l’animal (voyage dans l’UE)', us: 'Aucun certificat d’export pour un vol intérieur aux USA · Certificat de santé recommandé (certaines compagnies/États)', kr: 'Aucun certificat d’export pour un vol intérieur en Corée du Sud' },
    es: { eu: 'No necesario: pasaporte europeo para animales (viaje dentro de la UE)', us: 'Sin certificado de exportación en vuelos nacionales de EE. UU. · Certificado de salud recomendado (algunas aerolíneas/estados)', kr: 'Sin certificado de exportación en vuelos nacionales de Corea del Sur' },
    de: { eu: 'Nicht erforderlich: EU-Heimtierausweis (Reise innerhalb der EU)', us: 'Kein Ausfuhrzertifikat bei US-Inlandsflügen · Gesundheitszeugnis empfohlen (einige Airlines/Bundesstaaten)', kr: 'Kein Ausfuhrzertifikat bei Inlandsflügen in Südkorea' },
    it: { eu: 'Non necessario: passaporto europeo per animali (viaggio nell’UE)', us: 'Nessun certificato di esportazione sui voli nazionali USA · Certificato sanitario consigliato (alcune compagnie/Stati)', kr: 'Nessun certificato di esportazione sui voli nazionali in Corea del Sud' },
    ja: { eu: '不要：EUペットパスポート（EU域内の移動）', us: '米国内線では輸出用証明書は不要・健康証明書推奨（一部航空会社・州）', kr: '韓国内線では輸出用証明書は不要' },
    ko: { eu: '필요 없음: EU 반려동물 여권(EU 역내 이동)', us: '미국 국내선은 수출 증명서 불필요 · 건강증명서 권장(일부 항공사·주)', kr: '한국 국내선은 수출 증명서 불필요' }
  };
  function intraEuTrip() {
    var o = originCountry(st.from), d = st.to;
    return !!(o && d && EUR_SHORT[o] && EUR_SHORT[d] && o !== 'GB' && d !== 'GB');
  }
  /* Korean domestic flights: the APQA export quarantine fee (KRW 10,000) and international vet estimates do not apply. */
  function krDomesticTrip() {
    var o = originCountry(st.from), d = (DEP[st.arr] && DEP[st.arr].country) || st.to;
    return o === 'KR' && d === 'KR';
  }
  function shortHaulRoute() {
    var o = originCountry(st.from), d = st.to;
    if (o === 'HI') o = 'US';
    if (!o || !d) return false;
    if (o === d) return true;
    return !!(EUR_SHORT[o] && EUR_SHORT[d]);
  }
  function zfee(slug) {
    var c = filterCtx(slug); c.mode = st.mode;
    if (slug === 'ana') c.toIata = st.arr;
    var z = window.PCCAirlineFilter.zoneFee(slug, c, ZNX);
    if (z && z.state === 'verified' && z.amount == null && z.min != null && z.max != null && z.max > z.min && st.mode !== 'hold' && shortHaulRoute()
        && /all routes|range only/i.test(String(z.zone || ''))) {
      return Object.assign({}, z, { state: 'unverified', amount: null, min: null, max: null, globalRangeDropped: true });
    }
    return z;
  }
  /* Display one documented currency; preserve original data for existing budget totals. */
  var FEE_EURO = {};
  'AT BE BG HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES AD MC SM VA ME XK'.split(' ').forEach(function (c) { FEE_EURO[c] = 1; });
  function feeDisplay(z) {
    if (!z) return z;
    var parts = String(z.currency || '').split(/\s*[\/,|]\s*/).filter(Boolean);
    if (parts.length < 2 || !parts.every(function (x) { return /^[A-Z]{3}$/.test(x); })) return z;
    var country = originCountry(st.from) || '';
    if (country === 'HI') country = 'US';
    var local = FEE_EURO[country] ? 'EUR' : (({ US: 'USD', PR: 'USD', VI: 'USD', CA: 'CAD', GB: 'GBP', CH: 'CHF', JP: 'JPY', KR: 'KRW', TR: 'TRY', AU: 'AUD', NZ: 'NZD', SG: 'SGD', BR: 'BRL', MX: 'MXN' })[country] || '');
    var documented = {};
    var proportional = {};
    var re = /(\d+(?:\.\d+)?)\s*([A-Z]{3})\b/g, m, q = String(z.official_quote || '');
    while ((m = re.exec(q))) if (parts.indexOf(m[2]) > -1) proportional[m[2]] = Number(m[1]);
    var qs = Object.keys(proportional);
    var distinct = qs.some(function (k) { return proportional[k] !== proportional[qs[0]]; });
    parts.forEach(function (c) {
      if (z.currency_amounts && typeof z.currency_amounts[c] === 'number') {
        var n = z.currency_amounts[c], mult = z.businessRule ? 1 : (z.classMultiplier || 1);
        documented[c] = { amount: Math.round(n * mult * 100) / 100, min: null, max: null, base: n, baseMin: null, baseMax: null };
      } else if (distinct) {
        if (proportional[c] != null && z.amount != null) {
          var n2 = proportional[c], m2 = z.businessRule ? 1 : (z.classMultiplier || 1);
          documented[c] = { amount: Math.round(n2 * m2 * 100) / 100, min: null, max: null, base: n2, baseMin: null, baseMax: null };
        }
      } else if (z.amount != null || (z.min != null && z.max != null)) {
        documented[c] = { amount: z.amount, min: z.min, max: z.max, base: z.base_amount, baseMin: z.base_min, baseMax: z.base_max };
      }
    });
    var available = parts.filter(function (c) { return !!documented[c]; });
    if (!available.length) return z;
    /* Air France: euros from Europe, CAD from Canada, USD from the US and other countries. */
    if (z.airline_id === 'air-france' && country) {
      var europe = FEE_EURO[country] || ['GB','CH','IS','LI','NO','PL','SE','DK','CZ','HU','RO','RS','BA','AL','MK','UA','MT'].indexOf(country) > -1;
      local = europe ? 'EUR' : country === 'CA' ? 'CAD' : 'USD';
    }
    var chosen = documented[local] ? local : available[0], v = documented[chosen];
    return Object.assign({}, z, { currency: chosen, multiCurrency: true, amount: v.amount, min: v.min, max: v.max, base_amount: v.base, base_min: v.baseMin, base_max: v.baseMax });
  }
  function zfeeText(z) {
    z = feeDisplay(z);
    var cur = z.currency ? ' ' + z.currency : '';
    var pre = z.from ? t('f.from_amount') + ' ' : '';
    var suf = '';
    /* 15/12/2026 cible 2 point 4: JA puts 「から」 after the amount (250 USD から) */
    if (z.from && LANG === 'ja') { pre = ''; suf = ' から'; }
    if (z.amount != null) return pre + z.amount + cur + suf;
    if (z.min != null && z.max != null) return z.min + '–' + z.max + cur;
    return '';
  }
  function zfeeUsd(z) { return z.state === 'verified' && /(^|\/)USD(\/|$)/.test(z.currency || ''); }
  function zfeeHtml(z) {
    if (z.state === 'verified') return esc(t('fee.each', { fee: zfeeText(z) })) + ' ' + statusHtml('verified', z.source, z.read_at) + (z.zone ? ' <small class="pl2-rmeta">' + esc(z.zone) + '</small>' : '') + zfeeExtra(z);
    if (z.state === 'not_published') return statusHtml('not_published', z.source, z.read_at);
    return statusHtml('unverified', z.source, null);
  }
  function zfeeExtra(z) {
    var h = '';
    if (z.businessRule) h += ' <small class="pl2-rmeta">' + esc(t('f.tk_bus_rule')) + '</small>';
    else if (z.classMultiplier) h += ' <small class="pl2-rmeta">' + esc(t('f.class_mult', { cls: t('cls2.' + st.cls), pct: Math.round((z.classMultiplier - 1) * 100) })) + (z.base_amount != null ? ' (' + esc(String(feeDisplay(z).base_amount) + (feeDisplay(z).currency ? ' ' + feeDisplay(z).currency : '')) + ')' : '') + (z.classNote ? ' · <span lang="en">' + esc(z.classNote) + '</span>' : '') + '</small>';
    if (z.state === 'verified' && z.public_note) h += ' <small class="pl2-rmeta" lang="en">' + esc(z.public_note) + (z.calculator ? ' <a href="' + esc(z.calculator) + '" target="_blank" rel="noopener">' + esc(t('f.calculator')) + '</a>' : '') + '</small>';
    return h;
  }
  function detailPlan(slug, direct) {
    var r = fitPair(slug), fd = feeDetail(slug), fees = (R.airline_fees || {})[slug] || {};
    var h = '<div class="pl2-plan" id="pl2-plan"><p class="pl2-rh">' + esc(t('k.plan', { airline: r.name, cls: t('cls2.' + st.cls) })) + '</p>';
    h += '<p class="pl2-rnote"><b translate="no">' + esc(st.from) + '</b> → ' + esc(destName(st.to)) + ' · ' + esc(direct ? t('k.direct') : t('k.unconf_short')) + (r.page ? ' · <a class="pl2-fiche" href="' + esc(r.page) + '">' + esc(t('k.fiche')) + '</a>' : '') + '</p>';
    h += '<table class="pl2-tbl pl2-rules pl2-costs"><tbody>';
    /* cabin / hold pet fee of this airline */
    var mode = st.mode;
    h += '<tr><th scope="row">' + esc(t(mode === 'hold' ? 'k.fee_hold' : 'k.fee_cabin', { airline: r.name })) + '</th><td>' + zfeeHtml(zfee(slug));
    h += '</td></tr>';
    /* weight limits (verified comparator data) */
    var a = AIR[slug];
    h += '<tr><th scope="row">' + esc(t('k.weight')) + '</th><td>';
    if (a && a.weight_text) h += esc(a.weight_text) + ' ' + statusHtml('verified', a.weight_verification ? a.weight_verification.source : a.source_url, a.weight_verification ? a.weight_verification.checked : a.verified_iso);
    else h += statusHtml('unverified');
    h += '</td></tr>';
    /* cabin acceptance in the selected class */
    var ca = classAccept(slug);
    h += '<tr><th scope="row">' + esc(t('k.class_accept', { cls: t('cls2.' + st.cls) })) + '</th><td>' + (ca.state === 'yes' ? esc(t('k.cabin_yes')) + ' ' : ca.state === 'no' ? esc(t('k.cabin_no')) + ' ' : '') + statusHtml(ca.state, ca.src, ca.checked) + (ca.note && st.cls !== 'economy' ? '<small class="pl2-cnote"><b>' + esc(t('k.note_prefix')) + '</b> <span lang="en">' + esc(ca.note) + '</span></small>' : '') + '</td></tr>';
    /* crate / carrier */
    h += '<tr><th scope="row">' + esc(t(mode === 'hold' ? 'k.crate' : 'k.carrier')) + '</th><td>';
    if (a && a.size_text) h += esc(a.size_text) + ' ' + statusHtml('verified', a.source_url, a.verified_iso);
    else h += statusHtml('unverified');
    h += '</td></tr>';
    h += '</tbody></table>';

    /* country + document fees and rules of the destination, each with its status */
    var D = R.destinations && R.destinations[st.to];
    var entry = D && D.entry && D.entry[st.species];
    if (entry) {
      h += '<p class="pl2-rh" data-part="entry">' + esc(t('x.entry', { country: destName(st.to), pet: t(st.species) })) + (D.authority ? ' <small>' + esc(D.authority) + '</small>' : '') + '</p>' + rulesTable(st.to === 'PH' ? entry : entry, 'f.', D.sources);
    }
    var oc = originCountry(st.from), X = oc && R.origin_export && R.origin_export[oc];
    if (X && X.rules) h += '<p class="pl2-rh" data-part="exit">' + esc(t('x.exit', { from: st.from })) + (X.authority ? ' <small>' + esc(X.authority) + '</small>' : '') + '</p>' + rulesTable(X.rules, 'f.', X.sources);
    h += '</div>';
    return h;
  }

  /* ONE total for the selected airline + class; official fees total separately; hotel/taxi optional estimates */
  /* per-class pet fee, when PCC Manager provides fee_by_class: {economy:[..]|number, business:..., first:...} on airline_fees or airline_fees_detail.
     Absent -> single fee as today. */
  function feeByClass(slug, fd) {
    if (st.mode === 'hold') return null;
    var fees = (R.airline_fees || {})[slug] || {};
    var fb = fees.fee_by_class || (fd && fd.fee_by_class);
    var v = fb && fb[st.cls];
    if (typeof v === 'number') return [v, v];
    if (Array.isArray(v) && v.length) return [v[0], v[v.length - 1]];
    return null;
  }
  /* 16/12/2026 (Marc): official fees of one airline, shared by its budget table and the « Budget complet » headline */
  function pairFees(slug) {
    var r = fitPair(slug), fees = (R.airline_fees || {})[slug] || {}, fd = feeDetail(slug);
    var lines = [], offTot = [0, 0], offKnown = true, offText = [];
    var E = R.estimates || {}, O = R.official || {};
    var ZF = zfee(slug), feeLabel = t(st.mode === 'hold' ? 'k.fee_hold' : 'k.fee_cabin', { airline: r.name });
    var offCalc = false, offStates = [];
    if (ZF.state === 'verified' && zfeeUsd(ZF) && ZF.businessRule) {
      var blo = ZF.amount != null ? ZF.amount : ZF.min, bhi = ZF.amount != null ? ZF.amount : ZF.max;
      lines.push({ k: 'off', label: feeLabel + ' × 2', text: zfeeText(ZF) + ' × 2 · ' + t('f.tk_bus_rule'), tk: { rule: t('f.tk_bus_rule'), calc: ZF.calc_amount, base: zfeeText(ZF) } });
      offTot[0] += ZF.calc_amount * 2; offTot[1] += ZF.calc_amount * 2; offCalc = true;
    } else if (ZF.state === 'verified' && zfeeUsd(ZF) && !ZF.from) {
      var lo = ZF.amount != null ? ZF.amount : ZF.min, hi = ZF.amount != null ? ZF.amount : ZF.max;
      lines.push({ k: 'off', label: feeLabel + ' × 2' + (ZF.classMultiplier ? ' (' + t('f.class_mult', { cls: t('cls2.' + st.cls), pct: Math.round((ZF.classMultiplier - 1) * 100) }) + ')' : ''), v: [lo * 2, hi * 2] }); offTot[0] += lo * 2; offTot[1] += hi * 2;
    } else if (ZF.state === 'verified') {
      lines.push({ k: 'off', label: feeLabel + ' × 2', text: zfeeText(ZF) + ' × 2' + (ZF.classMultiplier ? ' (' + t('f.class_mult', { cls: t('cls2.' + st.cls), pct: Math.round((ZF.classMultiplier - 1) * 100) }) + ')' : '') }); offKnown = false; offText.push(zfeeText(ZF) + ' × 2');
    } else { lines.push({ k: 'off', label: feeLabel, txt: ZF.state === 'not_published' ? 'NP' : 'U' }); offKnown = false; offStates.push(ZF.state); }
    var rt = R.routes && R.routes[st.to];
    if (rt && originCountry(st.from) === 'US' && O.aphis_endorsement_no_tests_usd != null) {
      var aph = rt.needs_titer ? O.aphis_endorsement_1_2_tests_usd : O.aphis_endorsement_no_tests_usd;
      lines.push({ k: 'off', label: t(rt.needs_titer ? 'b.aphis_t' : 'b.aphis'), v: [aph, aph] }); offTot[0] += aph; offTot[1] += aph;
      if (st.species === 'dog' && st.to !== 'US') lines.push({ k: 'off', label: t('b.cdc'), v: [0, 0], free: 1 });
    }
    return { r: r, lines: lines, offTot: offTot, offKnown: offKnown, offText: offText, offStates: offStates, offCalc: offCalc };
  }
  /* optional estimates (hotel nights, taxi), never official */
  function optEst() {
    var E = R.estimates || {}, rt = R.routes && R.routes[st.to], opt = [];
    /* P1: hotel removed */
    var arr = rt && rt.arrival;
    if (arr && E.taxi_rate && E.taxi_rate.eco && typeof arr.clat === 'number') {
      var km = Math.round(hav(arr.lat, arr.lon, arr.clat, arr.clon) * (E.road_factor || 1.3)), x = E.taxi_rate.eco, one = x.base + x.per_km * km;
      /* P1: taxi removed */
    }
    return opt;
  }
  function pairBudget(slug) {
    var PF = pairFees(slug), r = PF.r, lines = PF.lines.slice(), offTot = PF.offTot, offKnown = PF.offKnown, offText = PF.offText, offStates = PF.offStates, offCalc = PF.offCalc;
    var rt = R.routes && R.routes[st.to];
    /* 16/12/2026 Aviasales (Marc): no in-house ticket range. The free planner shows only the single cheapest RECENTLY SEEN price of the
       route among the listed airlines (block #pl2-seen below, filled by seenLoad); it is never added to one airline's total. */
    var ticket = null;
    lines.push({ k: 'seen', label: t('s.row', { cls: t('cls2.' + st.cls) }), v: null, txt: 'SEEN' });
    var h = '<div class="pl2-bud2" id="pl2-bud2" data-airline="' + esc(slug) + '"><div class="pl2-full" id="pl2-full" aria-live="polite"></div><p class="pl2-rh">' + esc(t('k.budget_for', { airline: r.name, cls: t('cls2.' + st.cls) })) + '</p>';
    h += '<table class="pl2-tbl pl2-bud"><thead><tr><th>' + esc(t('b.item')) + '</th><th class="num">USD</th></tr></thead><tbody>';
    var TAG = { off: ['b.official', 'is-off'], est: ['b.est', 'is-est'], live: ['f.live', 'is-off'] };
    lines.forEach(function (l) {
      h += '<tr' + (l.tk ? ' data-tk-rule="' + esc(l.tk.rule) + '" data-tk-calc="' + esc(String(l.tk.calc)) + '" data-tk-base="' + esc(l.tk.base) + '"' : '') + (l.k === 'seen' ? ' class="pl2-tkt"' : '') + '><td>' + (TAG[l.k] ? '<span class="pl2-tag ' + TAG[l.k][1] + '">' + esc(t(TAG[l.k][0])) + '</span> ' : '') + esc(l.label) + '</td><td class="num">';
      if (l.v) h += l.free ? esc(t('b.free')) : esc(rng(l.v[0], l.v[1]));
      else if (l.text) h += esc(l.text);
      else if (l.txt === 'NP') h += (window.PCCStatus ? window.PCCStatus.badge('airline', LANG) : esc(t('x.unverified')));
      else if (l.txt === 'SEEN') h += '<span class="pl2-v is-chk pl2-nofare">' + esc(t('s.not_incl')) + '</span>';
      else if (l.txt === 'NA') h += '<span class="pl2-v is-chk pl2-nofare">' + esc(t('f.nofare')) + '</span>';
      else if (l.txt === 'NADEP') h += '<span class="pl2-v is-chk pl2-nofare">' + esc(t('f.nodep')) + '</span>';
      else h += '<span class="pl2-v is-chk">' + esc(t('x.unverified')) + '</span>';
      h += '</td></tr>';
    });
    h += '</tbody><tfoot>';
    /* 16/12/2026 Aviasales: no ticket estimate -> the total is the official fees only, never labelled "ticket estimate" */
    /* 16/12/2026: label without « ticket not included »; that mention only shows (paintTotRow) when the ticket is really not in the Budget complet */
    h += '<tr class="pl2-tot"><th data-base="' + esc(t('k.budget_for', { airline: r.name, cls: t('cls2.' + st.cls) })) + '">' + esc(t('k.budget_for', { airline: r.name, cls: t('cls2.' + st.cls) })) + '</th><td class="num">';
    if (ticket && offKnown) h += esc(rng(r10(ticket[0] + offTot[0]), r10(ticket[1] + offTot[1]))) + (offCalc ? ' <small class="pl2-tip">' + esc(t('f.tk_calc')) + '</small>' : '');
    else if (ticket) h += esc(rng(r10(ticket[0] + offTot[0]), r10(ticket[1] + offTot[1]))) + '<small class="pl2-tip">' + esc(t('k.partial')) + '</small>';
    else h += '<span class="pl2-v is-chk pl2-nofare">' + esc(t('s.tot_noticket')) + '</span>';
    h += '</td></tr>';
    var offStr = offText.length ? ((offTot[0] > 0 || offTot[1] > 0) ? rng(offTot[0], offTot[1]) + ' + ' : '') + offText.join(' + ') : rng(offTot[0], offTot[1]);
    /* 15/12/2026 independent check E6: an unknown pet fee is never counted as 0 */
    var offHtml;
    if (offKnown) offHtml = esc(offStr);
    else {
      var stTxt = !offStates.length ? '' : offStates.indexOf('not_published') > -1 && offStates.every(function (x) { return x === 'not_published'; }) ? (window.PCCStatus ? window.PCCStatus.badge('airline', LANG) : esc(t('x.unverified'))) : '<span class="pl2-v is-chk">' + esc(t('x.unverified')) + '</span>';
      var knownPart = (offTot[0] > 0 || offTot[1] > 0 || offText.length) ? esc(offStr) + ' + ' : '';
      offHtml = (stTxt ? knownPart : knownPart.replace(/ \+ $/, '')) + stTxt + (stTxt ? ' ' : '') + '<small class="pl2-tip">' + esc(t('k.partial')) + '</small>';
    }
    if (offCalc) offHtml += ' <small class="pl2-tip">' + esc(t('f.tk_calc')) + '</small>';
    h += '<tr class="pl2-off"><th>' + esc(t('b.total_off')) + '</th><td class="num">' + offHtml + '</td></tr>';
    h += '</tfoot></table>';
    /* optional lines, estimates */
    var opt = optEst();
    if (opt.length) {
      h += '<p class="pl2-rh pl2-opt-h">' + esc(t('k.optional')) + '</p><table class="pl2-tbl pl2-bud pl2-opt"><tbody>';
      opt.forEach(function (o) { h += '<tr><td><span class="pl2-tag is-est">' + esc(t('b.est')) + '</span> ' + esc(o[0]) + ' <small>' + esc(t('k.optional_note')) + '</small></td><td class="num">' + esc(rng(o[1][0], o[1][1])) + '</td></tr>'; });
      h += '</tbody></table>';
    }
    h += '<div class="pl2-seen" id="pl2-seen" aria-live="polite"></div>';
    h += '<p class="pl2-disc">' + esc(t('b.disc')) + '</p></div>';
    return h;
  }

  /* 16/12/2026 Aviasales: recently SEEN prices, server side (Supabase function petdesk, action seen-fare: token never in the browser,
     cache + daily refresh, rate-limited). One request per route/class/airline list; answers kept in window.PCC_PLANNER_FARES. */
  var SEEN_LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  var SEEN_API = SEEN_LOCAL ? '/fn/petdesk/seen-fare' : 'https://uouccgyeujtmbeeneuwq.supabase.co/functions/v1/petdesk/seen-fare';
  var SEEN_PUB = 'sb_publishable_J3NaUoRdx7d5FBDfsFqGFQ__GY9uwYo';
  window.PCC_PLANNER_FARES = window.PCC_PLANNER_FARES || {};
  var SEEN_TRIED = {};   /* keys whose request finished (even busy/off): the default airline is then decided */
  /* 16/12/2026 NO-GO PR #32: real airports of the seen fare (API origin_airport / destination_airport), e.g. « LAX → NRT (Narita) » */
  function apCity(iata) { var a = APX && APX.airports && APX.airports.filter(function (x) { return x.iata === iata; })[0]; return a && a.city ? a.city : ''; }
  function apTxt(iata) { var c = apCity(iata); return iata + (c ? ' (' + c + ')' : ''); }
  function fareRoute(f) { return apTxt(f.origin_airport) + ' → ' + apTxt(f.destination_airport); }
  function seenDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? fmtD(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))) : ''; }
  function seenHtml(res, n) {
    var h = '<p class="pl2-rh">' + esc(t('s.title')) + ' <span class="pl2-tag is-est">' + esc(t('s.label')) + '</span></p>';
    if (!res) return h + '<p class="pl2-seen-msg">' + esc(t('s.loading')) + '</p>';
    if (res.status === 'no_class') return h + '<p class="pl2-seen-msg"><span class="pl2-v is-chk">' + esc(t('s.no_class', { cls: t('cls2.' + st.cls), eco: t('cls2.economy') })) + '</span></p>';
    if (res.status !== 'ok' || !res.fare) return h + '<p class="pl2-seen-msg"><span class="pl2-v is-chk">' + esc(t(res.status === 'none' ? 's.none' : 's.busy')) + '</span></p>';
    var f = res.fare, slug = f.airline_slug, nm = slug ? airlineName(slug) : f.airline_iata;
    var stops = f.transfers === 0 ? t('s.direct') : f.transfers === 1 ? t('s.stop1') : t('s.stopn', { n: f.transfers });
    h += '<p class="pl2-seen-among">' + esc(n > 1 ? t('s.among', { n: n }) : t('s.among1')) + '</p>';
    h += '<table class="pl2-tbl pl2-bud pl2-seen-t"><tbody>';
    h += '<tr><td>' + esc(t('s.airline')) + '</td><td class="num">' + esc(nm) + ' (' + esc(f.airline_iata) + ')</td></tr>';
    h += '<tr><td>' + esc(t('s.price')) + '</td><td class="num"><b>' + esc(Math.round(f.price)) + ' USD</b></td></tr>';
    h += '<tr><td>' + esc(t('s.date')) + '</td><td class="num">' + esc(seenDate(f.departure_at)) + ' · ' + esc(fareRoute(f)) + '</td></tr>';
    if (f.collected_at) h += '<tr><td>' + esc(t('s.seen')) + '</td><td class="num">' + esc(seenDate(f.collected_at)) + '</td></tr>';
    h += '<tr><td>' + esc(t('s.stops')) + '</td><td class="num">' + esc(stops) + '</td></tr>';
    h += '<tr><td>' + esc(t('s.source')) + '</td><td class="num"><a class="pl2-seen-a" href="' + esc(f.url) + '" target="_blank" rel="noopener sponsored">' + esc(t('s.cta')) + ' ↗<span class="pl2-sr"> (' + esc(t('s.newtab')) + ')</span></a></td></tr>';
    h += '</tbody></table><p class="pl2-disc pl2-seen-note">' + esc(t('s.note')) + '</p>';
    return h;
  }
  /* 16/12/2026 (Marc 19:49/19:50): « Budget complet » headline = official fees + recently seen ticket of the SAME airline (the cheapest
     seen fare of the route) + optional hotel/taxi estimates, as a min-max range, with the line-by-line breakdown. Never one airline's
     fees with another airline's ticket. No seen fare -> selected airline's fees + estimates, « billet non inclus : pas de prix récent ». */
  function feesStr(PF) {
    var parts = [];
    if (PF.offTot[0] > 0 || PF.offTot[1] > 0 || (PF.offKnown && !PF.offText.length)) parts.push(rng(PF.offTot[0], PF.offTot[1]));
    parts = parts.concat(PF.offText); if (!PF.offKnown) parts.push(t('x.unverified'));
    return parts.join(' + ');
  }
  function lineVal(l) {
    if (l.v) return l.free ? esc(t('b.free')) : esc(rng(l.v[0], l.v[1]));
    if (l.text) return esc(l.text);
    if (l.txt === 'NP') return window.PCCStatus ? window.PCCStatus.badge('airline', LANG) : esc(t('x.unverified'));
    return '<span class="pl2-v is-chk">' + esc(t('x.unverified')) + '</span>';
  }
  function fullHtml(res) {
    var sel = st.airlineSel, opt = optEst(), oLo = 0, oHi = 0;
    opt.forEach(function (o) { oLo += o[1][0]; oHi += o[1][1]; });
    var ok = res && res.status === 'ok' && res.fare && res.fare.airline_slug && fitPair(res.fare.airline_slug);
    /* 16/12/2026 re-review PR #32 (Marc: the budget follows the airline the user chooses): explicit choice (click or ?airline=)
       -> the Budget complet is for THAT airline; the cheapest seen fare is included only if it is for that same airline, otherwise
       « billet non inclus » and the cheapest seen fare is shown on a separate line below with the switch button. */
    var explicit = !!(st.airExplicit && st.airline && sel === st.airline);
    var otherFare = !!(explicit && ok && sel && res.fare.airline_slug !== sel);
    if (otherFare) ok = false;
    var A = ok ? res.fare.airline_slug : sel; if (!A) return '';
    var PF = pairFees(A), f = ok ? res.fare : null, tk = f ? f.price : 0;
    var nm = airlineName(A) + (f ? ' (' + f.airline_iata + ')' : '');
    var partial = !PF.offKnown || PF.offText.length;
    var lo = PF.offTot[0] + tk + oLo, hi = PF.offTot[1] + tk + oHi;
    var lab = esc(t(f ? 's.full_with' : 's.full_nofare', { airline: nm }));
    /* never « 0 $ »: unknown fees are named, never counted as 0 */
    var vp = []; if (lo > 0 || hi > 0) vp.push(rng(lo, hi)); vp = vp.concat(PF.offText); if (!PF.offKnown) vp.push(t('x.unverified')); if (!vp.length) vp.push(t('b.free'));
    var val = esc(vp.join(' + ')) + (partial ? ' <small class="pl2-tip">' + esc(t('k.partial')) + '</small>' : '');
    var h = '<div class="pl2-full-card" data-airline="' + esc(A) + '"><p class="pl2-full-h">' + esc(t('s.full_h')) + (f ? ' <span class="pl2-tag is-est">' + esc(t('s.label')) + '</span>' : '') + '</p>';
    h += '<p class="pl2-full-tot"><span class="pl2-full-l">' + lab + '</span> <b class="pl2-full-v">' + val + '</b></p>';
    if (f) h += '<p class="pl2-full-f">' + esc(t('s.full_formula', { fees: feesStr(PF), ticket: rng(tk, tk), total: rng(PF.offTot[0] + tk, PF.offTot[1] + tk) + (PF.offText.length ? ' + ' + PF.offText.join(' + ') : '') })) + (opt.length ? ' ' + esc(t('s.full_plus_est', { est: rng(oLo, oHi) })) : '') + '</p>';
    else h += '<p class="pl2-full-f"><span class="pl2-v is-chk">' + esc(!res ? t('s.loading') : res.status === 'no_class' ? t('s.no_class', { cls: t('cls2.' + st.cls), eco: t('cls2.economy') }) : res.status === 'busy' || res.status === 'off' ? t('s.busy') : otherFare ? t('s.not_incl') : t('s.full_none')) + '</span></p>';
    h += '<table class="pl2-tbl pl2-bud pl2-full-t"><tbody>';
    PF.lines.forEach(function (l) { h += '<tr><td><span class="pl2-tag is-off">' + esc(t('s.tag_off')) + '</span> ' + esc(l.label) + '</td><td class="num">' + lineVal(l) + '</td></tr>'; });
    if (f) h += '<tr class="pl2-full-tkt"><td><span class="pl2-tag is-est">' + esc(t('s.tag_tkt')) + '</span> ' + esc(t('s.tkt_line', { airline: nm, date: seenDate(f.departure_at), route: fareRoute(f), seen: seenDate(f.collected_at) || '—' })).replace(' · —', '') + '</td><td class="num">' + esc(rng(tk, tk)) + ' <a class="pl2-seen-a" href="' + esc(f.url) + '" target="_blank" rel="noopener sponsored">Aviasales ↗<span class="pl2-sr"> (' + esc(t('s.newtab')) + ')</span></a></td></tr>';
    opt.forEach(function (o) { h += '<tr><td><span class="pl2-tag is-est">' + esc(t('s.tag_est')) + '</span> ' + esc(o[0]) + '</td><td class="num">' + esc(rng(o[1][0], o[1][1])) + '</td></tr>'; });
    h += '</tbody></table>';
    if (f && sel && sel !== A && !explicit) h += '<p class="pl2-full-sel">' + esc(t('s.sel_other', { sel: airlineName(sel), fees: feesStr(pairFees(sel)) })) + ' <button type="button" class="pl2-full-sw" data-pl2-switch="' + esc(A) + '">' + esc(t('s.switch', { airline: nm })) + '</button></p>';
    h += '<p class="pl2-disc">' + esc(t('s.full_note')) + '</p></div>';
    if (otherFare) {
      var of_ = res.fare, onm = airlineName(of_.airline_slug) + ' (' + of_.airline_iata + ')';
      h += '<p class="pl2-full-low"><span class="pl2-tag is-est">' + esc(t('s.label')) + '</span> ' + esc(t('s.low_route', { airline: onm, price: usd(of_.price), date: seenDate(of_.departure_at), route: fareRoute(of_) })) + ' <button type="button" class="pl2-full-sw" data-pl2-switch="' + esc(of_.airline_slug) + '">' + esc(t('s.switch', { airline: onm })) + '</button></p>';
    }
    return h;
  }
  /* 16/12/2026: the per-airline total says « ticket not included » only when the Budget complet does not include a seen ticket of THIS airline
     (another airline is selected, or no seen price). */
  function paintTotRow() {
    var row = document.querySelector('#pl2-bud2 tr.pl2-tot'); if (!row) return;
    var th = row.querySelector('th'), td = row.querySelector('td'), base = th && th.getAttribute('data-base'); if (!th || !td || base == null) return;
    var b = $('pl2-bud2'), sel = b && b.getAttribute('data-airline'), full = document.querySelector('#pl2-full .pl2-full-card');
    var A = full && full.getAttribute('data-airline'), withTicket = !!(full && full.querySelector('.pl2-full-tkt'));
    var included = withTicket && sel && sel === A;
    th.textContent = included ? base : base + ' ' + t('s.tot_fees_only');
    if (included) { var off = document.querySelector('#pl2-bud2 tr.pl2-off td'); if (off) td.innerHTML = off.innerHTML; }
    else td.innerHTML = '<span class="pl2-v is-chk pl2-nofare">' + esc(t('s.tot_noticket')) + '</span>';
  }
  function paintFull(res) {
    var box = $('pl2-full'); if (!box) return;
    box.innerHTML = fullHtml(res); box.setAttribute('data-ready', res ? '1' : '0');
    /* summary card (pcc-layout.js): the headline is the trip total */
    var l = document.querySelector('#pcc-summary .pcc-sum-total-l'), v = document.querySelector('#pcc-summary .pcc-sum-total-v'), fl = box.querySelector('.pl2-full-l'), fv = box.querySelector('.pl2-full-v');
    if (l && v && fl && fv) { l.innerHTML = fl.innerHTML; v.innerHTML = fv.innerHTML; }
    paintTotRow();
    /* summary route header (pcc-layout.js): real airports of the seen fare included for the budget airline, else the chosen destination */
    var card = box.querySelector('.pl2-full-card'), fr = res && res.status === 'ok' && res.fare;
    if (card && fr && card.querySelector('.pl2-full-tkt') && fr.origin_airport && fr.destination_airport) box.setAttribute('data-fare-route', fr.origin_airport + ' → ' + fr.destination_airport);
    else box.removeAttribute('data-fare-route');
    sumRoute();
  }
  function sumRoute() {
    var box = $('pl2-full'), b = document.querySelector('#pcc-summary .pcc-sum-grid > div:first-child dd b');
    if (!box || !b) return;
    if (!b.hasAttribute('data-base')) b.setAttribute('data-base', b.textContent);
    var base = b.getAttribute('data-base'), fr = box.getAttribute('data-fare-route');
    if (fr && /→/.test(base)) { var parts = base.split('→'); b.textContent = fr.split('→')[0].trim() + ' → ' + fr.split('→')[1].trim(); }
    else b.textContent = base;
  }
  window.PCC_PLANNER_SUMROUTE = sumRoute;
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-pl2-switch]'); if (!b) return;
    /* same as choosing the airline in the list, then the result is recalculated at once (« Calculer mon plan », pcc-gen2col.js) */
    st.airline = b.getAttribute('data-pl2-switch'); st.airExplicit = true;
    var calc = document.getElementById('pcc2-calc'); if (calc) calc.click(); else render();
    var nb = document.querySelector('.pl2-asel[data-airline="' + st.airline + '"]'); if (nb) nb.focus();
  });
  /* 01/01/2027 (Marc, bug JFK -> CDG Air France « sans tarif ») : the Travelpayouts prices_for_dates cache answers per
     airport/city code pair. For JFK -> CDG the exact airport pair (and the city pair NYC -> PAR) holds almost no cached
     round trip, while the mixed pairs JFK -> PAR and NYC -> CDG hold the exact-date fares (AF 756 $, UA 727 $ ...).
     The public function is not changed (no deploy): the planner asks the same seen-fare action for the mixed pairs and
     merges. Per airline: an exact-date fare always wins over a « closest cached dates » fare; among exact fares, a fare
     on the searched airports (JFK -> CDG) wins over a fare from/to a neighbouring airport of the same city (EWR, ORY),
     then the lowest price. Links always open the Aviasales search of the searched airports on the user's exact dates. */
  var FARE_CITY = { JFK: 'NYC', EWR: 'NYC', LGA: 'NYC', CDG: 'PAR', ORY: 'PAR', BVA: 'PAR' };
  var FARE_CITY_AIRPORTS = { NYC: ['JFK', 'EWR', 'LGA'], PAR: ['CDG', 'ORY', 'BVA'] };
  var SUSP_LBL = { en: 'Pet transport suspended (assistance dogs only)', fr: 'Transport d’animaux suspendu (chiens d’assistance uniquement)', de: 'Tiertransport ausgesetzt (nur Assistenzhunde)', es: 'Transporte de animales suspendido (solo perros de asistencia)', it: 'Trasporto di animali sospeso (solo cani di assistenza)', ja: 'ペット輸送停止中（補助犬のみ）', ko: '동물 운송 중단 (보조견만 가능)' };
  function fareAltPairs() {
    var from = st.from, dest = st.arr || '', out = [];
    if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(dest)) return out;
    var cf = FARE_CITY[from], cd = FARE_CITY[dest];
    if (cd && cd !== dest) out.push([from, cd]);
    if (cf && cf !== from) out.push([cf, dest]);
    if (cf && cd && cf !== from && cd !== dest) out.push([cf, cd]);
    return out;
  }
  function fareSeenDM(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? m[3] + '/' + m[2] : ''; }
  function fareMerge(base, alts, pairs) {
    var from = st.from, dest = st.arr || '';
    var okBase = base && (base.status === 'ok' || base.status === 'none');
    var good = alts.filter(function (a) { return a && (a.status === 'ok' || a.status === 'none'); });
    if (!okBase && !good.length) return base;
    var searchUrl = (okBase && base.search_url) || (good[0] && good[0].search_url) || '';
    var cands = {};
    function add(j, pair) {
      var per = (j && j.per_airline) || {};
      Object.keys(per).forEach(function (slug) {
        var f = per[slug]; if (!f || !(f.price > 0)) return;
        (cands[slug] = cands[slug] || []).push({ f: f, pair: pair });
      });
    }
    if (okBase) add(base, [from, dest]);
    good.forEach(function (a, i) { add(a, a._pair); });
    function sameAirport(f) {
      var o = String(f.origin_airport || from).toUpperCase(), d = String(f.destination_airport || dest).toUpperCase();
      return (o === from || o === (FARE_CITY[from] || from)) && (d === dest || d === (FARE_CITY[dest] || dest));
    }
    function better(a, b) { /* a better than b ? Same rule as Pet Desk Pro: exact dates, then the lowest price. */
      var ea = !!a.f.exact_dates, eb = !!b.f.exact_dates;
      if (ea !== eb) return ea;
      if (a.f.price !== b.f.price) return a.f.price < b.f.price;
      if (ea) { var sa = sameAirport(a.f), sb = sameAirport(b.f); if (sa !== sb) return sa; }
      return false;
    }
    var per = {}, basePair = [from, dest];
    Object.keys(cands).forEach(function (slug) {
      var best = cands[slug][0];
      cands[slug].forEach(function (c) { if (c !== best && better(c, best)) best = c; });
      var f = {}, k; for (k in best.f) f[k] = best.f[k];
      f.aviasales_original_url = best.f.url || '';
      f.url = searchUrl || f.url;
      f.nearby_airport = !sameAirport(f);
      f.seen_dm = fareSeenDM(f.collected_at);
      per[slug] = f;
    });
    var out = {}; if (base) for (var kb in base) out[kb] = base[kb];
    out.status = Object.keys(per).length ? 'ok' : (okBase ? base.status : 'none');
    out.per_airline = per;
    out.search_url = searchUrl;
    if (out.status === 'ok' && !(out.fare && out.fare.price > 0)) out.fare = per[Object.keys(per)[0]];
    out.alt_pairs = pairs.map(function (p) { return p.join('-'); });
    return out;
  }
  function seenLoad(list, allowEmpty) {
    list = fareList(list);
    var key = list.length ? fareKey(list) : fareKey(['__any__']);
    if ((!list.length && !allowEmpty) || window.PCC_PLANNER_FARES[key] || SEEN_TRIED[key] || SEEN_FLY[key]) return;
    if (st.cls !== 'economy') return; /* p16 (Marc, 22/12/2026): public planner = Economy only, no Aviasales call for Business / First */
    /* P1: still call seen-fare on Business/First so server returns status:"no_class" + exact-date affiliate search_url */
    SEEN_FLY[key] = 1;
    var hd = { 'content-type': 'application/json' }; if (!SEEN_LOCAL) { hd.apikey = SEEN_PUB; hd.authorization = 'Bearer ' + SEEN_PUB; }
    var done = function (j) {
      j = j && j.status ? j : { status: 'busy' };
      if (j.status === 'ok' || j.status === 'none' || j.status === 'no_class') window.PCC_PLANNER_FARES[key] = j; else SEEN_BUSY[key] = j;   /* busy/off: not cached */
      SEEN_TRIED[key] = 1; delete SEEN_FLY[key];
      if (st.fareKey === key || !st.fareKey) cmpRerender(true);   /* same path as « Calculer mon plan » (gate pcc-gen2col.js) */
    };
    var body = function (from, dest) { return JSON.stringify({ from: from, dest_airport: dest, to: st.to, depart_date: st.date || '', return_date: st.retdate || '', airlines: [], cls: st.cls, per_airline: true }); };
    var call = function (from, dest) {
      var pf = window.__PCC_PREFETCH, pfk = from + '>' + dest + '|' + (st.date || '') + '|' + (st.retdate || '') + '|' + st.cls;
      if (pf && pf.seenKey === pfk && pf.seen) { var pr = pf.seen; pf.seen = null; return pr; }
      return fetch(SEEN_API, { method: 'POST', headers: hd, body: body(from, dest) })
        .then(function (r) { return r.json().catch(function () { return { status: 'busy' }; }); })
        .catch(function () { return { status: 'busy' }; });
    };
    var pairs = st.date ? fareAltPairs() : [];
    Promise.all([call(st.from, st.arr || '')].concat(pairs.map(function (p) { return call(p[0], p[1]).then(function (j) { if (j) j._pair = p; return j; }); })))
      .then(function (rs) { done(pairs.length ? fareMerge(rs[0], rs.slice(1), pairs) : rs[0]); })
      .catch(function () { done({ status: 'busy' }); });
  }
  /* 01/01/2027 (Marc, 06:36): live round-trip fares (Ignav) through the petdesk Edge Function, action live-fare. PREPARED, NOT ACTIVE:
     the public page only calls it when window.PCC_LIVE_FARES_ON === true (or ?live=1 on localhost for previews). Until the function is deployed
     with IGNAV_API_KEY, the planner keeps the cached Aviasales display. Any non-ok answer (unconfigured, busy, error, 404) = cached display. */
  window.PCC_PLANNER_LIVE = window.PCC_PLANNER_LIVE || {};
  var LIVE_API = SEEN_LOCAL ? '/fn/petdesk/live-fare' : 'https://uouccgyeujtmbeeneuwq.supabase.co/functions/v1/petdesk/live-fare';
  var LIVE_TRIED = {}, LIVE_FLY = {};
  /* 01/01/2027 07:18 (Marc GO 07:12 via Manager): Ignav live fares ACTIVATED on the public planner. Set window.PCC_LIVE_FARES_ON = false to switch off. */
  if (typeof window.PCC_LIVE_FARES_ON === 'undefined') window.PCC_LIVE_FARES_ON = true;
  function liveOn() { try { return window.PCC_LIVE_FARES_ON === true || (SEEN_LOCAL && /[?&]live=1/.test(location.search)); } catch (e) { return false; } }
  function liveKey() { return st.from + '>' + (st.arr || '') + '|' + (st.date || '') + '|' + (st.retdate || '') + '|' + st.cls; }
  function liveHM(iso) { var d = new Date(iso); if (isNaN(d.getTime())) return ''; var p2 = function (n) { return (n < 10 ? '0' : '') + n; }; return p2(d.getHours()) + ':' + p2(d.getMinutes()); }
  /* 01/01/2027 (Marc 11:30, 12:26 & 14:06): do not show a provisional airline list while Ignav is still answering.
     One PCC 2.0 waiting panel in 7 languages, then a single display with the real live prices. Fallback after 15 s (cold Ignav = 7-13 s). */
  var LIVE_WAIT_MS = 15000, LIVE_WAIT_AT = {}, LIVE_WAIT_TIMER = {}, LIVE_FALLBACK = {};
  var LIVE_WAIT_TXT = {
    en: 'Searching for flights and prices…',
    fr: 'Recherche des vols et des prix en cours…',
    es: 'Buscando vuelos y precios…',
    it: 'Ricerca di voli e prezzi in corso…',
    de: 'Flüge und Preise werden gesucht…',
    ja: 'フライトと料金を検索しています…',
    ko: '항공편과 가격을 검색하는 중입니다…'
  };
  function liveExpected() {
    return liveOn() && st.cls === 'economy' && !!st.date && !!st.retdate && /^[A-Z]{3}$/.test(st.from) && /^[A-Z]{3}$/.test(st.arr || '');
  }
  function liveWaiting(cargoDest) {
    if (cargoDest || !liveExpected()) return false;
    var key = liveKey();
    if (window.PCC_PLANNER_LIVE[key] || LIVE_TRIED[key] || LIVE_FALLBACK[key]) return false;
    if (!LIVE_WAIT_AT[key]) {
      LIVE_WAIT_AT[key] = Date.now();
      LIVE_WAIT_TIMER[key] = setTimeout(function () {
        LIVE_FALLBACK[key] = 1;
        if (liveKey() === key) cmpRerender(true);
      }, LIVE_WAIT_MS);
    }
    return (Date.now() - LIVE_WAIT_AT[key]) < LIVE_WAIT_MS;
  }
  function liveWaitHtml() {
    if (!document.getElementById('pl2-live-wait-css')) {
      var stl = document.createElement('style');
      stl.id = 'pl2-live-wait-css';
      stl.textContent = '.pl2-live-wait{margin:12px 0;padding:22px 18px;border:2px solid #d9b765;border-radius:14px;background:#f6efe1;color:#0b2447;text-align:center}.pl2-live-wait p{margin:0;font-weight:800;font-size:1.05rem;color:#0b2447}.pl2-live-wait-spin{width:36px;height:36px;margin:0 auto 12px;border-radius:50%;border:4px solid rgba(11,36,71,.18);border-top-color:#0b2447;animation:pl2waitspin .8s linear infinite}@keyframes pl2waitspin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.pl2-live-wait-spin{animation:none}}';
      document.head.appendChild(stl);
    }
    return '<div class="pl2-live-wait" role="status" aria-live="polite"><div class="pl2-live-wait-spin" aria-hidden="true"></div><p>' + esc(LIVE_WAIT_TXT[LANG] || LIVE_WAIT_TXT.en) + '</p></div>';
  }
  function liveLoad() {
    if (!liveOn() || st.cls !== 'economy' || !st.date || !st.retdate || !/^[A-Z]{3}$/.test(st.from) || !/^[A-Z]{3}$/.test(st.arr || '')) return;
    var key = liveKey();
    if (window.PCC_PLANNER_LIVE[key] || LIVE_TRIED[key] || LIVE_FLY[key]) return;
    LIVE_FLY[key] = 1;
    var hd = { 'content-type': 'application/json' }; if (!SEEN_LOCAL) { hd.apikey = SEEN_PUB; hd.authorization = 'Bearer ' + SEEN_PUB; }
    var pf = window.__PCC_PREFETCH, timer = null, req;
    if (pf && pf.liveKey === key && pf.live) {
      req = pf.live; pf.live = null;
    } else {
      var ctl = typeof AbortController === 'function' ? new AbortController() : null;
      timer = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 25000) : null;
      req = fetch(LIVE_API, { method: 'POST', headers: hd, body: JSON.stringify({ from: st.from, dest_airport: st.arr, depart_date: st.date, return_date: st.retdate, cls: st.cls, adults: 1, merge: true }), signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.json().catch(function () { return { status: 'error' }; }); })
        .catch(function () { return { status: 'error' }; });
    }
    req.then(function (j) {
        if (timer) clearTimeout(timer);
        LIVE_TRIED[key] = 1; delete LIVE_FLY[key];
        /* error, busy, unconfigured, timeout: nothing stored -> cached Aviasales display stays */
        if (j && (j.status === 'ok' || j.status === 'none')) { j._hm = liveHM(j.observed_at || j.checked_at); window.PCC_PLANNER_LIVE[key] = j; }
        /* 01/01/2027 waiting screen: rerender even on error so the single display (or fallback) replaces the waiting panel without scrolling (PR #204). */
        if (liveKey() === key) cmpRerender(true);
      });
  }
  /* 01/01/2027: the server returns the same merged metro-area fares as Pet Desk Pro (one shared merge function). */
  function liveRes() {
    if (!liveOn()) return null;
    var j = window.PCC_PLANNER_LIVE[liveKey()];
    if (!j || !(j.status === 'ok' || j.status === 'none')) return null;
    if (!j.merged || typeof j.merged !== 'object') return j;
    if (!j._mergedView) {
      var v = Object.assign({}, j), per = {};
      Object.keys(j.merged).forEach(function (slug) {
        var f = j.merged[slug];
        if (f && f.price > 0 && !f.pet_suspended) per[slug] = Object.assign({}, f, { merged: true });
      });
      v.per_airline = per;
      if (Object.keys(per).length) v.status = 'ok';
      Object.defineProperty(j, '_mergedView', { value: v, enumerable: false, writable: true });
    }
    return j._mergedView;
  }
  function liveAnswered() { return !!liveRes(); }
  function liveHM2(t) { var m = /T(\d{2}:\d{2})/.exec(String(t || '')); return m ? m[1] : ''; }
  var SEEN_FLY = {}, SEEN_BUSY = {};
  function classNote(sel) {
    var box = $('pl2-bud').parentNode;
    var el = $('pl2-class-note');
    if (!el) { el = document.createElement('p'); el.id = 'pl2-class-note'; el.className = 'pl2-class-note'; box.appendChild(el); }
    var ca = sel && st.cls !== 'economy' ? classAccept(sel) : null;
    if (ca && ca.note) { el.hidden = false; el.innerHTML = '<b>' + esc(airlineName(sel)) + ' · ' + esc(t('cls2.' + st.cls)) + ':</b> <b>' + esc(t('k.note_prefix')) + '</b> <span lang="en">' + esc(ca.note) + '</span>'; }
    else { el.hidden = true; el.innerHTML = ''; }
  }
  document.addEventListener('toggle', function (e) { if (e.target && e.target.id === 'pl2-collapsed') st.collapsedOpen = e.target.open; if (e.target && e.target.id === 'pl2-unconf') st.unconfOpen = e.target.open; }, true);

  /* 17/12/2026 (Marc via Manager): airline comparison in vertical columns (pcc-compare.js) replaces the « Coûts » table, the sentence
     budget and the seen-fare block. 3 columns here; default = cheapest (seen ticket + known official fees), confirmed direct flights first;
     each column has its own airline menu. ?cols=a,b,c keeps the choice, ?airline= still sets column 1. */
  var CMP_N = 4; /* 23/12/2026 (Marc via Manager, ask-ryoma3): public Planner shows 4 results (was 3) */
  function fareList(list) { return (list || []).filter(function (x) { if (!x || x === 'spirit') return false; if (x === 'virgin-atlantic') return st.mode === 'service' && SDX[x] && SDX[x].accepts_service_dogs === true; return true; }).slice(0, 40); }
  function fareKey(list) { return st.from + '>' + (st.arr || st.to) + '|' + (st.date || '') + '|' + (st.retdate || '') + '|' + st.cls + '|' + list.slice().sort().join(','); }
  /* 01/01/2027 16:26 (Marc « en mixant des prix aller simple avec des frais aller-retour »): every ticket price shown is a ROUND-TRIP fare.
     Guard: when a return date is searched, a fare flagged trip_type/one_way as one-way, or a cached fare without a return date, is never used. */
  function rtFareOk(f) {
    if (!f) return false;
    var tt = String(f.trip_type || f.tripType || '').toLowerCase();
    if (f.one_way === true || tt === 'one_way' || tt === 'oneway' || tt === 'one-way') return false;
    if (st.retdate && f.live !== true && !f.inbound && !f.return_at) return false;
    return true;
  }
  function fareOf(res, slug) {
    var f = fareOfAny(res, slug);
    return f && rtFareOk(f) ? f : null;
  }
  function fareOfAny(res, slug) {
    var LV0 = liveRes();
    if (LV0 && LV0.per_airline && LV0.per_airline[slug] && LV0.per_airline[slug].price > 0) { var l0 = LV0.per_airline[slug]; return { price: l0.price, exact_dates: true, live: true }; }
    /* 01/01/2027 (Marc): Virgin Atlantic fares arrive as « pet suspended »; in assistance-dog mode its real Ignav fare counts. */
    if (LV0 && slug === 'virgin-atlantic' && st.mode === 'service' && Array.isArray(LV0.suspended)) {
      var vsF = LV0.suspended.filter(function (f) { return f && f.airline_slug === 'virgin-atlantic' && f.price > 0; })[0];
      if (vsF) return { price: vsF.price, exact_dates: true, live: true };
    }
    if (LV0) {
      /* 01/01/2027 07:52 (Marc): when Ignav did not return this airline, a cached Aviasales price for the exact dates is still a real price.
         Estimates for other dates are not used here: « Voir le prix en direct ». */
      if (!res || res.status !== 'ok') return null;
      var cf = res.per_airline ? res.per_airline[slug] : (res.fare && res.fare.airline_slug === slug ? res.fare : null);
      return cf && cf.price > 0 && cf.exact_dates === true ? cf : null;
    }
    if (!res || res.status !== 'ok') return null;
    if (res.per_airline) return res.per_airline[slug] || null;
    return res.fare && res.fare.airline_slug === slug ? res.fare : null;   /* live function without per_airline: only the cheapest airline */
  }
  /* 01/01/2027 07:38 (Marc): a real nonstop outbound returned by Ignav counts as direct, combined with our direct-routes data. */
  function liveDirect(slug) {
    var LV = liveRes(), f = LV && LV.per_airline ? LV.per_airline[slug] : null;
    if (!f || !(f.price > 0) || st.cls !== 'economy') return false;
    var o = f.outbound;
    return !!(o && (o.stops === 0 || (o.stops == null && o.nonstop === true)));
  }
  /* 01/01/2027 08:02 (Marc): a known nonstop between neighbouring airports of the same metro area counts as direct. */
  var DIRECT_METROS = [["ICN","GMP"],["HND","NRT"],["LHR","LGW","STN","LTN","LCY"],["CDG","ORY","BVA"],["FCO","CIA"],["MXP","LIN","BGY"],["VCE","TSF"],["FRA","HHN"],["MNL","CRK"],["TFS","TFN"],["JFK","EWR","LGA"],["ORD","MDW"],["IAH","HOU"],["IAD","DCA"]];
  var CITY_METRO = { NYC: 'JFK', PAR: 'CDG' };
  function nearAirport(a, b) {
    a = CITY_METRO[a] || a; b = CITY_METRO[b] || b;
    if (!a || !b) return false;
    return a === b || DIRECT_METROS.some(function (g) { return g.indexOf(a) > -1 && g.indexOf(b) > -1; });
  }
  function differentAirport(a, b) {
    if (!a || !b || a === b) return false;
    if (CITY_METRO[a] && nearAirport(a, b)) return false;
    return true;
  }
  var fareCtx = null; /* last comparison's cached fares, for the airline selection menu */
  function nearbyDirect(slug, res) {
    var from = st.from, to = st.arr || '';
    if (!from || !slug || slug === 'virgin-atlantic') return null;
    function info(a, b) {
      var df = differentAirport(a, from), dt = !!to && differentAirport(b, to);
      return df || dt ? { from: df ? a : '', to: dt ? b : '' } : null;
    }
    var LV = liveRes(), lf = LV && LV.per_airline && LV.per_airline[slug];
    if (lf && lf.price > 0 && st.cls === 'economy' && lf.outbound) {
      var o = lf.outbound;
      if ((o.stops === 0 || (o.stops == null && o.nonstop === true)) && nearAirport(o.from || from, from) && (!to || nearAirport(o.to || to, to)))
        return info(o.from || from, o.to || to);
    }
    if (res === undefined) {
      res = fareCtx && fareCtx.key === liveKey() ? fareCtx.res : null;
    }
    var cf = res && res.status === 'ok' ? (res.per_airline ? res.per_airline[slug] : (res.fare && res.fare.airline_slug === slug ? res.fare : null)) : null;
    if (cf && st.cls === 'economy' && cf.exact_dates === true && nearAirport(cf.origin_airport, from) &&
        (to ? nearAirport(cf.destination_airport, to) : !!(DEP[cf.destination_airport] && DEP[cf.destination_airport].country === st.to))) {
      if (cf.transfers === 0 && !(lf && lf.price > 0)) return info(cf.origin_airport, cf.destination_airport);
    }
    if (!DRX) return null;
    var deps = Object.keys(DRX).filter(function (d) { return d.charAt(0) !== '_' && nearAirport(d, from); });
    deps.sort(function (a, b) { return (a === from ? 0 : 1) - (b === from ? 0 : 1); });
    for (var i = 0; i < deps.length; i++) {
      var d = DRX[deps[i]]; if (!d || typeof d !== 'object' || Array.isArray(d)) continue;
      var keys = [st.to, to].filter(Boolean);
      for (var j = 0; j < keys.length; j++) {
        var arr = d[keys[j]]; if (!Array.isArray(arr)) continue;
        for (var k = 0; k < arr.length; k++) {
          var x = arr[k];
          if (!x || x.airline !== slug || typeof x.source !== 'string' || !/^https?:\/\//.test(x.source)) continue;
          var dest = x.dest_airport || (keys[j] === to ? to : '');
          if (dest && (!to || nearAirport(dest, to))) {
            var n = info(deps[i], dest);
            if (n) {
              /* Do not present a connecting displayed ticket as a nonstop. */
              if (lf && lf.price > 0 && lf.outbound && lf.outbound.stops > 0) continue;
              if (!(lf && lf.price > 0) && cf && cf.exact_dates === true && typeof cf.transfers === 'number' && cf.transfers > 0) continue;
              return n;
            }
          }
        }
      }
    }
    return null;
  }
  function directNearbyLabel(slug, res) { return nearbyDirect(slug, res); }
  /* 01/01/2027 08:11 (Marc): a real exact-date fare with known stops confirms the displayed route. */
  function confirmedFareRoute(slug, res) {
    if (st.cls !== 'economy') return null;
    if (res === undefined) res = fareCtx && fareCtx.key === liveKey() ? fareCtx.res : null;
    var f = fareOf(res, slug);
    if (!f || !(f.price > 0) || !(f.live === true || f.exact_dates === true)) return null;
    function count(v) {
      if (typeof v === 'string' && /^\d+$/.test(v)) v = Number(v);
      return typeof v === 'number' && isFinite(v) && v >= 0 ? v : null;
    }
    function vias(v) {
      if (!Array.isArray(v)) return [];
      return v.map(function (x) { return typeof x === 'string' ? x : (x && (x.iata || x.airport || x.code)) || ''; }).filter(Boolean);
    }
    var out;
    if (f.live) {
      var LV = liveRes(), lf = LV && LV.per_airline && LV.per_airline[slug];
      var lo = lf && lf.outbound || {}, li = lf && lf.inbound || {};
      var a = count(lo.stops), b = count(li.stops);
      if (a == null && typeof lo.nonstop === 'boolean' && lo.nonstop) a = 0;
      if (a == null && b == null) return null;
      var connecting = a > 0 || b > 0;
      if (a == null && lo.nonstop === false) connecting = true;
      if (b == null && li.nonstop === false) connecting = true;
      out = { nonstop: !connecting, stops: connecting ? (a == null || b == null && li.nonstop === false ? null : Math.max(a, b || 0)) : 0,
        via: vias(lo.via).concat(vias(li.via)).filter(function (v, i, arr) { return arr.indexOf(v) === i; }),
        from: lo.from || st.from, to: lo.to || st.arr || '' };
      /* 02/01/2027 (Marc 16:19): keep each leg apart so the card can say « Outbound: 1 stop via GRU · Return: 1 stop via ATL »
         instead of mixing both directions (« 1 stop via GRU, ATL »). */
      if (lf && lf.inbound && (a != null || b != null)) out.legs = { out: { stops: a, via: vias(lo.via) }, in: { stops: b, via: vias(li.via) } };
    } else {
      var n = count(f.transfers != null ? f.transfers : f.stops);
      var rn = count(f.return_transfers);
      var nb = n != null ? n : rn;
      var max = Math.max(n || 0, rn || 0);
      var knownConnecting = max > 0 || f.nonstop === false;
      if (nb == null && !knownConnecting && f.nonstop !== true) return null;
      out = { nonstop: !knownConnecting, stops: knownConnecting ? (max > 0 ? max : null) : 0,
        via: vias(f.via || f.via_airports || f.stopovers),
        from: f.origin_airport || st.from, to: f.destination_airport || st.arr || '' };
    }
    out.diffFrom = differentAirport(out.from, st.from);
    out.diffTo = differentAirport(out.to, st.arr || '');
    return out;
  }
  function offLo(slug) { if (st.mode === 'service') { var sd = SDX[slug]; return sd && sd.status === 'verified' && sd.accepts_service_dogs === true ? 0 : 5000; } var PF = pairFees(slug); return PF.offTot[0] + (PF.offKnown ? 0 : 5000); }
  /* p15 (Marc, 19/12/2026): 100% reliability - an unconfirmed airline with NO observed fare on the requested route is kept only if our verified
     departure data documents it from the departure country toward the destination country (specific destination, or home carrier "*" of the departure country).
     A connection-hub catch-all (Turkish "*" = via IST) without confirmed route and without observed fare is never shown. */
  function p15RouteDoc(slug) {
    var DC = DPX && DPX.airlines; if (!DC) return true;
    var e = DC[slug]; if (!e) return false;
    var depC = originCountry(st.from); if (depC === 'HI') depC = 'US';
    var dst = st.to === 'HI' ? 'US' : st.to;
    var c = e[depC]; if (!c) return false;
    if (c[dst] || (dst === 'US' && c.HI)) return true;
    if (Array.isArray(c['*']) && c['*'].some(function (x) { return typeof x === 'string' && x.indexOf('airline of this country') >= 0; })) return true;
    return false;
  }
  /* 25/12/2026 generator sync: country-airline entries written as {id: slug} (IE, GR, AT, BE home carriers) or with the
     airline display name (BR: "LATAM Airlines", "GOL Linhas Aéreas") resolve to the canonical airline slug. */
  var CA_NAME_SLUG = { 'LATAM Airlines': 'latam', 'GOL Linhas Aéreas': 'gol' };
  function caSlug(x) {
    if (!x) return null;
    if (typeof x === 'string') return CA_NAME_SLUG[x] || x;
    var s = x.airline || x.id || null;
    if (s && CA_NAME_SLUG[s]) s = CA_NAME_SLUG[s];
    return typeof s === 'string' ? s : null;
  }
  function caList(c, push) {
    if (!Array.isArray(c)) return;
    c.forEach(function (x) {
      var s = caSlug(x); if (s) push(s);
      if (x && Array.isArray(x.value)) x.value.forEach(function (y) { var t = caSlug(y); if (t) push(t); });
    });
  }
  function destAirlineSet() {
    var s = {}, c = CAX && CAX.countries && CAX.countries[st.to];
    caList(c, function (k) { s[k] = 1; });
    var rt = R && R.routes && R.routes[st.to];
    if (rt && Array.isArray(rt.airlines)) rt.airlines.forEach(function (k) { if (k) s[k] = 1; });
    return s;
  }
  function p15Keep(slug, direct, res, destSet) {
    if (direct.indexOf(slug) > -1) return true;
    var f = fareOf(res, slug); if (f && f.price > 0) return true;
    if (destSet && destSet[slug]) return true;
    return p15RouteDoc(slug);
  }
  function pickCols(P, collapsed, res) {
    var CL = {}, dset = pairAirlines().direct;
    // Strict exclusion (P1): exclude Virgin Atlantic and airlines that accept NEITHER cabin NOR hold.
    // Exception: airlines that accept pets but whose weight limit is exceeded stay visible with the reason!
    /* 19/12/2026 p6 (Marc via Manager, ask-defcil): cabin OR hold only. Hold = accompanied checked baggage (hold === 'yes');
       'cargo' (manifested cargo only, e.g. British Airways, American for the public) is NOT hold. Virgin Atlantic excluded.
       Weight above the limit with no alternative mode = not accepted for this pet. Destination imposing manifested cargo (GB, AU...) = no compatible airline. */
    var allRaw = P.direct.concat(P.unconfirmed, collapsed);
    if (st.mode === 'service') {
      var paAll = pairAirlines();
      paAll.direct.concat(paAll.unconfirmed).forEach(function (x) { if (x && allRaw.indexOf(x) < 0) allRaw.push(x); });
      /* 01/01/2027 (Marc): Virgin Atlantic carries no pets (cabin = hold = no), so pairGroups drops it; in assistance-dog mode it is added back
         when it flies this route directly (pcc-direct-routes.json) and accepts assistance dogs. */
      if (SDX['virgin-atlantic'] && SDX['virgin-atlantic'].accepts_service_dogs === true && allRaw.indexOf('virgin-atlantic') < 0) {
        var vsArr = DRX && DRX[st.from] && DRX[st.from][st.to];
        if (Array.isArray(vsArr) && vsArr.some(function (x) { return x && x.airline === 'virgin-atlantic' && (!st.arr || !x.dest_airport || x.dest_airport === st.arr); })) allRaw.push('virgin-atlantic');
      }
    }
    var rawPool = allRaw.filter(function (x) {
      if (!x || x === 'spirit') return false;
      if (x === 'virgin-atlantic') return st.mode === 'service' && SDX[x] && SDX[x].accepts_service_dogs === true;
      return true;
    });
    var pool = [], dropped = { profile: 0, cargo: 0 };
    var cargoDest = st.mode === 'service' ? false : window.PCCCompare.cargoCountry(st.to, R.routes && R.routes[st.to]);
    rawPool.forEach(function (x) {
      var c = classifyPair(x);
      if (st.mode === 'service') {
        var sd = SDX[x];
        if (!sd || sd.accepts_service_dogs === false || sd.ceased_operations) { dropped.profile++; return; }
        if (sd.accepts_service_dogs !== true && sd.status !== 'non_verifie') { dropped.profile++; return; }
        CL[x] = { bucket: 'main', cabin: 'yes', hold: c.hold, over: null, serviceUnverified: sd.status === 'non_verifie' };
        pool.push(x);
        return;
      }
      var ca = classAccept(x);
      var cabinOk = c.cabin !== 'no' && !(ca && ca.state === 'no');
      var holdOk = c.hold === 'yes';
      /* 23/12/2026: Hold / cargo mode chosen by the traveller -> airlines whose only option is manifested cargo
         (e.g. Emirates SkyCargo / Qatar to Dubai) stay in the Trip budget, shown with their cargo status.
         Never in cabin mode; destinations imposing cargo (GB, AU...) keep the 0-result rule below. */
      if (!holdOk && st.mode === 'hold' && c.hold === 'cargo') holdOk = true;
      CL[x] = c;
      if (!cabinOk && !holdOk) { dropped.cargo++; return; }
      /* 01/01/2027 08:10: weight warnings stay visible without removing or demoting the airline. */
      if (cargoDest) { dropped.cargo++; return; }
      pool.push(x);
    });
    /* auto-hide columns without a real fare as soon as one compatible airline has a real fare */
    var faresReady = !!res && res.status !== 'busy' && res.status !== 'off';
    var priced = pool.filter(function (x) { var f = fareOf(res, x); return !!(f && f.price > 0); });
    var destSet = destAirlineSet();
    pool = pool.filter(function (x) { return p15Keep(x, dset, res, destSet); });
    /* 24/12/2026 (Marc permanent rule, ask-xylhgk & ask-yodbbu): on international routes, when airlines
       documented as serving the destination country (or confirmed direct) exist, drop off-network / domestic-only
       airlines (e.g. Alaska, Hawaiian on JFK -> DXB) that neither fly direct, nor serve the destination, nor have an observed fare. */
    var depC2 = p13C(originCountry(st.from)), dstC2 = p13C(st.to);
    if (depC2 && dstC2 && depC2 !== dstC2) {
      var hasDestCarrier = pool.some(function (x) { return dset.indexOf(x) > -1 || !!destSet[x]; });
      if (hasDestCarrier) {
        pool = pool.filter(function (x) {
          if (dset.indexOf(x) > -1 || destSet[x]) return true;
          var fx = fareOf(res, x);
          return !!(fx && fx.price > 0);
        });
      }
    }
    /* 01/01/2027 (Marc / Manager): an airline that has a PCC airline page, accepts this pet in cabin or hold, and has a
       cached Aviasales fare on the searched route is shown even when our route lists do not document it from this airport
       (e.g. TAP Air Portugal, cheapest on JFK -> CDG). It stays « liaison non confirmée » unless a confirmed direct exists.
       Suspended pet services (Virgin Atlantic) and airlines that ceased operations are never added. */
    var fareSlugs = {};
    if (res && res.per_airline) Object.keys(res.per_airline).forEach(function (k0) { fareSlugs[k0] = 1; });
    var LV1 = liveRes(); if (LV1 && LV1.per_airline) Object.keys(LV1.per_airline).forEach(function (k0) { fareSlugs[k0] = 1; });
    if (Object.keys(fareSlugs).length) {
      Object.keys(fareSlugs).forEach(function (slug) {
        if (!slug || (slug === 'virgin-atlantic' && !(st.mode === 'service' && SDX[slug] && SDX[slug].accepts_service_dogs === true)) || pool.indexOf(slug) > -1 || !AIR[slug]) return;
        if (LV1 && LV1.per_airline && LV1.per_airline[slug] && !hasPCCPage(slug)) return;
        var fx = fareOf(res, slug); if (!fx || !(fx.price > 0)) return;
        if (/ceased operations/i.test(String(AIR[slug].cabin_text || ''))) return;
        var c = classifyPair(slug);
        if (c.bucket === 'hidden' || c.bucket === 'unavailable') return;
        var ca = classAccept(slug);
        var cabinOk = c.cabin !== 'no' && !(ca && ca.state === 'no');
        var holdOk = c.hold === 'yes' || (st.mode === 'hold' && c.hold === 'cargo');
        if (!cabinOk && !holdOk) return;
        /* weight warning only */
        if (cargoDest) return;
        CL[slug] = c;
        pool.push(slug);
      });
    }
    /* Airlines returned by Ignav without a PCC page are never displayed. */
    var LVx = liveRes();
    pool = pool.filter(function (x) {
      if (LVx && LVx.per_airline && Object.prototype.hasOwnProperty.call(LVx.per_airline, x) && !hasPCCPage(x)) return false;
      return true;
    });
    /* 01/01/2027: domestic routes must not show off-network foreign airlines added from fare caches
       (e.g. Etihad on PUS -> GMP, Saudia / Egyptair on DXB -> AUH, Iberia / KLM on LYS -> MRS).
       Keep carriers of that country, plus an airline Ignav confirms as nonstop on this exact pair. */
    if (p13Domestic()) {
      var dcc = p13C(originCountry(st.from));
      pool = pool.filter(function (x) { return p13DomesticOk(x, dcc) || liveDirect(x); });
    }
    /* 01/01/2027 16:17 (Marc « Air india pour un roma paris lol », Saudia on US -> MNL): an airline with no real fare
       (no Ignav fare, no exact-dates cached fare) is kept only if it is a confirmed direct, or if it serves the destination
       country (pcc-country-airlines.json) AND our departure data documents it from the departure country toward this
       destination. Tier-5 unconfirmed airlines without a fare are removed. Applied only once a fare answer is known. */
    (function () {
      var LVk = liveRes();
      var known = !!(LVk && (LVk.status === 'ok' || LVk.status === 'none')) || !!(res && (res.status === 'ok' || res.status === 'none'));
      if (!known || st.cls !== 'economy') return;
      pool = pool.filter(function (x) {
        var f = fareOf(res, x);
        if (f && f.price > 0 && (f.live === true || f.exact_dates === true)) return true;
        if (dset.indexOf(x) > -1) return true;
        /* 16:36 coherence rule: no « Unconfirmed route » card without a real price (e.g. Alaska on JFK -> LAX). */
        return false;
      });
    })();
    var fullPool = pool.slice();
    /* 01/01/2027 price fix: airlines added from the fare caches (Ignav / Aviasales exact dates) above were not counted in
       `priced`, so p14 hid real prices behind « Price shown live on Aviasales » (e.g. LHR -> JFK). Recount on the final pool. */
    priced = pool.filter(function (x) { var f = fareOf(res, x); return !!(f && f.price > 0 && (f.live === true || f.exact_dates === true || !liveRes())); });
    /* 24/12/2026 (Marc permanent rule, ask-yodbbu): strict 5-tier ranking order:
       0 = confirmed direct (isDirect) WITH Aviasales price
       1 = confirmed direct (isDirect) WITHOUT Aviasales price (MUST rank BEFORE unconfirmed+priced!)
       2 = documented destination-country airline (servesDest in pcc-country-airlines.json) WITH Aviasales price
       3 = documented destination-country airline (servesDest) WITHOUT Aviasales price
       4 = other eligible airlines (collapsed = 5); over-weight rows +6 so they stay last. */
    function rank(x) {
      var f = fareOf(res, x);
      /* 01/01/2027 07:52 (Marc, ask-ymyn65): real price = Ignav price or cached price for the exact dates.
         All airlines with a real price come before airlines without one. Dated estimates for other dates are not real prices. */
      var real = !!(f && f.price > 0 && (f.live === true || f.exact_dates === true) && st.cls === 'economy');
      var fr = real ? confirmedFareRoute(x, res) : null;
      var ig = ignavRoute(x);
      var isDirect = fr ? fr.nonstop : (dset.indexOf(x) > -1 || liveDirect(x) || !!nearbyDirect(x, res) || !!(ig && ig.status === 'direct'));
      var servesDest = !!destSet[x] || !!(ig && ig.status === 'stops');
      /* 01/01/2027 08:10 (Marc): nonstops first, then connecting airlines.
         Within each group: real prices by ticket price, then unpriced airlines.
         Pet fees, weight warnings and verification status do not affect ranking. */
      /* 01/01/2027 price fix (Marc 11:32-11:44): a card with a real price always comes before a card without one, so priced
         connecting flights are no longer pushed out of the 4 cards by unpriced « confirmed direct » airlines (e.g. SAN -> DTW).
         Among priced cards: nonstops first, then ticket price. Among unpriced cards: nonstops first. */
      return [real ? 0 : 1, isDirect ? 0 : 1, real ? f.price : 0, real ? 0 : (servesDest ? 0 : 1), 0, airlineName(x)];
    }
    if (res) fareCtx = { key: liveKey(), res: res };
    var R2 = {}; pool.forEach(function (x) { R2[x] = rank(x); });
    var ord = pool.slice().sort(function (a, b) {
      var A = R2[a], B = R2[b];
      for (var i = 0; i < 5; i++) if (A[i] !== B[i]) return A[i] - B[i];
      return String(A[5]).localeCompare(String(B[5]));
    });
    var n = Math.min(CMP_N, pool.length), out = [];
    var pick = (st.colPick || []).slice(0, CMP_N);
    if (st.airExplicit && st.airline && pool.indexOf(st.airline) > -1 && pick.indexOf(st.airline) < 0) pick[0] = st.airline;
    for (var i = 0; i < n; i++) { var p = pick[i]; out[i] = p && pool.indexOf(p) > -1 && out.indexOf(p) < 0 ? p : null; }
    for (var j = 0; j < n; j++) if (!out[j]) { for (var k = 0; k < ord.length; k++) if (out.indexOf(ord[k]) < 0) { out[j] = ord[k]; break; } }
    var p15OffRoute = !pool.length && rawPool.length > 0 && !cargoDest && rawPool.some(function (x) { return !p15Keep(x, dset, res, destSet); });
    return { cols: out.filter(Boolean), ordered: ord, pool: pool, CL: CL, fullPool: fullPool, priced: priced, faresReady: faresReady, dropped: dropped, cargoDest: cargoDest, raw: rawPool.length, p15OffRoute: p15OffRoute };
  }
  /* 19/12/2026 (Marc approved): compatible-airline pool for another departure airport (same filters as pickCols), without changing the form */
  function zeroEvalDep(iata) {
    var save = st.from; st.from = iata;
    try {
      var P = pairAirlines(), all = P.direct.concat(P.unconfirmed), CLS = {};
      all.forEach(function (x) { CLS[x] = classifyPair(x); });
      var collapsed = all.filter(function (x) { return CLS[x].bucket === 'collapsed'; });
      P.direct = P.direct.filter(function (x) { return CLS[x].bucket === 'main'; });
      P.unconfirmed = P.unconfirmed.filter(function (x) { return CLS[x].bucket === 'main'; });
      var PK = pickCols(P, collapsed, null);
      var direct = PK.pool.filter(function (x) { return P.direct.indexOf(x) > -1; }).length;
      return { n: PK.pool.length, direct: direct, pool: PK.pool };
    } finally { st.from = save; }
  }
  function zeroBlockHtml() {
    var r0 = zeroEvalDep(st.from);
    if (r0.n > 0) return '';
    var cands = Object.keys(DEP).map(function (k) { return DEP[k]; });
    var ctry = (DEP[st.from] && DEP[st.from].country) || originCountry(st.from);
    var alts = window.PCCCompare.zeroAlternatives(cands, st.from, ctry, zeroEvalDep);
    window.PCC_ZERO_LAST = { dep: st.from, arr: st.arr, pool: r0.pool, alts: alts };
    return window.PCCCompare.zeroHtml(LANG, st.from, st.arr || st.to, alts);
  }
  function cmpOptions(pool, CL, P) {
    var dset = pairAirlines().direct, T = window.PCCCompare.labels(LANG);
    return pool.map(function (x) {
      var fr = confirmedFareRoute(x);
      var g = fr ? (fr.nonstop ? 'direct' : 'connecting') : (CL[x].bucket === 'collapsed' ? 'check' : (dset.indexOf(x) > -1 || liveDirect(x) || nearbyDirect(x) ? 'direct' : 'unconf'));
      var nm = airlineName(x) + (CL[x].over ? ' (' + T.over_s + ')' : '');
      return { slug: x, name: airlineName(x), label: nm, group: g, suffix: CL[x].over ? T.over_s : '' };
    });
  }
  function moneyFmt(v) { return usd(v); }
  var FEE_RX = /\b(USD|AUD|EUR|JPY|KRW|PHP|INR|THB|CAD|MXN|NZD|GBP|fee|fees)\b|[$€£¥₩]/i;
  /* 01/01/2027 08:15 (Marc): booking always goes through Aviasales with our affiliate marker. */
  function cachedAviasalesTicket(f) {
    if (!f || !(f.price > 0) || f.exact_dates !== true || st.cls !== 'economy') return '';
    if (st.date && f.departure_at && String(f.departure_at).slice(0, 10) !== st.date) return '';
    if (st.retdate && f.return_at && String(f.return_at).slice(0, 10) !== st.retdate) return '';
    function target(value, explicit) {
      if (typeof value !== 'string' || !value) return '';
      try {
        var raw = value.trim();
        if (/[\\\u0000-\u001f]/.test(raw)) return '';
        var u;
        if (raw.charAt(0) === '/' && raw.charAt(1) !== '/') u = new URL('https://www.aviasales.com' + raw);
        else {
          u = new URL(raw);
          if (u.protocol === 'https:' && u.hostname === 'tp.media' && u.pathname === '/r') u = new URL(u.searchParams.get('u') || '');
        }
        if (u.protocol !== 'https:' || (u.hostname !== 'www.aviasales.com' && u.hostname !== 'aviasales.com') || u.username || u.password) return '';
        if (!explicit) {
          /* The current public backend returns a general search in url; only detailed links identify a ticket. */
          var generic = /^\/search\/[A-Z]{3}(?:\d{4})?[A-Z]{3}(?:\d{4})?\d*\/?$/i.test(u.pathname);
          if (generic && !u.hash && !(u.search && /[?&](?:t|ticket|flight|flight_number)=/i.test(u.search))) return '';
          if (!generic && u.pathname.indexOf('/search/') !== 0 && u.pathname.indexOf('/booking') !== 0) return '';
        }
        return 'https://www.aviasales.com' + u.pathname + u.search + u.hash;
      } catch (e) { return ''; }
    }
    var dest = target(f.link, true) || target(f.aviasales_original_url || f.url, false);
    return dest ? 'https://tp.media/r?marker=793434&p=4114&u=' + encodeURIComponent(dest) + '&campaign_id=100&trs=588802' : '';
  }

  function colModel(slug, res, CL) {
    var T = window.PCCCompare.labels(LANG), c = CL[slug] || classifyPair(slug), a = AIR[slug], PF = pairFees(slug), ZF = zfee(slug);
    var dset = pairAirlines().direct;
    var ca = classAccept(slug);
    var pg = airlinePage(slug);
    var overReason = c.over ? (t(st.mode === 'hold' ? 'f.hold_over' : 'f.cabin_over', { max: kg(c.over.limit), total: kg(c.over.total), pet: kg(st.weight) }) + (c.over.tip ? ' · ' + t(c.over.tip === 'hold' ? 'f.tip_hold' : 'f.tip_cabin') : '')) : '';
    var sdRec = st.mode === 'service' ? SDX[slug] : null;
    var head = {
      iata: (a && a.iata) || (sdRec && sdRec.iata) || '',
      direct: dset.indexOf(slug) > -1 || !!nearbyDirect(slug, res) || !!(ignavRoute(slug) && ignavRoute(slug).status === 'direct'),
      nearbyDirect: nearbyDirect(slug, res),
      url: pg ? (st.mode === 'service' ? pg + '#service-dogs' : pg) : '',
      overWeight: st.mode === 'service' ? false : !!c.over,
      overReason: st.mode === 'service' ? '' : overReason,
      weight: st.mode === 'service' ? '' : (a && a.weight_text ? a.weight_text : '')
    };
    /* (1) Round-trip flight ticket (1 adult, chosen class) */
    var f = fareOf(res, slug), ticket;
    var fallbackUrl = (res && res.search_url) || '';
    if (st.cls !== 'economy') {
      ticket = { kind: 'no_class', cls: st.cls, url: fallbackUrl };
    } else if (!res) {
      ticket = { kind: 'loading', cls: st.cls };
    } else if (res.status === 'busy' || res.status === 'off') {
      ticket = { kind: 'busy', cls: st.cls, url: fallbackUrl };
    } else if (f && f.price > 0) {
      var fd = f.departure_at ? (seenDate(f.departure_at) + (f.return_at ? ' → ' + seenDate(f.return_at) : '')) : '';
      ticket = { kind: 'ok', cls: st.cls, price: f.price, flightDate: fd, seenDate: seenDate(f.collected_at), exactDates: !!f.exact_dates, source: 'Aviasales', url: f.url || fallbackUrl, seenDM: f.seen_dm || fareSeenDM(f.collected_at), fareFrom: f.origin_airport || '', fareTo: f.destination_airport || '', nearbyFrom: differentAirport(f.origin_airport || '', st.from), nearbyTo: differentAirport(f.destination_airport || '', st.arr || ''), nearbyAirport: !!f.nearby_airport, fareAirports: (f.origin_airport || '') + ' → ' + (f.destination_airport || '') };
    } else {
      ticket = { kind: 'none', cls: st.cls, url: fallbackUrl };
    }
    var LV = liveRes(), lf = LV && LV.per_airline ? LV.per_airline[slug] : null;
    if (LV && !(lf && lf.price > 0) && st.cls === 'economy' && !(ticket.kind === 'ok' && ticket.price > 0 && ticket.exactDates)) ticket = { kind: 'none', cls: st.cls, url: fallbackUrl };
    if (lf && lf.price > 0 && st.cls === 'economy' && st.retdate && !lf.inbound && !lf.return_at) { lf = null; ticket = { kind: 'none', cls: st.cls, url: fallbackUrl }; } /* 16:26: no one-way fare shown as round trip */
    if (lf && lf.price > 0 && st.cls === 'economy') {
      var lo = lf.outbound || {}, li = lf.inbound || null;
      var tt = function (a, b) { var x = liveHM2(a), y = liveHM2(b); return x && y ? x + ' → ' + y : ''; };
      ticket = { kind: 'ok', live: true, cls: st.cls, price: lf.price, currency: lf.currency || 'USD', checkedHM: LV._hm || '', exactDates: true, source: 'Ignav',
        url: fallbackUrl, outTimes: tt(lo.depart_local, lo.arrive_local), inTimes: li ? tt(li.depart_local, li.arrive_local) : '' };
      if (lf.merged && lf.source === 'Aviasales') {
        ticket.live = false;
        ticket.source = 'Aviasales';
        ticket.checkedHM = '';
        ticket.flightDate = seenDate(lf.departure_at) + ' → ' + seenDate(lf.return_at);
        ticket.fareFrom = lo.from || '';
        ticket.fareTo = lo.to || '';
        ticket.nearbyFrom = differentAirport(ticket.fareFrom, st.from);
        ticket.nearbyTo = differentAirport(ticket.fareTo, st.arr || '');
        ticket.nearbyAirport = !!(ticket.nearbyFrom || ticket.nearbyTo);
        ticket.fareAirports = ticket.fareFrom + ' → ' + ticket.fareTo;
      }
      var stops = Math.max(lo.stops || 0, li ? (li.stops || 0) : 0);
      head.liveRoute = { nonstop: stops === 0, stops: stops, via: (lo.via || []).concat(li && li.via ? li.via : []).filter(function (v, i, arr) { return arr.indexOf(v) === i; }) };
    }
    /* Use only the cached Aviasales fare for this airline; never take a booking link from Ignav. */
    var bookingFare = res && res.status === 'ok' ? (res.per_airline ? res.per_airline[slug] : (res.fare && res.fare.airline_slug === slug ? res.fare : null)) : null;
    var bookingExact = cachedAviasalesTicket(bookingFare);
    if (bookingExact && ticket.live && bookingFare) {
      var shown = confirmedFareRoute(slug, res);
      var liveOut = lf && lf.outbound || {};
      if (bookingFare.origin_airport && liveOut.from && bookingFare.origin_airport !== liveOut.from) bookingExact = '';
      if (bookingFare.destination_airport && liveOut.to && bookingFare.destination_airport !== liveOut.to) bookingExact = '';
      if (shown && typeof bookingFare.transfers === 'number' && shown.stops != null && liveOut.stops != null && bookingFare.transfers !== liveOut.stops) bookingExact = '';
      if (shown && typeof bookingFare.transfers === 'number' && shown.nonstop !== (bookingFare.transfers === 0)) bookingExact = '';
    }
    if (st.cls === 'economy' && ticket) {
      var generalBooking = fallbackUrl || (window.PCCCompare.aviasalesUrl ? window.PCCCompare.aviasalesUrl(st.from, st.arr || '', st.date, st.retdate) : (ticket.url || ''));
      ticket.bookingUrl = bookingExact || generalBooking;
      ticket.bookingExact = !!bookingExact;
      if (lf && lf.merged && lf.price > 0) {
        /* The selected price and its exact-ticket link always come from the same merged fare. */
        var mergedExact = lf.booking_exact ? cachedAviasalesTicket({ price: lf.price, exact_dates: true,
          departure_at: lf.departure_at, return_at: lf.return_at, link: lf.booking_url }) : '';
        ticket.bookingUrl = mergedExact || generalBooking;
        ticket.bookingExact = !!mergedExact;
        if (lf.source === 'Aviasales') ticket.url = ticket.bookingUrl;
      }
    }
    var confirmed = confirmedFareRoute(slug, res);
    if (confirmed) {
      head.liveRoute = confirmed;
      head.confirmedFare = true;
    } else if (head.liveRoute) {
      delete head.liveRoute;
    }
    if (!head.liveRoute && !head.direct) {
      var savedRoute = ignavRoute(slug);
      if (savedRoute && savedRoute.status === 'stops') head.liveRoute = { nonstop: false, stops: savedRoute.stops, via: savedRoute.via || [] };
    }
    /* (2) Round-trip pet fee (1 dog or 1 cat, always x2) */
    var L0 = PF.lines[0] || {}, fee;
    var FXF = L0.tk ? null : window.PCCCompare.parseFee(ZF, 2);
    if (L0.tk) fee = { state: 'verified', usd: [ZF.calc_amount * 2, ZF.calc_amount * 2], rt: true, note: t('f.tk_bus_rule') };
    else if (FXF) fee = { state: 'verified', usd: FXF.usd, min: FXF.min, orig: FXF.orig, rt: true, note: ZF.classMultiplier ? t('f.class_mult', { cls: t('cls2.' + st.cls), pct: Math.round((ZF.classMultiplier - 1) * 100) }) : '' };
    else if (L0.v) fee = { state: 'verified', usd: L0.v, rt: true, note: ZF.classMultiplier ? t('f.class_mult', { cls: t('cls2.' + st.cls), pct: Math.round((ZF.classMultiplier - 1) * 100) }) : '' };
    else if (L0.text) fee = { state: 'verified', text: L0.text, rt: true };
    else fee = { state: L0.txt === 'NP' ? 'not_published' : 'unverified', text: L0.txt === 'NP' ? T.np : T.nv };
    /* All public planner cards use the same fee presentation. */
    fee.plannerDisplay = unifiedFee(slug, ZF);
    if (klmCheck(slug, ZF) && !fee.usd) {
      fee.text = KLM_CHECK_TXT[LANG] || KLM_CHECK_TXT.en;
      fee.checkLabel = fee.text;
    }
    if (slug === 'turkish' && ZF && ZF.state === 'not_published' && window.PCCStatus) {
      fee.text = window.PCCStatus.label('airline', LANG);
    }
    if (fee.plannerDisplay.source) { fee.src = fee.plannerDisplay.source; fee.showSource = true; }
    /* (3) Cabin conditions: ONLY what is allowed + RED highlighter critical clauses */
    var allowed = [], critical = [];
    if (ca && ca.state === 'yes') {
      allowed.push(T.cabin_ok + (a && a.weight_text ? ' (' + a.weight_text + ')' : ''));
    }
    if (c.hold === 'yes') {
      allowed.push(T.hold_ok);
    } else if (c.hold === 'cargo') {
      allowed.push(T.cargo);
    }
    if (!allowed.length) {
      allowed.push(T.acc_check);
    }
    if (c.hold === 'no') critical.push(T.crit_no_hold);
    if (ca && ca.state === 'no' && (c.hold === 'yes' || c.hold === 'cargo')) critical.push(T.crit_hold_only);
    if (ca && ca.note) critical.push({ label: airlineName(slug) + ' · ' + (T['cls_' + st.cls] || st.cls) + ':', text: ca.note, noTranslate: true });
    var cabin = { allowed: allowed, critical: critical };
    /* p14: exact transport mode for this pet on this airline */
    var p14Cabin = c.cabin !== 'no' && !(ca && ca.state === 'no'), p14Hold = c.hold === 'yes' || (st.mode === 'hold' && c.hold === 'cargo');
    var modeExact = p14Cabin && p14Hold ? 'both' : p14Hold ? 'hold' : 'cabin';
    if (st.mode === 'service') {
      var Lsd = sdT();
      var isUnv = !sdRec || sdRec.status === 'non_verifie' || sdRec.accepts_service_dogs !== true;
      fee = isUnv
        ? { state: 'unverified', text: Lsd.to_verify }
        : { state: 'verified', usd: [0, 0], rt: true, text: Lsd.free };
      allowed = [];
      critical = [];
      if (isUnv) {
        critical.push(Lsd.to_verify);
      } else {
        allowed.push(Lsd.accepted);
        if (sdRec.advance_notice) allowed.push(Lsd.notice + sdVal(sdRec.advance_notice));
        if (sdRec.forms_required && sdRec.forms_required.length) allowed.push(Lsd.forms + sdRec.forms_required.slice(0, 2).map(sdVal).join(' · '));
      }
      var cwDest = sdCountryWarn(st.to);
      if (cwDest) critical.push(cwDest);
      cabin = { allowed: allowed, critical: critical };
      modeExact = 'service';
    }
    /* (4) Estimated vet fees (excluded from official subtotal) */
    var vet = [], oc = originCountry(st.from), FD = R.field || {}, rt = R.routes && R.routes[st.to];
    /* 01/01/2027 16:21-16:23 (Marc): the USDA export clinic estimate ($325-550) applies to international trips leaving the US only.
       US domestic (incl. Hawaii, Alaska, territories) and intra-EU trips with an EU pet passport: no export certificate -> no vet estimate. */
    if (oc === 'US' && FD.clinic_health_certificate_usd && !usDomesticTrip()) {
      vet.push({ label: t('b.clinic'), usd: FD.clinic_health_certificate_usd });
      if (rt && rt.needs_titer && !st.titer && FD.clinic_favn_titer_usd) vet.push({ label: t('b.favn'), usd: FD.clinic_favn_titer_usd });
    }
    var EV = R.estimates || {};
    if (EV.vet && EV.vet[oc]) vet = EV.vet[oc];
    /* (5) Official administrative fees */
    var admin = PF.lines.slice(1).map(function (l) { return { label: l.label, usd: l.v && (l.v[0] > 0 || l.v[1] > 0) ? l.v : null, free: !!l.free }; });
    var X = oc && R.origin_export && R.origin_export[oc];
    var xf = X && X.rules && X.rules.fee;
    if (xf && xf.verified && xf.value && !krDomesticTrip()) {
      var XC = window.PCCCompare.parseText(xf.value);
      if (XC) admin.push({ label: T.exp_fee.split('{auth}').join(X.authority || oc), usd: XC.usd, orig: XC.orig, src: xf.source });
      else admin.push({ label: T.exp_fee.split('{auth}').join(X.authority || oc), text: String(xf.value).replace(/\.$/, ''), addText: String(xf.value).replace(/ per case\.?$/i, '').replace(/\.$/, ''), src: xf.source });
    }
    var D = R.destinations && R.destinations[st.to], entry = D && D.entry && D.entry[st.species];
    /* 23/12/2026: verified destination official fees (e.g. UAE MOCCAE permit + arrival release) counted in Official + total */
    var DOF = D && D.official_fees && D.official_fees[st.species];
    if (Array.isArray(DOF)) DOF.forEach(function (f) {
      if (!f || typeof f.usd !== 'number') return;
      admin.push({ label: f.label + (f.amount != null && f.currency ? ' (' + f.amount + ' ' + f.currency + ')' : ''), usd: [f.usd, f.usd], src: f.source });
    });
    if (entry && !Array.isArray(DOF) && !krDomesticTrip()) {
      var pq = ['import_permit', 'quarantine'].map(function (k) { return entry[k] && entry[k].value; }).filter(Boolean).join(' ');
      if (pq && FEE_RX.test(pq)) {
        var cp = pageOf(DST[st.to]);
        admin.push({ label: T.perm_q, html: '<span class="pcmp-unk">' + esc(T.perm_nv) + '</span>' + (cp ? ' · <a href="' + esc(cp) + '">' + esc(T.perm_see) + '</a>' : '') });
      }
    }
    sgQuarantine(admin);
    var cmpOut = { slug: slug, name: airlineName(slug), head: head, ticket: ticket, fee: fee, cabin: cabin, vet: vet, admin: admin, modeExact: modeExact };
    if (st.mode === 'service') { cmpOut.sdRec = sdRec || null; cmpOut.sdTr = SDTR; }
    return cmpOut;
  }
  /* Singapore AVS quarantine: shared by airline columns and the cargo screen. */
  var SG_Q_TXT = {
    "en": {
      "title": "AVS quarantine (Singapore)",
      "s1": "Schedule I: no quarantine if all veterinary conditions are met.",
      "s2": "Schedule II: no quarantine if the personal exemption conditions are met; otherwise at least 10 days of home quarantine (smart collar: S${home}/day).",
      "s3": "Schedule III: at least 30 days of quarantine at the AQC.",
      "other": "Check the quarantine category of the country of departure.",
      "aqc": "AQC rates for a 30-day quarantine (Schedule III): S${fan}/day with fan or S${air}/day air-conditioned, plus S${transport} transport. Total: S${min}–S${max}.",
      "excluded": "Not included in the total for this departure country.",
      "check": "To check"
    },
    "fr": {
      "title": "Quarantaine AVS (Singapour)",
      "s1": "Catégorie I : aucune quarantaine si toutes les conditions vétérinaires sont remplies.",
      "s2": "Catégorie II : aucune quarantaine si les conditions d’exemption personnelle sont remplies ; sinon au moins 10 jours de quarantaine à domicile (collier connecté : S${home}/jour).",
      "s3": "Catégorie III : au moins 30 jours de quarantaine à l’AQC.",
      "other": "Vérifiez la catégorie de quarantaine du pays de départ.",
      "aqc": "Tarifs AQC pour une quarantaine de 30 jours (catégorie III) : S${fan}/jour en salle ventilée ou S${air}/jour en salle climatisée, plus S${transport} de transport. Total : S${min}–S${max}.",
      "excluded": "Non inclus dans le total pour ce pays de départ.",
      "check": "À vérifier"
    },
    "es": {
      "title": "Cuarentena AVS (Singapur)",
      "s1": "Categoría I: sin cuarentena si se cumplen todas las condiciones veterinarias.",
      "s2": "Categoría II: sin cuarentena si se cumplen las condiciones de exención personal; de lo contrario, al menos 10 días de cuarentena en casa (collar inteligente: S${home}/día).",
      "s3": "Categoría III: al menos 30 días de cuarentena en el AQC.",
      "other": "Compruebe la categoría de cuarentena del país de salida.",
      "aqc": "Tarifas AQC para una cuarentena de 30 días (categoría III): S${fan}/día con ventilador o S${air}/día con aire acondicionado, más S${transport} de transporte. Total: S${min}–S${max}.",
      "excluded": "No incluido en el total para este país de salida.",
      "check": "Por verificar"
    },
    "de": {
      "title": "AVS-Quarantäne (Singapur)",
      "s1": "Kategorie I: keine Quarantäne, wenn alle Veterinärbedingungen erfüllt sind.",
      "s2": "Kategorie II: keine Quarantäne, wenn die Bedingungen für die persönliche Ausnahme erfüllt sind; andernfalls mindestens 10 Tage Quarantäne zu Hause (intelligentes Halsband: S${home}/Tag).",
      "s3": "Kategorie III: mindestens 30 Tage Quarantäne im AQC.",
      "other": "Prüfen Sie die Quarantänekategorie des Abfluglandes.",
      "aqc": "AQC-Tarife für 30 Tage Quarantäne (Kategorie III): S${fan}/Tag mit Ventilator oder S${air}/Tag mit Klimaanlage, zuzüglich S${transport} für den Transport. Gesamt: S${min}–S${max}.",
      "excluded": "Für dieses Abflugland nicht in der Gesamtsumme enthalten.",
      "check": "Zu prüfen"
    },
    "it": {
      "title": "Quarantena AVS (Singapore)",
      "s1": "Categoria I: nessuna quarantena se sono soddisfatte tutte le condizioni veterinarie.",
      "s2": "Categoria II: nessuna quarantena se sono soddisfatte le condizioni di esenzione personale; altrimenti almeno 10 giorni di quarantena a domicilio (collare intelligente: S${home}/giorno).",
      "s3": "Categoria III: almeno 30 giorni di quarantena presso l’AQC.",
      "other": "Verificare la categoria di quarantena del paese di partenza.",
      "aqc": "Tariffe AQC per una quarantena di 30 giorni (categoria III): S${fan}/giorno con ventilatore o S${air}/giorno con aria condizionata, più S${transport} di trasporto. Totale: S${min}–S${max}.",
      "excluded": "Non incluso nel totale per questo paese di partenza.",
      "check": "Da verificare"
    },
    "ja": {
      "title": "AVS 検疫（シンガポール）",
      "s1": "区分I：すべての獣医衛生条件を満たす場合、検疫は不要です。",
      "s2": "区分II：個人輸入の免除条件を満たす場合、検疫は不要です。満たさない場合は、最低10日間の自宅検疫が必要です（スマート首輪：1日S${home}）。",
      "s3": "区分III：AQCで最低30日間の検疫が必要です。",
      "other": "出発国の検疫区分を確認してください。",
      "aqc": "30日間のAQC検疫料金（区分III）：扇風機設備は1日S${fan}、冷房設備は1日S${air}、別途輸送費S${transport}。合計：S${min}–S${max}。",
      "excluded": "この出発国の合計金額には含まれていません。",
      "check": "要確認"
    },
    "ko": {
      "title": "AVS 검역(싱가포르)",
      "s1": "구분 I: 모든 수의학적 조건을 충족하면 검역이 필요 없습니다.",
      "s2": "구분 II: 개인 반입 면제 조건을 충족하면 검역이 필요 없습니다. 그렇지 않으면 최소 10일간 자택 검역을 해야 합니다(스마트 목걸이: 1일 S${home}).",
      "s3": "구분 III: AQC에서 최소 30일간 검역을 해야 합니다.",
      "other": "출발 국가의 검역 구분을 확인하세요.",
      "aqc": "30일 AQC 검역 요금(구분 III): 선풍기 시설은 1일 S${fan}, 냉방 시설은 1일 S${air}, 운송비 S${transport} 별도. 합계: S${min}–S${max}.",
      "excluded": "이 출발 국가의 합계에는 포함되지 않습니다.",
      "check": "확인 필요"
    }
  };
  var KLM_CHECK_TXT = {"en":"To check","fr":"À vérifier","es":"Por verificar","de":"Zu prüfen","it":"Da verificare","ja":"要確認","ko":"확인 필요"};
  function klmCheck(slug, z) { return slug === 'klm' && st.mode !== 'service' && (!z || z.state !== 'verified') && !(z && z.businessRule); }
  function sgQuarantine(admin) {
    var D = R.destinations && R.destinations[st.to];
    if (st.to !== 'SG' || !D || !D.quarantine_fees || !D.schedules) return;
    var oc = originCountry(st.from);
    if (oc === 'HI') oc = 'US';
    if (oc === 'SG') return;
    var q = D.quarantine_fees, tq = SG_Q_TXT[LANG] || SG_Q_TXT.en;
    var s1 = (D.schedules.schedule_I && D.schedules.schedule_I.countries) || [];
    var s2 = (D.schedules.schedule_II && D.schedules.schedule_II.countries) || [];
    var cat = s1.indexOf(oc) > -1 ? 'I' : s2.indexOf(oc) > -1 ? 'II' : oc ? 'III' : '';
    var vars = { home: q.home_quarantine_collar_sgd_per_day, fan: q.aqc_fan_sgd_per_day, air: q.aqc_aircon_sgd_per_day, transport: q.aqc_transport_sgd, min: q.schedule_III_30d_min_sgd, max: q.schedule_III_30d_max_sgd };
    var fmt = function (s) {
      return esc(s.replace(/\{(\w+)\}/g, function (_, k) { return vars[k] != null ? String(vars[k]) : ''; })).replace(/\b(AVS|AQC)\b/g, '<span translate="no">$1</span>');
    };
    var applicable = cat === 'I' ? tq.s1 : cat === 'II' ? tq.s2 : cat === 'III' ? tq.s3 : tq.other;
    var item = {
      label: tq.title,
      src: q.source,
      info: cat !== 'III',
      sgSchedule: cat,
      html: '<span class="pcmp-sgq-rule">' + fmt(applicable) + '</span>' +
        '<span class="pcmp-sgq-rates">' + fmt(tq.aqc) + '</span>' +
        (cat !== 'III' ? '<span class="pcmp-sgq-note">' + fmt(tq.excluded) + '</span>' : ('<span class="pcmp-sgq-note">' + esc(rng(q.schedule_III_30d_min_usd, q.schedule_III_30d_max_usd)) + '</span>'))
    };
    if (cat === 'III') item.usd = [q.schedule_III_30d_min_usd, q.schedule_III_30d_max_usd];
    admin.push(item);
  }

  function compareHtml(cols, pool, CL, P, res) {
    var T = window.PCCCompare.labels(LANG);
    return window.PCCCompare.html({
      serviceDog: st.mode === 'service',
      lang: LANG, pro: false, title: false, species: st.species, cls: st.cls, vetOrigin: originCountry(st.from) || '', vetByOrigin: true,
      vetNone: intraEuTrip() ? (VET_NONE_TXT[LANG] || VET_NONE_TXT.en).eu : (usDomesticTrip() ? (VET_NONE_TXT[LANG] || VET_NONE_TXT.en).us : (krDomesticTrip() ? (VET_NONE_TXT[LANG] || VET_NONE_TXT.en).kr : '')),
      rng: rng, money: moneyFmt,
      cols: cols.map(function (s) { return colModel(s, res, CL); }),
      options: cmpOptions(pool, CL, P),
      groupOrder: ['direct', 'connecting', 'unconf', 'check'],
      groupLabels: { direct: T.g_direct, connecting: ({ en: 'Connecting flight', fr: 'Avec escale', de: 'Mit Zwischenstopp', es: 'Con escala', it: 'Con scalo', ja: '乗り継ぎあり', ko: '경유' })[LANG] || 'Connecting flight', unconf: T.g_unconf, check: T.g_check },
      srcLabel: T.src,
      fxDate: window.PCCCompare.fxDate(LANG),
      fxSrc: window.PCCCompare.fxSrc(),
      /* p14 (Marc, 19/12/2026): 0 cached Aviasales fare -> table still shown, ticket column links to live Aviasales */
      nofare: !!st.p14NoFare
    });
  }
  function cmpRerender(background) {
    if (background === true && window.PCCGate && window.PCCGate.refreshFares) { window.PCCGate.refreshFares(); return; }
    var calc = document.getElementById('pcc2-calc'); if (calc) calc.click(); else render();
  }
  function cmpPick(i, slug) {
    var cur = (st.cols || []).slice(), j = cur.indexOf(slug);
    if (j > -1 && j !== i) cur[j] = cur[i];
    cur[i] = slug;
    st.colPick = cur;
    if (i === 0) { st.airline = slug; st.airExplicit = true; }
    cmpRerender();
    setTimeout(function () { var s = document.querySelector('select.pcmp-sel[data-col="' + i + '"]'); if (s) s.focus(); }, 60);
  }
  /* 19/12/2026 p6 (Marc via Manager, ask-defcil): safety nets. Case A = 0 compatible cabin/hold airline (country cargo rule or pet profile);
     Case B = compatible airlines but no cached fare. Both keep official admin fees + vet estimates, never a flight+pet TOTAL. */
  function safeFees(PK) {
    var slug = (PK.fullPool && PK.fullPool[0]) || (st.listed && st.listed[0]) || null;
    if (slug) { var m = colModel(slug, null, PK.CL || {}); return { admin: m.admin, vet: m.vet }; }
    var vet = [], oc = originCountry(st.from), FD = R.field || {}, rt = R.routes && R.routes[st.to], EV = R.estimates || {};
    if (oc === 'US' && FD.clinic_health_certificate_usd && !usDomesticTrip()) { vet.push({ label: t('b.clinic'), usd: FD.clinic_health_certificate_usd }); if (rt && rt.needs_titer && !st.titer && FD.clinic_favn_titer_usd) vet.push({ label: t('b.favn'), usd: FD.clinic_favn_titer_usd }); }
    if (EV.vet && EV.vet[oc]) vet = EV.vet[oc];
    var admin = [], T = window.PCCCompare.labels(LANG), X = oc && !krDomesticTrip() && R.origin_export && R.origin_export[oc], xf = X && X.rules && X.rules.fee;
    if (xf && xf.verified && xf.value) { var XC = window.PCCCompare.parseText(xf.value); if (XC) admin.push({ label: T.exp_fee.split('{auth}').join(X.authority || oc), usd: XC.usd, orig: XC.orig, src: xf.source }); else admin.push({ label: T.exp_fee.split('{auth}').join(X.authority || oc), text: String(xf.value).replace(/.$/, ''), addText: String(xf.value).replace(/ per case[.]?$/i, '').replace(/.$/, ''), src: xf.source }); }
    var D = R.destinations && R.destinations[st.to], DOF = D && D.official_fees && D.official_fees[st.species];
    if (Array.isArray(DOF)) DOF.forEach(function (f) {
      if (!f || typeof f.usd !== 'number') return;
      admin.push({ label: f.label + (f.amount != null && f.currency ? ' (' + f.amount + ' ' + f.currency + ')' : ''), usd: [f.usd, f.usd], src: f.source });
    });
    sgQuarantine(admin);
    return { admin: admin, vet: vet };
  }
  function safeBase(PK) {
    var dst = DST[st.to], cp = pageOf(dst);
    return { lang: LANG, pro: false, vetOrigin: originCountry(st.from) || '', vetByOrigin: true, rng: rng, money: moneyFmt, dep: st.from, arr: st.arr || st.to, date: st.date, retdate: st.retdate, cls: st.cls,
      country: destName(st.to), countryUrl: cp || '', fees: safeFees(PK), srcLabel: window.PCCCompare.labels(LANG).src };
  }
  function safeBlockHtml(PK, res) {
    var o = safeBase(PK);
    if (st.mode === 'service') o.serviceDog = true;
    if (!PK.fullPool.length && PK.p15OffRoute) { return window.PCCCompare.addingHtml(o); }
    if (!PK.fullPool.length) {
      if (PK.cargoDest) { o.reason = 'country'; return window.PCCCompare.cargoHtml(o); }
      var zb = zeroBlockHtml();
      if (PK.dropped && PK.dropped.profile) { o.reason = 'profile'; o.zeroHtml = zb; return window.PCCCompare.cargoHtml(o); }
      if (PK.raw > 0) { o.reason = 'profile'; o.zeroHtml = zb; return window.PCCCompare.cargoHtml(o); }
      o.zeroHtml = zb; return window.PCCCompare.zeroFeesHtml(o);
    }
    if (PK.faresReady && !PK.priced.length) {
      o.names = PK.fullPool.map(airlineName);
      o.url = (res && res.search_url) || '';
      return window.PCCCompare.noPriceHtml(o);
    }
    return '';
  }
  /* 01/01/2027 (Marc): honest message instead of empty unpriced cards when Ignav confirms either
     (a) 0 commercial flights on the pair, or (b) operating airlines all refuse pets in cabin. */
  var ROUTE_STATUS_TXT = {
    en: {
      nc_t: 'No airline operating {from} → {arr} accepts pets in the cabin',
      nc_p: 'The airlines flying this route on your dates only allow pets in checked hold or cargo. Switch to Hold / cargo mode or try a nearby major airport.',
      nc_btn: 'Switch to Hold / cargo',
      nd_t: 'No domestic airline on {from} → {arr} accepts pets in the cabin',
      nd_p: 'The only cabin fares found for these dates are connections on foreign airlines, which are not shown on domestic routes. Switch to Hold / cargo mode or try another date.',
      nf_t: 'No commercial flights found for {from} → {arr} on these dates',
      nf_p: 'No scheduled round-trip flights were returned for this airport pair. Try a nearby major hub or different dates.'
    },
    fr: {
      nc_t: 'Aucune compagnie opérant {from} → {arr} n’accepte les animaux en cabine',
      nc_p: 'Les compagnies desservant cette liaison à vos dates n’autorisent le transport qu’en soute ou en fret. Passez en mode Soute / fret ou essayez un grand aéroport voisin.',
      nc_btn: 'Passer en mode Soute / fret',
      nd_t: 'Aucune compagnie nationale sur {from} → {arr} n’accepte les animaux en cabine',
      nd_p: 'Les seuls tarifs cabine trouvés à ces dates sont des correspondances sur des compagnies étrangères, non affichées sur les vols intérieurs. Passez en mode Soute / fret ou essayez une autre date.',
      nf_t: 'Aucun vol commercial trouvé pour {from} → {arr} à ces dates',
      nf_p: 'Aucun aller-retour régulier n’a été trouvé sur cette liaison. Essayez un grand aéroport voisin ou d’autres dates.'
    },
    es: {
      nc_t: 'Ninguna aerolínea que opera {from} → {arr} acepta mascotas en cabina',
      nc_p: 'Las aerolíneas en esta ruta solo permiten mascotas en bodega o carga. Cambie a modo Bodega / carga o pruebe un aeropuerto cercano.',
      nc_btn: 'Cambiar a Bodega / carga',
      nd_t: 'Ninguna aerolínea nacional en {from} → {arr} acepta mascotas en cabina',
      nd_p: 'Las únicas tarifas en cabina encontradas para estas fechas son conexiones en aerolíneas extranjeras, que no se muestran en rutas nacionales. Cambie a modo Bodega / carga o pruebe otra fecha.',
      nf_t: 'No se encontraron vuelos comerciales para {from} → {arr} en estas fechas',
      nf_p: 'No hay vuelos regulares de ida y vuelta en este par de aeropuertos. Pruebe un aeropuerto principal cercano u otras fechas.'
    },
    it: {
      nc_t: 'Nessuna compagnia sulla rotta {from} → {arr} accetta animali in cabina',
      nc_p: 'Le compagnie su questa rotta consentono gli animali solo in stiva o cargo. Passa alla modalità Stiva / cargo o prova un aeroporto vicino.',
      nc_btn: 'Passa a Stiva / cargo',
      nd_t: 'Nessuna compagnia nazionale sulla rotta {from} → {arr} accetta animali in cabina',
      nd_p: 'Le uniche tariffe in cabina trovate per queste date sono coincidenze su compagnie straniere, non mostrate sulle rotte nazionali. Passa alla modalità Stiva / cargo o prova un’altra data.',
      nf_t: 'Nessun volo commerciale trovato per {from} → {arr} in queste date',
      nf_p: 'Non risultano voli di andata e ritorno su questa coppia di aeroporti. Prova un grande aeroporto vicino o altre date.'
    },
    de: {
      nc_t: 'Keine Fluggesellschaft auf {from} → {arr} erlaubt Haustiere in der Kabine',
      nc_p: 'Die Fluggesellschaften auf dieser Strecke erlauben Haustiere nur im Frachtraum oder als Fracht. Wechseln Sie zu Frachtraum / Cargo oder wählen Sie einen nahen Flughafen.',
      nc_btn: 'Zu Frachtraum / Cargo wechseln',
      nd_t: 'Keine inländische Fluggesellschaft auf {from} → {arr} erlaubt Haustiere in der Kabine',
      nd_p: 'Die einzigen Kabinenpreise für diese Daten sind Umsteigeverbindungen ausländischer Fluggesellschaften, die auf Inlandsstrecken nicht angezeigt werden. Wechseln Sie zu Frachtraum / Cargo oder versuchen Sie ein anderes Datum.',
      nf_t: 'Keine Linienflüge für {from} → {arr} an diesen Daten gefunden',
      nf_p: 'Für diese Flughafenverbindung wurden keine Hin- und Rückflüge gefunden. Probieren Sie einen großen Nachbarflughafen oder andere Daten.'
    },
    ja: {
      nc_t: '{from} → {arr} を運航する航空会社で客室同伴（機内持込）可能な便はありません',
      nc_p: 'この路線を運航する航空会社は貨物室預入または航空貨物のみ対応しています。貨物室モードに切り替えるか、近隣の主要空港をお試しください。',
      nc_btn: '貨物室／貨物モードに切替',
      nd_t: '{from} → {arr} の国内航空会社で客室同伴（機内持込）可能な会社はありません',
      nd_p: 'この日程で見つかった客室同伴可能な運賃は外国航空会社の乗り継ぎ便のみで、国内線では表示されません。貨物室／貨物モードに切り替えるか、別の日程をお試しください。',
      nf_t: '指定日程で {from} → {arr} の定期便が見つかりませんでした',
      nf_p: 'この空港間での往復便が確認できませんでした。近隣の主要空港または別の日程をお試しください。'
    },
    ko: {
      nc_t: '{from} → {arr} 노선 운항사 중 기내 반입을 허용하는 항공사가 없습니다',
      nc_p: '이 노선을 운항하는 항공사는 위탁 수하물(화물칸) 또는 화물 운송만 허용합니다. 화물칸 모드로 전환하거나 인근 주요 공항을 선택해 보세요.',
      nc_btn: '화물칸 / 카고 모드로 전환',
      nd_t: '{from} → {arr} 국내 항공사 중 기내 반입을 허용하는 항공사가 없습니다',
      nd_p: '이 날짜에 확인된 기내 반입 가능 요금은 외국 항공사의 경유 일정뿐이며, 국내선에서는 표시되지 않습니다. 화물칸 / 카고 모드로 전환하거나 다른 날짜를 시도해 보세요.',
      nf_t: '선택하신 날짜에 {from} → {arr} 정기 항공편이 없습니다',
      nf_p: '이 공항 조합의 왕복 항공편이 확인되지 않았습니다. 인근 주요 공항이나 다른 날짜를 시도해 보세요.'
    }
  };
  function routeStatusKind(PK, fres) {
    if (PK.cargoDest || st.cls !== 'economy' || PK.priced.length > 0) return '';
    var LV = liveRes();
    if (!LV) return '';
    var lvOps = LV.per_airline ? Object.keys(LV.per_airline) : [];
    if (LV.status === 'ok' && lvOps.length > 0 && st.mode === 'cabin') {
      /* 01/01/2027: domestic route where foreign connecting airlines returned by Ignav do have a cabin fare but are hidden
         (no off-network pollution on domestic routes): say « no domestic airline », not « no airline ». */
      if (p13Domestic()) {
        var dcc3 = p13C(originCountry(st.from));
        var foreignCabin = lvOps.some(function (x) {
          var f = LV.per_airline[x]; if (!f || !(f.price > 0) || p13DomesticOk(x, dcc3) || !AIR[x]) return false;
          var c = classifyPair(x); var ca = classAccept(x);
          return c.cabin !== 'no' && !(ca && ca.state === 'no') && c.bucket !== 'hidden' && c.bucket !== 'unavailable';
        });
        if (foreignCabin) return 'no-domestic-cabin';
      }
      return 'no-cabin';
    }
    if (LV.status === 'none' && (!fres || fres.status === 'none')) return 'no-flights';
    return '';
  }
  function routeStatusHtml(kind) {
    if (!document.getElementById('pl2-rstat-css')) {
      var stl = document.createElement('style');
      stl.id = 'pl2-rstat-css';
      stl.textContent = '.pl2-rstat{margin:12px 0;padding:18px 20px;border:2px solid #d9b765;border-radius:14px;background:#f6efe1;color:#0b2447}.pl2-rstat-t{margin:0 0 8px;font-weight:800;font-size:1.06rem;color:#962f24}.pl2-rstat-p{margin:0 0 12px;font-size:.95rem;line-height:1.45;color:#0b2447}.pl2-rstat-btn{display:inline-block;padding:9px 15px;border-radius:10px;border:2px solid #0b2447;background:#fff8eb;color:#0b2447;font-weight:800;font-size:.92rem;cursor:pointer}.pl2-rstat-btn:hover{background:#efe3c6}';
      document.head.appendChild(stl);
    }
    var L = ROUTE_STATUS_TXT[LANG] || ROUTE_STATUS_TXT.en;
    var rep = function (s) { return s.split('{from}').join(st.from).split('{arr}').join(st.arr || st.to); };
    var attr = kind === 'no-domestic-cabin' ? 'no-domestic-cabin-on-route' : (kind === 'no-cabin' ? 'no-cabin-on-route' : 'no-flights-on-route');
    var h = '<div class="pl2-rstat" role="status" data-pcc-route-status="' + attr + '">';
    var tt = kind === 'no-domestic-cabin' ? (L.nd_t || ROUTE_STATUS_TXT.en.nd_t) : (kind === 'no-cabin' ? L.nc_t : L.nf_t);
    var pp = kind === 'no-domestic-cabin' ? (L.nd_p || ROUTE_STATUS_TXT.en.nd_p) : (kind === 'no-cabin' ? L.nc_p : L.nf_p);
    h += '<p class="pl2-rstat-t">' + esc(rep(tt)) + '</p>';
    h += '<p class="pl2-rstat-p">' + esc(rep(pp)) + '</p>';
    if (kind === 'no-cabin' || kind === 'no-domestic-cabin') h += '<button type="button" class="pl2-rstat-btn" data-pcc-switch-hold="1">' + esc(L.nc_btn) + '</button>';
    h += '</div>';
    var zb = zeroBlockHtml();
    if (zb) h += zb;
    return h;
  }
  /* 01/01/2027: the catalogue below the comparison uses the same eligible airlines as the cards.
     No additional request: reuse the live result already loaded by liveLoad (12 h server cache). */
  function syncedSavedRoute(slug) {
    if (!IRX || !Array.isArray(IRX.routes) || !slug || slug === 'virgin-atlantic' || !hasPCCPage(slug)) return null;
    var matches = IRX.routes.filter(function (r) {
      return r && r.airline === slug && nearAirport(r.origin, st.from) &&
        (st.arr ? nearAirport(r.destination, st.arr) : r.destination_country === st.to);
    });
    function score(r) { return (r.origin === st.from ? 0 : 2) + (!st.arr || r.destination === st.arr ? 0 : 1); }
    matches.sort(function (a, b) { return score(a) - score(b); });
    return matches[0] || null;
  }
  function syncedAirlineBlock(P, PK, collapsed, res, sel) {
    var LV = liveRes();
    if (!LV || LV.status !== 'ok' || st.cls !== 'economy') return null;
    var dset = pairAirlines().direct, routes = {}, groups = { direct: [], stops: [], unconf: [], collapsed: [] };
    function code(a) { return '<span translate="no">' + esc(a) + '</span>'; }
    function label(k, v) {
      var out = esc(t('sync.' + k));
      if (v) Object.keys(v).forEach(function (n) { out = out.split('{' + n + '}').join(v[n]); });
      return out;
    }
    function viaList(v) {
      if (!Array.isArray(v)) return [];
      return v.map(function (x) { return typeof x === 'string' ? x : (x && (x.iata || x.airport || x.code)) || ''; }).filter(Boolean);
    }
    function count(v) {
      if (typeof v === 'string' && /^\d+$/.test(v)) v = Number(v);
      return typeof v === 'number' && isFinite(v) && v >= 0 ? v : null;
    }
    function stopText(n, via) {
      return label(n === 1 ? 'stop1' : (n > 1 ? 'stopn' : 'stops'), { n: esc(n) }) +
        (via && via.length ? label('via', { v: via.map(code).join(', ') }) : '');
    }
    var vsHide = !(st.mode === 'service' && SDX['virgin-atlantic'] && SDX['virgin-atlantic'].accepts_service_dogs === true);
    var order = (PK.ordered || PK.fullPool || []).filter(function (x) { return x && !(x === 'virgin-atlantic' && vsHide); });
    (PK.fullPool || []).forEach(function (x) { if (x && !(x === 'virgin-atlantic' && vsHide) && order.indexOf(x) < 0) order.push(x); });
    order.forEach(function (x) {
      var c = classifyPair(x);
      if (c.bucket === 'hidden' || c.bucket === 'unavailable') return;
      var f = fareOf(res, x);
      var real = !!(f && f.price > 0 && (f.live === true || f.exact_dates === true));
      var fr = real ? confirmedFareRoute(x, res) : null;
      var lf = LV.per_airline && LV.per_airline[x];
      var saved = syncedSavedRoute(x);
      var ig = ignavRoute(x) || saved;
      /* A recorded Ignav itinerary confirms the route even if that entry has no price. */
      if (!fr && lf && lf.outbound && hasPCCPage(x)) {
        var lo = lf.outbound, n0 = count(lo.stops);
        if (n0 == null && typeof lo.nonstop === 'boolean' && lo.nonstop) n0 = 0;
        if (n0 != null || lo.nonstop === false) {
          var li = lf.inbound || {}, n1 = count(li.stops);
          var connecting0 = n0 > 0 || n1 > 0 || lo.nonstop === false || li.nonstop === false;
          fr = { nonstop: !connecting0, stops: n0, via: viaList(lo.via), from: lo.from || st.from, to: lo.to || st.arr || '' };
          fr.diffFrom = differentAirport(fr.from, st.from);
          fr.diffTo = differentAirport(fr.to, st.arr || '');
        }
      }
      var nb = nearbyDirect(x, res);
      var direct = fr ? fr.nonstop : (dset.indexOf(x) > -1 || liveDirect(x) || !!nb || !!(ig && ig.status === 'direct'));
      var kind = direct ? 'direct' : ((fr && !fr.nonstop) || (ig && ig.status === 'stops') ? 'stops' : 'unconf');
      var html = '', from = st.from, to = st.arr || '';
      if (kind === 'direct') {
        if (fr) { from = fr.from || st.from; to = fr.to || st.arr || ''; }
        else if (nb) { from = nb.from || st.from; to = nb.to || st.arr || ''; }
        else if (saved && saved.status === 'direct' && dset.indexOf(x) < 0) { from = saved.origin; to = saved.destination || to; }
        html = label('direct', { a: code(from) });
      } else if (kind === 'stops') {
        var n = fr ? fr.stops : (ig && ig.stops), via = fr ? viaList(fr.via) : viaList(ig && ig.via);
        if (fr) { from = fr.from || st.from; to = fr.to || st.arr || ''; }
        else if (saved) { from = saved.origin || st.from; to = saved.destination || to; }
        if (!via.length && saved && saved.status === 'stops' && saved.origin === from && saved.destination === to && saved.stops === n)
          via = viaList(saved.via);
        var outN = lf && lf.outbound ? count(lf.outbound.stops) : null;
        var inN = lf && lf.inbound ? count(lf.inbound.stops) : null;
        if (lf && lf.outbound && fr && (f && f.live || !(f && f.price > 0)) && lf.inbound &&
            (outN !== inN || viaList(lf.outbound.via).join(',') !== viaList(lf.inbound.via).join(','))) {
          var ov = viaList(lf.outbound.via), iv = viaList(lf.inbound.via);
          html = label('out') + (outN === 0 ? label('direct', { a: code(from) }) : stopText(outN, ov)) +
            ' · ' + label('ret') + (inN === 0 ? label('direct', { a: code(lf.inbound.from || to) }) : stopText(inN, iv));
        } else if (lf && lf.outbound && f && f.live && outN != null && outN > 0) {
          html = stopText(outN, viaList(lf.outbound.via));
        } else html = stopText(n, via);
      }
      if (kind !== 'unconf') {
        if (kind === 'stops' && differentAirport(from, st.from)) html += ' · ' + label('from', { a: code(from) });
        if (differentAirport(to, st.arr || '')) html += ' · ' + label('to', { a: code(to) });
      }
      routes[x] = { kind: kind, html: html };
      groups[kind === 'unconf' && collapsed.indexOf(x) > -1 ? 'collapsed' : kind].push(x);
    });

    var h = '', info = P.info || {};
    if (!groups.direct.length && !groups.stops.length && !groups.unconf.length && !groups.collapsed.length) {
      h = '<div class="pl2-unv"><p class="pl2-alert is-info pl2-unv-msg">' + esc(t('f.none_mode')) + '</p></div>';
      return { html: h, routes: routes };
    }
    if (groups.direct.length)
      h += '<p class="pl2-grp is-direct">' + esc(t('sync.directGrp', { country: destName(st.to) })) + '</p>' + airlineTable(groups.direct, sel, info, true, routes);
    if (groups.stops.length) {
      h += '<p class="pl2-grp is-connecting" id="pl2-connecting">' + esc(t('sync.stopGrp', { country: destName(st.to) })) + '</p>' +
        '<p class="pl2-sync-warn">' + esc(t('k.conn_warn')) + '</p>' + airlineTable(groups.stops, sel, info, false, routes);
    }
    if (groups.unconf.length) {
      var openU = st.unconfOpen || (st.airline && groups.unconf.indexOf(st.airline) > -1);
      h += '<details class="pl2-collapsed pl2-unconf-grp" id="pl2-unconf"' + (openU ? ' open' : '') + '><summary><span class="pl2-unconf-n">' +
        esc(t('sync.unconfGrp', { n: groups.unconf.length })) + '</span></summary>' +
        '<p class="pl2-sober-notice">' + esc(t('route.note')) + '</p>' + airlineTable(groups.unconf, sel, info, false, routes) + '</details>';
    }
    if (groups.collapsed.length) {
      var isCls = st.mode === 'cabin' && (st.cls === 'business' || st.cls === 'first');
      h += '<details class="pl2-collapsed" id="pl2-collapsed"' + ((st.collapsedOpen || (st.airline && groups.collapsed.indexOf(st.airline) > -1)) ? ' open' : '') +
        '><summary>' + esc(t((isCls ? 'f.collapsed_class' : 'f.collapsed_accept') + (groups.collapsed.length === 1 ? '1' : ''), { n: groups.collapsed.length })) +
        '</summary>' + airlineTable(groups.collapsed, sel, info, false, routes) + '</details>';
    }
    return { html: h, routes: routes };
  }

  function renderPair() {
    syncServiceUi();
    var P = pairAirlines();
    var all = P.direct.concat(P.unconfirmed);
    var rows = all.map(fitPair);
    var beforeFilter = all.length;
    /* shared filters (pcc-airline-filter.js): pet acceptance per mode + route, then cabin class */
    var CLS = {}, collapsed = [];
    all.forEach(function (x) { CLS[x] = classifyPair(x); });
    collapsed = all.filter(function (x) { return CLS[x].bucket === 'collapsed'; });
    P.direct = P.direct.filter(function (x) { return CLS[x].bucket === 'main'; });
    P.unconfirmed = P.unconfirmed.filter(function (x) { return CLS[x].bucket === 'main'; });
    all = P.direct.concat(P.unconfirmed);
    rows = all.map(fitPair);
    P.filteredOut = beforeFilter > 0 && !all.length && !collapsed.length;
    var unavail = pairAirlines().direct.concat(pairAirlines().unconfirmed).filter(function (x) { return CLS[x].bucket === 'unavailable'; });
    var selectable = all.concat(collapsed);
    var fl = fareList(selectable), fk = fareKey(fl);
    st.fareKey = fk;
    var fres = window.PCC_PLANNER_FARES[fk] || SEEN_BUSY[fk] || (st.cls !== 'economy' ? { status: 'no_class' } : null);
    var seenPending = !!(fl.length && !fres && !SEEN_TRIED[fk]);
    var PK = pickCols(P, collapsed, fres);
    st.cols = PK.cols;
    var sel = PK.cols[0] || null;
    st.seenPending = seenPending;
    st.airlineSel = sel;
    var h = '';
    var synced = null;
    try { synced = syncedAirlineBlock(P, PK, collapsed, fres, sel); } catch (e) { synced = null; }
    $('pl2-airlines').classList.toggle('pl2-synced', !!synced);
    /* planner note from main (Spirit hotfix PR #25): shown when the unconfirmed group is present, never above confirmed direct flights */
    if (!synced && (P.unconfirmed.length || collapsed.some(function (x) { return pairAirlines().direct.indexOf(x) < 0; }))) h += '<p class="pl2-sober-notice">' + esc(t('route.note')) + ' · ' + esc(t('k.conn_warn')) + '</p>';
    if (synced) {
      h = synced.html;
    } else if (!all.length && !collapsed.length) {
      h = beforeFilter ? '<div class="pl2-unv"><p class="pl2-alert is-info pl2-unv-msg">' + esc(t('f.none_mode')) + '</p></div>' : '<div class="pl2-unv"><p class="pl2-alert is-info pl2-unv-msg"><b>' + esc(t('u.title')) + '</b> ' + esc(t('k.no_airlines', { country: destName(st.to) })) + '</p></div>';
    } else if (!all.length && collapsed.length) {
      h = '';
    } else {
      h += '<p class="pl2-rnote">' + esc(t('k.pick')) + '</p>';
      if (P.direct.length) h += '<p class="pl2-grp is-direct">' + esc(t('k.grp_direct', { from: st.from, country: destName(st.to) })) + '</p>' + airlineTable(P.direct, sel, P.info, true);
      if (P.unconfirmed.length) {
        /* 15/12/2026 (Marc via Manager): unconfirmed routes / connections in a group collapsed by default, with a warning */
        var openU = st.unconfOpen || (st.airline && P.unconfirmed.indexOf(st.airline) > -1);
        h += '<details class="pl2-collapsed pl2-unconf-grp" id="pl2-unconf"' + (openU ? ' open' : '') + '><summary><span class="pl2-unconf-n">' + esc(t(P.unconfirmed.length === 1 ? 'k.unconf_n1' : 'k.unconf_n', { n: P.unconfirmed.length })) + '</span></summary>' +
          airlineTable(P.unconfirmed, sel, P.info, false) + '</details>';
      }
    }
    if (!synced && collapsed.length) {
      var isCls = st.mode === 'cabin' && (st.cls === 'business' || st.cls === 'first');
      var cd = collapsed.filter(function (x) { return P.direct.indexOf(x) > -1 || (pairAirlines().direct.indexOf(x) > -1); });
      var cu = collapsed.filter(function (x) { return cd.indexOf(x) < 0; });
      h += '<details class="pl2-collapsed" id="pl2-collapsed"' + ((st.collapsedOpen || (st.airline && collapsed.indexOf(st.airline) > -1)) ? ' open' : '') + '><summary>' + esc(t((isCls ? 'f.collapsed_class' : 'f.collapsed_accept') + (collapsed.length === 1 ? '1' : ''), { n: collapsed.length })) + '</summary>';
      if (cd.length) h += '<p class="pl2-grp is-direct">' + esc(t('k.grp_direct', { from: st.from, country: destName(st.to) })) + '</p>' + airlineTable(cd, sel, P.info, true);
      if (cu.length) h += airlineTable(cu, sel, P.info, false);
      h += '</details>';
    }
    unavail.forEach(function (x) { if (st.airline !== x) return; /* explanatory line only when the user looks for this airline (?airline=) */ h += '<p class="pl2-unavail" data-airline-unavailable="' + esc(x) + '"><b><span translate="no">' + esc(airlineName(x)) + '</span>:</b> ' + esc((LANG === 'en' && window.PCCAirlineFilter.unavailableNote && window.PCCAirlineFilter.unavailableNote(x, ZNX)) || t('f.va_unavailable')) + ' <small><a href="https://www.virginatlantic.com/en-US/help/articles/can-i-book-a-flight-to-travel-with-my-pet----291a6729-8e4d-4ada-92b3-c8553503694a" target="_blank" rel="noopener">' + esc(t('x.source')) + '</a></small></p>'; });
    if (sel) h += detailPlan(sel, synced && synced.routes[sel] ? synced.routes[sel].kind === 'direct' : pairAirlines().direct.indexOf(sel) > -1);
    /* p15 (Marc, 19/12/2026): no airline to detail (0 verified airline covers the route) -> still show the official destination entry rules
       and origin exit rules, never the stale plan of the previous route */
    else {
      [].forEach.call(document.querySelectorAll('#pl2-plan'), function (n) { n.remove(); });
      var D15 = R.destinations && R.destinations[st.to], E15 = D15 && D15.entry && D15.entry[st.species];
      var oc15 = originCountry(st.from), X15 = oc15 && R.origin_export && R.origin_export[oc15];
      var hp = '<div class="pl2-plan p15-plan-country" id="pl2-plan">';
      if (E15) hp += '<p class="pl2-rh" data-part="entry">' + esc(t('x.entry', { country: destName(st.to), pet: t(st.species) })) + (D15.authority ? ' <small>' + esc(D15.authority) + '</small>' : '') + '</p>' + rulesTable(st.to === 'PH' ? E15 : E15, 'f.', D15.sources);
      if (X15 && X15.rules) hp += '<p class="pl2-rh" data-part="exit">' + esc(t('x.exit', { from: st.from })) + (X15.authority ? ' <small>' + esc(X15.authority) + '</small>' : '') + '</p>' + rulesTable(X15.rules, 'f.', X15.sources);
      h += hp + '</div>';
    }
    var dst = DST[st.to], cp = pageOf(dst), links = [];
    if (cp) links.push('<a class="cc-ghost" href="' + esc(cp) + '">' + esc(t('u.country', { country: destName(st.to) })) + '</a>');
    links.push('<a class="cc-ghost" href="' + esc(loc('/airlines/')) + '">' + esc(t('u.airlines')) + '</a>');
    h += '<p class="pl2-unv-links">' + links.join('') + '</p>';
    var holdLive = liveWaiting(PK.cargoDest);
    if (holdLive) {
      liveLoad();
      $('pl2-airlines').innerHTML = liveWaitHtml();
    } else {
      $('pl2-airlines').innerHTML = h;
    }
    classNote(sel);
    /* 16/12/2026 missing-prices fix: same reason as the airline list (none accepts in this mode/class vs no documented airline) */
    st.listed = selectable;
    var bud = $('pl2-budget');
    window.PCCCompare.bind(bud, cmpPick);
    if (holdLive) {
      bud.innerHTML = '';
      seenLoad(fl, true); liveLoad();
    } else if (seenPending) {
      $('pl2-airlines').querySelectorAll('tr.is-sel').forEach(function (x) { x.classList.remove('is-sel'); });
      $('pl2-airlines').querySelectorAll('.pl2-asel[aria-pressed="true"]').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      bud.innerHTML = '<p class="pcmp-loading" role="status">' + esc(window.PCCCompare.labels(LANG).tk_loading) + '</p>';
      seenLoad(fl); if (!PK.cargoDest) liveLoad();
    } else if (sel) { if (!PK.cargoDest) liveLoad(); bud.innerHTML = compareHtml(PK.cols, PK.pool, PK.CL, P, fres); }
    else {
      /* 01/01/2027 0-results fix: even when static tables list 0 airlines for a non-cargo route, query live-fare
         and seen-fare so Ignav/Aviasales can supply real operating airlines and prices instead of stopping at « 0 results ». */
      if (!PK.cargoDest) { liveLoad(); seenLoad(fl, true); }
      var rk0 = routeStatusKind(PK, fres);
      bud.innerHTML = (rk0 ? routeStatusHtml(rk0) : '') || safeBlockHtml(PK, fres) || zeroBlockHtml() || ('<p class="pl2-unv-short"><span class="pl2-v is-chk">' + esc(t('x.unverified')) + '</span> ' + esc(beforeFilter ? t('f.none_mode') : t('k.no_airlines', { country: destName(st.to) })) + '</p>');
    }
    /* p14 (Marc, 19/12/2026): Aviasales returned 0 cached fares but compatible airlines exist -> keep the comparison table
       (up to 3 compatible airlines, existing eligibility / non-ticket-fee ranking) with a banner + Total note to add the Aviasales ticket price.
       01/01/2027: if Ignav confirmed 0 flights or 0 cabin-accepting operating airlines, show an honest route status instead of empty unpriced cards. */
    if (!holdLive && sel && PK.pool.length && PK.faresReady && !PK.priced.length) {
      var rk1 = routeStatusKind(PK, fres);
      if (rk1) { bud.innerHTML = routeStatusHtml(rk1); }
      else {
        st.p14NoFare = true;
        try { bud.innerHTML = compareHtml(PK.cols.slice(0, CMP_N), PK.pool, PK.CL, P, fres); } finally { st.p14NoFare = false; }
      }
    }
    /* 01/01/2027 07:26 (Marc, voice): Virgin Atlantic must not be shown in the planner at all (no « suspendu » note).
       It stays excluded from the comparison pool, the column choices and the fare requests (see pickCols / fareList). */
    if (!CUR) {
      $('pl2-timeline').innerHTML = '<p class="pl2-unv-short"><span class="pl2-v is-chk">' + esc(t('x.unverified')) + '</span> ' + esc(t('u.nobudget')) + '</p>';
    }
    var pass = $('pl2-passport');
    if (pass && sel) pass.href = loc('/passport/') + '?from=' + encodeURIComponent(originCountry(st.from) || '') + '&to=' + st.to + '&airline=' + encodeURIComponent(sel) + '&pet=' + st.species;
  }

  function writeQuery2() {
    var q = new URLSearchParams();
    q.set('from', st.from); q.set('to', st.to); q.set('species', st.species); q.set('weight', String(st.weight));
    if (st.carrier !== 1.5) q.set('carrier', String(st.carrier));
    q.set('mode', st.mode);
    if (st.date) q.set('date', st.date);
    if (st.titer && st.to === 'JP') q.set('titer', st.titer);
    if (st.nights !== 7) q.set('nights', String(st.nights));
    q.set('class', st.cls || 'economy');
    if (st.airline && st.airExplicit) q.set('airline', st.airline);   /* only an explicit choice goes into the URL */
    if (st.colPick && st.colPick.length && st.cols && st.cols.length) q.set('cols', st.cols.join(','));
    try { history.replaceState(null, '', location.pathname + '?' + q.toString() + location.hash); } catch (e) {}
  }

  function syncClassButtons() {
    [].forEach.call($('pl2-bud').querySelectorAll('button'), function (b) { var on = b.getAttribute('data-v') === st.cls; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }
  document.addEventListener('click', function (e) {
    var sh = e.target.closest && e.target.closest('[data-pcc-switch-hold]');
    if (sh) {
      var hb = document.querySelector('#pl2-mode button[data-v="hold"]');
      if (hb) hb.click();
      return;
    }
    var b = e.target.closest && e.target.closest('.pl2-asel[data-airline]');
    if (!b) return;
    st.airline = b.getAttribute('data-airline'); st.airExplicit = true;
    var cur = (st.cols || []).slice(), j = cur.indexOf(st.airline); if (j > 0) cur[j] = cur[0]; cur[0] = st.airline; st.colPick = cur;
    render();
    var nb = document.querySelector('.pl2-asel[data-airline="' + st.airline + '"]'); if (nb) nb.focus();
  });
  function init() {
    buildLists();
    readQuery();
    fillSelects();
    $('pl2-from').value = st.from; if ($('pl2-arr')) $('pl2-arr').value = st.arr;
    if (BADAP.length) { if (!st.from) $('pl2-from').value = ''; if ($('pl2-arr') && !st.arr) $('pl2-arr').value = ''; } if ($('pl2-to')) $('pl2-to').value = st.to; if ($('pl2-date') && !$('pl2-date').value) $('pl2-date').value = st.date; if ($('pl2-retdate') && !$('pl2-retdate').value) $('pl2-retdate').value = st.retdate;
    ['pl2-from', 'pl2-arr', 'pl2-to'].forEach(function (id) { var el = $(id); if (el) el.addEventListener('change', function () { st.airline = ''; st.airExplicit = false; st.colPick = []; if (BADAP.length && $('pl2-from').value && (!$('pl2-arr') || $('pl2-arr').value)) BADAP = []; }); });
    if ($('pl2-to')) $('pl2-to').addEventListener('change', function () { BADTO = ''; }); if ($('pl2-arr')) $('pl2-arr').addEventListener('change', function () { BADTO = ''; });
    /* 16/12/2026: destination search = exact / prefix match only, never a stale or first pick (pcc-dest-search.js) */
    if ($('pl2-to') && (CTX || Object.keys(DST).length > 4) && window.PCCDestSearch) window.PCCDestSearch.attach($('pl2-to'), { lang: LANG, inputClass: 'pl2-search', countries: CTX && CTX.countries, airports: APX && APX.airports, dataUrl: '/assets/data/pcc-dest-aliases.json?v=20261216ds2' });
    $('pl2-w').value = st.weight; $('pl2-cw').value = st.carrier; if ($('pl2-n')) $('pl2-n').value = st.nights;
    $('pl2-date').value = st.date; $('pl2-titer').value = st.titer;
    var td = iso(today()); $('pl2-date').min = td; $('pl2-titer').max = td;
    seg('pl2-sp', 'species'); seg('pl2-mode', 'mode'); seg('pl2-bud', 'cls');
    ['pl2-from', 'pl2-arr', 'pl2-to', 'pl2-w', 'pl2-cw', 'pl2-date', 'pl2-retdate', 'pl2-titer'].forEach(function (id) {
      var el = $(id); if (!el) return; /* 19/12/2026 p5: pl2-to removed by the P1 form -> planner init crashed ("reading 'addEventListener'") and showed "Could not load the data" */
      el.addEventListener('input', render); el.addEventListener('change', render);
    });
    root.classList.add('is-ready');
    window.PCCPlannerRender = render;
    render();
  }
  /* lot5: every direct-routes*.json listed in direct-routes-index.json (a browser cannot list a folder); fallback pcc-direct-routes.json */
  function loadDirect() {
    return getOpt('/assets/data/direct-routes-index.json?v=20270101af1').then(function (idx) {
      var files = idx && Array.isArray(idx.files) ? idx.files : [];
      if (!files.length) return getOpt('/assets/data/pcc-direct-routes.json?v=20270101af1');
      return Promise.all(files.map(function (f) { return getOpt('/assets/data/' + f + '?v=20261224dxb1'); })).then(function (parts) {
        var m = {}, any = false;
        parts.forEach(function (d) {
          if (!d || typeof d !== 'object') return;
          any = true;
          Object.keys(d).forEach(function (dep) {
            if (dep.charAt(0) === '_' || !d[dep] || typeof d[dep] !== 'object' || Array.isArray(d[dep])) return;
            var tgt = m[dep] = m[dep] || {};
            Object.keys(d[dep]).forEach(function (c) {
              if (!Array.isArray(d[dep][c])) return;
              var lst = tgt[c] = tgt[c] || [], seen = {};
              lst.forEach(function (x) { seen[x.airline + '>' + x.dest_airport] = 1; });
              d[dep][c].forEach(function (x) { if (x && !seen[x.airline + '>' + x.dest_airport]) { seen[x.airline + '>' + x.dest_airport] = 1; lst.push(x); } });
            });
          });
        });
        return any ? m : getOpt('/assets/data/pcc-direct-routes.json?v=20270101af1');
      });
    });
  }
  function getJSON(u) { return fetch(u, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }); }
  function getOpt(u) { return getJSON(u).catch(function () { return null; }); }
  Promise.all([getJSON('/assets/data/pcc-fees-rules.json?v=20270102ana1'), getJSON('/airlines/data/compare-airlines.json?v=20270102ana1'), getOpt('/assets/data/pcc-airports.json?v=20270102ap40'), getOpt('/assets/data/pcc-countries.json?v=20270102ana1'), getOpt('/assets/data/pcc-airlines.json?v=20270102ana1'), getOpt('/assets/data/pcc-country-airlines.json?v=igdc72dc0810'), Promise.all([loadDirect(), getOpt('/assets/data/pcc-ignav-routes.json?v=igc1df046c19'), getOpt('/assets/data/pcc-dest-aliases.json?v=20261216ds2')]).then(function (v) { IRX = v[1]; if (v[2] && Array.isArray(v[2].metros)) DIRECT_METROS = v[2].metros.map(function (m) { return m.airports || []; }).filter(function (a) { return a.length > 1; }); return v[0]; }), getOpt('/assets/data/pcc-departure-countries.json?v=20261226a100'), getOpt('/assets/data/pcc-airport-operators.json?v=20261215p20'), getOpt('/assets/data/cabin-class.json?v=20270102ana1'), getOpt('/assets/data/airline-zones.json?v=20270102ana1'), getOpt('/assets/data/pcc-fx-rates.json?v=20261217c3'), getOpt('/assets/data/pcc-service-dogs.json?v=20270102ana1')]).then(function (x) {
    if (x[x.length - 1] && Array.isArray(x[x.length - 1].airlines)) { SDTR = x[x.length - 1].translations || {}; x[x.length - 1].airlines.forEach(function (s) { SDX[s.slug] = s; }); }
    CAX = x[5]; DRX = x[6]; DPX = x[7]; CLX = x[9]; ZNX = x[10]; OPX = x[8]; if (window.PCCAirlineFilter.setZones) window.PCCAirlineFilter.setZones(ZNX);
    R = x[0]; APX = x[2]; CTX = x[3]; ALX = x[4];
    if (window.PCCCompare && window.PCCCompare.setFx) window.PCCCompare.setFx(x[x.length - 2]);
    (x[1].airlines || []).forEach(function (a) { AIR[a.slug] = a; });
    init();
  }).catch(function () {
    var e = $('pl2-err'); if (e) { e.hidden = false; e.textContent = t('err.load'); }
  });
  window.PCC_PLANNER = { state: st, render: render };
})();
