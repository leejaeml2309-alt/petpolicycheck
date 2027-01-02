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
    /* 15/12/2026 cible 2 point 5: British Airways pets travel in the hold only through partners (PetAir UK from the UK, IAG Cargo to the UK), not as checked baggage.
       https://www.britishairways.com/content/information/travel-assistance/travelling-with-pets (read 2026-12-15) */
    if (a.slug === 'british-airways') return 'cargo';
    var h = String(a.hold_text || '').trim();
    if (!h) return 'unverified';
    /* 01/01/2027: hold simply not described by the airline (Eurowings) = not verified, not « Cargo / partner only ». */
    if (/not described|not specified|no information/i.test(h) && !/^yes\b/i.test(h)) return 'unverified';
    if (/^yes\b/i.test(h) || /travel in the hold/i.test(h)) return 'yes';
    /* 01/01/2027 16:14-16:23 (Marc): KLM « Hold up to 75 kg … », SWISS « … go in the hold », Air India « Checked baggage (AVIH) »
       do carry pets in the hold; a later mention of cargo (exceptions) must not turn the label into « Cargo / partner only ». */
    if (/^(hold|checked baggage|checked hold)\b/i.test(h) || /\b(go|goes|travel|travels|carried)\s+in\s+the\s+(hold|baggage)/i.test(h)) return 'yes';
    if (/^no\b/i.test(h) || /does not (transport|allow|accept)/i.test(h) || /cabin only/i.test(h) || /not in (the )?(hold|baggage)/i.test(h)) return 'no';
    /* American: checked hold for military / State Dept only, cargo for everyone else -> no accompanied hold for the public. */
    if (a.slug === 'american' && /military|state department/i.test(h)) return 'no';
    if (/cargo/i.test(h) && !/military|state department/i.test(h.replace(/Others:[^.]*Cargo[^.]*\./i, ''))) return 'cargo';
    if (/Others:[^.]*Cargo/i.test(h)) return 'cargo';           /* American: checked hold military only, cargo PetEmbark for others */
    if (/military|state department/i.test(h)) return 'no';      /* Delta, United: hold/cargo for military / State Dept only */
    return 'unverified';
  }
  function cabinState(slug, a, ctx) {
    if (ctx && ctx.route && ctx.route.cabin_into === false) return 'no';
    if (slug === 'ana') return 'no';
    if (!a) return 'unverified';
    if (ctx && ctx.route && ctx.route.cabin_into === false) return 'no';
    if (a.cabin === 'no') return 'no';
    /* ANA: pets travel in the hold on both international and Japan domestic flights. */
    if (slug === 'ana') return 'no';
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
    var out = { src: e.source || A.source, checked: e.checked_at || A.checked_at, note: publicNote(e, A) };
    if (e.status === 'verified' && e.value === 'accepted') out.state = 'yes';
    else if (e.status === 'verified' && e.value === 'not_accepted') out.state = 'no';
    else if (e.status === 'verified' && e.value === 'no_such_cabin') out.state = 'nocabin';
    else if (e.status === 'verified' && e.value === 'restricted') out.state = 'restricted';
    else if (e.status === 'not_published') out.state = 'not_published';
    else out.state = 'unverified';
    return out;
  }
  /* ctx: {mode:'cabin'|'hold', cls:'economy'|'business'|'first', airline, fee, route, originCountry, destCountry, totalKg, cabinClass}
     returns {bucket:'main'|'collapsed'|'hidden', why, over:null|{limit,total,tip:'hold'|'cabin'|null}, cabin, hold, cls} */
  function classify(slug, ctx) {
    var a = ctx.airline, cab = cabinState(slug, a, ctx), hold = holdState(a);
    var r = { bucket: 'main', why: '', over: null, cabin: cab, hold: hold, cls: null };
    if (unavailable(slug)) { r.bucket = 'unavailable'; r.why = 'pet_service_unavailable'; return r; }
    if (slug === 'zipair' || slug === 'peach' || (cab === 'no' && hold === 'no')) { r.bucket = 'hidden'; r.why = 'no_pets'; return r; }
    var zb = ctx.zones ? zoneBan(slug, ctx, ctx.zones) : null;
    r.zoneBan = zb;
    if (zb && zb.all) { r.bucket = 'hidden'; r.why = 'zone_pets_banned'; return r; }
    if (zb && ctx.mode !== 'hold' && zb.cabin && cab !== 'no') { cab = 'no'; r.cabin = 'no'; }
    if (zb && ctx.mode === 'hold' && zb.hold && hold !== 'no') { hold = 'no'; r.hold = 'no'; }
    if (ctx.mode === 'hold') {
      if (hold === 'no') { r.bucket = 'hidden'; r.why = 'no_hold'; return r; }
      if (hold === 'unverified') { r.bucket = 'collapsed'; r.why = 'accept_unverified'; }
      var hm = ctx.fee && ctx.fee.hold_max_kg;
      if (r.bucket === 'main' && hm && ctx.totalKg > hm) r.over = { limit: hm, total: ctx.totalKg, tip: cab === 'yes' ? 'cabin' : null };
    } else {
      if (cab === 'no') { r.bucket = 'hidden'; r.why = 'no_cabin_route'; return r; }
      if (cab === 'unverified') { r.bucket = 'collapsed'; r.why = 'accept_unverified'; }
      if (zb && zb.check && cab === 'yes' && r.bucket === 'main') { r.bucket = 'collapsed'; r.why = 'zone_check'; }
      if (r.bucket === 'main' && a && (a.weight_mode === 'max' || a.weight_mode === 'varies') && a.weight_kg && ctx.totalKg > a.weight_kg) {
        r.over = { limit: a.weight_kg, total: ctx.totalKg, tip: (hold === 'yes' || hold === 'cargo') ? 'hold' : null };
      }
      if (ctx.cls === 'business' || ctx.cls === 'first') {
        var ce = classEntry(ctx.cls, slug, ctx.cabinClass);
        r.cls = ce;
        if (ce.state === 'no' || ce.state === 'nocabin') { r.bucket = 'hidden'; r.why = 'class_refused'; return r; }
        if (ce.state !== 'yes' && ce.state !== 'restricted' && r.bucket === 'main') { r.bucket = 'collapsed'; r.why = 'class_unspecified'; }
      }
    }
    return r;
  }
  /* ================= lot7 airline-zones (fees by zone, banned zones) · shared by planner and Desk ================= */
  var EUR = { FR: 1, DE: 1, IT: 1, ES: 1, GB: 1, IE: 1, NL: 1, BE: 1, PT: 1, AT: 1, CH: 1, PL: 1, SE: 1, DK: 1, NO: 1, FI: 1, GR: 1 };
  var AMER = { US: 1, HI: 1, CA: 1, MX: 1 };
  var NAM = { US: 1, CA: 1 };
  var ASIA = { JP: 1, KR: 1, PH: 1, TH: 1, IN: 1 };
  var MEAF = { AE: 1, SA: 1, QA: 1, IL: 1, JO: 1, EG: 1, ZA: 1, MA: 1, KE: 1, OM: 1, BH: 1, KW: 1, NZ: 1 };
  var KE_MED = { TH: 1, PH: 1, SG: 1, MY: 1, VN: 1, ID: 1, IN: 1, KH: 1, MM: 1, LA: 1 };
  function ends(o, d, A, B) { return (A[o] && B[d]) || (A[d] && B[o]); }
  function hiAirport(iata) { return ['HNL', 'OGG', 'KOA', 'LIH', 'ITO'].indexOf(iata) > -1; }
  function isHI(cc, iata) { return cc === 'HI' || hiAirport(iata); }
  /* returns list of zone labels (lowercase) that match, most specific first; null = cannot decide */
  var ZONE_RULES = {
    'aeromexico': function (o, d) { return o === 'MX' && d === 'MX' ? ['domestic, low season'] : ['international, low season']; },
    'air-canada': function (o, d) { return (NAM[o] && NAM[d] && !(o === 'US' && d === 'US')) ? ['within canada and canada/u.s.'] : ['international']; },
    'air-france': function (o, d) {
      if (NAM[o] && EUR[d] || NAM[d] && EUR[o]) return ['between the united states/canada and europe'];
      if (NAM[o] || NAM[d]) return ['between the united states/canada and the rest of the world'];
      if (EUR[o] && EUR[d]) return ['flights within europe'];
      return ['other flights'];
    },
    'alaska': function (o, d, c) { return isHI(o, c.from) && isHI(d, c.toIata) ? ['wholly within the state of hawaii'] : ['all routes where cabin pets are allowed']; },
    'hawaiian': function (o, d, c) { return isHI(o, c.from) && isHI(d, c.toIata) ? ['wholly within the state of hawaii'] : ['all routes where cabin pets are allowed']; },
    'american': function (o, d) { return AMER[o] && AMER[d] ? ['within and between the united states and canada, mexico'] : null; },
    'ana': function (o, d, c) {
      c = c || {};
      if (o === 'JP' && d === 'JP') {
        var a = c.from, b = c.toIata;
        var reduced = ["HND-HAC", "FUK-TSJ", "FUK-FUJ", "FUK-KMI", "NGS-TSJ", "NGS-IKI", "NGS-FUJ", "OKA-MMY", "OKA-ISG", "OKA-OKE", "OKA-ASJ", "KOJ-TNE", "KOJ-KUM", "KOJ-KKX", "KOJ-OKE", "KOJ-RNJ", "KOJ-ASJ", "KOJ-TKN", "ASJ-KKX", "ASJ-TKN", "ASJ-RNJ", "TKN-OKE", "KMJ-AXJ", "MMY-ISG"], hokkaido = 'CTS OKD AKJ MMB WKJ OBO HKD KUH SHB'.split(' ');
        if (a && b && (reduced.indexOf(a + '-' + b) > -1 || reduced.indexOf(b + '-' + a) > -1 || (hokkaido.indexOf(a) > -1 && hokkaido.indexOf(b) > -1))) return ['japan domestic reduced'];
        return ['japan domestic standard'];
      }
      var areas = {"1":"US HI CA MX BR CO CR AR BO CL EC GY PE PY SR UY VE GT BZ HN NI PA SV BS BB CU DM DO GD HT JM KN LC VC TT AG","2":"AE AT BE CH DE ES FR GB GR IE IT MA NL PT TR ZA SA QA IL JO EG KE OM BH KW AD AL BA BG BY CY CZ DK EE FI FO HR HU IS LI LT LU LV MC MD ME MK MT NO PL RO RS SE SI SK SM UA XK DZ AO BF BI BJ BW CD CF CG CI CM CV DJ ER ET GA GH GM GN GQ GW LR LS LY MG ML MR MU MW MZ NA NE NG RW SC SD SL SN SO SS SZ TD TG TN TZ UG ZM ZW YE IQ IR LB PS SY","3":"AU HK IN JP KR NZ PH SG TH TW MY VN ID KH MM LA CN BD BT BN MV NP LK PK AF KZ KG TJ TM UZ MN FJ PG NC PF WS TO VU SB NU"};
      var find = function (cc) { for (var k in areas) if ((' ' + areas[k] + ' ').indexOf(' ' + cc + ' ') > -1) return k; return null; };
      var ao = find(o), ad = find(d);
      if (!ao || !ad) return null;
      return ao === ad ? ['within one area'] : ['across two areas'];
    },
    'avelo': function (o, d) { return o === d && o === 'US' ? ['domestic flights'] : null; },
    'delta': function (o, d) { return (o === 'US' || o === 'HI' || o === 'CA') && (d === 'US' || d === 'HI' || d === 'CA') ? ['u.s./canada/puerto rico'] : ['international']; },
    'jetblue': function () { return ['routes where jetblue accepts pets']; },
    'porter': function () { return ['all routes where pets are accepted']; },
    'united': function () { return ['all routes where pets are allowed']; },
    'korean-air': function (o, d) { var other = o === 'KR' ? d : (d === 'KR' ? o : null); if (other === 'JP') return ['short-haul']; if (other && (AMER[other] || EUR[other] || other === 'AU')) return ['long-haul']; if (other && ASIA[other]) return ['medium-haul'];
      /* 01/01/2027 16:02 (Marc): connection via ICN between two non-Korean countries (e.g. US -> MNL): Korean Air charges by haul from Korea.
         Americas / Europe / Middle East / Africa / Oceania on either end = long-haul (USD 300); Asia-Asia = medium-haul only if both ends are in that zone list. */
      if (!other && o !== 'KR' && d !== 'KR') { if (AMER[o] || AMER[d] || EUR[o] || EUR[d] || o === 'AU' || d === 'AU' || MEAF[o] || MEAF[d]) return ['long-haul']; if (KE_MED[o] && KE_MED[d]) return ['medium-haul']; }
      return null; },
    'lufthansa': function (o, d) { if (o === d) return ['domestic']; if (EUR[o] && EUR[d]) return ['europe']; if (ends(o, d, EUR, NAM) || ends(o, d, EUR, { AU: 1, JP: 1 }) || (EUR[o] || EUR[d])) return ['intercontinental long haul']; return null; },
    'southwest': function (o, d, c) { if (isHI(o, c.from) && isHI(d, c.toIata)) return ['between hawaiian islands']; if ((o === 'US' || o === 'HI') && (d === 'US' || d === 'HI')) return ['u.s. mainland']; return null; },
    'klm': function () { return ['all routes (range only)']; },
    'eurowings': function () { return ['depending on the route']; },
    'breeze': function (o, d) { return o === 'US' && d === 'US' ? ['domestic flights'] : null; },
    'copa': function (o, d) { return o === d ? ['domestic flights'] : ['international flights']; },
    'aegean': function (o, d) { return o === d ? ['domestic flights'] : ['international flights']; },
    'air-europa': function (o, d) { if (ends(o, d, { ES: 1 }, NAM)) return ['long-haul (miami']; if (EUR[o] && EUR[d]) return ['canary islands, europe, africa']; return null; },
    'austrian': function (o, d) { if (o === d) return ['domestic flights within austria']; if (EUR[o] && EUR[d]) return ['europe']; if (ends(o, d, EUR, { US: 1, CA: 1 })) return ['intercontinental long haul: between europe and chicago']; if (EUR[o] || EUR[d]) return null; return null; },
    'brussels-airlines': function (o, d) { if (EUR[o] && EUR[d]) return ['within europe']; if (ends(o, d, EUR, NAM)) return ['united states (east coast)']; return null; },
    'finnair': function (o, d) { if (EUR[o] && EUR[d]) return ['within europe']; if (EUR[o] || EUR[d]) return ['intercontinental (including middle east']; return null; },
    'iberia': function (o, d) { if (o === 'ES' && d === 'ES') return ['spain (except canary islands)']; if (EUR[o] && EUR[d]) return ['canary islands, europe, north africa']; if (AMER[o] || AMER[d] || ASIA[o] || ASIA[d]) return ['america, asia and qatar']; return null; },
    'sas': function (o, d) { if (o === d) return ['domestic']; if (EUR[o] && EUR[d]) return ['scandinavia, europe and middle east']; if (ends(o, d, EUR, NAM) || ends(o, d, EUR, ASIA)) return ['asia, canada and us']; return null; },
    'swiss': function (o, d) { if (o === d) return ['within switzerland']; if (EUR[o] && EUR[d]) return ['europe']; if (EUR[o] || EUR[d]) return ['long-haul intercontinental']; return null; },
    'ita-airways': function (o, d, c) {
      if (o === 'IT' && d === 'IT') return ['domestic flights'];
      var us = o === 'US' || o === 'HI' ? c.from : (d === 'US' ? c.toIata : null);
      if ((o === 'US' || o === 'HI' || d === 'US') && us) {
        if (['MIA', 'BOS', 'JFK', 'EWR', 'LGA', 'IAD', 'DCA', 'ORD', 'YYZ'].indexOf(us) > -1) return ['miami, boston, delhi'];
        if (['LAX', 'IAH', 'HOU', 'SFO'].indexOf(us) > -1) return ['los angeles, houston'];
        return null;
      }
      if (d === 'CA' || o === 'CA') return ['miami, boston, delhi'];
      if (EUR[o] && EUR[d]) return ['to/from europe'];
      if (d === 'JP' || o === 'JP' || d === 'TH' || o === 'TH') return ['los angeles, houston'];
      if (d === 'IN' || o === 'IN') return ['miami, boston, delhi'];
      return null;
    },
    'air-transat': function (o, d) { if (d === 'US' || (o === 'US' && d === 'CA')) return ['to the usa']; if (o === 'CA' && d === 'CA') return ['within canada']; if (EUR[d] || EUR[o]) return ['europe and africa']; return null; },
    'asiana': function (o, d) { if (o === 'KR' && d === 'KR') return ['domestic']; var other = o === 'KR' ? d : o; if (other === 'JP') return ['korea round-trip japan']; if (AMER[other] || EUR[other] || other === 'AU') return ['u.s. routes/europe/oceania']; return null; },
    'air-premia': function (o, d) { if (o !== 'KR') return null; if (d === 'JP') return ['departures from korea: northeast asia']; if (d === 'TH' || d === 'PH') return ['departures from korea: southeast asia']; if (d === 'US' || d === 'HI') return ['departures from korea: us']; return null; },
    'jeju-air': function (o, d) { if (o === d) return ['domestic']; var other = o === 'KR' ? d : o; if (other === 'JP') return ['international: japan, china']; if (other === 'TH' || other === 'PH') return ['international: southeast asia']; return null; },
    'tway': function (o, d) { if (o === d) return ['domestic']; var other = o === 'KR' ? d : o; if (other === 'JP') return ['international: japan/china short-haul']; if (other === 'TH' || other === 'PH') return ['international: southeast asia/guam/saipan']; return null; },
    'frontier': function (o, d) { return o === 'US' && d === 'US' ? ['flights within the u.s.'] : null; },
    'sun-country': function () { return ['all routes', 'domestic flights where pets are accepted']; },
    'viva-aerobus': function () { return ['all routes']; },
    'volaris': function () { return ['all routes']; },
    'westjet': function (o, d) { return (NAM[o] && NAM[d]) ? ['flights within canada and the u.s.'] : ['flights outside of canada and the u.s.']; },
    'british-airways': function () { return ['all routes']; },
    'jal': function () { return ['all routes']; },
    'virgin-atlantic': function () { return ['all routes']; },
    'latam': function (o, d, c) {
      var SA = { BR: 1, CL: 1, CO: 1, EC: 1, PE: 1, AR: 1, UY: 1, PY: 1, BO: 1, VE: 1 };
      if (o === 'BR' && d === 'BR') return ['within brazil'];
      if (o === 'CL' && d === 'CL') return ['within chile'];
      if (o === 'CO' && d === 'CO') return ['within colombia'];
      if (o === 'EC' && d === 'EC') return ['within ecuador'];
      if (o === 'PE' && d === 'PE') return ['within peru'];
      if ((SA[o] && (NAM[d] || EUR[d])) || (SA[d] && (NAM[o] || EUR[o]))) return ['long-haul flights'];
      if ((SA[o] && SA[d]) || (c.from === 'MIA' && c.toIata === 'PUJ') || (c.from === 'PUJ' && c.toIata === 'MIA')) return ['regional flights'];
      if ((SA[o] || SA[d]) && (AMER[o] || AMER[d])) return ['regional flights'];
      if (o === 'MX' || d === 'MX') return c.from === 'CUN' || c.toIata === 'CUN' ? ['regional flights'] : null;
      return null;
    },
    'lot': function () { return ['all routes', 'depending on the flight']; },
    'turkish': function (o, d) {
      if (o === 'TR' && d === 'TR') return ['turkey domestic', 'all international'];
      if (o === 'TR' && EUR[d]) return ['istanbul to europe', 'all international'];
      if (o === 'TR' && (d === 'US' || d === 'HI')) return ['istanbul to usa', 'all international'];
      if (o === 'TR' && ASIA[d]) return ['istanbul to asia', 'all international'];
      if ((o === 'US' || o === 'HI') && d === 'TR') return ['usa to istanbul', 'all international'];
      if ((o === 'US' || o === 'HI') && EUR[d]) return ['usa to europe via istanbul', 'all international'];
      return ['other international routes', 'all international'];
    },
    'qatar': function (o, d) { return null; },
    'condor': function (o, d) {
      var Z = [['zone 2:', ['EG','GR','MA','TR','CY']], ['zone 3:', ['AG','BB','CN','DO','GD','JM','KE','MX','PA','TZ','TH','TT']], ['zone 4:', ['MV','MU','SC','ZA']], ['zone 5:', ['CA','US','HI']], ['zone 6:', ['AM','LB','IQ']], ['zone 7:', ['AE']]];
      for (var i = 0; i < Z.length; i++) if (Z[i][1].indexOf(d) > -1 || Z[i][1].indexOf(o) > -1) return [Z[i][0]];
      if (EUR[d] || d === 'PT') return ['flight zone 1'];
      return null;
    },
    'tap': function (o, d) { if (o === d) return ['domestic flights (portugal)']; if (EUR[o] && EUR[d]) return ['europe, morocco, tunisia']; return ['intercontinental flights']; },
    /* 02/01/2027: zone rules for 7 previously-verified airlines + 11 newly-verified + 8 explicit not_published */
    'air-china': function () { return ['all']; },
    'air-india': function (o, d) {
      if (o === 'IN' && d === 'IN') return ['domestic india'];
      if (o === 'IL' || d === 'IL') return ['israel'];
      if (o === 'AE' || d === 'SG') return ['uae (departing uae) & singapore'];
      return ['international (saarc'];
    },
    'avianca': function (o, d) { return (AMER[o] && AMER[d]) ? ['north/central america & caribbean'] : null; },
    'el-al': function (o, d) { if (NAM[o] || NAM[d] || ASIA[o] || ASIA[d]) return ['north america / far east']; return ['europe / middle east']; },
    'philippine-airlines': function (o, d) { return (o === 'PH' && d === 'PH') ? ['domestic philippines'] : null; },
    'transavia': function (o, d) { return (EUR[o] || EUR[d]) ? ['europe'] : null; },
    'vietnam-airlines': function (o, d) { return (AMER[o] || AMER[d] || o === 'AU' || d === 'AU' || o === 'RU' || d === 'RU') ? ['zone d'] : null; },
    'airbaltic': function () { return ['all routes']; },
    'croatia-airlines': function (o, d) { if (o === 'HR' && d === 'HR') return ['domestic flights']; if (EUR[o] && EUR[d]) return ['international flights (within europe)']; return ['international flights (outside europe)']; },
    'norwegian': function () { return ['all routes (online)']; },
    'gol': function (o, d) {
      var SA = { BR: 1, CL: 1, CO: 1, EC: 1, PE: 1, AR: 1, UY: 1, PY: 1, BO: 1, VE: 1 };
      if (o === 'BR' && d === 'BR') return ['domestic brazil'];
      if (SA[o] && SA[d]) return ['south america'];
      return ['other international'];
    },
    'wingo': function (o, d) { return (o === 'CO' && d === 'CO') ? ['domestic colombia'] : ['international']; },
    'air-tahiti-nui': function (o, d) {
      if ((o === 'FR' && d === 'US') || (o === 'US' && d === 'FR')) return ['paris – los angeles'];
      if ((o === 'PF' && d === 'US') || (o === 'US' && d === 'PF')) return ['papeete – los angeles'];
      if ((o === 'PF' && d === 'FR') || (o === 'FR' && d === 'PF')) return ['papeete – paris'];
      return null;
    },
    'ethiopian-airlines': function (o, d) { if (o === 'ET' && d === 'ET') return ['domestic ethiopia']; if (o === 'US' || d === 'US') return ['addis ababa – us points']; return ['international (online points)']; },
    'etihad-airways': function () { return ['all routes (economy)']; },
    'royal-air-maroc': function (o, d) { if (o === 'MA' && d === 'MA') return ['domestic morocco']; if ((o === 'MA' || d === 'MA') && (EUR[o] || EUR[d] || o === 'DZ' || d === 'DZ' || o === 'TN' || d === 'TN')) return ['europe / maghreb']; return ['africa / north america']; },
    'saudia': function (o, d) { return (o === 'US' || d === 'US' || o === 'CA' || d === 'CA') ? null : ['domestic and international']; },
    'virgin-australia': function (o, d) { return (o === 'AU' && d === 'AU') ? ['domestic australia'] : null; },
    'air-serbia': function () { return ['all routes']; },
    'azul': function () { return ['all routes']; },
    'egyptair': function () { return ['all routes']; },
    'hong-kong-airlines': function () { return ['all routes']; },
    'jetsmart': function () { return ['all routes']; },
    'pegasus-airlines': function () { return ['all routes']; },
    'royal-jordanian': function () { return ['all routes']; },
    'vueling': function () { return ['all routes']; }
  };
  function zonesAirline(zones, slug) {
    var A = zones && (zones.airlines || zones);
    if (!A) return null;
    return A[slug] || A[ALIAS[slug]] || null;
  }
  function svcMatch(service, mode) {
    var s = String(service || '').toLowerCase();
    if (mode === 'hold') return /hold|baggage|checked|cargo/.test(s) || /cabin or hold|per segment|pet \(/.test(s);
    return /cabin/.test(s) || /per segment|^pet \(|>/.test(s) || s === 'per segment';
  }
  /* fee for departure x destination zone. ctx: {mode, originCountry, destCountry, from, toIata}
     returns {state:'verified'|'not_published'|'unverified', amount, min, max, currency, zone, source, read_at, banned:null|type} */
  function zoneFee(slug, ctx, zones) {
    var A = zonesAirline(zones, slug);
    var out = { state: 'unverified', amount: null, min: null, max: null, currency: null, zone: null, source: null, read_at: null };
    if (!A) return out;
    var o = ctx.originCountry === 'HI' ? 'US' : ctx.originCountry, d = ctx.destCountry;
    if (!o || !d) return out;
    var rule = ZONE_RULES[A.id] || ZONE_RULES[slug];
    if (!rule) return out;
    var want = rule(o, d, ctx);
    if (!want) return out;
    var fees = (A.fees || []).filter(function (f) { return svcMatch(f.service, ctx.mode) && !/supplement|interline/i.test(String(f.service)); });
    var hit = null;
    want.some(function (w) {
      return fees.some(function (f) {
        if ((f.zones || []).some(function (z) { return String(z).toLowerCase().indexOf(w) > -1; })) { hit = f; return true; }
        return false;
      });
    });
    if (!hit && ctx.mode === 'hold') {
      /* hold fee not listed for this zone: unverified */
      return out;
    }
    if (!hit) return out;
    out.state = hit.status === 'verified' ? 'verified' : hit.status === 'not_published' ? 'not_published' : 'unverified';
    out.amount = typeof hit.amount === 'number' ? hit.amount : null;
    out.min = typeof hit.amount_min === 'number' ? hit.amount_min : null;
    out.max = typeof hit.amount_max === 'number' ? hit.amount_max : null;
    out.currency = hit.currency || null;
    out.zone = (hit.zones || []).join(' · ');
    out.source = hit.source_url || null;
    out.read_at = hit.read_at || null;
    out.per = hit.per || null;
    if (out.state === 'verified' && out.amount == null && out.min == null) out.state = 'unverified'; /* e.g. TAP "since (from)" without amount */
    if (out.state !== 'verified') { out.amount = null; out.min = null; out.max = null; }
    if (slug === 'eurowings' && d === 'AE') { out.state = 'unverified'; out.amount = null; }
    out.from = !!hit.from;
    out.base_amount = out.amount; out.base_min = out.min; out.base_max = out.max;
    /* generic per-class multiplier from data: class_fee_multiplier: {business: 1.5, first: ..., status, public_note} */
    var M = A.class_fee_multiplier;
    if (M && ctx.cls && typeof M[ctx.cls] === 'number' && M.status === 'verified' && out.state === 'verified' && ctx.mode !== 'hold') {
      var m = M[ctx.cls], r2 = function (x) { return x == null ? null : Math.round(x * m * 100) / 100; };
      out.amount = r2(out.amount); out.min = r2(out.min); out.max = r2(out.max);
      out.classMultiplier = m; out.classNote = M.public_note || null;
    }
    /* 15/12/2026 Turkish (PCC Manager captures): the base fee depends on the route. Only JFK->CDG (250 USD cabin, via IST) is sourced
       for our destinations; any other pair without a route source is "unverified", never an extrapolated amount.
       Business: Turkish publishes no Business amount, only "+50%". Keep the base amount on the fee line; the calculated
       amount is only used in totals, marked "calculated according to the official rule". */
    if (slug === 'turkish' && ctx.mode !== 'hold' && out.state === 'verified') {
      var tkSourced = (o === 'TR' && (d === 'TR' || EUR[d] || d === 'US' || d === 'HI' || ASIA[d])) || ((o === 'US' || o === 'HI') && d === 'TR') || (ctx.from === 'JFK' && d === 'FR');
      if (!tkSourced) { out.state = 'not_published'; out.amount = null; out.min = null; out.max = null; out.classMultiplier = null; out.base_amount = null; }
      else if (out.classMultiplier) {
        out.calc_amount = out.amount; out.amount = out.base_amount; out.businessRule = true;
      }
    }
    out.official_quote = typeof hit.official_quote === 'string' ? hit.official_quote : '';
    out.currency_amounts = hit.currency_amounts && typeof hit.currency_amounts === 'object' ? hit.currency_amounts : null;
    out.airline_id = slug;
    out.public_note = typeof A.public_note === 'string' ? A.public_note : null;
    out.calculator = A.fee_calculator_url || null;
    return out;
  }
  /* banned zones for the pair: returns {cabin:bool, hold:bool, all:bool, check:bool, why:[]} */
  function zoneBan(slug, ctx, zones) {
    var A = zonesAirline(zones, slug);
    var r = { cabin: false, hold: false, all: false, check: false, why: [] };
    if (!A) return r;
    var o = ctx.originCountry, d = ctx.destCountry;
    var oHI = isHI(o, ctx.from), dHI = isHI(d, ctx.toIata);
    (A.cabin_banned_zones || []).forEach(function (z) {
      var txt = String(z.zone || ''), tl = txt.toLowerCase();
      if (/codeshare|interline|operated by|connections? with|connecting flights with|vacation packages|partner/.test(tl)) return; /* operator restriction, not a zone */
      if (/class|business|first|premium comfort/.test(tl) && !/united kingdom|australia/.test(tl)) return; /* class restriction handled by lot6 */
      var hit = false, check = false;
      var intl = o && d && o !== d && !(oHI && d === 'HI') && !((o === 'US') && d === 'HI') && !((o === 'HI') && d === 'US');
      if (/^international flights/.test(tl) || /^international routes/.test(tl)) hit = intl;
      else if (/hawaii \(to\/from mainland\)/.test(tl)) hit = (oHI && d === 'US' && !hiAirport(ctx.toIata)) || (dHI && o === 'US' && !oHI);
      else if (/hawaii \(to\/from\)|hawaii, puerto rico|to\/from anchorage \(ak\), hawaii/.test(tl)) hit = oHI || dHI || /hawaii/i.test(d);
      else if (/hawaii \(flights to\)/.test(tl)) hit = dHI;
      else if (/trans-atlantic/.test(tl)) hit = ends(o, d, NAM, EUR);
      else if (/trans-pacific/.test(tl)) hit = ends(o, d, NAM, ASIA) || ends(o, d, NAM, { AU: 1 });
      else if (/jamaica \(to\)/.test(tl)) hit = d === 'JM';
      else if (/dominican republic \(pets originating there\)/.test(tl)) hit = o === 'DO'; /* Delta: cabin ban only for pets originating in DR */
      else if (/united kingdom|great britain|\(uk\)|u\.k\.|london/.test(tl)) {
        if (/entering|flights to\)|\(to\)|\(to\/via\)|to\/from|to\/from\/through|terminating|arriving or departing/.test(tl)) hit = d === 'GB' || (/to\/from|arriving or departing/.test(tl) && o === 'GB');
        else hit = d === 'GB' || o === 'GB';
        if (/london gatwick \(flights departing|london gatwick \(from\)/.test(tl)) hit = false; /* departure from LGW only */
        /* 15/12/2026: JetBlue list 'U.K./Europe (...) (to/from)' also bans pets to/from Europe, not only the UK */
        if (/europe/.test(tl) && /to\/from/.test(tl)) hit = hit || !!(EUR[d] || EUR[o]);
      } else if (/^all routes/.test(tl)) hit = true;
      else if (/incheon → hong kong|hong kong/.test(tl)) hit = false;
      else if (/europe/.test(tl) && /to\/from/.test(tl) && !/u\.k\./.test(tl)) hit = EUR[d] || EUR[o];
      else if (/japan \(all locations\)/.test(tl)) hit = d === 'JP' || o === 'JP';
      else if (/seoul icn/.test(tl)) hit = d === 'KR' || o === 'KR';
      else if (/sydney/.test(tl)) hit = d === 'AU' || o === 'AU';
      else {
        /* list of countries: match destination or origin country name */
        var NAMES = { DO: 'dominican republic', AU: 'australia', PH: 'philippines', TH: 'thailand', IN: 'india', JP: 'japan', KR: 'korea', MX: 'mexico', CA: 'canada', FR: 'france', DE: 'germany', IT: 'italy', ES: 'spain' };
        [d, o].forEach(function (cc) { if (NAMES[cc] && tl.indexOf(NAMES[cc]) > -1) hit = true; });
        if (/\(partial\)/.test(tl) && hit) { hit = false; check = true; }
      }
      if (/may_be_refused|selected_routes_only/.test(z.type) && hit) { check = true; hit = false; }
      if (z.status !== 'verified' && hit && z.type !== 'cabin_banned') { check = true; }
      if (hit) {
        r.why.push(txt);
        if (z.type === 'pets_banned') r.all = true;
        if (z.type === 'cargo_only') { r.cargoOnly = true; r.cabin = true; }
        if (z.type === 'cabin_banned' || z.type === 'pets_banned' || z.type === 'cargo_only') { if (z.scope !== 'hold') r.cabin = true; }
        if (z.type === 'hold_banned') r.hold = true;
        if (z.type === 'cargo_only' || z.type === 'pets_banned') r.hold = r.hold || z.type === 'pets_banned';
        if (z.type === 'cargo_only') r.cargoOnly = true;
      }
      if (check) { r.check = true; r.why.push(txt); }
    });
    if (d === 'GB' && ctx.mode !== 'hold') r.cabin = true;
    return r;
  }
  /* public class note: ONLY the public_note field (lot6 cabin-class-public.json); null/absent -> no note. Never the internal note. */
  function publicNote(entry, airline) {
    var p = entry && typeof entry.public_note === 'string' ? entry.public_note : (airline && typeof airline.public_note === 'string' ? airline.public_note : '');
    return p.trim();
  }
  /* Virgin Atlantic: pet travel service currently unavailable (assistance dogs only). Never a pet option. */
  var ZONES_REF = null;
  function setZones(z) { ZONES_REF = z; }
  function unavailable(slug, zones) {
    var A = zonesAirline(zones || ZONES_REF, slug);
    if (A && A.pet_acceptance && A.pet_acceptance.status === 'suspended') return true;
    return slug === 'virgin-atlantic' && !A; /* data missing: keep the known suspension */
  }
  function unavailableNote(slug, zones) {
    var A = zonesAirline(zones || ZONES_REF, slug);
    return A && A.pet_acceptance && typeof A.pet_acceptance.public_note === 'string' ? A.pet_acceptance.public_note : '';
  }
  /* ================= shared pair grouping (planner + Pet Desk): confirmed direct vs unconfirmed ================= */
  function directFor(DRX, from, to) {
    if (!DRX) return [];
    var arr = null;
    if (DRX[from] && typeof DRX[from] === 'object' && !Array.isArray(DRX[from])) arr = DRX[from][to];
    if (!Array.isArray(arr)) { var L = DRX.links || DRX.routes; arr = L && L[from + '>' + to]; }
    if (!Array.isArray(arr)) return [];
    var out = [], by = {};
    arr.forEach(function (x) {
      if (!x || !x.airline || typeof x.source !== 'string' || !/^https?:\/\//.test(x.source)) return;
      if (by[x.airline]) { var o = by[x.airline]; if (x.dest_airport && o.dests.indexOf(x.dest_airport) < 0) o.dests.push(x.dest_airport); if (!x.seasonal) o.seasonal = false; return; }
      var o = { airline: x.airline, source: x.source, checked: x.checked_at || x.checked, seasonal: !!x.seasonal, dests: x.dest_airport ? [x.dest_airport] : [] };
      by[x.airline] = o; out.push(o);
    });
    return out;
  }
  function coveredDep(DRX, from) {
    if (!DRX) return false;
    if (DRX[from] && typeof DRX[from] === 'object' && !Array.isArray(DRX[from])) return true;
    var L = DRX.links || DRX.routes;
    return !!(L && Object.keys(L).some(function (k) { return k.indexOf(from + '>') === 0; }));
  }
  /* D: {fees: pcc-fees-rules.json, countryAirlines: pcc-country-airlines.json, direct: lot5 merged, compare: compare-airlines.json}
     returns {direct:[slug], unconfirmed:[slug], info:{slug:entry}, covered} — same lists as the planner */
  /* 25/12/2026 generator sync: country-airline entries written as {id: slug} (IE, GR, AT, BE home carriers) or with the
     airline display name (BR: "LATAM Airlines", "GOL Linhas Aéreas") resolve to the canonical airline slug. */
  var CA_NAME_SLUG = { 'LATAM Airlines': 'latam', 'GOL Linhas Aéreas': 'gol' };
  function caSlug(x) {
    if (!x) return null;
    if (typeof x === 'string') return CA_NAME_SLUG[x] || x;
    var s = x.airline || x.id || null;
    if (s && CA_NAME_SLUG[s]) s = CA_NAME_SLUG[s];
    return typeof s === 'string' ? s : null;
  }
  function caList(c, push) {
    if (!Array.isArray(c)) return;
    c.forEach(function (x) {
      var s = caSlug(x); if (s) push(s);
      if (x && Array.isArray(x.value)) x.value.forEach(function (y) { var t = caSlug(y); if (t) push(t); });
    });
  }
  function pairGroups(from, to, D) {
    var serves = [], seen = {};
    var R = D.fees || {};
    var rt = R.routes && R.routes[to];
    if (rt && Array.isArray(rt.airlines)) rt.airlines.forEach(function (s) { if (!seen[s]) { seen[s] = 1; serves.push(s); } });
    var c = D.countryAirlines && D.countryAirlines.countries && D.countryAirlines.countries[to];
    caList(c, function (s) { if (!seen[s]) { seen[s] = 1; serves.push(s); } });
    var AIR = {};
    ((D.compare && D.compare.airlines) || []).forEach(function (a) { AIR[a.slug] = a; });
    /* 15/12/2026 (independent check E4): the earlier rule "confirmed direct to the country from ANY airport" was too broad.
       An airline stays in the unconfirmed group only if it really serves THIS departure:
       - confirmed direct route from THIS airport to the destination (direct group), or
       - documented as flying from the departure country (pcc-departure-countries.json: home country/hub, confirmed route
         departing an airport of that country, route-page corridor, official airline destinations page).
       Without departure data, nothing is filtered (previous behaviour). */
    var depC = D.depCountry === 'HI' ? 'US' : D.depCountry;
    var DC = D.departureCountries && D.departureCountries.airlines;
    /* 01/01/2027 0-results fix: countries added after gen_departure_countries.py (IE, HK, MA, CO, ZA, TW, CR...)
       have few or no entries in pcc-departure-countries.json, while pcc-country-airlines.json already lists
       the airlines serving them. Keep airlines documented as serving BOTH depC and to when no airport directory exists. */
    var depCA = {};
    var depCAraw = depC && D.countryAirlines && D.countryAirlines.countries && D.countryAirlines.countries[depC];
    caList(depCAraw, function (s) { depCA[s] = 1; });
    function fliesFromDep(slug) {
      if (!DC || !depC) return true;
      var e = DC[slug] || DC[ALIAS[slug]];
      var c = e && e[depC];
      if (!c) return false;
      var dst = to === 'HI' ? 'HI' : to;
      /* home country / hub carrier: any destination; otherwise a documented route from the departure country
         toward the destination country (either direction of the corridor) */
      return !!(c['*'] || c[dst] || (dst === 'HI' && c.US) || (dst === 'US' && c.HI));
    }
    function fromThisAirport(slug) {
      if (!D.direct || typeof D.direct !== 'object') return false;
      var m = D.direct[from];
      if (!m || typeof m !== 'object' || Array.isArray(m)) return false;
      return Object.keys(m).some(function (k) { return Array.isArray(m[k]) && m[k].some(function (x) { return x && x.airline === slug && typeof x.source === 'string' && /^https?:/.test(x.source); }); });
    }
    if (D.direct && typeof D.direct === 'object') {
      Object.keys(D.direct).forEach(function (dep) {
        if (dep.charAt(0) === '_' || !D.direct[dep] || typeof D.direct[dep] !== 'object' || Array.isArray(D.direct[dep])) return;
        var arr = D.direct[dep][to];
        if (!Array.isArray(arr)) return;
        arr.forEach(function (x) { if (x && x.airline && typeof x.source === 'string' && /^https?:/.test(x.source) && !seen[x.airline]) { seen[x.airline] = 1; serves.push(x.airline); } });
      });
    }
    /* 15/12/2026 (controle cible 2, point 2): corrected E4 rule. Only airlines that do not operate at all from the
       chosen airport are removed (e.g. Air Canada at JFK). An airline that operates from this airport and serves the
       destination country (directly or via its network/hubs, i.e. it is a candidate for that country) stays in the
       unconfirmed group, never in the direct group. "Operates here" = official airport airline directory
       (pcc-airport-operators.json) or a confirmed direct from THIS airport to any country. */
    var OPS = D.operators && D.operators.airports && D.operators.airports[from];
    var hasOps = !!(OPS && Array.isArray(OPS.airlines));
    function listedHere(slug) { return hasOps && (OPS.airlines.indexOf(slug) !== -1 || (ALIAS[slug] && OPS.airlines.indexOf(ALIAS[slug]) !== -1)); }
    function servesDest(slug) {
      if (!DC || !depC) return true;
      var e = DC[slug] || DC[ALIAS[slug]];
      if (!e) return true;
      var home = Object.keys(e).filter(function (c) { return e[c] && e[c]['*']; })[0];
      if (!home) return true;
      var h = e[home], dst = to === 'HI' ? 'US' : to;
      if (home === dst) return true;
      return Object.keys(h).some(function (k) { return k !== '*' && k !== home && k !== depC && (k === dst || (dst === 'US' && k === 'HI')); });
    }
    serves = serves.filter(function (s) {
      if (fliesFromDep(s) || fromThisAirport(s)) return true;
      if (hasOps) return listedHere(s) && servesDest(s);
      if (depCA[s] || (ALIAS[s] && depCA[ALIAS[s]])) return true;
      return false;
    });
    function carriesPets(slug) {
      if (slug === 'zipair') return false;
      var a = AIR[slug], f = (R.airline_fees || {})[slug] || {};
      if (a && a.cabin === 'no' && f.hold === 'no') return false;
      return true;
    }
    serves = serves.filter(carriesPets);
    /* p15 (Marc, 19/12/2026): verified home carriers of the DEPARTURE country (pcc-departure-countries.json: "<CC>": {"*": "... (airline of this country)"},
       e.g. ANA / JAL for JP) are candidates for routes departing that country, even when the destination-country list does not mention them
       (HND -> ICN: KR list = US carriers + Turkish). Connection-hub "*" entries (Turkish via IST) are NOT home carriers. */
    if (DC && depC) {
      Object.keys(DC).forEach(function (slug) {
        var c = DC[slug] && DC[slug][depC];
        if (!c || !Array.isArray(c['*'])) return;
        if (!c['*'].some(function (x) { return typeof x === 'string' && x.indexOf('airline of this country') >= 0; })) return;
        var canon = slug;
        Object.keys(ALIAS).forEach(function (k) { if (ALIAS[k] === slug) canon = k; });
        if (serves.indexOf(slug) < 0 && serves.indexOf(canon) < 0 && carriesPets(canon)) serves.push(canon);
      });
    }
    var direct = directFor(D.direct, from, to).filter(function (x) { return carriesPets(x.airline); });
    var dset = {};
    direct.forEach(function (x) { dset[x.airline] = x; });
    var d = direct.map(function (x) { return x.airline; });
    var u = serves.filter(function (s) { return !dset[s]; });
    return { direct: d, unconfirmed: u, info: dset, serves: serves, covered: coveredDep(D.direct, from) };
  }
  w.PCCAirlineFilter = { pairGroups: pairGroups, directFor: directFor, setZones: setZones, unavailableNote: unavailableNote, unavailable: unavailable, zoneFee: zoneFee, zoneBan: zoneBan, publicNote: publicNote, classify: classify, cabinState: cabinState, holdState: holdState, classEntry: classEntry };
})(window);
