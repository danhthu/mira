/**
 * Phần dùng chung của tầng đọc câu cho cả ba tiếng (29/11/2026).
 *
 * Tầng đọc câu tách làm hai lớp:
 *   - TỪ VỰNG nằm ở file JSON, mỗi tiếng một file cùng cấu trúc: `parse-rules.json` (vi),
 *     `parse-rules.en.json`, `parse-rules.id.json`. Kiểu `RulesFile` dưới đây là khuôn chung;
 *     file nào lệch khuôn thì tsc báo ở `parseSentence.ts`.
 *   - CÁCH ĐỌC SỐ, ĐƠN VỊ, NGÀY nằm trong mã, mỗi tiếng một bộ `LangOps`: "2 tiếng" với
 *     "2 hours" với "2 jam", "350k" với "$12" với "45rb". Thuật toán ghép chúng lại (thứ tự
 *     các nhánh, luật cứng) chỉ có MỘT bản ở `parseSentence.ts`, chung cho cả ba tiếng.
 */

/** Khuôn chung của ba file luật. Chỉ liệt kê trường mã đọc tới; trường `$...` là chú thích. */
export interface RulesFile {
  readonly goldenHours: boolean;
  readonly defaultBucket: string;
  readonly bucketKeywords: ReadonlyArray<{
    readonly bucket: string;
    readonly golden: boolean;
    readonly words: readonly string[];
  }>;
  readonly moneyKeywords: ReadonlyArray<{
    readonly cell: string;
    readonly adds: boolean;
    readonly moneyOnly: boolean;
    readonly words: readonly string[];
  }>;
  readonly cashWithdrawal: {
    readonly words: readonly string[];
    readonly cell: string;
    readonly adds: boolean;
  };
  readonly mood: {
    readonly wish: readonly string[];
    readonly happy: readonly string[];
    readonly sad: readonly string[];
  };
  readonly reminder: {
    readonly words: readonly string[];
    readonly everyDay: readonly string[];
    readonly weekdays: readonly string[];
    readonly weekends: readonly string[];
  };
  readonly question: {
    readonly questionMarks: readonly string[];
    readonly topics: ReadonlyArray<{ readonly code: string; readonly words: readonly string[] }>;
  };
  readonly notSupported: {
    readonly items: ReadonlyArray<{ readonly words: readonly string[]; readonly why: string }>;
  };
  readonly notRecorded: ReadonlyArray<{ readonly words: readonly string[]; readonly why: string }>;
  readonly moneyWithoutCell: { readonly why: string };
}

/**
 * Những gì đổi theo tiếng: đọc số, đơn vị, ngày, giờ đồng hồ, và cắt tên việc.
 *
 * Mọi hàm nhận câu ĐÃ BỎ DẤU và hạ chữ thường (`stripDiacritics`), trừ `normalize`,
 * `reminderText` và `taskName` — ba hàm này làm trên câu gốc để giữ nguyên chữ người gõ.
 */
export interface LangOps {
  /** Viết lại cách nói thường ngày ("nửa tiếng", "half an hour") về dạng luật đọc được. */
  normalize(cau: string): string;
  /** Tách câu thành mảnh. */
  splitClauses(cau: string): readonly string[];
  /**
   * Số tiền, theo đơn vị đang dùng (đồng, đô, rupiah). `nhanM` cho phép "m" trần là triệu —
   * chỉ ở những ô không bao giờ đo bằng phút.
   */
  parseMoney(clause: string, nhanM: boolean): number | null;
  /** Thời lượng, theo phút. */
  parseMinutes(clause: string): number | null;
  /** Giờ đồng hồ trong câu đặt nhắc, "HH:MM". */
  clockTime(clause: string): string | null;
  /** Các thứ gọi đích danh trong câu đặt nhắc, theo ISO (1 = thứ hai … 7 = chủ nhật). */
  namedWeekdays(clause: string): ReadonlySet<string>;
  /** Nội dung lời nhắc: phần câu gốc còn lại sau khi cắt từ khoá, giờ, thứ. */
  reminderText(original: string): string | null;
  /** "hôm qua", "yesterday", "kemarin"… → số ngày lùi, và mảnh đã cắt cụm đó. */
  splitDate(clause: string): { readonly lui: number | null; readonly left: string };
  /** Ngày viết thẳng ("3/11", "nov 3"). Không bao giờ ở tương lai. */
  splitExplicitDate(clause: string, today: string): { readonly date: string | null; readonly left: string };
  /** Tên thứ trong tuần → ngày gần nhất đã qua, kể cả hôm nay. */
  splitWeekday(clause: string, today: string): { readonly date: string | null; readonly left: string };
  /** "tháng trước", "last month", "bulan lalu". */
  isPreviousMonth(clause: string): boolean;
  /** Tên việc từ câu gốc. Trả '' khi cắt xong không còn chữ nào. */
  taskName(original: string): string;
  /**
   * Mảnh có ngày viết theo kiểu tiếng này CỐ Ý không đoán (vd "3/11" trong tiếng Anh: 3 tháng
   * 11 hay 11 tháng 3?). Mảnh đó thành "chưa hiểu" thay vì lặng lẽ ghi vào hôm nay, và câu
   * không được thử lại bằng bộ tiếng Việt — bộ đó sẽ đoán thay, theo kiểu Việt.
   */
  ambiguousDate(clause: string): boolean;
}

/**
 * Bỏ dấu để so khớp, vì người ta gõ "ngu" lẫn "ngủ".
 *
 * **HẠ CHỮ THƯỜNG TRƯỚC, BỎ DẤU SAU.** "Đ" hoa là U+0110, một ký tự riêng không tách
 * được bằng NFD, nên nó không rơi vào lớp dấu thanh ở dưới. Hạ chữ sau cùng thì `đ` →
 * `d` đã chạy xong từ trước và "Đ" còn nguyên: câu "Đi làm 8 tiếng" ra "đi lam 8 tieng",
 * từ khoá `di lam` không khớp, và cả câu rơi xuống LLM.
 *
 * Mà người ta viết hoa chữ đầu câu — "Đi làm", "Đón con", "Đọc sách" — nên lỗi này ăn
 * đúng vào những câu hay gõ nhất.
 *
 * Dấu nháy cong (’) đổi về nháy thẳng: bàn phím điện thoại gõ "I’m", từ khoá viết "i'm".
 */
export const stripDiacritics = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[‘’]/g, "'");

/** Chữ đặc biệt của biểu thức chính quy, phòng khi ai đó gõ nhầm vào file luật. */
export const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Dựng biểu thức khớp theo RANH GIỚI TỪ từ một danh sách từ khoá.
 *
 * Từ dài xếp trước từ ngắn, để "tap the duc" không bị "the duc" nuốt mất phần đầu khi
 * cả hai cùng nằm trong một nhóm.
 */
export const buildRegex = (wordList: readonly string[]): RegExp =>
  new RegExp(`\\b(${[...wordList].sort((a, b) => b.length - a.length).map(escapeRe).join('|')})\\b`);

export const addDaysTo = (date: string, so: number): string => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + so);
  return d.toISOString().slice(0, 10);
};

/** Thứ theo ISO: thứ hai là 1, chủ nhật là 7. */
export const isoWeekday = (date: string): number => {
  const d = new Date(`${date}T00:00:00Z`);
  return ((d.getUTCDay() + 6) % 7) + 1;
};

/** Xa nhất cho phép lùi. Quá một năm thì gần như chắc là gõ sai, không phải ý thật. */
export const MAX_BACK = 365;

/** "tháng trước" → tháng liền trước của `thang` (YYYY-MM). */
export function previousMonth(thang: string): string {
  const nam = Number(thang.slice(0, 4));
  const thg = Number(thang.slice(5, 7));
  return thg === 1 ? `${nam - 1}-12` : `${nam}-${String(thg - 1).padStart(2, '0')}`;
}

/**
 * Ngày từ ngày + tháng (năm tuỳ chọn), không bao giờ ở tương lai.
 *
 * Năm không ghi mà ngày rơi vào tương lai → hiểu là năm ngoái: đây là nhật ký, người ta kể
 * việc đã làm. Ngày không có thật (31/2) thì null — `Date` tự trượt sang tháng sau, đừng đoán.
 */
export function pastDate(d: number, thang: number, nam: number | undefined, today: string): string | null {
  if (d < 1 || d > 31 || thang < 1 || thang > 12) return null;
  const namNay = Number(today.slice(0, 4));
  const lam = (y: number): string => `${y}-${String(thang).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  let date = lam(nam ?? namNay);
  if (nam === undefined && date > today) date = lam(namNay - 1);
  if (date > today) return null;
  const kiem = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(kiem.getTime()) || kiem.toISOString().slice(0, 10) !== date) return null;
  return date;
}

/** Ngày gần nhất đã qua (kể cả hôm nay) có thứ ISO `dich`. */
export const lastWeekday = (today: string, dich: number): string =>
  addDaysTo(today, -((isoWeekday(today) - dich + 7) % 7));

/**
 * Tách tiếp ở "and" / "dan" — NHƯNG CHỈ KHI MỌI MẢNH ĐỀU CÓ SỐ.
 *
 * "worked 8 hours and gym 1 hour" không tách thì mất hẳn "gym 1 hour", lặng lẽ. Còn "played
 * with the kids and my wife 1 hour" mà tách thì mảnh đầu không có số giờ — chính lý do bên
 * tiếng Việt không tách ở "và". Đòi mọi mảnh có số là giữ được cả hai.
 */
export function splitOnAnd(parts: readonly string[], word: RegExp): string[] {
  return parts.flatMap((p) => {
    const manh = p.split(word).map((s) => s.trim());
    return manh.length > 1 && manh.every((s) => /\d/.test(s)) ? manh : [p];
  });
}

/** Viết hoa chữ đầu; chuỗi rỗng giữ rỗng. */
export const capitalize = (s: string): string => (s === '' ? '' : s.charAt(0).toUpperCase() + s.slice(1));

/**
 * Giờ đồng hồ 12 giờ → 24 giờ theo buổi.
 *   'am' : 12 → 0          'pm' : 1–11 → 13–23
 *   'noon': 1–4 → 13–16 (1 giờ trưa là 13 giờ), 11, 12 giữ nguyên
 *   'night': như 'pm', và 12 → 0
 */
export function to24h(gio: number, buoi: 'am' | 'pm' | 'noon' | 'night' | null): number {
  if (buoi === 'am') return gio === 12 ? 0 : gio;
  if (buoi === 'pm') return gio < 12 ? gio + 12 : gio;
  if (buoi === 'noon') return gio >= 1 && gio <= 4 ? gio + 12 : gio;
  if (buoi === 'night') return gio === 12 ? 0 : gio < 12 ? gio + 12 : gio;
  return gio;
}

export const hhmm = (gio: number, phut: number): string | null =>
  !Number.isInteger(gio) || gio < 0 || gio > 23 || phut < 0 || phut > 59
    ? null
    : `${String(gio).padStart(2, '0')}:${String(phut).padStart(2, '0')}`;
