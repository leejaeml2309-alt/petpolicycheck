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
        const nowPH = new Date();
        const dayPH = leg.date || nowPH.getFullYear() + '-' + String(nowPH.getMonth() + 1).padStart(2, '0') + '-' + String(nowPH.getDate()).padStart(2, '0');
        const phTexts = {"en": ["Philippines: No titer to enter through 31 December 2026. From 1 January 2027, SPSIC applications require an RNATT (FAVN or RFFIT) ≥ 0.5 IU/ml, whatever the country of origin: microchip before the titer, blood drawn at least 30 days after the initial rabies vaccination, pet at least 18 weeks old at application. Exception: an SPSIC approved on or before 31 December 2026 remains usable within its 60-day validity without a titer. Our precaution (not an official rule): if you applied for an SPSIC before 1 January 2027 and it had not yet been approved on 31 December 2026, plan for a titer as a precaution. A microchip is required. Our advice: use an ISO microchip; BAI does not specify the type.", "Philippines: Titer required for SPSIC applications from 1 January 2027: RNATT (FAVN or RFFIT) ≥ 0.5 IU/ml, whatever the country of origin. Microchip before the titer; blood drawn at least 30 days after the initial rabies vaccination; pet at least 18 weeks old at application. Exception: an SPSIC approved on or before 31 December 2026 remains usable within its 60-day validity without a titer. Our precaution (not an official rule): if you applied for an SPSIC before 1 January 2027 and it had not yet been approved on 31 December 2026, plan for a titer as a precaution. A microchip is required. Our advice: use an ISO microchip; BAI does not specify the type."], "fr": ["Philippines : Aucun titrage exigé pour entrer jusqu’au 31 décembre 2026. À partir du 1er janvier 2027, les demandes de SPSIC exigent un RNATT (FAVN ou RFFIT) ≥ 0,5 UI/ml, quel que soit le pays d’origine : puce avant le titrage, prise de sang au moins 30 jours après la première vaccination antirabique, animal âgé d’au moins 18 semaines à la demande. Exception : un SPSIC approuvé au plus tard le 31 décembre 2026 reste utilisable pendant sa validité de 60 jours sans titrage. Notre précaution (ce n’est pas une règle officielle) : si vous avez demandé un SPSIC avant le 1er janvier 2027 et qu’il n’était pas encore approuvé le 31 décembre 2026, prévoyez un titrage par précaution. Une puce est obligatoire. Notre conseil : utilisez une puce ISO ; BAI ne précise pas le type.", "Philippines : Titrage exigé pour les demandes de SPSIC à partir du 1er janvier 2027 : RNATT (FAVN ou RFFIT) ≥ 0,5 UI/ml, quel que soit le pays d’origine. Puce avant le titrage ; prise de sang au moins 30 jours après la première vaccination antirabique ; animal âgé d’au moins 18 semaines à la demande. Exception : un SPSIC approuvé au plus tard le 31 décembre 2026 reste utilisable pendant sa validité de 60 jours sans titrage. Notre précaution (ce n’est pas une règle officielle) : si vous avez demandé un SPSIC avant le 1er janvier 2027 et qu’il n’était pas encore approuvé le 31 décembre 2026, prévoyez un titrage par précaution. Une puce est obligatoire. Notre conseil : utilisez une puce ISO ; BAI ne précise pas le type."], "de": ["Philippinen: Bis einschließlich 31. Dezember 2026 kein Titertest für die Einreise erforderlich. Ab 1. Januar 2027 erfordern SPSIC-Anträge einen RNATT (FAVN oder RFFIT) ≥ 0,5 IE/ml, unabhängig vom Herkunftsland: Mikrochip vor dem Titertest, Blutentnahme mindestens 30 Tage nach der ersten Tollwutimpfung, Tier bei Antragstellung mindestens 18 Wochen alt. Ausnahme: Ein bis spätestens 31. Dezember 2026 genehmigtes SPSIC bleibt innerhalb seiner 60-tägigen Gültigkeit ohne Titertest nutzbar. Unsere Vorsichtsmaßnahme (keine offizielle Regel): Wenn Sie vor dem 1. Januar 2027 ein SPSIC beantragt haben und es am 31. Dezember 2026 noch nicht genehmigt war, planen Sie vorsichtshalber einen Titertest ein. Ein Mikrochip ist erforderlich. Unsere Empfehlung: Verwenden Sie einen ISO-Mikrochip; die BAI schreibt keinen Typ vor.", "Philippinen: Titertest erforderlich für SPSIC-Anträge ab 1. Januar 2027: RNATT (FAVN oder RFFIT) ≥ 0,5 IE/ml, unabhängig vom Herkunftsland. Mikrochip vor dem Titertest; Blutentnahme mindestens 30 Tage nach der ersten Tollwutimpfung; Tier bei Antragstellung mindestens 18 Wochen alt. Ausnahme: Ein bis spätestens 31. Dezember 2026 genehmigtes SPSIC bleibt innerhalb seiner 60-tägigen Gültigkeit ohne Titertest nutzbar. Unsere Vorsichtsmaßnahme (keine offizielle Regel): Wenn Sie vor dem 1. Januar 2027 ein SPSIC beantragt haben und es am 31. Dezember 2026 noch nicht genehmigt war, planen Sie vorsichtshalber einen Titertest ein. Ein Mikrochip ist erforderlich. Unsere Empfehlung: Verwenden Sie einen ISO-Mikrochip; die BAI schreibt keinen Typ vor."], "es": ["Filipinas: No se exige titulación para entrar hasta el 31 de diciembre de 2026 inclusive. Desde el 1 de enero de 2027, las solicitudes de SPSIC requieren un RNATT (FAVN o RFFIT) ≥ 0,5 UI/ml, cualquiera que sea el país de origen: microchip antes de la titulación, extracción de sangre al menos 30 días después de la primera vacuna antirrábica y animal de al menos 18 semanas al solicitar. Excepción: un SPSIC aprobado el 31 de diciembre de 2026 o antes sigue siendo válido durante sus 60 días de vigencia sin titulación. Nuestra precaución (no es una norma oficial): si solicitó un SPSIC antes del 1 de enero de 2027 y aún no estaba aprobado el 31 de diciembre de 2026, prevea una titulación por precaución. El microchip es obligatorio. Nuestro consejo: use un microchip ISO; la BAI no especifica el tipo.", "Filipinas: Titulación obligatoria para solicitudes de SPSIC desde el 1 de enero de 2027: RNATT (FAVN o RFFIT) ≥ 0,5 UI/ml, cualquiera que sea el país de origen. Microchip antes de la titulación; extracción de sangre al menos 30 días después de la primera vacuna antirrábica; animal de al menos 18 semanas al solicitar. Excepción: un SPSIC aprobado el 31 de diciembre de 2026 o antes sigue siendo válido durante sus 60 días de vigencia sin titulación. Nuestra precaución (no es una norma oficial): si solicitó un SPSIC antes del 1 de enero de 2027 y aún no estaba aprobado el 31 de diciembre de 2026, prevea una titulación por precaución. El microchip es obligatorio. Nuestro consejo: use un microchip ISO; la BAI no especifica el tipo."], "it": ["Filippine: Nessuna titolazione richiesta per entrare fino al 31 dicembre 2026 incluso. Dal 1° gennaio 2027, le domande SPSIC richiedono un RNATT (FAVN o RFFIT) ≥ 0,5 UI/ml, qualunque sia il paese di origine: microchip prima della titolazione, prelievo almeno 30 giorni dopo la prima vaccinazione antirabbica, animale di almeno 18 settimane al momento della domanda. Eccezione: un SPSIC approvato entro il 31 dicembre 2026 resta utilizzabile per i suoi 60 giorni di validità senza titolazione. Nostra precauzione (non è una regola ufficiale): se hai richiesto un SPSIC prima del 1° gennaio 2027 e non era ancora stato approvato il 31 dicembre 2026, prevedi una titolazione per precauzione. Il microchip è obbligatorio. Nostro consiglio: usa un microchip ISO; il BAI non specifica il tipo.", "Filippine: Titolazione obbligatoria per le domande SPSIC dal 1° gennaio 2027: RNATT (FAVN o RFFIT) ≥ 0,5 UI/ml, qualunque sia il paese di origine. Microchip prima della titolazione; prelievo almeno 30 giorni dopo la prima vaccinazione antirabbica; animale di almeno 18 settimane al momento della domanda. Eccezione: un SPSIC approvato entro il 31 dicembre 2026 resta utilizzabile per i suoi 60 giorni di validità senza titolazione. Nostra precauzione (non è una regola ufficiale): se hai richiesto un SPSIC prima del 1° gennaio 2027 e non era ancora stato approvato il 31 dicembre 2026, prevedi una titolazione per precauzione. Il microchip è obbligatorio. Nostro consiglio: usa un microchip ISO; il BAI non specifica il tipo."], "ja": ["フィリピン：2026年12月31日まで、入国時の抗体価検査は不要です。 2027年1月1日以降の SPSIC 申請では、出発国にかかわらず RNATT（FAVNまたはRFFIT）0.5 IU/ml 以上が必要です。検査前にマイクロチップを装着し、初回狂犬病予防接種から少なくとも30日後に採血し、申請時に生後18週以上である必要があります。 例外：2026年12月31日までに承認された SPSIC は、60日間の有効期限内であれば抗体価検査なしで使用できます。 当サイトからの注意（公式の規則ではありません）：2027年1月1日より前に SPSIC を申請し、2026年12月31日時点でまだ承認されていなかった場合は、念のため抗体価検査を予定してください。マイクロチップは必須です。当サイトの推奨：ISO マイクロチップをご使用ください。BAI は種類を指定していません。", "フィリピン：2027年1月1日以降の SPSIC 申請では抗体価検査が必要です。出発国にかかわらず RNATT（FAVNまたはRFFIT）0.5 IU/ml 以上。検査前にマイクロチップを装着し、初回狂犬病予防接種から少なくとも30日後に採血し、申請時に生後18週以上である必要があります。 例外：2026年12月31日までに承認された SPSIC は、60日間の有効期限内であれば抗体価検査なしで使用できます。 当サイトからの注意（公式の規則ではありません）：2027年1月1日より前に SPSIC を申請し、2026年12月31日時点でまだ承認されていなかった場合は、念のため抗体価検査を予定してください。マイクロチップは必須です。当サイトの推奨：ISO マイクロチップをご使用ください。BAI は種類を指定していません。"], "ko": ["필리핀: 2026년 12월 31일까지 입국 시 항체가 검사가 필요하지 않습니다. 2027년 1월 1일부터 SPSIC 신청 시 출발 국가와 관계없이 RNATT (FAVN 또는 RFFIT) 0.5 IU/ml 이상이 필요합니다. 검사 전에 마이크로칩을 삽입하고, 1차 광견병 예방접종 후 최소 30일이 지나 채혈해야 하며, 신청 시 생후 18주 이상이어야 합니다. 예외: 2026년 12월 31일까지 승인된 SPSIC는 60일 유효기간 내에 항체가 검사 없이 사용할 수 있습니다. 당사의 권고 사항(공식 규정이 아님): 2027년 1월 1일 이전에 SPSIC를 신청했고 2026년 12월 31일에 아직 승인되지 않았다면, 예방 차원에서 항체가 검사를 계획하세요. 마이크로칩은 필수입니다. 당사의 권장 사항: ISO 마이크로칩을 사용하세요. BAI는 종류를 지정하지 않습니다.", "필리핀: 2027년 1월 1일부터 SPSIC 신청 시 항체가 검사가 필요합니다. 출발 국가와 관계없이 RNATT (FAVN 또는 RFFIT) 0.5 IU/ml 이상이어야 합니다. 검사 전에 마이크로칩을 삽입하고, 1차 광견병 예방접종 후 최소 30일이 지나 채혈해야 하며, 신청 시 생후 18주 이상이어야 합니다. 예외: 2026년 12월 31일까지 승인된 SPSIC는 60일 유효기간 내에 항체가 검사 없이 사용할 수 있습니다. 당사의 권고 사항(공식 규정이 아님): 2027년 1월 1일 이전에 SPSIC를 신청했고 2026년 12월 31일에 아직 승인되지 않았다면, 예방 차원에서 항체가 검사를 계획하세요. 마이크로칩은 필수입니다. 당사의 권장 사항: ISO 마이크로칩을 사용하세요. BAI는 종류를 지정하지 않습니다."]};
        text = (phTexts[passLang()] || phTexts.en)[dayPH >= '2027-01-01' ? 1 : 0];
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
          text: `${a.name}: cabin fee ${a.cabin_fee_usd_or_local || 'n/a'} · weight ${a.max_weight_cabin_lb_kg} · ${formatDimList(a.underseat_soft_dims_in_cm, passLang())}`, source: a.official_policy_url });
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
