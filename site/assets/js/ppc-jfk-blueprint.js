/* ppc-jfk-blueprint.js · 20261201jfk6 · base plate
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
      stepsAria: "Passenger and pet path from the entrance to the boarding gate",
      step1: "Entrance",
      step2: "Check-in",
      step3: "TSA Security / Customs",
      step4: "Post-security Pet Relief",
      step5: "Boarding Gate",
      zoneShort: "Security / Customs",
      tn5: "Terminal 5 (JetBlue)", tn5s: "T5 · JetBlue",
      tn6: "Terminal 6 (Future)", tn6s: "T6 · Future",
      tn7: "Terminal 7", tn7s: "T7",
      tn8: "Terminal 8 (American)", tn8s: "T8 · American",
      tn4: "Terminal 4 (Delta)", tn4s: "T4 · Delta",
      tnNto: "New Terminal One (NTO)", tnNtos: "NTO",
      tn1: "Terminal 1 (International)", tn1s: "T1 · International",
      parking: "Public Parking",
      airtrainJfk: "AirTrain JFK",
      future: "Future / under construction",
      zoomGroup: "Map zoom",
      zoomIn: "Zoom in",
      zoomOut: "Zoom out",
      zoomReset: "Reset to 1:1",
      zoomViewport: "JFK terminal blueprint. Use plus and minus to zoom, arrow keys to pan, and 1 to reset.",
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
      stepsAria: "Parcours passager et animal, de l’entrée à la porte d’embarquement",
      step1: "Entrée",
      step2: "Enregistrement",
      step3: "Sûreté TSA / Douane",
      step4: "Espace sanitaire après sûreté",
      step5: "Porte d’embarquement",
      zoneShort: "Sûreté / Douane",
      tn5: "Terminal 5 (JetBlue)", tn5s: "T5 · JetBlue",
      tn6: "Terminal 6 (futur)", tn6s: "T6 · futur",
      tn7: "Terminal 7", tn7s: "T7",
      tn8: "Terminal 8 (American)", tn8s: "T8 · American",
      tn4: "Terminal 4 (Delta)", tn4s: "T4 · Delta",
      tnNto: "New Terminal One (NTO)", tnNtos: "NTO",
      tn1: "Terminal 1 (international)", tn1s: "T1 · international",
      parking: "Parking public",
      airtrainJfk: "AirTrain JFK",
      future: "Futur / en construction",
      zoomGroup: "Zoom du plan",
      zoomIn: "Zoom avant",
      zoomOut: "Zoom arrière",
      zoomReset: "Réinitialiser à 1:1",
      zoomViewport: "Schéma des terminaux de JFK. Utilisez plus et moins pour zoomer, les flèches pour vous déplacer, et 1 pour réinitialiser.",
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
      stepsAria: "Recorrido del pasajero y la mascota, de la entrada a la puerta de embarque",
      step1: "Entrada",
      step2: "Facturación",
      step3: "Seguridad TSA / Aduanas",
      step4: "Zona de alivio después de seguridad",
      step5: "Puerta de embarque",
      zoneShort: "Seguridad / Aduanas",
      tn5: "Terminal 5 (JetBlue)", tn5s: "T5 · JetBlue",
      tn6: "Terminal 6 (futuro)", tn6s: "T6 · futuro",
      tn7: "Terminal 7", tn7s: "T7",
      tn8: "Terminal 8 (American)", tn8s: "T8 · American",
      tn4: "Terminal 4 (Delta)", tn4s: "T4 · Delta",
      tnNto: "New Terminal One (NTO)", tnNtos: "NTO",
      tn1: "Terminal 1 (internacional)", tn1s: "T1 · internacional",
      parking: "Aparcamiento público",
      airtrainJfk: "AirTrain JFK",
      future: "Futuro / en construcción",
      zoomGroup: "Zoom del plano",
      zoomIn: "Acercar",
      zoomOut: "Alejar",
      zoomReset: "Restablecer a 1:1",
      zoomViewport: "Plano de terminales de JFK. Use más y menos para el zoom, las flechas para desplazarse y 1 para restablecer.",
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
      stepsAria: "Weg von Passagier und Tier, vom Eingang zum Abflugsteig",
      step1: "Eingang",
      step2: "Check-in",
      step3: "TSA-Sicherheit / Zoll",
      step4: "Tiertoilette nach der Kontrolle",
      step5: "Abflugsteig",
      zoneShort: "Sicherheit / Zoll",
      tn5: "Terminal 5 (JetBlue)", tn5s: "T5 · JetBlue",
      tn6: "Terminal 6 (geplant)", tn6s: "T6 · geplant",
      tn7: "Terminal 7", tn7s: "T7",
      tn8: "Terminal 8 (American)", tn8s: "T8 · American",
      tn4: "Terminal 4 (Delta)", tn4s: "T4 · Delta",
      tnNto: "New Terminal One (NTO)", tnNtos: "NTO",
      tn1: "Terminal 1 (International)", tn1s: "T1 · International",
      parking: "Öffentlicher Parkplatz",
      airtrainJfk: "AirTrain JFK",
      future: "Geplant / im Bau",
      zoomGroup: "Kartenzoom",
      zoomIn: "Vergrößern",
      zoomOut: "Verkleinern",
      zoomReset: "Auf 1:1 zurücksetzen",
      zoomViewport: "JFK-Terminalplan. Plus und Minus zum Zoomen, Pfeiltasten zum Verschieben, 1 zum Zurücksetzen.",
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
      stepsAria: "Percorso del passeggero e dell’animale, dall’ingresso al gate d’imbarco",
      step1: "Ingresso",
      step2: "Check-in",
      step3: "Sicurezza TSA / Dogana",
      step4: "Area di sgambamento dopo i controlli",
      step5: "Gate d’imbarco",
      zoneShort: "Sicurezza / Dogana",
      tn5: "Terminal 5 (JetBlue)", tn5s: "T5 · JetBlue",
      tn6: "Terminal 6 (futuro)", tn6s: "T6 · futuro",
      tn7: "Terminal 7", tn7s: "T7",
      tn8: "Terminal 8 (American)", tn8s: "T8 · American",
      tn4: "Terminal 4 (Delta)", tn4s: "T4 · Delta",
      tnNto: "New Terminal One (NTO)", tnNtos: "NTO",
      tn1: "Terminal 1 (internazionale)", tn1s: "T1 · internazionale",
      parking: "Parcheggio pubblico",
      airtrainJfk: "AirTrain JFK",
      future: "Futuro / in costruzione",
      zoomGroup: "Zoom della mappa",
      zoomIn: "Ingrandisci",
      zoomOut: "Riduci",
      zoomReset: "Ripristina a 1:1",
      zoomViewport: "Schema dei terminal di JFK. Usare più e meno per lo zoom, le frecce per spostarsi e 1 per ripristinare.",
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
      stepsAria: "入口から搭乗ゲートまでの、旅客とペットの経路",
      step1: "入口",
      step2: "チェックイン",
      step3: "保安検査・税関（レッドゾーン）",
      step4: "保安検査後のレリーフ",
      step5: "搭乗ゲート",
      zoneShort: "保安検査・税関",
      tn5: "第5ターミナル（JetBlue）", tn5s: "T5 · JetBlue",
      tn6: "第6ターミナル（開業予定）", tn6s: "T6 · 予定",
      tn7: "第7ターミナル", tn7s: "T7",
      tn8: "第8ターミナル（American）", tn8s: "T8 · American",
      tn4: "第4ターミナル（Delta）", tn4s: "T4 · Delta",
      tnNto: "New Terminal One（NTO）", tnNtos: "NTO",
      tn1: "第1ターミナル（国際線）", tn1s: "T1 · 国際線",
      parking: "公共駐車場",
      airtrainJfk: "AirTrain JFK",
      future: "開業予定 / 建設中",
      zoomGroup: "地図のズーム",
      zoomIn: "拡大",
      zoomOut: "縮小",
      zoomReset: "1:1に戻す",
      zoomViewport: "JFKターミナル図面。プラスとマイナスで拡大縮小、矢印キーで移動、1でリセットできます。",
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
        '<marker id="' + prefix + 'cyarrow" markerWidth="11" markerHeight="11" refX="9" refY="5.5" orient="auto">' +
          '<path d="M0 1L10 5.5L0 10Z" fill="#22d3ee"/>' +
        "</marker>" +
        '<marker id="' + prefix + 'cychev" markerWidth="9" markerHeight="9" refX="5" refY="4.5" orient="auto">' +
          '<path d="M0.5 1L8 4.5L0.5 8Z" fill="#38e8ff"/>' +
        "</marker>" +
        /* Soft hole-masks so a selected terminal stays bright under the dim veil. */
        maskHole(prefix, "T5", "M128,148 L148,78 L198,36 L275,36 L296,95 L308,180 L292,214 L230,204 L168,186 Z") +
        maskHole(prefix, "T7", "M672,188 L672,68 L722,30 L808,30 L868,75 L878,160 L800,204 L696,208 Z") +
        maskHole(prefix, "T8", "M748,226 L926,226 L926,328 L748,328 L734,304 L734,250 Z") +
        maskHole(prefix, "T4", "M682,348 L788,362 L878,478 L856,528 L790,546 L718,546 L662,502 L676,418 Z") +
        maskHole(prefix, "T1", "M298,352 L326,382 L310,508 L228,536 L128,512 L122,428 L122,396 L198,358 Z") +
      "</defs>"
    );
  }

  function maskHole(prefix, id, d) {
    return (
      '<mask id="' + prefix + 'mask-' + id + '" maskUnits="userSpaceOnUse">' +
        '<rect width="1024" height="576" fill="white"/>' +
        '<path d="' + d + '" fill="black"/>' +
      "</mask>"
    );
  }

  function pin(x, y, kind, term) {
    var filled = kind === "solid";
    var c = filled
      ? '<circle r="5.5" fill="#34d399" stroke="#e8f4ff" stroke-width="0.9"/>'
      : '<circle r="5.5" fill="none" stroke="#34d399" stroke-width="1.5" stroke-dasharray="2.2 1.6"/>';
    return '<g class="jfk-pin jfk-term" data-term="' + term + '" transform="translate(' + x + " " + y + ')">' + c + "</g>";
  }

  function routeBadge(n, x, y, r, font) {
    r = r || 10;
    font = font || 11.5;
    return (
      '<g class="jfk-badge" transform="translate(' + x + " " + y + ')">' +
        '<circle r="' + r + '" fill="#FF2E88" stroke="#061c3d" stroke-width="' + (r > 14 ? 2.6 : 1.8) + '"/>' +
        '<text class="t-badge" fill="#ffffff" text-anchor="middle" y="' + (font * 0.36).toFixed(1) + '" font-size="' + font + '" font-weight="800">' + n + "</text>" +
      "</g>"
    );
  }

  function jfkBevelBadge(x, y, text, borderCol, ax, ay) {
    var bw = Math.max(76, text.length * 6.2 + 18), bh = 21, c = 5;
    var x0 = x - bw / 2, y0 = y - bh / 2, x1 = x + bw / 2, y1 = y + bh / 2;
    var poly = (x0+c).toFixed(1)+","+y0.toFixed(1)+" "+(x1-c).toFixed(1)+","+y0.toFixed(1)+" "+
      x1.toFixed(1)+","+(y0+c).toFixed(1)+" "+x1.toFixed(1)+","+(y1-c).toFixed(1)+" "+
      (x1-c).toFixed(1)+","+y1.toFixed(1)+" "+(x0+c).toFixed(1)+","+y1.toFixed(1)+" "+
      x0.toFixed(1)+","+(y1-c).toFixed(1)+" "+x0.toFixed(1)+","+(y0+c).toFixed(1);
    var out = '<g class="bp-exit-badge">';
    if (ax != null && ay != null) {
      out += '<line x1="'+x+'" y1="'+y+'" x2="'+ax+'" y2="'+ay+'" stroke="'+borderCol+'" stroke-width="1.6" stroke-dasharray="2.5 2.5"/>';
      out += '<circle cx="'+ax+'" cy="'+ay+'" r="4.2" fill="'+borderCol+'" stroke="#061c3d" stroke-width="1.6"/>';
    }
    out += '<polygon points="'+poly+'" fill="#061c3d" fill-opacity="0.95" stroke="'+borderCol+'" stroke-width="1.8"/>';
    out += '<text x="'+x+'" y="'+(y+3.8)+'" text-anchor="middle" fill="#f7f4ec" font-family="Inter,system-ui,sans-serif" font-size="9.5" font-weight="800">'+esc(text)+'</text></g>';
    return out;
  }

  function routeDraw(term, pts, badges, zone, opt) {
    opt = opt || {};
    var prefix = opt.prefix || "jfkd";
    var r = opt.badgeR || 9;
    var font = opt.badgeFont || 11;
    var zfont = opt.zoneFont || 8.5;
    var points = pts.map(function (p) { return p[0] + "," + p[1]; }).join(" ");
    var html = '<g class="jfk-route" data-term="' + term + '">';
    if (zone && zone.d) {
      html += '<path class="jfk-tsa-zone" d="' + zone.d + '" fill="#1e4d7b" fill-opacity="0.46" stroke="#93c5fd" stroke-width="1.4" stroke-dasharray="4 3"/>';
    }
    if (zone && zone.tx != null) {
      var tsaFont = opt.short ? 12 : 8.5;
      html += '<text class="jfk-tsa-lbl" x="' + zone.tx + '" y="' + zone.ty + '" text-anchor="middle" fill="#e2efff" stroke="#061c3d" stroke-width="2.6" paint-order="stroke" font-family="Inter,system-ui,sans-serif" font-size="' + tsaFont + '" font-weight="800" letter-spacing="0.5">TSA</text>';
    }
    if (zone && zone.lx != null && !opt.short) {
      html += '<text class="t-tsa jfk-zone-lab" x="' + zone.lx + '" y="' + zone.ly + '" text-anchor="' + (zone.anchor || "middle") +
        '" fill="#cfe5ff" stroke="#061c3d" stroke-width="2.4" paint-order="stroke" font-size="' + zfont + '" font-weight="700">' + esc(L.zoneShort) + "</text>";
    }
    html +=
      '<polyline class="bp-route-under" points="' + points + '" fill="none" stroke="#061c3d" stroke-width="8.0" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0.1 9.5" opacity="0.95"/>' +
      '<polyline class="bp-route-dots" points="' + points + '" fill="none" stroke="#FF2E88" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0.1 9.5"/>';
    for (var i = 0; i < badges.length; i++) {
      html += routeBadge(badges[i].n, badges[i].x, badges[i].y, r, font);
    }
    return html + "</g>";
  }

  function hull(id, d) {
    return (
      '<g class="jfk-term" data-term="' + id + '">' +
        '<path class="jfk-foot" d="' + d + '" fill="#1e6b52" fill-opacity="0.48" stroke="#f7f4ec" stroke-width="1.8" stroke-linejoin="round"/>' +
      "</g>"
    );
  }

  function veil(prefix, id) {
    return (
      '<g class="jfk-veil" data-term="' + id + '">' +
        '<rect width="1024" height="576" fill="rgba(0,16,40,0.40)" mask="url(#' + prefix + 'mask-' + id + ')"/>' +
      "</g>"
    );
  }

  function pinLab(term, x, y, text, anchor, font) {
    font = font || 8.5;
    return (
      '<text class="jfk-pinlab t-emer" data-term="' + term + '" x="' + x + '" y="' + y +
      '" text-anchor="' + (anchor || "middle") + '" font-size="' + font + '" font-weight="700">' + esc(text) + "</text>"
    );
  }

  function scene(opt) {
    opt = opt || {};
    var prefix = opt.prefix || "jfkd";
    var short = !!opt.short;
    var fN = opt.nameFont || 11;
    var fS = opt.secFont || 9;
    var pf = opt.pinFont || 8.5;
    var html = "";

    /* Marc's zero-text architectural plate, 16:9, coordinates in viewBox 0 0 1024 576. */
    html +=
      '<rect width="1024" height="576" fill="#002b60"/>' +
      '<image href="/assets/img/airports/bp-jfk-plan.webp?v=20261201jfk6" x="0" y="0" width="1024" height="576" preserveAspectRatio="xMidYMid meet"/>' +
      '<rect x="5" y="5" width="1014" height="566" fill="none" stroke="#7fb8ec" stroke-width="1.4"/>' +
      '<rect x="9" y="9" width="1006" height="558" fill="none" stroke="#7fb8ec" stroke-width="0.5"/>';

    html += veil(prefix, "T5") + veil(prefix, "T7") + veil(prefix, "T8") + veil(prefix, "T4") + veil(prefix, "T1");

    /* Gold highlight silhouettes — visible only when that terminal is selected. */
    html +=
      hull("T5", "M128,148 L148,78 L198,36 L275,36 L296,95 L308,180 L292,214 L230,204 L168,186 Z") +
      hull("T7", "M672,188 L672,68 L722,30 L808,30 L868,75 L878,160 L800,204 L696,208 Z") +
      hull("T8", "M748,226 L926,226 L926,328 L748,328 L734,304 L734,250 Z") +
      hull("T4", "M682,348 L788,362 L878,478 L856,528 L790,546 L718,546 L662,502 L676,418 Z") +
      hull("T1", "M298,352 L326,382 L310,508 L228,536 L128,512 L122,428 L122,396 L198,358 Z");

    /* Terminal names: safely inset inside 0..1024 x 0..576 with generous margins, zero clipping and zero zoom-button overlap. */
    html +=
      '<text class="t-ice" x="206" y="224" text-anchor="middle" stroke="#061c3d" stroke-width="3" paint-order="stroke" font-size="' + fN + '" font-weight="800">' + esc(short ? L.tn5s : L.tn5) + "</text>" +
      '<text class="t-road" x="512" y="24" text-anchor="middle" stroke="#061c3d" stroke-width="2.6" paint-order="stroke" font-size="' + fS + '" font-weight="700">' + esc(short ? L.tn6s : L.tn6) + "</text>" +
      '<text class="t-ice" x="782" y="220" text-anchor="middle" stroke="#061c3d" stroke-width="3" paint-order="stroke" font-size="' + fN + '" font-weight="800">' + esc(short ? L.tn7s : L.tn7) + "</text>" +
      '<text class="t-ice" x="832" y="346" text-anchor="middle" stroke="#061c3d" stroke-width="3" paint-order="stroke" font-size="' + fN + '" font-weight="800">' + esc(short ? L.tn8s : L.tn8) + "</text>" +
      '<text class="t-ice" x="936" y="424" text-anchor="middle" stroke="#061c3d" stroke-width="3" paint-order="stroke" font-size="' + fN + '" font-weight="800">' + esc(short ? L.tn4s : L.tn4) + "</text>" +
      '<text class="t-road" x="512" y="562" text-anchor="middle" stroke="#061c3d" stroke-width="2.6" paint-order="stroke" font-size="' + fS + '" font-weight="700">' + esc(short ? L.tnNtos : L.tnNto) + "</text>" +
      '<text class="t-ice" x="214" y="550" text-anchor="middle" stroke="#061c3d" stroke-width="3" paint-order="stroke" font-size="' + fN + '" font-weight="800">' + esc(short ? L.tn1s : L.tn1) + "</text>" +
      '<text class="t-gold" x="512" y="264" text-anchor="middle" stroke="#061c3d" stroke-width="3" paint-order="stroke" font-size="' + fS + '" font-weight="800" letter-spacing="1.6">' + esc(L.airtrainJfk) + "</text>" +
      '<text class="t-road" x="232" y="288" text-anchor="middle" stroke="#061c3d" stroke-width="3" paint-order="stroke" font-size="' + fS + '" font-weight="700">' + esc(L.parking) + "</text>";

    /* Charter central Road loop (#5cc8ff thick solid) + AirTrain JFK loop (#e05a47 thin crisp solid, zero sleeper ties — ask-evxj5l) */
    html +=
      '<g class="jfk-charter-loops">' +
        '<rect x="332" y="216" width="360" height="144" rx="72" ry="72" fill="none" stroke="#061c3d" stroke-width="8.0" opacity="0.9"/>' +
        '<rect x="332" y="216" width="360" height="144" rx="72" ry="72" fill="none" stroke="#5cc8ff" stroke-width="5.0"/>' +
        '<rect x="356" y="236" width="312" height="104" rx="52" ry="52" fill="none" stroke="#061c3d" stroke-width="4.2" opacity="0.88"/>' +
        '<rect x="356" y="236" width="312" height="104" rx="52" ry="52" fill="none" stroke="#e05a47" stroke-width="2.0"/>' +
      '</g>';

    /* ARK Cargo copper badge (#b86b2a) — top-left corner, clear of T5 */
    html +=
      '<g class="jfk-ark">' +
        '<polygon points="16,10 154,10 160,16 160,34 154,40 16,40 10,34 10,16" fill="#b86b2a" stroke="#f7f4ec" stroke-width="1.6"/>' +
        '<text x="85" y="29" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="800">' + esc(L.ark1) + "</text>" +
        wrapTspans(L.ark2, 12, 54, short ? 20 : 32, fS, 'class="t-road" font-size="' + Math.max(7, fS - 1) + '"') +
      "</g>";

    /* Direct PCC 2.0 45-degree beveled access badges for ALL 5 terminals + central road */
    html +=
      jfkBevelBadge(395, 198, "AirTrain · T5", "#e05a47", 342, 224) +
      jfkBevelBadge(618, 198, "AirTrain · T7", "#e05a47", 662, 226) +
      jfkBevelBadge(680, 288, "AirTrain · T8", "#e05a47", 698, 288) +
      jfkBevelBadge(626, 374, "AirTrain · T4", "#e05a47", 668, 344) +
      jfkBevelBadge(396, 374, "AirTrain · T1", "#e05a47", 344, 348) +
      jfkBevelBadge(512, 288, "Road · Taxi / Bus", "#5cc8ff", 512, 358);

    /* Verified relief dots on all five active terminals (always visible). */
    html +=
      pin(292, 178, "open", "T5") +
      pin(256, 80, "solid", "T5") +
      pin(708, 368, "solid", "T4") +
      pin(808, 488, "solid", "T4") +
      pin(768, 300, "solid", "T8") +
      pin(878, 252, "open", "T8") +
      pin(292, 382, "open", "T1") +
      pin(228, 478, "open", "T1") +
      pin(700, 186, "open", "T7") +
      pin(786, 82, "open", "T7");

    /* Pin captions only when that terminal is selected (desktop — mobile uses the HTML legend). */
    if (!short) html +=
      pinLab("T5", 300, 40, L.rooftop, "start", pf) +
      pinLab("T4", 700, 358, L.l1, "end", pf) +
      pinLab("T4", 830, 500, L.b31, "start", pf) +
      pinLab("T8", 768, 318, L.doorf, "start", pf) +
      pinLab("T1", 300, 370, L.pre, "start", pf) +
      pinLab("T1", 270, 500, L.post, "start", pf) +
      pinLab("T7", 688, 174, L.pre, "end", pf) +
      pinLab("T7", 830, 70, L.post, "start", pf) +
      pinLab("T5", 304, 168, L.pre, "start", pf);

    /* Electric-cyan doorway-to-gate routes. ALL shows all five active terminals. */
    html +=
      routeDraw("T4",
        [[692, 348], [718, 378], [748, 412], [778, 450], [808, 488], [822, 522]],
        [
          { n: 1, x: 678, y: 338 },
          { n: 2, x: 734, y: 404 },
          { n: 3, x: 796, y: 444 },
          { n: 4, x: 830, y: 480 },
          { n: 5, x: 846, y: 524 }
        ],
        { d: "M748,430 L792,442 L806,472 L758,460 Z", tx: 774, ty: 454, lx: 744, ly: 426, anchor: "end" },
        opt) +
      routeDraw("T5",
        [[312, 200], [280, 176], [252, 152], [246, 112], [255, 78], [262, 50]],
        [
          { n: 1, x: 326, y: 204 },
          { n: 2, x: 258, y: 168 },
          { n: 3, x: 228, y: 118 },
          { n: 4, x: 274, y: 80 },
          { n: 5, x: 280, y: 46 }
        ],
        { d: "M214,108 L252,122 L240,144 L202,130 Z", tx: 222, ty: 136, lx: 196, ly: 102, anchor: "end" },
        opt) +
      routeDraw("T8",
        [[736, 280], [774, 280], [814, 280], [850, 280], [880, 256], [910, 250]],
        [
          { n: 1, x: 736, y: 300 },
          { n: 2, x: 800, y: 300 },
          { n: 3, x: 850, y: 264 },
          { n: 4, x: 878, y: 236 },
          { n: 5, x: 926, y: 250 }
        ],
        { d: "M836,238 H858 V322 H836 Z", tx: 847, ty: 304, lx: 820, ly: 216, anchor: "end" },
        opt) +
      routeDraw("T1",
        [[312, 358], [282, 384], [250, 414], [234, 446], [228, 478], [226, 512]],
        [
          { n: 1, x: 328, y: 352 },
          { n: 2, x: 258, y: 402 },
          { n: 3, x: 252, y: 450 },
          { n: 4, x: 208, y: 478 },
          { n: 5, x: 246, y: 526 }
        ],
        { d: "M216,432 L260,440 L250,466 L208,458 Z", tx: 228, ty: 452, lx: 194, ly: 444, anchor: "end" },
        opt) +
      routeDraw("T7",
        [[682, 206], [710, 176], [740, 148], [768, 118], [786, 82], [796, 48]],
        [
          { n: 1, x: 666, y: 218 },
          { n: 2, x: 754, y: 164 },
          { n: 3, x: 748, y: 108 },
          { n: 4, x: 770, y: 80 },
          { n: 5, x: 816, y: 44 }
        ],
        { d: "M748,108 L792,96 L804,126 L760,138 Z", tx: 780, ty: 122, lx: 806, ly: 96, anchor: "start" },
        opt);

    return html;
  }

  function loopDesk() {
    var W = 1024, H = 576;
    return (
      '<svg class="jfk-bp-desk" viewBox="0 0 ' + W + " " + H + '" role="img" aria-labelledby="jfk-loop-title-d jfk-loop-desc-d">' +
        '<title id="jfk-loop-title-d">' + esc(L.loopTitle) + "</title>" +
        '<desc id="jfk-loop-desc-d">' + esc(L.loopDesc) + "</desc>" +
        defs("jfkd") +
        scene({ prefix: "jfkd", short: false, nameFont: 11, secFont: 9, badgeR: 9, badgeFont: 11, zoneFont: 8 }) +
      "</svg>"
    );
  }

  function loopMob() {
    var W = 1024, H = 576;
    return (
      '<svg class="jfk-bp-mob" viewBox="0 0 ' + W + " " + H + '" role="img" aria-labelledby="jfk-loop-title-m jfk-loop-desc-m">' +
        '<title id="jfk-loop-title-m">' + esc(L.loopTitle) + "</title>" +
        '<desc id="jfk-loop-desc-m">' + esc(L.loopDesc) + "</desc>" +
        defs("jfkm") +
        scene({ prefix: "jfkm", short: true, nameFont: 15, secFont: 13, badgeR: 15, badgeFont: 18, zoneFont: 12, pinFont: 13 }) +
      "</svg>"
    );
  }


  var JFK_LEG = {
    en: { road: "Road access (car / taxi / bus)", air: "AirTrain JFK loop", route: "Pedestrian route 1 → 5", term: "Terminals (T1, T4, T5, T7, T8)", cargo: "Cargo (THE ARK at JFK)", bcp: "TSA Security / Customs", relief: "Verified pet relief areas" },
    fr: { road: "Accès route (voiture / taxi / bus)", air: "Boucle AirTrain JFK", route: "Chemin piéton 1 → 5", term: "Terminaux (T1, T4, T5, T7, T8)", cargo: "Fret (THE ARK at JFK)", bcp: "Sûreté TSA / Douane", relief: "Aires canines vérifiées" },
    es: { road: "Acceso por carretera (coche / taxi / bus)", air: "Bucle AirTrain JFK", route: "Ruta peatonal 1 → 5", term: "Terminales (T1, T4, T5, T7, T8)", cargo: "Carga (THE ARK at JFK)", bcp: "Seguridad TSA / Aduana", relief: "Áreas de alivio verificadas" },
    de: { road: "Straßenzugang (Auto / Taxi / Bus)", air: "AirTrain JFK Ring", route: "Fußweg 1 → 5", term: "Terminals (T1, T4, T5, T7, T8)", cargo: "Fracht (THE ARK at JFK)", bcp: "TSA-Sicherheit / Zoll", relief: "Bestätigte Tier-Ausläufe" },
    it: { road: "Accesso stradale (auto / taxi / bus)", air: "Anello AirTrain JFK", route: "Percorso pedonale 1 → 5", term: "Terminal (T1, T4, T5, T7, T8)", cargo: "Cargo (THE ARK at JFK)", bcp: "Sicurezza TSA / Dogana", relief: "Aree pet relief verificate" },
    ja: { road: "道路アクセス（車・タクシー・バス）", air: "AirTrain JFKループ", route: "徒歩ルート 1 → 5", term: "ターミナル（T1・T4・T5・T7・T8）", cargo: "貨物（THE ARK at JFK）", bcp: "TSA保安検査・税関", relief: "ペットトイレ（確認済み）" }
  };

  function renderSteps(root) {
    var legend = root.querySelector(".jfk-bp-legend");
    if (legend) {
      var lg = JFK_LEG[(document.documentElement.lang || "en").slice(0, 2).toLowerCase()] || JFK_LEG.en;
      var box = document.createElement("div");
      box.className = "bp-legend pcc2-osm-legend";
      box.setAttribute("aria-label", "Map legend");
      box.innerHTML =
        '<span><i class="bp-sw sw-road"></i>' + esc(lg.road) + '</span>' +
        '<span><i class="bp-sw sw-metro"></i>' + esc(lg.air) + '</span>' +
        '<span><i class="bp-sw sw-route-dots"></i>' + esc(lg.route) + '</span>' +
        '<span><i class="bp-sw sw-term"></i>' + esc(lg.term) + '</span>' +
        '<span><i class="bp-sw sw-cargo"></i>' + esc(lg.cargo) + '</span>' +
        '<span><i class="bp-sw sw-tsa"></i>' + esc(lg.bcp) + '</span>' +
        '<span><i class="bp-sw sw-relief-p">P</i>' + esc(lg.relief) + '</span>';
      legend.parentNode.replaceChild(box, legend);
    }
    var ol = root.querySelector("#jfk-bp-steps");
    if (ol) {
      ol.setAttribute("aria-label", L.stepsAria);
      var steps = [L.step1, L.step2, L.step3, L.step4, L.step5];
      var html = "";
      for (var i = 0; i < steps.length; i++) {
        html += '<li><span class="n" aria-hidden="true">' + (i + 1) + "</span>" + esc(steps[i]) + "</li>";
      }
      ol.innerHTML = html;
    }
  }


  /* ── CAD-style zoom / pan ─────────────────────────────────────────── */
  var ZOOM_MIN = 1;
  var ZOOM_MAX = 3.5; /* 23/12/2026 global airport zoom: 1x -> 3.5x */
  var ZOOM_STEP = 0.5;
  var TERM_FRAMES = {
    T5: { x: 100, y: 16, w: 260, h: 230 },
    T7: { x: 630, y: 8, w: 300, h: 240 },
    T8: { x: 690, y: 186, w: 310, h: 200 },
    T4: { x: 630, y: 310, w: 320, h: 260 },
    T1: { x: 80, y: 320, w: 290, h: 250 }
  };
  var zoom = { s: 1, x: 0, y: 0, vp: null, layer: null, sheet: null, anim: 0, ready: false };

  function clamp(n, a, b) { return n < a ? a : n > b ? b : n; }
  function reduceMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function clampPanTo(s, x, y) {
    var w = zoom.vp ? zoom.vp.clientWidth : 0;
    var h = zoom.vp ? zoom.vp.clientHeight : 0;
    var minX = w - w * s;
    var minY = h - h * s;
    return { s: s, x: clamp(x, Math.min(0, minX), 0), y: clamp(y, Math.min(0, minY), 0) };
  }

  function applyZoom() {
    if (!zoom.layer) return;
    var c = clampPanTo(zoom.s, zoom.x, zoom.y);
    zoom.s = c.s; zoom.x = c.x; zoom.y = c.y;
    zoom.layer.style.transform = "translate(" + zoom.x.toFixed(2) + "px," + zoom.y.toFixed(2) + "px) scale(" + zoom.s.toFixed(4) + ")";
    if (zoom.sheet) zoom.sheet.classList.toggle("is-zoomed", zoom.s > 1.001);
    if (zoom.vp) {
      zoom.vp.style.touchAction = zoom.s > 1.001 ? "none" : "pan-y";
      zoom.vp.setAttribute("data-scale", zoom.s.toFixed(2));
    }
    var minus = zoom.sheet && zoom.sheet.querySelector('[data-zoom="out"]');
    var reset = zoom.sheet && zoom.sheet.querySelector('[data-zoom="reset"]');
    var plus = zoom.sheet && zoom.sheet.querySelector('[data-zoom="in"]');
    if (minus) minus.disabled = zoom.s <= ZOOM_MIN + 0.001;
    if (reset) reset.disabled = zoom.s <= ZOOM_MIN + 0.001 && Math.abs(zoom.x) < 0.5 && Math.abs(zoom.y) < 0.5;
    if (plus) plus.disabled = zoom.s >= ZOOM_MAX - 0.001;
  }

  function goTo(s2, x2, y2, animate) {
    if (!zoom.vp) return;
    var t = clampPanTo(clamp(s2, ZOOM_MIN, ZOOM_MAX), x2, y2);
    s2 = t.s; x2 = t.x; y2 = t.y;
    if (!animate || reduceMotion()) {
      zoom.anim += 1;
      zoom.s = s2; zoom.x = x2; zoom.y = y2;
      applyZoom();
      return;
    }
    var s0 = zoom.s, x0 = zoom.x, y0 = zoom.y;
    var token = ++zoom.anim;
    var t0 = performance.now();
    var dur = 420;
    function frame(now) {
      if (token !== zoom.anim) return;
      var p = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      zoom.s = s0 + (s2 - s0) * e;
      zoom.x = x0 + (x2 - x0) * e;
      zoom.y = y0 + (y2 - y0) * e;
      applyZoom();
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function zoomAround(s2, cx, cy, animate) {
    s2 = clamp(s2, ZOOM_MIN, ZOOM_MAX);
    var nx, ny;
    if (s2 <= ZOOM_MIN + 0.0001) { nx = 0; ny = 0; }
    else {
      nx = cx - (cx - zoom.x) * (s2 / zoom.s);
      ny = cy - (cy - zoom.y) * (s2 / zoom.s);
    }
    goTo(s2, nx, ny, animate);
  }

  function resetZoom(animate) { goTo(1, 0, 0, animate !== false); }

  function zoomToTerm(id, animate) {
    if (!zoom.vp || !zoom.ready) return;
    if (id === "all" || !TERM_FRAMES[id]) { resetZoom(animate); return; }
    var f = TERM_FRAMES[id];
    var vw = zoom.vp.clientWidth;
    var vh = zoom.vp.clientHeight;
    if (!vw || !vh) { resetZoom(false); return; }
    var fit = Math.min(1024 / f.w, 576 / f.h) * 0.92;
    var s = clamp(fit, 1.9, 2.2);
    var cx = (f.x + f.w / 2) / 1024 * vw;
    var cy = (f.y + f.h / 2) / 576 * vh;
    goTo(s, vw / 2 - cx * s, vh / 2 - cy * s, animate !== false);
  }

  function mountViewport(root) {
    var sheet = root.querySelector(".jfk-bp-sheet");
    var loopHost = root.querySelector("#jfk-bp-loop");
    if (!sheet || !loopHost) return;
    var vp = document.createElement("div");
    vp.className = "jfk-bp-viewport";
    vp.id = "jfk-bp-viewport";
    vp.setAttribute("tabindex", "0");
    vp.setAttribute("role", "group");
    vp.setAttribute("aria-label", L.zoomViewport || L.loopTitle);
    loopHost.parentNode.insertBefore(vp, loopHost);
    loopHost.classList.add("jfk-bp-zoom-layer");
    vp.appendChild(loopHost);

    var ctrl = document.createElement("div");
    ctrl.className = "jfk-bp-zoom";
    ctrl.setAttribute("role", "group");
    ctrl.setAttribute("aria-label", L.zoomGroup || "Zoom");
    ctrl.innerHTML =
      '<button type="button" data-zoom="out" aria-label="' + esc(L.zoomOut || "Zoom out") + '" title="' + esc(L.zoomOut || "Zoom out") + '">−</button>' +
      '<button type="button" data-zoom="reset" aria-label="' + esc(L.zoomReset || "Reset to 1:1") + '" title="' + esc(L.zoomReset || "1:1") + '">1:1</button>' +
      '<button type="button" data-zoom="in" aria-label="' + esc(L.zoomIn || "Zoom in") + '" title="' + esc(L.zoomIn || "Zoom in") + '">+</button>';
    sheet.insertBefore(ctrl, vp);

    zoom.vp = vp;
    zoom.layer = loopHost;
    zoom.sheet = sheet;
    zoom.ready = true;
  }

  function bindZoom() {
    if (!zoom.vp) return;
    var vp = zoom.vp;

    zoom.sheet.querySelector(".jfk-bp-zoom").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-zoom]");
      if (!btn) return;
      var act = btn.getAttribute("data-zoom");
      var cx = vp.clientWidth / 2;
      var cy = vp.clientHeight / 2;
      if (act === "in") zoomAround(zoom.s + ZOOM_STEP, cx, cy, true);
      else if (act === "out") zoomAround(zoom.s - ZOOM_STEP, cx, cy, true);
      else resetZoom(true);
    });

    /* 23/12/2026: mouse wheel is never intercepted - the page keeps scrolling normally over the map (zoom via + / - and pinch). */

    var pointers = {};
    var drag = null;
    var pinch = null;
    var jfkDragged = false;
    vp.addEventListener("click", function (e) {
      if (jfkDragged) { jfkDragged = false; e.preventDefault(); e.stopPropagation(); }
    }, true);

    function pts() { return Object.keys(pointers).map(function (k) { return pointers[k]; }); }

    vp.addEventListener("pointerdown", function (e) {
      jfkDragged = false;
      if (e.button != null && e.button !== 0) return;
      if (e.target.closest && e.target.closest(".jfk-bp-zoom")) return;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var list = pts();
      if (list.length >= 2) {
        drag = null;
        var a = list[0], b = list[1];
        pinch = {
          dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
          s: zoom.s,
          mx: (a.x + b.x) / 2,
          my: (a.y + b.y) / 2
        };
        vp.style.touchAction = "none";
        try { vp.setPointerCapture(e.pointerId); } catch (err) {}
        e.preventDefault();
        return;
      }
      if (zoom.s > 1.001) {
        /* 23/12/2026: no capture / preventDefault yet - a plain click on a terminal pin must still fire */
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: zoom.x, oy: zoom.y, moved: false };
      }
    });

    vp.addEventListener("pointermove", function (e) {
      if (!(e.pointerId in pointers) && !drag && !pinch) return;
      if (e.pointerId in pointers) pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (pinch) {
        var list = pts();
        if (list.length < 2) return;
        var a = list[0], b = list[1];
        var dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        var rect = vp.getBoundingClientRect();
        var mx = (a.x + b.x) / 2 - rect.left;
        var my = (a.y + b.y) / 2 - rect.top;
        zoomAround(pinch.s * (dist / pinch.dist), mx, my, false);
        e.preventDefault();
        return;
      }
      if (drag && zoom.s > 1.001) {
        if (!drag.moved) {
          if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
          drag.moved = true;
          jfkDragged = true;
          zoom.sheet.classList.add("is-panning");
          try { vp.setPointerCapture(drag.id); } catch (err) {}
        }
        zoom.anim += 1;
        zoom.x = drag.ox + (e.clientX - drag.x);
        zoom.y = drag.oy + (e.clientY - drag.y);
        applyZoom();
        e.preventDefault();
      }
    });

    function endPointer(e) {
      delete pointers[e.pointerId];
      if (pts().length < 2) pinch = null;
      if (drag && e.pointerId != null) {
        drag = null;
        zoom.sheet.classList.remove("is-panning");
      }
    }
    vp.addEventListener("pointerup", endPointer);
    vp.addEventListener("pointercancel", endPointer);
    vp.addEventListener("lostpointercapture", endPointer);

    vp.addEventListener("keydown", function (e) {
      var cx = vp.clientWidth / 2;
      var cy = vp.clientHeight / 2;
      var step = 48;
      if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomAround(zoom.s + ZOOM_STEP, cx, cy, true); }
      else if (e.key === "-" || e.key === "_") { e.preventDefault(); zoomAround(zoom.s - ZOOM_STEP, cx, cy, true); }
      else if (e.key === "0" || e.key === "1") { e.preventDefault(); resetZoom(true); }
      else if (e.key === "ArrowLeft" && zoom.s > 1.001) { e.preventDefault(); goTo(zoom.s, zoom.x + step, zoom.y, false); }
      else if (e.key === "ArrowRight" && zoom.s > 1.001) { e.preventDefault(); goTo(zoom.s, zoom.x - step, zoom.y, false); }
      else if (e.key === "ArrowUp" && zoom.s > 1.001) { e.preventDefault(); goTo(zoom.s, zoom.x, zoom.y + step, false); }
      else if (e.key === "ArrowDown" && zoom.s > 1.001) { e.preventDefault(); goTo(zoom.s, zoom.x, zoom.y - step, false); }
    });

    window.addEventListener("resize", function () { applyZoom(); });
    applyZoom();
  }

  function setTerminal(id, opt) {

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
    var routesOn = root.querySelectorAll(".jfk-route");
    for (var r = 0; r < routesOn.length; r++) {
      var rt = routesOn[r].getAttribute("data-term");
      routesOn[r].classList.add("is-route-on");
      routesOn[r].classList.toggle("is-route-focus", id !== "all" && rt === id);
      routesOn[r].classList.toggle("is-route-dim", id !== "all" && rt !== id);
    }
    var extras = root.querySelectorAll(".jfk-veil, .jfk-pinlab");
    for (var e = 0; e < extras.length; e++) {
      var et = extras[e].getAttribute("data-term");
      extras[e].classList.toggle("is-route-on", id !== "all" && et === id);
    }
    var card = root.querySelector("#jfk-bp-card");
    var pack = (L.cards && L.cards[id]) || T.en.cards[id] || T.en.cards.all;
    if (card && pack) {
      card.innerHTML = "<h3>" + esc(pack.title) + "</h3>" + pack.html;
    }
    root.setAttribute("data-active", id);
    if (zoom.ready) zoomToTerm(id, !(opt && opt.instant));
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
    if (loopHost) loopHost.innerHTML = loopDesk() + loopMob();
    renderSteps(root);
    mountViewport(root);
    bindZoom();
    var tabs = root.querySelectorAll(".jfk-bp-tab");
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener("click", onTabClick);
      tabs[i].addEventListener("keydown", onTabKey);
    }
    setTerminal("all", { instant: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
