/* PR #58 (ask-jowu3k): terminal / chip selection for the LHR & DXB blueprint maps (restored from legacy *-pcc20-js, frame drawing removed). */
/* ---- LHR blueprint map interactions ---- */
(function(){
  var NS='http://www.w3.org/2000/svg';
  if(!document.querySelector('svg.lhr-bp')) return; /* LHR page only */
  function shape(w,h,i,c,nty,nh,nd){
    var x0=i,y0=i,x1=w-i,y1=h-i,cc=Math.max(2,c);
    return 'M'+(x0+cc)+' '+y0+' L'+(x1-cc)+' '+y0+' L'+x1+' '+(y0+cc)+
      ' L'+x1+' '+(nty-nh)+' L'+(x1-nd)+' '+nty+' L'+x1+' '+(nty+nh)+
      ' L'+x1+' '+(y1-cc)+' L'+(x1-cc)+' '+y1+' L'+(x0+cc)+' '+y1+' L'+x0+' '+(y1-cc)+
      ' L'+x0+' '+(nty+nh)+' L'+(x0+nd)+' '+nty+' L'+x0+' '+(nty-nh)+
      ' L'+x0+' '+(y0+cc)+' Z';
  }
  function draw(p){ return; /* PCC 2.0: decorative panel frames not used */ if (false) {
    var s=p.querySelector(':scope > svg.lhr-frame');
    if(!s){s=document.createElementNS(NS,'svg');s.setAttribute('class','lhr-frame');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');p.insertBefore(s,p.firstChild);}
    var w=p.offsetWidth,h=p.offsetHeight; if(!w||!h) return;
    var cs=getComputedStyle(p);
    var c=parseFloat(cs.getPropertyValue('--c'))||22, ny=parseFloat(cs.getPropertyValue('--ny'))||40, nty=parseFloat(cs.getPropertyValue('--nty'))||100, nh=parseFloat(cs.getPropertyValue('--nh'))||13, nd=parseFloat(cs.getPropertyValue('--nd'))||15;
    var small=w<600; var ow=small?3:4, gw=small?2.2:3;
    var o1=ow/2+1, gap=small?4:5; var o2=o1+ow/2+gap+gw/2;
    s.setAttribute('viewBox','0 0 '+w+' '+h);
    var mk=function(cls,d){var e=document.createElementNS(NS,'path');e.setAttribute('class',cls);e.setAttribute('d',d);return e;};
    while(s.firstChild) s.removeChild(s.firstChild);
    s.appendChild(mk('fo',shape(w,h,o1,c,nty,nh,nd)));
    s.appendChild(mk('fi',shape(w,h,o2,c,nty,nh,nd)));
    var dl=document.createElementNS(NS,'line');dl.setAttribute('class','fd');
    dl.setAttribute('x1',o2+nd+6);dl.setAttribute('x2',w-o2-nd-6);dl.setAttribute('y1',ny);dl.setAttribute('y2',ny);
    s.appendChild(dl);
  }
  } function all(){document.querySelectorAll('main#main .airport-panel').forEach(draw);}
  function init(){
    all();
    if(window.ResizeObserver){var ro=new ResizeObserver(function(es){es.forEach(function(e){draw(e.target);});});document.querySelectorAll('main#main .airport-panel').forEach(function(p){ro.observe(p);});}
    else window.addEventListener('resize',all);
    if(document.fonts&&document.fonts.ready) document.fonts.ready.then(all);
    var info=document.getElementById('lhr-info');
    var chips=Array.prototype.slice.call(document.querySelectorAll('main#main [data-term]')).filter(function(e){return e.tagName!=='path'&&e.tagName!=='g';});
    function select(k){
      chips.forEach(function(b){b.setAttribute('aria-pressed', b.getAttribute('data-term')===k ? 'true':'false');});
      document.querySelectorAll('main#main .bp-term').forEach(function(pth){
        var t=pth.getAttribute('data-term');
        pth.classList.toggle('is-active', !!k && t===k);
      });
      var sky=document.querySelector('main#main .bp-sky');
      if(sky) sky.classList.toggle('is-active', k==='cargo');
      var harc=document.querySelector('main#main .bp-harc');
      if(harc) harc.classList.toggle('is-active', k==='harc');
      if(!info) return;
      var src=document.getElementById('lhr-info-'+k);
      info.innerHTML = src ? src.innerHTML : info.getAttribute('data-default');
    }
    document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest?ev.target.closest('main#main button[data-term]'):null;if(!b)return;{var k=b.getAttribute('data-term');select(b.getAttribute('aria-pressed')==='true'?null:k);}});
    document.querySelectorAll('main#main svg.lhr-bp .bp-term').forEach(function(pth){pth.addEventListener('click',function(){select(pth.getAttribute('data-term'));});});
    var sky=document.querySelector('main#main svg.lhr-bp .bp-sky');
    if(sky) sky.addEventListener('click',function(){select('cargo');});
    var harc=document.querySelector('main#main svg.lhr-bp .bp-harc');
    if(harc) harc.addEventListener('click',function(){select('harc');});
    document.querySelectorAll('main#main .lhr-pin-relief').forEach(function(b){b.addEventListener('click',function(){select('relief');});});
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
/* ---- DXB blueprint map interactions ---- */

(function(){
  var NS='http://www.w3.org/2000/svg';
  if(!document.querySelector('svg.dxb-bp')) return; /* DXB page only */
  function shape(w,h,i,c,nty,nh,nd){
    var x0=i,y0=i,x1=w-i,y1=h-i,cc=Math.max(2,c-i*0.0);
    // chamfer length shrinks with inset so the 45-degree cut stays parallel
    var k=cc-i;
    return 'M'+(x0+cc)+' '+y0+' L'+(x1-cc)+' '+y0+' L'+x1+' '+(y0+cc)+
      ' L'+x1+' '+(nty-nh)+' L'+(x1-nd)+' '+nty+' L'+x1+' '+(nty+nh)+
      ' L'+x1+' '+(y1-cc)+' L'+(x1-cc)+' '+y1+' L'+(x0+cc)+' '+y1+' L'+x0+' '+(y1-cc)+
      ' L'+x0+' '+(nty+nh)+' L'+(x0+nd)+' '+nty+' L'+x0+' '+(nty-nh)+
      ' L'+x0+' '+(y0+cc)+' Z';
  }
  function draw(p){ return; /* PCC 2.0: decorative panel frames not used */ if (false) {
    var s=p.querySelector(':scope > svg.dxb-frame');
    if(!s){s=document.createElementNS(NS,'svg');s.setAttribute('class','dxb-frame');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');p.insertBefore(s,p.firstChild);}
    var w=p.offsetWidth,h=p.offsetHeight; if(!w||!h) return;
    var cs=getComputedStyle(p);
    var c=parseFloat(cs.getPropertyValue('--c'))||22, ny=parseFloat(cs.getPropertyValue('--ny'))||40, nty=parseFloat(cs.getPropertyValue('--nty'))||100, nh=parseFloat(cs.getPropertyValue('--nh'))||13, nd=parseFloat(cs.getPropertyValue('--nd'))||15;
    var small=w<600; var ow=small?3:4, gw=small?2.2:3;
    var o1=ow/2+1, gap=small?4:5; var o2=o1+ow/2+gap+gw/2;
    s.setAttribute('viewBox','0 0 '+w+' '+h);
    var mk=function(cls,d){var e=document.createElementNS(NS,'path');e.setAttribute('class',cls);e.setAttribute('d',d);return e;};
    while(s.firstChild) s.removeChild(s.firstChild);
    s.appendChild(mk('fo',shape(w,h,o1,c,nty,nh,nd)));
    s.appendChild(mk('fi',shape(w,h,o2,c,nty,nh,nd)));
    var dl=document.createElementNS(NS,'line');dl.setAttribute('class','fd');
    dl.setAttribute('x1',o2+nd+6);dl.setAttribute('x2',w-o2-nd-6);dl.setAttribute('y1',ny);dl.setAttribute('y2',ny);
    s.appendChild(dl);
  }
  } function all(){document.querySelectorAll('main#main .airport-panel').forEach(draw);}
  function init(){
    all();
    if(window.ResizeObserver){var ro=new ResizeObserver(function(es){es.forEach(function(e){draw(e.target);});});document.querySelectorAll('main#main .airport-panel').forEach(function(p){ro.observe(p);});}
    else window.addEventListener('resize',all);
    if(document.fonts&&document.fonts.ready) document.fonts.ready.then(all);
    // terminal selection
    var info=document.getElementById('dxb-info');
    var chips=Array.prototype.slice.call(document.querySelectorAll('main#main [data-term]')).filter(function(e){return e.tagName!=='path';});
    function select(k){
      chips.forEach(function(b){b.setAttribute('aria-pressed', b.getAttribute('data-term')===k ? 'true':'false');});
      document.querySelectorAll('main#main .bp-term, main#main .bp-sky').forEach(function(pth){
        var t=pth.getAttribute('data-term')||'sky';
        var on = k && (t===k || (k==='t1'&&t==='d') || (k==='d'&&t==='t1') || (k==='t3'&&(t==='a'||t==='b'||t==='c')) || ((k==='a'||k==='b'||k==='c')&&t==='t3'));
        pth.classList.toggle('is-active', !!on && !(k==='sky' && t!=='sky'));
        if(k==='sky'){ if(pth.closest('.bp-sky')) pth.classList.add('is-active'); }
      });
      if(!info) return;
      var src=document.getElementById('dxb-info-'+k);
      info.innerHTML = src ? src.innerHTML : info.getAttribute('data-default');
    }
    document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest?ev.target.closest('main#main button[data-term]'):null;if(!b)return;{var k=b.getAttribute('data-term');select(b.getAttribute('aria-pressed')==='true'?null:k);}});
    document.querySelectorAll('main#main svg.dxb-bp .bp-term').forEach(function(pth){pth.style.cursor='pointer';pth.addEventListener('click',function(){select(pth.getAttribute('data-term'));});});
    document.querySelectorAll('main#main .dxb-pin-relief').forEach(function(b){b.addEventListener('click',function(){select('relief');});});
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
