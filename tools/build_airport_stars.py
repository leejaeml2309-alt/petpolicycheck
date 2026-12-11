#!/usr/bin/env python3
"""Snowflake Airport /airlines/: three regional stars (Marc 08/12 and 11/12/2026, lot urgent 11/12).

Replaces ONLY the map <svg> inside #sf-stage and the "Concourses" list of site/airlines/index.html
(the hero, Most viewed row, tools, directory, modal and data stay as they are), then mirrors the page
to static/. Regions, order and short labels live in tools/airport_stars.json.

Rules kept by construction:
- three identical stars (same size, same 6 branches, same gate slots), one distinct colour per star;
- airlines fill the 6 branches in turn (gate 1 of every branch first), so planes stay evenly spread;
- one airline = one plane: a slug listed twice, missing from the data, or a data entry left out fails;
- desktop shows the stars in a row, mobile (<= 820 px) stacks them (layout switched by the page JS
  from data-row / data-col, no second SVG).

--refresh-data re-extracts #snowflake-data from the airline pages with build_snowflake_airport.build_data()
(use it only when an airline page is added; it is not run by default so this lot changes no rule text).
Never runs build.py, never deletes anything.
"""
import html, json, math, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE, STATIC = os.path.join(ROOT, 'site'), os.path.join(ROOT, 'static')
PAGE = 'airlines/index.html'
CFG = json.load(open(os.path.join(ROOT, 'tools', 'airport_stars.json'), encoding='utf-8'))
PLANE = ('M0,-13 C1.6,-13 2.4,-11 2.4,-8.5 L2.4,-3 L13,3 L13,5.6 L2.4,2.6 L2.2,8.6 L5.6,11.2 L5.6,13 L0,11.8 '
         'L-5.6,13 L-5.6,11.2 L-2.2,8.6 L-2.4,2.6 L-13,5.6 L-13,3 L-2.4,-3 L-2.4,-8.5 C-2.4,-11 -1.6,-13 0,-13 Z')
# one star, local coordinates around (0, 0)
HALL, ZA, STEP = 44.0, 62.0, 42.0
BR = 6
ANG = [-90 + 60 * k for k in range(BR)]   # screen degrees, 0 = right, 90 = down
CELL_W, CELL_H, PAD = 530, 530, 16       # one star cell (labels included), measured: widest star 500 x 522

def f(x): return ('%.1f' % x).rstrip('0').rstrip('.')

def star_svg(reg, by, slots):
    key, color, slugs = reg['key'], reg['color'], reg['slugs']
    cap = ZA + slots * STEP + 10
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
    # hall: key letter + count; the region name sits above the star
    out.append('<g class="sf-hall" aria-hidden="true"><circle r="%d" class="sf-hall-c"/><circle r="%d" class="sf-hall-i"/>'
               '<text y="-2" class="sf-hall-k">%s</text><text y="16" class="sf-hall-n">%d planes</text></g>' % (HALL, HALL - 9, key, len(slugs)))
    out.append('<text x="0" y="%s" class="sf-conc" text-anchor="middle">%s · %s</text>' % (f(-cap - 22), key, html.escape(reg['title'].upper())))
    out.append('<g class="sf-planes">')
    for i, slug in enumerate(slugs):
        b, slot = i % BR, i // BR
        ang = ANG[b]; a = math.radians(ang); d = (math.cos(a), math.sin(a))
        r = ZA + (slot + 0.5) * STEP
        px, py = r * d[0], r * d[1]          # the plane sits on its branch, nose pointing outward
        # labels are horizontal and read away from the star: right half -> right, left half -> left,
        # up branch -> right, down branch -> left (180 deg rotational symmetry). On a rising branch the
        # label sits under its plane, on a falling one above it, so it never touches the next plane out.
        if ang in (-90, -30, 30): anc, lx = 'start', px + 19
        else: anc, lx = 'end', px - 19
        ly = py + ((-3 if d[1] < 0 else 13) if abs(d[1]) > 0.9 else (20 if d[1] < 0 else -12))
        A = by[slug]
        cls = 'yes' if A['cabin']['status'] == 'Yes' else ('no' if A['cabin']['status'] == 'No' else 'tbc')
        gate = '%s%d' % (key, i + 1)
        out.append('<a class="sf-plane is-%s" href="%s.html" data-slug="%s" data-name="%s" data-short="%s" aria-label="%s — open cabin and hold rules">'
                   '<g transform="translate(%s %s) rotate(%s)"><circle r="15" class="sf-pad"/><path d="%s" class="sf-ac" transform="scale(.9)"/></g>'
                   '<text x="%s" y="%s" text-anchor="%s" class="sf-lab"><tspan class="sf-gate">%s </tspan>%s</text></a>' % (
                       cls, slug, slug, html.escape(A['name']), html.escape(CFG['short'][slug]), html.escape(A['name']),
                       f(px), f(py), f(ang + 90), PLANE,
                       f(lx), f(ly), anc, gate, html.escape(CFG['short'][slug])))
    out.append('</g></g>')
    return ''.join(out)

def build_svg(data):
    by = {a['slug']: a for a in data}
    regs, slots = CFG['regions'], CFG['slots']
    placed = [s for r in regs for s in r['slugs']]
    dup = sorted({s for s in placed if placed.count(s) > 1})
    assert not dup, 'airline listed twice: %s' % dup
    missing = sorted(set(placed) - set(by)); left = sorted(set(by) - set(placed))
    assert not missing, 'no data for: %s (run with --refresh-data after adding the page)' % missing
    assert not left, 'airline not placed in any star: %s' % left
    assert all(s in CFG['short'] for s in placed), 'short label missing'
    for r in regs: assert len(r['slugs']) <= BR * slots, '%s is full: raise "slots"' % r['key']
    n = len(regs)
    rowW, rowH = n * CELL_W + 2 * PAD, CELL_H + 2 * PAD
    colW, colH = CELL_W + 2 * PAD, n * CELL_H + 2 * PAD
    stars = []
    for i, r in enumerate(regs):
        g = star_svg(r, by, slots)
        rt = 'translate(%d %d)' % (PAD + CELL_W * i + CELL_W // 2 + 6, PAD + 280)
        ct = 'translate(%d %d)' % (PAD + CELL_W // 2 + 6, PAD + CELL_H * i + 280)
        g = g.replace('data-row-t="" data-col-t=""', 'transform="%s" data-row-t="%s" data-col-t="%s"' % (rt, rt, ct), 1)
        stars.append(g)
    title = 'Snowflake Airport: %d airlines in three regional stars (%s)' % (
        len(placed), ', '.join('%s %d' % (r['title'], len(r['slugs'])) for r in regs))
    return ('<svg class="sf-svg sf-svg--stars" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d" '
            'data-row="%d %d" data-col="%d %d" role="group" aria-labelledby="sf-title"><title id="sf-title">%s</title>%s</svg>') % (
        rowW, rowH, rowW, rowH, rowW, rowH, colW, colH, html.escape(title), ''.join(stars))

def concourses():
    return ''.join('<li><b>%s · %s</b> %s</li>' % (r['key'], html.escape(r['title']), html.escape(', '.join(CFG['short'][s] for s in r['slugs'])))
                   for r in CFG['regions'])

def main():
    path = os.path.join(SITE, PAGE)
    h = open(path, encoding='utf-8').read()
    m = re.search(r'(<script id="snowflake-data" type="application/json">)(.*?)(</script>)', h, re.S)
    if '--refresh-data' in sys.argv:
        sys.path.insert(0, os.path.join(ROOT, 'tools'))
        import build_snowflake_airport as B
        data = B.build_data()
        h = h[:m.start(2)] + json.dumps(data, ensure_ascii=False).replace('</', '<\\/') + h[m.end(2):]
        json.dump(data, open(os.path.join(SITE, 'airlines/data/airport-snowflake.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    else:
        data = json.loads(m.group(2).replace('<\\/', '</'))
    svg = build_svg(data)
    i = h.index('<div class="sf-stage" id="sf-stage">') + len('<div class="sf-stage" id="sf-stage">')
    j = h.index('</svg>', i) + len('</svg>')
    h = h[:i] + svg + h[j:]
    h = re.sub(r'(<ul class="sf-dir__br">).*?(</ul>)', lambda x: x.group(1) + concourses() + x.group(2), h, count=1, flags=re.S)
    h = h.replace('<p class="sf-dir__b">Concourses:</p>', '<p class="sf-dir__b">Stars:</p>', 1)
    open(path, 'w', encoding='utf-8').write(h)
    rels = [PAGE] + (['airlines/data/airport-snowflake.json'] if '--refresh-data' in sys.argv else [])
    for rel in rels:
        shutil.copy2(os.path.join(SITE, rel), os.path.join(STATIC, rel))
    for r in CFG['regions']:
        per = [len(r['slugs'][b::BR]) for b in range(BR)]
        print('%s %-22s %2d airlines  per branch %s' % (r['key'], r['title'], len(r['slugs']), per))

if __name__ == '__main__':
    main()
