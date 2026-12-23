#!/usr/bin/env python3
"""
Build GPS-accurate OpenStreetMap (ODbL) SVG airport maps for the 2-airport pilot:
  - LIS (Lisbon Humberto Delgado Airport) — 6 languages: en, fr, de, es, it, ja
  - DXB (Dubai International Airport) — 7 languages: en, fr, de, es, it, ja, ko
"""
import json, math, os, re, shutil

WT = "/workspace/wt-pcc2-svg-pilot-20261224"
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

def chain_ways(ways, nodes, proj, ids):
    """Concatenate OSM ways (by id) into one node-id chain, following shared endpoints."""
    chain = []
    for wid in ids:
        ns = list(ways[wid]["nodes"])
        if chain:
            if ns[0] == chain[-1]:
                ns = ns[1:]
            elif ns[-1] == chain[-1]:
                ns = ns[::-1][1:]
            elif ns[0] == chain[0]:
                chain.reverse(); ns = ns[1:]
            elif ns[-1] == chain[0]:
                chain.reverse(); ns = ns[::-1][1:]
        chain.extend(ns)
    return [proj(nodes[k]["lat"], nodes[k]["lon"]) for k in chain if k in nodes]

def poly_area(pts):
    a = 0.0
    n = len(pts)
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i+1) % n]
        a += x1 * y2 - x2 * y1
    return abs(a) * 0.5

def in_view(pts, margin=90):
    return any(-margin <= x <= W + margin and -margin <= y <= H + margin for x, y in pts)

def point_in_poly(pt, poly):
    x, y = pt
    inside = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi):
            inside = not inside
        j = i
    return inside

def beveled_badge(x, y, text, border_col, anchor_x=None, anchor_y=None):
    bw = max(98, len(text) * 8.6 + 26)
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
    out.append(f'<text x="{x:.1f}" y="{y+5:.1f}" text-anchor="middle" fill="#f7f4ec" font-family="Inter,system-ui,sans-serif" font-size="14" font-weight="800" letter-spacing="0.02em">{text}</text>')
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

def build_lis():
    d = json.load(open("/workspace/osm-lis-raw.json"))
    nodes = {e["id"]: e for e in d["elements"] if e["type"] == "node"}
    ways = {e["id"]: e for e in d["elements"] if e["type"] == "way"}

    proj = make_projector(lat0=38.7704, lon0=-9.1298, rot_deg=0.0, scale_px_per_m=0.58)

    def way_pts(wid):
        w = ways.get(wid)
        if not w: return []
        return [proj(nodes[nid]["lat"], nodes[nid]["lon"]) for nid in w.get("nodes", []) if nid in nodes]

    T1_OUTER = 231645347
    T1_INNERS = {1287817547, 1287817548}
    T2_ID = 72108529
    CARGO_IDS = {131903602, 856715593, 576470930, 855871259, 1320148977}
    BCP_IDS = {856843998}
    SKIP_BLDG = {T1_OUTER, T2_ID, 1466336673} | T1_INNERS | CARGO_IDS | BCP_IDS

    aprons, taxiways, runways, bldgs, roads_min, roads_maj, metro_paths = [], [], [], [], [], [], []
    for wid, w in ways.items():
        t = w.get("tags", {})
        pts = way_pts(wid)
        if len(pts) < 2 or not in_view(pts, 110):
            continue
        aw, hw, rw = t.get("aeroway", ""), t.get("highway", ""), t.get("railway", "")
        if aw == "runway":
            p = pts_to_path(pts, False, 2.0)
            if p: runways.append(p)
        elif aw == "taxiway":
            p = pts_to_path(pts, False, 2.0)
            if p: taxiways.append(p)
        elif aw == "apron":
            p = pts_to_path(pts, True, 2.5)
            if p: aprons.append(p)
        elif rw == "subway" and wid in (1472517660, 1239514046):
            p = pts_to_path(pts, False, 1.2)
            if p: metro_paths.append(p)
        elif hw in ("motorway", "trunk", "primary", "secondary", "motorway_link", "trunk_link", "primary_link"):
            p = pts_to_path(pts, False, 1.5)
            if p: roads_maj.append(p)
        elif hw in ("tertiary", "unclassified", "service") and t.get("service") != "parking_aisle":
            p = pts_to_path(pts, False, 1.6)
            if p: roads_min.append(p)
        elif t.get("building") and wid not in SKIP_BLDG and t.get("building") != "construction":
            if poly_area(pts) >= 75:
                p = pts_to_path(pts, True, 1.8)
                if p: bldgs.append(p)

    t1_poly = way_pts(T1_OUTER)
    t1_d = pts_to_path(t1_poly, True, 0.9)
    for iid in T1_INNERS:
        ip = way_pts(iid)
        if ip:
            t1_d += " " + pts_to_path(ip, True, 0.9)
    t2_d = pts_to_path(way_pts(T2_ID), True, 0.9)

    cargo_ds = [pts_to_path(way_pts(cid), True, 1.0) for cid in CARGO_IDS if way_pts(cid)]
    bcp_ds = [pts_to_path(way_pts(bid), True, 1.0) for bid in BCP_IDS if way_pts(bid)]

    gps_metro_exit = proj(38.76843, -9.12828)
    gps_taxi_bus = proj(38.76895, -9.12805)
    gps_departures_bus = proj(38.76784, -9.12860)

    # All-terminals rule (Marc, ask-6dkhor): inter-terminal shuttle T1 -> T2 along the real OSM
    # perimeter road (Rua Interior ao Aeroporto da Portela, south side), ending at the T2 drop-off.
    shuttle_pts = chain_ways(ways, nodes, proj, [
        22940771, 769940800, 1385147388, 1085346758, 131903590,
    ])
    shuttle_pts = [gps_departures_bus] + [q for q in shuttle_pts if q[1] > gps_departures_bus[1] + 6]
    t2_drop = shuttle_pts[-1]            # west end of the real south perimeter road, just south of T2
    t2_entry = (470.0, 915.0)            # inside Terminal 2 (verified)
    assert point_in_poly(t2_entry, way_pts(T2_ID)), "LIS T2 entry not inside T2"
    shuttle_d = pts_to_path(shuttle_pts, False, 0.8)
    print("LIS shuttle pts", len(shuttle_pts), "T2 drop", tuple(round(v) for v in t2_drop))

    p1 = (819.5, 575.4)
    p2 = (807.5, 497.6)
    p3 = (769.4, 395.8)
    p_relief = (750.7, 276.1)
    p4 = (729.2, 174.3)
    p_entry = (846.0, 586.0)

    for lbl, pt in [("p1", p1), ("p2", p2), ("p3", p3), ("p_relief", p_relief), ("p4", p4)]:
        assert point_in_poly(pt, t1_poly), f"LIS {lbl} not inside T1!"

    all_walk_paths = [
        pts_to_path([gps_metro_exit, p_entry, p1], False, 0.1),
        pts_to_path([gps_taxi_bus, p_entry, p1], False, 0.1),
        pts_to_path([gps_departures_bus, (838.0, 620.0), p_entry], False, 0.1),
        pts_to_path([p1, p2, p3, p_relief, p4], False, 0.1),
        pts_to_path([t2_drop, t2_entry], False, 0.1),   # T2 Shuttle / Bus / Taxi drop-off -> T2 entrance
    ]

    badges = [
        beveled_badge(gps_metro_exit[0] + 150, gps_metro_exit[1] + 54, "M · Aeroporto", "#e05a47", anchor_x=gps_metro_exit[0], anchor_y=gps_metro_exit[1]),
        beveled_badge(gps_taxi_bus[0] + 145, gps_taxi_bus[1] - 34, "Bus / Taxi", "#5cc8ff", anchor_x=gps_taxi_bus[0], anchor_y=gps_taxi_bus[1]),
        beveled_badge(672, 966, "Shuttle / Bus / Taxi", "#e05a47", anchor_x=t2_drop[0], anchor_y=t2_drop[1]),
    ]

    svg = (
        f'<svg class="bp-svg pcc2-osm-svg" viewBox="0 0 {int(W)} {int(H)}" preserveAspectRatio="xMidYMid meet" '
        f'role="img" aria-label="LIS Lisbon Humberto Delgado Airport GPS blueprint map (OpenStreetMap)">'
        f'<rect class="bp-bg" x="0" y="0" width="{int(W)}" height="{int(H)}" fill="#082047"/>'
        f'{grid_svg()}'
        f'<g class="bp-apron">{"".join(f"<path d=\"{p}\"/>" for p in aprons)}</g>'
        f'<g class="bp-taxi">{"".join(f"<path d=\"{p}\"/>" for p in taxiways)}</g>'
        f'<g class="bp-runway">{"".join(f"<path class=\"rw-edge\" d=\"{p}\"/><path class=\"rw-mid\" d=\"{p}\"/>" for p in runways)}</g>'
        f'<g class="bp-bldg">{"".join(f"<path d=\"{p}\"/>" for p in bldgs)}</g>'
        f'<g class="bp-road-min">{"".join(f"<path d=\"{p}\"/>" for p in roads_min)}</g>'
        f'<g class="bp-road-maj">{"".join(f"<path d=\"{p}\"/>" for p in roads_maj)}</g>'
        f'<g class="bp-metro-casing">{"".join(f"<path d=\"{p}\"/>" for p in metro_paths)}</g>'
        f'<g class="bp-metro">{"".join(f"<path d=\"{p}\"/>" for p in metro_paths)}</g>'
        f'<g class="bp-metro-ticks">{"".join(f"<path d=\"{p}\"/>" for p in metro_paths)}</g>'
        f'<g class="bp-shuttle-casing"><path d="{shuttle_d}"/></g>'
        f'<g class="bp-shuttle"><path d="{shuttle_d}"/></g>'
        f'<g class="bp-cargo-box">{"".join(f"<path d=\"{p}\"/>" for p in cargo_ds)}</g>'
        f'<g class="bp-bcp-box">{"".join(f"<path d=\"{p}\"/>" for p in bcp_ds)}</g>'
        f'<g class="bp-term"><path fill-rule="evenodd" d="{t1_d}"/><path d="{t2_d}"/></g>'
        f'<g class="bp-route-layer">'
        + "".join(f'<path class="bp-route-halo" d="{p}"/>' for p in all_walk_paths)
        + "".join(f'<path class="bp-route-under" d="{p}"/>' for p in all_walk_paths)
        + "".join(f'<path class="bp-route-dots" d="{p}"/>' for p in all_walk_paths)
        + '</g>'
        f'{step_pin(*p1, 1)}{step_pin(*p2, 2)}{step_pin(*p3, 3)}{step_pin(*p4, 4)}'
        f'<g class="bp-relief-pin" transform="translate({p_relief[0]+28:.1f} {p_relief[1]:.1f})">'
        f'<circle r="13" fill="#165b49" stroke="#e8c468" stroke-width="2.4"/>'
        f'<text y="4.8" text-anchor="middle" fill="#f7f4ec" font-family="Inter,sans-serif" font-size="13.5" font-weight="800">P</text>'
        f'</g>'
        f'<text class="bp-arch-lbl" x="706" y="452" text-anchor="end">T1</text>'
        f'{"".join(badges)}'
        f'{compass_rose(72, 72, 0.0)}'
        f'</svg>'
    )

    chips = [
        ("k-term", "terminals-LIS", 19.5, 91.0, "T2 · Shuttle"),
        ("k-term", "terminals-LIS", 37.5, 13.5, "T1 · Main"),
        ("k-bcp", "authorities-LIS", 60.0, 8.8, "DGAV · PEV/BCP"),
        ("k-cargo", "cargo-LIS", 75.5, 29.0, "Cargo · TAP Live"),
        ("k-rail", "transport-LIS", 81.5, 72.5, "Metro Red Line"),
    ]
    return svg, chips

def build_dxb():
    d = json.load(open("/workspace/osm-dxb-raw.json"))
    nodes = {e["id"]: e for e in d["elements"] if e["type"] == "node"}
    ways = {e["id"]: e for e in d["elements"] if e["type"] == "way"}

    ROT = +29.0
    proj = make_projector(lat0=25.2552, lon0=55.3578, rot_deg=ROT, scale_px_per_m=0.362, cx=755, cy=430)

    def way_pts(wid):
        w = ways.get(wid)
        if not w: return []
        return [proj(nodes[nid]["lat"], nodes[nid]["lon"]) for nid in w.get("nodes", []) if nid in nodes]

    TERM_MAP = {
        98425196: "t1", 98425182: "t3", 98425234: "t2",
        231888210: "a", 87185819: "b", 10315513: "c", 302538629: "d",
        385965965: "b", 264966382: "c", 742271052: "b",
    }
    SKY_IDS = {249217154}
    MOCCAE_IDS = {1110251483, 627292665, 742269351}
    SKIP_BLDG = set(TERM_MAP.keys()) | SKY_IDS | MOCCAE_IDS

    aprons, taxiways, runways, bldgs, roads_min, roads_maj, metro_paths, apm_paths = [], [], [], [], [], [], [], []
    for wid, w in ways.items():
        t = w.get("tags", {})
        pts = way_pts(wid)
        if len(pts) < 2 or not in_view(pts, 100):
            continue
        aw, hw, rw = t.get("aeroway", ""), t.get("highway", ""), t.get("railway", "")
        if aw == "runway":
            p = pts_to_path(pts, False, 2.0)
            if p: runways.append(p)
        elif aw == "taxiway":
            p = pts_to_path(pts, False, 2.2)
            if p: taxiways.append(p)
        elif aw == "apron":
            p = pts_to_path(pts, True, 2.8)
            if p: aprons.append(p)
        elif rw == "subway" and wid == 700726318:
            p = pts_to_path(pts, False, 1.2)
            if p: metro_paths.append(p)
        elif rw == "monorail" and wid in (915525921, 1272709684):
            p = pts_to_path(pts, False, 1.3)
            if p: apm_paths.append(p)
        elif hw in ("motorway", "trunk", "primary", "secondary", "motorway_link", "trunk_link", "primary_link"):
            p = pts_to_path(pts, False, 1.6)
            if p: roads_maj.append(p)
        elif hw in ("tertiary", "service") and t.get("service") != "parking_aisle":
            p = pts_to_path(pts, False, 1.8)
            if p: roads_min.append(p)
        elif t.get("building") and wid not in SKIP_BLDG:
            if poly_area(pts) >= 140:
                p = pts_to_path(pts, True, 2.0)
                if p: bldgs.append(p)

    term_els = []
    for wid, code in TERM_MAP.items():
        pts = way_pts(wid)
        if not pts: continue
        d_str = pts_to_path(pts, True, 0.9)
        if d_str:
            term_els.append(f'<path class="bp-term" data-term="{code}" d="{d_str}"/>')

    sky_els = [f'<path d="{pts_to_path(way_pts(wid), True, 1.0)}"/>' for wid in SKY_IDS if way_pts(wid)]
    moccae_els = [f'<path d="{pts_to_path(way_pts(wid), True, 1.0)}"/>' for wid in MOCCAE_IDS if way_pts(wid)]

    gps_m_t1 = proj(25.248477, 55.352356)
    gps_m_t3 = proj(25.245027, 55.359497)
    gps_bus_t1 = proj(25.249231, 55.350949)
    gps_bus_t3 = proj(25.245155, 55.360198)
    # All-terminals rule: DXB Terminal 2 has no metro; real OSM bus stop "Airport Terminal 2, Arrival"
    # and "Airport Taxi Stand, Dubai Airport Terminal 02" on the landside (north) curb.
    t2_bus = proj(25.26548, 55.35909)
    t2_taxi = proj(25.264712, 55.360227)
    t2_drop = ((t2_bus[0] + t2_taxi[0]) / 2, (t2_bus[1] + t2_taxi[1]) / 2)
    t2_entry = (t2_drop[0], t2_drop[1] + 14)
    assert point_in_poly(t2_entry, way_pts(98425234)), "DXB T2 entry not inside T2"

    def ctr(wid):
        pts = way_pts(wid)
        return (sum(p[0] for p in pts)/len(pts), sum(p[1] for p in pts)/len(pts))

    t3_c = ctr(98425182)
    cb_c = ctr(87185819)
    t1_c = ctr(98425196)

    p1 = (t3_c[0] - 8, t3_c[1])
    p2 = (t3_c[0] + 10, t3_c[1] - 50)
    p3 = (cb_c[0] - 32, cb_c[1])
    p4 = (cb_c[0] + 92, cb_c[1] - 3)
    p_t1_in = (t1_c[0], t1_c[1])

    walk_paths = [
        pts_to_path([gps_m_t3, p1], False, 0.1),
        pts_to_path([gps_bus_t3, p1], False, 0.1),
        pts_to_path([p1, p2, p3, p4], False, 0.1),
        pts_to_path([gps_m_t1, p_t1_in], False, 0.1),
        pts_to_path([gps_bus_t1, p_t1_in], False, 0.1),
        pts_to_path([t2_bus, t2_entry], False, 0.1),    # T2 bus stop -> T2 entrance
        pts_to_path([t2_taxi, t2_entry], False, 0.1),   # T2 taxi stand -> T2 entrance
    ]

    # Cleanly spaced direct SVG exit badges — zero overlap with chips or bottom edge!
    badges = [
        beveled_badge(gps_bus_t1[0] - 52, gps_bus_t1[1] + 74, "Bus / Taxi", "#5cc8ff", anchor_x=gps_bus_t1[0], anchor_y=gps_bus_t1[1]),
        beveled_badge(gps_m_t1[0] + 78, gps_m_t1[1] + 114, "M · Red Line (T1)", "#e05a47", anchor_x=gps_m_t1[0], anchor_y=gps_m_t1[1]),
        beveled_badge(gps_m_t3[0] - 25, gps_m_t3[1] + 114, "M · Red Line (T3)", "#e05a47", anchor_x=gps_m_t3[0], anchor_y=gps_m_t3[1]),
        beveled_badge(gps_bus_t3[0] + 150, gps_bus_t3[1] + 72, "Bus / Taxi", "#5cc8ff", anchor_x=gps_bus_t3[0], anchor_y=gps_bus_t3[1]),
        beveled_badge(t2_drop[0] + 120, 118, "Bus / Taxi", "#5cc8ff", anchor_x=t2_drop[0], anchor_y=t2_drop[1]),
    ]

    arch_labels = [
        (t1_c, "T1"),
        (ctr(98425234), "T2"),
        (ctr(231888210), "A"),
        (ctr(10315513), "C"),
        (ctr(302538629), "D"),
    ]

    svg = (
        f'<svg class="dxb-bp pcc2-osm-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {int(W)} {int(H)}" '
        f'role="img" aria-labelledby="dxb-bp-t-dxb dxb-bp-d-dxb" preserveAspectRatio="xMidYMid meet">'
        f'<title id="dxb-bp-t-dxb">DXB Dubai International Airport GPS blueprint map (OpenStreetMap)</title>'
        f'<desc id="dxb-bp-d-dxb">GPS-projected OpenStreetMap blueprint of Terminals 1, 2, 3, Concourses A–D, Emirates SkyCargo, MOCCAE Cargo Village, Airport Rd access, Dubai Metro Red Line, and round-dot pedestrian routes.</desc>'
        f'<rect class="bp-bg" x="0" y="0" width="{int(W)}" height="{int(H)}" fill="#082047"/>'
        f'{grid_svg()}'
        f'<g class="bp-apron">{"".join(f"<path d=\"{p}\"/>" for p in aprons)}</g>'
        f'<g class="bp-taxi">{"".join(f"<path d=\"{p}\"/>" for p in taxiways)}</g>'
        f'<g class="bp-runway">{"".join(f"<path class=\"rw-edge\" d=\"{p}\"/><path class=\"rw-mid\" d=\"{p}\"/>" for p in runways)}</g>'
        f'<g class="bp-bldg">{"".join(f"<path d=\"{p}\"/>" for p in bldgs)}</g>'
        f'<g class="bp-road-min">{"".join(f"<path d=\"{p}\"/>" for p in roads_min)}</g>'
        f'<g class="bp-road-maj">{"".join(f"<path d=\"{p}\"/>" for p in roads_maj)}</g>'
        f'<g class="bp-rail-casing">{"".join(f"<path d=\"{p}\"/>" for p in apm_paths)}</g>'
        f'<g class="bp-rail">{"".join(f"<path d=\"{p}\"/>" for p in apm_paths)}</g>'
        f'<g class="bp-metro-casing">{"".join(f"<path d=\"{p}\"/>" for p in metro_paths)}</g>'
        f'<g class="bp-metro">{"".join(f"<path d=\"{p}\"/>" for p in metro_paths)}</g>'
        f'<g class="bp-metro-ticks">{"".join(f"<path d=\"{p}\"/>" for p in metro_paths)}</g>'
        f'<g class="bp-sky" data-term="sky">{"".join(sky_els)}</g>'
        f'<g class="bp-bcp-box" data-term="moccae">{"".join(moccae_els)}</g>'
        f'<g class="bp-terms">{"".join(term_els)}</g>'
        f'<g class="bp-route-layer">'
        + "".join(f'<path class="bp-route-halo" d="{p}"/>' for p in walk_paths)
        + "".join(f'<path class="bp-route-under" d="{p}"/>' for p in walk_paths)
        + "".join(f'<path class="bp-route-dots" d="{p}"/>' for p in walk_paths)
        + '</g>'
        f'{step_pin(*p1, 1)}{step_pin(*p2, 2)}{step_pin(*p3, 3)}{step_pin(*p4, 4)}'
        + "".join(f'<text class="bp-arch-lbl" x="{pt[0]:.1f}" y="{pt[1]+6:.1f}" text-anchor="middle">{lbl}</text>' for pt, lbl in arch_labels)
        + "".join(badges)
        + compass_rose(72, 72, ROT)
        + '</svg>'
    )

    def pct_of(pt, dx=0, dy=0):
        return (round(max(6, min(94, (pt[0]+dx)/W*100)), 1), round(max(6, min(94, (pt[1]+dy)/H*100)), 1))

    chip_coords = {
        "t2": pct_of(ctr(98425234), -215, 0),
        "d": pct_of(ctr(302538629), 0, -60),
        "sky": pct_of(ctr(249217154), -25, 76),
        "moccae": pct_of(ctr(1110251483), -240, 148),
        "c": pct_of(ctr(10315513), 0, -54),
        "t1": pct_of(t1_c, -95, -52),
        "b": pct_of(cb_c, 0, -54),
        "t3": pct_of(t3_c, 145, -8),
        "a": pct_of(ctr(231888210), -10, -56),
        "relief": pct_of(p2, 54, 0),
    }
    return svg, chip_coords

LEGEND_I18N = {
    "en": {
        "shuttle": "Inter-terminal shuttle (T1 ↔ T2)",
        "road": "Road access (car / taxi / bus)",
        "metro": "Metro",
        "rail": "Airport train (APM)",
        "route": "Pedestrian route 1 → 4",
        "term": "Terminals",
        "cargo": "Cargo",
        "bcp_lis": "Veterinary control (DGAV / BCP)",
        "bcp_dxb": "Veterinary control (MOCCAE / Cargo Village)",
        "relief_lis": "Pet relief area (airside)",
        "relief_dxb": "Pet relief: verify on site",
    },
    "fr": {
        "shuttle": "Navette inter-terminaux (T1 ↔ T2)",
        "road": "Accès routier (voiture / taxi / bus)",
        "metro": "Métro",
        "rail": "Navette ferroviaire (APM)",
        "route": "Chemin piéton 1 → 4",
        "term": "Terminaux",
        "cargo": "Fret",
        "bcp_lis": "Contrôle vétérinaire (DGAV / BCP)",
        "bcp_dxb": "Contrôle vétérinaire (MOCCAE / Cargo Village)",
        "relief_lis": "Aire canine (zone réservée)",
        "relief_dxb": "Aire canine : vérifier sur place",
    },
    "de": {
        "shuttle": "Shuttle zwischen den Terminals (T1 ↔ T2)",
        "road": "Straßenzugang (Auto / Taxi / Bus)",
        "metro": "Metro",
        "rail": "Flughafenbahn (APM)",
        "route": "Fußweg 1 → 4",
        "term": "Terminals",
        "cargo": "Fracht",
        "bcp_lis": "Veterinärkontrolle (DGAV / BCP)",
        "bcp_dxb": "Veterinärkontrolle (MOCCAE / Cargo Village)",
        "relief_lis": "Tier-Auslauf (Sicherheitsbereich)",
        "relief_dxb": "Tier-Auslauf: vor Ort prüfen",
    },
    "es": {
        "shuttle": "Lanzadera entre terminales (T1 ↔ T2)",
        "road": "Acceso por carretera (coche / taxi / bus)",
        "metro": "Metro",
        "rail": "Tren del aeropuerto (APM)",
        "route": "Ruta peatonal 1 → 4",
        "term": "Terminales",
        "cargo": "Carga",
        "bcp_lis": "Control veterinario (DGAV / BCP)",
        "bcp_dxb": "Control veterinario (MOCCAE / Cargo Village)",
        "relief_lis": "Área de alivio (zona embarque)",
        "relief_dxb": "Área de alivio: verificar in situ",
    },
    "it": {
        "shuttle": "Navetta tra i terminal (T1 ↔ T2)",
        "road": "Accesso stradale (auto / taxi / bus)",
        "metro": "Metro",
        "rail": "Treno aeroportuale (APM)",
        "route": "Percorso pedonale 1 → 4",
        "term": "Terminal",
        "cargo": "Cargo",
        "bcp_lis": "Controllo veterinario (DGAV / BCP)",
        "bcp_dxb": "Controllo veterinario (MOCCAE / Cargo Village)",
        "relief_lis": "Area pet relief (area imbarchi)",
        "relief_dxb": "Area pet relief: verificare in loco",
    },
    "ja": {
        "shuttle": "ターミナル間シャトル（T1 ↔ T2）",
        "road": "道路アクセス（車・タクシー・バス）",
        "metro": "地下鉄（メトロ）",
        "rail": "空港内連絡列車（APM）",
        "route": "徒歩ルート 1 → 4",
        "term": "ターミナル",
        "cargo": "貨物",
        "bcp_lis": "動物検疫（DGAV / BCP）",
        "bcp_dxb": "動物検疫（MOCCAE / Cargo Village）",
        "relief_lis": "ペットトイレ（保安検査後）",
        "relief_dxb": "ペットトイレ：現地確認",
    },
    "ko": {
        "shuttle": "터미널 간 셔틀 (T1 ↔ T2)",
        "road": "도로 접근 (자동차 / 택시 / 버스)",
        "metro": "지하철 (메트로)",
        "rail": "공항 셔틀 열차 (APM)",
        "route": "도보 경로 1 → 4",
        "term": "터미널",
        "cargo": "화물",
        "bcp_lis": "동물검역 (DGAV / BCP)",
        "bcp_dxb": "동물검역 (MOCCAE / Cargo Village)",
        "relief_lis": "반려동물 배변 공간 (보안구역)",
        "relief_dxb": "반려동물 배변 공간: 현장 확인",
    },
}

def make_legend_html(lang, airport):
    t = LEGEND_I18N.get(lang, LEGEND_I18N["en"])
    items = [
        f'<span><i class="bp-sw sw-road"></i>{t["road"]}</span>',
        f'<span><i class="bp-sw sw-metro"></i>{t["metro"]}</span>',
    ]
    if airport == "DXB":
        items.append(f'<span><i class="bp-sw sw-rail"></i>{t["rail"]}</span>')
    else:
        items.append(f'<span><i class="bp-sw sw-shuttle"></i>{t["shuttle"]}</span>')
    items.extend([
        f'<span><i class="bp-sw sw-route-dots"></i>{t["route"]}</span>',
        f'<span><i class="bp-sw sw-term"></i>{t["term"]}</span>',
        f'<span><i class="bp-sw sw-cargo"></i>{t["cargo"]}</span>',
        f'<span><i class="bp-sw sw-bcp"></i>{t["bcp_lis" if airport == "LIS" else "bcp_dxb"]}</span>',
    ])
    if airport == "DXB":
        items.append(f'<span><i class="bp-sw sw-relief-q">?</i>{t["relief_dxb"]}</span>')
    else:
        items.append(f'<span><i class="bp-sw sw-relief-p">P</i>{t["relief_lis"]}</span>')
    return f'<div class="bp-legend pcc2-osm-legend" aria-label="Map legend">{"".join(items)}</div>'

def patch_css():
    css_path = os.path.join(WT, "site/assets/css/pcc2-airport-map.css")
    css = open(css_path, "r", encoding="utf-8").read()
    marker = "/* ==== 24/12/2026 (Marc, ask-dhy3br & ask-cpvkfp): GPS OSM SVG pilot (LIS & DXB) ==== */"
    if marker in css:
        css = css[:css.index(marker)].rstrip() + "\n"
    addition = f"""
{marker}
svg.pcc2-osm-svg {{ display: block; width: 100%; height: auto; background: #082047; }}
svg.pcc2-osm-svg .bp-bg {{ fill: #082047 !important; }}
svg.pcc2-osm-svg .bp-grid line {{ stroke: rgba(168,204,255,.09); stroke-width: 1; }}
svg.pcc2-osm-svg .bp-grid line.bp-grid-major {{ stroke: rgba(232,196,104,.18); stroke-width: 1.3; }}
svg.pcc2-osm-svg .bp-apron path {{ fill: rgba(220,238,255,.05); stroke: rgba(180,214,255,.22); stroke-width: 1; }}
svg.pcc2-osm-svg .bp-taxi path {{ fill: none; stroke: rgba(142,197,255,.32); stroke-width: 1.5; }}
svg.pcc2-osm-svg .bp-runway .rw-edge {{ fill: none; stroke: rgba(247,244,236,.36); stroke-width: 11; stroke-linecap: butt; }}
svg.pcc2-osm-svg .bp-runway .rw-mid {{ fill: none; stroke: #082047; stroke-width: 1.8; stroke-dasharray: 14 12; }}
svg.pcc2-osm-svg .bp-bldg path {{ fill: rgba(195,218,248,.13); stroke: rgba(210,228,252,.36); stroke-width: 1.1; stroke-linejoin: miter; }}
svg.pcc2-osm-svg .bp-road-min path {{ fill: none; stroke: #5cc8ff; stroke-opacity: .8; stroke-width: 3.0; stroke-linecap: round; stroke-linejoin: round; }}
svg.pcc2-osm-svg .bp-road-maj path {{ fill: none; stroke: #5cc8ff; stroke-opacity: .98; stroke-width: 6.0; stroke-linecap: round; stroke-linejoin: round; }}
svg.pcc2-osm-svg .bp-rail-casing path {{ fill: none; stroke: #061c3d; stroke-opacity: .9; stroke-width: 13; stroke-linecap: round; stroke-linejoin: round; }}
svg.pcc2-osm-svg .bp-rail path {{ fill: none; stroke: #a78bfa; stroke-opacity: 1; stroke-width: 8.5; stroke-dasharray: 16 8; stroke-linecap: butt; stroke-linejoin: round; }}
svg.pcc2-osm-svg .bp-metro-casing path, svg.pcc2-osm-svg .bp-shuttle-casing path {{ fill: none; stroke: #061c3d; stroke-opacity: .9; stroke-width: 14; stroke-linecap: round; stroke-linejoin: round; }}
svg.pcc2-osm-svg .bp-metro path {{ fill: none; stroke: #e05a47; stroke-opacity: 1; stroke-width: 8.5; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: none !important; }}
svg.pcc2-osm-svg .bp-shuttle path {{ fill: none; stroke: #e05a47; stroke-opacity: 1; stroke-width: 8; stroke-linecap: butt; stroke-linejoin: round; stroke-dasharray: 18 11; }}
svg.pcc2-osm-svg .bp-metro-ticks path {{ fill: none; stroke: #f7f4ec; stroke-opacity: .7; stroke-width: 3.2; stroke-dasharray: 2.5 13; stroke-linecap: butt; }}
svg.pcc2-osm-svg .bp-term path, svg.pcc2-osm-svg .bp-term {{ fill: #1e6b52; stroke: #f7f4ec; stroke-width: 2.4; stroke-linejoin: miter; cursor: pointer; transition: fill .2s; }}
svg.pcc2-osm-svg .bp-term.is-active {{ fill: #c97b36 !important; stroke: #f3d585 !important; stroke-width: 3.5; }}
svg.pcc2-osm-svg .bp-cargo-box path, svg.pcc2-osm-svg .bp-sky path {{ fill: #b86b2a; fill-opacity: .92; stroke: #f7f4ec; stroke-width: 2.2; stroke-dasharray: none; cursor: pointer; }}
svg.pcc2-osm-svg .bp-sky.is-active path {{ fill: #d6853c; stroke: #f3d585; stroke-width: 3.2; }}
svg.pcc2-osm-svg .bp-bcp-box path {{ fill: #a33226; fill-opacity: .95; stroke: #f7f4ec; stroke-width: 2.2; cursor: pointer; }}
svg.pcc2-osm-svg .bp-route-halo {{ display: none; }}
svg.pcc2-osm-svg .bp-route-under {{ fill: none; stroke: #061c3d; stroke-opacity: .95; stroke-width: 11.5; stroke-linecap: round !important; stroke-linejoin: round; stroke-dasharray: 0.1 14 !important; }}
svg.pcc2-osm-svg .bp-route-dots {{ fill: none; stroke: #FF2E88; stroke-width: 7.6; stroke-linecap: round !important; stroke-linejoin: round; stroke-dasharray: 0.1 14 !important; }}
html body main#main svg.pcc2-osm-svg g.bp-pin circle {{ fill: #FF2E88 !important; stroke: #061c3d !important; stroke-width: 3; }}
html body main#main svg.pcc2-osm-svg g.bp-pin text {{ fill: #ffffff !important; font-weight: 800; }}
svg.pcc2-osm-svg .bp-arch-lbl {{ fill: #f7f4ec; font: 800 18px/1 Inter, system-ui, sans-serif; letter-spacing: .04em; paint-order: stroke; stroke: #061c3d; stroke-width: 4px; pointer-events: none; }}
svg.pcc2-osm-svg .bp-exit-badge {{ pointer-events: none; }}
main#main .dxb-mapwrap {{ aspect-ratio: 16/10; overflow: hidden; }}
main#main .dxb-mapwrap svg.pcc2-osm-svg {{ width: 100%; height: 100%; }}
main#main .pcc2-osm-legend {{ display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; font: 600 12.5px/1.35 Inter, system-ui, sans-serif; color: #061c3d !important; margin: 12px 0; padding: 10px 14px; background: #ffffff; border: 1.5px solid #d8be7c; border-left: 4px solid #0c2c5c; }}
main#main .pcc2-osm-legend span {{ display: inline-flex; align-items: center; gap: 7px; color: #061c3d !important; }}
main#main .pcc2-osm-legend .bp-sw {{ display: inline-block; width: 14px; height: 10px; border: 1px solid #061c3d; flex-shrink: 0; box-sizing: border-box; }}
main#main .pcc2-osm-legend .bp-sw.sw-road {{ width: 24px; height: 4px; background: #5cc8ff; border: none; border-radius: 2px; }}
main#main .pcc2-osm-legend .bp-sw.sw-shuttle {{ width: 24px; height: 7px; border: none; background: repeating-linear-gradient(90deg, #e05a47 0 8px, transparent 8px 12px); }}
main#main .pcc2-osm-legend .bp-sw.sw-metro {{ width: 24px; height: 7px; background: #e05a47; border: none; background-image: repeating-linear-gradient(90deg, rgba(247,244,236,.75) 0 2px, transparent 2px 7px); }}
main#main .pcc2-osm-legend .bp-sw.sw-rail {{ width: 24px; height: 4px; border: none; background: repeating-linear-gradient(90deg, #a78bfa 0 7px, transparent 7px 11px); }}
main#main .pcc2-osm-legend .bp-sw.sw-route-dots {{ width: 30px; height: 10px; border: none; background: radial-gradient(circle at 5px 5px, #FF2E88 3.2px, #061c3d 3.4px, #061c3d 4.6px, transparent 4.9px) 0 0 / 10px 10px repeat-x; }}
main#main .pcc2-osm-legend .bp-sw.sw-rail {{ width: 24px; height: 7px; border: none; background: repeating-linear-gradient(90deg, #a78bfa 0 8px, transparent 8px 12px); }}
main#main .pcc2-osm-legend .bp-sw.sw-term {{ background: #1e6b52; }}
main#main .pcc2-osm-legend .bp-sw.sw-cargo {{ background: #b86b2a; }}
main#main .pcc2-osm-legend .bp-sw.sw-bcp {{ background: #a33226; }}
main#main .pcc2-osm-legend .bp-sw.sw-relief-q, main#main .pcc2-osm-legend .bp-sw.sw-relief-p {{ width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font: 800 11px/1 Inter, sans-serif; font-style: normal; }}
html body main#main .pcc2-osm-legend span i.bp-sw.sw-relief-q {{ background: #061c3d !important; color: #e8c468 !important; -webkit-text-fill-color: #e8c468 !important; border: 1.5px dashed #e8c468; }}
html body main#main .pcc2-osm-legend span i.bp-sw.sw-relief-p {{ background: #165b49 !important; color: #f7f4ec !important; -webkit-text-fill-color: #f7f4ec !important; border: 1.5px solid #e8c468; }}
"""
    open(css_path, "w", encoding="utf-8").write(css + addition)
    shutil.copy2(css_path, os.path.join(WT, "static/assets/css/pcc2-airport-map.css"))
    print("Updated pcc2-airport-map.css (site + static)")

def patch_lis_pages(lis_svg, lis_chips):
    langs = ["", "fr", "de", "es", "it", "ja"]
    for lg in langs:
        rel = "airport/LIS/index.html" if not lg else f"{lg}/airport/LIS/index.html"
        p_site = os.path.join(WT, "site", rel)
        p_stat = os.path.join(WT, "static", rel)
        html = open(p_site, "r", encoding="utf-8").read()
        lang_key = lg or "en"

        html_new, n1 = re.subn(r'<svg class="bp-svg[^"]*"[\s\S]*?</svg>', lambda _: lis_svg, html, count=1)
        assert n1 == 1
        stage_m = re.search(r'(<div class="bp-stage">[\s\S]*?</svg>)([\s\S]*?)(</div><div class="lis-below">)', html_new)
        assert stage_m
        old_btns = re.findall(r'<button type="button" class="bp-chip (k-[a-z]+)" data-target="([^"]+)" style="[^"]+">([^<]+)</button>', stage_m.group(2))
        assert len(old_btns) == 5
        new_btns, term_idx = [], 0
        pos_by_key = {
            ("k-term", 0): (lis_chips[0][2], lis_chips[0][3]),
            ("k-term", 1): (lis_chips[1][2], lis_chips[1][3]),
            ("k-bcp", 0): (lis_chips[2][2], lis_chips[2][3]),
            ("k-cargo", 0): (lis_chips[3][2], lis_chips[3][3]),
            ("k-rail", 0): (lis_chips[4][2], lis_chips[4][3]),
        }
        for cls, tgt, txt in old_btns:
            lx, ty = pos_by_key[(cls, term_idx if cls == "k-term" else 0)]
            if cls == "k-term": term_idx += 1
            new_btns.append(f'<button type="button" class="bp-chip {cls}" data-target="{tgt}" style="left:{lx:.1f}%;top:{ty:.1f}%">{txt}</button>')
        html_new = html_new[:stage_m.start(2)] + "".join(new_btns) + html_new[stage_m.end(2):]

        leg_html = make_legend_html(lang_key, "LIS")
        html_new, n2 = re.subn(r'<div class="bp-legend[^"]*"[^>]*>[\s\S]*?</div>(?=<div class="bp-steps")', lambda _: leg_html, html_new, count=1)
        assert n2 == 1
        html_new = re.sub(r'pcc2-airport-map\.css(\?v=[^"]*)?', 'pcc2-airport-map.css?v=20261224osm4', html_new)
        open(p_site, "w", encoding="utf-8").write(html_new)
        shutil.copy2(p_site, p_stat)
    print("Updated 6 LIS pages (site + static)")

def patch_dxb_pages(dxb_svg, chip_coords):
    langs = ["", "fr", "de", "es", "it", "ja", "ko"]
    for lg in langs:
        rel = "airport/DXB/index.html" if not lg else f"{lg}/airport/DXB/index.html"
        p_site = os.path.join(WT, "site", rel)
        p_stat = os.path.join(WT, "static", rel)
        html = open(p_site, "r", encoding="utf-8").read()
        lang_key = lg or "en"

        html_new, n1 = re.subn(r'<svg class="dxb-bp[^"]*"[\s\S]*?</svg>', lambda _: dxb_svg, html, count=1)
        assert n1 == 1
        ov_m = re.search(r'<div class="dxb-ov">[\s\S]*?</div>(?=</div><div class="dxb-below">)', html_new)
        assert ov_m
        old_ov = ov_m.group(0)
        chip_btns = re.findall(r'<button[^>]*class="(dxb-chip[^"]*)"[^>]*data-term="([^"]+)"[^>]*>([\s\S]*?)</button>', old_ov)
        relief_m = re.search(r'<button[^>]*class="dxb-pin dxb-pin-relief"[^>]*aria-label="([^"]+)"[^>]*>\?</button>', old_ov)
        assert len(chip_btns) >= 7
        new_ov_parts = ['<div class="dxb-ov">']
        for cls, term, txt in chip_btns:
            if term not in chip_coords: continue
            lx, ty = chip_coords[term]
            new_ov_parts.append(f'<button type="button" class="{cls}" data-term="{term}" aria-pressed="false" style="left:{lx}%;top:{ty}%">{txt}</button>')
        if relief_m:
            rx, ry = chip_coords["relief"]
            new_ov_parts.append(f'<button type="button" class="dxb-pin dxb-pin-relief" data-term="relief" aria-pressed="false" aria-label="{relief_m.group(1)}" style="left:{rx}%;top:{ry}%">?</button>')
        new_ov_parts.append('</div>')
        html_new = html_new[:ov_m.start()] + "".join(new_ov_parts) + html_new[ov_m.end():]

        leg_html = make_legend_html(lang_key, "DXB")
        html_new, n2 = re.subn(r'(?:<ol class="dxb-legend">[\s\S]*?</ol>|<div class="bp-legend pcc2-osm-legend"[^>]*>[\s\S]*?</div>)', lambda _: leg_html, html_new, count=1)
        assert n2 == 1
        html_new = re.sub(r'pcc2-airport-map\.css(\?v=[^"]*)?', 'pcc2-airport-map.css?v=20261224osm4', html_new)
        open(p_site, "w", encoding="utf-8").write(html_new)
        shutil.copy2(p_site, p_stat)
    print("Updated 7 DXB pages (site + static)")

if __name__ == "__main__":
    lis_svg, lis_chips = build_lis()
    dxb_svg, dxb_chips = build_dxb()
    print(f"SVG sizes: LIS={len(lis_svg):,} chars, DXB={len(dxb_svg):,} chars")
    patch_css()
    patch_lis_pages(lis_svg, lis_chips)
    patch_dxb_pages(dxb_svg, dxb_chips)
