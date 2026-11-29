"""Ảnh nổi bật 1024x500 cho Google Play (3 tiếng) và icon 512x512.

Chạy:  python docs/store/make-feature-graphic.py
Icon vẽ lại bằng hàm của code/web/make-icons.py để khớp app. Chữ dùng font Segoe UI của
Windows (máy dựng ảnh); máy khác thiếu font thì đổi đường dẫn FONT.
"""

import importlib.util
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

GOC = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("mi", GOC.parent.parent / "code" / "web" / "make-icons.py")
mi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mi)  # type: ignore[union-attr]

FONT_BOLD = "C:/Windows/Fonts/segoeuib.ttf"
FONT = "C:/Windows/Fonts/segoeui.ttf"
NEN = (243, 246, 252)
CHU = (24, 32, 58)
MO = (85, 96, 122)

TEXT = {
    "vi": ("Nhật ký cuộc sống", "Thời gian · Tiền bạc · Ngày đáng nhớ", "Gõ một câu, Mira ghi đúng chỗ."),
    "en": ("Your life journal", "Time · Money · Days worth remembering", "Type one sentence. Mira files it."),
    "id": ("Jurnal hidupmu", "Waktu · Uang · Hari yang berkesan", "Ketik satu kalimat, Mira yang menyusun."),
}


def bo_goc(img: Image.Image, r: int) -> Image.Image:
    m = Image.new("L", img.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, img.size[0] - 1, img.size[1] - 1), r, fill=255)
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.paste(img, (0, 0), m)
    return out


def main() -> None:
    icon = mi.ve_icon()
    icon.resize((512, 512), Image.LANCZOS).save(GOC / "icon-512.png")

    for lang, (h1, h2, h3) in TEXT.items():
        img = Image.new("RGB", (1024, 500), NEN)
        d = ImageDraw.Draw(img)
        ic = bo_goc(icon.resize((220, 220), Image.LANCZOS).convert("RGBA"), 48)
        img.paste(ic, (90, 140), ic)
        x = 360
        d.text((x, 120), "Mira", font=ImageFont.truetype(FONT_BOLD, 84), fill=mi.NEN)
        d.text((x, 225), h1, font=ImageFont.truetype(FONT_BOLD, 46), fill=CHU)
        d.text((x, 295), h2, font=ImageFont.truetype(FONT, 28), fill=MO)
        d.text((x, 340), h3, font=ImageFont.truetype(FONT, 28), fill=MO)
        img.save(GOC / f"feature-graphic-{lang}.png")
    print("ok")


if __name__ == "__main__":
    main()
