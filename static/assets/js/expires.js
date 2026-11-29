/* expires.js 20261129exp1 - Marc's rule (29/11/2026): an expired news item or event is never shown.
   Any element with data-expires="YYYY-MM-DD" (the last day it may be shown) is removed from the page
   once that date has passed in Korea (KST, UTC+9). The nightly GitHub Action then deletes it from the
   HTML, the sitemap and the search index; this script only covers the hours in between.
   A page with <meta name="content-expires" content="YYYY-MM-DD"> that has passed gets robots noindex. */
(function () {
  function kstToday() {
    return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  }
  var ISO = /^\d{4}-\d{2}-\d{2}$/;
  function run() {
    var today = kstToday();
    var meta = document.querySelector('meta[name="content-expires"]');
    if (meta && ISO.test(meta.content) && meta.content < today && !document.querySelector('meta[name="robots"][content*="noindex"]')) {
      var r = document.createElement('meta');
      r.name = 'robots';
      r.content = 'noindex';
      document.head.appendChild(r);
    }
    var els = document.querySelectorAll('[data-expires]');
    for (var i = 0; i < els.length; i++) {
      var v = (els[i].getAttribute('data-expires') || '').trim();
      if (ISO.test(v) && v < today && els[i].parentNode) els[i].parentNode.removeChild(els[i]);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
