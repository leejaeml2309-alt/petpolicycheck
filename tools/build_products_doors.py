#!/usr/bin/env python3
"""Build the PCC /products/ 9-door preview (local only). 20261130doors."""
from __future__ import annotations

import json
import re
import shutil
from pathlib import Path

import numpy as np
from bs4 import BeautifulSoup
from PIL import Image

ROOT = Path("/workspace/products-doors-20261130")
SITE = ROOT / "site"
STATIC = ROOT / "static"
V = "20261130doors"
SIZES = {"480": (480, 270), "720": (720, 405), "1280": (1280, 720)}
LANGS = ("", "fr", "de", "es", "it", "ja")  # "" = EN at site/products

# Existing originals (gold on navy) — recolor only.
REUSED = {
    "carriers": SITE / "img/products/categories/cat-carriers-1280.webp",
    "luggage": SITE / "img/products/categories/cat-luggage-1280.webp",
    "comfort": SITE / "img/products/categories/cat-comfort-1280.webp",
    "car": SITE / "img/products/categories/cat-car-1280.webp",
    "health": SITE / "img/products/categories/cat-health-1280.webp",
    "gifts": SITE / "img/products/categories/cat-gifts-1280.webp",
}
# New drawings for the three categories that had no distinct existing illustration.
NEW = {
    "crates": ROOT / "tools/door-new/door-crates-source.jpg",
    "bowls": ROOT / "tools/door-new/door-bowls-source.jpg",
    "outdoor": ROOT / "tools/door-new/door-outdoor-source.jpg",
}

NEW_ALTS = {
    "crates": "Vintage dark-red and gold line drawing: a Maine Coon sitting unimpressed inside a hard airline crate, and a German shepherd sitting beside it looking skeptically at the kennel",
    "bowls": "Vintage dark-red and gold line drawing: a shih tzu splashing in a collapsible travel bowl, and a cat sitting unimpressed beside a travel water bottle and a small bowl",
    "outdoor": "Vintage dark-red and gold line drawing: a husky standing proudly in a life jacket, and a dark cat in a small vest looking unimpressed",
}


def recolor_navy_to_vintage(im: Image.Image) -> Image.Image:
    """Recolor gold-on-navy line art to vintage dark red with gold strokes. Lines unchanged."""
    arr = np.asarray(im.convert("RGB"), dtype=np.float32)
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
    warmth = (r + g) / 2 - b
    is_gold = (warmth > 8) | ((luma > 70) & (warmth > -5))
    gold_amt = np.clip((luma - 40) / 140, 0, 1)
    gold_amt = np.where(is_gold, np.clip(gold_amt * 1.2 + 0.15, 0, 1), 0)

    bg0 = np.array([42, 10, 12], dtype=np.float32)
    bg1 = np.array([122, 31, 31], dtype=np.float32)
    gold0 = np.array([150, 100, 32], dtype=np.float32)
    gold1 = np.array([243, 220, 152], dtype=np.float32)
    goldm = np.array([201, 162, 74], dtype=np.float32)

    t = np.clip(luma / 80.0, 0, 1)
    fill = bg0[None, None, :] + (bg1 - bg0)[None, None, :] * t[..., None]
    fill = fill + (luma / 255.0 * 20)[..., None] * np.array([0.6, 0.15, 0.1])

    tg = np.clip((luma - 50) / 160.0, 0, 1)
    gold = gold0[None, None, :] * (1 - tg)[..., None] + gold1[None, None, :] * tg[..., None]
    mid = np.exp(-(((luma - 130) / 50) ** 2))[..., None]
    gold = gold * (1 - 0.35 * mid) + goldm[None, None, :] * (0.35 * mid)

    a = gold_amt[..., None]
    out = np.clip(fill * (1 - a) + gold * a, 0, 255).astype(np.uint8)
    return Image.fromarray(out, "RGB")


def snap_already_red(im: Image.Image) -> Image.Image:
    """Gently snap a already dark-red/gold drawing onto the same palette, no redraw."""
    arr = np.asarray(im.convert("RGB"), dtype=np.float32)
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
    warmth = (r + g) / 2 - b
    is_gold = (warmth > 6) | (luma > 70)
    gold_amt = np.clip((luma - 35) / 140, 0, 1)
    gold_amt = np.where(is_gold, np.clip(gold_amt * 1.15 + 0.12, 0, 1), 0)

    bg0 = np.array([42, 10, 12], dtype=np.float32)
    bg1 = np.array([122, 31, 31], dtype=np.float32)
    gold0 = np.array([150, 100, 32], dtype=np.float32)
    gold1 = np.array([243, 220, 152], dtype=np.float32)
    goldm = np.array([201, 162, 74], dtype=np.float32)

    t = np.clip(luma / 85.0, 0, 1)
    fill = bg0[None, None, :] + (bg1 - bg0)[None, None, :] * t[..., None]
    tg = np.clip((luma - 50) / 160.0, 0, 1)
    gold = gold0[None, None, :] * (1 - tg)[..., None] + gold1[None, None, :] * tg[..., None]
    mid = np.exp(-(((luma - 130) / 50) ** 2))[..., None]
    gold = gold * (1 - 0.35 * mid) + goldm[None, None, :] * (0.35 * mid)
    a = gold_amt[..., None]
    out = np.clip(fill * (1 - a) + gold * a, 0, 255).astype(np.uint8)
    return Image.fromarray(out, "RGB")


def write_sizes(im: Image.Image, dest_dir: Path, stem: str) -> None:
    dest_dir.mkdir(parents=True, exist_ok=True)
    rgb = im.convert("RGB")
    for label, size in SIZES.items():
        out = rgb.resize(size, Image.Resampling.LANCZOS)
        path = dest_dir / f"{stem}-{label}.webp"
        out.save(path, "WEBP", quality=88, method=6)


def build_images() -> None:
    dest = SITE / "img/products/doors"
    for key, src in REUSED.items():
        im = recolor_navy_to_vintage(Image.open(src))
        write_sizes(im, dest, f"door-{key}")
        print("recolored", key)
    for key, src in NEW.items():
        im = snap_already_red(Image.open(src))
        write_sizes(im, dest, f"door-{key}")
        print("new snapped", key)


def load_data():
    path = SITE / "data/products-doors.json"
    data = json.loads(path.read_text())
    for cat in data["categories"]:
        if cat["id"] in NEW_ALTS:
            cat["drawing"] = cat["id"]
            cat["alt"] = NEW_ALTS[cat["id"]]
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    return data


def strings(data):
    return data["strings"]["en"]


def count_label(cat) -> str:
    if cat.get("count_label"):
        return cat["count_label"]
    n = len(cat.get("products") or [])
    g = len(cat.get("guides") or [])
    parts = []
    if n:
        parts.append(f"{n} product" + ("s" if n != 1 else ""))
    if g:
        parts.append(f"{g} guide" + ("s" if g != 1 else ""))
    return " · ".join(parts) if parts else ""


def door_img(cat, prefix: str, size: str = "720") -> str:
    if not cat.get("drawing"):
        return ""
    base = f"{prefix}img/products/doors/door-{cat['drawing']}"
    src = f"{base}-{size}.webp?v={V}"
    srcset = ", ".join(f"{base}-{s}.webp?v={V} {s}w" for s in ("480", "720", "1280"))
    alt = cat.get("alt") or ""
    w, h = SIZES[size]
    return (
        f'<img src="{src}" srcset="{srcset}" sizes="(max-width:559px) 40vw, (max-width:820px) 45vw, 32vw" '
        f'width="{w}" height="{h}" alt="{esc(alt)}" decoding="async">'
    )


def esc(s: str) -> str:
    return (
        (s or "")
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def hub_main_html(data, asset_prefix: str) -> str:
    S = strings(data)
    img_prefix = asset_prefix  # e.g. "../" from /products/
    doors = []
    for cat in data["categories"]:
        href = f"{cat['slug']}/"
        # localized gifts: handled by caller if needed; EN uses gifts/
        art = door_img(cat, img_prefix, "720")
        art_cls = "ppc-door-art" if art else 'ppc-door-art is-empty'
        art_html = art or f'<span class="sr-only">{esc(S["empty_art_label"])}</span>'
        cnt = count_label(cat)
        blurb = esc(cat["blurb"])
        if cnt:
            blurb = f"{blurb} {esc(cnt)}."
        doors.append(
            "<li>"
            f'<a class="ppc-door" href="{href}">'
            f'<span class="{art_cls}">{art_html}</span>'
            '<span class="ppc-door-body">'
            f'<h2>{esc(cat["title"])}</h2>'
            f"<p>{blurb}</p>"
            f'<span class="ppc-door-cta">{esc(S["cta"])}</span>'
            "</span></a></li>"
        )
    return (
        f'<p class="ppc-doors-kicker">{esc(S["hub_kicker"])}</p>'
        f'<div class="ppc-doors-head"><h1 class="ppc-doors-title">{esc(S["hub_title"])}</h1></div>'
        f'<ul class="ppc-doors" aria-label="{esc(S["doors_label"])}">'
        + "".join(doors)
        + "</ul>"
        f'<p class="ppc-doors-note">{esc(S["hub_lead"])} {esc(S["always_confirm"])}</p>'
        f'<p class="ppc-doors-disc">{esc(S["disclosure"])}</p>'
    )


def ensure_css_js(html: str, prefix: str) -> str:
    """prefix is relative to the HTML file for ../assets/... paths."""
    css = f'{prefix}assets/css/products-doors.css?v={V}'
    js = f'{prefix}assets/js/products-doors.js?v={V}'
    if "products-doors.css" not in html:
        html = html.replace("</head>", '<link rel="stylesheet" href="' + css + '"></head>', 1)
    if "products-doors.js" not in html:
        html = html.replace("</body>", '<script src="' + js + '" defer></script></body>', 1)
    return html



def replace_main_inner(html: str, inner: str, extra_class: str = "ppc-doors-hub") -> str:
    def add_class(m: re.Match) -> str:
        tag = m.group(0)
        if extra_class and extra_class in tag:
            return tag
        if extra_class and "class=" in tag:
            return re.sub(r'class=(["\'])', r'class=\1' + extra_class + ' ', tag, count=1)
        if extra_class:
            return tag[:-1] + f' class="{extra_class}">'
        return tag
    html, n = re.subn(r"<main\b[^>]*>", add_class, html, count=1)
    if n != 1:
        raise SystemExit("could not find <main>")
    def repl(m: re.Match) -> str:
        return m.group(1) + inner + m.group(3)
    html, n = re.subn(r"(<main\b[^>]*>)(.*?)(</main>)", repl, html, count=1, flags=re.S)
    if n != 1:
        raise SystemExit("could not replace main inner")
    return html


def subnav_html(data, prefix: str, current: str | None, gifts_href: str, aria: str = "Product categories", all_label: str | None = None) -> str:
    S = strings(data)
    all_l = all_label or S["all_products"]
    all_href = prefix  # already includes trailing semantics; pass "./" or "../"
    parts = [f'<nav class="ppc-prod-subnav" aria-label="{esc(aria)}">']
    all_cur = ' aria-current="page"' if current in (None, "all") else ""
    parts.append(f'<a href="{all_href}"{all_cur}>{esc(all_l)}</a>')
    for cat in data["categories"]:
        href = gifts_href if cat["id"] == "gifts" else f"{prefix}{cat['slug']}/"
        cur = ' aria-current="page"' if current == cat["id"] else ""
        cls = ' class="ppc-sub-gifts"' if cat["id"] == "gifts" else ""
        parts.append(f'<a{cls} href="{href}"{cur}>{esc(cat["title"])}</a>')
    parts.append("</nav>")
    return "".join(parts)


SUBNAV_RE = re.compile(r'<nav class="ppc-prod-subnav"[^>]*>.*?</nav>', re.S)


def replace_subnav(html: str, new_nav: str) -> str:
    if SUBNAV_RE.search(html):
        return SUBNAV_RE.sub(new_nav, html, count=1)
    return html


def product_to_category(data) -> dict[str, str]:
    m = {}
    for cat in data["categories"]:
        for item in (cat.get("products") or []) + (cat.get("guides") or []):
            m[item["href"]] = cat["id"]
    return m


def lang_products_dir(lang: str) -> Path:
    return SITE / "products" if lang == "" else SITE / lang / "products"


def asset_prefix_from(html_path: Path, lang: str) -> str:
    """Relative prefix from a file under site/.../products to site/ (for img/ and assets/)."""
    prod = lang_products_dir(lang)
    rel = html_path.relative_to(prod)
    depth = len(rel.parts) - 1  # 0 for index.html or product.html, 1 for cat/index.html
    extra = 1 if lang else 0  # fr/products is one deeper toward site root? 
    # site/products/index.html -> ../
    # site/products/carriers/index.html -> ../../
    # site/fr/products/index.html -> ../../
    # site/fr/products/carriers/index.html -> ../../../
    up = depth + (2 if lang else 1)
    return "../" * up


def gifts_href_for(lang: str, from_cat_dir: bool, from_hub: bool) -> str:
    if lang == "":
        if from_hub:
            return "gifts/"
        if from_cat_dir:
            return "../gifts/"
        return "gifts/"  # product page in products/
    # localized langs have no gifts folder; point at EN gifts
    if from_hub:
        return "../../products/gifts/"
    if from_cat_dir:
        return "../../../products/gifts/"
    return "../../products/gifts/"


def all_href_for(from_cat_dir: bool) -> str:
    return "../" if from_cat_dir else "./"


def build_hub(data, lang: str) -> None:
    path = lang_products_dir(lang) / "index.html"
    html = path.read_text()
    prefix = "../../" if lang else "../"  # to site root assets/img
    # doors img prefix from hub
    inner = hub_main_html(data, prefix)
    # fix gifts href inside generated doors for localized hubs
    if lang:
        inner = inner.replace('href="gifts/"', 'href="../../products/gifts/"')
    html = replace_main_inner(html, inner, "ppc-doors-hub")
    html = ensure_css_js(html, prefix)
    # remove leftover subnav if any ended outside main (shouldn't)
    path.write_text(html)
    print("hub", path.relative_to(SITE))


def shelf_inner(data, cat, img_prefix: str, existing_lis: dict[str, str] | None) -> str:
    S = strings(data)
    art = door_img(cat, img_prefix, "1280")
    if art:
        # adjust sizes attr for hero
        art = art.replace(
            'sizes="(max-width:559px) 40vw, (max-width:820px) 45vw, 32vw"',
            'sizes="(max-width:700px) 100vw, 1100px"',
        )
        hero = f'<figure class="ppc-cat-hero">{art}</figure>'
    else:
        hero = f'<figure class="ppc-cat-hero is-empty" role="img" aria-label="{esc(S["empty_art_label"])}"></figure>'

    def lis(items):
        chunks = []
        for it in items:
            href = it["href"] if it["href"].startswith("../") or it["href"].startswith("http") else f"../{it['href']}"
            # when existing translated <li> is available, reuse its text
            key = it["href"].split("/")[-1]
            if existing_lis and key in existing_lis:
                chunks.append(existing_lis[key])
                continue
            blurb = it.get("blurb") or ""
            span = f'<span class="small">{esc(blurb)}</span>' if blurb else '<span class="small"></span>'
            chunks.append(f'<li><a href="{href}">{esc(it["title"])}</a>{span}</li>')
        return "".join(chunks)

    products_h = f'<h2>{esc(S["products_heading"])}</h2><ul class="plist cards">{lis(cat.get("products") or [])}</ul>' if cat.get("products") else ""
    guides_h = f'<h2>{esc(S["guides_heading"])}</h2><ul class="plist cards guides">{lis(cat.get("guides") or [])}</ul>' if cat.get("guides") else ""
    # crumbs built by caller around this? include here without nav
    return (
        f'<div class="ppc-cat-header">'
        f"<h1>{esc(cat['title'])}</h1>"
        f"{hero}"
        f'<p class="ppc-cat-lead">{esc(cat["lead"])}</p>'
        f"</div>"
        f"{products_h}{guides_h}"
    )


def collect_lis(prod_dir: Path) -> dict[str, str]:
    """Map filename.html -> <li>...</li> from existing category pages (preserves translations)."""
    found: dict[str, str] = {}
    for cat in ("carriers", "luggage", "comfort", "car", "health"):
        p = prod_dir / cat / "index.html"
        if not p.exists():
            continue
        soup = BeautifulSoup(p.read_text(), "html.parser")
        for li in soup.select("ul.plist li"):
            a = li.find("a")
            if not a:
                continue
            href = a.get("href") or ""
            key = href.split("/")[-1]
            if key.endswith(".html"):
                # skip if already seen (guides duplicated in products lists)
                if key not in found:
                    found[key] = str(li)
    return found


def extract_existing_aria(html: str) -> str | None:
    m = re.search(r'<nav class="ppc-prod-subnav"[^>]*aria-label="([^"]+)"', html)
    return m.group(1) if m else None


def extract_all_label(html: str) -> str | None:
    m = re.search(r'<nav class="ppc-prod-subnav"[^>]*>\s*<a href="[^"]*">([^<]+)</a>', html)
    return m.group(1).strip() if m else None


def clone_template(prod_dir: Path) -> str:
    src = prod_dir / "carriers" / "index.html"
    return src.read_text()


def patch_title_desc(html: str, title: str, desc: str) -> str:
    html = re.sub(r"<title>[^<]*</title>", f"<title>{esc(title)} | PetPolicyCheck</title>", html, count=1)
    html = re.sub(
        r'<meta name="description" content="[^"]*"',
        f'<meta name="description" content="{esc(desc)}"',
        html,
        count=1,
    )
    # og:title / og:description if present
    html = re.sub(
        r'<meta property="og:title" content="[^"]*"',
        f'<meta property="og:title" content="{esc(title)} | PetPolicyCheck"',
        html,
        count=1,
    )
    html = re.sub(
        r'<meta property="og:description" content="[^"]*"',
        f'<meta property="og:description" content="{esc(desc)}"',
        html,
        count=1,
    )
    return html


def patch_canonical(html: str, url: str) -> str:
    html = re.sub(
        r'<link rel="canonical" href="https://petpolicycheck.com/[^"]*"',
        f'<link rel="canonical" href="{url}"',
        html,
        count=1,
    )
    return html


def build_shelf(data, lang: str, cat, existing_lis: dict[str, str]) -> None:
    prod_dir = lang_products_dir(lang)
    dest_dir = prod_dir / cat["slug"]
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest = dest_dir / "index.html"
    if dest.exists() and not cat.get("keep_existing_shelf"):
        html = dest.read_text()
    elif dest.exists() and cat.get("keep_existing_shelf"):
        # gifts: only subnav + css
        html = dest.read_text()
        aria = extract_existing_aria(html) or "Product categories"
        all_l = extract_all_label(html)
        prefix = "../"
        gifts = gifts_href_for(lang, from_cat_dir=True, from_hub=False)
        nav = subnav_html(data, prefix, cat["id"], gifts, aria=aria, all_label=all_l)
        html = replace_subnav(html, nav)
        # css prefix from category dir
        asset_prefix = "../../../" if lang else "../../"
        html = ensure_css_js(html, asset_prefix)
        dest.write_text(html)
        print("shelf-keep", dest.relative_to(SITE))
        return
    else:
        html = clone_template(prod_dir)

    aria = extract_existing_aria(html) or "Product categories"
    all_l = extract_all_label(html)
    img_prefix = "../../../" if lang else "../../"
    crumbs_home = "../../index.html" if lang else "../../index.html"
    # from fr/products/crates/ : ../../../index.html is site root? 
    # site/fr/products/crates/index.html -> ../../../index.html is site/index.html, but should be fr home
    if lang:
        crumbs_home = "../../../{lang}/".format(lang=lang)  # not always right; existing uses ../../index.html
        # existing carriers uses ../../index.html from fr/products/carriers/ which is fr/index.html? 
        # fr/products/carriers/ ../../ = fr/  then index.html = fr/index.html. Good.
        crumbs_home = "../../index.html"
        crumbs_prod = "../"
    else:
        crumbs_home = "../../index.html"
        crumbs_prod = "../"

    S = strings(data)
    crumbs = (
        f'<nav class="crumbs"><a href="{crumbs_home}">{esc(S["crumb_home"])}</a> › '
        f'<a href="{crumbs_prod}">{esc(S["crumb_products"])}</a> › {esc(cat["title"])}</nav>'
    )
    prefix = "../"
    gifts = gifts_href_for(lang, from_cat_dir=True, from_hub=False)
    nav = subnav_html(data, prefix, cat["id"], gifts, aria=aria, all_label=all_l)
    inner = crumbs + nav + shelf_inner(data, cat, img_prefix, existing_lis)
    html = replace_main_inner(html, inner, "ppc-doors-shelf")
    html = ensure_css_js(html, img_prefix)
    html = patch_title_desc(html, cat["title"], cat.get("meta_desc") or cat["blurb"])
    lang_path = f"{lang}/" if lang else ""
    html = patch_canonical(html, f"https://petpolicycheck.com/{lang_path}products/{cat['slug']}/")
    dest.write_text(html)
    print("shelf", dest.relative_to(SITE))


def update_product_subnavs(data, lang: str) -> int:
    prod_dir = lang_products_dir(lang)
    mapping = product_to_category(data)
    n = 0
    for p in prod_dir.glob("*.html"):
        if p.name == "index.html":
            continue
        html = p.read_text()
        if "ppc-prod-subnav" not in html:
            continue
        aria = extract_existing_aria(html) or "Product categories"
        all_l = extract_all_label(html)
        prefix = ""  # hrefs like carriers/ from this directory; all products is ./
        # subnav_html uses prefix+slug/ so prefix should be ""
        gifts = gifts_href_for(lang, from_cat_dir=False, from_hub=False)
        current = mapping.get(p.name)
        nav = subnav_html(data, prefix, current, gifts, aria=aria, all_label=all_l)
        # all products href: subnav_html uses prefix which is "" so href="" — fix to ./
        nav = nav.replace('href=""', 'href="./"', 1)
        new = replace_subnav(html, nav)
        if new != html:
            # asset css from products/*.html
            asset_prefix = "../../" if lang else "../"
            new = ensure_css_js(new, asset_prefix)
            p.write_text(new)
            n += 1
    return n


def mirror_to_static(paths: list[Path]) -> None:
    for p in paths:
        rel = p.relative_to(SITE)
        dest = STATIC / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(p, dest)


def collect_changed() -> list[Path]:
    paths = []
    for pattern in (
        "data/products-doors.json",
        "assets/css/products-doors.css",
        "assets/js/products-doors.js",
        "img/products/doors/*",
    ):
        paths.extend(SITE.glob(pattern))
    for lang in LANGS:
        d = lang_products_dir(lang)
        if not d.exists():
            continue
        paths.extend(d.rglob("*.html"))
    return [p for p in paths if p.is_file()]


def main() -> None:
    build_images()
    data = load_data()
    for lang in LANGS:
        prod = lang_products_dir(lang)
        if not prod.exists():
            print("skip missing", lang or "en")
            continue
        lis = collect_lis(prod)
        build_hub(data, lang)
        for cat in data["categories"]:
            build_shelf(data, lang, cat, lis)
        n = update_product_subnavs(data, lang)
        print("product subnavs", lang or "en", n)
    changed = collect_changed()
    mirror_to_static(changed)
    print("mirrored", len(changed), "files to static/")


if __name__ == "__main__":
    main()
