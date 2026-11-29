import { useState } from 'react';
import type { MoneyCategory, MoneyEntry } from '@mira/contract';
import { store } from '../../lib/store';
import { vnd } from '../../lib/format';
import { budgetRows, budgetTotal, monthPace, type BudgetState } from '../../lib/budget';
import { t } from '../../i18n';
import { rich } from './labels';
import { amountForInput, parseAmount } from '../../lib/amount';
import { currencySymbol } from '../../lib/currency';

const NHAN: Record<BudgetState, string> = {
  ok: t('money.budgetOk'),
  watch: t('money.budgetWatch'),
  over: t('money.budgetOver'),
};

/**
 * Ngân sách tháng theo danh mục. Vạch đen là nhịp tháng: hôm nay là ngày thứ mấy trong
 * tháng thì "nên" tiêu tới đâu. Luật đọc ở `lib/budget.ts`.
 */
export function BudgetCard({
  month,
  today,
  categories,
  entries,
  onChanged,
}: {
  readonly month: string;
  readonly today: string;
  readonly categories: readonly MoneyCategory[];
  readonly entries: readonly MoneyEntry[];
  readonly onChanged: () => void;
}) {
  const [sua, setSua] = useState(false);
  const rows = budgetRows(categories, entries, month, today);
  const pace = monthPace(month, today);
  const tong = budgetTotal(rows);
  const coTheDat = categories.filter(
    (c) => c.archivedAt === null && (c.cell === 'monthlyExpense' || c.cell === 'wastedMoney'),
  );

  return (
    <div className="card ns">
      {/* Nhãn đứng một mình, nút việc nằm TRONG thẻ (29/11/2026, theo ý Founder): ô trống
          mời đặt ngay tại chỗ. */}
      <div className="label">{t('money.budgetTitle')}</div>

      {rows.length === 0 && !sua && (
        <div className="ns__trong">
          <span className="sm">{t('money.budgetEmptyHint')}</span>
          <button type="button" className="ns__nut" onClick={() => setSua(true)}>
            {t('money.budgetNotSet')} <span aria-hidden="true">›</span>
          </button>
        </div>
      )}

      {rows.length > 0 && !sua && (
        <>
          <p className="sm day__chu">
            {rich(
              t('money.budgetSpent', { budget: vnd(tong.budget), pct: Math.round(pace * 100) }),
              { spent: <b>{vnd(tong.spent)}</b> },
            )}
          </p>
          {rows.map((r) => (
            <div key={r.category.id} className="ns__dong">
              <div className="row">
                <b className="ns__ten">{r.category.name}</b>
                <span className="sm">
                  {vnd(r.spent)} / {vnd(r.budget)}
                </span>
              </div>
              <div className="ns__thanh" aria-hidden="true">
                <i
                  className={`ns__dat ns__dat--${r.state}`}
                  style={{ width: `${Math.min(100, Math.round(r.used * 100))}%` }}
                />
                <span className="ns__nhip" style={{ left: `${Math.round(pace * 100)}%` }} />
              </div>
              <div className={`sm ns__tt ns__tt--${r.state}`}>
                {Math.round(r.used * 100)}% · {NHAN[r.state]}
                {r.state === 'over'
                  ? t('money.budgetOverBy', { amount: vnd(r.spent - r.budget) })
                  : ''}
              </div>
            </div>
          ))}
        </>
      )}

      {sua && coTheDat.map((c) => <BudgetInput key={c.id} c={c} onChanged={onChanged} />)}

      {(sua || rows.length > 0) && (
        <button type="button" className="nhac__them ns__sua" onClick={() => setSua(!sua)}>
          {sua ? t('common.done') : t('money.budgetEdit')}
        </button>
      )}
    </div>
  );
}

function BudgetInput({
  c,
  onChanged,
}: {
  readonly c: MoneyCategory;
  readonly onChanged: () => void;
}) {
  // Nhập thẳng số tiền, gõ tắt k/m/b được (29/11/2026); trước đây nhập theo nghìn.
  const [v, setV] = useState(c.monthlyBudget === null ? '' : amountForInput(c.monthlyBudget));
  const [loi, setLoi] = useState<string | null>(null);

  async function luu(): Promise<void> {
    const k = v.trim() === '' ? null : parseAmount(v);
    if (k !== null && (!Number.isFinite(k) || k <= 0)) {
      setLoi(t('money.budgetInvalid'));
      return;
    }
    if (k === c.monthlyBudget) return;
    try {
      await store.setMoneyCategoryBudget(c.id, k);
      setLoi(null);
      onChanged();
    } catch (e: unknown) {
      setLoi(e instanceof Error ? e.message : t('common.saveFailed'));
    }
  }

  return (
    <div className="ns__nhap">
      <label htmlFor={`ns-${c.id}`} className="ns__ten">
        {c.name}
      </label>
      <input
        id={`ns-${c.id}`}
        inputMode="text"
        placeholder={t('money.budgetPlaceholder')}
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => void luu()}
        onKeyDown={(e) => {
          if (e.key === 'Enter') void luu();
        }}
      />
      <span className="sm">{t('money.budgetUnit', { cur: currencySymbol() })}</span>
      {loi !== null && <p className="sm day__chu ns__loi">{loi}</p>}
    </div>
  );
}
