/* Shared price format of the public planner and Pet Desk Pro. */
(function (w) {
  'use strict';
  var LOCS = { en: 'en-US', fr: 'fr-FR', de: 'de-DE', es: 'es-ES', it: 'it-IT', ja: 'ja-JP', ko: 'ko-KR' };
  var cache = {};
  w.PCCPriceFormat = function (n, lang, currency) {
    var loc = LOCS[lang] || 'en-US', cur = currency || 'USD', key = loc + '|' + cur;
    try {
      if (!cache[key]) cache[key] = new Intl.NumberFormat(loc, { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
      return cache[key].format(Math.round(n));
    } catch (e) { return Math.round(n) + ' ' + cur; }
  };
})(window);
