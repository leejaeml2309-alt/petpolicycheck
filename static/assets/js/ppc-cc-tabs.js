/* PCC 2.0 · /crate-calculator/ tabs: "Calculate crate size" (default) | "I already have a carrier" (URL hash #have-carrier,
   the former /fit/ checker). 2026-12-03. No element carries id="have-carrier", so the hash never scrolls the page past the tabs. */
(function () {
  'use strict';
  var tabs = [].slice.call(document.querySelectorAll('.cc-tabs [role="tab"]'));
  if (!tabs.length) return;
  var panes = { calc: document.getElementById('cc-pane-calc'), have: document.getElementById('cc-pane-have') };
  var only = [].slice.call(document.querySelectorAll('.cc-calc-only'));
  function show(which, write) {
    var h = which === 'have';
    tabs.forEach(function (b) {
      var on = b.getAttribute('data-tab') === which;
      b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1;
    });
    if (panes.calc) panes.calc.hidden = h;
    if (panes.have) panes.have.hidden = !h;
    only.forEach(function (e) { e.hidden = h; });
    if (write) { try { history.replaceState(null, '', location.pathname + location.search + (h ? '#have-carrier' : '')); } catch (e) {} }
    try { window.dispatchEvent(new Event('resize')); } catch (e) {}
  }
  tabs.forEach(function (b, i) {
    b.addEventListener('click', function () { show(b.getAttribute('data-tab'), true); });
    b.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); n.click(); e.preventDefault();
    });
  });
  function fromHash() { show(location.hash === '#have-carrier' ? 'have' : 'calc', false); }
  window.addEventListener('hashchange', fromHash);
  fromHash();
})();
