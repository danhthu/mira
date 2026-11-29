/**
 * Cách đọc số, đơn vị, ngày cho câu TIẾNG INDONESIA (29/11/2026). Từ vựng nằm ở
 * `parse-rules.id.json`; thuật toán ghép nằm ở `parseSentence.ts`, chung cho ba tiếng.
 *
 * Khác tiếng Việt ở mấy chỗ đáng nhớ:
 *   - Số viết kiểu châu Âu: dấu chấm là dấu NGHÌN ("Rp 45.000"), dấu phẩy là dấu thập phân
 *     ("1,5jt"). Nhưng người ta cũng gõ "1.5 juta" — nên "1.5" (không đủ ba chữ số sau dấu
 *     chấm) vẫn là một phẩy năm.
 *   - Tiền phải có dấu hiệu rõ: "Rp", "rb"/"ribu", "k", "jt"/"juta", "rupiah". KHÔNG nhận "m"
 *     trần là tiền: bên này "M" có khi là miliar (tỷ), có khi là juta — đoán sai là lệch nghìn lần.
 *   - "jam 8" là giờ đồng hồ, "8 jam" là thời lượng. Thứ tự chữ phân biệt được hai nghĩa,
 *     nên câu kể việc cắt "jam 8" đi trước khi đọc thời lượng.
 *   - "minggu" vừa là chủ nhật vừa là "tuần": "minggu ini", "minggu lalu" là tuần.
 *   - "lalu" vừa là "rồi" vừa là "trước": chỉ tách câu ở "lalu" khi nó không đứng sau
 *     "bulan", "minggu", "hari", "tahun" ("bulan lalu" là tháng trước).
 */
import {
  capitalize,
  hhmm,
  lastWeekday,
  MAX_BACK,
  pastDate,
  splitOnAnd,
  to24h,
  type LangOps,
} from './parseShared';

const NUMBER_WORDS: Readonly<Record<string, string>> = {
  satu: '1',
  dua: '2',
  tiga: '3',
  empat: '4',
  lima: '5',
  enam: '6',
  tujuh: '7',
  delapan: '8',
  sembilan: '9',
  sepuluh: '10',
  sebelas: '11',
  'dua belas': '12',
  'lima belas': '15',
  'dua puluh': '20',
  'tiga puluh': '30',
  'empat puluh': '40',
  'empat puluh lima': '45',
};
const NUMBER_WORD_RE = new RegExp(
  `\\b(${Object.keys(NUMBER_WORDS)
    .sort((a, b) => b.length - a.length)
    .join('|')})\\s+(jam|menit)\\b`,
  'gi',
);

/**
 * "setengah jam" → "30 menit", "satu setengah jam" / "1 jam setengah" → "1,5 jam",
 * "sejam" → "1 jam", "dua jam" → "2 jam". Phủ định tâm trạng ("nggak senang") → "sedih",
 * vì luật vui xét trước luật buồn.
 */
function normalizeId(cau: string): string {
  return cau
    .replace(/\b(?:satu|1)\s+setengah\s+jam\b/gi, '1,5 jam')
    .replace(/\b(\d+)\s+setengah\s+jam\b/gi, '$1,5 jam')
    .replace(/\b(\d+)\s+jam\s+setengah\b/gi, '$1,5 jam')
    .replace(/\bsetengah\s+jam\b/gi, '30 menit')
    .replace(/\bseperempat\s+jam\b/gi, '15 menit')
    .replace(/\bsejam\b/gi, '1 jam')
    // "7 juta 500 ribu" → "7500rb". Không gộp thì đọc ra 7 juta, mất 500 ribu mà không báo.
    .replace(
      /\b(\d+)\s*(?:jt|juta)\s+(\d{1,3})\s*(?:rb|ribu|k)\b/gi,
      (_all, a: string, b: string) => `${Number(a) * 1000 + Number(b)}rb`,
    )
    .replace(NUMBER_WORD_RE, (_all, w: string, u: string) => `${NUMBER_WORDS[w.toLowerCase()] ?? w} ${u}`)
    // "1m2" = 1,2m, "1k5" = 1,5k, "1b2" = 1,2b, "1jt5" = 1,5jt: viết liền.
    .replace(/(\d+)(jt|[mkb])(\d{1,2})(?![\p{L}\d])/giu, '$1,$3$2')
    .replace(
      /\b(?:tidak|tak|nggak|ngga|gak|ga|enggak|kurang|belum)\s+(?:senang|seneng|bahagia|tenang|nyaman|puas|baik|enak|happy)\b/gi,
      'sedih',
    );
}

/** Tách ở dấu phẩy, chấm phẩy, "kemudian", "habis itu", "setelah itu", và "lalu" (xem đầu file). */
const splitClausesId = (cau: string): readonly string[] =>
  splitOnAnd(
    cau
      .split(
        /;|\b(?:kemudian|habis itu|abis itu|setelah itu|terus)\b|(?<!\b(?:bulan|minggu|hari|tahun|pekan|yang))\s+lalu\b|(?<!\d),|,(?!\d)/i,
      )
      .map((s) => s.trim())
      .filter((s) => s !== ''),
    /\s+(?:dan|plus)\s+/i,
  ).slice(0, 6);

/** "45.000" → 45000, "1,5" → 1.5, "1.5" → 1.5. Xem đầu file. */
function toNumber(s: string): number {
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'));
  return Number(s.replace(',', '.'));
}
const NUM = String.raw`\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?`;

const multiplier = (unit: string | undefined): number => {
  switch (unit) {
    case 'rb':
    case 'ribu':
    case 'rebu':
    case 'k':
      return 1_000;
    case 'm':
    case 'jt':
    case 'juta':
      return 1_000_000;
    case 'b':
    case 'mlr':
    case 'miliar':
    case 'milyar':
      return 1_000_000_000;
    default:
      return 1;
  }
};

const RP = new RegExp(String.raw`\brp\.?\s*(${NUM})\s*(rb|ribu|rebu|k|m|b|jt|juta|mlr|miliar|milyar)?\b`);
/**
 * k = ribu, m = juta (million — KHÔNG phải miliar), b = miliar: cách viết rút gọn chung ba
 * tiếng, Founder chốt 29/11/2026. "mlr"/"miliar" vẫn là tỷ. "m" có phần thập phân ("1,5m")
 * luôn là tiền; "m" sau số nguyên chỉ là juta ở ô chỉ-tiền (`UNIT_WITH_M`), còn lại là phút.
 */
const UNIT_STRICT = new RegExp(
  String.raw`(${NUM})\s*(rb|ribu|rebu|k|b|jt|juta|mlr|miliar|milyar|rupiah|perak)\b|(\d+[.,]\d+)\s*(m)\b`,
);
const UNIT_WITH_M = new RegExp(
  String.raw`(${NUM})\s*(rb|ribu|rebu|k|m|b|jt|juta|mlr|miliar|milyar|rupiah|perak)\b`,
);

/** Tiền theo đơn vị đang dùng (rupiah, hoặc đơn vị người dùng chọn). */
function parseMoneyId(clause: string, nhanM: boolean): number | null {
  const m = RP.exec(clause) ?? (nhanM ? UNIT_WITH_M : UNIT_STRICT).exec(clause);
  if (m === null) return null;
  const so = toNumber(m[1] ?? m[3] ?? '');
  return Number.isFinite(so) ? Math.round(so * multiplier(m[2] ?? m[4])) : null;
}

/** "2 jam" → 120, "1,5 jam" → 90, "1 jam 30 menit" → 90, "30 menit" → 30, "1h30", "30m". */
function parseMinutesId(clause: string): number | null {
  const hm =
    /(\d+)\s*(?:jam|j|h)\s*(\d{1,2})(?:\s*(?:menit|mnt|m)\b|\s*$)/.exec(clause) ?? /\b(\d+)h(\d{2})\b/.exec(clause);
  if (hm !== null) return Number(hm[1]) * 60 + Number(hm[2]);

  const jam = /(\d+(?:[.,]\d+)?)\s*jam\b/.exec(clause);
  if (jam !== null) return Math.round(Number((jam[1] ?? '0').replace(',', '.')) * 60);
  const menit = /(\d+)\s*(?:menit|mnt)\b/.exec(clause);
  if (menit !== null) return Number(menit[1]);

  const h = /(\d+(?:[.,]\d+)?)\s*h\b/.exec(clause);
  if (h !== null) return Math.round(Number((h[1] ?? '0').replace(',', '.')) * 60);
  // Không nhận "5m" sau dấu thập phân: "1,5m" là satu setengah juta.
  const m = /(?<![\d.,])(\d+)\s*m\b/.exec(clause);
  if (m !== null) return Number(m[1]);
  return null;
}

const BUOI: Readonly<Record<string, 'am' | 'noon' | 'pm' | 'night'>> = {
  pagi: 'am',
  siang: 'noon',
  sore: 'pm',
  malam: 'night',
};

/** "jam 8 malam", "pukul 21.00", "21:00", "8 pagi". KHÔNG nhận "8 jam" (đó là thời lượng). */
function clockTimeId(clause: string): string | null {
  const m =
    /\b(?:(?<!\d\s*)jam|pukul|pkl)\.?\s*(\d{1,2})(?:[.:](\d{2}))?(?:\s*(pagi|siang|sore|malam))?/.exec(clause) ??
    /\b(\d{1,2})[.:](\d{2})(?:\s*(pagi|siang|sore|malam))?/.exec(clause) ??
    /\b(\d{1,2})()\s*(pagi|siang|sore|malam)\b/.exec(clause);
  if (m === null) return null;
  const gio = Number(m[1]);
  const buoi = m[3] !== undefined ? (BUOI[m[3]] ?? null) : null;
  return hhmm(gio <= 12 ? to24h(gio, buoi) : gio, Number(m[2] === undefined || m[2] === '' ? '0' : m[2]));
}

/** "minggu" mà đứng trước "ini/lalu/depan/kemarin" là TUẦN, không phải chủ nhật. */
const MINGGU = /\b(?:hari\s+)?minggu\b(?!\s+(?:ini|lalu|depan|kemarin|kemaren))/;
const DAYS_ID: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bsenin\b/, '1'],
  [/\bselasa\b/, '2'],
  [/\brabu\b/, '3'],
  [/\bkamis\b/, '4'],
  [/\bjum'?at\b/, '5'],
  [/\bsabtu\b/, '6'],
  [MINGGU, '7'],
  [/\bahad\b/, '7'],
];

function namedWeekdaysId(clause: string): ReadonlySet<string> {
  const ds = new Set<string>();
  for (const [re, d] of DAYS_ID) if (re.test(clause)) ds.add(d);
  return ds;
}

/** "ingatkan aku minum obat jam 9 malam setiap hari" → "Minum obat". */
function reminderTextId(original: string): string | null {
  const sach = original
    .replace(/[‘’]/g, "'")
    .replace(/\b(?:tolong\s+)?(?:atur|pasang|buat|bikin|set)\s+(?:pengingat|alarm|reminder)\b/gi, ' ')
    .replace(/\b(?:ingatkan|ingetin|ingatin|pengingat|alarm|reminder)\b/gi, ' ')
    .replace(/\b(?:aku|saya|gue|gw|gua|ku)\b/gi, ' ')
    .replace(/\b(?:(?<!\d\s*)jam|pukul|pkl)\.?\s*\d{1,2}(?:[.:]\d{2})?(?:\s*(?:pagi|siang|sore|malam))?/gi, ' ')
    .replace(/\b\d{1,2}[.:]\d{2}(?:\s*(?:pagi|siang|sore|malam))?/gi, ' ')
    .replace(/\b\d{1,2}\s*(?:pagi|siang|sore|malam)\b/gi, ' ')
    .replace(
      /\b(?:setiap hari|tiap hari|semua hari|sehari-hari|hari kerja|akhir pekan|weekend|senin\s*(?:sampai|hingga|-)\s*jum'?at)\b/gi,
      ' ',
    )
    .replace(/\b(?:setiap|tiap|hari)?\s*(?:senin|selasa|rabu|kamis|jum'?at|sabtu|minggu|ahad)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:untuk|buat|agar|supaya|biar)\s+/i, '')
    .replace(/\s+(?:setiap|tiap|dan|pada)$/i, '')
    .trim();
  if (sach.length < 2) return null;
  return capitalize(sach);
}

/** Giờ đồng hồ trong câu kể việc: cắt đi để "jam 8" không lẫn vào thời lượng. */
const stripClockId = (s: string): string =>
  s
    .replace(/\b(?:dari\s+|sampai\s+|hingga\s+)?(?:(?<!\d\s*)jam|pukul|pkl)\.?\s*\d{1,2}(?:[.:]\d{2})?(?:\s*(?:pagi|siang|sore|malam))?/g, ' ')
    .replace(/\b\d{1,2}[.:]\d{2}\s*(?:pagi|siang|sore|malam)\b/g, ' ');

function splitDateId(clause: string): { readonly lui: number | null; readonly left: string } {
  const c = stripClockId(clause);
  const cat = (re: RegExp, lui: number) => ({ lui, left: c.replace(re, ' ') });
  if (/\b(?:kemarin|kemaren) lusa\b/.test(c)) return cat(/\b(?:kemarin|kemaren) lusa\b/g, 2);
  if (/\b(?:tadi malam|semalam|kemarin malam|kemaren malam)\b/.test(c)) {
    return cat(/\b(?:tadi malam|semalam|kemarin malam|kemaren malam)\b/g, 1);
  }
  if (/\b(?:kemarin|kemaren|kmrn|kmarin)\b/.test(c)) return cat(/\b(?:kemarin|kemaren|kmrn|kmarin)\b/g, 1);
  const today = /\b(?:hari ini|tadi pagi|tadi siang|tadi sore|pagi ini|siang ini|sore ini|malam ini|barusan|tadi)\b/;
  if (today.test(c)) return cat(new RegExp(today.source, 'g'), 0);
  const ago = /\b(\d+)\s*hari\s+(?:yang\s+)?lalu\b/.exec(c);
  if (ago !== null) {
    const n = Number(ago[1]);
    if (Number.isFinite(n) && n >= 0 && n <= MAX_BACK) return cat(/\b\d+\s*hari\s+(?:yang\s+)?lalu\b/g, n);
  }
  return { lui: null, left: c };
}

const MONTHS: Readonly<Record<string, number>> = {
  januari: 1, jan: 1, februari: 2, feb: 2, maret: 3, mar: 3, april: 4, apr: 4, mei: 5,
  juni: 6, jun: 6, juli: 7, jul: 7, agustus: 8, agu: 8, agt: 8, agst: 8, september: 9, sept: 9, sep: 9,
  oktober: 10, okt: 10, november: 11, nov: 11, desember: 12, des: 12,
};
const MONTH_ALT = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|');
const SLASH_DATE = /\b(?:(?:tgl|tanggal)\.?\s*)?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/;
const NAMED_DATE = new RegExp(String.raw`\b(?:(?:tgl|tanggal)\.?\s*)?(\d{1,2})\s+(${MONTH_ALT})\b(?:\s+(\d{4}))?`);

/** "3/11", "tgl 3/11" (ngày/tháng như tiếng Việt), "3 november", "tanggal 3 nov 2026". */
function splitExplicitDateId(clause: string, today: string): { readonly date: string | null; readonly left: string } {
  const s = SLASH_DATE.exec(clause);
  const n = s === null ? NAMED_DATE.exec(clause) : null;
  const m = s ?? n;
  if (m === null) return { date: null, left: clause };
  const thang = s !== null ? Number(s[2]) : (MONTHS[m[2] ?? ''] ?? 0);
  const date = pastDate(Number(m[1]), thang, m[3] !== undefined ? Number(m[3]) : undefined, today);
  if (date === null) return { date: null, left: clause };
  return { date, left: clause.replace(m[0], ' ') };
}

/** "senin", "hari jumat", "sabtu lalu" → ngày gần nhất đã qua. */
function splitWeekdayId(clause: string, today: string): { readonly date: string | null; readonly left: string } {
  for (const [re, d] of DAYS_ID) {
    const m = re.exec(clause);
    if (m === null) continue;
    const left = clause
      .replace(m[0], ' ')
      .replace(/\b(?:hari)\s+(?=\s|$)/, ' ');
    return { date: lastWeekday(today, Number(d)), left };
  }
  return { date: null, left: clause };
}

function taskNameId(original: string): string {
  const sach = original
    .replace(/\d+\s*(?:jam|j|h)\s*\d{1,2}\s*(?:menit|mnt|m)?(?![\p{L}\d])/giu, ' ')
    .replace(/\d+(?:[.,]\d+)?\s*(?:jam|menit|mnt|h|m)(?![\p{L}\d])/giu, ' ')
    .replace(/\b\d+\s*hari\s+(?:yang\s+)?lalu\b/gi, ' ')
    .replace(new RegExp(SLASH_DATE.source, 'gi'), ' ')
    .replace(new RegExp(NAMED_DATE.source, 'gi'), ' ')
    .replace(/\b(?:dari\s+|sampai\s+)?(?:(?<!\d\s*)jam|pukul|pkl)\.?\s*\d{1,2}(?:[.:]\d{2})?(?:\s*(?:pagi|siang|sore|malam))?/gi, ' ')
    .replace(
      /\b(?:kemarin lusa|kemaren lusa|kemarin malam|tadi malam|semalam|kemarin|kemaren|kmrn|hari ini|tadi pagi|tadi siang|tadi sore|pagi ini|siang ini|sore ini|malam ini|barusan|tadi)\b/gi,
      ' ',
    )
    .replace(/\b(?:hari\s+)?(?:senin|selasa|rabu|kamis|jum'?at|sabtu|ahad)\b/gi, ' ')
    .replace(/\b(?:hari\s+)?minggu\b(?!\s+(?:ini|lalu|depan|kemarin|kemaren))/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:aku|saya|gue|gw|gua|kami|kita)\s+/i, '')
    // "kemarin sore main game": cắt "kemarin" xong còn "sore" đứng đầu — buổi, không phải tên việc.
    .replace(/^(?:pagi|siang|sore|malam)\s+/i, '')
    .replace(/\s+(?:selama|sekitar|kurang lebih|kira-kira|dan|lalu)$/i, '')
    .replace(/^(?:selama|sekitar)\s+/i, '')
    .trim();
  return capitalize(sach);
}

export const ID_OPS: LangOps = {
  normalize: normalizeId,
  splitClauses: splitClausesId,
  parseMoney: parseMoneyId,
  parseMinutes: parseMinutesId,
  clockTime: clockTimeId,
  namedWeekdays: namedWeekdaysId,
  reminderText: reminderTextId,
  splitDate: splitDateId,
  splitExplicitDate: splitExplicitDateId,
  splitWeekday: splitWeekdayId,
  isPreviousMonth: (clause) => /\bbulan (?:lalu|kemarin|kemaren)\b/.test(clause),
  taskName: taskNameId,
  ambiguousDate: () => false,
};
