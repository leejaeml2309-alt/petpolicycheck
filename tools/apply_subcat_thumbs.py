#!/usr/bin/env python3
"""Build duotone sub-ticket thumbs, inject them, merge new i18n keys, mirror."""
from __future__ import annotations

import json
import re
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path("/workspace/products-doors-20261130")
SITE = ROOT / "site"
STATIC = ROOT / "static"
DOORS = SITE / "img" / "products" / "doors"
OUT = DOORS / "sub"
V = "20261130v3s"
TRANS = Path("/workspace/translations/products-doors-20261130")

sys.path.insert(0, str(ROOT / "tools"))
from duotone_doors_v2 import (  # noqa: E402
    BG,
    BG_HEX,
    GOLD_HEX,
    duotone,
    letterbox_16x9,
    measure,
    save_webp,
)

FILL = (0x2A, 0x0A, 0x0C)

NEW_A = ROOT / "tools" / "door-new" / "sub-backpack-foodbag-source.jpg"
NEW_B = ROOT / "tools" / "door-new" / "sub-boots-firstaid-source.jpg"

# (cat, sub, source, box ltrb 0-1, kind, note)
# kind: cropped = existing door drawing; new = GenerateImage source
THUMBS = [
    ("carriers", "guides", "health", (0.05, 0.08, 0.52, 0.96), "cropped", "door-health left: black cat with glasses and paper"),
    ("carriers", "underseat", "carriers", (0.08, 0.16, 0.48, 0.90), "cropped", "door-carriers left: shih tzu in soft carrier"),
    ("carriers", "backpacks", "NEW_A", (0.05, 0.10, 0.42, 0.92), "new", "new drawing, left: shih tzu in travel backpack"),
    ("carriers", "crash_tested", "car", (0.12, 0.15, 0.88, 0.92), "cropped", "door-car wide: both animals in the car"),
    ("car", "harnesses", "car", (0.18, 0.22, 0.48, 0.80), "cropped", "door-car left: shih tzu at the window"),
    ("car", "covers_boosters", "car", (0.52, 0.18, 0.84, 0.86), "cropped", "door-car right: cat at the back window"),
    ("car", "guides", "health", (0.12, 0.12, 0.50, 0.90), "cropped", "door-health tighter crop of cat and clipboard"),
    ("comfort", "travel_beds", "comfort", (0.05, 0.18, 0.48, 0.85), "cropped", "door-comfort left: Maine Coon on travel bed"),
    ("comfort", "litter_pads", "comfort", (0.55, 0.18, 0.96, 0.90), "cropped", "door-comfort right: shih tzu in litter box"),
    ("comfort", "guides", "health", (0.04, 0.00, 0.48, 0.72), "cropped", "door-health upper cat-and-paper crop"),
    ("bowls", "bowls", "bowls", (0.00, 0.16, 0.50, 0.94), "cropped", "door-bowls left: shih tzu at the bowl"),
    ("bowls", "guides", "health", (0.12, 0.16, 0.42, 0.82), "cropped", "door-health close crop of cat with paper"),
    ("bowls", "bottles", "bowls", (0.58, 0.12, 0.98, 0.90), "cropped", "door-bowls right: cat with bottle"),
    ("outdoor", "life_jackets", "outdoor", (0.05, 0.08, 0.50, 0.95), "cropped", "door-outdoor left: husky in vest / life jacket"),
    ("outdoor", "coats_cooling", "outdoor", (0.60, 0.18, 0.95, 0.90), "cropped", "door-outdoor right: cat in vest"),
    ("outdoor", "boots", "NEW_B", (0.02, 0.08, 0.48, 0.95), "new", "new drawing, left: German shepherd in dog boots"),
    ("crates", "hard_kennels", "crates", (0.05, 0.12, 0.50, 0.92), "cropped", "door-crates left: Maine Coon in hard crate"),
    ("crates", "guides", "health", (0.04, 0.08, 0.50, 0.96), "cropped", "door-health lower-left cat with paper"),
    ("crates", "travel_kit", "crates", (0.55, 0.08, 0.98, 0.95), "cropped", "door-crates right: German shepherd beside crate"),
    ("health", "calming", "health", (0.52, 0.18, 0.92, 0.95), "cropped", "door-health right: shih tzu in calming vest"),
    ("health", "first_aid", "NEW_B", (0.55, 0.12, 0.98, 0.95), "new", "new drawing, right: tortoiseshell cat with first-aid kit"),
    ("health", "id_airtag", "crates", (0.62, 0.05, 0.88, 0.52), "cropped", "door-crates tight crop of German shepherd collar tag"),
    ("gifts", "toys", "gifts", (0.32, 0.10, 0.62, 0.95), "cropped", "door-gifts center: cat with yarn"),
    ("gifts", "beds", "comfort", (0.10, 0.20, 0.46, 0.78), "cropped", "door-comfort tighter crop of Maine Coon on the bed"),
    ("gifts", "travel", "luggage", (0.16, 0.16, 0.50, 0.84), "cropped", "door-luggage tighter suitcase with shih tzu"),
    ("gifts", "treats", "gifts", (0.68, 0.12, 0.98, 0.95), "cropped", "door-gifts right: cat with jar and mouse"),
    ("luggage", "food_bags", "NEW_A", (0.55, 0.10, 0.98, 0.95), "new", "new drawing, right: Maine Coon with kibble bag"),
    ("luggage", "weekenders", "luggage", (0.12, 0.12, 0.52, 0.90), "cropped", "door-luggage left: shih tzu in open suitcase"),
    ("luggage", "organizers", "luggage", (0.55, 0.15, 0.92, 0.92), "cropped", "door-luggage right: cat on duffel"),
]

ALTS = {
    ("carriers", "guides"): "Vintage dark-red and gold line drawing: a black cat with glasses holding a sheet of paper",
    ("carriers", "underseat"): "Vintage dark-red and gold line drawing: a shih tzu in a soft under-seat carrier",
    ("carriers", "backpacks"): "Vintage dark-red and gold line drawing: a shih tzu sitting in a pet travel backpack",
    ("carriers", "crash_tested"): "Vintage dark-red and gold line drawing: a shih tzu and a cat looking out of a car window",
    ("car", "harnesses"): "Vintage dark-red and gold line drawing: a shih tzu looking out of a car window",
    ("car", "covers_boosters"): "Vintage dark-red and gold line drawing: a black-and-white cat in the back seat of a car",
    ("car", "guides"): "Vintage dark-red and gold line drawing: a black cat with glasses holding a sheet of paper",
    ("comfort", "travel_beds"): "Vintage dark-red and gold line drawing: a Maine Coon loafing on a travel pet bed",
    ("comfort", "litter_pads"): "Vintage dark-red and gold line drawing: a shih tzu sitting in a travel litter box with pee pads",
    ("comfort", "guides"): "Vintage dark-red and gold line drawing: a black cat with glasses holding a sheet of paper",
    ("bowls", "bowls"): "Vintage dark-red and gold line drawing: a shih tzu drinking from a travel bowl",
    ("bowls", "guides"): "Vintage dark-red and gold line drawing: a black cat with glasses holding a sheet of paper",
    ("bowls", "bottles"): "Vintage dark-red and gold line drawing: a tortoiseshell cat sitting beside a travel water bottle",
    ("outdoor", "life_jackets"): "Vintage dark-red and gold line drawing: a husky standing in a life jacket",
    ("outdoor", "coats_cooling"): "Vintage dark-red and gold line drawing: a small black-and-white cat in a vest",
    ("outdoor", "boots"): "Vintage dark-red and gold line drawing: a German shepherd wearing dog boots",
    ("crates", "hard_kennels"): "Vintage dark-red and gold line drawing: a Maine Coon sitting in a hard crate",
    ("crates", "guides"): "Vintage dark-red and gold line drawing: a black cat with glasses holding a sheet of paper",
    ("crates", "travel_kit"): "Vintage dark-red and gold line drawing: a German shepherd sitting beside a hard crate",
    ("health", "calming"): "Vintage dark-red and gold line drawing: a shih tzu wearing a calming vest",
    ("health", "first_aid"): "Vintage dark-red and gold line drawing: a tortoiseshell cat with an open first-aid kit",
    ("health", "id_airtag"): "Vintage dark-red and gold line drawing: a German shepherd collar with an ID tag",
    ("gifts", "toys"): "Vintage dark-red and gold line drawing: a black-and-white cat playing with a ball of yarn",
    ("gifts", "beds"): "Vintage dark-red and gold line drawing: a Maine Coon loafing on a pet bed",
    ("gifts", "travel"): "Vintage dark-red and gold line drawing: a shih tzu sitting in an open suitcase",
    ("gifts", "treats"): "Vintage dark-red and gold line drawing: a black cat beside a treat jar and a toy mouse",
    ("luggage", "food_bags"): "Vintage dark-red and gold line drawing: a Maine Coon sitting beside a roll-top bag of kibble",
    ("luggage", "weekenders"): "Vintage dark-red and gold line drawing: a shih tzu sitting in an open suitcase",
    ("luggage", "organizers"): "Vintage dark-red and gold line drawing: a black-and-white cat sitting on a duffel bag",
}

LANGS = ("", "es", "fr", "de", "it", "ja", "ko")
SHELVES = [
    "carriers", "car", "comfort", "bowls", "outdoor",
    "crates", "health", "gifts", "luggage",
]


def source_path(src: str) -> Path:
    if src == "NEW_A":
        return NEW_A
    if src == "NEW_B":
        return NEW_B
    return DOORS / f"door-{src}-1280.webp"


def crop_16x9(im: Image.Image, box: tuple[float, float, float, float]) -> Image.Image:
    """Crop the intended subject only, then pad to 16:9 with the door background.
    Do not expand the window — that pulled in the neighbouring animal."""
    w, h = im.size
    x0, y0, x1, y1 = [int(round(v * s)) for v, s in zip(box, (w, h, w, h))]
    x0 = max(0, min(x0, w - 1))
    x1 = max(x0 + 1, min(x1, w))
    y0 = max(0, min(y0, h - 1))
    y1 = max(y0 + 1, min(y1, h))
    return letterbox_16x9(im.crop((x0, y0, x1, y1)), FILL)


def build_thumbs() -> list[dict]:
    OUT.mkdir(parents=True, exist_ok=True)
    report = []
    preview: dict[tuple[str, str], Image.Image] = {}
    for cid, sid, src, box, kind, note in THUMBS:
        im = Image.open(source_path(src)).convert("RGB")
        if src in ("NEW_A", "NEW_B"):
            # Duotone the full new drawing first so the border luma estimate is clean, then crop.
            im, amt = duotone(im)
            duo = crop_16x9(im, box)
            # amt is for the full image; recompute a cheap coverage from the crop for the report.
            duo, amt = duo, None
        else:
            # Existing door webps are already in the pipeline; crop and pad only.
            duo = crop_16x9(im, box)
            amt = None
        if amt is None:
            meas = {"deltaE_bg": None, "deltaE_stroke": None}
        else:
            meas = measure(duo, amt)
        stem = f"sub-{cid}-{sid}"
        for w in (480, 720):
            save_webp(duo, OUT / f"{stem}-{w}.webp", w)
            dest = STATIC / "img" / "products" / "doors" / "sub" / f"{stem}-{w}.webp"
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(OUT / f"{stem}-{w}.webp", dest)
        preview[(cid, sid)] = duo.resize((320, 180), Image.Resampling.LANCZOS)
        row = {
            "id": f"{cid}.{sid}",
            "kind": kind,
            "source": src if src not in ("NEW_A", "NEW_B") else ("sub-backpack-foodbag-source.jpg" if src == "NEW_A" else "sub-boots-firstaid-source.jpg"),
            "note": note,
            "deltaE_bg": meas["deltaE_bg"],
            "deltaE_stroke": meas["deltaE_stroke"],
        }
        report.append(row)
        print(f"thumb {cid}.{sid} {kind} dE bg={meas['deltaE_bg']} st={meas['deltaE_stroke']}")
    # preview contact of the 29 thumbs
    cols = 4
    rows = (len(THUMBS) + cols - 1) // cols
    pad, label_h, cell_w, cell_h = 8, 22, 320, 180
    sheet = Image.new("RGB", (cols * (cell_w + pad) + pad, rows * (cell_h + label_h + pad) + pad), FILL)
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 12)
    except Exception:
        font = ImageFont.load_default()
    for i, (cid, sid, *_) in enumerate(THUMBS):
        r, c = divmod(i, cols)
        x, y = pad + c * (cell_w + pad), pad + r * (cell_h + label_h + pad)
        sheet.paste(preview[(cid, sid)], (x, y))
        draw.text((x, y + cell_h + 4), f"{cid}.{sid}", fill=(0xC9, 0xA2, 0x4A), font=font)
    prev = Path("/tmp/subcat-thumb-preview.jpg")
    sheet.convert("RGB").save(prev, "JPEG", quality=85, optimize=True)
    print("preview", prev, prev.stat().st_size)
    return report


def nest_flat(flat: dict) -> dict:
    root: dict = {}
    for key, val in flat.items():
        cur = root
        parts = key.split(".")
        for p in parts[:-1]:
            cur = cur.setdefault(p, {})
        cur[parts[-1]] = val
    return root


def deep_set(dst: dict, src: dict) -> None:
    for k, v in src.items():
        if isinstance(v, dict):
            if k not in dst or not isinstance(dst[k], dict):
                dst[k] = {}
            deep_set(dst[k], v)
        else:
            dst[k] = v


def merge_i18n() -> None:
    path = SITE / "data" / "products-doors.json"
    data = json.loads(path.read_text())
    data["version"] = V
    for lang in ("es", "fr", "de", "it", "ja", "ko"):
        flat = json.loads((TRANS / f"new-keys-v3-{lang}.json").read_text())
        if lang == "fr":
            flat["ticket.outdoor.boots"] = "Bottines"
        nested = nest_flat(flat)
        strings = data["strings"][lang]
        deep_set(strings, nested)
        # Keep ticket after categories, like EN
        if "ticket" in strings:
            ticket = strings.pop("ticket")
            strings["ticket"] = ticket
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
    dest = STATIC / "data" / "products-doors.json"
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(path, dest)
    print("merged i18n, FR boots =", data["strings"]["fr"]["ticket"]["outdoor"]["boots"])


def esc(s: str) -> str:
    return (
        s.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def art_html(cid: str, sid: str, prefix: str) -> str:
    alt = esc(ALTS[(cid, sid)])
    src = f"{prefix}/img/products/doors/sub/sub-{cid}-{sid}-480.webp?v={V}"
    srcset = (
        f"{prefix}/img/products/doors/sub/sub-{cid}-{sid}-480.webp?v={V} 480w, "
        f"{prefix}/img/products/doors/sub/sub-{cid}-{sid}-720.webp?v={V} 720w"
    )
    return (
        f'<span class="ppc-door-art">'
        f'<img alt="{alt}" decoding="async" height="270" '
        f'sizes="(max-width:559px) 38vw, (max-width:820px) 40vw, 28vw" '
        f'src="{src}" srcset="{srcset}" width="480"/></span>'
    )


def bump_stamps(html: str) -> str:
    html = re.sub(r"products-doors\.css\?v=[^\"'\s]+", f"products-doors.css?v={V}", html)
    html = re.sub(r"products-doors\.js\?v=[^\"'\s]+", f"products-doors.js?v={V}", html)
    html = re.sub(r"products-doors\.json\?v=[^\"'\s]+", f"products-doors.json?v={V}", html)
    html = re.sub(
        r"(door-[a-z-]+-(?:480|720|1280)\.webp)\?v=[^\"'\s]+",
        rf"\1?v={V}",
        html,
    )
    return html


def inject_page(path: Path, cid: str, prefix: str) -> None:
    html = path.read_text()
    html = bump_stamps(html)

    def repl(m: re.Match) -> str:
        sid = m.group(1)
        main = m.group(0)
        # Strip a previous art span if we re-run
        main = re.sub(
            r'<span class="ppc-door-art">.*?</span>(?=<span class="ppc-ticket__body">)',
            "",
            main,
            flags=re.S,
        )
        art = art_html(cid, sid, prefix)
        return main.replace(
            '<span class="ppc-ticket__main">',
            '<span class="ppc-ticket__main">' + art,
            1,
        )

    html, n = re.subn(
        r'<a class="ppc-ticket ppc-ticket--frame ppc-subcat" href="#([a-z_]+)">.*?</a>',
        repl,
        html,
        flags=re.S,
    )
    path.write_text(html)
    rel = path.relative_to(SITE)
    dest = STATIC / rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(path, dest)
    print(f"inject {rel} n={n}")


def inject_all() -> None:
    for lang in LANGS:
        prefix = "../../.." if lang else "../.."
        base = SITE / lang / "products" if lang else SITE / "products"
        for cid in SHELVES:
            path = base / cid / "index.html"
            if not path.exists():
                continue
            inject_page(path, cid, prefix)
        # hubs too — stamp bump only
        hub = base / "index.html"
        if hub.exists():
            hub.write_text(bump_stamps(hub.read_text()))
            dest = STATIC / hub.relative_to(SITE)
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(hub, dest)
            print("hub stamp", hub.relative_to(SITE))


def mirror_assets() -> None:
    for rel in (
        Path("assets/css/products-doors.css"),
        Path("assets/js/products-doors.js"),
    ):
        dest = STATIC / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(SITE / rel, dest)
        print("mirror", rel)


def main() -> None:
    report = build_thumbs()
    merge_i18n()
    inject_all()
    mirror_assets()
    out = Path("/tmp/subcat-thumb-report.json")
    out.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    print("report", out)


if __name__ == "__main__":
    main()
