import type { MoneyCategory, MoneyEntry } from '@mira/contract';

/**
 * Tách chi tiêu thành THIẾT YẾU và HƯỞNG THỤ (29/11/2026, theo bản thiết kế Founder gửi).
 *
 * Mira chưa có ô đánh dấu cho từng danh mục, nên đoán bằng chữ — và đoán theo thứ tự:
 *
 *   1. Ghi chú có chữ của hưởng thụ (cà phê, trà sữa, nhậu, xem phim, du lịch, mua sắm…)
 *      thì là hưởng thụ, dù nằm trong danh mục nào. "Ăn uống: cà phê" là hưởng thụ.
 *   2. Không thì xét tên danh mục, cùng bộ chữ ấy.
 *   3. Còn lại là THIẾT YẾU: chợ búa, hoá đơn, đi lại, học phí, và mọi khoản chưa rõ.
 *
 * Mặc định nghiêng về thiết yếu, có chủ ý: xếp nhầm một khoản cần thiết vào "hưởng thụ"
 * là app trách người ta; xếp nhầm chiều ngược lại chỉ làm phần hưởng thụ nhỏ đi một chút.
 */
export interface ExpenseSplit {
  readonly essential: number;
  readonly leisure: number;
}

const HUONG_THU =
  /huong thu|ca phe|cafe|coffee|tra sua|nhau|bia|xem phim|phim|du lich|mua sam|shopping|qua tang|mua qua|game|spa|giai tri|karaoke|an ngoai|tiec/;

function chuan(s: string): string {
  return s
    .replace(/\[mẫu\]/gi, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase();
}

export function isLeisure(e: MoneyEntry, categories: readonly MoneyCategory[]): boolean {
  if (HUONG_THU.test(chuan(e.note ?? ''))) return true;
  const ten =
    e.categoryId === null ? '' : (categories.find((c) => c.id === e.categoryId)?.name ?? '');
  return HUONG_THU.test(chuan(ten));
}

export function splitExpense(
  entries: readonly MoneyEntry[],
  categories: readonly MoneyCategory[],
): ExpenseSplit {
  let essential = 0;
  let leisure = 0;
  for (const e of entries) {
    if (e.cell !== 'monthlyExpense') continue;
    if (isLeisure(e, categories)) leisure += e.amount;
    else essential += e.amount;
  }
  return { essential, leisure };
}
