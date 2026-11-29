/* Paw Passport - analytics-only cookie notice (no ads, no ad cookies).
   Informational: shown on arrival until dismissed; dismissal remembered in localStorage on this device.
   Fixed position (no layout shift); sits below menus/overlays and above any sticky bottom CTA. */
(function(){
  var K='ppc-cookie-ok';
  try{ if(localStorage.getItem(K)==='1') return; }catch(e){}
  var T={
    en:['This site uses Google Analytics cookies only to count visits. No ads, no ad cookies.','Privacy','OK','Cookie notice'],
    fr:['Ce site utilise uniquement des cookies Google Analytics pour compter les visites. Pas de publicité, pas de cookies publicitaires.','Confidentialité','OK','Avis sur les cookies'],
    es:['Este sitio solo usa cookies de Google Analytics para contar las visitas. Sin anuncios ni cookies publicitarias.','Privacidad','OK','Aviso de cookies'],
    de:['Diese Website verwendet nur Google-Analytics-Cookies, um Besuche zu zählen. Keine Werbung, keine Werbe-Cookies.','Datenschutz','OK','Cookie-Hinweis'],
    it:['Questo sito usa solo cookie di Google Analytics per contare le visite. Nessuna pubblicità, nessun cookie pubblicitario.','Privacy','OK','Avviso sui cookie'],
    ja:['このサイトは訪問数の計測のためだけにGoogleアナリティクスのCookieを使用しています。広告や広告用Cookieは使用していません。','プライバシー','OK','Cookieに関するお知らせ']
  };
  var m=location.pathname.match(/^\/(fr|es|de|it|ja)(\/|$)/);
  var de=document.documentElement, L=m?m[1]:(de.getAttribute('data-ppc-locale')||de.getAttribute('lang')||'en').slice(0,2).toLowerCase();
  if(!T[L]) L='en';
  var t=T[L], priv=(L==='en'?'':'/'+L)+'/privacy.html';
  function init(){
    if(document.getElementById('ppc-cookie')) return;
    var st=document.createElement('style');
    st.textContent='#ppc-cookie{position:fixed;z-index:35;left:12px;right:12px;bottom:12px;margin:0 auto;max-width:600px;box-sizing:border-box;display:flex;align-items:center;gap:12px;padding:10px 12px 10px 16px;background:#071012f2;color:#f5efe0;border:1px solid #d9b765;border-radius:12px;box-shadow:0 8px 24px #0006;font:400 13px/1.4 inherit;font-family:inherit;visibility:visible!important;opacity:1!important;animation:none!important}'
      +'#ppc-cookie p{margin:0;flex:1;min-width:0;font-size:13px;line-height:1.4;color:inherit}'
      +'#ppc-cookie a{color:#e3c27a;text-decoration:underline;white-space:nowrap}'
      +'#ppc-cookie button{flex:none;min-height:40px;min-width:56px;padding:0 14px;border:1px solid #d9b765;background:transparent;color:#e3c27a;border-radius:999px;font:600 14px/1 inherit;font-family:inherit;cursor:pointer}'
      +'#ppc-cookie button:hover,#ppc-cookie button:focus-visible{background:#d9b765;color:#071012}'
      +'@media (max-width:720px){#ppc-cookie{left:8px;right:8px;bottom:8px;gap:8px;padding:6px 6px 6px 12px;border-radius:10px}#ppc-cookie p{font-size:12px;line-height:1.35}#ppc-cookie button{min-height:36px;min-width:48px;padding:0 12px;font-size:13px}}'
      +'html.ppc-menu-open #ppc-cookie{display:none}'
      +'@media print{#ppc-cookie{display:none}}';
    document.head.appendChild(st);
    var d=document.createElement('div');
    d.id='ppc-cookie'; d.setAttribute('role','region'); d.setAttribute('aria-label',t[3]); d.setAttribute('lang',L==='en'?'en':L);
    d.innerHTML='<p>'+t[0]+' <a href="'+priv+'">'+t[1]+'</a></p><button type="button">'+t[2]+'</button>';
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
    d.querySelector('button').addEventListener('click',function(){
      try{ localStorage.setItem(K,'1'); }catch(e){}
      window.removeEventListener('resize',lift); d.remove(); document.body.style.paddingBottom=pb;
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
  if(document.body) init(); else document.addEventListener('DOMContentLoaded',init);
})();
