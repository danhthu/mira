/**
 * Từng tuần: số của mười hai tuần gần nhất, và một câu nói thật xu hướng.
 *
 * ──────────────────────── VÌ SAO KHÔNG SO TUẦN NÀY VỚI TUẦN TRƯỚC ────────────────────────
 *
 * Giả lập 27/11/2026 (`code/tools/thay-doi.mjs`, 300 người × 26 tuần): câu "tuần này so với
 * tuần trước" chỉ đúng chiều với giờ lãng phí thật **45%** số lần, và lật chiều nửa số tuần.
 * Tung đồng xu còn đỡ hơn. Ba lý do, và mỗi lý do một cách chữa ở file này:
 *
 *   1. Nhiễu tuần — một tuần ốm, một tuần đi chơi. Chữa: so BỐN tuần gần nhất với bốn
 *      tuần trước đó. Lật chiều còn 8–10%.
 *   2. Ghi thưa — tuần ghi hai ngày thì tổng nhỏ, app khen "ít hơn" mà thật ra chỉ là ghi
 *      ít (14% số câu là khen giả). Chữa: tính trung bình MỖI NGÀY CÓ GHI, và bỏ tuần ghi
 *      dưới hai ngày.
 *   3. Tuần nặng — số tăng vì đời, không vì người. Chữa: bốn tuần gần nhất mà nửa số tuần
 *      có hạt muối nhiều hơn kẹo thì không nói "tệ hơn".
 *
 * ──────────────────────── "NGÀY CÓ GHI" ĐẾM THẾ NÀO ────────────────────────
 *
 * Nếp tự ghi giờ làm năm ngày một tuần. Đếm cả những ngày đó thì một người chỉ gõ "lướt
 * điện thoại" hai buổi sẽ có lãng phí chia năm — lại là khen giả. Nên ngày có ghi của ba
 * nhóm gia đình, cá nhân, lãng phí chỉ đếm ngày người dùng TỰ ghi; công việc thì đếm mọi
 * ngày có giờ làm, kể cả do nếp.
 */
import type { Moment, MoneyEntry, TimeBucket, TimeEntry } from '@mira/contract';
import { addDays } from './date';

export type WeekView = 'waste' | 'family' | 'own' | 'work' | 'wastedMoney';

export interface WeekPoint {
  /** Thứ hai đầu tuần. */
  readonly week: string;
  /** Số ngày có ghi dùng làm mẫu số của góc nhìn này. 0 với tiền. */
  readonly days: number;
  /** Giá trị của góc nhìn: phút/ngày, phần nghìn (own), hay VND cả tuần (tiền). null = không đủ để vẽ. */
  readonly value: number | null;
  /** Tuần có hạt muối nhiều hơn kẹo. */
  readonly hard: boolean;
  /** Tuần đang chạy: vẽ nhạt, không tính vào xu hướng. */
  readonly partial: boolean;
}

/** Tuần ghi ít hơn ngần này ngày thì không vẽ, không tính. */
export const MIN_DAYS = 2;

/** Hạt muối nhiều hơn kẹo, và có ít nhất một hạt muối. */
export function isHardWeek(moments: readonly Pick<Moment, 'kind'>[]): boolean {
  const salt = moments.filter((m) => m.kind === 'salt').length;
  return salt >= 1 && salt > moments.length - salt;
}

const inWeek = (date: string, week: string): boolean => date >= week && date <= addDays(week, 6);

/** Mười hai (hay `count`) thứ hai, cũ nhất trước, tuần chứa `currentWeek` cuối cùng. */
export function weekStarts(currentWeek: string, count = 12): string[] {
  return Array.from({ length: count }, (_, i) => addDays(currentWeek, -7 * (count - 1 - i)));
}

export function weeklySeries(
  view: WeekView,
  weeks: readonly string[],
  currentWeek: string,
  entries: readonly TimeEntry[],
  moments: readonly Moment[],
  money: readonly MoneyEntry[] = [],
): WeekPoint[] {
  return weeks.map((week) => {
    const e = entries.filter((x) => inWeek(x.date, week));
    const hard = isHardWeek(moments.filter((m) => inWeek(m.date, week)));
    const partial = week === currentWeek;
    const base = { week, hard, partial };

    if (view === 'wastedMoney') {
      // Tuần không ghi khoản tiền NÀO thì chưa có số, không phải 0đ lãng phí: không thì
      // tuần quên ghi thành tuần được khen (đúng kiểu khen giả của thay-doi.mjs).
      const tuan = money.filter((m) => inWeek(m.date, week));
      const tien = tuan.filter((m) => m.cell === 'wastedMoney');
      return {
        ...base,
        days: new Set(tuan.map((m) => m.date)).size,
        // Cùng luật ghi thưa với giờ: tuần chỉ có khoản của một ngày thì chưa đủ để nói.
        value:
          new Set(tuan.map((m) => m.date)).size < MIN_DAYS
            ? null
            : tien.reduce((t, m) => t + m.amount, 0),
      };
    }

    const handDays = new Set(e.filter((x) => x.routineId === null).map((x) => x.date)).size;
    if (view === 'own') {
      const logged = e.reduce((t, x) => t + x.minutes, 0);
      const own = e
        .filter((x) => x.bucket === 'family' || x.bucket === 'personal')
        .reduce((t, x) => t + x.minutes, 0);
      return {
        ...base,
        days: handDays,
        value: handDays < MIN_DAYS || logged === 0 ? null : Math.round((own * 1000) / logged),
      };
    }

    const bucket: TimeBucket = view;
    const rows = e.filter((x) => x.bucket === bucket);
    const days = bucket === 'work' ? new Set(rows.map((x) => x.date)).size : handDays;
    const total = rows.reduce((t, x) => t + x.minutes, 0);
    return { ...base, days, value: days < MIN_DAYS ? null : Math.round(total / days) };
  });
}

export interface WeekTrend {
  /** Trung bình bốn tuần gần nhất (đã xong). */
  readonly now: number;
  /** Trung bình bốn tuần trước đó. */
  readonly before: number;
  /** Chỉ số tuần (trong chuỗi) của hai cửa sổ, để biểu đồ vẽ hai vạch. */
  readonly nowWeeks: readonly number[];
  readonly beforeWeeks: readonly number[];
  /** -1 ít đi, 0 gần như bằng, 1 nhiều lên. */
  readonly dir: -1 | 0 | 1;
  /** Các tuần gần nhất phần lớn là tuần nặng. */
  readonly hard: boolean;
  /** Mỗi phía mấy tuần: 4 khi đủ, 2–3 với người mới. */
  readonly k: number;
}

/** Ít hơn ngần này tuần đủ số ở mỗi cửa sổ thì không nói gì. */
const MIN_WEEKS = 2;

/**
 * Bốn tuần gần nhất so với bốn tuần trước đó, bỏ tuần đang chạy và tuần không đủ số.
 * `threshold` cùng đơn vị với giá trị: lệch không quá ngần này là "gần như bằng".
 */
export function fourWeekTrend(series: readonly WeekPoint[], threshold: number): WeekTrend | null {
  // Chỉ tuần đã xong VÀ đủ số. Người mới có bốn tuần thì so hai với hai, không bắt chờ
  // tám tuần mới thấy gì — nhưng không bao giờ một với một: đó chính là phép so 45%.
  const valid = usableWeeks(series);
  const k = Math.min(4, Math.floor(valid.length / 2));
  if (k < MIN_WEEKS) return null;
  const a = valid.slice(-k);
  const b = valid.slice(-2 * k, -k);
  const avg = (xs: typeof valid) => xs.reduce((t, { p }) => t + (p.value ?? 0), 0) / xs.length;
  const now = avg(a);
  const before = avg(b);
  const d = now - before;
  return {
    now,
    before,
    nowWeeks: a.map(({ i }) => i),
    beforeWeeks: b.map(({ i }) => i),
    dir: Math.abs(d) <= threshold ? 0 : d < 0 ? -1 : 1,
    hard: a.filter(({ p }) => p.hard).length * 2 >= a.length,
    k,
  };
}

function usableWeeks(series: readonly WeekPoint[]) {
  return series.map((p, i) => ({ p, i })).filter(({ p }) => !p.partial && p.value !== null);
}

/** Còn mấy tuần ghi đủ nữa thì có câu xu hướng đầu tiên. 0 = đã có. */
export function weeksUntilTrend(series: readonly WeekPoint[]): number {
  return Math.max(0, MIN_WEEKS * 2 - usableWeeks(series).length);
}

/**
 * Câu nói xu hướng. `lowerIsBetter` null = không phán tốt xấu (giờ làm: nhiều hơn chưa chắc
 * là tệ). Tuần nặng mà số đi theo chiều xấu thì không trách: nói thẳng là đời đang nặng.
 */
export function trendSentence(
  t: WeekTrend,
  fmt: (n: number) => string,
  lowerIsBetter: boolean | null,
): { readonly text: string; readonly good: boolean | null } {
  const diff = fmt(Math.round(Math.abs(t.now - t.before)));
  const kk = t.k === 4 ? 'Bốn' : t.k === 3 ? 'Ba' : 'Hai';
  if (t.dir === 0) {
    return {
      text: `${kk} tuần gần đây gần như bằng ${kk.toLowerCase()} tuần trước đó.`,
      good: null,
    };
  }
  const up = t.dir === 1;
  const good = lowerIsBetter === null ? null : up !== lowerIsBetter;
  if (good === false && t.hard) {
    return {
      text: 'Mấy tuần gần đây nặng, nhiều hạt muối. Số đi lên lúc này là chuyện thường, không phải lỗi của bạn.',
      good: null,
    };
  }
  return {
    text: `${kk} tuần gần đây ${up ? 'nhiều hơn' : 'ít hơn'} ${diff} so với ${kk.toLowerCase()} tuần trước đó.`,
    good,
  };
}

export interface WeekStack {
  readonly week: string;
  /** Tổng phút cả tuần của từng nhóm. */
  readonly minutes: Readonly<Record<TimeBucket, number>>;
  readonly total: number;
  /** Ngày người dùng tự ghi (không tính nếp). */
  readonly handDays: number;
  readonly hard: boolean;
  readonly partial: boolean;
}

/**
 * Cột chồng của thẻ Từng tuần (28/11/2026): mỗi tuần một cột, bốn nhóm chồng lên nhau.
 *
 * TỔNG giờ đã ghi cả tuần, không chia ngày. Đây là bức tranh "đã ghi những gì", không phải
 * phép so xu hướng, nên không cần mẫu số "ngày có ghi". Tuần ghi thưa thì cột thấp, và cột
 * thấp nói đúng điều đó. Xu hướng lãng phí vẫn tính theo luật bốn-với-bốn ở trên (dải Lãng
 * phí của màn Thời gian).
 */
export function weeklyStack(
  weeks: readonly string[],
  currentWeek: string,
  entries: readonly TimeEntry[],
  moments: readonly Moment[],
): WeekStack[] {
  return weeks.map((week) => {
    const e = entries.filter((x) => inWeek(x.date, week));
    const minutes: Record<TimeBucket, number> = { work: 0, family: 0, personal: 0, waste: 0 };
    for (const x of e) minutes[x.bucket] += x.minutes;
    return {
      week,
      minutes,
      total: e.reduce((t, x) => t + x.minutes, 0),
      handDays: new Set(e.filter((x) => x.routineId === null).map((x) => x.date)).size,
      hard: isHardWeek(moments.filter((m) => inWeek(m.date, week))),
      partial: week === currentWeek,
    };
  });
}
