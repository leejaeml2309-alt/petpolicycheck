/*! PetPolicyCheck metro v9 "marshalling yard" (+ v11 3 Dec 2026: Main Menu pill, red top stations, full Military line) (preview 2026-12-01, branch ppc-metro-9-lignes-20261201).
    Two boarding gates on the left (Civil, Military). Civil: 8 themed lines that fan out through
    switches, then run strictly parallel and never cross. Military: 1 imposing line.
    Thin pale dotted links are decoration only (aria-hidden, pointer-events:none, no link).
    Desktop (>=821px): SVG yard drawn 1:1 in CSS px (labels placed by measured width, 0 overlap).
    Mobile (<=820px): no diagram, a vertical list of coloured lines that open on tap.
    Header strip: compact and collapsible on every English page (map/list opens on demand). */
(function () {
  "use strict";
  var LINES = [
    { id: "world", n: "1", name: "USA & world", c: "#d9b765", core: true, st: [
      ["World map", "/world-map/"], ["Country guides", "/countries/"], ["Country maps", "/countries/usa-map.html"], ["USA", "/countries/usa.html"],
      ["Hawaii", "/hawaii/"],
      ["Canada", "/countries/canada.html"], ["Mexico", "/countries/mexico.html"], ["UK", "/countries/uk.html"],
      ["France", "/countries/france.html"], ["Germany", "/countries/germany.html"], ["Italy", "/countries/italy.html"],
      ["Spain", "/countries/spain.html"], ["Japan", "/countries/japan.html"], ["South Korea", "/countries/south-korea.html"],
      ["Philippines", "/countries/philippines.html"], ["Thailand", "/countries/thailand.html"], ["India", "/countries/india.html"],
      ["Australia", "/countries/australia.html"], ["UAE", "/countries/uae.html"], ["Portugal", "/countries/portugal.html"], ["Switzerland", "/countries/switzerland.html"], ["Netherlands", "/countries/netherlands.html"], ["Ireland", "/countries/ireland.html"], ["Greece", "/countries/greece.html"], ["Austria", "/countries/austria.html"], ["Belgium", "/countries/belgium.html"], ["Singapore", "/countries/singapore.html"], ["New Zealand", "/countries/new-zealand.html"], ["Brazil", "/countries/brazil.html"], ["Turkey", "/countries/turkey.html"], ["Taiwan", "/countries/taiwan.html"], ["Morocco", "/countries/morocco.html"] ] },
    { id: "vet", n: "2", name: "Vet & clinics", c: "#a7b1d3", core: true, st: [
      ["Vet hall", "/vet-paperwork/"], ["Vet prep", "/vet-prep/"], ["Vet checklist", "/vet-prep/checklist.html"], ["Vet info", "/vet-info/"],
      ["Titer countdown", "/titer-calculator/"], ["Pet passport", "/passport/"], ["CDC dog import", "/cdc-dog-import-form/"],
      ["Partner vets", "/partner-vets/"], ["US clinics", "/clinics/usa.html"], ["Insurance", "/insurance/pet-insurance-for-travelers.html"] ] },
    { id: "air", n: "3", name: "Airlines", c: "#98c6cc", core: true, st: [
      ["Airline policies", "/airlines/"], ["Compare airlines", "/airlines/compare/"], ["Crate calculator", "/crate-calculator/"], ["Airports", "/airport/"],
      ["Policy updates", "/updates.html"], ["Flight volunteers", "/flight-volunteer/"] ] },
    { id: "faq", n: "4", name: "Before you fly", c: "#dfa572", st: [
      ["How to fly", "/how-to-fly-with-a-pet/"],
      ["Dog over 8 kg", "/dog-over-8kg/"],
      ["Real cost", "/pet-travel-cost/"],
      ["Calm your pet", "/calm-pet-on-flight/"],
      ["Snub-nosed breeds", "/airlines/snub-nosed-breeds.html"],
      ["Under-seat sizes", "/products/under-seat-carrier-size-by-airline.html"] ] },
    { id: "guides", n: "5", name: "Guides & routes", c: "#3e8e8a", st: [
      ["Routes", "/routes/"], ["Planning tools", "/planning-tools/"], ["Planner", "/planner/"],
      ["Checklist", "/pet-travel-checklist/"], ["Trip Passes", "/trip-passes/"], ["Shop & Gear", "/products/"], ["Terminal plan", "/hub/"] ] },
    { id: "ground", n: "6", name: "Rides & stays", c: "#d3a0b1", st: [
      ["Rides & taxis", "/taxi/"], ["Trains", "/countries/usa.html#train"], ["Hotels", "/hotels/"],
      ["Hotel pet rules", "/hotel-pets/"], ["Groomers", "/grooming/"] ] },
    { id: "community", n: "7", name: "Community", c: "#9dc2a0", st: [
      ["Forum", "/forum/"], ["Stories", "/forum/pet-travel-stories/"], ["Field reports", "/field-guides/"], ["News", "/news/"],
      ["Adoptions", "https://pawpartout.com/adoptions/"], ["Why adopt", "https://pawpartout.com/adoptions/why-adopt/"], ["Adoption guide", "https://pawpartout.com/adoptions/guide/"],
      ["US adoption rules", "https://pawpartout.com/adoptions/usa/"] ] },
    { id: "pro", n: "8", name: "Pro & partners", c: "#8b9ce2", _hubPro: true, st: [
      ["Pet Desk", "/pro/"], ["Partner contact", "/pro/partner/"],
      ["Country Guides Pro", "/countries/"], ["Compare Pro", "/airlines/compare/?pro=station"],
      ["Carrier Fit Pro", "/crate-calculator/?pro=station#have-carrier"], ["Planner Pro", "/planner/?pro=station"],
      ["Airports Pro", "/airport/"], ["Passport Pro", "/passport/?pro=station"],
      ["Free widgets", "/widgets/"] ] },
    { id: "military", n: "M", name: "Military", c: "#0a2e5c", mil: true, st: [
      ["Military gate", "/military/"], ["PCS moves", "/military-pcs/"], ["Military flights", "/airlines/compare/?military=1"],
      ["Veterans", "/veterans/"], ["Service dogs", "/veterans/#service-dog-support"], ["Service dog or ESA", "/veterans/#sd-vs-esa"],
      ["Handler card", "/veterans/#card"], ["Wall of Heroes", "/veterans/#wall-of-heroes"], ["VA lodging", "/veterans/#snowbirds"],
      ["K9", "/k9/"], ["K9 airline rules", "/k9/#us-airline-rules"], ["K9 crates", "/k9/#large-working-breeds-and-crates"] ] }
  ];
  var SEC = { map: "world", law: "world", vet: "vet", tools: "guides", flight: "air", shop: "guides", hotel: "ground", ground: "ground",
    grooming: "ground", forum: "community", news: "community", adoptions: "community", b2b: "pro", k9: "military", veterans: "military" };

  /* v10 (Marc 01/12): adaptive single line on every internal page (EN + es/fr/de/it/ja/ko).
     The homepage keeps the 9-station line; every other page shows Home + the stations of its own line.
     Products pages get the product-aisle line (real /products/<aisle>/ pages only). */
  var PRODUCTS = { id: "products", n: "5", name: "Products", c: "#3e8e8a", st: [
    ["All products", "/products/"], ["Carriers", "/products/carriers/"], ["Car travel", "/products/car/"], ["Comfort", "/products/comfort/"],
    ["Bowls & feeding", "/products/bowls/"], ["Outdoor gear", "/products/outdoor/"], ["Crates", "/products/crates/"],
    ["Health & ID", "/products/health/"], ["Gifts", "/products/gifts/"], ["Luggage", "/products/luggage/"] ] };
  /* @@ADAPTIVE-DATA */ var I18N = {"es":{"Ireland":"Irlanda","Greece":"Grecia","Austria":"Austria","Belgium":"Bélgica","Turkey":"Turquía","Taiwan":"Taiwán","Morocco":"Marruecos","Brazil":"Brasil","Portugal":"Portugal","Switzerland":"Suiza","Netherlands":"Países Bajos","Singapore":"Singapur","New Zealand":"Nueva Zelanda","@Scroll to zoom · drag to move":"Desplácese para hacer zoom · arrastre para moverse","@Pinch to zoom · drag to move":"Pellizque para hacer zoom · arrastre para moverse","@Map zoom":"Zoom del plano","@Zoom out":"Alejar","@Zoom in":"Acercar","@Fit the whole map":"Ajustar todo el plano","@All lines as a list":"Todas las líneas en lista","USA & world":"EE. UU. y mundo","Vet & clinics":"Veterinarios","Airlines":"Aerolíneas","Top questions":"Preguntas frecuentes","Guides & routes":"Guías y rutas","Rides & stays":"Traslados y estancias","Community":"Comunidad","Pro & partners":"Profesionales","Military":"Militares","Products":"Productos","Country maps":"Mapas de países","USA":"EE. UU.","World map":"Mapa del mundo","Country guides":"Guías por país","Canada":"Canadá","Mexico":"México","UK":"Reino Unido","France":"Francia","Germany":"Alemania","Italy":"Italia","Spain":"España","Japan":"Japón","South Korea":"Corea del Sur","Australia":"Australia","Philippines":"Filipinas","India":"India","Thailand":"Tailandia","Hawaii":"Hawái","Vet hall":"Sala veterinaria","Vet prep":"Preparar la visita","Vet checklist":"Lista veterinaria","Vet info":"Info veterinaria","Titer countdown":"Titulación","Pet passport":"Pasaporte mascota","CDC dog import":"Importación CDC","Partner vets":"Veterinarios asociados","US clinics":"Clínicas EE. UU.","Insurance":"Seguro","Airline policies":"Políticas de aerolíneas","Compare airlines":"Comparar aerolíneas","Airports":"Aeropuertos","Policy updates":"Actualizaciones","Flight volunteers":"Voluntarios de vuelo","How to fly with a pet":"Volar con mascota","Board now":"Embarcar","Under-seat sizes":"Medidas bajo el asiento","Fit check":"Prueba de tamaño","Snub-nosed breeds":"Razas braquicéfalas","Routes":"Rutas","Planning tools":"Herramientas","Planner":"Planificador","Checklist":"Lista de viaje","Gear guides":"Guías de equipo","Terminal plan":"Plano de la terminal","Rides & taxis":"Taxis y traslados","Trains":"Trenes","Hotels":"Hoteles","Hotel pet rules":"Normas de hoteles","Groomers":"Peluquerías","Forum":"Foro","Stories":"Historias","Field reports":"Informes de campo","News":"Noticias","Adoptions":"Adopciones","Why adopt":"Por qué adoptar","Adoption guide":"Guía de adopción","US adoption rules":"Normas de adopción EE. UU.","Pet Desk":"Pet Desk","Plans":"Planes","Partner contact":"Contacto de socios","Free widgets":"Widgets gratis","Military gate":"Puerta militar","PCS moves":"Traslados PCS","Military flights":"Vuelos militares","Veterans":"Veteranos","Service dogs":"Perros de servicio","Service dog or ESA":"Servicio o ESA","Handler card":"Tarjeta de guía","Wall of Heroes":"Muro de héroes","VA lodging":"Alojamiento VA","K9":"K9","K9 airline rules":"Normas K9 aéreas","K9 crates":"Jaulas K9","All products":"Todos los productos","Carriers":"Transportines","Car travel":"Viaje en coche","Comfort":"Confort","Bowls & feeding":"Comederos","Outdoor gear":"Exterior","Crates":"Jaulas","Health & ID":"Salud e identificación","Gifts":"Regalos","Luggage":"Equipaje","@Line":"Línea","@You are at":"Está en","@Open the metro map":"Abrir el plano del metro","@Close the metro map":"Cerrar el plano del metro","@Lines":"Líneas","@Home":"Inicio","@Metro map of the site":"Plano del metro del sitio","@Stations of this line":"Estaciones de esta línea","Questions":"Preguntas","Guides":"Guías","Pro":"Pro","~USA & world":"EE. UU./mundo","~Vet & clinics":"Veterinarios","~Airlines":"Aerolíneas","~Questions":"Preguntas","~Guides":"Guías","~Rides & stays":"Viajes","~Community":"Comunidad","~Pro":"Pro","~Military":"Militares","^Airlines":"Aerolíneas","^Top questions":"Preguntas","^Guides & routes":"Guías y rutas","^Rides & stays":"Traslados","^Pro & partners":"Profesionales","Dog over 8 kg":"Perro de +8 kg","Real cost":"Costo real","Calm your pet":"Calmar a la mascota","Trip Passes":"Trip Passes","Crate calculator":"Calculadora de caja","@Main Menu":"Menú principal","Before you fly":"Antes de volar","Before flying":"Antes de volar","^Before you fly":"Antes de volar","~Before flying":"Antes de volar","How to fly":"Cómo volar","Shop & Gear":"Tienda y equipo","Country Guides Pro":"Guías por país Pro","Compare Pro":"Comparar aerolíneas Pro","Carrier Fit Pro":"Calculadora de caja Pro","Planner Pro":"Planificador Pro","Airports Pro":"Aeropuertos Pro","Passport Pro":"Pasaporte mascota Pro"},"fr":{"Ireland":"Irlande","Greece":"Grèce","Austria":"Autriche","Belgium":"Belgique","Turkey":"Turquie","Taiwan":"Taïwan","Morocco":"Maroc","Brazil":"Brésil","Portugal":"Portugal","Switzerland":"Suisse","Netherlands":"Pays-Bas","Singapore":"Singapour","New Zealand":"Nouvelle-Zélande","@Scroll to zoom · drag to move":"Faites défiler pour zoomer · faites glisser pour déplacer","@Pinch to zoom · drag to move":"Pincez pour zoomer · faites glisser pour déplacer","@Map zoom":"Zoom du plan","@Zoom out":"Zoom arrière","@Zoom in":"Zoom avant","@Fit the whole map":"Ajuster tout le plan","@All lines as a list":"Toutes les lignes en liste","USA & world":"USA et monde","Vet & clinics":"Vétérinaires","Airlines":"Compagnies aériennes","Top questions":"Questions fréquentes","Guides & routes":"Guides et itinéraires","Rides & stays":"Trajets et séjours","Community":"Communauté","Pro & partners":"Pros et partenaires","Military":"Militaires","Products":"Produits","Country maps":"Cartes pays","USA":"États-Unis","World map":"Carte du monde","Country guides":"Guides pays","Canada":"Canada","Mexico":"Mexique","UK":"Royaume-Uni","France":"France","Germany":"Allemagne","Italy":"Italie","Spain":"Espagne","Japan":"Japon","South Korea":"Corée du Sud","Australia":"Australie","Philippines":"Philippines","India":"Inde","Thailand":"Thaïlande","Hawaii":"Hawaï","Vet hall":"Espace vétérinaire","Vet prep":"Préparer la visite","Vet checklist":"Checklist véto","Vet info":"Infos véto","Titer countdown":"Décompte titrage","Pet passport":"Passeport animal","CDC dog import":"Import CDC","Partner vets":"Vétérinaires partenaires","US clinics":"Cliniques USA","Insurance":"Assurance","Airline policies":"Règles des compagnies","Compare airlines":"Comparer","Airports":"Aéroports","Policy updates":"Mises à jour","Flight volunteers":"Bénévoles de vol","How to fly with a pet":"Voyager en avion","Board now":"Embarquer","Under-seat sizes":"Tailles sous le siège","Fit check":"Test de taille","Snub-nosed breeds":"Races brachycéphales","Routes":"Itinéraires","Planning tools":"Outils","Planner":"Planificateur","Checklist":"Checklist","Gear guides":"Guides matériel","Terminal plan":"Plan du terminal","Rides & taxis":"Taxis et VTC","Trains":"Trains","Hotels":"Hôtels","Hotel pet rules":"Règles hôtels","Groomers":"Toiletteurs","Forum":"Forum","Stories":"Récits","Field reports":"Rapports terrain","News":"Actualités","Adoptions":"Adoptions","Why adopt":"Pourquoi adopter","Adoption guide":"Guide d’adoption","US adoption rules":"Règles d’adoption USA","Pet Desk":"Pet Desk","Plans":"Offres","Partner contact":"Contact partenaires","Free widgets":"Widgets gratuits","Military gate":"Entrée militaire","PCS moves":"Mutations PCS","Military flights":"Vols militaires","Veterans":"Vétérans","Service dogs":"Chiens d’assistance","Service dog or ESA":"Assistance ou ESA","Handler card":"Carte maître-chien","Wall of Heroes":"Mur des héros","VA lodging":"Logement VA","K9":"K9","K9 airline rules":"Règles K9 aériennes","K9 crates":"Caisses K9","All products":"Tous les produits","Carriers":"Sacs de transport","Car travel":"Voiture","Comfort":"Confort","Bowls & feeding":"Gamelles","Outdoor gear":"Plein air","Crates":"Caisses","Health & ID":"Santé et identification","Gifts":"Cadeaux","Luggage":"Bagages","@Line":"Ligne","@You are at":"Vous êtes à","@Open the metro map":"Ouvrir le plan du métro","@Close the metro map":"Fermer le plan du métro","@Lines":"Lignes","@Home":"Accueil","@Metro map of the site":"Plan du métro du site","@Stations of this line":"Stations de cette ligne","Questions":"Questions","Guides":"Guides","Pro":"Pro","~USA & world":"USA & monde","~Vet & clinics":"Vétos","~Airlines":"Compagnies","~Questions":"Questions","~Guides":"Guides","~Rides & stays":"Trajets","~Community":"Communauté","~Pro":"Pro","~Military":"Militaires","^Airlines":"Compagnies","^Top questions":"Questions","^Guides & routes":"Guides","^Rides & stays":"Trajets","^Pro & partners":"Pros","Dog over 8 kg":"Chien de +8 kg","Real cost":"Coût réel","Calm your pet":"Calmer l’animal","Trip Passes":"Trip Pass","Crate calculator":"Calcul de caisse","@Main Menu":"Menu principal","Before you fly":"Avant le vol","Before flying":"Avant le vol","^Before you fly":"Avant le vol","~Before flying":"Avant le vol","How to fly":"Voyager en avion","Shop & Gear":"Boutique & Matériel","Country Guides Pro":"Guides pays Pro","Compare Pro":"Comparer Pro","Carrier Fit Pro":"Calcul de caisse Pro","Planner Pro":"Planificateur Pro","Airports Pro":"Aéroports Pro","Passport Pro":"Passeport animal Pro"},"de":{"Ireland":"Irland","Greece":"Griechenland","Austria":"Österreich","Belgium":"Belgien","Turkey":"Türkei","Taiwan":"Taiwan","Morocco":"Marokko","Brazil":"Brasilien","Portugal":"Portugal","Switzerland":"Schweiz","Netherlands":"Niederlande","Singapore":"Singapur","New Zealand":"Neuseeland","@Scroll to zoom · drag to move":"Zum Zoomen scrollen · zum Verschieben ziehen","@Pinch to zoom · drag to move":"Zum Zoomen zusammenziehen · zum Verschieben ziehen","@Map zoom":"Zoom des Metroplans","@Zoom out":"Verkleinern","@Zoom in":"Vergrößern","@Fit the whole map":"Ganzen Metroplan anzeigen","@All lines as a list":"Alle Linien als Liste","USA & world":"USA & Welt","Vet & clinics":"Tierärzte","Airlines":"Airlines","Top questions":"Häufige Fragen","Guides & routes":"Ratgeber & Routen","Rides & stays":"Fahrten & Unterkünfte","Community":"Community","Pro & partners":"Profis & Partner","Military":"Militär","Products":"Produkte","Country maps":"Länderkarten","USA":"USA","World map":"Weltkarte","Country guides":"Länderratgeber","Canada":"Kanada","Mexico":"Mexiko","UK":"Vereinigtes Königreich","France":"Frankreich","Germany":"Deutschland","Italy":"Italien","Spain":"Spanien","Japan":"Japan","South Korea":"Südkorea","Australia":"Australien","Philippines":"Philippinen","India":"Indien","Thailand":"Thailand","Hawaii":"Hawaii","Vet hall":"Tierarzt-Halle","Vet prep":"Tierarzt vorbereiten","Vet checklist":"Tierarzt-Checkliste","Vet info":"Tierarzt-Infos","Titer countdown":"Titer-Countdown","Pet passport":"Heimtierausweis","CDC dog import":"CDC-Hundeimport","Partner vets":"Partner-Tierärzte","US clinics":"US-Kliniken","Insurance":"Versicherung","Airline policies":"Airline-Regeln","Compare airlines":"Airlines vergleichen","Airports":"Flughäfen","Policy updates":"Aktualisierungen","Flight volunteers":"Flugpaten","How to fly with a pet":"Mit Haustier fliegen","Board now":"Jetzt boarden","Under-seat sizes":"Maße unter dem Sitz","Fit check":"Größencheck","Snub-nosed breeds":"Kurzköpfige Rassen","Routes":"Routen","Planning tools":"Planungstools","Planner":"Planer","Checklist":"Checkliste","Gear guides":"Ausrüstungsratgeber","Terminal plan":"Terminalplan","Rides & taxis":"Fahrten & Taxis","Trains":"Züge","Hotels":"Hotels","Hotel pet rules":"Hotelregeln","Groomers":"Hundesalons","Forum":"Forum","Stories":"Geschichten","Field reports":"Erfahrungsberichte","News":"News","Adoptions":"Adoptionen","Why adopt":"Warum adoptieren","Adoption guide":"Adoptionsratgeber","US adoption rules":"US-Adoptionsregeln","Pet Desk":"Pet Desk","Plans":"Tarife","Partner contact":"Partnerkontakt","Free widgets":"Kostenlose Widgets","Military gate":"Militär-Gate","PCS moves":"PCS-Umzüge","Military flights":"Militärflüge","Veterans":"Veteranen","Service dogs":"Assistenzhunde","Service dog or ESA":"Assistenzhund oder ESA","Handler card":"Hundeführerkarte","Wall of Heroes":"Wand der Helden","VA lodging":"VA-Unterkünfte","K9":"K9","K9 airline rules":"K9-Airline-Regeln","K9 crates":"K9-Boxen","All products":"Alle Produkte","Carriers":"Transporttaschen","Car travel":"Autoreise","Comfort":"Komfort","Bowls & feeding":"Näpfe & Futter","Outdoor gear":"Outdoor","Crates":"Boxen","Health & ID":"Gesundheit & ID","Gifts":"Geschenke","Luggage":"Gepäck","@Line":"Linie","@You are at":"Sie sind hier","@Open the metro map":"Metroplan öffnen","@Close the metro map":"Metroplan schließen","@Lines":"Linien","@Home":"Start","@Metro map of the site":"Metroplan der Website","@Stations of this line":"Stationen dieser Linie","Questions":"Fragen","Guides":"Ratgeber","Pro":"Pro","~USA & world":"USA & Welt","~Vet & clinics":"Tierärzte","~Airlines":"Airlines","~Questions":"Fragen","~Guides":"Ratgeber","~Rides & stays":"Unterwegs","~Community":"Community","~Pro":"Pro","~Military":"Militär","^Airlines":"Airlines","^Top questions":"Häufige Fragen","^Guides & routes":"Ratgeber","^Rides & stays":"Unterwegs","^Pro & partners":"Profis & Partner","Dog over 8 kg":"Hund über 8 kg","Real cost":"Echte Kosten","Calm your pet":"Tier beruhigen","Trip Passes":"Trip Passes","Crate calculator":"Boxenrechner","@Main Menu":"Hauptmenü","Before you fly":"Vor dem Flug","Before flying":"Vor dem Flug","^Before you fly":"Vor dem Flug","~Before flying":"Vor dem Flug","How to fly":"Fliegen mit Tier","Shop & Gear":"Shop & Zubehör","Country Guides Pro":"Länderratgeber Pro","Compare Pro":"Airlines vergleichen Pro","Carrier Fit Pro":"Boxenrechner Pro","Planner Pro":"Planer Pro","Airports Pro":"Flughäfen Pro","Passport Pro":"Heimtierausweis Pro"},"it":{"Ireland":"Irlanda","Greece":"Grecia","Austria":"Austria","Belgium":"Belgio","Turkey":"Turchia","Taiwan":"Taiwan","Morocco":"Marocco","Brazil":"Brasile","Portugal":"Portogallo","Switzerland":"Svizzera","Netherlands":"Paesi Bassi","Singapore":"Singapore","New Zealand":"Nuova Zelanda","@Scroll to zoom · drag to move":"Scorra per lo zoom · trascini per spostarsi","@Pinch to zoom · drag to move":"Pizzichi per lo zoom · trascini per spostarsi","@Map zoom":"Zoom della mappa","@Zoom out":"Riduci","@Zoom in":"Ingrandisci","@Fit the whole map":"Adattare tutta la mappa","@All lines as a list":"Tutte le linee in elenco","USA & world":"USA e mondo","Vet & clinics":"Veterinari","Airlines":"Compagnie aeree","Top questions":"Domande frequenti","Guides & routes":"Guide e itinerari","Rides & stays":"Spostamenti e soggiorni","Community":"Community","Pro & partners":"Professionisti e partner","Military":"Militari","Products":"Prodotti","Country maps":"Mappe paesi","USA":"USA","World map":"Mappa del mondo","Country guides":"Guide paese","Canada":"Canada","Mexico":"Messico","UK":"Regno Unito","France":"Francia","Germany":"Germania","Italy":"Italia","Spain":"Spagna","Japan":"Giappone","South Korea":"Corea del Sud","Australia":"Australia","Philippines":"Filippine","India":"India","Thailand":"Thailandia","Hawaii":"Hawaii","Vet hall":"Sala veterinaria","Vet prep":"Preparare la visita","Vet checklist":"Checklist veterinaria","Vet info":"Info veterinarie","Titer countdown":"Titolazione","Pet passport":"Passaporto per animali","CDC dog import":"Importazione cani CDC","Partner vets":"Veterinari partner","US clinics":"Cliniche USA","Insurance":"Assicurazione","Airline policies":"Regole delle compagnie","Compare airlines":"Confronta compagnie","Airports":"Aeroporti","Policy updates":"Aggiornamenti","Flight volunteers":"Volontari di volo","How to fly with a pet":"Volare con un animale","Board now":"Imbarco","Under-seat sizes":"Misure sotto il sedile","Fit check":"Prova misure","Snub-nosed breeds":"Razze brachicefale","Routes":"Itinerari","Planning tools":"Strumenti","Planner":"Pianificatore","Checklist":"Checklist","Gear guides":"Guide attrezzatura","Terminal plan":"Pianta del terminal","Rides & taxis":"Taxi e trasferimenti","Trains":"Treni","Hotels":"Hotel","Hotel pet rules":"Regole hotel","Groomers":"Toelettature","Forum":"Forum","Stories":"Storie","Field reports":"Resoconti sul campo","News":"Notizie","Adoptions":"Adozioni","Why adopt":"Perché adottare","Adoption guide":"Guida all’adozione","US adoption rules":"Regole adozione USA","Pet Desk":"Pet Desk","Plans":"Piani","Partner contact":"Contatto partner","Free widgets":"Widget gratuiti","Military gate":"Ingresso militare","PCS moves":"Trasferimenti PCS","Military flights":"Voli militari","Veterans":"Veterani","Service dogs":"Cani di servizio","Service dog or ESA":"Servizio o ESA","Handler card":"Tessera conduttore","Wall of Heroes":"Muro degli eroi","VA lodging":"Alloggi VA","K9":"K9","K9 airline rules":"Regole K9 aeree","K9 crates":"Gabbie K9","All products":"Tutti i prodotti","Carriers":"Trasportini","Car travel":"In auto","Comfort":"Comfort","Bowls & feeding":"Ciotole","Outdoor gear":"Outdoor","Crates":"Gabbie","Health & ID":"Salute e ID","Gifts":"Regali","Luggage":"Bagagli","@Line":"Linea","@You are at":"Sei qui","@Open the metro map":"Apri la mappa della metro","@Close the metro map":"Chiudi la mappa della metro","@Lines":"Linee","@Home":"Home","@Metro map of the site":"Mappa della metro del sito","@Stations of this line":"Stazioni di questa linea","Questions":"Domande","Guides":"Guide","Pro":"Pro","~USA & world":"USA e mondo","~Vet & clinics":"Veterinari","~Airlines":"Compagnie","~Questions":"Domande","~Guides":"Guide","~Rides & stays":"Viaggi","~Community":"Comunità","~Pro":"Pro","~Military":"Militari","^Airlines":"Compagnie","^Top questions":"Domande","^Guides & routes":"Guide e itinerari","^Rides & stays":"Viaggi","^Pro & partners":"Pro e partner","Dog over 8 kg":"Cane oltre 8 kg","Real cost":"Costo reale","Calm your pet":"Calmare l’animale","Trip Passes":"Trip Pass","Crate calculator":"Calcolo trasportino","@Main Menu":"Menu principale","Before you fly":"Prima di volare","Before flying":"Prima del volo","^Before you fly":"Prima del volo","~Before flying":"Prima del volo","How to fly":"Come volare","Shop & Gear":"Negozio e accessori","Country Guides Pro":"Guide paese Pro","Compare Pro":"Confronta compagnie Pro","Carrier Fit Pro":"Calcolo trasportino Pro","Planner Pro":"Pianificatore Pro","Airports Pro":"Aeroporti Pro","Passport Pro":"Passaporto per animali Pro"},"ja":{"Ireland":"アイルランド","Greece":"ギリシャ","Austria":"オーストリア","Belgium":"ベルギー","Turkey":"トルコ","Taiwan":"台湾","Morocco":"モロッコ","Brazil":"ブラジル","Portugal":"ポルトガル","Switzerland":"スイス","Netherlands":"オランダ","Singapore":"シンガポール","New Zealand":"ニュージーランド","@Scroll to zoom · drag to move":"スクロールでズーム · ドラッグで移動","@Pinch to zoom · drag to move":"ピンチでズーム · ドラッグで移動","@Map zoom":"路線図のズーム","@Zoom out":"縮小","@Zoom in":"拡大","@Fit the whole map":"路線図全体を表示","@All lines as a list":"全路線をリストで表示","USA & world":"米国と世界","Vet & clinics":"獣医・クリニック","Airlines":"航空会社","Top questions":"よくある質問","Guides & routes":"ガイドとルート","Rides & stays":"移動と宿泊","Community":"コミュニティ","Pro & partners":"プロ・パートナー","Military":"ミリタリー","Products":"製品","Country maps":"国別マップ","USA":"米国","World map":"世界地図","Country guides":"国別ガイド","Canada":"カナダ","Mexico":"メキシコ","UK":"英国","France":"フランス","Germany":"ドイツ","Italy":"イタリア","Spain":"スペイン","Japan":"日本","South Korea":"韓国","Australia":"オーストラリア","Philippines":"フィリピン","India":"インド","Thailand":"タイ","Hawaii":"ハワイ","Vet hall":"獣医ホール","Vet prep":"受診準備","Vet checklist":"獣医チェック","Vet info":"獣医情報","Titer countdown":"抗体価カウント","Pet passport":"ペットパスポート","CDC dog import":"CDC輸入","Partner vets":"提携獣医","US clinics":"米国のクリニック","Insurance":"保険","Airline policies":"航空会社の規定","Compare airlines":"航空会社を比較","Airports":"空港","Policy updates":"規定の更新","Flight volunteers":"フライトボランティア","How to fly with a pet":"ペットと飛行機に乗る","Board now":"いま搭乗","Under-seat sizes":"座席下サイズ","Fit check":"サイズ確認","Snub-nosed breeds":"短頭種","Routes":"ルート","Planning tools":"計画ツール","Planner":"プランナー","Checklist":"チェックリスト","Gear guides":"グッズガイド","Terminal plan":"ターミナル図","Rides & taxis":"タクシー・送迎","Trains":"鉄道","Hotels":"ホテル","Hotel pet rules":"ホテルのペット規定","Groomers":"トリミング","Forum":"フォーラム","Stories":"体験談","Field reports":"現地レポート","News":"ニュース","Adoptions":"里親","Why adopt":"里親になる理由","Adoption guide":"里親ガイド","US adoption rules":"米国の譲渡規定","Pet Desk":"Pet Desk","Plans":"プラン","Partner contact":"パートナー窓口","Free widgets":"無料ウィジェット","Military gate":"ミリタリーゲート","PCS moves":"PCS異動","Military flights":"軍関係のフライト","Veterans":"退役軍人","Service dogs":"介助犬","Service dog or ESA":"介助犬かESAか","Handler card":"ハンドラーカード","Wall of Heroes":"英雄の壁","VA lodging":"VA宿泊","K9":"K9","K9 airline rules":"K9の航空規定","K9 crates":"K9クレート","All products":"すべての製品","Carriers":"キャリー","Car travel":"車での移動","Comfort":"快適グッズ","Bowls & feeding":"食器・給水","Outdoor gear":"アウトドア","Crates":"クレート","Health & ID":"健康・迷子札","Gifts":"ギフト","Luggage":"バッグ","@Line":"路線","@You are at":"現在地","@Open the metro map":"路線図を開く","@Close the metro map":"路線図を閉じる","@Lines":"路線","@Home":"ホーム","@Metro map of the site":"サイトの路線図","@Stations of this line":"この路線の駅","Questions":"質問","Guides":"ガイド","Pro":"プロ","~USA & world":"米国と世界","~Vet & clinics":"獣医","~Airlines":"航空会社","~Questions":"質問","~Guides":"ガイド","~Rides & stays":"移動と宿泊","~Community":"コミュニティ","~Pro":"プロ","~Military":"軍関係","^Airlines":"航空会社","^Top questions":"よくある質問","^Guides & routes":"ガイドとルート","^Rides & stays":"移動と宿泊","^Pro & partners":"プロ・パートナー","Dog over 8 kg":"8 kg超の犬","Real cost":"実際の費用","Calm your pet":"ペットを落ち着かせる","Trip Passes":"トリップパス","Crate calculator":"クレート計算","@Main Menu":"メインメニュー","Before you fly":"出発前に","Before flying":"出発前","^Before you fly":"出発前","~Before flying":"出発前","How to fly":"空の旅","Shop & Gear":"ショップ＆用品","Country Guides Pro":"国別ガイド Pro","Compare Pro":"航空会社を比較 Pro","Carrier Fit Pro":"クレート計算 Pro","Planner Pro":"プランナー Pro","Airports Pro":"空港ガイド Pro","Passport Pro":"ペットパスポート Pro"},"ko":{"Ireland":"아일랜드","Greece":"그리스","Austria":"오스트리아","Belgium":"벨기에","Turkey":"튀르키예","Taiwan":"대만","Morocco":"모로코","Brazil":"브라질","Portugal":"포르투갈","Switzerland":"스위스","Netherlands":"네덜란드","Singapore":"싱가포르","New Zealand":"뉴질랜드","@Scroll to zoom · drag to move":"스크롤하여 확대 · 드래그하여 이동","@Pinch to zoom · drag to move":"핀치하여 확대 · 드래그하여 이동","@Map zoom":"노선도 확대/축소","@Zoom out":"축소","@Zoom in":"확대","@Fit the whole map":"노선도 전체 보기","@All lines as a list":"모든 노선을 목록으로","USA & world":"미국과 세계","Vet & clinics":"수의·클리닉","Airlines":"항공사","Top questions":"자주 묻는 질문","Guides & routes":"가이드와 경로","Rides & stays":"이동과 숙박","Community":"커뮤니티","Pro & partners":"프로·파트너","Military":"군인","Products":"제품","Country maps":"국가별 지도","USA":"미국","World map":"세계 지도","Country guides":"국가별 가이드","Canada":"캐나다","Mexico":"멕시코","UK":"영국","France":"프랑스","Germany":"독일","Italy":"이탈리아","Spain":"스페인","Japan":"일본","South Korea":"대한민국","Australia":"호주","Philippines":"필리핀","India":"인도","Thailand":"태국","Hawaii":"하와이","Vet hall":"수의 홀","Vet prep":"진료 준비","Vet checklist":"수의 체크리스트","Vet info":"수의 정보","Titer countdown":"항체가 카운트다운","Pet passport":"반려동물 여권","CDC dog import":"CDC 개 수입","Partner vets":"제휴 수의사","US clinics":"미국 클리닉","Insurance":"보험","Airline policies":"항공사 규정","Compare airlines":"항공사 비교","Airports":"공항","Policy updates":"규정 업데이트","Flight volunteers":"비행 봉사자","How to fly with a pet":"반려동물과 비행기 타기","Board now":"지금 탑승","Under-seat sizes":"좌석 아래 크기","Fit check":"크기 확인","Snub-nosed breeds":"단두종","Routes":"경로","Planning tools":"계획 도구","Planner":"플래너","Checklist":"체크리스트","Gear guides":"용품 가이드","Terminal plan":"터미널 지도","Rides & taxis":"택시·이동","Trains":"기차","Hotels":"호텔","Hotel pet rules":"호텔 반려동물 규정","Groomers":"미용실","Forum":"포럼","Stories":"이야기","Field reports":"현장 보고","News":"뉴스","Adoptions":"입양","Why adopt":"입양하는 이유","Adoption guide":"입양 가이드","US adoption rules":"미국 입양 규정","Pet Desk":"Pet Desk","Plans":"요금제","Partner contact":"파트너 문의","Free widgets":"무료 위젯","Military gate":"군인 게이트","PCS moves":"PCS 이동","Military flights":"군 항공편","Veterans":"참전용사","Service dogs":"보조견","Service dog or ESA":"보조견 또는 ESA","Handler card":"핸들러 카드","Wall of Heroes":"영웅의 벽","VA lodging":"VA 숙소","K9":"K9","K9 airline rules":"K9 항공 규정","K9 crates":"K9 크레이트","All products":"모든 제품","Carriers":"이동장","Car travel":"차량 이동","Comfort":"편안함","Bowls & feeding":"식기·급수","Outdoor gear":"아웃도어","Crates":"크레이트","Health & ID":"건강·인식표","Gifts":"선물","Luggage":"가방","@Line":"노선","@You are at":"현재 위치","@Open the metro map":"노선도 열기","@Close the metro map":"노선도 닫기","@Lines":"노선","@Home":"홈","@Metro map of the site":"사이트 노선도","@Stations of this line":"이 노선의 역","Questions":"질문","Guides":"가이드","Pro":"프로","~USA & world":"미국·세계","~Vet & clinics":"수의사","~Airlines":"항공사","~Questions":"질문","~Guides":"가이드","~Rides & stays":"이동·숙박","~Community":"커뮤니티","~Pro":"프로","~Military":"군인","^Airlines":"항공사","^Top questions":"자주 묻는 질문","^Guides & routes":"가이드와 경로","^Rides & stays":"이동과 숙박","^Pro & partners":"프로·파트너","Dog over 8 kg":"8 kg 넘는 개","Real cost":"실제 비용","Calm your pet":"반려동물 진정시키기","Trip Passes":"트립 패스","Crate calculator":"크레이트 계산기","@Main Menu":"메인 메뉴","Before you fly":"비행 전에","Before flying":"비행 전","^Before you fly":"비행 전","~Before flying":"비행 전","How to fly":"비행기 타기","Shop & Gear":"쇼핑 & 용품","Country Guides Pro":"국가별 가이드 Pro","Compare Pro":"항공사 비교 Pro","Carrier Fit Pro":"크레이트 계산기 Pro","Planner Pro":"플래너 Pro","Airports Pro":"공항 가이드 Pro","Passport Pro":"반려동물 여권 Pro"}}, LOCAVAIL = {"es":{"/hub/":1,"/world-map/":1,"/":1,"/adoptions/":1,"/adoptions/guide/":1,"/adoptions/usa/":1,"/adoptions/why-adopt/":1,"/airlines/":1,"/airlines/compare/":1,"/airlines/snub-nosed-breeds.html":1,"/airport/":1,"/board-now/":1,"/calm-pet-on-flight/":1,"/cdc-dog-import-form/":1,"/clinics/usa.html":1,"/countries/":1,"/countries/australia.html":1,"/countries/canada.html":1,"/countries/france.html":1,"/countries/germany.html":1,"/countries/india.html":1,"/countries/italy.html":1,"/countries/japan.html":1,"/countries/mexico.html":1,"/countries/philippines.html":1,"/countries/south-korea.html":1,"/countries/spain.html":1,"/countries/thailand.html":1,"/countries/uk.html":1,"/countries/usa-map.html":1,"/countries/usa.html":1,"/dog-over-8kg/":1,"/field-guides/":1,"/fit/":1,"/flight-volunteer/":1,"/forum/":1,"/forum/pet-travel-stories/":1,"/grooming/":1,"/hawaii/":1,"/hotel-pets/":1,"/hotels/":1,"/how-to-fly-with-a-pet/":1,"/insurance/pet-insurance-for-travelers.html":1,"/k9/":1,"/military-pcs/":1,"/military/":1,"/news/":1,"/partner-vets/":1,"/passport/":1,"/pet-travel-checklist/":1,"/pet-travel-cost/":1,"/planner/":1,"/planning-tools/":1,"/pro/":1,"/pro/partner/":1,"/pro/desk/":1,"/products/":1,"/products/bowls/":1,"/products/car/":1,"/products/carriers/":1,"/products/comfort/":1,"/products/crates/":1,"/products/gifts/":1,"/products/health/":1,"/products/luggage/":1,"/products/outdoor/":1,"/products/under-seat-carrier-size-by-airline.html":1,"/routes/":1,"/taxi/":1,"/terminal/":1,"/titer-calculator/":1,"/trip-passes/":1,"/updates.html":1,"/vet-info/":1,"/vet-paperwork/":1,"/vet-prep/":1,"/vet-prep/checklist.html":1,"/veterans/":1,"/widgets/":1,"/crate-calculator/":1},"fr":{"/hub/":1,"/world-map/":1,"/":1,"/airlines/":1,"/airlines/compare/":1,"/airlines/snub-nosed-breeds.html":1,"/airport/":1,"/calm-pet-on-flight/":1,"/cdc-dog-import-form/":1,"/clinics/usa.html":1,"/countries/australia.html":1,"/countries/canada.html":1,"/countries/france.html":1,"/countries/germany.html":1,"/countries/italy.html":1,"/countries/japan.html":1,"/countries/mexico.html":1,"/countries/south-korea.html":1,"/countries/spain.html":1,"/countries/uk.html":1,"/countries/usa-map.html":1,"/countries/usa.html":1,"/dog-over-8kg/":1,"/field-guides/":1,"/fit/":1,"/flight-volunteer/":1,"/forum/":1,"/forum/pet-travel-stories/":1,"/grooming/":1,"/hawaii/":1,"/hotel-pets/":1,"/hotels/":1,"/how-to-fly-with-a-pet/":1,"/insurance/pet-insurance-for-travelers.html":1,"/k9/":1,"/military-pcs/":1,"/news/":1,"/partner-vets/":1,"/passport/":1,"/pet-travel-checklist/":1,"/pet-travel-cost/":1,"/planner/":1,"/pro/":1,"/pro/partner/":1,"/pro/desk/":1,"/products/":1,"/products/bowls/":1,"/products/car/":1,"/products/carriers/":1,"/products/comfort/":1,"/products/crates/":1,"/products/gifts/":1,"/products/health/":1,"/products/luggage/":1,"/products/outdoor/":1,"/products/under-seat-carrier-size-by-airline.html":1,"/routes/":1,"/taxi/":1,"/titer-calculator/":1,"/trip-passes/":1,"/updates.html":1,"/vet-info/":1,"/vet-prep/":1,"/vet-prep/checklist.html":1,"/veterans/":1,"/widgets/":1,"/crate-calculator/":1},"de":{"/hub/":1,"/world-map/":1,"/":1,"/airlines/":1,"/airlines/compare/":1,"/airlines/snub-nosed-breeds.html":1,"/airport/":1,"/calm-pet-on-flight/":1,"/cdc-dog-import-form/":1,"/clinics/usa.html":1,"/countries/australia.html":1,"/countries/canada.html":1,"/countries/france.html":1,"/countries/germany.html":1,"/countries/italy.html":1,"/countries/japan.html":1,"/countries/mexico.html":1,"/countries/south-korea.html":1,"/countries/spain.html":1,"/countries/uk.html":1,"/countries/usa-map.html":1,"/countries/usa.html":1,"/dog-over-8kg/":1,"/field-guides/":1,"/fit/":1,"/flight-volunteer/":1,"/forum/":1,"/forum/pet-travel-stories/":1,"/grooming/":1,"/hawaii/":1,"/hotel-pets/":1,"/hotels/":1,"/how-to-fly-with-a-pet/":1,"/insurance/pet-insurance-for-travelers.html":1,"/k9/":1,"/military-pcs/":1,"/news/":1,"/partner-vets/":1,"/passport/":1,"/pet-travel-checklist/":1,"/pet-travel-cost/":1,"/planner/":1,"/pro/":1,"/pro/partner/":1,"/pro/desk/":1,"/products/":1,"/products/bowls/":1,"/products/car/":1,"/products/carriers/":1,"/products/comfort/":1,"/products/crates/":1,"/products/gifts/":1,"/products/health/":1,"/products/luggage/":1,"/products/outdoor/":1,"/products/under-seat-carrier-size-by-airline.html":1,"/routes/":1,"/taxi/":1,"/titer-calculator/":1,"/trip-passes/":1,"/updates.html":1,"/vet-info/":1,"/vet-prep/":1,"/vet-prep/checklist.html":1,"/veterans/":1,"/widgets/":1,"/crate-calculator/":1},"it":{"/hub/":1,"/world-map/":1,"/":1,"/airlines/":1,"/airlines/compare/":1,"/airlines/snub-nosed-breeds.html":1,"/airport/":1,"/calm-pet-on-flight/":1,"/cdc-dog-import-form/":1,"/clinics/usa.html":1,"/countries/australia.html":1,"/countries/canada.html":1,"/countries/france.html":1,"/countries/germany.html":1,"/countries/italy.html":1,"/countries/japan.html":1,"/countries/mexico.html":1,"/countries/south-korea.html":1,"/countries/spain.html":1,"/countries/uk.html":1,"/countries/usa-map.html":1,"/countries/usa.html":1,"/dog-over-8kg/":1,"/field-guides/":1,"/fit/":1,"/flight-volunteer/":1,"/forum/":1,"/forum/pet-travel-stories/":1,"/grooming/":1,"/hawaii/":1,"/hotel-pets/":1,"/hotels/":1,"/how-to-fly-with-a-pet/":1,"/insurance/pet-insurance-for-travelers.html":1,"/k9/":1,"/military-pcs/":1,"/news/":1,"/partner-vets/":1,"/passport/":1,"/pet-travel-checklist/":1,"/pet-travel-cost/":1,"/planner/":1,"/pro/":1,"/pro/partner/":1,"/pro/desk/":1,"/products/":1,"/products/bowls/":1,"/products/car/":1,"/products/carriers/":1,"/products/comfort/":1,"/products/crates/":1,"/products/gifts/":1,"/products/health/":1,"/products/luggage/":1,"/products/outdoor/":1,"/products/under-seat-carrier-size-by-airline.html":1,"/routes/":1,"/taxi/":1,"/titer-calculator/":1,"/trip-passes/":1,"/updates.html":1,"/vet-info/":1,"/vet-prep/":1,"/vet-prep/checklist.html":1,"/veterans/":1,"/widgets/":1,"/crate-calculator/":1},"ja":{"/hub/":1,"/world-map/":1,"/":1,"/airlines/":1,"/airlines/compare/":1,"/airlines/snub-nosed-breeds.html":1,"/airport/":1,"/calm-pet-on-flight/":1,"/cdc-dog-import-form/":1,"/clinics/usa.html":1,"/countries/australia.html":1,"/countries/canada.html":1,"/countries/france.html":1,"/countries/germany.html":1,"/countries/italy.html":1,"/countries/japan.html":1,"/countries/mexico.html":1,"/countries/south-korea.html":1,"/countries/spain.html":1,"/countries/uk.html":1,"/countries/usa-map.html":1,"/countries/usa.html":1,"/dog-over-8kg/":1,"/field-guides/":1,"/fit/":1,"/flight-volunteer/":1,"/forum/":1,"/forum/pet-travel-stories/":1,"/grooming/":1,"/hawaii/":1,"/hotel-pets/":1,"/hotels/":1,"/how-to-fly-with-a-pet/":1,"/insurance/pet-insurance-for-travelers.html":1,"/k9/":1,"/military-pcs/":1,"/news/":1,"/partner-vets/":1,"/passport/":1,"/pet-travel-checklist/":1,"/pet-travel-cost/":1,"/planner/":1,"/pro/":1,"/pro/partner/":1,"/pro/desk/":1,"/products/":1,"/products/bowls/":1,"/products/car/":1,"/products/carriers/":1,"/products/comfort/":1,"/products/crates/":1,"/products/gifts/":1,"/products/health/":1,"/products/luggage/":1,"/products/outdoor/":1,"/products/under-seat-carrier-size-by-airline.html":1,"/routes/":1,"/taxi/":1,"/titer-calculator/":1,"/trip-passes/":1,"/updates.html":1,"/vet-info/":1,"/vet-prep/":1,"/vet-prep/checklist.html":1,"/veterans/":1,"/widgets/":1,"/crate-calculator/":1},"ko":{"/hub/":1,"/world-map/":1,"/airlines/snub-nosed-breeds.html":1,"/calm-pet-on-flight/":1,"/cdc-dog-import-form/":1,"/dog-over-8kg/":1,"/hawaii/":1,"/how-to-fly-with-a-pet/":1,"/news/":1,"/passport/":1,"/pet-travel-cost/":1,"/pro/":1,"/pro/partner/":1,"/products/":1,"/products/bowls/":1,"/products/car/":1,"/products/carriers/":1,"/products/comfort/":1,"/products/crates/":1,"/products/gifts/":1,"/products/health/":1,"/products/luggage/":1,"/products/outdoor/":1,"/trip-passes/":1}}; /* @@END-ADAPTIVE-DATA */
  var LANG = (location.pathname.match(/^\/(es|fr|de|it|ja|ko)(?=\/)/) || [])[1] || "";
  function T(k) { var d = LANG && I18N[LANG]; return (d && d[k]) || String(k).replace(/^@/, ""); }
  function badgeName(L) { var d = LANG && I18N[LANG]; return (d && L.en && d["^" + L.en]) || L.name; }
  /* L4: official short label in the compact header; full name stays for the yard. */
  function headerName(L) { return (L.id === "faq") ? T("Before flying") : badgeName(L); }
  function locUrl(u) {
    if (!LANG) return u;
    if (u.indexOf("https://pawpartout.com/") === 0) return "https://pawpartout.com/" + LANG + u.slice(22);
    var p = u.split("#")[0].split("?")[0];
    return LOCAVAIL[LANG] && LOCAVAIL[LANG][p] ? "/" + LANG + u : u;
  }
  function homeUrl() { return LANG && LOCAVAIL[LANG] && LOCAVAIL[LANG]["/"] ? "/" + LANG + "/" : "/"; }
  function basePath() { return LANG ? location.pathname.slice(LANG.length + 1) || "/" : location.pathname; }
  /* 2026-12-23 (Marc): "Country maps" station points dynamically to the current country's *-map.html (localized if available, else EN), fallback usa-map.html */
  var COUNTRY_MAPS = { australia: 1, canada: 1, france: 1, germany: 1, italy: 1, japan: 1, mexico: 1, netherlands: 1, philippines: 1, portugal: 1, "south-korea": 1, spain: 1, switzerland: 1, uk: 1, usa: 1, singapore: 1, "new-zealand": 1 , india: 1, thailand: 1, uae: 1, ireland: 1, greece: 1, austria: 1, belgium: 1, brazil: 1, turkey: 1, taiwan: 1, "hong-kong": 1, "costa-rica": 1, "colombia": 1, "south-africa": 1, "morocco": 1 };
  var MAP_LOCALES = {
    es: { australia: 1, canada: 1, france: 1, germany: 1, italy: 1, japan: 1, mexico: 1, philippines: 1, "south-korea": 1, spain: 1, uk: 1, usa: 1, portugal: 1, switzerland: 1, netherlands: 1, ireland: 1, greece: 1, austria: 1, belgium: 1, singapore: 1, "new-zealand": 1, india: 1, thailand: 1, uae: 1, brazil: 1, turkey: 1, taiwan: 1, "hong-kong": 1, "costa-rica": 1, colombia: 1, "south-africa": 1, morocco: 1 },
    fr: { australia: 1, canada: 1, france: 1, germany: 1, italy: 1, japan: 1, mexico: 1, "south-korea": 1, spain: 1, uk: 1, usa: 1, portugal: 1, switzerland: 1, netherlands: 1, ireland: 1, greece: 1, austria: 1, belgium: 1, singapore: 1, "new-zealand": 1, india: 1, thailand: 1, uae: 1, brazil: 1, turkey: 1, taiwan: 1, "hong-kong": 1, "costa-rica": 1, colombia: 1, "south-africa": 1, morocco: 1 },
    de: { australia: 1, canada: 1, france: 1, germany: 1, italy: 1, japan: 1, mexico: 1, "south-korea": 1, spain: 1, uk: 1, usa: 1, portugal: 1, switzerland: 1, netherlands: 1, ireland: 1, greece: 1, austria: 1, belgium: 1, singapore: 1, "new-zealand": 1, india: 1, thailand: 1, uae: 1, brazil: 1, turkey: 1, taiwan: 1, "hong-kong": 1, "costa-rica": 1, colombia: 1, "south-africa": 1, morocco: 1 },
    it: { australia: 1, canada: 1, france: 1, germany: 1, italy: 1, japan: 1, mexico: 1, "south-korea": 1, spain: 1, uk: 1, usa: 1, portugal: 1, switzerland: 1, netherlands: 1, ireland: 1, greece: 1, austria: 1, belgium: 1, singapore: 1, "new-zealand": 1, india: 1, thailand: 1, uae: 1, brazil: 1, turkey: 1, taiwan: 1, "hong-kong": 1, "costa-rica": 1, colombia: 1, "south-africa": 1, morocco: 1 },
    ja: { australia: 1, canada: 1, france: 1, germany: 1, italy: 1, japan: 1, mexico: 1, "south-korea": 1, spain: 1, uk: 1, usa: 1, portugal: 1, switzerland: 1, netherlands: 1, ireland: 1, greece: 1, austria: 1, belgium: 1, singapore: 1, "new-zealand": 1, india: 1, thailand: 1, uae: 1, brazil: 1, turkey: 1, taiwan: 1, "hong-kong": 1, "costa-rica": 1, colombia: 1, "south-africa": 1, morocco: 1 },
    ko: { austria: 1, belgium: 1, brazil: 1, colombia: 1, "costa-rica": 1, greece: 1, "hong-kong": 1, india: 1, ireland: 1, morocco: 1, netherlands: 1, "new-zealand": 1, portugal: 1, singapore: 1, "south-africa": 1, switzerland: 1, taiwan: 1, thailand: 1, turkey: 1, uae: 1 }
  };
  (function () {
    var bp = basePath();
    var m = bp.match(/^\/countries\/([a-z-]+?)(?:-map)?\.html$/);
    var slug = (m && COUNTRY_MAPS[m[1]]) ? m[1] : "usa";
    var target = "/countries/" + slug + "-map.html";
    if (LANG && MAP_LOCALES[LANG] && MAP_LOCALES[LANG][slug]) {
      if (!LOCAVAIL[LANG]) LOCAVAIL[LANG] = {};
      LOCAVAIL[LANG][target] = 1;
    }
    LINES[0].st[2][1] = target;
  })();

  /* 2026-12-11 (Marc): Transfer badge on crossings, in every site language */
  var XI18N = { Transfer: { es: "Correspondencia", fr: "Correspondance", de: "Umstieg", it: "Interscambio", ja: "乗り換え", ko: "환승" },
    "Choose your line": { es: "Elija su línea", fr: "Choisissez votre ligne", de: "Wählen Sie Ihre Linie", it: "Scelga la sua linea", ja: "路線を選択", ko: "노선 선택" } };
  function XT(k) { return (LANG && XI18N[k] && XI18N[k][LANG]) || k; }
  /* brand and product names are never machine-translated */
  var BRANDS = { "Trip Passes": 1, "Pet Desk": 1 };
  function brandNo(t) { return BRANDS[t] ? ' translate="no"' : ""; }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-ppc-l]");
    if (!a || a.classList.contains("ppc-metro__xd")) return;
    var u; try { u = new URL(a.getAttribute("href"), location.href); } catch (x) { return; }
    if (u.origin === location.origin) savePref(stripLang(u.pathname), a.getAttribute("data-ppc-l"), stripLang(location.pathname));
  }, true);

  /* v11 (Marc 03/12): most-visited stations in PCC 2.0 red; English paths (language prefix stripped) */
  var TOP = { "/airlines/": 1, "/airlines/compare/": 1, "/crate-calculator/": 1, "/passport/": 1, "/countries/": 1, "/world-map/": 1, "/trip-passes/": 1, "/military/": 1, "/pro/": 1, "/planner/": 1 }; /* 23/12/2026 (Marc): Planner = major red top station on Line 5 */
  function isTop(u) { return !!TOP[String(u).replace(/^\/(es|fr|de|it|ja|ko)(?=\/)/, "")]; }
  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function norm(p) { p = (p || "/").replace(/index\.html$/, ""); return p || "/"; }
  function stPath(u) { return norm(u.split("#")[0].split("?")[0]); }

  /* When a URL is a station on more than one line, this line wins the bar (the URL stays in the other line's list).
     2026-12-11 (Marc): only for a visitor who arrives from outside the network. Coming from a station of the other
     line (metro link or the page before), he stays on his line; the header shows the Transfer badge to switch. */
  var LOC_PREF = { "/trip-passes/": "pro" };
  var XKEY = "ppc_metro_line";
  function stripLang(p) { return norm(String(p || "/").replace(/^\/(es|fr|de|it|ja|ko)(?=\/)/, "")); }
  function lineIdx(id) { for (var i = 0; i < LINES.length; i++) if (LINES[i].id === id) return i; return -1; }
  /* every line that has a station on this page (one entry per line; the plain station first, then a #/? station) */
  function crossings(path) {
    var out = [];
    LINES.forEach(function (L, li) {
      var plain = -1, any = -1;
      L.st.forEach(function (s, si) {
        if (stPath(s[1]) !== path) return;
        if (any < 0) any = si;
        if (plain < 0 && s[1].indexOf("#") < 0 && s[1].indexOf("?") < 0) plain = si;
      });
      if (any > -1) out.push({ li: li, si: plain > -1 ? plain : any, plain: plain > -1 });
    });
    return out;
  }
  function readPref() { try { return JSON.parse(sessionStorage.getItem(XKEY) || "null"); } catch (e) { return null; } }
  /* p = station page, l = line id, f = page where the visitor chose it (the page itself for a Transfer dot) */
  function savePref(p, id, from) { try { sessionStorage.setItem(XKEY, JSON.stringify({ p: p, l: id, f: from })); } catch (e) {} }
  /* line of the page the visitor came from (same site only) */
  function refLine() {
    var r; try { r = new URL(document.referrer); } catch (e) { return null; }
    if (r.origin !== location.origin) return null;
    var rp = stripLang(r.pathname), best = null, bl = -1;
    LINES.forEach(function (L) {
      L.st.forEach(function (s) {
        if (s[1].indexOf("#") > -1 || s[1].indexOf("?") > -1) return;
        var sp = stPath(s[1]), len = sp === rp ? 1000 + sp.length : (sp.slice(-1) === "/" && sp !== "/" && rp.indexOf(sp) === 0 ? sp.length : -1);
        if (len > bl) { bl = len; best = { id: L.id, p: rp }; }
      });
    });
    return best;
  }
  /* on a page that is a plain station of 2+ lines, keep the visitor's line */
  function keepLine(best, path) {
    var xs = crossings(path).filter(function (x) { return x.plain; });
    if (xs.length < 2 || !best) return best;
    function pick(id) { for (var i = 0; i < xs.length; i++) if (LINES[xs[i].li].id === id) return { li: xs[i].li, si: xs[i].si }; return null; }
    /* 1. the metro station he clicked on the page he comes from, 2. the line of that page, 3. his own Transfer choice here */
    var pr = readPref(), rl = refLine(), hit = null;
    if (pr && pr.p === path && rl && pr.f === rl.p) hit = pick(pr.l);
    if (!hit && rl && rl.p !== path) hit = pick(rl.id);
    if (!hit && pr && pr.p === path && pr.f === path) hit = pick(pr.l);
    return hit || best;
  }

  function locate() {
    var path = norm(basePath()).replace(/^(\/countries\/(?!usa-map\.html)[a-z-]+)-map\.html$/, "$1.html"), q = location.search || "", hash = location.hash || "", best = null, bestLen = -1; /* a country map belongs to its country station */
    LINES.forEach(function (L, li) {
      L.st.forEach(function (s, si) {
        var u = s[1], sp = stPath(u), hit = false, bonus = 0;
        if (u === "/world-map/") hit = path === "/world-map/";
        else if (u.indexOf("?") > -1) { hit = sp === path && q.indexOf(u.split("?")[1].split("#")[0]) > -1; bonus = 2000; }
        else if (sp === path) hit = true;
        else if (sp.slice(-1) === "/" && sp !== "/" && path.indexOf(sp) === 0) hit = true;
        if (u.indexOf("#") > -1) {
          if (hash === "#" + u.split("#")[1] && sp === path) { hit = true; bonus = 3000; }
          else hit = false; /* hash stations never steal the page match */
        }
        var len = hit ? sp.length + (sp === path ? 1000 : 0) + bonus : -1;
        if (hit && LOC_PREF[path] === L.id) len += 4000; /* /trip-passes/ stays on L5 but L8 wins the bar */
        if (len > bestLen) { bestLen = len; best = { li: li, si: si }; }
      });
    });
    if (best) return keepLine(best, path);
    var sec = document.documentElement.getAttribute("data-section");
    for (var i = 0; i < LINES.length; i++) if (LINES[i].id === SEC[sec]) return { li: i, si: -1 };
    return { li: 0, si: -1 };
  }

  /* ---------- yard geometry (CSS px, drawn 1:1) ---------- */
  var FS = 11.5, FS_MIL = 12.5, FS_THEME = 10, LH = 1.18, GAP = 6, PAD_R = 14, GATE_W = 96;
  var ctx = null;
  function measure(t, fs, w) {
    if (!ctx) { try { ctx = document.createElement("canvas").getContext("2d"); } catch (e) {} }
    if (!ctx) return t.length * fs * 0.6;
    ctx.font = (w || 700) + " " + fs + "px Inter, system-ui, sans-serif";
    return Math.ceil(ctx.measureText(t).width) + 2;
  }
  function geo(L, compact) {
    if (L.mil) return { hw: 5, r: compact ? 7.5 : 8.5, fs: compact ? 12 : FS_MIL };
    if (L.core) return { hw: 4, r: 6.5, fs: FS };
    return { hw: 2.5, r: 5, fs: FS };
  }
  var BUL_R = 10;
  function layoutYard(width) {
    var civ = LINES.filter(function (L) { return !L.mil; }), mil = LINES.filter(function (L) { return L.mil; });
    var rows = [], y = 0, i;
    civ.concat(mil).forEach(function (L, k) {
      var g = geo(L, width < 1000), h = g.fs * LH, ht = FS_THEME * LH;
      var above = Math.max(g.r + 5 + h, BUL_R + 3 + ht), below = g.r + 5 + h;
      if (k === 0) y = 6 + above;
      else {
        var prev = rows[k - 1];
        y = prev.y + prev.below + GAP + above + (L.mil ? 26 : 0);
      }
      rows.push({ L: L, li: LINES.indexOf(L), y: y, g: g, h: h, ht: ht, above: above, below: below });
    });
    /* 23/12/2026 (Marc): Line 1 USA & world ends with a 180-degree U-turn on desktop: UAE + upcoming countries return left on a 2nd row. */
    var L1 = rows[0];
    var H = Math.ceil(rows[rows.length - 1].y + rows[rows.length - 1].below + 8);
    var civRows = rows.filter(function (r) { return !r.L.mil; }), milRow = rows[rows.length - 1];
    var cy = (civRows[0].y + civRows[civRows.length - 1].y) / 2, PS = 17;
    var compact = width < 1000, GW = compact ? 74 : GATE_W, PR = compact ? 8 : PAD_R;
    var S = GW + 10, D = compact ? 70 : 116, XL = S + D; /* fan: ports at x=S, every line level by XL */
    civRows.forEach(function (r, k) { r.port = cy + (k - (civRows.length - 1) / 2) * PS; });
    milRow.port = milRow.y;
    var x0 = XL + (compact ? 20 : 26); /* line bullet */
    var need = 0;
    rows.forEach(function (r) {
      var L = r.L, n = L.st.length, xs = [x0], box = [], ws = [];
      if (L.id === "world") { var rs = n; while (rs > 0 && stripLang(L.st[rs - 1][1]) !== "/countries/australia.html") rs--; if (rs > 0 && rs < n) { r.retStart = rs; n = rs; } }
      var wt = measure(L.name.toUpperCase(), FS_THEME, 800);
      box[0] = [x0 - BUL_R, x0 - BUL_R + wt];
      for (i = 0; i < L.st.length; i++) ws[i] = measure(L.st[i][0], r.g.fs, 700);
      /* index j = i+1 (0 is the bullet / theme label, above). Even j above, odd j below. */
      var X = [x0];
      for (var j = 1; j <= n; j++) {
        var w = ws[j - 1], lo = X[j - 1] + 2 * r.g.r + 12;
        if (j === 1) lo = Math.max(lo, x0 + BUL_R + 4 + w / 2);
        if (j >= 2) lo = Math.max(lo, box[j - 2][1] + GAP + 4 + w / 2);
        X[j] = lo; box[j] = [lo - w / 2, lo + w / 2];
      }
      r.minX = X; r.ws = ws; r.wt = wt;
      need = Math.max(need, box[n][1] + PR);
    });
    if (L1 && L1.retStart) { /* retStart known only after the station pass above */
      L1.retGap = Math.ceil(2 * (L1.g.r + 5 + L1.h) + 16);
      for (var kr = 1; kr < rows.length; kr++) rows[kr].y += L1.retGap;
      H = Math.ceil(rows[rows.length - 1].y + rows[rows.length - 1].below + 8);
      cy = (civRows[0].y + civRows[civRows.length - 1].y) / 2;
      civRows.forEach(function (r, k) { r.port = cy + (k - (civRows.length - 1) / 2) * PS; });
      milRow.port = milRow.y;
    }
    var W = Math.max(Math.round(width), Math.ceil(need));
    var xEnd = W - 6 - (L1 && L1.retStart ? 30 : 0);
    rows.forEach(function (r) {
      var n = r.retStart ? r.retStart : r.L.st.length, X = r.minX, last = X[n], span = last - x0;
      var room = (xEnd - 8 - r.ws[n - 1] / 2) - x0;
      var f = span > 0 ? Math.max(1, Math.min(room / span, 170 * n / span)) : 1;
      r.x = X.map(function (v, j) { return j === 0 ? v : x0 + (v - x0) * f; });
      /* prefer an even rhythm: evenly spaced targets, pushed right only where a label needs room */
      if (f > 1 && n > 1) {
        var endX = x0 + span * f, step = (endX - X[1]) / (n - 1), E = [x0], ok = true, bx = [[x0 - BUL_R, x0 - BUL_R + r.wt]];
        for (var j2 = 1; j2 <= n; j2++) {
          var w2 = r.ws[j2 - 1], t = X[1] + (j2 - 1) * step, lo2 = E[j2 - 1] + 2 * r.g.r + 12;
          if (j2 === 1) lo2 = Math.max(lo2, x0 + BUL_R + 4 + w2 / 2);
          if (j2 >= 2) lo2 = Math.max(lo2, bx[j2 - 2][1] + GAP + 4 + w2 / 2);
          E[j2] = Math.max(t, lo2); bx[j2] = [E[j2] - w2 / 2, E[j2] + w2 / 2];
        }
        if (E[n] + r.ws[n - 1] / 2 <= xEnd - 8) r.x = E;
      }
      r.boxes = r.x.map(function (v, j) {
        var g = r.g, up = j % 2 === 0, w = j === 0 ? r.wt : r.ws[j - 1], hh = j === 0 ? r.ht : r.h;
        var L0 = j === 0 ? v - BUL_R : v - w / 2;
        var off = j === 0 ? BUL_R + 3 : g.r + 5;
        var top = up ? r.y - off - hh : r.y + off;
        return { l: L0, r: L0 + w, t: top, b: top + hh, up: up };
      });
    });
    if (L1 && L1.retStart) {
      var n1 = L1.L.st.length, Rb = 30, y2 = L1.y + L1.retGap;
      L1.y2 = y2;
      L1.bendX = Math.min(xEnd, L1.x[L1.retStart] + L1.ws[L1.retStart - 1] / 2 + 14);
      /* 25/12/2026: every return station (UAE ... Singapore, New Zealand, Brazil, Turkey) sits ON the
         continuous return rail, evenly spaced; the left end stays right of the yellow diagonal
         (S, port) -> (XL, y) that climbs from CIVIL GATE, and inside the SVG. */
      var rx = [], nRet = n1 - L1.retStart, g1 = L1.g;
      var xRight = L1.bendX - Rb - 4 - 14 - L1.ws[L1.retStart] / 2; /* first return station (UAE) */
      var dTop = y2 - (g1.r + 5) - L1.h, dBot = y2 + (g1.r + 5) + L1.h; /* label bands above / below */
      function diagAt(yy) { var den = L1.port - L1.y; return den > 0 ? S + (L1.port - yy) / den * (XL - S) : XL; }
      var diagMax = Math.max(diagAt(dTop), diagAt(y2), diagAt(dBot));
      if (diagAt(dTop) > XL || dTop < L1.y) diagMax = Math.max(diagMax, XL);
      var xLeftMin = Math.max(8, diagMax + 12); /* leftmost allowed dot / label edge */
      var prevEdge = Infinity, need = 0;
      for (var q0 = L1.retStart + 1; q0 <= n1; q0++) {
        var w0 = L1.ws[q0 - 1], e0 = w0 / 2;
        if (q0 > L1.retStart + 1) need += Math.max(2 * g1.r + 12, prevEdge + GAP + 4 + e0);
        prevEdge = e0;
      }
      var xLeftNat = xRight - need; /* natural left end with minimum label gaps */
      var xLeft = Math.max(xLeftMin + L1.ws[n1 - 1] / 2, Math.min(xLeftNat, xRight));
      for (var q = L1.retStart + 1; q <= n1; q++) {
        var kq = q - L1.retStart - 1;
        rx[q] = nRet > 1 ? xRight - (xRight - xLeft) * kq / (nRet - 1) : xRight;
      }
      /* keep same-side labels (every 2nd station) from overlapping: nudge locally if needed */
      for (var pass = 0; pass < 4; pass++) {
        for (var q2 = L1.retStart + 3; q2 <= n1; q2++) {
          var lim = rx[q2 - 2] - L1.ws[q2 - 3] / 2 - GAP - 4 - L1.ws[q2 - 1] / 2;
          if (rx[q2] > lim) rx[q2] = lim;
        }
        for (var q3 = L1.retStart + 2; q3 <= n1; q3++) {
          if (rx[q3] > rx[q3 - 1] - 2 * g1.r - 6) rx[q3] = rx[q3 - 1] - 2 * g1.r - 6;
        }
      }
      var lastX = rx[n1], lastHalf = Math.max(L1.ws[n1 - 1] / 2, g1.r);
      L1.rx = rx; L1.retEnd = Math.max(xLeftMin, lastX - lastHalf - 12);
      if (L1.retEnd > lastX - g1.r - 2) L1.retEnd = lastX - g1.r - 2;
    }
    return { W: W, H: H, GW: GW, rows: rows, S: S, XL: XL, x0: x0, xEnd: xEnd, cy: cy, civRows: civRows, milRow: milRow };
  }
  function decoLinks(Y) {
    /* pale dotted ties between neighbouring tracks, placed only in label-free, station-free gaps */
    var out = [], rows = Y.civRows, k, pick = [[0.3, 0.72], [0.5, 0.86], [0.2, 0.62], [0.42, 0.8]];
    for (k = 0; k + 1 < rows.length; k++) {
      var a = rows[k], b = rows[k + 1], busy = [];
      a.boxes.forEach(function (q) { if (!q.up) busy.push([q.l - 8, q.r + 8]); });
      b.boxes.forEach(function (q) { if (q.up) busy.push([q.l - 8, q.r + 8]); });
      a.x.forEach(function (x, j) { busy.push([x - (j === 0 ? BUL_R : a.g.r) - 8, x + (j === 0 ? BUL_R : a.g.r) + 8]); });
      b.x.forEach(function (x, j) { busy.push([x - (j === 0 ? BUL_R : b.g.r) - 8, x + (j === 0 ? BUL_R : b.g.r) + 8]); });
      var lo = Y.x0 + 40, hi = Y.xEnd - 30, free = [], x = lo, s = null;
      for (; x <= hi; x += 2) {
        var hit = busy.some(function (q) { return x >= q[0] && x <= q[1]; });
        if (!hit && s === null) s = x;
        if ((hit || x + 2 > hi) && s !== null) { if (x - s >= 10) free.push([s, x - 2]); s = null; }
      }
      pick[k % pick.length].forEach(function (p) {
        var target = lo + (hi - lo) * p, bestI = -1, bestD = 1e9;
        free.forEach(function (f, fi) { var c = (f[0] + f[1]) / 2, d = Math.abs(c - target); if (d < bestD) { bestD = d; bestI = fi; } });
        if (bestI < 0) return;
        var f = free.splice(bestI, 1)[0], cx = Math.round((f[0] + f[1]) / 2);
        out.push([cx, a.y + a.g.hw + 2, cx, b.y - b.g.hw - 2]);
      });
    }
    return out;
  }
  function yardSvg(opts) {
    opts = opts || {};
    var Y = layoutYard(opts.width || 1160), sel = opts.sel, here = opts.here || "", h = "";
    h += '<svg class="ppc-yard__svg" width="' + Y.W + '" height="' + Y.H + '" viewBox="0 0 ' + Y.W + " " + Y.H + '" role="group" aria-label="Metro map, marshalling yard: Civil gate with 8 lines, Military gate with 1 line">';
    /* gates — PCC 2.0 45-degree beveled octagonal double-bordered hubs (white + #e8c468 gold; #165b49 Civil / #962f24 Military) */
    function octPts(x, y, w, h2, c) {
      return [
        (x + c) + "," + y, (x + w - c) + "," + y,
        (x + w) + "," + (y + c), (x + w) + "," + (y + h2 - c),
        (x + w - c) + "," + (y + h2), (x + c) + "," + (y + h2),
        x + "," + (y + h2 - c), x + "," + (y + c)
      ].join(" ");
    }
    var c0 = Y.civRows[0].y - 26, c1 = Y.civRows[Y.civRows.length - 1].y + 26, m = Y.milRow;
    var gx = 3, gw = Y.GW - 6, cyTop = Y.cy - 66, ch = 132, myTop = m.y - 32, mh = 64;
    var milGateHref = LANG === "es" ? "/es/military/" : "/military/";
    h += '<g class="ppc-yard__gates">' +
      '<a class="ppc-yard__gate-link" href="' + esc(locUrl("/hub/")) + '" aria-label="Civil Gate — Terminal Hub">' +
        '<polygon class="ppc-yard__gate pcc2-gate-outer" points="' + octPts(gx, cyTop, gw, ch, 13) + '"/>' +
        '<polygon class="ppc-yard__gate-in" points="' + octPts(gx + 4.5, cyTop + 4.5, gw - 9, ch - 9, 10.5) + '"/>' +
        '<text class="ppc-yard__gtxt" x="' + (Y.GW / 2) + '" y="' + (Y.cy - 28) + '">CIVIL</text>' +
        '<text class="ppc-yard__gtxt" x="' + (Y.GW / 2) + '" y="' + (Y.cy - 12) + '">GATE</text>' +
        '<text class="ppc-yard__gsub" x="' + (Y.GW / 2) + '" y="' + (Y.cy + 11) + '">8 lines</text>' +
      '</a>' +
      '<a class="ppc-yard__gate-link" href="' + esc(milGateHref) + '" aria-label="Military Gate">' +
        '<polygon class="ppc-yard__gate is-mil pcc2-gate-outer" points="' + octPts(gx, myTop, gw, mh, 11) + '"/>' +
        '<polygon class="ppc-yard__gate-in is-mil" points="' + octPts(gx + 4.5, myTop + 4.5, gw - 9, mh - 9, 8.5) + '"/>' +
        '<text class="ppc-yard__gtxt is-mil" x="' + (Y.GW / 2) + '" y="' + (m.y - 5) + '">MILITARY</text>' +
        '<text class="ppc-yard__gtxt is-mil" x="' + (Y.GW / 2) + '" y="' + (m.y + 11) + '">GATE</text>' +
      '</a>' +
      "</g>";
    /* decorative dotted ties (no link, no hover, not read) */
    h += '<g class="ppc-yard__deco" aria-hidden="true" pointer-events="none">';
    decoLinks(Y).forEach(function (d) {
      h += '<path d="M' + d[0] + " " + d[1] + "L" + d[2] + " " + d[3] + '"/><circle cx="' + d[0] + '" cy="' + d[1] + '" r="1.8"/><circle cx="' + d[2] + '" cy="' + d[3] + '" r="1.8"/>';
    });
    /* throat ties: a pale dotted rung across the fan, like yard switches */
    h += '<path d="M' + (Y.S + 18) + " " + (Y.civRows[0].port - 2) + "L" + (Y.S + 18) + " " + (Y.civRows[Y.civRows.length - 1].port + 2) + '"/>';
    h += "</g>";
    /* tracks */
    Y.rows.forEach(function (r) {
      var L = r.L, on = sel === r.li, d;
      if (L.mil) d = "M" + (Y.GW - 4) + " " + r.y + "L" + Y.xEnd + " " + r.y;
      else if (r.retStart) {
        var bx = r.bendX, rr = (r.y2 - r.y) / 2;
        d = "M" + (Y.GW - 4) + " " + r.port + "L" + Y.S + " " + r.port + "L" + Y.XL + " " + r.y + "L" + bx.toFixed(1) + " " + r.y +
          "A" + rr + " " + rr + " 0 0 1 " + bx.toFixed(1) + " " + r.y2 + "L" + r.retEnd.toFixed(1) + " " + r.y2;
      }
      else d = "M" + (Y.GW - 4) + " " + r.port + "L" + Y.S + " " + r.port + "L" + Y.XL + " " + r.y + "L" + Y.xEnd + " " + r.y;
      h += '<g class="ppc-yard__line' + (L.core ? " is-core" : "") + (L.mil ? " is-mil" : "") + (on ? " is-sel" : "") + '" data-line="' + r.li + '" style="--c:' + L.c + '">';
      if (L.mil) h += '<path class="ppc-yard__case" d="' + d + '"/>';
      h += '<path class="ppc-yard__trk" d="' + d + '" style="stroke:' + L.c + ";stroke-width:" + (2 * r.g.hw) + '"/>';
      /* buffer stop */
      if (r.retStart) h += '<path class="ppc-yard__buf" d="M' + r.retEnd.toFixed(1) + " " + (r.y2 - r.g.hw - 4) + "L" + r.retEnd.toFixed(1) + " " + (r.y2 + r.g.hw + 4) + '"/>';
      else h += '<path class="ppc-yard__buf" d="M' + Y.xEnd + " " + (r.y - r.g.hw - 4) + "L" + Y.xEnd + " " + (r.y + r.g.hw + 4) + '"/>';
      /* line bullet + theme name */
      var b0 = r.boxes[0];
      h += '<circle class="ppc-yard__bul" cx="' + r.x[0] + '" cy="' + r.y + '" r="' + BUL_R + '" style="fill:' + (L.mil ? "#0a2e5c" : L.c) + '"/>' +
        '<text class="ppc-yard__bn' + (L.mil ? " is-mil" : "") + '" x="' + r.x[0] + '" y="' + (r.y + 3.6) + '" aria-hidden="true">' + L.n + "</text>" +
        '<text class="ppc-yard__theme" x="' + b0.l + '" y="' + (b0.b - r.ht * 0.24).toFixed(1) + '" style="fill:' + (L.mil ? "#0a2e5c" : L.id === "world" ? "#8f6214" : L.c) + '">' + esc(L.name.toUpperCase()) + "</text>";
      L.st.forEach(function (s, i) {
        var j = i + 1, x, base, yy = r.y;
        if (r.retStart && j > r.retStart) {
          x = Math.round(r.rx[j] * 10) / 10; yy = r.y2;
          var up2 = (j - r.retStart) % 2 === 1;
          base = (up2 ? r.y2 - (r.g.r + 5) - r.h * 0.24 : r.y2 + (r.g.r + 5) + r.h * 0.8).toFixed(1);
        } else {
          x = Math.round(r.x[j] * 10) / 10;
          base = (r.boxes[j].b - r.h * 0.24).toFixed(1);
        }
        var isHere = here && s[1] === here;
        var top = isTop(s[1]);
        var isProGhost = L.id === "pro" && / Pro$/.test(s[0]);
        h += '<a class="ppc-yard__st' + (isHere ? " is-here" : "") + (top ? " is-top" : "") + (isProGhost ? " is-pro-ghost" : "") + '" href="' + s[1] + '" data-ppc-l="' + L.id + '"' + (isProGhost ? ' data-pro-locked="1"' : "") + (isHere ? ' aria-current="page"' : "") + ">" +
          '<circle class="ppc-yard__dot" cx="' + x + '" cy="' + yy + '" r="' + r.g.r + '" style="stroke:' + (top ? "#dc2f3c" : L.mil ? "#e2c275" : L.c) + '"/>' +
          (isHere ? '<circle class="ppc-yard__here" cx="' + x + '" cy="' + yy + '" r="' + (r.g.r + 3.5) + '"/>' : "") +
          '<text class="ppc-yard__lbl' + (L.mil ? " is-mil" : "") + '" x="' + x + '" y="' + base + '" text-anchor="middle" style="font-size:' + r.g.fs + 'px">' + esc(s[0]) + "</text></a>";
      });
      h += "</g>";
    });
    return h + "</svg>";
  }
  function yardList(opts) {
    opts = opts || {};
    var here = opts.here || "", h = '<div class="ppc-yl">';
    LINES.forEach(function (L, li) {
      if (li === 0) h += '<p class="ppc-yl__gate">Civil gate <span>8 lines</span></p>';
      if (L.mil) h += '<p class="ppc-yl__gate is-mil">Military gate <span>1 line</span></p>';
      var open = opts.open === li;
      h += '<details class="ppc-yl__line' + (L.core ? " is-core" : "") + (L.mil ? " is-mil" : "") + '" data-line="' + li + '" style="--c:' + L.c + '"' + (open ? " open" : "") + ">" +
        '<summary><span class="ppc-metro__bul' + (L.mil ? " is-mil" : "") + '" style="--c:' + L.c + '" aria-hidden="true">' + L.n + "</span>" +
        '<span class="ppc-yl__name">Line ' + L.n + " · " + esc(L.name) + "</span>" +
        '<span class="ppc-yl__count">' + L.st.length + " stops</span>" +
        '<span class="ppc-yl__bar" aria-hidden="true"></span></summary><ol class="ppc-yl__st">';
      L.st.forEach(function (s) {
        var isHere = here && s[1] === here;
        var isProGhost = L.id === "pro" && / Pro$/.test(s[0]);
        h += '<li class="' + (isHere ? "is-here" : "") + (isTop(s[1]) ? " is-top" : "") + (isProGhost ? " is-pro-ghost" : "") + '"><a href="' + s[1] + '" data-ppc-l="' + L.id + '"' + (isProGhost ? ' data-pro-locked="1"' : "") + (isHere ? ' aria-current="page"' : "") + ">" + esc(s[0]) + "</a></li>";
      });
      h += "</ol></details>";
    });
    return h + "</div>";
  }
  function bullet(L, tag, extra) {
    return "<" + tag + ' class="ppc-metro__bul' + (L.mil ? " is-mil" : "") + '" style="--c:' + L.c + '"' + (extra || "") + ">" + L.n + "</" + tag + ">";
  }
  function stationKeys() {
    var k = {};
    LINES.forEach(function (L) { L.st.forEach(function (s) { var u = s[1].split("?"); k[norm(u[0].split("#")[0]) + (s[1].indexOf("#") > -1 ? "#" + s[1].split("#")[1] : "") + (u[1] ? "?" + u[1].split("#")[0] : "")] = 1; }); });
    return k;
  }
  /* one map, one set of links: footer columns that only repeat metro stations are folded away */
  function dedupeFooter() {
    var keys = stationKeys();
    document.querySelectorAll("footer .cols > div:not(.fbrand)").forEach(function (col) {
      var links = col.querySelectorAll("a[href]"), left = 0;
      links.forEach(function (a) {
        var u; try { u = new URL(a.getAttribute("href"), location.href); } catch (e) { left++; return; }
        if (u.origin !== location.origin) { left++; return; }
        var key = norm(u.pathname) + (u.hash || "") + (u.search || "");
        if (keys[key] && a.parentNode && /^H[1-6]$/.test(a.parentNode.tagName)) { var sp = document.createElement("span"); sp.textContent = a.textContent; sp.setAttribute("data-ppc-dup", "1"); a.parentNode.replaceChild(sp, a); return; }
        if (keys[key]) { var li = a.closest("li") || a; li.setAttribute("data-ppc-dup", "1"); li.hidden = true; li.style.display = "none"; }
        else left++;
      });
      if (!left) { col.hidden = true; col.style.display = "none"; col.setAttribute("data-ppc-dup", "1"); }
    });
  }

  /* v9c (Marc 01/12): zoomable / pannable yard viewer — fit-to-frame + centred on load,
     wheel zoom around the cursor, click-drag pan, two-finger pinch + one-finger pan on touch,
     taps on stations still work when the finger did not move. Pure CSS transform: the layout
     (labels, rows) is computed once, so zooming can never create overlaps. */
  var VIEWERS = [];
  function frameHtml() {
    return '<div class="ppc-yard__frame"><div class="ppc-yard__tools">' + '<svg class="ppc-yard__compass" viewBox="0 0 64 64" width="40" height="40" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="21" fill="none" stroke="#c9a24a" stroke-width="1.2"/><circle cx="32" cy="32" r="17" fill="none" stroke="#c9a24a" stroke-width=".6"/><path d="M32 2 36 28 32 32 28 28Z M32 62 36 36 32 32 28 36Z M2 32 28 28 32 32 28 36Z M62 32 36 28 32 32 36 36Z" fill="#c9a24a"/><path d="M32 2 32 32 28 28Z M62 32 32 32 36 28Z M32 62 32 32 36 36Z M2 32 32 32 28 36Z" fill="#8f6214"/><path d="M53 11 35 29 33 27Z M53 53 35 35 37 33Z M11 53 29 35 31 37Z M11 11 29 29 27 31Z" fill="#d9b765"/><circle cx="32" cy="32" r="2.4" fill="#8f6214"/></svg>' + '<p class="ppc-yard__hint">' +
      '<span class="ppc-yard__hd">' + esc(T("@Scroll to zoom · drag to move")) + '</span><span class="ppc-yard__hm">' + esc(T("@Pinch to zoom · drag to move")) + '</span></p>' +
      '<div class="ppc-yard__zoom" role="group" aria-label="' + esc(T("@Map zoom")) + '">' +
      '<button type="button" class="ppc-yard__zb" data-z="out" aria-label="' + esc(T("@Zoom out")) + '">\u2212</button>' +
      '<button type="button" class="ppc-yard__zb" data-z="reset" aria-label="' + esc(T("@Fit the whole map")) + '">1:1</button>' +
      '<button type="button" class="ppc-yard__zb" data-z="in" aria-label="' + esc(T("@Zoom in")) + '">+</button></div></div>' +
      '<div class="ppc-yard__vp"><div class="ppc-yard__stage"></div></div></div>';
  }
  function listHtml(here, open) {
    return '<details class="ppc-yard__lw"><summary>' + esc(T("@All lines as a list")) + '</summary>' + yardList({ here: here, open: open }) + "</details>";
  }
  function mountViewer(frame, opts) {
    var vp = frame.querySelector(".ppc-yard__vp"), stage = frame.querySelector(".ppc-yard__stage");
    var st = { s: 1, tx: 0, ty: 0, fit: 1, W: 0, H: 0, vw: 0, vh: 0, max: 3 };
    var bOut = frame.querySelector('[data-z="out"]'), bIn = frame.querySelector('[data-z="in"]'), bFit = frame.querySelector('[data-z="reset"]');
    function clamp() {
      st.s = Math.max(st.fit, Math.min(st.max, st.s));
      var cw = st.W * st.s, ch = st.H * st.s;
      st.tx = cw <= st.vw ? (st.vw - cw) / 2 : Math.min(0, Math.max(st.vw - cw, st.tx));
      st.ty = ch <= st.vh ? (st.vh - ch) / 2 : Math.min(0, Math.max(st.vh - ch, st.ty));
    }
    function apply() {
      clamp();
      stage.style.transform = "translate(" + st.tx.toFixed(2) + "px," + st.ty.toFixed(2) + "px) scale(" + st.s.toFixed(4) + ")";
      var zoomed = st.s > st.fit * 1.001;
      vp.classList.toggle("is-zoomed", zoomed);
      frame.setAttribute("data-zoom", (st.s / st.fit).toFixed(2));
      if (bOut) bOut.disabled = !zoomed;
      if (bFit) bFit.disabled = !zoomed;
      if (bIn) bIn.disabled = st.s >= st.max - 1e-3;
    }
    function zoomAt(f, cx, cy) {
      var ns = Math.max(st.fit, Math.min(st.max, st.s * f)), k = ns / st.s;
      st.tx = cx - (cx - st.tx) * k; st.ty = cy - (cy - st.ty) * k; st.s = ns; apply();
    }
    function draw() {
      var vw = vp.clientWidth || 1160, mob = window.innerWidth <= 820;
      stage.innerHTML = yardSvg({ width: mob ? Math.max(vw, 790) : vw, sel: opts.sel ? opts.sel() : -1, here: opts.here });
      var svg = stage.querySelector("svg");
      st.W = +svg.getAttribute("width"); st.H = +svg.getAttribute("height");
      st.vw = vw; st.fit = Math.min(1, vw / st.W);
      st.vh = Math.ceil(st.H * st.fit);
      vp.style.height = st.vh + "px";
      stage.style.width = st.W + "px"; stage.style.height = st.H + "px";
      st.max = Math.max(3, st.fit * 2); st.s = st.fit; st.tx = 0; st.ty = 0; apply();
    }
    frame.querySelectorAll(".ppc-yard__zb").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-z");
        if (k === "reset") { st.s = st.fit; apply(); return; }
        zoomAt(k === "in" ? 1.4 : 1 / 1.4, st.vw / 2, st.vh / 2);
      });
    });
    function local(e) { var r = vp.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    vp.addEventListener("wheel", function (e) {
      e.preventDefault();
      var d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
      var c = local(e); zoomAt(Math.exp(-Math.max(-300, Math.min(300, d)) * (e.ctrlKey ? 0.01 : 0.0018)), c[0], c[1]);
    }, { passive: false });
    /* pointers: 1 = pan, 2 = pinch (+ pan of the midpoint) */
    var P = {}, moved = false, start = null, pinch = null;
    function pts() { return Object.keys(P).map(function (k) { return P[k]; }); }
    vp.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      P[e.pointerId] = local(e);
      var a = pts();
      if (a.length === 1) { moved = false; start = { x: a[0][0], y: a[0][1], tx: st.tx, ty: st.ty }; pinch = null; }
      else if (a.length === 2) {
        moved = true;
        pinch = { d: Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) || 1, mx: (a[0][0] + a[1][0]) / 2, my: (a[0][1] + a[1][1]) / 2, s: st.s, tx: st.tx, ty: st.ty };
        try { vp.setPointerCapture(e.pointerId); } catch (x) {}
      }
    });
    vp.addEventListener("pointermove", function (e) {
      if (!(e.pointerId in P)) return;
      P[e.pointerId] = local(e);
      var a = pts();
      if (a.length >= 2 && pinch) {
        var d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) || 1, mx = (a[0][0] + a[1][0]) / 2, my = (a[0][1] + a[1][1]) / 2;
        var ns = Math.max(st.fit, Math.min(st.max, pinch.s * d / pinch.d)), k = ns / pinch.s;
        st.s = ns; st.tx = mx - (pinch.mx - pinch.tx) * k; st.ty = my - (pinch.my - pinch.ty) * k; apply();
        e.preventDefault(); return;
      }
      if (a.length === 1 && start) {
        /* 25/12/2026 mobile: at default zoom one finger scrolls the page; pan the map with one finger only once zoomed (mouse drag unchanged). */
        if (e.pointerType !== "mouse" && !(st.s > st.fit * 1.001)) return;
        var dx = a[0][0] - start.x, dy = a[0][1] - start.y;
        if (!moved && Math.hypot(dx, dy) < 6) return;
        if (!moved) { moved = true; vp.classList.add("is-grab"); try { vp.setPointerCapture(e.pointerId); } catch (x) {} }
        st.tx = start.tx + dx; st.ty = start.ty + dy; apply(); e.preventDefault();
      }
    });
    function up(e) {
      if (!(e.pointerId in P)) return;
      delete P[e.pointerId];
      var a = pts();
      if (a.length === 1) { start = { x: a[0][0], y: a[0][1], tx: st.tx, ty: st.ty }; pinch = null; }
      if (!a.length) { start = null; pinch = null; vp.classList.remove("is-grab"); }
    }
    vp.addEventListener("pointerup", up); vp.addEventListener("pointercancel", up);
    /* a drag or a pinch is never a tap on a station */
    vp.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    vp.addEventListener("dragstart", function (e) { e.preventDefault(); });
    var api = { frame: frame, draw: draw, zoomAt: zoomAt, get: function () { return { s: st.s, fit: st.fit, tx: st.tx, ty: st.ty, W: st.W, H: st.H, vw: st.vw, vh: st.vh, max: st.max }; },
      set: function (s, tx, ty) { st.s = s; if (tx != null) st.tx = tx; if (ty != null) st.ty = ty; apply(); } };
    VIEWERS.push(api);
    return api;
  }
  function renderYard(box, sel, here) {
    if (!box._viewer) box._viewer = mountViewer(box.querySelector(".ppc-yard__frame"), { here: here, sel: function () { return box._sel; } });
    box._sel = sel;
    box._viewer.draw();
  }
  var fontsReady = false;
  /* ---------- v12: country-map metro line (11 maps + Country guides) ---------- */
  /* 24/12/2026 (Marc, ask-gqecwx): ALL 21 country maps share this line, incl. IE GR AT BE SG NZ */
  var MAP_SLUGS = ["usa","canada","mexico","uk","france","germany","italy","spain","portugal","switzerland","netherlands","ireland","greece","austria","belgium","japan","south-korea","australia","philippines","singapore","new-zealand","india","thailand","uae","brazil","turkey","taiwan","hong-kong","costa-rica","colombia","south-africa","morocco"];
  var MAP_CODES = ["US","CA","MX","UK","FR","DE","IT","ES","PT","CH","NL","IE","GR","AT","BE","JP","KR","AU","PH","SG","NZ","IN","TH","AE","BR","TR","TW","HK","CR","CO","ZA","MA"]; /* always UK, never GB */
  var MAP_EN = ["USA", "Canada", "Mexico", "UK", "France", "Germany", "Italy", "Spain", "Portugal", "Switzerland", "Netherlands", "Ireland", "Greece", "Austria", "Belgium", "Japan", "South Korea", "Australia", "Philippines", "Singapore", "New Zealand", "India", "Thailand", "UAE", "Brazil", "Turkey", "Taiwan", "Hong Kong", "Costa Rica", "Colombia", "South Africa", "Morocco"];
  var MAP_NAMES = { /* compact labels (desktop); full localized names go in title / aria-label */
    "": ["USA", "Canada", "Mexico", "UK", "France", "Germany", "Italy", "Spain", "Portugal", "Switzerland", "Netherlands", "Japan", "S. Korea", "Australia", "Philippines"],
    es: ["EE. UU.", "Canadá", "México", "R. Unido", "Francia", "Alemania", "Italia", "España", "Portugal", "Suiza", "Países Bajos", "Japón", "Corea", "Australia", "Filipinas"],
    fr: ["États-Unis", "Canada", "Mexique", "R.-Uni", "France", "Allemagne", "Italie", "Espagne", "Portugal", "Suisse", "Pays-Bas", "Japon", "Corée", "Australie", "Philippines"],
    de: ["USA", "Kanada", "Mexiko", "UK", "Frankreich", "Deutschland", "Italien", "Spanien", "Portugal", "Schweiz", "Niederlande", "Japan", "Südkorea", "Australien", "Philippinen"],
    it: ["USA", "Canada", "Messico", "UK", "Francia", "Germania", "Italia", "Spagna", "Portogallo", "Svizzera", "Paesi Bassi", "Giappone", "Corea", "Australia", "Filippine"],
    ja: ["米国", "カナダ", "メキシコ", "英国", "フランス", "ドイツ", "イタリア", "スペイン", "ポルトガル", "スイス", "オランダ", "日本", "韓国", "豪州", "フィリピン"],
    ko: ["미국", "캐나다", "멕시코", "영국", "프랑스", "독일", "이탈리아", "스페인", "포르투갈", "스위스", "네덜란드", "일본", "한국", "호주", "필리핀"]
  };
  /* full localized country names for title / aria-label (hover) */
  var MAP_FULL = {
    es: { Ireland: "Irlanda", Greece: "Grecia", Austria: "Austria", Belgium: "Bélgica", India: "India", Thailand: "Tailandia", UAE: "Emiratos Árabes Unidos", Turkey: "Turquía" , "Hong Kong": "Hong Kong", "Costa Rica": "Costa Rica", "Colombia": "Colombia", "South Africa": "Sudáfrica", "Morocco": "Marruecos"},
    fr: { Ireland: "Irlande", Greece: "Grèce", Austria: "Autriche", Belgium: "Belgique", India: "Inde", Thailand: "Thaïlande", UAE: "Émirats arabes unis", Turkey: "Turquie" , "Hong Kong": "Hong Kong", "Costa Rica": "Costa Rica", "Colombia": "Colombie", "South Africa": "Afrique du Sud", "Morocco": "Maroc"},
    de: { Ireland: "Irland", Greece: "Griechenland", Austria: "Österreich", Belgium: "Belgien", India: "Indien", Thailand: "Thailand", UAE: "Vereinigte Arabische Emirate", Turkey: "Türkei" , "Hong Kong": "Hongkong", "Costa Rica": "Costa Rica", "Colombia": "Kolumbien", "South Africa": "Südafrika", "Morocco": "Marokko"},
    it: { Ireland: "Irlanda", Greece: "Grecia", Austria: "Austria", Belgium: "Belgio", India: "India", Thailand: "Thailandia", UAE: "Emirati Arabi Uniti", Turkey: "Turchia" , "Hong Kong": "Hong Kong", "Costa Rica": "Costa Rica", "Colombia": "Colombia", "South Africa": "Sudafrica", "Morocco": "Marocco"},
    ja: { Ireland: "アイルランド", Greece: "ギリシャ", Austria: "オーストリア", Belgium: "ベルギー", India: "インド", Thailand: "タイ", UAE: "アラブ首長国連邦（UAE）", Turkey: "トルコ" , "Hong Kong": "香港", "Costa Rica": "コスタリカ", "Colombia": "コロンビア", "South Africa": "南アフリカ", "Morocco": "モロッコ"},
    ko: { Ireland: "아일랜드", Greece: "그리스", Austria: "오스트리아", Belgium: "벨기에", India: "인도", Thailand: "태국", UAE: "아랍에미리트(UAE)", Turkey: "튀르키예" , "Hong Kong": "홍콩", "Costa Rica": "코스타리카", "Colombia": "콜롬비아", "South Africa": "남아프리카공화국", "Morocco": "모로코"}
  };
  function mapFullName(en) { if (!LANG && en === "UK") return "United Kingdom"; if (!LANG && en === "UAE") return "United Arab Emirates"; var t = LANG ? T(en) : en; if (LANG && t === en && MAP_FULL[LANG] && MAP_FULL[LANG][en]) t = MAP_FULL[LANG][en]; return t; }
  /* localized maps that exist per language (every *-map.html present under /<lang>/countries/) */
  function mapHref(sl) {
    if (!LANG) return "/countries/" + sl + "-map.html";
    var ok = true;
    if (sl === "philippines" && LANG !== "es") ok = false;
    if (LANG === "ko") ok = ["austria","belgium","greece","ireland","netherlands","new-zealand","portugal","singapore","switzerland","india","thailand","uae","brazil","turkey","taiwan","hong-kong","costa-rica","colombia","south-africa","morocco"].indexOf(sl) > -1;
    return (ok ? "/" + LANG : "") + "/countries/" + sl + "-map.html";
  }
  var MAP_ALL = { "": "Guides", es: "Guías", fr: "Guides", de: "Guides", it: "Guide", ja: "ガイド", ko: "가이드" }; /* short red right terminus (never truncated) */
  function mapsLine(slug, base) {
    var idx = MAP_SLUGS.indexOf(slug);
    if (idx < 0) return null;
    var st = MAP_SLUGS.map(function (sl, i) {
      /* 2-letter code shown on desktop AND mobile; full localized name in title / aria-label */
      return [MAP_CODES[i], mapHref(sl), MAP_CODES[i], mapFullName(MAP_EN[i])];
    });
    var gl = LANG ? T("Country guides") : "Country guides";
    var gs = MAP_ALL[LANG || ""] || MAP_ALL[""];
    st.push([gs, locUrl("/countries/"), gs, gl]);
    return { line: { id: base.id, n: base.n, c: base.c, name: base.name, en: base.en, st: st }, si: idx };
  }
  function injectCss(id, css) {
    if (document.getElementById(id)) return;
    var st = document.createElement("style"); st.id = id; st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }
  injectCss("ppc-maps-line-css", [
    "#ppc-metro.ppc-metro--maps .ppc-metro__where{display:none!important}",
    "#ppc-metro.ppc-metro--maps .ppc-al__wrap{overflow-x:auto;overflow-y:hidden;-webkit-mask-image:none;mask-image:none;flex:1 1 auto;min-width:0}",
    "#ppc-metro.ppc-metro--maps .ppc-al{width:100%;min-width:0;padding:0 2px;margin:0}",
    "#ppc-metro.ppc-metro--maps .ppc-al__st{flex:1 1 auto;min-width:0}",
    "#ppc-metro.ppc-metro--maps .ppc-al__st a{padding:0 5px}",
    "#ppc-metro.ppc-metro--maps .ppc-al__lbl{font-size:.68rem;white-space:nowrap}",
    "#ppc-metro.ppc-metro--maps .ppc-al__lbl{font-weight:700;letter-spacing:.03em}",
    "#ppc-metro.ppc-metro--maps .ppc-al__st:last-child a{padding:0 8px}",
    "#ppc-metro.ppc-metro--maps .ppc-al__st:last-child .ppc-al__lbl{overflow:visible;text-overflow:clip}",
    "#ppc-metro.ppc-metro--maps .pm-m{display:none}",
    "@media (min-width:821px) and (max-width:1100px){#ppc-metro.ppc-metro--maps .ppc-yard__tl,#ppc-metro.ppc-metro--maps .ppc-yard__tm{display:none}}",
    "@media (max-width:820px){",
    " #ppc-metro.ppc-metro--maps .pm-d{display:none}#ppc-metro.ppc-metro--maps .pm-m{display:inline}",
    " #ppc-metro.ppc-metro--maps .ppc-mm{margin-right:0}",
    " /* 2026-12-26 HDR2: metro-map button stays visible on country maps <= 820px */",
    " #ppc-metro.ppc-metro--maps .ppc-al__st a{padding:0 1px;gap:2px}",
    " #ppc-metro.ppc-metro--maps .ppc-al__lbl{font-size:.56rem!important;letter-spacing:0!important;font-weight:700}",
    " #ppc-metro.ppc-metro--maps .ppc-al__st a{padding:0!important;gap:1px}",
    " #ppc-metro.ppc-metro--maps .ppc-al__st:last-child a{padding:0 3px!important}",
    " #ppc-metro.ppc-metro--maps .ppc-al__dot{width:12px;height:12px;box-shadow:inset 0 0 0 2.5px var(--lc,#d9b765),0 0 0 1.5px #071330}",
    " #ppc-metro.ppc-metro--maps .ppc-al__st.is-on .ppc-al__dot{box-shadow:0 0 0 1.5px #071330,0 0 0 3px #f5c84c}",
    " #ppc-metro.ppc-metro--maps .ppc-al__st::before{top:4px;height:3px}",
    "}"
  ].join("\n"));

  /* ---------- v12: fixed language switcher on every page that declares hreflang alternates ---------- */
  var LSW_ORDER = ["en", "es", "it", "fr", "ko", "ja", "de"];
  var LSW_LBL = { en: "EN", es: "ES", it: "IT", fr: "FR", ko: "KR", ja: "JP", de: "DE" };
  var LSW_NATIVE = { en: "English", es: "Español", it: "Italiano", fr: "Français", ko: "한국어", ja: "日本語", de: "Deutsch" };
  var LSW_ARIA = { "": "Language", es: "Idioma", fr: "Langue", de: "Sprache", it: "Lingua", ja: "言語", ko: "언어" };
  injectCss("ppc-lsw-css", [
    /* 16/12/2026 (Marc via Manager, point 8): language switcher in normal flow just under the metro header, every page, PC and mobile.
       No fixed pill over the content, no fixed bar at the bottom. */
    ".ppc-lsw{position:static;z-index:auto;display:flex;width:max-content;max-width:calc(100% - 20px);align-items:center;gap:0;margin:8px max(10px,calc((100% - 1200px) / 2)) 2px auto;border:1px solid rgba(217,183,101,.45);border-radius:999px;overflow:hidden;background:rgba(11,23,25,.92);box-shadow:0 3px 10px rgba(0,0,0,.35)}",
    ".ppc-lsw a{display:block;color:#c9c2b4;padding:.38rem .55rem;font:700 .68rem/1 Inter,system-ui,sans-serif;letter-spacing:.04em;text-decoration:none;min-width:2rem;text-align:center;box-sizing:border-box}",
    ".ppc-lsw a:hover{color:#fff;background:rgba(217,183,101,.18)}",
    ".ppc-lsw a[aria-current=\"true\"]{background:#d9b765;color:#0b1719;cursor:default}",
    ".ppc-lsw a:focus-visible{outline:2px solid #d9b765;outline-offset:-2px}",
    "@media (max-width:820px){.ppc-lsw{margin:8px auto 2px}.ppc-lsw a{padding:.45rem .5rem;font-size:.66rem;min-width:2rem}}",
    "html body #ppc-lsw.ppc-lsw{position:static!important;inset:auto!important;top:auto!important;bottom:auto!important;left:auto!important;right:auto!important;width:max-content!important;border-radius:999px!important;border:1px solid rgba(217,183,101,.45)!important}",
    "@media (max-width:820px){html body #ppc-lsw.ppc-lsw{margin-left:auto!important;margin-right:auto!important}}",
    "@media (min-width:821px){html body #ppc-lsw.ppc-lsw{margin-left:auto!important;margin-right:max(10px,calc((100% - 1200px) / 2))!important}}",
    "@media print{.ppc-lsw{display:none}}"
  ].join("\n"));
  function langSwitch() {
    if (document.getElementById("ppc-lsw") || window.top !== window.self) return;
    if (/print\.html$/.test(location.pathname)) return;
    var root = document.documentElement;
    /* the homepage / world map own their language bar: never a second one */
    if (root.classList.contains("intro-lock") || document.querySelector(".ppc-lang-bar-intro, .ppc-lang-sw, #ppc-lsw") || norm(basePath()) === "/") return;
    var alt = {};
    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(function (l) {
      var c = (l.getAttribute("hreflang") || "").toLowerCase().slice(0, 2), h = l.getAttribute("href") || "";
      if (!c || c === "x-" || l.getAttribute("hreflang") === "x-default" || !h) return;
      h = h.replace(/^https?:\/\/(www\.)?petpolicycheck\.com(?=\/|$)/, "") || "/";
      if (!alt[c]) alt[c] = h;
    });
    var cur = LANG || "en", codes = LSW_ORDER.filter(function (c) { return alt[c]; });
    if (codes.length < 2 || !alt[cur]) return;
    var nav = document.createElement("div");
    nav.id = "ppc-lsw"; nav.className = "ppc-lsw"; nav.setAttribute("role", "group"); nav.setAttribute("aria-label", LSW_ARIA[LANG] || LSW_ARIA[""]);
    nav.innerHTML = codes.map(function (c) {
      var on = c === cur;
      return '<a translate="no" href="' + esc(alt[c]) + '" hreflang="' + c + '" lang="' + c + '" title="' + esc(LSW_NATIVE[c]) + '" aria-label="' + esc(LSW_NATIVE[c]) + '"' + (on ? ' aria-current="true"' : "") + ">" + LSW_LBL[c] + "</a>";
    }).join("");
    nav.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[hreflang]"); if (!a) return;
      /* URL-only locale: no localStorage write */
    });
    var metro = document.getElementById("ppc-metro"), hdr = document.querySelector("header.top");
    if (metro && metro.parentNode) metro.parentNode.insertBefore(nav, metro.nextSibling);
    else if (hdr && hdr.parentNode) hdr.parentNode.insertBefore(nav, hdr.nextSibling);
    else document.body.insertBefore(nav, document.body.firstChild);
    root.classList.add("ppc-lsw-on");
    /* 16/12/2026 point 8: no floating placement any more; the switcher stays in flow under the header. */
  }

  function build() {
    if (document.getElementById("ppc-metro")) return;
    var path = location.pathname;
    if (/print\.html$/.test(path) || window.top !== window.self) return;
    var hdr = document.querySelector("header.top"), atTop = false;
    /* printable checklist pages have no site header: the metro bar (and its single Pawpartout pill) sits on top of the body */
    if (!hdr && document.querySelector("footer.checklist-copy")) { hdr = document.body.firstElementChild; atTop = true; }
    if (!hdr || hdr.closest(".intro")) return;
    var cur = locate(), L = LINES[cur.li], hereUrl = cur.si > -1 ? L.st[cur.si][1] : "";
    var isHome = norm(basePath()) === "/";
    var XS = isHome ? [] : crossings(norm(basePath()));
    /* 23/12/2026 (Marc, ask-i4g4hz): /products/ stays on Line 5 with "Shop & Gear" active (no PRODUCTS sub-bar switch) */
    var AL = L, alSi = cur.si;
    /* localized pages: translate labels and point stations at the localized page when it exists */
    if (LANG) {
      LINES.concat([PRODUCTS]).forEach(function (x) { x.en = x.name; x.name = T(x.name); x.st.forEach(function (s) { s[0] = T(s[0]); s[1] = locUrl(s[1]); }); });
      hereUrl = cur.si > -1 ? L.st[cur.si][1] : "";
    }
    /* v12 (Marc 03/12): on every country map (*-map.html) the line shows Main Menu + the 11 country maps + Country guides. */
    var isMaps = false, MPM = !isHome && /^\/countries\/([a-z-]+)-map\.html$/.exec(norm(basePath()));
    if (MPM) { var mlr = mapsLine(MPM[1], AL); if (mlr) { AL = mlr.line; alSi = mlr.si; isMaps = true; } }
    /* 2026-12-04 (Marc): each section wears the official colour of its own metro line. Exposed as --ppc-line / html[data-ppc-line]
       (read by ppc-metro.css "line accents"); /products/* = Line 5, /airlines/* = Line 3; Jour 6/7 sheets (main.pj6 / main.pj7) carry their own copy. */
    function accent(AL) {
      var accL = AL, accP = norm(basePath());
      /* about / contact / privacy = core gold (the header line itself is unchanged). Insurance follows its L2 station. */
      if (/^\/(about|contact|privacy)\.html$/.test(accP)) accL = { id: "core", c: "#d9b765" };
      /* 23/12/2026 (Marc): /hub/ is the Main Menu / Civil Terminal Hub for ALL lines: neutral gold, never Line 5 */
      else if (accP === "/hub/") accL = { id: "hub", c: "#e8c468" };
      /* Path-prefix accents fill hubs, but must not recolour a station that belongs to another line
         (L4 Snub-nosed is under /airlines/, L4 Under-seat sizes under /products/). */
      else if (AL.id !== "faq") {
        if (accP.indexOf("/products/") === 0) accL = LINES[4];
        else if (accP.indexOf("/airlines/") === 0) accL = LINES[2];
      }
      document.documentElement.style.setProperty("--ppc-line", accL.c);
      if (!document.querySelector("main.pj6, main.pj7")) document.documentElement.setAttribute("data-ppc-line", accL.id);
    }
    if (!isHome) accent(AL);
    var mmPill = "";
    var nav = document.createElement("nav"); if (atTop) nav.setAttribute("data-top", "1");
    function navClass(AL) { return "ppc-metro ppc-metro--v9" + (isHome ? "" : " ppc-metro--al") + (!isHome && AL.mil ? " ppc-metro--mil" : "") + (!isHome && !isMaps && AL.st.length >= 7 ? " ppc-metro--fit" : "") + (!isHome && !isMaps && AL.st.length >= 13 ? " ppc-metro--fitx" : "") + (!isHome && !isMaps && AL.st.length <= 4 ? " ppc-metro--few" : "") + (isMaps ? " ppc-metro--maps" : ""); }
    nav.id = "ppc-metro"; nav.className = navClass(AL); nav.setAttribute("aria-label", T("@Metro map of the site"));
    if (LANG) nav.setAttribute("lang", LANG);
    /* v9b (Marc 01/12): one continuous metro line in the header, one station per main section (head station of each line) */
    var SHORT = ["USA & world", "Vet & clinics", "Airlines", "Before flying", "Guides", "Rides & stays", "Community", "Pro", "Military"];
    var bul = '<ol class="ppc-hl">' + LINES.map(function (x, i) {
      var head = x.st[0], on = i === cur.li, isHere = hereUrl === head[1];
      return '<li class="ppc-hl__st' + (on ? " is-on" : "") + (x.mil ? " is-mil" : "") + (isTop(head[1]) ? " is-top" : "") + '" style="--c:' + x.c + '"><a href="' + head[1] + '"' + (isHere ? ' aria-current="page"' : "") +
        ' title="' + esc(T("@Line")) + ' ' + x.n + " · " + esc(x.name) + '"><span class="ppc-hl__dot" aria-hidden="true">' + x.n + '</span><span class="ppc-hl__lbl">' + esc(LANG ? T("~" + (SHORT[i] || x.name)) : (SHORT[i] || x.name)) + "</span></a></li>";
    }).join("") + "</ol>";
    if (!isHome) {
      var HOUSE = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.5 12 5l8 6.5M6.5 10v8.5h11V10"/></svg>';
      /* v11 (Marc 03/12): the first stop of every line is "Main Menu", a champagne-gold pill pinned outside the
         scrolling strip (never scrolled away), leading to the terminal hub: world map + gates + the full metro map. */
      var mmUrl = LANG ? "/" + LANG + "/hub/" : "/hub/", mmHere = norm(location.pathname) === norm(mmUrl);
      mmPill = '<a class="ppc-mm" href="' + mmUrl + '"' + (mmHere ? ' aria-current="page"' : "") + ' title="' + esc(T("@Metro map of the site")) + '"><span class="ppc-mm__ico" aria-hidden="true">' + HOUSE + '</span><span class="ppc-mm__lbl">' + esc(T("@Main Menu")) + "</span></a>";
      bul = alHtml(AL, alSi);
    }
    function alHtml(AL, alSi) {
      return '<ol class="ppc-al" style="--lc:' + AL.c + '">' +
        AL.st.map(function (s, i) {
          var on = i === alSi;
          return '<li class="ppc-al__st' + (on ? " is-on" : "") + (AL.mil ? " is-mil" : "") + (isTop(s[1]) ? " is-top" : "") + '"><a href="' + s[1] + '" data-ppc-l="' + AL.id + '"' + (on ? ' aria-current="page"' : "") + (s[3] ? ' title="' + esc(s[3]) + '" aria-label="' + esc(s[3]) + '"' : "") + '><span class="ppc-al__dot" aria-hidden="true"></span><span class="ppc-al__lbl"' + brandNo(s[0]) + '>' + (s[2] ? '<span class="pm-d">' + esc(s[0]) + '</span><span class="pm-m" aria-hidden="true">' + esc(s[2]) + "</span>" : esc(s[0])) + "</span></a></li>";
        }).join("") + "</ol>";
    }
    /* "Line n · name" + "You are at" + (on a crossing) the Transfer badge: one dot per line, the visitor picks his line */
    function xferHtml(AL) {
      var x = "";
      if (!isHome && !isMaps && XS.length > 1 && XS.some(function (c) { return LINES[c.li] === AL; })) {
        x = '<span class="ppc-metro__xfer" role="group" aria-label="' + esc(XT("Transfer")) + " · " + esc(XT("Choose your line")) + '"><span class="ppc-metro__xfer-l">' + esc(XT("Transfer")) + "</span>" +
          XS.map(function (c) {
            var X = LINES[c.li], on = X === AL, lab = T("@Line") + " " + X.n + " · " + X.name;
            return '<a class="ppc-metro__xd' + (on ? " is-on" : "") + (X.mil ? " is-mil" : "") + '" href="' + X.st[c.si][1] + '" data-ppc-l="' + X.id + '" data-ppc-x="' + c.li + '" style="--c:' + X.c + '" translate="no" title="' + esc(lab) + '" aria-label="' + esc(lab) + '"' + (on ? ' aria-current="true"' : "") + ">" + X.n + "</a>";
          }).join("") + "</span>";
      }
      return x;
    }
    var HUB_LBL = { en: "Civilian Terminal Hub", fr: "Hub Terminal Civil", de: "Ziviler Terminal-Hub", es: "Hub Terminal Civil", it: "Hub Terminal Civile", ja: "一般ターミナルハブ", ko: "일반 터미널 허브" };
    var IS_HUB = norm(basePath()) === "/hub/";
    function whereHtml(AL, alSi) {
      /* 23/12/2026 (Marc): /hub/ (all 7 langs) shows a neutral hub label, no Line 5 pill */
      if (IS_HUB) return '<span class="ppc-metro__line ppc-metro__line--hub">' + esc(HUB_LBL[LANG || "en"] || HUB_LBL.en) + "</span>";
      var x = xferHtml(AL);
      return '<span class="ppc-metro__line">' + (isHome ? "" : '<span class="ppc-metro__bul' + (AL.mil ? " is-mil" : "") + ' ppc-al__bul" style="--c:' + AL.c + '" aria-hidden="true">' + AL.n + "</span>") + esc(T("@Line")) + " " + AL.n + " &middot; " + esc(headerName(AL)) + "</span>" +
        (alSi > -1 ? '<span class="ppc-metro__you">' + esc(T("@You are at")) + " <b" + brandNo(AL.st[alSi][0]) + ">" + esc(AL.st[alSi][0]) + "</b></span>" : "") + x;
    }
    /* /terminal/ already paints the full yard in [data-ppc-yard-full]. Do not also
       mount #ppc-yard-panel in the header — that produced a second complete metro map. */
    var pageYard = document.querySelector("[data-ppc-yard-full]");
    nav.innerHTML =
      '<div class="ppc-metro__bar">' +
        '<p class="ppc-metro__where' + (xferHtml(AL) ? " has-xfer" : "") + '">' + whereHtml(AL, alSi) + "</p>" +
        (isHome ? '<div class="ppc-hl__wrap" role="group" aria-label="Main sections">' + bul + "</div>"
                : mmPill + '<div class="ppc-al__wrap" role="group" aria-label="' + esc(T("@Stations of this line")) + '">' + bul + "</div>") +
        '<a class="ppc-pp" href="https://pawpartout.com/" target="_blank" rel="noopener" aria-label="Pawpartout" title="Pawpartout"><picture><source type="image/svg+xml" srcset="/assets/img/pawpartout-rosace.svg?v=20261201ro1"><img class="ppc-pp__mark" src="/assets/img/pawpartout-rosace-64.png?v=20261201ro1" width="34" height="34" alt="" decoding="async"></picture></a>' +
        '<button class="ppc-yard__toggle" type="button"' + (pageYard ? ' aria-controls="tp-metro-h"' : ' aria-expanded="false" aria-controls="ppc-yard-panel"') + ' aria-label="' + esc(T("@Open the metro map")) + '"><span class="ppc-yard__tl">' + esc(T("@Open the metro map")) + '</span><span class="ppc-yard__tm">' + esc(T("@Lines")) + '</span></button>' +
      "</div>" +
      (xferHtml(AL) ? '<div class="ppc-metro__xrow">' + xferHtml(AL) + "</div>" : "") +
      (pageYard ? "" : '<div class="ppc-yard ppc-yard--strip" id="ppc-yard-panel" hidden>' + frameHtml() + listHtml(hereUrl, cur.li) + "</div>");
    if (atTop) document.body.insertBefore(nav, document.body.firstChild); else hdr.parentNode.insertBefore(nav, hdr.nextSibling);
    if (!isHome) {
      if (!atTop) hdr.setAttribute("data-no-menu", "1");
      var oldMenu = document.getElementById("site-menu"); if (oldMenu) oldMenu.remove();
      hdr.querySelectorAll(".menu-btn").forEach(function (b) { b.remove(); });
      /* Fold logo + search into the single metro header and hide the leftover empty top bar. */
      if (!atTop) adoptHeaderChrome(nav, hdr);
    }
    document.documentElement.classList.add("ppc-v2");
    var panel = nav.querySelector("#ppc-yard-panel"), tog = nav.querySelector(".ppc-yard__toggle"), sel = cur.li;
    function setOpen(open) {
      if (!panel) return;
      panel.hidden = !open; tog.setAttribute("aria-expanded", String(open));
      tog.querySelector(".ppc-yard__tl").textContent = open ? T("@Close the metro map") : T("@Open the metro map"); tog.setAttribute("aria-label", tog.querySelector(".ppc-yard__tl").textContent);
      if (open) renderYard(panel, sel, hereUrl);
    }
    if (tog && pageYard) {
      tog.addEventListener("click", function () {
        var target = document.getElementById("tp-metro-h") || pageYard;
        var pad = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ppc-sticky-top")) || 50;
        var y = target.getBoundingClientRect().top + window.scrollY - pad - 8;
        window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
      });
    } else if (tog) {
      tog.addEventListener("click", function () { setOpen(panel.hidden); });
    }
    dedupeFooter();
    setStickyTop();
    wireHomeMenu();
    enhanceScroller(nav);
    centerActive(nav);
    quickTranslate(nav);
    var rz, lw = window.innerWidth; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { setStickyTop(); if (window.innerWidth !== lw) { lw = window.innerWidth; if (panel && !panel.hidden) renderYard(panel, sel, hereUrl); } }, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fontsReady = true; ctx = null; if (panel && !panel.hidden) renderYard(panel, sel, hereUrl); });
    window.addEventListener("load", setStickyTop);
    /* Hash stations (Trains, Fit check, Veterans, …): a same-page hash change must rebuild the bar. */
    nav.setAttribute("data-ppc-loc", String(cur.li) + ":" + String(cur.si));
    /* Transfer badge: a dot whose station is this very page switches the bar in place (no page change);
       a dot for a #/? station of the other line opens that station. */
    nav.addEventListener("click", function (e) {
      var d = e.target.closest && e.target.closest(".ppc-metro__xd");
      if (!d || d.classList.contains("is-on")) return;
      var li = +d.getAttribute("data-ppc-x"), c = null;
      XS.forEach(function (x) { if (x.li === li) c = x; });
      if (!c || !c.plain) return;
      e.preventDefault();
      var NL = LINES[li];
      savePref(norm(basePath()), NL.id, norm(basePath()));
      AL = NL; alSi = c.si; sel = li; cur = { li: li, si: c.si };
      nav.className = navClass(AL);
      var wh = nav.querySelector(".ppc-metro__where"); if (wh) wh.innerHTML = whereHtml(AL, alSi);
      var xr = nav.querySelector(".ppc-metro__xrow"); if (xr) xr.innerHTML = xferHtml(AL);
      var wr = nav.querySelector(".ppc-al__wrap"); if (wr) wr.innerHTML = alHtml(AL, alSi);
      accent(AL);
      nav.setAttribute("data-ppc-loc", String(li) + ":" + String(c.si));
      var nds = nav.querySelectorAll('.ppc-metro__xd[data-ppc-x="' + li + '"]');
      for (var k = 0; k < nds.length; k++) if (nds[k].offsetParent) { nds[k].focus(); break; }
      centerActive(nav); setStickyTop();
    });
    if (!window.__ppcHashLoc) {
      window.__ppcHashLoc = 1;
      window.addEventListener("hashchange", function () {
        var bar = document.getElementById("ppc-metro");
        if (!bar) return;
        var next = locate();
        if (bar.getAttribute("data-ppc-loc") === String(next.li) + ":" + String(next.si)) return;
        location.reload();
      });
    }
  }

  /* terminal page: the full yard, always shown (desktop map / mobile list), with zoom */
  function buildTerminalYard() {
    var root = document.querySelector("[data-ppc-yard-full]");
    if (!root || root.getAttribute("data-built") === "1") return;
    root.setAttribute("data-built", "1");
    var cur = locate(), hereUrl = cur.si > -1 ? LINES[cur.li].st[cur.si][1] : "";
    root.innerHTML =
      '<ul class="ppc-yard__legend">' + LINES.map(function (L) {
        return '<li class="' + (L.core ? "is-core" : "") + '"><span class="ppc-metro__bul' + (L.mil ? " is-mil" : "") + '" style="--c:' + L.c + '" aria-hidden="true">' + L.n + "</span><span>" + esc(T("@Line")) + " " + L.n + " · " + esc(L.name) + "</span></li>";
      }).join("") + "</ul>" + frameHtml() + listHtml(hereUrl, -1);
    var v = mountViewer(root.querySelector(".ppc-yard__frame"), { here: hereUrl });
    v.draw();
    var rz, lw = window.innerWidth; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { if (window.innerWidth !== lw) { lw = window.innerWidth; v.draw(); } }, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ctx = null; v.draw(); });
    window.PPCMetro.terminalZoom = v;
  }



  /* v11 (Marc 03/12): discreet quick-translate pill, ONLY on the most-viewed English pages that do not yet have
     all five native versions (es/fr/de/it/ja). Native pages are used when they exist, Google Translate otherwise.
     No third-party script: plain links. Absolutely positioned under the bar (zero layout shift). */
  var QT_ROUTES = { "/terminal/": 1, "/military/": 1, "/adoptions/": 1, "/adoptions/usa/": 1, "/adoptions/guide/": 1, "/adoptions/why-adopt/": 1 };
  var QT_LANGS = [["es", "Español"], ["fr", "Français"], ["de", "Deutsch"], ["it", "Italiano"], ["ja", "日本語"], ["ko", "한국어"], ["pt", "Português"]];
  function quickTranslate(nav) {
    var path = norm(location.pathname);
    /* English airline sheets that do not yet have fr/de/it/ja pages keep the same translate pill. */
    var airlineSheet = /^\/airlines\/(aegean|air-europa|brussels-airlines|condor|lot|swiss|austrian|tap-air-portugal|eurowings|klm)\.html$/.test(path);
    if (LANG || (!QT_ROUTES[path] && !airlineSheet)) return;
    var alt = {};
    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(function (l) { alt[l.getAttribute("hreflang")] = l.getAttribute("href"); });
    if (alt.es && alt.fr && alt.de && alt.it && alt.ja) return; /* fully translated page: never shown */
    var can = document.querySelector('link[rel="canonical"]'), url = (can && can.href) || ("https://petpolicycheck.com" + location.pathname);
    var GLOBE = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.8 3.9 5.8 3.9 9s-1.3 6.2-3.9 9c-2.6-2.8-3.9-5.8-3.9-9s1.3-6.2 3.9-9Z"/></svg>';
    var h = '<details class="ppc-qt"><summary aria-label="Translate this page">' + GLOBE + '<span>Translate</span><small>ES · FR · DE · IT · JA</small></summary><ul class="ppc-qt__menu">';
    QT_LANGS.forEach(function (x) {
      var nat = alt[x[0]] && /^https?:\/\/petpolicycheck\.com\//.test(alt[x[0]]) ? alt[x[0]].replace(/^https?:\/\/petpolicycheck\.com/, "") : "";
      var href = nat || "https://translate.google.com/translate?sl=en&tl=" + x[0] + "&u=" + encodeURIComponent(url);
      h += '<li><a href="' + esc(href) + '"' + (nat ? "" : ' rel="noopener nofollow" target="_blank"') + ' hreflang="' + x[0] + '" lang="' + x[0] + '"><b>' + x[0].toUpperCase() + "</b> " + esc(x[1]) + (nat ? "" : ' <i aria-hidden="true">\u2197</i>') + "</a></li>";
    });
    var box = document.createElement("div");
    box.className = "ppc-qt__box"; box.innerHTML = h + "</ul></details>";
    nav.appendChild(box);
    var d = box.querySelector("details");
    document.addEventListener("click", function (e) { if (d.open && !box.contains(e.target)) d.open = false; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") d.open = false; });
  }
  function enhanceScroller(nav) {
    var w = nav.querySelector(".ppc-al__wrap");
    if (!w || nav.classList.contains("ppc-metro--mil") || w.parentElement.classList.contains("ppc-al__scroller")) return;
    var sc = document.createElement("div");
    sc.className = "ppc-al__scroller";
    w.parentNode.insertBefore(sc, w);
    sc.appendChild(w);
    function cue(dir, label, glyph) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ppc-al__cue ppc-al__cue--" + dir;
      b.setAttribute("aria-label", label);
      b.innerHTML = "<span aria-hidden=\"true\">" + glyph + "</span>";
      b.addEventListener("click", function () {
        var step = Math.max(96, w.clientWidth * 0.6);
        w.scrollBy({ left: dir === "next" ? step : -step, behavior: "smooth" });
      });
      return b;
    }
    sc.appendChild(cue("prev", T("@Previous stations") || "Previous stations", "‹"));
    sc.appendChild(cue("next", T("@Next stations") || "Next stations", "›"));
  }
  function updateScrollCues(nav) {
    var sc = nav.querySelector(".ppc-al__scroller");
    var w = nav.querySelector(".ppc-al__wrap");
    if (!sc || !w) return;
    var max = w.scrollWidth - w.clientWidth;
    var sl = w.scrollLeft;
    sc.classList.toggle("has-prev", sl > 2);
    sc.classList.toggle("has-next", sl < max - 2);
  }
  function centerActive(nav) {
    var w = nav.querySelector(".ppc-al__wrap"), a = nav.querySelector(".ppc-al__st.is-on");
    if (!w) return;
    function go() {
      if (a) {
        var wr = w.getBoundingClientRect();
        var ar = a.getBoundingClientRect();
        var pad = 20;
        if (ar.left < wr.left + pad || ar.right > wr.right - pad) {
          w.scrollLeft += (ar.left + ar.width / 2) - (wr.left + wr.width / 2);
        }
      }
      updateScrollCues(nav);
    }
    if (!w._ppcCueBound) {
      w._ppcCueBound = true;
      w.addEventListener("scroll", function () { updateScrollCues(nav); }, { passive: true });
      window.addEventListener("resize", function () { go(); });
    }
    go(); window.addEventListener("load", go);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
  }
  function adoptHeaderChrome(nav, hdr) {
    if (!nav || !hdr) return;
    var bar = nav.querySelector(".ppc-metro__bar");
    if (!bar) return;
    function move() {
      var brand = hdr.querySelector("a.brand");
      var search = hdr.querySelector(".ppc-header-search, [data-ppc-search='header']");
      if (brand && !bar.contains(brand)) {
        brand.classList.add("ppc-metro__brand");
        bar.insertBefore(brand, bar.firstChild);
      }
      if (search && !bar.contains(search)) {
        search.classList.add("ppc-metro__search");
        bar.appendChild(search);
      }
    }
    move();
    if (!bar.querySelector(".ppc-header-search, [data-ppc-search='header']")) {
      var obs = new MutationObserver(function () {
        if (hdr.querySelector(".ppc-header-search, [data-ppc-search='header']")) {
          move();
          obs.disconnect();
        }
      });
      obs.observe(hdr, { childList: true, subtree: true });
      setTimeout(function () { obs.disconnect(); }, 4000);
    }
    hdr.setAttribute("hidden", "");
    document.documentElement.classList.add("ppc-metro-owns-header");
  }
  function setStickyTop() {
    var h = document.querySelector("header.top");
    var metro = document.getElementById("ppc-metro");
    var headerHidden = !h || h.hasAttribute("hidden") || (h.getBoundingClientRect().height === 0);
    var hh;
    if (headerHidden && metro) {
      var bar = metro.querySelector(".ppc-metro__bar") || metro;
      hh = Math.round(bar.getBoundingClientRect().height) || 50;
    } else {
      hh = (h && h.getBoundingClientRect().height) ? Math.round(h.getBoundingClientRect().height) : 62;
    }
    if (metro && metro.classList.contains("ppc-metro--mil") && window.innerWidth <= 820) hh = 0; /* v11: the full Military line is not sticky on phones */
    document.documentElement.style.setProperty("--ppc-sticky-top", hh + "px");
  }

  /* v4f: homepage menu — group by metro line, scroll the panel (not the page), lock body scroll on iOS. */

  /* v9 homepage menu groups follow the new lines */
  var MENU_GROUPS = [
    { n: "1", name: "USA & world", c: "#d9b765", keys: ["World map", "Laws"] },
    { n: "2", name: "Vet & clinics", c: "#a7b1d3", keys: ["Vet"] },
    { n: "3", name: "Airlines", c: "#98c6cc", keys: ["Plane", "Compare"] },
    { n: "5", name: "Guides & routes", c: "#3e8e8a", keys: ["Products", "Guides"] },
    { n: "6", name: "Rides & stays", c: "#d3a0b1", keys: ["Hotel", "Rides", "Grooming"] },
    { n: "7", name: "Community", c: "#9dc2a0", keys: ["Forum", "Adoptions", "News"] },
    { n: "8", name: "Pro & partners", c: "#8b9ce2", keys: ["For Business"] },
    { n: "M", name: "Military", c: "#0a2e5c", keys: ["K9", "Service dogs", "Veterans"], mil: true },
    { n: "", name: "", c: "", keys: ["About"] }
  ];
  function menuKey(a) {
    var t = (a.getAttribute("aria-label") || a.textContent || "").replace(/\s+/g, " ").trim();
    t = t.replace(/\s*—.*$/, ""); /* drop the Christmas aria suffix */
    return t;
  }
  /* v4g: every pill carries the same single-frame icon tile (.pst). Compare, Guides and About had none; same monoline style (24 grid, 1.75 stroke). */
  var MENU_ICONS = {
    "Compare": ["flight", '<path d="M4 8h13M13.5 4.5 17 8l-3.5 3.5M20 16H7M10.5 12.5 7 16l3.5 3.5"/>'],
    "Guides": ["shop", '<path d="M12 6.2C10.3 5 7.8 4.6 4.6 4.8v12.6c3.2-.2 5.7.2 7.4 1.4 1.7-1.2 4.2-1.6 7.4-1.4V4.8c-3.2-.2-5.7.2-7.4 1.4ZM12 6.2v12.6"/>'],
    "About": ["map", '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.2M12 7.9v.01"/>']
  };
  function ensureMenuIcon(a) {
    if (a.querySelector(".pst")) return;
    var k = menuKey(a), ic = MENU_ICONS[k];
    if (!ic) return;
    var label = a.textContent.replace(/\s+/g, " ").trim();
    a.innerHTML = '<span class="pst theme-' + ic[0] + '" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + ic[1] + '</svg></span><span class="lbl">' + label + "</span>";
  }
  function enhanceHomeMenu(m) {
    if (!m || m.getAttribute("data-ppc-mnu") === "1") return;
    var links = [].slice.call(m.querySelectorAll("a")), by = {};
    links.forEach(function (a) { by[menuKey(a)] = a; });
    if (!by["World map"] && !by["Compare"]) return;
    var h = "", used = {};
    MENU_GROUPS.forEach(function (g) {
      var items = g.keys.map(function (k) { return by[k]; }).filter(Boolean);
      if (!items.length) return;
      items.forEach(function (a) { used[menuKey(a)] = true; });
      if (g.n) {
        h += '<div class="ppc-mnu__group"><p class="ppc-mnu__line">' +
          '<span class="ppc-metro__bul' + (g.mil ? " is-mil" : "") + '" style="--c:' + g.c + '" aria-hidden="true">' + g.n + "</span>" +
          "<span>Line " + g.n + " · " + g.name + "</span></p>";
      } else h += '<div class="ppc-mnu__group">';
      items.forEach(function (a) {
        a.classList.add("ppc-mnu__item");
        ensureMenuIcon(a);
        h += a.outerHTML;
      });
      h += "</div>";
    });
    /* any leftover link (should be none) */
    links.forEach(function (a) { if (!used[menuKey(a)] && menuKey(a) !== "Updates") h += a.outerHTML.replace("<a ", '<a class="ppc-mnu__item" '); }); /* v4g: "Updates" (airline log) duplicates News, so it is left out of the menu */
    m.innerHTML = h;
    m.classList.add("ppc-mnu");
    m.setAttribute("data-ppc-mnu", "1");
  }
  function lockPageScroll(on) {
    var b = document.body;
    if (on) {
      if (b.dataset.ppcLock != null) return;
      var y = window.scrollY || window.pageYOffset || 0;
      b.dataset.ppcLock = String(y);
      b.style.position = "fixed";
      b.style.top = "-" + y + "px";
      b.style.left = "0";
      b.style.right = "0";
      b.style.width = "100%";
      document.documentElement.style.overflow = "hidden";
    } else if (b.dataset.ppcLock != null) {
      var y2 = parseInt(b.dataset.ppcLock, 10) || 0;
      delete b.dataset.ppcLock;
      b.style.position = ""; b.style.top = ""; b.style.left = ""; b.style.right = ""; b.style.width = "";
      document.documentElement.style.overflow = "";
      window.scrollTo(0, y2);
    }
  }
  function wireHomeMenu() {
    if (norm(location.pathname) !== "/") return;
    var tries = 0;
    function go() {
      var m = document.getElementById("site-menu");
      if (m && m.querySelector("a")) {
        enhanceHomeMenu(m);
        var btn = document.querySelector("header.top .menu-btn");
        function sync() {
          var open = m.classList.contains("open");
          lockPageScroll(open);
          if (btn) {
            var lab = btn.querySelector("[data-i18n], span:last-child") || btn;
            if (lab && lab !== btn && !lab.querySelector("svg")) lab.textContent = open ? "Close" : "Menu";
            btn.setAttribute("aria-expanded", open ? "true" : "false");
          }
        }
        if (!m._ppcWired) {
          m._ppcWired = true;
          new MutationObserver(sync).observe(m, { attributes: true, attributeFilter: ["class"] });
          document.addEventListener("keydown", function (e) { if (e.key === "Escape" && m.classList.contains("open") && btn) btn.click(); });
        }
        sync();
        return;
      }
      if (++tries < 40) setTimeout(go, 50);
    }
    go();
  }

  function bootMetro() {
    build();
    langSwitch();
    buildTerminalYard();
    if (document.fonts && document.fonts.load) {
      document.fonts.load("700 11.5px Inter").then(function () {
        ctx = null;
        var p = document.getElementById("ppc-yard-panel");
        if (p && !p.hidden) { var ev = document.createEvent("Event"); ev.initEvent("resize", true, true); window.dispatchEvent(ev); }
      }).catch(function () {});
    }
  }

  window.PPCMetro = { lines: LINES, products: PRODUCTS, lang: LANG, homeUrl: homeUrl, build: build, placeLabels: function () {}, yardSvg: yardSvg, yardList: yardList, layoutYard: layoutYard, locate: locate, viewers: VIEWERS };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootMetro);
  else bootMetro();
})();
