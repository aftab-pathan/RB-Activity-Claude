"""Generates the placeholder content assets that ship inside the app bundle:

  * assets/pdf/shijra-<lang>.pdf   — Shijra Sharif documents (placeholder text;
                                     the markaz supplies the real files before release)
  * assets/kalam/*.png             — image-based Kalam lyric sheets used to
                                     exercise the "Image" reading mode

Run: python3 tools/generate-content-assets.py
"""
from __future__ import annotations

import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT_DIR = os.path.join(ROOT, "node_modules/@expo-google-fonts")
PDF_OUT = os.path.join(ROOT, "assets", "pdf")
KALAM_OUT = os.path.join(ROOT, "assets", "kalam")
JALI = os.path.join(ROOT, "assets", "images", "jali.jpeg")

MAROON = (110, 31, 47)
MAROON_DARK = (74, 20, 32)
GOLD = (198, 161, 91)
INK = (38, 38, 38)
MUTED = (119, 113, 106)
PAPER = (252, 250, 245)

W, H = 1000, 1414  # ~A4 at 120dpi: legible on phones, small enough to bundle.

FACES = {
    "ur": (f"{FONT_DIR}/noto-nastaliq-urdu/600SemiBold/NotoNastaliqUrdu_600SemiBold.ttf", True),
    "gu": (f"{FONT_DIR}/noto-sans-gujarati/600SemiBold/NotoSansGujarati_600SemiBold.ttf", False),
    "hi": (f"{FONT_DIR}/noto-sans-devanagari/600SemiBold/NotoSansDevanagari_600SemiBold.ttf", False),
    "en": (f"{FONT_DIR}/cormorant-garamond/600SemiBold/CormorantGaramond_600SemiBold.ttf", False),
}
BODY_FACE = f"{FONT_DIR}/figtree/400Regular/Figtree_400Regular.ttf"

DOCS = {
    "gu": ("શજરા શરીફ", "Shijra Sharif · Gujarati", 6),
    "hi": ("शजरा शरीफ", "Shijra Sharif · Hindi", 6),
    "ur": ("شجرہ شریف", "Shijra Sharif · Urdu", 8),
    "en": ("Shijra Sharif", "Shijra Sharif · English", 5),
}


def jali_tile(size: int, opacity: float) -> Image.Image:
    tex = Image.open(JALI).convert("L").resize((size, size), Image.LANCZOS)
    sheet = Image.new("L", (W, H))
    for y in range(0, H, size):
        for x in range(0, W, size):
            sheet.paste(tex, (x, y))
    layer = Image.new("RGB", (W, H), MAROON_DARK)
    layer.putalpha(sheet.point(lambda v: round((255 - v) * opacity)))
    return layer


def rtl_kwargs(rtl: bool) -> dict:
    return {"direction": "rtl", "language": "ur"} if rtl else {}


def title_page(lang: str) -> Image.Image:
    native, subtitle, _ = DOCS[lang]
    face_path, rtl = FACES[lang]
    page = Image.new("RGBA", (W, H), PAPER)
    page.alpha_composite(jali_tile(300, 0.10))
    d = ImageDraw.Draw(page)

    d.rounded_rectangle((64, 64, W - 64, H - 64), radius=28, outline=GOLD + (150,), width=3)
    d.rounded_rectangle((88, 88, W - 88, H - 88), radius=20, outline=GOLD + (80,), width=1)

    title = ImageFont.truetype(face_path, 108 if rtl else 92)
    d.text((W / 2, H * 0.36), native, font=title, fill=MAROON_DARK, anchor="mm", **rtl_kwargs(rtl))

    d.line((W / 2 - 90, H * 0.47, W / 2 + 90, H * 0.47), fill=GOLD, width=3)
    d.regular_polygon((W / 2, H * 0.47, 9), n_sides=4, rotation=45, fill=GOLD)

    sub = ImageFont.truetype(BODY_FACE, 30)
    d.text((W / 2, H * 0.53), subtitle, font=sub, fill=MUTED, anchor="mm")
    d.text(
        (W / 2, H * 0.58),
        "The chain of the Rabbani Silsila",
        font=ImageFont.truetype(BODY_FACE, 26),
        fill=MUTED,
        anchor="mm",
    )

    note = ImageFont.truetype(BODY_FACE, 22)
    d.text(
        (W / 2, H - 140),
        "Placeholder document — replace with the file supplied by the markaz",
        font=note,
        fill=(150, 143, 134),
        anchor="mm",
    )
    return page.convert("RGB")


def body_page(lang: str, index: int, total: int) -> Image.Image:
    face_path, rtl = FACES[lang]
    page = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(page)

    d.line((80, 120, W - 80, 120), fill=GOLD, width=2)
    heading = ImageFont.truetype(face_path, 54 if rtl else 44)
    native, _, _ = DOCS[lang]
    anchor_x = W - 96 if rtl else 96
    d.text((anchor_x, 78), native, font=heading, fill=MAROON, anchor=("rm" if rtl else "lm"), **rtl_kwargs(rtl))

    line_font = ImageFont.truetype(face_path, 40 if rtl else 34)
    y = 220
    step = 108 if rtl else 78
    for row in range(1, 13):
        text = f"{'۔' if rtl else '·'} " + ("سلسلہ ربانی" if rtl else "Silsila Rabbani")
        d.text(
            (anchor_x, y),
            f"{text}  {(index - 1) * 12 + row}",
            font=line_font,
            fill=INK,
            anchor=("rm" if rtl else "lm"),
            **rtl_kwargs(rtl),
        )
        d.line((80, y + step * 0.42, W - 80, y + step * 0.42), fill=(230, 224, 213), width=1)
        y += step
        if y > H - 220:
            break

    footer = ImageFont.truetype(BODY_FACE, 22)
    d.text((W / 2, H - 90), f"{index} / {total}", font=footer, fill=MUTED, anchor="mm")
    return page


def build_pdf(lang: str) -> None:
    _, _, pages = DOCS[lang]
    sheets = [title_page(lang)] + [body_page(lang, i, pages) for i in range(2, pages + 1)]
    out = os.path.join(PDF_OUT, f"shijra-{lang}.pdf")
    sheets[0].save(out, save_all=True, append_images=sheets[1:], resolution=120.0)
    print("wrote", out, f"({os.path.getsize(out) // 1024} KB, {pages} pages)")


KALAM_IMAGE_TEXT = "یا نبی سلام علیکم\nیا رسول سلام علیکم\nیا حبیب سلام علیکم\nصلوات اللہ علیکم"


def kalam_image(name: str, text: str, face_path: str, rtl: bool) -> None:
    w, h = 900, 1320
    page = Image.new("RGBA", (w, h), PAPER)
    tex = Image.open(JALI).convert("L").resize((260, 260), Image.LANCZOS)
    sheet = Image.new("L", (w, h))
    for y in range(0, h, 260):
        for x in range(0, w, 260):
            sheet.paste(tex, (x, y))
    overlay = Image.new("RGB", (w, h), MAROON_DARK)
    overlay.putalpha(sheet.point(lambda v: round((255 - v) * 0.07)))
    page.alpha_composite(overlay)

    d = ImageDraw.Draw(page)
    d.rounded_rectangle((40, 40, w - 40, h - 40), radius=24, outline=GOLD + (140,), width=2)

    font = ImageFont.truetype(face_path, 62)
    lines = text.split("\n")
    y = h / 2 - (len(lines) - 1) * 82
    for line in lines:
        d.text((w / 2, y), line, font=font, fill=INK, anchor="mm", **rtl_kwargs(rtl))
        y += 164

    page.convert("RGB").save(os.path.join(KALAM_OUT, name), optimize=True)
    print("wrote", os.path.join(KALAM_OUT, name))


def main() -> None:
    os.makedirs(PDF_OUT, exist_ok=True)
    os.makedirs(KALAM_OUT, exist_ok=True)
    for lang in DOCS:
        build_pdf(lang)
    kalam_image("ya-nabi-salam-ur.png", KALAM_IMAGE_TEXT, FACES["ur"][0], True)
    kalam_image(
        "balaghal-ula-ur.png",
        "بلغ العلی بکمالہ\nکشف الدجی بجمالہ\nحسنت جمیع خصالہ\nصلوا علیہ و آلہ",
        FACES["ur"][0],
        True,
    )


if __name__ == "__main__":
    main()
