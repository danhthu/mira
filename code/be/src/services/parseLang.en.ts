/**
 * Cách đọc số, đơn vị, ngày cho câu TIẾNG ANH (29/11/2026). Từ vựng nằm ở
 * `parse-rules.en.json`; thuật toán ghép nằm ở `parseSentence.ts`, chung cho ba tiếng.
 *
 * Khác tiếng Việt ở mấy chỗ đáng nhớ:
 *   - Dấu chấm là dấu THẬP PHÂN ("1.5h"), dấu phẩy là dấu NGHÌN ("$1,500").
 *   - Tiền phải có dấu hiệu rõ: "$12", "12 dollars", "12 usd", "1.5k". Số trần ("lunch 12")
 *     không phải tiền — giống luật tiếng Việt đòi "k", "tr", "đ".
 *   - "m" trần sau số là PHÚT, trừ ở ô chỉ-tiền ("debt 2m" là hai triệu) — giống tiếng Việt.
 *   - Ngày "3/11" CỐ Ý không đọc: Mỹ viết tháng/ngày, Anh viết ngày/tháng. Đoán sai là ghi
 *     vào một ngày người dùng không nói, nên mảnh đó trả về "chưa hiểu". Viết "nov 3" thì đọc.
 *   - Tên thứ viết tắt ("sat", "sun") chỉ nhận trong câu đặt nhắc: trong câu kể việc,
 *     "sat with the kids" là ngồi chơi với con, không phải thứ bảy.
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
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  eleven: '11',
  twelve: '12',
  fifteen: '15',
  twenty: '20',
  thirty: '30',
  forty: '40',
  'forty-five': '45',
  'forty five': '45',
  fifty: '50',
  sixty: '60',
  ninety: '90',
};
const NUMBER_WORD_RE = new RegExp(
  `\\b(${Object.keys(NUMBER_WORDS)
    .sort((a, b) => b.length - a.length)
    .join('|')})[\\s-]+(hours?|hrs?|minutes?|mins?)\\b`,
  'gi',
);

/**
 * "half an hour" → "30 min", "an hour and a half" → "1.5 hours", "two hours" → "2 hours".
 * Cùng ý với `normalizeColloquial` của tiếng Việt: viết lại câu, không dạy luật thêm ngoại lệ.
 *
 * Phủ định của tâm trạng cũng viết lại ở đây: "not happy" thành "unhappy", vì luật vui xét
 * TRƯỚC luật buồn, và chữ "happy" trong "not happy" sẽ ra một viên kẹo.
 */
function normalizeEn(cau: string): string {
  return cau
    .replace(/\b(?:an|one|1)\s+hour\s+and\s+a\s+half\b/gi, '1.5 hours')
    .replace(/\b(\d+)\s+and\s+a\s+half\s+(hours?|hrs?)\b/gi, '$1.5 $2')
    .replace(/\b(\d+)\s+(hours?|hrs?)\s+and\s+a\s+half\b/gi, '$1.5 $2')
    .replace(/\bhalf\s+(?:an?\s+)?hour\b/gi, '30 min')
    .replace(/\ba\s+quarter\s+(?:of\s+an\s+)?hour\b/gi, '15 min')
    .replace(/\b(?:an|a)\s+(hour|minute)\b/gi, '1 $1')
    .replace(NUMBER_WORD_RE, (_all, w: string, u: string) => `${NUMBER_WORDS[w.toLowerCase()] ?? w} ${u}`)
    // "1m2" = 1.2m, "1k5" = 1.5k, "1b2" = 1.2b: cách viết liền chung ba tiếng.
    .replace(/(\d+)([mkb])(\d{1,2})(?![\p{L}\d])/giu, '$1.$3$2')
    .replace(
      /\b(?:not|isn't|isnt|wasn't|wasnt|not\s+so|not\s+very|not\s+feeling|never)\s+(?:happy|good|great|fine|ok|okay|well)\b/gi,
      'unhappy',
    );
}

/**
 * Tách ở dấu phẩy, chấm phẩy, "then". Ở "and" thì chỉ tách khi mọi mảnh đều có số
 * (`splitOnAnd`): "played with the kids and my wife 1 hour" vẫn là một mục.
 * Dấu phẩy giữa hai chữ số là dấu nghìn ("$1,500"), không phải dấu ngắt.
 */
const splitClausesEn = (cau: string): readonly string[] =>
  splitOnAnd(
    cau
      .split(/;|\b(?:and\s+)?then\b|(?<!\d),|,(?!\d)/i)
      .map((s) => s.trim())
      .filter((s) => s !== ''),
    /\s+and\s+/i,
  ).slice(0, 6);

/**
 * "1,500.50" → 1500.5: dấu phẩy trước đúng ba chữ số là dấu nghìn. Còn "1,5m" (người Việt,
 * người Indonesia gõ trong app tiếng Anh) thì dấu phẩy là thập phân — cách viết k/m/b được
 * chốt chung cho cả ba tiếng.
 */
const toNumber = (s: string): number =>
  /^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(s) ? Number(s.replace(/,/g, '')) : Number(s.replace(',', '.'));
const NUM = String.raw`\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:[.,]\d+)?`;

const multiplier = (unit: string | undefined): number => {
  switch (unit) {
    case 'k':
    case 'thousand':
    case 'grand':
      return 1_000;
    case 'm':
    case 'mil':
    case 'million':
      return 1_000_000;
    case 'b':
    case 'bn':
    case 'billion':
      return 1_000_000_000;
    default:
      return 1;
  }
};

const DOLLAR_BEFORE = new RegExp(String.raw`\$\s*(${NUM})\s*(k|m|b|mil|million|bn|billion)?\b`);
const DOLLAR_AFTER = new RegExp(String.raw`(${NUM})\s*\$`);
/**
 * k = nghìn, m = triệu, b = tỷ (chung ba tiếng). "m" có phần thập phân ("1.5m") luôn là tiền;
 * "m" sau số nguyên chỉ là triệu ở ô chỉ-tiền (`UNIT_WITH_M`), còn lại là phút.
 */
const UNIT_STRICT = new RegExp(
  String.raw`(${NUM})\s*(k|b|thousand|grand|mil|million|bn|billion|dollars?|usd|bucks?)\b|(\d+[.,]\d+)\s*(m)\b`,
);
const UNIT_WITH_M = new RegExp(
  String.raw`(${NUM})\s*(k|b|thousand|grand|m|mil|million|bn|billion|dollars?|usd|bucks?)\b`,
);

/**
 * Tiền theo đơn vị đang dùng (đô la, hoặc đơn vị người dùng chọn). Đô la không có xu:
 * "$4.50" thành 5 — giống `web/src/lib/currency.ts`.
 */
function parseMoneyEn(clause: string, nhanM: boolean): number | null {
  const d = DOLLAR_BEFORE.exec(clause);
  if (d !== null) {
    const so = toNumber(d[1] ?? '');
    return Number.isFinite(so) ? Math.round(so * multiplier(d[2])) : null;
  }
  const a = DOLLAR_AFTER.exec(clause);
  if (a !== null) {
    const so = toNumber(a[1] ?? '');
    return Number.isFinite(so) ? Math.round(so) : null;
  }
  const u = (nhanM ? UNIT_WITH_M : UNIT_STRICT).exec(clause);
  if (u === null) return null;
  const so = toNumber(u[1] ?? u[3] ?? '');
  return Number.isFinite(so) ? Math.round(so * multiplier(u[2] ?? u[4])) : null;
}

/**
 * "2 hours" → 120, "1.5h" → 90, "1h30" → 90, "1 hour 30 min" → 90, "45 min" → 45, "30m" → 30.
 * Chữ "hours"/"minutes" đi trước chữ "h"/"m" trần, như bên tiếng Việt.
 */
function parseMinutesEn(clause: string): number | null {
  const hm =
    /(\d+)\s*(?:h|hrs?|hours?)\s*(?:and\s+)?(\d{1,2})\s*(?:m|mins?|minutes?)\b/.exec(clause) ??
    /\b(\d+)h(\d{2})\b/.exec(clause);
  if (hm !== null) return Number(hm[1]) * 60 + Number(hm[2]);

  const hours = /(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)\b/.exec(clause);
  if (hours !== null) return Math.round(Number(hours[1]) * 60);
  const mins = /(\d+)\s*(?:minutes?|mins?)\b/.exec(clause);
  if (mins !== null) return Number(mins[1]);

  const h = /(\d+(?:\.\d+)?)\s*h\b/.exec(clause);
  if (h !== null) return Math.round(Number(h[1]) * 60);
  // Không nhận "5m" sau dấu thập phân: "1.5m" là một triệu rưỡi.
  const m = /(?<![\d.,])(\d+)\s*m\b/.exec(clause);
  if (m !== null) return Number(m[1]);
  return null;
}

/** Buổi trong câu đặt nhắc khi giờ không kèm am/pm: "at 8 tonight", "9:30 in the evening". */
function partOfDay(clause: string): 'am' | 'pm' | null {
  if (/\b(tonight|in the evening|this evening|at night|in the afternoon|this afternoon)\b/.test(clause)) return 'pm';
  if (/\b(in the morning|this morning|every morning)\b/.test(clause)) return 'am';
  if (/\b(every night|every evening)\b/.test(clause)) return 'pm';
  return null;
}

/**
 * Giờ đồng hồ: "9pm", "9:30 pm", "21:00", "8h", "8 o'clock", "at 8". KHÔNG nhận "2 hours":
 * "remind me 2 hours" không phải lời nhắc lúc 2 giờ sáng.
 */
function clockTimeEn(clause: string): string | null {
  const ap = /\b(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m\.?|p\.?m\.?)(?![a-z])/.exec(clause);
  if (ap !== null) {
    const gio = Number(ap[1]);
    if (gio < 1 || gio > 12) return null;
    return hhmm(to24h(gio, (ap[3] ?? '').startsWith('a') ? 'am' : 'pm'), Number(ap[2] ?? '0'));
  }
  const m =
    /\b(\d{1,2}):(\d{2})\b/.exec(clause) ??
    /\b(\d{1,2})\s*h(\d{2})?\b/.exec(clause) ??
    /\b(\d{1,2})\s*o'?clock\b/.exec(clause) ??
    /\bat\s+(\d{1,2})\b(?!\s*(?:hours?|hrs?|minutes?|mins?|[:.]))/.exec(clause);
  if (m === null) return null;
  const gio = Number(m[1]);
  const buoi = partOfDay(clause);
  return hhmm(gio <= 12 ? to24h(gio, buoi) : gio, Number(m[2] ?? '0'));
}

const DAY_FULL: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bmondays?\b/, '1'],
  [/\btuesdays?\b/, '2'],
  [/\bwednesdays?\b/, '3'],
  [/\bthursdays?\b/, '4'],
  [/\bfridays?\b/, '5'],
  [/\bsaturdays?\b/, '6'],
  [/\bsundays?\b/, '7'],
];
const DAY_SHORT: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bmon\b/, '1'],
  [/\btues?\b/, '2'],
  [/\bwed\b/, '3'],
  [/\bthu(?:rs?)?\b/, '4'],
  [/\bfri\b/, '5'],
  [/\bsat\b/, '6'],
  [/\bsun\b/, '7'],
];

function namedWeekdaysEn(clause: string): ReadonlySet<string> {
  const ds = new Set<string>();
  for (const [re, d] of [...DAY_FULL, ...DAY_SHORT]) if (re.test(clause)) ds.add(d);
  return ds;
}

const DAY_NAMES_RE = /\b(?:every\s+|on\s+)?(?:mondays?|tuesdays?|wednesdays?|thursdays?|fridays?|saturdays?|sundays?|mon|tues?|wed|thu(?:rs?)?|fri|sat|sun)\b/gi;

/** "remind me to take medicine at 9pm every day" → "Take medicine". */
function reminderTextEn(original: string): string | null {
  const sach = original
    .replace(/[‘’]/g, "'")
    .replace(/\b(?:please\s+)?(?:set\s+(?:up\s+)?(?:an?\s+)?)?(?:reminders?|alarms?)(?:\s+(?:for|to))?\b/gi, ' ')
    .replace(/\bremind\s+(?:me|us)(?:\s+to)?\b/gi, ' ')
    .replace(/\bremind\b/gi, ' ')
    .replace(/\b(?:at\s+)?\d{1,2}(?:[:.]\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)(?![a-z])/gi, ' ')
    .replace(/\b(?:at\s+)?\d{1,2}:\d{2}\b/gi, ' ')
    .replace(/\b(?:at\s+)?\d{1,2}\s*o'?clock\b/gi, ' ')
    .replace(/\b(?:at\s+)?\d{1,2}\s*h(?:\d{2})?\b/gi, ' ')
    .replace(/\bat\s+\d{1,2}\b/gi, ' ')
    .replace(
      /\b(?:every\s*day|daily|each\s+day|every\s+weekday|on\s+weekdays|weekdays|workdays|on\s+weekends|every\s+weekend|weekends?|monday\s+(?:to|through)\s+friday|mon-fri)\b/gi,
      ' ',
    )
    .replace(DAY_NAMES_RE, ' ')
    .replace(/\b(?:tonight|in the (?:morning|afternoon|evening)|at night|this (?:morning|afternoon|evening)|every (?:morning|night|evening))\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:to|and|on)\s+/i, '')
    .replace(/\s+(?:and|on|at|every|to)$/i, '')
    .trim();
  if (sach.length < 2) return null;
  return capitalize(sach);
}

/**
 * Giờ đồng hồ trong câu kể việc: cắt đi để "9am" không bị đọc thành 9 phút ("m" trần).
 * "worked 9am to 5pm" mất cả hai, và mảnh không có thời lượng — đúng hơn là đọc sai.
 */
const stripClockEn = (s: string): string =>
  s
    .replace(/\b(?:at\s+|from\s+|to\s+|until\s+|till\s+)?\d{1,2}(?:[:.]\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)(?![a-z])/g, ' ')
    .replace(/\b(?:at\s+|from\s+|to\s+|until\s+)?\d{1,2}:\d{2}\b/g, ' ');

function splitDateEn(clause: string): { readonly lui: number | null; readonly left: string } {
  const c = stripClockEn(clause);
  const cat = (re: RegExp, lui: number) => ({ lui, left: c.replace(re, ' ') });
  if (/\bthe day before yesterday\b/.test(c)) return cat(/\bthe day before yesterday\b/g, 2);
  if (/\byesterday\b/.test(c)) return cat(/\byesterday\b/g, 1);
  if (/\blast night\b/.test(c)) return cat(/\blast night\b/g, 1);
  if (/\b(today|tonight|this (?:morning|afternoon|evening))\b/.test(c)) {
    return cat(/\b(today|tonight|this (?:morning|afternoon|evening))\b/g, 0);
  }
  const ago = /\b(\d+)\s*days?\s+ago\b/.exec(c);
  if (ago !== null) {
    const n = Number(ago[1]);
    if (Number.isFinite(n) && n >= 0 && n <= MAX_BACK) return cat(/\b\d+\s*days?\s+ago\b/g, n);
  }
  return { lui: null, left: c };
}

const MONTHS: Readonly<Record<string, number>> = {
  january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3, april: 4, apr: 4, may: 5,
  june: 6, jun: 6, july: 7, jul: 7, august: 8, aug: 8, september: 9, sept: 9, sep: 9,
  october: 10, oct: 10, november: 11, nov: 11, december: 12, dec: 12,
};
const MONTH_ALT = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|');
/** Sau số ngày không được là đơn vị: "march 2 hours" là hai tiếng, không phải ngày 2/3. */
const NOT_UNIT = String.raw`(?!\s*(?:h|hrs?|hours?|m|mins?|minutes?|k|dollars?|usd|bucks?)\b)`;
const MONTH_DAY = new RegExp(
  String.raw`\b(?:on\s+)?(${MONTH_ALT})\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b${NOT_UNIT}(?:,?\s+(\d{4}))?`,
);
const DAY_MONTH = new RegExp(
  String.raw`\b(?:on\s+)?(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?(${MONTH_ALT})\b\.?(?:\s+(\d{4}))?`,
);

/** "nov 3", "3 nov", "november 3rd, 2026", "the 3rd of november". */
function splitExplicitDateEn(clause: string, today: string): { readonly date: string | null; readonly left: string } {
  const md = MONTH_DAY.exec(clause);
  const dm = md === null ? DAY_MONTH.exec(clause) : null;
  const m = md ?? dm;
  if (m === null) return { date: null, left: clause };
  const [ngay, thang] = md !== null ? [Number(md[2]), MONTHS[md[1] ?? ''] ?? 0] : [Number(m[1]), MONTHS[m[2] ?? ''] ?? 0];
  const nam = m[3] !== undefined ? Number(m[3]) : undefined;
  const date = pastDate(ngay, thang, nam, today);
  if (date === null) return { date: null, left: clause };
  return { date, left: clause.replace(m[0], ' ') };
}

const WEEKDAY_EN = /\b(?:last\s+|on\s+|this\s+past\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/;
const WEEKDAY_ISO: Readonly<Record<string, number>> = {
  monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6, sunday: 7,
};

/** "on monday", "last friday" → ngày gần nhất đã qua. Chỉ tên đầy đủ, xem đầu file. */
function splitWeekdayEn(clause: string, today: string): { readonly date: string | null; readonly left: string } {
  const m = WEEKDAY_EN.exec(clause);
  if (m === null) return { date: null, left: clause };
  return { date: lastWeekday(today, WEEKDAY_ISO[m[1] ?? ''] ?? 1), left: clause.replace(m[0], ' ') };
}

/** Tên việc từ câu gốc: cắt thời lượng, ngày, giờ đồng hồ, đại từ đầu câu, giới từ thừa. */
function taskNameEn(original: string): string {
  const sach = original
    .replace(/\d+\s*(?:h|hrs?|hours?)\s*(?:and\s+)?\d{1,2}\s*(?:m|mins?|minutes?)(?![\p{L}\d])/giu, ' ')
    .replace(/\d+h\d{2}(?![\p{L}\d])/giu, ' ')
    .replace(/\d+(?:\.\d+)?\s*(?:hours?|hrs?|h|minutes?|mins?|m)(?![\p{L}\d])/giu, ' ')
    .replace(/\b\d+\s*days?\s+ago\b/gi, ' ')
    .replace(/\b(?:the day before yesterday|yesterday|today|tonight|last night|this (?:morning|afternoon|evening))\b/gi, ' ')
    .replace(/\b(?:last\s+|on\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi, ' ')
    .replace(new RegExp(MONTH_DAY.source, 'gi'), ' ')
    .replace(new RegExp(DAY_MONTH.source, 'gi'), ' ')
    .replace(/\b(?:at\s+|from\s+|to\s+|until\s+)?\d{1,2}(?:[:.]\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)(?![a-z])/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:i|we|i've|i have|we have|i was|we were|i spent|we spent|spent)\s+/i, '')
    .replace(/\s+(?:for|about|around|roughly|and|then|of|in)$/i, '')
    .replace(/^(?:for|about|around|on)\s+/i, '')
    .trim();
  return capitalize(sach);
}

export const EN_OPS: LangOps = {
  normalize: normalizeEn,
  splitClauses: splitClausesEn,
  parseMoney: parseMoneyEn,
  parseMinutes: parseMinutesEn,
  clockTime: clockTimeEn,
  namedWeekdays: namedWeekdaysEn,
  reminderText: reminderTextEn,
  splitDate: splitDateEn,
  splitExplicitDate: splitExplicitDateEn,
  splitWeekday: splitWeekdayEn,
  isPreviousMonth: (clause) => /\blast month\b/.test(clause),
  taskName: taskNameEn,
  ambiguousDate: (clause) => /\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/.test(clause),
};
