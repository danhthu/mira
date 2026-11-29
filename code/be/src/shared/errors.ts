import type { ErrorCode } from '@mira/contract';
import { tr, type Lang, type MsgKey, type MsgVars } from './i18n';

/**
 * Lỗi nghiệp vụ có mã và mã HTTP đi kèm. Tầng HTTP bắt đúng lớp này và trả nguyên
 * `{ code, message }` của hợp đồng; mọi lỗi khác là lỗi lập trình và thành 500.
 *
 * Lỗi mang KHOÁ câu (`src/shared/i18n.ts`), không mang câu dựng sẵn: service không biết
 * request nói tiếng gì, nên câu được dựng lại ở tầng HTTP bằng `localized(lang)`.
 * `message` vẫn là bản tiếng Việt — log và các bài kiểm cũ đọc đúng chữ như trước.
 */
export class DomainError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly status: number,
    readonly key: MsgKey,
    readonly vars?: MsgVars,
  ) {
    super(tr('vi', key, vars));
    this.name = 'DomainError';
  }

  localized(lang: Lang): string {
    return tr(lang, this.key, this.vars);
  }
}

export const badRequest = (key: MsgKey, vars?: MsgVars) => new DomainError('bad_request', 400, key, vars);
export const unauthorized = (key: MsgKey, vars?: MsgVars) => new DomainError('unauthorized', 401, key, vars);
export const notFound = (key: MsgKey, vars?: MsgVars) => new DomainError('not_found', 404, key, vars);
export const tierFull = (key: MsgKey, vars?: MsgVars) => new DomainError('tier_full', 409, key, vars);
export const notEnoughSource = (key: MsgKey, vars?: MsgVars) =>
  new DomainError('not_enough_source', 409, key, vars);
export const alreadyAnswered = (key: MsgKey, vars?: MsgVars) =>
  new DomainError('already_answered', 409, key, vars);
