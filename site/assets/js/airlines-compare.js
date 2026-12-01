/* PetPolicyCheck — aerospace blueprint diagrams for the airline comparator.
   Dual technical views at a shared true-to-scale, using Grok-Imagine plates
   with vector carrier / IATA-crate overlays. 2026-12-01 (cmp6).
   Visual geometry only; no airline figures are invented. */
(function (win) {
  "use strict";

  var VB_W = 440, VB_H = 248;
  var TOP = 8, FLOOR = 218, DIM_Y = 230;
  var LEFT_X = 6, LEFT_W = 268, RIGHT_X = 278, RIGHT_W = 156;

  var PAPER = "#032659";
  var INK = "#e8f4ff", INK2 = "#9ec8f0", INK3 = "#7fb8ec";
  var SEC = "#8ec0ee", FILL = "rgba(142, 192, 238, 0.08)";
  var GOLD = "#f4c553", DIMC = "#d8ecff";
  var FIT_F = "rgba(52, 211, 153, 0.18)", FIT_S = "#34d399";
  var BAD_F = "rgba(244, 63, 94, 0.18)", BAD_S = "#fb7185", BAD_S2 = "#f43f5e";

  /* Illustrative IATA-medium kennel proportions for the cargo drawing.
     Never labeled as an airline limit. */
  var CRATE = { l: 68, w: 51, h: 58 };

  /* Plate intrinsic space is the original 1152×864 artwork (webp may be smaller). */
  var IMG_W = 1152, IMG_H = 864;
  var IMG_V = "20261201cmp7";
  /* Physical under-seat bay height on the SIDE plate, used to derive px/cm. */
  var BAY_H_CM = 32;
  /* PIL-measured geometry, original image pixels. */
  var SS = { /* seat side */
    src: "/assets/img/compare/bp-seat-side.webp?v=" + IMG_V,
    floorY: 756, panY: 555, headY: 53,
    legLO: 384, legLI: 495, legRI: 702, legRO: 778
  };
  var SF = { /* seat front */
    src: "/assets/img/compare/bp-seat-front.webp?v=" + IMG_V,
    floorY: 772, panY: 535, headY: 33,
    legLI: 454, legRI: 696
  };
  var HS = { /* hold side */
    src: "/assets/img/compare/bp-hold-side.webp?v=" + IMG_V,
    floorY: 456, trussY: 252, bayX0: 428, bayX1: 724
  };
  var HF = { /* hold front */
    src: "/assets/img/compare/bp-hold-front.webp?v=" + IMG_V,
    floorY: 513, trussY: 218, wallX0: 270, wallX1: 869
  };
  var SEAT_H_CM = (SS.floorY - SS.headY) / (SS.floorY - SS.panY) * BAY_H_CM;

  var _n = 0;
  function uid(p) { return (p || "bp") + (++_n); }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function tw(s, fs) { return String(s || "").length * fs * 0.62; }

  var LABELS = {
    "compare.ui.diagram": "under-seat scale diagram"
  };
  function tr(tfn, k) {
    var v = tfn && tfn(k);
    if (!v || v === k) v = LABELS[k] || k;
    return v;
  }

  function computeScale(fits) {
    var maxL = 46, maxW = 32, maxH = 28, cargo = false;
    (fits || []).forEach(function (f) {
      if (f && f.status === "nocabin") cargo = true;
      if (f && f.box) {
        if (f.box.l) maxL = Math.max(maxL, f.box.l);
        if (f.box.w) maxW = Math.max(maxW, f.box.w);
        if (f.box.h) maxH = Math.max(maxH, f.box.h);
      }
      if (f && f.Lcm) maxL = Math.max(maxL, f.Lcm);
      if (f && f.Wcm) maxW = Math.max(maxW, f.Wcm);
      if (f && f.Hcm) maxH = Math.max(maxH, f.Hcm);
    });
    var px = (FLOOR - TOP) / SEAT_H_CM;
    px = Math.max(0.9, Math.min(px, 2.4));
    return { px: px, maxL: maxL, maxW: maxW, maxH: maxH, hasCargo: cargo, needH: SEAT_H_CM, needL: maxL };
  }

  /* ---------- primitives ---------- */
  function slash(x, y, r, ink) {
    r = r || 3.2;
    return '<line x1="' + (x - r) + '" y1="' + (y + r) + '" x2="' + (x + r) + '" y2="' + (y - r) +
      '" stroke="' + (ink || DIMC) + '" stroke-width="0.85" stroke-linecap="square"/>';
  }

  function dimLine(x1, y1, x2, y2, label, boxes, opt) {
    opt = opt || {};
    var ink = opt.ink || DIMC;
    var fs = opt.fs || 8.6;
    var out = [];
    var horiz = Math.abs(y2 - y1) < 0.6;
    out.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
      '" stroke="' + ink + '" stroke-width="0.85"/>');
    out.push(slash(x1, y1, 3.1, ink));
    out.push(slash(x2, y2, 3.1, ink));
    if (!label) return out.join("");
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    var ax = "middle", bx = mx, by = my;
    if (horiz) {
      by = (opt.below ? y1 + 9.5 : y1 - 3.4);
    } else if (opt.align === "right") {
      ax = "start";
      bx = x1 + 4.4;
      by = my + 2.4;
    } else {
      ax = "end";
      bx = x1 - 3.8;
      by = my + 2.4;
    }
    var placed = placeText(boxes, bx, by, label, fs, ax, "alphabetic", opt.pad || 1);
    out.push(textEl(placed, label, fs, ink, opt.weight || 600));
    return out.join("");
  }

  function ext(x1, y1, x2, y2, ink) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
      '" stroke="' + (ink || INK3) + '" stroke-width="0.6"/>';
  }

  function placeText(boxes, x, y, s, fs, anchor, baseline, pad) {
    pad = pad == null ? 1.2 : pad;
    var w = tw(s, fs), h = fs * 1.2;
    var left = anchor === "end" ? x - w : anchor === "middle" ? x - w / 2 : x;
    var top = (baseline === "middle" || baseline === "central") ? y - h / 2
      : baseline === "hanging" ? y : y - fs * 0.85;
    var box = { l: left - pad, t: top - pad, r: left + w + pad, b: top + h + pad };
    var i, j, hit, dy;
    for (i = 0; i < 10; i++) {
      hit = null;
      for (j = 0; j < boxes.length; j++) {
        var o = boxes[j];
        if (box.l < o.r && box.r > o.l && box.t < o.b && box.b > o.t) { hit = o; break; }
      }
      if (!hit) break;
      dy = (box.b > hit.b - 2) ? (hit.b - box.t + 1.2) : -(box.b - hit.t + 1.2);
      if (Math.abs(dy) > 16) dy = dy > 0 ? 8 : -8;
      box.t += dy; box.b += dy; y += dy;
      if (box.t < 2) { var d2 = 2 - box.t; box.t += d2; box.b += d2; y += d2; }
      if (box.b > VB_H - 2) { var d3 = box.b - (VB_H - 2); box.t -= d3; box.b -= d3; y -= d3; }
    }
    boxes.push(box);
    return { x: x, y: y, anchor: anchor, baseline: baseline || "alphabetic", box: box };
  }

  function textEl(p, s, fs, fill, weight) {
    return '<text x="' + p.x.toFixed(2) + '" y="' + p.y.toFixed(2) +
      '" text-anchor="' + p.anchor + '" dominant-baseline="' + (p.baseline || "alphabetic") +
      '" fill="' + (fill || INK) + '" font-size="' + fs +
      '" font-weight="' + (weight || 500) +
      '" font-family="Inter,system-ui,sans-serif">' + esc(s) + "</text>";
  }

  /* Equal half-panes used only by the cargo drawing (cabin keeps LEFT_W / RIGHT_W). */
  function cargoPanes() {
    var margin = 6, gutter = 10;
    var pw = (VB_W - margin * 2 - gutter) / 2;
    return { lx: margin, lw: pw, rx: margin + pw + gutter, rw: pw };
  }

  function paper(id, panes) {
    panes = panes || { lx: LEFT_X, lw: LEFT_W, rx: RIGHT_X, rw: RIGHT_W };
    var g5 = id + "-g5", g25 = id + "-g25";
    var divX = panes.lx + panes.lw + (panes.rx - (panes.lx + panes.lw)) / 2;
    return (
      "<defs>" +
        '<pattern id="' + g5 + '" width="5" height="5" patternUnits="userSpaceOnUse">' +
          '<path d="M5 0 H0 V5" fill="none" stroke="rgba(120,185,255,0.075)" stroke-width="0.35"/>' +
        "</pattern>" +
        '<pattern id="' + g25 + '" width="25" height="25" patternUnits="userSpaceOnUse">' +
          '<path d="M25 0 H0 V25" fill="none" stroke="rgba(120,185,255,0.15)" stroke-width="0.55"/>' +
        "</pattern>" +
        '<pattern id="' + id + '-mesh" width="3.2" height="3.2" patternUnits="userSpaceOnUse">' +
          '<path d="M0 3.2 L3.2 0 M-0.6 0.6 L0.6 -0.6 M2.6 3.8 L3.8 2.6" fill="none" stroke="' + SEC + '" stroke-width="0.4" opacity="0.85"/>' +
        "</pattern>" +
        '<pattern id="' + id + '-hatch" width="5.5" height="5.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
          '<line x1="0" y1="0" x2="0" y2="5.5" stroke="#fb7185" stroke-width="1.15"/>' +
        "</pattern>" +
        '<clipPath id="' + id + '-clipL"><rect x="' + panes.lx + '" y="0" width="' + panes.lw + '" height="' + VB_H + '"/></clipPath>' +
        '<clipPath id="' + id + '-clipR"><rect x="' + panes.rx + '" y="0" width="' + panes.rw + '" height="' + VB_H + '"/></clipPath>' +
      "</defs>" +
      '<rect width="' + VB_W + '" height="' + VB_H + '" fill="' + PAPER + '"/>' +
      '<rect width="' + VB_W + '" height="' + VB_H + '" fill="url(#' + g5 + ')"/>' +
      '<rect width="' + VB_W + '" height="' + VB_H + '" fill="url(#' + g25 + ')"/>' +
      '<rect x="0.8" y="0.8" width="' + (VB_W - 1.6) + '" height="' + (VB_H - 1.6) +
        '" fill="none" stroke="' + INK3 + '" stroke-width="1.05"/>' +
      '<rect x="3.2" y="3.2" width="' + (VB_W - 6.4) + '" height="' + (VB_H - 6.4) +
        '" fill="none" stroke="' + INK3 + '" stroke-width="0.45"/>' +
      '<line x1="' + divX + '" y1="8" x2="' + divX + '" y2="' + (VB_H - 8) +
        '" stroke="' + INK3 + '" stroke-width="0.7" stroke-dasharray="2 2.2"/>'
    );
  }

  function plateImage(href, x, y, w, h) {
    return '<image href="' + href + '" x="' + x.toFixed(2) + '" y="' + y.toFixed(2) +
      '" width="' + w.toFixed(2) + '" height="' + h.toFixed(2) +
      '" preserveAspectRatio="none"/>';
  }

  function placeSeat(plate, floorSvg, seatHsvg, midX) {
    var s = seatHsvg / (plate.floorY - plate.headY);
    return {
      s: s,
      x: midX - (IMG_W / 2) * s,
      y: floorSvg - plate.floorY * s,
      w: IMG_W * s,
      h: IMG_H * s
    };
  }
  function ix(pl, imgX) { return pl.x + imgX * pl.s; }
  function iy(pl, imgY) { return pl.y + imgY * pl.s; }

  function bolt(x, y, r) {
    r = r || 1.15;
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + PAPER + '" stroke="' + INK + '" stroke-width="0.6"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + (r * 0.35) + '" fill="none" stroke="' + SEC + '" stroke-width="0.4"/>';
  }

  /* ---------- soft carrier ---------- */
  function carrierSide(x, y, w, h, id, bad) {
    var r = Math.min(5.5, w * 0.12, h * 0.18);
    var fill = bad ? BAD_F : FIT_F, stroke = bad ? BAD_S : FIT_S;
    var mesh = "url(#" + id + "-mesh)";
    var zx = x + w * 0.12, zy = y + 2.2, zw = w * 0.76;
    var wx = x + w * 0.16, wy = y + h * 0.28, ww = w * 0.52, wh = h * 0.46;
    var wr = Math.min(3, ww * 0.15);
    var hx1 = x + w * 0.30, hx2 = x + w * 0.70, hy = y + 0.6;
    return (
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h +
        '" rx="' + r + '" ry="' + r + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.3"/>' +
      '<rect x="' + (x + 1.4) + '" y="' + (y + 1.4) + '" width="' + (w - 2.8) + '" height="' + (h - 2.8) +
        '" rx="' + Math.max(1, r - 1.2) + '" fill="none" stroke="' + stroke + '" stroke-width="0.5" opacity="0.75"/>' +
      '<rect x="' + (x + 2.6) + '" y="' + (y + 2.6) + '" width="' + (w - 5.2) + '" height="' + (h - 5.2) +
        '" rx="' + Math.max(0.6, r - 2) + '" fill="none" stroke="' + stroke + '" stroke-width="0.35" stroke-dasharray="1.4 1.1" opacity="0.7"/>' +
      '<path d="M' + (x + r * 0.4) + ' ' + (y + h - 3.2) + ' H' + (x + w - r * 0.4) +
        ' Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w - r) + ' ' + (y + h) +
        ' H' + (x + r) + ' Q' + x + ' ' + (y + h) + ' ' + (x + r * 0.4) + ' ' + (y + h - 3.2) + ' Z"' +
        ' fill="' + (bad ? "rgba(244,63,94,0.12)" : "rgba(52,211,153,0.12)") +
        '" stroke="' + stroke + '" stroke-width="0.5"/>' +
      '<rect x="' + wx + '" y="' + wy + '" width="' + ww + '" height="' + wh +
        '" rx="' + wr + '" fill="' + mesh + '" stroke="' + stroke + '" stroke-width="0.7"/>' +
      '<path d="M' + zx + ' ' + zy + ' Q' + (x + w * 0.5) + ' ' + (y + 0.4) + ' ' + (zx + zw) + ' ' + zy +
        '" fill="none" stroke="' + stroke + '" stroke-width="0.8" stroke-linecap="round"/>' +
      '<circle cx="' + (zx + zw) + '" cy="' + zy + '" r="1.15" fill="' + stroke + '"/>' +
      '<line x1="' + (zx + zw) + '" y1="' + zy + '" x2="' + (zx + zw + 3.4) + '" y2="' + (zy + 3.2) +
        '" stroke="' + stroke + '" stroke-width="0.7" stroke-linecap="round"/>' +
      '<path d="M' + hx1 + ' ' + hy + ' C' + hx1 + ' ' + (hy - 6.5) + ' ' + (hx1 + w * 0.12) + ' ' + (hy - 7.2) +
        ' ' + (x + w * 0.5) + ' ' + (hy - 7.2) + ' C' + (hx2 - w * 0.12) + ' ' + (hy - 7.2) + ' ' + hx2 + ' ' + (hy - 6.5) +
        ' ' + hx2 + ' ' + hy + '" fill="none" stroke="' + stroke + '" stroke-width="1.15" stroke-linecap="round"/>' +
      '<path d="M' + (hx1 + 2.2) + ' ' + hy + ' C' + (hx1 + 2.2) + ' ' + (hy - 4.4) + ' ' + (x + w * 0.42) + ' ' + (hy - 5) +
        ' ' + (x + w * 0.5) + ' ' + (hy - 5) + ' C' + (x + w * 0.58) + ' ' + (hy - 5) + ' ' + (hx2 - 2.2) + ' ' + (hy - 4.4) +
        ' ' + (hx2 - 2.2) + ' ' + hy + '" fill="none" stroke="' + stroke + '" stroke-width="0.7" stroke-linecap="round"/>'
    );
  }

  function carrierFront(x, y, w, h, id, bad) {
    var r = Math.min(6, w * 0.22, h * 0.16);
    var fill = bad ? BAD_F : FIT_F, stroke = bad ? BAD_S : FIT_S;
    var mesh = "url(#" + id + "-mesh)";
    var dx = x + w * 0.12, dy = y + h * 0.16, dw = w * 0.76, dh = h * 0.62;
    var mid = x + w / 2;
    return (
      '<path d="M' + x + ' ' + (y + h - 2) +
        ' Q' + x + ' ' + (y + h) + ' ' + (x + r * 0.6) + ' ' + (y + h) +
        ' H' + (x + w - r * 0.6) +
        ' Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w) + ' ' + (y + h - 2) +
        ' V' + (y + r + 4) +
        ' Q' + (x + w) + ' ' + y + ' ' + mid + ' ' + y +
        ' Q' + x + ' ' + y + ' ' + x + ' ' + (y + r + 4) + ' Z"' +
        ' fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.3"/>' +
      '<path d="M' + dx + ' ' + (dy + dh) + ' H' + (dx + dw) + ' V' + (dy + 6) +
        ' Q' + mid + ' ' + (dy - 1) + ' ' + dx + ' ' + (dy + 6) + ' Z"' +
        ' fill="' + mesh + '" stroke="' + stroke + '" stroke-width="0.7"/>' +
      '<path d="M' + (dx - 1.2) + ' ' + (dy + dh) + ' V' + (dy + 6.5) +
        ' Q' + mid + ' ' + (dy - 2.4) + ' ' + (dx + dw + 1.2) + ' ' + (dy + 6.5) +
        ' V' + (dy + dh) + '" fill="none" stroke="' + stroke + '" stroke-width="0.8"/>' +
      '<circle cx="' + mid + '" cy="' + (dy + dh) + '" r="1.15" fill="' + stroke + '"/>' +
      '<path d="M' + (mid - w * 0.18) + ' ' + (y + 1.2) +
        ' C' + (mid - w * 0.18) + ' ' + (y - 5.8) + ' ' + (mid + w * 0.18) + ' ' + (y - 5.8) +
        ' ' + (mid + w * 0.18) + ' ' + (y + 1.2) + '" fill="none" stroke="' + stroke +
        '" stroke-width="1.15" stroke-linecap="round"/>'
    );
  }

  function overflowHatch(id, parts) {
    if (!parts || !parts.length) return "";
    return parts.filter(function (p) { return p.w > 0.4 && p.h > 0.4; }).map(function (p) {
      return '<rect x="' + p.x + '" y="' + p.y + '" width="' + p.w + '" height="' + p.h +
        '" fill="url(#' + id + '-hatch)" stroke="' + BAD_S2 + '" stroke-width="0.55"/>';
    }).join("");
  }

  /* ---------- IATA crate ---------- */
  function crateSide(x, y, w, h, ink) {
    ink = ink || INK;
    var mid = y + h * 0.52;
    var r = Math.min(2.2, w * 0.08, h * 0.08);
    var out = [];
    out.push('<path d="M' + x + ' ' + mid + ' V' + (y + h - r) +
      ' Q' + x + ' ' + (y + h) + ' ' + (x + r) + ' ' + (y + h) +
      ' H' + (x + w - r) +
      ' Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w) + ' ' + (y + h - r) +
      ' V' + mid + ' Z" fill="' + FILL + '" stroke="' + ink + '" stroke-width="1.15"/>');
    out.push('<path d="M' + x + ' ' + mid + ' V' + (y + r + 3) +
      ' Q' + x + ' ' + y + ' ' + (x + r + 4) + ' ' + y +
      ' H' + (x + w - r - 4) +
      ' Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r + 3) +
      ' V' + mid + ' Z" fill="' + FILL + '" stroke="' + ink + '" stroke-width="1.15"/>');
    out.push('<rect x="' + (x - 1.4) + '" y="' + (mid - 2.0) + '" width="' + (w + 2.8) + '" height="4.0"' +
      ' fill="' + FILL + '" stroke="' + ink + '" stroke-width="0.95"/>');
    var i, nBolts = Math.max(4, Math.round(w / 14));
    for (i = 0; i < nBolts; i++) {
      var bx = x + 4 + i * ((w - 8) / Math.max(1, nBolts - 1));
      out.push(bolt(bx, mid, Math.min(1.1, w * 0.04)));
    }
    var lv = 5, lx = x + w * 0.16, ly = y + h * 0.16, lw = w * 0.68, gap = lw / lv;
    for (i = 0; i < lv; i++) {
      out.push('<rect x="' + (lx + i * gap) + '" y="' + ly + '" width="' + Math.max(1.6, gap * 0.55) +
        '" height="' + (h * 0.22) + '" rx="0.5" fill="' + PAPER + '" stroke="' + ink + '" stroke-width="0.6"/>');
    }
    var midX = x + w / 2;
    out.push('<path d="M' + (midX - w * 0.16) + ' ' + (y + 1) +
      ' C' + (midX - w * 0.16) + ' ' + (y - 5.5) + ' ' + (midX + w * 0.16) + ' ' + (y - 5.5) +
      ' ' + (midX + w * 0.16) + ' ' + (y + 1) +
      '" fill="none" stroke="' + ink + '" stroke-width="1.1" stroke-linecap="round"/>');
    return out.join("");
  }

  function crateFront(x, y, w, h, ink) {
    ink = ink || INK;
    var mid = y + h * 0.52;
    var r = Math.min(2.2, w * 0.08, h * 0.08);
    var out = [];
    out.push('<path d="M' + x + ' ' + mid + ' V' + (y + h - r) +
      ' Q' + x + ' ' + (y + h) + ' ' + (x + r) + ' ' + (y + h) +
      ' H' + (x + w - r) + ' Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w) + ' ' + (y + h - r) +
      ' V' + mid + ' Z" fill="' + FILL + '" stroke="' + ink + '" stroke-width="1.15"/>');
    out.push('<path d="M' + x + ' ' + mid + ' V' + (y + r + 3) +
      ' Q' + x + ' ' + y + ' ' + (x + r + 3) + ' ' + y +
      ' H' + (x + w - r - 3) + ' Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r + 3) +
      ' V' + mid + ' Z" fill="' + FILL + '" stroke="' + ink + '" stroke-width="1.15"/>');
    out.push('<rect x="' + (x - 1.4) + '" y="' + (mid - 2.0) + '" width="' + (w + 2.8) + '" height="4.0"' +
      ' fill="' + FILL + '" stroke="' + ink + '" stroke-width="0.95"/>');
    out.push(bolt(x - 0.2, mid, 1.0) + bolt(x + w + 0.2, mid, 1.0));
    var dx = x + w * 0.14, dy = y + h * 0.12, dw = w * 0.72, dh = h * 0.74;
    out.push('<rect x="' + dx + '" y="' + dy + '" width="' + dw + '" height="' + dh +
      '" rx="1.0" fill="' + PAPER + '" stroke="' + ink + '" stroke-width="0.95"/>');
    var i, vg = 5, hg = 4;
    for (i = 1; i < vg; i++) {
      var vx = dx + i * dw / vg;
      out.push('<line x1="' + vx + '" y1="' + (dy + 1.2) + '" x2="' + vx + '" y2="' + (dy + dh - 1.2) +
        '" stroke="' + ink + '" stroke-width="0.7"/>');
    }
    for (i = 1; i < hg; i++) {
      var hy = dy + i * dh / hg;
      out.push('<line x1="' + (dx + 1.2) + '" y1="' + hy + '" x2="' + (dx + dw - 1.2) + '" y2="' + hy +
        '" stroke="' + SEC + '" stroke-width="0.55"/>');
    }
    var midX = x + w / 2;
    out.push('<path d="M' + (midX - w * 0.16) + ' ' + (y + 1) +
      ' C' + (midX - w * 0.16) + ' ' + (y - 5.5) + ' ' + (midX + w * 0.16) + ' ' + (y - 5.5) +
      ' ' + (midX + w * 0.16) + ' ' + (y + 1) +
      '" fill="none" stroke="' + ink + '" stroke-width="1.1" stroke-linecap="round"/>');
    return out.join("");
  }

  /* ---------- cabin: plates + envelope + carrier, measurements only ---------- */
  function drawCabin(id, px, airline, fit, unit, fmt, fmtDelta, fromCm, boxes, t) {
    var out = [];
    var box = (fit && fit.box) || null;
    var typL = 45, typW = 28, typH = 26;
    var hasEnv = !!(box && box.l && box.h);
    var envL = hasEnv ? box.l : typL;
    var envW = hasEnv ? (box.w || typW) : typW;
    var envH = hasEnv ? box.h : typH;
    var user = fit && fit.Lcm && fit.Hcm;
    var uL = user ? fit.Lcm : null, uW = user ? fit.Wcm : null, uH = user ? fit.Hcm : null;
    var bad = fit && fit.status === "bad";
    var ok = fit && (fit.status === "ok" || fit.status === "amber");

    var seatH = FLOOR - TOP;
    /* Place both seats so headrest-to-floor shares one visual height and one floor y. */
    var bayMidImg = (SS.legLI + SS.legRI) / 2;
    var usableL = LEFT_X + 44;
    var usableR = LEFT_X + LEFT_W - 8;
    var targetMid = (usableL + usableR) / 2;
    var sideS = seatH / (SS.floorY - SS.headY);
    var side = { s: sideS, x: targetMid - bayMidImg * sideS, y: FLOOR - SS.floorY * sideS, w: IMG_W * sideS, h: IMG_H * sideS };

    var frontS = seatH / (SF.floorY - SF.headY);
    var cx = RIGHT_X + RIGHT_W / 2;
    var frontMidImg = (SF.legLI + SF.legRI) / 2;
    var front = { s: frontS, x: cx - frontMidImg * frontS, y: FLOOR - SF.floorY * frontS, w: IMG_W * frontS, h: IMG_H * frontS };

    var bayL = ix(side, SS.legLI), bayR = ix(side, SS.legRI);
    var panY = iy(side, SS.panY);
    var fBayL = ix(front, SF.legLI), fBayR = ix(front, SF.legRI);
    var fPanY = iy(front, SF.panY);

    out.push('<g clip-path="url(#' + id + '-clipL)">' + plateImage(SS.src, side.x, side.y, side.w, side.h) + "</g>");
    out.push('<g clip-path="url(#' + id + '-clipR)">' + plateImage(SF.src, front.x, front.y, front.w, front.h) + "</g>");

    /* --- SIDE overlays: gold envelope + carrier, flush to front (right), overflow aft/up --- */
    var envWp = envL * px, envHp = envH * px;
    var envX = (bayL + bayR) / 2 - envWp / 2;
    var envY = FLOOR - envHp;
    if (hasEnv) {
      out.push('<rect x="' + envX + '" y="' + envY + '" width="' + envWp + '" height="' + envHp +
        '" fill="none" stroke="' + GOLD + '" stroke-width="1.35" stroke-dasharray="5 3"/>');
    }

    var ovParts = [];
    var callouts = [];
    if (uL && uH) {
      var cW = uL * px, cH = uH * px;
      /* Seat faces right: flush carrier to the front (right) of the envelope (or bay). */
      var refRight = hasEnv ? (envX + envWp) : bayR;
      var cX = refRight - cW, cY = FLOOR - cH;
      var carrierBad = bad && fit.dims && fit.dims.fails && fit.dims.fails.some(function (f) { return f.axis === "L" || f.axis === "H"; });
      out.push(carrierSide(cX, cY, cW, cH, id, carrierBad || (bad && !ok)));
      if (bad && hasEnv) {
        if (cH > envHp + 0.4) {
          ovParts.push({ x: Math.max(cX, envX), y: cY, w: Math.min(cW, envWp), h: cH - envHp });
        }
        if (cW > envWp + 0.4) {
          ovParts.push({ x: cX, y: Math.max(cY, envY), w: cW - envWp, h: Math.min(cH, envHp) });
        }
        if (cH > envHp + 0.4 && cW > envWp + 0.4) {
          ovParts.push({ x: cX, y: cY, w: cW - envWp, h: cH - envHp });
        }
        out.push(overflowHatch(id, ovParts));
        (fit.dims && fit.dims.fails || []).forEach(function (f) {
          if (f.axis === "H") {
            callouts.push({ x: Math.min(cX + cW, envX + envWp) + 4, y: cY + 8, s: fmtDelta(f.over, f.unit), axis: "H" });
          }
          if (f.axis === "L") {
            callouts.push({ x: cX - 2, y: FLOOR - Math.min(cH, envHp) / 2, s: fmtDelta(f.over, f.unit), axis: "L", anchor: "end" });
          }
        });
      }
    }

    /* --- FRONT overlays, centered in the inter-leg bay --- */
    var envWf = envW * px, envHf = envH * px;
    var envXf = (fBayL + fBayR) / 2 - envWf / 2, envYf = FLOOR - envHf;
    if (hasEnv) {
      out.push('<rect x="' + envXf + '" y="' + envYf + '" width="' + envWf + '" height="' + envHf +
        '" fill="none" stroke="' + GOLD + '" stroke-width="1.35" stroke-dasharray="5 3"/>');
    }
    if (uW && uH) {
      var fw = uW * px, fh = uH * px;
      var fx = (fBayL + fBayR) / 2 - fw / 2, fy = FLOOR - fh;
      var widthBad = bad && fit.dims && fit.dims.fails && fit.dims.fails.some(function (f) { return f.axis === "W" || f.axis === "H"; });
      out.push(carrierFront(fx, fy, fw, fh, id, widthBad || (bad && !ok)));
      if (bad && hasEnv) {
        var fov = [];
        if (fh > envHf + 0.4) fov.push({ x: Math.max(fx, envXf), y: fy, w: Math.min(fw, envWf), h: fh - envHf });
        if (fw > envWf + 0.4) {
          var extra = (fw - envWf) / 2;
          fov.push({ x: fx, y: Math.max(fy, envYf), w: extra, h: Math.min(fh, envHf) });
          fov.push({ x: envXf + envWf, y: Math.max(fy, envYf), w: extra, h: Math.min(fh, envHf) });
        }
        out.push(overflowHatch(id, fov));
        (fit.dims && fit.dims.fails || []).forEach(function (f) {
          if (f.axis === "W") {
            callouts.push({ x: fx + fw + 2, y: FLOOR - Math.min(fh, envHf) / 2, s: fmtDelta(f.over, f.unit), axis: "W" });
          }
        });
      }
    }

    /* Measurements only: official envelope L / W / H, or the user's bag if no official box. */
    function lab(cm) { return fmt(fromCm(cm, unit)) + " " + unit; }
    if (hasEnv) {
      out.push(ext(envX, FLOOR, envX, DIM_Y - 8, INK3));
      out.push(ext(envX + envWp, FLOOR, envX + envWp, DIM_Y - 8, INK3));
      out.push(dimLine(envX, DIM_Y - 8, envX + envWp, DIM_Y - 8, lab(envL), boxes, { below: true, fs: 8.4 }));
      var hx = Math.max(LEFT_X + 36, Math.min(envX, bayL) - 12);
      out.push(ext(hx, FLOOR, hx, FLOOR - envHp, INK3));
      out.push(dimLine(hx, FLOOR, hx, FLOOR - envHp, lab(envH), boxes, { align: "left", fs: 8.4 }));

      out.push(ext(envXf, FLOOR, envXf, DIM_Y - 8, INK3));
      out.push(ext(envXf + envWf, FLOOR, envXf + envWf, DIM_Y - 8, INK3));
      out.push(dimLine(envXf, DIM_Y - 8, envXf + envWf, DIM_Y - 8, lab(envW), boxes, { below: true, fs: 8.4 }));
      var fhx = envXf + envWf + 6;
      if (fhx + 28 > VB_W - 4) fhx = envXf - 6;
      out.push(ext(fhx, FLOOR, fhx, FLOOR - envHf, INK3));
      out.push(dimLine(fhx, FLOOR, fhx, FLOOR - envHf, lab(envH), boxes, { align: fhx > envXf ? "right" : "left", fs: 8.4 }));
    } else if (uL && uH) {
      /* No official numbers — dimension the user's carrier, never invent a limit. */
      var ucW = uL * px, ucH = uH * px;
      var ucX = bayR - ucW, ucY = FLOOR - ucH;
      out.push(ext(ucX, FLOOR, ucX, DIM_Y - 8, INK3));
      out.push(ext(ucX + ucW, FLOOR, ucX + ucW, DIM_Y - 8, INK3));
      out.push(dimLine(ucX, DIM_Y - 8, ucX + ucW, DIM_Y - 8, lab(uL), boxes, { below: true, fs: 8.4 }));
      var uhx = Math.max(LEFT_X + 36, ucX - 12);
      out.push(ext(uhx, FLOOR, uhx, ucY, INK3));
      out.push(dimLine(uhx, FLOOR, uhx, ucY, lab(uH), boxes, { align: "left", fs: 8.4 }));
      if (uW) {
        var ufw = uW * px, ufx = (fBayL + fBayR) / 2 - ufw / 2;
        out.push(ext(ufx, FLOOR, ufx, DIM_Y - 8, INK3));
        out.push(ext(ufx + ufw, FLOOR, ufx + ufw, DIM_Y - 8, INK3));
        out.push(dimLine(ufx, DIM_Y - 8, ufx + ufw, DIM_Y - 8, lab(uW), boxes, { below: true, fs: 8.4 }));
      }
    }

    callouts.forEach(function (c) {
      var p = placeText(boxes, c.x, c.y, c.s, 8.4, c.anchor || "start", "alphabetic", 1.4);
      out.push(textEl(p, c.s, 8.4, BAD_S, 700));
    });
    return out.join("");
  }

  /* ---------- cargo: plates at 78% of equal half-panes, crate on the deck, L/W/H ticks only ---------- */
  function drawCargo(id, px, boxes, t, airline) {
    var out = [];
    var panes = cargoPanes();
    var FILL = 0.78;
    /* Same scale for both views: contain a 4:3 plate in 78% of each half-pane. */
    var boxW = Math.min(panes.lw, panes.rw) * FILL;
    var boxH = VB_H * FILL;
    var plateW = Math.min(boxW, boxH * (IMG_W / IMG_H));
    var plateH = plateW * (IMG_H / IMG_W);
    var s = plateW / IMG_W;

    var sideX = panes.lx + (panes.lw - plateW) / 2;
    var frontX = panes.rx + (panes.rw - plateW) / 2;
    /* Shared cargo-floor datum: average of the two vertically-centered floors. */
    var sideFloorIfCtr = (VB_H - plateH) / 2 + HS.floorY * s;
    var frontFloorIfCtr = (VB_H - plateH) / 2 + HF.floorY * s;
    var floorY = (sideFloorIfCtr + frontFloorIfCtr) / 2;
    var sideY = floorY - HS.floorY * s;
    var frontY = floorY - HF.floorY * s;
    var side = { s: s, x: sideX, y: sideY };
    var front = { s: s, x: frontX, y: frontY };

    out.push('<g clip-path="url(#' + id + '-clipL)">' +
      plateImage(HS.src, sideX, sideY, plateW, plateH) + "</g>");
    out.push('<g clip-path="url(#' + id + '-clipR)">' +
      plateImage(HF.src, frontX, frontY, plateW, plateH) + "</g>");

    var bayL = ix(side, HS.bayX0), bayR = ix(side, HS.bayX1);
    var bayTop = iy(side, HS.trussY);
    var bayH = floorY - bayTop;
    var bayW = bayR - bayL;
    /* Crate keeps 68×51×58 proportions and sits cleanly inside the open bay (~78% fill). */
    var crateS = Math.min(bayW / CRATE.l, bayH / CRATE.h) * 0.78;
    var cL = CRATE.l * crateS, cH = CRATE.h * crateS, cW = CRATE.w * crateS;
    var cX = (bayL + bayR) / 2 - cL / 2;
    var cY = floorY - cH;
    out.push(crateSide(cX, cY, cL, cH, INK));

    var wallL = ix(front, HF.wallX0), wallR = ix(front, HF.wallX1);
    var fx = (wallL + wallR) / 2 - cW / 2;
    var fy = floorY - cH;
    out.push(crateFront(fx, fy, cW, cH, INK));

    /* Subtle L / W / H ticks — letters only, no invented crate numbers, no words. */
    var dimBelow = Math.min(VB_H - 12, floorY + 14);
    out.push(ext(cX, floorY, cX, dimBelow, INK3));
    out.push(ext(cX + cL, floorY, cX + cL, dimBelow, INK3));
    out.push(dimLine(cX, dimBelow, cX + cL, dimBelow, "L", boxes, { below: true, fs: 7.6 }));
    var chx = Math.max(panes.lx + 10, cX - 10);
    out.push(ext(chx, floorY, chx, cY, INK3));
    out.push(dimLine(chx, floorY, chx, cY, "H", boxes, { align: "left", fs: 7.6 }));

    out.push(ext(fx, floorY, fx, dimBelow, INK3));
    out.push(ext(fx + cW, floorY, fx + cW, dimBelow, INK3));
    out.push(dimLine(fx, dimBelow, fx + cW, dimBelow, "W", boxes, { below: true, fs: 7.6 }));
    return out.join("");
  }

  function draw(airline, fit, sc, opt) {
    opt = opt || {};
    var t = opt.t || function (k) { return k; };
    var fmt = opt.fmt || function (n) { return String(n); };
    var fmtDelta = opt.fmtDelta || function (n, u) { return "+" + n + " " + u; };
    var unit = opt.unit || "cm";
    var fromCm = opt.fromCm || function (cm, u) { return u === "in" ? cm / 2.54 : cm; };
    var px = (sc && sc.px) || ((FLOOR - TOP) / SEAT_H_CM);
    var id = uid("bp");
    var boxes = [];
    var parts = ['<svg viewBox="0 0 ' + VB_W + ' ' + VB_H + '" role="img" aria-label="' +
      esc((airline && airline.short || "") + " " + tr(t, ("compare.ui.diagram"))) + '">'];
    var isCargo = !!(airline && airline.cabin === "no") || (fit && fit.status === "nocabin");
    parts.push(paper(id, isCargo ? cargoPanes() : null));
    if (isCargo) {
      parts.push(drawCargo(id, px, boxes, t, airline));
    } else {
      parts.push(drawCabin(id, px, airline, fit, unit, fmt, fmtDelta, fromCm, boxes, t));
    }
    parts.push("</svg>");
    return parts.join("");
  }

  draw.scale = computeScale;
  draw.VB = { w: VB_W, h: VB_H };
  win.PPC_COMPARE_DRAW = draw;
})(window);
