/* Pet Desk Pro · flight list on Ignav (01/01/2027, Marc 08:26 KST). Draft, not published.
   Source: the "pro-fares" answer. New backend: flights[] (Ignav first, every airline, SerpApi only as fallback).
   Old backend (not yet redeployed): per_airline from SerpApi, shown as before-compatible rows (dates, stops count).
   Order: nonstop first, then flights with stops; each group by ticket price ascending.
   First 8 rows visible, "See the X others" button. Filters: "Nonstop only", "Cabin / Hold allowed".
   Booking: Aviasales only, affiliate marker kept (exact ticket when the backend gives it, else general search). */
(function(){
'use strict';
var DL=document.documentElement.getAttribute('data-desk-lang')||'en';
var L={
 en:{noTimes:'times not provided',depFrom:"departure {a}",arrAt:"arrival {a}",h:'Flights for your dates',book:'Book with {a}',more:'See the {n} others',less:'Show fewer flights',direct:'Nonstop only',pet:'Cabin / Hold allowed',unverified:'not verified',out:'Outbound',ret:'Return',nonstop:'Nonstop',stop:'{n} stop',stops:'{n} stops',via:'via {v}',cabin:'Cabin',hold:'Hold',sd:'Assistance dog',sdCheck:'Assistance dog: to be confirmed',none:'No flight matches these filters.',src:'Prices in {cur}, round trip, 1 adult. Source: {s}.',ignav:'Ignav',serp:'Google Flights (SerpApi), backup',checked:'checked {d}',filters:'Flight filters',list:'Flight list',count:'{n} flights',test:'TEST DATA: extra rows added only for this preview, not real fares'},
 fr:{noTimes:'horaires non fournis',depFrom:"départ {a}",arrAt:"arrivée {a}",h:'Vols à vos dates',book:'Réserver chez {a}',more:'Voir les {n} autres',less:'Afficher moins de vols',direct:'Direct uniquement',pet:'Cabine / Soute autorisée',unverified:'non vérifié',out:'Aller',ret:'Retour',nonstop:'Direct',stop:'{n} escale',stops:'{n} escales',via:'via {v}',cabin:'Cabine',hold:'Soute',sd:'Chien d’assistance',sdCheck:'Chien d’assistance : à vérifier',none:'Aucun vol ne correspond à ces filtres.',src:'Prix en {cur}, aller-retour, 1 adulte. Source : {s}.',ignav:'Ignav',serp:'Google Flights (SerpApi), secours',checked:'relevé le {d}',filters:'Filtres des vols',list:'Liste des vols',count:'{n} vols',test:'DONNÉES DE TEST : lignes ajoutées uniquement pour cet aperçu, pas des tarifs réels'},
 es:{noTimes:'horarios no facilitados',depFrom:"salida {a}",arrAt:"llegada {a}",h:'Vuelos en sus fechas',book:'Reservar con {a}',more:'Ver los otros {n}',less:'Mostrar menos vuelos',direct:'Solo directos',pet:'Cabina / Bodega permitida',unverified:'no verificado',out:'Ida',ret:'Vuelta',nonstop:'Directo',stop:'{n} escala',stops:'{n} escalas',via:'vía {v}',cabin:'Cabina',hold:'Bodega',sd:'Perro de asistencia',sdCheck:'Perro de asistencia: por confirmar',none:'Ningún vuelo coincide con estos filtros.',src:'Precios en {cur}, ida y vuelta, 1 adulto. Fuente: {s}.',ignav:'Ignav',serp:'Google Flights (SerpApi), respaldo',checked:'consultado el {d}',filters:'Filtros de vuelos',list:'Lista de vuelos',count:'{n} vuelos'},
 de:{noTimes:'Flugzeiten nicht angegeben',depFrom:"Abflug {a}",arrAt:"Ankunft {a}",h:'Flüge zu Ihren Daten',book:'Bei {a} buchen',more:'Die {n} weiteren anzeigen',less:'Weniger Flüge anzeigen',direct:'Nur Direktflüge',pet:'Kabine / Frachtraum erlaubt',unverified:'nicht geprüft',out:'Hinflug',ret:'Rückflug',nonstop:'Direkt',stop:'{n} Zwischenstopp',stops:'{n} Zwischenstopps',via:'über {v}',cabin:'Kabine',hold:'Frachtraum',sd:'Assistenzhund',sdCheck:'Assistenzhund: zu prüfen',none:'Kein Flug entspricht diesen Filtern.',src:'Preise in {cur}, Hin- und Rückflug, 1 Erwachsener. Quelle: {s}.',ignav:'Ignav',serp:'Google Flights (SerpApi), Ersatz',checked:'abgerufen am {d}',filters:'Flugfilter',list:'Flugliste',count:'{n} Flüge'},
 it:{noTimes:'orari non forniti',depFrom:"partenza {a}",arrAt:"arrivo {a}",h:'Voli nelle sue date',book:'Prenota con {a}',more:'Vedi gli altri {n}',less:'Mostra meno voli',direct:'Solo diretti',pet:'Cabina / Stiva consentita',unverified:'non verificato',out:'Andata',ret:'Ritorno',nonstop:'Diretto',stop:'{n} scalo',stops:'{n} scali',via:'via {v}',cabin:'Cabina',hold:'Stiva',sd:'Cane da assistenza',sdCheck:'Cane da assistenza: da verificare',none:'Nessun volo corrisponde a questi filtri.',src:'Prezzi in {cur}, andata e ritorno, 1 adulto. Fonte: {s}.',ignav:'Ignav',serp:'Google Flights (SerpApi), riserva',checked:'rilevato il {d}',filters:'Filtri dei voli',list:'Elenco dei voli',count:'{n} voli'},
 ja:{noTimes:'時刻情報なし',depFrom:"{a}発",arrAt:"{a}着",h:'ご指定日のフライト',book:'{a}で予約',more:'他の{n}件を見る',less:'表示を減らす',direct:'直行便のみ',pet:'機内 / 貨物室 可',unverified:'未確認',out:'往路',ret:'復路',nonstop:'直行便',stop:'乗り継ぎ{n}回',stops:'乗り継ぎ{n}回',via:'{v}経由',cabin:'機内',hold:'貨物室',sd:'補助犬',sdCheck:'補助犬：要確認',none:'この条件に合うフライトはありません。',src:'料金は{cur}、往復、大人1名。出典：{s}。',ignav:'Ignav',serp:'Google Flights（SerpApi）、予備',checked:'{d}時点',filters:'フライトの絞り込み',list:'フライト一覧',count:'{n}件'},
 ko:{noTimes:'시간 정보 없음',depFrom:"{a} 출발",arrAt:"{a} 도착",h:'선택한 날짜의 항공편',book:'{a}에서 예약',more:'나머지 {n}개 보기',less:'접기',direct:'직항만',pet:'기내 / 화물칸 허용',unverified:'미확인',out:'가는 편',ret:'오는 편',nonstop:'직항',stop:'경유 {n}회',stops:'경유 {n}회',via:'{v} 경유',cabin:'기내',hold:'화물칸',sd:'보조견',sdCheck:'보조견: 확인 필요',none:'조건에 맞는 항공편이 없습니다.',src:'{cur} 기준 왕복 요금, 성인 1명. 출처: {s}.',ignav:'Ignav',serp:'Google Flights(SerpApi), 예비',checked:'{d} 조회',filters:'항공편 필터',list:'항공편 목록',count:'항공편 {n}개'}
};
var T=L[DL]||L.en;
var LOC={en:'en-US',fr:'fr-FR',es:'es-ES',de:'de-DE',it:'it-IT',ja:'ja-JP',ko:'ko-KR'}[DL]||'en-US';
var LIMIT=8;
var ST={expanded:false,direct:false,pet:false,key:''};
function t(k,v){var s=T[k]||L.en[k]||k;if(v)Object.keys(v).forEach(function(x){s=s.split('{'+x+'}').join(v[x]);});return s;}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function brand(s){return '<span translate="no">'+esc(s)+'</span>';}
function hm(iso){var m=/T(\d{2}):(\d{2})/.exec(String(iso||''));return m?m[1]+':'+m[2]:'';}
function dm(iso){var d=String(iso||'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return '';var x=new Date(d+'T12:00:00Z');return isNaN(x)?d:x.toLocaleDateString(LOC,{day:'numeric',month:'short',timeZone:'UTC'});}
function money(n,cur){cur=cur||'USD';if(window.PCCPriceFormat)return window.PCCPriceFormat(n,DL,cur);try{return new Intl.NumberFormat(LOC,{style:'currency',currency:cur,currencyDisplay:'narrowSymbol',maximumFractionDigits:0}).format(Math.round(n));}catch(e){return Math.round(n)+' '+cur;}}
function generalSearch(){
  var c=window.PCCDeskFlightCtx?window.PCCDeskFlightCtx():null;if(!c||!c.dep||!c.arr||!c.date)return '';
  var dd=function(s){return s.slice(8,10)+s.slice(5,7);};
  var p='/search/'+c.dep+dd(c.date)+c.arr+(c.retdate?dd(c.retdate):'')+'1';
  return 'https://tp.media/r?marker=793434&p=4114&u='+encodeURIComponent('https://www.aviasales.com'+p)+'&campaign_id=100&trs=588802';
}
function safeAviasales(u){
  if(typeof u!=='string'||!u)return '';
  try{var x=new URL(u);if(x.protocol!=='https:')return '';
    if(x.hostname==='tp.media'&&x.pathname==='/r'){var inner=new URL(x.searchParams.get('u')||'');if(!/(^|\.)aviasales\.com$/.test(inner.hostname))return '';
      if(x.searchParams.get('marker')!=='793434'){x.searchParams.set('marker','793434');}return x.toString();}
    if(/(^|\.)aviasales\.com$/.test(x.hostname))return 'https://tp.media/r?marker=793434&p=4114&u='+encodeURIComponent(x.toString())+'&campaign_id=100&trs=588802';
  }catch(e){}
  return '';
}
/* rows from the backend answer */
function rowsOf(FJ){
  if(!FJ)return {rows:[],source:''};
  if(Array.isArray(FJ.flights))return {rows:FJ.flights.filter(function(f){return f&&f.price>0;}),source:FJ.source||''};
  /* old backend: SerpApi per_airline (one fare per airline, dates and stops only) */
  var per=FJ.per_airline||{},rows=[];
  Object.keys(per).forEach(function(s){var f=per[s];if(!f||!(f.price>0))return;var st=typeof f.transfers==='number'?f.transfers:null;
    rows.push({airline_iata:f.airline_iata||'',airline_slug:f.airline_slug||s,airline_name:f.airline_name||s,pcc_page:true,price:f.price,currency:f.currency||'USD',
      nonstop:st===0,stops_max:st,legacy:true,outbound:{from:f.origin_airport||'',to:f.destination_airport||'',depart_local:f.departure_at||'',arrive_local:'',stops:st,via:[]},
      inbound:f.return_at?{from:f.destination_airport||'',to:f.origin_airport||'',depart_local:f.return_at||'',arrive_local:'',stops:st,via:[]}:null,
      booking_url:safeAviasales(f.link||''),source:FJ.source||''});});
  return {rows:rows,source:FJ.source||'Google Flights (SerpApi)'};
}
/* 01/01/2027 (Marc): assistance-dog badge on every Pro flight row, all modes; service mode shows Virgin only when it accepts assistance dogs. */
var SDF=null;
function sdRec(slug){return SDF&&slug?SDF[slug]:null;}
function deskService(){var m=document.getElementById('gen-mode');return !!(m&&m.value==='service');}
function sdChip(f){
  var r=sdRec(f.airline_slug);if(!SDF)return '';
  if(!r)return '';
  if(r.ceased_operations||r.accepts_service_dogs===false)return '';
  if(r.status==='verified'&&r.accepts_service_dogs===true)return '<span class="pdf-chip pdf-sd-badge" data-sd="yes">'+esc(t('sd'))+'</span>';
  if(r.status!=='verified')return '<span class="pdf-chip pdf-sd-badge pdf-sd-check" data-sd="check">'+esc(t('sdCheck'))+'</span>';
  return '';
}
try{fetch('/assets/data/pcc-service-dogs.json?v=20270102ana1').then(function(r){return r.ok?r.json():null;}).then(function(j){if(!j||!Array.isArray(j.airlines))return;SDF={};j.airlines.forEach(function(a){SDF[a.slug]=a;});render();}).catch(function(){});}catch(e){}
function policy(f){
  var c=window.PCCDeskFlightCtx?window.PCCDeskFlightCtx():null;
  if(!f.airline_slug||!c||!c.policy)return {verified:false,allowed:false};
  var p=null;try{p=c.policy(f.airline_slug);}catch(e){p=null;}
  if(f.airline_slug==='spirit'||f.airline_iata==='NK')return {verified:true,allowed:false,refused:true};
  if(f.pet_suspended===true||f.airline_iata==='VS'){if(!(deskService()&&sdRec('virgin-atlantic')&&sdRec('virgin-atlantic').accepts_service_dogs===true))return {verified:true,allowed:false,refused:true};}
  if(deskService()){var sdx=sdRec(f.airline_slug);if(!sdx)return p||{verified:false,allowed:false};if(sdx.ceased_operations||sdx.accepts_service_dogs===false)return {verified:true,allowed:false,refused:true};if(sdx.status==='non_verifie')return {verified:false,allowed:false,refused:false,service:true};return {verified:true,allowed:true,refused:false,cabin:'yes',hold:'no',service:true};}
  return p||{verified:false,allowed:false};
}
function stopsTxt(leg){
  if(!leg)return '';
  var n=typeof leg.stops==='number'?leg.stops:null;
  if(n==null)return esc(t('noTimes'));
  if(n===0)return esc(t('nonstop'));
  var s=esc(t(n===1?'stop':'stops',{n:n}));
  var via=(leg.via||[]).filter(Boolean);
  if(via.length)s+=' · '+esc(t('via',{v:''})).replace(/\s+$/,'')+' '+via.map(function(v){return brand(v);}).join(', ');
  else s+=' · '+esc(t('noTimes'));
  return s;
}
function legHtml(label,leg,airportsToo){
  leg=leg||{};
  var missing='<span class="pdf-missing">'+esc(t('noTimes'))+'</span>';
  var d1=hm(leg.depart_local),a1=hm(leg.arrive_local);
  var times=d1&&a1?(brand(d1)+' → '+brand(a1)+(String(leg.arrive_local).slice(0,10)>String(leg.depart_local).slice(0,10)?' <small>+'+Math.round((Date.parse(String(leg.arrive_local).slice(0,10)) - Date.parse(String(leg.depart_local).slice(0,10)))/86400000)+'</small>':'')):'';
  var route=(leg.from&&leg.to)?brand(leg.from)+' → '+brand(leg.to):'';
  var stopMissing=typeof leg.stops!=='number'||(leg.stops>0&&!(leg.via||[]).filter(Boolean).length);
  var incomplete=!times||!(leg.from&&leg.to)||stopMissing;
  return '<div class="pdf-leg'+(incomplete?' pdf-incomplete':'')+'"><span class="pdf-leg-l">'+esc(label)+'</span><span class="pdf-leg-c">'+
    '<span class="pdf-leg-d">'+esc(dm(leg.depart_local))+'</span>'+
    ' <span class="pdf-leg-t">'+(times||missing)+'</span>'+(route?' <span class="pdf-leg-r">'+route+'</span>':'')+
    ' <span class="pdf-leg-s">'+(stopMissing?'<span class="pdf-missing">'+stopsTxt(leg)+'</span>':stopsTxt(leg))+'</span></span></div>';
}
function bookLabel(name){
  var parts=String(t('book')).split('{a}');
  /* keep a visible space next to the airline name (some site styles trim whitespace around inline spans) */
  var before=parts[0], after=parts[1]||'';
  if(before&&/\s$/.test(before))before=before.replace(/\s+$/,'\u00a0');
  if(after&&/^\s/.test(after))after=after.replace(/^\s+/,'\u00a0');
  if(before&&!/[\s\u00a0]$/.test(before)&&DL!=='ja'&&DL!=='ko')before+='\u00a0';
  if(after&&!/^[\s\u00a0]/.test(after)&&DL!=='ja'&&DL!=='ko')after='\u00a0'+after;
  return esc(before)+brand(name)+esc(after);
}
function airportLabel(k,a){return esc(t(k)).replace('{a}',brand(a));}
function nearbyHtml(f,c){
  if(!c||!f.outbound)return '';
  var o=f.outbound,h='';
  var city={NYC:['JFK','EWR','LGA'],PAR:['CDG','ORY','BVA']};
  if(o.from&&c.dep&&o.from!==c.dep&&!(city[c.dep]&&city[c.dep].indexOf(o.from)>-1))
    h+='<span class="pdf-chip pdf-nearby">'+airportLabel('depFrom',o.from)+'</span>';
  if(o.to&&c.arr&&o.to!==c.arr&&!(city[c.arr]&&city[c.arr].indexOf(o.to)>-1))
    h+='<span class="pdf-chip pdf-nearby">'+airportLabel('arrAt',o.to)+'</span>';
  return h;
}
function namesOf(f,c){
  var name=f.airline_name||f.airline_iata;
  if(f.airline_slug&&c&&c.airlineName&&(!f.airline_name||f.airline_name===f.airline_iata)){try{name=c.airlineName(f.airline_slug)||name;}catch(e){}}
  var short=String(name);
  if(f.airline_slug&&c&&c.shortName&&!f.test){try{short=c.shortName(f.airline_slug)||short;}catch(e){}}
  if(!f.test)short=short.replace(/\s*\([^)]*\)\s*/g,' ').replace(/\s+(International Air Lines|Airlines|Air Lines|Airways)$/i,'').trim()||String(name);
  else{var m=/^TEST DATA \d+/.exec(short);if(m)short=m[0]+' '+(f.airline_iata||'');}
  return {name:name,short:short};
}
function rowHtml(f){
  var p=policy(f),c=window.PCCDeskFlightCtx?window.PCCDeskFlightCtx():null;
  var names=namesOf(f,c),name=names.name;
  var chips='';
  if(p.refused)return '';
  if(!p.verified)chips='<span class="pdf-chip pdf-unv">'+esc(t('unverified'))+'</span>';
  else{if(p.cabin==='yes')chips+='<span class="pdf-chip">'+esc(t('cabin'))+'</span>';if(p.hold==='yes')chips+='<span class="pdf-chip">'+esc(t('hold'))+'</span>';}
  chips+=sdChip(f);
  var url=safeAviasales(f.booking_url)||generalSearch();
  var h='<li class="pdf-row" data-airline="'+esc(f.airline_iata)+'" data-nonstop="'+(f.nonstop?'1':'0')+'" data-booking="'+(f.booking_exact?'ticket':'search')+'">'+
    '<div class="pdf-air"><b class="pdf-name" translate="no">'+esc(name)+'</b>'+(f.airline_iata?' <span class="pdf-iata" translate="no">'+esc(f.airline_iata)+'</span>':'')+'<span class="pdf-chips">'+chips+'</span>'+nearbyHtml(f,c)+'</div>'+
    '<div class="pdf-legs">'+legHtml(t('out'),f.outbound||{depart_local:f.departure_at||(c&&c.date)||''})+legHtml(t('ret'),f.inbound||{depart_local:f.return_at||(c&&c.retdate)||''})+'</div>'+
    '<div class="pdf-price"><b>'+esc(money(f.price,f.currency))+'</b></div>'+
    '<div class="pdf-book">'+(url?'<a class="pdf-cta" href="'+esc(url)+'" target="_blank" rel="noopener sponsored">'+'<span class="pdf-book-full">'+bookLabel(name)+'</span><span class="pdf-book-mobile">'+bookLabel(names.short)+'</span>'+'</a>':'')+'</div>'+
    '</li>';
  return h;
}
function sortRows(rows){
  return rows.slice().sort(function(a,b){var an=a.nonstop?0:1,bn=b.nonstop?0:1;return an-bn||a.price-b.price||(a.stops_max||0)-(b.stops_max||0)||String(a.airline_name||'').localeCompare(String(b.airline_name||''));});
}
function render(){
  var host=document.getElementById('gen-flights');if(!host)return;
  var D=window.PCCDeskFlightsData;if(!D||!D.pro){host.innerHTML='';host.hidden=true;return;}
  var R=rowsOf(D.FJ);
  /* 01/01/2027 09:05 (Marc): airlines refusing pets on this route are removed entirely, before counting and paging. */
  var all=sortRows(R.rows.filter(function(f){return !policy(f).refused;}));
  host.hidden=false;
  var key=(D.key||'');if(ST.key!==key){ST.key=key;ST.expanded=false;ST.direct=false;ST.pet=false;}
  var list=all.filter(function(f){if(ST.direct&&!f.nonstop)return false;if(ST.pet){var p=policy(f);if(p.refused||!p.verified||!p.allowed)return false;}return true;});
  var shown=ST.expanded?list:list.slice(0,LIMIT),rest=list.length-shown.length;
  var srcName=/ignav/i.test(R.source)?t('ignav'):t('serp');
  if(all.some(function(f){return f.source==='Aviasales';}))srcName+=' + Aviasales';
  var cur=(all[0]&&all[0].currency)||'USD';
  var when=D.FJ&&(D.FJ.fetched_at||D.FJ.checked_at);
  var isTest=!!(D.FJ&&D.FJ.test_data)||all.some(function(f){return f.test===true;});
  var h=(isTest?'<p class="pdf-test">'+esc(t('test'))+'</p>':'')+'<div class="pdf" role="region" aria-label="'+esc(t('list'))+'">'+
    '<div class="pdf-head"><h3 class="pdf-h">'+esc(t('h'))+'</h3><span class="pdf-count">'+esc(t('count',{n:list.length}))+'</span></div>'+
    '<div class="pdf-filters" role="group" aria-label="'+esc(t('filters'))+'">'+
      '<button type="button" class="pdf-filter" data-f="direct" aria-pressed="'+(ST.direct?'true':'false')+'">'+esc(t('direct'))+'</button>'+
      '<button type="button" class="pdf-filter" data-f="pet" aria-pressed="'+(ST.pet?'true':'false')+'">'+esc(t('pet'))+'</button>'+
    '</div>';
  if(!list.length)h+='<p class="pdf-none">'+esc(t('none'))+'</p>';
  else h+='<ol class="pdf-list" start="1">'+shown.map(rowHtml).join('')+'</ol>';
  if(rest>0)h+='<p class="pdf-morewrap"><button type="button" class="pdf-more" data-more="1" aria-expanded="false">'+esc(t('more',{n:rest}))+'</button></p>';
  else if(ST.expanded&&list.length>LIMIT)h+='<p class="pdf-morewrap"><button type="button" class="pdf-more" data-more="0" aria-expanded="true">'+esc(t('less'))+'</button></p>';
  var srcTxt=esc(t('src',{cur:cur,s:'\u0001'})).split('\u0001');
  h+='<p class="pdf-src">'+srcTxt[0]+brand(srcName)+(srcTxt[1]||'')+(when?' · '+esc(t('checked',{d:dm(String(when).slice(0,10))})):'')+' <span translate="no">Aviasales</span></p>';
  h+='</div>';
  host.innerHTML=h;
  equalButtons();
}
/* Mobile: every booking button gets the same height. */
function equalButtons(){
  var host=document.getElementById('gen-flights');if(!host)return;
  /* Incomplete cards keep the height of comparable complete cards. */
  var cards=[].slice.call(host.querySelectorAll('.pdf-row'));
  cards.forEach(function(x){x.style.minHeight='';});
  cards.filter(function(x){return x.querySelector('.pdf-incomplete');}).forEach(function(x){
    var peers=cards.filter(function(y){return !y.querySelector('.pdf-incomplete')&&y.getAttribute('data-nonstop')===x.getAttribute('data-nonstop')&&!!y.querySelector('.pdf-nearby')===!!x.querySelector('.pdf-nearby');});
    if(!peers.length)peers=cards.filter(function(y){return !y.querySelector('.pdf-incomplete')&&y.getAttribute('data-nonstop')===x.getAttribute('data-nonstop');});
    if(!peers.length)return;
    var hs=peers.map(function(y){return y.getBoundingClientRect().height;}).sort(function(a,b){return a-b;});
    var h=hs[Math.floor(hs.length/2)];
    if(h>x.getBoundingClientRect().height)x.style.minHeight=Math.ceil(h)+'px';
  });
  var b=[].slice.call(host.querySelectorAll('.pdf-cta'));
  b.forEach(function(x){x.style.height='';});
  if(!b.length||!window.matchMedia||!window.matchMedia('(max-width:600px)').matches)return;
  var max=0;b.forEach(function(x){max=Math.max(max,x.getBoundingClientRect().height);});
  if(max>0)b.forEach(function(x){x.style.height=Math.ceil(max)+'px';});
}
window.addEventListener('resize',equalButtons);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(equalButtons);
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('#gen-flights .pdf-filter, #gen-flights .pdf-more');if(!b)return;
  if(b.classList.contains('pdf-filter')){var f=b.getAttribute('data-f');ST[f]=!ST[f];ST.expanded=false;}
  else ST.expanded=b.getAttribute('data-more')==='1';
  render();
  var again=document.querySelector('#gen-flights '+(b.classList.contains('pdf-filter')?'.pdf-filter[data-f="'+b.getAttribute('data-f')+'"]':'.pdf-more'));
  if(again)again.focus();
});
document.addEventListener('pcc-desk-flights',render);
window.PCCDeskFlights={render:render,state:ST,rowsOf:rowsOf,sortRows:sortRows};
if(document.getElementById('gen-flights'))render();
})();
