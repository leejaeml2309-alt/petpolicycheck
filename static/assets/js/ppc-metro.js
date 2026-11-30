/*! PetPolicyCheck metro v9 "marshalling yard" (preview 2026-12-01, branch ppc-metro-9-lignes-20261201).
    Two boarding gates on the left (Civil, Military). Civil: 8 themed lines that fan out through
    switches, then run strictly parallel and never cross. Military: 1 imposing line.
    Thin pale dotted links are decoration only (aria-hidden, pointer-events:none, no link).
    Desktop (>=821px): SVG yard drawn 1:1 in CSS px (labels placed by measured width, 0 overlap).
    Mobile (<=820px): no diagram, a vertical list of coloured lines that open on tap.
    Header strip: compact and collapsible on every English page (map/list opens on demand). */
(function () {
  "use strict";
  var LINES = [
    { id: "world", n: "1", name: "USA & world", c: "#d9b765", core: true, st: [
      ["USA", "/countries/usa.html"], ["World map", "/?view=map"], ["Country guides", "/countries/"],
      ["Canada", "/countries/canada.html"], ["Mexico", "/countries/mexico.html"], ["UK", "/countries/uk.html"],
      ["France", "/countries/france.html"], ["Germany", "/countries/germany.html"], ["Italy", "/countries/italy.html"],
      ["Spain", "/countries/spain.html"], ["Japan", "/countries/japan.html"], ["South Korea", "/countries/south-korea.html"],
      ["Australia", "/countries/australia.html"], ["Philippines", "/countries/philippines.html"], ["India", "/countries/india.html"],
      ["Thailand", "/countries/thailand.html"], ["Hawaii", "/hawaii/"] ] },
    { id: "vet", n: "2", name: "Vet & clinics", c: "#a7b1d3", core: true, st: [
      ["Vet hall", "/vet-paperwork/"], ["Vet prep", "/vet-prep/"], ["Vet checklist", "/vet-prep/checklist.html"], ["Vet info", "/vet-info/"],
      ["Titer countdown", "/titer-calculator/"], ["Pet passport", "/passport/"], ["CDC dog import", "/cdc-dog-import-form/"],
      ["Partner vets", "/partner-vets/"], ["US clinics", "/clinics/usa.html"], ["Insurance", "/insurance/pet-insurance-for-travelers.html"] ] },
    { id: "air", n: "3", name: "Airlines", c: "#98c6cc", core: true, st: [
      ["Airline policies", "/airlines/"], ["Compare airlines", "/airlines/compare/"], ["Airports", "/airport/"],
      ["Policy updates", "/updates.html"], ["Flight volunteers", "/flight-volunteer/"] ] },
    { id: "faq", n: "4", name: "Top questions", c: "#dfa572", st: [
      ["How to fly with a pet", "/how-to-fly-with-a-pet/"], ["Board now", "/board-now/"],
      ["Under-seat sizes", "/products/under-seat-carrier-size-by-airline.html"], ["Fit check", "/fit/"],
      ["Snub-nosed breeds", "/airlines/snub-nosed-breeds.html"] ] },
    { id: "guides", n: "5", name: "Guides & routes", c: "#3e8e8a", st: [
      ["Routes", "/routes/"], ["Planning tools", "/planning-tools/"], ["Planner", "/planner/"],
      ["Checklist", "/pet-travel-checklist/"], ["Gear guides", "/products/"], ["Terminal plan", "/terminal/"] ] },
    { id: "ground", n: "6", name: "Rides & stays", c: "#d3a0b1", st: [
      ["Rides & taxis", "/taxi/"], ["Trains", "/countries/usa.html#train"], ["Hotels", "/hotels/"],
      ["Hotel pet rules", "/hotel-pets/"], ["Groomers", "/grooming/"] ] },
    { id: "community", n: "7", name: "Community", c: "#9dc2a0", st: [
      ["Forum", "/forum/"], ["Stories", "/forum/pet-travel-stories/"], ["Field reports", "/field-guides/"], ["News", "/news/"],
      ["Adoptions", "/adoptions/"], ["Why adopt", "/adoptions/why-adopt/"], ["Adoption guide", "/adoptions/guide/"],
      ["US adoption rules", "/adoptions/usa/"] ] },
    { id: "pro", n: "8", name: "Pro & partners", c: "#8b9ce2", st: [
      ["Pet Desk", "/pro/"], ["Plans", "/pro/#plans"], ["Pet Desk Starter", "/pro/desk/"],
      ["Partner contact", "/pro/#contact"], ["Free widgets", "/widgets/"] ] },
    { id: "military", n: "M", name: "Military", c: "#0a2e5c", mil: true, st: [
      ["Military gate", "/military/"], ["PCS moves", "/military-pcs/"], ["Military flights", "/airlines/compare/?military=1"],
      ["Veterans", "/veterans/"], ["Service dogs", "/veterans/#service-dog-support"], ["Service dog or ESA", "/veterans/#sd-vs-esa"],
      ["Handler card", "/veterans/#card"], ["Wall of Heroes", "/veterans/#wall-of-heroes"], ["VA lodging", "/veterans/#snowbirds"],
      ["K9", "/k9/"], ["K9 airline rules", "/k9/#us-airline-rules"], ["K9 crates", "/k9/#large-working-breeds-and-crates"] ] }
  ];
  var SEC = { map: "world", law: "world", vet: "vet", tools: "guides", flight: "air", shop: "guides", hotel: "ground", ground: "ground",
    grooming: "ground", forum: "community", news: "community", adoptions: "community", b2b: "pro", k9: "military", veterans: "military" };

  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function norm(p) { p = (p || "/").replace(/index\.html$/, ""); return p || "/"; }
  function stPath(u) { return norm(u.split("#")[0].split("?")[0]); }

  function locate() {
    var path = norm(location.pathname).replace(/^(\/countries\/[a-z-]+)-map\.html$/, "$1.html"), q = location.search || "", best = null, bestLen = -1; /* a country map belongs to its country station */
    LINES.forEach(function (L, li) {
      L.st.forEach(function (s, si) {
        var u = s[1], sp = stPath(u), hit = false, bonus = 0;
        if (u === "/?view=map") hit = path === "/";
        else if (u.indexOf("?") > -1) { hit = sp === path && q.indexOf(u.split("?")[1].split("#")[0]) > -1; bonus = 2000; }
        else if (sp === path) hit = true;
        else if (sp.slice(-1) === "/" && sp !== "/" && path.indexOf(sp) === 0) hit = true;
        if (u.indexOf("#") > -1) hit = false; /* hash stations never steal the page match */
        var len = hit ? sp.length + (sp === path ? 1000 : 0) + bonus : -1;
        if (len > bestLen) { bestLen = len; best = { li: li, si: si }; }
      });
    });
    if (best) return best;
    var sec = document.documentElement.getAttribute("data-section");
    for (var i = 0; i < LINES.length; i++) if (LINES[i].id === SEC[sec]) return { li: i, si: -1 };
    return { li: 0, si: -1 };
  }

  /* ---------- yard geometry (CSS px, drawn 1:1) ---------- */
  var FS = 11.5, FS_MIL = 12.5, FS_THEME = 10, LH = 1.18, GAP = 6, PAD_R = 14, GATE_W = 96;
  var ctx = null;
  function measure(t, fs, w) {
    if (!ctx) { try { ctx = document.createElement("canvas").getContext("2d"); } catch (e) {} }
    if (!ctx) return t.length * fs * 0.6;
    ctx.font = (w || 700) + " " + fs + "px Inter, system-ui, sans-serif";
    return Math.ceil(ctx.measureText(t).width) + 2;
  }
  function geo(L, compact) {
    if (L.mil) return { hw: 5, r: compact ? 7.5 : 8.5, fs: compact ? 12 : FS_MIL };
    if (L.core) return { hw: 4, r: 6.5, fs: FS };
    return { hw: 2.5, r: 5, fs: FS };
  }
  var BUL_R = 10;
  function layoutYard(width) {
    var civ = LINES.filter(function (L) { return !L.mil; }), mil = LINES.filter(function (L) { return L.mil; });
    var rows = [], y = 0, i;
    civ.concat(mil).forEach(function (L, k) {
      var g = geo(L, width < 1000), h = g.fs * LH, ht = FS_THEME * LH;
      var above = Math.max(g.r + 5 + h, BUL_R + 3 + ht), below = g.r + 5 + h;
      if (k === 0) y = 6 + above;
      else {
        var prev = rows[k - 1];
        y = prev.y + prev.below + GAP + above + (L.mil ? 26 : 0);
      }
      rows.push({ L: L, li: LINES.indexOf(L), y: y, g: g, h: h, ht: ht, above: above, below: below });
    });
    var H = Math.ceil(rows[rows.length - 1].y + rows[rows.length - 1].below + 8);
    var civRows = rows.filter(function (r) { return !r.L.mil; }), milRow = rows[rows.length - 1];
    var cy = (civRows[0].y + civRows[civRows.length - 1].y) / 2, PS = 17;
    var compact = width < 1000, GW = compact ? 74 : GATE_W, PR = compact ? 8 : PAD_R;
    var S = GW + 10, D = compact ? 70 : 116, XL = S + D; /* fan: ports at x=S, every line level by XL */
    civRows.forEach(function (r, k) { r.port = cy + (k - (civRows.length - 1) / 2) * PS; });
    milRow.port = milRow.y;
    var x0 = XL + (compact ? 20 : 26); /* line bullet */
    var need = 0;
    rows.forEach(function (r) {
      var L = r.L, n = L.st.length, xs = [x0], box = [], ws = [];
      var wt = measure(L.name.toUpperCase(), FS_THEME, 800);
      box[0] = [x0 - BUL_R, x0 - BUL_R + wt];
      for (i = 0; i < n; i++) ws[i] = measure(L.st[i][0], r.g.fs, 700);
      /* index j = i+1 (0 is the bullet / theme label, above). Even j above, odd j below. */
      var X = [x0];
      for (var j = 1; j <= n; j++) {
        var w = ws[j - 1], lo = X[j - 1] + 2 * r.g.r + 12;
        if (j === 1) lo = Math.max(lo, x0 + BUL_R + 4 + w / 2);
        if (j >= 2) lo = Math.max(lo, box[j - 2][1] + GAP + 4 + w / 2);
        X[j] = lo; box[j] = [lo - w / 2, lo + w / 2];
      }
      r.minX = X; r.ws = ws; r.wt = wt;
      need = Math.max(need, box[n][1] + PR);
    });
    var W = Math.max(Math.round(width), Math.ceil(need));
    var xEnd = W - 6;
    rows.forEach(function (r) {
      var n = r.L.st.length, X = r.minX, last = X[n], span = last - x0;
      var room = (xEnd - 8 - r.ws[n - 1] / 2) - x0;
      var f = span > 0 ? Math.max(1, Math.min(room / span, 170 * n / span)) : 1;
      r.x = X.map(function (v, j) { return j === 0 ? v : x0 + (v - x0) * f; });
      /* prefer an even rhythm: evenly spaced targets, pushed right only where a label needs room */
      if (f > 1 && n > 1) {
        var endX = x0 + span * f, step = (endX - X[1]) / (n - 1), E = [x0], ok = true, bx = [[x0 - BUL_R, x0 - BUL_R + r.wt]];
        for (var j2 = 1; j2 <= n; j2++) {
          var w2 = r.ws[j2 - 1], t = X[1] + (j2 - 1) * step, lo2 = E[j2 - 1] + 2 * r.g.r + 12;
          if (j2 === 1) lo2 = Math.max(lo2, x0 + BUL_R + 4 + w2 / 2);
          if (j2 >= 2) lo2 = Math.max(lo2, bx[j2 - 2][1] + GAP + 4 + w2 / 2);
          E[j2] = Math.max(t, lo2); bx[j2] = [E[j2] - w2 / 2, E[j2] + w2 / 2];
        }
        if (E[n] + r.ws[n - 1] / 2 <= xEnd - 8) r.x = E;
      }
      r.boxes = r.x.map(function (v, j) {
        var g = r.g, up = j % 2 === 0, w = j === 0 ? r.wt : r.ws[j - 1], hh = j === 0 ? r.ht : r.h;
        var L0 = j === 0 ? v - BUL_R : v - w / 2;
        var off = j === 0 ? BUL_R + 3 : g.r + 5;
        var top = up ? r.y - off - hh : r.y + off;
        return { l: L0, r: L0 + w, t: top, b: top + hh, up: up };
      });
    });
    return { W: W, H: H, GW: GW, rows: rows, S: S, XL: XL, x0: x0, xEnd: xEnd, cy: cy, civRows: civRows, milRow: milRow };
  }
  function decoLinks(Y) {
    /* pale dotted ties between neighbouring tracks, placed only in label-free, station-free gaps */
    var out = [], rows = Y.civRows, k, pick = [[0.3, 0.72], [0.5, 0.86], [0.2, 0.62], [0.42, 0.8]];
    for (k = 0; k + 1 < rows.length; k++) {
      var a = rows[k], b = rows[k + 1], busy = [];
      a.boxes.forEach(function (q) { if (!q.up) busy.push([q.l - 8, q.r + 8]); });
      b.boxes.forEach(function (q) { if (q.up) busy.push([q.l - 8, q.r + 8]); });
      a.x.forEach(function (x, j) { busy.push([x - (j === 0 ? BUL_R : a.g.r) - 8, x + (j === 0 ? BUL_R : a.g.r) + 8]); });
      b.x.forEach(function (x, j) { busy.push([x - (j === 0 ? BUL_R : b.g.r) - 8, x + (j === 0 ? BUL_R : b.g.r) + 8]); });
      var lo = Y.x0 + 40, hi = Y.xEnd - 30, free = [], x = lo, s = null;
      for (; x <= hi; x += 2) {
        var hit = busy.some(function (q) { return x >= q[0] && x <= q[1]; });
        if (!hit && s === null) s = x;
        if ((hit || x + 2 > hi) && s !== null) { if (x - s >= 10) free.push([s, x - 2]); s = null; }
      }
      pick[k % pick.length].forEach(function (p) {
        var target = lo + (hi - lo) * p, bestI = -1, bestD = 1e9;
        free.forEach(function (f, fi) { var c = (f[0] + f[1]) / 2, d = Math.abs(c - target); if (d < bestD) { bestD = d; bestI = fi; } });
        if (bestI < 0) return;
        var f = free.splice(bestI, 1)[0], cx = Math.round((f[0] + f[1]) / 2);
        out.push([cx, a.y + a.g.hw + 2, cx, b.y - b.g.hw - 2]);
      });
    }
    return out;
  }
  function yardSvg(opts) {
    opts = opts || {};
    var Y = layoutYard(opts.width || 1160), sel = opts.sel, here = opts.here || "", h = "";
    h += '<svg class="ppc-yard__svg" width="' + Y.W + '" height="' + Y.H + '" viewBox="0 0 ' + Y.W + " " + Y.H + '" role="group" aria-label="Metro map, marshalling yard: Civil gate with 8 lines, Military gate with 1 line">';
    /* gates */
    var c0 = Y.civRows[0].y - 26, c1 = Y.civRows[Y.civRows.length - 1].y + 26, m = Y.milRow;
    h += '<g class="ppc-yard__gates" aria-hidden="true">' +
      '<rect class="ppc-yard__gate" x="4" y="' + (Y.cy - 64) + '" width="' + (Y.GW - 8) + '" height="128" rx="12"/>' +
      '<text class="ppc-yard__gtxt" x="' + (Y.GW / 2) + '" y="' + (Y.cy - 30) + '">CIVIL</text>' +
      '<text class="ppc-yard__gtxt" x="' + (Y.GW / 2) + '" y="' + (Y.cy - 14) + '">GATE</text>' +
      '<text class="ppc-yard__gsub" x="' + (Y.GW / 2) + '" y="' + (Y.cy + 10) + '">8 lines</text>' +
      '<path class="ppc-yard__gicon" d="M' + (Y.GW / 2 - 9) + " " + (Y.cy + 34) + "h18M" + (Y.GW / 2) + " " + (Y.cy + 22) + "v18m-6-12 6-6 6 6\"/>" +
      '<rect class="ppc-yard__gate is-mil" x="4" y="' + (m.y - 30) + '" width="' + (Y.GW - 8) + '" height="60" rx="12"/>' +
      '<text class="ppc-yard__gtxt is-mil" x="' + (Y.GW / 2) + '" y="' + (m.y - 6) + '">MILITARY</text>' +
      '<text class="ppc-yard__gtxt is-mil" x="' + (Y.GW / 2) + '" y="' + (m.y + 10) + '">GATE</text>' +
      "</g>";
    /* decorative dotted ties (no link, no hover, not read) */
    h += '<g class="ppc-yard__deco" aria-hidden="true" pointer-events="none">';
    decoLinks(Y).forEach(function (d) {
      h += '<path d="M' + d[0] + " " + d[1] + "L" + d[2] + " " + d[3] + '"/><circle cx="' + d[0] + '" cy="' + d[1] + '" r="1.8"/><circle cx="' + d[2] + '" cy="' + d[3] + '" r="1.8"/>';
    });
    /* throat ties: a pale dotted rung across the fan, like yard switches */
    h += '<path d="M' + (Y.S + 18) + " " + (Y.civRows[0].port - 2) + "L" + (Y.S + 18) + " " + (Y.civRows[Y.civRows.length - 1].port + 2) + '"/>';
    h += "</g>";
    /* tracks */
    Y.rows.forEach(function (r) {
      var L = r.L, on = sel === r.li, d;
      if (L.mil) d = "M" + (Y.GW - 4) + " " + r.y + "L" + Y.xEnd + " " + r.y;
      else d = "M" + (Y.GW - 4) + " " + r.port + "L" + Y.S + " " + r.port + "L" + Y.XL + " " + r.y + "L" + Y.xEnd + " " + r.y;
      h += '<g class="ppc-yard__line' + (L.core ? " is-core" : "") + (L.mil ? " is-mil" : "") + (on ? " is-sel" : "") + '" data-line="' + r.li + '" style="--c:' + L.c + '">';
      if (L.mil) h += '<path class="ppc-yard__case" d="' + d + '"/>';
      h += '<path class="ppc-yard__trk" d="' + d + '" style="stroke:' + L.c + ";stroke-width:" + (2 * r.g.hw) + '"/>';
      /* buffer stop */
      h += '<path class="ppc-yard__buf" d="M' + Y.xEnd + " " + (r.y - r.g.hw - 4) + "L" + Y.xEnd + " " + (r.y + r.g.hw + 4) + '"/>';
      /* line bullet + theme name */
      var b0 = r.boxes[0];
      h += '<circle class="ppc-yard__bul" cx="' + r.x[0] + '" cy="' + r.y + '" r="' + BUL_R + '" style="fill:' + (L.mil ? "#0a2e5c" : L.c) + '"/>' +
        '<text class="ppc-yard__bn' + (L.mil ? " is-mil" : "") + '" x="' + r.x[0] + '" y="' + (r.y + 3.6) + '" aria-hidden="true">' + L.n + "</text>" +
        '<text class="ppc-yard__theme" x="' + b0.l + '" y="' + (b0.b - r.ht * 0.24).toFixed(1) + '" style="fill:' + (L.mil ? "#e2c275" : L.c) + '">' + esc(L.name.toUpperCase()) + "</text>";
      L.st.forEach(function (s, i) {
        var j = i + 1, x = Math.round(r.x[j] * 10) / 10, q = r.boxes[j], isHere = here && s[1] === here;
        var base = (q.b - r.h * 0.24).toFixed(1);
        h += '<a class="ppc-yard__st' + (isHere ? " is-here" : "") + '" href="' + s[1] + '"' + (isHere ? ' aria-current="page"' : "") + ">" +
          '<circle class="ppc-yard__dot" cx="' + x + '" cy="' + r.y + '" r="' + r.g.r + '" style="stroke:' + (L.mil ? "#e2c275" : L.c) + '"/>' +
          (isHere ? '<circle class="ppc-yard__here" cx="' + x + '" cy="' + r.y + '" r="' + (r.g.r + 3.5) + '"/>' : "") +
          '<text class="ppc-yard__lbl' + (L.mil ? " is-mil" : "") + '" x="' + x + '" y="' + base + '" text-anchor="middle" style="font-size:' + r.g.fs + 'px">' + esc(s[0]) + "</text></a>";
      });
      h += "</g>";
    });
    return h + "</svg>";
  }
  function yardList(opts) {
    opts = opts || {};
    var here = opts.here || "", h = '<div class="ppc-yl">';
    LINES.forEach(function (L, li) {
      if (li === 0) h += '<p class="ppc-yl__gate">Civil gate <span>8 lines</span></p>';
      if (L.mil) h += '<p class="ppc-yl__gate is-mil">Military gate <span>1 line</span></p>';
      var open = opts.open === li;
      h += '<details class="ppc-yl__line' + (L.core ? " is-core" : "") + (L.mil ? " is-mil" : "") + '" data-line="' + li + '" style="--c:' + L.c + '"' + (open ? " open" : "") + ">" +
        '<summary><span class="ppc-metro__bul' + (L.mil ? " is-mil" : "") + '" style="--c:' + L.c + '" aria-hidden="true">' + L.n + "</span>" +
        '<span class="ppc-yl__name">Line ' + L.n + " · " + esc(L.name) + "</span>" +
        '<span class="ppc-yl__count">' + L.st.length + " stops</span>" +
        '<span class="ppc-yl__bar" aria-hidden="true"></span></summary><ol class="ppc-yl__st">';
      L.st.forEach(function (s) {
        var isHere = here && s[1] === here;
        h += '<li' + (isHere ? ' class="is-here"' : "") + '><a href="' + s[1] + '"' + (isHere ? ' aria-current="page"' : "") + ">" + esc(s[0]) + "</a></li>";
      });
      h += "</ol></details>";
    });
    return h + "</div>";
  }
  function bullet(L, tag, extra) {
    return "<" + tag + ' class="ppc-metro__bul' + (L.mil ? " is-mil" : "") + '" style="--c:' + L.c + '"' + (extra || "") + ">" + L.n + "</" + tag + ">";
  }
  function stationKeys() {
    var k = {};
    LINES.forEach(function (L) { L.st.forEach(function (s) { var u = s[1].split("?"); k[norm(u[0].split("#")[0]) + (s[1].indexOf("#") > -1 ? "#" + s[1].split("#")[1] : "") + (u[1] ? "?" + u[1].split("#")[0] : "")] = 1; }); });
    return k;
  }
  /* one map, one set of links: footer columns that only repeat metro stations are folded away */
  function dedupeFooter() {
    var keys = stationKeys();
    document.querySelectorAll("footer .cols > div:not(.fbrand)").forEach(function (col) {
      var links = col.querySelectorAll("a[href]"), left = 0;
      links.forEach(function (a) {
        var u; try { u = new URL(a.getAttribute("href"), location.href); } catch (e) { left++; return; }
        if (u.origin !== location.origin) { left++; return; }
        var key = norm(u.pathname) + (u.hash || "") + (u.search || "");
        if (keys[key] && a.parentNode && /^H[1-6]$/.test(a.parentNode.tagName)) { var sp = document.createElement("span"); sp.textContent = a.textContent; sp.setAttribute("data-ppc-dup", "1"); a.parentNode.replaceChild(sp, a); return; }
        if (keys[key]) { var li = a.closest("li") || a; li.setAttribute("data-ppc-dup", "1"); li.hidden = true; li.style.display = "none"; }
        else left++;
      });
      if (!left) { col.hidden = true; col.style.display = "none"; col.setAttribute("data-ppc-dup", "1"); }
    });
  }

  /* v9c (Marc 01/12): zoomable / pannable yard viewer — fit-to-frame + centred on load,
     wheel zoom around the cursor, click-drag pan, two-finger pinch + one-finger pan on touch,
     taps on stations still work when the finger did not move. Pure CSS transform: the layout
     (labels, rows) is computed once, so zooming can never create overlaps. */
  var VIEWERS = [];
  function frameHtml() {
    return '<div class="ppc-yard__frame"><div class="ppc-yard__tools"><p class="ppc-yard__hint">' +
      '<span class="ppc-yard__hd">Scroll to zoom &middot; drag to move</span><span class="ppc-yard__hm">Pinch to zoom &middot; drag to move</span></p>' +
      '<div class="ppc-yard__zoom" role="group" aria-label="Map zoom">' +
      '<button type="button" class="ppc-yard__zb" data-z="out" aria-label="Zoom out">\u2212</button>' +
      '<button type="button" class="ppc-yard__zb" data-z="reset" aria-label="Fit the whole map">1:1</button>' +
      '<button type="button" class="ppc-yard__zb" data-z="in" aria-label="Zoom in">+</button></div></div>' +
      '<div class="ppc-yard__vp"><div class="ppc-yard__stage"></div></div></div>';
  }
  function listHtml(here, open) {
    return '<details class="ppc-yard__lw"><summary>All lines as a list</summary>' + yardList({ here: here, open: open }) + "</details>";
  }
  function mountViewer(frame, opts) {
    var vp = frame.querySelector(".ppc-yard__vp"), stage = frame.querySelector(".ppc-yard__stage");
    var st = { s: 1, tx: 0, ty: 0, fit: 1, W: 0, H: 0, vw: 0, vh: 0, max: 3 };
    var bOut = frame.querySelector('[data-z="out"]'), bIn = frame.querySelector('[data-z="in"]'), bFit = frame.querySelector('[data-z="reset"]');
    function clamp() {
      st.s = Math.max(st.fit, Math.min(st.max, st.s));
      var cw = st.W * st.s, ch = st.H * st.s;
      st.tx = cw <= st.vw ? (st.vw - cw) / 2 : Math.min(0, Math.max(st.vw - cw, st.tx));
      st.ty = ch <= st.vh ? (st.vh - ch) / 2 : Math.min(0, Math.max(st.vh - ch, st.ty));
    }
    function apply() {
      clamp();
      stage.style.transform = "translate(" + st.tx.toFixed(2) + "px," + st.ty.toFixed(2) + "px) scale(" + st.s.toFixed(4) + ")";
      var zoomed = st.s > st.fit * 1.001;
      vp.classList.toggle("is-zoomed", zoomed);
      frame.setAttribute("data-zoom", (st.s / st.fit).toFixed(2));
      if (bOut) bOut.disabled = !zoomed;
      if (bFit) bFit.disabled = !zoomed;
      if (bIn) bIn.disabled = st.s >= st.max - 1e-3;
    }
    function zoomAt(f, cx, cy) {
      var ns = Math.max(st.fit, Math.min(st.max, st.s * f)), k = ns / st.s;
      st.tx = cx - (cx - st.tx) * k; st.ty = cy - (cy - st.ty) * k; st.s = ns; apply();
    }
    function draw() {
      var vw = vp.clientWidth || 1160, mob = window.innerWidth <= 820;
      stage.innerHTML = yardSvg({ width: mob ? Math.max(vw, 790) : vw, sel: opts.sel ? opts.sel() : -1, here: opts.here });
      var svg = stage.querySelector("svg");
      st.W = +svg.getAttribute("width"); st.H = +svg.getAttribute("height");
      st.vw = vw; st.fit = Math.min(1, vw / st.W);
      st.vh = Math.ceil(st.H * st.fit);
      vp.style.height = st.vh + "px";
      stage.style.width = st.W + "px"; stage.style.height = st.H + "px";
      st.max = Math.max(3, st.fit * 2); st.s = st.fit; st.tx = 0; st.ty = 0; apply();
    }
    frame.querySelectorAll(".ppc-yard__zb").forEach(function (b) {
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
    /* pointers: 1 = pan, 2 = pinch (+ pan of the midpoint) */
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
    /* a drag or a pinch is never a tap on a station */
    vp.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    vp.addEventListener("dragstart", function (e) { e.preventDefault(); });
    var api = { frame: frame, draw: draw, zoomAt: zoomAt, get: function () { return { s: st.s, fit: st.fit, tx: st.tx, ty: st.ty, W: st.W, H: st.H, vw: st.vw, vh: st.vh, max: st.max }; },
      set: function (s, tx, ty) { st.s = s; if (tx != null) st.tx = tx; if (ty != null) st.ty = ty; apply(); } };
    VIEWERS.push(api);
    return api;
  }
  function renderYard(box, sel, here) {
    if (!box._viewer) box._viewer = mountViewer(box.querySelector(".ppc-yard__frame"), { here: here, sel: function () { return box._sel; } });
    box._sel = sel;
    box._viewer.draw();
  }
  var fontsReady = false;
  function build() {
    if (document.getElementById("ppc-metro")) return;
    var path = location.pathname;
    if (/^\/(de|es|fr|it|ja|ko)\//.test(path) || /print\.html$/.test(path) || window.top !== window.self) return;
    var hdr = document.querySelector("header.top");
    if (!hdr || hdr.closest(".intro")) return;
    var cur = locate(), L = LINES[cur.li], hereUrl = cur.si > -1 ? L.st[cur.si][1] : "";
    var nav = document.createElement("nav");
    nav.id = "ppc-metro"; nav.className = "ppc-metro ppc-metro--v9"; nav.setAttribute("aria-label", "Metro map of the site");
    /* v9b (Marc 01/12): one continuous metro line in the header, one station per main section (head station of each line) */
    var SHORT = ["USA & world", "Vet & clinics", "Airlines", "Questions", "Guides", "Rides & stays", "Community", "Pro", "Military"];
    var bul = '<ol class="ppc-hl">' + LINES.map(function (x, i) {
      var head = x.st[0], on = i === cur.li, isHere = hereUrl === head[1];
      return '<li class="ppc-hl__st' + (on ? " is-on" : "") + (x.mil ? " is-mil" : "") + '" style="--c:' + x.c + '"><a href="' + head[1] + '"' + (isHere ? ' aria-current="page"' : "") +
        ' title="Line ' + x.n + " · " + esc(x.name) + '"><span class="ppc-hl__dot" aria-hidden="true">' + x.n + '</span><span class="ppc-hl__lbl">' + esc(SHORT[i] || x.name) + "</span></a></li>";
    }).join("") + "</ol>";
    nav.innerHTML =
      '<div class="ppc-metro__bar">' +
        '<p class="ppc-metro__where"><span class="ppc-metro__line">Line ' + L.n + " &middot; " + esc(L.name) + "</span>" +
          (cur.si > -1 ? '<span class="ppc-metro__you">You are at <b>' + esc(L.st[cur.si][0]) + "</b></span>" : "") + "</p>" +
        '<div class="ppc-hl__wrap" role="group" aria-label="Main sections">' + bul + "</div>" +
        '<button class="ppc-yard__toggle" type="button" aria-expanded="false" aria-controls="ppc-yard-panel"><span class="ppc-yard__tl">Open the metro map</span><span class="ppc-yard__tm">Lines</span></button>' +
      "</div>" +
      '<div class="ppc-yard ppc-yard--strip" id="ppc-yard-panel" hidden>' + frameHtml() + listHtml(hereUrl, cur.li) + "</div>";
    hdr.parentNode.insertBefore(nav, hdr.nextSibling);
    if (norm(path) !== "/") {
      hdr.setAttribute("data-no-menu", "1");
      var oldMenu = document.getElementById("site-menu"); if (oldMenu) oldMenu.remove();
      hdr.querySelectorAll(".menu-btn").forEach(function (b) { b.remove(); });
    }
    document.documentElement.classList.add("ppc-v2");
    var panel = nav.querySelector(".ppc-yard"), tog = nav.querySelector(".ppc-yard__toggle"), sel = cur.li;
    function setOpen(open) {
      panel.hidden = !open; tog.setAttribute("aria-expanded", String(open));
      tog.querySelector(".ppc-yard__tl").textContent = open ? "Close the metro map" : "Open the metro map";
      if (open) renderYard(panel, sel, hereUrl);
    }
    tog.addEventListener("click", function () { setOpen(panel.hidden); });
    dedupeFooter();
    setStickyTop();
    wireHomeMenu();
    var rz, lw = window.innerWidth; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { setStickyTop(); if (window.innerWidth !== lw) { lw = window.innerWidth; if (!panel.hidden) renderYard(panel, sel, hereUrl); } }, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fontsReady = true; ctx = null; if (!panel.hidden) renderYard(panel, sel, hereUrl); });
    window.addEventListener("load", setStickyTop);
  }

  /* terminal page: the full yard, always shown (desktop map / mobile list), with zoom */
  function buildTerminalYard() {
    var root = document.querySelector("[data-ppc-yard-full]");
    if (!root || root.getAttribute("data-built") === "1") return;
    root.setAttribute("data-built", "1");
    var cur = locate(), hereUrl = cur.si > -1 ? LINES[cur.li].st[cur.si][1] : "";
    root.innerHTML =
      '<ul class="ppc-yard__legend">' + LINES.map(function (L) {
        return '<li class="' + (L.core ? "is-core" : "") + '"><span class="ppc-metro__bul' + (L.mil ? " is-mil" : "") + '" style="--c:' + L.c + '" aria-hidden="true">' + L.n + "</span><span>Line " + L.n + " · " + esc(L.name) + "</span></li>";
      }).join("") + "</ul>" + frameHtml() + listHtml(hereUrl, -1);
    var v = mountViewer(root.querySelector(".ppc-yard__frame"), { here: hereUrl });
    v.draw();
    var rz, lw = window.innerWidth; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { if (window.innerWidth !== lw) { lw = window.innerWidth; v.draw(); } }, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ctx = null; v.draw(); });
    window.PPCMetro.terminalZoom = v;
  }


  function setStickyTop() {
    var h = document.querySelector("header.top");
    var hh = (h && h.getBoundingClientRect().height) ? Math.round(h.getBoundingClientRect().height) : 62;
    document.documentElement.style.setProperty("--ppc-sticky-top", hh + "px");
  }

  /* v4f: homepage menu — group by metro line, scroll the panel (not the page), lock body scroll on iOS. */

  /* v9 homepage menu groups follow the new lines */
  var MENU_GROUPS = [
    { n: "1", name: "USA & world", c: "#d9b765", keys: ["World map", "Laws"] },
    { n: "2", name: "Vet & clinics", c: "#a7b1d3", keys: ["Vet"] },
    { n: "3", name: "Airlines", c: "#98c6cc", keys: ["Plane", "Compare"] },
    { n: "5", name: "Guides & routes", c: "#3e8e8a", keys: ["Products", "Guides"] },
    { n: "6", name: "Rides & stays", c: "#d3a0b1", keys: ["Hotel", "Rides", "Grooming"] },
    { n: "7", name: "Community", c: "#9dc2a0", keys: ["Forum", "Adoptions", "News"] },
    { n: "8", name: "Pro & partners", c: "#8b9ce2", keys: ["For Business"] },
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

  function bootMetro() {
    build();
    buildTerminalYard();
    if (document.fonts && document.fonts.load) {
      document.fonts.load("700 11.5px Inter").then(function () {
        ctx = null;
        var p = document.getElementById("ppc-yard-panel");
        if (p && !p.hidden) { var ev = document.createEvent("Event"); ev.initEvent("resize", true, true); window.dispatchEvent(ev); }
      }).catch(function () {});
    }
  }

  window.PPCMetro = { lines: LINES, build: build, placeLabels: function () {}, yardSvg: yardSvg, yardList: yardList, layoutYard: layoutYard, locate: locate, viewers: VIEWERS };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootMetro);
  else bootMetro();
})();
