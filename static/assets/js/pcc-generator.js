/* Pet Desk · Client file generator (Enterprise · Agency) — ONE generator for the whole client file:
   pet → route → airline → dates → result (short answer, itinerary, official fees, dated checklist, recorded fares, sources)
   and the PDF (same order). Replaces the desk "Client passports" form and /pro/desk/print.html (redirects there).
   Rules and dates: PPCPassport.computePassport (same engine as the public Passport tool) on PPC_PASSPORT_DATA.
   Official fees: /assets/data/pcc-fees-rules.json (dated, official sources) + airline official pages.
   Fares: the function's "fares" action (server-side Travelpayouts cache, token never in the browser). */
(function(){
'use strict';
var LOCAL=/^(127\.0\.0\.1|localhost)$/.test(location.hostname);
var API=LOCAL?'/fn/petdesk/':'https://uouccgyeujtmbeeneuwq.supabase.co/functions/v1/petdesk/';
var PUBKEY='sb_publishable_J3NaUoRdx7d5FBDfsFqGFQ__GY9uwYo';
var BASE=document.documentElement.getAttribute('data-site-root')||'/';
var DL=document.documentElement.getAttribute('data-desk-lang')||'en';
var TT=(window.PETDESK_I18N||{})[DL]||{},TE=(window.PETDESK_I18N||{}).en||{};
function t(k,v){var s=TT[k]||TE[k]||k;if(v)Object.keys(v).forEach(function(x){s=s.split('{'+x+'}').join(v[x]);});return s;}
function $(s,r){return (r||document).querySelector(s);}
function $$(s,r){return [].slice.call((r||document).querySelectorAll(s));}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function host(u){return String(u||'').replace(/^https?:\/\//,'').replace(/\/$/,'');}
function src(u,label){return u?'<a class="gen-src" href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(label||t('gen_source'))+'</a><span class="gen-url">'+esc(host(u))+'</span>':'';}
var LOC={en:'en-US',es:'es-ES',fr:'fr-FR',de:'de-DE',it:'it-IT',ja:'ja-JP'}[DL]||'en-US';
function money(n){return '$'+Math.round(n).toLocaleString(LOC);}
function fdate(iso){if(!iso)return '';var d=new Date(iso+'T12:00:00Z');return isNaN(d)?iso:d.toLocaleDateString(LOC,{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});}
function today(){return new Date().toISOString().slice(0,10);}
function days(a,b){return Math.round((Date.parse(a+'T12:00:00Z')-Date.parse(b+'T12:00:00Z'))/86400000);}
var sess={};try{sess=JSON.parse(localStorage.getItem('petdesk')||'{}')||{};}catch(e){}
function call(action,body){body=body||{};body.token=sess.token;if(sess.key)body.license_key=sess.key;
  var h={'content-type':'application/json'};if(!LOCAL){h.apikey=PUBKEY;h.authorization='Bearer '+PUBKEY;}
  return fetch(API+action,{method:'POST',headers:h,body:JSON.stringify(body)}).then(function(r){return r.json().catch(function(){return {};}).then(function(j){j._status=r.status;return j;});}).catch(function(){return {_status:0,error:'network'};});}

var D=window.PPC_PASSPORT_DATA, ENGINE=window.PPCPassport, FEES=null, PLAN_AIR={}, ACC=null;
/* shared planner data (same files as /planner/) */
var OPX=null, APX=null, CMP=null, CAX=null, DPX=null, DRX=null, CLX=null, ZNX=null, CTXP=null, TXT=null;
var F=window.PCCAirlineFilter;
var S={pet:'dog',pet_name:'',client_ref:'',from:'US',dep:'JFK',arr:'CDG',state:'',to:'FR',ret:'1',airline:'',date:'',retdate:'',l1:'en',l2:'es',weight:6,crate:1.5,mode:'cabin',cls:'economy'};
var STEP=1, STEPS=5, GOTO_SCROLL=false;

/* ---------- data ---------- */
function cname(c){var x=CTXP&&(CTXP.countries||CTXP);if(Array.isArray(x)){var m=x.filter(function(y){return y.code===c;})[0];if(m&&m.names)return m.names[DL]||m.names.en;}
  /* 16/12/2026: DO / HI are not in pcc-countries.json -> localised desk-i18n.json name, never the English frame name ("Hawaii (US state)") */
  if(typeof DX!=='undefined'&&DX&&DX.countries&&DX.countries[c]&&DX.countries[c][DL])return DX.countries[c][DL];
  return D.frame.countries[c]?D.frame.countries[c].name:c;}
function countries(){var L=(CTXP&&(CTXP.countries||CTXP))||[];var codes=Array.isArray(L)?L.map(function(y){return y.code;}):Object.keys(D.frame.countries);
  if(codes.indexOf('HI')<0&&D.frame.countries.HI)codes.push('HI');
  if(codes.indexOf('DO')<0&&D.frame.countries.DO)codes.push('DO'); /* Dominican Republic: in desk data, absent from pcc-countries.json */
  codes=codes.filter(function(c){return D.frame.countries[c];});
  return codes.map(function(c){return [c,dxCname(c)];}) /* 15/12/2026: localised names (desk-i18n.json countries) for DO / HI too */.sort(function(a,b){return a[1].localeCompare(b[1],LOC);});}
function airports(){return (APX&&APX.airports)||[];}
function airportById(i){return airports().filter(function(a){return a.iata===i;})[0]||null;}
function originCountryOf(i){var a=airportById(i);if(!a)return null;var o=FEES&&FEES.origins&&FEES.origins[i];if(o&&o.country)return o.country;return a.country&&a.country!=='ZZ'?a.country:null;}
function depLabel(a){return a.iata+' · '+(a.city||a.name||'')+' ('+cname(a.country)+')';}
function fillDep(){var sel=$('#gen-dep'),arr=$('#gen-arr');if(!sel)return;var raw=airports();var list=(window.PCCCompare&&window.PCCCompare.majorAirports?window.PCCCompare.majorAirports(raw):raw).slice().sort(function(a,b){return depLabel(a).localeCompare(depLabel(b),LOC);});
  var opt=function(a,cur){return '<option value="'+esc(a.iata)+'" data-country="'+esc(a.country||'')+'" data-country-name="'+esc(cname(a.country))+'"'+(a.iata===cur?' selected':'')+'>'+esc(depLabel(a))+'</option>';}; /* p13: country for the grouped dropdown */
  sel.innerHTML=list.map(function(a){return opt(a,S.dep);}).join('');
  if(arr)arr.innerHTML='<option value="">—</option>'+list.map(function(a){return opt(a,S.arr);}).join('');} /* 19/12/2026 p4: the Desk arrival select was never filled (0 options) since the P1 pair form */
function setDep(i){if(!airportById(i))return;S.dep=i;var c=originCountryOf(i);S.from=c==='HI'?'US':(c||S.from);var sel=$('#gen-dep');if(sel)sel.value=i;}
function setArr(i){var a=airportById(i);if(!a)return;S.arr=i;var c=a.country&&a.country!=='ZZ'?a.country:S.to;S.to=c;var sel=$('#gen-arr');if(sel)sel.value=i;if($('#gen-to'))$('#gen-to').value=S.to;}
/* desk-i18n.json (15/12/2026): Passport engine rules/traps, entry summaries, airline detail lines and labels in FR/DE/JA/ES/IT.
   Exact-match translation of English data strings; unknown strings stay as they are (never machine-guessed at runtime). */
var DX=null;
function dxNorm(x){return String(x==null?'':x).replace(/\s+/g,' ').trim();}
var DXMAP=null;
function dxMap(){if(DXMAP)return DXMAP;DXMAP={};if(!DX)return DXMAP;
  ['rules','traps'].forEach(function(sec){var o=DX[sec]||{};Object.keys(o).forEach(function(id){var e=o[id];if(e&&e.en)DXMAP[dxNorm(e.en)]=e;});});
  var a=DX.airline||{};Object.keys(a).forEach(function(k){DXMAP[dxNorm(k)]=a[k];});
  return DXMAP;}
function dxTr(n){var m=dxMap(), e=m[dxNorm(n)];return e&&e[DL]?e[DL]:null;}
function dxCarrier(rest){var w=(DX.phrases&&DX.phrases.carrier&&DX.phrases.carrier[DL])||'carrier';var q=dxTr(rest);return w+' '+(q||rest);}
/* a formatDimList output: parts joined by " / ", each either "carrier <part>" or a localised "carrier (mode): ..." */
function dxDims(n){
  if(!/(^|\s\/\s)carrier /.test(n))return null;
  var items=n.split(' / '), out=[], i=0, changed=false;
  while(i<items.length){
    var it=items[i];
    if(/^carrier /.test(it)){
      var buf=it.replace(/^carrier /,''), j=i+1, found=null, k=j;
      if(dxTr(buf))found=[buf,i];
      while(!found&&k<items.length&&!/^carrier /.test(items[k])){buf+=' / '+items[k];if(dxTr(buf))found=[buf,k];k++;}
      if(!found){ /* take until next "carrier " item */ buf=it.replace(/^carrier /,''); k=i+1; while(k<items.length&&!/^carrier /.test(items[k])){buf+=' / '+items[k];k++;} found=[buf,k-1]; }
      var tr=dxTr(found[0]); if(tr)changed=true;
      out.push(dxCarrier(found[0])); i=found[1]+1; continue;
    }
    var q=dxTr(it); if(q){changed=true;out.push(q);} else out.push(it);
    i++;
  }
  return changed||out.length?out.join(' / '):null;
}
function dxOne(x){
  if(DL==='en'||!DX||x==null)return x;
  var s=String(x), n=dxNorm(s), q=dxTr(n);
  if(q)return q;
  if(n.indexOf(' · ')>0)return n.split(' · ').map(function(p){return dxOne(p);}).join(' · ');
  var d=dxDims(n); if(d)return d;
  return s;}
function dxText(x){
  if(DL==='en'||!DX||x==null)return x;
  var s=String(x), one=dxOne(s);
  if(one!==s)s=one;
  else if(s.indexOf(' · ')>0){s=s.split(' · ').map(function(p){return dxOne(p);}).join(' · ');}
  var ph=DX.phrases||{};
  Object.keys(ph).forEach(function(k){if(k==='carrier')return;if(ph[k]&&ph[k][DL]&&s.indexOf(k)>=0)s=s.split(k).join(ph[k][DL]);});
  return s;}
function dxAuth(l){if(DL==='en'||!DX||!DX.authority)return l;var k=String(l||''),a=DX.authority;if(a[k]&&a[k][DL])return a[k][DL];for(var key in a){if(k.indexOf(key)===0&&a[key][DL])return a[key][DL]+k.slice(key.length);}return l;}
function dxWhen(w){if(DL==='en'||!DX)return w;var ph=DX.phrases||{};return ph[w]&&ph[w][DL]?ph[w][DL]:w;}
function dxCname(c){if(DX&&DX.countries&&DX.countries[c]&&DX.countries[c][DL])return DX.countries[c][DL];return cname(c);}
function dxApplyLabels(){if(!DX||!DX.labels)return;Object.keys(DX.labels).forEach(function(k){var v=DX.labels[k]&&DX.labels[k][DL];if(v)TT[k]=v;});}
function txt(o){if(!o)return '';if(typeof o==='string')return o;return o[DL]||o.en||'';}
function fix(id){return TXT&&(TXT.fixes||[]).filter(function(f){return f.id===id;})[0]||null;}
function cmpAirline(slug){return ((CMP&&CMP.airlines)||[]).filter(function(a){return a.slug===slug||(slug==='tap'&&a.slug==='tap-air-portugal');})[0]||null;}
function deskCtx(slug){
  var oc=originCountryOf(S.dep);
  return {mode:S.mode,cls:S.cls,airline:cmpAirline(slug),fee:(FEES&&FEES.airline_fees&&FEES.airline_fees[slug])||{},route:(FEES&&FEES.routes&&FEES.routes[S.to])||{},
    originCountry:oc,destCountry:S.to,totalKg:Math.round((S.weight+S.crate)*10)/10,cabinClass:CLX,zones:ZNX,from:S.dep,toIata:null};
}
/* same groups as the planner (shared PCCAirlineFilter.pairGroups), then same pet/class/zone filters (shared classify) */
/* p13 (Marc, 19/12/2026): domestic route = departure and arrival in the same country. Only carriers of that country may appear
   (US domestic: US carriers only, never Air France or another foreign carrier). US list = Marc's list. */
var P13_DOMESTIC={US:['alaska','american','avelo','breeze','delta','frontier','hawaiian','jetblue','southwest','sun-country','united','allegiant']};
function p13ArrCountry(){var a=S.arr&&airportById(S.arr);return a&&a.country&&a.country!=='ZZ'?(a.country==='HI'?'US':a.country):S.to;}
function p13DepCountry(){var c=originCountryOf(S.dep);return c==='HI'?'US':c;}
function p13Domestic(){var dc=p13DepCountry(),ac=p13ArrCountry();return !!(dc&&ac&&dc===ac&&S.dep&&S.arr&&S.dep!==S.arr);}
function p13DomesticOk(slug,cc){
  var L=P13_DOMESTIC[cc];if(L)return L.indexOf(slug)>-1;
  var DC=DPX&&DPX.airlines,e=DC&&DC[slug];if(!e)return false;
  if(slug==='turkish')return false;
  return !!(e[cc]&&e[cc]['*']);
}
function p13FilterDomestic(P){
  if(!p13Domestic())return P;
  var cc=p13DepCountry(),ok=function(x){return p13DomesticOk(x,cc);};
  return {direct:P.direct.filter(ok),unconfirmed:P.unconfirmed.filter(ok),info:P.info,serves:P.serves,covered:P.covered};
}
/* 01/01/2027 (Marc): Pet Desk Pro « Assistance dog » mode. Data: /assets/data/pcc-service-dogs.json */
var SDG={},SDGTR={};
function sdGVal(v){var z=DL!=='en'&&SDGTR[DL]&&SDGTR[DL][v];return (z||v||'').replace(/\[\[|\]\]/g,'');}
(function(){try{fetch(BASE+'assets/data/pcc-service-dogs.json?v=20270101sd3').then(function(r){return r.ok?r.json():null;}).then(function(j){
  if(!j||!Array.isArray(j.airlines))return;SDGTR=j.translations||{};j.airlines.forEach(function(a){SDG[a.slug]=a;});
  try{if(S&&S.mode==='service'){renderAirlines();}}catch(e){}
  try{document.dispatchEvent(new CustomEvent('pcc-desk-flights'));}catch(e){}
}).catch(function(){});}catch(e){}})();
function sdSvc(){return S.mode==='service';}
function sdVirginOk(slug){return slug==='virgin-atlantic'&&sdSvc()&&SDG[slug]&&SDG[slug].accepts_service_dogs===true;}
function sdEligible(slug){var sd=SDG[slug];if(!sd||sd.ceased_operations||sd.accepts_service_dogs===false)return false;return sd.accepts_service_dogs===true||sd.status==='non_verifie';}
var SDG_I18N={
 en:{accepted:'Trained assistance dog accepted in cabin (free)',notice:'Advance notice: ',forms:'Forms: ',to_verify:'To be confirmed with the airline',free:'Free ($0)'},
 fr:{accepted:'Chien d’assistance entraîné accepté en cabine (gratuit)',notice:'Préavis : ',forms:'Formulaires : ',to_verify:'À vérifier auprès de la compagnie',free:'Gratuit (0 $)'},
 es:{accepted:'Perro de asistencia adiestrado aceptado en cabina (gratis)',notice:'Aviso previo: ',forms:'Formularios: ',to_verify:'Por confirmar con la aerolínea',free:'Gratis (0 $)'},
 de:{accepted:'Trainierter Assistenzhund in der Kabine zugelassen (kostenlos)',notice:'Voranmeldung: ',forms:'Formulare: ',to_verify:'Bei der Fluggesellschaft zu prüfen',free:'Kostenlos (0 $)'},
 it:{accepted:'Cane da assistenza addestrato accettato in cabina (gratuito)',notice:'Preavviso: ',forms:'Moduli: ',to_verify:'Da verificare con la compagnia',free:'Gratuito (0 $)'},
 ja:{accepted:'訓練済み補助犬の客室同伴可（無料）',notice:'事前申請: ',forms:'必要書類: ',to_verify:'航空会社へ要確認',free:'無料 ($0)'},
 ko:{accepted:'훈련된 보조견 기내 동반 가능 (무료)',notice:'사전 신청: ',forms:'필수 양식: ',to_verify:'항공사 확인 필요',free:'무료 ($0)'}
};
function sdGT(){return SDG_I18N[DL]||SDG_I18N.en;}
/* 01/01/2027 fix: same destination warnings as the public planner in assistance-dog mode. */
var SDG_COUNTRY={"en": {"uk": "UK arrival: approved routes & Animal Reception Centre (ARC) pre-clearance required.", "ie": "Ireland arrival: approved routes & advance arrival notification required.", "au": "Australia arrival: strict DAFF biosecurity permit & quarantine rules.", "nz": "New Zealand arrival: MPI import permit & biosecurity clearance required.", "jp": "Japan arrival: Animal Quarantine Service advance notice & rabies titer.", "us": "US international arrival: US DOT forms + CDC Dog Import Form (min. age 6 months).", "ae": "UAE arrival: MOCCAE import permit & veterinary clearance required."}, "fr": {"uk": "Arrivée Royaume-Uni : liaisons agréées et pré-accord Animal Reception Centre (ARC) obligatoires.", "ie": "Arrivée Irlande : liaisons agréées et notification préalable obligatoires.", "au": "Arrivée Australie : permis de biosécurité DAFF et quarantaine stricts.", "nz": "Arrivée Nouvelle-Zélande : permis d’importation MPI et contrôle biosécurité obligatoires.", "jp": "Arrivée Japon : notification Animal Quarantine Service et titrage antirabique.", "us": "Arrivée États-Unis (vol int.) : formulaires US DOT + CDC Dog Import Form (âge min. 6 mois).", "ae": "Arrivée Émirats : permis d’importation MOCCAE et contrôle vétérinaire obligatoires."}, "es": {"uk": "Llegada Reino Unido: rutas aprobadas y preautorización Animal Reception Centre (ARC).", "ie": "Llegada Irlanda: rutas aprobadas y notificación previa obligatoria.", "au": "Llegada Australia: permiso DAFF y cuarentena estricta.", "nz": "Llegada Nueva Zelanda: permiso MPI y control de bioseguridad.", "jp": "Llegada Japón: aviso Animal Quarantine Service y titulación antirrábica.", "us": "Llegada EE. UU. (int.): formularios US DOT + CDC Dog Import Form (edad mín. 6 meses).", "ae": "Llegada EAU: permiso MOCCAE y control veterinario."}, "de": {"uk": "Einreise UK: zugelassene Routen & ARC-Vorabgenehmigung erforderlich.", "ie": "Einreise Irland: zugelassene Routen & Voranmeldung erforderlich.", "au": "Einreise Australien: strenge DAFF-Biosecurity- & Quarantäneregeln.", "nz": "Einreise Neuseeland: MPI-Einfuhrgenehmigung erforderlich.", "jp": "Einreise Japan: Animal Quarantine Service Voranmeldung & Tollwuttiter.", "us": "Einreise USA (int.): US DOT-Formulare + CDC Dog Import Form (Mindestalter 6 Monate).", "ae": "Einreise VAE: MOCCAE-Einfuhrgenehmigung erforderlich."}, "it": {"uk": "Arrivo Regno Unito: rotte approvate e pre-autorizzazione Animal Reception Centre (ARC).", "ie": "Arrivo Irlanda: rotte approvate e notifica anticipata obbligatoria.", "au": "Arrivo Australia: permesso DAFF e quarantena rigorosa.", "nz": "Arrivo Nuova Zelanda: permesso MPI e controllo biosicurezza.", "jp": "Arrivo Giappone: notifica Animal Quarantine Service e titolazione antirabbica.", "us": "Arrivo USA (int.): moduli US DOT + CDC Dog Import Form (età min. 6 mesi).", "ae": "Arrivo EAU: permesso MOCCAE e controllo veterinario."}, "ja": {"uk": "英国到着：承認路線・Animal Reception Centre (ARC) 事前承認が必要。", "ie": "アイルランド到着：承認路線・事前通知が必要。", "au": "オーストラリア到着：DAFF検疫許可・厳格な検疫規定あり。", "nz": "ニュージーランド到着：MPI輸入許可が必要。", "jp": "日本到着：動物検疫所への事前届出・狂犬病抗体検査が必要。", "us": "米国到着（国際線）：US DOTフォーム＋CDC Dog Import Form（生後6か月以上）。", "ae": "UAE到着：MOCCAE輸入許可が必要。"}, "ko": {"uk": "영국 입국: 승인 노선 및 Animal Reception Centre (ARC) 사전 승인 필수.", "ie": "아일랜드 입국: 승인 노선 및 사전 도착 통보 필수.", "au": "호주 입국: DAFF 검역 허가 및 엄격한 검역 규정 적용.", "nz": "뉴질랜드 입국: MPI 수입 허가 및 검역 심사 필수.", "jp": "일본 입국: 동물검역소 사전 신고 및 광견병 항체가 검사 필수.", "us": "미국 입국(국제선): US DOT 양식 + CDC Dog Import Form (생후 6개월 이상).", "ae": "UAE 입국: MOCCAE 수입 허가 및 수의 검역 필수."}};
function sdGCountryWarn(){
 if(!sdSvc())return '';
 var L=SDG_COUNTRY[DL]||SDG_COUNTRY.en;
 return ({GB:L.uk,UK:L.uk,IE:L.ie,AU:L.au,NZ:L.nz,JP:L.jp,US:L.us,HI:L.us,AE:L.ae})[S.to]||'';
}
function sdGCountryHtml(){
 var w=sdGCountryWarn();if(!w)return '';
 var names=['Animal Reception Centre','US DOT','CDC Dog Import Form','CDC','Animal Quarantine Service'];
 var h=esc(w);
 h=h.replace(new RegExp(names.join('|'),'g'),function(x){return '<span translate="no">'+x+'</span>';});
 return '<div class="pcmp-sd-banner gen-sd-country" role="note">'+h+'</div>';
}
function sdGDeadlineHtml(){
 var rec=S.airline&&SDG[S.airline]?SDG[S.airline]:null;
 return window.PCCCompare.sdDeadlineNotice(DL,S.airline,rec,SDGTR);
}
function deskGroups(){
  var P=p13FilterDomestic(F.pairGroups(S.dep,S.to,{fees:FEES,countryAirlines:CAX,direct:DRX,depCountry:originCountryOf(S.dep),departureCountries:DPX,operators:OPX,compare:CMP}));
  var all=P.direct.concat(P.unconfirmed), CLS={};
  if(sdSvc()){
    /* Assistance dogs: use the route airlines and the assistance-dog data, not the ordinary pet cabin/hold and cargo filters. */
    var direct=P.direct.slice(), unconfirmed=P.unconfirmed.slice();
    all=all.slice();
    if(sdVirginOk('virgin-atlantic')&&all.indexOf('virgin-atlantic')<0){
      var vsA=DRX&&DRX[S.dep]&&DRX[S.dep][S.to];
      var vsMatch=Array.isArray(vsA)?vsA.filter(function(x){return x&&x.airline==='virgin-atlantic'&&(!S.arr||!x.dest_airport||x.dest_airport===S.arr);}):[];
      if(vsMatch.length&&(!p13Domestic()||p13DomesticOk('virgin-atlantic',p13ArrCountry()))){
        direct.push('virgin-atlantic');all.push('virgin-atlantic');
      }
    }
    var ok=function(x){return !!x&&x!=='spirit'&&(x!=='virgin-atlantic'||sdVirginOk(x))&&sdEligible(x);};
    all.forEach(function(x){
      var base=F.classify(x,deskCtx(x))||{};
      if(ok(x)){
        CLS[x]=Object.assign({},base,{bucket:'main',why:'',over:null,cabin:SDG[x].status==='non_verifie'||SDG[x].accepts_service_dogs!==true?'unverified':'yes',cls:null});
      }else CLS[x]=Object.assign({},base,{bucket:'hidden',over:null});
    });
    return {raw:all.length,direct:direct.filter(ok),unconfirmed:unconfirmed.filter(ok),collapsed:[],
      unavail:all.filter(function(x){return !ok(x);}),CLS:CLS,info:P.info,allDirect:direct,allRaw:all};
  }
  all.forEach(function(x){CLS[x]=F.classify(x,deskCtx(x));});
  var unavail=all.filter(function(x){return CLS[x].bucket==='unavailable';});
  var collapsed=all.filter(function(x){return CLS[x].bucket==='collapsed';});
  return {raw:all.length,direct:P.direct.filter(function(x){return CLS[x].bucket==='main';}),unconfirmed:P.unconfirmed.filter(function(x){return CLS[x].bucket==='main';}),
    collapsed:collapsed,unavail:unavail,CLS:CLS,info:P.info,allDirect:P.direct,allRaw:all};
}
function deskSelectable(){var G=deskGroups();return G.direct.concat(G.unconfirmed).concat(G.collapsed);}
function zoneFeeFor(slug,mode,cls){var c=deskCtx(slug);c.mode=mode||S.mode;c.cls=cls||S.cls;return F.zoneFee(slug,c,ZNX);}
function feeAmountText(z){var cur=z.currency?' '+z.currency:'';var pre=z.from?t('gen_from_amount')+' ':'';var suf='';
  /* 15/12/2026 cible 2 point 4: JA puts 「から」 after the amount (250 USD から), never 「～から」 before */
  if(z.from&&DL==='ja'){pre='';suf=' から';}
  if(z.amount!=null)return pre+z.amount+cur+suf;if(z.min!=null&&z.max!=null)return z.min+'–'+z.max+cur;return '';}
function statusBadge(state){
  if(state==='verified'||state==='yes')return '<span class="gen-ok">'+esc(t('gen_st_verified'))+'</span>';
  if(state==='not_published')return window.PCCStatus?window.PCCStatus.badge('airline',DL):esc(t('gen_st_unverified'));
  if(state==='no')return '<span class="gen-no">✕ '+esc(t('gen_air_nocabin'))+'</span>';
  if(state==='restricted')return '<span class="gen-cond">'+esc(t('gen_st_restricted'))+'</span>';
  return '<span class="gen-cond">'+esc(t('gen_st_unverified'))+'</span>';}
function feeCell(z){return (z.state==='verified'?esc(t('fee_each',{fee:feeAmountText(z)}))+' · ':'')+statusBadge(z.state)+
  (z.classMultiplier?' <small>('+esc(t('gen_class_mult',{cls:t('gen_cls_'+{business:'bus',first:'first'}[S.cls]||'eco'),pct:Math.round((z.classMultiplier-1)*100)}))+')</small>':'');}
function airlineById(id){return (D.airlines||[]).filter(function(a){return a.id===id;})[0]||null;}
/* 2026-12-15 independent check E3: same hold logic as the airline list (shared classify: compare-airlines hold_text + lot7 zone bans).
   Returns 'yes' | 'cargo' | 'no' | 'check'. The old PLAN_AIR table was never filled, so every airline without fees.hold read 'check' -> shown as "No hold". */
function holdOf(a){var c=null;try{c=F.classify(a.id,deskCtx(a.id));}catch(e){c=null;}
  if(c&&c.hold)return c.hold==='unverified'?'check':c.hold;
  var f=FEES&&FEES.airline_fees&&FEES.airline_fees[a.id];
  if(f&&f.hold)return f.hold==='yes'?'yes':(f.hold==='cargo'?'cargo':(f.hold==='no'?'no':'check'));if(p)return p.hold?'yes':'no';return 'check';}
function cabinOk(a,pet){return pet==='cat'?!!a.cabin_cats:!!a.cabin_dogs;}
function routeBanned(a){var names=[S.to,S.ret==='1'?S.from:null].map(function(c){return c&&D.frame.countries[c]&&D.frame.countries[c].name.replace(/ \(.*\)/,'');}).filter(Boolean);
  var br=(a.banned_routes||'').toLowerCase();return names.some(function(n){return n!=='United States'&&br.indexOf(n.toLowerCase())>=0&&/no |not |banned|embargo/.test(br);});}
function airlinesForRoute(){return deskSelectable().map(function(x){return {a:airlineById(x)||{id:x,name:airlineLabel(x)},fits:true};});}
function cabinFee(a,intl){
  var f=FEES&&FEES.airline_fees&&FEES.airline_fees[a.id];if(f&&f.cabin_usd)return f.cabin_usd[0];
  var s=a.cabin_fee_usd_or_local||'',m=intl?s.match(/International[^$]*?(?:\$|USD)\s?(\d[\d,]*)/i):null;m=m||s.match(/(?:\$|USD)\s?(\d[\d,]*)/);
  return m?Number(m[1].replace(/,/g,'')):null;
}

/* ---------- stepper ---------- */
function goto(n){STEP=n;
  $$('.gen-steps li').forEach(function(li,i){var k=i+1;li.classList.toggle('on',k===n);li.classList.toggle('done',k<n);
    var b=li.querySelector('button');if(k===n)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');b.disabled=k>n&&!(k===5&&S._ref);});
  $$('.gen-panel').forEach(function(p){p.hidden=Number(p.getAttribute('data-step'))!==n;});
  $('#gen-wizard').hidden=n===5;$('#gen-result').hidden=n!==5;
  if(n===3)renderAirlines();
  var h=$(n===5?'#gen-result':'.gen-panel[data-step="'+n+'"] h2');if(h&&document.activeElement&&document.activeElement.tagName==='BUTTON')try{h.focus({preventScroll:true});}catch(e){}
  if(GOTO_SCROLL){var nav=$('.gen-steps');if(nav&&nav.getBoundingClientRect().top<120)nav.scrollIntoView({behavior:'smooth',block:'start'});}
  GOTO_SCROLL=true;
}
function fill(sel,opts,val){sel.innerHTML=opts.map(function(o){return '<option value="'+esc(o[0])+'"'+(o[0]===val?' selected':'')+'>'+esc(o[1])+'</option>';}).join('');}
function syncState(){var us=S.from==='US'||S.to==='US';$('#gen-state-wrap').hidden=!us;if(!us)S.state='';}
function readInputs(){
  if(window.PCCCompare&&window.PCCCompare.commitAirportCombos)window.PCCCompare.commitAirportCombos(); /* p13: typed airports committed before reading */
  S.pet=($('input[name="gen-pet"]:checked')||{}).value||'dog';S.pet_name=$('#gen-petname').value.trim();S.client_ref=$('#gen-client').value.trim();
  if($('#gen-dep'))setDep($('#gen-dep').value);if($('#gen-arr'))setArr($('#gen-arr').value);else if($('#gen-to'))S.to=$('#gen-to').value;
  if($('#gen-weight')){S.weight=parseFloat($('#gen-weight').value)||0;S.crate=parseFloat($('#gen-crate').value)||0;S.mode=$('#gen-mode').value||'cabin';S.cls=$('#gen-class').value||'economy';}S.state=$('#gen-state').value;S.ret=($('input[name="gen-trip"]:checked')||{}).value||'0';
  S.date=$('#gen-date').value;S.retdate=$('#gen-retdate').value;if($('#gen-l1'))S.l1=$('#gen-l1').value;if($('#gen-l2'))S.l2=$('#gen-l2').value; /* 19/12/2026 p4: passport language selects removed by the P1 form simplification -> keep defaults (en/es) instead of throwing "reading 'value'" */
  var al=$('input[name="gen-airline"]:checked');if(al)S.airline=al.value; /* p13: no airline picker -> keep the automatic airline */
}
function msg(step,text){var m=$('.gen-panel[data-step="'+step+'"] .gen-msg');m.textContent=text||'';m.hidden=!text;}
function validate(step){readInputs();
  /* p12 (Marc, ask-75k33l): pet name is optional (moved below the generator in p10) -> never blocks Calculate */
  if(step===2&&S.from===S.to&&!(S.dep&&S.arr&&S.dep!==S.arr)){msg(2,t('gen_err_route'));return false;} /* p13: domestic route (e.g. LAX -> JFK) allowed */
  if(step===2&&S.dep&&S.arr&&S.dep===S.arr){msg(2,t('gen_err_route'));return false;}
  if(step===3&&!S.airline){renderAirlines();if(!S.airline){msg(3,t('gen_err_airline'));return false;}} /* p13: airline chosen automatically */
  if(step===4){if(!S.date){msg(4,t('gen_err_date'));$('#gen-date').focus();return false;}
    if(S.date<today()){msg(4,t('gen_err_past'));return false;}
    if(S.ret==='1'&&S.retdate&&S.retdate<S.date){msg(4,t('gen_err_retdate'));return false;}
    if(S.l1===S.l2){msg(4,t('err_langs'));return false;}}
  msg(step,'');return true;
}
/* "Alaska Airlines (and Hawaiian Airlines)": only the word "and" is localised; both brands stay translate="no" */
var AK_AND={fr:'et',de:'und',es:'y',it:'e',ja:'と'};
var AK_RE=/^(Alaska Airlines) \(and (Hawaiian Airlines)\)$/;
/* 15/12/2026 cible 2 point 3: Trinity Airways (formerly T’way Air) localised like the airline pages */
var TW_LOC={"fr": "Trinity Airways (anciennement T’way Air)", "de": "Trinity Airways (früher T’way Air)", "es": "Trinity Airways (antes T’way Air)", "it": "Trinity Airways (già T’way Air)", "ja": "Trinity Airways（旧T’way Air）"};
function twText(n){n=String(n==null?'':n);return (TW_LOC[DL]&&n.indexOf("formerly T’way Air")>=0)?n.replace(/Trinity Airways \(formerly T’way Air\)/g,TW_LOC[DL]):n;}
function akText(n){n=String(n==null?'':n);n=twText(n);var m=n.match(AK_RE);if(!m||DL==='en'||!AK_AND[DL])return n;return DL==='ja'?m[1]+'（'+m[2]+AK_AND.ja+'）':m[1]+' ('+AK_AND[DL]+' '+m[2]+')';}
function akHtml(n){n=String(n==null?'':n);n=twText(n);var m=n.match(AK_RE);if(!m)return esc(n);var w=(DL!=='en'&&AK_AND[DL])?AK_AND[DL]:'and';
  if(DL==='ja'&&AK_AND.ja)return '<span translate="no">'+esc(m[1])+'</span>（<span translate="no">'+esc(m[2])+'</span>'+w+'）';
  return '<span translate="no">'+esc(m[1])+'</span> ('+esc(w)+' <span translate="no">'+esc(m[2])+'</span>)';}
function airlineLabelRaw(slug){var a=airlineById(slug);if(a)return a.name;var c=cmpAirline(slug);return c?(c.short||c.name):slug;}
/* 16/12/2026 NO-GO PR #32: fare rows come from the server as Name (IATA); localise the name (Alaska / Hawaiian, Trinity) */
function fareName(s){s=String(s==null?'':s);var m=/^(.*) \(([A-Z0-9]{2})\)$/.exec(s);return m?akText(m[1])+' ('+m[2]+')':akText(s);}
function airlineLabel(slug){var a=airlineById(slug);if(a)return akText(a.name);var c=cmpAirline(slug);return c?(c.short||c.name):slug;}
function airlineRow(slug,G,kind){
  var c=G.CLS[slug], direct=G.allDirect.indexOf(slug)>-1, info=G.info[slug];
  var mode=S.mode, z=zoneFeeFor(slug,mode);
  var stt='';
  if(mode==='cabin'){
    if(c.cabin==='yes')stt='<span class="gen-ok">✓ '+esc(t('gen_air_cabin'))+'</span>';
    else if(c.cabin==='no')stt='<span class="gen-no">✕ '+esc(t('gen_air_nocabin'))+'</span>';
    else stt=statusBadge('unverified');
  } else {
    stt=(c.hold==='yes'||c.hold==='cargo')?'<span class="gen-ok">✓ '+esc(t(c.hold==='cargo'?'gen_air_cargo':'gen_air_hold'))+'</span>':c.hold==='no'?'<span class="gen-no">✕ '+esc(t('gen_air_nohold'))+'</span>':statusBadge('unverified');
  }
  if(c.cls&&S.mode==='cabin'){stt+=' · '+esc(t('gen_cls_'+{economy:'eco',business:'bus',first:'first'}[S.cls]))+': '+(c.cls.state==='yes'?'<span class="gen-ok">✓</span> ':c.cls.state==='no'?'<span class="gen-no">✕</span> ':'')+statusBadge(c.cls.state);}
  var over='';
  if(c.over){over='<span class="gen-over"><b>'+esc(t(mode==='hold'?'gen_hold_over':'gen_cabin_over',{max:c.over.limit,total:c.over.total,pet:S.weight}))+'</b>'+(c.over.tip?' · '+esc(t(c.over.tip==='hold'?'gen_tip_hold':'gen_tip_cabin')):'')+'</span>';}
  if(mode==='service'){
    var sdRow=SDG[slug],unvRow=!sdRow||sdRow.status==='non_verifie'||sdRow.accepts_service_dogs!==true;
    return '<label class="gen-choice gen-air" data-airline="'+esc(slug)+'"><input type="radio" name="gen-airline" value="'+esc(slug)+'"'+(slug===S.airline?' checked':'')+'>'+
      '<span class="gen-choice-main"><b>'+akHtml(airlineLabelRaw(slug))+'</b>'+(direct?' <em class="gen-chip">'+esc(t('gen_direct'))+'</em>':'')+(info&&info.seasonal?' <em class="gen-chip">'+esc(t('gen_seasonal'))+'</em>':'')+
      '<span class="gen-choice-sub">'+(unvRow?'<span>'+esc(sdGT().to_verify)+'</span>':'<span class="gen-ok">✓ '+esc(sdGT().accepted)+'</span>')+'</span></span></label>';
  }
  return '<label class="gen-choice gen-air'+(c.over?' over':'')+'" data-airline="'+esc(slug)+'"><input type="radio" name="gen-airline" value="'+esc(slug)+'"'+(slug===S.airline?' checked':'')+'>'+
    '<span class="gen-choice-main"><b>'+akHtml(airlineLabelRaw(slug))+'</b>'+(direct?' <em class="gen-chip">'+esc(t('gen_direct'))+'</em>':'')+(info&&info.seasonal?' <em class="gen-chip">'+esc(t('gen_seasonal'))+'</em>':'')+
    '<span class="gen-choice-sub">'+stt+' · '+feeCell(z)+'</span>'+over+'</span></label>';
}
function renderAirlines(){
  readInputs();
  var G=deskGroups(),box=$('#gen-air-list');
  var selectable=G.direct.concat(G.unconfirmed).concat(G.collapsed);
  /* 15/12/2026 layout: ?airline= selects that airline when it is in the list (also inside a collapsed group) */
  var wantQ=(function(){try{return (new URLSearchParams(location.search).get('airline')||'').toLowerCase();}catch(e){return '';}})();
  if(!S.airline&&wantQ&&selectable.indexOf(wantQ)>-1&&!S.airTouched)S.airline=wantQ;
  S.wantMissing=!!(wantQ&&selectable.indexOf(wantQ)<0&&G.unavail.indexOf(wantQ)<0);
  /* 16/12/2026 missing-prices fix: default choice = first airline with a verified official fee in each group (as the planner), never one without a price when a priced one is listed */
  var fv=function(l){for(var i=0;i<l.length;i++){try{if(zoneFeeFor(l[i]).state==='verified')return l[i];}catch(e){}}return '';};
  if(!S.airline||selectable.indexOf(S.airline)<0)S.airline=G.direct.length?(fv(G.direct)||G.direct[0]):G.unconfirmed.length?(fv(G.unconfirmed)||G.unconfirmed[0]):(fv(G.collapsed)||G.collapsed[0]||'');
  var h='';
  var routeTxt=S.dep+' → '+cname(S.to);
  if(G.direct.length)h+='<p class="gen-grp is-direct">'+esc(t('gen_grp_direct',{from:S.dep,country:cname(S.to)}))+'</p>'+G.direct.map(function(x){return airlineRow(x,G);}).join('');
  if(G.unconfirmed.length){/* 15/12/2026 (Marc via Manager): unconfirmed routes / connections collapsed by default, with a warning */
    var wantU=(function(){try{return (new URLSearchParams(location.search).get('airline')||'').toLowerCase();}catch(e){return '';}})();
    var openU=!!S.unconfOpen||(wantU&&G.unconfirmed.indexOf(wantU)>-1);
    h+='<details class="gen-collapsed gen-unconf-grp" id="gen-unconf"'+(openU?' open':'')+'><summary><span class="gen-grp is-unconf">'+esc(t('gen_grp_unconf'))+'</span> <span class="gen-unconf-n">'+esc(t(G.unconfirmed.length===1?'gen_unconf_n1':'gen_unconf_n',{n:G.unconfirmed.length}))+'</span></summary>'+
      '<p class="gen-conn-warn">'+esc(t('gen_conn_warn'))+'</p>'+G.unconfirmed.map(function(x){return airlineRow(x,G);}).join('')+'</details>';}
  if(G.collapsed.length){var isCls=S.mode==='cabin'&&(S.cls==='business'||S.cls==='first');
    h+='<details class="gen-collapsed" id="gen-collapsed"'+(!!S.collapsedOpen||G.collapsed.indexOf(S.airline)>-1?' open':'')+'><summary>'+esc(t((isCls?'gen_collapsed_class':'gen_collapsed_accept')+(G.collapsed.length===1?'1':''),{n:G.collapsed.length}))+'</summary>'+G.collapsed.map(function(x){return airlineRow(x,G);}).join('')+'</details>';}
  var want=(function(){try{return (new URLSearchParams(location.search).get('airline')||'').toLowerCase();}catch(e){return '';}})();
  G.unavail.forEach(function(x){if(want!==x)return;var note=(DL==='en'&&F.unavailableNote&&F.unavailableNote(x,ZNX))||t('gen_va_unavailable');
    h+='<p class="gen-unavail" data-airline-unavailable="'+esc(x)+'"><b>'+akHtml(airlineLabelRaw(x))+'</b>: '+esc(note)+'</p>';});
  /* 16/12/2026 missing-prices fix: say why the list is empty (no documented airline for the country vs none accepts in this mode/class) */
  box.innerHTML=h||(G.raw?'<p class="gen-empty">'+esc(t('gen_none_mode'))+'</p>':'<p class="gen-empty"><b>'+esc(t('gen_unv_title'))+'</b> '+esc(t('gen_no_airlines',{country:cname(S.to)}))+'</p>');
  $('#gen-air-lead').textContent=sdSvc()?(t('gen_air_lead',{pet:({en:'Assistance dog',fr:'Chien d’assistance',es:'Perro de asistencia',de:'Assistenzhund',it:'Cane da assistenza',ja:'補助犬',ko:'보조견'}[DL]||'Assistance dog'),route:routeTxt})):(t('gen_air_lead',{pet:t(S.pet==='cat'?'gen_pet_cat_l':'gen_pet_dog_l'),route:routeTxt})+' · '+t('gen_total_w',{kg:Math.round((S.weight+S.crate)*10)/10}));
  var all=$('#gen-all-air');if(all&&all.parentNode)all.parentNode.hidden=false; /* p12: shown again, wired to the comparison (all airlines vs top 6) */
}
/* lot7 conditional Passport texts (desk-texts.json, Traducteur-reviewed) */
function legOf(R,n){return R.legs.filter(function(l){return l.n===n;})[0]||R.legs[0];}
function applyLot7(R){
  if(!TXT)return;
  var TSA_OLD='https://www.tsa.gov/travel/security-screening/whatcanibring/items/pets';
  var TSA_NEW=(TXT.tsa_url&&TXT.tsa_url.new_url)||'https://www.tsa.gov/travel/frequently-asked-questions/can-i-take-my-pet-through-security-checkpoint';
  var fc=fix('chip_jp'), fd=fix('day_carrier_tsa'), fa=fix('af_48h_dogs_to_us'), ff=fix('af_fee_label_us_france');
  R.timeline.forEach(function(s){
    var leg=legOf(R,s.leg);
    if(s.id==='chip'&&leg.to==='JP'&&fc&&fc.new_rule){s.text=txt(fc.new_rule.text);s.source=fc.new_rule.source;}
    if(s.id==='day_carrier'&&fd){
      var v=(fd.variants||[]).filter(function(x){return x.id===(leg.from==='US'?'day_carrier_tsa':'day_carrier_generic');})[0];
      if(v){s.text=txt(v.text);s.source=leg.from==='US'?(v.source||TSA_NEW):null;}
    }
    if(s.source===TSA_OLD)s.source=TSA_NEW;
    if(s.id==='airline_specific'&&S.airline){
      var mode=S.mode, z=zoneFeeFor(S.airline,mode,S.cls), nm=airlineLabel(S.airline);
      var feeTxt;
      if(S.airline==='air-france'&&ff&&mode==='cabin'){
        var lines=ff.fee_lines||[];
        feeTxt=z.state==='verified'&&z.zone&&/united states\/canada and europe/i.test(z.zone)?txt(lines[0]&&lines[0].text):txt(lines[1]&&lines[1].text);
      } else {
        feeTxt=nm+': '+t(mode==='hold'?'gen_fee_hold_short':'gen_fee_cabin_short')+' '+(z.state==='verified'?feeAmountText(z):z.state==='not_published'?(window.PCCStatus?window.PCCStatus.label('airline',DL):t('gen_st_unverified')):t('gen_st_unverified'));
      }
      var a=airlineById(S.airline);
      var extra=a?[a.max_weight_cabin_lb_kg,a.underseat_soft_dims_in_cm&&a.underseat_soft_dims_in_cm.length?(ENGINE.formatDimList?ENGINE.formatDimList(a.underseat_soft_dims_in_cm,DL):a.underseat_soft_dims_in_cm.join(' / ')):null].filter(Boolean).map(function(x){return ENGINE.clientText?ENGINE.clientText(x,DL):x;}):[];
      s.text=[feeTxt].concat(extra).join(' · ');
      if(z.source)s.source=z.source;
    }
  });
  /* Air France 48 h note: only airline AF and a segment to the US from outside the US */
  if(fa&&S.airline==='air-france'){
    R.legs.forEach(function(l){if(l.to==='US'&&l.from!=='US'){
      R.timeline.push({leg:l.n,legLabel:l.from+' → '+l.to,when:'D-5',date:l.date?null:null,text:txt(fa.text),source:fa.source,id:'af_48h'});
    }});
  }
  if(fromCanadaToFR()&&!R.timeline.some(function(x){return x.id==='cfia_endorse';})){
    var lg0=R.legs[0]||{};
    var cfiaStep={leg:1,legLabel:(lg0.from||'CA')+' → '+(lg0.to||'FR'),when:CFIA_WHEN[DL]||CFIA_WHEN.en,date:lg0.date||S.date||null,text:CFIA_STEP[DL]||CFIA_STEP.en,source:CFIA_EU_URL,id:'cfia_endorse'};
    /* cible 5 (16/12/2026): chronological order - "Before departure" goes before the flight-day step (same date), not at the end of the list */
    var dayIdx=-1;
    R.timeline.forEach(function(x,i){if(dayIdx<0&&(x.id==='day_carrier'||/^(D-0|Jour du vol|Airport Day|Flight day)/.test(String(x.when||''))))dayIdx=i;});
    if(dayIdx<0&&cfiaStep.date){R.timeline.forEach(function(x,i){if(dayIdx<0&&x.date&&x.date>=cfiaStep.date)dayIdx=i;});}
    if(dayIdx<0)R.timeline.push(cfiaStep);else R.timeline.splice(dayIdx,0,cfiaStep);
  }
  R.timeline.forEach(function(s){if(ENGINE.clientText)s.text=ENGINE.clientText(s.text,DL);s.text=dxText(s.text);s.when=dxWhen(s.when);});
}
/* cible 4 B1 (16/12/2026): Canada -> France. The France entry sources list "APHIS: US to France" (USDA), which is wrong for a departure from Canada.
   Replace it with the official CFIA page on non-commercial pet exports from Canada to the EU (inspection.canada.ca, HTTP 200 checked 16/12/2026)
   and add the CFIA endorsement step (certificate completed by a licensed veterinarian, then endorsed by a CFIA veterinarian before leaving Canada). */
var CFIA_EU_URL='https://inspection.canada.ca/en/animal-health/terrestrial-animals/exports/pets/eu-non-commercial';
var CFIA_SRC_LABEL={en:'CFIA: exporting dogs, cats and ferrets from Canada to the EU (non-commercial)',fr:'ACIA : exportation de chiens, chats et furets du Canada vers l’UE (mouvements non commerciaux)',de:'CFIA: Ausfuhr von Hunden, Katzen und Frettchen aus Kanada in die EU (nichtkommerziell)',es:'CFIA: exportación de perros, gatos y hurones de Canadá a la UE (movimientos no comerciales)',it:'CFIA: esportazione di cani, gatti e furetti dal Canada verso l’UE (movimenti non commerciali)',ja:'CFIA：カナダからEUへの犬・猫・フェレットの輸出（非商業的移動）'};
var CFIA_STEP={en:'Canada: the EU animal health certificate, completed and signed by a licensed veterinarian, must be endorsed by an official CFIA veterinarian before the pet leaves Canada (appointment required).',fr:'Canada : le certificat sanitaire de l’UE, rempli et signé par un vétérinaire agréé, doit être visé par un vétérinaire officiel de l’ACIA avant que l’animal quitte le Canada (rendez-vous requis).',de:'Kanada: Das EU-Tiergesundheitszeugnis, das von einem zugelassenen Tierarzt ausgefüllt und unterschrieben wird, muss vor der Ausreise des Tieres aus Kanada von einem amtlichen CFIA-Tierarzt bestätigt werden (Termin erforderlich).',es:'Canadá: el certificado zoosanitario de la UE, cumplimentado y firmado por un veterinario autorizado, debe ser refrendado por un veterinario oficial de la CFIA antes de que el animal salga de Canadá (se requiere cita).',it:'Canada: il certificato sanitario UE, compilato e firmato da un veterinario autorizzato, deve essere vidimato da un veterinario ufficiale della CFIA prima che l’animale lasci il Canada (appuntamento necessario).',ja:'カナダ：認定獣医師が記入・署名したEU動物衛生証明書は、ペットがカナダを出国する前にCFIAの公式獣医師による裏書きを受ける必要があります（予約が必要）。'};
var CFIA_WHEN={en:'Before departure',fr:'Avant le départ',de:'Vor der Abreise',es:'Antes de la salida',it:'Prima della partenza',ja:'出発前'};
function fromCanadaToFR(){return S.to==='FR'&&(originCountryOf(S.dep)||S.from)==='CA';}
function entryAuth(list){/* 16/12/2026: IN, IT, PH, ES, TH, HI store the authority as a plain name without URL -> no source link (crashed the Desk result) */list=Array.isArray(list)?list:[];if(!fromCanadaToFR())return list;return list.map(function(e){return /aphis\.usda\.gov/.test(e[1]||'')?[CFIA_SRC_LABEL[DL]||CFIA_SRC_LABEL.en,CFIA_EU_URL]:e;});}
function entrySummary(to){
  var C=D.frame.countries[to]||{};
  if(to==='FR'){var f=fix('fr_entry_summary');if(f){var v=(f.variants||[]).filter(function(x){return x.id===(S.from==='US'?'fr_entry_from_us':'fr_entry_from_other');})[0];if(v)return txt(v.text);}}
  var es=C.entry_summary;if(es&&typeof es==='object')es=es[DL]||es.en;if(es&&DL!=='en'&&DX&&DX.entry&&DX.entry[to]&&DX.entry[to][DL])return DX.entry[to][DL];return es?dxText(es):'';
}
function model(){
  var inp={from:S.from,to:S.to,state:S.state||null,airline:S.airline||null,pet:S.pet,ret:S.ret==='1',date:S.date||null,retDate:S.retdate||null};
  var R=ENGINE.computePassport(inp,D),a=S.airline?airlineById(S.airline):null,intl=S.from!==S.to,now=today();
  applyLot7(R);
  var legs=R.legs.length, steps=R.timeline.slice().sort(function(x,y){return (x.date||'9')<(y.date||'9')?-1:1;});
  /* official fees, each with its source */
  var fees=[],O=(FEES&&FEES.official)||{},SR=(FEES&&FEES.sources)||{},needEnd=['FR','DE','GB','DO','JP','KR'],titer=['JP','KR'];
  /* zone fee from the shared helper (lot7 airline-zones + part2 + fees-fix-5 + turkish-fees); 3 statuses, never "quote", never a secondary amount */
  var ZF=null, zmode=S.mode;
  if(S.airline){ZF=zoneFeeFor(S.airline,zmode,S.cls);
    var nm=airlineLabel(S.airline), lab=t(zmode==='hold'?'gen_fee_hold':'gen_fee_airline',{airline:nm});
    var usd=ZF.state==='verified'&&/(^|\/)USD(\/|$)/.test(ZF.currency||'')&&!ZF.from;
    var entry={label:lab,qty:legs,src:ZF.source||(a&&a.official_policy_url),checked:ZF.read_at||null,zone:ZF.zone,zstate:ZF.state,zf:ZF};
    if(usd){var lo=ZF.amount!=null?ZF.amount:ZF.min,hi=ZF.amount!=null?ZF.amount:ZF.max;entry.unit=lo;entry.unitHi=hi;entry.amount=lo*legs;entry.amountHi=hi*legs;}
    else {entry.amount=null;entry.text=ZF.state==='verified'?feeAmountText(ZF)+(legs>1?' × '+legs:''):null;}
    if(ZF.businessRule&&ZF.calc_amount!=null&&/(^|\/)USD(\/|$)/.test(ZF.currency||'')){entry.calcAmount=ZF.calc_amount*legs;}
    fees.push(entry);}
  if(S.from==='US'&&needEnd.indexOf(S.to)>=0){var tests=titer.indexOf(S.to)>=0;
    fees.push({label:t(tests?'gen_fee_aphis_tests':'gen_fee_aphis'),amount:tests?O.aphis_endorsement_1_2_tests_usd:O.aphis_endorsement_no_tests_usd,src:SR.aphis,checked:FEES.verified&&FEES.verified.official_fees});
    if(tests&&O.favn_lab_only_mu_vmdl_usd)fees.push({label:t('gen_fee_favn'),amount:O.favn_lab_only_mu_vmdl_usd,src:SR.vmdl,checked:FEES.verified.official_fees});}
  if(S.pet==='dog'&&R.legs.some(function(l){return l.to==='US'&&l.from!=='US';}))fees.push({label:t(S.ret==='1'&&S.from==='US'?'gen_fee_cdc':'gen_fee_cdc_entry'),amount:O.cdc_dog_import_form_usd||0,src:SR.cdc,checked:FEES.verified&&FEES.verified.official_fees});
  /* status */
  var bad=[],cond=[];
  if(sdSvc()){
    var sdM=S.airline?SDG[S.airline]:null,sdSrc=(sdM&&sdM.source_url)||(a&&a.official_policy_url);
    if(sdM&&SDG[S.airline]&&(!sdEligible(S.airline)||(S.airline==='virgin-atlantic'&&!sdVirginOk(S.airline))))bad.push({x:t('gen_why_airline',{airline:airlineLabel(S.airline),pet:t(S.pet==='cat'?'gen_pet_cat_l':'gen_pet_dog_l')}),s:sdSrc});
    else if(!sdM||sdM.status==='non_verifie'||sdM.accepts_service_dogs!==true){if(S.airline)cond.push({x:sdGT().to_verify,s:sdSrc});}
  }else {
  if(a){var c2=cabinOk(a,S.pet),h2=holdOf(a);
    if(!c2&&!(h2==='yes'||h2==='cargo'))bad.push({x:t('gen_why_airline',{airline:akText(a.name),pet:t(S.pet==='cat'?'gen_pet_cat_l':'gen_pet_dog_l')}),s:a.official_policy_url});
    else if(!c2)cond.push({x:t('gen_why_hold',{airline:akText(a.name)}),s:a.official_policy_url});
    if(routeBanned(a))bad.push({x:t('gen_why_ban',{airline:akText(a.name)}),s:a.official_policy_url});
    (R.airline&&R.airline.warn||[]).forEach(function(w){if(!/does not take|Route restriction/.test(w))cond.push({x:w,s:a.official_policy_url});});}
  }
  var lead=S.date?days(S.date,now):null;
  if(S.to==='JP'&&lead!==null&&lead<180)bad.push({x:t('gen_why_jp',{n:lead}),s:(R.traps.filter(function(q){return q.source;})[0]||{}).source||(steps[0]||{}).source});
  R.traps.forEach(function(tr){tr.text=dxText(tr.text);});
  R.traps.forEach(function(tr){if(sdSvc()&&tr.id==='gb_no_cabin')return;(tr.level==='critical'&&tr.id==='gb_no_cabin'&&a&&cabinOk(a,S.pet)&&!(holdOf(a)==='yes'||holdOf(a)==='cargo')?bad:cond).push({x:tr.text,s:tr.source});});
  var past=steps.filter(function(s){return s.date&&s.date<now;});
  if(past.length)cond.push({x:t('gen_why_past',{n:past.length}),s:past[0].source});
  var status=bad.length?'no':cond.length?'cond':'ok';
  var next=steps.filter(function(s){return s.date&&s.date>=now;})[0]||null;
  steps.forEach(function(s){if(!s.source&&a)s.source=a.official_policy_url;});
  return {R:R,a:a,legs:legs,steps:steps,fees:fees,status:status,why:bad.length?bad:cond,next:next,past:past};
}

/* ---------- fares ---------- */
function faresAge(f){
  if(f.age_basis==='within_48h'||!f.collected_at)return t('pr_fares_age48');var ts=Date.parse(f.collected_at);if(isNaN(ts))return t('pr_fares_age48');
  var m=Math.max(0,Math.round((Date.now()-ts)/60000));if(m<1)return t('pr_fares_agenow');if(m<60)return t('pr_fares_agemin',{n:m});
  var hh=Math.round(m/60);if(hh<24)return t('pr_fares_ageh',{n:hh});var d=Math.floor(m/1440);return d===1?t('pr_fares_aged1'):t('pr_fares_aged',{n:d});}
function faresUtc(iso){var ts=Date.parse(iso);return isNaN(ts)?'':new Date(ts).toISOString().slice(0,16).replace('T',' ')+' UTC';}
function live(u){return u?'<a class="gen-live" href="'+esc(u)+'" target="_blank" rel="sponsored noopener">'+esc(t('gen_check_live'))+'</a><span class="gen-url">'+esc(u)+'</span>':'';}
function nearLabel(n){return n===0?t('gen_near_same'):t(n>0?(n===1?'gen_near_after1':'gen_near_after'):(n===-1?'gen_near_before1':'gen_near_before'),{n:Math.abs(n)});}
/* 16/12/2026 Aviasales: recently SEEN prices, one per airline listed on the Desk (server action fares, seen mode). Never « live », never an in-house range. */
function stopsTxt(n){return n===0?t('gen_stops0'):n===1?t('gen_stops1'):n>1?t('gen_stopsn',{n:n}):'';}
function seenLink(u,k){return u?'<a class="gen-live" href="'+esc(u)+'" target="_blank" rel="noopener sponsored">'+esc(t(k||'gen_seen_cta'))+' ↗</a>':'';}
function seenMsg(){return S.cls!=='economy'?t('gen_seen_noclass',{cls:classLabel(),eco:t('gen_cls_eco')}):t('gen_seen_none');}
function seenFaresHtml(j){var rows=j.fares||[],chosen=(airlineById(S.airline)||{}).iata;
  var h='<p class="gen-line"><em class="gen-chip gold">'+esc(t('gen_seen_label'))+'</em></p>';
  if(!rows.length)return h+'<p class="gen-nofare"><b>'+esc(seenMsg())+'</b></p>'+(j.search_url?'<p class="gen-line">'+seenLink(j.search_url,'gen_seen_search')+'</p>':'');
  h+='<h3 class="gen-h3">'+esc(t('gen_seen_h'))+'</h3><ul class="gen-fares">'+rows.map(function(f){
    return '<li class="gen-fare'+(chosen&&f.flight===chosen?' is-sel':'')+'"><div class="gen-fare-top"><span class="gen-fare-what"><b>'+esc(fareName(f.airline||''))+'</b> · '+esc(t('gen_seen_flight',{date:fdate(f.date),route:S.dep+' → '+cname(S.to)}))+'</span>'+
      '<span class="gen-fare-price">'+esc(money(f.price))+' <small>'+esc(f.currency)+'</small></span></div>'+
      '<p class="gen-fare-age"><b>'+esc(f.collected_at?t('gen_seen_on',{date:fdate(String(f.collected_at).slice(0,10))}):faresAge(f))+'</b>'+(f.transfers!=null?' · '+esc(stopsTxt(f.transfers)):'')+'</p>'+
      '<p class="gen-line">'+seenLink(f.source_url)+'</p></li>';}).join('')+'</ul>';
  return h+'<p class="gen-note">'+esc(t('gen_seen_note'))+' '+esc(t('pr_fares_source'))+': Aviasales.</p>';
}
function faresHtml(j){
  if(j&&j.provider==='on'&&j.seen)return seenFaresHtml(j);
  if(!j||j.provider!=='on')return null;var rows=j.fares||[],test=rows.some(function(f){return /^TEST DATA/.test(f.source);});
  var exact=rows.filter(function(f){return f.near===undefined;}),near=rows.filter(function(f){return f.near!==undefined;});
  var h=test?'<p class="gen-test"><b>TEST DATA</b> · '+esc(t('gen_test_note'))+'</p>':'';
  if(!rows.length)return h+'<p class="gen-nofare"><b>'+esc(t('pr_fares_none'))+'</b></p>'+(j.search_url?'<p class="gen-line">'+live(j.search_url)+'</p>':'');
  function li(f,isNear){var pet=[];if(f.pet&&f.pet.cabin)pet.push(t('pr_fares_cabin'));if(f.pet&&f.pet.hold)pet.push(t('pr_fares_hold'));
    return '<li class="gen-fare"><div class="gen-fare-top"><span class="gen-fare-what"><b>'+esc(isNear?fdate(f.date):(f.airline||''))+'</b>'+(isNear?' · '+esc(nearLabel(f.near)):(f.flight?' · '+esc(f.flight):'')+' · '+esc(fdate(f.date)))+'</span>'+
      '<span class="gen-fare-price">'+esc(money(f.price))+' <small>'+esc(f.currency)+'</small></span></div>'+
      '<p class="gen-fare-age"><b>'+esc(faresAge(f))+'</b>'+(f.collected_at?' · '+esc(t('pr_fares_recorded',{date:faresUtc(f.collected_at)})):'')+'</p>'+
      (isNear?'<p class="gen-fare-meta">'+esc(t('gen_near_airline'))+'</p>':(pet.length?'<p class="gen-fare-meta">'+esc(pet.join(' · '))+' — '+esc(t('pr_fares_confirm'))+'</p>':''))+
      '<p class="gen-line">'+live(f.source_url)+'</p></li>';}
  if(exact.length)h+='<h3 class="gen-h3">'+esc(t('gen_fares_exact',{date:fdate(S.date)}))+'</h3><ul class="gen-fares">'+exact.map(function(f){return li(f,false);}).join('')+'</ul>';
  else h+='<p class="gen-nofare"><b>'+esc(t('gen_fares_noexact',{date:fdate(S.date)}))+'</b></p>';
  if(near.length)h+='<details class="gen-more gen-near-fold"><summary>'+esc(t('gen_fares_near'))+'</summary><ul class="gen-fares">'+near.map(function(f){return li(f,true);}).join('')+'</ul></details>';
  else if(!exact.length)h+='<p class="gen-nofare"><b>'+esc(t('pr_fares_none'))+'</b></p>'+(j.search_url?'<p class="gen-line">'+live(j.search_url)+'</p>':'');
  return h+'<p class="gen-note">'+esc((function(){if(!sdSvc())return t('pr_fares_book');var m={"en": "Price confirmed when booking with the partner; confirm assistance dog acceptance and advance notice with the airline.", "fr": "Prix confirmé à la réservation auprès du partenaire ; confirmez auprès de la compagnie aérienne l’acceptation du chien d’assistance et le délai de prévenance.", "es": "Precio confirmado en la reserva con el socio; confirme con la aerolínea la aceptación del perro de asistencia y el plazo de aviso previo.", "de": "Preis bei der Buchung über den Partner bestätigt; bestätigen Sie mit der Fluggesellschaft die Mitnahme des Assistenzhundes und die Anmeldefrist.", "it": "Prezzo confermato al momento della prenotazione con il partner; confermi con la compagnia aerea l’accettazione del cane da assistenza e il preavviso richiesto.", "ja": "料金はパートナーでの予約時に確定します。補助犬の受け入れと事前通知の期限は航空会社にご確認ください。", "ko": "요금은 파트너를 통한 예약 시 확정됩니다. 보조견 탑승 가능 여부와 사전 통보 기한은 항공사에 확인하십시오."};return m[DL]||m.en;})())+' '+esc(t('pr_fares_source'))+': '+esc((rows[0]||{}).source||'Aviasales/Travelpayouts cache')+'.</p>';
}
function bestFare(j){var r=(j&&j.fares||[]).slice();if(!r.length)return null;var ex=r.filter(function(f){return f.near===undefined;});
  return (ex.length?ex:r).sort(function(a,b){return Math.abs(a.near||0)-Math.abs(b.near||0)||a.price-b.price;})[0];}

/* ---------- render result ---------- */
function feeShow(f){
  var h='';
  if(f.zstate==='verified'){
    if(f.amount!=null){h=esc(f.amountHi!=null&&f.amountHi!==f.amount?money(f.amount)+'–'+money(f.amountHi):money(f.amount));}
    else h=esc(f.text||'');
    if(f.qty>1&&f.amount!=null)h+=' <small>('+esc(t('fee_each',{fee:money(f.unit)}))+(f.unitHi!=null&&f.unitHi!==f.unit?'–'+esc(money(f.unitHi)):'')+' × '+f.qty+')</small>';
    h+=' '+statusBadge('verified');
  } else h=statusBadge(f.zstate);
  if(f.zf&&f.zf.businessRule)h+=' <small>('+esc(t('gen_tk_bus_rule'))+')</small>';
  else if(f.zf&&f.zf.classMultiplier)h+=' <small>('+esc(t('gen_class_mult',{cls:t(S.cls==='first'?'gen_cls_first':'gen_cls_bus'),pct:Math.round((f.zf.classMultiplier-1)*100)}))+')</small>';
  return h;
}
function ticket(id,accent,title,body,opts){opts=opts||{};
  return '<section class="ppc-ticket gen-t'+(opts.cls?' '+opts.cls:'')+'" id="'+id+'" style="--ticket-accent:'+accent+(opts.stubH?';--ticket-stub-h:'+opts.stubH:'')+'" aria-labelledby="'+id+'-h">'+
    '<div class="ppc-ticket__main"><div class="ppc-ticket__head"><h2 class="ppc-ticket__title" id="'+id+'-h" tabindex="-1">'+esc(title)+'</h2></div><div class="ppc-ticket__body">'+body+'</div></div>'+
    (opts.stub?'<div class="ppc-ticket__stub">'+opts.stub+'</div>':'')+'</section>';}
function fold(sum,inner,open){return '<details class="gen-more"'+(open?' open':'')+'><summary>'+esc(sum)+'</summary>'+inner+'</details>';}
function clamp(text){return '<p class="gen-clamp">'+esc(text)+'</p>';}
/* ticket price by class: only recorded fares of the selected class (trip_class 0/1/2); otherwise "fare not available for this class" */
var TRIP_CLASS={economy:0,business:1,first:2};
function classFares(FJ){var rows=(FJ&&FJ.provider==='on'?FJ.fares:[])||[];var want=TRIP_CLASS[S.cls];
  return rows.filter(function(f){if(f.trip_class==null)return S.cls==='economy';return Number(f.trip_class)===want;});}
function overHtml(){if(sdSvc()||!S.airline||!F)return '';var c=F.classify(S.airline,deskCtx(S.airline));if(!c||!c.over)return '';
  var mode=S.mode;return '<p class="gen-line gen-over"><b>'+esc(t(mode==='hold'?'gen_hold_over':'gen_cabin_over',{max:c.over.limit,total:c.over.total,pet:S.weight}))+'</b>'+(c.over.tip?' · '+esc(t(c.over.tip==='hold'?'gen_tip_hold':'gen_tip_cabin')):'')+'</p>';}
function classLabel(){return t({economy:'gen_cls_eco',business:'gen_cls_bus',first:'gen_cls_first'}[S.cls]||'gen_cls_eco');}
/* 17/12/2026 (Marc via Manager): Pet Desk airline comparison in 6 vertical columns (pcc-compare.js), same rows as the planner; it replaces
   the costs fold, the stub total, the official-fees fold and the seen-fares ticket. Screen and PDF (print) use the same table. */
var CMPX={pick:[],FJ:null,M:null,N:6,expanded:false};
function cmpIata(slug){var a=airlineById(slug);return a&&a.iata?a.iata:'';}
function cmpNorm(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');}
function cmpFare(slug){
  var FJ=CMPX.FJ;
  if(!FJ)return null;
  if(FJ.per_airline&&FJ.per_airline[slug])return FJ.per_airline[slug];
  var rows=classFares(FJ),i=cmpIata(slug),c=cmpAirline(slug),nm=cmpNorm(c?(c.short||c.name):airlineLabelRaw(slug));
  var m=rows.filter(function(f){return i?f.flight===i:(nm&&cmpNorm(String(f.airline||'').replace(/\s*\([A-Z0-9]{2}\)$/,''))===nm);});
  m.sort(function(a,b){return a.price-b.price;});return m[0]||null;
}
function cmpFee(slug,legs){
  var z=zoneFeeFor(slug,S.mode,S.cls),usd=z.state==='verified'&&/(^|\/)USD(\/|$)/.test(z.currency||'');
  if(!(usd&&z.businessRule)&&window.PCCCompare.parseFee){
    var fx=window.PCCCompare.parseFee(z,legs);
    if(fx)return {state:'verified',usd:fx.usd,min:fx.min,orig:fx.orig,rt:legs>1,note:z.classMultiplier?t('gen_class_mult',{cls:t('gen_cls_'+({business:'bus',first:'first'}[S.cls]||'eco')),pct:Math.round((z.classMultiplier-1)*100)}):''};
  }
  if(usd&&z.businessRule&&z.calc_amount!=null)return {state:'verified',usd:[z.calc_amount*legs,z.calc_amount*legs],rt:legs>1,note:t('gen_tk_bus_rule')!=='gen_tk_bus_rule'?t('gen_tk_bus_rule'):''};
  if(usd&&!z.from){var lo=z.amount!=null?z.amount:z.min,hi=z.amount!=null?z.amount:z.max;return {state:'verified',usd:[lo*legs,hi*legs],rt:legs>1,note:z.classMultiplier?t('gen_class_mult',{cls:t('gen_cls_'+({business:'bus',first:'first'}[S.cls]||'eco')),pct:Math.round((z.classMultiplier-1)*100)}):''};}
  if(z.state==='verified')return {state:'verified',text:feeAmountText(z)+(legs>1?' × '+legs:''),rt:legs>1};
  return {state:z.state==='not_published'?'not_published':'unverified',rt:legs>1};
}
var CMP_FEE_RX=/\b(USD|AUD|EUR|JPY|KRW|PHP|INR|THB|CAD|MXN|NZD|GBP|fee|fees)\b|[$€£¥₩]/i;
/* p15 (Marc, 19/12/2026): 100% reliability - an unconfirmed airline with NO observed fare on the requested route is kept only if our verified
   departure data documents it from the departure country toward the destination country (specific destination, or home carrier "*" of the departure country).
   A connection-hub catch-all (Turkish "*" = via IST) without confirmed route and without observed fare is never shown. */
function p15RouteDoc(slug){
  var DC=DPX&&DPX.airlines;if(!DC)return true;
  var e=DC[slug];if(!e)return false;
  var depC=p13DepCountry(),dst=p13ArrCountry();
  var c=e[depC];if(!c)return false;
  if(c[dst]||(dst==='US'&&c.HI))return true;
  if(Array.isArray(c['*'])&&c['*'].some(function(x){return typeof x==='string'&&x.indexOf('airline of this country')>=0;}))return true;
  return false;
}
function p15Keep(slug,G){
  if(G.allDirect.indexOf(slug)>-1)return true;
  var f=cmpFare(slug);if(f&&f.price>0)return true;
  return p15RouteDoc(slug);
}
function cmpCols(M){
  var G=deskGroups();
  // Strict exclusion (P1): exclude Virgin Atlantic & airlines accepting neither cabin nor hold; keep weight-exceeded visible with reason
  var rawPool=(sdSvc()?(G.allRaw||[]).concat(G.collapsed):G.direct.concat(G.unconfirmed).concat(G.collapsed)).filter(function(x,i,arr){return arr.indexOf(x)===i;}).filter(function(x){if(!x||x==='spirit')return false;if(x==='virgin-atlantic')return sdVirginOk(x);return true;});
  /* 19/12/2026 p6 (Marc via Manager, ask-defcil): cabin OR hold only (hold = accompanied checked baggage, hold === 'yes'; 'cargo' is not hold);
     weight above the limit with no alternative = not accepted; destination imposing manifested cargo (GB, AU...) = no compatible airline. */
  if(sdSvc()&&sdVirginOk('virgin-atlantic')&&rawPool.indexOf('virgin-atlantic')<0){var vsA=DRX&&DRX[S.dep]&&DRX[S.dep][S.to];if(Array.isArray(vsA)&&vsA.some(function(x){return x&&x.airline==='virgin-atlantic'&&(!S.arr||!x.dest_airport||x.dest_airport===S.arr);}))rawPool.push('virgin-atlantic');}
  var dropped={profile:0,cargo:0};
  var cargoDest=sdSvc()?false:window.PCCCompare.cargoCountry(S.to,FEES&&FEES.routes&&FEES.routes[S.to]);
  var pool=rawPool.filter(function(x){var c=G.CLS[x]||{};
    if(sdSvc()){if(!sdEligible(x)){dropped.profile++;return false;}return true;}
    if(c.cabin==='no'&&c.hold!=='yes'){dropped.cargo++;return false;}
    if(c.over&&!c.over.tip){dropped.profile++;return false;}
    if(cargoDest){dropped.cargo++;return false;}
    return true;});
  if(!sdSvc())pool=pool.filter(function(x){return p15Keep(x,G);});
  var fullPool=pool.slice();
  var priced=pool.filter(function(x){var f=cmpFare(x);return !!(f&&f.price>0);});
  if(priced.length)pool=pool.filter(function(x){return priced.indexOf(x)>-1;});
  /* p13 (Marc, 19/12/2026): Pro = every eligible airline, even without a recorded fare (shown with « fare not available ») */
  pool=fullPool.slice();
  var legs=Math.max(1,M.R.legs.length);
  function rank(x){var c=G.CLS[x]||{},tier=c.bucket==='collapsed'?2:(G.allDirect.indexOf(x)>-1?0:1);if(c.over)tier+=3;var f=cmpFare(x),fe=cmpFee(x,legs);
    return [tier,f?0:1,(f?f.price:0)+(fe.usd?fe.usd[0]:5000),airlineLabel(x)];}
  var RK={};pool.forEach(function(x){RK[x]=rank(x);});
  var ord=pool.slice().sort(function(a,b){var A=RK[a],B=RK[b];for(var i=0;i<3;i++)if(A[i]!==B[i])return A[i]-B[i];return String(A[3]).localeCompare(String(B[3]));});
  var maxShow=pool.length; /* p13 (Marc, 19/12/2026): Pet Desk Pro shows ALL eligible airlines at once (no 6 cap, no « See more », no « all airlines » checkbox) */
  var pick=CMPX.pick.slice(0,maxShow),out=[];
  for(var i=0;i<maxShow;i++){var p=pick[i];out[i]=p&&pool.indexOf(p)>-1&&out.indexOf(p)<0?p:null;}
  for(var j=0;j<maxShow;j++)if(!out[j]){for(var k=0;k<ord.length;k++)if(out.indexOf(ord[k])<0){out[j]=ord[k];break;}}
  if(!CMPX.pick.length&&S.airline&&pool.indexOf(S.airline)>-1&&out.indexOf(S.airline)<0&&maxShow)out[maxShow-1]=S.airline;
  var p15OffRoute=!pool.length&&rawPool.length>0&&!cargoDest&&rawPool.some(function(x){return !p15Keep(x,G);});
  return {cols:out.filter(Boolean),pool:pool,G:G,moreCount:Math.max(0,pool.length-CMPX.N),fullPool:fullPool,priced:priced,dropped:dropped,cargoDest:cargoDest,raw:rawPool.length,p15OffRoute:p15OffRoute};
}
function cmpModel(slug,M,G){
  var T=window.PCCCompare.labels(DL),c=G.CLS[slug]||{},ca=cmpAirline(slug),legs=Math.max(1,M.R.legs.length),FE=(FEES&&FEES.field)||{};
  var head={
    iata:cmpIata(slug),
    direct:G.allDirect.indexOf(slug)>-1,
    url:ca&&ca.page?BASE+ca.page.replace(/^\//,''):'',
    overWeight:!!c.over,
    overReason:c.over?t(S.mode==='hold'?'gen_hold_over':'gen_cabin_over',{max:c.over.limit,total:c.over.total,pet:S.weight}):'',
    weight:ca&&ca.weight_text?ca.weight_text:''
  };
  /* (1) Round-trip flight ticket (1 adult, chosen class, SerpApi Google Flights) */
  var f=cmpFare(slug),tk,sUrl=(CMPX.FJ&&CMPX.FJ.search_url)||'';
  if(CMPX.FJ&&CMPX.FJ.status==='unconfigured'){tk={kind:'unconfigured',cls:S.cls,url:sUrl};}
  else if(f&&f.price>0){
    var d1=f.departure_at||f.date||S.date,d2=f.return_at||S.retdate||'';
    var fd=d1?(fdate(String(d1).slice(0,10))+(d2?' → '+fdate(String(d2).slice(0,10)):'')):'';
    tk={kind:'ok',cls:S.cls,price:f.price,flightDate:fd,seenDate:f.collected_at?fdate(String(f.collected_at).slice(0,10)):'',exactDates:f.exact_dates!==false,source:'Google Flights',url:f.url||f.source_url||sUrl};
  } else {
    tk={kind:'none',cls:S.cls,url:sUrl};
  }
  /* (2) Round-trip pet fee */
  var fee=cmpFee(slug,legs);
  /* (3) Cabin conditions: ONLY what is allowed + RED highlighter critical clauses */
  var allowed=[],critical=[];
  if(c.cabin==='yes')allowed.push(T.cabin_ok+(ca&&ca.weight_text?' ('+ca.weight_text+')':''));
  if(c.hold==='yes')allowed.push(T.hold_ok);
  else if(c.hold==='cargo')allowed.push(T.cargo);
  if(!allowed.length)allowed.push(T.acc_check);
  if(c.hold==='no')critical.push(T.crit_no_hold);
  if(c.cabin==='no'&&(c.hold==='yes'||c.hold==='cargo'))critical.push(T.crit_hold_only);
  if(c.classNote)critical.push({label:airlineLabel(slug)+' · '+classLabel()+':',text:c.classNote,noTranslate:true});
  var cabin={allowed:allowed,critical:critical};
  /* (4) Estimated vet fees (excluded from official subtotal) */
  var vet=[],rt=FEES&&FEES.routes&&FEES.routes[S.to];
  if(S.from==='US'&&FE.clinic_health_certificate_usd){
    vet.push({label:T.clinic,usd:FE.clinic_health_certificate_usd});
    var favnOff=M.fees.some(function(x){return x.label===t('gen_fee_favn');});
    if(rt&&rt.needs_titer&&FE.clinic_favn_titer_usd&&!favnOff)vet.push({label:T.favn_clinic,usd:FE.clinic_favn_titer_usd});
  }
  /* (5) Official administrative fees */
  var admin=M.fees.filter(function(x){return !x.zstate;}).map(function(x){return {label:x.label,usd:x.amount>0?[x.amount,x.amount]:null,free:x.amount===0,src:x.src};});
  var X=FEES&&FEES.origin_export&&FEES.origin_export[S.from],xf=X&&X.rules&&X.rules.fee;
  if(xf&&xf.verified&&xf.value){
    var XC=window.PCCCompare.parseText(xf.value);
    if(XC)admin.push({label:T.exp_fee.split('{auth}').join(X.authority||S.from),usd:XC.usd,orig:XC.orig,src:xf.source});
    else admin.push({label:T.exp_fee.split('{auth}').join(X.authority||S.from),text:String(xf.value).replace(/\.$/,''),addText:String(xf.value).replace(/ per case\.?$/i,'').replace(/\.$/,''),src:xf.source});
  }
  var Dd=FEES&&FEES.destinations&&FEES.destinations[S.to],en=Dd&&Dd.entry&&Dd.entry[S.pet];
  if(en){var pq=['import_permit','quarantine'].map(function(k){return en[k]&&en[k].value;}).filter(Boolean).join(' ');
    if(pq&&CMP_FEE_RX.test(pq))admin.push({label:T.perm_q,html:'<span class="pcmp-unk">'+esc(T.perm_nv)+'</span>'});}
  var modeExact;
   if(sdSvc()){
     var sd=SDG[slug],Ls=sdGT(),unv=!sd||sd.status==='non_verifie'||sd.accepts_service_dogs!==true;
     fee=unv?{state:'unverified',text:Ls.to_verify}:{state:'verified',usd:[0,0],rt:true,text:Ls.free};
     allowed=[];critical=[];
     if(unv)critical.push(Ls.to_verify);else{allowed.push(Ls.accepted);if(sd.advance_notice)allowed.push(Ls.notice+sdGVal(sd.advance_notice));if(sd.forms_required&&sd.forms_required.length)allowed.push(Ls.forms+sd.forms_required.slice(0,2).map(sdGVal).join(' · '));}
     if(sdGCountryWarn())critical.push(sdGCountryWarn());
     cabin={allowed:allowed,critical:critical};
     head.overWeight=false;head.overReason='';head.weight='';if(head.url)head.url=head.url.split('#')[0]+'#service-dogs';
     modeExact='service';
   }
   var cmpOut={slug:slug,name:airlineLabel(slug),head:head,ticket:tk,fee:fee,cabin:cabin,vet:vet,admin:admin,modeExact:modeExact};if(sdSvc()){cmpOut.sdRec=SDG[slug]||null;cmpOut.sdTr=SDGTR;}return cmpOut;
 }
/* 19/12/2026 p6 (Marc via Manager, ask-defcil) */
function deskCountryUrl(){try{var c=CTXP&&(CTXP.countries||CTXP);if(Array.isArray(c)){var m=c.filter(function(y){return y.code===S.to;})[0];var pg=m&&m.pages&&(m.pages[DL]||m.pages.en);if(pg)return pg;}}catch(e){}
  var Dd=FEES&&FEES.destinations&&FEES.destinations[S.to];var u=Dd&&Dd.country_page;return u?(DL==='en'?u:'/'+DL+u):'';}
function deskSafeHtml(M,K){
  var rng=function(a,b){return a===b?money(a):money(a)+'–'+money(b);};
  var slug=K.fullPool[0]||S.airline||null,fees={admin:[],vet:[]};
  try{var m=cmpModel(slug||'',M,K.G);fees={admin:m.admin,vet:m.vet};}catch(e){}
  var o={lang:DL,pro:true,rng:rng,money:money,dep:S.dep,arr:S.arr||S.to,date:S.date,retdate:S.ret==='1'?S.retdate:'',cls:S.cls,country:cname(S.to),countryUrl:deskCountryUrl(),fees:fees,srcLabel:window.PCCCompare.labels(DL).src};
  if(sdSvc())o.serviceDog=true;
  if(!K.fullPool.length&&K.p15OffRoute){return window.PCCCompare.addingHtml(o);}
  if(!K.fullPool.length){
    if(K.cargoDest){o.reason='country';return window.PCCCompare.cargoHtml(o);}
    var zb='';try{zb=deskZeroHtml(true);}catch(e){zb='';}
    if(K.raw>0||(K.dropped&&K.dropped.profile)){o.reason='profile';o.zeroHtml=zb;return window.PCCCompare.cargoHtml(o);}
    o.zeroHtml=zb;return window.PCCCompare.zeroFeesHtml(o);
  }
  o.names=K.fullPool.map(airlineLabel);o.url=(CMPX.FJ&&CMPX.FJ.search_url)||'';
  return window.PCCCompare.noPriceHtml(o);
}
function cmpHtml(){
  var M=CMPX.M;if(!M)return '';var T=window.PCCCompare.labels(DL),K=cmpCols(M);CMPX.cols=K.cols;
  /* 19/12/2026 p6 (Marc via Manager, ask-defcil): safety nets instead of an empty / no-price table */
  if(!K.fullPool.length){CMPX.cols=[];return deskSafeHtml(M,K);} /* p13: eligible airlines without a fare are still listed */
  var opts=K.pool.map(function(x){var c=K.G.CLS[x]||{},g=c.bucket==='collapsed'?'check':(K.G.allDirect.indexOf(x)>-1?'direct':'unconf');return {slug:x,name:airlineLabel(x),label:airlineLabel(x)+(c.over?' ('+T.over_s+')':''),group:g,suffix:c.over?T.over_s:''};});
  return window.PCCCompare.html({serviceDog:sdSvc(),lang:DL,pro:true,title:false,species:S.pet,cls:S.cls,expanded:CMPX.expanded,moreCount:K.moreCount,
    rng:function(a,b){return a===b?money(a):money(a)+'–'+money(b);},money:money,
    cols:(function(){ /* p13 (Marc, 19/12/2026): sorted by ascending total; airlines without a fare last */
    var ms=K.cols.map(function(s){return cmpModel(s,M,K.G);}),TT=window.PCCCompare.totals;
    if(!TT)return ms;
    return ms.map(function(m,i){var x=TT(m);return {m:m,i:i,np:x.tk?0:1,t:x.tot[0]};}).sort(function(a,b){return a.np-b.np||a.t-b.t||a.i-b.i;}).map(function(o){return o.m;});
  })(),options:opts,groupOrder:['direct','unconf','check'],
    groupLabels:{direct:T.g_direct,unconf:T.g_unconf,check:T.g_check},
    srcLabel:T.src,fxDate:window.PCCCompare.fxDate(DL),fxSrc:window.PCCCompare.fxSrc()});
}
/* 19/12/2026 (Marc approved): "0 results + nearby departure airports" on the Desk (same compatible pool as the comparison columns) */
function deskPoolFor(iata){
  var sd=S.dep,sf=S.from;setDep(iata);
  try{var K=cmpCols({R:{legs:[1,2]}});return {n:K.fullPool.length,direct:K.fullPool.filter(function(x){return K.G.direct.indexOf(x)>-1;}).length,pool:K.fullPool};}
  finally{S.dep=sd;S.from=sf;var sel=$('#gen-dep');if(sel)sel.value=sd;}
}
function deskZeroHtml(force){
  readInputs();
  if(!S.arr||!$('#gen-arr'))return '';
  var r0=deskPoolFor(S.dep);if(r0.n>0&&!force)return '';
  var raw=airports(),list=(window.PCCCompare&&window.PCCCompare.majorAirports?window.PCCCompare.majorAirports(raw):raw);
  var a0=airportById(S.dep),ctry=(a0&&a0.country)||originCountryOf(S.dep);
  var alts=window.PCCCompare.zeroAlternatives(list,S.dep,ctry,deskPoolFor);
  window.PCC_ZERO_LAST={dep:S.dep,arr:S.arr,pool:r0.pool,alts:alts};
  return window.PCCCompare.zeroHtml(DL,S.dep,S.arr,alts);
}
function deskShowZero(){
  /* 19/12/2026 p6 (Marc via Manager, ask-defcil): 0 compatible airlines no longer stops the result: the client file is still produced so that
     entry formalities, dated checklist, official fees and vet estimates stay visible; the comparison area shows the cargo / 0-result safety net.
     Only when no airline at all can be attached (validation step 3 would fail) the result is rendered locally, without creating a file. */
  readInputs();
  var n=1;try{n=deskPoolFor(S.dep).n;}catch(e){n=1;}
  if(n>0)return false;
  renderAirlines();
  if(S.airline)return false;
  if(!validate(1)||!validate(2)||!validate(4))return false;
  var res=$('#gen-result');if(!res)return false;
  try{renderResult({pet_name:S.pet_name,route:{}},null,null);}catch(e){return false;}
  res.hidden=false;return true;
}
function cmpPaint(){var el=$('#gen-cmp-body');if(el)el.innerHTML=cmpHtml();}
function cmpPick(i,slug){var cur=(CMPX.cols||[]).slice(),j=cur.indexOf(slug);if(j>-1&&j!==i)cur[j]=cur[i];cur[i]=slug;CMPX.pick=cur;cmpPaint();}
function cmpMore(){CMPX.expanded=!CMPX.expanded;var aa=$('#gen-all-air');if(aa)aa.checked=CMPX.expanded;cmpPaint();}
function renderResult(P,J,FJ){
  var noClsFare=S.cls!=='economy'&&!classFares(FJ).length,SEEN=!!(FJ&&FJ.provider==='on'&&FJ.seen);
  /* p15 (Marc, 19/12/2026): the automatic airline must not be an off-route catch-all excluded from the comparison (e.g. Turkish on HND -> ICN) */
  CMPX.FJ=FJ;
  /* 01/01/2027 (Marc, 08:26): Pet Desk Pro flight list (Ignav first, every airline) rendered by pcc-desk-flights.js */
  try{window.PCCDeskFlightCtx=function(){return {dep:S.dep,arr:S.arr,to:S.to,date:S.date,retdate:S.ret==='1'?(S.retdate||''):'',cls:S.cls,
    policy:function(slug){var a=cmpAirline(slug);if(!a||!F)return null;var x=deskCtx(slug);
       /* Same route restrictions as the public planner on main (shared PCCAirlineFilter + pickCols). */
       if((slug==='tap-air-portugal'||slug==='tap')&&a.hold==='yes'&&/Lisbon[–-]Luanda pets always go as cargo\.\s*$/.test(String(a.hold_text||''))){
         a=Object.assign({},a);a.hold_text=S.to==='AO'?'Cargo only':'Yes. '+String(a.hold_text).replace(/Lisbon[–-]Luanda pets always go as cargo\.\s*$/,'').trim();
         x=Object.assign({},x,{airline:a});}
       var cc=F.classify(slug,Object.assign({},x,{mode:'cabin'})),ch=F.classify(slug,Object.assign({},x,{mode:'hold'}));
       if(!cc||!ch)return null;
       var cabin=cc.cabin,hold=ch.hold,zb=x.zones&&F.zoneBan?F.zoneBan(slug,x,x.zones):(cc.zoneBan||null);
       var all=!!(zb&&zb.all)||cc.bucket==='unavailable'||ch.bucket==='unavailable'||slug==='virgin-atlantic'||slug==='zipair'||slug==='peach';
        if(slug==='spirit')return {verified:true,allowed:false,refused:true};
        if(sdSvc()){var sdx=SDG[slug];if(slug==='virgin-atlantic'&&!sdVirginOk(slug))return {verified:true,allowed:false,refused:true};if(!sdx)return {verified:false,allowed:false,refused:false};if(!sdEligible(slug))return {verified:true,allowed:false,refused:true};if(sdx.status==='non_verifie')return {verified:false,allowed:false,refused:false,service:true};return {verified:true,allowed:true,refused:false,cabin:'yes',hold:'no',service:true};}
       var classNo=false;
       if(!x.cls||x.cls==='economy'){classNo=!!(x.route&&x.route.cabin_into===false)||a.cabin==='no';}
       else{var ce=F.classEntry(x.cls,slug,x.cabinClass);classNo=!!ce&&(ce.state==='no'||ce.state==='nocabin');}
       if((zb&&zb.cabin)||classNo||all)cabin='no';
       if((zb&&zb.hold)||all)hold='no';
       var cargoDest=window.PCCCompare&&window.PCCCompare.cargoCountry?window.PCCCompare.cargoCountry(S.to,x.route):['GB','UK','AU','NZ','SG','HK'].indexOf(String(S.to||'').toUpperCase())>-1||!!(x.route&&x.route.cabin_into===false&&x.route.cargo_only===true);
       var refused=all||cargoDest||(cabin==='no'&&hold!=='yes');
       if(refused)return {verified:true,allowed:false,refused:true,cabin:'no',hold:'no'};
       var ver=!(cabin==='unverified'&&(hold==='unverified'||!hold));
       return {verified:ver,allowed:cabin==='yes'||hold==='yes',refused:false,cabin:cabin,hold:hold};},
     airlineName:function(slug){var a=slug&&cmpAirline(slug);return a?(a.name||''):'';},
     shortName:function(slug){var a=slug&&cmpAirline(slug);return a?(a.short||a.name||''):'';}};};
    window.PCCDeskFlightsData={pro:!!(FJ&&(Array.isArray(FJ.flights)||FJ.per_airline)),FJ:FJ,key:S.dep+'>'+S.arr+'|'+S.date+'|'+(S.retdate||'')+'|'+S.cls+'|'+S.mode+'|'+S.pet};
    setTimeout(function(){try{document.dispatchEvent(new CustomEvent('pcc-desk-flights'));}catch(e){}},0);}catch(e){}
  try{var K15=cmpCols({R:{legs:[1,2]}});if(S.airline&&K15.pool.indexOf(S.airline)<0&&!p15Keep(S.airline,K15.G)){S.airline=K15.cols[0]||'';}}catch(e){}
  var M=model(),C=D.frame.countries,a=M.a,officialSum=0,unknown=0;
  var ck0=S.dep+'>'+S.to+'|'+S.mode+'|'+S.cls+'|'+S.pet;if(CMPX.key!==ck0){CMPX.key=ck0;CMPX.pick=[];}CMPX.M=M;CMPX.FJ=FJ;
  var officialHi=0;
  M.fees.forEach(function(f){if(f.calcAmount!=null){officialSum+=f.calcAmount;officialHi+=f.calcAmount;}else if(f.amount==null)unknown++;else{officialSum+=f.amount;officialHi+=(f.amountHi!=null?f.amountHi:f.amount);}});
  /* verified fees in a currency other than USD (MXN, TRY, CAD...) are never converted: show their own amount instead of a misleading $0 */
  var nonUsd=M.fees.filter(function(f){return f.amount==null&&f.calcAmount==null&&f.zstate==='verified'&&f.text;}).map(function(f){return f.text;});
  /* 15/12/2026 independent check E7 + minor: unknown fees are never counted as 0; ranges (Air Canada 100-120) are carried to the total */
  var unkStates=M.fees.filter(function(f){return f.amount==null&&f.calcAmount==null&&!(f.zstate==='verified'&&f.text);}).map(function(f){return f.zstate||'unverified';});
  function statusText(){return unkStates.length&&unkStates.every(function(x){return x==='not_published';})?(window.PCCStatus?window.PCCStatus.label('airline',DL):t('gen_st_unverified')):t('gen_st_unverified');}
  var tkCalc=M.fees.some(function(f){return f.zf&&f.zf.businessRule;});
  function totalText(n,hi){var parts=[];var hasRange=hi!=null&&hi>n;
    if(n>0||(!nonUsd.length&&!unkStates.length))parts.push(hasRange?money(n)+'–'+money(hi):money(n));
    parts=parts.concat(nonUsd);
    if(unkStates.length)parts.push(statusText());
    var out=parts.join(' + ');
    if(tkCalc&&(n>0||nonUsd.length))out+=' ('+t('gen_tk_calc')+')';
    return out;}
  var fareHi=null;
  var E=PPCEstimate.estimate({officialSum:officialSum,rows:classFares(FJ),chosenIata:a&&a.iata,chosenName:a&&akText(a.name)}),fare=E.mode==='included'?E.fare:null,total=E.total;
  var ico={ok:'<span class="gen-ok gen-big" aria-hidden="true">✓</span>',no:'<span class="gen-no gen-big" aria-hidden="true">✕</span>',cond:'<span class="gen-cond gen-big" aria-hidden="true">!</span>'}[M.status];
  var stLabel=t({ok:'gen_st_ok',no:'gen_st_no',cond:'gen_st_cond'}[M.status]);
  /* white-label header (agency, logo, verification QR) */
  var wl=(J&&J.white_label)||{},hd='';
  if(J){hd='<header class="gen-wl">'+(wl.logo_data_url?'<img class="gen-wl-logo" alt="'+esc(wl.agency_name)+'" src="'+esc(wl.logo_data_url)+'">':'')+
    '<div class="gen-wl-txt"><b>'+esc(wl.agency_name||J.agency_name||'')+'</b><span>'+esc(t('pr_pet'))+': '+esc(P.pet_name||S.pet_name)+' · '+esc(dxCname(S.from)+' → '+dxCname(S.to))+(P.client_ref?' · '+esc(P.client_ref):'')+'</span>'+
    '<span>Ref <code>'+esc(P.ref)+'</code> · '+esc(fdate((P.created_at||'').slice(0,10)))+(P.updated_at&&String(P.updated_at).slice(0,10)!==String(P.created_at||'').slice(0,10)?' · '+esc(UPD_LBL[DL]||UPD_LBL.en)+' '+esc(fdate(String(P.updated_at).slice(0,10))):'')+'</span></div>'+
    (J.verify_url&&typeof qrcode==='function'?'<div class="gen-qr">'+(function(){var q=qrcode(0,'M');q.addData(J.verify_url);q.make();return q.createSvgTag({cellSize:3,margin:1,scalable:true});})()+'<span>'+esc(t('qr_caption'))+'</span></div>':'')+'</header>';}
  /* 1 short answer */
  var why=M.why.length?'<ul class="gen-why">'+M.why.slice(0,3).map(function(w){return '<li>'+clamp(w.x)+(w.s?'<p class="gen-line">'+src(w.s)+'</p>':'')+'</li>';}).join('')+'</ul>'+(M.why.length>3?fold(t('gen_more_n',{n:M.why.length-3}),'<ul class="gen-why">'+M.why.slice(3).map(function(w){return '<li><p>'+esc(w.x)+'</p>'+(w.s?'<p class="gen-line">'+src(w.s)+'</p>':'')+'</li>';}).join('')+'</ul>'):''):'';
  var nx=M.next?'<p class="gen-next"><span class="gen-lbl">'+esc(t('gen_next'))+'</span><b>'+esc(fdate(M.next.date))+'</b> · '+esc(t('gen_in_days',{n:days(M.next.date,today())}))+'</p>'+(sdSvc()&&M.next.id==='airline_book'?sdGDeadlineHtml():clamp(M.next.text))+'<p class="gen-line">'+src(M.next.source)+'</p>':'<p class="gen-next"><span class="gen-lbl">'+esc(t('gen_next'))+'</span>'+esc(t('gen_next_none'))+'</p>';
  var br='<ul class="gen-sum">'+M.fees.map(function(f){return '<li><span>'+esc(f.label)+(f.qty>1?' × '+f.qty:'')+'</span><b>'+(f.zstate?feeShow(f):f.amount==null?esc(t('gen_fee_tbd')):esc(money(f.amount)))+'</b></li>';}).join('')+
    '<li><span>'+esc(SEEN?(fare?t('gen_seen_sum',{airline:akText(a.name),date:fdate(fare.date)}):noClsFare?seenMsg():t('gen_seen_nofare_air',{airline:a?akText(a.name):''})):
      fare?t('gen_sum_fare_air',{airline:akText(a.name),date:fdate(fare.date),age:faresAge(fare)}):t(E.mode==='other'?'gen_sum_notincl':noClsFare?'gen_fare_noclass':'gen_sum_nofare',{cls:classLabel()}))+'</span><b>'+(fare?esc(money(fare.price)):esc(t('gen_fare_notincl')))+'</b></li></ul>';
  var stub='<div class="gen-stub"><span class="gen-lbl">'+esc(t(E.mode==='included'?'gen_total':'gen_total_fees'))+'</span><b class="gen-total">'+esc(totalText(total,total+(officialHi-officialSum)))+'</b><em class="gen-chip gold">'+esc(t('gen_estimate'))+'</em></div>';
  var plus='';
  if(SEEN&&E.mode==='other'){var sf=E.fare;plus='<p class="gen-plus"><b>'+esc(t('gen_seen_other',{airline:fareName(E.otherName||sf.airline),price:money(sf.price),date:fdate(sf.date),chosen:E.chosenName||''}))+'</b> <em class="gen-chip gold">'+esc(t('gen_seen_label'))+'</em> '+seenLink(sf.source_url)+'</p>';}
  else if(SEEN&&E.mode==='none')plus='<p class="gen-plus"><b>'+esc(seenMsg())+'</b>'+(FJ.search_url?' '+seenLink(FJ.search_url,'gen_seen_search'):'')+'</p>';
  else if(E.mode==='other'){var pf=E.fare,pk=E.otherName?(E.chosenName?'gen_plus_other':'gen_plus_other_nochosen'):'gen_plus_noname';
    plus='<p class="gen-plus"><b>'+esc(t(pk,{price:money(pf.price),airline:E.otherName,chosen:E.chosenName}))+'</b> <span class="gen-plus-age">'+esc(fdate(pf.date))+' · '+esc(faresAge(pf))+(pf.collected_at?' · '+esc(t('pr_fares_recorded',{date:faresUtc(pf.collected_at)})):'')+'</span> '+live(pf.source_url)+'</p>';}
  else if(E.mode==='none'&&FJ&&FJ.provider==='on')plus='<p class="gen-plus"><b>'+esc(noClsFare?t('gen_fare_noclass',{cls:classLabel()}):t('pr_fares_none'))+'</b>'+(FJ.search_url?' '+live(FJ.search_url):'')+'</p>';
  var short=ticket('gen-answer','#8b9ce2',t('gen_answer_h'),
    '<p class="gen-status gen-status-'+M.status+'">'+ico+'<b>'+esc(stLabel)+'</b></p>'+why+nx+(sdSvc()&&(!M.next||M.next.id!=='airline_book')?sdGDeadlineHtml():'')+
    '',
    {cls:'gen-answer gen-featured gen-st-'+M.status});
  /* 2 itinerary */
  var it='<ul class="gen-legs">'+M.R.legs.map(function(l){return '<li><span class="gen-lbl">'+esc(t(l.n===1?'gen_leg_out':'gen_leg_back'))+'</span><b>'+esc(dxCname(l.from)+' → '+dxCname(l.to))+'</b> · '+esc(l.date?fdate(l.date):t('gen_no_date'))+'</li>';}).join('')+'</ul>'+
    (a?'<p class="gen-line"><span class="gen-lbl">'+esc(t('gen_airline'))+'</span><b>'+akHtml(a.name)+'</b>'+' · <span class="gen-chip gen-cls">'+esc(classLabel())+'</span> · '+(sdSvc()?((SDG[S.airline]&&SDG[S.airline].accepts_service_dogs===true&&SDG[S.airline].status!=='non_verifie')?'<span class="gen-ok">✓ '+esc(sdGT().accepted)+'</span>':'<span>'+esc(sdGT().to_verify)+'</span>'):((S.mode==='hold'?(holdOf(a)==='yes'||holdOf(a)==='cargo'):cabinOk(a,S.pet))?'<span class="gen-ok">✓ '+esc(t(S.mode==='hold'?(holdOf(a)==='cargo'?'gen_air_cargo':'gen_air_hold'):'gen_air_cabin'))+'</span>':(S.mode==='hold'&&holdOf(a)!=='no')?statusBadge('unverified'):'<span class="gen-no">✕ '+esc(t(S.mode==='hold'?'gen_air_nohold':'gen_air_nocabin'))+'</span>'))+'</p>'+
    overHtml()+
      clamp(dxText((a.max_weight_cabin_lb_kg||'')+(a.underseat_soft_dims_in_cm?' · '+(ENGINE.formatDimList?ENGINE.formatDimList(a.underseat_soft_dims_in_cm,DL):a.underseat_soft_dims_in_cm.join(' / ')):'' )))+'<p class="gen-line">'+src(a.official_policy_url,t('gen_src_airline'))+(a.last_verified?' · '+esc(t('pr_src_checked',{date:a.last_verified})):'')+'</p>':'')+
    (entrySummary(S.to)?fold(t('gen_entry_h',{country:cname(S.to)}),clamp(entrySummary(S.to))+entryAuth(C[S.to].entry_authority).map(function(e){return '<p class="gen-line">'+src(e[1],dxAuth(e[0]))+'</p>';}).join('')):'');
  /* 3 official fees */
  var fe='<ul class="gen-rows">'+M.fees.map(function(f){return '<li'+(f.zf&&f.zf.businessRule&&f.zf.calc_amount!=null?' data-tk-calc="'+esc(String(f.zf.calc_amount))+'"':'')+'><div class="gen-row-top"><span>'+esc(f.label)+(f.qty>1&&!f.zstate?' · '+esc(t('gen_per_dir',{n:f.qty,unit:money(f.unit)})):'')+'</span><b>'+(f.zstate?feeShow(f):f.amount==null?esc(t('gen_fee_tbd')):esc(money(f.amount)))+'</b></div>'+
    (f.note?clamp(dxText(ENGINE.clientText?ENGINE.clientText(f.note,DL):f.note)):'')+'<p class="gen-line">'+src(f.src)+(f.checked?' · '+esc(t('pr_src_checked',{date:f.checked})):'')+'</p></li>';}).join('')+'</ul><p class="gen-note">'+esc(t('gen_fees_note'))+'</p>';
  /* 4 dated checklist */
  var ck='<ol class="gen-check">'+M.steps.map(function(s){var late=s.date&&s.date<today();
    return '<li class="'+(late?'late':'')+'"><div class="gen-row-top"><span><em class="gen-chip">'+esc(s.when)+'</em> <b>'+esc(s.date?fdate(s.date):t('gen_no_date'))+'</b>'+(late?' <span class="gen-no">✕ '+esc(t('gen_late'))+'</span>':'')+'</span><span class="gen-leg">'+esc(s.legLabel)+'</span></div>'+
      (sdSvc()&&s.id==='airline_book'?sdGDeadlineHtml():clamp((ENGINE.clientText?ENGINE.clientText(s.text,DL):s.text)))+'<p class="gen-line">'+src(s.source)+'</p></li>';}).join('')+'</ol>';
  var FJc=FJ?Object.assign({},FJ,{fares:classFares(FJ)}):FJ,fh=faresHtml(FJc);
  /* minor (independent check): one coherent fare message. Business/First without fares for that class -> "Fare not available for this class" everywhere */
  if(fh&&noClsFare)fh=SEEN?seenFaresHtml({fares:[],search_url:FJ.search_url}):'<p class="gen-nofare"><b>'+esc(t('gen_fare_noclass',{cls:classLabel()}))+'</b></p>';
  if(fh)fh='<p class="gen-line gen-clsline"><span class="gen-lbl">'+esc(t('gen_class'))+'</span><b>'+esc(classLabel())+'</b></p>'+fh;
  var srcs=[];function addS(u,l){if(u&&!srcs.some(function(x){return x[0]===u;}))srcs.push([u,l]);}
  M.fees.forEach(function(f){addS(f.src,f.label);});M.steps.forEach(function(s){addS(s.source,host(s.source).split('/')[0]);});entryAuth(C[S.to].entry_authority).forEach(function(e){addS(e[1],dxAuth(e[0]));});
  var sl='<ul class="gen-srcs">'+srcs.map(function(s){return '<li>'+src(s[0],s[1])+'</li>';}).join('')+'</ul><p class="gen-note">'+esc(t('pr_src_note'))+'</p>';
  var CT=window.PCCCompare.labels(DL);
  $('#gen-out').innerHTML=hd+sdGCountryHtml()+short+
    ticket('gen-compare','#7eb8c4',CT.h,'<div id="gen-flights" class="pdf-host"></div><div id="gen-cmp-body">'+cmpHtml()+'</div>'+fold(CT.sources,sl,false))+
    ticket('gen-itin','#8b9ce2',t('gen_itin_h'),it)+
    '<div class="gen-folds">'+
      '<details class="gen-foldline gen-fold-check"><summary><span class="gen-dot" aria-hidden="true"></span>'+esc(t('gen_check_h'))+' · '+esc(t('gen_check_sum',{n:M.steps.length}))+'</summary>'+ck+'</details>'+
    '</div>'+

    '<section class="gen-copies-wrap" id="gen-copies-wrap" hidden><h2 class="gen-copies-h">'+esc(t('gen_copies_h'))+'</h2><div id="gen-copies"></div></section>'+
    '<p class="gen-legal">'+esc(t('note'))+'</p>';
  window.PCCCompare.bind($('#gen-out'),cmpPick,cmpMore);
  if(window.PCCLayout&&window.PCCLayout.desk)window.PCCLayout.desk();
  if(window.PCCDeskAfter){var pda=window.PCCDeskAfter;window.PCCDeskAfter=null;pda();} /* 16/12/2026 pcc-gen2col.js */
  $('#gen-print').disabled=false;
  copies(P);
}
/* bilingual client copies (public Passport engine pages, same-origin, as before) — printed after the sources */
var LP={en:'',es:'es/',it:'it/'},NAMES={en:'English',es:'Español',it:'Italiano'};
var KEPT=(function(){try{return localStorage.getItem('ppc_lang');}catch(e){return null;}})();
function restoreLang(){try{if(KEPT===null)localStorage.removeItem('ppc_lang');else localStorage.setItem('ppc_lang',KEPT);}catch(e){}}
window.addEventListener('pagehide',restoreLang);
function copies(P){
  var langs=(P.langs||[]).filter(function(l){return LP.hasOwnProperty(l);});if(!langs.length)return;
  var params=new URLSearchParams(),r=P.route||{};['from','to','state','airline','pet','date','retdate'].forEach(function(k){if(r[k]!=null&&r[k]!=='')params.set(k,r[k]);});params.set('return',(r.ret==='1'||r.ret===1||r.ret===true)?'1':'0');
  fetch(BASE+'assets/css/passport.css').then(function(r){return r.text();}).then(function(css){
    css=css.replace(/@media print\{[\s\S]*?\n\}/,'').replace(/#ppc-passport #pass\{display:none\}/g,'').replace(/#pass\{display:none\}/g,'').replace(/#pass/g,'.gen-pass');
    var st=document.createElement('style');st.textContent='@media print{'+css+'}';document.head.appendChild(st);}).catch(function(){});
  var hostEl=$('#gen-copies');langs.forEach(function(l,i){
    var sec=document.createElement('section');sec.className='gen-copy';sec.setAttribute('lang',l);sec.innerHTML='<p class="gen-lbl">'+esc(NAMES[l])+'</p><div class="gen-pass" id="gen-pass-'+i+'"></div>';hostEl.appendChild(sec);
    var fr=document.createElement('iframe');fr.className='gen-src-frame';fr.setAttribute('aria-hidden','true');fr.tabIndex=-1;fr.src=BASE+LP[l]+'passport/?'+params.toString();
    fr.onload=function(){restoreLang();var n=0;(function wait(){try{var p=fr.contentDocument.getElementById('pass');
      if(p&&p.innerHTML.length>500){[].slice.call(p.querySelectorAll('canvas')).forEach(function(c){try{var im=fr.contentDocument.createElement('img');im.src=c.toDataURL();c.replaceWith(im);}catch(e){}});
        $('#gen-pass-'+i).innerHTML=p.innerHTML;fr.remove();restoreLang();$('#gen-copies-wrap').hidden=false;return;}}catch(e){}
      if(++n<80)setTimeout(wait,100);})();};document.body.appendChild(fr);});
}

/* ---------- open / create ---------- */
/* p14 (Marc, 19/12/2026): Pet Desk Pro calculation overlay (same pattern as the planner loading state), closed in a finally block */
function p14Hide(){try{if(window.PCCCalcOverlay)window.PCCCalcOverlay.hide();}catch(e){}}
function openRef(ref){
  $('#gen-out').innerHTML='<p class="gen-wait">'+esc(t('gen_loading'))+'</p>';S._ref=ref;goto(5);
  call('passport',{ref:ref}).then(function(j){
    if(j._status!==200){$('#gen-out').innerHTML='<p class="gen-msg">'+esc(t('gen_err_open'))+' <a href="../">Pet Desk</a>'+(DL==='ja'?'。':'.')+'</p>';p14Hide();return;}
    var P=j.passport,r=P.route||{};
    if(r.dep&&airportById(r.dep))setDep(r.dep);
    S.from=r.from||S.from;S.to=r.to||S.to;S.state=r.state||'';S.airline=r.airline||'';S.pet=r.pet||'dog';S.date=r.date||'';S.ret=r.ret==='1'?'1':'0';S.retdate=r.retdate||'';S.pet_name=P.pet_name||'';
    if(S.airline&&!airlineById(S.airline)){var m=(D.airlines||[]).filter(function(a){return a.iata===String(S.airline).toUpperCase();})[0];S.airline=m?m.id:'';}
    var go=function(FJ){renderResult(P,j,FJ);};
    if(j.plan==='pro'){var rDate=S.retdate||(function(){if(!S.date)return '';var d=new Date(S.date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+7);return d.toISOString().slice(0,10);})();call('pro-fares',{from:S.dep,dest_airport:S.arr,depart_date:S.date,return_date:rDate,cls:S.cls,airlines:deskSelectable()}).then(function(f){go(f._status===200?f:null);}).catch(function(){go(null);}).finally(p14Hide);}else{try{go(null);}finally{p14Hide();}}
    try{history.replaceState(null,'','?ref='+encodeURIComponent(ref));}catch(e){}
  }).catch(function(){p14Hide();});
}
/* 16/12/2026 (Marc via Manager, point H): a recalculation updates the open client file (same reference, same QR code,
   modification date updated) instead of creating a new one. A new file is created only on the first calculation,
   after « New client file », or with « Save as new client file » (forceNew). */
var UPD_LBL={en:'updated',fr:'modifié le',es:'modificado el',de:'geändert am',it:'modificato il',ja:'更新日'};
/* p12: server requires a pet name -> send the species label (Dog / Chien / …) when the optional field is empty */
function p12PetName(){return S.pet_name||t(S.pet==='cat'?'gen_pet_cat':'gen_pet_dog');}
var P12_NOTE={
 noagency:{en:'Client file not saved yet: add your agency name in My Desk to get the reference and QR code. Your results are shown below.',fr:'Dossier client pas encore enregistré : ajoutez le nom de votre agence dans Mon Desk pour obtenir la référence et le code QR. Vos résultats sont affichés ci-dessous.',es:'Expediente aún no guardado: añada el nombre de su agencia en Mi Desk para obtener la referencia y el código QR. Sus resultados se muestran abajo.',de:'Kundenakte noch nicht gespeichert: Tragen Sie Ihren Agenturnamen in Mein Desk ein, um Referenz und QR-Code zu erhalten. Ihre Ergebnisse sehen Sie unten.',it:'Fascicolo cliente non ancora salvato: aggiunga il nome della sua agenzia in Il mio Desk per ottenere il riferimento e il codice QR. I risultati sono mostrati qui sotto.',ja:'顧客ファイルはまだ保存されていません。参照番号とQRコードを取得するには、「マイデスク」で代理店名を登録してください。結果は下に表示されています。'},
 other:{en:'Client file not saved on the server this time. Your results are shown below; click “Calculate my plan” again to retry.',fr:'Dossier client non enregistré sur le serveur cette fois-ci. Vos résultats sont affichés ci-dessous ; cliquez de nouveau sur « Calculer mon plan » pour réessayer.',es:'El expediente no se guardó en el servidor esta vez. Sus resultados se muestran abajo; pulse de nuevo «Calcular mi plan» para reintentar.',de:'Die Kundenakte wurde diesmal nicht auf dem Server gespeichert. Ihre Ergebnisse sehen Sie unten; klicken Sie erneut auf „Meinen Plan berechnen“.',it:'Il fascicolo cliente non è stato salvato sul server questa volta. I risultati sono mostrati qui sotto; prema di nuovo «Calcola il mio piano» per riprovare.',ja:'今回は顧客ファイルをサーバーに保存できませんでした。結果は下に表示されています。もう一度「プランを計算」を押してください。'}};
/* p12: a backend refusal (e.g. 400 agency_name_required) or a network error never hides the results: render them locally with a visible notice */
function p12Local(err){
  var b=$('#gen-create');if(b){b.disabled=false;b.textContent=t('gen_create');}
  var route={from:S.from,dep:S.dep,to:S.to,state:S.state,airline:S.airline,pet:S.pet,date:S.date,ret:S.ret,retdate:S.ret==='1'?S.retdate:''};
  var P={pet_name:S.pet_name||'',client_ref:S.client_ref,route:route,langs:[S.l1,S.l2],created_at:new Date().toISOString()};
  var NN=P12_NOTE[err==='agency_name_required'?'noagency':'other'];var note=NN[DL]||NN.en;
  var go=function(FJ){try{goto(5);try{renderResult(P,null,FJ);}catch(e){if(window.console)console.error(e);}
    var out=$('#gen-out');if(out){var n=document.createElement('p');n.className='gen-msg p12-local-note';n.id='p12-local-note';n.setAttribute('role','status');n.textContent=note;out.insertBefore(n,out.firstChild);}
    $('#gen-result').hidden=false;}finally{p14Hide();}};
  if(ACC&&ACC.plan==='pro'){var rDate=S.retdate||'';if(!rDate&&S.date){var d=new Date(S.date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+7);rDate=d.toISOString().slice(0,10);}
    call('pro-fares',{from:S.dep,dest_airport:S.arr,depart_date:S.date,return_date:rDate,cls:S.cls,airlines:deskSelectable()}).then(function(f){go(f._status===200?f:null);}).catch(function(){go(null);});}else go(null);
}
function create(forceNew){
  if(!validate(4)){p14Hide();return;}
  /* p12: Pro account without agency name -> the server would refuse (400 agency_name_required): render locally straight away, no failed request */
  if(ACC&&ACC.plan==='pro'&&!String(ACC.agency_name||'').trim()){readInputs();p12Local('agency_name_required');return;}
  if(S._ref&&forceNew!==true)return updateOpen();
var b=$('#gen-create');b.disabled=true;b.textContent=t('gen_creating');
  var route={from:S.from,dep:S.dep,to:S.to,state:S.state,airline:S.airline,pet:S.pet,date:S.date,ret:S.ret,retdate:S.ret==='1'?S.retdate:''};
  call('issue',{route:route,langs:[S.l1,S.l2],client_ref:S.client_ref,pet_name:p12PetName(),species:S.pet}).then(function(j){
    b.disabled=false;b.textContent=t('gen_create');
    if(j._status===200&&j.ref){try{localStorage.setItem('pd_home',S.from);}catch(e){}openRef(j.ref);}
    else if(ACC&&ACC.plan==='pro'&&j.error!=='quota_reached'){p12Local(j.error);}
    else {msg(4,t('err_'+(j.error==='quota_reached'?'quota':(j.error||'generic'))));if(window.PCCDeskAfter){var pf=window.PCCDeskAfter;window.PCCDeskAfter=null;pf();}p14Hide();}
  }).catch(function(){b.disabled=false;b.textContent=t('gen_create');p14Hide();});
}
function updateOpen(){
  var ref=S._ref,b=$('#gen-create');b.disabled=true;b.textContent=t('gen_creating');
  var route={from:S.from,dep:S.dep,to:S.to,state:S.state,airline:S.airline,pet:S.pet,date:S.date,ret:S.ret,retdate:S.ret==='1'?S.retdate:''};
  call('passport-update',{ref:ref,route:route,langs:[S.l1,S.l2],client_ref:S.client_ref,pet_name:p12PetName(),species:S.pet}).then(function(j){
    b.disabled=false;b.textContent=t('gen_create');
    if(j._status===200&&j.ref){openRef(j.ref);return;}
    if(j._status===404&&j.error==='action'){ /* server not yet updated: previous behaviour (a new file) */ S._ref=null;create(true);return;}
    if(j._status===404){S._ref=null;create(true);return;}
    if(ACC&&ACC.plan==='pro'){p12Local(j.error);return;}
    msg(4,t('err_'+(j.error||'generic')));p14Hide();
  }).catch(function(){b.disabled=false;b.textContent=t('gen_create');p14Hide();});
}
function prefill(){
  var ps=(ACC&&ACC.passports)||[],home='US',cnt={};
  ps.forEach(function(p){var f=p.route&&p.route.from;if(f)cnt[f]=(cnt[f]||0)+1;});
  var best=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a];})[0];try{home=best||localStorage.getItem('pd_home')||'US';}catch(e){home=best||'US';}
  if(D.frame.countries[home])S.from=home;if(S.to===S.from)S.to=S.from==='FR'?'US':'FR';
  fillDep();setDep(S.dep);setArr(S.arr);fill($('#gen-from'),countries(),S.from);if($('#gen-to'))fill($('#gen-to'),countries(),S.to);
  /* 16/12/2026: same destination search as the planner (country in 6 languages, city, IATA); no match = notice, never a random country */
  if(window.PCCCompare&&window.PCCCompare.attachAirportCombo){if($('#gen-dep'))window.PCCCompare.attachAirportCombo($('#gen-dep'),DL);if($('#gen-arr'))window.PCCCompare.attachAirportCombo($('#gen-arr'),DL);}
  var fw=$('#gen-from');if(fw&&fw.closest('label'))fw.closest('label').hidden=true;
  fill($('#gen-state'),[['',t('gen_state_none')]].concat((D.frame.us_states||[]).map(function(s){return [s.code,s.name];})),S.state);syncState();
  var last=ps[0];
  if(last&&last.route){var r=last.route,C=D.frame.countries;var lb=$('#gen-last');lb.hidden=false;
    lb.querySelector('span').textContent=t('gen_last',{who:(last.pet_name||last.client_ref||last.ref),route:(C[r.from]?C[r.from].name:r.from)+' → '+(C[r.to]?C[r.to].name:r.to)});
    lb.querySelector('button').onclick=function(){
      if(D.frame.countries[r.from])S.from=r.from;if(D.frame.countries[r.to])S.to=r.to;S.state=r.state||'';S.pet=r.pet==='cat'?'cat':'dog';S.ret=r.ret==='1'?'1':'0';
      S.airline=airlineById(r.airline)?r.airline:'';$('#gen-from').value=S.from;$('#gen-to').value=S.to;$('#gen-state').value=S.state;syncState();
      $$('input[name="gen-pet"]').forEach(function(x){x.checked=x.value===S.pet;});$$('input[name="gen-trip"]').forEach(function(x){x.checked=x.value===S.ret;});
      if(last.pet_name&&!$('#gen-petname').value)$('#gen-petname').value=last.pet_name;
      lb.querySelector('button').textContent=t('gen_last_done');};}
  var d=new Date();d.setUTCDate(d.getUTCDate()+45);var d2=new Date(d.getTime());d2.setUTCDate(d2.getUTCDate()+7);$('#gen-date').min=today();$('#gen-retdate').min=today();if(!$('#gen-date').value)$('#gen-date').value=d.toISOString().slice(0,10);if(!$('#gen-retdate').value)$('#gen-retdate').value=d2.toISOString().slice(0,10);
}
/* static text: the page ships translated for the language when the string exists; this keeps it in step (and falls back to EN) */
function staticText(){
  $$('[data-gen-t]').forEach(function(el){var s=(el.getAttribute('data-gen-pre')||'')+t(el.getAttribute('data-gen-t'));
    if(el.children.length){var n=el.firstChild;while(n&&n.nodeType!==3)n=n.nextSibling;if(n)n.nodeValue=s;}else el.textContent=s;});
  document.title=t('gen_h1')+' · Pet Desk | PetPolicyCheck';
}
function init(){
  staticText();
  if(!D||!ENGINE){return;}
  if(!sess.token){$('#gen-login').hidden=false;$('#gen-wizard').hidden=true;$('.gen-steps').hidden=true;return;}
  var gj=function(u){return fetch(BASE+u).then(function(r){if(!r.ok)throw new Error(u);return r.json();}).catch(function(){return null;});};
  var loadDirect=function(){return gj('assets/data/direct-routes-index.json').then(function(idx){
    var files=idx&&Array.isArray(idx.files)?idx.files:[];
    if(!files.length)return gj('assets/data/pcc-direct-routes.json');
    return Promise.all(files.map(function(f){return gj('assets/data/'+f);})).then(function(parts){
      var m={},any=false;
      parts.forEach(function(d){if(!d||typeof d!=='object')return;any=true;
        Object.keys(d).forEach(function(dep){if(dep.charAt(0)==='_'||!d[dep]||typeof d[dep]!=='object'||Array.isArray(d[dep]))return;
          var tgt=m[dep]=m[dep]||{};
          Object.keys(d[dep]).forEach(function(c){if(!Array.isArray(d[dep][c]))return;var lst=tgt[c]=tgt[c]||[],seen={};
            lst.forEach(function(x){seen[x.airline+'>'+x.dest_airport]=1;});
            d[dep][c].forEach(function(x){if(x&&!seen[x.airline+'>'+x.dest_airport]){seen[x.airline+'>'+x.dest_airport]=1;lst.push(x);}});});});});
      return any?m:gj('assets/data/pcc-direct-routes.json');});});};
  Promise.all([gj('assets/data/pcc-fees-rules.json?v=20270101jetblue3'),
    gj('airlines/data/compare-airlines.json?v=20270101jetblue3'),call('me'),gj('assets/data/pcc-airports.json?v=20261226ma1'),gj('assets/data/pcc-country-airlines.json?v=20261226ma1'),loadDirect(),gj('assets/data/pcc-departure-countries.json?v=20261222a5'),gj('assets/data/pcc-airport-operators.json'),
    gj('assets/data/cabin-class.json?v=20261222a5'),gj('assets/data/airline-zones.json?v=20270101jetblue3'),gj('assets/data/pcc-countries.json?v=20261226ma1'),gj('assets/data/desk-texts.json'),gj('assets/data/desk-i18n.json?v=20270101jetblue3'),gj('assets/data/pcc-fx-rates.json?v=20261217c3')]).then(function(v){if(window.PCCCompare&&window.PCCCompare.setFx)window.PCCCompare.setFx(v[13]);
    FEES=v[0]||{};CMP=v[1]||{airlines:[]};APX=v[3];CAX=v[4];DRX=v[5];DPX=v[6];OPX=v[7];CLX=v[8];ZNX=v[9];CTXP=v[10];TXT=v[11];DX=v[12];dxApplyLabels(); /* 15/12/2026: indices shifted back after pcc-airport-operators.json was added (5c72eedbf) - desk-i18n.json labels were never applied */
    if(F&&F.setZones)F.setZones(ZNX);
    var me=v[2];if(me._status!==200){if(me._status===401){try{localStorage.removeItem('pd_plan');document.documentElement.classList.remove('ppc-pro','ppc-pro-wait');['ppc-pro-bar','ppc-pro-banner'].forEach(function(id){var e=document.getElementById(id);if(e)e.remove();});}catch(e){}}$('#gen-login').hidden=false;$('#gen-wizard').hidden=true;$('.gen-steps').hidden=true;return;}
    ACC=me.account;try{if(ACC)localStorage.setItem('pd_plan',JSON.stringify({plan:ACC.plan||'',at:Date.now(),u:ACC.usage_tracking===true?1:0}));}catch(e){}try{if(ACC){if(ACC.plan==='pro'){document.documentElement.classList.add('ppc-pro');if(!document.getElementById('ppc-pro-bar')||document.getElementById('ppc-pro-bar').classList.contains('is-wait')){if(!document.querySelector('script[src*="ppc-pro.js"]')){var psc=document.createElement('script');psc.src='/assets/js/ppc-pro.js?v=20261219p11';psc.async=true;(document.head||document.documentElement).appendChild(psc);}}}else{document.documentElement.classList.remove('ppc-pro');}}}catch(e){}if(ACC&&ACC.agency_name)$('#gen-agency').textContent=ACC.agency_name;
    prefill();
    var ref=new URLSearchParams(location.search).get('ref');if(ref)openRef(ref);else goto(1);window.PCCDeskReady=true;try{document.dispatchEvent(new CustomEvent('pccdesk-ready'));}catch(e){}
  });
  $$('.gen-next-btn').forEach(function(b){b.addEventListener('click',function(){var s=Number(b.getAttribute('data-to'))-1;if(validate(s))goto(s+1);});});
  $$('.gen-back').forEach(function(b){b.addEventListener('click',function(){goto(Number(b.getAttribute('data-to')));});});
  $$('.gen-steps button').forEach(function(b,i){b.addEventListener('click',function(){if(i+1<=STEP||(i===4&&S._ref))goto(i+1);});});
  if($('#gen-dep'))$('#gen-dep').addEventListener('change',function(){setDep(this.value);syncState();});if($('#gen-arr'))$('#gen-arr').addEventListener('change',function(){setArr(this.value);syncState();});
  ['gen-weight','gen-crate','gen-mode','gen-class'].forEach(function(id){var e=$('#'+id);if(e)e.addEventListener('change',function(){readInputs();renderAirlines();});});$('#gen-to').addEventListener('change',function(){S.to=this.value;syncState();});
  $$('input[name="gen-trip"]').forEach(function(x){x.addEventListener('change',function(){$('#gen-ret-wrap').hidden=this.value!=='1';});});
  if($('#gen-all-air'))$('#gen-all-air').addEventListener('change',function(){readInputs();renderAirlines();if($('#gen-cmp-body'))cmpPaint();});
  $('#gen-air-list').addEventListener('change',function(e){if(e.target.name==='gen-airline'){S.airline=e.target.value;S.airTouched=true;}});
  $('#gen-air-list').addEventListener('toggle',function(e){if(e.target&&e.target.id==='gen-unconf')S.unconfOpen=e.target.open;if(e.target&&e.target.id==='gen-collapsed')S.collapsedOpen=e.target.open;},true);
  $('#gen-create').addEventListener('click',create);
  window.PCCDesk={call:call,validate:validate,create:create,renderAirlines:function(){readInputs();renderAirlines();},showZero:deskShowZero,
    /* a dossier opened by ?ref= : show its choices in the form next to it */
    openRef:function(){return S._ref||null;},
    fillForm:function(){var v=function(id,x){var e=$('#'+id);if(e&&x!=null&&x!=='')e.value=x;};
      if($('#gen-dep')&&S.dep)v('gen-dep',S.dep);v('gen-to',S.to);v('gen-state',S.state);v('gen-date',S.date);v('gen-retdate',S.retdate);if(S.pet_name)v('gen-petname',S.pet_name);
      $$('input[name="gen-pet"]').forEach(function(x){x.checked=x.value===S.pet;});$$('input[name="gen-trip"]').forEach(function(x){x.checked=x.value===S.ret;});
      if($('#gen-ret-wrap'))$('#gen-ret-wrap').hidden=S.ret!=='1';syncState();var al=S.airline;renderAirlines();
      var r=al&&$('#gen-air-list input[name="gen-airline"][value="'+al+'"]');if(r){r.checked=true;S.airline=al;}}}; /* 16/12/2026: one « Calculer mon plan » button (pcc-gen2col.js) */
  $('#gen-out').addEventListener('click',function(e){var c=e.target.closest('.gen-clamp');if(c&&!e.target.closest('a'))c.classList.toggle('open');});
  $('#gen-print').addEventListener('click',function(){$$('#gen-out details').forEach(function(d){d.setAttribute('data-was',d.open?'1':'0');d.open=true;});window.print();});
  window.addEventListener('afterprint',function(){$$('#gen-out details').forEach(function(d){d.open=d.getAttribute('data-was')==='1';});});
  $('#gen-new').addEventListener('click',function(){S._ref=null;try{history.replaceState(null,'',location.pathname);}catch(e){}goto(1);});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
