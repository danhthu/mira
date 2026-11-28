import { useState } from 'react';
import type { MoneyCategory, MoneyEntry } from '@mira/contract';
import { store } from '../../lib/store';
import { vnd } from '../../lib/format';
import { budgetRows, budgetTotal, monthPace, type BudgetState } from '../../lib/budget';

const NHAN: Record<BudgetState, string> = {
  ok: 'Trong nhịp',
  watch: 'Nhanh hơn nhịp tháng',
  over: 'Đã quá ngân sách',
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
      <div className="label">Ngân sách tháng</div>

      {rows.length === 0 && !sua && (
        <div className="ns__trong">
          <span className="sm">Đặt cho vài danh mục hay tiêu nhất, ví dụ Ăn ngoài, Mua sắm.</span>
          <button type="button" className="ns__nut" onClick={() => setSua(true)}>
            Chưa thiết lập <span aria-hidden="true">›</span>
          </button>
        </div>
      )}

      {rows.length > 0 && !sua && (
        <>
          <p className="sm day__chu">
            Đã tiêu <b>{vnd(tong.spent)}</b> trên {vnd(tong.budget)} · đã qua{' '}
            {Math.round(pace * 100)}% tháng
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
                {r.state === 'over' ? ` (quá ${vnd(r.spent - r.budget)})` : ''}
              </div>
            </div>
          ))}
        </>
      )}

      {sua && coTheDat.map((c) => <BudgetInput key={c.id} c={c} onChanged={onChanged} />)}

      {(sua || rows.length > 0) && (
        <button type="button" className="nhac__them ns__sua" onClick={() => setSua(!sua)}>
          {sua ? 'Xong' : 'Sửa ngân sách'}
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
  const [v, setV] = useState(c.monthlyBudget === null ? '' : String(c.monthlyBudget / 1000));
  const [loi, setLoi] = useState<string | null>(null);

  async function luu(): Promise<void> {
    const k = v.trim() === '' ? null : Math.round(Number(v.replace(',', '.')) * 1000);
    if (k !== null && (!Number.isFinite(k) || k <= 0)) {
      setLoi('Nhập số nghìn đồng, ví dụ 2000 là 2 triệu.');
      return;
    }
    if (k === c.monthlyBudget) return;
    try {
      await store.setMoneyCategoryBudget(c.id, k);
      setLoi(null);
      onChanged();
    } catch (e: unknown) {
      setLoi(e instanceof Error ? e.message : 'Không lưu được.');
    }
  }

  return (
    <div className="ns__nhap">
      <label htmlFor={`ns-${c.id}`} className="ns__ten">
        {c.name}
      </label>
      <input
        id={`ns-${c.id}`}
        inputMode="decimal"
        placeholder="chưa đặt"
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => void luu()}
        onKeyDown={(e) => {
          if (e.key === 'Enter') void luu();
        }}
      />
      <span className="sm">nghìn/tháng</span>
      {loi !== null && <p className="sm day__chu ns__loi">{loi}</p>}
    </div>
  );
}
