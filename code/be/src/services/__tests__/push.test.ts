import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dueForPush, localNow, LATE_WINDOW_MIN } from '../pushDue';
import { DELETE_ORDER, deleteAccount } from '../deleteAccount';
import { readSubscription } from '../push';
import { DomainError } from '../../shared/errors';
import type { IDatabase } from '../../shared/interfaces/IDatabase';

const r = (id: string, at: string, days = '1234567', enabled = true) => ({
  id,
  at,
  days,
  text: null,
  enabled,
});
// Thứ sáu 27/11/2026, 21:05.
const now = { date: '2026-11-27', weekday: 5, minutes: 21 * 60 + 5 };
const ctx = (o: Partial<Parameters<typeof dueForPush>[1]> = {}) => ({
  now,
  skipped: new Set<string>(),
  sent: new Set<string>(),
  logged: false,
  ...o,
});

describe('giờ địa phương', () => {
  it('đọc theo múi giờ của thiết bị, không theo máy chủ', () => {
    // 14:05 UTC là 21:05 ở Hà Nội.
    expect(localNow(new Date('2026-11-27T14:05:00Z'), 'Asia/Ho_Chi_Minh')).toEqual(now);
    expect(localNow(new Date('2026-11-27T14:05:00Z'), 'Europe/London')).toMatchObject({
      minutes: 14 * 60 + 5,
    });
  });

  it('múi giờ lạ thì null, không đoán', () => {
    expect(localNow(new Date(), 'Sao/Hoa')).toBeNull();
  });
});

describe('lời nhắc nào đẩy lúc này', () => {
  it('đã tới giờ, đúng thứ, chưa gửi thì đẩy', () => {
    expect(dueForPush([r('a', '21:00'), r('b', '21:30')], ctx()).map((x) => x.id)).toEqual(['a']);
  });

  it('⚑ đã gửi hôm nay thì không gửi lại (bộ hẹn giờ chạy mỗi phút)', () => {
    expect(dueForPush([r('a', '21:00')], ctx({ sent: new Set(['a']) }))).toEqual([]);
  });

  it('đã tự ghi hôm nay thì không nhắc; bỏ qua hôm nay thì không nhắc', () => {
    expect(dueForPush([r('a', '21:00')], ctx({ logged: true }))).toEqual([]);
    expect(dueForPush([r('a', '21:00')], ctx({ skipped: new Set(['a']) }))).toEqual([]);
  });

  it('sai thứ, đang tắt thì không nhắc', () => {
    expect(dueForPush([r('a', '21:00', '67'), r('b', '21:00', '5', false)], ctx())).toEqual([]);
  });

  it(`⚑ trễ quá ${LATE_WINDOW_MIN} phút (laptop vừa bật lại) thì bỏ, không rung lúc nửa đêm`, () => {
    expect(dueForPush([r('a', '19:00'), r('b', '20:05')], ctx()).map((x) => x.id)).toEqual(['b']);
  });
});

describe('đăng ký thiết bị', () => {
  const ok = { endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'p', auth: 'a' } };
  it('nhận múi giờ IANA', () => {
    expect(readSubscription({ ...ok, timeZone: 'Asia/Ho_Chi_Minh' }).timeZone).toBe(
      'Asia/Ho_Chi_Minh',
    );
  });
  it('từ chối múi giờ lạ và endpoint không phải https', () => {
    expect(() => readSubscription({ ...ok, timeZone: 'GMT+7 nhà tôi' })).toThrow(DomainError);
    expect(() =>
      readSubscription({ ...ok, endpoint: 'http://x', timeZone: 'Asia/Ho_Chi_Minh' }),
    ).toThrow(DomainError);
  });
});

describe('xoá tài khoản', () => {
  function fakeDb() {
    const sql: string[] = [];
    const db = {
      execute: async (s: string) => {
        sql.push(s);
        return { rowCount: 1 };
      },
      transaction: async <T>(fn: (d: IDatabase) => Promise<T>) => fn(db as unknown as IDatabase),
    };
    return { db: db as unknown as IDatabase, sql };
  }

  it('⚑ phải gõ đúng tên đăng nhập; sai thì không chạy câu nào', async () => {
    const { db, sql } = fakeDb();
    await expect(deleteAccount(db, 'u1', 'danhthu', 'danh')).rejects.toBeInstanceOf(DomainError);
    expect(sql).toEqual([]);
  });

  it('gõ đúng (không phân biệt hoa thường) thì xoá hết, tài khoản cuối cùng', async () => {
    const { db, sql } = fakeDb();
    await deleteAccount(db, 'u1', 'danhthu', ' DanhThu ');
    expect(sql).toEqual([...DELETE_ORDER]);
    expect(sql.at(-1)).toBe('DELETE FROM app_user WHERE id = $1');
  });

  it('⚑ mọi bảng có user_id trong migration đều nằm trong danh sách xoá', () => {
    const dir = resolve(__dirname, '../../database/migrations');
    const sqlAll = readdirSync(dir)
      .filter((f) => f.endsWith('.sql'))
      .sort()
      .map((f) => readFileSync(resolve(dir, f), 'utf8'))
      .join('\n');
    // Đổi tên ở migration 011: bảng cũ tiếng Việt → tên tiếng Anh.
    const doiTen = new Map<string, string>();
    for (const m of sqlAll.matchAll(/ALTER TABLE (?:IF EXISTS )?(\w+)\s+RENAME TO (\w+)/gi)) {
      doiTen.set(m[1] as string, m[2] as string);
    }
    const ten = (t: string) => doiTen.get(t) ?? t;
    const coUser = new Set<string>();
    for (const m of sqlAll.matchAll(/CREATE TABLE IF NOT EXISTS (\w+) \(([\s\S]*?)\n\);/g)) {
      if (/\buser_id\b/.test(m[2] as string)) coUser.add(ten(m[1] as string));
    }
    for (const m of sqlAll.matchAll(/ALTER TABLE (\w+)\s+ADD COLUMN IF NOT EXISTS user_id/g)) {
      coUser.add(ten(m[1] as string));
    }
    const xoa = new Set(DELETE_ORDER.map((s) => /(?:FROM|UPDATE) (\w+)/.exec(s)?.[1]));
    expect([...coUser].filter((t) => !xoa.has(t))).toEqual([]);
  });
});
