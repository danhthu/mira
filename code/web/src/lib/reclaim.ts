/**
 * Lãng phí giành lại được, và đã đầu tư vào đâu.
 *
 * ──────────────────────── VÌ SAO ĐỔI (27/11/2026, theo ý Founder) ────────────────────────
 *
 * Thẻ nguồn cũ ở màn Mục tiêu tính "giờ có sẵn cho mục tiêu" bằng GIỜ LÃNG PHÍ ĐÃ GHI.
 * Lãng phí càng nhiều thì thanh càng đầy và app báo "đủ nguyên liệu" — thưởng đúng cái
 * app muốn bớt. Lý tưởng của Mira là ngược lại: bớt lãng phí, rồi đem phần bớt được
 * đầu tư vào mục tiêu. Nên nguồn của mục tiêu là phần GIÀNH LẠI:
 *
 *     giành lại = mức đầu − mức hiện tại   (không âm)
 *
 *   mức đầu    trung bình các tuần (tối đa 4) TRƯỚC khi đặt mục tiêu
 *   hiện tại   trung bình các tuần (tối đa 4) gần nhất SAU khi đặt mục tiêu
 *
 * Cùng luật đếm với thẻ Từng tuần (`weekly.ts`): giờ tính mỗi ngày có ghi, bỏ tuần ghi
 * thưa, bỏ tuần đang chạy; tiền tính cả tuần, bỏ tuần không ghi khoản nào.
 *
 * ──────────────────────── KHÔNG BAO GIỜ ÂM, KHÔNG TRÁCH TUẦN NẶNG ────────────────────────
 *
 * Giả lập `muc-tieu.mjs`: tháng con ốm, mất khách, một thanh tiến độ máy móc hiện "−213%".
 * Số đó đúng, và vô dụng: không ai sửa được tuần con ốm. Lãng phí cao hơn mức đầu thì
 * giành lại bằng 0, và nếu các tuần đó phần lớn là tuần nặng thì app nói rõ vì sao.
 */
import type { MoneyEntry } from '@mira/contract';
import { addDays } from './date';
import type { WeekPoint } from './weekly';

/** Ít hơn ngần này tuần đủ số sau mốc thì chưa kết luận. */
export const MIN_AFTER = 2;

/** Số tuần đầu tiên làm mức đầu khi không có tuần nào trước mốc. */
export const START_WEEKS = 2;

export interface Reclaim {
  /** Trung bình trước mốc: phút/ngày (giờ) hoặc VND/tuần (tiền). null = chưa có số. */
  readonly baseline: number | null;
  readonly current: number | null;
  /** Đổi ra mỗi TUẦN, không âm. 0 khi chưa đủ số. */
  readonly perWeek: number;
  /** Số tuần đủ số sau mốc. */
  readonly weeksAfter: number;
  /** Lãng phí đang cao hơn mức đầu. */
  readonly above: boolean;
  /** Các tuần sau mốc phần lớn là tuần nặng. */
  readonly hard: boolean;
  /** Không có tuần nào trước mốc: mức đầu là hai tuần đầu tiên người dùng ghi. */
  readonly fromStart: boolean;
}

export function reclaim(
  series: readonly WeekPoint[],
  anchorWeek: string,
  perDay: boolean,
): Reclaim {
  const ok = series.filter((p) => !p.partial && p.value !== null);
  // Người ta hay đặt mục tiêu TRƯỚC rồi mới ghi đều (tài khoản Founder: mục tiêu từ 1/9,
  // giờ ghi từ 2/11). Không có tuần nào trước mốc thì lấy hai tuần đầu tiên làm mức đầu,
  // và chỉ tính "hiện tại" từ sau hai tuần đó — không để một tuần vừa là đầu vừa là cuối.
  const coTruoc = ok.filter((p) => p.week < anchorWeek);
  const fromStart = coTruoc.length === 0;
  const truoc = fromStart ? ok.slice(0, START_WEEKS) : coTruoc.slice(-4);
  const sau = (fromStart ? ok.slice(START_WEEKS) : ok.filter((p) => p.week >= anchorWeek)).slice(
    -4,
  );
  const tb = (xs: readonly WeekPoint[]) =>
    xs.length === 0 ? null : xs.reduce((t, p) => t + (p.value ?? 0), 0) / xs.length;
  const baseline = tb(truoc);
  const current = sau.length >= MIN_AFTER ? tb(sau) : null;
  const d = baseline === null || current === null ? 0 : baseline - current;
  return {
    baseline,
    current,
    perWeek: Math.max(0, Math.round(d * (perDay ? 7 : 1))),
    weeksAfter: sau.length,
    above: d < 0,
    hard: sau.filter((p) => p.hard).length * 2 >= Math.max(1, sau.length),
    fromStart,
  };
}

/**
 * Mốc tính "trước / sau": thứ hai của tuần mục tiêu sớm nhất còn chạy bắt đầu. Không có
 * mục tiêu nào thì null — chưa có gì để đầu tư vào.
 */
export function anchorWeek(
  startedOn: readonly string[],
  weekStartOf: (d: string) => string,
): string | null {
  if (startedOn.length === 0) return null;
  return weekStartOf([...startedOn].sort()[0] as string);
}

/** Trung bình tiền ĐẦU TƯ mỗi tuần qua đúng những tuần đã tính "hiện tại" (tối đa 4 gần nhất từ mốc). */
export function investedPerWeek(
  money: readonly MoneyEntry[],
  anchor: string,
  currentWeek: string,
): number | null {
  const tuan: string[] = [];
  for (let w = addDays(currentWeek, -7); w >= anchor && tuan.length < 4; w = addDays(w, -7))
    tuan.push(w);
  if (tuan.length === 0) return null;
  const tong = money
    .filter(
      (m) => m.cell === 'investment' && tuan.some((w) => m.date >= w && m.date <= addDays(w, 6)),
    )
    .reduce((t, m) => t + m.amount, 0);
  return Math.round(tong / tuan.length);
}
