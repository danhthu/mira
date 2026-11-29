import type { HabitWeek, Moment, MoneyMonth, TimeBucket, TimeEntry } from '@mira/contract';
import { addDays, weekStartOf } from './date';
import { t } from '../i18n';

/**
 * Nhìn lại (28/11/2026, theo ý Founder): trả lời những câu persona hỏi mà app có đủ dữ
 * liệu nhưng chưa ai tính. KHÔNG thêm cột, KHÔNG thêm bảng: mọi hàm ở đây chỉ đọc giờ,
 * hạt, tiền và thói quen đã có.
 *
 *   monthColumns    Ba tháng qua mình thay đổi thế nào?
 *   wasteVsSweet    Bớt lãng phí có làm mình vui hơn không?
 *   joyPattern      Điều gì làm mình vui?
 *   habitSteadiness Thói quen có đều không?
 *   keepOrChange    Tuần tới giữ gì, đổi gì? (gợi ý, không lưu)
 *
 * LUẬT CHUNG: thiếu số thì trả null, không đoán. Mỗi hàm ghi rõ ngưỡng "đủ số" của nó;
 * các ngưỡng này đặt tay, chưa kiểm với người dùng thật.
 */

/** Ít hơn số ngày ghi này thì một tháng không đủ để tính giờ mỗi tuần. */
export const MIN_DAYS_PER_MONTH = 3;

export interface MonthColumn {
  readonly month: string;
  /** Số ngày có ít nhất một mục giờ. */
  readonly days: number;
  /** Phút mỗi tuần theo nhóm: tổng ÷ ngày có ghi × 7. null khi chưa đủ ngày. */
  readonly perWeek: Readonly<Record<TimeBucket, number>> | null;
  readonly candy: number;
  readonly salt: number;
  readonly seed: number;
  readonly wastedMoney: number | null;
  /** (thu − chi − lãng phí − trả nợ) ÷ thu, phần nghìn. */
  readonly surplusPerMille: number | null;
  /**
   * Cân đối tháng, ra tiền: thu trừ MỌI khoản ra, kể cả đầu tư và trả vay ngắn hạn.
   * Dương là dư, âm là hụt; null khi chưa có thu nhập. Cùng phép tính với thẻ Dòng tiền
   * (`features/money/CashFlow.tsx`, biến `can`), để hai màn không nói hai số khác nhau
   * về cùng một tháng (28/11/2026: bản đầu không trừ đầu tư, Nhìn lại báo dư trong khi
   * Dòng tiền báo hụt).
   */
  readonly surplus: number | null;
}

const BUCKETS: readonly TimeBucket[] = ['work', 'family', 'personal', 'waste'];

export function monthColumns(
  months: readonly string[],
  entries: readonly TimeEntry[],
  moments: readonly Moment[],
  money: ReadonlyMap<string, { month: MoneyMonth; surplusPerMille: number | null } | null>,
): MonthColumn[] {
  return months.map((m) => {
    const es = entries.filter((e) => e.date.startsWith(m));
    const days = new Set(es.map((e) => e.date)).size;
    const perWeek =
      days < MIN_DAYS_PER_MONTH
        ? null
        : (Object.fromEntries(
            BUCKETS.map((b) => [
              b,
              (es.filter((e) => e.bucket === b).reduce((t, e) => t + e.minutes, 0) / days) * 7,
            ]),
          ) as Record<TimeBucket, number>);
    const ms = moments.filter((x) => x.date.startsWith(m));
    const tien = money.get(m) ?? null;
    return {
      month: m,
      days,
      perWeek,
      candy: ms.filter((x) => x.kind === 'candy').length,
      salt: ms.filter((x) => x.kind === 'salt').length,
      seed: ms.filter((x) => x.kind === 'seed').length,
      wastedMoney: tien?.month.wastedMoney ?? null,
      surplusPerMille: tien?.surplusPerMille ?? null,
      surplus:
        tien === null || tien.month.netIncome === null
          ? null
          : tien.month.netIncome -
            (tien.month.monthlyExpense ?? 0) -
            (tien.month.wastedMoney ?? 0) -
            (tien.month.investment ?? 0) -
            (tien.month.debtPayment ?? 0) -
            (tien.month.loanRepayment ?? 0),
    };
  });
}

export interface WasteVsSweet {
  /** Ranh giới: trung vị phút lãng phí mỗi ngày có ghi của các tuần đủ số. */
  readonly splitMinutes: number;
  readonly low: { readonly weeks: number; readonly sweetPct: number };
  readonly high: { readonly weeks: number; readonly sweetPct: number };
}

/**
 * Chia các tuần làm hai nửa theo giờ lãng phí, rồi so tỉ lệ hạt đường của mỗi nửa.
 * Đủ số: tuần có ít nhất 3 ngày ghi giờ và ít nhất 1 hạt đường hoặc muối; mỗi nửa ít
 * nhất 2 tuần. Đây là tương quan trên ít tuần, không phải nguyên nhân; màn hình nói vậy.
 */
export function wasteVsSweet(
  weeks: readonly string[],
  entries: readonly TimeEntry[],
  moments: readonly Moment[],
): WasteVsSweet | null {
  const rows = weeks
    .map((w) => {
      const end = addDays(w, 6);
      const es = entries.filter((e) => e.date >= w && e.date <= end);
      const days = new Set(es.map((e) => e.date)).size;
      const waste = es.filter((e) => e.bucket === 'waste').reduce((t, e) => t + e.minutes, 0);
      const ms = moments.filter((x) => x.date >= w && x.date <= end);
      const candy = ms.filter((x) => x.kind === 'candy').length;
      const salt = ms.filter((x) => x.kind === 'salt').length;
      return { perDay: days === 0 ? 0 : waste / days, days, candy, salt };
    })
    .filter((r) => r.days >= 3 && r.candy + r.salt > 0);
  if (rows.length < 4) return null;

  const sorted = [...rows].map((r) => r.perDay).sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const split =
    sorted.length % 2 === 0
      ? ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
      : (sorted[mid] ?? 0);
  const half = (xs: typeof rows) => {
    const c = xs.reduce((t, r) => t + r.candy, 0);
    const s = xs.reduce((t, r) => t + r.salt, 0);
    return { weeks: xs.length, sweetPct: Math.round((c * 100) / (c + s)) };
  };
  const low = rows.filter((r) => r.perDay <= split);
  const high = rows.filter((r) => r.perDay > split);
  if (low.length < 2 || high.length < 2) return null;
  return { splitMinutes: Math.round(split), low: half(low), high: half(high) };
}

export interface JoyPattern {
  readonly candyDays: number;
  /** 0 = Chủ nhật. null khi không có thứ nào nổi hẳn (hoà nhau). */
  readonly topWeekday: { readonly day: number; readonly count: number } | null;
  /** Phút gia đình trung bình: ngày có hạt đường, và những ngày ghi giờ khác. */
  readonly familyOnCandyDays: number | null;
  readonly familyOtherDays: number | null;
}

/**
 * Ngày có hạt đường trông thế nào. Đủ số: ít nhất 3 ngày có hạt đường; phần so giờ gia
 * đình cần thêm ít nhất 3 ngày ghi giờ mà không có hạt đường.
 */
export function joyPattern(entries: readonly TimeEntry[], moments: readonly Moment[]): JoyPattern {
  const candyDates = new Set(moments.filter((m) => m.kind === 'candy').map((m) => m.date));
  const dem = [0, 0, 0, 0, 0, 0, 0];
  for (const d of candyDates) dem[new Date(`${d}T00:00:00Z`).getUTCDay()]! += 1;
  const max = Math.max(...dem);
  const top = dem.filter((n) => n === max).length === 1 && max >= 2 ? dem.indexOf(max) : -1;

  const famByDay = new Map<string, number>();
  for (const e of entries) {
    famByDay.set(e.date, (famByDay.get(e.date) ?? 0) + (e.bucket === 'family' ? e.minutes : 0));
  }
  const on: number[] = [];
  const off: number[] = [];
  for (const [d, m] of famByDay) (candyDates.has(d) ? on : off).push(m);
  const avg = (xs: number[]) => (xs.length === 0 ? 0 : xs.reduce((t, x) => t + x, 0) / xs.length);
  const du = candyDates.size >= 3 && on.length >= 3 && off.length >= 3;

  return {
    candyDays: candyDates.size,
    topWeekday: top < 0 ? null : { day: top, count: max },
    familyOnCandyDays: du ? Math.round(avg(on)) : null,
    familyOtherDays: du ? Math.round(avg(off)) : null,
  };
}

export interface HabitSteady {
  readonly id: string;
  readonly title: string;
  readonly target: number;
  /** Tuần đã xong mà thói quen đã bắt đầu. */
  readonly weeks: number;
  /** Trong số đó, tuần đủ số lần đặt. */
  readonly okWeeks: number;
  /** Số tuần đủ liên tiếp, tính lùi từ tuần đã xong gần nhất. */
  readonly recentRun: number;
}

/** Tuần hiện tại chưa xong nên không tính. Thói quen chưa có tuần nào xong thì bỏ. */
export function habitSteadiness(
  weeks: readonly string[],
  byWeek: ReadonlyMap<string, readonly HabitWeek[]>,
  currentWeek: string,
): HabitSteady[] {
  const xong = weeks.filter((w) => w < currentWeek);
  const ids = new Map<string, { title: string; target: number }>();
  for (const w of xong)
    for (const h of byWeek.get(w) ?? [])
      ids.set(h.habit.id, { title: h.habit.title, target: h.habit.targetPerWeek });

  const out: HabitSteady[] = [];
  for (const [id, { title, target }] of ids) {
    const hang = xong
      .map((w) => (byWeek.get(w) ?? []).find((h) => h.habit.id === id))
      // Chỉ những tuần từ khi thói quen bắt đầu: tuần trước đó không phải "chưa đủ".
      .filter(
        (h): h is HabitWeek => h !== undefined && addDays(h.weekStart, 6) >= h.habit.startedOn,
      );
    if (hang.length === 0) continue;
    let run = 0;
    for (let i = hang.length - 1; i >= 0 && (hang[i]?.done ?? 0) >= target; i--) run++;
    out.push({
      id,
      title,
      target,
      weeks: hang.length,
      okWeeks: hang.filter((h) => h.done >= target).length,
      recentRun: run,
    });
  }
  return out;
}

export interface Change {
  readonly label: string;
  /** Tốt lên hay đi xuống, theo chiều của chỉ số đó. */
  readonly better: boolean;
}

/**
 * So tháng đầu với tháng cuối trong `monthColumns`. Chỉ lấy thay đổi đủ lớn (giờ lệch
 * ít nhất 1 giờ mỗi tuần, tiền lệch ít nhất 10%, hạt lệch ít nhất 2) để khỏi gợi ý theo
 * nhiễu.
 */
export function keepOrChange(cols: readonly MonthColumn[]): Change[] {
  const dau = cols.find((c) => c.perWeek !== null) ?? null;
  const cuoi = [...cols].reverse().find((c) => c.perWeek !== null) ?? null;
  const out: Change[] = [];
  if (dau !== null && cuoi !== null && dau !== cuoi && dau.perWeek && cuoi.perWeek) {
    const gio = (b: TimeBucket, ten: string, nhieuLaTot: boolean) => {
      const d = (cuoi.perWeek![b] - dau.perWeek![b]) / 60;
      if (Math.abs(d) >= 1) out.push({ label: ten, better: nhieuLaTot ? d > 0 : d < 0 });
    };
    gio('family', t('lib.changeFamily'), true);
    gio('personal', t('lib.changePersonal'), true);
    gio('waste', t('lib.changeWasteTime'), false);
  }
  const a = cols[0];
  const z = cols[cols.length - 1];
  if (a && z && a !== z) {
    if (a.wastedMoney !== null && z.wastedMoney !== null && a.wastedMoney > 0) {
      const d = (z.wastedMoney - a.wastedMoney) / a.wastedMoney;
      if (Math.abs(d) >= 0.1) out.push({ label: t('lib.changeWasteMoney'), better: d < 0 });
    }
    if (Math.abs(z.candy - a.candy) >= 2)
      out.push({ label: t('lib.changeCandy'), better: z.candy > a.candy });
    if (Math.abs(z.salt - a.salt) >= 2)
      out.push({ label: t('lib.changeSalt'), better: z.salt < a.salt });
  }
  return out;
}

/** Tám tuần gần nhất, tính cả tuần này. */
export function reviewWeeks(today: string, n = 8): string[] {
  const w = weekStartOf(today);
  return Array.from({ length: n }, (_, i) => addDays(w, -7 * (n - 1 - i)));
}
