/**
 * Thiết lập nhắc.
 *
 * Lời nhắc có hai đường (27/11/2026):
 *   1. Trong khung Nhật ký: mở Mira là thấy. Luôn có.
 *   2. Thông báo đẩy về thiết bị đã bật (`PushCard`). Chỉ khi máy chủ Mira đang chạy —
 *      máy chủ nằm trên laptop, nên thẻ đẩy nói thẳng điều đó. Đừng sửa thành lời hứa.
 */
import { useState } from 'react';
import { REMINDER_CAP, type Reminder } from '@mira/contract';
import { store } from '../../lib/store';
import { track } from '../../lib/track';
import { useAsync } from '../../lib/useAsync';
import { today, weekdayShort } from '../../lib/date';
import { t } from '../../i18n';
import { shiftWeekday } from '../../lib/reminder';
import { PushCard } from './PushCard';

const THU = ['1', '2', '3', '4', '5', '6', '7'].map((so, i) => ({
  so,
  ten: () => weekdayShort(i),
}));

export function ReminderSettings() {
  const day = today();
  const state = useAsync(() => store.listReminders(day, day), [day]);
  const ds = state.data?.reminders ?? [];

  const [moGo, setMoGo] = useState(false);
  const [gio, setGio] = useState('21:00');
  const [days, setDays] = useState('1234567');
  const [loi, setLoi] = useState('');
  const [saving2, setDangLuu] = useState(false);
  const [loi_, setLoiNen] = useState<string | null>(null);

  const doiNgay = (so: string) =>
    setDays((d) => (d.includes(so) ? d.replace(so, '') : [...d.split(''), so].sort().join('')));

  async function them(): Promise<void> {
    if (days === '' || saving2) return;
    setDangLuu(true);
    setLoiNen(null);
    try {
      await store.createReminder({ at: gio, days, text: loi.trim() === '' ? null : loi.trim() });
      // Giờ nhắc và số ngày trong tuần. KHÔNG gửi `loi` — đó là chữ người ta tự viết.
      track('reminder_added', { val: gio, n: days.length });
      setMoGo(false);
      setLoi('');
      state.reload();
    } catch (e: unknown) {
      setLoiNen(e instanceof Error ? e.message : t('me.reminderSaveFailed'));
    } finally {
      setDangLuu(false);
    }
  }

  async function bat(n: Reminder): Promise<void> {
    await store.updateReminder(n.id, { enabled: !n.enabled });
    state.reload();
  }

  async function xoa(n: Reminder): Promise<void> {
    await store.deleteReminder(n.id);
    state.reload();
  }

  return (
    <section className="card" style={{ marginTop: 14 }}>
      <div className="label">{t('me.remindersTitle')}</div>

      <p className="sm" style={{ marginTop: 8, lineHeight: 1.5 }}>
        {t('me.remindersIntroBefore')} <b>{t('me.remindersIntroBold')}</b>{' '}
        {t('me.remindersIntroAfter')}
      </p>

      <PushCard />

      {ds.length === 0 && !moGo && (
        <p className="sm faint" style={{ marginTop: 12 }}>
          {t('me.noReminders')}
        </p>
      )}

      {ds.map((n: Reminder) => (
        <div key={n.id} className="row" style={{ marginTop: 14 }}>
          <div style={{ minWidth: 0 }}>
            <div
              style={{ fontWeight: 700, fontSize: 'var(--fs-xl)', opacity: n.enabled ? 1 : 0.45 }}
            >
              {n.at}
            </div>
            <div className="sm" style={{ marginTop: 2 }}>
              {shiftWeekday(n.days)}
              {n.enabled ? '' : t('me.reminderOffTag')}
            </div>
            {n.text !== null && (
              <div className="sm" style={{ marginTop: 3, fontStyle: 'italic' }}>
                “{n.text}”
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: 14, flex: 'none' }}>
            <button type="button" className="nhac__lien" onClick={() => void bat(n)}>
              {n.enabled ? t('me.turnOff') : t('me.turnOn')}
            </button>
            <button type="button" className="nhac__lien" onClick={() => void xoa(n)}>
              {t('me.remove')}
            </button>
          </div>
        </div>
      ))}

      {moGo ? (
        <div style={{ marginTop: 16 }}>
          <div className="row" style={{ gap: 10 }}>
            <input
              type="time"
              value={gio}
              onChange={(e) => setGio(e.target.value)}
              aria-label={t('me.reminderTime')}
              className="nhac__gio"
            />
            <input
              value={loi}
              onChange={(e) => setLoi(e.target.value)}
              placeholder={t('me.reminderTextPlaceholder')}
              aria-label={t('me.reminderText')}
              className="nhac__loi"
            />
          </div>

          <div className="nhac-thu">
            {THU.map((w) => (
              <button
                key={w.so}
                type="button"
                className={days.includes(w.so) ? 'is-on' : ''}
                aria-pressed={days.includes(w.so)}
                onClick={() => doiNgay(w.so)}
              >
                {w.ten()}
              </button>
            ))}
          </div>

          {days === '' && (
            <p className="sm" style={{ marginTop: 8 }}>
              {t('me.pickADay')}
            </p>
          )}
          {loi_ !== null && (
            <p className="sm" style={{ marginTop: 8, color: 'var(--amber)' }}>
              {loi_}
            </p>
          )}

          <div className="row" style={{ marginTop: 14 }}>
            <button type="button" className="nhac__lien" onClick={() => setMoGo(false)}>
              {t('me.never')}
            </button>
            <button
              type="button"
              className="edit__save"
              disabled={days === '' || saving2}
              onClick={() => void them()}
            >
              {saving2 ? t('common.saving') : t('common.save')}
            </button>
          </div>
        </div>
      ) : (
        ds.length < REMINDER_CAP && (
          <button
            type="button"
            className="nhac__them"
            onClick={() => setMoGo(true)}
            style={{ marginTop: 14 }}
          >
            {t('me.addReminder')}
          </button>
        )
      )}

      {ds.length >= REMINDER_CAP && !moGo && (
        <p className="sm faint" style={{ marginTop: 12 }}>
          {t('me.reminderCap', { n: REMINDER_CAP })}
        </p>
      )}
    </section>
  );
}
