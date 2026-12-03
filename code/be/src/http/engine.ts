/**
 * Kiểu request/response trung lập với framework, và bộ phụ thuộc mà bảng route nhận.
 * Nhờ lớp này mà `routes.ts` không biết gì về Fastify: cùng một bảng route chạy được
 * dưới một server khác nếu sau này cần.
 */
import type { ApiError } from '@mira/contract';
import type { IDatabase } from '../shared/interfaces/IDatabase';
import { TimeEntryRepository } from '../database/repositories/TimeEntryRepository';
import { MomentRepository } from '../database/repositories/MomentRepository';
import { GoalRepository } from '../database/repositories/GoalRepository';
import { MoneyRepository } from '../database/repositories/MoneyRepository';
import { HabitRepository } from '../database/repositories/HabitRepository';
import { RoutineRepository } from '../database/repositories/RoutineRepository';
import { ReminderRepository } from '../database/repositories/ReminderRepository';
import { MoneyCategoryRepository } from '../database/repositories/MoneyCategoryRepository';
import { MoneyEntryRepository } from '../database/repositories/MoneyEntryRepository';
import { CategoryRepository } from '../database/repositories/CategoryRepository';
import { ChatLogRepository } from '../database/repositories/ChatLogRepository';
import { UserRepository } from '../database/repositories/UserRepository';
import { PushRepository } from '../database/repositories/PushRepository';
import type { PushConfig } from '../services/push';
import type { AuthDeps } from '../services/auth';
import { DomainError } from '../shared/errors';
import { langFromHeader } from '../shared/i18n';

/** Tên header luôn viết thường. */
export interface Req {
  params: Record<string, string>;
  query: Record<string, string | undefined>;
  headers: Record<string, string | undefined>;
  body: unknown;
}

export interface Res {
  status: number;
  body?: unknown;
}

/**
 * Handler của route cần đăng nhập nhận thêm `userId` — và đó là **tham số riêng**, không
 * nằm trong `req`. Lý do: id người dùng chỉ đến từ token đã xác minh, nên không có đường
 * nào để client tự gửi lên một id khác.
 */
export type Handler = (req: Req, deps: AppDeps, userId: string) => Promise<Res>;

/** Route không cần đăng nhập: /health, đăng ký, đăng nhập. */
export type PublicHandler = (req: Req, deps: AppDeps) => Promise<Res>;

export interface AppDeps {
  /** Adapter thô, chỉ dùng cho việc cần transaction như nhập cả bộ. */
  readonly db: IDatabase;
  readonly users: UserRepository;
  readonly timeEntries: TimeEntryRepository;
  readonly moments: MomentRepository;
  readonly goals: GoalRepository;
  readonly money: MoneyRepository;
  readonly moneyCategories: MoneyCategoryRepository;
  readonly moneyEntries: MoneyEntryRepository;
  readonly habits: HabitRepository;
  readonly routines: RoutineRepository;
  readonly reminders: ReminderRepository;
  readonly categories: CategoryRepository;
  readonly chatLog: ChatLogRepository;
  readonly auth: AuthDeps;
  readonly wakingMinutesPerWeek?: number;
  readonly push: PushRepository;
  /** Khoá VAPID. Rỗng = không đẩy. */
  readonly pushConfig: PushConfig;
  /** Tên đăng nhập được xem trang Quản trị. Rỗng = không ai, xem `env.adminUsers`. */
  readonly adminUsers: readonly string[];
}

export function buildDeps(
  db: IDatabase,
  jwtSecret: string,
  ttlSeconds: number,
  wakingMinutesPerWeek: number | undefined,
  googleClientId: string,
  pushConfig: PushConfig = { publicKey: '', privateKey: '', subject: '' },
  adminUsers: readonly string[] = [],
): AppDeps {
  const users = new UserRepository(db);
  return {
    db,
    users,
    wakingMinutesPerWeek,
    timeEntries: new TimeEntryRepository(db),
    moments: new MomentRepository(db),
    goals: new GoalRepository(db),
    money: new MoneyRepository(db),
    moneyCategories: new MoneyCategoryRepository(db),
    moneyEntries: new MoneyEntryRepository(db),
    habits: new HabitRepository(db),
    routines: new RoutineRepository(db),
    reminders: new ReminderRepository(db),
    categories: new CategoryRepository(db),
    chatLog: new ChatLogRepository(db),
    auth: { users, jwtSecret, ttlSeconds, googleClientId },
    push: new PushRepository(db),
    pushConfig,
    adminUsers,
  };
}

/**
 * Bọc một handler: lỗi nghiệp vụ thành đúng mã HTTP của nó, lỗi khác thành 500 và
 * được ném tiếp để tầng server ghi log — không nuốt lỗi lập trình.
 */
export async function run(handler: PublicHandler, req: Req, deps: AppDeps): Promise<Res> {
  try {
    return await handler(req, deps);
  } catch (error) {
    if (error instanceof DomainError) {
      // Câu lỗi dựng theo tiếng của request (header accept-language), mặc định tiếng Việt.
      const message = error.localized(langFromHeader(req.headers['accept-language']));
      const body: ApiError = { code: error.code, message };
      return { status: error.status, body };
    }
    throw error;
  }
}

/** Đọc một tham số query bắt buộc. */
export function requireQuery(req: Req, name: string): string {
  const value = req.query[name];
  if (value === undefined || value === '') {
    throw new DomainError('bad_request', 400, 'err.missingParam', { name });
  }
  return value;
}

/** Ép body về object để đọc trường. Body không phải object là lỗi 400. */
export function asObject(body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new DomainError('bad_request', 400, 'err.bodyNotObject');
  }
  return body as Record<string, unknown>;
}
