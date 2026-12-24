/* PCC 2.0 /trip-passes/ regional carousels (24 Dec 2026): arrows active only when a row overflows. All cards are static HTML (SEO). */
(function(){
  function init(c){
    var t=c.querySelector('.tp-carousel-track');
    var prev=c.querySelector('.tp-carousel-btn--prev');
    var next=c.querySelector('.tp-carousel-btn--next');
    if(!t||!prev||!next) return;
    c.classList.remove('no-js');
    function max(){return t.scrollWidth-t.clientWidth;}
    function update(){
      var over=t.scrollWidth>t.clientWidth+2;
      c.classList.toggle('is-fit',!over);
      c.classList.toggle('is-overflow',over);
      prev.disabled=!over||t.scrollLeft<=2;
      next.disabled=!over||t.scrollLeft>=max()-2;
      if(over){t.setAttribute('tabindex','0');}else{t.removeAttribute('tabindex');}
    }
    function step(dir){
      var card=t.querySelector('.tp-card');
      var gap=parseFloat(getComputedStyle(t).columnGap||getComputedStyle(t).gap)||0;
      var w=card?card.getBoundingClientRect().width+gap:t.clientWidth*0.8;
      var n=Math.max(1,Math.floor((t.clientWidth+gap)/w));
      var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      t.scrollBy({left:dir*n*w,behavior:reduce?'auto':'smooth'});
    }
    prev.addEventListener('click',function(){step(-1);});
    next.addEventListener('click',function(){step(1);});
    var raf=0;
    t.addEventListener('scroll',function(){if(raf)return;raf=requestAnimationFrame(function(){raf=0;update();});},{passive:true});
    window.addEventListener('resize',update);
    if(window.ResizeObserver){new ResizeObserver(update).observe(t);}
    if(document.fonts&&document.fonts.ready){document.fonts.ready.then(update);}
    window.addEventListener('load',update);
    update();
  }
  function boot(){Array.prototype.forEach.call(document.querySelectorAll('[data-tp-carousel]'),init);}
  if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',boot);}else{boot();}
})();
