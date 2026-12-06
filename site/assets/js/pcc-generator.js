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
var S={pet:'dog',pet_name:'',client_ref:'',from:'US',state:'',to:'FR',ret:'0',airline:'',date:'',retdate:'',l1:'en',l2:'es'};
var STEP=1, STEPS=5, GOTO_SCROLL=false;

/* ---------- data ---------- */
function countries(){return Object.keys(D.frame.countries).map(function(c){return [c,D.frame.countries[c].name];});}
function airlineById(id){return (D.airlines||[]).filter(function(a){return a.id===id;})[0]||null;}
function holdOf(a){var p=PLAN_AIR[a.id]||PLAN_AIR[(a.iata||'').toUpperCase()];var f=FEES&&FEES.airline_fees&&FEES.airline_fees[a.id];
  if(f&&f.hold)return f.hold==='yes'?'yes':(f.hold==='cargo'?'cargo':(f.hold==='no'?'no':'check'));if(p)return p.hold?'yes':'no';return 'check';}
function cabinOk(a,pet){return pet==='cat'?!!a.cabin_cats:!!a.cabin_dogs;}
function routeBanned(a){var names=[S.to,S.ret==='1'?S.from:null].map(function(c){return c&&D.frame.countries[c]&&D.frame.countries[c].name.replace(/ \(.*\)/,'');}).filter(Boolean);
  var br=(a.banned_routes||'').toLowerCase();return names.some(function(n){return n!=='United States'&&br.indexOf(n.toLowerCase())>=0&&/no |not |banned|embargo/.test(br);});}
function airlinesForRoute(){
  var pref=(FEES&&FEES.routes&&FEES.routes[S.to]&&FEES.routes[S.to].airlines)||[];
  return (D.airlines||[]).map(function(a){var c=cabinOk(a,S.pet),h=holdOf(a),ban=routeBanned(a);
    return {a:a,cabin:c,hold:h,ban:ban,fits:(c||h==='yes'||h==='cargo')&&!ban,pref:pref.indexOf(a.id)>=0};})
    .sort(function(x,y){return (y.fits-x.fits)||(y.pref-x.pref)||(y.cabin-x.cabin)||x.a.name.localeCompare(y.a.name);});
}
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
  S.pet=($('input[name="gen-pet"]:checked')||{}).value||'dog';S.pet_name=$('#gen-petname').value.trim();S.client_ref=$('#gen-client').value.trim();
  S.from=$('#gen-from').value;S.to=$('#gen-to').value;S.state=$('#gen-state').value;S.ret=($('input[name="gen-trip"]:checked')||{}).value||'0';
  S.date=$('#gen-date').value;S.retdate=$('#gen-retdate').value;S.l1=$('#gen-l1').value;S.l2=$('#gen-l2').value;
  var al=$('input[name="gen-airline"]:checked');S.airline=al?al.value:'';
}
function msg(step,text){var m=$('.gen-panel[data-step="'+step+'"] .gen-msg');m.textContent=text||'';m.hidden=!text;}
function validate(step){readInputs();
  if(step===1&&!S.pet_name){msg(1,t('gen_err_petname'));$('#gen-petname').focus();return false;}
  if(step===2&&S.from===S.to){msg(2,t('gen_err_route'));return false;}
  if(step===3&&!S.airline){msg(3,t('gen_err_airline'));return false;}
  if(step===4){if(!S.date){msg(4,t('gen_err_date'));$('#gen-date').focus();return false;}
    if(S.date<today()){msg(4,t('gen_err_past'));return false;}
    if(S.ret==='1'&&S.retdate&&S.retdate<S.date){msg(4,t('gen_err_retdate'));return false;}
    if(S.l1===S.l2){msg(4,t('err_langs'));return false;}}
  msg(step,'');return true;
}
function renderAirlines(){
  var list=airlinesForRoute(),all=$('#gen-all-air').checked,box=$('#gen-air-list'),intl=S.from!==S.to;
  if(!S.airline||!list.some(function(x){return x.a.id===S.airline&&x.fits;})){var first=list.filter(function(x){return x.fits&&x.cabin;})[0]||list.filter(function(x){return x.fits;})[0];S.airline=first?first.a.id:'';}
  var hasPref=list.some(function(x){return x.pref&&x.fits;});
  var shown=list.filter(function(x){return all||(x.fits&&(!hasPref||x.pref||x.a.id===S.airline));});
  box.innerHTML=shown.map(function(x){var a=x.a,fee=x.cabin?cabinFee(a,intl):null;
    var st=x.ban?'<span class="gen-no">✕ '+esc(t('gen_air_ban'))+'</span>':x.cabin?'<span class="gen-ok">✓ '+esc(t('gen_air_cabin'))+'</span>':
      (x.hold==='yes'||x.hold==='cargo')?'<span class="gen-ok">✓ '+esc(t(x.hold==='cargo'?'gen_air_cargo':'gen_air_hold'))+'</span>':'<span class="gen-no">✕ '+esc(t('gen_air_none',{pet:t(S.pet==='cat'?'gen_pet_cat_l':'gen_pet_dog_l')}))+'</span>';
    return '<label class="gen-choice gen-air'+(x.fits?'':' off')+'"><input type="radio" name="gen-airline" value="'+esc(a.id)+'"'+(a.id===S.airline?' checked':'')+(x.fits?'':' disabled')+'>'+
      '<span class="gen-choice-main"><b>'+esc(a.name)+'</b>'+(x.pref?' <em class="gen-chip">'+esc(t('gen_air_route'))+'</em>':'')+'<span class="gen-choice-sub">'+st+(fee?' · '+esc(t('gen_air_fee',{fee:money(fee)})):'')+'</span></span></label>';
  }).join('')||'<p class="gen-empty">'+esc(t('gen_air_empty'))+'</p>';
  $('#gen-air-lead').textContent=t('gen_air_lead',{pet:t(S.pet==='cat'?'gen_pet_cat_l':'gen_pet_dog_l'),route:D.frame.countries[S.from].name+' → '+D.frame.countries[S.to].name});
}

/* ---------- result model ---------- */
function model(){
  var inp={from:S.from,to:S.to,state:S.state||null,airline:S.airline||null,pet:S.pet,ret:S.ret==='1',date:S.date||null,retDate:S.retdate||null};
  var R=ENGINE.computePassport(inp,D),a=S.airline?airlineById(S.airline):null,intl=S.from!==S.to,now=today();
  var legs=R.legs.length, steps=R.timeline.slice().sort(function(x,y){return (x.date||'9')<(y.date||'9')?-1:1;});
  /* official fees, each with its source */
  var fees=[],O=(FEES&&FEES.official)||{},SR=(FEES&&FEES.sources)||{},needEnd=['FR','DE','GB','DO','JP','KR'],titer=['JP','KR'];
  if(a){var c=cabinOk(a,S.pet),fee=c?cabinFee(a,intl):null,f=FEES&&FEES.airline_fees&&FEES.airline_fees[a.id];
    var sec=/needs_review|secondary|recheck/.test(String(a.verification_level||'')+' '+String(a.cabin_fee_usd_or_local||''));
    if(c&&fee)fees.push({label:t('gen_fee_airline',{airline:a.name}),qty:legs,unit:fee,amount:fee*legs,src:a.official_policy_url,checked:a.last_verified,note:sec?t('gen_fee_secondary'):''});
    else if(!c&&f&&f.hold_usd)fees.push({label:t('gen_fee_hold',{airline:a.name}),qty:legs,unit:f.hold_usd[0],amount:f.hold_usd[0]*legs,src:a.official_policy_url,checked:a.last_verified});
    else fees.push({label:t(c?'gen_fee_airline':'gen_fee_hold',{airline:a.name}),amount:null,note:t('gen_fee_quote'),src:a.official_policy_url,checked:a.last_verified});}
  if(S.from==='US'&&needEnd.indexOf(S.to)>=0){var tests=titer.indexOf(S.to)>=0;
    fees.push({label:t(tests?'gen_fee_aphis_tests':'gen_fee_aphis'),amount:tests?O.aphis_endorsement_1_2_tests_usd:O.aphis_endorsement_no_tests_usd,src:SR.aphis,checked:FEES.verified&&FEES.verified.official_fees});
    if(tests&&O.favn_lab_only_mu_vmdl_usd)fees.push({label:t('gen_fee_favn'),amount:O.favn_lab_only_mu_vmdl_usd,src:SR.vmdl,checked:FEES.verified.official_fees});}
  if(S.pet==='dog'&&R.legs.some(function(l){return l.to==='US'&&l.from!=='US';}))fees.push({label:t('gen_fee_cdc'),amount:O.cdc_dog_import_form_usd||0,src:SR.cdc,checked:FEES.verified&&FEES.verified.official_fees});
  /* status */
  var bad=[],cond=[];
  if(a){var c2=cabinOk(a,S.pet),h2=holdOf(a);
    if(!c2&&!(h2==='yes'||h2==='cargo'))bad.push({x:t('gen_why_airline',{airline:a.name,pet:t(S.pet==='cat'?'gen_pet_cat_l':'gen_pet_dog_l')}),s:a.official_policy_url});
    else if(!c2)cond.push({x:t('gen_why_hold',{airline:a.name}),s:a.official_policy_url});
    if(routeBanned(a))bad.push({x:t('gen_why_ban',{airline:a.name}),s:a.official_policy_url});
    (R.airline&&R.airline.warn||[]).forEach(function(w){if(!/does not take|Route restriction/.test(w))cond.push({x:w,s:a.official_policy_url});});}
  var lead=S.date?days(S.date,now):null;
  if(S.to==='JP'&&lead!==null&&lead<180)bad.push({x:t('gen_why_jp',{n:lead}),s:(R.traps.filter(function(q){return q.source;})[0]||{}).source||(steps[0]||{}).source});
  R.traps.forEach(function(tr){(tr.level==='critical'&&tr.id==='gb_no_cabin'&&a&&cabinOk(a,S.pet)&&!(holdOf(a)==='yes'||holdOf(a)==='cargo')?bad:cond).push({x:tr.text,s:tr.source});});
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
function faresHtml(j){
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
  return h+'<p class="gen-note">'+esc(t('pr_fares_book'))+' '+esc(t('pr_fares_source'))+': '+esc((rows[0]||{}).source||'Aviasales/Travelpayouts cache')+'.</p>';
}
function bestFare(j){var r=(j&&j.fares||[]).slice();if(!r.length)return null;var ex=r.filter(function(f){return f.near===undefined;});
  return (ex.length?ex:r).sort(function(a,b){return Math.abs(a.near||0)-Math.abs(b.near||0)||a.price-b.price;})[0];}

/* ---------- render result ---------- */
function ticket(id,accent,title,body,opts){opts=opts||{};
  return '<section class="ppc-ticket gen-t'+(opts.cls?' '+opts.cls:'')+'" id="'+id+'" style="--ticket-accent:'+accent+(opts.stubH?';--ticket-stub-h:'+opts.stubH:'')+'" aria-labelledby="'+id+'-h">'+
    '<div class="ppc-ticket__main"><div class="ppc-ticket__head"><h2 class="ppc-ticket__title" id="'+id+'-h" tabindex="-1">'+esc(title)+'</h2></div><div class="ppc-ticket__body">'+body+'</div></div>'+
    (opts.stub?'<div class="ppc-ticket__stub">'+opts.stub+'</div>':'')+'</section>';}
function fold(sum,inner,open){return '<details class="gen-more"'+(open?' open':'')+'><summary>'+esc(sum)+'</summary>'+inner+'</details>';}
function clamp(text){return '<p class="gen-clamp">'+esc(text)+'</p>';}
function renderResult(P,J,FJ){
  var M=model(),C=D.frame.countries,a=M.a,officialSum=0,unknown=0;
  M.fees.forEach(function(f){if(f.amount==null)unknown++;else officialSum+=f.amount;});
  var E=PPCEstimate.estimate({officialSum:officialSum,rows:(FJ&&FJ.provider==='on'?FJ.fares:[])||[],chosenIata:a&&a.iata,chosenName:a&&a.name}),fare=E.mode==='included'?E.fare:null,total=E.total;
  var ico={ok:'<span class="gen-ok gen-big" aria-hidden="true">✓</span>',no:'<span class="gen-no gen-big" aria-hidden="true">✕</span>',cond:'<span class="gen-cond gen-big" aria-hidden="true">!</span>'}[M.status];
  var stLabel=t({ok:'gen_st_ok',no:'gen_st_no',cond:'gen_st_cond'}[M.status]);
  /* white-label header (agency, logo, verification QR) */
  var wl=(J&&J.white_label)||{},hd='';
  if(J){hd='<header class="gen-wl">'+(wl.logo_data_url?'<img class="gen-wl-logo" alt="'+esc(wl.agency_name)+'" src="'+esc(wl.logo_data_url)+'">':'')+
    '<div class="gen-wl-txt"><b>'+esc(wl.agency_name||J.agency_name||'')+'</b><span>'+esc(t('pr_pet'))+': '+esc(P.pet_name||S.pet_name)+' · '+esc(C[S.from].name+' → '+C[S.to].name)+(P.client_ref?' · '+esc(P.client_ref):'')+'</span>'+
    '<span>Ref <code>'+esc(P.ref)+'</code> · '+esc(fdate((P.created_at||'').slice(0,10)))+'</span></div>'+
    (J.verify_url&&typeof qrcode==='function'?'<div class="gen-qr">'+(function(){var q=qrcode(0,'M');q.addData(J.verify_url);q.make();return q.createSvgTag({cellSize:3,margin:1,scalable:true});})()+'<span>'+esc(t('qr_caption'))+'</span></div>':'')+'</header>';}
  /* 1 short answer */
  var why=M.why.length?'<ul class="gen-why">'+M.why.slice(0,3).map(function(w){return '<li>'+clamp(w.x)+(w.s?'<p class="gen-line">'+src(w.s)+'</p>':'')+'</li>';}).join('')+'</ul>'+(M.why.length>3?fold(t('gen_more_n',{n:M.why.length-3}),'<ul class="gen-why">'+M.why.slice(3).map(function(w){return '<li><p>'+esc(w.x)+'</p>'+(w.s?'<p class="gen-line">'+src(w.s)+'</p>':'')+'</li>';}).join('')+'</ul>'):''):'';
  var nx=M.next?'<p class="gen-next"><span class="gen-lbl">'+esc(t('gen_next'))+'</span><b>'+esc(fdate(M.next.date))+'</b> · '+esc(t('gen_in_days',{n:days(M.next.date,today())}))+'</p>'+clamp(M.next.text)+'<p class="gen-line">'+src(M.next.source)+'</p>':'<p class="gen-next"><span class="gen-lbl">'+esc(t('gen_next'))+'</span>'+esc(t('gen_next_none'))+'</p>';
  var br='<ul class="gen-sum">'+M.fees.map(function(f){return '<li><span>'+esc(f.label)+(f.qty>1?' × '+f.qty:'')+'</span><b>'+(f.amount==null?esc(t('gen_fee_tbd')):esc(money(f.amount)))+'</b></li>';}).join('')+
    '<li><span>'+esc(fare?t('gen_sum_fare_air',{airline:a.name,date:fdate(fare.date),age:faresAge(fare)}):t(E.mode==='other'?'gen_sum_notincl':'gen_sum_nofare'))+'</span><b>'+(fare?esc(money(fare.price)):'—')+'</b></li></ul>';
  var stub='<div class="gen-stub"><span class="gen-lbl">'+esc(t(E.mode==='included'?'gen_total':'gen_total_fees'))+'</span><b class="gen-total">'+esc(money(total))+'</b><em class="gen-chip gold">'+esc(t('gen_estimate'))+'</em></div>';
  var plus='';
  if(E.mode==='other'){var pf=E.fare,pk=E.otherName?(E.chosenName?'gen_plus_other':'gen_plus_other_nochosen'):'gen_plus_noname';
    plus='<p class="gen-plus"><b>'+esc(t(pk,{price:money(pf.price),airline:E.otherName,chosen:E.chosenName}))+'</b> <span class="gen-plus-age">'+esc(fdate(pf.date))+' · '+esc(faresAge(pf))+(pf.collected_at?' · '+esc(t('pr_fares_recorded',{date:faresUtc(pf.collected_at)})):'')+'</span> '+live(pf.source_url)+'</p>';}
  else if(E.mode==='none'&&FJ&&FJ.provider==='on')plus='<p class="gen-plus"><b>'+esc(t('pr_fares_none'))+'</b>'+(FJ.search_url?' '+live(FJ.search_url):'')+'</p>';
  var short=ticket('gen-answer','#8b9ce2',t('gen_answer_h'),
    '<p class="gen-status gen-status-'+M.status+'">'+ico+'<b>'+esc(stLabel)+'</b></p>'+why+nx+
    plus+fold(t('gen_cost_h'),br+'<p class="gen-note">'+esc(t(E.mode==='included'?'gen_cost_note':'gen_cost_note_fees'))+(unknown?' '+esc(t('gen_cost_unknown')):'')+(S.ret==='1'?' '+esc(t('gen_cost_oneway')):'')+'</p>',false),
    {cls:'gen-answer gen-featured gen-st-'+M.status,stub:stub,stubH:'118px'});
  /* 2 itinerary */
  var it='<ul class="gen-legs">'+M.R.legs.map(function(l){return '<li><span class="gen-lbl">'+esc(t(l.n===1?'gen_leg_out':'gen_leg_back'))+'</span><b>'+esc(C[l.from].name+' → '+C[l.to].name)+'</b> · '+esc(l.date?fdate(l.date):t('gen_no_date'))+'</li>';}).join('')+'</ul>'+
    (a?'<p class="gen-line"><span class="gen-lbl">'+esc(t('gen_airline'))+'</span><b>'+esc(a.name)+'</b> · '+(cabinOk(a,S.pet)?'<span class="gen-ok">✓ '+esc(t('gen_air_cabin'))+'</span>':'<span class="gen-no">✕ '+esc(t('gen_air_nocabin'))+'</span>')+'</p>'+
      clamp((a.max_weight_cabin_lb_kg||'')+(a.underseat_soft_dims_in_cm?' · '+(ENGINE.formatDimList?ENGINE.formatDimList(a.underseat_soft_dims_in_cm,DL):a.underseat_soft_dims_in_cm.join(' / ')):'' ))+'<p class="gen-line">'+src(a.official_policy_url,t('gen_src_airline'))+(a.last_verified?' · '+esc(t('pr_src_checked',{date:a.last_verified})):'')+'</p>':'')+
    (C[S.to].entry_summary?fold(t('gen_entry_h',{country:C[S.to].name}),clamp(C[S.to].entry_summary)+(C[S.to].entry_authority||[]).map(function(e){return '<p class="gen-line">'+src(e[1],e[0])+'</p>';}).join('')):'');
  /* 3 official fees */
  var fe='<ul class="gen-rows">'+M.fees.map(function(f){return '<li><div class="gen-row-top"><span>'+esc(f.label)+(f.qty>1?' · '+esc(t('gen_per_dir',{n:f.qty,unit:money(f.unit)})):'')+'</span><b>'+(f.amount==null?esc(t('gen_fee_tbd')):esc(money(f.amount)))+'</b></div>'+
    (f.note?clamp(ENGINE.clientText?ENGINE.clientText(f.note,DL):f.note):'')+'<p class="gen-line">'+src(f.src)+(f.checked?' · '+esc(t('pr_src_checked',{date:f.checked})):'')+'</p></li>';}).join('')+'</ul><p class="gen-note">'+esc(t('gen_fees_note'))+'</p>';
  /* 4 dated checklist */
  var ck='<ol class="gen-check">'+M.steps.map(function(s){var late=s.date&&s.date<today();
    return '<li class="'+(late?'late':'')+'"><div class="gen-row-top"><span><em class="gen-chip">'+esc(s.when)+'</em> <b>'+esc(s.date?fdate(s.date):t('gen_no_date'))+'</b>'+(late?' <span class="gen-no">✕ '+esc(t('gen_late'))+'</span>':'')+'</span><span class="gen-leg">'+esc(s.legLabel)+'</span></div>'+
      clamp((ENGINE.clientText?ENGINE.clientText(s.text,DL):s.text))+'<p class="gen-line">'+src(s.source)+'</p></li>';}).join('')+'</ol>';
  var fh=faresHtml(FJ);
  var srcs=[];function addS(u,l){if(u&&!srcs.some(function(x){return x[0]===u;}))srcs.push([u,l]);}
  M.fees.forEach(function(f){addS(f.src,f.label);});M.steps.forEach(function(s){addS(s.source,host(s.source).split('/')[0]);});(C[S.to].entry_authority||[]).forEach(function(e){addS(e[1],e[0]);});
  var sl='<ul class="gen-srcs">'+srcs.map(function(s){return '<li>'+src(s[0],s[1])+'</li>';}).join('')+'</ul><p class="gen-note">'+esc(t('pr_src_note'))+'</p>';
  $('#gen-out').innerHTML=hd+short+
    ticket('gen-itin','#8b9ce2',t('gen_itin_h'),it)+
    '<div class="gen-folds">'+
      '<details class="gen-foldline gen-fold-fees"><summary><span class="gen-dot" aria-hidden="true"></span>'+esc(t('gen_fees_h'))+' · '+esc(t('gen_fees_sum',{n:M.fees.length,total:money(officialSum)}))+'</summary>'+fe+sl+'</details>'+
      '<details class="gen-foldline gen-fold-check"><summary><span class="gen-dot" aria-hidden="true"></span>'+esc(t('gen_check_h'))+' · '+esc(t('gen_check_sum',{n:M.steps.length}))+'</summary>'+ck+'</details>'+
    '</div>'+
    (fh!==null?ticket('gen-fares','#7eb8c4',t('pr_fares_h'),fh):'')+
    '<section class="gen-copies-wrap" id="gen-copies-wrap" hidden><h2 class="gen-copies-h">'+esc(t('gen_copies_h'))+'</h2><div id="gen-copies"></div></section>'+
    '<p class="gen-legal">'+esc(t('note'))+'</p>';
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
function openRef(ref){
  $('#gen-out').innerHTML='<p class="gen-wait">'+esc(t('gen_loading'))+'</p>';S._ref=ref;goto(5);
  call('passport',{ref:ref}).then(function(j){
    if(j._status!==200){$('#gen-out').innerHTML='<p class="gen-msg">'+esc(t('gen_err_open'))+' <a href="../">Pet Desk</a>'+(DL==='ja'?'。':'.')+'</p>';return;}
    var P=j.passport,r=P.route||{};
    S.from=r.from||S.from;S.to=r.to||S.to;S.state=r.state||'';S.airline=r.airline||'';S.pet=r.pet||'dog';S.date=r.date||'';S.ret=r.ret==='1'?'1':'0';S.retdate=r.retdate||'';S.pet_name=P.pet_name||'';
    if(S.airline&&!airlineById(S.airline)){var m=(D.airlines||[]).filter(function(a){return a.iata===String(S.airline).toUpperCase();})[0];S.airline=m?m.id:'';}
    var go=function(FJ){renderResult(P,j,FJ);};
    if(j.plan==='pro')call('fares',{ref:ref}).then(function(f){go(f._status===200?f:null);});else go(null);
    try{history.replaceState(null,'','?ref='+encodeURIComponent(ref));}catch(e){}
  });
}
function create(){
  if(!validate(4))return;var b=$('#gen-create');b.disabled=true;b.textContent=t('gen_creating');
  var route={from:S.from,to:S.to,state:S.state,airline:S.airline,pet:S.pet,date:S.date,ret:S.ret,retdate:S.ret==='1'?S.retdate:''};
  call('issue',{route:route,langs:[S.l1,S.l2],client_ref:S.client_ref,pet_name:S.pet_name,species:S.pet}).then(function(j){
    b.disabled=false;b.textContent=t('gen_create');
    if(j._status===200&&j.ref){try{localStorage.setItem('pd_home',S.from);}catch(e){}openRef(j.ref);}
    else msg(4,t('err_'+(j.error==='quota_reached'?'quota':(j.error||'generic'))));
  });
}
function prefill(){
  var ps=(ACC&&ACC.passports)||[],home='US',cnt={};
  ps.forEach(function(p){var f=p.route&&p.route.from;if(f)cnt[f]=(cnt[f]||0)+1;});
  var best=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a];})[0];try{home=best||localStorage.getItem('pd_home')||'US';}catch(e){home=best||'US';}
  if(D.frame.countries[home])S.from=home;if(S.to===S.from)S.to=S.from==='FR'?'US':'FR';
  fill($('#gen-from'),countries(),S.from);fill($('#gen-to'),countries(),S.to);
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
  var d=new Date();d.setUTCDate(d.getUTCDate()+45);$('#gen-date').min=today();$('#gen-retdate').min=today();if(!$('#gen-date').value)$('#gen-date').value=d.toISOString().slice(0,10);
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
  Promise.all([fetch(BASE+'assets/data/pcc-fees-rules.json').then(function(r){return r.json();}).catch(function(){return null;}),
    fetch(BASE+'assets/data/planner/airlines.json').then(function(r){return r.json();}).catch(function(){return [];}),call('me')]).then(function(v){
    FEES=v[0]||{};(v[1]||[]).forEach(function(x){PLAN_AIR[x.id]=x;if(x.iata)PLAN_AIR[String(x.iata).toUpperCase()]=x;});
    var me=v[2];if(me._status!==200){$('#gen-login').hidden=false;$('#gen-wizard').hidden=true;$('.gen-steps').hidden=true;return;}
    ACC=me.account;if(ACC&&ACC.agency_name)$('#gen-agency').textContent=ACC.agency_name;
    prefill();
    var ref=new URLSearchParams(location.search).get('ref');if(ref)openRef(ref);else goto(1);
  });
  $$('.gen-next-btn').forEach(function(b){b.addEventListener('click',function(){var s=Number(b.getAttribute('data-to'))-1;if(validate(s))goto(s+1);});});
  $$('.gen-back').forEach(function(b){b.addEventListener('click',function(){goto(Number(b.getAttribute('data-to')));});});
  $$('.gen-steps button').forEach(function(b,i){b.addEventListener('click',function(){if(i+1<=STEP||(i===4&&S._ref))goto(i+1);});});
  $('#gen-from').addEventListener('change',function(){S.from=this.value;syncState();});$('#gen-to').addEventListener('change',function(){S.to=this.value;syncState();});
  $$('input[name="gen-trip"]').forEach(function(x){x.addEventListener('change',function(){$('#gen-ret-wrap').hidden=this.value!=='1';});});
  $('#gen-all-air').addEventListener('change',function(){readInputs();renderAirlines();});
  $('#gen-air-list').addEventListener('change',function(e){if(e.target.name==='gen-airline')S.airline=e.target.value;});
  $('#gen-create').addEventListener('click',create);
  $('#gen-out').addEventListener('click',function(e){var c=e.target.closest('.gen-clamp');if(c&&!e.target.closest('a'))c.classList.toggle('open');});
  $('#gen-print').addEventListener('click',function(){$$('#gen-out details').forEach(function(d){d.setAttribute('data-was',d.open?'1':'0');d.open=true;});window.print();});
  window.addEventListener('afterprint',function(){$$('#gen-out details').forEach(function(d){d.open=d.getAttribute('data-was')==='1';});});
  $('#gen-new').addEventListener('click',function(){S._ref=null;try{history.replaceState(null,'',location.pathname);}catch(e){}goto(1);});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
