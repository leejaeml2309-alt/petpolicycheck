/*! pcc-jour4 20261203j4 — /products/ and /routes/: filter the cards by chip and typed text.
    Without JavaScript every card stays visible. */
(function () {
  "use strict";
  function norm(s) { return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function init() {
    var root = document.querySelector("[data-pj4-filter]");
    if (!root) return;
    var q = root.querySelector(".pj4-search input"),
        none = root.querySelector(".pj4-none"),
        chips = [].slice.call(root.querySelectorAll(".pj4-chips button")),
        items = [].slice.call(root.querySelectorAll("[data-pj4-item]")),
        f = "all";
    function has(hay, toks) {
      for (var i = 0; i < toks.length; i++) if (hay.indexOf(toks[i]) < 0) return false;
      return true;
    }
    function apply() {
      var toks = norm(q ? q.value.trim() : "").split(/\s+/).filter(Boolean), shown = 0;
      items.forEach(function (it) {
        var okF = f === "all" || it.getAttribute("data-g") === f, vis = false;
        var subs = [].slice.call(it.querySelectorAll("[data-pj4-sub]"));
        var rows = [].slice.call(it.querySelectorAll("[data-pj4-row]"));
        if (okF) {
          if (!toks.length || has(norm(it.getAttribute("data-n")), toks)) {
            subs.forEach(function (s) { s.hidden = false; });
            vis = true;
          } else if (subs.length) {
            subs.forEach(function (s) {
              var m = has(norm(it.getAttribute("data-n") + " " + s.getAttribute("data-n")), toks);
              s.hidden = !m; if (m) vis = true;
            });
          }
        } else {
          subs.forEach(function (s) { s.hidden = false; });
        }
        rows.forEach(function (r) { r.hidden = !r.querySelector("[data-pj4-sub]:not([hidden])"); });
        it.hidden = !vis;
        if (vis) shown++;
      });
      if (none) none.hidden = shown > 0;
    }
    chips.forEach(function (b) {
      b.addEventListener("click", function () {
        f = b.getAttribute("data-f") || "all";
        chips.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        apply();
      });
    });
    if (q) q.addEventListener("input", apply);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
