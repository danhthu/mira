import type { MoneyRow } from '../../shared/types/rows';
import type { Money } from '../../entities/Money';

export function toMoney(row: MoneyRow): Money {
  return {
    id: row.id,
    month: row.month,
    debtBalance: row.debt_balance,
    netWorth: row.net_worth,
    realEstate: row.real_estate ?? null,
    financialAssets: row.financial_assets ?? null,
    cashSavings: row.cash_savings ?? null,
    longTermDebt: row.long_term_debt ?? null,
    shortTermDebt: row.short_term_debt ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}
