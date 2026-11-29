/**
 * Chữ máy chủ nói với người dùng bằng ba tiếng, và tiếng được nhớ cho thông báo đẩy.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { explicitLang, langFromHeader, tr } from '../i18n';
import { badRequest, DomainError, tierFull } from '../errors';
import { run, type AppDeps, type Req } from '../../http/engine';
import { forgetLangCache, rememberLang } from '../../http/userLang';

describe('tr', () => {
  it('⚑ bản tiếng Việt giữ nguyên chữ cũ', () => {
    expect(tr('vi', 'err.noSentence')).toBe('Chưa có câu nào để đọc.');
    expect(tr('vi', 'push.defaultReminder')).toBe('Hôm nay chưa ghi gì. Một câu thôi cũng được.');
  });

  it('chèn biến ở cả ba tiếng', () => {
    expect(tr('vi', 'err.habitCap', { n: 3, max: 3 })).toBe('Đang có 3 thói quen, tối đa 3. Bỏ bớt một cái trước.');
    expect(tr('en', 'err.habitCap', { n: 3, max: 3 })).toContain('3 habits');
    expect(tr('id', 'err.habitCap', { n: 3, max: 3 })).toContain('3 kebiasaan');
  });
});

describe('ngôn ngữ từ header accept-language', () => {
  it.each([
    ['vi', 'vi'],
    ['en', 'en'],
    ['id', 'id'],
    ['en-US,en;q=0.9', 'en'],
    ['in-ID', 'id'],
    ['ID', 'id'],
  ] as const)('"%s" → %s', (h, lang) => {
    expect(explicitLang(h)).toBe(lang);
  });

  it('không có hoặc tiếng lạ thì null, và request mặc định tiếng Việt', () => {
    expect(explicitLang(undefined)).toBeNull();
    expect(explicitLang('fr-FR,en;q=0.5')).toBeNull();
    expect(langFromHeader('fr')).toBe('vi');
  });
});

describe('lỗi nghiệp vụ dựng câu theo tiếng của request', () => {
  const req = (lang?: string): Req => ({
    params: {},
    query: {},
    headers: lang === undefined ? {} : { 'accept-language': lang },
    body: undefined,
  });
  const deps = {} as AppDeps;
  const nem = (e: DomainError) => async () => {
    throw e;
  };

  it('message vẫn là tiếng Việt (log và bài kiểm cũ đọc chữ này)', () => {
    expect(badRequest('err.noSentence').message).toBe('Chưa có câu nào để đọc.');
  });

  it('⚑ ApiError.message theo accept-language', async () => {
    const e = tierFull('err.reminderCap', { n: 3, max: 3 });
    expect((await run(nem(e), req(), deps)).body).toEqual({
      code: 'tier_full',
      message: 'Đã có 3 lời nhắc, tối đa 3. Xoá bớt một cái trước.',
    });
    expect((await run(nem(e), req('en'), deps)).body).toMatchObject({ message: expect.stringContaining('3 reminders') });
    expect((await run(nem(e), req('id'), deps)).body).toMatchObject({ message: expect.stringContaining('3 pengingat') });
  });
});

describe('nhớ tiếng của người dùng cho thông báo đẩy', () => {
  beforeEach(() => forgetLangCache());

  const fakeUsers = () => {
    const calls: [string, string][] = [];
    return { calls, users: { setLang: async (id: string, l: string) => (calls.push([id, l]), true) } };
  };

  it('⚑ so trước rồi mới ghi: cùng tiếng thì không chạm CSDL lần hai', async () => {
    const { calls, users } = fakeUsers();
    await rememberLang(users, 'u1', 'en');
    await rememberLang(users, 'u1', 'en');
    await rememberLang(users, 'u1', 'en-US');
    expect(calls).toEqual([['u1', 'en']]);
    await rememberLang(users, 'u1', 'id');
    expect(calls).toEqual([
      ['u1', 'en'],
      ['u1', 'id'],
    ]);
  });

  it('không có header hay tiếng lạ thì không đổi gì', async () => {
    const { calls, users } = fakeUsers();
    await rememberLang(users, 'u1', undefined);
    await rememberLang(users, 'u1', 'fr');
    expect(calls).toEqual([]);
  });

  it('CSDL lỗi (chưa chạy migration 021) không làm hỏng request', async () => {
    const users = {
      setLang: async () => {
        throw new Error('column "lang" does not exist');
      },
    };
    await expect(rememberLang(users, 'u1', 'en')).resolves.toBeUndefined();
  });
});
