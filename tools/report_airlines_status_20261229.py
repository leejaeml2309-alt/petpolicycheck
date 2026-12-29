#!/usr/bin/env python3
"""Count rendered directory statuses per language and compare the same airline across languages.
Comparison uses airline link slugs (directory order and names differ between languages). Does not change any file."""
import re, json, sys
from pathlib import Path
from collections import Counter, defaultdict

ROOT = Path(__file__).resolve().parents[1]
LANGS = ['en', 'fr', 'es', 'de', 'it', 'ja', 'ko']

def read(lang):
    s = (ROOT / 'site' / ('' if lang == 'en' else lang + '/') / 'airlines/index.html').read_text(encoding='utf-8')
    block = re.search(r'<ul class="sf-dir__l">(.*?)</ul>', s, re.S).group(1)
    out = []
    for m in re.finditer(r'<li class="sf-air[^"]*">(.*?)</li>', block, re.S):
        body = m.group(1)
        a = re.search(r'<a\b([^>]*)>(.*?)</a>', body, re.S)
        href = re.search(r'href="([^"]+)"', a.group(1)).group(1)
        rows = []
        for r in re.finditer(r'<span class="sf-pol__row sf-pol__row--(\w+)">(.*?)(?= <span class="sf-pol__row|$)', body, re.S):
            chunk = r.group(2)
            vals = re.findall(r'sf-pol__st--(yes|no)', chunk)
            assert len(vals) <= 1
            text = re.sub(r'<[^>]+>', '', chunk)
            import html
            rows.append({'kind': r.group(1), 'status': vals[0] if vals else 'neutral', 'text': html.unescape(text)})
        out.append({'name': html.unescape(re.sub('<[^>]+>', '', a.group(2))), 'slug': href.split('/')[-1], 'rows': rows})
    return out

import html
data = {l: read(l) for l in LANGS}
counts = {}
for l in LANGS:
    c = Counter(r['status'] for a in data[l] for r in a['rows'])
    cats = Counter(r['status'] for a in data[l] for r in a['rows'] if r['kind'] != 'note')
    counts[l] = {k: c[k] for k in ('yes', 'no', 'neutral')}
    print(l, counts[l], 'category rows only:', {k: cats[k] for k in ('yes', 'no', 'neutral')})

def grouped(a):
    g = defaultdict(list)
    for r in a['rows']:
        if r['kind'] != 'note':
            g[r['kind']].append(r)
    return g

mismatches = []
for ea in data['en']:
    for l in LANGS[1:]:
        matches = [a for a in data[l] if a['slug'] == ea['slug']]
        if not matches:
            matches = [a for a in data[l] if a['name'] == ea['name']]
        if len(matches) != 1:
            mismatches.append({'airline': ea['name'], 'lang': l, 'category': '?', 'en': 'unmatched airline', 'other': ''})
            continue
        x, y = grouped(ea), grouped(matches[0])
        for k in dict.fromkeys(list(x) + list(y)):
            xs = [r['status'] for r in x.get(k, [])]
            ys = [r['status'] for r in y.get(k, [])]
            if xs != ys:
                mismatches.append({'airline': ea['name'], 'lang': l, 'category': k,
                                   'en': ','.join(xs) or 'absent', 'other': ','.join(ys) or 'absent',
                                   'en_text': ' / '.join(r['text'] for r in x.get(k, [])),
                                   'other_text': ' / '.join(r['text'] for r in y.get(k, []))})

by = defaultdict(list)
for m in mismatches:
    by[(m['airline'], m['category'], m.get('en_text', ''), m['en'], m['other'], m['other_text'])].append(m['lang'])
print('MISMATCHES', len(mismatches), 'airlines', len(set(m['airline'] for m in mismatches)))
for k, ls in by.items():
    print(f"{k[0]} | {k[1]} | en={k[3]} [{k[2]}] | {','.join(ls)}={k[4]} [{k[5]}]")
if len(sys.argv) > 1:
    Path(sys.argv[1]).write_text(json.dumps({'counts': counts, 'mismatches': mismatches}, ensure_ascii=False, indent=2), encoding='utf-8')
