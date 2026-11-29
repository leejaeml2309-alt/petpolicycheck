/* Products doors first-screen fit — 20261130doors.
   Sizes the 9 identical tickets so 6 are fully visible without scrolling
   at 1280×800 (3×2), Galaxy Fold unfolded (2×3) and folded/390 (1×6). */
(function () {
  "use strict";
  var grid = null;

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

  function init() {
    grid = document.querySelector("ul.ppc-doors");
    if (!grid) return;
    fit();
    window.addEventListener("resize", fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener("load", fit);
    setTimeout(fit, 200);
    setTimeout(fit, 800);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.PPCDoorsFit = { fit: fit };
})();
