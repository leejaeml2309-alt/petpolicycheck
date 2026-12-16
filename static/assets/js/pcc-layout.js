/* PCC layout 15/12/2026 — presentation only (planner + Pet Desk file). No data, no calculation:
   reads the rendered DOM and rearranges it. Order: summary, airlines, budget, dated checklist, collapsible detailed rules. */
(function (w, d) {
  'use strict';
  var INIT_QA = (function () { try { return (new URLSearchParams(location.search).get('airline') || '').toLowerCase(); } catch (e) { return ''; } })();
  var L = {
    en: { summary: 'Summary', route: 'Route', pet: 'Pet', mode: 'Mode', cls: 'Class', airline: 'Airline', total: 'Total', rules: 'Detailed rules',
      docs: 'Documents and certificates', vacc: 'Vaccines, titer and parasites', transport: 'Transport (cabin, hold, crate)', arrival: 'Arrival and return',
      missing: 'This airline does not serve this route', defaultNote: 'Default choice shown instead:', fees: 'Official fees', check: 'Dated checklist', noAir: 'No airline available', budgetWith: 'budget with' },
    fr: { summary: 'Résumé', route: 'Trajet', pet: 'Animal', mode: 'Mode', cls: 'Classe', airline: 'Compagnie', total: 'Total', rules: 'Règles détaillées',
      docs: 'Documents et certificats', vacc: 'Vaccins, titrage et parasites', transport: 'Transport (cabine, soute, caisse)', arrival: 'Arrivée et retour',
      missing: 'Cette compagnie ne dessert pas ce trajet', defaultNote: 'Choix par défaut affiché à la place :', fees: 'Frais officiels', check: 'Checklist datée', noAir: 'Aucune compagnie disponible', budgetWith: 'budget avec' },
    de: { summary: 'Zusammenfassung', route: 'Strecke', pet: 'Tier', mode: 'Modus', cls: 'Klasse', airline: 'Airline', total: 'Gesamt', rules: 'Detaillierte Regeln',
      docs: 'Dokumente und Zertifikate', vacc: 'Impfungen, Titer und Parasiten', transport: 'Transport (Kabine, Frachtraum, Box)', arrival: 'Ankunft und Rückreise',
      missing: 'Diese Airline bedient diese Strecke nicht', defaultNote: 'Stattdessen angezeigte Standardauswahl:', fees: 'Offizielle Gebühren', check: 'Datierte Checkliste', noAir: 'Keine Airline verfügbar', budgetWith: 'Budget mit' },
    es: { summary: 'Resumen', route: 'Trayecto', pet: 'Animal', mode: 'Modo', cls: 'Clase', airline: 'Aerolínea', total: 'Total', rules: 'Normas detalladas',
      docs: 'Documentos y certificados', vacc: 'Vacunas, titulación y parásitos', transport: 'Transporte (cabina, bodega, transportín)', arrival: 'Llegada y regreso',
      missing: 'Esta aerolínea no opera esta ruta', defaultNote: 'Opción predeterminada mostrada en su lugar:', fees: 'Tasas oficiales', check: 'Lista de control con fechas', noAir: 'Ninguna aerolínea disponible', budgetWith: 'presupuesto con' },
    it: { summary: 'Riepilogo', route: 'Tratta', pet: 'Animale', mode: 'Modalità', cls: 'Classe', airline: 'Compagnia', total: 'Totale', rules: 'Regole dettagliate',
      docs: 'Documenti e certificati', vacc: 'Vaccini, titolazione e parassiti', transport: 'Trasporto (cabina, stiva, trasportino)', arrival: 'Arrivo e ritorno',
      missing: 'Questa compagnia non serve questa tratta', defaultNote: 'Scelta predefinita mostrata al suo posto:', fees: 'Costi ufficiali', check: 'Checklist con date', noAir: 'Nessuna compagnia disponibile', budgetWith: 'budget con' },
    ja: { summary: '概要', route: '旅程', pet: 'ペット', mode: '方法', cls: 'クラス', airline: '航空会社', total: '合計', rules: '詳細な規定',
      docs: '書類と証明書', vacc: 'ワクチン、抗体価検査、寄生虫', transport: '輸送（機内、貨物室、キャリー）', arrival: '到着と帰国',
      missing: 'この航空会社はこの路線を運航していません', defaultNote: '代わりに表示している既定の選択：', fees: '公式料金', check: '日付入りチェックリスト', noAir: '利用できる航空会社はありません', budgetWith: '予算：' }
  };
  var CALC = { en: 'calculated according to the official rule', fr: 'calculé selon la règle officielle', de: 'nach der offiziellen Regel berechnet', es: 'calculado según la regla oficial', it: 'calcolato secondo la regola ufficiale', ja: '公式ルールに基づく計算値' };
  var PERLEG = { en: 'per leg', fr: 'par trajet', de: 'pro Strecke', es: 'por trayecto', it: 'per tratta', ja: '片道' };
  var TKRULE = { en: '{b} + 50 % in Business (official rule)', fr: '{b} + 50 % en Business (règle officielle)', de: '{b} + 50 % in Business (offizielle Regel)', es: '{b} + 50 % en Business (regla oficial)', it: '{b} + 50 % in Business (regola ufficiale)', ja: '{b} + ビジネスクラスで50 %加算（公式ルール）' };
  function tkRuleText(base, rule, lg) {
    var m = /\d[\d\s.,]*\s*[A-Z]{3}/.exec(base || '');
    var b = m ? m[0].trim() : '';
    if (!b) { var m2 = /\d[\d\s.,]*\s*[A-Z]{3}/.exec(rule || ''); b = m2 ? m2[0].trim() : ''; }
    return b ? TKRULE[lg].replace('{b}', b) : rule;
  }
  /* cible 4 minor: the route line repeated "Chien 6 kg · Cabine" (already shown in the Animal and Mode cells) */
  /* cible 5 (16/12/2026): the summary route line shows only departure -> destination. The planner appends " · <animal> <weight> kg" (and, on verified routes, " · <mode>"),
     sometimes after only one separator (YYZ -> France · Chien 6 kg). Drop every trailing pet segment (ends with "kg") and every trailing mode segment, whatever the number of parts. */
  var MODES = ['Cabin', 'Hold / cargo', 'Cabine', 'Soute / fret', 'Kabine', 'Frachtraum / Cargo', 'Cabina', 'Bodega / carga', 'Stiva / cargo', '機内', '貨物室／貨物'];
  function routeHtml(route) {
    var c = route.cloneNode(true), tn = [].slice.call(c.childNodes).filter(function (n) { return n.nodeType === 3 && n.nodeValue.indexOf(' · ') >= 0; }).pop();
    if (tn) {
      var parts = tn.nodeValue.split(' · ');
      while (parts.length >= 2 && (/\d\s*kg\s*$/.test(parts[parts.length - 1].trim()) || MODES.indexOf(parts[parts.length - 1].trim()) >= 0)) parts.pop();
      tn.nodeValue = parts.join(' · ');
    }
    return c.innerHTML.replace(/\s+$/, '');
  }
  function lang() {
    var h = d.documentElement, l = (h.getAttribute('data-lang') || h.getAttribute('data-desk-lang') || h.lang || 'en').slice(0, 2);
    var app = d.getElementById('pl2-app'); if (app && app.getAttribute('data-lang')) l = app.getAttribute('data-lang').slice(0, 2);
    return L[l] ? l : 'en';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function qAirline() { return INIT_QA; }
  function txt(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }

  /* ---------- collapsible rule sections (buttons, aria-expanded, keyboard native) ---------- */
  var seq = 0;
  function section(title, nodes, open, accent) {
    var id = 'pcc-rb-' + (++seq), pid = 'pcc-rp-' + seq;
    var wrap = d.createElement('div'); wrap.className = 'pcc-rsec pcc-acc-' + accent;
    var b = d.createElement('button'); b.type = 'button'; b.className = 'pcc-rsec-btn'; b.id = id;
    b.setAttribute('aria-expanded', open ? 'true' : 'false'); b.setAttribute('aria-controls', pid);
    b.innerHTML = '<span class="pcc-rsec-ico" aria-hidden="true"></span><span>' + esc(title) + '</span>';
    var p = d.createElement('div'); p.className = 'pcc-rsec-panel'; p.id = pid; p.setAttribute('role', 'region'); p.setAttribute('aria-labelledby', id);
    p.hidden = !open;
    nodes.forEach(function (n) { p.appendChild(n); });
    b.addEventListener('click', function () { var o = b.getAttribute('aria-expanded') === 'true'; b.setAttribute('aria-expanded', o ? 'false' : 'true'); p.hidden = o; });
    wrap.appendChild(b); wrap.appendChild(p);
    return wrap;
  }
  var DOCS = ['health_certificate', 'endorsement', 'import_permit', 'key_deadlines'];
  var VACC = ['microchip', 'rabies_vaccine', 'rabies_wait', 'titer_test', 'parasite_treatment'];
  var ARR = ['quarantine', 'banned_breeds', 'cabin_into'];

  /* ================= PLANNER ================= */
  function planner() {
    var lg = lang(), T = L[lg];
    var app = d.getElementById('pl2-app'); if (!app) return;
    var air = d.getElementById('pl2-airlines'), bud = d.getElementById('pl2-budget'), tl = d.getElementById('pl2-timeline');
    var airSec = air.closest('section'), budSec = bud.closest('section'), tlSec = tl.closest('section');
    var work = app.querySelector('.pl2-work'), work2 = app.querySelector('.pl2-work2');

    /* 2. airlines: no repeated banners; inside "acceptance to check" drop the repeated unconfirmed title and the 2nd connection warning */
    air.querySelectorAll('.pl2-route-note, .pl2-rnote').forEach(function (n) { if (!n.closest('#pl2-plan')) n.remove(); });
    var col = air.querySelector('#pl2-collapsed');
    if (col) {
      col.querySelectorAll(':scope > .pl2-grp').forEach(function (n) { n.remove(); });
      if (air.querySelector('#pl2-unconf .pl2-conn-warn')) col.querySelectorAll(':scope > .pl2-conn-warn').forEach(function (n) { n.remove(); });
    }
    /* ONE single column header: shown above the lists (outside collapsed groups) */
    var oldH = air.querySelector('.pcc-air-head'); if (oldH) oldH.remove();
    var firstT = air.querySelector('table.pl2-pair');
    if (firstT) {
      var theads = air.querySelectorAll('table.pl2-pair thead');
      var hd = d.createElement('table'); hd.className = firstT.className + ' pcc-air-head';
      hd.setAttribute('aria-hidden', 'false');
      hd.appendChild(theads[0].cloneNode(true));
      hd.querySelector('thead').classList.remove('pcc-dup-head');
      theads.forEach(function (t) { t.classList.add('pcc-dup-head'); });
      var anchorT = air.querySelector(':scope > table.pl2-pair, :scope > details, :scope > .pl2-grp');
      if (anchorT && anchorT.tagName !== 'TABLE' && anchorT.previousElementSibling && anchorT.previousElementSibling.classList.contains('pl2-grp')) anchorT = anchorT.previousElementSibling;
      air.insertBefore(hd, anchorT);
    }

    /* 5. detailed rules out of the plan, into collapsible sections */
    var plan = d.getElementById('pl2-plan');
    var rulesSec = d.getElementById('pcc-rules');
    if (rulesSec) rulesSec.remove();
    if (plan) {
      rulesSec = d.createElement('section'); rulesSec.id = 'pcc-rules'; rulesSec.className = 'cc-card pcc-sec pcc-sec-rules';
      rulesSec.innerHTML = '<h2 class="pcc-sec-h">' + esc(T.rules) + '</h2>';
      var groups = { docs: [], vacc: [], transport: [], arrival: [] };
      var kids = [].slice.call(plan.childNodes), cur = 'transport', pendingHead = null;
      kids.forEach(function (n) {
        if (n.nodeType !== 1) return;
        if (n.classList.contains('pl2-rh') && !n.closest('table')) {
          if (n === plan.querySelector('.pl2-rh')) { n.classList.add('pcc-plan-title'); groups.transport.push(n); return; }
          pendingHead = n;
          return;
        }
        if (n.tagName === 'TABLE' && !n.classList.contains('pl2-costs')) {
          var isExit = pendingHead && pendingHead.getAttribute('data-part') === 'exit';
          var buckets = { docs: [], vacc: [], arrival: [] };
          [].slice.call(n.querySelectorAll('tbody > tr')).forEach(function (r) {
            var k = r.getAttribute('data-rule') || '';
            if (isExit) buckets.arrival.push(r);
            else if (VACC.indexOf(k) > -1) buckets.vacc.push(r);
            else if (ARR.indexOf(k) > -1) buckets.arrival.push(r);
            else buckets.docs.push(r);
          });
          ['docs', 'vacc', 'arrival'].forEach(function (g) {
            if (!buckets[g].length) return;
            if (pendingHead) groups[g].push(pendingHead.cloneNode(true));
            var tb = d.createElement('table'); tb.className = n.className; tb.innerHTML = '<tbody></tbody>';
            buckets[g].forEach(function (r) { tb.querySelector('tbody').appendChild(r); });
            groups[g].push(tb);
          });
          pendingHead = null;
          return;
        }
        groups.transport.push(n);
      });
      plan.hidden = true;
      /* mark exit headings: headings after entry heading that mention departure airport */
      var order = [['docs', T.docs], ['vacc', T.vacc], ['transport', T.transport], ['arrival', T.arrival]];
      var first = true;
      order.forEach(function (o) {
        if (!groups[o[0]].length) return;
        rulesSec.appendChild(section(o[1], groups[o[0]], first, o[0])); first = false;
      });
    }

    /* 1. summary */
    var sum = d.getElementById('pcc-summary'); if (sum) sum.remove();
    sum = d.createElement('section'); sum.id = 'pcc-summary'; sum.className = 'cc-card pcc-sec pcc-sec-summary';
    var route = d.getElementById('pl2-route');
    var selRow = air.querySelector('tr.is-sel');
    var selName = selRow ? txt(selRow.querySelector('.pl2-asel')) : '';
    var totRow = bud.querySelector('tr.pl2-tot');
    var totVal = totRow ? totRow.querySelector('td') : null;
    var offRow = bud.querySelector('tr.pl2-off');
    var modeBtn = d.querySelector('#pl2-mode button[aria-pressed="true"]'), clsBtn = d.querySelector('#pl2-bud button[aria-pressed="true"]');
    var petBtn = d.querySelector('#pl2-sp button[aria-pressed="true"]');
    var wkg = (d.getElementById('pl2-w') || {}).value || '';
    var h = '<h2 class="pcc-sec-h">' + esc(T.summary) + '</h2><dl class="pcc-sum-grid">';
    h += '<div><dt>' + esc(T.route) + '</dt><dd>' + (route ? routeHtml(route) : '') + '</dd></div>';
    h += '<div><dt>' + esc(T.pet) + '</dt><dd>' + esc(txt(petBtn)) + (wkg ? ' · ' + esc(wkg) + ' kg' : '') + '</dd></div>';
    h += '<div><dt>' + esc(T.mode) + '</dt><dd>' + esc(txt(modeBtn)) + '</dd></div>';
    if (clsBtn && modeBtn && d.getElementById('pl2-mode').querySelector('button[aria-pressed="true"][data-v="cabin"]')) h += '<div><dt>' + esc(T.cls) + '</dt><dd>' + esc(txt(clsBtn)) + '</dd></div>';
    /* 16/12/2026 NO-GO PR #32: when the Budget complet is for another airline than the selected one, the summary names both */
    var fullCard = bud.querySelector('#pl2-full .pl2-full-card'), fullAir = fullCard && fullCard.getAttribute('data-airline');
    var selSlug = selRow ? selRow.getAttribute('data-airline') : '', fullName = '';
    if (fullAir && fullCard.querySelector('.pl2-full-tkt') && selSlug && fullAir !== selSlug) { var fr = air.querySelector('[data-airline="' + fullAir + '"] .pl2-asel'); fullName = fr ? txt(fr) : fullAir; }
    h += '<div><dt>' + esc(T.airline) + '</dt><dd>' + esc(selName || T.noAir) + (fullName ? ' <small class="pcc-sum-note">(' + esc((L[lang()] || L.en).budgetWith) + ' ' + esc(fullName) + ')</small>' : '') + '</dd></div>';
    h += '</dl>';
    /* 16/12/2026 missing-prices fix: never a bare "—". No airline -> the planner's translated reason; no ticket estimate for this departure but known official fees -> show those fees with the reason */
    var unvMsg = air.querySelector('.pl2-unv-msg') || bud.querySelector('.pl2-unv-short');
    var offTd = offRow ? offRow.querySelector('td') : null, hasNum = function (el) { return !!(el && /\d/.test(el.textContent || '')); };
    var totL = totRow ? totRow.querySelector('th').innerHTML : esc(T.total), totH;
    if (totVal && !hasNum(totVal) && hasNum(offTd)) { totL = esc(T.fees); totH = offTd.innerHTML + ' <small class="pcc-sum-note">' + esc(totVal.textContent.trim()) + '</small>'; }
    else if (totVal) totH = totVal.innerHTML;
    else if (offTd) totH = offTd.innerHTML;
    else totH = '<span class="pcc-sum-unv">' + (unvMsg ? unvMsg.innerHTML : esc(T.noAir)) + '</span>';
    /* 16/12/2026 (Marc): the planner's « Budget complet » headline (fees + seen ticket of the same airline + estimates) is the trip total */
    var fullL = bud.querySelector('#pl2-full .pl2-full-l'), fullV = bud.querySelector('#pl2-full .pl2-full-v');
    if (fullL && fullV) { totL = fullL.innerHTML; totH = fullV.innerHTML; }
    h += '<div class="pcc-sum-total"><span class="pcc-sum-total-l">' + totL + '</span><b class="pcc-sum-total-v">' + totH + '</b></div>';
    /* missing ?airline= */
    var qa = qAirline();
    if (qa && !air.querySelector('[data-airline="' + qa.replace(/"/g, '') + '"]') && !air.querySelector('[data-airline-unavailable="' + qa.replace(/"/g, '') + '"]')) {
      h += '<p class="pcc-missing" role="status"><b>' + esc(T.missing) + '</b>' + (selName ? ' <span>' + esc(T.defaultNote) + ' ' + esc(selName) + '</span>' : '') + '</p>';
    }
    sum.innerHTML = h;
    if (route) route.hidden = true;

    /* order: form | summary + airlines ; then budget, checklist, rules full width */
    airSec.classList.add('pcc-sec', 'pcc-sec-air');
    budSec.classList.add('pcc-sec', 'pcc-sec-budget');
    tlSec.classList.add('pcc-sec', 'pcc-sec-check');
    if (sum.parentNode !== airSec.parentNode || sum.nextSibling !== airSec) airSec.parentNode.insertBefore(sum, airSec);
    var anchor = work.nextSibling;
    if (work2) {
      work2.classList.add('pcc-stack');
      /* budget before checklist */
      if (budSec.parentNode === work2 && tlSec.parentNode === work2 && budSec.nextSibling !== tlSec) work2.insertBefore(budSec, tlSec);
    }
    if (rulesSec) { (work2 || work).parentNode.insertBefore(rulesSec, (work2 || work).nextSibling); }

    /* 3. budget: label / value / optional sub-line */
    bud.querySelectorAll('tr[data-tk-rule]').forEach(function (tr) {
      var td = tr.querySelector('td.num'); if (!td) return;
      var calc = tr.getAttribute('data-tk-calc');
      td.innerHTML = '<span class="pcc-fee-val">' + esc(tkRuleText(tr.getAttribute('data-tk-base'), tr.getAttribute('data-tk-rule'), lg)) + '</span>' +
        (calc ? '<small class="pcc-fee-sub">' + esc(CALC[lg]) + ' : ' + esc(calc) + ' USD ' + esc(PERLEG[lg]) + '</small>' : '');
    });
    bud.querySelectorAll('.pl2-bud td.num').forEach(function (td) {
      if (td.querySelector('.pcc-fee-val')) return;
      var smalls = [].slice.call(td.querySelectorAll('small'));
      var val = d.createElement('span'); val.className = 'pcc-fee-val';
      [].slice.call(td.childNodes).forEach(function (n) { if (smalls.indexOf(n) < 0) val.appendChild(n); });
      td.insertBefore(val, td.firstChild);
      smalls.forEach(function (s) { s.classList.add('pcc-fee-sub'); td.appendChild(s); });
    });
    translateTree(app, lg);
  }

  /* ================= DESK ================= */
  function desk() {
    var lg = lang(), T = L[lg];
    var out = d.getElementById('gen-out'); if (!out) return;
    var ans = out.querySelector('#gen-answer'), itin = out.querySelector('#gen-itin'), folds = out.querySelector('.gen-folds');
    if (!ans) return;
    var fees = out.querySelector('.gen-fold-fees'), check = out.querySelector('.gen-fold-check');
    /* summary: answer ticket with highlighted total */
    ans.classList.add('pcc-sec', 'pcc-sec-summary');
    if (itin) itin.classList.add('pcc-sec', 'pcc-sec-air');
    /* missing airline message near the summary */
    var old = out.querySelector('.pcc-missing'); if (old) old.remove();
    var qa = qAirline();
    var list = d.getElementById('gen-air-list');
    if (qa && list && !list.querySelector('[data-airline="' + qa.replace(/"/g, '') + '"]') && !list.querySelector('[data-airline-unavailable="' + qa.replace(/"/g, '') + '"]')) {
      var chosen = itin ? txt(itin.querySelector('.gen-line b')) : '';
      var m = d.createElement('p'); m.className = 'pcc-missing'; m.setAttribute('role', 'status');
      m.innerHTML = '<b>' + esc(T.missing) + '</b>' + (chosen ? ' <span>' + esc(T.defaultNote) + ' ' + esc(chosen) + '</span>' : '');
      ans.parentNode.insertBefore(m, ans);
    }
    /* order: summary, airline (itinerary), budget (fees), checklist, rules */
    if (folds && fees && check) {
      fees.classList.add('pcc-sec', 'pcc-sec-budget'); check.classList.add('pcc-sec', 'pcc-sec-check');
      fees.open = true; check.open = true;
      if (itin && itin.nextSibling !== folds) itin.parentNode.insertBefore(folds, itin.nextSibling);
      if (fees.nextSibling !== check) folds.insertBefore(fees, check);
    }
    /* rules: entry rules + sources inside itinerary -> collapsible rules section */
    var rulesSec = out.querySelector('#pcc-rules'); if (rulesSec) rulesSec.remove();
    if (itin) {
      var body = itin.querySelector('.ppc-ticket__body');
      var entry = body && [].slice.call(body.children).filter(function (n) { return n.matches('details.gen-more'); });
      if (entry && entry.length) {
        rulesSec = d.createElement('section'); rulesSec.id = 'pcc-rules'; rulesSec.className = 'pcc-sec pcc-sec-rules';
        rulesSec.innerHTML = '<h2 class="pcc-sec-h">' + esc(T.rules) + '</h2>';
        var nodes = [];
        entry.forEach(function (e) { var s = e.querySelector('summary'); nodes.push(s ? Object.assign(d.createElement('p'), { className: 'pcc-rsub', textContent: s.textContent }) : null); [].slice.call(e.children).forEach(function (c) { if (c.tagName !== 'SUMMARY') nodes.push(c); }); e.remove(); });
        if (fees) { var srcs = fees.querySelector('.gen-srcs'); if (srcs) { var ul = srcs; var note = ul.nextElementSibling; nodes.push(ul); if (note && note.classList.contains('gen-note')) nodes.push(note); } }
        rulesSec.appendChild(section(T.docs, nodes.filter(Boolean), true, 'docs'));
        var fares = out.querySelector('#gen-fares');
        (fares || folds.nextSibling ? (fares ? fares : folds.nextSibling) : null);
        if (fares) out.insertBefore(rulesSec, fares); else folds.parentNode.insertBefore(rulesSec, folds.nextSibling);
      }
    }
    /* budget lines: label / value / sub-line */
    out.querySelectorAll('.gen-sum li, .gen-rows li').forEach(function (li) {
      var b = li.querySelector('b'); if (!b || b.querySelector('.pcc-fee-val')) return;
      var smalls = [].slice.call(b.querySelectorAll('small'));
      if (!smalls.length) return;
      var val = d.createElement('span'); val.className = 'pcc-fee-val';
      [].slice.call(b.childNodes).forEach(function (n) { if (smalls.indexOf(n) < 0) val.appendChild(n); });
      b.insertBefore(val, b.firstChild);
      smalls.forEach(function (s) { s.classList.add('pcc-fee-sub'); b.appendChild(s); });
      /* cible 4 minor: Turkish Business fee line = same label and sub-line as the planner (display only, same amounts) */
      var tk = smalls.filter(function (s) { return /50\s?%/.test(s.textContent) && /250\s?USD/.test(s.textContent); })[0];
      if (tk) {
        var base = (/250\s?USD/.exec(tk.textContent) || ['250 USD'])[0];
        var ruleTxt = TKRULE[lg].replace('{b}', base);
        var dc = li.getAttribute('data-tk-calc');
        var amt = dc ? dc + ' USD' : '';
        var calc = amt; /* planner shows the calculated fee per leg */
        var badge = val.querySelector('.gen-ok,.gen-cond,.gen-no,.pcc-st-ok,.pcc-st-warn');
        val.textContent = ruleTxt + ' ';
        if (badge) val.appendChild(badge);
        if (calc) tk.textContent = CALC[lg] + ' : ' + calc + ' ' + PERLEG[lg]; else tk.remove();
      }
    });
    translateTree(out, lg);
    if (list) translateTree(list, lg);
  }

  /* ================= translation of data strings left in English ================= */
  var TR = null;
  function translateTree(root, lg) {
    if (lg === 'en' || !root) return;
    if (!TR) { TR = w.PCC_TEXT_I18N || {}; }
    var map = TR;
    if (!Object.keys(map).length) return;
    var norm = function (s) { return s.replace(/\s+/g, ' ').trim(); };
    var walker = d.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = walker.nextNode())) list.push(n);
    var CHECKED = { fr: 'vérifié le ', de: 'geprüft am ', es: 'comprobado el ', it: 'verificato il ', ja: '確認 ' };
    function trOne(p) {
      p = norm(p);
      var q = map[p]; if (q && q[lg]) return q[lg];
      var m = /^carrier\s+(.+)$/.exec(p);
      if (m) { var cw = map.carrier && map.carrier[lg]; var rest = trOne(m[1]) || m[1]; if (cw) return cw + ' ' + rest; }
      m = /^weight\s+(.+)$/.exec(p);
      if (m) { var ww = map.weight && map.weight[lg]; if (ww) return ww + ' ' + (trOne(m[1]) || m[1]); }
      if (p.indexOf(' / ') > 0) {
        var sp = p.split(' / '), c2 = false;
        sp = sp.map(function (x) { var y = trOne(x); if (y) { c2 = true; return y; } return x; });
        if (c2) return sp.join(' / ');
      }
      return null;
    }
    list.forEach(function (t) {
      var raw = t.nodeValue, s = norm(raw); if (s.length < 3 && s !== 'Estimate') return;
      if (/^www\.|^https?:|\.(com|gov|eu|uk)\//.test(s)) return;
      var out = null;
      var e = map[s];
      if (e && e[lg]) out = e[lg];
      else {
        var mc = /^(·\s*)?checked\s+(\d{4}-\d{2}-\d{2}.*)$/.exec(s);
        if (mc) out = (mc[1] || '') + (lg === 'ja' ? mc[2] + ' ' + CHECKED.ja.trim() : CHECKED[lg] + mc[2]);
      }
      if (out == null && s.indexOf(' · ') > 0) {
        var parts = s.split(' · '), ch = false;
        parts = parts.map(function (p) { var y = trOne(p); if (y) { ch = true; return y; } return p; });
        if (ch) out = parts.join(' · ');
      }
      if (out == null && /^(carrier|weight)\s/.test(s)) out = trOne(s);
      if (out == null && s.indexOf(' / ') > 0) out = trOne(s);
      var so = map['(soft only)'] && map['(soft only)'][lg];
      if (so && (out != null ? out : s).indexOf('(soft only)') > -1) out = (out != null ? out : s).split('(soft only)').join(so);
      if (out != null) {
        var lead = /^\s/.test(raw) ? raw.match(/^\s*/)[0] : '', tail = /\s$/.test(raw) ? raw.match(/\s*$/)[0] : '';
        t.nodeValue = lead + out + tail;
      }
    });
  }

  w.PCCLayout = { planner: planner, desk: desk };
})(window, document);
