/**
 * Đọc và viết số tiền rút gọn (29/11/2026, theo ý Founder): k = nghìn, m = triệu, b = tỷ,
 * giống nhau ở mọi tiếng và mọi đơn vị tiền.
 *
 * Đọc được:
 *   "60000", "60.000", "60,000"         → 60000
 *   "60k", "1,5m", "1.5m", "2b"          → 60000, 1500000, 2000000000
 *   "1m2", "1k5"                         → 1200000, 1500 (như "1tr2" quen tay)
 *   cách cũ vẫn đọc: tr/triệu, tỷ/ty, nghìn/ng, rb/ribu, jt/juta, miliar/mlr
 * Không đọc được thì NaN.
 *
 * Lưu ý: "m" viết thường là TRIỆU (million), không phải miliar của tiếng Indonesia.
 */
import { decimalSep } from '../i18n';

const UNIT: ReadonlyArray<readonly [RegExp, number]> = [
  [/^(?:b|bn|tỷ|tỉ|ty|ti|miliar|mlr)$/, 1_000_000_000],
  [/^(?:m|mn|tr|triệu|trieu|jt|juta)$/, 1_000_000],
  [/^(?:k|nghìn|nghin|ng|rb|ribu)$/, 1_000],
];

export function parseAmount(raw: string): number {
  const s = raw.trim().toLowerCase().replace(/\s+/g, '');
  if (s === '') return NaN;
  const m = /^(\d+)(?:[.,](\d+))?([a-zà-ỹ]+)(\d*)$/.exec(s);
  if (m !== null) {
    const unit = UNIT.find(([re]) => re.test(m[3] ?? ''))?.[1];
    if (unit === undefined) return NaN;
    // "1,5m" có phần lẻ trước chữ; "1m2" có phần lẻ sau chữ. Không được có cả hai.
    if (m[2] !== undefined && m[4] !== '') return NaN;
    const frac = m[2] ?? m[4] ?? '';
    return Math.round((Number(m[1]) + (frac === '' ? 0 : Number(`0.${frac}`))) * unit);
  }
  const plain = s.replace(/[.,]/g, '');
  return /^\d+$/.test(plain) ? Number(plain) : NaN;
}

function trim(value: number, digits: number): string {
  return Number(value.toFixed(digits)).toString().replace('.', decimalSep());
}

/**
 * Số rút gọn không ký hiệu: 18_500_000 → "18,5m", 342_000 → "342k", 9_400_000_000 → "9,4b".
 * `kDecimal`: có lẻ ở hàng nghìn không ("1,9k"). Đồng và rupiah thì không (1.500đ → "2k"),
 * đô và euro thì có ($1.850 → "1.9k").
 */
export function shortNumber(n: number, kDecimal = false): string {
  const a = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  if (a >= 1_000_000_000) {
    const v = a / 1_000_000_000;
    return `${sign}${trim(v, v >= 100 ? 0 : 1)}b`;
  }
  if (a >= 1_000_000) {
    const v = a / 1_000_000;
    return `${sign}${v >= 100 ? Math.round(v) : trim(v, 1)}m`;
  }
  if (a >= 1_000) {
    const v = a / 1_000;
    return `${sign}${!kDecimal || v >= 100 ? Math.round(v) : trim(v, 1)}k`;
  }
  return `${sign}${a}`;
}

/** Giá trị điền sẵn vào ô nhập: ngắn mà đọc lại được đúng số ("2m", "1,25m", "500k"). */
export function amountForInput(n: number): string {
  const a = Math.abs(n);
  const exact = (unit: number, suffix: string): string | null => {
    const v = a / unit;
    return Number.isInteger(v * 1000) ? `${trim(v, 3)}${suffix}` : null;
  };
  if (a >= 1_000_000_000) return exact(1_000_000_000, 'b') ?? String(a);
  if (a >= 1_000_000) return exact(1_000_000, 'm') ?? String(a);
  if (a >= 1_000) return exact(1_000, 'k') ?? String(a);
  return String(a);
}

/**
 * Ô nhập tiền khi đang gõ (29/11/2026). Giữ chữ số, dấu thập phân và chữ đơn vị (k, m, b,
 * tr, jt…); bỏ dấu nhóm nghìn mà chính ô đã chèn vào để hiện, để "2.000" gõ thêm "5" thành
 * "20005" chứ không thành "2.0005".
 */
export function typeAmount(raw: string): string {
  const group = decimalSep() === ',' ? '.' : ',';
  return raw
    .replace(/[^\d.,a-zA-Zà-ỹ]/g, '')
    .split(group)
    .join('');
}

/** Ô nhập tiền khi hiện: số trơn thì chèn dấu nhóm nghìn ("7.500.000"), có chữ đơn vị thì để nguyên. */
export function showAmount(typed: string): string {
  if (!/^\d+$/.test(typed)) return typed;
  const group = decimalSep() === ',' ? '.' : ',';
  return typed.replace(/\B(?=(\d{3})+(?!\d))/g, group);
}

/** Đọc ô nhập tiền: trống là null, sai là NaN. */
export function readAmount(typed: string): number | null {
  return typed.trim() === '' ? null : parseAmount(typed);
}
