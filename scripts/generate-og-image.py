#!/usr/bin/env python3
"""Generate public/og-image.png (1200×630) for Open Graph / Twitter / LinkedIn."""
from __future__ import annotations

from pathlib import Path

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError as exc:  # pragma: no cover
    raise SystemExit(
        "Pillow required: pip install pillow (one-off asset generation)"
    ) from exc

ROOT = Path(__file__).resolve().parents[1] / "public"
W, H = 1200, 630
BG = (0x3A, 0x2A, 0x18)
ACCENT = (0xFF, 0xDA, 0x76)
GREEN = (0x6B, 0x9E, 0x4E)
TITLE = "AI Search Portal"
TAGLINE = (
    "AI-assisted catalog search, permissions, and APIs — with manual fallback"
)


def _font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else None,
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else None,
        "/System/Library/Fonts/Supplemental/Arial.ttf",
    ]
    for path in candidates:
        if path and Path(path).is_file():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def main() -> None:
    img = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(img)
    for cx, cy, r, color in [
        (200, 120, 180, GREEN),
        (1000, 500, 220, (0x5C, 0x45, 0x30)),
        (600, 80, 120, ACCENT),
    ]:
        for i in range(r, 0, -4):
            t = 1 - i / r
            c = tuple(
                min(255, int(BG[j] + 40 * t * (color[j] - BG[j]) / 255))
                for j in range(3)
            )
            draw.ellipse([cx - i, cy - i, cx + i, cy + i], fill=c)

    mx, my, arm = 80, 80, 22
    draw.rounded_rectangle([40, 40, 120, 120], radius=16, fill=ACCENT)
    draw.rectangle([mx - arm, my - 8, mx + arm, my + 8], fill=BG)
    draw.rectangle([mx - 8, my - arm, mx + 8, my + arm], fill=BG)

    font_title = _font(72, bold=True)
    font_sub = _font(36, bold=False)
    draw.text((120, 220), TITLE, font=font_title, fill=ACCENT)
    draw.text((120, 310), TAGLINE, font=font_sub, fill=(0xE8, 0xDF, 0xD0))
    draw.rectangle([0, H - 6, W, H], fill=GREEN)

    out = ROOT / "og-image.png"
    img.save(out, "PNG", optimize=True)
    print("wrote", out)


if __name__ == "__main__":
    main()