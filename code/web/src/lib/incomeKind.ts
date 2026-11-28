import type { MoneyCategory, MoneyEntry } from '@mira/contract';

/**
 * Chia thu nhập tháng thành THƯỜNG XUYÊN và PHÁT SINH (29/11/2026, theo ý Founder).
 *
 * Mira không hỏi người dùng khoản nào là thường xuyên — thêm một câu hỏi lúc ghi là thêm
 * ma sát. Nên đoán, và luật đoán phải đọc được bằng một câu:
 *
 *   Một khoản thu là THƯỜNG XUYÊN khi nguồn của nó (danh mục, hoặc ghi chú nếu không có
 *   danh mục) đã có mặt ở ÍT NHẤT 2 trong 3 tháng trước, HOẶC tên nó có chữ "lương",
 *   HOẶC nó là khoản gộp "Số cũ" của migration 013.
 *   Còn lại là phát sinh: thưởng, bán đồ, việc ngoài một lần.
 *
 * Chữ "lương" để tháng đầu tiên dùng Mira không xếp lương vào phát sinh chỉ vì chưa có
 * lịch sử. Ngưỡng 2/3 tháng là đặt tay: một tháng lỡ ghi không làm lương thành phát sinh.
 */
export interface IncomeSplit {
  readonly regular: number;
  readonly extra: number;
}

/** Bỏ dấu, chữ thường, bỏ "[mẫu]" — để "Lương" và "luong" là một nguồn. */
function chuan(s: string): string {
  return s
    .replace(/\[mẫu\]/gi, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .toLowerCase()
    .trim();
}

function nguon(e: MoneyEntry): string {
  return e.categoryId !== null ? `dm:${e.categoryId}` : `gc:${chuan(e.note ?? '')}`;
}

export function splitIncome(
  now: readonly MoneyEntry[],
  /** Khoản thu của ba tháng trước, cùng định dạng. */
  past: readonly MoneyEntry[],
  categories: readonly MoneyCategory[],
): IncomeSplit {
  const thangCo = new Map<string, Set<string>>();
  for (const e of past) {
    if (e.cell !== 'netIncome') continue;
    const k = nguon(e);
    if (!thangCo.has(k)) thangCo.set(k, new Set());
    thangCo.get(k)?.add(e.date.slice(0, 7));
  }
  let regular = 0;
  let extra = 0;
  for (const e of now) {
    if (e.cell !== 'netIncome') continue;
    const ten = chuan(
      (e.categoryId !== null ? categories.find((c) => c.id === e.categoryId)?.name : null) ??
        e.note ??
        '',
    );
    // "Số cũ" là khoản gộp migration 013 sinh ra từ ô thu nhập ròng gõ tay cả tháng: nó là
    // thu nhập đều đặn của người đó, không phải một khoản bất chợt.
    const thuong =
      /\bluong\b/.test(ten) || ten === 'so cu' || (thangCo.get(nguon(e))?.size ?? 0) >= 2;
    if (thuong) regular += e.amount;
    else extra += e.amount;
  }
  return { regular, extra };
}
