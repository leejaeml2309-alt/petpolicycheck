/* PCC 2.0 · fills the /pet-travel-cost/ planner CTA fee chips from the shared /assets/data/pcc-fees-rules.json
   (same file /planner/ uses). Static figures stay in the HTML as a no-JS fallback. 3 Dec 2026. */
(function () {
  'use strict';
  var box = document.querySelector('.pfc[data-pfc-lang]');
  if (!box || !window.fetch) return;
  var free = box.getAttribute('data-pfc-free') || 'Free';
  function usd(v) { return '$' + Number(v).toLocaleString('en-US'); }
  function rng(a, b) { return a === b ? usd(a) : usd(a) + '\u2013' + usd(b); }
  function set(k, txt) { var el = box.querySelector('[data-pfc="' + k + '"]'); if (el && txt) el.textContent = txt; }
  fetch('/assets/data/pcc-fees-rules.json?v=20270101jetblue3', { credentials: 'same-origin' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d || !d.official) return;
      var o = d.official, f = d.field || {};
      var ap = [o.aphis_endorsement_no_tests_usd, o.aphis_endorsement_7plus_tests_usd];
      if (ap[0] != null && ap[1] != null) set('aphis', rng(ap[0], ap[1]));
      if (o.favn_lab_only_mu_vmdl_usd != null) set('favn', usd(o.favn_lab_only_mu_vmdl_usd));
      if (o.cdc_dog_import_form_usd != null) set('cdc', o.cdc_dog_import_form_usd === 0 ? free : usd(o.cdc_dog_import_form_usd));
      var v = f.clinic_health_certificate_usd;
      if (v && v.length === 2) set('vet', rng(v[0], v[1]));
    })
    .catch(function () {});
})();
