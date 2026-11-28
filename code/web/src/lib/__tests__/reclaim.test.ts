import { describe, expect, it } from 'vitest';
import type { MoneyEntry } from '@mira/contract';
import { anchorWeek, investedPerWeek, reclaim } from '../reclaim';
import { addDays, weekStartOf } from '../date';
import type { WeekPoint } from '../weekly';

const MOC = '2026-10-05';
/** Tuần thứ i tính từ mốc (âm = trước mốc). */
const tuan = (i: number) => addDays(MOC, 7 * i);
const pt = (i: number, value: number | null, hard = false, partial = false): WeekPoint => ({
  week: tuan(i),
  days: 4,
  value,
  hard,
  partial,
});

describe('giành lại', () => {
  it('⚑ lãng phí NHIỀU hơn không bao giờ thành nguồn cho mục tiêu', () => {
    // Thẻ cũ: lãng phí càng nhiều càng "đủ nguyên liệu".
    const r = reclaim([pt(-2, 120), pt(-1, 120), pt(0, 200), pt(1, 200)], MOC, true);
    expect(r).toMatchObject({ baseline: 120, current: 200, perWeek: 0, above: true });
  });

  it('bớt được thì đổi ra mỗi tuần', () => {
    const r = reclaim([pt(-2, 180), pt(-1, 180), pt(0, 150), pt(1, 150)], MOC, true);
    expect(r).toMatchObject({ baseline: 180, current: 150, perWeek: 210, above: false });
  });

  it('tiền tính cả tuần, không nhân bảy', () => {
    expect(reclaim([pt(-1, 300_000), pt(0, 200_000), pt(1, 100_000)], MOC, false).perWeek).toBe(
      150_000,
    );
  });

  it('chưa đủ hai tuần sau mốc thì chưa kết luận', () => {
    const r = reclaim([pt(-1, 180), pt(0, 60), pt(1, 60, false, true)], MOC, true);
    expect(r).toMatchObject({ current: null, perWeek: 0, weeksAfter: 1 });
  });

  it('chỉ lấy tối đa bốn tuần mỗi phía, bỏ tuần không đủ số', () => {
    const s = [
      pt(-6, 999),
      pt(-5, 100),
      pt(-4, 100),
      pt(-3, 100),
      pt(-2, null),
      pt(-1, 100),
      pt(0, 100),
    ];
    expect(reclaim([...s, pt(1, 40), pt(2, 40)], MOC, true).baseline).toBe(100);
  });

  it('tuần sau mốc phần lớn nặng thì đánh dấu, để không trách', () => {
    const r = reclaim([pt(-1, 100), pt(0, 200, true), pt(1, 200, true)], MOC, true);
    expect(r).toMatchObject({ above: true, hard: true });
  });
});

describe('không có tuần nào trước mốc', () => {
  it('⚑ lấy hai tuần đầu làm mức đầu, hiện tại tính từ sau đó', () => {
    // Mục tiêu đặt từ trước, rồi mới ghi đều — tài khoản Founder 27/11/2026.
    const r = reclaim([pt(4, 300), pt(5, 300), pt(6, 240), pt(7, 240)], MOC, true);
    expect(r).toMatchObject({ fromStart: true, baseline: 300, current: 240, perWeek: 420 });
  });

  it('ba tuần thì mới có một tuần sau mức đầu: chờ', () => {
    const r = reclaim([pt(4, 300), pt(5, 300), pt(6, 240)], MOC, true);
    expect(r).toMatchObject({ fromStart: true, current: null, weeksAfter: 1 });
  });
});

describe('mốc', () => {
  it('thứ hai của mục tiêu sớm nhất', () => {
    expect(anchorWeek(['2026-11-27', '2026-10-08'], weekStartOf)).toBe(MOC);
    expect(anchorWeek([], weekStartOf)).toBeNull();
  });
});

describe('tiền đầu tư', () => {
  const e = (
    date: string,
    amount: number,
    cell: MoneyEntry['cell'] = 'investment',
  ): MoneyEntry => ({
    id: date + amount,
    date,
    amount,
    cell,
    categoryId: null,
    note: null,
  });

  it('trung bình bốn tuần đã xong gần nhất, từ mốc trở đi', () => {
    const tien = [
      e(tuan(-1), 9_000_000),
      e(tuan(2), 400_000),
      e(tuan(3), 400_000),
      e(tuan(3), 1, 'wastedMoney'),
    ];
    // Tuần hiện tại là tuần 5: lấy tuần 1–4 → (400k + 400k) / 4.
    expect(investedPerWeek(tien, MOC, tuan(5))).toBe(200_000);
  });

  it('mục tiêu đặt tuần này thì chưa có tuần nào để tính', () => {
    expect(investedPerWeek([], MOC, MOC)).toBeNull();
  });
});
