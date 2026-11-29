import { Fragment, type ReactNode } from 'react';
import type { MomentKind, MoneyCell, TimeBucket } from '@mira/contract';
import { t } from '../../i18n';

/** Tên nhóm giờ theo ngôn ngữ đang dùng. */
export function bucketLabel(b: TimeBucket): string {
  if (b === 'work') return t('common.bucketWork');
  if (b === 'family') return t('common.bucketFamily');
  if (b === 'personal') return t('common.bucketPersonal');
  return t('common.bucketWaste');
}

/** Tên loại hạt theo ngôn ngữ đang dùng. */
export function grainLabel(k: MomentKind): string {
  if (k === 'candy') return t('common.grainCandy');
  if (k === 'salt') return t('common.grainSalt');
  return t('common.grainSeed');
}

/** Tên ô tiền theo ngôn ngữ đang dùng. Viết từng khoá ra để test i18n soát được. */
export function cellLabel(c: MoneyCell): string {
  const ten: Record<MoneyCell, () => string> = {
    netIncome: () => t('chat.cellNetIncome'),
    monthlyExpense: () => t('chat.cellMonthlyExpense'),
    investment: () => t('chat.cellInvestment'),
    wastedMoney: () => t('chat.cellWastedMoney'),
    debtPayment: () => t('chat.cellDebtPayment'),
    debtBalance: () => t('chat.cellDebtBalance'),
    netWorth: () => t('chat.cellNetWorth'),
    shortTermLoan: () => t('chat.cellShortTermLoan'),
    loanRepayment: () => t('chat.cellLoanRepayment'),
    realEstate: () => t('chat.cellRealEstate'),
    financialAssets: () => t('chat.cellFinancialAssets'),
    cashSavings: () => t('chat.cellCashSavings'),
    longTermDebt: () => t('chat.cellLongTermDebt'),
    shortTermDebt: () => t('chat.cellShortTermDebt'),
  };
  return ten[c]();
}

/**
 * Câu có chỗ chèn thành phần (link, chữ đậm): "Chi tiết ở {link}." → ["Chi tiết ở ", <Link/>, "."].
 * Cả câu nằm trong một khoá, nên thứ tự từ theo đúng từng tiếng.
 */
export function rich(s: string, nodes: Readonly<Record<string, ReactNode>>): ReactNode {
  const parts = s.split(/\{(\w+)\}/g);
  return parts.map((p, i) =>
    i % 2 === 1 ? <Fragment key={i}>{p in nodes ? nodes[p] : `{${p}}`}</Fragment> : p,
  );
}
