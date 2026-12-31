/* pcc-country-map 20261203m1 — PCC 2.0 "Cockpit" country-map template (shared).
   Works on top of the existing map engines (usa-map.js and country-map.js) without
   changing them: it watches the gold selection on the SVG (.st.sel / .ct.sel / .ap.sel)
   and fills the right-hand cockpit panel (#pcm-panel) with the selected zone, its
   verified rules (page config + USA_RULES where present), its airports, and three
   free Google Maps search links (no API key).
   Page config: <script type="application/json" id="pcm-config">{...}</script>
     lang, name (localised country name), q (country term for Google Maps queries),
     unit ("state" | "prefecture" | "province" | "region" | "community" | "land" | "provter" | "stateter"), guide, planner,
     natTitle, rules [[label, text], ...], src, pickHint, names {code: localised name},
     qnames {code: English name used in Google Maps queries},
     stateRules (true = read window.USA_RULES[code]), legacyMore (true = keep the
     legacy detail panel in the "Full details" drawer). */
(function () {
  'use strict';
  var cfgEl = document.getElementById('pcm-config');
  if (!cfgEl) return;
  var C;
  try { C = JSON.parse(cfgEl.textContent); } catch (e) { return; }

  var DICT = {
    en: { community: 'Autonomous community', land: 'State (Land)', provter: 'Province / territory', stateter: 'State / territory', alert: 'Regional rule', state: 'State', prefecture: 'Prefecture', province: 'Province', region: 'Region', city: 'City', airport: 'Airport', country: 'Country overview', stateRules: 'State entry rules', cvi: 'Health certificate (CVI)', rabies: 'Rabies', airports: 'Airports', hubs: 'Main international airports', noAp: 'No airport marked here on the map.', gm: 'Open in Google Maps', gVet: 'Vets & clinics', gAir: 'Airport & pet relief areas', gHotel: 'Pet-friendly hotels', plan: 'Plan this trip', guide: 'Full country guide', newTab: 'opens in a new tab', source: 'Source' },
    fr: { community: 'Communauté autonome', land: 'Land', provter: 'Province / territoire', stateter: 'État / territoire', alert: 'Règle régionale', state: 'État', prefecture: 'Préfecture', province: 'Province', region: 'Région', city: 'Ville', airport: 'Aéroport', country: 'Vue d’ensemble du pays', stateRules: 'Règles d’entrée de l’État', cvi: 'Certificat sanitaire (CVI)', rabies: 'Rage', airports: 'Aéroports', hubs: 'Principaux aéroports internationaux', noAp: 'Aucun aéroport indiqué ici sur la carte.', gm: 'Ouvrir dans Google Maps', gVet: 'Vétérinaires et cliniques', gAir: 'Aéroport et espaces animaux', gHotel: 'Hôtels acceptant les animaux', plan: 'Planifier ce voyage', guide: 'Guide complet du pays', newTab: 's’ouvre dans un nouvel onglet', source: 'Source' },
    es: { community: 'Comunidad autónoma', land: 'Estado federado', provter: 'Provincia / territorio', stateter: 'Estado / territorio', alert: 'Regla regional', state: 'Estado', prefecture: 'Prefectura', province: 'Provincia', region: 'Región', city: 'Ciudad', airport: 'Aeropuerto', country: 'Vista general del país', stateRules: 'Reglas de entrada del estado', cvi: 'Certificado sanitario (CVI)', rabies: 'Rabia', airports: 'Aeropuertos', hubs: 'Principales aeropuertos internacionales', noAp: 'No hay ningún aeropuerto marcado aquí en el mapa.', gm: 'Abrir en Google Maps', gVet: 'Veterinarios y clínicas', gAir: 'Aeropuerto y zonas para mascotas', gHotel: 'Hoteles que admiten mascotas', plan: 'Planificar este viaje', guide: 'Guía completa del país', newTab: 'se abre en una pestaña nueva', source: 'Fuente' },
    de: { community: 'Autonome Gemeinschaft', land: 'Bundesland', provter: 'Provinz / Territorium', stateter: 'Bundesstaat / Territorium', alert: 'Regionale Regel', state: 'Bundesstaat', prefecture: 'Präfektur', province: 'Provinz', region: 'Region', city: 'Stadt', airport: 'Flughafen', country: 'Länderüberblick', stateRules: 'Einreiseregeln des Bundesstaats', cvi: 'Gesundheitszeugnis (CVI)', rabies: 'Tollwut', airports: 'Flughäfen', hubs: 'Wichtigste internationale Flughäfen', noAp: 'Hier ist auf der Karte kein Flughafen markiert.', gm: 'In Google Maps öffnen', gVet: 'Tierärzte & Kliniken', gAir: 'Flughafen & Tierbereiche', gHotel: 'Haustierfreundliche Hotels', plan: 'Diese Reise planen', guide: 'Länderleitfaden', newTab: 'öffnet in neuem Tab', source: 'Quelle' },
    it: { community: 'Comunità autonoma', land: 'Land', provter: 'Provincia / territorio', stateter: 'Stato / territorio', alert: 'Regola regionale', state: 'Stato', prefecture: 'Prefettura', province: 'Provincia', region: 'Regione', city: 'Città', airport: 'Aeroporto', country: 'Panoramica del Paese', stateRules: 'Regole d’ingresso dello Stato', cvi: 'Certificato sanitario (CVI)', rabies: 'Rabbia', airports: 'Aeroporti', hubs: 'Principali aeroporti internazionali', noAp: 'Nessun aeroporto segnato qui sulla mappa.', gm: 'Apri in Google Maps', gVet: 'Veterinari e cliniche', gAir: 'Aeroporto e aree per animali', gHotel: 'Hotel che accettano animali', plan: 'Pianifica questo viaggio', guide: 'Guida completa del Paese', newTab: 'si apre in una nuova scheda', source: 'Fonte' },
    ja: { community: '自治州', land: '州', provter: '州・準州', stateter: '州・準州', alert: '地域の規則', state: '州', prefecture: '都道府県', province: '州', region: '地域', city: '都市', airport: '空港', country: '国の概要', stateRules: '州の入国規則', cvi: '健康証明書（CVI）', rabies: '狂犬病', airports: '空港', hubs: '主な国際空港', noAp: 'この地域には地図上の空港がありません。', gm: 'Google マップで開く', gVet: '獣医・動物病院', gAir: '空港とペットリリーフエリア', gHotel: 'ペット可のホテル', plan: 'この旅を計画する', guide: '国別ガイド（完全版）', newTab: '新しいタブで開きます', source: '出典' },
    ko: { community: '자치공동체', land: '주', provter: '주·준주', stateter: '주·준주', alert: '지역 규정', state: '주', prefecture: '현', province: '주', region: '지역', city: '도시', airport: '공항', country: '국가 개요', stateRules: '주 입국 규정', cvi: '건강증명서(CVI)', rabies: '광견병', airports: '공항', hubs: '주요 국제공항', noAp: '지도에 표시된 공항이 없습니다.', gm: 'Google 지도에서 열기', gVet: '동물병원·수의사', gAir: '공항 반려동물 구역', gHotel: '반려동물 동반 호텔', plan: '이 여행 계획하기', guide: '국가 전체 가이드', newTab: '새 탭에서 열림', source: '출처' }
  };
  var T = DICT[C.lang] || DICT.en;
  var GM_TERMS = { vet: 'veterinarian', air: 'airport pet relief area', hotel: 'pet friendly hotels' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function geo() { return (window.PPC_MAP && window.PPC_MAP.geo) || window.GEO || {}; }
  function airports() { return (window.PPC_MAP && window.PPC_MAP.airports) || window.AIRPORTS || []; }
  /* Google Maps queries use the English (map-data) name, even on translated pages. */
  function geoName(a) {
    if (C.qnames && C.qnames[a]) return C.qnames[a];
    var g = geo()[a]; return g && g.name ? g.name : a;
  }
  function regionName(a) {
    if (C.names && C.names[a]) return C.names[a];
    if (C.stateRules && window.USA_RULES && window.USA_RULES[a] && window.USA_RULES[a].name) return window.USA_RULES[a].name;
    var g = geo()[a];
    return g && g.name ? g.name : geoName(a);
  }
  function apRegions(ap) {
    var r = [ap.placeState, ap.metroState, ap.province, ap.state].filter(Boolean);
    return r.filter(function (x, i) { return r.indexOf(x) === i; });
  }
  function apCity(ap) { return ap.metroCity || ap.linkCity || ap.city || ''; }
  function gmUrl(term, zoneQ) {
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(term + ' ' + zoneQ).replace(/%20/g, '+');
  }

  /* ---- read the current gold selection from the SVG ---- */
  function readSel() {
    var m = document.getElementById('map');
    if (!m) return null;
    var st = m.querySelector('.st.sel');
    var ct = m.querySelector('.ct.sel');
    var ap = m.querySelector('.ap.sel');
    var s = { a: null, city: null, ap: null };
    if (st && st.id) s.a = st.id.replace(/^s-/, '');
    if (ct && ct.getAttribute('data-k')) {
      var k = ct.getAttribute('data-k').split('|');
      if (k.length > 1) { s.a = s.a || k[0]; s.city = k.slice(1).join('|'); }
    }
    if (ap && ap.getAttribute('data-code')) s.ap = ap.getAttribute('data-code');
    return s;
  }

  /* "Osaka Osaka Japan" → "Osaka Japan" (city named like its prefecture/state). */
  function uniqQ(parts) {
    var out = [];
    parts.forEach(function (p) { if (p && out.indexOf(p) < 0) out.push(p); });
    return out.join(' ');
  }
  function zoneFor(s) {
    var z = { title: C.name, sub: T.country, q: C.q, code: '', label: C.name };
    if (!s) return z;
    var apObj = null;
    if (s.ap) apObj = airports().filter(function (x) { return x.code === s.ap; })[0] || null;
    if (apObj) {
      var reg = s.a || apRegions(apObj)[0];
      var city = apCity(apObj);
      z.title = apObj.code + ' · ' + (apObj.name || city);
      z.sub = T.airport + (reg ? ' · ' + regionName(reg) : '');
      z.q = uniqQ([city, reg ? geoName(reg) : '', C.q]);
      z.label = city || apObj.code;
      z.a = reg; z.code = apObj.code;
      return z;
    }
    if (s.city && s.a) {
      z.title = s.city;
      z.sub = T.city + ' · ' + regionName(s.a);
      z.q = uniqQ([s.city, geoName(s.a), C.q]);
      z.label = s.city;
      z.a = s.a; z.code = s.a;
      return z;
    }
    if (s.a && geo()[s.a]) {
      z.title = regionName(s.a);
      z.sub = (T[C.unit] || T.region) + ' · ' + s.a;
      z.q = [geoName(s.a), C.q].join(' ');
      z.label = regionName(s.a);
      z.a = s.a; z.code = s.a;
    }
    return z;
  }

  function airportsFor(a) {
    var list = airports();
    if (!a) return list.filter(function (x) { return x.major !== false; });
    return list.filter(function (x) { return apRegions(x).indexOf(a) >= 0; });
  }

  function stateRulesHtml(a) {
    if (!C.stateRules || !a || !window.USA_RULES || !window.USA_RULES[a]) return '';
    var r = window.USA_RULES[a];
    var h = '<div class="pcm-block pcm-state"><h3>' + esc(T.stateRules) + '</h3><dl class="pcm-kv">';
    if (r.cvi) h += '<dt>' + esc(T.cvi) + '</dt><dd>' + esc(r.cvi) + '</dd>';
    if (r.rabies) h += '<dt>' + esc(T.rabies) + '</dt><dd>' + esc(r.rabies) + '</dd>';
    h += '</dl>';
    if (r.notes) h += '<p class="pcm-note">' + esc(r.notes) + '</p>';
    if (r.src) h += '<p class="pcm-src"><a href="' + esc(r.src) + '" target="_blank" rel="noopener noreferrer">' + esc(T.source) + ' ↗</a></p>';
    return h + '</div>';
  }

  /* Region-specific rule from the page's own verified map data (e.g. breed bans). */
  function specialHtml(a) {
    var d = window.PPC_MAP && window.PPC_MAP.data;
    var sp = a && d && d.special && d.special[a];
    if (!sp || !sp.title || !sp.rule) return '';
    var src = sp.src ? '<p class="pcm-src">' + esc(T.source) + (C.lang === 'fr' ? ' : ' : ': ') + '<a href="' + esc(sp.src) + '" target="_blank" rel="noopener noreferrer">' + esc(sp.src.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]) + '</a></p>' : '';
    return '<div class="pcm-block pcm-alert"><h3>⚠ ' + esc(T.alert) + ' · ' + esc(sp.title) + '</h3><p>' + esc(sp.rule) + '</p>' + src + '</div>';
  }
  function nationalHtml(collapsed) {
    if (!C.rules || !C.rules.length) return '';
    var body = '<ul class="pcm-rules">' + C.rules.map(function (r) {
      return '<li><b>' + esc(r[0]) + '</b> ' + esc(r[1]) + '</li>';
    }).join('') + '</ul>' + (C.src ? '<p class="pcm-src">' + esc(T.source) + (C.lang === 'fr' ? ' : ' : C.lang === 'ja' ? '：' : ': ') + esc(C.src) + '</p>' : '');
    if (collapsed) return '<details class="pcm-block pcm-nat"><summary>' + esc(C.natTitle) + '</summary>' + body + '</details>';
    return '<div class="pcm-block pcm-nat"><h3>' + esc(C.natTitle) + '</h3>' + body + '</div>';
  }

  function airportsHtml(z) {
    var list = airportsFor(z.a);
    var title = z.a ? T.airports : T.hubs;
    if (!list.length) return '<div class="pcm-block pcm-aps"><h3>' + esc(title) + '</h3><p class="pcm-muted">' + esc(T.noAp) + '</p></div>';
    if (!z.a && list.length > 10) list = list.slice(0, 10);
    return '<div class="pcm-block pcm-aps"><h3>' + esc(title) + '</h3><div class="pcm-chips">' + list.map(function (ap) {
      var on = ap.code === z.code ? ' aria-pressed="true"' : ' aria-pressed="false"';
      return '<button type="button" class="pcm-chip" data-pcm-ap="' + esc(ap.code) + '"' + on + '>✈ ' + esc(ap.code) + ' · ' + esc(apCity(ap)) + '</button>';
    }).join('') + '</div></div>';
  }

  function gmapsHtml(z) {
    var nt = ' <span class="pcm-sr">(' + esc(T.newTab) + ')</span>';
    function b(kind, icon, label) {
      return '<a class="pcm-gbtn" data-pcm-gm="' + kind + '" href="' + esc(gmUrl(GM_TERMS[kind], z.q)) + '" target="_blank" rel="noopener noreferrer"><span class="pcm-gi" aria-hidden="true">' + icon + '</span><span class="pcm-gl">' + esc(label) + '</span><span class="pcm-gz">' + esc(z.label) + '</span>' + nt + '</a>';
    }
    return '<div class="pcm-block pcm-gm"><h3>' + esc(T.gm) + '</h3><div class="pcm-gbtns">' +
      b('vet', '🩺', T.gVet) + b('air', '🐾', T.gAir) + b('hotel', '🏨', T.gHotel) + '</div></div>';
  }

  /* ---- legacy label patch (map card + "Full details" drawer) ----
     The legacy map engines print some UI labels in English on translated pages.
     Exact labels and a few patterns are swapped in place (text nodes, aria-label, title).
     Columns: en | fr | es | de | it | ja. Data sentences (clinic notes, transit rules) are not touched. */
  var LX = [
    ["Scroll over the map to zoom, drag to move.", "Faites défiler la carte pour zoomer, faites-la glisser pour la déplacer.", "Desplázate sobre el mapa para hacer zoom y arrástralo para moverlo.", "Über der Karte scrollen zum Zoomen, ziehen zum Verschieben.", "Scorri sulla mappa per lo zoom, trascinala per spostarla.", "地図上でスクロールしてズーム、ドラッグして移動します。", "지도 위에서 스크롤하여 확대·축소하고, 드래그하여 이동합니다."],
    ["Pinch with two fingers to zoom, swipe sideways to move the map.", "Pincez avec deux doigts pour zoomer, glissez latéralement pour déplacer la carte.", "Pellizca con dos dedos para hacer zoom y desliza de lado para mover el mapa.", "Mit zwei Fingern zoomen, seitlich wischen, um die Karte zu verschieben.", "Pizzica con due dita per lo zoom, scorri di lato per spostare la mappa.", "2本の指でピンチしてズーム、横にスワイプして地図を移動します。", "두 손가락으로 오므리거나 벌려 확대·축소하고, 옆으로 밀어 지도를 이동합니다."],
    ["States", "États", "Estados", "Bundesstaaten", "Stati", "州", "주"],
    ["Cities", "Villes", "Ciudades", "Städte", "Città", "都市", "도시"],
    ["Capital", "Capitale", "Capital", "Hauptstadt", "Capitale", "州都", "주도"],
    ["Regions", "Régions", "Regiones", "Regionen", "Regioni", "地域", "지역"],
    ["International airports", "Aéroports internationaux", "Aeropuertos internacionales", "Internationale Flughäfen", "Aeroporti internazionali", "国際空港", "국제공항"],
    ["Label colour legend", "Légende des couleurs", "Leyenda de colores", "Legende der Beschriftungen", "Legenda dei colori", "ラベルの凡例", "라벨 색상 범례"],
    ["Airport, linked to its city", "Aéroport, relié à sa ville", "Aeropuerto, unido a su ciudad", "Flughafen, mit seiner Stadt verbunden", "Aeroporto, collegato alla sua città", "空港（都市と線で結ばれています）", "공항(해당 도시와 선으로 연결)"],
    ["German flag colours (north → south)", "Couleurs du drapeau allemand (nord → sud)", "Colores de la bandera alemana (norte → sur)", "Farben der deutschen Flagge (Nord → Süd)", "Colori della bandiera tedesca (nord → sud)", "ドイツ国旗の色（北→南）", "독일 국기 색상(북 → 남)"],
    ["Main city", "Ville principale", "Ciudad principal", "Wichtige Stadt", "Città principale", "主要都市", "주요 도시"],
    ["Alert", "Alerte", "Alerta", "Warnung", "Avviso", "注意", "주의"],
    ["Province / territory", "Province / territoire", "Provincia / territorio", "Provinz / Territorium", "Provincia / territorio", "州・準州", "주 / 준주"],
    ["Division", "Division administrative", "División", "Verwaltungseinheit", "Divisione", "行政区域", "행정구역"],
    ["Airports", "Aéroports", "Aeropuertos", "Flughäfen", "Aeroporti", "空港", "공항"],
    ["Map zoom", "Zoom de la carte", "Zoom del mapa", "Karten-Zoom", "Zoom della mappa", "地図のズーム", "지도 확대·축소"],
    ["Zoom in", "Zoom avant", "Acercar", "Vergrößern", "Ingrandisci", "拡大", "확대"],
    ["Zoom out", "Zoom arrière", "Alejar", "Verkleinern", "Riduci", "縮小", "축소"],
    ["Reset map view", "Réinitialiser la vue", "Restablecer la vista", "Kartenansicht zurücksetzen", "Ripristina la vista", "表示をリセット", "지도 보기 초기화"],
    ["USA map · state panel", "Carte des États-Unis · panneau de l’État", "Mapa de EE. UU. · panel del estado", "USA-Karte · Bundesstaat", "Mappa USA · pannello dello Stato", "アメリカ地図 · 州パネル", "미국 지도 · 주 패널"],
    ["Vet + laws", "Vétérinaire + lois", "Veterinario + leyes", "Tierarzt + Gesetze", "Veterinario + leggi", "獣医＋法律", "수의 + 규정"],
    ["Road / rail", "Route / rail", "Carretera / tren", "Straße / Bahn", "Strada / treno", "道路／鉄道", "도로 / 철도"],
    ["Plane", "Avion", "Avión", "Flugzeug", "Aereo", "飛行機", "항공편"],
    ["Hotel", "Hôtel", "Hotel", "Hotel", "Hotel", "ホテル", "호텔"],
    ["Main cities", "Villes principales", "Ciudades principales", "Wichtigste Städte", "Città principali", "主な都市", "주요 도시"],
    ["Pet mover partner", "Partenaire de transport d’animaux", "Socio de transporte de mascotas", "Partner für Tiertransporte", "Partner per il trasporto di animali", "ペット輸送パートナー", "반려동물 운송 파트너"],
    ["Special entry rules", "Règles d’entrée particulières", "Reglas de entrada especiales", "Besondere Einreiseregeln", "Regole d’ingresso speciali", "特別な入国規則", "특별 입국 규정"],
    ["Federal rules (apply in every state)", "Règles fédérales (valables dans tous les États)", "Reglas federales (en todos los estados)", "Bundesregeln (gelten in allen Bundesstaaten)", "Regole federali (valide in tutti gli Stati)", "連邦規則（全州に適用）", "연방 규정(모든 주에 적용)"],
    ["Health certificate", "Certificat sanitaire", "Certificado sanitario", "Gesundheitszeugnis", "Certificato sanitario", "健康証明書", "건강증명서"],
    ["Rabies", "Rage", "Rabia", "Tollwut", "Rabbia", "狂犬病", "광견병"],
    ["Official", "Officiel", "Oficial", "Offiziell", "Ufficiale", "公式", "공식"],
    ["Search", "Recherche", "Búsqueda", "Suche", "Ricerca", "検索", "검색"],
    ["Site", "Site", "Sitio", "Website", "Sito", "サイト", "사이트"],
    ["Rides", "Trajets en voiture", "Viajes en coche", "Fahrdienste", "Corse in auto", "配車", "이동 수단"],
    ["Rides from the airport", "Trajets depuis l’aéroport", "Viajes desde el aeropuerto", "Fahrten ab dem Flughafen", "Corse dall’aeroporto", "空港からの移動", "공항에서의 이동"],
    ["Rail and bus", "Train et bus", "Tren y autobús", "Bahn und Bus", "Treno e autobus", "鉄道とバス", "철도 및 버스"],
    ["Airline pet policies", "Règles des compagnies pour les animaux", "Políticas de mascotas de las aerolíneas", "Haustierregeln der Airlines", "Regole delle compagnie per gli animali", "航空会社のペット規定", "항공사 반려동물 규정"],
    ["Cabin, fees, hold", "Cabine, frais, soute", "Cabina, tarifas, bodega", "Kabine, Gebühren, Frachtraum", "Cabina, tariffe, stiva", "客室・料金・貨物室", "기내, 요금, 화물칸"],
    ["Airports on this map", "Aéroports de cette carte", "Aeropuertos de este mapa", "Flughäfen auf dieser Karte", "Aeroporti di questa mappa", "この地図の空港", "이 지도의 공항"],
    ["Only mapped airports are listed.", "Seuls les aéroports de la carte sont listés.", "Solo se listan los aeropuertos del mapa.", "Nur Flughäfen auf der Karte sind aufgeführt.", "Sono elencati solo gli aeroporti della mappa.", "地図上の空港のみ表示しています。", "지도에 표시된 공항만 나열됩니다."],
    ["Reserve the pet spot when you book", "Réservez la place de l’animal en même temps que le billet", "Reserva la plaza de la mascota al comprar el billete", "Platz für das Tier bei der Buchung reservieren", "Prenota il posto per l’animale quando acquisti il biglietto", "予約時にペットの枠を確保", "예약할 때 반려동물 자리를 함께 예약하십시오"],
    ["Pick a gold city for local taxis, transit and stations.", "Choisissez une ville dorée pour les taxis, transports et gares.", "Elige una ciudad dorada para taxis, transporte y estaciones.", "Goldene Stadt wählen für Taxis, Nahverkehr und Bahnhöfe.", "Scegli una città dorata per taxi, trasporti e stazioni.", "金色の都市を選ぶと、タクシー・交通機関・駅を表示します。", "금색 도시를 선택하면 현지 택시, 교통편, 역 정보를 볼 수 있습니다."],
    ["Hotel chains: pet fees & weight limits", "Chaînes hôtelières : frais et limites de poids", "Cadenas hoteleras: tarifas y límites de peso", "Hotelketten: Gebühren und Gewichtsgrenzen", "Catene alberghiere: tariffe e limiti di peso", "ホテルチェーン：ペット料金と体重制限", "호텔 체인: 반려동물 요금 및 무게 제한"],
    ["Chain rules, luxury hotels, dog parks", "Règles des chaînes, hôtels de luxe, parcs canins", "Reglas de cadenas, hoteles de lujo, parques para perros", "Kettenregeln, Luxushotels, Hundeparks", "Regole delle catene, hotel di lusso, aree cani", "チェーンの規定・高級ホテル・ドッグパーク", "체인 규정, 고급 호텔, 반려견 공원"],
    ["Informational list, not a partnership", "Liste informative, sans partenariat", "Lista informativa, sin asociación", "Informative Liste, keine Partnerschaft", "Elenco informativo, nessuna partnership", "情報提供のみ（提携ではありません）", "정보 제공용 목록이며 제휴가 아닙니다"],
    ["No federal rule between states: the destination state decides", "Pas de règle fédérale entre États : l’État de destination décide", "No hay regla federal entre estados: decide el estado de destino", "Keine Bundesregel zwischen Bundesstaaten: der Zielstaat entscheidet", "Nessuna regola federale tra Stati: decide lo Stato di destinazione", "州間に連邦規則はなく、到着先の州が決めます", "주 간 이동에 대한 연방 규정은 없으며, 도착 주가 결정합니다"],
    ["Airlines may want a health certificate within 10 days", "Les compagnies peuvent exiger un certificat de moins de 10 jours", "Las aerolíneas pueden pedir un certificado de menos de 10 días", "Airlines können ein Zeugnis von höchstens 10 Tagen verlangen", "Le compagnie possono chiedere un certificato di massimo 10 giorni", "航空会社は10日以内の健康証明書を求めることがあります", "항공사는 10일 이내에 발급된 건강증명서를 요구할 수 있습니다"],
    ["Full federal and state table (source for this map)", "Tableau fédéral et des États complet (source de cette carte)", "Tabla federal y estatal completa (fuente de este mapa)", "Vollständige Bundes- und Staatentabelle (Quelle dieser Karte)", "Tabella federale e statale completa (fonte di questa mappa)", "連邦・州の一覧表（この地図の出典）", "연방 및 주 전체 표(이 지도의 출처)"],
    ["Checked Oct 23, 2026 (live usa.html table)", "Vérifié le 23 oct. 2026 (tableau usa.html)", "Revisado el 23 oct. 2026 (tabla usa.html)", "Geprüft am 23. Okt. 2026 (Tabelle usa.html)", "Verificato il 23 ott. 2026 (tabella usa.html)", "2026年10月23日確認（usa.html の表）", "2026년 10월 23일 확인(usa.html 표 기준)"],
    ["· state law portal", "· portail législatif de l’État", "· portal legal del estado", "· Gesetzesportal des Bundesstaats", "· portale normativo dello Stato", "· 州法ポータル", "· 주 법령 포털"],
    ["State", "État", "Estado", "Bundesstaat", "Stato", "州", "주"],
    [". State rules still decide travel between states.", ". Les règles des États s’appliquent toujours entre États.", ". Las reglas estatales siguen rigiendo entre estados.", ". Zwischen Bundesstaaten gelten weiterhin deren Regeln.", ". Tra Stati valgono comunque le regole statali.", "。州間の移動には引き続き各州の規則が適用されます。", ". 주 간 이동에는 여전히 각 주의 규정이 적용됩니다."],
    ["Airlines may ask for a health and acclimation certificate signed by a licensed vet within 10 days. Book a USDA-accredited vet for the CVI and rabies certificate; keep paper and photo copies.", "Airlines may ask for a health and acclimation certificate signed by a licensed vet within 10 days. Book a USDA-accredited vet for the CVI and rabies certificate; keep paper and photo copies.", "Airlines may ask for a health and acclimation certificate signed by a licensed vet within 10 days. Book a USDA-accredited vet for the CVI and rabies certificate; keep paper and photo copies.", "Airlines may ask for a health and acclimation certificate signed by a licensed vet within 10 days. Book a USDA-accredited vet for the CVI and rabies certificate; keep paper and photo copies.", "Airlines may ask for a health and acclimation certificate signed by a licensed vet within 10 days. Book a USDA-accredited vet for the CVI and rabies certificate; keep paper and photo copies.", "Airlines may ask for a health and acclimation certificate signed by a licensed vet within 10 days. Book a USDA-accredited vet for the CVI and rabies certificate; keep paper and photo copies.", "항공사는 면허 수의사가 10일 이내에 서명한 건강 및 순응 증명서를 요구할 수 있습니다. CVI와 광견병 증명서는 USDA 인증 수의사에게 예약하고, 종이 사본과 사진 사본을 보관하십시오."],
    ["Airport traveler accessibility page", "Airport traveler accessibility page", "Airport traveler accessibility page", "Airport traveler accessibility page", "Airport traveler accessibility page", "Airport traveler accessibility page", "공항 여행객 접근성 페이지"],
    ["Amtrak: Pets on trains", "Amtrak: Pets on trains", "Amtrak: Pets on trains", "Amtrak: Pets on trains", "Amtrak: Pets on trains", "Amtrak: Pets on trains", "Amtrak: 기차 내 반려동물"],
    ["Amtrak: dogs and cats, 20 lb max incl. carrier, trips up to 7 hours, Coach (+Acela Business); reserve the pet spot.", "Amtrak: dogs and cats, 20 lb max incl. carrier, trips up to 7 hours, Coach (+Acela Business); reserve the pet spot.", "Amtrak: dogs and cats, 20 lb max incl. carrier, trips up to 7 hours, Coach (+Acela Business); reserve the pet spot.", "Amtrak: dogs and cats, 20 lb max incl. carrier, trips up to 7 hours, Coach (+Acela Business); reserve the pet spot.", "Amtrak: dogs and cats, 20 lb max incl. carrier, trips up to 7 hours, Coach (+Acela Business); reserve the pet spot.", "Amtrak: dogs and cats, 20 lb max incl. carrier, trips up to 7 hours, Coach (+Acela Business); reserve the pet spot.", "Amtrak: 개와 고양이, 이동장 포함 최대 20 lb, 최대 7시간 여정, Coach(+Acela Business). 반려동물 자리를 예약하십시오."],
    ["Book your pet's in-cabin or cargo spot directly with the airline (pet space per flight is limited). Many airlines ask for a health certificate issued within 10 days.", "Book your pet's in-cabin or cargo spot directly with the airline (pet space per flight is limited). Many airlines ask for a health certificate issued within 10 days.", "Book your pet's in-cabin or cargo spot directly with the airline (pet space per flight is limited). Many airlines ask for a health certificate issued within 10 days.", "Book your pet's in-cabin or cargo spot directly with the airline (pet space per flight is limited). Many airlines ask for a health certificate issued within 10 days.", "Book your pet's in-cabin or cargo spot directly with the airline (pet space per flight is limited). Many airlines ask for a health certificate issued within 10 days.", "Book your pet's in-cabin or cargo spot directly with the airline (pet space per flight is limited). Many airlines ask for a health certificate issued within 10 days.", "반려동물의 기내 또는 화물칸 자리는 항공사에 직접 예약하십시오(항공편별 반려동물 자리는 제한되어 있습니다). 많은 항공사가 10일 이내에 발급된 건강증명서를 요구합니다."],
    ["Buses & local transit", "Buses & local transit", "Buses & local transit", "Buses & local transit", "Buses & local transit", "Buses & local transit", "버스 및 현지 교통"],
    ["Cats, dogs and other pets entering from another country", "Cats, dogs and other pets entering from another country", "Cats, dogs and other pets entering from another country", "Cats, dogs and other pets entering from another country", "Cats, dogs and other pets entering from another country", "Cats, dogs and other pets entering from another country", "다른 국가에서 입국하는 고양이, 개 및 기타 반려동물"],
    ["Clinics in this state", "Clinics in this state", "Clinics in this state", "Clinics in this state", "Clinics in this state", "Clinics in this state", "이 주의 동물병원"],
    ["Commuter rail to the suburbs", "Commuter rail to the suburbs", "Commuter rail to the suburbs", "Commuter rail to the suburbs", "Commuter rail to the suburbs", "Commuter rail to the suburbs", "교외로 가는 통근 열차"],
    ["Dog & cat to Hawaii", "Dog & cat to Hawaii", "Dog & cat to Hawaii", "Dog & cat to Hawaii", "Dog & cat to Hawaii", "Dog & cat to Hawaii", "하와이로 가는 개와 고양이"],
    ["Export health certificates (endorsed by APHIS)", "Export health certificates (endorsed by APHIS)", "Export health certificates (endorsed by APHIS)", "Export health certificates (endorsed by APHIS)", "Export health certificates (endorsed by APHIS)", "Export health certificates (endorsed by APHIS)", "수출 건강증명서(APHIS 배서)"],
    ["Federal rule for service dogs in the cabin", "Federal rule for service dogs in the cabin", "Federal rule for service dogs in the cabin", "Federal rule for service dogs in the cabin", "Federal rule for service dogs in the cabin", "Federal rule for service dogs in the cabin", "기내 보조견에 관한 연방 규정"],
    ["Greyhound / FlixBus", "Greyhound / FlixBus", "Greyhound / FlixBus", "Greyhound / FlixBus", "Greyhound / FlixBus", "Greyhound / FlixBus", "Greyhound / FlixBus"],
    ["Hawaii airports official page", "Hawaii airports official page", "Hawaii airports official page", "Hawaii airports official page", "Hawaii airports official page", "Hawaii airports official page", "하와이 공항 공식 페이지"],
    ["Hawaii trips also need the FAVN rabies test and the quarantine steps above.", "Hawaii trips also need the FAVN rabies test and the quarantine steps above.", "Hawaii trips also need the FAVN rabies test and the quarantine steps above.", "Hawaii trips also need the FAVN rabies test and the quarantine steps above.", "Hawaii trips also need the FAVN rabies test and the quarantine steps above.", "Hawaii trips also need the FAVN rabies test and the quarantine steps above.", "하와이 여행에는 FAVN 광견병 검사와 위의 검역 절차도 필요합니다."],
    ["Licensed taxis & rideshare rules", "Licensed taxis & rideshare rules", "Licensed taxis & rideshare rules", "Licensed taxis & rideshare rules", "Licensed taxis & rideshare rules", "Licensed taxis & rideshare rules", "면허 택시 및 차량 호출 규정"],
    ["Licensed taxis", "Licensed taxis", "Licensed taxis", "Licensed taxis", "Licensed taxis", "Licensed taxis", "면허 택시"],
    ["No clinic listed for this state yet.", "No clinic listed for this state yet.", "No clinic listed for this state yet.", "No clinic listed for this state yet.", "No clinic listed for this state yet.", "No clinic listed for this state yet.", "이 주에 등록된 동물병원이 아직 없습니다."],
    ["Official clinic site", "Official clinic site", "Official clinic site", "Official clinic site", "Official clinic site", "Official clinic site", "공식 동물병원 사이트"],
    ["Official hospital page", "Official hospital page", "Official hospital page", "Official hospital page", "Official hospital page", "Official hospital page", "공식 동물병원 페이지"],
    ["Official hospital page; serves Wilmington", "Official hospital page; serves Wilmington", "Official hospital page; serves Wilmington", "Official hospital page; serves Wilmington", "Official hospital page; serves Wilmington", "Official hospital page; serves Wilmington", "공식 동물병원 페이지, 윌밍턴 지역 진료"],
    ["Official pet or relief page", "Official pet or relief page", "Official pet or relief page", "Official pet or relief page", "Official pet or relief page", "Official pet or relief page", "공식 반려동물 또는 배변 구역 페이지"],
    ["One clinic for this city. Informational only, not a partner. Confirm services, USDA accreditation and fees with the clinic.", "One clinic for this city. Informational only, not a partner. Confirm services, USDA accreditation and fees with the clinic.", "One clinic for this city. Informational only, not a partner. Confirm services, USDA accreditation and fees with the clinic.", "One clinic for this city. Informational only, not a partner. Confirm services, USDA accreditation and fees with the clinic.", "One clinic for this city. Informational only, not a partner. Confirm services, USDA accreditation and fees with the clinic.", "One clinic for this city. Informational only, not a partner. Confirm services, USDA accreditation and fees with the clinic.", "이 도시의 동물병원 1곳입니다. 정보 제공용이며 제휴 업체가 아닙니다. 서비스, USDA 인증, 요금은 해당 동물병원에 확인하십시오."],
    ["One clinic per listed city. Informational only, not a partner. Confirm services, USDA accreditation and fees with the clinic.", "One clinic per listed city. Informational only, not a partner. Confirm services, USDA accreditation and fees with the clinic.", "One clinic per listed city. Informational only, not a partner. Confirm services, USDA accreditation and fees with the clinic.", "One clinic per listed city. Informational only, not a partner. Confirm services, USDA accreditation and fees with the clinic.", "One clinic per listed city. Informational only, not a partner. Confirm services, USDA accreditation and fees with the clinic.", "One clinic per listed city. Informational only, not a partner. Confirm services, USDA accreditation and fees with the clinic.", "기재된 도시마다 동물병원 1곳입니다. 정보 제공용이며 제휴 업체가 아닙니다. 서비스, USDA 인증, 요금은 해당 동물병원에 확인하십시오."],
    ["One pet per trip, surcharge in the upfront fare", "One pet per trip, surcharge in the upfront fare", "One pet per trip, surcharge in the upfront fare", "One pet per trip, surcharge in the upfront fare", "One pet per trip, surcharge in the upfront fare", "One pet per trip, surcharge in the upfront fare", "1회 이동당 반려동물 1마리, 사전 요금에 추가 요금 포함"],
    ["One well-behaved animal; US only; extra fee", "One well-behaved animal; US only; extra fee", "One well-behaved animal; US only; extra fee", "One well-behaved animal; US only; extra fee", "One well-behaved animal; US only; extra fee", "One well-behaved animal; US only; extra fee", "암전한 동물 1마리, 미국 국내만, 추가 요금"],
    ["Port of Seattle pet-relief page", "Port of Seattle pet-relief page", "Port of Seattle pet-relief page", "Port of Seattle pet-relief page", "Port of Seattle pet-relief page", "Port of Seattle pet-relief page", "시애틀항 반려동물 배변 구역 페이지"],
    ["Quarantine, FAVN and direct airport release", "Quarantine, FAVN and direct airport release", "Quarantine, FAVN and direct airport release", "Quarantine, FAVN and direct airport release", "Quarantine, FAVN and direct airport release", "Quarantine, FAVN and direct airport release", "검역, FAVN, 공항 즉시 인도"],
    ["Sanitary / vet visit", "Sanitary / vet visit", "Sanitary / vet visit", "Sanitary / vet visit", "Sanitary / vet visit", "Sanitary / vet visit", "위생 / 수의사 방문"],
    ["Service animals only, no pets (carrier policy; verify)", "Service animals only, no pets (carrier policy; verify)", "Service animals only, no pets (carrier policy; verify)", "Service animals only, no pets (carrier policy; verify)", "Service animals only, no pets (carrier policy; verify)", "Service animals only, no pets (carrier policy; verify)", "보조동물만 가능, 반려동물 불가(운송사 규정, 확인 필요)"],
    ["Station page · then book on amtrak.com", "Station page · then book on amtrak.com", "Station page · then book on amtrak.com", "Station page · then book on amtrak.com", "Station page · then book on amtrak.com", "Station page · then book on amtrak.com", "역 페이지 · 이후 amtrak.com에서 예약"],
    ["Taxis & rideshare", "Taxis & rideshare", "Taxis & rideshare", "Taxis & rideshare", "Taxis & rideshare", "Taxis & rideshare", "택시 및 차량 호출"],
    ["Trains", "Trains", "Trains", "Trains", "Trains", "Trains", "기차"],
    ["Use the directory or the USDA accredited-vet search, then confirm with the clinic.", "Use the directory or the USDA accredited-vet search, then confirm with the clinic.", "Use the directory or the USDA accredited-vet search, then confirm with the clinic.", "Use the directory or the USDA accredited-vet search, then confirm with the clinic.", "Use the directory or the USDA accredited-vet search, then confirm with the clinic.", "Use the directory or the USDA accredited-vet search, then confirm with the clinic.", "안내 목록이나 USDA 인증 수의사 검색을 이용한 뒤 해당 동물병원에 확인하십시오."],
    ["After landing, taxis, trains and hotels continue on the city panel.", "After landing, taxis, trains and hotels continue on the city panel.", "After landing, taxis, trains and hotels continue on the city panel.", "After landing, taxis, trains and hotels continue on the city panel.", "After landing, taxis, trains and hotels continue on the city panel.", "After landing, taxis, trains and hotels continue on the city panel.", "착륙 후에는 도시 패널에서 택시, 기차, 호텔 정보를 이어서 확인하십시오."],
    ["State laws for", "State laws for", "State laws for", "State laws for", "State laws for", "State laws for", "주 법령:"],
    ["Taxis", "Taxis", "Taxis", "Taxis", "Taxis", "Taxis", "택시"]
  ];
  var LP = [
    [/^(.+) entry rules$/, ["Règles d’entrée : $1", "Reglas de entrada: $1", "Einreiseregeln: $1", "Regole d’ingresso: $1", "$1 の入国規則", "$1 입국 규정"]],
    [/^State laws for (.+)$/, ["Lois de l’État : $1", "Leyes estatales: $1", "Gesetze des Bundesstaats: $1", "Leggi dello Stato: $1", "$1 の州法", "$1 주 법령"]],
    [/^Clinic for (.+)$/, ["Clinique pour $1", "Clínica para $1", "Klinik für $1", "Clinica per $1", "$1 の動物病院", "$1 동물병원"]],
    [/^Clinics in this state \((\d+)\)$/, ["Cliniques dans cet État ($1)", "Clínicas en este estado ($1)", "Kliniken in diesem Bundesstaat ($1)", "Cliniche in questo Stato ($1)", "この州の動物病院（$1）", "이 주의 동물병원($1)"]],
    [/^Airports serving (.+)$/, ["Aéroports desservant $1", "Aeropuertos de $1", "Flughäfen für $1", "Aeroporti di $1", "$1 の空港", "$1 운항 공항"]],
    [/^Other airports for (.+)$/, ["Autres aéroports pour $1", "Otros aeropuertos de $1", "Weitere Flughäfen für $1", "Altri aeroporti di $1", "$1 のその他の空港", "$1의 기타 공항"]],
    [/^(.+) · city booking guide$/, ["$1 · guide de réservation", "$1 · guía de reservas", "$1 · Buchungsguide", "$1 · guida alle prenotazioni", "$1 · 予約ガイド", "$1 · 도시 예약 가이드"]],
    [/^(.+): official entry requirements$/, ["$1 : conditions d’entrée officielles", "$1: requisitos oficiales de entrada", "$1: offizielle Einreisebestimmungen", "$1: requisiti ufficiali d’ingresso", "$1：公式の入国要件", "$1: 공식 입국 요건"]],
    [/^Open (.+): taxis, rail, hotels$/, ["Ouvrir $1 : taxis, trains, hôtels", "Abrir $1: taxis, tren, hoteles", "$1 öffnen: Taxis, Bahn, Hotels", "Apri $1: taxi, treni, hotel", "$1 を開く：タクシー・鉄道・ホテル", "$1 열기: 택시, 철도, 호텔"]],
    [/^(.+) \(capital\)$/, ["$1 (capitale)", "$1 (capital)", "$1 (Hauptstadt)", "$1 (capitale)", "$1（州都）", "$1 (주도)"]],
    [/^Open an airport for its relief page\. The dashed line on the map ties it to (.+)\.$/, ["Ouvrez un aéroport pour sa page d’espaces animaux. Le pointillé le relie à $1.", "Abre un aeropuerto para ver sus zonas para mascotas. La línea discontinua lo une a $1.", "Flughafen öffnen für seine Tierbereiche. Die gestrichelte Linie verbindet ihn mit $1.", "Apri un aeroporto per le sue aree per animali. La linea tratteggiata lo collega a $1.", "空港を開くとペットエリアを表示します。破線は $1 との結びつきを示します。", "공항을 열면 해당 배변 구역 페이지를 볼 수 있습니다. 지도의 점선은 공항과 $1을 연결합니다."]],
    [/^(.+?) \(special entry rules\), density tier (\d)$/, ["$1 (règles d’entrée particulières), densité $2", "$1 (reglas de entrada especiales), densidad $2", "$1 (besondere Einreiseregeln), Dichte $2", "$1 (regole d’ingresso speciali), densità $2", "$1（特別な入国規則）・密度 $2", "$1 (특별 입국 규정), 밀도 등급 $2"]],
    [/^(.+?), density tier (\d)$/, ["$1, densité $2", "$1, densidad $2", "$1, Dichte $2", "$1, densità $2", "$1・密度 $2", "$1, 밀도 등급 $2"]]
  ];

  var LP_KO = [
    [/^(.+) serves (.+)\. Relief areas are the airport’s; the airline still sets cabin and cargo rules\.$/, '$1 공항은 $2 지역을 담당합니다. 배변 구역은 공항이 운영하며, 기내 및 화물칸 규정은 항공사가 정합니다.'],
    [/^(.+) is in (.+)\. Taxis and hotels continue on the (.+) panel\.$/, '$1 공항은 $2에 있습니다. 택시와 호텔 정보는 $3 패널에서 이어서 확인하십시오.'],
    [/^After landing, taxis, trains and hotels continue on the (.+) city panel\.$/, '착륙 후에는 $1 도시 패널에서 택시, 기차, 호텔 정보를 이어서 확인하십시오.'],
    [/^PetPolicyCheck: pet-friendly hotels in (.+)$/, 'PetPolicyCheck: $1의 반려동물 동반 가능 호텔']
  ];
  var LI = { fr: 1, es: 2, de: 3, it: 4, ja: 5, ko: 6 }[C.lang] || 0;
  var LXMAP = null;
  function lx(s) {
    if (!LI || !s) return null;
    if (!LXMAP) { LXMAP = {}; LX.forEach(function (r) { LXMAP[r[0]] = r[LI]; }); }
    var t = s.replace(/\s+/g, ' ').trim();
    if (LXMAP.hasOwnProperty(t)) return s.replace(t, LXMAP[t]);
    for (var i = 0; i < LP.length; i++) {
      if (LP[i][0].test(t)) return s.replace(t, t.replace(LP[i][0], LP[i][1][LI - 1]));
    }
    if (C.lang === 'ko') {
      for (var q = 0; q < LP_KO.length; q++) {
        if (LP_KO[q][0].test(t)) return s.replace(t, t.replace(LP_KO[q][0], LP_KO[q][1]));
      }
    }
    return null;
  }
  var patching = false;
  function patchLegacy(root) {
    if (!LI || !root || patching) return;
    patching = true;
    try {
      var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, todo = [];
      while ((n = w.nextNode())) {
        var p = n.parentNode;
        if (!p || (p.closest && (p.closest('#pcm-panel') || p.closest('script,style')))) continue;
        var v = lx(n.nodeValue);
        if (v !== null && v !== n.nodeValue) todo.push([n, v]);
      }
      todo.forEach(function (x) { x[0].nodeValue = x[1]; });
      root.querySelectorAll('[aria-label],[title]').forEach(function (el) {
        if (el.closest('#pcm-panel')) return;
        ['aria-label', 'title'].forEach(function (a) {
          var v = el.getAttribute(a); if (!v) return;
          var r = lx(v); if (r !== null && r !== v) el.setAttribute(a, r);
        });
      });
    } finally { patching = false; }
  }

  var lastSig = null, panel = null, userAt = 0;
  function render(force) {
    panel = panel || document.getElementById('pcm-panel');
    if (!panel) return;
    var s = readSel();
    var sig = s ? [s.a, s.city, s.ap].join('|') : '';
    if (!force && sig === lastSig) return;
    var changed = lastSig !== null && sig !== lastSig;
    lastSig = sig;
    var z = zoneFor(s);
    var hasState = C.stateRules && z.a && window.USA_RULES && window.USA_RULES[z.a];
    var h = '<p class="pcm-eye">' + esc(C.eyebrow || C.name) + '</p>' +
      '<h2 class="pcm-h" id="pcm-h">' + esc(z.title) + '</h2>' +
      '<p class="pcm-sub">' + esc(z.sub) + '</p>';
    if (!z.a && C.pickHint) h += '<p class="pcm-hint">' + esc(C.pickHint) + '</p>';
    h += gmapsHtml(z);
    h += stateRulesHtml(z.a);
    if (!C.stateRules) h += specialHtml(z.a);
    h += nationalHtml(!!hasState);
    h += airportsHtml(z);
    h += '<div class="pcm-links"><a class="pcm-btn" href="' + esc(C.planner) + '">' + esc(T.plan) + '</a><a class="pcm-btn alt" href="' + esc(C.guide) + '">' + esc(T.guide) + '</a></div>';
    panel.innerHTML = h;
    panel.setAttribute('data-zone', z.code || C.q);
    var more = document.getElementById('pcm-more');
    if (more && changed && (s && (s.city || s.ap))) more.open = true;
    if (changed && Date.now() - userAt < 1500 && window.innerWidth < 980) {
      try { panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
    }
  }

  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    (window.requestAnimationFrame || setTimeout)(function () { queued = false; render(false); });
  }

  function onPanelClick(e) {
    var b = e.target.closest && e.target.closest('[data-pcm-ap]');
    if (!b) return;
    var code = b.getAttribute('data-pcm-ap');
    var el = document.querySelector('#map .ap[data-code="' + (window.CSS && CSS.escape ? CSS.escape(code) : code) + '"]');
    if (!el) return;
    userAt = Date.now();
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
  }

  function boot() {
    panel = document.getElementById('pcm-panel');
    var map = document.getElementById('map');
    if (!panel || !map) return;
    render(true);
    var mo = new MutationObserver(schedule);
    mo.observe(map, { subtree: true, attributes: true, attributeFilter: ['class'] });
    map.addEventListener('click', function () { userAt = Date.now(); }, true);
    panel.addEventListener('click', onPanelClick);
    var grid = document.getElementById('grid');
    if (grid) grid.addEventListener('click', function (e) {
      if (!(e.target.closest && e.target.closest('button'))) return;
      userAt = Date.now();
      setTimeout(function () {
        render(false);
        try { panel.scrollIntoView({ behavior: 'smooth', block: window.innerWidth < 980 ? 'start' : 'nearest' }); } catch (err) {}
      }, 30);
    });
    var pick = document.getElementById('pick');
    if (pick) pick.addEventListener('change', function () { userAt = Date.now(); });
    /* USA_RULES / airports may arrive after boot (sequential loader): refresh once they exist. */
    var tries = 0;
    (function wait() {
      if ((window.AIRPORTS || (window.PPC_MAP && window.PPC_MAP.airports)) && (!C.stateRules || window.USA_RULES) && map.querySelector('.st')) { render(true); return; }
      if (++tries < 100) setTimeout(wait, 100);
    })();
    /* Legacy label patch on translated pages (debounced; idempotent). */
    var root = document.querySelector('.pcm-root');
    if (root && LI) {
      var pq = null;
      var mo2 = new MutationObserver(function () {
        if (patching || pq) return;
        pq = setTimeout(function () { pq = null; patchLegacy(root); }, 60);
      });
      mo2.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'title'] });
      patchLegacy(root);
    }
    window.PCC_COUNTRY_MAP = { render: function () { render(true); }, gmUrl: gmUrl, readSel: readSel };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
