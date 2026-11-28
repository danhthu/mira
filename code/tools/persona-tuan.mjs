/**
 * Hai persona, sáu tháng, đọc thẻ "Từng tuần" mỗi sáng thứ hai — bằng ĐÚNG mã của app.
 *
 *   Chạy từ gốc repo (phải đóng gói, vì weekly.ts là TypeScript):
 *     code/node_modules/.bin/esbuild code/tools/persona-tuan.mjs --bundle --platform=node \
 *       --format=esm --outfile=<thư mục tạm>/p.mjs && node <thư mục tạm>/p.mjs
 *   →  docs/du-lieu-mau/persona-tuan.md
 *
 *   An   ghi MỖI NGÀY
 *   Bình ghi CÁCH NGÀY (ngày có, ngày không — ít nhất hai ngày một lần)
 *
 * Đời của họ do `lib/nguoi.mjs` sinh, có biến cố, có căng thẳng. Nhịp ghi bị ép bằng
 * `ghiMoi`, nên không ai bỏ app — đây là câu hỏi "NẾU họ ghi đều như thế thì thẻ nói gì",
 * không phải "họ có ghi đều không".
 *
 * Mỗi sáng thứ hai, mỗi góc nhìn, so câu thẻ nói với SỰ THẬT: trung bình mỗi ngày của cùng
 * những tuần đó tính trên CẢ BẢY ngày (kể cả ngày không ghi). Cùng chiều là đúng. Câu im
 * vì tuần nặng thì không tính đúng cũng không tính sai.
 *
 * Kèm hai bản chéo (An ghi cách ngày, Bình ghi mỗi ngày): cùng một đời, chỉ đổi nhịp ghi,
 * để tách cái gì do người, cái gì do nhịp.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JOBS, CITIES, stagesFor, pick, rng } from './lib/dan-so.mjs';
import { songSauThang, WEEKS } from './lib/nguoi.mjs';
import { fourWeekTrend, trendSentence, weekStarts, weeklySeries } from '../web/src/lib/weekly.ts';
import { addDays } from '../web/src/lib/date.ts';

const OUT = resolve(process.cwd(), 'docs/du-lieu-mau');
const START = '2026-06-01'; // một thứ hai
const NAY = { giamMaSat: 0.5, giuMoiMe: 1.5 };

// Cùng 300 người như mọi script khác, để persona là người trong quần thể đã đo.
const r0 = rng(424242);
const setup = [];
for (let i = 0; i < 300; i += 1) {
  const job = JOBS[i % JOBS.length];
  const stage = pick(r0, stagesFor(job));
  const x = r0();
  const city = x < CITIES[0].share ? CITIES[0] : x < CITIES[0].share + CITIES[1].share ? CITIES[1] : CITIES[2];
  setup.push({ seed: 5_000_000 + i * 97, job, stage, city });
}
const khongApp = setup.map((s) => songSauThang({ ...s, dungApp: false }));
const giua = (xs, f) => {
  const v = xs.map(f).sort((a, b) => a - b);
  return v[Math.floor(v.length / 2)];
};
/** Người có độ bốc đồng gần trung vị nhóm — không kể chuyện của một ngoại lệ. */
function chon(loc) {
  const ung = setup.map((s, i) => ({ s, i, t: khongApp[i].traits })).filter(({ s }) => loc(s));
  const tv = giua(ung, (u) => u.t.bocDong);
  return ung.sort((a, b) => Math.abs(a.t.bocDong - tv) - Math.abs(b.t.bocDong - tv))[0].i;
}
const AN = chon((s) => s.job.key === 'ketoan' && s.stage.key === 'con-nho');
const BINH = chon((s) => ['marketing', 'it'].includes(s.job.key) && s.stage.key === 'vo-chong');

// ─────────────────────────────────────────────── đời → hàng ghi như app thấy
const ngayCua = (d) => addDays(START, d);
let id = 0;
function hangGhi(p) {
  const entries = [];
  const them = (date, bucket, minutes, golden = false) => {
    if (minutes > 0) {
      entries.push({ id: `e${(id += 1)}`, date, minutes, bucket, golden, note: null, source: 'manual', routineId: null, categoryId: null });
    }
  };
  for (const n of p.ngay) {
    if (!n.ghi) continue;
    const date = ngayCua(n.d);
    them(date, 'work', n.work);
    them(date, 'waste', n.waste);
    them(date, 'family', Math.min(n.golden, n.family), true);
    them(date, 'family', n.family - Math.min(n.golden, n.family));
    them(date, 'personal', n.personal);
  }
  const moments = p.moments.map((m) => ({
    id: `m${(id += 1)}`, date: ngayCua(m.ngay), kind: m.muoi ? 'salt' : 'candy', text: null, revisitAt: null, revisitAnswer: null,
  }));
  return { entries, moments };
}

// ─────────────────────────────────────────────── góc nhìn và sự thật
const GOC = {
  waste: { ten: 'Lãng phí', nguong: 10, thapTot: true, that: (n) => n.waste },
  family: { ten: 'Gia đình', nguong: 10, thapTot: false, that: (n) => n.family },
  own: {
    ten: 'Cho mình', nguong: 20, thapTot: false,
    // Phần nghìn: (gia đình + cá nhân) / tổng — tính theo tổng cả tuần, như app.
    tyLe: true,
  },
};
const fmtPhut = (x) => {
  const m = Math.round(x);
  return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m}m`;
};
const fmt = (k, x) => (k === 'own' ? `${(x / 10).toFixed(1).replace('.', ',')}%` : fmtPhut(x));

/** Giá trị THẬT của một tuần (chỉ số tuần w), cả bảy ngày. */
function thatTuan(p, k, w) {
  const ds = p.ngay.slice(w * 7, w * 7 + 7);
  if (k === 'own') {
    const tong = ds.reduce((t, n) => t + n.work + n.waste + n.family + n.personal, 0);
    return tong === 0 ? 0 : (ds.reduce((t, n) => t + n.family + n.personal, 0) * 1000) / tong;
  }
  return ds.reduce((t, n) => t + GOC[k].that(n), 0) / 7;
}

function song(i, ghiMoi) {
  const p = songSauThang({ ...setup[i], dungApp: true, tuyChon: { ...NAY, ghiMoi } });
  const { entries, moments } = hangGhi(p);
  const dong = [];
  // Sáng thứ hai của tuần w+1: tuần w vừa xong.
  for (let w = 1; w < WEEKS; w += 1) {
    const cur = ngayCua((w + 1) * 7);
    const weeks = weekStarts(cur);
    const thay = entries.filter((e) => e.date < cur);
    const hang = { tuan: w + 1 };
    for (const k of Object.keys(GOC)) {
      const t = fourWeekTrend(weeklySeries(k, weeks, cur, thay, moments), GOC[k].nguong);
      if (t === null) {
        hang[k] = null;
        continue;
      }
      const c = trendSentence(t, (x) => fmt(k, x), !GOC[k].thapTot ? false : true);
      const idx = (ix) => ix.map((j) => w - (weeks.length - 2 - j)); // chỉ số chuỗi → tuần đời
      const tb = (ix) => idx(ix).reduce((s, ww) => s + thatTuan(p, k, ww), 0) / ix.length;
      const d = tb(t.nowWeeks) - tb(t.beforeWeeks);
      const thatDir = Math.abs(d) <= GOC[k].nguong ? 0 : d < 0 ? -1 : 1;
      const im = c.good === null && t.dir !== 0 && /nặng/.test(c.text);
      hang[k] = { t, c, thatDir, dung: im ? null : t.dir === thatDir, im };
    }
    dong.push(hang);
  }
  return { p, dong };
}

// ─────────────────────────────────────────────── tổng hợp
const pc = (a, b) => (b === 0 ? '—' : `${Math.round((a * 100) / b)}%`);
function tong(r, k) {
  const xs = r.dong.map((h) => h[k]).filter((x) => x !== null);
  const noi = xs.filter((x) => !x.im);
  const dau = r.dong.find((h) => h[k] !== null);
  const tot = noi.filter((x) => x.c.good === true).length;
  const xau = noi.filter((x) => x.c.good === false).length;
  let lat = 0;
  for (let j = 1; j < noi.length; j += 1) if (noi[j].t.dir !== 0 && noi[j - 1].t.dir !== 0 && noi[j].t.dir !== noi[j - 1].t.dir) lat += 1;
  return {
    tuanDau: dau?.tuan ?? '—',
    noi: noi.length,
    dung: pc(noi.filter((x) => x.dung).length, noi.length),
    tot, xau, im: xs.length - noi.length,
    lat: pc(lat, Math.max(1, noi.length - 1)),
  };
}

/** Lãng phí mỗi ngày tháng 5–6 so với chính người đó không cài app — cái app thật sự đổi. */
function hieuQua(r, i) {
  const tb = (p) => p.ngay.slice(18 * 7).reduce((t, n) => t + n.waste, 0) / (p.ngay.length - 18 * 7);
  return tb(r.p) - tb(khongApp[i]);
}

const keNet = (t) =>
  `kỷ luật ${Math.round(t.kyLuat * 100)} · bốc đồng ${Math.round(t.bocDong * 100)} · lo âu ${Math.round(t.loAu * 100)} · gắn kết ${Math.round(t.ganKet * 100)}`;

function baoCao(ten, i, nhip, r) {
  const p = r.p;
  const ev = p.events.slice().sort((a, b) => a.batDau - b.batDau).map((e) => `t${Math.floor(e.batDau / 7) + 1} ${e.ten.toLowerCase()}`).join(' · ');
  const hq = hieuQua(r, i);
  const dongBang = r.dong
    .filter((h) => h.waste !== null || h.family !== null)
    .map((h) => {
      const o = (k) => {
        const x = h[k];
        if (x === null) return '—';
        const mui = x.im ? '🧂 im' : x.dung ? '✓' : '✗';
        const chu = x.t.dir === 0 ? 'bằng' : x.t.dir === -1 ? `↓${fmt(k, Math.abs(x.t.now - x.t.before))}` : `↑${fmt(k, Math.abs(x.t.now - x.t.before))}`;
        return `${fmt(k, x.t.now)} · ${chu} ${mui}`;
      };
      return `| ${h.tuan} | ${o('waste')} | ${o('family')} | ${o('own')} |`;
    })
    .join('\n');
  return `## ${ten} — ${nhip}

${p.job.name} · ${p.stage.name} · ${p.city.name} (người #${i}). Tính cách: ${keNet(p.traits)}.
Biến cố: ${ev || 'không có'}.

Ghi ${p.soNgayGhi} ngày / ${WEEKS * 7}. Lãng phí tháng 5–6 so với chính mình không cài app:
**${hq <= 0 ? '−' : '+'}${fmtPhut(Math.abs(hq))} mỗi ngày**.

| Góc | Câu đầu tiên ở tuần | Số câu | Đúng chiều | Khen | Báo xấu | Im vì nặng | Lật chiều |
|---|---|---|---|---|---|---|---|
${Object.keys(GOC).map((k) => { const s = tong(r, k); return `| ${GOC[k].ten} | ${s.tuanDau} | ${s.noi} | **${s.dung}** | ${s.tot} | ${s.xau} | ${s.im} | ${s.lat} |`; }).join('\n')}

<details><summary>Thẻ nói gì từng sáng thứ hai (số = trung bình mỗi ngày có ghi của các tuần gần đây)</summary>

| Tuần | Lãng phí | Gia đình | Cho mình |
|---|---|---|---|
${dongBang}

</details>
`;
}

const an1 = song(AN, 1);
const binh2 = song(BINH, 2);
const an2 = song(AN, 2);
const binh1 = song(BINH, 1);

const tom = (r, k) => tong(r, k).dung;
const md = `# Hai persona đọc thẻ "Từng tuần" suốt sáu tháng

> Sinh bởi \`code/tools/persona-tuan.mjs\`, chạy qua **đúng** \`web/src/lib/weekly.ts\` của app.
> Đời do \`lib/nguoi.mjs\` sinh; nhịp ghi bị ép, nên không ai bỏ app. Giả định của mô hình:
> ngày có ghi thì ghi đủ, ghi đúng — đời thật sẽ kém hơn.
> "Đúng chiều" = câu thẻ nói cùng chiều với trung bình THẬT của cả bảy ngày.

## Tóm tắt

| | Ghi mỗi ngày | Ghi cách ngày |
|---|---|---|
| An (kế toán, con nhỏ) | Lãng phí ${tom(an1, 'waste')} · Gia đình ${tom(an1, 'family')} · Cho mình ${tom(an1, 'own')} | Lãng phí ${tom(an2, 'waste')} · Gia đình ${tom(an2, 'family')} · Cho mình ${tom(an2, 'own')} |
| Bình (${binh1.p.job.name.toLowerCase()}, ${binh1.p.stage.name.toLowerCase()}) | Lãng phí ${tom(binh1, 'waste')} · Gia đình ${tom(binh1, 'family')} · Cho mình ${tom(binh1, 'own')} | Lãng phí ${tom(binh2, 'waste')} · Gia đình ${tom(binh2, 'family')} · Cho mình ${tom(binh2, 'own')} |

Lãng phí tháng 5–6 so với chính mình không cài app, mỗi ngày:
An ${fmtPhut(-hieuQua(an1, AN))} bớt (mỗi ngày) · ${fmtPhut(-hieuQua(an2, AN))} bớt (cách ngày) ·
Bình ${fmtPhut(-hieuQua(binh1, BINH))} bớt (mỗi ngày) · ${fmtPhut(-hieuQua(binh2, BINH))} bớt (cách ngày).

${baoCao('An', AN, 'ghi mỗi ngày', an1)}
${baoCao('Bình', BINH, 'ghi cách ngày', binh2)}
`;
mkdirSync(OUT, { recursive: true });
writeFileSync(resolve(OUT, 'persona-tuan.md'), md);
console.log(md.replace(/<details>[\s\S]*?<\/details>/g, '(chi tiết từng tuần trong file)'));
