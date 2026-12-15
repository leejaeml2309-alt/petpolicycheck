#!/usr/bin/env python3
"""Merge every lot5 direct-routes*.json into site/static assets/data/pcc-direct-routes.json and write
assets/data/direct-routes-index.json listing the copied files (the browser cannot list a folder).
Source: --src DIR (default /workspace/pcc-data-20261215-patch/lot5-liaisons). --check only verifies."""
import json, sys, glob, os, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = '/workspace/pcc-data-20261215-patch/lot5-liaisons'
if '--src' in sys.argv: src = sys.argv[sys.argv.index('--src') + 1]
check = '--check' in sys.argv
files = sorted(os.path.basename(f) for f in glob.glob(os.path.join(src, 'direct-routes*.json')))
merged, covered = {}, []
for fn in files:
    d = json.load(open(os.path.join(src, fn), encoding='utf-8'))
    for dep, countries in d.items():
        if dep.startswith('_') or not isinstance(countries, dict): continue
        tgt = merged.setdefault(dep, {})
        for c, arr in countries.items():
            if not isinstance(arr, list): continue
            lst = tgt.setdefault(c, [])
            seen = {(x.get('airline'), x.get('dest_airport')) for x in lst}
            for x in arr:
                k = (x.get('airline'), x.get('dest_airport'))
                if k not in seen: lst.append(x); seen.add(k)
merged['_about'] = 'Confirmed direct routes departure -> planner destination country (PCC Manager lot5). Merged from: ' + ', '.join(files) + '. A departure present here is COVERED. Only entries with an official source count.'
idx = {'files': ['direct-routes/' + f for f in files]}
outs = {}
for fn in files:
    outs['assets/data/direct-routes/' + fn] = open(os.path.join(src, fn), encoding='utf-8').read()
outs['assets/data/direct-routes-index.json'] = json.dumps(idx, ensure_ascii=False, indent=1) + '\n'
outs['assets/data/pcc-direct-routes.json'] = json.dumps(merged, ensure_ascii=False, indent=1) + '\n'
bad = 0
for base in ('site', 'static'):
    for rel, content in outs.items():
        p = os.path.join(ROOT, base, rel)
        cur = open(p, encoding='utf-8').read() if os.path.exists(p) else None
        if cur != content:
            if check: print('DIFF', base + '/' + rel); bad += 1
            else:
                os.makedirs(os.path.dirname(p), exist_ok=True)
                open(p, 'w', encoding='utf-8').write(content)
pairs = sum(1 for dep in merged if dep != '_about' for c in merged[dep] if merged[dep][c])
print(('CHECK ' if check else '') + ('OK' if not bad else 'KO'), 'files', files, 'covered', sorted(k for k in merged if k != '_about'), 'pairs', pairs)
sys.exit(1 if bad else 0)
