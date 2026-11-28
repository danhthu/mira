/**
 * Ngân sách tháng theo danh mục: đã tiêu bao nhiêu, so với ngân sách VÀ so với số ngày
 * đã qua trong tháng.
 *
 * Ngày 10 mà đã tiêu 60% ngân sách thì đáng để ý, dù chưa vượt. Ngày 28 mà mới 90% thì
 * đang ổn. Nên trạng thái so với nhịp tháng, không so với 100%.
 *
 * Ba trạng thái, không có màu đỏ (ràng buộc cứng #3 của Mira: không bôi đỏ cái "chưa đủ"
 * hay "quá"). Vượt ngân sách là thông tin, không phải lỗi.
 */
import type { MoneyCategory, MoneyEntry } from '@mira/contract';

export type BudgetState = 'ok' | 'watch' | 'over';

export interface BudgetRow {
  readonly category: MoneyCategory;
  readonly spent: number;
  readonly budget: number;
  /** Đã tiêu / ngân sách. */
  readonly used: number;
  readonly state: BudgetState;
}

/** Phần tháng đã qua, tính cả hôm nay. Tháng đã qua = 1, tháng chưa tới = 0. */
export function monthPace(month: string, today: string): number {
  const [y, m] = month.split('-').map(Number);
  const days = new Date(Date.UTC(y ?? 2026, m ?? 1, 0)).getUTCDate();
  if (today.slice(0, 7) > month) return 1;
  if (today.slice(0, 7) < month) return 0;
  return Number(today.slice(8, 10)) / days;
}

/** Nhanh hơn nhịp tháng ngần này thì "để ý". */
export const WATCH_MARGIN = 0.1;

export function budgetState(used: number, pace: number): BudgetState {
  if (used > 1) return 'over';
  if (used > pace + WATCH_MARGIN) return 'watch';
  return 'ok';
}

export function budgetRows(
  categories: readonly MoneyCategory[],
  entries: readonly MoneyEntry[],
  month: string,
  today: string,
): BudgetRow[] {
  const pace = monthPace(month, today);
  return categories
    .filter((c) => c.monthlyBudget !== null && c.archivedAt === null)
    .map((c) => {
      const spent = entries
        .filter((e) => e.categoryId === c.id && e.date.startsWith(month))
        .reduce((t, e) => t + e.amount, 0);
      const budget = c.monthlyBudget as number;
      const used = spent / budget;
      return { category: c, spent, budget, used, state: budgetState(used, pace) };
    })
    .sort((a, b) => b.used - a.used);
}

/** Gộp: tổng đã tiêu trong các danh mục có ngân sách, trên tổng ngân sách. */
export function budgetTotal(rows: readonly BudgetRow[]): { spent: number; budget: number } {
  return rows.reduce((t, r) => ({ spent: t.spent + r.spent, budget: t.budget + r.budget }), {
    spent: 0,
    budget: 0,
  });
}
