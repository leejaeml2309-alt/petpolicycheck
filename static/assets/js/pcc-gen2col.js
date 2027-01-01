/* Planner + Pet Desk generator: result next to the generator (16/12/2026, Marc: « le résultat validé doit apparaître directement
   à côté du générateur, c'est ce qui importe au client »).
   PC (>= 1024 px): two columns, form + « Calculer mon plan » on the left (sticky), result panel on the right (own scroll).
   Mobile: one column, form then button; after validation the page scrolls to the summary, « Modifier mes choix » goes back up.
   The result only changes when the user validates; a changed choice shows « Résultat à mettre à jour ».
   Presentation only: no data, amount or rule is computed here. */
(function (w, d) {
  'use strict';
  var TX = {
    calc: { en: 'Calculate my plan', fr: 'Calculer mon plan', de: 'Meinen Plan berechnen', es: 'Calcular mi plan', it: 'Calcola il mio piano', ja: 'プランを計算' },
    stale: { en: 'Result needs updating', fr: 'Résultat à mettre à jour', de: 'Ergebnis muss aktualisiert werden', es: 'Resultado por actualizar', it: 'Risultato da aggiornare', ja: '結果の更新が必要です' },
    edit: { en: 'Edit my choices', fr: 'Modifier mes choix', de: 'Meine Auswahl ändern', es: 'Modificar mis opciones', it: 'Modifica le mie scelte', ja: '選択を変更' },
    emptyH: { en: 'Your plan will appear here', fr: 'Votre plan s’affichera ici', de: 'Ihr Plan erscheint hier', es: 'Su plan aparecerá aquí', it: 'Il suo piano apparirà qui', ja: 'ここにプランが表示されます' },
    emptyP: { en: 'Choose the departure, destination and pet, then click “Calculate my plan”.', fr: 'Choisissez le départ, la destination et l’animal, puis cliquez sur « Calculer mon plan ».', de: 'Wählen Sie Abflugort, Ziel und Tier und klicken Sie dann auf „Meinen Plan berechnen“.', es: 'Elija la salida, el destino y el animal y luego haga clic en «Calcular mi plan».', it: 'Scelga partenza, destinazione e animale, poi clicchi su «Calcola il mio piano».', ja: '出発地・目的地・ペットを選び、「プランを計算」をクリックしてください。' },
    /* 16/12/2026 (point H): a recalculation updates the open client file; a new file only on the first calculation, after « New client file », or with « Save as new client file » */
    deskNote: { en: 'The first calculation creates the client file (reference and QR code); recalculating updates this file.', fr: 'Le premier calcul crée le dossier client (référence et QR code) ; un nouveau calcul met ce dossier à jour.', de: 'Die erste Berechnung erstellt die Kundenakte (Referenz und QR-Code); eine neue Berechnung aktualisiert diese Akte.', es: 'El primer cálculo crea el expediente del cliente (referencia y código QR); un nuevo cálculo actualiza este expediente.', it: 'Il primo calcolo crea il fascicolo cliente (riferimento e codice QR); un nuovo calcolo aggiorna questo fascicolo.', ja: '最初の計算でお客様ファイル（参照番号とQRコード）が作成され、再計算するとこのファイルが更新されます。' },
    saveNew: { en: 'Save as new client file', fr: 'Enregistrer comme nouveau dossier', de: 'Als neue Kundenakte speichern', es: 'Guardar como nuevo expediente', it: 'Salva come nuovo fascicolo', ja: '新しいファイルとして保存' }
  };
  function lang() {
    var h = d.documentElement, l = (h.getAttribute('data-desk-lang') || h.getAttribute('data-lang') || h.lang || 'en').slice(0, 2);
    var app = d.getElementById('pl2-app'); if (app && app.getAttribute('data-lang')) l = app.getAttribute('data-lang').slice(0, 2);
    return TX.calc[l] ? l : 'en';
  }
  var LG = 'en';
  function tx(k) { return TX[k][LG] || TX[k].en; }
  function el(tag, cls, text) { var e = d.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function wide() { return w.matchMedia('(min-width: 1024px)').matches; }
  /* sticky offset under the site header / metro bar */
  function stickyTop() {
    var top = 12, xs = [10, Math.round(w.innerWidth / 2), w.innerWidth - 10];
    xs.forEach(function (x) {
      var e = d.elementFromPoint(x, 3);
      while (e && e !== d.body && e !== d.documentElement) {
        var cs = getComputedStyle(e);
        if (cs.position === 'fixed' || cs.position === 'sticky') {
          var b = e.getBoundingClientRect();
          if (b.top <= 4 && b.bottom > 0 && b.bottom < 200 && b.width > w.innerWidth / 2) top = Math.max(top, Math.round(b.bottom) + 12);
          break;
        }
        e = e.parentElement;
      }
    });
    d.documentElement.style.setProperty('--pcc2-top', top + 'px');
  }
  /* 16/12/2026 (point 6): PC columns never extend below the visible screen (or the Pro bar), so the sticky button stays visible */
  /* p14 (Marc, 19/12/2026): Pet Desk Pro only - the left form panel keeps ONE fixed height on PC.
     Before: max-height = 100vh - form top in the viewport (- Pro bar), recomputed on every scroll, so the panel grew while scrolling.
     Now: max-height = 100vh - form top at scrollY 0 - Pro bar, measured once per layout (load, resize, width change); never recomputed on scroll. */
  var deskFix = { key: '', h: 0 };
  function deskFixedHeight(f, bot) {
    var key = w.innerWidth + 'x' + w.innerHeight;
    if (deskFix.key !== key || !deskFix.h || w.pageYOffset <= 0) {
      var absTop = Math.max(0, Math.round(f.getBoundingClientRect().top + w.pageYOffset));
      deskFix.key = key; deskFix.h = Math.max(240, w.innerHeight - absTop - 12 - bot);
    }
    d.documentElement.style.setProperty('--pcc2-desk-h', deskFix.h + 'px');
  }
  function fitCols() {
    if (w.innerWidth < 1024) { d.documentElement.style.removeProperty('--pcc2-vis'); d.documentElement.style.removeProperty('--pcc2-bot'); d.documentElement.style.removeProperty('--pcc2-desk-h'); deskFix.key = ''; return; }
    var f = d.querySelector('.pcc2-form'); if (!f) return;
    var vis = Math.max(0, Math.round(f.getBoundingClientRect().top));
    var bot = 0, bar = d.getElementById('ppc-pro-bar');
    if (bar) { var br = bar.getBoundingClientRect(); if (br.height > 0 && br.top < w.innerHeight) bot = Math.round(w.innerHeight - br.top); }
    d.documentElement.style.setProperty('--pcc2-vis', vis + 'px');
    d.documentElement.style.setProperty('--pcc2-bot', bot + 'px');
    if (d.documentElement.classList.contains('pcc2-desk-on')) deskFixedHeight(f, bot);
  }
  var fitQ = 0;
  function fitSoon() { if (!fitQ) fitQ = w.requestAnimationFrame(function () { fitQ = 0; fitCols(); }); }
  function scrollToEl(t) {
    if (!t) return;
    /* 16/12/2026 (Manager check D/E): offset = real height of the sticky/fixed header at the top of the screen */
    var off = parseInt(getComputedStyle(d.documentElement).getPropertyValue('--pcc2-top'), 10) || 12;
    var hb = 0; [].forEach.call(d.body.querySelectorAll('*'), function (n) {
      var cs = getComputedStyle(n); if (cs.position !== 'fixed' && cs.position !== 'sticky') return;
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      var q = n.getBoundingClientRect(); if (q.top <= 1 && q.bottom > hb && q.bottom < 300 && q.width > w.innerWidth / 2) hb = q.bottom;
    });
    off = Math.max(off, Math.round(hb) + 12);
    var y = t.getBoundingClientRect().top + w.pageYOffset - off;
    w.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }
  function calcBox(isDesk) {
    var box = el('div', 'pcc2-calc');
    var b = el('button', 'pcc2-calc-btn', tx('calc')); b.type = 'button'; b.id = 'pcc2-calc';
    var st = el('p', 'pcc2-stale', tx('stale')); st.id = 'pcc2-stale-f'; st.hidden = true; st.setAttribute('role', 'status');
    box.appendChild(b);
    if (isDesk) {
      var sn = el('button', 'pcc2-savenew', tx('saveNew')); sn.type = 'button'; sn.id = 'pcc2-save-new'; sn.hidden = true;
      box.appendChild(sn);
      box.appendChild(el('p', 'pcc2-note', tx('deskNote')));
    }
    box.appendChild(st);
    return box;
  }
  function resTop(formCol) {
    var bar = el('div', 'pcc2-restop');
    var edit = el('a', 'pcc2-edit', tx('edit')); edit.href = '#pcc2-form';
    edit.addEventListener('click', function (e) { e.preventDefault(); scrollToEl(formCol); var f = formCol.querySelector('select, input, button'); if (f) try { f.focus({ preventScroll: true }); } catch (x) {} });
    var st = el('p', 'pcc2-stale pcc2-stale-r', tx('stale')); st.hidden = true; st.setAttribute('role', 'status');
    var again = el('button', 'pcc2-again', tx('calc')); again.type = 'button';
    st.appendChild(d.createTextNode(' ')); st.appendChild(again);
    bar.appendChild(edit); bar.appendChild(st);
    return { bar: bar, again: again };
  }
  function empty() {
    var e = el('div', 'pcc2-empty'); e.id = 'pcc2-empty';
    e.appendChild(el('p', 'pcc2-empty-h', tx('emptyH')));
    e.appendChild(el('p', 'pcc2-empty-p', tx('emptyP')));
    return e;
  }
  function setStale(on) {
    d.querySelectorAll('.pcc2-stale').forEach(function (s) { s.hidden = !on; });
    var r = d.getElementById('pcc2-res'); if (r) r.classList.toggle('is-stale', !!on);
  }

  /* ================= PLANNER ================= */
  function planner() {
    var app = d.getElementById('pl2-app'); if (!app) return false;
    var work = app.querySelector('.pl2-work'), work2 = app.querySelector('.pl2-work2'), inSec = app.querySelector('section.pl2-in');
    var airSec = d.getElementById('pl2-airlines') && d.getElementById('pl2-airlines').closest('section');
    if (!work || !work2 || !inSec || !airSec) return false;
    /* p10 (Marc): same searchable airport combobox as the Desk (IATA, city, country, aliases, typos), full list */
    (function attachPlannerCombos() {
      var tries = 0;
      (function go() {
        var f = d.getElementById('pl2-from'), a = d.getElementById('pl2-arr');
        if (w.PCCCompare && w.PCCCompare.attachAirportCombo && f && f.options.length) {
          var lg = lang();
          w.PCCCompare.attachAirportCombo(f, lg); if (a && a.options.length) w.PCCCompare.attachAirportCombo(a, lg);
          return;
        }
        if (++tries < 300) setTimeout(go, 50);
      })();
    })();
    var grid = el('div', 'pcc2'); grid.id = 'pcc2';
    var formCol = el('div', 'pcc2-form'); formCol.id = 'pcc2-form';
    var resCol = el('div', 'pcc2-res'); resCol.id = 'pcc2-res'; resCol.setAttribute('aria-live', 'polite');
    app.insertBefore(grid, work);
    grid.appendChild(formCol); grid.appendChild(resCol);
    formCol.appendChild(work);                       /* keeps .pl2-in (and anything else the planner adds to .pl2-work) */
    var box = calcBox(false); formCol.appendChild(box);
    var top = resTop(formCol); resCol.appendChild(top.bar);
    resCol.appendChild(empty());
    var sum = d.getElementById('pcc-summary');
    if (sum) resCol.appendChild(sum);
    resCol.appendChild(airSec);                     /* pcc-layout.js re-inserts the summary before this section on each render */
    resCol.appendChild(work2);                      /* budget + dated checklist; pcc-layout.js inserts the rules right after */
    var rules = d.getElementById('pcc-rules'); if (rules) resCol.appendChild(rules);
    d.documentElement.classList.add('pcc2-on');

    var q = new URLSearchParams(location.search);
    var deep = q.has('to') || q.has('from') || q.has('airline');
    var G = { armed: false, allow: false, done: deep };
    if (!deep) resCol.classList.add('is-empty');
    w.PCCGate = {
      hold: function () {
        if (!G.armed) return false;
        if (G.allow) { G.allow = false; return false; }
        setStale(G.done); return true;
      }
    };
    /* the planner renders once at load (deep link or defaults) before the gate is armed */
    var tries = 0;
    (function arm() { if (app.classList.contains('is-ready') && d.getElementById('pcc-summary')) { G.armed = true; return; } if (++tries < 200) setTimeout(arm, 50); })();
    /* segmented buttons (animal, mode, class): show the pending choice while the result waits for validation */
    ['pl2-sp', 'pl2-mode', 'pl2-bud'].forEach(function (id) {
      var g = d.getElementById(id); if (!g) return;
      g.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-v]'); if (!b || !G.armed) return;
        [].forEach.call(g.querySelectorAll('button[data-v]'), function (x) { var on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      }, true);
    });
    /* airline chosen in the list: mark it as the pending choice */
    d.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.pl2-asel[data-airline]'); if (!b || !G.armed) return;
      d.querySelectorAll('.pl2-asel.pcc2-pending').forEach(function (x) { x.classList.remove('pcc2-pending'); });
      b.classList.add('pcc2-pending');
    }, true);
    function run() {
      if (!w.PCCPlannerRender) return;
      var background = G.background === true;
      /* A late fare response must not validate choices that the user has not calculated yet. */
      if (background && resCol.classList.contains('is-stale')) return;
      var x = w.scrollX, y = w.scrollY, rt = resCol.scrollTop, rl = resCol.scrollLeft, ft = formCol.scrollTop;
      G.allow = true; G.done = true;
      w.PCCPlannerRender();
      G.allow = false;
      resCol.classList.remove('is-empty'); setStale(false);
      d.querySelectorAll('.pl2-asel.pcc2-pending').forEach(function (x) { x.classList.remove('pcc2-pending'); });
      if (background) {
        resCol.scrollTop = rt; resCol.scrollLeft = rl; formCol.scrollTop = ft;
        if (w.scrollX !== x || w.scrollY !== y) w.scrollTo({ left: x, top: y, behavior: 'instant' });
        return;
      }
      if (!wide()) scrollToEl(resCol.querySelector('.pcc2-restop') || d.getElementById('pcc-summary'));
      else resCol.scrollTop = 0;
    }
    w.PCCGate.refreshFares = function () {
      G.background = true;
      try { box.querySelector('button').click(); }
      finally { G.background = false; }
    };
    box.querySelector('button').addEventListener('click', run);
    top.again.addEventListener('click', run);
    /* 19/12/2026 (Marc approved): nearby departure airport button = switch departure + recalculate in 1 click */
    resCol.addEventListener('click', function (e) {
      var b = e.target && e.target.closest && e.target.closest('.pcmp-zero-alt[data-dep]'); if (!b) return;
      var sel = d.getElementById('pl2-from'); if (!sel) return;
      sel.value = b.getAttribute('data-dep'); sel.dispatchEvent(new Event('change', { bubbles: true }));
      run();
    });
    return true;
  }

  /* ================= p14: Pet Desk Pro calculation overlay (Desk only) ================= */
  var OV = {
    t: { en: 'Calculating your plan…', fr: 'Calcul de votre plan en cours…', de: 'Ihr Plan wird berechnet…', es: 'Calculando su plan…', it: 'Calcolo del piano in corso…', ja: 'プランを計算中…' },
    s: { en: 'Checking live fares and pet fees. Please wait.', fr: 'Vérification des tarifs en direct et des frais animal. Veuillez patienter.', de: 'Live-Preise und Tiergebühren werden geprüft. Bitte warten.', es: 'Comprobando tarifas en directo y tasas de la mascota. Espere, por favor.', it: 'Verifica delle tariffe in tempo reale e dei costi animale. Attendere.', ja: '最新料金とペット料金を確認しています。しばらくお待ちください。' }
  };
  var ovEl = null, ovOn = false, ovT0 = 0, ovTimer = 0, ovSafe = 0, OV_MIN = 350;
  function ovShow() {
    if (!ovEl) {
      ovEl = el('div', 'pcc2-ov'); ovEl.id = 'pcc2-ov'; ovEl.hidden = true;
      ovEl.setAttribute('role', 'alertdialog'); ovEl.setAttribute('aria-modal', 'true'); ovEl.setAttribute('aria-live', 'assertive');
      var box = el('div', 'pcc2-ov-box');
      box.appendChild(el('div', 'pcc2-ov-spin'));
      var tt = el('p', 'pcc2-ov-t'); tt.id = 'pcc2-ov-t'; box.appendChild(tt);
      box.appendChild(el('p', 'pcc2-ov-s'));
      ovEl.appendChild(box); ovEl.setAttribute('aria-labelledby', 'pcc2-ov-t');
      d.body.appendChild(ovEl);
    }
    var lg = lang();
    ovEl.querySelector('.pcc2-ov-t').textContent = OV.t[lg] || OV.t.en;
    ovEl.querySelector('.pcc2-ov-s').textContent = OV.s[lg] || OV.s.en;
    clearTimeout(ovTimer); clearTimeout(ovSafe);
    ovOn = true; ovT0 = Date.now(); ovEl.hidden = false;
    d.documentElement.classList.add('pcc2-calc-busy');
    var b = d.getElementById('pcc2-calc'); if (b) { b.disabled = true; b.setAttribute('aria-busy', 'true'); }
    ovSafe = setTimeout(ovHideNow, 30000);   /* safety net: never leave the overlay stuck */
  }
  function ovHideNow() {
    clearTimeout(ovTimer); clearTimeout(ovSafe); ovTimer = 0;
    ovOn = false;
    if (ovEl) ovEl.hidden = true;
    d.documentElement.classList.remove('pcc2-calc-busy');
    var b = d.getElementById('pcc2-calc'); if (b) { b.disabled = false; b.removeAttribute('aria-busy'); }
  }
  function ovHide() {
    if (!ovOn) return;
    var left = OV_MIN - (Date.now() - ovT0);
    if (left > 0) { clearTimeout(ovTimer); ovTimer = setTimeout(ovHideNow, left); } else ovHideNow();
  }
  w.PCCCalcOverlay = { show: ovShow, hide: ovHide, active: function () { return ovOn; } };

  /* ================= DESK ================= */
  function desk() {
    var wiz = d.getElementById('gen-wizard'), res = d.getElementById('gen-result'), login = d.getElementById('gen-login');
    if (!wiz || !res) return false;
    var nav = d.querySelector('.gen-steps'); nav = nav && nav.closest('nav');
    var grid = el('div', 'pcc2 pcc2-desk'); grid.id = 'pcc2';
    var formCol = el('div', 'pcc2-form'); formCol.id = 'pcc2-form';
    var resCol = el('div', 'pcc2-res'); resCol.id = 'pcc2-res'; resCol.setAttribute('aria-live', 'polite');
    wiz.parentNode.insertBefore(grid, wiz);
    grid.appendChild(formCol); grid.appendChild(resCol);
    if (nav) formCol.appendChild(nav);
    formCol.appendChild(wiz);
    var box = calcBox(true); formCol.appendChild(box);
    var top = resTop(formCol); resCol.appendChild(top.bar);
    resCol.appendChild(res);
    resCol.appendChild(empty());
    d.documentElement.classList.add('pcc2-on', 'pcc2-desk-on');
    /* p10 (Marc, ask-ibwvor): prominent "Pet Desk Pro" badge in the header */
    (function badge() {
      var hero = d.querySelector('main .gen-hero'), h1 = d.getElementById('gen-h1');
      if (!hero || !h1 || d.querySelector('.p10-pro-badge')) return;
      var b = el('span', 'p10-pro-badge', '\u2708 Pet Desk Pro'); b.setAttribute('data-p10-badge', '1');
      hero.insertBefore(b, h1);
    })();
    /* p10 (Marc, ask-ibwvor): Pro client fields (pet name, client reference) move below the generator, same ids and labels */
    (function proFields() {
      var pn = d.getElementById('gen-petname'), cl = d.getElementById('gen-client');
      if (!pn || !d.getElementById('pcc2-pro-fields')) {
        if (!pn) return;
        var sec = el('section', 'pcc2-pro-fields'); sec.id = 'pcc2-pro-fields';
        var H = { en: 'Pet Desk Pro \u00b7 client file details', fr: 'Pet Desk Pro \u00b7 informations du dossier client', es: 'Pet Desk Pro \u00b7 datos del expediente del cliente', de: 'Pet Desk Pro \u00b7 Angaben zur Kundenakte', it: 'Pet Desk Pro \u00b7 dati del fascicolo cliente', ja: 'Pet Desk Pro \u00b7 \u9867\u5ba2\u30d5\u30a1\u30a4\u30eb\u60c5\u5831' };
        sec.appendChild(el('h2', 'pcc2-pro-h', H[LG] || H.en));
        [pn, cl].forEach(function (i) { var lb = i && i.closest('label'); if (lb) sec.appendChild(lb); });
        grid.parentNode.insertBefore(sec, grid.nextSibling);
        function syncP() { sec.hidden = !!(login && !login.hidden); }
        syncP();
        if (login && w.MutationObserver) new MutationObserver(syncP).observe(login, { attributes: true, attributeFilter: ['hidden'] });
        ['input', 'change'].forEach(function (ev) { sec.addEventListener(ev, function () { if (!res.hidden && d.querySelector('#gen-out .gen-answer, #gen-out #gen-answer')) setStale(true); }); });
      }
    })();
    function sync() { grid.classList.toggle('is-off', !!(login && !login.hidden)); box.hidden = !!(login && !login.hidden); }
    sync();
    if (login && w.MutationObserver) new MutationObserver(sync).observe(login, { attributes: true, attributeFilter: ['hidden'] });
    /* all steps are visible: the airline list (step 3) follows departure, destination, mode and class at once */
    var airTries = 0;
    (function firstAir() {
      var dep = d.getElementById('gen-dep') || d.getElementById('gen-from');
      if (w.PCCDesk && dep && dep.options.length && !wiz.hidden) { w.PCCDesk.renderAirlines(); return; }
      if (++airTries < 300) setTimeout(firstAir, 50);
    })();
    ['gen-dep', 'gen-from'].forEach(function (id) { var e = d.getElementById(id); if (e) e.addEventListener('change', function () { if (w.PCCDesk) w.PCCDesk.renderAirlines(); }); });
    /* 16/12/2026 (Manager check A): destination, origin country, pet and state change must refresh the airline list too
       (on the old wizard this happened when opening step 3; here all steps are visible) */
    wiz.addEventListener('change', function (e) {
      var t = e.target; if (!t || !w.PCCDesk) return;
      if (t.id === 'gen-to' || t.id === 'gen-arr' || t.id === 'gen-dep' || t.id === 'gen-from' || t.id === 'gen-state' || t.name === 'gen-pet') w.PCCDesk.renderAirlines();
    });
    var hasResult = function () { return !res.hidden && !!d.querySelector('#gen-out .gen-answer, #gen-out #gen-answer'); };
    var busy = false;
    if (new URLSearchParams(location.search).get('ref')) w.PCCDeskAfter = function () { if (w.PCCDesk && w.PCCDesk.fillForm) w.PCCDesk.fillForm(); };
    wiz.addEventListener('change', function () { if (hasResult() && !busy) setStale(true); });
    wiz.addEventListener('input', function (e) { if (e.target && e.target.matches('input[type=text], input[type=number], input[type=date], textarea') && hasResult() && !busy) setStale(true); });
    function run() {
      var api = w.PCCDesk; if (!api) return;
      if (ovOn) return;   /* p14: calculation in progress -> ignore double click */
      /* 19/12/2026 (Marc approved): 0 compatible airlines -> empty-state block (+ nearby departures), no client file created */
      if (api.showZero && api.showZero()) { resCol.classList.remove('is-empty'); return; }
      for (var s = 1; s <= 3; s++) { if (!api.validate(s)) { var m = d.querySelector('.gen-panel[data-step="' + s + '"]'); if (m) scrollToEl(m); return; } }
      ovShow();   /* p14: shown immediately; hidden by pcc-generator.js in a finally block */
      busy = true; w.PCCDeskAfter = function () { busy = false; setStale(false); syncNew(); if (!wide()) scrollToEl(resCol.querySelector('.pcc2-restop') || d.getElementById('gen-answer') || res); else resCol.scrollTop = 0; };
      api.create();
    }
    /* point H: « Save as new client file » keeps a variant as a separate file */
    var snb = d.getElementById('pcc2-save-new');
    function openFile() { var a = w.PCCDesk; return !!(a && a.openRef && a.openRef() && hasResult()); }
    function syncNew() { if (snb) snb.hidden = !openFile(); }
    function runNew() {
      var api = w.PCCDesk; if (!api) return;
      if (ovOn) return;
      for (var s = 1; s <= 3; s++) { if (!api.validate(s)) { var m = d.querySelector('.gen-panel[data-step="' + s + '"]'); if (m) scrollToEl(m); return; } }
      ovShow();
      busy = true; w.PCCDeskAfter = function () { busy = false; setStale(false); syncNew(); if (!wide()) scrollToEl(resCol.querySelector('.pcc2-restop') || d.getElementById('gen-answer') || res); else resCol.scrollTop = 0; };
      api.create(true);
    }
    if (snb) snb.addEventListener('click', runNew);
    if (snb) {
      var gn = d.getElementById('gen-new'); if (gn) gn.addEventListener('click', function () { setTimeout(syncNew, 0); });
      if (w.MutationObserver) new MutationObserver(syncNew).observe(res, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    }
    /* 17/12/2026 (Marc via Manager): after validation the 6 comparison columns take the full width and the form folds away (PC);
       « Edit » opens it again, the next calculation folds it again */
    var formOpen = false;
    function cmpMode() { grid.classList.toggle('is-cmp', hasResult() && !formOpen); }
    if (w.MutationObserver) new MutationObserver(cmpMode).observe(res, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    var ed = top.bar.querySelector('.pcc2-edit');
    if (ed) ed.addEventListener('click', function () { formOpen = true; cmpMode(); scrollToEl(formCol); });
    box.querySelector('button').addEventListener('click', function () { formOpen = false; });
    if (snb) snb.addEventListener('click', function () { formOpen = false; });
    top.again.addEventListener('click', function () { formOpen = false; });
    box.querySelector('button').addEventListener('click', run);
    top.again.addEventListener('click', run);
    /* 19/12/2026 (Marc approved): nearby departure airport button = switch departure + recalculate in 1 click */
    resCol.addEventListener('click', function (e) {
      var b = e.target && e.target.closest && e.target.closest('.pcmp-zero-alt[data-dep]'); if (!b) return;
      var sel = d.getElementById('gen-dep'); if (!sel) return;
      sel.value = b.getAttribute('data-dep'); sel.dispatchEvent(new Event('change', { bubbles: true }));
      run();
    });
    return true;
  }

  function init() {
    LG = lang();
    var ok = d.getElementById('pl2-app') ? planner() : desk();
    if (!ok) return;
    stickyTop();
    fitCols();
    w.addEventListener('load', fitSoon);
    if (w.ResizeObserver) { try { var ro = new ResizeObserver(fitSoon); ro.observe(d.body); } catch (e) {} }
    if (w.MutationObserver) { try { new MutationObserver(fitSoon).observe(d.documentElement, { attributes: true, attributeFilter: ['class'] }); } catch (e) {} }
    w.addEventListener('resize', function () { stickyTop(); fitSoon(); });
    w.addEventListener('scroll', fitSoon, { passive: true });
    w.addEventListener('scroll', function () { if (!stickyTop.t) stickyTop.t = setTimeout(function () { stickyTop.t = 0; stickyTop(); }, 200); }, { passive: true });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})(window, document);
