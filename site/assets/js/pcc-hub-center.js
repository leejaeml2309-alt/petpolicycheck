/* 2026-12-29 /hub/ (Marc): center each gate's number badge + title vertically inside its circle
   (all 7 languages, 1- or 2-line titles) and fit the center "World Map" label inside the center ring. */
(function () {
  function run() {
    var svgs = document.querySelectorAll("svg.pcc2-cal-svg");
    if (!svgs.length) return;
    var civil = svgs[0];
    civil.querySelectorAll("a.pcc-rosace-link--filled").forEach(function (a) {
      var core = a.querySelector(".pcc-gate-core");
      if (!core || a.getAttribute("data-pcc-centered") === "1") return;
      var cy = parseFloat(core.getAttribute("cy"));
      var els = Array.prototype.filter.call(a.children, function (t) {
        if (t.tagName === "text") return true;
        return t.tagName === "circle" && !t.classList.contains("pcc-gate-core") && !t.classList.contains("pcc-gate-halo") && parseFloat(t.getAttribute("r")) < 40;
      });
      if (!els.length) return;
      var top = Infinity, bot = -Infinity;
      els.forEach(function (t) { var b = t.getBBox(); top = Math.min(top, b.y); bot = Math.max(bot, b.y + b.height); });
      var dy = cy - (top + bot) / 2;
      if (Math.abs(dy) > 0.5) els.forEach(function (t) {
        t.setAttribute("transform", ((t.getAttribute("transform") || "") + " translate(0 " + dy.toFixed(2) + ")").trim());
      });
      a.setAttribute("data-pcc-centered", "1");
    });
    /* Military wheel halls: on /hub/ it was the 2nd SVG; it now lives on GATE M /military/ */
    var milWrap = document.querySelector(".pcc2-cal-rosace--mil-3d svg.pcc2-cal-svg");
    var milSvg = milWrap || svgs[1];
    if (milSvg) {
      milSvg.querySelectorAll(".pcc-gate-core").forEach(function (core) {
        var par = core.parentElement;
        if (!par || par.getAttribute("data-pcc-centered") === "1" || core.getAttribute("fill") !== "#6b7449") return;
        var cy = parseFloat(core.getAttribute("cy"));
        var els = Array.prototype.filter.call(par.children, function (t) {
          if (t.tagName === "text") return true;
          return t.tagName === "circle" && parseFloat(t.getAttribute("r")) < 40;
        });
        if (!els.length) return;
        var top = Infinity, bot = -Infinity;
        els.forEach(function (t) { var b = t.getBBox(); top = Math.min(top, b.y); bot = Math.max(bot, b.y + b.height); });
        var dy = cy - (top + bot) / 2;
        if (Math.abs(dy) > 0.5) els.forEach(function (t) {
          t.setAttribute("transform", ((t.getAttribute("transform") || "") + " translate(0 " + dy.toFixed(2) + ")").trim());
        });
        par.setAttribute("data-pcc-centered", "1");
      });
    }
    /* Center label: keep comfortably inside the inner ring (r 106) */
    var ct = civil.querySelector(".pcc-center-title");
    if (ct && ct.getAttribute("data-pcc-fit") !== "1") {
      var size = parseFloat(ct.getAttribute("font-size")) || 40;
      var maxW = 168;
      var w = ct.getBBox().width;
      if (w > maxW) {
        size = Math.max(20, Math.floor(size * maxW / w * 10) / 10);
        ct.setAttribute("font-size", size);
      } else if (size > 34) {
        ct.setAttribute("font-size", 34);
      }
      ct.setAttribute("data-pcc-fit", "1");
    }
  }
  function start() {
    run();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
    window.addEventListener("load", run);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
