import { describe, expect, it } from 'vitest';
import type { MoneyCategory, MoneyEntry } from '@mira/contract';
import { splitIncome } from '../incomeKind';

let n = 0;
const thu = (date: string, amount: number, note: string | null, categoryId: string | null = null) =>
  ({ id: String((n += 1)), date, amount, cell: 'netIncome', categoryId, note }) as MoneyEntry;

const dm = [{ id: 'c1', name: 'Việc ngoài' } as MoneyCategory];

describe('splitIncome', () => {
  it('chữ "lương" là thường xuyên ngay tháng đầu', () => {
    expect(splitIncome([thu('2026-11-05', 15e6, 'Lương tháng 11')], [], dm)).toEqual({
      regular: 15e6,
      extra: 0,
    });
  });

  it('nguồn có ở 2 trong 3 tháng trước là thường xuyên, còn lại là phát sinh', () => {
    const past = [
      thu('2026-08-10', 3e6, null, 'c1'),
      thu('2026-10-10', 3e6, null, 'c1'),
      thu('2026-09-20', 2e6, 'Bán xe cũ'),
    ];
    const now = [
      thu('2026-11-10', 3e6, null, 'c1'),
      thu('2026-11-20', 2e6, 'bán xe cũ'),
      thu('2026-11-25', 5e6, 'Thưởng dự án'),
    ];
    expect(splitIncome(now, past, dm)).toEqual({ regular: 3e6, extra: 7e6 });
  });

  it('bỏ qua khoản không phải thu nhập', () => {
    const chi = { ...thu('2026-11-01', 1e6, 'Lương'), cell: 'monthlyExpense' } as MoneyEntry;
    expect(splitIncome([chi], [], dm)).toEqual({ regular: 0, extra: 0 });
  });
});
