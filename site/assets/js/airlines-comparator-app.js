/* PetPolicyCheck airline comparator — Snowflake redesign, 2026-12-01
   Fit math uses only dimensions/weights parsed from the 35 verified airline pages. */
(function () {
  "use strict";
  var DATA = window.PPC_COMPARE;
  if (!DATA || !DATA.airlines) return;

  var A = DATA.airlines;
  var BY = {};
  A.forEach(function (a) { BY[a.slug] = a; });
  /* 15/12/2026 cible 2 point 3: Trinity Airways (formerly T’way Air) localised like the airline pages */
  (function () { var L = {"fr": "Trinity Airways (anciennement T’way Air)", "de": "Trinity Airways (früher T’way Air)", "es": "Trinity Airways (antes T’way Air)", "it": "Trinity Airways (già T’way Air)", "ja": "Trinity Airways（旧T’way Air）"}; var lc = (document.documentElement.getAttribute('data-ppc-locale') || document.documentElement.lang || 'en').slice(0, 2); if (!L[lc]) return; A.forEach(function (a) { if (a.slug === 'tway') { ['name', 'short'].forEach(function (k) { if (typeof a[k] === 'string') a[k] = a[k].replace(/Trinity Airways \(formerly T’way Air\)/g, L[lc]); }); } }); })();

  var INCH = 2.54;
  var LB = 0.45359237;
  function getMax() {
    try {
      if (window.PCCProStations && window.PCCProStations.isActive()) return 5;
      if (document.documentElement.classList.contains("ppc-pro") || document.documentElement.classList.contains("ppc-pro-stations")) return 5;
      var s = JSON.parse(localStorage.getItem("petdesk") || "null"), p = JSON.parse(localStorage.getItem("pd_plan") || "null");
      var pl = p && String(p.plan || "").toLowerCase();
      if (s && s.token && (pl === "pro" || pl === "starter" || pl === "solo" || pl === "agency" || pl === "team") && (!p.at || Date.now() - (+p.at || 0) < 14 * 864e5)) return 5;
    } catch (e) {}
    return 3;
  }
  var PRESETS = {
    small:  { cm: [40, 25, 20], in: [16, 10, 8] },
    medium: { cm: [45, 28, 23], in: [18, 11, 9] },
    large:  { cm: [50, 33, 28], in: [20, 13, 11] }
  };
  var REGIONS = [
    { id: "all", labelKey: "compare.ui.filter.all" },
    { id: "top-usa", labelKey: "compare.ui.filter.topusa" },
    { id: "top-world", labelKey: "compare.ui.filter.topworld" },
    { id: "more-usa", labelKey: "compare.ui.filter.moreusa" },
    { id: "canmex", labelKey: "compare.ui.filter.canmex" },
    { id: "europe", labelKey: "compare.ui.filter.europe" },
    { id: "asia", labelKey: "compare.ui.filter.asia" }
  ];

  var state = {
    selected: ["delta", "air-france"],
    unit: "cm",
    wunit: "kg",
    L: null, W: null, H: null,   /* 16/12/2026: no default size; without a size the page asks for the pet's size (neutral state) */
    weight: null,
    preset: null,
    crate: null,                 /* calculation received from /crate-calculator/ (src=crate) */
    region: "all",
    query: "",
    picker: false,
    tab: 0,
    iata: "500"
  };

  function enFallback(k) {
    var S = window.PPC_I18N && window.PPC_I18N.strings;
    return (S && (S.en || {})[k]) || k;
  }
  function t(k, vars) {
    var v = (window.PPC_LANG && window.PPC_LANG.t && window.PPC_LANG.t(k)) || enFallback(k);
    if (vars) Object.keys(vars).forEach(function (n) { v = String(v).split("{" + n + "}").join(vars[n]); });
    return v;
  }
  function esc(s) {
    return String(s ?? "").replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function locale() {
    var html = document.documentElement;
    var loc = html.getAttribute("data-ppc-locale") || (html.lang || "en").slice(0, 2);
    if (/^(es|fr|de|it|ja)$/.test(loc)) return loc;
    var m = location.pathname.match(/^\/(es|fr|de|it|ja)(?=\/|$)/);
    return m ? m[1] : "en";
  }
  function fold(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }
  function isCheck(s) {
    s = String(s || "").trim().toLowerCase();
    return !s || /^(check with airline|to be confirmed with the airline|none)$/.test(s);
  }
  function displayText(s) {
    return isCheck(s) ? t("compare.ui.notlisted") : s;
  }
  /* 20261202es2: Spanish policy cells on /es/ only; EN dataset is never written. */
  function policyText(a, field) {
    var raw = a && a[field];
    if (isCheck(raw)) return t("compare.ui.notlisted");
    if (a.slug === "jetblue" && field === "weight_text") raw = (function(v,l){var t={"en": "No published weight limit: only the carrier size counts", "fr": "Aucune limite de poids publiée : seule la taille du sac compte", "es": "No hay límite de peso publicado: solo cuenta el tamaño de la transportadora", "de": "Keine Gewichtsgrenze veröffentlicht: Nur die Größe der Transporttasche zählt", "it": "Nessun limite di peso pubblicato: conta solo la dimensione del trasportino", "ja": "重量制限は公開されていません：キャリーのサイズのみが基準です", "ko": "공개된 무게 제한 없음: 이동장 크기만 기준입니다"};if(v!==t.en)return v;l=String(l||document.documentElement.lang||"en").slice(0,2).toLowerCase();return t[l]||v;})(raw, location.pathname.split("/")[1]);
    if (locale() === "es") {
      var pack = window.PPC_COMPARE_ES && window.PPC_COMPARE_ES[a.slug];
      if (pack && pack[field]) return pack[field];
    }
    return raw;
  }
  function guideUrl(a) {
    var lang = locale();
    if (lang !== "en" && a.has_locale && a.has_locale[lang]) return "/" + lang + "/airlines/" + a.slug + ".html";
    return a.guide || ("/airlines/" + a.slug + ".html");
  }

  /* ---------- units ---------- */
  function toCm(v, u) { var n = +v; return (!n && n !== 0) || isNaN(n) ? null : (u === "in" ? n * INCH : n); }
  function toKg(v, u) { var n = +v; return (!n && n !== 0) || isNaN(n) ? null : (u === "lb" ? n * LB : n); }
  function fromCm(cm, u) { return u === "in" ? cm / INCH : cm; }
  function fmt(n, digits) {
    if (n == null || isNaN(n)) return "";
    if (digits == null && Math.abs(n - Math.round(n)) < 0.15) return String(Math.round(n));
    var d = digits == null ? 1 : digits;
    var s = Number(n).toFixed(d);
    return s.replace(/\.0$/, "").replace(/(\.\d)0$/, "$1");
  }
  /* 16/12/2026 (Manager check, obs. 5): an exceedance never shows "+0": one decimal when it would round to 0 or when below 1, locale decimal separator */
  function fmtOver(n) {
    var s;
    if (n > 0 && (n < 1 || Math.abs(n - Math.round(n)) < 0.15)) { s = (Math.round(n * 10) / 10).toFixed(1); if (+s === 0) s = "0.1"; }
    else s = fmt(n);
    var lg = locale();
    return (lg === "fr" || lg === "es" || lg === "de" || lg === "it") ? s.replace(".", ",") : s;
  }
  function fmtDelta(over, unit) {
    var primary = "+" + fmtOver(over) + " " + unit;
    if (unit === "in") return primary + " (+" + fmtOver(over * INCH) + " cm)";
    if (unit === "cm") return primary + " (+" + fmtOver(over / INCH) + " in)";
    if (unit === "lb") return primary + " (+" + fmtOver(over * LB) + " kg)";
    if (unit === "kg") return primary + " (+" + fmtOver(over / LB) + " lb)";
    return primary;
  }
  function unitLabel(kind) { return kind === "len" ? state.unit : state.wunit; }

  function dimToCm(d) {
    var k = d.unit === "in" ? INCH : 1;
    return { l: d.l * k, w: d.w * k, h: d.h * k };
  }

  /* ---------- fit engine (no invented numbers) ---------- */
  function orients(L, W, l, w) {
    return (L <= l + 1e-6 && W <= w + 1e-6) || (L <= w + 1e-6 && W <= l + 1e-6);
  }
  function dimDelta(user, limit, axis) {
    var over = user - limit;
    if (over <= 1e-6) return null;
    var u = state.unit;
    var n = fromCm(over, u);
    return { axis: axis, over: n, unit: u };
  }

  function fitDims(a, Lcm, Wcm, Hcm) {
    if (a.cabin === "no") return null;
    if (a.size_mode === "partial" && a.partial) {
      var p = a.partial;
      var fails = [];
      var hMax = Math.max(p.h_soft_cm || 0, p.h_cm || 0) || p.h_cm || p.h_soft_cm;
      if (hMax && Hcm > hMax + 1e-6) fails.push(dimDelta(Hcm, hMax, "H"));
      if (p.w_cm && Wcm > p.w_cm + 1e-6 && Lcm > p.w_cm + 1e-6) {
        // width limit: fail only if both floor axes exceed published width
        var floorMin = Math.min(Lcm, Wcm);
        if (floorMin > p.w_cm + 1e-6) fails.push(dimDelta(floorMin, p.w_cm, "W"));
      }
      if (p.linear_cm && (Lcm + Wcm + Hcm) > p.linear_cm + 1e-6) {
        fails.push({ axis: "L+W+H", over: fromCm(Lcm + Wcm + Hcm - p.linear_cm, state.unit), unit: state.unit });
      }
      if (!hMax && !p.w_cm && !p.linear_cm) return { status: "unknown" };
      if (fails.length) return { status: "bad", fails: fails.filter(Boolean), mode: "partial" };
      return { status: "ok", mode: "partial" };
    }
    if (!a.dims || !a.dims.length) {
      if (a.size_mode === "varies" || a.size_mode === "recommended") return { status: "unknown", mode: a.size_mode };
      return { status: "unknown" };
    }
    var results = a.dims.map(function (d) {
      var c = dimToCm(d);
      var hOk = Hcm <= c.h + 1e-6;
      var floorOk = orients(Lcm, Wcm, c.l, c.w);
      var fails = [];
      if (!hOk) fails.push(dimDelta(Hcm, c.h, "H"));
      if (!floorOk) {
        // report the axis that misses the closest orientation
        var opt1 = Math.max(0, Lcm - c.l) + Math.max(0, Wcm - c.w);
        var opt2 = Math.max(0, Lcm - c.w) + Math.max(0, Wcm - c.l);
        if (opt2 < opt1) {
          if (Lcm > c.w + 1e-6) fails.push(dimDelta(Lcm, c.w, "L"));
          if (Wcm > c.l + 1e-6) fails.push(dimDelta(Wcm, c.l, "W"));
        } else {
          if (Lcm > c.l + 1e-6) fails.push(dimDelta(Lcm, c.l, "L"));
          if (Wcm > c.w + 1e-6) fails.push(dimDelta(Wcm, c.w, "W"));
        }
      }
      return { ok: hOk && floorOk, fails: fails.filter(Boolean), box: c, raw: d };
    });
    var anyOk = results.some(function (r) { return r.ok; });
    var allBad = results.every(function (r) { return !r.ok; });
    if (anyOk && (a.size_mode === "varies" || a.size_mode === "options") && !results.every(function (r) { return r.ok; })) {
      return { status: "amber", mode: a.size_mode, results: results, box: (results.find(function (r) { return r.ok; }) || results[0]).box };
    }
    if (anyOk) {
      var best = results.find(function (r) { return r.ok; });
      return { status: "ok", mode: a.size_mode, box: best.box, results: results };
    }
    if (allBad) {
      // Use the "closest" published box (fewest / smallest overflows) for the diagram + deltas
      var worst = results.slice().sort(function (p, q) {
        var sp = (p.fails || []).reduce(function (s, f) { return s + (f.over || 0); }, 0);
        var sq = (q.fails || []).reduce(function (s, f) { return s + (f.over || 0); }, 0);
        return sp - sq;
      })[0];
      return { status: "bad", mode: a.size_mode, fails: worst.fails, box: worst.box, results: results };
    }
    return { status: "unknown" };
  }

  function fitWeight(a, kg) {
    if (kg == null) return null;
    if (a.cabin === "no") return null;
    if (a.weight_mode === "nolimit") return { status: "ok", mode: "nolimit" };
    if (a.weight_mode === "check" || a.weight_mode === "none" || a.weight_mode === "na" || a.weight_kg == null) {
      return { status: "unknown" };
    }
    var alts = a.weight_alts && a.weight_alts.length ? a.weight_alts : [{ kg: a.weight_kg }];
    var nums = alts.map(function (x) { return x.kg; });
    var lo = Math.min.apply(null, nums), hi = Math.max.apply(null, nums);
    if (kg <= lo + 1e-6) return { status: "ok", limit: lo };
    if (kg > hi + 1e-6) {
      var over = kg - hi;
      var u = state.wunit;
      var n = u === "lb" ? over / LB : over;
      return { status: "bad", over: n, unit: u, limit: hi };
    }
    return { status: "amber", lo: lo, hi: hi };
  }

  function fitAirline(a) {
    if (a.cabin === "no") return { status: "nocabin" };
    var Lcm = toCm(state.L, state.unit), Wcm = toCm(state.W, state.unit), Hcm = toCm(state.H, state.unit);
    if (!(Lcm && Wcm && Hcm)) return { status: "idle", box: a.dims && a.dims[0] ? dimToCm(a.dims[0]) : null };
    var d = fitDims(a, Lcm, Wcm, Hcm);
    var w = fitWeight(a, toKg(state.weight, state.wunit));
    var status = "ok";
    if (!d || d.status === "unknown") status = "unknown";
    if (d && d.status === "ok") status = "ok";
    if (d && d.status === "amber") status = "amber";
    if (d && d.status === "bad") status = "bad";
    if (w && w.status === "amber" && status === "ok") status = "amber";
    if (w && w.status === "bad") status = "bad";
    return { status: status, dims: d, weight: w, box: d && d.box, Lcm: Lcm, Wcm: Wcm, Hcm: Hcm };
  }

  function exceedPhrase(fit) {
    var bits = [];
    if (fit.dims && fit.dims.fails) {
      fit.dims.fails.forEach(function (f) {
        var axis = f.axis === "H" ? t("compare.ui.axisH") : f.axis === "W" ? t("compare.ui.axisW") : f.axis === "L" ? t("compare.ui.axisL") : f.axis;
        bits.push(fmtDelta(f.over, f.unit) + " " + axis);
      });
    }
    if (fit.weight && fit.weight.status === "bad") {
      bits.push(fmtDelta(fit.weight.over, fit.weight.unit) + " " + t("compare.ui.axisWt"));
    }
    return bits.join(" · ");
  }

  /* ---------- SVG (shared scale across columns) ---------- */
  var PLANE_ICO = '<svg class="cmp-plane__ico" viewBox="0 0 24 16" aria-hidden="true"><path fill="currentColor" d="M2.2 7.4 L9.2 7.1 L12.8 1.3 L14.2 1.3 L12.2 7.05 L19.6 6.9 L21.4 4.8 L22.4 4.8 L21.5 7.2 L22.6 8.8 L21.5 8.8 L19.6 7.7 L12.2 7.85 L14.2 14.4 L12.8 14.4 L9.2 7.9 L2.2 8.4 C1.4 8.4 1.4 7.4 2.2 7.4 Z"/></svg>';

  function sharedScale(fits) {
    if (window.PPC_COMPARE_DRAW && typeof window.PPC_COMPARE_DRAW.scale === "function") {
      return window.PPC_COMPARE_DRAW.scale(fits);
    }
    var maxL = 55, maxH = 28;
    fits.forEach(function (f) {
      if (f.box) { maxL = Math.max(maxL, f.box.l); maxH = Math.max(maxH, f.box.h); }
      if (f.Lcm) { maxL = Math.max(maxL, f.Lcm); maxH = Math.max(maxH, f.Hcm); }
    });
    return { maxL: maxL * 1.15, maxH: Math.max(maxH * 1.35, 32) };
  }

  /* Industry-standard IATA kennel classes (L x W x H). Not airline limits. */
  var IATA = {
    "100": { id: "100", l: 53, w: 40, h: 38, lin: 21, win: 16, hin: 15 },
    "200": { id: "200", l: 71, w: 52, h: 55, lin: 28, win: 20, hin: 22 },
    "300": { id: "300", l: 81, w: 57, h: 61, lin: 32, win: 22, hin: 24 },
    "400": { id: "400", l: 91, w: 64, h: 69, lin: 36, win: 25, hin: 27 },
    "500": { id: "500", l: 102, w: 69, h: 76, lin: 40, win: 27, hin: 30 },
    "700": { id: "700", l: 122, w: 81, h: 89, lin: 48, win: 32, hin: 35 }
  };
  var IATA_ORDER = ["100", "200", "300", "400", "500", "700"];
  function currentIata() { return IATA[state.iata] || IATA["500"]; }
  function iataDimsLabel(it) {
    it = it || currentIata();
    return state.unit === "in"
      ? (it.lin + "\u00d7" + it.win + "\u00d7" + it.hin + " in")
      : (it.l + "\u00d7" + it.w + "\u00d7" + it.h + " cm");
  }
  function noHoldPets(a) {
    var s = String(a && a.hold_text || "").trim().toLowerCase();
    return /^(no|none|n\/?a)\b/.test(s) || /no pets/.test(s) || /not applicable/.test(s);
  }
  /* Structured numeric hold limits only. Never invent; never treat rental-crate prose as a max. */
  function holdLimitsCm(a) {
    if (!a || !a.hold_dims || !a.hold_dims.length) return null;
    return a.hold_dims.map(dimToCm);
  }
  function iataHoldFits(a, it) {
    var limits = holdLimitsCm(a);
    if (!limits) return null;
    it = it || currentIata();
    return limits.some(function (lim) {
      return orients(it.l, it.w, lim.l, lim.w) && it.h <= lim.h + 1e-6;
    });
  }
  function crateColorFor(a, it) {
    var f = iataHoldFits(a, it);
    if (f === true) return "#34d399";
    if (f === false) return "#f87171";
    return "#f5b942";
  }
  function iataSelectorHtml() {
    var btns = IATA_ORDER.map(function (id, i) {
      var on = state.iata === id;
      var sep = i ? '<span class="cmp-iata__dot" aria-hidden="true">\u00b7</span>' : "";
      return sep + '<button type="button" class="cmp-iata__btn' + (on ? " is-on" : "") +
        '" data-iata="' + id + '" aria-pressed="' + (on ? "true" : "false") + '">' + id + "</button>";
    }).join("");
    return '<div class="cmp-iata" role="group" aria-label="IATA">' +
      '<span class="cmp-iata__lbl">IATA:</span>' + btns + "</div>";
  }

  function drawSvg(a, fit, scale) {
    if (window.PPC_COMPARE_DRAW) {
      return window.PPC_COMPARE_DRAW(a, fit, scale, {
        t: t,
        fmt: fmt,
        fmtDelta: fmtDelta,
        unit: state.unit,
        fromCm: fromCm,
        iata: currentIata(),
        crateColor: crateColorFor(a, currentIata())
      });
    }
    return "";
  }

  /* ---------- URL state ---------- */
  function readUrl() {
    var p = new URLSearchParams(location.search);
    if (p.get("a")) {
      var slugs = p.get("a").split(",").map(function (s) { return s.trim(); }).filter(function (s) { return BY[s]; }).slice(0, getMax());
      if (slugs.length) state.selected = slugs;
    }
    if (p.get("u") === "in" || p.get("u") === "cm") state.unit = p.get("u");
    if (p.get("wu") === "lb" || p.get("wu") === "kg") state.wunit = p.get("wu");
    ["L", "W", "H"].forEach(function (k) {
      if (p.get(k) && !isNaN(+p.get(k))) state[k] = +p.get(k);
    });
    if (p.get("wt") != null && p.get("wt") !== "" && !isNaN(+p.get("wt"))) state.weight = +p.get("wt");
    if (p.get("src") === "crate") {
      var num = function (k) { var v = p.get(k); return v != null && v !== "" && !isNaN(+v) && +v > 0 ? +v : null; };
      state.crate = { pet: p.get("pet") === "cat" ? "cat" : "dog", preset: /^[a-z]{2,20}$/.test(p.get("preset") || "") ? p.get("preset") : null,
        petOnly: p.get("wk") === "pet", snub: p.get("snub") === "1", mode: p.get("mode") === "cabin" ? "cabin" : p.get("mode") === "hold" ? "hold" : null,
        hold: num("hL") && num("hW") && num("hH") ? [num("hL"), num("hW"), num("hH")] : null, holdU: state.unit, chosen: p.get("a") ? state.selected.slice() : [] };
      if (state.L && state.W && state.H) state.selected = matchSelection(state.crate.chosen);
    }
    // detect preset
    state.preset = matchPreset();
  }
  function matchPreset() {
    var name = null;
    Object.keys(PRESETS).forEach(function (k) {
      var p = PRESETS[k][state.unit];
      if (p && +state.L === p[0] && +state.W === p[1] && +state.H === p[2]) name = k;
    });
    return name;
  }
  function writeUrl() {
    try {
      var p = new URLSearchParams();
      p.set("a", state.selected.join(","));
      p.set("u", state.unit);
      if (state.L) p.set("L", String(state.L));
      if (state.W) p.set("W", String(state.W));
      if (state.H) p.set("H", String(state.H));
      if (state.weight != null && state.weight !== "") {
        p.set("wt", String(state.weight));
        p.set("wu", state.wunit);
      }
      if (state.crate) { p.set("src", "crate"); p.set("pet", state.crate.pet); if (state.crate.preset) p.set("preset", state.crate.preset); if (state.crate.petOnly) p.set("wk", "pet"); if (state.crate.snub) p.set("snub", "1"); }
      history.replaceState(null, "", location.pathname + "?" + p.toString() + location.hash);
    } catch (e) {}
  }

  /* ---------- 16/12/2026: matches for the pet's size (existing fit rules and data only) ---------- */
  var MX = {
    en: { modeHold: "Mode from the crate calculator: hold / cargo required. The groups below show the cabin check for this size, for information.", modeCabin: "Mode from the crate calculator: cabin.", need: "Enter your pet’s size to see the airlines where it can fly in the cabin.", calc: "Calculate it with the crate calculator", title: "Airlines for this size", pet: { dog: "Dog", cat: "Cat" },
      size: "Size used (pet, for the cabin check): {d} · {w}", petOnly: "Pet weight only: the carrier’s weight adds to each airline’s limit.", snub: "Snub-nosed breed: hold rules are often stricter, see each airline.",
      hold: "IATA hold crate calculated: {d}", ok: "Cabin possible ({n})", chk: "To check with the airline ({n})", bad: "Cabin not possible for this size ({n})", no: "No pets in the cabin ({n})", none: "none", add: "Add to the comparison" },
    fr: { modeHold: "Mode transmis par le calculateur de caisse : soute / fret requis. Les groupes ci-dessous donnent le contrôle cabine pour cette taille, pour information.", modeCabin: "Mode transmis par le calculateur de caisse : cabine.", need: "Indiquez la taille de votre animal pour voir les compagnies où il peut voyager en cabine.", calc: "La calculer avec le calculateur de caisse", title: "Compagnies pour cette taille", pet: { dog: "Chien", cat: "Chat" },
      size: "Taille utilisée (animal, pour le contrôle cabine) : {d} · {w}", petOnly: "Poids de l’animal seul : le poids du sac s’ajoute à la limite de chaque compagnie.", snub: "Race à museau court : les règles de soute sont souvent plus strictes, voir chaque compagnie.",
      hold: "Caisse soute IATA calculée : {d}", ok: "Cabine possible ({n})", chk: "À vérifier auprès de la compagnie ({n})", bad: "Cabine impossible pour cette taille ({n})", no: "Pas d’animaux en cabine ({n})", none: "aucune", add: "Ajouter à la comparaison" },
    es: { modeHold: "Modo transmitido por la calculadora de transportín: bodega / carga obligatorio. Los grupos siguientes muestran la comprobación de cabina para este tamaño, a título informativo.", modeCabin: "Modo transmitido por la calculadora de transportín: cabina.", need: "Indique el tamaño de su mascota para ver las aerolíneas en las que puede viajar en cabina.", calc: "Calcularlo con la calculadora de transportín", title: "Aerolíneas para este tamaño", pet: { dog: "Perro", cat: "Gato" },
      size: "Tamaño usado (mascota, para la cabina): {d} · {w}", petOnly: "Solo el peso de la mascota: el peso del transportín se suma al límite de cada aerolínea.", snub: "Raza braquicéfala: las reglas de bodega suelen ser más estrictas, vea cada aerolínea.",
      hold: "Transportín IATA de bodega calculado: {d}", ok: "Cabina posible ({n})", chk: "A comprobar con la aerolínea ({n})", bad: "Cabina no posible para este tamaño ({n})", no: "Sin mascotas en cabina ({n})", none: "ninguna", add: "Añadir a la comparación" },
    de: { modeHold: "Vom Boxenrechner übermittelter Modus: Frachtraum / Cargo erforderlich. Die Gruppen unten zeigen zur Information die Kabinenprüfung für diese Größe.", modeCabin: "Vom Boxenrechner übermittelter Modus: Kabine.", need: "Geben Sie die Größe Ihres Tieres an, um die Airlines zu sehen, bei denen es in der Kabine reisen kann.", calc: "Mit dem Boxenrechner berechnen", title: "Airlines für diese Größe", pet: { dog: "Hund", cat: "Katze" },
      size: "Verwendete Größe (Tier, für die Kabinenprüfung): {d} · {w}", petOnly: "Nur das Gewicht des Tieres: das Gewicht der Tasche kommt zum Limit jeder Airline hinzu.", snub: "Kurzköpfige Rasse: die Frachtraumregeln sind oft strenger, siehe jede Airline.",
      hold: "Berechnete IATA-Box für den Frachtraum: {d}", ok: "Kabine möglich ({n})", chk: "Bei der Airline zu prüfen ({n})", bad: "Kabine für diese Größe nicht möglich ({n})", no: "Keine Tiere in der Kabine ({n})", none: "keine", add: "Zum Vergleich hinzufügen" },
    it: { modeHold: "Modalità trasmessa dal calcolatore del trasportino: stiva / cargo obbligatorio. I gruppi sotto riportano, per informazione, la verifica in cabina per questa taglia.", modeCabin: "Modalità trasmessa dal calcolatore del trasportino: cabina.", need: "Indicate la taglia del vostro animale per vedere le compagnie con cui può viaggiare in cabina.", calc: "Calcolarla con il calcolatore del trasportino", title: "Compagnie per questa taglia", pet: { dog: "Cane", cat: "Gatto" },
      size: "Taglia usata (animale, per la verifica in cabina): {d} · {w}", petOnly: "Solo il peso dell’animale: il peso del trasportino si aggiunge al limite di ogni compagnia.", snub: "Razza brachicefala: le regole per la stiva sono spesso più severe, vedere ogni compagnia.",
      hold: "Trasportino IATA per la stiva calcolato: {d}", ok: "Cabina possibile ({n})", chk: "Da verificare con la compagnia ({n})", bad: "Cabina non possibile per questa taglia ({n})", no: "Niente animali in cabina ({n})", none: "nessuna", add: "Aggiungi al confronto" },
    ja: { modeHold: "クレート計算ツールから送信された方法：貨物室での預け入れが必要です。以下のグループは、参考としてこのサイズの機内チェックを示します。", modeCabin: "クレート計算ツールから送信された方法：機内持ち込み。", need: "ペットのサイズを入力すると、機内に同伴できる航空会社が表示されます。", calc: "クレート計算ツールで計算する", title: "このサイズに合う航空会社", pet: { dog: "犬", cat: "猫" },
      size: "使用したサイズ（ペット、機内チェック用）：{d} · {w}", petOnly: "ペットのみの体重です。キャリーの重さが各社の上限に加算されます。", snub: "短頭種：貨物室のルールが厳しいことが多いため、各社をご確認ください。",
      hold: "計算されたIATA貨物室用クレート：{d}", ok: "機内可（{n}）", chk: "航空会社に要確認（{n}）", bad: "このサイズでは機内不可（{n}）", no: "機内ペット不可（{n}）", none: "なし", add: "比較に追加" }
  };
  function mx() { return MX[locale()] || MX.en; }
  function hasSize() { return !!(toCm(state.L, state.unit) && toCm(state.W, state.unit) && toCm(state.H, state.unit)); }
  function groupOf(a) {
    var f = fitAirline(a);
    if (f.status === "nocabin") return "no";
    if (f.status === "ok") return "ok";
    if (f.status === "bad") return "bad";
    return "chk";
  }
  /* airlines in data order: chosen ones first, then "cabin possible", then "to check" (max 3) */
  function matchSelection(chosen) {
    var out = (chosen || []).filter(function (s) { return BY[s]; }).slice(0, getMax());
    ["ok", "chk"].forEach(function (g) { A.forEach(function (a) { if (out.length < getMax() && out.indexOf(a.slug) < 0 && groupOf(a) === g) out.push(a.slug); }); });
    if (!out.length) out = ["delta", "air-france"].filter(function (s) { return BY[s]; });
    return out;
  }
  var MCSS = ".cmp-match{margin:12px 0;padding:14px 16px;border-radius:14px;border:1.5px solid rgba(152,198,204,.55);background:rgba(11,22,54,.55);color:inherit;text-align:left}" +
    ".cmp-match h2{margin:0 0 6px;font-size:1.05rem}.cmp-match p{margin:4px 0;font-size:.86rem;line-height:1.4}.cmp-match .cmp-m-need{font-weight:600}" +
    ".cmp-match .cmp-m-need a{color:inherit;text-decoration:underline}.cmp-m-grp{margin:8px 0 0}.cmp-m-grp>b{display:block;font-size:.86rem;margin:0 0 4px}" +
    ".cmp-match .cmp-m-mode{margin:8px 0 2px;padding:6px 10px;border-radius:8px;border:1px solid rgba(217,183,101,.6);background:rgba(5,13,38,.45)}"+".cmp-m-grp.is-ok>b{color:#8fe0a6}.cmp-m-grp.is-chk>b{color:#ffd58a}.cmp-m-grp.is-bad>b,.cmp-m-grp.is-no>b{color:#ff9b8f}" +
    ".cmp-m-list{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;list-style:none}.cmp-m-list li{font-size:.8rem}" +
    ".cmp-m-list button{font:inherit;cursor:pointer;padding:4px 10px;min-height:30px;border-radius:999px;border:1.5px solid currentColor;background:transparent;color:inherit;text-align:left}" +
    ".cmp-m-list button.is-on{background:rgba(152,198,204,.25)}.cmp-m-list small{opacity:.85;margin-left:4px}";
  function renderMatch() {
    var box = $("#cmpMatch");
    if (!box) {
      var bar = $("#cmpBar"); if (!bar) return;
      box = document.createElement("section"); box.id = "cmpMatch"; box.className = "cmp-match"; box.setAttribute("aria-live", "polite");
      bar.parentNode.insertBefore(box, bar.nextSibling);
      if (!document.getElementById("cmp-match-css")) { var st = document.createElement("style"); st.id = "cmp-match-css"; st.textContent = MCSS; document.head.appendChild(st); }
    }
    var M = mx(), lang = locale(), calcUrl = (lang === "en" ? "" : "/" + lang) + "/crate-calculator/";
    if (!hasSize()) {
      box.setAttribute("data-state", "need");
      box.innerHTML = '<p class="cmp-m-need">' + esc(M.need) + ' <a href="' + esc(calcUrl) + '">' + esc(M.calc) + "</a></p>";
      return;
    }
    var G = { ok: [], chk: [], bad: [], no: [] };
    A.forEach(function (a) { var f = fitAirline(a), g = groupOf(a); G[g].push({ a: a, why: g === "bad" ? exceedPhrase(f) : "" }); });
    var d = fmt(state.L) + " × " + fmt(state.W) + " × " + fmt(state.H) + " " + state.unit;
    var wtxt = state.weight != null && state.weight !== "" ? fmt(state.weight) + " " + state.wunit : "—";
    var c = state.crate, h = "<h2>" + esc(M.title) + (c ? " · " + esc(M.pet[c.pet]) : "") + "</h2>";
    h += "<p>" + esc(tpl(M.size, { d: d, w: wtxt })) + "</p>";
    if (c && c.petOnly && state.weight != null) h += "<p>" + esc(M.petOnly) + "</p>";
    if (c && c.hold) h += "<p>" + esc(tpl(M.hold, { d: c.hold.map(function (x) { return fmt(fromCm(toCm(x, c.holdU), state.unit)); }).join(" × ") + " " + state.unit })) + "</p>";
    if (c && c.snub) h += "<p>" + esc(M.snub) + "</p>";
    if (c && c.mode) h += '<p class="cmp-m-mode" data-mode="' + c.mode + '"><b>' + esc(c.mode === "hold" ? M.modeHold : M.modeCabin) + "</b></p>";
    ["ok", "chk", "bad", "no"].forEach(function (g) {
      h += '<div class="cmp-m-grp is-' + g + '" data-group="' + g + '" data-count="' + G[g].length + '"><b>' + esc(tpl(M[g], { n: G[g].length })) + "</b>";
      if (!G[g].length) h += "<p>" + esc(M.none) + "</p>";
      else h += '<ul class="cmp-m-list">' + G[g].map(function (x) {
        var on = state.selected.indexOf(x.a.slug) >= 0;
        return '<li><button type="button" class="' + (on ? "is-on" : "") + '" data-slug="' + esc(x.a.slug) + '" data-match="1" aria-pressed="' + on + '" title="' + esc(M.add) + '">' + esc(x.a.short) + (x.why ? "<small>" + esc(x.why) + "</small>" : "") + "</button></li>";
      }).join("") + "</ul>";
      h += "</div>";
    });
    box.setAttribute("data-state", "match");
    box.innerHTML = h;
  }
  function tpl(s, v) { Object.keys(v).forEach(function (k) { s = String(s).split("{" + k + "}").join(v[k]); }); return s; }


  /* ---------- 2026-12-23: explicit cabin / hold-cargo verdict (6 languages) ---------- */
  var VT = {
    en: { cabin: "Cabin OK", hold: "Hold / Cargo only", none: "Not accepted", check: "Check with the airline", title: "Your carrier: cabin or hold?", cabinOnly: "cabin only", restricted: "hold/cargo not open to the general public" },
    fr: { cabin: "Cabine OK", hold: "Soute / Fret uniquement", none: "Non accepté", check: "À vérifier auprès de la compagnie", title: "Votre sac : cabine ou soute ?", cabinOnly: "cabine uniquement", restricted: "soute/fret non ouvert au grand public" },
    de: { cabin: "Kabine OK", hold: "Nur Frachtraum / Cargo", none: "Nicht akzeptiert", check: "Bei der Airline prüfen", title: "Ihre Tasche: Kabine oder Frachtraum?", cabinOnly: "nur Kabine", restricted: "Frachtraum/Cargo nicht für die Allgemeinheit" },
    es: { cabin: "Cabina OK", hold: "Solo bodega / carga", none: "No aceptado", check: "Consultar con la aerolínea", title: "Su transportín: ¿cabina o bodega?", cabinOnly: "solo cabina", restricted: "bodega/carga no disponible para el público general" },
    it: { cabin: "Cabina OK", hold: "Solo stiva / cargo", none: "Non accettato", check: "Da verificare con la compagnia", title: "Il vostro trasportino: cabina o stiva?", cabinOnly: "solo cabina", restricted: "stiva/cargo non aperto al pubblico" },
    ja: { cabin: "機内OK", hold: "貨物室 / 貨物のみ", none: "不可", check: "航空会社に要確認", title: "キャリー：機内か貨物室か", cabinOnly: "機内のみ", restricted: "一般向けの預け入れ・貨物なし" }
  };
  function vt() { return VT[locale()] || VT.en; }
  /* Hold / cargo open to ordinary passengers, read from the airline's own hold_text in the dataset.
     "no" = no public hold/cargo (none offered, cabin only, or military/government personnel only). */
  var HOLD_PUBLIC = {
    alaska: "yes", american: "yes", delta: "no", jetblue: "no", southwest: "no", united: "no",
    finnair: "yes", iberia: "yes", "ita-airways": "yes", sas: "yes", "air-premia": "yes", asiana: "yes",
    "jeju-air": "unknown", peach: "no", tway: "no", zipair: "no", "air-france": "yes", ana: "yes",
    "british-airways": "yes", jal: "yes", "korean-air": "yes", lufthansa: "yes", aeromexico: "yes",
    "air-canada": "yes", "air-transat": "yes", porter: "no", "viva-aerobus": "unknown", volaris: "yes",
    westjet: "yes", avelo: "no", breeze: "no", frontier: "no", hawaiian: "yes", "sun-country": "no",
    qantas: "yes", "thai-airways": "yes", "philippine-airlines": "yes", "air-india": "yes",
    "qatar-airways": "yes", emirates: "yes",
    "singapore-airlines": "yes", "air-new-zealand": "yes", latam: "yes", "aer-lingus": "yes", "eva-air": "yes", "etihad-airways": "yes", vueling: "no", "cathay-pacific": "yes", "virgin-australia": "yes", gol: "yes", avianca: "yes", copa: "yes", "china-airlines": "yes", "virgin-atlantic": "no", transavia: "yes"
  };
  function holdPublic(a) {
    if (HOLD_PUBLIC[a.slug]) return HOLD_PUBLIC[a.slug];
    var s = String(a.hold_text || "").trim().toLowerCase();
    if (!s || /^no\b/.test(s) || /cabin only/.test(s) || /to be confirmed/.test(s)) return /^no\b/.test(s) || /cabin only/.test(s) ? "no" : "unknown";
    return "yes";
  }
  function holdNote(a) {
    var s = String(a.hold_text || "").toLowerCase();
    if (holdPublic(a) !== "no") return "";
    if (/cabin only|carry-on/.test(s)) return vt().cabinOnly;
    if (/military|state department/.test(s)) return vt().restricted;
    return "";
  }
  /* kind: cabin | hold | none | check | idle */
  function carrierVerdict(a, fit) {
    fit = fit || fitAirline(a);
    if (!hasSize()) return { kind: "idle", label: "" };
    if (fit.status !== "nocabin") {
      if (fit.status === "ok") return { kind: "cabin", label: vt().cabin };
      if (fit.status === "amber" || fit.status === "unknown" || fit.status === "idle") return { kind: "check", label: vt().check };
    }
    var hp = holdPublic(a);
    if (hp === "yes") return { kind: "hold", label: vt().hold };
    if (hp === "no") return { kind: "none", label: vt().none, note: holdNote(a) };
    return { kind: "check", label: vt().check };
  }
  function verdictBadge(a, fit) {
    var v = carrierVerdict(a, fit);
    if (v.kind === "idle") return "";
    return '<p class="cmp-cv is-' + v.kind + '" data-cv="' + v.kind + '"><strong>' + esc(v.label) + "</strong>" +
      (v.note ? ' <span class="cmp-cv__note">(' + esc(v.note) + "</span>)" : "") + "</p>";
  }
  var VCSS = ".cmp-cv{margin:8px 0 6px;padding:7px 12px;border-radius:10px;font-size:.98rem;line-height:1.3;text-align:center;border:1.5px solid currentColor}" +
    ".cmp-cv strong{font-weight:800;letter-spacing:.01em}.cmp-cv__note{font-size:.78rem;font-weight:600;opacity:.9}" +
    ".cmp-cv.is-cabin{background:#d7efe2;color:#114b31;border-color:#3f9b6e}" +
    ".cmp-cv.is-hold{background:#efe1c6;color:#5c3d0c;border-color:#b98a3c}" +
    ".cmp-cv.is-none{background:#f7dada;color:#7a1c24;border-color:#c0505a}" +
    ".cmp-cv.is-check{background:#e4e9f0;color:#23374d;border-color:#7d90a8}" +
    ".cmp-cvsum{margin:12px 0;padding:12px 14px;border-radius:14px;border:1.5px solid rgba(217,183,101,.6);background:rgba(11,22,54,.55);text-align:left}" +
    ".cmp-cvsum h2{margin:0 0 8px;font-size:1.02rem}.cmp-cvsum ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}" +
    ".cmp-cvsum li{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:.9rem}" +
    ".cmp-cvsum li>b{font-weight:700}.cmp-cvsum .cmp-cv{margin:0;padding:4px 10px;font-size:.88rem}" +
    ".cmp-plansys{display:flex;justify-content:center;margin:16px 0 18px}" +
    ".cmp-plansys .pj3-btn{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:10px 26px;font-weight:700;text-decoration:none}";
  function renderVerdictSummary() {
    var bar = $("#cmpBar"); if (!bar) return;
    var box = $("#cmpVerdictSum");
    if (!box) {
      box = document.createElement("section"); box.id = "cmpVerdictSum"; box.className = "cmp-cvsum"; box.setAttribute("aria-live", "polite");
      bar.parentNode.insertBefore(box, bar.nextSibling);
    }
    if (bar.nextSibling !== box) bar.parentNode.insertBefore(box, bar.nextSibling); /* keep directly under the bar (renderMatch inserts its panel right after the bar) */
    if (!document.getElementById("cmp-cv-css")) { var st = document.createElement("style"); st.id = "cmp-cv-css"; st.textContent = VCSS; document.head.appendChild(st); }
    if (!hasSize()) { box.hidden = true; box.innerHTML = ""; return; }
    box.hidden = false;
    box.innerHTML = "<h2>" + esc(vt().title) + "</h2><ul>" + state.selected.map(function (slug) {
      var a = BY[slug]; if (!a) return "";
      var v = carrierVerdict(a);
      return '<li data-slug="' + esc(slug) + '"><b>' + esc(a.short) + '</b><span class="cmp-cv is-' + v.kind + '" data-cv="' + v.kind + '"><strong>' + esc(v.label) + "</strong>" +
        (v.note ? ' <span class="cmp-cv__note">(' + esc(v.note) + "</span>)" : "") + "</span></li>";
    }).join("") + "</ul>";
  }

  /* ---------- render ---------- */
  function toast(msg) {
    var el = $("#cmpToast");
    if (!el) return;
    el.textContent = msg;
    el.style.display = "block";
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.style.display = "none"; }, 2800);
  }

  function pillClass(cab) { return cab === "yes" ? "yes" : cab === "no" ? "no" : "check"; }
  function pillLabel(a) {
    if (a.cabin === "yes") return t("compare.ui.cabinYes");
    if (a.cabin === "no") return t("compare.ui.cabinNo");
    return t("compare.ui.cabinCheck");
  }

  function renderSelected() {
    var el = $("#cmpSelected");
    el.innerHTML = state.selected.map(function (slug) {
      var a = BY[slug];
      return '<span class="cmp-chip is-' + a.cabin + '">' +
        PLANE_ICO + '<span>' + esc(a.short) + "</span>" +
        '<button type="button" data-remove="' + esc(slug) + '" aria-label="' + esc(t("compare.ui.remove") + " " + a.short) + '">×</button></span>';
    }).join("") +
      '<button type="button" class="cmp-choose" id="cmpChoose" aria-expanded="' + (state.picker ? "true" : "false") + '">' +
      esc(t("compare.ui.choose")) + "</button>";
  }

  function renderPicker() {
    var box = $("#cmpPicker");
    box.hidden = !state.picker;
    var q = fold(state.query);
    var planes = A.filter(function (a) {
      if (state.region !== "all" && a.region !== state.region) return false;
      if (q && fold(a.name + " " + a.short + " " + a.slug).indexOf(q) < 0) return false;
      return true;
    });
    var pills = $("#cmpPills");
    pills.innerHTML = REGIONS.map(function (r) {
      return '<button type="button" data-region="' + r.id + '" class="' + (state.region === r.id ? "is-on" : "") + '">' + esc(t(r.labelKey)) + "</button>";
    }).join("");
    $("#cmpPlanes").innerHTML = planes.map(function (a) {
      var on = state.selected.indexOf(a.slug) >= 0;
      return '<button type="button" class="cmp-plane is-' + a.cabin + (on ? " is-on" : "") + '" data-slug="' + esc(a.slug) + '" aria-pressed="' + on + '">' +
        PLANE_ICO + '<span class="cmp-plane__name">' + esc(a.short) + '</span><span class="cmp-plane__dot"></span></button>';
    }).join("");
  }

  function renderBar() {
    $("#cmpBar").querySelectorAll("[data-preset]").forEach(function (b) {
      b.classList.toggle("is-on", b.getAttribute("data-preset") === state.preset);
    });
    $("#cL").value = state.L != null ? state.L : "";
    $("#cW").value = state.W != null ? state.W : "";
    $("#cH").value = state.H != null ? state.H : "";
    $("#cUcm").classList.toggle("is-on", state.unit === "cm");
    $("#cUin").classList.toggle("is-on", state.unit === "in");
    $("#cWt").value = state.weight != null ? state.weight : "";
    $("#cWkg").classList.toggle("is-on", state.wunit === "kg");
    $("#cWlb").classList.toggle("is-on", state.wunit === "lb");
  }

  function factRow(k, v, check) {
    return "<li><span class=\"k\">" + esc(k) + "</span><span class=\"v" + (check ? " is-check" : "") + "\">" + esc(v) + "</span></li>";
  }

  function verdictHtml(a, fit) {
    if (fit.status === "nocabin") {
      var it = currentIata();
      var dims = iataDimsLabel(it);
      var vars = { size: it.id, dims: dims };
      if (noHoldPets(a)) return { cls: "nocabin", html: esc(t("compare.ui.iataNoHold", vars)) };
      var fits = iataHoldFits(a, it);
      if (fits === true) return { cls: "ok", html: "<strong>" + esc(t("compare.ui.iataFits", vars)) + "</strong>" };
      if (fits === false) return { cls: "bad", html: "<strong>" + esc(t("compare.ui.iataExceeds", vars)) + "</strong>" };
      return { cls: "amber", html: esc(t("compare.ui.iataVaries", vars)) };
    }
    if (fit.status === "idle") return { cls: "idle", html: t("compare.ui.idle") };
    if (fit.status === "unknown") return { cls: "unknown", html: t("compare.ui.varies") };
    if (fit.status === "ok") return { cls: "ok", html: "<strong>" + esc(t("compare.ui.fits")) + "</strong>" };
    if (fit.status === "amber") {
      var msg = t("compare.ui.fitsSome");
      return { cls: "amber", html: "<strong>" + esc(msg) + "</strong>" };
    }
    var ex = exceedPhrase(fit);
    return { cls: "bad", html: "<strong>" + esc(t("compare.ui.exceeds")) + "</strong>" + (ex ? " " + esc(ex) : "") };
  }

  function renderBoard() {
    var board = $("#cmpBoard");
    var tabs = $("#cmpTabs");
    var cols = state.selected.length || 1;
    board.style.setProperty("--cols", String(cols));
    var items = state.selected.map(function (slug) { return { a: BY[slug], fit: fitAirline(BY[slug]) }; });
    var scale = sharedScale(items.map(function (it) { return it.fit; }));
    if (state.tab >= items.length) state.tab = 0;

    tabs.innerHTML = items.map(function (it, i) {
      return '<button type="button" data-tab="' + i + '" class="' + (i === state.tab ? "is-on" : "") + '">' + esc(it.a.short) + "</button>";
    }).join("");

    board.innerHTML = items.map(function (it, i) {
      var a = it.a, fit = it.fit;
      var v = verdictHtml(a, fit);
      var svg = drawSvg(a, fit, scale);
      return '<article class="cmp-col' + (i === state.tab ? " is-active" : "") + '" data-slug="' + esc(a.slug) + '" data-strictness="' + esc(a.strictness || "standard") + '">' +
        '<div class="cmp-col__hd"><h2>' + esc(a.short) + "</h2>" +
        '<span class="cmp-pill ' + pillClass(a.cabin) + '">' + esc(pillLabel(a)) + "</span>" +
        '<button type="button" class="cmp-col__x" data-remove="' + esc(a.slug) + '" aria-label="' + esc(t("compare.ui.remove") + " " + a.short) + '">×</button></div>' +
        '<div class="cmp-svgwrap">' + svg + "</div>" +
        (fit.status === "nocabin" ? iataSelectorHtml() : "") +
        verdictBadge(a, fit) +
        '<p class="cmp-verdict ' + v.cls + '">' + v.html + "</p>" +
        "<ul class=\"cmp-facts\">" +
        factRow(t("compare.ui.dims"), policyText(a, "size_text"), isCheck(a.size_text)) +
        factRow(t("compare.ui.weight"), policyText(a, "weight_text"), isCheck(a.weight_text)) +
        factRow(t("compare.ui.fee"), policyText(a, "fee_text"), isCheck(a.fee_text)) +
        factRow(t("compare.ui.hold"), policyText(a, "hold_text"), isCheck(a.hold_text)) +
        factRow(t("compare.ui.snub"), policyText(a, "snub_text"), isCheck(a.snub_text)) +
        factRow(t("compare.ui.verified"), policyText(a, "verified_text") || t("compare.ui.notlisted"), !a.verified_text) +
        "</ul>" +
        '<a class="cmp-guide" href="' + esc(guideUrl(a)) + '">' + esc(t("compare.ui.guide")) + "</a>" +
        "</article>";
    }).join("");
  }

  var dirty = false;
  function render(fromUser) {
    renderBar();
    renderSelected();
    renderPicker();
    renderBoard();
    renderMatch();
    renderVerdictSummary();
    if (fromUser || dirty) { dirty = true; writeUrl(); }
  }

  /* ---------- events ---------- */
  function toggleAirline(slug) { dirty = true;
    var i = state.selected.indexOf(slug);
    if (i >= 0) {
      if (state.selected.length === 1) return; // keep at least 1
      state.selected.splice(i, 1);
    } else {
      if (state.selected.length >= getMax()) {
        var dropped = state.selected.shift();
        toast(t("compare.ui.max3", { name: BY[dropped].short }));
      }
      state.selected.push(slug);
    }
    render();
  }

  function switchLenUnit(next) {
    if (next === state.unit) return;
    dirty = true;
    // convert current values
    function conv(n) {
      if (n == null || n === "" || isNaN(+n)) return n;
      var cm = state.unit === "cm" ? +n : +n * INCH;
      var out = next === "cm" ? cm : cm / INCH;
      return Math.round(out * 10) / 10;
    }
    state.L = conv(state.L); state.W = conv(state.W); state.H = conv(state.H);
    state.unit = next;
    state.preset = matchPreset();
    render();
  }
  function switchWtUnit(next) {
    if (next === state.wunit) return;
    dirty = true;
    if (state.weight != null && state.weight !== "" && !isNaN(+state.weight)) {
      var kg = state.wunit === "kg" ? +state.weight : +state.weight * LB;
      state.weight = Math.round((next === "kg" ? kg : kg / LB) * 10) / 10;
    }
    state.wunit = next;
    render();
  }
  function applyPreset(name) { dirty = true;
    var p = PRESETS[name][state.unit];
    state.L = p[0]; state.W = p[1]; state.H = p[2];
    state.preset = name;
    render();
  }

  function bind() {
    var root = $("#ppc-compare");
    root.addEventListener("click", function (e) {
      var pre = e.target.closest("[data-preset]");
      if (pre) { applyPreset(pre.getAttribute("data-preset")); return; }
      if (e.target.id === "cUcm" || e.target.closest("#cUcm")) { switchLenUnit("cm"); return; }
      if (e.target.id === "cUin" || e.target.closest("#cUin")) { switchLenUnit("in"); return; }
      if (e.target.id === "cWkg" || e.target.closest("#cWkg")) { switchWtUnit("kg"); return; }
      if (e.target.id === "cWlb" || e.target.closest("#cWlb")) { switchWtUnit("lb"); return; }
      var choose = e.target.closest("#cmpChoose");
      if (choose) { state.picker = !state.picker; render(); return; }
      var rem = e.target.closest("[data-remove]");
      if (rem) { toggleAirline(rem.getAttribute("data-remove")); return; }
      var mb = e.target.closest("#cmpMatch button[data-slug]");
      if (mb) { toggleAirline(mb.getAttribute("data-slug")); return; }
      var plane = e.target.closest(".cmp-plane[data-slug]");
      if (plane) { toggleAirline(plane.getAttribute("data-slug")); return; }
      var region = e.target.closest("[data-region]");
      if (region) { state.region = region.getAttribute("data-region"); render(); return; }
      var tab = e.target.closest("[data-tab]");
      if (tab) { state.tab = +tab.getAttribute("data-tab"); render(); return; }
      var iataBtn = e.target.closest("[data-iata]");
      if (iataBtn) {
        var id = iataBtn.getAttribute("data-iata");
        if (IATA[id]) { state.iata = id; render(); }
        return;
      }
    });
    ["cL", "cW", "cH"].forEach(function (id) {
      document.getElementById(id).addEventListener("input", function () {
        var k = id.slice(1); // L W H
        var v = this.value === "" ? null : +this.value;
        state[k] = v;
        state.preset = matchPreset();
        dirty = true;
        render();
      });
    });
    document.getElementById("cWt").addEventListener("input", function () {
      state.weight = this.value === "" ? null : +this.value;
      dirty = true;
      render();
    });
    document.getElementById("fQ").addEventListener("input", function () {
      state.query = this.value;
      renderPicker();
    });
  }

  window.PPCComparePro = {
    getMax: getMax,
    getSelected: function () { return state.selected.slice(); },
    setSelected: function (slugs) {
      var clean = (slugs || []).filter(function (s) { return BY[s]; }).slice(0, getMax());
      if (clean.length) { state.selected = clean; dirty = true; render(); }
    }
  };

  function init() {
    readUrl();
    bind();
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.addEventListener("ppc:lang", function () { render(); });
})();
