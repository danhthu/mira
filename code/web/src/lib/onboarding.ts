/**
 * Ngày đầu: Mira hỏi từng câu ngay trong khung chat, thay vì để người mới nhìn ba ô "?".
 *
 * ──────────────────────────── VÌ SAO HỎI, KHÔNG BÀY FORM ────────────────────────────
 *
 * Audit 26/11/2026 dùng một tài khoản rỗng: màn chủ hiện ba dấu hỏi và năm câu ví dụ chỉ
 * để đọc. Người mới phải tự đoán nên gõ gì trước, và cái họ gõ trước thường KHÔNG phải
 * cái làm con số đầu tiên hiện ra — "Vốn tự do" cần tài sản ròng lẫn một khoản chi, mà
 * không chỗ nào nói vậy.
 *
 * Nên Mira hỏi đúng thứ tự làm số hiện ra: thu nhập, nợ, tài sản ròng, một khoản chi, rồi
 * giờ đi làm, giờ điện thoại, giờ gia đình, và một dòng về hôm nay.
 *
 * ──────────────────────────── KHÔNG CÓ TRẠNG THÁI RIÊNG ────────────────────────────
 *
 * Một bước "xong" khi **dữ liệu của nó đã có**, không phải khi người ta bấm Tiếp. Nhờ thế:
 *
 *   • trả lời bằng tay bên tab Tài chính cũng tính là xong,
 *   • đổi máy thì không bị hỏi lại những gì đã khai,
 *   • Hoàn tác một câu trả lời thì câu hỏi tự quay lại.
 *
 * Thứ duy nhất phải nhớ riêng là bước người ta **chọn bỏ qua** ("không nợ"), vì "không
 * có" và "chưa khai" trông giống hệt nhau trong dữ liệu. Cái đó nằm ở `localStorage`: mất
 * thì cùng lắm bị hỏi lại một câu.
 */
import type { TimeBucket } from '@mira/contract';
import { t, lang, type Lang } from '../i18n';

export type StepId =
  'income' | 'debt' | 'netWorth' | 'expense' | 'work' | 'waste' | 'family' | 'grain';

export interface OnboardStep {
  readonly id: StepId;
  /** Câu Mira hỏi. */
  readonly ask: string;
  /** Một dòng nói con số này dùng để làm gì. Người ta khai dễ hơn khi biết vì sao bị hỏi. */
  readonly why: string;
  /** Câu mẫu bấm được. Bấm là điền vào ô gõ để SỬA SỐ rồi gửi, không gửi thẳng số mẫu. */
  readonly samples: readonly string[];
  /**
   * Chữ ghép vào trước khi câu trả lời cụt quá để đọc.
   *
   * Được hỏi "tháng này mang về bao nhiêu" thì người ta đáp "18 triệu", không đáp "lương
   * tháng này 18 triệu". Câu cụt ấy đứng một mình thì bộ đọc không biết vào ô nào; nhưng
   * Mira vừa hỏi, nên Mira biết.
   */
  readonly prefix: string | null;
  /** Chữ trên nút bỏ qua. "Không nợ" nói đúng hơn "Bỏ qua" ở bước nợ. */
  readonly skipLabel: string;
}

/**
 * Câu mẫu và chữ ghép trước theo tiếng (29/11/2026). Mỗi câu ở đây phải được bộ đọc của
 * máy chủ hiểu đúng ở chính tiếng đó: xem `be/src/services/__tests__/sampleSentences.test.ts`.
 * Câu mẫu tiếng Anh dùng đô, tiếng Indonesia dùng rupiah, tiếng Việt dùng đồng: đó là đơn
 * vị người nói tiếng ấy hay dùng nhất.
 */
type Sample = { readonly samples: readonly string[]; readonly prefix: string | null };
const SAMPLES: Record<Lang, Record<StepId, Sample>> = {
  vi: {
    income: {
      samples: [
        '8 triệu',
        '12 triệu',
        '18 triệu',
        '25 triệu',
        '40 triệu',
        'lương 15tr, thưởng 3tr',
      ],
      prefix: 'lương tháng này',
    },
    debt: {
      samples: [
        'còn nợ ngân hàng 240 triệu',
        'còn nợ mua nhà 1 tỷ',
        'nợ thẻ tín dụng 15 triệu',
        'trả góp nhà 7tr',
        'trả góp xe 3tr',
        'trả góp điện thoại 2tr',
      ],
      prefix: 'còn nợ',
    },
    netWorth: {
      samples: ['50 triệu', '100 triệu', '300 triệu', '500 triệu', '1 tỷ', '3 tỷ'],
      prefix: 'tài sản ròng',
    },
    expense: {
      samples: [
        'ăn sáng 30k',
        'cà phê 35k',
        'ăn trưa 60k',
        'grab 45k',
        'đổ xăng 80 nghìn',
        'đi chợ 200k',
      ],
      prefix: 'chi tiêu',
    },
    work: {
      samples: [
        '8 tiếng',
        '9 tiếng',
        '10 tiếng',
        'làm việc 8h, họp 2 tiếng',
        'đi lại đi làm 1 tiếng',
      ],
      prefix: 'làm việc',
    },
    waste: {
      samples: [
        '30 phút',
        '1 tiếng',
        '2 tiếng',
        'lướt tiktok 1 tiếng',
        'xem phim 2 tiếng',
        'chơi game 1 tiếng',
      ],
      prefix: 'lướt điện thoại',
    },
    family: {
      samples: [
        '30 phút',
        '1 tiếng',
        'chơi với con 1 tiếng',
        'nấu cơm 1h',
        'ăn tối cả nhà 1 tiếng',
        'gọi cho mẹ 20 phút',
      ],
      prefix: 'gia đình',
    },
    grain: {
      samples: [
        'hôm nay vui, con tự xúc hết bát cơm',
        'được sếp khen',
        'trời đẹp, đi bộ về nhà',
        'mệt quá',
        'cãi nhau với vợ',
        'kẹt xe cả tiếng',
      ],
      prefix: null,
    },
  },
  en: {
    income: {
      samples: ['$2000', '$3000', '$4000', '$6000', '$8000', 'salary $3000, bonus $500'],
      prefix: 'salary this month',
    },
    debt: {
      samples: [
        'still owe the bank $20k',
        'mortgage left $200k',
        'credit card debt $1500',
        'mortgage payment $1200',
        'car payment $400',
      ],
      prefix: 'still owe',
    },
    netWorth: {
      samples: ['$5k', '$10k', '$50k', '$100k', '$500k', '$1m'],
      prefix: 'net worth',
    },
    expense: {
      samples: ['coffee $4', 'lunch $12', 'uber $15', 'gas $40', 'groceries $80'],
      prefix: 'spent',
    },
    work: {
      samples: [
        '8 hours',
        '9 hours',
        '10 hours',
        'work 8 hours',
        'meeting 2 hours',
        'commute 1 hour',
      ],
      prefix: 'work',
    },
    waste: {
      samples: [
        '30 minutes',
        '1 hour',
        '2 hours',
        'tiktok 1 hour',
        'watched movies 2 hours',
        'gaming 1 hour',
      ],
      prefix: 'scrolling phone',
    },
    family: {
      samples: [
        '30 minutes',
        '1 hour',
        'played with my kid 1 hour',
        'cooking 1h',
        'family dinner 1 hour',
        'called mom 20 minutes',
      ],
      prefix: 'family',
    },
    grain: {
      samples: [
        'good day, my daughter finished her whole bowl',
        'my boss praised me',
        'nice weather, walked home',
        'so tired',
        'argued with my wife',
      ],
      prefix: null,
    },
  },
  id: {
    income: {
      samples: ['5 juta', '8 juta', '12 juta', '20 juta', '30 juta', 'gaji 15jt, bonus 3jt'],
      prefix: 'gaji bulan ini',
    },
    debt: {
      samples: [
        'masih utang bank 240 juta',
        'utang rumah 1 miliar',
        'utang kartu kredit 15 juta',
        'cicilan rumah 7jt',
        'cicilan motor 1,5jt',
      ],
      prefix: 'masih utang',
    },
    netWorth: {
      samples: ['50 juta', '100 juta', '300 juta', '500 juta', '1 miliar', '3 miliar'],
      prefix: 'kekayaan bersih',
    },
    expense: {
      samples: [
        'sarapan 20rb',
        'kopi 25rb',
        'makan siang 45rb',
        'gojek 30rb',
        'isi bensin 50rb',
        'belanja pasar 200rb',
      ],
      prefix: 'belanja',
    },
    work: {
      samples: [
        '8 jam',
        '9 jam',
        '10 jam',
        'kerja 8 jam, rapat 2 jam',
        'perjalanan ke kantor 1 jam',
      ],
      prefix: 'kerja',
    },
    waste: {
      samples: [
        '30 menit',
        '1 jam',
        '2 jam',
        'tiktok 1 jam',
        'nonton film 2 jam',
        'main game 1 jam',
      ],
      prefix: 'main hp',
    },
    family: {
      samples: [
        '30 menit',
        '1 jam',
        'main sama anak 1 jam',
        'masak 1 jam',
        'makan malam keluarga 1 jam',
        'telepon ibu 20 menit',
      ],
      prefix: 'keluarga',
    },
    grain: {
      samples: [
        'hari ini senang, anakku habiskan makannya sendiri',
        'dipuji bos',
        'cuaca cerah, jalan kaki pulang',
        'capek banget',
        'bertengkar dengan istri',
      ],
      prefix: null,
    },
  },
};

export const ONBOARD_STEPS: readonly OnboardStep[] = [
  {
    id: 'income',
    ask: t('lib.obIncomeAsk'),
    why: t('lib.obIncomeWhy'),
    samples: SAMPLES[lang()].income.samples,
    prefix: SAMPLES[lang()].income.prefix,
    skipLabel: t('lib.obSkip'),
  },
  {
    id: 'debt',
    ask: t('lib.obDebtAsk'),
    why: t('lib.obDebtWhy'),
    samples: SAMPLES[lang()].debt.samples,
    prefix: SAMPLES[lang()].debt.prefix,
    skipLabel: t('lib.obNoDebt'),
  },
  {
    id: 'netWorth',
    ask: t('lib.obNetWorthAsk'),
    why: t('lib.obNetWorthWhy'),
    samples: SAMPLES[lang()].netWorth.samples,
    prefix: SAMPLES[lang()].netWorth.prefix,
    skipLabel: t('lib.obSkip'),
  },
  {
    id: 'expense',
    ask: t('lib.obExpenseAsk'),
    why: t('lib.obExpenseWhy'),
    samples: SAMPLES[lang()].expense.samples,
    prefix: SAMPLES[lang()].expense.prefix,
    skipLabel: t('lib.obNothingSpent'),
  },
  {
    id: 'work',
    ask: t('lib.obWorkAsk'),
    why: t('lib.obWorkWhy'),
    samples: SAMPLES[lang()].work.samples,
    prefix: SAMPLES[lang()].work.prefix,
    skipLabel: t('lib.obDayOff'),
  },
  {
    id: 'waste',
    ask: t('lib.obWasteAsk'),
    why: t('lib.obWasteWhy'),
    samples: SAMPLES[lang()].waste.samples,
    prefix: SAMPLES[lang()].waste.prefix,
    skipLabel: t('lib.obSkip'),
  },
  {
    id: 'family',
    ask: t('lib.obFamilyAsk'),
    why: t('lib.obFamilyWhy'),
    samples: SAMPLES[lang()].family.samples,
    prefix: SAMPLES[lang()].family.prefix,
    skipLabel: t('lib.obSkip'),
  },
  {
    id: 'grain',
    ask: t('lib.obGrainAsk'),
    why: t('lib.obGrainWhy'),
    samples: SAMPLES[lang()].grain.samples,
    prefix: SAMPLES[lang()].grain.prefix,
    skipLabel: t('lib.obLater'),
  },
];

/** Những gì màn Nhật ký đã tải sẵn. Không bước nào cần thêm một lời gọi mạng. */
export interface OnboardFacts {
  readonly netIncome: number | null;
  readonly monthlyExpense: number | null;
  readonly debtPayment: number | null;
  readonly debtBalance: number | null;
  readonly netWorth: number | null;
  /** Các nhóm đã có ít nhất một mục giờ trong hai tuần gần đây. */
  readonly buckets: ReadonlySet<TimeBucket>;
  /** Số mục giờ trong hai tuần gần đây. */
  readonly timeCount: number;
  /** Số hạt trong 90 ngày. */
  readonly grains: number;
}

/**
 * Từ ngưỡng này trở lên thì coi là người đã quen ghi giờ, thôi hỏi ba bước giờ.
 *
 * Không có ngưỡng thì một người dùng lâu năm, hai tuần chưa ghi giờ gia đình, mở app ra
 * lại bị "onboard" bằng câu "còn thời gian cho gia đình hôm nay?" — nghe như lời trách.
 */
export const SETTLED_TIME_ENTRIES = 8;

const co = (n: number | null): boolean => n !== null && n > 0;

function done(id: StepId, f: OnboardFacts): boolean {
  const quenGhiGio = f.timeCount >= SETTLED_TIME_ENTRIES;
  switch (id) {
    case 'income':
      return co(f.netIncome);
    case 'debt':
      // Khai tổng nợ HOẶC khoản trả tháng đều là đã trả lời câu "có nợ không".
      return f.debtBalance !== null || co(f.debtPayment);
    case 'netWorth':
      return f.netWorth !== null;
    case 'expense':
      return co(f.monthlyExpense);
    case 'work':
      return quenGhiGio || f.buckets.has('work');
    case 'waste':
      return quenGhiGio || f.buckets.has('waste');
    case 'family':
      return quenGhiGio || f.buckets.has('family');
    case 'grain':
      return f.grains > 0;
  }
}

/** Các bước còn lại, đúng thứ tự hỏi. Rỗng nghĩa là xong. */
export function pendingSteps(
  facts: OnboardFacts,
  skipped: ReadonlySet<string>,
): readonly OnboardStep[] {
  return ONBOARD_STEPS.filter((b) => !skipped.has(b.id) && !done(b.id, facts));
}

/**
 * Câu trả lời là một lời từ chối: "không", "ko có", "chưa", "bỏ qua".
 *
 * Được hỏi "có nợ không" mà đáp "không" là một câu trả lời đầy đủ. Đem nó đi đọc như một
 * mục ghi thì ra hạt muối "không" nằm trong hũ.
 *
 * Chỉ nhận câu NGẮN. "không ngủ được cả đêm" cũng bắt đầu bằng "không" nhưng là một dòng
 * nhật ký thật.
 */
export function isNo(text: string): boolean {
  const s = text
    .trim()
    .toLowerCase()
    .replace(/[.!…]+$/u, '');
  return /^(kh[oô]ng|ko|k|hok|ch[uư]a|kh[oô]ng c[oó]|ko c[oó]|ch[uư]a c[oó]|kh[oô]ng n[oợ]|ko n[oợ]|b[oỏ] qua|th[oô]i|no|nope|none|nothing|skip|not yet|no debt|tidak|tdk|nggak|ngga|gak|enggak|belum|tidak ada|gak ada|lewati|lewat)$/u.test(
    s,
  );
}

// ── nhớ những bước đã chọn bỏ qua

const KEY = 'mira.onboard.skipped';
/** Giá trị đặc biệt: người dùng bấm "để tôi tự ghi", thôi hỏi hẳn. */
export const SKIP_ALL = '*';

export function loadSkipped(): ReadonlySet<string> {
  try {
    const raw = localStorage.getItem(KEY);
    const ds: unknown = raw === null ? [] : JSON.parse(raw);
    return new Set(Array.isArray(ds) ? ds.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    // Chế độ riêng tư, hoặc dữ liệu hỏng: coi như chưa bỏ qua gì.
    return new Set();
  }
}

export function saveSkipped(ds: ReadonlySet<string>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([...ds]));
  } catch {
    // Không lưu được thì lần sau hỏi lại. Không phải lỗi đáng chặn người dùng.
  }
}
