/*! PetPolicyCheck site search — vanilla, no deps. Lazy-loads search-index.<lang>.json on first focus. */
(function (global) {
  "use strict";

  var TYPE_ORDER = ["Countries", "Cities", "Airports", "Transport", "Airlines", "Routes", "Guides", "Veterans", "Hotels", "Pro", "Tools", "Legal"];
  var MAX_RESULTS = 10;
  var TYPE_BOOST = {
    Countries: 80, Cities: 90, Airports: 70, Transport: 45,
    Airlines: 35, Routes: 30, Guides: 20, Veterans: 20,
    Hotels: 0, Pro: 8, Tools: 8, Legal: -50
  };
  var TYPE_LABELS = {
    en: {
      Countries: "Countries", Cities: "Cities", Airports: "Airports",
      Transport: "Transport", Airlines: "Airlines", Routes: "Routes",
      Hotels: "Hotels", Guides: "Guides", Veterans: "Veterans",
      Pro: "Pet Desk", Tools: "Tools", Legal: "Legal"
    },
    es: {
      Countries: "Países", Cities: "Ciudades", Airports: "Aeropuertos",
      Transport: "Transporte", Airlines: "Aerolíneas", Routes: "Rutas",
      Hotels: "Hoteles", Guides: "Guías", Veterans: "Veteranos",
      Pro: "Pet Desk", Tools: "Herramientas", Legal: "Legal"
    }    ,
    it: {
      Countries: "Paesi", Cities: "Città", Airports: "Aeroporti",
      Transport: "Trasporto", Airlines: "Compagnie aeree", Routes: "Percorsi",
      Hotels: "Hotel", Guides: "Guide", Veterans: "Veterani",
      Pro: "Pet Desk", Tools: "Strumenti", Legal: "Legale"
    },
    fr: {
      Countries: "Pays", Cities: "Villes", Airports: "Aéroports",
      Transport: "Transport", Airlines: "Compagnies aériennes", Routes: "Itinéraires",
      Hotels: "Hôtels", Guides: "Guides", Veterans: "Anciens combattants",
      Pro: "Pet Desk", Tools: "Outils", Legal: "Mentions légales"
    },
    de: {
      Countries: "Länder", Cities: "Städte", Airports: "Flughäfen",
      Transport: "Transport", Airlines: "Airlines", Routes: "Strecken",
      Hotels: "Hotels", Guides: "Leitfäden", Veterans: "Veteranen",
      Pro: "Pet Desk", Tools: "Tools", Legal: "Rechtliches"
    },
    ja: {
      Countries: "国", Cities: "都市", Airports: "空港",
      Transport: "交通", Airlines: "航空会社", Routes: "ルート",
      Hotels: "ホテル", Guides: "ガイド", Veterans: "退役軍人",
      Pro: "Pet Desk", Tools: "ツール", Legal: "法的情報"
    },
    ko: {"Countries": "국가", "Cities": "도시", "Airports": "공항", "Transport": "교통", "Airlines": "항공사", "Routes": "노선", "Hotels": "호텔", "Guides": "가이드", "Veterans": "참전용사·군인", "Pro": "Pet Desk", "Tools": "도구", "Legal": "법적 고지"}
  };
  var ICONS = {
    Routes: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3.5 12a8.5 8.5 0 1 1 15.4 4.9l1.6 1.6-1.4 1.4-1.6-1.6A8.5 8.5 0 0 1 3.5 12zm2 0a6.5 6.5 0 1 0 6.5-6.5A6.5 6.5 0 0 0 5.5 12zm5-4v4.2l3 1.8-.9 1.5-3.6-2.2V8z"/></svg>',
    Airlines: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21 16v-2l-8-5V3.5A1.5 1.5 0 0 0 11.5 2 1.5 1.5 0 0 0 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>',
    Countries: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2c1.7 0 3.3.5 4.6 1.4L12 12V4zm0 16a8 8 0 0 1-7.5-5.3L12 12l7.5 2.7A8 8 0 0 1 12 20z"/></svg>',
    Cities: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2C8 2 4.5 6 4.5 10.5 4.5 16 12 22 12 22s7.5-6 7.5-11.5C19.5 6 16 2 12 2zm0 8.5A2.5 2.5 0 1 1 14.5 8 2.5 2.5 0 0 1 12 10.5z"/></svg>',
    Airports: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21 16v-2l-8-5V3.5A1.5 1.5 0 0 0 11.5 2 1.5 1.5 0 0 0 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>',
    Transport: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2c-4.5 0-8 1.2-8 4v9c0 1.1.9 2 2 2h1a2 2 0 1 0 4 0h2a2 2 0 1 0 4 0h1c1.1 0 2-.9 2-2V6c0-2.8-3.5-4-8-4zM6.5 17.5A1.5 1.5 0 1 1 8 16a1.5 1.5 0 0 1-1.5 1.5zm11 0A1.5 1.5 0 1 1 19 16a1.5 1.5 0 0 1-1.5 1.5zM6 6h12v5H6z"/></svg>',
    Hotels: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 11V3h16v8h2v10h-2v-3H4v3H2V11h2zm2-6v6h4V5H6zm6 0v6h4V5h-4zm6 0v6h2V5h-2z"/></svg>',
    Tools: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22.7 19.3l-3.1-3.1a7.5 7.5 0 0 0-9.3-9.3L12 8.5l1.5 1.5 1.6-1.6a5.5 5.5 0 0 1 6.5 6.5L20 16.5l1.5 1.5 1.2-1.2zM3.5 13.5L2 15l7 7 1.5-1.5-7-7z"/></svg>',
    Guides: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm8 1.5V8h4.5L14 3.5zM8 12h8v2H8v-2zm0 4h8v2H8v-2z"/></svg>',
    Veterans: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2l2.4 7.2H22l-6 4.4 2.3 7.2L12 16.8 5.7 20.8 8 13.6 2 9.2h7.6z"/></svg>',
    Pro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 4h16v4H4zm0 6h16v10H4zm3 3v4h10v-4z"/></svg>',
    Legal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 5h18v2H3zm0 6h18v2H3zm0 6h12v2H3z"/></svg>'
  };
  var SEARCH_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M15.5 14h-.8l-.3-.3A6.5 6.5 0 1 0 14 15.5l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>';

  var cache = Object.create(null);

  function norm(s) {
    s = String(s || "");
    /* NFKC folds full-width Latin/digits and half-width kana (JA queries). */
    try { s = s.normalize("NFKC"); } catch (e) {}
    s = s.toLowerCase();
    try {
      s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    } catch (e) {}
    /* Keep Japanese kana and kanji (incl. NFD voiced marks) so /ja/ search can match unsegmented text by substring. */
    return s.replace(/[^a-z0-9+#.\s\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff-]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function tokens(s) {
    return norm(s).split(" ").filter(function (t) { return t.length > 0; });
  }

  function damerau(a, b) {
    var i, j, la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 2) return 99;
    var m = [];
    for (i = 0; i <= la; i++) {
      m[i] = [i];
    }
    for (j = 0; j <= lb; j++) m[0][j] = j;
    for (i = 1; i <= la; i++) {
      for (j = 1; j <= lb; j++) {
        var cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        m[i][j] = Math.min(
          m[i - 1][j] + 1,
          m[i][j - 1] + 1,
          m[i - 1][j - 1] + cost
        );
        if (i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) {
          m[i][j] = Math.min(m[i][j], m[i - 2][j - 2] + cost);
        }
      }
    }
    return m[la][lb];
  }

  function fuzzyOk(q, w) {
    if (!q || !w) return false;
    if (q === w) return true;
    // Tight: "paris" must not match "parks". Require length >= 6 and same first letter.
    if (q.charAt(0) !== w.charAt(0)) return false;
    var max = w.length >= 8 ? 2 : (w.length >= 6 ? 1 : 0);
    // 5-letter words: one missing/extra letter only ("japn" -> japan), never a swap ("parks" != paris).
    if (!max && w.length === 5 && q.length >= 4 && Math.abs(q.length - w.length) === 1) max = 1;
    if (!max) return false;
    return damerau(q, w) <= max;
  }

  /* Latin tokens match at a word start only ("esta" must not hit "attestation");
     Japanese text has no spaces, so kana/kanji tokens keep substring matching. */
  var CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
  function hasWord(hay, q) {
    if (!hay || !q) return false;
    if (CJK.test(q)) return hay.indexOf(q) !== -1;
    return (" " + hay.replace(/[-\/]/g, " ")).indexOf(" " + q.replace(/[-\/]/g, " ")) !== -1;
  }

  function expandQuery(toks, synonyms) {
    var out = toks.slice();
    var phrases = [];
    var seen = Object.create(null);
    var byToken = Object.create(null);
    toks.forEach(function (t) { seen[t] = 1; byToken[t] = []; });
    function addToken(x) {
      if (!x || seen[x]) return;
      // skip ultra-generic expansions that collide with airline names
      if (x === "united" || x === "states" || x === "airlines" || x === "airline") return;
      seen[x] = 1;
      out.push(x);
    }
    function addSynValue(s) {
      var n = norm(s);
      if (!n) return;
      if (n.indexOf(" ") !== -1 || n.indexOf("-") !== -1) phrases.push(n);
      tokens(n).forEach(addToken);
    }
    toks.forEach(function (t) {
      var syns = synonyms[t];
      if (!syns) return;
      syns.forEach(function (s) {
        addSynValue(s);
        var n = norm(s);
        tokens(n).forEach(function (x) {
          if (!x || x === t) return;
          if (!byToken[t]) byToken[t] = [];
          if (byToken[t].indexOf(x) === -1) byToken[t].push(x);
        });
        if (n && n.indexOf(" ") !== -1) {
          if (!byToken[t]) byToken[t] = [];
          if (byToken[t].indexOf(n) === -1) byToken[t].push(n);
        }
      });
    });
    var joined = toks.join(" ");
    Object.keys(synonyms).forEach(function (k) {
      if (k.indexOf(" ") === -1) return;
      if (joined.indexOf(k) !== -1 || k.split(" ").every(function (p) { return seen[p]; })) {
        synonyms[k].forEach(addSynValue);
        phrases.push(k);
      }
    });
    out._phrases = phrases;
    out._byToken = byToken;
    return out;
  }

  function typeLabel(type, lang) {
    var pack = TYPE_LABELS[lang] || TYPE_LABELS.en;
    return pack[type] || type;
  }

  function scorePage(page, qToks, qNorm, expanded) {
    var titleN = norm(page.t);
    var titleToks = tokens(page.t);
    var headN = norm(page.h || "");
    var headToks = tokens(page.h || "");
    var bodyN = norm(page.b || "");
    var urlN = norm(page.u);
    var rawPath = String(page.u || "").toLowerCase();
    var kws = (page.k || []).map(norm);
    var score = 0;
    var exactTitle = false;
    var phrases = expanded._phrases || [];
    var type = page.y || "Guides";

    var literal = false;
    if (titleN === qNorm || titleN.indexOf(qNorm) === 0) {
      score += 1200;
      exactTitle = true;
      literal = true;
    } else if (qNorm.length >= 4 && hasWord(titleN, qNorm)) {
      score += 900;
      exactTitle = true;
      literal = true;
    }
    // Accent / ES aliases: «Londres» matches a title that STARTS with London.
    // Do not treat related places (france, cdg) as a title-exact hit on "Nice — France".
    if (!exactTitle) {
      var aliases = (expanded._phrases || []).concat(expanded.filter ? expanded.filter(function (x) { return x && x !== qNorm; }) : []);
      aliases.forEach(function (al) {
        if (exactTitle || !al || al.length < 4 || /^[a-z]{3}$/.test(al)) return;
        if (titleN === al || titleN.indexOf(al + " ") === 0 || titleN.indexOf(al + "—") === 0 || titleN.indexOf(al + " -") === 0 || titleToks[0] === al) {
          score += 1200;
          exactTitle = true;
        }
      });
    }

    var slugPath = rawPath.split("#")[0];
    /* norm() drops "/", so the slug comes from the raw path: /countries/usa-map.html -> "usa map". */
    var slug = rawPath.indexOf("#") === -1 ? slugPath.replace(/\/index\.html$/, "").replace(/\/$/, "").replace(/^.*\//, "").replace(/\.html$/, "").replace(/-/g, " ") : "";
    if (slug && slug === qNorm) {
      score += 1100;
      exactTitle = true;
      literal = true;
    }

    phrases.forEach(function (ph) {
      var ph2 = ph.replace(/-/g, " ");
      if (titleN === ph2 || titleN.indexOf(ph2) === 0) {
        score += 700;
        exactTitle = true;
      }
    });

    function bestField(qt) {
      if (!qt) return null;
      if (titleToks.indexOf(qt) !== -1) return "title";
      if (hasWord(titleN, qt) || titleToks.some(function (t) { return t.indexOf(qt) === 0; })) return "title-prefix";
      if (headToks.indexOf(qt) !== -1) return "head";
      if (hasWord(headN, qt) || headToks.some(function (t) { return t.indexOf(qt) === 0; })) return "head-prefix";
      if (kws.indexOf(qt) !== -1) return "kw";
      if (kws.some(function (k) { return k.indexOf(qt) === 0; })) return "kw-prefix";
      if (urlN.indexOf(qt) !== -1 || slugPath.indexOf(qt) !== -1) return "url";
      if (hasWord(bodyN, qt)) return "body";
      if (titleToks.some(function (t) { return fuzzyOk(qt, t); }) ||
          headToks.some(function (t) { return fuzzyOk(qt, t); }) ||
          kws.some(function (k) { return fuzzyOk(qt, k); })) return "fuzzy";
      return null;
    }

    var FIELD_SCORE = {
      title: 280, "title-prefix": 180,
      head: 160, "head-prefix": 100,
      kw: 150, "kw-prefix": 90,
      url: 50, body: 40, fuzzy: 20
    };

    var missing = false;
    qToks.forEach(function (qt) {
      var f = bestField(qt);
      if (!f) {
        // Only synonyms of THIS token (not the whole query) may satisfy AND.
        // Otherwise "new york" → jfk would make any JFK mention satisfy "york".
        var synHit = false;
        var syns = (expanded && expanded._byToken && expanded._byToken[qt]) || [];
        syns.forEach(function (et) {
          if (synHit || et === qt) return;
          if (bestField(et)) synHit = true;
        });
        if (!synHit) missing = true;
        return;
      }
      score += FIELD_SCORE[f] || 0;
      // IATA boost: only real airport codes, never common words like "new"
      var IATA_STOP = {new:1,the:1,and:1,for:1,you:1,all:1,any:1,but:1,not:1,are:1,was:1,usa:1,use:1,our:1,out:1,off:1,can:1,may:1,per:1,pro:1,pet:1,cat:1,dog:1,faq:1};
      if (qt.length === 3 && !IATA_STOP[qt] && (type === "Airports" || /\/airport\//.test(rawPath) || /#[a-z]*hubs/.test(rawPath))) {
        if (rawPath.indexOf("/" + qt) !== -1 || kws.indexOf(qt) !== -1 || titleToks.indexOf(qt) !== -1) score += 400;
      }
    });
    if (missing) return { score: 0, exact: false };

    expanded.forEach(function (et) {
      if (qToks.indexOf(et) !== -1) return;
      var f = bestField(et);
      if (!f) return;
      score += Math.round((FIELD_SCORE[f] || 0) * 0.45);
    });

    // Breed / snub-nosed guide should win for pug/bulldog/brachy queries
    var breedToks = {pug:1, bulldog:1, frenchie:1, persian:1, brachy:1, brachycephalic:1, "snub-nosed":1, "short-nosed":1};
    var wantsBreed = qToks.some(function (t) { return breedToks[t]; }) ||
      (expanded._phrases || []).some(function (ph) { return /snub|brachy|short-nosed/.test(ph); }) ||
      expanded.some(function (t) { return breedToks[t]; });
    if (wantsBreed && String(page.u).indexOf("snub-nosed") !== -1) {
      score += 2000;
      exactTitle = true;
    }

    if (type === "Airlines" && qToks.length === 1 && qToks[0].length <= 3) {
      if (kws.indexOf(qToks[0]) !== -1) score += 300;
    }

    score += (TYPE_BOOST[type] != null ? TYPE_BOOST[type] : 0);
    /* A country's rules page outranks its map page and the city entries that merely end in the country name. */
    if (type === "Countries" && /\/countries\/[a-z-]+\.html$/.test(slugPath) && !/-map\.html$/.test(slugPath)) score += 25;
    /* exact: 2 = the typed words themselves start the title or equal the page slug,
       1 = only a synonym/alias matched the title ("jfk" -> "New York City"), 0 = none. */
    return { score: score, exact: literal ? 2 : (exactTitle ? 1 : 0) };
  }

  /* Typo tolerance: a word that starts no indexed title/keyword word ("japn") is replaced by the
     closest frequent indexed word ("japan"), then the normal ranking runs on the corrected query. */
  function vocab(index) {
    if (index.__vocab) return index.__vocab;
    var v = Object.create(null);
    (index.pages || []).forEach(function (p) {
      tokens(p.t).concat((p.k || []).map(norm)).forEach(function (w) {
        if (w.length >= 4 && !CJK.test(w) && w.indexOf(" ") === -1) v[w] = (v[w] || 0) + 1;
      });
    });
    index.__vocab = v;
    return v;
  }
  function correct(index, qNorm) {
    var v = vocab(index), words = Object.keys(v), changed = false;
    var out = qNorm.split(" ").map(function (t) {
      if (t.length < 4 || CJK.test(t) || (index.synonyms && index.synonyms[t])) return t;
      for (var i = 0; i < words.length; i++) if (words[i].indexOf(t) === 0) return t;
      var best = null, bestN = -1;
      words.forEach(function (w) {
        if (fuzzyOk(t, w) && v[w] > bestN) { best = w; bestN = v[w]; }
      });
      if (best) { changed = true; return best; }
      return t;
    }).join(" ");
    return changed ? out : qNorm;
  }


  /* Question-aware search helpers (7 languages: EN, FR, DE, ES, IT, JA, KO) */
  var Q_STOP = {
    can:1,my:1,a:1,an:1,the:1,in:1,on:1,to:1,for:1,with:1,of:1,me:1,i:1,do:1,does:1,is:1,are:1,
    how:1,much:1,what:1,which:1,where:1,when:1,rules:1,rule:1,policy:1,policies:1,
    pet:1,pets:1,dog:1,dogs:1,cat:1,cats:1,animal:1,animals:1,fly:1,flying:1,flight:1,flights:1,
    travel:1,traveling:1,travelling:1,bring:1,bringing:1,take:1,taking:1,allow:1,allowed:1,need:1,require:1,required:1,area:1,areas:1,zone:1,zones:1,
    mon:1,ma:1,mes:1,un:1,une:1,le:1,la:1,les:1,en:1,dans:1,sur:1,pour:1,avec:1,de:1,du:1,des:1,
    comment:1,combien:1,peut:1,peux:1,est:1,sont:1,quel:1,quelle:1,quelles:1,regles:1,regle:1,
    chien:1,chiens:1,chat:1,chats:1,animaux:1,voyager:1,avion:1,prendre:1,emmener:1,autorise:1,
    mein:1,meine:1,ein:1,eine:1,der:1,die:1,das:1,im:1,mit:1,fur:1,von:1,wie:1,viel:1,darf:1,kann:1,ist:1,sind:1,welche:1,
    regeln:1,hund:1,hunde:1,katze:1,katzen:1,haustier:1,haustiere:1,fliegen:1,reisen:1,mitnehmen:1,erlaubt:1,
    mi:1,mis:1,el:1,los:1,las:1,con:1,para:1,del:1,como:1,cuanto:1,puede:1,puedo:1,es:1,son:1,que:1,reglas:1,
    perro:1,perros:1,gato:1,gatos:1,mascota:1,mascotas:1,volar:1,viajar:1,llevar:1,
    il:1,lo:1,gli:1,per:1,di:1,come:1,quanto:1,puo:1,posso:1,sono:1,quali:1,regole:1,
    cane:1,cani:1,gatto:1,gatti:1,volare:1,viaggiare:1,portare:1
  };
  var Q_TOPICS = {
    cabin: ["cabin","incabin","in-cabin","petc","cabine","kabine","cabina","機内","기내"],
    cargo: ["cargo","hold","avih","checked","soute","frachtraum","bodega","stiva","貨物","화물","위탁"],
    crate: ["crate","carrier","kennel","cage","underseat","under-seat","size","sizes","dimensions","caisse","sac","taille","transportbox","masse","transportin","medidas","trasportino","dimensioni","クレート","キャリー","ケージ","케이지","이동장","크기"],
    fees: ["fee","fees","cost","costs","price","budget","tarif","tarifs","prix","frais","gebuhr","gebuhren","kosten","preis","tarifa","costo","precio","tariffa","prezzo","料金","費用","요금","비용"],
    titer: ["titer","titre","rnatt","favn","blood","serologie","titrage","antikorper","bluttest","titulacion","titolazione","抗体価","血液検査","항체가","혈액검사"],
    cdc: ["cdc"],
    relief: ["relief","toilet","pipi","lounge","릴리프","トイレ"],
    vet: ["vet","vets","veterinarian","clinic","veterinaire","tierarzt","veterinario","動物病院","동물병원","수의사"],
    ret: ["return","returning","retour","ruckkehr","regreso","rientro","帰国","귀국"],
    rabies: ["rabies","rage","tollwut","rabia","rabbia","microchip","puce","quarantine","quarantaine","quarantane","cuarentena","quarantena","狂犬病","検疫","광견병","검역"]
  };
  var TOPIC_WORD = Object.create(null);
  Object.keys(Q_TOPICS).forEach(function (k) {
    Q_TOPICS[k].forEach(function (w) { TOPIC_WORD[w] = k; });
  });
  var KO_ALIASES = {
    "델타":"delta","유나이티드":"united","아메리칸":"american","알래스카":"alaska","루프트한자":"lufthansa",
    "에어프랑스":"air france","영국항공":"british airways","에미레이트":"emirates","터키항공":"turkish",
    "싱가포르항공":"singapore airlines","일본항공":"jal","전일본공수":"ana",
    "미국":"usa","프랑스":"france","일본":"japan","캐나다":"canada","영국":"uk","한국":"south korea",
    "대한민국":"south korea","멕시코":"mexico","호주":"australia","독일":"germany","스페인":"spain",
    "하와이":"hawaii","파리":"paris","도쿄":"tokyo","서울":"seoul","인천":"icn","기내":"cabin",
    "화물":"cargo","위탁":"cargo","케이지":"crate","이동장":"crate","요금":"fees","비용":"fees",
    "항체가":"titer","광견병":"rabies","검역":"quarantine","수의사":"vet","귀국":"return","릴리프":"relief"
  };

  function detectTopics(toks, raw) {
    var out = Object.create(null);
    toks.forEach(function (t) {
      if (TOPIC_WORD[t]) out[TOPIC_WORD[t]] = 1;
    });
    Object.keys(Q_TOPICS).forEach(function (k) {
      Q_TOPICS[k].forEach(function (w) {
        if (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(w) && raw.indexOf(w) !== -1) out[k] = 1;
      });
    });
    return out;
  }

  function applyKoAliases(q) {
    if (!/[\uac00-\ud7af]/.test(q)) return q;
    var s = q;
    Object.keys(KO_ALIASES).forEach(function (k) {
      if (s.indexOf(k) !== -1) s = s.split(k).join(" " + KO_ALIASES[k] + " ");
    });
    return s;
  }

  function anchorForResult(page, topics) {
    var u = String(page.u || "");
    if (u.indexOf("#") !== -1) return u;
    if (/\/airlines\/(?:delta|united)\.html$/.test(u) && (topics.cabin || topics.cargo || topics.fees || topics.crate)) {
      return u + "#pet-facts";
    }
    var airM = u.match(/\/airport\/([A-Z0-9]{3})\/?$/i);
    if (airM) {
      var code = airM[1].toUpperCase();
      if (topics.relief) return u + "#relief-" + code;
      if (topics.cargo) return u + "#cargo-" + code;
      if (topics.vet) return u + "#vet-" + code;
    }
    if (/\/countries\/[a-z-]+\.html$/.test(u) && !/-map\.html$/.test(u)) {
      if (u.indexOf("/usa.html") !== -1 && (topics.cdc || topics.rabies || topics.ret)) return u + "#federal";
      if (topics.ret && u.indexOf("/usa.html") === -1) return u + "#return";
      if (topics.vet) return u + "#vets";
    }
    if (/\/cdc-dog-import-form\/?$/.test(u)) return u + "#short-answer";
    if (/\/pet-travel-cost\/?$/.test(u) && topics.fees) return u + "#glance-title";
    if (/\/products\/under-seat-carrier-size-by-airline\.html$/.test(u) && topics.crate) return u + "#carrier-sizes";
    if (/\/how-to-fly-with-a-pet\/?$/.test(u) && topics.cabin) return u + "#short-answer";
    if (/\/dog-over-8kg\/?$/.test(u) && topics.cargo) return u + "#s2";
    return u;
  }

  function search(index, query) {
    var raw = applyKoAliases(String(query || ""));
    var qNorm = norm(raw);
    if (!qNorm) return [];
    qNorm = correct(index, qNorm);
    var allToks = tokens(qNorm);
    var topics = detectTopics(allToks, raw);
    var nonStop = allToks.filter(function (t) { return !Q_STOP[t]; });
    var workingToks = nonStop.length ? nonStop : allToks;
    var entityToks = workingToks.filter(function (t) { return !TOPIC_WORD[t]; });
    var hasTopics = Object.keys(topics).length > 0;
    var scoreToks = (entityToks.length && hasTopics) ? entityToks : workingToks;
    var scoreNorm = scoreToks.join(" ");
    var expanded = expandQuery(scoreToks, index.synonyms || {});
    var scored = [];
    (index.pages || []).forEach(function (p) {
      var r = scorePage(p, scoreToks, scoreNorm, expanded);
      var sc = r.score;
      var ex = r.exact;
      var u = String(p.u || "");
      if (sc > 0 && hasTopics) {
        if ((topics.cabin || topics.cargo || topics.fees) && p.y === "Airlines") sc += 180;
        if ((topics.titer || topics.rabies || topics.ret) && p.y === "Countries") sc += 180;
        if ((topics.relief || topics.vet) && p.y === "Airports") sc += 220;
        if (topics.cdc && u.indexOf("cdc-dog-import-form") !== -1) { sc += 1800; ex = 2; }
        if (topics.crate && !entityToks.length && (u.indexOf("crate-calculator") !== -1 || u.indexOf("under-seat-carrier-size") !== -1)) { sc += 1400; ex = 2; }
        if (topics.fees && !entityToks.length && (u.indexOf("pet-travel-cost") !== -1 || u.indexOf("/planner/") !== -1)) { sc += 1400; ex = 2; }
        if (topics.titer && !entityToks.length && u.indexOf("/passport/") !== -1) { sc += 1200; ex = 2; }
      } else if (sc === 0 && !entityToks.length && hasTopics) {
        if (topics.cdc && u.indexOf("cdc-dog-import-form") !== -1) { sc = 1800; ex = 2; }
        else if (topics.crate && (u.indexOf("crate-calculator") !== -1 || u.indexOf("under-seat-carrier-size") !== -1)) { sc = 1400; ex = 2; }
        else if (topics.fees && (u.indexOf("pet-travel-cost") !== -1 || u.indexOf("/planner/") !== -1)) { sc = 1400; ex = 2; }
        else if (topics.cabin && u.indexOf("how-to-fly-with-a-pet") !== -1) { sc = 1200; ex = 1; }
        else if (topics.cargo && u.indexOf("dog-over-8kg") !== -1) { sc = 1200; ex = 1; }
        else if (topics.titer && u.indexOf("/passport/") !== -1) { sc = 1200; ex = 1; }
      }
      if (sc > 0) {
        var targetU = hasTopics ? anchorForResult(p, topics) : p.u;
        var outPage = targetU !== p.u ? Object.assign({}, p, { u: targetU }) : p;
        scored.push({ page: outPage, score: sc, exact: ex });
      }
    });
    scored.sort(function (a, b) {
      if (b.exact !== a.exact) return b.exact - a.exact;
      if (b.score !== a.score) return b.score - a.score;
      return TYPE_ORDER.indexOf(a.page.y) - TYPE_ORDER.indexOf(b.page.y);
    });
    // Drop only exact URL+title duplicates. CDG and ORY may share #hubs;
    // "Paris — France" may share the country URL.
    var seen = Object.create(null);
    var uniq = [];
    scored.forEach(function (r) {
      var key = r.page.u + "\t" + r.page.t;
      if (seen[key]) return;
      seen[key] = 1;
      uniq.push(r);
    });
    return uniq.slice(0, MAX_RESULTS);
  }

  function group(results) {
    // Keep score order. A type label is shown when the type changes, but
    // weaker same-type hits (Nice/Lyon for « Paris ») must not jump above
    // stronger airports or the country page.
    var out = [];
    results.forEach(function (r) {
      var y = r.page.y || "Guides";
      if (!out.length || out[out.length - 1].type !== y) {
        out.push({ type: y, items: [r] });
      } else {
        out[out.length - 1].items.push(r);
      }
    });
    return out;
  }

  function assetBase(el) {
    var explicit = el.getAttribute("data-index-base");
    if (explicit) return explicit.replace(/\/?$/, "/");
    var scripts = document.querySelectorAll("script[src*='site-search.js']");
    var src = scripts.length ? scripts[scripts.length - 1].getAttribute("src") : "";
    if (src) {
      return src.replace(/site-search\.js.*$/, "");
    }
    return "/assets/";
  }

  var UI = {
    en: {
      clear: "Clear search",
      placeholder: "Search the site…",
      none: "No matches for “{q}”",
      statusOne: "1 suggestion",
      statusMany: "{n} suggestions",
      unavailable: "Search index unavailable"
    },
    es: {
      clear: "Borrar búsqueda",
      placeholder: "Buscar aerolíneas, rutas, hoteles…",
      none: "Sin resultados para “{q}”",
      statusOne: "1 sugerencia",
      statusMany: "{n} sugerencias",
      unavailable: "Índice de búsqueda no disponible"
    },
    it: {
      clear: "Cancella la ricerca",
      placeholder: "Cerca compagnie, percorsi, hotel…",
      none: "Nessun risultato per “{q}”",
      statusOne: "1 suggerimento",
      statusMany: "{n} suggerimenti",
      unavailable: "Indice di ricerca non disponibile"
    },
    fr: {
      clear: "Effacer la recherche",
      placeholder: "Rechercher compagnies, trajets, hôtels…",
      none: "Aucun résultat pour «{q}»",
      statusOne: "1 suggestion",
      statusMany: "{n} suggestions",
      unavailable: "Index de recherche indisponible"
    },
    de: {
      clear: "Suche löschen",
      placeholder: "Airlines, Strecken, Hotels suchen…",
      none: "Keine Ergebnisse für „{q}“",
      statusOne: "1 Vorschlag",
      statusMany: "{n} Vorschläge",
      unavailable: "Suchindex nicht verfügbar"
    },
    ja: {
      clear: "検索をクリア",
      placeholder: "航空会社、ルート、ホテルを検索…",
      none: "「{q}」に一致する結果はありません",
      statusOne: "候補1件",
      statusMany: "候補{n}件",
      unavailable: "検索インデックスを利用できません"
    },
    ko: {"clear": "검색어 지우기", "placeholder": "항공사, 노선, 호텔을 검색해 주십시오…", "none": "“{q}”에 대한 검색 결과가 없습니다", "statusOne": "추천 결과 1건", "statusMany": "추천 결과 {n}건", "unavailable": "검색 색인을 사용할 수 없습니다"}
  };

  function uiFor(lang) {
    return UI[lang] || UI.en;
  }

  function detectLang(root) {
    var fromRoot = root && root.getAttribute("data-lang");
    var fromHtml = document.documentElement.getAttribute("data-ppc-locale") || document.documentElement.lang;
    var lang = (fromRoot || fromHtml || "en").split("-")[0].toLowerCase();
    if (lang === "es" || lang === "en" || lang === "it" || lang === "fr" || lang === "de" || lang === "ja" || lang === "ko") return lang;
    return "en";
  }

  function loadIndex(base, lang) {
    var key = lang;
    if (cache[key]) return cache[key];
    var idxLang = lang === "ko" ? "en" : lang;
    var url = base + "search-index." + idxLang + ".json";
    cache[key] = fetch(url, { credentials: "same-origin" })
      .then(function (r) {
        if (!r.ok) throw new Error("index " + r.status);
        return r.json();
      })
      .catch(function (err) {
        delete cache[key];
        throw err;
      });
    return cache[key];
  }

  function relativeUrl(fromPath, absPath) {
    // Keep absolute-from-root paths; browsers resolve from site root on GH Pages
    return absPath;
  }

  function buildDom(root, opts) {
    opts = opts || {};
    var lang = opts.lang || detectLang(root);
    var uiStr = uiFor(lang);
    var hero = !!opts.hero || root.classList.contains("ppc-search--hero");
    root.classList.add("ppc-search");
    if (hero) root.classList.add("ppc-search--hero");
    root.setAttribute("data-lang", lang);
    root.innerHTML =
      '<div class="ppc-search__box">' +
        '<span class="ppc-search__ico" aria-hidden="true">' + SEARCH_ICO + "</span>" +
        '<input class="ppc-search__input" type="search" autocomplete="off" spellcheck="false" ' +
          'role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="' + root.id + '-list" ' +
          'aria-haspopup="listbox" aria-label="' + (opts.placeholder || uiStr.placeholder) + '" ' +
          'placeholder="' + (opts.placeholder || uiStr.placeholder) + '">' +
        '<button type="button" class="ppc-search__clear" aria-label="' + uiStr.clear + '">×</button>' +
      "</div>" +
      '<div class="ppc-search__panel" id="' + root.id + '-panel" hidden>' +
        '<p class="ppc-search__status" role="status" aria-live="polite"></p>' +
        '<div class="ppc-search__results" id="' + root.id + '-list" role="listbox"></div>' +
      "</div>";
    return {
      input: root.querySelector(".ppc-search__input"),
      clear: root.querySelector(".ppc-search__clear"),
      panel: root.querySelector(".ppc-search__panel"),
      status: root.querySelector(".ppc-search__status"),
      results: root.querySelector(".ppc-search__results"),
      lang: lang,
      uiStr: uiStr
    };
  }

  function render(ui, root, results, query) {
    var box = ui.results;
    box.innerHTML = "";
    if (!query) {
      ui.status.textContent = "";
      close(ui, root);
      return;
    }
    var uiStr = ui.uiStr || uiFor(ui.lang || detectLang(root));
    if (!results.length) {
      ui.status.textContent = uiStr.none.replace("{q}", query);
      box.innerHTML = "";
      open(ui, root);
      return;
    }
    ui.status.textContent = results.length === 1
      ? uiStr.statusOne
      : uiStr.statusMany.replace("{n}", String(results.length));
    var groups = group(results);
    groups.forEach(function (g) {
      var sec = document.createElement("div");
      sec.className = "ppc-search__group";
      var lab = document.createElement("p");
      lab.className = "ppc-search__group-label";
      lab.textContent = typeLabel(g.type, ui.lang || "en");
      sec.appendChild(lab);
      var ul = document.createElement("div");
      ul.className = "ppc-search__list";
      g.items.forEach(function (r) {
        var a = document.createElement("a");
        a.className = "ppc-search__item";
        a.setAttribute("role", "option");
        a.setAttribute("aria-selected", "false");
        a.dataset.type = r.page.y;
        a.href = relativeUrl(location.pathname, r.page.u);
        a.innerHTML =
          '<span class="ppc-search__type">' + (ICONS[r.page.y] || ICONS.Guides) + "</span>" +
          '<span class="ppc-search__title"></span>' +
          '<span class="ppc-search__meta"></span>';
        a.querySelector(".ppc-search__title").textContent = r.page.t;
        a.querySelector(".ppc-search__meta").textContent = typeLabel(r.page.y, ui.lang || "en");
        ul.appendChild(a);
      });
      sec.appendChild(ul);
      box.appendChild(sec);
    });
    open(ui, root);
    setActive(ui, 0);
  }

  function optionsOf(ui) {
    return Array.prototype.slice.call(ui.results.querySelectorAll(".ppc-search__item"));
  }

  function setActive(ui, idx) {
    var opts = optionsOf(ui);
    if (!opts.length) return -1;
    if (idx < 0) idx = opts.length - 1;
    if (idx >= opts.length) idx = 0;
    opts.forEach(function (el, i) {
      el.setAttribute("aria-selected", i === idx ? "true" : "false");
    });
    opts[idx].scrollIntoView({ block: "nearest" });
    ui.input.setAttribute("aria-activedescendant", opts[idx].id || "");
    opts.forEach(function (el, i) {
      if (!el.id) el.id = ui.input.id + "-opt-" + i;
    });
    ui.input.setAttribute("aria-activedescendant", opts[idx].id);
    return idx;
  }

  function open(ui, root) {
    root.classList.add("is-open");
    ui.panel.hidden = false;
    ui.input.setAttribute("aria-expanded", "true");
  }

  function close(ui, root) {
    root.classList.remove("is-open");
    ui.panel.hidden = true;
    ui.input.setAttribute("aria-expanded", "false");
    ui.input.removeAttribute("aria-activedescendant");
  }

  function activeIndex(ui) {
    var opts = optionsOf(ui);
    return opts.findIndex(function (el) { return el.getAttribute("aria-selected") === "true"; });
  }

  function goActive(ui) {
    var opts = optionsOf(ui);
    var i = activeIndex(ui);
    if (i < 0 && opts[0]) i = 0;
    if (i >= 0 && opts[i]) {
      location.href = opts[i].href;
      return true;
    }
    return false;
  }

  function mount(root, opts) {
    if (!root || root.__ppcSearch) return root.__ppcSearch;
    if (!root.id) root.id = "ppc-search-" + Math.random().toString(36).slice(2, 8);
    var lang = (opts && opts.lang) || detectLang(root);
    var ui = buildDom(root, Object.assign({}, opts || {}, { lang: lang }));
    ui.input.id = root.id + "-input";
    var base = assetBase(root);
    var indexPromise = null;
    var lastResults = [];
    var active = 0;
    var debounce = null;

    function ensureIndex() {
      if (!indexPromise) indexPromise = loadIndex(base, lang);
      return indexPromise;
    }

    function run() {
      var q = ui.input.value;
      root.classList.toggle("is-filled", q.length > 0);
      ensureIndex().then(function (index) {
        lastResults = search(index, q);
        render(ui, root, lastResults, norm(q) ? q.trim() : "");
        active = 0;
      }).catch(function () {
        ui.status.textContent = (ui.uiStr || uiFor(lang)).unavailable;
        open(ui, root);
      });
    }

    var box = root.querySelector(".ppc-search__box");
    if (box) {
      box.addEventListener("click", function (e) {
        if (e.target !== ui.input) ui.input.focus();
      });
    }
    ui.input.addEventListener("focus", function () { ensureIndex(); if (ui.input.value) run(); });
    ui.input.addEventListener("input", function () {
      clearTimeout(debounce);
      debounce = setTimeout(run, 60);
    });
    ui.clear.addEventListener("click", function () {
      ui.input.value = "";
      root.classList.remove("is-filled");
      close(ui, root);
      ui.input.focus();
    });
    ui.input.addEventListener("keydown", function (e) {
      var opts = optionsOf(ui);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!root.classList.contains("is-open")) run();
        active = setActive(ui, activeIndex(ui) + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        active = setActive(ui, activeIndex(ui) - 1);
      } else if (e.key === "Enter") {
        if (root.classList.contains("is-open") && opts.length) {
          e.preventDefault();
          goActive(ui);
        }
      } else if (e.key === "Escape") {
        if (root.classList.contains("is-open")) {
          e.preventDefault();
          close(ui, root);
        }
      }
    });
    document.addEventListener("click", function (e) {
      if (!root.contains(e.target)) close(ui, root);
    });

    var api = {
      search: function (q) {
        return ensureIndex().then(function (index) { return search(index, q); });
      },
      focus: function () { ui.input.focus(); },
      close: function () { close(ui, root); }
    };
    root.__ppcSearch = api;
    return api;
  }

  function injectHeaderSearch() {
    if (document.querySelector("[data-ppc-search], .ppc-header-search")) return;
    var wrap = document.querySelector("header.top .wrap, header.map-nav .wrap");
    if (!wrap) return;
    var el = document.createElement("div");
    el.className = "ppc-header-search";
    el.setAttribute("data-ppc-search", "header");
    var lang = detectLang(el);
    el.setAttribute("data-lang", lang);
    wrap.appendChild(el);
    mount(el, { lang: lang });
  }

  function autoMount() {
    document.querySelectorAll("[data-ppc-search]").forEach(function (el) {
      mount(el, {
        hero: el.getAttribute("data-ppc-search") === "hero",
        placeholder: el.getAttribute("data-placeholder") || undefined,
        lang: el.getAttribute("data-lang") || detectLang(el)
      });
    });
    injectHeaderSearch();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoMount);
  } else {
    autoMount();
  }

  global.PPCSearch = {
    mount: mount,
    search: search,
    norm: norm,
    loadIndex: loadIndex,
    _internal: { damerau: damerau, expandQuery: expandQuery, group: group }
  };
})(typeof window !== "undefined" ? window : globalThis);
