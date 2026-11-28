/**
 * Mục tiêu cá nhân cho màn Chỉ số: tiền lãng phí mỗi tuần, giờ lãng phí mỗi ngày, giờ
 * vàng mỗi tuần. Người dùng tự đặt; xem migration 017.
 */
import type { PersonalTargets } from '@mira/contract';
import type { IDatabase } from '../shared/interfaces/IDatabase';
import { badRequest } from '../shared/errors';

interface Row {
  waste_money_weekly: string | number | null;
  waste_minutes_daily: number | null;
  golden_minutes_weekly: number | null;
}

const EMPTY: PersonalTargets = {
  wasteMoneyWeekly: null,
  wasteMinutesDaily: null,
  goldenMinutesWeekly: null,
};

const n = (v: string | number | null): number | null => (v === null ? null : Number(v));

export async function getTargets(db: IDatabase, userId: string): Promise<PersonalTargets> {
  const r = await db.queryOne<Row>(
    'SELECT waste_money_weekly, waste_minutes_daily, golden_minutes_weekly FROM user_target WHERE user_id = $1',
    [userId],
  );
  return r === null
    ? EMPTY
    : {
        wasteMoneyWeekly: n(r.waste_money_weekly),
        wasteMinutesDaily: r.waste_minutes_daily,
        goldenMinutesWeekly: r.golden_minutes_weekly,
      };
}

function so(v: unknown, ten: string, max: number): number | null {
  if (v === null || v === undefined) return null;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > max) {
    throw badRequest(`${ten} phải là số nguyên từ 0 đến ${max}, hoặc null để bỏ.`);
  }
  return v;
}

export async function putTargets(
  db: IDatabase,
  userId: string,
  body: Record<string, unknown>,
): Promise<PersonalTargets> {
  const t: PersonalTargets = {
    wasteMoneyWeekly: so(body.wasteMoneyWeekly, 'wasteMoneyWeekly', 1e12),
    wasteMinutesDaily: so(body.wasteMinutesDaily, 'wasteMinutesDaily', 1440),
    goldenMinutesWeekly: so(body.goldenMinutesWeekly, 'goldenMinutesWeekly', 10080),
  };
  await db.execute(
    `INSERT INTO user_target (user_id, waste_money_weekly, waste_minutes_daily, golden_minutes_weekly, updated_at)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id) DO UPDATE SET waste_money_weekly = $2, waste_minutes_daily = $3,
       golden_minutes_weekly = $4, updated_at = $5`,
    [
      userId,
      t.wasteMoneyWeekly,
      t.wasteMinutesDaily,
      t.goldenMinutesWeekly,
      new Date().toISOString(),
    ],
  );
  return t;
}
