#!/usr/bin/env python3
"""Build the Philippines region map geo pack (18 administrative regions).

Source: Natural Earth 10m Cultural admin-1 states and provinces (public domain)
        https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/
        Natural Earth still groups provinces into the pre-2024 regions, so two
        official changes are applied on the province level before dissolving:
        - Negros Island Region (NIR), Republic Act No. 12000 (2024):
          Negros Occidental (incl. Bacolod), Negros Oriental and Siquijor.
        - Sulu moved to Region IX (Zamboanga Peninsula), Executive Order No. 91,
          s. 2025 (30 July 2025), after the Supreme Court ruled Sulu is not part
          of BARMM.
Topology-aware simplification via mapshaper (Visvalingam, shared edges preserved).
Airports: the three international entry airports named in the Philippines guide
          (MNL Ninoy Aquino, CEB Mactan-Cebu, CRK Clark). Coordinates: OurAirports
          airports.csv (public domain).
Cities: Natural Earth 10m populated places (public domain).

Usage: python3 tools/eu-maps/build_philippines_geo.py --shp <ne_10m_admin_1.shp>
       --places <ne_10m_populated_places.shp> --airports <airports.csv>
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_krjp_geo as K  # noqa: E402  (shared projection / packing helpers)

from shapely.geometry import MultiPolygon, mapping, shape  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]

# NE region_cod -> site region id (ids stay stable for the data/label files)
NE_REGION = {
    "PH-00": "NCR", "PH-15": "CAR", "PH-01": "I", "PH-02": "II", "PH-03": "III",
    "PH-40": "IV-A", "PH-41": "IV-B", "PH-05": "V", "PH-06": "VI", "PH-07": "VII",
    "PH-08": "VIII", "PH-09": "IX", "PH-10": "X", "PH-11": "XI", "PH-12": "XII",
    "PH-13": "XIII", "PH-14": "BARMM",
}
NIR = {"Negros Occidental", "Bacolod", "Negros Oriental", "Siquijor"}
TO_IX = {"Sulu"}

# Official order (north to south). Short official names; ids are the region numbers.
NAMES = {
    "NCR": "Metro Manila", "CAR": "Cordillera", "I": "Ilocos Region",
    "II": "Cagayan Valley", "III": "Central Luzon", "IV-A": "Calabarzon",
    "IV-B": "Mimaropa", "V": "Bicol Region", "VI": "Western Visayas",
    "NIR": "Negros Island", "VII": "Central Visayas", "VIII": "Eastern Visayas",
    "IX": "Zamboanga Peninsula", "X": "Northern Mindanao", "XI": "Davao Region",
    "XII": "Soccsksargen", "XIII": "Caraga", "BARMM": "Bangsamoro",
}

AIRPORTS = [
    {"code": "MNL", "name": "Ninoy Aquino International Airport", "city": "Pasay", "region": "NCR", "mapName": "Ninoy Aquino"},
    {"code": "CEB", "name": "Mactan-Cebu International Airport", "city": "Lapu-Lapu", "region": "VII", "mapName": "Mactan-Cebu"},
    {"code": "CRK", "name": "Clark International Airport", "city": "Mabalacat", "region": "III", "mapName": "Clark"},
]

# (label, NE place name, region, is_capital). MAJOR = shown at full view (Japan pattern).
MAJOR = {"Cebu City", "Davao City", "Cagayan de Oro", "Zamboanga City", "Baguio"}
CITIES = [
    ("Manila", "Manila", "NCR", True),
    ("Cebu City", "Cebu", "VII", False),
    ("Davao City", "Davao", "XI", False),
    ("Cagayan de Oro", "Cagayan de Oro", "X", False),
    ("Zamboanga City", "Zamboanga", "IX", False),
    ("Iloilo City", "Iloilo", "VI", False),
    ("Bacolod", "Bacolod", "NIR", False),
    ("Baguio", "Baguio", "CAR", False),
    ("General Santos", "General Santos", "XII", False),
    ("Puerto Princesa", "Puerto Princesa", "IV-B", False),
]

HEADER = (
    "/* Natural Earth 10m admin-1 (public domain, https://www.naturalearthdata.com/) "
    "-> provinces regrouped into the 18 current regions (Negros Island Region, RA 12000 of 2024; "
    "Sulu in Region IX, EO 91 s. 2025) -> topology-aware mapshaper simplify (shared borders preserved) -> SVG paths.\n"
    "   International entry airports as in the Philippines guide: MNL Ninoy Aquino, CEB Mactan-Cebu, CRK Clark.\n"
    "   Airport coordinates: OurAirports, public domain https://davidmegginson.github.io/ourairports-data/airports.csv\n"
    "   City coordinates: Natural Earth 10m populated places (public domain). */\n"
)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shp", required=True)
    ap.add_argument("--places", required=True)
    ap.add_argument("--airports", required=True)
    ap.add_argument("--percent", default="14%")
    ap.add_argument("--min-part", type=float, default=0.35, help="drop island parts smaller than this SVG area (px^2)")
    a = ap.parse_args()

    import shapefile
    sf = shapefile.Reader(a.shp)
    fields = [f[0] for f in sf.fields[1:]]
    feats = []
    for sr in sf.iterShapeRecords():
        d = dict(zip(fields, sr.record))
        if d.get("adm0_a3") != "PHL":
            continue
        rid = NE_REGION[d["region_cod"]]
        if d["name"] in NIR:
            rid = "NIR"
        if d["name"] in TO_IX:
            rid = "IX"
        feats.append({"type": "Feature", "properties": {"rid": rid}, "geometry": sr.shape.__geo_interface__})
    with tempfile.TemporaryDirectory() as td:
        src = Path(td) / "ph-prov.geojson"
        dst = Path(td) / "ph-reg.geojson"
        src.write_text(json.dumps({"type": "FeatureCollection", "features": feats}), encoding="utf-8")
        cmd = ["npx", "--yes", "mapshaper", str(src), "-clean", "-dissolve", "rid", "-clean",
               "-simplify", "visvalingam", "weighted", "keep-shapes", a.percent, "-clean",
               "-o", "format=geojson", "gj2008", str(dst)]
        print("+", " ".join(cmd))
        subprocess.check_call(cmd)
        data = json.loads(dst.read_text(encoding="utf-8"))
    raw = {f["properties"]["rid"]: shape(f["geometry"]) for f in data["features"]}
    assert sorted(raw) == sorted(NAMES), sorted(raw)

    svg, meta = K.fit_project(raw, view=(K.W, K.H, 16), pads=(250, 14, 250, 14))
    # drop specks that cannot be seen or clicked (whole-province islands stay: they are far above the threshold)
    dropped = 0
    for rid, g in list(svg.items()):
        parts = list(g.geoms) if g.geom_type == "MultiPolygon" else [g]
        keep = [p for p in parts if p.area >= a.min_part]
        dropped += len(parts) - len(keep)
        svg[rid] = keep[0] if len(keep) == 1 else MultiPolygon(keep)
    print("dropped specks:", dropped)
    svg = {k: svg[k] for k in NAMES}  # keep the official order
    geo = K.pack(svg, NAMES)
    # 4 flag tones, neighbours (shared border or < 6 px of sea) never share a tone
    order = sorted(NAMES, key=lambda r: -sum(1 for o in NAMES if o != r and svg[r].distance(svg[o]) < 6))
    tones = {}
    for r in order:
        used = {tones[o] for o in tones if svg[r].distance(svg[o]) < 6}
        tones[r] = next(t for t in ("st-t1", "st-t3", "st-t2", "st-t4") if t not in used)
    print("TONES", json.dumps(tones))
    # Metro Manila is tiny at full view: no leader line (the packer never shows it); Manila marks it.

    K.AIRPORTS_CSV = Path(a.airports)
    oa = K.load_ourairports()
    airs = []
    for s in AIRPORTS:
        info = oa[s["code"]]
        x, y = K.ll_to_svg(info["lon"], info["lat"], meta)
        airs.append({"code": s["code"], "name": s["name"], "city": s["city"], "province": s["region"],
                     "state": s["region"], "x": x, "y": y, "lat": round(info["lat"], 4), "lon": round(info["lon"], 4),
                     "mapLabel": s["code"], "mapName": s["mapName"], "major": True})

    K.PLACES = Path(a.places)
    places = K.load_places("PHL")
    for label, ne, rid, cap in CITIES:
        p = K.find_place(places, ne)
        if not p:
            raise SystemExit("no NE place " + ne)
        x, y = K.ll_to_svg(p["lon"], p["lat"], meta)
        item = {"n": label, "x": x, "y": y, "cap": bool(cap)}
        if label in MAJOR:
            item["major"] = True
        geo[rid].setdefault("cities", []).append(item)
        print("city", label, rid, x, y, p["pop"])

    clean = {k: {kk: vv for kk, vv in v.items() if kk != "area"} for k, v in geo.items()}
    body = (HEADER + "window.PH_GEO=" + json.dumps(clean, ensure_ascii=False, separators=(",", ":")) + ";\n"
            + "window.PH_GEO_AIRPORTS=" + json.dumps(airs, ensure_ascii=False, separators=(",", ":")) + ";\n")
    for out in (ROOT / "site/assets/js", ROOT / "static/assets/js"):
        (out / "philippines-map-geo.js").write_text(body, encoding="utf-8")
        print("wrote", out / "philippines-map-geo.js", len(body), "bytes")
    for rid, g in geo.items():
        print(rid, g["name"], "c", g["c"], "area", g["area"], "callout" if g.get("callout") else "")
    print("bbox", [round(v, 1) for v in MultiPolygon([p for g in svg.values() for p in (g.geoms if g.geom_type == "MultiPolygon" else [g])]).bounds])


if __name__ == "__main__":
    main()
