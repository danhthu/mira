import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { MoneyEntry, TimeEntry } from '@mira/contract';
import { checkMoney, checkTime, onAlerts, showAlerts, type Alert } from '../lib/alerts';
import { store } from '../lib/store';
import { today } from '../lib/date';
import { t } from '../i18n';

/**
 * Gọi sau khi ghi xong một khoản tiền. Đọc hỏng thì im lặng: khoản đã ghi rồi, không có
 * cảnh báo còn hơn báo một lỗi người ta không làm gì được.
 */
export function afterMoney(e: Pick<MoneyEntry, 'date' | 'amount' | 'cell' | 'categoryId'>): void {
  checkMoney(e, today(), {
    categories: () => store.listMoneyCategories(),
    entries: (tu, den) => store.listMoneyEntries(tu, den),
    targets: () => store.getTargets(),
  })
    .then(showAlerts)
    .catch(() => undefined);
}

export function afterTime(e: Pick<TimeEntry, 'date' | 'minutes' | 'bucket'>): void {
  checkTime(e, today(), {
    entries: (tu, den) => store.listTimeEntries(tu, den),
    targets: () => store.getTargets(),
  })
    .then(showAlerts)
    .catch(() => undefined);
}

/**
 * Khung cảnh báo chung, nằm ngay trên thanh tab. Ở lại tới khi người dùng bấm đóng: cảnh
 * báo tự tắt sau vài giây là cảnh báo người ta không kịp đọc.
 */
export function AlertHost() {
  const [list, setList] = useState<readonly Alert[]>([]);
  useEffect(
    () =>
      onAlerts((a) =>
        setList((cu) => [...cu.filter((x) => !a.some((y) => y.kind === x.kind)), ...a]),
      ),
    [],
  );
  if (list.length === 0) return null;
  return (
    <div className="canh-bao" role="status" aria-live="polite">
      {list.map((a) => (
        <div key={a.kind} className={`canh-bao__o canh-bao__o--${a.kind}`}>
          <p>{a.text}</p>
          <div className="canh-bao__nut">
            <Link to={a.to} onClick={() => setList((l) => l.filter((x) => x !== a))}>
              {t('ui.alertSee')}
            </Link>
            <button
              type="button"
              aria-label={t('ui.alertClose')}
              onClick={() => setList((l) => l.filter((x) => x !== a))}
            >
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
