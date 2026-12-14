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
    en:['Optional cookies help us measure visits ('+GA+') and ad results and conversions ('+MP+'). They are used only if you accept.','Privacy','Accept','Decline','Cookie consent','Cookie settings'],
    fr:['Des cookies optionnels nous aident à mesurer les visites ('+GA+') ainsi que les résultats publicitaires et les conversions ('+MP+'). Ils ne sont utilisés que si vous acceptez.','Confidentialité','Accepter','Refuser','Consentement aux cookies','Paramètres des cookies'],
    es:['Las cookies opcionales nos ayudan a medir las visitas ('+GA+') y los resultados publicitarios y las conversiones ('+MP+'). Solo se usan si usted acepta.','Privacidad','Aceptar','Rechazar','Consentimiento de cookies','Configuración de cookies'],
    de:['Optionale Cookies helfen uns, Besuche ('+GA+') sowie Werbeergebnisse und Conversions ('+MP+') zu messen. Sie werden nur verwendet, wenn Sie zustimmen.','Datenschutz','Akzeptieren','Ablehnen','Cookie-Einwilligung','Cookie-Einstellungen'],
    it:['I cookie facoltativi ci aiutano a misurare le visite ('+GA+') e i risultati pubblicitari e le conversioni ('+MP+'). Vengono usati solo se accetta.','Privacy','Accetta','Rifiuta','Consenso ai cookie','Impostazioni cookie'],
    ja:[GA+'による訪問数の計測と、'+MP+'による広告効果・コンバージョンの計測のために、任意のCookieを使用します。これらは同意いただいた場合にのみ使用されます。','プライバシー','同意する','拒否する','Cookieへの同意','Cookieの設定']
  };
  var m=location.pathname.match(/^\/(fr|es|de|it|ja)(\/|$)/);
  var de=document.documentElement, L=m?m[1]:(de.getAttribute('data-ppc-locale')||de.getAttribute('lang')||'en').slice(0,2).toLowerCase();
  if(!T[L]) L='en';
  var t=T[L], priv=(L==='en'?'':'/'+L)+'/privacy.html';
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
