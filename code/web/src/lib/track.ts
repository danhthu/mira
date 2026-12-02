/**
 * Sự kiện GA4 của Mira. Màn hình gọi `track(...)`, không gọi plugin thẳng.
 *
 * ## Ba luật, không có ngoại lệ
 *
 * 1. **Không bao giờ gửi nội dung.** Không câu người ta gõ, không tên mục, không tên danh
 *    mục, không tên mục tiêu, không ghi chú. Mira là nhật ký đời người; chữ trong đó không
 *    đi đâu hết. Chỉ gửi *hình dạng* của hành động: loại gì, mấy cái, thành hay không.
 * 2. **Không bao giờ gửi số tiền, kể cả theo dải.** Vessel360 gửi theo dải vì một tiền tệ
 *    (IDR) và dải có nghĩa. Mira chạy vi/en/id với ba tiền tệ khác nhau, "1 triệu" ở hai
 *    nước là hai chuyện — dải sẽ là con số vô nghĩa đi kèm rủi ro thật. Chỉ gửi **số lượng**.
 * 3. **Không bao giờ gửi đường dẫn thật.** Tên màn hình lấy theo *mẫu* route
 *    (`/tai-chinh/:cell`), không theo đường dẫn có id.
 *
 * ## Mọi tham số là CHUỖI
 *
 * Bẫy Ant Zigzag trả giá ngày 17/11/2026 (`vuon-ti-hon/decisions/2026-11-17-app-do-luong-1-2-2.md`):
 * `@capacitor-firebase/analytics` đổi số nguyên JS thành `Bundle.putInt`, mà Firebase chỉ
 * nhận chuỗi, long và double — kiểu int **bị bỏ im lặng** và GA4 hiện "(not set)". Họ mất
 * một bản phát hành mới phát hiện. Nên `trackParams` đổi hết sang chuỗi tại đây, một chỗ.
 *
 * Hệ quả: GA4 không cộng hay tính trung bình các tham số này, chỉ chia nhóm được. Chấp nhận
 * được, vì câu hỏi của Mira ("bỏ ở màn nào", "trụ nào có người dùng") đều là phép chia nhóm.
 *
 * ## Nhớ đăng ký custom dimension
 *
 * Tham số nào chưa khai làm **custom dimension phạm vi Event** trên GA4 thì chỉ hiện trong
 * DebugView, không có trong báo cáo hay Explore. Danh sách phải khai: xem `PARAMS` ở dưới.
 */
import { matchPath } from 'react-router-dom';
import { analyticsAvailable, logEvent, setCollection, setScreen } from './analytics';

export type TrackEvent =
  // vào cửa
  | 'welcome_viewed'
  | 'welcome_done'
  | 'welcome_skipped'
  | 'sign_up'
  | 'login'
  // ghi — phễu chính của Mira
  | 'log_sent'
  | 'log_read'
  | 'log_saved'
  | 'log_undone'
  // năm trụ
  | 'habit_checked'
  | 'goal_saved'
  | 'revisit_answered'
  // cài đặt và dữ liệu
  | 'reminder_added'
  | 'push_toggled'
  | 'setting_change'
  | 'data_moved'
  | 'account_deleted'
  // lỗi (chỉ tên lỗi, không bao giờ message)
  | 'app_error';

/**
 * Tham số phải khai làm custom dimension trên GA4, nếu không báo cáo sẽ rỗng.
 * Giữ danh sách này khớp với những gì `track()` thực sự gửi.
 */
export const PARAMS = [
  'method', // google | username
  'source', // rules | ai | unparsed — bộ đọc câu đọc bằng gì
  'pillar', // time | money | grain | reminder | habit | goal
  'kind', // phân loại trong một trụ, ví dụ sugar | salt
  'n', // số lượng, dạng chuỗi
  'len', // short | medium | long — độ dài câu, KHÔNG phải nội dung câu
  'answering', // '1' nếu đang trả lời câu Mira hỏi
  'what', // tên cài đặt hoặc tên lỗi, luôn là hằng trong mã, không bao giờ là chữ người dùng
  'val', // giá trị cài đặt. KHÔNG đặt tên `value`: GA4 coi `value` là tham số tiền kiểu số
  'way', // import | export
  'ok', // '1' | '0'
] as const;

const KEY = 'mira_analytics';

let on = ((): boolean => {
  try {
    return localStorage.getItem(KEY) !== '0';
  } catch {
    return true;
  }
})();

// Nhắc lại mỗi lần mở app: Firebase nhớ cờ này, nhưng nhắc thì chắc hơn đoán.
if (!on) void setCollection(false);

export { analyticsAvailable };

export const analyticsOn = (): boolean => on;

export function setAnalytics(v: boolean): void {
  on = v;
  try {
    localStorage.setItem(KEY, v ? '1' : '0');
  } catch {
    /* bộ nhớ bị chặn */
  }
  void setCollection(v);
}

/** Mọi tham số thành chuỗi. Xem khối chú thích đầu file về `Bundle.putInt`. */
export function trackParams(
  params: Record<string, string | number | boolean | undefined>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined) continue;
    out[k] = typeof v === 'boolean' ? (v ? '1' : '0') : String(v).slice(0, 100);
  }
  return out;
}

// Móc cho kiểm thử: đặt `window.__trackSpy = []` thì mỗi sự kiện gửi đi cũng ghi vào đó.
type Spy = { __trackSpy?: [string, Record<string, string>][] };

export function track(
  name: TrackEvent,
  params: Record<string, string | number | boolean | undefined> = {},
): void {
  if (!on) return;
  const p = trackParams(params);
  (globalThis as Spy).__trackSpy?.push([name, p]);
  void logEvent(name, p);
}

/**
 * Độ dài câu theo nhóm. Dùng để biết người ta gõ câu ngắn hay cả đoạn — KHÔNG phải để
 * biết họ gõ gì.
 */
export function lenBand(text: string): 'short' | 'medium' | 'long' {
  const n = text.trim().length;
  if (n < 20) return 'short';
  if (n < 80) return 'medium';
  return 'long';
}

/**
 * Mẫu route của app, đúng thứ tự khớp. Phải khớp với `<Routes>` trong `app/App.tsx`.
 *
 * Quên cập nhật thì không hỏng gì và cũng không im lặng: màn mới rơi vào `/unknown`, và
 * `/unknown` tăng trên GA4 là tín hiệu danh sách này đã lạc hậu.
 */
const ROUTES = [
  '/',
  '/thoi-gian/tung-tuan',
  '/thoi-gian/:bucket',
  '/thoi-gian',
  '/hu',
  '/tai-chinh/tung-thang',
  '/tai-chinh/tong-quan',
  '/tai-chinh/:cell',
  '/tai-chinh',
  '/muc-tieu/hanh-trinh',
  '/muc-tieu',
  '/nhin-lai',
  '/thoi-quen',
  '/chi-so',
  '/toi',
] as const;

/** Đường dẫn thật → mẫu route. `/tai-chinh/an-uong` thành `/tai-chinh/:cell`. */
export function screenName(pathname: string): string {
  for (const pattern of ROUTES) {
    if (matchPath({ path: pattern, end: true }, pathname)) return pattern;
  }
  return '/unknown';
}

let lastScreen = '';

/** Gọi khi đổi màn. Lặp lại cùng một màn thì bỏ qua, đừng thổi phồng số. */
export function trackScreen(pathname: string): void {
  if (!on) return;
  const name = screenName(pathname);
  if (name === lastScreen) return;
  lastScreen = name;
  void setScreen(name);
}
