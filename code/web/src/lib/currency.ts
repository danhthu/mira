/**
 * Đơn vị tiền (29/11/2026, theo ý Founder).
 *
 * Mặc định theo VÙNG của máy, không theo ngôn ngữ app: người Việt ở Mỹ dùng app tiếng
 * Việt vẫn tiêu đô. Thứ tự dò:
 *   1. Mã vùng trong ngôn ngữ của máy (vi-VN → VND, id-ID → IDR, en-SG → SGD, ...).
 *   2. Múi giờ (Asia/Ho_Chi_Minh → VND, Asia/Jakarta → IDR, ...).
 *   3. Ngôn ngữ không kèm vùng: vi → VND, id → IDR.
 *   4. Không dò được thì USD.
 * Người dùng chọn lại được ở Thiết lập; đã chọn thì giữ lựa chọn đó.
 *
 * Số tiền lưu là số nguyên theo đơn vị đang chọn. Đô, euro, ringgit... không có xu: "$4.50"
 * ghi thành $5. Mira đếm để nhìn lại cả tháng, không để đối soát từng xu. Đổi đơn vị không
 * quy đổi số đã ghi, chỉ đổi cách hiện.
 */
export type Currency = 'VND' | 'IDR' | 'USD' | 'EUR' | 'SGD' | 'MYR' | 'THB' | 'PHP';
export const CURRENCIES: readonly Currency[] = [
  'VND',
  'IDR',
  'USD',
  'EUR',
  'SGD',
  'MYR',
  'THB',
  'PHP',
];
const KEY = 'mira.currency';

const SYMBOL: Record<Currency, string> = {
  VND: '₫',
  IDR: 'Rp',
  USD: '$',
  EUR: '€',
  SGD: 'S$',
  MYR: 'RM',
  THB: '฿',
  PHP: '₱',
};

const EURO_REGIONS = new Set(
  'AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK'.split(' '),
);

const BY_REGION: Record<string, Currency> = {
  VN: 'VND',
  ID: 'IDR',
  US: 'USD',
  SG: 'SGD',
  MY: 'MYR',
  TH: 'THB',
  PH: 'PHP',
};

const BY_ZONE: Record<string, Currency> = {
  'Asia/Ho_Chi_Minh': 'VND',
  'Asia/Saigon': 'VND',
  'Asia/Jakarta': 'IDR',
  'Asia/Pontianak': 'IDR',
  'Asia/Makassar': 'IDR',
  'Asia/Jayapura': 'IDR',
  'Asia/Singapore': 'SGD',
  'Asia/Kuala_Lumpur': 'MYR',
  'Asia/Kuching': 'MYR',
  'Asia/Bangkok': 'THB',
  'Asia/Manila': 'PHP',
};

function fromRegion(region: string): Currency | null {
  const r = region.toUpperCase();
  if (EURO_REGIONS.has(r)) return 'EUR';
  return BY_REGION[r] ?? null;
}

/** Dò đơn vị tiền theo máy. Tách ra để test được với dữ liệu giả. */
export function detectCurrency(languages: readonly string[], timeZone: string): Currency {
  for (const tag of languages) {
    const region = /^[a-z]{2,3}(?:-[A-Za-z]{4})?-([A-Za-z]{2})\b/.exec(tag)?.[1];
    const c = region === undefined ? null : fromRegion(region);
    if (c !== null) return c;
  }
  const z = BY_ZONE[timeZone];
  if (z !== undefined) return z;
  if (timeZone.startsWith('Europe/')) {
    // Múi giờ châu Âu không nói chắc là euro (London, Zurich...), nên chỉ đoán khi ngôn ngữ
    // cũng là một tiếng dùng euro.
    const euroLang = /^(de|fr|it|es|nl|pt|fi|el|sk|sl|et|lv|lt|mt|ga|hr)\b/;
    if (languages.some((l) => euroLang.test(l))) return 'EUR';
  }
  for (const tag of languages) {
    if (/^vi\b/i.test(tag)) return 'VND';
    if (/^(id|in)\b/i.test(tag)) return 'IDR';
  }
  return 'USD';
}

function detectFromDevice(): Currency {
  try {
    const langs =
      typeof navigator === 'undefined'
        ? []
        : navigator.languages.length > 0
          ? navigator.languages
          : [navigator.language];
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
    return detectCurrency(langs, zone);
  } catch {
    return 'USD';
  }
}

let detected: Currency | null = null;

export function currency(): Currency {
  try {
    const v = localStorage.getItem(KEY);
    if (v !== null && (CURRENCIES as readonly string[]).includes(v)) return v as Currency;
    // Đã đăng nhập từ trước khi có đơn vị tiền (29/11/2026): số đã ghi là đồng. Giữ VND.
    if (v === null && detected === null && localStorage.getItem('mira.token') !== null) {
      localStorage.setItem(KEY, 'VND');
      return 'VND';
    }
  } catch {
    /* bị chặn thì dò theo máy */
  }
  detected ??= detectFromDevice();
  return detected;
}

export function setCurrency(c: Currency): void {
  try {
    localStorage.setItem(KEY, c);
  } catch {
    /* bỏ qua */
  }
}

/** Chỉ cho test. */
export function setDetectedCurrencyForTest(c: Currency | null): void {
  detected = c;
}

/** Ký hiệu cho ô nhập và số tiền: "₫", "Rp", "$", "€"... */
export function currencySymbol(c: Currency = currency()): string {
  return SYMBOL[c];
}

/** Đồng và rupiah viết số trơn ("342k"), các đơn vị khác có ký hiệu đứng trước ("$12"). */
export function symbolFirst(c: Currency = currency()): boolean {
  return c !== 'VND' && c !== 'IDR';
}
