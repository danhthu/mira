/**
 * Đăng nhập Google ở trình duyệt.
 *
 * Phía này **chỉ lấy ID token rồi đưa cho máy chủ**. Không kiểm gì, không tin gì, không
 * quyết định ai là ai — mã chạy trong trình duyệt thì người dùng sửa được. Máy chủ kiểm
 * chữ ký, audience và `email_verified` (xem `be/src/services/google.ts`).
 *
 * Nút do chính Google vẽ, không phải nút tự làm. Lý do không phải thẩm mỹ: nút của Google
 * chạy trong iframe của họ, nên thao tác chọn tài khoản không đi qua mã của Mira.
 *
 * `VITE_GOOGLE_CLIENT_ID` **không phải bí mật** — nó nằm công khai trong gói JS. Chưa đặt
 * thì `googleBat` là false và màn đăng nhập ẩn nút đi thay vì hiện một nút hỏng.
 *
 * Khuôn lấy từ Vessel360 `web/src/lib/googleSignIn.ts`.
 *
 * App Android (29/11/2026): nút của Google không chạy trong WebView, nên app mở bảng chọn
 * tài khoản của chính Android qua `@capacitor-firebase/authentication` (skipNativeAuth:
 * chỉ lấy ID token, không tạo phiên Firebase). Cần `android/app/google-services.json` và
 * SHA-1 của khoá upload + khoá ký Play trong Firebase. Audience của ID token là web client
 * ID, nên máy chủ kiểm như bản web.
 */
import { Capacitor } from '@capacitor/core';
import { lang, t } from '../i18n';

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '';
export const googleEnabled = GOOGLE_CLIENT_ID !== '';

interface GsiId {
  initialize(o: {
    client_id: string;
    callback: (r: { credential: string }) => void;
    ux_mode?: 'popup';
    auto_select?: boolean;
  }): void;
  renderButton(el: HTMLElement, o: Record<string, unknown>): void;
  disableAutoSelect(): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GsiId } };
  }
}

let loading: Promise<GsiId> | null = null;

function loadGsi(): Promise<GsiId> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  loading ??= new Promise<GsiId>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () =>
      window.google?.accounts?.id
        ? resolve(window.google.accounts.id)
        : reject(new Error(t('lib.googleLoadFailed')));
    s.onerror = () => {
      // Xoá để lần bấm sau thử lại được; giữ promise hỏng thì nút chết vĩnh viễn.
      loading = null;
      reject(new Error(t('lib.googleLoadFailed')));
    };
    document.head.appendChild(s);
  });
  return loading;
}

/** Vẽ nút "Tiếp tục với Google" vào `el`. Mỗi lần chọn tài khoản thì gọi `onToken`. */
export async function renderGoogleButton(
  el: HTMLElement,
  onToken: (idToken: string) => void,
): Promise<void> {
  const id = await loadGsi();
  id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: (r) => onToken(r.credential),
    ux_mode: 'popup',
    // Không tự đăng nhập: vào Mira phải là một hành động có ý thức, không phải thứ xảy ra
    // với mình khi mở trang.
    auto_select: false,
  });
  el.innerHTML = '';
  id.renderButton(el, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    shape: 'pill',
    text: 'continue_with',
    logo_alignment: 'center',
    width: Math.min(400, Math.max(200, Math.round(el.getBoundingClientRect().width) || 320)),
    locale: lang(),
  });
}

/** Đang chạy trong app Android (Capacitor), không phải trình duyệt. */
export const isNative = Capacitor.isNativePlatform();

/** App: mở bảng chọn tài khoản Google của Android, trả ID token. Người dùng đóng bảng thì null. */
export async function nativeGoogleIdToken(): Promise<string | null> {
  const { FirebaseAuthentication } = await import('@capacitor-firebase/authentication');
  try {
    const r = await FirebaseAuthentication.signInWithGoogle();
    return r.credential?.idToken ?? null;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/cancel/i.test(msg)) return null;
    throw e;
  }
}

/** Sau khi thoát thì đừng tự đăng nhập lại bằng Google. */
export function googleSignOut(): void {
  if (isNative) {
    // Quên phiên Google trên máy, để lần sau được chọn lại tài khoản.
    void import('@capacitor-firebase/authentication')
      .then(({ FirebaseAuthentication }) => FirebaseAuthentication.signOut())
      .catch(() => {
        /* bỏ qua */
      });
    return;
  }
  try {
    window.google?.accounts?.id?.disableAutoSelect();
  } catch {
    /* chưa nạp GSI thì không có gì để tắt */
  }
}
