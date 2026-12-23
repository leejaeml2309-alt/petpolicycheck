#!/usr/bin/env python3
"""Build topology-preserving simplified SVG paths for PT / CH / NL from Natural Earth 10m admin-1 (public domain).
Shared borders stay identical because simplification is done on a shared vertex grid (same input vertex -> same output vertex)."""
import json, math, sys

G = "/workspace/pr58-geo"

PT_GROUPS = {
    "norte":    ["PT-16", "PT-03", "PT-13", "PT-17", "PT-04"],
    "centro":   ["PT-01", "PT-18", "PT-09", "PT-06", "PT-05", "PT-10", "PT-14"],
    "lisboa":   ["PT-11", "PT-15"],
    "alentejo": ["PT-12", "PT-07", "PT-02"],
    "algarve":  ["PT-08"],
}
# Switzerland: 9 regions = the cantons named by Marc, other cantons grouped with their nearest named neighbour region
CH_GROUPS = {
    "geneva":     ["CH-GE"],
    "vaud":       ["CH-VD", "CH-FR", "CH-NE", "CH-JU"],
    "valais":     ["CH-VS"],
    "bern":       ["CH-BE", "CH-SO"],
    "basel":      ["CH-BS", "CH-BL"],
    "lucerne":    ["CH-LU", "CH-ZG", "CH-UR", "CH-SZ", "CH-OW", "CH-NW", "CH-GL"],
    "zurich":     ["CH-ZH", "CH-AG", "CH-SH", "CH-TG", "CH-SG", "CH-AR", "CH-AI"],
    "ticino":     ["CH-TI"],
    "graubunden": ["CH-GR"],
}

def rings_of(geom):
    if geom["type"] == "Polygon":
        return [geom["coordinates"]]
    return geom["coordinates"]

def load(path, group_of):
    d = json.load(open(path))
    feats = []
    for f in d["features"]:
        iso = f["properties"].get("region") or f["properties"]["iso_3166_2"]
        g = group_of(iso, f["properties"])
        if g is None:
            continue
        feats.append((g, iso, rings_of(f["geometry"])))
    return feats

def key(p):
    return (round(p[0], 3), round(p[1], 3))

def dp(points, tol):
    if len(points) < 3:
        return points
    def dist(p, a, b):
        (x, y), (x1, y1), (x2, y2) = p, a, b
        dx, dy = x2 - x1, y2 - y1
        if dx == 0 and dy == 0:
            return math.hypot(x - x1, y - y1)
        t = max(0, min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)))
        return math.hypot(x - (x1 + t * dx), y - (y1 + t * dy))
    dmax, idx = 0, 0
    for i in range(1, len(points) - 1):
        dd = dist(points[i], points[0], points[-1])
        if dd > dmax:
            dmax, idx = dd, i
    if dmax > tol:
        return dp(points[: idx + 1], tol)[:-1] + dp(points[idx:], tol)
    return [points[0], points[-1]]

def signed_area(r):
    a = 0
    for i in range(len(r) - 1):
        a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]
    return a / 2

class Topo:
    """Split rings into arcs at junctions (points where neighbourhood changes) so shared borders simplify identically."""
    def __init__(self, feats):
        self.feats = feats
        self.unit_rings = []  # (unit_idx, group, ring_keys list)
        for ui, (g, iso, polys) in enumerate(feats):
            for poly in polys:
                for ring in poly:
                    ks = []
                    for p in ring:
                        k = key(p)
                        if not ks or ks[-1] != k:
                            ks.append(k)
                    if ks[0] != ks[-1]:
                        ks.append(ks[0])
                    self.unit_rings.append((ui, g, ks))
        self.nb = {}
        for ui, g, ks in self.unit_rings:
            for k in set(ks):
                self.nb.setdefault(k, set()).add(ui)

    def build(self, tol):
        arcs_cache = {}
        out = {}
        for ui, g, ks in self.unit_rings:
            n = len(ks) - 1  # closed
            sig = [frozenset(self.nb[k]) for k in ks[:n]]
            # junction = point whose neighbour-set differs from previous
            junct = [i for i in range(n) if sig[i] != sig[i - 1]]
            ring_pts = ks[:n]
            if not junct:
                # island ring without junctions: split at two extreme points
                i0 = min(range(n), key=lambda i: (ring_pts[i][0], ring_pts[i][1]))
                i1 = max(range(n), key=lambda i: (ring_pts[i][0], ring_pts[i][1]))
                junct = sorted({i0, i1})
                if len(junct) < 2:
                    junct = [0, n // 2]
            pieces = []
            for j, start in enumerate(junct):
                end = junct[(j + 1) % len(junct)]
                seg = []
                i = start
                while True:
                    seg.append(ring_pts[i])
                    if i == end and seg[0] != ring_pts[i] or (i == end and len(seg) > 1):
                        break
                    i = (i + 1) % n
                    if len(seg) > n + 1:
                        break
                pieces.append(seg)
            pts = []
            for seg in pieces:
                fwd = tuple(seg)
                rev = tuple(reversed(seg))
                canon = min(fwd, rev)
                if canon not in arcs_cache:
                    arcs_cache[canon] = dp(list(canon), tol)
                simp = arcs_cache[canon]
                if fwd != canon:
                    simp = list(reversed(simp))
                if pts:
                    pts.extend(simp[1:])
                else:
                    pts.extend(simp)
            if pts[0] != pts[-1]:
                pts.append(pts[0])
            out.setdefault(ui, []).append(pts)
        return out

def proj_factory(all_pts, box, pad):
    xs = [p[0] for p in all_pts]; ys = [p[1] for p in all_pts]
    minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
    x0, y0, x1, y1 = box
    W, H = (x1 - x0 - 2 * pad), (y1 - y0 - 2 * pad)
    s = min(W / (maxx - minx), H / (maxy - miny))
    ox = x0 + pad + (W - (maxx - minx) * s) / 2
    oy = y0 + pad + (H - (maxy - miny) * s) / 2
    def P(p):
        return (ox + (p[0] - minx) * s, oy + (maxy - p[1]) * s)
    return P, s

def path_of(rings, P, min_area=0.0):
    parts = []
    for r in rings:
        pr = [P(p) for p in r]
        if abs(signed_area(pr)) < min_area:
            continue
        parts.append("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in pr) + "Z")
    return "".join(parts)

def centroid_label(rings, P):
    # pole of inaccessibility approximation: centroid of largest ring
    best, ba = None, -1
    for r in rings:
        pr = [P(p) for p in r]
        a = abs(signed_area(pr))
        if a > ba:
            ba, best = a, pr
    A = cx = cy = 0
    for i in range(len(best) - 1):
        x0, y0 = best[i]; x1, y1 = best[i + 1]
        cr = x0 * y1 - x1 * y0
        A += cr; cx += (x0 + x1) * cr; cy += (y0 + y1) * cr
    if abs(A) < 1e-9:
        return best[0]
    return (cx / (3 * A), cy / (3 * A))

def merc(lon, lat):
    R = 6378137.0
    return (R * math.radians(lon), R * math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)))

def build(name, feats, groups_order, tol, box, pad, min_area):
    topo = Topo(feats)
    simp = topo.build(tol)
    allpts = [p for rings in simp.values() for r in rings for p in r]
    P, s = proj_factory(allpts, box, pad)
    res = {}
    for gi, g in enumerate(groups_order):
        rings = []
        for ui, (gg, iso, _) in enumerate(feats):
            if gg == g:
                rings.extend(simp.get(ui, []))
        res[g] = {"d": path_of(rings, P, min_area), "label": [round(v, 1) for v in centroid_label(rings, P)], "rings": len(rings)}
    proj = lambda lon, lat: [round(v, 1) for v in P(merc(lon, lat))]
    return res, proj, P

if __name__ == "__main__":
    out = {}
    # Portugal mainland
    def pt_group(iso, p):
        for g, lst in PT_GROUPS.items():
            if iso in lst:
                return g
        return None
    pt = load(f"{G}/pt-main-merc.json", lambda iso, p: iso)
    res, proj, _ = build("pt", pt, list(PT_GROUPS), tol=900, box=(215, 8, 640, 612), pad=10, min_area=2)
    out["portugal"] = {"regions": res, "cities": {n: proj(*ll) for n, ll in {
        "Lisbon": (-9.1393, 38.7223), "Porto": (-8.6291, 41.1579), "Faro": (-7.9304, 37.0194),
        "Coimbra": (-8.4292, 40.2033), "Sintra": (-9.3817, 38.8029)}.items()},
        "airports": {c: proj(*ll) for c, ll in {"LIS": (-9.1342, 38.7742), "OPO": (-8.6814, 41.2481), "FAO": (-7.9659, 37.0144)}.items()}}
    # islands
    isl = load(f"{G}/pt-isl-merc.json", lambda iso, p: p.get("region"))
    def drop_far(feats, g):
        # Madeira: drop the distant Selvagens (~30.1 N) so Madeira + Porto Santo fill the inset.
        out = []
        for gg, iso, rings in feats:
            if g == "madeira":
                rings = [r for r in rings if max(c[1] for c in r[0]) > 3600000]
            out.append((gg, iso, rings))
        return out
    for g, box in [("azores", (12, 22, 232, 200)), ("madeira", (12, 404, 232, 596))]:
        sub = drop_far([f for f in isl if f[0] == g], g)
        r2, p2, _ = build(g, sub, [g], tol=500, box=box, pad=22, min_area=0.6)
        out["portugal"]["regions"][g] = r2[g]
        if g == "madeira":
            out["portugal"]["islands_proj_madeira_fnc"] = p2(-16.7745, 32.6979)
    # Switzerland
    def ch_group(iso, p):
        for g, lst in CH_GROUPS.items():
            if iso in lst:
                return g
        return None
    ch = load(f"{G}/ch-merc.json", lambda iso, p: iso)
    res, proj, _ = build("ch", ch, list(CH_GROUPS), tol=650, box=(8, 8, 752, 482), pad=10, min_area=2)
    out["switzerland"] = {"regions": res, "cities": {n: proj(*ll) for n, ll in {
        "Bern": (7.4474, 46.9480), "Zurich": (8.5417, 47.3769), "Geneva": (6.1432, 46.2044), "Basel": (7.5886, 47.5596),
        "Lucerne": (8.3093, 47.0502), "Interlaken": (7.8632, 46.6863), "Zermatt": (7.7491, 46.0207)}.items()},
        "airports": {c: proj(*ll) for c, ll in {"ZRH": (8.5492, 47.4647), "GVA": (6.1092, 46.2381), "BSL": (7.5299, 47.5896)}.items()}}
    # Netherlands
    nl = load(f"{G}/nl-merc.json", lambda iso, p: p["name_en"].lower().replace(" ", "-"))
    order = [f[0] for f in nl]
    res, proj, _ = build("nl", nl, order, tol=650, box=(8, 8, 592, 612), pad=10, min_area=1.5)
    out["netherlands"] = {"regions": res, "cities": {n: proj(*ll) for n, ll in {
        "Amsterdam": (4.9041, 52.3676), "Rotterdam": (4.4777, 51.9244), "The Hague": (4.3007, 52.0705),
        "Utrecht": (5.1214, 52.0907), "Eindhoven": (5.4697, 51.4416), "Maastricht": (5.6909, 50.8514)}.items()},
        "airports": {c: proj(*ll) for c, ll in {"AMS": (4.7639, 52.3086), "RTM": (4.4372, 51.9569), "EIN": (5.3745, 51.4501)}.items()}}
    json.dump(out, open(f"{G}/geo-paths.json", "w"), indent=1)
    for c, v in out.items():
        print(c, {g: (len(r["d"]), r["rings"]) for g, r in v["regions"].items()})
        print("   cities", v["cities"]); print("   airports", v["airports"])
