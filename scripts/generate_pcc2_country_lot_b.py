#!/usr/bin/env python3
"""
Unified PCC 2.0 Country Guide Generator — Lot B (Singapore SG & New Zealand NZ)
Modeled directly on scripts/generate_pcc2_country.py & site/countries/uae.html (pcc2-theme.css).
Generates byte-identical country guides in both site/ and static/ across all 7 languages
(en, fr, de, es, it, ja, ko — using coreen_pret.ko) with translate="no" protection.
"""

import html
import json
import re
from pathlib import Path

WT = Path("/workspace/wt-pcc2-countries-lot-b-20261224")

COUNTRIES = [
    {
        "slug": "singapore",
        "code": "SG",
        "json_path": Path("/workspace/equipe/referentiel/pays-singapour-20261224/singapour-page-6langs.json"),
        "ko_name": "싱가포르",
        "en_name": "Singapore",
        "map_cta": {
            "en": "Open interactive Singapore map →",
            "fr": "Ouvrir la carte interactive de Singapour →",
            "de": "Interaktive Singapur-Karte öffnen →",
            "es": "Abrir el mapa interactivo de Singapur →",
            "it": "Apri la mappa interattiva di Singapore →",
            "ja": "シンガポールのインタラクティブ地図を開く →",
            "ko": "싱가포르 인터랙티브 지도 열기 →",
        },
        "map_link_label": {
            "en": "Interactive Singapore map →",
            "fr": "Carte interactive de Singapour →",
            "de": "Interaktive Singapur-Karte →",
            "es": "Mapa interactivo de Singapur →",
            "it": "Mappa interattiva di Singapore →",
            "ja": "シンガポール地図 →",
            "ko": "싱가포르 인터랙티브 지도 →",
        },
    },
    {
        "slug": "new-zealand",
        "code": "NZ",
        "json_path": Path("/workspace/equipe/referentiel/pays-nouvelle-zelande-20261224/nouvelle-zelande-page-6langs.json"),
        "ko_name": "뉴질랜드",
        "en_name": "New Zealand",
        "map_cta": {
            "en": "Open interactive New Zealand map →",
            "fr": "Ouvrir la carte interactive de Nouvelle-Zélande →",
            "de": "Interaktive Neuseeland-Karte öffnen →",
            "es": "Abrir el mapa interactivo de Nueva Zelanda →",
            "it": "Apri la mappa interattiva della Nuova Zelanda →",
            "ja": "ニュージーランドのインタラクティブ地図を開く →",
            "ko": "뉴질랜드 인터랙티브 지도 열기 →",
        },
        "map_link_label": {
            "en": "Interactive New Zealand map →",
            "fr": "Carte interactive de Nouvelle-Zélande →",
            "de": "Interaktive Neuseeland-Karte →",
            "es": "Mapa interactivo de Nueva Zelanda →",
            "it": "Mappa interattiva della Nuova Zelanda →",
            "ja": "ニュージーランド地図 →",
            "ko": "뉴질랜드 인터랙티브 지도 →",
        },
    },
]

LANGS = ["en", "fr", "de", "es", "it", "ja", "ko"]

DISCLAIMER_HEADING = {
    "en": "Before you book",
    "fr": "Avant de réserver",
    "de": "Vor der Buchung",
    "es": "Antes de reservar",
    "it": "Prima di prenotare",
    "ja": "ご予約前の確認事項",
    "ko": "예약 전 확인 사항",
}

PLAN_BTN_LABEL = {
    "en": "Plan this trip →",
    "fr": "Planifier ce voyage →",
    "de": "Reise planen →",
    "es": "Planificar este viaje →",
    "it": "Pianifica questo viaggio →",
    "ja": "旅行を計画する →",
    "ko": "여행 예산 계산하기 →",
}

ARIA_LABELS = {
    "en": ("Breadcrumb", "Official pet import summary", "Pet Travel Planner", "Related links"),
    "fr": ("Fil d'Ariane", "Résumé officiel d'importation animale", "Planificateur de voyage", "Liens utiles"),
    "de": ("Brotkrümelnavigation", "Offizielle Einreiseübersicht", "Reiseplaner", "Weiterführende Links"),
    "es": ("Ruta de navegación", "Resumen oficial de entrada con mascotas", "Planificador de viaje", "Enlaces relacionados"),
    "it": ("Percorso", "Riepilogo ufficiale ingresso animali", "Pianificatore di viaggio", "Link correlati"),
    "ja": ("パンくずリスト", "公式ペット入国ルール概要", "ペット旅行プランナー", "関連リンク"),
    "ko": ("현재 위치", "공식 반려동물 입국 규정 요약", "반려동물 여행 플래너", "관련 링크"),
}

# Brand names, official agencies, IATA codes, airlines & exact regulatory acronyms to wrap in translate="no"
NO_TRANSLATE_TERMS = [
    "PetPolicyCheck",
    "Pet Desk Pro",
    "Singapore Airlines",
    "Air New Zealand Cargo",
    "Air New Zealand",
    "Korean Air",
    "Qatar Airways",
    "British Airways",
    "Air France",
    "Air Canada",
    "Turkish Airlines",
    "Hawaiian Airlines",
    "Lufthansa",
    "Emirates",
    "Qantas",
    "United",
    "Scoot",
    "Jetstar",
    "USDA APHIS",
    "AVS / NParks",
    "NParks",
    "CAPQ",
    "PALS",
    "IPATA",
    "IATA",
    "DEFRA",
    "WOAH",
    "RNATT",
    "FAVN",
    "BACC",
    "MPI",
    "EPA",
    "CDC",
    "AVS",
    "AQC",
    "PEQ",
    "SIN",
    "AKL",
    "CHC",
    "WLG",
    "ZQN",
]
NO_TRANSLATE_RX = re.compile(
    r"(?<![A-Za-z0-9_])(" + "|".join(re.escape(t) for t in sorted(NO_TRANSLATE_TERMS, key=len, reverse=True)) + r")(?![A-Za-z0-9_])"
)


def esc(s: str) -> str:
    return html.escape(str(s or ""), quote=True)


def esc_nt(s: str) -> str:
    """HTML-escape text and wrap brand names, agencies, airlines & IATA codes in translate='no'."""
    escaped = esc(s)
    return NO_TRANSLATE_RX.sub(r'<span translate="no">\1</span>', escaped)


def lang_prefix(lang: str) -> str:
    return "" if lang == "en" else f"/{lang}"


def localize_href(href: str, lang: str) -> str:
    if not href or href.startswith("http"):
        return href
    if lang == "en":
        return href
    if href.startswith("/countries/") and href.endswith(".html"):
        return f"/{lang}{href}"
    if href.startswith("/planner/") and lang in ("fr", "de", "es", "it", "ja"):
        return f"/{lang}{href}"
    if href == "/countries/" and lang in ("es", "ko"):
        return f"/{lang}/countries/"
    return href


def build_hreflang_block(slug: str) -> str:
    lines = [
        f'<link rel="alternate" hreflang="en" href="https://petpolicycheck.com/countries/{slug}.html">',
        f'<link rel="alternate" hreflang="es" href="https://petpolicycheck.com/es/countries/{slug}.html">',
        f'<link rel="alternate" hreflang="fr" href="https://petpolicycheck.com/fr/countries/{slug}.html">',
        f'<link rel="alternate" hreflang="de" href="https://petpolicycheck.com/de/countries/{slug}.html">',
        f'<link rel="alternate" hreflang="it" href="https://petpolicycheck.com/it/countries/{slug}.html">',
        f'<link rel="alternate" hreflang="ja" href="https://petpolicycheck.com/ja/countries/{slug}.html">',
        f'<link rel="alternate" hreflang="ko" href="https://petpolicycheck.com/ko/countries/{slug}.html">',
        f'<link rel="alternate" hreflang="x-default" href="https://petpolicycheck.com/countries/{slug}.html">',
    ]
    return "\n".join(lines)


def get_lang_data(full_json: dict, lang: str) -> dict:
    if lang in full_json.get("content", {}):
        return full_json["content"][lang]
    if lang == "ko" and isinstance(full_json.get("coreen_pret"), dict) and "ko" in full_json["coreen_pret"]:
        return full_json["coreen_pret"]["ko"]
    return full_json["content"]["en"]


def render_main(cfg: dict, lang: str, data: dict) -> str:
    slug = cfg["slug"]
    code = cfg["code"]
    pref = lang_prefix(lang)
    map_url = f"{pref}/countries/{slug}-map.html"
    planner_url = localize_href(f"/planner/?to={code}", lang)
    countries_url = localize_href("/countries/", lang)

    bc_aria, summary_aria, planner_aria, links_aria = ARIA_LABELS[lang]
    bc = data["breadcrumb"]
    tk = data["ticket"]

    bc_parent = bc["parent"]
    bc_current = bc["current"]
    eyebrow = tk["eyebrow"]
    h1_text = tk["h1"]

    v_url = tk.get("verified_source_url", "")
    v_raw = tk.get("verified", "")
    if v_url and ":" in v_raw:
        idx = v_raw.rfind(":")
        v_left = esc_nt(v_raw[: idx + 1])
        v_right = esc_nt(v_raw[idx + 1 :].strip())
        verified_html = f'{v_left} <a href="{esc(v_url)}" rel="noopener" target="_blank">{v_right}</a>'
    elif v_url:
        verified_html = f'<a href="{esc(v_url)}" rel="noopener" target="_blank">{esc_nt(v_raw)}</a>'
    else:
        verified_html = esc_nt(v_raw)

    badges_html = "".join(
        f'<span class="bp-badge bp-badge--{esc(b.get("style", "info"))}">{esc_nt(b["text"])}</span>'
        for b in tk.get("badges", [])
    )

    parts = []
    parts.append('<main id="main" class="wrap bp-page">')
    parts.append(f'<nav class="bp-crumbs" aria-label="{esc(bc_aria)}"><a href="{esc(countries_url)}">{esc(bc_parent)}</a> &rsaquo; {esc(bc_current)}</nav>')
    parts.append("")
    parts.append(f'<section class="bp-ticket" aria-label="{esc(summary_aria)}">')
    parts.append('  <div class="bp-ticket__main">')
    parts.append(f'  <p class="bp-eyebrow">{esc_nt(eyebrow)}</p>')
    parts.append(f'  <h1>{esc_nt(h1_text)}</h1>')
    parts.append(f'  <p class="bp-verified">{verified_html}</p>')
    parts.append(f'  <p style="margin:0 0 .85rem;font-size:.95rem;line-height:1.55">{esc_nt(tk["lead"])}</p>')
    parts.append(f'  <div class="bp-badges">{badges_html}</div>')
    parts.append(
        f'  <div class="tqa-cta" style="margin-top:14px;display:flex;flex-wrap:wrap;justify-content:center;gap:10px">'
        f'<a class="bp-cta-btn" href="{esc(map_url)}">{esc(cfg["map_cta"][lang])}</a>'
        f'<a class="bp-cta-btn" href="{esc(planner_url)}">{esc(PLAN_BTN_LABEL[lang])}</a>'
        f'</div>'
    )
    parts.append('  </div>')
    parts.append('</section>')

    for sec in data.get("sections", []):
        sec_id = sec.get("id", "")
        sec_type = sec.get("type", "rows")
        parts.append("")
        parts.append(f'<section class="bp-section" id="{esc(sec_id)}">')
        parts.append(f'  <h2>{esc_nt(sec["h2"])}</h2>')
        if sec_type == "rows":
            rows_html = []
            for r in sec.get("rows", []):
                rows_html.append(f'<tr><th scope="row">{esc_nt(r["label"])}</th><td>{esc_nt(r["text"])}</td></tr>')
            parts.append(f'  <div class="bp-tbl-wrap"><table class="bp-tbl"><tbody>{"".join(rows_html)}</tbody></table></div>')
        elif sec_type == "table":
            cols = sec.get("columns", [])
            thead = "<thead><tr>" + "".join(f'<th scope="col">{esc_nt(c)}</th>' for c in cols) + "</tr></thead>"
            tbody_rows = []
            for r in sec.get("rows", []):
                if isinstance(r, list):
                    tds = []
                    for i, cell in enumerate(r):
                        if i == 0:
                            tds.append(f'<th scope="row">{esc_nt(cell)}</th>')
                        else:
                            tds.append(f'<td>{esc_nt(cell)}</td>')
                    tbody_rows.append("<tr>" + "".join(tds) + "</tr>")
            parts.append(f'  <div class="bp-tbl-wrap"><table class="bp-tbl">{thead}<tbody>{"".join(tbody_rows)}</tbody></table></div>')
            if sec.get("note"):
                parts.append(f'  <p style="margin:.75rem 0 0;font-size:.88rem;line-height:1.5">{esc_nt(sec["note"])}</p>')
        parts.append('</section>')

    cta = data.get("cta", {})
    if cta:
        cta_href = localize_href(cta.get("href", f"/planner/?to={code}"), lang)
        parts.append("")
        parts.append(f'<section class="bp-cta-box" aria-label="{esc(planner_aria)}">')
        parts.append(f'  <div><h2>{esc_nt(cta["h2"])}</h2><p>{esc_nt(cta["text"])}</p></div>')
        parts.append(f'  <a class="bp-cta-btn" href="{esc(cta_href)}">{esc(cta["button"])}</a>')
        parts.append('</section>')

    links = list(data.get("links", []))
    link_items = [f'  <a href="{esc(map_url)}">{esc(cfg["map_link_label"][lang])}</a>']
    seen_hrefs = {map_url}
    # For Singapore, add direct link to live /airport/SIN/ page!
    if code == "SG":
        sin_href = f"/{lang}/airport/SIN/" if lang in ("fr", "de", "es", "it", "ja") else "/airport/SIN/"
        sin_lbl = {
            "en": "Singapore Changi Airport (SIN) guide →",
            "fr": "Aéroport de Singapour Changi (SIN) →",
            "de": "Flughafen Singapur Changi (SIN) →",
            "es": "Aeropuerto de Singapur Changi (SIN) →",
            "it": "Aeroporto di Singapore Changi (SIN) →",
            "ja": "シンガポール・チャンギ空港 (SIN) →",
            "ko": "싱가포르 창이 공항 (SIN) 가이드 →",
        }[lang]
        link_items.append(f'  <a href="{esc(sin_href)}">{esc_nt(sin_lbl)}</a>')
        seen_hrefs.add(sin_href)
    for lk in links:
        lh = localize_href(lk["href"], lang)
        if lh in seen_hrefs:
            continue
        seen_hrefs.add(lh)
        link_items.append(f'  <a href="{esc(lh)}">{esc_nt(lk["text"])}</a>')
    parts.append("")
    parts.append(f'<nav class="bp-links" aria-label="{esc(links_aria)}">')
    parts.extend(link_items)
    parts.append('</nav>')

    disc = data.get("disclaimer")
    disc_items = disc.get("items", []) if isinstance(disc, dict) else (disc if isinstance(disc, list) else [])
    disc_h2 = (disc.get("h2") if isinstance(disc, dict) else None) or DISCLAIMER_HEADING[lang]
    if disc_items:
        parts.append("")
        parts.append(f'<aside class="bp-disclaimer" aria-label="{esc(disc_h2)}">')
        parts.append(f'  <h2>{esc(disc_h2)}</h2>')
        parts.append('  <ul>')
        for item in disc_items:
            parts.append(f'    <li>{esc_nt(item)}</li>')
        parts.append('  </ul>')
        parts.append('</aside>')

    parts.append('</main>')
    return "\n".join(parts)


def generate_page(cfg: dict, lang: str, full_json: dict) -> str:
    slug = cfg["slug"]
    pref = lang_prefix(lang)
    shell_path = WT / "site" / (f"{lang}/countries/uae.html" if lang != "en" else "countries/uae.html")
    shell_html = shell_path.read_text(encoding="utf-8")

    data = get_lang_data(full_json, lang)
    meta = data["meta"]
    canonical = f"https://petpolicycheck.com{pref}/countries/{slug}.html"
    title = meta["title"]
    desc = meta["description"]
    og_title = meta.get("og_title", title)
    og_desc = meta.get("og_description", desc)

    out = shell_html
    out = re.sub(r"<title>.*?</title>", f"<title>{esc(title)}</title>", out, count=1, flags=re.S)
    out = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{esc(desc)}">', out, count=1)
    out = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{esc(canonical)}">', out, count=1)
    hreflang_rx = r'(?:<link rel="alternate" hreflang="[^"]+" href="[^"]+">\s*)+'
    out = re.sub(hreflang_rx, build_hreflang_block(slug) + "\n", out, count=1)
    out = re.sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{esc(og_title)}">', out, count=1)
    out = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{esc(og_desc)}">', out, count=1)
    out = re.sub(r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{esc(canonical)}">', out, count=1)
    out = re.sub(r'<meta name="twitter:title" content="[^"]*">', f'<meta name="twitter:title" content="{esc(og_title)}">', out, count=1)
    out = re.sub(r'<meta name="twitter:description" content="[^"]*">', f'<meta name="twitter:description" content="{esc(og_desc)}">', out, count=1)

    ld = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": title,
        "description": desc,
        "url": canonical,
        "inLanguage": lang,
        "dateModified": data["ticket"].get("verified_date", "2026-12-24"),
        "publisher": {"@type": "Organization", "name": "PetPolicyCheck", "url": "https://petpolicycheck.com", "sameAs": ["https://www.facebook.com/profile.php?id=61596615981846", "https://x.com/PetPolicyCheck", "https://www.instagram.com/petpolicycheck/", "https://www.youtube.com/@pawpartouttm"]},
    }
    ld_tag = f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>'
    if '<script type="application/ld+json">' in out:
        out = re.sub(r'<script type="application/ld\+json">.*?<\/script>', ld_tag, out, count=1, flags=re.S)
    else:
        out = out.replace("</head>", ld_tag + "\n</head>", 1)

    new_main = render_main(cfg, lang, data)
    if cfg["slug"] in ("philippines", "thailand", "india", "uae", "turkey"):
        import importlib.util
        spec = importlib.util.spec_from_file_location("apply_cdc_return", WT / "tools" / "apply_cdc_return.py")
        cdc_return = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(cdc_return)
        new_main = cdc_return.apply_to_generated(new_main, lang, cfg["slug"])
    out, n = re.subn(r"<main\b[^>]*>.*?</main>", lambda _: new_main, out, count=1, flags=re.S)
    assert n == 1, f"Failed to replace <main> in {lang}/{slug}"

    out = re.sub(r'ppc-metro\.js\?v=[A-Za-z0-9._-]+', 'ppc-metro.js?v=20261224lotb', out)
    return out


def main():
    count = 0
    for cfg in COUNTRIES:
        full_json = json.loads(cfg["json_path"].read_text(encoding="utf-8"))
        for lang in LANGS:
            html_out = generate_page(cfg, lang, full_json)
            rel = f"{lang}/countries/{cfg['slug']}.html" if lang != "en" else f"countries/{cfg['slug']}.html"
            for root in ("site", "static"):
                dst = WT / root / rel
                dst.parent.mkdir(parents=True, exist_ok=True)
                dst.write_text(html_out, encoding="utf-8")
            count += 1
    print(f"Generated {count} country guide pages (x2 site/static = {count*2} files).")


if __name__ == "__main__":
    main()
