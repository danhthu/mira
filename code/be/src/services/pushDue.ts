/**
 * Lời nhắc nào tới lúc đẩy. Hàm thuần, không đụng CSDL hay mạng.
 *
 * Cùng luật với `web/src/lib/reminder.ts` (lời nhắc trong khung chat), thêm hai điều chỉ
 * phía đẩy mới cần:
 *
 *   1. Đã gửi hôm nay thì thôi. Bộ hẹn giờ chạy mỗi phút, phải nhớ mình đã gửi.
 *   2. Trễ quá `LATE_WINDOW_MIN` phút thì bỏ. Laptop tắt lúc 21:00, bật lại lúc 2 giờ sáng
 *      mà điện thoại rung "Hôm nay chưa ghi gì" thì tệ hơn là không rung. Lời nhắc trong
 *      khung chat vẫn còn đó cho lần mở app sau.
 */

import { tr } from '../shared/i18n';

export const LATE_WINDOW_MIN = 60;

export interface DueReminder {
  readonly id: string;
  readonly at: string;
  readonly days: string;
  readonly text: string | null;
  readonly enabled: boolean;
}

export interface LocalNow {
  /** YYYY-MM-DD theo múi giờ người dùng. */
  readonly date: string;
  /** Thứ theo ISO: 1 là thứ hai, 7 là chủ nhật. */
  readonly weekday: number;
  /** Số phút từ 0h theo múi giờ người dùng. */
  readonly minutes: number;
}

/** Giờ địa phương của một múi giờ IANA. Múi giờ lạ thì trả null chứ không đoán. */
export function localNow(now: Date, timeZone: string): LocalNow | null {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'short',
      hourCycle: 'h23',
    }).formatToParts(now);
  } catch {
    return null;
  }
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const wd = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(get('weekday')) + 1;
  const h = Number(get('hour'));
  const m = Number(get('minute'));
  if (wd === 0 || !Number.isFinite(h) || !Number.isFinite(m)) return null;
  return { date: `${get('year')}-${get('month')}-${get('day')}`, weekday: wd, minutes: h * 60 + m };
}

function minutesOf(at: string): number | null {
  const m = /^([01][0-9]|2[0-3]):([0-5][0-9])$/.exec(at);
  return m === null ? null : Number(m[1]) * 60 + Number(m[2]);
}

export function dueForPush(
  reminders: readonly DueReminder[],
  ctx: {
    readonly now: LocalNow;
    /** Lời nhắc đã bỏ qua hôm nay. */
    readonly skipped: ReadonlySet<string>;
    /** Lời nhắc đã đẩy hôm nay. */
    readonly sent: ReadonlySet<string>;
    /** Người dùng đã tự tay ghi gì hôm nay chưa. Mục do lịch lặp lại sinh ra không tính. */
    readonly logged: boolean;
  },
): DueReminder[] {
  if (ctx.logged) return [];
  return reminders.filter((r) => {
    if (!r.enabled || ctx.skipped.has(r.id) || ctx.sent.has(r.id)) return false;
    if (!r.days.includes(String(ctx.now.weekday))) return false;
    const m = minutesOf(r.at);
    if (m === null) return false;
    const late = ctx.now.minutes - m;
    return late >= 0 && late <= LATE_WINDOW_MIN;
  });
}

/**
 * Câu mặc định tiếng Việt, khớp với khung chat (`ChatScreen.tsx`). Bản ba tiếng nằm ở khoá
 * `push.defaultReminder` trong `shared/i18n.ts` — thông báo đẩy dùng khoá đó.
 */
export const DEFAULT_REMINDER_TEXT = tr('vi', 'push.defaultReminder');
