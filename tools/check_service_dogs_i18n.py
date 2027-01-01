#!/usr/bin/env python3
"""Fail if a non-English assistance-dog block contains untranslated English.
Usage: python3 tools/check_service_dogs_i18n.py [--root DIR]
Official form names and brand names wrapped in translate="no" are ignored.
"""
import argparse, json, os, re, sys
from html.parser import HTMLParser

LANGS = ("fr", "es", "de", "it", "ja", "ko")
DEFAULT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SENTINELS = [
    r"hours?", r"limits", r"before departure", r"approved routes?", r"floor space", r"required",
    r"flights?", r"service animals?", r"service dogs?", r"assistance dogs?",
    r"airlines?", r"passengers?", r"departure", r"pre-clearance", r"advance notice",
    r"advance notification", r"written", r"proof of", r"accredited training",
    r"national body", r"destination import", r"health documents",
    r"international flights", r"harness", r"leash", r"tether", r"all times",
    r"emergency exits?", r"must not", r"not accepted", r"accepted", r"confirm with",
    r"quarantine", r"rabies", r"import permit", r"biosecurity", r"veterinary clearance",
    r"entry rules", r"minimum age", r"months", r"days", r"ceased operations",
    r"not applicable", r"not explicitly", r"official page", r"pet transport",
    r"trained", r"request form", r"recognized", r"certificate", r"forms",
    r"animal reception centre", r"animal quarantine service", r"operates under",
    r"arrivals into", r"free", r"cabin", r"non_verifie", r"the", r"and", r"with",
    r"e\.g\.",
]

class Extract(HTMLParser):
    VOID = {"area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"}
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.parts = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in self.VOID:
            return
        self.stack.append((tag, a.get("translate") == "no"))
    def handle_endtag(self, tag):
        for i in range(len(self.stack)-1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break
        self.parts.append(" ")
    def handle_data(self, data):
        if not any(skip for _, skip in self.stack):
            self.parts.append(data)

TRANSLATIONS = {}
def pattern(lang):
    words = list(SENTINELS)
    # German commonly uses "Airline" for an air carrier.
    if lang == "de":
        words = [w for w in words if w != r"airlines?"]
    return re.compile(r"(?<![A-Za-z])(?:" + "|".join(words) + r")(?![A-Za-z])", re.I)

def check_block(block, lang, source_values=()):
    p = Extract()
    p.feed(block)
    text = re.sub(r"\s+", " ", "".join(p.parts)).strip()
    found = []
    for m in pattern(lang).finditer(text):
        # German "Formulare" is not matched; keep context for diagnostics.
        found.append(m.group(0))
    for v in source_values:
        # Several descriptive words: ignore tiny values and official names handled above.
        translated = TRANSLATIONS.get(lang, {}).get(v)
        if translated is not None and translated.replace("[[", "").replace("]]", "") == v:
            continue
        if len(v.split()) >= 3 and v in text:
            found.append(v)
    if "[[" in text or "]]" in text:
        found.append("unrendered translation marker")
    return sorted(set(found), key=str.lower), text

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=DEFAULT_ROOT)
    args = ap.parse_args()
    root = args.root
    sys.path.insert(0, os.path.join(root, "tools"))
    with open(os.path.join(root, "site/assets/data/pcc-service-dogs.json"), encoding="utf-8") as f:
        data = json.load(f)
    with open(os.path.join(root, "tools/service_dogs_translations.json"), encoding="utf-8") as f:
        translations = json.load(f)

    global TRANSLATIONS
    TRANSLATIONS = translations
    errors = []
    checked = 0
    for lang in LANGS:
        if data.get("translations", {}).get(lang) != translations.get(lang):
            errors.append(f"{lang}: published data translations differ from tools/service_dogs_translations.json")
        for a in data["airlines"]:
            rel = os.path.join(lang, "airlines", a["slug"] + ".html")
            ps = os.path.join(root, "site", rel)
            if not os.path.isfile(ps):
                continue
            with open(ps, encoding="utf-8") as f:
                site = f.read()
            m = re.search(r'<section id="service-dogs".*?</section>', site, re.S)
            if not m:
                errors.append(f"{rel}: missing #service-dogs")
                continue
            pt = os.path.join(root, "static", rel)
            if not os.path.isfile(pt):
                errors.append(f"static/{rel}: missing")
            else:
                with open(pt, "rb") as f1, open(ps, "rb") as f2:
                    if f1.read() != f2.read():
                        errors.append(f"{rel}: site/ and static/ differ")
            sources = []
            for k in ("forms_required","advance_notice","documents_required","seating_and_size","restraint_required","country_restrictions","notes"):
                v = a.get(k)
                for x in (v if isinstance(v, list) else [v]):
                    if isinstance(x, str) and x:
                        sources.append(x)
            found, _ = check_block(m.group(0), lang, sources)
            if found:
                errors.append(f"{rel}: untranslated English: {', '.join(found)}")
            checked += 1

            # Planner and Pro display these same values from the JSON dictionary.
            for x in sources:
                if x not in translations.get(lang, {}):
                    errors.append(f"{rel}: no {lang} translation for {x}")
        seen = set()
        for src, value in translations.get(lang, {}).items():
            html_value = re.sub(r"\[\[(.+?)\]\]", r'<span translate="no">\1</span>', value)
            found, _ = check_block(html_value, lang)
            if found and (lang, src) not in seen:
                errors.append(f"{lang} dictionary: {value!r}: {', '.join(found)}")
                seen.add((lang, src))

    a = os.path.join(root, "site/assets/data/pcc-service-dogs.json")
    b = os.path.join(root, "static/assets/data/pcc-service-dogs.json")
    with open(a, "rb") as f1, open(b, "rb") as f2:
        if f1.read() != f2.read():
            errors.append("pcc-service-dogs.json: site/ and static/ differ")

    if not checked:
        errors.append("No translated service-dog blocks found")
    if errors:
        for e in errors[:80]:
            print("ERROR", e)
        print(f"FAIL: {len(errors)} error(s), {checked} translated blocks checked.")
        return 1
    print(f"OK: {checked} assistance-dog blocks checked in {', '.join(LANGS)}; no untranslated English outside translate=\"no\"; site/static identical.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
