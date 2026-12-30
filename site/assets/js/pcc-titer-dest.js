/* pcc-titer-dest 20261215t3 · /titer-calculator/ (6 langues) : destinations chargées depuis /assets/data/titer-destinations.json.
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
  var DATA_URL = '/assets/data/titer-destinations.json?v=20261230rules151';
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

  /* pcc-titer 20261215t3 : décisions du PCC Manager du 15/12/2026.
     1-2) FR, DE, IT, ES, EU (historique) et GB : délai après prélèvement conditionnel. Seulement si le titrage est exigé
          pour l'origine choisie : entrée = la plus tardive de (prélèvement + 3 mois calendaires) et (prélèvement + 90 jours).
          Sinon 0. Les 21 jours restent seulement comme étape distincte : délai après la primovaccination antirabique.
     3) AU et HI : calcul depuis la date de prélèvement conservé + note visible (sans nombre de jours fixe).
     4-5) valeurs sourcées traduites (TR), préfixe « Non exigé » du Mexique localisé. */
  var COND = ['FR', 'DE', 'IT', 'ES', 'EU', 'GB', 'PT', 'NL', 'IE', 'GR', 'AT', 'BE'];
  var TWO_STEPS = ['EU', 'GB'];
  var LAB_RECEIPT = ['AU', 'HI'];
  /* Origines sans titrage, d'après les données du PCC Manager (titer_required) :
     UE : « not required from the US, Canada, Mexico, Great Britain » ; GB : « USA, Canada, Mexico listed » et
     « only from non-EU countries not listed » (donc pas de titrage depuis un pays de l'UE). */
  var NO_TITER_ORIGIN = { EU: ['US', 'CA', 'MX', 'GB', 'EUIN'], GB: ['US', 'CA', 'MX', 'EUIN'] };
  var ORIGIN_CHOICES = { EU: ['US', 'CA', 'MX', 'GB', 'EUIN', 'KR', 'OTHER'], GB: ['US', 'CA', 'MX', 'EUIN', 'KR', 'OTHER'] };
  var ON = {
    US: { en: 'United States', fr: 'États-Unis', es: 'Estados Unidos', de: 'Vereinigte Staaten', it: 'Stati Uniti', ja: 'アメリカ合衆国' },
    CA: { en: 'Canada', fr: 'Canada', es: 'Canadá', de: 'Kanada', it: 'Canada', ja: 'カナダ' },
    MX: { en: 'Mexico', fr: 'Mexique', es: 'México', de: 'Mexiko', it: 'Messico', ja: 'メキシコ' },
    GB: { en: 'Great Britain', fr: 'Grande-Bretagne', es: 'Gran Bretaña', de: 'Großbritannien', it: 'Gran Bretagna', ja: '英国（グレートブリテン）' },
    EUIN: { en: 'An EU country', fr: 'Un pays de l’UE', es: 'Un país de la UE', de: 'Ein EU-Land', it: 'Un Paese dell’UE', ja: 'EU加盟国' },
    KR: { en: 'South Korea', fr: 'Corée du Sud', es: 'Corea del Sur', de: 'Südkorea', it: 'Corea del Sud', ja: '韓国' },
    OTHER: { en: 'Another country', fr: 'Un autre pays', es: 'Otro país', de: 'Ein anderes Land', it: 'Un altro Paese', ja: 'その他の国' }
  };
  var X = {
    en: {
      origin_required_eu: "Titer required for this country of departure: the blood sample must be taken not less than 90 days before the date of issue of the animal health certificate.",
      origin_required_gb: "Titer required for this country of departure: wait 3 calendar months from the date the blood sample was taken before you travel.",
      origin_required_es: "Titer required for this country of departure: the EU text counts 90 days up to the date of issue of the animal health certificate. MAPA counts 90 days from the blood sample to entry. Safety margin we suggest, not an official rule: plan so that the animal health certificate is not issued before the later of the blood-sample date plus 90 days and the blood-sample date plus 3 calendar months.",
      step_sample_wait_eu: "Earliest date of issue of the animal health certificate (90 days after the blood sample)",
      step_sample_wait_gb: "End of the 3-calendar-month wait after the blood sample",
      kr_24m_over: "The arrival date is more than 24 months after the blood sample. APQA checks that the titer result was obtained within 24 months of the blood collection date.",
      origin: 'Country of departure', origin_help: 'The country your pet travels from. Whether the titer is required depends on it.',
      origin_none: 'Choose the country of departure',
      origin_unknown: 'Country of departure not chosen: the countdown prudently applies the waiting period for an origin where the titer is required.',
      origin_required: 'Titer required for this country of departure: earliest entry is the later of 3 calendar months and 90 days after the blood sample.',
      origin_not: 'No titer required for this country of departure: no waiting period after the blood sample. Wait at least 21 days after the primary rabies vaccination.',
      step_vax21: 'End of the 21-day wait after the primary rabies vaccination',
      step_sample_wait: 'End of the waiting period after the blood sample (3 months, at least 90 days)',
      lab_note: 'The waiting period officially starts when the laboratory receives the sample: plan a few extra days.' },
    fr: {
      origin_required_eu: "Titrage exigé pour ce pays de départ : le prélèvement doit être effectué au moins 90 jours avant la date de délivrance du certificat sanitaire.",
      origin_required_gb: "Titrage exigé pour ce pays de départ : attendre 3 mois calendaires à compter de la date du prélèvement avant de voyager.",
      origin_required_es: "Titrage exigé pour ce pays de départ : le texte de l’UE compte 90 jours jusqu’à la date de délivrance du certificat sanitaire. Le MAPA compte 90 jours depuis le prélèvement jusqu’à l’entrée. Marge de prudence que nous suggérons, et non une règle officielle : prévoyez que le certificat sanitaire ne soit pas délivré avant la plus tardive des deux dates, prélèvement + 90 jours et prélèvement + 3 mois calendaires.",
      step_sample_wait_eu: "Date de délivrance au plus tôt du certificat sanitaire (90 jours après le prélèvement)",
      step_sample_wait_gb: "Fin du délai de 3 mois calendaires après le prélèvement",
      kr_24m_over: "La date d’arrivée est plus de 24 mois après le prélèvement. L’APQA vérifie que le résultat du titrage a été obtenu dans les 24 mois suivant la date de prélèvement.",
      origin: 'Pays de départ', origin_help: 'Le pays d’où part votre animal. L’exigence du titrage en dépend.',
      origin_none: 'Choisissez le pays de départ',
      origin_unknown: 'Pays de départ non choisi : par prudence, le compte à rebours applique le délai d’une origine où le titrage est exigé.',
      origin_required: 'Titrage exigé pour ce pays de départ : entrée au plus tôt à la plus tardive des deux dates, 3 mois calendaires ou 90 jours après la prise de sang.',
      origin_not: 'Pas de titrage exigé pour ce pays de départ : aucun délai après la prise de sang. Attendez au moins 21 jours après la primovaccination antirabique.',
      step_vax21: 'Fin du délai de 21 jours après la primovaccination antirabique',
      step_sample_wait: 'Fin du délai après la prise de sang (3 mois, au moins 90 jours)',
      lab_note: 'Le délai d’attente commence officiellement à la réception de l’échantillon par le laboratoire : prévoyez quelques jours supplémentaires.' },
    es: {
      origin_required_eu: "Prueba de anticuerpos exigida para este país de salida: la muestra debe tomarse al menos 90 días antes de la fecha de expedición del certificado zoosanitario.",
      origin_required_gb: "Prueba de anticuerpos exigida para este país de salida: espere 3 meses naturales desde la fecha de la extracción de sangre antes de viajar.",
      origin_required_es: "Prueba de anticuerpos exigida para este país de salida: el texto de la UE cuenta 90 días hasta la fecha de expedición del certificado zoosanitario. El MAPA cuenta 90 días desde la extracción hasta la entrada. Margen de prudencia que sugerimos, no una norma oficial: planifique de modo que el certificado zoosanitario no se expida antes de la más tardía de estas dos fechas, muestra + 90 días y muestra + 3 meses naturales.",
      step_sample_wait_eu: "Fecha más temprana de expedición del certificado zoosanitario (90 días después de la extracción)",
      step_sample_wait_gb: "Fin de la espera de 3 meses naturales tras la extracción de sangre",
      kr_24m_over: "La fecha de llegada es más de 24 meses después de la extracción. APQA comprueba que el resultado se obtuvo dentro de los 24 meses siguientes a la fecha de extracción.",
      origin: 'País de salida', origin_help: 'El país desde el que viaja su mascota. De él depende si se exige la prueba de anticuerpos.',
      origin_none: 'Elija el país de salida',
      origin_unknown: 'País de salida no elegido: por prudencia, la cuenta atrás aplica el plazo de un origen donde se exige la prueba de anticuerpos.',
      origin_required: 'Prueba de anticuerpos exigida para este país de salida: la entrada más temprana es la más tardía de estas dos fechas, 3 meses naturales o 90 días después de la extracción de sangre.',
      origin_not: 'No se exige prueba de anticuerpos para este país de salida: sin espera tras la extracción de sangre. Espere al menos 21 días después de la primovacunación antirrábica.',
      step_vax21: 'Fin de la espera de 21 días tras la primovacunación antirrábica',
      step_sample_wait: 'Fin de la espera tras la extracción de sangre (3 meses, al menos 90 días)',
      lab_note: 'El periodo de espera comienza oficialmente cuando el laboratorio recibe la muestra: prevea unos días adicionales.' },
    de: {
      origin_required_eu: "Antikörpertest für dieses Abreiseland erforderlich: die Probe muss mindestens 90 Tage vor dem Ausstellungsdatum der Tiergesundheitsbescheinigung entnommen werden.",
      origin_required_gb: "Antikörpertest für dieses Abreiseland erforderlich: warten Sie vor der Reise 3 Kalendermonate ab dem Datum der Blutentnahme.",
      origin_required_es: "Antikörpertest für dieses Abreiseland erforderlich: der EU-Text zählt 90 Tage bis zum Ausstellungsdatum der Tiergesundheitsbescheinigung. Das MAPA zählt 90 Tage von der Blutentnahme bis zur Einreise. Sicherheitsmarge, die wir vorschlagen, keine amtliche Regel: Planen Sie so, dass die Tiergesundheitsbescheinigung nicht vor dem späteren der beiden Daten ausgestellt wird, Blutprobe + 90 Tage und Blutprobe + 3 Kalendermonate.",
      step_sample_wait_eu: "Frühestes Ausstellungsdatum der Tiergesundheitsbescheinigung (90 Tage nach der Blutentnahme)",
      step_sample_wait_gb: "Ende der Wartezeit von 3 Kalendermonaten nach der Blutentnahme",
      kr_24m_over: "Das Ankunftsdatum liegt mehr als 24 Monate nach der Blutentnahme. Die APQA prüft, ob das Ergebnis innerhalb von 24 Monaten ab dem Datum der Blutentnahme vorliegt.",
      origin: 'Abreiseland', origin_help: 'Das Land, aus dem Ihr Tier reist. Davon hängt ab, ob der Antikörpertest erforderlich ist.',
      origin_none: 'Bitte wählen Sie das Abreiseland',
      origin_unknown: 'Abreiseland nicht gewählt: Der Countdown wendet vorsorglich die Wartezeit für eine Herkunft an, bei der der Antikörpertest erforderlich ist.',
      origin_required: 'Antikörpertest für dieses Abreiseland erforderlich: früheste Einreise ist das spätere der beiden Daten, 3 Kalendermonate oder 90 Tage nach der Blutentnahme.',
      origin_not: 'Kein Antikörpertest für dieses Abreiseland erforderlich: keine Wartezeit nach der Blutentnahme. Warten Sie mindestens 21 Tage nach der Tollwut-Grundimmunisierung.',
      step_vax21: 'Ende der 21-tägigen Wartezeit nach der Tollwut-Grundimmunisierung',
      step_sample_wait: 'Ende der Wartezeit nach der Blutentnahme (3 Monate, mindestens 90 Tage)',
      lab_note: 'Die Wartezeit beginnt offiziell, wenn das Labor die Probe erhält: Planen Sie bitte einige zusätzliche Tage ein.' },
    it: {
      origin_required_eu: "Test anticorpale richiesto per questo Paese di partenza: il prelievo deve essere effettuato almeno 90 giorni prima della data di rilascio del certificato sanitario.",
      origin_required_gb: "Test anticorpale richiesto per questo Paese di partenza: attendere 3 mesi di calendario dalla data del prelievo prima di viaggiare.",
      origin_required_es: "Test anticorpale richiesto per questo Paese di partenza: il testo UE conta 90 giorni fino alla data di rilascio del certificato sanitario. Il MAPA conta 90 giorni dal prelievo all’ingresso. Margine di prudenza che suggeriamo, non una regola ufficiale: programmi in modo che il certificato sanitario non sia rilasciato prima della più tardiva tra prelievo + 90 giorni e prelievo + 3 mesi di calendario.",
      step_sample_wait_eu: "Data di rilascio più precoce del certificato sanitario (90 giorni dopo il prelievo)",
      step_sample_wait_gb: "Fine dell’attesa di 3 mesi di calendario dopo il prelievo di sangue",
      kr_24m_over: "La data di arrivo è più di 24 mesi dopo il prelievo. L’APQA verifica che il risultato sia stato ottenuto entro 24 mesi dalla data del prelievo.",
      origin: 'Paese di partenza', origin_help: 'Il Paese da cui parte il suo animale. Da esso dipende se il test anticorpale è richiesto.',
      origin_none: 'Scelga il Paese di partenza',
      origin_unknown: 'Paese di partenza non scelto: per prudenza, il conto alla rovescia applica il periodo di attesa di un’origine in cui il test anticorpale è richiesto.',
      origin_required: 'Test anticorpale richiesto per questo Paese di partenza: l’ingresso più presto è la più tardiva tra queste due date, 3 mesi di calendario o 90 giorni dopo il prelievo di sangue.',
      origin_not: 'Nessun test anticorpale richiesto per questo Paese di partenza: nessuna attesa dopo il prelievo di sangue. Attenda almeno 21 giorni dopo la vaccinazione antirabbica primaria.',
      step_vax21: 'Fine dell’attesa di 21 giorni dopo la vaccinazione antirabbica primaria',
      step_sample_wait: 'Fine dell’attesa dopo il prelievo di sangue (3 mesi, almeno 90 giorni)',
      lab_note: 'Il periodo di attesa inizia ufficialmente quando il laboratorio riceve il campione: preveda qualche giorno in più.' },
    ko: {
      origin_required_eu: "이 출발 국가에서는 항체가 검사가 필요합니다. 채혈은 동물건강증명서 발급일로부터 최소 90일 전에 해야 합니다.",
      origin_required_gb: "이 출발 국가에서는 항체가 검사가 필요합니다. 여행 전에 채혈일로부터 3개월(역월)을 기다리십시오.",
      origin_required_es: "이 출발 국가에서는 항체가 검사가 필요합니다. EU 규정은 90일을 동물건강증명서 발급일까지 셉니다. MAPA는 채혈일부터 입국까지 90일을 셉니다. 이는 저희가 제안하는 안전 여유이며 공식 규정이 아닙니다. 동물건강증명서가 채혈일로부터 90일 후와 채혈일로부터 3개월(역월) 후 중 더 늦은 날보다 먼저 발급되지 않도록 계획하십시오.",
      step_sample_wait_eu: "동물건강증명서의 가장 빠른 발급일(채혈 후 90일)",
      step_sample_wait_gb: "채혈 후 3개월(역월) 대기 종료",
      kr_24m_over: "도착일이 채혈일로부터 24개월을 넘습니다. APQA는 채혈일로부터 24개월 이내의 항체가 검사 결과인지 확인합니다.",
      origin: '출발 국가', origin_help: '반려동물이 출발하는 국가입니다. 항체가 검사 필요 여부는 출발 국가에 따라 달라집니다.',
      origin_none: '출발 국가를 선택하세요',
      origin_unknown: '출발 국가를 선택하지 않았습니다. 신중을 기해 항체가 검사가 필요한 출발지의 대기 기간을 적용합니다.',
      origin_required: '이 출발 국가에서는 항체가 검사가 필요합니다.',
      origin_not: '이 출발 국가에서는 항체가 검사가 필요하지 않습니다. 채혈 후 대기 기간은 없습니다. 광견병 1차 접종 후 최소 21일을 기다리십시오.',
      step_vax21: '광견병 1차 접종 후 21일 대기 종료',
      step_sample_wait: '채혈 후 대기 기간 종료',
      lab_note: '대기 기간은 검사기관이 검체를 받은 날부터 공식적으로 시작됩니다. 며칠의 여유를 두십시오.' },
    ja: {
      origin_required_eu: "この出発国では抗体検査が必要です。採血は、動物衛生証明書の発行日の少なくとも90日前までに行う必要があります。",
      origin_required_gb: "この出発国では抗体検査が必要です。渡航前に、採血日から3暦月待ってください。",
      origin_required_es: "この出発国では抗体検査が必要です。EUの規定は90日を動物衛生証明書の発行日まで数えます。MAPAは採血日から入国まで90日を数えます。これは当サイトが提案する安全のための余裕であり、公式の規則ではありません。動物衛生証明書が、採血日の90日後と採血日の3暦月後のうち遅い方より前に発行されないよう計画してください。",
      step_sample_wait_eu: "動物衛生証明書の最も早い発行日（採血から90日後）",
      step_sample_wait_gb: "採血後3暦月の待機期間の終了",
      kr_24m_over: "到着日が採血日から24か月を超えています。APQAは、採血日から24か月以内の抗体検査結果であるかを確認します。",
      origin: '出発国', origin_help: 'ペットが出発する国です。抗体検査が必要かどうかは出発国によって異なります。',
      origin_none: '出発国を選択してください',
      origin_unknown: '出発国が選択されていません：念のため、抗体検査が必要な出発国の待機期間を適用しています。',
      origin_required: 'この出発国では抗体検査が必要です：最も早い入国日は、採血から3暦月後と90日後のうち遅い方です。',
      origin_not: 'この出発国では抗体検査は不要です：採血後の待機期間はありません。狂犬病の初回ワクチン接種後、少なくとも21日お待ちください。',
      step_vax21: '狂犬病の初回ワクチン接種後21日間の待機期間の終了',
      step_sample_wait: '採血後の待機期間の終了（3か月、少なくとも90日）',
      lab_note: '待機期間は、検査機関が検体を受け取った時点から正式に始まります。数日の余裕をみて計画してください。' }
  };
  function tx(k) {
    var L = lang();
    var raw = '';
    try { if (window.PPC_LANG && window.PPC_LANG.get) raw = window.PPC_LANG.get(); } catch (e) {}
    if (!raw) raw = document.documentElement.getAttribute('data-ppc-locale') || '';
    if (!raw) { var m = location.pathname.match(/^\/(ko)(?=\/|$)/); raw = m ? m[1] : ''; }
    if (String(raw).slice(0, 2).toLowerCase() === 'ko' && X.ko) L = 'ko';
    return (X[L] && X[L][k]) || X.en[k] || '';
  }
  var TR = {
 "Approved labs: Kansas State, Auburn, Missouri, DOD lab": {
  "fr": "Laboratoires agréés : Kansas State, Auburn, Missouri, DOD lab",
  "es": "Laboratorios autorizados: Kansas State, Auburn, Missouri, DOD lab",
  "de": "Zugelassene Labore: Kansas State, Auburn, Missouri, DOD lab",
  "it": "Laboratori autorizzati: Kansas State, Auburn, Missouri, DOD lab",
  "ja": "認定検査機関：Kansas State、Auburn、Missouri、DOD lab"
 },
 "CDC-approved laboratory": {
  "fr": "Laboratoire agréé par le CDC",
  "es": "Laboratorio autorizado por el CDC",
  "de": "Vom CDC zugelassenes Labor",
  "it": "Laboratorio autorizzato dal CDC",
  "ja": "CDC認定検査機関"
 },
 "Currently the only RNATT approved for pet travel is the Fluorescent Antibody Virus Neutralization (FAVN) test.": {
  "fr": "Actuellement, le seul test RNATT approuvé pour le voyage des animaux est le test de neutralisation virale par anticorps fluorescents (FAVN).",
  "es": "Actualmente, la única prueba RNATT aprobada para el viaje de mascotas es la prueba de neutralización viral por anticuerpos fluorescentes (FAVN).",
  "de": "Derzeit ist der einzige für Tierreisen zugelassene RNATT der Fluoreszenz-Antikörper-Virusneutralisationstest (FAVN).",
  "it": "Attualmente l’unico test RNATT approvato per il viaggio degli animali è il test di neutralizzazione virale mediante anticorpi fluorescenti (FAVN).",
  "ja": "現在、ペットの渡航用に承認されているRNATTは、蛍光抗体ウイルス中和試験（FAVN）のみです。"
 },
 "EU-approved laboratory": {
  "fr": "Laboratoire agréé par l’UE",
  "es": "Laboratorio autorizado por la UE",
  "de": "Von der EU zugelassenes Labor",
  "it": "Laboratorio autorizzato dall’UE",
  "ja": "EU認定検査機関"
 },
 "EU-designated laboratory": {
  "fr": "Laboratoire désigné par l’UE",
  "es": "Laboratorio designado por la UE",
  "de": "Von der EU benanntes Labor",
  "it": "Laboratorio designato dall’UE",
  "ja": "EU指定検査機関"
 },
 "Internationally approved laboratory or the competent authority of the exporting country": {
  "fr": "Laboratoire agréé au niveau international ou autorité compétente du pays exportateur",
  "es": "Laboratorio autorizado internacionalmente o autoridad competente del país exportador",
  "de": "International zugelassenes Labor oder zuständige Behörde des Ausfuhrlandes",
  "it": "Laboratorio riconosciuto a livello internazionale o autorità competente del Paese esportatore",
  "ja": "国際的に承認された検査機関、または輸出国の所管当局"
 },
 "Laboratory designated by AQS": {
  "fr": "Laboratoire désigné par l’AQS",
  "es": "Laboratorio designado por AQS",
  "de": "Von AQS benanntes Labor",
  "it": "Laboratorio designato da AQS",
  "ja": "AQS指定検査機関"
 },
 "RNATT laboratory accepted by DAFF": {
  "fr": "Laboratoire RNATT accepté par le DAFF",
  "es": "Laboratorio RNATT aceptado por el DAFF",
  "de": "Vom DAFF anerkanntes RNATT-Labor",
  "it": "Laboratorio RNATT accettato dal DAFF",
  "ja": "DAFFが認めるRNATT検査機関"
 },
 "MX_NOT_REQUIRED": {
  "en": "Not required: no titer test required by Mexico for dogs or cats.",
  "fr": "Non exigé : aucun titrage exigé par le Mexique pour les chiens ou les chats.",
  "es": "No exigido: México no exige la prueba de anticuerpos antirrábicos para perros ni gatos.",
  "de": "Nicht erforderlich: Mexiko verlangt für Hunde und Katzen keinen Tollwut-Antikörpertest.",
  "it": "Non richiesto: il Messico non richiede il test anticorpale antirabbico per cani o gatti.",
  "ja": "不要：メキシコは犬・猫に狂犬病抗体検査を求めていません。"
 },
 "CDC Dog Import Form receipt for dogs. Foreign-vaccinated dogs from high-risk countries need a valid rabies titer from a CDC-approved lab.": {
  "fr": "Reçu du formulaire CDC Dog Import Form pour les chiens. Les chiens vaccinés à l’étranger et provenant de pays à haut risque doivent avoir un titrage antirabique valide établi par un laboratoire agréé par le CDC.",
  "es": "Recibo del formulario CDC Dog Import Form para perros. Los perros vacunados en el extranjero procedentes de países de alto riesgo necesitan un título antirrábico válido de un laboratorio autorizado por el CDC.",
  "de": "Beleg des CDC Dog Import Form für Hunde. Im Ausland geimpfte Hunde aus Hochrisikoländern benötigen einen gültigen Tollwut-Antikörpertiter eines vom CDC zugelassenen Labors.",
  "it": "Ricevuta del modulo CDC Dog Import Form per i cani. I cani vaccinati all’estero provenienti da Paesi ad alto rischio devono avere un titolo antirabbico valido rilasciato da un laboratorio autorizzato dal CDC.",
  "ja": "犬についてはCDC Dog Import Formの受領証が必要です。高リスク国から来る、外国でワクチン接種を受けた犬には、CDC認定検査機関による有効な狂犬病抗体価が必要です。"
 },
 "DLD lists no rabies antibody test.": {
  "fr": "Le DLD ne mentionne aucun test d’anticorps antirabiques.",
  "es": "El DLD no menciona ninguna prueba de anticuerpos antirrábicos.",
  "de": "Das DLD führt keinen Tollwut-Antikörpertest auf.",
  "it": "Il DLD non indica alcun test degli anticorpi antirabbici.",
  "ja": "DLDは狂犬病抗体検査を挙げていません。"
 },
"From a listed third country such as the United States, Canada, Mexico or Great Britain: no titer; wait at least 21 days after the primary rabies vaccination. From an unlisted country (e.g. South Korea): sample at least 30 days after vaccination, ≥0.5 IU/ml, and the sample must be taken not less than 90 days before the date of issue of the animal health certificate. Service-Public (fiche F35788) says the rabies antibody test must be done at least 3 months before the date of arrival in France. Safety margin we suggest, not an official rule: plan so that the animal health certificate is not issued before the later of the blood-sample date plus 90 days and the blood-sample date plus 3 calendar months. Arrival cannot be before the certificate is issued.": {
   "fr": "Depuis un pays tiers listé comme les États-Unis, le Canada, le Mexique ou la Grande-Bretagne : pas de titrage ; attendre au moins 21 jours après la primovaccination antirabique. Depuis un pays non listé (p. ex. la Corée du Sud) : prélèvement au moins 30 jours après la vaccination, ≥0,5 UI/ml, le prélèvement devant être effectué au moins 90 jours avant la date de délivrance du certificat sanitaire. Service-Public (fiche F35788) indique que l’épreuve de titrage doit avoir été faite au moins 3 mois avant la date d’arrivée en France. Marge de prudence que nous suggérons, et non une règle officielle : prévoyez que le certificat sanitaire ne soit pas délivré avant la plus tardive des deux dates, date du prélèvement + 90 jours et date du prélèvement + 3 mois calendaires. L’arrivée ne peut pas précéder la délivrance du certificat.",
   "es": "Desde un tercer país incluido en la lista, como Estados Unidos, Canadá, México o Gran Bretaña: sin prueba de anticuerpos; esperar al menos 21 días tras la primovacunación antirrábica. Desde un país no incluido (p. ej., Corea del Sur): extracción al menos 30 días después de la vacunación, ≥0,5 UI/ml, y la muestra debe tomarse al menos 90 días antes de la fecha de expedición del certificado zoosanitario. Service-Public (ficha F35788) indica que la prueba de anticuerpos debe haberse hecho al menos 3 meses antes de la fecha de llegada a Francia. Margen de prudencia que sugerimos, no una norma oficial: planifique de modo que el certificado zoosanitario no se expida antes de la más tardía de estas dos fechas, fecha de la muestra + 90 días y fecha de la muestra + 3 meses naturales. La llegada no puede ser anterior a la expedición del certificado.",
   "de": "Aus einem gelisteten Drittland wie den Vereinigten Staaten, Kanada, Mexiko oder Großbritannien: kein Antikörpertest; mindestens 21 Tage nach der Tollwut-Grundimmunisierung warten. Aus einem nicht gelisteten Land (z. B. Südkorea): Blutentnahme frühestens 30 Tage nach der Impfung, ≥0,5 IE/ml, und die Probe muss mindestens 90 Tage vor dem Ausstellungsdatum der Tiergesundheitsbescheinigung entnommen werden. Service-Public (Merkblatt F35788) sagt, der Tollwut-Antikörpertest müsse mindestens 3 Monate vor dem Ankunftsdatum in Frankreich erfolgt sein. Sicherheitsmarge, die wir vorschlagen, keine amtliche Regel: Planen Sie so, dass die Tiergesundheitsbescheinigung nicht vor dem späteren der beiden Daten ausgestellt wird, Datum der Blutprobe + 90 Tage und Datum der Blutprobe + 3 Kalendermonate. Die Ankunft kann nicht vor der Ausstellung der Bescheinigung liegen.",
   "it": "Da un Paese terzo elencato come Stati Uniti, Canada, Messico o Gran Bretagna: nessun test anticorpale; attendere almeno 21 giorni dopo la vaccinazione antirabbica primaria. Da un Paese non elencato (ad es. Corea del Sud): prelievo almeno 30 giorni dopo la vaccinazione, ≥0,5 UI/ml, e il prelievo deve essere effettuato almeno 90 giorni prima della data di rilascio del certificato sanitario. Service-Public (scheda F35788) indica che il test degli anticorpi deve essere stato effettuato almeno 3 mesi prima della data di arrivo in Francia. Margine di prudenza che suggeriamo, non una regola ufficiale: programmi in modo che il certificato sanitario non sia rilasciato prima della più tardiva tra queste due date, data del prelievo + 90 giorni e data del prelievo + 3 mesi di calendario. L’arrivo non può precedere il rilascio del certificato.",
   "ja": "米国、カナダ、メキシコ、英国などのリスト掲載第三国から：抗体検査は不要で、狂犬病の初回ワクチン接種後少なくとも21日待ちます。リスト非掲載国（例：韓国）から：ワクチン接種後少なくとも30日経ってから採血し、≥0.5 IU/ml、動物衛生証明書の発行日の少なくとも90日前までに採血する必要があります。 Service-Public（F35788）は、狂犬病抗体検査をフランス到着日の少なくとも3か月前までに行うとしています。 これは当サイトが提案する安全のための余裕であり、公式の規則ではありません。動物衛生証明書が、採血日の90日後と採血日の3暦月後のうち遅い方より前に発行されないよう計画してください。到着は証明書の発行より前にはできません。"
  },
"From a listed third country such as the United States, Canada, Mexico or Great Britain: no titer; wait at least 21 days after the primary rabies vaccination. From an unlisted country (e.g. South Korea): sample at least 30 days after vaccination, ≥0.5 IU/ml, and the sample must be taken not less than 90 days before the date of issue of the animal health certificate. MAPA says entry is authorised only once 90 days have passed since the blood sample. Safety margin we suggest, not an official rule: plan so that the animal health certificate is not issued before the later of the blood-sample date plus 90 days and the blood-sample date plus 3 calendar months. Arrival cannot be before the certificate is issued.": {
   "fr": "Depuis un pays tiers listé comme les États-Unis, le Canada, le Mexique ou la Grande-Bretagne : pas de titrage ; attendre au moins 21 jours après la primovaccination antirabique. Depuis un pays non listé (p. ex. la Corée du Sud) : prélèvement au moins 30 jours après la vaccination, ≥0,5 UI/ml, le prélèvement devant être effectué au moins 90 jours avant la date de délivrance du certificat sanitaire. Le MAPA indique que l’entrée n’est autorisée qu’une fois 90 jours écoulés depuis le prélèvement. Marge de prudence que nous suggérons, et non une règle officielle : prévoyez que le certificat sanitaire ne soit pas délivré avant la plus tardive des deux dates, date du prélèvement + 90 jours et date du prélèvement + 3 mois calendaires. L’arrivée ne peut pas précéder la délivrance du certificat.",
   "es": "Desde un tercer país incluido en la lista, como Estados Unidos, Canadá, México o Gran Bretaña: sin prueba de anticuerpos; esperar al menos 21 días tras la primovacunación antirrábica. Desde un país no incluido (p. ej., Corea del Sur): extracción al menos 30 días después de la vacunación, ≥0,5 UI/ml, y la muestra debe tomarse al menos 90 días antes de la fecha de expedición del certificado zoosanitario. El MAPA indica que la entrada solo está autorizada una vez pasados 90 días desde la extracción de la muestra. Margen de prudencia que sugerimos, no una norma oficial: planifique de modo que el certificado zoosanitario no se expida antes de la más tardía de estas dos fechas, fecha de la muestra + 90 días y fecha de la muestra + 3 meses naturales. La llegada no puede ser anterior a la expedición del certificado.",
   "de": "Aus einem gelisteten Drittland wie den Vereinigten Staaten, Kanada, Mexiko oder Großbritannien: kein Antikörpertest; mindestens 21 Tage nach der Tollwut-Grundimmunisierung warten. Aus einem nicht gelisteten Land (z. B. Südkorea): Blutentnahme frühestens 30 Tage nach der Impfung, ≥0,5 IE/ml, und die Probe muss mindestens 90 Tage vor dem Ausstellungsdatum der Tiergesundheitsbescheinigung entnommen werden. Das MAPA sagt, die Einreise sei erst erlaubt, wenn 90 Tage seit der Blutentnahme vergangen sind. Sicherheitsmarge, die wir vorschlagen, keine amtliche Regel: Planen Sie so, dass die Tiergesundheitsbescheinigung nicht vor dem späteren der beiden Daten ausgestellt wird, Datum der Blutprobe + 90 Tage und Datum der Blutprobe + 3 Kalendermonate. Die Ankunft kann nicht vor der Ausstellung der Bescheinigung liegen.",
   "it": "Da un Paese terzo elencato come Stati Uniti, Canada, Messico o Gran Bretagna: nessun test anticorpale; attendere almeno 21 giorni dopo la vaccinazione antirabbica primaria. Da un Paese non elencato (ad es. Corea del Sud): prelievo almeno 30 giorni dopo la vaccinazione, ≥0,5 UI/ml, e il prelievo deve essere effettuato almeno 90 giorni prima della data di rilascio del certificato sanitario. Il MAPA indica che l’ingresso è autorizzato solo una volta trascorsi 90 giorni dal prelievo. Margine di prudenza che suggeriamo, non una regola ufficiale: programmi in modo che il certificato sanitario non sia rilasciato prima della più tardiva tra queste due date, data del prelievo + 90 giorni e data del prelievo + 3 mesi di calendario. L’arrivo non può precedere il rilascio del certificato.",
   "ja": "米国、カナダ、メキシコ、英国などのリスト掲載第三国から：抗体検査は不要で、狂犬病の初回ワクチン接種後少なくとも21日待ちます。リスト非掲載国（例：韓国）から：ワクチン接種後少なくとも30日経ってから採血し、≥0.5 IU/ml、動物衛生証明書の発行日の少なくとも90日前までに採血する必要があります。 MAPAは、採血から90日が経過して初めて入国が認められるとしています。 これは当サイトが提案する安全のための余裕であり、公式の規則ではありません。動物衛生証明書が、採血日の90日後と採血日の3暦月後のうち遅い方より前に発行されないよう計画してください。到着は証明書の発行より前にはできません。"
  },
 "From a listed third country such as the United States, Canada, Mexico or Great Britain: no titer; wait at least 21 days after the primary rabies vaccination. From an unlisted country (e.g. South Korea): sample at least 30 days after vaccination, ≥0.5 IU/ml, and the sample must be taken not less than 90 days before the date of issue of the animal health certificate.": {
  "fr": "Depuis un pays tiers listé comme les États-Unis, le Canada, le Mexique ou la Grande-Bretagne : pas de titrage ; attendre au moins 21 jours après la primovaccination antirabique. Depuis un pays non listé (p. ex. la Corée du Sud) : prélèvement au moins 30 jours après la vaccination, ≥0,5 UI/ml, le prélèvement devant être effectué au moins 90 jours avant la date de délivrance du certificat sanitaire.",
  "es": "Desde un tercer país incluido en la lista, como Estados Unidos, Canadá, México o Gran Bretaña: sin prueba de anticuerpos; esperar al menos 21 días tras la primovacunación antirrábica. Desde un país no incluido (p. ej., Corea del Sur): extracción al menos 30 días después de la vacunación, ≥0,5 UI/ml, y la muestra debe tomarse al menos 90 días antes de la fecha de expedición del certificado zoosanitario.",
  "de": "Aus einem gelisteten Drittland wie den Vereinigten Staaten, Kanada, Mexiko oder Großbritannien: kein Antikörpertest; mindestens 21 Tage nach der Tollwut-Grundimmunisierung warten. Aus einem nicht gelisteten Land (z. B. Südkorea): Blutentnahme frühestens 30 Tage nach der Impfung, ≥0,5 IE/ml, und die Probe muss mindestens 90 Tage vor dem Ausstellungsdatum der Tiergesundheitsbescheinigung entnommen werden.",
  "it": "Da un Paese terzo elencato come Stati Uniti, Canada, Messico o Gran Bretagna: nessun test anticorpale; attendere almeno 21 giorni dopo la vaccinazione antirabbica primaria. Da un Paese non elencato (ad es. Corea del Sud): prelievo almeno 30 giorni dopo la vaccinazione, ≥0,5 UI/ml, e il prelievo deve essere effettuato almeno 90 giorni prima della data di rilascio del certificato sanitario.",
  "ja": "米国、カナダ、メキシコ、英国などのリスト掲載第三国から：抗体検査は不要で、狂犬病の初回ワクチン接種後少なくとも21日待ちます。リスト非掲載国（例：韓国）から：ワクチン接種後少なくとも30日経ってから採血し、≥0.5 IU/ml、動物衛生証明書の発行日の少なくとも90日前までに採血する必要があります。"
 },
 "From listed countries (USA, Canada, Mexico): no rabies blood test; at least 21 days after the first rabies vaccination. From unlisted countries (e.g. South Korea): sample at least 30 days after vaccination, ≥0.5 IU/ml at an EU-approved lab, then wait 3 months.": {
  "fr": "Depuis les pays listés (États-Unis, Canada, Mexique) : pas de prise de sang antirabique ; au moins 21 jours après la première vaccination antirabique. Depuis les pays non listés (p. ex. la Corée du Sud) : prélèvement au moins 30 jours après la vaccination, ≥0,5 UI/ml dans un laboratoire agréé par l’UE, puis attendre 3 mois.",
  "es": "Desde países incluidos en la lista (Estados Unidos, Canadá, México): sin análisis de sangre antirrábico; al menos 21 días después de la primera vacunación antirrábica. Desde países no incluidos (p. ej., Corea del Sur): extracción al menos 30 días después de la vacunación, ≥0,5 UI/ml en un laboratorio autorizado por la UE y después esperar 3 meses.",
  "de": "Aus gelisteten Ländern (USA, Kanada, Mexiko): kein Tollwut-Bluttest; mindestens 21 Tage nach der ersten Tollwutimpfung. Aus nicht gelisteten Ländern (z. B. Südkorea): Blutentnahme frühestens 30 Tage nach der Impfung, ≥0,5 IE/ml in einem von der EU zugelassenen Labor, danach 3 Monate warten.",
  "it": "Dai Paesi elencati (Stati Uniti, Canada, Messico): nessun esame del sangue antirabbico; almeno 21 giorni dopo la prima vaccinazione antirabbica. Dai Paesi non elencati (ad es. Corea del Sud): prelievo almeno 30 giorni dopo la vaccinazione, ≥0,5 UI/ml in un laboratorio autorizzato dall’UE, poi attendere 3 mesi.",
  "ja": "リスト掲載国（米国、カナダ、メキシコ）から：狂犬病の血液検査は不要で、初回の狂犬病ワクチン接種後少なくとも21日待ちます。リスト非掲載国（例：韓国）から：ワクチン接種後少なくとも30日経ってから採血し、EU認定検査機関で≥0.5 IU/ml、その後3か月待ちます。"
 },
 "Group 3 origins (incl. US except Hawaii and Guam): RNATT (FAVN or RFFIT) ≥0.5 IU/ml, sample between 12 months and 180 days before export, then 180 days from the date the sample arrives at the laboratory.": {
  "fr": "Origines du groupe 3 (dont les États-Unis, sauf Hawaï et Guam) : RNATT (FAVN ou RFFIT) ≥0,5 UI/ml, prélèvement entre 12 mois et 180 jours avant l’exportation, puis 180 jours à compter de la date d’arrivée de l’échantillon au laboratoire.",
  "es": "Orígenes del grupo 3 (incluidos los Estados Unidos, excepto Hawái y Guam): RNATT (FAVN o RFFIT) ≥0,5 UI/ml, extracción entre 12 meses y 180 días antes de la exportación, y después 180 días desde la fecha en que la muestra llega al laboratorio.",
  "de": "Herkünfte der Gruppe 3 (einschließlich USA außer Hawaii und Guam): RNATT (FAVN oder RFFIT) ≥0,5 IE/ml, Blutentnahme zwischen 12 Monaten und 180 Tagen vor der Ausfuhr, danach 180 Tage ab dem Tag, an dem die Probe im Labor eintrifft.",
  "it": "Origini del gruppo 3 (compresi gli Stati Uniti, eccetto Hawaii e Guam): RNATT (FAVN o RFFIT) ≥0,5 UI/ml, prelievo tra 12 mesi e 180 giorni prima dell’esportazione, poi 180 giorni dalla data di arrivo del campione in laboratorio.",
  "ja": "グループ3の出発地（ハワイとグアムを除く米国を含む）：RNATT（FAVNまたはRFFIT）≥0.5 IU/ml、輸出前12か月から180日の間に採血し、その後、検体が検査機関に到着した日から180日待ちます。"
 },
 "ISO microchip before rabies. From non-designated regions: FAVN/RNATT ≥0.5 IU/ml, then {days} days or more after the blood draw (sampling date = day 0).": {
  "fr": "Puce ISO avant la vaccination antirabique. Depuis les régions non désignées : FAVN/RNATT ≥0,5 UI/ml, puis {days} jours ou plus après la prise de sang (date du prélèvement = jour 0).",
  "es": "Microchip ISO antes de la vacuna antirrábica. Desde regiones no designadas: FAVN/RNATT ≥0,5 UI/ml y después {days} días o más tras la extracción de sangre (fecha de la extracción = día 0).",
  "de": "ISO-Mikrochip vor der Tollwutimpfung. Aus nicht benannten Regionen: FAVN/RNATT ≥0,5 IE/ml, danach {days} Tage oder mehr nach der Blutentnahme (Tag der Entnahme = Tag 0).",
  "it": "Microchip ISO prima della vaccinazione antirabbica. Dalle regioni non designate: FAVN/RNATT ≥0,5 UI/ml, poi {days} giorni o più dopo il prelievo di sangue (data del prelievo = giorno 0).",
  "ja": "狂犬病ワクチンの前にISOマイクロチップを装着。指定地域以外から：FAVN/RNATT ≥0.5 IU/ml、その後、採血から{days}日以上（採血日＝0日目）。"
 },
 "ISO microchip required at all ages. Dogs and cats aged 90 days or older from countries not designated rabies-free need a rabies-neutralising antibody titre of at least 0.5 IU/ml; APQA states no waiting period after the blood draw. Result valid within 24 months of blood collection.": {
  "fr": "Puce ISO exigée à tout âge. Les chiens et chats âgés de 90 jours ou plus venant de pays non désignés indemnes de rage doivent avoir un titre d’anticorps neutralisant la rage d’au moins 0,5 UI/ml ; l’APQA n’indique aucun délai d’attente après la prise de sang. Résultat valable dans les 24 mois suivant le prélèvement.",
  "es": "Microchip ISO exigido a cualquier edad. Los perros y gatos de 90 días o más procedentes de países no designados como libres de rabia necesitan un título de anticuerpos neutralizantes de la rabia de al menos 0,5 UI/ml; APQA no indica ningún periodo de espera tras la extracción de sangre. Resultado válido durante los 24 meses posteriores a la extracción.",
  "de": "ISO-Mikrochip in jedem Alter erforderlich. Hunde und Katzen ab 90 Lebenstagen aus nicht als tollwutfrei benannten Ländern benötigen einen Tollwut-neutralisierenden Antikörpertiter von mindestens 0,5 IE/ml; APQA nennt keine Wartezeit nach der Blutentnahme. Ergebnis innerhalb von 24 Monaten nach der Blutentnahme gültig.",
  "it": "Microchip ISO richiesto a ogni età. I cani e i gatti di 90 giorni o più provenienti da Paesi non designati come indenni da rabbia devono avere un titolo di anticorpi neutralizzanti la rabbia di almeno 0,5 UI/ml; l’APQA non indica alcun periodo di attesa dopo il prelievo di sangue. Risultato valido entro 24 mesi dal prelievo.",
  "ja": "年齢を問わずISOマイクロチップが必要です。狂犬病清浄国に指定されていない国から来る生後90日以上の犬・猫には、0.5 IU/ml以上の狂犬病中和抗体価が必要です。APQAは採血後の待機期間を定めていません。結果は採血から24か月以内有効です。"
 },
 "No titer requirement recorded on the India sheet.": {
  "fr": "Aucune exigence de titrage relevée sur la fiche Inde.",
  "es": "No se ha registrado ninguna exigencia de prueba de anticuerpos en la ficha de India.",
  "de": "Auf dem Indien-Datenblatt ist keine Anforderung eines Antikörpertests vermerkt.",
  "it": "Nessun requisito di test anticorpale registrato nella scheda India.",
  "ja": "インドの資料には抗体検査の要件が記録されていません。"
 },
 "No titer test required by Mexico for dogs or cats.": {
  "fr": "Aucun titrage exigé par le Mexique pour les chiens ou les chats.",
  "es": "México no exige la prueba de anticuerpos antirrábicos para perros ni gatos.",
  "de": "Mexiko verlangt für Hunde und Katzen keinen Tollwut-Antikörpertest.",
  "it": "Il Messico non richiede il test anticorpale antirabbico per cani o gatti.",
  "ja": "メキシコは犬・猫に狂犬病抗体検査を求めていません。"
 },
 "OIE-FAVN (not RFFIT) ≥0.5 IU/ml, valid 36 months; wait 30 days after the lab receives the sample.": {
  "fr": "OIE-FAVN (pas RFFIT) ≥0,5 UI/ml, valable 36 mois ; attendre 30 jours après la réception de l’échantillon par le laboratoire.",
  "es": "OIE-FAVN (no RFFIT) ≥0,5 UI/ml, válido 36 meses; esperar 30 días después de que el laboratorio reciba la muestra.",
  "de": "OIE-FAVN (nicht RFFIT) ≥0,5 IE/ml, 36 Monate gültig; 30 Tage warten, nachdem das Labor die Probe erhalten hat.",
  "it": "OIE-FAVN (non RFFIT) ≥0,5 UI/ml, valido 36 mesi; attendere 30 giorni dopo che il laboratorio ha ricevuto il campione.",
  "ja": "OIE-FAVN（RFFITではない）≥0.5 IU/ml、36か月有効。検査機関が検体を受け取ってから30日待ちます。"
 },
 "Personal dogs: rabies certificate. Cats 3 months or older: a veterinary certificate (English or French) showing a current rabies vaccination. From a country recognised as free of rabies, the alternative is a veterinary certificate stating that the cat has been in the exporting country since birth or for at least 6 months immediately before shipment to Canada, plus documentation from the competent government authority stating that rabies has not occurred in the country of origin for at least 6 months immediately before shipment. The rabies antibody test (RNATT) is not a general alternative: it applies only to a documented medical exemption, with a written request that includes an Application for Permit to Import. Under 3 months: proof of the cat's age is required.": {
  "fr": "Chiens personnels : certificat antirabique. Chats de 3 mois ou plus : certificat vétérinaire (en anglais ou en français) attestant une vaccination antirabique en cours de validité. Depuis un pays reconnu indemne de rage, l'alternative est un certificat vétérinaire indiquant que le chat se trouve dans le pays exportateur depuis sa naissance ou depuis au moins 6 mois immédiatement avant l'expédition vers le Canada, accompagné d'un document de l'autorité gouvernementale compétente attestant que la rage n'est pas survenue dans le pays d'origine pendant au moins les 6 mois immédiatement avant l'expédition. Le titrage des anticorps antirabiques (RNATT) n'est pas une alternative générale : il ne vaut que pour une dérogation médicale documentée, avec une demande écrite comprenant une demande de permis d'importation. Moins de 3 mois : une preuve de l'âge du chat est exigée.",
  "es": "Perros personales: certificado antirrábico. Gatos de 3 meses o más: certificado veterinario (en inglés o francés) que acredite una vacunación antirrábica vigente. Desde un país reconocido como libre de rabia, la alternativa es un certificado veterinario que indique que el gato ha estado en el país exportador desde su nacimiento o durante al menos 6 meses inmediatamente antes del envío a Canadá, junto con documentación de la autoridad gubernamental competente que indique que no se ha producido rabia en el país de origen durante al menos los 6 meses inmediatamente anteriores al envío. La prueba de anticuerpos antirrábicos (RNATT) no es una alternativa general: solo se aplica a una exención médica documentada, con una solicitud escrita que incluya una solicitud de permiso de importación. Menos de 3 meses: se exige una prueba de la edad del gato.",
  "de": "Persönliche Hunde: Tollwutimpfbescheinigung. Katzen ab 3 Monaten: tierärztliche Bescheinigung (Englisch oder Französisch) über eine gültige Tollwutimpfung. Aus einem als tollwutfrei anerkannten Land ist die Alternative eine tierärztliche Bescheinigung, dass die Katze seit der Geburt oder mindestens 6 Monate unmittelbar vor dem Versand nach Kanada im Ausfuhrland war, plus ein Dokument der zuständigen Regierungsbehörde, dass im Herkunftsland mindestens 6 Monate unmittelbar vor dem Versand keine Tollwut aufgetreten ist. Der Tollwut-Antikörpertest (RNATT) ist keine allgemeine Alternative: Er gilt nur für eine dokumentierte medizinische Ausnahme, mit einem schriftlichen Antrag, der einen Antrag auf Einfuhrgenehmigung enthält. Unter 3 Monaten: Ein Altersnachweis der Katze ist erforderlich.",
  "it": "Cani personali: certificato antirabbico. Gatti di 3 mesi o più: certificato veterinario (in inglese o francese) che attesti una vaccinazione antirabbica in corso di validità. Da un paese riconosciuto indenne da rabbia, l'alternativa è un certificato veterinario che dichiari che il gatto si trova nel paese esportatore dalla nascita o da almeno 6 mesi immediatamente prima della spedizione verso il Canada, accompagnato da documentazione dell'autorità governativa competente che dichiari che la rabbia non si è verificata nel paese di origine per almeno 6 mesi immediatamente prima della spedizione. Il test degli anticorpi antirabbici (RNATT) non è un'alternativa generale: vale solo per una deroga medica documentata, con una richiesta scritta che includa una domanda di permesso di importazione. Meno di 3 mesi: è richiesta una prova dell'età del gatto.",
  "ja": "個人の犬：狂犬病予防接種証明書。生後3か月以上の猫：有効な狂犬病ワクチン接種を示す獣医師の証明書（英語またはフランス語）。狂犬病清浄と認められた国からは、猫が出生時から、またはカナダへの出荷直前の少なくとも6か月間、輸出国にいたことを示す獣医師の証明書と、出荷直前の少なくとも6か月間、原産国で狂犬病が発生していないことを示す権限ある政府当局の文書が代わりになります。狂犬病抗体検査（RNATT）は一般的な代替ではありません。文書化された医学的理由による免除の場合に限り、輸入許可申請書を含む書面の申請が必要です。生後3か月未満：猫の月齢の証明が必要です。"
 },
 "The Philippines does not currently require a rabies titer test to enter. MC 60 (RNATT and Form 1), announced for 1 January 2027, was postponed by BAI on 26 November 2026 for further review; no new date has been announced. Check with BAI before applying for the SPSIC. A transit country or your return destination, such as the USA, may still require a separate titer test.": {"fr": "Les Philippines n’exigent actuellement aucun titrage des anticorps antirabiques pour entrer sur leur territoire. La MC 60 (RNATT et Form 1), annoncée pour le 1er janvier 2027, a été reportée par le BAI le 26 novembre 2026 pour un examen complémentaire ; aucune nouvelle date n’a été annoncée. Vérifiez auprès du BAI avant de demander le SPSIC. Un pays de transit ou votre destination de retour, comme les États-Unis, peut exiger un titrage distinct.", "es": "Filipinas no exige actualmente una prueba de titulación de anticuerpos antirrábicos para entrar. La MC 60 (RNATT y Form 1), anunciada para el 1 de enero de 2027, fue aplazada por la BAI el 26 de noviembre de 2026 para seguir revisándola; no se ha anunciado una nueva fecha. Consulte con la BAI antes de solicitar el SPSIC. Un país de tránsito o su destino de regreso, como EE. UU., puede exigir una prueba de titulación independiente.", "de": "Die Philippinen verlangen derzeit für die Einreise keinen Tollwut-Antikörpertest. Die für den 1. Januar 2027 angekündigte MC 60 (RNATT und Form 1) wurde von der BAI am 26. November 2026 zur weiteren Prüfung verschoben; ein neuer Termin wurde nicht bekannt gegeben. Erkundigen Sie sich bei der BAI, bevor Sie die SPSIC beantragen. Ein Transitland oder das Zielland Ihrer Rückreise, etwa die USA, kann weiterhin einen separaten Antikörpertest verlangen.", "it": "Le Filippine attualmente non richiedono un test del titolo anticorpale antirabbico per entrare. La MC 60 (RNATT e Form 1), annunciata per il 1° gennaio 2027, è stata rinviata dal BAI il 26 novembre 2026 per un ulteriore esame; non è stata annunciata una nuova data. Verifica con il BAI prima di richiedere l’SPSIC. Un paese di transito o la destinazione del ritorno, come gli Stati Uniti, può comunque richiedere un test separato.", "ja": "フィリピンへの入国に、現在、狂犬病抗体価検査は必要ありません。 2027年1月1日に開始予定と発表された MC 60（RNATT と Form 1）は、2026年11月26日に BAI がさらなる検討のため延期しました。新たな開始日は発表されていません。SPSIC を申請する前に BAI に確認してください。 乗り継ぎ国や米国などの帰国先では、別途抗体価検査が必要になる場合があります。", "ko": "필리핀은 현재 입국 시 광견병 항체가 검사를 요구하지 않습니다. 2027년 1월 1일 시행으로 발표된 MC 60(RNATT 및 Form 1)은 2026년 11월 26일 BAI가 추가 검토를 위해 연기했습니다. 새로운 시행일은 발표되지 않았습니다. SPSIC를 신청하기 전에 BAI에 확인하세요. 경유 국가나 미국 등 돌아가는 목적지에서는 별도의 항체가 검사가 필요할 수 있습니다."},
 "Not required by the Philippines for entry.": {"fr": "Non exigé par les Philippines pour l’entrée.", "es": "No exigido por Filipinas para la entrada.", "de": "Von den Philippinen für die Einreise nicht erforderlich.", "it": "Non richiesto dalle Filippine per l’ingresso.", "ja": "フィリピンへの入国には不要です。", "ko": "필리핀 입국에는 필요하지 않습니다."},
 "Dogs: no titer required. Cats 3 months or older: a titer is not a general alternative; for the medical-exemption route CFIA requires an RNATT (FAVN) of at least 0.5 IU/ml, taken within the 6 months before entry and at least 30 days after any previous rabies vaccination.": {
   "fr": "Chiens : aucun titrage exigé. Chats de 3 mois ou plus : le titrage n’est pas une alternative générale ; pour la voie de l’exemption médicale, l’ACIA exige un RNATT (FAVN) d’au moins 0,5 UI/ml, réalisé dans les 6 mois précédant l’entrée et au moins 30 jours après toute vaccination antirabique antérieure.",
   "es": "Perros: no se exige prueba de anticuerpos. Gatos de 3 meses o más: la prueba de anticuerpos no es una alternativa general; para la vía de exención médica, la CFIA exige un RNATT (FAVN) de al menos 0,5 UI/ml, realizado en los 6 meses anteriores a la entrada y al menos 30 días después de cualquier vacunación antirrábica previa.",
   "de": "Hunde: kein Antikörpertest erforderlich. Katzen ab 3 Monaten: Ein Antikörpertest ist keine allgemeine Alternative; für den Weg der medizinischen Ausnahme verlangt die CFIA einen RNATT (FAVN) von mindestens 0,5 IE/ml, durchgeführt innerhalb der 6 Monate vor der Einreise und mindestens 30 Tage nach einer früheren Tollwutimpfung.",
   "it": "Cani: nessun test anticorpale richiesto. Gatti di 3 mesi o più: il test anticorpale non è un’alternativa generale; per la via dell’esenzione medica, la CFIA richiede un RNATT (FAVN) di almeno 0,5 UI/ml, effettuato nei 6 mesi precedenti l’ingresso e almeno 30 giorni dopo qualsiasi precedente vaccinazione antirabbica.",
   "ja": "犬：抗体検査は不要です。生後3か月以上の猫：抗体検査は一般的な代替ではありません。医療上の免除の手続きでは、CFIAは0.5 IU/ml以上のRNATT（FAVN）を求め、入国前6か月以内かつ以前の狂犬病ワクチン接種から少なくとも30日後に実施する必要があります。"
 },
 "conditional: Group 3 origins": {
  "fr": "conditionnel : origines du groupe 3",
  "es": "condicional: orígenes del grupo 3",
  "de": "bedingt: Herkünfte der Gruppe 3",
  "it": "condizionale: origini del gruppo 3",
  "ja": "条件付き：グループ3の出発地"
 },
 "conditional: dogs and cats aged 90 days or older from countries not designated rabies-free": {
  "fr": "conditionnel : chiens et chats âgés de 90 jours ou plus venant de pays non désignés indemnes de rage",
  "es": "condicional: perros y gatos de 90 días o más procedentes de países no designados como libres de rabia",
  "de": "bedingt: Hunde und Katzen ab 90 Lebenstagen aus nicht als tollwutfrei benannten Ländern",
  "it": "condizionale: cani e gatti di 90 giorni o più provenienti da Paesi non designati come indenni da rabbia",
  "ja": "条件付き：狂犬病清浄国に指定されていない国から来る生後90日以上の犬・猫"
 },
 "conditional: foreign-vaccinated dogs from high-risk countries only; cats: no federal requirement": {
  "fr": "conditionnel : uniquement les chiens vaccinés à l’étranger venant de pays à haut risque ; chats : aucune exigence fédérale",
  "es": "condicional: solo perros vacunados en el extranjero procedentes de países de alto riesgo; gatos: ningún requisito federal",
  "de": "bedingt: nur im Ausland geimpfte Hunde aus Hochrisikoländern; Katzen: keine bundesweite Anforderung",
  "it": "condizionale: solo cani vaccinati all’estero provenienti da Paesi ad alto rischio; gatti: nessun requisito federale",
  "ja": "条件付き：高リスク国から来る、外国でワクチン接種を受けた犬のみ。猫：連邦レベルの要件なし"
 },
 "conditional: from non-designated regions (incl. US mainland)": {
  "fr": "conditionnel : depuis les régions non désignées (dont les États-Unis continentaux)",
  "es": "condicional: desde regiones no designadas (incluidos los Estados Unidos continentales)",
  "de": "bedingt: aus nicht benannten Regionen (einschließlich des US-Festlands)",
  "it": "condizionale: dalle regioni non designate (compresi gli Stati Uniti continentali)",
  "ja": "条件付き：指定地域以外から（米国本土を含む）"
 },
 "conditional: only from non-EU countries not listed; USA, Canada, Mexico listed": {
  "fr": "conditionnel : uniquement depuis les pays hors UE non listés ; États-Unis, Canada et Mexique listés",
  "es": "condicional: solo desde países no pertenecientes a la UE que no estén en la lista; Estados Unidos, Canadá y México están en la lista",
  "de": "bedingt: nur aus nicht gelisteten Nicht-EU-Ländern; USA, Kanada und Mexiko sind gelistet",
  "it": "condizionale: solo dai Paesi extra UE non elencati; Stati Uniti, Canada e Messico sono elencati",
  "ja": "条件付き：リスト非掲載のEU域外国からのみ。米国、カナダ、メキシコはリスト掲載"
 },
 "conditional: only from third countries not listed in Annex I/II of (EU) 2026/636; not required from the US, Canada, Mexico, Great Britain": {
  "fr": "conditionnel : uniquement depuis les pays tiers non listés à l’annexe I/II du règlement (EU) 2026/636 ; non exigé depuis les États-Unis, le Canada, le Mexique et la Grande-Bretagne",
  "es": "condicional: solo desde terceros países no incluidos en el anexo I/II del Reglamento (EU) 2026/636; no se exige desde Estados Unidos, Canadá, México ni Gran Bretaña",
  "de": "bedingt: nur aus Drittländern, die nicht in Anhang I/II der Verordnung (EU) 2026/636 gelistet sind; nicht erforderlich aus den USA, Kanada, Mexiko und Großbritannien",
  "it": "condizionale: solo dai Paesi terzi non elencati nell’allegato I/II del regolamento (EU) 2026/636; non richiesto da Stati Uniti, Canada, Messico e Gran Bretagna",
  "ja": "条件付き：規則(EU) 2026/636の附属書I/IIに掲載されていない第三国からのみ。米国、カナダ、メキシコ、英国からは不要"
 },
 "dogs: no; cats: RNATT only for a documented medical exemption with a permit application, not a general alternative": {
   "fr": "chiens : non ; chats : RNATT seulement pour une dérogation médicale documentée, avec une demande de permis ; pas une alternative générale",
   "es": "perros: no; gatos: RNATT solo para una exención médica documentada, con una solicitud de permiso; no es una alternativa general",
   "de": "Hunde: nein; Katzen: RNATT nur bei einer dokumentierten medizinischen Ausnahme mit Genehmigungsantrag; keine allgemeine Alternative",
   "it": "cani: no; gatti: RNATT solo per una deroga medica documentata, con richiesta di permesso; non è un'alternativa generale",
   "ja": "犬：不要。猫：RNATTは、許可申請を伴う文書化された医学的理由による免除の場合に限り使用。一般的な代替ではありません"
 },
 "2 years from blood sampling": {
  "fr": "2 ans à compter du prélèvement sanguin",
  "es": "2 años desde la extracción de sangre",
  "de": "2 Jahre ab der Blutentnahme",
  "it": "2 anni dal prelievo di sangue",
  "ja": "採血から2年"
 },
 "24 months from blood collection date": {
  "fr": "24 mois à compter de la date du prélèvement sanguin",
  "es": "24 meses desde la fecha de la extracción de sangre",
  "de": "24 Monate ab dem Datum der Blutentnahme",
  "it": "24 mesi dalla data del prelievo di sangue",
  "ja": "採血日から24か月"
 },
 "36 months": {
  "fr": "36 mois",
  "es": "36 meses",
  "de": "36 Monate",
  "it": "36 mesi",
  "ja": "36か月"
 },
 "Medical-exemption RNATT: taken within the 6 months immediately before entering Canada.": {
  "fr": "RNATT pour exemption médicale : réalisé dans les 6 mois précédant immédiatement l’entrée au Canada.",
  "es": "RNATT por exención médica: realizado en los 6 meses inmediatamente anteriores a la entrada en Canadá.",
  "de": "RNATT bei medizinischer Ausnahme: durchgeführt innerhalb der 6 Monate unmittelbar vor der Einreise nach Kanada.",
  "it": "RNATT per esenzione medica: effettuato nei 6 mesi immediatamente precedenti l’ingresso in Canada.",
  "ja": "医療上の免除のRNATT：カナダ入国直前の6か月以内に実施。"
 },
 "Passing titer results are valid for the life of the dog as long as rabies vaccination coverage does not lapse and the laboratory remains CDC-approved.": {
  "fr": "Un titrage satisfaisant reste valable toute la vie du chien tant que la couverture vaccinale antirabique n’est pas interrompue et que le laboratoire reste agréé par le CDC.",
  "es": "Un resultado satisfactorio de la prueba de anticuerpos es válido durante toda la vida del perro, siempre que la cobertura de la vacunación antirrábica no se interrumpa y el laboratorio siga autorizado por el CDC.",
  "de": "Ein bestandener Antikörpertiter gilt lebenslang für den Hund, solange der Tollwutimpfschutz nicht unterbrochen wird und das Labor vom CDC zugelassen bleibt.",
  "it": "Un risultato positivo del test anticorpale è valido per tutta la vita del cane, purché la copertura della vaccinazione antirabbica non si interrompa e il laboratorio resti autorizzato dal CDC.",
  "ja": "合格した抗体価の結果は、狂犬病ワクチンの有効期間が途切れず、検査機関がCDC認定のままである限り、犬の生涯有効です。"
 },
 "Sample must be taken between 12 months and 180 days before export": {
  "fr": "Le prélèvement doit être réalisé entre 12 mois et 180 jours avant l’exportation",
  "es": "La muestra debe tomarse entre 12 meses y 180 días antes de la exportación",
  "de": "Die Probe muss zwischen 12 Monaten und 180 Tagen vor der Ausfuhr entnommen werden",
  "it": "Il campione deve essere prelevato tra 12 mesi e 180 giorni prima dell’esportazione",
  "ja": "検体は輸出前12か月から180日の間に採取する必要があります"
 },
 "Foreign-vaccinated dogs from high-risk countries: blood sample drawn at least 28 days before entry to the U.S. (and at least 30 days after the first valid rabies vaccine). Dogs from low-risk countries: no titer required.": {
  "fr": "Chiens vaccinés à l’étranger venant de pays à haut risque : prise de sang au moins 28 jours avant l’entrée aux États-Unis (et au moins 30 jours après le premier vaccin antirabique valide). Chiens venant de pays à faible risque : aucun titrage exigé.",
  "es": "Perros vacunados en el extranjero procedentes de países de alto riesgo: extracción de sangre al menos 28 días antes de la entrada en EE. UU. (y al menos 30 días después de la primera vacuna antirrábica válida). Perros procedentes de países de bajo riesgo: no se exige prueba de anticuerpos.",
  "de": "Im Ausland geimpfte Hunde aus Hochrisikoländern: Blutentnahme mindestens 28 Tage vor der Einreise in die USA (und mindestens 30 Tage nach der ersten gültigen Tollwutimpfung). Hunde aus Niedrigrisikoländern: kein Antikörpertest erforderlich.",
  "it": "Cani vaccinati all’estero provenienti da Paesi ad alto rischio: prelievo di sangue almeno 28 giorni prima dell’ingresso negli Stati Uniti (e almeno 30 giorni dopo il primo vaccino antirabbico valido). Cani provenienti da Paesi a basso rischio: nessun test anticorpale richiesto.",
  "ja": "高リスク国から来る、外国でワクチン接種を受けた犬：米国入国の少なくとも28日前（かつ最初の有効な狂犬病ワクチン接種から少なくとも30日後）に採血。低リスク国から来る犬：抗体検査は不要。"
 },
  "3 calendar months from the date the blood sample was taken, only when a titer is required": {
    "fr": "3 mois calendaires à compter de la date du prélèvement sanguin, seulement lorsqu’un titrage est exigé",
    "es": "3 meses naturales desde la fecha de la extracción de sangre, solo cuando se exige una prueba de anticuerpos",
    "de": "3 Kalendermonate ab dem Datum der Blutentnahme, nur wenn ein Antikörpertest erforderlich ist",
    "it": "3 mesi di calendario dalla data del prelievo di sangue, solo quando è richiesto un test anticorpale",
    "ja": "抗体検査が必要な場合のみ、採血日から3暦月"
  }
};
  function trValue(v) {
    if (typeof v !== 'string') return v;
    var L = lang();
    if (v === 'Non exigé : no titer test required by Mexico for dogs or cats.') return TR.MX_NOT_REQUIRED[L] || TR.MX_NOT_REQUIRED.en;
    if (L === 'en') return v;
    return (TR[v] && TR[v][L]) || v;
  }
  function isCond(code) { return COND.indexOf(code) >= 0; }
  function originGroup(code) { return code === 'GB' ? 'GB' : 'EU'; }
  var origin = '';
  function getOrigin() { return origin; }
  function setOrigin(v) { origin = v || ''; var s = document.getElementById('titer-origin'); if (s && s.value !== origin) s.value = origin; }
  function titerRequired(code) {
    if (!isCond(code)) return null;
    if (!origin) return true; /* prudent */
    return NO_TITER_ORIGIN[originGroup(code)].indexOf(origin) < 0;
  }
  function addDaysD(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function addMonthsD(d, n) {
    var y = d.getFullYear(), m = d.getMonth() + n, day = d.getDate();
    var last = new Date(y, m + 1, 0, 12).getDate();
    return new Date(y, m, Math.min(day, last), 12);
  }
  function currentDest() { var d = document.getElementById('dest'); return d ? d.value : ''; }
  /* GB: 3 calendar months from the sample date (month-end clamped). EU destinations: sample + 90 days, counted to the date of issue of the animal health certificate. */
  function entryAfterSample(sample) {
    if (currentDest() === 'GB') return addMonthsD(sample, 3);
    return addDaysD(sample, 90);
  }
  function latestSampleFor(fly) {
    if (currentDest() === 'GB') return addMonthsD(fly, -3);
    return addDaysD(fly, -90);
  }
  function addMonthsSafe(d, n) { return addMonthsD(d, n); }
  function originName(o) { var L = lang(); return ON[o] ? (ON[o][L] || ON[o].en) : o; }
  function buildOrigin() {
    var dest = document.getElementById('dest');
    if (!dest) return;
    var wrap = document.getElementById('titer-origin-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'titer-origin-wrap';
      wrap.innerHTML = '<label for="titer-origin"></label><select id="titer-origin"></select><p class="ptiter-help" id="titer-origin-help"></p>';
      dest.parentNode.parentNode.insertBefore(wrap, dest.parentNode.nextSibling);
      wrap.querySelector('select').addEventListener('change', function (e) {
        origin = e.target.value;
        var go = document.getElementById('go');
        if (go && (document.getElementById('out').innerHTML.trim() || document.getElementById('test').value || document.getElementById('fly').value)) go.click();
      });
    }
    var show = isCond(dest.value);
    wrap.hidden = !show;
    wrap.querySelector('label').textContent = tx('origin');
    wrap.querySelector('#titer-origin-help').textContent = tx('origin_help');
    var sel = wrap.querySelector('select');
    var grp = originGroup(dest.value);
    var html = '<option value="">' + esc(tx('origin_none')) + '</option>';
    ORIGIN_CHOICES[grp].forEach(function (o) { html += '<option value="' + o + '">' + esc(originName(o)) + '</option>'; });
    if (sel.getAttribute('data-grp') !== grp || sel.getAttribute('data-lang') !== lang()) {
      sel.innerHTML = html; sel.setAttribute('data-grp', grp); sel.setAttribute('data-lang', lang());
    }
    if (origin && ORIGIN_CHOICES[grp].indexOf(origin) < 0) origin = '';
    sel.value = origin;
  }
  function extraNotes(code) {
    var out = [];
    if (isCond(code)) {
      if (!origin) out.push(tx('origin_unknown'));
      else if (!titerRequired(code)) out.push(tx('origin_not'));
      else if (code === 'GB') out.push(tx('origin_required_gb'));
      else if (code === 'ES') out.push(tx('origin_required_es'));
      else out.push(tx('origin_required_eu'));
    }
    if (code === 'KR') {
      var testEl = document.getElementById('test');
      var flyEl = document.getElementById('fly');
      if (testEl && flyEl && testEl.value && flyEl.value) {
        var sample = new Date(testEl.value + 'T12:00:00');
        var arrival = new Date(flyEl.value + 'T12:00:00');
        var limit = addMonthsD(sample, 24);
        if (arrival > limit) out.push(tx('kr_24m_over'));
      }
    }
    if (LAB_RECEIPT.indexOf(code) >= 0) out.push(tx('lab_note'));
    return out;
  }
  function renderNotes(code) {
    var out = document.getElementById('out');
    if (!out) return;
    Array.prototype.slice.call(out.querySelectorAll('.ptiter-xnote')).forEach(function (n) { n.parentNode.removeChild(n); });
    var res = out.querySelector('.ptiter-result');
    if (!res || res.classList.contains('ptiter-unverified-dest')) return;
    var notes = extraNotes(code);
    if (!notes.length) return;
    var anchor = res.querySelector('.ptiter-note:not(#issue-check)');
    if (anchor && anchor.parentNode !== res) anchor = null;
    notes.forEach(function (n) {
      var p = document.createElement('p');
      p.className = 'ptiter-note ptiter-xnote';
      p.textContent = n;
      if (anchor) res.insertBefore(p, anchor.nextSibling); else res.appendChild(p);
      anchor = p;
    });
  }

  /* calc info for the inline calculator */
  function calc(code) {
    if (isCond(code)) return { legacy: isLegacy(code), cond: true, name: isLegacy(code) ? LEGACY_CALC[code].name : label(code), wait: 0, titerRequired: titerRequired(code), twoSteps: TWO_STEPS.indexOf(code) >= 0, note: (code !== 'EU' && entry(code) && typeof entry(code).note === 'string') ? trValue(entry(code).note) : '', unverified: false };
    if (isLegacy(code)) return { legacy: true, name: LEGACY_CALC[code].name, wait: LEGACY_CALC[code].wait, unverified: false };
    var e = entry(code);
    if (!e) return null;
    var w = (typeof e.wait === 'number' && isFinite(e.wait)) ? e.wait : 0;
    return { legacy: false, name: label(code), wait: w, note: typeof e.note === 'string' ? trValue(e.note) : '', unverified: destUnverified(code) };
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
    return String(trValue(v));
  }
  function srcLink(url) {
    if (typeof url !== 'string' || !/^https?:\/\//.test(url)) return '';
    var host = url.replace(/^https?:\/\//, '').split('/')[0];
    return ' <a class="ptiter-src" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(t('source')) + ' <span translate="no">' + esc(host) + '</span></a>';
  }
  function phTiterStatus() {
    return "The Philippines does not currently require a rabies titer test to enter. MC 60 (RNATT and Form 1), announced for 1 January 2027, was postponed by BAI on 26 November 2026 for further review; no new date has been announced. Check with BAI before applying for the SPSIC. A transit country or your return destination, such as the USA, may still require a separate titer test.";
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
        if (code === 'PH' && k === 'titer_required') {
          var phL = (document.documentElement.getAttribute('lang') || L).slice(0, 2).toLowerCase();
          var phV = phTiterStatus();
          var phText = phL === 'ko' ? TR[phV].ko : trValue(phV);
          h += '<span class="ptiter-fact-val">' + esc(phText) + '</span>';
        } else {
          h += '<span class="ptiter-fact-val">' + esc(valueText(f)) + '</span>';
        }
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
    try { var q = new URLSearchParams(location.search); if (q.get('origin')) origin = String(q.get('origin')).toUpperCase(); } catch (e) {}
    buildOrigin();
    var ds = document.getElementById('dest');
    if (ds) ds.addEventListener('change', buildOrigin);
    return data;
  });
  window.PPCTiterDest = { ready: ready, isLegacy: isLegacy, has: has, calc: calc, label: label, renderFacts: renderFacts, unverifiedHtml: unverifiedHtml, addOptions: addOptions, lang: lang,
    data: function () { return data; },
    isCond: isCond, getOrigin: getOrigin, setOrigin: setOrigin, titerRequired: titerRequired, entryAfterSample: entryAfterSample, latestSampleFor: latestSampleFor,
    addDays: addDaysD, addMonths: addMonthsD, buildOrigin: buildOrigin, renderNotes: renderNotes, trValue: trValue, tx: tx, originName: originName };
})();
