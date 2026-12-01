#!/usr/bin/env python3
"""Adaptive single-line metro header (preview 2026-12-01, cache key KEY below).
1) Injects the label translations (tools/metro_i18n.json) and, per language, the list of station
   paths that exist as a localized page in site/<lang>/ into assets/js/ppc-metro.js.
2) Makes every HTML page with a <header class="top"> load ppc-metro.css/js with the new key
   (site/ and static/), replacing any older ?v= key. Never runs build.py.
"""
import glob, json, os, re, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEY = '20261201al10'
LANGS = ['es', 'fr', 'de', 'it', 'ja', 'ko']

def exists(tree, lang, path):
    p = path.split('#')[0].split('?')[0]
    base = os.path.join(ROOT, tree, lang) if lang else os.path.join(ROOT, tree)
    f = base + p
    return os.path.isfile(os.path.join(f, 'index.html')) if p.endswith('/') else os.path.isfile(f)

def station_urls(js):
    return sorted(set(re.findall(r'\["[^"]+", "(/[^"]*)"\]', js)))

def main():
    js_path = os.path.join(ROOT, 'site/assets/js/ppc-metro.js')
    js = open(js_path, encoding='utf-8').read()
    tr = json.load(open(os.path.join(ROOT, 'tools/metro_i18n.json'), encoding='utf-8'))
    labels = set(re.findall(r'\["([^"]+)", "/', js)) | set(re.findall(r'name: "([^"]+)"', js))
    missing = [l for l in labels if l not in tr['keys']]
    assert not missing, missing
    i18n = {L: dict(zip(tr['keys'], tr[L])) for L in LANGS}
    urls = station_urls(js) + ['/']
    avail = {}
    for L in LANGS:
        avail[L] = {u.split('#')[0].split('?')[0]: 1 for u in urls if exists('site', L, u)}
    blob = '/* @@ADAPTIVE-DATA */ var I18N = %s, LOCAVAIL = %s; /* @@END-ADAPTIVE-DATA */' % (
        json.dumps(i18n, ensure_ascii=False, separators=(',', ':')), json.dumps(avail, separators=(',', ':')))
    js = re.sub(r'/\* @@ADAPTIVE-DATA \*/.*?/\* @@END-ADAPTIVE-DATA \*/', lambda m: blob, js, flags=re.S)
    open(js_path, 'w', encoding='utf-8').write(js)
    shutil.copy2(js_path, os.path.join(ROOT, 'static/assets/js/ppc-metro.js'))
    shutil.copy2(os.path.join(ROOT, 'site/assets/css/ppc-metro.css'), os.path.join(ROOT, 'static/assets/css/ppc-metro.css'))
    stats = {}
    for tree in ('site', 'static'):
        n_upd = n_add = 0
        for f in glob.glob(os.path.join(ROOT, tree, '**/*.html'), recursive=True):
            rel = os.path.relpath(f, os.path.join(ROOT, tree))
            if rel.startswith('assets/') or rel.endswith('print.html'): continue
            h = open(f, encoding='utf-8').read(); o = h
            h = re.sub(r'(ppc-metro\.(?:css|js))\?v=[A-Za-z0-9]+', r'\1?v=' + KEY, h)
            if ('<header class="top' in h or 'footer class="checklist-copy"' in h) and 'ppc-metro.js' not in h:
                if 'ppc-metro.css' not in h:
                    h = h.replace('</head>', '<link rel="stylesheet" id="ppc-metro-css" href="/assets/css/ppc-metro.css?v=%s">\n</head>' % KEY, 1)
                h = h.replace('</body>', '<script src="/assets/js/ppc-metro.js?v=%s" defer></script>\n</body>' % KEY, 1)
                n_add += 1
            if h != o:
                open(f, 'w', encoding='utf-8').write(h)
                if 'ppc-metro.js' in o: n_upd += 1
        stats[tree] = dict(updated=n_upd, added=n_add)
    print(json.dumps(dict(key=KEY, stats=stats, avail={L: len(v) for L, v in avail.items()}), indent=1))

if __name__ == '__main__':
    main()
