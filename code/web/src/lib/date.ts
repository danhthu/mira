/** Ngày giờ thuần chuỗi YYYY-MM-DD, không kéo thư viện ngày tháng vào cho bốn hàm. */
import { lang, t } from '../i18n';

export function today(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Thứ hai của tuần chứa `date`. Tuần của Mira bắt đầu từ thứ hai. */
export function weekStartOf(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const weekday = (d.getUTCDay() + 6) % 7;
  return addDays(date, -weekday);
}

/** YYYY-MM của một ngày. */
export function monthOf(date: string): string {
  return date.slice(0, 7);
}

/** Tên thứ, thứ hai là 0: "Thứ 2" / "Monday" / "Senin". */
export function weekdayName(i: number): string {
  return t(`lib.weekday${i}`);
}

/** Tên thứ viết tắt, thứ hai là 0: "T2" / "Mon" / "Sen". */
export function weekdayShort(i: number): string {
  return t(`lib.wd${i}`);
}

/** Tên tháng, 1 → 12: "Tháng 1" / "January" / "Januari". */
export function monthName(m: number): string {
  return t(`lib.month${m}`);
}

/** "Thứ 2, 3/11" · "Monday, 11/3" · "Senin, 3/11". */
export function labelDay(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const weekday = weekdayName((d.getUTCDay() + 6) % 7);
  const day = d.getUTCDate();
  const month = d.getUTCMonth() + 1;
  return lang() === 'en' ? `${weekday}, ${month}/${day}` : `${weekday}, ${day}/${month}`;
}

/** Ngày ngắn không có thứ: "3/11" (vi, id) · "11/3" (en). */
export function shortDate(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const day = d.getUTCDate();
  const month = d.getUTCMonth() + 1;
  return lang() === 'en' ? `${month}/${day}` : `${day}/${month}`;
}
