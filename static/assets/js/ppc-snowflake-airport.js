/* WDDE-45 Snowflake Airport /airlines/ (preview 20261201sf1).
   View 1: zoomable snowflake airport (fit + centred on load, wheel zoom at cursor up to 3x, drag pan,
   pinch + one-finger pan, tap-safe), filter that highlights planes. View 2: aircraft Cabin + Hold
   diagram in a modal. Every rule text comes from #snowflake-data, which tools/build_snowflake_airport.py
   copies verbatim from the 35 verified /airlines/<slug>.html pages. No figure is computed or invented here. */
(function () {
  "use strict";
  var dataEl = document.getElementById("snowflake-data");
  var vp = document.getElementById("sf-vp"), stage = document.getElementById("sf-stage");
  if (!dataEl || !vp || !stage) return;
  var DATA = JSON.parse(dataEl.textContent), BY = {};
  DATA.forEach(function (a) { BY[a.slug] = a; });
  var svg = stage.querySelector("svg");
  var W = +svg.getAttribute("width"), H = +svg.getAttribute("height");
  var planes = [].slice.call(svg.querySelectorAll(".sf-plane"));
  var GATE = {};
  planes.forEach(function (p) {
    var g = p.querySelector(".sf-gate");
    GATE[p.getAttribute("data-slug")] = g ? g.textContent.trim() : "";
  });
  var CONC = {};
  [].forEach.call(svg.querySelectorAll(".sf-conc"), function (t) { var s = t.textContent; CONC[s.charAt(0)] = s; });

  /* ---------- viewer ---------- */
  var st = { s: 1, tx: 0, ty: 0, fit: 1, vw: 0, vh: 0, max: 3 };
  var topExtra = 0, zoneAnchors = [];
  var bOut = document.querySelector('.sf-zb[data-z="out"]'), bIn = document.querySelector('.sf-zb[data-z="in"]'), bFit = document.querySelector('.sf-zb[data-z="reset"]');
  function clamp() {
    st.s = Math.max(st.fit, Math.min(st.max, st.s));
    var cw = W * st.s, ch = H * st.s;
    st.tx = cw <= st.vw ? (st.vw - cw) / 2 : Math.min(0, Math.max(st.vw - cw, st.tx));
    if (topExtra > 0) {
      var baseH = st.vh - topExtra - (st.bottomExtra || 0);
      st.ty = ch <= baseH + .01 ? topExtra + (baseH - ch) / 2 : Math.min(topExtra, Math.max(st.vh - ch, st.ty));
    } else {
      st.ty = ch <= st.vh ? (st.vh - ch) / 2 : Math.min(0, Math.max(st.vh - ch, st.ty));
    }
  }
  function apply() {
    clamp();
    stage.style.transform = "translate(" + st.tx.toFixed(2) + "px," + st.ty.toFixed(2) + "px) scale(" + st.s.toFixed(4) + ")";
    var zoomed = st.s > st.fit * 1.001;
    vp.classList.toggle("is-zoomed", zoomed);
    vp.setAttribute("data-zoom", (st.s / st.fit).toFixed(2));
    if (bOut) bOut.disabled = !zoomed;
    if (bFit) bFit.disabled = !zoomed;
    if (bIn) bIn.disabled = st.s >= st.max - 1e-3;
    if (zoneAnchors.length) moveZones();
  }
  function zoomAt(f, cx, cy) {
    var ns = Math.max(st.fit, Math.min(st.max, st.s * f)), k = ns / st.s;
    st.tx = cx - (cx - st.tx) * k; st.ty = cy - (cy - st.ty) * k; st.s = ns; apply();
  }
  /* 2026-12-11 (Marc): three regional stars. since 2026-12-24 (triangle follow-up) both layouts are the same compact triangle: A top-left, E top-right, P bottom-centre; the builder
     writes both layouts (data-row / data-col on the svg, data-row-t / data-col-t on each star). */
  var stars = [].slice.call(svg.querySelectorAll(".sf-star"));
  var activeLayout = "row";
  function arrange(mob) {
    var k = mob ? (window.innerWidth <= 350 && svg.hasAttribute("data-tiny") ? "tiny" : "col") : "row", d = (svg.getAttribute("data-" + k) || "").split(" ");
    if (!stars.length || d.length < 2) return;
    activeLayout = k;
    W = +d[0]; H = +d[1];
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("width", W); svg.setAttribute("height", H);
    stars.forEach(function (g) { g.setAttribute("transform", g.getAttribute("data-" + k + "-t")); });
    if (svg.hasAttribute("data-fonts")) {
      var f = svg.getAttribute("data-fonts").split(" ")[["row", "col", "tiny"].indexOf(k)].split(",");
      svg.style.setProperty("--sf-name-size", f[0] + "px");
      svg.style.setProperty("--sf-gate-size", f[1] + "px");
      svg.setAttribute("data-active-layout", k);
      planes.forEach(function (a) {
        var p = a.querySelector("g[data-row]"), t = a.querySelector(".sf-lab");
        var pad = a.querySelector(".sf-pad[data-pad]");
        if (pad) pad.setAttribute("r", pad.getAttribute("data-pad").split(" ")[["row", "col", "tiny"].indexOf(k)]);
        if (p) p.setAttribute("transform", p.getAttribute("data-" + k));
        if (t) {
          var v = t.getAttribute("data-" + k).split(" ");
          t.setAttribute("x", v[0]); t.setAttribute("y", v[1]); t.setAttribute("text-anchor", v[2]);
        }
      });
    }
  }
  /* Stacked layout: reserve only the space the next title needs, in screen pixels. */
  function compactStack(vw) {
    if (!svg.hasAttribute("data-tiny") || !zoneList) return;
    var k = activeLayout, scale = vw / W;
    var fs = window.innerWidth <= 620 ? 14 : 16;
    var cursor = 30;
    ["A", "E", "P"].forEach(function (c, i) {
      var g = stars.filter(function (x) { return x.getAttribute("data-c") === c; })[0];
      var b = g.getAttribute("data-" + k + "-b").split(" ").map(Number);
      var m = /translate\(\s*([-\d.]+)[ ,]+([-\d.]+)\s*\)/.exec(g.getAttribute("data-" + k + "-t"));
      var z = zoneList.querySelector('.sf-zones__t[data-c="' + c + '"]');
      if (i > 0) {
        var parent = z.parentNode;
        var saved = z.getAttribute("style");
        var added = false;
        if (!zoneList.classList.contains("sf-zones--map")) {
          vp.appendChild(zoneList); zoneList.classList.add("sf-zones--map"); added = true;
        }
        z.style.fontSize = fs + "px";
        z.style.width = "max-content";
        var natural = z.getBoundingClientRect().width;
        z.style.width = Math.ceil(Math.min(natural + 1, vw - 8)) + "px";
        var th = Math.max(z.getBoundingClientRect().height, fs * 1.3 * 1.25 + 2);
        if (saved === null) z.removeAttribute("style"); else z.setAttribute("style", saved);
        if (added) {
          zoneList.classList.remove("sf-zones--map");
          zoneHome.insertBefore(zoneList, zoneWrap);
        }
        cursor += (th + 6 + 12) / scale;
      }
      var y = cursor - b[1];
      g.setAttribute("transform", "translate(" + m[1] + " " + y.toFixed(2) + ")");
      cursor = y + b[3];
    });
    H = cursor + 30;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("height", H);
  }
  /* 29 Dec 2026: HTML zone titles directly above their own star. The map itself keeps its original scale;
     extra height is added above it only to give the two upper titles room. */
  var zoneList = document.querySelector(".sf-zones");
  var zoneWrap = zoneList && zoneList.parentNode ? zoneList.parentNode.querySelector(".sf-mapwrap") : null;
  var zoneHome = zoneList ? zoneList.parentNode : null;

  function moveZones() {
    zoneAnchors.forEach(function (a) {
      a.el.style.left = (st.tx + a.x * st.s + a.dx).toFixed(2) + "px";
      a.el.style.top = (st.ty + a.y * st.s + a.dy).toFixed(2) + "px";
    });
  }
  function resetZones() {
    topExtra = 0; zoneAnchors = [];
    if (!zoneList) return;
    zoneList.classList.remove("sf-zones--map");
    if (zoneList.parentNode !== zoneHome) zoneHome.insertBefore(zoneList, zoneWrap);
    [].forEach.call(zoneList.children, function (z) {
      z.style.left = ""; z.style.top = ""; z.style.width = ""; z.style.fontSize = "";
    });
  }
  function sizeCentres() {
    if (!stars.length) return;
    var fs = Math.max(150, Math.ceil(14.5 / st.fit));
    stars.forEach(function (g) {
      var k = g.querySelector(".sf-hall-k");
      if (k) k.style.fontSize = fs + "px";
    });
  }
  function crosses(a, b, gap) {
    gap = gap || 0;
    return a[0] < b[2] + gap && a[2] > b[0] - gap && a[1] < b[3] + gap && a[3] > b[1] - gap;
  }
  function segmentCrosses(s, b) {
    var t0 = 0, t1 = 1, x = s[0], y = s[1], dx = s[2] - x, dy = s[3] - y;
    var p = [-dx, dx, -dy, dy], q = [x - b[0] + 2, b[2] + 2 - x, y - b[1] + 2, b[3] + 2 - y];
    for (var i = 0; i < 4; i++) {
      if (p[i] === 0) { if (q[i] < 0) return false; }
      else {
        var t = q[i] / p[i];
        if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
        else { if (t < t0) return false; if (t < t1) t1 = t; }
      }
    }
    return true;
  }

  function setupZones(baseH) {
    if (!zoneList || !stars.length || !zoneWrap) return;
    var small = window.innerWidth <= 620;
    var titles = [].slice.call(zoneList.querySelectorAll(".sf-zones__t"));
    var byC = {};
    stars.forEach(function (g) {
      var m = /translate\(\s*([-\d.]+)[ ,]+([-\d.]+)\s*\)/.exec(g.getAttribute("transform") || "");
      if (m) byC[g.getAttribute("data-c")] = { g: g, x: +m[1], y: +m[2] };
    });
    vp.appendChild(zoneList);
    zoneList.classList.add("sf-zones--map");
    var fs = window.innerWidth >= 1200 ? 18 : (small ? 14 : 16);
    var scale = st.fit;
    var sep = (byC.E.x - byC.A.x) * scale;
    var mid = st.tx + (byC.A.x + byC.E.x) / 2 * scale;

    function limits(c) {
      /* stacked column layout on narrow screens: each title is centred over its own star */
      if (window.innerWidth <= 820) return [4, st.vw - 4];
      if (c === "A") return [4, mid - 5];
      if (c === "E") return [mid + 5, st.vw - 4];
      return [4, st.vw - 4];
    }
    function setWidth(z, w) { z.style.width = Math.ceil(w) + "px"; }
    function natural(z) {
      z.style.width = "max-content";
      var w = z.getBoundingClientRect().width;
      return w;
    }
    // Keep each region letter attached to its separator when a long title wraps.
    titles.forEach(function (z) {
      [].forEach.call(z.childNodes, function (n) {
        if (n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/^\s*·\s*/, "\u00a0· ");
      });
    });
    titles.forEach(function (z) {
      var c = z.getAttribute("data-c"), lim = limits(c);
      z.style.fontSize = fs + "px";
      var w = natural(z), max = lim[1] - lim[0];
      if (c === "P") max = Math.min(max, small ? Math.max(120, st.vw * .62) : Math.max(300, sep * .72));
      // Wrap long upper titles so that they stay centred over their own star.
      if (c === "A" || c === "E") {
        var centre = st.tx + byC[c].x * scale;
        var centred = 2 * Math.min(centre - lim[0], lim[1] - centre);
        if (w > centred + 4) max = Math.min(max, Math.max(centred, Math.min(w, Math.ceil(w / 2) + fs * 3)));
        // On narrow screens, keep a short title on one line rather than leaving its letter alone.
        if (small && w <= lim[1] - lim[0] && w <= centred + 60) max = lim[1] - lim[0];
      }
      z._max = max;
      z._natural = w;
      if (w <= max) setWidth(z, w + 1);
      else if (small) setWidth(z, max);
      else {
        // Balance a long title over two lines when possible.
        var lines = Math.ceil(w / max);
        setWidth(z, Math.min(max, w / lines + fs * 3));
      }
    });

    // Find the highest visible point of each star, excluding the hidden original SVG title.
    function point(e, x, y) {
      var p = svg.createSVGPoint(); p.x = x; p.y = y;
      var q = p.matrixTransform(e.getScreenCTM()), v = vp.getBoundingClientRect();
      return [q.x - v.left - vp.clientLeft, q.y - v.top - vp.clientTop];
    }
    var apex = {};
    Object.keys(byC).forEach(function (c) {
      var g = byC[c].g;
      var top = -758;
      try {
        var bb = g.getBBox();
        if (bb && isFinite(bb.y)) top = bb.y;
      } catch (e) {}
      var stored = g.getAttribute("data-" + activeLayout + "-b");
      if (stored) top = +stored.split(" ")[1];
      apex[c] = byC[c].y + top;
    });

    if (window.innerWidth <= 820 && svg.hasAttribute("data-tiny")) {
      // Fixed, centred titles directly above their own stacked star.
      function stackWidth(z) {
        var w = z._natural;
        setWidth(z, Math.min(w + 1, st.vw - 8));
      }
      titles.forEach(stackWidth);
      var cursor = 30;
      ["A", "E", "P"].forEach(function (c, i) {
        var star = byC[c];
        var bb = star.g.getAttribute("data-" + activeLayout + "-b").split(" ").map(Number);
        var z = titles.filter(function (t) { return t.getAttribute("data-c") === c; })[0];
        if (i > 0) cursor += (z.getBoundingClientRect().height + 6 + 14) / scale;
        star.y = cursor - bb[1];
        star.g.setAttribute("transform", "translate(" + star.x + " " + star.y.toFixed(2) + ")");
        apex[c] = cursor;
        cursor = star.y + bb[3];
      });
      H = cursor + 30;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("height", H);
      stage.style.height = H + "px";
      var first = titles.filter(function (t) { return t.getAttribute("data-c") === "A"; })[0];
      var stackExtra = Math.max(1, Math.ceil(first.getBoundingClientRect().height + 14 - 30 * scale));
      topExtra = stackExtra;
      st.vh = Math.ceil(H * scale) + stackExtra;
      vp.style.height = st.vh + "px";
      st.tx = 0; st.ty = 0; apply();
      titles.forEach(function (z) {
        var c = z.getAttribute("data-c"), star = byC[c];
        var w = z.getBoundingClientRect().width, h = z.getBoundingClientRect().height;
        var left = Math.max(4, Math.min(st.vw - 4 - w, st.tx + star.x * scale - w / 2));
        zoneAnchors.push({
          el: z, x: star.x, y: apex[c],
          dx: left - (st.tx + star.x * scale),
          dy: -h - 6
        });
      });
      moveZones();
      return;
    }
    var extra = 0;
    st.bottomExtra = svg.hasAttribute("data-tiny") && window.innerWidth > 820 ? 24 : 0;
    ["A", "E"].forEach(function (c) {
      var z = titles.filter(function (t) { return t.getAttribute("data-c") === c; })[0];
      var h = z.getBoundingClientRect().height;
      var available = st.ty + apex[c] * scale;
      extra = Math.max(extra, Math.ceil(h + 18 - available));
    });
    extra = Math.max(1, extra);
    topExtra = extra;
    st.vh = baseH + extra + st.bottomExtra;
    vp.style.height = st.vh + "px";
    st.tx = 0; st.ty = 0; apply();

    var obstacles = [], segments = [];
    function collect() {
      obstacles = []; segments = [];
      var v = vp.getBoundingClientRect(), ox = v.left + vp.clientLeft, oy = v.top + vp.clientTop;
      svg.querySelectorAll(".sf-star .sf-lab,.sf-star .sf-pad,.sf-star .sf-ac,.sf-star .sf-cap,.sf-star .sf-hall-c,.sf-star .sf-hall").forEach(function (e) {
        var r = e.getBoundingClientRect();
        if (r.width || r.height) obstacles.push([r.left - ox, r.top - oy, r.right - ox, r.bottom - oy]);
      });
      svg.querySelectorAll(".sf-star .sf-spine,.sf-star .sf-arm").forEach(function (e) {
        var a = point(e, +e.getAttribute("x1"), +e.getAttribute("y1"));
        var b = point(e, +e.getAttribute("x2"), +e.getAttribute("y2"));
        segments.push([a[0], a[1], b[0], b[1]]);
      });
      svg.querySelectorAll(".sf-star .sf-ring").forEach(function (e) {
        var ps = [].map.call(e.points, function (p) { return point(e, p.x, p.y); });
        ps.forEach(function (p, i) { var q = ps[(i + 1) % ps.length]; segments.push([p[0], p[1], q[0], q[1]]); });
      });
      var hint = zoneWrap.querySelector(".sf-hint") || vp.querySelector(".sf-hint");
      if (hint && getComputedStyle(hint).position === "absolute") {
        var hr = hint.getBoundingClientRect();
        obstacles.push([hr.left - ox, hr.top - oy, hr.right - ox, hr.bottom - oy]);
      }
    }
    collect();

    var placed = [];
    function find(z) {
      var c = z.getAttribute("data-c"), star = byC[c], lim = limits(c);
      var cx = st.tx + star.x * scale, top = st.ty + apex[c] * scale;
      var widths = [];
      var current = parseFloat(z.style.width);
      widths.push(current);
      if (z._natural > current + 2 || small) {
        var keepLine = small && z._natural <= z._max;
        [1, .85, .7, .55, .45].forEach(function (f) { widths.push(Math.ceil(Math.min(z._max, z._natural + 1) * f)); });
      }
      if (c === "P") {
        widths.push(Math.ceil(Math.min(z._natural + 1, z._max)));
      }
      var best = null;
      widths.forEach(function (w) {
        if (w < Math.min(80, z._natural)) return;
        setWidth(z, w);
        // Do not split a word just to fit a narrower candidate.
        if (z.scrollWidth > z.clientWidth + 1) return;
        var h = z.offsetHeight, actualW = z.getBoundingClientRect().width;
        var left = cx - actualW / 2;
        left = Math.max(lim[0], Math.min(lim[1] - actualW, left));
        var maxUp = top - h - 3;
        for (var d = 5; d <= maxUp; d += 2) {
          var y = top - h - d;
          var b = [left, y, left + actualW, y + h];
          var bad = false, i;
          for (i = 0; i < obstacles.length && !bad; i++) if (crosses(b, obstacles[i], 2)) bad = true;
          for (i = 0; i < placed.length && !bad; i++) if (crosses(b, placed[i], 4)) bad = true;
          for (i = 0; i < segments.length && !bad; i++) if (segmentCrosses(segments[i], b)) bad = true;
          if (!bad) {
            // Prefer a title close to its star; penalise extra lines and horizontal displacement lightly.
            var off = Math.abs(left + actualW / 2 - cx);
            var score = d + Math.max(0, h - fs * 1.5) * .22 + off * .08;
            if (keepLine && w > z._natural) score -= 8;
            if (!best || score < best.score) best = { score: score, box: b, w: w, h: h, d: d };
            break;
          }
        }
      });
      return best;
    }

    var ok = true;
    function place(z) {
      var c = z.getAttribute("data-c");
      var best = find(z);
      if (!best) { ok = false; z._found = null; return null; }
      setWidth(z, best.w);
      z._found = best;
      placed.push(best.box);
      return best;
    }
    titles.forEach(function (z) { if (z.getAttribute("data-c") !== "P") place(z); });

    // If neighbouring labels occupy the space above P, move only the whole P star down.
    // The map scale and the size of every star remain unchanged.
    var pz = titles.filter(function (z) { return z.getAttribute("data-c") === "P"; })[0];
    var originalH = H, originalPY = byC.P.y, originalPX = byC.P.x;
    var originalPTransform = byC.P.g.getAttribute("transform");
    var initialVH = st.vh;
    function shiftPacific(px) {
      var units = px / scale;
      byC.P.y = originalPY + units;
      apex.P = initialPTop + units;
      byC.P.g.setAttribute("transform", px ? "translate(" + originalPX + " " + byC.P.y.toFixed(2) + ")" : originalPTransform);
      H = originalH + units;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("height", H);
      stage.style.height = H + "px";
      st.vh = initialVH + px;
      vp.style.height = st.vh + "px";
      st.tx = 0; st.ty = 0; apply();
      collect();
    }
    var initialPTop = apex.P;
    var pFirst = find(pz);
    if (!pFirst || pFirst.d > 11) {
      var savedWidth = pz.style.width;
      var limitShift = small ? 100 : 160;
      for (var shift = 6; shift <= limitShift; shift += 6) {
        shiftPacific(shift);
        var testWidth = Math.ceil(Math.min(pz._natural + 1, pz._max));
        var candidateWidths = [testWidth, Math.ceil(testWidth * .55)];
        var direct = false;
        for (var ci = 0; ci < candidateWidths.length && !direct; ci++) {
          pz.style.width = candidateWidths[ci] + "px";
          var ph = pz.offsetHeight, pw = pz.getBoundingClientRect().width;
          var pcx = st.tx + byC.P.x * scale;
          var pb = [pcx - pw / 2, st.ty + apex.P * scale - ph - 5, pcx + pw / 2, st.ty + apex.P * scale - 5];
          direct = !obstacles.some(function (o) { return crosses(pb, o, 2); }) &&
                   !placed.some(function (o) { return crosses(pb, o, 4); }) &&
                   !segments.some(function (sg) { return segmentCrosses(sg, pb); });
        }
        if (direct) break;
      }
      pz.style.width = savedWidth;
      var after = find(pz);
      if (!after || after.d > 11) {
        shiftPacific(0);
        pz.style.width = savedWidth;
      }
    }
    titles.forEach(function (z) {
      if (z.getAttribute("data-c") === "P") {
        var bestP = place(z);
        if (small && bestP && bestP.d > 14) ok = false;
      }
    });
    if (!ok && small) {
      shiftPacific(0);
      resetZones();
      st.vh = baseH; vp.style.height = baseH + "px";
      st.tx = 0; st.ty = 0; apply();
      return;
    }
    titles.forEach(function (z) {
      var c = z.getAttribute("data-c"), star = byC[c], f = z._found;
      if (!f) return;
      zoneAnchors.push({
        el: z, x: star.x, y: apex[c],
        dx: f.box[0] - (st.tx + star.x * scale),
        dy: f.box[1] - (st.ty + apex[c] * scale)
      });
    });
    moveZones();
  }
  function layout() {
    resetZones();
    st.bottomExtra = 0;
    var vw = vp.clientWidth || 1000, mob = window.innerWidth <= 820, vh;
    arrange(mob);
    if (mob) compactStack(vw);
    stage.style.width = W + "px"; stage.style.height = H + "px";
    /* WDDE-210 follow-up (Marc 24/12/2026): triangle of 3 stars, landscape viewBox. The viewport stays
       compact on desktop (at most 680 px, and within the window) so all 3 stars are fitted in one frame
       on load; zoom / pan / 1:1 fit then let the visitor read the labels. Mobile keeps the map aspect. */
    if (mob) {
      vh = Math.round(vw * H / W);
    } else if (svg.hasAttribute("data-tiny")) {
      /* Use the full map width so airline names remain readable on desktop and landscape tablets. */
      vh = Math.max(560, Math.round(vw * H / W));
    } else {
      /* fixed compact height (560-680 px): the map starts below the hero, so sizing to the window's
         remaining space would shrink it to the 420 px floor and make the labels tiny. */
      vh = Math.max(560, Math.min(680, Math.round(vw * H / W)));
    }
    vp.style.height = vh + "px";
    st.vw = vw; st.vh = vh;
    st.fit = Math.min(vw / W, vh / H);
    st.max = st.fit * 3; st.s = st.fit; st.tx = 0; st.ty = 0; apply();
    sizeCentres();
    setupZones(vh);
  }
  [].forEach.call(document.querySelectorAll(".sf-zb"), function (b) {
    b.addEventListener("click", function () {
      var k = b.getAttribute("data-z");
      if (k === "reset") { st.s = st.fit; apply(); return; }
      zoomAt(k === "in" ? 1.4 : 1 / 1.4, st.vw / 2, st.vh / 2);
    });
  });
  function local(e) { var r = vp.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  vp.addEventListener("wheel", function (e) {
    e.preventDefault();
    var d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
    var c = local(e); zoomAt(Math.exp(-Math.max(-300, Math.min(300, d)) * (e.ctrlKey ? 0.01 : 0.0018)), c[0], c[1]);
  }, { passive: false });
  var P = {}, moved = false, start = null, pinch = null;
  function pts() { return Object.keys(P).map(function (k) { return P[k]; }); }
  vp.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    P[e.pointerId] = local(e);
    var a = pts();
    if (a.length === 1) { moved = false; start = { x: a[0][0], y: a[0][1], tx: st.tx, ty: st.ty }; pinch = null; }
    else if (a.length === 2) {
      moved = true;
      pinch = { d: Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) || 1, mx: (a[0][0] + a[1][0]) / 2, my: (a[0][1] + a[1][1]) / 2, s: st.s, tx: st.tx, ty: st.ty };
      try { vp.setPointerCapture(e.pointerId); } catch (x) {}
    }
  });
  vp.addEventListener("pointermove", function (e) {
    if (!(e.pointerId in P)) return;
    P[e.pointerId] = local(e);
    var a = pts();
    if (a.length >= 2 && pinch) {
      var d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) || 1, mx = (a[0][0] + a[1][0]) / 2, my = (a[0][1] + a[1][1]) / 2;
      var ns = Math.max(st.fit, Math.min(st.max, pinch.s * d / pinch.d)), k = ns / pinch.s;
      st.s = ns; st.tx = mx - (pinch.mx - pinch.tx) * k; st.ty = my - (pinch.my - pinch.ty) * k; apply();
      e.preventDefault(); return;
    }
    if (a.length === 1 && start) {
      /* 25/12/2026 mobile: at default zoom one finger scrolls the page; pan the diagram with one finger only once zoomed (mouse drag unchanged). */
      if (e.pointerType !== "mouse" && !(st.s > st.fit * 1.001)) return;
      var dx = a[0][0] - start.x, dy = a[0][1] - start.y;
      if (!moved && Math.hypot(dx, dy) < 6) return;
      if (!moved) { moved = true; vp.classList.add("is-grab"); try { vp.setPointerCapture(e.pointerId); } catch (x) {} }
      st.tx = start.tx + dx; st.ty = start.ty + dy; apply(); e.preventDefault();
    }
  });
  function up(e) {
    if (!(e.pointerId in P)) return;
    delete P[e.pointerId];
    var a = pts();
    if (a.length === 1) { start = { x: a[0][0], y: a[0][1], tx: st.tx, ty: st.ty }; pinch = null; }
    if (!a.length) { start = null; pinch = null; vp.classList.remove("is-grab"); }
  }
  vp.addEventListener("pointerup", up); vp.addEventListener("pointercancel", up);
  vp.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  vp.addEventListener("dragstart", function (e) { e.preventDefault(); });
  var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(layout, 120); });

  /* WDDE-210 (2026-12-24): the Snowflake Airport is now on the 7 language versions of /airlines/.
     UI strings below; the rule texts stay as copied from the airline pages. */
  var LANG = (document.documentElement.getAttribute("lang") || "en").slice(0, 2).toLowerCase();
  var UI = {
    en: { crates: "Compatible IATA crates →", count: function (n) { return n + " airlines"; }, none: "No airline found", one: "<b>1 match</b> · press Enter", many: function (n) { return "<b>" + n + " matches</b>"; },
      gate: "Gate ", conc: " · Star ", open: "Open full airline guide →", src: "Official source ↗", unver: "Not yet verified",
      cabH: "Cabin · under-seat ", holdH: "Hold / cargo ", cabA: "Cabin rules", holdA: "Hold and cargo rules",
      pic: "Pets in cabin", size: "Max carrier size", weight: "Max weight (pet + carrier)", ctype: "Carrier type (soft / hard)", ctypeNA: "Not stated on this airline’s page", species: "Species accepted",
      carriers: "Compatible under-seat carriers →", bags: "Checked bag vs cargo", hsize: "Hold crate size", hweight: "Hold weight", crate: "IATA / rigid crate rule", crateNA: "No crate wording on this airline’s page",
      breed: "Breed restrictions", snub: "Snub-nosed rule · comparison page", season: "Seasonal / temperature", seasonNA: "Not stated on this airline’s page", snSeason: "Season / temperature · comparison page",
      route: "Route notes:", note: "Rules copied from the PetPolicyCheck airline page. Confirm with the airline before you book.",
      noCab: "Not applicable — no cabin pets (Pets in cabin: No)", notListed: "Not listed on this airline’s page", notListedCab: "Not listed for the cabin on this airline’s page",
      diaA: "Aircraft cutaway: cabin under-seat zone ", diaB: ", hold or cargo zone ", diaCab: "CABIN · UNDER-SEAT", diaCabV: "Pets in cabin: ", diaHold: "HOLD / CARGO", diaHoldV: "Checked bag / cargo: ",
      susp: "Suspended", suspNote: "Pet transport is currently suspended by this airline. See the airline guide for details.", yes: "Yes", no: "No" },
    es: { crates: "Jaulas IATA compatibles →", count: function (n) { return n + " aerolíneas"; }, none: "No se encontró ninguna aerolínea", one: "<b>1 resultado</b> · pulse Intro", many: function (n) { return "<b>" + n + " resultados</b>"; },
      gate: "Puerta ", conc: " · Estrella ", open: "Abrir la guía completa de la aerolínea →", src: "Fuente oficial ↗", unver: "Aún sin verificar",
      cabH: "Cabina · bajo el asiento ", holdH: "Bodega / carga ", cabA: "Reglas de cabina", holdA: "Reglas de bodega y carga",
      pic: "Mascotas en cabina", size: "Tamaño máximo del transportín", weight: "Peso máximo (mascota + transportín)", ctype: "Tipo de transportín (blando / rígido)", ctypeNA: "No indicado en la página de esta aerolínea", species: "Especies aceptadas",
      carriers: "Transportines compatibles bajo el asiento →", bags: "Equipaje facturado vs carga", hsize: "Tamaño de la jaula de bodega", hweight: "Peso en bodega", crate: "Regla de jaula IATA / rígida", crateNA: "Sin indicaciones sobre la jaula en la página de esta aerolínea",
      breed: "Restricciones de raza", snub: "Regla para hocico chato · página comparativa", season: "Temporada / temperatura", seasonNA: "No indicado en la página de esta aerolínea", snSeason: "Temporada / temperatura · página comparativa",
      route: "Notas de ruta:", note: "Reglas copiadas de la página de la aerolínea en PetPolicyCheck. Confirme con la aerolínea antes de reservar.",
      noCab: "No aplicable — sin mascotas en cabina (Mascotas en cabina: No)", notListed: "No indicado en la página de esta aerolínea", notListedCab: "No indicado para la cabina en la página de esta aerolínea",
      diaA: "Corte del avión: zona de cabina bajo el asiento ", diaB: ", zona de bodega o carga ", diaCab: "CABINA · BAJO EL ASIENTO", diaCabV: "Mascotas en cabina: ", diaHold: "BODEGA / CARGA", diaHoldV: "Equipaje facturado / carga: ",
      susp: "Suspendido", suspNote: "Esta aerolínea tiene suspendido actualmente el transporte de mascotas. Consulte la guía de la aerolínea para más detalles.", yes: "Sí", no: "No", statusMap: { "See rules": "Ver reglas", "Check with airline": "Consultar aerolínea", "Cargo only": "Solo carga", "Freight only": "Solo carga", "Domestic only": "Solo vuelos nacionales", "Cargo": "Carga" } },
    fr: { crates: "Caisses IATA compatibles →", count: function (n) { return n + " compagnies"; }, none: "Aucune compagnie trouvée", one: "<b>1 résultat</b> · appuyez sur Entrée", many: function (n) { return "<b>" + n + " résultats</b>"; },
      gate: "Porte ", conc: " · Étoile ", open: "Ouvrir la fiche complète de la compagnie →", src: "Source officielle ↗", unver: "Pas encore vérifié",
      cabH: "Cabine · sous le siège ", holdH: "Soute / fret ", cabA: "Règles cabine", holdA: "Règles soute et fret",
      pic: "Animaux en cabine", size: "Taille max. du sac de transport", weight: "Poids max. (animal + sac)", ctype: "Type de sac (souple / rigide)", ctypeNA: "Non indiqué sur la page de cette compagnie", species: "Espèces acceptées",
      carriers: "Sacs compatibles sous le siège →", bags: "Bagage enregistré vs fret", hsize: "Taille de la caisse en soute", hweight: "Poids en soute", crate: "Règle caisse IATA / rigide", crateNA: "Aucune mention de caisse sur la page de cette compagnie",
      breed: "Restrictions de race", snub: "Règle races brachycéphales · page comparative", season: "Saison / température", seasonNA: "Non indiqué sur la page de cette compagnie", snSeason: "Saison / température · page comparative",
      route: "Notes d’itinéraire :", note: "Règles copiées depuis la page de la compagnie sur PetPolicyCheck. Confirmez auprès de la compagnie avant de réserver.",
      noCab: "Sans objet — pas d’animaux en cabine (Animaux en cabine : Non)", notListed: "Non indiqué sur la page de cette compagnie", notListedCab: "Non indiqué pour la cabine sur la page de cette compagnie",
      diaA: "Coupe de l’avion : zone cabine sous le siège ", diaB: ", zone soute ou fret ", diaCab: "CABINE · SOUS LE SIÈGE", diaCabV: "Animaux en cabine : ", diaHold: "SOUTE / FRET", diaHoldV: "Bagage enregistré / fret : ",
      susp: "Suspendu", suspNote: "Le transport d’animaux est actuellement suspendu par cette compagnie. Voir la fiche de la compagnie pour les détails.", yes: "Oui", no: "Non", statusMap: { "See rules": "Voir les règles", "Check with airline": "Vérifier auprès de la compagnie", "Cargo only": "Fret uniquement", "Freight only": "Fret uniquement", "Domestic only": "Vols intérieurs uniquement", "Cargo": "Fret" } },
    it: { crates: "Trasportini IATA compatibili →", count: function (n) { return n + " compagnie"; }, none: "Nessuna compagnia trovata", one: "<b>1 risultato</b> · prema Invio", many: function (n) { return "<b>" + n + " risultati</b>"; },
      gate: "Gate ", conc: " · Stella ", open: "Apra la guida completa della compagnia →", src: "Fonte ufficiale ↗", unver: "Non ancora verificato",
      cabH: "Cabina · sotto il sedile ", holdH: "Stiva / cargo ", cabA: "Regole di cabina", holdA: "Regole di stiva e cargo",
      pic: "Animali in cabina", size: "Dimensione max del trasportino", weight: "Peso max (animale + trasportino)", ctype: "Tipo di trasportino (morbido / rigido)", ctypeNA: "Non indicato nella pagina di questa compagnia", species: "Specie accettate",
      carriers: "Trasportini compatibili sotto il sedile →", bags: "Bagaglio registrato vs cargo", hsize: "Dimensione del trasportino in stiva", hweight: "Peso in stiva", crate: "Regola trasportino IATA / rigido", crateNA: "Nessuna indicazione sul trasportino nella pagina di questa compagnia",
      breed: "Restrizioni di razza", snub: "Regola razze brachicefale · pagina comparativa", season: "Stagione / temperatura", seasonNA: "Non indicato nella pagina di questa compagnia", snSeason: "Stagione / temperatura · pagina comparativa",
      route: "Note sulla rotta:", note: "Regole copiate dalla pagina della compagnia su PetPolicyCheck. Confermi con la compagnia prima di prenotare.",
      noCab: "Non applicabile — nessun animale in cabina (Animali in cabina: No)", notListed: "Non indicato nella pagina di questa compagnia", notListedCab: "Non indicato per la cabina nella pagina di questa compagnia",
      diaA: "Sezione dell’aereo: zona cabina sotto il sedile ", diaB: ", zona stiva o cargo ", diaCab: "CABINA · SOTTO IL SEDILE", diaCabV: "Animali in cabina: ", diaHold: "STIVA / CARGO", diaHoldV: "Bagaglio registrato / cargo: ",
      susp: "Sospeso", suspNote: "Il trasporto di animali è attualmente sospeso da questa compagnia. Consulti la guida della compagnia per i dettagli.", yes: "Sì", no: "No", statusMap: { "See rules": "Veda le regole", "Check with airline": "Verificare con la compagnia", "Cargo only": "Solo cargo", "Freight only": "Solo cargo", "Domestic only": "Solo voli nazionali", "Cargo": "Cargo" } },
    de: { crates: "Passende IATA-Boxen →", count: function (n) { return n + " Airlines"; }, none: "Keine Airline gefunden", one: "<b>1 Treffer</b> · Eingabetaste drücken", many: function (n) { return "<b>" + n + " Treffer</b>"; },
      gate: "Gate ", conc: " · Stern ", open: "Vollständige Airline-Seite öffnen →", src: "Offizielle Quelle ↗", unver: "Noch nicht verifiziert",
      cabH: "Kabine · unter dem Sitz ", holdH: "Frachtraum / Cargo ", cabA: "Kabinenregeln", holdA: "Frachtraum- und Cargoregeln",
      pic: "Tiere in der Kabine", size: "Max. Größe der Transporttasche", weight: "Max. Gewicht (Tier + Tasche)", ctype: "Art der Tasche (weich / hart)", ctypeNA: "Auf der Seite dieser Airline nicht angegeben", species: "Akzeptierte Tierarten",
      carriers: "Passende Taschen für unter den Sitz →", bags: "Aufgegebenes Gepäck vs. Cargo", hsize: "Größe der Box im Frachtraum", hweight: "Gewicht im Frachtraum", crate: "IATA- / Hartbox-Regel", crateNA: "Keine Angabe zur Box auf der Seite dieser Airline",
      breed: "Rassebeschränkungen", snub: "Regel für kurzköpfige Rassen · Vergleichsseite", season: "Saison / Temperatur", seasonNA: "Auf der Seite dieser Airline nicht angegeben", snSeason: "Saison / Temperatur · Vergleichsseite",
      route: "Hinweise zur Strecke:", note: "Regeln übernommen von der Airline-Seite auf PetPolicyCheck. Vor der Buchung bei der Airline bestätigen.",
      noCab: "Nicht zutreffend — keine Tiere in der Kabine (Tiere in der Kabine: Nein)", notListed: "Auf der Seite dieser Airline nicht angegeben", notListedCab: "Für die Kabine auf der Seite dieser Airline nicht angegeben",
      diaA: "Flugzeugquerschnitt: Kabinenbereich unter dem Sitz ", diaB: ", Frachtraum- oder Cargobereich ", diaCab: "KABINE · UNTER DEM SITZ", diaCabV: "Tiere in der Kabine: ", diaHold: "FRACHTRAUM / CARGO", diaHoldV: "Aufgegebenes Gepäck / Cargo: ",
      susp: "Ausgesetzt", suspNote: "Der Tiertransport ist bei dieser Airline derzeit ausgesetzt. Details siehe Airline-Seite.", yes: "Ja", no: "Nein", statusMap: { "See rules": "Regeln ansehen", "Check with airline": "Bei der Airline prüfen", "Cargo only": "Nur Cargo", "Freight only": "Nur Cargo", "Domestic only": "Nur Inlandsflüge", "Cargo": "Cargo" } },
    ja: { crates: "対応するIATAクレート →", count: function (n) { return "航空会社" + n + "社"; }, none: "該当する航空会社が見つかりません", one: "<b>1件一致</b> · Enterキーで表示", many: function (n) { return "<b>" + n + "件一致</b>"; },
      gate: "ゲート ", conc: " · スター ", open: "航空会社の詳細ガイドを開く →", src: "公式情報 ↗", unver: "未確認",
      cabH: "機内 · 座席の下 ", holdH: "貨物室 / 貨物 ", cabA: "機内の規定", holdA: "貨物室・貨物の規定",
      pic: "機内へのペット持ち込み", size: "キャリーの最大サイズ", weight: "最大重量（ペット + キャリー）", ctype: "キャリーの種類（ソフト / ハード）", ctypeNA: "この航空会社のページに記載なし", species: "受け入れ可能な動物",
      carriers: "座席の下に収まるキャリー →", bags: "受託手荷物 vs 貨物", hsize: "貨物室用クレートのサイズ", hweight: "貨物室の重量", crate: "IATA / ハードクレートの規定", crateNA: "この航空会社のページにクレートに関する記載なし",
      breed: "犬種・猫種の制限", snub: "短頭種の規定 · 比較ページ", season: "季節 / 温度", seasonNA: "この航空会社のページに記載なし", snSeason: "季節 / 温度 · 比較ページ",
      route: "路線に関する注意：", note: "規定はPetPolicyCheckの航空会社ページから転載しています。予約前に航空会社にご確認ください。",
      noCab: "該当なし — 機内持ち込み不可（機内へのペット持ち込み：不可）", notListed: "この航空会社のページに記載なし", notListedCab: "この航空会社のページに機内についての記載なし",
      diaA: "機内断面図：座席下の機内エリア ", diaB: "、貨物室・貨物エリア ", diaCab: "機内 · 座席の下", diaCabV: "機内へのペット持ち込み：", diaHold: "貨物室 / 貨物", diaHoldV: "受託手荷物 / 貨物：",
      susp: "停止中", suspNote: "この航空会社は現在ペットの輸送を停止しています。詳細は航空会社のガイドをご覧ください。", yes: "可", no: "不可", statusMap: { "See rules": "規定を見る", "Check with airline": "航空会社に確認", "Cargo only": "貨物のみ", "Freight only": "貨物のみ", "Domestic only": "国内線のみ", "Cargo": "貨物" } },
    ko: { crates: "호환되는 IATA 켄넬 →", count: function (n) { return "항공사 " + n + "곳"; }, none: "일치하는 항공사를 찾지 못했습니다", one: "<b>1곳 일치</b> · Enter를 누르십시오", many: function (n) { return "<b>" + n + "곳 일치</b>"; },
      gate: "게이트 ", conc: " · 스타 ", open: "항공사 전체 가이드 열기 →", src: "공식 출처 ↗", unver: "아직 확인되지 않음",
      cabH: "기내 · 좌석 아래 ", holdH: "화물칸 / 화물 ", cabA: "기내 규정", holdA: "화물칸 및 화물 규정",
      pic: "기내 반려동물 반입", size: "이동장 최대 크기", weight: "최대 무게 (반려동물 + 이동장)", ctype: "이동장 유형 (소프트 / 하드)", ctypeNA: "해당 항공사 페이지에 명시되지 않음", species: "허용 동물",
      carriers: "좌석 아래 수납 가능한 이동장 →", bags: "위탁 수하물 vs 화물", hsize: "화물칸 켄넬 크기", hweight: "화물칸 무게", crate: "IATA / 하드 켄넬 규정", crateNA: "해당 항공사 페이지에 켄넬 관련 문구 없음",
      breed: "품종 제한", snub: "단두종 규정 · 비교 페이지", season: "계절 / 온도", seasonNA: "해당 항공사 페이지에 명시되지 않음", snSeason: "계절 / 온도 · 비교 페이지",
      route: "노선 참고:", note: "규정은 PetPolicyCheck 항공사 페이지에서 옮긴 것입니다. 예약 전 항공사에 확인하시기 바랍니다.",
      noCab: "해당 없음 — 기내 반입 불가 (기내 반려동물 반입: 불가)", notListed: "해당 항공사 페이지에 명시되지 않음", notListedCab: "해당 항공사 페이지에 기내 관련 내용 없음",
      diaA: "항공기 단면도: 좌석 아래 기내 구역 ", diaB: ", 화물칸 또는 화물 구역 ", diaCab: "기내 · 좌석 아래", diaCabV: "기내 반려동물 반입: ", diaHold: "화물칸 / 화물", diaHoldV: "위탁 수하물 / 화물: ",
      susp: "중단", suspNote: "이 항공사는 현재 반려동물 운송을 중단했습니다. 자세한 내용은 항공사 가이드를 확인하십시오.", yes: "가능", no: "불가", statusMap: { "See rules": "규정 보기", "Check with airline": "항공사 확인", "Cargo only": "화물 전용", "Freight only": "화물 전용", "Domestic only": "국내선만 가능", "Cargo": "화물" } }
  };
  var T = UI[LANG] || UI.en;
  var PRE = LANG === "en" ? "" : "/" + LANG;
  var GUIDES = {};
  planes.forEach(function (p) { GUIDES[p.getAttribute("data-slug")] = p.getAttribute("href"); });
  function guideUrl(slug) { var h = GUIDES[slug] || ""; return h.charAt(0) === "/" ? h : "/airlines/" + slug + ".html"; }
  function stLabel(v) { if (v === "Yes") return T.yes; if (v === "No") return T.no; return (T.statusMap && T.statusMap[v]) || v; }

  /* ---------- filter ---------- */
  var input = document.getElementById("airline-filter"), count = document.getElementById("airline-count");
  function norm(s) { return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’'`.]/g, "").replace(/\s+/g, " ").trim(); }
  planes.forEach(function (p) { p._k = norm(p.getAttribute("data-name") + " | " + p.getAttribute("data-short") + " | " + p.getAttribute("data-slug").replace(/-/g, " ")); });
  var hits = [];
  function filter() {
    var q = norm(input.value);
    hits = [];
    planes.forEach(function (p) { var m = !!q && p._k.indexOf(q) !== -1; p.classList.toggle("is-hit", m); if (m) hits.push(p); });
    svg.classList.toggle("is-filtering", !!q);
    if (!q) count.textContent = T.count(DATA.length);
    else if (!hits.length) count.textContent = T.none;
    else if (hits.length === 1) count.innerHTML = T.one;
    else count.innerHTML = T.many(hits.length);
  }
  if (input) {
    input.addEventListener("input", filter);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); if (hits.length >= 1) openModal(hits[0].getAttribute("data-slug"), hits[0]); }
      if (e.key === "Escape") { input.value = ""; filter(); }
    });
  }

  /* ---------- modal ---------- */
  var modal = document.getElementById("sf-modal");
  if (modal && modal.parentNode !== document.body) document.body.appendChild(modal);
  var body = document.getElementById("sf-m-body"), box = modal.querySelector(".sf-modal__box"), lastFocus = null;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function isNA(v) { return !v || /^(To be confirmed|Check with airline|Not applicable|Not listed|n\/a)/i.test(v); }
  function row(label, v, fallback) {
    if (Array.isArray(v)) {
      if (!v.length) return fallback ? "<dt>" + esc(label) + '</dt><dd class="na">' + esc(fallback) + "</dd>" : "";
      return "<dt>" + esc(label) + "</dt><dd>" + (v.length === 1 ? esc(v[0]) : "<ul>" + v.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>") + "</dd>";
    }
    if (!v) return fallback ? "<dt>" + esc(label) + '</dt><dd class="na">' + esc(fallback) + "</dd>" : "";
    return "<dt>" + esc(label) + "</dt><dd" + (isNA(v) ? ' class="na"' : "") + ">" + esc(v) + "</dd>";
  }
  function cabinList(c, list, raw) {
    if (list && list.length) return list;
    if (c.status === "No") return T.noCab;
    if (isNA(raw)) return raw || T.notListed;
    return T.notListedCab;
  }
  function badge(s) {
    var c = s === "Yes" ? "yes" : s === "No" ? "no" : "see";
    return '<span class="sf-st ' + c + '">' + esc(stLabel(s)) + "</span>";
  }
  function diagram(a) {
    var cy = a.cabin.status, hy = a.hold.status;
    var cOff = cy === "No", hOff = hy === "No";
    var seats = "";
    for (var i = 0; i < 9; i++) {
      var x = 196 + i * 27;
      var sc = cOff ? "#2a3d5e" : "#46628f"; seats += '<rect x="' + x + '" y="69" width="7" height="23" rx="3.5" transform="rotate(-8 ' + (x + 3.5) + ' 92)" fill="' + sc + '"/><rect x="' + (x + 2) + '" y="89" width="17" height="6" rx="3" fill="' + sc + '"/>';
    }
    var win = "";
    for (var j = 0; j < 17; j++) win += '<rect x="' + (128 + j * 22) + '" y="60" width="9" height="6" rx="2" fill="#8fb6e0" opacity=".55"/>';
    var carrier = cOff ? "" : '<rect x="306" y="84" width="22" height="13" rx="4" fill="#f0d78c" stroke="#081426" stroke-width="1"/><path d="M310 84 q7 -7 14 0" fill="none" stroke="#f0d78c" stroke-width="2"/><g fill="#081426"><rect x="310" y="88" width="2" height="6"/><rect x="314" y="88" width="2" height="6"/><rect x="318" y="88" width="2" height="6"/><rect x="322" y="88" width="2" height="6"/></g>';
    var crate = hOff ? "" : '<g><rect x="370" y="110" width="44" height="30" rx="3" fill="#0c1b33" stroke="#8fb6e0" stroke-width="2"/><g stroke="#8fb6e0" stroke-width="1.6"><line x1="380" y1="116" x2="380" y2="134"/><line x1="388" y1="116" x2="388" y2="134"/><line x1="396" y1="116" x2="396" y2="134"/><line x1="404" y1="116" x2="404" y2="134"/></g></g>';
    var hatch = '<pattern id="sf-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="#4a5d80" stroke-width="2"/></pattern>';
    return '<svg class="sf-m-dia" viewBox="0 0 640 190" role="img" aria-label="' + T.diaA + esc(stLabel(cy)) + T.diaB + esc(stLabel(hy)) + '"><defs>' + hatch + '</defs>' +
      '<path d="M600 92 L604 30 L578 30 L540 70 Z" fill="#14294d" stroke="#d9b765" stroke-width="1.5"/>' +
      '<path d="M70 104 C70 70 96 52 140 52 L560 52 C590 52 612 70 618 96 L622 112 C610 132 590 146 560 146 L140 146 C96 146 70 132 70 104 Z" fill="#0f2241" stroke="#d9b765" stroke-width="2"/>' +
      '<path d="M76 92 C82 72 100 62 120 60 L118 84 Z" fill="#8fb6e0" opacity=".35"/>' + win +
      '<line x1="96" y1="102" x2="604" y2="102" stroke="#5d79a6" stroke-width="2"/>' +
      '<rect x="160" y="58" width="300" height="42" rx="6" fill="' + (cOff ? "url(#sf-hatch)" : "rgba(240,215,140,.16)") + '" stroke="' + (cOff ? "#4a5d80" : "#f0d78c") + '" stroke-width="1.6" stroke-dasharray="' + (cOff ? "5 4" : "0") + '"/>' +
      seats + carrier +
      '<rect x="160" y="106" width="330" height="36" rx="6" fill="' + (hOff ? "url(#sf-hatch)" : "rgba(143,182,224,.16)") + '" stroke="' + (hOff ? "#4a5d80" : "#8fb6e0") + '" stroke-width="1.6" stroke-dasharray="' + (hOff ? "5 4" : "0") + '"/>' + crate +
      '<path d="M250 146 L330 186 L370 186 L340 146 Z" fill="#14294d" stroke="#5d79a6" stroke-width="1.2"/>' +
      '<line x1="200" y1="58" x2="186" y2="24" stroke="#f0d78c" stroke-width="1.2"/><circle cx="200" cy="58" r="3" fill="#f0d78c"/>' +
      '<text x="20" y="20" font-family="Inter,system-ui,sans-serif" font-size="15" font-weight="800" letter-spacing="1.4" fill="#f0d78c">' + T.diaCab + '</text>' +
      '<text x="20" y="40" font-family="Inter,system-ui,sans-serif" font-size="14" font-weight="700" fill="' + (cOff ? "#f0a3a3" : "#f5ecd6") + '">' + T.diaCabV + esc(stLabel(cy)) + '</text>' +
      '<line x1="490" y1="130" x2="520" y2="172" stroke="#8fb6e0" stroke-width="1.2"/><circle cx="490" cy="130" r="3" fill="#8fb6e0"/>' +
      '<text x="628" y="166" text-anchor="end" font-family="Inter,system-ui,sans-serif" font-size="15" font-weight="800" letter-spacing="1.4" fill="#8fb6e0">' + T.diaHold + '</text>' +
      '<text x="628" y="186" text-anchor="end" font-family="Inter,system-ui,sans-serif" font-size="14" font-weight="700" fill="' + (hOff ? "#f0a3a3" : "#f5ecd6") + '">' + T.diaHoldV + esc(stLabel(hy)) + '</text>' +
      "</svg>";
  }
  function render(a) {
    var gate = GATE[a.slug] || "", conc = CONC[gate.charAt(0)] || "";
    var c = a.cabin, h = a.hold, sn = h.snub;
    var season = [];
    if (h.seasonal) season.push(h.seasonal);
    (h.season_notes || []).forEach(function (x) { if (season.indexOf(x) < 0) season.push(x); });
    var snubRow = "";
    if (sn && (sn.hold || sn.hold_status)) snubRow = "<dt>" + T.snub + (sn.checked ? " (" + esc(sn.checked) + ")" : "") + "</dt><dd>" + (sn.hold_status ? "<b>" + esc(sn.hold_status) + ":</b> " : "") + esc(sn.hold) + "</dd>";
    var snSeason = sn && sn.season && sn.season.length ? row(T.snSeason, sn.season) : "";
    var src = a.source ? ' · <a href="' + esc(a.source) + '" target="_blank" rel="noopener">' + T.src + '</a>' : "";
    return '<p class="sf-m-kick">' + T.gate + esc(gate) + (conc ? T.conc + esc(conc) : "") + "</p>" +
      '<div class="sf-m-hd"><h2 class="sf-m-title" id="sf-m-title">' + esc(a.name) + "</h2>" +
      '<a class="sf-full sf-full--top" href="' + esc(guideUrl(a.slug)) + '">' + T.open + "</a></div>" +
      '<p class="sf-m-ver">' + esc(a.verified) + src + (a.status === "unconfirmed" ? '<span class="sf-m-warn">' + T.unver + '</span>' : "") + "</p>" +
      (a.suspended ? '<p class="sf-m-susp" role="note"><b>' + T.susp + "</b> · " + esc(a.summary || T.suspNote) + "</p>" : "") +
      diagram(a) +
      '<div class="sf-m-grid"><section class="sf-z cabin" aria-label="' + T.cabA + '"><h3>' + T.cabH + badge(c.status) + "</h3><dl>" +
      row(T.pic, c.pets_in_cabin) +
      row(T.size, cabinList(c, c.size_cabin, c.size)) +
      row(T.weight, cabinList(c, c.weight_cabin, c.weight)) +
      (c.status === "No" ? "" : (c.carrier_type || []).length && c.carrier_type.every(function (x) { return (c.size_cabin || []).some(function (y) { return y.indexOf(x) >= 0; }); }) ? "" : row(T.ctype, c.carrier_type, T.ctypeNA)) +
      row(T.species, c.species) +
      '</dl><a class="sf-go" href="' + PRE + '/products/carriers/under-seat/">' + T.carriers + '</a></section>' +
      '<section class="sf-z hold" aria-label="' + T.holdA + '"><h3>' + T.holdH + badge(h.status) + "</h3><dl>" +
      row(T.bags, h.option) +
      row(T.hsize, h.size_hold) +
      row(T.hweight, h.weight_hold) +
      row(T.crate, h.crate, T.crateNA) +
      row(T.breed, h.breed) +
      snubRow +
      row(T.season, season, sn && sn.season && sn.season.length ? "" : T.seasonNA) +
      snSeason +
      '</dl><a class="sf-go" href="' + PRE + '/products/crates/hard-kennels/">' + T.crates + '</a></section></div>' +
      (h.route ? '<p class="sf-m-route"><b>' + T.route + '</b> ' + esc(h.route) + "</p>" : "") +
      '<p class="sf-m-cta"><a class="sf-full" href="' + esc(guideUrl(a.slug)) + '">' + T.open + "</a><small>" + T.note + '</small></p>';
  }
  function openModal(slug, from) {
    var a = BY[slug]; if (!a) return;
    lastFocus = from || document.activeElement;
    body.innerHTML = render(a);
    modal.hidden = false;
    document.documentElement.classList.add("sf-lock");
    box.scrollTop = 0;
    box.focus();
    try { history.replaceState(null, "", "#" + slug); } catch (x) {}
  }
  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.documentElement.classList.remove("sf-lock");
    try { history.replaceState(null, "", location.pathname + location.search); } catch (x) {}
    if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (x) {}
  }
  modal.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) closeModal(); });
  document.addEventListener("keydown", function (e) {
    if (modal.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); closeModal(); }
    if (e.key === "Tab") {
      var f = [].slice.call(box.querySelectorAll("a[href],button"));
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  planes.forEach(function (p) {
    p.addEventListener("click", function (e) { e.preventDefault(); openModal(p.getAttribute("data-slug"), p); });
  });

  /* Legend: show all four states without scrolling.
     One line when everything fits, otherwise two columns, or one column if a label needs more than two lines. */
  (function () {
    var legend = document.querySelector(".sf-tools ul.sf-legend");
    if (!legend) return;
    var items = [].slice.call(legend.querySelectorAll(":scope > li:not(.pcc2-lf__fill)"));
    function lines(item) {
      var t = item.querySelector(".sf-lg-text");
      if (!t) return 1;
      var range = document.createRange();
      range.selectNodeContents(t);
      var tops = [];
      [].forEach.call(range.getClientRects(), function (r) {
        if (!r.width) return;
        if (!tops.some(function (y) { return Math.abs(y - r.top) < 3; })) tops.push(r.top);
      });
      return tops.length;
    }
    function naturalWidth(item) {
      var icon = item.querySelector(".sf-lg-icon"), t = item.querySelector(".sf-lg-text");
      if (!icon || !t) return item.getBoundingClientRect().width;
      var range = document.createRange();
      range.selectNodeContents(t);
      var old = t.style.whiteSpace;
      t.style.whiteSpace = "nowrap";
      var w = range.getBoundingClientRect().width;
      t.style.whiteSpace = old;
      return icon.getBoundingClientRect().width + w;
    }
    function updateLegend() {
      legend.removeAttribute("data-legend");
      legend.style.removeProperty("grid-template-columns");
      var cs = getComputedStyle(legend);
      var available = legend.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var widths = items.map(naturalWidth);
      var needed = widths.reduce(function (sum, w) { return sum + w + parseFloat(cs.columnGap || 0); }, -parseFloat(cs.columnGap || 0));
      var itemGap = parseFloat(getComputedStyle(items[0]).columnGap) || 0;
      needed += itemGap * items.length;
      // The legend shares its row with the zoom buttons on wide screens.
      var zoom = legend.parentElement.querySelector(".sf-zoom");
      if (window.innerWidth > 1200 && zoom) {
        var parent = legend.parentElement, pcs = getComputedStyle(parent);
        var room = parent.clientWidth - parseFloat(pcs.paddingLeft) - parseFloat(pcs.paddingRight)
          - zoom.getBoundingClientRect().width - (parseFloat(pcs.columnGap) || 0)
          - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        available = Math.max(available, room);
      }
      if (needed <= available + .5) return;

      legend.setAttribute("data-legend", "grid");
      cs = getComputedStyle(legend);
      available = legend.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var gap = parseFloat(cs.columnGap) || 0;
      if (items.some(function (it) { return lines(it) > 2; })) {
        // Give the columns proportional widths when equal columns would force extra wrapping.
        var left = Math.max(widths[0], widths[2] || 0) + 6;
        var right = Math.max(widths[1] || 0, widths[3] || 0) + 6;
        var free = available - gap;
        var first = Math.min(left, Math.max(free - right, free * left / (left + right)));
        legend.style.setProperty("grid-template-columns", first.toFixed(2) + "px minmax(0, 1fr)", "important");
        if (items.some(function (it) { return lines(it) > 2; })) {
          legend.style.removeProperty("grid-template-columns");
          legend.setAttribute("data-legend", "stack");
        }
      }
    }
    var queued = false;
    function schedule() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; updateLegend(); });
    }
    window.addEventListener("resize", schedule);
    window.addEventListener("load", updateLegend);
    if (window.ResizeObserver) {
      var lastWidth = 0;
      new ResizeObserver(function () {
        var w = legend.parentElement.getBoundingClientRect().width;
        if (Math.abs(w - lastWidth) > .5) { lastWidth = w; schedule(); }
      }).observe(legend.parentElement);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateLegend);
    updateLegend();
  })();

  function boot() {
    layout(); filter();
    var h = (location.hash || "").slice(1);
    if (h && BY[h]) openModal(h, null);
  }
  var touched = false;
  ["wheel", "pointerdown", "keydown"].forEach(function (t) { vp.addEventListener(t, function () { touched = true; }, { passive: true }); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(boot, boot); else boot();
  window.addEventListener("load", function () { if (!touched) layout(); });
  window.PPCSnowflake = { state: function () { return { s: st.s, fit: st.fit, tx: st.tx, ty: st.ty, vw: st.vw, vh: st.vh, max: st.max, W: W, H: H }; }, zoomAt: zoomAt, open: openModal, close: closeModal };
})();
