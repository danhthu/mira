import { describe, expect, it } from 'vitest';
import type { MoneyMonth } from '@mira/contract';
import { finScore, totalAssets, totalDebt } from '../finScore';

const thang = (p: Partial<MoneyMonth>): MoneyMonth => ({
  month: '2026-11',
  netIncome: null,
  monthlyExpense: null,
  investment: null,
  wastedMoney: null,
  debtPayment: null,
  debtBalance: null,
  netWorth: null,
  shortTermLoan: null,
  loanRepayment: null,
  realEstate: null,
  financialAssets: null,
  cashSavings: null,
  longTermDebt: null,
  shortTermDebt: null,
  updatedAt: null,
  ...p,
});

describe('finScore', () => {
  it('đủ cả bốn phần thì đủ 100', () => {
    const r = finScore(
      thang({
        netIncome: 50e6,
        monthlyExpense: 20e6,
        cashSavings: 200e6,
        realEstate: 1e9,
        longTermDebt: 0,
      }),
    );
    expect(r.score).toBe(100);
    expect(r.label).toBe('Vững');
  });

  it('tháng mẫu: thiếu 16%, vay 8tr, nợ 6%, dự phòng dư', () => {
    // Thu 50, chi 35, trả nợ 7,5 → dư 7,5/50 = 15% → 30·(0,35/0,4) = 26,25.
    // Vay 8tr = 16% thu → 20·(1 − 0,8) = 4. Nợ 6% → 25·0,88 = 22. Dự phòng ≥ 6 tháng → 25.
    const r = finScore(
      thang({
        netIncome: 50e6,
        monthlyExpense: 35e6,
        debtPayment: 7.5e6,
        investment: 15.5e6,
        shortTermLoan: 8e6,
        realEstate: 7.5e9,
        financialAssets: 1.5e9,
        cashSavings: 1e9,
        longTermDebt: 420e6,
        shortTermDebt: 180e6,
      }),
    );
    expect(r.parts.map((p) => Math.round((p.diem ?? 0) * 100) / 100)).toEqual([26.25, 22, 25, 4]);
    expect(r.score).toBe(77);
  });

  it('chỉ có một phần thì không chấm', () => {
    expect(finScore(thang({ cashSavings: 1e9 })).score).toBeNull();
    expect(finScore(null).score).toBeNull();
  });

  it('thiếu phần nào thì quy phần còn lại lên thang 100', () => {
    // Mức dư 30/30, vay bù 20/20, nợ 0/0 tài sản → 25/25: 75/75 = 100.
    const r = finScore(
      thang({ netIncome: 10e6, monthlyExpense: 8e6, debtBalance: 0, realEstate: 1e9 }),
    );
    expect(r.score).toBe(100);
  });

  it('chỉ hai phần thì chưa chấm (audit 28/11/2026)', () => {
    // Mức dư và vay bù thôi: từng ra 100 "Vững" cho tháng mới ghi 900k chi tiêu.
    const r = finScore(thang({ netIncome: 10e6, monthlyExpense: 8e6 }));
    expect(r.score).toBeNull();
  });

  it('tổng tài sản và nợ', () => {
    expect(totalAssets(thang({}))).toBeNull();
    expect(totalAssets(thang({ realEstate: 5, cashSavings: 2 }))).toBe(7);
    expect(totalDebt(thang({ debtBalance: 9 }))).toBe(9);
    expect(totalDebt(thang({ debtBalance: 9, shortTermDebt: 3 }))).toBe(3);
  });
});

describe('finScore — Mức dư nói cả con số của thẻ Dòng tiền (audit 28/11/2026)', () => {
  it('thiếu 4% trước đầu tư, hụt 2,2tr sau đầu tư: hai số cùng một câu', () => {
    const r = finScore(
      thang({
        netIncome: 15e6,
        monthlyExpense: 8.363e6,
        wastedMoney: 0.29e6,
        debtPayment: 7e6,
        investment: 1.5e6,
        debtBalance: 0,
        netWorth: 300e6,
      }),
    );
    const du = r.parts.find((p) => p.key === 'surplus');
    expect(du?.chu).toBe(
      'Thiếu 4% thu nhập sau chi, trả nợ, trả vay. Tính cả 1,5tr đầu tư thì hụt 2,2tr.',
    );
  });
});
