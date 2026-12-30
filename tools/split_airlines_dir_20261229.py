#!/usr/bin/env python3
"""One-off deterministic generation (29 Dec 2026): split each airline's "Cabin · Hold · Cargo" summary
in the /airlines/ A-Z directory into one line per item, with a coloured label (icon + the original label words).
Only wraps existing text: no word is added, removed or translated. Separators " · " between items become line breaks.
Usage: split_airlines_dir.py <index.html> [...]  (idempotent: skips lists already split)"""
import re, sys, html

SEP = re.compile(r'\s+\u00b7\s+|(?<=[\)\uff09])\u00b7\s+')

CABIN = ['cabin', 'cabine', 'cabina', 'kabine', '\u6a5f\u5185', '\uae30\ub0b4']
HOLD = ['hold', 'soute', 'bodega', 'frachtraum', 'stiva', '\u8ca8\u7269\u5ba4', '\u53d7\u8a17', '\ud654\ubb3c\uce78', '\uc704\ud0c1', 'inland nz', 'nz\u56fd\u5185\u7dda', 'nz \uad6d\ub0b4\uc120']
CARGO = ['cargo', 'carga', 'fracht', 'fret', '\u8ca8\u7269', '\uce74\uace0', '\ud654\ubb3c']
SCOPE_CARGO = ['international', 'internacional', 'internazionale', '\u56fd\u969b\u7dda', '\uad6d\uc81c\uc120', 'uk']

def norm(s):
    return html.unescape(s).replace('\u00a0', ' ').strip().lower()

def has(label, words):
    return any(w in label for w in words)

def has_cargo(label):
    # 'Frachtraum', '貨物室' and '화물칸' mean HOLD; do not let the cargo words 'fracht', '貨物', '화물' match inside them
    lab = label.replace('frachtraum', ' ').replace('貨物室', ' ').replace('화물칸', ' ')
    return any(w in lab for w in CARGO)

def classify(seg):
    t = norm(seg)
    m = re.match(r'\s*([^:\uff1a]{1,40})[:\uff1a]', html.unescape(seg).replace('\u00a0', ' '))
    if m:
        lab = m.group(1).strip().lower()
        c, h, g = has(lab, CABIN), has(lab, HOLD), has_cargo(lab)
        if h and g:
            return 'holdcargo'
        if c:
            return 'cabin'
        if h:
            return 'hold'
        if g:
            return 'cargo'
        if lab in SCOPE_CARGO:
            return 'cargo' if lab != 'uk' else 'cargo'
        return 'note'
    # no colon
    if t.startswith('suspended'):
        return 'note'
    if has(t, ['cabin', 'cabine', 'cabina', 'kabin', '\u6a5f\u5185', '\uae30\ub0b4']) and not has(t, ['cargo']):
        return 'cabin'
    if has(t, CARGO) or 'fret' in t or 'freight' in t:
        return 'cargo'
    return 'note'

STATUS = sorted([
    'Yes', 'No', 'Oui', 'Non', 'oui', 'non', 'S\u00ed', 'Ja', 'Nein', 'S\u00ec', '\u53ef', '\u4e0d\u53ef', '\uac00\ub2a5', '\ubd88\uac00',
    'See restrictions', 'voir les restrictions', 'ver restricciones', 'siehe Einschr\u00e4nkungen', 'si vedano le restrizioni', '\u5236\u9650\u3042\u308a', '\uc81c\ud55c \ud655\uc778',
    'See policy', 'voir la politique', 'ver pol\u00edtica', 'siehe Regeln', 'si veda la policy', '\u898f\u5b9a\u3092\u53c2\u7167', '\uaddc\uc815 \ud655\uc778', '\uaddc\uc815 \ucc38\uc870',
    'Check with airline', 'Contact airline', 'not published', 'Not published', 'Cargo only', 'Suspended', 'Mandatory Intl', 'Mandatory',
    'Not permitted', 'Domestic only', 'Cats only', 'on request', 'Eligible routes',
    'Cargo obligatoire', 'Carga obligatoria', 'Cargo-Pflicht', 'Cargo obbligatorio', '\u8ca8\u7269\u5fc5\u9808', '\ud654\ubb3c \ud544\uc218',
    'Lignes \u00e9ligibles', 'Rutas elegibles', 'Rotte idonee', '\u5bfe\u8c61\u8def\u7dda', 'consultar con la aerol\u00ednea', '\ud56d\uacf5\uc0ac \ud655\uc778',
], key=len, reverse=True)

YES_WORDS = ['Yes', 'yes', 'Oui', 'oui', 'Sí', 'sí', 'Si', 'Sì', 'sì', 'Ja', 'ja', '可', '可能', '가능', 'Accepted', 'allowed', 'Allowed', 'Permitted', '許可']
NO_WORDS = ['Not permitted', 'Not allowed', 'not permitted', 'No', 'no', 'Non', 'non', 'Nein', 'nein', '不可', '不允许', '불가', 'Interdit', 'Prohibido', 'Verboten', 'Vietato']

# Whole no-colon entries that explicitly refuse cabin pets. Prefix/suffix split keeps the original order.
NO_COLON = {
    'No cabin pets': ('No', '', 'cabin pets'),
    "Pas d’animaux en cabine": ('Pas d’animaux', '', 'en cabine'),
    "Pas d'animaux en cabine": ("Pas d'animaux", '', 'en cabine'),
    'Sin mascotas en cabina': ('Sin mascotas', '', 'en cabina'),
    'Keine Kabinentiere': ('Keine', '', 'Kabinentiere'),
    'Nessun animale in cabina': ('Nessun animale', '', 'in cabina'),
    '機内不可': ('不可', '機内', ''),
    '기내 불가': ('불가', '기내', ''),
}

def status_chip(word, polarity):
    return '<b class="sf-pol__st sf-pol__st--' + polarity + '">' + word + '</b>'

def semantic_status(rest):
    """Return (polarity, raw status token) or (None, None).
    A clear Yes/No may be followed only by one parenthetical condition; only the status word is coloured.
    Scoped values such as 'No on international flights' remain neutral."""
    plain = html.unescape(rest).replace('\u00a0', ' ').strip()
    for polarity, words in (('no', NO_WORDS), ('yes', YES_WORDS)):
        for w in sorted(words, key=len, reverse=True):
            if not plain.startswith(w):
                continue
            tail = plain[len(w):]
            stripped = tail.lstrip()
            if stripped == '' or re.fullmatch(r'(?:\([^()]*\)|（[^（）]*）)', stripped):
                return polarity, w
    return None, None

def bold_status(rest):
    lead = len(rest) - len(rest.lstrip())
    body = rest[lead:]
    pbody = html.unescape(body).replace('\u00a0', ' ')
    polarity, word = semantic_status(body)
    if polarity and body.startswith(word):
        return rest[:lead] + status_chip(body[:len(word)], polarity) + body[len(word):]
    for s in STATUS:
        if pbody.startswith(s):
            after = pbody[len(s):len(s) + 1]
            if after == '' or after in ' (\uff08/,:;.\u2014':
                if html.unescape(body[:len(s)]) == s:
                    return rest[:lead] + '<b class="sf-pol__st">' + body[:len(s)] + '</b>' + body[len(s):]
    return rest

ICONS = {
 'cabin': '<svg class="sf-pol__ic" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 2.5h2.2c.5 0 .9.4 1 1l.7 5h4.3c.6 0 1 .4 1 1v1.2H6.1L5 4.6H4z"/><path d="M6.4 10.7 5.6 14M11.6 10.7l.8 3.3"/></svg>',
 'hold': '<svg class="sf-pol__ic" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="2" y="5" width="12" height="8.5" rx=".6"/><path d="M6 5V3.4c0-.5.4-.9.9-.9h2.2c.5 0 .9.4.9.9V5M2 8.2h12"/></svg>',
 'cargo': '<svg class="sf-pol__ic" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 1.8 14 4.6v6.8L8 14.2 2 11.4V4.6z"/><path d="M2 4.6 8 7.4l6-2.8M8 7.4v6.8"/></svg>',
}
ICONS['holdcargo'] = ICONS['hold'].replace('sf-pol__ic', 'sf-pol__ic') + ICONS['cargo']

def combined_label(lab):
    m = re.fullmatch(r'(.*?)(\s*(?:/|／|&amp;|&|・)\s*)(.+)', lab, re.S)
    if not m:
        raise ValueError('Cannot split combined label: ' + lab)
    left, sep, right = m.groups()
    # Preserve separator whitespace; the visible separator sits between the two coloured segments.
    m2 = re.fullmatch(r'(\s*)(.*?)(\s*)', sep, re.S)
    return ('<span class="sf-pol__lab sf-pol__lab--split">'
            '<span class="sf-pol__part sf-pol__part--hold">' + ICONS['hold'] + '<span class="sf-pol__k">' + left + '</span></span>'
            '<span class="sf-pol__sep">' + sep + '</span>'
            '<span class="sf-pol__part sf-pol__part--cargo">' + ICONS['cargo'] + '<span class="sf-pol__k">' + right + '</span></span>'
            '</span>')

def plain_label(kind, lab):
    return '<span class="sf-pol__lab">' + ICONS[kind] + '<span class="sf-pol__k">' + lab + '</span></span>'

def render_seg(seg):
    kind = classify(seg)
    if kind == 'note':
        return '<span class="sf-pol__row sf-pol__row--note">' + seg.strip() + '</span>', kind
    raw = seg.strip()
    m = re.match(r'([^:\uff1a]{1,40}[:\uff1a])(.*)', raw, re.S)
    if m:
        lab, rest = m.group(1), m.group(2)
        sp = rest[:len(rest) - len(rest.lstrip())]
        label = combined_label(lab) if kind == 'holdcargo' else plain_label(kind, lab)
        inner = label + sp + bold_status(rest.lstrip())
    elif html.unescape(raw) in NO_COLON:
        word, before, after = NO_COLON[html.unescape(raw)]
        if before:
            at = raw.index(word, len(before))
            inner = plain_label(kind, raw[:len(before)]) + raw[len(before):at] + status_chip(raw[at:], 'no')
        elif after:
            # Keep the category in front? No: preserve the reading order of the original sentence.
            at = raw.index(after)
            inner = status_chip(raw[:len(word)], 'no') + raw[len(word):at] + plain_label(kind, raw[at:])
        else:
            # German "Keine Kabinentiere": the adjective belongs to the refusal as a whole.
            # Keep the category label and mark only the negative word inside it.
            first, remainder = raw.split(' ', 1)
            inner = plain_label(kind, status_chip(first, 'no') + ' ' + remainder)
    else:
        inner = combined_label(raw) if kind == 'holdcargo' else plain_label(kind, raw)
    return '<span class="sf-pol__row sf-pol__row--' + kind + '">' + inner + '</span>', kind

LI = re.compile(r'<li>(<a href="[^"]+">.*?</a>) <span>([^<]*)</span></li>', re.S)

def process(path, report):
    s = open(path, encoding='utf-8').read()
    m = re.search(r'<ul class="sf-dir__l">(.*?)</ul>', s, re.S)
    block = m.group(1)
    if 'sf-pol' in block:
        print(path, 'already split'); return
    def rep(mm):
        a, txt = mm.group(1), mm.group(2)
        segs = [x for x in SEP.split(txt) if x.strip()]
        rows = []
        for sg in segs:
            r, k = render_seg(sg)
            rows.append(r)
            report.append((path, k, html.unescape(sg.strip())))
        return '<li class="sf-air pcc2-card pcc2-lineframe-card pcc2-lineframe-v2"><span class="pcc2-lf__fill" aria-hidden="true"></span>' + a.replace('<a ', '<a class="pcc2-lf-title" ', 1) + ' <span class="sf-pol">' + ' '.join(rows) + '</span></li>'
    nb, n = LI.subn(rep, block)
    s = s[:m.start(1)] + nb + s[m.end(1):]
    open(path, 'w', encoding='utf-8').write(s)
    print(path, 'items', n)

if __name__ == '__main__':
    report = []
    for p in sys.argv[1:]:
        process(p, report)
    import collections
    c = collections.Counter((k, t[:70]) for _, k, t in report if k == 'note')
    for k, v in sorted(c.items()): print(k, v)
    c2 = collections.Counter(k for _, k, _ in report); print(c2)
