import { useEffect, useState } from 'react';
import { store } from '../../lib/store';
import { track } from '../../lib/track';
import { pushState, turnOff, turnOn, type PushState } from '../../lib/push';
import { t } from '../../i18n';

/**
 * Thông báo đẩy cho lời nhắc, trên ĐÚNG thiết bị đang cầm.
 *
 * Một câu phải nói thẳng: máy chủ Mira đang chạy trên laptop, tắt máy là không có thông
 * báo nào. Lời nhắc trong khung Nhật ký thì vẫn luôn còn.
 */
const CHU: Record<PushState, () => string> = {
  unsupported: () => t('me.pushUnsupported'),
  'ios-install': () => t('me.pushIosInstall'),
  'server-off': () => t('me.pushServerOff'),
  denied: () => t('me.pushDenied'),
  off: () => t('me.pushOff'),
  on: () => t('me.pushOn'),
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
      const moi = st === 'on' ? await turnOff() : await turnOn();
      setSt(moi);
      // Thông báo đẩy là đòn bẩy giữ chân mạnh nhất Mira có. Cần biết bao nhiêu người bật
      // thật, và bao nhiêu người bật xong lại tắt.
      track('push_toggled', { val: moi, ok: moi === 'on' });
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : t('me.pushToggleFailed'));
    } finally {
      setBusy(false);
    }
  }

  async function thu(): Promise<void> {
    setBusy(true);
    setMsg(null);
    try {
      const r = await store.pushTest();
      setMsg(r.sent > 0 ? t('me.pushTestSent', { n: r.sent }) : t('me.pushTestNone'));
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : t('me.pushSendFailed'));
    } finally {
      setBusy(false);
    }
  }

  const coNut = st === 'on' || st === 'off';

  return (
    <div className="day">
      <div className="row">
        <b>{t('me.pushTitle')}</b>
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
            <span className="sr">{st === 'on' ? t('me.pushTurnOff') : t('me.pushTurnOn')}</span>
          </button>
        )}
      </div>
      <p className="sm day__chu">{st === null ? t('me.pushChecking') : CHU[st]()}</p>
      {st === 'on' && (
        <button type="button" className="nhac__them" disabled={busy} onClick={() => void thu()}>
          {t('me.pushSendTest')}
        </button>
      )}
      <p className="sm faint day__chu">{t('me.pushServerNote')}</p>
      {msg !== null && <p className="sm day__chu">{msg}</p>}
    </div>
  );
}
