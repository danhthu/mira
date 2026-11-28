import { describe, expect, it } from 'vitest';
import type { Goal, HabitWeek } from '@mira/contract';
import { groupByGoal, habitSeries } from '../habits';

const W1 = '2026-11-09';
const W2 = '2026-11-16';
const W3 = '2026-11-23';

const hw = (
  id: string,
  week: string,
  done: number,
  target = 4,
  startedOn = '2026-01-01',
  goalId: string | null = null,
): HabitWeek => ({
  habit: { id, title: id, targetPerWeek: target, goalId, startedOn, endedOn: null },
  weekStart: week,
  done,
  dates: [],
});

const goal = (id: string, endedOn: string | null = null): Goal => ({
  id,
  tier: 'quarter',
  title: id,
  area: null,
  weeklyMinutes: 120,
  sourceBucket: 'waste',
  startedOn: '2026-10-01',
  expiresOn: null,
  endedOn,
  handedOverTo: null,
});

describe('chuỗi tuần thói quen', () => {
  it('đạt bao nhiêu phần nghìn số lần đã đặt', () => {
    const s = habitSeries([W1], new Map([[W1, [hw('a', W1, 2), hw('b', W1, 4)]]]), W3, []);
    expect(s[0]).toMatchObject({ done: 6, target: 8, value: 750 });
  });

  it('⚑ tuần không đánh dấu ô nào thì để trống, không tính 0%', () => {
    const s = habitSeries([W1], new Map([[W1, [hw('a', W1, 0)]]]), W3, []);
    expect(s[0]?.value).toBeNull();
  });

  it('làm quá số lần đặt không bù cho thói quen khác', () => {
    const s = habitSeries([W1], new Map([[W1, [hw('a', W1, 7, 3), hw('b', W1, 0, 3)]]]), W3, []);
    expect(s[0]).toMatchObject({ done: 3, target: 6, value: 500 });
  });

  it('thói quen bắt đầu sau tuần đó không kéo tuần đó xuống', () => {
    const s = habitSeries(
      [W1],
      new Map([[W1, [hw('a', W1, 4), hw('moi', W1, 0, 4, '2026-11-20')]]]),
      W3,
      [],
    );
    expect(s[0]).toMatchObject({ target: 4, value: 1000 });
  });

  it('tuần đang chạy là partial, tuần nhiều muối là tuần nặng', () => {
    const s = habitSeries(
      [W2, W3],
      new Map([
        [W2, [hw('a', W2, 1)]],
        [W3, [hw('a', W3, 1)]],
      ]),
      W3,
      [{ kind: 'salt', date: '2026-11-17' }],
    );
    expect(s.map((p) => [p.partial, p.hard])).toEqual([
      [false, true],
      [true, false],
    ]);
  });
});

describe('nhóm theo mục tiêu', () => {
  it('theo mục tiêu đang chạy; không gắn hoặc gắn mục tiêu đã dừng thì vào nhóm cuối', () => {
    const g = groupByGoal(
      [
        hw('a', W1, 1, 4, '2026-01-01', 'G1'),
        hw('b', W1, 1, 4, '2026-01-01', 'G2'),
        hw('c', W1, 1),
      ],
      [goal('G1'), goal('G2', '2026-11-01')],
    );
    expect(g.map((x) => [x.goal?.id ?? null, x.habits.map((h) => h.habit.id)])).toEqual([
      ['G1', ['a']],
      [null, ['b', 'c']],
    ]);
  });
});
