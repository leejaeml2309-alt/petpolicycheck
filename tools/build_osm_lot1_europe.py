#!/usr/bin/env python3
"""
Build GPS-accurate OpenStreetMap (ODbL) SVG airport maps for Lot 1 — Europe:
  - AMS (Amsterdam Airport Schiphol) — 6 languages: en, fr, de, es, it, ja
  - LHR (London Heathrow Airport) — 7 languages: en, fr, de, es, it, ja, ko
  - ZRH (Zurich Airport) — 6 languages: en, fr, de, es, it, ja

Follows /workspace/equipe/referentiel/CHARTE-PLANS-AEROPORTS-PCC2.md strictly:
  - Real GPS projection from Overpass API (cached in /workspace/pcc2-osm-cache/)
  - Bright magenta #FF2E88 round-dot pedestrian paths (with #061c3d navy underlay)
    and #FF2E88 1-2-3-4 badges (bold white text) + #FF2E88 legend icon in all languages
  - Access colors: Road #5cc8ff, Rail/APM #a78bfa (thick), Metro/Tram #e05a47 (thick)
  - All-Terminals rule: every shown terminal has real access lines, direct beveled
    badges, and magenta round-dot pedestrian routes from real GPS exits to entrances
  - Strict 100% byte parity between site/ and static/
"""
import json, math, os, re, shutil

WT = "/workspace/wt-pcc2-svg-lot1-europe-20261224"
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
    if len(pts) <= 2:
        return pts
    x1, y1 = pts[0]
    x2, y2 = pts[-1]
    dx, dy = x2 - x1, y2 - y1
    denom = math.hypot(dx, dy)
    max_d, idx = -1.0, 0
    for i in range(1, len(pts) - 1):
        px, py = pts[i]
        d = math.hypot(px - x1, py - y1) if denom < 1e-9 else abs(dy * px - dx * py + x2 * y1 - y2 * x1) / denom
        if d > max_d:
            max_d, idx = d, i
    if max_d > eps:
        return rdp(pts[:idx+1], eps)[:-1] + rdp(pts[idx:], eps)
    return [pts[0], pts[-1]]

def pts_to_path(pts, closed=False, eps=1.0):
    if len(pts) < 2:
        return ""
    s = rdp(pts, eps) if len(pts) > 4 else pts
    if closed and len(s) < 3:
        return ""
    parts = [f"M{s[0][0]:.1f} {s[0][1]:.1f}"] + [f"L{p[0]:.1f} {p[1]:.1f}" for p in s[1:]]
    if closed:
        parts.append("Z")
    return " ".join(parts)

def poly_area(pts):
    a = 0.0
    n = len(pts)
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i+1) % n]
        a += x1 * y2 - x2 * y1
    return abs(a) * 0.5

def in_view(pts, margin=120):
    return any(-margin <= x <= W + margin and -margin <= y <= H + margin for x, y in pts)

def beveled_badge(x, y, text, border_col, anchor_x=None, anchor_y=None):
    bw = max(98, len(text) * 8.4 + 26)
    bh = 30
    c = 7
    x0, y0 = x - bw/2, y - bh/2
    x1, y1 = x + bw/2, y + bh/2
    poly = f"{x0+c:.1f},{y0:.1f} {x1-c:.1f},{y0:.1f} {x1:.1f},{y0+c:.1f} {x1:.1f},{y1-c:.1f} {x1-c:.1f},{y1:.1f} {x0+c:.1f},{y1:.1f} {x0:.1f},{y1-c:.1f} {x0:.1f},{y0+c:.1f}"
    out = ['<g class="bp-exit-badge">']
    if anchor_x is not None and anchor_y is not None:
        out.append(f'<line class="bp-exit-lead" x1="{x:.1f}" y1="{y:.1f}" x2="{anchor_x:.1f}" y2="{anchor_y:.1f}" stroke="{border_col}" stroke-width="2.2" stroke-dasharray="3 3"/>')
        out.append(f'<circle class="bp-exit-dot" cx="{anchor_x:.1f}" cy="{anchor_y:.1f}" r="6.5" fill="{border_col}" stroke="#061c3d" stroke-width="2.4"/>')
    out.append(f'<polygon points="{poly}" fill="#061c3d" fill-opacity="0.96" stroke="{border_col}" stroke-width="2.4"/>')
    out.append(f'<text x="{x:.1f}" y="{y+5:.1f}" text-anchor="middle" fill="#f7f4ec" font-family="Inter,system-ui,sans-serif" font-size="13.5" font-weight="800" letter-spacing="0.02em">{text}</text>')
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

def route_svg(paths_d):
    under = "".join(f'<path d="{d}"/>' for d in paths_d if d)
    dots = "".join(f'<path d="{d}"/>' for d in paths_d if d)
    return f'<g class="bp-route-under">{under}</g><g class="bp-route-dots">{dots}</g>'

def load_osm(code):
    d = json.load(open(os.path.join(CACHE, f"osm-{code.lower()}-raw.json")))
    nodes = {e["id"]: e for e in d["elements"] if e["type"] == "node"}
    ways = {e["id"]: e for e in d["elements"] if e["type"] == "way"}
    rels = {e["id"]: e for e in d["elements"] if e["type"] == "relation"}
    return nodes, ways, rels

# ==============================================================================
# 1. AMS — Amsterdam Airport Schiphol
# ==============================================================================
def build_ams():
    nodes, ways, _ = load_osm("AMS")
    # Center tightly on Schiphol Plaza + Piers B-H + Cargo Vrachtgebouw 1-3
    proj = make_projector(lat0=52.3076, lon0=4.7615, rot_deg=0.0, scale_px_per_m=0.62)

    def way_pts(wid):
        w = ways.get(wid)
        if not w: return []
        return [proj(nodes[nid]["lat"], nodes[nid]["lon"]) for nid in w.get("nodes", []) if nid in nodes]

    TERM_IDS = {
        268641343, 268641398, 268641346,  # Main Terminal / Schiphol Plaza / T1A
        268641325, 268641326, 268641330,  # Piers B, C, D (Schengen)
        268641332, 268641334, 268641335, 268641337,  # Piers E, F, G, H (Non-Schengen)
        268641362, 268641409, 268641352, 923134613, 923134614, 749201920, 268641405, 1468985448, 96914796
    }
    CARGO_IDS = {268641358, 268641366}  # Vrachtgebouw 2 & 3 (KLM Cargo / Animal Hotel)
    BCP_IDS = {413362188}  # Vrachtgebouw 1 / NVWA BCP Customs
    SKIP = TERM_IDS | CARGO_IDS | BCP_IDS

    aprons, taxis, runways, bldgs, roads_maj, roads_min, rails = [], [], [], [], [], [], []
    for wid, w in ways.items():
        t = w.get("tags", {})
        pts = way_pts(wid)
        if len(pts) < 2 or not in_view(pts, 140):
            continue
        aw = t.get("aeroway", "")
        hw = t.get("highway", "")
        rw = t.get("railway", "")
        if aw == "apron":
            p = pts_to_path(pts, True, 2.0)
            if p: aprons.append(p)
        elif aw == "taxiway":
            p = pts_to_path(pts, False, 2.0)
            if p: taxis.append(p)
        elif aw == "runway":
            p = pts_to_path(pts, False, 2.0)
            if p: runways.append(p)
        elif rw == "rail":
            p = pts_to_path(pts, False, 1.5)
            if p: rails.append(p)
        elif hw in ("motorway", "trunk", "primary", "secondary", "motorway_link", "trunk_link", "primary_link"):
            p = pts_to_path(pts, False, 1.5)
            if p: roads_maj.append(p)
        elif hw in ("tertiary", "unclassified", "secondary_link", "service"):
            p = pts_to_path(pts, False, 1.8)
            if p: roads_min.append(p)
        elif t.get("building") and wid not in SKIP and len(pts) >= 4:
            if poly_area(pts) >= 60:
                p = pts_to_path(pts, True, 1.4)
                if p: bldgs.append(p)

    term_paths = [pts_to_path(way_pts(i), True, 1.0) for i in sorted(TERM_IDS) if len(way_pts(i)) >= 3]
    cargo_paths = [pts_to_path(way_pts(i), True, 1.0) for i in sorted(CARGO_IDS) if len(way_pts(i)) >= 3]
    bcp_paths = [pts_to_path(way_pts(i), True, 1.0) for i in sorted(BCP_IDS) if len(way_pts(i)) >= 3]

    # Key GPS points projected
    ns_station = proj(52.30960, 4.76207)      # Schiphol Airport NS Rail underground
    bus_taxi_pt = proj(52.30935, 4.76045)     # Schiphol Plaza Bus / Taxi forecourt
    step1 = proj(52.30930, 4.76185)           # 1 · Arrival (Schiphol Plaza)
    step2 = proj(52.30875, 4.76315)           # 2 · Terminal (Departure Halls 1-3)
    step3 = proj(52.30945, 4.76435)           # 3 · Security (Central Security)
    step4 = proj(52.31120, 4.76540)           # 4 · Boarding (Pier E/F concourse)
    pier_d_pt = proj(52.30860, 4.76760)       # Branch to Schengen Pier D
    pier_c_pt = proj(52.30650, 4.76480)       # Branch to Schengen Pier B/C
    cargo_road_pt = proj(52.30330, 4.75360)   # Cargo Road / Vrachtgebouw access
    cargo_ent = proj(52.30290, 4.75400)       # KLM Animal Hotel entrance
    bcp_ent = proj(52.30330, 4.75525)         # NVWA BCP entrance

    ped_paths = [
        # From NS Rail Station escalator -> Step 1 (Schiphol Plaza)
        pts_to_path([ns_station, step1], False, 0.5),
        # From Bus/Taxi Forecourt -> Step 1
        pts_to_path([bus_taxi_pt, (bus_taxi_pt[0]+22, bus_taxi_pt[1]+4), step1], False, 0.5),
        # Main indoor 1 -> 2 -> 3 -> 4 (Non-Schengen E/F)
        pts_to_path([step1, step2, step3, step4], False, 0.5),
        # Indoor branch 3 -> Pier D (Schengen) & 2 -> Pier B/C
        pts_to_path([step3, pier_d_pt], False, 0.5),
        pts_to_path([step2, proj(52.30750, 4.76390), pier_c_pt], False, 0.5),
        # Cargo / BCP access pedestrian dots from Cargo Road drop-off
        pts_to_path([cargo_road_pt, cargo_ent], False, 0.5),
        pts_to_path([cargo_road_pt, bcp_ent], False, 0.5),
    ]

    # Direct beveled badges (real modes!)
    badges = [
        beveled_badge(ns_station[0] - 155, ns_station[1] + 82, "Train · NS Schiphol", "#a78bfa", ns_station[0], ns_station[1]),
        beveled_badge(bus_taxi_pt[0] - 150, bus_taxi_pt[1] - 12, "Bus / Taxi", "#5cc8ff", bus_taxi_pt[0], bus_taxi_pt[1]),
        beveled_badge(cargo_road_pt[0] - 145, cargo_road_pt[1] - 15, "Cargo · Taxi / Van", "#5cc8ff", cargo_road_pt[0], cargo_road_pt[1]),
    ]

    # Architectural pier labels (clean, non-overlapping)
    lbls = [
        (proj(52.3125, 4.7618), "PIER F"),
        (proj(52.3119, 4.7672), "PIER E"),
        (proj(52.3117, 4.7568), "PIER G"),
        (proj(52.3103, 4.7547), "PIER H/M"),
        (proj(52.3086, 4.7697), "PIER D"),
        (proj(52.3057, 4.7664), "PIER C"),
        (proj(52.3041, 4.7626), "PIER B"),
    ]
    lbl_svg = "".join(f'<text class="bp-arch-lbl" x="{p[0]:.1f}" y="{p[1]:.1f}" text-anchor="middle">{txt}</text>' for p, txt in lbls)

    relief_pt = proj(52.3091, 4.7609)  # Before-security pet relief outside Schiphol Plaza

    svg = (
        f'<svg class="bp-svg pcc2-osm-svg" viewBox="0 0 {int(W)} {int(H)}" role="img" aria-label="Amsterdam Airport Schiphol (AMS) GPS map">'
        f'<rect class="bp-bg" width="{int(W)}" height="{int(H)}" fill="#082047"/>'
        f'{grid_svg()}'
        f'<g class="bp-apron">{"".join(f'<path d="{p}"/>' for p in aprons)}</g>'
        f'<g class="bp-taxi">{"".join(f'<path d="{p}"/>' for p in taxis)}</g>'
        f'<g class="bp-runway">{"".join(f'<path class="rw-edge" d="{p}"/><path class="rw-mid" d="{p}"/>' for p in runways)}</g>'
        f'<g class="bp-bldg">{"".join(f'<path d="{p}"/>' for p in bldgs)}</g>'
        f'<g class="bp-road-min">{"".join(f'<path d="{p}"/>' for p in roads_min)}</g>'
        f'<g class="bp-road-maj">{"".join(f'<path d="{p}"/>' for p in roads_maj)}</g>'
        f'<g class="bp-rail-casing">{"".join(f'<path d="{p}"/>' for p in rails)}</g>'
        f'<g class="bp-rail">{"".join(f'<path d="{p}"/>' for p in rails)}</g>'
        f'<g class="bp-term">{"".join(f'<path d="{p}"/>' for p in term_paths)}</g>'
        f'<g class="bp-cargo-box">{"".join(f'<path d="{p}"/>' for p in cargo_paths)}</g>'
        f'<g class="bp-bcp-box">{"".join(f'<path d="{p}"/>' for p in bcp_paths)}</g>'
        f'{route_svg(ped_paths)}'
        f'{lbl_svg}'
        f'{relief_pin_svg(relief_pt[0], relief_pt[1], "P")}'
        f'{step_pin(step1[0], step1[1], "1")}'
        f'{step_pin(step2[0], step2[1], "2")}'
        f'{step_pin(step3[0], step3[1], "3")}'
        f'{step_pin(step4[0], step4[1], "4")}'
        f'{"".join(badges)}'
        f'{compass_rose(74, 74, 0.0)}'
        f'<text x="1584" y="986" text-anchor="end" fill="#a8ccff" opacity="0.65" font-family="Inter,sans-serif" font-size="11">Map data © OpenStreetMap contributors (ODbL)</text>'
        f'</svg>'
    )

    # Interactive bp-chip positions (% of 1600x1000)
    def pct(pt): return (round(pt[0] / W * 100, 1), round(pt[1] / H * 100, 1))
    chips = {
        ("k-term", 0): pct(proj(52.3111, 4.7595)),   # Schiphol Plaza
        ("k-term", 1): pct(proj(52.3128, 4.7662)),   # Piers E/F/G · Non-Sch.
        ("k-term", 2): pct(proj(52.3065, 4.7695)),   # Piers B/C/D · Schengen
        ("k-rail", 0): pct(proj(52.3065, 4.7555)),   # NS Rail Station
        ("k-bcp",  0): pct(proj(52.3046, 4.7556)),   # NVWA · BCP / Customs
        ("k-cargo",0): pct(proj(52.3012, 4.7525)),   # KLM Animal Hotel
    }
    return svg, chips


# ==============================================================================
# 2. LHR — London Heathrow Airport
# ==============================================================================
def build_lhr():
    nodes, ways, rels = load_osm("LHR")
    # Center tightly on T5A/B/C, T2, T3, T4, Cargo Area & HARC
    proj = make_projector(lat0=51.4666, lon0=-0.4648, rot_deg=0.0, scale_px_per_m=0.335)

    def way_pts(wid):
        w = ways.get(wid)
        if not w: return []
        return [proj(nodes[nid]["lat"], nodes[nid]["lon"]) for nid in w.get("nodes", []) if nid in nodes]

    T5_WAYS = [23479811, 23479729, 23479613, 23231957]
    T2_WAYS = [133146402, 294572024]
    T3_WAYS = [151749316, 42432280, 151628009, 151628006]
    T4_WAYS = [151625568]
    CARGO_WAYS = [37977424, 105498713, 713095409, 151628007, 44379420, 105499842, 105499843, 162964041, 44379421, 44379422, 44379431, 706381319, 706381320]
    HARC_WAYS = [220474267]
    SKIP = set(T5_WAYS + T2_WAYS + T3_WAYS + T4_WAYS + CARGO_WAYS + HARC_WAYS + [294570445, 28712994, 1372773206])

    aprons, taxis, runways, bldgs, roads_maj, roads_min, rails, metros = [], [], [], [], [], [], [], []
    for wid, w in ways.items():
        t = w.get("tags", {})
        pts = way_pts(wid)
        if len(pts) < 2 or not in_view(pts, 140):
            continue
        aw = t.get("aeroway", "")
        hw = t.get("highway", "")
        rw = t.get("railway", "")
        if aw == "apron":
            p = pts_to_path(pts, True, 2.5)
            if p: aprons.append(p)
        elif aw == "taxiway":
            p = pts_to_path(pts, False, 2.5)
            if p: taxis.append(p)
        elif aw == "runway":
            p = pts_to_path(pts, False, 2.5)
            if p: runways.append(p)
        elif rw == "subway":
            p = pts_to_path(pts, False, 1.5)
            if p: metros.append(p)
        elif rw in ("rail", "monorail"):
            p = pts_to_path(pts, False, 1.5)
            if p: rails.append(p)
        elif hw in ("motorway", "trunk", "primary", "secondary", "motorway_link", "trunk_link", "primary_link"):
            p = pts_to_path(pts, False, 1.8)
            if p: roads_maj.append(p)
        elif hw in ("tertiary", "unclassified", "secondary_link"):
            p = pts_to_path(pts, False, 2.0)
            if p: roads_min.append(p)
        elif t.get("building") and wid not in SKIP and len(pts) >= 4:
            if poly_area(pts) >= 55:
                p = pts_to_path(pts, True, 1.6)
                if p: bldgs.append(p)

    # Ensure T5 Transit APM (5A <-> 5B <-> 5C) is crisp and clearly visible
    t5_apm = pts_to_path([proj(51.4710, -0.4860), proj(51.4710, -0.4813), proj(51.4710, -0.4761)], False, 0.5)
    rails.append(t5_apm)

    def group_term(term_key, wids):
        ps = [pts_to_path(way_pts(i), True, 1.2) for i in wids if len(way_pts(i)) >= 3]
        return f'<g class="bp-term" data-term="{term_key}">{"".join(f'<path d="{p}"/>' for p in ps if p)}</g>'

    t5_svg = group_term("t5", T5_WAYS)
    t3_svg = group_term("t3", T3_WAYS)
    t2_svg = group_term("t2", T2_WAYS)
    t4_svg = group_term("t4", T4_WAYS)
    cargo_svg = f'<g class="bp-sky" data-term="cargo">{"".join(f'<path d="{pts_to_path(way_pts(i), True, 1.2)}"/>' for i in CARGO_WAYS if len(way_pts(i)) >= 3)}</g>'
    harc_svg = f'<g class="bp-bcp-box bp-harc" data-term="harc">{"".join(f'<path d="{pts_to_path(way_pts(i), True, 1.0)}"/>' for i in HARC_WAYS if len(way_pts(i)) >= 3)}</g>'

    # Key GPS stations & terminal access points (ALL-TERMINALS RULE!)
    # Central Terminal Area (T2 & T3)
    cta_station = proj(51.47134, -0.45248)   # Heathrow T2/3 Tube + Rail
    cta_road = proj(51.47280, -0.45200)      # Central Bus Station / Taxi forecourt
    # Main 1-2-3-4 inside Terminal 2 (Queen's Terminal)
    step1 = proj(51.47065, -0.45110)         # 1 · Arrival (T2 Forecourt / Station link)
    step2 = proj(51.46990, -0.44980)         # 2 · Terminal (T2 Check-in)
    step3 = proj(51.46970, -0.44800)         # 3 · Security
    step4 = proj(51.46965, -0.44520)         # 4 · Boarding (T2B Satellite)
    # T3 entrance from CTA station & road
    t3_ent = proj(51.47120, -0.45620)
    t3_gates = proj(51.46980, -0.45780)
    # Terminal 5 (A/B/C)
    t5_station = proj(51.47222, -0.48773)    # Heathrow T5 Tube + Elizabeth/HEx
    t5_road = proj(51.47300, -0.49020)       # T5 Bus / Taxi forecourt
    t5_ent = proj(51.47140, -0.48720)
    t5_inner = proj(51.47100, -0.48480)
    # Terminal 4
    t4_station = proj(51.45909, -0.44600)    # Heathrow T4 Tube + Elizabeth
    t4_road = proj(51.45810, -0.44520)       # T4 Bus / Taxi forecourt
    t4_ent = proj(51.45985, -0.44650)
    t4_inner = proj(51.46060, -0.44720)
    # HARC & Cargo road access
    harc_pt = proj(51.45611, -0.45597)
    harc_road = proj(51.45580, -0.45430)

    ped_paths = [
        # T2 main journey: CTA Station & Road -> 1 -> 2 -> 3 -> 4
        pts_to_path([cta_station, step1], False, 0.5),
        pts_to_path([cta_road, cta_station], False, 0.5),
        pts_to_path([step1, step2, step3, step4], False, 0.5),
        # T3 pedestrian path from CTA Station -> T3 Entrance -> Gates
        pts_to_path([cta_station, t3_ent, t3_gates], False, 0.5),
        # T5 pedestrian path from T5 Road & Station -> T5A Entrance -> Concourse
        pts_to_path([t5_road, t5_station, t5_ent, t5_inner], False, 0.5),
        # T4 pedestrian path from T4 Road & Station -> T4 Entrance -> Concourse
        pts_to_path([t4_road, t4_station, t4_ent, t4_inner], False, 0.5),
        # HARC pedestrian access from Beacon Road drop-off
        pts_to_path([harc_road, harc_pt], False, 0.5),
    ]

    badges = [
        # T5 accesses
        beveled_badge(t5_station[0] - 92, t5_station[1] - 78, "M · Piccadilly (T5)", "#e05a47", t5_station[0], t5_station[1]),
        beveled_badge(t5_station[0] + 118, t5_station[1] - 78, "Rail · Eliz. / HEx", "#a78bfa", t5_station[0]+6, t5_station[1]),
        beveled_badge(t5_road[0] - 72, t5_road[1] + 55, "Bus / Taxi (T5)", "#5cc8ff", t5_road[0], t5_road[1]),
        # T2/3 Central Terminal Area accesses
        beveled_badge(cta_station[0] + 40, cta_station[1] - 115, "M · Piccadilly (T2/3)", "#e05a47", cta_station[0], cta_station[1]),
        beveled_badge(cta_station[0] + 225, cta_station[1] - 72, "Rail · Eliz. / HEx", "#a78bfa", cta_station[0]+10, cta_station[1]),
        beveled_badge(cta_road[0] - 130, cta_road[1] - 72, "Bus / Taxi (T2/3)", "#5cc8ff", cta_road[0], cta_road[1]),
        # T4 accesses
        beveled_badge(t4_station[0] + 115, t4_station[1] + 25, "M · Piccadilly (T4)", "#e05a47", t4_station[0], t4_station[1]),
        beveled_badge(t4_station[0] + 115, t4_station[1] + 68, "Rail · Elizabeth (T4)", "#a78bfa", t4_station[0]+6, t4_station[1]+5),
        beveled_badge(t4_road[0] - 115, t4_road[1] + 18, "Bus / Taxi (T4)", "#5cc8ff", t4_road[0], t4_road[1]),
        # HARC road drop-off
        beveled_badge(harc_road[0] + 105, harc_road[1] + 22, "Beacon Rd · Van/Taxi", "#5cc8ff", harc_road[0], harc_road[1]),
    ]

    lbls = [
        (proj(51.4712, -0.4875), "T5A"),
        (proj(51.4712, -0.4813), "T5B"),
        (proj(51.4712, -0.4761), "T5C"),
        (proj(51.4718, -0.4576), "T3"),
        (proj(51.4694, -0.4508), "T2A"),
        (proj(51.4695, -0.4438), "T2B"),
        (proj(51.4605, -0.4468), "T4"),
        (proj(51.4585, -0.4655), "CARGO"),
    ]
    lbl_svg = "".join(f'<text class="bp-arch-lbl" x="{p[0]:.1f}" y="{p[1]:.1f}" text-anchor="middle">{txt}</text>' for p, txt in lbls)

    svg = (
        f'<svg class="lhr-bp pcc2-osm-svg" viewBox="0 0 {int(W)} {int(H)}" role="img" aria-label="London Heathrow Airport (LHR) GPS map">'
        f'<rect class="bp-bg" width="{int(W)}" height="{int(H)}" fill="#082047"/>'
        f'{grid_svg()}'
        f'<g class="bp-apron">{"".join(f'<path d="{p}"/>' for p in aprons)}</g>'
        f'<g class="bp-taxi">{"".join(f'<path d="{p}"/>' for p in taxis)}</g>'
        f'<g class="bp-runway">{"".join(f'<path class="rw-edge" d="{p}"/><path class="rw-mid" d="{p}"/>' for p in runways)}</g>'
        f'<g class="bp-bldg">{"".join(f'<path d="{p}"/>' for p in bldgs)}</g>'
        f'<g class="bp-road-min">{"".join(f'<path d="{p}"/>' for p in roads_min)}</g>'
        f'<g class="bp-road-maj">{"".join(f'<path d="{p}"/>' for p in roads_maj)}</g>'
        f'<g class="bp-rail-casing">{"".join(f'<path d="{p}"/>' for p in rails)}</g>'
        f'<g class="bp-rail">{"".join(f'<path d="{p}"/>' for p in rails)}</g>'
        f'<g class="bp-metro-casing">{"".join(f'<path d="{p}"/>' for p in metros)}</g>'
        f'<g class="bp-metro">{"".join(f'<path d="{p}"/>' for p in metros)}</g>'
        f'<g class="bp-metro-ticks">{"".join(f'<path d="{p}"/>' for p in metros)}</g>'
        f'{t5_svg}{t3_svg}{t2_svg}{t4_svg}{cargo_svg}{harc_svg}'
        f'{route_svg(ped_paths)}'
        f'{lbl_svg}'
        f'{step_pin(step1[0], step1[1], "1")}'
        f'{step_pin(step2[0], step2[1], "2")}'
        f'{step_pin(step3[0], step3[1], "3")}'
        f'{step_pin(step4[0], step4[1], "4")}'
        f'{"".join(badges)}'
        f'{compass_rose(74, 74, 0.0)}'
        f'<text x="1584" y="986" text-anchor="end" fill="#a8ccff" opacity="0.65" font-family="Inter,sans-serif" font-size="11">Map data © OpenStreetMap contributors (ODbL)</text>'
        f'</svg>'
    )

    def pct(pt): return (round(pt[0] / W * 100, 1), round(pt[1] / H * 100, 1))
    chips = {
        "t5":     pct(proj(51.4668, -0.4820)),
        "t3":     pct(proj(51.4670, -0.4610)),
        "t2":     pct(proj(51.4670, -0.4430)),
        "cargo":  pct(proj(51.4622, -0.4680)),
        "harc":   pct(proj(51.4545, -0.4615)),
        "t4":     pct(proj(51.4632, -0.4445)),
        "relief": pct(proj(51.4693, -0.4535)),
    }
    return svg, chips


# ==============================================================================
# 3. ZRH — Zurich Airport
# ==============================================================================
def build_zrh():
    nodes, ways, _ = load_osm("ZRH")
    # Center tightly on Airside Center, Docks A & B/D, Midfield Dock E (Skymetro), SBB Station & Cargo/BLV
    proj = make_projector(lat0=47.4556, lon0=8.5608, rot_deg=0.0, scale_px_per_m=0.62)

    def way_pts(wid):
        w = ways.get(wid)
        if not w: return []
        return [proj(nodes[nid]["lat"], nodes[nid]["lon"]) for nid in w.get("nodes", []) if nid in nodes]

    TERM_IDS = {
        4684660, 10676878, 29492352, 29492353,  # Airside Center, Dock E, Dock A, Dock B/D
        159512312, 634617986, 927813296,        # Terminal 1, Terminal 2, Security Building
        44000065, 44000076, 44351977, 239912294, 665330840, 665330841, 924402828,
        927823406, 927823797, 929648468, 974071184, 974071185, 974071186, 974071187,
    }
    CARGO_IDS = {843109719, 259160512}  # Frachthalle Ost, Speditionshalle
    BCP_IDS = {1135189298}              # Fracht West / BLV-OSAV Border Vet Service
    SKIP = TERM_IDS | CARGO_IDS | BCP_IDS

    aprons, taxis, runways, bldgs, roads_maj, roads_min, rails, trams = [], [], [], [], [], [], [], []
    for wid, w in ways.items():
        t = w.get("tags", {})
        pts = way_pts(wid)
        if len(pts) < 2 or not in_view(pts, 140):
            continue
        aw = t.get("aeroway", "")
        hw = t.get("highway", "")
        rw = t.get("railway", "")
        if aw == "apron":
            p = pts_to_path(pts, True, 2.0)
            if p: aprons.append(p)
        elif aw == "taxiway":
            p = pts_to_path(pts, False, 2.0)
            if p: taxis.append(p)
        elif aw == "runway":
            p = pts_to_path(pts, False, 2.0)
            if p: runways.append(p)
        elif rw in ("rail", "funicular"):
            p = pts_to_path(pts, False, 1.5)
            if p: rails.append(p)
        elif rw == "tram":
            p = pts_to_path(pts, False, 1.5)
            if p: trams.append(p)
        elif hw in ("motorway", "trunk", "primary", "secondary", "motorway_link", "trunk_link", "primary_link"):
            p = pts_to_path(pts, False, 1.5)
            if p: roads_maj.append(p)
        elif hw in ("tertiary", "unclassified", "secondary_link", "service"):
            p = pts_to_path(pts, False, 1.8)
            if p: roads_min.append(p)
        elif t.get("building") and wid not in SKIP and len(pts) >= 4:
            if poly_area(pts) >= 55:
                p = pts_to_path(pts, True, 1.4)
                if p: bldgs.append(p)

    # Real OSM Skymetro funicular ways are already in rails

    term_paths = [pts_to_path(way_pts(i), True, 1.0) for i in sorted(TERM_IDS) if len(way_pts(i)) >= 3]
    cargo_paths = [pts_to_path(way_pts(i), True, 1.0) for i in sorted(CARGO_IDS) if len(way_pts(i)) >= 3]
    bcp_paths = [pts_to_path(way_pts(i), True, 1.0) for i in sorted(BCP_IDS) if len(way_pts(i)) >= 3]

    # Key GPS points
    sbb_pt = proj(47.45010, 8.56190)         # Bahnhof Zürich Flughafen (SBB Rail)
    tram_pt = proj(47.45060, 8.56320)        # Glattalbahn Tram / Bus Terminal
    taxi_pt = proj(47.45147, 8.56198)        # Airport Taxi / Check-in 1-2 drop-off
    step1 = proj(47.45130, 8.56175)          # 1 · Arrival (Airport Center / Check-in)
    step2 = proj(47.45215, 8.56195)          # 2 · Terminal (Check-in 1 & 2)
    step3 = proj(47.45225, 8.56130)          # 3 · Security (Sicherheitskontrolle)
    step4 = proj(47.45368, 8.55930)          # 4 · Boarding (Inside Dock A)
    dock_b_pt = proj(47.45130, 8.55920)      # Branch to Dock B/D
    dock_e_apm = proj(47.46116, 8.55505)     # Skymetro station at Dock E
    dock_e_north = proj(47.46148, 8.55220)   # Dock E west gates (inside Dock E)
    dock_e_south = proj(47.46088, 8.55720)   # Dock E east gates (inside Dock E)
    cargo_road = proj(47.45340, 8.56860)     # Frachtstrasse drop-off
    bcp_ent = proj(47.45395, 8.56775)        # Fracht West / BLV BVS
    cargo_ent = proj(47.45385, 8.56980)      # Frachthalle Ost

    ped_paths = [
        # SBB Station + Tram/Bus + Taxi -> 1 · Arrival
        pts_to_path([sbb_pt, step1], False, 0.5),
        pts_to_path([tram_pt, taxi_pt, step1], False, 0.5),
        # Indoor 1 -> 2 -> 3 -> 4 (Airside Center -> Dock A)
        pts_to_path([step1, step2, step3, proj(47.45250, 8.56080), step4], False, 0.5),
        # Indoor branch to Dock B/D
        pts_to_path([proj(47.45250, 8.56080), dock_b_pt], False, 0.5),
        # Dock E indoor pedestrian paths from Skymetro exit (ALL-TERMINALS RULE!)
        pts_to_path([dock_e_north, dock_e_apm, dock_e_south], False, 0.5),
        # Cargo & BLV BVS access from Frachtstrasse
        pts_to_path([cargo_road, bcp_ent], False, 0.5),
        pts_to_path([cargo_road, cargo_ent], False, 0.5),
    ]

    badges = [
        beveled_badge(sbb_pt[0] - 115, sbb_pt[1] + 55, "Train · SBB Station", "#a78bfa", sbb_pt[0], sbb_pt[1]),
        beveled_badge(tram_pt[0] + 135, tram_pt[1] + 38, "Tram / Bus", "#e05a47", tram_pt[0], tram_pt[1]),
        beveled_badge(taxi_pt[0] + 135, taxi_pt[1] - 28, "Taxi / Drop-off", "#5cc8ff", taxi_pt[0], taxi_pt[1]),
        beveled_badge(dock_e_apm[0] + 165, dock_e_apm[1] - 20, "APM · Skymetro (Dock E)", "#a78bfa", dock_e_apm[0], dock_e_apm[1]),
        beveled_badge(cargo_road[0] + 55, cargo_road[1] + 72, "Cargo · Van / Taxi", "#5cc8ff", cargo_road[0], cargo_road[1]),
    ]

    lbls = [
        (proj(47.4618, 8.5535), "DOCK E"),
        (proj(47.4543, 8.5586), "DOCK A"),
        (proj(47.4508, 8.5582), "DOCK B/D"),
        (proj(47.4526, 8.5608), "AIRSIDE"),
        (proj(47.4544, 8.5698), "CARGO"),
    ]
    lbl_svg = "".join(f'<text class="bp-arch-lbl" x="{p[0]:.1f}" y="{p[1]:.1f}" text-anchor="middle">{txt}</text>' for p, txt in lbls)

    relief_pt = proj(47.4510, 8.5628)  # Before-security pet relief outside Airport Center

    svg = (
        f'<svg class="bp-svg pcc2-osm-svg" viewBox="0 0 {int(W)} {int(H)}" role="img" aria-label="Zurich Airport (ZRH) GPS map">'
        f'<rect class="bp-bg" width="{int(W)}" height="{int(H)}" fill="#082047"/>'
        f'{grid_svg()}'
        f'<g class="bp-apron">{"".join(f'<path d="{p}"/>' for p in aprons)}</g>'
        f'<g class="bp-taxi">{"".join(f'<path d="{p}"/>' for p in taxis)}</g>'
        f'<g class="bp-runway">{"".join(f'<path class="rw-edge" d="{p}"/><path class="rw-mid" d="{p}"/>' for p in runways)}</g>'
        f'<g class="bp-bldg">{"".join(f'<path d="{p}"/>' for p in bldgs)}</g>'
        f'<g class="bp-road-min">{"".join(f'<path d="{p}"/>' for p in roads_min)}</g>'
        f'<g class="bp-road-maj">{"".join(f'<path d="{p}"/>' for p in roads_maj)}</g>'
        f'<g class="bp-rail-casing">{"".join(f'<path d="{p}"/>' for p in rails)}</g>'
        f'<g class="bp-rail">{"".join(f'<path d="{p}"/>' for p in rails)}</g>'
        f'<g class="bp-metro-casing">{"".join(f'<path d="{p}"/>' for p in trams)}</g>'
        f'<g class="bp-metro">{"".join(f'<path d="{p}"/>' for p in trams)}</g>'
        f'<g class="bp-metro-ticks">{"".join(f'<path d="{p}"/>' for p in trams)}</g>'
        f'<g class="bp-term">{"".join(f'<path d="{p}"/>' for p in term_paths)}</g>'
        f'<g class="bp-cargo-box">{"".join(f'<path d="{p}"/>' for p in cargo_paths)}</g>'
        f'<g class="bp-bcp-box">{"".join(f'<path d="{p}"/>' for p in bcp_paths)}</g>'
        f'{route_svg(ped_paths)}'
        f'{lbl_svg}'
        f'{relief_pin_svg(relief_pt[0], relief_pt[1], "P")}'
        f'{step_pin(step1[0], step1[1], "1")}'
        f'{step_pin(step2[0], step2[1], "2")}'
        f'{step_pin(step3[0], step3[1], "3")}'
        f'{step_pin(step4[0], step4[1], "4")}'
        f'{"".join(badges)}'
        f'{compass_rose(74, 74, 0.0)}'
        f'<text x="1584" y="986" text-anchor="end" fill="#a8ccff" opacity="0.65" font-family="Inter,sans-serif" font-size="11">Map data © OpenStreetMap contributors (ODbL)</text>'
        f'</svg>'
    )

    def pct(pt): return (round(pt[0] / W * 100, 1), round(pt[1] / H * 100, 1))
    chips = {
        ("k-bcp",  0): pct(proj(47.4568, 8.5665)),   # BLV / OSAV · BVS
        ("k-cargo",0): pct(proj(47.4554, 8.5738)),   # Freight West · Cargo
        ("k-rail", 0): pct(proj(47.4488, 8.5625)),   # SBB Station
        ("k-term", 0): pct(proj(47.4530, 8.5638)),   # Airside Center
        ("k-term", 1): pct(proj(47.4525, 8.5565)),   # Gates A & B/D
        ("k-term", 2): pct(proj(47.4602, 8.5515)),   # Dock E · Skymetro
    }
    return svg, chips


# ==============================================================================
# MULTILINGUAL LEGENDS (EN, FR, DE, ES, IT, JA, KO)
# ==============================================================================
LEGEND_I18N = {
    "en": {
        "road": "Road access (car / taxi / bus)",
        "metro_lhr": "Piccadilly Line (Underground)",
        "tram_zrh": "Glattalbahn Tram / Bus",
        "rail_ams": "NS Rail (Schiphol Airport Station)",
        "rail_lhr": "Elizabeth Line / Heathrow Express / T5 APM",
        "rail_zrh": "SBB Rail & Skymetro APM (Dock E)",
        "route": "Pedestrian route 1 → 4",
        "term": "Terminals",
        "cargo": "Cargo",
        "bcp_ams": "Vet inspection (NVWA / BCP)",
        "bcp_lhr": "Animal Reception Centre (HARC / APHA)",
        "bcp_zrh": "Border Veterinary Service (BLV / OSAV)",
        "relief_p": "Pet relief area (verify airside/landside)",
        "relief_q": "Pet relief: verify on site (6 post-security)",
    },
    "fr": {
        "road": "Accès route (voiture / taxi / bus)",
        "metro_lhr": "Métro Piccadilly Line",
        "tram_zrh": "Tram Glattalbahn / Bus",
        "rail_ams": "Train NS (gare Schiphol Airport)",
        "rail_lhr": "Elizabeth Line / Heathrow Express / APM T5",
        "rail_zrh": "Train CFF (SBB) & Skymetro APM (Dock E)",
        "route": "Chemin piéton 1 → 4",
        "term": "Terminaux",
        "cargo": "Fret",
        "bcp_ams": "Contrôle vétérinaire (NVWA / BCP)",
        "bcp_lhr": "Contrôle animalier (HARC / APHA)",
        "bcp_zrh": "Service vétérinaire de frontière (OSAV / BLV)",
        "relief_p": "Aire canine (vérifier côté ville/piste)",
        "relief_q": "Aire canine : vérifier sur place (6 après contrôle)",
    },
    "de": {
        "road": "Straßenzugang (Auto / Taxi / Bus)",
        "metro_lhr": "U-Bahn Piccadilly Line",
        "tram_zrh": "Glattalbahn Tram / Bus",
        "rail_ams": "NS-Bahn (Bahnhof Schiphol Airport)",
        "rail_lhr": "Elizabeth Line / Heathrow Express / T5 APM",
        "rail_zrh": "SBB-Bahn & Skymetro APM (Dock E)",
        "route": "Fußweg 1 → 4",
        "term": "Terminals",
        "cargo": "Fracht",
        "bcp_ams": "Veterinärkontrolle (NVWA / BCP)",
        "bcp_lhr": "Tierempfangszentrum (HARC / APHA)",
        "bcp_zrh": "Grenztierärztlicher Dienst (BLV / OSAV)",
        "relief_p": "Tier-Auslauf (vor Ort prüfen)",
        "relief_q": "Tier-Auslauf: vor Ort prüfen (6 nach Kontrolle)",
    },
    "es": {
        "road": "Acceso por carretera (coche / taxi / bus)",
        "metro_lhr": "Metro Piccadilly Line",
        "tram_zrh": "Tranvía Glattalbahn / Bus",
        "rail_ams": "Tren NS (estación Schiphol Airport)",
        "rail_lhr": "Elizabeth Line / Heathrow Express / APM T5",
        "rail_zrh": "Tren SBB y Skymetro APM (Dock E)",
        "route": "Ruta peatonal 1 → 4",
        "term": "Terminales",
        "cargo": "Carga",
        "bcp_ams": "Control veterinario (NVWA / BCP)",
        "bcp_lhr": "Centro de recepción animal (HARC / APHA)",
        "bcp_zrh": "Servicio veterinario fronterizo (BLV / OSAV)",
        "relief_p": "Área de alivio (verificar in situ)",
        "relief_q": "Área de alivio: verificar in situ (6 post-seguridad)",
    },
    "it": {
        "road": "Accesso stradale (auto / taxi / bus)",
        "metro_lhr": "Metro Piccadilly Line",
        "tram_zrh": "Tram Glattalbahn / Bus",
        "rail_ams": "Treno NS (stazione Schiphol Airport)",
        "rail_lhr": "Elizabeth Line / Heathrow Express / APM T5",
        "rail_zrh": "Treno FFS (SBB) e Skymetro APM (Dock E)",
        "route": "Percorso pedonale 1 → 4",
        "term": "Terminal",
        "cargo": "Cargo",
        "bcp_ams": "Controllo veterinario (NVWA / BCP)",
        "bcp_lhr": "Centro accoglienza animali (HARC / APHA)",
        "bcp_zrh": "Servizio veterinario di confine (USAV / BLV)",
        "relief_p": "Area pet relief (verificare in loco)",
        "relief_q": "Area pet relief: verificare in loco (6 post-sicurezza)",
    },
    "ja": {
        "road": "道路アクセス（車・タクシー・バス）",
        "metro_lhr": "地下鉄ピカデリー線",
        "tram_zrh": "トラム（Glattalbahn）・バス",
        "rail_ams": "NS鉄道（スキポール空港駅）",
        "rail_lhr": "エリザベス線・ヒースローエクスプレス・T5 APM",
        "rail_zrh": "SBB鉄道・スカイメトロAPM（ドックE）",
        "route": "徒歩ルート 1 → 4",
        "term": "ターミナル",
        "cargo": "貨物",
        "bcp_ams": "動物検疫（NVWA / BCP）",
        "bcp_lhr": "動物検疫センター（HARC / APHA）",
        "bcp_zrh": "国境獣医検疫（BLV / OSAV）",
        "relief_p": "ペットトイレ（現地確認）",
        "relief_q": "ペットトイレ：現地確認（保安検査後6か所）",
    },
    "ko": {
        "road": "도로 접근 (자동차 / 택시 / 버스)",
        "metro_lhr": "지하철 피카딜리선 (Piccadilly Line)",
        "tram_zrh": "트램 / 버스",
        "rail_ams": "NS 철도 (스키폴 공항역)",
        "rail_lhr": "엘리자베스선 / 히드로 익스프레스 / T5 APM",
        "rail_zrh": "SBB 철도 및 스카이메트로 APM (Dock E)",
        "route": "도보 경로 1 → 4",
        "term": "터미널",
        "cargo": "화물",
        "bcp_ams": "동물검역 (NVWA / BCP)",
        "bcp_lhr": "동물검역센터 (HARC / APHA)",
        "bcp_zrh": "국경 수의검역 (BLV / OSAV)",
        "relief_p": "반려동물 배변 공간 (현장 확인)",
        "relief_q": "반려동물 배변 공간: 현장 확인 (보안구역 내 6곳)",
    },
}

def make_legend_html(lang, airport):
    t = LEGEND_I18N.get(lang, LEGEND_I18N["en"])
    items = [f'<span><i class="bp-sw sw-road"></i>{t["road"]}</span>']
    if airport == "LHR":
        items.append(f'<span><i class="bp-sw sw-metro"></i>{t["metro_lhr"]}</span>')
        items.append(f'<span><i class="bp-sw sw-rail"></i>{t["rail_lhr"]}</span>')
    elif airport == "ZRH":
        items.append(f'<span><i class="bp-sw sw-metro"></i>{t["tram_zrh"]}</span>')
        items.append(f'<span><i class="bp-sw sw-rail"></i>{t["rail_zrh"]}</span>')
    else:  # AMS
        items.append(f'<span><i class="bp-sw sw-rail"></i>{t["rail_ams"]}</span>')
    items.extend([
        f'<span><i class="bp-sw sw-route-dots"></i>{t["route"]}</span>',
        f'<span><i class="bp-sw sw-term"></i>{t["term"]}</span>',
        f'<span><i class="bp-sw sw-cargo"></i>{t["cargo"]}</span>',
        f'<span><i class="bp-sw sw-bcp"></i>{t["bcp_" + airport.lower()]}</span>',
    ])
    if airport == "LHR":
        items.append(f'<span><i class="bp-sw sw-relief-q">?</i>{t["relief_q"]}</span>')
    else:
        items.append(f'<span><i class="bp-sw sw-relief-p">P</i>{t["relief_p"]}</span>')
    return f'<div class="bp-legend pcc2-osm-legend" aria-label="Map legend">{"".join(items)}</div>'


def patch_css():
    css_site = os.path.join(WT, "site/assets/css/pcc2-airport-map.css")
    css_stat = os.path.join(WT, "static/assets/css/pcc2-airport-map.css")
    css = open(css_site, "r", encoding="utf-8").read()
    rule = "main#main .lhr-mapwrap { aspect-ratio: 16/10; overflow: hidden; }\nmain#main .lhr-mapwrap svg.pcc2-osm-svg { width: 100%; height: 100%; }\n"
    if "main#main .lhr-mapwrap { aspect-ratio: 16/10" not in css:
        css = css.rstrip() + "\n" + rule
        open(css_site, "w", encoding="utf-8").write(css)
        shutil.copy2(css_site, css_stat)
        print("Patched pcc2-airport-map.css (lhr-mapwrap aspect-ratio) in site/ + static/")


def patch_bp_stage_pages(code, svg, chips, below_cls):
    langs = ["", "fr", "de", "es", "it", "ja"]
    count = 0
    for lg in langs:
        rel = f"airport/{code}/index.html" if not lg else f"{lg}/airport/{code}/index.html"
        p_site = os.path.join(WT, "site", rel)
        p_stat = os.path.join(WT, "static", rel)
        html = open(p_site, "r", encoding="utf-8").read()
        lang_key = lg or "en"

        html_new, n1 = re.subn(r'<svg class="bp-svg[^"]*"[\s\S]*?</svg>', lambda _: svg, html, count=1)
        assert n1 == 1, f"{code}/{lang_key}: svg replace failed"

        stage_m = re.search(rf'(<div class="bp-stage">[\s\S]*?</svg>)([\s\S]*?)(</div><div class="{below_cls}">)', html_new)
        assert stage_m, f"{code}/{lang_key}: stage match failed"
        old_btns = re.findall(r'<button type="button" class="bp-chip (k-[a-z]+)" data-target="([^"]+)" style="[^"]+">([^<]+)</button>', stage_m.group(2))
        assert len(old_btns) == len(chips), f"{code}/{lang_key}: expected {len(chips)} chips, got {len(old_btns)}"

        new_btns = []
        term_idx = 0
        for cls, tgt, txt in old_btns:
            key = (cls, term_idx if cls == "k-term" else 0)
            if cls == "k-term": term_idx += 1
            lx, ty = chips[key]
            new_btns.append(f'<button type="button" class="bp-chip {cls}" data-target="{tgt}" style="left:{lx:.1f}%;top:{ty:.1f}%">{txt}</button>')
        html_new = html_new[:stage_m.start(2)] + "".join(new_btns) + html_new[stage_m.end(2):]

        leg_html = make_legend_html(lang_key, code)
        html_new, n2 = re.subn(r'<div class="bp-legend[^"]*"[^>]*>[\s\S]*?</div>(?=<div class="bp-steps")', lambda _: leg_html, html_new, count=1)
        assert n2 == 1, f"{code}/{lang_key}: legend replace failed"

        html_new = re.sub(r'pcc2-airport-map\.css(\?v=[^"]*)?', 'pcc2-airport-map.css?v=20261224lot1', html_new)
        open(p_site, "w", encoding="utf-8").write(html_new)
        shutil.copy2(p_site, p_stat)
        count += 1
    print(f"Updated {count} {code} pages (site + static)")


def patch_lhr_pages(svg, chips):
    langs = ["", "fr", "de", "es", "it", "ja", "ko"]
    count = 0
    for lg in langs:
        rel = "airport/LHR/index.html" if not lg else f"{lg}/airport/LHR/index.html"
        p_site = os.path.join(WT, "site", rel)
        p_stat = os.path.join(WT, "static", rel)
        html = open(p_site, "r", encoding="utf-8").read()
        lang_key = lg or "en"

        html_new, n1 = re.subn(r'<svg class="lhr-bp[^"]*"[\s\S]*?</svg>', lambda _: svg, html, count=1)
        assert n1 == 1, f"LHR/{lang_key}: svg replace failed"

        ov_m = re.search(r'<div class="lhr-ov">[\s\S]*?</div>(?=</div><div class="lhr-below">)', html_new)
        assert ov_m, f"LHR/{lang_key}: lhr-ov match failed"
        old_ov = ov_m.group(0)
        chip_btns = re.findall(r'<button[^>]*class="(lhr-chip[^"]*)"[^>]*data-term="([^"]+)"[^>]*>([\s\S]*?)</button>', old_ov)
        relief_m = re.search(r'<button[^>]*class="lhr-pin lhr-pin-relief"[^>]*aria-label="([^"]+)"[^>]*>?</button>', old_ov)
        assert len(chip_btns) >= 6, f"LHR/{lang_key}: expected >=6 chips, got {len(chip_btns)}"

        new_ov = ['<div class="lhr-ov">']
        for cls, term, txt in chip_btns:
            if term not in chips: continue
            lx, ty = chips[term]
            new_ov.append(f'<button type="button" class="{cls}" data-term="{term}" aria-pressed="false" style="left:{lx}%;top:{ty}%">{txt}</button>')
        if relief_m:
            rx, ry = chips["relief"]
            new_ov.append(f'<button type="button" class="lhr-pin lhr-pin-relief" data-term="relief" aria-pressed="false" aria-label="{relief_m.group(1)}" style="left:{rx}%;top:{ry}%">?</button>')
        new_ov.append('</div>')
        html_new = html_new[:ov_m.start()] + "".join(new_ov) + html_new[ov_m.end():]

        leg_html = make_legend_html(lang_key, "LHR")
        html_new, n2 = re.subn(r'(?:<ol class="lhr-legend">[\s\S]*?</ol>|<div class="bp-legend pcc2-osm-legend"[^>]*>[\s\S]*?</div>)', lambda _: leg_html, html_new, count=1)
        assert n2 == 1, f"LHR/{lang_key}: legend replace failed"

        html_new = re.sub(r'pcc2-airport-map\.css(\?v=[^"]*)?', 'pcc2-airport-map.css?v=20261224lot1', html_new)
        open(p_site, "w", encoding="utf-8").write(html_new)
        shutil.copy2(p_site, p_stat)
        count += 1
    print(f"Updated {count} LHR pages (site + static)")


if __name__ == "__main__":
    ams_svg, ams_chips = build_ams()
    lhr_svg, lhr_chips = build_lhr()
    zrh_svg, zrh_chips = build_zrh()
    print(f"SVG sizes: AMS={len(ams_svg):,} chars, LHR={len(lhr_svg):,} chars, ZRH={len(zrh_svg):,} chars")
    patch_css()
    patch_bp_stage_pages("AMS", ams_svg, ams_chips, "ams-below")
    patch_lhr_pages(lhr_svg, lhr_chips)
    patch_bp_stage_pages("ZRH", zrh_svg, zrh_chips, "zrh-below")
