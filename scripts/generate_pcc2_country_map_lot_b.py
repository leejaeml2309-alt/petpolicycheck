#!/usr/bin/env python3
"""
Unified PCC 2.0 Interactive Country Map Generator — Lot B (Singapore SG & New Zealand NZ).
Uses real Natural Earth 10m admin-1 polygons (scripts/pcc2_country_geo_paths_lot_b.json).
- Singapore: SIN is LIVE -> clickable (/airport/SIN/ or localized /{lang}/airport/SIN/).
- New Zealand: AKL, CHC, WLG, ZQN -> ALL paused/non-clickable (AKL & CHC noted as MPI-approved pet entry ports).
Generates byte-identical HTML in both site/ and static/ across all 7 languages (en, fr, de, es, it, ja, ko).
"""

import html
import json
import re
from pathlib import Path

WT = Path("/workspace/wt-pcc2-countries-lot-b-20261224")
LANGS = ["en", "fr", "de", "es", "it", "ja", "ko"]
GEO = json.loads((WT / "scripts" / "pcc2_country_geo_paths_lot_b.json").read_text(encoding="utf-8"))

UI_BASE = {
    "en": {
        "eyebrow": "Line 1 · Interactive country map",
        "sub": "Select a region on the map to view major cities, official entry rules and international airport status.",
        "planBtn": "Plan this trip",
        "guideBtn": "Full country guide",
        "regionLabel": "Region",
        "chooseRegion": "All regions (overview)…",
        "resetBtn": "Reset view",
        "legCap": "Capital",
        "legCity": "Major city",
        "legAp": "Airport (sheet paused)",
        "legApLive": "Airport (guide live)",
        "overviewEyebrow": "Country overview",
        "regionEyebrow": "Selected region",
        "citiesTitle": "Capital & tourist cities",
        "airportsTitle": "International airports (pet entry)",
        "airportsNote": "Airport sheets are paused until published — buttons activate automatically once live.",
        "airportsNoteLive": "Click an active airport badge to open its full terminal & pet arrival guide.",
        "airportPaused": "Sheet coming soon",
        "noRegionalAirport": "No major international entry airport inside this region. Main national entry airports:",
        "officialRuleTitle": "Official entry summary",
        "fullGuideCta": "Read full country guide →",
        "plannerCta": "Open Pet Travel Planner →",
        "allRegions": "All regions",
        "worldMapBack": "← World Map",
    },
    "fr": {
        "eyebrow": "Ligne 1 · Carte interactive par pays",
        "sub": "Cliquez sur une région de la carte pour voir les grandes villes, les règles d'entrée officielles et l'état des aéroports internationaux.",
        "planBtn": "Planifier ce voyage",
        "guideBtn": "Guide complet du pays",
        "regionLabel": "Région",
        "chooseRegion": "Toutes les régions (vue globale)…",
        "resetBtn": "Vue complète",
        "legCap": "Capitale",
        "legCity": "Grande ville",
        "legAp": "Aéroport (fiche en pause)",
        "legApLive": "Aéroport (fiche en ligne)",
        "overviewEyebrow": "Vue nationale",
        "regionEyebrow": "Région sélectionnée",
        "citiesTitle": "Capitale et villes touristiques",
        "airportsTitle": "Aéroports internationaux (entrée animaux)",
        "airportsNote": "Les fiches aéroport sont en pause jusqu'à publication — les boutons s'activeront automatiquement dès mise en ligne.",
        "airportsNoteLive": "Cliquez sur un aéroport actif pour ouvrir son guide complet des terminaux et de l'arrivée avec animal.",
        "airportPaused": "Fiche bientôt disponible",
        "noRegionalAirport": "Aucun grand aéroport international dans cette région. Principaux aéroports nationaux :",
        "officialRuleTitle": "Résumé officiel d'entrée",
        "fullGuideCta": "Lire le guide complet →",
        "plannerCta": "Ouvrir le Planificateur →",
        "allRegions": "Toutes les régions",
        "worldMapBack": "← Carte du monde",
    },
    "de": {
        "eyebrow": "Linie 1 · Interaktive Länderkarte",
        "sub": "Wählen Sie eine Region auf der Karte für Städte, offizielle Einreiseregeln und den Status der internationalen Flughäfen.",
        "planBtn": "Reise planen",
        "guideBtn": "Vollständiger Länderführer",
        "regionLabel": "Region",
        "chooseRegion": "Alle Regionen (Übersicht)…",
        "resetBtn": "Zurücksetzen",
        "legCap": "Hauptstadt",
        "legCity": "Wichtige Stadt",
        "legAp": "Flughafen (Seite in Vorbereitung)",
        "legApLive": "Flughafen (Guide online)",
        "overviewEyebrow": "Landesübersicht",
        "regionEyebrow": "Ausgewählte Region",
        "citiesTitle": "Hauptstadt & Touristenstädte",
        "airportsTitle": "Internationale Flughäfen (Haustiereinreise)",
        "airportsNote": "Flughafenseiten sind bis zur Veröffentlichung pausiert — Schaltflächen werden automatisch aktiv.",
        "airportsNoteLive": "Klicken Sie auf einen aktiven Flughafen für den vollständigen Terminal- und Ankunftsguide.",
        "airportPaused": "Demnächst verfügbar",
        "noRegionalAirport": "Kein großer internationaler Flughafen in dieser Region. Wichtigste Einreiseflughäfen:",
        "officialRuleTitle": "Offizielle Einreiseübersicht",
        "fullGuideCta": "Vollständigen Leitfaden lesen →",
        "plannerCta": "Reiseplaner öffnen →",
        "allRegions": "Alle Regionen",
        "worldMapBack": "← Weltkarte",
    },
    "es": {
        "eyebrow": "Línea 1 · Mapa interactivo por país",
        "sub": "Seleccione una región en el mapa para ver las principales ciudades, las normas oficiales de entrada y el estado de los aeropuertos internacionales.",
        "planBtn": "Planificar este viaje",
        "guideBtn": "Guía completa del país",
        "regionLabel": "Región",
        "chooseRegion": "Todas las regiones (vista general)…",
        "resetBtn": "Ver todo",
        "legCap": "Capital",
        "legCity": "Ciudad principal",
        "legAp": "Aeropuerto (ficha en pausa)",
        "legApLive": "Aeropuerto (guía activa)",
        "overviewEyebrow": "Vista nacional",
        "regionEyebrow": "Región seleccionada",
        "citiesTitle": "Capital y ciudades turísticas",
        "airportsTitle": "Aeropuertos internacionales (entrada de mascotas)",
        "airportsNote": "Las fichas de aeropuertos están en pausa hasta su publicación — se activarán automáticamente al estar en línea.",
        "airportsNoteLive": "Haga clic en un aeropuerto activo para abrir su guía completa de terminales y llegada con mascotas.",
        "airportPaused": "Ficha próximamente",
        "noRegionalAirport": "Sin gran aeropuerto internacional en esta región. Principales aeropuertos de entrada:",
        "officialRuleTitle": "Resumen oficial de entrada",
        "fullGuideCta": "Leer la guía completa →",
        "plannerCta": "Abrir el Planificador →",
        "allRegions": "Todas las regiones",
        "worldMapBack": "← Mapa del mundo",
    },
    "it": {
        "eyebrow": "Linea 1 · Mappa interattiva del paese",
        "sub": "Seleziona una regione sulla mappa per vedere le principali città, le regole ufficiali d'ingresso e lo stato degli aeroporti internazionali.",
        "planBtn": "Pianifica questo viaggio",
        "guideBtn": "Guida completa del paese",
        "regionLabel": "Regione",
        "chooseRegion": "Tutte le regioni (panoramica)…",
        "resetBtn": "Ripristina vista",
        "legCap": "Capitale",
        "legCity": "Città principale",
        "legAp": "Aeroporto (scheda in pausa)",
        "legApLive": "Aeroporto (guida attiva)",
        "overviewEyebrow": "Panoramica nazionale",
        "regionEyebrow": "Regione selezionata",
        "citiesTitle": "Capitale e città turistiche",
        "airportsTitle": "Aeroporti internazionali (ingresso animali)",
        "airportsNote": "Le schede aeroporto sono in pausa fino alla pubblicazione — i pulsanti si attiveranno automaticamente.",
        "airportsNoteLive": "Fai clic su un aeroporto attivo per aprire la guida completa a terminal e arrivo animali.",
        "airportPaused": "Scheda in arrivo",
        "noRegionalAirport": "Nessun grande aeroporto internazionale in questa regione. Principali aeroporti nazionali:",
        "officialRuleTitle": "Riepilogo ufficiale d'ingresso",
        "fullGuideCta": "Leggi la guida completa →",
        "plannerCta": "Apri il Pianificatore →",
        "allRegions": "Tutte le regioni",
        "worldMapBack": "← Mappa del mondo",
    },
    "ja": {
        "eyebrow": "1号線 · 国別インタラクティブ地図",
        "sub": "地図上の地域をクリックすると、主要都市・公式入国ルール・国際空港の案内状況が表示されます。",
        "planBtn": "旅行を計画する",
        "guideBtn": "国の完全ガイド",
        "regionLabel": "地域",
        "chooseRegion": "すべての地域（全体表示）…",
        "resetBtn": "表示をリセット",
        "legCap": "首都",
        "legCity": "主要都市",
        "legAp": "空港（ページ準備中）",
        "legApLive": "空港（ガイド公開中）",
        "overviewEyebrow": "全国概要",
        "regionEyebrow": "選択中の地域",
        "citiesTitle": "首都・主要観光都市",
        "airportsTitle": "国際空港（ペット入国）",
        "airportsNote": "各空港ページは公開準備中です。公開後に自動でクリック可能になります。",
        "airportsNoteLive": "公開中の空港バッジをクリックすると、ターミナル・検疫到着ガイドが開きます。",
        "airportPaused": "ページ準備中",
        "noRegionalAirport": "この地域には主要国際空港がありません。主な入国空港：",
        "officialRuleTitle": "公式入国ルール概要",
        "fullGuideCta": "国の完全ガイドを読む →",
        "plannerCta": "旅行プランナーを開く →",
        "allRegions": "すべての地域",
        "worldMapBack": "← 世界地図",
    },
    "ko": {
        "eyebrow": "1호선 · 국가별 인터랙티브 지도",
        "sub": "지도에서 지역을 클릭하면 주요 도시, 공식 입국 규정, 국제공항 안내 상태를 확인할 수 있습니다.",
        "planBtn": "여행 예산 계산하기",
        "guideBtn": "전체 국가 가이드",
        "regionLabel": "지역",
        "chooseRegion": "모든 지역(전체 보기)…",
        "resetBtn": "전체 보기",
        "legCap": "수도",
        "legCity": "주요 도시",
        "legAp": "공항(가이드 준비 중)",
        "legApLive": "공항(가이드 공개)",
        "overviewEyebrow": "국가 개요",
        "regionEyebrow": "선택한 지역",
        "citiesTitle": "수도 및 주요 관광 도시",
        "airportsTitle": "국제공항(반려동물 입국)",
        "airportsNote": "공항별 가이드는 공개 전까지 일시 중지 상태이며, 공개되면 자동으로 활성화됩니다.",
        "airportsNoteLive": "활성화된 공항 배지를 클릭하면 터미널 및 반려동물 입국 검역 가이드로 이동합니다.",
        "airportPaused": "가이드 준비 중",
        "noRegionalAirport": "이 지역에는 주요 국제 입국 공항이 없습니다. 주요 입국 공항:",
        "officialRuleTitle": "공식 입국 규정 요약",
        "fullGuideCta": "전체 국가 가이드 보기 →",
        "plannerCta": "여행 플래너 열기 →",
        "allRegions": "전체 지역",
        "worldMapBack": "← 세계 지도",
    },
}

SWITCH_TABS = [
    ("usa", "USA"), ("canada", "Canada"), ("mexico", "Mexico"), ("uk", "UK"),
    ("france", "France"), ("germany", "Germany"), ("italy", "Italy"), ("spain", "Spain"),
    ("portugal", "Portugal"), ("switzerland", "Switzerland"), ("netherlands", "Netherlands"),
    ("japan", "Japan"), ("south-korea", "South Korea"), ("singapore", "Singapore"),
    ("australia", "Australia"), ("new-zealand", "New Zealand"),
]

# ONLY live /airport/XXX/ pages are clickable. SIN is live on origin/main (PR #73); NZ airports are paused.
ACTIVE_AIRPORTS = {"SIN"}

MAPS = [
    {
        "slug": "singapore",
        "code": "SG",
        "viewBox": "0 0 640 480",
        "hasLiveAirport": True,
        "names": {
            "en": "Singapore", "fr": "Singapour", "de": "Singapur",
            "es": "Singapur", "it": "Singapore", "ja": "シンガポール", "ko": "싱가포르",
        },
        "titles": {
            "en": "Singapore Pet Travel Map",
            "fr": "Carte interactive Singapour — Voyager avec son animal",
            "de": "Singapur Haustier-Reisekarte",
            "es": "Mapa interactivo de Singapur — Viajar con mascotas",
            "it": "Mappa interattiva Singapore — Viaggiare con animali",
            "ja": "シンガポール ペット旅行マップ",
            "ko": "싱가포르 반려동물 여행 지도",
        },
        "facts": [
            ("Authority", "AVS / NParks"),
            ("Schedules", "I (0d) · II (10d) · III (30d)"),
            ("Air entry", "Changi (SIN) · CAPQ"),
            ("Quarantine", "0–30 days (AQC)"),
        ],
        "overviewText": "Singapore enforces strict rabies-free import controls under AVS (NParks) across Schedules I, II, and III. All air arrivals enter via Changi Airport (SIN) and undergo inspection at CAPQ (113A Airport Cargo Road); from 1 April 2026, a commercial pet agent is mandatory for air arrivals.",
        "officialNote": "ISO microchip, AVS import licence (SGD 50 standard / SGD 90 express), Schedule I/II/III rabies & RNATT protocol, CAPQ appointment, and AQC quarantine booking (Schedule II: 10 days; Schedule III: 30 days) where applicable. Land entry from Malaysia uses Tuas Checkpoint.",
        "insets": [],
        "regions": [
            {
                "id": "central", "name": "Central Singapore", "shortName": "Central",
                "fill": "#b82334", "lx": 368, "ly": 252,
                "d": GEO["singapore"]["regions"]["central"],
                "summary": "Central Singapore (Marina Bay, Civic District, Orchard, Sentosa). Home to most pet-friendly hotels, veterinary clinics, and coastal parks; international air arrivals enter via Changi (SIN) in the South-East.",
                "cities": [{"name": "Singapore", "capital": True}, {"name": "Orchard", "capital": False}, {"name": "Sentosa", "capital": False}],
            },
            {
                "id": "south-east", "name": "South-East (Changi)", "shortName": "South-East",
                "fill": "#d94b56", "lx": 482, "ly": 282,
                "d": GEO["singapore"]["regions"]["south-east"],
                "summary": "Eastern Singapore including Singapore Changi Airport (SIN) and the Changi Animal & Plant Quarantine Station (CAPQ, 113A Airport Cargo Road), the sole international air pet inspection station.",
                "cities": [{"name": "Changi", "capital": False}],
            },
            {
                "id": "north-east", "name": "North-East", "shortName": "North-East",
                "fill": "#e37b82", "lx": 456, "ly": 202,
                "d": GEO["singapore"]["regions"]["north-east"],
                "summary": "North-Eastern residential and park corridor (Punggol, Sengkang, Serangoon, Pulau Ubin). Easy road access from Changi Airport (SIN) via TPE.",
                "cities": [],
            },
            {
                "id": "north-west", "name": "North-West", "shortName": "North-West",
                "fill": "#d4a84f", "lx": 298, "ly": 176,
                "d": GEO["singapore"]["regions"]["north-west"],
                "summary": "Northern Singapore (Woodlands, Mandai, Bukit Panjang). Note: Woodlands Checkpoint is NOT the AVS land pet inspection station — land arrivals from Malaysia must use Tuas Checkpoint in the South-West.",
                "cities": [],
            },
            {
                "id": "south-west", "name": "South-West (Jurong & Tuas)", "shortName": "South-West",
                "fill": "#962f24", "lx": 176, "ly": 236,
                "d": GEO["singapore"]["regions"]["south-west"],
                "summary": "Western Singapore (Jurong, Clementi, Tuas) and home to the Animal Quarantine Centre (AQC, 2 Jalan Lekar) and Tuas Checkpoint (AVS land pet inspection station, Mon–Sat 07:00–12:00).",
                "cities": [{"name": "Jurong", "capital": False}],
            },
        ],
        "cities": [
            {"name": "Singapore", "capital": True,  "x": GEO["singapore"]["cities"]["Singapore"][0], "y": GEO["singapore"]["cities"]["Singapore"][1], "dx": 10,  "dy": 5,   "anchor": "start"},
            {"name": "Orchard",   "capital": False, "x": GEO["singapore"]["cities"]["Orchard"][0],   "y": GEO["singapore"]["cities"]["Orchard"][1],   "dx": -9,  "dy": 4,   "anchor": "end"},
            {"name": "Sentosa",   "capital": False, "x": GEO["singapore"]["cities"]["Sentosa"][0],   "y": GEO["singapore"]["cities"]["Sentosa"][1],   "dx": 10,  "dy": 5,   "anchor": "start"},
            {"name": "Jurong",    "capital": False, "x": GEO["singapore"]["cities"]["Jurong"][0],    "y": GEO["singapore"]["cities"]["Jurong"][1],    "dx": 0,   "dy": 16,  "anchor": "middle"},
            {"name": "Changi",    "capital": False, "x": GEO["singapore"]["cities"]["Changi"][0],    "y": GEO["singapore"]["cities"]["Changi"][1],    "dx": 0,   "dy": -10, "anchor": "middle"},
        ],
        "airports": [
            {
                "code": "SIN",
                "name": "Singapore Changi Airport",
                "role": "Primary AVS / CAPQ international air pet entry gateway (guide live)",
                "regionId": "south-east",
                "dotX": GEO["singapore"]["airports"]["SIN"][0],
                "dotY": GEO["singapore"]["airports"]["SIN"][1],
                "x": 598, "y": 270,
            },
        ],
    },
    {
        "slug": "new-zealand",
        "code": "NZ",
        "viewBox": "0 0 640 640",
        "hasLiveAirport": False,
        "names": {
            "en": "New Zealand", "fr": "Nouvelle-Zélande", "de": "Neuseeland",
            "es": "Nueva Zelanda", "it": "Nuova Zelanda", "ja": "ニュージーランド", "ko": "뉴질랜드",
        },
        "titles": {
            "en": "New Zealand Pet Travel Map",
            "fr": "Carte interactive Nouvelle-Zélande — Voyager avec son animal",
            "de": "Neuseeland Haustier-Reisekarte",
            "es": "Mapa interactivo de Nueva Zelanda — Viajar con mascotas",
            "it": "Mappa interattiva Nuova Zelanda — Viaggiare con animali",
            "ja": "ニュージーランド ペット旅行マップ",
            "ko": "뉴질랜드 반려동물 여행 지도",
        },
        "facts": [
            ("Authority", "MPI (Biosecurity NZ)"),
            ("Approved ports", "AKL & CHC only"),
            ("Transport", "Manifested cargo only"),
            ("Quarantine", "10d PEQ (0d from AU)"),
        ],
        "overviewText": "New Zealand maintains strict rabies-free biosecurity under the Ministry for Primary Industries (MPI). International pet arrivals are permitted ONLY as manifested cargo through Auckland (AKL) or Christchurch (CHC) — Wellington (WLG) and Queenstown (ZQN) are NOT MPI-approved international pet entry ports.",
        "officialNote": "ISO microchip, MPI import permit (Category 2/3), RNATT >= 0.5 IU/mL (Category 3: 3–24 months prior), 10-day post-entry quarantine (PEQ) at an MPI-approved facility in Auckland or Christchurch (0 days from Australia/Norfolk Island), and Dog Control Act breed restrictions.",
        "insets": [],
        "regions": [
            {
                "id": "auckland-northland", "name": "Auckland & Northland", "shortName": "Auckland & Northland",
                "fill": "#1e4a8a", "lx": 300, "ly": 82,
                "d": GEO["new-zealand"]["regions"]["auckland-northland"],
                "summary": "Upper North Island. Auckland Airport (AKL) is New Zealand's primary MPI-approved international pet entry port (manifested cargo only) with MPI-approved PEQ quarantine facilities nearby.",
                "cities": [{"name": "Auckland", "capital": False}],
            },
            {
                "id": "waikato-bop", "name": "Waikato & Bay of Plenty", "shortName": "Waikato & BOP",
                "fill": "#2a62a8", "lx": 374, "ly": 186,
                "d": GEO["new-zealand"]["regions"]["waikato-bop"],
                "summary": "Central-northern North Island including Rotorua, Taupō, and Hamilton. Pets entering internationally clear MPI biosecurity and PEQ in Auckland (AKL) before domestic road or air onward travel.",
                "cities": [{"name": "Rotorua", "capital": False}],
            },
            {
                "id": "central-north", "name": "Taranaki, Hawke's Bay & Manawatū", "shortName": "Central North",
                "fill": "#3b78bd", "lx": 438, "ly": 256,
                "d": GEO["new-zealand"]["regions"]["central-north"],
                "summary": "Central North Island regions between Waikato and Wellington. Accessible by road or domestic flight after clearing MPI entry at AKL or CHC.",
                "cities": [],
            },
            {
                "id": "wellington", "name": "Wellington", "shortName": "Wellington",
                "fill": "#b82334", "lx": None, "ly": None,
                "d": GEO["new-zealand"]["regions"]["wellington"],
                "summary": "New Zealand's capital city at the southern tip of the North Island. Note: Wellington Airport (WLG) is NOT an MPI-approved international pet entry port — international pets must land at AKL or CHC first.",
                "cities": [{"name": "Wellington", "capital": True}],
            },
            {
                "id": "top-of-south", "name": "Nelson, Tasman & Marlborough", "shortName": "Nelson–Marlborough",
                "fill": "#1f6e5c", "lx": 304, "ly": 324,
                "d": GEO["new-zealand"]["regions"]["top-of-south"],
                "summary": "Northern South Island (Abel Tasman, Marlborough Sounds, Picton ferry terminal). Connected to Wellington via Cook Strait ferries and to Christchurch (CHC) by highway.",
                "cities": [],
            },
            {
                "id": "canterbury", "name": "Canterbury", "shortName": "Canterbury",
                "fill": "#22577a", "lx": 296, "ly": 408,
                "d": GEO["new-zealand"]["regions"]["canterbury"],
                "summary": "Central-eastern South Island. Christchurch Airport (CHC) is the South Island's sole MPI-approved international pet entry port (manifested cargo only), with MPI-approved PEQ quarantine facilities.",
                "cities": [{"name": "Christchurch", "capital": False}],
            },
            {
                "id": "west-coast", "name": "West Coast", "shortName": "West Coast",
                "fill": "#c9a24a", "lx": 182, "ly": 376,
                "d": GEO["new-zealand"]["regions"]["west-coast"],
                "summary": "Glaciers and rugged Tasman Sea coastline of the South Island. International pets enter via Christchurch (CHC) before driving across Arthur's Pass or Haast Pass.",
                "cities": [],
            },
            {
                "id": "otago-southland", "name": "Otago & Southland", "shortName": "Otago & Southland",
                "fill": "#1a3d73", "lx": 236, "ly": 540,
                "d": GEO["new-zealand"]["regions"]["otago-southland"],
                "summary": "Southern South Island (Queenstown, Dunedin, Fiordland, Stewart Island). Note: Queenstown Airport (ZQN) is NOT an MPI-approved international pet entry port — international pets must clear MPI at CHC or AKL first.",
                "cities": [{"name": "Queenstown", "capital": False}],
            },
        ],
        "cities": [
            {"name": "Auckland",     "capital": False, "x": GEO["new-zealand"]["cities"]["Auckland"][0],     "y": GEO["new-zealand"]["cities"]["Auckland"][1],     "dx": -10, "dy": 4,   "anchor": "end"},
            {"name": "Rotorua",      "capital": False, "x": GEO["new-zealand"]["cities"]["Rotorua"][0],      "y": GEO["new-zealand"]["cities"]["Rotorua"][1],      "dx": 10,  "dy": 4,   "anchor": "start"},
            {"name": "Wellington",   "capital": True,  "x": GEO["new-zealand"]["cities"]["Wellington"][0],   "y": GEO["new-zealand"]["cities"]["Wellington"][1],   "dx": 10,  "dy": -6,  "anchor": "start"},
            {"name": "Christchurch", "capital": False, "x": GEO["new-zealand"]["cities"]["Christchurch"][0], "y": GEO["new-zealand"]["cities"]["Christchurch"][1], "dx": 10,  "dy": 14,  "anchor": "start"},
            {"name": "Queenstown",   "capital": False, "x": GEO["new-zealand"]["cities"]["Queenstown"][0],   "y": GEO["new-zealand"]["cities"]["Queenstown"][1],   "dx": -10, "dy": -6,  "anchor": "end"},
        ],
        "airports": [
            {
                "code": "AKL", "name": "Auckland Airport",
                "role": "MPI-approved international pet entry port (North Island · manifested cargo)",
                "regionId": "auckland-northland",
                "dotX": GEO["new-zealand"]["airports"]["AKL"][0], "dotY": GEO["new-zealand"]["airports"]["AKL"][1],
                "x": 472, "y": 136,
            },
            {
                "code": "CHC", "name": "Christchurch Airport",
                "role": "MPI-approved international pet entry port (South Island · manifested cargo)",
                "regionId": "canterbury",
                "dotX": GEO["new-zealand"]["airports"]["CHC"][0], "dotY": GEO["new-zealand"]["airports"]["CHC"][1],
                "x": 418, "y": 410,
            },
            {
                "code": "WLG", "name": "Wellington Airport",
                "role": "Major international/domestic hub — NOT MPI-approved for international pet entry",
                "regionId": "wellington",
                "dotX": GEO["new-zealand"]["airports"]["WLG"][0], "dotY": GEO["new-zealand"]["airports"]["WLG"][1],
                "x": 486, "y": 352,
            },
            {
                "code": "ZQN", "name": "Queenstown Airport",
                "role": "Major tourist hub — NOT MPI-approved for international pet entry",
                "regionId": "otago-southland",
                "dotX": GEO["new-zealand"]["airports"]["ZQN"][0], "dotY": GEO["new-zealand"]["airports"]["ZQN"][1],
                "x": 110, "y": 510,
            },
        ],
    },
]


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
    if href == "/world-map/" and lang in ("fr", "de", "es", "it", "ja", "ko"):
        return f"/{lang}/world-map/"
    return href


def build_hreflang_block(slug: str) -> str:
    return "\n".join([
        f'<link rel="alternate" hreflang="en" href="https://petpolicycheck.com/countries/{slug}-map.html">',
        f'<link rel="alternate" hreflang="es" href="https://petpolicycheck.com/es/countries/{slug}-map.html">',
        f'<link rel="alternate" hreflang="fr" href="https://petpolicycheck.com/fr/countries/{slug}-map.html">',
        f'<link rel="alternate" hreflang="de" href="https://petpolicycheck.com/de/countries/{slug}-map.html">',
        f'<link rel="alternate" hreflang="it" href="https://petpolicycheck.com/it/countries/{slug}-map.html">',
        f'<link rel="alternate" hreflang="ja" href="https://petpolicycheck.com/ja/countries/{slug}-map.html">',
        f'<link rel="alternate" hreflang="ko" href="https://petpolicycheck.com/ko/countries/{slug}-map.html">',
        f'<link rel="alternate" hreflang="x-default" href="https://petpolicycheck.com/countries/{slug}-map.html">',
    ])


def airports_for_lang(mcfg: dict, lang: str) -> list:
    out = []
    for a in mcfg["airports"]:
        a = dict(a)
        code = a["code"]
        if code in ACTIVE_AIRPORTS and (WT / "site" / "airport" / code / "index.html").exists():
            a["hasSheet"] = True
            loc = WT / "site" / lang / "airport" / code / "index.html"
            a["href"] = f"/{lang}/airport/{code}/" if lang != "en" and loc.exists() else f"/airport/{code}/"
        else:
            a["hasSheet"] = False
            a.pop("href", None)
        out.append(a)
    return out


def render_map_page(mcfg: dict, lang: str) -> str:
    slug = mcfg["slug"]
    code = mcfg["code"]
    pref = lang_prefix(lang)
    ui = dict(UI_BASE[lang])
    if mcfg.get("hasLiveAirport"):
        ui["legAp"] = ui["legApLive"]
        ui["airportsNote"] = ui["airportsNoteLive"]

    shell_path = WT / "site" / (f"{lang}/countries/uae.html" if lang != "en" else "countries/uae.html")
    out = shell_path.read_text(encoding="utf-8")

    out = out.replace('<body class="v-c pcc2-theme pcc2-l1">', '<body class="v-c pcc2-theme pcc2-l1 pcc2-map">', 1)

    extra_css = (
        '<link rel="stylesheet" href="/assets/css/pcc-country-map.css?v=20261203m2">\n'
        '<link rel="stylesheet" href="/assets/css/pcc2-region-map.css?v=20261223pr58c">\n'
    )
    out = out.replace("</head>", extra_css + "</head>", 1)

    title = f"{mcfg['titles'][lang]} | PetPolicyCheck"
    desc = f"{mcfg['names'][lang]} interactive pet travel map: regional divisions, capital and major tourist cities, official entry rules and international airport status."
    canonical = f"https://petpolicycheck.com{pref}/countries/{slug}-map.html"

    out = re.sub(r"<title>.*?</title>", f"<title>{esc(title)}</title>", out, count=1, flags=re.S)
    out = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{esc(desc)}">', out, count=1)
    out = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{esc(canonical)}">', out, count=1)
    hreflang_rx = r'(?:<link rel="alternate" hreflang="[^"]+" href="[^"]+">\s*)+'
    out = re.sub(hreflang_rx, build_hreflang_block(slug) + "\n", out, count=1)
    out = re.sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{esc(title)}">', out, count=1)
    out = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{esc(desc)}">', out, count=1)
    out = re.sub(r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{esc(canonical)}">', out, count=1)

    guide_url = localize_href(f"/countries/{slug}.html", lang)
    planner_url = localize_href(f"/planner/?to={code}", lang)
    world_url = localize_href("/world-map/", lang)

    tabs_html = [f'<a class="msw-tab world-back" href="{esc(world_url)}"><span>{esc(ui["worldMapBack"])}</span></a>']
    for t_slug, t_lbl in SWITCH_TABS:
        if t_slug in ("portugal", "switzerland", "netherlands", "singapore", "new-zealand"):
            t_href = f"{pref}/countries/{t_slug}-map.html"
        else:
            t_href = f"/{lang}/countries/{t_slug}-map.html" if lang in ("fr", "de", "es", "it", "ja") else f"/countries/{t_slug}-map.html"
        cls = "msw-tab is-current" if t_slug == slug else "msw-tab"
        aria_cur = ' aria-current="page"' if t_slug == slug else ""
        tabs_html.append(f'<a class="{cls}" href="{esc(t_href)}"{aria_cur}><span>{esc(t_lbl)}</span></a>')

    facts_html = "".join(
        f'<li><span class="k">{esc(k)}</span><span class="v">{esc(v)}</span></li>'
        for k, v in mcfg["facts"]
    )

    regions_clean = []
    for r in mcfg["regions"]:
        rc = dict(r)
        if rc.get("lx") is None:
            rc.pop("lx", None)
            rc.pop("ly", None)
        regions_clean.append(rc)

    js_payload = {
        "slug": slug,
        "code": code,
        "countryName": mcfg["names"][lang],
        "overviewText": mcfg["overviewText"],
        "officialNote": mcfg["officialNote"],
        "guideUrl": guide_url,
        "plannerUrl": planner_url,
        "insets": mcfg["insets"],
        "regions": regions_clean,
        "cities": mcfg["cities"],
        "airports": airports_for_lang(mcfg, lang),
        "i18n": ui,
    }

    main_html = f"""<main class="wrap" id="main">
<div id="country-map" class="pcm-root">
  <section class="pcm-hero" style="text-align:center">
    <p class="tqa-eyebrow" style="text-align:center">{esc(ui["eyebrow"])}</p>
    <h1>{esc(mcfg["titles"][lang])}</h1>
    <p class="pcm-subt">{esc(ui["sub"])}</p>
  </section>

  <div class="pcm-strip" role="region" aria-label="{esc(mcfg['names'][lang])} key facts">
    <ul class="pcm-facts">{facts_html}</ul>
    <div class="pcm-cta">
      <a class="pcm-btn" href="{esc(planner_url)}">{esc(ui["planBtn"])}</a>
      <a class="pcm-btn alt" href="{esc(guide_url)}">{esc(ui["guideBtn"])}</a>
    </div>
  </div>

  <nav aria-label="Country maps" class="map-switch" id="map-switch">{"".join(tabs_html)}</nav>

  <div class="pcc2-rmap-cockpit">
    <section class="pcc2-rmap-card" aria-label="{esc(mcfg['names'][lang])} interactive map">
      <div class="pcc2-rmap-tools">
        <div class="pcc2-rmap-picker">
          <label for="pcc2-region-pick">{esc(ui["regionLabel"])}</label>
          <select id="pcc2-region-pick"><option value="">{esc(ui["chooseRegion"])}</option></select>
          <button type="button" class="pcc2-rmap-reset" id="pcc2-region-reset" hidden>{esc(ui["resetBtn"])}</button>
        </div>
        <div class="pcc2-rmap-legend">
          <span><i class="pcc2-lg-dot pcc2-lg-dot--cap"></i>{esc(ui["legCap"])}</span>
          <span><i class="pcc2-lg-dot pcc2-lg-dot--city"></i>{esc(ui["legCity"])}</span>
          <span><b class="pcc2-lg-ap">✈</b>{esc(ui["legAp"])}</span>
        </div>
      </div>
      <svg id="pcc2-svg-map" viewBox="{esc(mcfg['viewBox'])}" role="group" aria-label="{esc(mcfg['names'][lang])} regions"></svg>
      <p class="pcc2-rmap-note">{esc(ui["airportsNote"])}</p>
    </section>

    <aside class="pcc2-rmap-panel" id="pcc2-map-panel" aria-live="polite" aria-labelledby="pcm-h"></aside>
  </div>

  <section class="pcc2-rmap-portal" aria-labelledby="portal-h">
    <h2 id="portal-h">{esc(ui["allRegions"])} ({len(mcfg["regions"])})</h2>
    <div class="pcc2-reg-grid" id="pcc2-region-grid"></div>
  </section>
</div>
<script>window.PCC2_MAP_DATA={json.dumps(js_payload, ensure_ascii=False)};</script>
<script src="/assets/js/pcc2-region-map.js?v=20261223pr58d" defer></script>
</main>"""

    out, n = re.subn(r"<main\b[^>]*>.*?</main>", lambda _: main_html, out, count=1, flags=re.S)
    assert n == 1, f"Failed to replace <main> in {lang}/{slug}-map"

    out = re.sub(r'ppc-metro\.js\?v=[A-Za-z0-9._-]+', 'ppc-metro.js?v=20261224lotb', out)
    return out


def main():
    count = 0
    for mcfg in MAPS:
        for lang in LANGS:
            html_out = render_map_page(mcfg, lang)
            rel = f"{lang}/countries/{mcfg['slug']}-map.html" if lang != "en" else f"countries/{mcfg['slug']}-map.html"
            for root in ("site", "static"):
                dst = WT / root / rel
                dst.parent.mkdir(parents=True, exist_ok=True)
                dst.write_text(html_out, encoding="utf-8")
            count += 1
    print(f"Generated {count} interactive country map pages (x2 site/static = {count*2} files).")


if __name__ == "__main__":
    main()
