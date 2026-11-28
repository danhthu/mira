import { describe, expect, it } from 'vitest';
import type { MoneyCategory, MoneyEntry } from '@mira/contract';
import { buildKpis, countByStatus, lowerBetter, statusOf, type KpiInput } from '../kpi';
import { budgetRows, budgetState, monthPace } from '../budget';

const base: KpiInput = {
  fmtMin: (m) => `${m}p`,
  fmtVnd: (v) => `${v}đ`,
  wasteMin: { now: null, baseline: null },
  wasteMoney: { now: null, baseline: null },
  targets: { wasteMoneyWeekly: null, wasteMinutesDaily: null, goldenMinutesWeekly: null },
  budget: null,
  reclaimTime: { perWeek: 0, needed: 0, ready: false },
  reclaimMoney: { perWeek: 0, invested: null, ready: false },
  habits: { done: 0, target: 0 },
  freeCapitalMonths: null,
  investRate: null,
  goldenWeekly: null,
  loggedDays: 0,
};
const tim = (x: Partial<KpiInput>, id: string) =>
  buildKpis({ ...base, ...x })
    .flatMap((g) => g.items)
    .find((k) => k.id === id);

describe('thang chỉ số', () => {
  it('lãng phí: ít hơn là tốt hơn, mục tiêu ÷ hiện tại', () => {
    expect(lowerBetter(120, 108)).toBe(90);
    expect(lowerBetter(0, 108)).toBe(100);
  });

  it('ba trạng thái theo ngưỡng', () => {
    expect(statusOf(100, 90, 100)).toBe('dat');
    expect(statusOf(95, 90, 100)).toBe('theo-doi');
    expect(statusOf(80, 90, 100)).toBe('chu-y');
    expect(statusOf(null, 90, 100)).toBe('chua-co');
  });
});

describe('mục tiêu đến từ đâu', () => {
  it('⚑ chưa tự đặt thì dùng gợi ý mức đầu −10%, và ghi rõ là gợi ý', () => {
    const k = tim({ wasteMin: { now: 150, baseline: 150 } }, 'gio-lang-phi');
    expect(k).toMatchObject({ targetFrom: 'suggested', pct: 90, status: 'theo-doi' });
  });

  it('tự đặt thì mục tiêu của người dùng thắng gợi ý', () => {
    const k = tim(
      {
        wasteMoney: { now: 89_000, baseline: 258_000 },
        targets: { ...base.targets, wasteMoneyWeekly: 100_000 },
      },
      'tien-lang-phi',
    );
    expect(k).toMatchObject({ targetFrom: 'user', status: 'dat' });
  });

  it('giờ vàng đang tắt thì không có chỉ số giờ vàng (audit 28/11/2026)', () => {
    expect(tim({ goldenWeekly: 600 }, 'gio-vang')).toBeUndefined();
  });

  it('mức đầu bằng 0 không thành mục tiêu 0 (audit 28/11/2026)', () => {
    // Trước đây: "89k mỗi tuần · mục tiêu 0 · mức đầu 0" → 0%, Cần chú ý.
    expect(tim({ wasteMoney: { now: 89_000, baseline: 0 } }, 'tien-lang-phi')).toMatchObject({
      pct: null,
      status: 'chua-co',
      missing: 'Chưa có mức đầu: những tuần đầu chưa ghi khoản nào',
    });
  });
});

describe('các chỉ số khác', () => {
  it('ngân sách: tiêu chậm hơn nhịp tháng là đạt; nhanh hơn thì tụt', () => {
    expect(tim({ budget: { spent: 400, budget: 1000, pace: 0.5 } }, 'ngan-sach')?.status).toBe(
      'dat',
    );
    expect(tim({ budget: { spent: 800, budget: 1000, pace: 0.5 } }, 'ngan-sach')?.pct).toBe(62.5);
  });

  it('thói quen: mốc là 80% số lần đặt', () => {
    expect(tim({ habits: { done: 16, target: 20 } }, 'thoi-quen')?.pct).toBe(100);
  });

  it('ngày có ghi: cách ngày (14/28) là đạt', () => {
    expect(tim({ loggedDays: 14 }, 'ngay-co-ghi')?.status).toBe('dat');
  });

  it('tài khoản trống: mọi chỉ số "chưa có số" trừ ngày có ghi', () => {
    const c = countByStatus(buildKpis(base));
    expect(c).toEqual({ dat: 0, 'theo-doi': 0, 'chu-y': 1, 'chua-co': 8 });
  });
});

describe('ngân sách tháng', () => {
  const cat = (id: string, monthlyBudget: number | null): MoneyCategory => ({
    id,
    name: id,
    cell: 'monthlyExpense',
    archivedAt: null,
    icon: null,
    color: null,
    monthlyBudget,
  });
  const e = (categoryId: string, date: string, amount: number): MoneyEntry => ({
    id: categoryId + date + amount,
    date,
    amount,
    cell: 'monthlyExpense',
    categoryId,
    note: null,
  });

  it('nhịp tháng: ngày 15 tháng 30 ngày là nửa tháng', () => {
    expect(monthPace('2026-11', '2026-11-15')).toBe(0.5);
    expect(monthPace('2026-10', '2026-11-15')).toBe(1);
  });

  it('⚑ ngày 10 mà tiêu 60% là "để ý" dù chưa vượt; quá 100% là "đã quá"', () => {
    expect(budgetState(0.6, 1 / 3)).toBe('watch');
    expect(budgetState(0.3, 1 / 3)).toBe('ok');
    expect(budgetState(1.1, 1)).toBe('over');
  });

  it('chỉ danh mục có ngân sách, chỉ khoản trong tháng', () => {
    const r = budgetRows(
      [cat('an', 2_000_000), cat('xe', null)],
      [e('an', '2026-11-03', 500_000), e('an', '2026-10-30', 9_000_000), e('xe', '2026-11-03', 1)],
      '2026-11',
      '2026-11-15',
    );
    expect(r.map((x) => [x.category.id, x.spent, x.used, x.state])).toEqual([
      ['an', 500_000, 0.25, 'ok'],
    ]);
  });
});
