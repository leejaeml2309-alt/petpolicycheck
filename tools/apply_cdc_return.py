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


TITER_PAGES = [("en", "thailand"), ("es", "thailand"), ("ko", "thailand"),
               ("en", "india"), ("es", "india")]
TITER_LABEL = {"en": "Titer / Blood test", "es": "Titulación / Sangre", "ko": "항체가 / 혈액검사"}
TITER_OLD = {
    "en": 'None to enter (US return: <span translate="no">RNATT</span>)',
    "es": 'Entrada: no (regreso US: <span translate="no">RNATT</span>)',
    "ko": '입국 불필요 (미국 귀국 시 <span translate="no">RNATT</span>)',
}
TITER_PREVIOUS = {
    "en": f'No {nt("CDC")} blood test for a US-vaccinated dog with the approved form; dogs vaccinated outside the US follow their own rules.',
    "es": f'El {nt("CDC")} no exige una prueba de sangre a los perros vacunados en EE. UU. con el formulario aprobado; los perros vacunados fuera de EE. UU. siguen sus propias normas.',
    "ko": f'승인된 서류가 있는 미국 접종견은 {nt("CDC")} 혈액검사가 필요하지 않습니다. 미국 밖에서 접종한 개는 해당 개에게 적용되는 별도의 규정을 따릅니다.',
}


TITER_ENTRY = {
    ("en", "thailand"): "Entry: no rabies titer test listed in Thailand's official rules.",
    ("en", "india"): f'Entry: no rabies titer test listed in the official rules we checked; a {nt("DGFT")} license may require tests.',
    ("es", "thailand"): 'Entrada: las normas oficiales de Tailandia no mencionan ninguna prueba de titulación antirrábica.',
    ("es", "india"): f'Entrada: las normas oficiales que hemos consultado no mencionan ninguna prueba de titulación antirrábica; una licencia de la {nt("DGFT")} puede exigir pruebas.',
    ("ko", "thailand"): '태국 입국: 태국 공식 규정에는 광견병 항체가 검사가 명시되어 있지 않습니다.',
}
TITER_RETURN = {"en": "Returning to the US:", "es": "Regreso a EE. UU.:", "ko": "미국 귀국:"}


def titer_text(lang, country):
    back = TITER_PREVIOUS[lang]
    if lang == "en":
        back = "no" + back[len("No"):]
    elif lang == "es":
        back = "el" + back[len("El"):]
    return f'{TITER_ENTRY[(lang, country)]} {TITER_RETURN[lang]} {back}'


def titer_tile(lang, text):
    return (f'<li class="pcc-ux30__tile" data-tone="info" id="cdc-return-titer" '
            f'style="grid-column:1 / -1;order:1"><span class="pcc-ux30__k">{TITER_LABEL[lang]}</span>'
            f'<span class="pcc-ux30__v">{text}</span></li>')


def apply_titer(src, lang, country, generated=False):
    if (lang, country) not in TITER_PAGES:
        return src
    new = titer_tile(lang, titer_text(lang, country))
    if src.count(new) == 1:
        return src
    previous = titer_tile(lang, TITER_PREVIOUS[lang])
    if src.count(previous) == 1:
        return src.replace(previous, new)
    old = (f'<li class="pcc-ux30__tile" data-tone="warn"><span class="pcc-ux30__k">{TITER_LABEL[lang]}</span>'
           f'<span class="pcc-ux30__v">{TITER_OLD[lang]}</span></li>')
    if src.count(old) == 1:
        return src.replace(old, new)
    if generated and 'id="quick-summary-30s"' not in src:
        # Generated country guides do not include the 30-second summary.
        box = re.search(rf'<section class="bp-section" id="{BOX_ID}"[^>]*>.*?</section>', src, re.S)
        if not box:
            raise ValueError(f"Cannot locate CDC box in {relpath(lang, country)}")
        # Keep the approved box unchanged and place the clarification directly after it.
        fallback = (
            f'\n<section class="pcc-ux30" id="quick-summary-30s" aria-label="{TITER_LABEL[lang]}">'
            f'<ul class="pcc-ux30__grid">{new}</ul></section>'
        )
        return src[:box.end()] + fallback + src[box.end():]
    raise ValueError(f"Cannot locate titer summary in {relpath(lang, country)}")


def apply_to_page(src, lang, country, data=None):
    if (lang, country) in BOX:
        return apply_titer(apply_box(src, lang, country, data), lang, country)
    if country == "turkey" and lang in TURKEY:
        return apply_turkey(src, lang)
    return src


def apply_to_generated(src, lang, country):
    """Preserve CDC information when a country generator rebuilds a guide."""
    if (lang, country) in BOX:
        return apply_titer(apply_box(src, lang, country), lang, country, generated=True)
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
