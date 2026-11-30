#!/usr/bin/env python3
"""Strip duplicate aisle chrome, bake translated crumbs, add language gift pages."""
from __future__ import annotations

import importlib.util
import re
import shutil
from pathlib import Path

ROOT = Path("/workspace/products-fractal-20261130")
SITE = ROOT / "site"
STATIC = ROOT / "static"
STAMP = "20261130v4c"
TODAY = "2026-11-30"
CATS = ["carriers", "car", "comfort", "bowls", "outdoor", "crates", "health", "gifts", "luggage"]
LANGS = ["en", "es", "fr", "de", "it", "ja", "ko"]

spec = importlib.util.spec_from_file_location("afs", ROOT / "tools" / "apply_fractal_shelves.py")
afs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(afs)

REV = {v: k for k, v in afs.SLUG.items()}


def bump(html: str) -> str:
    for old in ("20261130v3i", "20261130aff1", "20261130v4a", "20261130v4b"):
        html = html.replace(f"products-doors.css?v={old}", f"products-doors.css?v={STAMP}")
        html = html.replace(f"products-doors.js?v={old}", f"products-doors.js?v={STAMP}")
        html = html.replace(f"gifts.css?v={old}", f"gifts.css?v={STAMP}")
    html = html.replace("gifts.css?v=20261126gifts4", f"gifts.css?v={STAMP}")
    return html


def strip_subnav(html: str) -> str:
    return re.sub(r"\s*<nav class=\"ppc-prod-subnav\"[^>]*>.*?</nav>", "", html, flags=re.S)


def set_h1_lead(html: str, title: str, lead: str | None = None) -> str:
    html = re.sub(r"(<div class=\"ppc-cat-header\">\s*<h1[^>]*>)(.*?)(</h1>)", rf"\1{title}\3", html, count=1, flags=re.S)
    html = re.sub(r"(<h1 id=\"g-title\">)(.*?)(</h1>)", rf"\1{title}\3", html, count=1, flags=re.S)
    if lead:
        if re.search(r'<p class="ppc-cat-lead">', html):
            html = re.sub(r'(<p class="ppc-cat-lead">)(.*?)(</p>)', rf"\1{lead}\3", html, count=1, flags=re.S)
        if re.search(r'<p class="g-sub">', html):
            html = re.sub(r'(<p class="g-sub">)(.*?)(</p>)', rf"\1{lead}\3", html, count=1, flags=re.S)
        # drop untranslated long EN intro on language gifts; lead already covers it
    return html


def bake_shelf_crumbs(html: str, lang: str, cat: str) -> str:
    if lang == "en":
        home, prod = "../../index.html", "../"
    else:
        # language shelf is site/{lang}/products/{cat}/
        home, prod = "../../../index.html", "../"
        # wait, original language crumbs used ../../index.html — from fr/products/carriers,
        # ../../ is fr/, ../../../ is site root. Language home might be fr/index.html at ../../index.html
        # Check existing: FR was `<a href="../../index.html">Entrance</a> › <a href="../">Products</a>`
        # Keep existing hrefs, only change labels.
        home_m = re.search(r'<nav class="crumbs"><a href="([^"]+)">', html)
        prod_m = re.search(r'<nav class="crumbs"><a href="[^"]+">[^<]*</a> › <a href="([^"]+)">', html)
        if home_m:
            home = home_m.group(1)
        if prod_m:
            prod = prod_m.group(1)
    inner = (
        f'<a href="{home}">{afs.crumb_home(lang)}</a> › '
        f'<a href="{prod}">{afs.crumb_products(lang)}</a> › {afs.cat_title(lang, cat)}'
    )
    return afs.set_crumbs(html, inner)


def bake_sub_crumbs(html: str, lang: str, cat: str, slug: str) -> str:
    sid = REV.get(slug, slug.replace("-", "_"))
    heading = afs.sub_title(lang, cat, sid)
    shelf = afs.cat_title(lang, cat)
    # keep existing hrefs
    m = re.search(r'<nav class="crumbs"><a href="([^"]+)">.*?<a href="([^"]+)">.*?<a href="([^"]+)">', html, flags=re.S)
    if m:
        home, prod, shelf_href = m.group(1), m.group(2), m.group(3)
    else:
        home, prod, shelf_href = "../../../index.html", "../../", "../"
        if lang != "en":
            # language sub-page already used ../../../ and ../../ and ../
            pass
    inner = (
        f'<a href="{home}">{afs.crumb_home(lang)}</a> › '
        f'<a href="{prod}">{afs.crumb_products(lang)}</a> › '
        f'<a href="{shelf_href}">{shelf}</a> › {heading}'
    )
    html = afs.set_crumbs(html, inner)
    html = re.sub(r"(<div class=\"ppc-cat-header\">\s*<h1[^>]*>)(.*?)(</h1>)", rf"\1{heading}\3", html, count=1, flags=re.S)
    return html


def process_existing() -> None:
    for lang in LANGS:
        for cat in CATS:
            d = afs.shelf_dir(lang, cat)
            index = d / "index.html"
            if not index.exists():
                continue
            html = index.read_text()
            html = strip_subnav(html)
            html = bake_shelf_crumbs(html, lang, cat)
            title = afs.cat_title(lang, cat)
            lead = afs.t(lang, "categories", cat, "lead", fallback="")
            html = set_h1_lead(html, title, lead or None)
            html = afs.set_title(html, f"{title} | PetPolicyCheck")
            html = bump(html)
            # drop untranslated g-intro on already-localised gifts? EN keeps it.
            index.write_text(html)
            afs.mirror(index.relative_to(SITE))
            for sub in sorted(x for x in d.iterdir() if x.is_dir() and (x / "index.html").exists()):
                p = sub / "index.html"
                html = p.read_text()
                html = strip_subnav(html)
                html = bake_sub_crumbs(html, lang, cat, sub.name)
                sid = REV.get(sub.name, sub.name.replace("-", "_"))
                heading = afs.sub_title(lang, cat, sid)
                html = afs.set_title(html, f"{heading} | PetPolicyCheck")
                html = bump(html)
                p.write_text(html)
                afs.mirror(p.relative_to(SITE))
            print(f"  chrome {lang}/{cat}/")


def restore_lang_hub_gifts() -> None:
    for lang in LANGS:
        if lang == "en":
            continue
        p = SITE / lang / "products" / "index.html"
        if not p.exists():
            continue
        t = p.read_text()
        t2, n = re.subn(
            r'(<a class="ppc-ticket ppc-ticket--frame ppc-door" data-cat="gifts" href=")/products/gifts/(")',
            r"\1gifts/\2",
            t,
            count=1,
        )
        if n:
            t2 = bump(t2)
            p.write_text(t2)
            afs.mirror(p.relative_to(SITE))
            print(f"  hub {lang}: gifts door -> gifts/")


def drop_g_intro_on_lang_gifts(html: str) -> str:
    html = re.sub(r"\s*<p class=\"g-intro\">.*?</p>", "", html, count=1, flags=re.S)
    html = re.sub(r"\s*<p class=\"g-eyebrow\">.*?</p>", "", html, count=1, flags=re.S)
    return html


def build_lang_gifts() -> list[str]:
    created: list[str] = []
    en_shelf = SITE / "products" / "gifts" / "index.html"
    en_html = en_shelf.read_text()
    langs_ok = LANGS[:]  # all langs will have gifts after this
    for lang in LANGS:
        if lang == "en":
            continue
        dest = SITE / lang / "products" / "gifts"
        dest.mkdir(parents=True, exist_ok=True)
        html = afs.deepen(en_html)
        html = strip_subnav(html)
        title = afs.cat_title(lang, "gifts")
        lead = afs.t(lang, "categories", "gifts", "lead", fallback="")
        html = bake_shelf_crumbs(html, lang, "gifts")
        html = set_h1_lead(html, title, lead or None)
        html = drop_g_intro_on_lang_gifts(html)
        html = afs.set_title(html, f"{title} | PetPolicyCheck")
        html = afs.set_canonical_and_hreflang(html, lang, "products/gifts/", langs_ok)
        # html lang
        html = re.sub(r'<html lang="[^"]*"', f'<html lang="{lang}"', html, count=1)
        html = bump(html)
        (dest / "index.html").write_text(html)
        afs.mirror((dest / "index.html").relative_to(SITE))
        created.append(f"{lang}/products/gifts/")
        print(f"  + {lang}/products/gifts/")
        # sub-pages from EN
        for slug in ("toys", "beds", "travel", "treats"):
            en_sub = SITE / "products" / "gifts" / slug / "index.html"
            if not en_sub.exists():
                print("  missing EN", slug)
                continue
            sub_html = afs.deepen(en_sub.read_text())
            sub_html = strip_subnav(sub_html)
            sub_html = bake_sub_crumbs(sub_html, lang, "gifts", slug)
            heading = afs.sub_title(lang, "gifts", slug)
            sub_html = afs.set_title(sub_html, f"{heading} | PetPolicyCheck")
            sub_html = afs.set_canonical_and_hreflang(sub_html, lang, f"products/gifts/{slug}/", langs_ok)
            sub_html = re.sub(r'<html lang="[^"]*"', f'<html lang="{lang}"', sub_html, count=1)
            sub_html = bump(sub_html)
            sd = dest / slug
            sd.mkdir(parents=True, exist_ok=True)
            (sd / "index.html").write_text(sub_html)
            afs.mirror((sd / "index.html").relative_to(SITE))
            created.append(f"{lang}/products/gifts/{slug}/")
            print(f"  + {lang}/products/gifts/{slug}/")
    # refresh EN gifts canonical langs_ok now that all langs exist
    en = en_shelf.read_text()
    en = afs.set_canonical_and_hreflang(en, "en", "products/gifts/", langs_ok)
    en_shelf.write_text(en)
    afs.mirror(en_shelf.relative_to(SITE))
    for slug in ("toys", "beds", "travel", "treats"):
        p = SITE / "products" / "gifts" / slug / "index.html"
        html = afs.set_canonical_and_hreflang(p.read_text(), "en", f"products/gifts/{slug}/", langs_ok)
        p.write_text(html)
        afs.mirror(p.relative_to(SITE))
    return created


def bump_hubs() -> None:
    for lang in LANGS:
        p = SITE / "products" / "index.html" if lang == "en" else SITE / lang / "products" / "index.html"
        if p.exists():
            t = bump(p.read_text())
            p.write_text(t)
            afs.mirror(p.relative_to(SITE))


def main() -> None:
    process_existing()
    created = build_lang_gifts()
    restore_lang_hub_gifts()
    bump_hubs()
    afs.update_sitemap(created)
    shutil.copy2(SITE / "sitemap.xml", STATIC / "sitemap.xml")
    shutil.copy2(SITE / "assets" / "css" / "products-doors.css", STATIC / "assets" / "css" / "products-doors.css")
    shutil.copy2(SITE / "assets" / "js" / "products-doors.js", STATIC / "assets" / "js" / "products-doors.js")
    shutil.copy2(SITE / "assets" / "css" / "gifts.css", STATIC / "assets" / "css" / "gifts.css")
    # refresh url list
    urls = []
    for lang in LANGS:
        for cat in CATS:
            d = afs.shelf_dir(lang, cat)
            if not (d / "index.html").exists():
                continue
            for sub in sorted(x for x in d.iterdir() if x.is_dir() and (x / "index.html").exists()):
                if lang == "en":
                    urls.append(f"https://petpolicycheck.com/products/{cat}/{sub.name}/")
                else:
                    urls.append(f"https://petpolicycheck.com/{lang}/products/{cat}/{sub.name}/")
    (ROOT / "tools" / "fractal-urls.txt").write_text("\n".join(urls) + "\n")
    print("created/listed sub-pages", len(urls))
    print("new gift paths", created)


if __name__ == "__main__":
    main()
