/* 29/12/2026 beta access guard (beta accounts only; other Pet Desk sessions are not touched).
   Stations read localStorage once, when their async script runs. This deferred file runs before that, so:
   - a beta access past its server end date (pd_plan.until) is cleared here, and the stations stay locked;
   - a revoked beta code is detected by a read-only server check (beta-status, at most every 10 min per tab),
     then the cached Pro state is cleared and the page reloads once if the stations had already opened.
   Client files stored on this device (planner scenarios, pets, branding) are kept. */
(function(){
  var KEY='petdesk',PK='pd_plan';
  function rd(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
  function lock(){
    try{localStorage.removeItem(KEY);localStorage.removeItem(PK);}catch(e){}
    try{var h=document.documentElement;h.classList.remove('ppc-pro','ppc-pro-wait','ppc-pro-stations');
      ['ppc-pro-bar','ppc-pro-banner'].forEach(function(id){var e=document.getElementById(id);if(e)e.remove();});h.style.removeProperty('--pp-ban');}catch(e){}
  }
  function opened(){try{return document.documentElement.classList.contains('ppc-pro-stations')||document.documentElement.classList.contains('ppc-pro');}catch(e){return false;}}
  function reloadOnce(){try{if(sessionStorage.getItem('pd_beta_reload')==='1')return;sessionStorage.setItem('pd_beta_reload','1');}catch(e){}
    if(opened())location.reload();}
  var p=rd(PK);if(!p||p.beta!==1)return;
  var until=p.until?Date.parse(p.until):NaN;
  if(!isNaN(until)&&Date.now()>=until){lock();return;}
  if(!isNaN(until)){var ms=until-Date.now();if(ms<2147483647)setTimeout(function(){var q=rd(PK);if(q&&q.beta===1){lock();reloadOnce();}},ms+500);}
  var s=rd(KEY),code=s&&s.key?String(s.key).replace(/\s+/g,'').toUpperCase():'';
  if(!/^PDB-[A-Z2-7]{6}-[A-Z2-7]{6}-[A-Z2-7]{6}-[A-Z2-7]{6}$/.test(code))return; /* team seat device: end date only */
  var last=0;try{last=+sessionStorage.getItem('pd_beta_chk')||0;}catch(e){}
  if(Date.now()-last<10*60*1000)return;
  var local=/^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  var url=(local?'/fn/petdesk/':'https://uouccgyeujtmbeeneuwq.supabase.co/functions/v1/petdesk/')+'beta-status';
  var h={'content-type':'application/json'};
  if(!local){var pk='sb_publishable_J3NaUoRdx7d5FBDfsFqGFQ__GY9uwYo';h.apikey=pk;h.authorization='Bearer '+pk;}
  try{
    fetch(url,{method:'POST',headers:h,body:JSON.stringify({beta_code:code})}).then(function(r){
      return r.json().catch(function(){return {};}).then(function(j){
        try{sessionStorage.setItem('pd_beta_chk',String(Date.now()));}catch(e){}
        if(r.status===403&&(j.error==='ended'||j.error==='beta_revoked'||j.error==='beta_unknown')){lock();reloadOnce();return;}
        if(r.status===200&&j.active===true){
          var q=rd(PK);if(q&&q.beta===1){if(j.access_until)q.until=j.access_until;try{localStorage.setItem(PK,JSON.stringify(q));}catch(e){}}
          try{sessionStorage.removeItem('pd_beta_reload');}catch(e){}
        }
      });
    }).catch(function(){});
  }catch(e){}
})();
/* Paw Passport - optional-cookies consent banner (Google Analytics audience measurement + Meta Pixel ad/conversion measurement).
   Shown on arrival until the visitor chooses Accept or Decline; the choice is remembered in localStorage on this device
   (ppc-cookie-consent = 'granted' | 'denied'). Google Analytics 4 (head snippet) loads on every page with Consent Mode v2 defaults by region
   (EU/EEA + GB + CH: analytics_storage denied; elsewhere: granted); Accept/Decline/Cookie settings here send the matching gtag('consent','update').
   The Meta Pixel (head snippet) loads only when the choice is 'granted'.
   "Cookie settings" links ([data-ppc-cookie-settings], e.g. on privacy.html) clear the choice and show the banner again.
   Fixed position (no layout shift); sits below menus/overlays and above any sticky bottom CTA. */
(function(){
  var K='ppc-cookie-consent';
  function choice(){ try{ var v=localStorage.getItem(K); return (v==='granted'||v==='denied')?v:''; }catch(e){ return ''; } }
  var GA='<span translate="no">Google Analytics</span>', MP='<span translate="no">Meta Pixel</span>';
  var T={
    en:['We use '+GA+' to measure visits and, if you accept, the '+MP+'. In Europe, no analytics cookies without your consent.','Privacy','Accept','Decline','Cookie consent','Cookie settings'],
    fr:['Nous utilisons '+GA+' pour mesurer l’audience et, si vous acceptez, le '+MP+'. En Europe, aucun cookie de mesure sans votre accord.','Confidentialité','Accepter','Refuser','Consentement aux cookies','Paramètres des cookies'],
    es:['Usamos '+GA+' para medir las visitas y, si usted acepta, el '+MP+'. En Europa, ninguna cookie de analítica sin su consentimiento.','Privacidad','Aceptar','Rechazar','Consentimiento de cookies','Configuración de cookies'],
    de:['Wir nutzen '+GA+' zur Besuchsmessung und, wenn Sie zustimmen, das '+MP+'. In Europa keine Analyse-Cookies ohne Ihre Zustimmung.','Datenschutz','Akzeptieren','Ablehnen','Cookie-Einwilligung','Cookie-Einstellungen'],
    it:['Usiamo '+GA+' per misurare le visite e, se accetta, il '+MP+'. In Europa, nessun cookie di analisi senza il Suo consenso.','Privacy','Accetta','Rifiuta','Consenso ai cookie','Impostazioni cookie'],
    ja:['訪問数の計測に'+GA+'を使用し、同意いただいた場合は'+MP+'も使用します。欧州では、同意なしに分析用Cookieを使用しません。','プライバシー','同意する','拒否する','Cookieへの同意','Cookieの設定'],
    ko:["방문자 통계를 측정하기 위해 {GA}를 사용하며, 동의하시는 경우 {MP}도 함께 사용합니다. 유럽 지역에서는 귀하의 동의 없이 분석용 쿠키를 사용하지 않습니다.","개인정보처리방침","동의","거부","쿠키 동의","쿠키 설정"]
  };
  var m=location.pathname.match(/^\/(fr|es|de|it|ja|ko)(\/|$)/);
  var de=document.documentElement, L=m?m[1]:(de.getAttribute('data-ppc-locale')||de.getAttribute('lang')||'en').slice(0,2).toLowerCase();
  if(!T[L]) L='en';
  var t=T[L], priv=(L==='en'||L==='ko'?'':'/'+L)+'/privacy.html'; /* ko: no /ko/privacy.html yet -> EN privacy */
  function init(force){
    if(document.getElementById('ppc-cookie')) return;
    if(!force && choice()) return;
    var st=document.createElement('style');
    st.textContent='#ppc-cookie{position:fixed;z-index:35;left:12px;right:12px;bottom:12px;margin:0 auto;max-width:600px;box-sizing:border-box;display:flex;align-items:center;gap:12px;padding:10px 12px 10px 16px;background:#071012f2;color:#f5efe0;border:1px solid #d9b765;border-radius:12px;box-shadow:0 8px 24px #0006;font:400 13px/1.4 inherit;font-family:inherit;visibility:visible!important;opacity:1!important;animation:none!important}'
      +'#ppc-cookie p{margin:0;flex:1;min-width:0;font-size:13px;line-height:1.4;color:inherit}'
      +'#ppc-cookie a{color:#e3c27a;text-decoration:underline;white-space:nowrap}'
      +'#ppc-cookie button{flex:none;min-height:40px;min-width:56px;padding:0 14px;border:1px solid #d9b765;background:transparent;color:#e3c27a;border-radius:999px;font:600 14px/1 inherit;font-family:inherit;cursor:pointer}'
      +'#ppc-cookie button:hover,#ppc-cookie button:focus-visible{background:#d9b765;color:#071012}'
      +'#ppc-cookie .ppc-cookie-btns{flex:none;display:flex;gap:8px}'
      +'@media (max-width:720px){#ppc-cookie{left:8px;right:8px;bottom:8px;gap:8px;padding:6px 6px 6px 12px;border-radius:10px}#ppc-cookie p{font-size:12px;line-height:1.35}#ppc-cookie button{min-height:36px;min-width:48px;padding:0 12px;font-size:13px}#ppc-cookie .ppc-cookie-btns{gap:6px}}'
      +'html.ppc-menu-open #ppc-cookie{display:none}'
      +'@media print{#ppc-cookie{display:none}}';
    document.head.appendChild(st);
    var d=document.createElement('div');
    d.id='ppc-cookie'; d.setAttribute('role','region'); d.setAttribute('aria-label',t[4]); d.setAttribute('lang',L==='en'?'en':L);
    d.innerHTML='<p>'+t[0]+' <a href="'+priv+'">'+t[1]+'</a></p><span class="ppc-cookie-btns"><button type="button" data-ppc-consent="denied">'+t[3]+'</button><button type="button" data-ppc-consent="granted">'+t[2]+'</button></span>';
    /* keep any sticky bottom CTA (e.g. .pd-sticky) and the page end uncovered */
    var pb=document.body.style.paddingBottom;
    function lift(){
      var h=0, s=document.querySelectorAll('.pd-sticky');
      for(var i=0;i<s.length;i++){ var cs=getComputedStyle(s[i]); if(cs.position==='fixed'&&cs.display!=='none'&&s[i].offsetHeight) h=Math.max(h,s[i].offsetHeight); }
      if(h){
        /* a sticky bottom CTA bar owns the bottom edge: show the notice just under the header instead */
        var top=0, nv=document.querySelectorAll('header,.ppc-metro,nav.ppc-metro,[class^="ppc-metro"]');
        for(var j=0;j<nv.length;j++){ var b=nv[j].getBoundingClientRect().bottom; if(b>top&&b<innerHeight/2) top=Math.round(b); }
        d.style.top=(top+8)+'px'; d.style.bottom='auto'; document.body.style.paddingBottom=pb;
      } else {
        d.style.top=''; d.style.bottom='';
        document.body.style.paddingBottom=(d.offsetHeight+24)+'px';
      }
    }
    function close(){ window.removeEventListener('resize',lift); d.remove(); document.body.style.paddingBottom=pb; }
    Array.prototype.forEach.call(d.querySelectorAll('button[data-ppc-consent]'),function(b){
      b.addEventListener('click',function(){
        var v=b.getAttribute('data-ppc-consent');
        try{ localStorage.setItem(K,v); }catch(e){}
        if(v==='granted'){
          /* Consent Mode v2: allow GA4 analytics cookies (needed in the EU/EEA + GB + CH, where the default is denied) */
          if(typeof window.gtag==='function'){ try{ window.gtag('consent','update',{analytics_storage:'granted'}); }catch(e){} }
          if(typeof window.__pccLoadGA4==='function'){ try{ window.__pccLoadGA4(); }catch(e){} }
          if(typeof window.__pccMetaPixelLoad==='function'){ try{ window.__pccMetaPixelLoad(); }catch(e){} }
        } else {
          /* Decline: GA4 analytics cookies denied, whatever the region */
          if(typeof window.gtag==='function'){ try{ window.gtag('consent','update',{analytics_storage:'denied'}); }catch(e){} }
        }
        if(v!=='granted' && ((window.__pccMetaPixelInit && typeof window.fbq==='function') || window.__pccGA4Init)){
          /* choice changed to Decline after the Meta Pixel was loaded on this page (or GA4 was loaded): stop Meta tracking and reload */
          if(typeof window.fbq==='function'){ try{ window.fbq('consent','revoke'); }catch(e){} }
          close(); location.reload(); return;
        }
        close();
      });
    });
    document.body.appendChild(d);
    lift(); window.addEventListener('resize',lift);
    /* never sit over an open mobile menu */
    var mb=document.querySelector('.menu-btn');
    if(mb&&window.MutationObserver){
      var sync=function(){ document.documentElement.classList.toggle('ppc-menu-open',mb.getAttribute('aria-expanded')==='true'); };
      new MutationObserver(sync).observe(mb,{attributes:true,attributeFilter:['aria-expanded']}); sync();
    }
  }
  /* "Cookie settings": lets the visitor change or withdraw the choice at any time */
  function settings(){
    Array.prototype.forEach.call(document.querySelectorAll('[data-ppc-cookie-settings]'),function(b){
      b.textContent=T[L][5];
      b.addEventListener('click',function(){
        /* Consent Mode v2: withdrawing the choice stops GA4 analytics cookies until the visitor accepts again;
           the withdrawal is remembered as 'denied' so the next page load does not fall back to the regional default */
        try{ localStorage.setItem(K,'denied'); }catch(e){}
        if(typeof window.gtag==='function'){ try{ window.gtag('consent','update',{analytics_storage:'denied'}); }catch(e){} }
        init(true);
        var d=document.getElementById('ppc-cookie'); if(d){ var f=d.querySelector('button'); if(f) f.focus(); }
      });
    });
  }
  function start(){ init(false); settings(); }
  if(document.body) start(); else document.addEventListener('DOMContentLoaded',start);
})();
/* Pro mode loader (lot Pro 16/12/2026). Visitors: reads two localStorage keys and stops, nothing else changes.
   A device with a Pet Desk session whose last known plan is 'pro' (cached by petdesk.js / pcc-generator.js,
   max 14 days) gets: promo/Amazon hiding CSS right now, an empty waiting state for the banner/bar (no text
   flicker), then /assets/js/ppc-pro.js fills them in the page language. */
(function(){
  var d=document,h=d.documentElement;
  try{
    var s=JSON.parse(localStorage.getItem('petdesk')||'null'),p=JSON.parse(localStorage.getItem('pd_plan')||'null');
    var _pl=p&&String(p.plan||'').toLowerCase();if(!s||!s.token||!p||(_pl!=='pro'&&_pl!=='starter'&&_pl!=='solo'&&_pl!=='agency'&&_pl!=='team')||!(Date.now()-(+p.at||0)<14*864e5))return;
  }catch(e){return;}
  h.classList.add('ppc-pro','ppc-pro-wait'); /* same class as the synchronous head snippet (ppc-pro-head), which already hid promos/Amazon before first paint */
  var st=d.createElement('style');st.id='ppc-pro-hide'; /* fallback for a page without the head snippet */
  try{if([].some.call(d.scripts,function(x){return !x.src&&x.textContent.indexOf('ppc-pro-head')>=0;}))st=null;}catch(e){}
  if(st){
  st.textContent='html.ppc-pro .ppc-trip-pass,html.ppc-pro .pl2-passes,html.ppc-pro .pl2-pass,html.ppc-pro .tp-cta,html.ppc-pro .cc-b2b,'+
    'html.ppc-pro .cc-prods,html.ppc-pro .c-prod,html.ppc-pro .ppc-amazon-sizes,html.ppc-pro .ppc-amz-specs,html.ppc-pro .ppc-xmas-products,'+
    'html.ppc-pro a[href*="gumroad.com/l/"],html.ppc-pro a[href*="amazon.com"],html.ppc-pro a[href*="amzn.to"],html.ppc-pro [data-pro-hide]{display:none!important}'+
    'html.ppc-pro li:has(>a[href$="/trip-passes/"]),html.ppc-pro svg a[href$="/trip-passes/"],html.ppc-pro a.pl2-red[href$="/trip-passes/"]{display:none!important}'+
    'html.ppc-pro body{padding-bottom:40px}'+
    '#ppc-pro-bar.is-wait{position:fixed;left:0;right:0;bottom:0;height:40px;background:#050d26;border-top:1px solid #d9b765;z-index:900}'+
    '#ppc-pro-banner.is-wait{position:relative;z-index:6;min-height:132px;background:linear-gradient(180deg,#0b1a44,#050d26);border-bottom:2px solid #d9b765}'+
    'html.ppc-pro body.intro-home .intro{top:var(--pp-ban,132px)!important;bottom:0!important;height:auto!important}'+
    '@media print{#ppc-pro-bar,#ppc-pro-banner{display:none!important}html.ppc-pro body{padding-bottom:0}}';
  (d.head||h).appendChild(st);}
  function hold(){
    if(!d.getElementById('ppc-pro-bar')){var b=d.createElement('div');b.id='ppc-pro-bar';b.className='is-wait';b.setAttribute('aria-busy','true');d.body.appendChild(b);}
    if(d.body.classList.contains('intro-home')&&!d.getElementById('ppc-pro-banner')){var n=d.createElement('div');n.id='ppc-pro-banner';n.className='is-wait';n.setAttribute('aria-busy','true');d.body.insertBefore(n,d.body.firstChild);}
  }
  if(d.body)hold();else d.addEventListener('DOMContentLoaded',hold);
  var sc=d.createElement('script');sc.src='/assets/js/ppc-pro.js?v=20261219p11';sc.async=true;
  sc.onerror=function(){h.classList.remove('ppc-pro-wait');var x=d.querySelectorAll('#ppc-pro-bar.is-wait,#ppc-pro-banner.is-wait');for(var i=0;i<x.length;i++)x[i].remove();};
  (d.head||h).appendChild(sc);
})();

/* Line 8 Pro Stations loader (2026-12-29): lights up /hub/ & metro Line 8 + unlocks 6 Pro stations when active, shows compact non-intrusive teaser when logged out. */
(function(){var d=document;if(d.querySelector('script[src*="pcc-pro-stations.js"]'))return;var sc=d.createElement('script');sc.src='/assets/js/pcc-pro-stations.js?v=20261229solo1';sc.async=true;(d.head||d.documentElement).appendChild(sc);})();
