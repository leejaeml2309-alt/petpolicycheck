#!/usr/bin/env python3
"""
Unified PCC 2.0 Interactive Country Map Generator (Portugal, Switzerland, Netherlands & future countries).
Follows Marc's permanent rule (23/12/2026):
- Pearly-white #f7f4ec panels, 45-degree beveled gold/white double borders, aligned 2-column layout, 100% centered hero.
- ZERO calendar / countdown widget.
- Regional divisions in country colors, capital + major tourist cities, busiest international airports.
- Airport buttons clickable ONLY when hasSheet === true (/airport/XXX/); currently hasSheet: false (paused / non-clickable).
- Generates byte-identical HTML in both site/ and static/ across all 7 languages (en, fr, de, es, it, ja, ko).
"""

import html
import json
import re
import sys
from pathlib import Path

WT = Path(__file__).resolve().parent.parent
LANGS = ["en", "fr", "de", "es", "it", "ja", "ko"]

UI = {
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
        "overviewEyebrow": "Country overview",
        "regionEyebrow": "Selected region",
        "citiesTitle": "Capital & tourist cities",
        "airportsTitle": "International airports (pet entry)",
        "airportsNote": "Airport sheets are paused until published — buttons activate automatically once live.",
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
        "overviewEyebrow": "Vue nationale",
        "regionEyebrow": "Région sélectionnée",
        "citiesTitle": "Capitale et villes touristiques",
        "airportsTitle": "Aéroports internationaux (entrée animaux)",
        "airportsNote": "Les fiches aéroport sont en pause jusqu'à publication — les boutons s'activeront automatiquement dès mise en ligne.",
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
        "overviewEyebrow": "Landesübersicht",
        "regionEyebrow": "Ausgewählte Region",
        "citiesTitle": "Hauptstadt & Touristenstädte",
        "airportsTitle": "Internationale Flughäfen (Haustiereinreise)",
        "airportsNote": "Flughafenseiten sind bis zur Veröffentlichung pausiert — Schaltflächen werden automatisch aktiv.",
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
        "overviewEyebrow": "Vista nacional",
        "regionEyebrow": "Región seleccionada",
        "citiesTitle": "Capital y ciudades turísticas",
        "airportsTitle": "Aeropuertos internacionales (entrada de mascotas)",
        "airportsNote": "Las fichas de aeropuertos están en pausa hasta su publicación — se activarán automáticamente al estar en línea.",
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
        "overviewEyebrow": "Panoramica nazionale",
        "regionEyebrow": "Regione selezionata",
        "citiesTitle": "Capitale e città turistiche",
        "airportsTitle": "Aeroporti internazionali (ingresso animali)",
        "airportsNote": "Le schede aeroporto sono in pausa fino alla pubblicazione — i pulsanti si attiveranno automaticamente.",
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
        "overviewEyebrow": "全国概要",
        "regionEyebrow": "選択中の地域",
        "citiesTitle": "首都・主要観光都市",
        "airportsTitle": "国際空港（ペット入国）",
        "airportsNote": "各空港ページは公開準備中です。公開後に自動でクリック可能になります。",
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
        "chooseRegion": "전체 지역 보기…",
        "resetBtn": "전체 보기",
        "legCap": "수도",
        "legCity": "주요 도시",
        "legAp": "공항 (상세 페이지 준비 중)",
        "overviewEyebrow": "국가 개요",
        "regionEyebrow": "선택된 지역",
        "citiesTitle": "수도 및 주요 관광 도시",
        "airportsTitle": "국제공항 (반려동물 입국)",
        "airportsNote": "공항별 상세 페이지는 게시 전까지 일시 정지 상태이며, 게시되면 자동으로 클릭 가능해집니다.",
        "airportPaused": "상세 페이지 준비 중",
        "noRegionalAirport": "이 지역에는 주요 국제공항이 없습니다. 주요 입국 공항:",
        "officialRuleTitle": "공식 입국 규정 요약",
        "fullGuideCta": "전체 국가 가이드 보기 →",
        "plannerCta": "반려동물 여행 플래너 열기 →",
        "allRegions": "모든 지역",
        "worldMapBack": "← 세계 지도",
    },
}

MAPS = [
    {
        "slug": "portugal",
        "code": "PT",
        "viewBox": "0 0 640 620",
        "names": {
            "en": "Portugal", "fr": "Portugal", "de": "Portugal", "es": "Portugal",
            "it": "Portogallo", "ja": "ポルトガル", "ko": "포르투갈"
        },
        "titles": {
            "en": "Travel Portugal with your pet — Interactive Map",
            "fr": "Voyager au Portugal avec votre animal — Carte interactive",
            "de": "Mit Haustier nach Portugal reisen — Interaktive Karte",
            "es": "Viajar a Portugal con tu mascota — Mapa interactivo",
            "it": "Viaggiare in Portogallo con il tuo animale — Mappa interattiva",
            "ja": "ペットと行くポルトガル — インタラクティブ地図",
            "ko": "반려동물과 포르투갈 여행 — 인터랙티브 지도",
        },
        "facts": [
            ("EU rules", "Reg. (EU) 2026/131 · ISO chip + rabies"),
            ("DGAV check", "€43.17 (1 pet) · 48 h prior notice"),
            ("Entry points", "LIS · OPO · FAO · FNC · PDL"),
        ],
        "overviewText": "Portugal applies EU Regulation (EU) 2026/131. Non-EU arrivals must enter via a DGAV travellers' point of entry (Lisbon, Porto, Faro, Funchal, Ponta Delgada, Terceira) with written notice at least 48 hours before arrival.",
        "officialNote": "DGAV official veterinary check fee: €43.17 for 1 animal (€86.34 for 2+ animals). Rabies titer required only from unlisted non-EU origins (including South Korea). 7 regulated dog breeds require specific Portuguese compliance.",
        "insets": [
            {"x": 24, "y": 40, "w": 170, "h": 110, "label": "Azores (Açores)"},
            {"x": 24, "y": 440, "w": 170, "h": 115, "label": "Madeira"},
        ],
        "regions": [
            {
                "id": "norte", "name": "Norte", "shortName": "Norte",
                "fill": "#1f6f58", "lx": 388, "ly": 112,
                "d": "M 308 38 L 465 32 L 505 80 L 492 160 L 395 170 L 315 158 L 298 95 Z",
                "summary": "Northern Portugal (Porto, Douro Valley, Braga). International pet arrivals from non-EU origins enter via Porto Airport (OPO), an official DGAV travellers' point of entry.",
                "cities": [{"name": "Porto", "capital": False}]
            },
            {
                "id": "centro", "name": "Centro", "shortName": "Centro",
                "fill": "#2d8a6e", "lx": 378, "ly": 238,
                "d": "M 315 158 L 395 170 L 492 160 L 472 288 L 368 308 L 288 296 L 285 225 Z",
                "summary": "Central Portugal including Coimbra, Aveiro and Serra da Estrela. Pet travellers typically arrive via Lisbon (LIS) or Porto (OPO) and continue by car or CP train.",
                "cities": [{"name": "Coimbra", "capital": False}]
            },
            {
                "id": "lisboa", "name": "Lisboa", "shortName": "Lisboa",
                "fill": "#b53629", "lx": 292, "ly": 344,
                "d": "M 288 296 L 348 304 L 345 376 L 274 374 L 264 334 Z",
                "summary": "Lisbon Metropolitan Area (Lisbon, Sintra, Cascais). Lisbon Humberto Delgado Airport (LIS) is Portugal's busiest DGAV travellers' point of entry and TAP Air Portugal's hub.",
                "cities": [{"name": "Lisbon", "capital": True}, {"name": "Sintra", "capital": False}]
            },
            {
                "id": "alentejo", "name": "Alentejo", "shortName": "Alentejo",
                "fill": "#c9a24a", "lx": 405, "ly": 418,
                "d": "M 348 304 L 368 308 L 472 288 L 486 435 L 448 504 L 330 500 L 315 418 L 345 376 Z",
                "summary": "Alentejo plains and Atlantic coast (Évora, Comporta). Popular road-trip region with pets arriving through Lisbon (LIS) or Faro (FAO).",
                "cities": []
            },
            {
                "id": "algarve", "name": "Algarve", "shortName": "Algarve",
                "fill": "#962f24", "lx": 392, "ly": 548,
                "d": "M 330 500 L 448 504 L 468 548 L 420 578 L 315 572 L 308 532 Z",
                "summary": "Southern coast (Faro, Lagos, Albufeira). Faro Airport (FAO) is a designated DGAV travellers' point of entry for non-EU pet arrivals.",
                "cities": [{"name": "Faro", "capital": False}]
            },
            {
                "id": "madeira", "name": "Madeira", "shortName": "Madeira",
                "fill": "#165b49", "lx": 109, "ly": 495,
                "d": "M 55 486 L 135 478 L 160 494 L 138 514 L 58 510 Z",
                "summary": "Autonomous Region of Madeira. Funchal Cristiano Ronaldo Airport (FNC) is an official DGAV travellers' point of entry for dogs and cats.",
                "cities": [{"name": "Funchal", "capital": False}]
            },
            {
                "id": "azores", "name": "Azores", "shortName": "Azores",
                "fill": "#3e8e8a", "lx": 109, "ly": 98,
                "d": "M 46 86 L 86 78 L 106 94 L 78 106 Z M 118 90 L 168 86 L 176 106 L 128 112 Z",
                "summary": "Autonomous Region of the Azores. Ponta Delgada (PDL) and Lajes/Terceira (TER) are designated DGAV travellers' points of entry.",
                "cities": []
            },
        ],
        "cities": [
            {"name": "Porto", "x": 325, "y": 135, "capital": False, "dx": -10, "dy": 4, "anchor": "end"},
            {"name": "Coimbra", "x": 335, "y": 236, "capital": False, "dx": -10, "dy": 4, "anchor": "end"},
            {"name": "Sintra", "x": 274, "y": 332, "capital": False, "dx": -10, "dy": -4, "anchor": "end"},
            {"name": "Lisbon", "x": 298, "y": 355, "capital": True, "dx": -12, "dy": 14, "anchor": "end"},
            {"name": "Faro", "x": 402, "y": 568, "capital": False, "dx": 10, "dy": 4, "anchor": "start"},
        ],
        "airports": [
            {"code": "LIS", "name": "Lisbon Humberto Delgado Airport", "role": "Main DGAV entry hub · TAP Air Portugal", "regionId": "lisboa", "x": 334, "y": 348, "hasSheet": True},
            {"code": "OPO", "name": "Porto Francisco Sá Carneiro Airport", "role": "Northern DGAV travellers' entry point", "regionId": "norte", "x": 362, "y": 124, "hasSheet": False},
            {"code": "FAO", "name": "Faro Airport (Algarve)", "role": "Southern DGAV travellers' entry point", "regionId": "algarve", "x": 438, "y": 554, "hasSheet": False},
            {"code": "FNC", "name": "Madeira Cristiano Ronaldo Airport", "role": "Madeira DGAV travellers' entry point", "regionId": "madeira", "x": 112, "y": 530, "hasSheet": False},
        ],
    },
    {
        "slug": "switzerland",
        "code": "CH",
        "viewBox": "0 0 760 490",
        "names": {
            "en": "Switzerland", "fr": "Suisse", "de": "Schweiz", "es": "Suiza",
            "it": "Svizzera", "ja": "スイス", "ko": "스위스"
        },
        "titles": {
            "en": "Travel Switzerland with your pet — Interactive Map",
            "fr": "Voyager en Suisse avec votre animal — Carte interactive",
            "de": "Mit Haustier in die Schweiz reisen — Interaktive Karte",
            "es": "Viajar a Suiza con tu mascota — Mapa interactivo",
            "it": "Viaggiare in Svizzera con il tuo animale — Mappa interattiva",
            "ja": "ペットと行くスイス — インタラクティブ地図",
            "ko": "반려동물과 스위스 여행 — 인터랙티브 지도",
        },
        "facts": [
            ("FSVO / BLV", "EU-aligned rules · ISO chip + rabies"),
            ("Air entry", "Direct non-EU: ZRH · GVA · BSL only"),
            ("Docked ears/tail", "Import ban on docked dogs (short holiday exempt)"),
        ],
        "overviewText": "Switzerland aligns with EU pet entry rules via FSVO/BLV/OSAV. Direct air arrivals from non-EU third countries must land at Zurich (ZRH), Geneva (GVA) or EuroAirport Basel-Mulhouse (BSL) for customs and veterinary inspection.",
        "officialNote": "ISO 11784 microchip, rabies vaccination (>= 12 weeks, 21-day wait), and rabies titer + FSVO import permit when arriving from non-EU rabies-risk countries. Cantonal dog breed lists vary by canton (e.g. Geneva, Zurich, Valais, Vaud).",
        "insets": [],
        "regions": [
            {
                "id": "basel", "name": "Basel", "shortName": "Basel",
                "fill": "#b52b27", "lx": 270, "ly": 86,
                "d": "M 205 62 L 325 54 L 348 112 L 245 122 L 195 100 Z",
                "summary": "Basel-Stadt & Basel-Landschaft tri-border region. Served by EuroAirport Basel-Mulhouse-Freiburg (BSL), an authorized Swiss entry airport.",
                "cities": [{"name": "Basel", "capital": False}]
            },
            {
                "id": "zurich", "name": "Zurich", "shortName": "Zurich",
                "fill": "#c9443e", "lx": 445, "ly": 112,
                "d": "M 325 54 L 545 48 L 575 135 L 495 168 L 375 155 L 348 112 Z",
                "summary": "Canton of Zurich & Northern Switzerland. Zurich Airport (ZRH) is Switzerland's primary international pet entry airport and SWISS hub. Note cantonal restricted-dog rules in Zurich.",
                "cities": [{"name": "Zurich", "capital": False}]
            },
            {
                "id": "bern", "name": "Bern", "shortName": "Bern",
                "fill": "#d9b765", "lx": 285, "ly": 208,
                "d": "M 195 100 L 245 122 L 348 112 L 375 155 L 368 258 L 285 292 L 205 256 L 190 175 Z",
                "summary": "Canton of Bern — federal capital Bern and Bernese Oberland (Interlaken). Pet-friendly SBB rail network across the region.",
                "cities": [{"name": "Bern", "capital": True}, {"name": "Interlaken", "capital": False}]
            },
            {
                "id": "lucerne", "name": "Lucerne & Central", "shortName": "Lucerne",
                "fill": "#7c94b3", "lx": 438, "ly": 212,
                "d": "M 375 155 L 495 168 L 512 260 L 420 282 L 368 258 Z",
                "summary": "Central Switzerland (Lucerne, Lake Lucerne, Zug). Easily reached by direct SBB train from Zurich Airport (ZRH).",
                "cities": [{"name": "Lucerne", "capital": False}]
            },
            {
                "id": "vaud", "name": "Vaud", "shortName": "Vaud",
                "fill": "#8fa6c2", "lx": 146, "ly": 248,
                "d": "M 105 182 L 190 175 L 205 256 L 185 316 L 106 312 L 88 254 Z",
                "summary": "Canton of Vaud (Lausanne, Montreux, Lake Geneva). Note cantonal rules for listed dog breeds in Vaud.",
                "cities": [{"name": "Lausanne", "capital": False}]
            },
            {
                "id": "geneva", "name": "Geneva", "shortName": "Geneva",
                "fill": "#962f24", "lx": 74, "ly": 334,
                "d": "M 36 306 L 106 312 L 112 365 L 44 374 Z",
                "summary": "Canton of Geneva. Geneva Airport (GVA) is an official Swiss border inspection point for direct non-EU pet arrivals. Strict cantonal breed restrictions apply in Geneva.",
                "cities": [{"name": "Geneva", "capital": False}]
            },
            {
                "id": "valais", "name": "Valais", "shortName": "Valais",
                "fill": "#a8564c", "lx": 276, "ly": 362,
                "d": "M 185 316 L 205 256 L 285 292 L 395 298 L 402 405 L 235 432 L 148 390 Z",
                "summary": "Canton of Valais (Zermatt, Sion, Verbier). Note cantonal dog breed regulations in Valais; dogs travel widely on SBB & Matterhorn Gotthard Bahn.",
                "cities": [{"name": "Zermatt", "capital": False}]
            },
            {
                "id": "ticino", "name": "Ticino", "shortName": "Ticino",
                "fill": "#d08a5c", "lx": 465, "ly": 388,
                "d": "M 395 298 L 420 282 L 522 308 L 538 438 L 442 454 L 402 405 Z",
                "summary": "Italian-speaking Canton of Ticino (Lugano, Locarno, Bellinzona). Check cantonal dog-permit requirements before moving with listed breeds.",
                "cities": [{"name": "Lugano", "capital": False}]
            },
            {
                "id": "graubunden", "name": "Graubünden", "shortName": "Graubünden",
                "fill": "#5a7a6e", "lx": 616, "ly": 248,
                "d": "M 495 168 L 575 135 L 708 168 L 724 316 L 598 358 L 522 308 L 512 260 Z",
                "summary": "Canton of Graubünden (St. Moritz, Davos, Chur). Alpine holiday region connected by Rhaetian Railway from Zurich (ZRH).",
                "cities": []
            },
        ],
        "cities": [
            {"name": "Basel", "x": 265, "y": 72, "capital": False, "dx": -10, "dy": 4, "anchor": "end"},
            {"name": "Zurich", "x": 455, "y": 118, "capital": False, "dx": 10, "dy": 4, "anchor": "start"},
            {"name": "Bern", "x": 272, "y": 198, "capital": True, "dx": -10, "dy": -6, "anchor": "end"},
            {"name": "Lucerne", "x": 418, "y": 196, "capital": False, "dx": 10, "dy": 4, "anchor": "start"},
            {"name": "Interlaken", "x": 318, "y": 248, "capital": False, "dx": 10, "dy": 4, "anchor": "start"},
            {"name": "Geneva", "x": 66, "y": 348, "capital": False, "dx": 10, "dy": 14, "anchor": "start"},
            {"name": "Zermatt", "x": 318, "y": 392, "capital": False, "dx": 10, "dy": 4, "anchor": "start"},
        ],
        "airports": [
            {"code": "ZRH", "name": "Zurich Airport", "role": "Main Swiss non-EU entry hub · SWISS", "regionId": "zurich", "x": 476, "y": 82, "hasSheet": True},
            {"code": "GVA", "name": "Geneva Airport", "role": "Western Swiss non-EU entry hub", "regionId": "geneva", "x": 74, "y": 318, "hasSheet": False},
            {"code": "BSL", "name": "EuroAirport Basel-Mulhouse", "role": "Authorized Swiss border entry airport", "regionId": "basel", "x": 298, "y": 54, "hasSheet": False},
        ],
    },
    {
        "slug": "netherlands",
        "code": "NL",
        "viewBox": "0 0 600 620",
        "names": {
            "en": "Netherlands", "fr": "Pays-Bas", "de": "Niederlande", "es": "Países Bajos",
            "it": "Paesi Bassi", "ja": "オランダ", "ko": "네덜란드"
        },
        "titles": {
            "en": "Travel the Netherlands with your pet — Interactive Map",
            "fr": "Voyager aux Pays-Bas avec votre animal — Carte interactive",
            "de": "Mit Haustier in die Niederlande reisen — Interaktive Karte",
            "es": "Viajar a Países Bajos con tu mascota — Mapa interactivo",
            "it": "Viaggiare nei Paesi Bassi con il tuo animale — Mappa interattiva",
            "ja": "ペットと行くオランダ — インタラクティブ地図",
            "ko": "반려동물과 네덜란드 여행 — 인터랙티브 지도",
        },
        "facts": [
            ("NVWA / EU", "Reg. (EU) 2026/131 · ISO chip + rabies"),
            ("No breed ban", "No national dog breed ban (local rules apply)"),
            ("Main entry", "Amsterdam Schiphol (AMS) · RTM · EIN"),
        ],
        "overviewText": "The Netherlands applies EU pet travel rules under NVWA and Dutch Customs (Douane). Amsterdam Airport Schiphol (AMS) is the primary international gateway for dogs and cats, alongside Rotterdam The Hague (RTM) and Eindhoven (EIN).",
        "officialNote": "ISO microchip, rabies vaccination (>= 12 weeks, 21-day wait), EU pet passport or EU health certificate (valid 10 days for entry). Dogs moving permanently to the Netherlands must be registered with RVO via a Dutch vet within 2 weeks.",
        "insets": [],
        "regions": [
            {
                "id": "groningen", "name": "Groningen", "shortName": "Groningen",
                "fill": "#2d6099", "lx": 448, "ly": 98,
                "d": "M 392 48 L 512 52 L 522 138 L 418 144 L 388 104 Z",
                "summary": "Northeastern province of Groningen. Reached via Schiphol (AMS) with direct NS rail connections.",
                "cities": []
            },
            {
                "id": "friesland", "name": "Friesland", "shortName": "Friesland",
                "fill": "#4177b5", "lx": 324, "ly": 106,
                "d": "M 262 64 L 392 48 L 388 104 L 418 144 L 348 168 L 266 154 Z",
                "summary": "Northern province of Friesland and Wadden Islands.",
                "cities": []
            },
            {
                "id": "drenthe", "name": "Drenthe", "shortName": "Drenthe",
                "fill": "#6c97c7", "lx": 448, "ly": 184,
                "d": "M 418 144 L 522 138 L 516 226 L 395 224 L 382 168 Z",
                "summary": "Province of Drenthe, known for nature trails and national parks.",
                "cities": []
            },
            {
                "id": "overijssel", "name": "Overijssel", "shortName": "Overijssel",
                "fill": "#d9b765", "lx": 444, "ly": 266,
                "d": "M 382 224 L 516 226 L 526 308 L 402 312 L 368 265 Z",
                "summary": "Eastern province of Overijssel (Zwolle, Enschede).",
                "cities": []
            },
            {
                "id": "flevoland", "name": "Flevoland", "shortName": "Flevoland",
                "fill": "#89a8c9", "lx": 320, "ly": 236,
                "d": "M 278 198 L 368 188 L 368 265 L 288 274 Z",
                "summary": "Central reclaimed province of Flevoland (Almere, Lelystad).",
                "cities": []
            },
            {
                "id": "north-holland", "name": "North Holland", "shortName": "N. Holland",
                "fill": "#b5302a", "lx": 212, "ly": 208,
                "d": "M 184 120 L 254 126 L 266 254 L 228 292 L 166 276 L 160 185 Z",
                "summary": "North Holland — home to capital Amsterdam, Haarlem, and Amsterdam Airport Schiphol (AMS), the main Dutch entry gateway and KLM hub.",
                "cities": [{"name": "Amsterdam", "capital": True}]
            },
            {
                "id": "utrecht", "name": "Utrecht", "shortName": "Utrecht",
                "fill": "#c9584f", "lx": 276, "ly": 318,
                "d": "M 228 292 L 324 282 L 332 350 L 240 356 Z",
                "summary": "Central province of Utrecht — major rail hub linking Amsterdam, Rotterdam and the south.",
                "cities": [{"name": "Utrecht", "capital": False}]
            },
            {
                "id": "south-holland", "name": "South Holland", "shortName": "S. Holland",
                "fill": "#1f4e8c", "lx": 176, "ly": 356,
                "d": "M 166 276 L 228 292 L 240 356 L 232 412 L 116 410 L 128 326 Z",
                "summary": "South Holland (Rotterdam, The Hague, Delft). Served by Rotterdam The Hague Airport (RTM) and close to Schiphol (AMS).",
                "cities": [{"name": "The Hague", "capital": False}, {"name": "Rotterdam", "capital": False}]
            },
            {
                "id": "gelderland", "name": "Gelderland", "shortName": "Gelderland",
                "fill": "#c9a24a", "lx": 418, "ly": 358,
                "d": "M 324 282 L 368 265 L 402 312 L 526 308 L 512 406 L 332 408 L 332 350 Z",
                "summary": "Gelderland (Arnhem, Nijmegen, Veluwe). Largest land province in the Netherlands.",
                "cities": []
            },
            {
                "id": "zeeland", "name": "Zeeland", "shortName": "Zeeland",
                "fill": "#5a8ab8", "lx": 118, "ly": 468,
                "d": "M 64 422 L 182 412 L 184 504 L 74 510 Z",
                "summary": "Southwestern coastal province of Zeeland (Middelburg, beaches).",
                "cities": []
            },
            {
                "id": "north-brabant", "name": "North Brabant", "shortName": "N. Brabant",
                "fill": "#962f24", "lx": 292, "ly": 462,
                "d": "M 182 412 L 332 408 L 418 418 L 402 508 L 184 504 Z",
                "summary": "North Brabant (Eindhoven, Breda, Tilburg). Served by Eindhoven Airport (EIN).",
                "cities": [{"name": "Eindhoven", "capital": False}]
            },
            {
                "id": "limburg", "name": "Limburg", "shortName": "Limburg",
                "fill": "#d08a5c", "lx": 442, "ly": 524,
                "d": "M 418 418 L 478 412 L 494 532 L 444 598 L 392 586 L 402 508 Z",
                "summary": "Southern province of Limburg (Maastricht), bordering Belgium and Germany.",
                "cities": [{"name": "Maastricht", "capital": False}]
            },
        ],
        "cities": [
            {"name": "Amsterdam", "x": 218, "y": 258, "capital": True, "dx": -12, "dy": -6, "anchor": "end"},
            {"name": "The Hague", "x": 148, "y": 334, "capital": False, "dx": -10, "dy": 4, "anchor": "end"},
            {"name": "Rotterdam", "x": 176, "y": 376, "capital": False, "dx": -10, "dy": 14, "anchor": "end"},
            {"name": "Utrecht", "x": 268, "y": 324, "capital": False, "dx": 10, "dy": 4, "anchor": "start"},
            {"name": "Eindhoven", "x": 334, "y": 472, "capital": False, "dx": -10, "dy": 14, "anchor": "end"},
            {"name": "Maastricht", "x": 424, "y": 574, "capital": False, "dx": -10, "dy": 4, "anchor": "end"},
        ],
        "airports": [
            {"code": "AMS", "name": "Amsterdam Airport Schiphol", "role": "Primary NVWA / Douane gateway · KLM hub", "regionId": "north-holland", "x": 202, "y": 282, "hasSheet": True},
            {"code": "RTM", "name": "Rotterdam The Hague Airport", "role": "Regional European international airport", "regionId": "south-holland", "x": 196, "y": 362, "hasSheet": False},
            {"code": "EIN", "name": "Eindhoven Airport", "role": "Southern international airport", "regionId": "north-brabant", "x": 344, "y": 454, "hasSheet": False},
        ],
    },
    {
        "slug": "ireland",
        "code": "IE",
        "viewBox": "0 0 800 620",
        "names": {
            "en": "Ireland", "fr": "Irlande", "de": "Irland",
            "es": "Irlanda", "it": "Irlanda", "ja": "アイルランド", "ko": "아일랜드",
        },
        "titles": {
            "en": "Ireland Interactive Pet Travel Map",
            "fr": "Carte interactive voyage avec animal : Irlande",
            "de": "Interaktive Haustier-Reisekarte: Irland",
            "es": "Mapa interactivo de viaje con mascotas: Irlanda",
            "it": "Mappa interattiva viaggio con animali: Irlanda",
            "ja": "アイルランド ペット旅行インタラクティブ地図",
            "ko": "아일랜드 반려동물 여행 인터랙티브 지도",
        },
        "facts": [
            ("Authority", "DAFM (Dept. of Agriculture)"),
            ("Rules", "EU Reg. 2026/131 + IE rules"),
            ("Dogs tapeworm", "24–120h before arrival"),
            ("Non-EU arrival", "24h notice + compliance check"),
        ],
        "overviewText": "Ireland applies EU pet travel rules plus mandatory tapeworm treatment for dogs (24–120h before arrival, except from FI, MT, NO, NI) and advance notice with compliance checks for non-EU arrivals at designated Travellers' Points of Entry.",
        "officialNote": "All Irish provinces follow national DAFM import rules. Aer Lingus accepts pets in the hold only via IAG Cargo (trained service dogs permitted in cabin).",
        "insets": [],
        "regions": [
            {"id": "leinster", "name": "Leinster", "shortName": "Leinster", "fill": "#2e8b57", "d": "", "summary": "Eastern province including Dublin (capital) and Kilkenny. Primary international gateway is Dublin Airport (DUB).", "cities": [{"name": "Dublin", "capital": True}, {"name": "Kilkenny", "capital": False}]},
            {"id": "munster", "name": "Munster", "shortName": "Munster", "fill": "#63b884", "d": "", "summary": "Southern and southwestern province (Cork, Limerick, Killarney). Served by Shannon (SNN) and Cork (ORK) airports.", "cities": [{"name": "Cork", "capital": False}, {"name": "Limerick", "capital": False}, {"name": "Killarney", "capital": False}]},
            {"id": "connacht", "name": "Connacht", "shortName": "Connacht", "fill": "#f2efe6", "d": "", "summary": "Western Atlantic province including Galway, Mayo and Sligo.", "cities": [{"name": "Galway", "capital": False}]},
            {"id": "ulster", "name": "Ulster (ROI)", "shortName": "Ulster (ROI)", "fill": "#e89c52", "d": "", "summary": "Northern province counties in the Republic of Ireland (Donegal, Cavan, Monaghan).", "cities": []},
        ],
        "cities": [
            {"name": "Dublin", "x": 0, "y": 0, "capital": True},
            {"name": "Cork", "x": 0, "y": 0, "capital": False},
            {"name": "Galway", "x": 0, "y": 0, "capital": False},
            {"name": "Limerick", "x": 0, "y": 0, "capital": False},
            {"name": "Killarney", "x": 0, "y": 0, "capital": False},
            {"name": "Kilkenny", "x": 0, "y": 0, "capital": False},
        ],
        "airports": [
            {"code": "DUB", "name": "Dublin Airport", "role": "Primary DAFM Travellers' Point of Entry", "regionId": "leinster", "x": 0, "y": 0, "hasSheet": False},
            {"code": "SNN", "name": "Shannon Airport", "role": "Western international gateway & TPE", "regionId": "munster", "x": 0, "y": 0, "hasSheet": False},
            {"code": "ORK", "name": "Cork Airport", "role": "Southern international gateway & TPE", "regionId": "munster", "x": 0, "y": 0, "hasSheet": False},
        ],
    },
    {
        "slug": "greece",
        "code": "GR",
        "viewBox": "0 0 800 620",
        "names": {
            "en": "Greece", "fr": "Grèce", "de": "Griechenland",
            "es": "Grecia", "it": "Grecia", "ja": "ギリシャ", "ko": "그리스",
        },
        "titles": {
            "en": "Greece Interactive Pet Travel Map",
            "fr": "Carte interactive voyage avec animal : Grèce",
            "de": "Interaktive Haustier-Reisekarte: Griechenland",
            "es": "Mapa interactivo de viaje con mascotas: Grecia",
            "it": "Mappa interattiva viaggio con animali: Grecia",
            "ja": "ギリシャ ペット旅行インタラクティブ地図",
            "ko": "그리스 반려동물 여행 인터랙티브 지도",
        },
        "facts": [
            ("Authority", "MinAAT (Min. of Rural Dev.)"),
            ("Rules", "EU Reg. 2026/131"),
            ("Tapeworm", "Not required for Greece"),
            ("Breed ban", "No national dog breed ban"),
        ],
        "overviewText": "Greece applies standard EU pet travel rules across all 13 mainland and island regions: ISO microchip, valid rabies vaccination (>=12 weeks, 21-day wait), EU pet passport or health certificate, and rabies titer + 3-month wait from unlisted non-EU countries.",
        "officialNote": "All 13 Greek regions share uniform national MinAAT import rules. Main international entry hubs are Athens (ATH), Thessaloniki (SKG), Heraklion (HER), Rhodes (RHO) and Corfu (CFU).",
        "insets": [],
        "regions": [
            {"id": "attica", "name": "Attica", "shortName": "Attica", "fill": "#2e6fb5", "d": "", "summary": "Capital region including Athens and Piraeus. Served by Athens International Airport (ATH).", "cities": [{"name": "Athens", "capital": True}]},
            {"id": "central_macedonia", "name": "Central Macedonia", "shortName": "C. Macedonia", "fill": "#4a89c8", "d": "", "summary": "Northern Greece hub including Thessaloniki. Served by Thessaloniki Airport (SKG).", "cities": [{"name": "Thessaloniki", "capital": False}]},
            {"id": "east_macedonia_thrace", "name": "East Macedonia & Thrace", "shortName": "Thrace & E. Mac.", "fill": "#b4d3f0", "d": "", "summary": "Northeastern Greece bordering Bulgaria and Turkey.", "cities": []},
            {"id": "west_macedonia", "name": "West Macedonia", "shortName": "W. Macedonia", "fill": "#dceaf8", "d": "", "summary": "Mountainous northwestern mainland region.", "cities": []},
            {"id": "epirus", "name": "Epirus", "shortName": "Epirus", "fill": "#6aa3d8", "d": "", "summary": "Northwestern coastal and mountain region facing the Ionian Sea.", "cities": []},
            {"id": "thessaly", "name": "Thessaly", "shortName": "Thessaly", "fill": "#eef5fc", "d": "", "summary": "Central mainland plains, Meteora and Sporades islands.", "cities": []},
            {"id": "ionian_islands", "name": "Ionian Islands", "shortName": "Ionian Is.", "fill": "#2e6fb5", "d": "", "summary": "Western island chain including Corfu, Kefalonia and Zakynthos. Served by Corfu Airport (CFU).", "cities": [{"name": "Corfu", "capital": False}]},
            {"id": "west_greece", "name": "Western Greece", "shortName": "W. Greece", "fill": "#8bbbe6", "d": "", "summary": "Patras and western Peloponnese / mainland coast.", "cities": []},
            {"id": "central_greece", "name": "Central Greece", "shortName": "Central Greece", "fill": "#b4d3f0", "d": "", "summary": "Mainland heartland including Delphi and Evia.", "cities": []},
            {"id": "peloponnese", "name": "Peloponnese", "shortName": "Peloponnese", "fill": "#6aa3d8", "d": "", "summary": "Southern peninsula including Nafplio, Sparta and Kalamata.", "cities": []},
            {"id": "north_aegean", "name": "North Aegean", "shortName": "N. Aegean", "fill": "#4a89c8", "d": "", "summary": "Eastern Aegean islands including Lesbos, Chios and Samos.", "cities": []},
            {"id": "south_aegean", "name": "South Aegean", "shortName": "S. Aegean", "fill": "#8bbbe6", "d": "", "summary": "Cyclades (Santorini, Mykonos) and Dodecanese (Rhodes, Kos). Served by Rhodes Airport (RHO).", "cities": [{"name": "Rhodes", "capital": False}, {"name": "Santorini", "capital": False}]},
            {"id": "crete", "name": "Crete", "shortName": "Crete", "fill": "#4a89c8", "d": "", "summary": "Greece's largest island (Heraklion, Chania). Served by Heraklion Airport (HER).", "cities": [{"name": "Heraklion", "capital": False}]},
        ],
        "cities": [
            {"name": "Athens", "x": 0, "y": 0, "capital": True},
            {"name": "Thessaloniki", "x": 0, "y": 0, "capital": False},
            {"name": "Heraklion", "x": 0, "y": 0, "capital": False},
            {"name": "Rhodes", "x": 0, "y": 0, "capital": False},
            {"name": "Santorini", "x": 0, "y": 0, "capital": False},
            {"name": "Corfu", "x": 0, "y": 0, "capital": False},
        ],
        "airports": [
            {"code": "ATH", "name": "Athens International Airport", "role": "Primary Greek gateway · Aegean hub", "regionId": "attica", "x": 0, "y": 0, "hasSheet": False},
            {"code": "SKG", "name": "Thessaloniki Airport Makedonia", "role": "Northern Greece international gateway", "regionId": "central_macedonia", "x": 0, "y": 0, "hasSheet": False},
            {"code": "HER", "name": "Heraklion Airport (Crete)", "role": "Main Crete international gateway", "regionId": "crete", "x": 0, "y": 0, "hasSheet": False},
            {"code": "RHO", "name": "Rhodes International Airport", "role": "Dodecanese international gateway", "regionId": "south_aegean", "x": 0, "y": 0, "hasSheet": False},
            {"code": "CFU", "name": "Corfu International Airport", "role": "Ionian Islands international gateway", "regionId": "ionian_islands", "x": 0, "y": 0, "hasSheet": False},
        ],
    },
    {
        "slug": "austria",
        "code": "AT",
        "viewBox": "0 0 800 620",
        "names": {
            "en": "Austria", "fr": "Autriche", "de": "Österreich",
            "es": "Austria", "it": "Austria", "ja": "オーストリア", "ko": "오스트리아",
        },
        "titles": {
            "en": "Austria Interactive Pet Travel Map",
            "fr": "Carte interactive voyage avec animal : Autriche",
            "de": "Interaktive Haustier-Reisekarte: Österreich",
            "es": "Mapa interactivo de viaje con mascotas: Austria",
            "it": "Mappa interattiva viaggio con animali: Austria",
            "ja": "オーストリア ペット旅行インタラクティブ地図",
            "ko": "오스트리아 반려동물 여행 인터랙티브 지도",
        },
        "facts": [
            ("Authority", "BMASGPK · AGES · BMF Customs"),
            ("Rules", "EU Reg. 2026/131"),
            ("Breed rules", "State-level (Vienna, NÖ, OÖ)"),
            ("Main hub", "Vienna Airport (VIE)"),
        ],
        "overviewText": "Austria applies uniform EU pet import rules nationwide, while local dog-handling rules (listed-breed Hundeführschein, leash and muzzle rules) are set by each of the 9 federal states (Bundesländer).",
        "officialNote": "National border import rules are identical across all 9 Bundesländer. Check state-specific dog rules in Vienna, Lower Austria and Upper Austria before arrival.",
        "insets": [],
        "regions": [
            {"id": "vienna", "name": "Vienna (Wien)", "shortName": "Vienna", "fill": "#c94646", "d": "", "summary": "Capital federal state. Listed-breed licence (Hundeführschein) and public-transport muzzle/leash rules apply locally.", "cities": [{"name": "Vienna", "capital": True}]},
            {"id": "lower_austria", "name": "Lower Austria", "shortName": "Lower Austria", "fill": "#f2ece4", "d": "", "summary": "Surrounds Vienna and hosts Vienna International Airport (VIE) at Schwechat.", "cities": []},
            {"id": "upper_austria", "name": "Upper Austria", "shortName": "Upper Austria", "fill": "#dc6868", "d": "", "summary": "Northern state including Linz and Hallstatt in the Salzkammergut.", "cities": [{"name": "Linz", "capital": False}, {"name": "Hallstatt", "capital": False}]},
            {"id": "burgenland", "name": "Burgenland", "shortName": "Burgenland", "fill": "#e89292", "d": "", "summary": "Easternmost federal state bordering Hungary and Slovakia.", "cities": []},
            {"id": "styria", "name": "Styria (Steiermark)", "shortName": "Styria", "fill": "#f7f3ee", "d": "", "summary": "Southeastern state including Graz. Served by Graz Airport (GRZ).", "cities": [{"name": "Graz", "capital": False}]},
            {"id": "carinthia", "name": "Carinthia (Kärnten)", "shortName": "Carinthia", "fill": "#dc6868", "d": "", "summary": "Southern Alpine lake state bordering Italy and Slovenia.", "cities": []},
            {"id": "salzburg", "name": "Salzburg", "shortName": "Salzburg", "fill": "#e89292", "d": "", "summary": "Alpine state of Salzburg. Served by Salzburg Airport (SZG).", "cities": [{"name": "Salzburg", "capital": False}]},
            {"id": "tyrol", "name": "Tyrol (Tirol)", "shortName": "Tyrol", "fill": "#c94646", "d": "", "summary": "Western Alpine state including Innsbruck. Served by Innsbruck Airport (INN).", "cities": [{"name": "Innsbruck", "capital": False}]},
            {"id": "vorarlberg", "name": "Vorarlberg", "shortName": "Vorarlberg", "fill": "#f2ece4", "d": "", "summary": "Westernmost state bordering Switzerland, Liechtenstein and Germany.", "cities": []},
        ],
        "cities": [
            {"name": "Vienna", "x": 0, "y": 0, "capital": True},
            {"name": "Salzburg", "x": 0, "y": 0, "capital": False},
            {"name": "Innsbruck", "x": 0, "y": 0, "capital": False},
            {"name": "Graz", "x": 0, "y": 0, "capital": False},
            {"name": "Linz", "x": 0, "y": 0, "capital": False},
            {"name": "Hallstatt", "x": 0, "y": 0, "capital": False},
        ],
        "airports": [
            {"code": "VIE", "name": "Vienna International Airport", "role": "Primary Austrian gateway · Austrian Airlines hub", "regionId": "lower_austria", "x": 0, "y": 0, "hasSheet": False},
            {"code": "SZG", "name": "Salzburg Airport", "role": "Alpine international gateway", "regionId": "salzburg", "x": 0, "y": 0, "hasSheet": False},
            {"code": "INN", "name": "Innsbruck Airport", "role": "Tyrol international gateway", "regionId": "tyrol", "x": 0, "y": 0, "hasSheet": False},
            {"code": "GRZ", "name": "Graz Airport", "role": "Styria international gateway", "regionId": "styria", "x": 0, "y": 0, "hasSheet": False},
        ],
    },
    {
        "slug": "belgium",
        "code": "BE",
        "viewBox": "0 0 800 620",
        "names": {
            "en": "Belgium", "fr": "Belgique", "de": "Belgien",
            "es": "Bélgica", "it": "Belgio", "ja": "ベルギー", "ko": "벨기에",
        },
        "titles": {
            "en": "Belgium Interactive Pet Travel Map",
            "fr": "Carte interactive voyage avec animal : Belgique",
            "de": "Interaktive Haustier-Reisekarte: Belgien",
            "es": "Mapa interactivo de viaje con mascotas: Bélgica",
            "it": "Mappa interattiva viaggio con animali: Belgio",
            "ja": "ベルギー ペット旅行インタラクティブ地図",
            "ko": "벨기에 반려동물 여행 인터랙티브 지도",
        },
        "facts": [
            ("Authority", "AFSCA / FAVV · FPS Health"),
            ("Rules", "EU Reg. 2026/131"),
            ("Breed ban", "No federal dog breed ban"),
            ("Main hub", "Brussels Airport (BRU)"),
        ],
        "overviewText": "Belgium applies EU pet import rules federally under AFSCA/FAVV and FPS Health across Flanders, Wallonia and Brussels-Capital, with regional animal-welfare registration (DogID/CatID) for long-term stays.",
        "officialNote": "Federal border entry rules are uniform nationwide. Designated Travellers' Points of Entry include Brussels (BRU), Charleroi (CRL) and Liège (LGG).",
        "insets": [],
        "regions": [
            {"id": "flanders", "name": "Flanders", "shortName": "Flanders", "fill": "#e8c65a", "d": "", "summary": "Northern Dutch-speaking region including Antwerp, Bruges and Ghent. Hosts Brussels Airport (BRU) at Zaventem.", "cities": [{"name": "Antwerp", "capital": False}, {"name": "Bruges", "capital": False}, {"name": "Ghent", "capital": False}]},
            {"id": "wallonia", "name": "Wallonia", "shortName": "Wallonia", "fill": "#d45c5c", "d": "", "summary": "Southern French-speaking region including Liège and Namur. Served by Charleroi (CRL) and Liège (LGG) airports.", "cities": [{"name": "Liège", "capital": False}, {"name": "Namur", "capital": False}]},
            {"id": "brussels", "name": "Brussels-Capital", "shortName": "Brussels", "fill": "#344256", "d": "", "summary": "Bilingual capital region at the heart of Belgium, linked directly to Brussels Airport (BRU).", "cities": [{"name": "Brussels", "capital": True}]},
        ],
        "cities": [
            {"name": "Brussels", "x": 0, "y": 0, "capital": True},
            {"name": "Antwerp", "x": 0, "y": 0, "capital": False},
            {"name": "Bruges", "x": 0, "y": 0, "capital": False},
            {"name": "Ghent", "x": 0, "y": 0, "capital": False},
            {"name": "Liège", "x": 0, "y": 0, "capital": False},
            {"name": "Namur", "x": 0, "y": 0, "capital": False},
        ],
        "airports": [
            {"code": "BRU", "name": "Brussels Airport (Zaventem)", "role": "Primary AFSCA gateway · Brussels Airlines hub", "regionId": "flanders", "x": 0, "y": 0, "hasSheet": False},
            {"code": "CRL", "name": "Brussels South Charleroi Airport", "role": "Wallonia international passenger gateway", "regionId": "wallonia", "x": 0, "y": 0, "hasSheet": False},
            {"code": "LGG", "name": "Liège Airport", "role": "Eastern Belgium international cargo & TPE", "regionId": "wallonia", "x": 0, "y": 0, "hasSheet": False},
        ],
    },
]

SWITCH_TABS = [
    ("usa", "USA Map"),
    ("canada", "Canada Map"),
    ("mexico", "Mexico Map"),
    ("uk", "UK Map"),
    ("france", "France Map"),
    ("germany", "Germany Map"),
    ("italy", "Italy Map"),
    ("spain", "Spain Map"),
    ("portugal", "Portugal Map"),
    ("switzerland", "Switzerland Map"),
    ("netherlands", "Netherlands Map"),
    ("ireland", "Ireland Map"),
    ("greece", "Greece Map"),
    ("austria", "Austria Map"),
    ("belgium", "Belgium Map"),
    ("japan", "Japan Map"),
    ("south-korea", "Korea Map"),
    ("australia", "Australia Map"),
]


def esc(s: str) -> str:
    return html.escape(str(s or ""), quote=True)


def lang_prefix(lang: str) -> str:
    return "" if lang == "en" else f"/{lang}"


def localize_href(href: str, lang: str) -> str:
    if lang == "en":
        return href
    if href.startswith("/countries/") and href.endswith(".html"):
        return f"/{lang}{href}"
    if href.startswith("/planner/") and lang in ("fr", "de", "es", "it", "ja"):
        return f"/{lang}{href}"
    if href == "/world-map/":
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


# GEO_PATHS: real Natural Earth 10m admin-1 outlines (topology-aware simplification, shared borders, no gaps)
GEO = json.loads((Path(__file__).resolve().parent / 'pcc2_country_geo_paths.json').read_text(encoding='utf-8'))
LABELS = {'portugal': {'norte': (470, 95), 'centro': (452, 300), 'lisboa': None, 'alentejo': (432, 452), 'algarve': (352, 566), 'madeira': None, 'azores': None}, 'switzerland': {'geneva': None, 'vaud': (160, 262), 'valais': (262, 372), 'bern': None, 'basel': None, 'lucerne': None, 'zurich': None, 'ticino': (470, 362), 'graubunden': (600, 282)}, 'netherlands': {'groningen': (486, 92), 'friesland': (368, 122), 'drenthe': (470, 168), 'overijssel': (446, 256), 'flevoland': (333, 232), 'north-holland': (262, 206), 'utrecht': None, 'south-holland': (232, 398), 'gelderland': (388, 336), 'zeeland': (104, 490), 'north-brabant': (262, 432), 'limburg': (392, 520)}, 'ireland': {'ulster': (435, 118), 'connacht': (332, 252), 'leinster': (492, 362), 'munster': (372, 474)}, 'greece': {'east_macedonia_thrace': (482, 68), 'central_macedonia': (340, 96), 'west_macedonia': (235, 144), 'epirus': (196, 206), 'thessaly': (288, 214), 'central_greece': (296, 282), 'west_greece': (238, 344), 'peloponnese': (305, 404), 'attica': None, 'ionian_islands': (138, 298), 'north_aegean': (556, 240), 'south_aegean': (576, 434), 'crete': (430, 566)}, 'austria': {'vorarlberg': (72, 376), 'tyrol': (206, 412), 'salzburg': None, 'carinthia': (454, 444), 'upper_austria': (464, 266), 'styria': (556, 366), 'lower_austria': (616, 210), 'vienna': None, 'burgenland': (712, 342)}, 'belgium': {'flanders': (300, 128), 'wallonia': (508, 412), 'brussels': None}}
CITY = {'portugal': {'Porto': (-9, -4, 'end'), 'Coimbra': (9, 4, 'start'), 'Sintra': (9, -5, 'start'), 'Lisbon': (-10, 15, 'end'), 'Faro': (-9, 12, 'end')}, 'switzerland': {'Basel': (9, 12, 'start'), 'Zurich': (9, 5, 'start'), 'Bern': (9, 4, 'start'), 'Lucerne': (9, 5, 'start'), 'Interlaken': (9, 4, 'start'), 'Geneva': (2, 24, 'middle'), 'Zermatt': (9, 4, 'start')}, 'netherlands': {'Amsterdam': (9, -5, 'start'), 'Rotterdam': (2, 18, 'middle'), 'The Hague': (-9, 4, 'end'), 'Utrecht': (9, -4, 'start'), 'Eindhoven': (-9, 13, 'end'), 'Maastricht': (9, 4, 'start')}, 'ireland': {'Dublin': (10, 14, 'start'), 'Cork': (10, -4, 'start'), 'Galway': (-10, 4, 'end'), 'Limerick': (10, 4, 'start'), 'Killarney': (-10, 4, 'end'), 'Kilkenny': (10, 4, 'start')}, 'greece': {'Athens': (10, -8, 'start'), 'Thessaloniki': (10, 4, 'start'), 'Heraklion': (10, -8, 'start'), 'Rhodes': (10, -6, 'start'), 'Santorini': (-10, 4, 'end'), 'Corfu': (-10, -6, 'end')}, 'austria': {'Vienna': (10, -8, 'start'), 'Salzburg': (10, -6, 'start'), 'Innsbruck': (10, -6, 'start'), 'Graz': (10, -4, 'start'), 'Linz': (10, -6, 'start'), 'Hallstatt': (10, 4, 'start')}, 'belgium': {'Brussels': (-10, -8, 'end'), 'Antwerp': (10, 4, 'start'), 'Bruges': (-10, 4, 'end'), 'Ghent': (-10, 12, 'end'), 'Liège': (10, -6, 'start'), 'Namur': (10, 4, 'start')}}
AP = {'portugal': {'OPO': (292, 128), 'LIS': (252, 404), 'FAO': (418, 622), 'FNC': (172, 566)}, 'switzerland': {'ZRH': (470, 52), 'GVA': (52, 440), 'BSL': (232, 30)}, 'netherlands': {'AMS': (168, 286), 'RTM': (118, 356), 'EIN': (372, 492)}, 'ireland': {'DUB': (635, 294), 'SNN': (272, 412), 'ORK': (378, 578)}, 'greece': {'ATH': (458, 356), 'SKG': (410, 154), 'HER': (544, 578), 'RHO': (666, 512), 'CFU': (92, 236)}, 'austria': {'VIE': (752, 278), 'SZG': (306, 278), 'INN': (154, 338), 'GRZ': (646, 442)}, 'belgium': {'BRU': (470, 186), 'CRL': (332, 344), 'LGG': (638, 304)}}

def apply_geo(m):
    slug = m["slug"]; g = GEO[slug]
    for r in m["regions"]:
        gr = g["regions"][r["id"]]
        r["d"] = gr["d"]
        lab = LABELS[slug].get(r["id"])
        if lab is None:
            r.pop("lx", None); r.pop("ly", None)
        else:
            r["lx"], r["ly"] = lab
    if slug == "portugal":
        m["insets"] = [
            {"x": 12, "y": 22, "w": 220, "h": 178, "label": "Azores (Açores)"},
            {"x": 12, "y": 404, "w": 220, "h": 192, "label": "Madeira"},
        ]
        m["viewBox"] = "0 0 640 640"
    for c in m["cities"]:
        if c["name"] in g["cities"]:
            c["x"], c["y"] = g["cities"][c["name"]]
        if c["name"] in CITY[slug]:
            c["dx"], c["dy"], c["anchor"] = CITY[slug][c["name"]]
    for a in m["airports"]:
        code = a["code"]
        if code in g["airports"]:
            a["dotX"], a["dotY"] = g["airports"][code]
        elif code == "FNC":
            a["dotX"], a["dotY"] = g["islands_proj_madeira_fnc"]
        if code in AP[slug]:
            a["x"], a["y"] = AP[slug][code]
    return m

for _m in MAPS:
    apply_geo(_m)


# ACTIVE_AIRPORTS (ask-wmxkai, 23/12/2026): LIS, ZRH, AMS now have /airport/{CODE}/ pages (PR #59).
# Link to the localized page only when that exact file exists; /ko/ falls back to the EN page (no 404).
ACTIVE_AIRPORTS = {"LIS", "ZRH", "AMS"}

def airports_for_lang(mcfg, lang):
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
    ui = UI[lang]

    # Use site/<lang>/countries/uae.html as verified 7-lang PCC 2.0 shell
    shell_path = WT / "site" / (f"{lang}/countries/uae.html" if lang != "en" else "countries/uae.html")
    out = shell_path.read_text(encoding="utf-8")

    # Add pcc2-map class on <body>
    out = out.replace('<body class="v-c pcc2-theme pcc2-l1">', '<body class="v-c pcc2-theme pcc2-l1 pcc2-map">', 1)

    # Inject pcc-country-map.css + pcc2-region-map.css right before </head>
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

    # Map switcher tabs (only link to existing localized maps or EN maps)
    tabs_html = [f'<a class="msw-tab world-back" href="{esc(world_url)}"><span>{esc(ui["worldMapBack"])}</span></a>']
    for t_slug, t_lbl in SWITCH_TABS:
        if t_slug in ("portugal", "switzerland", "netherlands", "ireland", "greece", "austria", "belgium"):
            t_href = f"{pref}/countries/{t_slug}-map.html"
        else:
            # Existing maps exist in en, fr, de, es, it, ja (not ko)
            t_href = f"/{lang}/countries/{t_slug}-map.html" if lang in ("fr", "de", "es", "it", "ja") else f"/countries/{t_slug}-map.html"
        cls = "msw-tab is-current" if t_slug == slug else "msw-tab"
        aria_cur = ' aria-current="page"' if t_slug == slug else ""
        tabs_html.append(f'<a class="{cls}" href="{esc(t_href)}"{aria_cur}><span>{esc(t_lbl)}</span></a>')

    facts_html = "".join(
        f'<li><span class="k">{esc(k)}</span><span class="v">{esc(v)}</span></li>'
        for k, v in mcfg["facts"]
    )

    js_payload = {
        "slug": slug,
        "code": code,
        "countryName": mcfg["names"][lang],
        "overviewText": mcfg["overviewText"],
        "officialNote": mcfg["officialNote"],
        "guideUrl": guide_url,
        "plannerUrl": planner_url,
        "insets": mcfg["insets"],
        "regions": mcfg["regions"],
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

    out = re.sub(r'ppc-metro\.js\?v=[A-Za-z0-9._-]+', 'ppc-metro.js?v=20261224lota', out)
    out = re.sub(r'pcc2-theme\.css\?v=[A-Za-z0-9._-]+', 'pcc2-theme.css?v=20261230tables1', out)
    return out


def main():
    count = 0
    only = None
    if "--only" in sys.argv:
        only = set(sys.argv[sys.argv.index("--only") + 1].split(","))
    for mcfg in MAPS:
        if only and mcfg["slug"] not in only:
            continue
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
