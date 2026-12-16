/* Pet Desk print sheet (Starter, and Pro white-label with agency logo + verification QR).
   Pet Desk Starter: dual-language print sheet. Only opens for a passport issued by the signed-in
   desk (checked server-side: action "passport"). Renders the public Passport engine in two languages
   (same-origin iframes) and stacks both printable passports under one agency header. */
(function(){
'use strict';
/* The hidden passport iframes run the site's language script, which saves their language as the
   visitor's site language (ppc_lang). Put the visitor's own choice back once they have loaded. */
var PPC_LANG_KEPT=(function(){try{return localStorage.getItem('ppc_lang');}catch(e){return null;}})();
function restoreLang(){try{if(PPC_LANG_KEPT===null)localStorage.removeItem('ppc_lang');else localStorage.setItem('ppc_lang',PPC_LANG_KEPT);}catch(e){}}
window.addEventListener('pagehide',restoreLang);
var LOCAL=/^(127\.0\.0\.1|localhost)$/.test(location.hostname);
var API=LOCAL?'/fn/petdesk/':'https://uouccgyeujtmbeeneuwq.supabase.co/functions/v1/petdesk/';
var PUBKEY='sb_publishable_J3NaUoRdx7d5FBDfsFqGFQ__GY9uwYo';
var BASE=document.documentElement.getAttribute('data-site-root')||'../../';
var LP={en:'',es:'es/',it:'it/'};
var NAMES={en:'English',es:'Español',it:'Italiano'};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
var ref=new URLSearchParams(location.search).get('ref')||'';
var sess={};try{sess=JSON.parse(localStorage.getItem('petdesk')||'{}')||{};}catch(e){}
var DL=document.documentElement.getAttribute('data-desk-lang')||'en';
var TT=(window.PETDESK_I18N||{})[DL]||{},TE=(window.PETDESK_I18N||{}).en||{};
function tr(k,v){var s=TT[k]||TE[k]||k;if(v)Object.keys(v).forEach(function(x){s=s.split('{'+x+'}').join(v[x]);});return s;}
/* QR drawn locally with the vendored qrcode-generator (no CDN, no network at print time) */
function qrSvg(text){if(typeof qrcode!=='function')return '';var q=qrcode(0,'M');q.addData(text);q.make();return q.createSvgTag({cellSize:4,margin:2,scalable:true});}
var h={'content-type':'application/json'};if(!LOCAL){h.apikey=PUBKEY;h.authorization='Bearer '+PUBKEY;}
/* Enterprise (plan pro): exact fee + official source of every figure on the file, from the same
   PPC_PASSPORT_DATA the Passport engine uses (airline official_policy_url + last_verified; country entry authorities). */
function sourcesBlock(P,host){
  var D=window.PPC_PASSPORT_DATA;if(!D||!D.frame)return;var r=P.route||{},rows=[];
  var al=(D.airlines||[]).filter(function(a){return r.airline&&(a.iata===String(r.airline).toUpperCase()||a.id===String(r.airline).toLowerCase());})[0];
  if(al&&al.cabin_fee_usd_or_local)rows.push('<li><b>'+esc(tr('pr_src_airline'))+' · '+esc(al.name)+'</b><br>'+esc(al.cabin_fee_usd_or_local)+
    (al.official_policy_url?'<br><a href="'+esc(al.official_policy_url)+'">'+esc(al.official_policy_url.replace(/^https?:\/\//,''))+'</a>':'')+
    (al.last_verified?' · '+esc(tr('pr_src_checked',{date:al.last_verified})):'')+'</li>');
  var seen={};[r.to,r.ret&&r.ret!=='0'?r.from:null].forEach(function(c){var C=c&&D.frame.countries[String(c).toUpperCase()];if(!C||seen[c])return;seen[c]=1;
    (C.entry_authority||[]).forEach(function(e){rows.push('<li><b>'+esc(tr('pr_src_entry'))+' · '+esc(C.name)+'</b> · '+esc(e[0])+'<br><a href="'+esc(e[1])+'">'+esc(String(e[1]).replace(/^https?:\/\//,''))+'</a></li>');});});
  if(!rows.length)return;var s=document.createElement('section');s.className='pd-sources';s.id='pd-sources';
  s.innerHTML='<h2>'+esc(tr('pr_src_h'))+'</h2><ul>'+rows.join('')+'</ul><p>'+esc(tr('pr_src_note'))+'</p>';host.appendChild(s);
}
/* Enterprise flight fares (integration point): the function's "fares" action returns rows from the server-side
   provider (Travelpayouts helper). Each row: airline, date, price, currency, collected_at, source, source_url, real.
   No provider → no block. Empty cache → « No recent fare recorded » + Check live price. Prices are exact cached prices. */
function faresAge(f){
  if(f.age_basis==='within_48h'||!f.collected_at)return tr('pr_fares_age48');var t=Date.parse(f.collected_at);if(isNaN(t))return tr('pr_fares_age48');
  var m=Math.max(0,Math.round((Date.now()-t)/60000));if(m<1)return tr('pr_fares_agenow');if(m<60)return tr('pr_fares_agemin',{n:m});
  var hh=Math.round(m/60);if(hh<24)return tr('pr_fares_ageh',{n:hh});var d=Math.floor(m/1440);return d===1?tr('pr_fares_aged1'):tr('pr_fares_aged',{n:d});
}
function faresUtc(iso){var t=Date.parse(iso);if(isNaN(t))return '';return new Date(t).toISOString().slice(0,16).replace('T',' ')+' UTC';}
function liveLink(u){return '<a class="pd-live" href="'+esc(u)+'" target="_blank" rel="sponsored noopener">'+esc(tr('pr_fares_live'))+'</a><span class="pd-live-url">'+esc(u)+'</span>';}
/* 16/12/2026 Aviasales: seen mode (j.seen) = one recently seen price per listed airline; label « prix constaté récemment, à confirmer », never « live » */
function seenLi(f){var st=f.transfers===0?tr('gen_stops0'):f.transfers===1?tr('gen_stops1'):f.transfers>1?tr('gen_stopsn',{n:f.transfers}):'';
  return '<li class="pd-fare"><div class="pd-fare-top"><span><b>'+esc(f.airline)+'</b> · '+esc(tr('gen_seen_flight',{date:f.date,route:''}).replace(/ · $/,''))+'</span><span class="pd-fare-price">'+esc(f.currency+' '+f.price)+'</span></div>'+
    '<p class="pd-fare-age"><b>'+esc(tr('gen_seen_on',{date:String(f.collected_at||'').slice(0,10)}))+'</b>'+(st?' · '+esc(st):'')+' · '+esc(tr('pr_fares_source'))+': Aviasales</p>'+
    (f.source_url?'<p><a class="pd-live" href="'+esc(f.source_url)+'" target="_blank" rel="noopener sponsored">'+esc(tr('gen_seen_cta'))+'</a></p>':'')+'</li>';}
function faresBlock(P,host){
  var b={token:sess.token,ref:P.ref};if(sess.key)b.license_key=sess.key;
  fetch(API+'fares',{method:'POST',headers:h,body:JSON.stringify(b)}).then(function(r){return r.ok?r.json():null;}).then(function(j){
    if(!j||j.provider!=='on'||!j.fares)return;   /* no provider (no token) or provider error: no block */
    var s=document.createElement('section');s.className='pd-fares';s.id='pd-fares';var body='';
    var test=j.fares.some(function(f){return /^TEST DATA/.test(f.source);});
    if(test)body+='<p class="pd-test"><b>TEST DATA</b> · sample in the documented Aviasales API format, not real fares</p>';
    if(j.seen){body+='<p class="pd-test"><b>'+esc(tr('gen_seen_label'))+'</b></p>'+(j.fares.length?'<ul class="pd-fare-list">'+j.fares.map(seenLi).join('')+'</ul>':'<p class="pd-nofare"><b>'+esc(tr('gen_seen_none'))+'</b></p>');
      s.innerHTML='<h2>'+esc(tr('gen_seen_h'))+'</h2>'+body+'<p class="pd-fare-note">'+esc(tr('gen_seen_note'))+'</p>';var sx=document.getElementById('pd-sources');if(sx)host.insertBefore(s,sx);else host.appendChild(s);return;}
    if(!j.fares.length)body+='<p class="pd-nofare"><b>'+esc(tr('pr_fares_none'))+'</b></p>'+(j.search_url?'<p>'+liveLink(j.search_url)+'</p>':'');
    else body+='<ul class="pd-fare-list">'+j.fares.map(function(f){
      var pet=[];if(f.pet&&f.pet.cabin)pet.push(tr('pr_fares_cabin'));if(f.pet&&f.pet.hold)pet.push(tr('pr_fares_hold'));
      return '<li class="pd-fare'+(f.real?'':' est')+'"><div class="pd-fare-top"><span><b>'+esc(f.airline)+'</b>'+(f.flight?' · '+esc(f.flight):'')+' · '+esc(f.date)+'</span>'+
        '<span class="pd-fare-price">'+esc(f.currency+' '+f.price)+(f.real?'':' <span class="pd-est">'+esc(tr('pr_fares_est'))+'</span>')+'</span></div>'+
        '<p class="pd-fare-age"><b>'+esc(faresAge(f))+'</b>'+(f.collected_at?' · '+esc(tr('pr_fares_recorded',{date:faresUtc(f.collected_at)})):'')+' · '+esc(tr('pr_fares_source'))+': '+esc(f.source)+'</p>'+
        (pet.length?'<p class="pd-fare-pet">'+esc(pet.join(' · '))+' — <i>'+esc(tr('pr_fares_confirm'))+'</i>'+(f.pet.policy_url?' · <a href="'+esc(f.pet.policy_url)+'">'+esc(tr('pr_fares_policy'))+'</a>':'')+'</p>':'')+
        (f.source_url?'<p>'+liveLink(f.source_url)+'</p>':'')+'</li>';}).join('')+'</ul>';
    s.innerHTML='<h2>'+esc(tr('pr_fares_h'))+'</h2>'+body+'<p class="pd-fare-note">'+esc(tr('pr_fares_book'))+'</p>';
    var src=document.getElementById('pd-sources');if(src)host.insertBefore(s,src);else host.appendChild(s);
  }).catch(function(){});
}

var head=document.getElementById('pd-head');
function fail(){head.innerHTML='<div><b>Pet Desk</b></div><div>'+esc(document.documentElement.getAttribute('data-msg-denied'))+' <a href="./">Pet Desk</a></div>';document.getElementById('pd-print').hidden=true;}
if(!sess.token){fail();return;}
var req={token:sess.token,ref:ref};if(sess.key)req.license_key=sess.key;
fetch(API+'passport',{method:'POST',headers:h,body:JSON.stringify(req)})
.then(function(r){return r.ok?r.json():Promise.reject(r.status);}).then(function(j){
  var P=j.passport,langs=P.langs.filter(function(l){return LP.hasOwnProperty(l);});
  if(j.plan==='pro'){
    var wl=j.white_label||{};head.className='pd-head pro';
    head.innerHTML=(wl.logo_data_url?'<img class="pd-hlogo" id="pd-hlogo" alt="'+esc(wl.agency_name)+'" src="'+esc(wl.logo_data_url)+'">':'<span></span>')+
      '<div><div class="pd-hagency">'+esc(wl.agency_name||j.agency_name||'')+'</div><div class="pd-hmeta">'+
      (P.pet_name?esc(tr('pr_pet'))+': <b>'+esc(P.pet_name)+'</b> · ':'')+esc(P.route.from+' → '+P.route.to)+(P.client_ref?' · '+esc(P.client_ref):'')+'<br>'+
      'Ref <code>'+esc(P.ref)+'</code> · '+esc(P.created_at.slice(0,10))+' · '+langs.map(function(l){return NAMES[l];}).join(' + ')+'</div></div>'+
      (j.verify_url?'<div class="pd-qr" id="pd-qr" data-url="'+esc(j.verify_url)+'">'+qrSvg(j.verify_url)+esc(tr('qr_caption'))+'<br>'+esc(j.verify_url.replace(/^https?:\/\//,'').replace(/\?.*$/,''))+'</div>':'')+
      (P.verify_status==='revoked'?'<div class="pd-revoked">'+esc(tr('pr_revoked'))+'</div>':'');
    var ft=document.getElementById('pd-foot');if(ft)ft.textContent=tr('pr_foot_pro',{agency:wl.agency_name||''})+' '+(TT.note||TE.note||'');
  } else
  head.innerHTML='<div><b>'+esc(j.agency_name||'Pet Desk')+'</b>'+(P.client_ref?' · '+esc(P.client_ref):'')+'</div>'+
    '<div>Ref <code>'+esc(P.ref)+'</code> · '+esc(P.created_at.slice(0,10))+' · '+langs.map(function(l){return NAMES[l];}).join(' + ')+'</div>';
  var params=new URLSearchParams(),r=P.route||{};['from','to','state','airline','pet','date','retdate'].forEach(function(k){if(r[k]!=null&&r[k]!=='')params.set(k,r[k]);});params.set('return',(r.ret==='1'||r.ret===1||r.ret===true)?'1':'0');
  fetch(BASE+'assets/css/passport.css').then(function(r){return r.text();}).then(function(css){
    css=css.replace(/@media print\{[\s\S]*?\n\}/,'').replace(/#ppc-passport #pass\{display:none\}/g,'').replace(/#pass\{display:none\}/g,'').replace(/#pass/g,'.pd-pass');
    var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  });
  var host=document.getElementById('pd-copies'),done=0;
  langs.forEach(function(l,i){
    var sec=document.createElement('section');sec.className='pd-copy';sec.setAttribute('lang',l);
    sec.innerHTML='<p class="pd-lang no-print">'+esc(NAMES[l])+'</p><div class="pd-pass" id="pd-pass-'+i+'"><p class="pd-wait">…</p></div>';
    host.appendChild(sec);
    var fr=document.createElement('iframe');fr.className='pd-src';fr.setAttribute('aria-hidden','true');fr.tabIndex=-1;
    fr.src=BASE+LP[l]+'passport/?'+params.toString();
    fr.onload=function(){restoreLang();var n=0;(function wait(){
      try{var p=fr.contentDocument.getElementById('pass');
        if(p&&p.innerHTML.length>500){
          [].slice.call(p.querySelectorAll('canvas')).forEach(function(c){try{var im=fr.contentDocument.createElement('img');im.src=c.toDataURL();im.width=c.width;im.height=c.height;c.replaceWith(im);}catch(e){}});
          document.getElementById('pd-pass-'+i).innerHTML=p.innerHTML;fr.remove();restoreLang();
          if(++done===langs.length){
            /* Pro: every printed page (each language starts a new page) carries the agency logo + verification QR */
            if(head.classList.contains('pro'))[].slice.call(host.querySelectorAll('.pd-copy')).slice(1).forEach(function(sec){
              var c=head.cloneNode(true);c.removeAttribute('id');[].slice.call(c.querySelectorAll('[id]')).forEach(function(e){e.removeAttribute('id');});
              c.classList.add('pd-head-repeat');sec.insertBefore(c,sec.firstChild);});
            if(head.classList.contains('pro')){sourcesBlock(P,host);faresBlock(P,host);}
            document.body.classList.add('pd-ready');document.getElementById('pd-print').disabled=false;}
          return;}
      }catch(e){}
      if(++n<80)setTimeout(wait,100);})();};
    document.body.appendChild(fr);
  });
}).catch(fail);
document.getElementById('pd-print').addEventListener('click',function(){window.print();});
})();
