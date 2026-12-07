/*! Pet Desk · AGENTS.md charter (2026-12-07 desk3): visible copy stays short.
    Each text-only .pd-lead / .pd-split longer than one sentence keeps its first sentence visible;
    the rest moves into a collapsed <details class="pd-more"> right after it. The same text, no retranslation.
    Re-runs when Desk scripts re-render a lead (alerts, crate, seats). No ids, hooks or API calls touched.
    On ≤480px, docks #ppc-lsw under the metro header (see petdesk-tickets.css). */
(function () {
  "use strict";
  var L = (document.documentElement.getAttribute("data-desk-lang") || document.documentElement.lang || "en").slice(0, 2);
  var MORE = { en: "More details", es: "Más detalles", fr: "Plus de détails", de: "Mehr Details", it: "Altri dettagli", ja: "詳細を表示" };
  var SUM = MORE[L] || MORE.en;
  function cut(s) {
    var re = /([.!?])\s+(?=\S)|([。！？])(?=\S)/g, m;
    while ((m = re.exec(s))) {
      var end = m.index + 1, head = s.slice(0, end), rest = s.slice(re.lastIndex).trim();
      if (head.length < 25 || rest.length < 15) continue;
      if (m[1]) { var w = /(\S+)[.!?]$/.exec(head); if (w && (w[1].length <= 2 || /\d$/.test(w[1]) || /^(e\.g|i\.e|etc|bzw|ca|usw|vgl|p\.ej|ecc|cf)$/i.test(w[1]))) continue; }
      return [head.trim(), rest];
    }
    return null;
  }
  function fold(el) {
    if (el.children.length) return;
    var txt = el.textContent.replace(/\s+/g, " ").trim();
    if (el.getAttribute("data-pd-short") === txt) return;
    var nx = el.nextElementSibling, det = nx && nx.classList && nx.classList.contains("pd-more") ? nx : null;
    var p = cut(txt);
    if (!p) { el.removeAttribute("data-pd-short"); return; }
    if (!det) {
      det = document.createElement("details"); det.className = "pd-more";
      var s = document.createElement("summary"); s.textContent = SUM; det.appendChild(s);
      det.appendChild(document.createElement("p"));
      el.insertAdjacentElement("afterend", det);
    }
    det.querySelector("p").textContent = p[1];
    el.setAttribute("data-pd-short", p[0]);
    el.textContent = p[0];
  }
  var queued = false;
  function run() {
    queued = false;
    var r = document.getElementById("main"); if (!r) return;
    Array.prototype.forEach.call(r.querySelectorAll(".pd-card .pd-lead, .pd-card .pd-split"), fold);
  }
  function later() { if (!queued) { queued = true; (window.requestAnimationFrame || setTimeout)(run); } }
  function placeLsw() {
    if (window.innerWidth > 480) return;
    var m = document.getElementById("ppc-metro"), l = document.getElementById("ppc-lsw");
    if (!l) return;
    var top = 86;
    if (m) {
      var r = m.getBoundingClientRect();
      top = Math.max(0, Math.round(r.top <= 0 ? r.height : r.bottom));
    }
    document.documentElement.style.setProperty("--pd-lsw-top", top + "px");
    document.documentElement.style.setProperty("--pd-lsw-h", Math.round(l.getBoundingClientRect().height || 24) + "px");
  }
  function init() {
    run();
    var r = document.getElementById("main");
    if (r && window.MutationObserver) new MutationObserver(later).observe(r, { childList: true, subtree: true, characterData: true });
    document.addEventListener("petdesk:render", later);
    placeLsw();
    window.addEventListener("resize", placeLsw);
    window.addEventListener("scroll", placeLsw, { passive: true });
    window.addEventListener("load", placeLsw);
    if (window.MutationObserver) new MutationObserver(placeLsw).observe(document.body, { childList: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
