import { useState } from 'react';
import { store } from '../../lib/store';
import { closeSession } from '../../lib/session';
import { googleSignOut } from '../../lib/google';
import { turnOff } from '../../lib/push';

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
      await store.deleteAccount(go.trim());
      closeSession();
      googleSignOut();
      onDeleted();
    } catch (e: unknown) {
      setLoi(e instanceof Error ? e.message : 'Không xoá được. Thử lại sau.');
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <div className="label">Xoá tài khoản</div>
      {!mo ? (
        <>
          <p className="sm day__chu">
            Xoá hẳn tài khoản và mọi thứ bạn đã ghi: giờ, tiền, hạt, mục tiêu, thói quen, nhật ký
            chat. Không lấy lại được.
          </p>
          <button type="button" className="nhac__lien" onClick={() => setMo(true)}>
            Tôi muốn xoá tài khoản
          </button>
        </>
      ) : (
        <>
          <p className="sm day__chu">
            Muốn giữ một bản thì xuất file ở thẻ phía trên trước. Sau khi xoá, Mira không còn gì để
            xuất.
          </p>
          <label className="sm day__chu" htmlFor="xoa-tk" style={{ display: 'block' }}>
            Gõ <b>{username}</b> để xác nhận:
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
              Thôi
            </button>
            <button
              type="button"
              className="xoa-tk__nut"
              disabled={!dung || busy}
              onClick={() => void xoa()}
            >
              {busy ? 'Đang xoá…' : 'Xoá hẳn tài khoản'}
            </button>
          </div>
          {loi !== null && <p className="sm day__chu">{loi}</p>}
        </>
      )}
    </div>
  );
}
