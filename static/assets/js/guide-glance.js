/* guide-glance 20261129g1 — open the targeted section from At a glance cards or a hash. */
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
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a.glance__card");
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (href.charAt(0) !== "#") return;
    var id = decodeURIComponent(href.slice(1));
    if (!detailsFor(id)) return;
    e.preventDefault();
    if (history.replaceState) history.replaceState(null, "", "#" + id);
    else location.hash = id;
    openId(id, true);
  });
  window.addEventListener("hashchange", function () { fromHash(true); });
  fromHash(false);
})();
