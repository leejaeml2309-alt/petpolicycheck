/* ppc-jfk-blueprint.js · 20261201jfk3
   Interactive terminal filter for the JFK aerospace-blueprint schematic.
   Security / customs / pet-document checks are a sober red zone only — no checkpoint interiors. */
(function () {
  "use strict";

  var LANG = ((document.documentElement.lang || "en") + "").slice(0, 2);
  if (!/^(en|es|fr|de|it|ja)$/.test(LANG)) LANG = "en";

  var T = {
    en: {
      loopTitle: "JFK terminal loop and AirTrain — original PetPolicyCheck schematic",
      loopDesc: "Original illustrative plan of public passenger terminals T1, T4, T5, T7 and T8 around the central AirTrain loop, with verified pre-security and post-security pet relief markers. Not an official airport map and not traced from one.",
      flowTitle: "Passenger and pet path from the terminal entrance door to the boarding gate",
      flowDesc: "General terminal shape showing the public path: arrival and entrance with a pre-security relief check, check-in, a sober red zone for security, customs and pet document checks with no interior layout, a post-security pet relief area, and the boarding gate.",
      sheet: "Public passenger areas only · relative positions · not a surveyed official map",
      airtrain: "AIRTRAIN",
      north: "N",
      ark1: "THE ARK AT JFK",
      ark2: "78A N. Boundary Road · Cargo Area D",
      ark3: "Cargo animal care (ARK Pet Oasis) — not a passenger-terminal relief area",
      t6: "T6 listed as coming soon (Q4 2026) — not an active passenger terminal on this sheet",
      pre: "PRE",
      post: "POST",
      rooftop: "Rooftop · Gate 528",
      b31: "B31–B33",
      doorf: "Baggage / Door F",
      l1: "Arrivals L1",
      s1: "1. Arrival / Entrance",
      s1b: "Pre-security relief check",
      s2: "2. Check-in",
      s2b: "Pet fee, carrier check, cabin tag",
      s3: "3. Security, Customs & Pet Document Check",
      s3b: "Remove pet from carrier; carry in arms at TSA. Customs / agriculture pet declaration on international arrival.",
      s4: "4. Pet Relief Area",
      s4b: "Post-security relief inside the terminal",
      s5: "5. Boarding Gate",
      s5b: "Pet secured in carrier for under-seat stowage",
      path: "Passenger + pet path",
      door: "Entrance door",
      gate: "Gate",
      cards: {
        all: {
          title: "Five active passenger terminals",
          html:
            '<span class="jfk-bp-chip">T1 · T4 · T5 · T7 · T8</span>' +
            "<p>JFK’s passenger terminals stand around a central roadway and AirTrain loop: <strong>T1, T4, T5, T7 and T8</strong> (official JFK terminals pages and official walk times, read 1 Dec 2026). Terminals are not connected after security — take the AirTrain and be screened again.</p>" +
            "<p>The airport confirms service-animal and pet relief areas at all terminals. <strong>Solid green markers</strong> are pinpointed from official pages or existing PCC sources. <strong>Dashed green markers</strong> mean a relief area is confirmed at that terminal; the exact door or gate is on the official map.</p>" +
            "<p>Terminal 6 is listed by the airport as coming soon (Q4 2026) and is not shown here as an active passenger terminal.</p>" +
            '<p class="jfk-bp-src">Sources: <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">JFK terminals</a> · <a href="https://www.jfkairport.com/explore-jfk/accessibility-services" rel="noopener noreferrer" target="_blank">Accessibility / SARAs</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Official relief-area map</a> · <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-6/coming-soon" rel="noopener noreferrer" target="_blank">T6 coming soon</a></p>'
        },
        T1: {
          title: "Terminal 1",
          html:
            '<span class="jfk-bp-chip">International</span>' +
            "<p>Serves major international airlines including Air France, Turkish Airlines, Lufthansa, SWISS and Korean Air (official JFK Terminal 1 page).</p>" +
            '<p><span class="jfk-bp-chip pre">Pre-security</span> The airport confirms a relief area at this terminal. The exact curbside or arrivals point is not pinpointed in official JFK HTML pages or existing PCC sources (7 Nov 2026) — verify on the official map.</p>' +
            '<p><span class="jfk-bp-chip post warn">Post-security</span> No pinpointed post-security location in those same sources. If you are already through security, ask terminal staff before leaving the sterile area.</p>' +
            '<p class="jfk-bp-src">Sources: <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">JFK terminals</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Official map</a></p>'
        },
        T4: {
          title: "Terminal 4",
          html:
            '<span class="jfk-bp-chip">Delta · international</span>' +
            "<p>One of JFK’s largest terminals; the official T4 page confirms pet relief areas on site. Delta and international airlines operate here.</p>" +
            '<p><span class="jfk-bp-chip pre">Pre-security</span> Outside, Arrivals Level 1. Exact spot: verify on site.</p>' +
            '<p><span class="jfk-bp-chip post">Post-security</span> Concourse B, between Gates B31 and B33. Level: verify on site.</p>' +
            '<p class="jfk-bp-src">Sources: existing PCC record (7 Nov 2026, T4 operator) · <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-4" rel="noopener noreferrer" target="_blank">JFK Terminal 4</a></p>'
        },
        T5: {
          title: "Terminal 5",
          html:
            '<span class="jfk-bp-chip">JetBlue · Cape Air · Sun Country</span>' +
            "<p>Official home of JetBlue at JFK, also served by Cape Air and Sun Country Airlines (official T5 page).</p>" +
            '<p><span class="jfk-bp-chip pre">Pre-security</span> The airport confirms a relief area at this terminal. Exact curbside location: verify on the official map.</p>' +
            '<p><span class="jfk-bp-chip post">Post-security</span> Outdoor rooftop dog walk, across from Gate 528. Open daily 6:00 a.m. to 10:00 p.m. (official JFK Terminal 5 page, read 1 Dec 2026).</p>' +
            '<p class="jfk-bp-src">Source: <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-5" rel="noopener noreferrer" target="_blank">JFK Terminal 5</a></p>'
        },
        T7: {
          title: "Terminal 7",
          html:
            '<span class="jfk-bp-chip">Frontier · Aer Lingus · ANA · Air Canada · Norse</span>' +
            "<p>Official JFK Terminal 7 page lists these and other airlines. The terminal remains in passenger operation (official terminals list and walk times, 1 Dec 2026).</p>" +
            '<p><span class="jfk-bp-chip pre">Pre-security</span><span class="jfk-bp-chip post warn">Post-security</span> The airport confirms a relief area at this terminal. The exact curbside or gate point is not pinpointed in official JFK HTML pages or existing PCC sources (7 Nov 2026) — verify on the official map.</p>' +
            '<p class="jfk-bp-src">Sources: <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">JFK terminals</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Official map</a></p>'
        },
        T8: {
          title: "Terminal 8",
          html:
            '<span class="jfk-bp-chip">American · British Airways · Alaska · Qatar · Iberia</span>' +
            "<p>Airlines as listed on the official JFK Terminal 8 page.</p>" +
            '<p><span class="jfk-bp-chip pre">Pre-security</span> Outside baggage claim (follow the red parking sign). Outside ticketing Door F, center island — verify on site.</p>' +
            '<p><span class="jfk-bp-chip post warn">Post-security</span> Exact post-security location not pinpointed in existing PCC sources (7 Nov 2026). Verify on the official map.</p>' +
            '<p class="jfk-bp-src">Sources: existing PCC record (American’s JFK airport guide, 7 Nov 2026) · <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">JFK terminals</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Official map</a></p>'
        }
      }
    },
    fr: {
      loopTitle: "Boucle des terminaux JFK et AirTrain — schéma original PetPolicyCheck",
      loopDesc: "Plan illustratif original des terminaux passagers publics T1, T4, T5, T7 et T8 autour de la boucle AirTrain, avec les marqueurs vérifiés d’espaces sanitaires avant et après la sûreté. Ce n’est pas un plan officiel et il n’est copié d’aucun plan d’aéroport.",
      flowTitle: "Parcours passager et animal, de la porte d’entrée du terminal à la porte d’embarquement",
      flowDesc: "Forme générale du terminal montrant le parcours public : arrivée et entrée avec contrôle d’espace sanitaire avant sûreté, enregistrement, zone rouge sobre pour la sûreté, la douane et le contrôle des documents animaux sans aucun plan intérieur, espace sanitaire après sûreté, puis porte d’embarquement.",
      sheet: "Zones passagers publiques uniquement · positions relatives · pas un plan officiel levé",
      airtrain: "AIRTRAIN",
      north: "N",
      ark1: "THE ARK AT JFK",
      ark2: "78A N. Boundary Road · Cargo Area D",
      ark3: "Soins animaux cargo (ARK Pet Oasis) — pas un espace sanitaire de terminal passager",
      t6: "T6 annoncé comme bientôt ouvert (4e trim. 2026) — pas un terminal passager actif sur cette planche",
      pre: "AVANT",
      post: "APRÈS",
      rooftop: "Toit-terrasse · porte 528",
      b31: "B31–B33",
      doorf: "Bagages / Door F",
      l1: "Arrivals L1",
      s1: "1. Arrivée / Entrée",
      s1b: "Espace sanitaire avant sûreté",
      s2: "2. Enregistrement",
      s2b: "Frais animal, contrôle du sac, étiquette cabine",
      s3: "3. Sûreté, douane et documents animaux",
      s3b: "Sortez l’animal du sac et portez-le dans les bras au contrôle TSA. Déclaration douane / agriculture à l’arrivée internationale.",
      s4: "4. Espace sanitaire",
      s4b: "Espace sanitaire après sûreté, dans le terminal",
      s5: "5. Porte d’embarquement",
      s5b: "Animal attaché dans le sac, à glisser sous le siège",
      path: "Parcours passager + animal",
      door: "Porte d’entrée",
      gate: "Porte",
      cards: {}
    },
    es: {
      loopTitle: "Bucle de terminales JFK y AirTrain — esquema original de PetPolicyCheck",
      loopDesc: "Plano ilustrativo original de las terminales públicas de pasajeros T1, T4, T5, T7 y T8 en torno al bucle del AirTrain, con marcadores verificados de zonas de alivio antes y después de seguridad. No es un mapa oficial ni está calcado de uno.",
      flowTitle: "Recorrido del pasajero y la mascota, de la puerta de entrada a la puerta de embarque",
      flowDesc: "Forma general de la terminal con el recorrido público: llegada y entrada con zona de alivio antes de seguridad, facturación, una zona roja sobria para seguridad, aduanas y control de documentos de la mascota sin plano interior, zona de alivio después de seguridad y puerta de embarque.",
      sheet: "Solo zonas públicas de pasajeros · posiciones relativas · no es un plano oficial topografiado",
      airtrain: "AIRTRAIN",
      north: "N",
      ark1: "THE ARK AT JFK",
      ark2: "78A N. Boundary Road · Cargo Area D",
      ark3: "Cuidado animal de carga (ARK Pet Oasis) — no es una zona de alivio de terminal de pasajeros",
      t6: "T6 figura como próxima inauguración (4.º trim. 2026) — no es una terminal de pasajeros activa en esta lámina",
      pre: "ANTES",
      post: "DESPUÉS",
      rooftop: "Azotea · puerta 528",
      b31: "B31–B33",
      doorf: "Equipaje / Door F",
      l1: "Arrivals L1",
      s1: "1. Llegada / Entrada",
      s1b: "Zona de alivio antes de seguridad",
      s2: "2. Facturación",
      s2b: "Tarifa, revisión del transportín, etiqueta de cabina",
      s3: "3. Seguridad, aduanas y documentos de la mascota",
      s3b: "Saque a la mascota del transportín y llévela en brazos en el control TSA. Declaración de aduanas / agricultura en llegadas internacionales.",
      s4: "4. Zona de alivio",
      s4b: "Zona de alivio después de seguridad, dentro de la terminal",
      s5: "5. Puerta de embarque",
      s5b: "Mascota sujeta en el transportín para ir bajo el asiento",
      path: "Recorrido pasajero + mascota",
      door: "Puerta de entrada",
      gate: "Puerta",
      cards: {}
    },
    de: {
      loopTitle: "JFK-Terminalring und AirTrain — originales PetPolicyCheck-Schema",
      loopDesc: "Originales, erläuterndes Schema der öffentlichen Passagierterminals T1, T4, T5, T7 und T8 um die zentrale AirTrain-Schleife, mit geprüften Markierungen für Tiertoiletten vor und nach der Sicherheitskontrolle. Keine offizielle Karte und nicht von einer solchen durchgezeichnet.",
      flowTitle: "Weg von Passagier und Tier, von der Eingangstür zum Abflugsteig",
      flowDesc: "Allgemeine Terminalform mit dem öffentlichen Weg: Ankunft und Eingang mit Tiertoilette vor der Kontrolle, Check-in, eine zurückhaltende rote Zone für Sicherheit, Zoll und Tierdokumente ohne Innenplan, Tiertoilette nach der Kontrolle und Abflugsteig.",
      sheet: "Nur öffentliche Passagierbereiche · relative Lage · keine amtliche Vermessung",
      airtrain: "AIRTRAIN",
      north: "N",
      ark1: "THE ARK AT JFK",
      ark2: "78A N. Boundary Road · Cargo Area D",
      ark3: "Tierbetreuung im Frachtbereich (ARK Pet Oasis) — keine Tiertoilette eines Passagierterminals",
      t6: "T6 gilt als demnächst eröffnet (Q4 2026) — auf diesem Blatt kein aktives Passagierterminal",
      pre: "VORHER",
      post: "NACHHER",
      rooftop: "Dachterrasse · Gate 528",
      b31: "B31–B33",
      doorf: "Gepäck / Door F",
      l1: "Arrivals L1",
      s1: "1. Ankunft / Eingang",
      s1b: "Tiertoilette vor der Sicherheitskontrolle",
      s2: "2. Check-in",
      s2b: "Tiergebühr, Transporttaschenprüfung, Kabinenanhänger",
      s3: "3. Sicherheit, Zoll und Tierdokumente",
      s3b: "Nehmen Sie das Tier aus der Tasche und tragen Sie es durch die TSA-Kontrolle. Zoll- / Agrardeklaration bei internationaler Ankunft.",
      s4: "4. Tiertoilette",
      s4b: "Tiertoilette nach der Sicherheitskontrolle im Terminal",
      s5: "5. Abflugsteig",
      s5b: "Tier in der Tasche gesichert, für den Platz unter dem Sitz",
      path: "Weg von Passagier + Tier",
      door: "Eingangstür",
      gate: "Gate",
      cards: {}
    },
    it: {
      loopTitle: "Anello dei terminal JFK e AirTrain — schema originale PetPolicyCheck",
      loopDesc: "Pianta illustrativa originale dei terminal passeggeri pubblici T1, T4, T5, T7 e T8 intorno all’anello AirTrain, con segnali verificati delle aree di sgambamento prima e dopo i controlli di sicurezza. Non è una mappa ufficiale e non è ricalcata da una mappa aeroportuale.",
      flowTitle: "Percorso del passeggero e dell’animale, dalla porta d’ingresso al gate d’imbarco",
      flowDesc: "Forma generale del terminal con il percorso pubblico: arrivo e ingresso con area di sgambamento prima dei controlli, check-in, una zona rossa sobria per sicurezza, dogana e documenti dell’animale senza pianta interna, area di sgambamento dopo i controlli e gate d’imbarco.",
      sheet: "Solo aree pubbliche passeggeri · posizioni relative · non è un rilievo ufficiale",
      airtrain: "AIRTRAIN",
      north: "N",
      ark1: "THE ARK AT JFK",
      ark2: "78A N. Boundary Road · Cargo Area D",
      ark3: "Cura degli animali in cargo (ARK Pet Oasis) — non è un’area di sgambamento di un terminal passeggeri",
      t6: "T6 è indicato come in apertura (4° trim. 2026) — non è un terminal passeggeri attivo su questo foglio",
      pre: "PRIMA",
      post: "DOPO",
      rooftop: "Terrazza · gate 528",
      b31: "B31–B33",
      doorf: "Bagagli / Door F",
      l1: "Arrivals L1",
      s1: "1. Arrivo / Ingresso",
      s1b: "Area di sgambamento prima dei controlli",
      s2: "2. Check-in",
      s2b: "Tariffa animale, controllo del trasportino, etichetta di cabina",
      s3: "3. Sicurezza, dogana e documenti dell’animale",
      s3b: "Tolga l’animale dal trasportino e lo porti in braccio al controllo TSA. Dichiarazione di dogana / agricoltura all’arrivo internazionale.",
      s4: "4. Area di sgambamento",
      s4b: "Area di sgambamento dopo i controlli, nel terminal",
      s5: "5. Gate d’imbarco",
      s5b: "Animale sistemato nel trasportino per lo stivaggio sotto il sedile",
      path: "Percorso passeggero + animale",
      door: "Porta d’ingresso",
      gate: "Gate",
      cards: {}
    },
    ja: {
      loopTitle: "JFKターミナルループとAirTrain — PetPolicyCheckオリジナル図面",
      loopDesc: "中央のAirTrainループを囲む旅客ターミナルT1・T4・T5・T7・T8の、公開旅客エリアのみを示したオリジナルの説明図です。確認済みの保安検査前・検査後のペット用レリーフ地点を示します。公式地図ではなく、公式地図をトレースしたものでもありません。",
      flowTitle: "ターミナル入口から搭乗ゲートまでの、旅客とペットの経路",
      flowDesc: "ターミナルの概形と公開動線：到着・入口と保安検査前のレリーフ、チェックイン、保安検査・税関・ペット書類確認を示す簡潔な赤ゾーン（内部レイアウトは描きません）、検査後のレリーフ、搭乗ゲート。",
      sheet: "公開されている旅客エリアのみ · 相対位置 · 測量に基づく公式図面ではありません",
      airtrain: "AIRTRAIN",
      north: "N",
      ark1: "THE ARK AT JFK",
      ark2: "78A N. Boundary Road · Cargo Area D",
      ark3: "貨物エリアの動物ケア（ARK Pet Oasis）— 旅客ターミナルのレリーフではありません",
      t6: "T6は公式に「近日開業」（2026年第4四半期）とされており、この図では稼働中の旅客ターミナルとして扱いません",
      pre: "検査前",
      post: "検査後",
      rooftop: "屋上 · ゲート528",
      b31: "B31–B33",
      doorf: "手荷物 / Door F",
      l1: "Arrivals L1",
      s1: "1. 到着 / 入口",
      s1b: "保安検査前のレリーフ確認",
      s2: "2. チェックイン",
      s2b: "ペット料金、キャリア確認、機内タグ",
      s3: "3. 保安検査・税関・ペット書類確認",
      s3b: "TSAではペットをキャリアから抱きかかえて通過。国際線到着時は税関・検疫の申告。",
      s4: "4. ペット用レリーフ",
      s4b: "保安検査後、ターミナル内のレリーフ",
      s5: "5. 搭乗ゲート",
      s5b: "座席下保管のため、ペットをキャリアに入れて固定",
      path: "旅客とペットの経路",
      door: "入口",
      gate: "ゲート",
      cards: {}
    }
  };

  /* Card copy in non-English languages: faithful translations of the EN source notes, no new facts. */
  T.fr.cards = {
    all: { title: "Cinq terminaux passagers actifs", html:
      '<span class="jfk-bp-chip">T1 · T4 · T5 · T7 · T8</span>' +
      "<p>Les terminaux passagers de JFK s’organisent autour d’une boucle centrale de voirie et d’AirTrain : <strong>T1, T4, T5, T7 et T8</strong> (pages officielles des terminaux et temps de marche, lus le 1er déc. 2026). Les terminaux ne sont pas reliés après la sûreté — prenez l’AirTrain et repassez le contrôle.</p>" +
      "<p>L’aéroport confirme des espaces sanitaires pour animaux d’assistance et animaux de compagnie dans tous les terminaux. Les <strong>marqueurs verts pleins</strong> sont localisés d’après des pages officielles ou les sources PCC déjà vérifiées. Les <strong>marqueurs verts en pointillés</strong> indiquent un espace confirmé dans ce terminal ; l’emplacement exact figure sur la carte officielle.</p>" +
      "<p>Le terminal 6 est annoncé par l’aéroport comme bientôt ouvert (4e trimestre 2026) et n’apparaît pas ici comme terminal passager actif.</p>" +
      '<p class="jfk-bp-src">Sources : <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">Terminaux JFK</a> · <a href="https://www.jfkairport.com/explore-jfk/accessibility-services" rel="noopener noreferrer" target="_blank">Accessibilité / SARA</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Carte officielle des espaces sanitaires</a> · <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-6/coming-soon" rel="noopener noreferrer" target="_blank">T6 bientôt ouvert</a></p>'
    },
    T1: { title: "Terminal 1", html:
      '<span class="jfk-bp-chip">International</span>' +
      "<p>Accueille notamment Air France, Turkish Airlines, Lufthansa, SWISS et Korean Air (page officielle du terminal 1).</p>" +
      '<p><span class="jfk-bp-chip pre">Avant sûreté</span> L’aéroport confirme un espace sanitaire dans ce terminal. L’emplacement exact côté trottoir ou arrivées n’est pas précisé dans les pages HTML officielles ni dans les sources PCC existantes (7 nov. 2026) — vérifiez sur la carte officielle.</p>' +
      '<p><span class="jfk-bp-chip post warn">Après sûreté</span> Aucun emplacement après sûreté n’est précisé dans ces mêmes sources. Si vous êtes déjà passé au contrôle, demandez au personnel avant de quitter la zone stérile.</p>' +
      '<p class="jfk-bp-src">Sources : <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">Terminaux JFK</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Carte officielle</a></p>'
    },
    T4: { title: "Terminal 4", html:
      '<span class="jfk-bp-chip">Delta · international</span>' +
      "<p>L’un des plus grands terminaux de JFK ; la page officielle du T4 confirme la présence d’espaces sanitaires. Delta et des compagnies internationales y opèrent.</p>" +
      '<p><span class="jfk-bp-chip pre">Avant sûreté</span> À l’extérieur, arrivées niveau 1. Emplacement exact : à vérifier sur place.</p>' +
      '<p><span class="jfk-bp-chip post">Après sûreté</span> Concourse B, entre les portes B31 et B33. Niveau : à vérifier sur place.</p>' +
      '<p class="jfk-bp-src">Sources : dossier PCC existant (7 nov. 2026, opérateur T4) · <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-4" rel="noopener noreferrer" target="_blank">JFK Terminal 4</a></p>'
    },
    T5: { title: "Terminal 5", html:
      '<span class="jfk-bp-chip">JetBlue · Cape Air · Sun Country</span>' +
      "<p>Terminal officiel de JetBlue à JFK, également desservi par Cape Air et Sun Country Airlines (page officielle T5).</p>" +
      '<p><span class="jfk-bp-chip pre">Avant sûreté</span> L’aéroport confirme un espace sanitaire dans ce terminal. Emplacement exact côté trottoir : à vérifier sur la carte officielle.</p>' +
      '<p><span class="jfk-bp-chip post">Après sûreté</span> Promenade pour chiens en toit-terrasse, en face de la porte 528. Ouvert tous les jours de 6 h 00 à 22 h 00 (page officielle du terminal 5, lue le 1er déc. 2026).</p>' +
      '<p class="jfk-bp-src">Source : <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-5" rel="noopener noreferrer" target="_blank">JFK Terminal 5</a></p>'
    },
    T7: { title: "Terminal 7", html:
      '<span class="jfk-bp-chip">Frontier · Aer Lingus · ANA · Air Canada · Norse</span>' +
      "<p>La page officielle du terminal 7 cite ces compagnies et d’autres. Le terminal reste en service passager (liste officielle et temps de marche, 1er déc. 2026).</p>" +
      '<p><span class="jfk-bp-chip pre">Avant sûreté</span><span class="jfk-bp-chip post warn">Après sûreté</span> L’aéroport confirme un espace sanitaire dans ce terminal. L’emplacement exact n’est pas précisé dans les pages HTML officielles ni dans les sources PCC existantes (7 nov. 2026) — vérifiez sur la carte officielle.</p>' +
      '<p class="jfk-bp-src">Sources : <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">Terminaux JFK</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Carte officielle</a></p>'
    },
    T8: { title: "Terminal 8", html:
      '<span class="jfk-bp-chip">American · British Airways · Alaska · Qatar · Iberia</span>' +
      "<p>Compagnies telles qu’indiquées sur la page officielle du terminal 8.</p>" +
      '<p><span class="jfk-bp-chip pre">Avant sûreté</span> À l’extérieur, livraison des bagages (suivre le panneau de parking rouge). À l’extérieur, ticketing Door F, îlot central — à vérifier sur place.</p>' +
      '<p><span class="jfk-bp-chip post warn">Après sûreté</span> Emplacement exact après sûreté non précisé dans les sources PCC existantes (7 nov. 2026). Vérifiez sur la carte officielle.</p>' +
      '<p class="jfk-bp-src">Sources : dossier PCC existant (guide JFK d’American, 7 nov. 2026) · <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">Terminaux JFK</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Carte officielle</a></p>'
    }
  };

  T.es.cards = {
    all: { title: "Cinco terminales de pasajeros en servicio", html:
      '<span class="jfk-bp-chip">T1 · T4 · T5 · T7 · T8</span>' +
      "<p>Las terminales de pasajeros de JFK se organizan en torno a un bucle central de calzada y AirTrain: <strong>T1, T4, T5, T7 y T8</strong> (páginas oficiales de terminales y tiempos de camino, leídas el 1 dic. 2026). Las terminales no están unidas después de seguridad: tome el AirTrain y vuelva a pasar el control.</p>" +
      "<p>El aeropuerto confirma zonas de alivio para animales de servicio y mascotas en todas las terminales. Los <strong>marcadores verdes sólidos</strong> están localizados a partir de páginas oficiales o de fuentes PCC ya verificadas. Los <strong>marcadores verdes discontinuos</strong> indican una zona confirmada en esa terminal; el punto exacto está en el mapa oficial.</p>" +
      "<p>La Terminal 6 figura en el sitio del aeropuerto como próxima inauguración (4.º trimestre de 2026) y no se muestra aquí como terminal de pasajeros activa.</p>" +
      '<p class="jfk-bp-src">Fuentes: <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">Terminales JFK</a> · <a href="https://www.jfkairport.com/explore-jfk/accessibility-services" rel="noopener noreferrer" target="_blank">Accesibilidad / SARA</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Mapa oficial de zonas de alivio</a> · <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-6/coming-soon" rel="noopener noreferrer" target="_blank">T6, próxima inauguración</a></p>'
    },
    T1: { title: "Terminal 1", html:
      '<span class="jfk-bp-chip">Internacional</span>' +
      "<p>Sirve a aerolíneas internacionales importantes, entre ellas Air France, Turkish Airlines, Lufthansa, SWISS y Korean Air (página oficial de la Terminal 1).</p>" +
      '<p><span class="jfk-bp-chip pre">Antes de seguridad</span> El aeropuerto confirma una zona de alivio en esta terminal. El punto exacto en la acera o llegadas no está precisado en las páginas HTML oficiales ni en las fuentes PCC existentes (7 nov. 2026): verifíquelo en el mapa oficial.</p>' +
      '<p><span class="jfk-bp-chip post warn">Después de seguridad</span> No hay un punto posterior a seguridad precisado en esas mismas fuentes. Si ya pasó el control, pregunte al personal antes de salir de la zona estéril.</p>' +
      '<p class="jfk-bp-src">Fuentes: <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">Terminales JFK</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Mapa oficial</a></p>'
    },
    T4: { title: "Terminal 4", html:
      '<span class="jfk-bp-chip">Delta · internacional</span>' +
      "<p>Una de las terminales más grandes de JFK; la página oficial de T4 confirma zonas de alivio. Operan Delta y aerolíneas internacionales.</p>" +
      '<p><span class="jfk-bp-chip pre">Antes de seguridad</span> Exterior, llegadas, nivel 1. Punto exacto: verifíquelo in situ.</p>' +
      '<p><span class="jfk-bp-chip post">Después de seguridad</span> Concourse B, entre las puertas B31 y B33. Nivel: verifíquelo in situ.</p>' +
      '<p class="jfk-bp-src">Fuentes: ficha PCC existente (7 nov. 2026, operador de T4) · <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-4" rel="noopener noreferrer" target="_blank">JFK Terminal 4</a></p>'
    },
    T5: { title: "Terminal 5", html:
      '<span class="jfk-bp-chip">JetBlue · Cape Air · Sun Country</span>' +
      "<p>Sede oficial de JetBlue en JFK; también operan Cape Air y Sun Country Airlines (página oficial de T5).</p>" +
      '<p><span class="jfk-bp-chip pre">Antes de seguridad</span> El aeropuerto confirma una zona de alivio en esta terminal. El punto exacto en la acera: verifíquelo en el mapa oficial.</p>' +
      '<p><span class="jfk-bp-chip post">Después de seguridad</span> Paseo para perros en la azotea exterior, frente a la puerta 528. Abierto todos los días de 6:00 a 22:00 (página oficial de la Terminal 5, leída el 1 dic. 2026).</p>' +
      '<p class="jfk-bp-src">Fuente: <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-5" rel="noopener noreferrer" target="_blank">JFK Terminal 5</a></p>'
    },
    T7: { title: "Terminal 7", html:
      '<span class="jfk-bp-chip">Frontier · Aer Lingus · ANA · Air Canada · Norse</span>' +
      "<p>La página oficial de la Terminal 7 enumera estas y otras aerolíneas. La terminal sigue en servicio de pasajeros (lista oficial y tiempos de camino, 1 dic. 2026).</p>" +
      '<p><span class="jfk-bp-chip pre">Antes de seguridad</span><span class="jfk-bp-chip post warn">Después de seguridad</span> El aeropuerto confirma una zona de alivio en esta terminal. El punto exacto no está precisado en las páginas HTML oficiales ni en las fuentes PCC existentes (7 nov. 2026): verifíquelo en el mapa oficial.</p>' +
      '<p class="jfk-bp-src">Fuentes: <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">Terminales JFK</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Mapa oficial</a></p>'
    },
    T8: { title: "Terminal 8", html:
      '<span class="jfk-bp-chip">American · British Airways · Alaska · Qatar · Iberia</span>' +
      "<p>Aerolíneas según la página oficial de la Terminal 8.</p>" +
      '<p><span class="jfk-bp-chip pre">Antes de seguridad</span> Exterior, recogida de equipaje (siga la señal roja de aparcamiento). Exterior, ticketing Door F, isleta central: verifíquelo in situ.</p>' +
      '<p><span class="jfk-bp-chip post warn">Después de seguridad</span> La ubicación exacta después de seguridad no está precisada en las fuentes PCC existentes (7 nov. 2026). Verifíquela en el mapa oficial.</p>' +
      '<p class="jfk-bp-src">Fuentes: ficha PCC existente (guía JFK de American, 7 nov. 2026) · <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">Terminales JFK</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Mapa oficial</a></p>'
    }
  };

  T.de.cards = {
    all: { title: "Fünf aktive Passagierterminals", html:
      '<span class="jfk-bp-chip">T1 · T4 · T5 · T7 · T8</span>' +
      "<p>Die Passagierterminals von JFK liegen um eine zentrale Straßen- und AirTrain-Schleife: <strong>T1, T4, T5, T7 und T8</strong> (offizielle Terminalseiten und Gehzeiten, gelesen am 1. Dez. 2026). Nach der Sicherheitskontrolle sind die Terminals nicht verbunden — nutzen Sie den AirTrain und gehen Sie erneut durch die Kontrolle.</p>" +
      "<p>Der Flughafen bestätigt Tiertoiletten für Assistenztiere und Haustiere in allen Terminals. <strong>Gefüllte grüne Markierungen</strong> sind aus offiziellen Seiten oder bestehenden PCC-Quellen präzise verortet. <strong>Gestrichelte grüne Markierungen</strong> bedeuten: eine Anlage ist in diesem Terminal bestätigt; die genaue Tür oder das Gate steht auf der offiziellen Karte.</p>" +
      "<p>Terminal 6 wird vom Flughafen als demnächst eröffnet (Q4 2026) geführt und hier nicht als aktives Passagierterminal gezeigt.</p>" +
      '<p class="jfk-bp-src">Quellen: <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">JFK-Terminals</a> · <a href="https://www.jfkairport.com/explore-jfk/accessibility-services" rel="noopener noreferrer" target="_blank">Barrierefreiheit / SARA</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Offizielle Karte der Tiertoiletten</a> · <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-6/coming-soon" rel="noopener noreferrer" target="_blank">T6 demnächst</a></p>'
    },
    T1: { title: "Terminal 1", html:
      '<span class="jfk-bp-chip">International</span>' +
      "<p>Bedient große internationale Airlines, darunter Air France, Turkish Airlines, Lufthansa, SWISS und Korean Air (offizielle Seite zu Terminal 1).</p>" +
      '<p><span class="jfk-bp-chip pre">Vor der Kontrolle</span> Der Flughafen bestätigt eine Tiertoilette in diesem Terminal. Der genaue Punkt an der Bordsteinkante oder bei den Ankünften ist in den offiziellen JFK-HTML-Seiten und den bestehenden PCC-Quellen (7. Nov. 2026) nicht präzise angegeben — bitte auf der offiziellen Karte prüfen.</p>' +
      '<p><span class="jfk-bp-chip post warn">Nach der Kontrolle</span> In denselben Quellen ist kein Punkt nach der Sicherheitskontrolle präzise angegeben. Wenn Sie die Kontrolle bereits passiert haben, fragen Sie das Personal, bevor Sie den sterilen Bereich verlassen.</p>' +
      '<p class="jfk-bp-src">Quellen: <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">JFK-Terminals</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Offizielle Karte</a></p>'
    },
    T4: { title: "Terminal 4", html:
      '<span class="jfk-bp-chip">Delta · international</span>' +
      "<p>Eines der größten Terminals von JFK; die offizielle T4-Seite bestätigt Tiertoiletten. Delta und internationale Airlines fliegen von hier.</p>" +
      '<p><span class="jfk-bp-chip pre">Vor der Kontrolle</span> Außenbereich, Ankunft Ebene 1. Genaue Stelle: vor Ort prüfen.</p>' +
      '<p><span class="jfk-bp-chip post">Nach der Kontrolle</span> Concourse B, zwischen Gate B31 und B33. Ebene: vor Ort prüfen.</p>' +
      '<p class="jfk-bp-src">Quellen: vorhandener PCC-Eintrag (7. Nov. 2026, T4-Betreiber) · <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-4" rel="noopener noreferrer" target="_blank">JFK Terminal 4</a></p>'
    },
    T5: { title: "Terminal 5", html:
      '<span class="jfk-bp-chip">JetBlue · Cape Air · Sun Country</span>' +
      "<p>Offizielles JetBlue-Terminal in JFK, außerdem Cape Air und Sun Country Airlines (offizielle T5-Seite).</p>" +
      '<p><span class="jfk-bp-chip pre">Vor der Kontrolle</span> Der Flughafen bestätigt eine Tiertoilette in diesem Terminal. Genaue Lage an der Bordsteinkante: auf der offiziellen Karte prüfen.</p>' +
      '<p><span class="jfk-bp-chip post">Nach der Kontrolle</span> Hundeauslauf auf der Außendachterrasse, gegenüber von Gate 528. Täglich geöffnet von 6:00 bis 22:00 Uhr (offizielle Seite zu Terminal 5, gelesen am 1. Dez. 2026).</p>' +
      '<p class="jfk-bp-src">Quelle: <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-5" rel="noopener noreferrer" target="_blank">JFK Terminal 5</a></p>'
    },
    T7: { title: "Terminal 7", html:
      '<span class="jfk-bp-chip">Frontier · Aer Lingus · ANA · Air Canada · Norse</span>' +
      "<p>Die offizielle Seite zu Terminal 7 nennt diese und weitere Airlines. Das Terminal bleibt im Passagierbetrieb (offizielle Liste und Gehzeiten, 1. Dez. 2026).</p>" +
      '<p><span class="jfk-bp-chip pre">Vor der Kontrolle</span><span class="jfk-bp-chip post warn">Nach der Kontrolle</span> Der Flughafen bestätigt eine Tiertoilette in diesem Terminal. Der genaue Punkt ist in den offiziellen JFK-HTML-Seiten und den bestehenden PCC-Quellen (7. Nov. 2026) nicht präzise angegeben — bitte auf der offiziellen Karte prüfen.</p>' +
      '<p class="jfk-bp-src">Quellen: <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">JFK-Terminals</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Offizielle Karte</a></p>'
    },
    T8: { title: "Terminal 8", html:
      '<span class="jfk-bp-chip">American · British Airways · Alaska · Qatar · Iberia</span>' +
      "<p>Airlines laut offizieller Seite zu Terminal 8.</p>" +
      '<p><span class="jfk-bp-chip pre">Vor der Kontrolle</span> Außenbereich, Gepäckausgabe (rotem Parkschild folgen). Außenbereich, Ticketing Door F, Mittelinsel — vor Ort prüfen.</p>' +
      '<p><span class="jfk-bp-chip post warn">Nach der Kontrolle</span> Die genaue Lage nach der Sicherheitskontrolle ist in den bestehenden PCC-Quellen (7. Nov. 2026) nicht präzise angegeben. Bitte auf der offiziellen Karte prüfen.</p>' +
      '<p class="jfk-bp-src">Quellen: vorhandener PCC-Eintrag (JFK-Leitfaden von American, 7. Nov. 2026) · <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">JFK-Terminals</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Offizielle Karte</a></p>'
    }
  };

  T.it.cards = {
    all: { title: "Cinque terminal passeggeri attivi", html:
      '<span class="jfk-bp-chip">T1 · T4 · T5 · T7 · T8</span>' +
      "<p>I terminal passeggeri di JFK si dispongono intorno a un anello centrale di viabilità e AirTrain: <strong>T1, T4, T5, T7 e T8</strong> (pagine ufficiali dei terminal e tempi di percorrenza, letti il 1° dic. 2026). I terminal non sono collegati dopo i controlli di sicurezza: prenda l’AirTrain e ripeta i controlli.</p>" +
      "<p>L’aeroporto conferma aree di sgambamento per animali da assistenza e animali da compagnia in tutti i terminal. I <strong>segnali verdi pieni</strong> sono localizzati da pagine ufficiali o da fonti PCC già verificate. I <strong>segnali verdi tratteggiati</strong> indicano un’area confermata in quel terminal; il punto esatto è sulla mappa ufficiale.</p>" +
      "<p>Il Terminal 6 è indicato dall’aeroporto come in prossima apertura (4° trimestre 2026) e qui non è mostrato come terminal passeggeri attivo.</p>" +
      '<p class="jfk-bp-src">Fonti: <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">Terminal JFK</a> · <a href="https://www.jfkairport.com/explore-jfk/accessibility-services" rel="noopener noreferrer" target="_blank">Accessibilità / SARA</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Mappa ufficiale delle aree di sgambamento</a> · <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-6/coming-soon" rel="noopener noreferrer" target="_blank">T6 in apertura</a></p>'
    },
    T1: { title: "Terminal 1", html:
      '<span class="jfk-bp-chip">Internazionale</span>' +
      "<p>Serve importanti compagnie internazionali, tra cui Air France, Turkish Airlines, Lufthansa, SWISS e Korean Air (pagina ufficiale del Terminal 1).</p>" +
      '<p><span class="jfk-bp-chip pre">Prima dei controlli</span> L’aeroporto conferma un’area di sgambamento in questo terminal. Il punto esatto sul marciapiede o agli arrivi non è precisato nelle pagine HTML ufficiali né nelle fonti PCC esistenti (7 nov. 2026): lo verifichi sulla mappa ufficiale.</p>' +
      '<p><span class="jfk-bp-chip post warn">Dopo i controlli</span> Nelle stesse fonti non risulta un punto precisato dopo i controlli. Se ha già superato i controlli, chieda al personale prima di uscire dall’area sterile.</p>' +
      '<p class="jfk-bp-src">Fonti: <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">Terminal JFK</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Mappa ufficiale</a></p>'
    },
    T4: { title: "Terminal 4", html:
      '<span class="jfk-bp-chip">Delta · internazionale</span>' +
      "<p>Uno dei terminal più grandi di JFK; la pagina ufficiale del T4 conferma le aree di sgambamento. Vi operano Delta e compagnie internazionali.</p>" +
      '<p><span class="jfk-bp-chip pre">Prima dei controlli</span> All’esterno, arrivi, livello 1. Punto esatto: da verificare sul posto.</p>' +
      '<p><span class="jfk-bp-chip post">Dopo i controlli</span> Concourse B, tra i gate B31 e B33. Livello: da verificare sul posto.</p>' +
      '<p class="jfk-bp-src">Fonti: scheda PCC esistente (7 nov. 2026, gestore T4) · <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-4" rel="noopener noreferrer" target="_blank">JFK Terminal 4</a></p>'
    },
    T5: { title: "Terminal 5", html:
      '<span class="jfk-bp-chip">JetBlue · Cape Air · Sun Country</span>' +
      "<p>Terminal ufficiale di JetBlue a JFK; operano anche Cape Air e Sun Country Airlines (pagina ufficiale T5).</p>" +
      '<p><span class="jfk-bp-chip pre">Prima dei controlli</span> L’aeroporto conferma un’area di sgambamento in questo terminal. Punto esatto sul marciapiede: lo verifichi sulla mappa ufficiale.</p>' +
      '<p><span class="jfk-bp-chip post">Dopo i controlli</span> Area cani sulla terrazza esterna, di fronte al gate 528. Aperta tutti i giorni dalle 6:00 alle 22:00 (pagina ufficiale del Terminal 5, letta il 1° dic. 2026).</p>' +
      '<p class="jfk-bp-src">Fonte: <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-5" rel="noopener noreferrer" target="_blank">JFK Terminal 5</a></p>'
    },
    T7: { title: "Terminal 7", html:
      '<span class="jfk-bp-chip">Frontier · Aer Lingus · ANA · Air Canada · Norse</span>' +
      "<p>La pagina ufficiale del Terminal 7 elenca queste e altre compagnie. Il terminal resta in servizio passeggeri (elenco ufficiale e tempi di percorrenza, 1° dic. 2026).</p>" +
      '<p><span class="jfk-bp-chip pre">Prima dei controlli</span><span class="jfk-bp-chip post warn">Dopo i controlli</span> L’aeroporto conferma un’area di sgambamento in questo terminal. Il punto esatto non è precisato nelle pagine HTML ufficiali né nelle fonti PCC esistenti (7 nov. 2026): lo verifichi sulla mappa ufficiale.</p>' +
      '<p class="jfk-bp-src">Fonti: <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">Terminal JFK</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Mappa ufficiale</a></p>'
    },
    T8: { title: "Terminal 8", html:
      '<span class="jfk-bp-chip">American · British Airways · Alaska · Qatar · Iberia</span>' +
      "<p>Compagnie come indicate nella pagina ufficiale del Terminal 8.</p>" +
      '<p><span class="jfk-bp-chip pre">Prima dei controlli</span> All’esterno, ritiro bagagli (segua il cartello rosso del parcheggio). All’esterno, ticketing Door F, isola centrale — da verificare sul posto.</p>' +
      '<p><span class="jfk-bp-chip post warn">Dopo i controlli</span> La posizione esatta dopo i controlli non è precisata nelle fonti PCC esistenti (7 nov. 2026). La verifichi sulla mappa ufficiale.</p>' +
      '<p class="jfk-bp-src">Fonti: scheda PCC esistente (guida JFK di American, 7 nov. 2026) · <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">Terminal JFK</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">Mappa ufficiale</a></p>'
    }
  };

  T.ja.cards = {
    all: { title: "稼働中の旅客ターミナルは5つ", html:
      '<span class="jfk-bp-chip">T1 · T4 · T5 · T7 · T8</span>' +
      "<p>JFKの旅客ターミナルは、中央の車路とAirTrainのループの周囲に配置されています。<strong>T1、T4、T5、T7、T8</strong>です（公式ターミナルページおよび徒歩時間、2026年12月1日確認）。保安検査後にターミナル間はつながっていません。AirTrainを利用し、再度検査を受けます。</p>" +
      "<p>空港は、すべてのターミナルにサービスアニマルおよびペット用のレリーフがあると示しています。<strong>塗りつぶしの緑マーカー</strong>は、公式ページまたは既存のPCC資料で位置が特定できた地点です。<strong>破線の緑マーカー</strong>は、そのターミナルにレリーフがあることは確認できるが、正確なドアやゲートは公式地図で確かめてください、という意味です。</p>" +
      "<p>ターミナル6は、公式に「近日開業」（2026年第4四半期）とされており、この図では稼働中の旅客ターミナルとしては示していません。</p>" +
      '<p class="jfk-bp-src">出典: <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">JFKターミナル</a> · <a href="https://www.jfkairport.com/explore-jfk/accessibility-services" rel="noopener noreferrer" target="_blank">アクセシビリティ / SARA</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">公式レリーフ地図</a> · <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-6/coming-soon" rel="noopener noreferrer" target="_blank">T6近日開業</a></p>'
    },
    T1: { title: "ターミナル1", html:
      '<span class="jfk-bp-chip">国際線</span>' +
      "<p>Air France、Turkish Airlines、Lufthansa、SWISS、Korean Airなどの主要な国際線航空会社が発着します（公式ターミナル1の案内）。</p>" +
      '<p><span class="jfk-bp-chip pre">保安検査前</span> 空港はこのターミナルにレリーフがあることを示しています。縁石や到着階の正確な地点は、公式HTMLページおよび既存のPCC資料（2026年11月7日）では特定されていません。公式地図で確認してください。</p>' +
      '<p><span class="jfk-bp-chip post warn">保安検査後</span> 同じ資料には、検査後の位置は特定されていません。すでに検査を通過している場合は、清潔区域を出る前に係員に確認してください。</p>' +
      '<p class="jfk-bp-src">出典: <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">JFKターミナル</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">公式地図</a></p>'
    },
    T4: { title: "ターミナル4", html:
      '<span class="jfk-bp-chip">Delta · 国際線</span>' +
      "<p>JFKで最大級のターミナルのひとつで、公式T4ページはペット用レリーフがあることを示しています。Deltaおよび国際線各社が発着します。</p>" +
      '<p><span class="jfk-bp-chip pre">保安検査前</span> 屋外、到着階レベル1。正確な地点は現地で確認してください。</p>' +
      '<p><span class="jfk-bp-chip post">保安検査後</span> コンコースB、ゲートB31とB33の間。階は現地で確認してください。</p>' +
      '<p class="jfk-bp-src">出典: 既存のPCC記録（2026年11月7日、T4運営者） · <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-4" rel="noopener noreferrer" target="_blank">JFK Terminal 4</a></p>'
    },
    T5: { title: "ターミナル5", html:
      '<span class="jfk-bp-chip">JetBlue · Cape Air · Sun Country</span>' +
      "<p>JFKにおけるJetBlueの拠点ターミナルで、Cape AirとSun Country Airlinesも発着します（公式T5ページ）。</p>" +
      '<p><span class="jfk-bp-chip pre">保安検査前</span> 空港はこのターミナルにレリーフがあることを示しています。縁石側の正確な地点は公式地図で確認してください。</p>' +
      '<p><span class="jfk-bp-chip post">保安検査後</span> 屋外屋上のドッグウォーク、ゲート528の向かい。毎日午前6時～午後10時（公式ターミナル5ページ、2026年12月1日確認）。</p>' +
      '<p class="jfk-bp-src">出典: <a href="https://www.jfkairport.com/explore-jfk/terminals/terminal-5" rel="noopener noreferrer" target="_blank">JFK Terminal 5</a></p>'
    },
    T7: { title: "ターミナル7", html:
      '<span class="jfk-bp-chip">Frontier · Aer Lingus · ANA · Air Canada · Norse</span>' +
      "<p>公式ターミナル7ページにはこれらの航空会社などが記載されています。旅客ターミナルとして稼働中です（公式一覧と徒歩時間、2026年12月1日）。</p>" +
      '<p><span class="jfk-bp-chip pre">保安検査前</span><span class="jfk-bp-chip post warn">保安検査後</span> 空港はこのターミナルにレリーフがあることを示しています。正確な縁石やゲートの位置は、公式HTMLページおよび既存のPCC資料（2026年11月7日）では特定されていません。公式地図で確認してください。</p>' +
      '<p class="jfk-bp-src">出典: <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">JFKターミナル</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">公式地図</a></p>'
    },
    T8: { title: "ターミナル8", html:
      '<span class="jfk-bp-chip">American · British Airways · Alaska · Qatar · Iberia</span>' +
      "<p>公式ターミナル8ページに記載の航空会社です。</p>" +
      '<p><span class="jfk-bp-chip pre">保安検査前</span> 屋外、手荷物受取（赤い駐車場標識に従う）。屋外、発券Door F、中央アイランド — 現地で確認してください。</p>' +
      '<p><span class="jfk-bp-chip post warn">保安検査後</span> 検査後の正確な位置は、既存のPCC資料（2026年11月7日）では特定されていません。公式地図で確認してください。</p>' +
      '<p class="jfk-bp-src">出典: 既存のPCC記録（AmericanのJFK案内、2026年11月7日） · <a href="https://www.jfkairport.com/explore-jfk/terminals" rel="noopener noreferrer" target="_blank">JFKターミナル</a> · <a href="https://maps.jfkairport.com/su/wgXhsJZQ" rel="noopener noreferrer" target="_blank">公式地図</a></p>'
    }
  };

  var L = T[LANG] || T.en;

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  }

  function wrapTspans(str, x, y, maxChars, lineH, attrs) {
    var raw = String(str).split(/\s+/), words = [], lines = [], cur = "";
    for (var r = 0; r < raw.length; r++) {
      if (raw[r].length <= maxChars) words.push(raw[r]);
      else {
        var s = raw[r];
        while (s.length > maxChars) { words.push(s.slice(0, maxChars)); s = s.slice(maxChars); }
        if (s) words.push(s);
      }
    }
    for (var i = 0; i < words.length; i++) {
      var trial = cur ? cur + " " + words[i] : words[i];
      if (trial.length > maxChars && cur) { lines.push(cur); cur = words[i]; }
      else cur = trial;
    }
    if (cur) lines.push(cur);
    var out = "<text x=\"" + x + "\" y=\"" + y + "\" " + attrs + ">";
    for (var j = 0; j < lines.length; j++) {
      out += "<tspan x=\"" + x + "\" dy=\"" + (j === 0 ? 0 : lineH) + "\">" + esc(lines[j]) + "</tspan>";
    }
    return out + "</text>";
  }


  function maxC(n) {
    return LANG === "ja" ? Math.max(6, Math.round(n * 0.5)) : n;
  }

  function defs(prefix) {
    return (
      "<defs>" +
        '<pattern id="' + prefix + 'grid" width="10" height="10" patternUnits="userSpaceOnUse">' +
          '<path d="M10 0H0V10" fill="none" stroke="rgba(120,185,255,0.075)" stroke-width="0.65"/>' +
        "</pattern>" +
        '<pattern id="' + prefix + 'grid50" width="50" height="50" patternUnits="userSpaceOnUse">' +
          '<path d="M50 0H0V50" fill="none" stroke="rgba(120,185,255,0.15)" stroke-width="0.95"/>' +
        "</pattern>" +
        '<marker id="' + prefix + 'arrow" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">' +
          '<path d="M0 1.2L8.5 4.5L0 7.8Z" fill="#f4c553"/>' +
        "</marker>" +
      "</defs>"
    );
  }

  function sheetBack(prefix, w, h) {
    return (
      defs(prefix) +
      '<rect width="' + w + '" height="' + h + '" fill="#072448"/>' +
      '<rect width="' + w + '" height="' + h + '" fill="url(#' + prefix + 'grid)"/>' +
      '<rect width="' + w + '" height="' + h + '" fill="url(#' + prefix + 'grid50)"/>' +
      '<rect x="10" y="10" width="' + (w - 20) + '" height="' + (h - 20) + '" fill="none" stroke="#7fb8ec" stroke-width="1.6"/>' +
      '<rect x="16" y="16" width="' + (w - 32) + '" height="' + (h - 32) + '" fill="none" stroke="#7fb8ec" stroke-width="0.55"/>'
    );
  }

  function gridTicks(w, h) {
    var out = '<g class="jfk-ticks">';
    var cw = (w - 44) / 6;
    var rh = (h - 52) / 4;
    var rows = ["A", "B", "C", "D"];
    var i, x, y;
    for (i = 0; i < 6; i++) {
      x = 22 + cw * (i + 0.5);
      out += '<text class="t-cyan" x="' + x + '" y="30" text-anchor="middle" font-size="9" font-weight="700">' + (i + 1) + "</text>";
      out += '<text class="t-cyan" x="' + x + '" y="' + (h - 14) + '" text-anchor="middle" font-size="9" font-weight="700">' + (i + 1) + "</text>";
    }
    for (i = 0; i < 4; i++) {
      y = 32 + rh * (i + 0.5);
      out += '<text class="t-cyan" x="28" y="' + y + '" text-anchor="middle" font-size="9" font-weight="700">' + rows[i] + "</text>";
      out += '<text class="t-cyan" x="' + (w - 28) + '" y="' + y + '" text-anchor="middle" font-size="9" font-weight="700">' + rows[i] + "</text>";
    }
    return out + "</g>";
  }

  function pin(x, y, kind, term, label, labelX, labelY, anchor, fontSize) {
    var filled = kind === "solid";
    var c = filled
      ? '<circle r="6.5" fill="#34d399" stroke="#e8f4ff" stroke-width="0.9"/>'
      : '<circle r="6.5" fill="none" stroke="#34d399" stroke-width="1.5" stroke-dasharray="2.4 1.7"/>';
    var lab = "";
    if (label) {
      lab =
        '<text class="t-emer" x="' + labelX + '" y="' + labelY + '" text-anchor="' + (anchor || "middle") +
        '" font-size="' + (fontSize || 10) + '" font-weight="700">' + esc(label) + "</text>";
    }
    return (
      '<g class="jfk-pin jfk-term" data-term="' + term + '" transform="translate(' + x + " " + y + ')">' +
        c + lab +
      "</g>"
    );
  }

  function compass(cx, cy, north) {
    return (
      '<g transform="translate(' + cx + " " + cy + ')">' +
        '<circle r="22" fill="none" stroke="#e8f4ff" stroke-width="1.1"/>' +
        '<path d="M0 -16L5 8L0 4L-5 8Z" fill="#f4c553" stroke="#f4c553"/>' +
        '<text x="0" y="-26" text-anchor="middle" font-size="12" font-weight="800">' + esc(north) + "</text>" +
      "</g>"
    );
  }

  /* Original recognizable JFK footprints, north up, around a pear-shaped CTA loop.
     Never traced from an official map. Coordinates are a shared desktop world space. */
  function ctaScene(opt) {
    opt = opt || {};
    var showPinLabs = opt.pinLabels !== false;
    var fT = opt.termSize || 18;
    var fS = opt.secSize || 9;
    var html = "";
    /* CTA roadway (elongated oval / pear) + AirTrain elevated loop */
    html +=
      '<path d="M500,218 C635,218 738,280 748,368 C756,452 650,518 522,520 C360,522 258,458 252,352 C246,258 368,218 500,218 Z" fill="rgba(142,192,238,0.08)" stroke="#8ec0ee" stroke-width="7"/>' +
      '<path d="M500,230 C622,230 724,286 732,368 C738,446 640,506 522,508 C372,510 272,450 268,354 C264,264 376,230 500,230 Z" fill="none" stroke="#f4c553" stroke-width="2"/>' +
      '<path d="M500,240 C614,240 712,292 720,368 C726,440 634,496 522,498 C382,500 284,444 280,356 C276,270 382,240 500,240 Z" fill="none" stroke="#f4c553" stroke-width="0.7" stroke-dasharray="6 5"/>' +
      '<text class="t-gold" x="505" y="372" text-anchor="middle" font-size="12" font-weight="800" letter-spacing="3">' + esc(L.airtrain) + "</text>";

    /* T8 — two parallel linear concourses (B along the loop, satellite C to the north) + pedestrian tunnel */
    html +=
      '<g class="jfk-term" data-term="T8">' +
        '<path class="jfk-foot" d="M385 92H688V128H385Z" fill="rgba(232,244,255,0.07)" stroke="#e8f4ff" stroke-width="1.7" stroke-linejoin="round"/>' +
        '<path class="jfk-foot" d="M516 128H540V176H516Z" fill="rgba(142,192,238,0.12)" stroke="#8ec0ee" stroke-width="1.2"/>' +
        '<path class="jfk-foot" d="M350 176H715V218H350Z" fill="rgba(232,244,255,0.07)" stroke="#e8f4ff" stroke-width="1.7" stroke-linejoin="round"/>' +
        '<text class="jfk-term-label" x="532" y="202" text-anchor="middle" font-size="' + fT + '" font-weight="800">T8</text>' +
        (showPinLabs ? '<text class="t-road" x="536" y="116" text-anchor="middle" font-size="' + fS + '" font-weight="700">C</text>' : "") +
      "</g>";

    /* T7 — compact angled finger / hammerhead on the northeast arc */
    html +=
      '<g class="jfk-term" data-term="T7">' +
        '<path class="jfk-foot" d="M678,208 L748,192 L805,162 L848,148 L878,158 L882,198 L848,210 L800,200 L748,228 L678,242 Z" fill="rgba(232,244,255,0.07)" stroke="#e8f4ff" stroke-width="1.7" stroke-linejoin="round"/>' +
        '<text class="jfk-term-label" x="760" y="210" text-anchor="middle" font-size="' + Math.max(14, fT - 2) + '" font-weight="800">T7</text>' +
      "</g>";

    /* T5 — curved horseshoe / crescent + T5i wing to the south */
    html +=
      '<g class="jfk-term" data-term="T5">' +
        '<path class="jfk-foot" d="M752,262 L792,252 C905,238 968,285 972,355 C974,428 912,478 792,468 L748,462 L760,490 L848,498 L852,522 L748,514 L736,462 L752,430 C868,436 905,405 906,355 C906,305 868,274 752,292 Z" fill="rgba(232,244,255,0.07)" stroke="#e8f4ff" stroke-width="1.7" stroke-linejoin="round"/>' +
        '<text class="jfk-term-label" x="870" y="362" text-anchor="middle" font-size="' + fT + '" font-weight="800">T5</text>' +
        (showPinLabs ? '<text class="t-road" x="800" y="508" font-size="' + fS + '" font-weight="700">T5i</text>' : "") +
      "</g>";

    /* T4 — headhouse, shorter Concourse A to the SW, signature long Concourse B to the SE */
    html +=
      '<g class="jfk-term" data-term="T4">' +
        '<path class="jfk-foot" d="M350,518 L616,518 L616,556 L936,620 L968,630 L946,658 L536,556 L424,556 L330,636 L300,616 L376,556 L350,556 Z" fill="rgba(232,244,255,0.07)" stroke="#e8f4ff" stroke-width="1.7" stroke-linejoin="round"/>' +
        '<text class="jfk-term-label" x="500" y="546" text-anchor="middle" font-size="' + fT + '" font-weight="800">T4</text>' +
        (showPinLabs ? '<text class="t-road" x="348" y="616" font-size="' + fS + '" font-weight="700">A</text><text class="t-road" x="700" y="600" font-size="' + fS + '" font-weight="700">B</text>' : "") +
      "</g>";

    /* T1 — angled Y / forked two-wing concourse extending west-southwest */
    html +=
      '<g class="jfk-term" data-term="T1">' +
        '<path class="jfk-foot" d="M248,378 L318,398 L328,452 L258,468 L168,548 L132,524 L218,454 L108,424 L100,392 L218,388 Z" fill="rgba(232,244,255,0.07)" stroke="#e8f4ff" stroke-width="1.7" stroke-linejoin="round"/>' +
        '<text class="jfk-term-label" x="250" y="430" text-anchor="middle" font-size="' + fT + '" font-weight="800">T1</text>' +
      "</g>";

    /* T6 coming-soon ghost between T5 and T7 — not an active terminal, not in the filter */
    html +=
      '<g class="jfk-t6" opacity="0.6">' +
        '<path d="M808,228 L872,218 L886,254 L820,266 Z" fill="none" stroke="#8ec0ee" stroke-width="1" stroke-dasharray="4 3"/>' +
        '<text class="t-road" x="842" y="250" text-anchor="middle" font-size="' + fS + '" font-weight="700">T6</text>' +
      "</g>";

    /* AirTrain stations on the loop face of each terminal */
    html +=
      '<g fill="#f4c553" stroke="#072448" stroke-width="0.5">' +
        '<rect x="496" y="224" width="16" height="7" rx="1"/>' +
        '<rect x="688" y="250" width="14" height="7" rx="1"/>' +
        '<rect x="728" y="360" width="7" height="14" rx="1"/>' +
        '<rect x="496" y="506" width="16" height="7" rx="1"/>' +
        '<rect x="262" y="368" width="7" height="14" rx="1"/>' +
      "</g>";

    /* Verified relief markers. Landside = toward the loop. Solid = pinpointed, dashed = confirmed at terminal. */
    html += pin(430, 218, "solid", "T8", showPinLabs ? L.doorf : "", -70, -14, "start");
    html += pin(600, 218, "solid", "T8", "", 0, 0, "middle");
    html += pin(536, 92, "open", "T8", showPinLabs ? L.post : "", 0, -14, "middle");
    html += pin(700, 208, "open", "T7", showPinLabs ? L.pre : "", 0, -14, "middle");
    html += pin(860, 200, "open", "T7", showPinLabs ? L.post : "", 16, 4, "start");
    html += pin(748, 360, "open", "T5", showPinLabs ? L.pre : "", -16, 4, "end");
    html += pin(930, 290, "solid", "T5", showPinLabs ? L.rooftop : "", 0, -36, "middle");
    html += pin(500, 518, "solid", "T4", showPinLabs ? L.l1 : "", -110, 12, "start");
    html += pin(820, 628, "solid", "T4", showPinLabs ? L.b31 : "", 0, -14, "middle");
    html += pin(322, 400, "open", "T1", showPinLabs ? L.pre : "", 16, -12, "start");
    html += pin(150, 420, "open", "T1", showPinLabs ? L.post : "", 0, -14, "middle");
    return html;
  }

  function loopDesk() {
    var W = 1120, H = 700;
    return (
      '<svg class="jfk-bp-desk" viewBox="0 0 ' + W + " " + H + '" role="img" aria-labelledby="jfk-loop-title-d jfk-loop-desc-d">' +
        '<title id="jfk-loop-title-d">' + esc(L.loopTitle) + "</title>" +
        '<desc id="jfk-loop-desc-d">' + esc(L.loopDesc) + "</desc>" +
        sheetBack("jfkd", W, H) +
        gridTicks(W, H) +
        '<text x="40" y="48" font-size="11" font-weight="700" letter-spacing="1.5">JFK · JOHN F. KENNEDY INTERNATIONAL AIRPORT — TERMINAL BLUEPRINT</text>' +
        '<text class="t-road" x="40" y="64" font-size="10">' + esc(L.sheet) + "</text>" +
        compass(1048, 62, L.north) +
        /* ARK callout — upper left / north of the passenger loop, cargo area */
        '<g class="jfk-ark">' +
          '<path d="M180 88L180 52L150 28" fill="none" stroke="#8ec0ee" stroke-width="1"/>' +
          '<path d="M144 24l8 12 8-4" fill="none" stroke="#8ec0ee" stroke-width="1"/>' +
          '<rect x="28" y="88" width="332" height="80" fill="rgba(8,40,80,0.92)" stroke="#7fb8ec" stroke-width="1"/>' +
          '<text x="40" y="108" font-size="12" font-weight="800">' + esc(L.ark1) + "</text>" +
          '<text x="40" y="124" font-size="11">' + esc(L.ark2) + "</text>" +
          wrapTspans(L.ark3, 40, 142, 46, 13, 'class="t-road" font-size="10"') +
        "</g>" +
        ctaScene({ pinLabels: true }) +
        wrapTspans(L.t6, 40, 662, 70, 12, 'class="t-road" font-size="10"') +
        '<text class="t-cyan" x="900" y="662" text-anchor="end" font-size="9" font-weight="700" letter-spacing="1.1">RELATIVE · NOT TO SCALE · 01 DEC 2026</text>' +
      "</svg>"
    );
  }

  function loopMob() {
    var W = 390, H = 520;
    return (
      '<svg class="jfk-bp-mob" viewBox="0 0 ' + W + " " + H + '" role="img" aria-labelledby="jfk-loop-title-m jfk-loop-desc-m">' +
        '<title id="jfk-loop-title-m">' + esc(L.loopTitle) + "</title>" +
        '<desc id="jfk-loop-desc-m">' + esc(L.loopDesc) + "</desc>" +
        sheetBack("jfkm", W, H) +
        gridTicks(W, H) +
        '<text x="24" y="46" font-size="8" font-weight="700" letter-spacing="0.4">JFK · TERMINAL BLUEPRINT</text>' +
        compass(348, 58, L.north) +
        /* Scale shared world geometry into the mobile sheet; oversized type so names stay readable. */
        '<g transform="translate(-20, 50) scale(0.405)">' +
          ctaScene({ pinLabels: false, termSize: 32, secSize: 20 }) +
        "</g>" +
        '<rect x="24" y="348" width="342" height="148" fill="rgba(8,40,80,0.92)" stroke="#7fb8ec" stroke-width="1"/>' +
        '<text x="34" y="368" font-size="11" font-weight="800">' + esc(L.ark1) + "</text>" +
        '<text x="34" y="386" font-size="10">' + esc(L.ark2) + "</text>" +
        wrapTspans(L.ark3, 34, 406, 46, 13, 'class="t-road" font-size="9.5"') +
        wrapTspans(L.t6, 34, 448, 46, 13, 'class="t-road" font-size="9"') +
      "</svg>"
    );
  }

  function flowDesk() {
    /* General terminal bar. Red zone is a flat sober block — no lanes, booths, or equipment.
       Gold path sits in a dedicated upper track; all captions sit below it, inside the box. */
    var y0 = 54, y1 = 236, arrowY = 90;
    var W = 1120, H = 284;
    return (
      '<svg class="jfk-bp-desk" viewBox="0 0 ' + W + " " + H + '" role="img" aria-labelledby="jfk-flow-title-d jfk-flow-desc-d">' +
        '<title id="jfk-flow-title-d">' + esc(L.flowTitle) + "</title>" +
        '<desc id="jfk-flow-desc-d">' + esc(L.flowDesc) + "</desc>" +
        sheetBack("jfkfd", W, H) +
        '<rect x="24" y="' + y0 + '" width="1072" height="' + (y1 - y0) + '" rx="4" fill="rgba(8,40,80,0.55)" stroke="#7fb8ec" stroke-width="1.2"/>' +
        '<rect x="24" y="' + y0 + '" width="200" height="' + (y1 - y0) + '" fill="rgba(244,197,83,0.06)" stroke="none"/>' +
        '<rect x="224" y="' + y0 + '" width="176" height="' + (y1 - y0) + '" fill="rgba(52,211,153,0.10)" stroke="none"/>' +
        '<rect x="400" y="' + y0 + '" width="200" height="' + (y1 - y0) + '" fill="rgba(142,192,238,0.05)" stroke="none"/>' +
        '<rect x="600" y="' + y0 + '" width="236" height="' + (y1 - y0) + '" fill="rgba(225,29,72,0.25)" stroke="#fb7185" stroke-width="1.8"/>' +
        '<rect x="836" y="' + y0 + '" width="160" height="' + (y1 - y0) + '" fill="rgba(52,211,153,0.12)" stroke="none"/>' +
        '<g stroke="#7fb8ec" stroke-width="0.6" opacity="0.55">' +
          '<line x1="224" y1="' + y0 + '" x2="224" y2="' + y1 + '"/>' +
          '<line x1="400" y1="' + y0 + '" x2="400" y2="' + y1 + '"/>' +
          '<line x1="836" y1="' + y0 + '" x2="836" y2="' + y1 + '"/>' +
          '<line x1="996" y1="' + y0 + '" x2="996" y2="' + y1 + '"/>' +
        "</g>" +
        /* Icons sit entirely ABOVE the gold path — nothing in the red zone except the path node. */
        '<g fill="none" stroke="#e8f4ff">' +
          '<path d="M62 90V68" stroke-width="2.2"/>' +
          '<path d="M62 68A20 20 0 0 1 82 90" stroke-width="1.2"/>' +
          '<rect x="448" y="74" width="104" height="8" rx="1.5" fill="#8ec0ee" fill-opacity="0.7" stroke="none"/>' +
          '<rect x="1026" y="62" width="48" height="22" rx="2" stroke-width="1.5"/>' +
          '<path d="M1034 73H1066M1050 62V84" stroke-width="1.1"/>' +
        "</g>" +
        '<path d="M40 ' + arrowY + 'H1072" fill="none" stroke="#f4c553" stroke-width="2.4" marker-end="url(#jfkfdarrow)"/>' +
        '<g stroke="#072448" stroke-width="0.7">' +
          '<circle cx="124" cy="' + arrowY + '" r="5" fill="#f4c553"/>' +
          '<circle cx="312" cy="' + arrowY + '" r="6" fill="#34d399"/>' +
          '<circle cx="500" cy="' + arrowY + '" r="5" fill="#f4c553"/>' +
          '<circle cx="718" cy="' + arrowY + '" r="5" fill="#f4c553"/>' +
          '<circle cx="916" cy="' + arrowY + '" r="6" fill="#34d399"/>' +
          '<circle cx="1046" cy="' + arrowY + '" r="5" fill="#f4c553"/>' +
        "</g>" +
        wrapTspans(L.s1, 124, 28, maxC(18), 12, 'text-anchor="middle" font-size="12" font-weight="800"') +
        wrapTspans(L.s1b, 312, 28, maxC(16), 12, 'class="t-emer" text-anchor="middle" font-size="11" font-weight="700"') +
        wrapTspans(L.s2, 500, 28, maxC(16), 12, 'text-anchor="middle" font-size="12" font-weight="800"') +
        wrapTspans(L.s3, 718, 22, maxC(22), 12, 'class="t-red" text-anchor="middle" font-size="11" font-weight="800"') +
        wrapTspans(L.s4, 916, 28, maxC(14), 12, 'class="t-emer" text-anchor="middle" font-size="11" font-weight="800"') +
        wrapTspans(L.s5, 1046, 28, maxC(12), 12, 'text-anchor="middle" font-size="11" font-weight="800"') +
        '<text x="124" y="128" text-anchor="middle" font-size="11">' + esc(L.door) + "</text>" +
        wrapTspans(L.s2b, 500, 128, maxC(18), 14, 'text-anchor="middle" font-size="11"') +
        wrapTspans(L.s3b, 718, 128, maxC(22), 14, 'class="t-red" text-anchor="middle" font-size="11"') +
        wrapTspans(L.s4b, 916, 128, maxC(14), 14, 'text-anchor="middle" font-size="11"') +
        wrapTspans(L.s5b, 1046, 128, maxC(11), 14, 'text-anchor="middle" font-size="11"') +
        '<text class="t-gold" x="32" y="262" font-size="10" font-weight="700" letter-spacing="1.4">' + esc(L.path) + "</text>" +
      "</svg>"
    );
  }

  function flowMob() {
    return (
      '<svg class="jfk-bp-mob" viewBox="0 0 390 640" role="img" aria-labelledby="jfk-flow-title-m jfk-flow-desc-m">' +
        '<title id="jfk-flow-title-m">' + esc(L.flowTitle) + "</title>" +
        '<desc id="jfk-flow-desc-m">' + esc(L.flowDesc) + "</desc>" +
        sheetBack("jfkfm", 390, 640) +
        '<rect x="28" y="28" width="334" height="580" rx="4" fill="rgba(8,40,80,0.55)" stroke="#7fb8ec" stroke-width="1.2"/>' +
        '<rect x="28" y="28" width="334" height="96" fill="rgba(244,197,83,0.06)"/>' +
        '<rect x="28" y="124" width="334" height="80" fill="rgba(52,211,153,0.10)"/>' +
        '<rect x="28" y="204" width="334" height="88" fill="rgba(142,192,238,0.05)"/>' +
        '<rect x="28" y="292" width="334" height="130" fill="rgba(225,29,72,0.25)" stroke="#fb7185" stroke-width="1.8"/>' +
        '<rect x="28" y="422" width="334" height="96" fill="rgba(52,211,153,0.12)"/>' +
        '<path d="M50 44V590" fill="none" stroke="#f4c553" stroke-width="2.3" marker-end="url(#jfkfmarrow)"/>' +
        '<g stroke="#072448" stroke-width="0.7">' +
          '<circle cx="50" cy="70" r="5" fill="#f4c553"/>' +
          '<circle cx="50" cy="160" r="6" fill="#34d399"/>' +
          '<circle cx="50" cy="248" r="5" fill="#f4c553"/>' +
          '<circle cx="50" cy="350" r="5" fill="#f4c553"/>' +
          '<circle cx="50" cy="468" r="6" fill="#34d399"/>' +
          '<circle cx="50" cy="556" r="5" fill="#f4c553"/>' +
        "</g>" +
        '<text x="195" y="58" text-anchor="middle" font-size="13" font-weight="800">' + esc(L.s1) + "</text>" +
        '<text x="195" y="76" text-anchor="middle" font-size="11">' + esc(L.door) + "</text>" +
        '<text class="t-emer" x="195" y="152" text-anchor="middle" font-size="12" font-weight="800">' + esc(L.s1b) + "</text>" +
        '<text x="195" y="236" text-anchor="middle" font-size="13" font-weight="800">' + esc(L.s2) + "</text>" +
        wrapTspans(L.s2b, 195, 254, maxC(28), 14, 'text-anchor="middle" font-size="11"') +
        wrapTspans(L.s3, 195, 314, maxC(22), 14, 'class="t-red" text-anchor="middle" font-size="13" font-weight="800"') +
        wrapTspans(L.s3b, 195, 348, maxC(22), 15, 'class="t-red" text-anchor="middle" font-size="12"') +
        wrapTspans(L.s4, 195, 452, maxC(18), 14, 'class="t-emer" text-anchor="middle" font-size="13" font-weight="800"') +
        wrapTspans(L.s4b, 195, 474, maxC(28), 14, 'text-anchor="middle" font-size="11"') +
        wrapTspans(L.s5, 195, 544, maxC(16), 14, 'text-anchor="middle" font-size="13" font-weight="800"') +
        wrapTspans(L.s5b, 195, 566, maxC(24), 14, 'text-anchor="middle" font-size="11"') +
        '<text class="t-gold" x="195" y="598" text-anchor="middle" font-size="10" font-weight="700" letter-spacing="1.2">' + esc(L.path) + "</text>" +
      "</svg>"
    );
  }


  function setTerminal(id) {
    var root = document.getElementById("jfk-blueprint");
    if (!root) return;
    var terms = ["T1", "T4", "T5", "T7", "T8"];
    var nodes = root.querySelectorAll(".jfk-term");
    for (var i = 0; i < nodes.length; i++) {
      var t = nodes[i].getAttribute("data-term");
      nodes[i].classList.remove("is-on", "is-dim");
      if (id === "all") continue;
      if (t === id) nodes[i].classList.add("is-on");
      else nodes[i].classList.add("is-dim");
    }
    var tabs = root.querySelectorAll(".jfk-bp-tab");
    for (var j = 0; j < tabs.length; j++) {
      var on = tabs[j].getAttribute("data-term") === id;
      tabs[j].setAttribute("aria-selected", on ? "true" : "false");
      tabs[j].tabIndex = on ? 0 : -1;
    }
    var card = root.querySelector("#jfk-bp-card");
    var pack = (L.cards && L.cards[id]) || T.en.cards[id] || T.en.cards.all;
    if (card && pack) {
      card.innerHTML = "<h3>" + esc(pack.title) + "</h3>" + pack.html;
    }
    root.setAttribute("data-active", id);
  }

  function onTabClick(ev) {
    var btn = ev.currentTarget;
    var id = btn.getAttribute("data-term") || "all";
    setTerminal(id);
  }

  function onTabKey(ev) {
    var keys = { ArrowLeft: -1, ArrowRight: 1, Home: "home", End: "end" };
    if (!(ev.key in keys)) return;
    ev.preventDefault();
    var tabs = Array.prototype.slice.call(document.querySelectorAll("#jfk-blueprint .jfk-bp-tab"));
    var i = tabs.indexOf(ev.currentTarget);
    var next;
    if (keys[ev.key] === "home") next = 0;
    else if (keys[ev.key] === "end") next = tabs.length - 1;
    else next = (i + keys[ev.key] + tabs.length) % tabs.length;
    tabs[next].focus();
    setTerminal(tabs[next].getAttribute("data-term") || "all");
  }

  function init() {
    var root = document.getElementById("jfk-blueprint");
    if (!root) return;
    var loopHost = root.querySelector("#jfk-bp-loop");
    var flowHost = root.querySelector("#jfk-bp-flow");
    if (loopHost) loopHost.innerHTML = loopDesk() + loopMob();
    if (flowHost) flowHost.innerHTML = flowDesk() + flowMob();
    var tabs = root.querySelectorAll(".jfk-bp-tab");
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener("click", onTabClick);
      tabs[i].addEventListener("keydown", onTabKey);
    }
    setTerminal("all");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
