/**
 * Định dạng hiển thị. Hai quy tắc của Mira nằm ở đây:
 * giá trị chưa nhập hiện dấu hỏi xám chứ không hiện 0, và không có màu đỏ cho "chưa đủ".
 */

import { decimalSep, lang, t } from '../i18n';
import { shortNumber } from './amount';
import { currency, currencySymbol, symbolFirst } from './currency';

export const UNKNOWN = '?';

/** Số thập phân theo ngôn ngữ: "3,6" (vi, id) hay "3.6" (en). */
function dec(value: number, digits: number): string {
  return value.toFixed(digits).replace('.', decimalSep());
}

/** 215 → "3h 35m", 60 → "1h", 45 → "45m". */
export function minutes(value: number): string {
  const h = Math.floor(value / 60);
  const m = value % 60;
  // Indonesia: jam / menit → "3j 35m".
  const hu = lang() === 'id' ? 'j' : 'h';
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}${hu}`;
  return `${h}${hu} ${String(m).padStart(2, '0')}m`;
}

/** Giờ gọn cho nhãn donut: 215 → "3,6h". */
export function hours(value: number): string {
  return `${dec(value / 60, 1)}${lang() === 'id' ? 'j' : 'h'}`;
}

/**
 * Tiền rút gọn theo đơn vị đang chọn (`lib/currency.ts`), k = nghìn, m = triệu, b = tỷ
 * (29/11/2026, theo ý Founder). Tên `vnd` giữ lại vì 50 chỗ gọi.
 *   VND, IDR: 18_500_000 → "18,5m", 342_000 → "342k", 9_400_000_000 → "9,4b"
 *   USD, EUR…: 1_850 → "$1.9k", 42 → "$42"
 */
export function vnd(value: number | null): string {
  if (value === null) return UNKNOWN;
  const c = currency();
  if (!symbolFirst(c)) return shortNumber(value);
  const sign = value < 0 ? '−' : '';
  return `${sign}${currencySymbol(c)}${shortNumber(Math.abs(value), true)}`;
}

/** 367 phần nghìn → "36,7%". null → "?". */
export function perMille(value: number | null): string {
  if (value === null) return UNKNOWN;
  return `${dec(value / 10, 1)}%`;
}

/** 9.47 tháng → "9,5". null → "?". */
/**
 * Số tháng tự do, một cách ghi cho mọi màn (28/11/2026, audit): trước đây Nhật ký ghi
 * "1124", Chỉ số "1124,0", Tài chính "10 năm+".
 *   dưới 10   → một chữ số lẻ: "6,5"
 *   10 – 119  → số nguyên: "36"
 *   từ 120    → "10 năm+": quá mười năm thì con số chính xác không còn nói thêm gì.
 */
export function freeMonths(value: number | null): string | null {
  if (value === null) return null;
  if (value >= 120) return t('lib.tenYearsPlus');
  return value < 10 ? dec(value, 1) : String(Math.floor(value));
}

export function months(value: number | null): string {
  if (value === null) return UNKNOWN;
  return dec(value, 1);
}
