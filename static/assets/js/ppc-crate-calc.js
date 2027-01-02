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
 },
 "ko": {
  "anyName": "전체 항공사",
  "vNeed": "반려동물 치수를 입력해 주십시오",
  "vCabin": "기내 반입 가능",
  "vHold": "화물칸 / 항공 화물 필요",
  "rNoCabin": "{air}은(는) 기내 반려동물 반입을 허용하지 않습니다.",
  "rWOver": "반려동물 체중 {w}은(는) 기내 제한 중량 {lim}(반려동물 + 이동장 합산)을 초과합니다.",
  "rWOk": "반려동물 체중 {w}은(는) 기내 제한 중량 {lim} 이내입니다. 단, 이동장 무게도 합산됩니다.",
  "rWNone": "{air}은(는) 기내 중량 제한이 없으며 반려동물이 이동장 안에 편안히 들어가면 탑승 가능합니다.",
  "rNoWeight": "기내 중량 제한을 확인하려면 반려동물 체중을 입력해 주십시오.",
  "rDimOk": "신체 치수(A {a} · C {c} · D {d})가 공식 이동장 규격({dims})에 적합합니다.",
  "rDimBad": "신체 치수(A {a} · C {c} · D {d})가 최대 공식 이동장 규격({dims})을 초과합니다.",
  "hNo": "{air}은(는) 일반 승객 대상 화물칸 위탁 운송을 제공하지 않습니다(아래 규정 참조).",
  "hLimited": "{air}은(는) 화물칸 위탁 반려동물 운송에 제한을 둡니다(아래 규정 참조).",
  "hOver": "반려동물 체중만으로도 화물칸 제한 중량({lim}, 반려동물 + 켄넬 합산)을 초과합니다.",
  "cabinNote": "기내 반입은 좌석 하단 소프트 이동장 기준이며 최종 탑승 여부는 탑승구 직원이 결정합니다.",
  "scopeAny": "기준: 반려동물 + 이동장 합산 8 kg 및 좌석 하단 소프트 이동장 46 × 28 × 24 cm (에어프랑스·루프트한자 기준).",
  "scopeAir": "{air} 공식 규정 ({d} 확인 기준).",
  "recCustom": "맞춤형 목재 IATA CR1 켄넬 필요 (Series 700 초과)",
  "series": "Series {n}",
  "intLbl": "내부",
  "extLbl": "외부",
  "exactNote": "IATA D 치수만 적용 시: Series {n}",
  "bump": "단두종 품종: 화물칸 +1단계 상향 권장 → Series {n}",
  "bumpCustom": "단두종 품종: 화물칸 +1단계 상향 권장 → 맞춤형 목재 켄넬",
  "alertBrachy": "대부분의 항공사에서 화물칸 위탁이 금지됩니다. 중량 및 좌석 하단 규격을 충족하는 기내 반입만 가능하며, 불가 시 1단계 큰 켄넬을 사용하는 전문 항공 화물을 이용하셔야 합니다.",
  "airBrachy": "{air}: “{txt}”",
  "alertLink": "단두종 항공사별 규정 보기 →",
  "dTitleAny": "기본 비교 기준",
  "dAny": "특정 항공사를 선택하지 않으면 에어프랑스와 루프트한자의 공통 기준(합산 8 kg, 에어프랑스 소프트 이동장 46 × 28 × 24 cm)을 적용합니다. 항공사를 선택하시면 해당 항공사의 정확한 기내·화물칸 규정을 확인하실 수 있습니다.",
  "dTitle": "{air}: 공식 규정 요약",
  "dCabinW": "기내 제한 중량",
  "dNoStated": "명시 없음",
  "dNoCabin": "기내 반입 불가",
  "dCarrier": "이동장 규격",
  "dHold": "화물칸 / 항공 화물",
  "dBrach": "단두종 규정",
  "dEn": "항공사 원문 (영어)",
  "dVer": "{d} 확인",
  "dSrc": "공식 출처",
  "dPage": "{air} 상세 규정 페이지"
}
};
  var S = STR[LANG] || STR.en;
  var PATHS = {"en": {"snub": "/airlines/snub-nosed-breeds.html", "air": "/airlines/", "cmp": "/airlines/compare/"}, "es": {"snub": "/es/airlines/snub-nosed-breeds.html", "air": "/es/airlines/", "cmp": "/es/airlines/compare/"}, "fr": {"snub": "/fr/airlines/snub-nosed-breeds.html", "air": "/fr/airlines/", "cmp": "/fr/airlines/compare/"}, "de": {"snub": "/de/airlines/snub-nosed-breeds.html", "air": "/de/airlines/", "cmp": "/de/airlines/compare/"}, "it": {"snub": "/it/airlines/snub-nosed-breeds.html", "air": "/it/airlines/", "cmp": "/it/airlines/compare/"}, "ja": {"snub": "/ja/airlines/snub-nosed-breeds.html", "air": "/ja/airlines/", "cmp": "/ja/airlines/compare/"}, "ko": {"snub": "/ko/airlines/snub-nosed-breeds.html", "air": "/ko/airlines/", "cmp": "/ko/airlines/compare/"}};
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
    'jetblue': { name: 'JetBlue', ver: '2027-01-01', cab: 1, kg: null, kgTxt: (function(){var w={"en": "No published weight limit: only the carrier size counts", "fr": "Aucune limite de poids publiée : seule la taille du sac compte", "es": "No hay límite de peso publicado: solo cuenta el tamaño de la transportadora", "de": "Keine Gewichtsgrenze veröffentlicht: Nur die Größe der Transporttasche zählt", "it": "Nessun limite di peso pubblicato: conta solo la dimensione del trasportino", "ja": "重量制限は公開されていません：キャリーのサイズのみが基準です", "ko": "공개된 무게 제한 없음: 이동장 크기만 기준입니다"};var l=(document.documentElement.lang||'en').slice(0,2);return w[l]||w.en;})(),
      dims: [[17 * IN, 12.5 * IN, 8.5 * IN]], dimTxt: '17 × 12.5 × 8.5 in (43.18 × 31.75 × 21.59 cm)',
      hold: 'no', holdKg: null, holdTxt: 'No: cabin only, no large dogs.',
      brach: null, src: 'https://www.jetblue.com/traveling-together/traveling-with-pets' },
    'united': { name: 'United', ver: '2026-10-22', cab: 1, kg: null, kgTxt: 'No weight limit (United states there are no weight or breed limitations; pet must fit the carrier)',
      dims: [[17.5 * IN, 12 * IN, 9 * IN], [18 * IN, 11 * IN, 11 * IN]], dimTxt: 'Hard-sided: 9 x 17.5 x 12 in (22 x 44 x 30 cm); soft-sided: 11 x 18 x 11 in (27 x 45 x 27 cm); max 10 in tall on Boeing 737 MAX',
      hold: 'no', holdKg: null, holdTxt: 'PetSafe checked-pet program ended. Pets fly in cargo only with certain active-duty military or State Department employees.',
      brach: null, src: 'https://www.united.com/en/us/fly/travel/animals.html' },
    'american': { name: 'American Airlines', ver: '2026-10-22', cab: 1, kg: null, kgTxt: 'No general in-cabin limit stated (20 lb (9.07 kg) pet + carrier on A321T premium cabins)',
      dims: [[18 * IN, 11 * IN, 11 * IN], [19 * IN, 13 * IN, 9 * IN], [16 * IN, 12 * IN, 8 * IN]], dimTxt: 'Soft-sided (recommended): 18 x 11 x 11 in (46 x 28 x 28 cm); hard-sided mainline: 19 x 13 x 9 in; hard-sided American Eagle: 16 x 12 x 8 in',
      hold: 'limited', holdKg: 45, holdTxt: 'Checked pets only for active-duty U.S. Military and State Department Foreign Service on official orders. Others: American Airlines Cargo (PetEmbark). Checked kennel max 100 lb (45 kg) combined.',
      brach: 'Checked: brachycephalic cats (e.g. Burmese, Persian, Himalayan, Exotic Shorthair) and brachycephalic dogs (e.g. Boxer, Bulldog, Pug, Shih Tzu, Pit Bull, Mastiff, and more).', src: 'https://www.aa.com/i18n/travel-info/special-assistance/pets.jsp' },
    'korean-air': { name: 'Korean Air', ver: '2026-12-22', cab: 1, kg: 7, kgTxt: '7 kg (15 lb) pet + carrier in cabin',
      dims: [[45, 32, 19]], dimTxt: 'Up to 32 cm (12.5 in) wide x 45 cm (17.5 in) deep x 19 cm (7.5 in) high, wheels included; soft carriers up to 25 cm (10 in) high only if no more than 19 cm high when pressed down',
      hold: 'yes', holdKg: 45, holdTxt: 'Yes: hold as checked baggage, pets 16 weeks or older, up to 45 kg (99 lb) with the crate; crate length + width + height 291 cm (114 in) or less, up to 84 cm (33 in) high. Transport may be restricted above 32 kg (70 lb) in some countries.',
      brach: 'Snub-nosed (brachycephalic) breeds and mixes cannot travel in the hold; cabin only if the cabin conditions are met.', src: 'https://www.koreanair.com/contents/plan-your-travel/special-assistance/travel-with-pets' },
    'lufthansa': { name: 'Lufthansa', ver: '2026-10-22', cab: 1, kg: 8, kgTxt: '8 kg pet + carrier in cabin',
      dims: [[55, 40, 23]], dimTxt: 'Soft-sided, 55 x 40 x 23 cm (22 x 16 x 9 in), 118 cm total',
      hold: 'yes', holdKg: null, holdTxt: 'Yes: dogs and cats over 8 kg as excess baggage in the air-conditioned hold; other animals via Lufthansa Cargo.',
      brach: 'Special rules for snub-nosed breeds (see Lufthansa\u2019s dedicated pages).', src: 'https://www.lufthansa.com/us/en/travelling-with-animals' },
    'ana': { name: 'ANA', ver: '2027-01-02', cab: 0, kg: null, kgTxt: 'Not applicable \u2014 no cabin pets',
      dims: [], dimTxt: 'Not applicable \u2014 no cabin pets',
      hold: 'yes', holdKg: 45, holdTxt: 'Yes: as checked baggage in the hold, ANA-operated + ANA flight number only (not partner-code bookings)',
      brach: 'No short-nosed dog breeds from 1 May to 31 October', src: 'https://www.ana.co.jp/en/us/travel-information/pet-policy/' },
    'jal': { name: 'JAL', ver: '2026-11-07', cab: 0, kg: null, kgTxt: 'Not applicable \u2014 no cabin pets',
      dims: [], dimTxt: 'IATA-compliant hard crate for the hold; rental M 32 \u00d7 32 \u00d7 39 cm / L 45 \u00d7 45 \u00d7 41 cm',
      hold: 'yes', holdKg: null, holdTxt: 'Yes: dogs, cats, small birds, rabbits, ferrets, hamsters, marmots, squirrels, chinchillas; IATA-compliant hard crate; rental crates M 32x32x39 cm (7.4 kg) and L 45x45x41 cm (11.5 kg), reserve up to 4 days before',
      brach: 'French Bulldogs and Bulldogs not accepted on any flight. JAL Cargo (unaccompanied) refuses 23 breeds incl. pug, shih tzu, boxer, Boston terrier, pit bull etc.', src: 'https://www.jal.co.jp/jp/en/inter/support/pet/' },
        'qantas': { name: 'Qantas', ver: '2026-12-22', cab: 0, kg: null, kgTxt: 'Not applicable: Qantas carries no pets in the cabin (freight only)',
      dims: [], dimTxt: 'Not applicable: Qantas carries no pets in the cabin',
      hold: 'cargo', holdKg: null, holdTxt: 'Mandatory freight / cargo only via Qantas Freight (Q-GO Pets). International travel requires a Qantas Freight-approved pet travel specialist. Fees not published (quote-based).',
      brach: 'Brachycephalic breeds require fitness-to-fly checks and must be booked through a Qantas Freight-approved pet travel specialist.', src: 'https://www.qantas.com/en-us/travel-information/pets' },
    'thai-airways': { name: 'Thai Airways', ver: '2026-12-22', cab: 0, kg: null, kgTxt: 'Not applicable: Thai Airways carries no pets in the cabin',
      dims: [], dimTxt: 'Not applicable: Thai Airways carries no pets in the cabin',
      hold: 'yes', holdKg: 70, holdTxt: 'Checked baggage (AVIH) up to 70 kg (154 lb) with container (THB 1,500 domestic; USD 320 <=32 kg / USD 540 >32-70 kg intl). Not allowed on A320, AKL/DPS/DXB/HKG or Australian cities.',
      brach: '34 snub-nosed and restricted dog breeds embargoed from AVIH checked baggage (Bulldog, Pug, Boxer, Shih Tzu, Pekingese, Boston Terrier, Mastiff, etc.).', src: 'https://www.thaiairways.com/en-bd/content/special-assistance/travel-with-pets/pets-as-checked-baggage-avih/' },
    'philippine-airlines': { name: 'Philippine Airlines', ver: '2026-12-22', cab: 1, kg: 10, kgTxt: '10 kg (22 lb) pet + carrier (FurPAL domestic Philippines only)',
      dims: [[45, 25, 28]], dimTxt: '45 x 25 x 28 cm (17.7 x 9.8 x 11.0 in) soft-sided carrier (FurPAL domestic Philippines only)',
      hold: 'yes', holdKg: 32, holdTxt: 'Checked baggage (AVIH) up to 32 kg (70 lb) per piece (USD 250 PH-US; USD 225 PH-Guam/Koror/Saipan). International flights: AVIH / Cargo only.',
      brach: 'Brachycephalic breeds allowed in cabin under FurPAL (domestic). Confirm with PAL for AVIH / cargo.', src: 'https://www.philippineairlines.com/ph/en/inflight-experience/furpal.html' },
    'air-india': { name: 'Air India', ver: '2026-12-22', cab: 1, kg: 10, kgTxt: '10 kg (22 lb) pet + carrier in cabin (Economy Class only)',
      dims: [[43, 25, 23]], dimTxt: '17 x 10 x 9 in (43 x 25 x 23 cm) soft kennel, ventilated on 3 sides, without wheels',
      hold: 'yes', holdKg: 32, holdTxt: 'Checked baggage (AVIH) >10 to 32 kg (22-70 lb) in IATA hard crate (INR 16,000 domestic; USD 350 intl). Over 32 kg via Cargo. Not allowed to/from US, Canada, Australia, UK, or India to UAE.',
      brach: 'Allowed in cabin (vet advice recommended). Brachycephalic dogs and cats are prohibited in the cargo hold.', src: 'https://www.airindia.com/in/en/travel-information/first-time-flyers/carriage-of-pets.html' },
    'qatar-airways': { name: 'Qatar Airways', ver: '2026-12-22', cab: 0, kg: null, kgTxt: 'Not applicable: Qatar Airways carries no dogs or cats in the cabin (falcons & service dogs only)',
      dims: [], dimTxt: 'Not applicable for dogs/cats (hold AVIH max 300 cm / 118 in total L+W+H)',
      hold: 'yes', holdKg: 75, holdTxt: 'Checked baggage (AVIH) up to 75 kg & 300 cm (USD 300 to/from Qatar; USD 450 all other routes). Over 75 kg, >300 cm, connecting from other airlines or to/from AU/NZ: Qatar Airways Cargo.',
      brach: 'Heat-sensitive / brachycephalic dog & cat breeds are restricted (>21°C / 69.8°F heat-stroke risk); confirm breed eligibility with Qatar Airways.', src: 'https://www.qatarairways.com/en/baggage/animals.html' },
    'emirates': { name: 'Emirates', ver: '2026-12-22', cab: 0, kg: null, kgTxt: 'Not applicable: Emirates carries no dogs or cats in the cabin (falcons DXB–Pakistan & guide dogs only)',
      dims: [], dimTxt: 'Not applicable for dogs/cats (hold AVIH max 300 cm / 118 in total L+W+H)',
      hold: 'yes', holdKg: null, holdTxt: 'Mandatory Emirates SkyCargo for all itineraries ending in Dubai (DXB), journey >17h, DXB transit >6h or cage >300 cm. Eligible hold (AVIH): USD 500 (≤23 kg), USD 650 (24–32 kg), USD 800 (>32 kg).',
      brach: 'Restrictions and import bans apply to certain dog/cat species & breeds (confirm with local Emirates office). CITES animals require cargo.', src: 'https://www.emirates.com/english/help/faq-topics/baggage-and-lost-property/faq/what-are-the-rules-and-charges-for-travelling-with-animals/' },
    'singapore-airlines': { name: 'Singapore Airlines', ver: '2026-12-24', cab: 0, kg: null, kgTxt: 'Not applicable: Singapore Airlines carries no pets in cabin (trained assistance dogs only)',
      dims: [], dimTxt: 'Hold max height by aircraft: A380 60 cm, A350 70 cm, B777 101 cm, B787 111 cm (IATA LAR)',
      hold: 'yes', holdKg: 32, holdTxt: 'Checked hold (AVIH) up to 32 kg combined (USD 10–50/kg non-US/CA; USD 300–700 US/CA, SIN–USA USD 400). >32 kg or AU/NZ/UK/HKG/DXB/ZA/Brunei/Bali: SIA Cargo. B737, SQ21 & SQ23 excluded.',
      brach: '19 dog breed groups (brachycephalic & dangerous) and 6 brachycephalic cat breeds + crossbreeds prohibited.', src: 'https://www.singaporeair.com/en_UK/us/travel-info/special-assistance/travelling-with-pets/' },
    'air-new-zealand': { name: 'Air New Zealand', ver: '2026-12-24', cab: 0, kg: null, kgTxt: 'Not applicable: Air New Zealand carries no pets in cabin (accredited service dogs only)',
      dims: [], dimTxt: 'Domestic NZ ATR/Q300 max crate: 85 × 66 × 115 cm (jets & international cargo verified per flight)',
      hold: 'cargo', holdKg: 60, holdTxt: 'ALL international flights require Air New Zealand Cargo via an MPI-approved pet transporter (fees not published). Domestic NZ checked hold only: ≤60 kg (NZD 120).',
      brach: 'Brachycephalic dogs & cats banned on flights >5 hours; sedation strictly prohibited (MPI).', src: 'https://www.airnewzealand.com/travelling-with-pets' },
    'latam': { name: 'LATAM Airlines', ver: '2026-12-24', cab: 1, kg: null, kgTxt: 'Cabin weight not published (must fit carrier comfortably); Hold up to 45 kg widebody / 32 kg narrowbody ≤4h',
      dims: [[40,28,25,'soft'],[36,33,19,'hard']], dimTxt: 'Soft: 40 × 28 × 25 cm (15.7 × 11 × 9.8 in) · Rigid: 36 × 33 × 19 cm (14.2 × 13 × 7.5 in); Hold max 300 cm linear / 115 cm height',
      hold: 'yes', holdKg: 45, holdTxt: 'Cabin USD 200 regional / USD 250 long-haul (Premium Business excluded). Hold (AVIH) ≤45 kg: USD 170 regional / USD 225 long-haul. LATAM Cargo mandatory for UK, AU, NZ, ZA, Galapagos or >45 kg.',
      brach: 'Brachycephalic dogs & cats banned in hold and LATAM Cargo (vet non-brachy cert required for hold); small pets may fly in cabin.', src: 'https://www.latamairlines.com/us/en/experience/prepare-your-trip/pets-transportation' },
    'aer-lingus': { name: 'Aer Lingus', ver: '2026-12-24', cab: 0, kg: null, kgTxt: 'Not applicable: Aer Lingus carries no pets in cabin or as checked baggage',
      dims: [], dimTxt: 'IAG Cargo IATA LAR 4-side ventilated crate (cats ex-US/CA: min Series 200, 68 × 50 × 48 cm)',
      hold: 'cargo', holdKg: null, holdTxt: 'Manifested cargo only via IAG Cargo booked through a specialist pet agent (fees not published). A321neo LR and Aer Lingus Regional (Emerald Airlines) excluded.',
      brach: 'Snub-nosed breeds where accepted by IAG Cargo require ≥10% larger container.', src: 'https://www.aerlingus.com/prepare/bags/travelling-with-pets/' },
    'eva-air': { name: 'EVA Air', ver: '2026-12-24', cab: 0, kg: null, kgTxt: 'Not applicable: EVA Air carries no pets in cabin (trained service dogs only)',
      dims: [], dimTxt: 'Hold max linear (L+W+H): 292 cm (115 in), single-door rigid plastic IATA LAR crate',
      hold: 'yes', holdKg: 45, holdTxt: 'Checked hold (AVIH) ≤45 kg for dogs, cats & rabbits (USD 320–1,080 depending on zone & weight). A321 & long-haul B787 excluded; mandatory EVA Air Cargo into UK/AU/HKG or >45 kg.',
      brach: 'Dangerous dogs banned all year; brachycephalic breeds banned Apr–Nov (N), Oct–Mar (S), and all year to/from/via SE Asia & India.', src: 'https://www.evaair.com/en-us/fly-prepare/baggage/travelling-with-pets/' },
    'pegasus-airlines': { name: 'Pegasus Airlines', ver: '2026-12-24', cab: 1, kg: 8, kgTxt: '8 kg (17.6 lb) combined pet + carrier (32 × 32 × 50 cm; 750 TRY domestic / 65 EUR international)',
      dims: [50, 32, 32],
      hold: 'no', holdKg: 0, holdTxt: 'NOT permitted on international flights. Domestic Turkey only: AVIH(S) 8–15 kg (850 TRY), AVIH(B) >15 kg (950 TRY).',
      brach: '14 fighting/predatory dog breeds banned (Pit Bull, Tosa, Dogo Argentino, Fila Brasileiro, AmStaff, Presa Canario, Rottweiler, Doberman, Mastiff, etc.). No UK/UAE/Qatar/Bahrain/Saudi flights.', src: 'https://www.flypgs.com/en/useful-info/other-info/extra-services-price-table' },
    'etihad-airways': { name: 'Etihad Airways', ver: '2026-12-24', cab: 1, kg: 8, kgTxt: '8 kg (17.6 lb) combined pet + carrier (40 × 40 × 22 cm under seat / 50 × 43 × 50 cm extra seat; USD 399 Eco)',
      dims: [40, 40, 22],
      hold: 'cargo', holdKg: 0, holdTxt: 'No checked baggage (AVIH). Pets >8 kg travel via Etihad Cargo LiveAnimals (quote-based).',
      brach: 'UAE MOCCAE banned dog breeds apply on AUH entry; cargo brachycephalic restrictions apply.', src: 'https://www.etihad.com/en/fly-etihad/baggage/travelling-with-pets' },
    'vueling': { name: 'Vueling', ver: '2026-12-24', cab: 1, kg: 10, kgTxt: '10 kg (22 lb) combined pet(s) + non-rigid carrier (45 × 39 × 21 cm; flexible fee)',
      dims: [45, 39, 21],
      hold: 'no', holdKg: 0, holdTxt: 'NOT permitted under any circumstances — cabin only (no hold or cargo).',
      brach: 'No UK or Ireland cabin pet entry.', src: 'https://www.vueling.com/en/vueling-services/prepare-your-trip/pets-on-board' },
    'cathay-pacific': { name: 'Cathay Pacific', ver: '2026-12-24', cab: 0, kg: 0, kgTxt: 'No ordinary pets in cabin (guide/assistance dogs only).',
      dims: null,
      hold: 'cargo', holdKg: 0, holdTxt: 'Checked baggage suspended. All pet shipments via Cathay Cargo (IPATA/ATA member or IATA freight forwarder required since 01 Sep 2025).',
      brach: 'Seasonal Jan–May & Oct–Dec on HKG→LHR, HKG→MEL, HKG→SIN via IPATA BOAS shipper.', src: 'https://www.cathaypacific.com/cx/en_HK/prepare-trip/help-for-passengers/travelling-with-animals/overview-cargo.html' },
    'virgin-australia': { name: 'Virgin Australia', ver: '2026-12-24', cab: 1, kg: 8, kgTxt: '8 kg (17.6 lb) combined pet + soft carrier (44 × 28 × 28 cm, double zips; AUD 149/sector across 5 AU ports)',
      dims: [44, 28, 28],
      hold: 'cargo', holdKg: 0, holdTxt: 'No passenger checked baggage. Other domestic routes & pets >8 kg travel via Virgin Australia Cargo.',
      brach: 'IPATA Brachycephalic Fit-to-Fly Assessment (≤14 days) required for snub-nosed breeds.', src: 'https://www.virginaustralia.com/au/en/travel-info/specific-travel/pets/pets-in-cabin/' },
    'gol': { name: 'GOL Linhas Aéreas', ver: '2026-12-24', cab: 1, kg: 12, kgTxt: '12 kg (26.4 lb) combined pet + carrier (6 kg Caracas; 43 × 32 × 24 cm soft / 43 × 32 × 22 cm rigid; BRL 250/USD 50 dom)',
      dims: [43, 32, 24],
      hold: 'cargo', holdKg: 0, holdTxt: 'Dog&Cat + Espaço (checked hold ≤30 kg) is currently suspended. Larger pets travel via GOLLOG Animais cargo.',
      brach: 'Cabin excluded on US, Europe & Fernando de Noronha routes.', src: 'https://www.voegol.com.br/en-us/gol-services/travelling-with-pets' },
    'avianca': { name: 'Avianca', ver: '2026-12-24', cab: 1, kg: 10, kgTxt: '10 kg (22 lb) combined pet + flexible carrier (55 × 35 × 25 cm; from COP 80,000 dom. CO / USD 170–220 intl)',
      dims: [55, 35, 25],
      hold: 'yes', holdKg: 70, holdTxt: 'Checked hold (AVIH) ≤70 kg (154 lb), rigid carrier (max dims not published officially; from COP 225,000 / USD 250–290). Winter US/CA & summer ASU/GIG suspensions; UK cargo only via Avianca Cargo.',
      brach: 'Brachycephalic dogs & cats cabin only (banned in hold). Special-handling breeds require metal-wall crate or muzzle in hold.', src: 'https://www.avianca.com/en/my-booking/accesibility-and-assistance/pets-and-service-dogs' },
    'copa': { name: 'Copa Airlines', ver: '2026-12-24', cab: 1, kg: 10, kgTxt: '10 kg (22 lb) combined pet + soft carrier (45.7 × 28 × 28 cm; Economy only; USD 125+taxes intl / USD 25 dom)',
      dims: [45.7, 28, 28],
      hold: 'cargo', holdKg: 0, holdTxt: 'No checked hold (AVIH) published. Pets >10 kg travel via Copa Mascotas / Copa Cargo (Mon–Thu, 4m–11y, fee not published officially).',
      brach: 'Copa Cargo bans fighting & snub-nosed breeds; no brachycephalic cargo to Brazil.', src: 'https://www.copaair.com/en-gs/travel-information/pets-program/' },
    'china-airlines': { name: 'China Airlines', ver: '2026-12-24', cab: 0, kg: 0, kgTxt: 'No ordinary pets in cabin (accredited assistance dogs only).',
      dims: null,
      hold: 'yes', holdKg: 0, holdTxt: 'Checked hold (AVIH) rigid IATA crate max 70 cm H × 90 cm W (292 cm linear; USD 400–775 ≤32 kg / USD 640–1,260 >32 kg). No B738/A320-32C; HKG cargo only; TPE–PHX suspended Apr 1–Oct 31.',
      brach: 'Fighting breeds banned; snub-nosed breeds accepted only on seasonal windows (TW–CN/JP/KR Dec–Mar; AU–NZ Apr–Nov; <6h).', src: 'https://www.china-airlines.com/sea/en/fly/prepare-for-the-fly/baggage/pets' },
    'virgin-atlantic': { name: 'Virgin Atlantic', ver: '2026-12-24', cab: 0, kg: 0, kgTxt: 'SUSPENDED — pet travel service currently unavailable (accredited assistance dogs ADI/IGDF/ADAA free in cabin, ≥72h notice).',
      dims: null,
      hold: 'no', holdKg: 0, holdTxt: 'SUSPENDED — Virgin Atlantic and Virgin Atlantic Cargo pet product currently unavailable.',
      brach: 'Not applicable (ordinary pets not accepted).', src: 'https://www.virginatlantic.com/en-US/help/articles/can-i-book-a-flight-to-travel-with-my-pet----291a6729-8e4d-4ada-92b3-c8553503694a' },
    'transavia': { name: 'Transavia (HV / TO)', ver: '2026-12-24', cab: 1, kg: 8, kgTxt: '8 kg (17.6 lb) combined pet + flexible bag (40 × 30 × 24 cm; HV EUR 50 / TO EUR 60–180)',
      dims: [40, 30, 24],
      hold: 'yes', holdKg: 75, holdTxt: 'Checked hold (AVIH) ≤75 kg (165 lb), max 102 × 69 × 76 cm IATA kennel (HV EUR 77 / TO from EUR 100). Cargo not published officially.',
      brach: 'Snub-nosed dogs & cats cabin only (banned in hold); fighting breeds banned. No UK/IS/AE/CMF (plus IE/MA on HV).', src: 'https://www.transavia.com/help/en-eu/baggage/pets/taking-pet' },
    'turkish': { name: 'Turkish Airlines', ver: '2026-12-24', cab: 1, kg: 8, kgTxt: '8 kg (17.6 lb) combined pet + soft-sided carrier (window seat only; book ≥6h ahead)',
      dims: [[40, 30, 23]], dimTxt: 'Cabin (soft-sided only): 40 × 30 × 23 cm (15.7 × 11.8 × 9.1 in) · Hold (AVIH, hard-sided): max 125 × 75 × 75 cm',
      hold: 'yes', holdKg: 50, holdTxt: 'Checked hold (AVIH) ≤50 kg (110 lb) in hard-sided crate max 125 × 75 × 75 cm (tiers 0–23 / 24–32 / 33–50 kg via calculator). Over 50 kg, larger crates, or UK/UAE cargo regimes via Turkish Cargo.',
      brach: 'Brachycephalic dogs & cats allowed in cabin (≤8 kg) but banned from checked hold (AVIH). Banned fighting breeds prohibited on all flights.', src: 'https://www.turkishairlines.com/en-int/any-questions/traveling-with-pets/' },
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
    husky: { p: { w: 746, h: 720, nx: .012, ny: .245, tx: .78, ty: .385, ex: .345, ey: .60, hy: .015, py: .957 }, f: { w: 308, h: 720, lx: .065, rx: .85, sy: .50, hy: .014, py: .957 } }
  };
  var ART_V = '20261215h2';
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
    } else R.push(a === AIR['jetblue'] ? a.kgTxt : tpl(S.rWNone, { air: a.name }));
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
        rows.map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd lang="' + (st.air === 'jetblue' && r[0] === S.dCabinW ? esc((document.documentElement.lang || 'en').slice(0,2)) : 'en') + '">' + esc(r[1]) + '</dd>'; }).join('') + '</dl>' +
        '<p class="cc-det-foot">' + esc(S.dEn) + ' \u00b7 ' + esc(tpl(S.dVer, { d: a.ver })) + ' \u00b7 <a href="' + esc(a.src) + '" target="_blank" rel="noopener">' + esc(S.dSrc) + '</a> \u00b7 <a href="' + P.air + st.air + '.html">' + esc(tpl(S.dPage, { air: a.name })) + '</a></p>';
    }

    /* link to the comparator. 16/12/2026 (Marc 09:05 KST): the comparator used to receive the IATA hold crate as if it were a cabin carrier
       (Shih Tzu -> 51.2 x 33 x 33 cm, bigger than "Large"). It now receives the calculation itself: src=crate, pet, preset (breed preset),
       L/W/H = the pet measures the cabin check uses (A, C, D: same rule as this page), wt = pet weight (wk=pet: the carrier is not included),
       hL/hW/hH = the IATA hold crate, mode, snub, units. a = only the airline chosen here (the comparator then lists its own matches first). */
    var cmp = $('#cc-cmp');
    if (cmp) {
      var q = ['src=crate', 'u=' + (st.imp ? 'in' : 'cm'), 'pet=' + st.sp];
      var pon = $$('[data-preset].is-on')[0]; if (pon) q.push('preset=' + pon.getAttribute('data-preset'));
      if (st.air !== 'any') q.push('a=' + st.air);
      if (complete) {
        [['L', v.A], ['W', v.C], ['H', v.D], ['hL', Lm], ['hW', Wm], ['hH', Hm]].forEach(function (x) { q.push(x[0] + '=' + r1(st.imp ? x[1] / IN : x[1])); });
        q.push('mode=' + (cabinOK ? 'cabin' : 'hold'));
      }
      if (v.kg !== null) { q.push('wt=' + r1(st.imp ? v.kg / LB : v.kg)); q.push('wu=' + wU()); q.push('wk=pet'); }
      if (st.brachy) q.push('snub=1');
      cmp.href = P.cmp + '?' + q.join('&');
    }
    root.setAttribute('data-verdict', !complete ? 'wait' : cabinOK ? 'cabin' : 'hold');
    if (matchOpen) renderMatch();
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


  /* ---- 13 Dec 2026: "Show matching crate" inline panel (same page). Products = verified ASINs already in the repo
     (site/products/sherpa-original-deluxe.html, sleepypod-air.html, petmate-sky-kennel.html, petmate-ultra-vari-kennel.html, petmate-vari-kennel.html), all with tag=petpolicychec-20.
     Accents: official colour of metro Line 3 "Airlines" (#98c6cc, ppc-metro.js LINES). ---- */
  var MATCH_PROD = {
    sherpaS: { name: 'Sherpa Original Deluxe', size: 'Small', asin: 'B07D5DFTRN', img: '/assets/pp/img/illus/sherpa-original-deluxe.webp',
      dims: '38 \u00d7 25 \u00d7 22 cm (15 \u00d7 10 \u00d7 8.5 in)', maxKg: 8 * LB, maxA: 13 * IN, maxD: 7.5 * IN, lim: '8 lb \u00b7 3.6 kg' },
    sherpaM: { name: 'Sherpa Original Deluxe', size: 'Medium', asin: 'B07D5FTGP7', img: '/assets/pp/img/illus/sherpa-original-deluxe.webp',
      dims: '43 \u00d7 28 \u00d7 27 cm (17 \u00d7 11 \u00d7 10.5 in)', maxKg: 16 * LB, maxA: 16 * IN, maxD: 9.5 * IN, lim: '16 lb \u00b7 7.3 kg' },
    sleepy: { name: 'Sleepypod Air', size: '', asin: 'B002Z6005M', img: '/assets/pp/img/illus/sleepypod-air.webp',
      dims: '41\u201356 \u00d7 27 \u00d7 27 cm (16\u201322 \u00d7 10.5 \u00d7 10.5 in)', maxKg: 8, maxA: null, maxD: null, lim: '18 lb \u00b7 8 kg' },
    sky21: { name: 'Petmate Sky Kennel', size: '21"', asin: 'B003WQTT1A', img: '/assets/img/nav/prod-skykennel.webp', series: 100, int: [48, 34, 37], intIn: '18.75 \u00d7 13.5 \u00d7 14.5 in' },
    uv21: { name: 'Petmate Ultra Vari Kennel', size: '21"', asin: 'B006P4AT7Y', img: '', series: 100, int: [48, 34, 37], intIn: '18.75 \u00d7 13.5 \u00d7 14.5 in' },
    uv28: { name: 'Petmate Ultra Vari Kennel', size: '28"', asin: 'B006P4ATMY', img: '', series: 200, int: [62, 46, 50], intIn: '24.25 \u00d7 18.25 \u00d7 19.5 in' },
    vari28: { name: 'Petmate Vari Kennel', size: '28"', asin: 'B00DJR9X40', img: '', series: 200, int: [62, 46, 50], intIn: '24.25 \u00d7 18.25 \u00d7 19.5 in' },
    uv32: { name: 'Petmate Ultra Vari Kennel', size: '32"', asin: 'B00062KOTO', img: '', series: 300, int: [75, 50, 60], intIn: '29.5 \u00d7 19.75 \u00d7 23.5 in' },
    sky36: { name: 'Petmate Sky Kennel', size: '36"', asin: 'B003E77OG4', img: '/assets/img/nav/prod-skykennel.webp', series: 400, int: [83, 56, 66], intIn: '32.5 \u00d7 22 \u00d7 26 in' },
    uv40: { name: 'Petmate Ultra Vari Kennel', size: '40"', asin: 'B00186XALG', img: '', series: 500, int: [92, 63, 73], intIn: '36.25 \u00d7 24.75 \u00d7 28.8 in' },
    uv48: { name: 'Petmate Ultra Vari Kennel', size: '48"', asin: 'B09ZCQQHFR', img: '', series: 700, int: [112, 74, 83], intIn: '44 \u00d7 29 \u00d7 32.5 in' }
  };
  var HOLD_BY_SERIES = { 100: ['sky21', 'uv21'], 200: ['uv28', 'vari28'], 300: ['uv32'], 400: ['sky36'], 500: ['uv40'], 700: ['uv48'] };
  var MS = {
   en: { btn: 'Show matching crate', browse: 'Browse all crates \u2192', title: 'Matching crate for your pet', cabin: 'Cabin', hold: 'Hold / Cargo', wait: 'Enter A, B, C, D and the weight to see the matching crate.',
     wt: 'Pet weight', dimsC: 'Pet size A \u00b7 C \u00d7 D', dimsH: 'Minimum IATA crate L \u00d7 W \u00d7 H', series: 'Recommended series',
     fitCab: 'Maker limit: pets up to {lim}; max pet length {a}, height {d}. Your pet: {w}, A {pa}, D {pd}.',
     fitSleepy: 'Maker: pets 18 lb (8 kg) or less. Your pet: {w}.',
     nearCab: 'Your pet is above this maker limit ({lim}); check the interior space before buying.',
     fitHold: 'Interior {i} cm ({ii}): fits the minimum {l} \u00d7 {w} \u00d7 {h} cm.',
     custom: 'This pet is larger than Series 700, the largest standard size in our catalogue: it needs a custom wooden IATA CR1 crate. Largest verified size in our catalogue:',
     none: 'No verified carrier in our catalogue matches this pet within the makers\u2019 limits.',
     buy: 'View on Amazon', close: 'Hide', disc: 'As an Amazon Associate I earn from qualifying purchases. Prices and stock live on Amazon, never here.' },
   es: { btn: 'Ver transport\u00edn compatible', browse: 'Ver todas las cajas \u2192', title: 'Transport\u00edn compatible con tu mascota', cabin: 'Cabina', hold: 'Bodega / carga', wait: 'Introduce A, B, C, D y el peso para ver el transport\u00edn compatible.',
     wt: 'Peso de la mascota', dimsC: 'Medidas A \u00b7 C \u00d7 D', dimsH: 'Caja IATA m\u00ednima L \u00d7 An \u00d7 Al', series: 'Serie recomendada',
     fitCab: 'L\u00edmite del fabricante: mascotas hasta {lim}; largo m\u00e1x. {a}, altura {d}. Tu mascota: {w}, A {pa}, D {pd}.',
     fitSleepy: 'Fabricante: mascotas de 18 lb (8 kg) o menos. Tu mascota: {w}.',
     nearCab: 'Tu mascota supera este l\u00edmite del fabricante ({lim}); comprueba el espacio interior antes de comprar.',
     fitHold: 'Interior {i} cm ({ii}): cubre el m\u00ednimo {l} \u00d7 {w} \u00d7 {h} cm.',
     custom: 'Esta mascota supera la serie 700, la mayor talla est\u00e1ndar de nuestro cat\u00e1logo: necesita una caja IATA CR1 de madera a medida. Mayor talla verificada de nuestro cat\u00e1logo:',
     none: 'Ning\u00fan transport\u00edn verificado de nuestro cat\u00e1logo se ajusta a esta mascota dentro de los l\u00edmites del fabricante.',
     buy: 'Ver en Amazon', close: 'Ocultar', disc: 'Como Afiliado de Amazon, gano con las compras que cumplen los requisitos. Precios y existencias solo en Amazon, nunca aqu\u00ed.' },
   fr: { btn: 'Voir la cage adapt\u00e9e', browse: 'Voir toutes les caisses \u2192', title: 'Cage adapt\u00e9e \u00e0 votre animal', cabin: 'Cabine', hold: 'Soute / fret', wait: 'Saisissez A, B, C, D et le poids pour voir la cage adapt\u00e9e.',
     wt: 'Poids de l\u2019animal', dimsC: 'Dimensions A \u00b7 C \u00d7 D', dimsH: 'Caisse IATA minimale L \u00d7 l \u00d7 H', series: 'S\u00e9rie recommand\u00e9e',
     fitCab: 'Limite du fabricant : animaux jusqu\u2019\u00e0 {lim} ; longueur max. {a}, hauteur {d}. Votre animal : {w}, A {pa}, D {pd}.',
     fitSleepy: 'Fabricant : animaux de 18 lb (8 kg) ou moins. Votre animal : {w}.',
     nearCab: 'Votre animal d\u00e9passe cette limite du fabricant ({lim}) ; v\u00e9rifiez l\u2019espace int\u00e9rieur avant d\u2019acheter.',
     fitHold: 'Int\u00e9rieur {i} cm ({ii}) : couvre le minimum {l} \u00d7 {w} \u00d7 {h} cm.',
     custom: 'Cet animal d\u00e9passe la s\u00e9rie 700, la plus grande taille standard de notre catalogue : il faut une caisse IATA CR1 en bois sur mesure. Plus grande taille v\u00e9rifi\u00e9e de notre catalogue :',
     none: 'Aucun sac v\u00e9rifi\u00e9 de notre catalogue ne correspond \u00e0 cet animal dans les limites du fabricant.',
     buy: 'Voir sur Amazon', close: 'Masquer', disc: 'En tant que Partenaire Amazon, je per\u00e7ois une commission sur les achats \u00e9ligibles. Prix et stock sur Amazon uniquement, jamais ici.' },
   de: { btn: 'Passende Box anzeigen', browse: 'Alle Boxen ansehen \u2192', title: 'Passende Box f\u00fcr Ihr Tier', cabin: 'Kabine', hold: 'Frachtraum / Cargo', wait: 'Geben Sie A, B, C, D und das Gewicht ein, um die passende Box zu sehen.',
     wt: 'Tiergewicht', dimsC: 'Ma\u00dfe A \u00b7 C \u00d7 D', dimsH: 'IATA-Mindestbox L \u00d7 B \u00d7 H', series: 'Empfohlene Serie',
     fitCab: 'Herstellerlimit: Tiere bis {lim}; max. L\u00e4nge {a}, H\u00f6he {d}. Ihr Tier: {w}, A {pa}, D {pd}.',
     fitSleepy: 'Hersteller: Tiere bis 18 lb (8 kg). Ihr Tier: {w}.',
     nearCab: 'Ihr Tier liegt \u00fcber diesem Herstellerlimit ({lim}); pr\u00fcfen Sie den Innenraum vor dem Kauf.',
     fitHold: 'Innen {i} cm ({ii}): deckt das Minimum {l} \u00d7 {w} \u00d7 {h} cm ab.',
     custom: 'Dieses Tier ist gr\u00f6\u00dfer als Serie 700, die gr\u00f6\u00dfte Standardgr\u00f6\u00dfe in unserem Katalog: Es braucht eine ma\u00dfgefertigte IATA-CR1-Holzbox. Gr\u00f6\u00dfte gepr\u00fcfte Gr\u00f6\u00dfe in unserem Katalog:',
     none: 'Kein gepr\u00fcfter Transporter in unserem Katalog passt zu diesem Tier innerhalb der Herstellerlimits.',
     buy: 'Bei Amazon ansehen', close: 'Ausblenden', disc: 'Als Amazon-Partner verdiene ich an qualifizierten Verk\u00e4ufen. Preise und Verf\u00fcgbarkeit nur bei Amazon, nie hier.' },
   it: { btn: 'Mostra trasportino adatto', browse: 'Vedi tutti i trasportini \u2192', title: 'Trasportino adatto al tuo animale', cabin: 'Cabina', hold: 'Stiva / cargo', wait: 'Inserisci A, B, C, D e il peso per vedere il trasportino adatto.',
     wt: 'Peso dell\u2019animale', dimsC: 'Misure A \u00b7 C \u00d7 D', dimsH: 'Trasportino IATA minimo L \u00d7 P \u00d7 H', series: 'Serie consigliata',
     fitCab: 'Limite del produttore: animali fino a {lim}; lunghezza max {a}, altezza {d}. Il tuo animale: {w}, A {pa}, D {pd}.',
     fitSleepy: 'Produttore: animali fino a 18 lb (8 kg). Il tuo animale: {w}.',
     nearCab: 'Il tuo animale supera questo limite del produttore ({lim}); controlla lo spazio interno prima di acquistare.',
     fitHold: 'Interno {i} cm ({ii}): copre il minimo {l} \u00d7 {w} \u00d7 {h} cm.',
     custom: 'Questo animale supera la serie 700, la misura standard pi\u00f9 grande del nostro catalogo: serve un trasportino IATA CR1 in legno su misura. Misura verificata pi\u00f9 grande del nostro catalogo:',
     none: 'Nessun trasportino verificato del nostro catalogo corrisponde a questo animale entro i limiti del produttore.',
     buy: 'Vedi su Amazon', close: 'Nascondi', disc: 'In qualit\u00e0 di Affiliato Amazon ricevo un guadagno dagli acquisti idonei. Prezzi e disponibilit\u00e0 solo su Amazon, mai qui.' },
   ja: { btn: '\u9069\u5408\u3059\u308b\u30af\u30ec\u30fc\u30c8\u3092\u898b\u308b', browse: '\u3059\u3079\u3066\u306e\u30af\u30ec\u30fc\u30c8\u3092\u898b\u308b \u2192', title: '\u3042\u306a\u305f\u306e\u30da\u30c3\u30c8\u306b\u5408\u3046\u30af\u30ec\u30fc\u30c8', cabin: '\u5ba2\u5ba4', hold: '\u8ca8\u7269\u5ba4 / \u8ca8\u7269', wait: 'A\u30fbB\u30fbC\u30fbD\u3068\u4f53\u91cd\u3092\u5165\u529b\u3059\u308b\u3068\u3001\u5408\u3046\u30af\u30ec\u30fc\u30c8\u304c\u8868\u793a\u3055\u308c\u307e\u3059\u3002',
     wt: '\u30da\u30c3\u30c8\u306e\u4f53\u91cd', dimsC: '\u30b5\u30a4\u30ba A \u00b7 C \u00d7 D', dimsH: 'IATA\u6700\u5c0f\u30af\u30ec\u30fc\u30c8 \u9577 \u00d7 \u5e45 \u00d7 \u9ad8', series: '\u63a8\u5968\u30b7\u30ea\u30fc\u30ba',
     fitCab: '\u30e1\u30fc\u30ab\u30fc\u57fa\u6e96\uff1a{lim}\u307e\u3067\u3001\u6700\u5927\u4f53\u9577 {a}\u30fb\u9ad8\u3055 {d}\u3002\u3042\u306a\u305f\u306e\u30da\u30c3\u30c8\uff1a{w}\u3001A {pa}\u3001D {pd}\u3002',
     fitSleepy: '\u30e1\u30fc\u30ab\u30fc\u57fa\u6e96\uff1a18 lb\uff088 kg\uff09\u4ee5\u4e0b\u3002\u3042\u306a\u305f\u306e\u30da\u30c3\u30c8\uff1a{w}\u3002',
     nearCab: '\u3042\u306a\u305f\u306e\u30da\u30c3\u30c8\u306f\u3053\u306e\u30e1\u30fc\u30ab\u30fc\u57fa\u6e96\uff08{lim}\uff09\u3092\u8d85\u3048\u3066\u3044\u307e\u3059\u3002\u8cfc\u5165\u524d\u306b\u5185\u5bf8\u3092\u3054\u78ba\u8a8d\u304f\u3060\u3055\u3044\u3002',
     fitHold: '\u5185\u5bf8 {i} cm\uff08{ii}\uff09\uff1a\u6700\u5c0f {l} \u00d7 {w} \u00d7 {h} cm \u3092\u6e80\u305f\u3057\u307e\u3059\u3002',
     custom: '\u3053\u306e\u30da\u30c3\u30c8\u306f\u5f53\u30b5\u30a4\u30c8\u306e\u6700\u5927\u6a19\u6e96\u30b5\u30a4\u30ba\u3067\u3042\u308b\u30b7\u30ea\u30fc\u30ba700\u3092\u8d85\u3048\u308b\u305f\u3081\u3001\u7279\u6ce8\u306e\u6728\u88fdIATA CR1\u30af\u30ec\u30fc\u30c8\u304c\u5fc5\u8981\u3067\u3059\u3002\u5f53\u30b5\u30a4\u30c8\u3067\u78ba\u8a8d\u6e08\u307f\u306e\u6700\u5927\u30b5\u30a4\u30ba\uff1a',
     none: '\u30e1\u30fc\u30ab\u30fc\u57fa\u6e96\u306e\u7bc4\u56f2\u3067\u3053\u306e\u30da\u30c3\u30c8\u306b\u5408\u3046\u78ba\u8a8d\u6e08\u307f\u306e\u30ad\u30e3\u30ea\u30fc\u306f\u3042\u308a\u307e\u305b\u3093\u3002',
     buy: 'Amazon \u3067\u898b\u308b', close: '\u9589\u3058\u308b', disc: 'Amazon\u30a2\u30bd\u30b7\u30a8\u30a4\u30c8\u3068\u3057\u3066\u3001\u9069\u683c\u8ca9\u58f2\u306b\u3088\u308a\u53ce\u5165\u3092\u5f97\u3066\u3044\u307e\u3059\u3002\u4fa1\u683c\u30fb\u5728\u5eab\u306f Amazon \u306e\u307f\u3067\u8868\u793a\u3057\u307e\u3059\u3002' }
  };
  var M = MS[LANG] || MS.en;
  var matchOpen = false, matchPanel = null, matchBtn = null;

  function amz(asin) { return 'https://www.amazon.com/dp/' + asin + '?tag=petpolicychec-20'; }
  function cardHtml(key, why) {
    var p = MATCH_PROD[key];
    var nm = '<span translate="no">' + esc(p.name) + '</span>' + (p.size ? ' \u00b7 <span translate="no">' + esc(p.size) + '</span>' : '');
    return '<article class="cc-mcard" data-asin="' + p.asin + '">' +
      (p.img ? '<img src="' + p.img + '" alt="" width="120" height="72" loading="lazy" decoding="async">' : '') +
      '<div class="cc-mbody"><b class="cc-mname">' + nm + '</b><small class="cc-mdims">' + esc(p.dims || (p.int.join(' \u00d7 ') + ' cm (' + p.intIn + ')')) + '</small>' +
      '<p class="cc-mwhy">' + esc(why) + '</p>' +
      '<a class="cc-mbuy" href="' + amz(p.asin) + '" rel="sponsored noopener noreferrer" target="_blank" data-asin="' + p.asin + '">' + esc(M.buy) + '</a></div></article>';
  }
  function cabinPick(v) {
    var out = [], near = [];
    ['sherpaS', 'sherpaM', 'sleepy'].forEach(function (k) {
      var p = MATCH_PROD[k];
      var wOk = v.kg === null || v.kg <= p.maxKg + 1e-9;
      var aOk = p.maxA === null || v.A <= p.maxA + 1e-9, dOk = p.maxD === null || v.D <= p.maxD + 1e-9;
      if (wOk && aOk && dOk) out.push(k); else near.push(k);
    });
    return { fit: out.slice(0, 3), near: near };
  }
  function renderMatch() {
    if (!matchPanel) return;
    var v = readInputs(), a = st.air === 'any' ? ANY : AIR[st.air];
    var complete = v.A !== null && v.B !== null && v.C !== null && v.D !== null;
    var h = '<div class="cc-mhead"><h3>' + esc(M.title) + '</h3><button type="button" class="cc-mclose" aria-label="' + esc(M.close) + '">\u2715</button></div>';
    if (!complete) { matchPanel.innerHTML = h + '<p class="cc-mwait">' + esc(M.wait) + '</p>'; return; }
    var cc = cabinCheck(a, v), cabinOK = cc.ok;
    var bed = 5, kMul = st.brachy ? 1.1 : 1;
    function up1(x) { return Math.ceil(x * 10 - 1e-9) / 10; }
    var Lm = up1((v.A + v.B / 2) * kMul), Wm = up1(v.C * 2 * kMul), Hm = up1((v.D + bed) * kMul);
    var k = pickSeries(Lm, Wm, Hm);
    var rule = cc.reasons.length ? cc.reasons[0] : '';
    if (!cabinOK) { var bad = cc.reasons.filter(function (x) { return x !== tpl(S.rWOk, { w: showKg(v.kg), lim: a.kg !== null && a.kg !== undefined ? showKg(a.kg) : '' }); }); if (bad.length) rule = bad[0]; }
    if (!cabinOK && !a.any && a.hold === 'no') rule += ' ' + tpl(S.hNo, { air: a.name });
    h += '<div class="cc-msum" data-mode="' + (cabinOK ? 'cabin' : 'hold') + '"><span class="cc-mbadge ' + (cabinOK ? 'is-cabin' : 'is-hold') + '">' + esc(cabinOK ? M.cabin : M.hold) + '</span><dl>' +
      '<div><dt>' + esc(M.wt) + '</dt><dd>' + esc(v.kg === null ? '\u2014' : showKg(v.kg)) + '</dd></div>' +
      (cabinOK ? '<div><dt>' + esc(M.dimsC) + '</dt><dd>' + esc(showLen(v.A) + ' \u00b7 ' + showLen(v.C) + ' \u00d7 ' + showLen(v.D)) + '</dd></div>'
               : '<div><dt>' + esc(M.dimsH) + '</dt><dd>' + esc(nf(Lm)) + ' \u00d7 ' + esc(nf(Wm)) + ' \u00d7 ' + esc(nf(Hm)) + ' cm \u00b7 ' + esc(nf(Lm / IN)) + ' \u00d7 ' + esc(nf(Wm / IN)) + ' \u00d7 ' + esc(nf(Hm / IN)) + ' in</dd></div>' +
                 '<div><dt>' + esc(M.series) + '</dt><dd>' + esc(k < 0 ? S.recCustom : tpl(S.series, { n: SERIES[k].n })) + '</dd></div>') +
      '</dl>' + (rule ? '<p class="cc-mrule">' + esc(a.any ? '' : a.name + ' \u00b7 ') + esc(rule) + '</p>' : '') + '</div>';
    var cards = [];
    if (cabinOK) {
      var pick = cabinPick(v);
      pick.fit.forEach(function (key) {
        var p = MATCH_PROD[key];
        cards.push(cardHtml(key, key === 'sleepy' ? tpl(M.fitSleepy, { w: v.kg === null ? '\u2014' : showKg(v.kg) }) :
          tpl(M.fitCab, { lim: p.lim, a: showLen(p.maxA), d: showLen(p.maxD), w: v.kg === null ? '\u2014' : showKg(v.kg), pa: showLen(v.A), pd: showLen(v.D) })));
      });
      if (!pick.fit.length) {
        h += '<p class="cc-mnote">' + esc(M.none) + '</p>';
        ['sherpaM', 'sleepy'].forEach(function (key) { cards.push(cardHtml(key, tpl(M.nearCab, { lim: MATCH_PROD[key].lim }))); });
      }
    } else if (k < 0) {
      h += '<p class="cc-mnote">' + esc(M.custom) + '</p>';
      cards.push(cardHtml('uv48', tpl(M.fitHold, { i: '112 \u00d7 74 \u00d7 83', ii: MATCH_PROD.uv48.intIn, l: nf(Lm), w: nf(Wm), h: nf(Hm) })));
    } else {
      (HOLD_BY_SERIES[SERIES[k].n] || []).forEach(function (key) {
        var p = MATCH_PROD[key];
        cards.push(cardHtml(key, tpl(M.fitHold, { i: p.int.join(' \u00d7 '), ii: p.intIn, l: nf(Lm), w: nf(Wm), h: nf(Hm) })));
      });
    }
    h += '<div class="cc-mgrid">' + cards.join('') + '</div><p class="cc-mdisc">' + esc(M.disc) + '</p>';
    matchPanel.innerHTML = h;
    var cb = $('.cc-mclose', matchPanel);
    if (cb) cb.addEventListener('click', function () { setMatch(false); if (matchBtn) matchBtn.focus(); });
  }
  function setMatch(open, scroll) {
    matchOpen = open;
    if (!matchPanel || !matchBtn) return;
    matchPanel.hidden = !open;
    matchBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      renderMatch();
      if (scroll) { try { matchPanel.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { matchPanel.scrollIntoView(); } }
    }
  }
  function initMatch() {
    var shop = $('#cc-shop'), ctas = $('.cc-ctas', root);
    if (!shop || !ctas) return;
    matchBtn = document.createElement('button');
    matchBtn.type = 'button'; matchBtn.id = 'cc-match'; matchBtn.className = 'cc-match-btn';
    matchBtn.setAttribute('aria-expanded', 'false'); matchBtn.setAttribute('aria-controls', 'cc-match-panel');
    matchBtn.textContent = M.btn;
    shop.parentNode.replaceChild(matchBtn, shop);
    var br = document.createElement('p'); br.className = 'cc-browse';
    shop.className = 'cc-browse-link'; shop.removeAttribute('title'); shop.textContent = M.browse;
    br.appendChild(shop);
    matchPanel = document.createElement('section');
    matchPanel.id = 'cc-match-panel'; matchPanel.className = 'cc-match'; matchPanel.hidden = true;
    matchPanel.setAttribute('aria-live', 'polite'); matchPanel.setAttribute('aria-label', M.title);
    ctas.parentNode.insertBefore(br, ctas.nextSibling);
    br.parentNode.insertBefore(matchPanel, br.nextSibling);
    matchBtn.addEventListener('click', function () { setMatch(!matchOpen, !matchOpen); });
  }
  initMatch();

  /* default: Medium dog (14 kg) */
  preload('dog');
  applyPreset('meddog');
})();
