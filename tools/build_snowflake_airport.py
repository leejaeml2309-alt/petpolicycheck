#!/usr/bin/env python3
"""WDDE-45 Snowflake Airport for /airlines/ (preview 2026-12-01).

Reads ONLY the verified airline pages already in site/airlines/*.html (facts table or
ticket grid, verified line, Good-to-know list) plus site/airlines/snub-nosed-breeds.html,
and rebuilds the <main> of site/airlines/index.html (snowflake SVG + data JSON), then
mirrors every touched file to static/. Never touches build.py and never deletes site/.
Every rule text shown in the aircraft diagram is copied verbatim from those pages.
"""
import glob, html, json, math, os, re, shutil, sys
from bs4 import BeautifulSoup

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, 'site')
STATIC = os.path.join(ROOT, 'static')
V = '20261201sf2'

def clean(t):
    return re.sub(r'\s+', ' ', t or '').strip()

# ---------- 1. extraction ----------
def extract_airline(path):
    s = BeautifulSoup(open(path, encoding='utf-8').read(), 'html.parser')
    m = s.find('main')
    for t in m.find_all(['script', 'style', 'svg']):
        t.decompose()
    facts = {}
    for tr in m.select('table.facts tr'):
        th, td = tr.find('th'), tr.find('td')
        if th and td:
            facts[clean(th.get_text())] = clean(td.get_text(' '))
    grid = m.select('.lt-grid')
    if grid:
        for lt in grid[0].select('details.lt'):
            t = lt.select_one('.lt__title'); full = lt.select_one('.lt__full')
            ref = full.select_one('.lt__ref')
            if ref: ref.extract()
            facts[clean(t.get_text())] = clean(full.get_text(' '))
    # ticket-frame sheets (lot B): one li.tk-fact per rubric; data-fact = rubric name, data-status = Yes / No / Check with airline
    for li in m.select('li.tk-fact'):
        lead = li.select_one('.tk-lead'); dt = li.select_one('details')
        txt = ' '.join(x for x in [li.get('data-status', ''), clean(lead.get_text(' ')) if lead else '', clean(dt.get_text(' ')) if dt else ''] if x)
        facts[li.get('data-fact') or clean(li.select_one('.ppc-ticket__title').get_text())] = clean(txt)
    if 'Max weight' in facts and 'Max weight (pet + carrier)' not in facts:
        facts['Max weight (pet + carrier)'] = facts.pop('Max weight')
    gtk = {}
    for h in m.find_all('h2'):
        if clean(h.get_text()) == 'Good to know':
            for sib in h.find_next_siblings():
                if sib.name == 'h2': break
                if sib.name == 'dl':
                    for dt in sib.find_all('dt'):
                        dd = dt.find_next_sibling('dd')
                        if dd: gtk[clean(dt.get_text())] = clean(dd.get_text(' '))
    status = 'verified'; vline = ''; src = None
    ver = m.select_one('p.verified')
    if ver:
        vline = clean(ver.get_text(' ')).replace(' .', '.')
        tm = ver.find('time'); vline = 'Last verified ' + clean(tm.get_text()) if tm else vline
    else:
        sm = m.find('p', class_='small', string=None)
        for p in m.select('p.small'):
            if clean(p.get_text()).startswith('Checked'):
                sm = p; break
        else:
            sm = None
        if sm is not None:
            vline = clean(sm.get_text(' ')).split(' · ')[0]
            ver = sm
    for w in m.select('p.warn'):
        if 'Not yet verified' in w.get_text():
            status = 'unconfirmed'
            vline = clean(w.get_text(' ')).split(' Official page')[0].rstrip('.')
            ver = w
    if ver is not None:
        a = ver.find('a', href=re.compile(r'^https?://'))
        if a: src = a['href']
    name = re.sub(r' pet policy$', '', clean(m.find('h1').get_text()))
    return dict(slug=os.path.basename(path)[:-5], name=name, status=status,
                verified=vline, source=src, facts=facts, gtk=gtk)

def extract_snub():
    s = BeautifulSoup(open(os.path.join(SITE, 'airlines/snub-nosed-breeds.html'), encoding='utf-8').read(), 'html.parser')
    out = {}
    tbl = s.find('main').find('table')
    for tr in tbl.select('tbody tr'):
        slug = tr.get('id')
        tds = {td.get('data-l'): td for td in tr.find_all('td')}
        hc = tds.get('Hold / cargo'); cond = tds.get('Conditions'); srcd = tds.get('Source')
        if not slug or hc is None: continue
        st = hc.select_one('.st')
        out[slug] = dict(
            hold_status=clean(st.get_text()) if st else '',
            hold=clean(hc.select_one('p').get_text(' ')) if hc.select_one('p') else '',
            conditions=clean(cond.get_text(' ')) if cond else '',
            checked=clean(srcd.select_one('.chk').get_text()) if srcd and srcd.select_one('.chk') else '')
    return out

ABBR = re.compile(r'(?:e\.g|i\.e|incl|approx|max|min|No|St|U\.S|vs|etc)\.$', re.I)
def split_clauses(text):
    """Split on '; ' and on sentence ends, never inside parentheses or after an abbreviation."""
    out, buf, depth, i = [], '', 0, 0
    while i < len(text):
        ch = text[i]; buf += ch
        if ch in '([': depth += 1
        elif ch in ')]': depth = max(0, depth - 1)
        elif depth == 0 and ch == ';':
            out.append(buf[:-1]); buf = ''
        elif depth == 0 and ch == '.' and i + 2 < len(text) and text[i + 1] == ' ' and (text[i + 2].isupper() or text[i + 2] == '(') and not ABBR.search(buf):
            out.append(buf); buf = ''
        i += 1
    out.append(buf)
    return [x.strip() for x in out if x.strip()]

def clauses(text, pat):
    """Verbatim clauses that match pat."""
    if not text: return []
    return [p.rstrip(';') for p in split_clauses(text) if re.search(pat, p, re.I)]

HOLDRE = r'\b(hold|baggage compartment|checked|cargo|crate)\b'
def split_cabin_hold(text, cabin_no):
    """Sort the verbatim sentences of a size/weight field into cabin and/or hold, by their own wording.
    A sentence that names neither keeps the zone of the sentence before it; one that names both goes to both."""
    cab, hold = [], []
    if not text or re.match(r'^(To be confirmed|Check with airline|Not applicable|n/a)', text, re.I):
        return cab, hold
    segs = []
    for sent in re.split(r'(?<=\.)\s+(?=[A-Z])', text):
        segs.extend(re.split(r';\s+(?=(?:checked|hold|baggage compartment|cargo)\b)', sent, flags=re.I))
    zone = 'cabin'
    for c in (x.strip() for x in segs):
        if not c: continue
        if cabin_no:
            hold.append(c); continue
        if re.match(r'^(Hold|Baggage compartment|Checked|Cargo)\b', c, re.I): z = {'hold'}
        elif re.match(r'^Cabin\b', c, re.I): z = {'cabin'}
        else:
            hc, cc = bool(re.search(HOLDRE, c, re.I)), bool(re.search(r'\bcabin\b', c, re.I))
            z = {'cabin', 'hold'} if hc and cc else {'hold'} if hc else {'cabin'} if cc else {zone}
        if 'cabin' in z: cab.append(c)
        if 'hold' in z: hold.append(c)
        zone = 'hold' if z == {'hold'} else 'cabin'
    return cab, hold

def nothing(v):
    return (not v) or bool(re.match(r'^(To be confirmed|Check with airline|n/a)', v, re.I))

def status_word(v):
    if not v: return 'See rules'
    w = re.match(r'^(Yes|No)\b', v)
    if w: return w.group(1)
    if re.match(r'^Check with airline', v): return 'Check with airline'
    return 'See rules'

def build_data():
    files = sorted(f for f in glob.glob(os.path.join(SITE, 'airlines/*.html'))
                   if os.path.basename(f) not in ('index.html', 'snub-nosed-breeds.html',
                   'spirit.html'))  # spirit.html kept as archive: Spirit ceased operations on 2 May 2026
    snub = extract_snub()
    # also read the index list so the summary shown matches the live directory
    idx = open(os.path.join(SITE, 'airlines/index.html'), encoding='utf-8').read()
    mm = re.search(r'<script id="airlines-data" type="application/json">(.*?)</script>', idx, re.S)
    index_list = {a['slug']: a for a in json.loads(mm.group(1))}
    out = []
    for f in files:
        a = extract_airline(f)
        F = a['facts']; G = a['gtk']
        cabin_txt = F.get('Pets in cabin', '')
        size = F.get('Max carrier size', '')
        weight = F.get('Max weight (pet + carrier)', '')
        cargo = F.get('Checked bag / cargo option', '')
        breed = F.get('Breed restrictions', '')
        route = F.get('Route restrictions', '')
        alltxt = ' ; '.join([size, weight, cargo, breed, route] + list(G.values()))
        cabin_no = status_word(cabin_txt) == 'No'
        size_c, size_h = split_cabin_hold(size, cabin_no)
        weight_c, weight_h = split_cabin_hold(weight, cabin_no)
        carrier_type = []
        for c in clauses(' '.join(size_c), r'soft|hard|rigid'):
            if c not in carrier_type: carrier_type.append(c)
        crate = []
        shown = size_h + weight_h
        for c in clauses(' ; '.join([cargo] + size_h + weight_h + [breed, route] + list(G.values())), r'IATA|crate|kennel|hard-sided|hard sided|container|rigid'):
            if re.search(r'brachy|snub|breeds', c, re.I) or c in shown or c in crate: continue
            if any(c in k for k in crate): continue
            crate = [k for k in crate if k not in c] + [c]
        season = []
        sv = G.get('Seasonal restrictions', '')
        stxt = ' ; '.join([size, weight, breed, route] + [v for k, v in G.items() if k != 'Seasonal restrictions'])
        for c in clauses(stxt, r'season|embargo|temperat|heat|summer|winter|°'):
            if c not in season and c not in sv: season.append(c)
        sn = snub.get(a['slug'])
        if sn:
            sn = dict(sn, season=clauses(sn['conditions'], r'season|embargo|temperat|heat|summer|winter|cold|°'))
        rec = dict(
            slug=a['slug'], name=a['name'], status=a['status'], verified=a['verified'], source=a['source'],
            summary=index_list.get(a['slug'], {}).get('summary', ''),
            cabin=dict(status=status_word(cabin_txt), pets_in_cabin=cabin_txt,
                       species=F.get('Species accepted', ''), size=size, weight=weight,
                       size_cabin=size_c, weight_cabin=weight_c,
                       carrier_type=carrier_type),
            hold=dict(status=status_word(cargo), option=cargo, crate=crate,
                      size_hold=size_h, weight_hold=weight_h, breed=breed,
                      seasonal=sv, season_notes=season, route=route,
                      snub=sn),
        )
        out.append(rec)
    return out

# ---------- 2. snowflake geometry ----------
SHORT = {'american': 'American', 'delta': 'Delta', 'united': 'United', 'alaska': 'Alaska',
         'hawaiian': 'Hawaiian', 'southwest': 'Southwest', 'jetblue': 'JetBlue',
         'frontier': 'Frontier', 'avelo': 'Avelo', 'breeze': 'Breeze', 'sun-country': 'Sun Country',
         'air-canada': 'Air Canada', 'westjet': 'WestJet', 'porter': 'Porter', 'air-transat': 'Air Transat',
         'aeromexico': 'Aeromexico', 'volaris': 'Volaris', 'viva-aerobus': 'Viva Aerobus',
         'air-france': 'Air France', 'british-airways': 'British Airways', 'lufthansa': 'Lufthansa',
         'iberia': 'Iberia', 'ita-airways': 'ITA', 'finnair': 'Finnair', 'sas': 'SAS',
         'swiss': 'SWISS', 'austrian': 'Austrian', 'tap-air-portugal': 'TAP', 'eurowings': 'Eurowings', 'klm': 'KLM',
         'aegean': 'Aegean', 'air-europa': 'Air Europa', 'brussels-airlines': 'Brussels', 'condor': 'Condor', 'lot': 'LOT',
         'ana': 'ANA', 'jal': 'JAL', 'peach': 'Peach', 'zipair': 'ZIPAIR', 'korean-air': 'Korean Air',
         'asiana': 'Asiana', 'jeju-air': 'Jeju Air', 'tway': 'T’way Air', 'air-premia': 'Air Premia'}
# angle in screen degrees (0 = right, 90 = down)
BRANCHES = [
    ('A', 'Top USA', -90, ['delta', 'united', 'american', 'southwest', 'alaska', 'jetblue']),
    ('B', 'Europe', -30, ['iberia', 'ita-airways', 'finnair', 'sas', 'swiss', 'austrian', 'tap-air-portugal', 'eurowings', 'klm', 'aegean', 'air-europa', 'brussels-airlines', 'condor', 'lot']),
    ('C', 'Asia', 30, ['asiana', 'air-premia', 'jeju-air', 'tway', 'peach', 'zipair']),
    ('D', 'Top World', 90, ['air-france', 'british-airways', 'lufthansa', 'korean-air', 'ana', 'jal']),
    ('E', 'Canada & Mexico', 150, ['air-canada', 'westjet', 'porter', 'air-transat', 'aeromexico', 'volaris', 'viva-aerobus']),
    ('F', 'More USA', 210, ['hawaiian', 'frontier', 'breeze', 'avelo', 'sun-country']),
]
P = dict(hall=62, off=30, lab=19)
# Strictly regular snowflake: every concourse is the same pier, hall -> cap at R_CAP, caps on a regular
# hexagon at exactly -90/-30/30/90/150/210 deg. Gates are spread evenly (cell-centred) over the same
# zone [ZA, ZB] of every pier, so a 4-gate pier and a 7-gate pier have the identical silhouette.
R_CAP, ZA, ZB = 318.0, 94.0, 311.0
# Gate slots per pier: Europe keeps 14 evenly spaced slots (room for the 4 original + lot A + lot B airlines) so the
# pier spacing stays regular like the other concourses and does not change as pages are added; gates fill from the hub outward.
SLOTS = {'B': 14}
# Europe is one row, same along-pier step as F (More USA): (ZB-ZA)/6.
# It starts at 110 so B1 clears concourse C, and the cap sits past B14.
RC = {'B': 624.0}
ZAS = {'B': 110.0}
def rc(letter): return RC.get(letter, R_CAP)
# label side per branch: 'alt' = alternate both sides (vertical concourses A/D);
# +1/-1 = single side, chosen so every label lies in the wide right/left wedges.
ALT_FIRST = {'D': -1}  # D starts on the right so its 3rd gate label clears the E concourse title
# B is a single side (the open wedge, away from C), not alternating: an even gate was landing on A1 Delta.
SIDES = {'A': -1, 'D': 'alt', 'B': -1, 'C': -1, 'E': 1, 'F': -1}
PLANE = 'M0,-13 C1.6,-13 2.4,-11 2.4,-8.5 L2.4,-3 L13,3 L13,5.6 L2.4,2.6 L2.2,8.6 L5.6,11.2 L5.6,13 L0,11.8 L-5.6,13 L-5.6,11.2 L-2.2,8.6 L-2.4,2.6 L-13,5.6 L-13,3 L-2.4,-3 L-2.4,-8.5 C-2.4,-11 -1.6,-13 0,-13 Z'
W, H = 860, 680
# Europe's cap and the B · EUROPE label sit past the old 860×680 sheet.
VIEW_X, VIEW_Y, VIEW_W, VIEW_H = 0, -40, 1120, 720
CAPS = {}

def f(x): return ('%.1f' % x).rstrip('0').rstrip('.')
def f3(x): return ('%.3f' % x).rstrip('0').rstrip('.')

def build_svg(data):
    by = {a['slug']: a for a in data}
    assert sorted(s for b in BRANCHES for s in b[3]) == sorted(by), 'branch list must cover the 35 pages exactly'
    cx, cy = W / 2, H / 2
    g = []
    g.append('<g class="sf-deco" aria-hidden="true">')
    g.append('<rect x="%d" y="%d" width="%d" height="%d" rx="18" class="sf-border"/>' % (VIEW_X + 6, VIEW_Y + 6, VIEW_W - 12, VIEW_H - 12))
    ring = []
    for k in range(6):  # hexagon through the six terminal caps (Europe's cap is further out)
        ang = math.radians(-90 + 60 * k); rr_ = rc(BRANCHES[k][0])
        ring.append('%s,%s' % (f(cx + rr_ * math.cos(ang)), f(cy + rr_ * math.sin(ang))))
    g.append('<polygon points="%s" class="sf-ring"/>' % ' '.join(ring))
    g.append('<circle cx="%s" cy="%s" r="%d" class="sf-ring2"/>' % (f(cx), f(cy), 92))
    for (rx, ry, ang, lbl) in [(96, 60, -30, '12L · 30R'), (W - 96, 60, 30, '06R · 24L'), (96, H - 60, 30, '06L · 24R'), (W - 96, H - 60, -30, '12R · 30L')]:
        g.append('<g class="sf-rwyg" transform="translate(%s %s) rotate(%d)"><rect x="-66" y="-7" width="132" height="14" rx="2" class="sf-rwy"/>'
                 '<line x1="-58" y1="0" x2="58" y2="0" class="sf-rwy-c"/><text x="0" y="22" class="sf-rwy-t">RWY %s</text></g>' % (f(rx), f(ry), ang, lbl))
    g.append('</g>')
    planes = []; spines = []; signs = []
    CAPS.clear()
    for (letter, title, ang, slugs) in BRANCHES:
        a = math.radians(ang); d = (math.cos(a), math.sin(a)); n = (-d[1], d[0])
        mode = SIDES[letter]
        za = ZAS.get(letter, ZA)
        step = ((rc(letter) - 7) - za) / max(len(slugs), SLOTS.get(letter, 0))
        radii = [za + (i + 0.5) * step for i in range(len(slugs))]
        ex, ey = cx + rc(letter) * d[0], cy + rc(letter) * d[1]
        CAPS[letter] = (ex, ey, ang)
        # one identical pier drawn along +x and rotated by exactly `ang` about the hall centre:
        # spine, crystal arms and terminal cap are the same geometry on all six concourses
        pier = ['<line x1="%s" y1="%s" x2="%s" y2="%s" class="sf-spine"/>' % (f(cx + P['hall']), f(cy), f(cx + rc(letter)), f(cy))]
        for (rr, ln) in [(ZA - 8, 13), (rc(letter) - 22, 15)]:
            for s_ in (1, -1):
                b = math.radians(s_ * 60)
                pier.append('<line x1="%s" y1="%s" x2="%s" y2="%s" class="sf-arm"/>' % (f(cx + rr), f(cy), f3(cx + rr + ln * math.cos(b)), f3(cy + ln * math.sin(b))))
        spines.append('<g class="sf-pier" data-c="%s" transform="rotate(%d %s %s)">%s</g>' % (letter, ang, f(cx), f(cy), ''.join(pier)))
        signs.append('<g class="sf-sign" data-c="%s"><g transform="rotate(%d %s %s)"><circle cx="%s" cy="%s" r="11" class="sf-sign-c"/></g><text x="%s" y="%s" class="sf-sign-l">%s</text></g>' % (
            letter, ang, f(cx), f(cy), f(cx + rc(letter)), f(cy), f3(ex), f3(ey + 4.2), letter))
        if mode == 'alt':   # vertical concourses: title beside the cap
            tx, ty, anchor = ex + 18, ey + 4, 'start'
        else:
            fx, fy = -n[0] * mode, -n[1] * mode          # the free (label-less) side
            tx, ty = ex + fx * 18 + (-7 if fx < 0 else 7), ey + fy * 18 + 4
            anchor = 'end' if fx < 0 else 'start'
        signs.append('<text x="%s" y="%s" text-anchor="%s" class="sf-conc">%s · %s</text>' % (f(tx), f(ty), anchor, letter, html.escape(title.upper())))
        for i, slug in enumerate(slugs):
            r = radii[i]
            side = (1 if i % 2 == 0 else -1) * ALT_FIRST.get(letter, 1) if mode == 'alt' else mode
            nx, ny = n[0] * side, n[1] * side
            sx, sy = cx + r * d[0], cy + r * d[1]
            px, py = sx + nx * P['off'], sy + ny * P['off']
            rot = math.degrees(math.atan2(-ny, -nx)) + 90  # nose toward the spine
            A = by[slug]
            cls = 'yes' if A['cabin']['status'] == 'Yes' else ('no' if A['cabin']['status'] == 'No' else 'tbc')
            lx, ly = px + nx * P['lab'], py + ny * P['lab']
            anc = 'start' if nx > 0.3 else 'end' if nx < -0.3 else 'middle'
            if abs(ny) < 0.6:
                ly += 4.6
            else:
                lx -= nx * 8; ly += (6 if ny > 0 else -1)
            gate = '%s%d' % (letter, i + 1)
            planes.append(
                '<a class="sf-plane is-%s" href="%s.html" data-slug="%s" data-name="%s" data-short="%s" aria-label="%s — open cabin and hold rules">'
                '<line x1="%s" y1="%s" x2="%s" y2="%s" class="sf-jet"/>'
                '<g transform="translate(%s %s) rotate(%s)"><circle r="17" class="sf-pad"/><path d="%s" class="sf-ac"/></g>'
                '<text x="%s" y="%s" text-anchor="%s" class="sf-lab"><tspan class="sf-gate">%s </tspan>%s</text></a>' % (
                    cls, slug, slug, html.escape(A['name']), html.escape(SHORT[slug]), html.escape(A['name']),
                    f(sx), f(sy), f(px - nx * 14), f(py - ny * 14),
                    f(px), f(py), f(rot), PLANE,
                    f(lx), f(ly), anc, gate, html.escape(SHORT[slug])))
    n_air = sum(len(ss) for _, _, _, ss in BRANCHES)
    ra = P['hall'] - 11
    hall = ('<g class="sf-hall" aria-hidden="true"><circle cx="{cx}" cy="{cy}" r="{r}" class="sf-hall-c"/>'
            '<circle cx="{cx}" cy="{cy}" r="{r2}" class="sf-hall-i"/>'
            '<path id="sf-arc-top" d="M {x1},{cy} A {ra},{ra} 0 0 1 {x2},{cy}" fill="none"/>'
            '<path id="sf-arc-bot" d="M {bx1},{cy} A {rb},{rb} 0 0 0 {bx2},{cy}" fill="none"/>'
            '<text class="sf-hall-t"><textPath href="#sf-arc-top" startOffset="50%" text-anchor="middle">CENTRAL HALL</textPath></text>'
            '<text class="sf-hall-t"><textPath href="#sf-arc-bot" startOffset="50%" text-anchor="middle">· {n_air} AIRLINES ·</textPath></text>'
            ).format(cx=f(cx), cy=f(cy), r=P['hall'], r2=P['hall'] - 22, ra=ra, rb=ra + 7, n_air=n_air,
                     x1=f(cx - ra), x2=f(cx + ra), bx1=f(cx - ra - 7), bx2=f(cx + ra + 7))
    star = []
    for k in range(6):
        b = math.radians(-90 + 60 * k)
        x2, y2 = cx + 30 * math.cos(b), cy + 30 * math.sin(b)
        star.append('<line x1="%s" y1="%s" x2="%s" y2="%s"/>' % (f(cx), f(cy), f(x2), f(y2)))
        for s in (1, -1):
            c = math.radians(-90 + 60 * k + s * 45)
            mx, my = cx + 17 * math.cos(b), cy + 17 * math.sin(b)
            star.append('<line x1="%s" y1="%s" x2="%s" y2="%s"/>' % (f(mx), f(my), f(mx + 8 * math.cos(c)), f(my + 8 * math.sin(c))))
    hall += '<g class="sf-flake">%s</g><circle cx="%s" cy="%s" r="4" class="sf-hub"/>' % (''.join(star), f(cx), f(cy))
    hall += '<text x="%s" y="%s" class="sf-n">N</text></g>' % (f(cx), f(cy - P['hall'] - 6))
    svg = ('<svg class="sf-svg" xmlns="http://www.w3.org/2000/svg" viewBox="%d %d %d %d" width="%d" height="%d" role="group" '
           'aria-labelledby="sf-title"><title id="sf-title">Snowflake Airport: Central Hall · %d airlines parked on six concourses</title>%s%s%s%s<g class="sf-planes">%s</g></svg>') % (
        VIEW_X, VIEW_Y, VIEW_W, VIEW_H, VIEW_W, VIEW_H, n_air, ''.join(g), ''.join(spines), hall, ''.join(signs), ''.join(planes))
    return svg

# ---------- 3. page ----------
def esc(s): return html.escape(s, quote=True)

def build_main(data, svg):
    cnt = len(data)
    legend = ('<ul class="sf-legend" aria-label="Legend"><li><svg xmlns="http://www.w3.org/2000/svg" class="sf-lg-icon sf-lg-icon--yes" width="26" height="26" viewBox="-23 -23 46 46" aria-hidden="true" focusable="false"><circle r="21" class="sf-lg-disc"/><path d="M0,-13 C1.6,-13 2.4,-11 2.4,-8.5 L2.4,-3 L13,3 L13,5.6 L2.4,2.6 L2.2,8.6 L5.6,11.2 L5.6,13 L0,11.8 L-5.6,13 L-5.6,11.2 L-2.2,8.6 L-2.4,2.6 L-13,5.6 L-13,3 L-2.4,-3 L-2.4,-8.5 C-2.4,-11 -1.6,-13 0,-13 Z" class="sf-lg-plane" transform="scale(1.26)"/></svg><span class="sf-lg-text">Cabin pets</span></li>'
              '<li><svg xmlns="http://www.w3.org/2000/svg" class="sf-lg-icon sf-lg-icon--no" width="26" height="26" viewBox="-23 -23 46 46" aria-hidden="true" focusable="false"><circle r="21" class="sf-lg-disc"/><path d="M0,-13 C1.6,-13 2.4,-11 2.4,-8.5 L2.4,-3 L13,3 L13,5.6 L2.4,2.6 L2.2,8.6 L5.6,11.2 L5.6,13 L0,11.8 L-5.6,13 L-5.6,11.2 L-2.2,8.6 L-2.4,2.6 L-13,5.6 L-13,3 L-2.4,-3 L-2.4,-8.5 C-2.4,-11 -1.6,-13 0,-13 Z" class="sf-lg-plane" transform="scale(1.26)"/></svg><span class="sf-lg-text">No cabin pets</span></li><li><svg xmlns="http://www.w3.org/2000/svg" class="sf-lg-icon sf-lg-icon--tbc" width="26" height="26" viewBox="-23 -23 46 46" aria-hidden="true" focusable="false"><circle r="21" class="sf-lg-disc"/><path d="M0,-13 C1.6,-13 2.4,-11 2.4,-8.5 L2.4,-3 L13,3 L13,5.6 L2.4,2.6 L2.2,8.6 L5.6,11.2 L5.6,13 L0,11.8 L-5.6,13 L-5.6,11.2 L-2.2,8.6 L-2.4,2.6 L-13,5.6 L-13,3 L-2.4,-3 L-2.4,-8.5 C-2.4,-11 -1.6,-13 0,-13 Z" class="sf-lg-plane" transform="scale(1.26)"/></svg><span class="sf-lg-text">Check airline / see rules</span></li></ul>')
    dir_items = ''.join('<li><a href="%s.html">%s</a> <span>%s</span></li>' % (a['slug'], esc(a['name']), esc(a['summary']))
                        for a in sorted(data, key=lambda x: x['name'].lower()))
    br = ''.join('<li><b>%s · %s</b> %s</li>' % (l, esc(t), esc(', '.join(SHORT[s] for s in ss))) for (l, t, _, ss) in BRANCHES)
    return (
        '<main class="wrap airport-main sf-main" id="main">'
        '<section class="sf-head" aria-labelledby="sf-h1"><div class="sf-head__t"><h1 id="sf-h1">Airline pet policies</h1>'
        '<p class="sf-sub">Snowflake Airport · tap a plane for its cabin and hold rules</p></div>'
        '<p class="sf-head__a"><a href="compare/">Compare airline policies →</a><a href="snub-nosed-breeds.html">Snub-nosed breeds →</a></p></section>'
        '<div class="sf-tools"><label class="sf-find"><span class="sr">Find an airline</span>'
        '<input id="airline-filter" type="search" autocomplete="off" placeholder="Find an airline, e.g. Delta, Air France" aria-describedby="airline-count"/></label>'
        '<p id="airline-count" class="sf-count" role="status" aria-live="polite">%d airlines</p>%s'
        '<div class="sf-zoom" role="group" aria-label="Map zoom"><button type="button" class="sf-zb" data-z="out" aria-label="Zoom out">−</button>'
        '<button type="button" class="sf-zb" data-z="reset" aria-label="Fit the whole airport">1:1</button>'
        '<button type="button" class="sf-zb" data-z="in" aria-label="Zoom in">+</button></div></div>'
        '<div class="sf-mapwrap"><div class="sf-vp" id="sf-vp"><div class="sf-stage" id="sf-stage">%s</div></div>'
        '<p class="sf-hint"><span class="sf-hd">Scroll to zoom · drag to move · click a plane</span><span class="sf-hm">Pinch to zoom · drag to move · tap a plane</span></p></div>'
        '<details class="sf-dir"><summary>All %d airlines A–Z</summary><ul class="sf-dir__l">%s</ul>'
        '<p class="sf-dir__b">Concourses:</p><ul class="sf-dir__br">%s</ul></details>'
        '<p class="airport-disclaimer">Rules can vary by aircraft, route and season. Every rule in the aircraft diagram is copied from the airline’s PetPolicyCheck page and its last check date is shown. A policy page is not a guarantee of pet acceptance. Not affiliated with any airline.</p>'
        '<div class="sf-modal" id="sf-modal" hidden><div class="sf-modal__bd" data-close></div>'
        '<div class="sf-modal__box" role="dialog" aria-modal="true" aria-labelledby="sf-m-title" tabindex="-1">'
        '<button type="button" class="sf-modal__x" data-close aria-label="Close">×</button><div id="sf-m-body"></div></div></div>'
        '<script id="snowflake-data" type="application/json">%s</script>'
        '</main>') % (cnt, legend, svg, cnt, dir_items, br,
                      json.dumps(data, ensure_ascii=False).replace('</', '<\\/'))

def main():
    data = build_data()
    assert len(data) == sum(len(b[3]) for b in BRANCHES), len(data)
    blob = json.dumps(data, ensure_ascii=False)
    assert '®' not in blob
    svg = build_svg(data)
    path = os.path.join(SITE, 'airlines/index.html')
    h = open(path, encoding='utf-8').read()
    i = h.index('<main'); j = h.index('</main>') + len('</main>')
    h = h[:i] + build_main(data, svg) + h[j:]
    h = re.sub(r'#airline-filter\{[^}]*\}', '', h)
    h = re.sub(r'#airline-count\{[^}]*\}', '', h)
    css = '<link rel="stylesheet" id="sf-css" href="/assets/css/ppc-snowflake-airport.css?v=%s">' % V
    js = '<script src="/assets/js/ppc-snowflake-airport.js?v=%s" defer></script>' % V
    h = re.sub(r'<link rel="stylesheet" id="sf-css"[^>]*>', '', h)
    h = re.sub(r'<script src="/assets/js/ppc-snowflake-airport\.js[^>]*></script>', '', h)
    h = h.replace('</head>', css + '</head>', 1)
    h = h.replace('</body>', js + '</body>', 1)
    open(path, 'w', encoding='utf-8').write(h)
    os.makedirs(os.path.join(SITE, 'airlines/data'), exist_ok=True)
    json.dump(data, open(os.path.join(SITE, 'airlines/data/airport-snowflake.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    for rel in ['airlines/index.html', 'airlines/data/airport-snowflake.json',
                'assets/css/ppc-snowflake-airport.css', 'assets/js/ppc-snowflake-airport.js']:
        src = os.path.join(SITE, rel)
        if os.path.exists(src):
            os.makedirs(os.path.dirname(os.path.join(STATIC, rel)), exist_ok=True)
            shutil.copy2(src, os.path.join(STATIC, rel))
    print('airlines parsed:', len(data))
    for (l, t, _, ss) in BRANCHES: print(' ', l, t, len(ss))

if __name__ == '__main__':
    main()
