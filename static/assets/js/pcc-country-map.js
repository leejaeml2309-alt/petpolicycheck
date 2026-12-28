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
  /* Hidden sink for legacy engine (#panel) so removing #pcm-more never throws null.innerHTML */
  if (document.body && !document.getElementById('panel')) {
    var _sink = document.createElement('div');
    _sink.id = 'panel';
    _sink.hidden = true;
    _sink.setAttribute('aria-hidden', 'true');
    document.body.appendChild(_sink);
  }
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

  var PCC2_TXT = {
    en: {
      airportsTitle: 'International airports (pet entry)',
      airportsNote: 'Click an active gold airport card to open its full terminal & pet arrival guide.',
      soon: 'Sheet coming soon',
      liveLg: 'Airport with live guide',
      soonLg: 'Sheet coming soon',
      overviewLead: 'Select a region on the map to view official entry rules and international airport guides.'
    },
    fr: {
      airportsTitle: 'Aéroports internationaux (entrée animaux)',
      airportsNote: 'Cliquez sur une carte aéroport dorée pour ouvrir sa fiche complète des terminaux et de l’arrivée.',
      soon: 'Fiche bientôt disponible',
      liveLg: 'Aéroport avec fiche en ligne',
      soonLg: 'Fiche bientôt disponible',
      overviewLead: 'Sélectionnez une région sur la carte pour voir les règles d’entrée officielles et les fiches aéroports.'
    },
    es: {
      airportsTitle: 'Aeropuertos internacionales (entrada con mascotas)',
      airportsNote: 'Haz clic en una tarjeta dorada para abrir la guía completa de terminales y llegada con mascotas.',
      soon: 'Ficha próximamente',
      liveLg: 'Aeropuerto con guía activa',
      soonLg: 'Ficha próximamente',
      overviewLead: 'Selecciona una región en el mapa para ver las reglas oficiales de entrada y las fichas de aeropuertos.'
    },
    it: {
      airportsTitle: 'Aeroporti internazionali (ingresso animali)',
      airportsNote: 'Clicca su una scheda dorata per aprire la guida completa a terminal e arrivo animali.',
      soon: 'Scheda in arrivo',
      liveLg: 'Aeroporto con guida attiva',
      soonLg: 'Scheda in arrivo',
      overviewLead: 'Seleziona una regione sulla mappa per vedere le regole ufficiali di ingresso e le guide aeroportuali.'
    },
    de: {
      airportsTitle: 'Internationale Flughäfen (Einreise mit Haustier)',
      airportsNote: 'Klicken Sie auf eine goldene Flughafenkarte für den vollständigen Terminal- und Ankunftsguide.',
      soon: 'Demnächst verfügbar',
      liveLg: 'Flughafen mit aktivem Guide',
      soonLg: 'Demnächst verfügbar',
      overviewLead: 'Wählen Sie eine Region auf der Karte, um offizielle Einreiseregeln und Flughafen-Guides anzuzeigen.'
    },
    ja: {
      airportsTitle: '国際空港（ペット入国）',
      airportsNote: '金色の空港カードをクリックすると、ターミナル・ペット入国ガイドが開きます。',
      soon: 'ページ準備中',
      liveLg: 'ガイド公開中の空港',
      soonLg: 'ページ準備中',
      overviewLead: '地図上の地域をクリックすると、公式入国ルールと国際空港ガイドを表示します。'
    },
    ko: {
      airportsTitle: '국제공항 (반려동물 입국)',
      airportsNote: '활성화된 금색 공항 카드를 클릭하면 터미널 및 반려동물 입국 가이드로 이동합니다.',
      soon: '가이드 준비 중',
      liveLg: '가이드 공개 공항',
      soonLg: '가이드 준비 중',
      overviewLead: '지도에서 지역을 선택하면 공식 입국 규정과 국제공항 가이드를 확인할 수 있습니다.'
    }
  };
  var P2 = PCC2_TXT[C.lang] || PCC2_TXT.en;

  /* ---- legacy label patch (map card + "Full details" drawer) ----
     The legacy map engines print some UI labels in English on translated pages.
     Exact labels and a few patterns are swapped in place (text nodes, aria-label, title).
     Columns: en | fr | es | de | it | ja. Data sentences (clinic notes, transit rules) are not touched. */
  var LX = [
    ['Scroll over the map to zoom, drag to move.', 'Faites défiler la carte pour zoomer, faites-la glisser pour la déplacer.', 'Desplázate sobre el mapa para hacer zoom y arrástralo para moverlo.', 'Über der Karte scrollen zum Zoomen, ziehen zum Verschieben.', 'Scorri sulla mappa per lo zoom, trascinala per spostarla.', '地図上でスクロールしてズーム、ドラッグして移動します。'],
    ['Pinch with two fingers to zoom, swipe sideways to move the map.', 'Pincez avec deux doigts pour zoomer, glissez latéralement pour déplacer la carte.', 'Pellizca con dos dedos para hacer zoom y desliza de lado para mover el mapa.', 'Mit zwei Fingern zoomen, seitlich wischen, um die Karte zu verschieben.', 'Pizzica con due dita per lo zoom, scorri di lato per spostare la mappa.', '2本の指でピンチしてズーム、横にスワイプして地図を移動します。'],
    ['States', 'États', 'Estados', 'Bundesstaaten', 'Stati', '州'],
    ['Cities', 'Villes', 'Ciudades', 'Städte', 'Città', '都市'],
    ['Capital', 'Capitale', 'Capital', 'Hauptstadt', 'Capitale', '州都'],
    ['Regions', 'Régions', 'Regiones', 'Regionen', 'Regioni', '地域'],
    ['International airports', 'Aéroports internationaux', 'Aeropuertos internacionales', 'Internationale Flughäfen', 'Aeroporti internazionali', '国際空港'],
    ['Label colour legend', 'Légende des couleurs', 'Leyenda de colores', 'Legende der Beschriftungen', 'Legenda dei colori', 'ラベルの凡例'],
    ['Airport, linked to its city', 'Aéroport, relié à sa ville', 'Aeropuerto, unido a su ciudad', 'Flughafen, mit seiner Stadt verbunden', 'Aeroporto, collegato alla sua città', '空港（都市と線で結ばれています）'],
    ['German flag colours (north → south)', 'Couleurs du drapeau allemand (nord → sud)', 'Colores de la bandera alemana (norte → sur)', 'Farben der deutschen Flagge (Nord → Süd)', 'Colori della bandiera tedesca (nord → sud)', 'ドイツ国旗の色（北→南）'],
    ['Main city', 'Ville principale', 'Ciudad principal', 'Wichtige Stadt', 'Città principale', '主要都市'],
    ['Alert', 'Alerte', 'Alerta', 'Warnung', 'Avviso', '注意'],
    ['Province / territory', 'Province / territoire', 'Provincia / territorio', 'Provinz / Territorium', 'Provincia / territorio', '州・準州'],
    ['Division', 'Division administrative', 'División', 'Verwaltungseinheit', 'Divisione', '行政区域'],
    ['Airports', 'Aéroports', 'Aeropuertos', 'Flughäfen', 'Aeroporti', '空港'],
    ['Map zoom', 'Zoom de la carte', 'Zoom del mapa', 'Karten-Zoom', 'Zoom della mappa', '地図のズーム'],
    ['Zoom in', 'Zoom avant', 'Acercar', 'Vergrößern', 'Ingrandisci', '拡大'],
    ['Zoom out', 'Zoom arrière', 'Alejar', 'Verkleinern', 'Riduci', '縮小'],
    ['Reset map view', 'Réinitialiser la vue', 'Restablecer la vista', 'Kartenansicht zurücksetzen', 'Ripristina la vista', '表示をリセット'],
    ['USA map · state panel', 'Carte des États-Unis · panneau de l’État', 'Mapa de EE. UU. · panel del estado', 'USA-Karte · Bundesstaat', 'Mappa USA · pannello dello Stato', 'アメリカ地図 · 州パネル'],
    ['Vet + laws', 'Vétérinaire + lois', 'Veterinario + leyes', 'Tierarzt + Gesetze', 'Veterinario + leggi', '獣医＋法律'],
    ['Road / rail', 'Route / rail', 'Carretera / tren', 'Straße / Bahn', 'Strada / treno', '道路／鉄道'],
    ['Plane', 'Avion', 'Avión', 'Flugzeug', 'Aereo', '飛行機'],
    ['Hotel', 'Hôtel', 'Hotel', 'Hotel', 'Hotel', 'ホテル'],
    ['Main cities', 'Villes principales', 'Ciudades principales', 'Wichtigste Städte', 'Città principali', '主な都市'],
    ['Pet mover partner', 'Partenaire de transport d’animaux', 'Socio de transporte de mascotas', 'Partner für Tiertransporte', 'Partner per il trasporto di animali', 'ペット輸送パートナー'],
    ['Special entry rules', 'Règles d’entrée particulières', 'Reglas de entrada especiales', 'Besondere Einreiseregeln', 'Regole d’ingresso speciali', '特別な入国規則'],
    ['Federal rules (apply in every state)', 'Règles fédérales (valables dans tous les États)', 'Reglas federales (en todos los estados)', 'Bundesregeln (gelten in allen Bundesstaaten)', 'Regole federali (valide in tutti gli Stati)', '連邦規則（全州に適用）'],
    ['Health certificate', 'Certificat sanitaire', 'Certificado sanitario', 'Gesundheitszeugnis', 'Certificato sanitario', '健康証明書'],
    ['Rabies', 'Rage', 'Rabia', 'Tollwut', 'Rabbia', '狂犬病'],
    ['Official', 'Officiel', 'Oficial', 'Offiziell', 'Ufficiale', '公式'],
    ['Search', 'Recherche', 'Búsqueda', 'Suche', 'Ricerca', '検索'],
    ['Site', 'Site', 'Sitio', 'Website', 'Sito', 'サイト'],
    ['Rides', 'Trajets en voiture', 'Viajes en coche', 'Fahrdienste', 'Corse in auto', '配車'],
    ['Rides from the airport', 'Trajets depuis l’aéroport', 'Viajes desde el aeropuerto', 'Fahrten ab dem Flughafen', 'Corse dall’aeroporto', '空港からの移動'],
    ['Rail and bus', 'Train et bus', 'Tren y autobús', 'Bahn und Bus', 'Treno e autobus', '鉄道とバス'],
    ['Airline pet policies', 'Règles des compagnies pour les animaux', 'Políticas de mascotas de las aerolíneas', 'Haustierregeln der Airlines', 'Regole delle compagnie per gli animali', '航空会社のペット規定'],
    ['Cabin, fees, hold', 'Cabine, frais, soute', 'Cabina, tarifas, bodega', 'Kabine, Gebühren, Frachtraum', 'Cabina, tariffe, stiva', '客室・料金・貨物室'],
    ['Airports on this map', 'Aéroports de cette carte', 'Aeropuertos de este mapa', 'Flughäfen auf dieser Karte', 'Aeroporti di questa mappa', 'この地図の空港'],
    ['Only mapped airports are listed.', 'Seuls les aéroports de la carte sont listés.', 'Solo se listan los aeropuertos del mapa.', 'Nur Flughäfen auf der Karte sind aufgeführt.', 'Sono elencati solo gli aeroporti della mappa.', '地図上の空港のみ表示しています。'],
    ['Reserve the pet spot when you book', 'Réservez la place de l’animal en même temps que le billet', 'Reserva la plaza de la mascota al comprar el billete', 'Platz für das Tier bei der Buchung reservieren', 'Prenota il posto per l’animale quando acquisti il biglietto', '予約時にペットの枠を確保'],
    ['Pick a gold city for local taxis, transit and stations.', 'Choisissez une ville dorée pour les taxis, transports et gares.', 'Elige una ciudad dorada para taxis, transporte y estaciones.', 'Goldene Stadt wählen für Taxis, Nahverkehr und Bahnhöfe.', 'Scegli una città dorata per taxi, trasporti e stazioni.', '金色の都市を選ぶと、タクシー・交通機関・駅を表示します。'],
    ['Hotel chains: pet fees & weight limits', 'Chaînes hôtelières : frais et limites de poids', 'Cadenas hoteleras: tarifas y límites de peso', 'Hotelketten: Gebühren und Gewichtsgrenzen', 'Catene alberghiere: tariffe e limiti di peso', 'ホテルチェーン：ペット料金と体重制限'],
    ['Chain rules, luxury hotels, dog parks', 'Règles des chaînes, hôtels de luxe, parcs canins', 'Reglas de cadenas, hoteles de lujo, parques para perros', 'Kettenregeln, Luxushotels, Hundeparks', 'Regole delle catene, hotel di lusso, aree cani', 'チェーンの規定・高級ホテル・ドッグパーク'],
    ['Informational list, not a partnership', 'Liste informative, sans partenariat', 'Lista informativa, sin asociación', 'Informative Liste, keine Partnerschaft', 'Elenco informativo, nessuna partnership', '情報提供のみ（提携ではありません）'],
    ['No federal rule between states: the destination state decides', 'Pas de règle fédérale entre États : l’État de destination décide', 'No hay regla federal entre estados: decide el estado de destino', 'Keine Bundesregel zwischen Bundesstaaten: der Zielstaat entscheidet', 'Nessuna regola federale tra Stati: decide lo Stato di destinazione', '州間に連邦規則はなく、到着先の州が決めます'],
    ['Airlines may want a health certificate within 10 days', 'Les compagnies peuvent exiger un certificat de moins de 10 jours', 'Las aerolíneas pueden pedir un certificado de menos de 10 días', 'Airlines können ein Zeugnis von höchstens 10 Tagen verlangen', 'Le compagnie possono chiedere un certificato di massimo 10 giorni', '航空会社は10日以内の健康証明書を求めることがあります'],
    ['Full federal and state table (source for this map)', 'Tableau fédéral et des États complet (source de cette carte)', 'Tabla federal y estatal completa (fuente de este mapa)', 'Vollständige Bundes- und Staatentabelle (Quelle dieser Karte)', 'Tabella federale e statale completa (fonte di questa mappa)', '連邦・州の一覧表（この地図の出典）'],
    ['Checked Oct 23, 2026 (live usa.html table)', 'Vérifié le 23 oct. 2026 (tableau usa.html)', 'Revisado el 23 oct. 2026 (tabla usa.html)', 'Geprüft am 23. Okt. 2026 (Tabelle usa.html)', 'Verificato il 23 ott. 2026 (tabella usa.html)', '2026年10月23日確認（usa.html の表）'],
    ['· state law portal', '· portail législatif de l’État', '· portal legal del estado', '· Gesetzesportal des Bundesstaats', '· portale normativo dello Stato', '· 州法ポータル'],
    ['State', 'État', 'Estado', 'Bundesstaat', 'Stato', '州'],
    ['. State rules still decide travel between states.', '. Les règles des États s’appliquent toujours entre États.', '. Las reglas estatales siguen rigiendo entre estados.', '. Zwischen Bundesstaaten gelten weiterhin deren Regeln.', '. Tra Stati valgono comunque le regole statali.', '。州間の移動には引き続き各州の規則が適用されます。']
  ];
  var LP = [
    [/^(.+) entry rules$/, ['Règles d’entrée : $1', 'Reglas de entrada: $1', 'Einreiseregeln: $1', 'Regole d’ingresso: $1', '$1 の入国規則']],
    [/^State laws for (.+)$/, ['Lois de l’État : $1', 'Leyes estatales: $1', 'Gesetze des Bundesstaats: $1', 'Leggi dello Stato: $1', '$1 の州法']],
    [/^Clinic for (.+)$/, ['Clinique pour $1', 'Clínica para $1', 'Klinik für $1', 'Clinica per $1', '$1 の動物病院']],
    [/^Clinics in this state \((\d+)\)$/, ['Cliniques dans cet État ($1)', 'Clínicas en este estado ($1)', 'Kliniken in diesem Bundesstaat ($1)', 'Cliniche in questo Stato ($1)', 'この州の動物病院（$1）']],
    [/^Airports serving (.+)$/, ['Aéroports desservant $1', 'Aeropuertos de $1', 'Flughäfen für $1', 'Aeroporti di $1', '$1 の空港']],
    [/^Other airports for (.+)$/, ['Autres aéroports pour $1', 'Otros aeropuertos de $1', 'Weitere Flughäfen für $1', 'Altri aeroporti di $1', '$1 のその他の空港']],
    [/^(.+) · city booking guide$/, ['$1 · guide de réservation', '$1 · guía de reservas', '$1 · Buchungsguide', '$1 · guida alle prenotazioni', '$1 · 予約ガイド']],
    [/^(.+): official entry requirements$/, ['$1 : conditions d’entrée officielles', '$1: requisitos oficiales de entrada', '$1: offizielle Einreisebestimmungen', '$1: requisiti ufficiali d’ingresso', '$1：公式の入国要件']],
    [/^Open (.+): taxis, rail, hotels$/, ['Ouvrir $1 : taxis, trains, hôtels', 'Abrir $1: taxis, tren, hoteles', '$1 öffnen: Taxis, Bahn, Hotels', 'Apri $1: taxi, treni, hotel', '$1 を開く：タクシー・鉄道・ホテル']],
    [/^(.+) \(capital\)$/, ['$1 (capitale)', '$1 (capital)', '$1 (Hauptstadt)', '$1 (capitale)', '$1（州都）']],
    [/^Open an airport for its relief page\. The dashed line on the map ties it to (.+)\.$/, ['Ouvrez un aéroport pour sa page d’espaces animaux. Le pointillé le relie à $1.', 'Abre un aeropuerto para ver sus zonas para mascotas. La línea discontinua lo une a $1.', 'Flughafen öffnen für seine Tierbereiche. Die gestrichelte Linie verbindet ihn mit $1.', 'Apri un aeroporto per le sue aree per animali. La linea tratteggiata lo collega a $1.', '空港を開くとペットエリアを表示します。破線は $1 との結びつきを示します。']],
    [/^(.+?) \(special entry rules\), density tier (\d)$/, ['$1 (règles d’entrée particulières), densité $2', '$1 (reglas de entrada especiales), densidad $2', '$1 (besondere Einreiseregeln), Dichte $2', '$1 (regole d’ingresso speciali), densità $2', '$1（特別な入国規則）・密度 $2']],
    [/^(.+?), density tier (\d)$/, ['$1, densité $2', '$1, densidad $2', '$1, Dichte $2', '$1, densità $2', '$1・密度 $2']]
  ];
  var LI = { fr: 1, es: 2, de: 3, it: 4, ja: 5 }[C.lang] || 0;
  var LXMAP = null;
  function lx(s) {
    if (!LI || !s) return null;
    if (!LXMAP) { LXMAP = {}; LX.forEach(function (r) { LXMAP[r[0]] = r[LI]; }); }
    var t = s.replace(/\s+/g, ' ').trim();
    if (LXMAP.hasOwnProperty(t)) return s.replace(t, LXMAP[t]);
    for (var i = 0; i < LP.length; i++) {
      if (LP[i][0].test(t)) return s.replace(t, t.replace(LP[i][0], LP[i][1][LI - 1]));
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

  /* 2026-12-26 (Marc): Portugal-model right panel with clickable gold airport cards linking directly to /airport/XXX/
     and clean "Sheet coming soon" cards for airports without a live sheet yet. */
  var AP_GUIDES = 'ABQ AKL AMS ANC ATH ATL AUH AUS BCN BDL BHM BKK BNA BOG BOI BOS BRU BTV BWI BZN CDG CHS CLE CLT CMN CPT CRW DEL DEN DFW DSM DTW DUB DXB EWR FAR FCO FRA FSD GRU HKG HND HNL IAD IAH ICN ICT ILG IND IST JAC JAN JFK JNB KIX LAS LAX LHR LIS LIT MAD MCO MEL MEX MHT MIA MKE MNL MSP MSY MUC MXP NRT OKC OMA ORD PDX PHL PHX PVD PWM SAN SDF SEA SFO SIN SJO SLC STL SYD TPE VCE VIE YUL YVR YYZ ZRH'.split(' ');
  var AP_GUIDES_KO = 'ABQ AKL AMS ANC ATH ATL AUH AUS BCN BDL BHM BKK BNA BOG BOI BOS BRU BTV BWI BZN CDG CHS CLE CLT CMN CPT CRW DEL DEN DFW DSM DTW DUB DXB EWR FAR FCO FRA FSD GRU HKG HND HNL IAD IAH ICN ICT ILG IND IST JAC JAN JFK JNB KIX LAS LAX LHR LIS LIT MAD MCO MEL MEX MHT MIA MKE MNL MSP MSY MUC MXP NRT OKC OMA ORD PDX PHL PHX PVD PWM SAN SDF SEA SFO SIN SJO SLC STL SYD TPE VCE VIE YUL YVR YYZ ZRH'.split(' ');
  function apHasGuide(code) { return AP_GUIDES.indexOf(code) >= 0; }
  function apGuideHref(code) {
    var lang = C.lang || 'en';
    if (lang === 'ko') return AP_GUIDES_KO.indexOf(code) >= 0 ? '/ko/airport/' + code + '/' : '/airport/' + code + '/';
    if (['fr', 'es', 'it', 'de', 'ja'].indexOf(lang) >= 0) return '/' + lang + '/airport/' + code + '/';
    return '/airport/' + code + '/';
  }

  var AP_ALL_CTA = {
    en: 'All 97 airport guides →',
    fr: 'Voir les 97 fiches aéroports →',
    de: 'Alle 97 Flughafen-Guides →',
    es: 'Ver las 97 guías de aeropuertos →',
    it: 'Tutte le 97 guide aeroporti →',
    ja: '全97空港ガイドを見る →',
    ko: '전체 97개 공항 가이드 →'
  };
  var AP_SOON_MORE = {
    en: 'Additional airport sheets coming soon:',
    fr: 'Autres fiches aéroports bientôt disponibles :',
    de: 'Weitere Flughafen-Guides folgen in Kürze:',
    es: 'Otras fichas de aeropuertos próximamente:',
    it: 'Altre schede aeroporti in arrivo:',
    ja: 'その他の空港ガイドは順次公開予定：',
    ko: '추가 공항 가이드 순차 공개 예정:'
  };
  function apIndexHref() {
    var lang = C.lang || 'en';
    return ['fr', 'es', 'it', 'de', 'ja', 'ko'].indexOf(lang) >= 0 ? '/' + lang + '/airport/' : '/airport/';
  }

  function renderAirportsCards(list, selectedApCode) {
    if (!list || !list.length) return '';
    var lang = C.lang || 'en';
    var active = [], paused = [];
    for (var i = 0; i < list.length; i++) {
      if (apHasGuide(list[i].code || '')) active.push(list[i]);
      else paused.push(list[i]);
    }
    var html = '<div class="pcc2-ap-list">';
    html += active.map(function (ap) {
      var code = ap.code || '';
      var name = ap.name || apCity(ap) || code;
      var city = apCity(ap);
      var sub = city && name.toLowerCase().indexOf(city.toLowerCase()) < 0 ? city : (ap.role || city || '');
      var selCls = code === selectedApCode ? ' is-focused' : '';
      return '<a class="pcc2-ap-item is-active' + selCls + '" href="' + esc(apGuideHref(code)) + '">' +
        '<span class="pcc2-ap-code">' + esc(code) + '</span>' +
        '<span class="pcc2-ap-meta"><strong>' + esc(name) + '</strong>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' +
        '<span class="pcc2-ap-arr" aria-hidden="true">→</span>' +
      '</a>';
    }).join('');
    if (paused.length) {
      var codes = paused.map(function (ap) { return ap.code || ap.name || ''; }).filter(Boolean);
      html += '<div class="pcc2-ap-soon-compact">' +
        '<p class="pcc2-ap-soon-compact__txt"><strong>' + esc(AP_SOON_MORE[lang] || AP_SOON_MORE.en) + '</strong> ' +
        '<span class="pcc2-ap-soon-compact__codes" translate="no">' + esc(codes.join(' · ')) + '</span></p>' +
        '<a class="pcc2-ap-soon-compact__btn" href="' + esc(apIndexHref()) + '">' + esc(AP_ALL_CTA[lang] || AP_ALL_CTA.en) + '</a>' +
      '</div>';
    }
    html += '</div>';
    return html;
  }

  function airportsBlockHtml(z, s) {
    var list = airportsFor(z.a).slice();
    // Sort: selected airport first, then live guides first, then original order
    list.sort(function (a, b) {
      var sa = (s && s.ap && a.code === s.ap) ? 0 : 1;
      var sb = (s && s.ap && b.code === s.ap) ? 0 : 1;
      if (sa !== sb) return sa - sb;
      var la = apHasGuide(a.code) ? 0 : 1;
      var lb = apHasGuide(b.code) ? 0 : 1;
      return la - lb;
    });
    var isUsaOverview = !!(C.stateRules && !z.a);
    if (isUsaOverview) {
      var MAJOR_US = ['JFK', 'DEN', 'LAX', 'MIA', 'SEA', 'IAH'];
      var byCode = {};
      for (var ui = 0; ui < list.length; ui++) byCode[list[ui].code] = list[ui];
      var picked = [];
      for (var mi = 0; mi < MAJOR_US.length; mi++) {
        if (byCode[MAJOR_US[mi]]) picked.push(byCode[MAJOR_US[mi]]);
      }
      if (picked.length) list = picked;
    } else if (!z.a && list.length > 12) {
      list = list.slice(0, 12);
    }
    var title = P2.airportsTitle;
    if (!list.length) {
      var fallback = airportsFor(null).slice().sort(function (a, b) {
        return (apHasGuide(a.code) ? 0 : 1) - (apHasGuide(b.code) ? 0 : 1);
      }).slice(0, 8);
      return '<div class="pcc2-mp-block">' +
        '<h3>' + esc(title) + '</h3>' +
        '<p class="pcc2-mp-note">' + esc(T.noAp) + '</p>' +
        renderAirportsCards(fallback, null) +
      '</div>';
    }
    var hasLive = list.some(function (a) { return apHasGuide(a.code); });
    var usaExtraHtml = '';
    if (isUsaOverview) {
      var US_ALL_NOTE = {
        en: ['The 48 other US airport sheets (50/50 states) are available by clicking any state on the map or in the list below.', 'View all airports →'],
        fr: ['Les 48 autres fiches aéroports américains (50/50 États) sont accessibles en cliquant sur chaque État sur la carte ou dans la liste ci-dessous.', 'Voir tous les aéroports →'],
        es: ['Las otras 48 fichas de aeropuertos de EE. UU. (50/50 estados) están disponibles haciendo clic en cada estado del mapa o en la lista inferior.', 'Ver todos los aeropuertos →'],
        de: ['Die 48 weiteren US-Flughafen-Steckbriefe (50/50 Bundesstaaten) sind per Klick auf jeden Bundesstaat auf der Karte oder in der Liste unten abrufbar.', 'Alle Flughäfen ansehen →'],
        it: ['Le altre 48 schede degli aeroporti statunitensi (50/50 Stati) sono accessibili cliccando su ogni Stato sulla mappa o nell’elenco qui sotto.', 'Vedi tutti gli aeroporti →'],
        ja: ['他の48の米国空港ガイド（全50州対応）は、地図上の各州をクリックするか下のリストからご覧いただけます。', 'すべての空港を見る →'],
        ko: ['나머지 48개 미국 공항 가이드(50개 주 전체)는 지도에서 각 주를 클릭하거나 아래 목록에서 확인하실 수 있습니다.', '모든 공항 보기 →']
      };
      var uLang = C.lang || 'en';
      var uMsg = US_ALL_NOTE[uLang] || US_ALL_NOTE.en;
      var allApHref = (['fr', 'es', 'it', 'de', 'ja', 'ko'].indexOf(uLang) >= 0) ? '/' + uLang + '/airport/' : '/airport/';
      usaExtraHtml = '<div class="pcc2-us-all-note">' +
        '<p>' + esc(uMsg[0]) + '</p>' +
        '<a class="pcc2-us-all-link" href="' + esc(allApHref) + '">' + esc(uMsg[1]) + '</a>' +
      '</div>';
    }
    return '<div class="pcc2-mp-block">' +
      '<h3>' + esc(title) + '</h3>' +
      (hasLive ? '<p class="pcc2-mp-note">' + esc(P2.airportsNote) + '</p>' : '') +
      renderAirportsCards(list, s && s.ap ? s.ap : null) +
      usaExtraHtml +
    '</div>';
  }

  function markAirports() {
    var map = document.getElementById('map');
    if (!map) return;
    var aps = map.querySelectorAll('.ap[data-code]');
    var live = 0, soon = 0;
    for (var i = 0; i < aps.length; i++) {
      var c = aps[i].getAttribute('data-code');
      var ok = apHasGuide(c);
      aps[i].classList.toggle('pcc-ap-live', ok);
      aps[i].classList.toggle('pcc-ap-soon', !ok);
      if (ok) live++; else soon++;
    }
    var legend = document.querySelector('.mapcard .legend, .mapcard .lbl-legend');
    if (legend && aps.length > 1 && live && soon && !document.querySelector('.mapcard .pcm-aplegend')) {
      var d = document.createElement('div');
      d.className = 'pcm-aplegend';
      d.innerHTML = '<span class="lg-live"><i aria-hidden="true"></i>' + esc(P2.liveLg) + '</span><span class="lg-soon"><i aria-hidden="true"></i>' + esc(P2.soonLg) + '</span>';
      legend.parentNode.insertBefore(d, legend.nextSibling);
    }
  }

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
    var eyebrow = z.a || (s && s.ap) ? z.sub : T.country;
    var h = '<div class="pcc2-mp-eyebrow">' + esc(eyebrow) + '</div>' +
      '<h2 class="pcm-h" id="pcm-h">' + esc(z.title) + '</h2>';
    if (!z.a) {
      h += '<p class="pcc2-mp-lead">' + esc(P2.overviewLead) + '</p>';
    }
    if (hasState) h += stateRulesHtml(z.a);
    if (!C.stateRules) h += specialHtml(z.a);
    h += airportsBlockHtml(z, s);
    h += nationalHtml(!!hasState);
    h += '<div class="pcc2-mp-actions">' +
      '<a class="bp-cta-btn" href="' + esc(C.guide) + '">' + esc(T.guide) + '</a>' +
      '<a class="bp-cta-btn" href="' + esc(C.planner) + '">' + esc(T.plan) + '</a>' +
    '</div>';
    panel.innerHTML = h;
    panel.setAttribute('data-zone', z.code || C.q);
    markAirports();
    if (changed && Date.now() - userAt < 1500 && window.innerWidth < 860) {
      try { panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
    }
  }

  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    (window.requestAnimationFrame || setTimeout)(function () { queued = false; render(false); });
  }

  function onPanelClick() {}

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
