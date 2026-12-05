/* Estimate rule for the client file (shared by the screen, the PDF and the tests).
   1) A recorded fare for the CHOSEN airline within +-3 days goes into the total (with its date and age).
   2) Otherwise the total is official fees only; the cheapest recorded fare on the route is shown outside the total.
   Another airline's fare never goes into the total. */
(function (root) {
  var NEAR = 3;
  function iataOf(f) {
    var m = /\(([A-Z0-9]{2})\)\s*$/.exec(String((f && f.airline) || ''));
    if (m) return m[1];
    var x = String((f && f.flight) || '').slice(0, 2).toUpperCase();
    return /^[A-Z0-9]{2}$/.test(x) ? x : '';
  }
  function nameOf(f) { return String((f && f.airline) || '').replace(/\s*\([A-Z0-9]{2}\)\s*$/, '').trim(); }
  function dist(f) { return Math.abs(f && f.near !== undefined ? f.near : 0); }
  function byNearThenPrice(a, b) { return dist(a) - dist(b) || a.price - b.price; }
  function byPriceThenNear(a, b) { return a.price - b.price || dist(a) - dist(b); }
  /* o: {officialSum, rows:[{airline,flight,price,near?,date,collected_at,source_url}], chosenIata, chosenName} */
  function estimate(o) {
    var rows = (o.rows || []).filter(function (f) { return f && typeof f.price === 'number' && f.price > 0 && dist(f) <= NEAR; });
    var off = o.officialSum || 0, ci = String(o.chosenIata || '').toUpperCase();
    var mine = ci ? rows.filter(function (f) { return iataOf(f) === ci; }).sort(byNearThenPrice)[0] : null;
    if (mine) return { mode: 'included', total: off + mine.price, fare: mine, officialSum: off };
    var cheap = rows.slice().sort(byPriceThenNear)[0];
    if (!cheap) return { mode: 'none', total: off, fare: null, officialSum: off };
    var n = iataOf(cheap) ? nameOf(cheap) : '';
    return { mode: 'other', total: off, fare: cheap, officialSum: off, otherName: n, chosenName: o.chosenName || '' };
  }
  var api = { estimate: estimate, iataOf: iataOf, NEAR_DAYS: NEAR };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.PPCEstimate = api;
})(typeof window !== 'undefined' ? window : this);
