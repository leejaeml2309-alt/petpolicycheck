(function () {
  /* Old aisle pages used in-page hashes (#underseat, #guides, …).
     Send those bookmarks to the new sub-ticket URL. */
  var path = location.pathname || "";
  var m = path.match(/\/products\/(carriers|car|comfort|bowls|outdoor|crates|health|gifts|luggage)\/?$/);
  if (!m) return;
  var h = (location.hash || "").replace(/^#/, "").split("?")[0];
  if (!h) return;
  var MAP = {
    underseat: "under-seat", "under-seat": "under-seat", under_seat: "under-seat",
    guides: "guides", backpacks: "backpacks",
    crash_tested: "crash-tested", "crash-tested": "crash-tested",
    harnesses: "harnesses",
    covers_boosters: "covers-boosters", "covers-boosters": "covers-boosters",
    travel_beds: "travel-beds", "travel-beds": "travel-beds",
    litter_pads: "litter-pads", "litter-pads": "litter-pads",
    bowls: "bowls", bottles: "bottles",
    life_jackets: "life-jackets", "life-jackets": "life-jackets",
    coats_cooling: "coats-cooling", "coats-cooling": "coats-cooling",
    hard_kennels: "hard-kennels", "hard-kennels": "hard-kennels",
    travel_kit: "travel-kit", "travel-kit": "travel-kit",
    calming: "calming",
    first_aid: "first-aid", "first-aid": "first-aid",
    id_airtag: "id-airtag", "id-airtag": "id-airtag",
    toys: "toys", beds: "beds", travel: "travel", treats: "treats",
    food_bags: "food-bags", "food-bags": "food-bags",
    weekenders: "weekenders"
  };
  var slug = MAP[h] || MAP[h.replace(/-/g, "_")] || MAP[h.replace(/_/g, "-")];
  if (!slug) return;
  var base = path.endsWith("/") ? path : path + "/";
  location.replace(base + slug + "/" + (location.search || ""));
})();

/* Products doors — 20261130v4b.
   First-screen fit (6 tickets visible) + i18n from /data/products-doors.json.
   The page language follows the URL; empty translation keys fall back to English.
   Only CJK sentence punct (。．！？) joins the count with no space; Korean and
   Latin keep a single normal space after a period. */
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

  function alreadyEnded(s) {
    /* Latin/Korean period or ellipsis, or CJK 。．！？ — including Korean 다. */
    return /(?:다[.．]|[.!?…。．！？])$/.test(s);
  }

  function visibleOf(data, id) {
    var cats = (data && data.categories) || [];
    for (var i = 0; i < cats.length; i++) {
      if (cats[i] && cats[i].id === id) return cats[i].visible || null;
    }
    return null;
  }

  function visibleCount(data, lang, id) {
    var vis = visibleOf(data, id);
    if (!vis) return t(data, lang, "categories." + id + ".count");
    var nP = vis.products || 0;
    var nG = vis.guides || 0;
    /* Gifts keeps its existing translated "N gifts" string when the total is unchanged. */
    if (id === "gifts") {
      var baked = t(data, lang, "categories.gifts.count");
      if (!nG && baked && String(baked).indexOf(String(nP)) !== -1) return baked;
    }
    var parts = [];
    if (nP > 0) {
      var pk = nP === 1 ? "ticket.count_product" : "ticket.count_products";
      var pt = t(data, lang, pk);
      if (filled(pt)) parts.push(String(pt).replace(/\{n\}/g, String(nP)));
    }
    if (nG > 0) {
      var gk = nG === 1 ? "ticket.count_guide" : "ticket.count_guides";
      var gt = t(data, lang, gk);
      if (filled(gt)) parts.push(String(gt).replace(/\{n\}/g, String(nG)));
    }
    return parts.join(" · ");
  }

  function doorDesc(data, lang, id) {
    var b = t(data, lang, "categories." + id + ".blurb");
    var c = visibleCount(data, lang, id);
    if (b && c) {
      var s = String(b).replace(/\s+$/g, "");
      /* Drop a leftover ASCII period or space after an already-final sentence. */
      s = s.replace(/([。．！？])[.\s\u00a0\u3000]+$/g, "$1");
      s = s.replace(/([.!?…])(?:\s*[.])+\s*$/g, "$1");
      var cnt = String(c).replace(/^\s+|\s+$/g, "");
      if (!alreadyEnded(s)) s += ".";
      /* JA/KO counters are not Latin sentences; do not hang an ASCII period on them. */
      if (lang === "ja" || lang === "ko") {
        cnt = cnt.replace(/[.\s]+$/g, "");
      } else if (!alreadyEnded(cnt)) {
        cnt += ".";
      }
      /* Only JA / CJK sentence punct (。．！？) join with no space.
         Korean and Latin keep a single normal space after the period. */
      var noSpace = /[。．！？]$/.test(s);
      var joined = noSpace ? (s + cnt) : (s + " " + cnt);
      joined = joined.replace(/。[.\s]+/g, "。")
                     .replace(/．[.\s]+/g, "．")
                     .replace(/\?\s+\./g, "?")
                     .replace(/\.{2,}/g, ".")
                     .replace(/\.\s+\./g, ".");
      return joined;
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

  function applyKoChrome() {
    if (langFromURL() !== "ko") return;
    var koNav = [
      { sel: 'header a[href*="countries/usa.html"]', text: "규정" },
      { sel: 'header a[href*="vet-info"]', text: "수의 정보" },
      { sel: 'header a[href$="/airlines/"], header a[href$="/airlines"]', text: "항공사" },
      { sel: 'header a[href$="/hotels/"], header a[href$="/hotels"]', text: "호텔" },
      { sel: 'header a[href*="service-dog-support"]', text: "보조견" },
      { sel: 'header a[href*="#compare"], header a[href$="/airlines/compare/"], header a.menu-only[href*="compare"]', text: "비교" },
      { sel: 'header a[href*="#gear"]', text: "가이드" },
      { sel: 'header a[href$="updates.html"]', text: "업데이트" },
      { sel: 'header a[href$="about.html"]', text: "소개" }
    ];
    koNav.forEach(function (item) {
      document.querySelectorAll(item.sel).forEach(function (a) {
        if (a.querySelector("svg, img, .ppc-xmas-lbl")) return;
        a.textContent = item.text;
      });
    });
    var brand = document.querySelector("header a.brand");
    if (brand) brand.setAttribute("aria-label", "PetPolicyCheck — 홈");
    var prod = document.querySelector("header a[data-i18n='site.nav.products']");
    if (prod) prod.setAttribute("aria-label", "제품 — 반려동물을 위한 크리스마스 선물");
  }

  function removeShelfEyebrow() {
    if (!document.querySelector(".ppc-doors-shelf, .g-page")) return;
    document.querySelectorAll(".ppc-doors-shelf .sec-eyebrow, .g-page .sec-eyebrow, main .sec-eyebrow").forEach(function (el) { el.remove(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", removeShelfEyebrow);
  else removeShelfEyebrow();

  function applyI18n(data) {
    removeShelfEyebrow();
    var lang = langFromURL();
    document.documentElement.setAttribute("lang", lang === "en" ? "en-US" : lang);
    document.documentElement.setAttribute("data-ppc-locale", lang);
    var hub = document.querySelector(".ppc-doors-hub");
    if (hub) hub.setAttribute("lang", lang === "en" ? "en" : lang);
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
      var val;
      if (field === "desc") val = t(data, lang, "categories." + id + ".blurb");
      else if (field === "count") val = visibleCount(data, lang, id);
      else val = t(data, lang, "categories." + id + "." + field);
      if (filled(val)) {
        if (el.tagName === "IMG" && field === "alt") el.setAttribute("alt", val);
        else el.textContent = val;
      }
    });

    /* Hub doors only — never overwrite sub-category or product tickets. */
    document.querySelectorAll("a.ppc-door[data-cat]").forEach(function (a) {
      if (a.classList.contains("ppc-subcat") || a.classList.contains("ppc-item")) return;
      var id = a.getAttribute("data-cat") || slugFromLink(a.getAttribute("href") || "");
      if (!id) return;
      a.setAttribute("data-cat", id);
      var h = a.querySelector("h2, .ppc-ticket__title");
      var p = a.querySelector(".ppc-door-desc");
      var cntEl = a.querySelector(".ppc-door-count");
      var title = t(data, lang, "categories." + id + ".title");
      var desc = t(data, lang, "categories." + id + ".blurb");
      if (h && filled(title)) h.textContent = title;
      if (p && filled(desc)) p.textContent = desc;
      if (cntEl) {
        var cv = visibleCount(data, lang, id);
        if (filled(cv)) cntEl.textContent = cv;
      }
      var img = a.querySelector(".ppc-door-art img");
      var alt = t(data, lang, "categories." + id + ".alt");
      if (img && filled(alt)) img.setAttribute("alt", alt);
    });

    document.querySelectorAll("nav.ppc-prod-subnav a").forEach(function (a) {
      var id = slugFromLink(a.getAttribute("href") || "");
      if (!id) {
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

    /* Shelf and sub-ticket breadcrumbs: translate every segment, including the
       current page (the last text node is not a link, so it was left in English). */
    var crumbs = document.querySelector("nav.crumbs");
    if (crumbs) {
      var clinks = crumbs.querySelectorAll("a");
      var home = t(data, lang, "crumb_home");
      var prod = t(data, lang, "crumb_products");
      if (clinks[0] && filled(home)) clinks[0].textContent = home;
      if (clinks[1] && filled(prod)) clinks[1].textContent = prod;
      var path = location.pathname || "";
      var subRe = /\/products\/(carriers|crates|luggage|bowls|comfort|car|outdoor|health|gifts)\/([^/]+)\/?$/;
      var shelfRe = /\/products\/(carriers|crates|luggage|bowls|comfort|car|outdoor|health|gifts)\/?$/;
      var SID = {"under-seat":"underseat","crash-tested":"crash_tested","covers-boosters":"covers_boosters","travel-beds":"travel_beds","litter-pads":"litter_pads","life-jackets":"life_jackets","coats-cooling":"coats_cooling","hard-kennels":"hard_kennels","travel-kit":"travel_kit","first-aid":"first_aid","id-airtag":"id_airtag","food-bags":"food_bags"};
      function lastCrumbLabel(label) {
        if (!filled(label)) return;
        var nodes = crumbs.childNodes;
        for (var i = nodes.length - 1; i >= 0; i--) {
          if (nodes[i].nodeType === 3 && /\S/.test(nodes[i].textContent)) {
            var prefix = nodes[i].textContent.match(/^\s*›\s*/) || [" › "];
            nodes[i].textContent = prefix[0] + label;
            return;
          }
        }
      }
      var sub = path.match(subRe);
      var sh = path.match(shelfRe);
      if (sub) {
        var st = t(data, lang, "categories." + sub[1] + ".title");
        if (clinks[2] && filled(st)) clinks[2].textContent = st;
        var sid = SID[sub[2]] || sub[2].replace(/-/g, "_");
        var heading = sub[2] === "guides" ? t(data, lang, "guides_heading") : t(data, lang, "ticket." + sub[1] + "." + sid);
        lastCrumbLabel(heading);
      } else if (sh) {
        lastCrumbLabel(t(data, lang, "categories." + sh[1] + ".title"));
      }
    }

    if (/\/products\/?$/.test(location.pathname || "")) {
      var mt = t(data, lang, "hub_meta_title");
      if (filled(mt)) document.title = mt;
    }

    document.querySelectorAll("[data-count-kind]").forEach(function (el) {
      var kind = el.getAttribute("data-count-kind") || "products";
      var n = parseInt(el.getAttribute("data-count-n") || "0", 10);
      if (!isFinite(n) || n < 0) return;
      var key;
      if (kind === "guides") key = n === 1 ? "ticket.count_guide" : "ticket.count_guides";
      else key = n === 1 ? "ticket.count_product" : "ticket.count_products";
      var tmpl = t(data, lang, key);
      if (!filled(tmpl)) return;
      el.textContent = tmpl.replace(/\{n\}/g, String(n));
    });

    applyKoChrome();
  }

  function colsOf(el) {
    var t = window.getComputedStyle(el).gridTemplateColumns || "";
    var parts = t.split(/\s+/).filter(Boolean);
    return Math.max(1, parts.length);
  }

  function equalize() {
    if (!grid) return;
    var items = grid.querySelectorAll(":scope > li > .ppc-ticket");
    if (items.length < 2) return;
    items.forEach(function (el) {
      el.style.width = "";
      el.style.height = "";
    });
    /* Force the grid row first, then pin the rendered size so every ticket
       reports the same getBoundingClientRect width and height (0.000px). */
    var ws = [];
    var hs = [];
    items.forEach(function (el) {
      var r = el.getBoundingClientRect();
      ws.push(r.width);
      hs.push(r.height);
    });
    var w = Math.min.apply(null, ws);
    var h = Math.min.apply(null, hs);
    /* Integer CSS pixels avoid sub-pixel disagreement across the row. */
    w = Math.floor(w);
    h = Math.floor(h);
    items.forEach(function (el) {
      el.style.width = w + "px";
      el.style.height = h + "px";
    });
  }

  function equalizeList(list) {
    if (!list) return;
    var items = list.querySelectorAll(":scope > li > .ppc-ticket");
    if (items.length < 2) return;
    items.forEach(function (el) {
      el.style.width = "";
      el.style.height = "";
    });
    var ws = [];
    var hs = [];
    items.forEach(function (el) {
      var r = el.getBoundingClientRect();
      ws.push(r.width);
      hs.push(r.height);
    });
    /* Pin width to the narrowest cell so nothing overflows the grid;
       pin height to the tallest so a 2-line title is not clipped. */
    var w = Math.floor(Math.min.apply(null, ws));
    var h = Math.ceil(Math.max.apply(null, hs));
    items.forEach(function (el) {
      el.style.width = w + "px";
      el.style.height = h + "px";
    });
  }

  function equalizeSubcats() {
    document.querySelectorAll("ul.ppc-subcats").forEach(equalizeList);
  }

  function fit() {
    if (!grid) return;
    /* Ticket height comes from the fixed 16:9 art slot plus the fixed text
       block — never from leftover viewport under the metro map. */
    grid.style.removeProperty("--door-h");
    grid.style.gridAutoRows = "auto";
    equalize();
  }

  function loadI18n() {
    var lang = langFromURL();
    /* English is already in the markup; still load so later edits to the JSON apply. */
    fetch("/data/products-doors.json?v=20261201aff2")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data) return;
        applyI18n(data);
        fit();
        equalizeSubcats();
      })
      .catch(function () {});
  }

  function init() {
    grid = document.querySelector("ul.ppc-doors[data-doors-fit]");
    if (grid) {
      fit();
      window.addEventListener("resize", fit);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
      window.addEventListener("load", fit);
      setTimeout(fit, 200);
      setTimeout(fit, 800);
    }
    equalizeSubcats();
    window.addEventListener("resize", equalizeSubcats);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(equalizeSubcats);
    window.addEventListener("load", equalizeSubcats);
    document.querySelectorAll("ul.ppc-subcats img").forEach(function (img) {
      if (img.complete) return;
      img.addEventListener("load", equalizeSubcats);
    });
    setTimeout(equalizeSubcats, 200);
    setTimeout(equalizeSubcats, 800);
    loadI18n();
    applyKoChrome();
    setTimeout(applyKoChrome, 200);
    setTimeout(applyKoChrome, 800);
    window.addEventListener("ppc:lang", applyKoChrome);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.PPCDoorsFit = { fit: fit };
})();
