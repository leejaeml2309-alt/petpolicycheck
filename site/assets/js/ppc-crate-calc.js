/*! PetPolicyCheck · IATA CR1 crate calculator (preview 2026-12-02, presets per blueprint 2026-12-03, true-scale drawings 2026-12-03 c4, v2 pencil cats + harmonious visual ratios + consistent front right margin)
 *  Live A + B/2, C x 2, D calculation, cabin / hold verdict and crate series recommendation.
 *  Airline figures are copied from the verified PetPolicyCheck airline records
 *  (assets/data/planner/airlines.json, airlines/data/compare-airlines.json). Nothing is estimated.
 *  Crate sizes: Petmate Sky Kennel official interior / exterior dimensions (Series 100-700).
 */
(function () {
  'use strict';
  var root = document.getElementById('cc-app');
  if (!root) return;
  var LANG = root.getAttribute('data-lang') || 'en';
  var STR = {
 "en": {
  "anyName": "Any airline",
  "vNeed": "Enter your measurements",
  "vCabin": "Cabin possible",
  "vHold": "Hold / Cargo required",
  "rNoCabin": "{air} accepts no pets in the cabin.",
  "rWOver": "Pet weight {w} is over the {lim} cabin limit (pet + carrier).",
  "rWOk": "Pet weight {w} is within the {lim} cabin limit; the carrier’s weight counts too (pet + carrier).",
  "rWNone": "{air} states no cabin weight limit: the pet must fit the carrier.",
  "rNoWeight": "Enter the pet’s weight to check the cabin weight limit.",
  "rDimOk": "Body size (A {a} · C {c} · D {d}) fits a stated carrier: {dims}.",
  "rDimBad": "Body size (A {a} · C {c} · D {d}) does not fit the largest stated carrier ({dims}).",
  "hNo": "{air} offers no checked-pet option to the general public (see rules below).",
  "hLimited": "{air} restricts checked pets (see rules below).",
  "hOver": "Pet weight alone is over the stated hold limit ({lim}, pet + kennel).",
  "cabinNote": "Cabin travel means a soft-sided under-seat carrier; the gate agent has the final say.",
  "scopeAny": "Reference: 8 kg pet + carrier and a 46 × 28 × 24 cm under-seat carrier (Air France, Lufthansa).",
  "scopeAir": "{air} rules as verified on {d}.",
  "recCustom": "Custom wooden IATA CR1 crate required (larger than Series 700)",
  "series": "Series {n}",
  "intLbl": "Interior",
  "extLbl": "Exterior",
  "exactNote": "With exact IATA D only: Series {n}",
  "bump": "Snub-nosed breed: +1 size for the hold → Series {n}",
  "bumpCustom": "Snub-nosed breed: +1 size for the hold → custom wooden crate",
  "alertBrachy": "Prohibited in checked hold on most airlines: cabin only if weight & under-seat limits are met (or specialized cargo with an oversized crate +1 size).",
  "airBrachy": "{air}: “{txt}”",
  "alertLink": "Snub-nosed breed rules →",
  "dTitleAny": "Reference limits",
  "dAny": "Without an airline we use the two figures shared by Air France and Lufthansa (8 kg pet + carrier; Air France’s 46 × 28 × 24 cm soft carrier). Pick an airline to see its exact cabin and hold rules.",
  "dTitle": "{air}: rules as stated",
  "dCabinW": "Cabin weight",
  "dNoStated": "Not stated",
  "dNoCabin": "No pets in the cabin",
  "dCarrier": "Carrier size",
  "dHold": "Hold / cargo",
  "dBrach": "Snub-nosed breeds",
  "dEn": "Airline wording (English)",
  "dVer": "verified {d}",
  "dSrc": "Official source",
  "dPage": "Our {air} page"
 },
 "es": {
  "anyName": "Cualquier aerolínea",
  "vNeed": "Introduce las medidas",
  "vCabin": "Cabina posible",
  "vHold": "Bodega / carga necesaria",
  "rNoCabin": "{air} no admite mascotas en cabina.",
  "rWOver": "El peso de la mascota ({w}) supera el límite de cabina de {lim} (mascota + transportín).",
  "rWOk": "El peso de la mascota ({w}) está dentro del límite de cabina de {lim}; el peso del transportín también cuenta (mascota + transportín).",
  "rWNone": "{air} no indica límite de peso en cabina: la mascota debe caber en el transportín.",
  "rNoWeight": "Introduce el peso de la mascota para comprobar el límite de peso en cabina.",
  "rDimOk": "Medidas del cuerpo (A {a} · C {c} · D {d}) caben en un transportín indicado: {dims}.",
  "rDimBad": "Medidas del cuerpo (A {a} · C {c} · D {d}) no caben en el transportín indicado más grande ({dims}).",
  "hNo": "{air} no ofrece mascotas facturadas al público general (ver normas abajo).",
  "hLimited": "{air} restringe las mascotas facturadas (ver normas abajo).",
  "hOver": "Solo el peso de la mascota supera el límite de bodega indicado ({lim}, mascota + caja).",
  "cabinNote": "Viajar en cabina significa un transportín blando bajo el asiento; el agente de embarque tiene la última palabra.",
  "scopeAny": "Referencia: 8 kg mascota + transportín y un transportín bajo el asiento de 46 × 28 × 24 cm (Air France, Lufthansa).",
  "scopeAir": "Normas de {air} verificadas el {d}.",
  "recCustom": "Se requiere una caja IATA CR1 de madera a medida (mayor que la serie 700)",
  "series": "Serie {n}",
  "intLbl": "Interior",
  "extLbl": "Exterior",
  "exactNote": "Solo con la D exacta de IATA: serie {n}",
  "bump": "Raza de hocico chato: +1 talla para la bodega → serie {n}",
  "bumpCustom": "Raza de hocico chato: +1 talla para la bodega → caja de madera a medida",
  "alertBrachy": "Prohibido en bodega facturada en la mayoría de aerolíneas: solo cabina si se cumplen los límites de peso y de bajo el asiento (o carga especializada con una caja una talla mayor).",
  "airBrachy": "{air}: «{txt}»",
  "alertLink": "Normas para razas de hocico chato →",
  "dTitleAny": "Límites de referencia",
  "dAny": "Sin aerolínea usamos las dos cifras que comparten Air France y Lufthansa (8 kg mascota + transportín; transportín blando de 46 × 28 × 24 cm de Air France). Elige una aerolínea para ver sus normas exactas de cabina y bodega.",
  "dTitle": "{air}: normas indicadas",
  "dCabinW": "Peso en cabina",
  "dNoStated": "No indicado",
  "dNoCabin": "Sin mascotas en cabina",
  "dCarrier": "Tamaño del transportín",
  "dHold": "Bodega / carga",
  "dBrach": "Razas de hocico chato",
  "dEn": "Texto de la aerolínea (inglés)",
  "dVer": "verificado el {d}",
  "dSrc": "Fuente oficial",
  "dPage": "Nuestra página de {air}"
 },
 "fr": {
  "anyName": "Toute compagnie",
  "vNeed": "Saisissez les mesures",
  "vCabin": "Cabine possible",
  "vHold": "Soute / fret requis",
  "rNoCabin": "{air} n’accepte aucun animal en cabine.",
  "rWOver": "Le poids de l’animal ({w}) dépasse la limite cabine de {lim} (animal + sac).",
  "rWOk": "Le poids de l’animal ({w}) respecte la limite cabine de {lim} ; le poids du sac compte aussi (animal + sac).",
  "rWNone": "{air} n’indique pas de limite de poids en cabine : l’animal doit tenir dans le sac.",
  "rNoWeight": "Saisissez le poids de l’animal pour vérifier la limite de poids en cabine.",
  "rDimOk": "Dimensions du corps (A {a} · C {c} · D {d}) : tient dans un sac indiqué : {dims}.",
  "rDimBad": "Dimensions du corps (A {a} · C {c} · D {d}) : ne tient pas dans le plus grand sac indiqué ({dims}).",
  "hNo": "{air} ne propose pas d’animal en soute au grand public (voir les règles ci-dessous).",
  "hLimited": "{air} restreint les animaux en soute (voir les règles ci-dessous).",
  "hOver": "Le poids de l’animal seul dépasse la limite de soute indiquée ({lim}, animal + caisse).",
  "cabinNote": "Voyager en cabine signifie un sac souple sous le siège ; l’agent d’embarquement a le dernier mot.",
  "scopeAny": "Référence : 8 kg animal + sac et sac sous le siège de 46 × 28 × 24 cm (Air France, Lufthansa).",
  "scopeAir": "Règles {air} vérifiées le {d}.",
  "recCustom": "Caisse IATA CR1 en bois sur mesure requise (plus grande que la série 700)",
  "series": "Série {n}",
  "intLbl": "Intérieur",
  "extLbl": "Extérieur",
  "exactNote": "Avec la seule D IATA exacte : série {n}",
  "bump": "Race à museau écrasé : +1 taille pour la soute → série {n}",
  "bumpCustom": "Race à museau écrasé : +1 taille pour la soute → caisse en bois sur mesure",
  "alertBrachy": "Interdit en soute enregistrée sur la plupart des compagnies : cabine uniquement si les limites de poids et de sac sous le siège sont respectées (ou fret spécialisé avec une caisse surdimensionnée +1 taille).",
  "airBrachy": "{air} : « {txt} »",
  "alertLink": "Règles pour les races à museau écrasé →",
  "dTitleAny": "Limites de référence",
  "dAny": "Sans compagnie, nous utilisons les deux chiffres communs à Air France et Lufthansa (8 kg animal + sac ; sac souple Air France de 46 × 28 × 24 cm). Choisissez une compagnie pour voir ses règles exactes cabine et soute.",
  "dTitle": "{air} : règles déclarées",
  "dCabinW": "Poids en cabine",
  "dNoStated": "Non indiqué",
  "dNoCabin": "Aucun animal en cabine",
  "dCarrier": "Taille du sac",
  "dHold": "Soute / fret",
  "dBrach": "Races à museau écrasé",
  "dEn": "Texte de la compagnie (anglais)",
  "dVer": "vérifié le {d}",
  "dSrc": "Source officielle",
  "dPage": "Notre page {air}"
 },
 "de": {
  "anyName": "Beliebige Airline",
  "vNeed": "Maße eingeben",
  "vCabin": "Kabine möglich",
  "vHold": "Frachtraum / Cargo nötig",
  "rNoCabin": "{air} nimmt keine Tiere in der Kabine mit.",
  "rWOver": "Das Tiergewicht ({w}) liegt über dem Kabinenlimit von {lim} (Tier + Transporter).",
  "rWOk": "Das Tiergewicht ({w}) liegt innerhalb des Kabinenlimits von {lim}; das Gewicht des Transporters zählt mit (Tier + Transporter).",
  "rWNone": "{air} nennt kein Kabinen-Gewichtslimit: das Tier muss in den Transporter passen.",
  "rNoWeight": "Geben Sie das Tiergewicht ein, um das Kabinen-Gewichtslimit zu prüfen.",
  "rDimOk": "Körpermaße (A {a} · C {c} · D {d}) passen in einen genannten Transporter: {dims}.",
  "rDimBad": "Körpermaße (A {a} · C {c} · D {d}) passen nicht in den größten genannten Transporter ({dims}).",
  "hNo": "{air} bietet der Allgemeinheit keine aufgegebenen Tiere an (siehe Regeln unten).",
  "hLimited": "{air} schränkt aufgegebene Tiere ein (siehe Regeln unten).",
  "hOver": "Allein das Tiergewicht liegt über dem genannten Frachtraum-Limit ({lim}, Tier + Box).",
  "cabinNote": "Reisen in der Kabine heißt: weicher Transporter unter dem Sitz; das Bodenpersonal hat das letzte Wort.",
  "scopeAny": "Referenz: 8 kg Tier + Transporter und ein Transporter unter dem Sitz von 46 × 28 × 24 cm (Air France, Lufthansa).",
  "scopeAir": "Regeln von {air}, geprüft am {d}.",
  "recCustom": "Maßgefertigte IATA-CR1-Holzbox nötig (größer als Serie 700)",
  "series": "Serie {n}",
  "intLbl": "Innen",
  "extLbl": "Außen",
  "exactNote": "Nur mit exaktem IATA-D: Serie {n}",
  "bump": "Kurznasige Rasse: +1 Größe für den Frachtraum → Serie {n}",
  "bumpCustom": "Kurznasige Rasse: +1 Größe für den Frachtraum → maßgefertigte Holzbox",
  "alertBrachy": "Bei den meisten Airlines im aufgegebenen Frachtraum verboten: nur Kabine, wenn Gewichts- und Unter-dem-Sitz-Limits erfüllt sind (oder Spezialfracht mit einer um eine Größe größeren Box).",
  "airBrachy": "{air}: „{txt}“",
  "alertLink": "Regeln für kurznasige Rassen →",
  "dTitleAny": "Referenzlimits",
  "dAny": "Ohne Airline nutzen wir die zwei Werte, die Air France und Lufthansa teilen (8 kg Tier + Transporter; weicher Transporter von Air France 46 × 28 × 24 cm). Wählen Sie eine Airline für ihre genauen Kabinen- und Frachtraumregeln.",
  "dTitle": "{air}: Regeln laut Airline",
  "dCabinW": "Kabinengewicht",
  "dNoStated": "Nicht angegeben",
  "dNoCabin": "Keine Tiere in der Kabine",
  "dCarrier": "Transportergröße",
  "dHold": "Frachtraum / Cargo",
  "dBrach": "Kurznasige Rassen",
  "dEn": "Wortlaut der Airline (Englisch)",
  "dVer": "geprüft {d}",
  "dSrc": "Offizielle Quelle",
  "dPage": "Unsere {air}-Seite"
 },
 "it": {
  "anyName": "Qualsiasi compagnia",
  "vNeed": "Inserisci le misure",
  "vCabin": "Cabina possibile",
  "vHold": "Stiva / cargo necessari",
  "rNoCabin": "{air} non accetta animali in cabina.",
  "rWOver": "Il peso dell’animale ({w}) supera il limite cabina di {lim} (animale + trasportino).",
  "rWOk": "Il peso dell’animale ({w}) rientra nel limite cabina di {lim}; conta anche il peso del trasportino (animale + trasportino).",
  "rWNone": "{air} non indica un limite di peso in cabina: l’animale deve stare nel trasportino.",
  "rNoWeight": "Inserisci il peso dell’animale per verificare il limite di peso in cabina.",
  "rDimOk": "Misure del corpo (A {a} · C {c} · D {d}) rientrano in un trasportino indicato: {dims}.",
  "rDimBad": "Misure del corpo (A {a} · C {c} · D {d}) non rientrano nel trasportino indicato più grande ({dims}).",
  "hNo": "{air} non offre animali in stiva al pubblico generale (vedi le regole sotto).",
  "hLimited": "{air} limita gli animali in stiva (vedi le regole sotto).",
  "hOver": "Il solo peso dell’animale supera il limite di stiva indicato ({lim}, animale + gabbia).",
  "cabinNote": "Viaggiare in cabina significa un trasportino morbido sotto il sedile; l’agente al gate ha l’ultima parola.",
  "scopeAny": "Riferimento: 8 kg animale + trasportino e un trasportino sotto il sedile di 46 × 28 × 24 cm (Air France, Lufthansa).",
  "scopeAir": "Regole {air} verificate il {d}.",
  "recCustom": "Serve un trasportino IATA CR1 in legno su misura (oltre la serie 700)",
  "series": "Serie {n}",
  "intLbl": "Interno",
  "extLbl": "Esterno",
  "exactNote": "Con la sola D IATA esatta: serie {n}",
  "bump": "Razza a muso schiacciato: +1 misura per la stiva → serie {n}",
  "bumpCustom": "Razza a muso schiacciato: +1 misura per la stiva → trasportino in legno su misura",
  "alertBrachy": "Vietato in stiva come bagaglio registrato sulla maggior parte delle compagnie: solo cabina se rispetti i limiti di peso e sotto il sedile (o cargo specializzato con un trasportino di una misura più grande).",
  "airBrachy": "{air}: «{txt}»",
  "alertLink": "Regole per le razze a muso schiacciato →",
  "dTitleAny": "Limiti di riferimento",
  "dAny": "Senza compagnia usiamo i due valori condivisi da Air France e Lufthansa (8 kg animale + trasportino; trasportino morbido Air France 46 × 28 × 24 cm). Scegli una compagnia per vedere le sue regole esatte di cabina e stiva.",
  "dTitle": "{air}: regole dichiarate",
  "dCabinW": "Peso in cabina",
  "dNoStated": "Non indicato",
  "dNoCabin": "Nessun animale in cabina",
  "dCarrier": "Misura del trasportino",
  "dHold": "Stiva / cargo",
  "dBrach": "Razze a muso schiacciato",
  "dEn": "Testo della compagnia (inglese)",
  "dVer": "verificato il {d}",
  "dSrc": "Fonte ufficiale",
  "dPage": "La nostra pagina {air}"
 },
 "ja": {
  "anyName": "指定なし",
  "vNeed": "サイズを入力してください",
  "vCabin": "客室OK",
  "vHold": "貨物室 / 貨物が必要",
  "rNoCabin": "{air}は客室でのペット同伴を受け付けていません。",
  "rWOver": "ペットの体重（{w}）が客室の上限 {lim}（ペット + キャリー）を超えています。",
  "rWOk": "ペットの体重（{w}）は客室の上限 {lim} 以内です。キャリー自体の重さも含まれます（ペット + キャリー）。",
  "rWNone": "{air}は客室の重量上限を示していません。ペットがキャリーに収まる必要があります。",
  "rNoWeight": "客室の重量上限を確認するには、ペットの体重を入力してください。",
  "rDimOk": "体のサイズ（A {a} · C {c} · D {d}）は記載のキャリー {dims} に収まります。",
  "rDimBad": "体のサイズ（A {a} · C {c} · D {d}）は記載の最大キャリー（{dims}）に収まりません。",
  "hNo": "{air}は一般の方向けの受託ペットを提供していません（下のルール参照）。",
  "hLimited": "{air}は受託ペットを制限しています（下のルール参照）。",
  "hOver": "ペットの体重だけで、記載の貨物室上限（{lim}、ペット + ケージ）を超えています。",
  "cabinNote": "客室は座席の下に入るソフトキャリーが前提です。最終判断は搭乗口の係員が行います。",
  "scopeAny": "基準：ペット + キャリーで8 kg、座席下の46 × 28 × 24 cmキャリー（エールフランス、ルフトハンザ）。",
  "scopeAir": "{air}のルール（{d}確認）。",
  "recCustom": "特注の木製IATA CR1クレートが必要です（シリーズ700より大きい）",
  "series": "シリーズ {n}",
  "intLbl": "内寸",
  "extLbl": "外寸",
  "exactNote": "IATAのDそのままの場合：シリーズ {n}",
  "bump": "短頭種：貨物室では1サイズ上へ → シリーズ {n}",
  "bumpCustom": "短頭種：貨物室では1サイズ上へ → 特注の木製クレート",
  "alertBrachy": "ほとんどの航空会社で受託の貨物室は不可：重量と座席下の条件を満たす場合のみ客室（または1サイズ大きいクレートでの専門貨物）。",
  "airBrachy": "{air}：「{txt}」",
  "alertLink": "短頭種のルール →",
  "dTitleAny": "基準の上限",
  "dAny": "航空会社を選ばない場合は、エールフランスとルフトハンザに共通する2つの数値（ペット + キャリーで8 kg、エールフランスのソフトキャリー46 × 28 × 24 cm）を使います。航空会社を選ぶと客室・貨物室の正確なルールを表示します。",
  "dTitle": "{air}：記載されたルール",
  "dCabinW": "客室の重量",
  "dNoStated": "記載なし",
  "dNoCabin": "客室でのペット同伴不可",
  "dCarrier": "キャリーのサイズ",
  "dHold": "貨物室 / 貨物",
  "dBrach": "短頭種",
  "dEn": "航空会社の記載（英語）",
  "dVer": "{d} 確認",
  "dSrc": "公式情報",
  "dPage": "当サイトの{air}ページ"
 }
};
  var S = STR[LANG] || STR.en;
  var PATHS = {"en": {"snub": "/airlines/snub-nosed-breeds.html", "air": "/airlines/", "cmp": "/airlines/compare/"}, "es": {"snub": "/es/airlines/snub-nosed-breeds.html", "air": "/es/airlines/", "cmp": "/es/airlines/compare/"}, "fr": {"snub": "/fr/airlines/snub-nosed-breeds.html", "air": "/fr/airlines/", "cmp": "/fr/airlines/compare/"}, "de": {"snub": "/de/airlines/snub-nosed-breeds.html", "air": "/de/airlines/", "cmp": "/de/airlines/compare/"}, "it": {"snub": "/it/airlines/snub-nosed-breeds.html", "air": "/it/airlines/", "cmp": "/it/airlines/compare/"}, "ja": {"snub": "/ja/airlines/snub-nosed-breeds.html", "air": "/ja/airlines/", "cmp": "/ja/airlines/compare/"}};
  var P = PATHS[LANG] || PATHS.en;
  var IN = 2.54, LB = 0.45359237;

  /* ---- verified airline data (verbatim "as stated" strings, English) ---- */
  var AIR = {
    'air-france': { name: 'Air France', ver: '2026-10-22', cab: 1, kg: 8, kgTxt: '8 kg (17.64 lb) pet + carrier in cabin',
      dims: [[46, 28, 24]], dimTxt: 'Soft-sided bag, max 46 x 28 x 24 cm (per Air France\u2019s official cabin checklist PDF, Oct 2025)',
      hold: 'yes', holdKg: 75, holdTxt: 'Yes: pets over 8 kg and up to 75 kg with carrier travel in the hold (subject to availability).',
      brach: null, src: 'https://wwws.airfrance.us/information/passagers/voyager-avec-son-animal-chien-chat' },
    'delta': { name: 'Delta', ver: '2026-10-22', cab: 1, kg: null, kgTxt: 'Check with airline',
      dims: [[18 * IN, 11 * IN, 11 * IN]], dimTxt: 'Depends on aircraft under-seat space; Delta recommends a soft-sided kennel of max 18 x 11 x 11 in, which fits most aircraft',
      hold: 'no', holdKg: null, holdTxt: 'No checked pets for the general public. Delta Cargo ships pets only for active U.S. Military or U.S. State Department Foreign Service personnel with permanent change of station orders (until further notice).',
      brach: 'Brachycephalic (snub-nosed) dogs, cats and their mixes are not permitted in cargo (per Delta\u2019s Shipping Your Pet page).', src: 'https://www.delta.com/us/en/pet-travel/overview' },
    'united': { name: 'United', ver: '2026-10-22', cab: 1, kg: null, kgTxt: 'No weight limit (United states there are no weight or breed limitations; pet must fit the carrier)',
      dims: [[17.5 * IN, 12 * IN, 9 * IN], [18 * IN, 11 * IN, 11 * IN]], dimTxt: 'Hard-sided: 9 x 17.5 x 12 in (22 x 44 x 30 cm); soft-sided: 11 x 18 x 11 in (27 x 45 x 27 cm); max 10 in tall on Boeing 737 MAX',
      hold: 'no', holdKg: null, holdTxt: 'PetSafe checked-pet program ended. Pets fly in cargo only with certain active-duty military or State Department employees.',
      brach: null, src: 'https://www.united.com/en/us/fly/travel/animals.html' },
    'american': { name: 'American Airlines', ver: '2026-10-22', cab: 1, kg: null, kgTxt: 'No general in-cabin limit stated (20 lb (9.07 kg) pet + carrier on A321T premium cabins)',
      dims: [[18 * IN, 11 * IN, 11 * IN], [19 * IN, 13 * IN, 9 * IN], [16 * IN, 12 * IN, 8 * IN]], dimTxt: 'Soft-sided (recommended): 18 x 11 x 11 in (46 x 28 x 28 cm); hard-sided mainline: 19 x 13 x 9 in; hard-sided American Eagle: 16 x 12 x 8 in',
      hold: 'limited', holdKg: 45, holdTxt: 'Checked pets only for active-duty U.S. Military and State Department Foreign Service on official orders. Others: American Airlines Cargo (PetEmbark). Checked kennel max 100 lb (45 kg) combined.',
      brach: 'Checked: brachycephalic cats (e.g. Burmese, Persian, Himalayan, Exotic Shorthair) and brachycephalic dogs (e.g. Boxer, Bulldog, Pug, Shih Tzu, Pit Bull, Mastiff, and more).', src: 'https://www.aa.com/i18n/travel-info/special-assistance/pets.jsp' },
    'lufthansa': { name: 'Lufthansa', ver: '2026-10-22', cab: 1, kg: 8, kgTxt: '8 kg pet + carrier in cabin',
      dims: [[55, 40, 23]], dimTxt: 'Soft-sided, 55 x 40 x 23 cm (22 x 16 x 9 in), 118 cm total',
      hold: 'yes', holdKg: null, holdTxt: 'Yes: dogs and cats over 8 kg as excess baggage in the air-conditioned hold; other animals via Lufthansa Cargo.',
      brach: 'Special rules for snub-nosed breeds (see Lufthansa\u2019s dedicated pages).', src: 'https://www.lufthansa.com/us/en/travelling-with-animals' },
    'ana': { name: 'ANA', ver: '2026-11-07', cab: 0, kg: null, kgTxt: 'Not applicable \u2014 no cabin pets',
      dims: [], dimTxt: 'Not applicable \u2014 no cabin pets',
      hold: 'yes', holdKg: null, holdTxt: 'Yes: as checked baggage in the hold, ANA-operated + ANA flight number only (not partner-code bookings)',
      brach: null, src: 'https://www.ana.co.jp/en/jp/guide/reservation/support/international/pets/' },
    'jal': { name: 'JAL', ver: '2026-11-07', cab: 0, kg: null, kgTxt: 'Not applicable \u2014 no cabin pets',
      dims: [], dimTxt: 'IATA-compliant hard crate for the hold; rental M 32 \u00d7 32 \u00d7 39 cm / L 45 \u00d7 45 \u00d7 41 cm',
      hold: 'yes', holdKg: null, holdTxt: 'Yes: dogs, cats, small birds, rabbits, ferrets, hamsters, marmots, squirrels, chinchillas; IATA-compliant hard crate; rental crates M 32x32x39 cm (7.4 kg) and L 45x45x41 cm (11.5 kg), reserve up to 4 days before',
      brach: 'French Bulldogs and Bulldogs not accepted on any flight. JAL Cargo (unaccompanied) refuses 23 breeds incl. pug, shih tzu, boxer, Boston terrier, pit bull etc.', src: 'https://www.jal.co.jp/jp/en/inter/support/pet/' },
    'british-airways': { name: 'British Airways', ver: '2026-10-22', cab: 0, kg: null, kgTxt: 'Not applicable: BA carries no pets in the cabin',
      dims: [], dimTxt: 'Not applicable: BA carries no pets in the cabin',
      hold: 'yes', holdKg: null, holdTxt: 'Pets travel in the hold, arranged by partners: PetAir UK (from the UK) or IAG Cargo (to the UK).',
      brach: null, src: 'https://www.britishairways.com/content/information/travel-assistance/travelling-with-pets' },
    'air-canada': { name: 'Air Canada', ver: '2026-10-22', cab: 1, kg: null, kgTxt: null,
      dims: [[43, 40, 20], [55, 40, 27], [41, 21, 28]], dimTxt: 'Soft-sided only. Most mainline jets: 43 x 40 x 20 cm (17 x 16 x 8 in) L x W x H; Dash 8-400/E175/CRJ900: 55 x 40 x 27 cm; widebody Business Class: 41 x 21 x 28 cm',
      hold: 'yes', holdKg: 45, holdTxt: 'Baggage compartment: up to 45 kg (100 lb) pet + kennel; max 292 cm (115 in) linear',
      brach: 'Short/snub-nosed (brachycephalic) dog breeds cannot travel in the baggage compartment', src: 'https://www.aircanada.com/ca/en/aco/home/plan/special-assistance/pets.html' }
  };
  var ANY = { name: S.anyName, cab: 1, kg: 8, dims: [[46, 28, 24]], hold: 'yes', any: 1 };

  /* ---- crate series (Petmate Sky Kennel, official inches; cm derived) ---- */
  var SERIES = [
    { n: 100, i: [18.75, 13.5, 14.5], e: [21, 16, 15] },
    { n: 200, i: [24.25, 18.25, 19.5], e: [28, 20.5, 21.5] },
    { n: 300, i: [29.5, 19.75, 23.5], e: [32, 22.5, 24] },
    { n: 400, i: [32.5, 22, 26], e: [36, 25, 27] },
    { n: 500, i: [36.25, 24.75, 28.8], e: [40, 27, 30] },
    { n: 700, i: [44, 29, 32.5], e: [48, 32, 35] }
  ];
  /* 3 Dec 2026: one preset per drawing (Marc's drawings); art = which drawing pair is shown */
  var PRESETS = {
    shihtzu: { sp: 'dog', art: 'shihtzu', kg: 6, A: 40, B: 13, C: 15, D: 25, brachy: true },
    meddog: { sp: 'dog', art: 'meddog', kg: 14, A: 60, B: 22, C: 22, D: 42 },
    husky: { sp: 'dog', art: 'husky', kg: 26, A: 85, B: 32, C: 26, D: 60 },
    smallcat: { sp: 'cat', art: 'smallcat', kg: 4, A: 38, B: 14, C: 11, D: 23 },
    bengal: { sp: 'cat', art: 'bengal', kg: 7, A: 48, B: 18, C: 14, D: 29 },
    mainecoon: { sp: 'cat', art: 'mainecoon', kg: 9.5, A: 58, B: 22, C: 19, D: 36 }
  };

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tpl(s, v) { Object.keys(v || {}).forEach(function (k) { s = s.split('{' + k + '}').join(v[k]); }); return s; }
  function num(v) { if (v === '' || v === null || v === undefined) return null; var n = parseFloat(String(v).replace(',', '.')); return isFinite(n) && n >= 0 ? n : null; }
  function r1(x) { return Math.round(x * 10) / 10; }
  function nf(x) { var s = String(r1(x)); return s; }

  var st = { sp: 'dog', art: 'meddog', imp: false, air: 'any', brachy: false };
  var el = {
    A: $('#cc-A'), B: $('#cc-B'), C: $('#cc-C'), D: $('#cc-D'), kg: $('#cc-weight'),
    wl: $('#cc-wlbl'), air: $('#cc-airline'), br: $('#cc-brachy'), svg: $('#cc-svg')
  };
  var FIELDS = ['A', 'B', 'C', 'D'];

  /* 3 Dec 2026 (c2): Marc's own 12 drawings (assets/img/crate-refs/*.png, light-line on transparent) drawn at true scale.
   * One cm->px scale per species (largest preset fills the frame), shared ground line, profile + front at the same height.
   * Landmarks are normalized (0..1) positions measured on each processed PNG:
   *   profile: nx/ny nose tip, tx/ty tail base, ex/ey elbow, hy head top (ear tips), py paw line
   *   front:   lx/rx widest shoulders, sy shoulder height, hy head top, py paw line */
  var ART = {
    smallcat: { p: { w: 1271, h: 720, nx: .012, ny: .265, tx: .685, ty: .385, ex: .250, ey: .660, hy: .022, py: .955 }, f: { w: 306, h: 720, lx: .09, rx: .91, sy: .42, hy: .020, py: .965 } },
    bengal: { p: { w: 1321, h: 720, nx: .012, ny: .25, tx: .695, ty: .40, ex: .235, ey: .675, hy: .020, py: .945 }, f: { w: 280, h: 720, lx: .12, rx: .88, sy: .42, hy: .018, py: .960 } },
    mainecoon: { p: { w: 1153, h: 720, nx: .022, ny: .26, tx: .70, ty: .45, ex: .28, ey: .70, hy: .015, py: .950 }, f: { w: 335, h: 720, lx: .08, rx: .92, sy: .48, hy: .015, py: .960 } },
    shihtzu: { p: { w: 897, h: 720, nx: .04, ny: .22, tx: .72, ty: .35, ex: .40, ey: .74, hy: .031, py: .965 }, f: { w: 459, h: 720, lx: .12, rx: .88, sy: .45, hy: .025, py: .97 } },
    meddog: { p: { w: 1110, h: 720, nx: .012, ny: .17, tx: .80, ty: .33, ex: .36, ey: .64, hy: .015, py: .965 }, f: { w: 355, h: 720, lx: .12, rx: .90, sy: .45, hy: .010, py: .98 } },
    husky: { p: { w: 754, h: 720, nx: .03, ny: .25, tx: .73, ty: .37, ex: .40, ey: .65, hy: .013, py: .975 }, f: { w: 285, h: 720, lx: .10, rx: .89, sy: .50, hy: .010, py: .98 } }
  };
  var ART_V = '20261203c5';
  var FIG = { G: 640, X0: 95, X1: 944, GAP: 28, HMAX: 520, HMIN: 110 }; /* X1 inset so every front view keeps a generous, consistent right margin */
  /* Harmonious visual scale (3 Dec 2026 c3): a smooth quadratic of D that hits
     the target preset ratios — cats 74 / 87 / 100 %, dogs 62 / 80 / 100 % —
     so small breeds stay clearly smaller than medium/large without looking lost.
     The largest preset of each species still fills the frame. Manual A/B/C/D edits stay smooth. */
  var VISQ = {
    cat: { a: 0.0828571429, b: 0.0340476190, c: -0.0002380952 },
    dog: { a: 0.3709803922, b: 0.0095873016, c:  0.0000149393 }
  };
  function visRatio(sp, Dcm) {
    var q = VISQ[sp], r = q.a + q.b * Dcm + q.c * Dcm * Dcm;
    return r;
  }
  var SCALE = {};
  ['cat', 'dog'].forEach(function (sp) {
    var best = FIG.HMAX;
    Object.keys(PRESETS).forEach(function (k) {
      var p = PRESETS[k], a = ART[k]; if (p.sp !== sp || !a) return;
      var hp = a.p.py - a.p.hy, hf = a.f.py - a.f.hy;
      var wTot = (a.p.w / a.p.h) / hp + (a.f.w / a.f.h) / hf;
      var fit = (FIG.X1 - FIG.X0 - FIG.GAP) / (wTot * visRatio(sp, p.D));
      best = Math.min(best, fit);
    });
    SCALE[sp] = best;
  });
  var SVGNS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs, parent) { var n = document.createElementNS(SVGNS, tag); Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); }); if (parent) parent.appendChild(n); return n; }
  var figEl = $('.cc-fig', root), artP = $('.cc-art-p', root), artF = $('.cc-art-f', root), dimsG = $('#cc-dims', root), tbEl = $('#cc-tb', root);
  var D_ = {};
  if (dimsG) {
    D_.floor = sv('line', { 'class': 'cc-floorl' }, sv('g', { 'class': 'cc-floor' }, dimsG));
    ['A', 'B', 'C', 'D'].forEach(function (k) {
      var o = D_[k] = {};
      o.e1 = sv('line', { 'class': 'cc-ext' }, dimsG); o.e2 = sv('line', { 'class': 'cc-ext' }, dimsG);
      var g = sv('g', { 'class': 'cc-dim', 'data-dim': k }, dimsG);
      o.ln = sv('line', {}, g); o.ah = sv('path', { 'class': 'cc-ah' }, g);
      var lg = sv('g', { 'class': 'cc-lab' }, dimsG);
      o.c = sv('circle', { r: 20 }, lg); o.t = sv('text', { 'text-anchor': 'middle' }, lg); o.t.textContent = k;
      o.v = sv('text', { 'class': 'cc-val', 'data-val': k }, dimsG);
    });
  }
  function f1(x) { return (Math.round(x * 10) / 10).toFixed(1); }
  function L(n, x1, y1, x2, y2) { n.setAttribute('x1', f1(x1)); n.setAttribute('y1', f1(y1)); n.setAttribute('x2', f1(x2)); n.setAttribute('y2', f1(y2)); }
  function T(n, x, y, anchor) { n.setAttribute('x', f1(x)); n.setAttribute('y', f1(y)); if (anchor) n.setAttribute('text-anchor', anchor); }
  function vArrow(o, x, yTop, yBot) {
    L(o.ln, x, yTop, x, yBot);
    o.ah.setAttribute('d', 'M' + f1(x) + ',' + f1(yTop) + ' l-5.5,12 h11 z M' + f1(x) + ',' + f1(yBot) + ' l-5.5,-12 h11 z');
  }
  function hArrow(o, x1, x2, y) {
    L(o.ln, x1, y, x2, y);
    o.ah.setAttribute('d', 'M' + f1(x1) + ',' + f1(y) + ' l12,-5.5 v11 z M' + f1(x2) + ',' + f1(y) + ' l-12,-5.5 v11 z');
  }
  function lab(o, x, y) { o.c.setAttribute('cx', f1(x)); o.c.setAttribute('cy', f1(y)); T(o.t, x, y + 8); }
  function place(img, x, y, w) {
    img.style.left = (x / 10) + '%'; img.style.top = (y / 7.5) + '%'; img.style.width = (w / 10) + '%';
  }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function setArt(key) {
    if (!artP || !artF) return;
    var a = ART[key]; if (!a) return;
    var ps = '/assets/img/crate-refs/' + key + '-profile.png?v=' + ART_V, fs = '/assets/img/crate-refs/' + key + '-front.png?v=' + ART_V;
    if (artP.getAttribute('src') !== ps) { artP.setAttribute('width', a.p.w); artP.setAttribute('height', a.p.h); artP.setAttribute('src', ps); }
    if (artF.getAttribute('src') !== fs) { artF.setAttribute('width', a.f.w); artF.setAttribute('height', a.f.h); artF.setAttribute('src', fs); }
    artP.setAttribute('data-art', key); artF.setAttribute('data-art', key);
  }
  function preload(sp) {
    Object.keys(PRESETS).forEach(function (k) { if (PRESETS[k].sp === sp) ['profile', 'front'].forEach(function (v) { var i = new Image(); i.src = '/assets/img/crate-refs/' + k + '-' + v + '.png?v=' + ART_V; }); });
  }
  /* Draws the current art at true scale and anchors A/B/C/D on the drawing's landmarks. */
  function layoutFig(v) {
    if (!dimsG || !ART[st.art]) return;
    var key = st.art, a = ART[key], p = PRESETS[key], G = FIG.G;
    var Dcm = v.D !== null && v.D > 0 ? v.D : p.D;
    var span = clamp(visRatio(p.sp, Dcm) * SCALE[p.sp], FIG.HMIN, FIG.HMAX);
    var hp = a.p.py - a.p.hy, hf = a.f.py - a.f.hy;
    var pH = span / hp, pW = pH * a.p.w / a.p.h, fH = span / hf, fW = fH * a.f.w / a.f.h;
    var room = FIG.X1 - FIG.X0 - FIG.GAP;
    if (pW + fW > room) { var k2 = room / (pW + fW); span *= k2; pH *= k2; pW *= k2; fH *= k2; fW *= k2; }
    var pX = FIG.X0, pY = G - a.p.py * pH, fX = FIG.X1 - fW, fY = G - a.f.py * fH;
    place(artP, pX, pY, pW); place(artF, fX, fY, fW);
    if (figEl) figEl.setAttribute('data-span', f1(span));
    var top = G - span;
    L(D_.floor, 70, G, 975, G);
    /* D: ground -> top of head / ear tips */
    var dx = 55, hx = pX + pW * 0.12;
    L(D_.D.e1, hx, top, dx - 8, top); L(D_.D.e2, dx - 8, G, dx + 30, G);
    vArrow(D_.D, dx, top, G); lab(D_.D, dx, (top + G) / 2);
    T(D_.D.v, dx + 26, (top + G) / 2 + 52, 'start');
    /* A: nose tip -> base of tail (stretches with the typed value) */
    var rA = clamp(v.A !== null && p.A ? v.A / p.A : 1, 0.5, 1.6);
    var nX = pX + a.p.nx * pW, nY = pY + a.p.ny * pH, tX = pX + a.p.tx * pW, tY = pY + a.p.ty * pH;
    var aEnd = clamp(nX + (tX - nX) * rA, nX + 60, fX - 12), aY = G + 46;
    L(D_.A.e1, nX, nY, nX, aY + 12); L(D_.A.e2, aEnd, tY, aEnd, aY + 12);
    hArrow(D_.A, nX, aEnd, aY); var am = (nX + aEnd) / 2; lab(D_.A, am, aY);
    T(D_.A.v, am, aY + 42, 'middle');
    /* B: ground -> elbow */
    var rB = clamp(v.B !== null && p.B ? v.B / p.B : 1, 0.5, 1.6);
    var eX = pX + a.p.ex * pW, eY0 = pY + a.p.ey * pH, eY = clamp(G - (G - eY0) * rB, top + 30, G - 40);
    L(D_.B.e1, eX - 28, eY, eX + 4, eY); L(D_.B.e2, eX, G, eX, G);
    vArrow(D_.B, eX, eY, G); lab(D_.B, eX, (eY + G) / 2);
    T(D_.B.v, eX + 26, (eY + G) / 2 + 7, 'start');
    /* C: shoulder width, front view (centred, stretches with the typed value) */
    var rC = clamp(v.C !== null && p.C ? v.C / p.C : 1, 0.5, 1.6);
    var lX = fX + a.f.lx * fW, rX = fX + a.f.rx * fW, cMid = (lX + rX) / 2, half = (rX - lX) / 2 * rC;
    var c1 = clamp(cMid - half, fX - 10, 990), c2 = clamp(cMid + half, c1 + 30, 992), sY = fY + a.f.sy * fH;
    var cY = Math.max(top - 34, 64);
    L(D_.C.e1, c1, sY, c1, cY - 10); L(D_.C.e2, c2, sY, c2, cY - 10);
    hArrow(D_.C, c1, c2, cY); lab(D_.C, (c1 + c2) / 2, cY);
    T(D_.C.v, (c1 + c2) / 2, cY - 28, 'middle');
    if (tbEl) T(tbEl, fX + fW / 2, G + 34, 'middle');
  }

  function lenU() { return st.imp ? 'in' : 'cm'; }
  function wU() { return st.imp ? 'lb' : 'kg'; }
  function toCm(v) { return v === null ? null : (st.imp ? v * IN : v); }
  function toKg(v) { return v === null ? null : (st.imp ? v * LB : v); }
  function showLen(cm) { return st.imp ? nf(cm / IN) + ' in' : nf(cm) + ' cm'; }
  function bothLen(cm) { return nf(cm) + ' cm \u00b7 ' + nf(cm / IN) + ' in'; }
  function showKg(kg) { return st.imp ? nf(kg / LB) + ' lb' : nf(kg) + ' kg'; }
  function dimTriple(a) { return a.map(function (x) { return nf(x); }).join(' \u00d7 '); }
  function dimTripleIn(a) { return a.map(function (x) { return nf(x / IN); }).join(' \u00d7 '); }
  function crateShow(a) { return st.imp ? a.map(function (x) { return nf(x); }).join(' \u00d7 ') + ' in' : a.map(function (x) { return Math.round(x * IN); }).join(' \u00d7 ') + ' cm'; }
  function dimsShow(a) { return st.imp ? dimTripleIn(a) + ' in' : dimTriple(a) + ' cm'; }

  /* A field set by a preset or a unit switch keeps its exact metric value until the visitor edits it (no cm -> in -> cm drift). */
  function setField(k, canon, isW) {
    var node = isW ? el.kg : el[k];
    node.value = nf(isW ? (st.imp ? canon / LB : canon) : (st.imp ? canon / IN : canon));
    node.setAttribute('data-canon', canon); node.setAttribute('data-shown', node.value);
  }
  function readField(node, conv) {
    var c = node.getAttribute('data-canon');
    if (c !== null && node.getAttribute('data-shown') === node.value) return parseFloat(c);
    return conv(num(node.value));
  }
  function readInputs() {
    var o = {};
    FIELDS.forEach(function (k) { o[k] = readField(el[k], toCm); });
    o.kg = readField(el.kg, toKg);
    return o;
  }

  function seriesFits(s, L, W, H) {
    var i = s.i.map(function (x) { return x * IN; });
    return i[0] >= L - 1e-9 && i[1] >= W - 1e-9 && i[2] >= H - 1e-9;
  }
  function pickSeries(L, W, H) {
    for (var k = 0; k < SERIES.length; k++) if (seriesFits(SERIES[k], L, W, H)) return k;
    return -1;
  }

  function cabinCheck(a, v) {
    /* returns {ok, reasons[]} */
    var R = [];
    if (!a.cab) { R.push(tpl(S.rNoCabin, { air: a.name })); return { ok: false, reasons: R }; }
    var ok = true;
    if (a.kg !== null && a.kg !== undefined) {
      if (v.kg === null) { ok = false; }
      else if (v.kg > a.kg) { ok = false; R.push(tpl(S.rWOver, { w: showKg(v.kg), lim: showKg(a.kg) })); }
      else R.push(tpl(S.rWOk, { w: showKg(v.kg), lim: showKg(a.kg) }));
    } else R.push(tpl(S.rWNone, { air: a.name }));
    if (a.dims && a.dims.length && v.A !== null && v.C !== null && v.D !== null) {
      var fit = a.dims.some(function (d) { return v.A <= d[0] + 1e-9 && v.C <= d[1] + 1e-9 && v.D <= d[2] + 1e-9; });
      var big = a.dims.slice().sort(function (x, y) { return y[0] * y[1] * y[2] - x[0] * x[1] * x[2]; })[0];
      var body = { a: showLen(v.A), c: showLen(v.C), d: showLen(v.D), dims: dimsShow(fit ? (a.dims.filter(function (d) { return v.A <= d[0] + 1e-9 && v.C <= d[1] + 1e-9 && v.D <= d[2] + 1e-9; })[0]) : big) };
      if (fit) R.push(tpl(S.rDimOk, body)); else { ok = false; R.push(tpl(S.rDimBad, body)); }
    }
    return { ok: ok, reasons: R };
  }

  function render() {
    var v = readInputs();
    var a = st.air === 'any' ? ANY : AIR[st.air];
    var complete = v.A !== null && v.B !== null && v.C !== null && v.D !== null;
    var badge = $('#cc-badge'), reason = $('#cc-reason');
    /* IATA LAR CR1: L = A + 1/2 B, W = C x 2, H = D + bedding (default 5 cm, same as the Desk); snub-nosed +10%. */
    var bed = 5, kMul = st.brachy ? 1.1 : 1;
    function up1(x){ return Math.ceil(x * 10 - 1e-9) / 10; }
    var Lm = complete ? up1((v.A + v.B / 2) * kMul) : null, Wm = complete ? up1(v.C * 2 * kMul) : null, Hm = complete ? up1((v.D + bed) * kMul) : null;

    /* tiles */
    function tile(id, cm) {
      var x = $('#' + id + '-v'), y = $('#' + id + '-s');
      if (cm === null) { x.textContent = '\u2014'; y.textContent = ''; return; }
      x.textContent = showLen(cm);
      y.textContent = st.imp ? nf(cm) + ' cm' : nf(cm / IN) + ' in';
    }
    tile('cc-L', Lm); tile('cc-Wd', Wm); tile('cc-Hd', Hm);
    var buf = $('#cc-buf-v');
    buf.textContent = Hm === null ? '\u2014' : (st.imp ? nf(Hm / IN) + ' in (' + nf(Hm) + ' cm)' : nf(Hm) + ' cm (' + nf(Hm / IN) + ' in)');

    /* diagram values */
    var vals = { A: v.A, B: v.B, C: v.C, D: v.D };
    layoutFig(vals);
    $$('[data-val]', el.svg).forEach(function (t) { var k = t.getAttribute('data-val'); t.textContent = vals[k] === null ? '' : showLen(vals[k]); });

    /* verdict */
    var cc = complete ? cabinCheck(a, v) : { ok: false, reasons: [] };
    var cabinOK = complete && cc.ok;
    badge.className = 'cc-badge ' + (!complete ? 'is-wait' : cabinOK ? 'is-cabin' : 'is-hold');
    badge.textContent = !complete ? S.vNeed : cabinOK ? S.vCabin : S.vHold;
    var lines = cc.reasons.slice();
    if (complete && !cabinOK && a.cab && a.kg !== null && v.kg === null) lines.unshift(S.rNoWeight);
    if (complete && !cabinOK && !a.any) {
      if (a.hold === 'no') lines.push(tpl(S.hNo, { air: a.name }));
      else if (a.hold === 'limited') lines.push(tpl(S.hLimited, { air: a.name }));
      if (a.holdKg && v.kg !== null && v.kg > a.holdKg) lines.push(tpl(S.hOver, { lim: showKg(a.holdKg) }));
    }
    if (complete && cabinOK) lines.push(S.cabinNote);
    reason.innerHTML = lines.map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('');
    $('#cc-scope').textContent = a.any ? S.scopeAny : tpl(S.scopeAir, { air: a.name, d: a.ver });

    /* recommended crate */
    var rec = $('#cc-rec'), recd = $('#cc-recd'), bump = $('#cc-bump');
    var k = complete ? pickSeries(Lm, Wm, Hm) : -1;
    var kExact = k;
    $$('#cc-table tbody tr').forEach(function (tr) { tr.classList.remove('is-rec', 'is-bump'); });
    bump.textContent = '';
    if (!complete) { rec.textContent = '\u2014'; recd.textContent = ''; }
    else if (k < 0) { rec.textContent = S.recCustom; recd.textContent = ''; }
    else {
      var s = SERIES[k];
      rec.textContent = tpl(S.series, { n: s.n });
      recd.innerHTML = '<span>' + esc(S.intLbl) + ' ' + esc(crateShow(s.i)) + '</span><span>' + esc(S.extLbl) + ' ' + esc(crateShow(s.e)) + '</span>';
      var tr = $('#cc-table tr[data-series="' + s.n + '"]'); if (tr) tr.classList.add('is-rec');
    }
    if (complete && kExact >= 0 && k >= 0 && kExact !== k) bump.innerHTML = '<span>' + esc(tpl(S.exactNote, { n: SERIES[kExact].n })) + '</span>';
    var showBump = false; /* snub-nosed +10% is already in L/W/H (IATA CR1); do not also bump a series */
    if (showBump) {
      var k2 = k < 0 ? -1 : k + 1;
      var msg;
      if (k < 0 || k2 >= SERIES.length) msg = S.bumpCustom;
      else { msg = tpl(S.bump, { n: SERIES[k2].n }); var t2 = $('#cc-table tr[data-series="' + SERIES[k2].n + '"]'); if (t2) t2.classList.add('is-bump'); }
      bump.innerHTML += '<span class="cc-bump">' + esc(msg) + '</span>';
    }

    /* brachycephalic alert */
    var al = $('#cc-alert');
    if (st.brachy) {
      var h = '<strong>' + esc(S.alertBrachy) + '</strong>';
      if (a.brach) h += '<em>' + esc(tpl(S.airBrachy, { air: a.name, txt: a.brach })) + '</em>';
      h += ' <a href="' + P.snub + '">' + esc(S.alertLink) + '</a>';
      al.innerHTML = h; al.hidden = false;
    } else { al.hidden = true; al.innerHTML = ''; }

    /* airline detail */
    var det = $('#cc-detail');
    if (a.any) {
      det.innerHTML = '<h3>' + esc(S.dTitleAny) + '</h3><p>' + esc(S.dAny) + '</p>';
    } else {
      var rows = [];
      rows.push([S.dCabinW, a.cab ? (a.kgTxt || S.dNoStated) : S.dNoCabin, 1]);
      if (a.cab || a.dims.length || a.dimTxt) rows.push([S.dCarrier, a.dimTxt, 1]);
      rows.push([S.dHold, a.holdTxt, 1]);
      if (a.brach) rows.push([S.dBrach, a.brach, 1]);
      det.innerHTML = '<h3>' + esc(tpl(S.dTitle, { air: a.name })) + '</h3><dl>' +
        rows.map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd lang="en">' + esc(r[1]) + '</dd>'; }).join('') + '</dl>' +
        '<p class="cc-det-foot">' + esc(S.dEn) + ' \u00b7 ' + esc(tpl(S.dVer, { d: a.ver })) + ' \u00b7 <a href="' + esc(a.src) + '" target="_blank" rel="noopener">' + esc(S.dSrc) + '</a> \u00b7 <a href="' + P.air + st.air + '.html">' + esc(tpl(S.dPage, { air: a.name })) + '</a></p>';
    }

    /* link to the comparator (existing params: a,u,L,W,H,wt,wu) */
    var cmp = $('#cc-cmp');
    if (cmp) {
      var slugs = []; if (st.air !== 'any') slugs.push(st.air);
      ['delta', 'air-france', 'united'].forEach(function (s2) { if (slugs.length < 3 && slugs.indexOf(s2) < 0) slugs.push(s2); });
      var q = ['a=' + slugs.join(','), 'u=' + (st.imp ? 'in' : 'cm')];
      if (complete) {
        var dims = cabinOK ? [v.A, v.C, v.D] : [Lm, Wm, Hm];
        ['L', 'W', 'H'].forEach(function (key, i) { q.push(key + '=' + r1(st.imp ? dims[i] / IN : dims[i])); });
      }
      if (v.kg !== null) { q.push('wt=' + r1(st.imp ? v.kg / LB : v.kg)); q.push('wu=' + wU()); }
      q.push('pet=' + st.sp); q.push('mode=' + (cabinOK ? 'cabin' : 'hold'));
      cmp.href = P.cmp + '?' + q.join('&');
    }
    root.setAttribute('data-verdict', !complete ? 'wait' : cabinOK ? 'cabin' : 'hold');
  }

  function setUnits(imp) {
    if (imp === st.imp) return;
    var v = readInputs();
    st.imp = imp;
    FIELDS.forEach(function (k) { if (v[k] !== null) setField(k, v[k], false); });
    if (v.kg !== null) setField('kg', v.kg, true);
    paintToggles();
  }
  function paintToggles() {
    $$('button[data-species]').forEach(function (b) { var on = b.getAttribute('data-species') === st.sp; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    $$('[data-units]').forEach(function (b) { var on = (b.getAttribute('data-units') === 'imperial') === st.imp; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    el.wl.textContent = wU();
    $$('.cc-u', root).forEach(function (u) { u.textContent = lenU(); });
    root.classList.toggle('is-cat', st.sp === 'cat');
    el.svg.setAttribute('data-species', st.sp);
    var fig = $('.cc-fig', root);
    if (fig) { fig.setAttribute('data-species', st.sp); fig.setAttribute('data-art', st.art); }
  }
  function applyPreset(key) {
    var p = PRESETS[key]; if (!p) return;
    if (p.sp !== st.sp) preload(p.sp);
    st.sp = p.sp; st.art = p.art || key;
    setArt(st.art);
    el.br.checked = !!p.brachy; st.brachy = el.br.checked;
    FIELDS.forEach(function (k) { setField(k, p[k], false); });
    setField('kg', p.kg, true);
    $$('[data-preset]').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-preset') === key); });
    paintToggles(); render();
  }

  $$('button[data-species]').forEach(function (b) {
    b.addEventListener('click', function () {
      var sp = b.getAttribute('data-species');
      if (sp === st.sp) return;
      applyPreset(sp === 'cat' ? 'smallcat' : 'meddog');
    });
  });
  $$('[data-units]').forEach(function (b) { b.addEventListener('click', function () { setUnits(b.getAttribute('data-units') === 'imperial'); render(); }); });
  $$('[data-preset]').forEach(function (b) { b.addEventListener('click', function () { applyPreset(b.getAttribute('data-preset')); }); });
  FIELDS.concat(['kg']).forEach(function (k) {
    el[k].addEventListener('input', function () { $$('[data-preset]').forEach(function (b) { b.classList.remove('is-on'); }); render(); });
  });
  el.air.addEventListener('change', function () { st.air = el.air.value; render(); });
  el.br.addEventListener('change', function () { st.brachy = el.br.checked; render(); });

  /* default: Medium dog (14 kg) */
  preload('dog');
  applyPreset('meddog');
})();
