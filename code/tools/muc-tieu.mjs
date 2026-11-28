/**
 * Đo tiến bộ bằng MỤC TIÊU GIẢM LÃNG PHÍ — giờ và tiền — thay vì so với tuần trước.
 *
 *   node code/tools/muc-tieu.mjs  →  docs/du-lieu-mau/muc-tieu.md
 *
 * ─────────────────────────── GIẢ ĐỊNH, ĐỌC TRƯỚC ───────────────────────────
 *
 *  1. Mục tiêu = giảm 30% so với MỨC ĐẦU của chính người đó (trung bình 4 tuần đầu dùng
 *     app). 30% do người viết đặt.
 *  2. Đặt mục tiêu kèm khai nguồn → hiệu lực trần 0,13 thay vì 0,08 (d 0,65 so với 0,40,
 *     N-201/N-202). Đây là hệ số có nguồn duy nhất trong file.
 *  3. Tiền lãng phí là phần MỚI của mô hình, hệ số đặt tay hết (xem `lib/nguoi.mjs`), và
 *     app được giả định tác động lên tiền bằng đúng hiệu lực lên giờ. Chưa kiểm.
 *  4. Nhịp ghi bị ép (An mỗi ngày, Bình cách ngày), nên không ai bỏ app. Ngày có ghi thì
 *     ghi đủ giờ lẫn tiền của ngày đó; ngày không ghi thì app không thấy gì.
 *  5. Mô hình KHÔNG có đường nào để app làm giảm căng thẳng.
 *
 * "Đi được bao nhiêu đường" = (mức đầu − trung bình 4 tuần gần nhất) / (30% mức đầu).
 * App thấy: tính trên ngày có ghi. Thật: tính trên cả bảy ngày.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JOBS, CITIES, stagesFor, pick, rng } from './lib/dan-so.mjs';
import { songSauThang, WEEKS } from './lib/nguoi.mjs';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../../docs/du-lieu-mau');
const GIAM = 0.3;
const NAY = { giamMaSat: 0.5, giuMoiMe: 1.5 };

const r0 = rng(424242);
const setup = [];
for (let i = 0; i < 300; i += 1) {
  const job = JOBS[i % JOBS.length];
  const stage = pick(r0, stagesFor(job));
  const x = r0();
  const city = x < CITIES[0].share ? CITIES[0] : x < CITIES[0].share + CITIES[1].share ? CITIES[1] : CITIES[2];
  setup.push({ seed: 5_000_000 + i * 97, job, stage, city });
}

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const phut = (m) => {
  const v = Math.round(Math.abs(m));
  return v >= 60 ? `${Math.floor(v / 60)}h${String(v % 60).padStart(2, '0')}` : `${v}m`;
};
const k = (v) => `${Math.round(Math.abs(v) / 1000)}k`;
const pc = (x) => `${Math.round(x * 100)}%`;

/** Trung bình mỗi ngày của trường `f` qua tuần [a, b): thật (7 ngày) hay app thấy (ngày ghi). */
function tb(p, f, a, b, appThay) {
  const ds = p.ngay.slice(a * 7, b * 7).filter((n) => !appThay || n.ghi);
  return ds.length === 0 ? null : mean(ds.map((n) => n[f]));
}

/** Mỗi tuần từ tuần 8: app báo đi được bao nhiêu đường, thật đi được bao nhiêu. */
function duongDi(p, f) {
  const dauApp = tb(p, f, 0, 4, true);
  const dauThat = tb(p, f, 0, 4, false);
  const ra = [];
  for (let w = 8; w <= WEEKS; w += 1) {
    const app = (dauApp - tb(p, f, w - 4, w, true)) / (dauApp * GIAM);
    const that = (dauThat - tb(p, f, w - 4, w, false)) / (dauThat * GIAM);
    ra.push({ tuan: w, app, that });
  }
  return { dauApp, dauThat, ra };
}

function nguoi(i, ghiMoi) {
  const s = setup[i];
  const khong = songSauThang({ ...s, dungApp: false });
  const khongMT = songSauThang({ ...s, dungApp: true, tuyChon: { ...NAY, ghiMoi, epMucTieu: 0 } });
  const coMT = songSauThang({ ...s, dungApp: true, tuyChon: { ...NAY, ghiMoi, epMucTieu: 1 } });
  return { s, khong, khongMT, coMT, gio: duongDi(coMT, 'waste'), tien: duongDi(coMT, 'tienPhi') };
}

function thang(p, f, m) {
  const a = m * 30;
  const b = m === 5 ? p.ngay.length : (m + 1) * 30;
  return mean(p.ngay.slice(a, b).map((n) => n[f]));
}

function baoCao(ten, nhip, i, r) {
  const t = r.coMT.traits;
  const ev = r.coMT.events
    .slice()
    .sort((a, b) => a.batDau - b.batDau)
    .map((e) => `t${Math.floor(e.batDau / 7) + 1} ${e.ten.toLowerCase()}`)
    .join(' · ');
  const bang = [0, 1, 2, 3, 4, 5]
    .map((m) => {
      const g = (p) => phut(thang(p, 'waste', m));
      const tn = (p) => k(thang(p, 'tienPhi', m));
      return `| ${m + 1} | ${g(r.khong)} · ${g(r.khongMT)} · **${g(r.coMT)}** | ${tn(r.khong)} · ${tn(r.khongMT)} · **${tn(r.coMT)}** |`;
    })
    .join('\n');
  const moc = [8, 12, 16, 20, 24, 26]
    .map((w) => {
      const g = r.gio.ra.find((x) => x.tuan === w);
      const tn = r.tien.ra.find((x) => x.tuan === w);
      return `| ${w} | ${pc(g.app)} (thật ${pc(g.that)}) | ${pc(tn.app)} (thật ${pc(tn.that)}) |`;
    })
    .join('\n');
  const dungChieu = (xs) =>
    pc(xs.filter((x) => Math.sign(Math.round(x.app * 10)) === Math.sign(Math.round(x.that * 10))).length / xs.length);
  const toi = (xs) => xs.find((x) => x.app >= 1)?.tuan ?? 'chưa tới';
  return `## ${ten} — ${nhip}

${r.s.job.name} · ${r.s.stage.name} · ${r.s.city.name} (người #${i}). Kỷ luật ${Math.round(t.kyLuat * 100)} ·
bốc đồng ${Math.round(t.bocDong * 100)} · lo âu ${Math.round(t.loAu * 100)}. Biến cố: ${ev}.

**Mục tiêu** (giảm 30% so với 4 tuần đầu, theo số app thấy): lãng phí giờ từ ${phut(r.gio.dauApp)}/ngày
xuống ${phut(r.gio.dauApp * (1 - GIAM))}; tiền lãng phí từ ${k(r.tien.dauApp)}/ngày xuống ${k(r.tien.dauApp * (1 - GIAM))}.

Mỗi ngày, trung bình tháng — không app · Mira không mục tiêu · **Mira có mục tiêu**:

| Tháng | Giờ lãng phí | Tiền lãng phí |
|---|---|---|
${bang}

App báo "đã đi được bao nhiêu đường tới mục tiêu" (4 tuần gần nhất so với mức đầu):

| Tuần | Giờ | Tiền |
|---|---|---|
${moc}

Tuần đầu tiên chạm đích: giờ **${toi(r.gio.ra)}**, tiền **${toi(r.tien.ra)}**. App báo cùng chiều
với thật: giờ ${dungChieu(r.gio.ra)}, tiền ${dungChieu(r.tien.ra)} số tuần.
`;
}

// ─────────────────────────────────────────────── 300 người
function quanThe(epMucTieu) {
  const ra = setup.map((s) => {
    const p = songSauThang({ ...s, dungApp: true, tuyChon: { ...NAY, epMucTieu } });
    const ko = songSauThang({ ...s, dungApp: false });
    const sau = (q, f) => mean(q.ngay.slice(18 * 7).map((n) => n[f]));
    const dau = (q, f) => mean(q.ngay.slice(0, 28).map((n) => n[f]));
    return {
      conDung: p.boTuan === null,
      gio: sau(p, 'waste') - sau(ko, 'waste'),
      tien: sau(p, 'tienPhi') - sau(ko, 'tienPhi'),
      chamGio: (dau(p, 'waste') - sau(p, 'waste')) / dau(p, 'waste') >= GIAM,
      chamTien: (dau(p, 'tienPhi') - sau(p, 'tienPhi')) / dau(p, 'tienPhi') >= GIAM,
      tienKo: sau(ko, 'tienPhi'),
    };
  });
  const con = ra.filter((x) => x.conDung);
  return {
    gio: mean(ra.map((x) => x.gio)),
    tien: mean(ra.map((x) => x.tien)),
    tienPc: mean(ra.map((x) => x.tien / x.tienKo)),
    chamGio: con.filter((x) => x.chamGio).length / Math.max(1, con.length),
    chamTien: con.filter((x) => x.chamTien).length / Math.max(1, con.length),
  };
}
const qtKhong = quanThe(0);
const qtCo = quanThe(1);

const AN = 47;
const BINH = 174;
const an = nguoi(AN, 1);
const binh = nguoi(BINH, 2);

const md = `# Mục tiêu giảm lãng phí — giờ và tiền

> Sinh bởi \`code/tools/muc-tieu.mjs\`. **Đọc phần giả định ở đầu script trước khi trích số.**
> Tiền lãng phí là phần mới của mô hình, mọi hệ số của nó đặt tay.

## 300 người: có mục tiêu so với không

Tháng 5–6, so với chính người đó không cài app, mỗi ngày.

| | Giờ lãng phí | Tiền lãng phí | Người còn dùng chạm đích giờ (−30%) | Chạm đích tiền |
|---|---|---|---|---|
| Mira, không mục tiêu | −${phut(qtKhong.gio)} | −${k(qtKhong.tien)} (${pc(-qtKhong.tienPc)}) | ${pc(qtKhong.chamGio)} | ${pc(qtKhong.chamTien)} |
| Mira, có mục tiêu | **−${phut(qtCo.gio)}** | **−${k(qtCo.tien)}** (${pc(-qtCo.tienPc)}) | ${pc(qtCo.chamGio)} | ${pc(qtCo.chamTien)} |

${baoCao('An', 'ghi mỗi ngày', AN, an)}
${baoCao('Bình', 'ghi cách ngày', BINH, binh)}
`;
mkdirSync(OUT, { recursive: true });
writeFileSync(resolve(OUT, 'muc-tieu.md'), md);
console.log(md);
