function ppcPassES(){try{var d=document.documentElement;if((d.getAttribute('data-ppc-locale')||'')==='es')return true;if((location.pathname||'').indexOf('/es/')===0)return true;if((d.lang||'').toLowerCase().indexOf('es')===0)return true;}catch(e){}return false;}
/* PetPolicyCheck · Unified Route Engine v1 (#1 Pet Travel Passport)
 * Pure function: computePassport(input, DATA) -> {legs, timeline, traps, airline, url}
 * input = {from:'US', to:'MX', state:'FL'|null, airline:'delta'|null, pet:'dog'|'cat', ret:true|false, date:'YYYY-MM-DD'|null, retDate:...}
 * No network, no storage: works on GitHub Pages and file://. */
(function (g) {
  const OFF = { 'D-180': 180, 'D-30': 30, 'D-21': 21, 'D-10': 10, 'D-5': 5, 'Airport Day': 0 };

  const FEE_SEC = {
    en: "From a secondary source: confirm with the airline before paying.",
    es: "De una fuente secundaria: confirme con la aerolínea antes de pagar.",
    fr: "Source secondaire : confirmez auprès de la compagnie avant de payer.",
    de: "Aus einer sekundären Quelle: Bestätigen Sie den Betrag vor der Zahlung bei der Airline.",
    it: "Da una fonte secondaria: confermi con la compagnia prima di pagare.",
    ja: "二次情報源です。お支払い前に航空会社へご確認ください。",
    ko: "2차 출처입니다. 결제 전에 항공사에 확인하십시오."
  };
  const INTERNAL_RE = /needs[_-]?review|fetcher|verification_level|verified_at|\bTODO\b|\bFIXME\b/gi;
  const SEC_HINT = /secondary source|fuente secundaria|fonte secondaria|sekundär|二次|2차 출처|needs[_-]?review|fetcher|recheck/i;
  function passLang() {
    try {
      var d = document.documentElement;
      var l = ((d.getAttribute('data-desk-lang') || d.getAttribute('data-ppc-locale') || d.lang || '') + '').slice(0, 2).toLowerCase();
      if (FEE_SEC[l]) return l;
    } catch (e) {}
    return 'en';
  }
  function feeSecLabel(lang) {
    lang = FEE_SEC[lang] ? lang : 'en';
    try {
      var pack = (typeof window !== 'undefined' && window.PETDESK_I18N && (window.PETDESK_I18N[lang] || window.PETDESK_I18N.en)) || null;
      if (pack && pack.gen_fee_secondary) return pack.gen_fee_secondary;
    } catch (e) {}
    return FEE_SEC[lang];
  }
  /* Long short-answer warning already added by computePassport (EN + ES today). */
  const FEE_SEC_WARN = {
    en: "At least one number for this airline comes from a secondary source: confirm with the airline before paying.",
    es: "Al menos una cifra de esta aerolínea proviene de una fuente secundaria: confírmela con la aerolínea antes de pagar."
  };
  function secondaryAdvicePhrases(lang) {
    var out = [], seen = Object.create(null);
    function add(s) { if (s && !seen[s]) { seen[s] = 1; out.push(s); } }
    add(FEE_SEC_WARN.en); add(FEE_SEC_WARN.es);
    Object.keys(FEE_SEC).forEach(function (l) { add(FEE_SEC[l]); });
    try {
      var packs = (typeof window !== 'undefined' && window.PETDESK_I18N) || {};
      Object.keys(packs).forEach(function (l) {
        if (packs[l] && packs[l].gen_fee_secondary) add(packs[l].gen_fee_secondary);
      });
    } catch (e) {}
    if (lang) add(feeSecLabel(lang));
    return out;
  }
  function alreadyHasSecondaryAdvice(text, lang, label) {
    if (!text) return false;
    if (label && text.indexOf(label) >= 0) return true;
    var phrases = secondaryAdvicePhrases(lang);
    for (var i = 0; i < phrases.length; i++) {
      if (phrases[i] && text.indexOf(phrases[i]) >= 0) return true;
    }
    return false;
  }

  const CARRIER_WORD = {
    en: 'carrier',
    es: 'transportín',
    fr: 'caisse de transport',
    de: 'Transportbox',
    it: 'trasportino',
    ja: 'キャリー',
    ko: '이동장'
  };
  const MODE_WORD = {
    cabin: { en: 'cabin', es: 'cabina', fr: 'cabine', de: 'Kabine', it: 'cabina', ja: '機内', ko: '기내' },
    hold: { en: 'hold', es: 'bodega', fr: 'soute', de: 'Frachtraum', it: 'stiva', ja: '貨物室', ko: '화물칸' }
  };
  const MODE_NAME_RE = 'Cabin|Hold|Cabina|Cabine|Kabine|Bodega|Soute|Frachtraum|Stiva|機内|貨物室|기내|화물칸';
  const HOLD_NAME_RE = /^(Hold|Bodega|Soute|Frachtraum|Stiva|貨物室|화물칸)$/i;
  const CARRIER_NAME_RE = 'carrier|transport[ií]n|transportadora|trasportino|caisse de transport|Transportbox|Transporttasche|キャリー|이동장';
  function lowerI18n(s, lang) {
    s = String(s || '').trim();
    if (!s) return s;
    if (lang === 'de' || lang === 'ja' || lang === 'ko') return s;
    return s.charAt(0).toLowerCase() + s.slice(1);
  }
  function carrierModeLabel(lang, mode) {
    lang = FEE_SEC[lang] ? lang : 'en';
    mode = mode === 'hold' ? 'hold' : 'cabin';
    var carrier = CARRIER_WORD[lang] || CARRIER_WORD.en;
    var modeWord = MODE_WORD[mode][lang] || MODE_WORD[mode].en;
    try {
      var pack = (typeof window !== 'undefined' && window.PETDESK_I18N && window.PETDESK_I18N[lang]) || null;
      if (pack) {
        if (mode === 'cabin' && pack.gen_air_cabin) modeWord = lowerI18n(pack.gen_air_cabin, lang);
        if (mode === 'hold' && pack.gen_air_hold) modeWord = lowerI18n(pack.gen_air_hold, lang);
      }
    } catch (e) {}
    return carrier + ' (' + modeWord + '):';
  }
  /* "Cabin: 46 x 28 x 24 cm (soft only)" → "carrier (cabin): 46 x 28 x 24 cm (soft only)". Render-time only. */
  function formatDimPart(part, lang) {
    part = String(part == null ? '' : part).trim();
    if (!part) return part;
    var m = part.match(new RegExp('^(?:(?:' + CARRIER_NAME_RE + ')\\s+)?(' + MODE_NAME_RE + ')(?:\\s*(\\([^)]+\\)))?\\s*:\\s*([\\s\\S]*)$', 'i'));
    if (!m) return part;
    var mode = HOLD_NAME_RE.test(m[1]) ? 'hold' : 'cabin';
    var rest = (m[3] || '').trim();
    if (m[2] && rest.indexOf(m[2]) < 0) rest = (rest ? rest + ' ' : '') + m[2];
    return carrierModeLabel(lang, mode) + (rest ? ' ' + rest : '');
  }
  function formatDimList(arr, lang) {
    lang = lang || passLang();
    if (!arr || !arr.length) return (CARRIER_WORD[lang] || 'carrier') + ' not published';
    return arr.map(function (d) {
      var part = String(d == null ? '' : d);
      var formatted = formatDimPart(part, lang);
      if (formatted === part) return 'carrier ' + part;
      return formatted;
    }).join(' / ');
  }
  /* Rewrite "carrier Cabin:" / "carrier Cabina:" etc. already baked into a sentence. Leaves fee "Cabin: domestic:" alone. */
  function formatCarrierPhrase(s, lang) {
    lang = lang || passLang();
    if (s == null) return '';
    var raw = String(s);
    var re = new RegExp('(?:' + CARRIER_NAME_RE + ')\\s+(' + MODE_NAME_RE + ')(?:\\s*(\\([^)]+\\)))?\\s*:', 'gi');
    return raw.replace(re, function (full, modeWord, qual) {
      var mode = HOLD_NAME_RE.test(modeWord) ? 'hold' : 'cabin';
      return carrierModeLabel(lang, mode);
    });
  }

  /* Render-time mapping: never show raw internal notes/statuses to the client. Does not edit source data. */
  function clientText(s, lang) {
    lang = lang || passLang();
    if (s == null) return '';
    var raw = String(s);
    if (/^(null|undefined)$/i.test(raw.trim())) return '';
    var hadSec = SEC_HINT.test(raw);
    var out = raw
      .replace(/\((?:[^()]*\([^()]*\))*[^()]*(?:needs[_-]?review|fetcher|did not render|no se renderiz|verification_level|verified_at)[^()]*\)/gi, '')
      .replace(/(?:[;·]|,\s*)?[^.·;]*\b(?:needs[_-]?review|fetcher|verification_level|verified_at|did not render for our fetcher)[^·.;]*/gi, '')
      .replace(INTERNAL_RE, '')
      .replace(/\(\s*\)/g, '')
      .replace(/\s{2,}/g, ' ')
      .replace(/[ \t]+([,;])/g, '$1').replace(/([^\s])·/g, '$1 ·')
      .replace(/[·,;:\s]+$/g, '')
      .trim();
    var label = feeSecLabel(lang);
    /* Don't append the short secondary-source label when the long warning
       ("At least one number…") — or its ES/FR/DE/IT/JA equivalent — is already in the text. */
    if (hadSec && !alreadyHasSecondaryAdvice(out, lang, label)) out = (out ? out.replace(/[.\s]+$/, '') + '. ' : '') + label;
    if (INTERNAL_RE.test(out)) {
      INTERNAL_RE.lastIndex = 0;
      out = out.replace(INTERNAL_RE, '').replace(/\s{2,}/g, ' ').trim();
    }
    return out;
  }
  /* Prefer a full sentence; otherwise a word boundary. Never cut mid-word. */
  function clipText(s, max) {
    s = clientText(s == null ? '' : String(s));
    max = max == null ? 190 : max;
    if (s.length <= max) return s;
    var cut = s.slice(0, max);
    var sent = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '), cut.lastIndexOf('。'));
    if (sent >= Math.min(60, Math.floor(max * 0.4))) return s.slice(0, sent + 1).trim();
    /* If the first sentence is only slightly over the cap, keep it whole. */
    var first = s.search(/[.!?](?:\s|$)|。/);
    if (first >= 0 && first + 1 <= max + 80) return s.slice(0, first + 1).trim();
    var sp = cut.lastIndexOf(' ');
    if (sp > 40) return cut.slice(0, sp).replace(/[.,;:·\-\s]+$/, '') + '…';
    return cut.replace(/[.,;:·\-\s]+$/, '') + '…';
  }
  const iso = d => d.toISOString().slice(0, 10);
  function minus(dateStr, n) { if (!dateStr) return null; const d = new Date(dateStr + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return iso(d); }
  function match(rule, leg, inp, F) {
    const a = rule.applies || {};
    if (a.always) return true;
    if (leg.from === leg.to) return !!(a.us_state && inp.state && leg.to === 'US');   // domestic trip: state rules only
    if (a.international) return leg.n === 1;                                          // generic prep once

    if (a.dest && !a.dest.includes(leg.to)) return false;
    if (a.origin && !a.origin.includes(leg.from)) return false;
    if (a.species && !a.species.includes(inp.pet)) return false;
    if (a.visited_high_risk && !(F.countries[leg.from] && F.countries[leg.from].cdc_risk === 'HIGH')) return false;
    if (a.from_nws && !(F.nws_affected || []).includes(leg.from)) return false;
    if (a.us_state && !(inp.state && leg.to === 'US')) return false;
    return !!(a.dest || a.us_state);
  }
  function computePassport(inp, DATA) {
    const F = DATA.frame, legs = [{ n: 1, from: inp.from, to: inp.to, date: inp.date || null }];
    if (inp.ret && inp.from !== inp.to) legs.push({ n: 2, from: inp.to, to: inp.from, date: inp.retDate || null });
    const timeline = [];
    legs.forEach(leg => F.rules.forEach(r => {
      if (!match(r, leg, inp, F)) return;
      if (leg.n === 2 && r.applies.always) return;               // generic steps once
      // US high-risk certificate must be done BEFORE the outbound leg leaves the US
      const anchorLeg = (r.id === 'us_hr_cert' && leg.n === 2) ? legs[0] : leg;
      const st = (F.us_states || []).find(s => s.code === inp.state);
      let text = r.text.replace('{state}', st ? st.name : 'your state');
      if (r.id === 'ph_titer') {
        const phTexts = {"en": "Philippines: The Philippines does not currently require a rabies titer test to enter. MC 60 (RNATT and Form 1), announced for 1 January 2027, was postponed by BAI on 26 November 2026 for further review; no new date has been announced. Check with BAI before applying for the SPSIC. A transit country or your return destination, such as the USA, may still require a separate titer test.", "fr": "Philippines : Les Philippines n’exigent actuellement aucun titrage des anticorps antirabiques pour entrer sur leur territoire. La MC 60 (RNATT et Form 1), annoncée pour le 1er janvier 2027, a été reportée par le BAI le 26 novembre 2026 pour un examen complémentaire ; aucune nouvelle date n’a été annoncée. Vérifiez auprès du BAI avant de demander le SPSIC. Un pays de transit ou votre destination de retour, comme les États-Unis, peut exiger un titrage distinct.", "es": "Filipinas: Filipinas no exige actualmente una prueba de titulación de anticuerpos antirrábicos para entrar. La MC 60 (RNATT y Form 1), anunciada para el 1 de enero de 2027, fue aplazada por la BAI el 26 de noviembre de 2026 para seguir revisándola; no se ha anunciado una nueva fecha. Consulte con la BAI antes de solicitar el SPSIC. Un país de tránsito o su destino de regreso, como EE. UU., puede exigir una prueba de titulación independiente.", "de": "Philippinen: Die Philippinen verlangen derzeit für die Einreise keinen Tollwut-Antikörpertest. Die für den 1. Januar 2027 angekündigte MC 60 (RNATT und Form 1) wurde von der BAI am 26. November 2026 zur weiteren Prüfung verschoben; ein neuer Termin wurde nicht bekannt gegeben. Erkundigen Sie sich bei der BAI, bevor Sie die SPSIC beantragen. Ein Transitland oder das Zielland Ihrer Rückreise, etwa die USA, kann weiterhin einen separaten Antikörpertest verlangen.", "it": "Filippine: Le Filippine attualmente non richiedono un test del titolo anticorpale antirabbico per entrare. La MC 60 (RNATT e Form 1), annunciata per il 1° gennaio 2027, è stata rinviata dal BAI il 26 novembre 2026 per un ulteriore esame; non è stata annunciata una nuova data. Verifica con il BAI prima di richiedere l’SPSIC. Un paese di transito o la destinazione del ritorno, come gli Stati Uniti, può comunque richiedere un test separato.", "ja": "フィリピン：フィリピンへの入国に、現在、狂犬病抗体価検査は必要ありません。 2027年1月1日に開始予定と発表された MC 60（RNATT と Form 1）は、2026年11月26日に BAI がさらなる検討のため延期しました。新たな開始日は発表されていません。SPSIC を申請する前に BAI に確認してください。 乗り継ぎ国や米国などの帰国先では、別途抗体価検査が必要になる場合があります。", "ko": "필리핀: 필리핀은 현재 입국 시 광견병 항체가 검사를 요구하지 않습니다. 2027년 1월 1일 시행으로 발표된 MC 60(RNATT 및 Form 1)은 2026년 11월 26일 BAI가 추가 검토를 위해 연기했습니다. 새로운 시행일은 발표되지 않았습니다. SPSIC를 신청하기 전에 BAI에 확인하세요. 경유 국가나 미국 등 돌아가는 목적지에서는 별도의 항체가 검사가 필요할 수 있습니다."};
        text = phTexts[passLang()] || phTexts.en;
      }
      if (r.id === 'us_state' && st) text += ppcPassES()
        ? ` → ${st.name}: CVI (certificado de inspección veterinaria) ${st.cvi}; rabia ${st.rabies}.${st.verified ? '' : ' (página estatal no verificada: llame al veterinario estatal)'}`
        : ` → ${st.name}: CVI ${st.cvi}; rabies ${st.rabies}.${st.verified ? '' : ' (state page not verified: call the state vet)'}`;
      timeline.push({ leg: anchorLeg.n, legLabel: `${anchorLeg.from} → ${anchorLeg.to}` + (anchorLeg !== leg ? (ppcPassES()?' (necesario para el regreso)':' (needed for the return)') : ''),
        when: r.when, date: minus(anchorLeg.date, OFF[r.when]), text, source: r.source, id: r.id });
    }));
    timeline.sort((a, b) => a.leg - b.leg || OFF[b.when] - OFF[a.when]);
    // traps
    const inRoute = c => legs.some(l => l.from === c || l.to === c), toUS = legs.some(l => l.to === 'US' && l.from !== 'US');
    const T = F.traps, traps = [], add = id => { const t = T.find(x => x.id === id); if (t && !traps.includes(t)) traps.push(t); };
    if (legs.some(l => l.to === 'GB')) add('gb_no_cabin');
    if (inRoute('MX') && inp.pet === 'dog' && toUS) add('mx_return_nws');
    if (inRoute('CA') && toUS && inp.pet === 'dog') add('ca_return_cdc');
    if (inRoute('DO') && inp.pet === 'dog' && inp.from === 'US') add('do_high_risk'); /* 16/12/2026: US-issued certificate before LEAVING the US -> departure from the US only */
    if (['turkish', 'qatar'].includes(inp.airline) && inRoute('US') && inp.pet === 'dog') add('hr_transit');
    if (toUS && inp.pet === 'dog') add('us_age');
    if (inp.state === 'HI') add('hi_quarantine');
    // airline check
    let airline = null;
    if (inp.airline) {
      const a = DATA.airlines.find(x => x.id === inp.airline);
      if (a) {
        const cabinOK = inp.pet === 'dog' ? a.cabin_dogs : a.cabin_cats, warn = [];
        if (!cabinOK) warn.push(`${a.name} does not take ${inp.pet}s in the cabin. ${a.cargo_fee_note || ''}`);
        const names = legs.flatMap(l => [F.countries[l.to] && F.countries[l.to].name, F.countries[l.from] && F.countries[l.from].name]).filter(Boolean);
        const br = (a.banned_routes || '').split(a.name.replace(/ \(.*\)/, '')).join('');
        names.forEach(nm => { const short = nm.replace(/ \(.*\)/, ''); if (short !== 'United States' && br.toLowerCase().includes(short.toLowerCase())) warn.push(`Route restriction on ${a.name}: "${a.banned_routes}"`); });
        if (/needs_review|secondary|recheck/.test(a.verification_level)) warn.push(FEE_SEC_WARN[passLang()] || FEE_SEC_WARN.en);
        airline = Object.assign({ cabinOK, warn: [...new Set(warn)] }, a);
        if (cabinOK) timeline.push({ leg: 1, legLabel: `${legs[0].from} → ${legs[0].to}`, when: 'D-30', date: minus(legs[0].date, 30), id: 'airline_specific',
          text: (a.id === 'jetblue' ? (function(l){var all={"en": ["cabin fee", "$150 USD each way", "weight", "No published weight limit: only the carrier size counts"], "fr": ["frais en cabine", "150 USD par trajet", "poids", "Aucune limite de poids publiée : seule la taille du sac compte"], "es": ["tarifa en cabina", "150 USD por trayecto", "peso", "No hay límite de peso publicado: solo cuenta el tamaño de la transportadora"], "de": ["Kabinengebühr", "150 USD pro Strecke", "Gewicht", "Keine Gewichtsgrenze veröffentlicht: Nur die Größe der Transporttasche zählt"], "it": ["tariffa in cabina", "150 USD per tratta", "peso", "Nessun limite di peso pubblicato: conta solo la dimensione del trasportino"], "ja": ["客室料金", "片道150 USD", "重量", "重量制限は公開されていません：キャリーのサイズのみが基準です"], "ko": ["기내 요금", "편도 150 USD", "무게", "공개된 무게 제한 없음: 이동장 크기만 기준입니다"]};var x=all[l]||all.en;return a.name + ': ' + x[0] + ' ' + x[1] + ' · ' + x[2] + ' ' + x[3] + ' · ' + formatDimList(a.underseat_soft_dims_in_cm, passLang());})(String(passLang()||'en').slice(0,2)) : `${a.name}: cabin fee ${a.cabin_fee_usd_or_local || 'n/a'} · weight ${a.max_weight_cabin_lb_kg} · ${formatDimList(a.underseat_soft_dims_in_cm, passLang())}`), source: a.official_policy_url });
        timeline.sort((x, y) => x.leg - y.leg || OFF[y.when] - OFF[x.when]);
      }
    }
    const q = new URLSearchParams({ from: inp.from, to: inp.to, pet: inp.pet }); if (inp.state) q.set('state', inp.state); if (inp.airline) q.set('airline', inp.airline); if (inp.ret) q.set('return', '1'); if (inp.date) q.set('date', inp.date); if (inp.retDate) q.set('retdate', inp.retDate);
    const url = `https://petpolicycheck.com/passport/?${q.toString()}`;
    // Marc 2026-11-06: post-arrival tip slot (#2 Track 3 vets + Track 4 groomers feed it)
    const paES = (typeof ppcPassES === 'function') && ppcPassES();
    const postArrival = { title: paES ? 'Estética y revisión veterinaria después de la llegada' : 'Post-Arrival Grooming & Vet Check', city_hint: (((F.countries[inp.to] || {}).hubs || [])[0] || [])[1] || null, /* 16/12/2026: empty hubs list (IN, IT, PH, ES, TH, HI) crashed the Desk result */
      text: (paES ? 'Dentro de las 24 a 72 h posteriores al aterrizaje: una revisión veterinaria rápida (estrés, hidratación, orejas y patas después de la transportadora) y, si hace falta, un baño puntual después del vuelo con un PPC Verified Groomer (sin membresía; acepta su certificado internacional de vacunación antirrábica). ' : 'Within 24-72 h of landing: a quick vet check (stress, hydration, ears/paws after the carrier) and, if needed, a one-off post-flight bath at a PPC Verified Groomer (no membership, accepts your international rabies certificate). ') +
        (inRoute('MX') && inp.pet === 'dog' ? (paES ? 'México: pida al veterinario que revise si hay heridas por gusano barrenador; necesitará un certificado oficial de NWS emitido dentro de los 5 días previos a su vuelo de regreso.' : 'Mexico: ask the vet to check for screwworm wounds; you will need an official NWS certificate within 5 days of flying back.') : ''),
      slots: ['verified_vet', 'verified_groomer'] };
    const lang = passLang();
    timeline.forEach(function (t) { t.text = formatCarrierPhrase(clientText(t.text, lang), lang); });
    if (airline && airline.warn) airline.warn = airline.warn.map(function (w) { return clientText(w, lang); });
    if (airline && airline.cabin_fee_usd_or_local) airline.cabin_fee_usd_or_local = clientText(airline.cabin_fee_usd_or_local, lang);
    return { legs, timeline, traps, airline, url, postArrival, qrUrl: url + '&utm_source=passport_qr&utm_medium=print' };
  }
  g.PPCPassport = { computePassport, buckets: Object.keys(OFF), clientText, clipText, passLang, formatDimPart, formatDimList, formatCarrierPhrase, carrierModeLabel };
  if (typeof module !== 'undefined') module.exports = g.PPCPassport;
})(typeof window !== 'undefined' ? window : globalThis);
