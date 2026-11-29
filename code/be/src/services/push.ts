/**
 * Gửi thông báo đẩy, và bộ hẹn giờ mỗi phút gửi lời nhắc tới hạn.
 *
 * Máy chủ Mira chạy trên laptop. Laptop tắt thì không có gì được gửi. Màn Nhắc nói thẳng
 * điều đó; đừng sửa câu ấy thành lời hứa.
 */
import webpush from 'web-push';
import type { PushRepository, PushSub } from '../database/repositories/PushRepository';
import { badRequest } from '../shared/errors';
import { dueForPush, localNow } from './pushDue';
import { isLang, tr } from '../shared/i18n';

export interface PushConfig {
  readonly publicKey: string;
  readonly privateKey: string;
  readonly subject: string;
}

export interface PushPayload {
  readonly title: string;
  readonly body: string;
  /** Trang mở ra khi bấm vào thông báo. */
  readonly url: string;
  /** Cùng tag thì thông báo mới thay thông báo cũ, không chồng thành chuỗi. */
  readonly tag: string;
}

export const pushEnabled = (c: PushConfig): boolean => c.publicKey !== '' && c.privateKey !== '';

/** Gửi tới một thiết bị. Endpoint chết thì xoá. Trả true nếu dịch vụ đẩy nhận. */
export async function sendTo(
  repo: PushRepository,
  c: PushConfig,
  sub: PushSub,
  p: PushPayload,
): Promise<boolean> {
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(p),
      {
        vapidDetails: { subject: c.subject, publicKey: c.publicKey, privateKey: c.privateKey },
        // Một giờ: điện thoại tắt mạng lâu hơn thế thì lời nhắc đã cũ, bỏ.
        TTL: 3600,
      },
    );
    return true;
  } catch (e: unknown) {
    const code = (e as { statusCode?: number }).statusCode;
    if (code === 404 || code === 410) await repo.removeDead(sub.endpoint);
    return false;
  }
}

/** Kiểm dữ liệu thiết bị gửi lên. Múi giờ lạ thì từ chối: đoán sai múi giờ là nhắc sai giờ. */
export function readSubscription(body: Record<string, unknown>): PushSub {
  const keys = (body.keys ?? {}) as Record<string, unknown>;
  const endpoint = body.endpoint;
  const tz = body.timeZone;
  if (typeof endpoint !== 'string' || !/^https:\/\//.test(endpoint) || endpoint.length > 1000) {
    throw badRequest('err.endpointHttps');
  }
  if (typeof keys.p256dh !== 'string' || typeof keys.auth !== 'string') {
    throw badRequest('err.missingKeys');
  }
  if (typeof tz !== 'string' || localNow(new Date(), tz) === null) {
    throw badRequest('err.badTimeZone');
  }
  return { endpoint, p256dh: keys.p256dh, auth: keys.auth, timeZone: tz };
}

/** Một lượt quét: mọi người có thiết bị, lời nhắc nào tới hạn thì gửi. Trả số thông báo đã gửi. */
export async function runReminderPush(
  repo: PushRepository,
  c: PushConfig,
  now: Date = new Date(),
): Promise<number> {
  let gui = 0;
  for (const { userId, timeZone, lang } of await repo.usersWithSubs()) {
    const ln = localNow(now, timeZone);
    if (ln === null) continue;
    const reminders = await repo.remindersOf(userId);
    if (!reminders.some((r) => r.enabled)) continue;
    const [skipped, sent, logged] = await Promise.all([
      repo.skippedOn(userId, ln.date),
      repo.sentOn(userId, ln.date),
      repo.loggedOn(userId, ln.date),
    ]);
    const due = dueForPush(reminders, { now: ln, skipped, sent, logged });
    if (due.length === 0) continue;
    const subs = await repo.listByUser(userId);
    for (const r of due) {
      // Ghi "đã gửi" TRƯỚC khi gửi: gửi hỏng thì mất một lời nhắc (khung chat vẫn còn),
      // còn ghi sau thì một lần lỗi CSDL thành rung mỗi phút suốt một tiếng.
      if (!(await repo.markSent(userId, r.id, ln.date))) continue;
      for (const s of subs) {
        if (
          await sendTo(repo, c, s, {
            title: 'Mira',
            // Lời nhắc người dùng tự gõ thì gửi nguyên văn; câu mặc định theo tiếng của họ.
            body: r.text ?? tr(isLang(lang) ? lang : 'vi', 'push.defaultReminder'),
            url: '/',
            tag: 'nhac',
          })
        ) {
          gui += 1;
        }
      }
    }
  }
  return gui;
}

/** Chạy mỗi phút, khớp đầu phút. Trả hàm dừng. */
export function startReminderPush(
  repo: PushRepository,
  c: PushConfig,
  log: (msg: string, err?: unknown) => void,
): () => void {
  if (!pushEnabled(c)) {
    log('Chưa có khoá VAPID: không gửi thông báo đẩy.');
    return () => {};
  }
  let dung = false;
  let hen: NodeJS.Timeout | undefined;
  const luot = async () => {
    if (dung) return;
    try {
      const n = await runReminderPush(repo, c);
      if (n > 0) log(`Đã đẩy ${n} lời nhắc.`);
    } catch (e) {
      log('Lượt đẩy lời nhắc lỗi', e);
    }
    if (!dung) hen = setTimeout(() => void luot(), 60_000 - (Date.now() % 60_000) + 500);
  };
  hen = setTimeout(() => void luot(), 2_000);
  return () => {
    dung = true;
    if (hen !== undefined) clearTimeout(hen);
  };
}
