import { useEffect, useState } from 'react';
import { store } from '../../lib/store';
import { pushState, turnOff, turnOn, type PushState } from '../../lib/push';

/**
 * Thông báo đẩy cho lời nhắc, trên ĐÚNG thiết bị đang cầm.
 *
 * Một câu phải nói thẳng: máy chủ Mira đang chạy trên laptop, tắt máy là không có thông
 * báo nào. Lời nhắc trong khung Nhật ký thì vẫn luôn còn.
 */
const CHU: Record<PushState, string> = {
  unsupported:
    'Trình duyệt này không nhận được thông báo đẩy. Lời nhắc vẫn hiện trong khung Nhật ký.',
  'ios-install':
    'Trên iPhone, cài Mira lên màn hình chính trước (thẻ Cài Mira bên dưới), rồi mở Mira từ biểu tượng đó để bật thông báo.',
  'server-off': 'Máy chủ chưa bật thông báo đẩy.',
  denied:
    'Bạn đã chặn thông báo cho Mira. Mở cài đặt trang của trình duyệt, cho phép Thông báo, rồi quay lại đây.',
  off: 'Đang tắt trên thiết bị này.',
  on: 'Đang bật trên thiết bị này. Tới giờ nhắc mà hôm đó bạn chưa ghi gì, điện thoại sẽ rung.',
};

export function PushCard() {
  const [st, setSt] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    void pushState().then(setSt);
  }, []);

  async function doi(): Promise<void> {
    setBusy(true);
    setMsg(null);
    try {
      setSt(st === 'on' ? await turnOff() : await turnOn());
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : 'Không đổi được. Thử lại sau.');
    } finally {
      setBusy(false);
    }
  }

  async function thu(): Promise<void> {
    setBusy(true);
    setMsg(null);
    try {
      const r = await store.pushTest();
      setMsg(
        r.sent > 0
          ? `Đã gửi thử tới ${r.sent} thiết bị. Không thấy gì thì kiểm chế độ Không làm phiền.`
          : 'Chưa gửi được tới thiết bị nào. Tắt rồi bật lại thông báo.',
      );
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : 'Không gửi được.');
    } finally {
      setBusy(false);
    }
  }

  const coNut = st === 'on' || st === 'off';

  return (
    <div className="day">
      <div className="row">
        <b>Thông báo đẩy</b>
        {coNut && (
          <button
            type="button"
            role="switch"
            aria-checked={st === 'on'}
            className={`day__sw${st === 'on' ? ' is-on' : ''}`}
            disabled={busy}
            onClick={() => void doi()}
          >
            <span />
            <span className="sr">{st === 'on' ? 'Tắt thông báo' : 'Bật thông báo'}</span>
          </button>
        )}
      </div>
      <p className="sm day__chu">{st === null ? 'Đang kiểm…' : CHU[st]}</p>
      {st === 'on' && (
        <button type="button" className="nhac__them" disabled={busy} onClick={() => void thu()}>
          Gửi thử một thông báo
        </button>
      )}
      <p className="sm faint day__chu">
        Thông báo đi từ máy chủ Mira. Máy chủ tắt thì không có thông báo; lời nhắc trong khung Nhật
        ký vẫn còn khi bạn mở app.
      </p>
      {msg !== null && <p className="sm day__chu">{msg}</p>}
    </div>
  );
}
