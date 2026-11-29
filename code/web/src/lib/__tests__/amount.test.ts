import { describe, expect, it } from 'vitest';
import { setLangForTest } from '../../i18n';
import { amountForInput, parseAmount, shortNumber, showAmount, typeAmount } from '../amount';
import { detectCurrency } from '../currency';
import { vnd } from '../format';
import { setDetectedCurrencyForTest } from '../currency';

describe('đọc số tiền gõ tắt k/m/b', () => {
  it.each([
    ['60000', 60_000],
    ['60.000', 60_000],
    ['60,000', 60_000],
    ['60k', 60_000],
    ['1,5k', 1_500],
    ['1k5', 1_500],
    ['2m', 2_000_000],
    ['1,5m', 1_500_000],
    ['1.5m', 1_500_000],
    ['1m2', 1_200_000],
    ['2b', 2_000_000_000],
    ['1,2b', 1_200_000_000],
    ['1tr2', 1_200_000],
    ['18 triệu', 18_000_000],
    ['2 tỷ', 2_000_000_000],
    ['45rb', 45_000],
    ['8 juta', 8_000_000],
    ['1,5jt', 1_500_000],
    ['3 miliar', 3_000_000_000],
    ['  500K ', 500_000],
  ])('%s → %d', (s, n) => {
    expect(parseAmount(s)).toBe(n);
  });

  it.each(['', 'abc', '2x', '1,5m2', '--'])('không đọc được: "%s"', (s) => {
    expect(parseAmount(s)).toBeNaN();
  });
});

describe('viết số rút gọn', () => {
  it('k, m, b; dấu thập phân theo tiếng', () => {
    setLangForTest('vi');
    expect(shortNumber(342_000)).toBe('342k');
    expect(shortNumber(18_500_000)).toBe('18,5m');
    expect(shortNumber(9_400_000_000)).toBe('9,4b');
    expect(shortNumber(-2_200_000)).toBe('−2,2m');
    setLangForTest('en');
    expect(shortNumber(18_500_000)).toBe('18.5m');
    expect(shortNumber(1_850, true)).toBe('1.9k');
    setLangForTest('vi');
  });

  it('tiền theo đơn vị: đồng, rupiah số trơn; đô có ký hiệu', () => {
    setDetectedCurrencyForTest('IDR');
    expect(vnd(45_000)).toBe('45k');
    setDetectedCurrencyForTest('USD');
    setLangForTest('en');
    expect(vnd(42)).toBe('$42');
    expect(vnd(1_850)).toBe('$1.9k');
    expect(vnd(-1_200_000)).toBe('−$1.2m');
    setLangForTest('vi');
    setDetectedCurrencyForTest('VND');
    expect(vnd(2_900_000)).toBe('2,9m');
  });

  it('giá trị điền sẵn đọc lại ra đúng số', () => {
    for (const n of [500, 2_000, 2_500, 500_000, 1_250_000, 2_000_000, 1_234_567, 3_000_000_000]) {
      expect(parseAmount(amountForInput(n))).toBe(n);
    }
    expect(amountForInput(2_000_000)).toBe('2m');
    expect(amountForInput(1_250_000)).toBe('1,25m');
  });
});

describe('ô nhập tiền khi gõ', () => {
  it('bỏ dấu nhóm do ô chèn, giữ dấu thập phân và chữ đơn vị', () => {
    setLangForTest('vi');
    expect(typeAmount('2.0005')).toBe('20005');
    expect(typeAmount('1,5m')).toBe('1,5m');
    expect(showAmount('7500000')).toBe('7.500.000');
    expect(showAmount('1,5m')).toBe('1,5m');
    setLangForTest('en');
    expect(typeAmount('2,0005')).toBe('20005');
    expect(showAmount('7500000')).toBe('7,500,000');
    setLangForTest('vi');
  });
});

describe('đơn vị tiền theo máy', () => {
  it.each([
    [['vi-VN'], 'Asia/Ho_Chi_Minh', 'VND'],
    [['id-ID'], 'Asia/Jakarta', 'IDR'],
    [['en-US'], 'Asia/Jakarta', 'USD'],
    [['en'], 'Asia/Jakarta', 'IDR'],
    [['en'], 'Asia/Ho_Chi_Minh', 'VND'],
    [['vi'], 'America/Los_Angeles', 'VND'],
    [['en-SG'], 'Asia/Singapore', 'SGD'],
    [['de-DE'], 'Europe/Berlin', 'EUR'],
    [['en'], 'Europe/London', 'USD'],
    [['en'], '', 'USD'],
    [[], '', 'USD'],
  ] as const)('%j + %s → %s', (langs, zone, c) => {
    expect(detectCurrency(langs, zone)).toBe(c);
  });
});
