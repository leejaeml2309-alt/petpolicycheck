#!/usr/bin/env python3
"""
Unified PCC 2.0 Country Guide Generator (PetPolicyCheck 2.0)
Modeled directly on site/countries/uae.html & site/countries/australia.html (pcc2-theme.css).
Generates byte-identical country guides in both site/ and static/ across all 7 languages
(en, fr, de, es, it, ja, ko) from official validated dossier JSONs with zero ad-hoc CSS tinkering.
"""

import html
import json
import re
import sys
from pathlib import Path

WT = Path(__file__).resolve().parent.parent

COUNTRIES = [
    {
        "slug": "portugal",
        "code": "PT",
        "json_path": Path("/workspace/equipe/referentiel/pays-portugal-20261223/portugal-page-6langs.json"),
        "ko_name": "포르투갈",
        "en_name": "Portugal",
        "map_cta": {
            "en": "Open interactive Portugal map →",
            "fr": "Ouvrir la carte interactive du Portugal →",
            "de": "Interaktive Portugal-Karte öffnen →",
            "es": "Abrir el mapa interactivo de Portugal →",
            "it": "Apri la mappa interattiva del Portogallo →",
            "ja": "ポルトガルのインタラクティブ地図を開く →",
            "ko": "포르투갈 인터랙티브 지도 열기 →",
        },
        "map_link_label": {
            "en": "Interactive Portugal map →",
            "fr": "Carte interactive du Portugal →",
            "de": "Interaktive Portugal-Karte →",
            "es": "Mapa interactivo de Portugal →",
            "it": "Mappa interattiva del Portogallo →",
            "ja": "ポルトガル地図 →",
            "ko": "포르투갈 인터랙티브 지도 →",
        },
    },
    {
        "slug": "switzerland",
        "code": "CH",
        "json_path": Path("/workspace/equipe/referentiel/pays-suisse-20261223/suisse-page-6langs.json"),
        "ko_name": "스위스",
        "en_name": "Switzerland",
        "map_cta": {
            "en": "Open interactive Switzerland map →",
            "fr": "Ouvrir la carte interactive de la Suisse →",
            "de": "Interaktive Schweiz-Karte öffnen →",
            "es": "Abrir el mapa interactivo de Suiza →",
            "it": "Apri la mappa interattiva della Svizzera →",
            "ja": "スイスのインタラクティブ地図を開く →",
            "ko": "스위스 인터랙티브 지도 열기 →",
        },
        "map_link_label": {
            "en": "Interactive Switzerland map →",
            "fr": "Carte interactive de la Suisse →",
            "de": "Interaktive Schweiz-Karte →",
            "es": "Mapa interactivo de Suiza →",
            "it": "Mappa interattiva della Svizzera →",
            "ja": "スイス地図 →",
            "ko": "스위스 인터랙티브 지도 →",
        },
    },
    {
        "slug": "netherlands",
        "code": "NL",
        "json_path": Path("/workspace/equipe/referentiel/pays-pays-bas-20261223/pays-bas-page-6langs.json"),
        "ko_name": "네덜란드",
        "en_name": "Netherlands",
        "map_cta": {
            "en": "Open interactive Netherlands map →",
            "fr": "Ouvrir la carte interactive des Pays-Bas →",
            "de": "Interaktive Niederlande-Karte öffnen →",
            "es": "Abrir el mapa interactivo de Países Bajos →",
            "it": "Apri la mappa interattiva dei Paesi Bassi →",
            "ja": "オランダのインタラクティブ地図を開く →",
            "ko": "네덜란드 인터랙티브 지도 열기 →",
        },
        "map_link_label": {
            "en": "Interactive Netherlands map →",
            "fr": "Carte interactive des Pays-Bas →",
            "de": "Interaktive Niederlande-Karte →",
            "es": "Mapa interactivo de Países Bajos →",
            "it": "Mappa interattiva dei Paesi Bassi →",
            "ja": "オランダ地図 →",
            "ko": "네덜란드 인터랙티브 지도 →",
        },
    },
    {
        "slug": "ireland",
        "code": "IE",
        "json_path": Path("/workspace/equipe/referentiel/pays-irlande-20261224/irlande-page-6langs.json"),
        "ko_name": "아일랜드",
        "en_name": "Ireland",
        "map_cta": {
            "en": "Open interactive Ireland map →",
            "fr": "Ouvrir la carte interactive de l'Irlande →",
            "de": "Interaktive Irland-Karte öffnen →",
            "es": "Abrir el mapa interactivo de Irlanda →",
            "it": "Apri la mappa interattiva dell'Irlanda →",
            "ja": "アイルランドのインタラクティブ地図を開く →",
            "ko": "아일랜드 인터랙티브 지도 열기 →",
        },
        "map_link_label": {
            "en": "Interactive Ireland map →",
            "fr": "Carte interactive de l'Irlande →",
            "de": "Interaktive Irland-Karte →",
            "es": "Mapa interactivo de Irlanda →",
            "it": "Mappa interattiva dell'Irlanda →",
            "ja": "アイルランド地図 →",
            "ko": "아일랜드 인터랙티브 지도 →",
        },
    },
    {
        "slug": "greece",
        "code": "GR",
        "json_path": Path("/workspace/equipe/referentiel/pays-grece-20261224/grece-page-6langs.json"),
        "ko_name": "그리스",
        "en_name": "Greece",
        "map_cta": {
            "en": "Open interactive Greece map →",
            "fr": "Ouvrir la carte interactive de la Grèce →",
            "de": "Interaktive Griechenland-Karte öffnen →",
            "es": "Abrir el mapa interactivo de Grecia →",
            "it": "Apri la mappa interattiva della Grecia →",
            "ja": "ギリシャのインタラクティブ地図を開く →",
            "ko": "그리스 인터랙티브 지도 열기 →",
        },
        "map_link_label": {
            "en": "Interactive Greece map →",
            "fr": "Carte interactive de la Grèce →",
            "de": "Interaktive Griechenland-Karte →",
            "es": "Mapa interactivo de Grecia →",
            "it": "Mappa interattiva della Grecia →",
            "ja": "ギリシャ地図 →",
            "ko": "그리스 인터랙티브 지도 →",
        },
    },
    {
        "slug": "austria",
        "code": "AT",
        "json_path": Path("/workspace/equipe/referentiel/pays-autriche-20261224/autriche-page-6langs.json"),
        "ko_name": "오스트리아",
        "en_name": "Austria",
        "map_cta": {
            "en": "Open interactive Austria map →",
            "fr": "Ouvrir la carte interactive de l'Autriche →",
            "de": "Interaktive Österreich-Karte öffnen →",
            "es": "Abrir el mapa interactivo de Austria →",
            "it": "Apri la mappa interattiva dell'Austria →",
            "ja": "オーストリアのインタラクティブ地図を開く →",
            "ko": "오스트리아 인터랙티브 지도 열기 →",
        },
        "map_link_label": {
            "en": "Interactive Austria map →",
            "fr": "Carte interactive de l'Autriche →",
            "de": "Interaktive Österreich-Karte →",
            "es": "Mapa interactivo de Austria →",
            "it": "Mappa interattiva dell'Austria →",
            "ja": "オーストリア地図 →",
            "ko": "오스트리아 인터랙티브 지도 →",
        },
    },
    {
        "slug": "belgium",
        "code": "BE",
        "json_path": Path("/workspace/equipe/referentiel/pays-belgique-20261224/belgique-page-6langs.json"),
        "ko_name": "벨기에",
        "en_name": "Belgium",
        "map_cta": {
            "en": "Open interactive Belgium map →",
            "fr": "Ouvrir la carte interactive de la Belgique →",
            "de": "Interaktive Belgien-Karte öffnen →",
            "es": "Abrir el mapa interactivo de Bélgica →",
            "it": "Apri la mappa interattiva del Belgio →",
            "ja": "ベルギーのインタラクティブ地図を開く →",
            "ko": "벨기에 인터랙티브 지도 열기 →",
        },
        "map_link_label": {
            "en": "Interactive Belgium map →",
            "fr": "Carte interactive de la Belgique →",
            "de": "Interaktive Belgien-Karte →",
            "es": "Mapa interactivo de Bélgica →",
            "it": "Mappa interattiva del Belgio →",
            "ja": "ベルギー地図 →",
            "ko": "벨기에 인터랙티브 지도 →",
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


def esc(s: str) -> str:
    return html.escape(str(s or ""), quote=True)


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
    bc_current = cfg["ko_name"] if lang == "ko" else bc["current"]
    eyebrow = f"국가별 가이드 · 공식 반려동물 입국 규정 · {cfg['ko_name']}" if lang == "ko" else tk["eyebrow"]
    h1_text = f"{cfg['ko_name']} ({cfg['en_name']}) 반려동물 입국 규정" if lang == "ko" else tk["h1"]

    v_url = tk.get("verified_source_url", "")
    v_raw = tk.get("verified", "")
    if v_url and ":" in v_raw:
        idx = v_raw.rfind(":")
        v_left = esc(v_raw[: idx + 1])
        v_right = esc(v_raw[idx + 1 :].strip())
        verified_html = f'{v_left} <a href="{esc(v_url)}" rel="noopener" target="_blank">{v_right}</a>'
    elif v_url:
        verified_html = f'<a href="{esc(v_url)}" rel="noopener" target="_blank">{esc(v_raw)}</a>'
    else:
        verified_html = esc(v_raw)

    badges_html = "".join(
        f'<span class="bp-badge bp-badge--{esc(b.get("style", "info"))}">{esc(b["text"])}</span>'
        for b in tk.get("badges", [])
    )

    parts = []
    parts.append('<main id="main" class="wrap bp-page">')
    parts.append(f'<nav class="bp-crumbs" aria-label="{esc(bc_aria)}"><a href="{esc(countries_url)}">{esc(bc_parent)}</a> &rsaquo; {esc(bc_current)}</nav>')
    parts.append("")
    parts.append(f'<section class="bp-ticket" aria-label="{esc(summary_aria)}">')
    parts.append('  <div class="bp-ticket__main">')
    parts.append(f'  <p class="bp-eyebrow">{esc(eyebrow)}</p>')
    parts.append(f'  <h1>{esc(h1_text)}</h1>')
    parts.append(f'  <p class="bp-verified">{verified_html}</p>')
    parts.append(f'  <p style="margin:0 0 .85rem;font-size:.95rem;line-height:1.55">{esc(tk["lead"])}</p>')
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
        parts.append(f'  <h2>{esc(sec["h2"])}</h2>')
        if sec_type == "rows":
            rows_html = []
            for r in sec.get("rows", []):
                rows_html.append(f'<tr><th scope="row">{esc(r["label"])}</th><td>{esc(r["text"])}</td></tr>')
            parts.append(f'  <div class="bp-tbl-wrap"><table class="bp-tbl"><tbody>{"".join(rows_html)}</tbody></table></div>')
        elif sec_type == "table":
            cols = sec.get("columns", [])
            thead = "<thead><tr>" + "".join(f'<th scope="col">{esc(c)}</th>' for c in cols) + "</tr></thead>"
            tbody_rows = []
            for r in sec.get("rows", []):
                if isinstance(r, list):
                    tds = []
                    for i, cell in enumerate(r):
                        if i == 0:
                            tds.append(f'<th scope="row">{esc(cell)}</th>')
                        else:
                            tds.append(f'<td>{esc(cell)}</td>')
                    tbody_rows.append("<tr>" + "".join(tds) + "</tr>")
            parts.append(f'  <div class="bp-tbl-wrap"><table class="bp-tbl">{thead}<tbody>{"".join(tbody_rows)}</tbody></table></div>')
            if sec.get("note"):
                parts.append(f'  <p style="margin:.75rem 0 0;font-size:.88rem;line-height:1.5">{esc(sec["note"])}</p>')
        parts.append('</section>')

    cta = data.get("cta", {})
    if cta:
        cta_href = localize_href(cta.get("href", f"/planner/?to={code}"), lang)
        parts.append("")
        parts.append(f'<section class="bp-cta-box" aria-label="{esc(planner_aria)}">')
        parts.append(f'  <div><h2>{esc(cta["h2"])}</h2><p>{esc(cta["text"])}</p></div>')
        parts.append(f'  <a class="bp-cta-btn" href="{esc(cta_href)}">{esc(cta["button"])}</a>')
        parts.append('</section>')

    links = list(data.get("links", []))
    link_items = [f'  <a href="{esc(map_url)}">{esc(cfg["map_link_label"][lang])}</a>']
    seen_hrefs = {map_url}
    for lk in links:
        lh = localize_href(lk["href"], lang)
        if lh in seen_hrefs:
            continue
        seen_hrefs.add(lh)
        link_items.append(f'  <a href="{esc(lh)}">{esc(lk["text"])}</a>')
    parts.append("")
    parts.append(f'<nav class="bp-links" aria-label="{esc(links_aria)}">')
    parts.extend(link_items)
    parts.append('</nav>')

    disc = data.get("disclaimer")
    disc_items = disc.get("items", []) if isinstance(disc, dict) else (disc if isinstance(disc, list) else [])
    disc_h2 = (disc.get("h2") if isinstance(disc, dict) and lang != "ko" else None) or DISCLAIMER_HEADING[lang]
    if disc_items:
        parts.append("")
        parts.append(f'<aside class="bp-disclaimer" aria-label="{esc(disc_h2)}">')
        parts.append(f'  <h2>{esc(disc_h2)}</h2>')
        parts.append('  <ul>')
        for item in disc_items:
            parts.append(f'    <li>{esc(item)}</li>')
        parts.append('  </ul>')
        parts.append('</aside>')

    parts.append('</main>')
    return "\n".join(parts)


def generate_page(cfg: dict, lang: str, full_json: dict) -> str:
    slug = cfg["slug"]
    pref = lang_prefix(lang)
    shell_path = WT / "site" / (f"{lang}/countries/uae.html" if lang != "en" else "countries/uae.html")
    shell_html = shell_path.read_text(encoding="utf-8")

    data = full_json["content"][lang] if lang in full_json["content"] else (full_json.get("coreen_pret", {}).get("ko") if lang == "ko" and isinstance(full_json.get("coreen_pret"), dict) and full_json["coreen_pret"].get("ko") else full_json["content"]["en"])
    meta = data["meta"]
    canonical = f"https://petpolicycheck.com{pref}/countries/{slug}.html"
    title = meta["title"] if meta.get("title") else (f"{cfg['ko_name']} 반려동물 입국 규정 (2026) | PetPolicyCheck" if lang == "ko" else meta["title"])
    desc = meta["description"]
    og_title = title if lang == "ko" else meta.get("og_title", title)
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
        "dateModified": data["ticket"].get("verified_date", "2026-12-23"),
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

    out = re.sub(r'ppc-metro\.js\?v=[A-Za-z0-9._-]+', 'ppc-metro.js?v=20261224lota', out)
    out = re.sub(r'pcc2-theme\.css\?v=[A-Za-z0-9._-]+', 'pcc2-theme.css?v=20261230tables1', out)
    return out


def main():
    count = 0
    only = None
    if "--only" in sys.argv:
        only = set(sys.argv[sys.argv.index("--only") + 1].split(","))
    for cfg in COUNTRIES:
        if only and cfg["slug"] not in only:
            continue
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
