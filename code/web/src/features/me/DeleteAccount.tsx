import { useState } from 'react';
import { store } from '../../lib/store';
import { closeSession } from '../../lib/session';
import { track } from '../../lib/track';
import { googleSignOut } from '../../lib/google';
import { turnOff } from '../../lib/push';
import { t } from '../../i18n';

/**
 * Xoá tài khoản ngay trong app. Xoá HẲN, không lấy lại được — xem
 * `be/src/services/deleteAccount.ts`.
 *
 * Hai lớp chặn bấm nhầm: phải mở khung ra, rồi gõ đúng tên đăng nhập. Và trước nút xoá
 * là lời mời xuất file, vì sau cú bấm này không còn gì để xuất.
 */
export function DeleteAccount({
  username,
  onDeleted,
}: {
  readonly username: string;
  readonly onDeleted: () => void;
}) {
  const [mo, setMo] = useState(false);
  const [go, setGo] = useState('');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const dung = go.trim().toLowerCase() === username.toLowerCase();

  async function xoa(): Promise<void> {
    setBusy(true);
    setLoi(null);
    try {
      // Tắt thông báo trên máy này trước: tài khoản mất rồi thì không còn ai để gọi.
      await turnOff().catch(() => undefined);
      // Ghi TRƯỚC khi xoá: xoá xong là app rời màn này ngay, sự kiện gửi sau sẽ rơi mất.
      // Đây là con số đau nhất và cũng là con số cần nhất.
      track('account_deleted');
      await store.deleteAccount(go.trim());
      closeSession();
      googleSignOut();
      onDeleted();
    } catch (e: unknown) {
      setLoi(e instanceof Error ? e.message : t('me.deleteFailed'));
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <div className="label">{t('me.deleteTitle')}</div>
      {!mo ? (
        <>
          <p className="sm day__chu">{t('me.deleteIntro')}</p>
          <button type="button" className="nhac__lien" onClick={() => setMo(true)}>
            {t('me.deleteOpen')}
          </button>
        </>
      ) : (
        <>
          <p className="sm day__chu">{t('me.deleteExportFirst')}</p>
          <label className="sm day__chu" htmlFor="xoa-tk" style={{ display: 'block' }}>
            {t('me.deleteTypeBefore')} <b>{username}</b> {t('me.deleteTypeAfter')}
          </label>
          <input
            id="xoa-tk"
            className="nhac__loi"
            autoComplete="off"
            autoCapitalize="off"
            value={go}
            onChange={(e) => setGo(e.target.value)}
            style={{ marginTop: 8, width: '100%' }}
          />
          <div className="row" style={{ marginTop: 10 }}>
            <button
              type="button"
              className="nhac__lien"
              onClick={() => {
                setMo(false);
                setGo('');
              }}
            >
              {t('me.never')}
            </button>
            <button
              type="button"
              className="xoa-tk__nut"
              disabled={!dung || busy}
              onClick={() => void xoa()}
            >
              {busy ? t('me.deleting') : t('me.deleteConfirm')}
            </button>
          </div>
          {loi !== null && <p className="sm day__chu">{loi}</p>}
        </>
      )}
    </div>
  );
}
