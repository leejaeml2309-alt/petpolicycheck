/* Pet Desk client (Starter + Pro). All access checks happen server-side in the Supabase Edge Function
   `petdesk` (Gumroad license verify + HMAC session). This file only renders the UI. */
(function(){
'use strict';
var LOCAL=/^(127\.0\.0\.1|localhost)$/.test(location.hostname);
var API=LOCAL?'/fn/petdesk/':'https://uouccgyeujtmbeeneuwq.supabase.co/functions/v1/petdesk/';
var PUBKEY='sb_publishable_J3NaUoRdx7d5FBDfsFqGFQ__GY9uwYo';
var L=(document.documentElement.getAttribute('data-desk-lang')||'en');
var T=(window.PETDESK_I18N||{})[L]||(window.PETDESK_I18N||{}).en;
var BASE=document.documentElement.getAttribute('data-site-root')||'../../';
var LANG_PATH={en:'',fr:'fr/',es:'es/',de:'de/',it:'it/',ja:'ja/'};
var S={token:null,key:null,acc:null,seat:false};
var PRO=function(){return !!(S.acc&&S.acc.plan==='pro');};
var OWNER=function(){return PRO()&&S.acc.role==='owner';};
function $(s,r){return (r||document).querySelector(s);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function t(k,v){var s=T[k]||(window.PETDESK_I18N.en[k])||k;if(v)Object.keys(v).forEach(function(x){s=s.split('{'+x+'}').join(v[x]);});return s;}
function fmtDate(iso){try{return new Date(iso).toLocaleDateString(L==='en'?'en-US':L,{year:'numeric',month:'long',day:'numeric'});}catch(e){return iso.slice(0,10);}}
function save(){try{localStorage.setItem('petdesk',JSON.stringify({token:S.token,key:S.key,seat:S.seat}));}catch(e){}}
function load(){try{var j=JSON.parse(localStorage.getItem('petdesk')||'null');if(j){S.token=j.token;S.key=j.key;S.seat=!!j.seat;}}catch(e){}}
function clear(){S.token=S.key=S.acc=null;S.seat=false;try{localStorage.removeItem('petdesk');localStorage.removeItem('pd_plan');}catch(e){}proOff();}
/* logout / session lost: leave Pro mode right away (class ppc-pro, bar, banner) */
function proOff(){try{var h=document.documentElement;h.classList.remove('ppc-pro','ppc-pro-wait');['ppc-pro-bar','ppc-pro-banner'].forEach(function(id){var e=document.getElementById(id);if(e)e.remove();});h.style.removeProperty('--pp-ban');}catch(e){}}
/* lot Pro 16/12/2026: last known plan for the sitewide Pro mode (ppc-cookie.js loader); cosmetic only, the server still checks access */
function cachePlan(a){try{if(a){localStorage.setItem('pd_plan',JSON.stringify({plan:a.plan||'',at:Date.now(),u:a.usage_tracking===true?1:0,agency_name:a.agency_name||'',beta:a.beta===true?1:0,until:a.beta===true?(a.access_until||''):''}));/* 29/12/2026 beta: dated access, end date kept for the stations */if(a.agency_name){var b=JSON.parse(localStorage.getItem('pcc_pro_brand')||'{}');b.name=a.agency_name;localStorage.setItem('pcc_pro_brand',JSON.stringify(b));}}}catch(e){}}
/* first Desk login: Pro mode applied immediately (banner/bar loaded if the loader did not run in Pro mode) */
function proSync(a){try{var h=document.documentElement;if(a&&a.plan==='pro'){h.classList.add('ppc-pro');if(!document.getElementById('ppc-pro-bar')&&!document.querySelector('script[src*="ppc-pro.js"]')){var sc=document.createElement('script');sc.src='/assets/js/ppc-pro.js?v=20261219p11';sc.async=true;(document.head||h).appendChild(sc);}}else if(a){proOff();}}catch(e){}}
function call(action,body){
  body=body||{};if(action!=='login'&&action!=='seat-login'&&action!=='auth-login'){body.token=S.token;if(S.key)body.license_key=S.key;}
  var h={'content-type':'application/json'};if(!LOCAL){h.apikey=PUBKEY;h.authorization='Bearer '+PUBKEY;}
  return fetch(API+action,{method:'POST',headers:h,body:JSON.stringify(body)}).then(function(r){
    return r.json().catch(function(){return {};}).then(function(j){j._status=r.status;return j;});
  }).catch(function(){return {_status:0,error:'network'};});
}
function errMsg(e){return t('err_'+(e||'generic'));}
/* 29/12/2026 beta access without card: messages for beta codes (PDB-...), 6 Desk languages */
var BT={
 en:{bad:'This beta code was not recognised. Copy it again from the invitation email.',revoked:'This beta access has been closed.',ended:'Your 30-day beta access has ended.',status:'Beta access: free until {date}.'},
 fr:{bad:'Ce code bêta n’a pas été reconnu. Copiez-le à nouveau depuis l’email d’invitation.',revoked:'Cet accès bêta a été fermé.',ended:'Votre accès bêta de 30 jours est terminé.',status:'Accès bêta : gratuit jusqu’au {date}.'},
 es:{bad:'No se ha reconocido este código beta. Cópielo de nuevo desde el correo de invitación.',revoked:'Este acceso beta se ha cerrado.',ended:'Su acceso beta de 30 días ha terminado.',status:'Acceso beta: gratis hasta el {date}.'},
 de:{bad:'Dieser Beta-Code wurde nicht erkannt. Kopieren Sie ihn erneut aus der Einladungs-E-Mail.',revoked:'Dieser Beta-Zugang wurde geschlossen.',ended:'Ihr 30-tägiger Beta-Zugang ist beendet.',status:'Beta-Zugang: kostenlos bis {date}.'},
 it:{bad:'Questo codice beta non è stato riconosciuto. Lo copi di nuovo dall’email di invito.',revoked:'Questo accesso beta è stato chiuso.',ended:'Il suo accesso beta di 30 giorni è terminato.',status:'Accesso beta: gratuito fino al {date}.'},
 ja:{bad:'このベータコードは確認できませんでした。招待メールからもう一度コピーしてください。',revoked:'このベータアクセスは終了しました。',ended:'30日間のベータアクセスは終了しました。',status:'ベータアクセス：{date}まで無料です。'}
};
function bt(k,v){var s=(BT[L]||BT.en)[k]||BT.en[k];if(v)Object.keys(v).forEach(function(x){s=s.split('{'+x+'}').join(v[x]);});return s;}
function isBetaCode(k){return /^PDB-/.test(String(k||'').replace(/\s+/g,'').toUpperCase());}
window.PetDesk={acc:function(){return S.acc;},call:call,onAuthError:function(j){handleErr(j,$('#pd-issue-msg'));}}; /* read-only bridge for petdesk-crate.js; session stays in this file */


/* ---------- 19/12/2026 (Marc approved, ask-p5fium): discreet email login for the internal owner account ----------
   Email -> 6-digit code sent by Supabase Auth (or the magic link in the same email). The code is verified by Supabase Auth
   (/auth/v1/verify) and the resulting access token is exchanged server-side by the petdesk function (action auth-login),
   which only opens an active internal account. No email list, key or secret here: only the public publishable key. */
var AUTH=LOCAL?'/auth/v1/':'https://uouccgyeujtmbeeneuwq.supabase.co/auth/v1/';
var ET={
  en:{toggle:'Internal access: sign in by email',email:'Email address',send:'Send me a code',code:'6-digit code received by email',verify:'Sign in with the code',sent:'If this address has access, an email with a 6-digit code (and a sign-in link) has just been sent. Enter the code below.',bad:'Code invalid or expired. Request a new code.',denied:'This address does not have internal access.',wait:'Please wait…',magic_bad:'The sign-in link is invalid or expired. Request a new code.'},
  fr:{toggle:'Accès interne : connexion par email',email:'Adresse email',send:'Recevoir un code',code:'Code à 6 chiffres reçu par email',verify:'Se connecter avec le code',sent:'Si cette adresse a un accès, un email avec un code à 6 chiffres (et un lien de connexion) vient d’être envoyé. Saisissez le code ci-dessous.',bad:'Code invalide ou expiré. Demandez un nouveau code.',denied:'Cette adresse n’a pas d’accès interne.',wait:'Veuillez patienter…',magic_bad:'Le lien de connexion est invalide ou expiré. Demandez un nouveau code.'},
  es:{toggle:'Acceso interno: iniciar sesión por correo',email:'Correo electrónico',send:'Enviarme un código',code:'Código de 6 dígitos recibido por correo',verify:'Entrar con el código',sent:'Si esta dirección tiene acceso, se acaba de enviar un correo con un código de 6 dígitos (y un enlace de acceso). Introduzca el código abajo.',bad:'Código no válido o caducado. Solicite un código nuevo.',denied:'Esta dirección no tiene acceso interno.',wait:'Espere, por favor…',magic_bad:'El enlace de acceso no es válido o ha caducado. Solicite un código nuevo.'},
  de:{toggle:'Interner Zugang: Anmeldung per E-Mail',email:'E-Mail-Adresse',send:'Code zusenden',code:'6-stelliger Code aus der E-Mail',verify:'Mit dem Code anmelden',sent:'Wenn diese Adresse Zugang hat, wurde soeben eine E-Mail mit einem 6-stelligen Code (und einem Anmeldelink) gesendet. Geben Sie den Code unten ein.',bad:'Code ungültig oder abgelaufen. Fordern Sie einen neuen Code an.',denied:'Diese Adresse hat keinen internen Zugang.',wait:'Bitte warten…',magic_bad:'Der Anmeldelink ist ungültig oder abgelaufen. Fordern Sie einen neuen Code an.'},
  it:{toggle:'Accesso interno: accesso tramite email',email:'Indirizzo email',send:'Invia un codice',code:'Codice a 6 cifre ricevuto via email',verify:'Accedi con il codice',sent:'Se questo indirizzo ha accesso, è appena stata inviata un’email con un codice a 6 cifre (e un link di accesso). Inserisca il codice qui sotto.',bad:'Codice non valido o scaduto. Richieda un nuovo codice.',denied:'Questo indirizzo non ha accesso interno.',wait:'Attendere…',magic_bad:'Il link di accesso non è valido o è scaduto. Richieda un nuovo codice.'},
  ja:{toggle:'内部アクセス：メールでログイン',email:'メールアドレス',send:'コードを受け取る',code:'メールで届いた6桁のコード',verify:'コードでログイン',sent:'このアドレスにアクセス権がある場合、6桁のコード（およびログインリンク）を記載したメールを送信しました。下にコードを入力してください。',bad:'コードが無効か期限切れです。新しいコードをリクエストしてください。',denied:'このアドレスには内部アクセス権がありません。',wait:'お待ちください…',magic_bad:'ログインリンクが無効か期限切れです。新しいコードをリクエストしてください。'}
};
function et(k){return (ET[L]||ET.en)[k]||ET.en[k];}
function authPost(path,body){
  return fetch(AUTH+path,{method:'POST',headers:{'content-type':'application/json','apikey':PUBKEY},body:JSON.stringify(body)})
    .then(function(r){return r.json().catch(function(){return {};}).then(function(j){j._status=r.status;return j;});})
    .catch(function(){return {_status:0};});
}
function emailMsg(txt,err){var m=$('#pd-email-msg');if(!m)return;m.textContent=txt||'';m.hidden=!txt;m.classList.toggle('err',!!err);}
function exchangeJwt(jwt,badKey){
  return call('auth-login',{access_token:jwt}).then(function(j){
    if(j._status===200&&j.token){S.token=j.token;S.key=null;S.seat=false;S.acc=j.account;save();render();return true;}
    showLogin('');emailMsg(et(j._status===403?'denied':(badKey||'bad')),true);return false;
  });
}
function buildEmailLogin(){
  var box=$('#pd-login');if(!box||$('#pd-email-login'))return;
  var d=document.createElement('details');d.id='pd-email-login';d.className='pd-email-login';
  d.innerHTML='<summary style="cursor:pointer;font-size:.92rem;opacity:.85">'+esc(et('toggle'))+'</summary>'+
    '<form id="pd-email-form" class="pd-email-form" autocomplete="on"><label for="pd-email">'+esc(et('email'))+'</label>'+
    '<input id="pd-email" type="email" autocomplete="email" required maxlength="120">'+
    '<button class="btn-pro pri" id="pd-email-send" type="submit">'+esc(et('send'))+'</button></form>'+
    '<form id="pd-code-form" class="pd-code-form" autocomplete="one-time-code" hidden><label for="pd-code">'+esc(et('code'))+'</label>'+
    '<input id="pd-code" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="one-time-code" required>'+
    '<button class="btn-pro pri" id="pd-code-verify" type="submit">'+esc(et('verify'))+'</button></form>'+
    '<p class="pd-msg" id="pd-email-msg" role="status" hidden></p>';
  box.appendChild(d);
  $('#pd-email-form').addEventListener('submit',function(ev){
    ev.preventDefault();var em=$('#pd-email').value.trim();if(!em)return;
    var b=$('#pd-email-send');b.disabled=true;emailMsg(et('wait'));
    authPost('otp',{email:em,create_user:false}).then(function(j){
      b.disabled=false;
      if(j._status===429){emailMsg(et('bad'),true);return;}
      /* same message whether or not the address exists (no account enumeration) */
      $('#pd-code-form').hidden=false;emailMsg(et('sent'));try{$('#pd-code').focus();}catch(e){}
    });
  });
  $('#pd-code-form').addEventListener('submit',function(ev){
    ev.preventDefault();var em=$('#pd-email').value.trim(),code=$('#pd-code').value.replace(/[^0-9]/g,'');
    if(!em||code.length<6){emailMsg(et('bad'),true);return;}
    var b=$('#pd-code-verify');b.disabled=true;emailMsg(et('wait'));
    authPost('verify',{type:'email',email:em,token:code}).then(function(j){
      b.disabled=false;
      if(j._status===200&&j.access_token)exchangeJwt(j.access_token);
      else emailMsg(et('bad'),true);
    });
  });
}
function magicFromHash(){
  var h=location.hash||'';
  if(!/access_token=/.test(h))return false;
  var p=new URLSearchParams(h.replace(/^#/,''));var jwt=p.get('access_token');
  try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
  if(!jwt)return false;
  exchangeJwt(jwt,'magic_bad');return true;
}

/* ---------- login ---------- */
function showLogin(msg){
  $('#pd-app').hidden=true;$('#pd-login').hidden=false;
  var m=$('#pd-login-msg');m.textContent=msg||'';m.hidden=!msg;
}
function doLogin(ev){
  if(ev)ev.preventDefault();
  var k=$('#pd-key').value.trim().toUpperCase();
  if(isBetaCode(k))k=k.replace(/\s+/g,'');
  var b=$('#pd-open');b.disabled=true;b.textContent=t('opening');
  var seat=/^PDS-/.test(k); /* Pro team seat key: the license key itself is never given to members */
  call(seat?'seat-login':'login',seat?{seat_key:k}:{license_key:k}).then(function(j){
    b.disabled=false;b.textContent=t('open');
    if(j._status===200&&j.token){S.token=j.token;S.key=seat?null:k;S.seat=seat;S.acc=j.account;save();render();}
    else if(isBetaCode(k))showLogin(j.error==='beta_revoked'?bt('revoked'):j.error==='ended'?bt('ended'):(j.error==='gumroad_unavailable'||j.error==='network')?errMsg('gumroad'):bt('bad'));
    else showLogin(errMsg(j.error==='gumroad_unavailable'?'gumroad':j.error==='network'?'gumroad':j.error));
  });
}

/* ---------- desk ---------- */
function statusLine(a){
  if(a.beta===true)return '<span class="pd-badge '+(a.plan==='pro'?'pro':'trial')+'">'+esc(a.plan==='pro'?'Agency · Team':'Solo')+'</span> '+esc(bt('status',{date:fmtDate(a.access_until)}));
  if(a.plan==='pro'){
    if(a.status==='cancelling')return '<span class="pd-badge pro">'+esc(t('b_pro'))+'</span><span class="pd-badge warn">'+esc(t('b_cancel'))+'</span> '+esc(t('st_cancelling',{date:fmtDate(a.access_until)}));
    return '<span class="pd-badge pro">'+esc(t('b_pro'))+'</span><span class="pd-badge ok">'+esc(t('b_active'))+'</span> '+esc(t(a.recurrence==='yearly'?'st_pro_yr':'st_pro_mo'));
  }
  var price=a.recurrence==='yearly'?'$468':'$49';
  if(a.status==='trial')return '<span class="pd-badge trial">'+esc(t('b_trial'))+'</span> '+esc(t('st_trial',{price:price,date:fmtDate(a.trial_ends_approx)}));
  if(a.status==='cancelling')return '<span class="pd-badge warn">'+esc(t('b_cancel'))+'</span> '+esc(t('st_cancelling',{date:fmtDate(a.access_until)}));
  return '<span class="pd-badge ok">'+esc(t('b_active'))+'</span> '+esc(t(a.recurrence==='yearly'?'st_active_yr':'st_active_mo'));
}
function render(){
  var a=S.acc;cachePlan(a);proSync(a);$('#pd-login').hidden=true;$('#pd-app').hidden=false;
  $('#pd-status').innerHTML=statusLine(a);
  var pro=PRO();
  [].slice.call(document.querySelectorAll('.pd-pro-only')).forEach(function(el){el.hidden=!pro;});
  [].slice.call(document.querySelectorAll('.pd-owner-only')).forEach(function(el){el.hidden=pro&&!OWNER();});
  [].slice.call(document.querySelectorAll('.pd-member-only')).forEach(function(el){el.hidden=!(pro&&!OWNER());});
  if(pro){$('#pd-h1').textContent=t('pro_h1');var pl=GEN?null:$('#pd-pass-h').parentNode.querySelector('.pd-lead');if(pl)pl.textContent=t('pass_lead_pro');
    var mg=document.querySelector('.pd-statusbar a[href*="gumroad.com/library"]');if(mg)mg.hidden=!OWNER();
    var th=$('#pd-tools-h');if(th)th.textContent=t('pro_tools');}
  $('#pd-who').textContent=pro?(OWNER()?t('who_owner',{email:a.email_masked||'—',last4:a.license_last4,used:a.seats_used,max:a.seats}):t('who_member',{label:a.seat_label||'',agency:a.agency_name||'—'}))
    :t('who',{email:a.email_masked||'—',last4:a.license_last4});
  /* Beta accounts have no Gumroad subscription or license key. */
  var betaLink=document.querySelector('.pd-statusbar a[href*="gumroad.com/library"]');
  if(betaLink&&betaLink._beforeBeta){
    var beforeBeta=betaLink._beforeBeta;
    if(beforeBeta.hidden)betaLink.setAttribute('hidden','');else betaLink.removeAttribute('hidden');
    if(beforeBeta.style===null)betaLink.removeAttribute('style');else betaLink.setAttribute('style',beforeBeta.style);
    betaLink._beforeBeta=null;
    if(pro)betaLink.hidden=!OWNER();
  }
  if(a.beta===true){
    var betaSeats={
      en:['1 seat','{n} seats'],fr:['1 poste','{n} postes'],es:['1 puesto','{n} puestos'],
      de:['1 Platz','{n} Plätze'],it:['1 postazione','{n} postazioni'],ja:['1席','{n}席'],ko:['1좌석','{n}좌석']
    };
    var seatN=pro?Number(a.seats):1;
    if(!seatN||seatN<1)seatN=1;
    $('#pd-who').textContent=(betaSeats[L]||betaSeats[document.documentElement.lang]||betaSeats.en)[seatN===1?0:1].replace('{n}',String(seatN));
    if(betaLink){
      betaLink._beforeBeta={hidden:pro?false:betaLink.hasAttribute('hidden'),style:betaLink.getAttribute('style')};
      betaLink.hidden=true;
      betaLink.style.setProperty('display','none','important');
    }
  }
  $('#pd-agency').value=a.agency_name||'';$('#pd-agency').disabled=pro&&!OWNER();$('#pd-save-agency').hidden=pro&&!OWNER();
  var q=a.quota,bar=$('#pd-quota-bar');
  if(q.limit===null){$('#pd-quota').textContent=t('quota_pro',{used:q.used});bar.parentNode.hidden=true;if($('#pd-issue')){$('#pd-issue').disabled=false;$('#pd-quota-full').hidden=true;}}
  else{$('#pd-quota').textContent=t('quota',{used:q.used,limit:q.limit});
  bar.style.width=Math.min(100,q.used/q.limit*100)+'%';
  var full=q.used>=q.limit;if($('#pd-issue')){$('#pd-issue').disabled=full;$('#pd-quota-full').hidden=!full;}}
  var ul=$('#pd-recent');ul.innerHTML='';
  (a.passports||[]).forEach(function(p){
    var li=document.createElement('li');
    li.innerHTML='<code>'+esc(p.ref)+'</code> '+esc(p.route.from+' → '+p.route.to)+(p.client_ref?' · '+esc(p.client_ref):'')+' · '+esc(p.langs.join(' + ').toUpperCase())+' <a href="'+printUrl(p)+'"'+(GEN?'':' target="_blank" rel="noopener"')+'>'+esc(t('reopen'))+'</a>';
    ul.appendChild(li);
  });
  $('#pd-recent-empty').hidden=!!(a.passports||[]).length;
  renderWatch();
  if(pro){renderSeats();renderLogo();}
  try{document.dispatchEvent(new CustomEvent('petdesk:render',{detail:{account:a}}));}catch(e){} /* Enterprise add-ons (petdesk-crate.js) */
}
/* EN desk: one client-file generator (data-gen-url); other languages keep print.html until translated */
var GEN=document.documentElement.getAttribute('data-gen-url');
function printUrl(p){return (GEN||'print.html')+'?ref='+encodeURIComponent(p.ref);}
function readRoute(){
  var r={};['from','to','state','airline','pet','date','ret'].forEach(function(k){var el=$('#pd-'+k);r[k]=el?el.value:'';});
  r.retdate=$('#pd-retdate').value;return r;
}
function doIssue(){
  var l1=$('#pd-l1').value,l2=$('#pd-l2').value,m=$('#pd-issue-msg');
  if(l1===l2){m.textContent=t('err_langs');m.hidden=false;return;}
  var route=readRoute();if(!route.from||!route.to){m.textContent=t('err_route');m.hidden=false;return;}
  var extra={};
  if(PRO()){extra.pet_name=$('#pd-petname').value.trim();extra.species=route.pet;
    if(!extra.pet_name){m.textContent=t('err_pet_name');m.hidden=false;$('#pd-petname').focus();return;}}
  var w=window.open('about:blank','_blank');
  call('issue',Object.assign({route:route,langs:[l1,l2],client_ref:$('#pd-client').value},extra)).then(function(j){
    if(j._status===200){m.hidden=true;
      var p={ref:j.ref,route:route,langs:[l1,l2],client_ref:$('#pd-client').value};
      if(w)w.location=printUrl(p);else location.href=printUrl(p);
      refresh();
    } else { if(w)w.close(); handleErr(j,m); }
  });
}
function handleErr(j,m){
  if(j._status===401){var e=j.error==='session_replaced'?(PRO()?'session_replaced_pro':'session_replaced'):(j.error==='seat_revoked'||j.error==='owner_reverify')?j.error:'session';clear();showLogin(errMsg(e));return;}
  if(j._status===403&&(j.error==='owner_only'||j.error==='pro_only')){m.textContent=errMsg(j.error);m.hidden=false;return;}
  if(j._status===403){var bm=(j.error==='beta_revoked'||j.error==='ended')&&(isBetaCode(S.key)||(function(){try{return (JSON.parse(localStorage.getItem('pd_plan')||'null')||{}).beta===1;}catch(e){return false;}})());var msg=bm?(j.error==='beta_revoked'?bt('revoked'):bt('ended')):errMsg(j.error);clear();showLogin(msg);return;}
  m.textContent=errMsg(j.error==='quota_reached'?'quota':j.error);m.hidden=false;
}
function refresh(){call('me').then(function(j){if(j._status===200){S.acc=j.account;render();}else handleErr(j,$('#pd-issue-msg'));});}
function doProfile(){
  var m=$('#pd-profile-msg');
  call('profile',{agency_name:$('#pd-agency').value}).then(function(j){
    if(j._status===200){S.acc=j.account;m.textContent=t('saved');m.hidden=false;setTimeout(function(){m.hidden=true;},2500);}else handleErr(j,m);
  });
}

/* ---------- watchlist ---------- */
var UPD=null;
function airlines(){var sel=$('#pd-airline');return [].slice.call(sel.options).filter(function(o){return o.value;}).map(function(o){return [o.value,o.text];});}
function renderWatch(){
  if(PRO())return renderAlerts();
  var box=$('#pd-watch-list');box.innerHTML='';var w=S.acc.watch||[];
  airlines().forEach(function(a){
    var id='pdw-'+a[0];var lab=document.createElement('label');lab.className='pd-chk';
    lab.innerHTML='<input type="checkbox" id="'+id+'" value="'+esc(a[0])+'"'+(w.indexOf(a[0])>=0?' checked':'')+'> '+esc(a[1]);
    box.appendChild(lab);
  });
  box.onchange=function(e){var n=box.querySelectorAll('input:checked').length;if(n>5){e.target.checked=false;var m=$('#pd-watch-msg');m.textContent=t('watch_limit');m.hidden=false;}};
  loadUpdates().then(function(list){
    var hits=list.filter(function(u){return w.indexOf(u.slug)>=0;});
    var ul=$('#pd-watch-hits');ul.innerHTML='';
    hits.forEach(function(u){var li=document.createElement('li');li.innerHTML='<time>'+esc(u.date)+'</time> <b>'+esc(u.name)+'</b>: '+esc(u.text)+(u.src?' <a href="'+esc(u.src)+'" rel="noopener" target="_blank">'+esc(t('source'))+'</a>':'');ul.appendChild(li);});
    $('#pd-watch-none').hidden=!!hits.length||!w.length;$('#pd-watch-pick').hidden=!!w.length;
  });
}
function loadUpdates(){
  if(UPD)return Promise.resolve(UPD);
  return fetch(BASE+LANG_PATH[L]+'updates.html').then(function(r){return r.text();}).then(function(h){
    var d=new DOMParser().parseFromString(h,'text/html');
    UPD=[].slice.call(d.querySelectorAll('ul.changes > li')).map(function(li){
      var a=li.querySelector('a[href*="airlines/"]');var src=[].slice.call(li.querySelectorAll('a')).filter(function(x){return /^https?:/.test(x.getAttribute('href'));})[0];
      var m=a&&a.getAttribute('href').match(/airlines\/([a-z0-9-]+)\.html/);
      var txt=li.textContent.replace(/\s+/g,' ');var time=li.querySelector('time');
      var body=txt.replace(time?time.textContent:'','').replace(a?a.textContent:'','').replace(/^\s*:\s*/,'').replace(/\s*source\s*(unofficial source)?\s*$/i,'').trim();
      return {slug:m?m[1]:'',name:a?a.textContent:'',date:time?time.textContent:'',text:body,src:src?src.getAttribute('href'):''};
    });return UPD;
  }).catch(function(){UPD=[];return UPD;});
}
/* Pro: unlimited airline rule-change alerts in the Desk (no email), flagged from the dated Updates log */
function renderAlerts(){
  var box=$('#pd-watch-list');box.innerHTML='';var w=S.acc.watch||[];
  $('#pd-watch-h').textContent=t('sec_alerts');var ld=$('#pd-watch-h').parentNode.querySelector('.pd-lead');if(ld){ld.textContent=t('alerts_lead');var det=ld.nextElementSibling;if(!det||!det.classList||!det.classList.contains('pd-more')){det=document.createElement('details');det.className='pd-more';var sm=document.createElement('summary');sm.textContent=({en:'More details',es:'Más detalles',fr:'Plus de détails',de:'Mehr Details',it:'Altri dettagli',ja:'詳細を表示'}[(document.documentElement.getAttribute('data-desk-lang')||'en')]||'More details');det.appendChild(sm);det.appendChild(document.createElement('p'));ld.insertAdjacentElement('afterend',det);}var dp=det.querySelector('p');if(dp)dp.textContent=t('alerts_lead_full')||dp.textContent;}
  airlines().forEach(function(a){
    var id='pdw-'+a[0];var lab=document.createElement('label');lab.className='pd-chk';
    lab.innerHTML='<input type="checkbox" id="'+id+'" value="'+esc(a[0])+'"'+(w.indexOf(a[0])>=0?' checked':'')+'> '+esc(a[1]);
    box.appendChild(lab);
  });
  box.onchange=null; /* no 5-airline cap on Pro */
  var seen=$('#pd-alerts-seen');
  if(!seen){seen=document.createElement('button');seen.type='button';seen.className='btn-pro ghost';seen.id='pd-alerts-seen';seen.textContent=t('alerts_seen');
    $('#pd-save-watch').insertAdjacentElement('afterend',seen);seen.insertAdjacentText('beforebegin',' ');
    seen.addEventListener('click',function(){call('alerts',{lang:L,mark_seen:true}).then(function(){renderAlerts();});});}
  call('alerts',{lang:L}).then(function(j){
    var ul=$('#pd-watch-hits');ul.innerHTML='';var items=(j&&j.items)||[];
    items.forEach(function(u){var li=document.createElement('li');li.innerHTML=(u.new?'<span class="pd-newtag">'+esc(t('alerts_new'))+'</span>':'')+'<time>'+esc(u.date)+'</time> <b>'+esc(u.name)+'</b>: '+esc(u.text)+(u.src?' <a href="'+esc(u.src)+'" rel="noopener" target="_blank">'+esc(t('source'))+'</a>':'');ul.appendChild(li);});
    $('#pd-watch-none').hidden=!!items.length||!w.length;$('#pd-watch-pick').hidden=!!w.length;
    if(w.length)$('#pd-watch-pick').hidden=true;
  });
}

/* ---------- Pro: team seats ---------- */
function renderSeats(){
  if(!$('#pd-seats-list'))return;
  call('seats').then(function(j){
    if(j._status!==200)return;
    $('#pd-seats-count').textContent=t('seats_count',{used:j.used,max:j.max});
    var ul=$('#pd-seats-list');ul.innerHTML='';
    var li=document.createElement('li');li.className='pd-seat';
    li.innerHTML='<span class="pd-role owner">'+esc(t('seat_owner'))+'</span><b>'+esc(S.acc.agency_name||'—')+'</b>'+(OWNER()?' <span>('+esc(t('seat_you'))+')</span>':'');
    ul.appendChild(li);
    (j.members||[]).forEach(function(s){
      var li=document.createElement('li');li.className='pd-seat';li.setAttribute('data-seat',s.id);
      li.innerHTML='<span class="pd-role">'+esc(s.label)+'</span><span>••••'+esc(s.key_last4)+'</span><span><span class="pd-dot'+(s.signed_in?' on':'')+'"></span>'+esc(t(s.signed_in?'seat_on':'seat_off'))+'</span>'+
        (s.last_login_at?'<span class="fine" style="margin:0">'+esc(t('seat_last',{date:fmtDate(s.last_login_at)}))+'</span>':'')+
        (OWNER()?'<span class="pd-seat-act"><button class="btn-pro ghost sm" type="button" data-act="seat-reset">'+esc(t('seat_reset'))+'</button><button class="btn-pro ghost sm" type="button" data-act="seat-revoke">'+esc(t('seat_remove'))+'</button></span>':'');
      if(!OWNER()&&S.acc.seat_label===s.label)li.querySelector('.pd-role').insertAdjacentHTML('afterend',' <span>('+esc(t('seat_you'))+')</span>');
      ul.appendChild(li);
      [].slice.call(li.querySelectorAll('button[data-act]')).forEach(function(b){b.addEventListener('click',function(){seatAction(b.getAttribute('data-act'),s);});});
    });
    var full=j.used>=j.max;$('#pd-seat-add').disabled=false;
    var m=$('#pd-seats-msg');if(full&&OWNER()){m.textContent=t('err_seat_limit');m.className='pd-msg warn';m.hidden=false;}else if(m.className.indexOf('warn')>=0)m.hidden=true;
  });
}
function showSeatKey(label,key){$('#pd-seat-keytxt').textContent=t('seat_key_once',{label:label});$('#pd-seat-key').textContent=key;$('#pd-seat-keybox').hidden=false;$('#pd-seat-copy').textContent=t('seat_copy');}
function doSeatAdd(){
  var m=$('#pd-seats-msg');m.className='pd-msg err';m.hidden=true;var label=$('#pd-seat-label').value.trim();
  if(!label){$('#pd-seat-label').focus();return;}
  call('seat-add',{label:label}).then(function(j){
    if(j._status===200){$('#pd-seat-label').value='';showSeatKey(j.seat.label,j.seat_key);renderSeats();}
    else if(j._status===409){m.textContent=t('err_seat_limit');m.hidden=false;}
    else handleErr(j,m);
  });
}
function seatAction(act,s){
  var m=$('#pd-seats-msg');m.className='pd-msg err';m.hidden=true;
  if(!window.confirm(t(act==='seat-revoke'?'seat_confirm_remove':'seat_confirm_reset',{label:s.label})))return;
  call(act,{seat_id:s.id}).then(function(j){
    if(j._status===200){if(j.seat_key)showSeatKey(s.label,j.seat_key);else $('#pd-seat-keybox').hidden=true;renderSeats();refresh();}
    else handleErr(j,m);
  });
}

/* ---------- Pro: agency logo ---------- */
function renderLogo(){
  if(!$('#pd-logo-img'))return;
  call('logo-get').then(function(j){
    var img=$('#pd-logo-img'),has=!!(j&&j.logo_data_url);
    if(has){img.src=j.logo_data_url;try{var b=JSON.parse(localStorage.getItem('pcc_pro_brand')||'{}');b.logo=j.logo_data_url;localStorage.setItem('pcc_pro_brand',JSON.stringify(b));}catch(e){}}img.hidden=!has;$('#pd-logo-none').hidden=has;$('#pd-logo-remove').hidden=!has||!OWNER();
  });
}
function doLogo(ev){
  var f=ev.target.files&&ev.target.files[0],m=$('#pd-logo-msg'),ok=$('#pd-logo-ok');m.hidden=true;ok.hidden=true;if(!f)return;
  if(f.size>200*1024){m.textContent=t('err_logo_size');m.hidden=false;ev.target.value='';return;}
  if(!/^image\/(png|jpeg)$/.test(f.type)){m.textContent=t('err_logo_type');m.hidden=false;ev.target.value='';return;}
  var r=new FileReader();r.onload=function(){
    var b64=String(r.result).split(',')[1]||'';
    call('logo',{data_b64:b64}).then(function(j){ev.target.value='';
      if(j._status===200){ok.textContent=t('logo_saved');ok.hidden=false;renderLogo();}
      else{m.textContent=errMsg(j.error);m.hidden=false;}
    });
  };r.readAsDataURL(f);
}
function doLogoRemove(){call('logo',{remove:true}).then(function(j){if(j._status===200){var ok=$('#pd-logo-ok');ok.textContent=t('logo_removed');ok.hidden=false;renderLogo();}});}

function doWatch(){
  var slugs=[].slice.call(document.querySelectorAll('#pd-watch-list input:checked')).map(function(i){return i.value;});
  var m=$('#pd-watch-msg');
  call('watch',{slugs:slugs}).then(function(j){if(j._status===200){S.acc.watch=j.watch;m.textContent=t('saved');m.hidden=false;renderWatch();}else handleErr(j,m);});
}

/* ---------- route selects: same options as the public Passport tool ---------- */
/* The hidden passport iframes run the site's language script, which saves their language as the
   visitor's site language (ppc_lang). Put the visitor's own choice back once they have loaded. */
var PPC_LANG_KEPT=(function(){try{return localStorage.getItem('ppc_lang');}catch(e){return null;}})();
function restoreLang(){try{if(PPC_LANG_KEPT===null)localStorage.removeItem('ppc_lang');else localStorage.setItem('ppc_lang',PPC_LANG_KEPT);}catch(e){}}
window.addEventListener('pagehide',restoreLang);
function fillSelects(){
  var fr=document.createElement('iframe');fr.hidden=true;fr.setAttribute('aria-hidden','true');fr.tabIndex=-1;
  fr.src=BASE+LANG_PATH[L]+'passport/?pdesk=1';
  fr.onload=function(){
    restoreLang();var tries=0;(function wait(){
      try{var d=fr.contentDocument;var f=d.getElementById('from');
        if(f&&f.options.length>1){['from','to','state','airline'].forEach(function(k){var el=$('#pd-'+k);if(el)el.innerHTML=d.getElementById(k).innerHTML;});
          if($('#pd-to'))$('#pd-to').value='FR';fr.remove();restoreLang();if(S.acc)renderWatch();return;}
      }catch(e){}
      if(++tries<60)setTimeout(wait,100);
    })();
  };
  document.body.appendChild(fr);
}

function init(){
  /* optional elements (seats, logo...) may be missing on a page: bind only what exists */
  function on(sel,ev,fn){var el=$(sel);if(el)el.addEventListener(ev,fn);}
  on('#pd-form','submit',doLogin);
  on('#pd-issue','click',doIssue);
  on('#pd-save-agency','click',doProfile);
  on('#pd-save-watch','click',doWatch);
  on('#pd-seat-add','click',doSeatAdd);
  on('#pd-seat-label','keydown',function(e){if(e.key==='Enter')doSeatAdd();});
  on('#pd-seat-copy','click',function(){var k=$('#pd-seat-key').textContent;try{navigator.clipboard.writeText(k).then(function(){$('#pd-seat-copy').textContent=t('seat_copied');});}catch(e){}});
  on('#pd-logo-file','change',doLogo);
  on('#pd-logo-remove','click',doLogoRemove);
  on('#pd-logout','click',function(){call('logout').then(function(){clear();showLogin(t('bye'));});});
  fillSelects();
  load();
  buildEmailLogin();
  if(magicFromHash())return;
  if(S.token){call('me').then(function(j){if(j._status===200){S.acc=j.account;render();}else{var bp=null;try{bp=JSON.parse(localStorage.getItem('pd_plan')||'null');}catch(e){}var bmsg=bp&&bp.beta===1&&(j.error==='beta_revoked'||j.error==='ended')?(j.error==='beta_revoked'?bt('revoked'):bt('ended')):'';clear();showLogin(j._status===401&&j.error==='session_replaced'?errMsg('session_replaced'):bmsg);}});}
  else showLogin('');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
