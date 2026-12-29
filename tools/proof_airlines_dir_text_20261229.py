#!/usr/bin/env python3
"""Proof: for every airline in every language, the directory text before (origin/main) and after is identical,
ignoring only the item separators (middle dots between items) and whitespace/layout. Also checks hrefs and names."""
import re, subprocess, html, sys
from html.parser import HTMLParser
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LANGS = ['', 'fr/', 'es/', 'de/', 'it/', 'ja/', 'ko/']

class P(HTMLParser):
    def __init__(s):
        super().__init__(convert_charrefs=True); s.items = []; s.cur = None; s.in_a = False; s.stack = []
    def handle_starttag(s, tag, attrs):
        a = dict(attrs)
        if tag == 'li' and s.cur is None and s.inlist:
            s.cur = {'href': None, 'name': '', 'body': '', 'kinds': []}
        if s.cur is not None and tag == 'a' and s.cur['href'] is None:
            s.cur['href'] = a.get('href'); s.in_a = True
        if s.cur is not None and tag == 'span':
            m = re.search(r'sf-pol__row--(\w+)', a.get('class', '') or '')
            if m: s.cur['kinds'].append(m.group(1))
    def handle_endtag(s, tag):
        if tag == 'a': s.in_a = False
        if tag == 'li' and s.cur is not None:
            s.items.append(s.cur); s.cur = None
    def handle_data(s, d):
        if s.cur is None: return
        if s.in_a: s.cur['name'] += d
        else: s.cur['body'] += d

def items(src):
    m = re.search(r'<ul class="sf-dir__l">(.*?)\n?</ul>', src, re.S)
    p = P(); p.inlist = True; p.feed(m.group(1)); return p.items

def norm(t):
    t = t.replace('\u00a0', ' ')
    t = re.sub(r'\s+\u00b7\s+|(?<=[\)\uff09])\u00b7\s+', ' ', t)  # item separators only
    return re.sub(r'\s+', ' ', t).strip()

total = 0; bad = 0; kinds = {}
for l in LANGS:
    path = f'site/{l}airlines/index.html'
    before = subprocess.check_output(['git', '-C', ROOT, 'show', 'origin/main:' + path], text=True)
    after = open(f'{ROOT}/{path}', encoding='utf-8').read()
    b, a = items(before), items(after)
    lang = l.strip('/') or 'en'
    if len(a) != len(b): print(lang, 'COUNT', len(b), len(a)); bad += 1
    for x, y in zip(b, a):
        total += 1
        if norm(x['body']) != norm(y['body']) or x['href'] != y['href'] or x['name'] != y['name']:
            bad += 1; print('DIFF', lang, x['href'], repr(norm(x['body'])), repr(norm(y['body'])))
        for k in y['kinds']: kinds[k] = kinds.get(k, 0) + 1
    # stars block and summary unchanged
    sel = r'<p class="sf-dir__b">.*?</ul>'
    if re.search(sel, before, re.S).group(0) != re.search(sel, after, re.S).group(0):
        print('DIFF block', lang, sel); bad += 1
    # The summary opening tag gained presentation classes; its content must remain identical.
    sel = r'<summary(?:\s[^>]*)?>(.*?)</summary>'
    if re.search(sel, before, re.S).group(1) != re.search(sel, after, re.S).group(1):
        print('DIFF block', lang, sel); bad += 1
    print(f'{lang}: {len(a)} airlines compared')
print('TOTAL compared', total, 'differences', bad)
print('rows by kind', kinds)
sys.exit(1 if bad else 0)
