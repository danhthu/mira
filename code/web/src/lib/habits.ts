/**
 * Thói quen theo tuần: mỗi tuần đạt bao nhiêu phần, và thói quen nào phục vụ mục tiêu nào.
 *
 * ──────────────────────── VẪN KHÔNG CÓ CHUỖI NGÀY ────────────────────────
 *
 * Máy chủ chỉ trả từng tuần một (`/habits/week`). Ở đây ghép mười hai tuần thành mười hai
 * cột, nhưng mỗi cột là một tuần ĐỘC LẬP: đạt bao nhiêu phần số lần đã đặt. Không có hàm
 * nào đếm "mấy tuần liền đạt", và không nên thêm — đó chính là chuỗi ngày đổi tên.
 *
 * ──────────────────────── TUẦN KHÔNG ĐÁNH DẤU Ô NÀO ────────────────────────
 *
 * Không ô nào được đánh dấu cả tuần thì Mira không biết bạn bỏ hay quên ghi. Tính 0% là
 * trách oan người quên; nên tuần đó để trống, như tuần không ghi khoản tiền nào ở thẻ
 * Từng tuần. Tuần có ít nhất một lần thì tính thật.
 *
 * Mẫu số chỉ gồm thói quen đã bắt đầu trước cuối tuần đó: thói quen mới tạo hôm qua không
 * kéo tuần trước xuống. Và chỉ gồm thói quen ĐANG chạy — máy chủ không trả thói quen đã
 * dừng — nên tuần cũ có thể thiếu những thói quen bạn đã bỏ.
 */
import type { Goal, HabitWeek, Moment } from '@mira/contract';
import { addDays } from './date';
import { isHardWeek, type WeekPoint } from './weekly';

/** Một tuần: số lần đã làm, số lần đã đặt, và phần nghìn đạt được (đặt trong `value`). */
export interface HabitPoint extends WeekPoint {
  readonly done: number;
  readonly target: number;
}

export function habitSeries(
  weeks: readonly string[],
  byWeek: ReadonlyMap<string, readonly HabitWeek[]>,
  currentWeek: string,
  moments: readonly Pick<Moment, 'kind' | 'date'>[],
): HabitPoint[] {
  return weeks.map((week) => {
    const end = addDays(week, 6);
    const rows = (byWeek.get(week) ?? []).filter((w) => w.habit.startedOn <= end);
    // Một thói quen làm quá số lần đặt thì chỉ tính tới đủ, để thói quen này không bù
    // cho thói quen kia.
    const done = rows.reduce((t, w) => t + Math.min(w.done, w.habit.targetPerWeek), 0);
    const target = rows.reduce((t, w) => t + w.habit.targetPerWeek, 0);
    const raw = rows.reduce((t, w) => t + w.done, 0);
    const m = moments.filter((x) => x.date >= week && x.date <= end);
    return {
      week,
      days: 7,
      value: target === 0 || raw === 0 ? null : Math.round((done * 1000) / target),
      hard: isHardWeek(m),
      partial: week === currentWeek,
      done,
      target,
    };
  });
}

/** Nhóm thói quen tuần này theo mục tiêu đang chạy; thói quen không gắn (hoặc gắn mục tiêu đã dừng) vào nhóm cuối. */
export function groupByGoal(
  weeks: readonly HabitWeek[],
  goals: readonly Goal[],
): { readonly goal: Goal | null; readonly habits: readonly HabitWeek[] }[] {
  const running = new Map(goals.filter((g) => g.endedOn === null).map((g) => [g.id, g]));
  const out: { goal: Goal | null; habits: HabitWeek[] }[] = [];
  for (const g of running.values()) {
    const hs = weeks.filter((w) => w.habit.goalId === g.id);
    if (hs.length > 0) out.push({ goal: g, habits: hs });
  }
  const loose = weeks.filter((w) => w.habit.goalId === null || !running.has(w.habit.goalId));
  if (loose.length > 0) out.push({ goal: null, habits: loose });
  return out;
}
