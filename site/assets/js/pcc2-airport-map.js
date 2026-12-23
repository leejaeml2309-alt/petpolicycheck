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

/* ==== 23/12/2026 (Marc via Manager, ask-ryoma3): global interactive zoom on every airport SVG map ====
   + / − / reset (1× → 3.5×, step 0.5×), drag/pan when zoomed (clamped), 2-finger pinch on touch.
   Never intercepts the mouse wheel (page scroll keeps working). 6 px threshold so hotspots stay clickable. */
(function () {
  'use strict';
  var MIN = 1, MAX = 3.5, STEP = 0.5, THRESH = 6;
  var L = {
    en: { g: 'Map zoom', i: 'Zoom in', o: 'Zoom out', r: 'Reset zoom' },
    fr: { g: 'Zoom du plan', i: 'Zoom avant', o: 'Zoom arrière', r: 'Réinitialiser le zoom' },
    es: { g: 'Zoom del plano', i: 'Acercar', o: 'Alejar', r: 'Restablecer el zoom' },
    de: { g: 'Kartenzoom', i: 'Vergrößern', o: 'Verkleinern', r: 'Zoom zurücksetzen' },
    it: { g: 'Zoom della mappa', i: 'Ingrandisci', o: 'Riduci', r: 'Ripristina lo zoom' },
    ja: { g: '地図のズーム', i: '拡大', o: '縮小', r: 'ズームをリセット' },
    ko: { g: '지도 확대/축소', i: '확대', o: '축소', r: '확대/축소 초기화' }
  };
  function lang() { var l = (document.documentElement.getAttribute('lang') || 'en').slice(0, 2).toLowerCase(); return L[l] ? l : 'en'; }
  function clamp(n, a, b) { return n < a ? a : n > b ? b : n; }
  function reduceMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function controlsHtml(t) {
    return '<button type="button" class="pcc2-az-btn" data-pcc2-zoom="in" aria-label="' + t.i + '" title="' + t.i + '"><span aria-hidden="true">+</span></button>' +
      '<button type="button" class="pcc2-az-btn" data-pcc2-zoom="out" aria-label="' + t.o + '" title="' + t.o + '"><span aria-hidden="true">\u2212</span></button>' +
      '<button type="button" class="pcc2-az-btn pcc2-az-reset" data-pcc2-zoom="reset" aria-label="' + t.r + '" title="' + t.r + '"><span aria-hidden="true">\u21ba</span></button>';
  }

  /* Generic engine: vp = clipping viewport, layer = element that receives the transform */
  function engine(vp, layer, host, ctrl) {
    var st = { s: 1, x: 0, y: 0 };
    var bIn = ctrl.querySelector('[data-pcc2-zoom="in"]'), bOut = ctrl.querySelector('[data-pcc2-zoom="out"]'), bRst = ctrl.querySelector('[data-pcc2-zoom="reset"]');
    function clampPan() {
      var w = vp.clientWidth, h = vp.clientHeight;
      st.x = clamp(st.x, Math.min(0, w - w * st.s), 0);
      st.y = clamp(st.y, Math.min(0, h - h * st.s), 0);
    }
    function apply(anim) {
      clampPan();
      layer.classList.toggle('pcc2-az-anim', !!anim && !reduceMotion());
      layer.style.transform = 'translate(' + st.x.toFixed(2) + 'px,' + st.y.toFixed(2) + 'px) scale(' + st.s.toFixed(4) + ')';
      var zoomed = st.s > 1.001;
      vp.classList.toggle('pcc2-az-zoomed', zoomed);
      host.classList.toggle('pcc2-az-zoomed', zoomed);
      vp.setAttribute('data-pcc2-scale', st.s.toFixed(2));
      vp.style.touchAction = zoomed ? 'none' : 'pan-y';
      bIn.disabled = st.s >= MAX - 0.001;
      bOut.disabled = st.s <= MIN + 0.001;
      bRst.disabled = !zoomed && Math.abs(st.x) < 0.5 && Math.abs(st.y) < 0.5;
    }
    function zoomTo(s2, cx, cy, anim) {
      s2 = clamp(s2, MIN, MAX);
      if (s2 <= MIN + 0.0001) { st.s = 1; st.x = 0; st.y = 0; }
      else {
        st.x = cx - (cx - st.x) * (s2 / st.s);
        st.y = cy - (cy - st.y) * (s2 / st.s);
        st.s = s2;
      }
      apply(anim);
    }
    function center() { return [vp.clientWidth / 2, vp.clientHeight / 2]; }
    function stepTo(dir) {
      var c = center(), k = st.s / STEP, n;
      n = dir > 0 ? (Math.floor(k + 0.001) + 1) * STEP : (Math.ceil(k - 0.001) - 1) * STEP;
      zoomTo(n, c[0], c[1], true);
    }
    ctrl.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-pcc2-zoom]');
      if (!b || b.disabled) return;
      e.preventDefault(); e.stopPropagation();
      var a = b.getAttribute('data-pcc2-zoom');
      if (a === 'in') stepTo(1); else if (a === 'out') stepTo(-1);
      else { st.s = 1; st.x = 0; st.y = 0; apply(true); }
    });
    ctrl.addEventListener('pointerdown', function (e) { e.stopPropagation(); });

    /* pointer drag / pinch */
    var pts = {}, drag = null, pinch = null, suppressClick = false;
    function list() { return Object.keys(pts).map(function (k) { return pts[k]; }); }
    vp.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target.closest && e.target.closest('.pcc2-az-ctrl')) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var l = list();
      if (l.length === 1) suppressClick = false;
      if (l.length >= 2) {
        drag = null;
        var a = l[0], b = l[1];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: st.s };
        suppressClick = true;
        l.forEach(function () {});
        try { vp.setPointerCapture(e.pointerId); } catch (err) {}
        return;
      }
      if (st.s > 1.001) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: st.x, oy: st.y, moved: false, type: e.pointerType };
    });
    vp.addEventListener('pointermove', function (e) {
      if (!(e.pointerId in pts)) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (pinch) {
        var l = list(); if (l.length < 2) return;
        var a = l[0], b = l[1], d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        var r = vp.getBoundingClientRect();
        zoomTo(pinch.s * d / pinch.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, false);
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (drag && drag.id === e.pointerId && st.s > 1.001) {
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved) {
          if (Math.hypot(dx, dy) < THRESH) return;
          drag.moved = true; suppressClick = true;
          vp.classList.add('pcc2-az-panning');
          try { vp.setPointerCapture(e.pointerId); } catch (err) {}
        }
        st.x = drag.ox + dx; st.y = drag.oy + dy;
        apply(false);
        if (e.cancelable) e.preventDefault();
      }
    });
    function end(e) {
      delete pts[e.pointerId];
      if (list().length < 2) pinch = null;
      if (drag && drag.id === e.pointerId) { drag = null; vp.classList.remove('pcc2-az-panning'); }
    }
    vp.addEventListener('pointerup', end);
    vp.addEventListener('pointercancel', end);
    vp.addEventListener('lostpointercapture', function (e) { if (drag && drag.id === e.pointerId && !drag.moved) return; });
    /* a drag must not trigger hotspot / full-screen clicks */
    vp.addEventListener('click', function (e) {
      if (suppressClick) { suppressClick = false; e.preventDefault(); e.stopPropagation(); }
    }, true);
    vp.addEventListener('dragstart', function (e) { if (st.s > 1.001) e.preventDefault(); });
    window.addEventListener('resize', function () { apply(false); });
    apply(false);
    host.setAttribute('data-pcc2-zoom-ready', '1');
  }

  function makeCtrl(host, t, cls) {
    var c = document.createElement('div');
    c.className = 'pcc2-az-ctrl' + (cls ? ' ' + cls : '');
    c.setAttribute('role', 'group');
    c.setAttribute('aria-label', t.g);
    c.innerHTML = controlsHtml(t);
    return c;
  }

  function wrapChildren(container, skip) {
    var layer = document.createElement('div');
    layer.className = 'pcc2-az-layer';
    var kids = Array.prototype.slice.call(container.childNodes);
    kids.forEach(function (n) { if (skip && n.nodeType === 1 && n.matches(skip)) return; layer.appendChild(n); });
    container.appendChild(layer);
    return layer;
  }

  function setupContained(container, t) {
    if (container.getAttribute('data-pcc2-zoom-ready')) return;
    container.classList.add('pcc2-az-vp');
    var layer = wrapChildren(container, '.pcc2-az-ctrl');
    var ctrl = makeCtrl(container, t);
    container.appendChild(ctrl);
    engine(container, layer, container, ctrl);
  }

  function setupLegacy(frame, t) {
    if (frame.getAttribute('data-pcc2-zoom-ready')) return;
    var btn = frame.querySelector(':scope > button.pm-open');
    if (!btn) return;
    frame.classList.add('pcc2-az-host');
    btn.classList.add('pcc2-az-vp');
    var layer = wrapChildren(btn, null);
    var ctrl = makeCtrl(frame, t);
    frame.appendChild(ctrl);
    engine(btn, layer, frame, ctrl);
  }

  /* JFK keeps its own CAD zoom engine (terminal tabs zoom to the terminal): align it with the shared PCC 2.0 controls */
  function setupJfk(t) {
    var sheet = document.querySelector('#jfk-blueprint .jfk-bp-sheet');
    var old = sheet && sheet.querySelector('.jfk-bp-zoom');
    var vp = sheet && sheet.querySelector('.jfk-bp-viewport');
    if (!sheet || !old || !vp || sheet.getAttribute('data-pcc2-zoom-ready')) return;
    old.classList.add('pcc2-az-ctrl', 'pcc2-az-jfk');
    old.setAttribute('aria-label', t.g);
    var order = ['in', 'out', 'reset'];
    order.forEach(function (a) {
      var b = old.querySelector('[data-zoom="' + a + '"]');
      if (!b) return;
      b.classList.add('pcc2-az-btn');
      var lab = a === 'in' ? t.i : a === 'out' ? t.o : t.r;
      b.setAttribute('aria-label', lab); b.setAttribute('title', lab);
      b.innerHTML = '<span aria-hidden="true">' + (a === 'in' ? '+' : a === 'out' ? '\u2212' : '\u21ba') + '</span>';
      if (a === 'reset') b.classList.add('pcc2-az-reset');
      old.appendChild(b);
    });
    sheet.classList.add('pcc2-az-host');
    sheet.appendChild(old);
    sheet.setAttribute('data-pcc2-zoom-ready', '1');
  }

  function init() {
    if (!/\/airport\/[A-Za-z]{3}\//.test(location.pathname)) return;
    var t = L[lang()];
    document.querySelectorAll('main .bp-stage, main .lhr-mapwrap, main .dxb-mapwrap').forEach(function (c) {
      if (c.querySelector('svg')) setupContained(c, t);
    });
    document.querySelectorAll('main .pm-frame').forEach(function (f) { setupLegacy(f, t); });
    if (document.getElementById('jfk-blueprint')) setupJfk(t);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
