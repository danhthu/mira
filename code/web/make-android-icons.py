"""Sinh icon và màn chờ cho app Android (29/11/2026).

Dùng lại đúng hàm vẽ của `make-icons.py` (icon PWA), để icon trên web và trên Android là
một. Chạy sau `npx cap add android` hoặc khi đổi màu thương hiệu:

    python code/web/make-android-icons.py

- Icon thường (ic_launcher, ic_launcher_round): ảnh vuông / tròn đủ năm mật độ.
- Icon thích ứng (Android 8+): lớp nền là màu thương hiệu, lớp trước là toàn bộ icon
  thu vào 66% giữa khung 108dp, đúng vùng an toàn mà mọi kiểu bo của máy đều giữ.
- Màn chờ (splash.png): nền #f3f6fc như app, icon bo góc ở giữa.
"""

import importlib.util
from pathlib import Path

from PIL import Image, ImageDraw

GOC = Path(__file__).resolve().parent
RES = GOC / "android" / "app" / "src" / "main" / "res"

spec = importlib.util.spec_from_file_location("make_icons", GOC / "make-icons.py")
mi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mi)  # type: ignore[union-attr]

NEN_APP = (243, 246, 252)  # #f3f6fc, khớp --screen và capacitor.config.ts

# mật độ → (icon 48dp, khung thích ứng 108dp)
MAT_DO = {"mdpi": (48, 108), "hdpi": (72, 162), "xhdpi": (96, 216), "xxhdpi": (144, 324), "xxxhdpi": (192, 432)}


def tron(img: Image.Image) -> Image.Image:
    m = Image.new("L", img.size, 0)
    ImageDraw.Draw(m).ellipse((0, 0, img.size[0] - 1, img.size[1] - 1), fill=255)
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.paste(img, (0, 0), m)
    return out


def bo_goc(img: Image.Image, r: int) -> Image.Image:
    m = Image.new("L", img.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, img.size[0] - 1, img.size[1] - 1), r, fill=255)
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.paste(img, (0, 0), m)
    return out


def main() -> None:
    goc = mi.ve_icon()
    for ten, (canh, khung) in MAT_DO.items():
        thu = RES / f"mipmap-{ten}"
        thu.mkdir(parents=True, exist_ok=True)
        icon = goc.resize((canh, canh), Image.LANCZOS)
        bo_goc(icon.convert("RGBA"), canh // 5).save(thu / "ic_launcher.png")
        tron(icon.convert("RGBA")).save(thu / "ic_launcher_round.png")
        # Lớp trước của icon thích ứng: icon chiếm 66% giữa, viền trong suốt.
        lop = Image.new("RGBA", (khung, khung), (0, 0, 0, 0))
        trong = round(khung * 0.66)
        lop.paste(goc.resize((trong, trong), Image.LANCZOS), ((khung - trong) // 2, (khung - trong) // 2))
        lop.save(thu / "ic_launcher_foreground.png")

    nen = mi.NEN
    (RES / "values" / "ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
        f'    <color name="ic_launcher_background">#{nen[0]:02X}{nen[1]:02X}{nen[2]:02X}</color>\n'
        "</resources>\n",
        encoding="utf-8",
    )

    # Màn chờ: thay mọi splash.png có sẵn, giữ nguyên kích thước của từng file.
    for f in RES.glob("drawable*/splash.png"):
        w, h = Image.open(f).size
        nen_splash = Image.new("RGB", (w, h), NEN_APP)
        canh = round(min(w, h) * 0.22)
        icon = bo_goc(goc.resize((canh, canh), Image.LANCZOS).convert("RGBA"), canh // 5)
        nen_splash.paste(icon, ((w - canh) // 2, (h - canh) // 2), icon)
        nen_splash.save(f)
    print("ok")


if __name__ == "__main__":
    main()
