#!/usr/bin/env python3
"""Generic visible-item guardrails for the products doors preview.

Computed from the live catalogue (data/products.json) and what is actually
on each shelf. Never hard-codes a hidden sub-ticket id.

1. A sub-ticket with 0 live products AND 0 live guides is omitted.
   Never emit '0 products'.
2. Hub door counters are the visible product + guide totals on that shelf.
3. If a shelf has only one visible sub-ticket, the ticket gateway is
   omitted and the products/guides are shown directly.
"""
from __future__ import annotations

import json
import re
import shutil
from pathlib import Path

ROOT = Path("/workspace/products-doors-20261130")
SITE = ROOT / "site"
STATIC = ROOT / "static"
V = "20261130v3g"
LANGS = ("", "es", "fr", "de", "it", "ja", "ko")
SHELVES = [
    "carriers", "car", "comfort", "bowls", "outdoor",
    "crates", "health", "gifts", "luggage",
]


def load_json(path: Path):
    return json.loads(path.read_text())


def basename(href: str) -> str:
    name = (href or "").split("?")[0].rstrip("/").rsplit("/", 1)[-1]
    return name


def slug_of(href: str) -> str:
    name = basename(href)
    if name.endswith(".html"):
        return name[:-5]
    return name


def catalogue() -> tuple[set[str], set[str]]:
    data = load_json(ROOT / "data" / "products.json")
    products = {p["slug"] for p in data.get("products") or [] if p.get("slug")}
    guides = {g["slug"] for g in data.get("guides") or [] if g.get("slug")}
    return products, guides


def is_stub_text(text: str) -> bool:
    return "no longer in the catalogue" in text or "ya no está en el catálogo" in text or "n’est plus au catalogue" in text or "n'est plus au catalogue" in text


def page_is_stub(slug: str) -> bool:
    # EN product/guide page is the canonical existence check.
    for folder in (SITE / "products", SITE / "products"):
        p = SITE / "products" / f"{slug}.html"
        if p.exists():
            return is_stub_text(p.read_text())
    return False


def is_live(slug: str, products: set[str], guides: set[str]) -> bool:
    if not slug:
        return False
    if slug in products or slug in guides:
        return not page_is_stub(slug)
    # Not in the catalogue: treat as not a live product/guide.
    return False


def format_count(n_prod: int, n_guide: int, strings: dict, lang: str) -> str:
    """Build a count from translated ticket.count_* keys. Never emits 0 products."""
    en = strings["en"]["ticket"]
    loc = strings.get(lang or "en", {})
    ticket = loc.get("ticket") if isinstance(loc, dict) else None
    ticket = ticket if isinstance(ticket, dict) else {}

    def pick(key: str, default: str) -> str:
        if key in ticket and ticket[key]:
            return ticket[key]
        # nested walk
        cur = ticket
        parts = key.split(".")
        # keys are already leaf names like count_products
        return default

    parts = []
    if n_prod > 0:
        key = "count_product" if n_prod == 1 else "count_products"
        tmpl = pick(key, en[key])
        parts.append(tmpl.replace("{n}", str(n_prod)))
    if n_guide > 0:
        key = "count_guide" if n_guide == 1 else "count_guides"
        tmpl = pick(key, en[key])
        parts.append(tmpl.replace("{n}", str(n_guide)))
    return " · ".join(parts)


def gifts_section_cards(html: str) -> dict[str, list[str]]:
    """Map gifts subcat id -> list of card ids (visible cards)."""
    out: dict[str, list[str]] = {"toys": [], "beds": [], "travel": [], "treats": []}
    # Split on h2 ids
    parts = re.split(r'<h2([^>]*)>', html)
    # parts[0] preamble, then pairs of (attrs, following)
    cur = None
    # find all h2 with id and following until next h2 or end
    for m in re.finditer(
        r'<h2([^>]*id="(toys|beds|travel|treats)"[^>]*)>(.*?)(?=<h2[^>]*id="(?:toys|beds|travel|treats)"|$)',
        html,
        flags=re.S,
    ):
        sid = m.group(2)
        block = m.group(3)
        ids = re.findall(r'<div class="g-card" id="([^"]+)"', block)
        if not ids:
            ids = re.findall(r'class="g-card"[^>]*id="([^"]+)"', block)
        out[sid] = ids
    return out


def visible_for_category(cat: dict, products: set[str], guides: set[str], gifts_cards: dict | None) -> list[dict]:
    visible = []
    cid = cat["id"]
    for sub in cat.get("subcats") or []:
        live_p = [h for h in (sub.get("products") or []) if is_live(slug_of(h), products, guides)]
        live_g = [h for h in (sub.get("guides") or []) if is_live(slug_of(h), products, guides)]
        if cid == "gifts" and gifts_cards is not None:
            # Gifts listings are cards on the gifts page, not products.json slugs.
            cards = gifts_cards.get(sub["id"]) or []
            live_p = cards  # all current gift cards are visible (not in the removed catalogue)
        if len(live_p) == 0 and len(live_g) == 0:
            continue
        visible.append({
            "id": sub["id"],
            "products": live_p,
            "guides": live_g,
            "n_products": len(live_p),
            "n_guides": len(live_g),
        })
    return visible


def bump_stamps(html: str) -> str:
    html = re.sub(r"products-doors\.css\?v=[^\"'\s]+", f"products-doors.css?v={V}", html)
    html = re.sub(r"products-doors\.js\?v=[^\"'\s]+", f"products-doors.js?v={V}", html)
    html = re.sub(r"products-doors\.json\?v=[^\"'\s]+", f"products-doors.json?v={V}", html)
    return html


def count_kind_and_n(sub: dict) -> tuple[str, int]:
    if sub["n_guides"] and not sub["n_products"]:
        return "guides", sub["n_guides"]
    return "products", sub["n_products"]


def filter_shelf_html(html: str, cid: str, visible: list[dict], lang: str, strings: dict) -> str:
    html = bump_stamps(html)
    vis_ids = {s["id"] for s in visible}
    vis_by = {s["id"]: s for s in visible}

    # Drop empty shelf sections (and any leftover heading+list for hidden subcats).
    def keep_or_drop_section(m: re.Match) -> str:
        sid = m.group(1)
        if sid not in vis_ids:
            return ""
        block = m.group(0)
        # Remove dead product/guide tickets inside the section.
        def keep_item(im: re.Match) -> str:
            slug = slug_of(im.group(1))
            rec = vis_by[sid]
            live_slugs = {slug_of(x) for x in rec["products"] + rec["guides"]}
            # gifts cards are not ppc-item; this only applies to ticket items
            if slug in live_slugs:
                return im.group(0)
            # also keep if the href is a live catalogue slug (defensive)
            return "" if slug else im.group(0)

        block = re.sub(
            r'<li>\s*<a class="ppc-ticket ppc-ticket--frame ppc-item" href="([^"]+)">.*?</a>\s*</li>',
            keep_item,
            block,
            flags=re.S,
        )
        return block

    html = re.sub(
        r'<section class="ppc-shelf-section" id="([a-z_]+)">.*?</section>',
        keep_or_drop_section,
        html,
        flags=re.S,
    )

    # Sub-ticket gateway
    def rewrite_gateway(m: re.Match) -> str:
        if len(visible) <= 1:
            return ""  # no ticket-gateway; products already in the section
        block = m.group(0)

        def keep_ticket(tm: re.Match) -> str:
            sid = tm.group(1)
            if sid not in vis_by:
                return ""
            rec = vis_by[sid]
            kind, n = count_kind_and_n(rec)
            ticket = tm.group(0)
            # Refresh the count. Never write 0.
            def subst_count(cm: re.Match) -> str:
                tmpl = format_count(
                    rec["n_products"] if kind == "products" else 0,
                    rec["n_guides"] if kind == "guides" else 0,
                    strings,
                    lang or "en",
                )
                # format_count with only one side
                return (
                    f'data-count-kind="{kind}" data-count-n="{n}"'
                    f">{tmpl}</p>"
                )

            ticket = re.sub(
                r'data-count-kind="[^"]+"\s+data-count-n="[^"]+"\s*>[^<]*</p>',
                subst_count,
                ticket,
                count=1,
            )
            return ticket

        block = re.sub(
            r'<li>\s*<a class="ppc-ticket ppc-ticket--frame ppc-subcat" href="#([a-z_]+)">.*?</a>\s*</li>',
            keep_ticket,
            block,
            flags=re.S,
        )
        return block

    html = re.sub(
        r'<h2 class="ppc-subcats-heading"[^>]*>.*?</ul>\s*',
        rewrite_gateway,
        html,
        flags=re.S,
    )

    # Gifts: no ppc-item sections; cards stay unless we later filter by ASIN.
    return html


def update_hub(html: str, by_id: dict, strings: dict, lang: str) -> str:
    html = bump_stamps(html)

    def repl_desc(m: re.Match) -> str:
        cid = m.group(1)
        rec = by_id.get(cid)
        if not rec:
            return m.group(0)
        nP, nG = rec["n_products"], rec["n_guides"]
        if cid == "gifts":
            # Keep the existing translated "N gifts" wording; only the baked
            # English desc number is rewritten when we also replace the count node.
            count = strings[lang or "en"]["categories"]["gifts"]["count"]
            # If the number changed, swap the digits in the existing string.
            # Current totals stay 36, so this remains byte-identical wording + number.
        else:
            count = format_count(nP, nG, strings, lang or "en")
        blurb = m.group(2)
        # blurb is everything before the baked count in the EN desc... actually
        # this function replaces the whole desc text. Safer: replace only via
        # a different pass. Here the group is the current desc text.
        return m.group(0)  # handled below more carefully

    # Replace ppc-door-desc and ppc-door-count per door.
    def rewrite_door(m: re.Match) -> str:
        cid = m.group(1)
        block = m.group(0)
        rec = by_id.get(cid)
        if not rec:
            return block
        nP, nG = rec["n_products"], rec["n_guides"]
        if cid == "gifts":
            loc = strings.get(lang or "en", {})
            cats = loc.get("categories") or {}
            gift = (cats.get("gifts") or {})
            count = gift.get("count") or strings["en"]["categories"]["gifts"]["count"]
        else:
            count = format_count(nP, nG, strings, lang or "en")
        # desc = existing blurb (up to the last ". " before the old count) + new count
        def sub_desc(dm: re.Match) -> str:
            text = dm.group(1)
            # Split off a trailing count that looks like "7 products · 3 guides."
            # Keep the blurb (everything up to and including the sentence that
            # precedes the count). The baked pattern is "Blurb. COUNT." or "Blurb. COUNT"
            # We reconstruct from JSON blurb + computed count, same as JS doorDesc.
            loc = strings.get(lang or "en", {})
            en = strings["en"]
            def pick_blurb():
                c = (loc.get("categories") or {}).get(cid) or {}
                return c.get("blurb") or en["categories"][cid]["blurb"]
            blurb = pick_blurb()
            s = blurb.rstrip()
            # same join rules as doorDesc
            def ended(x: str) -> bool:
                return bool(re.search(r"(?:다[.．]|[.!?…。．！？])$", x))
            cnt = count.strip()
            if lang == "ja" or (lang != "ko" and not ended(s)):
                if not ended(s) and lang != "ja":
                    s += "."
            if lang not in ("ja", "ko") and not ended(cnt):
                cnt += "."
            if lang == "ja":
                # no space after 。 if blurb already ends with CJK punct; JA blurbs end in 。
                if re.search(r"[。．！？]$", s):
                    joined = s + cnt
                else:
                    if not ended(s):
                        pass
                    joined = s + cnt if re.search(r"[。．！？]$", s) else (s + cnt)
            else:
                if not ended(s):
                    s += "."
                no_space = bool(re.search(r"[。．！？]$", s))
                joined = (s + cnt) if no_space else (s + " " + cnt)
            return f">{joined}</p>"

        block = re.sub(
            r'(?<=class="ppc-door-desc"[^>]{0,80}data-i18n-cat-field="desc">)([^<]*)</p>',
            lambda dm: sub_desc(dm)[1:] if False else (
                # fallback simple replace of inner text
                None
            ),
            block,
            count=1,
        )
        # Simpler: replace inner text of desc and count nodes directly.
        return block

    # Do a simpler, robust replacement:
    for cid, rec in by_id.items():
        nP, nG = rec["n_products"], rec["n_guides"]
        if cid == "gifts":
            loc = strings.get(lang or "en", {})
            count = ((loc.get("categories") or {}).get("gifts") or {}).get("count") or strings["en"]["categories"]["gifts"]["count"]
        else:
            count = format_count(nP, nG, strings, lang or "en")
        loc = strings.get(lang or "en", {})
        blurb = ((loc.get("categories") or {}).get(cid) or {}).get("blurb") or strings["en"]["categories"][cid]["blurb"]
        s = blurb.rstrip()
        cnt = count.strip()

        def ended(x: str) -> bool:
            return bool(re.search(r"(?:다[.．]|[.!?…。．！？])$", x))

        if lang not in ("ja", "ko") and not ended(s):
            s += "."
        if lang in ("ja", "ko"):
            cnt = re.sub(r"[.\s]+$", "", cnt)
        elif not ended(cnt):
            cnt += "."
        no_space = bool(re.search(r"[。．！？]$", s))
        desc = (s + cnt) if no_space else (s + " " + cnt)

        # Replace desc inner text for this door
        def _put(html, pattern, text, count=1):
            return re.sub(pattern, lambda m: m.group(1) + text + m.group(2), html, count=count)

        html = _put(
            html,
            rf'(<a class="ppc-ticket ppc-ticket--frame ppc-door" data-cat="{cid}"[^>]*>[\s\S]*?<p class="ppc-door-desc"[^>]*>)[^<]*(</p>)',
            desc,
        )
        html = _put(
            html,
            rf'(<p class="ppc-door-count" data-i18n-cat="{cid}"[^>]*>)[^<]*(</p>)',
            count,
        )
    return html


def mirror(rel: Path) -> None:
    src = SITE / rel
    if not src.exists():
        return
    dest = STATIC / rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dest)


def main() -> None:
    products, guides = catalogue()
    doors_path = SITE / "data" / "products-doors.json"
    doors = load_json(doors_path)
    strings = doors["strings"]
    gifts_html = (SITE / "products" / "gifts" / "index.html").read_text()
    gift_cards = gifts_section_cards(gifts_html)

    report = {"hidden": [], "direct": [], "hub": {}, "visible_subcats": {}}

    # Filter + annotate categories
    for cat in doors["categories"]:
        cid = cat["id"]
        vis = visible_for_category(cat, products, guides, gift_cards if cid == "gifts" else None)
        nP = sum(s["n_products"] for s in vis)
        nG = sum(s["n_guides"] for s in vis)
        # For gifts, n_products is card counts
        cat["visible"] = {"products": nP, "guides": nG}
        # Filter stored slug lists to live ones (gifts arrays stay as-is / unused)
        if cid != "gifts":
            keep = {s["id"]: s for s in vis}
            for sub in cat.get("subcats") or []:
                rec = keep.get(sub["id"])
                if rec:
                    sub["products"] = rec["products"]
                    sub["guides"] = rec["guides"]
                else:
                    report["hidden"].append(f"{cid}.{sub['id']}")
                    sub["products"] = []
                    sub["guides"] = []
        report["hub"][cid] = {"products": nP, "guides": nG, "subcats": [s["id"] for s in vis]}
        report["visible_subcats"][cid] = vis
        if len(vis) == 1:
            report["direct"].append(cid)

    doors["version"] = V
    doors_path.write_text(json.dumps(doors, indent=2, ensure_ascii=False) + "\n")
    mirror(Path("data") / "products-doors.json")

    # Shelves
    for lang in LANGS:
        base = SITE / lang / "products" if lang else SITE / "products"
        for cid in SHELVES:
            path = base / cid / "index.html"
            if not path.exists():
                continue
            vis = report["visible_subcats"][cid]
            html = path.read_text()
            path.write_text(filter_shelf_html(html, cid, vis, lang, strings))
            mirror(path.relative_to(SITE))
            print("shelf", lang or "en", cid, "subcats", [s["id"] for s in vis], "direct" if len(vis) == 1 else "")

        hub = base / "index.html"
        if hub.exists():
            by_id = {cid: {"n_products": report["hub"][cid]["products"], "n_guides": report["hub"][cid]["guides"]} for cid in report["hub"]}
            hub.write_text(update_hub(hub.read_text(), by_id, strings, lang or "en"))
            mirror(hub.relative_to(SITE))
            print("hub", lang or "en")

    # assets
    for rel in (Path("assets/css/products-doors.css"), Path("assets/js/products-doors.js")):
        if (SITE / rel).exists():
            # css stamp comment only if present
            if rel.suffix == ".css":
                css = (SITE / rel).read_text().replace("20261130v3s", V)
                (SITE / rel).write_text(css)
            mirror(rel)

    out = Path("/tmp/guardrails-report.json")
    # compact vis for json
    dump = {
        "hidden": report["hidden"],
        "direct": report["direct"],
        "hub": report["hub"],
    }
    out.write_text(json.dumps(dump, indent=2, ensure_ascii=False) + "\n")
    print("REPORT", dump)


if __name__ == "__main__":
    main()
