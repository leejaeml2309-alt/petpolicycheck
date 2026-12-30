/*! Progressive anchor opener for collapsed <details> sections. */
(function () {
  "use strict";
  function openForHash() {
    var raw = (location.hash || "").replace(/^#/, "");
    if (!raw) return;
    var id = raw;
    try { id = decodeURIComponent(raw); } catch (e) {}
    var el = document.getElementById(id);
    if (!el) return;
    var d = el.tagName === "DETAILS" ? el : (el.querySelector("details") || (el.closest ? el.closest("details") : null));
    if (d && !d.open) d.open = true;
    requestAnimationFrame(function () {
      try { el.scrollIntoView({ behavior: "auto", block: "start" }); } catch (e) {}
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", openForHash);
  } else {
    openForHash();
  }
  window.addEventListener("hashchange", openForHash);
})();
