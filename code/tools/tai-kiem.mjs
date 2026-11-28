/**
 * Tái kiểm sáu tháng: cùng 300 người, ba nhánh — không cài app, Mira lúc mô phỏng đầu
 * (24/11/2026), và Mira hôm nay (27/11/2026).
 *
 *   node code/tools/tai-kiem.mjs  →  docs/du-lieu-mau/tai-kiem.md
 *
 * "Mira hôm nay" quy ra núm của `lib/nguoi.mjs` như sau — ĐÂY LÀ GIẢ ĐỊNH CỦA NGƯỜI VIẾT:
 *   giamMaSat 0,5  ghi một câu trong chat, phím Ghi nhanh, nếp tự ghi việc lặp lại
 *   giuMoiMe  1,5  hạt cũ nổi lên, hạt muối tới hạn sau 42 ngày, dòng so cùng kỳ ở dải
 *                  Lãng phí. Thấp hơn mức 2 của `cai-tien.mjs` vì chưa có so theo mùa.
 *   epMucTieu —    giữ mặc định: onboarding hỏi giờ điện thoại nhưng không bắt đặt mục tiêu.
 *   nhacTuan  —    tắt: nhắc chỉ nằm trong khung chat, người đã thôi mở app không thấy.
 * Kèm một nhánh độ nhạy (giamMaSat 0,3 · giuMoiMe 1,2) để thấy kết luận đứng được không.
 *
 * Mô hình KHÔNG có đường nào để app làm giảm căng thẳng. Câu "hạnh phúc hơn không" chỉ trả
 * lời được qua giờ vàng (giờ có mặt thật với người thân) và giờ lãng phí.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JOBS, CITIES, stagesFor, pick, rng } from './lib/dan-so.mjs';
import { songSauThang, WEEKS } from './lib/nguoi.mjs';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../../docs/du-lieu-mau');
const N = 300;

const r0 = rng(424242);
const setup = [];
for (let i = 0; i < N; i += 1) {
  const job = JOBS[i % JOBS.length];
  const stage = pick(r0, stagesFor(job));
  const x = r0();
  const city = x < CITIES[0].share ? CITIES[0] : x < CITIES[0].share + CITIES[1].share ? CITIES[1] : CITIES[2];
  setup.push({ seed: 5_000_000 + i * 97, job, stage, city });
}

const NHANH = [
  { key: 'khong', ten: 'Không cài app', dungApp: false, tuyChon: {} },
  { key: 'cu', ten: 'Mira 24/11', dungApp: true, tuyChon: {} },
  { key: 'nay-thap', ten: 'Mira nay (giả định thấp)', dungApp: true, tuyChon: { giamMaSat: 0.3, giuMoiMe: 1.2 } },
  { key: 'nay', ten: 'Mira nay', dungApp: true, tuyChon: { giamMaSat: 0.5, giuMoiMe: 1.5 } },
];
const kq = Object.fromEntries(NHANH.map((n) => [n.key, setup.map((s) => songSauThang({ ...s, dungApp: n.dungApp, tuyChon: n.tuyChon }))]));

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const n1 = (x) => x.toFixed(1).replace('.', ',');
const pcf = (x) => `${(x * 100).toFixed(0)}%`;
const dau = (x) => (x >= 0 ? '+' : '−') + n1(Math.abs(x));
const qt = (p, f, a, b) => mean(p.tuan.slice(a, b).map((t) => t[f]));

function tomTat(key) {
  const xs = kq[key], ko = kq.khong;
  const giu = (t) => xs.filter((p) => p.boTuan === null || p.boTuan > t).length / N;
  // Tháng 5–6 so với chính người đó ở nhánh không cài app, giờ/tuần.
  const chenh = (f) => mean(xs.map((p, i) => qt(p, f, 18, 26) - qt(ko[i], f, 18, 26))) / 60;
  return {
    key, giu4: giu(4), giu12: giu(12), giu26: giu(26),
    ngayGhi: mean(xs.map((p) => p.soNgayGhi)),
    waste: chenh('waste'), golden: chenh('golden'), family: chenh('family'),
    stress: mean(xs.map((p, i) => qt(p, 'cangThang', 18, 26) - qt(ko[i], 'cangThang', 18, 26))),
  };
}
const bang = NHANH.filter((n) => n.dungApp).map((n) => ({ ...n, ...tomTat(n.key) }));

// ── Persona: giống người làm app nhất — nghề bàn giấy, con nhỏ. Chọn người có độ bốc
// đồng gần trung vị nhóm đó, để không kể chuyện của một ngoại lệ.
const ung = setup
  .map((s, i) => ({ s, i }))
  .filter(({ s }) => ['it', 'marketing', 'ketoan', 'hanhchinh'].includes(s.job.key) && s.stage.key === 'con-nho');
const trungVi = mean(ung.map(({ i }) => kq.cu[i].traits.bocDong));
const chon = ung.sort((a, b) => Math.abs(kq.cu[a.i].traits.bocDong - trungVi) - Math.abs(kq.cu[b.i].traits.bocDong - trungVi))[0];
const idx = chon?.i ?? setup.findIndex((s) => s.job.key === 'it');
const ba = { khong: kq.khong[idx], cu: kq.cu[idx], nay: kq.nay[idx] };
const thangCua = (p, m) => {
  const a = m * 4, b = m === 5 ? WEEKS : (m + 1) * 4;
  return { waste: qt(p, 'waste', a, b) / 60, golden: qt(p, 'golden', a, b) / 60, ghi: qt(p, 'daysLogged', a, b), stress: qt(p, 'cangThang', a, b) };
};
const per = ba.nay;
const ev = per.events.slice().sort((a, b) => a.batDau - b.batDau).map((e) => `tuần ${Math.floor(e.batDau / 7) + 1}: ${e.ten.toLowerCase()}`);

const md = `# Tái kiểm sáu tháng — Mira 24/11 so với Mira hôm nay

> Sinh bởi \`code/tools/tai-kiem.mjs\`. Cùng 300 người, cùng tính cách, cùng biến cố.
> Cách quy tính năng ra núm là **giả định của người viết** — xem đầu script.
> Mô hình không có đường nào để app giảm căng thẳng: cột căng thẳng chỉ để thấy nó không đổi.

## Toàn bộ 300 người

Chênh lệch tháng 5–6, so với chính người đó khi không cài app, giờ mỗi tuần.

| Nhánh | Còn dùng tuần 4 | Tuần 12 | Tuần 26 | Ngày ghi / 6 tháng | Lãng phí | Giờ vàng | Căng thẳng |
|---|---|---|---|---|---|---|---|
${bang.map((b) => `| ${b.ten} | ${pcf(b.giu4)} | ${pcf(b.giu12)} | **${pcf(b.giu26)}** | ${n1(b.ngayGhi)} | ${dau(b.waste)}h | ${dau(b.golden)}h | ${dau(b.stress * 100)} điểm |`).join('\n')}

## Persona: ${per.job.name} · ${per.stage.name} · ${per.city.name} (người #${idx})

Tính cách (0–100): kỷ luật ${Math.round(per.traits.kyLuat * 100)} · bốc đồng ${Math.round(per.traits.bocDong * 100)} · lo âu ${Math.round(per.traits.loAu * 100)} · gắn kết ${Math.round(per.traits.ganKet * 100)} · tò mò ${Math.round(per.traits.toMo * 100)}

Biến cố: ${ev.join(' · ') || 'không có'}

| | Không app | Mira 24/11 | Mira nay |
|---|---|---|---|
| Bỏ app | — | ${ba.cu.boTuan === null ? 'còn dùng' : `tuần ${ba.cu.boTuan}`} | ${ba.nay.boTuan === null ? 'còn dùng' : `tuần ${ba.nay.boTuan}`} |
| Số ngày ghi | — | ${ba.cu.soNgayGhi} | ${ba.nay.soNgayGhi} |

| Tháng | Lãng phí/tuần: không · cũ · nay | Giờ vàng/tuần: không · cũ · nay | Ngày ghi/tuần: cũ · nay | Căng thẳng |
|---|---|---|---|---|
${[0, 1, 2, 3, 4, 5].map((m) => {
  const k = thangCua(ba.khong, m), c = thangCua(ba.cu, m), z = thangCua(ba.nay, m);
  return `| ${m + 1} | ${n1(k.waste)} · ${n1(c.waste)} · **${n1(z.waste)}** | ${n1(k.golden)} · ${n1(c.golden)} · **${n1(z.golden)}** | ${n1(c.ghi)} · ${n1(z.ghi)} | ${Math.round(z.stress * 100)} |`;
}).join('\n')}
`;
mkdirSync(OUT, { recursive: true });
writeFileSync(resolve(OUT, 'tai-kiem.md'), md);
console.log(md);
