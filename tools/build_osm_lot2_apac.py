#!/usr/bin/env python3
"""
Build GPS-accurate OpenStreetMap (ODbL) SVG airport maps for Lot 2 — Asia-Pacific:
  - HND (Tokyo Haneda Airport) — 6 languages: en, fr, de, es, it, ja
  - ICN (Incheon International Airport) — 6 languages: en, fr, de, es, it, ja
  - KIX (Kansai International Airport) — 6 languages: en, fr, de, es, it, ja
  - NRT (Narita International Airport) — 6 languages: en, fr, de, es, it, ja

Follows /workspace/equipe/referentiel/CHARTE-PLANS-AEROPORTS-PCC2.md strictly.
"""
import json, math, os, re, shutil

WT = "/workspace/wt-pcc2-svg-lot2-apac-20261224"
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

def pts_to_path(pts, closed=False, eps=1.1):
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

def in_view(pts, margin=130):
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

def g_paths(cls, paths):
    return f'<g class="{cls}">' + "".join(f'<path d="{p}"/>' for p in paths if p) + '</g>'

def load_osm(code):
    d = json.load(open(os.path.join(CACHE, f"osm-{code.lower()}-raw.json")))
    nodes = {e["id"]: e for e in d["elements"] if e["type"] == "node"}
    ways = {e["id"]: e for e in d["elements"] if e["type"] == "way"}
    return nodes, ways

def extract_base_layers(nodes, ways, proj, skip_ids, metro_types=("subway",), rail_types=("rail", "monorail", "light_rail", "tram")):
    aprons, taxis, runways, bldgs, roads_maj, roads_min, rails, metros = [], [], [], [], [], [], [], []
    def way_pts(wid):
        w = ways.get(wid)
        if not w: return []
        return [proj(nodes[nid]["lat"], nodes[nid]["lon"]) for nid in w.get("nodes", []) if nid in nodes]
    for wid, w in ways.items():
        t = w.get("tags", {})
        pts = way_pts(wid)
        if len(pts) < 2 or not in_view(pts, 140):
            continue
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
        elif rw in metro_types:
            p = pts_to_path(pts, False, 1.5)
            if p: metros.append(p)
        elif rw in rail_types:
            p = pts_to_path(pts, False, 1.5)
            if p: rails.append(p)
        elif hw in ("motorway", "trunk", "primary", "secondary", "motorway_link", "trunk_link", "primary_link"):
            p = pts_to_path(pts, False, 1.6)
            if p: roads_maj.append(p)
        elif hw in ("tertiary", "unclassified", "secondary_link"):
            p = pts_to_path(pts, False, 1.8)
            if p: roads_min.append(p)
        elif t.get("building") and wid not in skip_ids and len(pts) >= 4:
            if poly_area(pts) >= 55:
                p = pts_to_path(pts, True, 1.5)
                if p: bldgs.append(p)
    return aprons, taxis, runways, bldgs, roads_maj, roads_min, rails, metros, way_pts

def assemble_svg(code, aria_label, rot_deg, aprons, taxis, runways, bldgs, roads_maj, roads_min, rails, metros, shuttles, term_paths, cargo_paths, bcp_paths, ped_paths, lbls, pins, badges, relief_pins):
    rw_svg = "".join(f'<path class="rw-edge" d="{p}"/><path class="rw-mid" d="{p}"/>' for p in runways)
    lbl_svg = "".join(f'<text class="bp-arch-lbl" x="{p[0]:.1f}" y="{p[1]:.1f}" text-anchor="middle">{txt}</text>' for p, txt in lbls)
    return (
        f'<svg class="pm-svg v2-svg pcc2-osm-svg" viewBox="0 0 {int(W)} {int(H)}" role="img" aria-labelledby="pm-t-{code} pm-d-{code}"><title id="pm-t-{code}">{aria_label}</title><desc id="pm-d-{code}">GPS-projected OpenStreetMap airport pet travel map for {code}</desc>'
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
        f'{g_paths("bp-cargo-box", cargo_paths)}'
        f'{g_paths("bp-bcp-box", bcp_paths)}'
        f'{route_svg(ped_paths)}'
        f'{lbl_svg}'
        f'{"".join(relief_pins)}'
        f'{"".join(pins)}'
        f'{"".join(badges)}'
        f'{compass_rose(74, 74, rot_deg)}'
        f'<text x="1584" y="986" text-anchor="end" fill="#a8ccff" opacity="0.65" font-family="Inter,sans-serif" font-size="11">Map data © OpenStreetMap contributors (ODbL)</text>'
        f'</svg>'
    )


# ==============================================================================
# 1. HND — Tokyo Haneda Airport (T1, T2, T3 + Monorail + Keikyu + Shuttle)
# ==============================================================================
def build_hnd():
    nodes, ways = load_osm("HND")
    proj = make_projector(lat0=35.5495, lon0=139.7795, rot_deg=0.0, scale_px_per_m=0.45)
    TERM_IDS = [500688113, 152955032, 82592609, 1435251058]  # T1, T2, T3, T2 Intl deck
    CARGO_IDS = [173542069, 171139300]
    BCP_IDS = []  # Animal Quarantine Service (AQS) is inside T3 2F Arrivals
    SKIP = set(TERM_IDS + CARGO_IDS + [1372696099])

    aprons, taxis, runways, bldgs, roads_maj, roads_min, rails, metros, way_pts = extract_base_layers(
        nodes, ways, proj, SKIP, metro_types=("monorail",), rail_types=("rail",)
    )
    # Inter-terminal free shuttle bus route connecting T3 <-> T1 <-> T2
    shuttles = [
        pts_to_path([proj(35.5450, 139.7685), proj(35.5488, 139.7760), proj(35.5495, 139.7848), proj(35.5508, 139.7883)], False, 0.5)
    ]
    term_paths = [pts_to_path(way_pts(i), True, 1.0) for i in TERM_IDS if len(way_pts(i)) >= 3]
    cargo_paths = [pts_to_path(way_pts(i), True, 1.0) for i in CARGO_IDS if len(way_pts(i)) >= 3]

    # Key GPS points (ALL 3 TERMINALS!)
    # T3 (International — main 1-2-3-4 pet journey + AQS)
    t3_rail = proj(35.54389, 139.76865)   # Monorail & Keikyu T3 Station
    t3_road = proj(35.54501, 139.76704)   # T3 Bus / Taxi forecourt
    s1 = proj(35.54510, 139.76840)        # 1 · Arrival (T3 Station / Curbside)
    s2 = proj(35.54595, 139.76885)        # 2 · Terminal (T3 Check-in / AQS)
    s3 = proj(35.54665, 139.76910)        # 3 · Security
    s4 = proj(35.54780, 139.76820)        # 4 · Boarding (T3 North Pier)
    # T1 (Domestic)
    t1_st = proj(35.54916, 139.78455)     # T1 Monorail / Keikyu / Shuttle
    t1_in = proj(35.54919, 139.78312)     # T1 Concourse
    # T2 (Domestic & International)
    t2_st = proj(35.55082, 139.78827)     # T2 Monorail / Keikyu / Shuttle
    t2_in = proj(35.55020, 139.78970)     # T2 Concourse

    ped_paths = [
        pts_to_path([t3_rail, s1], False, 0.5),
        pts_to_path([t3_road, s1], False, 0.5),
        pts_to_path([s1, s2, s3, s4], False, 0.5),
        pts_to_path([t1_st, t1_in], False, 0.5),
        pts_to_path([t2_st, t2_in], False, 0.5),
    ]
    badges = [
        beveled_badge(t3_rail[0] + 65, t3_rail[1] + 58, "Monorail / Keikyu (T3)", "#e05a47", t3_rail[0], t3_rail[1]),
        beveled_badge(t3_road[0] - 105, t3_road[1] - 42, "Bus / Taxi / Shuttle (T3)", "#5cc8ff", t3_road[0], t3_road[1]),
        beveled_badge(t1_st[0] - 105, t1_st[1] + 108, "Monorail / Keikyu (T1)", "#a78bfa", t1_st[0], t1_st[1]),
        beveled_badge(t1_st[0] - 115, t1_st[1] - 118, "Bus / Taxi / Shuttle (T1)", "#5cc8ff", t1_in[0]+18, t1_in[1]-10),
        beveled_badge(t2_st[0] + 115, t2_st[1] - 95, "Monorail / Keikyu (T2)", "#a78bfa", t2_st[0], t2_st[1]),
        beveled_badge(t2_st[0] + 125, t2_st[1] + 105, "Bus / Taxi / Shuttle (T2)", "#5cc8ff", t2_in[0]-12, t2_in[1]+15),
    ]
    lbls = [
        (proj(35.5468, 139.7680), "TERMINAL 3 (INTL)"),
        (proj(35.5492, 139.7824), "TERMINAL 1"),
        (proj(35.5508, 139.7905), "TERMINAL 2"),
        (proj(35.5580, 139.7822), "CARGO"),
    ]
    pins = [step_pin(*s1, "1"), step_pin(*s2, "2"), step_pin(*s3, "3"), step_pin(*s4, "4")]
    relief_pins = [relief_pin_svg(*proj(35.5453, 139.7695), "?")]
    return assemble_svg("HND", "Tokyo Haneda Airport (HND) GPS map", 0.0, aprons, taxis, runways, bldgs, roads_maj, roads_min, rails, metros, shuttles, term_paths, cargo_paths, [], ped_paths, lbls, pins, badges, relief_pins)


# ==============================================================================
# 2. ICN — Incheon International Airport (T1, Concourse, T2 + AREX + Shuttle Train)
# ==============================================================================
def build_icn():
    nodes, ways = load_osm("ICN")
    # Rotate slightly so T1 -> Concourse -> T2 fits tightly in landscape 16:10
    proj = make_projector(lat0=37.4578, lon0=126.4433, rot_deg=48.0, scale_px_per_m=0.35)
    TERM_IDS = [294776921, 51479669, 222146406, 424584621, 1293569225, 669365557, 462025720]
    SKIP = set(TERM_IDS + [1547559604, 1547559889])

    aprons, taxis, runways, bldgs, roads_maj, roads_min, rails, metros, way_pts = extract_base_layers(
        nodes, ways, proj, SKIP, metro_types=("light_rail", "monorail"), rail_types=("rail",)
    )
    # Incheon Airport Shuttle Train APM (T1 <-> Concourse <-> T2)
    apm_line = pts_to_path([proj(37.44969, 126.45045), proj(37.45588, 126.44499), proj(37.46613, 126.43589)], False, 0.5)
    rails.append(apm_line)
    # Inter-terminal free shuttle bus (T1 <-> T2)
    shuttles = [
        pts_to_path([proj(37.44716, 126.45278), proj(37.4535, 126.4560), proj(37.4630, 126.4480), proj(37.46894, 126.43347)], False, 0.5)
    ]
    term_paths = [pts_to_path(way_pts(i), True, 1.2) for i in TERM_IDS if len(way_pts(i)) >= 3]

    # T1 (Main 1-2-3-4 + Pet Garden/Lounge + APQA)
    t1_arex = proj(37.44716, 126.45278)    # T1 Transportation Center (AREX / Bus / Taxi)
    s1 = proj(37.44820, 126.45190)         # 1 · Arrival (T1 Transportation Center)
    s2 = proj(37.44930, 126.45090)         # 2 · Terminal (T1 Check-in / APQA 3F)
    s3 = proj(37.45020, 126.45010)         # 3 · Security
    s4 = proj(37.45120, 126.44910)         # 4 · Boarding (T1 Gates)
    # Concourse (midfield via Shuttle Train)
    conc_apm = proj(37.45588, 126.44499)
    conc_l = proj(37.45380, 126.44230)
    conc_r = proj(37.45810, 126.44780)
    # T2 (AREX + Bus/Taxi + APQA 2F)
    t2_arex = proj(37.46894, 126.43347)    # T2 Transportation Center (AREX / Bus / Taxi)
    t2_in = proj(37.46730, 126.43490)
    t2_gates = proj(37.46580, 126.43620)

    ped_paths = [
        pts_to_path([t1_arex, s1, s2, s3, s4], False, 0.5),
        pts_to_path([conc_l, conc_apm, conc_r], False, 0.5),
        pts_to_path([t2_arex, t2_in, t2_gates], False, 0.5),
    ]
    badges = [
        beveled_badge(t1_arex[0] + 55, t1_arex[1] - 115, "AREX Rail (T1)", "#a78bfa", t1_arex[0], t1_arex[1]),
        beveled_badge(t1_arex[0] + 55, t1_arex[1] + 115, "Bus / Taxi / Shuttle (T1)", "#5cc8ff", t1_arex[0]+8, t1_arex[1]+8),
        beveled_badge(conc_apm[0], conc_apm[1] - 160, "APM · Shuttle Train (T1↔Conc↔T2)", "#a78bfa", conc_apm[0], conc_apm[1]),
        beveled_badge(t2_arex[0] - 55, t2_arex[1] - 115, "AREX Rail (T2)", "#a78bfa", t2_arex[0], t2_arex[1]),
        beveled_badge(t2_arex[0] - 55, t2_arex[1] + 115, "Bus / Taxi / Shuttle (T2)", "#5cc8ff", t2_arex[0]-8, t2_arex[1]+8),
    ]
    lbls = [
        (proj(37.4498, 126.4535), "TERMINAL 1"),
        (proj(37.4562, 126.4472), "CONCOURSE"),
        (proj(37.4665, 126.4330), "TERMINAL 2"),
    ]
    pins = [step_pin(*s1, "1"), step_pin(*s2, "2"), step_pin(*s3, "3"), step_pin(*s4, "4")]
    relief_pins = [relief_pin_svg(*proj(37.4468, 126.4514), "P")]  # T1 Pet Garden B1
    return assemble_svg("ICN", "Incheon International Airport (ICN) GPS map", 48.0, aprons, taxis, runways, bldgs, roads_maj, roads_min, rails, metros, shuttles, term_paths, [], [], ped_paths, lbls, pins, badges, relief_pins)


# ==============================================================================
# 3. KIX — Kansai International Airport (T1, Aeroplaza, T2 + JR/Nankai + Wing Shuttle)
# ==============================================================================
def build_kix():
    nodes, ways = load_osm("KIX")
    proj = make_projector(lat0=34.4358, lon0=135.2390, rot_deg=0.0, scale_px_per_m=0.58)
    TERM_IDS = [61818937, 491526306, 153634830, 185622234]  # T1, T2 Intl, Aeroplaza, T2 Dom
    SKIP = set(TERM_IDS)

    aprons, taxis, runways, bldgs, roads_maj, roads_min, rails, metros, way_pts = extract_base_layers(
        nodes, ways, proj, SKIP, metro_types=("subway",), rail_types=("rail", "tram")
    )
    # Free inter-terminal shuttle bus Aeroplaza <-> T2
    shuttles = [
        pts_to_path([proj(34.43668, 135.24262), proj(34.4385, 135.2390), proj(34.4392, 135.2350), proj(34.4380, 135.2323)], False, 0.5)
    ]
    term_paths = [pts_to_path(way_pts(i), True, 1.0) for i in TERM_IDS if len(way_pts(i)) >= 3]

    # T1 + Kansai Airport Station (JR / Nankai)
    kix_st = proj(34.43593, 135.24341)
    t1_road = proj(34.43480, 135.24380)
    s1 = proj(34.43530, 135.24395)       # 1 · Arrival (Station Bridge / Curbside)
    s2 = proj(34.43460, 135.24435)       # 2 · Terminal (T1 Check-in)
    s3 = proj(34.43405, 135.24465)       # 3 · Security
    s4 = proj(34.43310, 135.24350)       # 4 · Boarding (T1 Wing / Wing Shuttle)
    # T2 (Free Shuttle Bus + Taxi/Bus from Aeroplaza)
    t2_stop = proj(34.43800, 135.23230)
    t2_intl = proj(34.43867, 135.23236)
    t2_dom = proj(34.43708, 135.23089)

    ped_paths = [
        pts_to_path([kix_st, s1], False, 0.5),
        pts_to_path([t1_road, s1], False, 0.5),
        pts_to_path([s1, s2, s3, s4], False, 0.5),
        pts_to_path([t2_stop, t2_intl], False, 0.5),
        pts_to_path([t2_stop, t2_dom], False, 0.5),
    ]
    badges = [
        beveled_badge(kix_st[0] + 150, kix_st[1] - 58, "Train · JR / Nankai", "#a78bfa", kix_st[0], kix_st[1]),
        beveled_badge(t1_road[0] - 115, t1_road[1] + 55, "Bus / Taxi (T1)", "#5cc8ff", t1_road[0], t1_road[1]),
        beveled_badge(t2_stop[0] + 150, t2_stop[1] - 55, "Free Shuttle / Bus / Taxi (T2)", "#e05a47", t2_stop[0], t2_stop[1]),
    ]
    lbls = [
        (proj(34.4336, 135.2456), "TERMINAL 1"),
        (proj(34.4372, 135.2426), "AEROPLAZA"),
        (proj(34.4393, 135.2322), "TERMINAL 2"),
    ]
    pins = [step_pin(*s1, "1"), step_pin(*s2, "2"), step_pin(*s3, "3"), step_pin(*s4, "4")]
    relief_pins = [relief_pin_svg(*proj(34.4362, 135.2420), "?")]
    return assemble_svg("KIX", "Kansai International Airport (KIX) GPS map", 0.0, aprons, taxis, runways, bldgs, roads_maj, roads_min, rails, metros, shuttles, term_paths, [], [], ped_paths, lbls, pins, badges, relief_pins)


# ==============================================================================
# 4. NRT — Narita International Airport (T1, T2 + Satellite, T3 + JR/Keisei + Shuttle)
# ==============================================================================
def build_nrt():
    nodes, ways = load_osm("NRT")
    proj = make_projector(lat0=35.7712, lon0=140.3865, rot_deg=0.0, scale_px_per_m=0.38)
    TERM_IDS = [117802100, 22804129, 94054874, 239663217, 337493754, 354259288, 354259287]  # T1, T2, T2 Sat, T3
    CARGO_IDS = [171844492, 171850202]
    SKIP = set(TERM_IDS + CARGO_IDS + [937797654])

    aprons, taxis, runways, bldgs, roads_maj, roads_min, rails, metros, way_pts = extract_base_layers(
        nodes, ways, proj, SKIP, metro_types=("subway",), rail_types=("rail",)
    )
    # Free inter-terminal shuttle bus T1 <-> T2 <-> T3
    shuttles = [
        pts_to_path([proj(35.7654, 140.3860), proj(35.7695, 140.3866), proj(35.7732, 140.3872), proj(35.7780, 140.3862)], False, 0.5)
    ]
    term_paths = [pts_to_path(way_pts(i), True, 1.0) for i in TERM_IDS if len(way_pts(i)) >= 3]
    cargo_paths = [pts_to_path(way_pts(i), True, 1.0) for i in CARGO_IDS if len(way_pts(i)) >= 3]

    # T1 (Main 1-2-3-4 + JR/Keisei T1 Station + Bus/Taxi)
    t1_st = proj(35.76510, 140.38594)
    t1_road = proj(35.76460, 140.38720)
    s1 = proj(35.76455, 140.38590)       # 1 · Arrival (T1 Station / Curbside)
    s2 = proj(35.76385, 140.38570)       # 2 · Terminal (T1 Check-in)
    s3 = proj(35.76325, 140.38560)       # 3 · Security
    s4 = proj(35.76230, 140.38490)       # 4 · Boarding (T1 Wing)
    # T2 + T2 Satellite
    t2_st = proj(35.77326, 140.38735)
    t2_main = proj(35.77380, 140.38860)
    t2_sat = proj(35.77548, 140.39245)
    # T3 (LCC Terminal — Shuttle Bus + Walking access from T2)
    t3_stop = proj(35.77800, 140.38620)
    t3_in = proj(35.77900, 140.38535)

    ped_paths = [
        pts_to_path([t1_st, s1], False, 0.5),
        pts_to_path([t1_road, s1], False, 0.5),
        pts_to_path([s1, s2, s3, s4], False, 0.5),
        pts_to_path([t2_st, t2_main, t2_sat], False, 0.5),
        pts_to_path([t3_stop, t3_in], False, 0.5),
    ]
    badges = [
        beveled_badge(t1_st[0] - 155, t1_st[1] - 25, "Train · JR / Keisei (T1)", "#a78bfa", t1_st[0], t1_st[1]),
        beveled_badge(t1_road[0] + 150, t1_road[1] + 28, "Bus / Taxi / Shuttle (T1)", "#5cc8ff", t1_road[0], t1_road[1]),
        beveled_badge(t2_st[0] - 165, t2_st[1] + 22, "Train · JR / Keisei (T2)", "#a78bfa", t2_st[0], t2_st[1]),
        beveled_badge(t2_main[0] + 160, t2_main[1] + 55, "Bus / Taxi / Shuttle (T2)", "#5cc8ff", t2_main[0]-8, t2_main[1]+8),
        beveled_badge(t3_stop[0] - 155, t3_stop[1] - 25, "Shuttle / Bus / Walk (T3)", "#e05a47", t3_stop[0], t3_stop[1]),
    ]
    lbls = [
        (proj(35.7634, 140.3832), "TERMINAL 1"),
        (proj(35.7745, 140.3885), "TERMINAL 2"),
        (proj(35.7765, 140.3932), "T2 SATELLITE"),
        (proj(35.7805, 140.3865), "TERMINAL 3"),
        (proj(35.7732, 140.3775), "CARGO"),
    ]
    pins = [step_pin(*s1, "1"), step_pin(*s2, "2"), step_pin(*s3, "3"), step_pin(*s4, "4")]
    relief_pins = [relief_pin_svg(*proj(35.7640, 140.3870), "?")]
    return assemble_svg("NRT", "Narita International Airport (NRT) GPS map", 0.0, aprons, taxis, runways, bldgs, roads_maj, roads_min, rails, metros, shuttles, term_paths, cargo_paths, [], ped_paths, lbls, pins, badges, relief_pins)


# ==============================================================================
# MULTILINGUAL LEGENDS (EN, FR, DE, ES, IT, JA)
# ==============================================================================
LEGEND_I18N = {
    "en": {
        "road": "Road access (car / taxi / bus)",
        "rail_hnd": "Keikyu Line (Rail)",
        "metro_hnd": "Tokyo Monorail",
        "rail_icn": "AREX Rail & Shuttle Train APM",
        "rail_kix": "JR / Nankai Rail & Wing Shuttle",
        "rail_nrt": "JR / Keisei Rail (N'EX / Skyliner)",
        "shuttle": "Free inter-terminal shuttle",
        "route": "Pedestrian route 1 → 4",
        "term": "Terminals",
        "cargo": "Cargo",
        "relief_p": "Pet relief area (before security)",
        "relief_q": "Pet relief: verify on site",
    },
    "fr": {
        "road": "Accès route (voiture / taxi / bus)",
        "rail_hnd": "Train Keikyu Line",
        "metro_hnd": "Tokyo Monorail",
        "rail_icn": "Train AREX & Shuttle Train APM",
        "rail_kix": "Train JR / Nankai & Wing Shuttle",
        "rail_nrt": "Train JR / Keisei (N'EX / Skyliner)",
        "shuttle": "Navette gratuite inter-terminaux",
        "route": "Chemin piéton 1 → 4",
        "term": "Terminaux",
        "cargo": "Fret",
        "relief_p": "Aire canine (avant sécurité)",
        "relief_q": "Aire canine : vérifier sur place",
    },
    "de": {
        "road": "Straßenzugang (Auto / Taxi / Bus)",
        "rail_hnd": "Keikyu-Bahn",
        "metro_hnd": "Tokyo Monorail",
        "rail_icn": "AREX-Bahn & Shuttle Train APM",
        "rail_kix": "JR / Nankai-Bahn & Wing Shuttle",
        "rail_nrt": "JR / Keisei-Bahn (N'EX / Skyliner)",
        "shuttle": "Kostenloser Terminal-Shuttle",
        "route": "Fußweg 1 → 4",
        "term": "Terminals",
        "cargo": "Fracht",
        "relief_p": "Tier-Auslauf (vor Sicherheitskontrolle)",
        "relief_q": "Tier-Auslauf: vor Ort prüfen",
    },
    "es": {
        "road": "Acceso por carretera (coche / taxi / bus)",
        "rail_hnd": "Tren Keikyu Line",
        "metro_hnd": "Tokyo Monorail",
        "rail_icn": "Tren AREX y Shuttle Train APM",
        "rail_kix": "Tren JR / Nankai y Wing Shuttle",
        "rail_nrt": "Tren JR / Keisei (N'EX / Skyliner)",
        "shuttle": "Lanzadera gratuita entre terminales",
        "route": "Ruta peatonal 1 → 4",
        "term": "Terminales",
        "cargo": "Carga",
        "relief_p": "Área de alivio (antes de seguridad)",
        "relief_q": "Área de alivio: verificar in situ",
    },
    "it": {
        "road": "Accesso stradale (auto / taxi / bus)",
        "rail_hnd": "Treno Keikyu Line",
        "metro_hnd": "Tokyo Monorail",
        "rail_icn": "Treno AREX e Shuttle Train APM",
        "rail_kix": "Treno JR / Nankai e Wing Shuttle",
        "rail_nrt": "Treno JR / Keisei (N'EX / Skyliner)",
        "shuttle": "Navetta gratuita tra i terminal",
        "route": "Percorso pedonale 1 → 4",
        "term": "Terminal",
        "cargo": "Cargo",
        "relief_p": "Area pet relief (prima sicurezza)",
        "relief_q": "Area pet relief: verificare in loco",
    },
    "ja": {
        "road": "道路アクセス（車・タクシー・バス）",
        "rail_hnd": "京急空港線",
        "metro_hnd": "東京モノレール",
        "rail_icn": "空港鉄道AREX・シャトルトレインAPM",
        "rail_kix": "JR・南海電鉄・ウイングシャトル",
        "rail_nrt": "JR・京成電鉄（N'EX・スカイライナー）",
        "shuttle": "ターミナル間無料連絡バス",
        "route": "徒歩ルート 1 → 4",
        "term": "ターミナル",
        "cargo": "貨物",
        "relief_p": "ペットトイレ（保安検査前）",
        "relief_q": "ペットトイレ：現地確認",
    },
}

def make_legend_html(lang, code):
    t = LEGEND_I18N.get(lang, LEGEND_I18N["en"])
    items = [f'<span><i class="bp-sw sw-road"></i>{t["road"]}</span>']
    if code == "HND":
        items.append(f'<span><i class="bp-sw sw-metro"></i>{t["metro_hnd"]}</span>')
    items.append(f'<span><i class="bp-sw sw-rail"></i>{t["rail_" + code.lower()]}</span>')
    items.append(f'<span><i class="bp-sw sw-shuttle"></i>{t["shuttle"]}</span>')
    items.append(f'<span><i class="bp-sw sw-route-dots"></i>{t["route"]}</span>')
    items.append(f'<span><i class="bp-sw sw-term"></i>{t["term"]}</span>')
    if code in ("HND", "NRT"):
        items.append(f'<span><i class="bp-sw sw-cargo"></i>{t["cargo"]}</span>')
    if code == "ICN":
        items.append(f'<span><i class="bp-sw sw-relief-p">P</i>{t["relief_p"]}</span>')
    else:
        items.append(f'<span><i class="bp-sw sw-relief-q">?</i>{t["relief_q"]}</span>')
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
        print("Patched pcc2-airport-map.css (petmap-v2 OSM landscape rules) in site/ + static/")


def patch_v2_airport(code, svg):
    langs = ["", "fr", "de", "es", "it", "ja"]
    count = 0
    for lg in langs:
        rel = f"airport/{code}/index.html" if not lg else f"{lg}/airport/{code}/index.html"
        p_site = os.path.join(WT, "site", rel)
        p_stat = os.path.join(WT, "static", rel)
        html = open(p_site, "r", encoding="utf-8").read()
        lang_key = lg or "en"

        # Add pcc2-osm-v2 class on petmap-v2 section
        if 'petmap-v2 pcc2-osm-v2' not in html:
            html, nc = re.subn(r'class="([^"]*\bpetmap-v2\b)([^"]*)"', r'class="\1 pcc2-osm-v2\2"', html, count=1)
            assert nc == 1, f"{code}/{lang_key}: petmap-v2 class not found"

        # Replace pm-svg v2-svg
        html, n1 = re.subn(r'<svg[^>]*class="pm-svg[^"]*"[\s\S]*?</svg>', lambda _: svg, html, count=1)
        assert n1 == 1, f"{code}/{lang_key}: pm-svg replace failed"

        # Insert or replace multilingual OSM legend right after </div> of pm-frame v2-frame (before v2-side-col)
        leg_html = make_legend_html(lang_key, code)
        if 'class="bp-legend pcc2-osm-legend"' in html:
            html, n2 = re.subn(r'<div class="bp-legend pcc2-osm-legend"[^>]*>[\s\S]*?</div>', lambda _: leg_html, html, count=1)
            assert n2 == 1
        else:
            html, n2 = re.subn(r'(</div>)(<div class="v2-side-col">)', lambda m: m.group(1) + leg_html + m.group(2), html, count=1)
            assert n2 == 1, f"{code}/{lang_key}: legend insert before v2-side-col failed"

        html = re.sub(r'pcc2-airport-map\.css(\?v=[^"]*)?', 'pcc2-airport-map.css?v=20261224lot2', html)
        open(p_site, "w", encoding="utf-8").write(html)
        shutil.copy2(p_site, p_stat)
        count += 1
    print(f"Updated {count} {code} pages (site + static)")


if __name__ == "__main__":
    patch_css()
    for code, fn in [("HND", build_hnd), ("ICN", build_icn), ("KIX", build_kix), ("NRT", build_nrt)]:
        svg = fn()
        print(f"Built {code} SVG: {len(svg):,} chars")
        patch_v2_airport(code, svg)
