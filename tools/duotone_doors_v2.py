#!/usr/bin/env python3
"""One fixed-hex duotone pipeline for the 9 product-door drawings.

Every source is remapped to exactly two colours:
  background  #2A0A0C  (42, 10, 12)
  stroke      #C9A24A  (201, 162, 74)

Antialiased edges are a linear mix of those two only. Mean Lab colour
of confident background / stroke pixels is reported (CIEDE2000).
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path("/workspace/products-doors-20261130")
SITE = ROOT / "site"
STATIC = ROOT / "static"
OUT_DIR = SITE / "img" / "products" / "doors"
SHOTS = Path("/workspace/shots/ppc-products-doors-20261130/v2")

BG = np.array([0x2A, 0x0A, 0x0C], dtype=np.float32)   # #2A0A0C
GOLD = np.array([0xC9, 0xA2, 0x4A], dtype=np.float32)  # #C9A24A
BG_HEX = "#2A0A0C"
GOLD_HEX = "#C9A24A"

CATS = [
    "carriers", "crates", "luggage", "bowls", "comfort",
    "car", "outdoor", "health", "gifts",
]
SIZES = (480, 720, 1280)


def rgb_to_lab(rgb: np.ndarray) -> np.ndarray:
    """sRGB 0-255 -> CIE Lab. rgb can be (..., 3)."""
    x = np.clip(rgb.astype(np.float64) / 255.0, 0, 1)
    a = 0.055
    lin = np.where(x <= 0.04045, x / 12.92, ((x + a) / (1 + a)) ** 2.4)
    M = np.array(
        [
            [0.4124564, 0.3575761, 0.1804375],
            [0.2126729, 0.7151522, 0.0721750],
            [0.0193339, 0.1191920, 0.9503041],
        ]
    )
    xyz = lin @ M.T
    # D65 white
    white = np.array([0.95047, 1.0, 1.08883])
    t = xyz / white
    delta = 6 / 29
    f = np.where(t > delta**3, np.cbrt(t), t / (3 * delta**2) + 4 / 29)
    L = 116 * f[..., 1] - 16
    a = 500 * (f[..., 0] - f[..., 1])
    b = 200 * (f[..., 1] - f[..., 2])
    return np.stack([L, a, b], axis=-1)


def ciede2000(lab1, lab2) -> float:
    """CIEDE2000 between two Lab triples."""
    L1, a1, b1 = [float(x) for x in lab1]
    L2, a2, b2 = [float(x) for x in lab2]
    C1 = math.hypot(a1, b1)
    C2 = math.hypot(a2, b2)
    Cm = 0.5 * (C1 + C2)
    G = 0.5 * (1 - math.sqrt(Cm**7 / (Cm**7 + 25**7)))
    a1p = (1 + G) * a1
    a2p = (1 + G) * a2
    C1p = math.hypot(a1p, b1)
    C2p = math.hypot(a2p, b2)
    h1p = (math.degrees(math.atan2(b1, a1p)) + 360) % 360 if C1p else 0.0
    h2p = (math.degrees(math.atan2(b2, a2p)) + 360) % 360 if C2p else 0.0
    dLp = L2 - L1
    dCp = C2p - C1p
    dhp = 0.0
    if C1p * C2p != 0:
        dh = h2p - h1p
        if dh > 180:
            dh -= 360
        elif dh < -180:
            dh += 360
        dhp = 2 * math.sqrt(C1p * C2p) * math.sin(math.radians(dh) / 2)
    Lpm = 0.5 * (L1 + L2)
    Cpm = 0.5 * (C1p + C2p)
    if C1p * C2p == 0:
        hpm = h1p + h2p
    else:
        dh = abs(h1p - h2p)
        if dh <= 180:
            hpm = 0.5 * (h1p + h2p)
        elif (h1p + h2p) < 360:
            hpm = 0.5 * (h1p + h2p + 360)
        else:
            hpm = 0.5 * (h1p + h2p - 360)
    T = (
        1
        - 0.17 * math.cos(math.radians(hpm - 30))
        + 0.24 * math.cos(math.radians(2 * hpm))
        + 0.32 * math.cos(math.radians(3 * hpm + 6))
        - 0.20 * math.cos(math.radians(4 * hpm - 63))
    )
    dTheta = 30 * math.exp(-(((hpm - 275) / 25) ** 2))
    RC = 2 * math.sqrt(Cpm**7 / (Cpm**7 + 25**7))
    SL = 1 + (0.015 * (Lpm - 50) ** 2) / math.sqrt(20 + (Lpm - 50) ** 2)
    SC = 1 + 0.045 * Cpm
    SH = 1 + 0.015 * Cpm * T
    RT = -math.sin(math.radians(2 * dTheta)) * RC
    dE = math.sqrt(
        (dLp / SL) ** 2
        + (dCp / SC) ** 2
        + (dhp / SH) ** 2
        + RT * (dCp / SC) * (dhp / SH)
    )
    return dE


def duotone(im: Image.Image) -> Image.Image:
    arr = np.asarray(im.convert("RGB"), dtype=np.float32)
    # Luma (Rec. 709)
    luma = arr[..., 0] * 0.2126 + arr[..., 1] * 0.7152 + arr[..., 2] * 0.0722
    # Background luma from a 8px border frame (robust to inner art).
    m = 8
    border = np.concatenate(
        [
            luma[:m, :].ravel(),
            luma[-m:, :].ravel(),
            luma[:, :m].ravel(),
            luma[:, -m:].ravel(),
        ]
    )
    bg_l = float(np.median(border))
    # High percentile of non-border pixels estimates full-weight stroke.
    inner = luma[m:-m, m:-m] if luma.shape[0] > 2 * m else luma
    stroke_l = float(np.percentile(inner, 96))
    span = max(stroke_l - bg_l, 18.0)
    # Coverage 0 = background, 1 = full gold stroke.
    amt = np.clip((luma - bg_l) / span, 0.0, 1.0)
    # Slight contrast so mid-greys don't muddy the two fixed hexes.
    amt = np.power(amt, 0.72)
    # Soft floor: anything very close to bg snaps to 0.
    amt = np.where(amt < 0.04, 0.0, amt)
    out = BG + (GOLD - BG) * amt[..., None]
    return Image.fromarray(np.clip(np.rint(out), 0, 255).astype(np.uint8)), amt


def measure(im: Image.Image, amt: np.ndarray) -> dict:
    arr = np.asarray(im.convert("RGB"), dtype=np.float32)
    bg_mask = amt < 0.08
    st_mask = amt > 0.72
    # Fallback if a mask is empty.
    if bg_mask.sum() < 50:
        bg_mask = amt < 0.2
    if st_mask.sum() < 50:
        st_mask = amt > 0.55
    mean_bg = arr[bg_mask].mean(axis=0)
    mean_st = arr[st_mask].mean(axis=0)
    lab_bg = rgb_to_lab(mean_bg)[()]
    lab_st = rgb_to_lab(mean_st)[()]
    lab_bg_t = rgb_to_lab(BG)[()]
    lab_st_t = rgb_to_lab(GOLD)[()]
    return {
        "mean_bg_rgb": [round(float(x), 2) for x in mean_bg],
        "mean_stroke_rgb": [round(float(x), 2) for x in mean_st],
        "mean_bg_hex": "#{:02X}{:02X}{:02X}".format(*[int(round(x)) for x in mean_bg]),
        "mean_stroke_hex": "#{:02X}{:02X}{:02X}".format(*[int(round(x)) for x in mean_st]),
        "deltaE_bg": round(ciede2000(lab_bg, lab_bg_t), 3),
        "deltaE_stroke": round(ciede2000(lab_st, lab_st_t), 3),
        "bg_pixels": int(bg_mask.sum()),
        "stroke_pixels": int(st_mask.sum()),
        "target_bg": BG_HEX,
        "target_stroke": GOLD_HEX,
    }


def letterbox_16x9(im: Image.Image, fill) -> Image.Image:
    w, h = im.size
    target = 16 / 9
    r = w / h
    if abs(r - target) < 0.01:
        return im
    if r > target:
        nh = int(round(w / target))
        canvas = Image.new("RGB", (w, nh), fill)
        canvas.paste(im, (0, (nh - h) // 2))
        return canvas
    nw = int(round(h * target))
    canvas = Image.new("RGB", (nw, h), fill)
    canvas.paste(im, ((nw - w) // 2, 0))
    return canvas


def save_webp(im: Image.Image, path: Path, width: int) -> None:
    w, h = im.size
    nh = max(1, int(round(h * (width / w))))
    out = im.resize((width, nh), Image.Resampling.LANCZOS)
    path.parent.mkdir(parents=True, exist_ok=True)
    out.save(path, "WEBP", quality=90, method=6)


def source_for(cat: str) -> Image.Image:
    if cat == "comfort":
        p = ROOT / "tools" / "door-new" / "door-comfort-v2-source.jpg"
        return Image.open(p)
    # Prefer the current 1280 webp (already the right crop/composition).
    p = OUT_DIR / f"door-{cat}-1280.webp"
    if p.exists():
        return Image.open(p)
    raise FileNotFoundError(p)


def contact_sheet(images: dict[str, Image.Image], report: dict, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    cell_w, cell_h = 640, 360
    pad, label_h = 16, 52
    cols, rows = 3, 3
    W = cols * cell_w + (cols + 1) * pad
    H = rows * (cell_h + label_h) + (rows + 1) * pad + 56
    bg = tuple(int(x) for x in BG)
    gold = tuple(int(x) for x in GOLD)
    sheet = Image.new("RGB", (W, H), bg)
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 18)
        font_s = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 14)
        font_t = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
    except Exception:
        font = font_s = font_t = ImageFont.load_default()
    title = f"PCC door drawings — single duotone  {BG_HEX}  /  {GOLD_HEX}"
    draw.text((pad, 16), title, fill=gold, font=font_t)
    for i, cat in enumerate(CATS):
        r, c = divmod(i, cols)
        x = pad + c * (cell_w + pad)
        y = 56 + pad + r * (cell_h + label_h + pad)
        thumb = images[cat].copy()
        thumb.thumbnail((cell_w, cell_h), Image.Resampling.LANCZOS)
        ox = x + (cell_w - thumb.size[0]) // 2
        oy = y + (cell_h - thumb.size[1]) // 2
        sheet.paste(thumb, (ox, oy))
        m = report[cat]
        label = (
            f"{cat}   bg {m['mean_bg_hex']} ΔE {m['deltaE_bg']:.2f}"
            f"   stroke {m['mean_stroke_hex']} ΔE {m['deltaE_stroke']:.2f}"
        )
        draw.text((x, y + cell_h + 8), label, fill=gold, font=font_s)
    # Save as tight JPEG < 200 KB.
    tmp = dest.with_suffix(".png")
    sheet.save(tmp)
    q = 85
    while q >= 45:
        sheet.convert("RGB").save(dest, "JPEG", quality=q, optimize=True, progressive=True)
        if dest.stat().st_size <= 200_000:
            break
        q -= 5
    if tmp.exists():
        tmp.unlink()
    print(f"contact sheet {dest} {dest.stat().st_size} B  q={q}")


def main() -> None:
    fill = tuple(int(x) for x in BG)
    images = {}
    report = {}
    for cat in CATS:
        src = source_for(cat)
        src = letterbox_16x9(src.convert("RGB"), fill)
        # Work at a consistent width before export.
        if src.size[0] != 1600:
            nh = int(round(src.size[1] * (1600 / src.size[0])))
            src = src.resize((1600, nh), Image.Resampling.LANCZOS)
        duo, amt = duotone(src)
        images[cat] = duo
        report[cat] = measure(duo, amt)
        for w in SIZES:
            name = f"door-{cat}-{w}.webp"
            save_webp(duo, OUT_DIR / name, w)
            save_webp(duo, STATIC / "img" / "products" / "doors" / name, w)
        print(
            f"{cat:10s}  bg {report[cat]['mean_bg_hex']} ΔE={report[cat]['deltaE_bg']:.3f}"
            f"  stroke {report[cat]['mean_stroke_hex']} ΔE={report[cat]['deltaE_stroke']:.3f}"
        )
    SHOTS.mkdir(parents=True, exist_ok=True)
    contact_sheet(images, report, SHOTS / "contact-sheet.jpg")
    (SHOTS / "duotone-report.json").write_text(json.dumps(report, indent=2) + "\n")
    max_d = max(max(r["deltaE_bg"], r["deltaE_stroke"]) for r in report.values())
    print(f"max ΔE = {max_d:.3f}")


if __name__ == "__main__":
    main()
