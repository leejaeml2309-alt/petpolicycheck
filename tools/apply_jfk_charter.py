#!/usr/bin/env python3
"""Apply Marc's definitive PCC 2.0 charter (ask-ee5rlb + CHARTE-PLANS-AEROPORTS-PCC2.md) to JFK
while preserving JFK's central AirTrain loop + ALL/T1/T4/T5/T7/T8 interactive filters."""
import os, re, shutil

WT = "/workspace/wt-pcc2-svg-lot3a-na-20261224"

# 1. Patch ppc-jfk-blueprint.js (site/ + static/)
js_site = os.path.join(WT, "site/assets/js/ppc-jfk-blueprint.js")
js_stat = os.path.join(WT, "static/assets/js/ppc-jfk-blueprint.js")
js = open(js_site, "r", encoding="utf-8").read()

# 1a. Upgrade routeBadge to bright magenta #FF2E88 + #061c3d outline + bold white text
old_badge = """  function routeBadge(n, x, y, r, font) {
    r = r || 9;
    font = font || 11;
    return (
      '<g class="jfk-badge" transform="translate(' + x + " " + y + ')">' +
        '<circle r="' + r + '" fill="#38e8ff" stroke="#072448" stroke-width="' + (r > 14 ? 2.2 : 1.25) + '"/>' +
        '<text class="t-badge" text-anchor="middle" y="' + (font * 0.36).toFixed(1) + '" font-size="' + font + '" font-weight="800">' + n + "</text>" +
      "</g>"
    );
  }"""

new_badge = """  function routeBadge(n, x, y, r, font) {
    r = r || 10;
    font = font || 11.5;
    return (
      '<g class="jfk-badge" transform="translate(' + x + " " + y + ')">' +
        '<circle r="' + r + '" fill="#FF2E88" stroke="#061c3d" stroke-width="' + (r > 14 ? 2.6 : 1.8) + '"/>' +
        '<text class="t-badge" fill="#ffffff" text-anchor="middle" y="' + (font * 0.36).toFixed(1) + '" font-size="' + font + '" font-weight="800">' + n + "</text>" +
      "</g>"
    );
  }

  function jfkBevelBadge(x, y, text, borderCol, ax, ay) {
    var bw = Math.max(76, text.length * 6.2 + 18), bh = 21, c = 5;
    var x0 = x - bw / 2, y0 = y - bh / 2, x1 = x + bw / 2, y1 = y + bh / 2;
    var poly = (x0+c).toFixed(1)+","+y0.toFixed(1)+" "+(x1-c).toFixed(1)+","+y0.toFixed(1)+" "+
      x1.toFixed(1)+","+(y0+c).toFixed(1)+" "+x1.toFixed(1)+","+(y1-c).toFixed(1)+" "+
      (x1-c).toFixed(1)+","+y1.toFixed(1)+" "+(x0+c).toFixed(1)+","+y1.toFixed(1)+" "+
      x0.toFixed(1)+","+(y1-c).toFixed(1)+" "+x0.toFixed(1)+","+(y0+c).toFixed(1);
    var out = '<g class="bp-exit-badge">';
    if (ax != null && ay != null) {
      out += '<line x1="'+x+'" y1="'+y+'" x2="'+ax+'" y2="'+ay+'" stroke="'+borderCol+'" stroke-width="1.6" stroke-dasharray="2.5 2.5"/>';
      out += '<circle cx="'+ax+'" cy="'+ay+'" r="4.2" fill="'+borderCol+'" stroke="#061c3d" stroke-width="1.6"/>';
    }
    out += '<polygon points="'+poly+'" fill="#061c3d" fill-opacity="0.95" stroke="'+borderCol+'" stroke-width="1.8"/>';
    out += '<text x="'+x+'" y="'+(y+3.8)+'" text-anchor="middle" fill="#f7f4ec" font-family="Inter,system-ui,sans-serif" font-size="9.5" font-weight="800">'+esc(text)+'</text></g>';
    return out;
  }"""

assert old_badge in js, "old_badge not found"
js = js.replace(old_badge, new_badge)

# 1b. Upgrade routeDraw: brick red #a33226 BCP/Security zone + bright magenta #FF2E88 round dots with #061c3d navy underlay
old_route = """    if (zone && zone.d) {
      html += '<path d="' + zone.d + '" fill="rgba(225,29,72,0.28)" stroke="#fb7185" stroke-width="1.5"/>';
    }
    if (zone && zone.lx != null && !opt.short) {
      html += '<text class="t-red jfk-zone-lab" x="' + zone.lx + '" y="' + zone.ly + '" text-anchor="' + (zone.anchor || "middle") +
        '" font-size="' + zfont + '" font-weight="700">' + esc(L.zoneShort) + "</text>";
    }
    html +=
      '<polyline points="' + points + '" fill="none" stroke="#072448" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>' +
      '<polyline points="' + points + '" fill="none" stroke="#22d3ee" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" marker-mid="url(#' + prefix + 'cychev)" marker-end="url(#' + prefix + 'cyarrow)"/>';"""

new_route = """    if (zone && zone.d) {
      html += '<path d="' + zone.d + '" fill="#a33226" fill-opacity="0.88" stroke="#f7f4ec" stroke-width="1.6"/>';
    }
    if (zone && zone.lx != null && !opt.short) {
      html += '<text class="t-red jfk-zone-lab" x="' + zone.lx + '" y="' + zone.ly + '" text-anchor="' + (zone.anchor || "middle") +
        '" font-size="' + zfont + '" font-weight="700">' + esc(L.zoneShort) + "</text>";
    }
    html +=
      '<polyline class="bp-route-under" points="' + points + '" fill="none" stroke="#061c3d" stroke-width="8.0" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0.1 9.5" opacity="0.95"/>' +
      '<polyline class="bp-route-dots" points="' + points + '" fill="none" stroke="#FF2E88" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0.1 9.5"/>';"""

assert old_route in js, "old_route not found"
js = js.replace(old_route, new_route)

# 1c. Upgrade hull to velvet green #1e6b52 + pearly #f7f4ec stroke so terminals match charter
old_hull = """  function hull(id, d) {
    return (
      '<g class="jfk-term" data-term="' + id + '">' +
        '<path class="jfk-foot" d="' + d + '" fill="none" stroke="none" stroke-linejoin="round"/>' +
      "</g>"
    );
  }"""
new_hull = """  function hull(id, d) {
    return (
      '<g class="jfk-term" data-term="' + id + '">' +
        '<path class="jfk-foot" d="' + d + '" fill="#1e6b52" fill-opacity="0.48" stroke="#f7f4ec" stroke-width="1.8" stroke-linejoin="round"/>' +
      "</g>"
    );
  }"""
assert old_hull in js, "old_hull not found"
js = js.replace(old_hull, new_hull)

# 1d. Add charter Road loop (#5cc8ff) + AirTrain JFK loop (#e05a47 thick with #061c3d underlay) + THE ARK copper box (#b86b2a) + direct access badges on all 5 terminals
old_ark = """    /* ARK cargo note — top-left corner, clear of T5 */
    html +=
      '<g class="jfk-ark">' +
        '<text x="16" y="20" font-size="' + fS + '" font-weight="800">' + esc(L.ark1) + "</text>" +
        wrapTspans(L.ark2, 16, 20 + fS + 5, short ? 20 : 36, fS, 'class="t-road" font-size="' + Math.max(7, fS - 1) + '"') +
      "</g>";"""

new_ark = """    /* Charter central Road loop (#5cc8ff) + AirTrain JFK loop (#e05a47 thick) */
    html +=
      '<g class="jfk-charter-loops">' +
        '<rect x="332" y="216" width="360" height="144" rx="72" ry="72" fill="none" stroke="#061c3d" stroke-width="8.5" opacity="0.9"/>' +
        '<rect x="332" y="216" width="360" height="144" rx="72" ry="72" fill="none" stroke="#5cc8ff" stroke-width="4.8"/>' +
        '<rect x="356" y="236" width="312" height="104" rx="52" ry="52" fill="none" stroke="#061c3d" stroke-width="10.5" opacity="0.92"/>' +
        '<rect x="356" y="236" width="312" height="104" rx="52" ry="52" fill="none" stroke="#e05a47" stroke-width="6.5"/>' +
        '<rect x="356" y="236" width="312" height="104" rx="52" ry="52" fill="none" stroke="#f7f4ec" stroke-width="2.2" stroke-dasharray="2 10" opacity="0.72"/>' +
      '</g>';

    /* ARK Cargo copper badge (#b86b2a) — top-left corner, clear of T5 */
    html +=
      '<g class="jfk-ark">' +
        '<polygon points="16,10 154,10 160,16 160,34 154,40 16,40 10,34 10,16" fill="#b86b2a" stroke="#f7f4ec" stroke-width="1.6"/>' +
        '<text x="85" y="29" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="800">' + esc(L.ark1) + "</text>" +
        wrapTspans(L.ark2, 12, 54, short ? 20 : 32, fS, 'class="t-road" font-size="' + Math.max(7, fS - 1) + '"') +
      "</g>";

    /* Direct PCC 2.0 45-degree beveled access badges for ALL 5 terminals + central road */
    html +=
      jfkBevelBadge(395, 198, "AirTrain · T5", "#e05a47", 342, 224) +
      jfkBevelBadge(618, 198, "AirTrain · T7", "#e05a47", 662, 226) +
      jfkBevelBadge(680, 288, "AirTrain · T8", "#e05a47", 698, 288) +
      jfkBevelBadge(626, 374, "AirTrain · T4", "#e05a47", 668, 344) +
      jfkBevelBadge(396, 374, "AirTrain · T1", "#e05a47", 344, 348) +
      jfkBevelBadge(512, 288, "Road · Taxi / Bus", "#5cc8ff", 512, 358);"""

assert old_ark in js, "old_ark not found"
js = js.replace(old_ark, new_ark)

# 1e. Upgrade multilingual legend below the JFK map to unified .pcc2-osm-legend
old_steps_fn = """  function renderSteps(root) {
    var legend = root.querySelector(".jfk-bp-legend");
    if (legend && !legend.querySelector(".jfk-bp-swatch.path")) {
      var li = document.createElement("li");
      li.innerHTML = '<span class="jfk-bp-swatch path" aria-hidden="true"></span>' + esc(L.path);
      legend.appendChild(li);
    }
    if (legend && !legend.querySelector(".jfk-bp-swatch.future")) {
      var li2 = document.createElement("li");
      li2.innerHTML = '<span class="jfk-bp-swatch future" aria-hidden="true"></span>' + esc(L.future);
      legend.appendChild(li2);
    }"""

new_steps_fn = """  var JFK_LEG = {
    en: { road: "Road access (car / taxi / bus)", air: "AirTrain JFK loop", route: "Pedestrian route 1 → 5", term: "Terminals (T1, T4, T5, T7, T8)", cargo: "Cargo (THE ARK at JFK)", bcp: "Security / Customs / BCP", relief: "Verified pet relief areas" },
    fr: { road: "Accès route (voiture / taxi / bus)", air: "Boucle AirTrain JFK", route: "Chemin piéton 1 → 5", term: "Terminaux (T1, T4, T5, T7, T8)", cargo: "Fret (THE ARK at JFK)", bcp: "Sécurité / Douane / BCP", relief: "Aires canines vérifiées" },
    es: { road: "Acceso por carretera (coche / taxi / bus)", air: "Bucle AirTrain JFK", route: "Ruta peatonal 1 → 5", term: "Terminales (T1, T4, T5, T7, T8)", cargo: "Carga (THE ARK at JFK)", bcp: "Seguridad / Aduana / BCP", relief: "Áreas de alivio verificadas" },
    de: { road: "Straßenzugang (Auto / Taxi / Bus)", air: "AirTrain JFK Ring", route: "Fußweg 1 → 5", term: "Terminals (T1, T4, T5, T7, T8)", cargo: "Fracht (THE ARK at JFK)", bcp: "Sicherheit / Zoll / BCP", relief: "Bestätigte Tier-Ausläufe" },
    it: { road: "Accesso stradale (auto / taxi / bus)", air: "Anello AirTrain JFK", route: "Percorso pedonale 1 → 5", term: "Terminal (T1, T4, T5, T7, T8)", cargo: "Cargo (THE ARK at JFK)", bcp: "Sicurezza / Dogana / BCP", relief: "Aree pet relief verificate" },
    ja: { road: "道路アクセス（車・タクシー・バス）", air: "AirTrain JFKループ", route: "徒歩ルート 1 → 5", term: "ターミナル（T1・T4・T5・T7・T8）", cargo: "貨物（THE ARK at JFK）", bcp: "保安検査・税関・検疫", relief: "ペットトイレ（確認済み）" }
  };

  function renderSteps(root) {
    var legend = root.querySelector(".jfk-bp-legend");
    if (legend) {
      var lg = JFK_LEG[(document.documentElement.lang || "en").slice(0, 2).toLowerCase()] || JFK_LEG.en;
      var box = document.createElement("div");
      box.className = "bp-legend pcc2-osm-legend";
      box.setAttribute("aria-label", "Map legend");
      box.innerHTML =
        '<span><i class="bp-sw sw-road"></i>' + esc(lg.road) + '</span>' +
        '<span><i class="bp-sw sw-metro"></i>' + esc(lg.air) + '</span>' +
        '<span><i class="bp-sw sw-route-dots"></i>' + esc(lg.route) + '</span>' +
        '<span><i class="bp-sw sw-term"></i>' + esc(lg.term) + '</span>' +
        '<span><i class="bp-sw sw-cargo"></i>' + esc(lg.cargo) + '</span>' +
        '<span><i class="bp-sw sw-bcp"></i>' + esc(lg.bcp) + '</span>' +
        '<span><i class="bp-sw sw-relief-p">P</i>' + esc(lg.relief) + '</span>';
      legend.parentNode.replaceChild(box, legend);
    }"""

assert old_steps_fn in js, "old_steps_fn not found"
js = js.replace(old_steps_fn, new_steps_fn)

open(js_site, "w", encoding="utf-8").write(js)
shutil.copy2(js_site, js_stat)
print("Patched ppc-jfk-blueprint.js (site + static)")

# 2. Patch ppc-jfk-blueprint.css so .jfk-term .jfk-foot keeps velvet green and .jfk-badge text stays white
css_site = os.path.join(WT, "site/assets/css/ppc-jfk-blueprint.css")
css_stat = os.path.join(WT, "static/assets/css/ppc-jfk-blueprint.css")
css = open(css_site, "r", encoding="utf-8").read()
marker = "/* ==== PCC 2.0 Charter override (ask-ee5rlb): JFK AirTrain loop + #FF2E88 magenta ==== */"
if marker not in css:
    css = css.rstrip() + f"""

{marker}
#jfk-blueprint .jfk-term .jfk-foot {{ fill: #1e6b52 !important; fill-opacity: .48 !important; stroke: #f7f4ec !important; stroke-width: 1.8 !important; }}
#jfk-blueprint .jfk-term.is-on .jfk-foot {{ fill: #1e6b52 !important; fill-opacity: .72 !important; stroke: #e8c468 !important; stroke-width: 3 !important; }}
#jfk-blueprint .jfk-badge circle {{ fill: #FF2E88 !important; stroke: #061c3d !important; }}
#jfk-blueprint .jfk-badge text.t-badge {{ fill: #ffffff !important; font-weight: 800 !important; }}
#jfk-blueprint #jfk-bp-steps .n {{ background: #FF2E88 !important; color: #ffffff !important; border: 1.5px solid #061c3d !important; }}
"""
    open(css_site, "w", encoding="utf-8").write(css)
    shutil.copy2(css_site, css_stat)
    print("Patched ppc-jfk-blueprint.css (site + static)")

# 3. Bust cache query param on all 6 JFK HTML pages
for lg in ("", "fr", "de", "es", "it", "ja"):
    rel = "airport/JFK/index.html" if not lg else f"{lg}/airport/JFK/index.html"
    ps = os.path.join(WT, "site", rel)
    pt = os.path.join(WT, "static", rel)
    h = open(ps, "r", encoding="utf-8").read()
    h = re.sub(r'ppc-jfk-blueprint\.js(\?v=[^"]*)?', 'ppc-jfk-blueprint.js?v=20261224charter1', h)
    h = re.sub(r'ppc-jfk-blueprint\.css(\?v=[^"]*)?', 'ppc-jfk-blueprint.css?v=20261224charter1', h)
    open(ps, "w", encoding="utf-8").write(h)
    shutil.copy2(ps, pt)
print("Updated 6 JFK pages (site + static)")
