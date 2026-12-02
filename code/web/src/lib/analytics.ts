/**
 * Cửa duy nhất ra plugin Firebase Analytics. Chỉ file này được `import` plugin;
 * mọi chỗ khác trong app gọi `lib/track.ts`.
 *
 * - **Chỉ app native gửi.** Web (mira.joybit.one) không gửi gì — xem `lib/track.ts`.
 * - **Không thu mã quảng cáo.** `AndroidManifest.xml` gỡ quyền `AD_ID` và đặt
 *   `google_analytics_adid_collection_enabled=false`, khớp khai báo Play "Advertising ID = không".
 * - **Không mạng thì Firebase giữ sự kiện trên máy** rồi gửi sau. App không bao giờ chờ.
 *
 * Bẫy đã trả giá ở Ant Zigzag (vuon-ti-hon, `decisions/2026-11-07-app-firebase-analytics.md`):
 * plugin Capacitor là một proxy trả lời **mọi** thuộc tính, kể cả `then`. Resolve một Promise
 * bằng chính nó thì Promise tưởng nó là thenable, gọi `FirebaseAnalytics.then()` và lỗi
 * "not implemented". Vì vậy phải bọc trong một object (`Box`), không trả plugin trần.
 */
import { Capacitor } from '@capacitor/core';

type Params = Record<string, string>;

type Box = { fa: typeof import('@capacitor-firebase/analytics').FirebaseAnalytics } | null;

let plugin: Promise<Box> | null = null;

/** Chỉ app native mới gửi số liệu, nên chỉ ở đó mới cần bày nút bật tắt. */
export const analyticsAvailable = Capacitor.isNativePlatform();

function load(): Promise<Box> {
  if (!plugin) {
    plugin = Capacitor.isNativePlatform()
      ? import('@capacitor-firebase/analytics')
          .then((m) => ({ fa: m.FirebaseAnalytics }))
          .catch(() => null)
      : Promise.resolve(null);
  }
  return plugin;
}

/** Ghi một sự kiện. Lỗi thì nuốt: đo lường không bao giờ được làm hỏng việc người ta đang ghi. */
export async function logEvent(name: string, params: Params = {}): Promise<void> {
  try {
    await (await load())?.fa.logEvent({ name, params });
  } catch {
    /* bỏ qua */
  }
}

/** Tên màn hình. Firebase gọi nó là screen_view. */
export async function setScreen(screenName: string): Promise<void> {
  try {
    await (await load())?.fa.setCurrentScreen({ screenName, screenClassOverride: 'MainActivity' });
  } catch {
    /* bỏ qua */
  }
}

/**
 * Bật tắt Firebase Analytics, kể cả các sự kiện nó tự thu (`first_open`, `session_start`).
 * Firebase nhớ giá trị này qua các lần mở app, nhưng chỉ áp dụng **đầy đủ** từ lần mở sau.
 */
export async function setCollection(on: boolean): Promise<void> {
  try {
    await (await load())?.fa.setEnabled({ enabled: on });
  } catch {
    /* bỏ qua */
  }
}
