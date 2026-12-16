/* PetPolicyCheck — Pet Desk additions (lot Pro 16/12/2026), loaded on /pro/desk/ and /pro/desk/client-file/ (6 languages).
   1) /pro/desk/: direct links block (our tools, country and airline pages that exist, official sources), added to the
      existing « Your tools » card without duplicating its two links;
   2) /pro/desk/: guided first launch in 3 steps (once per device, can be replayed);
   3) client-file/?example=1: fictional example client pre-filled, clearly labelled as an example;
   4) light usage pings (feature names only, no personal data, no dossier content), sent ONLY when the server
      announces usage_tracking (table not created yet = nothing is sent). Every failure is silent. */
(function(){
'use strict';
var d=document,P=location.pathname,m=P.match(/^\/(fr|es|de|ja|it)\//),L=m?m[1]:'en',B=m?'/'+L+'/':'/';
var DATA={"c":{"en":["australia","canada","france","germany","india","italy","japan","mexico","philippines","south-korea","spain","thailand","uk","usa"],"fr":["australia","canada","france","germany","italy","japan","mexico","south-korea","spain","uk","usa"],"es":["australia","canada","france","germany","india","italy","japan","mexico","philippines","south-korea","spain","thailand","uk","usa"],"de":["australia","canada","france","germany","italy","japan","mexico","south-korea","spain","uk","usa"],"ja":["australia","canada","france","germany","italy","japan","mexico","south-korea","spain","uk","usa"],"it":["australia","canada","france","germany","italy","japan","mexico","south-korea","spain","uk","usa"]},"a":{"en":["aegean","aeromexico","air-canada","air-europa","air-france","air-premia","air-transat","alaska","american","ana","asiana","austrian","avelo","breeze","british-airways","brussels-airlines","condor","delta","eurowings","finnair","frontier","hawaiian","iberia","ita-airways","jal","jeju-air","jetblue","klm","korean-air","lot","lufthansa","peach","porter","sas","southwest","spirit","sun-country","swiss","tap-air-portugal","tway","united","viva-aerobus","volaris","westjet","zipair"],"fr":["aeromexico","air-canada","air-france","air-premia","alaska","american","ana","asiana","british-airways","delta","frontier","hawaiian","jal","jeju-air","jetblue","korean-air","lufthansa","peach","porter","southwest","spirit","tway","united","viva-aerobus","volaris","westjet","zipair"],"es":["aegean","aeromexico","air-canada","air-europa","air-france","air-premia","air-transat","alaska","american","ana","asiana","austrian","avelo","breeze","british-airways","brussels-airlines","condor","delta","eurowings","finnair","frontier","hawaiian","iberia","ita-airways","jal","jeju-air","jetblue","klm","korean-air","lot","lufthansa","peach","porter","sas","southwest","spirit","sun-country","swiss","tap-air-portugal","tway","united","viva-aerobus","volaris","westjet","zipair"],"de":["aeromexico","air-canada","air-france","air-premia","alaska","american","ana","asiana","british-airways","delta","frontier","hawaiian","jal","jeju-air","jetblue","korean-air","lufthansa","peach","porter","southwest","spirit","tway","united","viva-aerobus","volaris","westjet","zipair"],"ja":["aeromexico","air-canada","air-france","air-premia","alaska","american","ana","asiana","british-airways","delta","frontier","hawaiian","jal","jeju-air","jetblue","korean-air","lufthansa","peach","porter","southwest","spirit","tway","united","viva-aerobus","volaris","westjet","zipair"],"it":["aeromexico","air-canada","air-france","air-premia","alaska","american","ana","asiana","british-airways","delta","frontier","hawaiian","jal","jeju-air","jetblue","korean-air","lufthansa","peach","porter","southwest","spirit","tway","united","viva-aerobus","volaris","westjet","zipair"]},"n":{"alaska":"Alaska","american":"American","delta":"Delta","jetblue":"JetBlue","southwest":"Southwest","united":"United","finnair":"Finnair","iberia":"Iberia","ita-airways":"ITA Airways","sas":"SAS","air-premia":"Air Premia","asiana":"Asiana","jeju-air":"Jeju Air","peach":"Peach","tway":"Trinity Airways (formerly T’way Air)","zipair":"ZIPAIR","air-france":"Air France","ana":"ANA","british-airways":"British Airways","jal":"JAL","korean-air":"Korean Air","lufthansa":"Lufthansa","aeromexico":"Aeromexico","air-canada":"Air Canada","air-transat":"Air Transat","porter":"Porter","viva-aerobus":"Viva Aerobus","volaris":"Volaris","westjet":"WestJet","avelo":"Avelo","breeze":"Breeze","frontier":"Frontier","hawaiian":"Hawaiian","sun-country":"Sun Country","aegean":"Aegean","air-europa":"Air Europa","austrian":"Austrian","brussels-airlines":"Brussels Airlines","condor":"Condor","eurowings":"Eurowings","klm":"KLM","lot":"LOT Polish Airlines","spirit":"Spirit Airlines","swiss":"SWISS","tap-air-portugal":"TAP Air Portugal"}};
var TX={
 en:{tools:'Our tools',planner:'Trip planner',file:'Client file generator',titer:'Rabies titer calculator',crate:'IATA crate calculator',pass:'Pet passport',cmp:'Airline comparator',countries:'Country pages',airlines:'Airline pages',src:'Official sources',srcPet:'Pet travel (export from the US, import to the US)',srcVehcs:'VEHCS (electronic health certificates)',srcForm:'Dog Import Form (online form)',srcHelp:'Dog Import Form instructions',srcDogs:'Bringing a dog into the US',srcEu:'Bringing a pet into the EU from a non-EU country',ext:'opens the official site',
  gH:'First launch · 3 steps',g1h:'Create a client file',g1p:'Open the generator with a pre-filled example client (fictional, labelled as an example) to see how it works.',g1b:'Open the example',g2h:'Read the result next to the form',g2p:'After « Calculate my plan », the total, airlines, budget and dated checklist appear on the right (below the form on mobile). The first calculation saves a client file in your history; recalculating updates this file, and « Save as new client file » keeps a variant.',g3h:'Your direct links',g3p:'Tools, country and airline pages, official sources (USDA APHIS, VEHCS, CDC, EU…): all grouped in « Your tools » below.',g3b:'Go to the links',next:'Next',prev:'Back',done:'Done',skip:'Skip',step:'Step {n} of 3',replay:'Replay the 3-step guide',
  exH:'Example — fictional client',exP:'This client is imaginary, only to discover the tool. Replace it with your client’s details. The first « Calculate my plan » saves a client file in your history; later calculations update it.',exPet:'Max (example)'},
 fr:{tools:'Nos outils',planner:'Planificateur de voyage',file:'Générateur de dossier client',titer:'Calcul du titrage antirabique',crate:'Calcul de caisse IATA',pass:'Passeport animal',cmp:'Comparateur de compagnies',countries:'Pages pays',airlines:'Pages compagnies',src:'Sources officielles',srcPet:'Voyager avec un animal (export depuis et import vers les États-Unis)',srcVehcs:'VEHCS (certificats sanitaires électroniques)',srcForm:'Dog Import Form (formulaire en ligne)',srcHelp:'Instructions du Dog Import Form',srcDogs:'Faire entrer un chien aux États-Unis',srcEu:'Entrer dans l’UE avec un animal depuis un pays tiers',ext:'ouvre le site officiel',
  gH:'Premier lancement · 3 étapes',g1h:'Créez un dossier client',g1p:'Ouvrez le générateur avec un client d’exemple pré-rempli (fictif, signalé comme exemple) pour voir comment il fonctionne.',g1b:'Ouvrir l’exemple',g2h:'Lisez le résultat à côté du formulaire',g2p:'Après « Calculer mon plan », le total, les compagnies, le budget et la checklist datée s’affichent à droite (sous le formulaire sur mobile). Le premier calcul enregistre un dossier dans votre historique ; un nouveau calcul met ce dossier à jour, et « Enregistrer comme nouveau dossier » garde une variante.',g3h:'Vos liens directs',g3p:'Outils, pages pays et compagnies, sources officielles (USDA APHIS, VEHCS, CDC, UE…) : tout est regroupé dans « Vos outils » plus bas.',g3b:'Aller aux liens',next:'Suivant',prev:'Retour',done:'Terminé',skip:'Passer',step:'Étape {n} sur 3',replay:'Revoir le guide en 3 étapes',
  exH:'Exemple — client fictif',exP:'Ce client est imaginaire, uniquement pour découvrir l’outil. Remplacez-le par les données de votre client. Le premier « Calculer mon plan » enregistre un dossier dans votre historique ; les calculs suivants le mettent à jour.',exPet:'Max (exemple)'},
 es:{tools:'Nuestras herramientas',planner:'Planificador de viaje',file:'Generador de expediente de cliente',titer:'Cálculo de titulación antirrábica',crate:'Cálculo de transportín IATA',pass:'Pasaporte de mascota',cmp:'Comparador de aerolíneas',countries:'Páginas de países',airlines:'Páginas de aerolíneas',src:'Fuentes oficiales',srcPet:'Viajar con mascotas (exportar desde EE. UU. e importar a EE. UU.)',srcVehcs:'VEHCS (certificados sanitarios electrónicos)',srcForm:'Dog Import Form (formulario en línea)',srcHelp:'Instrucciones del Dog Import Form',srcDogs:'Entrar con un perro en EE. UU.',srcEu:'Entrar en la UE con una mascota desde un país tercero',ext:'abre el sitio oficial',
  gH:'Primer inicio · 3 pasos',g1h:'Cree un expediente de cliente',g1p:'Abra el generador con un cliente de ejemplo ya rellenado (ficticio, marcado como ejemplo) para ver cómo funciona.',g1b:'Abrir el ejemplo',g2h:'Lea el resultado junto al formulario',g2p:'Tras « Calcular mi plan », el total, las aerolíneas, el presupuesto y la lista fechada aparecen a la derecha (debajo del formulario en móvil). El primer cálculo guarda un expediente en su historial; un nuevo cálculo actualiza este expediente, y «Guardar como nuevo expediente» conserva una variante.',g3h:'Sus enlaces directos',g3p:'Herramientas, páginas de países y aerolíneas, fuentes oficiales (USDA APHIS, VEHCS, CDC, UE…): todo agrupado en « Sus herramientas » más abajo.',g3b:'Ir a los enlaces',next:'Siguiente',prev:'Atrás',done:'Listo',skip:'Omitir',step:'Paso {n} de 3',replay:'Ver de nuevo la guía en 3 pasos',
  exH:'Ejemplo — cliente ficticio',exP:'Este cliente es imaginario, solo para descubrir la herramienta. Sustitúyalo por los datos de su cliente. El primer «Calcular mi plan» guarda un expediente en su historial; los cálculos siguientes lo actualizan.',exPet:'Max (ejemplo)'},
 de:{tools:'Unsere Tools',planner:'Reiseplaner',file:'Kundenakten-Generator',titer:'Tollwut-Titer-Rechner',crate:'IATA-Box-Rechner',pass:'Heimtierausweis',cmp:'Airline-Vergleich',countries:'Länderseiten',airlines:'Airline-Seiten',src:'Offizielle Quellen',srcPet:'Reisen mit Haustier (Export aus den USA, Import in die USA)',srcVehcs:'VEHCS (elektronische Gesundheitszeugnisse)',srcForm:'Dog Import Form (Online-Formular)',srcHelp:'Anleitung zum Dog Import Form',srcDogs:'Einreise mit Hund in die USA',srcEu:'Einreise in die EU mit Haustier aus einem Drittland',ext:'öffnet die offizielle Website',
  gH:'Erster Start · 3 Schritte',g1h:'Kundenakte anlegen',g1p:'Öffnen Sie den Generator mit einem vorausgefüllten Beispielkunden (fiktiv, als Beispiel gekennzeichnet), um die Funktionsweise zu sehen.',g1b:'Beispiel öffnen',g2h:'Ergebnis neben dem Formular lesen',g2p:'Nach « Meinen Plan berechnen » erscheinen Gesamtbetrag, Airlines, Budget und datierte Checkliste rechts (auf dem Handy unter dem Formular). Die erste Berechnung speichert eine Kundenakte in Ihrem Verlauf; eine neue Berechnung aktualisiert diese Akte, und „Als neue Kundenakte speichern“ behält eine Variante.',g3h:'Ihre Direktlinks',g3p:'Tools, Länder- und Airline-Seiten, offizielle Quellen (USDA APHIS, VEHCS, CDC, EU…): alles unten in « Ihre Tools » gebündelt.',g3b:'Zu den Links',next:'Weiter',prev:'Zurück',done:'Fertig',skip:'Überspringen',step:'Schritt {n} von 3',replay:'3-Schritte-Anleitung erneut ansehen',
  exH:'Beispiel — fiktiver Kunde',exP:'Dieser Kunde ist erfunden und dient nur zum Kennenlernen des Tools. Ersetzen Sie ihn durch die Daten Ihres Kunden. Das erste « Meinen Plan berechnen » speichert eine Kundenakte in Ihrem Verlauf; spätere Berechnungen aktualisieren sie.',exPet:'Max (Beispiel)'},
 ja:{tools:'当サイトのツール',planner:'旅行プランナー',file:'顧客ファイル作成',titer:'狂犬病抗体価計算',crate:'IATAクレート計算',pass:'ペットパスポート',cmp:'航空会社比較',countries:'国別ページ',airlines:'航空会社ページ',src:'公式情報源',srcPet:'ペット渡航（米国からの輸出・米国への輸入）',srcVehcs:'VEHCS（電子衛生証明書）',srcForm:'Dog Import Form（オンライン申請）',srcHelp:'Dog Import Form の説明',srcDogs:'米国への犬の入国',srcEu:'第三国からペットとEUに入国する',ext:'公式サイトを開きます',
  gH:'初回起動・3ステップ',g1h:'顧客ファイルを作成',g1p:'入力済みの例の顧客（架空・例と表示）で作成ツールを開き、使い方を確認できます。',g1b:'例を開く',g2h:'フォームの横で結果を確認',g2p:'「プランを計算」を押すと、合計・航空会社・予算・日付入りチェックリストが右側に表示されます（スマホではフォームの下）。最初の計算で顧客ファイルが履歴に保存され、再計算するとこのファイルが更新されます。「新しいファイルとして保存」で別案を残せます。',g3h:'ダイレクトリンク',g3p:'ツール、国別・航空会社ページ、公式情報源（USDA APHIS、VEHCS、CDC、EU など）を下の「ツール」にまとめています。',g3b:'リンクへ移動',next:'次へ',prev:'戻る',done:'完了',skip:'スキップ',step:'ステップ {n} / 3',replay:'3ステップガイドをもう一度見る',
  exH:'例 — 架空の顧客',exP:'この顧客は架空で、ツールを試すためのものです。実際の顧客情報に置き換えてください。最初の「プランを計算」で顧客ファイルが履歴に保存され、以降の計算ではそのファイルが更新されます。',exPet:'Max（例）'},
 it:{tools:'I nostri strumenti',planner:'Pianificatore di viaggio',file:'Generatore di pratica cliente',titer:'Calcolo titolazione antirabbica',crate:'Calcolo trasportino IATA',pass:'Passaporto animale',cmp:'Confronto compagnie aeree',countries:'Pagine paese',airlines:'Pagine compagnie',src:'Fonti ufficiali',srcPet:'Viaggiare con animali (export dagli USA, import negli USA)',srcVehcs:'VEHCS (certificati sanitari elettronici)',srcForm:'Dog Import Form (modulo online)',srcHelp:'Istruzioni del Dog Import Form',srcDogs:'Portare un cane negli USA',srcEu:'Entrare nell’UE con un animale da un paese terzo',ext:'apre il sito ufficiale',
  gH:'Primo avvio · 3 passaggi',g1h:'Crea una pratica cliente',g1p:'Apri il generatore con un cliente di esempio già compilato (fittizio, segnalato come esempio) per vedere come funziona.',g1b:'Apri l’esempio',g2h:'Leggi il risultato accanto al modulo',g2p:'Dopo « Calcola il mio piano », totale, compagnie, budget e checklist datata compaiono a destra (sotto il modulo su mobile). Il primo calcolo salva una pratica nel tuo storico; un nuovo calcolo aggiorna questa pratica, e «Salva come nuovo fascicolo» conserva una variante.',g3h:'I tuoi link diretti',g3p:'Strumenti, pagine paese e compagnie, fonti ufficiali (USDA APHIS, VEHCS, CDC, UE…): tutto raccolto in « I tuoi strumenti » più sotto.',g3b:'Vai ai link',next:'Avanti',prev:'Indietro',done:'Fatto',skip:'Salta',step:'Passaggio {n} di 3',replay:'Rivedi la guida in 3 passaggi',
  exH:'Esempio — cliente fittizio',exP:'Questo cliente è immaginario, solo per scoprire lo strumento. Sostituiscilo con i dati del tuo cliente. Il primo « Calcola il mio piano » salva una pratica nel tuo storico; i calcoli successivi la aggiornano.',exPet:'Max (esempio)'}
};
var T=TX[L]||TX.en;
/* Official sources: URLs already used and checked on our own pages (USDA, CDC, EU, national authorities). */
var SRC=[
 ['USDA APHIS',T.srcPet,'https://www.aphis.usda.gov/pet-travel'],
 ['USDA APHIS',T.srcVehcs,'https://www.aphis.usda.gov/pet-travel/vehcs'],
 ['CDC',T.srcForm,'https://survey.1cdp.cdc.gov/?form=556bcb90-1bca-4b01-8094-ad22a7169c32'],
 ['CDC',T.srcHelp,'https://www.cdc.gov/importation/dogs/dog-import-form-instructions.html'],
 ['CDC',T.srcDogs,'https://www.cdc.gov/importation/dogs/index.html'],
 ['EU',T.srcEu,'https://food.ec.europa.eu/animals/live-animal-movements/dogs-cats-and-ferrets/bringing-pet-eu-non-eu-country_en'],
 ['GB','GOV.UK','https://www.gov.uk/bring-pet-to-great-britain'],
 ['CA','CFIA','https://inspection.canada.ca/en/importing-food-plants-animals/pets'],
 ['MX','SENASICA','https://www.gob.mx/senasica'],
 ['JP','MAFF AQS','https://www.maff.go.jp/aqs/english/animal/dog/import-other.html'],
 ['KR','APQA','https://www.apqa.go.kr/english/html/Animal_livestock/02AnimalLivestock_007-8.jsp'],
 ['AU','DAFF','https://www.agriculture.gov.au/biosecurity-trade/cats-dogs'],
 ['PH','BAI','https://www.bai.gov.ph/Stakeholders/NewPetImport'],
 ['IN','AQCS','https://aqcsindia.gov.in/Home/ImportPetUnderBaggage'],
 ['TH','DLD','http://aqs-suvarn-dld.go.th/wp/en/import-en/importation-of-pet-dog-and-cat/'],
 ['IT','Ministero della Salute','https://www.salute.gov.it/new/it/tema/animali-daffezione/viaggio-verso-litalia/'],
 ['US-HI','Hawaii DOA','https://dab.hawaii.gov/ai/aqs/aqs-info/']
];
var ISO={australia:'AU',canada:'CA',france:'FR',germany:'DE',india:'IN',italy:'IT',japan:'JP',mexico:'MX',philippines:'PH','south-korea':'KR',spain:'ES',thailand:'TH',uk:'GB',usa:'US'};
var DN=null;try{DN=new Intl.DisplayNames([L==='en'?'en':L],{type:'region'});}catch(e){}
function cname(c){if(c==='US-HI')return 'Hawaii';try{return DN?DN.of(c):c;}catch(e){return c;}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){return null;}}
/* ---- usage pings: only when the server said usage_tracking (cached in pd_plan.u); never throws ---- */
function usage(f){
  try{var p=JSON.parse(ls('pd_plan')||'null');if(!p||p.u!==1)return;
    var c=(window.PetDesk&&window.PetDesk.call)||(window.PCCDesk&&window.PCCDesk.call);if(!c)return;
    var r=c('usage',{feature:f});if(r&&r.catch)r.catch(function(){});}catch(e){}
}
function usageDaily(){var k='pd_usage_day',t=new Date().toISOString().slice(0,10);if(ls(k)!==t){ls(k,t);usage('login');}}
/* ---- 1) direct links block on /pro/desk/ ---- */
function linksBlock(){
  var ul=d.querySelector('.pd-tools');if(!ul||ul.getAttribute('data-pro-links'))return;
  ul.setAttribute('data-pro-links','1');var card=ul.closest('.pd-card');card.id=card.id||'pd-links';
  var have={};[].forEach.call(ul.querySelectorAll('a[href]'),function(a){have[a.getAttribute('href').replace(/^\/(fr|es|de|ja|it)\//,'/')]=1;});
  var tools=[['planner','planner/','planner'],['file','pro/desk/client-file/','client_file'],['titer','titer-calculator/','titer'],['crate','crate-calculator/','crate'],['cmp','airlines/compare/','comparator'],['pass','passport/','passport']];
  var add='';tools.forEach(function(x){if(have['/'+x[1]])return;add+='<li><a href="'+B+x[1]+'" data-use="'+x[2]+'">'+esc(T[x[0]])+'</a></li>';});
  ul.insertAdjacentHTML('beforeend',add);
  [].forEach.call(ul.querySelectorAll('a[href*="airlines/compare/"]'),function(a){a.setAttribute('data-use','comparator');});
  var pre=L==='en'?'/':'/'+L+'/';
  var cs=(DATA.c[L]||[]).map(function(s){return [cname(ISO[s]),pre+'countries/'+s+'.html'];}).sort(function(a,b){return a[0].localeCompare(b[0],L);});
  var as=(DATA.a[L]||[]).map(function(s){return [DATA.n[s]||s,pre+'airlines/'+s+'.html'];}).sort(function(a,b){return a[0].localeCompare(b[0],'en');});
  function grid(list){return '<ul class="pdx-grid">'+list.map(function(x){return '<li><a href="'+x[1]+'">'+esc(x[0])+'</a></li>';}).join('')+'</ul>';}
  var src='<ul class="pdx-src">'+SRC.map(function(x){var who=/^[A-Z]{2}(-HI)?$/.test(x[0])?cname(x[0])+' — '+x[1]:x[0]+' — '+x[1];
    return '<li><a href="'+x[2]+'" target="_blank" rel="noopener" title="'+esc(T.ext)+'">'+esc(who)+'</a></li>';}).join('')+'</ul>';
  ul.insertAdjacentHTML('beforebegin','<h3 class="pdx-h3">'+esc(T.tools)+'</h3>');
  ul.insertAdjacentHTML('afterend',
    '<details class="pdx-det"><summary>'+esc(T.countries)+' ('+cs.length+')</summary>'+grid(cs)+'</details>'+
    '<details class="pdx-det"><summary>'+esc(T.airlines)+' ('+as.length+')</summary>'+grid(as)+'</details>'+
    '<h3 class="pdx-h3">'+esc(T.src)+'</h3>'+src+
    '<p class="pdx-replay"><button type="button" class="pdx-link" id="pdx-replay">'+esc(T.replay)+'</button></p>');
  card.addEventListener('click',function(e){var a=e.target.closest('a[data-use]');if(a)usage(a.getAttribute('data-use'));else if(e.target.closest('a[href]'))usage('links');});
  var rp=d.getElementById('pdx-replay');if(rp)rp.addEventListener('click',function(){ls('pd_guide_v1',null);guide(true);});
}
/* ---- 2) guided first launch (3 steps) ---- */
var GS=0;
function guide(force){
  var app=d.getElementById('pd-app');if(!app||app.hidden)return;
  if(!force&&ls('pd_guide_v1'))return;
  var g=d.getElementById('pdx-guide');
  if(!g){g=d.createElement('section');g.id='pdx-guide';g.className='pd-card pdx-guide';g.setAttribute('aria-labelledby','pdx-guide-h');app.insertBefore(g,app.firstChild);}
  GS=0;draw();if(force)g.scrollIntoView({block:'start',behavior:'smooth'});
}
function draw(){
  var g=d.getElementById('pdx-guide');if(!g)return;var n=GS+1;
  var body=[[T.g1h,T.g1p,'<a class="pdx-btn" href="client-file/?example=1" data-use="example">'+esc(T.g1b)+'</a>'],[T.g2h,T.g2p,''],[T.g3h,T.g3p,'<a class="pdx-btn" href="#pd-links">'+esc(T.g3b)+'</a>']][GS];
  g.innerHTML='<p class="pdx-kick" id="pdx-guide-h">'+esc(T.gH)+'</p><ol class="pdx-dots" aria-hidden="true">'+[1,2,3].map(function(i){return '<li'+(i===n?' class="is-on"':'')+'>'+i+'</li>';}).join('')+'</ol>'+
    '<p class="pdx-step">'+esc(T.step.replace('{n}',n))+'</p><h2 class="pd-h2">'+esc(body[0])+'</h2><p class="pd-lead">'+esc(body[1])+'</p>'+(body[2]?'<p>'+body[2]+'</p>':'')+
    '<p class="pdx-nav">'+(GS>0?'<button type="button" class="pdx-link" data-g="prev">'+esc(T.prev)+'</button>':'<button type="button" class="pdx-link" data-g="skip">'+esc(T.skip)+'</button>')+
    '<button type="button" class="pdx-btn" data-g="'+(GS<2?'next':'done')+'">'+esc(GS<2?T.next:T.done)+'</button></p>';
}
d.addEventListener('click',function(e){
  var b=e.target.closest('#pdx-guide [data-g]');
  if(b){var a=b.getAttribute('data-g');if(a==='next'){GS=Math.min(2,GS+1);draw();}else if(a==='prev'){GS=Math.max(0,GS-1);draw();}else{ls('pd_guide_v1','1');if(a==='done')usage('guide');var g=d.getElementById('pdx-guide');if(g)g.remove();}return;}
  var x=e.target.closest('#pdx-guide a[data-use="example"]');if(x){ls('pd_guide_v1','1');usage('example');}
  var h=e.target.closest('#pdx-guide a[href="#pd-links"]');if(h){e.preventDefault();var c=d.getElementById('pd-links');if(c)c.scrollIntoView({block:'start',behavior:'smooth'});}
});
function css(){
  var s=d.createElement('style');s.id='pdx-css';
  s.textContent='.pdx-h3{margin:14px 0 6px;font-size:.95rem;color:#f0d58c;letter-spacing:.03em}'+
  '.pdx-det{margin:8px 0;border:1px solid rgba(217,183,101,.35);border-radius:8px;padding:6px 10px}.pdx-det summary{cursor:pointer;font-weight:700;color:#f5ecd6}'+
  '.pdx-grid{list-style:none;margin:8px 0 2px;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:4px 12px}.pdx-grid a,.pdx-src a{overflow-wrap:anywhere}'+
  '.pdx-src{margin:4px 0;padding-left:18px;line-height:1.55}.pdx-replay{margin:12px 0 0}'+
  '.pdx-link{background:none;border:0;padding:4px 0;color:#f0d58c;text-decoration:underline;cursor:pointer;font:inherit}'+
  '.pdx-btn{display:inline-block;background:#d9b765;color:#050d26;border:0;border-radius:999px;padding:8px 16px;font-weight:800;text-decoration:none;cursor:pointer;font:inherit;font-weight:800}.pdx-btn:hover{background:#f0d58c;color:#050d26}'+
  '.pdx-guide{border:2px solid #d9b765!important}.pdx-kick{margin:0;font-size:.8rem;letter-spacing:.06em;text-transform:uppercase;color:#f0d58c;font-weight:800}'+
  '.pdx-dots{list-style:none;display:flex;gap:6px;padding:0;margin:8px 0 2px}.pdx-dots li{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:.75rem;border:1px solid #d9b765;color:#d9b765}.pdx-dots li.is-on{background:#d9b765;color:#050d26;font-weight:800}'+
  '.pdx-step{margin:2px 0;font-size:.82rem;opacity:.85}.pdx-nav{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:10px}'+
  '.pdx-example{margin:0 0 12px;padding:10px 12px;border:2px dashed #d9b765;border-radius:10px;background:rgba(217,183,101,.12);color:#f5ecd6}.pdx-example b{display:block;color:#f0d58c;letter-spacing:.03em;text-transform:uppercase;font-size:.85rem}.pdx-example span{font-size:.9rem;line-height:1.35}';
  (d.head||d.documentElement).appendChild(s);
}
/* ---- 3) example client on client-file/?example=1 (fictional, labelled) ---- */
function example(){
  if(!/[?&]example=1\b/.test(location.search)||/[?&]ref=/.test(location.search))return;
  function setv(id,v){var e=d.getElementById(id);if(!e)return false;if(e.tagName==='SELECT'&&![].some.call(e.options,function(o){return o.value===v;}))return false;e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true;}
  function run(){
    var dt=new Date(Date.now()+60*864e5).toISOString().slice(0,10);
    setv('gen-from','US');setv('gen-dep','JFK');setv('gen-to','FR');setv('gen-petname',T.exPet);setv('gen-date',dt);
    var dog=d.querySelector('input[name="gen-pet"][value="dog"]');if(dog&&!dog.checked){dog.checked=true;dog.dispatchEvent(new Event('change',{bubbles:true}));}
    var w=d.getElementById('gen-wizard');
    if(w&&!d.getElementById('pdx-example')){w.insertAdjacentHTML('beforebegin','<div class="pdx-example" id="pdx-example" role="note"><b>'+esc(T.exH)+'</b><span>'+esc(T.exP)+'</span></div>');}
    try{if(window.PCCDesk&&window.PCCDesk.renderAirlines)window.PCCDesk.renderAirlines();}catch(e){}
  }
  if(window.PCCDeskReady)run();else d.addEventListener('pccdesk-ready',run,{once:true});
}
/* first Desk sign-in on this device: the ppc-cookie.js loader ran before the plan was known, so load the Pro bar now */
function proBar(){try{var p=JSON.parse(ls('pd_plan')||'null');if(!p||p.plan!=='pro'||d.getElementById('ppc-pro-bar')||d.querySelector('script[src*="ppc-pro.js"]'))return;
  d.documentElement.classList.add('ppc-pro');var s=d.createElement('script');s.src='/assets/js/ppc-pro.js?v=20261216pro2';s.async=true;(d.head||d.documentElement).appendChild(s);}catch(e){}}
function start(){
  css();
  var desk=!!d.querySelector('.pd-tools');
  if(desk){
    var app=d.getElementById('pd-app');
    var go=function(){if(app&&!app.hidden){proBar();linksBlock();guide(false);usageDaily();usage('desk');return true;}return false;};
    if(!go()&&app&&window.MutationObserver){var mo=new MutationObserver(function(){if(go())mo.disconnect();});mo.observe(app,{attributes:true,attributeFilter:['hidden']});}
  }else{
    example();
    var once=function(){usageDaily();usage('client_file');};
    if(window.PCCDeskReady)once();else d.addEventListener('pccdesk-ready',once,{once:true});
  }
}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start);else start();
})();
