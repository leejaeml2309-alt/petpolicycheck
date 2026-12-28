/* PCC Lot 1A — Progressive helper for homepage dated-journey filter & accordion deep-links (2026-12-29) */
(function(){
  function openHashAccordion(){
    var id = (location.hash || '').replace(/^#/, '');
    if (!id) return;
    var el = document.getElementById(id);
    if (!el) return;
    var d = el.closest('details.pcc-acc') || el.querySelector('details.pcc-acc');
    if (d && !d.open) d.open = true;
  }
  function initTimeline(){
    var root = document.querySelector('[data-pcc-timeline]');
    if (!root) return;
    var pills = root.querySelectorAll('.pcc-timeline__pill');
    var steps = root.querySelectorAll('.pcc-timeline__step');
    pills.forEach(function(btn){
      btn.addEventListener('click', function(){
        var target = btn.getAttribute('data-filter') || 'all';
        pills.forEach(function(b){
          var on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        steps.forEach(function(st){
          var k = st.getAttribute('data-step');
          var match = target === 'all' || k === target;
          st.classList.toggle('is-hl', target !== 'all' && match);
          st.classList.toggle('is-dim', target !== 'all' && !match);
        });
      });
    });
  }
  function boot(){
    openHashAccordion();
    initTimeline();
  }
  window.addEventListener('hashchange', openHashAccordion);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
