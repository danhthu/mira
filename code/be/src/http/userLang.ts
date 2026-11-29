/**
 * Nhớ tiếng của người dùng cho thông báo đẩy (migration 021).
 *
 * Gọi ở MỌI request đã đăng nhập, nên phải rẻ: so với bản nhớ trong tiến trình trước, chỉ
 * khi khác mới chạm CSDL. Sau lần đầu mỗi người, request bình thường không tốn câu truy vấn
 * nào. Máy chủ khởi động lại thì bản nhớ trống, và lần đầu là một câu UPDATE có điều kiện
 * `lang <> $2` — tiếng không đổi thì không hàng nào bị ghi.
 *
 * Chỉ nhận header NÓI RÕ một trong ba tiếng. Không có header (curl, script) hay tiếng lạ thì
 * không đổi gì: đoán ở đây là đổi tiếng của thông báo đẩy sau lưng người dùng.
 *
 * Bản nhớ chỉ đúng khi chạy một tiến trình — giống `rateLimit.ts`. Chạy nhiều tiến trình
 * thì vẫn đúng, chỉ tốn thêm vài câu UPDATE không ghi gì.
 */
import type { UserRepository } from '../database/repositories/UserRepository';
import { explicitLang, type Lang } from '../shared/i18n';

const daBiet = new Map<string, Lang>();
let daBaoLoi = false;

export async function rememberLang(
  users: Pick<UserRepository, 'setLang'>,
  userId: string,
  header: string | undefined,
): Promise<void> {
  const lang = explicitLang(header);
  if (lang === null || daBiet.get(userId) === lang) return;
  try {
    await users.setLang(userId, lang);
    daBiet.set(userId, lang);
  } catch (e: unknown) {
    // Thường là CSDL chưa chạy migration 021. Báo một lần, không làm hỏng request.
    if (!daBaoLoi) {
      daBaoLoi = true;
      console.warn(
        JSON.stringify({
          level: 40,
          time: Date.now(),
          tag: 'luu_lang_hong',
          text: e instanceof Error ? e.message : String(e),
        }),
      );
    }
  }
}

/** Chỉ cho test. */
export function forgetLangCache(): void {
  daBiet.clear();
  daBaoLoi = false;
}
