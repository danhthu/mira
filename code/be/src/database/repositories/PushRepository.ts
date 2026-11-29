import type { IDatabase } from '../../shared/interfaces/IDatabase';
import { newId } from '../id';

export interface PushSub {
  readonly endpoint: string;
  readonly p256dh: string;
  readonly auth: string;
  readonly timeZone: string;
}

interface SubRow {
  endpoint: string;
  p256dh: string;
  auth: string;
  time_zone: string;
}

const toSub = (r: SubRow): PushSub => ({
  endpoint: r.endpoint,
  p256dh: r.p256dh,
  auth: r.auth,
  timeZone: r.time_zone,
});

/** Đăng ký đẩy theo thiết bị, và sổ "đã đẩy lời nhắc nào hôm nào". Xem migration 016. */
export class PushRepository {
  constructor(private readonly db: IDatabase) {}

  /**
   * Một endpoint là một thiết bị. Đăng ký lại (kể cả bằng tài khoản khác trên cùng máy)
   * thì thiết bị đó chuyển về chủ mới: không để một máy nhận nhắc của hai người.
   */
  async upsert(userId: string, s: PushSub): Promise<void> {
    const now = new Date().toISOString();
    await this.db.execute(
      `INSERT INTO push_subscription (id, user_id, endpoint, p256dh, auth, time_zone, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $7)
       ON CONFLICT (endpoint) DO UPDATE
         SET user_id = $2, p256dh = $4, auth = $5, time_zone = $6, updated_at = $7`,
      [newId(), userId, s.endpoint, s.p256dh, s.auth, s.timeZone, now],
    );
  }

  async remove(userId: string, endpoint: string): Promise<void> {
    await this.db.execute('DELETE FROM push_subscription WHERE user_id = $1 AND endpoint = $2', [
      userId,
      endpoint,
    ]);
  }

  /** Dịch vụ đẩy báo endpoint đã chết (404/410): xoá, không cần biết của ai. */
  async removeDead(endpoint: string): Promise<void> {
    await this.db.execute('DELETE FROM push_subscription WHERE endpoint = $1', [endpoint]);
  }

  async listByUser(userId: string): Promise<PushSub[]> {
    const r = await this.db.query<SubRow>(
      'SELECT endpoint, p256dh, auth, time_zone FROM push_subscription WHERE user_id = $1 ORDER BY updated_at DESC',
      [userId],
    );
    return r.rows.map(toSub);
  }

  /**
   * Mọi người có ít nhất một thiết bị, kèm múi giờ của thiết bị đăng ký gần nhất và tiếng
   * của người đó (migration 021).
   *
   * CSDL chưa chạy migration 021 thì cột `lang` chưa có (lỗi 42703): đọc lại không có cột
   * đó và gửi tiếng Việt như trước, chứ không để cả lượt nhắc chết vì một cột.
   */
  async usersWithSubs(): Promise<{ userId: string; timeZone: string; lang: string }[]> {
    try {
      const r = await this.db.query<{ user_id: string; time_zone: string; lang: string }>(
        `SELECT DISTINCT ON (s.user_id) s.user_id, s.time_zone, u.lang
         FROM push_subscription s JOIN app_user u ON u.id = s.user_id
         ORDER BY s.user_id, s.updated_at DESC`,
      );
      return r.rows.map((x) => ({ userId: x.user_id, timeZone: x.time_zone, lang: x.lang }));
    } catch (e: unknown) {
      if ((e as { code?: string }).code !== '42703') throw e;
      const r = await this.db.query<{ user_id: string; time_zone: string }>(
        `SELECT DISTINCT ON (user_id) user_id, time_zone
         FROM push_subscription ORDER BY user_id, updated_at DESC`,
      );
      return r.rows.map((x) => ({ userId: x.user_id, timeZone: x.time_zone, lang: 'vi' }));
    }
  }

  async remindersOf(userId: string) {
    const r = await this.db.query<{
      id: string;
      at: string;
      days: string;
      text: string | null;
      enabled: boolean;
    }>(
      'SELECT id, at, days, text, enabled FROM reminder WHERE user_id = $1 AND deleted_at IS NULL',
      [userId],
    );
    return r.rows;
  }

  async skippedOn(userId: string, date: string): Promise<Set<string>> {
    const r = await this.db.query<{ reminder_id: string }>(
      'SELECT reminder_id FROM reminder_skip WHERE user_id = $1 AND date = $2',
      [userId, date],
    );
    return new Set(r.rows.map((x) => x.reminder_id));
  }

  async sentOn(userId: string, date: string): Promise<Set<string>> {
    const r = await this.db.query<{ reminder_id: string }>(
      'SELECT reminder_id FROM reminder_sent WHERE user_id = $1 AND date = $2',
      [userId, date],
    );
    return new Set(r.rows.map((x) => x.reminder_id));
  }

  /** Ghi "đã gửi". Trả false nếu đã có người ghi trước (hai bộ hẹn giờ chạy chồng). */
  async markSent(userId: string, reminderId: string, date: string): Promise<boolean> {
    const r = await this.db.execute(
      `INSERT INTO reminder_sent (reminder_id, user_id, date, sent_at) VALUES ($1, $2, $3, $4)
       ON CONFLICT (reminder_id, date) DO NOTHING`,
      [reminderId, userId, date, new Date().toISOString()],
    );
    return r.rowCount > 0;
  }

  /** Cùng luật với khung chat: mục do lịch lặp lại sinh ra (source 'nep') không tính là đã ghi. */
  async loggedOn(userId: string, date: string): Promise<boolean> {
    const row = await this.db.queryOne<{ n: number }>(
      `SELECT COUNT(*)::INTEGER AS n FROM time_entry
       WHERE user_id = $1 AND date = $2 AND deleted_at IS NULL AND source <> 'nep'`,
      [userId, date],
    );
    return (row?.n ?? 0) > 0;
  }
}
