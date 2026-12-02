/**
 * Đọc câu bằng Claude khi luật không đọc được (1/12/2026, theo ý Founder).
 *
 * Thứ tự ở route `/parse`: luật đọc trước (miễn phí, vài mili giây). Chỉ khi luật trả
 * `unparsed`, hoặc chỉ ra được "mảnh câu không rõ" / "có tiền mà không rõ ô", thì mới gửi
 * câu sang Claude. Claude trả JSON theo đúng khuôn dưới đây (structured outputs), rồi máy
 * chủ KIỂM LẠI từng trường trước khi đổi sang `Intent`: JSON hợp khuôn chưa chắc là số hợp
 * lý, và một mục sai lọt qua là một mục sai trong nhật ký của người ta.
 *
 * Mọi thứ Claude đọc ra vẫn là ĐỀ XUẤT như kết quả của luật: người dùng duyệt rồi client mới
 * ghi. Thiếu ANTHROPIC_API_KEY thì module này tắt, route chạy như trước.
 *
 * Riêng tư: chỉ câu vừa gõ và ngày hôm nay được gửi đi, không kèm tên, email hay lịch sử.
 * Chính sách riêng tư nói rõ điều này (web/public/privacy.html).
 */
import Anthropic from '@anthropic-ai/sdk';
import type { TimeBucket } from '../shared/types/enums';
import type { Intent, MoneyCell } from './parseSentence';

type MomentKind = 'candy' | 'salt' | 'seed';

// Cùng danh sách ô với `MoneyCell` của bộ đọc câu: chat chỉ ghi dòng chảy và hai ô mức
// (dư nợ, tài sản ròng); cơ cấu tài sản nhập ở trang Tổng quan tài chính.
export const MONEY_FLOW_CELLS = [
  'netIncome',
  'monthlyExpense',
  'investment',
  'wastedMoney',
  'debtPayment',
  'shortTermLoan',
  'loanRepayment',
] as const satisfies readonly MoneyCell[];
export const MONEY_LEVEL_CELLS = [
  'debtBalance',
  'netWorth',
] as const satisfies readonly MoneyCell[];

const BUCKETS = ['work', 'family', 'personal', 'waste'] as const;
const GRAINS = ['candy', 'salt', 'seed'] as const;
const CELLS = [...MONEY_FLOW_CELLS, ...MONEY_LEVEL_CELLS] as const;

/** Khuôn JSON Claude phải trả. Mọi trường đều có mặt, trường không dùng thì null. */
const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['items'],
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['kind', 'bucket', 'minutes', 'name', 'cell', 'amount', 'grain', 'text', 'date'],
        properties: {
          kind: { type: 'string', enum: ['time', 'money', 'grain'] },
          bucket: { anyOf: [{ type: 'string', enum: [...BUCKETS] }, { type: 'null' }] },
          minutes: { anyOf: [{ type: 'integer' }, { type: 'null' }] },
          name: { anyOf: [{ type: 'string' }, { type: 'null' }] },
          cell: { anyOf: [{ type: 'string', enum: [...CELLS] }, { type: 'null' }] },
          amount: { anyOf: [{ type: 'integer' }, { type: 'null' }] },
          grain: { anyOf: [{ type: 'string', enum: [...GRAINS] }, { type: 'null' }] },
          text: { anyOf: [{ type: 'string' }, { type: 'null' }] },
          date: { type: 'string' },
        },
      },
    },
  },
} as const;

const SYSTEM = `You read one short line that a person typed into Mira, a personal life journal, and turn it into journal entries. The line may be in Vietnamese, English or Indonesian, or mix them.

Return zero or more items:
- kind "time": time the person spent. bucket is one of: work (job, meetings, study for work, commuting), family (time with spouse, kids, parents, cooking and chores for the family), personal (sleep, exercise, reading, hobbies, self-care, learning for oneself), waste (scrolling social media, aimless videos or TV, gaming they regret). minutes is the duration in whole minutes. name is a short label in the person's own words and language.
- kind "money": money in or out. amount is a whole number in the person's currency units. Shorthand: k/nghìn/ngàn/rb/ribu = thousand, m/tr/triệu/jt/juta = million, b/tỷ/miliar = billion; "1tr2" or "1m2" = 1,200,000. cell is one of: netIncome (salary, wages, bonus, any income), monthlyExpense (everyday spending), investment (saving, investing), wastedMoney (spending they call a waste), debtPayment (regular instalment on a debt), debtBalance (total debt still owed), netWorth (total net worth), shortTermLoan (borrowing to cover this month), loanRepayment (paying back such a loan). name is what the money was for.
- kind "grain": a memorable moment with no time or money to log. grain is candy (a happy moment), salt (a hard or sad moment) or seed (something they want to start). text is the moment in their own words.

Rules:
- Only log what the line states. Never invent a duration or an amount that is not in the line.
- A line can hold several items ("lunch 45k, coffee 30k" is two money items).
- date is YYYY-MM-DD: today unless the line says otherwise ("yesterday", "hôm qua", "kemarin", a weekday). Never a future date.
- If the line is a greeting, a question, or something you cannot log, return {"items": []}.
- Fields an item does not use are null.`;

let client: Anthropic | null = null;
let disabledReason: string | null = null;

/** Có khoá thì bật. Gọi một lần lúc khởi động để log ra trạng thái. */
export function aiEnabled(): boolean {
  return (process.env['ANTHROPIC_API_KEY'] ?? '') !== '' && disabledReason === null;
}

function getClient(): Anthropic {
  client ??= new Anthropic({ timeout: 20_000, maxRetries: 1 });
  return client;
}

/** Mô hình đọc câu. Mặc định Claude Opus 5.5; đổi bằng CHAT_MODEL. */
export function aiModel(): string {
  return process.env['CHAT_MODEL'] ?? 'claude-opus-5-5';
}

type RawItem = {
  kind: string;
  bucket: string | null;
  minutes: number | null;
  name: string | null;
  cell: string | null;
  amount: number | null;
  grain: string | null;
  text: string | null;
  date: string;
};

const MAX_AMOUNT = 1_000_000_000_000;

/** Ngày hợp lệ: đúng dạng, không ở tương lai, không quá 60 ngày trước. Sai thì về hôm nay. */
function ngayHop(d: string, today: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return today;
  if (d > today) return today;
  const cach = (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${d}T00:00:00Z`)) / 86_400_000;
  return Number.isFinite(cach) && cach <= 60 ? d : today;
}

const cat = (s: string | null, n: number): string => (s ?? '').trim().slice(0, n);

/**
 * JSON của Claude → `Intent`. Mục nào thiếu trường bắt buộc hay số vô lý thì BỎ, không sửa
 * đoán: thà Mira nói chưa hiểu còn hơn ghi một con số người ta không nói. Tách riêng để
 * test không cần gọi mạng.
 */
export function toIntents(raw: unknown, today: string): Intent[] {
  const items = (raw as { items?: unknown })?.items;
  if (!Array.isArray(items)) return [];
  const out: Intent[] = [];
  for (const it of items.slice(0, 10) as RawItem[]) {
    const date = ngayHop(String(it?.date ?? ''), today);
    if (it?.kind === 'time') {
      const m = it.minutes;
      if (!(BUCKETS as readonly string[]).includes(it.bucket ?? '')) continue;
      if (typeof m !== 'number' || !Number.isInteger(m) || m <= 0 || m > 1440) continue;
      out.push({
        kind: 'time',
        bucket: it.bucket as TimeBucket,
        minutes: m,
        name: cat(it.name, 80) || (it.bucket as string),
        golden: false,
        date,
        categoryId: null,
        bucketGuessed: false,
      });
    } else if (it?.kind === 'money') {
      const a = it.amount;
      if (!(CELLS as readonly string[]).includes(it.cell ?? '')) continue;
      if (typeof a !== 'number' || !Number.isInteger(a) || a <= 0 || a > MAX_AMOUNT) continue;
      const cell = it.cell as MoneyCell;
      out.push({
        kind: 'money',
        cell,
        vnd: a,
        month: date.slice(0, 7),
        adds: (MONEY_FLOW_CELLS as readonly string[]).includes(cell),
        date,
        categoryId: null,
      });
    } else if (it?.kind === 'grain') {
      if (!(GRAINS as readonly string[]).includes(it.grain ?? '')) continue;
      out.push({ kind: 'grain', grain: it.grain as MomentKind, text: cat(it.text, 280), date });
    }
  }
  return out;
}

/**
 * Gửi một câu cho Claude. Trả danh sách `Intent` (có thể rỗng), hoặc null khi không gọi
 * được (không có khoá, lỗi mạng, bị từ chối, JSON hỏng). Không bao giờ ném lỗi ra route:
 * AI là lối phụ, hỏng thì người dùng nhận "chưa hiểu" như trước.
 */
export async function parseWithAi(sentence: string, today: string): Promise<Intent[] | null> {
  if (!aiEnabled()) return null;
  try {
    const r = await getClient().beta.messages.create({
      model: aiModel(),
      max_tokens: 4000,
      // Đọc một câu là việc tách thông tin: effort thấp là đủ, nhanh và rẻ hơn.
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      // Bị bộ lọc an toàn từ chối thì máy chủ Anthropic tự chạy lại bằng mô hình dự phòng.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM,
      messages: [{ role: 'user', content: `Today is ${today}.\nLine: ${sentence}` }],
    });
    if (r.stop_reason === 'refusal' || r.stop_reason === 'max_tokens') return null;
    const text = r.content.find((b) => b.type === 'text');
    if (text === undefined || text.type !== 'text') return null;
    return toIntents(JSON.parse(text.text) as unknown, today);
  } catch (e: unknown) {
    if (e instanceof Anthropic.AuthenticationError) {
      // Khoá sai: tắt hẳn tới lần khởi động sau, khỏi gọi vô ích mỗi câu.
      disabledReason = 'auth';
    }
    console.warn(
      JSON.stringify({
        level: 40,
        time: Date.now(),
        tag: 'ai_parse_failed',
        status: e instanceof Anthropic.APIError ? e.status : null,
        type: e instanceof Error ? e.name : typeof e,
      }),
    );
    return null;
  }
}
