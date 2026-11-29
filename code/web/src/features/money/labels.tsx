/**
 * Chữ dùng chung của phần Tài chính, theo ngôn ngữ đang chọn.
 *
 * `cellLabel` thay cho `MONEY_CELL_LABEL_VI` của contract: contract chỉ có tiếng Việt, mà
 * contract dùng chung với máy chủ nên không đặt bản dịch ở đó.
 */
import { Fragment, type ReactNode } from 'react';
import type { MoneyCell } from '@mira/contract';
import { t } from '../../i18n';
import { monthName } from '../../lib/date';

/** Tên một ô tiền: "Thu nhập ròng" / "Net income" / "Pendapatan bersih". */
export function cellLabel(c: MoneyCell): string {
  switch (c) {
    case 'netIncome':
      return t('money.cellNetIncome');
    case 'monthlyExpense':
      return t('money.cellMonthlyExpense');
    case 'investment':
      return t('money.cellInvestment');
    case 'wastedMoney':
      return t('money.cellWastedMoney');
    case 'debtPayment':
      return t('money.cellDebtPayment');
    case 'debtBalance':
      return t('money.cellDebtBalance');
    case 'netWorth':
      return t('money.cellNetWorth');
    case 'shortTermLoan':
      return t('money.cellShortTermLoan');
    case 'loanRepayment':
      return t('money.cellLoanRepayment');
    case 'realEstate':
      return t('money.cellRealEstate');
    case 'financialAssets':
      return t('money.cellFinancialAssets');
    case 'cashSavings':
      return t('money.cellCashSavings');
    case 'longTermDebt':
      return t('money.cellLongTermDebt');
    case 'shortTermDebt':
      return t('money.cellShortTermDebt');
  }
}

/** "2026-11" → "Tháng 11/2026" · "November 2026" · "November 2026". Đứng đầu câu. */
export function monthLabel(month: string): string {
  const [y, m] = month.split('-');
  return t('money.monthYear', { month: monthName(Number(m)), y: y ?? '' });
}

/** "2026-11" → "tháng 11/2026" · "November 2026": nằm giữa câu. */
export function monthInline(month: string): string {
  const [y, m] = month.split('-');
  return t('money.monthYear', { month: t(`money.mon${Number(m)}`), y: y ?? '' });
}

/** Tên tháng giữa câu, không năm: "tháng 11" · "November" · "November". */
export function monthWord(m: number): string {
  return t(`money.mon${m}`);
}

/** Nhãn cột: "T9" · "Sep". Sang tháng 1 thì kèm năm: "T1/27" · "Jan '27". */
export function monthCol(month: string): string {
  const [y, m] = month.split('-');
  const ngan = t(`money.monShort${Number(m)}`);
  return Number(m) === 1 ? t('money.colMonthYear', { m: ngan, y: (y ?? '').slice(2) }) : ngan;
}

/**
 * Chèn phần tử React vào chữ đã dịch: `rich(t('money.budgetSpent', {...}), { spent: <b>…</b> })`.
 * Biến nào `t()` không nhận thì còn nguyên `{tên}`, và ở đây được thay bằng phần tử.
 */
export function rich(s: string, parts: Readonly<Record<string, ReactNode>>): ReactNode {
  return s.split(/(\{\w+\})/g).map((p, i) => {
    const name = /^\{(\w+)\}$/.exec(p)?.[1];
    return <Fragment key={i}>{name !== undefined && name in parts ? parts[name] : p}</Fragment>;
  });
}
