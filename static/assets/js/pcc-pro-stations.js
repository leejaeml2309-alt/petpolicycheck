/* PetPolicyCheck — Line 8 Pro Stations Runtime (2026-12-29)
   Auto-unlocks all 6 Line 8 Pro stations when an active Gumroad Solo or Agency/Team Pet Desk session
   is present in localStorage ('petdesk' + 'pd_plan'). Zero restrictions on free public tools. */
(function () {
  'use strict';
  if (window.__PCC_PRO_STATIONS_INIT) return;
  window.__PCC_PRO_STATIONS_INIT = true;

  var D = document;
  var H = D.documentElement;
  var PATH = location.pathname || '/';
  var LM = PATH.match(/^\/(fr|es|it|de|ja|ko)(?=\/|$)/);
  var LANG = LM ? LM[1] : 'en';
  var PFX = LM ? '/' + LANG : '';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function isProActive() {
    try {
      var s = JSON.parse(localStorage.getItem('petdesk') || 'null');
      var p = JSON.parse(localStorage.getItem('pd_plan') || 'null');
      if (!s || !s.token || !p) return false;
      var plan = String(p.plan || '').toLowerCase();
      var okPlan = (plan === 'pro' || plan === 'starter' || plan === 'solo' || plan === 'agency' || plan === 'team');
      var fresh = !p.at || (Date.now() - (+p.at || 0) < 14 * 864e5);
      return !!(okPlan && fresh);
    } catch (e) {
      return false;
    }
  }

  function getBrand() {
    var b = { name: '', logo: '' };
    try {
      var raw = JSON.parse(localStorage.getItem('pcc_pro_brand') || 'null');
      if (raw && typeof raw === 'object') {
        if (raw.name) b.name = String(raw.name);
        if (raw.logo) b.logo = String(raw.logo);
      }
      var p = JSON.parse(localStorage.getItem('pd_plan') || 'null');
      if (!b.name && p && p.agency_name) b.name = String(p.agency_name);
      if (!b.logo && p && p.logo_data_url) b.logo = String(p.logo_data_url);
    } catch (e) {}
    return b;
  }

  function saveBrand(name, logo) {
    try {
      var cur = getBrand();
      var next = {
        name: name !== undefined ? String(name || '').trim() : cur.name,
        logo: logo !== undefined ? String(logo || '') : cur.logo
      };
      localStorage.setItem('pcc_pro_brand', JSON.stringify(next));
      return next;
    } catch (e) {
      return getBrand();
    }
  }

  var ACTIVE = isProActive();
  if (ACTIVE) {
    H.classList.add('ppc-pro-stations');
  } else {
    H.classList.remove('ppc-pro-stations');
  }

  window.PCCProStations = {
    isActive: isProActive,
    getBrand: getBrand,
    saveBrand: saveBrand,
    lang: LANG
  };

  /* Ensure stylesheet is loaded */
  if (!D.querySelector('link[href*="pcc-pro-stations.css"]')) {
    var lk = D.createElement('link');
    lk.rel = 'stylesheet';
    lk.href = '/assets/css/pcc-pro-stations.css?v=20270102rep';
    (D.head || H).appendChild(lk);
  }

  /* === 7-Language Dictionary (EN, FR, ES, IT, DE, JA, KO) === */
  var I18N = {
    en: {
      line8: 'Line 8 · Pro',
      unlocked: 'Unlocked',
      unlockCta: 'Unlock with Pet Desk Pro →',
      accessCta: 'Pro access →',
      lockedTip: 'Pet Desk Pro station — click to unlock',
      agencyLabel: 'Agency',
      defaultAgency: 'Your Agency',
      exportPdf: 'Export Client PDF',
      copyBtn: 'Copy summary',
      copied: 'Copied ✓',
      deskAlerts: 'Open the Pet Desk →',
      plTitle: 'Planner Pro — Multi-Stop Transit & Scenarios',
      plSub: 'Build multi-leg transit routes, review layover pet rules, compare 2–3 saved scenarios, and export a branded Client PDF.',
      plTeaser: 'Unlock multi-stop transit routing, layover pet rules, 2–3 scenario comparisons, and branded Client PDF exports.',
      plAddLeg: '+ Add transit hub',
      plSaveScen: 'Save scenario',
      plClearScen: 'Clear',
      plNoLegs: 'Direct route (no transit leg added yet). Add a layover hub above to inspect transit pet rules.',
      plScenHead: 'Saved Route Scenarios (side-by-side)',
      plColRoute: 'Route',
      plColLegs: 'Legs',
      plColCost: 'Est. Cost',
      plColTransit: 'Transit Constraints',
      plRemove: 'Remove',
      plStopIsDest: '{code} is the same as the destination airport. Choose a different transit hub.',
      plStopIsOrigin: '{code} is the same as the departure airport. Choose a different transit hub.',
      plStopDup: '{code} is already added as a transit hub.',
      plNoScen: 'No saved scenario yet. Build a route and click “Save scenario”.',
      cmpTitle: 'Compare Pro — 5 Airlines & Advanced Filters',
      cmpSub: 'Compare up to 5 airlines simultaneously, filter by Cargo/AVIH, brachycephalic policy, and exact pet+carrier weight, then export a branded Client PDF.',
      cmpTeaser: 'Unlock 4–5 airline comparison, Cargo/AVIH & brachycephalic filters, exact weight filter, and branded Client PDF exports.',
      cmpCargo: 'Cargo / AVIH available',
      cmpBrachy: 'Brachycephalic policy',
      cmpBrachyAll: 'All policies',
      cmpBrachyOk: 'Allowed (cabin or cargo)',
      cmpBrachyNoBan: 'No full ban listed',
      cmpWeight: 'Exact pet + carrier weight',
      cmpMatches: '{n} matching airlines',
      cmpApply5: 'Compare top 5 matches',
      fitTitle: 'Carrier Fit Pro — Cargo Volumetric Weight & IATA Sheet',
      fitSub: 'Calculate IATA cargo volumetric weight (L × W × H / 6000) vs. actual weight and export a branded IATA measurement sheet.',
      fitTeaser: 'Unlock IATA cargo volumetric weight (L × W × H / 6000) & chargeable weight calculator + exportable IATA measurement sheet.',
      fitActual: 'Actual pet + crate weight',
      fitVol: 'IATA Volumetric Weight (L × W × H / 6000)',
      fitCharge: 'Chargeable Weight (higher of both)',
      fitExport: 'Export IATA Measurement Sheet (PDF)',
      fitMetric: 'Metric',
      fitKg: 'Kilograms (kg)',
      fitLb: 'Pounds (lb)',
      fitFormula: 'Formula / Notes',
      passTitle: 'Passport Pro — White-Label Branding & Multi-Pet Dossier',
      passSub: 'Brand client dossiers with your agency name & logo, manage multiple pets on one trip, and export a Client-Ready PDF.',
      passTeaser: 'Unlock white-label agency branding, multi-pet dossiers (2–5+ pets), and client-ready PDF exports.',
      passAgencyName: 'Agency name (white-label)',
      passAgencyLogo: 'Agency logo (PNG/JPG/SVG)',
      passSaveBrand: 'Save branding',
      passAddPet: '+ Add pet',
      passPet: 'Pet',
      passName: 'Pet name',
      passSpecies: 'Species',
      passDog: 'Dog',
      passCat: 'Cat',
      passChip: 'Microchip # (15-digit ISO)',
      passRabies: 'Rabies vaccine date',
      passTiter: 'FAVN titer date',
      passExport: 'Export Client-Ready PDF Dossier',
      cgTitle: 'Country Guides Pro — Official Authorities',
      cgSub: 'Verified government authorities and border veterinary links extracted directly from this guide. Rule-change alerts: coming soon.',
      cgTeaser: 'Unlock quick-access Official Authorities & Border Vet Contacts table. Rule-change alerts: coming soon.',
      cgAuthority: 'Official Authority / Resource',
      cgDomain: 'Verified Domain',
      cgLastCheck: 'Verified on this page',
      apTitle: 'Airports Pro — Cargo / BIP / Vet Contacts',
      apSub: 'Verified airport vet, pet relief, cargo/BIP references extracted from this hub guide. Rule-change alerts: coming soon.',
      apTeaser: 'Unlock quick-access Airport Cargo / BIP / Vet Contacts briefing. Rule-change alerts: coming soon.',
      apSection: 'Hub Section / Contact',
      apDetail: 'Verified Details on Page',
      apCorridor: 'Plan from this airport →'
    },
    fr: {
      line8: 'Ligne 8 · Pro',
      unlocked: 'Débloqué',
      unlockCta: 'Débloquer avec Pet Desk Pro →',
      accessCta: 'Accès Pro →',
      lockedTip: 'Station Pet Desk Pro — cliquez pour débloquer',
      agencyLabel: 'Agence',
      defaultAgency: 'Votre Agence',
      exportPdf: 'Exporter PDF Client',
      copyBtn: 'Copier le résumé',
      copied: 'Copié ✓',
      deskAlerts: 'Ouvrir le Pet Desk →',
      plTitle: 'Planner Pro — Escales Multi-Tronçons & Scénarios',
      plSub: 'Construisez un itinéraire avec escales, vérifiez les règles de transit, comparez 2–3 scénarios et exportez un PDF Client brandé.',
      plTeaser: 'Débloquez les itinéraires multi-escales, règles de transit, comparaison de 2–3 scénarios et l’export PDF Client brandé.',
      plAddLeg: '+ Ajouter une escale',
      plSaveScen: 'Enregistrer ce scénario',
      plClearScen: 'Effacer',
      plNoLegs: 'Vol direct (aucune escale ajoutée). Ajoutez un hub de transit ci-dessus pour voir ses règles animaux.',
      plScenHead: 'Scénarios enregistrés (côte à côte)',
      plColRoute: 'Itinéraire',
      plColLegs: 'Tronçons',
      plColCost: 'Coût est.',
      plColTransit: 'Contraintes de transit',
      plRemove: 'Retirer',
      plStopIsDest: '{code} est identique à l’aéroport de destination. Choisissez une autre escale.',
      plStopIsOrigin: '{code} est identique à l’aéroport de départ. Choisissez une autre escale.',
      plNoScen: 'Aucun scénario enregistré. Construisez un itinéraire puis cliquez sur « Enregistrer ce scénario ».',
      plStopDup: '{code} est déjà ajouté comme escale.',
      cmpTitle: 'Compare Pro — 5 Compagnies & Filtres Avancés',
      cmpSub: 'Comparez jusqu’à 5 compagnies simultanément, filtrez par Cargo/AVIH, brachycéphales et poids exact animal+sac, et exportez un PDF Client.',
      cmpTeaser: 'Débloquez la comparaison à 4–5 compagnies, filtres Cargo/AVIH, brachycéphales, poids exact et l’export PDF Client.',
      cmpCargo: 'Cargo / AVIH disponible',
      cmpBrachy: 'Politique brachycéphales',
      cmpBrachyAll: 'Toutes les politiques',
      cmpBrachyOk: 'Autorisés (cabine ou cargo)',
      cmpBrachyNoBan: 'Pas d’interdiction totale listée',
      cmpWeight: 'Poids exact animal + sac',
      cmpMatches: '{n} compagnies compatibles',
      cmpApply5: 'Comparer le top 5',
      fitTitle: 'Carrier Fit Pro — Poids Volumétrique Cargo & Fiche IATA',
      fitSub: 'Calculez le poids volumétrique cargo IATA (L × l × H / 6000) vs. poids réel et exportez une fiche de mesures IATA brandée.',
      fitTeaser: 'Débloquez le calcul de poids volumétrique cargo IATA (L × l × H / 6000) + fiche de mesures IATA exportable en PDF.',
      fitActual: 'Poids réel animal + caisse',
      fitVol: 'Poids volumétrique IATA (L × l × H / 6000)',
      fitCharge: 'Poids taxable (le plus élevé)',
      fitExport: 'Exporter la fiche IATA (PDF)',
      fitMetric: 'Indicateur',
      fitKg: 'Kilogrammes (kg)',
      fitLb: 'Livres (lb)',
      fitFormula: 'Formule / Notes',
      passTitle: 'Passport Pro — Marque Blanche & Dossier Multi-Animaux',
      passSub: 'Personnalisez le dossier au nom et logo de votre agence, gérez plusieurs animaux sur un même voyage et exportez un PDF Client.',
      passTeaser: 'Débloquez la marque blanche agence, les dossiers multi-animaux et l’export PDF prêt pour le client.',
      passAgencyName: 'Nom de l’agence (marque blanche)',
      passAgencyLogo: 'Logo agence (PNG/JPG/SVG)',
      passSaveBrand: 'Enregistrer',
      passAddPet: '+ Ajouter un animal',
      passPet: 'Animal',
      passName: 'Nom de l’animal',
      passSpecies: 'Espèce',
      passDog: 'Chien',
      passCat: 'Chat',
      passChip: 'Puce ISO (15 chiffres)',
      passRabies: 'Date vaccin rage',
      passTiter: 'Date titrage FAVN',
      passExport: 'Exporter le Dossier Client PDF',
      cgTitle: 'Country Guides Pro — Autorités Officielles',
      cgSub: 'Autorités gouvernementales et contacts vétérinaires officiels extraits de ce guide. Alertes de changement de règles : bientôt.',
      cgTeaser: 'Débloquez le tableau rapide Autorités Officielles & Vétérinaires frontaliers. Alertes de changement de règles : bientôt.',
      cgAuthority: 'Autorité officielle / Ressource',
      cgDomain: 'Domaine vérifié',
      cgLastCheck: 'Vérifié sur cette page',
      apTitle: 'Airports Pro — Contacts Cargo / PIF / Véto',
      apSub: 'Références véto, zones de soulagement et cargo/PIF extraites de cette fiche aéroport. Alertes de changement de règles : bientôt.',
      apTeaser: 'Débloquez le briefing rapide Cargo / PIF / Véto de l’aéroport. Alertes de changement de règles : bientôt.',
      apSection: 'Section / Contact Hub',
      apDetail: 'Détails vérifiés sur la page',
      apCorridor: 'Planifier depuis cet aéroport →'
    },
    es: {
      line8: 'Línea 8 · Pro',
      unlocked: 'Desbloqueado',
      unlockCta: 'Desbloquear con Pet Desk Pro →',
      accessCta: 'Acceso Pro →',
      lockedTip: 'Estación Pet Desk Pro — clic para desbloquear',
      agencyLabel: 'Agencia',
      defaultAgency: 'Tu Agencia',
      exportPdf: 'Exportar PDF Cliente',
      copyBtn: 'Copiar resumen',
      copied: 'Copiado ✓',
      deskAlerts: 'Abrir Pet Desk →',
      plTitle: 'Planner Pro — Escalas Múltiples y Escenarios',
      plSub: 'Crea rutas con escalas, revisa reglas de tránsito, compara 2–3 escenarios y exporta un PDF Cliente con tu marca.',
      plTeaser: 'Desbloquea rutas con escalas, reglas de tránsito, comparación de 2–3 escenarios y exportación PDF Cliente.',
      plAddLeg: '+ Añadir escala',
      plSaveScen: 'Guardar escenario',
      plClearScen: 'Limpiar',
      plNoLegs: 'Ruta directa (sin escalas). Añade un aeropuerto de tránsito arriba para ver sus reglas.',
      plScenHead: 'Escenarios guardados (comparativa)',
      plColRoute: 'Ruta',
      plColLegs: 'Tramos',
      plColCost: 'Coste est.',
      plColTransit: 'Restricciones de tránsito',
      plRemove: 'Quitar',
      plStopIsDest: '{code} es el mismo aeropuerto de destino. Elige otra escala.',
      plNoScen: 'Aún no hay escenarios guardados. Crea una ruta y pulsa «Guardar escenario».',
      plStopIsOrigin: '{code} es el mismo aeropuerto de salida. Elige otra escala.',
      plStopDup: '{code} ya está añadido como escala.',
      cmpTitle: 'Compare Pro — 5 Aerolíneas y Filtros Avanzados',
      cmpSub: 'Compara hasta 5 aerolíneas a la vez, filtra por Cargo/AVIH, braquicéfalos y peso exacto, y exporta un PDF Cliente.',
      cmpTeaser: 'Desbloquea comparación de 4–5 aerolíneas, filtros Cargo/AVIH, braquicéfalos, peso exacto y PDF Cliente.',
      cmpCargo: 'Cargo / AVIH disponible',
      cmpBrachy: 'Política braquicéfalos',
      cmpBrachyAll: 'Todas las políticas',
      cmpBrachyOk: 'Permitidos (cabina o carga)',
      cmpBrachyNoBan: 'Sin prohibición total listada',
      cmpWeight: 'Peso exacto mascota + transportín',
      cmpMatches: '{n} aerolíneas compatibles',
      cmpApply5: 'Comparar top 5',
      fitTitle: 'Carrier Fit Pro — Peso Volumétrico Cargo y Ficha IATA',
      fitSub: 'Calcula el peso volumétrico IATA (L × A × H / 6000) frente al peso real y exporta la ficha IATA con tu marca.',
      fitTeaser: 'Desbloquea el cálculo de peso volumétrico IATA (L × A × H / 6000) + ficha de medidas IATA en PDF.',
      fitActual: 'Peso real mascota + transportín',
      fitVol: 'Peso volumétrico IATA (L × A × H / 6000)',
      fitCharge: 'Peso facturable (el mayor)',
      fitExport: 'Exportar Ficha IATA (PDF)',
      fitMetric: 'Métrica',
      fitKg: 'Kilogramos (kg)',
      fitLb: 'Libras (lb)',
      fitFormula: 'Fórmula / Notas',
      passTitle: 'Passport Pro — Marca Blanca y Expediente Multi-Mascota',
      passSub: 'Personaliza con el nombre y logo de tu agencia, añade varias mascotas y exporta un PDF listo para el cliente.',
      passTeaser: 'Desbloquea marca blanca de agencia, expedientes multi-mascota y exportación PDF cliente.',
      passAgencyName: 'Nombre de agencia (marca blanca)',
      passAgencyLogo: 'Logo de agencia (PNG/JPG/SVG)',
      passSaveBrand: 'Guardar marca',
      passAddPet: '+ Añadir mascota',
      passPet: 'Mascota',
      passName: 'Nombre',
      passSpecies: 'Especie',
      passDog: 'Perro',
      passCat: 'Gato',
      passChip: 'Microchip ISO (15 dígitos)',
      passRabies: 'Fecha vacuna rabia',
      passTiter: 'Fecha titulación FAVN',
      passExport: 'Exportar Expediente PDF Cliente',
      cgTitle: 'Country Guides Pro — Autoridades Oficiales',
      cgSub: 'Autoridades oficiales y enlaces veterinarios extraídos de esta guía. Alertas de cambios de normas: próximamente.',
      cgTeaser: 'Desbloquea el panel de Autoridades Oficiales y Contactos Veterinarios. Alertas de cambios de normas: próximamente.',
      cgAuthority: 'Autoridad oficial / Recurso',
      cgDomain: 'Dominio verificado',
      cgLastCheck: 'Verificado en esta página',
      apTitle: 'Airports Pro — Cargo / PIF / Veterinario',
      apSub: 'Referencias verificadas de veterinario, áreas de alivio y cargo/PIF de este aeropuerto. Alertas de cambios de normas: próximamente.',
      apTeaser: 'Desbloquea el panel rápido Cargo / PIF / Veterinario. Alertas de cambios de normas: próximamente.',
      apSection: 'Sección / Contacto',
      apDetail: 'Detalles verificados',
      apCorridor: 'Planificar desde este aeropuerto →'
    },
    it: {
      line8: 'Linea 8 · Pro',
      unlocked: 'Sbloccato',
      unlockCta: 'Sblocca con Pet Desk Pro →',
      accessCta: 'Accesso Pro →',
      lockedTip: 'Stazione Pet Desk Pro — clicca per sbloccare',
      agencyLabel: 'Agenzia',
      defaultAgency: 'La tua Agenzia',
      exportPdf: 'Esporta PDF Cliente',
      copyBtn: 'Copia riepilogo',
      copied: 'Copiato ✓',
      deskAlerts: 'Apri Pet Desk →',
      plTitle: 'Planner Pro — Scali Multi-Tratta & Scenari',
      plSub: 'Crea rotte multi-scalo, verifica le regole di transito, confronta 2–3 scenari ed esporta un PDF Cliente brandizzato.',
      plTeaser: 'Sblocca rotte multi-scalo, regole di transito, confronto di 2–3 scenari ed export PDF Cliente.',
      plAddLeg: '+ Aggiungi scalo',
      plSaveScen: 'Salva scenario',
      plClearScen: 'Cancella',
      plNoLegs: 'Volo diretto (nessuno scalo aggiunto). Aggiungi un hub sopra per vedere le regole di transito.',
      plScenHead: 'Scenari salvati (confronto)',
      plColRoute: 'Rotta',
      plColLegs: 'Tratte',
      plColCost: 'Costo stim.',
      plColTransit: 'Vincoli di transito',
      plRemove: 'Rimuovi',
      plNoScen: 'Nessuno scenario salvato. Crea un itinerario e premi «Salva scenario».',
      plStopIsDest: '{code} coincide con l’aeroporto di destinazione. Scegli un altro scalo.',
      plStopIsOrigin: '{code} coincide con l’aeroporto di partenza. Scegli un altro scalo.',
      plStopDup: '{code} è già stato aggiunto come scalo.',
      cmpTitle: 'Compare Pro — 5 Compagnie & Filtri Avanzati',
      cmpSub: 'Confronta fino a 5 compagnie, filtra per Cargo/AVIH, brachicefali e peso esatto, ed esporta un PDF Cliente.',
      cmpTeaser: 'Sblocca confronto 4–5 compagnie, filtri Cargo/AVIH, brachicefali, peso esatto ed export PDF Cliente.',
      cmpCargo: 'Cargo / AVIH disponibile',
      cmpBrachy: 'Politica brachicefali',
      cmpBrachyAll: 'Tutte le politiche',
      cmpBrachyOk: 'Ammessi (cabina o cargo)',
      cmpBrachyNoBan: 'Nessun divieto totale elencato',
      cmpWeight: 'Peso esatto animale + trasportino',
      cmpMatches: '{n} compagnie compatibili',
      cmpApply5: 'Confronta top 5',
      fitTitle: 'Carrier Fit Pro — Peso Volumetrico Cargo & Scheda IATA',
      fitSub: 'Calcola il peso volumetrico IATA (L × P × H / 6000) vs. peso reale ed esporta la scheda IATA brandizzata.',
      fitTeaser: 'Sblocca il calcolo peso volumetrico IATA (L × P × H / 6000) + scheda misure IATA esportabile in PDF.',
      fitActual: 'Peso reale animale + trasportino',
      fitVol: 'Peso volumetrico IATA (L × P × H / 6000)',
      fitCharge: 'Peso tassabile (il maggiore)',
      fitExport: 'Esporta Scheda IATA (PDF)',
      fitMetric: 'Metrica',
      fitKg: 'Chilogrammi (kg)',
      fitLb: 'Libbre (lb)',
      fitFormula: 'Formula / Note',
      passTitle: 'Passport Pro — White-Label & Dossier Multi-Animale',
      passSub: 'Personalizza con nome e logo agenzia, gestisci più animali sullo stesso viaggio ed esporta un PDF Cliente.',
      passTeaser: 'Sblocca branding white-label, dossier multi-animale ed export PDF pronto per il cliente.',
      passAgencyName: 'Nome agenzia (white-label)',
      passAgencyLogo: 'Logo agenzia (PNG/JPG/SVG)',
      passSaveBrand: 'Salva brand',
      passAddPet: '+ Aggiungi animale',
      passPet: 'Animale',
      passName: 'Nome',
      passSpecies: 'Specie',
      passDog: 'Cane',
      passCat: 'Gatto',
      passChip: 'Microchip ISO (15 cifre)',
      passRabies: 'Data vaccino rabbia',
      passTiter: 'Data titolazione FAVN',
      passExport: 'Esporta Dossier PDF Cliente',
      cgTitle: 'Country Guides Pro — Autorità Ufficiali',
      cgSub: 'Autorità governative e link veterinari estratti da questa guida. Avvisi sui cambiamenti delle regole: prossimamente.',
      cgTeaser: 'Sblocca il pannello Autorità Ufficiali e Contatti Veterinari. Avvisi sui cambiamenti delle regole: prossimamente.',
      cgAuthority: 'Autorità ufficiale / Risorsa',
      cgDomain: 'Dominio verificato',
      cgLastCheck: 'Verificato su questa pagina',
      apTitle: 'Airports Pro — Contatti Cargo / PIF / Vet',
      apSub: 'Riferimenti verificati vet, aree cani e cargo/PIF estratti da questa scheda aeroporto. Avvisi sui cambiamenti delle regole: prossimamente.',
      apTeaser: 'Sblocca il pannello rapido Cargo / PIF / Vet. Avvisi sui cambiamenti delle regole: prossimamente.',
      apSection: 'Sezione / Contatto',
      apDetail: 'Dettagli verificati',
      apCorridor: 'Pianifica da questo aeroporto →'
    },
    de: {
      line8: 'Linie 8 · Pro',
      unlocked: 'Freigeschaltet',
      unlockCta: 'Mit Pet Desk Pro freischalten →',
      accessCta: 'Pro-Zugang →',
      lockedTip: 'Pet Desk Pro Station — zum Freischalten klicken',
      agencyLabel: 'Agentur',
      defaultAgency: 'Ihre Agentur',
      exportPdf: 'Kunden-PDF exportieren',
      copyBtn: 'Zusammenfassung kopieren',
      copied: 'Kopiert ✓',
      deskAlerts: 'Pet Desk öffnen →',
      plTitle: 'Planner Pro — Multi-Stopp-Transit & Szenarien',
      plSub: 'Erstellen Sie Multi-Stopp-Routen, prüfen Sie Transitregeln, vergleichen Sie 2–3 Szenarien und exportieren Sie ein Kunden-PDF.',
      plTeaser: 'Schalten Sie Multi-Stopp-Routing, Transitregeln, 2–3 Szenariovergleiche und Kunden-PDF-Export frei.',
      plAddLeg: '+ Transit-Hub hinzufügen',
      plSaveScen: 'Szenario speichern',
      plClearScen: 'Leeren',
      plNoLegs: 'Direktflug (kein Transit-Hub hinzugefügt). Wählen Sie oben einen Hub für Transitregeln.',
      plScenHead: 'Gespeicherte Szenarien (Vergleich)',
      plColRoute: 'Route',
      plColLegs: 'Abschnitte',
      plColCost: 'Gesch. Kosten',
      plColTransit: 'Transit-Auflagen',
      plNoScen: 'Noch kein gespeichertes Szenario. Erstellen Sie eine Route und klicken Sie auf „Szenario speichern“.',
      plRemove: 'Entfernen',
      plStopIsDest: '{code} ist derselbe Flughafen wie das Ziel. Wählen Sie einen anderen Transit-Hub.',
      plStopIsOrigin: '{code} ist derselbe Flughafen wie der Abflug. Wählen Sie einen anderen Transit-Hub.',
      plStopDup: '{code} wurde bereits als Transit-Hub hinzugefügt.',
      cmpTitle: 'Compare Pro — 5 Airlines & Profi-Filter',
      cmpSub: 'Vergleichen Sie bis zu 5 Airlines gleichzeitig, filtern Sie nach Cargo/AVIH, Brachyzephalen und exaktem Gewicht + Kunden-PDF.',
      cmpTeaser: 'Schalten Sie 4–5 Airline-Vergleich, Cargo/AVIH- & Brachyzephalen-Filter, Gewichtsfilter und Kunden-PDF frei.',
      cmpCargo: 'Cargo / AVIH verfügbar',
      cmpBrachy: 'Brachyzephalen-Regel',
      cmpBrachyAll: 'Alle Regeln',
      cmpBrachyOk: 'Erlaubt (Kabine oder Cargo)',
      cmpBrachyNoBan: 'Kein vollständiges Verbot',
      cmpWeight: 'Exaktes Gewicht Tier + Box',
      cmpMatches: '{n} passende Airlines',
      cmpApply5: 'Top 5 vergleichen',
      fitTitle: 'Carrier Fit Pro — Cargo-Volumengewicht & IATA-Blatt',
      fitSub: 'Berechnen Sie das IATA-Volumengewicht (L × B × H / 6000) vs. Realgewicht und exportieren Sie das IATA-Messblatt.',
      fitTeaser: 'Schalten Sie den IATA-Volumengewichtsrechner (L × B × H / 6000) + exportierbares IATA-Messblatt frei.',
      fitActual: 'Tatsächliches Gewicht Tier + Box',
      fitVol: 'IATA-Volumengewicht (L × B × H / 6000)',
      fitCharge: 'Frachtpflichtiges Gewicht (höherer Wert)',
      fitExport: 'IATA-Messblatt exportieren (PDF)',
      fitMetric: 'Kennzahl',
      fitKg: 'Kilogramm (kg)',
      fitLb: 'Pfund (lb)',
      fitFormula: 'Formel / Hinweis',
      passTitle: 'Passport Pro — White-Label & Mehr-Tier-Dossier',
      passSub: 'Agentur-Logo & Name einbinden, mehrere Tiere pro Reise verwalten und Kunden-PDF exportieren.',
      passTeaser: 'Schalten Sie White-Label-Branding, Mehr-Tier-Dossiers und Kunden-PDF-Export frei.',
      passAgencyName: 'Agenturname (White-Label)',
      passAgencyLogo: 'Agenturlogo (PNG/JPG/SVG)',
      passSaveBrand: 'Speichern',
      passAddPet: '+ Tier hinzufügen',
      passPet: 'Tier',
      passName: 'Name',
      passSpecies: 'Tierart',
      passDog: 'Hund',
      passCat: 'Katze',
      passChip: 'ISO-Mikrochip (15 Ziffern)',
      passRabies: 'Tollwutimpfung',
      passTiter: 'FAVN-Titer-Datum',
      passExport: 'Kunden-PDF-Dossier exportieren',
      cgTitle: 'Country Guides Pro — Offizielle Behörden',
      cgSub: 'Verifizierte Behörden- und Grenztierarzt-Links direkt aus diesem Guide. Benachrichtigungen bei Regeländerungen: demnächst.',
      cgTeaser: 'Schalten Sie die Schnellübersicht Offizielle Behörden & Grenztierärzte frei. Benachrichtigungen bei Regeländerungen: demnächst.',
      cgAuthority: 'Behörde / Quelle',
      cgDomain: 'Verifizierte Domain',
      cgLastCheck: 'Auf dieser Seite geprüft',
      apTitle: 'Airports Pro — Cargo / Grenzkontrolle / Tierarzt',
      apSub: 'Verifizierte Tierarzt-, Relief- und Cargo/BIP-Infos aus diesem Flughafen-Guide. Benachrichtigungen bei Regeländerungen: demnächst.',
      apTeaser: 'Schalten Sie das Flughafen-Briefing Cargo / BIP / Tierarzt frei. Benachrichtigungen bei Regeländerungen: demnächst.',
      apSection: 'Bereich / Kontakt',
      apDetail: 'Verifizierte Angaben',
      apCorridor: 'Ab diesem Flughafen planen →'
    },
    ja: {
      line8: 'ライン8 · Pro',
      unlocked: '解除済み',
      unlockCta: 'Pet Desk Proで解除 →',
      accessCta: 'Proアクセス →',
      lockedTip: 'Pet Desk Pro ステーション — クリックして解除',
      agencyLabel: '代理店',
      defaultAgency: '貴社名',
      exportPdf: 'クライアントPDF出力',
      copyBtn: '要約をコピー',
      copied: 'コピー済み ✓',
      deskAlerts: 'Pet Deskを開く →',
      plTitle: 'Planner Pro — 乗継ルート作成＆シナリオ比較',
      plSub: '乗継ハブを追加してトランジット規則を確認し、2〜3シナリオを比較して代理店ロゴ付きPDFを出力できます。',
      plTeaser: '乗継ルート作成、トランジット規則、2〜3シナリオ比較、代理店PDF出力を解除します。',
      plAddLeg: '+ 乗継ハブを追加',
      plSaveScen: 'シナリオ保存',
      plClearScen: 'クリア',
      plNoLegs: '直行ルート（乗継未設定）。上から乗継ハブを追加すると規則を確認できます。',
      plScenHead: '保存済みシナリオ比較',
      plColRoute: 'ルート',
      plColLegs: '区間数',
      plColCost: '概算費用',
      plNoScen: '保存されたシナリオはまだありません。ルートを作成して「シナリオ保存」を押してください。',
      plColTransit: '乗継条件',
      plRemove: '削除',
      plStopIsDest: '{code} は到着空港と同じです。別の乗継ハブを選んでください。',
      plStopIsOrigin: '{code} は出発空港と同じです。別の乗継ハブを選んでください。',
      plStopDup: '{code} はすでに乗継ハブとして追加されています。',
      cmpTitle: 'Compare Pro — 5社同時比較＆高度フィルター',
      cmpSub: '最大5社を同時比較。貨物/AVIH・短頭種規定・正確な総重量で絞り込み、クライアントPDFを出力します。',
      cmpTeaser: '4〜5社同時比較、貨物/AVIH・短頭種・総重量フィルター、クライアントPDF出力を解除します。',
      cmpCargo: '貨物 / AVIH 対応',
      cmpBrachy: '短頭種規定',
      cmpBrachyAll: 'すべて',
      cmpBrachyOk: '可（客室または貨物）',
      cmpBrachyNoBan: '全面禁止なし',
      cmpWeight: 'ペット＋キャリー総重量',
      cmpMatches: '{n}社が該当',
      cmpApply5: '上位5社を比較表へ',
      fitTitle: 'Carrier Fit Pro — 貨物容積重量＆IATA計測シート',
      fitSub: 'IATA容積重量（L×W×H÷6000）と実重量を比較し、代理店ブランド付きIATA計測シートをPDF出力します。',
      fitTeaser: 'IATA貨物容積重量（L×W×H÷6000）計算とIATA計測シートPDF出力を解除します。',
      fitActual: '実重量（ペット＋クレート）',
      fitVol: 'IATA容積重量 (L × W × H / 6000)',
      fitCharge: '課金重量（大きい方）',
      fitExport: 'IATA計測シート出力 (PDF)',
      fitMetric: '項目',
      fitKg: 'キログラム (kg)',
      fitLb: 'ポンド (lb)',
      fitFormula: '計算式・備考',
      passTitle: 'Passport Pro — ホワイトラベル＆複数頭ドシエ',
      passSub: '代理店名・ロゴを反映し、同一渡航の複数頭データを管理してクライアント向けPDFを出力します。',
      passTeaser: '代理店ホワイトラベル、複数頭ドシエ管理、クライアントPDF出力を解除します。',
      passAgencyName: '代理店名（ホワイトラベル）',
      passAgencyLogo: '代理店ロゴ (PNG/JPG/SVG)',
      passSaveBrand: '保存',
      passAddPet: '+ ペット追加',
      passPet: 'ペット',
      passName: '名前',
      passSpecies: '種類',
      passDog: '犬',
      passCat: '猫',
      passChip: 'ISOマイクロチップ (15桁)',
      passRabies: '狂犬病ワクチン日',
      passTiter: 'FAVN抗体価検査日',
      passExport: 'クライアントPDFドシエ出力',
      cgTitle: 'Country Guides Pro — 公式当局リンク',
      cgSub: 'このガイド掲載の検証済み公的機関・検疫リンク一覧。規制変更通知：近日公開',
      cgTeaser: '公的検疫当局クイック一覧を解除します。規制変更通知：近日公開',
      cgAuthority: '公式機関・リソース',
      cgDomain: '検証済みドメイン',
      cgLastCheck: 'ページ検証情報',
      apTitle: 'Airports Pro — 貨物・検疫・動物病院',
      apSub: 'この空港ガイド掲載の緊急動物病院・リリーフエリア・貨物/BIP情報。規制変更通知：近日公開',
      apTeaser: '空港貨物・BIP・動物病院クイックブリーフィングを解除します。規制変更通知：近日公開',
      apSection: '空港セクション・連絡先',
      apDetail: 'ページ掲載の確認済み情報',
      apCorridor: 'この空港から計画 →'
    },
    ko: {
      line8: '8호선 · Pro',
      unlocked: '잠금 해제됨',
      unlockCta: 'Pet Desk Pro로 잠금 해제 →',
      accessCta: 'Pro 이용 →',
      lockedTip: 'Pet Desk Pro 스테이션 — 클릭하여 잠금 해제',
      agencyLabel: '에이전시',
      defaultAgency: '내 에이전시',
      exportPdf: '클라이언트 PDF 내보내기',
      copyBtn: '요약 복사',
      copied: '복사됨 ✓',
      deskAlerts: 'Pet Desk 열기 →',
      plTitle: 'Planner Pro — 다구간 경유 및 시나리오 비교',
      plSub: '경유 공항을 추가해 환승 규정을 확인하고, 2–3개 시나리오를 비교하며 브랜드 클라이언트 PDF를 내보냅니다.',
      plTeaser: '다구간 경유 경로, 환승 반려동물 규정, 2–3개 시나리오 비교 및 브랜드 PDF 내보내기를 잠금 해제합니다.',
      plAddLeg: '+ 경유 허브 추가',
      plSaveScen: '시나리오 저장',
      plClearScen: '초기화',
      plNoLegs: '직항 경로(경유 없음). 위에서 경유 허브를 추가하면 환승 규정을 볼 수 있습니다.',
      plScenHead: '저장된 경로 시나리오 비교',
      plColRoute: '경로',
      plColLegs: '구간',
      plNoScen: '저장된 시나리오가 아직 없습니다. 경로를 만든 뒤 “시나리오 저장”을 누르세요.',
      plColCost: '예상 비용',
      plColTransit: '환승 유의사항',
      plRemove: '삭제',
      plStopIsDest: '{code}은(는) 도착 공항과 같습니다. 다른 경유 허브를 선택하세요.',
      plStopIsOrigin: '{code}은(는) 출발 공항과 같습니다. 다른 경유 허브를 선택하세요.',
      plStopDup: '{code}은(는) 이미 경유 허브로 추가되어 있습니다.',
      cmpTitle: 'Compare Pro — 5개 항공사 비교 및 고급 필터',
      cmpSub: '최대 5개 항공사를 동시 비교하고, 화물/AVIH·단두종 규정·정확한 총중량으로 필터링한 뒤 PDF로 내보냅니다.',
      cmpTeaser: '4–5개 항공사 비교, 화물/AVIH·단두종·정확한 무게 필터 및 클라이언트 PDF 내보내기를 잠금 해제합니다.',
      cmpCargo: '화물 / AVIH 가능',
      cmpBrachy: '단두종 규정',
      cmpBrachyAll: '전체 규정',
      cmpBrachyOk: '허용 (기내 또는 화물)',
      cmpBrachyNoBan: '전면 금지 없음',
      cmpWeight: '정확한 반려동물 + 캐리어 무게',
      cmpMatches: '{n}개 항공사 일치',
      cmpApply5: '상위 5개 비교표 적용',
      fitTitle: 'Carrier Fit Pro — 화물 부피중량 & IATA 측정표',
      fitSub: 'IATA 화물 부피중량(L×W×H÷6000)과 실중량을 계산하고 브랜드 IATA 측정표를 PDF로 내보냅니다.',
      fitTeaser: 'IATA 화물 부피중량(L×W×H÷6000) 계산기 및 IATA 측정표 PDF 내보내기를 잠금 해제합니다.',
      fitActual: '실제 무게 (반려동물 + 켄넬)',
      fitVol: 'IATA 부피중량 (L × W × H / 6000)',
      fitCharge: '청구 중량 (둘 중 큰 값)',
      fitExport: 'IATA 측정표 내보내기 (PDF)',
      fitMetric: '항목',
      fitKg: '킬로그램 (kg)',
      fitLb: '파운드 (lb)',
      fitFormula: '계산식 / 비고',
      passTitle: 'Passport Pro — 화이트라벨 & 다두(Multi-Pet) 서류철',
      passSub: '에이전시 이름과 로고를 적용하고, 같은 여행의 여러 반려동물을 관리해 클라이언트 PDF를 내보냅니다.',
      passTeaser: '에이전시 화이트라벨, 다두 서류철 관리 및 클라이언트 PDF 내보내기를 잠금 해제합니다.',
      passAgencyName: '에이전시 이름 (화이트라벨)',
      passAgencyLogo: '에이전시 로고 (PNG/JPG/SVG)',
      passSaveBrand: '저장',
      passAddPet: '+ 반려동물 추가',
      passPet: '반려동물',
      passName: '이름',
      passSpecies: '종류',
      passDog: '강아지',
      passCat: '고양이',
      passChip: 'ISO 마이크로칩 (15자리)',
      passRabies: '광견병 접종일',
      passTiter: 'FAVN 항체가 검사일',
      passExport: '클라이언트 PDF 서류철 내보내기',
      cgTitle: 'Country Guides Pro — 공식 검역 당국',
      cgSub: '이 가이드에 수록된 검증된 정부·검역 기관 링크 요약. 규정 변경 알림: 곧 제공 예정.',
      cgTeaser: '공식 검역 당국 및 국경 수의사 빠른 연락처 요약을 잠금 해제합니다. 규정 변경 알림: 곧 제공 예정.',
      cgAuthority: '공식 기관 / 리소스',
      cgDomain: '검증된 도메인',
      cgLastCheck: '페이지 검증 정보',
      apTitle: 'Airports Pro — 화물 / BIP / 수의사 브리핑',
      apSub: '이 공항 가이드의 검증된 응급 수의사, 펫 릴리프, 화물/BIP 정보. 규정 변경 알림: 곧 제공 예정.',
      apTeaser: '공항 화물 / BIP / 수의사 빠른 브리핑을 잠금 해제합니다. 규정 변경 알림: 곧 제공 예정.',
      apSection: '공항 섹션 / 정보',
      apDetail: '페이지 검증 내용',
      apCorridor: '이 공항에서 일정 계획 →'
    }
  };

  function tr(k, vars) {
    var s = (I18N[LANG] && I18N[LANG][k]) || I18N.en[k] || k;
    if (vars) {
      Object.keys(vars).forEach(function (n) {
        s = s.split('{' + n + '}').join(vars[n]);
      });
    }
    return s;
  }

  function brandChipHtml() {
    var b = getBrand();
    var name = b.name || tr('defaultAgency');
    var img = b.logo ? '<img src="' + esc(b.logo) + '" alt="' + esc(name) + '">' : '';
    return '<span class="pcc-pro-brand-chip">' + img + '<span>' + esc(name) + '</span></span>';
  }

  function openBrandedPrint(title, bodyHtml, plannerExport) {
    var b = getBrand();
    var agency = b.name || tr('defaultAgency');
    var logoHtml = b.logo ? '<img src="' + esc(b.logo) + '" alt="" style="height:40px;max-width:140px;object-fit:contain;">' : '';
    var todayStr = new Date().toISOString().slice(0, 10);
    var html = '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(title) + '</title>' +
      (plannerExport && (LANG === 'ja' || LANG === 'ko') ? '<style>body{font-family:' + (LANG === 'ja' ? '"Noto Sans CJK JP","Noto Sans JP",YuGothic,Meiryo,sans-serif!important' : '"Noto Sans CJK KR","Noto Sans KR",Malgun Gothic,sans-serif!important') + '}</style>' : '') +
      (plannerExport ? '<meta name="viewport" content="width=device-width,initial-scale=1"><style>' +
      '@media print{ul{padding-left:20px}li,.pcc-pro-transit-item,.box,.hdr{break-inside:avoid;page-break-inside:avoid}tr{break-inside:auto;page-break-inside:auto}thead{display:table-header-group}h3{break-after:avoid;page-break-after:avoid}p,li,td{orphans:3;widows:3}table{table-layout:fixed}th:nth-child(1),td:nth-child(1){width:17%}th:nth-child(2),td:nth-child(2){width:9%}th:nth-child(3),td:nth-child(3){width:14%}th:nth-child(4),td:nth-child(4){width:60%}td,th,li{overflow-wrap:anywhere}.foot{break-inside:avoid}}a{color:#123b8c;text-decoration:underline;overflow-wrap:anywhere}a,a:visited,a *{color:#123b8c;-webkit-text-fill-color:#123b8c;}.pcc-pro-transit-meta{margin-top:5px;font-size:.9em;color:#334155}.pcc-pro-transit-item+ .pcc-pro-transit-item{margin-top:10px}' +
      '@media screen and (max-width:640px){body{margin:12px;overflow-wrap:anywhere}.hdr{flex-wrap:wrap;gap:8px}ul{padding-left:20px}table,tbody,tr,td{display:block;width:100%;box-sizing:border-box}thead{display:none}tr{margin-bottom:12px}td:before{content:attr(data-label);display:block;font-weight:700;margin-bottom:3px}}' +
      '</style>' : '') +
      '<style>' +
      'body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#061c3d;margin:28px;line-height:1.45}' +
      '.hdr{display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #404fa9;padding-bottom:12px;margin-bottom:18px}' +
      '.hdr-left{display:flex;align-items:center;gap:12px}' +
      '.hdr-title{margin:0;font-size:20px;color:#061c3d}' +
      '.hdr-meta{font-size:12px;color:#475569;text-align:right}' +
      'table{width:100%;border-collapse:collapse;margin:12px 0 18px;font-size:13px}' +
      'th{background:#061c3d;color:#f5dc96;text-align:left;padding:8px;border:1px solid #404fa9}' +
      'td{padding:8px;border:1px solid #cbd5e1;vertical-align:top}' +
      '.box{border:1.5px solid #404fa9;background:#f7f4ec;padding:12px 14px;margin:12px 0}' +
      '.foot{margin-top:24px;padding-top:10px;border-top:1px solid #cbd5e1;font-size:11px;color:#475569}' +
      '@media print{body{margin:14mm}button{display:none!important}}' +
      '</style></head><body>' +
      '<div class="hdr"><div class="hdr-left">' + logoHtml + '<div><h1 class="hdr-title">' + esc(title) + '</h1><div style="font-size:13px;font-weight:700;color:#404fa9">' + esc(agency) + '</div></div></div>' +
      '<div class="hdr-meta"><div>Date: ' + esc(todayStr) + '</div><div>Powered by <span translate="no">PetPolicyCheck</span> · <span translate="no">Pet Desk Pro</span></div></div></div>' +
      bodyHtml +
      '<div class="foot">Prepared with <span translate="no">PetPolicyCheck</span> (<span translate="no">Pet Desk Pro</span> · Line 8). Always verify final airline &amp; official border requirements prior to departure.</div>' +
      '<p style="margin-top:16px"><button onclick="window.print()" style="padding:8px 16px;background:#404fa9;color:#fff;border:1px solid #e8c468;font-weight:700;cursor:pointer">Print / Save PDF</button></p>' +
      '</body></html>';
    var w = window.open('', '_blank', 'width=960,height=780');
    if (w) {
      w.document.open();
      w.document.write(html);
      w.document.close();
    }
  }

  function buildTeaser(titleKey, teaserKey) {
    var sec = D.createElement('section');
    sec.className = 'pcc-pro-panel pcc-pro-station pcc-pro-teaser';
    sec.setAttribute('aria-label', tr(titleKey));
    sec.innerHTML =
      '<div class="pcc-pro-station__hd">' +
        '<div class="pcc-pro-station__title-wrap">' +
          '<span class="pcc-pro-badge" translate="no">' + esc(tr('line8')) + '</span>' +
          '<strong class="pcc-pro-station__title">' + esc(tr(titleKey)) + '</strong>' +
        '</div>' +
      '</div>' +
      '<div class="pcc-pro-teaser__row">' +
        '<div class="pcc-pro-teaser__copy"><span>' + esc(tr(teaserKey)) + '</span></div>' +
        '<a class="pcc-pro-btn" href="' + esc(PFX + '/pro/') + '">' + esc(tr('unlockCta')) + '</a>' +
      '</div>';
    return sec;
  }

  /* === Line 8 /hub/ & Metro Drawer sync === */
  function syncMetroProStations() {
    var nodes = D.querySelectorAll('.is-pro-ghost, [data-pro-locked="1"]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (ACTIVE) {
        el.removeAttribute('data-pro-locked');
        el.setAttribute('data-pro-unlocked', '1');
        if (el.tagName === 'A') el.setAttribute('title', tr('line8') + ' — ' + tr('unlocked'));
      } else {
        el.setAttribute('data-pro-locked', '1');
        if (el.tagName === 'A' && !el.getAttribute('title')) {
          el.setAttribute('title', tr('lockedTip'));
        }
      }
    }
  }

  /* === Planner Pro transit hubs: sourced rules checked on 29 December 2026 === */
  var TRANSIT_HUBS = [
    { iata: 'CDG', city: 'Paris', country: 'France', guide: '/countries/france.html', airport: '/airport/CDG/',rule: "If your dog or cat stays in the international transit area and does not enter EU territory, the European Commission says no specific EU pet entry rules apply. If it leaves that area, even by accident, full EU entry rules and an animal health certificate apply. At CDG, KLM says pets on its connections are not transferred automatically and must be collected and checked in again, which can mean entering France. Check with your airline whether the pet stays airside.", sources: [["@ec", "https://food.ec.europa.eu/animals/live-animal-movements/dogs-cats-and-ferrets/faqs_en"], ["KLM", "https://www.klm.com/information/pets/reservation"]] },
    { iata: 'FRA', city: 'Frankfurt', country: 'Germany', guide: '/countries/germany.html', airport: '/airport/FRA/',rule: "Pets in the hold are cared for at Frankfurt; for connections over 3 hours they go to the Animal Lounge (Lufthansa Cargo), and the airport says this longer care is only possible if the pet meets EU entry requirements. A private pet travelling between two non-EU countries does not have to meet EU entry rules only if it stays in the international transit area. A single ticket does not by itself guarantee this.", sources: [["Frankfurt Airport", "https://www.frankfurt-airport.com/en/faqs/faq-overview/faqs-pets.html"], ["@ec", "https://food.ec.europa.eu/animals/live-animal-movements/dogs-cats-and-ferrets/faqs_en"]] },
    { iata: 'AMS', city: 'Amsterdam', country: 'Netherlands', guide: '/countries/netherlands.html', airport: '/airport/AMS/',rule: "For a dog or cat travelling from one non-EU country to another via the Netherlands, the NVWA says EU import requirements apply unless the pet stays in the international transit area, and a pet travelling as cargo that waits in an airport shed must meet EU import requirements and is inspected. A single booking is not the legal test. On KLM, a hold pet with a Schiphol connection of 3 hours or more must be booked through KLM Cargo.", sources: [["NVWA", "https://english.nvwa.nl/topics/travelling-to-the-netherlands-with-your-dog-or-cat/travelling-with-your-pet-from-a-country-outside-the-eu-via-the-netherlands"], ["KLM", "https://www.klm.com/information/pets/reservation"]] },
    { iata: 'LHR', city: 'London Heathrow', country: 'United Kingdom', guide: '/countries/uk.html', airport: '/airport/LHR/',rule: "Pets entering Great Britain by plane must travel as cargo, except on a private charter or as a recognised assistance dog. At Heathrow they must be booked as manifest cargo. A stopover without going through customs can avoid quarantine if the pet arrives and leaves within 48 hours and stays in a holding facility. A transit licence is described when arrival and departure are at different ports or airports.", sources: [["GOV.UK · @ukEntry", "https://www.gov.uk/bring-pet-to-great-britain/travel-routes-pets"], ["GOV.UK · @ukTransit", "https://www.gov.uk/guidance/put-your-pet-in-rabies-quarantine"], ["Heathrow Animal Reception Centre", "https://www.cityoflondon.gov.uk/services/animal-health-welfare/heathrow-animal-reception-centre/importing-your-dog-cat-or-ferret"]] },
    { iata: 'IST', city: 'Istanbul', country: 'Turkey', guide: '/countries/turkey.html', airport: '/airport/IST/',rule: "The Istanbul Airport veterinary border inspection post says transit passengers continuing to another country do not have to meet Turkey's pet entry conditions, including the rabies antibody test, provided the pet does not enter Turkey. The destination country's rules still apply. The exemption is not limited to Turkish Airlines or to a single booking. If the pet has to be collected and checked in again, it may be treated as entering Turkey.", sources: [["Istanbul Airport Veterinary Border Control Point", "https://vskn.tarimorman.gov.tr/ataturk/Sayfalar/Detay.aspx?TermStoreId=368e785b-af33-487d-a98d-c11d5495130b&TermSetId=b7a9fd8b-b66d-4d36-8231-6d9cd8020324&TermId=649fe6ef-fb45-4790-872c-c558dba89f43&UrlSuffix=16/Kedi-Kopek-Gelincik-Seyahati"]] },
    { iata: 'DXB', city: 'Dubai', country: 'UAE', guide: '/countries/uae.html', airport: '/airport/DXB/',rule: "For air transit at the same UAE airport, MOCCAE says a transit permit is not required, but the animals must be kept isolated from other animals. A prior transit permit is required when cats or dogs pass through UAE territory as a transit consignment. Emirates does not permit pets in the cabin, with the exception of falcons between Dubai and certain destinations in Pakistan. flydubai says that generally you won't be allowed to carry any animals on board its flights in the cabin. These are airline rules, not a confirmed UAE ban on every cabin arrival at DXB.", sources: [["MOCCAE", "https://moccae.gov.ae/en/services/import-permit-pets"], ["Emirates", "https://www.emirates.com/us/english/before-you-fly/baggage/unusual-baggage-and-special-allowances"], ["flydubai", "https://www.flydubai.com/en/flying-with-us/baggage/special-baggage"]] },
    { iata: 'ICN', city: 'Seoul Incheon', country: 'South Korea', guide: '/countries/south-korea.html', airport: '/airport/ICN/',rule: "We could not find an official APQA statement that a single-booking airside transit at Incheon avoids the Korean rabies antibody test. Do not rely on that. If the pet enters Korea, APQA import rules apply, including a microchip and, except for pets under 90 days or from listed rabies-free regions, a rabies antibody test. Confirm any transit arrangement with APQA and the airline before booking.", sources: [["APQA · @icnImport", "https://www.apqa.go.kr/livestock/qua/livestock_newdog_hygiene_inf.jsp"], ["APQA · FAQ", "https://www.apqa.go.kr/livestock/qua/livestock_faq.jsp"]] },
    { iata: 'NRT', city: 'Tokyo Narita', country: 'Japan', guide: '/countries/japan.html', airport: '/airport/NRT/',rule: "Japan's Animal Quarantine Service allows transhipment of dogs, cats and rabbits only if the animal stays in the restricted area of the same airport. Dogs and rabbits also need a government health certificate and advance notice through the airline. A change of airline, airport or transport mode, for example from cabin to cargo, may mean Japanese entry rules apply. Those rules can include a 180-day wait after the rabies antibody test for pets from non-designated regions, but leaving the secure zone does not automatically mean 180 days of quarantine.", sources: [["Animal Quarantine Service · @nrtTransit", "https://www.maff.go.jp/aqs/english/animal/transfer.html"], ["Animal Quarantine Service · @nrtImport", "https://www.maff.go.jp/aqs/english/animal/dog/import-other.html"]] },
    { iata: 'SIN', city: 'Singapore Changi', country: 'Singapore', guide: '/countries/singapore.html', airport: '/airport/SIN/',rule: "AVS says a transhipment licence is needed for dogs and cats, including assistance dogs, transiting Singapore. Apply before arrival and check the current fee and processing time. Other species have separate rules.", sources: [["AVS", "https://avs.nparks.gov.sg/pets/importing-exporting-a-pet/transhipment/dogs-and-cats/"]] },
    { iata: 'YYZ', city: 'Toronto Pearson', country: 'Canada', guide: '/countries/canada.html', airport: '/airport/YYZ/',rule: "Toronto Pearson has US preclearance. If a dog continues from YYZ to the United States, CDC treats preclearance ports as US ports of entry, and airlines must check the CDC Dog Import Form receipt before boarding. Dogs that have been in a high-risk country in the past 6 months need additional documents. This does not apply to cats, and it does not apply if the onward flight is not to the United States.", sources: [["CBP", "https://www.cbp.gov/travel/preclearance"], ["CDC", "https://www.cdc.gov/importation/dogs/faqs.html"]] },
    { iata: 'JFK', city: 'New York JFK', country: 'USA', guide: '/countries/usa.html', airport: '/airport/JFK/',rule: "A dog with a layover in the United States does not have to meet CDC import requirements only if it travels as cargo or checked baggage, does not go through US customs, stays with the airline, and continues to another country. Cabin dogs, and dogs that change airlines, often have to clear customs and then must meet CDC rules, including the CDC Dog Import Form. These CDC rules are for dogs, not cats.", sources: [["CDC", "https://www.cdc.gov/importation/dogs/layovers.html"]] },
    { iata: 'MAD', city: 'Madrid Barajas', country: 'Spain', guide: '/countries/spain.html', airport: '/airport/MAD/',rule: "For a private dog or cat travelling between two non-EU countries, no specific EU pet entry rules apply if it stays in the international transit area at MAD. If the pet enters the EU at MAD to continue within the EU, EU entry rules apply; ask your airline where the pet will be checked. Collecting the pet or luggage, or changing terminals, may require leaving the transit area. Arrivals from Switzerland, Norway and certain other territories are treated differently for animal health. For pets in the hold, Iberia requires a connection of 90 minutes to 4 hours; commercial cargo has separate entry rules.", sources: [["@ec · @transit", "https://food.ec.europa.eu/animals/live-animal-movements/dogs-cats-and-ferrets/faqs_en"], ["MAPA · @faq", "https://www.mapa.gob.es/en/ganaderia/temas/comercio-exterior-ganadero/desplazamiento-animales-compania/faq-perros-gatos-hurones"], ["MAPA · @entry", "https://www.mapa.gob.es/en/ganaderia/temas/comercio-exterior-ganadero/desplazamiento-animales-compania/viajar-perros-gatos-hurones"], ["Aena · @connections", "https://www.aena.es/es/adolfo-suarez-madrid-barajas/servicios-del-aeropuerto/conexion-de-vuelos.html"], ["Iberia", "https://www.iberia.com/es/viajar-con-iberia/animales/"], ["@ec · @commercial", "https://food.ec.europa.eu/animals/live-animal-movements/dogs-cats-and-ferrets/entry-union_en"]] },
    { iata: 'ZRH', city: 'Zurich', country: 'Switzerland', guide: '/countries/switzerland.html', airport: '/airport/ZRH/',rule: "Switzerland is outside the EU and applies its own pet rules. Under Swiss law, a private pet in direct air transit must meet the animal health rules of its destination country; if it continues by another means of transport, Swiss import rules apply. A pet entering Switzerland must meet Swiss requirements, including an FSVO authorisation for direct flights from rabies-risk countries, which must be requested at least 21 days before arrival. Confirm with your airline whether the pet stays in transit, in the cabin, in the hold or as cargo.", sources: [["Fedlex · @swissLaw", "https://www.fedlex.admin.ch/filestore/fedlex.data.admin.ch/eli/cc/2014/755/20261115/de/html/fedlex-data-admin-ch-eli-cc-2014-755-20261115-de-html.html"], ["FSVO · @petEntry", "https://www.blv.admin.ch/en/travelling-with-dogs-cats-and-ferrets"], ["Flughafen Zürich · @zrhConnections", "https://www.flughafen-zuerich.ch/de/passagiere/fliegen/rund-um-den-flug/umsteigen"]] },
    { iata: 'LIS', city: 'Lisbon', country: 'Portugal', guide: '/countries/portugal.html', airport: '/airport/LIS/',rule: "DGAV Traveller Entry Point notice required 48h prior if clearing customs in Lisbon.", sources: [["DGAV", "https://www.dgav.pt/vaiviajar/conteudo/conteudo-animais-de-companhia/entrar-em-portugal-a-partir-de-um-pais-fora-da-ue-inclui-o-reino-unido-exceto-a-irlanda-do-norte/caes-e-gatos/aviso-de-chegada-como-fazer/"]] },
  ];

  var TRANSIT_TRANSLATIONS = {
    "fr": {
      "CDG": "Si votre chien ou votre chat reste dans la zone de transit international et n’entre pas sur le territoire de l’UE, la Commission européenne indique qu’aucune règle spécifique de l’UE relative à l’entrée des animaux de compagnie ne s’applique. S’il quitte cette zone, même par inadvertance, l’ensemble des règles d’entrée dans l’UE s’applique et un certificat sanitaire animal est requis. À CDG, KLM indique que les animaux en correspondance sur ses vols ne sont pas transférés automatiquement et doivent être récupérés puis réenregistrés, ce qui peut impliquer d’entrer en France. Vérifiez auprès de votre compagnie aérienne si l’animal reste en zone côté piste.",
      "FRA": "Les animaux voyageant en soute sont pris en charge à Francfort ; pour les correspondances de plus de 3 heures, ils sont conduits à l’Animal Lounge (Lufthansa Cargo), et l’aéroport indique que cette prise en charge prolongée n’est possible que si l’animal remplit les conditions d’entrée dans l’UE. Un animal de compagnie privé voyageant entre deux pays hors UE n’a pas à remplir les règles d’entrée dans l’UE uniquement s’il reste dans la zone de transit international. Un billet unique ne le garantit pas à lui seul.",
      "AMS": "Pour un chien ou un chat voyageant d’un pays hors UE vers un autre via les Pays-Bas, la NVWA indique que les exigences d’importation de l’UE s’appliquent, sauf si l’animal reste dans la zone de transit international ; un animal voyageant en fret qui attend dans un entrepôt de l’aéroport doit remplir les exigences d’importation de l’UE et est inspecté. Une réservation unique ne constitue pas le critère juridique. Avec KLM, un animal en soute ayant une correspondance de 3 heures ou plus à Schiphol doit être réservé via KLM Cargo.",
      "LHR": "Les animaux entrant en Grande-Bretagne par avion doivent voyager en fret, sauf à bord d’un avion privé affrété ou s’il s’agit d’un chien d’assistance reconnu. À Heathrow, ils doivent être réservés comme fret manifeste. Une escale sans passage en douane peut éviter la quarantaine si l’animal arrive et repart dans un délai de 48 heures et reste dans des locaux d’hébergement adaptés. Une licence de transit est décrite lorsque l’arrivée et le départ ont lieu dans des ports ou aéroports différents.",
      "IST": "Le poste d’inspection vétérinaire frontalier de l’aéroport d’Istanbul indique que les passagers en transit qui poursuivent leur voyage vers un autre pays n’ont pas à remplir les conditions d’entrée des animaux en Turquie, y compris le test des anticorps antirabiques, à condition que l’animal n’entre pas en Turquie. Les règles du pays de destination restent applicables. L’exemption ne se limite pas à Turkish Airlines ni à une réservation unique. Si l’animal doit être récupéré puis réenregistré, il peut être considéré comme entrant en Turquie.",
      "DXB": "Pour un transit aérien dans le même aéroport des Émirats arabes unis, le MOCCAE indique qu’aucun permis de transit n’est requis, mais que les animaux doivent être maintenus isolés des autres animaux. Un permis de transit préalable est requis lorsque des chats ou des chiens traversent le territoire des Émirats arabes unis en tant qu’envoi en transit. Emirates n’autorise pas les animaux de compagnie en cabine, à l’exception des faucons entre Dubaï et certaines destinations au Pakistan. flydubai indique qu’en général, vous ne serez pas autorisé à transporter d’animaux en cabine à bord de ses vols. Il s’agit de règles de compagnies aériennes, et non d’une interdiction confirmée des Émirats arabes unis visant toute arrivée en cabine à DXB.",
      "ICN": "Nous n’avons trouvé aucune déclaration officielle de l’APQA selon laquelle un transit côté piste à Incheon avec une réservation unique dispense du test coréen des anticorps antirabiques. Ne vous fiez pas à cela. Si l’animal entre en Corée, les règles d’importation de l’APQA s’appliquent, notamment une puce électronique et, sauf pour les animaux de moins de 90 jours ou provenant de régions répertoriées comme indemnes de rage, un test des anticorps antirabiques. Confirmez toute organisation du transit auprès de l’APQA et de la compagnie aérienne avant de réserver.",
      "NRT": "Le service de quarantaine animale du Japon n’autorise le transbordement des chiens, des chats et des lapins que si l’animal reste dans la zone réglementée du même aéroport. Les chiens et les lapins ont également besoin d’un certificat sanitaire gouvernemental et d’une notification préalable par l’intermédiaire de la compagnie aérienne. Un changement de compagnie aérienne, d’aéroport ou de mode de transport, par exemple de la cabine vers le fret, peut signifier que les règles d’entrée au Japon s’appliquent. Ces règles peuvent inclure un délai d’attente de 180 jours après le test des anticorps antirabiques pour les animaux provenant de régions non désignées, mais quitter la zone sécurisée ne signifie pas automatiquement 180 jours de quarantaine.",
      "SIN": "L’AVS indique qu’une licence de transbordement est nécessaire pour les chiens et les chats, y compris les chiens d’assistance, en transit à Singapour. Faites la demande avant l’arrivée et vérifiez les frais et le délai de traitement actuels. Les autres espèces sont soumises à des règles distinctes.",
      "YYZ": "Toronto Pearson dispose du prédédouanement américain. Si un chien poursuit son voyage depuis YYZ vers les États-Unis, le CDC considère les points de prédédouanement comme des points d’entrée aux États-Unis, et les compagnies aériennes doivent vérifier le récépissé du CDC Dog Import Form avant l’embarquement. Les chiens qui se sont trouvés dans un pays à haut risque au cours des 6 derniers mois ont besoin de documents supplémentaires. Cela ne s’applique pas aux chats, et ne s’applique pas non plus si le vol suivant ne se rend pas aux États-Unis.",
      "JFK": "Un chien en escale aux États-Unis n’a pas à remplir les exigences d’importation du CDC uniquement s’il voyage en fret ou comme bagage enregistré, ne passe pas par la douane américaine, reste avec la compagnie aérienne et poursuit son voyage vers un autre pays. Les chiens en cabine et les chiens qui changent de compagnie aérienne doivent souvent passer la douane et doivent alors respecter les règles du CDC, y compris le CDC Dog Import Form. Ces règles du CDC concernent les chiens, pas les chats.",
      "LIS": "Un avis au point d’entrée des voyageurs de la DGAV est requis 48 h à l’avance en cas de passage en douane à Lisbonne.",
      "MAD": "Pour un chien ou un chat privé voyageant entre deux pays hors UE, aucune règle spécifique de l’UE relative à l’entrée des animaux de compagnie ne s’applique s’il reste dans la zone de transit international à MAD. Si l’animal entre dans l’UE à MAD pour poursuivre son voyage au sein de l’UE, les règles d’entrée dans l’UE s’appliquent ; demandez à votre compagnie aérienne où l’animal sera contrôlé. Récupérer l’animal ou les bagages, ou changer de terminal, peut nécessiter de quitter la zone de transit. Les arrivées en provenance de Suisse, de Norvège et de certains autres territoires sont traitées différemment sur le plan de la santé animale. Pour les animaux en soute, Iberia exige une correspondance de 90 minutes à 4 heures ; le fret commercial est soumis à des règles d’entrée distinctes.",
      "ZRH": "La Suisse est hors de l’UE et applique ses propres règles pour les animaux de compagnie. Selon le droit suisse, un animal de compagnie privé en transit aérien direct doit respecter les règles sanitaires animales de son pays de destination ; s’il poursuit son voyage par un autre moyen de transport, les règles suisses d’importation s’appliquent. Un animal entrant en Suisse doit respecter les exigences suisses, notamment une autorisation de l’OSAV (FSVO) pour les vols directs en provenance de pays à risque rabique, qui doit être demandée au moins 21 jours avant l’arrivée. Confirmez auprès de votre compagnie aérienne si l’animal reste en transit, en cabine, en soute ou comme fret."
    },
    "es": {
      "CDG": "Si tu perro o gato permanece en la zona de tránsito internacional y no entra en el territorio de la UE, la Comisión Europea indica que no se aplican normas específicas de la UE para la entrada de mascotas. Si sale de esa zona, incluso por accidente, se aplican todas las normas de entrada en la UE y se requiere un certificado sanitario animal. En CDG, KLM indica que las mascotas en sus vuelos de conexión no se transfieren automáticamente y deben recogerse y facturarse de nuevo, lo que puede implicar entrar en Francia. Consulta con tu aerolínea si la mascota permanece en la zona de tránsito.",
      "FRA": "En Fráncfort se atiende a las mascotas que viajan en la bodega; en conexiones de más de 3 horas van al Animal Lounge (Lufthansa Cargo), y el aeropuerto indica que esta atención prolongada solo es posible si la mascota cumple los requisitos de entrada en la UE. Una mascota privada que viaja entre dos países no pertenecientes a la UE no tiene que cumplir las normas de entrada en la UE únicamente si permanece en la zona de tránsito internacional. Un billete único no lo garantiza por sí solo.",
      "AMS": "Para un perro o gato que viaja de un país no perteneciente a la UE a otro a través de los Países Bajos, la NVWA indica que se aplican los requisitos de importación de la UE, a menos que la mascota permanezca en la zona de tránsito internacional, y una mascota que viaja como carga y espera en un almacén del aeropuerto debe cumplir los requisitos de importación de la UE y es inspeccionada. Una reserva única no es el criterio legal. En KLM, una mascota en bodega con una conexión de 3 horas o más en Schiphol debe reservarse a través de KLM Cargo.",
      "LHR": "Las mascotas que entran en Gran Bretaña en avión deben viajar como carga, salvo en un vuelo chárter privado o si se trata de un perro de asistencia reconocido. En Heathrow deben reservarse como carga en manifiesto. Una escala sin pasar por la aduana puede evitar la cuarentena si la mascota llega y sale en un plazo de 48 horas y permanece en unas instalaciones de retención. Se describe una licencia de tránsito cuando la llegada y la salida se realizan en puertos o aeropuertos diferentes.",
      "IST": "El puesto de inspección veterinaria fronteriza del aeropuerto de Estambul indica que los pasajeros en tránsito que continúan hacia otro país no tienen que cumplir las condiciones de entrada de mascotas en Turquía, incluida la prueba de anticuerpos contra la rabia, siempre que la mascota no entre en Turquía. Las normas del país de destino siguen aplicándose. La exención no se limita a Turkish Airlines ni a una reserva única. Si hay que recoger a la mascota y facturarla de nuevo, puede considerarse que entra en Turquía.",
      "DXB": "Para el tránsito aéreo en el mismo aeropuerto de los EAU, el MOCCAE indica que no se requiere un permiso de tránsito, pero los animales deben mantenerse aislados de otros animales. Se requiere un permiso de tránsito previo cuando los gatos o perros atraviesan el territorio de los EAU como un envío en tránsito. Emirates no permite mascotas en cabina, con la excepción de los halcones entre Dubái y ciertos destinos de Pakistán. flydubai indica que, por lo general, no se te permitirá transportar animales en cabina a bordo de sus vuelos. Estas son normas de las aerolíneas, no una prohibición confirmada de los EAU para todas las llegadas en cabina a DXB.",
      "ICN": "No hemos podido encontrar una declaración oficial de la APQA que indique que un tránsito en la zona de embarque de Incheon con una sola reserva exime de la prueba coreana de anticuerpos contra la rabia. No confíes en ello. Si la mascota entra en Corea, se aplican las normas de importación de la APQA, incluido un microchip y, salvo para mascotas de menos de 90 días o procedentes de regiones incluidas en la lista de zonas libres de rabia, una prueba de anticuerpos contra la rabia. Confirma cualquier acuerdo de tránsito con la APQA y la aerolínea antes de reservar.",
      "NRT": "El Servicio de Cuarentena Animal de Japón permite el transbordo de perros, gatos y conejos únicamente si el animal permanece en la zona restringida del mismo aeropuerto. Los perros y los conejos también necesitan un certificado sanitario gubernamental y un aviso previo a través de la aerolínea. Un cambio de aerolínea, de aeropuerto o de modo de transporte, por ejemplo de cabina a carga, puede significar que se apliquen las normas de entrada en Japón. Esas normas pueden incluir una espera de 180 días después de la prueba de anticuerpos contra la rabia para mascotas procedentes de regiones no designadas, pero salir de la zona de seguridad no significa automáticamente 180 días de cuarentena.",
      "SIN": "La AVS indica que se necesita una licencia de transbordo para los perros y gatos, incluidos los perros de asistencia, que transitan por Singapur. Solicítala antes de la llegada y consulta la tarifa y el plazo de tramitación actuales. Otras especies tienen normas distintas.",
      "YYZ": "Toronto Pearson dispone de inspección previa de EE. UU. Si un perro continúa desde YYZ hacia Estados Unidos, los CDC consideran los puntos de inspección previa como puntos de entrada en EE. UU., y las aerolíneas deben comprobar el recibo del CDC Dog Import Form antes del embarque. Los perros que han estado en un país de alto riesgo en los últimos 6 meses necesitan documentos adicionales. Esto no se aplica a los gatos, ni se aplica si el vuelo siguiente no tiene como destino Estados Unidos.",
      "JFK": "Un perro con una escala en Estados Unidos no tiene que cumplir los requisitos de importación de los CDC únicamente si viaja como carga o equipaje facturado, no pasa por la aduana de EE. UU., permanece con la aerolínea y continúa hacia otro país. Los perros en cabina y los perros que cambian de aerolínea a menudo tienen que pasar por la aduana y entonces deben cumplir las normas de los CDC, incluido el CDC Dog Import Form. Estas normas de los CDC son para perros, no para gatos.",
      "LIS": "Se requiere un aviso al punto de entrada de viajeros de la DGAV con 48 h de antelación si se pasa por la aduana en Lisboa.",
      "MAD": "Para un perro o gato privado que viaja entre dos países no pertenecientes a la UE, no se aplican normas específicas de la UE para la entrada de mascotas si permanece en la zona de tránsito internacional en MAD. Si la mascota entra en la UE por MAD para continuar dentro de la UE, se aplican las normas de entrada en la UE; pregunta a tu aerolínea dónde se controlará a la mascota. Recoger a la mascota o el equipaje, o cambiar de terminal, puede requerir salir de la zona de tránsito. Las llegadas desde Suiza, Noruega y ciertos otros territorios reciben un tratamiento diferente en materia de sanidad animal. Para las mascotas en bodega, Iberia exige una conexión de entre 90 minutos y 4 horas; la carga comercial tiene normas de entrada distintas.",
      "ZRH": "Suiza no pertenece a la UE y aplica sus propias normas para mascotas. Según la legislación suiza, una mascota privada en tránsito aéreo directo debe cumplir las normas de sanidad animal de su país de destino; si continúa por otro medio de transporte, se aplican las normas suizas de importación. Una mascota que entra en Suiza debe cumplir los requisitos suizos, incluida una autorización de la FSVO para vuelos directos desde países con riesgo de rabia, que debe solicitarse al menos 21 días antes de la llegada. Confirma con tu aerolínea si la mascota permanece en tránsito, en cabina, en bodega o como carga."
    },
    "de": {
      "CDG": "Wenn Ihr Hund oder Ihre Katze im internationalen Transitbereich bleibt und nicht in das Gebiet der EU einreist, gelten laut der Europäischen Kommission keine besonderen EU-Einreiseregeln für Haustiere. Wenn das Tier diesen Bereich verlässt, auch versehentlich, gelten die vollständigen EU-Einreiseregeln und eine Tiergesundheitsbescheinigung ist erforderlich. In CDG werden Haustiere bei Anschlüssen von KLM nach Angaben von KLM nicht automatisch umgeladen und müssen abgeholt und erneut eingecheckt werden, was eine Einreise nach Frankreich bedeuten kann. Fragen Sie bei Ihrer Fluggesellschaft nach, ob das Tier im Transitbereich bleibt.",
      "FRA": "Tiere im Frachtraum werden in Frankfurt betreut; bei Anschlüssen von mehr als 3 Stunden kommen sie in die Animal Lounge (Lufthansa Cargo), und laut Flughafen ist diese längere Betreuung nur möglich, wenn das Tier die EU-Einreisevoraussetzungen erfüllt. Ein privat reisendes Haustier, das zwischen zwei Nicht-EU-Ländern befördert wird, muss die EU-Einreiseregeln nur dann nicht erfüllen, wenn es im internationalen Transitbereich bleibt. Ein einzelnes Ticket allein garantiert dies nicht.",
      "AMS": "Für einen Hund oder eine Katze, die über die Niederlande von einem Nicht-EU-Land in ein anderes reisen, gelten laut NVWA die EU-Einfuhrvorschriften, es sei denn, das Tier bleibt im internationalen Transitbereich; ein Tier, das als Fracht reist und in einer Lagerhalle des Flughafens wartet, muss die EU-Einfuhrvorschriften erfüllen und wird kontrolliert. Eine einzige Buchung ist nicht das rechtliche Kriterium. Bei KLM muss ein Tier im Frachtraum bei einem Anschluss von 3 Stunden oder mehr in Schiphol über KLM Cargo gebucht werden.",
      "LHR": "Haustiere, die per Flugzeug nach Großbritannien einreisen, müssen als Fracht reisen, außer bei einem privaten Charterflug oder als anerkannter Assistenzhund. In Heathrow müssen sie als Manifestfracht gebucht werden. Ein Zwischenstopp ohne Durchlaufen des Zolls kann eine Quarantäne vermeiden, wenn das Tier innerhalb von 48 Stunden ankommt und wieder abreist und in einer Verwahreinrichtung bleibt. Eine Transitgenehmigung wird beschrieben, wenn Ankunft und Abreise an unterschiedlichen Häfen oder Flughäfen erfolgen.",
      "IST": "Die Veterinärgrenzkontrollstelle des Flughafens Istanbul gibt an, dass Transitpassagiere, die in ein anderes Land weiterreisen, die türkischen Einreisebedingungen für Haustiere einschließlich des Tollwut-Antikörpertests nicht erfüllen müssen, sofern das Tier nicht in die Türkei einreist. Die Regeln des Ziellandes gelten weiterhin. Die Ausnahme gilt nicht nur für Turkish Airlines oder für eine einzige Buchung. Muss das Tier abgeholt und erneut eingecheckt werden, kann dies als Einreise in die Türkei behandelt werden.",
      "DXB": "Beim Lufttransit am selben Flughafen der VAE ist laut MOCCAE keine Transitgenehmigung erforderlich, die Tiere müssen jedoch von anderen Tieren isoliert gehalten werden. Eine vorherige Transitgenehmigung ist erforderlich, wenn Katzen oder Hunde als Transitsendung durch das Gebiet der VAE befördert werden. Emirates erlaubt keine Haustiere in der Kabine, mit Ausnahme von Falken zwischen Dubai und bestimmten Zielen in Pakistan. Laut flydubai ist es im Allgemeinen nicht erlaubt, Tiere in der Kabine an Bord ihrer Flüge mitzuführen. Dies sind Regeln der Fluggesellschaften und kein bestätigtes Verbot der VAE für jede Ankunft in der Kabine in DXB.",
      "ICN": "Wir konnten keine offizielle Aussage der APQA finden, wonach ein Transit im Sicherheitsbereich von Incheon mit einer einzigen Buchung den koreanischen Tollwut-Antikörpertest überflüssig macht. Verlassen Sie sich nicht darauf. Wenn das Tier nach Korea einreist, gelten die Einfuhrregeln der APQA, einschließlich eines Mikrochips und, außer bei Tieren unter 90 Tagen oder aus aufgeführten tollwutfreien Regionen, eines Tollwut-Antikörpertests. Bestätigen Sie jede Transitvereinbarung vor der Buchung mit der APQA und der Fluggesellschaft.",
      "NRT": "Der japanische Tierquarantänedienst erlaubt das Umladen von Hunden, Katzen und Kaninchen nur, wenn das Tier im gesperrten Bereich desselben Flughafens bleibt. Hunde und Kaninchen benötigen außerdem eine amtliche Gesundheitsbescheinigung und eine vorherige Anmeldung über die Fluggesellschaft. Ein Wechsel der Fluggesellschaft, des Flughafens oder der Beförderungsart, beispielsweise von der Kabine zur Fracht, kann bedeuten, dass die japanischen Einreiseregeln gelten. Diese Regeln können für Tiere aus nicht benannten Regionen eine Wartezeit von 180 Tagen nach dem Tollwut-Antikörpertest umfassen, aber das Verlassen des Sicherheitsbereichs bedeutet nicht automatisch 180 Tage Quarantäne.",
      "SIN": "Laut AVS ist für Hunde und Katzen, einschließlich Assistenzhunden, im Transit durch Singapur eine Umladegenehmigung erforderlich. Beantragen Sie sie vor der Ankunft und prüfen Sie die aktuellen Gebühren und Bearbeitungszeiten. Für andere Tierarten gelten eigene Regeln.",
      "YYZ": "Toronto Pearson verfügt über eine US-Vorabfertigung. Fliegt ein Hund von YYZ weiter in die Vereinigten Staaten, behandelt die CDC die Orte der Vorabfertigung als US-Einreisehäfen, und die Fluggesellschaften müssen vor dem Einsteigen die Bestätigung des CDC Dog Import Form prüfen. Hunde, die in den letzten 6 Monaten in einem Hochrisikoland waren, benötigen zusätzliche Dokumente. Dies gilt nicht für Katzen und gilt nicht, wenn der Weiterflug nicht in die Vereinigten Staaten geht.",
      "JFK": "Ein Hund mit Zwischenstopp in den Vereinigten Staaten muss die Einfuhrvorschriften der CDC nur dann nicht erfüllen, wenn er als Fracht oder aufgegebenes Gepäck reist, nicht durch den US-Zoll geht, bei der Fluggesellschaft bleibt und in ein anderes Land weiterreist. Hunde in der Kabine und Hunde, die die Fluggesellschaft wechseln, müssen häufig durch den Zoll und müssen dann die CDC-Regeln erfüllen, einschließlich des CDC Dog Import Form. Diese CDC-Regeln gelten für Hunde, nicht für Katzen.",
      "LIS": "Bei Zollabfertigung in Lissabon ist 48 Stunden vorher eine Mitteilung an die Reisenden-Eingangsstelle der DGAV erforderlich.",
      "MAD": "Für einen privat reisenden Hund oder eine privat reisende Katze, die zwischen zwei Nicht-EU-Ländern reisen, gelten keine besonderen EU-Einreiseregeln für Haustiere, wenn das Tier am Flughafen MAD im internationalen Transitbereich bleibt. Reist das Tier in MAD in die EU ein, um innerhalb der EU weiterzureisen, gelten die EU-Einreiseregeln; fragen Sie Ihre Fluggesellschaft, wo das Tier kontrolliert wird. Wenn Sie das Tier oder das Gepäck abholen oder das Terminal wechseln, kann es erforderlich sein, den Transitbereich zu verlassen. Ankünfte aus der Schweiz, aus Norwegen und aus bestimmten anderen Gebieten werden im Hinblick auf die Tiergesundheit anders behandelt. Für Tiere im Frachtraum verlangt Iberia einen Anschluss von 90 Minuten bis 4 Stunden; für kommerzielle Fracht gelten eigene Einreiseregeln.",
      "ZRH": "Die Schweiz liegt außerhalb der EU und wendet ihre eigenen Regeln für Haustiere an. Nach Schweizer Recht muss ein privates Haustier im direkten Lufttransit die Tiergesundheitsregeln seines Ziellandes erfüllen; reist es mit einem anderen Verkehrsmittel weiter, gelten die Schweizer Einfuhrregeln. Ein Haustier, das in die Schweiz einreist, muss die Schweizer Anforderungen erfüllen, einschließlich einer Bewilligung des BLV (FSVO) für Direktflüge aus Tollwut-Risikoländern, die mindestens 21 Tage vor der Ankunft beantragt werden muss. Klären Sie mit Ihrer Fluggesellschaft, ob das Tier im Transit bleibt, in der Kabine, im Frachtraum oder als Fracht."
    },
    "it": {
      "CDG": "Se il tuo cane o gatto rimane nell’area di transito internazionale e non entra nel territorio dell’UE, la Commissione europea indica che non si applicano regole specifiche dell’UE per l’ingresso degli animali domestici. Se lascia tale area, anche accidentalmente, si applicano tutte le regole di ingresso nell’UE ed è necessario un certificato sanitario animale. A CDG, KLM indica che gli animali in coincidenza sui suoi voli non vengono trasferiti automaticamente e devono essere ritirati e registrati di nuovo, il che può comportare l’ingresso in Francia. Verifica con la tua compagnia aerea se l’animale rimane nell’area di transito.",
      "FRA": "Gli animali in stiva ricevono assistenza a Francoforte; per le coincidenze superiori a 3 ore vengono portati all’Animal Lounge (Lufthansa Cargo), e l’aeroporto indica che questa assistenza prolungata è possibile solo se l’animale soddisfa i requisiti di ingresso nell’UE. Un animale domestico privato che viaggia tra due paesi extra UE non deve soddisfare le regole di ingresso nell’UE solo se rimane nell’area di transito internazionale. Un biglietto unico non lo garantisce di per sé.",
      "AMS": "Per un cane o un gatto che viaggia da un paese extra UE a un altro passando per i Paesi Bassi, la NVWA indica che si applicano i requisiti di importazione dell’UE, a meno che l’animale non rimanga nell’area di transito internazionale, e un animale che viaggia come carico e attende in un magazzino dell’aeroporto deve soddisfare i requisiti di importazione dell’UE e viene ispezionato. Una prenotazione unica non è il criterio giuridico. Con KLM, un animale in stiva con una coincidenza di 3 ore o più a Schiphol deve essere prenotato tramite KLM Cargo.",
      "LHR": "Gli animali che entrano in Gran Bretagna in aereo devono viaggiare come carico, salvo su un volo charter privato o se si tratta di un cane da assistenza riconosciuto. A Heathrow devono essere prenotati come carico manifesto. Uno scalo senza passare dalla dogana può evitare la quarantena se l’animale arriva e riparte entro 48 ore e rimane in una struttura di custodia. Una licenza di transito è descritta quando l’arrivo e la partenza avvengono in porti o aeroporti diversi.",
      "IST": "Il posto d’ispezione veterinaria frontaliera dell’aeroporto di Istanbul indica che i passeggeri in transito diretti verso un altro paese non devono soddisfare le condizioni di ingresso degli animali in Turchia, compreso il test degli anticorpi antirabbici, a condizione che l’animale non entri in Turchia. Restano applicabili le regole del paese di destinazione. L’esenzione non è limitata a Turkish Airlines né a una prenotazione unica. Se l’animale deve essere ritirato e registrato di nuovo, può essere considerato come entrato in Turchia.",
      "DXB": "Per il transito aereo nello stesso aeroporto degli Emirati Arabi Uniti, il MOCCAE indica che non è necessario un permesso di transito, ma gli animali devono essere tenuti isolati dagli altri animali. È necessario un permesso di transito preventivo quando gatti o cani attraversano il territorio degli Emirati Arabi Uniti come spedizione in transito. Emirates non consente animali domestici in cabina, ad eccezione dei falchi tra Dubai e determinate destinazioni in Pakistan. flydubai indica che generalmente non sarà consentito trasportare animali in cabina a bordo dei suoi voli. Si tratta di regole delle compagnie aeree, non di un divieto confermato degli Emirati Arabi Uniti per ogni arrivo in cabina a DXB.",
      "ICN": "Non abbiamo trovato alcuna dichiarazione ufficiale dell’APQA secondo cui un transito nell’area di imbarco di Incheon con una sola prenotazione esenti dal test coreano degli anticorpi antirabbici. Non fare affidamento su questo. Se l’animale entra in Corea, si applicano le regole di importazione dell’APQA, tra cui un microchip e, salvo per gli animali di età inferiore a 90 giorni o provenienti da regioni elencate come indenni dalla rabbia, un test degli anticorpi antirabbici. Conferma qualsiasi modalità di transito con l’APQA e la compagnia aerea prima di prenotare.",
      "NRT": "Il Servizio di quarantena animale del Giappone consente il trasbordo di cani, gatti e conigli solo se l’animale rimane nell’area riservata dello stesso aeroporto. Cani e conigli necessitano inoltre di un certificato sanitario governativo e di una notifica preventiva tramite la compagnia aerea. Un cambio di compagnia aerea, di aeroporto o di modalità di trasporto, ad esempio dalla cabina al carico, può comportare l’applicazione delle regole di ingresso in Giappone. Tali regole possono includere un’attesa di 180 giorni dopo il test degli anticorpi antirabbici per gli animali provenienti da regioni non designate, ma lasciare la zona di sicurezza non significa automaticamente 180 giorni di quarantena.",
      "SIN": "L’AVS indica che è necessaria una licenza di trasbordo per cani e gatti, compresi i cani da assistenza, in transito a Singapore. Presenta la domanda prima dell’arrivo e verifica la tariffa e i tempi di elaborazione attuali. Per le altre specie valgono regole separate.",
      "YYZ": "Toronto Pearson dispone dei controlli preliminari statunitensi. Se un cane prosegue da YYZ verso gli Stati Uniti, il CDC considera i punti di precontrollo come punti di ingresso negli Stati Uniti, e le compagnie aeree devono verificare la ricevuta del CDC Dog Import Form prima dell’imbarco. I cani che sono stati in un paese ad alto rischio negli ultimi 6 mesi necessitano di documenti aggiuntivi. Questo non si applica ai gatti e non si applica se il volo successivo non è diretto negli Stati Uniti.",
      "JFK": "Un cane in scalo negli Stati Uniti non deve soddisfare i requisiti di importazione del CDC solo se viaggia come carico o bagaglio registrato, non passa dalla dogana statunitense, rimane con la compagnia aerea e prosegue verso un altro paese. I cani in cabina e i cani che cambiano compagnia aerea devono spesso passare dalla dogana e devono quindi rispettare le regole del CDC, compreso il CDC Dog Import Form. Queste regole del CDC riguardano i cani, non i gatti.",
      "LIS": "È richiesta una comunicazione al punto di ingresso dei viaggiatori della DGAV 48 ore prima se si passa dalla dogana a Lisbona.",
      "MAD": "Per un cane o un gatto privato che viaggia tra due paesi extra UE, non si applicano regole specifiche dell’UE per l’ingresso degli animali domestici se rimane nell’area di transito internazionale a MAD. Se l’animale entra nell’UE a MAD per proseguire il viaggio all’interno dell’UE, si applicano le regole di ingresso nell’UE; chiedi alla tua compagnia aerea dove sarà controllato l’animale. Ritirare l’animale o il bagaglio, oppure cambiare terminal, può richiedere di lasciare l’area di transito. Gli arrivi dalla Svizzera, dalla Norvegia e da determinati altri territori sono trattati in modo diverso ai fini della salute animale. Per gli animali in stiva, Iberia richiede una coincidenza da 90 minuti a 4 ore; il trasporto merci commerciale è soggetto a regole di ingresso separate.",
      "ZRH": "La Svizzera non fa parte dell’UE e applica le proprie regole per gli animali domestici. Secondo la legge svizzera, un animale domestico privato in transito aereo diretto deve rispettare le regole sanitarie animali del paese di destinazione; se prosegue con un altro mezzo di trasporto, si applicano le regole svizzere di importazione. Un animale che entra in Svizzera deve rispettare i requisiti svizzeri, compresa un’autorizzazione dell’USAV (FSVO) per i voli diretti da paesi a rischio di rabbia, che deve essere richiesta almeno 21 giorni prima dell’arrivo. Conferma con la tua compagnia aerea se l’animale rimane in transito, in cabina, in stiva o come carico."
    },
    "ja": {
      "CDG": "犬や猫が国際乗り継ぎエリア内にとどまり、EU域内に入らない場合、欧州委員会によれば、EUのペットに関する特定の入国規則は適用されません。誤って離れた場合でも、そのエリアを出るとEUのすべての入国規則が適用され、動物衛生証明書が必要になります。 CDG では、 KLM によれば、 KLM の乗り継ぎ便を利用するペットは自動的に引き継がれず、引き取って再度チェックインする必要があり、フランスへの入国を伴う場合があります。ペットが制限エリア内にとどまるかどうか、利用する航空会社に確認してください。",
      "FRA": "フランクフルトでは貨物室で輸送されるペットの世話が行われます。3時間を超える乗り継ぎの場合は Animal Lounge （ Lufthansa Cargo ）に移動しますが、空港によれば、この長時間の世話はペットがEUの入国要件を満たす場合にのみ可能です。EU域外の国同士を移動する個人のペットがEUの入国規則を満たさなくてよいのは、国際乗り継ぎエリア内にとどまる場合に限られます。1枚の航空券であることだけでは、その保証にはなりません。",
      "AMS": "EU域外の国からオランダを経由して別のEU域外の国へ移動する犬や猫について、 NVWA は、ペットが国際乗り継ぎエリア内にとどまる場合を除きEUの輸入要件が適用され、貨物として輸送され空港の倉庫で待機するペットはEUの輸入要件を満たす必要があり検査を受けると述べています。1件の予約であることは法的な判断基準ではありません。 KLM では、スキポール空港での乗り継ぎが3時間以上の場合、貨物室で輸送するペットは KLM Cargo を通じて予約する必要があります。",
      "LHR": "飛行機でグレートブリテンに入国するペットは、プライベートチャーター便の場合または認定された補助犬の場合を除き、貨物として輸送される必要があります。ヒースロー空港では、マニフェスト貨物として予約する必要があります。ペットが48時間以内に到着して出発し、収容施設にとどまる場合、税関を通らない乗り継ぎでは検疫を回避できることがあります。到着と出発が異なる港または空港である場合については、乗り継ぎ許可証が説明されています。",
      "IST": "イスタンブール空港の動物検疫国境検査所によれば、別の国へ向かう乗り継ぎの乗客は、ペットがトルコに入国しない限り、狂犬病抗体検査を含むトルコのペット入国条件を満たす必要はありません。目的地の国の規則は引き続き適用されます。この免除は Turkish Airlines または1件の予約に限定されません。ペットを引き取って再度チェックインする必要がある場合、トルコに入国したものとして扱われる可能性があります。",
      "DXB": "アラブ首長国連邦の同じ空港内での航空乗り継ぎについて、 MOCCAE は、乗り継ぎ許可は不要だが、動物は他の動物から隔離しておかなければならないと述べています。猫や犬が通過貨物としてアラブ首長国連邦の領域を通過する場合は、事前の乗り継ぎ許可が必要です。Emirates は、ドバイとパキスタンの一部の目的地との間のハヤブサを除き、客室へのペットの持ち込みを許可していません。 flydubai によれば、原則として、同社の便の客室に動物を持ち込むことはできません。これらは航空会社の規則であり、 DXB へのすべての客室内到着を禁止する、確認されたアラブ首長国連邦の禁止事項ではありません。",
      "ICN": "仁川での1件の予約による制限エリア内の乗り継ぎで韓国の狂犬病抗体検査が免除されるという、 APQA の公式な声明は見つかりませんでした。これに頼らないでください。ペットが韓国に入国する場合は APQA の輸入規則が適用され、マイクロチップと、生後90日未満のペットまたは指定された狂犬病清浄地域からのペットを除き、狂犬病抗体検査が必要です。予約前に、乗り継ぎの手配について APQA と航空会社に確認してください。",
      "NRT": "日本の動物検疫所は、動物が同じ空港の制限区域内にとどまる場合にのみ、犬、猫、うさぎの積み替えを認めています。犬とうさぎには、政府発行の衛生証明書と、航空会社を通じた事前の届け出も必要です。航空会社、空港、または輸送方法の変更（例：客室から貨物への変更）により、日本の入国規則が適用される場合があります。これらの規則には、指定地域以外から来るペットについて、狂犬病抗体検査後の180日間の待機期間が含まれることがありますが、制限区域を出たからといって、自動的に180日間の検疫になるわけではありません。",
      "SIN": "AVS によれば、補助犬を含め、シンガポールを乗り継ぐ犬と猫には積み替え許可が必要です。到着前に申請し、現在の手数料と処理時間を確認してください。その他の動物には別の規則があります。",
      "YYZ": "トロント・ピアソン空港には米国の出国前審査施設があります。犬が YYZ から米国へ向かう場合、 CDC は出国前審査を行う場所を米国の入国港として扱っており、航空会社は搭乗前に CDC Dog Import Form の受領証を確認する必要があります。過去6か月以内に高リスク国にいた犬には追加の書類が必要です。これは猫には適用されず、次の便が米国行きでない場合にも適用されません。",
      "JFK": "米国で乗り継ぐ犬が CDC の輸入要件を満たさなくてよいのは、貨物または預け入れ手荷物として輸送され、米国の税関を通らず、航空会社の管理下にとどまり、別の国へ向かう場合に限られます。客室の犬や航空会社を変更する犬は、多くの場合、税関を通る必要があり、その場合は CDC Dog Import Form を含む CDC の規則を満たさなければなりません。これらの CDC の規則は犬が対象であり、猫は対象ではありません。",
      "LIS": "リスボンで通関する場合、48時間前までに DGAV の旅行者入国地点への通知が必要です。",
      "MAD": "EU域外の国同士を移動する個人の犬や猫が、 MAD の国際乗り継ぎエリア内にとどまる場合、EUのペットに関する特定の入国規則は適用されません。ペットが MAD でEUに入り、EU域内で移動を続ける場合はEUの入国規則が適用されます。ペットがどこで検査を受けるか、利用する航空会社に確認してください。ペットや荷物を受け取ったり、ターミナルを移動したりするには、乗り継ぎエリアを出る必要がある場合があります。スイス、ノルウェーおよびその他の特定の地域からの到着は、動物衛生上、異なる扱いを受けます。貨物室で輸送されるペットについて、 Iberia は90分から4時間の乗り継ぎ時間を求めています。商業貨物には別の輸入規則が適用されます。",
      "ZRH": "スイスはEU域外にあり、独自のペット規則を適用しています。スイスの法律では、直接航空乗り継ぎを行う個人のペットは目的地の国の動物衛生規則を満たす必要があり、別の輸送手段で移動を続ける場合はスイスの輸入規則が適用されます。スイスに入国するペットはスイスの要件を満たす必要があり、狂犬病のリスクがある国からの直行便では、到着の少なくとも21日前までに申請しなければならない FSVO の許可が必要です。客室、貨物室、貨物のいずれで輸送されるかも含め、ペットが乗り継ぎ中の状態を保つかどうか、利用する航空会社に確認してください。"
    },
    "ko": {
      "CDG": "반려견이나 반려묘가 국제 환승 구역에 머물며 EU 영토에 들어가지 않는 경우, 유럽연합 집행위원회에 따르면 EU의 특정 반려동물 입국 규정이 적용되지 않습니다. 실수로 벗어난 경우라도 해당 구역을 벗어나면 EU의 모든 입국 규정이 적용되며 동물 건강 증명서가 필요합니다. CDG 에 대해 KLM 은 자사 연결편의 반려동물이 자동으로 환승 처리되지 않으므로 반려동물을 찾아 다시 체크인해야 한다고 밝히고 있으며, 이 경우 프랑스에 입국하게 될 수 있습니다. 반려동물이 출국 심사 후 구역에 머무르는지 항공사에 확인하십시오.",
      "FRA": "프랑크푸르트에서는 화물칸으로 운송되는 반려동물을 돌봅니다. 3시간을 초과하는 연결편의 경우 Animal Lounge (Lufthansa Cargo)로 이동하며, 공항에 따르면 이러한 장시간 돌봄은 반려동물이 EU 입국 요건을 충족하는 경우에만 가능합니다. EU 비회원국 두 곳 사이를 이동하는 개인 반려동물은 국제 환승 구역에 머무르는 경우에만 EU 입국 규정을 충족하지 않아도 됩니다. 단일 항공권만으로는 이것이 보장되지 않습니다.",
      "AMS": "EU 비회원국에서 네덜란드를 경유하여 다른 EU 비회원국으로 이동하는 개 또는 고양이에 대해 NVWA 는 반려동물이 국제 환승 구역에 머무르지 않는 한 EU 수입 요건이 적용되며, 화물로 운송되어 공항 창고에서 대기하는 반려동물은 EU 수입 요건을 충족해야 하고 검사를 받는다고 밝히고 있습니다. 단일 예약은 법적 판단 기준이 아닙니다. KLM 에서는 스키폴 공항의 환승 시간이 3시간 이상인 경우 화물칸으로 운송되는 반려동물을 KLM Cargo 를 통해 예약해야 합니다.",
      "LHR": "비행기로 그레이트브리튼에 입국하는 반려동물은 개인 전세기를 이용하거나 인정된 보조견인 경우를 제외하고 화물로 운송되어야 합니다. 히드로 공항에서는 항공화물 운송장에 기재된 화물로 예약해야 합니다. 반려동물이 48시간 이내에 도착하고 출발하며 보관 시설에 머무르는 경우, 세관을 통과하지 않는 경유로 검역을 피할 수 있습니다. 도착지와 출발지가 서로 다른 항구 또는 공항인 경우에는 환승 허가가 설명되어 있습니다.",
      "IST": "이스탄불 공항의 국경 수의 검역소에 따르면, 다른 나라로 계속 이동하는 환승 승객은 반려동물이 튀르키예에 입국하지 않는 한 광견병 항체 검사를 포함한 튀르키예의 반려동물 입국 조건을 충족하지 않아도 됩니다. 목적지 국가의 규정은 계속 적용됩니다. 이 면제는 Turkish Airlines 또는 단일 예약에만 한정되지 않습니다. 반려동물을 찾아 다시 체크인해야 하는 경우 튀르키예에 입국하는 것으로 처리될 수 있습니다.",
      "DXB": "아랍에미리트의 같은 공항 내 항공 환승에 대해 MOCCAE 는 환승 허가가 필요하지 않지만 동물은 다른 동물과 격리되어야 한다고 밝히고 있습니다. 고양이나 개가 환적 화물로서 아랍에미리트 영토를 통과하는 경우에는 사전 환승 허가가 필요합니다. Emirates 는 두바이와 파키스탄의 일부 목적지 사이를 이동하는 매를 제외하고 기내 반려동물을 허용하지 않습니다. flydubai 에 따르면 일반적으로 자사 항공편의 기내에 어떠한 동물도 휴대할 수 없습니다. 이는 항공사의 규정이며, DXB 에 기내로 도착하는 모든 경우에 대한 아랍에미리트의 확인된 금지 조치는 아닙니다.",
      "ICN": "인천에서 단일 예약으로 출국 심사 후 구역 내에서 환승하면 한국의 광견병 항체 검사가 면제된다는 APQA 의 공식 입장은 찾을 수 없었습니다. 이에 의존하지 마십시오. 반려동물이 한국에 입국하는 경우 APQA 수입 규정이 적용되며, 마이크로칩과 함께 생후 90일 미만이거나 광견병 청정 지역으로 등재된 곳에서 오는 반려동물을 제외하고 광견병 항체 검사가 필요합니다. 예약 전에 APQA 와 항공사에 환승 절차를 확인하십시오.",
      "NRT": "일본 동물검역소는 동물이 같은 공항의 제한 구역에 머무르는 경우에만 개, 고양이, 토끼의 환적을 허용합니다. 개와 토끼는 정부 발행 건강 증명서와 항공사를 통한 사전 신고도 필요합니다. 항공사, 공항 또는 운송 방식의 변경(예: 기내에서 화물로 변경)이 있으면 일본의 입국 규정이 적용될 수 있습니다. 이러한 규정에는 비지정 지역에서 오는 반려동물에 대해 광견병 항체 검사 후 180일의 대기 기간이 포함될 수 있지만, 보안 구역을 벗어난다고 해서 자동으로 180일간 검역을 받는 것은 아닙니다.",
      "SIN": "AVS 에 따르면 보조견을 포함하여 싱가포르를 경유하는 개와 고양이에게는 환적 허가가 필요합니다. 도착 전에 신청하고 현재 수수료와 처리 기간을 확인하십시오. 다른 동물 종에는 별도의 규정이 적용됩니다.",
      "YYZ": "토론토 피어슨 공항에는 미국 사전 입국 심사 시설이 있습니다. 개가 YYZ 에서 미국으로 계속 이동하는 경우 CDC 는 사전 입국 심사 장소를 미국 입국항으로 취급하며, 항공사는 탑승 전에 CDC Dog Import Form 영수증을 확인해야 합니다. 지난 6개월 동안 고위험 국가에 있었던 개에게는 추가 서류가 필요합니다. 이는 고양이에게 적용되지 않으며, 다음 항공편이 미국행이 아닌 경우에도 적용되지 않습니다.",
      "JFK": "미국에서 경유하는 개는 화물 또는 위탁 수하물로 운송되고, 미국 세관을 통과하지 않으며, 항공사의 관리하에 머물고, 다른 나라로 계속 이동하는 경우에만 CDC 수입 요건을 충족하지 않아도 됩니다. 기내에 있는 개와 항공사를 변경하는 개는 종종 세관을 통과해야 하며, 그 경우 CDC Dog Import Form 을 포함한 CDC 규정을 충족해야 합니다. 이러한 CDC 규정은 개에게 적용되며 고양이에게는 적용되지 않습니다.",
      "LIS": "리스본에서 통관하는 경우 48시간 전에 DGAV 여행자 입국 지점에 통보해야 합니다.",
      "MAD": "EU 비회원국 두 곳 사이를 이동하는 개인 반려견 또는 반려묘가 MAD 의 국제 환승 구역에 머무르는 경우 EU의 특정 반려동물 입국 규정이 적용되지 않습니다. 반려동물이 MAD 에서 EU에 입국하여 EU 내에서 계속 이동하는 경우 EU 입국 규정이 적용됩니다. 반려동물이 어디에서 검사를 받는지 항공사에 문의하십시오. 반려동물이나 수하물을 찾거나 터미널을 변경하려면 환승 구역을 벗어나야 할 수 있습니다. 스위스, 노르웨이 및 기타 특정 지역에서 도착하는 경우는 동물 건강 측면에서 다르게 취급됩니다. 화물칸으로 운송되는 반려동물의 경우 Iberia 는 90분에서 4시간 사이의 환승 시간을 요구합니다. 상업용 화물에는 별도의 입국 규정이 적용됩니다.",
      "ZRH": "스위스는 EU에 속하지 않으며 자체 반려동물 규정을 적용합니다. 스위스 법에 따라 항공편으로 직접 환승하는 개인 반려동물은 목적지 국가의 동물 건강 규정을 충족해야 하며, 다른 운송 수단으로 계속 이동하는 경우 스위스 수입 규정이 적용됩니다. 스위스에 입국하는 반려동물은 스위스의 요건을 충족해야 하며, 여기에는 광견병 위험 국가에서 출발하는 직항에 대한 FSVO 허가가 포함되고 이 허가는 도착 최소 21일 전에 신청해야 합니다. 기내, 화물칸 또는 화물로 운송되는 반려동물이 환승 상태를 유지하는지 항공사에 확인하십시오."
    }
  };
  var TRANSIT_UI = {
    "en": {
      "source": "Official source",
      "sources": "Sources",
      "checked": "Checked on 29 December 2026",
      "noCost": "Estimate not calculated",
      "ec": "European Commission",
      "ukEntry": "Travel routes",
      "ukTransit": "Transit and quarantine",
      "icnImport": "Import requirements",
      "nrtTransit": "Transhipment",
      "nrtImport": "Dog imports from non-designated regions",
      "transit": "Transit",
      "faq": "FAQ",
      "entry": "Entry conditions",
      "connections": "Connections",
      "commercial": "Commercial movements",
      "swissLaw": "Swiss law",
      "petEntry": "Pet entry",
      "zrhConnections": "Zurich connections",
      "direct": "Direct flight · standard destination entry",
      "transitAt": "Transit at",
      "euEntry": "EU entry at",
      "s1direct": "Direct flight"
    },
    "fr": {
      "source": "Source officielle",
      "sources": "Sources",
      "checked": "Vérifié le 29 décembre 2026",
      "noCost": "Estimation non calculée",
      "ec": "Commission européenne",
      "ukEntry": "Itinéraires de voyage",
      "ukTransit": "Transit et quarantaine",
      "icnImport": "Exigences d’importation",
      "nrtTransit": "Transbordement",
      "nrtImport": "Importation de chiens depuis des régions non désignées",
      "transit": "Transit",
      "faq": "Questions fréquentes",
      "entry": "Conditions d’entrée",
      "connections": "Correspondances",
      "commercial": "Mouvements commerciaux",
      "swissLaw": "Droit suisse",
      "petEntry": "Entrée des animaux",
      "zrhConnections": "Correspondances à Zurich",
      "direct": "Vol direct · entrée standard dans le pays de destination",
      "transitAt": "Transit à",
      "euEntry": "Entrée dans l’UE à",
      "s1direct": "Vol direct"
    },
    "es": {
      "source": "Fuente oficial",
      "sources": "Fuentes",
      "checked": "Verificado el 29 de diciembre de 2026",
      "noCost": "Estimación no calculada",
      "ec": "Comisión Europea",
      "ukEntry": "Rutas de viaje",
      "ukTransit": "Tránsito y cuarentena",
      "icnImport": "Requisitos de importación",
      "nrtTransit": "Transbordo",
      "nrtImport": "Importación de perros desde regiones no designadas",
      "transit": "Tránsito",
      "faq": "Preguntas frecuentes",
      "entry": "Condiciones de entrada",
      "connections": "Conexiones",
      "commercial": "Movimientos comerciales",
      "swissLaw": "Legislación suiza",
      "petEntry": "Entrada de mascotas",
      "zrhConnections": "Conexiones en Zúrich",
      "direct": "Vuelo directo · entrada estándar en el destino",
      "transitAt": "Tránsito en",
      "euEntry": "Entrada en la UE por",
      "s1direct": "Vuelo directo"
    },
    "de": {
      "source": "Offizielle Quelle",
      "sources": "Quellen",
      "checked": "Geprüft am 29. Dezember 2026",
      "noCost": "Schätzung nicht berechnet",
      "ec": "Europäische Kommission",
      "ukEntry": "Reiserouten",
      "ukTransit": "Transit und Quarantäne",
      "icnImport": "Einfuhrbestimmungen",
      "nrtTransit": "Umladung",
      "nrtImport": "Einfuhr von Hunden aus nicht benannten Regionen",
      "transit": "Transit",
      "faq": "Häufige Fragen",
      "entry": "Einreisebedingungen",
      "connections": "Anschlüsse",
      "commercial": "Kommerzielle Verbringung",
      "swissLaw": "Schweizer Recht",
      "petEntry": "Einreise mit Haustieren",
      "zrhConnections": "Umsteigen in Zürich",
      "direct": "Direktflug · reguläre Einreise ins Zielland",
      "transitAt": "Transit in",
      "euEntry": "EU-Einreise in",
      "s1direct": "Direktflug"
    },
    "it": {
      "source": "Fonte ufficiale",
      "sources": "Fonti",
      "checked": "Verificato il 29 dicembre 2026",
      "noCost": "Stima non calcolata",
      "ec": "Commissione europea",
      "ukEntry": "Itinerari di viaggio",
      "ukTransit": "Transito e quarantena",
      "icnImport": "Requisiti di importazione",
      "nrtTransit": "Trasbordo",
      "nrtImport": "Importazione di cani da regioni non designate",
      "transit": "Transito",
      "faq": "Domande frequenti",
      "entry": "Condizioni di ingresso",
      "connections": "Coincidenze",
      "commercial": "Movimenti commerciali",
      "swissLaw": "Diritto svizzero",
      "petEntry": "Ingresso degli animali",
      "zrhConnections": "Coincidenze a Zurigo",
      "direct": "Volo diretto · ingresso standard nel paese di destinazione",
      "transitAt": "Transito a",
      "euEntry": "Ingresso nell’UE a",
      "s1direct": "Volo diretto"
    },
    "ja": {
      "source": "公式情報源",
      "sources": "情報源",
      "checked": "確認日：2026年12月29日",
      "noCost": "見積もり未計算",
      "ec": "欧州委員会",
      "ukEntry": "移動経路",
      "ukTransit": "乗り継ぎと検疫",
      "icnImport": "輸入要件",
      "nrtTransit": "積み替え",
      "nrtImport": "指定地域以外からの犬の輸入",
      "transit": "乗り継ぎ",
      "faq": "よくある質問",
      "entry": "入国条件",
      "connections": "空港内の乗り継ぎ",
      "commercial": "商業輸送",
      "swissLaw": "スイスの法律",
      "petEntry": "ペットの入国",
      "zrhConnections": "チューリッヒでの乗り継ぎ",
      "direct": "直行便 · 目的地の通常の入国規則",
      "transitAt": "乗り継ぎ：",
      "euEntry": "EU入国：",
      "s1direct": "直行便"
    },
    "ko": {
      "source": "공식 출처",
      "sources": "출처",
      "checked": "확인일: 2026년 12월 29일",
      "noCost": "예상 비용 미계산",
      "ec": "유럽연합 집행위원회",
      "ukEntry": "이동 경로",
      "ukTransit": "환승 및 검역",
      "icnImport": "수입 요건",
      "nrtTransit": "환적",
      "nrtImport": "비지정 지역에서의 개 수입",
      "transit": "환승",
      "faq": "자주 묻는 질문",
      "entry": "입국 조건",
      "connections": "연결편",
      "commercial": "상업적 이동",
      "swissLaw": "스위스 법률",
      "petEntry": "반려동물 입국",
      "zrhConnections": "취리히 환승",
      "direct": "직항 · 목적지 기본 입국 규정",
      "transitAt": "환승:",
      "euEntry": "EU 입국:",
      "s1direct": "직항"
    }
  };

  function tu(k) { return (TRANSIT_UI[LANG] || TRANSIT_UI.en)[k]; }

  function findTransitHub(code) {
    return TRANSIT_HUBS.find(function (h) { return h.iata === code; });
  }

  function transitRule(h) {
    return (TRANSIT_TRANSLATIONS[LANG] && TRANSIT_TRANSLATIONS[LANG][h.iata]) || h.rule;
  }

  function transitTextHtml(text) {
    var str = String(text == null ? '' : text);
    var re = /\b(?:CDC Dog Import Form|KLM Cargo|Lufthansa Cargo|Animal Lounge|Turkish Airlines|Emirates|flydubai|Iberia|MAPA|Aena|FSVO|Fedlex|KLM|CDC|MOCCAE|NVWA|APQA|AVS|DGAV|CBP|CDG|FRA|AMS|LHR|IST|DXB|ICN|NRT|SIN|YYZ|JFK|MAD|ZRH|LIS|PNR|PETC|IPATA|USDA|IFE)\b/g;
    return esc(str).replace(re, '<span translate="no">$&</span>');
  }

  function transitNo(text) { return '<span translate="no">' + esc(text) + '</span>'; }

  function transitMetaHtml(h) {
    if (!h.sources || !h.sources.length) return '';
    var links = h.sources.map(function (src) {
      var label = src[0].split(' · ').map(function (part) {
        if (part.charAt(0) === '@') return esc(tu(part.slice(1)));
        return transitNo(part);
      }).join(' · ');
      return '<a href="' + esc(src[1]) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
    }).join(' · ');
    return '<div class="pcc-pro-transit-meta">' + esc(h.sources.length > 1 ? tu('sources') : tu('source')) + ': ' + links +
      ' · <time datetime="2026-12-29">' + esc(tu('checked')) + '</time></div>';
  }

  /* Fingerprints let saved scenarios be migrated without retaining the superseded text. */
  var LEGACY_TRANSIT = {"1sxim1l-u503ov":["CDG","",0],"qx2vpt-2angr9":["CDG","",1],"6ie5j6-qf3a3g":["CDG","",0],"fr3dqi-1x9haw6":["CDG","",1],"1nyoayc-16ogqd4":["FRA","",0],"9p641n-1lmleon":["FRA","",1],"1c646ib-50hua3":["FRA","",0],"ye19g2-1llcb7o":["FRA","",1],"pprz3c-n3y7wi":["AMS","",0],"awhrcj-1by6don":["AMS","",1],"tfgisf-165k8gl":["AMS","",0],"1k51dcm-1hs7x80":["AMS","",1],"14e8oji-1tj5hyk":["LHR","",0],"2yps4k-wm0n0g":["LHR","",1],"779uzs-ykp0fm":["LHR","",0],"nyctqa-2v4fa6":["LHR","",1],"1yx02zq-1d8ub8i":["IST","",0],"1e7ksr6-151x3ee":["IST","",1],"1yryadh-1tiey01":["IST","",0],"18a3mr5-1y9zkxh":["IST","",1],"m5w55i-1y0da4g":["DXB","",0],"5jydvc-1rtzrtw":["DXB","",1],"2zifoa-jdudt6":["DXB","",0],"1uwld6c-ezfz4e":["DXB","",1],"1vhgbz7-9bl5nb":["ICN","",0],"yfzmft-1xi1w95":["ICN","",1],"2r8m39-niugg5":["ICN","",0],"1juntiv-1j97hjv":["ICN","",1],"1tfnowo-vu2jg":["NRT","",0],"uo5zhk-1nqq2b2":["NRT","",1],"xasg8h-lrb8sv":["NRT","",0],"1tc2syp-4r7av1":["NRT","",1],"7qgwm9-1g54tud":["SIN","",0],"tsr1sr-13zpi3":["SIN","",1],"ulqbhj-r9pfx3":["SIN","",0],"a2qvox-1nxfxi1":["SIN","",1],"1hph5x6-ftrrwi":["YYZ","",0],"1t5ppe2-1eqagjm":["YYZ","",1],"g5a6h2-nxzkro":["YYZ","",0],"u40vpy-1dbx1us":["YYZ","",1],"1srtkrm-119877c":["JFK","",0],"5ugzup-v02i1x":["JFK","",1],"1hk4gee-smfxaw":["JFK","",0],"2bu41-ww1i9x":["JFK","",1],"k361nn-1rs74jt":["MAD","",0],"qnrpf9-1pr3jmj":["MAD","",1],"1hheevj-bpm19":["MAD","",0],"1lvid4t-nemlen":["MAD","",1],"1i9fqwr-wh6s0r":["ZRH","",0],"iv4r6b-10l95lt":["ZRH","",1],"w5nylo-cdde42":["ZRH","",0],"u3whs4-nubbig":["ZRH","",1],"1nrwz7-t6o9zh":["LIS","",0],"1t1q0rv-oj1by9":["LIS","",1],"787fm5-15t8rex":["LIS","",0],"3xx8lh-1xgrxtx":["LIS","",1],"1d78o4b-1eflqt3":["IST","CDG",0],"ukcnod-68xt3l":["IST","",1]};
  var LEGACY_TRANSIT_COSTS = {"1j5zf9q-9vb2to":1,"1gvs522-av51dw":1,"1m2vujm-rflbae":1};
  var LEGACY_RULE_LENGTHS = [138, 133, 125, 122, 118, 113, 107, 100, 99, 97, 92, 90, 83, 78, 71, 22];

  function legacyTransitKey(value) {
    var str = String(value == null ? '' : value);
    var a = 2166136261, b = 5381;
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      a = Math.imul(a ^ c, 16777619);
      b = Math.imul(b, 33) ^ c;
    }
    return (a >>> 0).toString(36) + '-' + (b >>> 0).toString(36);
  }

  function isLegacyTransitCost(value) {
    return typeof value === 'string' && !!LEGACY_TRANSIT_COSTS[legacyTransitKey(value.trim())];
  }

  function legacyRuleAt(text) {
    var hits = [];
    LEGACY_RULE_LENGTHS.forEach(function (len) {
      for (var i = 0; i + len <= text.length; i++) {
        var m = LEGACY_TRANSIT[legacyTransitKey(text.substr(i, len))];
        if (m && m[2]) hits.push({ start: i, end: i + len, hub: m[0], eu: m[1] });
      }
    });
    return hits;
  }

  /* Migrate any stored text snapshots from the previous Planner Pro revision.
     Normal saved scenarios store hub codes and render the current rules directly. */
  var PREVIOUS_TRANSIT_TEXT = [[417,"1ned3hl-1p2t2p9","1klimb0-1amjniq","DXB"],[610,"3vu45v-1akmvsf","14w05ng-1hahsv6","DXB"],[518,"5g4m8t-16a1ssn","tisfrw-4hlur6","DXB"],[532,"am0ya4-1mvwkju","1lzm92o-1qepx8o","DXB"],[581,"1eeqq1j-1lx3hr1","17nv4ft-1hiqpdt","DXB"],[240,"idzq6t-1l1exvl","1spc86q-7mw2h0","DXB"],[260,"12b6mjc-pje44k","vns3d3-18bsujd","DXB"],[553,"1udgpxi-1dpwnou","1bf2yp1-1k72csr","NRT"],[753,"u8l8oh-14pzhdh","4udkcr-1v4a0n1","NRT"],[697,"1lobzk4-1kmq8k2","1vno9cm-8wtvp6","NRT"],[689,"blqqgt-1oscpn","18uhqu1-hpr21v","NRT"],[706,"eo58v1-1s6bmjr","1qlj9rz-1deq80z","NRT"],[250,"2aeo8x-ookoij","lb3xhp-1y5lv5z","NRT"],[277,"oi54gy-160rdbo","1qhja3e-7vzxhs","NRT"]];

  /* Replace notices saved before MAD and ZRH were verified. */
  var PREVIOUS_UNVERIFIED_NOTICES = [[106,"wyldib-38qzwd"],[85,"r20nsz-1w56not"],[107,"1gy53v5-13p5ymv"],[96,"17cof7a-1lia6t2"],[37,"98nm0z-18ak9r"],[40,"vzcwp2-2xqmz4"],[80,"gin3q4-wazets"]];
  function migrateUnverifiedNotices(input) {
    if (!input || typeof input !== 'object' || typeof input.transit !== 'string' || !input.transit) return input;
    var text = input.transit;
    var lengths = [];
    var fingerprints = {};
    PREVIOUS_UNVERIFIED_NOTICES.forEach(function (n) {
      if (lengths.indexOf(n[0]) < 0) lengths.push(n[0]);
      fingerprints[n[1]] = n[0];
    });
    lengths.sort(function (a, b) { return b - a; });
    function noticeLength(i) {
      for (var j = 0; j < lengths.length; j++) {
        var len = lengths[j];
        if (fingerprints[legacyTransitKey(text.substr(i, len))] === len) return len;
      }
      return 0;
    }

    var routeHubs = typeof input.route === 'string'
      ? input.route.split('→').slice(1, -1).map(function (x) { return x.trim(); }).filter(function (x) { return x === 'MAD' || x === 'ZRH'; })
      : [];
    if (!routeHubs.length && Array.isArray(input.transitReferences)) {
      routeHubs = input.transitReferences.filter(function (x) { return x === 'MAD' || x === 'ZRH'; });
    }
    var routeIndex = 0;

    function parseParts() {
      var parts = text.split(' | '), result = [];
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i], code = null;
        if (p.indexOf('MAD: ') === 0 || p.indexOf('ZRH: ') === 0) {
          code = p.slice(0, 3);
          p = p.slice(5);
        }
        if (fingerprints[legacyTransitKey(p)] !== p.length) return null;
        if (!code) code = routeHubs[Math.min(i, routeHubs.length - 1)] || null;
        if (!code) return null;
        result.push(code);
      }
      return result;
    }
    var parsed = parseParts();
    if (parsed) {
      var converted = Object.assign({}, input);
      converted.transitHubs = parsed;
      converted.transit = '';
      return converted;
    }

    var result = '', refs = [], changed = false;
    for (var i = 0; i < text.length;) {
      var len = noticeLength(i);
      if (!len) { result += text.charAt(i++); continue; }
      var before = result.slice(-5);
      var code = before === 'MAD: ' ? 'MAD' : before === 'ZRH: ' ? 'ZRH' : null;
      if (code) result = result.slice(0, -5);
      else code = routeHubs[Math.min(routeIndex++, routeHubs.length - 1)] || null;
      if (!code) {
        // Preserve the scenario and its note even if no airport can be inferred.
        result += text.substr(i, len);
      } else {
        result += code + ': ' + findTransitHub(code).rule;
        if (refs.indexOf(code) < 0) refs.push(code);
        changed = true;
      }
      i += len;
    }
    if (!changed) return input;
    var out = Object.assign({}, input);
    out.transit = result;
    out.transitReferences = Array.isArray(input.transitReferences) ? input.transitReferences.slice() : [];
    refs.forEach(function (code) { if (out.transitReferences.indexOf(code) < 0) out.transitReferences.push(code); });
    return out;
  }

  function migratePreviousTransitText(input) {
    if (!input || typeof input !== 'object' || typeof input.transit !== 'string' || !input.transit) return input;
    var text = input.transit;
    var result = '', changed = false, refs = [];
    for (var i = 0; i < text.length; i++) {
      var found = null;
      var prefix = text.length - i >= 12 ? legacyTransitKey(text.substr(i, 12)) : '';
      for (var j = 0; j < PREVIOUS_TRANSIT_TEXT.length; j++) {
        var item = PREVIOUS_TRANSIT_TEXT[j];
        if (item[1] === prefix && legacyTransitKey(text.substr(i, item[0])) === item[2]) {
          found = item;
          break;
        }
      }
      if (found) {
        var hub = findTransitHub(found[3]);
        result += hub.rule;
        if (refs.indexOf(hub.iata) < 0) refs.push(hub.iata);
        i += found[0] - 1;
        changed = true;
      } else {
        result += text.charAt(i);
      }
    }
    if (!changed) return input;
    var out = Object.assign({}, input);
    var wholeHub = refs.length === 1 && text === findTransitHub(refs[0]).rule ? refs[0] : null;
    for (var k = 0; k < PREVIOUS_TRANSIT_TEXT.length; k++) {
      var prev = PREVIOUS_TRANSIT_TEXT[k];
      if (prev[0] === text.length && prev[2] === legacyTransitKey(text)) wholeHub = prev[3];
    }
    if (wholeHub && !Array.isArray(input.transitHubs)) {
      out.transitHubs = [wholeHub];
      out.transit = '';
    } else {
      out.transit = result;
      out.transitReferences = (Array.isArray(input.transitReferences) ? input.transitReferences.slice() : []);
      refs.forEach(function (code) { if (out.transitReferences.indexOf(code) < 0) out.transitReferences.push(code); });
    }
    return out;
  }

  function migrateTransitScenario(original) {
    var input = migratePreviousTransitText(migrateUnverifiedNotices(original));
    if (!input || typeof input !== 'object') return input;
    var out = input;
    function change(k, v) {
      if (out === input) out = Object.assign({}, input);
      out[k] = v;
    }
    if (isLegacyTransitCost(input.cost)) change('cost', '');
    if (typeof input.transit === 'string') {
      var text = input.transit;
      var whole = LEGACY_TRANSIT[legacyTransitKey(text)];
      var parts = text.split(' | ');
      var parsed = parts.map(function (p) { return LEGACY_TRANSIT[legacyTransitKey(p)]; });
      if (whole) {
        change('transitHubs', [whole[0]]);
        if (whole[1]) change('transitEnd', whole[1]);
        change('transit', '');
      } else if (parsed.length && parsed.every(Boolean)) {
        change('transitHubs', parsed.map(function (p) { return p[0]; }));
        change('transit', '');
      } else {
        var hits = legacyRuleAt(text).sort(function (a, b) { return a.start - b.start || b.end - a.end; });
        if (hits.length) {
          var result = '', pos = 0;
          hits.forEach(function (hit) {
            if (hit.start < pos) return;
            var h = findTransitHub(hit.hub);
            result += text.slice(pos, hit.start) + h.rule;
            pos = hit.end;
          });
          change('transit', result + text.slice(pos));
          var kept = Array.isArray(input.transitReferences) ? input.transitReferences.slice() : [];
          hits.forEach(function (hit) { if (kept.indexOf(hit.hub) < 0) kept.push(hit.hub); });
          change('transitReferences', kept);
        }
      }
    }
    return out;
  }

  function scenarioCostHtml(sc) {
    return esc(sc.cost || tu('noCost'));
  }

  function scenarioTransitHtml(sc) {
    if (Array.isArray(sc.transitHubs)) {
      if (!sc.transitHubs.length) return esc(tu('direct'));
      return sc.transitHubs.map(function (code) {
        var h = findTransitHub(code);
        if (!h) return esc(code);
        return '<div class="pcc-pro-transit-item"><strong>' + transitNo(h.iata) + ':</strong> ' +
          '<span class="pcc-pro-transit-rule">' + transitTextHtml(transitRule(h)) + '</span>' + transitMetaHtml(h) + '</div>';
      }).join('') + (sc.transitEnd ? '<div>' + esc(tu('euEntry')) + ' ' + transitNo(sc.transitEnd) + '</div>' : '');
    }
    return esc(sc.transit) + (Array.isArray(sc.transitReferences) ? sc.transitReferences.map(function (code) {
      var h = findTransitHub(code);
      return h ? '<div>' + transitNo(code) + transitMetaHtml(h) + '</div>' : '';
    }).join('') : '');
  }

  /* Keep every Pro panel below the page H1 and the main free tool/content. */
  function placeBelowFreeContent(panel, kind) {
    var main = D.querySelector('main#main') || D.querySelector('main') || D.body;
    function after(el) { if (el && el.parentNode) { el.parentNode.insertBefore(panel, el.nextSibling); return true; } return false; }
    function before(el) { if (el && el.parentNode) { el.parentNode.insertBefore(panel, el); return true; } return false; }
    if (kind === 'planner') {
      var pl = D.getElementById('pl2-app');
      if (pl && after(pl)) return;
    } else if (kind === 'compare') {
      var cmp = D.getElementById('ppc-compare') || D.getElementById('cmp-app');
      if (cmp && after(cmp)) return;
    } else if (kind === 'passport') {
      var pp = D.getElementById('ppc-passport');
      if (pp) { pp.appendChild(panel); return; }
    } else if (kind === 'country') {
      /* Below the hero, the 30-second summary and the main entry rules. */
      var h1 = main.querySelector('h1');
      var primary = main.querySelector('#federal') || main.querySelector('#quick-summary-30s');
      while (primary && primary.parentNode !== main && primary.parentNode !== D.body) primary = primary.parentNode;
      if (primary && primary.parentNode === main && (!h1 || (h1.compareDocumentPosition(primary) & 4) || primary.contains(h1))) {
        after(primary); return;
      }
      var ticket = main.querySelector('.bp-ticket');
      if (ticket && after(ticket)) return;
    } else if (kind === 'airport') {
      /* Below the airport map and the free terminal, relief-area and vet information. */
      var disc = null;
      for (var i = 0; i < main.children.length; i++) {
        if (main.children[i].classList.contains('airport-disclaimer')) { disc = main.children[i]; break; }
      }
      if (disc && before(disc)) return;
      var layouts = main.querySelectorAll('.airport-layout');
      var last = layouts.length ? layouts[layouts.length - 1] : null;
      while (last && last.parentNode !== main && last.parentNode !== D.body) last = last.parentNode;
      if (last && after(last)) return;
    }
    main.appendChild(panel);
  }

  /* === STATION 1: PLANNER PRO (/planner/) === */
  function initPlannerPro() {
    var root = D.getElementById('pl2-app') || D.querySelector('main#main');
    if (!root || D.getElementById('pcc-pro-planner')) return;

    if (!ACTIVE) {
      var teaser = buildTeaser('plTitle', 'plTeaser');
      teaser.id = 'pcc-pro-planner';
      placeBelowFreeContent(teaser, 'planner');
      return;
    }

    var legs = [];
    var scenarios = [];
    try { scenarios = JSON.parse(localStorage.getItem('pcc_pro_pl_scenarios') || '[]') || []; } catch (e) { scenarios = []; }
    /* 02/01/2027 (Marc GO 17:48): the 2 built-in sample scenarios are removed; only scenarios saved by the user are listed. */
    if (!Array.isArray(scenarios)) scenarios = [];
    if (scenarios.length) {
      var migratedScenarios = scenarios.map(migrateTransitScenario);
      if (migratedScenarios.some(function (sc, i) { return sc !== scenarios[i]; })) {
        scenarios = migratedScenarios;
        try { localStorage.setItem('pcc_pro_pl_scenarios', JSON.stringify(scenarios)); } catch (e) {}
      }
    }

    var sec = D.createElement('section');
    sec.id = 'pcc-pro-planner';
    sec.className = 'pcc-pro-panel pcc-pro-station';
    var opts = TRANSIT_HUBS.map(function (h) {
      return '<option value="' + h.iata + '">' + h.iata + ' — ' + esc(h.city) + ' (' + esc(h.country) + ')</option>';
    }).join('');

    sec.innerHTML =
      '<div class="pcc-pro-station__hd">' +
        '<div class="pcc-pro-station__title-wrap">' +
          '<span class="pcc-pro-badge" translate="no">' + esc(tr('line8')) + '</span>' +
          '<h2 class="pcc-pro-station__title">' + esc(tr('plTitle')) + '</h2>' +
        '</div>' +
        brandChipHtml() +
      '</div>' +
      '<p class="pcc-pro-station__sub">' + esc(tr('plSub')) + '</p>' +
      '<div class="pcc-pro-actions" style="margin-top:10px">' +
        '<div class="pcc-pro-fld" style="flex:1 1 240px;max-width:340px">' +
          '<select id="pcc-pro-pl-hub" aria-label="Transit hub">' + opts + '</select>' +
        '</div>' +
        '<button type="button" class="pcc-pro-btn" id="pcc-pro-pl-add">' + esc(tr('plAddLeg')) + '</button>' +
        '<button type="button" class="pcc-pro-btn pcc-pro-btn--navy" id="pcc-pro-pl-save">' + esc(tr('plSaveScen')) + '</button>' +
        '<button type="button" class="pcc-pro-btn pcc-pro-btn--ghost" id="pcc-pro-pl-pdf">' + esc(tr('exportPdf')) + '</button>' +
      '</div>' +
      '<p class="pcc-pro-stop-err" id="pcc-pro-pl-stoperr" role="alert" hidden></p>' +
      '<div class="pcc-pro-legs" id="pcc-pro-pl-legs"></div>' +
      '<div class="pcc-pro-card" style="margin-top:12px">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">' +
          '<h3 style="margin:0">' + esc(tr('plScenHead')) + '</h3>' +
          '<button type="button" class="pcc-pro-btn pcc-pro-btn--ghost pcc-pro-btn--sm" id="pcc-pro-pl-clear">' + esc(tr('plClearScen')) + '</button>' +
        '</div>' +
        '<div class="pcc-pro-tbl-wrap"><table class="pcc-pro-tbl"><thead><tr>' +
          '<th>' + esc(tr('plColRoute')) + '</th><th>' + esc(tr('plColLegs')) + '</th><th>' + esc(tr('plColCost')) + '</th><th>' + esc(tr('plColTransit')) + '</th><th></th>' +
        '</tr></thead><tbody id="pcc-pro-pl-scens"></tbody></table></div>' +
      '</div>';

    placeBelowFreeContent(sec, 'planner');

    function currentFromTo() {
      var fEl = D.getElementById('pl2-from');
      var aEl = D.getElementById('pl2-arr') || D.getElementById('pl2-to');
      var from = (fEl && fEl.value) ? fEl.value : 'JFK';
      var to = (aEl && aEl.value) ? aEl.value : 'CDG';
      var costNode = D.querySelector('.pl2-total strong, .pl2-budget-total, [data-pl2-total]');
      var cost = costNode ? costNode.textContent.trim() : '';
      if (isLegacyTransitCost(cost)) cost = '';
      return { from: from, to: to, cost: cost };
    }

    function renderLegs() {
      var box = D.getElementById('pcc-pro-pl-legs');
      if (!legs.length) {
        box.innerHTML = '<div class="pcc-pro-leg"><div class="pcc-pro-leg__info">' + esc(tr('plNoLegs')) + '</div></div>';
        return;
      }
      var cur = currentFromTo();
      var chain = [cur.from].concat(legs.map(function (l) { return l.iata; })).concat([cur.to]).join(' → ');
      box.innerHTML = '<div class="pcc-pro-pill pcc-pro-pill--ok" style="align-self:flex-start">' + esc(chain) + ' (' + (legs.length + 1) + ' legs)</div>' +
        legs.map(function (l, idx) {
          return '<div class="pcc-pro-leg">' +
            '<div class="pcc-pro-leg__info">' +
              '<strong>Stop ' + (idx + 1) + ': <span translate="no">' + esc(l.iata) + '</span> — ' + esc(l.city) + ' (' + esc(l.country) + ')</strong><br>' +
              '<div class="pcc-pro-transit-rule">' + transitTextHtml(transitRule(l)) + '</div>' +
              transitMetaHtml(l) + '<div class="pcc-pro-transit-guides">' +
              '<a href="' + esc(PFX + l.guide) + '">Country guide</a> · <a href="' + esc(PFX + l.airport) + '">Airport guide</a></div>' +
            '</div>' +
            '<button type="button" class="pcc-pro-btn pcc-pro-btn--ghost pcc-pro-btn--sm" data-rm-leg="' + idx + '">' + esc(tr('plRemove')) + '</button>' +
          '</div>';
        }).join('');
      box.querySelectorAll('[data-rm-leg]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          legs.splice(+btn.getAttribute('data-rm-leg'), 1);
          renderLegs();
        });
      });
    }

    function renderScenarios() {
      var tb = D.getElementById('pcc-pro-pl-scens');
      if (!scenarios.length) {
        tb.innerHTML = '<tr class="pcc-pro-scen-empty"><td colspan="5">' + esc(tr('plNoScen')) + '</td></tr>';
        return;
      }
      tb.innerHTML = scenarios.map(function (s, idx) {
        return '<tr>' +
          '<td data-label="' + esc(tr('plColRoute')) + '"><strong translate="no">' + esc(s.route) + '</strong></td>' +
          '<td data-label="' + esc(tr('plColLegs')) + '">' + esc(s.legs) + '</td>' +
          '<td data-label="' + esc(tr('plColCost')) + '">' + scenarioCostHtml(s) + '</td>' +
          '<td data-label="' + esc(tr('plColTransit')) + '">' + scenarioTransitHtml(s) + '</td>' +
          '<td><button type="button" class="pcc-pro-btn pcc-pro-btn--ghost pcc-pro-btn--sm" data-rm-sc="' + idx + '">×</button></td>' +
        '</tr>';
      }).join('');
      tb.querySelectorAll('[data-rm-sc]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          scenarios.splice(+btn.getAttribute('data-rm-sc'), 1);
          try { localStorage.setItem('pcc_pro_pl_scenarios', JSON.stringify(scenarios)); } catch (e) {}
          renderScenarios();
        });
      });
    }

    function showStopErr(msg) {
      var el = D.getElementById('pcc-pro-pl-stoperr');
      if (!el) return;
      el.textContent = msg || '';
      el.hidden = !msg;
    }
    function apCode(v) { return String(v || '').trim().toUpperCase(); }

    D.getElementById('pcc-pro-pl-add').addEventListener('click', function () {
      var code = D.getElementById('pcc-pro-pl-hub').value;
      var hub = TRANSIT_HUBS.find(function (h) { return h.iata === code; });
      if (!hub) return;
      /* 02/01/2027 (Marc GO 17:48): refuse a transit hub identical to the destination or the departure airport. */
      var cur = currentFromTo();
      if (apCode(hub.iata) === apCode(cur.to)) { showStopErr(tr('plStopIsDest', { code: hub.iata })); return; }
      if (apCode(hub.iata) === apCode(cur.from)) { showStopErr(tr('plStopIsOrigin', { code: hub.iata })); return; }
      if (legs.some(function (l) { return l.iata === hub.iata; })) { showStopErr(tr('plStopDup', { code: hub.iata })); return; }
      showStopErr('');
      if (legs.length < 3) {
        legs.push(hub);
        renderLegs();
      }
    });
    D.getElementById('pcc-pro-pl-hub').addEventListener('change', function () { showStopErr(''); });
    /* If the public planner's departure/arrival changes, drop stops that became identical to it and say why. */
    ['pl2-from', 'pl2-arr', 'pl2-to'].forEach(function (id) {
      var el = D.getElementById(id);
      if (!el) return;
      el.addEventListener('change', function () {
        var cur = currentFromTo(), bad = null, key = '';
        legs = legs.filter(function (l) {
          if (apCode(l.iata) === apCode(cur.to)) { bad = l.iata; key = 'plStopIsDest'; return false; }
          if (apCode(l.iata) === apCode(cur.from)) { bad = l.iata; key = 'plStopIsOrigin'; return false; }
          return true;
        });
        showStopErr(bad ? tr(key, { code: bad }) : '');
        renderLegs();
      });
    });

    D.getElementById('pcc-pro-pl-save').addEventListener('click', function () {
      var cur = currentFromTo();
      var route = [cur.from].concat(legs.map(function (l) { return l.iata; })).concat([cur.to]).join(' → ');
      scenarios.unshift({ id: String(Date.now()), route: route, legs: legs.length + 1, cost: cur.cost, transit: legs.length ? '' : 'Direct flight · standard destination entry', transitHubs: legs.map(function (l) { return l.iata; }) });
      scenarios = scenarios.slice(0, 3);
      try { localStorage.setItem('pcc_pro_pl_scenarios', JSON.stringify(scenarios)); } catch (e) {}
      renderScenarios();
    });

    D.getElementById('pcc-pro-pl-clear').addEventListener('click', function () {
      scenarios = [];
      try { localStorage.setItem('pcc_pro_pl_scenarios', '[]'); } catch (e) {}
      renderScenarios();
    });

    D.getElementById('pcc-pro-pl-pdf').addEventListener('click', function () {
      var cur = currentFromTo();
      var legsHtml = legs.length
        ? '<ul>' + legs.map(function (l, i) { return '<li style="margin-bottom:12px"><strong>Stop ' + (i + 1) + ' (' + transitNo(l.iata) + ' — ' + esc(l.city) + '):</strong> <span class="pcc-pro-transit-rule">' + transitTextHtml(transitRule(l)) + '</span>' + transitMetaHtml(l) + '</li>'; }).join('') + '</ul>'
        : '<p>Direct itinerary: ' + esc(cur.from) + ' → ' + esc(cur.to) + '</p>';
      var scenHtml = '<table><thead><tr><th>' + esc(tr('plColRoute')) + '</th><th>' + esc(tr('plColLegs')) + '</th><th>' + esc(tr('plColCost')) + '</th><th>' + esc(tr('plColTransit')) + '</th></tr></thead><tbody>' +
        scenarios.map(migrateTransitScenario).map(function (s) { return '<tr><td data-label="' + esc(tr('plColRoute')) + '">' + esc(s.route) + '</td><td data-label="' + esc(tr('plColLegs')) + '">' + esc(s.legs) + '</td><td data-label="' + esc(tr('plColCost')) + '">' + scenarioCostHtml(s) + '</td><td data-label="' + esc(tr('plColTransit')) + '">' + scenarioTransitHtml(s) + '</td></tr>'; }).join('') +
        '</tbody></table>';
      openBrandedPrint('Multi-Stop Pet Travel Plan', '<div class="box"><strong>Active Route:</strong> ' + esc(cur.from) + ' → ' + esc(cur.to) + '</div><h3>Transit Pet Rules</h3>' + legsHtml + '<h3>Route Scenario Comparison</h3>' + scenHtml, true);
    });

    renderLegs();
    renderScenarios();
  }

  /* === STATION 2: COMPARE PRO (/airlines/compare/) === */
  function initComparePro() {
    var target = D.getElementById('cmp-app') || D.querySelector('main#main .cmp-wrap, main#main');
    if (!target || D.getElementById('pcc-pro-compare')) return;

    if (!ACTIVE) {
      var teaser = buildTeaser('cmpTitle', 'cmpTeaser');
      teaser.id = 'pcc-pro-compare';
      placeBelowFreeContent(teaser, 'compare');
      return;
    }

    var sec = D.createElement('section');
    sec.id = 'pcc-pro-compare';
    sec.className = 'pcc-pro-panel pcc-pro-station';
    sec.innerHTML =
      '<div class="pcc-pro-station__hd">' +
        '<div class="pcc-pro-station__title-wrap">' +
          '<span class="pcc-pro-badge" translate="no">' + esc(tr('line8')) + '</span>' +
          '<span class="pcc-pro-badge pcc-pro-badge--gold">4–5 Airlines Active</span>' +
          '<h2 class="pcc-pro-station__title">' + esc(tr('cmpTitle')) + '</h2>' +
        '</div>' +
        brandChipHtml() +
      '</div>' +
      '<p class="pcc-pro-station__sub">' + esc(tr('cmpSub')) + '</p>' +
      '<div class="pcc-pro-grid pcc-pro-grid--3" style="margin-top:10px;align-items:end">' +
        '<label class="pcc-pro-chk"><input type="checkbox" id="pcc-pro-cmp-cargo"><span>' + esc(tr('cmpCargo')) + '</span></label>' +
        '<div class="pcc-pro-fld"><span>' + esc(tr('cmpBrachy')) + '</span>' +
          '<select id="pcc-pro-cmp-brachy">' +
            '<option value="all">' + esc(tr('cmpBrachyAll')) + '</option>' +
            '<option value="ok">' + esc(tr('cmpBrachyOk')) + '</option>' +
            '<option value="noban">' + esc(tr('cmpBrachyNoBan')) + '</option>' +
          '</select>' +
        '</div>' +
        '<div class="pcc-pro-fld"><span>' + esc(tr('cmpWeight')) + '</span>' +
          '<div style="display:flex;gap:6px">' +
            '<input type="number" id="pcc-pro-cmp-w" min="1" max="80" step="0.5" placeholder="e.g. 8">' +
            '<select id="pcc-pro-cmp-wu" style="width:72px;flex:0 0 72px"><option value="kg">kg</option><option value="lb">lb</option></select>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="pcc-pro-actions">' +
        '<span class="pcc-pro-pill pcc-pro-pill--ok" id="pcc-pro-cmp-count"></span>' +
        '<button type="button" class="pcc-pro-btn" id="pcc-pro-cmp-apply">' + esc(tr('cmpApply5')) + '</button>' +
        '<button type="button" class="pcc-pro-btn pcc-pro-btn--navy" id="pcc-pro-cmp-pdf">' + esc(tr('exportPdf')) + '</button>' +
      '</div>' +
      '<div id="pcc-pro-cmp-chips" class="pcc-pro-actions" style="margin-top:8px"></div>';

    placeBelowFreeContent(sec, 'compare');

    function parseMaxKg(a) {
      if (a.cabin_max_kg != null && !isNaN(+a.cabin_max_kg)) return +a.cabin_max_kg;
      var txt = String(a.cabin_weight || a.weight || '');
      if (/no (?:published )?weight limit|no limit/i.test(txt)) return 99;
      var mKg = txt.match(/(d+(?:.d+)?)s*kg/i);
      if (mKg) return +mKg[1];
      var mLb = txt.match(/(d+(?:.d+)?)s*lb/i);
      if (mLb) return +mLb[1] * 0.453592;
      return null;
    }

    function hasCargo(a) {
      var s = String(a.hold_cargo || a.cargo || a.hold || '').toLowerCase();
      if (!s) return false;
      if (/^(no|none|not allowed|not accepted|check with airline)/.test(s)) return false;
      return /yes|cargo|hold|avih|checked|accepted|available|allowed/i.test(s);
    }

    function brachyMatch(a, mode) {
      if (mode === 'all') return true;
      var s = String(a.brachycephalic || a.brachy || '').toLowerCase();
      var fullBan = /not accepted|prohibited in cabin and hold|banned in cabin and cargo|no snub-nosed/.test(s);
      if (mode === 'noban') return !fullBan;
      if (mode === 'ok') return !fullBan && (/cabin|allowed|accepted|permitted|yes/.test(s) || !/restricted|banned|embargo/.test(s));
      return true;
    }

    var lastMatches = [];
    function runFilter() {
      var data = (window.PPC_COMPARE && window.PPC_COMPARE.airlines) || [];
      var needCargo = D.getElementById('pcc-pro-cmp-cargo').checked;
      var brachy = D.getElementById('pcc-pro-cmp-brachy').value;
      var wRaw = parseFloat(D.getElementById('pcc-pro-cmp-w').value);
      var wu = D.getElementById('pcc-pro-cmp-wu').value;
      var wKg = !isNaN(wRaw) && wRaw > 0 ? (wu === 'lb' ? wRaw * 0.453592 : wRaw) : null;

      lastMatches = data.filter(function (a) {
        if (needCargo && !hasCargo(a)) return false;
        if (!brachyMatch(a, brachy)) return false;
        if (wKg != null) {
          var max = parseMaxKg(a);
          if (max != null && wKg > max) return false;
        }
        return true;
      });

      D.getElementById('pcc-pro-cmp-count').textContent = tr('cmpMatches', { n: lastMatches.length });
      var chips = D.getElementById('pcc-pro-cmp-chips');
      chips.innerHTML = lastMatches.slice(0, 8).map(function (a) {
        return '<span class="pcc-pro-pill" translate="no">' + esc(a.name || a.slug) + '</span>';
      }).join('');
    }

    ['pcc-pro-cmp-cargo', 'pcc-pro-cmp-brachy', 'pcc-pro-cmp-w', 'pcc-pro-cmp-wu'].forEach(function (id) {
      D.getElementById(id).addEventListener('change', runFilter);
      D.getElementById(id).addEventListener('input', runFilter);
    });

    D.getElementById('pcc-pro-cmp-apply').addEventListener('click', function () {
      var top5 = lastMatches.slice(0, 5).map(function (a) { return a.slug; });
      if (!top5.length) return;
      if (window.PPCComparePro && typeof window.PPCComparePro.setSelected === 'function') {
        window.PPCComparePro.setSelected(top5);
      } else {
        var u = new URL(location.href);
        u.searchParams.set('a', top5.join(','));
        location.href = u.toString();
      }
    });

    D.getElementById('pcc-pro-cmp-pdf').addEventListener('click', function () {
      var data = (window.PPC_COMPARE && window.PPC_COMPARE.airlines) || [];
      var by = {};
      data.forEach(function (a) { by[a.slug] = a; });
      var slugs = (window.PPCComparePro && window.PPCComparePro.getSelected) ? window.PPCComparePro.getSelected() : lastMatches.slice(0, 5).map(function (a) { return a.slug; });
      var rows = slugs.map(function (s) { return by[s]; }).filter(Boolean);
      /* 02/01/2027 (Marc GO 17:48): the PDF used fields that do not exist in the comparator dataset
         (dims is an array of objects -> "[object Object]"; fees/limits -> "—"). Read the values exactly as
         displayed on the compare cards (localized, "Not listed — check airline" included); fall back to the
         dataset text fields (size_text, weight_text, fee_text, hold_text, snub_text, verified_text). */
      function uiT(key, fb) {
        try {
          var S = window.PPC_I18N && window.PPC_I18N.strings;
          if (S && S[LANG] && S[LANG][key]) return S[LANG][key];
          if (S && S.en && S.en[key]) return S.en[key];
        } catch (e) {}
        return fb;
      }
      function isCheckTxt(v) {
        v = String(v || '').trim().toLowerCase();
        return !v || /^(check with airline|to be confirmed with the airline|none)$/.test(v);
      }
      function dataText(a, field) {
        var raw = a[field];
        if (field === 'verified_text') return raw || uiT('compare.ui.notlisted', 'Not listed — check airline');
        if (isCheckTxt(raw)) return uiT('compare.ui.notlisted', 'Not listed — check airline');
        if (LANG === 'es') {
          var pack = window.PPC_COMPARE_ES && window.PPC_COMPARE_ES[a.slug];
          if (pack && pack[field]) return pack[field];
        }
        return String(raw);
      }
      var FIELDS = [
        ['size_text', 'compare.ui.dims', 'Max cabin dimensions'],
        ['weight_text', 'compare.ui.weight', 'Max weight (pet + carrier)'],
        ['fee_text', 'compare.ui.fee', 'Cabin fee'],
        ['hold_text', 'compare.ui.hold', 'Hold / Cargo'],
        ['snub_text', 'compare.ui.snub', 'Snub-nosed / brachycephalic'],
        ['verified_text', 'compare.ui.verified', 'Last verified']
      ];
      function cardOf(slug) {
        var cols = D.querySelectorAll('article.cmp-col[data-slug]');
        for (var i = 0; i < cols.length; i++) if (cols[i].getAttribute('data-slug') === slug) return cols[i];
        return null;
      }
      var heads = null;
      var body = rows.map(function (a) {
        var card = cardOf(a.slug);
        var vals = [], labels = [];
        var lis = card ? card.querySelectorAll('ul.cmp-facts > li') : [];
        if (lis.length >= FIELDS.length) {
          for (var i = 0; i < FIELDS.length; i++) {
            var k = lis[i].querySelector('.k'), v = lis[i].querySelector('.v');
            labels.push(k ? k.textContent.trim() : uiT(FIELDS[i][1], FIELDS[i][2]));
            vals.push(v ? v.textContent.trim() : dataText(a, FIELDS[i][0]));
          }
        } else {
          FIELDS.forEach(function (f) { labels.push(uiT(f[1], f[2])); vals.push(dataText(a, f[0])); });
        }
        if (!heads) heads = labels;
        var pill = card ? card.querySelector('.cmp-col__hd .cmp-pill') : null;
        var cabin = pill ? pill.textContent.trim() : (a.cabin === 'yes' ? uiT('compare.ui.cabinYes', 'Cabin') : a.cabin === 'no' ? uiT('compare.ui.cabinNo', 'No cabin') : uiT('compare.ui.cabinCheck', 'Check airline'));
        var nm = card && card.querySelector('.cmp-col__hd h2') ? card.querySelector('.cmp-col__hd h2').textContent.trim() : (a.name || a.short || a.slug);
        return '<tr><td data-label="Airline"><strong translate="no">' + esc(nm) + '</strong><br><span>' + esc(cabin) + '</span></td>' +
          vals.map(function (v, i) { return '<td data-label="' + esc(labels[i]) + '">' + esc(v) + '</td>'; }).join('') + '</tr>';
      }).join('');
      if (!heads) heads = FIELDS.map(function (f) { return uiT(f[1], f[2]); });
      var tbl = '<table><thead><tr><th>Airline</th>' + heads.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        body + '</tbody></table>';
      openBrandedPrint('Airline Pet Policy Comparison (' + rows.length + ' Airlines)', tbl);
    });

    setTimeout(runFilter, 250);
  }

  /* === STATION 3: CARRIER FIT PRO (/crate-calculator/#have-carrier) === */
  function initFitPro() {
    var host = D.querySelector('#have-carrier .fit-page, .cc-have .fit-page') || D.querySelector('main#main');
    if (!host || D.getElementById('pcc-pro-fit')) return;

    if (!ACTIVE) {
      var teaser = buildTeaser('fitTitle', 'fitTeaser');
      teaser.id = 'pcc-pro-fit';
      host.appendChild(teaser);
      return;
    }

    var sec = D.createElement('section');
    sec.id = 'pcc-pro-fit';
    sec.className = 'pcc-pro-panel pcc-pro-station';
    sec.innerHTML =
      '<div class="pcc-pro-station__hd">' +
        '<div class="pcc-pro-station__title-wrap">' +
          '<span class="pcc-pro-badge" translate="no">' + esc(tr('line8')) + '</span>' +
          '<h2 class="pcc-pro-station__title">' + esc(tr('fitTitle')) + '</h2>' +
        '</div>' +
        brandChipHtml() +
      '</div>' +
      '<p class="pcc-pro-station__sub">' + esc(tr('fitSub')) + '</p>' +
      '<div class="pcc-pro-grid" style="margin-top:10px;grid-template-columns:repeat(auto-fit,minmax(130px,1fr))">' +
        '<div class="pcc-pro-fld"><span>L (cm)</span><input type="number" id="pcc-pro-v-l" value="81" min="10" max="200" step="0.5"></div>' +
        '<div class="pcc-pro-fld"><span>W (cm)</span><input type="number" id="pcc-pro-v-w" value="56" min="10" max="150" step="0.5"></div>' +
        '<div class="pcc-pro-fld"><span>H (cm)</span><input type="number" id="pcc-pro-v-h" value="58" min="10" max="150" step="0.5"></div>' +
        '<div class="pcc-pro-fld"><span>' + esc(tr('fitActual')) + ' (kg)</span><input type="number" id="pcc-pro-v-kg" value="22" min="1" max="150" step="0.5"></div>' +
      '</div>' +
      '<div class="pcc-pro-tbl-wrap"><table class="pcc-pro-tbl"><thead><tr>' +
        '<th>' + esc(tr('fitMetric')) + '</th><th>' + esc(tr('fitKg')) + '</th><th>' + esc(tr('fitLb')) + '</th><th>' + esc(tr('fitFormula')) + '</th>' +
      '</tr></thead><tbody id="pcc-pro-v-body"></tbody></table></div>' +
      '<div class="pcc-pro-actions">' +
        '<button type="button" class="pcc-pro-btn pcc-pro-btn--navy" id="pcc-pro-v-pdf">' + esc(tr('fitExport')) + '</button>' +
      '</div>';

    host.appendChild(sec);

    function syncFromFit() {
      var fl = D.getElementById('fL'), fw = D.getElementById('fW'), fh = D.getElementById('fH'), fu = D.getElementById('fU');
      if (fl && fw && fh) {
        var factor = (fu && fu.value === 'in') ? 2.54 : 1;
        var l = parseFloat(fl.value), w = parseFloat(fw.value), h = parseFloat(fh.value);
        if (l > 0) D.getElementById('pcc-pro-v-l').value = (l * factor).toFixed(1);
        if (w > 0) D.getElementById('pcc-pro-v-w').value = (w * factor).toFixed(1);
        if (h > 0) D.getElementById('pcc-pro-v-h').value = (h * factor).toFixed(1);
      }
      calc();
    }

    function calc() {
      var L = parseFloat(D.getElementById('pcc-pro-v-l').value) || 0;
      var W = parseFloat(D.getElementById('pcc-pro-v-w').value) || 0;
      var Hh = parseFloat(D.getElementById('pcc-pro-v-h').value) || 0;
      var act = parseFloat(D.getElementById('pcc-pro-v-kg').value) || 0;
      var volKg = (L * W * Hh) / 6000;
      var chgKg = Math.max(act, volKg);
      var k2l = 2.20462;
      var inL = (L / 2.54).toFixed(1), inW = (W / 2.54).toFixed(1), inH = (Hh / 2.54).toFixed(1);
      D.getElementById('pcc-pro-v-body').innerHTML =
        '<tr><td>' + esc(tr('fitActual')) + '</td><td>' + act.toFixed(1) + ' kg</td><td>' + (act * k2l).toFixed(1) + ' lb</td><td>Scale weight (pet + crate)</td></tr>' +
        '<tr><td>' + esc(tr('fitVol')) + '</td><td>' + volKg.toFixed(1) + ' kg</td><td>' + (volKg * k2l).toFixed(1) + ' lb</td><td>' + L.toFixed(1) + ' × ' + W.toFixed(1) + ' × ' + Hh.toFixed(1) + ' cm (' + inL + ' × ' + inW + ' × ' + inH + ' in) ÷ 6000</td></tr>' +
        '<tr class="is-chargeable"><td>' + esc(tr('fitCharge')) + '</td><td>' + chgKg.toFixed(1) + ' kg</td><td>' + (chgKg * k2l).toFixed(1) + ' lb</td><td>' + (volKg > act ? 'Billed by volumetric weight (<span translate="no">IATA</span>)' : 'Billed by actual weight') + '</td></tr>';
    }

    ['pcc-pro-v-l', 'pcc-pro-v-w', 'pcc-pro-v-h', 'pcc-pro-v-kg'].forEach(function (id) {
      D.getElementById(id).addEventListener('input', calc);
    });
    ['fL', 'fW', 'fH', 'fU'].forEach(function (id) {
      var el = D.getElementById(id);
      if (el) el.addEventListener('change', syncFromFit);
    });

    D.getElementById('pcc-pro-v-pdf').addEventListener('click', function () {
      var airSel = D.getElementById('fAir');
      var airline = airSel && airSel.options[airSel.selectedIndex] ? airSel.options[airSel.selectedIndex].text : 'Selected Airline';
      var tbl = '<table><thead><tr><th>' + esc(tr('fitMetric')) + '</th><th>' + esc(tr('fitKg')) + '</th><th>' + esc(tr('fitLb')) + '</th><th>' + esc(tr('fitFormula')) + '</th></tr></thead><tbody>' +
        D.getElementById('pcc-pro-v-body').innerHTML + '</tbody></table>';
      var checklist = '<div class="box"><strong><span translate="no">IATA</span> LAR Crate Checklist:</strong><ul>' +
        '<li>Pet can stand upright without ears touching ceiling, turn around freely, and lie down naturally.</li>' +
        '<li>Ventilation on 3 sides (domestic) / 4 sides (international); metal bolts &amp; live-animal labels affixed.</li>' +
        '<li>Water &amp; food bowls clipped inside door, refillable from outside without opening crate.</li></ul></div>';
      openBrandedPrint('IATA Crate Measurement & Cargo Weight Sheet', '<p><strong>Airline:</strong> ' + esc(airline) + '</p>' + tbl + checklist);
    });

    calc();
  }

  /* === STATION 4: PASSPORT PRO (/passport/) === */
  function initPassportPro() {
    var host = D.getElementById('ppc-passport') || D.querySelector('main#main');
    if (!host || D.getElementById('pcc-pro-passport')) return;

    if (!ACTIVE) {
      var teaser = buildTeaser('passTitle', 'passTeaser');
      teaser.id = 'pcc-pro-passport';
      placeBelowFreeContent(teaser, 'passport');
      return;
    }

    var pets = [];
    try { pets = JSON.parse(localStorage.getItem('pcc_pro_pets') || '[]') || []; } catch (e) { pets = []; }
    if (!pets.length) {
      pets = [
        { name: 'Luna', species: 'dog', chip: '250269811234567', rabies: '2026-06-15', titer: '2026-07-20' },
        { name: 'Milo', species: 'cat', chip: '250269811987654', rabies: '2026-06-15', titer: '' }
      ];
    }
    var curIdx = 0;
    var brand = getBrand();

    var sec = D.createElement('section');
    sec.id = 'pcc-pro-passport';
    sec.className = 'pcc-pro-panel pcc-pro-station';
    sec.innerHTML =
      '<div class="pcc-pro-station__hd">' +
        '<div class="pcc-pro-station__title-wrap">' +
          '<span class="pcc-pro-badge" translate="no">' + esc(tr('line8')) + '</span>' +
          '<h2 class="pcc-pro-station__title">' + esc(tr('passTitle')) + '</h2>' +
        '</div>' +
        '<span id="pcc-pro-pp-brand-chip">' + brandChipHtml() + '</span>' +
      '</div>' +
      '<p class="pcc-pro-station__sub">' + esc(tr('passSub')) + '</p>' +
      '<div class="pcc-pro-grid pcc-pro-grid--2" style="margin-top:10px">' +
        '<div class="pcc-pro-card">' +
          '<h3>White-Label Agency Header</h3>' +
          '<div class="pcc-pro-fld"><span>' + esc(tr('passAgencyName')) + '</span><input type="text" id="pcc-pro-pp-ag" value="' + esc(brand.name) + '" placeholder="e.g. Transcon Pet Movers"></div>' +
          '<div class="pcc-pro-fld" style="margin-top:8px"><span>' + esc(tr('passAgencyLogo')) + '</span><input type="file" id="pcc-pro-pp-logo" accept="image/png,image/jpeg,image/svg+xml"></div>' +
          '<div class="pcc-pro-actions"><button type="button" class="pcc-pro-btn pcc-pro-btn--sm" id="pcc-pro-pp-saveb">' + esc(tr('passSaveBrand')) + '</button><span class="pcc-pro-status" id="pcc-pro-pp-bmsg"></span></div>' +
        '</div>' +
        '<div class="pcc-pro-card">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">' +
            '<h3 style="margin:0">Multi-Pet Dossier (' + pets.length + ')</h3>' +
            '<button type="button" class="pcc-pro-btn pcc-pro-btn--sm" id="pcc-pro-pp-addpet">' + esc(tr('passAddPet')) + '</button>' +
          '</div>' +
          '<div class="pcc-pro-tabs" id="pcc-pro-pp-tabs"></div>' +
          '<div class="pcc-pro-grid pcc-pro-grid--2">' +
            '<div class="pcc-pro-fld"><span>' + esc(tr('passName')) + '</span><input type="text" id="pcc-pro-pet-name"></div>' +
            '<div class="pcc-pro-fld"><span>' + esc(tr('passSpecies')) + '</span><select id="pcc-pro-pet-sp"><option value="dog">' + esc(tr('passDog')) + '</option><option value="cat">' + esc(tr('passCat')) + '</option></select></div>' +
            '<div class="pcc-pro-fld"><span>' + esc(tr('passChip')) + '</span><input type="text" id="pcc-pro-pet-chip" maxlength="15"></div>' +
            '<div class="pcc-pro-fld"><span>' + esc(tr('passRabies')) + '</span><input type="date" id="pcc-pro-pet-rab"></div>' +
            '<div class="pcc-pro-fld"><span>' + esc(tr('passTiter')) + '</span><input type="date" id="pcc-pro-pet-tit"></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="pcc-pro-actions">' +
        '<button type="button" class="pcc-pro-btn pcc-pro-btn--navy" id="pcc-pro-pp-pdf">' + esc(tr('passExport')) + '</button>' +
      '</div>';

    placeBelowFreeContent(sec, 'passport');

    function persistPets() {
      try { localStorage.setItem('pcc_pro_pets', JSON.stringify(pets)); } catch (e) {}
    }

    function renderPetTabs() {
      var tabs = D.getElementById('pcc-pro-pp-tabs');
      tabs.innerHTML = pets.map(function (p, i) {
        return '<button type="button" class="pcc-pro-tab' + (i === curIdx ? ' is-active' : '') + '" data-pet-i="' + i + '">' +
          esc(tr('passPet')) + ' #' + (i + 1) + (p.name ? ' · ' + esc(p.name) : '') + '</button>';
      }).join('');
      tabs.querySelectorAll('[data-pet-i]').forEach(function (b) {
        b.addEventListener('click', function () {
          curIdx = +b.getAttribute('data-pet-i');
          renderPetTabs();
          fillPetFields();
        });
      });
    }

    function fillPetFields() {
      var p = pets[curIdx] || pets[0];
      D.getElementById('pcc-pro-pet-name').value = p.name || '';
      D.getElementById('pcc-pro-pet-sp').value = p.species || 'dog';
      D.getElementById('pcc-pro-pet-chip').value = p.chip || '';
      D.getElementById('pcc-pro-pet-rab').value = p.rabies || '';
      D.getElementById('pcc-pro-pet-tit').value = p.titer || '';
    }

    function readPetFields() {
      var p = pets[curIdx];
      if (!p) return;
      p.name = D.getElementById('pcc-pro-pet-name').value.trim();
      p.species = D.getElementById('pcc-pro-pet-sp').value;
      p.chip = D.getElementById('pcc-pro-pet-chip').value.trim();
      p.rabies = D.getElementById('pcc-pro-pet-rab').value;
      p.titer = D.getElementById('pcc-pro-pet-tit').value;
      persistPets();
      renderPetTabs();
    }

    ['pcc-pro-pet-name', 'pcc-pro-pet-sp', 'pcc-pro-pet-chip', 'pcc-pro-pet-rab', 'pcc-pro-pet-tit'].forEach(function (id) {
      D.getElementById(id).addEventListener('change', readPetFields);
      D.getElementById(id).addEventListener('input', readPetFields);
    });

    D.getElementById('pcc-pro-pp-addpet').addEventListener('click', function () {
      if (pets.length >= 6) return;
      pets.push({ name: 'Pet ' + (pets.length + 1), species: 'dog', chip: '', rabies: '', titer: '' });
      curIdx = pets.length - 1;
      persistPets();
      renderPetTabs();
      fillPetFields();
    });

    D.getElementById('pcc-pro-pp-logo').addEventListener('change', function (ev) {
      var f = ev.target.files && ev.target.files[0];
      if (!f || f.size > 400000) return;
      var rd = new FileReader();
      rd.onload = function () {
        saveBrand(undefined, String(rd.result || ''));
        D.getElementById('pcc-pro-pp-brand-chip').innerHTML = brandChipHtml();
      };
      rd.readAsDataURL(f);
    });

    D.getElementById('pcc-pro-pp-saveb').addEventListener('click', function () {
      saveBrand(D.getElementById('pcc-pro-pp-ag').value, undefined);
      D.getElementById('pcc-pro-pp-brand-chip').innerHTML = brandChipHtml();
      D.getElementById('pcc-pro-pp-bmsg').textContent = tr('copied').replace('Copied', 'Saved');
    });

    D.getElementById('pcc-pro-pp-pdf').addEventListener('click', function () {
      readPetFields();
      var petTbl = '<table><thead><tr><th>#</th><th>' + esc(tr('passName')) + '</th><th>' + esc(tr('passSpecies')) + '</th><th>' + esc(tr('passChip')) + '</th><th>' + esc(tr('passRabies')) + '</th><th>' + esc(tr('passTiter')) + '</th></tr></thead><tbody>' +
        pets.map(function (p, i) {
          return '<tr><td>' + (i + 1) + '</td><td><strong>' + esc(p.name || '—') + '</strong></td><td>' + esc(p.species) + '</td><td translate="no">' + esc(p.chip || '—') + '</td><td>' + esc(p.rabies || '—') + '</td><td>' + esc(p.titer || '—') + '</td></tr>';
        }).join('') + '</tbody></table>';
      var out = D.querySelector('#out, .pass-out, #passport-out');
      var extra = out && out.textContent.trim().length > 40 ? '<div class="box"><h3>Generated Route Timeline</h3>' + out.innerHTML + '</div>' : '';
      openBrandedPrint('Client Pet Travel Passport Dossier', '<h3>Pets Included (' + pets.length + ')</h3>' + petTbl + extra);
    });

    renderPetTabs();
    fillPetFields();
  }

  /* === STATION 5: COUNTRY GUIDES PRO (/countries/*.html) === */
  function initCountryPro() {
    var main = D.querySelector('main#main') || D.querySelector('main');
    if (!main || D.getElementById('pcc-pro-country')) return;

    if (!ACTIVE) {
      var teaser = buildTeaser('cgTitle', 'cgTeaser');
      teaser.id = 'pcc-pro-country';
      placeBelowFreeContent(teaser, 'country');
      return;
    }

    /* Extract ONLY real verified official links already present on this page — NEVER fabricate contacts */
    var seen = {};
    var authorities = [];
    var anchors = main.querySelectorAll('a[href^="http"]');
    var authRe = /\.gov(\.|$)|\.gouv\.|\.europa\.eu|\.go\.jp|\.go\.kr|\.gc\.ca|gov\.uk|aphis|cdc\.gov|cfia|defra|senasica|agriculture|customs|douane|vet|quarantine|sanidad|bmel|dgav|avs|mpi\.govt|daff|maff|apqa/i;
    for (var i = 0; i < anchors.length; i++) {
      var a = anchors[i];
      var href = a.getAttribute('href') || '';
      if (!authRe.test(href) || seen[href]) continue;
      seen[href] = true;
      var host = '';
      try { host = new URL(href).hostname; } catch (e) { host = href; }
      var label = (a.textContent || '').trim().replace(/\s+/g, ' ');
      if (label.length < 3 || /^https?:\/\//i.test(label)) label = host;
      authorities.push({ label: label.slice(0, 90), href: href, host: host });
      if (authorities.length >= 8) break;
    }

    var dateMeta = D.querySelector('time[datetime], meta[property="article:modified_time"]');
    var checkedDate = dateMeta ? (dateMeta.getAttribute('datetime') || dateMeta.getAttribute('content') || dateMeta.textContent || '').slice(0, 10) : '';

    var rowsHtml = authorities.length
      ? authorities.map(function (it) {
          return '<tr><td><a href="' + esc(it.href) + '" target="_blank" rel="noopener">' + esc(it.label) + ' ↗</a></td><td translate="no">' + esc(it.host) + '</td></tr>';
        }).join('')
      : '<tr><td colspan="2">All verified official references are listed in the guide sections below.</td></tr>';

    var sec = D.createElement('section');
    sec.id = 'pcc-pro-country';
    sec.className = 'pcc-pro-panel pcc-pro-station';
    sec.innerHTML =
      '<div class="pcc-pro-station__hd">' +
        '<div class="pcc-pro-station__title-wrap">' +
          '<span class="pcc-pro-badge" translate="no">' + esc(tr('line8')) + '</span>' +
          '<h2 class="pcc-pro-station__title">' + esc(tr('cgTitle')) + '</h2>' +
        '</div>' +
        brandChipHtml() +
      '</div>' +
      '<p class="pcc-pro-station__sub">' + esc(tr('cgSub')) + '</p>' +
      '<div class="pcc-pro-tbl-wrap"><table class="pcc-pro-tbl"><thead><tr>' +
        '<th>' + esc(tr('cgAuthority')) + '</th><th>' + esc(tr('cgDomain')) + '</th>' +
      '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
      '<div class="pcc-pro-actions">' +
        '<button type="button" class="pcc-pro-btn pcc-pro-btn--ghost" id="pcc-pro-cg-copy">' + esc(tr('copyBtn')) + '</button>' +
        '<a class="pcc-pro-btn" href="' + esc(PFX + '/pro/desk/') + '">' + esc(tr('deskAlerts')) + '</a>' +
        '<span class="pcc-pro-status" id="pcc-pro-cg-msg"></span>' +
      '</div>';

    placeBelowFreeContent(sec, 'country');

    D.getElementById('pcc-pro-cg-copy').addEventListener('click', function () {
      var h1 = (D.querySelector('h1') && D.querySelector('h1').textContent.trim()) || D.title;
      var txt = h1 + '\n' + authorities.map(function (it) { return '- ' + it.label + ': ' + it.href; }).join('\n');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(function () {});
      }
      D.getElementById('pcc-pro-cg-msg').textContent = tr('copied');
    });
  }

  /* === STATION 6: AIRPORTS PRO (/airport/IATA/) === */
  function initAirportPro() {
    var main = D.querySelector('main#main') || D.querySelector('main');
    if (!main || D.getElementById('pcc-pro-airport')) return;

    if (!ACTIVE) {
      var teaser = buildTeaser('apTitle', 'apTeaser');
      teaser.id = 'pcc-pro-airport';
      placeBelowFreeContent(teaser, 'airport');
      return;
    }

    var mCode = PATH.match(/\/airport\/([A-Za-z]{3})\//);
    var iata = mCode ? mCode[1].toUpperCase() : '';

    /* Extract ONLY real verified cargo / BIP / vet / relief info already on this airport page */
    var items = [];
    var sections = main.querySelectorAll('section, article');
    var kw = /vet|emergency|cargo|bip|bcp|border|inspection|relief|customs|animal/i;
    for (var i = 0; i < sections.length; i++) {
      var s = sections[i];
      if (s.classList.contains('airport-hero') || s.id === 'pet-map') continue;
      var hd = s.querySelector('h2, h3');
      var title = hd ? hd.textContent.trim().replace(/\s+/g, ' ') : '';
      if (!title || !kw.test(title)) continue;
      var p = s.querySelector('p, li');
      var detail = p ? p.textContent.trim().replace(/\s+/g, ' ').slice(0, 160) : '';
      var link = s.querySelector('a[href^="http"], a[href^="tel:"]');
      var linkHtml = link ? ' <a href="' + esc(link.getAttribute('href')) + '" target="_blank" rel="noopener">' + esc(link.textContent.trim().slice(0, 50)) + ' ↗</a>' : '';
      items.push({ title: title, detail: detail, linkHtml: linkHtml });
      if (items.length >= 6) break;
    }

    var rowsHtml = items.length
      ? items.map(function (it) {
          return '<tr><td><strong>' + esc(it.title) + '</strong></td><td>' + esc(it.detail) + it.linkHtml + '</td></tr>';
        }).join('')
      : '<tr><td colspan="2">Verified relief areas and emergency veterinary references are detailed in the hub sections below.</td></tr>';

    var sec = D.createElement('section');
    sec.id = 'pcc-pro-airport';
    sec.className = 'pcc-pro-panel pcc-pro-station';
    sec.innerHTML =
      '<div class="pcc-pro-station__hd">' +
        '<div class="pcc-pro-station__title-wrap">' +
          '<span class="pcc-pro-badge" translate="no">' + esc(tr('line8')) + '</span>' +
          (iata ? '<span class="pcc-pro-badge pcc-pro-badge--gold" translate="no">' + esc(iata) + '</span>' : '') +
          '<h2 class="pcc-pro-station__title">' + esc(tr('apTitle')) + '</h2>' +
        '</div>' +
        brandChipHtml() +
      '</div>' +
      '<p class="pcc-pro-station__sub">' + esc(tr('apSub')) + '</p>' +
      '<div class="pcc-pro-tbl-wrap"><table class="pcc-pro-tbl"><thead><tr>' +
        '<th>' + esc(tr('apSection')) + '</th><th>' + esc(tr('apDetail')) + '</th>' +
      '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
      '<div class="pcc-pro-actions">' +
        '<button type="button" class="pcc-pro-btn pcc-pro-btn--ghost" id="pcc-pro-ap-copy">' + esc(tr('copyBtn')) + '</button>' +
        '<a class="pcc-pro-btn" href="' + esc(PFX + '/pro/desk/') + '">' + esc(tr('deskAlerts')) + '</a>' +
        (iata ? '<a class="pcc-pro-btn pcc-pro-btn--navy" href="' + esc(PFX + '/planner/?from=' + iata) + '">' + esc(tr('apCorridor')) + '</a>' : '') +
        '<span class="pcc-pro-status" id="pcc-pro-ap-msg"></span>' +
      '</div>';

    placeBelowFreeContent(sec, 'airport');

    D.getElementById('pcc-pro-ap-copy').addEventListener('click', function () {
      var txt = (iata ? iata + ' Airport Pet Briefing\n' : '') + items.map(function (it) { return '- ' + it.title + ': ' + it.detail; }).join('\n');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(function () {});
      }
      D.getElementById('pcc-pro-ap-msg').textContent = tr('copied');
    });
  }


  /* === 02/01/2027 (Marc 16:20): Line 8 stations Carrier Fit Pro & Passport Pro open their Pro entry (?pro=station).
     Public URLs without ?pro=station are unchanged. Pro session: the Pro panel moves to the top of the page.
     No Pro session: a short presentation (existing teaser text) with an "Acces Pro" button to /pro/. === */
  var PRO_ENTRY = (function () {
    try { return /(?:^|[?&])pro=station(?:&|$)/.test(location.search || ''); } catch (e) { return false; }
  })();
  function proEntryKind(clean) {
    if (!PRO_ENTRY) return '';
    if (/^\/passport\/?$/.test(clean)) return 'passport';
    if (/^\/crate-calculator\/?$/.test(clean)) return 'fit';
    /* 02/01/2027 (Marc GO 17:48): Compare Pro & Planner Pro stations open their Pro entry too. */
    if (/^\/airlines\/compare\/?$/.test(clean)) return 'compare';
    if (/^\/planner\/?$/.test(clean)) return 'planner';
    return '';
  }
  function applyProEntry(kind) {
    if (!kind || D.getElementById('pcc-pro-entry')) return;
    var main = D.querySelector('main#main') || D.querySelector('main');
    if (!main) return;
    var panel = D.getElementById({ fit: 'pcc-pro-fit', passport: 'pcc-pro-passport', compare: 'pcc-pro-compare', planner: 'pcc-pro-planner' }[kind]);
    if (ACTIVE) {
      if (!panel) return;
      panel.classList.add('pcc-pro-entry-top');
      main.insertBefore(panel, main.firstChild);
      return;
    }
    if (panel && panel.classList.contains('pcc-pro-teaser')) panel.hidden = true;
    var titleKey = { fit: 'fitTitle', passport: 'passTitle', compare: 'cmpTitle', planner: 'plTitle' }[kind];
    var teaserKey = { fit: 'fitTeaser', passport: 'passTeaser', compare: 'cmpTeaser', planner: 'plTeaser' }[kind];
    var sec = D.createElement('section');
    sec.id = 'pcc-pro-entry';
    sec.className = 'pcc-pro-panel pcc-pro-station pcc-pro-entry';
    sec.setAttribute('aria-label', tr(titleKey));
    sec.innerHTML =
      '<div class="pcc-pro-station__hd">' +
        '<div class="pcc-pro-station__title-wrap">' +
          '<span class="pcc-pro-badge" translate="no">' + esc(tr('line8')) + '</span>' +
          '<strong class="pcc-pro-station__title">' + esc(tr(titleKey)) + '</strong>' +
        '</div>' +
      '</div>' +
      '<div class="pcc-pro-entry__body">' +
        '<p class="pcc-pro-entry__copy">' + esc(tr(teaserKey)) + '</p>' +
        '<a class="pcc-pro-btn pcc-pro-entry__btn" href="' + esc(PFX + '/pro/') + '">' + esc(tr('accessCta')) + '</a>' +
      '</div>';
    main.insertBefore(sec, main.firstChild);
  }

  /* === Router === */
  function boot() {
    syncMetroProStations();
    setTimeout(syncMetroProStations, 450);

    var clean = PATH.replace(/^\/(fr|es|it|de|ja|ko)(?=\/|$)/, '') || '/';
    if (/^\/planner\/?$/.test(clean)) {
      initPlannerPro();
    } else if (/^\/airlines\/compare\/?$/.test(clean)) {
      initComparePro();
    } else if (/^\/crate-calculator\/?$/.test(clean)) {
      initFitPro();
    } else if (/^\/passport\/?$/.test(clean)) {
      initPassportPro();
    } else if (/^\/countries\/[^/]+\.html$/.test(clean) && !/-map\.html$/.test(clean) && !/\/index\.html$/.test(clean)) {
      initCountryPro();
    } else if (/^\/airport\/[A-Za-z]{3}\/?$/.test(clean)) {
      initAirportPro();
    }
    applyProEntry(proEntryKind(clean));
  }

  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
