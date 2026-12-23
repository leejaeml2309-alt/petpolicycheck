/* p16 (Marc, 22/12/2026): public /planner/ = Economy only (free). Business / First stay visible with a « Pro » badge;
   selecting them shows a blurred results preview + a sharp Pet Desk Pro card, with ZERO Aviasales (seen-fare) call.
   Pet Desk Pro (/pro/desk/client-file/) is not touched by this file. */
(function () {
  'use strict';
  var d = document, app = d.getElementById('pl2-app');
  if (!app || d.body.classList.contains('gen') || /\/pro\//.test(location.pathname)) return;
  var LANG = app.getAttribute('data-lang') || 'en';
  var T = {
    en: { msg: 'Real-time Business and First Class results are available in <span translate="no">Pet Desk Pro</span>. Visit the <span translate="no">Pet Desk Pro</span> page to unlock access.', cta: 'Discover <span translate="no">Pet Desk Pro</span>', back: 'Back to Economy (free)', h: ['Airline', 'Cabin / hold', 'Round-trip ticket', 'Pet fee', 'Total'] },
    fr: { msg: 'Les résultats Business et First en temps réel sont disponibles dans <span translate="no">Pet Desk Pro</span>. Rendez-vous sur la page <span translate="no">Pet Desk Pro</span> pour y accéder.', cta: 'Découvrir <span translate="no">Pet Desk Pro</span>', back: 'Revenir en Economy (gratuit)', h: ['Compagnie', 'Mode cabine / soute', 'Billet A/R', 'Supplément', 'Total'] },
    de: { msg: 'Echtzeit-Ergebnisse für Business und First Class gibt es in <span translate="no">Pet Desk Pro</span>. Besuchen Sie die Seite <span translate="no">Pet Desk Pro</span>, um Zugang zu erhalten.', cta: '<span translate="no">Pet Desk Pro</span> entdecken', back: 'Zurück zu Economy (kostenlos)', h: ['Fluggesellschaft', 'Kabine / Frachtraum', 'Hin- und Rückflug', 'Zuschlag', 'Gesamt'] },
    es: { msg: 'Los resultados de Business y First en tiempo real están disponibles en <span translate="no">Pet Desk Pro</span>. Visite la página de <span translate="no">Pet Desk Pro</span> para acceder.', cta: 'Descubrir <span translate="no">Pet Desk Pro</span>', back: 'Volver a Economy (gratis)', h: ['Aerolínea', 'Cabina / bodega', 'Billete ida y vuelta', 'Suplemento', 'Total'] },
    it: { msg: 'I risultati Business e First in tempo reale sono disponibili in <span translate="no">Pet Desk Pro</span>. Visiti la pagina <span translate="no">Pet Desk Pro</span> per accedervi.', cta: 'Scopri <span translate="no">Pet Desk Pro</span>', back: 'Torna a Economy (gratuito)', h: ['Compagnia', 'Cabina / stiva', 'Biglietto A/R', 'Supplemento', 'Totale'] },
    ja: { msg: 'ビジネス・ファーストクラスのリアルタイム結果は<span translate="no">Pet Desk Pro</span>でご利用いただけます。<span translate="no">Pet Desk Pro</span>のページからアクセスしてください。', cta: '<span translate="no">Pet Desk Pro</span>を見る', back: 'Economy（無料）に戻る', h: ['航空会社', '機内持ち込み／貨物室', '往復航空券', '追加料金', '合計'] },
    ko: {"msg": "비즈니스석 및 퍼스트 클래스 실시간 결과는 <span translate=\"no\">Pet Desk Pro</span>에서 확인하실 수 있습니다. <span translate=\"no\">Pet Desk Pro</span> 페이지에서 이용 권한을 활성화해 주십시오.", "cta": "<span translate=\"no\">Pet Desk Pro</span> 자세히 보기", "back": "이코노미석(무료)으로 돌아가기", "h": ["항공사", "기내 / 화물칸", "왕복 항공권", "반려동물 요금", "합계"]}
  };
  var L = T[LANG] || T.en;
  var PRO_URL = (LANG === 'en' ? '' : '/' + LANG) + '/pro/';
  var saved = null, savedEco = false, pending = null, pay = null, deepDone = false, unhid = false;

  function state() { return window.PCC_PLANNER && window.PCC_PLANNER.state; }
  function budBox() { return d.getElementById('pl2-budget'); }
  function seg() { return d.getElementById('pl2-bud'); }
  function pendingCls() {
    var g = seg(); if (!g) return 'economy';
    var b = g.querySelector('button.is-on[data-v]') || g.querySelector('button[aria-pressed="true"][data-v]');
    return b ? b.getAttribute('data-v') : 'economy';
  }
  function badges() {
    var g = seg(); if (!g) return;
    ['business', 'first'].forEach(function (v) {
      var b = g.querySelector('button[data-v="' + v + '"]');
      if (b && !b.querySelector('.p16-pro-badge')) { var s = d.createElement('span'); s.className = 'p16-pro-badge'; s.setAttribute('translate', 'no'); s.textContent = 'Pro'; b.appendChild(s); }
    });
  }
  function sampleTable() {
    var h = L.h, rows = [['Airline A', '$—', '$—'], ['Airline B', '$—', '$—'], ['Airline C', '$—', '$—']];
    var s = '<div class="p16-sample"><table class="pcmp-t pcmp-rt p16-sample-t"><thead><tr>' + h.map(function (x) { return '<th scope="col">' + x + '</th>'; }).join('') + '</tr></thead><tbody>';
    rows.forEach(function (r, i) {
      s += '<tr class="pcmp-arow pcmp-c' + (i + 1) + '"><th scope="row">' + r[0] + '</th><td><span class="pcmp-mb">Cabin</span></td><td>' + r[1] + '</td><td>' + r[2] + '</td><td><b>$—</b></td></tr>';
    });
    return s + '</tbody></table></div>';
  }
  function hasTable(bud) { return !!(bud && bud.querySelector('.pcmp-rt, .pcmp-card, .pcmp-adding, .pcmp-safe, .pcmp-zero')); }
  function buildPay(cls) {
    var sec = budBox().closest('section') || budBox().parentNode;
    sec.classList.add('p16-host');
    var o = d.createElement('div');
    o.className = 'p16-pay'; o.id = 'p16-pay'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'false'); o.setAttribute('aria-labelledby', 'p16-pay-msg');
    o.innerHTML = '<div class="p16-pay-card">' +
      '<div class="p16-pay-logo" translate="no"><img src="/assets/img/logo-mark-header.png" width="40" height="31" alt=""> <b>Pet Desk <span>Pro</span></b></div>' +
      '<p class="p16-pay-msg" id="p16-pay-msg">' + L.msg + '</p>' +
      '<a class="p16-pay-cta" href="' + PRO_URL + '">' + L.cta + ' →</a>' +
      '<button type="button" class="p16-pay-back">' + L.back + '</button></div>';
    o.setAttribute('data-cls', cls);
    o.querySelector('.p16-pay-back').addEventListener('click', backToEconomy);
    sec.appendChild(o);
    return o;
  }
  function show(cls) {
    var bud = budBox(); if (!bud) return;
    if (!pay) {
      savedEco = hasTable(bud);
      saved = savedEco ? bud.innerHTML : null;
      if (!savedEco) bud.innerHTML = sampleTable();
    }
    bud.classList.add('p16-blur');
    bud.setAttribute('aria-hidden', 'true');
    if (pay) pay.remove();
    pay = buildPay(cls);
    var rc = d.getElementById('pcc2-res'); if (rc && rc.classList.contains('is-empty')) { rc.classList.remove('is-empty'); unhid = true; } /* deep link: results column visible for the paywall */
    d.documentElement.classList.add('p16-locked');
  }
  function hide() {
    var bud = budBox();
    if (pay) { pay.remove(); pay = null; }
    if (bud) {
      bud.classList.remove('p16-blur'); bud.removeAttribute('aria-hidden');
      if (saved !== null) bud.innerHTML = saved;
      else if (bud.querySelector('.p16-sample')) bud.innerHTML = '';
    }
    saved = null; savedEco = false; pending = null;
    if (unhid) { var rc2 = d.getElementById('pcc2-res'); if (rc2 && bud && !bud.querySelector('.pcmp-rt, .pcmp-card, .pcmp-adding, .pcmp-safe')) rc2.classList.add('is-empty'); unhid = false; }
    d.documentElement.classList.remove('p16-locked');
  }
  function backToEconomy() {
    var g = seg(), st = state();
    hide();
    if (st) st.cls = 'economy';
    var e = g && g.querySelector('button[data-v="economy"]');
    if (e) e.click(); /* planner seg handler sets st.cls = economy and re-renders (gated: result changes on « Calculate ») */
    if (g) [].forEach.call(g.querySelectorAll('button[data-v]'), function (x) { var on = x.getAttribute('data-v') === 'economy'; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    if (e) e.focus();
  }
  /* Capture phase: Business / First never reach the planner handlers -> no render, no fare request */
  d.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var b = t.closest('#pl2-bud button[data-v]');
    if (b) {
      var v = b.getAttribute('data-v');
      if (v === 'business' || v === 'first') {
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        var g = seg();
        [].forEach.call(g.querySelectorAll('button[data-v]'), function (x) { var on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        pending = v; show(v);
      } else if (v === 'economy' && pay) {
        hide();
      }
      return;
    }
    if (t.closest('#pcc2-calc') && (pending || pendingCls() !== 'economy')) {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      show(pending || pendingCls());
    }
  }, true);
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pay) backToEconomy(); });
  function init() {
    badges();
    var st = state();
    if (st && (st.cls === 'business' || st.cls === 'first')) { /* deep link ?class=business|first: lock, keep Economy state */
      pending = st.cls; var g = seg();
      [].forEach.call(g.querySelectorAll('button[data-v]'), function (x) { var on = x.getAttribute('data-v') === pending; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      st.cls = 'economy'; show(pending);
    }
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); }); else setTimeout(init, 0);
  /* data load is async: apply a ?class=business|first deep link once the planner state exists (still 0 fare call: guard in pcc-planner.js) */
  (function wait(n) { if (state() && app.classList.contains('is-ready')) { badges(); if (!pay && !deepDone) { deepDone = true; var st = state(); if (st.cls === 'business' || st.cls === 'first') { pending = st.cls; var g = seg(); [].forEach.call(g.querySelectorAll('button[data-v]'), function (x) { var on = x.getAttribute('data-v') === pending; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); }); st.cls = 'economy'; show(pending); } } return; } if (n < 200) setTimeout(function () { wait(n + 1); }, 50); })(0);
  window.addEventListener('load', badges);
})();
