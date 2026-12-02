"""Ảnh chụp màn hình cho Google Play: thêm headline vào ảnh UI thật (3 tiếng).

Chạy:  python docs/store/make-screenshots.py

Đọc ảnh UI thật trong `screenshots/<lang>/`, không sửa gì trong đó. Ghi ra
`screenshots-play/<lang>/01..06.png` — đúng thứ tự cần tải lên Play.

Vì sao có file này: bộ ảnh cũ chỉ giới thiệu từng màn chức năng, người mới nhìn vào không
biết vì sao cần Mira. Headline trả lời câu đó trước khi họ phải đoán. UI vẫn là UI thật,
không dựng lại giao diện giả.

Thứ tự đặt theo một mạch: nhập tự nhiên (khác biệt lớn nhất, nên đi đầu) → thời gian → tiền
→ khoảnh khắc → thói quen → nhìn lại.

Chữ dùng font Segoe UI của Windows, như make-feature-graphic.py.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

GOC = Path(__file__).resolve().parent
NGUON = GOC / "screenshots"
RA = GOC / "screenshots-play"

FONT_BOLD = "C:/Windows/Fonts/segoeuib.ttf"
FONT = "C:/Windows/Fonts/segoeui.ttf"

W, H = 1080, 1920
NEN = (228, 233, 246)      # đậm hơn nền app, để ảnh UI nổi lên như một tấm thẻ chứ không chìm vào nền
CHU = (24, 32, 58)
MO = (85, 96, 122)
LE = 76                    # lề trái phải của chữ
ANH_RONG = 880             # bề ngang ảnh UI sau khi thu nhỏ; to hơn nữa là chữ chạm vào ảnh

# (tên file nguồn, (headline, phụ đề) theo từng tiếng)
# Headline phải nói đúng thứ đang có trên màn hình đó — không hứa thêm gì.
MAN = [
    (
        "1-hom-nay",
        {
            "vi": ("Một câu. Cả ngày của bạn.", "Gõ như nói với người quen. Mira xếp vào đúng chỗ."),
            "en": ("One sentence. Your whole day.", "Write like you talk. Mira files it in the right place."),
            "id": ("Satu kalimat. Seluruh harimu.", "Ketik seperti bercerita. Mira yang menyusunnya."),
        },
    ),
    (
        "2-thoi-gian",
        {
            "vi": ("Thời gian của bạn đi đâu?", "Công việc, gia đình, bản thân — và phần lãng phí."),
            "en": ("Where does your time go?", "Work, family, yourself — and the hours you lose."),
            "id": ("Ke mana waktumu pergi?", "Kerja, keluarga, diri sendiri — dan yang terbuang."),
        },
    ),
    (
        "3-tai-chinh",
        {
            "vi": ("Tiền của bạn đi đâu?", "Thu nhập, chi tiêu, tài sản, nợ và dòng tiền."),
            "en": ("Know where your money goes.", "Income, spending, assets, debt and cash flow."),
            "id": ("Ke mana uangmu pergi?", "Pemasukan, pengeluaran, aset, utang dan arus kas."),
        },
    ),
    (
        "4-hu",
        {
            "vi": ("Giữ lại từng khoảnh khắc.", "Đường, muối và hạt giống của mỗi ngày."),
            "en": ("Keep every moment.", "Sugar, salt and seeds from each day."),
            "id": ("Simpan setiap momen.", "Gula, garam dan benih dari tiap hari."),
        },
    ),
    (
        "5-muc-tieu",
        {
            "vi": ("Biến ý định thành thói quen.", "Mục tiêu, cột mốc và thói quen trong sáu mảng đời."),
            "en": ("Turn intentions into habits.", "Goals, milestones and habits across six areas of life."),
            "id": ("Ubah niat jadi kebiasaan.", "Tujuan, tonggak dan kebiasaan di enam bidang hidup."),
        },
    ),
    (
        "6-nhin-lai",
        {
            "vi": ("Xem cuộc sống đổi thay.", "Ba tháng cạnh nhau: giờ, tiền và hạt trong hũ."),
            "en": ("See how your life changes.", "Three months side by side: hours, money and jars."),
            "id": ("Lihat hidupmu berubah.", "Tiga bulan berdampingan: jam, uang dan isi toples."),
        },
    ),
]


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


def mot_anh(nguon: Path, h1: str, h2: str) -> Image.Image:
    img = Image.new("RGB", (W, H), NEN)
    d = ImageDraw.Draw(img)

    f1 = ImageFont.truetype(FONT_BOLD, 64)
    f2 = ImageFont.truetype(FONT, 34)
    rong = W - LE * 2

    y = 72
    for dong in xuong_dong(d, h1, f1, rong):
        d.text((LE, y), dong, font=f1, fill=CHU)
        y += 76
    y += 18
    for dong in xuong_dong(d, h2, f2, rong):
        d.text((LE, y), dong, font=f2, fill=MO)
        y += 46

    ui = Image.open(nguon).convert("RGB")
    cao = round(ui.height * ANH_RONG / ui.width)
    ui = ui.resize((ANH_RONG, cao), Image.LANCZOS)
    ui = bo_goc(ui, 40)

    x = (W - ANH_RONG) // 2
    top = H - cao  # neo đáy: thanh điều hướng dưới cùng của app chạm mép dưới ảnh
    if top < y + 40:
        raise SystemExit(f"{nguon.name}: chữ dài quá, chạm vào ảnh UI (chữ hết ở {y}, ảnh bắt đầu {top})")

    bong = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(bong).rounded_rectangle((x, top, x + ANH_RONG, H + 40), 40, fill=(24, 32, 58, 46))
    img.paste(Image.alpha_composite(img.convert("RGBA"), bong.filter(ImageFilter.GaussianBlur(18))).convert("RGB"))

    img.paste(ui, (x, top), ui)
    return img


def main() -> None:
    for lang in ("vi", "en", "id"):
        thu_muc = RA / lang
        thu_muc.mkdir(parents=True, exist_ok=True)
        for i, (ten, chu) in enumerate(MAN, start=1):
            h1, h2 = chu[lang]
            mot_anh(NGUON / lang / f"{ten}.png", h1, h2).save(thu_muc / f"{i:02d}-{ten}.png")
    # stdout của Windows là cp1252, in dấu tiếng Việt ra đây là UnicodeEncodeError
    print(f"ok - {len(MAN) * 3} files in {RA}")


if __name__ == "__main__":
    main()
