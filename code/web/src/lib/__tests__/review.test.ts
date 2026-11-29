import { describe, expect, it } from 'vitest';
import type { HabitWeek, Moment, TimeEntry } from '@mira/contract';
import { habitSteadiness, joyPattern, keepOrChange, monthColumns, wasteVsSweet } from '../review';

const gio = (date: string, bucket: TimeEntry['bucket'], minutes: number) =>
  ({ date, bucket, minutes }) as TimeEntry;
const hat = (date: string, kind: Moment['kind']) => ({ date, kind }) as Moment;

describe('monthColumns', () => {
  it('quy về phút mỗi tuần theo ngày có ghi, và trống khi chưa đủ ngày', () => {
    const es = [
      gio('2026-10-01', 'family', 60),
      gio('2026-10-02', 'family', 60),
      gio('2026-10-03', 'family', 60),
      gio('2026-11-01', 'family', 60),
    ];
    const cols = monthColumns(['2026-10', '2026-11'], es, [hat('2026-10-05', 'candy')], new Map());
    expect(cols[0]?.perWeek?.family).toBe(420);
    expect(cols[0]?.candy).toBe(1);
    expect(cols[1]?.perWeek).toBeNull();
  });
});

describe('wasteVsSweet', () => {
  it('so tỉ lệ ngọt của tuần ít lãng phí với tuần nhiều lãng phí', () => {
    const weeks = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23'];
    const es: TimeEntry[] = [];
    const ms: Moment[] = [];
    weeks.forEach((w, i) => {
      const it = i < 2 ? 240 : 60; // hai tuần đầu lãng phí nhiều
      for (let d = 0; d < 3; d++) es.push(gio(addDay(w, d), 'waste', it));
      ms.push(hat(w, i < 2 ? 'salt' : 'candy'));
    });
    const r = wasteVsSweet(weeks, es, ms);
    expect(r?.low.sweetPct).toBe(100);
    expect(r?.high.sweetPct).toBe(0);
  });

  it('trả null khi chưa đủ bốn tuần có số', () => {
    expect(wasteVsSweet(['2026-11-23'], [], [])).toBeNull();
  });
});

describe('joyPattern', () => {
  it('tìm thứ có nhiều hạt đường nhất và so giờ gia đình', () => {
    const ms = ['2026-11-01', '2026-11-08', '2026-11-15'].map((d) => hat(d, 'candy')); // Chủ nhật
    const es = [
      ...['2026-11-01', '2026-11-08', '2026-11-15'].map((d) => gio(d, 'family', 180)),
      ...['2026-11-03', '2026-11-04', '2026-11-05'].map((d) => gio(d, 'family', 30)),
    ];
    const r = joyPattern(es, ms);
    expect(r.topWeekday).toEqual({ day: 0, count: 3 });
    expect(r.familyOnCandyDays).toBe(180);
    expect(r.familyOtherDays).toBe(30);
  });
});

describe('habitSteadiness', () => {
  it('đếm tuần đủ và chuỗi tuần đủ gần nhất, bỏ tuần chưa xong', () => {
    const h = {
      id: 'h',
      title: 'Chạy bộ',
      targetPerWeek: 3,
      startedOn: '2026-11-04',
    } as HabitWeek['habit'];
    const wk = (weekStart: string, done: number) => ({ habit: h, weekStart, done, dates: [] });
    const weeks = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23'];
    const map = new Map(weeks.map((w, i) => [w, [wk(w, [1, 3, 3, 0][i] ?? 0)]]));
    const [r] = habitSteadiness(weeks, map, '2026-11-23');
    // Tuần 2/11 có ngày 4/11 nên tính; không có tuần nào trước đó.
    expect(r).toMatchObject({ weeks: 3, okWeeks: 2, recentRun: 2 });
  });
});

describe('keepOrChange', () => {
  it('chỉ nêu thay đổi đủ lớn, theo đúng chiều tốt', () => {
    const es = [
      ...['2026-09-01', '2026-09-02', '2026-09-03'].map((d) => gio(d, 'waste', 240)),
      ...['2026-11-01', '2026-11-02', '2026-11-03'].map((d) => gio(d, 'waste', 60)),
    ];
    const cols = monthColumns(['2026-09', '2026-10', '2026-11'], es, [], new Map());
    expect(keepOrChange(cols)).toEqual([{ label: 'Giờ lãng phí', better: true }]);
  });
});

function addDay(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
