import { describe, expect, it } from 'vitest';
import type { MoneyCategory, MoneyEntry } from '@mira/contract';
import { splitExpense } from '../expenseKind';

let n = 0;
const chi = (amount: number, note: string | null, categoryId: string | null = null) =>
  ({
    id: String((n += 1)),
    date: '2026-11-10',
    amount,
    cell: 'monthlyExpense',
    categoryId,
    note,
  }) as MoneyEntry;

const dm = [
  { id: 'an', name: 'Ăn uống' },
  { id: 'ms', name: 'Mua sắm' },
  { id: 'cho', name: 'Chợ búa' },
] as MoneyCategory[];

describe('splitExpense', () => {
  it('ghi chú hưởng thụ thắng danh mục thiết yếu', () => {
    expect(splitExpense([chi(45e3, 'Cà phê sáng', 'an'), chi(60e3, 'cơm trưa', 'an')], dm)).toEqual(
      {
        essential: 60e3,
        leisure: 45e3,
      },
    );
  });

  it('danh mục hưởng thụ, và mặc định là thiết yếu', () => {
    expect(splitExpense([chi(1e6, null, 'ms'), chi(2e6, null, 'cho'), chi(5e5, null)], dm)).toEqual(
      {
        essential: 2.5e6,
        leisure: 1e6,
      },
    );
  });

  it('dữ liệu mẫu ghi "Hưởng thụ [mẫu]"', () => {
    expect(
      splitExpense([chi(10e6, 'Hưởng thụ [mẫu]'), chi(25e6, 'Chi phí thiết yếu [mẫu]')], dm),
    ).toEqual({
      essential: 25e6,
      leisure: 10e6,
    });
  });

  it('bỏ qua khoản không phải chi tiêu', () => {
    const lp = { ...chi(1e6, 'cà phê'), cell: 'wastedMoney' } as MoneyEntry;
    expect(splitExpense([lp], dm)).toEqual({ essential: 0, leisure: 0 });
  });
});
