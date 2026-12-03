/*! pcc-country-guide 20261203g1 — /countries/ index: filter the country cards by region chip or typed name.
    Without JavaScript every card stays visible. */
(function () {
  "use strict";
  function init() {
    var grid = document.getElementById("pcg-grid"), q = document.getElementById("pcg-q"), none = document.getElementById("pcg-none");
    if (!grid) return;
    var cards = [].slice.call(grid.querySelectorAll(".pcg-cty")), chips = [].slice.call(document.querySelectorAll(".pcg-chips button")), reg = "all";
    function norm(s) { return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
    function apply() {
      var t = norm(q ? q.value.trim() : ""), shown = 0;
      cards.forEach(function (c) {
        var ok = (reg === "all" || c.getAttribute("data-r") === reg) && (!t || norm(c.getAttribute("data-n")).indexOf(t) >= 0);
        c.hidden = !ok; if (ok) shown++;
      });
      if (none) none.hidden = shown > 0;
    }
    chips.forEach(function (b) {
      b.addEventListener("click", function () {
        reg = b.getAttribute("data-f") || "all";
        chips.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        apply();
      });
    });
    if (q) q.addEventListener("input", apply);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
