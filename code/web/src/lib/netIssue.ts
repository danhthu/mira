import { MiraApiError } from './store';

/**
 * Báo "không tải được" cho cả app (28/11/2026, mục U4 của báo cáo audit).
 *
 * Trước đây lỗi mạng biến thành "không có dữ liệu": màn hiện "Hũ còn trống", "Chưa có
 * khoản nào"... trong khi thật ra là mất mạng. Người dùng không phân biệt được "chưa ghi
 * gì" với "chưa tải được". Giờ mọi lệnh đọc hỏng đều bật một cờ chung, và `NetNotice`
 * hiện một dải báo ở đầu màn.
 *
 * Không phải lỗi nào cũng bật cờ. Máy chủ trả 4xx (ví dụ tháng chưa có số) là câu trả lời
 * hợp lệ "không có", không phải hỏng. Chỉ mất mạng (fetch ném lỗi) và máy chủ hỏng (5xx)
 * mới bật.
 */
type Listener = (on: boolean) => void;

let on = false;
const listeners = new Set<Listener>();

function set(next: boolean): void {
  if (next === on) return;
  on = next;
  for (const l of listeners) l(on);
}

/** Lỗi này có phải "không tải được" không, hay chỉ là máy chủ nói "không có". */
export function isLoadFailure(cause: unknown): boolean {
  return !(cause instanceof MiraApiError) || cause.status >= 500;
}

/** Ghi nhận một lệnh đọc hỏng. */
export function reportLoadFailure(cause: unknown): void {
  if (isLoadFailure(cause)) set(true);
}

/** Xoá cờ, khi sang màn khác hoặc khi người dùng bấm Thử lại. */
export function clearLoadFailure(): void {
  set(false);
}

export function loadFailed(): boolean {
  return on;
}

export function onLoadFailure(l: Listener): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/**
 * Thay cho `.catch(() => [])` ở những lệnh đọc phụ: màn vẫn chạy với giá trị dự phòng,
 * nhưng nếu hỏng vì mạng thì cờ chung được bật để người dùng biết số có thể thiếu.
 */
export function softly<T>(fallback: T): (cause: unknown) => T {
  return (cause) => {
    reportLoadFailure(cause);
    return fallback;
  };
}
