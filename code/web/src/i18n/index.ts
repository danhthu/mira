/**
 * Đa ngôn ngữ (29/11/2026, theo ý Founder): tiếng Việt, tiếng Anh, tiếng Indonesia.
 *
 * `t()` là hàm thường, không phải hook: dùng được cả trong `lib/` (nhãn chỉ số, câu nhắc)
 * lẫn trong component. Đổi ngôn ngữ thì tải lại trang (`setLang`), nên không cần context
 * hay re-render: mọi chữ đọc lại từ đầu.
 *
 * Mỗi phần của app có một file từ điển riêng trong `dict/` (`time.ts`, `money.ts`…), mỗi
 * file xuất `{ vi, en, id }`. Khoá có tiền tố theo file: `time.addEntry`, `money.cashFlow`.
 * Test `i18n.test.ts` bắt khoá thiếu ở bất kỳ ngôn ngữ nào và khoá gọi trong mã mà không
 * có trong từ điển.
 *
 * Chèn biến: `t('time.hoursLeft', { n: 3 })` với chữ "Còn {n} giờ".
 * Số nhiều (chỉ tiếng Anh cần): có thêm khoá `<khoá>_one` thì dùng khi `n === 1`.
 */
import { DICTS } from './dict';

export type Lang = 'vi' | 'en' | 'id';
export const LANGS: readonly Lang[] = ['vi', 'en', 'id'];
export const LANG_NAME: Record<Lang, string> = {
  vi: 'Tiếng Việt',
  en: 'English',
  id: 'Bahasa Indonesia',
};

const STORAGE_KEY = 'mira.lang';

function detect(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'vi' || saved === 'en' || saved === 'id') return saved;
    // Đã đăng nhập từ trước khi Mira có nhiều tiếng (29/11/2026): người này vẫn đang dùng
    // tiếng Việt. Ghi lại luôn để lần sau không dò nữa. Chỉ máy cài mới mới dò theo máy.
    if (localStorage.getItem('mira.token') !== null) {
      localStorage.setItem(STORAGE_KEY, 'vi');
      return 'vi';
    }
  } catch {
    /* localStorage có thể bị chặn (WebView, chế độ riêng tư) */
  }
  const nav = (typeof navigator !== 'undefined' ? navigator.language : 'vi').toLowerCase();
  if (nav.startsWith('vi')) return 'vi';
  if (nav.startsWith('id') || nav.startsWith('in') || nav.startsWith('ms')) return 'id';
  // Bản tiếng Việt là bản gốc; máy đặt ngôn ngữ khác thì tiếng Anh dễ đọc hơn.
  return nav === '' ? 'vi' : 'en';
}

let current: Lang = detect();
if (typeof document !== 'undefined') document.documentElement.lang = current;

export function lang(): Lang {
  return current;
}

/** Chỉ cho test: đổi ngôn ngữ không tải lại trang. */
export function setLangForTest(l: Lang): void {
  current = l;
}

/** Đổi ngôn ngữ rồi tải lại trang để mọi chữ đọc lại. */
export function setLang(l: Lang): void {
  try {
    localStorage.setItem(STORAGE_KEY, l);
  } catch {
    /* không lưu được thì vẫn đổi trong lần mở này */
  }
  current = l;
  if (typeof window !== 'undefined') window.location.reload();
}

type Vars = Readonly<Record<string, string | number>>;

const flat: Record<Lang, Record<string, string>> = { vi: {}, en: {}, id: {} };
for (const [ns, d] of Object.entries(DICTS)) {
  for (const l of LANGS) {
    for (const [k, v] of Object.entries(d[l])) flat[l][`${ns}.${k}`] = v;
  }
}

/** Mọi khoá (theo tiếng Việt), cho test. */
export function allKeys(l: Lang = 'vi'): readonly string[] {
  return Object.keys(flat[l]);
}

export function t(key: string, vars?: Vars): string {
  const table = flat[current];
  let s: string | undefined;
  if (vars !== undefined && vars.n === 1) s = table[`${key}_one`];
  s ??= table[key] ?? flat.vi[key] ?? key;
  if (vars === undefined) return s;
  return s.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m));
}

/** Mã vùng cho Intl: số, ngày, tên thứ. */
export function locale(): string {
  return current === 'vi' ? 'vi-VN' : current === 'id' ? 'id-ID' : 'en-US';
}

/** Dấu thập phân của ngôn ngữ đang dùng: "," cho vi và id, "." cho en. */
export function decimalSep(): string {
  return current === 'en' ? '.' : ',';
}
