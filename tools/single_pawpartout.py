"""One single Pawpartout link per page: the pill injected by ppc-metro.js in the metro header bar.
Removes the page-HTML duplicates (footer credit, homepage 'Discover Pawpartout' link, about-page link)
in site/ and static/. Keeps plain 'Pawpartout' wording where it is part of a sentence. Idempotent."""
import glob, re, json
R = [
 (re.compile(r'\s*<p class="pawpartout-credit">\s*<a [^>]*pawpartout\.com[^>]*>.*?</a>\s*</p>', re.S), ''),
 (re.compile(r'\s*<a [^>]*href="https?://(?:www\.)?pawpartout\.com/?"[^>]*>\s*(?:Discover|Découvrir|Descubre|Entdecke|Scopri|Entdecken)[^<]*<span class="pawpartout-name">Pawpartout</span>\s*</a>', re.S), ''),
 (re.compile(r'\s*<a [^>]*href="https?://(?:www\.)?pawpartout\.com/?"[^>]*>\s*<span class="pawpartout-name">Pawpartout</span>(?: entdecken|を見る)</a>', re.S), ''),
 (re.compile(r'<a [^>]*href="https?://(?:www\.)?pawpartout\.com/?"[^>]*>\s*(<span class="pawpartout-name">Pawpartout</span>)\s*</a>', re.S), r'\1'),
]
st = {}
for root in ('site', 'static'):
    n = 0
    for f in glob.glob(root + '/**/*.html', recursive=True):
        s = open(f, encoding='utf-8').read(); o = s
        for rx, rep in R: s = rx.sub(rep, s)
        if s != o: open(f, 'w', encoding='utf-8').write(s); n += 1
    left = [f for f in glob.glob(root + '/**/*.html', recursive=True) if 'pawpartout.com' in open(f, encoding='utf-8', errors='ignore').read()]
    st[root] = {'changed': n, 'html_left_with_pawpartout_com': left}
print(json.dumps(st, indent=1))
