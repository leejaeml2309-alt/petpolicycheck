/* pcc-status 20261215 · shared display status for PetPolicyCheck tools (planner, crate calc, comparator, titer, Pet Desk).
   A value {verified:false, status:"not_published"} (or sources.<field>.status === "not_published") shows a sober grey
   label "not published by ..." instead of "not verified". verified:false without that status stays "not verified".
   Labels: /workspace source not-published-labels.json (PCC Manager, 15/12/2026). Style: one class .pcc-status-np (pcc-status.css). */
(function (w) {
  'use strict';
  var LABELS = {
    airline: {
      en: 'Not published by airline, check before booking',
      es: 'No publicado por la aerolínea; consulte antes de reservar',
      fr: 'Non publié par la compagnie, à vérifier avant de réserver',
      de: 'Von der Airline nicht veröffentlicht, vor der Buchung prüfen',
      it: 'Non pubblicato dalla compagnia aerea, verifichi prima di prenotare',
      ja: '航空会社による公表なし。予約前にご確認ください'
    },
    authority: {
      en: 'Not published by official authority, check before travel',
      es: 'No publicado por la autoridad oficial; consulte antes de viajar',
      fr: "Non publié par l'autorité officielle, à vérifier avant de voyager",
      de: 'Von der zuständigen Behörde nicht veröffentlicht, vor der Reise prüfen',
      it: "Non pubblicato dall'autorità ufficiale, verifichi prima di partire",
      ja: '公式当局による公表なし。渡航前にご確認ください'
    }
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* status of a value: its own `status`, else sources[field].status (crate calc / comparator format) */
  function statusOf(f, sources, field) {
    if (f && typeof f === 'object' && typeof f.status === 'string') return f.status;
    if (sources && field && sources[field] && typeof sources[field] === 'object' && typeof sources[field].status === 'string') return sources[field].status;
    return null;
  }
  /* 'verified' | 'not_published' | 'unverified' */
  function state(f, sources, field) {
    if (f && typeof f === 'object' && f.verified === true && f.value !== null && f.value !== undefined) return 'verified';
    if (f && typeof f === 'object' && f.verified === true && !('value' in f)) return 'verified';
    return statusOf(f, sources, field) === 'not_published' ? 'not_published' : 'unverified';
  }
  function isNotPublished(f, sources, field) { return state(f, sources, field) === 'not_published'; }
  function label(kind, lang) {
    var k = LABELS[kind] ? kind : 'authority';
    return LABELS[k][lang] || LABELS[k].en;
  }
  /* the one shared template: <span class="pcc-status-np" data-kind="...">label</span> */
  function badge(kind, lang) {
    var k = LABELS[kind] ? kind : 'authority';
    return '<span class="pcc-status-np" data-kind="' + k + '">' + esc(label(k, lang)) + '</span>';
  }
  /* official source kept as a link for not_published values */
  function source(f, sources, field) {
    var s = f && typeof f === 'object' ? f.source : null;
    if (!s && sources && field && sources[field]) s = typeof sources[field] === 'string' ? sources[field] : sources[field].source || sources[field].url;
    return typeof s === 'string' && /^https?:\/\//.test(s) ? s : null;
  }
  w.PCCStatus = { LABELS: LABELS, statusOf: statusOf, state: state, isNotPublished: isNotPublished, label: label, badge: badge, source: source };
})(window);
