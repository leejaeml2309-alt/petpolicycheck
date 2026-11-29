/* guide-glance 20261129g3 — open a section when the URL hash points to it. */
(function () {
  function detailsFor(id) {
    if (!id) return null;
    var el = document.getElementById(id);
    if (!el) return null;
    if (el.tagName === "DETAILS") return el;
    return el.querySelector("details");
  }
  function openId(id, scroll) {
    var d = detailsFor(id);
    if (!d) return;
    d.open = true;
    if (scroll) {
      var host = d.closest(".gfold, .sources, [id]") || d;
      host.scrollIntoView({ block: "start", behavior: "smooth" });
    }
  }
  function fromHash(scroll) {
    if (!location.hash) return;
    openId(decodeURIComponent(location.hash.slice(1)), scroll);
  }
  window.addEventListener("hashchange", function () { fromHash(true); });
  fromHash(false);
})();
