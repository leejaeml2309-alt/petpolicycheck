/*! Law tickets (preview 2026-12-01): a ticket opens a modal with the complete official passage.
    Without JavaScript the <details> ticket simply opens in place (same verbatim content). */
(function () {
  "use strict";
  function init() {
    var tickets = document.querySelectorAll("details.lt");
    if (!tickets.length || typeof HTMLDialogElement === "undefined") return;
    var dlg = document.createElement("dialog");
    dlg.className = "lt-dlg";
    dlg.setAttribute("aria-labelledby", "lt-dlg-h");
    dlg.innerHTML = '<div class="lt-dlg__head"><span class="lt__tag"></span><span class="lt__src"></span>' +
      '<button type="button" class="lt-dlg__x" aria-label="Close">\u00d7</button></div><h3 id="lt-dlg-h" class="lt-dlg__h"></h3><div class="lt-dlg__body lt__full"></div>';
    document.body.appendChild(dlg);
    var last = null;
    function close() { dlg.close(); }
    dlg.querySelector(".lt-dlg__x").addEventListener("click", close);
    dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });
    dlg.addEventListener("close", function () { if (last) last.focus(); });
    tickets.forEach(function (d) {
      var sum = d.querySelector("summary");
      sum.addEventListener("click", function (e) {
        e.preventDefault();
        var tag = d.querySelector(".lt__tag"), src = d.querySelector(".lt__src"), full = d.querySelector(".lt__full");
        var t = dlg.querySelector(".lt__tag");
        t.textContent = tag.textContent; t.setAttribute("data-k", tag.getAttribute("data-k"));
        dlg.querySelector(".lt__src").textContent = src.textContent;
        dlg.querySelector(".lt-dlg__h").textContent = d.querySelector(".lt__title").textContent;
        dlg.querySelector(".lt-dlg__body").innerHTML = full.innerHTML;
        last = sum;
        dlg.showModal();
        dlg.querySelector(".lt-dlg__x").focus();
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
