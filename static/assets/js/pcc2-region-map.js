/*! PetPolicyCheck 2.0 Interactive Country Region Map (PT / CH / NL & future countries)
    Marc's permanent rule (23/12/2026):
    - Regional divisions in country colors, capital + major tourist cities, busiest international airports.
    - Airport buttons clickable ONLY when hasSheet === true (linking to /airport/XXX/);
      otherwise paused / non-clickable with localized "sheet coming soon" status.
    - Zero calendar / countdown widget. Pearly-white #f7f4ec panels, #061c3d text, WCAG >= 4.5:1. */
(function () {
  "use strict";
  var cfg = window.PCC2_MAP_DATA;
  if (!cfg) return;

  var svg = document.getElementById("pcc2-svg-map");
  var pick = document.getElementById("pcc2-region-pick");
  var resetBtn = document.getElementById("pcc2-region-reset");
  var panel = document.getElementById("pcc2-map-panel");
  var grid = document.getElementById("pcc2-region-grid");
  if (!svg || !panel) return;

  var NS = "http://www.w3.org/2000/svg";
  var selectedId = null;

  function el(tag, attrs, text) {
    var node = document.createElementNS(NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) { node.setAttribute(k, String(attrs[k])); });
    }
    if (text != null) node.textContent = text;
    return node;
  }

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var AP_ALL_CTA = {
    en: "All 97 airport guides →",
    fr: "Voir les 97 fiches aéroports →",
    de: "Alle 97 Flughafen-Guides →",
    es: "Ver las 97 guías de aeropuertos →",
    it: "Tutte le 97 guide aeroporti →",
    ja: "全97空港ガイドを見る →",
    ko: "전체 97개 공항 가이드 →"
  };
  var AP_SOON_MORE = {
    en: "Additional airport sheets coming soon:",
    fr: "Autres fiches aéroports bientôt disponibles :",
    de: "Weitere Flughafen-Guides folgen in Kürze:",
    es: "Otras fichas de aeropuertos próximamente:",
    it: "Altre schede aeroporti in arrivo:",
    ja: "その他の空港ガイドは順次公開予定：",
    ko: "추가 공항 가이드 순차 공개 예정:"
  };
  function detectLang() {
    var m = (location.pathname || "").match(/^\/(fr|de|es|it|ja|ko)(?=\/)/);
    return m ? m[1] : "en";
  }

  function renderAirportsList(airports) {
    if (!airports || !airports.length) return "";
    var lang = detectLang();
    var apIdx = lang === "en" ? "/airport/" : "/" + lang + "/airport/";
    var active = [], paused = [];
    airports.forEach(function (ap) {
      if (ap.hasSheet) active.push(ap);
      else paused.push(ap);
    });
    var html = '<div class="pcc2-ap-list">';
    active.forEach(function (ap) {
      html +=
        '<a class="pcc2-ap-item is-active" href="' + esc(ap.href || (apIdx + ap.code + "/")) + '">' +
          '<span class="pcc2-ap-code">' + esc(ap.code) + '</span>' +
          '<span class="pcc2-ap-meta"><strong>' + esc(ap.name) + '</strong><small>' + esc(ap.role) + '</small></span>' +
          '<span class="pcc2-ap-arr" aria-hidden="true">→</span>' +
        '</a>';
    });
    if (paused.length) {
      var codes = paused.map(function (ap) { return ap.code || ap.name || ""; }).filter(Boolean);
      html +=
        '<div class="pcc2-ap-soon-compact">' +
          '<p class="pcc2-ap-soon-compact__txt"><strong>' + esc(AP_SOON_MORE[lang] || AP_SOON_MORE.en) + '</strong> ' +
          '<span class="pcc2-ap-soon-compact__codes" translate="no">' + esc(codes.join(" · ")) + '</span></p>' +
          '<a class="pcc2-ap-soon-compact__btn" href="' + esc(apIdx) + '">' + esc(AP_ALL_CTA[lang] || AP_ALL_CTA.en) + '</a>' +
        '</div>';
    }
    html += '</div>';
    return html;
  }

  function renderPanel(region) {
    var i18n = cfg.i18n;
    if (!region) {
      panel.innerHTML =
        '<div class="pcc2-mp-eyebrow">' + esc(i18n.overviewEyebrow) + '</div>' +
        '<h2 id="pcm-h">' + esc(cfg.countryName) + '</h2>' +
        '<p class="pcc2-mp-lead">' + esc(cfg.overviewText) + '</p>' +
        '<div class="pcc2-mp-block">' +
          '<h3>' + esc(i18n.airportsTitle) + '</h3>' +
          '<p class="pcc2-mp-note">' + esc(i18n.airportsNote) + '</p>' +
          renderAirportsList(cfg.airports) +
        '</div>' +
        '<div class="pcc2-mp-block">' +
          '<h3>' + esc(i18n.officialRuleTitle) + '</h3>' +
          '<p>' + esc(cfg.officialNote) + '</p>' +
        '</div>' +
        '<div class="pcc2-mp-actions">' +
          '<a class="bp-cta-btn" href="' + esc(cfg.guideUrl) + '">' + esc(i18n.fullGuideCta) + '</a>' +
          '<a class="bp-cta-btn" href="' + esc(cfg.plannerUrl) + '">' + esc(i18n.plannerCta) + '</a>' +
        '</div>';
      return;
    }

    var regAirports = (cfg.airports || []).filter(function (a) { return a.regionId === region.id; });
    var citiesHtml = (region.cities || []).map(function (c) {
      return '<span class="pcc2-city-chip">' + (c.capital ? '★ ' : '') + esc(c.name) + '</span>';
    }).join("");

    panel.innerHTML =
      '<div class="pcc2-mp-eyebrow">' + esc(i18n.regionEyebrow) + '</div>' +
      '<h2 id="pcm-h">' + esc(region.name) + '</h2>' +
      '<p class="pcc2-mp-lead">' + esc(region.summary) + '</p>' +
      (citiesHtml ? '<div class="pcc2-mp-block"><h3>' + esc(i18n.citiesTitle) + '</h3><div class="pcc2-city-chips">' + citiesHtml + '</div></div>' : '') +
      '<div class="pcc2-mp-block">' +
        '<h3>' + esc(i18n.airportsTitle) + '</h3>' +
        (regAirports.length
          ? renderAirportsList(regAirports)
          : '<p class="pcc2-mp-note">' + esc(i18n.noRegionalAirport) + '</p>' + renderAirportsList(cfg.airports)) +
      '</div>' +
      '<div class="pcc2-mp-actions">' +
        '<a class="bp-cta-btn" href="' + esc(cfg.guideUrl) + '">' + esc(i18n.fullGuideCta) + '</a>' +
        '<a class="bp-cta-btn" href="' + esc(cfg.plannerUrl) + '">' + esc(i18n.plannerCta) + '</a>' +
      '</div>';
  }

  function selectRegion(id) {
    selectedId = id || null;
    var region = null;
    (cfg.regions || []).forEach(function (r) {
      var shape = svg.querySelector('[data-region="' + r.id + '"]');
      if (shape) shape.classList.toggle("is-selected", r.id === selectedId);
      if (r.id === selectedId) region = r;
    });
    if (grid) {
      var cards = grid.querySelectorAll("[data-region-card]");
      for (var i = 0; i < cards.length; i++) {
        cards[i].classList.toggle("is-selected", cards[i].getAttribute("data-region-card") === selectedId);
      }
    }
    if (pick) pick.value = selectedId || "";
    if (resetBtn) resetBtn.hidden = !selectedId;
    renderPanel(region);
  }

  // Draw SVG layers strictly bottom-up: backdrop -> insets -> regions -> labels -> cities -> airports
  var gBg = el("g", { id: "g-bg" });
  var gReg = el("g", { id: "g-regions" });
  var gLbl = el("g", { id: "g-labels" });
  var gCity = el("g", { id: "g-cities" });
  var gAp = el("g", { id: "g-airports" });
  svg.appendChild(gBg);
  svg.appendChild(gReg);
  svg.appendChild(gLbl);
  svg.appendChild(gCity);
  svg.appendChild(gAp);

  // Inset boxes (e.g. Madeira & Azores for Portugal)
  (cfg.insets || []).forEach(function (ins) {
    gBg.appendChild(el("rect", {
      x: ins.x, y: ins.y, width: ins.w, height: ins.h, rx: 6,
      fill: "#efe9d8", stroke: "#b8902f", "stroke-width": 1.4, "stroke-dasharray": "4 3"
    }));
    gBg.appendChild(el("text", {
      x: ins.x + 8, y: ins.y + 16, fill: "#061c3d",
      "font-size": 11, "font-weight": 700, "font-family": "Inter, system-ui, sans-serif"
    }, ins.label));
  });

  // Regions
  (cfg.regions || []).forEach(function (r) {
    var path = el("path", {
      d: r.d,
      fill: r.fill,
      stroke: "#f7f4ec",
      "stroke-width": 1.2,
      "stroke-linejoin": "round",
      class: "pcc2-reg-path",
      "data-region": r.id,
      tabindex: 0,
      role: "button",
      "aria-label": r.name
    });
    path.addEventListener("click", function () { selectRegion(r.id); });
    path.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectRegion(r.id); }
    });
    gReg.appendChild(path);

    if (r.lx != null && r.ly != null) {
      gLbl.appendChild(el("text", {
        x: r.lx, y: r.ly,
        "text-anchor": "middle",
        class: "pcc2-reg-lbl",
        "pointer-events": "none"
      }, r.shortName || r.name));
    }

    if (pick) {
      var opt = document.createElement("option");
      opt.value = r.id;
      opt.textContent = r.name;
      pick.appendChild(opt);
    }

    if (grid) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pcc2-reg-card";
      btn.setAttribute("data-region-card", r.id);
      btn.innerHTML =
        '<span class="pcc2-reg-card__sw" style="background:' + esc(r.fill) + '"></span>' +
        '<span class="pcc2-reg-card__name">' + esc(r.name) + '</span>';
      btn.addEventListener("click", function () { selectRegion(r.id); });
      grid.appendChild(btn);
    }
  });

  // Major tourist cities + capital
  (cfg.cities || []).forEach(function (c) {
    if (c.capital) {
      gCity.appendChild(el("circle", { cx: c.x, cy: c.y, r: 5.5, fill: "#962f24", stroke: "#ffffff", "stroke-width": 1.6, "pointer-events": "none" }));
      gCity.appendChild(el("circle", { cx: c.x, cy: c.y, r: 2, fill: "#e8c468", "pointer-events": "none" }));
    } else {
      gCity.appendChild(el("circle", { cx: c.x, cy: c.y, r: 3.6, fill: "#061c3d", stroke: "#ffffff", "stroke-width": 1.3, "pointer-events": "none" }));
    }
    var dx = c.dx != null ? c.dx : 8;
    var dy = c.dy != null ? c.dy : 4;
    gCity.appendChild(el("text", {
      x: c.x + dx, y: c.y + dy,
      "text-anchor": c.anchor || "start",
      class: c.capital ? "pcc2-city-lbl is-cap" : "pcc2-city-lbl",
      "pointer-events": "none"
    }, (c.capital ? "★ " : "") + c.name));
  });

  // International airports (non-clickable badge when hasSheet === false; clickable <a> when hasSheet === true)
  (cfg.airports || []).forEach(function (ap) {
    var grp;
    if (ap.hasSheet) {
      grp = el("a", { href: ap.href || ("/airport/" + ap.code + "/"), class: "pcc2-ap-pin is-active", "aria-label": ap.code + " — " + ap.name });
    } else {
      grp = el("g", { class: "pcc2-ap-pin is-paused", "aria-label": ap.code + " (" + cfg.i18n.airportPaused + ")" });
    }
    if (ap.dotX != null && ap.dotY != null) {
      // leader from the real airport location to its badge, drawn under the badge
      var ex = ap.x, ey = ap.y;
      var ddx = ap.dotX - ap.x, ddy = ap.dotY - ap.y;
      if (Math.abs(ddx) * 20 > Math.abs(ddy) * 24) ex = ap.x + (ddx > 0 ? 24 : -24);
      else ey = ap.y + (ddy > 0 ? 10 : -10);
      gAp.appendChild(el("line", { x1: ap.dotX, y1: ap.dotY, x2: ex, y2: ey, stroke: "#061c3d", "stroke-width": 1.2, "pointer-events": "none" }));
      gAp.appendChild(el("circle", { cx: ap.dotX, cy: ap.dotY, r: 3, fill: "#e8c468", stroke: "#061c3d", "stroke-width": 1.3, "pointer-events": "none" }));
    }
    grp.appendChild(el("rect", {
      x: ap.x - 24, y: ap.y - 11, width: 48, height: 20, rx: 3,
      fill: ap.hasSheet ? "#061c3d" : "#e3dcc8",
      stroke: ap.hasSheet ? "#e8c468" : "#6c7585",
      "stroke-width": 1.4
    }));
    grp.appendChild(el("text", {
      x: ap.x, y: ap.y + 3,
      "text-anchor": "middle",
      fill: ap.hasSheet ? "#ffffff" : "#2e3a4d",
      "font-size": 10.5,
      "font-weight": 800,
      "font-family": "Inter, system-ui, sans-serif"
    }, "✈ " + ap.code));
    gAp.appendChild(grp);
  });

  if (pick) pick.addEventListener("change", function () { selectRegion(pick.value || null); });
  if (resetBtn) resetBtn.addEventListener("click", function () { selectRegion(null); });

  renderPanel(null);
})();
