/* ppc-gumroad-click (2026-12-12): restores GA4 gumroad_click, lost on /pro/ since the 3/12 PCC 2.0 rework
   (pro-cta.js no longer loaded, file deleted 5/12). Covers every Gumroad product link (Enterprise on /pro/,
   Trip Passes on /trip-passes/, /planner/, /passport/, country guides). Delegated capture listener, so links
   rewritten by pcc-pro.js after load are covered too. ?ga_debug=1 adds debug_mode for GA4 DebugView. */
(function(){
  var DBG=/[?&]ga_debug=1\b/.test(location.search);
  function lang(){return (document.documentElement.getAttribute('lang')||'en').slice(0,2).toLowerCase()||'en';}
  function on(ev){
    var a=ev.target&&ev.target.closest?ev.target.closest('a[href*="gumroad.com/l/"]'):null;
    if(!a||(ev.type==='auxclick'&&ev.button!==1))return;
    var u=a.href||'', m=u.match(/gumroad\.com\/l\/([^?#]+)/), slug=m?m[1]:'';
    var tier=a.getAttribute('data-tier')||(/^petdesk-/.test(slug)?'enterprise':(/trip-pass/.test(slug)?'trip_pass':'other'));
    var bill=a.getAttribute('data-billing')||(/[?&]yearly=true/.test(u)?'yearly':(/petdesk-/.test(slug)?'monthly':'one_time'));
    var pos=a.getAttribute('data-cta')||(a.classList.contains('tp-cover')?'cover':a.closest('.ppc-ticket__stub')?'stub':a.closest('.pe-hero')?'hero':'plan');
    var p={tier:String(tier),billing:String(bill),lang:String(lang()),cta_position:String(pos),link_url:u,transport_type:'beacon'};
    if(DBG)p.debug_mode=true;
    var granted=false; try{ granted=localStorage.getItem('ppc-cookie-consent')==='granted'; }catch(e){}
    /* Consent Mode v2 (2026-12-14): GA4 loads on every page; send gumroad_click unless the visitor explicitly declined.
       Outside the EU/EEA + GB + CH analytics_storage is granted by default; where it is denied, Consent Mode handles the event without cookies. */
    var declined=false; try{ declined=localStorage.getItem('ppc-cookie-consent')==='denied'; }catch(e){}
    try{ if(!declined && typeof window.gtag==='function') window.gtag('event','gumroad_click',p); window.__ppcLastGumroad=p; }catch(e){}
    /* Meta Pixel: Gumroad checkout start (independent of GA4). */
    try{ if(granted && typeof window.fbq==='function') window.fbq('track','InitiateCheckout'); }catch(e){}
  }
  document.addEventListener('click',on,true);
  document.addEventListener('auxclick',on,true);
})();
