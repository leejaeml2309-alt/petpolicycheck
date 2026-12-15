/* pcc-titer-dest 20261215t1 · /titer-calculator/ (6 langues) : destinations chargées depuis /assets/data/titer-destinations.json.
   - Les 7 options historiques (JP, KR, EU, GB, US, CA, MX) restent dans le HTML, dans le même ordre, avec le même calcul
     et les mêmes textes : aucune régression. Les autres entrées du JSON (FR, DE, IT, ES, AU, HI, IN, PH, TH) sont ajoutées
     ensuite, triées par nom dans la langue de la page.
   - Faits sourcés affichés sous le résultat (#titer-facts, hors #out pour que la carte PNG des options historiques reste identique).
   - verified:false + status not_published -> libellé gris partagé .pcc-status-np (pcc-status.js, copié de la branche planner).
     verified:false sans ce statut -> « non vérifié, à confirmer auprès de la compagnie ou du pays ».
   - Liens pays : lus dans entry.pages (présence réelle du fichier dans site/). Chargeur isolé loadCountryIndex() :
     à l'intégration, il peut lire /assets/data/pcc-countries.json (champ pages) à la place. */
(function () {
  'use strict';
  var DATA_URL = '/assets/data/titer-destinations.json?v=20261215t1';
  var LEGACY = ['JP', 'KR', 'EU', 'GB', 'US', 'CA', 'MX'];
  var LEGACY_CALC = {
    KR: { name: 'South Korea (APQA)', wait: 0 },
    JP: { name: 'Japan (MAFF / AQS)', wait: 180 },
    EU: { name: 'EU / France / Germany', wait: 21 },
    GB: { name: 'United Kingdom', wait: 21 },
    US: { name: 'USA (CDC)', wait: 0 },
    CA: { name: 'Canada (CFIA)', wait: 0 },
    MX: { name: 'Mexico (SENASICA)', wait: 0 }
  };
  var FIELDS = ['titer_required', 'threshold_iu_ml', 'wait_after_sample_days', 'validity', 'approved_lab'];
  var NAMES = {
    FR: { en: 'France', fr: 'France', es: 'Francia', de: 'Frankreich', it: 'Francia', ja: 'フランス' },
    DE: { en: 'Germany', fr: 'Allemagne', es: 'Alemania', de: 'Deutschland', it: 'Germania', ja: 'ドイツ' },
    IT: { en: 'Italy', fr: 'Italie', es: 'Italia', de: 'Italien', it: 'Italia', ja: 'イタリア' },
    ES: { en: 'Spain', fr: 'Espagne', es: 'España', de: 'Spanien', it: 'Spagna', ja: 'スペイン' },
    AU: { en: 'Australia', fr: 'Australie', es: 'Australia', de: 'Australien', it: 'Australia', ja: 'オーストラリア' },
    HI: { en: 'Hawaii', fr: 'Hawaï', es: 'Hawái', de: 'Hawaii', it: 'Hawaii', ja: 'ハワイ' },
    IN: { en: 'India', fr: 'Inde', es: 'India', de: 'Indien', it: 'India', ja: 'インド' },
    PH: { en: 'Philippines', fr: 'Philippines', es: 'Filipinas', de: 'Philippinen', it: 'Filippine', ja: 'フィリピン' },
    TH: { en: 'Thailand', fr: 'Thaïlande', es: 'Tailandia', de: 'Thailand', it: 'Thailandia', ja: 'タイ' }
  };
  var AUTH = {
    FR: 'EU rules', DE: 'EU rules', IT: 'EU rules', ES: 'EU rules', AU: 'DAFF', HI: 'Animal Quarantine Branch', IN: 'AQCS', PH: 'BAI', TH: 'DLD'
  };
  var S = {
    en: { facts: 'Destination rules and sources', unverified: 'Not verified, confirm with the airline or the country', source: 'Source', checked: 'checked', guide: 'Country guide',
      titer_required: 'Rabies titer test required', threshold_iu_ml: 'Threshold (IU/ml)', wait_after_sample_days: 'Wait after the blood sample', validity: 'Validity of the result', approved_lab: 'Approved laboratory',
      yes: 'Yes', no: 'No', days: 'days', timeline_unverified: 'Countdown not shown: the waiting period for this destination is not verified.', unverified_dest: 'Not verified, confirm with the airline or the country' },
    fr: { facts: 'Règles de la destination et sources', unverified: 'non vérifié, à confirmer auprès de la compagnie ou du pays', source: 'Source', checked: 'vérifié le', guide: 'Guide du pays',
      titer_required: 'Titrage antirabique exigé', threshold_iu_ml: 'Seuil (UI/ml)', wait_after_sample_days: 'Délai après la prise de sang', validity: 'Validité du résultat', approved_lab: 'Laboratoire agréé',
      yes: 'Oui', no: 'Non', days: 'jours', timeline_unverified: 'Compte à rebours non affiché : le délai d’attente de cette destination n’est pas vérifié.', unverified_dest: 'non vérifié, à confirmer auprès de la compagnie ou du pays' },
    es: { facts: 'Normas del destino y fuentes', unverified: 'no verificado, confirmar con la aerolínea o el país', source: 'Fuente', checked: 'comprobado el', guide: 'Guía del país',
      titer_required: 'Test de anticuerpos antirrábicos exigido', threshold_iu_ml: 'Umbral (UI/ml)', wait_after_sample_days: 'Espera tras la extracción de sangre', validity: 'Validez del resultado', approved_lab: 'Laboratorio autorizado',
      yes: 'Sí', no: 'No', days: 'días', timeline_unverified: 'Cuenta atrás no mostrada: el periodo de espera de este destino no está verificado.', unverified_dest: 'no verificado, confirmar con la aerolínea o el país' },
    de: { facts: 'Bestimmungen des Ziels und Quellen', unverified: 'nicht verifiziert, bei der Airline oder dem Land zu bestätigen', source: 'Quelle', checked: 'geprüft am', guide: 'Länderleitfaden',
      titer_required: 'Tollwut-Antikörpertest erforderlich', threshold_iu_ml: 'Grenzwert (IE/ml)', wait_after_sample_days: 'Wartezeit nach der Blutentnahme', validity: 'Gültigkeit des Ergebnisses', approved_lab: 'Zugelassenes Labor',
      yes: 'Ja', no: 'Nein', days: 'Tage', timeline_unverified: 'Countdown nicht angezeigt: Die Wartezeit für dieses Ziel ist nicht verifiziert.', unverified_dest: 'nicht verifiziert, bei der Airline oder dem Land zu bestätigen' },
    it: { facts: 'Regole della destinazione e fonti', unverified: 'non verificato, da confermare presso la compagnia o il Paese', source: 'Fonte', checked: 'verificato il', guide: 'Guida del Paese',
      titer_required: 'Test anticorpale antirabbico richiesto', threshold_iu_ml: 'Soglia (UI/ml)', wait_after_sample_days: 'Attesa dopo il prelievo di sangue', validity: 'Validità del risultato', approved_lab: 'Laboratorio autorizzato',
      yes: 'Sì', no: 'No', days: 'giorni', timeline_unverified: 'Conto alla rovescia non mostrato: il periodo di attesa di questa destinazione non è verificato.', unverified_dest: 'non verificato, da confermare presso la compagnia o il Paese' },
    ja: { facts: '渡航先の規則と出典', unverified: '未確認：航空会社または渡航先の国にご確認ください', source: '出典', checked: '確認日', guide: '国別ガイド',
      titer_required: '狂犬病抗体検査の要否', threshold_iu_ml: '基準値（IU/ml）', wait_after_sample_days: '採血後の待機期間', validity: '結果の有効期間', approved_lab: '認定検査機関',
      yes: '必要', no: '不要', days: '日', timeline_unverified: 'カウントダウンは表示していません：この渡航先の待機期間は未確認です。', unverified_dest: '未確認：航空会社または渡航先の国にご確認ください' }
  };
  var data = null, countryIndex = null;
  function lang() {
    var l = '';
    try { if (window.PPC_LANG && window.PPC_LANG.get) l = window.PPC_LANG.get(); } catch (e) {}
    if (!l) { var m = location.pathname.match(/^\/(fr|es|de|it|ja)(?=\/|$)/); l = m ? m[1] : (document.documentElement.getAttribute('data-ppc-locale') || 'en'); }
    l = String(l).slice(0, 2).toLowerCase();
    return S[l] ? l : 'en';
  }
  function t(k) { var L = lang(); return (S[L] && S[L][k]) || S.en[k] || ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function label(code) {
    var sel = document.getElementById('dest');
    if (LEGACY.indexOf(code) >= 0 && sel) {
      var o = sel.querySelector('option[value="' + code + '"]');
      if (o && o.textContent.trim()) return o.textContent.trim();
    }
    var L = lang(), n = NAMES[code] ? (NAMES[code][L] || NAMES[code].en) : (data && data.destinations[code] ? data.destinations[code].name : code);
    return AUTH[code] ? n + ' (' + AUTH[code] + ')' : n;
  }
  /* Isolated country-page loader. Today: pages recorded in titer-destinations.json from file existence in site/.
     Integration: set USE_COUNTRIES_INDEX = true to read /assets/data/pcc-countries.json ({countries:[{code,pages}]}). */
  var USE_COUNTRIES_INDEX = false;
  function loadCountryIndex() {
    if (!USE_COUNTRIES_INDEX) return Promise.resolve(null);
    return fetch('/assets/data/pcc-countries.json', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !Array.isArray(j.countries)) return null;
      var idx = {};
      j.countries.forEach(function (c) { if (c && c.code) idx[c.code] = c.pages || { en: c.page || null }; });
      return idx;
    }).catch(function () { return null; });
  }
  function pageFor(code) {
    var L = lang(), e = data && data.destinations[code];
    if (!e) return null;
    var pages = (countryIndex && countryIndex[code]) || e.pages;
    if (!pages) return null;
    if (pages[L]) return pages[L];
    if (L !== 'en' && pages.en) return pages.en; /* no page in this language: existing EN page */
    return null;
  }
  function isLegacy(code) { return LEGACY.indexOf(code) >= 0; }
  function entry(code) { return data && data.destinations ? data.destinations[code] || null : null; }
  function fieldState(f) {
    if (window.PCCStatus) {
      var st = window.PCCStatus.state(f);
      if (st === 'unverified' && f && typeof f === 'object' && typeof f.verified === 'string' && f.verified && f.value !== null && f.value !== undefined) return 'verified';
      return st;
    }
    if (f && typeof f === 'object' && (f.verified === true || (typeof f.verified === 'string' && f.verified)) && f.value !== null && f.value !== undefined) return 'verified';
    return f && f.status === 'not_published' ? 'not_published' : 'unverified';
  }
  function destUnverified(code) {
    var e = entry(code);
    if (!e) return false;
    /* new destination: no countdown when the post-sample wait is not verified (never imply a delay) */
    return fieldState(e.wait_after_sample_days) === 'unverified';
  }
  /* calc info for the inline calculator */
  function calc(code) {
    if (isLegacy(code)) return { legacy: true, name: LEGACY_CALC[code].name, wait: LEGACY_CALC[code].wait, unverified: false };
    var e = entry(code);
    if (!e) return null;
    var w = (typeof e.wait === 'number' && isFinite(e.wait)) ? e.wait : 0;
    return { legacy: false, name: label(code), wait: w, note: typeof e.note === 'string' ? e.note : '', unverified: destUnverified(code) };
  }
  function has(code) { return isLegacy(code) || !!entry(code); }
  function addOptions() {
    var sel = document.getElementById('dest');
    if (!sel || !data) return;
    var cur = sel.value;
    Array.prototype.slice.call(sel.querySelectorAll('option[data-titer-extra]')).forEach(function (o) { o.parentNode.removeChild(o); });
    var L = lang();
    var codes = Object.keys(data.destinations).filter(function (c) { return !isLegacy(c); });
    codes.sort(function (a, b) { return label(a).localeCompare(label(b), L); });
    codes.forEach(function (c) {
      var o = document.createElement('option');
      o.value = c; o.setAttribute('data-titer-extra', '1');
      o.textContent = label(c);
      sel.appendChild(o);
    });
    if (cur && has(cur)) sel.value = cur;
  }
  function valueText(f) {
    var v = f.value;
    if (v === true) return t('yes');
    if (v === false) return t('no');
    if (typeof v === 'number') return String(v);
    return String(v);
  }
  function srcLink(url) {
    if (typeof url !== 'string' || !/^https?:\/\//.test(url)) return '';
    var host = url.replace(/^https?:\/\//, '').split('/')[0];
    return ' <a class="ptiter-src" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(t('source')) + ' <span translate="no">' + esc(host) + '</span></a>';
  }
  function renderFacts(code) {
    var box = document.getElementById('titer-facts');
    if (!box) return;
    var e = entry(code);
    var out = document.getElementById('out');
    if (!e || !out || !out.innerHTML.trim()) { box.innerHTML = ''; return; }
    var L = lang();
    var h = '<section class="ptiter-result ptiter-facts" aria-live="polite"><h2 class="ptiter-facts-title">' + esc(t('facts')) + ' · ' + esc(label(code)) + '</h2><dl class="ptiter-facts-list">';
    FIELDS.forEach(function (k) {
      var f = e[k], st = fieldState(f);
      h += '<div class="ptiter-fact" data-field="' + k + '" data-state="' + st + '"><dt>' + esc(t(k)) + '</dt><dd>';
      if (st === 'verified') {
        h += '<span class="ptiter-fact-val">' + esc(valueText(f)) + '</span>';
        h += srcLink(f.source);
        if (f.checked) h += ' <span class="ptiter-fact-chk">· ' + esc(t('checked')) + ' ' + esc(String(f.checked).replace(/ KST$/, '')) + '</span>';
      } else if (st === 'not_published') {
        h += window.PCCStatus ? window.PCCStatus.badge('authority', L) : '<span class="pcc-status-np" data-kind="authority"></span>';
        h += srcLink(window.PCCStatus ? window.PCCStatus.source(f) : f.source);
      } else {
        h += '<span class="ptiter-unverified">' + esc(t('unverified')) + '</span>';
      }
      h += '</dd></div>';
    });
    h += '</dl>';
    var pg = pageFor(code);
    if (pg) h += '<p class="ptiter-facts-guide"><a href="' + esc(pg) + '">' + esc(t('guide')) + '</a></p>';
    h += '</section>';
    box.innerHTML = h;
  }
  function unverifiedHtml(code, pet) {
    var petLbl = pet;
    try { var T = window.PPC_T; if (T) petLbl = T('titer.pet.' + String(pet).toLowerCase(), pet); } catch (e) {}
    return '<div class="ptiter-result ptiter-unverified-dest"><p class="ptiter-dest">' + esc(label(code)) + ' · ' + esc(petLbl) + '</p><p class="ptiter-note ptiter-unverified">' + esc(t('unverified_dest')) + '</p><p class="ptiter-note">' + esc(t('timeline_unverified')) + '</p></div>';
  }
  var ready = Promise.all([
    fetch(DATA_URL, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('titer data ' + r.status); return r.json(); }).catch(function () { return null; }),
    loadCountryIndex()
  ]).then(function (res) {
    data = res[0] && res[0].destinations ? res[0] : null;
    countryIndex = res[1];
    if (data) addOptions();
    return data;
  });
  window.PPCTiterDest = { ready: ready, isLegacy: isLegacy, has: has, calc: calc, label: label, renderFacts: renderFacts, unverifiedHtml: unverifiedHtml, addOptions: addOptions, lang: lang,
    data: function () { return data; } };
})();
