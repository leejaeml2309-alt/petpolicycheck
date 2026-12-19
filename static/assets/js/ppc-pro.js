/* PetPolicyCheck — Pro mode (lot Pro 16/12/2026).
   Loaded ONLY by the loader at the end of ppc-cookie.js, when this device holds a Pet Desk session whose last
   known plan is 'pro' (localStorage 'petdesk' token + 'pd_plan' written by petdesk.js / pcc-generator.js).
   Visitors never load this file: their pages are unchanged.
   - « Outils Pro » banner at the top of the home page + a small Pro bar on every page (6 languages, chosen here
     at load time, never baked into the HTML; the loader shows an empty waiting state first, no text flicker);
   - hides Trip Pass / Pet Desk promos and Amazon blocks and links (CSS from the loader + this DOM pass).
   Purely cosmetic: access to the Desk itself is still checked server side. */
(function(){
'use strict';
var d=document,h=d.documentElement,P=location.pathname;
var m=P.match(/^\/(fr|es|de|ja|it)\//),L=m?m[1]:'en',B=m?'/'+L+'/':'/';
var TX={
 en:{ban:'Pro tools',banP:'Signed in to Pet Desk Pro on this device: your work tools, one click away.',bar:'Pet Desk Pro',desk:'My Desk',file:'Client file / Planner',planner:'Trip planner',titer:'Titer calculator',crate:'Crate calculator',cmp:'Airline comparator',pass:'Pet passport',nav:'Pro tools'},
 fr:{ban:'Outils Pro',banP:'Connecté à Pet Desk Pro sur cet appareil : vos outils de travail en un clic.',bar:'Pet Desk Pro',desk:'Mon Desk',file:'Dossier client / Planificateur',planner:'Planificateur',titer:'Calcul du titrage',crate:'Calcul de caisse',cmp:'Comparateur compagnies',pass:'Passeport animal',nav:'Outils Pro'},
 es:{ban:'Herramientas Pro',banP:'Sesión iniciada en Pet Desk Pro en este dispositivo: sus herramientas de trabajo a un clic.',bar:'Pet Desk Pro',desk:'Mi Desk',file:'Expediente / Planificador',planner:'Planificador',titer:'Cálculo de titulación',crate:'Cálculo de transportín',cmp:'Comparador de aerolíneas',pass:'Pasaporte de mascota',nav:'Herramientas Pro'},
 de:{ban:'Pro-Tools',banP:'Bei Pet Desk Pro auf diesem Gerät angemeldet: Ihre Arbeitswerkzeuge mit einem Klick.',bar:'Pet Desk Pro',desk:'Mein Desk',file:'Kundenakte / Planer',planner:'Reiseplaner',titer:'Titer-Rechner',crate:'Box-Rechner',cmp:'Airline-Vergleich',pass:'Heimtierausweis',nav:'Pro-Tools'},
 ja:{ban:'Proツール',banP:'この端末で Pet Desk Pro にログイン中：業務ツールにワンクリックでアクセスできます。',bar:'Pet Desk Pro',desk:'マイ Desk',file:'顧客ファイル・プランナー',planner:'旅行プランナー',titer:'抗体価計算',crate:'クレート計算',cmp:'航空会社比較',pass:'ペットパスポート',nav:'Proツール'},
 it:{ban:'Strumenti Pro',banP:'Accesso a Pet Desk Pro su questo dispositivo: i tuoi strumenti di lavoro a portata di clic.',bar:'Pet Desk Pro',desk:'Il mio Desk',file:'Fascicolo / Pianificatore',planner:'Pianificatore',titer:'Calcolo titolazione',crate:'Calcolo trasportino',cmp:'Confronto compagnie',pass:'Passaporto animale',nav:'Strumenti Pro'}
};
var T=TX[L]||TX.en;
var TOOLS=[['desk','pro/desk/'],['file','pro/desk/client-file/'],['titer','titer-calculator/'],['crate','crate-calculator/'],['cmp','airlines/compare/'],['pass','passport/']];
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function here(u){return P===u||P===u+'index.html';}
function links(cls,keys){return TOOLS.filter(function(x){return !keys||keys.indexOf(x[0])>=0;}).map(function(x){var u=B+x[1];return '<a class="'+cls+(here(u)?' is-here':'')+'" href="'+u+'"'+(here(u)?' aria-current="page"':'')+'>'+esc(T[x[0]])+'</a>';}).join('');}
function css(){
  if(d.getElementById('ppc-pro-css'))return;
  var s=d.createElement('style');s.id='ppc-pro-css';
  s.textContent=
  '#ppc-pro-banner{position:relative;z-index:5;background:linear-gradient(180deg,#0b1a44,#050d26);border-bottom:2px solid #d9b765;color:#f5ecd6;padding:14px 16px 16px;text-align:center;font:inherit;box-sizing:border-box;min-height:132px}'+
  '#ppc-pro-banner .pp-h{margin:0 0 4px;font-size:1.15rem;letter-spacing:.04em;color:#f0d58c;font-weight:800}'+
  '#ppc-pro-banner .pp-p{margin:0 auto 10px;max-width:640px;font-size:.92rem;line-height:1.35;color:#f5ecd6}'+
  '#ppc-pro-banner .pp-t{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;max-width:1100px;margin:0 auto}'+
  '#ppc-pro-banner .pp-a{display:inline-block;padding:7px 12px;border:1px solid rgba(217,183,101,.6);border-radius:999px;color:#f5ecd6;text-decoration:none;font-size:.88rem;font-weight:600;background:rgba(5,13,38,.55)}'+
  '#ppc-pro-banner .pp-a:first-child{background:#d9b765;color:#050d26;border-color:#d9b765}'+
  '#ppc-pro-banner .pp-a:hover,#ppc-pro-banner .pp-a:focus-visible{border-color:#f0d58c;color:#fff}'+
  '#ppc-pro-banner .pp-a:first-child:hover{color:#050d26;background:#f0d58c}'+
  '#ppc-pro-bar{position:fixed;left:0;right:0;bottom:0;z-index:900;height:40px;box-sizing:border-box;display:flex;align-items:center;gap:6px;padding:0 10px;background:#050d26;border-top:1px solid #d9b765;font-size:.82rem;overflow-x:auto;overflow-y:hidden;white-space:nowrap;scrollbar-width:none}'+
  '#ppc-pro-bar::-webkit-scrollbar{display:none}'+
  '#ppc-pro-bar .pb-l{color:#050d26;background:#d9b765;font-weight:800;border-radius:4px;padding:2px 7px;flex:0 0 auto}'+
  '#ppc-pro-bar .pb-a{color:#f5ecd6;text-decoration:none;padding:4px 8px;border-radius:4px;flex:0 0 auto}'+
  '#ppc-pro-bar .pb-a:hover,#ppc-pro-bar .pb-a:focus-visible{color:#f0d58c;background:rgba(217,183,101,.12)}'+
  '#ppc-pro-bar .pb-a.is-here{color:#f0d58c;font-weight:700}'+
  'html.ppc-pro body{padding-bottom:40px}'+
  '@media(min-width:1024px){#ppc-pro-bar{justify-content:center}}'+
  /* home page = full-screen fixed intro: the banner sits above it and the intro starts below the banner */
  'body.intro-home #ppc-pro-banner{z-index:6}'+
  'html.ppc-pro body.intro-home .intro{top:var(--pp-ban,132px)!important;bottom:0!important;height:auto!important}'+
  '@media(max-width:700px){#ppc-pro-banner{padding:10px 0 12px}#ppc-pro-banner .pp-p{font-size:.84rem;padding:0 12px;margin-bottom:8px}#ppc-pro-banner .pp-t{flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;padding:0 12px 4px;scrollbar-width:none}#ppc-pro-banner .pp-t::-webkit-scrollbar{display:none}#ppc-pro-banner .pp-a{flex:0 0 auto}}'+
  '@media print{#ppc-pro-bar,#ppc-pro-banner{display:none!important}html.ppc-pro body{padding-bottom:0}}';
  (d.head||h).appendChild(s);
}
function banner(){
  var home=d.body&&d.body.classList.contains('intro-home');
  var el=d.getElementById('ppc-pro-banner');
  if(!home){if(el)el.remove();return;}
  if(!el){el=d.createElement('section');el.id='ppc-pro-banner';d.body.insertBefore(el,d.body.firstChild);}
  el.className='';el.removeAttribute('aria-busy');el.setAttribute('aria-labelledby','ppc-pro-h');
  el.innerHTML='<p class="pp-h" id="ppc-pro-h">'+esc(T.ban)+'</p><p class="pp-p">'+esc(T.banP)+'</p><nav class="pp-t" aria-label="'+esc(T.ban)+'">'+links('pp-a')+'</nav>';
  var fit=function(){try{h.style.setProperty('--pp-ban',el.offsetHeight+'px');}catch(e){}};fit();window.addEventListener('resize',fit);
}
function bar(){
  var el=d.getElementById('ppc-pro-bar');
  if(!el){el=d.createElement('nav');el.id='ppc-pro-bar';d.body.appendChild(el);}
  el.className='';el.removeAttribute('aria-busy');el.setAttribute('aria-label',T.nav);
  el.innerHTML='<span class="pb-l">'+esc(T.bar)+'</span>'+links('pb-a');
}
/* Amazon: hide links, their product card when it holds nothing else, and the « Amazon Associate » disclosures */
var AMZ='a[href*="amazon.com"],a[href*="amazon.co."],a[href*="amzn.to"],a[href*="amazon.ca"],a[href*="amazon.de"],a[href*="amazon.fr"],a[href*="amazon.es"],a[href*="amazon.it"]';
function sweep(root){
  root=root||d;
  [].forEach.call(root.querySelectorAll(AMZ),function(a){
    var c=a.closest('article,li,.card,[class*="prod"],[class*="product"]');
    if(c&&!c.closest('#ppc-pro-bar,#ppc-pro-banner,header,nav')){
      var others=[].filter.call(c.querySelectorAll('a[href]'),function(x){return !x.matches(AMZ);});
      if(!others.length)c.setAttribute('data-pro-hide','');
    }
    a.setAttribute('data-pro-hide','');
  });
  [].forEach.call(root.querySelectorAll('p,.disc,.small,small'),function(p){
    if(p.hasAttribute('data-pro-hide')||p.children.length>3)return;
    var t=p.textContent||'';if(t.length<420&&/Amazon/.test(t)&&/(Associate|Partenaire|Partner|Afiliad|Affiliat|アソシエイト|Associat|qualifying|qualifiz|idonei|réunissant|calificad)/i.test(t))p.setAttribute('data-pro-hide','');
  });
}
var tm=0;
function watch(){
  if(!window.MutationObserver)return;
  new MutationObserver(function(){clearTimeout(tm);tm=setTimeout(function(){sweep(d);},120);}).observe(d.body,{childList:true,subtree:true});
}
function start(){
  try{css();banner();bar();sweep(d);watch();}catch(e){}
  h.classList.remove('ppc-pro-wait');
}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start);else start();
})();
