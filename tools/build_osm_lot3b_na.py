#!/usr/bin/env python3
"""
Build GPS-accurate OpenStreetMap (ODbL) SVG airport maps for Lot 3B — 9 Major North America Hubs
(paired with JFK charter update in apply_jfk_charter.py for 10 airports / 60 localized pages total):
  ATL, DEN, DFW, EWR, IAH, LAX, MIA, ORD, SFO — 6 languages each: en, fr, de, es, it, ja.

Follows /workspace/equipe/referentiel/CHARTE-PLANS-AEROPORTS-PCC2.md strictly.
"""
import json, math, os, re, shutil

WT = "/workspace/wt-pcc2-svg-lot3b-na-20261224"
CACHE = "/workspace/pcc2-osm-cache"
W, H = 1600.0, 1000.0

def make_projector(lat0, lon0, rot_deg, scale_px_per_m, cx=W/2, cy=H/2):
    cos_lat = math.cos(math.radians(lat0))
    rad = math.radians(rot_deg)
    cr, sr = math.cos(rad), math.sin(rad)
    def proj(lat, lon):
        dx_m = (lon - lon0) * 111320.0 * cos_lat
        dy_m = (lat - lat0) * 110540.0
        rx = dx_m * cr - dy_m * sr
        ry = dx_m * sr + dy_m * cr
        return (cx + rx * scale_px_per_m, cy - ry * scale_px_per_m)
    return proj

def rdp(pts, eps=1.2):
    if len(pts) <= 2: return pts
    x1, y1 = pts[0]; x2, y2 = pts[-1]
    dx, dy = x2 - x1, y2 - y1
    denom = math.hypot(dx, dy)
    max_d, idx = -1.0, 0
    for i in range(1, len(pts) - 1):
        px, py = pts[i]
        d = math.hypot(px - x1, py - y1) if denom < 1e-9 else abs(dy * px - dx * py + x2 * y1 - y2 * x1) / denom
        if d > max_d: max_d, idx = d, i
    if max_d > eps:
        return rdp(pts[:idx+1], eps)[:-1] + rdp(pts[idx:], eps)
    return [pts[0], pts[-1]]

def pts_to_path(pts, closed=False, eps=1.1):
    if len(pts) < 2: return ""
    s = rdp(pts, eps) if len(pts) > 4 else pts
    if closed and len(s) < 3: return ""
    parts = [f"M{s[0][0]:.1f} {s[0][1]:.1f}"] + [f"L{p[0]:.1f} {p[1]:.1f}" for p in s[1:]]
    if closed: parts.append("Z")
    return " ".join(parts)

def poly_area(pts):
    a = 0.0; n = len(pts)
    for i in range(n):
        x1, y1 = pts[i]; x2, y2 = pts[(i+1) % n]
        a += x1 * y2 - x2 * y1
    return abs(a) * 0.5

def in_view(pts, margin=140):
    return any(-margin <= x <= W + margin and -margin <= y <= H + margin for x, y in pts)

def beveled_badge(x, y, text, border_col, anchor_x=None, anchor_y=None):
    bw = max(96, len(text) * 8.2 + 24); bh = 28; c = 7
    x = max(bw/2 + 12, min(W - bw/2 - 12, x))
    y = max(bh/2 + 12, min(H - bh/2 - 22, y))
    x0, y0 = x - bw/2, y - bh/2; x1, y1 = x + bw/2, y + bh/2
    poly = f"{x0+c:.1f},{y0:.1f} {x1-c:.1f},{y0:.1f} {x1:.1f},{y0+c:.1f} {x1:.1f},{y1-c:.1f} {x1-c:.1f},{y1:.1f} {x0+c:.1f},{y1:.1f} {x0:.1f},{y1-c:.1f} {x0:.1f},{y0+c:.1f}"
    out = ['<g class="bp-exit-badge">']
    if anchor_x is not None and anchor_y is not None:
        out.append(f'<line class="bp-exit-lead" x1="{x:.1f}" y1="{y:.1f}" x2="{anchor_x:.1f}" y2="{anchor_y:.1f}" stroke="{border_col}" stroke-width="2.2" stroke-dasharray="3 3"/>')
        out.append(f'<circle class="bp-exit-dot" cx="{anchor_x:.1f}" cy="{anchor_y:.1f}" r="6.2" fill="{border_col}" stroke="#061c3d" stroke-width="2.2"/>')
    out.append(f'<polygon points="{poly}" fill="#061c3d" fill-opacity="0.96" stroke="{border_col}" stroke-width="2.3"/>')
    out.append(f'<text x="{x:.1f}" y="{y+4.8:.1f}" text-anchor="middle" fill="#f7f4ec" font-family="Inter,system-ui,sans-serif" font-size="13" font-weight="800" letter-spacing="0.02em">{text}</text>')
    out.append('</g>')
    return "".join(out)

def compass_rose(cx, cy, rot_deg):
    svg_rot = -rot_deg
    return (
        f'<g class="bp-compass" transform="translate({cx:.1f} {cy:.1f})">'
        f'<circle r="28" fill="#061c3d" fill-opacity="0.92" stroke="#e8c468" stroke-width="1.8"/>'
        f'<g transform="rotate({svg_rot:.1f})">'
        f'<polygon points="0,-19 6,0 -6,0" fill="#e8c468"/>'
        f'<polygon points="0,19 6,0 -6,0" fill="#f7f4ec" opacity="0.55"/>'
        f'<text y="-22" text-anchor="middle" fill="#e8c468" font-family="Inter,sans-serif" font-size="12" font-weight="800">N</text>'
        f'</g></g>'
    )

def grid_svg():
    lines = ['<g class="bp-grid">']
    for x in range(0, int(W)+1, 80):
        cls = ' class="bp-grid-major"' if x % 320 == 0 else ''
        lines.append(f'<line{cls} x1="{x}" y1="0" x2="{x}" y2="{int(H)}"/>')
    for y in range(0, int(H)+1, 80):
        cls = ' class="bp-grid-major"' if y % 320 == 0 else ''
        lines.append(f'<line{cls} x1="0" y1="{y}" x2="{int(W)}" y2="{y}"/>')
    lines.append('</g>')
    return "".join(lines)

def step_pin(x, y, num):
    return (
        f'<g class="bp-pin" transform="translate({x:.1f} {y:.1f})">'
        f'<circle r="15.5" fill="#FF2E88" stroke="#061c3d" stroke-width="3"/>'
        f'<text y="5.2" text-anchor="middle" fill="#ffffff" font-family="Inter,sans-serif" font-size="15.5" font-weight="800">{num}</text>'
        f'</g>'
    )

def relief_pin_svg(x, y, sym="P"):
    fill = "#165b49" if sym == "P" else "#061c3d"
    txt_col = "#f7f4ec" if sym == "P" else "#e8c468"
    dash = "" if sym == "P" else ' stroke-dasharray="3 2"'
    return (
        f'<g class="bp-relief-pin" transform="translate({x:.1f} {y:.1f})">'
        f'<circle r="12.5" fill="{fill}" stroke="#e8c468" stroke-width="2.2"{dash}/>'
        f'<text y="4.5" text-anchor="middle" fill="{txt_col}" font-family="Inter,sans-serif" font-size="13" font-weight="800">{sym}</text>'
        f'</g>'
    )

def g_paths(cls, paths):
    return f'<g class="{cls}">' + "".join(f'<path d="{p}"/>' for p in paths if p) + '</g>'

def route_svg(paths_d):
    return g_paths("bp-route-under", paths_d) + g_paths("bp-route-dots", paths_d)


# ==============================================================================
# AIRPORT SPECIFICATIONS (GPS-accurate, verified from OSM cache)
# ==============================================================================

SPECS = {
    "AUS": {
        "name": "Austin-Bergstrom International Airport (AUS)",
        "lat0": 30.2030, "lon0": -97.6664, "rot": 0.0, "scale": 1.15,
        "metro_types": ("subway",), "rail_types": ("rail", "monorail", "light_rail", "tram"),
        "extra_rails": [],
        "shuttles": [],
        "steps": [(30.2044, -97.6665), (30.2030, -97.6664), (30.2021, -97.6682), (30.2021, -97.6644)],
        "ped_extras": [
            [(30.2062, -97.6665), (30.2044, -97.6665)],
            [(30.2052, -97.6632), (30.2044, -97.6665)],
        ],
        "badges": [
            ((30.2062, -97.6665), -90, -85, "Bus / Taxi (CapMetro 20)", "#5cc8ff"),
            ((30.2052, -97.6632), 95, -75, "Arrivals / Rideshare", "#5cc8ff"),
        ],
        "labels": [
            ((30.2016, -97.6664), "BARBARA JORDAN TERMINAL"),
        ],
        "relief": [(30.2039, -97.6640, "P"), (30.2016, -97.6696, "P")],
        "leg_rail": None, "leg_metro": None, "has_shuttle": False,
    },
    "BNA": {
        "name": "Nashville International Airport (BNA)",
        "lat0": 36.1308, "lon0": -86.6695, "rot": 0.0, "scale": 0.98,
        "metro_types": ("subway",), "rail_types": ("rail", "monorail", "light_rail", "tram"),
        "extra_rails": [],
        "shuttles": [],
        "steps": [(36.1332, -86.6698), (36.1316, -86.6698), (36.1296, -86.6714), (36.1278, -86.6668)],
        "ped_extras": [
            [(36.1348, -86.6698), (36.1332, -86.6698)],
            [(36.1338, -86.6656), (36.1332, -86.6698)],
        ],
        "badges": [
            ((36.1348, -86.6698), -90, -85, "Bus / Taxi (WeGo 18)", "#5cc8ff"),
            ((36.1338, -86.6656), 95, -75, "Ground Transport / Rideshare", "#5cc8ff"),
        ],
        "labels": [
            ((36.1308, -86.6698), "MAIN TERMINAL (A–D)"),
            ((36.1268, -86.6663), "INTL ARRIVALS"),
        ],
        "relief": [(36.1328, -86.6674, "P"), (36.1290, -86.6730, "P")],
        "leg_rail": None, "leg_metro": None, "has_shuttle": False,
    },
    "BTV": {
        "name": "Patrick Leahy Burlington International Airport (BTV)",
        "lat0": 44.4694, "lon0": -73.1544, "rot": 0.0, "scale": 1.65,
        "metro_types": ("subway",), "rail_types": ("rail", "monorail", "light_rail", "tram"),
        "extra_rails": [],
        "shuttles": [],
        "steps": [(44.4698, -73.1552), (44.4693, -73.1546), (44.4688, -73.1540), (44.4702, -73.1536)],
        "ped_extras": [
            [(44.4705, -73.1564), (44.4698, -73.1552)],
            [(44.4683, -73.1562), (44.4698, -73.1552)],
        ],
        "badges": [
            ((44.4705, -73.1564), -110, -85, "Bus / Taxi (GMT 11)", "#5cc8ff"),
            ((44.4683, -73.1562), -110, 85, "Arrivals Curb / Rideshare", "#5cc8ff"),
        ],
        "labels": [
            ((44.4692, -73.1532), "BTV TERMINAL"),
        ],
        "relief": [(44.4705, -73.1556, "P")],
        "leg_rail": None, "leg_metro": None, "has_shuttle": False,
    },
    "DTW": {
        "name": "Detroit Metropolitan Wayne County Airport (DTW)",
        "lat0": 42.2162, "lon0": -83.3536, "rot": -32.0, "scale": 0.40,
        "metro_types": ("subway",), "rail_types": ("rail", "monorail", "light_rail", "tram"),
        "extra_rails": [
            [(42.2040, -83.3610), (42.2083, -83.3577), (42.2134, -83.3541)],  # ExpressTram Concourse A
        ],
        "shuttles": [
            [(42.2080, -83.3555), (42.2165, -83.3510), (42.2252, -83.3474)],  # Inter-Terminal Shuttle
        ],
        "steps": [(42.2080, -83.3560), (42.2086, -83.3578), (42.2098, -83.3596), (42.2062, -83.3598)],
        "ped_extras": [
            [(42.2072, -83.3538), (42.2080, -83.3560)],  # McNamara Curb -> T1
            [(42.2248, -83.3464), (42.2255, -83.3484)],  # Evans Curb -> Evans Terminal
        ],
        "badges": [
            ((42.2072, -83.3538), -90, 115, "Bus / Taxi (McNamara)", "#5cc8ff"),
            ((42.2134, -83.3541), -40, -110, "ExpressTram · Concourse A", "#a78bfa"),
            ((42.2248, -83.3464), 80, -100, "Bus / Taxi (Evans Terminal)", "#5cc8ff"),
            ((42.2165, -83.3510), 40, 115, "Inter-Terminal Shuttle", "#e05a47"),
        ],
        "labels": [
            ((42.2086, -83.3578), "McNAMARA (A·B·C)"),
            ((42.2255, -83.3484), "EVANS TERMINAL (D)"),
        ],
        "relief": [(42.2070, -83.3556, "P"), (42.2244, -83.3474, "P")],
        "leg_rail": "rail_dtw", "leg_metro": None, "has_shuttle": True,
    },
    "MCO": {
        "name": "Orlando International Airport (MCO)",
        "lat0": 28.4310, "lon0": -81.3080, "rot": 0.0, "scale": 0.50,
        "metro_types": ("subway",), "rail_types": ("rail", "monorail", "light_rail", "tram"),
        "extra_rails": [
            [(28.4314, -81.3080), (28.4351, -81.3138)],  # APM Airside 1
            [(28.4314, -81.3080), (28.4351, -81.3017)],  # APM Airside 2
            [(28.4314, -81.3080), (28.4275, -81.3142)],  # APM Airside 3
            [(28.4314, -81.3080), (28.4272, -81.3014)],  # APM Airside 4
            [(28.4306, -81.3080), (28.4200, -81.3080)],  # Terminal C APM / Brightline Link
        ],
        "shuttles": [],
        "steps": [(28.4328, -81.3080), (28.4312, -81.3080), (28.4294, -81.3048), (28.4272, -81.3014)],
        "ped_extras": [
            [(28.4342, -81.3080), (28.4328, -81.3080)],  # Terminal A Curb
            [(28.4284, -81.3080), (28.4312, -81.3080)],  # Terminal B Curb
        ],
        "badges": [
            ((28.4342, -81.3080), 0, -105, "Bus / Taxi (Terminal A)", "#5cc8ff"),
            ((28.4284, -81.3080), -110, 95, "Bus / Taxi (Terminal B)", "#5cc8ff"),
            ((28.4215, -81.3080), 95, 70, "Brightline / Terminal C APM", "#a78bfa"),
            ((28.4332, -81.3048), 95, -90, "APM People Mover (Airsides 1–4)", "#a78bfa"),
        ],
        "labels": [
            ((28.4314, -81.3080), "TERMINAL A & B"),
            ((28.4351, -81.3138), "AIRSIDE 1"),
            ((28.4351, -81.3017), "AIRSIDE 2"),
            ((28.4275, -81.3142), "AIRSIDE 3"),
            ((28.4272, -81.3014), "AIRSIDE 4 (INTL)"),
        ],
        "relief": [(28.4332, -81.3062, "P"), (28.4290, -81.3098, "P")],
        "leg_rail": "rail_mco", "leg_metro": None, "has_shuttle": False,
    },
    "PDX": {
        "name": "Portland International Airport (PDX)",
        "lat0": 45.5892, "lon0": -122.5930, "rot": 0.0, "scale": 1.05,
        "metro_types": ("light_rail", "subway"), "rail_types": ("rail", "monorail", "tram"),
        "extra_rails": [],
        "shuttles": [],
        "steps": [(45.5879, -122.5932), (45.5890, -122.5934), (45.5906, -122.5948), (45.5892, -122.5904)],
        "ped_extras": [
            [(45.5876, -122.5931), (45.5879, -122.5932)],  # MAX Red Line -> Main Terminal
            [(45.5882, -122.5960), (45.5886, -122.5940), (45.5879, -122.5932)],  # Curbside
        ],
        "badges": [
            ((45.5876, -122.5931), 95, 95, "M · MAX Red Line (PDX)", "#e05a47"),
            ((45.5882, -122.5960), -110, 85, "Bus / Taxi (Airport Way)", "#5cc8ff"),
        ],
        "labels": [
            ((45.5891, -122.5934), "MAIN TERMINAL"),
            ((45.5911, -122.5954), "CONCOURSE D (INTL)"),
            ((45.5892, -122.5897), "CONCOURSE E"),
        ],
        "relief": [(45.5876, -122.5946, "P"), (45.5906, -122.5932, "P")],
        "leg_rail": None, "leg_metro": "metro_pdx", "has_shuttle": False,
    },
    "SAN": {
        "name": "San Diego International Airport (SAN)",
        "lat0": 32.7322, "lon0": -117.1990, "rot": 0.0, "scale": 0.72,
        "metro_types": ("subway",), "rail_types": ("rail", "monorail", "light_rail", "tram"),
        "extra_rails": [],
        "shuttles": [
            [(32.7310, -117.1931), (32.7312, -117.1976), (32.7318, -117.2022)],  # Terminal Loop Shuttle
        ],
        "steps": [(32.7316, -117.2022), (32.7325, -117.2026), (32.7326, -117.2044), (32.7325, -117.2006)],
        "ped_extras": [
            [(32.7302, -117.1931), (32.7314, -117.1931)],  # T1 Curb -> T1
            [(32.7308, -117.2010), (32.7316, -117.2022)],  # T2 East Curb
            [(32.7308, -117.2044), (32.7316, -117.2022)],  # T2 West Curb
        ],
        "badges": [
            ((32.7302, -117.1931), 65, 95, "Bus / Taxi (Terminal 1 · MTS 992)", "#5cc8ff"),
            ((32.7308, -117.2036), -95, 95, "Bus / Taxi (Terminal 2)", "#5cc8ff"),
            ((32.7312, -117.1976), 0, -115, "SAN Flyer / Terminal Shuttle", "#e05a47"),
        ],
        "labels": [
            ((32.7314, -117.1931), "TERMINAL 1"),
            ((32.7326, -117.2039), "T2 WEST (INTL)"),
            ((32.7326, -117.2008), "T2 EAST"),
        ],
        "relief": [(32.7313, -117.2038, "P"), (32.7306, -117.1942, "P")],
        "leg_rail": None, "leg_metro": None, "has_shuttle": True,
    },
    "SEA": {
        "name": "Seattle-Tacoma International Airport (SEA)",
        "lat0": 47.4438, "lon0": -122.3010, "rot": 90.0, "scale": 0.68,
        "metro_types": ("subway",), "rail_types": ("rail", "monorail", "light_rail", "tram"),
        "extra_rails": [
            [(47.4486, -122.3026), (47.4434, -122.3018), (47.4388, -122.3022)],  # SEA Underground
        ],
        "shuttles": [],
        "steps": [(47.4442, -122.3000), (47.4434, -122.3018), (47.4414, -122.3016), (47.4404, -122.2980)],
        "ped_extras": [
            [(47.4454, -122.2970), (47.4446, -122.2988), (47.4442, -122.3000)],  # Link Light Rail Skybridge
            [(47.4430, -122.2982), (47.4442, -122.3000)],  # Arrivals Curb
        ],
        "badges": [
            ((47.4454, -122.2970), 85, -100, "Link Light Rail · SeaTac", "#a78bfa"),
            ((47.4430, -122.2982), 105, 85, "Bus / Taxi (Airport Expy)", "#5cc8ff"),
            ((47.4466, -122.3024), -80, -105, "SEA Underground (N & S Satellites)", "#a78bfa"),
        ],
        "labels": [
            ((47.4434, -122.3018), "MAIN TERMINAL"),
            ((47.4486, -122.3026), "NORTH SAT (N)"),
            ((47.4388, -122.3022), "SOUTH SAT (S)"),
            ((47.4404, -122.2980), "INTL ARRIVALS"),
        ],
        "relief": [(47.4448, -122.3008, "P"), (47.4394, -122.3000, "P")],
        "leg_rail": "rail_sea", "leg_metro": None, "has_shuttle": False,
    },
    "YUL": {
        "name": "Montréal-Trudeau International Airport (YUL)",
        "lat0": 45.4582, "lon0": -73.7512, "rot": 0.0, "scale": 0.92,
        "metro_types": ("subway",), "rail_types": ("rail", "monorail", "light_rail", "tram"),
        "extra_rails": [],
        "shuttles": [],
        "steps": [(45.4574, -73.7496), (45.4582, -73.7512), (45.4588, -73.7538), (45.4562, -73.7540)],
        "ped_extras": [
            [(45.4568, -73.7474), (45.4574, -73.7496)],  # 747 Bus / Taxi
            [(45.4554, -73.7496), (45.4574, -73.7496)],  # Arrivals Curb
        ],
        "badges": [
            ((45.4568, -73.7474), 105, 85, "STM 747 Express Bus / Taxi", "#5cc8ff"),
            ((45.4554, -73.7496), -90, 95, "Arrivals / Rideshare", "#5cc8ff"),
        ],
        "labels": [
            ((45.4588, -73.7480), "DOMESTIC"),
            ((45.4590, -73.7545), "INTERNATIONAL"),
            ((45.4561, -73.7543), "US TRANSBORDER"),
        ],
        "relief": [(45.4564, -73.7488, "P"), (45.4596, -73.7514, "P")],
        "leg_rail": None, "leg_metro": None, "has_shuttle": False,
    },
    "YVR": {
        "name": "Vancouver International Airport (YVR)",
        "lat0": 49.1938, "lon0": -123.1812, "rot": 0.0, "scale": 0.90,
        "metro_types": ("subway", "light_rail"), "rail_types": ("rail", "monorail", "tram"),
        "extra_rails": [],
        "shuttles": [],
        "steps": [(49.1938, -123.1796), (49.1936, -123.1816), (49.1938, -123.1836), (49.1948, -123.1856)],
        "ped_extras": [
            [(49.1943, -123.1783), (49.1938, -123.1796)],  # SkyTrain Canada Line -> Terminal
            [(49.1920, -123.1794), (49.1938, -123.1796)],  # Domestic Curb
            [(49.1920, -123.1840), (49.1938, -123.1836)],  # Intl Curb
        ],
        "badges": [
            ((49.1943, -123.1783), 95, -95, "M · SkyTrain Canada Line", "#e05a47"),
            ((49.1920, -123.1794), 90, 95, "Bus / Taxi (Domestic)", "#5cc8ff"),
            ((49.1920, -123.1840), -95, 95, "Bus / Taxi (International)", "#5cc8ff"),
        ],
        "labels": [
            ((49.1934, -123.1794), "DOMESTIC (A·B·C)"),
            ((49.1938, -123.1838), "INTERNATIONAL (D·E)"),
        ],
        "relief": [(49.1924, -123.1816, "P"), (49.1948, -123.1822, "P")],
        "leg_rail": None, "leg_metro": "metro_yvr", "has_shuttle": False,
    },
}

def build_airport_svg(code):
    sp = SPECS[code]
    d = json.load(open(os.path.join(CACHE, f"osm-{code.lower()}-raw.json")))
    nodes = {e["id"]: e for e in d["elements"] if e["type"] == "node"}
    ways = {e["id"]: e for e in d["elements"] if e["type"] == "way"}
    rels = [e for e in d["elements"] if e["type"] == "relation"]

    proj = make_projector(sp["lat0"], sp["lon0"], sp["rot"], sp["scale"])

    def way_pts(wid):
        w = ways.get(wid)
        if not w: return []
        return [proj(nodes[nid]["lat"], nodes[nid]["lon"]) for nid in w.get("nodes", []) if nid in nodes]

    # Collect all terminal way IDs (direct ways + multipolygon relation outer ways)
    term_wids = set()
    inner_wids = set()
    for r in rels:
        if r.get("tags", {}).get("aeroway") == "terminal":
            for m in r.get("members", []):
                if m["type"] == "way" and m["ref"] in ways:
                    if m.get("role") == "inner":
                        inner_wids.add(m["ref"])
                    else:
                        term_wids.add(m["ref"])
    for wid, w in ways.items():
        t = w.get("tags", {})
        if t.get("aeroway") == "terminal" or t.get("building") in ("terminal", "airport_terminal"):
            if wid not in inner_wids:
                term_wids.add(wid)

    aprons, taxis, runways, bldgs, roads_maj, roads_min, rails, metros = [], [], [], [], [], [], [], []
    for wid, w in ways.items():
        t = w.get("tags", {})
        pts = way_pts(wid)
        if len(pts) < 2 or not in_view(pts, 140): continue
        aw, hw, rw = t.get("aeroway", ""), t.get("highway", ""), t.get("railway", "")
        if aw == "apron":
            p = pts_to_path(pts, True, 2.2)
            if p: aprons.append(p)
        elif aw == "taxiway":
            p = pts_to_path(pts, False, 2.2)
            if p: taxis.append(p)
        elif aw == "runway":
            p = pts_to_path(pts, False, 2.2)
            if p: runways.append(p)
        elif rw in sp["metro_types"]:
            p = pts_to_path(pts, False, 1.5)
            if p: metros.append(p)
        elif rw in sp["rail_types"]:
            p = pts_to_path(pts, False, 1.5)
            if p: rails.append(p)
        elif hw in ("motorway", "trunk", "primary", "secondary", "motorway_link", "trunk_link", "primary_link"):
            p = pts_to_path(pts, False, 1.6)
            if p: roads_maj.append(p)
        elif hw in ("tertiary", "unclassified", "secondary_link"):
            p = pts_to_path(pts, False, 1.8)
            if p: roads_min.append(p)
        elif t.get("building") and wid not in term_wids and wid not in inner_wids and len(pts) >= 4:
            if poly_area(pts) >= 55:
                p = pts_to_path(pts, True, 1.5)
                if p: bldgs.append(p)

    for line in sp["extra_rails"]:
        rails.append(pts_to_path([proj(*ll) for ll in line], False, 0.5))
    shuttles = [pts_to_path([proj(*ll) for ll in line], False, 0.5) for line in sp["shuttles"]]

    term_paths = [pts_to_path(way_pts(i), True, 1.1) for i in sorted(term_wids) if len(way_pts(i)) >= 3 and in_view(way_pts(i), 140)]

    steps_px = [proj(*ll) for ll in sp["steps"]]
    ped_paths = [pts_to_path(steps_px, False, 0.5)]
    for line in sp["ped_extras"]:
        ped_paths.append(pts_to_path([proj(*ll) for ll in line], False, 0.5))

    badges_svg = []
    for ll, dx, dy, txt, col in sp["badges"]:
        ax, ay = proj(*ll)
        badges_svg.append(beveled_badge(ax + dx, ay + dy, txt, col, ax, ay))

    lbl_svg = "".join(f'<text class="bp-arch-lbl" x="{proj(*ll)[0]:.1f}" y="{proj(*ll)[1]:.1f}" text-anchor="middle">{txt}</text>' for ll, txt in sp["labels"])
    pins_svg = "".join(step_pin(pt[0], pt[1], str(i+1)) for i, pt in enumerate(steps_px))
    relief_svg = "".join(relief_pin_svg(*proj(lat, lon), sym) for lat, lon, sym in sp["relief"])
    rw_svg = "".join(f'<path class="rw-edge" d="{p}"/><path class="rw-mid" d="{p}"/>' for p in runways)

    return (
        f'<svg class="pm-svg v2-svg pcc2-osm-svg" viewBox="0 0 {int(W)} {int(H)}" role="img" aria-labelledby="pm-t-{code} pm-d-{code}">'
        f'<title id="pm-t-{code}">{sp["name"]} GPS map</title>'
        f'<desc id="pm-d-{code}">GPS-projected OpenStreetMap airport pet travel map for {code}</desc>'
        f'<rect class="bp-bg" width="{int(W)}" height="{int(H)}" fill="#082047"/>'
        f'{grid_svg()}'
        f'{g_paths("bp-apron", aprons)}'
        f'{g_paths("bp-taxi", taxis)}'
        f'<g class="bp-runway">{rw_svg}</g>'
        f'{g_paths("bp-bldg", bldgs)}'
        f'{g_paths("bp-road-min", roads_min)}'
        f'{g_paths("bp-road-maj", roads_maj)}'
        f'{g_paths("bp-rail-casing", rails)}{g_paths("bp-rail", rails)}'
        f'{g_paths("bp-shuttle-casing", shuttles)}{g_paths("bp-shuttle", shuttles)}'
        f'{g_paths("bp-metro-casing", metros)}{g_paths("bp-metro", metros)}{g_paths("bp-metro-ticks", metros)}'
        f'{g_paths("bp-term", term_paths)}'
        f'{route_svg(ped_paths)}'
        f'{lbl_svg}'
        f'{relief_svg}'
        f'{pins_svg}'
        f'{"".join(badges_svg)}'
        f'{compass_rose(74, 74, sp["rot"])}'
        f'<text x="1584" y="986" text-anchor="end" fill="#a8ccff" opacity="0.65" font-family="Inter,sans-serif" font-size="11">Map data © OpenStreetMap contributors (ODbL)</text>'
        f'</svg>'
    )




LEGEND_I18N = {
    "en": {
        "road": "Road access (car / taxi / bus)", "shuttle": "Airport shuttle",
        "route": "Pedestrian route 1 → 4", "term": "Terminals", "relief": "Pet relief area (before/after security)",
        "rail_dtw": "ExpressTram (Concourse A)",
        "rail_mco": "APM People Mover & Brightline Rail",
        "metro_pdx": "MAX Red Line Light Rail (PDX)",
        "rail_sea": "Link Light Rail & SEA Underground",
        "metro_yvr": "SkyTrain Canada Line (YVR–Airport)",
    },
    "fr": {
        "road": "Accès route (voiture / taxi / bus)", "shuttle": "Navette aéroport",
        "route": "Chemin piéton 1 → 4", "term": "Terminaux", "relief": "Aire canine (avant/après sécurité)",
        "rail_dtw": "ExpressTram (Concourse A)",
        "rail_mco": "APM People Mover & Train Brightline",
        "metro_pdx": "Tramway MAX Red Line (PDX)",
        "rail_sea": "Link Light Rail & SEA Underground",
        "metro_yvr": "SkyTrain Canada Line (YVR–Airport)",
    },
    "de": {
        "road": "Straßenzugang (Auto / Taxi / Bus)", "shuttle": "Flughafen-Shuttle",
        "route": "Fußweg 1 → 4", "term": "Terminals", "relief": "Tier-Auslauf (vor/nach Kontrolle)",
        "rail_dtw": "ExpressTram (Concourse A)",
        "rail_mco": "APM People Mover & Brightline-Bahn",
        "metro_pdx": "MAX Red Line Stadtbahn (PDX)",
        "rail_sea": "Link Light Rail & SEA Underground",
        "metro_yvr": "SkyTrain Canada Line (YVR–Airport)",
    },
    "es": {
        "road": "Acceso por carretera (coche / taxi / bus)", "shuttle": "Lanzadera aeropuerto",
        "route": "Ruta peatonal 1 → 4", "term": "Terminales", "relief": "Área de alivio (antes/después seg.)",
        "rail_dtw": "ExpressTram (Concourse A)",
        "rail_mco": "APM People Mover y Tren Brightline",
        "metro_pdx": "Tren ligero MAX Red Line (PDX)",
        "rail_sea": "Link Light Rail y SEA Underground",
        "metro_yvr": "SkyTrain Canada Line (YVR–Airport)",
    },
    "it": {
        "road": "Accesso stradale (auto / taxi / bus)", "shuttle": "Navetta aeroportuale",
        "route": "Percorso pedonale 1 → 4", "term": "Terminal", "relief": "Area pet relief (prima/dopo sic.)",
        "rail_dtw": "ExpressTram (Concourse A)",
        "rail_mco": "APM People Mover e Treno Brightline",
        "metro_pdx": "Metro leggera MAX Red Line (PDX)",
        "rail_sea": "Link Light Rail e SEA Underground",
        "metro_yvr": "SkyTrain Canada Line (YVR–Airport)",
    },
    "ja": {
        "road": "道路アクセス（車・タクシー・バス）", "shuttle": "空港シャトル",
        "route": "徒歩ルート 1 → 4", "term": "ターミナル", "relief": "ペットトイレ（保安検査前後）",
        "rail_dtw": "ExpressTram（コンコースA）",
        "rail_mco": "APMシャトル・Brightline鉄道",
        "metro_pdx": "MAXレッドライン（PDX駅）",
        "rail_sea": "Linkライトレール・SEA Underground",
        "metro_yvr": "スカイトレイン・カナダライン（YVR駅）",
    },
}

def make_legend_html(lang, code):
    t = LEGEND_I18N.get(lang, LEGEND_I18N["en"])
    sp = SPECS[code]
    items = [f'<span><i class="bp-sw sw-road"></i>{t["road"]}</span>']
    if sp["leg_metro"]:
        items.append(f'<span><i class="bp-sw sw-metro"></i>{t[sp["leg_metro"]]}</span>')
    if sp["leg_rail"]:
        items.append(f'<span><i class="bp-sw sw-rail"></i>{t[sp["leg_rail"]]}</span>')
    if sp["has_shuttle"]:
        items.append(f'<span><i class="bp-sw sw-shuttle"></i>{t["shuttle"]}</span>')
    items.extend([
        f'<span><i class="bp-sw sw-route-dots"></i>{t["route"]}</span>',
        f'<span><i class="bp-sw sw-term"></i>{t["term"]}</span>',
        f'<span><i class="bp-sw sw-relief-p">P</i>{t["relief"]}</span>',
    ])
    return f'<div class="bp-legend pcc2-osm-legend" aria-label="Map legend">{"".join(items)}</div>'


def patch_css():
    css_site = os.path.join(WT, "site/assets/css/pcc2-airport-map.css")
    css_stat = os.path.join(WT, "static/assets/css/pcc2-airport-map.css")
    css = open(css_site, "r", encoding="utf-8").read()
    marker = "/* ==== PCC 2.0 GPS OSM SVG for petmap-v2 airports ==== */"
    if marker not in css:
        addition = f"""
{marker}
main#main .petmap-v2.pcc2-osm-v2 .v2-grid {{ display: flex; flex-direction: column; gap: 14px; }}
main#main .petmap-v2.pcc2-osm-v2 .pm-frame.v2-frame {{ width: 100%; max-width: 100%; aspect-ratio: 16/10; overflow: hidden; border: 2px solid #e8c468; outline: 2px solid #0c2c5c; outline-offset: 1px; background: #082047; position: relative; }}
main#main .petmap-v2.pcc2-osm-v2 button.pm-open {{ width: 100%; height: 100%; padding: 0; border: 0; background: #082047; display: block; cursor: default; }}
main#main .petmap-v2.pcc2-osm-v2 svg.pcc2-osm-svg {{ width: 100%; height: 100%; display: block; }}
main#main .petmap-v2.pcc2-osm-v2 .pm-fs {{ display: none !important; }}
main#main .petmap-v2.pcc2-osm-v2 .v2-side-col {{ width: 100%; max-width: 100%; }}
"""
        css = css.rstrip() + "\n" + addition
        open(css_site, "w", encoding="utf-8").write(css)
        shutil.copy2(css_site, css_stat)
        print("Patched pcc2-airport-map.css (petmap-v2 OSM rules) in site/ + static/")


def patch_v2_airport(code, svg):
    count = 0
    for lg in ("", "fr", "de", "es", "it", "ja"):
        rel = f"airport/{code}/index.html" if not lg else f"{lg}/airport/{code}/index.html"
        p_site = os.path.join(WT, "site", rel)
        p_stat = os.path.join(WT, "static", rel)
        html = open(p_site, "r", encoding="utf-8").read()
        lang_key = lg or "en"
        if 'petmap-v2 pcc2-osm-v2' not in html:
            html, nc = re.subn(r'class="([^"]*\bpetmap-v2\b)([^"]*)"', r'class="\1 pcc2-osm-v2\2"', html, count=1)
            assert nc == 1, f"{code}/{lang_key}: petmap-v2 class not found"
        html, n1 = re.subn(r'<svg[^>]*class="pm-svg[^"]*"[\s\S]*?</svg>', lambda _: svg, html, count=1)
        assert n1 == 1, f"{code}/{lang_key}: pm-svg replace failed"
        leg_html = make_legend_html(lang_key, code)
        if 'class="bp-legend pcc2-osm-legend"' in html:
            html, n2 = re.subn(r'<div class="bp-legend pcc2-osm-legend"[^>]*>[\s\S]*?</div>', lambda _: leg_html, html, count=1)
            assert n2 == 1
        else:
            html, n2 = re.subn(r'(</div>)(<div class="v2-side-col">)', lambda m: m.group(1) + leg_html + m.group(2), html, count=1)
            assert n2 == 1, f"{code}/{lang_key}: legend insert failed"
        html = re.sub(r'pcc2-airport-map\.css(\?v=[^"]*)?', 'pcc2-airport-map.css?v=20261224lot3b', html)
        open(p_site, "w", encoding="utf-8").write(html)
        shutil.copy2(p_site, p_stat)
        count += 1
    print(f"Updated {count} {code} pages (site + static)")


if __name__ == "__main__":
    patch_css()
    for code in SPECS:
        svg = build_airport_svg(code)
        print(f"Built {code} SVG: {len(svg):,} chars")
        patch_v2_airport(code, svg)
