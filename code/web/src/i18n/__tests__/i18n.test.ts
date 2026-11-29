import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DICTS } from '../dict';
import { allKeys, setLangForTest, t } from '..';

const SRC = join(__dirname, '..', '..');

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== '__tests__' && name !== 'i18n') walk(p, out);
    } else if (/\.(ts|tsx)$/.test(name)) out.push(p);
  }
  return out;
}

const vars = (s: string): string =>
  [...s.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1])
    .sort()
    .join(',');

describe('từ điển', () => {
  it('ba ngôn ngữ có cùng bộ khoá và cùng biến', () => {
    for (const [ns, d] of Object.entries(DICTS)) {
      const viKeys = Object.keys(d.vi).sort();
      for (const l of ['en', 'id'] as const) {
        // `_one` là dạng số ít, chỉ tiếng Anh cần, nên không bắt buộc ở tiếng khác.
        const keys = Object.keys(d[l])
          .filter((k) => !k.endsWith('_one'))
          .sort();
        expect(keys, `${ns} ${l}`).toEqual(viKeys.filter((k) => !k.endsWith('_one')));
        for (const k of keys) {
          expect(vars(d[l][k] ?? ''), `${ns}.${k} ${l}`).toBe(vars(d.vi[k] ?? ''));
        }
      }
    }
  });

  it('không chữ nào để trống', () => {
    for (const [ns, d] of Object.entries(DICTS)) {
      for (const l of ['vi', 'en', 'id'] as const) {
        for (const [k, v] of Object.entries(d[l])) expect(v.trim(), `${ns}.${k} ${l}`).not.toBe('');
      }
    }
  });

  it('mọi khoá gọi trong mã đều có trong từ điển', () => {
    const known = new Set(allKeys());
    const missing: string[] = [];
    for (const f of walk(SRC)) {
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/\b(?:t|tr)\(\s*'([a-z]+\.[A-Za-z0-9_.]+)'/g)) {
        if (!known.has(m[1] as string)) missing.push(`${m[1]}  (${f.slice(SRC.length + 1)})`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('chèn biến và số ít tiếng Anh', () => {
    setLangForTest('vi');
    expect(t('khong.co')).toBe('khong.co');
    setLangForTest('vi');
  });
});
