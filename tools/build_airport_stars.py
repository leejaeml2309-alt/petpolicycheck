#!/usr/bin/env python3
"""Snowflake Airport /airlines/: three regional stars (Marc 08/12 and 11/12/2026, lot urgent 11/12).

WDDE-210 (24/12/2026): all 67 live airlines (Spirit ceased operations on 2 May 2026 and stays out),
airy geometry that grows with the labels, and the same Snowflake Airport on the 6 localized
/airlines/ index pages (es it fr ko ja de).

Reads the airline records from site/airlines/data/airport-snowflake.json (written by the airline
lots; --refresh-data re-extracts the legacy records only, never used here), replaces the map <svg>
inside #sf-stage, #snowflake-data, the counts, the A-Z directory and the stars list of
site/airlines/index.html, rebuilds the Snowflake block of the localized index pages, then mirrors
every touched file to static/. Regions, order and short labels live in tools/airport_stars.json.

Rules kept by construction:
- three identical stars (same size, same 6 branches, same gate slots), one distinct colour per star;
- airlines fill the 6 branches in turn (gate 1 of every branch first), so planes stay evenly spread;
- one airline = one plane: a slug listed twice, missing from the data, or a data entry left out fails;
- desktop shows the stars in a row, mobile (<= 820 px) stacks them (layout switched by the page JS
  from data-row / data-col, no second SVG);
- labels: horizontal, never clipped (cell margins computed from the longest label) and never
  overlapping on load (checked geometrically with conservative text metrics; the build fails otherwise).
Never runs build.py, never deletes anything.
"""
import html, json, math, os, re, shutil, sys, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE, STATIC = os.path.join(ROOT, 'site'), os.path.join(ROOT, 'static')
PAGE = 'airlines/index.html'
DATA_REL = 'airlines/data/airport-snowflake.json'
CFG = json.load(open(os.path.join(ROOT, 'tools', 'airport_stars.json'), encoding='utf-8'))
LANGS = ['es', 'it', 'fr', 'ko', 'ja', 'de']
PLANE = ('M0,-13 C1.6,-13 2.4,-11 2.4,-8.5 L2.4,-3 L13,3 L13,5.6 L2.4,2.6 L2.2,8.6 L5.6,11.2 L5.6,13 L0,11.8 '
         'L-5.6,13 L-5.6,11.2 L-2.2,8.6 L-2.4,2.6 L-13,5.6 L-13,3 L-2.4,-3 L-2.4,-8.5 C-2.4,-11 -1.6,-13 0,-13 Z')
# one star, local coordinates around (0, 0)
HALL = 44.0
BR = 6
ANG = [-90 + 60 * k for k in range(BR)]   # screen degrees, 0 = right, 90 = down
LAB_FS, GATE_FS = 36.0, 25.2               # label / gate-number font sizes (CSS .sf-svg--stars)
LAB_OFF = 34.0                            # diagonal-branch label offset from the plane centre
VLAB_OFF = 26.0                           # vertical-branch label: left edge distance from the plane centre (> pad r 15 + margin)
                           # label start distance from the plane centre
RING_STEP = 122
RINGS_OUT = [226.0, 348.0, 470.0]          # outer ring radius
MIN_GAP = 5.0                             # min gap between two label boxes (SVG units)
EDGE = 14.0                               # min gap between a label/title and the cell edge

def f(x): return ('%.1f' % x).rstrip('0').rstrip('.')

# ---------- conservative text metrics (SVG units) ----------
def char_w(ch, fs):
    if unicodedata.east_asian_width(ch) in ('W', 'F'): return 1.0 * fs
    if ch == ' ': return 0.30 * fs
    if ch in "iljtfIrI.,:;'’|!()[]": return 0.36 * fs
    if ch in 'mwMW@': return 0.90 * fs
    if ch.isdigit(): return 0.60 * fs
    if ch.isupper(): return 0.74 * fs
    return 0.60 * fs

def text_w(s, fs): return sum(char_w(c, fs) for c in s)

def label_w(gate, short):
    # gate tspan (smaller font) + space + name, 600 weight: add 4% safety
    return (text_w(gate + ' ', GATE_FS) + text_w(short, LAB_FS)) * 1.04 + 3

# ---------- data ----------
def normalize(a):
    """Compact records written by the recent airline lots (dims / fee / hold.text) -> modal schema."""
    a = json.loads(json.dumps(a))
    c, h = a['cabin'], a['hold']
    if 'dims' in c or 'fee' in c:
        dims, fee = c.pop('dims', None), c.pop('fee', None)
        c.setdefault('size', dims or '')
        c.setdefault('size_cabin', [dims] if dims else [])
        c.setdefault('weight_cabin', [c['weight']] if c.get('weight') else [])
        c.setdefault('carrier_type', [])
        if fee and fee != 'Not applicable':
            c['pets_in_cabin'] = (c.get('pets_in_cabin') or '') + ' · Fee: ' + fee
        if c.get('weight') is None: c['weight'] = ''
    if 'text' in h:
        txt = h.pop('text', None)
        snub = h.get('snub')
        h['option'] = txt or ''
        h.setdefault('crate', [])
        h.setdefault('size_hold', [])
        h.setdefault('weight_hold', [])
        h.setdefault('breed', snub or '')
        h.setdefault('seasonal', '')
        h.setdefault('season_notes', [])
        h.setdefault('route', '')
    if 'snub' in h and isinstance(h['snub'], str):
        h['snub'] = None
    if a['slug'] in CFG.get('suspended', []):
        a['suspended'] = True
    return a

def load_data():
    return [normalize(a) for a in json.load(open(os.path.join(SITE, DATA_REL), encoding='utf-8'))]

# ---------- geometry ----------
class Star:
    pass

GLOBAL_RINGS = [1]

def ring_layout(n_on_branch):
    """rings used = max planes on one branch; radii spread evenly from the inner gate outward."""
    k = max(1, n_on_branch, GLOBAL_RINGS[0])
    outer = RINGS_OUT[min(k, 3) - 1] if k <= 3 else max(RINGS_OUT[2], 118.0 + 88.0 * (k - 1))
    inner = 118.0
    if k == 1: return [inner]
    return [inner + (outer - inner) * s / (k - 1) for s in range(k)]

def plane_positions(slugs):
    per = [len(slugs[b::BR]) for b in range(BR)]
    radii = ring_layout(max(per))
    out = []
    for i, slug in enumerate(slugs):
        b, slot = i % BR, i // BR
        out.append((slug, b, slot, radii[slot]))
    return out, radii

def label_geom(ang, px, py, w, r=None, slot=None, key=None):
    # Marc 24/12/2026 (ask-wyfoy6): no label may be crossed by a branch line or a plane circle.
    # Diagonal branches: labels beside the plane on the outer-horizontal side, shifted vertically AWAY
    # from their own spoke (2h/10h below the plane, 4h/8h above it) -> exact left/right mirror symmetry.
    # Vertical branches (12h/6h): labels beside the plane on the right (text-anchor start, left edge
    # > pad radius + margin). Exceptions where the neighbouring diagonal planes sit right next to the
    # innermost vertical plane: E1/P1 (12h) lifted above, the innermost 6h planes lowered, and the
    # second 6h plane of each star lowered a little so it clears the lowered Southwest label.
    fs = LAB_FS
    inner = slot == 0
    if ang == -90:
        anc, lx = 'start', px + VLAB_OFF
        ly = py - (1.75 if inner and key in ('E', 'P') else 0.65) * fs
    elif ang == 90:
        anc, lx = 'start', px + VLAB_OFF
        if inner:
            k = 2.28
        elif slot == 1:
            k = 1.15
        else:
            k = 0.35
        ly = py + k * fs
    elif ang in (-30, 30):
        anc, lx = 'start', px + LAB_OFF
        ly = py + (0.95 * fs if ang == -30 else -0.66 * fs)
    else:
        anc, lx = 'end', px - LAB_OFF
        ly = py + (0.95 * fs if ang == 210 else -0.66 * fs)
    x0 = lx if anc == 'start' else (lx - w if anc == 'end' else lx - w / 2)
    return anc, lx, ly, (x0, ly - 0.82 * fs, x0 + w, ly + 0.26 * fs)

def star_svg(reg, by, planes_word, key_titles):
    key, color, slugs = reg['key'], reg['color'], reg['slugs']
    pos, radii = plane_positions(slugs)
    outer = radii[-1]
    cap = outer + 24
    out = ['<g class="sf-star" data-c="%s" style="--sc:%s" data-row-t="" data-col-t="">' % (key, color)]
    out.append('<g class="sf-deco" aria-hidden="true">')
    ring = ' '.join('%s,%s' % (f(cap * math.cos(math.radians(a))), f(cap * math.sin(math.radians(a)))) for a in ANG)
    out.append('<polygon points="%s" class="sf-ring"/><circle r="%d" class="sf-ring2"/></g>' % (ring, HALL + 26))
    for k, a in enumerate(ANG):
        out.append('<g class="sf-pier" data-c="%s" transform="rotate(%d)"><line x1="%s" y1="0" x2="%s" y2="0" class="sf-spine"/>'
                   '<line x1="%s" y1="0" x2="%s" y2="%s" class="sf-arm"/><line x1="%s" y1="0" x2="%s" y2="%s" class="sf-arm"/>'
                   '<circle cx="%s" cy="0" r="5" class="sf-cap"/></g>' % (
                       key, a, f(HALL), f(cap), f(cap - 18), f(cap - 18 + 12 * math.cos(math.radians(60))), f(12 * math.sin(math.radians(60))),
                       f(cap - 18), f(cap - 18 + 12 * math.cos(math.radians(60))), f(-12 * math.sin(math.radians(60))), f(cap)))
    out.append('<g class="sf-hall" aria-hidden="true"><circle r="%d" class="sf-hall-c"/><circle r="%d" class="sf-hall-i"/>'
               '<text y="-2" class="sf-hall-k">%s</text><text y="16" class="sf-hall-n">%d %s</text></g>' % (HALL, HALL - 9, key, len(slugs), html.escape(planes_word)))
    title = '%s · %s' % (key, key_titles[key])
    out.append('<text x="0" y="%s" class="sf-conc" text-anchor="middle">%s</text>' % (f(-cap - 64), html.escape(title)))
    out.append('<g class="sf-planes">')
    boxes = []
    susp = set(CFG.get('suspended', []))
    for i, (slug, b, slot, r) in enumerate(pos):
        ang = ANG[b]; a = math.radians(ang); d = (math.cos(a), math.sin(a))
        px, py = r * d[0], r * d[1]
        A = by[slug]
        cls = 'yes' if A['cabin']['status'] == 'Yes' else ('no' if A['cabin']['status'] == 'No' else 'tbc')
        if slug in susp: cls += ' is-susp'
        gate = '%s%d' % (key, i + 1)
        short = CFG['short'][slug]
        w = label_w(gate, short)
        anc, lx, ly, box = label_geom(ang, px, py, w, r, slot, key)
        boxes.append((slug, box))
        extra = ' data-susp="1"' if slug in susp else ''
        out.append('<a class="sf-plane is-%s" href="%s.html" data-slug="%s" data-name="%s" data-short="%s"%s aria-label="%s — open cabin and hold rules">'
                   '<g transform="translate(%s %s) rotate(%s)"><circle r="15" class="sf-pad"/><path d="%s" class="sf-ac" transform="scale(.9)"/></g>'
                   '<text x="%s" y="%s" text-anchor="%s" class="sf-lab"><tspan class="sf-gate">%s </tspan>%s</text></a>' % (
                       cls, slug, slug, html.escape(A['name']), html.escape(short), extra, html.escape(A['name']),
                       f(px), f(py), f(ang + 90), PLANE,
                       f(lx), f(ly), anc, gate, html.escape(short)))
    out.append('</g></g>')
    tw = text_w(title, 15.0) * 1.12 + 2 * 1.8 * len(title) * 0.5
    ext = dict(left=min([b[1][0] for b in boxes] + [-cap, -tw / 2]), right=max([b[1][2] for b in boxes] + [cap, tw / 2]),
               top=min([b[1][1] for b in boxes] + [-cap - 64 - 16]), bottom=max([b[1][3] for b in boxes] + [cap]))
    return ''.join(out), boxes, ext

def overlap(b1, b2, gap=0.0):
    return not (b1[2] + gap <= b2[0] or b2[2] + gap <= b1[0] or b1[3] + gap <= b2[1] or b2[3] + gap <= b1[1])

def check_star_overlaps(boxes):
    bad = []
    for i in range(len(boxes)):
        for j in range(i + 1, len(boxes)):
            if overlap(boxes[i][1], boxes[j][1], MIN_GAP):
                bad.append((boxes[i][0], boxes[j][0]))
    return bad

def hexagon(cap=494.0):
    return [(cap * math.cos(math.radians(a)), cap * math.sin(math.radians(a))) for a in ANG]

def _axes(poly):
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % len(poly)]
        nx, ny = y1 - y2, x2 - x1
        n = math.hypot(nx, ny) or 1.0
        yield nx / n, ny / n

def sep_ok(p, q, g):
    """convex polygons separated by at least g (some separating axis with a gap >= g)."""
    for ax, ay in list(_axes(p)) + list(_axes(q)):
        pp = [x * ax + y * ay for x, y in p]; qq = [x * ax + y * ay for x, y in q]
        if min(pp) - max(qq) >= g or min(qq) - max(pp) >= g:
            return True
    return False

def rect_poly(b):
    return [(b[0], b[1]), (b[2], b[1]), (b[2], b[3]), (b[0], b[3])]

def shift(poly, dx, dy):
    return [(x + dx, y + dy) for x, y in poly]

STAR_GAP = 16.0     # min gap between any two stars (hexagon outlines, labels, titles)
TRI_ASPECT = 1.34   # target landscape aspect ratio (~4:3) of the triangle viewBox

def triangle_layout(shapes_by_lang):
    """A top-left, E top-right, P bottom-centre nested in the V. Uses the union of all languages'
    label/title boxes so the 7 pages share one identical geometry."""
    shapes = []
    for i in range(3):
        k_max = GLOBAL_RINGS[0]
        cap_cur = (RINGS_OUT[min(k_max, 3) - 1] if k_max <= 3 else max(RINGS_OUT[2], 118.0 + 88.0 * (k_max - 1))) + 24.0
        acc = [hexagon(cap_cur)]
        for shapes_lang in shapes_by_lang:
            for p in shapes_lang[i]:
                if p not in acc:
                    acc.append(p)
        shapes.append(acc)
    def placed(i, cx, cy):
        return [shift(p, cx, cy) for p in shapes[i]]
    def pair_ok(P, Q):
        return all(sep_ok(a, b, STAR_GAP) for a in P for b in Q)
    def extent(polys):
        pts = [pt for poly in polys for pt in poly]
        return (min(x for x, y in pts), min(y for x, y in pts), max(x for x, y in pts), max(y for x, y in pts))
    D = 900.0
    while not pair_ok(placed(0, 0, 0), placed(1, D, 0)):
        D += 5
    best = None
    while D <= 3600:
        A, Ee = placed(0, 0, 0), placed(1, D, 0)
        if pair_ok(A, Ee):
            dy = 300.0
            while dy < 2800:
                P = placed(2, D / 2, dy)
                if pair_ok(A, P) and pair_ok(Ee, P):
                    break
                dy += 5
            l, t, r, btm = extent(A + Ee + P)
            aspect = (r - l + 2 * EDGE) / (btm - t + 2 * EDGE)
            best = (D, dy, aspect)
            if aspect >= TRI_ASPECT:
                break
        D += 5
    D, dy, aspect = best
    centres = [(0.0, 0.0), (D, 0.0), (D / 2, dy)]
    l, t, r, btm = extent([p for i, (cx, cy) in enumerate(centres) for p in placed(i, cx, cy)])
    W = int(math.ceil(r - l + 2 * EDGE)); H = int(math.ceil(btm - t + 2 * EDGE))
    pos = [(cx - l + EDGE, cy - t + EDGE) for cx, cy in centres]
    return pos, W, H, dict(D=D, dy=dy, aspect=aspect)

def star_shapes(boxes, tb):
    return [rect_poly(b) for _, b in boxes] + [rect_poly(tb)]

def build_svg(data, lang='en', layout=None):
    by = {a['slug']: a for a in data}
    regs = CFG['regions']
    placed = [s for r in regs for s in r['slugs']]
    dup = sorted({s for s in placed if placed.count(s) > 1})
    assert not dup, 'airline listed twice: %s' % dup
    missing = sorted(set(placed) - set(by)); left = sorted(set(by) - set(placed))
    assert not missing, 'no data for: %s' % missing
    assert not left, 'airline not placed in any star: %s' % left
    assert all(s in CFG['short'] for s in placed), 'short label missing'
    L = I18N[lang]
    GLOBAL_RINGS[0] = max(max(len(r['slugs'][b::BR]) for b in range(BR)) for r in regs)
    stars, shapes = [], []
    for r in regs:
        g, boxes, ext = star_svg(r, by, L['planes'], L['titles'])
        bad = check_star_overlaps(boxes)
        assert not bad, 'label overlap in star %s (%s): %s' % (r['key'], lang, bad)
        title = '%s · %s' % (r['key'], L['titles'][r['key']])
        tw = text_w(title, 15.0) * 1.12 + 2 * 1.8 * len(title) * 0.5
        k_max = GLOBAL_RINGS[0]
        cap = (RINGS_OUT[min(k_max, 3) - 1] if k_max <= 3 else max(RINGS_OUT[2], 118.0 + 88.0 * (k_max - 1))) + 24.0
        stars.append(g)
        shapes.append(star_shapes(boxes, (-tw / 2, -cap - 64 - 16, tw / 2, -cap - 64 + 5)))
    if layout is None:
        return shapes
    pos, W, H = layout
    out = []
    for g, (cx, cy) in zip(stars, pos):
        t = 'translate(%s %s)' % (f(cx), f(cy))
        out.append(g.replace('data-row-t="" data-col-t=""', 'transform="%s" data-row-t="%s" data-col-t="%s"' % (t, t, t), 1))
    title = L['svg_title'] % (len(placed), ', '.join('%s %d' % (L['region_names'][r['key']], len(r['slugs'])) for r in regs))
    return ('<svg class="sf-svg sf-svg--stars" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d" '
            'data-row="%d %d" data-col="%d %d" data-layout="triangle" role="group" aria-labelledby="sf-title"><title id="sf-title">%s</title>%s</svg>') % (
        W, H, W, H, W, H, W, H, html.escape(title), ''.join(out))

def concourses(lang='en'):
    L = I18N[lang]
    return ''.join('<li><b>%s · %s</b> %s</li>' % (r['key'], html.escape(L['region_names'][r['key']]), html.escape(', '.join(CFG['short'][s] for s in r['slugs'])))
                   for r in CFG['regions'])

# ---------- localized UI strings ----------
I18N = {
 'en': dict(planes='planes', titles={'A': 'AMERICAS', 'E': 'EUROPE, MIDDLE EAST & AFRICA', 'P': 'ASIA-PACIFIC'},
            region_names={'A': 'Americas', 'E': 'Europe, Middle East & Africa', 'P': 'Asia-Pacific'},
            svg_title='Snowflake Airport: %d airlines in three regional stars (%s)'),
 'es': dict(planes='aviones', titles={'A': 'AMÉRICAS', 'E': 'EUROPA Y ORIENTE MEDIO', 'P': 'ASIA-PACÍFICO'},
            region_names={'A': 'Américas', 'E': 'Europa y Oriente Medio', 'P': 'Asia-Pacífico'},
            svg_title='Snowflake Airport: %d aerolíneas en tres estrellas regionales (%s)',
            sub='Snowflake Airport · toque un avión para ver sus reglas de cabina y bodega',
            find='Buscar una aerolínea', ph='Buscar una aerolínea, p. ej. Delta, Air France', count='%d aerolíneas',
            legend_label='Leyenda', legend=('Mascotas en cabina', 'Sin mascotas en cabina', 'Consultar aerolínea / ver reglas', 'Servicio suspendido'),
            zoom='Zoom del mapa', zout='Alejar', zfit='Ver todo el aeropuerto', zin='Acercar',
            hint_d='Desplace para hacer zoom · arrastre para mover · haga clic en un avión', hint_m='Pellizque para hacer zoom · arrastre para mover · toque un avión',
            alldir='Las %d aerolíneas de la A a la Z', stars='Estrellas:', close='Cerrar'),
 'fr': dict(planes='avions', titles={'A': 'AMÉRIQUES', 'E': 'EUROPE, MOYEN-ORIENT & AFRIQUE', 'P': 'ASIE-PACIFIQUE'},
            region_names={'A': 'Amériques', 'E': 'Europe, Moyen-Orient & Afrique', 'P': 'Asie-Pacifique'},
            svg_title='Snowflake Airport : %d compagnies dans trois étoiles régionales (%s)',
            sub='Snowflake Airport · touchez un avion pour voir ses règles cabine et soute',
            find='Trouver une compagnie', ph='Trouver une compagnie, p. ex. Delta, Air France', count='%d compagnies',
            legend_label='Légende', legend=('Animaux en cabine', 'Pas d’animaux en cabine', 'Vérifier auprès de la compagnie / voir les règles', 'Service suspendu'),
            zoom='Zoom de la carte', zout='Zoom arrière', zfit='Voir tout l’aéroport', zin='Zoom avant',
            hint_d='Molette pour zoomer · glisser pour déplacer · cliquer sur un avion', hint_m='Pincer pour zoomer · glisser pour déplacer · toucher un avion',
            alldir='Les %d compagnies de A à Z', stars='Étoiles :', close='Fermer'),
 'it': dict(planes='aerei', titles={'A': 'AMERICHE', 'E': 'EUROPA E MEDIO ORIENTE', 'P': 'ASIA-PACIFICO'},
            region_names={'A': 'Americhe', 'E': 'Europa e Medio Oriente', 'P': 'Asia-Pacifico'},
            svg_title='Snowflake Airport: %d compagnie in tre stelle regionali (%s)',
            sub='Snowflake Airport · tocchi un aereo per vedere le regole di cabina e stiva',
            find='Trova una compagnia', ph='Trova una compagnia, ad es. Delta, Air France', count='%d compagnie',
            legend_label='Legenda', legend=('Animali in cabina', 'Nessun animale in cabina', 'Verificare con la compagnia / vedere le regole', 'Servizio sospeso'),
            zoom='Zoom della mappa', zout='Riduci zoom', zfit='Vedi tutto l’aeroporto', zin='Aumenta zoom',
            hint_d='Scorra per lo zoom · trascini per spostare · clicchi su un aereo', hint_m='Pizzichi per lo zoom · trascini per spostare · tocchi un aereo',
            alldir='Tutte le %d compagnie dalla A alla Z', stars='Stelle:', close='Chiudi'),
 'de': dict(planes='Flugzeuge', titles={'A': 'AMERIKA', 'E': 'EUROPA & NAHER OSTEN', 'P': 'ASIEN-PAZIFIK'},
            region_names={'A': 'Amerika', 'E': 'Europa & Naher Osten', 'P': 'Asien-Pazifik'},
            svg_title='Snowflake Airport: %d Airlines in drei regionalen Sternen (%s)',
            sub='Snowflake Airport · Flugzeug antippen für Kabinen- und Frachtraumregeln',
            find='Airline finden', ph='Airline finden, z. B. Delta, Air France', count='%d Airlines',
            legend_label='Legende', legend=('Tiere in der Kabine', 'Keine Tiere in der Kabine', 'Bei der Airline prüfen / Regeln ansehen', 'Service ausgesetzt'),
            zoom='Kartenzoom', zout='Verkleinern', zfit='Ganzen Flughafen zeigen', zin='Vergrößern',
            hint_d='Scrollen zum Zoomen · ziehen zum Verschieben · Flugzeug anklicken', hint_m='Zum Zoomen zusammenziehen · ziehen zum Verschieben · Flugzeug antippen',
            alldir='Alle %d Airlines A–Z', stars='Sterne:', close='Schließen'),
 'ja': dict(planes='社', titles={'A': 'アメリカ大陸', 'E': 'ヨーロッパ・中東', 'P': 'アジア太平洋'},
            region_names={'A': 'アメリカ大陸', 'E': 'ヨーロッパ・中東', 'P': 'アジア太平洋'},
            svg_title='Snowflake Airport：3つの地域スターに%d社の航空会社（%s）',
            sub='Snowflake Airport · 飛行機をタップすると機内・貨物室の規定が表示されます',
            find='航空会社を探す', ph='航空会社を探す（例：Delta、Air France）', count='%d社の航空会社',
            legend_label='凡例', legend=('機内持ち込み可', '機内持ち込み不可', '航空会社に確認 / 規定を見る', 'サービス停止中'),
            zoom='マップのズーム', zout='縮小', zfit='空港全体を表示', zin='拡大',
            hint_d='スクロールでズーム · ドラッグで移動 · 飛行機をクリック', hint_m='ピンチでズーム · ドラッグで移動 · 飛行機をタップ',
            alldir='全%d社の航空会社一覧（A–Z）', stars='スター：', close='閉じる'),
 'ko': dict(planes='개 항공사', titles={'A': '아메리카', 'E': '유럽·중동', 'P': '아시아·태평양'},
            region_names={'A': '아메리카', 'E': '유럽·중동', 'P': '아시아·태평양'},
            svg_title='Snowflake Airport: 3개 지역 스타에 항공사 %d곳 (%s)',
            sub='Snowflake Airport · 비행기를 누르면 기내 및 화물칸 규정이 표시됩니다',
            find='항공사 찾기', ph='항공사 찾기 (예: 대한항공, Air France)', count='항공사 %d곳',
            legend_label='범례', legend=('기내 반입 가능', '기내 반입 불가', '항공사 확인 / 규정 보기', '서비스 중단'),
            zoom='지도 확대/축소', zout='축소', zfit='공항 전체 보기', zin='확대',
            hint_d='스크롤로 확대/축소 · 드래그로 이동 · 비행기 클릭', hint_m='두 손가락으로 확대/축소 · 드래그로 이동 · 비행기 누르기',
            alldir='항공사 %d곳 전체 목록 (A–Z)', stars='스타:', close='닫기'),
}

def esc(s): return html.escape(s or '', quote=True)

def guide_href(lang, slug):
    if lang == 'en' or os.path.exists(os.path.join(SITE, lang, 'airlines', slug + '.html')):
        return ('/%s/airlines/%s.html' % (lang, slug)) if lang != 'en' else '%s.html' % slug
    return '/airlines/%s.html' % slug

def directory(data, lang, names=None, summaries=None):
    items = []
    for a in data:
        nm = (names or {}).get(a['slug']) or a['name']
        sm = (summaries or {}).get(a['slug']) or a.get('summary', '')
        items.append((nm, '<li><a href="%s">%s</a> <span>%s</span></li>' % (guide_href(lang, a['slug']), nm if '<' in nm else esc(nm), esc(sm))))
    items.sort(key=lambda x: unicodedata.normalize('NFKD', re.sub('<[^>]+>', '', x[0])).lower())
    return ''.join(x[1] for x in items)

def sf_block(data, lang, dir_html, layout=None):
    L = I18N[lang]
    n = len(data)
    svg = build_svg(data, lang, layout)
    leg = L['legend']
    return ('<div class="sf-tools"><label class="sf-find"><span class="sr">%(find)s</span>'
            '<input id="airline-filter" type="search" autocomplete="off" placeholder="%(ph)s" aria-describedby="airline-count"/></label>'
            '<p id="airline-count" class="sf-count" role="status" aria-live="polite">%(count)s</p>'
            '<ul class="sf-legend" aria-label="%(legl)s"><li><svg xmlns="http://www.w3.org/2000/svg" class="sf-lg-icon sf-lg-icon--yes" width="26" height="26" viewBox="-23 -23 46 46" aria-hidden="true" focusable="false"><circle r="21" class="sf-lg-disc"/><path d="M0,-13 C1.6,-13 2.4,-11 2.4,-8.5 L2.4,-3 L13,3 L13,5.6 L2.4,2.6 L2.2,8.6 L5.6,11.2 L5.6,13 L0,11.8 L-5.6,13 L-5.6,11.2 L-2.2,8.6 L-2.4,2.6 L-13,5.6 L-13,3 L-2.4,-3 L-2.4,-8.5 C-2.4,-11 -1.6,-13 0,-13 Z" class="sf-lg-plane" transform="scale(1.26)"/></svg><span class="sf-lg-text">%(l1)s</span></li><li><svg xmlns="http://www.w3.org/2000/svg" class="sf-lg-icon sf-lg-icon--no" width="26" height="26" viewBox="-23 -23 46 46" aria-hidden="true" focusable="false"><circle r="21" class="sf-lg-disc"/><path d="M0,-13 C1.6,-13 2.4,-11 2.4,-8.5 L2.4,-3 L13,3 L13,5.6 L2.4,2.6 L2.2,8.6 L5.6,11.2 L5.6,13 L0,11.8 L-5.6,13 L-5.6,11.2 L-2.2,8.6 L-2.4,2.6 L-13,5.6 L-13,3 L-2.4,-3 L-2.4,-8.5 C-2.4,-11 -1.6,-13 0,-13 Z" class="sf-lg-plane" transform="scale(1.26)"/></svg><span class="sf-lg-text">%(l2)s</span></li>'
            '<li><svg xmlns="http://www.w3.org/2000/svg" class="sf-lg-icon sf-lg-icon--tbc" width="26" height="26" viewBox="-23 -23 46 46" aria-hidden="true" focusable="false"><circle r="21" class="sf-lg-disc"/><path d="M0,-13 C1.6,-13 2.4,-11 2.4,-8.5 L2.4,-3 L13,3 L13,5.6 L2.4,2.6 L2.2,8.6 L5.6,11.2 L5.6,13 L0,11.8 L-5.6,13 L-5.6,11.2 L-2.2,8.6 L-2.4,2.6 L-13,5.6 L-13,3 L-2.4,-3 L-2.4,-8.5 C-2.4,-11 -1.6,-13 0,-13 Z" class="sf-lg-plane" transform="scale(1.26)"/></svg><span class="sf-lg-text">%(l3)s</span></li><li><svg xmlns="http://www.w3.org/2000/svg" class="sf-lg-icon sf-lg-icon--susp" width="26" height="26" viewBox="-23 -23 46 46" aria-hidden="true" focusable="false"><circle r="21" class="sf-lg-disc"/><path d="M0,-13 C1.6,-13 2.4,-11 2.4,-8.5 L2.4,-3 L13,3 L13,5.6 L2.4,2.6 L2.2,8.6 L5.6,11.2 L5.6,13 L0,11.8 L-5.6,13 L-5.6,11.2 L-2.2,8.6 L-2.4,2.6 L-13,5.6 L-13,3 L-2.4,-3 L-2.4,-8.5 C-2.4,-11 -1.6,-13 0,-13 Z" class="sf-lg-plane" transform="scale(1.26)"/></svg><span class="sf-lg-text">%(l4)s</span></li></ul>'
            '<div class="sf-zoom" role="group" aria-label="%(zoom)s"><button type="button" class="sf-zb" data-z="out" aria-label="%(zout)s">−</button>'
            '<button type="button" class="sf-zb" data-z="reset" aria-label="%(zfit)s">1:1</button>'
            '<button type="button" class="sf-zb" data-z="in" aria-label="%(zin)s">+</button></div></div>'
            '<div class="sf-mapwrap"><div class="sf-vp" id="sf-vp"><div class="sf-stage" id="sf-stage">%(svg)s</div></div>'
            '<p class="sf-hint"><span class="sf-hd">%(hd)s</span><span class="sf-hm">%(hm)s</span></p></div>'
            '<details class="sf-dir"><summary>%(alldir)s</summary><ul class="sf-dir__l">%(dir)s</ul>'
            '<p class="sf-dir__b">%(stars)s</p><ul class="sf-dir__br">%(br)s</ul></details>') % dict(
        find=esc(L['find']), ph=esc(L['ph']), count=esc(L['count'] % n), legl=esc(L['legend_label']),
        l1=esc(leg[0]), l2=esc(leg[1]), l3=esc(leg[2]), l4=esc(leg[3]), zoom=esc(L['zoom']), zout=esc(L['zout']),
        zfit=esc(L['zfit']), zin=esc(L['zin']), hd=esc(L['hint_d']), hm=esc(L['hint_m']), svg=svg,
        alldir=esc(L['alldir'] % n), dir=dir_html, stars=esc(L['stars']), br=concourses(lang))

MODAL = ('<div class="sf-modal" id="sf-modal" hidden><div class="sf-modal__bd" data-close></div>'
         '<div class="sf-modal__box" role="dialog" aria-modal="true" aria-labelledby="sf-m-title" tabindex="-1">'
         '<button type="button" class="sf-modal__x" data-close aria-label="%s">×</button><div id="sf-m-body"></div></div></div>')

def localized_names(lang):
    """Names + summaries as shown on the localized index cards / airlines-data (never invented)."""
    p = os.path.join(SITE, lang, PAGE)
    h = open(p, encoding='utf-8').read()
    names, summ = {}, {}
    m = re.search(r'<script id="airlines-data" type="application/json">(.*?)</script>', h, re.S)
    if m:
        for a in json.loads(m.group(1)):
            names[a['slug']] = esc(a['name']); summ[a['slug']] = a.get('summary', '')
    for href, inner in re.findall(r'<a class="airline-card"[^>]*href="([^"]+)"[^>]*>(.*?)</a>', h, re.S):
        slug = href.rsplit('/', 1)[-1][:-5]
        st = re.search(r'<strong>(.*?)</strong>', inner, re.S)
        sp = re.search(r'<strong>.*?</strong>\s*<span>(.*?)</span>', inner, re.S)
        if st: names[slug] = st.group(1).strip()
        if sp: summ[slug] = html.unescape(re.sub('<[^>]+>', '', sp.group(1))).strip()
    return names, summ

def build_localized(data, lang, layout=None):
    p = os.path.join(SITE, lang, PAGE)
    h = open(p, encoding='utf-8').read()
    names, summ = localized_names(lang) if 'sf-dir__l' not in h else ({}, {})
    if 'sf-dir__l' in h:   # already converted: keep the directory entries' names from data-sf-names
        m = re.search(r'<script id="sf-names" type="application/json">(.*?)</script>', h, re.S)
        if m:
            d = json.loads(m.group(1)); names, summ = d['names'], d['summaries']
    block = sf_block(data, lang, directory(data, lang, names, summ), layout)
    for a in data:   # plane fallback links (no-JS) point to the localized guide when it exists, else English
        block = block.replace('href="%s.html" data-slug="%s"' % (a['slug'], a['slug']), 'href="%s" data-slug="%s"' % (guide_href(lang, a['slug']), a['slug']))
    # hero: keep the localized hero, add the Snowflake subtitle once
    if 'class="sf-sub"' not in h:
        h = re.sub(r'(<section class="airport-hero pj6-hero">.*?</h1>)', lambda x: x.group(1) + '<p class="sf-sub">%s</p>' % esc(I18N[lang]['sub']), h, count=1, flags=re.S)
    h = h.replace('<section class="airport-hero pj6-hero">', '<section class="airport-hero sf-head pj6-hero">', 1)
    if '<section aria-labelledby="browse-title"' in h:
        i = h.index('<section aria-labelledby="browse-title"')
    else:
        i = h.index('<div class="sf-tools">')
    j = h.index('<p class="airport-disclaimer"')
    tail_modal = MODAL % esc(I18N[lang]['close'])
    blob = '<script id="snowflake-data" type="application/json">%s</script>' % json.dumps(data, ensure_ascii=False).replace('</', '<\\/')
    nm = '<script id="sf-names" type="application/json">%s</script>' % json.dumps({'names': names, 'summaries': summ}, ensure_ascii=False).replace('</', '<\\/')
    h = h[:i] + block + h[j:]
    h = h.replace('</main>', tail_modal + blob + nm + '</main>', 1) if 'id="snowflake-data"' not in h else h
    if 'id="snowflake-data"' in h:
        h = re.sub(r'<div class="sf-modal" id="sf-modal".*?</main>', tail_modal + blob + nm + '</main>', h, count=1, flags=re.S)
    h = h.replace('<main class="wrap airport-main pj6 pj6-idx" id="main">', '<main class="wrap airport-main sf-main pj6 pj6-idx" id="main">', 1)
    css = '<link rel="stylesheet" id="sf-css" href="/assets/css/ppc-snowflake-airport.css?v=%s">' % V
    js = '<script src="/assets/js/ppc-snowflake-airport.js?v=%s" defer></script>' % V
    h = re.sub(r'<link rel="stylesheet" id="sf-css"[^>]*>', '', h)
    h = re.sub(r'<script src="/assets/js/ppc-snowflake-airport\.js[^>]*></script>', '', h)
    h = h.replace('</head>', css + '</head>', 1)
    h = h.replace('</body>', js + '</body>', 1)
    open(p, 'w', encoding='utf-8').write(h)

V = '20261224sf68tri'

def build_en(data, layout=None):
    p = os.path.join(SITE, PAGE)
    h = open(p, encoding='utf-8').read()
    n = len(data)
    blob = json.dumps(data, ensure_ascii=False).replace('</', '<\\/')
    h = re.sub(r'(<script id="snowflake-data" type="application/json">).*?(</script>)', lambda x: x.group(1) + blob + x.group(2), h, count=1, flags=re.S)
    svg = build_svg(data, 'en', layout)
    i = h.index('<div class="sf-stage" id="sf-stage">') + len('<div class="sf-stage" id="sf-stage">')
    j = h.index('</svg>', i) + len('</svg>')
    h = h[:i] + svg + h[j:]
    h = re.sub(r'(<ul class="sf-dir__br">).*?(</ul>)', lambda x: x.group(1) + concourses('en') + x.group(2), h, count=1, flags=re.S)
    # directory: existing entries kept verbatim, missing airlines appended (A-Z)
    m = re.search(r'<ul class="sf-dir__l">(.*?)</ul>', h, re.S)
    lis = re.findall(r'<li>.*?</li>', m.group(1), re.S)
    have = {re.search(r'href="([^"]+)\.html"', li).group(1) for li in lis}
    for a in data:
        if a['slug'] not in have:
            lis.append('<li><a href="%s.html">%s</a> <span>%s</span></li>' % (a['slug'], esc(a['name']), esc(a.get('summary', ''))))
    lis.sort(key=lambda li: html.unescape(re.sub('<[^>]+>', '', re.search(r'<a [^>]*>(.*?)</a>', li, re.S).group(1))).lower())
    h = h[:m.start(1)] + ''.join(lis) + h[m.end(1):]
    h = re.sub(r'All \d+ airlines A–Z', 'All %d airlines A–Z' % n, h)
    h = re.sub(r'(<p id="airline-count"[^>]*>)\d+ airlines<', lambda x: x.group(1) + '%d airlines<' % n, h)
    if 'k-susp' not in h and 'sf-lg-icon--susp' not in h:
        h = h.replace('<li><svg xmlns="http://www.w3.org/2000/svg" class="sf-lg-icon sf-lg-icon--tbc" width="26" height="26" viewBox="-23 -23 46 46" aria-hidden="true" focusable="false"><circle r="21" class="sf-lg-disc"/><path d="M0,-13 C1.6,-13 2.4,-11 2.4,-8.5 L2.4,-3 L13,3 L13,5.6 L2.4,2.6 L2.2,8.6 L5.6,11.2 L5.6,13 L0,11.8 L-5.6,13 L-5.6,11.2 L-2.2,8.6 L-2.4,2.6 L-13,5.6 L-13,3 L-2.4,-3 L-2.4,-8.5 C-2.4,-11 -1.6,-13 0,-13 Z" class="sf-lg-plane" transform="scale(1.26)"/></svg><span class="sf-lg-text">Check airline / see rules</span></li></ul>', '<li><svg xmlns="http://www.w3.org/2000/svg" class="sf-lg-icon sf-lg-icon--tbc" width="26" height="26" viewBox="-23 -23 46 46" aria-hidden="true" focusable="false"><circle r="21" class="sf-lg-disc"/><path d="M0,-13 C1.6,-13 2.4,-11 2.4,-8.5 L2.4,-3 L13,3 L13,5.6 L2.4,2.6 L2.2,8.6 L5.6,11.2 L5.6,13 L0,11.8 L-5.6,13 L-5.6,11.2 L-2.2,8.6 L-2.4,2.6 L-13,5.6 L-13,3 L-2.4,-3 L-2.4,-8.5 C-2.4,-11 -1.6,-13 0,-13 Z" class="sf-lg-plane" transform="scale(1.26)"/></svg><span class="sf-lg-text">Check airline / see rules</span></li><li><svg xmlns="http://www.w3.org/2000/svg" class="sf-lg-icon sf-lg-icon--susp" width="26" height="26" viewBox="-23 -23 46 46" aria-hidden="true" focusable="false"><circle r="21" class="sf-lg-disc"/><path d="M0,-13 C1.6,-13 2.4,-11 2.4,-8.5 L2.4,-3 L13,3 L13,5.6 L2.4,2.6 L2.2,8.6 L5.6,11.2 L5.6,13 L0,11.8 L-5.6,13 L-5.6,11.2 L-2.2,8.6 L-2.4,2.6 L-13,5.6 L-13,3 L-2.4,-3 L-2.4,-8.5 C-2.4,-11 -1.6,-13 0,-13 Z" class="sf-lg-plane" transform="scale(1.26)"/></svg><span class="sf-lg-text">Suspended service</span></li></ul>', 1)
    h = re.sub(r'ppc-snowflake-airport\.css\?v=[^"]*', 'ppc-snowflake-airport.css?v=%s' % V, h)
    h = re.sub(r'ppc-snowflake-airport\.js\?v=[^"]*', 'ppc-snowflake-airport.js?v=%s' % V, h)
    open(p, 'w', encoding='utf-8').write(h)

def main():
    data = load_data()
    live = json.load(open(os.path.join(SITE, 'assets/data/pcc-airlines.json'), encoding='utf-8'))['airlines']
    live_slugs = {a['slug'] for a in live if a.get('has_page')} - {'spirit'}
    assert {a['slug'] for a in data} == live_slugs, (sorted(live_slugs - {a['slug'] for a in data}), sorted({a['slug'] for a in data} - live_slugs))
    shapes_by_lang = [build_svg(data, lg) for lg in ['en'] + LANGS]
    pos, W, H, info = triangle_layout(shapes_by_lang)
    print('triangle: D %(D).0f dy %(dy).0f  viewBox 0 0 %(W)d %(H)d  aspect %(aspect).3f' % dict(info, W=W, H=H))
    LAYOUT = (pos, W, H)
    build_en(data, LAYOUT)
    rels = [PAGE]
    for lang in LANGS:
        build_localized(data, lang, LAYOUT)
        rels.append('%s/%s' % (lang, PAGE))
    for rel in rels:
        shutil.copy2(os.path.join(SITE, rel), os.path.join(STATIC, rel))
    print('airlines:', len(data))
    for r in CFG['regions']:
        per = [len(r['slugs'][b::BR]) for b in range(BR)]
        print('%s %-22s %2d airlines  per branch %s' % (r['key'], r['title'], len(r['slugs']), per))

if __name__ == '__main__':
    main()
