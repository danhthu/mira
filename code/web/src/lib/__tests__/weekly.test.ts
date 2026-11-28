import { describe, expect, it } from 'vitest';
import type { Moment, TimeEntry } from '@mira/contract';
import {
  fourWeekTrend,
  isHardWeek,
  trendSentence,
  weekStarts,
  weeklySeries,
  weeksUntilTrend,
} from '../weekly';
import { addDays } from '../date';

const W = '2026-11-23';
let n = 0;
const e = (
  date: string,
  bucket: TimeEntry['bucket'],
  minutes: number,
  routineId: string | null = null,
): TimeEntry => ({
  id: `e${(n += 1)}`,
  date,
  minutes,
  bucket,
  golden: false,
  note: null,
  source: 'manual' as TimeEntry['source'],
  routineId,
  categoryId: null,
});
const m = (date: string, kind: Moment['kind']): Moment => ({
  id: `m${(n += 1)}`,
  date,
  tag: null,
  kind,
  text: null,
  revisitAt: null,
  revisitAnswer: null,
});
const f = (x: number) => `${x}`;

describe('tuần nặng', () => {
  it('muối nhiều hơn kẹo mới là nặng', () => {
    expect(isHardWeek([m(W, 'salt')])).toBe(true);
    expect(isHardWeek([m(W, 'salt'), m(W, 'candy')])).toBe(false);
    expect(isHardWeek([])).toBe(false);
  });
});

describe('chuỗi tuần', () => {
  const weeks = weekStarts(W, 3);
  it('mười hai tuần, cũ trước, tuần này cuối', () => {
    expect(weekStarts(W)).toHaveLength(12);
    expect(weeks).toEqual([addDays(W, -14), addDays(W, -7), W]);
  });

  it('⚑ chia cho ngày TỰ ghi: nếp ghi giờ làm 5 ngày không làm lãng phí loãng ra', () => {
    const tuan = addDays(W, -7);
    const rows = [0, 1, 2, 3, 4].map((d) => e(addDays(tuan, d), 'work', 480, 'n1'));
    rows.push(e(tuan, 'waste', 120), e(addDays(tuan, 1), 'waste', 240));
    const s = weeklySeries('waste', weeks, W, rows, []);
    expect(s[1]).toMatchObject({ days: 2, value: 180 });
    expect(weeklySeries('work', weeks, W, rows, [])[1]).toMatchObject({ days: 5, value: 480 });
  });

  it('ghi dưới hai ngày thì không có số', () => {
    const s = weeklySeries('waste', weeks, W, [e(W, 'waste', 300)], []);
    expect(s[2]).toMatchObject({ value: null, partial: true });
  });

  it('tuần không ghi khoản tiền nào thì chưa có số, không phải 0đ', () => {
    expect(weeklySeries('wastedMoney', weeks, W, [], [], [])[2]?.value).toBeNull();
  });

  it('tuần chỉ ghi tiền một ngày thì chưa có số', () => {
    const s = weeklySeries(
      'wastedMoney',
      weeks,
      W,
      [],
      [],
      [{ id: 'z', date: W, amount: 50_000, cell: 'wastedMoney', categoryId: null, note: null }],
    );
    expect(s[2]?.value).toBeNull();
  });

  it('tiền lãng phí cộng cả tuần, khoản khác chỉ để đếm ngày ghi', () => {
    const s = weeklySeries(
      'wastedMoney',
      weeks,
      W,
      [],
      [],
      [
        { id: 'x', date: W, amount: 50_000, cell: 'wastedMoney', categoryId: null, note: null },
        {
          id: 'y',
          date: addDays(W, 1),
          amount: 90_000,
          cell: 'monthlyExpense' as 'wastedMoney',
          categoryId: null,
          note: null,
        },
      ],
    );
    expect(s[2]?.value).toBe(50_000);
  });
});

describe('xu hướng bốn tuần', () => {
  const pt = (value: number | null, hard = false, partial = false) => ({
    week: W,
    days: 3,
    value,
    hard,
    partial,
  });

  it('bỏ tuần đang chạy, so bốn với bốn', () => {
    const s = [200, 200, 200, 200, 150, 150, 150, 150]
      .map((v) => pt(v))
      .concat(pt(10, false, true));
    const t = fourWeekTrend(s, 15);
    expect(t).toMatchObject({ now: 150, before: 200, dir: -1 });
    expect(trendSentence(t!, f, true)).toEqual({
      text: 'Bốn tuần gần đây ít hơn 50 so với bốn tuần trước đó.',
      good: true,
    });
  });

  it('mỗi phía cần ít nhất hai tuần có số', () => {
    expect(fourWeekTrend([pt(100), pt(null), pt(null), pt(null), pt(90), pt(90)], 5)).toBeNull();
  });

  it('⚑ tuần nặng mà số xấu đi thì không trách', () => {
    const s = [100, 100, 100, 100]
      .map((v) => pt(v))
      .concat([200, 200, 200, 200].map((v, i) => pt(v, i < 2)));
    const c = trendSentence(fourWeekTrend(s, 15)!, f, true);
    expect(c.good).toBeNull();
    expect(c.text).toMatch(/nặng/);
  });

  it('tuần nặng mà vẫn bớt được thì vẫn khen', () => {
    const s = [200, 200, 200, 200]
      .map((v) => pt(v))
      .concat([100, 100, 100, 100].map((v) => pt(v, true)));
    expect(trendSentence(fourWeekTrend(s, 15)!, f, true).good).toBe(true);
  });

  it('giờ làm không phán tốt xấu', () => {
    const s = [100, 100, 100, 100, 200, 200, 200, 200].map((v) => pt(v));
    expect(trendSentence(fourWeekTrend(s, 15)!, f, null).good).toBeNull();
  });

  it('người mới: bốn tuần đủ số thì so hai với hai, ba tuần thì chờ', () => {
    const bon = [300, 300, 200, 200].map((v) => pt(v));
    expect(fourWeekTrend(bon, 15)).toMatchObject({ k: 2, now: 200, before: 300, dir: -1 });
    expect(trendSentence(fourWeekTrend(bon, 15)!, f, true).text).toBe(
      'Hai tuần gần đây ít hơn 100 so với hai tuần trước đó.',
    );
    expect(fourWeekTrend(bon.slice(1), 15)).toBeNull();
    expect(weeksUntilTrend(bon.slice(1))).toBe(1);
    expect(weeksUntilTrend(bon)).toBe(0);
  });

  it('tuần không đủ số bị bỏ qua, không làm hụt cửa sổ', () => {
    const s = [pt(300), pt(null), pt(300), pt(200), pt(null), pt(200)];
    expect(fourWeekTrend(s, 15)).toMatchObject({ k: 2, now: 200, before: 300 });
  });
});
