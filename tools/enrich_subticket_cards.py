#!/usr/bin/env python3
"""Add thumbnail, one existing-text info line, and Sponsored on sub-ticket product cards.

Info line: prefer the language facts table when it is already translated.
If a non-EN facts row still has English labels (e.g. "Medium: … up to 13 lb"),
take the size phrase from the translated glance, or keep only the dimensions
(no invented translation).

Thumbnails: reuse drawings already on the aisle (other sub-ticket thumbs and
the aisle banner) with different object-position crops so no two adjacent
cards share the same drawing and crop. No new images.
"""
from __future__ import annotations

import json
import re
import shutil
from pathlib import Path

from bs4 import BeautifulSoup

ROOT = Path("/workspace/products-fractal-20261130")
SITE = ROOT / "site"
STATIC = ROOT / "static"

def _load_glances() -> dict[str, dict[str, str]]:
    """slug -> {lang: glance text} from Traducteur batch-1 file."""
    path = ROOT / "data" / "i18n" / "product-glances.json"
    if not path.exists():
        return {}
    raw = json.loads(path.read_text())
    out: dict[str, dict[str, str]] = {}
    for rec in (raw.get("glances") or {}).values():
        slug = rec.get("slug")
        gl = rec.get("glance") or {}
        if slug and isinstance(gl, dict):
            out[slug] = gl
    return out

GLANCES = _load_glances()
CATS = ["carriers", "car", "comfort", "bowls", "outdoor", "crates", "health", "gifts", "luggage"]
LANGS = ["en", "es", "fr", "de", "it", "ja", "ko"]
IMG_STAMP = "20261130v3s"
SID_FILE = {
    "under-seat": "underseat",
    "crash-tested": "crash_tested",
    "covers-boosters": "covers_boosters",
    "travel-beds": "travel_beds",
    "litter-pads": "litter_pads",
    "life-jackets": "life_jackets",
    "coats-cooling": "coats_cooling",
    "hard-kennels": "hard_kennels",
    "travel-kit": "travel_kit",
    "first-aid": "first_aid",
    "id-airtag": "id_airtag",
    "food-bags": "food_bags",
    "guides": "guides",
    "backpacks": "backpacks",
    "harnesses": "harnesses",
    "bowls": "bowls",
    "bottles": "bottles",
    "calming": "calming",
    "weekenders": "weekenders",
    "toys": "toys",
    "beds": "beds",
    "travel": "travel",
    "treats": "treats",
}
EN_LABEL = re.compile(
    r"^(One size|One Size|Small|Medium|Large|X-?Large|XXL|Petite)\b",
    re.I,
)
EN_PHRASE = re.compile(r"\b(up to|for pets|pets up to|representative size)\b", re.I)
DIM_RE = re.compile(r"\d[\d.,]*\s*[×xX]\s*\d")
# object-position crops already used on aisle banners / thumbs
CROPS = [
    "center 48%",
    "center 18%",
    "center 82%",
    "left center",
    "right center",
    "center top",
    "center bottom",
    "20% 40%",
    "80% 60%",
]


def shelf_dir(lang: str, cat: str) -> Path:
    return SITE / "products" / cat if lang == "en" else SITE / lang / "products" / cat


def product_path(sub_dir: Path, href: str) -> Path | None:
    if not href:
        return None
    href = href.split("#")[0].split("?")[0]
    if href.startswith("http://") or href.startswith("https://"):
        return None
    if href.startswith("/"):
        p = SITE / href.lstrip("/")
        return p if p.exists() else None
    p = (sub_dir / href).resolve()
    try:
        p.relative_to(SITE.resolve())
    except ValueError:
        return None
    return p if p.exists() else None


def first_product_image(page: Path) -> tuple[str, str] | None:
    soup = BeautifulSoup(page.read_text(errors="replace"), "lxml")
    for img in soup.select("main img, article img, .hero img, figure img"):
        src = img.get("src") or ""
        if not src or any(x in src for x in ("logo", "favicon", "header", "apple-touch", "icon", "badge", "doors/")):
            continue
        # skip og-default / brand marks
        low = src.lower()
        if "og-default" in low or "petpolicy" in low and "product" not in low:
            return None
        return src, (img.get("alt") or "")
    return None


def facts_rows(page: Path) -> list[list[str]]:
    soup = BeautifulSoup(page.read_text(errors="replace"), "lxml")
    tbl = soup.select_one("table.facts")
    if not tbl:
        return []
    rows = []
    for tr in tbl.select("tr"):
        cells = [c.get_text(" ", strip=True) for c in tr.select("th,td")]
        cells = [c for c in cells if c]
        if cells:
            rows.append(cells)
    return rows


def facts_line_from_rows(rows: list[list[str]]) -> str:
    if not rows:
        return ""
    header = " ".join(rows[0]).lower()
    has_label = any(
        w in header
        for w in ("size", "dimension", "taille", "tamaño", "größe", "grosse", "misura", "サイズ", "크기", "pet size")
    )
    has_measure = bool(re.search(r"\d", header))
    start = 1 if has_label and not has_measure else 0
    bits = []
    for row in rows[start : start + 2]:
        if len(row) >= 2:
            bit = f"{row[0]}: {row[1]}"
            for cell in row[2:]:
                if cell.startswith("(") and len(cell) <= 28:
                    bit += f" {cell}"
                    break
            bits.append(bit)
        elif row:
            bits.append(row[0])
    return " · ".join(bits)[:160].rstrip(" ·")


def facts_has_english(rows: list[list[str]], line: str, lang: str) -> bool:
    if lang == "en" or not line:
        return False
    # skip header row if it looks like a header
    header = " ".join(rows[0]).lower() if rows else ""
    has_label = any(w in header for w in ("size", "dimension", "taille", "tamaño", "größe", "grosse", "misura", "サイズ", "크기"))
    has_measure = bool(re.search(r"\d", header)) if rows else False
    start = 1 if has_label and not has_measure else 0
    for row in rows[start:]:
        if row and EN_LABEL.search(row[0]):
            return True
        if any(EN_PHRASE.search(c) for c in row):
            return True
    return bool(EN_LABEL.search(line) or EN_PHRASE.search(line))


def glance_text(page: Path | None, lang: str, slug_from_href: str = "") -> str:
    # Prefer the language glance already on the product page; fall back to the
    # Traducteur JSON (needed for KO, where the HTML glance was not updated).
    if page is not None:
        soup = BeautifulSoup(page.read_text(errors="replace"), "lxml")
        el = soup.select_one("p.ppc-glance, .ppc-glance")
        text = el.get_text(" ", strip=True) if el else ""
        # If the on-page glance is still the English source, use the JSON.
        if text and lang != "en" and re.search(
            r"is listed with these specifications|we have not tested the product ourselves",
            text,
        ):
            text = ""
        if text:
            return text
    slug = slug_from_href or (page.stem if page is not None else "")
    gl = GLANCES.get(slug) or {}
    return gl.get(lang) or ""


def glance_size_phrase(text: str) -> str:
    """Return an already-translated size (or no-dimension) phrase; never invent."""
    if not text:
        return ""
    # Japanese/Korean often have no space after the full stop.
    parts = [p.strip() for p in re.split(r"(?<=[.。．!?？])\s*", text) if p.strip()]
    for part in parts:
        if not DIM_RE.search(part):
            continue
        # Skip the "listed on Amazon" boilerplate sentence if it has no size label.
        if re.search(r"Amazon", part) and not re.search(
            r"(taille|tamaño|taglia|Größe|grosse|size|사이즈|サイズ|Medium|Large|Small|"
            r"Einheits|Talla|Taglia|Taille|대표|代表|typische).{0,40}\d",
            part,
            flags=re.I,
        ):
            continue
        if "Amazon" in part and len(part) > 120:
            m = re.search(
                r"(?:Une taille|Un tamaño|Una taglia|Eine typische|One (?:representative )?size|"
                r"Taille(?: unique)?|Tamaño|Taglia|Größe|사이즈|サイズ|"
                r"Medium|Large|Small|대표|代表)[^.]{0,80}?\d[\d.,]*\s*[×xX].+",
                part,
                flags=re.I,
            )
            if m:
                part = m.group(0)
        return part.rstrip(".。．")[:160]
    for part in parts:
        low = part.lower()
        if any(w in low for w in ("dimension", "maß", "masse", "misur", "寸法", "치수", "maße")) and len(part) <= 180:
            return part.rstrip(".。．")[:160]
    return ""


def strip_english_labels(line: str) -> str:
    """Remove English size words; keep the measurements and already-translated text."""
    if not line:
        return ""
    line = re.sub(
        r"\b(One size|One Size|One representative size|Size in this listing|"
        r"Use, per the listing|Small|Medium|Large|X-?Large|XXL|Petite)\b\s*[:：]?\s*",
        "",
        line,
        flags=re.I,
    )
    line = EN_PHRASE.sub("", line)
    line = re.sub(r"\s{2,}", " ", line)
    line = re.sub(r"\s*·\s*·\s*", " · ", line)
    return line.strip(" ,;:·-")


def dimensions_only(line: str) -> str:
    """Drop English labels/phrases; keep the measurement text as written."""
    if not line:
        return ""
    bits = []
    for bit in line.split(" · "):
        bit = strip_english_labels(bit)
        if DIM_RE.search(bit):
            bits.append(bit)
    return " · ".join(bits)[:160]


def still_english_prose(line: str) -> bool:
    """True when the leftover is English prose with no dimensions (do not show it)."""
    if not line or DIM_RE.search(line):
        return False
    return bool(re.search(
        r"\b(the|and|for|with|this|listing|meant|mask|pill|pouch|peanut|butter|moldable)\b",
        line,
        flags=re.I,
    ))


def guide_line(page: Path) -> str:
    soup = BeautifulSoup(page.read_text(errors="replace"), "lxml")
    main = soup.select_one("main") or soup
    for p in main.select("p"):
        cls = " ".join(p.get("class") or [])
        if any(x in cls for x in ("verified", "buy", "disc", "crumbs", "ppc-amazon", "small")):
            continue
        text = p.get_text(" ", strip=True)
        if len(text) < 40:
            continue
        cut = re.split(r"(?<=[.。．!?？])\s+", text, maxsplit=1)[0]
        return cut[:160]
    return ""


def info_for_product(prod: Path | None, lang: str, slug: str, href: str = "") -> str:
    file_slug = ""
    if href:
        file_slug = Path(href.split("?")[0]).stem
    elif prod is not None:
        file_slug = prod.stem
    rows = facts_rows(prod) if prod else []
    facts = facts_line_from_rows(rows)
    glance = glance_size_phrase(glance_text(prod, lang, file_slug))
    line = ""
    if lang != "en" and facts and facts_has_english(rows, facts, lang):
        line = glance or dimensions_only(facts)
    elif facts:
        line = facts
    elif glance:
        line = glance
    elif prod is not None and slug == "guides":
        line = guide_line(prod)
    if lang != "en" and line:
        # Pre-existing English fact intros (not batch-1): keep only the measurements.
        if re.search(r"Size in this listing|Amazon lists|Product dimensions:", line, flags=re.I):
            line = re.sub(
                r"(Size in this listing|Use, per the listing|Product dimensions:\s*Amazon lists)[^0-9×]*",
                "",
                line,
                flags=re.I,
            )
            line = dimensions_only(line) or strip_english_labels(line)
        elif EN_LABEL.search(line) or EN_PHRASE.search(line) or re.search(r"\b(Medium|Small|Large|One size)\b", line, re.I):
            # Traducteur often left the English size word (Medium / Small).
            # Keep the translated rest, drop only that word — never invent a label.
            line = strip_english_labels(line) or dimensions_only(line)
        if still_english_prose(line):
            return ""
    return line


def fallback_thumb(lang: str, cat: str, key: str) -> tuple[str, str]:
    prefix = "../../../img/products/doors/sub/" if lang == "en" else "../../../../img/products/doors/sub/"
    src = f"{prefix}sub-{cat}-{key}-480.webp?v={IMG_STAMP}"
    srcset = (
        f"{prefix}sub-{cat}-{key}-480.webp?v={IMG_STAMP} 480w, "
        f"{prefix}sub-{cat}-{key}-720.webp?v={IMG_STAMP} 720w"
    )
    return src, srcset


def banner_thumb(lang: str, cat: str) -> tuple[str, str] | None:
    prefix = "../../../img/products/doors/" if lang == "en" else "../../../../img/products/doors/"
    p = SITE / "img" / "products" / "doors" / f"door-{cat}-480.webp"
    if not p.exists():
        return None
    src = f"{prefix}door-{cat}-480.webp?v={IMG_STAMP}"
    srcset = (
        f"{prefix}door-{cat}-480.webp?v={IMG_STAMP} 480w, "
        f"{prefix}door-{cat}-720.webp?v={IMG_STAMP} 720w, "
        f"{prefix}door-{cat}-1280.webp?v={IMG_STAMP} 1280w"
    )
    return src, srcset


def aisle_drawings(lang: str, cat: str) -> list[tuple[str, str, str]]:
    """(key, src, srcset) for visible sub-ticket thumbs + aisle banner."""
    out: list[tuple[str, str, str]] = []
    aisle = shelf_dir(lang, cat) / "index.html"
    keys: list[str] = []
    if aisle.exists():
        soup = BeautifulSoup(aisle.read_text(errors="replace"), "lxml")
        for img in soup.select("a.ppc-subcat .ppc-door-art img"):
            src = img.get("src") or ""
            m = re.search(r"sub-" + re.escape(cat) + r"-([a-z0-9_]+)-480", src)
            if m and m.group(1) not in keys:
                keys.append(m.group(1))
    # filesystem fallback: visible sub folders
    if not keys:
        d = shelf_dir(lang, cat)
        if d.exists():
            for sub in sorted(x for x in d.iterdir() if x.is_dir() and (x / "index.html").exists()):
                key = SID_FILE.get(sub.name, sub.name.replace("-", "_"))
                if key not in keys:
                    keys.append(key)
    for key in keys:
        src, srcset = fallback_thumb(lang, cat, key)
        # only if the file exists
        rel = src.split("?")[0]
        # resolve from a dummy sub dir
        probe = (shelf_dir(lang, cat) / "guides" / rel).resolve() if (shelf_dir(lang, cat) / "guides").exists() else None
        # simpler: site img path
        img = SITE / "img" / "products" / "doors" / "sub" / f"sub-{cat}-{key}-480.webp"
        if img.exists():
            out.append((f"sub-{cat}-{key}", src, srcset))
    ban = banner_thumb(lang, cat)
    if ban:
        out.append((f"door-{cat}", ban[0], ban[1]))
    return out


def adjacent(i: int, j: int) -> bool:
    if i < 0 or j < 0:
        return False
    if abs(i - j) == 1:  # neighbours in the list (344 stack, or same row / wrap)
        return True
    if abs(i - j) == 3:  # 3-col vertical neighbours at 1280
        return True
    return False


def assign_thumbs(n: int, drawings: list[tuple[str, str, str]]) -> list[tuple[str, str, str, str]]:
    """Return n times (key, src, srcset, object-position)."""
    if n <= 0:
        return []
    if not drawings:
        return []
    assigned: list[tuple[str, str, str, str] | None] = [None] * n
    # unique (drawing, crop) pairs, drawing-first then crops
    pairs: list[tuple[str, str, str, str]] = []
    for crop in CROPS:
        for key, src, srcset in drawings:
            pairs.append((key, src, srcset, crop))
    for i in range(n):
        forbidden_keys_crops = set()
        for j in range(n):
            if assigned[j] is not None and adjacent(i, j):
                forbidden_keys_crops.add((assigned[j][0], assigned[j][3]))
        # prefer a drawing not used by an adjacent card at all
        adj_keys = {assigned[j][0] for j in range(n) if assigned[j] is not None and adjacent(i, j)}
        used_here = {(a[0], a[3]) for a in assigned if a is not None}
        choice = None
        # 1) unused drawing, not adjacent same drawing
        for pr in pairs:
            if pr[0] in adj_keys:
                continue
            if (pr[0], pr[3]) in used_here or (pr[0], pr[3]) in forbidden_keys_crops:
                continue
            if pr[0] not in {a[0] for a in assigned if a}:
                choice = pr
                break
        # 2) any drawing not adjacent (same drawing ok if different crop and not adj)
        if choice is None:
            for pr in pairs:
                if pr[0] in adj_keys:
                    continue
                if (pr[0], pr[3]) in used_here or (pr[0], pr[3]) in forbidden_keys_crops:
                    continue
                choice = pr
                break
        # 3) any pair not sharing drawing+crop with an adjacent card
        if choice is None:
            for pr in pairs:
                if (pr[0], pr[3]) in forbidden_keys_crops:
                    continue
                choice = pr
                break
        if choice is None:
            choice = pairs[i % len(pairs)]
        assigned[i] = choice
    return assigned  # type: ignore


def set_art(a, soup, src: str, srcset: str, alt: str, crop: str | None) -> None:
    main = a.select_one(".ppc-ticket__main")
    if not main:
        return
    art = main.select_one(".ppc-door-art")
    if art is None:
        art = soup.new_tag("span")
        art["class"] = "ppc-door-art"
        main.insert(0, art)
    img = art.select_one("img")
    if img is None:
        img = soup.new_tag("img")
        art.append(img)
    img["alt"] = alt
    img["decoding"] = "async"
    img["src"] = src
    if srcset:
        img["srcset"] = srcset
        img["sizes"] = "(max-width:559px) 92vw, (max-width:820px) 32vw, 22vw"
    img["width"] = "480"
    img["height"] = "270"
    if crop:
        img["style"] = f"object-position:{crop}"


ITEM_RE = re.compile(
    r'<a class="ppc-ticket ppc-ticket--frame ppc-item"[^>]*>.*?</a>',
    flags=re.S,
)


def enrich_item_html(a_html: str, sub_dir: Path, lang: str, cat: str, slug: str,
                     thumb: tuple[str, str, str, str] | None) -> str:
    soup = BeautifulSoup(a_html, "lxml")
    a = soup.select_one("a.ppc-item")
    if not a:
        return a_html
    href = a.get("href") or ""
    title_el = a.select_one(".ppc-ticket__title")
    title = title_el.get_text(strip=True) if title_el else ""
    prod = product_path(sub_dir, href)
    info = info_for_product(prod, lang, slug, href)
    if thumb:
        _key, src, srcset, crop = thumb
        set_art(a, soup, src, srcset, title, crop)
    elif not a.select_one(".ppc-door-art img"):
        key = SID_FILE.get(slug, slug.replace("-", "_"))
        src, srcset = fallback_thumb(lang, cat, key)
        set_art(a, soup, src, srcset, title, None)
    body = a.select_one(".ppc-ticket__body")
    if body is not None:
        desc = body.select_one(".ppc-door-desc")
        if info:
            if desc is None:
                desc = soup.new_tag("p")
                desc["class"] = "ppc-door-desc"
                body.append(desc)
            desc.clear()
            desc.string = info
        elif desc is not None:
            desc.decompose()
    is_amazon = "amazon.com" in href or "tag=petpolicychec-20" in href
    if is_amazon and lang == "en" and body is not None and not a.select_one(".ppc-sponsored"):
        sp = soup.new_tag("span")
        sp["class"] = "ppc-sponsored"
        sp.string = "Sponsored"
        body.append(sp)
        if not a.get("rel"):
            a["rel"] = "sponsored nofollow noopener"
    return str(a)


def enrich_page(lang: str, cat: str, slug: str) -> int:
    d = shelf_dir(lang, cat) / slug
    p = d / "index.html"
    if not p.exists():
        return 0
    html = p.read_text()
    matches = list(ITEM_RE.finditer(html))
    if not matches:
        return 0
    drawings = aisle_drawings(lang, cat)
    thumbs = assign_thumbs(len(matches), drawings)
    pieces = []
    last = 0
    for i, m in enumerate(matches):
        pieces.append(html[last:m.start()])
        thumb = thumbs[i] if thumbs else None
        pieces.append(enrich_item_html(m.group(0), d, lang, cat, slug, thumb))
        last = m.end()
    pieces.append(html[last:])
    p.write_text("".join(pieces))
    rel = p.relative_to(SITE)
    dest = STATIC / rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(p, dest)
    return len(matches)


def main() -> None:
    total = 0
    pages = 0
    for lang in LANGS:
        for cat in CATS:
            d = shelf_dir(lang, cat)
            if not d.exists():
                continue
            for sub in sorted(x for x in d.iterdir() if x.is_dir() and (x / "index.html").exists()):
                n = enrich_page(lang, cat, sub.name)
                if n:
                    pages += 1
                    total += n
                    print(f"  {lang}/{cat}/{sub.name}/ +{n}")
    print(f"enriched {total} cards on {pages} pages")


if __name__ == "__main__":
    main()
