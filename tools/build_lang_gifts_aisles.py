#!/usr/bin/env python3
"""Create live-v3 aisle pages at /{lang}/products/gifts/ from existing strings and EN gift cards."""
from __future__ import annotations

import html
import json
import re
import shutil
from pathlib import Path

ROOT = Path("/workspace/gifts-lang-404-20261130")
SITE = ROOT / "site"
STATIC = ROOT / "static"
TODAY = "2026-11-30"
LANGS = ["es", "fr", "de", "it", "ja", "ko"]
SIDES = ["toys", "beds", "travel", "treats"]
STAMP_IMG = "20261130v3s"

DATA = json.loads((SITE / "data" / "products-doors.json").read_text())
CARDS = json.loads(Path("/tmp/gifts-cards.json").read_text())

SUB_ALT = {
    "toys": "Vintage dark-red and gold line drawing: a black-and-white cat playing with a ball of yarn",
    "beds": "Vintage dark-red and gold line drawing: a Maine Coon loafing on a pet bed",
    "travel": "Vintage dark-red and gold line drawing: a shih tzu sitting in an open suitcase",
    "treats": "Vintage dark-red and gold line drawing: a black cat beside a treat jar and a toy mouse",
}


def strings(lang: str) -> dict:
    return DATA["strings"].get(lang) or DATA["strings"]["en"]


def t(lang: str, *keys: str, fallback: str = "") -> str:
    cur = strings(lang)
    en = DATA["strings"]["en"]
    for k in keys:
        if not isinstance(cur, dict) or k not in cur:
            cur = en
            for kk in keys:
                cur = cur[kk] if isinstance(cur, dict) and kk in cur else fallback
            return cur if isinstance(cur, str) else fallback
        cur = cur[k]
    if isinstance(cur, str) and cur.strip():
        return cur
    cur = en
    for k in keys:
        cur = cur[k] if isinstance(cur, dict) and k in cur else fallback
    return cur if isinstance(cur, str) else fallback


def cat(lang: str, field: str) -> str:
    return t(lang, "categories", "gifts", field, fallback="")


def sub_title(lang: str, sid: str) -> str:
    return t(lang, "ticket", "gifts", sid, fallback=sid)


def count_label(lang: str, n: int) -> str:
    key = "count_product" if n == 1 else "count_products"
    tmpl = t(lang, "ticket", key, fallback="{n} products")
    return tmpl.replace("{n}", str(n))


def esc(s: str) -> str:
    return html.escape(s, quote=True)


def sub_ticket(lang: str, sid: str) -> str:
    title = esc(sub_title(lang, sid))
    alt = esc(SUB_ALT[sid])
    n = 9
    count = esc(count_label(lang, n))
    cta = esc(t(lang, "ticket", "subcat_cta", fallback="Open this section"))
    src = f"../../../img/products/doors/sub/sub-gifts-{sid}-480.webp?v={STAMP_IMG}"
    srcset = (
        f"../../../img/products/doors/sub/sub-gifts-{sid}-480.webp?v={STAMP_IMG} 480w, "
        f"../../../img/products/doors/sub/sub-gifts-{sid}-720.webp?v={STAMP_IMG} 720w"
    )
    return (
        f'<li><a class="ppc-ticket ppc-ticket--frame ppc-subcat" href="#{sid}">'
        f'<span class="ppc-ticket__main"><span class="ppc-door-art">'
        f'<img alt="{alt}" decoding="async" height="270" '
        f'sizes="(max-width:559px) 38vw, (max-width:820px) 40vw, 28vw" '
        f'src="{src}" srcset="{srcset}" width="480"/>'
        f'</span><span class="ppc-ticket__body">'
        f'<h2 class="ppc-ticket__title" data-i18n="ticket.gifts.{sid}">{title}</h2>'
        f'<p class="ppc-door-desc ppc-subcat-count" data-count-kind="products" data-count-n="{n}">{count}</p>'
        f'</span></span><span class="ppc-ticket__stub"><span class="ppc-ticket__cta">'
        f'<span data-i18n="ticket.subcat_cta">{cta}</span>'
        f'<span class="ppc-ticket__arrow" aria-hidden="true">→</span>'
        f"</span></span></a></li>"
    )


def item_card(name: str, amazon: str, lang: str) -> str:
    cta = esc(t(lang, "ticket", "item_cta", fallback="Open"))
    href = esc(amazon or "#")
    title = esc(name or "Gift")
    return (
        f'<li><a class="ppc-ticket ppc-ticket--frame ppc-item" href="{href}" '
        f'rel="sponsored nofollow noopener" target="_blank">'
        f'<span class="ppc-ticket__main"><span class="ppc-ticket__body">'
        f'<h3 class="ppc-ticket__title">{title}</h3>'
        f"</span></span><span class=\"ppc-ticket__stub\"><span class=\"ppc-ticket__cta\">"
        f'<span data-i18n="ticket.item_cta">{cta}</span>'
        f'<span class="ppc-ticket__arrow" aria-hidden="true">→</span>'
        f'<span class="sr"> (opens in a new tab)</span>'
        f"</span></span></a></li>"
    )


def sections(lang: str) -> str:
    parts = []
    heading = esc(t(lang, "ticket", "subcats_heading", fallback="In this shelf"))
    tickets = "".join(sub_ticket(lang, sid) for sid in SIDES)
    parts.append(
        f'<h2 class="ppc-subcats-heading" data-i18n="ticket.subcats_heading">{heading}</h2>'
        f'<ul class="ppc-doors ppc-subcats">{tickets}</ul>'
    )
    for block in CARDS:
        sid = block["sid"]
        title = esc(sub_title(lang, sid))
        items = "".join(item_card(c["name"], c["amazon"], lang) for c in block["cards"])
        parts.append(
            f'<section class="ppc-shelf-section" id="{sid}">'
            f'<h2 data-i18n="ticket.gifts.{sid}">{title}</h2>'
            f'<ul class="ppc-doors ppc-shelf-items">{items}</ul>'
            f"</section>"
        )
    return "\n".join(parts)


def subnav(lang: str, src: str) -> str:
    # reuse the aisle subnav, point gifts at this page, move aria-current
    m = re.search(r"<nav class=\"ppc-prod-subnav\"[^>]*>.*?</nav>", src, flags=re.S)
    if not m:
        return ""
    nav = m.group(0)
    nav = re.sub(r'\s*aria-current="page"', "", nav)
    # existing gifts link may be ../../../products/gifts/ or ../gifts/
    nav = re.sub(
        r'(<a class="ppc-sub-gifts" href=")[^"]+(")',
        r'\1./\2 aria-current="page"',
        nav,
        count=1,
    )
    gift_title = esc(cat(lang, "title"))
    nav = re.sub(
        r'(<a class="ppc-sub-gifts"[^>]*>)[^<]*(</a>)',
        rf"\1{gift_title}\2",
        nav,
        count=1,
    )
    return nav


def set_head(html: str, lang: str) -> str:
    title = cat(lang, "title")
    desc = cat(lang, "meta_desc")
    html = re.sub(r"<title>[^<]*</title>", f"<title>{esc(title)} | PetPolicyCheck</title>", html, count=1)
    if re.search(r'name="description"', html):
        html = re.sub(
            r'<meta[^>]*name="description"[^>]*>',
            f'<meta content="{esc(desc)}" name="description"/>',
            html,
            count=1,
        )
    else:
        html = html.replace("</title>", f'</title>\n<meta content="{esc(desc)}" name="description"/>', 1)
    # drop existing canonical + hreflang, insert after title
    html = re.sub(r"\s*<link\b[^>]*\brel=\"canonical\"[^>]*/?>", "", html)
    html = re.sub(r"\s*<link\b[^>]*\brel=\"alternate\"[^>]*\bhreflang=\"[^\"]+\"[^>]*/?>", "", html)
    html = re.sub(r"\s*<link\b[^>]*\bhreflang=\"[^\"]+\"[^>]*\brel=\"alternate\"[^>]*/?>", "", html)
    alts = [f'<link rel="canonical" href="https://petpolicycheck.com/{lang}/products/gifts/"/>']
    alts.append('<link rel="alternate" hreflang="en" href="https://petpolicycheck.com/products/gifts/"/>')
    for L in LANGS:
        alts.append(f'<link rel="alternate" hreflang="{L}" href="https://petpolicycheck.com/{L}/products/gifts/"/>')
    alts.append('<link rel="alternate" hreflang="x-default" href="https://petpolicycheck.com/products/gifts/"/>')
    html = re.sub(r"(<title>[^<]*</title>)", r"\1\n" + "\n".join(alts), html, count=1)
    # og:url / og:title if present
    html = re.sub(
        r'<meta property="og:url" content="[^"]*"\s*/?>',
        f'<meta property="og:url" content="https://petpolicycheck.com/{lang}/products/gifts/"/>',
        html,
        count=1,
    )
    html = re.sub(
        r'<meta property="og:title" content="[^"]*"\s*/?>',
        f'<meta property="og:title" content="{esc(title)} | PetPolicyCheck"/>',
        html,
        count=1,
    )
    html = re.sub(
        r'<meta property="og:description" content="[^"]*"\s*/?>',
        f'<meta property="og:description" content="{esc(desc)}"/>',
        html,
        count=1,
    )
    return html


def main_html(lang: str, nav: str) -> str:
    title = esc(cat(lang, "title"))
    lead = esc(cat(lang, "lead"))
    alt = esc(cat(lang, "alt"))
    home = esc(t(lang, "crumb_home", fallback="Entrance"))
    prod = esc(t(lang, "crumb_products", fallback="Products"))
    hero = (
        f'<figure class="ppc-cat-hero"><img alt="{alt}" decoding="async" height="720" '
        f'sizes="(max-width:700px) 100vw, 1100px" '
        f'src="../../../img/products/doors/door-gifts-1280.webp?v={STAMP_IMG}" '
        f'srcset="../../../img/products/doors/door-gifts-480.webp?v={STAMP_IMG} 480w, '
        f'../../../img/products/doors/door-gifts-720.webp?v={STAMP_IMG} 720w, '
        f'../../../img/products/doors/door-gifts-1280.webp?v={STAMP_IMG} 1280w" '
        f'width="1280"/></figure>'
    )
    return (
        f'<main class="ppc-doors-shelf wrap" id="main">'
        f'<nav class="crumbs"><a href="../../index.html">{home}</a> › <a href="../">{prod}</a> › {title}</nav>'
        f"{nav}"
        f'<div class="ppc-cat-header"><h1>{title}</h1>{hero}'
        f'<p class="ppc-cat-lead">{lead}</p></div>\n'
        f"{sections(lang)}\n"
        f"</main>"
    )


def build_lang(lang: str) -> None:
    src_path = SITE / lang / "products" / "carriers" / "index.html"
    html = src_path.read_text()
    nav = subnav(lang, html)
    body = main_html(lang, nav)
    html = re.sub(r"<main\b[^>]*>.*?</main>", lambda m: body, html, count=1, flags=re.S)
    html = set_head(html, lang)
    dest_dir = SITE / lang / "products" / "gifts"
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest = dest_dir / "index.html"
    dest.write_text(html)
    static_dest = STATIC / lang / "products" / "gifts"
    static_dest.mkdir(parents=True, exist_ok=True)
    shutil.copy2(dest, static_dest / "index.html")
    print(f"  wrote {lang}/products/gifts/  ({dest.stat().st_size} bytes)")


def update_sitemap() -> None:
    sm_path = SITE / "sitemap.xml"
    sm = sm_path.read_text()
    existing = set(re.findall(r"<loc>([^<]+)</loc>", sm))
    added = []
    for lang in LANGS:
        url = f"https://petpolicycheck.com/{lang}/products/gifts/"
        if url not in existing:
            added.append(f"<url><loc>{url}</loc><lastmod>{TODAY}</lastmod></url>")
    if not added:
        print("sitemap: nothing to add")
        return
    if "</urlset>" not in sm:
        raise SystemExit("sitemap missing urlset")
    sm = sm.replace("</urlset>", "".join(added) + "</urlset>")
    sm_path.write_text(sm)
    shutil.copy2(sm_path, STATIC / "sitemap.xml")
    print(f"sitemap: added {len(added)} URLs")


def main() -> None:
    for lang in LANGS:
        build_lang(lang)
    update_sitemap()


if __name__ == "__main__":
    main()
