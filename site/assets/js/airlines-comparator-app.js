/* PetPolicyCheck airline comparator — Snowflake redesign, 2026-12-01
   Fit math uses only dimensions/weights parsed from the 35 verified airline pages. */
(function () {
  "use strict";
  var DATA = window.PPC_COMPARE;
  if (!DATA || !DATA.airlines) return;

  var A = DATA.airlines;
  var BY = {};
  A.forEach(function (a) { BY[a.slug] = a; });

  var INCH = 2.54;
  var LB = 0.45359237;
  var MAX = 3;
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
    L: 40, W: 25, H: 20,
    weight: null,
    preset: "small",
    region: "all",
    query: "",
    picker: false,
    tab: 0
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
  function fmtDelta(over, unit) {
    var primary = "+" + fmt(over) + " " + unit;
    if (unit === "in") return primary + " (+" + fmt(over * INCH) + " cm)";
    if (unit === "cm") return primary + " (+" + fmt(over / INCH) + " in)";
    if (unit === "lb") return primary + " (+" + fmt(over * LB) + " kg)";
    if (unit === "kg") return primary + " (+" + fmt(over / LB) + " lb)";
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
    var maxL = 55, maxH = 28;
    fits.forEach(function (f) {
      if (f.box) { maxL = Math.max(maxL, f.box.l); maxH = Math.max(maxH, f.box.h); }
      if (f.Lcm) { maxL = Math.max(maxL, f.Lcm); maxH = Math.max(maxH, f.Hcm); }
    });
    return { maxL: maxL * 1.15, maxH: Math.max(maxH * 1.35, 32) };
  }

  function drawSvg(a, fit, scale) {
    var W = 520, H = 188;
    var padL = 58, padR = 16, padT = 18, padB = 36;
    var innerW = W - padL - padR, innerH = H - padT - padB;
    var px = innerW / scale.maxL;
    var py = innerH / scale.maxH;
    // Use a single mm-scale so columns are comparable: pick the more restrictive of the two axes
    // Actually use independent px for L and H but SAME px-per-cm across columns via shared maxL/maxH.
    var box = fit.box;
    var isNo = a.cabin === "no";
    var floorY = padT + innerH;

    function x(cm) { return padL + cm * px; }
    function yH(cm) { return floorY - cm * py; }

    var parts = [];
    // Floor
    parts.push('<line x1="36" y1="' + floorY + '" x2="' + (W - 8) + '" y2="' + floorY + '" stroke="#8ab4e8" stroke-width="2" opacity=".7"/>');
    parts.push('<rect x="36" y="' + (floorY + 2) + '" width="' + (W - 44) + '" height="4" fill="#0f223d"/>');

    // Seat (in front of the under-seat bay, to the right)
    var seatX = W - padR - 86;
    var seatY = floorY - 86;
    parts.push('<g fill="none" stroke="#9eb0c6" stroke-width="2" stroke-linejoin="round">');
    parts.push('<rect x="' + seatX + '" y="' + (floorY - 16) + '" width="72" height="16" rx="2" fill="#1a2c45" stroke="#9eb0c6"/>'); // cushion
    parts.push('<path d="M' + (seatX + 58) + ' ' + (floorY - 16) + ' L' + (seatX + 66) + ' ' + (seatY) + ' L' + (seatX + 80) + ' ' + (seatY + 6) + ' L' + (seatX + 70) + ' ' + (floorY - 16) + ' Z" fill="#152338"/>'); // back
    parts.push('</g>');
    parts.push('<text x="' + (seatX + 36) + '" y="' + (seatY - 4) + '" fill="#9eb0c6" font-size="9" text-anchor="middle" font-family="Inter,system-ui,sans-serif">' + esc(t("compare.ui.seat")) + "</text>");

    if (isNo) {
      // Cargo belly
      var bx = 70, by = floorY - 70, bw = 210, bh = 70;
      parts.push('<path d="M' + bx + ' ' + (by + 16) + ' Q' + (bx + bw / 2) + ' ' + (by - 18) + ' ' + (bx + bw) + ' ' + (by + 16) + ' L' + (bx + bw) + ' ' + (by + bh) + ' L' + bx + ' ' + (by + bh) + ' Z" fill="#122037" stroke="#8ab4e8" stroke-width="1.6"/>');
      parts.push('<rect x="' + (bx + 40) + '" y="' + (by + 22) + '" width="130" height="36" rx="3" fill="none" stroke="#8ab4e8" stroke-dasharray="4 3"/>');
      parts.push('<text x="' + (bx + bw / 2) + '" y="' + (by + 44) + '" fill="#8ab4e8" font-size="11" text-anchor="middle" font-family="Inter,system-ui,sans-serif">' + esc(t("compare.ui.cargoBelly")) + "</text>");
      return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(t("compare.ui.nocabin")) + '">' + parts.join("") + "</svg>";
    }

    if (!box) {
      parts.push('<text x="' + (padL + innerW / 2) + '" y="' + (padT + innerH / 2) + '" fill="#e8b86d" font-size="12" text-anchor="middle" font-family="Inter,system-ui,sans-serif">' + esc(t("compare.ui.varies")) + "</text>");
      return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img">' + parts.join("") + "</svg>";
    }

    var bayX = padL;
    var bayW = box.l * px;
    var bayH = box.h * py;
    var bayY = floorY - bayH;
    // Keep bay from colliding with the seat: cap width
    var maxBay = seatX - padL - 8;
    if (bayW > maxBay) {
      // scale already shared; just let it sit, seat may overlap slightly on huge L — nudge seat
    }

    parts.push('<rect x="' + bayX + '" y="' + bayY + '" width="' + bayW + '" height="' + bayH + '" fill="rgba(138,180,232,.16)" stroke="#f0c45a" stroke-width="1.6"/>');
    // dimension labels for the airline bay
    parts.push('<text x="' + (bayX + bayW / 2) + '" y="' + (floorY + 14) + '" fill="#f0c45a" font-size="10" text-anchor="middle" font-family="Inter,system-ui,sans-serif">' + esc(fmt(fromCm(box.l, state.unit)) + " " + state.unit + " " + t("compare.ui.axisL")) + "</text>");
    parts.push('<text x="' + (bayX - 6) + '" y="' + (bayY + bayH / 2) + '" fill="#f0c45a" font-size="10" text-anchor="end" dominant-baseline="middle" font-family="Inter,system-ui,sans-serif">' + esc(fmt(fromCm(box.h, state.unit)) + " " + state.unit) + "</text>");

    if (fit.status !== "idle" && fit.Lcm && fit.Hcm) {
      // Place carrier: depth uses L (or W if rotating is a better fit)
      var useSwap = (fit.Lcm > box.l + 1e-6 && fit.Wcm <= box.l + 1e-6 && fit.Lcm <= box.w + 1e-6);
      var cL = useSwap ? fit.Wcm : fit.Lcm;
      var cW = useSwap ? fit.Lcm : fit.Wcm;
      var cH = fit.Hcm;
      var cWv = cL * px, cHv = cH * py;
      var cY = floorY - cHv;
      var color = fit.status === "ok" ? "#7dcea0" : fit.status === "amber" ? "#e8b86d" : "#e07a7a";
      var fill = fit.status === "ok" ? "rgba(125,206,160,.35)" : fit.status === "amber" ? "rgba(232,184,109,.3)" : "rgba(224,122,122,.35)";
      parts.push('<rect x="' + bayX + '" y="' + cY + '" width="' + cWv + '" height="' + cHv + '" fill="' + fill + '" stroke="' + color + '" stroke-width="2"/>');
      parts.push('<text x="' + (bayX + cWv / 2) + '" y="' + (cY + cHv / 2 + 4) + '" fill="' + color + '" font-size="10" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="700">' + esc(t("compare.ui.carrierBox")) + "</text>");
      if (cH > box.h + 1e-6) {
        var dH = fromCm(cH - box.h, state.unit);
        parts.push('<text x="' + (bayX + cWv + 6) + '" y="' + (cY + 10) + '" fill="#e07a7a" font-size="10" font-weight="700" font-family="Inter,system-ui,sans-serif">' + esc(fmtDelta(dH, state.unit)) + '</text>');
      }
      if (cL > box.l + 1e-6) {
        var dL = fromCm(cL - box.l, state.unit);
        parts.push('<text x="' + (bayX + bayW + 4) + '" y="' + (cY + cHv - 4) + '" fill="#e07a7a" font-size="10" font-weight="700" font-family="Inter,system-ui,sans-serif">' + esc(fmtDelta(dL, state.unit)) + '</text>');
      }
    }

    if (a.size_mode === "recommended" || a.size_mode === "varies") {
      var note = a.size_mode === "recommended" ? t("compare.ui.recommended") : t("compare.ui.varies");
      parts.push('<text x="' + (padL) + '" y="14" fill="#e8b86d" font-size="9" font-family="Inter,system-ui,sans-serif">' + esc(note) + "</text>");
    }
    if (a.size_mode === "partial") {
      parts.push('<text x="' + padL + '" y="14" fill="#e8b86d" font-size="9" font-family="Inter,system-ui,sans-serif">' + esc(t("compare.ui.partial")) + "</text>");
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(a.short + " " + t("compare.ui.diagram")) + '">' + parts.join("") + "</svg>";
  }

  /* ---------- URL state ---------- */
  function readUrl() {
    var p = new URLSearchParams(location.search);
    if (p.get("a")) {
      var slugs = p.get("a").split(",").map(function (s) { return s.trim(); }).filter(function (s) { return BY[s]; }).slice(0, MAX);
      if (slugs.length) state.selected = slugs;
    }
    if (p.get("u") === "in" || p.get("u") === "cm") state.unit = p.get("u");
    if (p.get("wu") === "lb" || p.get("wu") === "kg") state.wunit = p.get("wu");
    ["L", "W", "H"].forEach(function (k) {
      if (p.get(k) && !isNaN(+p.get(k))) state[k] = +p.get(k);
    });
    if (p.get("wt") != null && p.get("wt") !== "" && !isNaN(+p.get("wt"))) state.weight = +p.get("wt");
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
      history.replaceState(null, "", location.pathname + "?" + p.toString() + location.hash);
    } catch (e) {}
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
    if (fit.status === "nocabin") return { cls: "nocabin", html: t("compare.ui.nocabin") };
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
      return '<article class="cmp-col' + (i === state.tab ? " is-active" : "") + '" data-slug="' + esc(a.slug) + '">' +
        '<div class="cmp-col__hd"><h2>' + esc(a.short) + "</h2>" +
        '<span class="cmp-pill ' + pillClass(a.cabin) + '">' + esc(pillLabel(a)) + "</span>" +
        '<button type="button" class="cmp-col__x" data-remove="' + esc(a.slug) + '" aria-label="' + esc(t("compare.ui.remove") + " " + a.short) + '">×</button></div>' +
        '<div class="cmp-svgwrap">' + svg + "</div>" +
        '<p class="cmp-verdict ' + v.cls + '">' + v.html + "</p>" +
        "<ul class=\"cmp-facts\">" +
        factRow(t("compare.ui.dims"), displayText(a.size_text), isCheck(a.size_text)) +
        factRow(t("compare.ui.weight"), displayText(a.weight_text), isCheck(a.weight_text)) +
        factRow(t("compare.ui.fee"), displayText(a.fee_text), isCheck(a.fee_text)) +
        factRow(t("compare.ui.hold"), displayText(a.hold_text), isCheck(a.hold_text)) +
        factRow(t("compare.ui.snub"), displayText(a.snub_text), isCheck(a.snub_text)) +
        factRow(t("compare.ui.verified"), a.verified_text || t("compare.ui.notlisted"), !a.verified_text) +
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
    if (fromUser || dirty) { dirty = true; writeUrl(); }
  }

  /* ---------- events ---------- */
  function toggleAirline(slug) { dirty = true;
    var i = state.selected.indexOf(slug);
    if (i >= 0) {
      if (state.selected.length === 1) return; // keep at least 1
      state.selected.splice(i, 1);
    } else {
      if (state.selected.length >= MAX) {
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
      var plane = e.target.closest(".cmp-plane[data-slug]");
      if (plane) { toggleAirline(plane.getAttribute("data-slug")); return; }
      var region = e.target.closest("[data-region]");
      if (region) { state.region = region.getAttribute("data-region"); render(); return; }
      var tab = e.target.closest("[data-tab]");
      if (tab) { state.tab = +tab.getAttribute("data-tab"); render(); return; }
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

  function init() {
    readUrl();
    bind();
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.addEventListener("ppc:lang", function () { render(); });
})();
