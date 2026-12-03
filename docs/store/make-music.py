"""
Nhạc nền gốc cho video giới thiệu Mira — tự soạn bằng code, không dùng nhạc của ai.

Chạy: python docs/store/make-music.py <giây> <giây-logo>
Ra:   docs/store/video/music-<giây>s.wav (44.1 kHz, stereo)

VÌ SAO TỰ SOẠN CHỨ KHÔNG LẤY NHẠC CÓ SẴN
Google nói rõ: video có quảng cáo thì KHÔNG hiện trên Play. Nhạc có bản quyền của bên thứ
ba sẽ bị YouTube nhận diện và tự gắn quảng cáo, và lúc đó tắt kiếm tiền cũng không chắc gỡ
được. Nhạc sinh từ code thì không ai claim được.

KHUÔN LẤY TỪ ĐÂU
Chép từ `code/demo/music.py` của Vessel360 (PUKATO) — Founder cho phép dùng lại. Giữ nguyên
phần hoà âm, tiếng gảy dây Karplus-Strong, bass, trống mềm, tiếng dâng và chuông. Ba chỗ
đổi cho Mira:
  1. Mốc logo truyền từ ngoài vào, vì kịch bản Mira khác (logo ở giây 40,5 của bản 45s).
     Nhịp tự co giãn để mốc đó rơi đúng đầu một ô nhịp.
  2. Bỏ tiếng sóng biển. Vessel360 nói chuyện tàu cá; Mira nói chuyện một ngày của một
     người, tiếng sóng ở đây là nhầm chỗ.
  3. Mờ ra dài hơn ở cuối, vì màn kết của Mira đứng yên lâu hơn.

Hoà âm D trưởng, vòng D – Bm – G – A: sáng, yên tâm, không bi. Trống mềm, không drop.
"""
import sys
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt

SR = 44100
DUR = float(sys.argv[1]) if len(sys.argv) > 1 else 45.0
LOGO = float(sys.argv[2]) if len(sys.argv) > 2 else 40.5
# Nhịp co giãn quanh 2,7 giây/ô (~89 BPM) sao cho mốc logo rơi đúng đầu một ô nhịp. Lệch
# vài phần trăm BPM thì tai không nghe ra, còn trống rơi trật lúc hiện logo thì nghe ra ngay.
BAR = LOGO / max(round(LOGO / 2.7), 1)
BEAT = BAR / 4
N = int(SR * (DUR + 0.5))
rng = np.random.default_rng(360)
L = np.zeros(N)
R = np.zeros(N)

def hz(m):                 # số MIDI -> Hz
    return 440.0 * 2 ** ((m - 69) / 12)

def add(sig, t0, pan=0.0, gain=1.0):
    i = int(t0 * SR)
    if i >= N:
        return
    sig = sig[: N - i] * gain
    L[i:i + len(sig)] += sig * np.sqrt(0.5 * (1 - pan))
    R[i:i + len(sig)] += sig * np.sqrt(0.5 * (1 + pan))

def env(n, a, d, s, r_len):
    """ADSR theo số mẫu."""
    e = np.ones(n) * s
    a, d, r_len = int(a * SR), int(d * SR), int(r_len * SR)
    a = max(a, 1)
    e[:a] = np.linspace(0, 1, a)
    if d > 0:
        e[a:a + d] = np.linspace(1, s, len(e[a:a + d]))
    if r_len > 0:
        e[-r_len:] *= np.linspace(1, 0, len(e[-r_len:]))
    return e

def lp(x, fc, order=2):
    return sosfilt(butter(order, fc, 'low', fs=SR, output='sos'), x)

def hp(x, fc, order=2):
    return sosfilt(butter(order, fc, 'high', fs=SR, output='sos'), x)

# ---- hòa âm: D – Bm – G – A (D trưởng)
CHORDS = {
    'D':  [50, 57, 62, 66, 69],     # D3 A3 D4 F#4 A4
    'Bm': [47, 54, 59, 62, 66],
    'G':  [43, 55, 59, 62, 67],
    'A':  [45, 52, 57, 61, 64],
    'Dmaj7': [50, 57, 61, 62, 66],
}
PROG = ['D', 'Bm', 'G', 'A']
n_bars = int(np.ceil(DUR / BAR))
END_BAR = round(LOGO / BAR)   # ô nhịp mà logo hiện

def chord_of(bar):
    if bar < 2:
        return 'Dmaj7'
    if bar >= END_BAR:
        return 'D'
    return PROG[(bar - 2) % 4]

# ---- pad: sóng răng cưa lệch nhẹ, lọc thấp, vào chậm
def pad(notes, dur, bright=1400):
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for m in notes:
        f = hz(m)
        for det in (-0.12, 0.0, 0.12):
            ff = f * 2 ** (det / 12)
            ph = rng.random()
            out += 2 * ((t * ff + ph) % 1.0) - 1
    out = hp(lp(out / (len(notes) * 3), bright, 2), 140, 2)   # bỏ trầm để không lấn bass
    return out * env(n, 0.9, 0.3, 0.85, 0.9)

for bar in range(n_bars):
    t0 = bar * BAR
    if t0 >= DUR:
        break
    c = chord_of(bar)
    length = BAR + 0.9 if bar < END_BAR else DUR - t0 + 0.4
    bright = 1400 if bar < 2 else (2400 if bar < 6 else 3200)
    add(pad(CHORDS[c], length, bright), t0, pan=-0.15, gain=0.32)
    add(pad(CHORDS[c], length, bright * 0.8), t0 + 0.012, pan=0.15, gain=0.30)

# ---- tiếng gảy dây Karplus-Strong (arpeggio móc 8 phần)
def pluck(m, dur=1.4, damp=0.996, bright=0.5):
    f = hz(m)
    n = int(dur * SR)
    p = int(SR / f)
    buf = rng.uniform(-1, 1, p)
    buf = lp(buf, 2000 + 4000 * bright, 1)
    out = np.zeros(n)
    for i in range(n):
        j = i % p
        out[i] = buf[j]
        buf[j] = damp * 0.5 * (buf[j] + buf[(j + 1) % p])
    return out * env(n, 0.002, 0.0, 1.0, 0.25)

PATTERN = [0, 2, 3, 4, 3, 2, 1, 2]          # chỉ số nốt trong hợp âm, 8 nốt mỗi ô nhịp
cache = {}
for bar in range(2, min(END_BAR, n_bars)):
    c = chord_of(bar)
    for k, idx in enumerate(PATTERN):
        if bar == 2 and k < 4:
            continue                          # vào dần
        if bar == END_BAR - 1 and k >= 6:
            continue                          # chừa khoảng lặng trước logo
        m = CHORDS[c][idx] + 12
        if m not in cache:
            cache[m] = pluck(m)
        t = bar * BAR + k * BEAT / 2 + rng.normal(0, 0.004)
        add(cache[m], t, pan=0.35 if k % 2 else -0.25, gain=0.34 * (0.85 + 0.3 * rng.random()))

# ---- bass: nốt gốc, sine + chút họa âm
def bass(m, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = hz(m)
    x = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)
    return x * env(n, 0.02, 0.2, 0.7, 0.15)

ROOT = {'D': 38, 'Bm': 35, 'G': 31, 'A': 33, 'Dmaj7': 38}
for bar in range(2, min(END_BAR, n_bars)):
    r = ROOT[chord_of(bar)]
    add(bass(r, BEAT * 1.8), bar * BAR, gain=0.09)
    add(bass(r, BEAT * 1.6), bar * BAR + 2 * BEAT + BEAT / 2, gain=0.065)

# ---- trống mềm: kick ở phách 1 và 3, hat 8 phần (từ ô nhịp 4)
def kick():
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    f = 50 + 70 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)

def hat(open_=False):
    n = int((0.18 if open_ else 0.06) * SR)
    x = hp(rng.uniform(-1, 1, n), 7000, 2)
    return x * np.exp(-np.arange(n) / SR * (18 if open_ else 60))

K = kick()
for bar in range(2, min(END_BAR, n_bars)):
    for b in (0, 2):
        if bar == END_BAR - 1 and b == 2:
            continue
        add(hp(K, 45, 2), bar * BAR + b * BEAT, gain=0.26 if bar >= 4 else 0.18)
    if bar >= 4:
        for k in range(8):
            if bar == END_BAR - 1 and k >= 6:
                continue
            add(hat(k % 4 == 2), bar * BAR + k * BEAT / 2 + 0.006, pan=0.4, gain=0.09 if k % 2 else 0.065)

# Không có tiếng sóng biển ở đây: xem phần đầu file.

# ---- tiếng dâng trước logo (nhiễu lọc thông cao quét lên) và chuông khi logo hiện
riser_t0, riser_t1 = (END_BAR - 1) * BAR + BEAT, END_BAR * BAR
n = int((riser_t1 - riser_t0) * SR)
x = rng.uniform(-1, 1, n)
seg = 8
out = np.zeros(n)
for i in range(seg):
    a, b = i * n // seg, (i + 1) * n // seg
    out[a:b] = hp(x[a:b], 600 + 5000 * i / seg, 2)
add(out * np.linspace(0, 1, n) ** 2, riser_t0, gain=0.10)

def bell(m, dur=4.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = hz(m)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 1.4) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 3)
    return x

logo_t = END_BAR * BAR + 0.3
for m, pan in ((74, -0.2), (78, 0.2), (81, 0.0)):
    add(bell(m), logo_t, pan=pan, gain=0.16)
add(hp(K, 45, 2), logo_t, gain=0.26)
add(bass(38, 3.5), logo_t, gain=0.10)

# ---- trộn: tiếng vang nhẹ, chuẩn hóa, mờ vào/ra
def reverb(x, wet=0.22):
    out = x.copy()
    for d, g in ((0.031, 0.5), (0.047, 0.42), (0.071, 0.35), (0.113, 0.28), (0.173, 0.2), (0.241, 0.14)):
        k = int(d * SR)
        out[k:] += x[:-k] * g * wet
    return lp(out, 9000, 1)

L, R = reverb(L), reverb(R)
mix = np.stack([L, R], axis=1)[: int(DUR * SR)]
fade_in, fade_out = int(0.6 * SR), int(2.6 * SR)
mix[:fade_in] *= np.linspace(0, 1, fade_in)[:, None]
mix[-fade_out:] *= np.linspace(1, 0, fade_out)[:, None]
mix = np.tanh(mix / np.max(np.abs(mix)) * 1.1) * 0.89

out = Path(__file__).with_name('video') / f'music-{DUR:g}s.wav'
out.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(out), 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype('<i2').tobytes())
print('saved', out, f'{DUR:.1f}s')
