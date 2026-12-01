/* PetPolicyCheck — architectural blueprint diagrams for the airline comparator.
   Dual technical views (SIDE SECTION + FRONT SECTION) at a shared true-to-scale.
   2026-12-01. Visual geometry only; no airline figures are invented. */
(function (win) {
  "use strict";

  var VB_W = 440, VB_H = 248;
  var TITLE_Y = 13, FLOOR = 204, DIM_Y = 226;
  var LEFT_X = 6, LEFT_W = 268, RIGHT_X = 278, RIGHT_W = 156;
  /* Pane titles sit at TITLE_Y (font ≈ 9.4). Keep 10 px of paper under the glyphs
     so a tall under-seat bay (maxH 28–30 cm) never drives the headrest into the label. */
  var TITLE_CLEAR = 26;
  var DRAW_TOP = TITLE_CLEAR;
  var PAPER = "#072448";
  var INK = "#e8f4ff", INK2 = "#9ec8f0", INK3 = "#7fb8ec";
  var SEC = "#8ec0ee", FILL = "rgba(142, 192, 238, 0.08)";
  var GOLD = "#f4c553", DIMC = "#d8ecff";
  var FIT_F = "rgba(52, 211, 153, 0.18)", FIT_S = "#34d399";
  var BAD_F = "rgba(244, 63, 94, 0.18)", BAD_S = "#fb7185", BAD_S2 = "#f43f5e";
  /* pan 9 + backrest 62 + headrest 13 — must match seatFront, not a policy figure */
  var SEAT_UP = 84;
  var SEAT_AFT = 15;    /* cm, backrest behind the under-seat bay */
  var SEAT_LIP = 5;     /* cm, front cushion lip ahead of the bay */
  var PAN_TH = 9;       /* cm, seat-pan thickness */
  var HOLD_H = 110;     /* cm, cargo floor → cabin floor beam (construction) */
  /* Illustrative IATA-medium kennel proportions for the cargo fabrication drawing.
     Never labeled as an airline limit. */
  var CRATE = { l: 68, w: 51, h: 58 };

  var _n = 0;
  function uid(p) { return (p || "bp") + (++_n); }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function tw(s, fs) { return String(s || "").length * fs * 0.62; }

  /* If the computed headrest would enter the title band, shrink the above-pan
     seat height so the visual top stays at TITLE_CLEAR. Scale math already
     reserves this room; the clamp is a safety net for a 28–30 cm bay. */
  function seatLift(px, panU, aboveCm, tipPx) {
    tipPx = tipPx || 0;
    var rawTop = panU - PAN_TH * px - aboveCm * px - tipPx;
    if (rawTop >= TITLE_CLEAR) return 1;
    var avail = panU - PAN_TH * px - tipPx - TITLE_CLEAR;
    var need = aboveCm * px;
    if (need <= 0 || avail < 24) return 1;
    return avail / need;
  }

  function labelHalo(p, s, fs, fill, weight) {
    var w = tw(s, fs) + 7, h = fs + 5.2;
    var x = p.anchor === "middle" ? p.x - w / 2 : p.anchor === "end" ? p.x - w + 1.5 : p.x - 1.5;
    var y = p.y - fs * 0.95;
    return '<rect x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + w.toFixed(2) +
      '" height="' + h.toFixed(2) + '" rx="1.2" fill="#072448" fill-opacity="0.96"/>' +
      textEl(p, s, fs, fill || INK2, weight || 600);
  }


  var LABELS = {
    "compare.ui.sideSection": "SIDE SECTION · L × H",
    "compare.ui.frontSection": "FRONT SECTION · W × H",
    "compare.ui.sideHold": "SIDE SECTION · HOLD",
    "compare.ui.frontFuselage": "FRONT SECTION · FUSELAGE",
    "compare.ui.cabinFloor": "CABIN FLOOR",
    "compare.ui.holdCeiling": "HOLD CEILING",
    "compare.ui.iataStamp": "IATA CRATE · HOLD / CARGO ONLY",
    "compare.ui.varies": "Varies by aircraft — check airline",
    "compare.ui.recommended": "Recommended size — space varies by aircraft",
    "compare.ui.variesNote": "VARIES BY AIRCRAFT",
    "compare.ui.recommendedNote": "RECOMMENDED · VARIES BY AIRCRAFT",
    "compare.ui.diagram": "under-seat scale diagram",
    "compare.ui.partial": "Partial limits published — check airline"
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
    var needH = Math.max(maxH + SEAT_UP + 2, cargo ? HOLD_H + 8 : 0);
    var needL = maxL + SEAT_AFT + SEAT_LIP + 6;
    var drawH = FLOOR - DRAW_TOP;
    var drawL = LEFT_W - 36;
    var px = Math.min(drawL / needL, drawH / needH);
    px = Math.max(0.9, Math.min(px, 2.4));
    return { px: px, maxL: maxL, maxW: maxW, maxH: maxH, hasCargo: cargo, needH: needH, needL: needL };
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

  /* ---------- sheet: deep aerospace cyanotype ---------- */
  function paper(id) {
    var g5 = id + "-g5", g25 = id + "-g25";
    return (
      '<defs>' +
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
        '<pattern id="' + id + '-tick" width="3" height="4" patternUnits="userSpaceOnUse">' +
          '<line x1="0" y1="0" x2="0" y2="3.2" stroke="' + SEC + '" stroke-width="0.45"/>' +
        "</pattern>" +
      "</defs>" +
      '<rect width="' + VB_W + '" height="' + VB_H + '" fill="' + PAPER + '"/>' +
      '<rect width="' + VB_W + '" height="' + VB_H + '" fill="url(#' + g5 + ')"/>' +
      '<rect width="' + VB_W + '" height="' + VB_H + '" fill="url(#' + g25 + ')"/>' +
      /* double-line engineering frame */
      '<rect x="0.8" y="0.8" width="' + (VB_W - 1.6) + '" height="' + (VB_H - 1.6) +
        '" fill="none" stroke="' + INK3 + '" stroke-width="1.05"/>' +
      '<rect x="3.2" y="3.2" width="' + (VB_W - 6.4) + '" height="' + (VB_H - 6.4) +
        '" fill="none" stroke="' + INK3 + '" stroke-width="0.45"/>' +
      /* pane divider */
      '<line x1="' + (RIGHT_X - 5) + '" y1="8" x2="' + (RIGHT_X - 5) + '" y2="' + (VB_H - 8) +
        '" stroke="' + INK3 + '" stroke-width="0.7" stroke-dasharray="2 2.2"/>'
    );
  }

  function floorDatum(x1, x2, floor, id) {
    return (
      '<line x1="' + x1 + '" y1="' + floor + '" x2="' + x2 + '" y2="' + floor +
        '" stroke="' + INK + '" stroke-width="1.25"/>' +
      '<line x1="' + x1 + '" y1="' + (floor + 2.2) + '" x2="' + x2 + '" y2="' + (floor + 2.2) +
        '" stroke="' + INK + '" stroke-width="0.5"/>' +
      /* dashed floor-track rail just above the datum */
      '<line x1="' + x1 + '" y1="' + (floor - 1.6) + '" x2="' + x2 + '" y2="' + (floor - 1.6) +
        '" stroke="' + SEC + '" stroke-width="0.7" stroke-dasharray="3.5 2.2"/>' +
      '<rect x="' + x1 + '" y="' + (floor + 2.4) + '" width="' + (x2 - x1) +
        '" height="3.2" fill="url(#' + id + '-tick)"/>'
    );
  }

  function tube(x1, y1, x2, y2, r) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
      '" stroke="' + INK + '" stroke-width="' + (r * 2) + '" stroke-linecap="round"/>' +
      '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
      '" stroke="' + SEC + '" stroke-width="' + Math.max(0.5, r * 0.42) + '" stroke-linecap="round" opacity="0.9"/>';
  }
  function gusset(ax, ay, bx, by, cx, cy) {
    return '<path d="M' + ax + ' ' + ay + ' L' + bx + ' ' + by + ' L' + cx + ' ' + cy + ' Z"' +
      ' fill="' + FILL + '" stroke="' + SEC + '" stroke-width="0.7" stroke-linejoin="round"/>';
  }
  function bolt(x, y, r) {
    r = r || 1.15;
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + PAPER + '" stroke="' + INK + '" stroke-width="0.6"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + (r * 0.35) + '" fill="none" stroke="' + SEC + '" stroke-width="0.4"/>';
  }
  function trackFoot(cx, floor, w) {
    w = w || 11;
    return '<rect x="' + (cx - w / 2) + '" y="' + (floor - 2.6) + '" width="' + w + '" height="3.4" rx="0.5"' +
      ' fill="' + FILL + '" stroke="' + INK + '" stroke-width="0.85"/>' +
      bolt(cx - w * 0.28, floor - 0.9, 0.95) + bolt(cx + w * 0.28, floor - 0.9, 0.95);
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
      /* double stitching */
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

  /* ---------- economy seat, SIDE elevation ---------- */
  function seatSide(bayX, floor, bayW, bayH, px) {
    var panU = floor - bayH;
    var th = PAN_TH * px;
    var cushion = panU - th;
    var lip = SEAT_LIP * px;
    var front = bayX - lip;
    var rear = bayX + bayW + 2;
    var vK = seatLift(px, panU, 62 + 14 * 0.15, 6);
    var brH = 62 * px * vK, brLean = Math.tan(12 * Math.PI / 180) * brH;
    var brTopX = rear + 4 + brLean, brTopY = cushion - brH;
    var hrH = 14 * px * vK;
    var hrTopY = brTopY - hrH * 0.15;
    var hrAft = brTopX + 3.5, hrFwd = brTopX - 11 * px;

    var body = [], frame = [];

    /* rear molded shell */
    body.push('<path d="M' + rear + ' ' + (cushion + 2) +
      ' L' + (rear + 7) + ' ' + (cushion + 2) +
      ' Q' + (rear + 11) + ' ' + (cushion - 8) + ' ' + (brTopX + 6) + ' ' + (brTopY + 8) +
      ' L' + (hrAft + 2) + ' ' + (hrTopY + 2) +
      ' Q' + (hrAft + 1) + ' ' + (hrTopY - 2) + ' ' + (hrAft - 6) + ' ' + (hrTopY - 3) +
      ' L' + (hrFwd + 2) + ' ' + (hrTopY - 2) +
      ' Q' + (hrFwd - 1) + ' ' + (hrTopY + 6) + ' ' + (brTopX - 8) + ' ' + (brTopY + 10) +
      ' L' + (rear - 1) + ' ' + (cushion + 1) + ' Z"' +
      ' fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.35" stroke-linejoin="round"/>');
    /* inner shell contour */
    body.push('<path d="M' + (rear + 4) + ' ' + (cushion + 1) +
      ' Q' + (rear + 8) + ' ' + (cushion - 10) + ' ' + (brTopX + 3) + ' ' + (brTopY + 10) +
      '" fill="none" stroke="' + SEC + '" stroke-width="0.7"/>');

    /* upholstery face + lumbar */
    body.push('<path d="M' + (rear - 1) + ' ' + (cushion + 1) +
      ' C' + (rear - 6) + ' ' + (cushion - 14 * px) + ' ' + (rear - 3) + ' ' + (cushion - 28 * px) +
      ' ' + (brTopX - 10) + ' ' + (brTopY + 10) +
      ' L' + (brTopX - 7) + ' ' + (brTopY + 6) +
      ' C' + (rear + 2) + ' ' + (cushion - 26 * px) + ' ' + (rear + 1) + ' ' + (cushion - 8) +
      ' ' + (rear + 3) + ' ' + (cushion + 1) + ' Z"' +
      ' fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.15" stroke-linejoin="round"/>');
    body.push('<path d="M' + (rear - 3.5) + ' ' + (cushion - 16 * px) +
      ' C' + (rear + 1) + ' ' + (cushion - 20 * px) + ' ' + (rear + 2) + ' ' + (cushion - 12 * px) +
      ' ' + (rear + 0.5) + ' ' + (cushion - 8 * px) +
      '" fill="none" stroke="' + SEC + '" stroke-width="0.75"/>');
    /* second lumbar / cushion seam */
    body.push('<path d="M' + (rear - 2) + ' ' + (cushion - 34 * px * vK) +
      ' C' + (rear + 2) + ' ' + (cushion - 32 * px * vK) + ' ' + (rear + 3) + ' ' + (cushion - 26 * px * vK) +
      ' ' + (rear + 1) + ' ' + (cushion - 24 * px * vK) +
      '" fill="none" stroke="' + SEC + '" stroke-width="0.65"/>');

    /* sculpted headrest + inner seam */
    body.push('<path d="M' + (hrFwd + 1) + ' ' + (brTopY + 4) +
      ' Q' + (hrFwd - 2) + ' ' + (hrTopY + 4) + ' ' + (hrFwd + 3) + ' ' + (hrTopY - 2) +
      ' Q' + ((hrFwd + hrAft) / 2) + ' ' + (hrTopY - 6) + ' ' + (hrAft - 4) + ' ' + (hrTopY - 2) +
      ' Q' + (hrAft + 1) + ' ' + (hrTopY + 3) + ' ' + (hrAft - 1) + ' ' + (brTopY + 5) +
      ' Z"' +
      ' fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.3" stroke-linejoin="round"/>');
    body.push('<path d="M' + (hrFwd + 4) + ' ' + (hrTopY + 2) +
      ' Q' + ((hrFwd + hrAft) / 2) + ' ' + (hrTopY + 5) + ' ' + (hrAft - 5) + ' ' + (hrTopY + 2) +
      '" fill="none" stroke="' + SEC + '" stroke-width="0.7"/>');
    body.push('<path d="M' + (hrFwd + 3.5) + ' ' + (brTopY + 1) +
      ' Q' + ((hrFwd + hrAft) / 2) + ' ' + (brTopY + 3) + ' ' + (hrAft - 3) + ' ' + (brTopY + 1) +
      '" fill="none" stroke="' + SEC + '" stroke-width="0.55"/>');

    /* folded tray table mechanism + latch + hinges */
    var ty = cushion - 22 * px * vK, tx = rear + 6.5, twid = 8.5 * px / 3 + 6, tht = 16 * px * vK;
    body.push('<rect x="' + tx + '" y="' + ty + '" width="' + twid + '" height="' + tht +
      '" rx="0.8" fill="' + FILL + '" stroke="' + INK + '" stroke-width="0.95"/>');
    body.push('<line x1="' + (tx + 1.3) + '" y1="' + (ty + 2) + '" x2="' + (tx + 1.3) + '" y2="' + (ty + tht - 2) +
      '" stroke="' + SEC + '" stroke-width="0.55"/>');
    body.push('<line x1="' + (tx + twid - 1.3) + '" y1="' + (ty + 2) + '" x2="' + (tx + twid - 1.3) + '" y2="' + (ty + tht - 2) +
      '" stroke="' + SEC + '" stroke-width="0.45"/>');
    /* hinges at the top of the tray (attached to the shell) */
    body.push('<rect x="' + (tx - 1.6) + '" y="' + (ty + 2) + '" width="2.4" height="2.6" rx="0.3" fill="' + FILL + '" stroke="' + INK + '" stroke-width="0.55"/>');
    body.push('<rect x="' + (tx - 1.6) + '" y="' + (ty + tht - 5) + '" width="2.4" height="2.6" rx="0.3" fill="' + FILL + '" stroke="' + INK + '" stroke-width="0.55"/>');
    /* latch */
    body.push('<rect x="' + (tx + twid * 0.35) + '" y="' + (ty + tht * 0.42) + '" width="3.6" height="2.5" rx="0.4"' +
      ' fill="' + FILL + '" stroke="' + INK + '" stroke-width="0.6"/>');
    /* literature pocket */
    body.push('<path d="M' + (tx + 0.4) + ' ' + (ty + tht + 1) +
      ' L' + (tx + 0.4) + ' ' + (cushion - 2) + ' H' + (tx + twid - 1) + ' L' + (tx + twid - 1) + ' ' + (ty + tht + 1) +
      '" fill="' + FILL + '" stroke="' + INK + '" stroke-width="0.7"/>');

    /* seat pan + front waterfall + double stitch */
    var pf = front, pr = rear, pt = cushion, pb = panU;
    var wf = 5.5 * px;
    body.push('<path d="M' + pr + ' ' + pt +
      ' L' + (pf + wf) + ' ' + pt +
      ' C' + (pf + 1) + ' ' + pt + ' ' + pf + ' ' + (pt + th * 0.45) + ' ' + pf + ' ' + (pt + th * 0.7) +
      ' C' + pf + ' ' + (pb - 1) + ' ' + (pf + 2) + ' ' + pb + ' ' + (pf + wf) + ' ' + pb +
      ' L' + pr + ' ' + pb + ' Z"' +
      ' fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.35" stroke-linejoin="round"/>');
    body.push('<line x1="' + (pf + wf + 2) + '" y1="' + (pt + 2.1) + '" x2="' + (pr - 2) + '" y2="' + (pt + 2.1) +
      '" stroke="' + SEC + '" stroke-width="0.55"/>');
    body.push('<line x1="' + (pf + wf + 3) + '" y1="' + (pt + 3.5) + '" x2="' + (pr - 3) + '" y2="' + (pt + 3.5) +
      '" stroke="' + SEC + '" stroke-width="0.4" stroke-dasharray="1.6 1.1"/>');

    /* padded armrest + circular pivot hinge */
    var ay = pt - 5.2 * px, ax1 = pf + 14 * px, ax2 = pr + 1;
    body.push('<rect x="' + ax1 + '" y="' + (ay - 2.2) + '" width="' + (ax2 - ax1) + '" height="4.4" rx="1.7"' +
      ' fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.05"/>');
    body.push('<line x1="' + (ax1 + 3) + '" y1="' + (ay - 0.7) + '" x2="' + (ax2 - 4) + '" y2="' + (ay - 0.7) +
      '" stroke="' + SEC + '" stroke-width="0.55"/>');
    body.push('<circle cx="' + ax2 + '" cy="' + ay + '" r="2.25" fill="' + FILL + '" stroke="' + INK + '" stroke-width="0.95"/>');
    body.push('<circle cx="' + ax2 + '" cy="' + ay + '" r="1.05" fill="none" stroke="' + SEC + '" stroke-width="0.55"/>');

    /* ---- aluminum under-seat support frame (drawn after the carrier) ---- */
    var flx = bayX + 4, frx = bayX + bayW - 3;
    var flFoot = bayX - 1, rrFoot = bayX + bayW + 7;
    /* horizontal seat-base beam under the pan */
    frame.push('<rect x="' + (front + 2) + '" y="' + (panU - 0.4) + '" width="' + (rear - front + 1) + '" height="2.6"' +
      ' rx="0.4" fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.05"/>');
    /* front & rear structural legs */
    frame.push(tube(flx, panU + 2, flFoot, floor - 2.6, 2.25));
    frame.push(tube(frx, panU + 2, rrFoot, floor - 2.6, 2.25));
    /* gussets at the beam-leg joints */
    frame.push(gusset(flx - 3, panU + 2.4, flx + 5, panU + 2.4, flx - 1, panU + 9));
    frame.push(gusset(frx - 5, panU + 2.4, frx + 3, panU + 2.4, frx + 1, panU + 9));
    /* diagonal bracing */
    frame.push(tube(flx + 2, floor - bayH * 0.38, frx - 2, floor - 5, 1.3));
    frame.push(tube(flx + 6, panU + 3, frx - 6, floor - bayH * 0.45, 0.95));
    /* curved lower baggage retention bar */
    var barY = floor - Math.min(bayH * 0.32, 9 * px);
    frame.push('<path d="M' + flx + ' ' + (barY + 1.5) +
      ' Q' + ((flx + frx) / 2) + ' ' + (barY - 3.2) + ' ' + frx + ' ' + (barY + 1.5) +
      '" fill="none" stroke="' + INK + '" stroke-width="1.7" stroke-linecap="round"/>');
    frame.push('<path d="M' + flx + ' ' + (barY + 1.5) +
      ' Q' + ((flx + frx) / 2) + ' ' + (barY - 3.2) + ' ' + frx + ' ' + (barY + 1.5) +
      '" fill="none" stroke="' + SEC + '" stroke-width="0.55"/>');
    /* quick-release floor-track fittings */
    frame.push(trackFoot(flFoot, floor, 11));
    frame.push(trackFoot(rrFoot, floor, 11));

    return { body: body.join(""), frame: frame.join("") };
  }

  /* ---------- economy seat, FRONT elevation ---------- */
  function seatFront(cx, floor, bayW, bayH, px) {
    var panU = floor - bayH;
    var th = PAN_TH * px;
    var cushion = panU - th;
    var vK = seatLift(px, panU, 62 + 13, 0);
    var half = Math.max(bayW / 2 + 6 * px, 22 * px);
    var arm = 4.2 * px;
    var backW = half * 2 - 2;
    var brTop = cushion - 62 * px * vK;
    var hrTop = brTop - 13 * px * vK;
    var body = [], frame = [];

    /* dashed vertical symmetry centerline through the seat (not across the carrier) */
    body.push('<line x1="' + cx + '" y1="' + (hrTop - 4) + '" x2="' + cx + '" y2="' + panU +
      '" stroke="' + SEC + '" stroke-width="0.7" stroke-dasharray="4 3"/>');

    /* backrest / shell */
    body.push('<path d="M' + (cx - backW / 2) + ' ' + (cushion + 1) +
      ' L' + (cx - backW / 2 + 2) + ' ' + (brTop + 8) +
      ' Q' + (cx - backW / 2 + 4) + ' ' + hrTop + ' ' + (cx - 10 * px) + ' ' + hrTop +
      ' H' + (cx + 10 * px) +
      ' Q' + (cx + backW / 2 - 4) + ' ' + hrTop + ' ' + (cx + backW / 2 - 2) + ' ' + (brTop + 8) +
      ' L' + (cx + backW / 2) + ' ' + (cushion + 1) + ' Z"' +
      ' fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.35" stroke-linejoin="round"/>');
    body.push('<path d="M' + (cx - backW / 2 + 3.5) + ' ' + cushion +
      ' L' + (cx - backW / 2 + 5) + ' ' + (brTop + 10) +
      ' Q' + cx + ' ' + (brTop + 4) + ' ' + (cx + backW / 2 - 5) + ' ' + (brTop + 10) +
      ' L' + (cx + backW / 2 - 3.5) + ' ' + cushion + ' Z"' +
      ' fill="' + FILL + '" stroke="' + INK + '" stroke-width="0.85"/>');
    /* twin curved lumbar bolster contours */
    body.push('<path d="M' + (cx - backW / 2 + 7) + ' ' + (cushion - 16 * px * vK) +
      ' Q' + (cx - 6 * px) + ' ' + (cushion - 22 * px * vK) + ' ' + (cx - 4 * px) + ' ' + (cushion - 10 * px * vK) +
      '" fill="none" stroke="' + SEC + '" stroke-width="0.75"/>');
    body.push('<path d="M' + (cx + backW / 2 - 7) + ' ' + (cushion - 16 * px * vK) +
      ' Q' + (cx + 6 * px) + ' ' + (cushion - 22 * px * vK) + ' ' + (cx + 4 * px) + ' ' + (cushion - 10 * px * vK) +
      '" fill="none" stroke="' + SEC + '" stroke-width="0.75"/>');

    /* sculpted headrest + horizontal bolster seam */
    body.push('<path d="M' + (cx - 12 * px) + ' ' + (brTop + 6) +
      ' Q' + (cx - 13 * px) + ' ' + (hrTop + 1) + ' ' + (cx - 8 * px) + ' ' + hrTop +
      ' H' + (cx + 8 * px) +
      ' Q' + (cx + 13 * px) + ' ' + (hrTop + 1) + ' ' + (cx + 12 * px) + ' ' + (brTop + 6) +
      ' Z"' +
      ' fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.25" stroke-linejoin="round"/>');
    body.push('<path d="M' + (cx - 7 * px) + ' ' + (hrTop + 3.2) + ' H' + (cx + 7 * px) +
      '" fill="none" stroke="' + SEC + '" stroke-width="0.7"/>');
    body.push('<path d="M' + (cx - 6 * px) + ' ' + (hrTop + 5.2) + ' H' + (cx + 6 * px) +
      '" fill="none" stroke="' + SEC + '" stroke-width="0.45"/>');

    /* dual padded armrests + integrated side support brackets */
    var ay = cushion - 5.5 * px;
    body.push('<rect x="' + (cx - half) + '" y="' + (ay - 2) + '" width="' + arm + '" height="' + (8.5 * px) +
      '" rx="1.4" fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.05"/>');
    body.push('<rect x="' + (cx + half - arm) + '" y="' + (ay - 2) + '" width="' + arm + '" height="' + (8.5 * px) +
      '" rx="1.4" fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.05"/>');
    /* brackets down to the pan */
    body.push('<path d="M' + (cx - half + arm * 0.5) + ' ' + (ay + 8.5 * px - 2) +
      ' L' + (cx - half + arm * 0.7) + ' ' + panU +
      '" fill="none" stroke="' + SEC + '" stroke-width="0.85"/>');
    body.push('<path d="M' + (cx + half - arm * 0.5) + ' ' + (ay + 8.5 * px - 2) +
      ' L' + (cx + half - arm * 0.7) + ' ' + panU +
      '" fill="none" stroke="' + SEC + '" stroke-width="0.85"/>');
    body.push(gusset(cx - half + 0.4, cushion, cx - half + arm, cushion, cx - half + arm * 0.6, cushion + 5));
    body.push(gusset(cx + half - 0.4, cushion, cx + half - arm, cushion, cx + half - arm * 0.6, cushion + 5));

    /* seat pan + front bolster seam */
    body.push('<path d="M' + (cx - half + arm - 1) + ' ' + cushion +
      ' H' + (cx + half - arm + 1) +
      ' L' + (cx + half - arm) + ' ' + panU +
      ' H' + (cx - half + arm) + ' Z"' +
      ' fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.3"/>');
    body.push('<line x1="' + (cx - half + arm + 2) + '" y1="' + (cushion + 2.1) +
      '" x2="' + (cx + half - arm - 2) + '" y2="' + (cushion + 2.1) +
      '" stroke="' + SEC + '" stroke-width="0.6"/>');
    body.push('<line x1="' + (cx - half + arm + 3) + '" y1="' + (cushion + 3.5) +
      '" x2="' + (cx + half - arm - 3) + '" y2="' + (cushion + 3.5) +
      '" stroke="' + SEC + '" stroke-width="0.4" stroke-dasharray="1.6 1.1"/>');

    /* mechanical under-seat structure */
    var legL = cx - bayW / 2 - 2.2, legR = cx + bayW / 2 + 2.2;
    /* horizontal tie-beam under the pan */
    frame.push('<rect x="' + (legL - 3) + '" y="' + (panU - 0.4) + '" width="' + (legR - legL + 6) + '" height="2.5" rx="0.4"' +
      ' fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.05"/>');
    /* mounting brackets */
    frame.push(gusset(legL - 3, panU + 2, legL + 4, panU + 2, legL, panU + 8));
    frame.push(gusset(legR + 3, panU + 2, legR - 4, panU + 2, legR, panU + 8));
    /* angled legs (very slight flare) + flared track feet */
    frame.push(tube(legL, panU + 2, legL - 1.2, floor - 2.6, 2.15));
    frame.push(tube(legR, panU + 2, legR + 1.2, floor - 2.6, 2.15));
    frame.push(trackFoot(legL - 1.2, floor, 11));
    frame.push(trackFoot(legR + 1.2, floor, 11));
    /* short inner feet / cross */
    frame.push(tube(legL, floor - 4, legL + 5, floor - 2.6, 1.05));
    frame.push(tube(legR, floor - 4, legR - 5, floor - 2.6, 1.05));
    /* retention bar across the bay (drawn in the frame pass, in front of the carrier as a light overlay) */
    var barY = floor - Math.min(bayH * 0.32, 9 * px);
    frame.push('<path d="M' + (cx - bayW / 2 + 1) + ' ' + (barY + 0.6) +
      ' Q' + cx + ' ' + (barY - 2.2) + ' ' + (cx + bayW / 2 - 1) + ' ' + (barY + 0.6) +
      '" fill="none" stroke="' + INK + '" stroke-width="1.35" stroke-linecap="round"/>');

    return { svg: body.join(""), frame: frame.join(""), cx: cx, half: half, panU: panU, cushion: cushion };
  }

  /* ---------- IATA crate ---------- */
  function crateSide(x, y, w, h, ink) {
    ink = ink || INK;
    var mid = y + h * 0.52;
    var r = 2.2;
    var out = [];
    out.push('<path d="M' + x + ' ' + mid + ' V' + (y + h - r) +
      ' Q' + x + ' ' + (y + h) + ' ' + (x + r) + ' ' + (y + h) +
      ' H' + (x + w - r) +
      ' Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w) + ' ' + (y + h - r) +
      ' V' + mid + ' Z" fill="' + FILL + '" stroke="' + ink + '" stroke-width="1.3"/>');
    out.push('<path d="M' + x + ' ' + mid + ' V' + (y + r + 3) +
      ' Q' + x + ' ' + y + ' ' + (x + r + 4) + ' ' + y +
      ' H' + (x + w - r - 4) +
      ' Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r + 3) +
      ' V' + mid + ' Z" fill="' + FILL + '" stroke="' + ink + '" stroke-width="1.3"/>');
    /* bolted perimeter flange */
    out.push('<rect x="' + (x - 1.6) + '" y="' + (mid - 2.4) + '" width="' + (w + 3.2) + '" height="4.8"' +
      ' fill="' + FILL + '" stroke="' + ink + '" stroke-width="1.05"/>');
    var i, nBolts = Math.max(5, Math.round(w / 14));
    for (i = 0; i < nBolts; i++) {
      var bx = x + 4 + i * ((w - 8) / Math.max(1, nBolts - 1));
      out.push(bolt(bx, mid, 1.1));
    }
    var lv = 5, lx = x + w * 0.16, ly = y + h * 0.16, lw = w * 0.68, gap = lw / lv;
    for (i = 0; i < lv; i++) {
      out.push('<rect x="' + (lx + i * gap) + '" y="' + ly + '" width="' + Math.max(2.2, gap * 0.55) +
        '" height="' + (h * 0.22) + '" rx="0.7" fill="' + PAPER + '" stroke="' + ink + '" stroke-width="0.65"/>');
    }
    var midX = x + w / 2;
    out.push('<path d="M' + (midX - w * 0.16) + ' ' + (y + 1) +
      ' C' + (midX - w * 0.16) + ' ' + (y - 6.5) + ' ' + (midX + w * 0.16) + ' ' + (y - 6.5) +
      ' ' + (midX + w * 0.16) + ' ' + (y + 1) +
      '" fill="none" stroke="' + ink + '" stroke-width="1.25" stroke-linecap="round"/>');
    out.push('<rect x="' + (x - 0.6) + '" y="' + (y + h - 3.2) + '" width="' + (w + 1.2) + '" height="3.2" rx="0.5"' +
      ' fill="' + FILL + '" stroke="' + ink + '" stroke-width="0.8"/>');
    return out.join("");
  }

  function crateFront(x, y, w, h, ink) {
    ink = ink || INK;
    var mid = y + h * 0.52;
    var r = 2.2;
    var out = [];
    out.push('<path d="M' + x + ' ' + mid + ' V' + (y + h - r) +
      ' Q' + x + ' ' + (y + h) + ' ' + (x + r) + ' ' + (y + h) +
      ' H' + (x + w - r) + ' Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w) + ' ' + (y + h - r) +
      ' V' + mid + ' Z" fill="' + FILL + '" stroke="' + ink + '" stroke-width="1.3"/>');
    out.push('<path d="M' + x + ' ' + mid + ' V' + (y + r + 3) +
      ' Q' + x + ' ' + y + ' ' + (x + r + 3) + ' ' + y +
      ' H' + (x + w - r - 3) + ' Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r + 3) +
      ' V' + mid + ' Z" fill="' + FILL + '" stroke="' + ink + '" stroke-width="1.3"/>');
    out.push('<rect x="' + (x - 1.6) + '" y="' + (mid - 2.4) + '" width="' + (w + 3.2) + '" height="4.8"' +
      ' fill="' + FILL + '" stroke="' + ink + '" stroke-width="1.05"/>');
    out.push(bolt(x - 0.2, mid, 1.1) + bolt(x + w + 0.2, mid, 1.1));
    var dx = x + w * 0.14, dy = y + h * 0.12, dw = w * 0.72, dh = h * 0.74;
    out.push('<rect x="' + dx + '" y="' + dy + '" width="' + dw + '" height="' + dh +
      '" rx="1.2" fill="' + PAPER + '" stroke="' + ink + '" stroke-width="1.05"/>');
    var i, vg = 5, hg = 4;
    for (i = 1; i < vg; i++) {
      var vx = dx + i * dw / vg;
      out.push('<line x1="' + vx + '" y1="' + (dy + 1.5) + '" x2="' + vx + '" y2="' + (dy + dh - 1.5) +
        '" stroke="' + ink + '" stroke-width="0.8"/>');
    }
    for (i = 1; i < hg; i++) {
      var hy = dy + i * dh / hg;
      out.push('<line x1="' + (dx + 1.5) + '" y1="' + hy + '" x2="' + (dx + dw - 1.5) + '" y2="' + hy +
        '" stroke="' + SEC + '" stroke-width="0.6"/>');
    }
    out.push('<rect x="' + (dx - 2.3) + '" y="' + (dy + dh * 0.18) + '" width="2.6" height="4.2" rx="0.4"' +
      ' fill="' + FILL + '" stroke="' + ink + '" stroke-width="0.6"/>');
    out.push('<rect x="' + (dx - 2.3) + '" y="' + (dy + dh * 0.68) + '" width="2.6" height="4.2" rx="0.4"' +
      ' fill="' + FILL + '" stroke="' + ink + '" stroke-width="0.6"/>');
    out.push('<rect x="' + (dx + dw - 0.3) + '" y="' + (dy + dh * 0.42) + '" width="3.6" height="7" rx="0.6"' +
      ' fill="' + FILL + '" stroke="' + ink + '" stroke-width="0.8"/>');
    out.push('<circle cx="' + (dx + dw + 1.5) + '" cy="' + (dy + dh * 0.42 + 3.5) + '" r="1.15" fill="' + PAPER + '" stroke="' + ink + '" stroke-width="0.6"/>');
    var midX = x + w / 2;
    out.push('<path d="M' + (midX - w * 0.16) + ' ' + (y + 1) +
      ' C' + (midX - w * 0.16) + ' ' + (y - 6.2) + ' ' + (midX + w * 0.16) + ' ' + (y - 6.2) +
      ' ' + (midX + w * 0.16) + ' ' + (y + 1) +
      '" fill="none" stroke="' + ink + '" stroke-width="1.25" stroke-linecap="round"/>');
    out.push('<rect x="' + (x - 0.6) + '" y="' + (y + h - 3.2) + '" width="' + (w + 1.2) + '" height="3.2" rx="0.5"' +
      ' fill="' + FILL + '" stroke="' + ink + '" stroke-width="0.8"/>');
    return out.join("");
  }

  /* ---------- cargo hold structures ---------- */
  function holdSide(x1, x2, floor, px, labels, boxes, t) {
    var ceil = floor - HOLD_H * px;
    var beam = 5.5 * px;
    var out = [];
    var keel = floor + 12;
    /* curved lower fuselage outer belly skin */
    out.push('<path d="M' + x1 + ' ' + (ceil + beam) +
      ' L' + x1 + ' ' + floor +
      ' Q' + ((x1 + x2) / 2) + ' ' + keel + ' ' + x2 + ' ' + floor +
      ' L' + x2 + ' ' + (ceil + beam) +
      '" fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.35"/>');
    /* inner skin / keel */
    out.push('<path d="M' + (x1 + 5) + ' ' + floor +
      ' Q' + ((x1 + x2) / 2) + ' ' + (keel - 5) + ' ' + (x2 - 5) + ' ' + floor +
      '" fill="none" stroke="' + SEC + '" stroke-width="0.75"/>');
    /* sub-floor keel spine */
    out.push('<line x1="' + ((x1 + x2) / 2) + '" y1="' + floor + '" x2="' + ((x1 + x2) / 2) + '" y2="' + (keel - 6) +
      '" stroke="' + SEC + '" stroke-width="0.8"/>');

    /* cargo deck */
    out.push('<rect x="' + x1 + '" y="' + (floor - 3.6) + '" width="' + (x2 - x1) + '" height="3.6"' +
      ' fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.05"/>');
    /* tie-down rail + lock fittings */
    var r1 = floor - 3.6, i;
    out.push('<line x1="' + (x1 + 4) + '" y1="' + (r1 + 1.2) + '" x2="' + (x2 - 4) + '" y2="' + (r1 + 1.2) +
      '" stroke="' + INK + '" stroke-width="1.2"/>');
    var nLock = 5;
    for (i = 0; i < nLock; i++) {
      var lx = x1 + 10 + i * ((x2 - x1 - 20) / (nLock - 1));
      out.push('<rect x="' + (lx - 2.1) + '" y="' + (r1 - 1.2) + '" width="4.2" height="3.4" rx="0.3"' +
        ' fill="' + FILL + '" stroke="' + INK + '" stroke-width="0.6"/>');
      out.push(bolt(lx, r1 + 0.5, 0.85));
    }

    /* vertical fuselage structural frames + cross-bracing under the deck */
    var nFr = 4;
    for (i = 0; i < nFr; i++) {
      var fx = x1 + 8 + i * ((x2 - x1 - 16) / (nFr - 1));
      out.push('<line x1="' + fx + '" y1="' + (ceil + beam) + '" x2="' + fx + '" y2="' + (floor - 3.6) +
        '" stroke="' + INK + '" stroke-width="0.9"/>');
      out.push('<line x1="' + (fx + 2.4) + '" y1="' + (ceil + beam) + '" x2="' + (fx + 2.4) + '" y2="' + (floor - 3.6) +
        '" stroke="' + SEC + '" stroke-width="0.5"/>');
      /* frame continues into the belly */
      var bellyY = floor + 4 + Math.sin((fx - x1) / (x2 - x1) * Math.PI) * 6;
      out.push('<line x1="' + fx + '" y1="' + floor + '" x2="' + fx + '" y2="' + bellyY +
        '" stroke="' + SEC + '" stroke-width="0.7"/>');
      if (i < nFr - 1) {
        var fx2 = x1 + 8 + (i + 1) * ((x2 - x1 - 16) / (nFr - 1));
        out.push('<line x1="' + fx + '" y1="' + (floor + 1) + '" x2="' + fx2 + '" y2="' + (floor + 7) +
          '" stroke="' + SEC + '" stroke-width="0.55"/>');
        out.push('<line x1="' + fx + '" y1="' + (floor + 7) + '" x2="' + fx2 + '" y2="' + (floor + 1) +
          '" stroke="' + SEC + '" stroke-width="0.55"/>');
      }
    }

    /* passenger cabin floor beam + longitudinal longerons */
    out.push('<rect x="' + x1 + '" y="' + (ceil - 1) + '" width="' + (x2 - x1) + '" height="' + beam +
      '" fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.15"/>');
    out.push('<line x1="' + (x1 + 2) + '" y1="' + (ceil + beam * 0.35) + '" x2="' + (x2 - 2) + '" y2="' + (ceil + beam * 0.35) +
      '" stroke="' + SEC + '" stroke-width="0.7"/>');
    out.push('<line x1="' + (x1 + 2) + '" y1="' + (ceil + beam * 0.7) + '" x2="' + (x2 - 2) + '" y2="' + (ceil + beam * 0.7) +
      '" stroke="' + SEC + '" stroke-width="0.55"/>');
    /* section hatching on the beam */
    out.push('<line x1="' + (x1 + 3) + '" y1="' + (ceil + beam - 1) + '" x2="' + (x1 + 11) + '" y2="' + (ceil + 1) +
      '" stroke="' + SEC + '" stroke-width="0.45"/>');
    out.push('<line x1="' + (x1 + 12) + '" y1="' + (ceil + beam - 1) + '" x2="' + (x1 + 20) + '" y2="' + (ceil + 1) +
      '" stroke="' + SEC + '" stroke-width="0.45"/>');

    var cf = tr(t, ("compare.ui.cabinFloor")), hc = tr(t, ("compare.ui.holdCeiling"));
    if (tw(cf, 7.4) + 8 < (x2 - x1)) {
      var beamTop = ceil - 1;
      var p = placeText(boxes, (x1 + x2) / 2, beamTop - 7, cf, 7.4, "middle", "alphabetic", 1);
      out.push(labelHalo(p, cf, 7.4, INK2, 600));
    }
    if (tw(hc, 7.4) + 8 < (x2 - x1) && ceil + beam + 9 < floor - 20) {
      var p2 = placeText(boxes, x1 + 6, ceil + beam + 8, hc, 7.4, "start", "alphabetic", 1);
      out.push(labelHalo(p2, hc, 7.4, INK2, 500));
    }
    return out.join("");
  }

  function holdFront(cx, yTop, yFloor, halfW, px) {
    var left = cx - halfW, right = cx + halfW;
    var keel = yFloor + 10 * px;
    var out = [];
    /* double-walled outer fuselage skin */
    out.push('<path d="M' + left + ' ' + yTop +
      ' C' + left + ' ' + (yTop + (keel - yTop) * 0.55) + ' ' + (cx - halfW * 0.72) + ' ' + keel +
      ' ' + cx + ' ' + keel +
      ' C' + (cx + halfW * 0.72) + ' ' + keel + ' ' + right + ' ' + (yTop + (keel - yTop) * 0.55) +
      ' ' + right + ' ' + yTop +
      '" fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.4"/>');
    /* structural frame ring, inset */
    var inset = 5.5;
    out.push('<path d="M' + (left + inset) + ' ' + yTop +
      ' C' + (left + inset) + ' ' + (yTop + (keel - yTop) * 0.55) + ' ' + (cx - halfW * 0.7) + ' ' + (keel - 5) +
      ' ' + cx + ' ' + (keel - 5) +
      ' C' + (cx + halfW * 0.7) + ' ' + (keel - 5) + ' ' + (right - inset) + ' ' + (yTop + (keel - yTop) * 0.55) +
      ' ' + (right - inset) + ' ' + yTop +
      '" fill="none" stroke="' + INK + '" stroke-width="0.9"/>');
    /* radial web frames / gussets (kept clear of the crate bay) */
    var i, angs = [-70, -48, -28, 28, 48, 70];
    for (i = 0; i < angs.length; i++) {
      var a = angs[i] * Math.PI / 180;
      var x0 = cx + Math.sin(a) * (halfW * 0.42);
      var y0 = yFloor - 6 + (1 - Math.cos(a)) * 4;
      var x1 = cx + Math.sin(a) * (halfW - 3);
      var y1 = yTop + (keel - yTop) * (0.35 + 0.55 * Math.abs(Math.sin(a)));
      /* clip visually: only draw the segment near the skin, not through mid-bay */
      var xm = cx + Math.sin(a) * (halfW * 0.62);
      var ym = yTop + (keel - yTop) * (0.28 + 0.5 * Math.abs(Math.sin(a)));
      out.push('<line x1="' + xm + '" y1="' + ym + '" x2="' + x1 + '" y2="' + y1 +
        '" stroke="' + SEC + '" stroke-width="0.7"/>');
    }
    /* pressurized bulkhead side walls */
    out.push('<line x1="' + (left + 3) + '" y1="' + (yTop + 2) + '" x2="' + (left + 3) + '" y2="' + (yFloor - 4) +
      '" stroke="' + SEC + '" stroke-width="0.7"/>');
    out.push('<line x1="' + (right - 3) + '" y1="' + (yTop + 2) + '" x2="' + (right - 3) + '" y2="' + (yFloor - 4) +
      '" stroke="' + SEC + '" stroke-width="0.7"/>');

    /* passenger cabin floor truss beam */
    var bh = 5.2 * px;
    out.push('<rect x="' + (left + 2) + '" y="' + yTop + '" width="' + (right - left - 4) + '" height="' + bh +
      '" fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.15"/>');
    var t, nTr = 6;
    for (t = 0; t < nTr; t++) {
      var tx = left + 8 + t * ((right - left - 16) / (nTr - 1));
      var tx2 = left + 8 + Math.min(t + 1, nTr - 1) * ((right - left - 16) / (nTr - 1));
      out.push('<line x1="' + tx + '" y1="' + yTop + '" x2="' + tx2 + '" y2="' + (yTop + bh) +
        '" stroke="' + SEC + '" stroke-width="0.5"/>');
      out.push('<line x1="' + tx + '" y1="' + (yTop + bh) + '" x2="' + tx2 + '" y2="' + yTop +
        '" stroke="' + SEC + '" stroke-width="0.5"/>');
    }

    /* cargo floor + container lock rails */
    out.push('<rect x="' + (cx - halfW * 0.62) + '" y="' + (yFloor - 3.2) + '" width="' + (halfW * 1.24) + '" height="3.2"' +
      ' fill="' + FILL + '" stroke="' + INK + '" stroke-width="1.0"/>');
    [-0.42, -0.18, 0.18, 0.42].forEach(function (k) {
      var rx = cx + halfW * k;
      out.push('<rect x="' + (rx - 1.6) + '" y="' + (yFloor - 4.6) + '" width="3.2" height="2.6" rx="0.3"' +
        ' fill="' + FILL + '" stroke="' + INK + '" stroke-width="0.55"/>');
    });

    /* central keel + diagonal structural struts */
    out.push('<line x1="' + cx + '" y1="' + yFloor + '" x2="' + cx + '" y2="' + (keel - 4) +
      '" stroke="' + INK + '" stroke-width="1.15"/>');
    out.push('<line x1="' + cx + '" y1="' + (keel - 4) + '" x2="' + (cx - halfW * 0.38) + '" y2="' + yFloor +
      '" stroke="' + SEC + '" stroke-width="0.8"/>');
    out.push('<line x1="' + cx + '" y1="' + (keel - 4) + '" x2="' + (cx + halfW * 0.38) + '" y2="' + yFloor +
      '" stroke="' + SEC + '" stroke-width="0.8"/>');
    return out.join("");
  }

  /* ---------- pane titles ---------- */
  function paneTitle(boxes, x, y, maxW, label) {
    var fs = 9.4;
    if (tw(label, fs) > maxW - 6) fs = 8.0;
    if (tw(label, fs) > maxW - 6) fs = 6.8;
    var p = placeText(boxes, x, y, label, fs, "start", "alphabetic", 1);
    return textEl(p, label, fs, INK, 700);
  }

  /* ---------- main draw ---------- */
  function draw(airline, fit, sc, opt) {
    opt = opt || {};
    var t = opt.t || function (k) { return k; };
    var fmt = opt.fmt || function (n) { return String(n); };
    var fmtDelta = opt.fmtDelta || function (n, u) { return "+" + n + " " + u; };
    var unit = opt.unit || "cm";
    var fromCm = opt.fromCm || function (cm, u) { return u === "in" ? cm / 2.54 : cm; };
    var px = (sc && sc.px) || 1.4;
    var id = uid("bp");
    var boxes = [];
    var parts = ['<svg viewBox="0 0 ' + VB_W + ' ' + VB_H + '" role="img" aria-label="' +
      esc((airline && airline.short || "") + " " + tr(t, ("compare.ui.diagram"))) + '">'];
    parts.push(paper(id));

    var isCargo = !!(airline && airline.cabin === "no") || (fit && fit.status === "nocabin");

    if (isCargo) {
      parts.push(drawCargo(id, px, boxes, t, airline));
    } else {
      parts.push(drawCabin(id, px, airline, fit, unit, fmt, fmtDelta, fromCm, boxes, t));
    }

    parts.push("</svg>");
    return parts.join("");
  }

  function drawCabin(id, px, airline, fit, unit, fmt, fmtDelta, fromCm, boxes, t) {
    var out = [];
    var box = (fit && fit.box) || null;
    /* Typical construction bay used only when the airline has no numeric envelope
       (varies / not listed) — never labeled as an official max. */
    var typL = 45, typW = 28, typH = 26;
    var hasEnv = !!(box && box.l && box.h);
    var envL = hasEnv ? box.l : typL;
    var envW = hasEnv ? box.w : typW;
    var envH = hasEnv ? box.h : typH;
    var user = fit && fit.Lcm && fit.Hcm;
    var uL = user ? fit.Lcm : null, uW = user ? fit.Wcm : null, uH = user ? fit.Hcm : null;
    var bad = fit && fit.status === "bad";
    var ok = fit && (fit.status === "ok" || fit.status === "amber");
    var varies = !hasEnv || (airline && (airline.size_mode === "varies" || airline.size_mode === "recommended" || airline.size_mode === "partial" || airline.size_mode === "check" || airline.size_mode === "none"));

    /* --- SIDE geometry --- */
    var leftInner = LEFT_X + 46; /* room for end-anchored H labels such as "9.4 in" / "28 cm" */
    var bayW = envL * px, bayH = envH * px;
    var bayX = leftInner + SEAT_LIP * px;
    /* keep the seat (+ aft backrest) inside the left pane, then ease it toward center */
    var aftNeed = SEAT_AFT * px + 16;
    var maxBayRight = LEFT_X + LEFT_W - 8 - aftNeed;
    if (bayX + bayW > maxBayRight) bayX = Math.max(leftInner, maxBayRight - bayW);
    var slack = maxBayRight - (bayX + bayW);
    if (slack > 10) bayX += slack * 0.42;

    out.push(paneTitle(boxes, LEFT_X + 8, TITLE_Y, LEFT_W - 12, tr(t, ("compare.ui.sideSection"))));
    if (varies && !hasEnv) {
      var vn = tr(t, ("compare.ui.variesNote"));
      var vp = placeText(boxes, LEFT_X + 8, TITLE_Y + 10, vn, 7.2, "start", "alphabetic", 1);
      out.push(textEl(vp, vn, 7.2, GOLD, 600));
    } else if (airline && airline.size_mode === "recommended") {
      var rn = tr(t, ("compare.ui.recommendedNote"));
      if (tw(rn, 7.0) < LEFT_W - 10) {
        var rp = placeText(boxes, LEFT_X + 8, TITLE_Y + 10, rn, 7.0, "start", "alphabetic", 1);
        out.push(textEl(rp, rn, 7.0, GOLD, 500));
      }
    } else if (airline && airline.size_mode === "varies") {
      var vn2 = tr(t, ("compare.ui.variesNote"));
      var vp2 = placeText(boxes, LEFT_X + 8, TITLE_Y + 10, vn2, 7.2, "start", "alphabetic", 1);
      out.push(textEl(vp2, vn2, 7.2, GOLD, 600));
    }

    out.push(floorDatum(LEFT_X + 8, LEFT_X + LEFT_W - 6, FLOOR, id));
    var sideSeat = seatSide(bayX, FLOOR, bayW, bayH, px);
    out.push(sideSeat.body);

    /* gold dashed regulatory envelope UNDER the seat pan */
    if (hasEnv) {
      out.push('<rect x="' + bayX + '" y="' + (FLOOR - bayH) + '" width="' + bayW + '" height="' + bayH +
        '" fill="none" stroke="' + GOLD + '" stroke-width="1.35" stroke-dasharray="5 3"/>');
    }

    /* carrier under the seat, flush with the FRONT (left) of the bay; overflow runs aft (right) and/or up */
    var ovParts = [];
    var callouts = [];
    if (uL && uH) {
      var cW = uL * px, cH = uH * px;
      var cX = bayX, cY = FLOOR - cH;
      var carrierBad = bad && fit.dims && fit.dims.fails && fit.dims.fails.some(function (f) { return f.axis === "L" || f.axis === "H"; });
      out.push(carrierSide(cX, cY, cW, cH, id, carrierBad || (bad && !ok)));
      if (bad && hasEnv) {
        if (cH > bayH + 0.4) {
          ovParts.push({ x: cX, y: cY, w: Math.min(cW, bayW), h: cH - bayH });
        }
        if (cW > bayW + 0.4) {
          ovParts.push({ x: bayX + bayW, y: Math.max(cY, FLOOR - bayH), w: cW - bayW, h: Math.min(cH, bayH) });
        }
        /* corner if both overflow */
        if (cH > bayH + 0.4 && cW > bayW + 0.4) {
          ovParts.push({ x: bayX + bayW, y: cY, w: cW - bayW, h: cH - bayH });
        }
        out.push(overflowHatch(id, ovParts));
        (fit.dims && fit.dims.fails || []).forEach(function (f) {
          if (f.axis === "H") {
            callouts.push({ x: cX + Math.min(cW, bayW) + 4, y: cY + 8, s: fmtDelta(f.over, f.unit), axis: "H" });
          }
          if (f.axis === "L") {
            callouts.push({ x: bayX + bayW + (cW - bayW) + 2, y: FLOOR - Math.min(cH, bayH) / 2, s: fmtDelta(f.over, f.unit), axis: "L" });
          }
        });
      }
    }

    out.push(sideSeat.frame);

    /* L / H dimension lines */
    var labL = (hasEnv ? fmt(fromCm(envL, unit)) : "") + (hasEnv ? " " + unit : "");
    var labH = (hasEnv ? fmt(fromCm(envH, unit)) : "") + (hasEnv ? " " + unit : "");
    if (hasEnv) {
      out.push(ext(bayX, FLOOR, bayX, DIM_Y - 8, INK3));
      out.push(ext(bayX + bayW, FLOOR, bayX + bayW, DIM_Y - 8, INK3));
      out.push(dimLine(bayX, DIM_Y - 8, bayX + bayW, DIM_Y - 8, labL, boxes, { below: true, fs: 8.4 }));
      var hx = Math.max(LEFT_X + 36, bayX - 14);
      out.push(ext(hx, FLOOR, hx, FLOOR - bayH, INK3));
      out.push(dimLine(hx, FLOOR, hx, FLOOR - bayH, labH, boxes, { align: "left", fs: 8.4 }));
    }

    /* --- FRONT geometry --- */
    out.push(paneTitle(boxes, RIGHT_X + 4, TITLE_Y, RIGHT_W - 6, tr(t, ("compare.ui.frontSection"))));
    out.push(floorDatum(RIGHT_X + 2, RIGHT_X + RIGHT_W - 2, FLOOR, id));
    var cx = RIGHT_X + RIGHT_W / 2;
    var front = seatFront(cx, FLOOR, envW * px, envH * px, px);
    out.push(front.svg);
    var envWf = envW * px, envHf = envH * px;
    var envXf = cx - envWf / 2, envYf = FLOOR - envHf;
    if (hasEnv) {
      out.push('<rect x="' + envXf + '" y="' + envYf + '" width="' + envWf + '" height="' + envHf +
        '" fill="none" stroke="' + GOLD + '" stroke-width="1.35" stroke-dasharray="5 3"/>');
    }
    if (uW && uH) {
      var fw = uW * px, fh = uH * px;
      var fx = cx - fw / 2, fy = FLOOR - fh;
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
    out.push(front.frame);
    if (hasEnv) {
      out.push(ext(envXf, FLOOR, envXf, DIM_Y - 8, INK3));
      out.push(ext(envXf + envWf, FLOOR, envXf + envWf, DIM_Y - 8, INK3));
      var labW = fmt(fromCm(envW, unit)) + " " + unit;
      out.push(dimLine(envXf, DIM_Y - 8, envXf + envWf, DIM_Y - 8, labW, boxes, { below: true, fs: 8.4 }));
      /* H to the right of the front bay, label outside the envelope so it never sits on the carrier */
      var fhx = envXf + envWf + 6;
      if (fhx + 28 > VB_W - 4) fhx = envXf - 6; /* fall back to the left if the pane is tight */
      out.push(ext(fhx, FLOOR, fhx, FLOOR - envHf, INK3));
      out.push(dimLine(fhx, FLOOR, fhx, FLOOR - envHf, labH, boxes, { align: fhx > envXf ? "right" : "left", fs: 8.4 }));
    }

    /* overflow callouts last, in red */
    callouts.forEach(function (c) {
      var p = placeText(boxes, c.x, c.y, c.s, 8.4, "start", "alphabetic", 1.4);
      out.push(textEl(p, c.s, 8.4, BAD_S, 700));
    });
    return out.join("");
  }

  function drawCargo(id, px, boxes, t, airline) {
    var out = [];
    var cL = CRATE.l * px, cW = CRATE.w * px, cH = CRATE.h * px;

    /* SIDE SECTION · HOLD */
    out.push(paneTitle(boxes, LEFT_X + 8, TITLE_Y, LEFT_W - 12, tr(t, ("compare.ui.sideHold"))));
    var sx1 = LEFT_X + 10, sx2 = LEFT_X + LEFT_W - 8;
    out.push(holdSide(sx1, sx2, FLOOR, px, true, boxes, t));
    out.push(floorDatum(sx1, sx2, FLOOR, id));
    /* crate on the rails, slightly inset from the left frames */
    var cY = FLOOR - cH;
    var cX = (sx1 + sx2) / 2 - cL / 2;
    if (cX < sx1 + 36) cX = sx1 + 36; /* leave room for the H dim */
    if (cX + cL > sx2 - 10) cX = Math.max(sx1 + 36, sx2 - 10 - cL);
    out.push(crateSide(cX, cY, cL, cH, INK));
    /* dimension lines (unnumbered — illustrative fabrication geometry, not an airline limit) */
    out.push(ext(cX, FLOOR, cX, DIM_Y - 8, INK3));
    out.push(ext(cX + cL, FLOOR, cX + cL, DIM_Y - 8, INK3));
    out.push(dimLine(cX, DIM_Y - 8, cX + cL, DIM_Y - 8, "L", boxes, { below: true, fs: 8.2 }));
    var chx = Math.max(sx1 + 16, cX - 14);
    out.push(ext(chx, FLOOR, chx, cY, INK3));
    out.push(dimLine(chx, FLOOR, chx, cY, "H", boxes, { align: "left", fs: 8.2 }));

    /* FRONT SECTION · FUSELAGE */
    out.push(paneTitle(boxes, RIGHT_X + 4, TITLE_Y, RIGHT_W - 6, tr(t, ("compare.ui.frontFuselage"))));
    var cx = RIGHT_X + RIGHT_W / 2;
    var ceil = FLOOR - HOLD_H * px;
    var half = RIGHT_W / 2 - 4;
    out.push(holdFront(cx, ceil, FLOOR, half, px));
    var fx = cx - cW / 2, fy = FLOOR - cH;
    out.push(crateFront(fx, fy, cW, cH, INK));
    out.push(floorDatum(cx - half * 0.7, cx + half * 0.7, FLOOR, id));
    out.push(ext(fx, FLOOR, fx, DIM_Y - 8, INK3));
    out.push(ext(fx + cW, FLOOR, fx + cW, DIM_Y - 8, INK3));
    out.push(dimLine(fx, DIM_Y - 8, fx + cW, DIM_Y - 8, "W", boxes, { below: true, fs: 8.2 }));

    /* sober IATA stamp — title block, above the dim band on the right, clear of the crate */
    var stamp = tr(t, ("compare.ui.iataStamp"));
    var sfs = tw(stamp, 7.4) > RIGHT_W - 8 ? 6.2 : 7.4;
    /* place in the hold air above the crate, or just under the cabin beam if needed */
    var sy = Math.min(fy - 10, ceil + 22 * px);
    if (sy < ceil + 10) sy = fy - 10;
    var p = placeText(boxes, cx, Math.max(TITLE_Y + 12, sy), stamp, sfs, "middle", "alphabetic", 2);
    var bw = tw(stamp, sfs) + 8, bh = sfs + 6;
    out.push('<rect x="' + (p.x - bw / 2) + '" y="' + (p.y - sfs - 2) + '" width="' + bw + '" height="' + bh +
      '" fill="#072448" fill-opacity="0.94" stroke="' + INK2 + '" stroke-width="0.7"/>');
    out.push(textEl(p, stamp, sfs, INK, 700));

    var cf = tr(t, ("compare.ui.cabinFloor"));
    if (tw(cf, 7.0) < RIGHT_W - 8) {
      var p2 = placeText(boxes, cx, ceil - 7, cf, 7.0, "middle", "alphabetic", 1);
      out.push(labelHalo(p2, cf, 7.0, INK2, 600));
    }
    return out.join("");
  }

  draw.scale = computeScale;
  draw.VB = { w: VB_W, h: VB_H };
  win.PPC_COMPARE_DRAW = draw;
})(window);
