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
  var INK = "#1e2a3a", INK2 = "#3d4f66", INK3 = "#6a7a8c";
  var GOLD = "#c28e1e";
  var FIT_F = "rgba(22,163,74,0.16)", FIT_S = "#15803d";
  var BAD_F = "rgba(220,38,38,0.13)", BAD_S = "#b91c1c";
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
      '" height="' + h.toFixed(2) + '" rx="1.2" fill="#f8fafd" fill-opacity="0.96"/>' +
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
      '" stroke="' + (ink || INK) + '" stroke-width="0.8" stroke-linecap="square"/>';
  }

  /* Horizontal or vertical architectural dimension, with 45° ticks and a label that we try to keep clear. */
  function dimLine(x1, y1, x2, y2, label, boxes, opt) {
    opt = opt || {};
    var ink = opt.ink || INK2;
    var fs = opt.fs || 8.6;
    var out = [];
    var horiz = Math.abs(y2 - y1) < 0.6;
    out.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
      '" stroke="' + ink + '" stroke-width="0.8"/>');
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
    var i, j, hit, dx, dy;
    for (i = 0; i < 10; i++) {
      hit = null;
      for (j = 0; j < boxes.length; j++) {
        var o = boxes[j];
        if (box.l < o.r && box.r > o.l && box.t < o.b && box.b > o.t) { hit = o; break; }
      }
      if (!hit) break;
      /* Nudge: prefer down, then up, then sideways, staying inside the sheet. */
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

  function paper(id) {
    var gid = id + "-g", g5 = id + "-g5", g25 = id + "-g25";
    return (
      '<defs>' +
        '<pattern id="' + g5 + '" width="5" height="5" patternUnits="userSpaceOnUse">' +
          '<path d="M5 0 H0 V5" fill="none" stroke="#1e3a5f" stroke-width="0.25" opacity="0.045"/>' +
        "</pattern>" +
        '<pattern id="' + g25 + '" width="25" height="25" patternUnits="userSpaceOnUse">' +
          '<path d="M25 0 H0 V25" fill="none" stroke="#1e3a5f" stroke-width="0.4" opacity="0.085"/>' +
        "</pattern>" +
        '<pattern id="' + id + '-mesh" width="3.2" height="3.2" patternUnits="userSpaceOnUse">' +
          '<path d="M0 3.2 L3.2 0 M-0.6 0.6 L0.6 -0.6 M2.6 3.8 L3.8 2.6" fill="none" stroke="#4a5d70" stroke-width="0.35"/>' +
        "</pattern>" +
        '<pattern id="' + id + '-hatch" width="5.5" height="5.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
          '<line x1="0" y1="0" x2="0" y2="5.5" stroke="#b91c1c" stroke-width="1.05"/>' +
        "</pattern>" +
        '<pattern id="' + id + '-tick" width="3" height="4" patternUnits="userSpaceOnUse">' +
          '<line x1="0" y1="0" x2="0" y2="3.2" stroke="#6a7a8c" stroke-width="0.45"/>' +
        "</pattern>" +
      "</defs>" +
      '<rect width="' + VB_W + '" height="' + VB_H + '" fill="#f8fafd"/>' +
      '<rect width="' + VB_W + '" height="' + VB_H + '" fill="url(#' + g5 + ')"/>' +
      '<rect width="' + VB_W + '" height="' + VB_H + '" fill="url(#' + g25 + ')"/>' +
      '<rect x="0.6" y="0.6" width="' + (VB_W - 1.2) + '" height="' + (VB_H - 1.2) +
        '" fill="none" stroke="#8a9aaa" stroke-width="0.8"/>' +
      /* vertical divider between the two technical views */
      '<line x1="' + (RIGHT_X - 5) + '" y1="8" x2="' + (RIGHT_X - 5) + '" y2="' + (VB_H - 8) +
        '" stroke="#9aa8b8" stroke-width="0.6" stroke-dasharray="1.6 1.8"/>'
    );
  }

  function floorDatum(x1, x2, floor, id) {
    var y = floor;
    return (
      '<line x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y +
        '" stroke="' + INK + '" stroke-width="1.15"/>' +
      '<line x1="' + x1 + '" y1="' + (y + 2.1) + '" x2="' + x2 + '" y2="' + (y + 2.1) +
        '" stroke="' + INK + '" stroke-width="0.45"/>' +
      '<rect x="' + x1 + '" y="' + (y + 2.3) + '" width="' + (x2 - x1) +
        '" height="3.2" fill="url(#' + id + '-tick)"/>'
    );
  }

  /* ---------- soft carrier (side + front) ---------- */
  function carrierSide(x, y, w, h, id, bad) {
    var r = Math.min(5.5, w * 0.12, h * 0.18);
    var fill = bad ? BAD_F : FIT_F, stroke = bad ? BAD_S : FIT_S;
    var mesh = "url(#" + id + "-mesh)";
    var zx = x + w * 0.12, zy = y + 2.2, zw = w * 0.76;
    var wx = x + w * 0.16, wy = y + h * 0.28, ww = w * 0.52, wh = h * 0.46;
    var wr = Math.min(3, ww * 0.15);
    var hx1 = x + w * 0.30, hx2 = x + w * 0.70, hy = y + 0.6;
    return (
      /* body */
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h +
        '" rx="' + r + '" ry="' + r + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.15"/>' +
      /* piping */
      '<rect x="' + (x + 1.3) + '" y="' + (y + 1.3) + '" width="' + (w - 2.6) + '" height="' + (h - 2.6) +
        '" rx="' + Math.max(1, r - 1.2) + '" fill="none" stroke="' + stroke + '" stroke-width="0.4" opacity="0.7"/>' +
      /* bottom pad */
      '<path d="M' + (x + r * 0.4) + ' ' + (y + h - 3.2) + ' H' + (x + w - r * 0.4) +
        ' Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w - r) + ' ' + (y + h) +
        ' H' + (x + r) + ' Q' + x + ' ' + (y + h) + ' ' + (x + r * 0.4) + ' ' + (y + h - 3.2) + ' Z"' +
        ' fill="' + (bad ? "rgba(185,28,28,0.12)" : "rgba(21,128,61,0.12)") +
        '" stroke="' + stroke + '" stroke-width="0.45"/>' +
      /* mesh window */
      '<rect x="' + wx + '" y="' + wy + '" width="' + ww + '" height="' + wh +
        '" rx="' + wr + '" fill="' + mesh + '" stroke="' + stroke + '" stroke-width="0.7"/>' +
      /* zipper track + pull */
      '<path d="M' + zx + ' ' + zy + ' Q' + (x + w * 0.5) + ' ' + (y + 0.4) + ' ' + (zx + zw) + ' ' + zy +
        '" fill="none" stroke="' + stroke + '" stroke-width="0.7" stroke-linecap="round"/>' +
      '<circle cx="' + (zx + zw) + '" cy="' + zy + '" r="1.15" fill="' + stroke + '"/>' +
      '<line x1="' + (zx + zw) + '" y1="' + zy + '" x2="' + (zx + zw + 3.4) + '" y2="' + (zy + 3.2) +
        '" stroke="' + stroke + '" stroke-width="0.7" stroke-linecap="round"/>' +
      /* folded handles */
      '<path d="M' + hx1 + ' ' + hy + ' C' + hx1 + ' ' + (hy - 6.5) + ' ' + (hx1 + w * 0.12) + ' ' + (hy - 7.2) +
        ' ' + (x + w * 0.5) + ' ' + (hy - 7.2) + ' C' + (hx2 - w * 0.12) + ' ' + (hy - 7.2) + ' ' + hx2 + ' ' + (hy - 6.5) +
        ' ' + hx2 + ' ' + hy + '" fill="none" stroke="' + stroke + '" stroke-width="1.05" stroke-linecap="round"/>' +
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
      /* arched body: straight sides, arched top */
      '<path d="M' + x + ' ' + (y + h - 2) +
        ' Q' + x + ' ' + (y + h) + ' ' + (x + r * 0.6) + ' ' + (y + h) +
        ' H' + (x + w - r * 0.6) +
        ' Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w) + ' ' + (y + h - 2) +
        ' V' + (y + r + 4) +
        ' Q' + (x + w) + ' ' + y + ' ' + mid + ' ' + y +
        ' Q' + x + ' ' + y + ' ' + x + ' ' + (y + r + 4) + ' Z"' +
        ' fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.15"/>' +
      /* mesh door */
      '<path d="M' + dx + ' ' + (dy + dh) + ' H' + (dx + dw) + ' V' + (dy + 6) +
        ' Q' + mid + ' ' + (dy - 1) + ' ' + dx + ' ' + (dy + 6) + ' Z"' +
        ' fill="' + mesh + '" stroke="' + stroke + '" stroke-width="0.7"/>' +
      /* U-zipper around the door */
      '<path d="M' + (dx - 1.2) + ' ' + (dy + dh) + ' V' + (dy + 6.5) +
        ' Q' + mid + ' ' + (dy - 2.4) + ' ' + (dx + dw + 1.2) + ' ' + (dy + 6.5) +
        ' V' + (dy + dh) + '" fill="none" stroke="' + stroke + '" stroke-width="0.7"/>' +
      '<circle cx="' + mid + '" cy="' + (dy + dh) + '" r="1.15" fill="' + stroke + '"/>' +
      /* top handle */
      '<path d="M' + (mid - w * 0.18) + ' ' + (y + 1.2) +
        ' C' + (mid - w * 0.18) + ' ' + (y - 5.8) + ' ' + (mid + w * 0.18) + ' ' + (y - 5.8) +
        ' ' + (mid + w * 0.18) + ' ' + (y + 1.2) + '" fill="none" stroke="' + stroke +
        '" stroke-width="1.05" stroke-linecap="round"/>'
    );
  }

  function overflowHatch(id, parts /* array of rects {x,y,w,h} */) {
    if (!parts || !parts.length) return "";
    var d = parts.filter(function (p) { return p.w > 0.4 && p.h > 0.4; }).map(function (p) {
      return '<rect x="' + p.x + '" y="' + p.y + '" width="' + p.w + '" height="' + p.h +
        '" fill="url(#' + id + '-hatch)" stroke="' + BAD_S + '" stroke-width="0.5"/>';
    }).join("");
    return d;
  }

  /* ---------- economy seat, SIDE elevation (faces left; passenger is to the right) ---------- */
  function seatSide(bayX, floor, bayW, bayH, px) {
    var panU = floor - bayH;                 /* underside of seat pan = top of regulatory bay */
    var th = PAN_TH * px;
    var cushion = panU - th;
    var lip = SEAT_LIP * px;
    var aft = SEAT_AFT * px;
    var front = bayX - lip;
    var rear = bayX + bayW + 2;
    var ink = INK, shell = "#d5dbe3", uph = "#eceff3", metal = "#8b97a4", metalS = "#4e5966";

    /* backrest: from rear of cushion, reclined 12°, 68 cm tall */
    var vK = seatLift(px, panU, 62 + 14 * 0.15, 6);
    var brH = 62 * px * vK, brLean = Math.tan(12 * Math.PI / 180) * brH;
    var brTopX = rear + 4 + brLean, brTopY = cushion - brH;
    var hrH = 14 * px * vK;
    var hrTopY = brTopY - hrH * 0.15;
    /* headrest top slightly aft */
    var hrAft = brTopX + 3.5, hrFwd = brTopX - 11 * px;

    var out = [];
    /* rear molded shell (drawn first) */
    out.push('<path d="M' + rear + ' ' + (cushion + 2) +
      ' L' + (rear + 7) + ' ' + (cushion + 2) +
      ' Q' + (rear + 11) + ' ' + (cushion - 8) + ' ' + (brTopX + 6) + ' ' + (brTopY + 8) +
      ' L' + (hrAft + 2) + ' ' + (hrTopY + 2) +
      ' Q' + (hrAft + 1) + ' ' + (hrTopY - 2) + ' ' + (hrAft - 6) + ' ' + (hrTopY - 3) +
      ' L' + (hrFwd + 2) + ' ' + (hrTopY - 2) +
      ' Q' + (hrFwd - 1) + ' ' + (hrTopY + 6) + ' ' + (brTopX - 8) + ' ' + (brTopY + 10) +
      ' L' + (rear - 1) + ' ' + (cushion + 1) + ' Z"' +
      ' fill="' + shell + '" stroke="' + ink + '" stroke-width="1.05" stroke-linejoin="round"/>');

    /* upholstery face of backrest + lumbar curve */
    out.push('<path d="M' + (rear - 1) + ' ' + (cushion + 1) +
      ' C' + (rear - 6) + ' ' + (cushion - 14 * px) + ' ' + (rear - 3) + ' ' + (cushion - 28 * px) +
      ' ' + (brTopX - 10) + ' ' + (brTopY + 10) +
      ' L' + (brTopX - 7) + ' ' + (brTopY + 6) +
      ' C' + (rear + 2) + ' ' + (cushion - 26 * px) + ' ' + (rear + 1) + ' ' + (cushion - 8) +
      ' ' + (rear + 3) + ' ' + (cushion + 1) + ' Z"' +
      ' fill="' + uph + '" stroke="' + ink + '" stroke-width="0.85" stroke-linejoin="round"/>');
    /* lumbar seam */
    out.push('<path d="M' + (rear - 3.5) + ' ' + (cushion - 16 * px) +
      ' C' + (rear + 1) + ' ' + (cushion - 20 * px) + ' ' + (rear + 2) + ' ' + (cushion - 12 * px) +
      ' ' + (rear + 0.5) + ' ' + (cushion - 8 * px) +
      '" fill="none" stroke="' + ink + '" stroke-width="0.45"/>');

    /* headrest + side bolster */
    out.push('<path d="M' + (hrFwd + 1) + ' ' + (brTopY + 4) +
      ' Q' + (hrFwd - 2) + ' ' + (hrTopY + 4) + ' ' + (hrFwd + 3) + ' ' + (hrTopY - 2) +
      ' Q' + ((hrFwd + hrAft) / 2) + ' ' + (hrTopY - 6) + ' ' + (hrAft - 4) + ' ' + (hrTopY - 2) +
      ' Q' + (hrAft + 1) + ' ' + (hrTopY + 3) + ' ' + (hrAft - 1) + ' ' + (brTopY + 5) +
      ' Z"' +
      ' fill="' + uph + '" stroke="' + ink + '" stroke-width="1" stroke-linejoin="round"/>');
    /* headrest seam */
    out.push('<path d="M' + (hrFwd + 4) + ' ' + (hrTopY + 2) +
      ' Q' + ((hrFwd + hrAft) / 2) + ' ' + (hrTopY + 5) + ' ' + (hrAft - 5) + ' ' + (hrTopY + 2) +
      '" fill="none" stroke="' + ink + '" stroke-width="0.4"/>');

    /* folded tray table on the rear shell + latch */
    var ty = cushion - 22 * px, tx = rear + 6.5;
    out.push('<rect x="' + tx + '" y="' + ty + '" width="' + (8.5 * px / 3 + 6) + '" height="' + (16 * px) +
      '" rx="0.8" fill="#cfd6df" stroke="' + ink + '" stroke-width="0.75"/>');
    out.push('<line x1="' + (tx + 1.2) + '" y1="' + (ty + 2) + '" x2="' + (tx + 1.2) + '" y2="' + (ty + 16 * px - 2) +
      '" stroke="' + ink + '" stroke-width="0.35"/>');
    out.push('<rect x="' + (tx + 2.2) + '" y="' + (ty + 16 * px * 0.42) + '" width="3.4" height="2.4" rx="0.4"' +
      ' fill="#e8edf2" stroke="' + ink + '" stroke-width="0.5"/>'); /* latch */
    /* literature pocket */
    out.push('<path d="M' + (tx + 0.4) + ' ' + (ty + 16 * px + 1) +
      ' L' + (tx + 0.4) + ' ' + (cushion - 2) + ' H' + (tx + 7) + ' L' + (tx + 7) + ' ' + (ty + 16 * px + 1) +
      '" fill="#e6eaf0" stroke="' + ink + '" stroke-width="0.6"/>');

    /* seat pan + front waterfall */
    var pf = front, pr = rear, pt = cushion, pb = panU;
    var wf = 5.5 * px; /* waterfall depth */
    out.push('<path d="M' + pr + ' ' + pt +
      ' L' + (pf + wf) + ' ' + pt +
      ' C' + (pf + 1) + ' ' + pt + ' ' + pf + ' ' + (pt + th * 0.45) + ' ' + pf + ' ' + (pt + th * 0.7) +
      ' C' + pf + ' ' + (pb - 1) + ' ' + (pf + 2) + ' ' + pb + ' ' + (pf + wf) + ' ' + pb +
      ' L' + pr + ' ' + pb + ' Z"' +
      ' fill="' + uph + '" stroke="' + ink + '" stroke-width="1.05" stroke-linejoin="round"/>');
    /* cushion seam */
    out.push('<line x1="' + (pf + wf + 2) + '" y1="' + (pt + 2.2) + '" x2="' + (pr - 2) + '" y2="' + (pt + 2.2) +
      '" stroke="' + ink + '" stroke-width="0.35"/>');

    /* armrest on a pivot at the rear of the pan */
    var ay = pt - 5.2 * px, ax1 = pf + 14 * px, ax2 = pr + 1;
    out.push('<rect x="' + ax1 + '" y="' + (ay - 2.1) + '" width="' + (ax2 - ax1) + '" height="4.2" rx="1.6"' +
      ' fill="#c5ccd5" stroke="' + ink + '" stroke-width="0.8"/>');
    out.push('<circle cx="' + ax2 + '" cy="' + ay + '" r="2.1" fill="#b4bcc6" stroke="' + ink + '" stroke-width="0.7"/>');

    /* tubular aluminum legs + retention bar */
    var flx = bayX + 4, frx = bayX + bayW - 3;
    var flFoot = bayX - 1, rrFoot = bayX + bayW + 7;
    /* front leg (angled) */
    out.push(tube(flx, panU, flFoot, floor, 2.3, metal, metalS));
    /* rear leg */
    out.push(tube(frx, panU, rrFoot, floor, 2.3, metal, metalS));
    /* diagonal strut */
    out.push(tube(flx + 2, floor - bayH * 0.35, frx - 2, floor - 4, 1.35, metal, metalS));
    /* horizontal baggage retention bar */
    var barY = floor - Math.min(bayH * 0.32, 9 * px);
    out.push('<line x1="' + flx + '" y1="' + barY + '" x2="' + frx + '" y2="' + barY +
      '" stroke="' + metalS + '" stroke-width="1.7" stroke-linecap="round"/>');
    out.push('<line x1="' + flx + '" y1="' + barY + '" x2="' + frx + '" y2="' + barY +
      '" stroke="#d5dbe3" stroke-width="0.55"/>');
    /* floor track shoes */
    out.push('<rect x="' + (flFoot - 4) + '" y="' + (floor - 2.2) + '" width="9" height="2.4" rx="0.4"' +
      ' fill="' + metal + '" stroke="' + ink + '" stroke-width="0.55"/>');
    out.push('<rect x="' + (rrFoot - 4) + '" y="' + (floor - 2.2) + '" width="9" height="2.4" rx="0.4"' +
      ' fill="' + metal + '" stroke="' + ink + '" stroke-width="0.55"/>');

    return out.join("");
  }

  function tube(x1, y1, x2, y2, r, fill, stroke) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
      '" stroke="' + stroke + '" stroke-width="' + (r * 2) + '" stroke-linecap="round"/>' +
      '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
        '" stroke="#dfe4ea" stroke-width="' + Math.max(0.6, r * 0.55) + '" stroke-linecap="round"/>';
  }

  /* ---------- economy seat, FRONT elevation ---------- */
  function seatFront(cx, floor, bayW, bayH, px) {
    var panU = floor - bayH;
    var th = PAN_TH * px;
    var cushion = panU - th;
    var ink = INK, shell = "#d5dbe3", uph = "#eceff3", metal = "#8b97a4", metalS = "#4e5966";
    var half = Math.max(bayW / 2 + 6 * px, 22 * px); /* half overall width incl. armrests */
    var arm = 4.2 * px;
    var backW = half * 2 - 2;
    var vK = seatLift(px, panU, 62 + 13, 0);
    var brTop = cushion - 62 * px * vK;
    var hrTop = brTop - 13 * px * vK;
    var out = [];

    /* backrest / shell */
    out.push('<path d="M' + (cx - backW / 2) + ' ' + (cushion + 1) +
      ' L' + (cx - backW / 2 + 2) + ' ' + (brTop + 8) +
      ' Q' + (cx - backW / 2 + 4) + ' ' + hrTop + ' ' + (cx - 10 * px) + ' ' + hrTop +
      ' H' + (cx + 10 * px) +
      ' Q' + (cx + backW / 2 - 4) + ' ' + hrTop + ' ' + (cx + backW / 2 - 2) + ' ' + (brTop + 8) +
      ' L' + (cx + backW / 2) + ' ' + (cushion + 1) + ' Z"' +
      ' fill="' + shell + '" stroke="' + ink + '" stroke-width="1.05" stroke-linejoin="round"/>');
    /* upholstery cushion of backrest */
    out.push('<path d="M' + (cx - backW / 2 + 3.5) + ' ' + (cushion) +
      ' L' + (cx - backW / 2 + 5) + ' ' + (brTop + 10) +
      ' Q' + cx + ' ' + (brTop + 4) + ' ' + (cx + backW / 2 - 5) + ' ' + (brTop + 10) +
      ' L' + (cx + backW / 2 - 3.5) + ' ' + (cushion) + ' Z"' +
      ' fill="' + uph + '" stroke="' + ink + '" stroke-width="0.75"/>');
    /* headrest + bolsters */
    out.push('<path d="M' + (cx - 12 * px) + ' ' + (brTop + 6) +
      ' Q' + (cx - 13 * px) + ' ' + (hrTop + 1) + ' ' + (cx - 8 * px) + ' ' + hrTop +
      ' H' + (cx + 8 * px) +
      ' Q' + (cx + 13 * px) + ' ' + (hrTop + 1) + ' ' + (cx + 12 * px) + ' ' + (brTop + 6) +
      ' Z"' +
      ' fill="' + uph + '" stroke="' + ink + '" stroke-width="0.95" stroke-linejoin="round"/>');
    out.push('<path d="M' + (cx - 7 * px) + ' ' + (hrTop + 3) + ' H' + (cx + 7 * px) +
      '" fill="none" stroke="' + ink + '" stroke-width="0.35"/>');

    /* left & right armrests */
    var ay = cushion - 5.5 * px;
    out.push('<rect x="' + (cx - half) + '" y="' + (ay - 2) + '" width="' + arm + '" height="' + (8.5 * px) +
      '" rx="1.4" fill="#c5ccd5" stroke="' + ink + '" stroke-width="0.8"/>');
    out.push('<rect x="' + (cx + half - arm) + '" y="' + (ay - 2) + '" width="' + arm + '" height="' + (8.5 * px) +
      '" rx="1.4" fill="#c5ccd5" stroke="' + ink + '" stroke-width="0.8"/>');

    /* seat pan cushion (front face) */
    out.push('<path d="M' + (cx - half + arm - 1) + ' ' + cushion +
      ' H' + (cx + half - arm + 1) +
      ' L' + (cx + half - arm) + ' ' + panU +
      ' H' + (cx - half + arm) + ' Z"' +
      ' fill="' + uph + '" stroke="' + ink + '" stroke-width="1.05"/>');
    out.push('<line x1="' + (cx - half + arm + 2) + '" y1="' + (cushion + 2) +
      '" x2="' + (cx + half - arm - 2) + '" y2="' + (cushion + 2) +
      '" stroke="' + ink + '" stroke-width="0.35"/>');

    /* tubular legs just outside the under-seat bay, on floor tracks */
    var legL = cx - bayW / 2 - 2.2, legR = cx + bayW / 2 + 2.2;
    out.push(tube(legL, panU, legL, floor, 2.15, metal, metalS));
    out.push(tube(legR, panU, legR, floor, 2.15, metal, metalS));
    /* short inner foot */
    out.push(tube(legL, floor - 3, legL + 4, floor, 1.2, metal, metalS));
    out.push(tube(legR, floor - 3, legR - 4, floor, 1.2, metal, metalS));
    out.push('<rect x="' + (legL - 4) + '" y="' + (floor - 2.1) + '" width="10" height="2.3" rx="0.4"' +
      ' fill="' + metal + '" stroke="' + ink + '" stroke-width="0.55"/>');
    out.push('<rect x="' + (legR - 6) + '" y="' + (floor - 2.1) + '" width="10" height="2.3" rx="0.4"' +
      ' fill="' + metal + '" stroke="' + ink + '" stroke-width="0.55"/>');
    /* retention bar across the bay (front view: short rectangle) */
    var barY = floor - Math.min(bayH * 0.32, 9 * px);
    out.push('<rect x="' + (cx - bayW / 2 + 1) + '" y="' + (barY - 1) + '" width="' + (bayW - 2) + '" height="2"' +
      ' rx="0.7" fill="' + metalS + '" stroke="' + ink + '" stroke-width="0.4"/>');

    return { svg: out.join(""), cx: cx, half: half, panU: panU, cushion: cushion };
  }

  /* ---------- IATA crate (side + front) ---------- */
  function crateSide(x, y, w, h, ink) {
    ink = ink || INK;
    var mid = y + h * 0.52;
    var r = 2.2;
    var out = [];
    /* lower shell */
    out.push('<path d="M' + x + ' ' + mid + ' V' + (y + h - r) +
      ' Q' + x + ' ' + (y + h) + ' ' + (x + r) + ' ' + (y + h) +
      ' H' + (x + w - r) +
      ' Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w) + ' ' + (y + h - r) +
      ' V' + mid + ' Z"' +
      ' fill="#e7ebf0" stroke="' + ink + '" stroke-width="1.05"/>');
    /* upper shell */
    out.push('<path d="M' + x + ' ' + mid + ' V' + (y + r + 3) +
      ' Q' + x + ' ' + y + ' ' + (x + r + 4) + ' ' + y +
      ' H' + (x + w - r - 4) +
      ' Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r + 3) +
      ' V' + mid + ' Z"' +
      ' fill="#eef1f5" stroke="' + ink + '" stroke-width="1.05"/>');
    /* center flange */
    out.push('<rect x="' + (x - 1.4) + '" y="' + (mid - 2.3) + '" width="' + (w + 2.8) + '" height="4.6"' +
      ' fill="#d5dbe3" stroke="' + ink + '" stroke-width="0.85"/>');
    /* perimeter bolts on the flange */
    var i, nBolts = Math.max(5, Math.round(w / 14));
    for (i = 0; i < nBolts; i++) {
      var bx = x + 4 + i * ((w - 8) / Math.max(1, nBolts - 1));
      out.push('<circle cx="' + bx + '" cy="' + mid + '" r="1.05" fill="#f8fafd" stroke="' + ink + '" stroke-width="0.55"/>');
    }
    /* side ventilation louvers on the upper shell */
    var lv = 5, lx = x + w * 0.16, ly = y + h * 0.16, lw = w * 0.68, gap = (lw) / lv;
    for (i = 0; i < lv; i++) {
      out.push('<rect x="' + (lx + i * gap) + '" y="' + ly + '" width="' + Math.max(2.2, gap * 0.55) +
        '" height="' + (h * 0.22) + '" rx="0.7" fill="none" stroke="' + ink + '" stroke-width="0.55"/>');
    }
    /* top carry handle */
    var midX = x + w / 2;
    out.push('<path d="M' + (midX - w * 0.16) + ' ' + (y + 1) +
      ' C' + (midX - w * 0.16) + ' ' + (y - 6.5) + ' ' + (midX + w * 0.16) + ' ' + (y - 6.5) +
      ' ' + (midX + w * 0.16) + ' ' + (y + 1) +
      '" fill="none" stroke="' + ink + '" stroke-width="1.15" stroke-linecap="round"/>');
    /* molded base rim */
    out.push('<rect x="' + (x - 0.6) + '" y="' + (y + h - 3.2) + '" width="' + (w + 1.2) + '" height="3.2" rx="0.5"' +
      ' fill="#d9dee6" stroke="' + ink + '" stroke-width="0.7"/>');
    return out.join("");
  }

  function crateFront(x, y, w, h, ink) {
    ink = ink || INK;
    var mid = y + h * 0.52;
    var r = 2.2;
    var out = [];
    /* lower / upper shells */
    out.push('<path d="M' + x + ' ' + mid + ' V' + (y + h - r) +
      ' Q' + x + ' ' + (y + h) + ' ' + (x + r) + ' ' + (y + h) +
      ' H' + (x + w - r) + ' Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w) + ' ' + (y + h - r) +
      ' V' + mid + ' Z" fill="#e7ebf0" stroke="' + ink + '" stroke-width="1.05"/>');
    out.push('<path d="M' + x + ' ' + mid + ' V' + (y + r + 3) +
      ' Q' + x + ' ' + y + ' ' + (x + r + 3) + ' ' + y +
      ' H' + (x + w - r - 3) + ' Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r + 3) +
      ' V' + mid + ' Z" fill="#eef1f5" stroke="' + ink + '" stroke-width="1.05"/>');
    /* side flanges + bolts */
    out.push('<rect x="' + (x - 1.6) + '" y="' + (mid - 2.3) + '" width="' + (w + 3.2) + '" height="4.6"' +
      ' fill="#d5dbe3" stroke="' + ink + '" stroke-width="0.85"/>');
    [x - 0.2, x + w + 0.2].forEach(function (bx) {
      out.push('<circle cx="' + bx + '" cy="' + mid + '" r="1.05" fill="#f8fafd" stroke="' + ink + '" stroke-width="0.55"/>');
    });
    /* recessed steel-bar grille door */
    var dx = x + w * 0.14, dy = y + h * 0.12, dw = w * 0.72, dh = h * 0.74;
    out.push('<rect x="' + dx + '" y="' + dy + '" width="' + dw + '" height="' + dh +
      '" rx="1.2" fill="#f4f6f9" stroke="' + ink + '" stroke-width="0.95"/>');
    var i, vg = 5, hg = 4;
    for (i = 1; i < vg; i++) {
      var vx = dx + i * dw / vg;
      out.push('<line x1="' + vx + '" y1="' + (dy + 1.5) + '" x2="' + vx + '" y2="' + (dy + dh - 1.5) +
        '" stroke="' + ink + '" stroke-width="0.7"/>');
    }
    for (i = 1; i < hg; i++) {
      var hy = dy + i * dh / hg;
      out.push('<line x1="' + (dx + 1.5) + '" y1="' + hy + '" x2="' + (dx + dw - 1.5) + '" y2="' + hy +
        '" stroke="' + ink + '" stroke-width="0.55"/>');
    }
    /* hinges (left) + squeeze latch (right) */
    out.push('<rect x="' + (dx - 2.3) + '" y="' + (dy + dh * 0.18) + '" width="2.6" height="4.2" rx="0.4"' +
      ' fill="#d5dbe3" stroke="' + ink + '" stroke-width="0.55"/>');
    out.push('<rect x="' + (dx - 2.3) + '" y="' + (dy + dh * 0.68) + '" width="2.6" height="4.2" rx="0.4"' +
      ' fill="#d5dbe3" stroke="' + ink + '" stroke-width="0.55"/>');
    out.push('<rect x="' + (dx + dw - 0.3) + '" y="' + (dy + dh * 0.42) + '" width="3.6" height="7" rx="0.6"' +
      ' fill="#e8edf2" stroke="' + ink + '" stroke-width="0.7"/>');
    out.push('<circle cx="' + (dx + dw + 1.5) + '" cy="' + (dy + dh * 0.42 + 3.5) + '" r="1.15" fill="#f8fafd" stroke="' + ink + '" stroke-width="0.55"/>');
    /* handle */
    var midX = x + w / 2;
    out.push('<path d="M' + (midX - w * 0.16) + ' ' + (y + 1) +
      ' C' + (midX - w * 0.16) + ' ' + (y - 6.2) + ' ' + (midX + w * 0.16) + ' ' + (y - 6.2) +
      ' ' + (midX + w * 0.16) + ' ' + (y + 1) +
      '" fill="none" stroke="' + ink + '" stroke-width="1.15" stroke-linecap="round"/>');
    out.push('<rect x="' + (x - 0.6) + '" y="' + (y + h - 3.2) + '" width="' + (w + 1.2) + '" height="3.2" rx="0.5"' +
      ' fill="#d9dee6" stroke="' + ink + '" stroke-width="0.7"/>');
    return out.join("");
  }

  /* ---------- cargo hold structures ---------- */
  function holdSide(x1, x2, floor, px, labels, boxes, t) {
    var ceil = floor - HOLD_H * px;
    var beam = 5.5 * px;
    var out = [];
    /* shallow curved bilge / keel under the cargo floor */
    out.push('<path d="M' + x1 + ' ' + floor +
      ' Q' + ((x1 + x2) / 2) + ' ' + (floor + 11) + ' ' + x2 + ' ' + floor +
      '" fill="#e8edf2" stroke="' + INK + '" stroke-width="0.85"/>');
    /* cargo floor */
    out.push('<rect x="' + x1 + '" y="' + (floor - 3.4) + '" width="' + (x2 - x1) + '" height="3.4"' +
      ' fill="#dfe4ea" stroke="' + INK + '" stroke-width="0.85"/>');
    /* tie-down rails (two longitudinal) + lock points */
    var r1 = floor - 3.4, i;
    out.push('<line x1="' + (x1 + 4) + '" y1="' + (r1 + 1.1) + '" x2="' + (x2 - 4) + '" y2="' + (r1 + 1.1) +
      '" stroke="' + INK + '" stroke-width="1.15"/>');
    var nLock = 5;
    for (i = 0; i < nLock; i++) {
      var lx = x1 + 10 + i * ((x2 - x1 - 20) / (nLock - 1));
      out.push('<rect x="' + (lx - 2) + '" y="' + (r1 - 1.1) + '" width="4" height="3.2" rx="0.3"' +
        ' fill="#c5ccd5" stroke="' + INK + '" stroke-width="0.5"/>');
    }
    /* vertical structural frames */
    var nFr = 4;
    for (i = 0; i < nFr; i++) {
      var fx = x1 + 8 + i * ((x2 - x1 - 16) / (nFr - 1));
      out.push('<line x1="' + fx + '" y1="' + (ceil + beam) + '" x2="' + fx + '" y2="' + (floor - 3.4) +
        '" stroke="' + INK2 + '" stroke-width="0.7"/>');
      out.push('<line x1="' + (fx + 2.2) + '" y1="' + (ceil + beam) + '" x2="' + (fx + 2.2) + '" y2="' + (floor - 3.4) +
        '" stroke="' + INK3 + '" stroke-width="0.4"/>');
    }
    /* cabin floor beam / hold ceiling */
    out.push('<rect x="' + x1 + '" y="' + (ceil - 1) + '" width="' + (x2 - x1) + '" height="' + beam +
      '" fill="#d9dee6" stroke="' + INK + '" stroke-width="0.95"/>');
    /* beam hatching (section) */
    out.push('<line x1="' + (x1 + 3) + '" y1="' + (ceil + beam - 1) + '" x2="' + (x1 + 10) + '" y2="' + (ceil + 1) +
      '" stroke="' + INK3 + '" stroke-width="0.4"/>');
    out.push('<line x1="' + (x1 + 12) + '" y1="' + (ceil + beam - 1) + '" x2="' + (x1 + 19) + '" y2="' + (ceil + 1) +
      '" stroke="' + INK3 + '" stroke-width="0.4"/>');

    var cf = tr(t, ("compare.ui.cabinFloor")), hc = tr(t, ("compare.ui.holdCeiling"));
    if (tw(cf, 7.4) + 8 < (x2 - x1)) {
      var beamTop = ceil - 1;
      var p = placeText(boxes, (x1 + x2) / 2, beamTop - 7, cf, 7.4, "middle", "alphabetic", 1);
      out.push(labelHalo(p, cf, 7.4, INK2, 600));
    }
    if (tw(hc, 7.4) + 8 < (x2 - x1) && ceil + beam + 9 < floor - 20) {
      var p2 = placeText(boxes, x1 + 6, ceil + beam + 8, hc, 7.4, "start", "alphabetic", 1);
      out.push(textEl(p2, hc, 7.4, INK2, 500));
    }
    return out.join("");
  }

  function holdFront(cx, yTop, yFloor, halfW, px) {
    /* Transverse lower-fuselage cross-section: circular-ish belly, cabin floor beam, cargo floor. */
    var ink = INK;
    var R = halfW; /* outer radius-ish */
    var midX = cx;
    /* Approximate lower fuselage as a U / circular arc passing through left, keel, right.
       Cabin floor is a chord near the top of this belly. */
    var keel = yFloor + 10 * px;
    var left = cx - halfW, right = cx + halfW;
    var out = [];
    /* outer skin */
    out.push('<path d="M' + left + ' ' + yTop +
      ' C' + left + ' ' + (yTop + (keel - yTop) * 0.55) + ' ' + (cx - halfW * 0.72) + ' ' + keel +
      ' ' + cx + ' ' + keel +
      ' C' + (cx + halfW * 0.72) + ' ' + keel + ' ' + right + ' ' + (yTop + (keel - yTop) * 0.55) +
      ' ' + right + ' ' + yTop +
      '" fill="#eef2f6" stroke="' + ink + '" stroke-width="1.15"/>');
    /* inner frame (rib) slightly inset */
    var inset = 5;
    out.push('<path d="M' + (left + inset) + ' ' + yTop +
      ' C' + (left + inset) + ' ' + (yTop + (keel - yTop) * 0.55) + ' ' + (cx - halfW * 0.7) + ' ' + (keel - 5) +
      ' ' + cx + ' ' + (keel - 5) +
      ' C' + (cx + halfW * 0.7) + ' ' + (keel - 5) + ' ' + (right - inset) + ' ' + (yTop + (keel - yTop) * 0.55) +
      ' ' + (right - inset) + ' ' + yTop +
      '" fill="none" stroke="' + INK2 + '" stroke-width="0.6"/>');
    /* a second lighter rib */
    out.push('<path d="M' + (left + 9) + ' ' + yTop +
      ' C' + (left + 9) + ' ' + (yTop + (keel - yTop) * 0.5) + ' ' + (cx - halfW * 0.62) + ' ' + (keel - 9) +
      ' ' + cx + ' ' + (keel - 9) +
      '" fill="none" stroke="' + INK3 + '" stroke-width="0.45"/>');
    /* cabin floor beam (horizontal chord) */
    out.push('<rect x="' + (left + 2) + '" y="' + yTop + '" width="' + (right - left - 4) + '" height="' + (5.2 * px) +
      '" fill="#d9dee6" stroke="' + ink + '" stroke-width="0.95"/>');
    /* cargo floor + rails */
    out.push('<rect x="' + (cx - halfW * 0.62) + '" y="' + (yFloor - 3.2) + '" width="' + (halfW * 1.24) + '" height="3.2"' +
      ' fill="#dfe4ea" stroke="' + ink + '" stroke-width="0.85"/>');
    var railY = yFloor - 2.1;
    out.push('<line x1="' + (cx - halfW * 0.42) + '" y1="' + railY + '" x2="' + (cx - halfW * 0.42) + '" y2="' + railY +
      '" stroke="' + ink + '" stroke-width="0"/>'); /* noop, rails as short caps */
    [-0.42, -0.18, 0.18, 0.42].forEach(function (k) {
      var rx = cx + halfW * k;
      out.push('<rect x="' + (rx - 1.5) + '" y="' + (yFloor - 4.4) + '" width="3" height="2.4" rx="0.3"' +
        ' fill="#c5ccd5" stroke="' + ink + '" stroke-width="0.5"/>');
    });
    return out.join("");
  }

  /* ---------- pane titles ---------- */
  function paneTitle(boxes, x, y, maxW, label) {
    var fs = 9.4;
    if (tw(label, fs) > maxW - 6) fs = 8.0;
    if (tw(label, fs) > maxW - 6) fs = 6.8;
    var p = placeText(boxes, x, y, label, fs, "start", "alphabetic", 1);
    return textEl(p, label, fs, INK2, 700);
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
      out.push(textEl(vp, vn, 7.2, "#8a6a20", 600));
    } else if (airline && airline.size_mode === "recommended") {
      var rn = tr(t, ("compare.ui.recommendedNote"));
      if (tw(rn, 7.0) < LEFT_W - 10) {
        var rp = placeText(boxes, LEFT_X + 8, TITLE_Y + 10, rn, 7.0, "start", "alphabetic", 1);
        out.push(textEl(rp, rn, 7.0, "#8a6a20", 500));
      }
    } else if (airline && airline.size_mode === "varies") {
      var vn2 = tr(t, ("compare.ui.variesNote"));
      var vp2 = placeText(boxes, LEFT_X + 8, TITLE_Y + 10, vn2, 7.2, "start", "alphabetic", 1);
      out.push(textEl(vp2, vn2, 7.2, "#8a6a20", 600));
    }

    out.push(floorDatum(LEFT_X + 8, LEFT_X + LEFT_W - 6, FLOOR, id));
    out.push(seatSide(bayX, FLOOR, bayW, bayH, px));

    /* gold dashed regulatory envelope UNDER the seat pan */
    if (hasEnv) {
      out.push('<rect x="' + bayX + '" y="' + (FLOOR - bayH) + '" width="' + bayW + '" height="' + bayH +
        '" fill="none" stroke="' + GOLD + '" stroke-width="1.15" stroke-dasharray="3.2 2.2"/>');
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
        '" fill="none" stroke="' + GOLD + '" stroke-width="1.15" stroke-dasharray="3.2 2.2"/>');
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
      '" fill="#f8fafd" fill-opacity="0.92" stroke="' + INK2 + '" stroke-width="0.7"/>');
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
