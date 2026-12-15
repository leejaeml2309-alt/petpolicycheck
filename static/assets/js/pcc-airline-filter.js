/* pcc-airline-filter 20261215 · shared airline filters for PetPolicyCheck generators (planner, later Pet Desk).
   Marc's rules 15/12/2026:
   12:27 pet acceptance: show only airlines that accept pets in the cabin and/or in the hold or cargo. An airline that accepts
         pets in neither (service dogs aside) never appears (ZIPAIR, Peach).
         Cabin mode: hide airlines that refuse the cabin on THIS route, including banned zones (American: cabin only
         US / Canada / Mexico / Central America / Caribbean). Hold mode: hide airlines that refuse both hold and cargo.
         If the airline accepts the mode but the pet exceeds its weight limit, keep it visible with the reason and a tip.
         An airline whose acceptance is not verified goes to the collapsed "to check" row: never in the main list, never hidden.
   12:26 cabin class: Economy shows all; Business / First put only verified+accepted at the top, exclude verified refusals,
         and put not_published / non vérifié in the same collapsed row.
   Never returns "accepted" by default: missing data is "unverified". */
(function (w) {
  'use strict';
  var ALIAS = { 'tap-air-portugal': 'tap', 'tap': 'tap-air-portugal' };
  var AMERICAS = { US: 1, HI: 1, CA: 1, MX: 1 };
  /* Central America + Caribbean destination codes, if they are added to the planner later */
  ['GT', 'BZ', 'SV', 'HN', 'NI', 'CR', 'PA', 'CU', 'DO', 'PR', 'JM', 'BS', 'BB', 'TT', 'AW', 'KY', 'VI'].forEach(function (c) { AMERICAS[c] = 1; });

  function holdState(a) {
    if (!a) return 'unverified';
    var h = String(a.hold_text || '').trim();
    if (!h) return 'unverified';
    if (/^yes\b/i.test(h) || /travel in the hold/i.test(h)) return 'yes';
    if (/^no\b/i.test(h) || /does not (transport|allow|accept)/i.test(h) || /cabin only/i.test(h) || /not in (the )?(hold|baggage)/i.test(h)) return 'no';
    if (/cargo/i.test(h) && !/military|state department/i.test(h.replace(/Others:[^.]*Cargo[^.]*\./i, ''))) return 'cargo';
    if (/Others:[^.]*Cargo/i.test(h)) return 'cargo';           /* American: checked hold military only, cargo PetEmbark for others */
    if (/military|state department/i.test(h)) return 'no';      /* Delta, United: hold/cargo for military / State Dept only */
    return 'unverified';
  }
  function cabinState(slug, a, ctx) {
    if (ctx && ctx.route && ctx.route.cabin_into === false) return 'no';
    if (!a) return 'unverified';
    if (ctx && ctx.route && ctx.route.cabin_into === false) return 'no';
    if (a.cabin === 'no') return 'no';
    if (slug === 'american' && ctx) {
      var oc = ctx.originCountry === 'HI' ? 'US' : ctx.originCountry, dc = ctx.destCountry;
      if (!oc || !dc) return 'unverified';
      if (!AMERICAS[oc] || !AMERICAS[dc]) return 'no';
    }
    if (a.cabin === 'yes') return 'yes';
    return 'unverified';
  }
  function classEntry(cls, slug, cabinClass) {
    var C = cabinClass && (cabinClass.airlines || cabinClass);
    var A = C && (C[slug] || C[ALIAS[slug]]);
    var e = A && A[cls];
    if (!e || typeof e !== 'object') return { state: 'unverified' };
    var out = { src: e.source || A.source, checked: e.checked_at || A.checked_at, note: e.note || A.note || '' };
    if (e.status === 'verified' && e.value === 'accepted') out.state = 'yes';
    else if (e.status === 'verified' && e.value === 'not_accepted') out.state = 'no';
    else if (e.status === 'verified' && e.value === 'no_such_cabin') out.state = 'nocabin';
    else if (e.status === 'not_published') out.state = 'not_published';
    else out.state = 'unverified';
    return out;
  }
  /* ctx: {mode:'cabin'|'hold', cls:'economy'|'business'|'first', airline, fee, route, originCountry, destCountry, totalKg, cabinClass}
     returns {bucket:'main'|'collapsed'|'hidden', why, over:null|{limit,total,tip:'hold'|'cabin'|null}, cabin, hold, cls} */
  function classify(slug, ctx) {
    var a = ctx.airline, cab = cabinState(slug, a, ctx), hold = holdState(a);
    var r = { bucket: 'main', why: '', over: null, cabin: cab, hold: hold, cls: null };
    if (slug === 'zipair' || slug === 'peach' || (cab === 'no' && hold === 'no')) { r.bucket = 'hidden'; r.why = 'no_pets'; return r; }
    if (ctx.mode === 'hold') {
      if (hold === 'no') { r.bucket = 'hidden'; r.why = 'no_hold'; return r; }
      if (hold === 'unverified') { r.bucket = 'collapsed'; r.why = 'accept_unverified'; }
      var hm = ctx.fee && ctx.fee.hold_max_kg;
      if (r.bucket === 'main' && hm && ctx.totalKg > hm) r.over = { limit: hm, total: ctx.totalKg, tip: cab === 'yes' ? 'cabin' : null };
    } else {
      if (cab === 'no') { r.bucket = 'hidden'; r.why = 'no_cabin_route'; return r; }
      if (cab === 'unverified') { r.bucket = 'collapsed'; r.why = 'accept_unverified'; }
      if (r.bucket === 'main' && a && (a.weight_mode === 'max' || a.weight_mode === 'varies') && a.weight_kg && ctx.totalKg > a.weight_kg) {
        r.over = { limit: a.weight_kg, total: ctx.totalKg, tip: (hold === 'yes' || hold === 'cargo') ? 'hold' : null };
      }
      if (ctx.cls === 'business' || ctx.cls === 'first') {
        var ce = classEntry(ctx.cls, slug, ctx.cabinClass);
        r.cls = ce;
        if (ce.state === 'no' || ce.state === 'nocabin') { r.bucket = 'hidden'; r.why = 'class_refused'; return r; }
        if (ce.state !== 'yes' && r.bucket === 'main') { r.bucket = 'collapsed'; r.why = 'class_unspecified'; }
      }
    }
    return r;
  }
  w.PCCAirlineFilter = { classify: classify, cabinState: cabinState, holdState: holdState, classEntry: classEntry };
})(window);
