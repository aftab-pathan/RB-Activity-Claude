"""Generates the Rabbani Activities brand assets (app icon, adaptive icons,
splash mark, favicon, notification icon) from the approved design tokens.

Run:  python3 tools/generate-brand-assets.py
Requires: Pillow with libraqm (for Nastaliq shaping) and the Noto Nastaliq Urdu
and Figtree fonts vendored under node_modules/@expo-google-fonts.
"""
from __future__ import annotations

import math
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "images")
JALI = os.path.join(OUT, "jali.jpeg")

NASTALIQ = os.path.join(
    ROOT, "node_modules/@expo-google-fonts/noto-nastaliq-urdu/600SemiBold/NotoNastaliqUrdu_600SemiBold.ttf"
)
FIGTREE = os.path.join(
    ROOT, "node_modules/@expo-google-fonts/figtree/500Medium/Figtree_500Medium.ttf"
)

MAROON = (110, 31, 47)
MAROON_DARK = (74, 20, 32)
GOLD = (198, 161, 91)
GOLD_LIGHT = (227, 207, 154)
IVORY = (252, 250, 245)


def linear_gradient(size: int, start: tuple[int, int, int], end: tuple[int, int, int], deg: float = 150.0) -> Image.Image:
    """CSS-equivalent linear-gradient(deg, start, end) on a square canvas."""
    rad = math.radians(deg)
    dx, dy = math.sin(rad), -math.cos(rad)
    img = Image.new("RGB", (size, size))
    px = img.load()
    # Projection range of the four corners onto the gradient axis.
    projections = [x * dx + y * dy for x in (0, size) for y in (0, size)]
    lo, hi = min(projections), max(projections)
    span = hi - lo or 1
    for y in range(size):
        base = y * dy
        for x in range(size):
            t = ((x * dx + base) - lo) / span
            px[x, y] = tuple(round(start[i] + (end[i] - start[i]) * t) for i in range(3))
    return img


def jali_overlay(size: int, tile: int, opacity: float) -> Image.Image:
    """The Jali pattern, inverted and screen-blended, as the design specifies."""
    tex = Image.open(JALI).convert("L").resize((tile, tile), Image.LANCZOS)
    tex = Image.eval(tex, lambda v: 255 - v)  # filter: invert(1)
    sheet = Image.new("L", (size, size))
    for y in range(0, size, tile):
        for x in range(0, size, tile):
            sheet.paste(tex, (x, y))
    layer = Image.new("RGB", (size, size), (255, 255, 255))
    alpha = sheet.point(lambda v: round(v * opacity))
    layer.putalpha(alpha)
    return layer


def rounded_mask(size: int, radius: int) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    return mask


def render_text(text: str, font_path: str, size: int, fill, *, rtl: bool = False, tracking: float = 0.0) -> Image.Image:
    """Renders text on a transparent canvas and crops to its ink bounding box, so
    callers can position by what is actually visible rather than by the em box.
    Nastaliq in particular carries large empty ascender/descender space."""
    if tracking:
        text = (" " * 0).join(text)
    font = ImageFont.truetype(font_path, size)
    pad = size * 2
    canvas = Image.new("RGBA", (round(size * len(text) * 1.6 + pad * 2), round(size * 4)), (0, 0, 0, 0))
    d = ImageDraw.Draw(canvas)
    kwargs = {"direction": "rtl", "language": "ur"} if rtl else {}
    d.text((canvas.width / 2, canvas.height / 2), text, font=font, fill=fill, anchor="mm", **kwargs)
    return canvas.crop(canvas.getbbox())


def paste_scaled(canvas: Image.Image, art: Image.Image, *, center_x: float, center_y: float, width: float) -> tuple[float, float]:
    """Scales `art` to `width` and centres it at (center_x, center_y). Returns its height and top."""
    scale = width / art.width
    art = art.resize((max(1, round(art.width * scale)), max(1, round(art.height * scale))), Image.LANCZOS)
    left = round(center_x - art.width / 2)
    top = round(center_y - art.height / 2)
    canvas.alpha_composite(art, (left, top))
    return art.height, top


def draw_mark(canvas: Image.Image, *, box: tuple[int, int, int, int], with_border: bool, with_wordmark: bool) -> None:
    """Draws the ربانی lockup inside `box` (l, t, r, b)."""
    left, top, right, bottom = box
    w, h = right - left, bottom - top
    d = ImageDraw.Draw(canvas, "RGBA")

    if with_border:
        d.rounded_rectangle(box, radius=round(w * 0.28), outline=GOLD_LIGHT + (120,), width=max(1, round(w * 0.007)))

    cx = left + w / 2
    urdu = render_text("ربانی", NASTALIQ, round(h * 0.5), GOLD_LIGHT, rtl=True)

    if not with_wordmark:
        paste_scaled(canvas, urdu, center_x=cx, center_y=top + h * 0.5, width=w * 0.60)
        return

    urdu_w = w * 0.50
    urdu_h, urdu_top = paste_scaled(canvas, urdu, center_x=cx, center_y=top + h * 0.42, width=urdu_w)

    rule_y = urdu_top + urdu_h + h * 0.085
    rule_w = w * 0.23
    d.line((cx - rule_w / 2, rule_y, cx + rule_w / 2, rule_y), fill=GOLD + (200,), width=max(1, round(h * 0.007)))

    label = render_text("A C T I V I T I E S", FIGTREE, round(h * 0.09), GOLD_LIGHT)
    paste_scaled(canvas, label, center_x=cx, center_y=rule_y + h * 0.085, width=w * 0.44)


def app_icon(size: int = 1024) -> Image.Image:
    icon = linear_gradient(size, MAROON, MAROON_DARK).convert("RGBA")
    icon.alpha_composite(jali_overlay(size, round(size * 0.20), 0.22))
    pad = round(size * 0.105)
    draw_mark(icon, box=(pad, pad, size - pad, size - pad), with_border=True, with_wordmark=True)
    return icon


def adaptive_foreground(size: int = 1024) -> Image.Image:
    """Android adaptive foreground: art confined to the central 66% safe zone."""
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    pad = round(size * 0.27)
    draw_mark(layer, box=(pad, pad, size - pad, size - pad), with_border=False, with_wordmark=False)
    return layer


def adaptive_background(size: int = 1024) -> Image.Image:
    bg = linear_gradient(size, MAROON, MAROON_DARK).convert("RGBA")
    bg.alpha_composite(jali_overlay(size, round(size * 0.20), 0.18))
    return bg


def monochrome(size: int = 1024) -> Image.Image:
    """Themed-icon layer: white silhouette on transparent, safe-zone confined."""
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    urdu = ImageFont.truetype(NASTALIQ, round(size * 0.24))
    d.text((size / 2, size / 2), "ربانی", font=urdu, fill=(255, 255, 255, 255), anchor="mm", direction="rtl", language="ur")
    return layer


def splash_mark(size: int = 900) -> Image.Image:
    """Transparent centre mark drawn over the native splash background colour."""
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    plate = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(plate).rounded_rectangle(
        (0, 0, size - 1, size - 1), radius=round(size * 0.29), fill=IVORY + (13,)
    )
    layer.alpha_composite(plate)
    draw_mark(layer, box=(0, 0, size, size), with_border=True, with_wordmark=True)
    return layer


def notification_icon(size: int = 192) -> Image.Image:
    """Android status-bar icon: white-on-transparent silhouette (required by Android)."""
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    urdu = ImageFont.truetype(NASTALIQ, round(size * 0.42))
    d.text((size / 2, size / 2), "ربانی", font=urdu, fill=(255, 255, 255, 255), anchor="mm", direction="rtl", language="ur")
    alpha = layer.split()[3].filter(ImageFilter.MaxFilter(3))
    layer.putalpha(alpha)
    return layer


def jali_light_tile(size: int = 512) -> Image.Image:
    """The Jali pattern inverted to white-on-transparent.

    React Native has no `filter: invert()`, so the light variant the design layers
    over the maroon gradient is baked into its own asset instead.
    """
    tex = Image.open(JALI).convert("L").resize((size, size), Image.LANCZOS)
    alpha = Image.eval(tex, lambda v: 255 - v)
    layer = Image.new("RGBA", (size, size), (255, 255, 255, 0))
    layer.putalpha(alpha)
    return layer


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    jali_light_tile().save(os.path.join(OUT, "jali-light.png"))
    icon = app_icon()
    icon.convert("RGB").save(os.path.join(OUT, "icon.png"))
    adaptive_foreground().save(os.path.join(OUT, "android-icon-foreground.png"))
    adaptive_background().convert("RGB").save(os.path.join(OUT, "android-icon-background.png"))
    monochrome().save(os.path.join(OUT, "android-icon-monochrome.png"))
    splash_mark().save(os.path.join(OUT, "splash-icon.png"))
    notification_icon().save(os.path.join(OUT, "notification-icon.png"))

    fav = icon.resize((256, 256), Image.LANCZOS)
    fav.putalpha(rounded_mask(256, 58))
    fav.save(os.path.join(OUT, "favicon.png"))
    print("Brand assets written to", OUT)


if __name__ == "__main__":
    main()
