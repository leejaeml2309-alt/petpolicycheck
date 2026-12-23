#!/usr/bin/env python3
"""
Integrate Singapore (SG) and New Zealand (NZ) across all PetPolicyCheck hubs, indexes,
world-map pages, data JSONs, JS selectors, and sitemap.xml with 100% site/ == static/ parity.
"""
import json
import re
from pathlib import Path

WT = Path("/workspace/wt-pcc2-countries-lot-b-20261224")
SG_PLAN = json.loads(Path("/workspace/equipe/referentiel/pays-singapour-20261224/singapour-planner-data.json").read_text(encoding="utf-8"))
NZ_PLAN = json.loads(Path("/workspace/equipe/referentiel/pays-nouvelle-zelande-20261224/nouvelle-zelande-planner-data.json").read_text(encoding="utf-8"))

def write_both(rel: str, text: str):
    for root in ("site", "static"):
        p = WT / root / rel
        p.write_text(text, encoding="utf-8")

def read_site(rel: str) -> str:
    return (WT / "site" / rel).read_text(encoding="utf-8")

# 1. assets/data/pcc-countries.json
d = json.loads(read_site("assets/data/pcc-countries.json"))
existing_codes = {c["code"] for c in d["countries"]}
for entry in (SG_PLAN["pcc_countries_entry"], NZ_PLAN["pcc_countries_entry"]):
    if entry["code"] not in existing_codes:
        # Ensure ko page is included too
        e = dict(entry)
        if "pages" in e and "ko" not in e["pages"]:
            e["pages"] = dict(e["pages"])
            e["pages"]["ko"] = f"/ko/countries/{e['slug']}.html"
        d["countries"].append(e)
d["count"] = len(d["countries"])
write_both("assets/data/pcc-countries.json", json.dumps(d, indent=2, ensure_ascii=False) + "\n")
print("1. pcc-countries.json -> count =", d["count"])

# 2. assets/data/planner/countries.json
pc = json.loads(read_site("assets/data/planner/countries.json"))
existing_ids = {c.get("id") for c in pc}
for entry in (SG_PLAN["planner_countries_json_entry"], NZ_PLAN["planner_countries_json_entry"]):
    if entry["id"] not in existing_ids:
        pc.append(entry)
write_both("assets/data/planner/countries.json", json.dumps(pc, indent=2, ensure_ascii=False) + "\n")
print("2. planner/countries.json -> count =", len(pc))

# 3. assets/data/pcc-fees-rules.json
fr = json.loads(read_site("assets/data/pcc-fees-rules.json"))
fr["destinations"]["SG"] = SG_PLAN["pcc_fees_rules_destinations_SG"]
fr["destinations"]["NZ"] = NZ_PLAN["pcc_fees_rules_destinations_NZ"]
write_both("assets/data/pcc-fees-rules.json", json.dumps(fr, indent=2, ensure_ascii=False) + "\n")
print("3. pcc-fees-rules.json -> destinations =", len(fr["destinations"]))

# 4. assets/data/titer-destinations.json
td = json.loads(read_site("assets/data/titer-destinations.json"))
sg_td = dict(SG_PLAN["titer_destinations_SG"])
sg_td.setdefault("slug", "singapore")
sg_td.setdefault("page", "/countries/singapore.html")
sg_td.setdefault("pages", {
    "en": "/countries/singapore.html", "es": "/es/countries/singapore.html",
    "fr": "/fr/countries/singapore.html", "de": "/de/countries/singapore.html",
    "it": "/it/countries/singapore.html", "ja": "/ja/countries/singapore.html",
    "ko": "/ko/countries/singapore.html",
})
nz_td = dict(NZ_PLAN["titer_destinations_NZ"])
nz_td.setdefault("slug", "new-zealand")
nz_td.setdefault("page", "/countries/new-zealand.html")
nz_td.setdefault("pages", {
    "en": "/countries/new-zealand.html", "es": "/es/countries/new-zealand.html",
    "fr": "/fr/countries/new-zealand.html", "de": "/de/countries/new-zealand.html",
    "it": "/it/countries/new-zealand.html", "ja": "/ja/countries/new-zealand.html",
    "ko": "/ko/countries/new-zealand.html",
})
td["destinations"]["SG"] = sg_td
td["destinations"]["NZ"] = nz_td
write_both("assets/data/titer-destinations.json", json.dumps(td, indent=2, ensure_ascii=False) + "\n")
print("4. titer-destinations.json -> destinations =", len(td["destinations"]))

# 5. assets/data/pcc-country-airlines.json
ca = json.loads(read_site("assets/data/pcc-country-airlines.json"))
ca["countries"]["SG"] = [
    {"airline": "singapore-airlines", "sources": ["https://www.singaporeair.com/en_UK/sg/travel-info/special-assistance/travelling-with-pets/ (home carrier SIN; verified 2026-12-24)"]},
    {"airline": "korean-air", "sources": ["https://www.koreanair.com/ (ICN-SIN service; verified 2026-12-24)"]},
    {"airline": "qantas", "sources": ["https://www.qantas.com/ (Australia-SIN service; verified 2026-12-24)"]},
    {"airline": "emirates", "sources": ["https://www.emirates.com/ (DXB-SIN service; verified 2026-12-24)"]},
    {"airline": "qatar-airways", "sources": ["https://www.qatarairways.com/ (DOH-SIN service; verified 2026-12-24)"]},
    {"airline": "lufthansa", "sources": ["https://www.lufthansa.com/ (FRA-SIN service; verified 2026-12-24)"]},
    {"airline": "air-france", "sources": ["https://www.airfrance.com/ (CDG-SIN service; verified 2026-12-24)"]},
    {"airline": "british-airways", "sources": ["https://www.britishairways.com/ (LHR-SIN service; verified 2026-12-24)"]},
    {"airline": "united", "sources": ["https://www.united.com/ (SFO-SIN service; verified 2026-12-24)"]},
    {"airline": "turkish", "sources": ["https://www.turkishairlines.com/ (IST-SIN service; verified 2026-12-24)"]},
]
ca["countries"]["NZ"] = [
    {"airline": "qantas", "sources": ["https://www.qantas.com/ (Trans-Tasman Australia-NZ manifested cargo; verified 2026-12-24)"]},
    {"airline": "united", "sources": ["https://www.united.com/ (US-AKL service; manifested cargo required for NZ; verified 2026-12-24)"]},
    {"airline": "air-canada", "sources": ["https://www.aircanada.com/ (YVR-AKL service; manifested cargo required for NZ; verified 2026-12-24)"]},
    {"airline": "emirates", "sources": ["https://www.emirates.com/ (DXB-AKL/CHC service; manifested cargo required for NZ; verified 2026-12-24)"]},
    {"airline": "korean-air", "sources": ["https://www.koreanair.com/ (ICN-AKL service; manifested cargo required for NZ; verified 2026-12-24)"]},
    {"airline": "hawaiian", "sources": ["https://www.hawaiianairlines.com/ (HNL-AKL service; manifested cargo required for NZ; verified 2026-12-24)"]},
]
write_both("assets/data/pcc-country-airlines.json", json.dumps(ca, indent=2, ensure_ascii=False) + "\n")
print("5. pcc-country-airlines.json -> countries =", len(ca["countries"]))

# 6. assets/js/pcc-planner.js
pl = read_site("assets/js/pcc-planner.js")
if "'SG'" not in pl:
    pl = pl.replace(
        "var DESTS = ['FR', 'GB', 'JP', 'DE', 'PT', 'CH', 'NL'];",
        "var DESTS = ['FR', 'GB', 'JP', 'DE', 'PT', 'CH', 'NL', 'SG', 'NZ'];",
        1,
    )
write_both("assets/js/pcc-planner.js", pl)
print("6. pcc-planner.js updated")

# 7. assets/js/passport-data-desk.js
pdd = read_site("assets/js/passport-data-desk.js")
m = re.search(r"window\.PPC_PASSPORT_DATA\s*=\s*(\{.*\});", pdd, re.S)
assert m, "PPC_PASSPORT_DATA not found"
obj = json.loads(m.group(1))
obj["frame"]["countries"]["SG"] = {
    "name": "Singapore",
    "slug": "singapore",
    "status": "selectable (country list)",
    "entry_authority": [
        ["AVS / NParks — Importing dogs and cats", "https://avs.nparks.gov.sg/pets/importing-exporting-a-pet/import/dogs-and-cats/"],
        ["CAPQ — Changi Animal & Plant Quarantine Station", "https://avs.nparks.gov.sg/about-us/our-centres/changi-animal-plant-quarantine-station/"],
    ],
    "country_page": "/countries/singapore.html",
    "hubs": [["SIN", "Singapore Changi"]],
}
obj["frame"]["countries"]["NZ"] = {
    "name": "New Zealand",
    "slug": "new-zealand",
    "status": "selectable (country list)",
    "entry_authority": [
        ["MPI — Bringing cats and dogs to New Zealand", "https://www.mpi.govt.nz/bring-send-to-nz/pets-travelling-to-nz/bringing-cats-and-dogs-to-nz"],
        ["MPI — Fees and charges", "https://www.mpi.govt.nz/bring-send-to-nz/pets-travelling-to-nz/fees-and-charges-when-bringing-pets-to-nz"],
    ],
    "country_page": "/countries/new-zealand.html",
    "hubs": [["AKL", "Auckland"], ["CHC", "Christchurch"]],
}
new_pdd = pdd[:m.start(1)] + json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + pdd[m.end(1):]
write_both("assets/js/passport-data-desk.js", new_pdd)
print("7. passport-data-desk.js updated (SG & NZ added)")

# 8. assets/js/ppc-metro.js
metro = read_site("assets/js/ppc-metro.js")
if '"/countries/singapore.html"' not in metro:
    metro = metro.replace(
        '["Netherlands", "/countries/netherlands.html"] ] },',
        '["Netherlands", "/countries/netherlands.html"], ["Singapore", "/countries/singapore.html"], ["New Zealand", "/countries/new-zealand.html"] ] },',
        1,
    )
# I18N names for Singapore & New Zealand
i18n_pairs = [
    ('"Portugal":"Portugal","Switzerland":"Suiza","Netherlands":"Países Bajos",', '"Portugal":"Portugal","Switzerland":"Suiza","Netherlands":"Países Bajos","Singapore":"Singapur","New Zealand":"Nueva Zelanda",'),
    ('"Portugal":"Portugal","Switzerland":"Suisse","Netherlands":"Pays-Bas",', '"Portugal":"Portugal","Switzerland":"Suisse","Netherlands":"Pays-Bas","Singapore":"Singapour","New Zealand":"Nouvelle-Zélande",'),
    ('"Portugal":"Portugal","Switzerland":"Schweiz","Netherlands":"Niederlande",', '"Portugal":"Portugal","Switzerland":"Schweiz","Netherlands":"Niederlande","Singapore":"Singapur","New Zealand":"Neuseeland",'),
    ('"Portugal":"Portogallo","Switzerland":"Svizzera","Netherlands":"Paesi Bassi",', '"Portugal":"Portogallo","Switzerland":"Svizzera","Netherlands":"Paesi Bassi","Singapore":"Singapore","New Zealand":"Nuova Zelanda",'),
    ('"Portugal":"ポルトガル","Switzerland":"スイス","Netherlands":"オランダ",', '"Portugal":"ポルトガル","Switzerland":"スイス","Netherlands":"オランダ","Singapore":"シンガポール","New Zealand":"ニュージーランド",'),
    ('"Portugal":"포르투갈","Switzerland":"스위스","Netherlands":"네덜란드",', '"Portugal":"포르투갈","Switzerland":"스위스","Netherlands":"네덜란드","Singapore":"싱가포르","New Zealand":"뉴질랜드",'),
]
for old, new in i18n_pairs:
    if old in metro and '"Singapore"' not in metro[metro.find(old):metro.find(old)+220]:
        metro = metro.replace(old, new, 1)

# COUNTRY_MAPS & COUNTRY_MAPS_LANG
if 'singapore: 1' not in metro:
    metro = metro.replace(
        'uk: 1, usa: 1 };',
        'uk: 1, usa: 1, singapore: 1, "new-zealand": 1 };',
        1,
    )
    for lang_line in (
        'portugal: 1, switzerland: 1, netherlands: 1 }',
    ):
        metro = metro.replace(lang_line, 'portugal: 1, switzerland: 1, netherlands: 1, singapore: 1, "new-zealand": 1 }')

# MAP_SLUGS, MAP_CODES, MAP_EN, MAP_NAMES
if '"singapore"' not in metro:
    metro = metro.replace(
        '"australia", "philippines"];',
        '"australia", "philippines", "singapore", "new-zealand"];',
        1,
    )
    metro = metro.replace(
        '"AU", "PH"];',
        '"AU", "PH", "SG", "NZ"];',
        1,
    )
    metro = metro.replace(
        '"Australia", "Philippines"];',
        '"Australia", "Philippines", "Singapore", "New Zealand"];',
        1,
    )
    map_names_rep = [
        ('"Australia", "Philippines"],', '"Australia", "Philippines", "Singapore", "New Zealand"],'),
        ('"Australia", "Filipinas"],', '"Australia", "Filipinas", "Singapur", "N. Zelanda"],'),
        ('"Australie", "Philippines"],', '"Australie", "Philippines", "Singapour", "N.-Zélande"],'),
        ('"Australien", "Philippinen"],', '"Australien", "Philippinen", "Singapur", "Neuseeland"],'),
        ('"Australia", "Filippine"],', '"Australia", "Filippine", "Singapore", "N. Zelanda"],'),
        ('"豪州", "フィリピン"],', '"豪州", "フィリピン", "シンガポール", "NZ"],'),
        ('"호주", "필리핀"]', '"호주", "필리핀", "싱가포르", "뉴질랜드"]'),
    ]
    for old, new in map_names_rep:
        metro = metro.replace(old, new, 1)

write_both("assets/js/ppc-metro.js", metro)
print("8. ppc-metro.js updated")

# 9. assets/js/home-c.js
hc = read_site("assets/js/home-c.js")
if "'702':'sg'" not in hc:
    hc = hc.replace(
        "'620':'pt','756':'ch','528':'nl'};",
        "'620':'pt','756':'ch','528':'nl','702':'sg','554':'nz'};",
        1,
    )
    hc = hc.replace(
        "['036','410'],['036','392'],",
        "['036','410'],['036','392'],['036','554'],['036','702'],['702','392'],['702','410'],",
        1,
    )
write_both("assets/js/home-c.js", hc)
print("9. home-c.js updated")

# 10. countries/index.html, es/countries/index.html, ko/countries/index.html
ci_updates = {
    "countries/index.html": (
        '<li class="pcg-cty" data-r="ap" data-n="australia australia">',
        '<li class="pcg-cty" data-r="ap" data-n="singapore changi avs"><h2>Singapore</h2><p class="pcg-auth">AVS / NParks · CAPQ</p><p class="pcg-links"><a class="pcg-go" href="/countries/singapore.html">Guide</a><a class="pcg-map" href="/countries/singapore-map.html">Map</a><a class="pcg-rt" href="/planner/?to=SG">Planner</a></p></li>\n'
        '<li class="pcg-cty" data-r="ap" data-n="new zealand auckland christchurch wellington mpi"><h2>New Zealand</h2><p class="pcg-auth">MPI · Biosecurity NZ</p><p class="pcg-links"><a class="pcg-go" href="/countries/new-zealand.html">Guide</a><a class="pcg-map" href="/countries/new-zealand-map.html">Map</a><a class="pcg-rt" href="/planner/?to=NZ">Planner</a></p></li>\n'
    ),
    "es/countries/index.html": (
        '<li class="pcg-cty" data-r="ap" data-n="australia australia">',
        '<li class="pcg-cty" data-r="ap" data-n="singapur singapore changi avs"><h2>Singapur</h2><p class="pcg-auth">AVS / NParks · CAPQ</p><p class="pcg-links"><a class="pcg-go" href="/es/countries/singapore.html">Guía</a><a class="pcg-map" href="/es/countries/singapore-map.html">Mapa</a><a class="pcg-rt" href="/es/planner/?to=SG">Planificador</a></p></li>\n'
        '<li class="pcg-cty" data-r="ap" data-n="nueva zelanda new zealand auckland christchurch mpi"><h2>Nueva Zelanda</h2><p class="pcg-auth">MPI · Biosecurity NZ</p><p class="pcg-links"><a class="pcg-go" href="/es/countries/new-zealand.html">Guía</a><a class="pcg-map" href="/es/countries/new-zealand-map.html">Mapa</a><a class="pcg-rt" href="/es/planner/?to=NZ">Planificador</a></p></li>\n'
    ),
    "ko/countries/index.html": (
        '<li class="pcg-cty" data-r="ap" data-n="호주 오스트레일리아 australia">',
        '<li class="pcg-cty" data-r="ap" data-n="싱가포르 singapore 창이 avs"><h2>싱가포르</h2><p class="pcg-auth"><span translate="no">AVS / NParks</span> · <span translate="no">CAPQ</span></p><p class="pcg-links"><a class="pcg-go" href="/ko/countries/singapore.html">가이드</a><a class="pcg-map" href="/ko/countries/singapore-map.html">지도</a><a class="pcg-rt" href="/planner/?to=SG">플래너</a></p></li>\n'
        '<li class="pcg-cty" data-r="ap" data-n="뉴질랜드 new zealand 오클랜드 크라이스트처치 mpi"><h2>뉴질랜드</h2><p class="pcg-auth"><span translate="no">MPI</span> · <span translate="no">Biosecurity NZ</span></p><p class="pcg-links"><a class="pcg-go" href="/ko/countries/new-zealand.html">가이드</a><a class="pcg-map" href="/ko/countries/new-zealand-map.html">지도</a><a class="pcg-rt" href="/planner/?to=NZ">플래너</a></p></li>\n'
    ),
}
for rel, (anchor, snippet) in ci_updates.items():
    txt = read_site(rel)
    if "singapore.html" not in txt:
        assert anchor in txt, f"Anchor not found in {rel}"
        txt = txt.replace(anchor, snippet + anchor, 1)
    txt = re.sub(r'ppc-metro\.js\?v=[A-Za-z0-9._-]+', 'ppc-metro.js?v=20261224lotb', txt)
    write_both(rel, txt)
print("10. countries/index.html (en, es, ko) updated")

# 11. world-map/index.html across all 7 languages
WM_LOCALIZED = {
    "en": {
        "sg": ("Singapore", "AVS / NParks, Schedules I–III, Changi (SIN) & CAPQ, 0–30d AQC quarantine", "See Singapore pet travel rules", "Explore Singapore interactive map", "Singapore enforces strict rabies-free import rules under AVS (NParks) across Schedules I, II, and III. ISO microchip, AVS import licence, CAPQ inspection at Changi (SIN), and 0–30 days AQC quarantine depending on origin. Checked Dec 24, 2026.", "Singapore ★ guide"),
        "nz": ("New Zealand", "MPI Biosecurity NZ, manifested cargo only via AKL/CHC, 10d PEQ (0d from AU)", "See New Zealand pet travel rules", "Explore New Zealand interactive map", "New Zealand applies strict rabies-free biosecurity under MPI. International pets must arrive as manifested cargo at Auckland (AKL) or Christchurch (CHC) with ISO microchip, MPI permit, RNATT (Cat 3), and 10-day PEQ (0d from Australia). Checked Dec 24, 2026.", "New Zealand ★ guide"),
    },
    "fr": {
        "sg": ("Singapour", "AVS / NParks, Schedules I–III, Changi (SIN) & CAPQ, quarantaine AQC 0–30 j", "Voir les règles Singapour", "Carte interactive de Singapour", "Singapour applique des règles strictes sans rage sous AVS (NParks) selon les Schedules I, II et III. Puce ISO, permis AVS, inspection CAPQ à Changi (SIN) et quarantaine AQC de 0 à 30 jours selon l'origine. Vérifié le 24 déc. 2026.", "Singapour ★ guide"),
        "nz": ("Nouvelle-Zélande", "MPI Biosecurity NZ, fret manifesté uniquement via AKL/CHC, PEQ 10 j (0 j depuis AU)", "Voir les règles Nouvelle-Zélande", "Carte interactive de Nouvelle-Zélande", "La Nouvelle-Zélande applique une biosécurité stricte sous MPI. Entrée internationale uniquement en fret manifesté à Auckland (AKL) ou Christchurch (CHC), puce ISO, permis MPI, RNATT (Cat 3) et quarantaine PEQ 10 j (0 j depuis l'Australie). Vérifié le 24 déc. 2026.", "Nouvelle-Zélande ★ guide"),
    },
    "de": {
        "sg": ("Singapur", "AVS / NParks, Schedules I–III, Changi (SIN) & CAPQ, 0–30 Tage AQC-Quarantäne", "Singapur-Regeln ansehen", "Interaktive Singapur-Karte", "Singapur wendet strenge tollwutfreie Einfuhrregeln unter AVS (NParks) nach Schedules I–III an. ISO-Mikrochip, AVS-Lizenz, CAPQ-Kontrolle in Changi (SIN) und 0–30 Tage AQC-Quarantäne. Geprüft am 24. Dez. 2026.", "Singapur ★ Guide"),
        "nz": ("Neuseeland", "MPI Biosecurity NZ, nur Luftfracht über AKL/CHC, 10 Tage PEQ (0 Tage aus AU)", "Neuseeland-Regeln ansehen", "Interaktive Neuseeland-Karte", "Neuseeland wendet strenge Biosicherheit unter MPI an. Internationale Einreise nur als Luftfracht über Auckland (AKL) oder Christchurch (CHC) mit ISO-Chip, MPI-Genehmigung, RNATT (Kat. 3) und 10 Tagen PEQ. Geprüft am 24. Dez. 2026.", "Neuseeland ★ Guide"),
    },
    "es": {
        "sg": ("Singapur", "AVS / NParks, Schedules I–III, Changi (SIN) y CAPQ, cuarentena AQC 0–30 días", "Ver normas de Singapur", "Mapa interactivo de Singapur", "Singapur aplica normas estrictas libres de rabia bajo AVS (NParks) según Schedules I–III. Microchip ISO, licencia AVS, inspección CAPQ en Changi (SIN) y cuarentena AQC de 0 a 30 días. Verificado el 24 dic. 2026.", "Singapur ★ guía"),
        "nz": ("Nueva Zelanda", "MPI Biosecurity NZ, solo carga aérea vía AKL/CHC, cuarentena PEQ 10 días (0 desde AU)", "Ver normas de Nueva Zelanda", "Mapa interactivo de Nueva Zelanda", "Nueva Zelanda aplica bioseguridad estricta bajo MPI. Entrada internacional solo como carga manifestada en Auckland (AKL) o Christchurch (CHC), microchip ISO, permiso MPI, RNATT y 10 días de PEQ. Verificado el 24 dic. 2026.", "Nueva Zelanda ★ guía"),
    },
    "it": {
        "sg": ("Singapore", "AVS / NParks, Schedules I–III, Changi (SIN) & CAPQ, quarantena AQC 0–30 gg", "Vedi regole Singapore", "Mappa interattiva di Singapore", "Singapore applica rigide regole antirabbia sotto AVS (NParks) per Schedules I–III. Microchip ISO, licenza AVS, ispezione CAPQ a Changi (SIN) e quarantena AQC 0–30 giorni. Verificato il 24 dic. 2026.", "Singapore ★ guida"),
        "nz": ("Nuova Zelanda", "MPI Biosecurity NZ, solo cargo via AKL/CHC, quarantena PEQ 10 gg (0 da AU)", "Vedi regole Nuova Zelanda", "Mappa interattiva Nuova Zelanda", "La Nuova Zelanda applica biosicurezza rigorosa sotto MPI. Ingresso internazionale solo come cargo ad Auckland (AKL) o Christchurch (CHC) con microchip ISO, permesso MPI, RNATT e 10 giorni di PEQ. Verificato il 24 dic. 2026.", "Nuova Zelanda ★ guida"),
    },
    "ja": {
        "sg": ("シンガポール", "AVS / NParks・Schedule I〜III・チャンギ(SIN) CAPQ・検疫0〜30日", "シンガポールのルールを見る", "シンガポール地図を開く", "シンガポールはAVS (NParks)のもとSchedule I〜IIIの厳格な検疫基準を適用。ISOマイクロチップ、AVS輸入許可、チャンギ空港(SIN) CAPQ検査、AQC検疫0〜30日。2026年12月24日確認。", "シンガポール ★ ガイド"),
        "nz": ("ニュージーランド", "MPIバイオセキュリティ・貨物輸送のみ(AKL/CHC)・10日間PEQ検疫", "ニュージーランドのルールを見る", "ニュージーランド地図を開く", "ニュージーランドはMPIのもと厳格な検疫を実施。国際到着はオークランド(AKL)またはクライストチャーチ(CHC)への貨物輸送のみ。ISOチップ、MPI許可、RNATT、10日間PEQ検疫（豪州発は0日）。2026年12月24日確認。", "ニュージーランド ★ ガイド"),
    },
    "ko": {
        "sg": ("싱가포르", "AVS / NParks · Schedule I~III · 창이(SIN) CAPQ · 0~30일 AQC 검역", "싱가포르 입국 규정 보기", "싱가포르 인터랙티브 지도", "싱가포르는 AVS(NParks) 기준 Schedule I~III에 따라 엄격한 검역을 적용합니다. ISO 마이크로칩, AVS 수입허가, 창이공항(SIN) CAPQ 검사, 출발국별 0~30일 AQC 검역. 2026년 12월 24일 확인.", "싱가포르 ★ 가이드"),
        "nz": ("뉴질랜드", "MPI 바이오시큐리티 · AKL/CHC 화물 입국 전용 · 10일 PEQ 검역(호주발 0일)", "뉴질랜드 입국 규정 보기", "뉴질랜드 인터랙티브 지도", "뉴질랜드는 MPI 기준 엄격한 검역을 적용합니다. 국제 입국은 오클랜드(AKL) 또는 크라이스트처치(CHC) 화물(Manifested Cargo)만 가능하며 ISO 칩, MPI 허가, RNATT, 10일 PEQ 검역이 필요합니다. 2026년 12월 24일 확인.", "뉴질랜드 ★ 가이드"),
    },
}

for lang in ("en", "fr", "de", "es", "it", "ja", "ko"):
    rel = "world-map/index.html" if lang == "en" else f"{lang}/world-map/index.html"
    pref = "" if lang == "en" else f"/{lang}"
    txt = read_site(rel)
    m = re.search(r"var GUIDES=(\{.*?\});;var LIVE=", txt, re.S)
    assert m, f"GUIDES JSON not found in {rel}"
    g = json.loads(m.group(1))
    sg_n, sg_line, sg_cta, sg_mcta, sg_sum, sg_opt = WM_LOCALIZED[lang]["sg"]
    nz_n, nz_line, nz_cta, nz_mcta, nz_sum, nz_opt = WM_LOCALIZED[lang]["nz"]
    g["702"] = {
        "id": "702", "flag": "sg", "name": sg_n, "short": sg_n, "slug": "Singapore",
        "aliases": ["SG", "Singapore", "Changi", "SIN"],
        "pin": [103.82, 1.35], "label_left": False, "label_dx": 10, "label_dy": 4,
        "title": sg_n, "line": sg_line, "cta": sg_cta,
        "url": f"{pref}/countries/singapore.html",
        "map_url": f"{pref}/countries/singapore-map.html",
        "map_cta": sg_mcta, "book": "generic", "summary": sg_sum,
        "kind": "link", "flag_src": "/assets/img/flags/sg.svg", "option": sg_opt,
    }
    g["554"] = {
        "id": "554", "flag": "nz", "name": nz_n, "short": nz_n, "slug": "New Zealand",
        "aliases": ["NZ", "New Zealand", "Auckland", "Wellington", "Christchurch", "AKL", "CHC"],
        "pin": [172.6, -41.5], "label_left": False, "label_dx": 10, "label_dy": 4,
        "title": nz_n, "line": nz_line, "cta": nz_cta,
        "url": f"{pref}/countries/new-zealand.html",
        "map_url": f"{pref}/countries/new-zealand-map.html",
        "map_cta": nz_mcta, "book": "generic", "summary": nz_sum,
        "kind": "link", "flag_src": "/assets/img/flags/nz.svg", "option": nz_opt,
    }
    txt = txt[:m.start(1)] + json.dumps(g, ensure_ascii=False) + txt[m.end(1):]
    txt = re.sub(r'home-c\.js\?v=[A-Za-z0-9._-]+', 'home-c.js?v=20261224lotb', txt)
    txt = re.sub(r'ppc-metro\.js\?v=[A-Za-z0-9._-]+', 'ppc-metro.js?v=20261224lotb', txt)
    write_both(rel, txt)
print("11. world-map/index.html (all 7 langs) updated")

# 12. sitemap.xml
sm = read_site("sitemap.xml")
new_urls = []
for slug in ("singapore", "new-zealand"):
    for suffix in ("", "-map"):
        for lang in ("en", "es", "fr", "de", "it", "ja", "ko"):
            pref = "" if lang == "en" else f"/{lang}"
            u = f"https://petpolicycheck.com{pref}/countries/{slug}{suffix}.html"
            if u not in sm:
                new_urls.append(f"  <url><loc>{u}</loc><lastmod>2026-12-24</lastmod></url>")
if new_urls:
    sm = sm.replace("</urlset>", "\n".join(new_urls) + "\n</urlset>", 1)
write_both("sitemap.xml", sm)
print(f"12. sitemap.xml updated (+{len(new_urls)} URLs)")
