/**
 * Cảnh báo lúc VƯỢT: ngay sau khi ghi một khoản tiền hay một mục giờ làm con số đi quá
 * ngân sách tháng, hoặc quá mục tiêu bạn tự đặt ở màn Chỉ số.
 *
 * Chỉ báo lúc vừa ghi, không báo lúc mở app. Báo lúc mở app là nhắc lại một chuyện người ta
 * đã biết; báo lúc ghi là đúng khoảnh khắc còn đổi được ý ("thôi, bữa sau ăn ở nhà").
 *
 * Luật chống nhắc dai:
 * - Ngân sách: báo khi khoản này làm danh mục QUÁ ngân sách (mỗi khoản sau đó vẫn báo,
 *   kèm chữ "vẫn"), hoặc khi nó vừa đẩy danh mục từ "trong nhịp" sang "nhanh hơn nhịp".
 *   Đang "nhanh hơn nhịp" mà ghi thêm thì không báo lại.
 * - Mục tiêu: báo khi tổng tuần (tiền lãng phí) hay tổng ngày (giờ lãng phí) vượt mục tiêu.
 * - Chỉ dùng mục tiêu BẠN đặt. Gợi ý của Mira không đủ tư cách để cảnh báo ai.
 *
 * Không có màu đỏ (ràng buộc cứng #3). Cảnh báo là thông tin.
 */
import type { MoneyCategory, MoneyEntry, PersonalTargets, TimeEntry } from '@mira/contract';
import { budgetState, monthPace } from './budget';
import { addDays, monthOf, weekStartOf } from './date';
import { minutes as fmtMin, vnd } from './format';
import { t } from '../i18n';

export type AlertKind = 'budget-over' | 'budget-watch' | 'waste-money' | 'waste-time';

export interface Alert {
  readonly kind: AlertKind;
  readonly text: string;
  /** Màn mở ra khi bấm "Xem". */
  readonly to: string;
}

type NewMoney = Pick<MoneyEntry, 'date' | 'amount' | 'cell' | 'categoryId'>;
type NewTime = Pick<TimeEntry, 'date' | 'minutes' | 'bucket'>;

const BUDGET_CELLS = new Set(['monthlyExpense', 'wastedMoney']);

/**
 * `entries` là các khoản ĐÃ GỒM khoản vừa ghi. Trước = sau − khoản vừa ghi, nên không cần
 * biết id của nó.
 */
export function moneyAlerts(
  entry: NewMoney,
  categories: readonly MoneyCategory[],
  entries: readonly MoneyEntry[],
  targets: PersonalTargets | null,
  today: string,
): Alert[] {
  const out: Alert[] = [];

  const cat = categories.find((c) => c.id === entry.categoryId);
  if (cat?.monthlyBudget != null && BUDGET_CELLS.has(entry.cell)) {
    const month = monthOf(entry.date);
    const sau = entries
      .filter((e) => e.categoryId === cat.id && e.date.startsWith(month))
      .reduce((t, e) => t + e.amount, 0);
    const truoc = sau - entry.amount;
    const pace = monthPace(month, today);
    const b = cat.monthlyBudget;
    const sSau = budgetState(sau / b, pace);
    const sTruoc = budgetState(truoc / b, pace);
    const thang = `/tai-chinh`;
    if (sSau === 'over') {
      out.push({
        kind: 'budget-over',
        text: t(sTruoc === 'over' ? 'lib.alertBudgetOverStill' : 'lib.alertBudgetOverJust', {
          cat: cat.name,
          spent: vnd(sau),
          budget: vnd(b),
          over: vnd(sau - b),
        }),
        to: thang,
      });
    } else if (sSau === 'watch' && sTruoc === 'ok') {
      out.push({
        kind: 'budget-watch',
        text: t('lib.alertBudgetWatch', {
          cat: cat.name,
          used: Math.round((sau / b) * 100),
          pace: Math.round(pace * 100),
          left: vnd(b - sau),
        }),
        to: thang,
      });
    }
  }

  const muc = targets?.wasteMoneyWeekly ?? null;
  if (entry.cell === 'wastedMoney' && muc !== null) {
    const tu = weekStartOf(entry.date);
    const den = addDays(tu, 6);
    const sau = entries
      .filter((e) => e.cell === 'wastedMoney' && e.date >= tu && e.date <= den)
      .reduce((t, e) => t + e.amount, 0);
    if (sau > muc) {
      out.push({
        kind: 'waste-money',
        text: t(sau - entry.amount > muc ? 'lib.alertWasteMoneyStill' : 'lib.alertWasteMoneyJust', {
          spent: vnd(sau),
          target: vnd(muc),
        }),
        to: '/chi-so',
      });
    }
  }
  return out;
}

/** `entries` là các mục giờ của NGÀY đó, đã gồm mục vừa ghi. */
export function timeAlerts(
  entry: NewTime,
  entries: readonly Pick<TimeEntry, 'date' | 'minutes' | 'bucket'>[],
  targets: PersonalTargets | null,
  today: string,
): Alert[] {
  const muc = targets?.wasteMinutesDaily ?? null;
  if (entry.bucket !== 'waste' || muc === null) return [];
  const sau = entries
    .filter((e) => e.bucket === 'waste' && e.date === entry.date)
    .reduce((t, e) => t + e.minutes, 0);
  if (sau <= muc) return [];
  return [
    {
      kind: 'waste-time',
      text: t(sau - entry.minutes > muc ? 'lib.alertWasteTimeStill' : 'lib.alertWasteTimeJust', {
        when: ngayChu(entry.date, today),
        spent: fmtMin(sau),
        target: fmtMin(muc),
      }),
      to: '/chi-so',
    },
  ];
}

function ngayChu(date: string, today: string): string {
  if (date === today) return t('lib.whenToday');
  if (date === addDays(today, -1)) return t('lib.whenYesterday');
  return t('lib.onDate', { d: date.slice(8, 10), m: date.slice(5, 7) });
}

/**
 * Đọc số rồi tính cảnh báo sau một khoản tiền. Chỉ đọc khi khoản đó CÓ THỂ gây cảnh báo,
 * để ghi một khoản lương không tốn thêm ba lượt gọi.
 */
export async function checkMoney(
  entry: NewMoney,
  today: string,
  load: {
    readonly categories: () => Promise<readonly MoneyCategory[]>;
    readonly entries: (from: string, to: string) => Promise<readonly MoneyEntry[]>;
    readonly targets: () => Promise<PersonalTargets>;
  },
): Promise<Alert[]> {
  if (!BUDGET_CELLS.has(entry.cell)) return [];
  const [categories, targets] = await Promise.all([load.categories(), load.targets()]);
  const coNganSach = categories.some((c) => c.id === entry.categoryId && c.monthlyBudget !== null);
  const coMucTieu = entry.cell === 'wastedMoney' && targets.wasteMoneyWeekly !== null;
  if (!coNganSach && !coMucTieu) return [];
  const thang = `${monthOf(entry.date)}-01`;
  const tuan = weekStartOf(entry.date);
  const tu = thang < tuan ? thang : tuan;
  const den = addDays(tu, 45);
  const entries = await load.entries(tu, den);
  return moneyAlerts(entry, categories, entries, targets, today);
}

export async function checkTime(
  entry: NewTime,
  today: string,
  load: {
    readonly entries: (from: string, to: string) => Promise<readonly TimeEntry[]>;
    readonly targets: () => Promise<PersonalTargets>;
  },
): Promise<Alert[]> {
  if (entry.bucket !== 'waste') return [];
  const targets = await load.targets();
  if (targets.wasteMinutesDaily === null) return [];
  const entries = await load.entries(entry.date, entry.date);
  return timeAlerts(entry, entries, targets, today);
}

// ─────────────────────────────────────────────── chỗ hiện

type Listener = (a: readonly Alert[]) => void;
const listeners = new Set<Listener>();

/** Đẩy cảnh báo lên khung chung (`ui/AlertHost`). Danh sách rỗng thì không làm gì. */
export function showAlerts(a: readonly Alert[]): void {
  if (a.length === 0) return;
  for (const l of listeners) l(a);
}

export function onAlerts(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
