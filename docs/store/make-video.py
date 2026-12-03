"""Video giới thiệu Mira cho Google Play (en, id, vi).

Chạy:  python docs/store/make-video.py            # cả ba tiếng, bản 45s của Founder
       python docs/store/make-video.py 30         # thêm bản 30s bám khuyến nghị của Google

Đọc ảnh UI thật trong `screenshots/<lang>/`, không sửa gì trong đó. Ghi ra `video/`.

VÌ SAO DỰNG BẰNG ẢNH UI THẬT
Google khuyến nghị ít nhất 80% video là trải nghiệm thật trong app, và hiện giao diện thật
trong 10 giây đầu. Dựng từ chính bộ ảnh đã dùng cho store nên giọng hình khớp nhau, và
không có cảnh nào là giao diện giả.

VÌ SAO KHÔNG CÓ TIẾNG
Play tự chạy video ở chế độ TẮT TIẾNG (tối đa 30 giây đầu). Mọi thông tin phải nằm ở chữ
trên hình. Thêm nhạc cũng được, nhưng phần lớn người xem sẽ không nghe thấy.

Màu, font và cách thu ảnh UI lấy nguyên từ make-screenshots.py để hai bộ đứng cạnh nhau
không lệch.
"""

import subprocess
import sys
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

GOC = Path(__file__).resolve().parent
NGUON = GOC / "screenshots"
RA = GOC / "video"

FONT_BOLD = "C:/Windows/Fonts/segoeuib.ttf"
FONT = "C:/Windows/Fonts/segoeui.ttf"

W, H = 1080, 1920
FPS = 25
NEN = (228, 233, 246)
CHU = (24, 32, 58)
MO = (85, 96, 122)
TIM = (124, 106, 232)      # màu nhấn của app, dùng cho chữ MIRA
LE = 76
ANH_RONG = 820             # hẹp hơn bộ ảnh store (880) vì video cần chỗ cho chữ ở trên

# Lời trên video. `en` là nguyên văn Founder viết; `id` và `vi` theo đúng giọng đã dùng
# trong make-screenshots.py và trong từ điển app (Hidup, manis, gula, garam, benih).
# Lời kêu gọi ở màn kết (3/12/2026, Founder yêu cầu). Giống nhau cả ba tiếng vì đó là tên
# nền tảng và một địa chỉ web.
#
# CỐ Ý KHÔNG DÙNG ĐỘNG TỪ MỆNH LỆNH. Google cấm "Download now", "Install now", "Play now",
# "Try now" trong video store listing. Viết "Android - Google Play" thì vừa nói đủ nơi tải,
# vừa không chạm vào luật đó, nên một bản video dùng được cả Play lẫn Google Ads.
#
# iPhone chưa có app, nên trỏ thẳng sang bản web.
CTA = ("Android — Google Play", "iPhone — mira.joybit.one")

LOI = {
    "en": {
        1: "Where does\nyour life go?",
        2: "Your time.\nYour money.\nYour moments.",
        3: "Just write what happens.",
        4: "See your life more clearly.",
        5: "Every day leaves something behind.",
        6: "Make sense of your life.",
    },
    "id": {
        1: "Ke mana\nhidupmu pergi?",
        2: "Waktumu.\nUangmu.\nMomenmu.",
        3: "Tulis saja apa yang terjadi.",
        4: "Lihat hidupmu lebih jelas.",
        5: "Tiap hari meninggalkan sesuatu.",
        6: "Pahami hidupmu.",
    },
    "vi": {
        1: "Đời bạn\ntrôi về đâu?",
        2: "Thời gian.\nTiền bạc.\nKhoảnh khắc.",
        3: "Cứ viết ra điều đang xảy ra.",
        4: "Nhìn cuộc sống rõ hơn.",
        5: "Mỗi ngày đều để lại một thứ gì.",
        6: "Hiểu cuộc đời mình.",
    },
}

# (số hiệu lời, giây, danh sách ảnh UI) — ảnh rỗng nghĩa là cảnh chỉ có chữ.
# Bản 45s: đúng kịch bản Founder gửi 2/12/2026.
KICH_BAN_45 = [
    (1, 5.0, []),
    (2, 5.0, []),
    (3, 8.0, ["1-hom-nay"]),
    (4, 9.0, ["2-thoi-gian", "3-tai-chinh"]),
    (5, 8.0, ["4-hu"]),
    (6, 10.0, ["5-muc-tieu", "6-nhin-lai"]),
]
# Bản 30s: giao diện thật ngay giây đầu, và trọn vẹn trong 30 giây tự chạy của Play.
KICH_BAN_30 = [
    (3, 6.0, ["1-hom-nay"]),
    (4, 7.0, ["2-thoi-gian", "3-tai-chinh"]),
    (5, 5.0, ["4-hu"]),
    (2, 3.0, []),
    # Cảnh kết dài 9 giây chứ không 6: màn logo phải đủ chỗ cho tên, tagline VÀ hai dòng
    # CTA. Nhồi bốn khối chữ vào 2,7 giây thì dòng địa chỉ web chưa kịp đọc đã tắt.
    (6, 9.0, ["6-nhin-lai"]),
]


def diu(x: float) -> float:
    """Ease-out cubic: vào nhanh, dừng êm. Giữ chuyển động khỏi giật ở hai đầu."""
    x = min(max(x, 0.0), 1.0)
    return 1 - (1 - x) ** 3


def xuong_dong(d: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, rong: int) -> list[str]:
    """Cắt dòng theo bề ngang thật của chữ, không đếm ký tự. Tôn trọng \n có sẵn."""
    ra: list[str] = []
    for khuc in text.split("\n"):
        cau = ""
        for tu in khuc.split():
            thu = f"{cau} {tu}".strip()
            if d.textlength(thu, font=font) <= rong or not cau:
                cau = thu
            else:
                ra.append(cau)
                cau = tu
        ra.append(cau)
    return ra


def bo_goc(img: Image.Image, r: int) -> Image.Image:
    m = Image.new("L", img.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, img.size[0] - 1, img.size[1] - 1), r, fill=255)
    out = img.convert("RGBA")
    out.putalpha(m)
    return out


def tron(a: tuple[int, int, int], b: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))  # type: ignore[return-value]


# Nhớ lại ảnh đã thu: mỗi video có hơn một nghìn khung hình, resize lại từng khung thì
# mất hàng phút cho một việc cho ra đúng một kết quả.
@lru_cache(maxsize=32)
def nap_anh(lang: str, ten: str) -> Image.Image:
    goc = Image.open(NGUON / lang / f"{ten}.png").convert("RGB")
    cao = round(goc.height * ANH_RONG / goc.width)
    return bo_goc(goc.resize((ANH_RONG, cao), Image.LANCZOS), 36)


def canh_chu(lang: str, so: int, tt: float, dur: float) -> Image.Image:
    """Cảnh chỉ có chữ. Mỗi dòng hiện lần lượt, trượt lên một chút rồi dừng."""
    img = Image.new("RGB", (W, H), NEN)
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype(FONT_BOLD, 86)
    dong = xuong_dong(d, LOI[lang][so], f, W - 2 * LE)
    cao_dong = 118
    y0 = (H - len(dong) * cao_dong) // 2
    for i, dg in enumerate(dong):
        # Dòng sau vào sau dòng trước 0.35s; mỗi dòng mất 0.7s để vào.
        p = diu((tt - 0.25 - i * 0.35) / 0.7)
        if p <= 0:
            continue
        mau = tron(NEN, CHU, p)
        y = y0 + i * cao_dong + round((1 - p) * 34)
        d.text((LE, y), dg, font=f, fill=mau)
    return img


def canh_ui(lang: str, so: int, tt: float, dur: float, tens: list[str], ket: bool) -> Image.Image:
    """Cảnh có giao diện thật: headline ở trên, ảnh UI neo đáy.

    Nhiều ảnh thì chia đều thời lượng và chuyển giữa chúng bằng crossfade. Cảnh kết (`ket`)
    dành 45% cuối cho logo và tên.
    """
    img = Image.new("RGB", (W, H), NEN)
    d = ImageDraw.Draw(img)

    phan_ui = dur * 0.55 if ket else dur
    if ket and tt >= phan_ui:
        return canh_logo(lang, tt - phan_ui, dur - phan_ui)

    # Headline: vào trong 0.7s đầu của cảnh.
    f = ImageFont.truetype(FONT_BOLD, 64)
    dong = xuong_dong(d, LOI[lang][so], f, W - 2 * LE)
    p = diu(tt / 0.7)
    for i, dg in enumerate(dong):
        d.text((LE, 150 + i * 86 + round((1 - p) * 22)), dg, font=f, fill=tron(NEN, CHU, p))

    # Ảnh UI: chọn ảnh theo thời điểm, crossfade 0.5s giữa hai ảnh liên tiếp.
    moi = phan_ui / len(tens)
    k = min(int(tt / moi), len(tens) - 1)
    anh = nap_anh(lang, tens[k])
    if k + 1 < len(tens):
        con = moi * (k + 1) - tt
        if con < 0.5:
            sau = nap_anh(lang, tens[k + 1])
            anh = Image.blend(anh, sau, diu(1 - con / 0.5))

    # Ảnh neo ĐÁY và trôi lên chậm 26px suốt cảnh (Ken Burns nhẹ), đủ để hình không đứng
    # chết. Trôi lên chứ không xuống: xuống thì đáy ảnh tràn khỏi khung và cắt mất thanh
    # điều hướng của app — trông y như một lỗi dựng chứ không phải dụng ý.
    troi = round(26 * diu(tt / dur))
    vao = round((1 - diu(tt / 0.9)) * 70)
    top = H - anh.height - troi + vao
    lop = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    lop.paste(anh, ((W - anh.width) // 2, top), anh)
    if tt < 0.9:
        a = lop.getchannel("A").point(lambda v: round(v * diu(tt / 0.9)))
        lop.putalpha(a)
    img = Image.alpha_composite(img.convert("RGBA"), lop).convert("RGB")
    return img


def canh_logo(lang: str, tt: float, dur: float) -> Image.Image:
    """Màn kết: biểu tượng, chữ MIRA, rồi một dòng tagline."""
    img = Image.new("RGB", (W, H), NEN)
    d = ImageDraw.Draw(img)

    p = diu(tt / 0.8)
    co_icon = round(200 * (0.88 + 0.12 * p))
    icon = bo_goc(Image.open(GOC / "icon-512.png").convert("RGB").resize((co_icon, co_icon), Image.LANCZOS), round(co_icon * 0.22))
    a = icon.getchannel("A").point(lambda v: round(v * p))
    icon.putalpha(a)
    y_icon = H // 2 - 290
    lop = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    lop.paste(icon, ((W - co_icon) // 2, y_icon), icon)
    img = Image.alpha_composite(img.convert("RGBA"), lop).convert("RGB")
    d = ImageDraw.Draw(img)

    f_ten = ImageFont.truetype(FONT_BOLD, 124)
    p2 = diu((tt - 0.4) / 0.8)
    if p2 > 0:
        w = d.textlength("MIRA", font=f_ten)
        d.text(((W - w) / 2, y_icon + co_icon + 56 + round((1 - p2) * 20)), "MIRA", font=f_ten, fill=tron(NEN, TIM, p2))

    f_tag = ImageFont.truetype(FONT, 58)
    p3 = diu((tt - 1.0) / 0.9)
    y_tag = y_icon + co_icon + 230
    if p3 > 0:
        for i, dg in enumerate(xuong_dong(d, LOI[lang][6], f_tag, W - 2 * LE)):
            w = d.textlength(dg, font=f_tag)
            d.text(((W - w) / 2, y_tag + i * 76 + round((1 - p3) * 16)), dg, font=f_tag, fill=tron(NEN, MO, p3))

    # Hai dòng CTA, vào sau tagline. Dòng Android đậm hơn vì đó là nơi tải chính; dòng
    # iPhone nhạt hơn một bậc nhưng vẫn đọc rõ.
    f_cta = ImageFont.truetype(FONT_BOLD, 46)
    p4 = diu((tt - 1.7) / 0.9)
    if p4 > 0:
        y_cta = y_tag + 190
        for i, dg in enumerate(CTA):
            w = d.textlength(dg, font=f_cta)
            mau = tron(NEN, TIM if i == 0 else CHU, p4)
            d.text(((W - w) / 2, y_cta + i * 68 + round((1 - p4) * 14)), dg, font=f_cta, fill=mau)
    return img


def ve_canh(lang: str, canh: tuple[int, float, list[str]], tt: float, ket: bool) -> Image.Image:
    so, dur, tens = canh
    if not tens:
        return canh_chu(lang, so, tt, dur)
    return canh_ui(lang, so, tt, dur, tens, ket)


CF = 0.45  # crossfade giữa hai cảnh, giây


def khung(lang: str, kb: list[tuple[int, float, list[str]]], t: float) -> Image.Image:
    """Một khung hình tại giây `t` của cả video, đã trộn chuyển cảnh."""
    moc = 0.0
    for i, canh in enumerate(kb):
        if t < moc + canh[1] or i == len(kb) - 1:
            tt = t - moc
            ket = canh[0] == 6
            img = ve_canh(lang, canh, tt, ket)
            if i > 0 and tt < CF:
                truoc = kb[i - 1]
                cu = ve_canh(lang, truoc, truoc[1] + tt, truoc[0] == 6)
                img = Image.blend(cu, img, diu(tt / CF))
            return img
        moc += canh[1]
    raise AssertionError("không tới được")


def dung(lang: str, kb: list[tuple[int, float, list[str]]], ten_ra: Path) -> None:
    tong = sum(c[1] for c in kb)
    n = round(tong * FPS)
    ten_ra.parent.mkdir(parents=True, exist_ok=True)
    p = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error",
         "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
         "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "medium",
         "-movflags", "+faststart", str(ten_ra)],
        stdin=subprocess.PIPE,
    )
    assert p.stdin is not None
    for k in range(n):
        p.stdin.write(khung(lang, kb, k / FPS).tobytes())
    p.stdin.close()
    if p.wait() != 0:
        raise SystemExit(f"ffmpeg hong khi dung {ten_ra.name}")
    ghep_nhac(ten_ra, tong)
    print(f"  {ten_ra.name}  {tong:.0f}s  {ten_ra.stat().st_size / 1e6:.1f} MB"
          f"{'' if co_nhac(tong) else '  (CHUA CO NHAC)'}")


def co_nhac(tong: float) -> Path | None:
    """Bản nhạc đúng thời lượng này, nếu đã sinh bằng make-music.py."""
    f = RA / f"music-{tong:g}s.wav"
    return f if f.exists() else None


def ghep_nhac(ten_ra: Path, tong: float) -> None:
    """Trộn nhạc vào video đã dựng. Không có file nhạc thì để im, video vẫn dùng được.

    Play tự chạy video TẮT TIẾNG, nên nhạc chỉ dành cho người bấm vào nghe. Vì vậy không
    bao giờ để nội dung của video phụ thuộc vào tiếng."""
    nhac = co_nhac(tong)
    if nhac is None:
        return
    tam = ten_ra.with_suffix(".tam.mp4")
    r = subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(ten_ra), "-i", str(nhac),
         "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest",
         "-movflags", "+faststart", str(tam)],
    )
    if r.returncode != 0:
        tam.unlink(missing_ok=True)
        raise SystemExit(f"ffmpeg hong khi ghep nhac vao {ten_ra.name}")
    tam.replace(ten_ra)


def main() -> None:
    ban = sys.argv[1:] or ["45"]
    for lang in ("en", "id", "vi"):
        print(lang + ":")
        if "45" in ban:
            dung(lang, KICH_BAN_45, RA / f"mira-45s-{lang}.mp4")
        if "30" in ban:
            dung(lang, KICH_BAN_30, RA / f"mira-30s-{lang}.mp4")


if __name__ == "__main__":
    main()
