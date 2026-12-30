#!/usr/bin/env python3
"""Enlarge the A/E/P centre discs on the seven /airlines/ index maps (29 Dec 2026).
Always starts from the plane coordinates in the given base revision.
Usage: enlarge_airline_star_centres_20261229.py
Moves planes and their labels outward along their own branch. Gate codes and names are unchanged.
Where a branch has free room, every plane on it moves by the same distance (spacing preserved).
On the full E north branch, planes are redistributed evenly up to its existing end."""
from pathlib import Path
import re, math, subprocess

ROOT = Path(__file__).resolve().parents[1]
BASE = '3eb70ab41a'  # original main; the first version of this PR did not change map geometry
RADIUS = 126
START = 160.0

def fmt(v):
    s = f'{v:.1f}'
    return s[:-2] if s.endswith('.0') else s

PLANE = re.compile(r'<a class="sf-plane[^"]*"[^>]*>.*?</a>', re.S)
POS = re.compile(r'<g transform="translate\(([-\d.]+)[ ,]([-\d.]+)\) rotate\(([-\d.]+)\)"')
LAB = re.compile(r'<text x="([-\d.]+)" y="([-\d.]+)" text-anchor="([^"]+)" class="sf-lab">')

def slug(p):
    return re.search(r'data-slug="([^"]+)"', p).group(1)

for lang in ['', 'fr/', 'es/', 'de/', 'it/', 'ja/', 'ko/']:
    rel = f'site/{lang}airlines/index.html'
    f = ROOT / rel
    cur = f.read_text(encoding='utf-8')
    base = subprocess.check_output(['git', '-C', str(ROOT), 'show', f'{BASE}:{rel}'], text=True)
    originals = {slug(m.group(0)): m.group(0) for m in PLANE.finditer(base)}
    branches = {}
    for k, p in originals.items():
        star = re.search(r'<tspan class="sf-gate">([AEP])\d+', p).group(1)
        m = POS.search(p)
        x, y, rot = map(float, m.groups())
        branches.setdefault((star, rot), []).append((math.hypot(x, y), k))
    shifts = {}
    for key, arr in branches.items():
        arr.sort()
        first = arr[0][0]
        last = arr[-1][0]
        delta = START - 118.0
        # Keep exact spacing if the last plane still leaves room before the branch tip (758).
        capacity = max(last, 720.0)
        end = min(last + delta, capacity)
        for r, k in arr:
            if len(arr) == 1:
                nr = r + delta
            else:
                nr = first + delta + (r - first) * (end - (first + delta)) / (last - first)
            m = POS.search(originals[k])
            x, y, rot = map(float, m.groups())
            if r == 0:
                raise SystemExit('plane at centre')
            shifts[k] = (x / r * (nr - r), y / r * (nr - r))

    def replace(m):
        p = m.group(0)
        k = slug(p)
        o = originals[k]
        dx, dy = shifts[k]
        pos = POS.search(o)
        lab = LAB.search(o)
        if not pos or not lab:
            raise SystemExit('Unexpected plane markup: ' + k)
        x, y = float(pos.group(1)) + dx, float(pos.group(2)) + dy
        lx, ly = float(lab.group(1)) + dx, float(lab.group(2)) + dy
        p = POS.sub(lambda _: f'<g transform="translate({fmt(x)} {fmt(y)}) rotate({pos.group(3)})"', p, count=1)
        p = LAB.sub(lambda mm: f'<text x="{fmt(lx)}" y="{fmt(ly)}" text-anchor="{mm.group(3)}" class="sf-lab">', p, count=1)
        return p

    cur, n = PLANE.subn(replace, cur)
    assert n == 99, (rel, n)
    cur, n = re.subn(r'<circle r="[\d.]+" class="sf-hall-c"/>', f'<circle r="{RADIUS}" class="sf-hall-c"/>', cur)
    assert n == 3
    cur, n = re.subn(r'<text (?:x="0" )?y="[-\d.]+" class="sf-hall-k">', '<text x="0" y="0" class="sf-hall-k">', cur)
    assert n == 3
    cur = re.sub(r'<circle r="[\d.]+" class="sf-ring2"/>', f'<circle r="{RADIUS + 7}" class="sf-ring2"/>', cur)
    f.write_text(cur, encoding='utf-8')
    print(rel, 'updated', len(shifts), 'planes')
