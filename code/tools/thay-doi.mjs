/**
 * Người dùng có THẤY ĐÚNG sự thay đổi của mình không?
 *
 *   node code/tools/thay-doi.mjs  →  docs/du-lieu-mau/thay-doi.md
 *
 * Mỗi tuần app nói một câu: tốt hơn, bằng, hay tệ hơn. Câu đó đúng khi cùng chiều với giờ
 * lãng phí THẬT. Ba điều làm nó sai:
 *   1. Nhiễu tuần: một tuần ốm, một tuần đi chơi — chiều lật liên tục.
 *   2. Ghi thưa: tuần ghi 2 ngày thì tổng nhỏ, app khen "ít hơn" mà thật ra chỉ là ghi ít.
 *      Mô hình giả định giờ THẤY = giờ thật × số ngày ghi / 7.
 *   3. Tuần nặng: số tăng vì đời chứ không vì người — nói "tệ hơn" lúc đó là trách oan.
 *
 * Ba cách hiển thị, cùng 300 người dùng Mira bản nay:
 *   A  so tuần này với tuần trước (dải Lãng phí trước 27/11)
 *   B  như A, nhưng tuần có hạt muối nhiều hơn kẹo thì không nói "tệ hơn"
 *   D  như C nhưng chia cho số ngày ghi (×7), nhận tuần từ 2 ngày. Mô hình chỉ có số
 *      tuần nên phép chia này khôi phục đúng giờ thật — D ở đây là TRẦN, thực tế sẽ thấp hơn.
 *   C  bốn tuần gần nhất so với bốn tuần trước đó, chỉ đếm tuần ghi từ 4 ngày; tuần nặng
 *      cũng không bị nói "tệ hơn" (biểu đồ Từng tuần)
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
const TUY_CHON = { giamMaSat: 0.5, giuMoiMe: 1.5 };
const app = setup.map((s) => songSauThang({ ...s, dungApp: true, tuyChon: TUY_CHON }));
const ko = setup.map((s) => songSauThang({ ...s, dungApp: false }));

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const pcf = (x) => `${Math.round(x * 100)}%`;
const NGUONG = 60; // phút/tuần: lệch dưới mức này thì "gần như bằng"
const chieu = (d) => (d < -NGUONG ? -1 : d > NGUONG ? 1 : 0);

function nang(p, w) {
  const h = p.moments.filter((m) => m.tuan === w);
  const muoi = h.filter((m) => m.muoi).length;
  return muoi >= 1 && muoi > h.length - muoi;
}

/** Mỗi người, mỗi tuần còn dùng: câu app nói (−1 tốt, 0 bằng, 1 tệ, null im) và chiều thật. */
function chay(cach) {
  const ra = { noi: 0, dung: 0, totGia: 0, xauOan: 0, lat: 0, cap: 0, cuoi: [] };
  app.forEach((p, i) => {
    const thay = p.tuan.map((t) => (t.waste * t.daysLogged) / 7);
    let truoc = null;
    let cuoi = null;
    for (let w = 1; w < WEEKS; w += 1) {
      if (!p.tuan[w].dangDung) break;
      let noi = null, that = null;
      if (cach === 'C' || cach === 'D') {
        if (w < 7) continue;
        const du = (a, b) => [...Array(b - a).keys()].map((k) => a + k).filter((k) => p.tuan[k].daysLogged >= (cach === 'D' ? 2 : 4));
const v = (k) => (cach === 'D' ? (thay[k] * 7) / p.tuan[k].daysLogged : thay[k]);
        const gan = du(w - 3, w + 1), xa = du(w - 7, w - 3);
        if (gan.length < 2 || xa.length < 2) continue;
        noi = chieu(mean(gan.map(v)) - mean(xa.map(v)));
        that = chieu(mean(gan.map((k) => p.tuan[k].waste)) - mean(xa.map((k) => p.tuan[k].waste)));
        const nangGan = gan.filter((k) => nang(p, k)).length * 2 >= gan.length;
        if (noi === 1 && nangGan) noi = null;
      } else {
        if (p.tuan[w].daysLogged === 0 || p.tuan[w - 1].daysLogged === 0) continue;
        noi = chieu(thay[w] - thay[w - 1]);
        that = chieu(p.tuan[w].waste - p.tuan[w - 1].waste);
        if (cach === 'B' && noi === 1 && nang(p, w)) noi = null;
      }
      if (noi === null) continue;
      ra.noi += 1;
      if (noi === that) ra.dung += 1;
      if (noi === -1 && that === 1) ra.totGia += 1;
      // Tệ hơn oan: nói tệ trong lúc người sinh đôi không cài app cũng tệ đi bằng hoặc hơn.
      const koD = ko[i].tuan[w].waste - ko[i].tuan[w - 1].waste;
      if (noi === 1 && koD >= p.tuan[w].waste - p.tuan[w - 1].waste) ra.xauOan += 1;
      if (truoc !== null && noi !== 0 && truoc !== 0 && noi !== truoc) ra.lat += 1;
      if (truoc !== null) ra.cap += 1;
      truoc = noi;
      cuoi = { w, noi, that };
    }
    if (cuoi !== null && p.boTuan === null) ra.cuoi.push(cuoi);
  });
  return ra;
}

const CACH = [
  ['A', 'So với tuần trước'],
  ['B', 'Như A, im ở tuần nặng'],
  ['C', 'Bốn tuần so bốn tuần, bỏ tuần ghi dưới 4 ngày, im ở tuần nặng'],
  ['D', 'Như C, nhưng tính trung bình mỗi ngày có ghi, nhận tuần từ 2 ngày'],
];
const kq = CACH.map(([k, ten]) => ({ k, ten, ...chay(k) }));

const md = `# Người dùng có thấy đúng sự thay đổi không

> Sinh bởi \`code/tools/thay-doi.mjs\`. 300 người, Mira bản nay (giả định như \`tai-kiem.mjs\`).
> "Đúng" = câu app nói cùng chiều với giờ lãng phí thật. Lệch dưới 1 giờ/tuần là "bằng".
> Giả định thêm: giờ người dùng THẤY = giờ thật × số ngày ghi / 7.

| Cách hiển thị | Số câu | Đúng chiều | Khen giả | Trách oan | Lật chiều |
|---|---|---|---|---|---|
${kq.map((r) => `| ${r.k} · ${r.ten} | ${r.noi} | **${pcf(r.dung / r.noi)}** | ${pcf(r.totGia / r.noi)} | ${pcf(r.xauOan / r.noi)} | ${pcf(r.lat / Math.max(1, r.cap))} |`).join('\n')}

- **Khen giả**: nói "ít hơn" trong lúc giờ thật tăng — thường do tuần đó ghi thưa.
- **Trách oan**: nói "nhiều hơn" trong lúc chính người đó không cài app cũng tăng bằng hoặc hơn.
- **Lật chiều**: câu tuần này ngược chiều câu tuần trước.

## Câu cuối cùng người ở lại tới tuần 26 nghe

${kq.map((r) => {
  const n = r.cuoi.length || 1;
  const dem = (v) => r.cuoi.filter((c) => c.noi === v).length;
  const dung = r.cuoi.filter((c) => c.noi === c.that).length;
  return `- **${r.k}**: tốt hơn ${pcf(dem(-1) / n)} · bằng ${pcf(dem(0) / n)} · tệ hơn ${pcf(dem(1) / n)} — đúng chiều ${pcf(dung / n)}`;
}).join('\n')}
`;
mkdirSync(OUT, { recursive: true });
writeFileSync(resolve(OUT, 'thay-doi.md'), md);
console.log(md);
