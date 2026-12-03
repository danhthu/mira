"""Ảnh cho chiến dịch App của Google Ads: 1.91:1, 1:1 và 4:5 (2 tiếng).

Chạy:  python docs/store/make-ad-images.py

Vì sao có file này: bốn chiến dịch App đang chạy với `Images 0/20`, nên chúng phủ Display
Network mà không có tấm ảnh nào — ad strength đứng ở Average. Ads không cho tạo chiến dịch
Display riêng cho mục tiêu cài app, nên đường duy nhất để Mira hiện bằng ảnh trên Display là
nạp ảnh vào chính các chiến dịch App này.

Ba tỷ lệ là ba khung Google nhận cho tài sản ảnh của chiến dịch App:
    1.91:1  1200x628   (ngang)
    1:1     1200x1200  (vuông)
    4:5     1200x1500  (dọc)

Đọc ảnh UI thật trong `screenshots/<lang>/`, không sửa gì trong đó. Ghi ra `ad-images/<lang>/`.
Nền, màu chữ, font và cách bo góc lấy đúng theo make-screenshots.py để ba bộ ảnh của Mira
(store, feature graphic, quảng cáo) nhìn ra cùng một nhà.

Chữ dùng font Segoe UI của Windows; máy khác thiếu font thì đổi FONT_BOLD / FONT.
"""

import importlib.util
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

GOC = Path(__file__).resolve().parent
NGUON = GOC / "screenshots"
RA = GOC / "ad-images"

spec = importlib.util.spec_from_file_location("mi", GOC.parent.parent / "code" / "web" / "make-icons.py")
mi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mi)  # type: ignore[union-attr]

FONT_BOLD = "C:/Windows/Fonts/segoeuib.ttf"
FONT = "C:/Windows/Fonts/segoeui.ttf"

NEN = (228, 233, 246)
CHU = (24, 32, 58)
MO = (85, 96, 122)

# Màn hình dùng làm hình: màn nhập câu — khác biệt lớn nhất của Mira.
MAN = "1-hom-nay"

# Dải màn hình bắt đầu từ đây: ngay dưới thẻ chỉ số, nơi nhãn tiếng Indo đang chồng chữ.
BAT_DAU = 720

CHU_QC = {
    "en": ("One sentence. Your whole day.", "Time, money and moments — Mira files them for you."),
    "id": ("Satu kalimat. Seluruh harimu.", "Waktu, uang dan momen — Mira yang menyusunnya."),
}


def xuong_dong(d: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, rong: int) -> list[str]:
    """Cắt dòng theo bề ngang thật của chữ, không đếm ký tự."""
    dong: list[str] = []
    cau = ""
    for tu in text.split():
        thu = f"{cau} {tu}".strip()
        if d.textlength(thu, font=font) <= rong or not cau:
            cau = thu
        else:
            dong.append(cau)
            cau = tu
    if cau:
        dong.append(cau)
    return dong


def bo_goc(img: Image.Image, r: int) -> Image.Image:
    m = Image.new("L", img.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, img.size[0] - 1, img.size[1] - 1), r, fill=255)
    out = img.convert("RGBA")
    out.putalpha(m)
    return out


def cat_vung(img: Image.Image, ui_w: int, ui_h: int, bat_dau: int = BAT_DAU) -> Image.Image:
    """Cắt một dải ngang của ảnh UI, đúng tỷ lệ khung sẽ dán vào.

    Cắt thay vì thu nhỏ cả màn hình, vì thu nhỏ 1080x1920 xuống vừa khung quảng cáo thì
    chữ trong app nhỏ tới mức không đọc nổi.

    Bắt đầu từ `bat_dau` chứ không từ đỉnh màn hình: phần dưới là ô nhập và các gợi ý —
    đúng thứ headline đang hứa ("một câu"). Bỏ luôn thẻ chỉ số ở trên, nơi nhãn tiếng Indo
    đang chồng chữ (lỗi đã ghi nhận, chưa vá); không đưa lỗi đó lên quảng cáo trả tiền.
    """
    cao = round(img.width * ui_h / ui_w)
    if bat_dau + cao > img.height:
        raise SystemExit(
            f"khung {ui_w}x{ui_h} cần dải cao {cao}px từ y={bat_dau}, "
            f"vượt quá ảnh UI cao {img.height}px — giảm chiều cao khung"
        )
    return img.crop((0, bat_dau, img.width, bat_dau + cao))


def dat_ui(nen: Image.Image, ui: Image.Image, x: int, top: int, r: int = 36) -> None:
    """Dán ảnh UI kèm bóng đổ, neo sao cho mép dưới chạm đáy khung."""
    W, H = nen.size
    bong = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(bong).rounded_rectangle((x, top, x + ui.width, H + r), r, fill=(24, 32, 58, 46))
    nen.paste(Image.alpha_composite(nen.convert("RGBA"), bong.filter(ImageFilter.GaussianBlur(16))).convert("RGB"))
    nen.paste(ui, (x, top), ui)


def ve_chu(img: Image.Image, x: int, y: int, h1: str, h2: str, rong: int, co1: int, co2: int) -> int:
    d = ImageDraw.Draw(img)
    f1 = ImageFont.truetype(FONT_BOLD, co1)
    f2 = ImageFont.truetype(FONT, co2)
    for dong in xuong_dong(d, h1, f1, rong):
        d.text((x, y), dong, font=f1, fill=CHU)
        y += round(co1 * 1.22)
    y += round(co1 * 0.28)
    for dong in xuong_dong(d, h2, f2, rong):
        d.text((x, y), dong, font=f2, fill=MO)
        y += round(co2 * 1.36)
    return y


def nhan(img: Image.Image, icon: Image.Image, x: int, y: int, co_icon: int, co_chu: int) -> None:
    ic = bo_goc(icon.resize((co_icon, co_icon), Image.LANCZOS).convert("RGBA"), round(co_icon * 0.22))
    img.paste(ic, (x, y), ic)
    ImageDraw.Draw(img).text(
        (x + co_icon + 28, y + round(co_icon * 0.08)),
        "Mira",
        font=ImageFont.truetype(FONT_BOLD, co_chu),
        fill=mi.NEN,
    )


def ngang(ui_goc: Image.Image, icon: Image.Image, h1: str, h2: str) -> Image.Image:
    """1200x628 — chữ bên trái, một dải màn hình bên phải."""
    W, H = 1200, 628
    img = Image.new("RGB", (W, H), NEN)

    ui_w, ui_h = 450, 500
    ui = cat_vung(ui_goc, ui_w, ui_h).resize((ui_w, ui_h), Image.LANCZOS)
    x_ui = W - ui_w - 80

    nhan(img, icon, 72, 72, 104, 62)
    het = ve_chu(img, 72, 236, h1, h2, x_ui - 72 - 48, 50, 29)
    if het > H - 40:
        raise SystemExit(f"ngang: chữ tràn khỏi khung (hết ở {het})")

    dat_ui(img, bo_goc(ui, 34), x_ui, H - ui.height)
    return img


def vuong(ui_goc: Image.Image, icon: Image.Image, h1: str, h2: str) -> Image.Image:
    """1200x1200 — chữ trên, màn hình cắt phần trên neo đáy."""
    W, H = 1200, 1200
    img = Image.new("RGB", (W, H), NEN)

    ui_w, ui_h = 680, 755
    ui = cat_vung(ui_goc, ui_w, ui_h).resize((ui_w, ui_h), Image.LANCZOS)
    top = H - ui_h

    nhan(img, icon, 80, 80, 112, 68)
    het = ve_chu(img, 80, 250, h1, h2, W - 160, 62, 35)
    if het > top - 36:
        raise SystemExit(f"vuong: chữ chạm vào ảnh UI (chữ hết ở {het}, ảnh bắt đầu {top})")

    dat_ui(img, bo_goc(ui, 34), (W - ui.width) // 2, top)
    return img


def doc(ui_goc: Image.Image, icon: Image.Image, h1: str, h2: str) -> Image.Image:
    """1200x1500 — chữ trên, màn hình cắt phần trên neo đáy, khung rộng hơn vuông."""
    W, H = 1200, 1500
    img = Image.new("RGB", (W, H), NEN)

    ui_w, ui_h = 880, 978
    ui = cat_vung(ui_goc, ui_w, ui_h).resize((ui_w, ui_h), Image.LANCZOS)
    top = H - ui_h

    nhan(img, icon, 80, 88, 120, 72)
    het = ve_chu(img, 80, 276, h1, h2, W - 160, 66, 37)
    if het > top - 40:
        raise SystemExit(f"doc: chữ chạm vào ảnh UI (chữ hết ở {het}, ảnh bắt đầu {top})")

    dat_ui(img, bo_goc(ui, 36), (W - ui.width) // 2, top)
    return img


def main() -> None:
    icon = mi.ve_icon()
    for lang, (h1, h2) in CHU_QC.items():
        thu_muc = RA / lang
        thu_muc.mkdir(parents=True, exist_ok=True)
        ui_goc = Image.open(NGUON / lang / f"{MAN}.png").convert("RGB")
        ngang(ui_goc, icon, h1, h2).save(thu_muc / "ngang-1200x628.png")
        vuong(ui_goc, icon, h1, h2).save(thu_muc / "vuong-1200x1200.png")
        doc(ui_goc, icon, h1, h2).save(thu_muc / "doc-1200x1500.png")
    # stdout của Windows là cp1252, in dấu tiếng Việt ra đây là UnicodeEncodeError
    print(f"ok - {len(CHU_QC) * 3} files in {RA}")


if __name__ == "__main__":
    main()
