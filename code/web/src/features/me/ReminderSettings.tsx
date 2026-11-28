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
import { useAsync } from '../../lib/useAsync';
import { today } from '../../lib/date';
import { shiftWeekday } from '../../lib/reminder';
import { PushCard } from './PushCard';

const THU = [
  { so: '1', ten: 'T2' },
  { so: '2', ten: 'T3' },
  { so: '3', ten: 'T4' },
  { so: '4', ten: 'T5' },
  { so: '5', ten: 'T6' },
  { so: '6', ten: 'T7' },
  { so: '7', ten: 'CN' },
];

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
      setMoGo(false);
      setLoi('');
      state.reload();
    } catch (e: unknown) {
      setLoiNen(e instanceof Error ? e.message : 'Không lưu được lời nhắc.');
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
      <div className="label">NHẮC GHI</div>

      <p className="sm" style={{ marginTop: 8, lineHeight: 1.5 }}>
        Lời nhắc hiện <b>trong khung Nhật ký</b> khi bạn mở Mira, và thành thông báo trên điện thoại
        nếu bạn bật bên dưới. Ghi được một mục trong ngày thì hôm đó Mira thôi nhắc.
      </p>

      <PushCard />

      {ds.length === 0 && !moGo && (
        <p className="sm faint" style={{ marginTop: 12 }}>
          Chưa có lời nhắc nào.
        </p>
      )}

      {ds.map((n: Reminder) => (
        <div key={n.id} className="row" style={{ marginTop: 14 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 17, opacity: n.enabled ? 1 : 0.45 }}>
              {n.at}
            </div>
            <div className="sm" style={{ marginTop: 2 }}>
              {shiftWeekday(n.days)}
              {n.enabled ? '' : ' · đang tắt'}
            </div>
            {n.text !== null && (
              <div className="sm" style={{ marginTop: 3, fontStyle: 'italic' }}>
                “{n.text}”
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: 14, flex: 'none' }}>
            <button type="button" className="nhac__lien" onClick={() => void bat(n)}>
              {n.enabled ? 'Tắt' : 'Bật'}
            </button>
            <button type="button" className="nhac__lien" onClick={() => void xoa(n)}>
              Xoá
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
              aria-label="Giờ nhắc"
              className="nhac__gio"
            />
            <input
              value={loi}
              onChange={(e) => setLoi(e.target.value)}
              placeholder="Lời nhắc (không bắt buộc)"
              aria-label="Lời nhắc"
              className="nhac__loi"
            />
          </div>

          <div className="nhac-thu">
            {THU.map((t) => (
              <button
                key={t.so}
                type="button"
                className={days.includes(t.so) ? 'is-on' : ''}
                aria-pressed={days.includes(t.so)}
                onClick={() => doiNgay(t.so)}
              >
                {t.ten}
              </button>
            ))}
          </div>

          {days === '' && (
            <p className="sm" style={{ marginTop: 8 }}>
              Chọn ít nhất một thứ.
            </p>
          )}
          {loi_ !== null && (
            <p className="sm" style={{ marginTop: 8, color: 'var(--amber)' }}>
              {loi_}
            </p>
          )}

          <div className="row" style={{ marginTop: 14 }}>
            <button type="button" className="nhac__lien" onClick={() => setMoGo(false)}>
              Thôi
            </button>
            <button
              type="button"
              className="edit__save"
              disabled={days === '' || saving2}
              onClick={() => void them()}
            >
              {saving2 ? 'Đang lưu…' : 'Lưu'}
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
            + Thêm lời nhắc
          </button>
        )
      )}

      {ds.length >= REMINDER_CAP && !moGo && (
        <p className="sm faint" style={{ marginTop: 12 }}>
          Tối đa {REMINDER_CAP} lời nhắc. Nhiều hơn thì nó thành tiếng ồn.
        </p>
      )}
    </section>
  );
}
