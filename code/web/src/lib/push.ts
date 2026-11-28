/**
 * Bật, tắt và thử thông báo đẩy trên thiết bị này.
 *
 * Máy chủ chọn lúc gửi (xem be/src/services/push.ts). Việc của phía này: xin quyền, lấy
 * "địa chỉ đẩy" của trình duyệt, gửi lên kèm múi giờ của thiết bị.
 *
 * iPhone: chỉ app ĐÃ "Thêm vào màn hình chính" mới xin được quyền thông báo (iOS 16.4+).
 * Mở trong Safari thường thì `PushManager` không có, và màn hình phải nói rõ cần cài trước.
 */
import { store } from './store';

export type PushState =
  | 'unsupported' // trình duyệt không có Push API
  | 'ios-install' // iPhone/iPad chưa cài lên màn hình chính
  | 'server-off' // máy chủ chưa có khoá VAPID
  | 'denied' // người dùng đã chặn thông báo cho trang này
  | 'off'
  | 'on';

export const isIos = (): boolean =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  // iPad đời mới tự nhận là Mac, nhưng có màn cảm ứng.
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

export const isStandalone = (): boolean =>
  window.matchMedia?.('(display-mode: standalone)').matches === true ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return (
      (await navigator.serviceWorker.getRegistration()) ??
      (await navigator.serviceWorker.register('/sw.js'))
    );
  } catch {
    return null;
  }
}

export async function pushState(): Promise<PushState> {
  if (isIos() && !isStandalone()) return 'ios-install';
  if (
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    !('Notification' in window)
  ) {
    return 'unsupported';
  }
  if (Notification.permission === 'denied') return 'denied';
  const key = await store.pushKey().catch(() => ({ publicKey: null }));
  if (key.publicKey === null) return 'server-off';
  const reg = await registration();
  const sub = await reg?.pushManager.getSubscription();
  return sub === null || sub === undefined ? 'off' : 'on';
}

/** Khoá VAPID dạng base64url → mảng byte, đúng dạng `applicationServerKey` đòi. */
export function keyBytes(b64url: string): Uint8Array {
  const pad = '='.repeat((4 - (b64url.length % 4)) % 4);
  const raw = atob((b64url + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export async function turnOn(): Promise<PushState> {
  const { publicKey } = await store.pushKey();
  if (publicKey === null) return 'server-off';
  // Phải gọi trong cú bấm của người dùng: trình duyệt chặn xin quyền tự phát.
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return perm === 'denied' ? 'denied' : 'off';
  const reg = await registration();
  if (reg === null) return 'unsupported';
  await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(publicKey) as BufferSource,
    }));
  const j = sub.toJSON();
  await store.pushSubscribe({
    endpoint: sub.endpoint,
    keys: { p256dh: j.keys?.p256dh ?? '', auth: j.keys?.auth ?? '' },
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
  return 'on';
}

export async function turnOff(): Promise<PushState> {
  const reg = await registration();
  const sub = await reg?.pushManager.getSubscription();
  if (sub !== null && sub !== undefined) {
    await store.pushUnsubscribe(sub.endpoint).catch(() => undefined);
    await sub.unsubscribe();
  }
  return 'off';
}
