#!/usr/bin/env python3
"""Generate public/og-image.png (1200×630) for Open Graph / Twitter / LinkedIn."""
from __future__ import annotations

from pathlib import Path

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError as exc:  # pragma: no cover
    raise SystemExit(
        "Pillow required: python3 -m pip install --user pillow"
    ) from exc

ROOT = Path(__file__).resolve().parents[1] / "public"
W, H = 1200, 630
BG = (0x3A, 0x2A, 0x18)
ACCENT = (0xFF, 0xDA, 0x76)
GREEN = (0x6B, 0x9E, 0x4E)
CREAM = (0xE8, 0xDF, 0xD0)
TITLE = "AI Search Portal"
TAGLINE = (
    "AI-assisted catalog search across permissions and APIs, "
    "with a manual fallback and human-reviewed access."
)
EYEBROW = "Governed catalog search"


def _font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else None,
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf" if bold else None,
        "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else None,
        "/System/Library/Fonts/Supplemental/Arial.ttf",
    ]
    for path in candidates:
        if path and Path(path).is_file():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def _wrap(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.ImageFont, max_width: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    current = ""
    for word in words:
        trial = f"{current} {word}".strip()
        if draw.textlength(trial, font=font) <= max_width:
            current = trial
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def main() -> None:
    img = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(img)
    for cx, cy, r, color in [
        (180, 90, 200, GREEN),
        (1080, 520, 240, (0x5C, 0x45, 0x30)),
        (640, 40, 140, ACCENT),
    ]:
        for i in range(r, 0, -6):
            t = 1 - i / r
            c = tuple(
                min(255, int(BG[j] + 36 * t * (color[j] - BG[j]) / 255))
                for j in range(3)
            )
            draw.ellipse([cx - i, cy - i, cx + i, cy + i], fill=c)

    # Magnifier mark (not a medical plus)
    mx, my, r = 96, 96, 28
    draw.rounded_rectangle([40, 40, 152, 152], radius=20, fill=ACCENT)
    draw.ellipse([mx - r, my - r, mx + r, my + r], outline=BG, width=8)
    draw.line([(mx + 18, my + 18), (mx + 36, my + 36)], fill=BG, width=8)

    font_eyebrow = _font(22, bold=True)
    font_title = _font(72, bold=True)
    font_sub = _font(28, bold=False)

    draw.text((120, 196), EYEBROW.upper(), font=font_eyebrow, fill=GREEN)
    draw.text((120, 232), TITLE, font=font_title, fill=ACCENT)

    lines = _wrap(draw, TAGLINE, font_sub, 960)
    y = 328
    for line in lines[:3]:
        draw.text((120, y), line, font=font_sub, fill=CREAM)
        y += 40

    draw.rectangle([0, H - 8, W, H], fill=GREEN)
    out = ROOT / "og-image.png"
    img.save(out, "PNG", optimize=True)
    print("wrote", out, img.size)


if __name__ == "__main__":
    main()
