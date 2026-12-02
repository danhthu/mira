import { useEffect, useRef, useState } from 'react';
import type { User } from '@mira/contract';
import { store } from '../../lib/store';
import { openSession } from '../../lib/session';
import { googleEnabled, isNative, nativeGoogleIdToken, renderGoogleButton } from '../../lib/google';
import { devLogin, devLoginReady, devLoginUser } from '../../lib/devLogin';
import { track } from '../../lib/track';
import { t } from '../../i18n';
import { LangSwitch } from './LangSwitch';

/**
 * Màn đăng nhập.
 *
 * KHÔNG CÒN ĐĂNG KÝ. Từ 25/11/2026 người mới vào bằng Google, và lần đầu đăng nhập chính
 * là lần tài khoản được tạo — không có màn riêng để tạo.
 *
 * Mật khẩu vẫn còn, nhưng xuống dưới và phải bấm mới mở: nó là đường cho các tài khoản
 * đã có từ trước, không phải đường chính. Mật khẩu chỉ tồn tại trong ô nhập cho tới lúc
 * gửi đi — không lưu, không ghi lại, không điền sẵn.
 *
 * Thông báo lỗi lấy nguyên văn từ máy chủ, vì chính máy chủ mới biết sai ở đâu, và nó cố
 * tình không nói rõ sai tên hay sai mật khẩu.
 */
export function AuthScreen({ onSignIn }: { readonly onSignIn: (user: User) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loi, setLoi] = useState<string | null>(null);
  const [sending, setDangGui] = useState(false);
  const oNut = useRef<HTMLDivElement>(null);

  /** Đưa ID token Google cho máy chủ đổi lấy phiên Mira. Web và app dùng chung. */
  function withGoogleToken(idToken: string, stillValid: () => boolean): void {
    setDangGui(true);
    setLoi(null);
    store
      .google({ idToken })
      .then((kq) => {
        openSession(kq.token);
        // Mira không có màn đăng ký riêng, nên chỉ máy chủ biết đây là người mới hay
        // người quay lại (`isNew` trong AuthResponse). Đoán ở client là đoán sai.
        track(kq.isNew === true ? 'sign_up' : 'login', { method: 'google' });
        onSignIn(kq.user);
      })
      .catch((cause: unknown) => {
        setLoi(cause instanceof Error ? cause.message : t('auth.serverUnreachable'));
      })
      .finally(() => {
        if (stillValid()) setDangGui(false);
      });
  }

  async function nativeGoogle(): Promise<void> {
    setLoi(null);
    try {
      const idToken = await nativeGoogleIdToken();
      if (idToken !== null) withGoogleToken(idToken, () => true);
    } catch (cause: unknown) {
      setLoi(cause instanceof Error ? cause.message : t('auth.googleLoadFailed'));
    }
  }

  useEffect(() => {
    if (!googleEnabled || isNative || oNut.current === null) return;
    let stillValid = true;

    void renderGoogleButton(oNut.current, (idToken) => {
      if (!stillValid) return;
      withGoogleToken(idToken, () => stillValid);
    }).catch((cause: unknown) => {
      if (stillValid) setLoi(cause instanceof Error ? cause.message : t('auth.googleLoadFailed'));
    });

    return () => {
      stillValid = false;
    };
  }, [onSignIn]);

  async function guiMatKhau(): Promise<void> {
    if (username.trim() === '' || password === '') return;
    setDangGui(true);
    setLoi(null);
    try {
      const kq = await store.login({ username: username.trim(), password });
      openSession(kq.token);
      // Đường tên/mật khẩu không bao giờ tạo tài khoản — tài khoản đến từ Google hoặc
      // từ công cụ dòng lệnh — nên ở đây luôn là `login`.
      track('login', { method: 'username' });
      setPassword('');
      onSignIn(kq.user);
    } catch (cause: unknown) {
      setLoi(cause instanceof Error ? cause.message : t('auth.serverUnreachable'));
    } finally {
      setDangGui(false);
    }
  }

  const o = {
    width: '100%',
    background: 'var(--surface)',
    border: '1.5px solid #d7dfe9',
    borderRadius: 13,
    padding: '12px 15px',
    fontSize: 'var(--fs-lg)',
  } as const;

  return (
    <div
      className="screen-body"
      style={{ justifyContent: 'center', paddingBottom: 24, position: 'relative' }}
    >
      <div style={{ position: 'absolute', top: 14, right: 16 }}>
        <LangSwitch />
      </div>
      <div style={{ marginBottom: 6 }}>
        <div className="title" style={{ fontSize: 30 }}>
          Mira
        </div>
        <p className="sm" style={{ marginTop: 6, lineHeight: 1.5 }}>
          {t('auth.signInPrompt')}
        </p>
      </div>

      {googleEnabled && !isNative && (
        <div ref={oNut} style={{ display: 'flex', justifyContent: 'center', minHeight: 44 }} />
      )}
      {googleEnabled && isNative && (
        <button
          type="button"
          className="google-native"
          disabled={sending}
          onClick={() => void nativeGoogle()}
        >
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path
              fill="#FFC107"
              d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
            />
            <path
              fill="#FF3D00"
              d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
            />
            <path
              fill="#4CAF50"
              d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
            />
            <path
              fill="#1976D2"
              d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
            />
          </svg>
          {t('auth.continueWithGoogle')}
        </button>
      )}

      {loi !== null && (
        <p className="empty" style={{ color: 'var(--amber)' }}>
          {loi}
        </p>
      )}

      {/* Đăng nhập nhanh khi đang làm. Bản thật không có nút này, và cũng không có thông
          tin đăng nhập nào trong gói — xem `lib/devLogin.ts` để biết vì sao. */}
      {devLoginReady && (
        <button
          type="button"
          disabled={sending}
          onClick={() => {
            setDangGui(true);
            setLoi(null);
            devLogin()
              .then(onSignIn)
              .catch((cause: unknown) => {
                setLoi(cause instanceof Error ? cause.message : t('auth.quickFailed'));
                setDangGui(false);
              });
          }}
          style={{
            border: '1.5px dashed var(--brand)',
            color: 'var(--brand)',
            borderRadius: 13,
            padding: '11px 15px',
            fontWeight: 600,
            fontSize: 'var(--fs-md)',
          }}
        >
          {sending ? t('auth.entering') : t('auth.quickLogin', { user: devLoginUser() })}
        </button>
      )}

      {/* Ô tên và mật khẩu hiện sẵn (28/11/2026, theo ý Founder): trước đây nằm sau nút
          "Đăng nhập bằng mật khẩu", người dùng tài khoản thường phải bấm thêm một lần. */}
      <>
        <input
          id="auth-username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder={t('auth.username')}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          style={o}
        />
        <input
          id="auth-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void guiMatKhau();
          }}
          placeholder={t('auth.password')}
          autoComplete="current-password"
          style={o}
        />
        <button
          type="button"
          onClick={() => void guiMatKhau()}
          disabled={sending}
          style={{
            background: 'var(--navy)',
            color: '#fff',
            borderRadius: 13,
            padding: '13px 15px',
            fontWeight: 600,
            fontSize: 'var(--fs-lg)',
            opacity: sending ? 0.6 : 1,
          }}
        >
          {sending ? t('auth.sending') : t('auth.signIn')}
        </button>
      </>

      <p className="empty" style={{ marginTop: 10 }}>
        {t('auth.dataNote')}
      </p>
      <p className="empty" style={{ marginTop: 4 }}>
        <a href="/privacy">{t('auth.privacyPolicy')}</a> · <a href="/terms">{t('auth.terms')}</a>
      </p>
    </div>
  );
}
