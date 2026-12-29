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
      var okPlan = (plan === 'pro' || plan === 'solo' || plan === 'agency' || plan === 'team');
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
    lk.href = '/assets/css/pcc-pro-stations.css?v=20261229l8v2';
    (D.head || H).appendChild(lk);
  }

  /* === 7-Language Dictionary (EN, FR, ES, IT, DE, JA, KO) === */
  var I18N = {
    en: {
      line8: 'Line 8 · Pro',
      unlocked: 'Unlocked',
      unlockCta: 'Unlock with Pet Desk Pro →',
      lockedTip: 'Pet Desk Pro station — click to unlock',
      agencyLabel: 'Agency',
      defaultAgency: 'Your Agency',
      exportPdf: 'Export Client PDF',
      copyBtn: 'Copy summary',
      copied: 'Copied ✓',
      deskAlerts: 'Open Desk Rule Alerts →',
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
      cgTitle: 'Country Guides Pro — Official Authorities & Rule-Change Alerts',
      cgSub: 'Verified government authorities and border veterinary links extracted directly from this guide, plus live Desk rule-change alerts.',
      cgTeaser: 'Unlock quick-access Official Authorities & Border Vet Contacts table + Rule-Change Alerts check.',
      cgAuthority: 'Official Authority / Resource',
      cgDomain: 'Verified Domain',
      cgAlertBadge: 'Rule-Change Monitor active',
      cgLastCheck: 'Verified on this page',
      apTitle: 'Airports Pro — Cargo / BIP / Vet Contacts & Corridor Alerts',
      apSub: 'Verified airport vet, pet relief, cargo/BIP references extracted from this hub guide, plus Corridor Alerts.',
      apTeaser: 'Unlock quick-access Airport Cargo / BIP / Vet Contacts briefing + Corridor Alerts.',
      apSection: 'Hub Section / Contact',
      apDetail: 'Verified Details on Page',
      apCorridor: 'Plan from this airport →'
    },
    fr: {
      line8: 'Ligne 8 · Pro',
      unlocked: 'Débloqué',
      unlockCta: 'Débloquer avec Pet Desk Pro →',
      lockedTip: 'Station Pet Desk Pro — cliquez pour débloquer',
      agencyLabel: 'Agence',
      defaultAgency: 'Votre Agence',
      exportPdf: 'Exporter PDF Client',
      copyBtn: 'Copier le résumé',
      copied: 'Copié ✓',
      deskAlerts: 'Ouvrir les Alertes Desk →',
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
      cgTitle: 'Country Guides Pro — Autorités Officielles & Alertes Règles',
      cgSub: 'Autorités gouvernementales et contacts vétérinaires officiels extraits de ce guide + suivi des changements de règles Desk.',
      cgTeaser: 'Débloquez le tableau rapide Autorités Officielles & Vétérinaires frontaliers + Alertes changements de règles.',
      cgAuthority: 'Autorité officielle / Ressource',
      cgDomain: 'Domaine vérifié',
      cgAlertBadge: 'Veille règles active',
      cgLastCheck: 'Vérifié sur cette page',
      apTitle: 'Airports Pro — Contacts Cargo / PIF / Véto & Alertes Corridor',
      apSub: 'Références véto, zones de soulagement et cargo/PIF extraites de cette fiche aéroport + Alertes Corridor.',
      apTeaser: 'Débloquez le briefing rapide Cargo / PIF / Véto de l’aéroport + Alertes Corridor.',
      apSection: 'Section / Contact Hub',
      apDetail: 'Détails vérifiés sur la page',
      apCorridor: 'Planifier depuis cet aéroport →'
    },
    es: {
      line8: 'Línea 8 · Pro',
      unlocked: 'Desbloqueado',
      unlockCta: 'Desbloquear con Pet Desk Pro →',
      lockedTip: 'Estación Pet Desk Pro — clic para desbloquear',
      agencyLabel: 'Agencia',
      defaultAgency: 'Tu Agencia',
      exportPdf: 'Exportar PDF Cliente',
      copyBtn: 'Copiar resumen',
      copied: 'Copiado ✓',
      deskAlerts: 'Abrir Alertas Desk →',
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
      cgTitle: 'Country Guides Pro — Autoridades Oficiales y Alertas',
      cgSub: 'Autoridades oficiales y enlaces veterinarios extraídos de esta guía + alertas de cambios normativos Desk.',
      cgTeaser: 'Desbloquea el panel de Autoridades Oficiales y Contactos Veterinarios + Alertas de cambios.',
      cgAuthority: 'Autoridad oficial / Recurso',
      cgDomain: 'Dominio verificado',
      cgAlertBadge: 'Monitor de cambios activo',
      cgLastCheck: 'Verificado en esta página',
      apTitle: 'Airports Pro — Cargo / PIF / Veterinario y Alertas de Corredor',
      apSub: 'Referencias verificadas de veterinario, áreas de alivio y cargo/PIF de este aeropuerto + Alertas de corredor.',
      apTeaser: 'Desbloquea el panel rápido Cargo / PIF / Veterinario + Alertas de corredor.',
      apSection: 'Sección / Contacto',
      apDetail: 'Detalles verificados',
      apCorridor: 'Planificar desde este aeropuerto →'
    },
    it: {
      line8: 'Linea 8 · Pro',
      unlocked: 'Sbloccato',
      unlockCta: 'Sblocca con Pet Desk Pro →',
      lockedTip: 'Stazione Pet Desk Pro — clicca per sbloccare',
      agencyLabel: 'Agenzia',
      defaultAgency: 'La tua Agenzia',
      exportPdf: 'Esporta PDF Cliente',
      copyBtn: 'Copia riepilogo',
      copied: 'Copiato ✓',
      deskAlerts: 'Apri Avvisi Desk →',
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
      cgTitle: 'Country Guides Pro — Autorità Ufficiali & Avvisi Regole',
      cgSub: 'Autorità governative e link veterinari estratti da questa guida + avvisi Desk sui cambi normativi.',
      cgTeaser: 'Sblocca il pannello Autorità Ufficiali e Contatti Veterinari + Avvisi cambi normativi.',
      cgAuthority: 'Autorità ufficiale / Risorsa',
      cgDomain: 'Dominio verificato',
      cgAlertBadge: 'Monitor regole attivo',
      cgLastCheck: 'Verificato su questa pagina',
      apTitle: 'Airports Pro — Contatti Cargo / PIF / Vet & Avvisi Corridoio',
      apSub: 'Riferimenti verificati vet, aree cani e cargo/PIF estratti da questa scheda aeroporto + Avvisi corridoio.',
      apTeaser: 'Sblocca il pannello rapido Cargo / PIF / Vet + Avvisi corridoio.',
      apSection: 'Sezione / Contatto',
      apDetail: 'Dettagli verificati',
      apCorridor: 'Pianifica da questo aeroporto →'
    },
    de: {
      line8: 'Linie 8 · Pro',
      unlocked: 'Freigeschaltet',
      unlockCta: 'Mit Pet Desk Pro freischalten →',
      lockedTip: 'Pet Desk Pro Station — zum Freischalten klicken',
      agencyLabel: 'Agentur',
      defaultAgency: 'Ihre Agentur',
      exportPdf: 'Kunden-PDF exportieren',
      copyBtn: 'Zusammenfassung kopieren',
      copied: 'Kopiert ✓',
      deskAlerts: 'Desk-Regelwarnungen öffnen →',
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
      plRemove: 'Entfernen',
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
      cgTitle: 'Country Guides Pro — Offizielle Behörden & Regel-Alerts',
      cgSub: 'Verifizierte Behörden- und Grenztierarzt-Links direkt aus diesem Guide + Desk-Regeländerungs-Alerts.',
      cgTeaser: 'Schalten Sie die Schnellübersicht Offizielle Behörden & Grenztierärzte + Regel-Alerts frei.',
      cgAuthority: 'Behörde / Quelle',
      cgDomain: 'Verifizierte Domain',
      cgAlertBadge: 'Regel-Monitor aktiv',
      cgLastCheck: 'Auf dieser Seite geprüft',
      apTitle: 'Airports Pro — Cargo / Grenzkontrolle / Tierarzt & Korridor-Alerts',
      apSub: 'Verifizierte Tierarzt-, Relief- und Cargo/BIP-Infos aus diesem Flughafen-Guide + Korridor-Alerts.',
      apTeaser: 'Schalten Sie das Flughafen-Briefing Cargo / BIP / Tierarzt + Korridor-Alerts frei.',
      apSection: 'Bereich / Kontakt',
      apDetail: 'Verifizierte Angaben',
      apCorridor: 'Ab diesem Flughafen planen →'
    },
    ja: {
      line8: 'ライン8 · Pro',
      unlocked: '解除済み',
      unlockCta: 'Pet Desk Proで解除 →',
      lockedTip: 'Pet Desk Pro ステーション — クリックして解除',
      agencyLabel: '代理店',
      defaultAgency: '貴社名',
      exportPdf: 'クライアントPDF出力',
      copyBtn: '要約をコピー',
      copied: 'コピー済み ✓',
      deskAlerts: 'Desk ルール通知を開く →',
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
      plColTransit: '乗継条件',
      plRemove: '削除',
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
      cgTitle: 'Country Guides Pro — 公式当局リンク＆規制変更通知',
      cgSub: 'このガイド掲載の検証済み公的機関・検疫リンク一覧とDesk規制変更アラート。',
      cgTeaser: '公的検疫当局クイック一覧と規制変更アラートを解除します。',
      cgAuthority: '公式機関・リソース',
      cgDomain: '検証済みドメイン',
      cgAlertBadge: '規制監視アクティブ',
      cgLastCheck: 'ページ検証情報',
      apTitle: 'Airports Pro — 貨物・検疫・動物病院＆路線アラート',
      apSub: 'この空港ガイド掲載の緊急動物病院・リリーフエリア・貨物/BIP情報と路線アラート。',
      apTeaser: '空港貨物・BIP・動物病院クイックブリーフィングと路線アラートを解除します。',
      apSection: '空港セクション・連絡先',
      apDetail: 'ページ掲載の確認済み情報',
      apCorridor: 'この空港から計画 →'
    },
    ko: {
      line8: '8호선 · Pro',
      unlocked: '잠금 해제됨',
      unlockCta: 'Pet Desk Pro로 잠금 해제 →',
      lockedTip: 'Pet Desk Pro 스테이션 — 클릭하여 잠금 해제',
      agencyLabel: '에이전시',
      defaultAgency: '내 에이전시',
      exportPdf: '클라이언트 PDF 내보내기',
      copyBtn: '요약 복사',
      copied: '복사됨 ✓',
      deskAlerts: 'Desk 규정 알림 열기 →',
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
      plColCost: '예상 비용',
      plColTransit: '환승 유의사항',
      plRemove: '삭제',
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
      cgTitle: 'Country Guides Pro — 공식 검역 당국 & 규정 변경 알림',
      cgSub: '이 가이드에 수록된 검증된 정부·검역 기관 링크 요약과 Desk 규정 변경 알림.',
      cgTeaser: '공식 검역 당국 및 국경 수의사 빠른 연락처 요약 + 규정 변경 알림을 잠금 해제합니다.',
      cgAuthority: '공식 기관 / 리소스',
      cgDomain: '검증된 도메인',
      cgAlertBadge: '규정 변경 모니터링 활성',
      cgLastCheck: '페이지 검증 정보',
      apTitle: 'Airports Pro — 화물 / BIP / 수의사 브리핑 & 노선 알림',
      apSub: '이 공항 가이드의 검증된 응급 수의사, 펫 릴리프, 화물/BIP 정보와 노선 알림.',
      apTeaser: '공항 화물 / BIP / 수의사 빠른 브리핑 및 노선 알림을 잠금 해제합니다.',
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

  function openBrandedPrint(title, bodyHtml) {
    var b = getBrand();
    var agency = b.name || tr('defaultAgency');
    var logoHtml = b.logo ? '<img src="' + esc(b.logo) + '" alt="" style="height:40px;max-width:140px;object-fit:contain;">' : '';
    var todayStr = new Date().toISOString().slice(0, 10);
    var html = '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(title) + '</title>' +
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

  /* === Real verified transit hubs for Planner Pro === */
  var TRANSIT_HUBS = [
    { iata: 'CDG', city: 'Paris', country: 'France', guide: '/countries/france.html', airport: '/airport/CDG/', rule: 'EU airside transit (<24h) requires ISO microchip + valid rabies vaccine; entering landside requires full EU health certificate & Annex IV.' },
    { iata: 'FRA', city: 'Frankfurt', country: 'Germany', guide: '/countries/germany.html', airport: '/airport/FRA/', rule: 'Frankfurt Animal Lounge handles AVIH/cargo transits; single-ticket airside PETC transfer avoids German import customs.' },
    { iata: 'AMS', city: 'Amsterdam', country: 'Netherlands', guide: '/countries/netherlands.html', airport: '/airport/AMS/', rule: 'Schiphol Animal Hotel handles hold/cargo connections; same-PNR airside transit required to avoid full EU border clearance.' },
    { iata: 'LHR', city: 'London Heathrow', country: 'United Kingdom', guide: '/countries/uk.html', airport: '/airport/LHR/', rule: 'UK strictly prohibits inbound PETC cabin arrivals (even for transit on separate tickets); cargo/HARC transit permit required.' },
    { iata: 'IST', city: 'Istanbul', country: 'Turkey', guide: '/countries/turkey.html', airport: '/airport/IST/', rule: 'Turkish Airlines single-PNR airside transit does not require Turkish import titer; separate tickets trigger full Turkish entry rules.' },
    { iata: 'DXB', city: 'Dubai', country: 'UAE', guide: '/countries/uae.html', airport: '/airport/DXB/', rule: 'UAE requires MOCCAE transit permit for cargo/AVIH connections; pets cannot arrive in cabin into DXB.' },
    { iata: 'ICN', city: 'Seoul Incheon', country: 'South Korea', guide: '/countries/south-korea.html', airport: '/airport/ICN/', rule: 'Single-PNR airside transit bypasses Korean FAVN titer; leaving airside triggers APQA quarantine inspection.' },
    { iata: 'NRT', city: 'Tokyo Narita', country: 'Japan', guide: '/countries/japan.html', airport: '/airport/NRT/', rule: 'Airside same-day transit only; leaving secure zone triggers Japan 180-day FAVN quarantine protocol.' },
    { iata: 'SIN', city: 'Singapore Changi', country: 'Singapore', guide: '/countries/singapore.html', airport: '/airport/SIN/', rule: 'AVS transhipment licence required for all live animal transits through Changi.' },
    { iata: 'YYZ', city: 'Toronto Pearson', country: 'Canada', guide: '/countries/canada.html', airport: '/airport/YYZ/', rule: 'Connecting to US via YYZ passes US CBP Preclearance; CDC Dog Import Form applies before boarding.' },
    { iata: 'JFK', city: 'New York JFK', country: 'USA', guide: '/countries/usa.html', airport: '/airport/JFK/', rule: 'All international arrivals clear US CBP & CDC (no sterile airside transit in USA); CDC Dog Import Form mandatory.' },
    { iata: 'MAD', city: 'Madrid Barajas', country: 'Spain', guide: '/countries/spain.html', airport: '/airport/MAD/', rule: 'EU Schengen entry point: non-EU arrivals connecting to Schengen clear EU pet customs at MAD.' },
    { iata: 'ZRH', city: 'Zurich', country: 'Switzerland', guide: '/countries/switzerland.html', airport: '/airport/ZRH/', rule: 'Follows EU/CH pet entry standard; same-ticket airside non-Schengen transfer stays airside.' },
    { iata: 'LIS', city: 'Lisbon', country: 'Portugal', guide: '/countries/portugal.html', airport: '/airport/LIS/', rule: 'DGAV Traveller Entry Point notice required 48h prior if clearing customs in Lisbon.' }
  ];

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
    if (!scenarios.length) {
      scenarios = [
        { id: 's1', route: 'JFK → CDG (Direct)', legs: 1, cost: '$650–$1,150', transit: 'Direct flight · EU entry at CDG' },
        { id: 's2', route: 'JFK → IST → CDG', legs: 2, cost: '$580–$1,020', transit: 'IST airside single-PNR · EU entry at CDG' }
      ];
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
      var cost = costNode ? costNode.textContent.trim() : '$620–$1,180';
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
              '<span>' + esc(l.rule) + '</span> ' +
              '<a href="' + esc(PFX + l.guide) + '">Country guide</a> · <a href="' + esc(PFX + l.airport) + '">Airport guide</a>' +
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
      tb.innerHTML = scenarios.map(function (s, idx) {
        return '<tr>' +
          '<td><strong translate="no">' + esc(s.route) + '</strong></td>' +
          '<td>' + esc(s.legs) + '</td>' +
          '<td>' + esc(s.cost) + '</td>' +
          '<td>' + esc(s.transit) + '</td>' +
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

    D.getElementById('pcc-pro-pl-add').addEventListener('click', function () {
      var code = D.getElementById('pcc-pro-pl-hub').value;
      var hub = TRANSIT_HUBS.find(function (h) { return h.iata === code; });
      if (hub && legs.length < 3) {
        legs.push(hub);
        renderLegs();
      }
    });

    D.getElementById('pcc-pro-pl-save').addEventListener('click', function () {
      var cur = currentFromTo();
      var route = [cur.from].concat(legs.map(function (l) { return l.iata; })).concat([cur.to]).join(' → ');
      var transit = legs.length ? legs.map(function (l) { return l.iata + ': ' + l.rule.slice(0, 70) + '…'; }).join(' | ') : 'Direct flight · standard destination entry';
      scenarios.unshift({ id: String(Date.now()), route: route, legs: legs.length + 1, cost: cur.cost, transit: transit });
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
        ? '<ul>' + legs.map(function (l, i) { return '<li><strong>Stop ' + (i + 1) + ' (' + esc(l.iata) + ' — ' + esc(l.city) + '):</strong> ' + esc(l.rule) + '</li>'; }).join('') + '</ul>'
        : '<p>Direct itinerary: ' + esc(cur.from) + ' → ' + esc(cur.to) + '</p>';
      var scenHtml = '<table><thead><tr><th>' + esc(tr('plColRoute')) + '</th><th>' + esc(tr('plColLegs')) + '</th><th>' + esc(tr('plColCost')) + '</th><th>' + esc(tr('plColTransit')) + '</th></tr></thead><tbody>' +
        scenarios.map(function (s) { return '<tr><td>' + esc(s.route) + '</td><td>' + esc(s.legs) + '</td><td>' + esc(s.cost) + '</td><td>' + esc(s.transit) + '</td></tr>'; }).join('') +
        '</tbody></table>';
      openBrandedPrint('Multi-Stop Pet Travel Plan', '<div class="box"><strong>Active Route:</strong> ' + esc(cur.from) + ' → ' + esc(cur.to) + '</div><h3>Transit Pet Rules</h3>' + legsHtml + '<h3>Route Scenario Comparison</h3>' + scenHtml);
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
      var tbl = '<table><thead><tr><th>Airline</th><th>Cabin Dims</th><th>Max Weight</th><th>Cabin Fee</th><th>Hold / Cargo (<span translate="no">AVIH</span>)</th><th>Brachycephalic</th></tr></thead><tbody>' +
        rows.map(function (a) {
          return '<tr><td><strong translate="no">' + esc(a.name) + '</strong></td>' +
            '<td>' + esc(a.cabin_dims || a.dims || '—') + '</td>' +
            '<td>' + esc(a.cabin_weight || a.weight || '—') + '</td>' +
            '<td>' + esc(a.cabin_fee || a.fee || '—') + '</td>' +
            '<td>' + esc(a.hold_cargo || a.cargo || '—') + '</td>' +
            '<td>' + esc(a.brachycephalic || a.brachy || '—') + '</td></tr>';
        }).join('') +
        '</tbody></table>';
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
          '<span class="pcc-pro-pill pcc-pro-pill--ok">' + esc(tr('cgAlertBadge')) + (checkedDate ? ' · ' + esc(checkedDate) : '') + '</span>' +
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
  }

  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
