/* PCC 2.0 Rosace <-> Side Photo Vignettes bidirectional hover sync + Military 7-lang labels (20261223cols) */
(function () {
  function init() {
    var stage = document.querySelector(".pcc2-rosace-stage");
    if (!stage) return;

    var cards = stage.querySelectorAll(".pcc2-gate-card[data-gate]");
    var gates = stage.querySelectorAll(".pcc-rosace-link[data-gate]");

    function setActive(gateId, on) {
      if (!gateId) return;
      for (var i = 0; i < cards.length; i++) {
        if (cards[i].getAttribute("data-gate") === gateId) {
          cards[i].classList.toggle("is-linked-hover", on);
        }
      }
      for (var j = 0; j < gates.length; j++) {
        if (gates[j].getAttribute("data-gate") === gateId) {
          gates[j].classList.toggle("is-linked-hover", on);
        }
      }
    }

    function bind(el) {
      var id = el.getAttribute("data-gate");
      if (!id) return;
      el.addEventListener("mouseenter", function () { setActive(id, true); });
      el.addEventListener("mouseleave", function () { setActive(id, false); });
      el.addEventListener("focus", function () { setActive(id, true); });
      el.addEventListener("blur", function () { setActive(id, false); });
    }

    for (var i = 0; i < cards.length; i++) bind(cards[i]);
    for (var j = 0; j < gates.length; j++) bind(gates[j]);

    // Military 7-language dynamic translation for ?lang=fr|de|it|ja|ko
    if (document.body.classList.contains("pcc2-mil")) {
      var MIL_I18N = {
        en: { M1: "Veterans", M2: "Service Dogs", M3: "PCS Moves", M4: "Working & Retired K9" },
        fr: { M1: "Vétérans", M2: "Chiens d'assistance", M3: "Mutations PCS", M4: "K9 actifs & retraités" },
        de: { M1: "Veteranen", M2: "Assistenzhunde", M3: "PCS-Umzüge", M4: "Aktive & K9 i.R." },
        es: { M1: "Veteranos", M2: "Perros de servicio", M3: "Mudanzas PCS", M4: "K9 en activo y retirados" },
        it: { M1: "Veterani", M2: "Cani da assistenza", M3: "Trasferimenti PCS", M4: "K9 in servizio e a riposo" },
        ja: { M1: "退役軍人", M2: "介助犬", M3: "PCS転勤・赴任", M4: "現役・引退K9" },
        ko: { M1: "참전용사", M2: "보조견", M3: "PCS 해외이전", M4: "현역·은퇴 K9" }
      };
      var qLang = "";
      try { qLang = (new URLSearchParams(location.search).get("lang") || "").slice(0, 2).toLowerCase(); } catch (e) {}
      var pMatch = location.pathname.match(/^\/(es|fr|de|it|ja|ko)(?=\/|$)/);
      var lang = pMatch ? pMatch[1] : (MIL_I18N[qLang] ? qLang : "en");
      var dict = MIL_I18N[lang];
      if (dict) {
        for (var k = 0; k < cards.length; k++) {
          var gid = cards[k].getAttribute("data-gate");
          var tEl = cards[k].querySelector(".pcc2-gate-card__title");
          if (gid && dict[gid] && tEl) tEl.textContent = dict[gid];
        }
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
