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
  var bOut = document.querySelector('.sf-zb[data-z="out"]'), bIn = document.querySelector('.sf-zb[data-z="in"]'), bFit = document.querySelector('.sf-zb[data-z="reset"]');
  function clamp() {
    st.s = Math.max(st.fit, Math.min(st.max, st.s));
    var cw = W * st.s, ch = H * st.s;
    st.tx = cw <= st.vw ? (st.vw - cw) / 2 : Math.min(0, Math.max(st.vw - cw, st.tx));
    st.ty = ch <= st.vh ? (st.vh - ch) / 2 : Math.min(0, Math.max(st.vh - ch, st.ty));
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
  }
  function zoomAt(f, cx, cy) {
    var ns = Math.max(st.fit, Math.min(st.max, st.s * f)), k = ns / st.s;
    st.tx = cx - (cx - st.tx) * k; st.ty = cy - (cy - st.ty) * k; st.s = ns; apply();
  }
  /* 2026-12-11 (Marc): three regional stars. Desktop = one row, mobile (<= 820 px) = stacked; the builder
     writes both layouts (data-row / data-col on the svg, data-row-t / data-col-t on each star). */
  var stars = [].slice.call(svg.querySelectorAll(".sf-star"));
  function arrange(mob) {
    var k = mob ? "col" : "row", d = (svg.getAttribute("data-" + k) || "").split(" ");
    if (!stars.length || d.length < 2) return;
    W = +d[0]; H = +d[1];
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("width", W); svg.setAttribute("height", H);
    stars.forEach(function (g) { g.setAttribute("transform", g.getAttribute("data-" + k + "-t")); });
  }
  function layout() {
    var vw = vp.clientWidth || 1000, mob = window.innerWidth <= 820, vh;
    arrange(mob);
    stage.style.width = W + "px"; stage.style.height = H + "px";
    if (mob) {
      vh = Math.round(vw * H / W);
    } else {
      var top = vp.getBoundingClientRect().top + (window.pageYOffset || 0);
      vh = Math.max(380, Math.min(Math.round(window.innerHeight - top - 12), Math.round(vw * H / W)));
    }
    vp.style.height = vh + "px";
    st.vw = vw; st.vh = vh;
    st.fit = Math.min(vw / W, vh / H);
    st.max = st.fit * 3; st.s = st.fit; st.tx = 0; st.ty = 0; apply();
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
    if (!q) count.textContent = DATA.length + " airlines";
    else if (!hits.length) count.textContent = "No airline found";
    else if (hits.length === 1) count.innerHTML = "<b>1 match</b> · press Enter";
    else count.innerHTML = "<b>" + hits.length + " matches</b>";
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
    if (c.status === "No") return "Not applicable — no cabin pets (Pets in cabin: No)";
    if (isNA(raw)) return raw || "Not listed on this airline’s page";
    return "Not listed for the cabin on this airline’s page";
  }
  function badge(s) {
    var c = s === "Yes" ? "yes" : s === "No" ? "no" : "see";
    return '<span class="sf-st ' + c + '">' + esc(s === "Yes" ? "Yes" : s === "No" ? "No" : s) + "</span>";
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
    return '<svg class="sf-m-dia" viewBox="0 0 640 190" role="img" aria-label="Aircraft cutaway: cabin under-seat zone ' + esc(cy) + ', hold or cargo zone ' + esc(hy) + '"><defs>' + hatch + '</defs>' +
      '<path d="M600 92 L604 30 L578 30 L540 70 Z" fill="#14294d" stroke="#d9b765" stroke-width="1.5"/>' +
      '<path d="M70 104 C70 70 96 52 140 52 L560 52 C590 52 612 70 618 96 L622 112 C610 132 590 146 560 146 L140 146 C96 146 70 132 70 104 Z" fill="#0f2241" stroke="#d9b765" stroke-width="2"/>' +
      '<path d="M76 92 C82 72 100 62 120 60 L118 84 Z" fill="#8fb6e0" opacity=".35"/>' + win +
      '<line x1="96" y1="102" x2="604" y2="102" stroke="#5d79a6" stroke-width="2"/>' +
      '<rect x="160" y="58" width="300" height="42" rx="6" fill="' + (cOff ? "url(#sf-hatch)" : "rgba(240,215,140,.16)") + '" stroke="' + (cOff ? "#4a5d80" : "#f0d78c") + '" stroke-width="1.6" stroke-dasharray="' + (cOff ? "5 4" : "0") + '"/>' +
      seats + carrier +
      '<rect x="160" y="106" width="330" height="36" rx="6" fill="' + (hOff ? "url(#sf-hatch)" : "rgba(143,182,224,.16)") + '" stroke="' + (hOff ? "#4a5d80" : "#8fb6e0") + '" stroke-width="1.6" stroke-dasharray="' + (hOff ? "5 4" : "0") + '"/>' + crate +
      '<path d="M250 146 L330 186 L370 186 L340 146 Z" fill="#14294d" stroke="#5d79a6" stroke-width="1.2"/>' +
      '<line x1="200" y1="58" x2="186" y2="24" stroke="#f0d78c" stroke-width="1.2"/><circle cx="200" cy="58" r="3" fill="#f0d78c"/>' +
      '<text x="20" y="20" font-family="Inter,system-ui,sans-serif" font-size="15" font-weight="800" letter-spacing="1.4" fill="#f0d78c">CABIN · UNDER-SEAT</text>' +
      '<text x="20" y="40" font-family="Inter,system-ui,sans-serif" font-size="14" font-weight="700" fill="' + (cOff ? "#f0a3a3" : "#f5ecd6") + '">Pets in cabin: ' + esc(cy) + '</text>' +
      '<line x1="490" y1="130" x2="520" y2="172" stroke="#8fb6e0" stroke-width="1.2"/><circle cx="490" cy="130" r="3" fill="#8fb6e0"/>' +
      '<text x="628" y="166" text-anchor="end" font-family="Inter,system-ui,sans-serif" font-size="15" font-weight="800" letter-spacing="1.4" fill="#8fb6e0">HOLD / CARGO</text>' +
      '<text x="628" y="186" text-anchor="end" font-family="Inter,system-ui,sans-serif" font-size="14" font-weight="700" fill="' + (hOff ? "#f0a3a3" : "#f5ecd6") + '">Checked bag / cargo: ' + esc(hy) + '</text>' +
      "</svg>";
  }
  function render(a) {
    var gate = GATE[a.slug] || "", conc = CONC[gate.charAt(0)] || "";
    var c = a.cabin, h = a.hold, sn = h.snub;
    var season = [];
    if (h.seasonal) season.push(h.seasonal);
    (h.season_notes || []).forEach(function (x) { if (season.indexOf(x) < 0) season.push(x); });
    var snubRow = "";
    if (sn && (sn.hold || sn.hold_status)) snubRow = "<dt>Snub-nosed rule · comparison page" + (sn.checked ? " (" + esc(sn.checked) + ")" : "") + "</dt><dd>" + (sn.hold_status ? "<b>" + esc(sn.hold_status) + ":</b> " : "") + esc(sn.hold) + "</dd>";
    var snSeason = sn && sn.season && sn.season.length ? row("Season / temperature · comparison page", sn.season) : "";
    var src = a.source ? ' · <a href="' + esc(a.source) + '" target="_blank" rel="noopener">Official source ↗</a>' : "";
    return '<p class="sf-m-kick">Gate ' + esc(gate) + (conc ? " · Concourse " + esc(conc) : "") + "</p>" +
      '<div class="sf-m-hd"><h2 class="sf-m-title" id="sf-m-title">' + esc(a.name) + "</h2>" +
      '<a class="sf-full sf-full--top" href="/airlines/' + esc(a.slug) + '.html">Open full airline guide →</a></div>' +
      '<p class="sf-m-ver">' + esc(a.verified) + src + (a.status === "unconfirmed" ? '<span class="sf-m-warn">Not yet verified</span>' : "") + "</p>" +
      diagram(a) +
      '<div class="sf-m-grid"><section class="sf-z cabin" aria-label="Cabin rules"><h3>Cabin · under-seat ' + badge(c.status) + "</h3><dl>" +
      row("Pets in cabin", c.pets_in_cabin) +
      row("Max carrier size", cabinList(c, c.size_cabin, c.size)) +
      row("Max weight (pet + carrier)", cabinList(c, c.weight_cabin, c.weight)) +
      (c.status === "No" ? "" : (c.carrier_type || []).length && c.carrier_type.every(function (x) { return (c.size_cabin || []).some(function (y) { return y.indexOf(x) >= 0; }); }) ? "" : row("Carrier type (soft / hard)", c.carrier_type, "Not stated on this airline’s page")) +
      row("Species accepted", c.species) +
      '</dl><a class="sf-go" href="/products/carriers/under-seat/">Compatible under-seat carriers →</a></section>' +
      '<section class="sf-z hold" aria-label="Hold and cargo rules"><h3>Hold / cargo ' + badge(h.status) + "</h3><dl>" +
      row("Checked bag vs cargo", h.option) +
      row("Hold crate size", h.size_hold) +
      row("Hold weight", h.weight_hold) +
      row("IATA / rigid crate rule", h.crate, "No crate wording on this airline’s page") +
      row("Breed restrictions", h.breed) +
      snubRow +
      row("Seasonal / temperature", season, sn && sn.season && sn.season.length ? "" : "Not stated on this airline’s page") +
      snSeason +
      '</dl><a class="sf-go" href="/products/crates/hard-kennels/">Compatible IATA crates →</a></section></div>' +
      (h.route ? '<p class="sf-m-route"><b>Route notes:</b> ' + esc(h.route) + "</p>" : "") +
      '<p class="sf-m-cta"><a class="sf-full" href="/airlines/' + esc(a.slug) + '.html">Open full airline guide →</a><small>Rules copied from the PetPolicyCheck airline page. Confirm with the airline before you book.</small></p>';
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
