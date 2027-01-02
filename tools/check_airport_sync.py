#!/usr/bin/env python3
"""Check that every airport present on PCC pages/data is selectable in every tool that lists airports.

Sources (site/):
  - site/assets/data/pcc-airports.json (generated index: country-map airports + region-map / guide airports)
  - site/assets/js/usa-airports.js and site/assets/js/*-map-geo.js
  - region maps site/countries/*-map.html (window.PCC2_MAP_DATA airports)
  - site/airport/XXX/ guide pages
Tools checked (blocking, exit 1 when an airport is missing):
  - /planner/ (7 languages): departure + arrival selects built by site/assets/js/pcc-planner.js
  - Pet Desk client file /pro/desk/client-file/ (6 languages): site/assets/js/pcc-generator.js
The check is static: it fails if a tool still trims the index with PCCCompare.majorAirports.

    python3 tools/check_airport_sync.py
"""
import json, os, re, sys, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, 'site')

def read(p):
    with open(p, encoding='utf-8') as f:
        return f.read()

def main():
    rc = 0
    index = json.load(open(os.path.join(SITE, 'assets', 'data', 'pcc-airports.json'), encoding='utf-8'))
    idx = {a['iata']: a for a in index['airports']}
    present = {}
    for code in idx:
        present.setdefault(code, 'pcc-airports.json')
    # country-map geo files
    for p in [os.path.join(SITE, 'assets', 'js', 'usa-airports.js')] + sorted(glob.glob(os.path.join(SITE, 'assets', 'js', '*-map-geo.js'))):
        if not os.path.isfile(p):
            continue
        t = read(p)
        for var in re.findall(r'window\.([A-Z_]*AIRPORTS)\s*=\s*\[', t):
            body = t[t.index('window.' + var):]
            body = body[:body.index('];') + 1]
            for c in re.findall(r'"(?:code|iata)"\s*:\s*"([A-Z]{3})"', body):
                present.setdefault(c, os.path.relpath(p, ROOT))
    # region maps
    for p in sorted(glob.glob(os.path.join(SITE, 'countries', '*-map.html'))):
        m = re.search(r'window\.PCC2_MAP_DATA\s*=\s*(\{.*?\});?</script>', read(p), re.S)
        if not m:
            continue
        for a in json.loads(m.group(1)).get('airports') or []:
            if a.get('code'):
                present.setdefault(a['code'], os.path.relpath(p, ROOT))
    # airport guide pages
    for d in sorted(glob.glob(os.path.join(SITE, 'airport', '*'))):
        c = os.path.basename(d)
        if re.fullmatch(r'[A-Z]{3}', c) and os.path.isdir(d):
            present.setdefault(c, os.path.relpath(d, ROOT))

    missing_index = sorted(c for c in present if c not in idx)
    for c in missing_index:
        print('MISSING from pcc-airports.json:', c, '(on', present[c] + ')'); rc = 1

    tools = {
        '/planner/ (pcc-planner.js)': os.path.join(SITE, 'assets', 'js', 'pcc-planner.js'),
        'Pet Desk client file (pcc-generator.js)': os.path.join(SITE, 'assets', 'js', 'pcc-generator.js'),
    }
    for label, p in tools.items():
        s = read(p)
        if 'pcc-airports.json' not in s:
            print('TOOL does not read pcc-airports.json:', label); rc = 1
        trims = [l.strip() for l in s.splitlines() if 'majorAirports(' in l and not l.strip().startswith('/*') and 'no longer trims' not in l]
        if trims:
            print('TOOL trims the airport index with majorAirports:', label, '|', trims[0][:160]); rc = 1
    # site/ and static/ copies identical
    for rel in ['assets/data/pcc-airports.json', 'assets/js/pcc-planner.js', 'assets/js/pcc-generator.js']:
        a, b = os.path.join(ROOT, 'site', rel), os.path.join(ROOT, 'static', rel)
        if os.path.isfile(b) and open(a, 'rb').read() != open(b, 'rb').read():
            print('site/ and static/ differ:', rel); rc = 1
    by_country = {}
    for a in idx.values():
        by_country[a['country']] = by_country.get(a['country'], 0) + 1
    print('check_airport_sync:', 'OK' if rc == 0 else 'KO', '| airports on PCC pages/data', len(present),
          '| index', len(idx), '| missing from index', len(missing_index), '| by country', dict(sorted(by_country.items())))
    return rc

if __name__ == '__main__':
    sys.exit(main())
