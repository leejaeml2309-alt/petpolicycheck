/* pcc-compare 20261219p7 · P1 airline comparison in vertical columns, shared by the public Budget Generator
   (3 columns max, Aviasales) and Pet Desk Pro (6 columns default + "Voir plus d'options", SerpApi Google Flights).
   All amounts in USD (dated FX rates from assets/data/pcc-fx-rates.json). Hotel & taxi removed.
   Exact 6 rows per column:
     (1) Round-trip flight ticket (1 adult, chosen class)
     (2) Round-trip pet fee (1 dog or 1 cat)
     (3) Cabin conditions (only what is allowed + RED highlighter critical clauses)
     (4) Estimated vet fees (excluded from official subtotal)
     (5) Official administrative fees
     (6) Single boxed TOTAL at bottom of column
   Plus: systematic RED warning banner ("Limited pet spots: book your pet right after purchasing your ticket"),
   curated major international airports filter (full US list kept), and typo-tolerant airport combo search. */
(function (w) {
  'use strict';

  var MAJOR_INTL = {
    /* 19/12/2026 (Marc via Manager): US trimmed to the 20 busiest international hubs (all present in pcc-airports.json) */
    US: ['JFK', 'EWR', 'LAX', 'SFO', 'ORD', 'ATL', 'MIA', 'DFW', 'IAD', 'BOS', 'SEA', 'IAH', 'PHL', 'DEN', 'DTW', 'MSP', 'LAS', 'MCO', 'CLT', 'HNL'],
    CA: ['YYZ', 'YVR', 'YUL', 'YYC', 'YOW', 'YHZ'],
    FR: ['CDG', 'ORY', 'NCE', 'LYS', 'MRS', 'TLS'],
    DE: ['FRA', 'MUC', 'BER', 'DUS', 'HAM', 'STR'],
    GB: ['LHR', 'LGW', 'MAN', 'EDI', 'STN', 'BHX'],
    ES: ['MAD', 'BCN', 'AGP', 'PMI', 'ALC', 'VLC'],
    IT: ['FCO', 'MXP', 'VCE', 'NAP', 'BLQ', 'LIN'],
    JP: ['HND', 'NRT', 'KIX', 'FUK', 'CTS', 'NGO'],
    KR: ['ICN', 'GMP', 'PUS'],
    MX: ['MEX', 'CUN', 'GDL', 'MTY', 'SJD', 'PVR'],
    AU: ['SYD', 'MEL', 'BNE', 'PER', 'ADL'],
    PH: ['MNL', 'CEB', 'CRK'],
    TH: ['BKK', 'HKT', 'CNX', 'DMK'],
    IN: ['DEL', 'BOM', 'BLR', 'MAA', 'HYD', 'CCU', 'COK'],
    AE: ['DXB', 'AUH']
  };

  var L = {
    en: {
      /* p15 (Marc, 19/12/2026): 0 verified airline covers the route */ p15_add_t: 'Airline pet policies for this route are being added', p15_add_x: 'Our verified airline database does not yet cover the airlines operating this route. The official destination formalities and fees below remain valid for this trip.',
      /* p14 (Marc, 19/12/2026): public planner, 0 cached Aviasales fares -> comparison table kept */ nf_banner: 'No cached Aviasales fare for this route. Add the ticket price you choose on Aviasales to the pet fee and the official / vet fees shown in the table.', nf_ticket: 'Ticket', nf_note: '+ ticket price chosen on Aviasales', nf_cta: 'Check on Aviasales', nf_tk: 'Price shown live on Aviasales', m_both: 'Cabin + Hold', m_cabin: 'Cabin only', m_hold: 'Hold only', m_service: 'Assistance dog · Cabin ($0)', sd_badge: 'Assistance dog', sd_check: 'Assistance dog: to be confirmed',
      /* 19/12/2026 p6 (Marc via Manager, ask-defcil): cargo safety net + no-price safety net */
      cargo_t: "Cargo freight required for this trip", cargo_country: "Entry rule of {country}: pets cannot arrive in the cabin or as accompanied checked baggage; they must travel as manifested cargo.", cargo_profile: "No airline accepts this pet in the cabin or in the hold on this route (for example weight above the airline limits, or a breed refused in the hold).", cargo_ipata: "Solution: manifested cargo freight booked through an IPATA-accredited pet shipper, on quote.", cargo_add: "+ cargo freight quote to add", fees_h: "Official administrative fees + estimated vet fees", fees_sub: "official administrative fees + vet estimate, excl. transport", np_t: "No cached round-trip fare right now", np_t_pub: "Compatible flights exist on this route", np_pub: "Compatible airlines on this route: {names}. Live round-trip fares for these airlines are available directly on Aviasales.", np_pro: "Compatible airlines on this route: {names}. No live round-trip fare is available for them right now.", cta_av_live: "Check live fares on Aviasales", cta_gf_live: "Check live fares on Google Flights",
      zero_title: '0 results for this route', zero_near: 'Other departure airports in the same country with compatible airlines for this arrival:', zero_fallback: 'Try a major international airport close to your location.',
      scope: '1 person + 1 dog or cat · round-trip', fx_note: 'Non-USD fees converted to USD at the rate of {d} (indicative).',
      minimum: 'from', from_v: 'from {v}', conv: 'Converted from {o}', sources: 'Official sources',
      clinic: 'Vet visit and health certificate', favn_clinic: 'FAVN titer via clinic (blood draw, lab, shipping)',
      edit: 'Edit choices', over_s: 'Over weight limit',
      exp_fee: 'Export certificate fee ({auth})', perm_q: 'Import permit, quarantine, customs',
      perm_see: 'see country guide', perm_nv: 'amount not verified', src: 'official source',
      micro: 'Microchip', rabies: 'Rabies vaccine',
      g_direct: 'Confirmed direct flight', g_unconf: 'Route not confirmed', g_check: 'Pet acceptance to check',
      h: 'Airline comparison', col: 'Column {n}: change airline',
      r_head: 'Airline',
      /* 19/12/2026 p7 (Marc via Manager, ask-z4ezjd): horizontal rows table headers */ h_mode: 'Cabin / hold', h_ticket: 'Round-trip ticket', h_fees: 'Airline pet fee + formalities + vet', h_off: 'Airline pet fee (round trip)', h_form: 'Official formalities', h_vet: 'Vet est.', h_link: 'Link', cta_av_s: 'Aviasales', cta_gf_s: 'Google Flights',
      r_ticket: 'Round-trip flight ticket (1 adult)',
      r_fee_dog: "Pet fee · 1 dog",
      r_fee_cat: "Pet fee · 1 cat",
      r_cabin: 'Cabin conditions',
      r_vet: 'Estimated vet fees',
      r_admin: 'Official administrative fees',
      total: 'TOTAL',
      tot_sub: 'Official: {off} · Est.: {est}',
      tot_all: 'Round trip: return ticket + airline pet fee (both ways) + formalities + vet est.',
      tot_notk: 'excl. flight ticket (check live fare)',
      direct: 'Confirmed direct', unconf: 'Unconfirmed route: direct or connection, check',
      cabin_ok: 'Cabin allowed', hold_ok: 'Hold allowed', cargo: 'Cargo / partner only',
      acc_check: 'To verify', refused: 'Not accepted',
      np: 'Not published by airline', weight: 'Max:', weight_nv: 'Weight limit not verified',
      taxes: 'air taxes incl.', seen_b: 'recently seen, to confirm', live_b: 'real-time price, to confirm',
      exact_b: 'exact dates', approx_b: 'closest cached dates',
      flight: 'Flight {d}', seen: 'Checked {d}',
      cta_av: 'Check exact dates on Aviasales', cta_gf: 'View on Google Flights',
      newtab: 'opens in new tab',
      tk_none: 'No price found for this airline on these dates',
      tk_live: 'See live price',
      est_exact: 'estimate of {d}, exact dates',
      est_approx: 'estimate of {d}, nearby dates',
      nearby_ap: 'nearby airport',
      lv_from: "From {p}", lv_checked: "checked at {t}", lv_nonstop: "Direct flight", lv_stop1: "1 stop", lv_stops: "{n} stops", lv_via: "via {v}", lv_out: "Outbound", lv_in: "Return",
      tk_noclass: 'No price available in {cls} on Aviasales (Economy only)',
      tk_unconf: 'Real-time Pro pricing pending API key activation',
      tk_loading: 'Loading round-trip fares…',
      tk_busy: 'Fares temporarily unavailable, try again shortly',
      rt: '× 2 (round trip)', nv: 'Not verified', est: 'Estimate', off: 'Official',
      est_na: 'No sourced estimate yet: ask your vet', none: 'None in official data',
      free: 'Free', unv: '+ unverified fees',
      crit_book: 'Limited pet spots: book your pet directly with the airline right after purchasing your ticket.',
      crit_no_hold: 'No hold / cargo',
      crit_hold_only: 'Hold only (no cabin)',
      details: 'Full airline policy →',
      more_btn: 'See more options (+{n})', less_btn: 'Show top 6 only',
      cls_economy: 'Economy', cls_business: 'Business', cls_first: 'First',
      ap_ph: 'Type city or IATA code (e.g. JFK, Paris)…',
      ap_none: 'No matching airport',
      note: 'Round-trip budget for 1 adult + 1 pet. Vet fees are estimates and never enter the official subtotal. Confirm live prices and pet space before booking.'
    },
    fr: {
      /* p15 (Marc, 19/12/2026): 0 verified airline covers the route */ p15_add_t: 'Les conditions animalières des compagnies pour ce trajet sont en cours d’ajout', p15_add_x: 'Notre base vérifiée des compagnies ne couvre pas encore les compagnies qui exploitent ce trajet. Les formalités officielles de destination et les frais ci-dessous restent valables pour ce voyage.',
      /* p14 (Marc, 19/12/2026): public planner, 0 cached Aviasales fares -> comparison table kept */ nf_banner: 'Aucun tarif Aviasales en cache pour ce trajet. Ajoutez le prix du billet choisi sur Aviasales aux frais animal et aux frais officiels / vétérinaires indiqués dans le tableau.', nf_ticket: 'Billet', nf_note: '+ prix du billet choisi sur Aviasales', nf_cta: 'Tarif sur Aviasales', nf_tk: 'Tarif affiché en direct sur Aviasales', m_both: 'Cabine + soute', m_cabin: 'Cabine uniquement', m_hold: 'Soute uniquement', m_service: 'Chien d’assistance · Cabine (0 $)', sd_badge: 'Chien d’assistance', sd_check: 'Chien d’assistance : à vérifier',
      /* 19/12/2026 p6 (Marc via Manager, ask-defcil): cargo safety net + no-price safety net */
      cargo_t: "Fret cargo obligatoire pour ce voyage", cargo_country: "Règle d’entrée de {country} : l’animal ne peut pas arriver en cabine ni en soute accompagnée ; il doit voyager en fret cargo manifesté.", cargo_profile: "Aucune compagnie n’accepte cet animal en cabine ni en soute sur ce trajet (par exemple poids supérieur aux limites des compagnies, ou race refusée en soute).", cargo_ipata: "Solution : fret cargo manifesté via un transitaire animalier agréé IPATA, sur devis.", cargo_add: "+ devis fret cargo à ajouter", fees_h: "Frais administratifs officiels + frais vétérinaires estimés", fees_sub: "frais administratifs officiels + estimation vétérinaire, hors transport", np_t: "Aucun tarif aller-retour en cache pour le moment", np_t_pub: "Des vols compatibles existent sur ce trajet", np_pub: "Compagnies compatibles sur ce trajet : {names}. Les tarifs aller-retour en direct de ces compagnies s’affichent directement sur Aviasales.", np_pro: "Compagnies compatibles sur ce trajet : {names}. Aucun tarif aller-retour en direct n’est disponible pour elles pour le moment.", cta_av_live: "Voir les tarifs en direct sur Aviasales", cta_gf_live: "Voir les tarifs en direct sur Google Flights",
      zero_title: '0 résultat pour ce trajet', zero_near: 'Autres aéroports de départ du même pays avec des compagnies compatibles pour cette arrivée :', zero_fallback: 'Essayez un grand aéroport international proche de votre localisation.',
      scope: '1 personne + 1 chien ou chat · aller-retour', fx_note: 'Frais hors USD convertis en $ au taux du {d} (indicatif).',
      minimum: 'dès', from_v: 'dès {v}', conv: 'Converti depuis {o}', sources: 'Sources officielles',
      clinic: 'Consultation et certificat sanitaire', favn_clinic: 'Titrage FAVN en clinique (prise de sang, labo, envoi)',
      edit: 'Modifier mes choix', over_s: 'Poids dépassé',
      exp_fee: 'Visa certificat export ({auth})', perm_q: 'Permis d’import, quarantaine, douane',
      perm_see: 'voir fiche pays', perm_nv: 'montant non vérifié', src: 'source officielle',
      micro: 'Puce électronique', rabies: 'Vaccin rage',
      g_direct: 'Vol direct confirmé', g_unconf: 'Liaison non confirmée', g_check: 'Acceptation à vérifier',
      h: 'Comparatif des compagnies', col: 'Colonne {n} : changer de compagnie',
      /* 19/12/2026 p7 (Marc via Manager, ask-z4ezjd): horizontal rows table headers */ h_mode: 'Mode cabine / soute', h_ticket: 'Billet A/R', h_fees: 'Frais compagnie (animal) + formalités + véto', h_off: 'Frais compagnie (animal), aller-retour', h_form: 'Formalités officielles', h_vet: 'Véto estim.', h_link: 'Lien', cta_av_s: 'Aviasales', cta_gf_s: 'Google Flights',
      r_head: 'Compagnie',
      r_ticket: 'Billet d’avion aller-retour (1 adulte)',
      r_fee_dog: "Supplément animal · 1 chien",
      r_fee_cat: "Supplément animal · 1 chat",
      r_cabin: 'Conditions en cabine',
      r_vet: 'Frais vétérinaires',
      r_admin: 'Frais administratifs officiels',
      total: 'TOTAL',
      tot_sub: 'Officiel : {off} · Estim. : {est}',
      tot_all: 'Aller-retour : billet A/R + frais animal (2 trajets) + formalités + véto estim.',
      tot_notk: 'hors billet d’avion (vérifier le tarif)',
      direct: 'Vol direct confirmé', unconf: 'Liaison non confirmée : direct ou escale, à vérifier',
      cabin_ok: 'Cabine autorisée', hold_ok: 'Soute autorisée', cargo: 'Fret / partenaire uniquement',
      acc_check: 'À vérifier', refused: 'Refusé',
      np: 'Non publié par la compagnie', weight: 'Max :', weight_nv: 'Limite de poids non vérifiée',
      taxes: 'taxes aériennes incluses', seen_b: 'constaté récemment, à confirmer', live_b: 'prix temps réel, à confirmer',
      exact_b: 'dates exactes', approx_b: 'dates proches en cache',
      flight: 'Vol {d}', seen: 'Relevé {d}',
      cta_av: 'Voir sur Aviasales (dates exactes)', cta_gf: 'Voir sur Google Flights',
      newtab: 'nouvel onglet',
      tk_none: 'Aucun prix constaté pour cette compagnie sur ces dates',
      tk_live: 'Voir le prix en direct',
      est_exact: 'estimation du {d}, dates exactes',
      est_approx: 'estimation du {d}, dates proches',
      nearby_ap: 'aéroport voisin',
      lv_from: "À partir de {p}", lv_checked: "relevé à {t}", lv_nonstop: "Vol direct", lv_stop1: "1 escale", lv_stops: "{n} escales", lv_via: "via {v}", lv_out: "Aller", lv_in: "Retour",
      tk_noclass: 'Pas de prix constaté en classe {cls} sur Aviasales (Économie uniquement)',
      tk_unconf: 'Tarifs temps réel Pro en attente d’activation de la clé API',
      tk_loading: 'Recherche des billets aller-retour…',
      tk_busy: 'Tarifs momentanément indisponibles, réessayez',
      rt: '× 2 (aller-retour)', nv: 'Non vérifié', est: 'Estimation', off: 'Officiel',
      est_na: 'Pas d’estimation sourcée : demandez un devis vétérinaire', none: 'Aucun dans nos données officielles',
      free: 'Gratuit', unv: '+ frais non vérifiés',
      crit_book: 'Places animal limitées : réserver l’animal auprès de la compagnie juste après l’achat du billet.',
      crit_no_hold: 'Pas de soute',
      crit_hold_only: 'Uniquement en soute',
      details: 'Fiche compagnie →',
      more_btn: 'Voir plus d’options (+{n})', less_btn: 'Afficher les 6 premières',
      cls_economy: 'Économie', cls_business: 'Business', cls_first: 'Première',
      ap_ph: 'Tapez une ville ou un code IATA (ex. JFK, Paris)…',
      ap_none: 'Aucun aéroport trouvé',
      note: 'Budget aller-retour pour 1 adulte + 1 animal. Les estimations vétérinaires n’entrent jamais dans le sous-total officiel. Confirmez les tarifs et la place animal avant d’acheter.'
    },
    es: {
      /* p15 (Marc, 19/12/2026): 0 verified airline covers the route */ p15_add_t: 'Las condiciones para mascotas de las aerolíneas de esta ruta se están añadiendo', p15_add_x: 'Nuestra base verificada de aerolíneas aún no cubre las aerolíneas que operan esta ruta. Los trámites oficiales de destino y las tasas indicadas abajo siguen siendo válidos para este viaje.',
      /* p14 (Marc, 19/12/2026): public planner, 0 cached Aviasales fares -> comparison table kept */ nf_banner: 'No hay tarifa de Aviasales en caché para esta ruta. Sume el precio del billete que elija en Aviasales a la tarifa de la mascota y a las tasas oficiales / veterinarias indicadas en la tabla.', nf_ticket: 'Billete', nf_note: '+ precio del billete elegido en Aviasales', nf_cta: 'Tarifa en Aviasales', nf_tk: 'Precio en directo en Aviasales', m_both: 'Cabina + bodega', m_cabin: 'Solo cabina', m_hold: 'Solo bodega', m_service: 'Perro de asistencia · Cabina ($0)', sd_badge: 'Perro de asistencia', sd_check: 'Perro de asistencia: por confirmar',
      /* 19/12/2026 p6 (Marc via Manager, ask-defcil): cargo safety net + no-price safety net */
      cargo_t: "Carga aérea obligatoria para este viaje", cargo_country: "Norma de entrada de {country}: la mascota no puede llegar en cabina ni como equipaje facturado acompañado; debe viajar como carga aérea manifestada.", cargo_profile: "Ninguna aerolínea acepta a esta mascota en cabina ni en bodega en esta ruta (por ejemplo, peso superior a los límites de las aerolíneas o raza rechazada en bodega).", cargo_ipata: "Solución: carga aérea manifestada a través de un transportista de mascotas acreditado por IPATA, con presupuesto.", cargo_add: "+ presupuesto de carga aérea a añadir", fees_h: "Tasas administrativas oficiales + gastos veterinarios estimados", fees_sub: "tasas administrativas oficiales + estimación veterinaria, sin transporte", np_t: "Ninguna tarifa de ida y vuelta en caché por ahora", np_t_pub: "Hay vuelos compatibles en esta ruta", np_pub: "Aerolíneas compatibles en esta ruta: {names}. Las tarifas de ida y vuelta en directo de estas aerolíneas se muestran directamente en Aviasales.", np_pro: "Aerolíneas compatibles en esta ruta: {names}. Por ahora no hay ninguna tarifa de ida y vuelta en directo para ellas.", cta_av_live: "Ver tarifas en directo en Aviasales", cta_gf_live: "Ver tarifas en directo en Google Flights",
      zero_title: '0 resultados para esta ruta', zero_near: 'Otros aeropuertos de salida del mismo país con aerolíneas compatibles para esta llegada:', zero_fallback: 'Pruebe con un gran aeropuerto internacional cercano a su ubicación.',
      scope: '1 persona + 1 perro o gato · ida y vuelta', fx_note: 'Tarifas en otra divisa convertidas a USD al cambio del {d} (indicativo).',
      minimum: 'desde', from_v: 'desde {v}', conv: 'Convertido de {o}', sources: 'Fuentes oficiales',
      clinic: 'Consulta y certificado sanitario', favn_clinic: 'Test FAVN en clínica (extracción, lab, envío)',
      edit: 'Cambiar opciones', over_s: 'Supera el peso máx.',
      exp_fee: 'Tasa certificado exportación ({auth})', perm_q: 'Permiso de importación, cuarentena, aduana',
      perm_see: 'ver guía del país', perm_nv: 'importe no verificado', src: 'fuente oficial',
      micro: 'Microchip', rabies: 'Vacuna rabia',
      g_direct: 'Vuelo directo confirmado', g_unconf: 'Ruta no confirmada', g_check: 'Aceptación por verificar',
      /* 19/12/2026 p7 (Marc via Manager, ask-z4ezjd): horizontal rows table headers */ h_mode: 'Cabina / bodega', h_ticket: 'Billete ida y vuelta', h_fees: 'Tarifa de la aerolínea (mascota) + trámites + vet.', h_off: 'Tarifa de la aerolínea (mascota), ida y vuelta', h_form: 'Trámites oficiales', h_vet: 'Vet. estim.', h_link: 'Enlace', cta_av_s: 'Aviasales', cta_gf_s: 'Google Flights',
      h: 'Comparativa de aerolíneas', col: 'Columna {n}: cambiar aerolínea',
      r_head: 'Aerolínea',
      r_ticket: 'Billete de avión ida y vuelta (1 adulto)',
      r_fee_dog: "Suplemento mascota · 1 perro",
      r_fee_cat: "Suplemento mascota · 1 gato",
      r_cabin: 'Condiciones en cabina',
      r_vet: 'Gastos veterinarios',
      r_admin: 'Tasas administrativas oficiales',
      total: 'TOTAL',
      tot_sub: 'Oficial: {off} · Estim.: {est}',
      tot_all: 'Ida y vuelta: billete + tarifa mascota (2 trayectos) + trámites + vet. estim.',
      tot_notk: 'sin billete de avión (ver precio actual)',
      direct: 'Directo confirmado', unconf: 'Ruta no confirmada: directo o escala, verificar',
      cabin_ok: 'Cabina permitida', hold_ok: 'Bodega permitida', cargo: 'Solo carga / socio',
      acc_check: 'Por verificar', refused: 'No aceptado',
      np: 'No publicado por la aerolínea', weight: 'Máx.:', weight_nv: 'Límite de peso no verificado',
      taxes: 'tasas aéreas incl.', seen_b: 'visto recientemente, a confirmar', live_b: 'precio en tiempo real, a confirmar',
      exact_b: 'fechas exactas', approx_b: 'fechas cercanas en caché',
      flight: 'Vuelo {d}', seen: 'Visto {d}',
      cta_av: 'Ver en Aviasales (fechas exactas)', cta_gf: 'Ver en Google Flights',
      newtab: 'nueva pestaña',
      tk_none: 'Sin precio reciente para esta aerolínea en estas fechas',
      tk_live: 'Ver el precio en directo',
      est_exact: 'estimación del {d}, fechas exactas',
      est_approx: 'estimación del {d}, fechas cercanas',
      nearby_ap: 'aeropuerto cercano',
      lv_from: "Desde {p}", lv_checked: "consultado a las {t}", lv_nonstop: "Vuelo directo", lv_stop1: "1 escala", lv_stops: "{n} escalas", lv_via: "vía {v}", lv_out: "Ida", lv_in: "Vuelta",
      tk_noclass: 'Sin precio en clase {cls} en Aviasales (solo Turista)',
      tk_unconf: 'Precios Pro en tiempo real pendientes de activar la clave API',
      tk_loading: 'Buscando billetes ida y vuelta…',
      tk_busy: 'Precios no disponibles temporalmente, reintente',
      rt: '× 2 (ida y vuelta)', nv: 'No verificado', est: 'Estimación', off: 'Oficial',
      est_na: 'Sin estimación verificada: pida presupuesto al veterinario', none: 'Ninguno en datos oficiales',
      free: 'Gratis', unv: '+ importes no verificados',
      crit_book: 'Plazas limitadas para mascotas: reserve a su mascota con la aerolínea justo después de comprar el billete.',
      crit_no_hold: 'Sin bodega',
      crit_hold_only: 'Solo en bodega',
      details: 'Ficha aerolínea →',
      more_btn: 'Ver más opciones (+{n})', less_btn: 'Mostrar solo 6',
      cls_economy: 'Turista', cls_business: 'Business', cls_first: 'Primera',
      ap_ph: 'Escriba ciudad o código IATA (ej. JFK, Madrid)…',
      ap_none: 'Ningún aeropuerto encontrado',
      note: 'Presupuesto ida y vuelta para 1 adulto + 1 mascota. Las estimaciones veterinarias nunca entran en el subtotal oficial.'
    },
    de: {
      /* p15 (Marc, 19/12/2026): 0 verified airline covers the route */ p15_add_t: 'Die Haustierbedingungen der Airlines für diese Strecke werden gerade ergänzt', p15_add_x: 'Unsere geprüfte Airline-Datenbank deckt die Airlines auf dieser Strecke noch nicht ab. Die offiziellen Einreiseformalitäten des Ziellandes und die unten genannten Kosten gelten weiterhin für diese Reise.',
      /* p14 (Marc, 19/12/2026): public planner, 0 cached Aviasales fares -> comparison table kept */ nf_banner: 'Kein Aviasales-Preis im Cache für diese Strecke. Addieren Sie den auf Aviasales gewählten Ticketpreis zu der Tiergebühr und den Behörden- / Tierarztkosten in der Tabelle.', nf_ticket: 'Ticket', nf_note: '+ auf Aviasales gewählter Ticketpreis', nf_cta: 'Preis auf Aviasales', nf_tk: 'Live-Preis auf Aviasales', m_both: 'Kabine + Frachtraum', m_cabin: 'Nur Kabine', m_hold: 'Nur Frachtraum', m_service: 'Assistenzhund · Kabine (0 $)', sd_badge: 'Assistenzhund', sd_check: 'Assistenzhund: zu prüfen',
      /* 19/12/2026 p6 (Marc via Manager, ask-defcil): cargo safety net + no-price safety net */
      cargo_t: "Luftfracht für diese Reise erforderlich", cargo_country: "Einreisebestimmungen von {country}: Das Tier kann weder in der Kabine noch als begleitetes aufgegebenes Gepäck einreisen; es muss als manifestierte Luftfracht reisen.", cargo_profile: "Keine Fluggesellschaft akzeptiert dieses Tier auf dieser Strecke in der Kabine oder im Frachtraum (z. B. Gewicht über den Grenzen der Fluggesellschaften oder im Frachtraum abgelehnte Rasse).", cargo_ipata: "Lösung: manifestierte Luftfracht über einen IPATA-zertifizierten Tierspediteur, auf Angebot.", cargo_add: "+ Luftfracht-Angebot hinzuzurechnen", fees_h: "Offizielle Verwaltungsgebühren + geschätzte Tierarztkosten", fees_sub: "offizielle Verwaltungsgebühren + geschätzte Tierarztkosten, ohne Transport", np_t: "Derzeit kein gespeicherter Hin- und Rückflugpreis", np_t_pub: "Für diese Strecke gibt es kompatible Flüge", np_pub: "Kompatible Fluggesellschaften auf dieser Strecke: {names}. Die Live-Preise für Hin- und Rückflug dieser Fluggesellschaften werden direkt bei Aviasales angezeigt.", np_pro: "Kompatible Fluggesellschaften auf dieser Strecke: {names}. Derzeit ist für sie kein Live-Preis für Hin- und Rückflug verfügbar.", cta_av_live: "Live-Preise auf Aviasales ansehen", cta_gf_live: "Live-Preise auf Google Flights ansehen",
      zero_title: '0 Ergebnisse für diese Strecke', zero_near: 'Andere Abflughäfen im selben Land mit passenden Airlines für diese Ankunft:', zero_fallback: 'Versuchen Sie einen großen internationalen Flughafen in der Nähe Ihres Standorts.',
      scope: '1 Person + 1 Hund oder Katze · Hin- und Rückflug', fx_note: 'Gebühren in Fremdwährung zum Kurs vom {d} in USD umgerechnet (Richtwert).',
      minimum: 'ab', from_v: 'ab {v}', conv: 'Umgerechnet aus {o}', sources: 'Offizielle Quellen',
      clinic: 'Tierarztbesuch und Gesundheitszeugnis', favn_clinic: 'FAVN-Titer über Praxis (Blutabnahme, Labor, Versand)',
      edit: 'Auswahl ändern', over_s: 'Über Gewichtslimit',
      exp_fee: 'Ausfuhrzertifikat ({auth})', perm_q: 'Einfuhrgenehmigung, Quarantäne, Zoll',
      perm_see: 'Länderseite ansehen', perm_nv: 'Betrag nicht geprüft', src: 'offizielle Quelle',
      micro: 'Mikrochip', rabies: 'Tollwutimpfung',
      /* 19/12/2026 p7 (Marc via Manager, ask-z4ezjd): horizontal rows table headers */ h_mode: 'Kabine / Frachtraum', h_ticket: 'Hin- und Rückflug', h_fees: 'Airline-Gebühr (Tier) + Formalitäten + Tierarzt', h_off: 'Airline-Gebühr (Tier), Hin- und Rückflug', h_form: 'Behördliche Formalitäten', h_vet: 'Tierarzt gesch.', h_link: 'Link', cta_av_s: 'Aviasales', cta_gf_s: 'Google Flights',
      g_direct: 'Bestätigter Direktflug', g_unconf: 'Verbindung nicht bestätigt', g_check: 'Mitnahme prüfen',
      h: 'Airline-Vergleich', col: 'Spalte {n}: Airline wechseln',
      r_head: 'Airline',
      r_ticket: 'Hin- und Rückflugticket (1 Erwachsener)',
      r_fee_dog: "Tierzuschlag · 1 Hund",
      r_fee_cat: "Tierzuschlag · 1 Katze",
      r_cabin: 'Kabinenbedingungen',
      r_vet: 'Tierarztkosten',
      r_admin: 'Offizielle Behördengebühren',
      total: 'GESAMT',
      tot_sub: 'Offiziell: {off} · Schätz.: {est}',
      tot_all: 'Hin- und Rückflug: Ticket + Tiergebühr (2 Strecken) + Formalitäten + Tierarzt',
      tot_notk: 'ohne Flugticket (Live-Preis prüfen)',
      direct: 'Direktflug bestätigt', unconf: 'Route unbestätigt: Direktflug oder Umstieg prüfen',
      cabin_ok: 'Kabine erlaubt', hold_ok: 'Frachtraum erlaubt', cargo: 'Nur Cargo / Partner',
      acc_check: 'Prüfen', refused: 'Abgelehnt',
      np: 'Von der Airline nicht veröffentlicht', weight: 'Max.:', weight_nv: 'Gewichtslimit nicht geprüft',
      taxes: 'inkl. Flugsteuern', seen_b: 'kürzlich gesehen, prüfen', live_b: 'Echtzeitpreis, prüfen',
      exact_b: 'exakte Daten', approx_b: 'nächstliegende Cache-Daten',
      flight: 'Flug {d}', seen: 'Stand {d}',
      cta_av: 'Auf Aviasales prüfen (exakte Daten)', cta_gf: 'Auf Google Flights ansehen',
      newtab: 'neuer Tab',
      tk_none: 'Kein Preis für diese Airline an diesen Daten gefunden',
      tk_live: 'Live-Preis ansehen',
      est_exact: 'Schätzung vom {d}, genaue Daten',
      est_approx: 'Schätzung vom {d}, nahe Daten',
      nearby_ap: 'naher Flughafen',
      lv_from: "Ab {p}", lv_checked: "abgefragt um {t}", lv_nonstop: "Direktflug", lv_stop1: "1 Zwischenstopp", lv_stops: "{n} Zwischenstopps", lv_via: "über {v}", lv_out: "Hinflug", lv_in: "Rückflug",
      tk_noclass: 'Kein Preis in Klasse {cls} auf Aviasales (nur Economy)',
      tk_unconf: 'Pro-Echtzeitpreise warten auf API-Schlüssel-Aktivierung',
      tk_loading: 'Hin- und Rückflugpreise werden geladen…',
      tk_busy: 'Preise vorübergehend nicht verfügbar',
      rt: '× 2 (Hin- & Rückflug)', nv: 'Nicht geprüft', est: 'Schätzung', off: 'Offiziell',
      est_na: 'Keine belegte Schätzung: Tierarzt fragen', none: 'Keine in offiziellen Daten',
      free: 'Kostenlos', unv: '+ ungeprüfte Beträge',
      crit_book: 'Begrenzte Tierplätze: Melden Sie Ihr Tier direkt nach dem Ticketkauf bei der Fluggesellschaft an.',
      crit_no_hold: 'Kein Frachtraum',
      crit_hold_only: 'Nur im Frachtraum',
      details: 'Airline-Regeln →',
      more_btn: 'Weitere Optionen (+{n})', less_btn: 'Nur Top 6 anzeigen',
      cls_economy: 'Economy', cls_business: 'Business', cls_first: 'First',
      ap_ph: 'Stadt oder IATA-Code eingeben (z. B. FRA, JFK)…',
      ap_none: 'Kein Flughafen gefunden',
      note: 'Hin- und Rückreisebudget für 1 Erwachsenen + 1 Tier. Tierarzt-Schätzungen fließen nie in die offizielle Zwischensumme ein.'
    },
    it: {
      /* p15 (Marc, 19/12/2026): 0 verified airline covers the route */ p15_add_t: 'Le condizioni per gli animali delle compagnie su questa tratta sono in fase di inserimento', p15_add_x: 'Il nostro database verificato delle compagnie non copre ancora le compagnie che operano questa tratta. Le formalità ufficiali di destinazione e i costi indicati sotto restano validi per questo viaggio.',
      /* p14 (Marc, 19/12/2026): public planner, 0 cached Aviasales fares -> comparison table kept */ nf_banner: 'Nessuna tariffa Aviasales in cache per questa tratta. Aggiunga il prezzo del biglietto scelto su Aviasales alla tariffa animale e ai diritti ufficiali / veterinari indicati nella tabella.', nf_ticket: 'Biglietto', nf_note: '+ prezzo del biglietto scelto su Aviasales', nf_cta: 'Tariffa su Aviasales', nf_tk: 'Prezzo in tempo reale su Aviasales', m_both: 'Cabina + stiva', m_cabin: 'Solo cabina', m_hold: 'Solo stiva', m_service: 'Cane da assistenza · Cabina (0 $)', sd_badge: 'Cane da assistenza', sd_check: 'Cane da assistenza: da verificare',
      /* 19/12/2026 p6 (Marc via Manager, ask-defcil): cargo safety net + no-price safety net */
      cargo_t: "Trasporto cargo obbligatorio per questo viaggio", cargo_country: "Regola d’ingresso di {country}: l’animale non può arrivare in cabina né come bagaglio registrato accompagnato; deve viaggiare come cargo manifestato.", cargo_profile: "Nessuna compagnia accetta questo animale in cabina o in stiva su questa tratta (ad esempio peso superiore ai limiti delle compagnie o razza rifiutata in stiva).", cargo_ipata: "Soluzione: cargo manifestato tramite uno spedizioniere di animali accreditato IPATA, su preventivo.", cargo_add: "+ preventivo trasporto cargo da aggiungere", fees_h: "Spese amministrative ufficiali + spese veterinarie stimate", fees_sub: "spese amministrative ufficiali + stima veterinaria, trasporto escluso", np_t: "Nessuna tariffa andata e ritorno in cache al momento", np_t_pub: "Esistono voli compatibili su questa tratta", np_pub: "Compagnie compatibili su questa tratta: {names}. Le tariffe andata e ritorno in tempo reale di queste compagnie sono disponibili direttamente su Aviasales.", np_pro: "Compagnie compatibili su questa tratta: {names}. Al momento non è disponibile alcuna tariffa andata e ritorno in tempo reale per loro.", cta_av_live: "Vedi le tariffe in tempo reale su Aviasales", cta_gf_live: "Vedi le tariffe in tempo reale su Google Flights",
      zero_title: '0 risultati per questa tratta', zero_near: 'Altri aeroporti di partenza dello stesso paese con compagnie compatibili per questo arrivo:', zero_fallback: 'Prova un grande aeroporto internazionale vicino alla tua posizione.',
      scope: '1 persona + 1 cane o gatto · andata e ritorno', fx_note: 'Tariffe non USD convertite in USD al cambio del {d} (indicativo).',
      minimum: 'da', from_v: 'da {v}', conv: 'Convertito da {o}', sources: 'Fonti ufficiali',
      clinic: 'Visita veterinaria e certificato sanitario', favn_clinic: 'Titolazione FAVN in clinica (prelievo, lab, spedizione)',
      edit: 'Modifica scelte', over_s: 'Oltre il limite di peso',
      exp_fee: 'Visto certificato export ({auth})', perm_q: 'Permesso importazione, quarantena, dogana',
      perm_see: 'vedi scheda paese', perm_nv: 'importo non verificato', src: 'fonte ufficiale',
      /* 19/12/2026 p7 (Marc via Manager, ask-z4ezjd): horizontal rows table headers */ h_mode: 'Cabina / stiva', h_ticket: 'Biglietto A/R', h_fees: 'Tariffa compagnia (animale) + formalità + vet.', h_off: 'Tariffa compagnia (animale), andata e ritorno', h_form: 'Formalità ufficiali', h_vet: 'Vet. stim.', h_link: 'Link', cta_av_s: 'Aviasales', cta_gf_s: 'Google Flights',
      micro: 'Microchip', rabies: 'Vaccino rabbia',
      g_direct: 'Volo diretto confermato', g_unconf: 'Rotta non confermata', g_check: 'Accettazione da verificare',
      h: 'Confronto compagnie', col: 'Colonna {n}: cambia compagnia',
      r_head: 'Compagnia',
      r_ticket: 'Biglietto aereo A/R (1 adulto)',
      r_fee_dog: "Supplemento animale · 1 cane",
      r_fee_cat: "Supplemento animale · 1 gatto",
      r_cabin: 'Condizioni in cabina',
      r_vet: 'Spese veterinarie',
      r_admin: 'Diritti amministrativi ufficiali',
      total: 'TOTALE',
      tot_sub: 'Ufficiale: {off} · Stima: {est}',
      tot_all: 'Andata e ritorno: biglietto + tariffa animale (2 tratte) + formalità + vet. stim.',
      tot_notk: 'biglietto aereo escluso (verificare)',
      direct: 'Diretto confermato', unconf: 'Rotta non confermata: diretto o scalo, verificare',
      cabin_ok: 'Cabina ammessa', hold_ok: 'Stiva ammessa', cargo: 'Solo cargo / partner',
      acc_check: 'Da verificare', refused: 'Non ammesso',
      np: 'Non pubblicato dalla compagnia', weight: 'Max:', weight_nv: 'Limite peso non verificato',
      taxes: 'tasse aeree incl.', seen_b: 'visto di recente, da confermare', live_b: 'prezzo tempo reale, da confermare',
      exact_b: 'date esatte', approx_b: 'date vicine in cache',
      flight: 'Volo {d}', seen: 'Rilevato {d}',
      cta_av: 'Vedi su Aviasales (date esatte)', cta_gf: 'Vedi su Google Flights',
      newtab: 'nuova scheda',
      tk_none: 'Nessun prezzo trovato per questa compagnia in queste date',
      tk_live: 'Vedi il prezzo in tempo reale',
      est_exact: 'stima del {d}, date esatte',
      est_approx: 'stima del {d}, date vicine',
      nearby_ap: 'aeroporto vicino',
      lv_from: "A partire da {p}", lv_checked: "rilevato alle {t}", lv_nonstop: "Volo diretto", lv_stop1: "1 scalo", lv_stops: "{n} scali", lv_via: "via {v}", lv_out: "Andata", lv_in: "Ritorno",
      tk_noclass: 'Nessun prezzo in classe {cls} su Aviasales (solo Economy)',
      tk_unconf: 'Tariffe Pro in tempo reale in attesa di attivazione chiave API',
      tk_loading: 'Ricerca biglietti A/R…',
      tk_busy: 'Prezzi temporaneamente non disponibili, riprova',
      rt: '× 2 (andata e ritorno)', nv: 'Non verificato', est: 'Stima', off: 'Ufficiale',
      est_na: 'Nessuna stima verificata: chiedi al veterinario', none: 'Nessuno nei dati ufficiali',
      free: 'Gratuito', unv: '+ importi non verificati',
      crit_book: 'Posti limitati per animali: prenotare l’animale presso la compagnia subito dopo l’acquisto del biglietto.',
      crit_no_hold: 'Niente stiva',
      crit_hold_only: 'Solo in stiva',
      details: 'Scheda compagnia →',
      more_btn: 'Vedi più opzioni (+{n})', less_btn: 'Mostra solo le prime 6',
      cls_economy: 'Economy', cls_business: 'Business', cls_first: 'First',
      ap_ph: 'Scrivi città o codice IATA (es. FCO, JFK)…',
      ap_none: 'Nessun aeroporto trovato',
      note: 'Budget A/R per 1 adulto + 1 animale. Le stime veterinarie non entrano mai nel subtotale ufficiale.'
    },
    ja: {
      /* p15 (Marc, 19/12/2026): 0 verified airline covers the route */ p15_add_t: 'この路線の航空会社のペット条件は現在追加中です', p15_add_x: '当サイトの確認済み航空会社データベースは、この路線を運航する航空会社をまだカバーしていません。下記の渡航先の公式手続きと費用は、この旅行にも有効です。',
      /* p14 (Marc, 19/12/2026): public planner, 0 cached Aviasales fares -> comparison table kept */ nf_banner: 'この路線のAviasalesのキャッシュ料金はありません。Aviasalesで選んだ航空券の料金を、表に表示されているペット料金と公的手数料／動物病院費用に加算してください。', nf_ticket: '航空券', nf_note: '+ Aviasalesで選んだ航空券の料金', nf_cta: 'Aviasalesで料金を確認', nf_tk: 'Aviasalesで最新料金を確認', m_both: '機内持込＋貨物室', m_cabin: '機内持込のみ', m_hold: '貨物室のみ', m_service: '補助犬 · 客室（無料）', sd_badge: '補助犬', sd_check: '補助犬：要確認',
      /* 19/12/2026 p6 (Marc via Manager, ask-defcil): cargo safety net + no-price safety net */
      cargo_t: "この渡航には貨物輸送が必要です", cargo_country: "{country}の入国規則：ペットは客室内でも同伴の受託手荷物としても到着できず、マニフェスト貨物として輸送する必要があります。", cargo_profile: "このルートでは、このペットを客室または貨物室で受け入れる航空会社がありません（例：航空会社の重量制限を超えている、貨物室で拒否される犬種など）。", cargo_ipata: "解決策：IPATA認定のペット輸送業者を通じたマニフェスト貨物輸送（見積もり制）。", cargo_add: "＋ 貨物輸送の見積もりを別途加算", fees_h: "公式の行政手数料 ＋ 推定獣医費用", fees_sub: "公式の行政手数料 ＋ 獣医費用の推定（輸送費を除く）", np_t: "現在、キャッシュされた往復運賃はありません", np_t_pub: "このルートには対応する便があります", np_pub: "このルートの対応航空会社：{names}。これらの航空会社の往復運賃（リアルタイム）はAviasalesで直接確認できます。", np_pro: "このルートの対応航空会社：{names}。現在、これらの航空会社のリアルタイム往復運賃はありません。", cta_av_live: "Aviasalesでリアルタイム運賃を見る", cta_gf_live: "Google フライトでリアルタイム運賃を見る",
      zero_title: 'このルートの検索結果は0件です', zero_near: '同じ国内で、この到着空港に対応する航空会社がある他の出発空港：', zero_fallback: 'お近くの主要な国際空港をお試しください。',
      scope: '大人1名 + 犬または猫1匹 · 往復', fx_note: 'USD以外の料金は{d}時点のレートでUSD換算（目安）。',
      minimum: '最低', from_v: '{v}〜', conv: '{o}から換算', sources: '公式情報源',
      clinic: '診察・健康証明書', favn_clinic: '動物病院でのFAVN抗体検査（採血・検査・発送）',
      edit: '条件を変更', over_s: '重量制限超過',
      exp_fee: '輸出検疫・証明手数料（{auth}）', perm_q: '輸入許可・検疫・通関',
      /* 19/12/2026 p7 (Marc via Manager, ask-z4ezjd): horizontal rows table headers */ h_mode: '機内持込／貨物室', h_ticket: '往復航空券', h_fees: '航空会社のペット料金＋手続き＋動物病院', h_off: '航空会社のペット料金（往復）', h_form: '公的手続き', h_vet: '動物病院（推定）', h_link: 'リンク', cta_av_s: 'Aviasales', cta_gf_s: 'Google Flights',
      perm_see: '国別ガイドを見る', perm_nv: '金額未確認', src: '公式情報',
      micro: 'マイクロチップ', rabies: '狂犬病ワクチン',
      g_direct: '確認済み直行便', g_unconf: '路線未確認', g_check: '受入要確認',
      h: '航空会社比較', col: '列{n}：航空会社を変更',
      r_head: '航空会社',
      r_ticket: '往復航空券（大人1名）',
      r_fee_dog: "ペット料金・犬1頭",
      r_fee_cat: "ペット料金・猫1匹",
      r_cabin: '機内持込条件',
      r_vet: '動物病院費用',
      r_admin: '公的手数料',
      total: '合計',
      tot_sub: '公的：{off}・目安：{est}',
      tot_all: '往復：往復航空券＋ペット料金（往復分）＋手続き＋動物病院目安',
      tot_notk: '航空券別（最新料金を確認）',
      direct: '直行便確認済', unconf: '路線未確認：直行または乗継を要確認',
      cabin_ok: '機内持込可', hold_ok: '貨物室預入可', cargo: '貨物専用・提携のみ',
      acc_check: '要確認', refused: '不可',
      np: '航空会社非公開', weight: '上限：', weight_nv: '重量制限未確認',
      taxes: '諸税込', seen_b: '最近の確認価格・要確認', live_b: 'リアルタイム価格・要確認',
      exact_b: '指定日程', approx_b: '近い日程のキャッシュ価格',
      flight: '便 {d}', seen: '確認日 {d}',
      cta_av: 'Aviasalesで指定日程を確認', cta_gf: 'Google Flightsで見る',
      newtab: '新しいタブ',
      tk_none: 'この日程での該当航空会社価格なし',
      tk_live: '最新価格を見る',
      est_exact: '{d}時点の推定・指定日程',
      est_approx: '{d}時点の推定・近い日程',
      nearby_ap: '近隣空港',
      lv_from: "{p}から", lv_checked: "{t}時点", lv_nonstop: "直行便", lv_stop1: "1回乗り継ぎ", lv_stops: "{n}回乗り継ぎ", lv_via: "{v}経由", lv_out: "往路", lv_in: "復路",
      tk_noclass: 'Aviasalesでは{cls}クラスの価格未取得（エコノミーのみ）',
      tk_unconf: 'Proリアルタイム料金はAPIキー設定後に有効化',
      tk_loading: '往復航空券を検索中…',
      tk_busy: '一時的に価格取得不可、後ほど再試行してください',
      rt: '× 2（往復）', nv: '未確認', est: '目安', off: '公的',
      est_na: '根拠ある目安なし：動物病院へ見積確認', none: '公式データ上なし',
      free: '無料', unv: '＋未確認費用あり',
      crit_book: 'ペット同伴枠には限りがあります：航空券購入後すぐに航空会社へペット予約を行ってください。',
      crit_no_hold: '貨物室預入不可',
      crit_hold_only: '貨物室のみ（機内不可）',
      details: '航空会社詳細 →',
      more_btn: '他の候補を見る（+{n}）', less_btn: '上位6社のみ表示',
      cls_economy: 'エコノミー', cls_business: 'ビジネス', cls_first: 'ファースト',
      ap_ph: '都市名またはIATAコードを入力（例：HND, Paris）…',
      ap_none: '該当空港なし',
      note: '大人1名＋ペット1頭の往復予算。動物病院費用は目安であり公的小計には含まれません。'
    },
    ko: {
      "p15_add_t": "이 노선의 항공사 반려동물 규정을 추가 중입니다",
      "p15_add_x": "당사의 검증된 항공사 데이터베이스에는 아직 이 노선을 운항하는 항공사가 포함되지 않았습니다. 아래의 목적지 공식 입국 절차와 수수료 정보는 이 여정에도 그대로 유효합니다.",
      "nf_banner": "이 노선에 캐시된 Aviasales 항공권 요금이 없습니다. Aviasales에서 직접 선택하신 항공권 요금을 표에 표시된 반려동물 요금 및 공식·수의사 비용에 더해 계산해 주십시오.",
      "nf_ticket": "항공권",
      "nf_note": "+ Aviasales에서 선택한 항공권 요금",
      "nf_cta": "Aviasales에서 확인",
      "nf_tk": "Aviasales 실시간 요금 표시",
      "m_both": "기내 + 화물칸",
      "m_cabin": "기내 전용",
      "m_hold": "화물칸 전용", "m_service": "보조견 · 기내 (무료)", "sd_badge": "보조견", "sd_check": "보조견: 확인 필요",
      "cargo_t": "이 여정에는 항공 화물(카고) 운송이 필요합니다",
      "cargo_country": "{country} 입국 규정상 반려동물은 기내 반입 또는 위탁 수하물로 입국할 수 없으며, 반드시 항공 화물(카고)로 운송해야 합니다.",
      "cargo_profile": "이 노선에서는 해당 반려동물을 기내 또는 위탁 수하물로 수락하는 항공사가 없습니다(예: 항공사 중량 제한 초과 또는 화물칸 탑승 제한 견종).",
      "cargo_ipata": "해결 방법: IPATA 공인 반려동물 운송 업체를 통해 견적을 받아 항공 화물(카고)로 예약해 주십시오.",
      "cargo_add": "+ 항공 화물(카고) 견적 추가 필요",
      "fees_h": "공식 행정 수수료 + 예상 수의사 비용",
      "fees_sub": "공식 행정 수수료 + 수의사 예상 비용(운송비 제외)",
      "np_t": "현재 캐시된 왕복 항공권 요금이 없습니다",
      "np_t_pub": "이 노선에서 이용 가능한 항공편이 있습니다",
      "np_pub": "이 노선의 이용 가능 항공사: {names}. 해당 항공사의 실시간 왕복 요금은 Aviasales에서 바로 확인하실 수 있습니다.",
      "np_pro": "이 노선의 이용 가능 항공사: {names}. 현재 실시간 왕복 요금을 불러올 수 없습니다.",
      "cta_av_live": "Aviasales에서 실시간 요금 확인",
      "cta_gf_live": "Google Flights에서 실시간 요금 확인",
      "zero_title": "이 노선에 대한 검색 결과가 0건입니다",
      "zero_near": "이 도착지로 이용 가능한 항공사가 있는 동일 국가 내 다른 출발 공항:",
      "zero_fallback": "가까운 주요 국제공항으로 다시 검색해 주십시오.",
      "scope": "성인 1명 + 반려견 또는 반려묘 1마리 · 왕복 기준",
      "fx_note": "USD 외 통화 수수료는 {d} 기준 환율로 환산한 참고 금액입니다.",
      "minimum": "최저",
      "from_v": "{v}부터",
      "conv": "{o}에서 환산",
      "sources": "공식 출처",
      "clinic": "동물병원 진료 및 건강증명서 발급",
      "favn_clinic": "동물병원 통한 FAVN 항체가 검사(채혈, 검사실 분석, 운송 포함)",
      "edit": "조건 수정",
      "over_s": "중량 제한 초과",
      "exp_fee": "수출 검역증명서 수수료({auth})",
      "perm_q": "수입허가서, 검역, 통관",
      "perm_see": "국가별 가이드 보기",
      "perm_nv": "금액 미확인",
      "src": "공식 출처",
      "micro": "마이크로칩",
      "rabies": "광견병 예방접종",
      "g_direct": "직항편 확인됨",
      "g_unconf": "노선 미확인",
      "g_check": "반려동물 수락 여부 확인 필요",
      "h": "항공사 비교",
      "col": "{n}번 열: 항공사 변경",
      "r_head": "항공사",
      "h_mode": "기내 / 화물칸",
      "h_ticket": "왕복 항공권",
      "h_fees": "항공사 반려동물 요금 + 절차 + 수의사",
      "h_off": "항공사 반려동물 요금(왕복)", "h_form": "공식 절차",
      "h_vet": "수의사 예상",
      "h_link": "링크",
      "cta_av_s": "Aviasales",
      "cta_gf_s": "Google Flights",
      "r_ticket": "왕복 항공권(성인 1명)",
      "r_fee_dog": "반려동물 요금 · 반려견 1마리",
      "r_fee_cat": "반려동물 요금 · 반려묘 1마리",
      "r_cabin": "기내 반입 조건",
      "r_vet": "예상 수의사 비용",
      "r_admin": "공식 행정 수수료",
      "total": "합계",
      "tot_sub": "공식: {off} · 예상: {est}",
      "tot_all": "왕복: 왕복 항공권 + 반려동물 요금(왕복) + 절차 + 수의사 예상",
      "tot_notk": "항공권 제외(실시간 요금 확인 필요)",
      "direct": "직항 확인됨",
      "unconf": "노선 미확인: 직항 또는 경유 여부 확인 필요",
      "cabin_ok": "기내 반입 가능",
      "hold_ok": "화물칸 위탁 가능",
      "cargo": "항공 화물 / 제휴사 전용",
      "acc_check": "확인 필요",
      "refused": "탑승 불가",
      "np": "항공사 미공개",
      "weight": "최대:",
      "weight_nv": "중량 제한 미확인",
      "taxes": "항공세 포함",
      "seen_b": "최근 확인 요금(재확인 필요)",
      "live_b": "실시간 요금(재확인 필요)",
      "exact_b": "선택한 날짜 기준",
      "approx_b": "가장 가까운 캐시 날짜 기준",
      "flight": "항공편 {d}",
      "seen": "확인일 {d}",
      "cta_av": "Aviasales에서 정확한 날짜 확인",
      "cta_gf": "Google Flights에서 보기",
      "newtab": "새 탭에서 열림",
      "tk_none": "해당 날짜에 이 항공사의 요금을 찾지 못했습니다",
      "tk_live": "실시간 가격 보기",
      "est_exact": "{d} 기준 추정, 선택한 날짜",
      "est_approx": "{d} 기준 추정, 가까운 날짜",
      "nearby_ap": "인근 공항",
      "lv_from": "{p}부터", "lv_checked": "{t} 기준 조회", "lv_nonstop": "직항", "lv_stop1": "1회 경유", "lv_stops": "{n}회 경유", "lv_via": "{v} 경유", "lv_out": "가는 편", "lv_in": "오는 편",
      "tk_noclass": "Aviasales에서는 {cls} 요금을 제공하지 않습니다(이코노미석 전용)",
      "tk_unconf": "실시간 Pro 요금은 API 키 활성화 대기 중입니다",
      "tk_loading": "왕복 요금을 불러오는 중입니다…",
      "tk_busy": "일시적으로 요금을 불러올 수 없습니다. 잠시 후 다시 시도해 주십시오",
      "rt": "× 2 (왕복)",
      "nv": "미확인",
      "est": "예상",
      "off": "공식",
      "est_na": "출처가 확인된 예상 비용이 아직 없습니다. 동물병원에 문의해 주십시오",
      "none": "공식 데이터 기준 해당 없음",
      "free": "무료",
      "unv": "+ 미확인 수수료",
      "crit_book": "반려동물 탑승 정원이 제한되어 있습니다. 항공권 구매 직후 항공사에 직접 반려동물 예약을 진행해 주십시오.",
      "crit_no_hold": "화물칸 / 항공 화물 불가",
      "crit_hold_only": "화물칸 전용(기내 반입 불가)",
      "details": "항공사 전체 규정 보기 →",
      "more_btn": "더 많은 옵션 보기 (+{n})",
      "less_btn": "상위 6개만 보기",
      "cls_economy": "이코노미",
      "cls_business": "비즈니스",
      "cls_first": "퍼스트",
      "ap_ph": "도시 또는 IATA 코드 입력 (예: ICN, JFK, Paris)…",
      "ap_none": "일치하는 공항이 없습니다",
      "note": "성인 1명 + 반려동물 1마리 왕복 기준 예산입니다. 수의사 비용은 예상 금액이며 공식 소계에 포함되지 않습니다. 예약 전 실시간 요금과 반려동물 탑승 가능 여부를 반드시 확인해 주십시오."
}
  };

  function lab(lang) { return L[lang] || L.en; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fill(s, v) { s = String(s); if (v) Object.keys(v).forEach(function (k) { s = s.split('{' + k + '}').join(v[k]); }); return s; }
  function b(cls, text) { return '<span class="pcmp-b is-' + cls + '">' + esc(text) + '</span>'; }
  // 19/12/2026 p3: important points (to verify, approximate dates, cargo / partner only) get a wide AMBER highlighter.
  function imp(text) { return '<mark class="pcmp-imp-hl">' + esc(text) + '</mark>'; }
  var IMP_WORDS = null;
  function impWords() { if (!IMP_WORDS) { IMP_WORDS = []; Object.keys(L).forEach(function (lg) { ['acc_check', 'cargo'].forEach(function (k) { if (L[lg][k]) IMP_WORDS.push(L[lg][k]); }); }); } return IMP_WORDS; }
  function add(a, u) { if (u) { a[0] += u[0]; a[1] += u[1]; } }

  /* ---- Curated major international airports (19/12/2026: US included, 20 busiest hubs) ---- */
  function majorAirports(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (a) {
      if (!a || !a.iata) return false;
      var cc = String(a.country || '').toUpperCase();
      var keep = MAJOR_INTL[cc];
      if (!keep) return true;
      return keep.indexOf(String(a.iata).toUpperCase()) >= 0;
    });
  }

  /* ---- Typo-tolerant airport combobox (free typing: cities, IATA, aliases, typos) ---- */
  function normStr(s) {
    s = String(s || '').toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
    return s.replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function lev(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    if (Math.abs(a.length - b.length) > 2) return 3;
    var m = a.length, n = b.length, prev = [], cur = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      var tmp = prev; prev = cur; cur = tmp;
    }
    return prev[n];
  }
  var CITY_SYN = {
    'paris': 'cdg ory france', 'new york': 'jfk ewr lga ny nyc', 'nyc': 'jfk ewr lga new york',
    'london': 'lhr lgw stn londres', 'londres': 'lhr lgw stn london', 'tokyo': 'hnd nrt narita haneda',
    'seoul': 'icn gmp incheon seul coree korea', 'seul': 'icn gmp seoul', 'los angeles': 'lax la',
    'frankfurt': 'fra francfort', 'francfort': 'fra frankfurt', 'munich': 'muc munchen',
    'rome': 'fco roma', 'roma': 'fco rome', 'milan': 'mxp lin milano', 'venice': 'vce venise venezia',
    'montreal': 'yul', 'toronto': 'yyz', 'vancouver': 'yvr', 'barcelona': 'bcn barcelone',
    'madrid': 'mad', 'osaka': 'kix', 'mexico': 'mex', 'cancun': 'cun', 'sydney': 'syd',
    'manila': 'mnl manille', 'miami': 'mia', 'chicago': 'ord', 'san francisco': 'sfo sf',
    'washington': 'iad dca', 'dallas': 'dfw', 'houston': 'iah', 'atlanta': 'atl', 'boston': 'bos',
    'seattle': 'sea', 'denver': 'den', 'honolulu': 'hnl hawaii'
  };
  function airportSearchScore(optVal, optText, query) {
    var q = normStr(query);
    if (!q) return 1;
    var code = normStr(optVal);
    var txt = normStr(optText);
    var extra = CITY_SYN[q] || '';
    if (code === q) return 100;
    if (code.indexOf(q) === 0) return 85;
    if (txt.indexOf(q) >= 0) return 75;
    if (extra && extra.indexOf(code) >= 0) return 70;
    var qTokens = q.split(' ').filter(Boolean);
    var tTokens = txt.split(' ').filter(Boolean);
    var matched = 0;
    for (var i = 0; i < qTokens.length; i++) {
      var qt = qTokens[i], best = 0;
      for (var j = 0; j < tTokens.length; j++) {
        var tt = tTokens[j];
        if (tt.indexOf(qt) === 0) { best = 60; break; }
        if (tt.indexOf(qt) >= 0) { best = Math.max(best, 45); }
        else if (qt.length >= 4 && Math.abs(qt.length - tt.length) <= 2) {
          var d = lev(qt, tt.slice(0, qt.length + 1));
          if (d <= 1) best = Math.max(best, 42);
          else if (d === 2 && qt.length >= 5) best = Math.max(best, 30);
        }
      }
      if (!best && extra && extra.indexOf(code) >= 0) best = 50;
      if (best) matched += best; else return 0;
    }
    return matched / qTokens.length;
  }

  /* Track real input events: large tablets and "desktop site" mode can report a fine pointer. */
  var airportLastTouch = false;
  var airportTouchTime = 0;
  var airportGuardUntil = 0;
  var airportGuardTarget = null;
  document.addEventListener('pointerdown', function (e) {
    airportLastTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
    if (airportLastTouch) airportTouchTime = Date.now();
    airportGuardUntil = 0;
    airportGuardTarget = null;
  }, true);
  document.addEventListener('touchstart', function () {
    airportLastTouch = true;
    airportTouchTime = Date.now();
  }, { capture: true, passive: true });
  document.addEventListener('keydown', function (e) {
    /* Keep the last pointer type for on-screen keyboards; a physical key does not make this a mouse. */
    if (e.key === 'Tab') airportGuardUntil = 0;
  }, true);
  ['mousedown','mouseup','click','dblclick'].forEach(function (type) {
    document.addEventListener(type, function (e) {
      if (!airportGuardUntil || Date.now() > airportGuardUntil) return;
      /* Consume compatibility events left by the touch that chose an airport. */
      if (e.target && e.cancelable) e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
  });

  var airportEditFocus = false;
  document.addEventListener('click', function (e) {
    if (airportLastTouch && e.target && e.target.closest && e.target.closest('.pcc2-edit')) {
      airportEditFocus = true;
      setTimeout(function () { airportEditFocus = false; }, 0);
    }
  }, true);

  var airportFieldCount = 0;
  var AIRPORT_POPULAR = ['JFK', 'LAX', 'CDG', 'LHR', 'FRA', 'DXB', 'SFO', 'ORD', 'ATL', 'MIA', 'ICN', 'HND', 'YYZ', 'NRT'];

  var airportSpaceTimer = null;
  function clearAirportSpaceTimer() {
    if (airportSpaceTimer) { clearTimeout(airportSpaceTimer); airportSpaceTimer = null; }
  }
  function releaseAirportSpace() {
    clearAirportSpaceTimer();
    airportSpaceTimer = setTimeout(function () {
      airportSpaceTimer = null;
      var active = document.activeElement;
      if (airportLastTouch && active && active.classList && active.classList.contains('pcmp-combo-in')) return;
      var sp = document.getElementById('pcc-airport-scroll-space');
      if (sp) sp.remove();
    }, 400);
  }
  function addAirportSpace(amount) {
    var root = document.documentElement;
    var sp = document.getElementById('pcc-airport-scroll-space');
    var bottom = Math.max(root.scrollHeight, document.body.scrollHeight);
    if (!sp) {
      sp = document.createElement('div');
      sp.id = 'pcc-airport-scroll-space';
      sp.setAttribute('aria-hidden', 'true');
      sp.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:0;margin:0;padding:0;border:0;pointer-events:none;visibility:hidden;';
      document.body.appendChild(sp);
    }
    var origin = sp.getBoundingClientRect().top + w.scrollY - (parseFloat(sp.style.top) || 0);
    sp.style.top = Math.ceil(bottom - origin) + 'px';
    sp.style.height = Math.ceil(amount) + 'px';
  }
  function attachAirportCombo(sel, lang) {
    if (!sel || !sel.parentNode) return null;
    var T = lab(lang);
    var existing = sel.parentNode.querySelector('.pcmp-combo[data-for="' + sel.id + '"]');
    if (existing) {
      var exInp = existing.querySelector('input');
      var curOpt = sel.options[sel.selectedIndex];
      if (exInp && curOpt) exInp.value = curOpt.textContent;
      return existing;
    }
    var wrap = document.createElement('div');
    wrap.className = 'pcmp-combo';
    wrap.setAttribute('data-for', sel.id);
    var inp = document.createElement('input');
    /* Chromium's Android keyboard accessory is shown for non-search fields. */
    inp.type = 'search';
    inp.className = 'pcmp-combo-in';
    inp.name = 'pcc-airport-query-' + (++airportFieldCount);
    inp.setAttribute('autocomplete', 'off');
    inp.setAttribute('autocorrect', 'off');
    inp.setAttribute('autocapitalize', 'off');
    inp.spellcheck = false;
    inp.setAttribute('spellcheck', 'false');
    inp.setAttribute('inputmode', 'search');
    inp.setAttribute('enterkeyhint', 'search');
    inp.removeAttribute('list');
    inp.setAttribute('data-lpignore', 'true');
    inp.setAttribute('data-1p-ignore', 'true');
    inp.placeholder = T.ap_ph;
    inp.setAttribute('role', 'combobox');
    inp.setAttribute('aria-autocomplete', 'list');
    inp.setAttribute('aria-expanded', 'false');
    var listId = sel.id + '-listbox';
    inp.setAttribute('aria-controls', listId);
    var ul = document.createElement('ul');
    ul.id = listId;
    ul.className = 'pcmp-combo-list';
    ul.setAttribute('role', 'listbox');
    ul.hidden = true;
    wrap.appendChild(inp);
    wrap.appendChild(ul);
    sel.parentNode.insertBefore(wrap, sel);
    sel.classList.add('pcmp-combo-native');
    sel.tabIndex = -1;
    sel.setAttribute('aria-hidden', 'true');

    var activeIdx = -1;
    var items = [];
    function isTouch() { return airportLastTouch; }
    var pickerText = {
      en: ['Airport', 'Search / type', 'Close', 'Selected'],
      fr: ['Aéroport', 'Rechercher / taper', 'Fermer', 'Sélectionné'],
      es: ['Aeropuerto', 'Buscar / escribir', 'Cerrar', 'Seleccionado'],
      de: ['Flughafen', 'Suchen / eingeben', 'Schließen', 'Ausgewählt'],
      it: ['Aeroporto', 'Cerca / digita', 'Chiudi', 'Selezionato'],
      ja: ['空港', '検索 / 入力', '閉じる', '選択中'],
      ko: ['공항', '검색 / 입력', '닫기', '선택됨']
    };
    var PT = pickerText[String(lang || document.documentElement.lang || 'en').slice(0, 2)] || pickerText.en;
    var typingMode = false;
    var switchingMode = false;
    function isPicker() { return isTouch() && !typingMode; }
    function mobilePicker() { return (w.visualViewport ? w.visualViewport.width : w.innerWidth) <= 700; }
    function setPickerMode(browse) {
      if (browse) {
        inp.readOnly = true;
        inp.setAttribute('inputmode', 'none');
        inp.setAttribute('autocomplete', 'off');
      } else {
        inp.readOnly = false;
        inp.setAttribute('inputmode', 'search');
      }
    }
    function preparePicker(e) {
      var touch = e.type === 'touchstart' || e.pointerType === 'touch' || e.pointerType === 'pen';
      if (touch) {
        airportLastTouch = true;
        if (!(typingMode && document.activeElement === inp)) {
          if (document.activeElement !== inp || ul.hidden || isClosing()) {
            typingMode = false;
            setPickerMode(true);
          }
        }
      } else if (e.pointerType === 'mouse') {
        airportLastTouch = false;
        typingMode = false;
        setPickerMode(false);
      }
    }
    inp.addEventListener('pointerdown', preparePicker, true);
    inp.addEventListener('touchstart', preparePicker, { capture: true, passive: true });

    var clearTimer = null;
    function collapseSelection() {
      var end = inp.value.length;
      if (inp.selectionStart !== end || inp.selectionEnd !== end) inp.setSelectionRange(end, end);
      var selection = w.getSelection && w.getSelection();
      if (selection && selection.rangeCount) {
        var node = selection.anchorNode;
        if (node && (node === inp || ul.contains(node) || (wrap.parentNode && wrap.parentNode.contains(node)))) selection.removeAllRanges();
      }
    }
    function finishTouch() {
      collapseSelection();
      if (document.activeElement === inp) inp.blur();
      if (clearTimer) clearTimeout(clearTimer);
      var stamp = airportTouchTime;
      clearTimer = setTimeout(function () {
        clearTimer = null;
        if (!airportLastTouch || stamp !== airportTouchTime) return;
        var active = document.activeElement;
        if (!active || active === document.body || active === inp) {
          collapseSelection();
          if (document.activeElement === inp) inp.blur();
        }
      }, 180);
    }
    function syncFromSelect() {
      var opt = sel.options[sel.selectedIndex];
      inp.value = opt ? opt.textContent : '';
    }
    function allOptions() {
      var out = [];
      for (var i = 0; i < sel.options.length; i++) {
        var o = sel.options[i];
        if (o.value) {
          var g = o.parentNode && o.parentNode.tagName === 'OPTGROUP' ? o.parentNode : null;
          out.push({ value: o.value, text: o.textContent, grp: o.getAttribute('data-country-name') || (g ? g.label : ''), cc: o.getAttribute('data-country') || '' });
        }
      }
      return out;
    }
    function renderList(q) {
      var opts = allOptions();
      var scored = [];
      for (var i = 0; i < opts.length; i++) {
        var sc = airportSearchScore(opts[i].value, opts[i].text, q);
        if (sc <= 0 && opts[i].grp) { var sg = airportSearchScore('', opts[i].grp, q); if (sg > 0) sc = Math.min(sg, 50); } /* p13: searchable by country name */
        if (sc > 0) scored.push({ value: opts[i].value, text: opts[i].text, sc: sc, grp: opts[i].grp, cc: opts[i].cc });
      }
      /* p13 (Marc, 19/12/2026): airports clearly grouped by country (country headers in the page language) */
      var gk = [], groups = {};
      scored.forEach(function (x) { var key = x.grp || ''; if (!groups[key]) { groups[key] = []; gk.push(key); } groups[key].push(x); });
      var loc = lang || 'en';
      gk.sort(function (a, b) { return a.localeCompare(b, loc); });
      if (!q && isTouch() && !isPicker() && scored.length) {
        var current = null;
        scored.forEach(function (x) { if (x.value === sel.value) current = x; });
        var nearby = [];
        if (current) {
          Object.keys(CITY_SYN).forEach(function (k) {
            var codes = CITY_SYN[k].toUpperCase().split(' ');
            if (codes.indexOf(String(current.value).toUpperCase()) >= 0) {
              codes.forEach(function (c) { if (nearby.indexOf(c) < 0) nearby.push(c); });
            }
          });
        }
        var priority = [];
        function addPriority(c) { c = String(c).toUpperCase(); if (priority.indexOf(c) < 0) priority.push(c); }
        if (current) addPriority(current.value);
        nearby.forEach(addPriority);
        if (current) {
          var cc = String(current.cc || '').toUpperCase();
          (MAJOR_INTL[cc] || []).forEach(addPriority);
          scored.forEach(function (x) { if ((x.grp || '') === (current.grp || '')) addPriority(x.value); });
        }
        AIRPORT_POPULAR.forEach(addPriority);
        function rank(x) {
          var i = priority.indexOf(String(x.value).toUpperCase());
          return i < 0 ? 10000 : i;
        }
        var groupRank = {};
        gk.forEach(function (k, idx) {
          var best = 10000;
          groups[k].forEach(function (x) { best = Math.min(best, rank(x)); });
          groupRank[k] = best < 10000 ? best : 10000 + idx;
          groups[k].sort(function (a, b) {
            return rank(a) - rank(b) || a.text.localeCompare(b.text, loc);
          });
        });
        gk.sort(function (a, b) { return groupRank[a] - groupRank[b]; });
        scored = [];
        gk.forEach(function (k) { groups[k].forEach(function (x) { x.gk = k; scored.push(x); }); });
      } else {
      scored = [];
      gk.forEach(function (k) { groups[k].sort(function (a, b) { return q ? (b.sc - a.sc || a.text.localeCompare(b.text, loc)) : a.text.localeCompare(b.text, loc); }); groups[k].forEach(function (x) { x.gk = k; scored.push(x); }); });
      }
      items = scored; /* p10 (Marc): no 14-result cap, the full airport list is browsable with search */
      activeIdx = items.length ? 0 : -1;
      if (!items.length) {
        ul.innerHTML = '<li class="pcmp-combo-empty">' + esc(T.ap_none) + '</li>';
      } else {
        var prevG = null;
        ul.innerHTML = items.map(function (it, idx) {
          var hd = '';
          if (it.gk && it.gk !== prevG) hd = '<li class="pcmp-combo-grp" role="presentation" data-grp="' + esc(it.cc || '') + '">' + esc(it.gk) + '</li>';
          prevG = it.gk;
          if (isPicker()) {
            var chosen = it.value === sel.value;
            if (!q) {
              return hd + '<li role="option" data-v="' + esc(it.value) + '" aria-selected="' + (chosen ? 'true' : 'false') + '" class="' + (chosen ? 'pcmp-picker-current' : '') + '">' + esc(it.text) + (chosen ? '<span class="pcmp-picker-check" aria-hidden="true">✓</span>' : '') + '</li>';
            }
          }
          return hd + '<li role="option" data-v="' + esc(it.value) + '" class="' + (idx === 0 ? 'is-act' : '') + '">' + esc(it.text) + '</li>';
        }).join('');
      }
      ul.classList.toggle('pcmp-touch-list', isTouch());
      ul.classList.toggle('pcmp-picker', isPicker());
      ul.classList.toggle('pcmp-picker-pro', document.body.classList.contains('pcc2-l8') || /\/pro\//.test(location.pathname));
      if (isPicker()) {
        var bar = document.createElement('li');
        bar.className = 'pcmp-picker-bar';
        bar.setAttribute('role', 'presentation');
        var titleRow = document.createElement('div');
        titleRow.className = 'pcmp-picker-title-row';
        var title = document.createElement('div');
        title.className = 'pcmp-picker-title';
        var labEl = inp.getAttribute('aria-labelledby') && document.getElementById(inp.getAttribute('aria-labelledby'));
        title.textContent = (labEl && labEl.textContent.trim()) || sel.getAttribute('aria-label') || PT[0];
        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'pcmp-picker-close';
        closeBtn.textContent = PT[2];
        titleRow.appendChild(title);
        titleRow.appendChild(closeBtn);
        var search = document.createElement('button');
        search.type = 'button';
        search.className = 'pcmp-picker-search';
        search.textContent = PT[1];
        bar.appendChild(titleRow);
        bar.appendChild(search);
        ul.insertBefore(bar, ul.firstChild);
        if (sel.value) {
          for (var ai = 0; ai < items.length; ai++) if (items[ai].value === sel.value) { activeIdx = ai; break; }
        }
      }
      clearClosing();
      ul.hidden = false;
      ul.scrollTop = 0;
      inp.setAttribute('aria-expanded', 'true');
      placeList();
      if (isPicker()) revealCurrent();
    }
    function revealCurrent() {
      var current = ul.querySelector('li.pcmp-picker-current');
      var bar = ul.querySelector('.pcmp-picker-bar');
      if (!current) { ul.scrollTop = 0; return; }
      var bh = bar ? bar.getBoundingClientRect().height : 0;
      var group = current.previousElementSibling;
      while (group && !group.classList.contains('pcmp-combo-grp')) group = group.previousElementSibling;
      var gh = group ? group.getBoundingClientRect().height : 0;
      var listTop = ul.getBoundingClientRect().top + ul.clientTop;
      var offset = current.getBoundingClientRect().top - listTop + ul.scrollTop;
      ul.scrollTop = Math.max(0, offset - bh - gh - 12);
    }
    /* p10 (Marc): the list lives on <body> with position:fixed so the scrollable form column / ticket never clips it */
    function touchBounds() {
      var vv = w.visualViewport;
      var top = vv ? vv.offsetTop : 0;
      var left = vv ? vv.offsetLeft : 0;
      var bottom = vv ? top + vv.height : w.innerHeight;
      var width = vv ? vv.width : document.documentElement.clientWidth;
      if (!vv) bottom = w.innerHeight;
      return { top: top, bottom: bottom, left: left, width: width };
    }
    function topSafe(bounds) {
      var safe = bounds.top;
      var r = inp.getBoundingClientRect();
      var x = Math.min(Math.max(r.left + 12, bounds.left + 1), bounds.left + bounds.width - 1);
      var bars = document.querySelectorAll('#ppc-metro, header, .top');
      for (var i = 0; i < bars.length; i++) {
        var b = bars[i], cs = w.getComputedStyle(b), br = b.getBoundingClientRect();
        if ((cs.position === 'fixed' || cs.position === 'sticky') && cs.display !== 'none' && cs.visibility !== 'hidden' &&
            br.height > 0 && br.bottom > bounds.top && br.top <= bounds.top + 160 && br.left <= x && br.right >= x) {
          safe = Math.max(safe, br.bottom);
        }
      }
      return safe;
    }
    var alignTimers = [];
    var aligning = false;
    function clearAlignTimers() {
      alignTimers.forEach(function (t) { clearTimeout(t); });
      alignTimers = [];
    }
    var stableField = ['pl2-from', 'pl2-arr', 'gen-dep', 'gen-from', 'gen-arr'].indexOf(sel.id) >= 0;
    function alignTouchField() {
      if (!isTouch() || document.activeElement !== inp || ul.hidden || isClosing()) return;
      /* Planner and Pet Desk Pro: the picker is a fixed overlay; keep the page and results where they are. */
      if (stableField && document.getElementById('pcc2-res')) { placeList(); return; }
      if (isPicker() && mobilePicker()) { placeList(); return; }
      aligning = true;
      try {
        var bounds = touchBounds();
        /* Scroll nested form panels before moving the page itself. */
        var parent = inp.parentElement;
        while (parent && parent !== document.body && parent !== document.documentElement) {
          var ps = w.getComputedStyle(parent);
          if (/(auto|scroll|overlay)/.test(ps.overflowY) && parent.scrollHeight > parent.clientHeight + 1) {
            var pr = parent.getBoundingClientRect();
            var ir = inp.getBoundingClientRect();
            var innerTop = Math.max(pr.top + 8, topSafe(bounds) + 8);
            parent.scrollTop += ir.top - innerTop;
          }
          parent = parent.parentElement;
        }
        for (var pass = 0; pass < 2; pass++) {
          var target = topSafe(bounds) + 10;
          var delta = inp.getBoundingClientRect().top - target;
          if (Math.abs(delta) > 1) w.scrollBy({ top: delta, left: 0, behavior: 'instant' });
          /* Near the end of a long document there may not be enough room to raise the field. */
          var remaining = inp.getBoundingClientRect().top - target;
          var docHeight = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
          if (remaining > 2 && w.scrollY + w.innerHeight >= docHeight - 4) {
            addAirportSpace(remaining + 2);
            w.scrollBy({ top: remaining, left: 0, behavior: 'instant' });
          }
        }
      } finally {
        aligning = false;
      }
      placeList();
    }
    function scheduleAlign() {
      clearAirportSpaceTimer();
      clearAlignTimers();
      alignTouchField();
      [80, 250, 500].forEach(function (ms) {
        alignTimers.push(setTimeout(alignTouchField, ms));
      });
    }
    function placeTouchList() {
      var bounds = touchBounds();
      if (isPicker()) {
        var ir = inp.getBoundingClientRect();
        var pw, ph, px, py;
        var safe = topSafe(bounds);
        if (mobilePicker()) {
          px = bounds.left + 8;
          py = bounds.top + 8;
          pw = bounds.width - 16;
          ph = bounds.bottom - bounds.top - 16;
        } else {
          pw = Math.min(960, bounds.width - 24);
          px = Math.max(bounds.left + 12, Math.min(ir.left, bounds.left + bounds.width - pw - 12));
          var down = bounds.bottom - ir.bottom - 16;
          var up = ir.top - safe - 16;
          if (down >= 360 || down >= up) {
            py = ir.bottom + 4;
            ph = Math.min(2400, down);
          } else {
            ph = Math.min(2400, up);
            py = ir.top - 4 - ph;
          }
          if (ph < (stableField ? 360 : 300)) {
            py = safe + 8;
            ph = Math.max(0, bounds.bottom - py - 12);
          }
        }
        ul.style.position = 'fixed'; ul.style.right = 'auto'; ul.style.bottom = 'auto';
        ul.style.left = Math.round(px) + 'px'; ul.style.top = Math.round(py) + 'px';
        ul.style.width = Math.round(pw) + 'px';
        ul.style.setProperty('z-index', '2147483000', 'important');
        ['box-sizing','min-height','max-height','height'].forEach(function (k) { ul.style.removeProperty(k); });
        ul.style.setProperty('box-sizing', 'border-box', 'important');
        ul.style.setProperty('height', Math.floor(ph) + 'px', 'important');
        ul.style.setProperty('max-height', Math.floor(ph) + 'px', 'important');
        ul.style.setProperty('min-height', '0', 'important');
        var bar = ul.querySelector('.pcmp-picker-bar');
        if (bar) ul.style.setProperty('--pcmp-picker-bar', Math.floor(bar.getBoundingClientRect().height) + 'px');
        return;
      }
      var r = inp.getBoundingClientRect();
      var vw = bounds.width;
      var wdt = Math.min(Math.max(r.width, 300), vw - 16);
      var left = Math.max(bounds.left + 8, Math.min(r.left, bounds.left + vw - wdt - 8));
      ul.style.position = 'fixed'; ul.style.right = 'auto';
      ul.style.left = Math.round(left) + 'px'; ul.style.width = Math.round(wdt) + 'px';
      ul.style.zIndex = '9999';
      ul.style.setProperty('box-sizing', 'border-box', 'important');
      ul.style.setProperty('min-height', '0', 'important');
      var below = bounds.bottom - r.bottom - 12;
      var above = r.top - topSafe(bounds) - 12;
      var height;
      if (below < 100 && above > below) {
        height = Math.max(0, Math.min(420, above));
        ul.style.bottom = 'auto';
        var content = ul.scrollHeight + 4;
        var actual = Math.min(height, content);
        ul.style.top = Math.round(r.top - 4 - actual) + 'px';
      } else {
        height = Math.max(0, Math.min(420, below));
        ul.style.bottom = 'auto';
        ul.style.top = Math.round(r.bottom + 4) + 'px';
      }
      ul.style.setProperty('max-height', Math.floor(height) + 'px', 'important');
    }
    function placeList() {
      if (ul.hidden) return;
      if (ul.parentNode !== document.body) document.body.appendChild(ul);
      ul.style.removeProperty('height');
      ul.style.removeProperty('z-index');
      if (isTouch() && (document.activeElement === inp || isClosing())) { placeTouchList(); return; }
      ul.style.removeProperty('box-sizing');
      ul.style.removeProperty('min-height');
      ul.style.removeProperty('max-height');
      var r = inp.getBoundingClientRect();
      var vw = document.documentElement.clientWidth, vh = window.innerHeight;
      var wdt = Math.min(Math.max(r.width, 300), vw - 16);
      var left = Math.max(8, Math.min(r.left, vw - wdt - 8));
      ul.style.position = 'fixed'; ul.style.right = 'auto'; ul.style.left = Math.round(left) + 'px'; ul.style.width = Math.round(wdt) + 'px';
      ul.style.zIndex = '9999';
      var below = vh - r.bottom - 12, above = r.top - 12;
      if (below < 220 && above > below) {
        ul.style.maxHeight = Math.round(Math.min(420, above)) + 'px'; ul.style.top = 'auto'; ul.style.bottom = Math.round(vh - r.top + 4) + 'px';
      } else {
        ul.style.maxHeight = Math.round(Math.max(160, Math.min(420, below))) + 'px'; ul.style.bottom = 'auto'; ul.style.top = Math.round(r.bottom + 4) + 'px';
      }
    }
    window.addEventListener('resize', function () {
      if (isTouch() && document.activeElement === inp && !ul.hidden) alignTouchField();
      else placeList();
    });
    window.addEventListener('scroll', function (e) {
      if (!aligning && e.target !== ul) placeList();
    }, true);
    if (w.visualViewport) {
      w.visualViewport.addEventListener('resize', function () {
        if (isTouch() && document.activeElement === inp && !ul.hidden) alignTouchField();
        else placeList();
      });
      w.visualViewport.addEventListener('scroll', function () { if (!aligning) placeList(); });
    }
    var closeTimer = null;
    function isClosing() { return ul.getAttribute('data-closing') === '1'; }
    function clearClosing() {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      if (isClosing()) {
        ul.style.removeProperty('opacity');
        ul.removeAttribute('data-closing');
        ul.removeAttribute('aria-hidden');
      }
    }
    function closeList() {
      clearClosing();
      ul.hidden = true;
      inp.setAttribute('aria-expanded', 'false');
    }
    /* Visually close immediately, while retaining the hit area for the remainder of the touch gesture. */
    function closeAfterTouch() {
      closeList();
      ul.hidden = false;
      ul.style.setProperty('opacity', '0', 'important');
      ul.setAttribute('data-closing', '1');
      ul.setAttribute('aria-hidden', 'true');
      closeTimer = setTimeout(closeList, 350);
    }
    function pickValue(val, fromList) {
      if (!val) return;
      var touch = !!fromList && isTouch();
      sel.value = val;
      syncFromSelect();
      if (touch) closeAfterTouch(); else closeList();
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      if (touch) finishTouch();
    }
    inp.addEventListener('focus', function () {
      if (isTouch()) {
        if (!switchingMode) typingMode = false;
        setPickerMode(!typingMode);
      } else {
        typingMode = false;
        setPickerMode(false);
      }
      if (switchingMode) return;
      if (isPicker() && airportEditFocus) {
        /* The edit button returns to the form; the picker opens only when the airport field is tapped. */
        airportEditFocus = false;
        return;
      }
      if (clearTimer) { clearTimeout(clearTimer); clearTimer = null; }
      /* Never select the whole airport automatically; manual selection and editing remain available. */
      if (isTouch()) collapseSelection();
      if (isTouch()) {
        [].forEach.call(document.querySelectorAll('.pcmp-combo-list'), function (other) {
          if (other !== ul) {
            other.hidden = true;
            [].forEach.call(document.querySelectorAll('.pcmp-combo-in'), function (field) {
              if (field !== inp && field.getAttribute('aria-controls') === other.id) field.setAttribute('aria-expanded', 'false');
            });
          }
        });
      }
      renderList('');
      if (isTouch()) scheduleAlign();
    });
    inp.addEventListener('blur', function () { if (!switchingMode) { clearAlignTimers(); releaseAirportSpace(); } });
    inp.addEventListener('click', function () {
      if (isPicker() && document.activeElement === inp && (ul.hidden || isClosing())) { renderList(''); scheduleAlign(); return; }
      if (document.activeElement === inp && (ul.hidden || isClosing())) renderList('');
    });
    inp.addEventListener('input', function () { renderList(inp.value); });
    inp.addEventListener('keydown', function (e) {
      if (ul.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { renderList(inp.value); return; }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (items.length) { activeIdx = (activeIdx + 1) % items.length; highlight(); }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (items.length) { activeIdx = (activeIdx - 1 + items.length) % items.length; highlight(); }
      } else if (e.key === 'Enter') {
        if (!ul.hidden && activeIdx >= 0 && items[activeIdx]) { e.preventDefault(); pickValue(items[activeIdx].value, true); }
      } else if (e.key === 'Escape') {
        e.preventDefault(); syncFromSelect(); closeList();
      }
    });
    function highlight() {
      var lis = ul.querySelectorAll('li[role="option"]');
      for (var i = 0; i < lis.length; i++) lis[i].classList.toggle('is-act', i === activeIdx);
      if (lis[activeIdx] && lis[activeIdx].scrollIntoView) lis[activeIdx].scrollIntoView({ block: 'nearest' });
    }
    var lastPickerScroll = 0;
    ul.addEventListener('scroll', function () { lastPickerScroll = Date.now(); }, { passive: true });
    function enableTyping() {
      if (!isPicker() || ul.hidden || isClosing()) return;
      airportLastTouch = true;
      typingMode = true;
      setPickerMode(false);
      inp.value = '';
      /* Refocus within the same user gesture so mobile browsers open the keyboard. */
      switchingMode = true;
      try {
        if (document.activeElement === inp) inp.blur();
        inp.focus({ preventScroll: true });
      } finally {
        switchingMode = false;
      }
      renderList('');
      scheduleAlign();
    }
    var barGesture = null;
    ul.addEventListener('pointerdown', function (e) {
      if (e.target.closest && e.target.closest('.pcmp-picker-bar') && !isClosing()) {
        if (e.pointerType !== 'touch' && e.cancelable) e.preventDefault();
      }
    });
    ul.addEventListener('mousedown', function (e) {
      if (e.target.closest && e.target.closest('.pcmp-picker-bar')) e.preventDefault();
    });
    ul.addEventListener('touchstart', function (e) {
      var b = e.target.closest && e.target.closest('.pcmp-picker-search, .pcmp-picker-close');
      barGesture = b && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, button: b, moved: false } : null;
    }, { passive: true });
    ul.addEventListener('touchmove', function (e) {
      if (!barGesture || !e.touches.length) return;
      var t = e.touches[0];
      if (Math.hypot(t.clientX - barGesture.x, t.clientY - barGesture.y) >= 9) barGesture.moved = true;
    }, { passive: true });
    ul.addEventListener('touchcancel', function () { barGesture = null; }, { passive: true });
    function activateBar(b) {
      if (!b || isClosing() || ul.hidden) return;
      if (b.classList.contains('pcmp-picker-search')) enableTyping();
      else {
        syncFromSelect();
        closeList();
        inp.blur();
      }
    }
    ul.addEventListener('touchend', function (e) {
      var g = barGesture;
      barGesture = null;
      if (!g) return;
      if (e.cancelable) e.preventDefault();
      if (!g.moved) activateBar(g.button);
    }, { passive: false });
    ul.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.pcmp-picker-search, .pcmp-picker-close');
      if (b) { e.preventDefault(); activateBar(b); }
    });

    var touchTap = null;
    var blockTouchClick = false;
    function optionOf(e) {
      return e.target && e.target.closest ? e.target.closest('li[role="option"]') : null;
    }
    function startTap(e, id, x, y) {
      var li = optionOf(e);
      blockTouchClick = true;
      touchTap = li && !ul.hidden && !isClosing() ? {
        value: li.getAttribute('data-v'), id: id, x: x, y: y, scroll: ul.scrollTop,
        time: Date.now(), moved: isPicker() && Date.now() - lastPickerScroll < 100
      } : null;
    }
    function moveTap(x, y) {
      if (touchTap && Math.hypot(x - touchTap.x, y - touchTap.y) >= 9) touchTap.moved = true;
    }
    function endTap(e) {
      var tap = touchTap;
      touchTap = null;
      if (!tap) return;
      if (tap.moved || ul.scrollTop !== tap.scroll || (isPicker() && Date.now() - tap.time > 700)) {
        if (e.cancelable) e.preventDefault();
        return;
      }
      blockTouchClick = false;
      airportLastTouch = true;
      if (e.cancelable) e.preventDefault();
      airportGuardUntil = Date.now() + 700;
      if (!ul.hidden && !isClosing()) pickValue(tap.value, true);
    }
    ul.addEventListener('pointerdown', function (e) {
      if (isClosing()) {
        /* A new tap where the closed list was: remove the remaining transparent layer. */
        closeList();
        if (e.cancelable) e.preventDefault();
        airportGuardUntil = Date.now() + 700;
        return;
      }
      if (e.pointerType === 'mouse') blockTouchClick = false;
      if (e.pointerType === 'touch') blockTouchClick = true;
      if (optionOf(e) && e.cancelable) e.preventDefault();
      if (e.pointerType === 'pen') startTap(e, e.pointerId, e.clientX, e.clientY);
    });
    ul.addEventListener('pointermove', function (e) { if (e.pointerType === 'pen') moveTap(e.clientX, e.clientY); });
    ul.addEventListener('pointerup', function (e) { if (e.pointerType === 'pen' && touchTap) endTap(e); });
    ul.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { touchTap = null; return; }
      var t = e.touches[0];
      startTap(e, t.identifier, t.clientX, t.clientY);
    }, { passive: true });
    ul.addEventListener('touchmove', function (e) {
      if (!touchTap) return;
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i];
        if (t.identifier === touchTap.id) moveTap(t.clientX, t.clientY);
      }
    }, { passive: true });
    ul.addEventListener('touchend', function (e) {
      if (isClosing() && e.cancelable) e.preventDefault();
      endTap(e);
    }, { passive: false });
    ul.addEventListener('touchcancel', function () { touchTap = null; blockTouchClick = true; });
    ul.addEventListener('mousedown', function (e) {
      var li = optionOf(e);
      if (isClosing()) { e.preventDefault(); return; }
      if (li && airportLastTouch && blockTouchClick) { e.preventDefault(); return; }
      if (li) {
        e.preventDefault();
        if (e.button === 0 && !ul.hidden) pickValue(li.getAttribute('data-v'), true);
      }
    });
    ul.addEventListener('click', function (e) {
      var li = optionOf(e);
      if (isClosing()) { e.preventDefault(); e.stopPropagation(); return; }
      if (li && airportLastTouch && blockTouchClick && e.detail !== 0) { e.preventDefault(); e.stopPropagation(); return; }
      if (li && !ul.hidden) { e.preventDefault(); pickValue(li.getAttribute('data-v'), true); }
    });
    ul.addEventListener('contextmenu', function (e) { if (isTouch()) e.preventDefault(); });
    ul.addEventListener('selectstart', function (e) { e.preventDefault(); });
    ul.addEventListener('dblclick', function (e) {
      if (e.target.closest && e.target.closest('li')) e.preventDefault();
    });
    var label = sel.closest ? sel.closest('label') : null;
    if (!label && sel.id) label = document.querySelector('label[for="' + sel.id + '"]');
    if (label) {
      label.addEventListener('pointerdown', preparePicker, true);
      label.addEventListener('touchstart', preparePicker, { capture: true, passive: true });
      label.classList.add('pcmp-combo-label');
      var labelText = label.querySelector(':scope > span');
      if (labelText) {
        labelText.classList.add('pcmp-combo-label-text');
        if (!labelText.id) labelText.id = sel.id + '-combo-label';
        inp.setAttribute('aria-labelledby', labelText.id);
      }
      label.addEventListener('selectstart', function (e) {
        if (isTouch() && labelText && labelText.contains(e.target)) e.preventDefault();
      });
      label.addEventListener('click', function (e) {
        if (!isTouch() || !labelText || !labelText.contains(e.target)) return;
        e.preventDefault();
        if (document.activeElement !== inp) inp.focus({ preventScroll: true });
      });
      label.addEventListener('pointerdown', function (e) {
        if ((e.pointerType === 'touch' || e.pointerType === 'pen') && labelText && labelText.contains(e.target) && e.cancelable) e.preventDefault();
      });
    }
    inp.addEventListener('blur', function () {
      if (switchingMode) return;
      setTimeout(function () {
        if (isTouch() && document.activeElement === inp) return; /* the user reopened this field */
        if (!ul.hidden && !isClosing() && items.length && inp.value.trim()) {
          var qn = normStr(inp.value);
          var cur = sel.options[sel.selectedIndex];
          if (!cur || normStr(cur.textContent) !== qn) pickValue(items[0].value);
        } else if (!isClosing()) {
          if (!airportLastTouch) syncFromSelect();
          else if (inp.value !== (sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].textContent : '')) syncFromSelect();
        }
        if (isClosing()) return;
        closeList();
      }, 140);
    });
    sel.addEventListener('change', syncFromSelect);
    /* p13: commit a typed airport right away (the blur handler waits 140 ms, so clicking « Calculate » straight
       after typing used the previous airport, e.g. the default arrival CDG -> transatlantic results on a US domestic trip) */
    inp._pccCommit = function () {
      var cur = sel.options[sel.selectedIndex];
      var typed = inp.value.trim();
      if (!typed) { syncFromSelect(); return; }
      if (cur && normStr(cur.textContent) === normStr(typed)) return;
      var opts = allOptions(), best = null, bs = 0;
      for (var i = 0; i < opts.length; i++) {
        if (normStr(opts[i].text) === normStr(typed)) { best = opts[i]; break; }
        var sc = airportSearchScore(opts[i].value, opts[i].text, typed);
        if (sc > bs) { bs = sc; best = opts[i]; }
      }
      if (best && sel.value !== best.value) { sel.value = best.value; sel.dispatchEvent(new Event('change', { bubbles: true })); }
      syncFromSelect(); closeList();
    };
    syncFromSelect();
    return wrap;
  }

  /* ---- FX conversion to USD (real dated rates from assets/data/pcc-fx-rates.json) ---- */
  var FX = null;
  function setFx(j) { FX = j && j.per_usd ? j : null; }
  function fxDate(lang) { if (!FX) return ''; var d = FX.date.split('-'); return lang === 'ja' ? d[0] + '/' + d[1] + '/' + d[2] : lang === 'en' ? d[1] + '/' + d[2] + '/' + d[0] : d[2] + '/' + d[1] + '/' + d[0]; }
  function fxSrc() { if (!FX || !FX.sources) return ''; return Object.keys(FX.sources).map(function (k) { return FX.sources[k].name; }).join(' · '); }
  var SYM = { EUR: '€', GBP: '£', JPY: '¥', KRW: '₩' };
  function origTxt(lo, hi, cur) { var f = function (n) { return String(Math.round(n * 100) / 100).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }; return (lo === hi ? f(lo) : f(lo) + '–' + f(hi)) + ' ' + (SYM[cur] || cur); }
  function rate(cur) { return FX && FX.per_usd[cur] && FX.per_usd[cur].rate > 0 ? FX.per_usd[cur].rate : null; }
  function conv(lo, hi, cur) { var r = rate(cur); if (!r) return null; return [Math.round(lo / r), Math.round(hi / r)]; }
  function parseFee(z, legs) {
    if (!z || z.state !== 'verified') return null;
    var cur = String(z.currency || ''), lo = z.amount != null ? z.amount : z.min, hi = z.amount != null ? z.amount : z.max;
    if (lo == null) return null;
    if (hi == null) hi = lo;
    var parts = cur.split('/').filter(Boolean), isUsd = /(^|\/)USD(\/|$)/.test(cur) || !cur;
    if (z.businessRule) return null;
    if (isUsd) return { usd: [lo * legs, hi * legs], min: !!z.from, orig: '' };
    if (parts.length !== 1) return null;
    var c = conv(lo, hi, parts[0]); if (!c) return null;
    return { usd: [c[0] * legs, c[1] * legs], min: !!z.from, orig: origTxt(lo * legs, hi * legs, parts[0]) };
  }
  function parseText(txt) {
    var m = /\b([A-Z]{3})\s?([\d][\d,.\s]*)/.exec(String(txt || '')) || /([\d][\d,.\s]*)\s?([A-Z]{3})\b/.exec(String(txt || '')); if (!m) return null;
    var cur = /^[A-Z]/.test(m[1]) ? m[1] : m[2], num = /^[A-Z]/.test(m[1]) ? m[2] : m[1];
    num = Number(String(num).replace(/[,\s]/g, '')); if (!num || cur === 'USD') return null;
    var c = conv(num, num, cur); return c ? { usd: c, orig: origTxt(num, num, cur) } : null;
  }

  /* ---- Column totals (NO hotel, NO taxi, vet estimates excluded from official subtotal) ---- */
  function totals(c) {
    var offMin = false, offAnyText = '', off = [0, 0], est = [0, 0], offUnk = false, estUnk = false, offAny = false, estAny = false;
    if (c.fee) {
      if (c.fee.usd) { add(off, c.fee.usd); offAny = true; if (c.fee.min) offMin = true; }
      else if (c.fee.state === 'verified' && c.fee.text) { offAnyText = c.fee.text; offAny = true; }
      else offUnk = true;
    }
    var offX = offAnyText ? [offAnyText] : [];
    (c.admin || []).forEach(function (x) {
      if (x.usd) { add(off, x.usd); offAny = true; }
      else if (x.free) offAny = true;
      else if (x.addText) { offX.push(x.addText); offAny = true; }
      else if (!x.info) offUnk = true;
    });
    (c.vet || []).forEach(function (x) {
      if (x.usd) { add(est, x.usd); estAny = true; }
      else estUnk = true;
    });
    if (!(c.vet || []).length) estUnk = true;
    var tk = c.ticket && c.ticket.kind === 'ok' && c.ticket.price > 0 ? c.ticket.price : null;
    var tot = [off[0] + est[0] + (tk || 0), off[1] + est[1] + (tk || 0)];
    return { offMin: offMin, offX: offX, off: off, est: est, offUnk: offUnk, estUnk: estUnk, offAny: offAny, estAny: estAny, tk: tk, tot: tot };
  }

  function lines(M, list, tagCls, tagText, naText) {
    var T = lab(M.lang);
    if (!list || !list.length) return '<p class="pcmp-na">' + esc(naText) + '</p>';
    return '<ul class="pcmp-l">' + list.map(function (x) {
      var val = x.html ? x.html : x.free ? esc(T.free) : x.usd ? esc(M.rng(x.usd[0], x.usd[1])) : x.text ? esc(x.text) : '<span class="pcmp-unk">' + esc(x.na || T.nv) + '</span>';
      if (typeof x.sgSchedule === 'string') {
        return '<li class="pcmp-sgq" data-sg-schedule="' + esc(x.sgSchedule) + '"><b class="pcmp-sgq-title">' + esc(x.label).replace(/\b(AVS|AQC)\b/g, '<span translate="no">$1</span>') + '</b> <span class="pcmp-lv">' + val + '</span>' +
          (x.src ? ' <a class="pcmp-src" href="' + esc(x.src) + '" target="_blank" rel="noopener">' + esc(M.srcLabel || T.src) + ' ↗</a>' : '') + '</li>';
      }
      return '<li>' + '<span class="pcmp-ll">' + esc(x.label) + '</span> <span class="pcmp-lv">' + val + '</span>' +
        (x.note ? '<small class="pcmp-sub">' + esc(x.note) + '</small>' : '') +
        (x.usd && x.orig ? '<small class="pcmp-sub pcmp-orig">(' + esc(x.orig) + ')</small>' : '') +
        (x.src ? ' <a class="pcmp-src" href="' + esc(x.src) + '" target="_blank" rel="noopener">' + esc(M.srcLabel || T.src) + ' ↗</a>' : '') + '</li>';
    }).join('') + '</ul>';
  }

  function selectHtml(M, colIdx, curSlug) {
    var T = lab(M.lang), groups = {};
    (M.options || []).forEach(function (o) { (groups[o.group] = groups[o.group] || []).push(o); });
    var order = M.groupOrder || ['direct', 'unconf', 'check'];
    var out = '<select class="pcmp-sel" data-col="' + colIdx + '" aria-label="' + esc(fill(T.col, { n: colIdx + 1 })) + '">';
    order.forEach(function (g) {
      var arr = groups[g]; if (!arr || !arr.length) return;
      out += '<optgroup label="' + esc((M.groupLabels && M.groupLabels[g]) || g) + '">';
      arr.forEach(function (o) {
        out += '<option value="' + esc(o.slug) + '"' + (o.slug === curSlug ? ' selected' : '') + '>' + esc(o.label) + '</option>';
      });
      out += '</optgroup>';
    });
    return out + '</select>';
  }

  function headCell(M, c, i) {
    var T = lab(M.lang), h = c.head || {};
    var nameHtml = '<span translate="no">' + esc(c.name) + (h.iata ? ' (' + esc(h.iata) + ')' : '') + '</span>';
    var title = h.url ? '<a class="pcmp-name" href="' + esc(h.url) + '">' + nameHtml + '</a>' : '<span class="pcmp-name">' + nameHtml + '</span>';
    /* 01/01/2027 (Marc, Ignav live search): real nonstop / stops from the live itinerary replace « route not confirmed » */
    var route = (!M.pro && h.confirmedFare && h.liveRoute ? confirmedFareLabel(M, h) : !M.pro && h.nearbyDirect ? b('ok', nearbyDirectLabel(M, h.nearbyDirect)) : h.liveRoute ? (h.liveRoute.nonstop ? b('ok', T.lv_nonstop || T.direct) : b('ok', fill(h.liveRoute.stops === 1 ? (T.lv_stop1 || '1 stop') : (T.lv_stops || '{n} stops'), { n: h.liveRoute.stops }) + (h.liveRoute.via && h.liveRoute.via.length && T.lv_via ? ' ' + fill(T.lv_via, { v: h.liveRoute.via.join(', ') }) : ''))) : (h.direct ? b('ok', T.direct) : imp(T.unconf)));
    var over = h.overWeight ? '<div class="pcmp-crit-hl pcmp-crit-sm">' + esc(h.overReason || T.over_s) + '</div>' : '';
    var sel = ''; /* p13 */
    return '<div class="pcmp-head">' + sel + '<div class="pcmp-title">' + title + '</div><div class="pcmp-tags">' + route + '</div>' + over + '</div>';
  }

  /* 01/01/2027 08:01 (Marc): cached fare details as one discreet plain-text line. */
  var CACHE_LBL = {
    en: { exact: 'exact dates', approx: 'nearby dates', from: 'departure {a}', to: 'arrival {a}', seen: 'checked on {d}', direct: 'Direct flight ({a})' },
    fr: { exact: 'dates exactes', approx: 'dates proches', from: 'départ {a}', to: 'arrivée {a}', seen: 'relevé le {d}', direct: 'Vol direct ({a})' },
    de: { exact: 'genaue Daten', approx: 'nahe Daten', from: 'Abflug {a}', to: 'Ankunft {a}', seen: 'erfasst am {d}', direct: 'Direktflug ({a})' },
    es: { exact: 'fechas exactas', approx: 'fechas cercanas', from: 'salida {a}', to: 'llegada {a}', seen: 'consultado el {d}', direct: 'Vuelo directo ({a})' },
    it: { exact: 'date esatte', approx: 'date vicine', from: 'partenza {a}', to: 'arrivo {a}', seen: 'rilevato il {d}', direct: 'Volo diretto ({a})' },
    ja: { exact: '指定日程', approx: '近い日程', from: '{a}発', to: '{a}着', seen: '{d}確認', direct: '直行便（{a}）' },
    ko: { exact: '선택한 날짜', approx: '가까운 날짜', from: '{a} 출발', to: '{a} 도착', seen: '{d} 확인', direct: '직항 ({a})' }
  };
  function cacheNote(M, k) {
    var L0 = CACHE_LBL[M.lang] || CACHE_LBL.en;
    var p = [k.exactDates ? L0.exact : L0.approx];
    if (k.nearbyAirport) {
      if (k.nearbyFrom && k.fareFrom) p.push(fill(L0.from, { a: k.fareFrom }));
      if (k.nearbyTo && k.fareTo) p.push(fill(L0.to, { a: k.fareTo }));
      if (!k.nearbyFrom && !k.nearbyTo && k.fareAirports) p.push(k.fareAirports);
    }
    if (k.seenDM) p.push(fill(L0.seen, { d: k.seenDM }));
    return '<span class="pcmp-cache-note">' + esc(p.join(' · ')) + '</span>';
  }
  function nearbyDirectLabel(M, n) {
    var L0 = CACHE_LBL[M.lang] || CACHE_LBL.en, p = [];
    if (n.from) p.push(fill(L0.from, { a: n.from }));
    if (n.to) p.push(fill(L0.to, { a: n.to }));
    return fill(L0.direct, { a: p.join(' · ') });
  }
  var CONNECTING_LBL = {"en": "Connecting flight", "fr": "Avec escale", "de": "Mit Zwischenstopp", "es": "Con escala", "it": "Con scalo", "ja": "乗り継ぎあり", "ko": "경유"};
  /* 02/01/2027 (Marc 16:19): stops shown per leg when outbound and return differ (same wording as « Airlines for this pet »). */
  var LEG_LBL = {
    en: { out: 'Outbound: ', ret: 'Return: ', direct: 'direct flight' },
    fr: { out: 'Aller : ', ret: 'Retour : ', direct: 'vol direct' },
    de: { out: 'Hinflug: ', ret: 'Rückflug: ', direct: 'Direktflug' },
    es: { out: 'Ida: ', ret: 'Vuelta: ', direct: 'vuelo directo' },
    it: { out: 'Andata: ', ret: 'Ritorno: ', direct: 'volo diretto' },
    ja: { out: '往路：', ret: '復路：', direct: '直行便' },
    ko: { out: '가는 편: ', ret: '오는 편: ', direct: '직항' }
  };
  function confirmedFareLabel(M, h) {
    var T = lab(M.lang), r = h.liveRoute, L0 = CACHE_LBL[M.lang] || CACHE_LBL.en;
    if (r.nonstop) return b('ok', h.nearbyDirect ? nearbyDirectLabel(M, h.nearbyDirect) : (T.lv_nonstop || T.direct));
    var txt;
    if (r.legs && r.legs.out && r.legs.in) {
      var lg = r.legs, G = LEG_LBL[M.lang] || LEG_LBL.en;
      var so = lg.out.stops, si = lg.in.stops, vo = lg.out.via || [], vi = lg.in.via || [];
      if (so !== si || vo.join(',') !== vi.join(',')) {
        var legTxt = function (n, v) {
          if (n === 0) return G.direct;
          var k = (n == null || n < 1) ? (CONNECTING_LBL[M.lang] || CONNECTING_LBL.en) : fill(n === 1 ? (T.lv_stop1 || '1 stop') : (T.lv_stops || '{n} stops'), { n: n });
          if (v.length && T.lv_via && n !== 0) k += ' ' + fill(T.lv_via, { v: v.join(', ') });
          return k;
        };
        return b('ok', G.out + legTxt(so, vo) + ' · ' + G.ret + legTxt(si, vi));
      }
    }
    if (r.stops > 0 && (r.via && r.via.length || !(r.diffFrom || r.diffTo))) {
      txt = fill(r.stops === 1 ? (T.lv_stop1 || '1 stop') : (T.lv_stops || '{n} stops'), { n: r.stops });
      if (r.via && r.via.length && T.lv_via) txt += ' ' + fill(T.lv_via, { v: r.via.join(', ') });
    } else if (r.stops > 0) {
      txt = fill(r.stops === 1 ? (T.lv_stop1 || '1 stop') : (T.lv_stops || '{n} stops'), { n: r.stops });
    } else {
      txt = CONNECTING_LBL[M.lang] || CONNECTING_LBL.en;
      var ap = [];
      if (r.diffFrom && r.from) ap.push(fill(L0.from, { a: r.from }));
      if (r.diffTo && r.to) ap.push(fill(L0.to, { a: r.to }));
      if (ap.length) txt += ' · ' + ap.join(' · ');
    }
    return b('ok', txt);
  }

  function cardTimes(k, T) {
    var tm = [];
    if (k.outTimes && T.lv_out) tm.push(esc(T.lv_out) + ' ' + esc(k.outTimes));
    if (k.inTimes && T.lv_in) tm.push(esc(T.lv_in) + ' ' + esc(k.inTimes));
    return tm.length ? '<small class="pcmp-lv-tm">' + tm.join(' · ') + '</small>' : '';
  }

  function ticketCell(M, c) {
    var T = lab(M.lang), k = c.ticket || { kind: 'none' };
    var clsKey = 'cls_' + (k.cls || M.cls || 'economy');
    var clsPill = '<span class="pcmp-cls-pill">' + esc(T[clsKey] || k.cls || 'Economy') + '</span>';
    var ctaLabel = M.pro ? T.cta_gf : T.cta_av;
    var ctaHtml = k.url ? '<a class="pcmp-cta" href="' + esc(k.url) + '" target="_blank" rel="noopener sponsored" title="' + esc(T.newtab) + '">' + esc(ctaLabel) + ' ↗</a>' : '';

    if (k.kind === 'loading') return '<div class="pcmp-tk">' + clsPill + '<p class="pcmp-na">' + esc(T.tk_loading) + '</p></div>';
    if (k.kind === 'no_class') return '<div class="pcmp-tk">' + clsPill + '<p class="pcmp-na is-warn">' + esc(fill(T.tk_noclass, { cls: T[clsKey] || k.cls || '' })) + '</p>' + ctaHtml + '</div>';
    if (k.kind === 'unconfigured') return '<div class="pcmp-tk">' + clsPill + '<p class="pcmp-na">' + esc(T.tk_unconf) + '</p>' + ctaHtml + '</div>';
    if (k.kind === 'busy') return '<div class="pcmp-tk">' + clsPill + '<p class="pcmp-na">' + esc(T.tk_busy) + '</p>' + ctaHtml + '</div>';
    if (k.kind !== 'ok' || !k.price) {
      /* 01/01/2027 (Marc): desktop ticket cell, same honest fallback as the row layout */
      var liveUrlD = k.url || (!M.pro && M.dep && M.arr ? aviasalesUrl(M.dep, M.arr, M.date, M.retdate) : '');
      if (!M.pro && T.tk_live && k.kind !== 'unconfigured' && k.kind !== 'busy' && liveUrlD) return '<div class="pcmp-tk">' + clsPill + '<a class="pcmp-cta pcmp-cta2 pcmp-live" href="' + esc(liveUrlD) + '" target="_blank" rel="noopener sponsored" title="' + esc(T.newtab) + '">' + esc(T.tk_live) + ' ↗</a></div>';
      return '<div class="pcmp-tk">' + clsPill + '<p class="pcmp-na">' + esc(T.tk_none) + '</p>' + ctaHtml + '</div>';
    }
    if (k.live && !M.pro) {
      var prD = k.currency && k.currency !== 'USD' ? (Math.round(k.price) + ' ' + k.currency) : M.money(k.price);
      var partsD = String(T.lv_from || 'From {p}').split('{p}');
      var preD = (partsD[0] || '').trim() || (partsD[1] || '').trim();
      var tmD = [];
      if (k.outTimes && T.lv_out) tmD.push(esc(T.lv_out) + ' ' + esc(k.outTimes));
      if (k.inTimes && T.lv_in) tmD.push(esc(T.lv_in) + ' ' + esc(k.inTimes));
      return '<div class="pcmp-tk pcmp-lv">' + clsPill + '<b class="pcmp-price">' + esc(prD) + '</b> ' + (preD ? '<span class="pcmp-b pcmp-lv-from">' + esc(preD) + '</span>' : '') +
        (k.checkedHM && T.lv_checked ? '<span class="pcmp-tk-d pcmp-lv-ck">' + esc(fill(T.lv_checked, { t: k.checkedHM })) + '</span>' : '') +
        (tmD.length ? '<span class="pcmp-tk-d pcmp-lv-tm">' + tmD.join(' · ') + '</span>' : '') + '</div>';
    }
    /* 01/01/2027 (Marc): cached prices as dated estimates, desktop cell */
    var dateBadge;
    if (!M.pro) dateBadge = cacheNote(M, k);
    else dateBadge = k.exactDates ? b('ok', T.exact_b) : imp(T.approx_b);
    var datesLine = k.flightDate ? '<span class="pcmp-tk-d">' + esc(fill(T.flight, { d: k.flightDate })) + '</span>' : '';
    var seenLine = k.seenDate ? '<span class="pcmp-tk-d">' + esc(fill(T.seen, { d: k.seenDate })) + '</span>' : '';
    var srcLine = '<span class="pcmp-tk-s">' + esc(T.taxes) + ' · <span translate="no">' + esc(k.source || (M.pro ? 'Google Flights' : 'Aviasales')) + '</span> · ' + esc(M.pro ? T.live_b : T.seen_b) + '</span>';
    return '<div class="pcmp-tk">' + clsPill + '<b class="pcmp-price">' + esc(M.money(k.price)) + '</b> ' + dateBadge +
      (datesLine ? '<div class="pcmp-tk-m">' + datesLine + (seenLine ? ' · ' + seenLine : '') + '</div>' : '') +
      '<div class="pcmp-tk-m">' + srcLine + '</div>' + ctaHtml + '</div>';
  }

  function feeCell(M, c) {
    var T = lab(M.lang), f = c.fee || {};
    var body = '';
    if (!M.pro && f.plannerDisplay) {
      var d = f.plannerDisplay;
      return '<div class="pcmp-fee plfee">' +
        '<b class="plfee-one' + (d.known ? '' : ' plfee-unknown') + '">' + esc(d.oneWay) + '</b>' +
        '<small class="plfee-round">' + esc(d.roundTrip) + '</small>' +
        (d.note ? '<small class="plfee-note">' + esc(d.note) + '</small>' : '') +
        (d.source ? '<a class="pcmp-src pcmp-fee-source plfee-source" href="' + esc(d.source) + '" target="_blank" rel="noopener">' + esc(d.sourceLabel) + ' ↗</a>' : '<span class="plfee-source plfee-none">—</span>') +
        '</div>';
    }
    if (f.usd) {
      var v = M.rng(f.usd[0], f.usd[1]);
      body = '<b class="pcmp-price-sm">' + esc(f.min ? fill(T.from_v, { v: v }) : v) + '</b>' +
        (f.orig ? '<small class="pcmp-sub pcmp-orig">(' + esc(f.orig) + ')</small>' : '') +
        (f.rt ? '<small class="pcmp-sub">' + esc(T.rt) + '</small>' : '');
    } else if (f.state === 'verified' && f.text) {
      body = '<b class="pcmp-price-sm">' + esc(f.text) + '</b>' + (f.rt ? '<small class="pcmp-sub">' + esc(T.rt) + '</small>' : '');
    } else {
      body = b('np', f.text || T.np);
    }
    var src = f.src ? ' <a class="pcmp-src' + (!M.pro && f.showSource ? ' pcmp-fee-source' : '') + '" href="' + esc(f.src) + '" target="_blank" rel="noopener">' + esc(M.srcLabel || T.src) + ' ↗</a>' : '';
    return '<div class="pcmp-fee">' + body + (f.note ? '<small class="pcmp-sub">' + esc(f.note) + '</small>' : '') + src + '</div>';
  }

  function cabinCell(M, c) {
    var T = lab(M.lang), cb = c.cabin || {}, h = c.head || {};
    var parts = [];
    // Show ONLY what is allowed for this airline (concise, scannable)
    if (cb.allowed && cb.allowed.length) {
      var IW = impWords();
      parts.push('<ul class="pcmp-allow">' + cb.allowed.map(function (a) {
        var isImp = IW.some(function (w) { return String(a).indexOf(w) === 0; });
        return '<li' + (isImp ? ' class="is-imp"' : '') + '>' + (isImp ? imp(a) : esc(a)) + '</li>';
      }).join('') + '</ul>');
    } else if (h.accText) {
      parts.push('<p class="pcmp-allow-one">' + b(h.accCls || 'ok', h.accText) + (h.weight ? ' <small class="pcmp-wt">' + esc(h.weight) + '</small>' : '') + '</p>');
    }
    if (c.modeExact === 'service') {
      parts = ['<div class="pcmp-mode pcmp-mode-service">' + (cb.allowed && cb.allowed.length ? '<span class="pcmp-mb">' + esc(cb.allowed[0]) + '</span>' : '') + sdBudgetDetail(M, c) + '</div>'];
    }
    // Critical clauses in RED wide highlighter (e.g. "Pas de soute", "Uniquement en soute", United First seat restrictions)
    (cb.critical || []).forEach(function (cr) {
      if (!cr) return;
      if (typeof cr === 'string') parts.push('<div class="pcmp-crit-hl">' + esc(cr) + '</div>');
      else parts.push('<div class="pcmp-crit-hl">' + (cr.label ? '<b>' + esc(cr.label) + '</b> ' : '') + (cr.noTranslate ? '<span translate="no">' + esc(cr.text) + '</span>' : esc(cr.text)) + '</div>');
    });
    if (h.url) {
      parts.push('<a class="pcmp-more-link" href="' + esc(h.url) + '">' + esc(T.details) + '</a>');
    }
    return '<div class="pcmp-cabin">' + parts.join('') + '</div>';
  }

  function row(cls, labelHtml, cells) {
    return '<tr class="' + cls + '"><th scope="row">' + labelHtml + '</th>' + cells.map(function (x, i) { return '<td class="pcmp-c pcmp-c' + (i % 6 + 1) + '">' + x + '</td>'; }).join('') + '</tr>';
  }


  /* 19/12/2026 p7 (Marc via Manager, ask-z4ezjd): PC = horizontal rows (1 row = 1 airline, Google Flights / Kayak style),
     mobile = compact stacked cards (1 card = 1 airline). Same data, same totals as the former vertical columns. */
  /* 19/12/2026 p9 (Marc, ask-y7ses2): functional colours - green only for allowed (cabin / hold), amber for cargo / partner only or to verify, red for refused */
  var MBK = null;
  function mbKind(txt) {
    if (!MBK) { MBK = { cargo: [], check: [], no: [] }; Object.keys(L).forEach(function (lg) { var t = L[lg]; if (t.cargo) MBK.cargo.push(t.cargo); if (t.acc_check) MBK.check.push(t.acc_check); if (t.no_hold) MBK.no.push(t.no_hold); if (t.crit_no_hold) MBK.no.push(t.crit_no_hold); }); }
    var x = String(txt || '').trim();
    if (MBK.cargo.some(function (w) { return x.indexOf(w) === 0; })) return ' is-cargo';
    if (MBK.no.some(function (w) { return x.indexOf(w) === 0; })) return ' is-no';
    if (MBK.check.some(function (w) { return x.indexOf(w) === 0; })) return ' is-check';
    return '';
  }
  /* 01/01/2027 09:23 (Marc): every ticket card (public planner + Pet Desk Pro, all modes) shows an
     « Assistance dog » badge next to Cabin / Hold when pcc-service-dogs.json says the airline accepts trained service dogs;
     « Assistance dog: to be confirmed » when not verified. Nothing when refused or airline ceased. */
  var SDX_C = null, SDTR_C = {};
  /* 01/01/2027 (Marc): assistance-dog budget — notice and forms from the service-dog dataset */
  var SD_BUDGET = {
  "en": {
    "scope": "1 person + 1 assistance dog · round-trip",
    "generic": "Notify each airline in advance and provide its forms (see each ticket)",
    "notify": "Notify the airline: ",
    "unknown": "Notice period: check with the airline",
    "forms": "Forms / documents: ",
    "formsUnknown": "Forms: check with the airline",
    "noTicket": "Check with the airline which notice period and forms apply."
  },
  "fr": {
    "scope": "1 personne + 1 chien d’assistance · aller-retour",
    "generic": "Prévenir chaque compagnie à l’avance et fournir ses formulaires (voir chaque billet)",
    "notify": "Prévenir la compagnie : ",
    "unknown": "Préavis : à vérifier auprès de la compagnie",
    "forms": "Formulaires / documents : ",
    "formsUnknown": "Formulaires : à vérifier auprès de la compagnie",
    "noTicket": "Vérifier auprès de la compagnie le préavis et les formulaires applicables."
  },
  "es": {
    "scope": "1 persona + 1 perro de asistencia · ida y vuelta",
    "generic": "Avise con antelación a cada aerolínea y presente sus formularios (véase cada billete)",
    "notify": "Avise a la aerolínea: ",
    "unknown": "Aviso previo: confirmar con la aerolínea",
    "forms": "Formularios / documentos: ",
    "formsUnknown": "Formularios: confirmar con la aerolínea",
    "noTicket": "Consulte con la aerolínea el aviso previo y los formularios aplicables."
  },
  "de": {
    "scope": "1 Person + 1 Assistenzhund · Hin- und Rückflug",
    "generic": "Jede Fluggesellschaft vorab informieren und ihre Formulare einreichen (siehe jeweiliges Ticket)",
    "notify": "Fluggesellschaft informieren: ",
    "unknown": "Anmeldefrist: bei der Fluggesellschaft zu prüfen",
    "forms": "Formulare / Dokumente: ",
    "formsUnknown": "Formulare: bei der Fluggesellschaft zu prüfen",
    "noTicket": "Prüfen Sie bei der Fluggesellschaft, welche Anmeldefrist und Formulare gelten."
  },
  "it": {
    "scope": "1 persona + 1 cane da assistenza · andata e ritorno",
    "generic": "Avvisare in anticipo ogni compagnia e fornire i suoi moduli (vedi ogni biglietto)",
    "notify": "Avvisare la compagnia: ",
    "unknown": "Preavviso: da verificare con la compagnia",
    "forms": "Moduli / documenti: ",
    "formsUnknown": "Moduli: da verificare con la compagnia",
    "noTicket": "Verificare con la compagnia il preavviso e i moduli applicabili."
  },
  "ja": {
    "scope": "大人1名 + 補助犬1匹 · 往復",
    "generic": "各航空会社に事前に連絡し、必要な書類を提出してください（各チケットを参照）",
    "notify": "航空会社への連絡：",
    "unknown": "事前通知：航空会社へ要確認",
    "forms": "書類：",
    "formsUnknown": "書類：航空会社へ要確認",
    "noTicket": "適用される事前通知の期限と書類を航空会社に確認してください。"
  },
  "ko": {
    "scope": "성인 1명 + 보조견 1마리 · 왕복 기준",
    "generic": "각 항공사에 사전에 알리고 해당 서류를 제출하세요 (각 항공권 참조)",
    "notify": "항공사에 알리기: ",
    "unknown": "사전 통보: 항공사에 확인 필요",
    "forms": "서류: ",
    "formsUnknown": "서류: 항공사에 확인 필요",
    "noTicket": "적용되는 사전 통보 기한과 서류는 항공사에 확인하세요."
  }
};
  var SD_OFFICIAL = ['US DOT Service Animal Relief Attestation Form','US DOT Service Animal Air Transportation Form','US DOT Relief Attestation Form','CDC Dog Import Form'];
  function sdBudgetL(lang) { lang = String(lang || 'en').slice(0, 2); return SD_BUDGET[lang] || SD_BUDGET.en; }
  function sdIsService(M) {
    return !!M && (M.serviceDog === true || (M.cols || []).some(function (c) { return c && c.modeExact === 'service'; }));
  }
  function sdScope(M) { return sdIsService(M) ? sdBudgetL(M.lang).scope : lab(M.lang).scope; }
  function sdRich(v) {
    return String(v || '').split(/(\[\[.*?\]\])/g).map(function (part) {
      if (part.slice(0, 2) === '[[' && part.slice(-2) === ']]') return '<span translate="no">' + esc(part.slice(2, -2)) + '</span>';
      return esc(part);
    }).join('');
  }
  function sdBudgetDetail(M, c) {
    var lang = String(M.lang || 'en').slice(0, 2), B = sdBudgetL(lang);
    var own = Object.prototype.hasOwnProperty.call(c, 'sdRec');
    var r = own ? c.sdRec : (SDX_C && SDX_C[c.slug]);
    var tr = (own && c.sdTr) || SDTR_C || {};
    function val(v) {
      v = String(v);
      if (lang === 'en') {
        SD_OFFICIAL.forEach(function (name, i) { if (v.indexOf('[[') < 0 || v.indexOf('@SD') >= 0) v = v.split(name).join('@SD' + i + '@'); });
        SD_OFFICIAL.forEach(function (name, i) { v = v.split('@SD' + i + '@').join('[[' + name + ']]'); });
        return sdRich(v);
      }
      var z = tr[lang] && tr[lang][v];
      if (z == null && SDTR_C[lang]) z = SDTR_C[lang][v];
      return z != null ? sdRich(z) : null;
    }
    var known = r && r.status === 'verified' && r.accepts_service_dogs === true && !r.ceased_operations;
    var n = known && r.advance_notice ? String(r.advance_notice) : '';
    var unknown = !known || !n || n.indexOf('non_verifie') >= 0 || n.indexOf('À vérifier') >= 0 || n.indexOf('non vérifié') >= 0;
    var nt = unknown ? null : val(n);
    var notice;
    if (nt == null) notice = esc(B.unknown);
    else if (/^[0-9]/.test(n)) notice = esc(B.notify) + nt;
    else notice = nt;
    var forms = known && Array.isArray(r.forms_required) ? r.forms_required.filter(Boolean) : [];
    var fh = forms.map(function (f) { var z = val(f); return z == null ? esc(B.formsUnknown) : '<span class="pcmp-sd-form">' + z + '</span>'; });
    var tail = forms.length ? esc(B.forms) + fh.join(' · ') : esc(B.formsUnknown);
    var pending = (!r && !own && !SDX_C) ? ' data-sd-pending="' + esc(c.slug || '') + '" data-sd-lang="' + esc(lang) + '"' : '';
    return '<div class="pcmp-sd-notice"' + pending + ' data-sd-airline="' + esc(c.slug || '') + '">' + notice + ' + ' + tail + '</div>';
  }
  var SD_FOOT = {
    en: 'Budget for 1 adult + 1 assistance dog. Vet fees are estimates and never enter the official subtotal. Confirm live prices and notify the airline in advance before booking.',
    fr: 'Budget pour 1 adulte + 1 chien d’assistance. Les estimations vétérinaires n’entrent jamais dans le sous-total officiel. Confirmez les tarifs et prévenez la compagnie à l’avance avant d’acheter.',
    es: 'Presupuesto para 1 adulto + 1 perro de asistencia. Las estimaciones veterinarias nunca entran en el subtotal oficial. Confirme las tarifas y avise a la aerolínea con antelación antes de reservar.',
    de: 'Budget für 1 Erwachsenen + 1 Assistenzhund. Tierarzt-Schätzungen fließen nie in die offizielle Zwischensumme ein. Bestätigen Sie die Preise und informieren Sie die Fluggesellschaft vor der Buchung.',
    it: 'Budget per 1 adulto + 1 cane da assistenza. Le stime veterinarie non entrano mai nel subtotale ufficiale. Confermi le tariffe e avvisi la compagnia in anticipo prima di prenotare.',
    ja: '大人1名＋補助犬1匹の予算。動物病院費用は目安であり公的小計には含まれません。予約前に料金を確認し、事前に航空会社へ連絡してください。',
    ko: '성인 1명 + 보조견 1마리 기준 예산입니다. 수의사 비용은 예상 금액이며 공식 소계에 포함되지 않습니다. 예약 전에 요금을 확인하고 항공사에 미리 알려 주십시오.'
  };
  function sdFooterNote(M) {
    if (!sdIsService(M)) return lab(M.lang).note;
    return SD_FOOT[String(M.lang || 'en').slice(0, 2)] || SD_FOOT.en;
  }
  function sdDeadlineNotice(lang, slug, rec, tr) {
    return '<div class="pcmp-crit-banner pcmp-sd-banner gen-sd-deadline" role="note">' +
      sdBudgetDetail({lang: lang}, {slug: slug || '', sdRec: rec || null, sdTr: tr || {}}) + '</div>';
  }
  function sdBanner(M) {
    var T = lab(M.lang);
    if (!sdIsService(M)) return '<div class="pcmp-crit-banner" role="note">' + esc(T.crit_book) + '</div>';
    var C = M.cols || [], B = sdBudgetL(M.lang);
    var inner = C.length === 1 ? sdBudgetDetail(M, C[0]) : esc(C.length ? B.generic : B.noTicket);
    return '<div class="pcmp-crit-banner pcmp-sd-banner" role="note">' + inner + '</div>';
  }
  /* Keep the identical ticket label at the top of the form consistent with the selected mode. */
  function sdFormScope() {
    var boxes = document.querySelectorAll('.p1-scope');
    if (!boxes.length) return;
    var gen = document.getElementById('gen-mode');
    var sel = document.querySelector('#pl2-mode button[aria-pressed="true"]');
    var service = gen && document.querySelector('main.gen') ? gen.value === 'service' : !!(sel && sel.getAttribute('data-v') === 'service');
    [].forEach.call(boxes, function (e) {
      var current = e.textContent;
      if (service) {
        var detected = Object.keys(SD_BUDGET).filter(function (k) { return (L[k] && L[k].scope === current) || SD_BUDGET[k].scope === current; })[0];
        if (!detected) return;
        var next = SD_BUDGET[detected].scope;
        if (current !== next) { e.setAttribute('data-sd-original', current); e.textContent = next; }
      } else if (e.getAttribute('data-sd-original') != null) {
        var orig = e.getAttribute('data-sd-original');
        if (Object.keys(SD_BUDGET).some(function (k) { return SD_BUDGET[k].scope === current; })) e.textContent = orig;
        e.removeAttribute('data-sd-original');
      }
    });
  }

  function sdBadgeHtml(slug, lang) {
    if (!SDX_C || !slug) return '';
    var r = SDX_C[slug];
    if (!r || r.ceased_operations) return '';
    var T = lab(lang || 'en');
    if (r.status === 'verified' && r.accepts_service_dogs === true)
      return '<span class="pcmp-mb pcmp-sd-badge" data-sd="yes">' + esc(T.sd_badge || 'Assistance dog') + '</span>';
    if (r.status !== 'verified')
      return '<span class="pcmp-mb pcmp-sd-badge is-check" data-sd="check">' + esc(T.sd_check || 'Assistance dog: to be confirmed') + '</span>';
    return '';
  }
  function sdCardLang(card) {
    var host = card.closest('[data-lang]');
    var l = host ? host.getAttribute('data-lang') : (document.documentElement.getAttribute('data-desk-lang') || (document.documentElement.lang || 'en'));
    l = String(l || 'en').slice(0, 2).toLowerCase();
    return l;
  }
  function sdDecorate() {
    if (!SDX_C) return;
    [].forEach.call(document.querySelectorAll('.pcmp-card[data-slug], tr.pcmp-arow[data-slug]'), function (card) {
      var box = card.querySelector('.pcmp-card-mode .pcmp-mode, .pcmp-td-mode .pcmp-mode') || card.querySelector('.pcmp-card-mode, .pcmp-td-mode');
      if (!box || box.querySelector('.pcmp-sd-badge')) return;
      var h = sdBadgeHtml(card.getAttribute('data-slug'), sdCardLang(card));
      if (!h) return;
      var anchorEl = box.querySelector('.pcmp-mode-exact');
      if (anchorEl && anchorEl.textContent.trim() && h.indexOf('data-sd="yes"') > -1 && anchorEl.textContent.indexOf(lab(sdCardLang(card)).sd_badge || 'Assistance dog') > -1) return; /* service mode already labels the card */
      if (anchorEl) anchorEl.insertAdjacentHTML('afterend', ' ' + h); else box.insertAdjacentHTML('afterbegin', h + ' ');
    });
  }
  try {
    fetch('/assets/data/pcc-service-dogs.json?v=20270102ana1', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !Array.isArray(j.airlines)) return;
      SDTR_C = j.translations || {};
      SDX_C = {}; j.airlines.forEach(function (a) { SDX_C[a.slug] = a; });
      window.PCC_SERVICE_DOGS_MAP = SDX_C;
      [].forEach.call(document.querySelectorAll('[data-sd-pending]'), function (e) {
        e.outerHTML = sdBudgetDetail({lang:e.getAttribute('data-sd-lang')}, {slug:e.getAttribute('data-sd-pending')});
      });
      sdDecorate();
      try { document.dispatchEvent(new CustomEvent('pcc-service-dogs-loaded')); } catch (e) {}
    }).catch(function () {});
  } catch (e) {}
  document.addEventListener('change', function () { setTimeout(sdFormScope, 0); });
  document.addEventListener('click', function () { setTimeout(sdFormScope, 0); });
  if (window.MutationObserver) {
    var sdObs = new MutationObserver(function () { sdDecorate(); sdFormScope(); });
    var sdStart = function () { sdObs.observe(document.body, { childList: true, subtree: true }); sdDecorate(); sdFormScope(); };
    if (document.body) sdStart(); else document.addEventListener('DOMContentLoaded', sdStart);
  }

  function modeCell(M, c) {
    var T = lab(M.lang), cb = c.cabin || {}, h = c.head || {};
    var sdDedicated = c.modeExact === 'service' && Object.prototype.hasOwnProperty.call(c, 'sdRec');
    var allowedShown = sdDedicated ? (cb.allowed || []).slice(0, 1) : (cb.allowed || []);
    var badges = allowedShown.map(function (a) {
      var txt = String(a), tip = txt, k = txt.indexOf(' (');
      if (k > 0 && c.modeExact !== 'service') txt = txt.slice(0, k);
      if (c.modeExact === 'service') {
        var official = ['US DOT Service Animal Relief Attestation Form','US DOT Service Animal Air Transportation Form','US DOT Relief Attestation Form','CDC Dog Import Form'];
        var safe = esc(txt);
        official.forEach(function(name){ safe = safe.split(esc(name)).join('@@SD' + official.indexOf(name) + '@@'); });
        official.forEach(function(name,i){ safe = safe.split('@@SD' + i + '@@').join('<span translate="no">' + esc(name) + '</span>'); });
        return '<span class="pcmp-mb pcmp-sd-detail' + mbKind(txt) + '" title="' + esc(tip) + '">' + safe + '</span>';
      }
      return '<span class="pcmp-mb' + mbKind(txt) + '" title="' + esc(tip) + '">' + esc(txt) + '</span>';
    });
    if (!badges.length && h.accText) badges.push('<span class="pcmp-mb' + mbKind(String(h.accText)) + '">' + esc(h.accText) + '</span>');
    var crit = (cb.critical || []).filter(Boolean).map(function (cr) {
      var txt = typeof cr === 'string' ? cr : ((cr.label ? cr.label + ' ' : '') + (cr.text || ''));
      return '<span class="pcmp-mc' + (mbKind(txt) === ' is-no' ? ' is-no' : '') + '" title="' + esc(txt) + '">' + esc(txt) + '</span>';
    });
    if (h.overWeight) crit.unshift('<span class="pcmp-mc">' + esc(h.overReason || T.over_s) + '</span>');
    /* p14: exact transport mode (Cabin + Hold / Cabin only / Hold only) on the 0-fare table */
    var ex = (M.nofare || c.modeExact === 'service') && c.modeExact ? '<span class="pcmp-mode-exact">' + esc(T['m_' + c.modeExact] || '') + '</span>' : '';
    if (c.modeExact === 'service') {
      return '<div class="pcmp-mode pcmp-mode-service">' + ex + badges.join(' ') + sdBudgetDetail(M, c) + (crit.length ? '<span class="pcmp-mcrit">' + crit.join(M.pro ? ' · ' : ' ') + '</span>' : '') + '</div>';
    }
    return '<div class="pcmp-mode' + (c.modeExact === 'service' ? ' pcmp-mode-service' : '') + '">' + ex + badges.join(' ') + (crit.length ? '<span class="pcmp-mcrit">' + crit.join(M.pro ? ' · ' : ' ') + '</span>' : '') + '</div>';
  }
  function airCell(M, c, i) {
    var T = lab(M.lang), h = c.head || {};
    var nameHtml = '<span translate="no">' + esc(c.name) + (h.iata ? ' (' + esc(h.iata) + ')' : '') + '</span>';
    var title = h.url ? '<a class="pcmp-name" href="' + esc(h.url) + '">' + nameHtml + '</a>' : '<span class="pcmp-name">' + nameHtml + '</span>';
    /* 01/01/2027 (Marc, Ignav live search): real nonstop / stops from the live itinerary replace « route not confirmed » */
    var route = (!M.pro && h.confirmedFare && h.liveRoute ? confirmedFareLabel(M, h) : !M.pro && h.nearbyDirect ? b('ok', nearbyDirectLabel(M, h.nearbyDirect)) : h.liveRoute ? (h.liveRoute.nonstop ? b('ok', T.lv_nonstop || T.direct) : b('ok', fill(h.liveRoute.stops === 1 ? (T.lv_stop1 || '1 stop') : (T.lv_stops || '{n} stops'), { n: h.liveRoute.stops }) + (h.liveRoute.via && h.liveRoute.via.length && T.lv_via ? ' ' + fill(T.lv_via, { v: h.liveRoute.via.join(', ') }) : ''))) : (h.direct ? b('ok', T.direct) : imp(T.unconf)));
    var sel = ''; /* p13 (Marc, 19/12/2026): no airline selector, plain airline name / link */
    return '<div class="pcmp-air">' + '<div class="pcmp-title">' + title + '</div><div class="pcmp-tags">' + route + '</div>' + sel + '</div>';
  }
  /* p14 helpers: live Aviasales link + button, fees without ticket */
  function liveUrl(M, c) {
    var k = c.ticket || {}, url = M.pro ? '' : (k.url || '');
    if (!url) {
      var g = function (id) { var e = document.getElementById(id); return e ? String(e.value || '') : ''; };
      var from = M.pro ? g('gen-dep') : g('pl2-from'), arr = M.pro ? g('gen-arr') : g('pl2-arr');
      var dep = M.pro ? g('gen-date') : g('pl2-date'), ret = M.pro ? g('gen-retdate') : g('pl2-retdate');
      if (/^[A-Z]{3}$/.test(from) && /^[A-Z]{3}$/.test(arr)) url = M.pro ? googleFlightsUrl(from, arr, dep, ret, k.cls || M.cls) : aviasalesUrl(from, arr, dep, ret);
    }
    return url;
  }
  function nfBtn(M, c, cls) {
    var T = lab(M.lang), url = liveUrl(M, c);
    if (!url) return '';
    if (!M.pro && c.name && c.ticket && Object.prototype.hasOwnProperty.call(c.ticket, 'bookingUrl')) {
      if (c.ticket.bookingExact && c.ticket.bookingUrl) url = c.ticket.bookingUrl;
      return '<a class="pcmp-cta pcmp-cta2 pcmp-nf-cta pcmp-book' + (cls || '') + '" data-booking="' + (c.ticket.bookingExact ? 'ticket' : 'search') + '" href="' + esc(url) + '" target="_blank" rel="noopener sponsored" title="' +
        esc(bookingLabel(M, c, true) + ' · Aviasales · ' + T.newtab) + '">' + '<span class="pcmp-book-label">' + bookingLabel(M, c, false) + '&nbsp;↗</span> <span class="pcmp-book-via">' + bookingVia(M) + '</span></a>';
    }
    return '<a class="pcmp-cta pcmp-cta2 pcmp-nf-cta' + (cls || '') + '" href="' + esc(url) + '" target="_blank" rel="noopener sponsored" title="' + esc(T.nf_cta + ' · ' + T.newtab) + '">' + esc(T.nf_cta) + ' ↗</a>';
  }
  function feesSum(M, x) {
    var lo = x.off[0] + x.est[0], hi = x.off[1] + x.est[1];
    if (!(lo > 0 || hi > 0)) return '';
    return M.rng(lo, hi);
  }
  function tkCell(M, c) {
    var T = lab(M.lang), k = c.ticket || { kind: 'none' };
    var clsKey = 'cls_' + (k.cls || M.cls || 'economy');
    if (M.nofare && !M.pro) {
      var clsPill0 = '<span class="pcmp-cls-pill">' + esc(T[clsKey] || k.cls || 'Economy') + '</span>';
      return '<div class="pcmp-tk2 pcmp-nf-tk">' + clsPill0 + /* p16: single Aviasales CTA per row (action column only) */ '<span class="pcmp-na pcmp-nf-tkn">' + esc(T.nf_tk) + '</span></div>';
    }
    var clsPill = '<span class="pcmp-cls-pill">' + esc(T[clsKey] || k.cls || 'Economy') + '</span>';
    if (k.kind === 'loading') return '<div class="pcmp-tk2">' + clsPill + '<span class="pcmp-na">' + esc(T.tk_loading) + '</span></div>';
    if (k.kind === 'no_class') return '<div class="pcmp-tk2">' + clsPill + '<span class="pcmp-na is-warn">' + esc(fill(T.tk_noclass, { cls: T[clsKey] || k.cls || '' })) + '</span></div>';
    if (k.kind !== 'ok' || !k.price) {
      /* 01/01/2027 (Marc): public planner never says no price found; no cached price -> live-price link to the Aviasales search (exact dates, marker) */
      var liveUrl = k.url || (!M.pro && M.dep && M.arr ? aviasalesUrl(M.dep, M.arr, M.date, M.retdate) : '');
      if (!M.pro && T.tk_live && k.kind !== 'unconfigured' && k.kind !== 'busy' && liveUrl) return '<div class="pcmp-tk2">' + clsPill + '<a class="pcmp-cta pcmp-cta2 pcmp-live" href="' + esc(liveUrl) + '" target="_blank" rel="noopener sponsored" title="' + esc(T.newtab) + '">' + esc(T.tk_live) + ' ↗</a></div>';
      return '<div class="pcmp-tk2">' + clsPill + '<span class="pcmp-na">' + esc(k.kind === 'unconfigured' ? T.tk_unconf : k.kind === 'busy' ? T.tk_busy : T.tk_none) + '</span></div>';
    }
    /* 01/01/2027 (Marc, Ignav): live price on the exact dates, labelled « à partir de », with the check time « relevé à HH:MM » */
    if (k.live && !M.pro) {
      var pr = k.currency && k.currency !== 'USD' ? (Math.round(k.price) + ' ' + k.currency) : M.money(k.price);
      var parts = String(T.lv_from || 'From {p}').split('{p}');
      var pre = (parts[0] || '').trim() || (parts[1] || '').trim();
      var lb = pre ? '<span class="pcmp-b pcmp-lv-from">' + esc(pre) + '</span>' : '';
      var ck = k.checkedHM && T.lv_checked ? ' <span class="pcmp-lv-ck">' + esc(fill(T.lv_checked, { t: k.checkedHM })) + '</span>' : '';
      var tm = [];
      if (k.outTimes && T.lv_out) tm.push(esc(T.lv_out) + ' ' + esc(k.outTimes));
      if (k.inTimes && T.lv_in) tm.push(esc(T.lv_in) + ' ' + esc(k.inTimes));
      return '<div class="pcmp-tk2 pcmp-lv" title="' + esc(tip) + '">' + clsPill + '<b class="pcmp-price">' + esc(pr) + '</b> ' + lb + ck + (tm.length ? '<small class="pcmp-lv-tm">' + tm.join(' · ') + '</small>' : '') + '</div>';
    }
    var tip = [k.flightDate ? fill(T.flight, { d: k.flightDate }) : '', k.seenDate ? fill(T.seen, { d: k.seenDate }) : '', T.taxes + ' · ' + (k.source || (M.pro ? 'Google Flights' : 'Aviasales')) + ' · ' + (M.pro ? T.live_b : T.seen_b)].filter(Boolean).join(' · ');
    /* 01/01/2027 (Marc): public planner shows cached prices as dated estimates (estimate of DD/MM, exact or nearby dates) */
    var badge;
    if (!M.pro) badge = cacheNote(M, k);
    else badge = k.exactDates ? b('ok', T.exact_b) : imp(T.approx_b);
    if (!M.pro && k.exactDates) {
      var fromParts = String(T.lv_from || 'From {p}').split('{p}');
      var fromLabel = (fromParts[0] || '').trim() || (fromParts[1] || '').trim();
      var cachedPrice = k.currency && k.currency !== 'USD' ? (Math.round(k.price) + ' ' + k.currency) : M.money(k.price);
      return '<div class="pcmp-tk2 pcmp-lv pcmp-real-cache" title="' + esc(tip) + '">' + clsPill + '<b class="pcmp-price">' + esc(cachedPrice) + '</b> ' +
        (fromLabel ? '<span class="pcmp-b pcmp-lv-from">' + esc(fromLabel) + '</span> ' : '') + badge + '</div>';
    }
    return '<div class="pcmp-tk2" title="' + esc(tip) + '">' + clsPill + '<b class="pcmp-price">' + esc(M.money(k.price)) + '</b> ' + badge + '</div>';
  }
  function feeCell2(M, c) { return feeCell(M, c); }
  /* 01/01/2027 07:38 (Marc): vet estimates depend only on the departure country; name that country in every language. */
  var VET_LBL = {
  "en": [
    "Vet est. (departure: {c})",
    "Vet cost for departure from {c}: not verified"
  ],
  "fr": [
    "Véto estim. (départ {c})",
    "Coût véto au départ {from} : non vérifié"
  ],
  "es": [
    "Vet. estim. (salida: {c})",
    "Costo veterinario con salida de {c}: no verificado"
  ],
  "de": [
    "Tierarzt gesch. (Abflug: {c})",
    "Tierarztkosten bei Abflug aus {c}: nicht verifiziert"
  ],
  "it": [
    "Vet. stim. (partenza: {c})",
    "Costo veterinario (partenza: {c}): non verificato"
  ],
  "ja": [
    "動物病院（推定・{c}出発）",
    "{c}出発の動物病院費用：未確認"
  ],
  "ko": [
    "수의사 예상 ({c} 출발)",
    "{c} 출발 수의사 비용: 미확인"
  ]
};
  var FR_FROM = { FR:'de la France', US:'des États-Unis', CA:'du Canada', JP:'du Japon', KR:"de la Corée du Sud", GB:'du Royaume-Uni', UK:'du Royaume-Uni',
    DE:"de l’Allemagne", ES:"de l’Espagne", IT:"de l’Italie", PT:'du Portugal', CH:'de la Suisse', NL:'des Pays-Bas', IE:"de l’Irlande",
    GR:'de la Grèce', AT:"de l’Autriche", BE:'de la Belgique', AU:"de l’Australie", PH:'des Philippines', SG:'de Singapour',
    NZ:'de la Nouvelle-Zélande', MX:'du Mexique', BR:'du Brésil', AE:'des Émirats arabes unis', TH:'de la Thaïlande', CN:'de la Chine',
    IN:"de l’Inde", TR:'de la Turquie', MA:'du Maroc', ZA:"de l’Afrique du Sud", CO:'de la Colombie', AR:"de l’Argentine" };
  function vetLbl(M) {
    if (!M || M.pro || !M.vetByOrigin || !M.vetOrigin) return null;
    var T = lab(M.lang), lg = L[M.lang] ? M.lang : 'en', v = VET_LBL[lg] || VET_LBL.en, c = M.vetOrigin, name = c === 'HI' ? (HI_VET[lg] || HI_VET.en) : c;
    if (c !== 'HI') { try { if (window.Intl && Intl.DisplayNames) name = new Intl.DisplayNames([lg], { type: 'region' }).of(c) || c; } catch (e) {} }
    var from = FR_FROM[c] || ('(départ : ' + name + ')');
    var no = v[1];
    if (lg === 'fr' && !FR_FROM[c]) no = 'Coût véto (départ : ' + '{c}' + ') : non vérifié';
    return { yes: fill(v[0], { c: name }), no: fill(no, { c: name, from: from }), base: T.h_vet };
  }
  var HI_VET = { en:'Hawaii', fr:'Hawaï', es:'Hawái', de:'Hawaii', it:'Hawaii', ja:'ハワイ', ko:'하와이' };

  function feesCell(M, c, x) {
    var T = lab(M.lang);
    var VL = vetLbl(M);
    /* 01/01/2027 16:22 (Marc « Et aux USA? » / « Official $300 »): separate the airline pet fee from real government formalities. */
    var pf = c.fee || {}, petKnown = !!(pf.usd && (pf.usd[0] > 0 || pf.usd[1] > 0));
    var adm = (c.admin || []).filter(function (a) { return a && (a.usd || a.free || a.addText || a.text || a.html); });
    var admUsd = [0, 0], admAny = false;
    adm.forEach(function (a) { if (a.usd) { admUsd[0] += a.usd[0]; admUsd[1] += a.usd[1]; admAny = true; } });
    var offStr = petKnown ? M.rng(pf.usd[0], pf.usd[1]) : ((x.off[0] > 0 || x.off[1] > 0) && !admAny ? M.rng(x.off[0], x.off[1]) : (pf.checkLabel || (pf.state === 'not_published' ? (pf.text || T.np) : T.nv)));
    var formStr = admAny ? M.rng(admUsd[0], admUsd[1]) : '';
    if (x.offX.length && !petKnown) offStr = ((offStr === T.nv || (pf.checkLabel && offStr === pf.checkLabel)) ? '' : offStr + ' ') + x.offX.join(' + ');
    var estStr = (x.est[0] > 0 || x.est[1] > 0) ? M.rng(x.est[0], x.est[1]) : T.nv;
    var tipA = (c.admin || []).map(function (a) { return a.label; }).join(' · ');
    var tipV = (c.vet || []).map(function (a) { return a.label; }).join(' · ');
    return '<div class="pcmp-fees2"><span class="pcmp-f2"' + (tipA ? ' title="' + esc(tipA) + '"' : '') + '><small>' + esc(T.h_off) + '</small> <b>' + esc(offStr) + '</b>' + (x.offUnk && !petKnown ? ' <span class="pcmp-unk">' + esc(T.unv) + '</span>' : '') + '</span>' +
      (formStr ? '<span class="pcmp-f2 pcmp-form"' + (tipA ? ' title="' + esc(tipA) + '"' : '') + '><small>' + esc(T.h_form || '') + '</small> <b>' + esc(formStr) + '</b></span>' : '') +
      (M.vetNone ? '<span class="pcmp-f2 pcmp-vet-none"><small>' + esc(T.h_vet) + '</small> <b>' + esc(M.vetNone) + '</b></span></div>'
        : VL && !(x.est[0] > 0 || x.est[1] > 0)
        ? '<span class="pcmp-f2 pcmp-vet-na"' + (tipV ? ' title="' + esc(tipV) + '"' : '') + '><b>' + esc(VL.no) + '</b></span></div>'
        : '<span class="pcmp-f2"' + (tipV ? ' title="' + esc(tipV) + '"' : '') + '><small>' + esc(VL ? VL.yes : T.h_vet) + '</small> <b>' + esc(estStr) + '</b></span></div>');
  }
  function totCell(M, x) {
    var T = lab(M.lang);
    if (M.nofare && !M.pro) {
      /* p14: never invent a ticket price: "Ticket + <fees>" + note to add the Aviasales ticket price */
      var fs = feesSum(M, x);
      return '<div class="pcmp-tot total pcmp-tot2 pcmp-nf-tot"><b class="pcmp-big">' + esc(T.nf_ticket + (fs ? ' + ' + fs : '')) + '</b>' +
        '<small class="pcmp-sub pcmp-nf-totn">' + esc(T.nf_note) + '</small></div>';
    }
    var v = x.tot[0] > 0 || x.tot[1] > 0 ? M.rng(x.tot[0], x.tot[1]) : '';
    var xs = x.offX.length ? (v ? '+ ' : '') + x.offX.join(' + ') : '';
    return '<div class="pcmp-tot total pcmp-tot2">' +
      (v ? '<b class="pcmp-big">' + esc(x.offMin ? fill(T.from_v, { v: v }) : v) + '</b>' : xs ? '' : '<b class="pcmp-big">' + esc(T.nv) + '</b>') +
      (xs ? '<span class="pcmp-x pcmp-x-tot">' + esc(xs) + '</span>' : '') +
      ((x.offUnk || x.estUnk) && v ? '<small class="pcmp-unk">' + esc(T.unv) + '</small>' : '') +
      '<small class="pcmp-sub">' + esc(x.tk ? T.tot_all : T.tot_notk) + '</small></div>';
  }
  var BOOK_LBL = {"en": "Book with {a}", "fr": "Réserver chez {a}", "de": "Bei {a} buchen", "es": "Reservar con {a}", "it": "Prenota con {a}", "ja": "{a}で予約", "ko": "{a}에서 예약"};
  function bookingLabel(M, c, plain) {
    var parts = String(BOOK_LBL[M.lang] || BOOK_LBL.en).split('{a}');
    if (plain) return parts.join(c.name || '');
    return esc(parts[0]) + '<span translate="no">' + esc(c.name || '') + '</span>' + esc(parts.slice(1).join('{a}'));
  }
  var BOOK_VIA = {"en": "via {a}", "fr": "via {a}", "de": "über {a}", "es": "vía {a}", "it": "tramite {a}", "ja": "{a}経由", "ko": "{a} 경유", "pt": "via {a}"};
  function bookingVia(M) {
    return esc(BOOK_VIA[M.lang] || BOOK_VIA.en).replace('{a}', '<span translate="no">Aviasales</span>');
  }
  function ctaCell(M, c) {
    var T = lab(M.lang), k = c.ticket || {};
    var url = M.pro ? '' : (k.bookingExact && k.bookingUrl ? k.bookingUrl : (k.url || ''));
    if (!url) {
      /* fallback: route search link built from the form (affiliate Aviasales on the public planner, Google Flights on the Desk) */
      var g = function (id) { var e = document.getElementById(id); return e ? String(e.value || '') : ''; };
      var from = M.pro ? g('gen-dep') : g('pl2-from'), arr = M.pro ? g('gen-arr') : g('pl2-arr');
      var dep = M.pro ? g('gen-date') : g('pl2-date'), ret = M.pro ? g('gen-retdate') : g('pl2-retdate');
      if (/^[A-Z]{3}$/.test(from) && /^[A-Z]{3}$/.test(arr)) url = M.pro ? googleFlightsUrl(from, arr, dep, ret, k.cls || M.cls) : aviasalesUrl(from, arr, dep, ret);
    }
    if (!url) return '';
    if (M.nofare && !M.pro) return nfBtn(M, c, '');
    if (!M.pro && c.name && Object.prototype.hasOwnProperty.call(k, 'bookingUrl')) {
      return '<a class="pcmp-cta pcmp-cta2 pcmp-book" data-booking="' + (k.bookingExact ? 'ticket' : 'search') + '" href="' + esc(url) + '" target="_blank" rel="noopener sponsored" title="' +
        esc(bookingLabel(M, c, true) + ' · Aviasales · ' + T.newtab) + '">' + '<span class="pcmp-book-label">' + bookingLabel(M, c, false) + '&nbsp;↗</span> <span class="pcmp-book-via">' + bookingVia(M) + '</span></a>';
    }
    var lbl = M.pro ? T.cta_gf_s : T.cta_av_s;
    return '<a class="pcmp-cta pcmp-cta2" href="' + esc(url) + '" target="_blank" rel="noopener sponsored" title="' + esc((M.pro ? T.cta_gf : T.cta_av) + ' · ' + T.newtab) + '">' + esc(lbl) + ' ↗</a>';
  }
  function htmlRows(M) {
    var T = lab(M.lang), C = M.cols || [];
    if (!C.length) return '';
    var tt = C.map(totals);
    /* 01/01/2027: when no vet estimate applies (intra-EU EU pet passport, US domestic), an empty vet list is not an unverified fee. */
    if (M.vetNone) tt.forEach(function (x, i) { if (!(C[i].vet || []).length) x.estUnk = false; });
    var feeRowLabel = M.species === 'cat' ? T.r_fee_cat : T.r_fee_dog;
    var h = '';
    if (M.title !== false) h += '<h3 class="pcmp-h">' + esc(M.title || T.h) + '</h3>';
    h += '<p class="pcmp-scope">' + esc(sdScope(M)) + '</p>';
    h += sdBanner(M);
    if (M.nofare && !M.pro) h += '<div class="pcmp-nf-banner" role="note">' + esc(T.nf_banner) + '</div>';
    var kind = M.pro ? ' is-pro' : ' is-pub';
    var svcRows = C.some(function (c) { return c.modeExact === 'service'; });
    h += '<div class="pcmp-wrap pcmp-rows' + kind + '"><table class="pcmp-t pcmp-rt' + (svcRows ? ' pcmp-rt-service' : '') + '" data-rows="' + C.length + '"><thead><tr>' +
      '<th scope="col">' + esc(T.r_head) + '</th><th scope="col">' + esc(T.h_mode) + '</th><th scope="col">' + esc(T.h_ticket) + '</th><th scope="col">' + esc(feeRowLabel) + '</th>' +
      '<th scope="col">' + esc(T.h_fees) + '</th><th scope="col">' + esc(T.total) + '</th><th scope="col"><span class="pcmp-sr">' + esc(T.h_link) + '</span></th></tr></thead><tbody>';
    C.forEach(function (c, i) {
      function labAttr(v) { return svcRows ? ' data-sd-label="' + esc(v) + '"' : ''; }
      h += '<tr class="pcmp-arow pcmp-c' + (i % 6 + 1) + '" data-slug="' + esc(c.slug) + '"><th scope="row" class="pcmp-td-air">' + airCell(M, c, i) + '</th>' +
        '<td class="pcmp-td-mode">' + modeCell(M, c) + '</td><td class="pcmp-td-tk"' + labAttr(T.h_ticket) + '>' + tkCell(M, c) + '</td><td class="pcmp-td-fee"' + labAttr(feeRowLabel) + '>' + feeCell2(M, c) + '</td>' +
        '<td class="pcmp-td-fees"' + labAttr(T.h_fees) + '>' + feesCell(M, c, tt[i]) + '</td><td class="pcmp-td-tot pcmp-tot-r"' + labAttr(T.total) + '>' + totCell(M, tt[i]) + '</td><td class="pcmp-td-cta"' + (svcRows ? ' data-sd-label=""' : '') + '>' + ctaCell(M, c) + '</td></tr>';
    });
    h += '</tbody></table></div>';
    // mobile cards
    h += '<div class="pcmp-cards' + kind + '" data-rows="' + C.length + '">';
    C.forEach(function (c, i) {
      h += '<article class="pcmp-card pcmp-c' + (i % 6 + 1) + '" data-slug="' + esc(c.slug) + '"><header class="pcmp-card-h">' + airCell(M, c, i) + '</header>' +
        '<div class="pcmp-card-mode">' + modeCell(M, c) + '</div>' +
        '<dl class="pcmp-card-g"><div><dt>' + esc(T.h_ticket) + '</dt><dd>' + tkCell(M, c) + '</dd></div><div><dt>' + esc(feeRowLabel) + '</dt><dd>' + feeCell2(M, c) + '</dd></div>' +
        (!M.pro && c.ticket && c.ticket.kind === "ok" && c.ticket.price > 0 && (c.ticket.live || c.ticket.exactDates) ? '<div class="pcmp-card-source pcmp-lv">' +
          (c.ticket.live ? ((c.ticket.checkedHM && T.lv_checked ? '<span class="pcmp-lv-ck">' + esc(fill(T.lv_checked, { t: c.ticket.checkedHM })) + '</span>' : '') + cardTimes(c.ticket, T)) : cacheNote(M, c.ticket)) +
          '</div>' : '') + '<div class="pcmp-card-fees"><dt>' + esc(T.h_fees) + '</dt><dd>' + feesCell(M, c, tt[i]) + '</dd></div></dl>' +
        '<div class="pcmp-card-b"><div class="pcmp-card-tot pcmp-tot-r"><small class="pcmp-card-tl">' + esc(T.total) + '</small>' + totCell(M, tt[i]) + '</div>' + ctaCell(M, c) + '</div></article>';
    });
    h += '</div>';
    /* p13 (Marc, 19/12/2026): Pet Desk Pro shows every eligible airline at once: no « See more » button */
    h += '<p class="pcmp-note">' + esc(sdFooterNote(M)) + '</p>' +
      (M.fxDate ? '<p class="pcmp-note pcmp-fx">' + esc(fill(T.fx_note, { d: M.fxDate })) + (M.fxSrc ? ' (' + esc(M.fxSrc) + ')' : '') + '</p>' : '');
    return h;
  }

  function htmlCols(M) {
    var T = lab(M.lang), C = M.cols || [];
    if (!C.length) return '';
    var tt = C.map(totals);
    /* 01/01/2027: when no vet estimate applies (intra-EU EU pet passport, US domestic), an empty vet list is not an unverified fee. */
    if (M.vetNone) tt.forEach(function (x, i) { if (!(C[i].vet || []).length) x.estUnk = false; });
    var feeRowLabel = M.species === 'cat' ? T.r_fee_cat : T.r_fee_dog;
    var h = '';
    if (M.title !== false) h += '<h3 class="pcmp-h">' + esc(M.title || T.h) + '</h3>';
    // Systematic RED warning banner
    h += '<p class="pcmp-scope">' + esc(sdScope(M)) + '</p>';
    h += sdBanner(M);
    h += '<div class="pcmp-wrap' + (M.pro ? ' is-pro' : ' is-pub') + '"><table class="pcmp-t" data-cols="' + C.length + '">';
    h += '<thead><tr><th scope="col">' + esc(T.r_head) + '</th>' + C.map(function (c, i) { return '<th scope="col" class="pcmp-c pcmp-c' + (i % 6 + 1) + '">' + headCell(M, c, i) + '</th>'; }).join('') + '</tr></thead><tbody>';
    // (1) Round-trip flight ticket (1 adult)
    h += row('pcmp-r-tk', esc(T.r_ticket), C.map(function (c) { return ticketCell(M, c); }));
    // (2) Round-trip pet fee (1 dog or 1 cat)
    h += row('pcmp-r-fee', esc(feeRowLabel) + ' ' + b('off', T.off), C.map(function (c) { return feeCell(M, c); }));
    // (3) Cabin conditions (only what is allowed + RED critical clauses)
    h += row('pcmp-r-cab', esc(T.r_cabin), C.map(function (c) { return cabinCell(M, c); }));
    // (4) Estimated vet fees
    var VLc = vetLbl(M);
    h += row('pcmp-r-vet', esc(VLc ? VLc.yes : T.r_vet) + ' ' + b('est', T.est), C.map(function (c) { return lines(M, c.vet, '', '', VLc ? VLc.no : (c.vetNa || T.est_na)); }));
    // (5) Official administrative fees
    h += row('pcmp-r-adm', esc(T.r_admin) + ' ' + b('off', T.off), C.map(function (c) { return lines(M, c.admin, '', '', T.none); }));
    // (6) Single boxed TOTAL at bottom of column
    h += row('pcmp-tot-r', esc(T.total), tt.map(function (x) {
      var v = x.tot[0] > 0 || x.tot[1] > 0 ? M.rng(x.tot[0], x.tot[1]) : '';
      var xs = x.offX.length ? (v ? '+ ' : '') + x.offX.join(' + ') : '';
      var offStr = (x.off[0] > 0 || x.off[1] > 0) ? M.rng(x.off[0], x.off[1]) : (x.offAny && !x.offUnk ? T.free : T.nv);
      var estStr = (x.est[0] > 0 || x.est[1] > 0) ? M.rng(x.est[0], x.est[1]) : T.nv;
      return '<div class="pcmp-tot total">' +
        (v ? '<b class="pcmp-big">' + esc(x.offMin ? fill(T.from_v, { v: v }) : v) + '</b>' : xs ? '' : '<b class="pcmp-big">' + esc(T.nv) + '</b>') +
        (xs ? '<span class="pcmp-x pcmp-x-tot">' + esc(xs) + '</span>' : '') +
        ((x.offUnk || x.estUnk) && v ? '<small class="pcmp-unk">' + esc(T.unv) + '</small>' : '') +
        '<small class="pcmp-sub pcmp-sub-bd">' + esc(fill(T.tot_sub, { off: offStr, est: estStr })) + '</small>' +
        '<small class="pcmp-sub">' + esc(x.tk ? T.tot_all : T.tot_notk) + '</small></div>';
    }));
    h += '</tbody></table></div>';
    // Pro discreet "Voir plus d'options" button (ONLY if > 6 eligible airlines)
    /* p13 (Marc, 19/12/2026): Pet Desk Pro shows every eligible airline at once: no « See more » button */
    h += '<p class="pcmp-note">' + esc(sdFooterNote(M)) + '</p>' +
      (M.fxDate ? '<p class="pcmp-note pcmp-fx">' + esc(fill(T.fx_note, { d: M.fxDate })) + (M.fxSrc ? ' (' + esc(M.fxSrc) + ')' : '') + '</p>' : '');
    return h;
  }

  function bind(root, onPick, onMore) {
    if (!root || root._pcmpBound) return;
    root._pcmpBound = true;
    root.addEventListener('change', function (e) {
      var s = e.target && e.target.closest && e.target.closest('select.pcmp-sel');
      if (s && onPick) onPick(parseInt(s.getAttribute('data-col'), 10), s.value);
    });
    root.addEventListener('click', function (e) {
      var mb = e.target && e.target.closest && e.target.closest('[data-pcmp-more]');
      if (mb && onMore) onMore();
    });
  }


  /* 19/12/2026 (Marc approved): "0 results + nearby departure airports" block, public planner + Pet Desk Pro, 6 languages.
     cands: [{iata, city, country}] (the 78 major airports), evalFn(iata) -> {n: compatible airlines, direct: confirmed direct compatible airlines} */
  function zeroAlternatives(cands, dep, country, evalFn) {
    var out = [];
    (cands || []).forEach(function (a) {
      if (!a || !a.iata || a.iata === dep) return;
      if (String(a.country || '').toUpperCase() !== String(country || '').toUpperCase()) return;
      var r; try { r = evalFn(a.iata) || {}; } catch (e) { r = {}; }
      if (r.n > 0) out.push({ iata: a.iata, city: a.city || a.name || '', n: r.n, direct: r.direct || 0 });
    });
    out.sort(function (x, y) { return (y.direct > 0) - (x.direct > 0) || y.n - x.n || x.iata.localeCompare(y.iata); });
    return out.slice(0, 3);
  }
  function zeroHtml(lang, dep, arr, alts) {
    var T = lab(lang);
    var h = '<div class="pcmp-zero" role="status" data-dep="' + esc(dep) + '" data-arr="' + esc(arr) + '"><p class="pcmp-zero-t"><b>' + esc(T.zero_title) + '</b> <span class="pcmp-zero-route" translate="no">' + esc(dep) + ' → ' + esc(arr) + '</span></p>';
    if (alts && alts.length) {
      h += '<p class="pcmp-zero-near">' + esc(T.zero_near) + '</p><div class="pcmp-zero-list">' + alts.map(function (a) {
        return '<button type="button" class="pcmp-zero-alt" data-dep="' + esc(a.iata) + '" data-n="' + a.n + '" data-direct="' + a.direct + '"><b translate="no">' + esc(a.iata) + '</b> — <span translate="no">' + esc(a.city) + '</span></button>';
      }).join('') + '</div>';
    } else h += '<p class="pcmp-zero-none">' + esc(T.zero_fallback) + '</p>';
    return h + '</div>';
  }


  /* 19/12/2026 p6 (Marc via Manager, ask-defcil): safety nets when no comparison column can be shown. 6 languages.
     Destination countries whose entry rules impose manifested cargo (pets cannot arrive in cabin or as accompanied checked baggage). */
  var CARGO_CC = { GB: 1, UK: 1, AU: 1, NZ: 1, SG: 1, HK: 1 };
  function cargoCountry(cc, route) {
    cc = String(cc || '').toUpperCase();
    if (CARGO_CC[cc]) return true;
    return !!(route && (route.cabin_into === false && route.cargo_only === true));
  }
  function ddmm(d) { return d.slice(8, 10) + d.slice(5, 7); }
  function isDate(d) { return /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(d || ''); }
  /* same Aviasales affiliate format as the petdesk function: tp.media marker 793434, p 4114, campaign 100, trs 588802, round-trip search path */
  function aviasalesUrl(from, dest, dep, ret) {
    var path = isDate(dep) && isDate(ret) ? '/search/' + from + ddmm(dep) + dest + ddmm(ret) + '1' : isDate(dep) ? '/search/' + from + ddmm(dep) + dest + '1' : '/search/' + from + dest + '1';
    return 'https://tp.media/r?marker=793434&p=4114&u=' + encodeURIComponent('https://www.aviasales.com' + path) + '&campaign_id=100&trs=588802';
  }
  function googleFlightsUrl(from, dest, dep, ret, cls) {
    var c = cls === 'business' ? ' business class' : cls === 'first' ? ' first class' : '';
    var q = 'Flights from ' + from + ' to ' + dest + (isDate(dep) ? ' on ' + dep : '') + (isDate(ret) ? ' returning ' + ret : '') + c;
    return 'https://www.google.com/travel/flights?q=' + encodeURIComponent(q);
  }
  /* fees: {admin:[lines], vet:[lines]} in the column-model format; M: {lang, rng, money, country, countryUrl, route, dep, arr, pro} */
  function feesBox(M, fees) {
    var T = lab(M.lang), f = fees || {};
    var stub = { ticket: null, fee: null, admin: f.admin || [], vet: f.vet || [] };
    var x = totals(stub);
    if (M.vetNone && !(stub.vet || []).length) x.estUnk = false;
    var offStr = (x.off[0] > 0 || x.off[1] > 0) ? M.rng(x.off[0], x.off[1]) : (x.offAny && !x.offUnk ? T.free : T.nv);
    var estStr = (x.est[0] > 0 || x.est[1] > 0) ? M.rng(x.est[0], x.est[1]) : T.nv;
    var sub = [x.off[0] + x.est[0], x.off[1] + x.est[1]];
    var xs = x.offX.length ? ' + ' + x.offX.join(' + ') : '';
    var h = '<div class="pcmp-safe-fees"><p class="pcmp-safe-fees-h"><b>' + esc(T.fees_h) + '</b></p>';
    h += '<div class="pcmp-safe-cols"><div><p class="pcmp-safe-lbl">' + esc(T.r_admin) + ' ' + b('off', T.off) + '</p>' + lines(M, stub.admin, '', '', T.none) + '</div>';
    var VLs = vetLbl(M);
    h += '<div><p class="pcmp-safe-lbl">' + esc(VLs ? VLs.yes : T.r_vet) + ' ' + b('est', T.est) + '</p>' + lines(M, stub.vet, '', '', VLs ? VLs.no : T.est_na) + '</div></div>';
    /* p15: never display an invented $0 subtotal when no official/vet amount is known */
    var subTxt = (sub[0] > 0 || sub[1] > 0 || xs) ? M.rng(sub[0], sub[1]) : ((x.offAny && !x.offUnk) ? T.free : T.nv);
    h += '<div class="pcmp-tot total pcmp-safe-sub" data-cargo-sub="1"><span class="pcmp-safe-lbl">' + esc(T.fees_h) + '</span> <b class="pcmp-big">' + esc(subTxt) + esc(xs) + '</b>' +
      '<small class="pcmp-sub pcmp-sub-bd">' + esc(fill(T.tot_sub, { off: offStr, est: estStr })) + '</small>' +
      (M.cargoAdd ? '<small class="pcmp-sub pcmp-cargo-add"><b>' + esc(T.cargo_add) + '</b></small>' : '<small class="pcmp-sub">' + esc(T.tot_notk) + '</small>') + '</div>';
    if (M.countryUrl) h += '<p class="pcmp-safe-links"><a class="cc-ghost" href="' + esc(M.countryUrl) + '">' + esc(M.countryLinkLabel || T.perm_see) + ' →</a></p>';
    return h + '</div>';
  }
  /* Case A: 0 compatible cabin/hold airline. o: {reason:'country'|'profile', zeroHtml, fees, ...M} */
  function cargoHtml(o) {
    var T = lab(o.lang);
    var reason = o.reason === 'country' ? fill(T.cargo_country, { country: o.country || '' }) : T.cargo_profile;
    var h = '<div class="pcmp-safe pcmp-cargo" role="status" data-reason="' + esc(o.reason || 'profile') + '"><p class="pcmp-scope">' + esc(sdScope(o)) + '</p>' + (o.serviceDog === true ? sdBanner(o) : '');
    h += '<div class="pcmp-cargo-box"><p class="pcmp-cargo-t"><b>' + esc(T.cargo_t) + '</b> <span class="pcmp-zero-route" translate="no">' + esc(o.dep || '') + ' → ' + esc(o.arr || '') + '</span></p>';
    h += '<p class="pcmp-cargo-why">' + esc(reason) + '</p><p class="pcmp-cargo-sol"><b>' + esc(T.cargo_ipata) + '</b></p></div>';
    if (o.reason !== 'country' && o.zeroHtml) h += o.zeroHtml;
    o.cargoAdd = true;
    return h + feesBox(o, o.fees) + '</div>';
  }
  /* 0 compatible, route simply not served (no cargo rule, no profile block): existing 0-results block + nearby buttons, plus fees */
  function zeroFeesHtml(o) {
    return '<div class="pcmp-safe pcmp-zero-fees" data-reason="none">' + (o.zeroHtml || '') + feesBox(o, o.fees) + '</div>';
  }
  /* Case B: compatible airlines exist but no fare. o: {names:[..], url, ...M} */
  function noPriceHtml(o) {
    var T = lab(o.lang);
    var names = (o.names || []).join(', ');
    var url = o.url || (o.pro ? googleFlightsUrl(o.dep, o.arr, o.date, o.retdate, o.cls) : aviasalesUrl(o.dep, o.arr, o.date, o.retdate));
    var h = '<div class="pcmp-safe pcmp-noprice" role="status"><p class="pcmp-scope">' + esc(sdScope(o)) + '</p>' + (o.serviceDog === true ? sdBanner(o) : '');
    h += '<div class="pcmp-noprice-box"><p class="pcmp-noprice-t"><b>' + esc(o.pro ? T.np_t : (T.np_t_pub || T.np_t)) + '</b> <span class="pcmp-zero-route" translate="no">' + esc(o.dep || '') + ' → ' + esc(o.arr || '') + '</span></p>';
    h += '<p class="pcmp-noprice-x">' + esc(fill(o.pro ? T.np_pro : T.np_pub, { names: names })) + '</p>';
    h += '<p class="pcmp-noprice-cta"><a class="pcmp-cta pcmp-cta-live" href="' + esc(url) + '" target="_blank" rel="noopener sponsored" title="' + esc(T.newtab) + '">' + esc(o.pro ? T.cta_gf_live : T.cta_av_live) + ' ↗</a></p></div>';
    o.cargoAdd = false;
    return h + feesBox(o, o.fees) + '</div>';
  }

  /* p15 (Marc, 19/12/2026): 0 verified airline in our database covers the route (only off-route catch-all carriers, no fare).
     Honest message + official formalities/fees + live fare button (Google Flights on the Desk, Aviasales on the public planner). o: {...M, fees} */
  function addingHtml(o) {
    var T = lab(o.lang);
    var url = o.pro ? googleFlightsUrl(o.dep, o.arr, o.date, o.retdate, o.cls) : aviasalesUrl(o.dep, o.arr, o.date, o.retdate);
    var h = '<div class="pcmp-safe pcmp-adding" role="status" data-reason="adding"><p class="pcmp-scope">' + esc(sdScope(o)) + '</p>' + (o.serviceDog === true ? sdBanner(o) : '');
    h += '<div class="pcmp-adding-box"><p class="pcmp-adding-t"><b>' + esc(T.p15_add_t) + '</b> <span class="pcmp-zero-route" translate="no">' + esc(o.dep || '') + ' → ' + esc(o.arr || '') + '</span></p>';
    h += '<p class="pcmp-adding-x">' + esc(T.p15_add_x) + '</p>';
    h += '<p class="pcmp-adding-cta"><a class="pcmp-cta pcmp-cta2 pcmp-adding-btn" href="' + esc(url) + '" target="_blank" rel="noopener sponsored" title="' + esc(T.newtab) + '">' + esc(o.pro ? 'Google Flights' : 'Aviasales') + ' ↗</a></p></div>';
    o.cargoAdd = false;
    return h + feesBox(o, o.fees) + '</div>';
  }

  /* Align each fee slot and equalize public planner cards. */
  function equalFeeLayout(app) {
    var visible = function (e) { return e.getClientRects().length > 0; };
    var groups = [
      [].slice.call(app.querySelectorAll('#pl2-budget .plfee')),
      [].slice.call(app.querySelectorAll('#pl2-airlines .plfee'))
    ];
    var cards = [].slice.call(app.querySelectorAll('#pl2-budget .pcmp-rows.is-pub tr.pcmp-arow, #pl2-budget .pcmp-cards.is-pub > .pcmp-card'));
    var sections = ['.pcmp-card-h', '.pcmp-card-mode', '.pcmp-card-b'];
    var slots = ['.plfee-one', '.plfee-round', '.plfee-source'];
    cards.forEach(function (c) {
      c.style.removeProperty('height');
      c.style.removeProperty('min-height');
      if (c.tagName === 'ARTICLE') sections.forEach(function (sel) {
        var e = c.querySelector(':scope > ' + sel);
        if (e) e.style.removeProperty('min-height');
      });
    });
    groups.forEach(function (g) {
      g.forEach(function (f) {
        slots.forEach(function (sel) {
          var e = f.querySelector(sel);
          if (e) e.style.removeProperty('height');
        });
      });
    });
    var setMax = function (els, prop) {
      var v = els.filter(visible);
      if (!v.length) return;
      var max = Math.ceil(Math.max.apply(null, v.map(function (e) { return e.getBoundingClientRect().height; })));
      v.forEach(function (e) { e.style.setProperty(prop, max + 'px', 'important'); });
    };
    groups.forEach(function (g) {
      slots.forEach(function (sel) {
        setMax(g.map(function (f) { return f.querySelector(sel); }).filter(Boolean), 'height');
      });
    });
    sections.forEach(function (sel) {
      setMax(cards.filter(function (c) { return c.tagName === 'ARTICLE'; }).map(function (c) { return c.querySelector(':scope > ' + sel); }).filter(Boolean), 'min-height');
    });
    var shown = cards.filter(visible);
    /* Desktop comparison lists each airline on its own row; mobile cards are stacked.
       Keep the displayed cards consistent across the whole result. */
    /* Table rows use height; flexible mobile cards use min-height. */
    var table = shown.length && shown[0].tagName === 'TR';
    setMax(shown, table ? 'height' : 'min-height');
  }

  /* Equal booking buttons, including long airline names; public planner only. */
  (function () {
    if (typeof document === 'undefined' || !window.MutationObserver) return;
    var app = document.getElementById('pl2-app'), pending = false, lastWidth = 0;
    if (!app) return;
    function equalize() {
      pending = false;
      var buttons = [].slice.call(app.querySelectorAll('a.pcmp-book')).filter(function (b) { return b.getClientRects().length > 0; });
      if (!buttons.length) { equalFeeLayout(app); return; }
      var all = [].slice.call(app.querySelectorAll('a.pcmp-book'));
      all.forEach(function (b) { b.style.setProperty('--pcmp-book-h', 'auto'); });
      var height = Math.ceil(Math.max.apply(null, buttons.map(function (b) { return b.getBoundingClientRect().height; })));
      all.forEach(function (b) { b.style.setProperty('--pcmp-book-h', height + 'px'); });
      equalFeeLayout(app);
    }
    function schedule() {
      if (!pending) { pending = true; window.requestAnimationFrame(equalize); }
    }
    new MutationObserver(function (records) {
      if (records.some(function (r) {
        return [].some.call(r.addedNodes, function (n) {
          return n.nodeType === 1 && (n.matches('.plfee') || n.querySelector('.plfee'));
        });
      })) { schedule(); return; }
      if (app.querySelector('a.pcmp-book') && records.some(function (r) {
        return r.type === 'characterData' ? !!(r.target.parentElement && r.target.parentElement.closest('a.pcmp-book')) :
          (r.target.nodeType === 1 && r.target.closest('a.pcmp-book')) ||
          [].some.call(r.addedNodes, function (n) { return n.nodeType === 1 && (n.matches('a.pcmp-book') || n.querySelector('a.pcmp-book')); }) ||
          [].some.call(r.removedNodes, function (n) { return n.nodeType === 1 && (n.matches('a.pcmp-book') || n.querySelector('a.pcmp-book')); });
      })) schedule();
    }).observe(app, { childList: true, subtree: true, characterData: true });
    app.addEventListener('toggle', schedule, true);
    window.addEventListener('resize', schedule);
    window.addEventListener('load', schedule);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
    if (window.ResizeObserver) new ResizeObserver(function () {
      var width = app.clientWidth;
      if (width !== lastWidth) { lastWidth = width; schedule(); }
    }).observe(app);
    schedule();
  })();

  w.PCCCompare = {
    sdDeadlineNotice: sdDeadlineNotice,
    vetLabel: vetLbl,
    html: htmlRows, htmlCols: htmlCols, bind: bind, totals: totals, labels: lab,
    setFx: setFx, fxDate: fxDate, fxSrc: fxSrc, parseFee: parseFee, parseText: parseText,
    commitAirportCombos: function () { [].forEach.call(document.querySelectorAll('.pcmp-combo .pcmp-combo-in'), function (i) { if (i._pccCommit) { try { i._pccCommit(); } catch (e) {} } }); },
    majorAirports: majorAirports, attachAirportCombo: attachAirportCombo, MAJOR_INTL: MAJOR_INTL,
    zeroAlternatives: zeroAlternatives, zeroHtml: zeroHtml,
    cargoCountry: cargoCountry, cargoHtml: cargoHtml, noPriceHtml: noPriceHtml, addingHtml: addingHtml, zeroFeesHtml: zeroFeesHtml, aviasalesUrl: aviasalesUrl, googleFlightsUrl: googleFlightsUrl
  };
})(window);
