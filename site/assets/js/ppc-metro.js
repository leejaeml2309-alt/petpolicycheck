/*! PetPolicyCheck metro map: one landmark at the top of every page.
    Lines = major sections, stations = their sub-sections. Current station highlighted,
    "Terminal" always one tap away. English pages only for now (preview). */
(function () {
  "use strict";
  var LINES = [
    { id: "map", n: "1", name: "Destinations", c: "#d9b765", st: [
      ["World map", "/?view=map"], ["Country guides", "/countries/"], ["Laws", "/countries/usa.html#federal"], ["USA state map", "/countries/usa-map.html"], ["Routes", "/routes/"], ["Philippines", "/countries/philippines.html"], ["India", "/countries/india.html"], ["Thailand", "/countries/thailand.html"] ] },
    { id: "law", n: "2", name: "Vet & paperwork", c: "#a7b1d3", st: [
      ["Vet hall", "/vet-paperwork/"], ["Vet prep", "/vet-prep/"], ["Health certificate", "/vet-info/"], ["Titer countdown", "/titer-calculator/"], ["Pet passport", "/passport/"], ["Partner vets", "/partner-vets/"], ["US clinics", "/clinics/usa.html"], ["Insurance", "/insurance/pet-insurance-for-travelers.html"] ] },
    { id: "flight", n: "3", name: "Airlines", c: "#98c6cc", st: [
      ["Airline policies", "/airlines/"], ["Compare", "/airlines/compare/"], ["Under-seat sizes", "/products/under-seat-carrier-size-by-airline.html"], ["Airports", "/airport/"], ["Flight volunteers", "/flight-volunteer/"] ] },
    { id: "shop", n: "4", name: "Gear", c: "#dfa572", st: [
      ["Board now", "/board-now/"], ["Soft carriers", "/products/best-airline-approved-soft-carriers.html"], ["Carriers & crates", "/products/carriers/"], ["All products", "/products/"], ["Gifts", "/products/gifts/"], ["Guides", "/#gear"] ] },
    { id: "tools", n: "5", name: "Planning tools", c: "#3e8e8a", st: [
      ["Tools hall", "/planning-tools/"], ["Checklist", "/pet-travel-checklist/"], ["Planner", "/planner/"], ["Fit check", "/fit/"] ] },
    { id: "hotel", n: "6", name: "Stay & ground", c: "#d3a0b1", st: [
      ["Hotels", "/hotels/"], ["Hotel pet rules", "/hotel-pets/"], ["Rides", "/taxi/"] ] },
    { id: "grooming", n: "7", name: "Grooming", c: "#c6a4db", st: [
      ["Groomers", "/grooming/"] ] },
    { id: "forum", n: "8", name: "Community", c: "#9dc2a0", st: [
      ["Forum", "/forum/"], ["Stories", "/forum/pet-travel-stories/"], ["Adoptions", "/adoptions/"], ["News", "/news/"], ["Field reports", "/field-guides/"] ] },
    { id: "b2b", n: "B", name: "Business", c: "#8b9ce2", st: [
      ["Pet Desk", "/pro/"], ["Free widgets", "/widgets/"] ] },
    { id: "military", n: "M", name: "Military", c: "#0a2e5c", mil: true, st: [
      ["Military gate", "/military/"], ["Veterans", "/veterans/"], ["Service dogs", "/veterans/#service-dog-support"], ["PCS moves", "/military-pcs/"], ["K9", "/k9/"] ] }
  ];
  var SEC = { map: "map", law: "law", vet: "law", tools: "tools", flight: "flight", shop: "shop", hotel: "hotel", ground: "ground", grooming: "grooming", forum: "forum", news: "forum", adoptions: "forum", k9: "military", veterans: "military" };


  /* Desktop schematic (>=821px): the lines cross like a real metro map. Interchanges are
     stations shared by two or more lines, drawn as connection rings. Mobile keeps the single track. */
  var POS = {
    "/?view=map":[40,116], "/hotels/":[150,116], "/countries/":[250,116], "/countries/usa-map.html":[330,116], "/countries/usa.html#federal":[290,116], "/routes/":[440,76], "/countries/philippines.html":[480,36], "/countries/india.html":[580,36], "/countries/thailand.html":[680,36],
    "/vet-paperwork/":[40,36], "/vet-prep/":[100,36], "/vet-info/":[380,196], "/titer-calculator/":[450,196], "/passport/":[520,196],
    "/partner-vets/":[590,196], "/clinics/usa.html":[660,196], "/insurance/pet-insurance-for-travelers.html":[730,196],
    "/airlines/":[340,36], "/airlines/compare/":[530,76], "/products/under-seat-carrier-size-by-airline.html":[640,76], "/airport/":[760,76], "/flight-volunteer/":[880,76],
    "/board-now/":[640,168], "/products/best-airline-approved-soft-carriers.html":[740,36], "/products/carriers/":[820,36], "/products/":[900,36], "/products/gifts/":[980,36], "/#gear":[1060,36],
    "/planning-tools/":[540,168], "/pet-travel-checklist/":[740,168], "/planner/":[840,168], "/fit/":[940,168], "/widgets/":[1040,168], "/pro/":[1120,196],
    "/hotel-pets/":[150,76], "/taxi/":[150,156], "/veterans/#service-dog-support":[150,196],
    "/grooming/":[250,160],
    "/forum/":[720,116], "/forum/pet-travel-stories/":[800,116], "/adoptions/":[960,116], "/news/":[1040,116], "/field-guides/":[1120,116],
    "/military/":[30,196], "/veterans/":[90,196], "/military-pcs/":[210,196], "/k9/":[270,196]
  };
  /* Each desktop route: station URLs in order, with [x,y] bend points between them. */
  var ROUTE = {
    map: ["/?view=map", "/hotels/", "/countries/", "/countries/usa.html#federal", "/countries/usa-map.html", [400,116], "/routes/", "/countries/philippines.html", "/countries/india.html", "/countries/thailand.html"],
    law: ["/vet-paperwork/", "/vet-prep/", [170,36], "/countries/", [330,196], "/vet-info/", "/titer-calculator/", "/passport/", "/partner-vets/", "/clinics/usa.html", "/insurance/pet-insurance-for-travelers.html"],
    flight: ["/airlines/", [400,36], "/routes/", "/airlines/compare/", "/products/under-seat-carrier-size-by-airline.html", "/airport/", "/flight-volunteer/"],
    shop: ["/board-now/", "/products/under-seat-carrier-size-by-airline.html", [680,58], "/products/best-airline-approved-soft-carriers.html", "/products/carriers/", "/products/", "/products/gifts/", "/#gear"],
    tools: ["/planning-tools/", "/board-now/", "/pet-travel-checklist/", "/planner/", "/fit/", "/widgets/"],
    hotel: ["/hotel-pets/", "/hotels/", "/taxi/", "/veterans/#service-dog-support"],
    grooming: ["/countries/", "/grooming/"],
    forum: ["/forum/", "/forum/pet-travel-stories/", [840,116], "/flight-volunteer/", [920,116], "/adoptions/", "/news/", "/field-guides/"],
    b2b: ["/widgets/", [1080,196], "/pro/"],
    military: ["/military/", "/veterans/", "/veterans/#service-dog-support", "/military-pcs/", "/k9/"]
  };
  var NAMES = {};
  LINES.forEach(function (L) { L.st.forEach(function (s) { NAMES[s[1]] = s[0]; }); });
  NAMES["/hotels/"] = "Hotels"; NAMES["/countries/"] = "Country guides";
  function linesAt(u) { var o = []; LINES.forEach(function (L, i) { if (ROUTE[L.id].indexOf(u) > -1) o.push(i); }); return o; }
  /* v3 compact map (viewBox 1200x138): same topology, 7px extra vertical padding so labels clear the frame by 4px. */
  var VS = 0.8; /* v4i: vertical stretch (was 0.6) so every station name has room between rows */
  var TOP = 28, BOT = 30; /* v4i: extra top room for names above the top row */
  function Y(y) { return Math.round((TOP + (y - 36) * VS) * 10) / 10; }
  function svgMap(sel, curUrl) {
    var W = 1200, H = Math.round(TOP + BOT + 160 * VS), h = '<svg class="ppc-mmap__svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Metro map: all lines and interchanges">';
    var order = LINES.map(function (L, i) { return i; }).filter(function (i) { return i !== sel; }).concat([sel]);
    order.forEach(function (i) {
      var L = LINES[i], pts = ROUTE[L.id].map(function (p) { return typeof p === "string" ? POS[p] : p; });
      var d = "M" + pts.map(function (p) { return p[0] + " " + Y(p[1]); }).join("L");
      var on = i === sel;
      if (L.mil) h += '<path d="' + d + '" class="ppc-mmap__case' + (on ? " is-on" : "") + '"/>';
      h += '<path d="' + d + '" class="ppc-mmap__ln' + (on ? " is-on" : "") + '" style="stroke:' + L.c + '" data-line="' + i + '"/>';
    });
    var selSt = ROUTE[LINES[sel].id].filter(function (p) { return typeof p === "string"; });
    var placed = [], labels = [], stations = Object.keys(POS);
    /* station discs count as obstacles so labels never sit on a ring */
    stations.forEach(function (u) { var x = POS[u][0], y = Y(POS[u][1]); placed.push([x - 7, y - 7, x + 7, y + 7]); });
    function tw(t) { return t.length * 6.1 + 2; }
    function fits(b) {
      if (b[0] < 2 || b[2] > W - 2 || b[1] < 1 || b[3] > H - 1) return false;
      for (var q = 0; q < placed.length; q++) { var o = placed[q]; if (b[0] < o[2] && o[0] < b[2] && b[1] < o[3] && o[1] < b[3]) return false; }
      return true;
    }
    /* who gets a name: the page you are on, then interchanges (all lines), then the selected line,
       then the Military line (always labelled: its navy stroke vanishes on the navy ground). */
    var want = stations.filter(function (u) { return u === curUrl; })
      .concat(stations.filter(function (u) { return u !== curUrl && linesAt(u).length > 1; }))
      .concat(selSt.filter(function (u) { return u !== curUrl && linesAt(u).length < 2; }));
    (ROUTE.military || []).forEach(function (p) { if (typeof p === "string" && want.indexOf(p) < 0) want.push(p); });
    want.forEach(function (u) {
      var x = POS[u][0], y = Y(POS[u][1]), t = NAMES[u] || u, w = tw(t), hh = 11;
      var c = [[x - w / 2, y + 8, "middle", x, y + 17], [x - w / 2, y - 18, "middle", x, y - 9],
               [x + 10, y - 5.5, "start", x + 10, y + 4], [x - 10 - w, y - 5.5, "end", x - 10, y + 4],
               [x + 6, y + 7, "start", x + 6, y + 16], [x - 6 - w, y + 7, "end", x - 6, y + 16],
               [x + 6, y - 17, "start", x + 6, y - 8], [x - 6 - w, y - 17, "end", x - 6, y - 8]];
      var n, b, picked = false;
      for (n = 0; n < c.length; n++) {
        b = [c[n][0], c[n][1], c[n][0] + w, c[n][1] + hh];
        if (fits(b)) { placed.push(b); labels.push([u, c[n][3], c[n][4], c[n][2], t]); picked = true; break; }
      }
      /* still emit a text node so the runtime placer (real font metrics) can position it */
      if (!picked) labels.push([u, c[0][3], c[0][4], c[0][2], t]);
    });
    stations.forEach(function (u) {
      var x = POS[u][0], y = Y(POS[u][1]), ls = linesAt(u);
      var onSel = selSt.indexOf(u) > -1, here = u === curUrl, ic = ls.length > 1;
      var cls = "ppc-mmap__st" + (ic ? " is-ic" : "") + (onSel ? " is-on" : "") + (here ? " is-here" : "");
      h += '<a href="' + u + '" class="' + cls + '"' + (here ? ' aria-current="page"' : "") + "><title>" + esc(NAMES[u] || u) + (ic ? " (interchange)" : "") + "</title>";
      if (ic) h += '<circle cx="' + x + '" cy="' + y + '" r="6.5" class="ppc-mmap__ring"/>';
      else h += '<circle cx="' + x + '" cy="' + y + '" r="3.6" class="ppc-mmap__dot" style="stroke:' + LINES[ls[0]].c + '"/>';
      if (here) h += '<circle cx="' + x + '" cy="' + y + '" r="10" class="ppc-mmap__here"/>';
      labels.forEach(function (l) {
        if (l[0] === u) h += '<text x="' + l[1] + '" y="' + l[2] + '" text-anchor="' + l[3] + '" data-pri="' + (here ? 3 : ic ? 2 : 1) + '" class="ppc-mmap__lbl' + (here ? " is-here" : ic ? " is-ic" : "") + '">' + esc(l[4]) + "</text>";
      });
      h += "</a>";
    });
    return h + "</svg>";
  }

  function norm(p) { p = (p || "/").replace(/index\.html$/, ""); return p || "/"; }
  function stPath(u) { return norm(u.split("#")[0].split("?")[0]); }

  function locate() {
    var path = norm(location.pathname), q = location.search || "", best = null, bestLen = -1;
    LINES.forEach(function (L, li) {
      L.st.forEach(function (s, si) {
        var sp = stPath(s[1]), hit = false;
        if (s[1] === "/?view=map") hit = path === "/";
        else if (sp === path) hit = true;
        else if (sp.slice(-1) === "/" && sp !== "/" && path.indexOf(sp) === 0) hit = true;
        if (s[1].indexOf("#") > -1) hit = false; // hash stations never steal the page match
        var len = hit ? sp.length + (sp === path ? 1000 : 0) : -1;
        if (len > bestLen) { bestLen = len; best = { li: li, si: si }; }
      });
    });
    if (best) return best;
    var sec = document.documentElement.getAttribute("data-section");
    for (var i = 0; i < LINES.length; i++) if (LINES[i].id === SEC[sec]) return { li: i, si: -1 };
    return { li: 0, si: -1 };
  }

  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function bullet(L, tag, extra) {
    return "<" + tag + ' class="ppc-metro__bul' + (L.mil ? " is-mil" : "") + '" style="--c:' + L.c + '"' + (extra || "") + ">" + L.n + "</" + tag + ">";
  }
  function track(L, here) {
    var h = '<ol class="ppc-metro__track' + (L.mil ? " is-mil" : "") + '" style="--c:' + L.c + '">';
    L.st.forEach(function (s, i) {
      var on = i === here;
      h += '<li class="ppc-metro__st' + (on ? " is-here" : "") + '"><a href="' + s[1] + '"' + (on ? ' aria-current="page"' : "") + '><span class="ppc-metro__dot" aria-hidden="true"></span><span class="ppc-metro__lbl">' + esc(s[0]) + "</span></a></li>";
    });
    return h + "</ol>";
  }


  var LABEL_GAP = 4; /* CSS px: no label may sit closer than this to a line, disc, ring, other label or the frame */
  function distPointSeg(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
    if (!l2) return Math.hypot(px - x1, py - y1);
    var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }
  function distRectSeg(r, x1, y1, x2, y2) {
    var d = Infinity, pts = [[r.left, r.top], [r.right, r.top], [r.right, r.bottom], [r.left, r.bottom]];
    for (var i = 0; i < 4; i++) d = Math.min(d, distPointSeg(pts[i][0], pts[i][1], x1, y1, x2, y2));
    function dpr(px, py) {
      var cx = Math.max(r.left, Math.min(r.right, px)), cy = Math.max(r.top, Math.min(r.bottom, py));
      return Math.hypot(px - cx, py - cy);
    }
    d = Math.min(d, dpr(x1, y1), dpr(x2, y2));
    for (var i = 1; i < 6; i++) { var t = i / 6; d = Math.min(d, dpr(x1 + t * (x2 - x1), y1 + t * (y2 - y1))); }
    return d;
  }
  function distRectCircle(r, cx, cy, rad) {
    var px = Math.max(r.left, Math.min(r.right, cx)), py = Math.max(r.top, Math.min(r.bottom, cy));
    return Math.hypot(cx - px, cy - py) - rad;
  }
  function gapRects(a, b) {
    var ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    var oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (ox > 0 && oy > 0) return -Math.min(ox, oy);
    if (ox > 0) return -oy;
    if (oy > 0) return -ox;
    return Math.sqrt(ox * ox + oy * oy);
  }
  function inflate(r, p) { return { left: r.left - p, right: r.right + p, top: r.top - p, bottom: r.bottom + p }; }
  function screenPath(p) {
    var sw = parseFloat(getComputedStyle(p).strokeWidth) || 4;
    var len = p.getTotalLength(), n = Math.max(12, Math.ceil(len / 3)), pts = [], ctm = p.getScreenCTM();
    for (var i = 0; i <= n; i++) {
      var pt = p.getPointAtLength(len * i / n), sp = new DOMPoint(pt.x, pt.y).matrixTransform(ctm);
      pts.push([sp.x, sp.y]);
    }
    return { pts: pts, hw: sw / 2 };
  }
  function labelFits(r, sb, paths, circles, placed, gap) {
    if (r.left < sb.left + gap || r.right > sb.right + 0.01 - gap || r.top < sb.top + gap || r.bottom > sb.bottom + 0.01 - gap) return false;
    var i, j, P;
    for (i = 0; i < placed.length; i++) if (gapRects(r, placed[i]) < gap) return false;
    for (i = 0; i < circles.length; i++) if (distRectCircle(r, circles[i].x, circles[i].y, circles[i].r) < gap) return false;
    for (i = 0; i < paths.length; i++) {
      P = paths[i];
      for (j = 1; j < P.pts.length; j++) if (distRectSeg(r, P.pts[j - 1][0], P.pts[j - 1][1], P.pts[j][0], P.pts[j][1]) - P.hw < gap) return false;
    }
    return true;
  }
  function placeMetroLabels(svg) {
    if (!svg || !svg.getClientRects().length) return { placed: 0 };
    /* Frame is the padded map card, not the raw viewBox, so labels may use the inner margin. */
    var frameEl = svg.closest(".tp-fullmap__scroller") || svg.closest("#ppc-metro") || svg.closest(".ppc-mmap") || svg.parentElement || svg;
    var sb = frameEl.getBoundingClientRect();
    /* Compact header: use nav side/bottom padding, but do not climb into the line-selector bar. */
    if (frameEl.id === "ppc-metro") {
      var mmapEl = svg.closest(".ppc-mmap") || svg, mb = mmapEl.getBoundingClientRect();
      var bar = frameEl.querySelector(".ppc-metro__bar");
      var topMin = bar ? bar.getBoundingClientRect().bottom : mb.top;
      sb = { left: sb.left, right: sb.right, top: topMin, bottom: sb.bottom };
    }
    var texts = [].slice.call(svg.querySelectorAll("text"));
    var paths = [].map.call(svg.querySelectorAll("path"), screenPath);
    /* Collision discs are station dots/rings only — the you-are-here halo must not steal the only slot left for the current name. */
    var circles = [].map.call(svg.querySelectorAll("circle.ppc-mmap__dot, circle.ppc-mmap__ring"), function (c) {
      var b = c.getBoundingClientRect();
      return { x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2, r: Math.max(b.width, b.height) / 2 };
    });
    var strokePad = 0, cs = texts[0] && getComputedStyle(texts[0]);
    if (cs) strokePad = (parseFloat(cs.strokeWidth) || 0) / 2;
    texts.sort(function (a, b) { return (+b.getAttribute("data-pri") || 0) - (+a.getAttribute("data-pri") || 0); });
    texts.forEach(function (t) { t.style.visibility = "hidden"; });
    var placed = [], inv = svg.getScreenCTM().inverse();
    function toUser(x, y) { var p = new DOMPoint(x, y).matrixTransform(inv); return [p.x, p.y]; }
    function setPos(t, x, y, anc, lines) {
      t.setAttribute("text-anchor", anc);
      t.textContent = "";
      if (!lines || lines.length < 2) {
        t.textContent = lines ? lines[0] : t.getAttribute("data-name") || "";
        t.setAttribute("x", x.toFixed(1));
        t.setAttribute("y", y.toFixed(1));
        return;
      }
      var lh = 10;
      for (var i = 0; i < lines.length; i++) {
        var ts = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
        ts.setAttribute("x", x.toFixed(1));
        ts.setAttribute("dy", i === 0 ? "0" : String(lh));
        ts.textContent = lines[i];
        t.appendChild(ts);
      }
      t.setAttribute("x", x.toFixed(1));
      t.setAttribute("y", (y - (lines.length - 1) * lh * 0.35).toFixed(1));
    }
    /* Each label must sit closer to its own disc than to any other, and must not stack under a neighbour. */
    var stns = [].map.call(svg.querySelectorAll("a.ppc-mmap__st"), function (a) {
      var c = a.querySelector("circle.ppc-mmap__dot, circle.ppc-mmap__ring") || a.querySelector("circle");
      if (!c) return null;
      var b = c.getBoundingClientRect();
      return { x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2 };
    }).filter(Boolean);
    function nearerOwn(r, own) {
      var dOwn = distRectCircle(r, own.x, own.y, 0), i, d;
      for (i = 0; i < stns.length; i++) {
        if (Math.abs(stns[i].x - own.x) < 0.6 && Math.abs(stns[i].y - own.y) < 0.6) continue;
        d = distRectCircle(r, stns[i].x, stns[i].y, 0);
        if (d + 8 < dOwn) return false;
      }
      return true;
    }
    function noStack(r, relax) {
      var i, o, ox, gap;
      for (i = 0; i < placed.length; i++) {
        o = placed[i];
        ox = Math.min(r.right, o.right) - Math.max(r.left, o.left);
        gap = Math.max(r.top, o.top) - Math.min(r.bottom, o.bottom);
        if (ox > 8 && gap < (relax ? 3 : 12)) return false;
      }
      return true;
    }
    /* v4i: second pass. A name left unplaced by the strict rules is retried with a 2px clearance and
       stacking allowed (never overlapping), so every station keeps its name. */
    function placeOne(t, relax) {
      var a = t.closest("a"), cir = a && a.querySelector("circle.ppc-mmap__dot, circle.ppc-mmap__ring") || (a && a.querySelector("circle"));
      if (!cir) { t.style.visibility = "visible"; return; }
      if (!t.getAttribute("data-name")) t.setAttribute("data-name", t.textContent.trim());
      var name = t.getAttribute("data-name");
      var words = name.split(/\s+/), wraps = [[name]];
      if (words.length > 1) {
        for (var w = 1; w < words.length; w++) wraps.push([words.slice(0, w).join(" "), words.slice(w).join(" ")]);
      }
      var cb = cir.getBoundingClientRect(), sx = (cb.left + cb.right) / 2, sy = (cb.top + cb.bottom) / 2;
      var ic = a.classList.contains("is-ic") || a.classList.contains("is-here") || t.classList.contains("is-here");
      var cands = [], dists = [11, 14, 17, 20, 24, 28, 34, 42, 52, 64, 76];
      var dirs = ic
        ? [[1, -0.7, "start"], [-1, -0.7, "end"], [1, -0.5, "start"], [-1, -0.5, "end"], [1, 0, "start"], [-1, 0, "end"], [1, 0.25, "start"], [-1, 0.25, "end"], [1, -0.25, "start"], [-1, -0.25, "end"], [1, 1, "start"], [-1, 1, "end"], [1, -1, "start"], [-1, -1, "end"], [0, 1, "middle"], [0, -1, "middle"], [1, 0.35, "start"], [-1, 0.35, "end"], [1, -0.35, "start"], [-1, -0.35, "end"]]
        : [[1, -0.7, "start"], [-1, -0.7, "end"], [1, -0.5, "start"], [-1, -0.5, "end"], [1, 0, "start"], [-1, 0, "end"], [0, 1, "middle"], [0, -1, "middle"], [1, 1, "start"], [-1, 1, "end"], [1, -1, "start"], [-1, -1, "end"], [1, 0.4, "start"], [-1, 0.4, "end"], [1, -0.4, "start"], [-1, -0.4, "end"]];
      dists.forEach(function (d) {
        dirs.forEach(function (an) { cands.push([sx + an[0] * d, sy + an[1] * d, an[2]]); });
      });
      var ok = false, i, u, ux, r, g, gMin = (relax || t.classList.contains("is-here") || +t.getAttribute("data-pri") === 3) ? 2 : LABEL_GAP;
      for (g = LABEL_GAP; g >= gMin && !ok; g--) {
        for (u = 0; u < wraps.length && !ok; u++) {
          for (i = 0; i < cands.length; i++) {
            ux = toUser(cands[i][0], cands[i][1]);
            setPos(t, ux[0], ux[1], cands[i][2], wraps[u]);
            t.style.visibility = "visible";
            r = inflate(t.getBoundingClientRect(), strokePad);
            if (labelFits(r, sb, paths, circles, placed, g) && nearerOwn(r, { x: sx, y: sy }) && noStack(r, relax)) { placed.push(r); ok = true; break; }
            t.style.visibility = "hidden";
          }
        }
      }
      if (!ok) {
        t.style.visibility = "hidden";
        t.setAttribute("data-unplaced", "1");
        t.setAttribute("aria-hidden", "true");
      } else { t.removeAttribute("data-unplaced"); t.removeAttribute("aria-hidden"); }
    }
    /* v4i: if any name is still unplaced, place everything again with the failed names first (they pick their
       slot before the neighbours do). Maps that place every name on the first pass never loop. */
    texts.forEach(function (t) { if (!t.getAttribute("data-name")) t.setAttribute("data-name", t.textContent.trim()); });
    var boost = {}, attempt, failed;
    for (attempt = 0; attempt < 8; attempt++) {
      placed.length = 0;
      texts.forEach(function (t) { t.style.visibility = "hidden"; t.removeAttribute("data-unplaced"); });
      texts.sort(function (a, b) {
        var ba = boost[a.getAttribute("data-name")] ? 1 : 0, bb = boost[b.getAttribute("data-name")] ? 1 : 0;
        if (ba !== bb) return bb - ba;
        return (+b.getAttribute("data-pri") || 0) - (+a.getAttribute("data-pri") || 0);
      });
      texts.forEach(function (t) { placeOne(t, false); });
      texts.forEach(function (t) { if (t.getAttribute("data-unplaced")) placeOne(t, true); });
      failed = texts.filter(function (t) { return t.getAttribute("data-unplaced"); });
      if (!failed.length) break;
      failed.forEach(function (t) { boost[t.getAttribute("data-name")] = 1; });
    }
    /* Tight bottom Military row: if any of its names failed, re-place the whole row
       in reserved left / above / right slots so every station keeps a name. */
    (function placeMilRow() {
      function isMil(t) {
        var a = t.closest("a"), href = (a && a.getAttribute("href")) || "";
        return /\/(military|military-pcs|veterans|k9)(\/|$|#)/.test(href);
      }
      var milTs = texts.filter(isMil);
      if (!milTs.length || !milTs.some(function (t) { return t.getAttribute("data-unplaced"); })) return;
      placed.length = 0;
      texts.forEach(function (t) {
        if (isMil(t)) return;
        if (t.style.visibility !== "hidden" && !t.getAttribute("data-unplaced")) {
          placed.push(inflate(t.getBoundingClientRect(), strokePad));
        }
      });
      milTs.sort(function (a, b) {
        var ca = a.closest("a").querySelector("circle.ppc-mmap__dot, circle.ppc-mmap__ring") || a.closest("a").querySelector("circle");
        var cb = b.closest("a").querySelector("circle.ppc-mmap__dot, circle.ppc-mmap__ring") || b.closest("a").querySelector("circle");
        return ca.getBoundingClientRect().left - cb.getBoundingClientRect().left;
      });
      milTs.forEach(function (t, idx) {
        var a = t.closest("a"), cir = a.querySelector("circle.ppc-mmap__dot, circle.ppc-mmap__ring") || a.querySelector("circle");
        var name = t.getAttribute("data-name") || t.textContent.trim();
        if (!t.getAttribute("data-name")) t.setAttribute("data-name", name);
        var words = name.split(/\s+/), wraps = [[name]];
        if (words.length > 1) {
          for (var w = 1; w < words.length; w++) wraps.push([words.slice(0, w).join(" "), words.slice(w).join(" ")]);
        }
        var cb = cir.getBoundingClientRect(), sx = (cb.left + cb.right) / 2, sy = (cb.top + cb.bottom) / 2;
        var isFirst = idx === 0, isLast = idx === milTs.length - 1;
        var dirs = isFirst
          ? [[-1, 0.1, "end"], [-1, -0.5, "end"], [-1, -1, "end"], [0, -1, "middle"], [-1, 1, "end"]]
          : isLast
          ? [[1, 0.1, "start"], [1, -0.5, "start"], [1, -1, "start"], [0, -1, "middle"], [1, 1, "start"]]
          : [[0, -1, "middle"], [0, -1.35, "middle"], [0, -1.7, "middle"], [-0.35, -1, "end"], [0.35, -1, "start"], [0, 1, "middle"]];
        var dists = [12, 15, 18, 22, 26, 32, 40, 50];
        var cands = [];
        dists.forEach(function (d) {
          dirs.forEach(function (an) { cands.push([sx + an[0] * d, sy + an[1] * d, an[2]]); });
        });
        var ok = false, i, u, ux, r, gap;
        for (gap = LABEL_GAP; gap >= 2 && !ok; gap--) {
          for (u = 0; u < wraps.length && !ok; u++) {
            for (i = 0; i < cands.length; i++) {
              ux = toUser(cands[i][0], cands[i][1]);
              setPos(t, ux[0], ux[1], cands[i][2], wraps[u]);
              t.style.visibility = "visible";
              r = inflate(t.getBoundingClientRect(), strokePad);
              if (labelFits(r, sb, paths, circles, placed, gap) && nearerOwn(r, { x: sx, y: sy }) && noStack(r)) {
                placed.push(r); ok = true; break;
              }
              t.style.visibility = "hidden";
            }
          }
        }
        if (!ok) {
          t.style.visibility = "hidden";
          t.setAttribute("data-unplaced", "1");
          t.setAttribute("aria-hidden", "true");
        } else { t.removeAttribute("data-unplaced"); t.removeAttribute("aria-hidden"); }
      });
    })();
    /* Second pass: recover remaining unplaced names (e.g. Philippines on the homepage Line 0) with a slightly tighter gap. */
    texts.forEach(function (t) {
      if (!t.getAttribute("data-unplaced")) return;
      var a = t.closest("a"), cir = a && a.querySelector("circle.ppc-mmap__dot, circle.ppc-mmap__ring") || (a && a.querySelector("circle"));
      if (!cir) return;
      var name = t.getAttribute("data-name") || t.textContent.trim();
      var words = name.split(/\s+/), wraps = [[name]];
      if (words.length > 1) {
        for (var w = 1; w < words.length; w++) wraps.push([words.slice(0, w).join(" "), words.slice(w).join(" ")]);
      }
      var cb = cir.getBoundingClientRect(), sx = (cb.left + cb.right) / 2, sy = (cb.top + cb.bottom) / 2;
      var dirs = [[1, -0.7, "start"], [-1, -0.7, "end"], [1, -0.5, "start"], [-1, -0.5, "end"], [1, 0, "start"], [-1, 0, "end"], [0, -1, "middle"], [0, 1, "middle"], [1, 1, "start"], [-1, 1, "end"], [1, -1, "start"], [-1, -1, "end"]];
      var dists = [12, 15, 18, 22, 26, 32, 40, 50, 64], cands = [];
      dists.forEach(function (d) { dirs.forEach(function (an) { cands.push([sx + an[0] * d, sy + an[1] * d, an[2]]); }); });
      var ok = false, i, u, ux, r, gap;
      for (gap = 3; gap >= 1 && !ok; gap--) {
        for (u = 0; u < wraps.length && !ok; u++) {
          for (i = 0; i < cands.length; i++) {
            ux = toUser(cands[i][0], cands[i][1]);
            setPos(t, ux[0], ux[1], cands[i][2], wraps[u]);
            t.style.visibility = "visible";
            r = inflate(t.getBoundingClientRect(), strokePad);
            if (labelFits(r, sb, paths, circles, placed, gap) && nearerOwn(r, { x: sx, y: sy }) && noStack(r)) { placed.push(r); ok = true; break; }
            t.style.visibility = "hidden";
          }
        }
      }
      if (!ok) {
        t.style.visibility = "hidden";
        t.setAttribute("data-unplaced", "1");
        t.setAttribute("aria-hidden", "true");
      } else { t.removeAttribute("data-unplaced"); t.removeAttribute("aria-hidden"); }
    });
        return { placed: placed.length };
  }
  function placeAllMetroLabels() {
    document.querySelectorAll("#ppc-metro .ppc-mmap svg").forEach(placeMetroLabels);
  }

  function build() {
    if (document.getElementById("ppc-metro")) return;
    var path = location.pathname;
    if (/^\/(de|es|fr|it|ja|ko)\//.test(path) || /print\.html$/.test(path) || window.top !== window.self) return;
    var hdr = document.querySelector("header.top");
    if (!hdr || hdr.closest(".intro")) return;
    var cur = locate(), isTerminal = norm(path) === "/terminal/";
    var nav = document.createElement("nav");
    nav.id = "ppc-metro"; nav.className = "ppc-metro"; nav.setAttribute("aria-label", "Metro map of the site");
    var L = LINES[cur.li];
    var bul = LINES.map(function (x, i) {
      return bullet(x, "button", ' type="button" data-line="' + i + '" aria-pressed="' + (i === cur.li) + '" aria-label="Line ' + x.n + ": " + x.name + '" title="Line ' + x.n + " · " + x.name + '"');
    }).join("");
    var all = LINES.map(function (x) {
      return '<div class="ppc-metro__row">' + bullet(x, "span", ' aria-hidden="true"') + '<span class="ppc-metro__rowname">' + x.name + "</span>" + track(x, x === L ? cur.si : -1) + "</div>";
    }).join("");
    nav.innerHTML =
      '<div class="ppc-metro__bar">' +
        '<p class="ppc-metro__where"><span class="ppc-metro__line">Line ' + L.n + " &middot; " + L.name + "</span>" +
          (cur.si > -1 ? '<span class="ppc-metro__you">You are at <b>' + esc(L.st[cur.si][0]) + "</b></span>" : "") + "</p>" +
        '<div class="ppc-metro__bullets" role="group" aria-label="Lines">' + bul + "</div>" +
        '<button class="ppc-metro__all-btn" type="button" aria-expanded="false" aria-controls="ppc-metro-all">All lines</button>' +
      "</div>" +
      '<div class="ppc-metro__cur">' + track(L, cur.si) + "</div>" +
      '<div class="ppc-mmap">' + svgMap(cur.li, cur.si > -1 ? L.st[cur.si][1] : "") + "</div>" +
      '<div class="ppc-metro__all" id="ppc-metro-all" hidden>' + all + "</div>";
    hdr.parentNode.insertBefore(nav, hdr.nextSibling);
    /* v4e: the metro replaces the hamburger on every inner page (the entrance page has no metro and keeps it). */
    if (norm(path) !== "/") {
      hdr.setAttribute("data-no-menu", "1");
      var oldMenu = document.getElementById("site-menu"); if (oldMenu) oldMenu.remove();
      hdr.querySelectorAll(".menu-btn").forEach(function (b) { b.remove(); });
    }

    document.documentElement.classList.add("ppc-v2");
    var mapBox = nav.querySelector(".ppc-mmap");
    var curBox = nav.querySelector(".ppc-metro__cur"), where = nav.querySelector(".ppc-metro__line");
    function centre() {
      var t = curBox.querySelector(".ppc-metro__track"), h = t && t.querySelector(".is-here");
      if (t && h && t.clientWidth) { var a = h.getBoundingClientRect(), b = t.getBoundingClientRect(); t.scrollLeft += (a.left + a.width / 2) - (b.left + b.width / 2); }
    }
    nav.querySelectorAll("[data-line]").forEach(function (b) {
      b.addEventListener("click", function () {
        var i = +b.getAttribute("data-line"), X = LINES[i];
        curBox.innerHTML = track(X, i === cur.li ? cur.si : -1);
        mapBox.innerHTML = svgMap(i, cur.si > -1 ? L.st[cur.si][1] : "");
        where.innerHTML = "Line " + X.n + " &middot; " + X.name;
        nav.querySelectorAll("[data-line]").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        centre();
        placeAllMetroLabels();
      });
    });
    var ab = nav.querySelector(".ppc-metro__all-btn"), ap = nav.querySelector(".ppc-metro__all");
    ab.addEventListener("click", function () {
      var open = ap.hidden; ap.hidden = !open; ab.setAttribute("aria-expanded", String(open));
      ab.textContent = open ? "Close map" : "All lines";
    });
    setStickyTop();
    wireHomeMenu();
    centre();
    placeAllMetroLabels();
    var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { setStickyTop(); centre(); placeAllMetroLabels(); }, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { centre(); placeAllMetroLabels(); });
    window.addEventListener("load", function () { setStickyTop(); placeAllMetroLabels(); });
  }

  function setStickyTop() {
    var h = document.querySelector("header.top");
    var hh = (h && h.getBoundingClientRect().height) ? Math.round(h.getBoundingClientRect().height) : 62;
    document.documentElement.style.setProperty("--ppc-sticky-top", hh + "px");
  }

  /* v4f: homepage menu — group by metro line, scroll the panel (not the page), lock body scroll on iOS. */
  var MENU_GROUPS = [
    { n: "1", name: "Destinations", c: "#d9b765", keys: ["World map", "Laws"] },
    { n: "2", name: "Vet & paperwork", c: "#a7b1d3", keys: ["Vet"] },
    { n: "3", name: "Airlines", c: "#98c6cc", keys: ["Plane", "Compare"] },
    { n: "4", name: "Gear", c: "#dfa572", keys: ["Products", "Guides"] },
    { n: "6", name: "Stay & ground", c: "#d3a0b1", keys: ["Hotel", "Rides"] },
    { n: "7", name: "Grooming", c: "#c6a4db", keys: ["Grooming"] },
    { n: "8", name: "Community", c: "#9dc2a0", keys: ["Forum", "Adoptions", "News"] },
    { n: "B", name: "Business", c: "#8b9ce2", keys: ["For Business"] },
    { n: "M", name: "Military", c: "#0a2e5c", keys: ["K9", "Service dogs", "Veterans"], mil: true },
    { n: "", name: "", c: "", keys: ["About"] }
  ];
  function menuKey(a) {
    var t = (a.getAttribute("aria-label") || a.textContent || "").replace(/\s+/g, " ").trim();
    t = t.replace(/\s*—.*$/, ""); /* drop the Christmas aria suffix */
    return t;
  }
  /* v4g: every pill carries the same single-frame icon tile (.pst). Compare, Guides and About had none; same monoline style (24 grid, 1.75 stroke). */
  var MENU_ICONS = {
    "Compare": ["flight", '<path d="M4 8h13M13.5 4.5 17 8l-3.5 3.5M20 16H7M10.5 12.5 7 16l3.5 3.5"/>'],
    "Guides": ["shop", '<path d="M12 6.2C10.3 5 7.8 4.6 4.6 4.8v12.6c3.2-.2 5.7.2 7.4 1.4 1.7-1.2 4.2-1.6 7.4-1.4V4.8c-3.2-.2-5.7.2-7.4 1.4ZM12 6.2v12.6"/>'],
    "About": ["map", '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.2M12 7.9v.01"/>']
  };
  function ensureMenuIcon(a) {
    if (a.querySelector(".pst")) return;
    var k = menuKey(a), ic = MENU_ICONS[k];
    if (!ic) return;
    var label = a.textContent.replace(/\s+/g, " ").trim();
    a.innerHTML = '<span class="pst theme-' + ic[0] + '" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + ic[1] + '</svg></span><span class="lbl">' + label + "</span>";
  }
  function enhanceHomeMenu(m) {
    if (!m || m.getAttribute("data-ppc-mnu") === "1") return;
    var links = [].slice.call(m.querySelectorAll("a")), by = {};
    links.forEach(function (a) { by[menuKey(a)] = a; });
    if (!by["World map"] && !by["Compare"]) return;
    var h = "", used = {};
    MENU_GROUPS.forEach(function (g) {
      var items = g.keys.map(function (k) { return by[k]; }).filter(Boolean);
      if (!items.length) return;
      items.forEach(function (a) { used[menuKey(a)] = true; });
      if (g.n) {
        h += '<div class="ppc-mnu__group"><p class="ppc-mnu__line">' +
          '<span class="ppc-metro__bul' + (g.mil ? " is-mil" : "") + '" style="--c:' + g.c + '" aria-hidden="true">' + g.n + "</span>" +
          "<span>Line " + g.n + " · " + g.name + "</span></p>";
      } else h += '<div class="ppc-mnu__group">';
      items.forEach(function (a) {
        a.classList.add("ppc-mnu__item");
        ensureMenuIcon(a);
        h += a.outerHTML;
      });
      h += "</div>";
    });
    /* any leftover link (should be none) */
    links.forEach(function (a) { if (!used[menuKey(a)] && menuKey(a) !== "Updates") h += a.outerHTML.replace("<a ", '<a class="ppc-mnu__item" '); }); /* v4g: "Updates" (airline log) duplicates News, so it is left out of the menu */
    m.innerHTML = h;
    m.classList.add("ppc-mnu");
    m.setAttribute("data-ppc-mnu", "1");
  }
  function lockPageScroll(on) {
    var b = document.body;
    if (on) {
      if (b.dataset.ppcLock != null) return;
      var y = window.scrollY || window.pageYOffset || 0;
      b.dataset.ppcLock = String(y);
      b.style.position = "fixed";
      b.style.top = "-" + y + "px";
      b.style.left = "0";
      b.style.right = "0";
      b.style.width = "100%";
      document.documentElement.style.overflow = "hidden";
    } else if (b.dataset.ppcLock != null) {
      var y2 = parseInt(b.dataset.ppcLock, 10) || 0;
      delete b.dataset.ppcLock;
      b.style.position = ""; b.style.top = ""; b.style.left = ""; b.style.right = ""; b.style.width = "";
      document.documentElement.style.overflow = "";
      window.scrollTo(0, y2);
    }
  }
  function wireHomeMenu() {
    if (norm(location.pathname) !== "/") return;
    var tries = 0;
    function go() {
      var m = document.getElementById("site-menu");
      if (m && m.querySelector("a")) {
        enhanceHomeMenu(m);
        var btn = document.querySelector("header.top .menu-btn");
        function sync() {
          var open = m.classList.contains("open");
          lockPageScroll(open);
          if (btn) {
            var lab = btn.querySelector("[data-i18n], span:last-child") || btn;
            if (lab && lab !== btn && !lab.querySelector("svg")) lab.textContent = open ? "Close" : "Menu";
            btn.setAttribute("aria-expanded", open ? "true" : "false");
          }
        }
        if (!m._ppcWired) {
          m._ppcWired = true;
          new MutationObserver(sync).observe(m, { attributes: true, attributeFilter: ["class"] });
          document.addEventListener("keydown", function (e) { if (e.key === "Escape" && m.classList.contains("open") && btn) btn.click(); });
        }
        sync();
        return;
      }
      if (++tries < 40) setTimeout(go, 50);
    }
    go();
  }

  /* v6: managed pan/zoom on the terminal full map (no native overflow scroll).
     Initial view is framed on the useful station/label bbox. Pan is clamped to
     that bbox plus a margin, so the frame cannot wander into empty navy.
     Pinch zooms about the finger midpoint; +/− zoom about the visible centre.
     Labels that would be cut by the frame are hidden (fully in, or fully out). */
  var ZSTEP = 1.5, TAP_SLOP = 10, DRAG_SLOP = 5, DBL_MS = 350, DBL_DIST = 28;
  var CONTENT_PAD = 32, FRAME_INSET = 10;

  function wireFullmapZoom() {
    var root = document.querySelector(".tp-fullmap");
    var scroller = root && root.querySelector(".tp-fullmap__scroller");
    var svg = scroller && scroller.querySelector("svg");
    if (!root || !scroller || !svg || root.getAttribute("data-zoom") === "1") return;
    root.setAttribute("data-zoom", "1");

    var viewport = document.createElement("div");
    viewport.className = "tp-fullmap__viewport";
    var stage = document.createElement("div");
    stage.className = "tp-fullmap__stage";
    svg.parentNode.insertBefore(viewport, svg);
    viewport.appendChild(stage);
    stage.appendChild(svg);
    scroller.classList.add("has-zoom");

    var controls = document.createElement("div");
    controls.className = "tp-fullmap__zoom";
    controls.setAttribute("role", "group");
    controls.setAttribute("aria-label", "Map zoom");
    controls.innerHTML =
      '<button type="button" class="tp-fullmap__zbtn" data-z="in" aria-label="Zoom in">+</button>' +
      '<button type="button" class="tp-fullmap__zbtn" data-z="out" aria-label="Zoom out">\u2212</button>' +
      '<button type="button" class="tp-fullmap__zbtn tp-fullmap__zbtn--reset" data-z="reset" aria-label="Reset map view">' +
        '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12a7.5 7.5 0 1 0 2.1-5.2"/><path d="M4.5 4.8v4.4h4.4"/></svg>' +
      "</button>";
    scroller.appendChild(controls);

    var scale = 1, tx = 0, ty = 0, userMoved = false;
    var ignoreClick = false, didPinch = false;
    var lastTapAt = 0, lastTapX = 0, lastTapY = 0, pendingTap = null;
    var pinch0 = null, drag0 = null, mouseId = null, cachedBox = null;

    function svgSize() {
      return { w: stage.offsetWidth || 1046, h: stage.offsetHeight || 794 };
    }
    function viewSize() {
      return { w: viewport.clientWidth, h: viewport.clientHeight };
    }
    function visibleFrame() {
      var r = viewport.getBoundingClientRect();
      var left = Math.max(r.left, 0), top = Math.max(r.top, 0);
      var right = Math.min(r.right, window.innerWidth);
      var bottom = Math.min(r.bottom, window.innerHeight);
      var br = controls.getBoundingClientRect();
      if (br && br.width && br.left < right && br.right > left && br.top < bottom && br.bottom > top) {
        right = Math.min(right, br.left - 4);
      }
      return { left: left, top: top, right: right, bottom: bottom, w: Math.max(0, right - left), h: Math.max(0, bottom - top) };
    }
    function labelAnchor(tEl) {
      var x = tEl.getAttribute("x"), y = tEl.getAttribute("y");
      var ts = tEl.querySelector("tspan");
      if ((x == null || x === "") && ts) x = ts.getAttribute("x");
      if ((y == null || y === "") && ts) y = ts.getAttribute("y");
      return [parseFloat(x) || 0, parseFloat(y) || 0];
    }
    function setLabelTransform(el, dx, dy) {
      var inv = 1 / (scale || 1);
      var a = labelAnchor(el);
      dx = dx || 0;
      dy = dy || 0;
      if (Math.abs(scale - 1) < 0.001 && !dx && !dy) {
        el.removeAttribute("transform");
        return;
      }
      /* dx, dy are screen pixels: scale(inv) then stage scale cancel out. */
      el.setAttribute("transform",
        "translate(" + a[0] + " " + a[1] + ") scale(" + inv + ") translate(" + (-a[0] + dx) + " " + (-a[1] + dy) + ")");
    }
    function applyLabelScales() {
      var nodes = svg.querySelectorAll("text.ppc-mmap__lbl"), i;
      for (i = 0; i < nodes.length; i++) setLabelTransform(nodes[i], 0, 0);
    }
    function contentBox() {
      if (cachedBox) return cachedBox;
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      function add(x, y, w, h) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x + w > maxX) maxX = x + w;
        if (y + h > maxY) maxY = y + h;
      }
      var circles = svg.querySelectorAll("circle.ppc-mmap__dot, circle.ppc-mmap__ring");
      for (var i = 0; i < circles.length; i++) {
        var c = circles[i], cx = parseFloat(c.getAttribute("cx")) || 0, cy = parseFloat(c.getAttribute("cy")) || 0, cr = parseFloat(c.getAttribute("r")) || 6;
        add(cx - cr, cy - cr, cr * 2, cr * 2);
      }
      /* Measure labels in SVG user space. Temporarily drop our zoom transform so
         getBBox matches the zoom-1 (constant screen) size used for clamping. */
      var labels = svg.querySelectorAll("text.ppc-mmap__lbl"), saved = [];
      for (var j = 0; j < labels.length; j++) {
        saved[j] = labels[j].getAttribute("transform");
        labels[j].removeAttribute("transform");
      }
      for (var k = 0; k < labels.length; k++) {
        try {
          var b = labels[k].getBBox();
          if (b && b.width > 0 && b.height > 0) add(b.x, b.y, b.width, b.height);
        } catch (err) {}
      }
      for (var n = 0; n < labels.length; n++) {
        if (saved[n]) labels[n].setAttribute("transform", saved[n]);
        else labels[n].removeAttribute("transform");
      }
      var s = svgSize();
      if (!isFinite(minX)) { minX = 0; minY = 0; maxX = s.w; maxY = s.h; }
      /* Map SVG units (viewBox 1046×794) onto the laid-out stage size. */
      var vb = svg.viewBox && svg.viewBox.baseVal;
      var vw = (vb && vb.width) || 1046, vh = (vb && vb.height) || 794;
      var sx = s.w / vw, sy = s.h / vh;
      cachedBox = {
        x: minX * sx - CONTENT_PAD,
        y: minY * sy - CONTENT_PAD,
        w: (maxX - minX) * sx + CONTENT_PAD * 2,
        h: (maxY - minY) * sy + CONTENT_PAD * 2
      };
      return cachedBox;
    }
    function clampToContentBox() {
      var c = contentBox(), v = viewSize();
      var cL = c.x * scale, cT = c.y * scale, cR = (c.x + c.w) * scale, cB = (c.y + c.h) * scale;
      var cW = cR - cL, cH = cB - cT;
      if (cW <= v.w) tx = (v.w - cW) / 2 - cL;
      else tx = Math.min(-cL, Math.max(v.w - cR, tx));
      if (cH <= v.h) ty = (v.h - cH) / 2 - cT;
      else ty = Math.min(-cT, Math.max(v.h - cB, ty));
    }
    /* The content bbox is a rectangle over a plus-shaped network, so a pan that
       stays inside the bbox can still show only navy. If no station falls in
       the visible window, pull the nearest one to the centre. */
    function nudgeToStations() {
      var pts = stationPoints();
      if (!pts.length) return;
      var v = viewSize();
      var pad = 20 / scale;
      var L = -tx / scale + pad, T = -ty / scale + pad;
      var R = (v.w - tx) / scale - pad, B = (v.h - ty) / scale - pad;
      if (R <= L || B <= T) return;
      var nearest = null, bestD = Infinity, i, p, dx, dy, qx, qy, d;
      for (i = 0; i < pts.length; i++) {
        p = pts[i];
        if (p.x >= L && p.x <= R && p.y >= T && p.y <= B) return;
        qx = Math.min(R, Math.max(L, p.x));
        qy = Math.min(B, Math.max(T, p.y));
        dx = p.x - qx; dy = p.y - qy;
        d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; nearest = p; }
      }
      if (!nearest) return;
      tx = v.w / 2 - nearest.x * scale;
      ty = v.h / 2 - nearest.y * scale;
    }
    function clampPan() {
      clampToContentBox();
      nudgeToStations();
      clampToContentBox();
    }
    var MAIN_PRI = {
      "routes": 100, "country guides": 98, "airline policies": 97, "world map": 110,
      "usa state map": 95, "military gate": 109, "health certificate": 93, "pet passport": 92,
      "board now": 85, "hotels": 84, "service dogs": 83, "under-seat sizes": 82, "compare": 81,
      "philippines": 78, "india": 77, "vet hall": 76, "groomers": 75, "checklist": 74,
      "tools hall": 73, "all products": 72, "pcs moves": 71, "forum": 70, "insurance": 69,
      "flight volunteers": 68, "airports": 67, "titer countdown": 66, "hotel pet rules": 65,
      "laws": 64, "partner vets": 63, "us clinics": 62, "carriers & crates": 61, "soft carriers": 60
    };
    var LABEL_GAP = 6;
    var LINE_GAP = 4;
    function labelName(el) {
      var tspans = el.querySelectorAll("tspan"), parts = [], i;
      if (tspans.length) {
        for (i = 0; i < tspans.length; i++) parts.push((tspans[i].textContent || "").trim());
        return parts.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
      }
      return (el.textContent || "").replace(/\s+/g, " ").trim();
    }
    function labelPriority(el) {
      var key = labelName(el).toLowerCase();
      var p = MAIN_PRI[key] != null ? MAIN_PRI[key] : 20;
      if (el.classList.contains("is-here")) p += 50;
      if (el.classList.contains("is-ic")) p += 20;
      var dp = parseFloat(el.getAttribute("data-pri"));
      if (dp) p += dp * 2;
      return p;
    }
    function rectsOverlap(a, b, gap) {
      return a.left < b.right + gap && a.right + gap > b.left && a.top < b.bottom + gap && a.bottom + gap > b.top;
    }
    function segHitsRect(x1, y1, x2, y2, L, T, R, B) {
      function outcode(x, y) {
        var c = 0;
        if (x < L) c |= 1;
        if (x > R) c |= 2;
        if (y < T) c |= 4;
        if (y > B) c |= 8;
        return c;
      }
      var c1 = outcode(x1, y1), c2 = outcode(x2, y2), dx, dy, c, x, y;
      while (true) {
        if (!(c1 | c2)) return true;
        if (c1 & c2) return false;
        c = c1 || c2;
        dx = x2 - x1;
        dy = y2 - y1;
        if (c & 1) { y = y1 + dy * (L - x1) / (dx || 1e-9); x = L; }
        else if (c & 2) { y = y1 + dy * (R - x1) / (dx || 1e-9); x = R; }
        else if (c & 4) { x = x1 + dx * (T - y1) / (dy || 1e-9); y = T; }
        else { x = x1 + dx * (B - y1) / (dy || 1e-9); y = B; }
        if (c === c1) { x1 = x; y1 = y; c1 = outcode(x1, y1); }
        else { x2 = x; y2 = y; c2 = outcode(x2, y2); }
      }
    }
    var lineCache = null;
    function buildLineCache() {
      var paths = svg.querySelectorAll("path.ppc-mmap__ln, path.ppc-mmap__case");
      var out = [], i, p, len, sw, pts, step, d, pt, last, lp;
      for (i = 0; i < paths.length; i++) {
        p = paths[i];
        if (!p.getTotalLength) continue;
        try { len = p.getTotalLength(); } catch (err) { continue; }
        if (!len || len < 1) continue;
        sw = parseFloat(getComputedStyle(p).strokeWidth);
        if (!isFinite(sw) || sw <= 0) sw = 5;
        pts = [];
        step = Math.min(8, Math.max(4, len / 48));
        for (d = 0; d <= len; d += step) {
          pt = p.getPointAtLength(Math.min(d, len));
          pts.push([pt.x, pt.y]);
        }
        last = p.getPointAtLength(len);
        lp = pts[pts.length - 1];
        if (!lp || lp[0] !== last.x || lp[1] !== last.y) pts.push([last.x, last.y]);
        out.push({ pts: pts, sw: sw });
      }
      lineCache = out;
    }
    function mapUserToScreen(x, y, ctm) {
      return { x: ctm.a * x + ctm.c * y + ctm.e, y: ctm.b * x + ctm.d * y + ctm.f };
    }
    function labelHitsLine(r) {
      if (!lineCache) buildLineCache();
      var ctm = svg.getScreenCTM();
      if (!ctm || !lineCache.length) return false;
      var unit = Math.sqrt(ctm.a * ctm.a + ctm.b * ctm.b) || scale || 1;
      var i, j, lin, pad, s1, s2, L, T, R, B, pts;
      for (i = 0; i < lineCache.length; i++) {
        lin = lineCache[i];
        pad = lin.sw * unit / 2 + LINE_GAP;
        L = r.left - pad;
        T = r.top - pad;
        R = r.right + pad;
        B = r.bottom + pad;
        pts = lin.pts;
        for (j = 1; j < pts.length; j++) {
          s1 = mapUserToScreen(pts[j - 1][0], pts[j - 1][1], ctm);
          s2 = mapUserToScreen(pts[j][0], pts[j][1], ctm);
          if (segHitsRect(s1.x, s1.y, s2.x, s2.y, L, T, R, B)) return true;
        }
      }
      return false;
    }
    var SHIFT_DIRS = [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]];
    var SHIFT_DIST = [0, 14, 22, 32];
    /* Show as many constant-size labels as fit: fully inside the frame, no
       label-label or label-line overlap, hubs first. Try above/below/left/right
       before hiding. */
    function clipLabels() {
      if (!lineCache) buildLineCache();
      var vis = visibleFrame();
      var L = vis.left + FRAME_INSET, T = vis.top + FRAME_INSET;
      var R = vis.right - FRAME_INSET, B = vis.bottom - FRAME_INSET;
      var nodes = svg.querySelectorAll("text.ppc-mmap__lbl");
      var items = [], i, tEl;
      for (i = 0; i < nodes.length; i++) {
        tEl = nodes[i];
        if (tEl.getAttribute("data-unplaced") === "1") {
          tEl.style.visibility = "hidden";
          continue;
        }
        items.push({ el: tEl, pri: labelPriority(tEl), name: labelName(tEl) });
      }
      items.sort(function (a, b) {
        if (b.pri !== a.pri) return b.pri - a.pri;
        return a.name.localeCompare(b.name);
      });
      var placed = [];
      function candidateOk(r) {
        if (r.width < 0.5 || r.height < 0.5) return false;
        if (!(r.left >= L - 0.6 && r.right <= R + 0.6 && r.top >= T - 0.6 && r.bottom <= B + 0.6)) return false;
        var p;
        for (p = 0; p < placed.length; p++) {
          if (rectsOverlap(r, placed[p], LABEL_GAP)) return false;
        }
        if (labelHitsLine(r)) return false;
        return true;
      }
      for (i = 0; i < items.length; i++) {
        tEl = items[i].el;
        var found = false, r = null, di, dd, dist, dx, dy, dir;
        for (dd = 0; dd < SHIFT_DIST.length && !found; dd++) {
          dist = SHIFT_DIST[dd];
          for (di = 0; di < SHIFT_DIRS.length && !found; di++) {
            dir = SHIFT_DIRS[di];
            if (dist === 0 && (dir[0] || dir[1])) continue;
            if (dist !== 0 && !dir[0] && !dir[1]) continue;
            dx = dir[0] * dist;
            dy = dir[1] * dist;
            setLabelTransform(tEl, dx, dy);
            r = tEl.getBoundingClientRect();
            if (candidateOk(r)) {
              found = true;
              tEl.style.visibility = "visible";
              tEl.removeAttribute("data-clipped");
              tEl.setAttribute("data-shift", dx + "," + dy);
              placed.push(r);
            }
          }
        }
        if (!found) {
          setLabelTransform(tEl, 0, 0);
          tEl.style.visibility = "hidden";
          tEl.setAttribute("data-clipped", "blocked");
          tEl.removeAttribute("data-shift");
        }
      }
    }
    function paint() {
      clampPan();
      stage.style.transform = "translate(" + tx + "px, " + ty + "px) scale(" + scale + ")";
      applyLabelScales();
      clipLabels();
      updateButtons();
      syncZoomButtons();
      var zoomed = scale > minScale() + 0.001;
      scroller.classList.toggle("is-zoomed", zoomed);
      viewport.classList.toggle("is-zoomed", zoomed);
    }
    function stationPoints() {
      var s = svgSize();
      var vb = svg.viewBox && svg.viewBox.baseVal;
      var vw = (vb && vb.width) || 1046, vh = (vb && vb.height) || 794;
      var sx = s.w / vw, sy = s.h / vh;
      var pts = [], seen = {};
      var nodes = svg.querySelectorAll("circle.ppc-mmap__dot, circle.ppc-mmap__ring");
      for (var i = 0; i < nodes.length; i++) {
        var x = (parseFloat(nodes[i].getAttribute("cx")) || 0) * sx;
        var y = (parseFloat(nodes[i].getAttribute("cy")) || 0) * sy;
        var key = Math.round(x) + "," + Math.round(y);
        if (seen[key]) continue;
        seen[key] = 1;
        pts.push({ x: x, y: y, ring: nodes[i].classList.contains("ppc-mmap__ring") });
      }
      return pts;
    }
    var MAP_ASPECT = 1046 / 794;
    /* On phones and tablets, size the viewport to the plan's aspect so a fit
       scale can show the whole network with no tall empty band. Desktop keeps
       the natural SVG height. */
    function sizeViewport() {
      if (window.innerWidth >= 1100) {
        viewport.style.width = "";
        viewport.style.height = "";
        return;
      }
      viewport.style.width = "100%";
      viewport.style.height = "";
      var availW = viewport.clientWidth || scroller.clientWidth;
      var maxH = Math.min(window.innerHeight * 0.7, 720);
      var w = availW, h = w / MAP_ASPECT;
      if (h > maxH) { h = maxH; w = h * MAP_ASPECT; }
      if (w > availW) { w = availW; h = w / MAP_ASPECT; }
      viewport.style.width = Math.max(120, Math.round(w)) + "px";
      viewport.style.height = Math.max(90, Math.round(h)) + "px";
    }
    function computeFitScale() {
      var c = contentBox(), v = viewSize();
      if (!c.w || !c.h || !v.w || !v.h) return 1;
      /* Reserve room for constant-size (13px) labels around the network so
         edge names like World map and Military gate can sit fully inside. */
      var pad = 20;
      var vw = Math.max(48, v.w - pad * 2), vh = Math.max(48, v.h - pad * 2);
      return Math.min(vw / c.w, vh / c.h);
    }
    function minScale() { return computeFitScale(); }
    function maxScale() { return computeFitScale() * 4; }
    function frameInitial() {
      cachedBox = null;
      sizeViewport();
      var c = contentBox(), v = viewSize();
      scale = computeFitScale();
      tx = v.w / 2 - (c.x + c.w / 2) * scale;
      ty = v.h / 2 - (c.y + c.h / 2) * scale;
      paint();
    }
    function zoomAt(cx, cy, newScale) {
      newScale = Math.max(minScale(), Math.min(maxScale(), newScale));
      if (Math.abs(newScale - scale) < 0.0001) { paint(); return; }
      userMoved = true;
      dismissCue();
      var r = viewport.getBoundingClientRect();
      var mx = cx - r.left, my = cy - r.top;
      var k = newScale / (scale || 1);
      tx = mx - (mx - tx) * k;
      ty = my - (my - ty) * k;
      scale = newScale;
      paint();
    }
    function visibleCenter() {
      var vis = visibleFrame();
      return { x: vis.left + vis.w / 2, y: vis.top + vis.h / 2 };
    }
    function zoomBy(factor) {
      var c = visibleCenter();
      zoomAt(c.x, c.y, scale * factor);
    }
    function resetView() {
      if (pendingTap) { clearTimeout(pendingTap.tid); pendingTap = null; }
      userMoved = false;
      frameInitial();
    }
    function updateButtons() {
      var out = controls.querySelector('[data-z="out"]');
      var inn = controls.querySelector('[data-z="in"]');
      if (out) out.disabled = scale <= minScale() + 0.001;
      if (inn) inn.disabled = scale >= maxScale() - 0.001;
    }
    function syncZoomButtons() {
      var sr = scroller.getBoundingClientRect();
      var ch = controls.offsetHeight || 148;
      var vh = window.innerHeight, vw = window.innerWidth;
      var visBottom = Math.min(sr.bottom, vh - 8);
      var visTop = Math.max(sr.top, 8);
      var visRight = Math.min(sr.right, vw - 8);
      if (visBottom - visTop < 48 || visRight < sr.left + 40) return;
      var top = visBottom - ch - 12 - sr.top;
      if (top < 8) top = 8;
      if (top + ch + 8 > sr.height) top = Math.max(8, sr.height - ch - 8);
      var right = sr.right - visRight + 8;
      if (right < 8) right = 8;
      controls.style.top = Math.round(top) + "px";
      controls.style.bottom = "auto";
      controls.style.right = Math.round(right) + "px";
    }
    function cancelPendingTap() {
      if (pendingTap) { clearTimeout(pendingTap.tid); pendingTap = null; }
    }
    function stationFromPoint(x, y) {
      var el = document.elementFromPoint(x, y);
      return el && el.closest ? el.closest("a.ppc-mmap__st") : null;
    }
    function openStation(a) {
      if (!a) return;
      var href = a.getAttribute("href");
      if (!href) return;
      window.location.href = href;
    }
    function distPts(ax, ay, bx, by) {
      var dx = ax - bx, dy = ay - by;
      return Math.sqrt(dx * dx + dy * dy);
    }

    controls.addEventListener("click", function (e) {
      var b = e.target.closest("[data-z]");
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      cancelPendingTap();
      dismissCue();
      if (b.getAttribute("data-z") === "in") zoomBy(ZSTEP);
      else if (b.getAttribute("data-z") === "out") zoomBy(1 / ZSTEP);
      else resetView();
    });
    controls.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    controls.addEventListener("touchstart", function (e) { e.stopPropagation(); }, { passive: true });

    viewport.addEventListener("wheel", function (e) {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        zoomAt(e.clientX, e.clientY, scale * Math.exp(-e.deltaY * 0.01));
        return;
      }
      var goingIn = e.deltaY < 0;
      if (scale <= minScale() + 0.001 && !goingIn) return;
      e.preventDefault();
      var dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 16;
      if (e.deltaMode === 2) dy *= 800;
      zoomAt(e.clientX, e.clientY, scale * Math.exp(-dy * 0.0018));
    }, { passive: false });

    /* Mouse: grab to pan (managed, including at zoom 1). Capture only after 5px. */
    viewport.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      if (e.target.closest && e.target.closest(".tp-fullmap__zoom")) return;
      mouseId = e.pointerId;
      ignoreClick = false;
      drag0 = { x: e.clientX, y: e.clientY, tx: tx, ty: ty, moved: 0, captured: false };
    });
    viewport.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || !drag0 || e.pointerId !== mouseId) return;
      var moved = distPts(e.clientX, e.clientY, drag0.x, drag0.y);
      if (moved <= DRAG_SLOP) return;
      drag0.moved = moved;
      ignoreClick = true;
      if (!drag0.captured) {
        drag0.captured = true;
        try { viewport.setPointerCapture(e.pointerId); } catch (err) {}
      }
      viewport.classList.add("is-grabbing");
      userMoved = true;
      dismissCue();
      tx = drag0.tx + (e.clientX - drag0.x);
      ty = drag0.ty + (e.clientY - drag0.y);
      paint();
    });
    function endMouse(e) {
      if (e.pointerType && e.pointerType !== "mouse") return;
      if (drag0 && drag0.moved > DRAG_SLOP) ignoreClick = true;
      drag0 = null;
      mouseId = null;
      viewport.classList.remove("is-grabbing");
    }
    viewport.addEventListener("pointerup", endMouse);
    viewport.addEventListener("pointercancel", endMouse);
    viewport.addEventListener("dblclick", function (e) {
      if (e.target.closest && e.target.closest(".tp-fullmap__zoom")) return;
      e.preventDefault();
      resetView();
    });

    function touchPair(touches) {
      var a = touches[0], b = touches[1];
      return {
        dist: distPts(a.clientX, a.clientY, b.clientX, b.clientY) || 1,
        midX: (a.clientX + b.clientX) / 2,
        midY: (a.clientY + b.clientY) / 2
      };
    }
    viewport.addEventListener("touchstart", function (e) {
      if (e.target.closest && e.target.closest(".tp-fullmap__zoom")) return;
      if (e.touches.length >= 2) {
        cancelPendingTap();
        didPinch = true;
        ignoreClick = true;
        drag0 = null;
        var p = touchPair(e.touches);
        pinch0 = { dist: p.dist, midX: p.midX, midY: p.midY, scale: scale, tx: tx, ty: ty };
        return;
      }
      if (e.touches.length === 1) {
        var t1 = e.touches[0];
        drag0 = { x: t1.clientX, y: t1.clientY, tx: tx, ty: ty, moved: 0, axis: null };
      }
    }, { passive: true });

    viewport.addEventListener("touchmove", function (e) {
      if (e.touches.length >= 2) {
        e.preventDefault();
        didPinch = true;
        ignoreClick = true;
        if (!pinch0) {
          var p0 = touchPair(e.touches);
          pinch0 = { dist: p0.dist, midX: p0.midX, midY: p0.midY, scale: scale, tx: tx, ty: ty };
        }
        var p = touchPair(e.touches);
        var newScale = Math.max(minScale(), Math.min(maxScale(), pinch0.scale * (p.dist / pinch0.dist)));
        userMoved = true;
        dismissCue();
        var r = viewport.getBoundingClientRect();
        var sx = pinch0.midX - r.left, sy = pinch0.midY - r.top;
        var wx = (sx - pinch0.tx) / (pinch0.scale || 1);
        var wy = (sy - pinch0.ty) / (pinch0.scale || 1);
        scale = newScale;
        tx = (p.midX - r.left) - wx * scale;
        ty = (p.midY - r.top) - wy * scale;
        paint();
        return;
      }
      if (!drag0 || e.touches.length !== 1) return;
      var t2 = e.touches[0];
      var dx = t2.clientX - drag0.x, dy = t2.clientY - drag0.y;
      var moved = Math.sqrt(dx * dx + dy * dy);
      if (moved <= TAP_SLOP) return;
      /* At zoom 1, only steal a clearly horizontal drag; a vertical swipe must
         still scroll the page. Once zoomed, the map takes the gesture. */
      if (scale <= minScale() + 0.001 && drag0.axis == null) {
        drag0.axis = Math.abs(dx) > Math.abs(dy) * 1.15 ? "map" : "page";
      }
      if (scale <= minScale() + 0.001 && drag0.axis === "page") return;
      e.preventDefault();
      drag0.moved = moved;
      ignoreClick = true;
      userMoved = true;
      dismissCue();
      cancelPendingTap();
      tx = drag0.tx + dx;
      ty = drag0.ty + dy;
      paint();
    }, { passive: false });

    viewport.addEventListener("touchend", function (e) {
      if (e.touches.length >= 2) return;
      if (e.touches.length === 1) { pinch0 = null; return; }
      var wasPinch = didPinch;
      pinch0 = null;
      if (wasPinch) {
        drag0 = null;
        paint();
        setTimeout(function () { didPinch = false; }, 50);
        return;
      }
      if (!drag0) return;
      var ch = e.changedTouches && e.changedTouches[0];
      var x = ch ? ch.clientX : drag0.x, y = ch ? ch.clientY : drag0.y;
      var moved = drag0.moved || distPts(x, y, drag0.x, drag0.y);
      drag0 = null;
      if (moved > TAP_SLOP) { ignoreClick = true; return; }
      var now = Date.now();
      if (now - lastTapAt <= DBL_MS && distPts(x, y, lastTapX, lastTapY) <= DBL_DIST) {
        cancelPendingTap();
        ignoreClick = true;
        lastTapAt = 0;
        resetView();
        return;
      }
      lastTapAt = now; lastTapX = x; lastTapY = y;
      var link = stationFromPoint(x, y);
      cancelPendingTap();
      pendingTap = {
        link: link,
        tid: setTimeout(function () {
          var job = pendingTap; pendingTap = null;
          if (job && job.link && !didPinch) {
            ignoreClick = false;
            openStation(job.link);
          }
        }, DBL_MS)
      };
    }, { passive: true });

    document.addEventListener("click", function (e) {
      if (!root.contains(e.target)) return;
      if (e.target.closest && e.target.closest(".tp-fullmap__zoom")) return;
      if (ignoreClick || didPinch || pendingTap) {
        e.preventDefault();
        e.stopPropagation();
        if (!pendingTap) ignoreClick = false;
      }
    }, true);

    window.addEventListener("resize", function () {
      cachedBox = null;
      syncCue();
      if (!userMoved) frameInitial();
      else { sizeViewport(); paint(); }
    });
    window.addEventListener("scroll", function () {
      clipLabels();
      syncZoomButtons();
    }, { passive: true });

    var cueDismissed = false;
    function mapCue() {
      return root.querySelector(".tp-fullmap__cue");
    }
    function syncCue() {
      var cue = mapCue();
      if (!cue) return;
      if (cueDismissed) {
        cue.classList.add("is-dismissed");
        return;
      }
      cue.classList.remove("is-dismissed");
      if (window.innerWidth >= 1100) {
        cue.innerHTML = "<span>Drag to explore, scroll to zoom</span>";
      } else {
        cue.innerHTML = "<span>Pinch or drag to explore</span>";
      }
    }
    function dismissCue() {
      if (cueDismissed) return;
      cueDismissed = true;
      var cue = mapCue();
      if (cue) cue.classList.add("is-dismissed");
    }
    function start() {
      cachedBox = null;
      syncCue();
      frameInitial();
    }
    start();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () {
      cachedBox = null;
      if (!userMoved) frameInitial();
      else paint();
    });
    window.addEventListener("load", function () {
      cachedBox = null;
      if (!userMoved) frameInitial();
      else paint();
    });

    if (!window.PPCMetro) window.PPCMetro = {};
    window.PPCMetro.mapZoom = {
      get: function () {
        var fit = computeFitScale();
        return { scale: scale, tx: tx, ty: ty, fit: fit, min: fit, max: fit * 4 };
      },
      set: function (s, cx, cy) {
        var c = visibleCenter();
        zoomAt(cx != null ? cx : c.x, cy != null ? cy : c.y, s);
      },
      reset: resetView,
      zoomBy: zoomBy,
      frame: frameInitial
    };
  }

  function bootMetro() {
    build();
    wireFullmapZoom();
  }

  window.PPCMetro = { lines: LINES, build: build, placeLabels: placeAllMetroLabels };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootMetro);
  else bootMetro();
})();
