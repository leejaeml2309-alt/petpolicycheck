#!/usr/bin/env python3
"""
Build GPS-accurate OpenStreetMap (ODbL) SVG airport maps for Lot 3A — 9 Major North America Hubs
(paired with JFK charter update in apply_jfk_charter.py for 10 airports / 60 localized pages total):
  ATL, DEN, DFW, EWR, IAH, LAX, MIA, ORD, SFO — 6 languages each: en, fr, de, es, it, ja.

Follows /workspace/equipe/referentiel/CHARTE-PLANS-AEROPORTS-PCC2.md strictly.
"""
import json, math, os, re, shutil

WT = "/workspace/wt-pcc2-svg-lot3a-na-20261224"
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
    "ATL": {
        "name": "Hartsfield-Jackson Atlanta International Airport (ATL)",
        "lat0": 33.6408, "lon0": -84.4325, "rot": 0.0, "scale": 0.44,
        "metro_types": ("subway",), "rail_types": ("rail", "monorail", "light_rail", "tram"),
        "extra_rails": [
            [(33.6408, -84.4445), (33.6408, -84.4395), (33.6408, -84.4358), (33.6408, -84.4324), (33.6408, -84.4293), (33.6408, -84.4257), (33.6408, -84.4202)],  # Plane Train APM
        ],
        "shuttles": [],
        "steps": [(33.6408, -84.4455), (33.6408, -84.4438), (33.6408, -84.4422), (33.6408, -84.4395)],
        "ped_extras": [
            [(33.6408, -84.4465), (33.6408, -84.4455)],  # MARTA -> Domestic Terminal
            [(33.6408, -84.4170), (33.6408, -84.4202)],  # Intl Terminal (F) Curbside -> Concourse F
            [(33.6382, -84.4358), (33.6434, -84.4358)],  # Concourse B indoor spine
            [(33.6382, -84.4293), (33.6434, -84.4293)],  # Concourse D indoor spine
            [(33.6385, -84.4257), (33.6432, -84.4257)],  # Concourse E indoor spine
        ],
        "badges": [
            ((33.6408, -84.4465), -85, -95, "M · MARTA Airport", "#e05a47"),
            ((33.6428, -84.4445), -85, 115, "Bus / Taxi (Domestic)", "#5cc8ff"),
            ((33.6408, -84.4324), 0, -145, "APM · Plane Train (T–A–B–C–D–E–F)", "#a78bfa"),
            ((33.6408, -84.4170), 40, -110, "Bus / Taxi (Intl F)", "#5cc8ff"),
        ],
        "labels": [
            ((33.6435, -84.4445), "DOMESTIC / T"), ((33.6442, -84.4395), "A"), ((33.6442, -84.4358), "B"),
            ((33.6442, -84.4324), "C"), ((33.6442, -84.4293), "D"), ((33.6442, -84.4257), "E"),
            ((33.6438, -84.4202), "INTL / F"),
        ],
        "relief": [(33.6422, -84.4452, "P")],
        "leg_rail": "rail_atl", "leg_metro": "metro_atl", "has_shuttle": False,
    },
    "DEN": {
        "name": "Denver International Airport (DEN)",
        "lat0": 39.8555, "lon0": -104.6735, "rot": 90.0, "scale": 0.56,
        "metro_types": ("subway",), "rail_types": ("rail", "monorail", "light_rail", "tram"),
        "extra_rails": [
            [(39.8469, -104.6740), (39.8495, -104.6738), (39.8538, -104.6738), (39.8587, -104.6737), (39.8630, -104.6737)],  # RTD A Line + AGTS Train
        ],
        "shuttles": [],
        "steps": [(39.8482, -104.6738), (39.8494, -104.6738), (39.8506, -104.6738), (39.8538, -104.6738)],
        "ped_extras": [
            [(39.8469, -104.6740), (39.8482, -104.6738)],  # RTD A Line -> Jeppesen
            [(39.8539, -104.6775), (39.8539, -104.6695)],  # Concourse A indoor
            [(39.8587, -104.6785), (39.8587, -104.6675)],  # Concourse B indoor
            [(39.8630, -104.6775), (39.8630, -104.6675)],  # Concourse C indoor
        ],
        "badges": [
            ((39.8469, -104.6740), -55, -110, "Train · RTD A Line", "#a78bfa"),
            ((39.8495, -104.6712), -30, 125, "Bus / Taxi (Jeppesen)", "#5cc8ff"),
            ((39.8562, -104.6737), 0, -130, "APM · Plane Train (A / B / C)", "#a78bfa"),
        ],
        "labels": [
            ((39.8495, -104.6778), "JEPPESEN TERMINAL"),
            ((39.8539, -104.6795), "CONCOURSE A"),
            ((39.8587, -104.6805), "CONCOURSE B"),
            ((39.8630, -104.6795), "CONCOURSE C"),
        ],
        "relief": [(39.8490, -104.6725, "P")],
        "leg_rail": "rail_den", "leg_metro": None, "has_shuttle": False,
    },
    "DFW": {
        "name": "Dallas/Fort Worth International Airport (DFW)",
        "lat0": 32.8975, "lon0": -97.0402, "rot": 90.0, "scale": 0.49,
        "metro_types": ("light_rail",), "rail_types": ("rail", "monorail"),
        "extra_rails": [],
        "shuttles": [],
        "steps": [(32.8978, -97.0422), (32.8978, -97.0432), (32.8978, -97.0440), (32.8965, -97.0443)],
        "ped_extras": [
            [(32.9045, -97.0385), (32.9045, -97.0365)],  # Terminal A
            [(32.9048, -97.0422), (32.9048, -97.0443)],  # Terminal B
            [(32.8978, -97.0385), (32.8978, -97.0364)],  # Terminal C
            [(32.8898, -97.0382), (32.8898, -97.0363)],  # Terminal E
        ],
        "badges": [
            ((32.9045, -97.0385), 55, -95, "DART Rail / Bus / Taxi (T-A)", "#e05a47"),
            ((32.9048, -97.0422), 55, 105, "TEXRail / Bus / Taxi (T-B)", "#a78bfa"),
            ((32.8978, -97.0385), 0, -105, "Bus / Taxi (T-C)", "#5cc8ff"),
            ((32.8978, -97.0422), 0, 105, "Bus / Taxi (T-D Intl)", "#5cc8ff"),
            ((32.8898, -97.0382), -55, -95, "Bus / Taxi (T-E)", "#5cc8ff"),
            ((32.9015, -97.0404), 0, 0, "APM · Skylink (A–E)", "#a78bfa"),
        ],
        "labels": [
            ((32.9050, -97.0352), "TERMINAL A"), ((32.9050, -97.0458), "TERMINAL B"),
            ((32.8978, -97.0350), "TERMINAL C"), ((32.8978, -97.0458), "TERMINAL D"),
            ((32.8898, -97.0348), "TERMINAL E"),
        ],
        "relief": [(32.8988, -97.0438, "P")],
        "leg_rail": "rail_dfw", "leg_metro": "metro_dfw", "has_shuttle": False,
    },
    "EWR": {
        "name": "Newark Liberty International Airport (EWR)",
        "lat0": 40.6900, "lon0": -74.1815, "rot": 0.0, "scale": 0.44,
        "metro_types": ("subway",), "rail_types": ("rail", "monorail"),
        "extra_rails": [],
        "shuttles": [
            [(40.6845, -74.1862), (40.6873, -74.1907)],  # AirTrain T-A Station <-> New Terminal A shuttle
        ],
        "steps": [(40.6960, -74.1775), (40.6960, -74.1766), (40.6961, -74.1758), (40.6968, -74.1745)],
        "ped_extras": [
            [(40.6907, -74.1766), (40.6903, -74.1755)],  # Terminal B AirTrain/Curb -> Concourse
            [(40.6845, -74.1862), (40.6836, -74.1858)],  # New Terminal A Curb/Shuttle -> Gates
        ],
        "badges": [
            ((40.6960, -74.1775), -135, -55, "AirTrain / Bus / Taxi (T-C)", "#a78bfa"),
            ((40.6907, -74.1766), 140, 20, "AirTrain / Bus / Taxi (T-B)", "#a78bfa"),
            ((40.6845, -74.1862), 140, 55, "Shuttle / Bus / Taxi (T-A)", "#5cc8ff"),
            ((40.6873, -74.1907), -135, -40, "AirTrain EWR (NJ Transit)", "#a78bfa"),
        ],
        "labels": [
            ((40.6975, -74.1758), "TERMINAL C"),
            ((40.6902, -74.1735), "TERMINAL B"),
            ((40.6828, -74.1862), "TERMINAL A"),
        ],
        "relief": [(40.6955, -74.1772, "P")],
        "leg_rail": "rail_ewr", "leg_metro": None, "has_shuttle": True,
    },
    "IAH": {
        "name": "George Bush Intercontinental Airport (IAH)",
        "lat0": 29.9870, "lon0": -95.3418, "rot": 0.0, "scale": 0.56,
        "metro_types": ("subway",), "rail_types": ("rail", "monorail", "light_rail"),
        "extra_rails": [
            [(29.9874, -95.3500), (29.9873, -95.3456), (29.9874, -95.3390), (29.9872, -95.3335)],  # Skyway & Subway APM
        ],
        "shuttles": [],
        "steps": [(29.9862, -95.3392), (29.9868, -95.3392), (29.9873, -95.3392), (29.9882, -95.3392)],
        "ped_extras": [
            [(29.9873, -95.3500), (29.9866, -95.3501)],  # T-A
            [(29.9873, -95.3456), (29.9858, -95.3456)],  # T-B
            [(29.9872, -95.3335), (29.9880, -95.3338)],  # T-D
            [(29.9872, -95.3335), (29.9851, -95.3338)],  # T-E
        ],
        "badges": [
            ((29.9868, -95.3501), -95, 115, "Bus / Taxi (T-A)", "#5cc8ff"),
            ((29.9860, -95.3456), -40, 125, "Bus / Taxi (T-B)", "#5cc8ff"),
            ((29.9862, -95.3392), 20, 125, "Bus / Taxi (T-C)", "#5cc8ff"),
            ((29.9872, -95.3335), 115, 95, "Bus / Taxi (T-D/E Intl)", "#5cc8ff"),
            ((29.9874, -95.3422), 0, -120, "APM · Skyway & Subway (A–E)", "#a78bfa"),
        ],
        "labels": [
            ((29.9850, -95.3501), "T-A"), ((29.9845, -95.3456), "T-B"),
            ((29.9896, -95.3392), "TERMINAL C"), ((29.9892, -95.3338), "T-D"), ((29.9840, -95.3338), "T-E"),
        ],
        "relief": [(29.9865, -95.3385, "P")],
        "leg_rail": "rail_iah", "leg_metro": None, "has_shuttle": False,
    },
    "LAX": {
        "name": "Los Angeles International Airport (LAX)",
        "lat0": 33.9436, "lon0": -118.4048, "rot": 0.0, "scale": 0.56,
        "metro_types": ("subway",), "rail_types": ("rail", "monorail"),
        "extra_rails": [],
        "shuttles": [
            [(33.9455, -118.3990), (33.9455, -118.4070), (33.9436, -118.4080), (33.9415, -118.4070), (33.9415, -118.3990)],  # LAX Terminal Loop Shuttle
        ],
        "steps": [(33.9436, -118.4082), (33.9436, -118.4090), (33.9436, -118.4098), (33.9436, -118.4145)],
        "ped_extras": [
            [(33.9456, -118.4008), (33.9465, -118.4008)],  # T1
            [(33.9456, -118.4040), (33.9463, -118.4040)],  # T2
            [(33.9453, -118.4067), (33.9460, -118.4067)],  # T3
            [(33.9420, -118.4068), (33.9408, -118.4068)],  # T4
            [(33.9420, -118.4038), (33.9410, -118.4038)],  # T5
            [(33.9420, -118.4005), (33.9410, -118.4005)],  # T6/T7
        ],
        "badges": [
            ((33.9456, -118.4008), 85, -105, "Bus / FlyAway / LAX-it (T1–T3)", "#5cc8ff"),
            ((33.9436, -118.4082), 130, -10, "Shuttle / Bus / Taxi (TBIT)", "#e05a47"),
            ((33.9420, -118.4038), 80, 120, "Bus / Taxi / Shuttle (T4–T8)", "#5cc8ff"),
            ((33.9436, -118.4145), -15, -110, "Midfield Satellite (MSC)", "#a78bfa"),
        ],
        "labels": [
            ((33.9472, -118.4008), "T1"), ((33.9472, -118.4040), "T2"), ((33.9470, -118.4068), "T3"),
            ((33.9436, -118.4105), "TBIT"), ((33.9436, -118.4152), "MSC"),
            ((33.9396, -118.4068), "T4"), ((33.9398, -118.4038), "T5"), ((33.9398, -118.4005), "T6–T8"),
        ],
        "relief": [(33.9430, -118.4085, "P")],
        "leg_rail": "rail_lax", "leg_metro": None, "has_shuttle": True,
    },
    "MIA": {
        "name": "Miami International Airport (MIA)",
        "lat0": 25.7948, "lon0": -80.2765, "rot": 0.0, "scale": 0.56,
        "metro_types": ("subway",), "rail_types": ("rail", "monorail"),
        "extra_rails": [],
        "shuttles": [],
        "steps": [(25.7952, -80.2770), (25.7962, -80.2778), (25.7968, -80.2785), (25.7975, -80.2815)],
        "ped_extras": [
            [(25.7952, -80.2770), (25.7951, -80.2798), (25.7952, -80.2838)],  # Concourse E & Satellite
            [(25.7942, -80.2775), (25.7931, -80.2803)],  # Concourse F
            [(25.7938, -80.2765), (25.7922, -80.2765)],  # Concourse H
            [(25.7938, -80.2752), (25.7922, -80.2743)],  # Concourse J
        ],
        "badges": [
            ((25.7952, -80.2770), 135, -35, "APM · MIA Mover (Metrorail)", "#a78bfa"),
            ((25.7965, -80.2755), 140, -105, "Bus / Taxi (North D)", "#5cc8ff"),
            ((25.7938, -80.2760), 155, 85, "Bus / Taxi (South H/J)", "#5cc8ff"),
            ((25.7970, -80.2640), 0, -90, "Metrorail / Tri-Rail (MIC)", "#e05a47"),
        ],
        "labels": [
            ((25.7985, -80.2805), "NORTH · D (SKYTRAIN)"), ((25.7956, -80.2845), "E SAT"),
            ((25.7928, -80.2812), "F"), ((25.7916, -80.2785), "G"),
            ((25.7915, -80.2765), "H"), ((25.7915, -80.2740), "J"),
        ],
        "relief": [(25.7958, -80.2765, "P")],
        "leg_rail": "rail_mia", "leg_metro": "metro_mia", "has_shuttle": False,
    },
    "ORD": {
        "name": "Chicago O'Hare International Airport (ORD)",
        "lat0": 41.9768, "lon0": -87.9005, "rot": 0.0, "scale": 0.56,
        "metro_types": ("subway",), "rail_types": ("rail", "light_rail", "monorail"),
        "extra_rails": [],
        "shuttles": [],
        "steps": [(41.9784, -87.9045), (41.9792, -87.9055), (41.9797, -87.9064), (41.9810, -87.9080)],
        "ped_extras": [
            [(41.9773, -87.9049), (41.9752, -87.9062)],  # T2 -> Concourse E/F
            [(41.9771, -87.9018), (41.9755, -87.9008)],  # T3 -> Concourse H/K
            [(41.9750, -87.8902), (41.9758, -87.8895)],  # T5 Intl ATS -> Concourse M
        ],
        "badges": [
            ((41.9778, -87.9032), -20, -130, "M · CTA Blue Line (T1–T3)", "#e05a47"),
            ((41.9792, -87.9055), -145, -45, "ATS / Bus / Taxi (T1)", "#a78bfa"),
            ((41.9773, -87.9049), -165, 55, "Bus / Taxi (T2)", "#5cc8ff"),
            ((41.9771, -87.9018), 115, -85, "ATS / Bus / Taxi (T3)", "#5cc8ff"),
            ((41.9750, -87.8902), 85, -105, "ATS / Bus / Taxi (T5 Intl)", "#a78bfa"),
        ],
        "labels": [
            ((41.9806, -87.9068), "TERMINAL 1"), ((41.9740, -87.9070), "TERMINAL 2"),
            ((41.9742, -87.9000), "TERMINAL 3"), ((41.9765, -87.8888), "TERMINAL 5 (INTL)"),
        ],
        "relief": [(41.9780, -87.9040, "P")],
        "leg_rail": "rail_ord", "leg_metro": "metro_ord", "has_shuttle": False,
    },
    "SFO": {
        "name": "San Francisco International Airport (SFO)",
        "lat0": 37.6158, "lon0": -122.3872, "rot": 0.0, "scale": 0.66,
        "metro_types": ("subway",), "rail_types": ("rail", "monorail"),
        "extra_rails": [],
        "shuttles": [],
        "steps": [(37.6162, -122.3915), (37.6158, -122.3895), (37.6164, -122.3898), (37.6178, -122.3914)],
        "ped_extras": [
            [(37.6158, -122.3895), (37.6146, -122.3888), (37.6128, -122.3895)],  # Intl Boarding Area A
            [(37.6152, -122.3857), (37.6140, -122.3849)],  # Harvey Milk T1
            [(37.6168, -122.3842), (37.6172, -122.3826)],  # Terminal 2
            [(37.6175, -122.3866), (37.6191, -122.3868)],  # Terminal 3
        ],
        "badges": [
            ((37.6162, -122.3915), -135, -35, "M · BART SFO Station", "#e05a47"),
            ((37.6158, -122.3895), -135, 95, "AirTrain / Bus / Taxi (Intl)", "#a78bfa"),
            ((37.6152, -122.3857), 95, 115, "AirTrain / Bus / Taxi (T1)", "#5cc8ff"),
            ((37.6168, -122.3842), 145, -15, "AirTrain / Bus / Taxi (T2)", "#5cc8ff"),
            ((37.6175, -122.3866), 85, -115, "AirTrain / Bus / Taxi (T3)", "#a78bfa"),
        ],
        "labels": [
            ((37.6158, -122.3888), "INTL"), ((37.6124, -122.3898), "GATES A"),
            ((37.6184, -122.3918), "GATES G"), ((37.6132, -122.3848), "T1"),
            ((37.6175, -122.3818), "T2"), ((37.6198, -122.3868), "T3"),
        ],
        "relief": [(37.6148, -122.3898, "P")],
        "leg_rail": "rail_sfo", "leg_metro": "metro_sfo", "has_shuttle": False,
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
        "rail_atl": "Plane Train APM (T–F)", "metro_atl": "MARTA Rail (Airport)",
        "rail_den": "RTD A Line & Concourse Train (APM)",
        "rail_dfw": "Skylink APM & TEXRail", "metro_dfw": "DART Orange Line",
        "rail_ewr": "AirTrain EWR & NJ Transit",
        "rail_iah": "Skyway & Subway APM (A–E)",
        "rail_lax": "Automated People Mover (APM)",
        "rail_mia": "MIA Mover & Skytrain APM", "metro_mia": "Metrorail / Tri-Rail (MIC)",
        "rail_ord": "Airport Transit System (ATS)", "metro_ord": "CTA Blue Line (O'Hare)",
        "rail_sfo": "AirTrain SFO (APM)", "metro_sfo": "BART Rail (SFO Station)",
    },
    "fr": {
        "road": "Accès route (voiture / taxi / bus)", "shuttle": "Navette aéroport",
        "route": "Chemin piéton 1 → 4", "term": "Terminaux", "relief": "Aire canine (avant/après sécurité)",
        "rail_atl": "Plane Train APM (T–F)", "metro_atl": "Métro MARTA (Airport)",
        "rail_den": "Train RTD A Line & APM",
        "rail_dfw": "Skylink APM & TEXRail", "metro_dfw": "Métro léger DART",
        "rail_ewr": "AirTrain EWR & NJ Transit",
        "rail_iah": "Skyway & Subway APM (A–E)",
        "rail_lax": "Navette ferroviaire (APM)",
        "rail_mia": "MIA Mover & Skytrain APM", "metro_mia": "Metrorail / Tri-Rail (MIC)",
        "rail_ord": "Airport Transit System (ATS)", "metro_ord": "Métro CTA Blue Line",
        "rail_sfo": "AirTrain SFO (APM)", "metro_sfo": "Métro BART (gare SFO)",
    },
    "de": {
        "road": "Straßenzugang (Auto / Taxi / Bus)", "shuttle": "Flughafen-Shuttle",
        "route": "Fußweg 1 → 4", "term": "Terminals", "relief": "Tier-Auslauf (vor/nach Kontrolle)",
        "rail_atl": "Plane Train APM (T–F)", "metro_atl": "MARTA U-Bahn",
        "rail_den": "RTD A Line & Flughafenbahn (APM)",
        "rail_dfw": "Skylink APM & TEXRail", "metro_dfw": "DART Stadtbahn",
        "rail_ewr": "AirTrain EWR & NJ Transit",
        "rail_iah": "Skyway & Subway APM (A–E)",
        "rail_lax": "Flughafenbahn (APM)",
        "rail_mia": "MIA Mover & Skytrain APM", "metro_mia": "Metrorail / Tri-Rail (MIC)",
        "rail_ord": "Airport Transit System (ATS)", "metro_ord": "CTA Blue Line U-Bahn",
        "rail_sfo": "AirTrain SFO (APM)", "metro_sfo": "BART-Bahn (SFO)",
    },
    "es": {
        "road": "Acceso por carretera (coche / taxi / bus)", "shuttle": "Lanzadera aeropuerto",
        "route": "Ruta peatonal 1 → 4", "term": "Terminales", "relief": "Área de alivio (antes/después seg.)",
        "rail_atl": "Plane Train APM (T–F)", "metro_atl": "Metro MARTA",
        "rail_den": "Tren RTD A Line y APM",
        "rail_dfw": "Skylink APM y TEXRail", "metro_dfw": "Tren ligero DART",
        "rail_ewr": "AirTrain EWR y NJ Transit",
        "rail_iah": "Skyway y Subway APM (A–E)",
        "rail_lax": "Tren del aeropuerto (APM)",
        "rail_mia": "MIA Mover y Skytrain APM", "metro_mia": "Metrorail / Tri-Rail (MIC)",
        "rail_ord": "Airport Transit System (ATS)", "metro_ord": "Metro CTA Blue Line",
        "rail_sfo": "AirTrain SFO (APM)", "metro_sfo": "Metro BART (estación SFO)",
    },
    "it": {
        "road": "Accesso stradale (auto / taxi / bus)", "shuttle": "Navetta aeroportuale",
        "route": "Percorso pedonale 1 → 4", "term": "Terminal", "relief": "Area pet relief (prima/dopo sic.)",
        "rail_atl": "Plane Train APM (T–F)", "metro_atl": "Metro MARTA",
        "rail_den": "Treno RTD A Line e APM",
        "rail_dfw": "Skylink APM e TEXRail", "metro_dfw": "Metro leggera DART",
        "rail_ewr": "AirTrain EWR e NJ Transit",
        "rail_iah": "Skyway e Subway APM (A–E)",
        "rail_lax": "Treno aeroportuale (APM)",
        "rail_mia": "MIA Mover e Skytrain APM", "metro_mia": "Metrorail / Tri-Rail (MIC)",
        "rail_ord": "Airport Transit System (ATS)", "metro_ord": "Metro CTA Blue Line",
        "rail_sfo": "AirTrain SFO (APM)", "metro_sfo": "Metro BART (stazione SFO)",
    },
    "ja": {
        "road": "道路アクセス（車・タクシー・バス）", "shuttle": "空港シャトル",
        "route": "徒歩ルート 1 → 4", "term": "ターミナル", "relief": "ペットトイレ（保安検査前後）",
        "rail_atl": "Plane Train APM（T–F）", "metro_atl": "MARTA地下鉄",
        "rail_den": "RTD Aライン・空港APM",
        "rail_dfw": "Skylink APM・TEXRail", "metro_dfw": "DARTライトレール",
        "rail_ewr": "AirTrain EWR・NJ Transit",
        "rail_iah": "Skyway・Subway APM（A–E）",
        "rail_lax": "空港APM連絡列車",
        "rail_mia": "MIA Mover・Skytrain APM", "metro_mia": "Metrorail・Tri-Rail（MIC）",
        "rail_ord": "空港連絡列車（ATS）", "metro_ord": "CTAブルーライン",
        "rail_sfo": "AirTrain SFO（APM）", "metro_sfo": "BART（SFO駅）",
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
        html = re.sub(r'pcc2-airport-map\.css(\?v=[^"]*)?', 'pcc2-airport-map.css?v=20261224lot3a', html)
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
