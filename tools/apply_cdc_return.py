#!/usr/bin/env python3
"""Apply the CDC return-to-US information to existing country guides.

These guides are maintained as HTML mirrored between site/ and static/.
Content: data/countries-cdc-return.json (CDC pages checked 30 December 2026).
Usage: python3 tools/apply_cdc_return.py [--check] [--tree site|static|both]
Never creates a page for a missing language.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "countries-cdc-return.json"
BOX = [("en", "philippines"), ("es", "philippines"), ("en", "thailand"),
       ("es", "thailand"), ("ko", "thailand"), ("en", "india"), ("es", "india")]
BOX += [(lang, "uae") for lang in ("en", "fr", "de", "es", "it", "ja", "ko")]
NAMES = {
    "F": "Certification of U.S.-issued Rabies Vaccination",
    "C": "CDC",
    "U": "USDA",
    "D": "CDC Dog Import Form",
}
URL1 = "https://www.cdc.gov/importation/dogs/us-vaccinated-high-risk-countries.html"
URL2 = "https://www.cdc.gov/importation/dogs/high-risk-countries.html"
BOX_ID = "before-leaving-us"


def nt(text):
    return f'<span translate="no">{text}</span>'


F = nt(NAMES["F"])
TURKEY = {
    "fr": ("certification USDA obtenue <strong>avant de quitter les USA</strong>",
           f"certification USDA obtenue <strong>avant de quitter les USA</strong>, le formulaire {F}"),
    "de": ("USDA-Formular vor Abreise aus den USA.",
           f"USDA-Formular {F} vor Abreise aus den USA."),
    "es": ("formulario USDA antes de salir de EE. UU.",
           f"formulario USDA {F} antes de salir de EE. UU."),
    "it": ("certificazione USDA prima della partenza dagli USA.",
           f"certificazione USDA {F} prima della partenza dagli USA."),
    "ja": ("米国出発前のUSDA認定書類（または",
           f"米国出発前のUSDA認定書類 {F} （または"),
    "ko": ("출국 전 USDA 인증 서류(또는",
           f"출국 전 USDA 인증 서류 {F} (또는"),
}


def relpath(lang, country):
    prefix = "" if lang == "en" else f"{lang}/"
    return f"{prefix}countries/{country}.html"


def fmt(text, country=""):
    return re.sub(r"\{([FCUD])\}|\{country\}",
                  lambda m: country if m.group(0) == "{country}" else nt(NAMES[m.group(1)]),
                  text)


def render_box(lang, country, data=None):
    data = data or json.loads(DATA.read_text(encoding="utf-8"))
    t = data[lang]
    c = t["countries"].get(country, "")
    def f(s):
        return fmt(s, c)
    colon = " : " if lang == "fr" else "：" if lang == "ja" else ": "
    rows = "\n".join(
        f'    <li style="margin:0 0 .5rem"><strong>{f(k)}</strong>{colon}{f(v)}</li>'
        for k, v in t["rows"]
    )
    return (
        f'<section class="bp-section" id="{BOX_ID}" aria-labelledby="{BOX_ID}-title">\n'
        f'  <h2 id="{BOX_ID}-title">{t["title"]}</h2>\n'
        f'  <p>{f(t["intro"])}</p>\n'
        f'  <ul style="margin:12px 0;padding-left:1.25rem;line-height:1.5">\n{rows}\n'
        f'  </ul>\n'
        f'  <p>{t["sources"]}{colon}<a href="{URL1}">{f(t["link1"])}</a> · '
        f'<a href="{URL2}">{f(t["link2"])}</a></p>\n'
        f'</section>\n'
    )


def apply_box(src, lang, country, data=None):
    box = render_box(lang, country, data)
    existing = re.search(
        rf'<section class="bp-section" id="{BOX_ID}"[^>]*>.*?</section>\n?', src, re.S)
    if existing:
        return src[:existing.start()] + box + src[existing.end():]
    # Directly after the page's title card and before the 30-second summary.
    anchors = list(re.finditer(r'^<section class="pcc-ux30" id="quick-summary-30s"[^>]*>', src, re.M))
    if not anchors:
        hero = re.search(r'<section class="bp-ticket"[^>]*>.*?</section>\n?', src, re.S)
        if hero:
            i = hero.end()
            sep = "" if src[:i].endswith("\n") else "\n"
            return src[:i] + sep + box + src[i:]
    if len(anchors) != 1:
        raise ValueError(f"Cannot locate insertion point in {relpath(lang, country)}")
    i = anchors[0].start()
    return src[:i] + box + src[i:]


def apply_turkey(src, lang):
    old, new = TURKEY[lang]
    if src.count(new) == 1:
        return src
    if src.count(old) != 1:
        raise ValueError(f"Cannot locate USDA document sentence in {relpath(lang, 'turkey')}")
    return src.replace(old, new)


def apply_to_page(src, lang, country, data=None):
    if (lang, country) in BOX:
        return apply_box(src, lang, country, data)
    if country == "turkey" and lang in TURKEY:
        return apply_turkey(src, lang)
    return src


def apply_to_generated(src, lang, country):
    """Preserve CDC information when a country generator rebuilds a guide."""
    if (lang, country) in BOX:
        return apply_box(src, lang, country)
    if country == "turkey" and lang in TURKEY:
        old, new = TURKEY[lang]
        if old in src or new in src:
            return apply_turkey(src, lang)
        if NAMES["F"] not in src:
            # A newly generated Turkey guide may use different wording.
            raise ValueError(f"Name the CDC certification in {relpath(lang, country)}")
    return src


def run(trees=("site", "static"), check=False):
    data = json.loads(DATA.read_text(encoding="utf-8"))
    drift = []
    for tree in trees:
        for lang, country in BOX + [(lang, "turkey") for lang in TURKEY]:
            p = ROOT / tree / relpath(lang, country)
            if not p.is_file():
                raise FileNotFoundError(f"Expected existing page: {p}")
            src = p.read_bytes().decode("utf-8")
            out = apply_to_page(src, lang, country, data)
            if out != src:
                drift.append(str(p.relative_to(ROOT)))
                if not check:
                    p.write_bytes(out.encode("utf-8"))
    return drift


def main():
    args = sys.argv[1:]
    check = "--check" in args
    trees = ("site", "static")
    if "--tree" in args:
        choice = args[args.index("--tree") + 1]
        if choice not in ("site", "static", "both"):
            raise SystemExit("--tree must be site, static or both")
        if choice != "both":
            trees = (choice,)
    drift = run(trees, check)
    for p in drift:
        print(("out of date: " if check else "updated: ") + p)
    print(f"CDC return information: {len(drift)} file(s) {'out of date' if check else 'updated'}")
    return 1 if check and drift else 0


if __name__ == "__main__":
    raise SystemExit(main())
