/**
 * Lối AI (1/12/2026): kiểm phần KHÔNG gọi mạng — JSON của Claude đổi sang Intent, và luật
 * khi nào bị coi là "yếu" để nhờ AI.
 */
import { describe, expect, it } from 'vitest';
import { aiEnabled, toIntents } from '../aiParse';
import { parseByRules, rulesAreWeak } from '../parseSentence';

const TODAY = '2026-12-01';
const item = (o: Record<string, unknown>) => ({
  kind: 'time',
  bucket: null,
  minutes: null,
  name: null,
  cell: null,
  amount: null,
  grain: null,
  text: null,
  date: TODAY,
  ...o,
});

describe('JSON của Claude → Intent', () => {
  it('đổi đủ ba loại', () => {
    const r = toIntents(
      {
        items: [
          item({ kind: 'time', bucket: 'family', minutes: 90, name: 'đưa con đi bơi' }),
          item({ kind: 'money', cell: 'monthlyExpense', amount: 45000, name: 'phở' }),
          item({ kind: 'money', cell: 'debtBalance', amount: 240000000 }),
          item({ kind: 'grain', grain: 'candy', text: 'con được khen' }),
        ],
      },
      TODAY,
    );
    expect(r.map((y) => y.kind)).toEqual(['time', 'money', 'money', 'grain']);
    expect(r[1]).toMatchObject({
      cell: 'monthlyExpense',
      vnd: 45000,
      adds: true,
      month: '2026-12',
    });
    expect(r[2]).toMatchObject({ cell: 'debtBalance', adds: false });
  });

  it('bỏ mục vô lý, không sửa đoán', () => {
    const r = toIntents(
      {
        items: [
          item({ kind: 'time', bucket: 'work', minutes: 0 }),
          item({ kind: 'time', bucket: 'work', minutes: 3000 }),
          item({ kind: 'time', bucket: 'sleep', minutes: 60 }),
          item({ kind: 'money', cell: 'monthlyExpense', amount: -5 }),
          item({ kind: 'money', cell: 'realEstate', amount: 5 }),
          item({ kind: 'grain', grain: 'pepper' }),
          item({ kind: 'note' }),
        ],
      },
      TODAY,
    );
    expect(r).toEqual([]);
  });

  it('ngày tương lai, sai dạng hay quá 60 ngày thì về hôm nay', () => {
    const d = (date: string) =>
      (
        toIntents({ items: [item({ kind: 'grain', grain: 'salt', date })] }, TODAY)[0] as {
          date: string;
        }
      ).date;
    expect(d('2026-11-30')).toBe('2026-11-30');
    expect(d('2026-12-05')).toBe(TODAY);
    expect(d('hôm qua')).toBe(TODAY);
    expect(d('2026-01-01')).toBe(TODAY);
  });

  it('JSON không đúng khuôn thì rỗng', () => {
    expect(toIntents(null, TODAY)).toEqual([]);
    expect(toIntents({ items: 'x' }, TODAY)).toEqual([]);
  });
});

describe('luật yếu thì mới nhờ AI', () => {
  const bc = { today: TODAY, categories: [] };
  it('đọc được thì không nhờ', () => {
    expect(rulesAreWeak(parseByRules('ăn trưa 45k', bc, 'vi'))).toBe(false);
    expect(rulesAreWeak(parseByRules('lunch $12', bc, 'en'))).toBe(false);
  });
  it('chịu hẳn thì nhờ', () => {
    expect(rulesAreWeak(parseByRules('xyz qwerty', bc, 'vi'))).toBe(true);
  });
});

describe('không có khoá thì tắt', () => {
  it('aiEnabled theo ANTHROPIC_API_KEY', () => {
    const cu = process.env['ANTHROPIC_API_KEY'];
    delete process.env['ANTHROPIC_API_KEY'];
    expect(aiEnabled()).toBe(false);
    if (cu !== undefined) process.env['ANTHROPIC_API_KEY'] = cu;
  });
});
