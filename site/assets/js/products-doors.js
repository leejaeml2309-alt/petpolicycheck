/* Products doors — 20261130doors2.
   First-screen fit (6 tickets visible) + i18n from /data/products-doors.json.
   The page language follows the URL; empty translation keys fall back to English. */
(function () {
  "use strict";
  var grid = null;
  var LANGS = { es: 1, fr: 1, ko: 1, de: 1, it: 1, ja: 1 };

  function langFromURL() {
    var m = (location.pathname || "").match(/^\/(es|fr|ko|de|it|ja)(?=\/|$)/);
    return m ? m[1] : "en";
  }

  function filled(v) {
    return typeof v === "string" && v.trim() !== "";
  }

  function walk(obj, parts) {
    var cur = obj;
    for (var i = 0; i < parts.length; i++) {
      if (!cur || typeof cur !== "object" || !(parts[i] in cur)) return null;
      cur = cur[parts[i]];
    }
    return cur;
  }

  function t(data, lang, key) {
    var parts = key.split(".");
    var v = walk((data.strings && data.strings[lang]) || {}, parts);
    if (filled(v)) return v;
    return walk((data.strings && data.strings.en) || {}, parts) || "";
  }

  function doorDesc(data, lang, id) {
    var b = t(data, lang, "categories." + id + ".blurb");
    var c = t(data, lang, "categories." + id + ".count");
    if (b && c) {
      var s = b.replace(/\s+$/, "");
      if (!/[.!?…]$/.test(s)) s += ".";
      var cnt = c.replace(/\s+$/, "");
      if (!/[.!?…]$/.test(cnt)) cnt += ".";
      return s + " " + cnt;
    }
    return b || c || "";
  }

  function slugFromHref(href) {
    var m = (href || "").match(/\/products\/(?:gifts|carriers|crates|luggage|bowls|comfort|car|outdoor|health)\/?/);
    if (!m) return "";
    return m[0].replace(/.*\//, "").replace(/\/$/, "") || (href.indexOf("gifts") >= 0 ? "gifts" : "");
  }
  function slugFromLink(href) {
    try {
      var u = href || "";
      var m = u.match(/(?:^|\/)(carriers|crates|luggage|bowls|comfort|car|outdoor|health|gifts)\/?$/);
      return m ? m[1] : "";
    } catch (e) {
      return "";
    }
  }

  function applyI18n(data) {
    var lang = langFromURL();
    function set(sel, key, attr) {
      document.querySelectorAll(sel).forEach(function (el) {
        var k = key || el.getAttribute("data-i18n");
        if (!k) return;
        var val = t(data, lang, k);
        if (!filled(val)) return;
        if (attr) el.setAttribute(attr, val);
        else el.textContent = val;
      });
    }
    set("[data-i18n]");
    set("[data-i18n-aria]", null, "aria-label");

    document.querySelectorAll("[data-i18n-cat]").forEach(function (el) {
      var id = el.getAttribute("data-i18n-cat");
      var field = el.getAttribute("data-i18n-cat-field") || "title";
      var val = field === "desc" ? doorDesc(data, lang, id) : t(data, lang, "categories." + id + "." + field);
      if (filled(val)) {
        if (el.tagName === "IMG" && field === "alt") el.setAttribute("alt", val);
        else el.textContent = val;
      }
    });

    document.querySelectorAll("a.ppc-door").forEach(function (a) {
      var id = a.getAttribute("data-cat") || slugFromLink(a.getAttribute("href") || "");
      if (!id) return;
      a.setAttribute("data-cat", id);
      var h = a.querySelector("h2");
      var p = a.querySelector("p, .ppc-door-desc");
      var title = t(data, lang, "categories." + id + ".title");
      var desc = doorDesc(data, lang, id);
      if (h && filled(title)) h.textContent = title;
      if (p && filled(desc)) p.textContent = desc;
      var img = a.querySelector(".ppc-door-art img");
      var alt = t(data, lang, "categories." + id + ".alt");
      if (img && filled(alt)) img.setAttribute("alt", alt);
    });

    document.querySelectorAll("nav.ppc-prod-subnav a").forEach(function (a) {
      var id = slugFromLink(a.getAttribute("href") || "");
      if (!id) {
        var val = t(data, lang, "all_products");
        if (filled(val) && !a.getAttribute("aria-current")) {
          /* keep All products label if this is the all-products link */
        }
        if ((a.getAttribute("href") || "").match(/products\/?$|products\/index|^\.\/$|^\.\.\/$/) || a.getAttribute("href") === "./") {
          var all = t(data, lang, "all_products");
          if (filled(all)) a.textContent = all;
        }
        return;
      }
      var title = t(data, lang, "categories." + id + ".title");
      if (filled(title)) a.textContent = title;
    });

    var shelfH1 = document.querySelector(".ppc-doors-shelf h1, .ppc-cat-header h1");
    if (shelfH1) {
      var sm = (location.pathname || "").match(/\/products\/(carriers|crates|luggage|bowls|comfort|car|outdoor|health|gifts)\/?$/);
      if (sm) {
        var st = t(data, lang, "categories." + sm[1] + ".title");
        var lead = t(data, lang, "categories." + sm[1] + ".lead");
        if (filled(st)) shelfH1.textContent = st;
        var lp = document.querySelector(".ppc-cat-lead");
        if (lp && filled(lead)) lp.textContent = lead;
      }
    }

    var cta = t(data, lang, "cta");
    if (filled(cta)) document.querySelectorAll(".ppc-door-cta").forEach(function (el) { el.textContent = cta; });
  }

  function colsOf(el) {
    var t = window.getComputedStyle(el).gridTemplateColumns || "";
    var parts = t.split(/\s+/).filter(Boolean);
    return Math.max(1, parts.length);
  }

  function fit() {
    if (!grid) return;
    grid.style.gridAutoRows = "";
    grid.style.removeProperty("--door-h");
    var top = grid.getBoundingClientRect().top;
    var vh = window.innerHeight;
    var avail = Math.floor(vh - top - 4);
    var cols = colsOf(grid);
    var rowsVisible = cols >= 3 ? 2 : cols === 2 ? 3 : 6;
    var gap = parseFloat(window.getComputedStyle(grid).rowGap) || 10;
    var rowH = Math.floor((avail - gap * (rowsVisible - 1)) / rowsVisible);
    var minH = cols === 1 ? 72 : cols === 2 ? 132 : 148;
    var maxH = cols === 1 ? 120 : cols === 2 ? 220 : 240;
    if (!isFinite(rowH) || rowH < 40) return;
    var h = Math.max(minH, Math.min(maxH, rowH));
    grid.style.setProperty("--door-h", h + "px");
    grid.style.gridAutoRows = h + "px";
  }

  function loadI18n() {
    var lang = langFromURL();
    /* English is already in the markup; still load so later edits to the JSON apply. */
    fetch("/data/products-doors.json?v=20261130doors2")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data) return;
        applyI18n(data);
        fit();
      })
      .catch(function () {});
  }

  function init() {
    grid = document.querySelector("ul.ppc-doors");
    if (grid) {
      fit();
      window.addEventListener("resize", fit);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
      window.addEventListener("load", fit);
      setTimeout(fit, 200);
      setTimeout(fit, 800);
    }
    loadI18n();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.PPCDoorsFit = { fit: fit };
})();
