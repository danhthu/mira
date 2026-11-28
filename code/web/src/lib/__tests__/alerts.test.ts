import { describe, expect, it } from 'vitest';
import type { MoneyCategory, MoneyEntry, PersonalTargets } from '@mira/contract';
import { moneyAlerts, timeAlerts } from '../alerts';

const cat = (id: string, monthlyBudget: number | null): MoneyCategory => ({
  id,
  name: id === 'an' ? 'Ăn ngoài' : id,
  cell: 'monthlyExpense',
  archivedAt: null,
  icon: null,
  color: null,
  monthlyBudget,
});
let n = 0;
const e = (
  categoryId: string | null,
  date: string,
  amount: number,
  cell: MoneyEntry['cell'] = 'monthlyExpense',
): MoneyEntry => ({ id: String(n++), date, amount, cell, categoryId, note: null });
const T0: PersonalTargets = {
  wasteMoneyWeekly: null,
  wasteMinutesDaily: null,
  goldenMinutesWeekly: null,
};
const cats = [cat('an', 2_000_000)];

describe('cảnh báo ngân sách', () => {
  it('khoản làm danh mục quá ngân sách thì báo "vừa quá", kèm số quá', () => {
    const moi = e('an', '2026-11-28', 500_000);
    const a = moneyAlerts(moi, cats, [e('an', '2026-11-03', 1_700_000), moi], T0, '2026-11-28');
    expect(a).toHaveLength(1);
    expect(a[0]?.kind).toBe('budget-over');
    expect(a[0]?.text).toContain('vừa quá');
    expect(a[0]?.text).toContain('quá 200k');
  });

  it('đã quá rồi mà ghi thêm thì vẫn báo, chữ "vẫn đang"', () => {
    const moi = e('an', '2026-11-28', 50_000);
    const a = moneyAlerts(moi, cats, [e('an', '2026-11-03', 2_100_000), moi], T0, '2026-11-28');
    expect(a[0]?.text).toContain('vẫn đang quá');
  });

  it('⚑ ngày 10 vừa vượt nhịp tháng thì báo một lần; đang nhanh rồi thì không báo lại', () => {
    const moi = e('an', '2026-11-10', 400_000);
    const lan1 = moneyAlerts(moi, cats, [e('an', '2026-11-02', 500_000), moi], T0, '2026-11-10');
    expect(lan1[0]?.kind).toBe('budget-watch');
    const moi2 = e('an', '2026-11-10', 50_000);
    const lan2 = moneyAlerts(moi2, cats, [e('an', '2026-11-02', 900_000), moi2], T0, '2026-11-10');
    expect(lan2).toEqual([]);
  });

  it('danh mục chưa đặt ngân sách, hoặc khoản thu nhập: không báo', () => {
    const moi = e('xe', '2026-11-28', 9_000_000);
    expect(moneyAlerts(moi, [cat('xe', null)], [moi], T0, '2026-11-28')).toEqual([]);
    const luong = e('an', '2026-11-28', 9_000_000, 'netIncome');
    expect(moneyAlerts(luong, cats, [luong], T0, '2026-11-28')).toEqual([]);
  });

  it('khoản tháng trước không tính vào tháng này', () => {
    const moi = e('an', '2026-11-28', 100_000);
    expect(
      moneyAlerts(moi, cats, [e('an', '2026-10-30', 5_000_000), moi], T0, '2026-11-28'),
    ).toEqual([]);
  });
});

describe('cảnh báo mục tiêu', () => {
  const T: PersonalTargets = {
    wasteMoneyWeekly: 200_000,
    wasteMinutesDaily: 120,
    goldenMinutesWeekly: null,
  };

  it('tiền lãng phí cả tuần (thứ 2 → CN) vượt mục tiêu thì báo', () => {
    // 28/11/2026 là thứ 7; tuần bắt đầu 23/11.
    const moi = e(null, '2026-11-28', 80_000, 'wastedMoney');
    const a = moneyAlerts(
      moi,
      [],
      [
        e(null, '2026-11-23', 150_000, 'wastedMoney'),
        e(null, '2026-11-22', 999_000, 'wastedMoney'),
        moi,
      ],
      T,
      '2026-11-28',
    );
    expect(a.map((x) => x.kind)).toEqual(['waste-money']);
    expect(a[0]?.text).toContain('230k / 200k');
  });

  it('mục tiêu chưa đặt thì không báo, dù gợi ý của Mira có thấp hơn', () => {
    const moi = e(null, '2026-11-28', 9_000_000, 'wastedMoney');
    expect(moneyAlerts(moi, [], [moi], T0, '2026-11-28')).toEqual([]);
  });

  it('giờ lãng phí trong ngày vượt mục tiêu thì báo', () => {
    const moi = { date: '2026-11-28', minutes: 60, bucket: 'waste' as const };
    const a = timeAlerts(
      moi,
      [{ date: '2026-11-28', minutes: 90, bucket: 'waste' }, moi],
      T,
      '2026-11-28',
    );
    expect(a[0]?.text).toBe('Giờ lãng phí hôm nay vừa quá mục tiêu: 2h 30m / 2h một ngày.');
    const viec = { date: '2026-11-28', minutes: 600, bucket: 'work' as const };
    expect(timeAlerts(viec, [viec], T, '2026-11-28')).toEqual([]);
  });
});
