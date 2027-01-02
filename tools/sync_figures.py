#!/usr/bin/env python3
"""Keep the global figures in site copy (number of airlines, countries) tied to their source data.

Rule 28 of AGENTS.md: these numbers are never typed by hand. This script computes each
figure from the data file the feature really uses, then rewrites ONLY the number in the
static HTML / JS strings (EN, ES, FR, DE, IT, JA, KO). The static number stays in the file
so SEO and no-JS visitors see the right value. Every edit is mirrored to static/.

    python3 tools/sync_figures.py            # rewrite numbers that drifted (site/ and static/)
    python3 tools/sync_figures.py --check    # report drift, exit 1 if any (use in the precheck)
    python3 tools/sync_figures.py --show     # print the computed figures and exit

Never touches build.py. Edits nothing but the digits matched by the patterns below.

Figures (each from its own source, because each tool covers a different set):
  published   airline pages that exist (site/airlines/<slug>.html), must equal airport-snowflake.json
  comparator  rows of site/airlines/data/compare-airlines.json (== airlines-comparator-data.js)
  fit         rows of site/assets/js/fit-airlines-data.js (under-seat fit check, crate calculator)
  planner     rows of site/assets/data/planner/airlines.json (Desk alerts / For pros page)
  planner_countries  rows of site/assets/data/planner/countries.json
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
STATIC = ROOT / "static"
LANGS = ["", "es/", "fr/", "de/", "it/", "ja/"]  # no /ko/ page carries these figures (KO strings live in assets/i18n/*.js)
NON_AIRLINE_PAGES = {"index.html", "snub-nosed-breeds.html"}
# Ceased airlines keep their guide page with a cessation banner, but are no longer in the airline tools.
CEASED_AIRLINES = {"spirit"}


def _js_object(path: Path, var: str) -> dict:
    s = path.read_text(encoding="utf-8")
    # Accept direct assignments and chained assignments such as window.A = window.B = {...}.
    m = re.search(r"window\." + var + r"\s*=\s*(?:window\.[A-Za-z_$][\w$]*\s*=\s*)*(?=\{)", s)
    if not m:
        raise SystemExit(f"{path}: window.{var} not found")
    obj, _ = json.JSONDecoder().raw_decode(s[m.end():])
    return obj


def compute() -> dict:
    pages = sorted(p.stem for p in (SITE / "airlines").glob("*.html")
                   if p.name not in NON_AIRLINE_PAGES and p.stem not in CEASED_AIRLINES)
    snow = json.loads((SITE / "airlines/data/airport-snowflake.json").read_text(encoding="utf-8"))
    snow_slugs = sorted(a["slug"] for a in snow)
    if pages != snow_slugs:
        raise SystemExit("airline pages and airport-snowflake.json disagree: "
                         f"only pages={sorted(set(pages) - set(snow_slugs))} only json={sorted(set(snow_slugs) - set(pages))}")
    cmp_json = json.loads((SITE / "airlines/data/compare-airlines.json").read_text(encoding="utf-8"))
    cmp_js = _js_object(SITE / "assets/js/airlines-comparator-data.js", "PPC_COMPARE")
    n_cmp = len(cmp_json["airlines"])
    if not (n_cmp == cmp_json["meta"]["count"] == len(cmp_js["airlines"]) == cmp_js["meta"]["count"]):
        raise SystemExit("compare-airlines.json and airlines-comparator-data.js disagree on the airline count")
    fit = _js_object(SITE / "assets/js/fit-airlines-data.js", "PPC_COMPARATOR")
    if len(fit["airlines"]) != fit["meta"]["count"]:
        raise SystemExit("fit-airlines-data.js meta.count differs from its rows")
    pl_a = json.loads((SITE / "assets/data/planner/airlines.json").read_text(encoding="utf-8"))
    pl_c = json.loads((SITE / "assets/data/planner/countries.json").read_text(encoding="utf-8"))
    return {"published": len(pages), "comparator": n_cmp, "fit": len(fit["airlines"]),
            "planner": len(pl_a), "planner_countries": len(pl_c)}


# a 2-3 digit number directly followed by an airline word, in every site language
_NUM = r"(?<![\d.,x×])(?P<n>\d{2,3})"
_AIR = (r"(?=(?:-airline|\s+airlines?\b|\s+compagnies?\b|\s+(?:le\s+)?compagnie\b|\s+aerol[ií]neas\b|"
        r"\s+Fluggesellschaften\b|社|航空会社|개\s*항공사))")
AIRLINE_N = re.compile(_NUM + _AIR, re.I)
# Deliberate minimum wording introduced with the 70+ copy (#125), e.g. "Compare 70+ Airlines".
# It is valid while the source contains at least that many airlines.
AIRLINE_MIN_N = re.compile(_NUM + r"(?=\+(?:\s+airlines?\b|\s+compagnies?\b|\s+(?:le\s+)?compagnie\b|"
                           r"\s+aerol[ií]neas\b|\s+Fluggesellschaften\b|社|航空会社|개\s*항공사))", re.I)
COUNTRY_N = re.compile(r"(?<![\d.,x×])(?P<n>\d{1,2})(?=\s*(?:countries|países|pays|Länder|paesi|か国))", re.I)
# the published-airline count inside the /airlines/ index (page copy, SVG title, arc label, A-Z summary)
PUBLISHED_N = re.compile(r"(?<![\d.,x×])(?P<n>\d{2,3})(?=\s+airlines\b)", re.I)


def per_lang(rel: str) -> list[str]:
    return [lang + rel for lang in LANGS]


RULES = [
    # key, regex, files (relative to site/)
    ("published", PUBLISHED_N, ["airlines/index.html"]),
    ("comparator", AIRLINE_N,
     per_lang("airlines/compare/index.html") + ["assets/i18n/compare-ui.js"]
     + per_lang("index.html") + per_lang("pro/desk/index.html") + ["assets/js/petdesk-i18n.js"]
     + ["products/under-seat-carrier-size-by-airline.html", "products/best-airline-approved-soft-carriers.html",
      "ko/products/under-seat-carrier-size-by-airline.html", "ko/products/best-airline-approved-soft-carriers.html"]),
    ("fit", AIRLINE_N, per_lang("crate-calculator/index.html") + ["assets/i18n/fit-ui.js"]),
    ("planner", AIRLINE_N, per_lang("pro/partner/index.html")),
    ("planner_countries", COUNTRY_N, per_lang("pro/partner/index.html")),
]


def process(figures: dict, write: bool) -> list[str]:
    drift: list[str] = []
    for key, rx, files in RULES:
        want = str(figures[key])
        for rel in files:
            for root in (SITE, STATIC):
                p = root / rel
                if not p.is_file():
                    continue
                text = p.read_text(encoding="utf-8")
                minimum = list(AIRLINE_MIN_N.finditer(text)) if rx is AIRLINE_N else []
                if not rx.search(text) and not minimum:
                    drift.append(f"{p.relative_to(ROOT)} [{key}] no figure found (pattern out of date or page reworded)")
                    continue
                bad = [m for m in rx.finditer(text) if m.group("n") != want]
                bad += [m for m in minimum if int(m.group("n")) > figures[key]]
                bad.sort(key=lambda m: m.start())
                if not bad:
                    continue
                for m in bad:
                    line = text.count("\n", 0, m.start()) + 1
                    drift.append(f"{p.relative_to(ROOT)}:{line} [{key}] {m.group('n')} -> {want}")
                if write:
                    out, last = [], 0
                    for m in bad:
                        out.append(text[last:m.start("n")]); out.append(want); last = m.end("n")
                    out.append(text[last:])
                    p.write_text("".join(out), encoding="utf-8")
    return drift


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true", help="report drift and exit 1 if any, change nothing")
    ap.add_argument("--show", action="store_true", help="print the computed figures and exit")
    a = ap.parse_args()
    figures = compute()
    print("figures:", json.dumps(figures))
    if a.show:
        return 0
    drift = process(figures, write=not a.check)
    for d in drift:
        print(("DRIFT " if a.check else "fixed ") + d)
    if a.check:
        print(f"{len(drift)} drifting number(s)")
        return 1 if drift else 0
    print(f"{len(drift)} number(s) rewritten (site/ and static/)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
