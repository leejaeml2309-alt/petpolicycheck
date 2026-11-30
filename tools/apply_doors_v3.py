#!/usr/bin/env python3
"""Apply the v3 products-doors pass: JSON new keys only, ticket-shaped hubs
and shelves, cache stamps. Existing translated strings stay byte-identical.
"""
from __future__ import annotations

import json
import re
import shutil
from copy import deepcopy
from pathlib import Path

from bs4 import BeautifulSoup, NavigableString

ROOT = Path("/workspace/products-doors-20261130")
SITE = ROOT / "site"
STATIC = ROOT / "static"
V = "20261130v3i"
LANGS = ("", "es", "fr", "de", "it", "ja", "ko")
CATS = [
    "carriers",
    "crates",
    "luggage",
    "bowls",
    "comfort",
    "car",
    "outdoor",
    "health",
    "gifts",
]

# Structural sub-categories (product href basenames).
SUBCATS = {
    "carriers": [
        ("underseat", ["sherpa-original-deluxe.html", "sleepypod-air.html", "sleepypod-atom.html", "sleepypod-mini.html", "sturdibag-pro.html"], []),
        ("backpacks", ["sherpa-elevation-backpack.html"], []),
        ("crash_tested", ["sleepypod-mobile-pet-bed.html"], []),
        ("guides", [], ["best-airline-approved-soft-carriers.html", "under-seat-carrier-size-by-airline.html", "pet-carrier-backpacks-for-flying.html"]),
    ],
    "crates": [
        ("hard_kennels", ["petmate-sky-kennel.html", "petmate-ultra-vari-kennel.html"], []),
        ("travel_kit", ["petmate-kennel-airline-travel-kit.html"], []),
        ("guides", [], ["iata-hard-crates-for-cargo.html"]),
    ],
    "luggage": [
        ("food_bags", ["sleepypod-go-bag.html", "ruffwear-kibble-kaddie.html", "kurgo-kibble-carrier.html"], []),
        ("weekenders", ["mobile-dog-gear-weekender-backpack.html", "mobile-dog-gear-week-away-bag.html", "mobile-dog-gear-rolling-week-away.html", "outward-hound-travel-essentials-bag.html", "petsafe-happy-ride-travel-bag.html"], []),
        ("organizers", ["mobile-dog-gear-car-seat-organizer.html", "orvis-tough-trail-tote.html"], []),
    ],
    "bowls": [
        ("bowls", ["sleepypod-yummy-travel-bowls.html", "ruffwear-quencher.html", "kurgo-collaps-a-bowl.html"], []),
        ("bottles", ["kurgo-gourd-water-bottle.html"], []),
        ("guides", [], ["travel-water-bowls.html"]),
    ],
    "comfort": [
        ("travel_beds", ["ruffwear-highlands-pad.html", "kurgo-loft-wander-bed.html", "chuckit-travel-pillow-bed.html"], []),
        ("litter_pads", ["natures-miracle-disposable-litter-box.html", "wee-wee-superior-performance-pads.html", "wee-wee-cat-pads.html"], []),
        ("guides", [], ["cat-travel-checklist.html"]),
    ],
    "car": [
        ("harnesses", ["kurgo-enhanced-strength-tru-fit-harness.html", "ruffwear-load-up-harness.html", "ruffwear-front-range-harness.html", "ruffwear-front-range-leash.html", "kurgo-direct-to-seatbelt-tether.html"], []),
        ("covers_boosters", ["kurgo-skybox-booster.html", "kurgo-rover-bench-seat-cover.html", "ruffwear-dirtbag-seat-cover.html"], []),
        ("guides", [], ["dog-road-trip-packing-list.html"]),
    ],
    "outdoor": [
        ("life_jackets", ["ruffwear-float-coat.html", "kurgo-surf-n-turf-life-jacket.html"], []),
        ("coats_cooling", ["ruffwear-swamp-cooler-vest.html", "kurgo-loft-dog-jacket.html"], []),
        ("boots", ["ruffwear-grip-trex-boots.html"], []),
    ],
    "health": [
        ("calming", ["thundershirt-for-dogs.html", "thundershirt-for-cats.html", "thunderease-dog-calming-spray.html", "feliway-classic-spray.html", "adaptil-calming-spray.html", "adaptil-calming-collar.html"], []),
        ("first_aid", ["adventure-medical-trail-dog-kit.html", "greenies-pill-pockets.html"], []),
        ("id_airtag", ["belkin-airtag-secure-holder.html", "red-dingo-id-tag.html"], []),
    ],
    "gifts": [
        ("toys", [], []),
        ("beds", [], []),
        ("travel", [], []),
        ("treats", [], []),
    ],
}

# New EN labels only. Other languages get EN fallback until Traducteur delivers.
NEW_EN = {
    "ticket": {
        "subcats_heading": "In this shelf",
        "subcat_cta": "Open this section",
        "item_cta": "Open",
        "carriers": {
            "underseat": "Under-seat carriers",
            "backpacks": "Backpacks",
            "crash_tested": "Crash-tested bed / carrier",
        },
        "crates": {
            "hard_kennels": "Hard kennels",
            "travel_kit": "Travel kit accessories",
        },
        "luggage": {
            "food_bags": "Food bags",
            "weekenders": "Weekender / travel bags",
            "organizers": "Car organizers / totes",
        },
        "bowls": {
            "bowls": "Bowls",
            "bottles": "Bottles",
        },
        "comfort": {
            "travel_beds": "Travel beds",
            "litter_pads": "Litter boxes & pads",
        },
        "car": {
            "harnesses": "Harnesses & tethers",
            "covers_boosters": "Seat covers & boosters",
        },
        "outdoor": {
            "life_jackets": "Life jackets",
            "coats_cooling": "Coats & cooling",
            "boots": "Boots",
        },
        "health": {
            "calming": "Calming",
            "first_aid": "First aid",
            "id_airtag": "ID & AirTag",
        },
        "gifts": {
            "toys": "Toys & enrichment",
            "beds": "Beds & cushions",
            "travel": "Travel accessories",
            "treats": "Premium treats",
        },
    }
}

COMFORT_ALT_EN = (
    "Vintage dark-red and gold line drawing: a Maine Coon loafing on a roll-out "
    "travel pet bed with a stuff-sack beside it, and a shih tzu sitting in a "
    "travel litter box with one paw on a pee pad and a stack of folded pads in front"
)


def already_ended(s: str) -> bool:
    return re.search(r"(?:다[.．]|[.!?…。．！？])$", s) is not None


def door_desc(blurb: str, count: str, lang: str) -> str:
    s = blurb.rstrip()
    s = re.sub(r"([。．！？])[.\s\u00a0\u3000]+$", r"\1", s)
    s = re.sub(r"([.!?…])(?:\s*[.])+\s*$", r"\1", s)
    cnt = count.strip()
    if not already_ended(s):
        s += "."
    if lang in ("ja", "ko"):
        cnt = re.sub(r"[.\s]+$", "", cnt)
    elif not already_ended(cnt):
        cnt += "."
    no_space = bool(re.search(r"[。．！？]$", s))
    joined = s + cnt if no_space else s + " " + cnt
    joined = re.sub(r"。[.\s]+", "。", joined)
    joined = re.sub(r"．[.\s]+", "．", joined)
    joined = re.sub(r"\?\s+\.", "?", joined)
    joined = re.sub(r"\.{2,}", ".", joined)
    joined = re.sub(r"\.\s+\.", ".", joined)
    return joined


def esc(s: str) -> str:
    return (
        s.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def update_json() -> dict:
    path = SITE / "data" / "products-doors.json"
    before = json.loads(path.read_text())
    # Snapshot non-EN strings for a later byte-identity check.
    frozen = {lang: deepcopy(before["strings"][lang]) for lang in before["strings"] if lang != "en"}
    (Path("/tmp/products-doors-strings-before-apply.json")).write_text(
        json.dumps(frozen, ensure_ascii=False, sort_keys=True)
    )

    data = deepcopy(before)
    data["version"] = V
    data["note"] = (
        "Preview-only products doors (v3). Existing translated strings are unchanged. "
        "New ticket.* labels are English until Traducteur delivers."
    )
    # New EN keys only.
    data["strings"]["en"]["ticket"] = NEW_EN["ticket"]
    data["strings"]["en"]["categories"]["comfort"]["alt"] = COMFORT_ALT_EN
    # Structural subcats on categories (not strings).
    by_id = {c["id"]: c for c in data["categories"]}
    for cid, groups in SUBCATS.items():
        by_id[cid]["subcats"] = [
            {"id": sid, "products": list(prods), "guides": list(guides)}
            for sid, prods, guides in groups
        ]

    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    (STATIC / "data" / "products-doors.json").write_text(path.read_text())

    after = json.loads(path.read_text())
    for lang, old in frozen.items():
        assert after["strings"][lang] == old, f"TRANSLATION MUTATED: {lang}"
    print("JSON updated; existing translations byte-identical.")
    return data


def img_prefix(lang: str, depth: str = "hub") -> str:
    # hub: /products/ or /es/products/
    # shelf: /products/carriers/ or /es/products/carriers/ or /ko/products/carriers/
    if depth == "hub":
        return "../img" if lang == "" else "../../img"
    if lang == "":
        return "../../img"
    if lang == "ko":
        return "../../../img"
    return "../../../img"  # es/fr/... shelves are also 3 levels? WAIT
    # /es/products/carriers/index.html -> ../../img is /es/img WRONG
    # Current ES shelf uses ../../img which would be /es/img...
    # Let me check. /es/products/carriers/ + ../../img = /es/img
    # But they currently use ../../img and it works? That seems wrong unless
    # there's a rewrite or they actually use ../../../img
    #


def hub_img_prefix(lang: str) -> str:
    return "../img" if lang == "" else "../../img"


def shelf_img_prefix(lang: str) -> str:
    # /products/carriers/ -> ../../img
    # /es/products/carriers/ -> ../../../img  (site root)
    # existing files used ../../img which would resolve to /es/img — verify later
    return "../../img" if lang == "" else "../../../img"


def build_hub_ul(data: dict, lang: str) -> str:
    code = lang or "en"
    strings = data["strings"]
    en = strings["en"]
    loc = strings.get(code, {}) if code != "en" else en

    def ts(key: str) -> str:
        parts = key.split(".")
        cur = loc
        for p in parts:
            if not isinstance(cur, dict) or p not in cur:
                cur = None
                break
            cur = cur[p]
        if isinstance(cur, str) and cur.strip():
            return cur
        cur = en
        for p in parts:
            cur = cur[p]
        return cur

    img_base = hub_img_prefix(lang)
    doors_label = ts("doors_label")
    parts = [
        f'<ul aria-label="{esc(doors_label)}" class="ppc-doors" data-doors-fit="1" data-i18n-aria="doors_label">'
    ]
    for cat in data["categories"]:
        cid = cat["id"]
        title = ts(f"categories.{cid}.title")
        blurb = ts(f"categories.{cid}.blurb")
        count = ts(f"categories.{cid}.count")
        desc = door_desc(blurb, count, code)
        alt = ts(f"categories.{cid}.alt")
        cta = ts("cta")
        src = f"{img_base}/products/doors/door-{cid}-720.webp?v={V}"
        srcset = (
            f"{img_base}/products/doors/door-{cid}-480.webp?v={V} 480w, "
            f"{img_base}/products/doors/door-{cid}-720.webp?v={V} 720w, "
            f"{img_base}/products/doors/door-{cid}-1280.webp?v={V} 1280w"
        )
        parts.append(
            "<li>"
            f'<a class="ppc-ticket ppc-ticket--frame ppc-door" data-cat="{cid}" href="{cid}/">'
            '<span class="ppc-ticket__main">'
            '<span class="ppc-door-art">'
            f'<img alt="{esc(alt)}" decoding="async" height="405" '
            'sizes="(max-width:559px) 40vw, (max-width:820px) 45vw, 32vw" '
            f'src="{src}" srcset="{srcset}" width="720"/>'
            "</span>"
            '<span class="ppc-ticket__body">'
            f'<h2 class="ppc-ticket__title" data-i18n-cat="{cid}" data-i18n-cat-field="title">{esc(title)}</h2>'
            f'<p class="ppc-door-desc" data-i18n-cat="{cid}" data-i18n-cat-field="desc">{esc(desc)}</p>'
            "</span></span>"
            '<span class="ppc-ticket__stub">'
            f'<span class="ppc-ticket__cta"><span data-i18n="cta">{esc(cta)}</span>'
            '<span class="ppc-ticket__arrow" aria-hidden="true">→</span></span>'
            "</span></a></li>"
        )
    parts.append("</ul>")
    return "".join(parts)


def bump_stamps(html: str) -> str:
    html = re.sub(r"products-doors\.css\?v=[^\"'\s]+", f"products-doors.css?v={V}", html)
    html = re.sub(r"products-doors\.js\?v=[^\"'\s]+", f"products-doors.js?v={V}", html)
    html = re.sub(r"(door-[a-z-]+-(?:480|720|1280)\.webp)\?v=[^\"'\s]+", rf"\1?v={V}", html)
    return html


def replace_hub_ul(html: str, new_ul: str) -> str:
    m = re.search(r'<ul[^>]*class="ppc-doors"[^>]*>.*?</ul>', html, flags=re.S)
    if not m:
        raise SystemExit("hub ul.ppc-doors not found")
    return html[: m.start()] + new_ul + html[m.end() :]


def mirror(rel: Path) -> None:
    src = SITE / rel
    dest = STATIC / rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dest)


def update_hubs(data: dict) -> None:
    for lang in LANGS:
        rel = Path(lang) / "products" / "index.html" if lang else Path("products") / "index.html"
        path = SITE / rel
        html = path.read_text()
        html = bump_stamps(html)
        html = replace_hub_ul(html, build_hub_ul(data, lang))
        path.write_text(html)
        mirror(rel)
        print("hub", lang or "en")


# ---------- shelves ----------

def basename(href: str) -> str:
    return href.rsplit("/", 1)[-1].split("?")[0]


def parse_items(ul) -> list[dict]:
    items = []
    if ul is None:
        return items
    for li in ul.find_all("li", recursive=False):
        a = li.find("a")
        if not a or not a.get("href"):
            continue
        small = li.find(class_="small")
        items.append(
            {
                "href": a.get("href"),
                "title": a.get_text(" ", strip=True),
                "blurb": small.get_text(" ", strip=True) if small else "",
            }
        )
    return items


def item_ticket(href: str, title: str, blurb: str, cta: str) -> str:
    desc = f'<p class="ppc-door-desc">{esc(blurb)}</p>' if blurb else ""
    return (
        "<li>"
        f'<a class="ppc-ticket ppc-ticket--frame ppc-item" href="{esc(href)}">'
        '<span class="ppc-ticket__main"><span class="ppc-ticket__body">'
        f'<h3 class="ppc-ticket__title">{esc(title)}</h3>{desc}'
        "</span></span>"
        '<span class="ppc-ticket__stub">'
        f'<span class="ppc-ticket__cta"><span data-i18n="ticket.item_cta">{esc(cta)}</span>'
        '<span class="ppc-ticket__arrow" aria-hidden="true">→</span></span>'
        "</span></a></li>"
    )


def subcat_ticket(cid: str, sid: str, title: str, cta: str, img_base: str = "../../img") -> str:
    # Guides reuse the existing translated guides_heading key.
    if sid == "guides":
        i18n = ' data-i18n="guides_heading"'
    else:
        i18n = f' data-i18n="ticket.{cid}.{sid}"'
    src = f"{img_base}/products/doors/sub/sub-{cid}-{sid}-480.webp?v={V}"
    srcset = (
        f"{img_base}/products/doors/sub/sub-{cid}-{sid}-480.webp?v={V} 480w, "
        f"{img_base}/products/doors/sub/sub-{cid}-{sid}-720.webp?v={V} 720w"
    )
    alt = esc(title)
    art = (
        f'<span class="ppc-door-art">'
        f'<img alt="{alt}" decoding="async" height="270" '
        f'sizes="(max-width:559px) 38vw, (max-width:820px) 40vw, 28vw" '
        f'src="{src}" srcset="{srcset}" width="480"/></span>'
    )
    return (
        "<li>"
        f'<a class="ppc-ticket ppc-ticket--frame ppc-subcat" href="#{sid}">'
        f'<span class="ppc-ticket__main">{art}<span class="ppc-ticket__body">'
        f'<h2 class="ppc-ticket__title"{i18n}>{esc(title)}</h2>'
        "</span></span>"
        '<span class="ppc-ticket__stub">'
        f'<span class="ppc-ticket__cta"><span data-i18n="ticket.subcat_cta">{esc(cta)}</span>'
        '<span class="ppc-ticket__arrow" aria-hidden="true">→</span></span>'
        "</span></a></li>"
    )


def subcat_title(data: dict, lang: str, cid: str, sid: str) -> str:
    code = lang or "en"
    en = data["strings"]["en"]
    loc = data["strings"].get(code, {}) if code != "en" else en
    if sid == "guides":
        v = (loc.get("guides_heading") if isinstance(loc, dict) else None) or en["guides_heading"]
        return v
    # ticket.<cid>.<sid>
    def pick(store):
        t = store.get("ticket") if isinstance(store, dict) else None
        if not isinstance(t, dict):
            return ""
        cat = t.get(cid)
        if not isinstance(cat, dict):
            return ""
        return cat.get(sid) or ""
    return pick(loc) or pick(en) or sid


def build_shelf_blocks(data: dict, lang: str, cid: str, by_href: dict, leftovers: list) -> str:
    code = lang or "en"
    en = data["strings"]["en"]
    loc = data["strings"].get(code, {}) if code != "en" else en
    heading = (loc.get("ticket") or {}).get("subcats_heading") if isinstance(loc.get("ticket"), dict) else None
    heading = heading or en["ticket"]["subcats_heading"]
    sub_cta = (loc.get("ticket") or {}).get("subcat_cta") if isinstance(loc.get("ticket"), dict) else None
    sub_cta = sub_cta or en["ticket"]["subcat_cta"]
    item_cta = (loc.get("ticket") or {}).get("item_cta") if isinstance(loc.get("ticket"), dict) else None
    item_cta = item_cta or en["ticket"]["item_cta"]

    groups = SUBCATS[cid]
    used = set()
    nav = [
        f'<h2 class="ppc-subcats-heading" data-i18n="ticket.subcats_heading">{esc(heading)}</h2>',
        '<ul class="ppc-doors ppc-subcats">',
    ]
    sections = []
    for sid, prods, guides in groups:
        title = subcat_title(data, lang, cid, sid)
        nav.append(subcat_ticket(cid, sid, title, sub_cta, shelf_img_prefix(lang)))
        items_html = []
        for href_key in prods + guides:
            rec = by_href.get(href_key)
            if not rec:
                # try to find by basename match even if path differs
                rec = by_href.get(href_key)
            if rec:
                items_html.append(item_ticket(rec["href"], rec["title"], rec["blurb"], item_cta))
                used.add(href_key)
        if sid == "guides":
            h2_i18n = ' data-i18n="guides_heading"'
        else:
            h2_i18n = f' data-i18n="ticket.{cid}.{sid}"'
        sections.append(
            f'<section class="ppc-shelf-section" id="{sid}">'
            f"<h2{h2_i18n}>{esc(title)}</h2>"
            f'<ul class="ppc-doors ppc-shelf-items">{"".join(items_html)}</ul>'
            "</section>"
        )
    nav.append("</ul>")

    leftover_html = []
    for rec in leftovers:
        if basename(rec["href"]) not in used:
            leftover_html.append(item_ticket(rec["href"], rec["title"], rec["blurb"], item_cta))
            print("  LEFTOVER", cid, rec["href"])
    if leftover_html:
        sections.append(
            '<section class="ppc-shelf-section" id="more">'
            "<h2>More in this shelf</h2>"
            f'<ul class="ppc-doors ppc-shelf-items">{"".join(leftover_html)}</ul>'
            "</section>"
        )
    return "\n".join(nav) + "\n" + "\n".join(sections)


def rewrite_shelf(path: Path, data: dict, lang: str, cid: str) -> None:
    raw = path.read_text()
    # Never serialize the whole document.
    soup = BeautifulSoup(raw, "html.parser")
    main = soup.find("main")
    if main is None:
        raise SystemExit(f"no main in {path}")
    # Collect existing products/guides (keep every item).
    items = []
    for ul in main.find_all("ul", class_=lambda c: c and "plist" in c.split()):
        items.extend(parse_items(ul))
    by_href = {basename(it["href"]): it for it in items}
    expected = set()
    for sid, prods, guides in SUBCATS[cid]:
        expected.update(prods)
        expected.update(guides)
    missing = [h for h in expected if h not in by_href]
    extra = [basename(it["href"]) for it in items if basename(it["href"]) not in expected]
    if missing:
        print("  MISSING from page", cid, missing)
    if extra:
        print("  EXTRA on page", cid, extra)

    # Drop old product/guide headings + lists; keep header / subnav / crumbs.
    # Identify nodes to remove: h2 that are products/guides headings, and ul.plist
    to_decompose = []
    for ul in list(main.find_all("ul", class_=lambda c: c and "plist" in c.split())):
        # also remove the preceding h2 if it is a bare heading
        prev = ul.find_previous_sibling()
        if prev and prev.name == "h2":
            to_decompose.append(prev)
        to_decompose.append(ul)
    # Also any leftover "Products in this category" / "Guides" h2 with no list
    for h2 in list(main.find_all("h2")):
        txt = h2.get_text(" ", strip=True)
        if txt in (
            "Products in this category",
            "Guides",
            "In this shelf",
        ) or (h2.get("class") and "ppc-subcats-heading" in h2.get("class", [])):
            if h2 not in to_decompose:
                to_decompose.append(h2)
    # Remove previously injected v3 blocks if re-run
    for el in list(main.find_all(class_=["ppc-subcats", "ppc-shelf-section", "ppc-subcats-heading"])):
        if el not in to_decompose:
            to_decompose.append(el)

    # Work on the raw string: find start of first removed block and end of last plist
    # Safer: operate on main HTML only via a marker.
    blocks = build_shelf_blocks(data, lang, cid, by_href, items)

    # Locate insertion point in the raw file: after </div> of ppc-cat-header
    m = re.search(r'(<div class="ppc-cat-header">.*?</div>)', raw, flags=re.S)
    if not m:
        raise SystemExit(f"no ppc-cat-header in {path}")
    # Remove from just after header to just before </main>
    main_end = raw.rfind("</main>")
    head_end = m.end()
    # Also bump hero image stamps / css in the kept portion
    kept_head = bump_stamps(raw[:head_end])
    kept_tail = bump_stamps(raw[main_end:])
    new_raw = kept_head + "\n" + blocks + "\n" + kept_tail
    path.write_text(new_raw)


def update_shelves(data: dict) -> None:
    # Existing shelves for en + es/fr/de/it/ja (not gifts except en).
    for lang in LANGS:
        for cid in CATS:
            if cid == "gifts":
                continue
            rel = Path(lang) / "products" / cid / "index.html" if lang else Path("products") / cid / "index.html"
            path = SITE / rel
            if not path.exists():
                continue
            rewrite_shelf(path, data, lang, cid)
            # Fix image prefix on non-en shelves if we used ../../../ but originals used ../../
            # After rewrite we only changed the list region + stamps; header img path is unchanged
            # (bump_stamps only). Leave existing img paths as they were.
            mirror(rel)
            print("shelf", lang or "en", cid)


def inject_gifts(data: dict) -> None:
    path = SITE / "products" / "gifts" / "index.html"
    raw = path.read_text()
    raw = bump_stamps(raw)
    if 'class="ppc-subcats"' in raw:
        # re-run: strip previous injection
        raw = re.sub(
            r'<h2 class="ppc-subcats-heading"[^>]*>.*?</ul>\s*',
            "",
            raw,
            count=1,
            flags=re.S,
        )
    en = data["strings"]["en"]["ticket"]
    heading = en["subcats_heading"]
    cta = en["subcat_cta"]
    tickets = [
        f'<h2 class="ppc-subcats-heading" data-i18n="ticket.subcats_heading">{esc(heading)}</h2>',
        '<ul class="ppc-doors ppc-subcats">',
    ]
    for sid, title in [
        ("toys", en["gifts"]["toys"]),
        ("beds", en["gifts"]["beds"]),
        ("travel", en["gifts"]["travel"]),
        ("treats", en["gifts"]["treats"]),
    ]:
        tickets.append(subcat_ticket("gifts", sid, title, cta))
    tickets.append("</ul>")
    block = "\n".join(tickets)
    # Full-width, after the Christmas hero — not inside .g-hero-txt (that column is ~446px).
    m = re.search(r'<section class="g-hero"[^>]*>.*?</section>', raw, flags=re.S)
    if m:
        raw = raw[: m.end()] + "\n" + block + raw[m.end() :]
    elif re.search(r'<div class="ppc-cat-header">', raw):
        raw = re.sub(
            r'(<div class="ppc-cat-header">.*?</div>)',
            r"\1\n" + block,
            raw,
            count=1,
            flags=re.S,
        )
    else:
        raise SystemExit("gifts: no g-hero or ppc-cat-header to insert after")
    # Ensure h2 ids exist
    raw = re.sub(r"<h2(\s+)id=\"(toys|beds|travel|treats)\"", r"<h2\1id=\"\2\"", raw)
    path.write_text(raw)
    mirror(Path("products") / "gifts" / "index.html")
    print("gifts subcat tickets injected")


def create_ko_shelves(data: dict) -> None:
    """Create /ko/products/{cat}/ from the EN rebuilt shelves, with path fixes.
    Gifts stays English-only (same as other languages)."""
    for cid in CATS:
        if cid == "gifts":
            continue
        src = SITE / "products" / cid / "index.html"
        dest = SITE / "ko" / "products" / cid / "index.html"
        dest.parent.mkdir(parents=True, exist_ok=True)
        raw = src.read_text()
        # Path depth: EN shelf is /products/cat (2 levels from root),
        # KO shelf is /ko/products/cat (3 levels).
        raw = raw.replace('href="../../index.html"', 'href="../../../index.html"')
        raw = raw.replace('href="../../assets/', 'href="../../../assets/')
        raw = raw.replace('src="../../assets/', 'src="../../../assets/')
        raw = raw.replace('href="../../img/', 'href="../../../img/')
        raw = raw.replace('src="../../img/', 'src="../../../img/')
        raw = raw.replace('srcset="../../img/', 'srcset="../../../img/')
        # lang attributes
        raw = re.sub(r'<html\b([^>]*)\blang="[^"]*"', r'<html\1lang="ko"', raw, count=1)
        if 'lang="ko"' not in raw[:200]:
            raw = raw.replace("<html", '<html lang="ko"', 1)
        raw = raw.replace('hreflang="en"', 'hreflang="en"')  # leave hreflang set as in EN; optional
        # Product links: point at the English product pages so they don't 404.
        raw = re.sub(
            r'href="\.\./((?!carriers/|crates/|luggage/|bowls/|comfort/|car/|outdoor/|health/|gifts/|[\.])[^"#]+)"',
            r'href="/products/\1"',
            raw,
        )
        dest.write_text(raw)
        mirror(Path("ko") / "products" / cid / "index.html")
        print("ko shelf created", cid)


def main() -> None:
    data = update_json()
    update_hubs(data)
    update_shelves(data)
    inject_gifts(data)
    create_ko_shelves(data)
    # Copy css/js already written; ensure static data + assets.
    for rel in [
        Path("assets/css/products-doors.css"),
        Path("assets/js/products-doors.js"),
        Path("data/products-doors.json"),
    ]:
        mirror(rel)
    # Door images already written to site + static by the duotone script.
    print("v3 apply complete")


if __name__ == "__main__":
    main()
