/* PCC Lot 1A — published cabin constraint index badges on /airlines/compare/ (2026-12-29).
   Scores come only from the published-rule framework (C1–C5). Traveller reports are never scored. */
(function(){
  var DATA = {
    united:   {score:2, level:"low"},
    southwest:{score:4, level:"mod"},
    american: {score:6, level:"mod"},
    delta:    {score:6, level:"mod"},
    alaska:   {score:5, level:"mod"},
    hawaiian: {score:5, level:"mod"},
    lufthansa:{score:9, level:"high"}
  };
  var L = {
    en:{low:"Low published constraint",mod:"Moderate published constraint",high:"High published constraint"},
    fr:{low:"Contrainte publiée faible",mod:"Contrainte publiée modérée",high:"Contrainte publiée élevée"},
    de:{low:"Geringe veröffentlichte Anforderung",mod:"Mittlere veröffentlichte Anforderung",high:"Hohe veröffentlichte Anforderung"},
    es:{low:"Exigencia publicada baja",mod:"Exigencia publicada moderada",high:"Exigencia publicada alta"},
    it:{low:"Vincolo pubblicato basso",mod:"Vincolo pubblicato moderato",high:"Vincolo pubblicato alto"},
    ja:{low:"公表制約：低い",mod:"公表制約：中程度",high:"公表制約：高い"},
    ko:{low:"공개 제약 낮음",mod:"공개 제약 보통",high:"공개 제약 높음"}
  };
  function lang(){
    var l=(document.documentElement.getAttribute("lang")||"en").slice(0,2).toLowerCase();
    return L[l] ? l : "en";
  }
  function decorate(){
    var cols=document.querySelectorAll("#cmpBoard .cmp-col[data-slug]");
    for (var i=0;i<cols.length;i++){
      var col=cols[i], slug=col.getAttribute("data-slug"), d=DATA[slug];
      if(!d){ if(col.getAttribute("data-strictness")==="standard") col.setAttribute("data-strictness","unscored"); continue; }
      col.setAttribute("data-strictness", d.level);
      col.setAttribute("data-strictness-score", String(d.score));
      if(col.querySelector(".cmp-strict")) continue;
      var hd=col.querySelector(".cmp-col__hd") || col;
      var b=document.createElement("p");
      b.className="cmp-strict";
      b.setAttribute("data-level", d.level);
      b.innerHTML='<a href="#cabin-strictness" style="color:inherit;text-decoration:none">'+L[lang()][d.level]+' · '+d.score+'/10</a>';
      hd.parentNode.insertBefore(b, hd.nextSibling);
    }
  }
  function boot(){
    var board=document.getElementById("cmpBoard");
    if(!board) return;
    decorate();
    if(window.MutationObserver){ new MutationObserver(decorate).observe(board,{childList:true}); }
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
