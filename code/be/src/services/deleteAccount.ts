/**
 * Xoá tài khoản, ngay trong app, xoá HẲN.
 *
 * ─────────────────────── XOÁ HẲN, KHÔNG XOÁ MỀM ───────────────────────
 *
 * Mọi chỗ khác trong Mira xoá mềm (`deleted_at`) để người dùng lỡ tay còn lấy lại. Ở đây
 * thì không: người ta bấm "xoá tài khoản" là muốn dữ liệu của mình biến khỏi máy chủ,
 * kể cả nhật ký chat. Giữ lại một bản "đã xoá" là nói dối họ.
 *
 * Nên trước khi xoá, màn hình mời xuất file. Và phải gõ đúng tên đăng nhập: một cú bấm
 * nhầm không được phép xoá hai năm nhật ký.
 *
 * ─────────────────────── THỨ TỰ ───────────────────────
 *
 * Khoá ngoại không có CASCADE (trừ chat_log và các bảng của migration 016), nên con trước
 * cha. Danh sách bảng lấy từ information_schema ngày 27/11/2026: mọi bảng có cột user_id.
 * Thêm bảng mới có user_id thì PHẢI thêm vào đây — test `deleteAccount.test.ts` giữ danh
 * sách này khớp với migration.
 */
import type { IDatabase } from '../shared/interfaces/IDatabase';
import { badRequest } from '../shared/errors';

export const DELETE_ORDER = [
  'UPDATE goal SET handed_over_to = NULL WHERE user_id = $1',
  'DELETE FROM habit_check WHERE user_id = $1',
  'DELETE FROM habit WHERE user_id = $1',
  'DELETE FROM goal WHERE user_id = $1',
  'DELETE FROM money_entry WHERE user_id = $1',
  'DELETE FROM money_category WHERE user_id = $1',
  'DELETE FROM money WHERE user_id = $1',
  'DELETE FROM moment WHERE user_id = $1',
  'DELETE FROM time_entry WHERE user_id = $1',
  'DELETE FROM routine_skip WHERE user_id = $1',
  'DELETE FROM routine WHERE user_id = $1',
  'DELETE FROM category WHERE user_id = $1',
  'DELETE FROM reminder_sent WHERE user_id = $1',
  'DELETE FROM reminder_skip WHERE user_id = $1',
  'DELETE FROM reminder WHERE user_id = $1',
  'DELETE FROM push_subscription WHERE user_id = $1',
  'DELETE FROM user_target WHERE user_id = $1',
  'DELETE FROM chat_log WHERE user_id = $1',
  'DELETE FROM app_user WHERE id = $1',
] as const;

export async function deleteAccount(
  db: IDatabase,
  userId: string,
  username: string,
  confirm: unknown,
): Promise<void> {
  if (typeof confirm !== 'string' || confirm.trim().toLowerCase() !== username.toLowerCase()) {
    throw badRequest('Gõ đúng tên đăng nhập để xác nhận xoá.');
  }
  await db.transaction(async (tx) => {
    for (const sql of DELETE_ORDER) await tx.execute(sql, [userId]);
  });
}
