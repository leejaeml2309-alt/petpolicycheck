#!/usr/bin/env python3
"""Split each products shelf into: shelf page (sub-tickets only) + one page per sub-ticket.

Preview only. Does not run build.py. Reuses existing strings. Hides empty sub-tickets.
"""
from __future__ import annotations

import json
import re
import shutil
from pathlib import Path

ROOT = Path("/workspace/products-fractal-20261130")
SITE = ROOT / "site"
STATIC = ROOT / "static"
TODAY = "2026-11-30"

SLUG = {
    "guides": "guides",
    "underseat": "under-seat",
    "backpacks": "backpacks",
    "crash_tested": "crash-tested",
    "harnesses": "harnesses",
    "covers_boosters": "covers-boosters",
    "travel_beds": "travel-beds",
    "litter_pads": "litter-pads",
    "bowls": "bowls",
    "bottles": "bottles",
    "life_jackets": "life-jackets",
    "coats_cooling": "coats-cooling",
    "hard_kennels": "hard-kennels",
    "travel_kit": "travel-kit",
    "calming": "calming",
    "first_aid": "first-aid",
    "id_airtag": "id-airtag",
    "food_bags": "food-bags",
    "weekenders": "weekenders",
    "organizers": "organizers",
    "boots": "boots",
    "toys": "toys",
    "beds": "beds",
    "travel": "travel",
    "treats": "treats",
}
HIDDEN = {("outdoor", "boots"), ("luggage", "organizers")}
CATS = ["carriers", "car", "comfort", "bowls", "outdoor", "crates", "health", "gifts", "luggage"]
LANGS = ["en", "es", "fr", "de", "it", "ja", "ko"]

DOORS = json.loads((SITE / "data" / "products-doors.json").read_text())


def strings(lang: str) -> dict:
    return DOORS["strings"].get(lang) or DOORS["strings"]["en"]


def t(lang: str, *keys: str, fallback: str = "") -> str:
    cur = strings(lang)
    for k in keys:
        if not isinstance(cur, dict) or k not in cur:
            cur = DOORS["strings"]["en"]
            for kk in keys:
                cur = cur[kk] if isinstance(cur, dict) and kk in cur else fallback
            return cur if isinstance(cur, str) else fallback
        cur = cur[k]
    return cur if isinstance(cur, str) and cur.strip() else fallback


def cat_title(lang: str, cat: str) -> str:
    return t(lang, "categories", cat, "title", fallback=cat)


def sub_title(lang: str, cat: str, sid: str, baked: str = "") -> str:
    if sid == "guides":
        return t(lang, "guides_heading", fallback=baked or "Guides")
    return t(lang, "ticket", cat, sid, fallback=baked or sid)


def crumb_home(lang: str) -> str:
    return t(lang, "crumb_home", fallback="Entrance")


def crumb_products(lang: str) -> str:
    return t(lang, "crumb_products", fallback="Products")


def abs_url(lang: str, path: str) -> str:
    """path like 'products/carriers/under-seat/'."""
    if lang == "en":
        return f"https://petpolicycheck.com/{path}"
    return f"https://petpolicycheck.com/{lang}/{path}"


def shelf_dir(lang: str, cat: str) -> Path:
    if lang == "en":
        return SITE / "products" / cat
    return SITE / lang / "products" / cat


def deepen(html: str) -> str:
    def one(url: str) -> str:
        if url.startswith(("http://", "https://", "//", "/", "#", "mailto:", "tel:", "data:", "javascript:")):
            return url
        return "../" + url

    def hrefsrc(m: re.Match) -> str:
        return f"{m.group(1)}={m.group(2)}{one(m.group(3))}{m.group(2)}"

    html = re.sub(r"""\b(href|src|action)=(['"])([^'"]+)\2""", hrefsrc, html)

    def srcset(m: re.Match) -> str:
        quote = m.group(1)
        parts = []
        for chunk in m.group(2).split(","):
            bit = chunk.strip()
            if not bit:
                continue
            if " " in bit:
                url, rest = bit.split(" ", 1)
                parts.append(one(url) + " " + rest)
            else:
                parts.append(one(bit))
        return f"srcset={quote}{', '.join(parts)}{quote}"

    html = re.sub(r"""srcset=(['"])([^'"]+)\1""", srcset, html)
    return html


def extract_regular_sections(html: str) -> dict[str, str]:
    out = {}
    for m in re.finditer(
        r'<section class="ppc-shelf-section" id="([^"]+)">(.*?)</section>',
        html,
        flags=re.S,
    ):
        out[m.group(1)] = m.group(0)
    return out


def extract_gifts_sections(html: str) -> dict[str, str]:
    out = {}
    for m in re.finditer(r'<section class="g-sec"[^>]*>(.*?)</section>', html, flags=re.S):
        body = m.group(1)
        hid = re.search(r'<h2[^>]*\sid="([^"]+)"', body)
        if hid:
            out[hid.group(1)] = m.group(0)
    return out


def strip_sections(html: str, gifts: bool) -> str:
    if gifts:
        html = re.sub(r'\s*<nav class="g-jump"[^>]*>.*?</nav>', "", html, flags=re.S)
        html = re.sub(r'\s*<section class="g-sec"[^>]*>.*?</section>', "", html, flags=re.S)
        html = re.sub(r'\s*<p class="g-back">.*?</p>', "", html, flags=re.S)
    html = re.sub(r'\s*<section class="ppc-shelf-section" id="[^"]+">.*?</section>', "", html, flags=re.S)
    return html


def rewrite_subcat_hrefs(html: str, cat: str) -> str:
    def repl(m: re.Match) -> str:
        sid = m.group(1)
        if (cat, sid) in HIDDEN:
            return m.group(0)
        slug = SLUG.get(sid, sid.replace("_", "-"))
        return f'href="{slug}/"'

    html = re.sub(r'href="#([A-Za-z0-9_]+)"', repl, html)
    return html


def remove_hidden_subtickets(html: str, cat: str) -> str:
    for sid in [s for c, s in HIDDEN if c == cat]:
        html = re.sub(
            rf'<li>\s*<a class="ppc-ticket ppc-ticket--frame ppc-subcat" href="[^"]*#?{sid}[^"]*".*?</a>\s*</li>',
            "",
            html,
            flags=re.S,
        )
        html = re.sub(
            rf'<li>\s*<a class="ppc-ticket ppc-ticket--frame ppc-subcat" href="{re.escape(SLUG.get(sid, sid))}/".*?</a>\s*</li>',
            "",
            html,
            flags=re.S,
        )
    return html


def set_crumbs(html: str, inner: str) -> str:
    return re.sub(r"<nav class=\"crumbs\">.*?</nav>", f'<nav class="crumbs">{inner}</nav>', html, count=1, flags=re.S)


def set_title(html: str, title: str) -> str:
    return re.sub(r"<title>[^<]*</title>", f"<title>{title}</title>", html, count=1)


def set_canonical_and_hreflang(html: str, lang: str, path: str, langs_ok: list[str]) -> str:
    canon = abs_url(lang, path)
    html = re.sub(r'\s*<link\b[^>]*\brel="canonical"[^>]*/?>', '', html)
    html = re.sub(r'\s*<link\b[^>]*\brel="alternate"[^>]*\bhreflang="[^"]+"[^>]*/?>', '', html)
    html = re.sub(r'\s*<link\b[^>]*\bhreflang="[^"]+"[^>]*\brel="alternate"[^>]*/?>', '', html)
    alts = [f'<link rel="canonical" href="{canon}"/>']
    for L in langs_ok:
        alts.append(f'<link rel="alternate" hreflang="{L}" href="{abs_url(L, path)}"/>')
    alts.append(f'<link rel="alternate" hreflang="x-default" href="{abs_url("en", path)}"/>')
    block = "\n".join(alts)
    html = re.sub(r'(<title>[^<]*</title>)', r'\1\n' + block, html, count=1)
    return html


def replace_cat_header_with_sub(html: str, heading: str) -> str:
    """Keep the header wrapper; drop the shelf hero and lead so the page is the sub-ticket only."""
    def repl(m: re.Match) -> str:
        return f'<div class="ppc-cat-header"><h1>{heading}</h1></div>'

    if re.search(r'<div class="ppc-cat-header">', html):
        return re.sub(r'<div class="ppc-cat-header">.*?</div>', repl, html, count=1, flags=re.S)
    # gifts uses a hero, not ppc-cat-header
    return html


def items_ul_from_section(section_html: str) -> str:
    m = re.search(r'(<ul class="ppc-doors ppc-shelf-items">.*?</ul>)', section_html, flags=re.S)
    if m:
        return m.group(1)
    return section_html


def build_subpage(
    shelf_html: str,
    lang: str,
    cat: str,
    sid: str,
    section_html: str,
    langs_ok: list[str],
    gifts: bool,
) -> str:
    slug = SLUG[sid]
    heading = sub_title(lang, cat, sid)
    shelf_name = cat_title(lang, cat)
    html = deepen(shelf_html)
    # crumbs: home, products, shelf link, current
    # after deepen, existing crumbs paths already went one level up
    if lang == "en":
        home, prod = "../../../index.html", "../../"
    else:
        home, prod = "../../../index.html", "../../"
    crumbs = (
        f'<a href="{home}">{crumb_home(lang)}</a> › '
        f'<a href="{prod}">{crumb_products(lang)}</a> › '
        f'<a href="../">{shelf_name}</a> › {heading}'
    )
    html = set_crumbs(html, crumbs)
    html = set_title(html, f"{heading} | PetPolicyCheck")
    html = set_canonical_and_hreflang(html, lang, f"products/{cat}/{slug}/", langs_ok)

    # Remove shelf-level subcat grid; we'll inject the product/guide list after the header.
    html = re.sub(r'\s*<h2 class="ppc-subcats-heading"[^>]*>.*?</h2>', "", html, count=1, flags=re.S)
    html = re.sub(r'\s*<ul class="ppc-doors ppc-subcats">.*?</ul>', "", html, count=1, flags=re.S)

    frag = deepen(section_html)
    if gifts:
        grid = extract_balanced(frag, '<div class="g-grid"')
        frag = grid or frag
        html = replace_gifts_main(html, heading, frag)
    else:
        html = replace_cat_header_with_sub(html, heading)
        ul = items_ul_from_section(frag)
        # Insert the product list where the subcat grid was: after ppc-cat-header
        html = re.sub(
            r'(<div class="ppc-cat-header">.*?</div>)',
            r"\1\n" + ul,
            html,
            count=1,
            flags=re.S,
        )
    return html



def extract_balanced(html: str, open_tag_prefix: str) -> str | None:
    """Return the first element starting with open_tag_prefix, with nested same-tag closed correctly."""
    start = html.find(open_tag_prefix)
    if start < 0:
        return None
    tag = open_tag_prefix[1:].split()[0].split(">")[0]
    depth = 0
    for m in re.finditer(rf"<{tag}\b[^>]*>|</{tag}>", html[start:]):
        token = m.group(0)
        if token.startswith("</"):
            depth -= 1
        else:
            depth += 1
        if depth == 0:
            return html[start:start + m.end()]
    return None


def replace_gifts_main(html: str, heading: str, frag: str) -> str:
    """Keep sprite/defs and page chrome; drop the Christmas hero so the page is only this sub-ticket."""
    compact = f'<div class="ppc-cat-header"><h1>{heading}</h1></div>\n{frag}'
    hero = extract_balanced(html, '<section class="g-hero"')
    if hero:
        return html.replace(hero, compact, 1)
    return html.replace("</main>", compact + "</main>", 1) if "</main>" in html else html + compact


def fix_lang_hub_gifts_href(lang: str) -> None:
    if lang == "en":
        return
    # language gifts aisles now exist on main; keep the local gifts/ door
    if (SITE / lang / "products" / "gifts" / "index.html").exists():
        return
    p = SITE / lang / "products" / "index.html"
    if not p.exists():
        return
    t = p.read_text()
    # only the gifts door, keep design; point at the real EN gifts shelf
    t2, n = re.subn(
        r'(<a class="ppc-ticket ppc-ticket--frame ppc-door" data-cat="gifts" href=")gifts/(")',
        r"\1/products/gifts/\2",
        t,
        count=1,
    )
    if n:
        p.write_text(t2)
        print(f"  hub {lang}: gifts door -> /products/gifts/")


def process_shelf(lang: str, cat: str, langs_for: dict[str, set[str]]) -> list[str]:
    created: list[str] = []
    d = shelf_dir(lang, cat)
    index = d / "index.html"
    if not index.exists():
        return created
    html = index.read_text()
    gifts = cat == "gifts"
    sections = extract_gifts_sections(html) if gifts else extract_regular_sections(html)
    if gifts and not sections:
        # language gifts aisles use the same ppc-shelf-section markup as other doors
        sections = extract_regular_sections(html)
        gifts = False  # treat like a regular aisle for strip/build

    # langs that also have this shelf (for hreflang on sub-pages)
    langs_ok = [L for L in LANGS if (L in langs_for and cat in langs_for[L])]

    # write sub-pages for non-empty, non-hidden
    for sid, sec in sections.items():
        if (cat, sid) in HIDDEN:
            print(f"  skip hidden {lang}/{cat}/{sid}")
            continue
        # empty? no product/guide cards
        has_item = "ppc-item" in sec or "g-card" in sec
        if not has_item:
            print(f"  skip empty {lang}/{cat}/{sid}")
            continue
        if sid not in SLUG:
            raise SystemExit(f"no slug for {sid}")
        slug = SLUG[sid]
        # Build from a stripped copy so other sub-tickets' lists never leak,
        # and so a later strip cannot remove the section we just inserted (gifts).
        template = strip_sections(html, gifts=gifts)
        sub_html = build_subpage(template, lang, cat, sid, sec, langs_ok, gifts)
        dest_dir = d / slug
        dest_dir.mkdir(parents=True, exist_ok=True)
        (dest_dir / "index.html").write_text(sub_html)
        path = f"products/{cat}/{slug}/" if lang == "en" else f"{lang}/products/{cat}/{slug}/"
        created.append(path)
        print(f"  + {path}")

    # rewrite the shelf itself: no product/guide lists, real sub-ticket URLs
    shelf = strip_sections(html, gifts=gifts)
    shelf = rewrite_subcat_hrefs(shelf, cat)
    shelf = remove_hidden_subtickets(shelf, cat)
    shelf = set_canonical_and_hreflang(shelf, lang, f"products/{cat}/", langs_ok)
    index.write_text(shelf)
    print(f"  updated shelf {lang}/{cat}/")
    return created


def update_sitemap(paths: list[str]) -> None:
    sm_path = SITE / "sitemap.xml"
    sm = sm_path.read_text()
    existing = set(re.findall(r"<loc>([^<]+)</loc>", sm))
    # also add the 9 shelf URLs if missing
    extra = []
    for lang in LANGS:
        for cat in CATS:
            d = shelf_dir(lang, cat)
            if (d / "index.html").exists():
                rel = f"products/{cat}/" if lang == "en" else f"{lang}/products/{cat}/"
                extra.append(rel)
        hub = "products/" if lang == "en" else f"{lang}/products/"
        extra.append(hub)
        if lang != "en" and (SITE / lang / "products" / "index.html").exists():
            extra.append(f"{lang}/products/")
    all_rels = []
    seen = set()
    for rel in extra + paths:
        if rel not in seen:
            seen.add(rel)
            all_rels.append(rel)
    additions = []
    for rel in all_rels:
        loc = f"https://petpolicycheck.com/{rel}"
        if loc not in existing:
            additions.append(
                f"<url><loc>{loc}</loc><lastmod>{TODAY}</lastmod></url>"
            )
    if additions:
        if not sm.rstrip().endswith("</urlset>"):
            raise SystemExit("sitemap missing urlset close")
        sm = sm.rstrip()[:-10] + "\n" + "\n".join(additions) + "\n</urlset>\n"
        sm_path.write_text(sm)
        print(f"sitemap: added {len(additions)} URLs")
    else:
        print("sitemap: nothing to add")


def mirror(rel: Path) -> None:
    src = SITE / rel
    if not src.exists():
        return
    dest = STATIC / rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    if src.is_dir():
        if dest.exists():
            shutil.copytree(src, dest, dirs_exist_ok=True)
        else:
            shutil.copytree(src, dest)
    else:
        shutil.copy2(src, dest)


def main() -> None:
    langs_for: dict[str, set[str]] = {}
    for lang in LANGS:
        langs_for[lang] = set()
        for cat in CATS:
            if (shelf_dir(lang, cat) / "index.html").exists():
                langs_for[lang].add(cat)

    created: list[str] = []
    for lang in LANGS:
        for cat in CATS:
            if cat not in langs_for[lang]:
                continue
            print(f"== {lang}/{cat} ==")
            created.extend(process_shelf(lang, cat, langs_for))
        fix_lang_hub_gifts_href(lang)

    update_sitemap(created)

    # mirror changed trees
    shutil.copy2(SITE / "sitemap.xml", STATIC / "sitemap.xml")
    for lang in LANGS:
        for cat in CATS:
            d = shelf_dir(lang, cat)
            if not d.exists():
                continue
            rel = d.relative_to(SITE)
            for f in d.rglob("index.html"):
                mirror(f.relative_to(SITE))
        # language hubs (gifts href)
        if lang != "en":
            mirror(Path(lang) / "products" / "index.html")

    report = ROOT / "tools" / "fractal-urls.txt"
    report.write_text("\n".join(created) + "\n")
    print(f"CREATED {len(created)} sub-pages")
    print("wrote", report)


if __name__ == "__main__":
    main()
