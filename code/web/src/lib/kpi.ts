import { GOLDEN_HOURS } from './features';
import { freeMonths } from './format';

/** "36 tháng", "6,5 tháng", "10 năm+". */
const freeMonthsLabel = (m: number): string => {
  const s = freeMonths(m) ?? '';
  return s.endsWith('+') ? s : `${s} tháng`;
};
/**
 * Chỉ số quản trị bản thân: mỗi chỉ số đạt bao nhiêu phần trăm mục tiêu.
 *
 * ──────────────────────── CÁCH ĐỌC ────────────────────────
 *
 * Mọi chỉ số quy về MỘT thang: phần trăm của mục tiêu, càng cao càng tốt. 100% là chạm
 * mục tiêu. Chỉ số "càng ít càng tốt" (lãng phí) thì lật lại: mục tiêu ÷ hiện tại. Lãng
 * phí 2h mà mục tiêu 1h48 thì đạt 90%.
 *
 * Mỗi chỉ số có hai ngưỡng: dưới `yellowAt` là "Cần chú ý", từ đó tới `greenAt` là "Theo
 * dõi", từ `greenAt` trở lên là "Đạt".
 *
 * ──────────────────────── AI ĐẶT CON SỐ NÀO ────────────────────────
 *
 * `targetFrom` nói rõ mục tiêu đến từ đâu, và màn hình in ra đúng như vậy:
 *   user       người dùng tự đặt (màn Chỉ số, màn Mục tiêu, ngân sách).
 *   suggested  Mira gợi ý: mức đầu −10%, bậc đầu của thang mục tiêu. Chưa phải của ai.
 *   rule       quy tắc phổ biến, không phải nghiên cứu riêng cho người Việt: quỹ dự phòng
 *              6 tháng chi tiêu, đầu tư 20% thu nhập, ghi cách ngày (từ mô phỏng
 *              `tai-kiem.mjs`: cách ngày cho cùng hiệu quả với mỗi ngày).
 *
 * Ngưỡng vàng của từng chỉ số do người viết app đặt tay. Đổi ở `SPEC`, không rải ra màn.
 *
 * ──────────────────────── KHÔNG CÓ MÀU ĐỎ ────────────────────────
 *
 * "Cần chú ý" không đỏ: ràng buộc cứng #3 của Mira cấm bôi đỏ cái chưa đủ.
 */

export type KpiStatus = 'dat' | 'theo-doi' | 'chu-y' | 'chua-co';
export type TargetFrom = 'user' | 'suggested' | 'rule';

export interface Kpi {
  readonly id: string;
  readonly name: string;
  /** Số thật, ví dụ "2h05 mỗi ngày có ghi · mục tiêu 1h50". */
  readonly detail: string;
  /** "Thời gian · Tuần · 4 tuần gần đây". */
  readonly source: string;
  /** Đường dẫn trong app để xem chi tiết. */
  readonly to: string;
  /** Phần trăm mục tiêu, null khi chưa đủ số hoặc chưa có mục tiêu. */
  readonly pct: number | null;
  readonly yellowAt: number;
  readonly greenAt: number;
  readonly targetFrom: TargetFrom | null;
  /** Vì sao chưa có số, khi pct là null. */
  readonly missing: string | null;
  readonly status: KpiStatus;
}

export interface KpiGroup {
  readonly id: string;
  readonly name: string;
  readonly items: readonly Kpi[];
}

export function statusOf(pct: number | null, yellowAt: number, greenAt: number): KpiStatus {
  if (pct === null) return 'chua-co';
  if (pct >= greenAt) return 'dat';
  if (pct >= yellowAt) return 'theo-doi';
  return 'chu-y';
}

/** Hiện tại so với mục tiêu, khi ít hơn là tốt hơn. Lãng phí 0 thì 100% (không chia 0). */
export function lowerBetter(now: number, target: number): number {
  if (now <= 0) return 100;
  return Math.min(200, (target / now) * 100);
}

export const higherBetter = (now: number, target: number): number =>
  target <= 0 ? 0 : Math.min(200, (now / target) * 100);

/** Gợi ý mục tiêu: mức đầu −10%. */
export const suggest = (baseline: number): number => Math.round(baseline * 0.9);

export interface KpiInput {
  readonly fmtMin: (m: number) => string;
  readonly fmtVnd: (v: number) => string;
  /** Phút lãng phí mỗi ngày có ghi: trung bình 4 tuần gần đây, và mức đầu. */
  readonly wasteMin: { readonly now: number | null; readonly baseline: number | null };
  /** VND lãng phí mỗi tuần. */
  readonly wasteMoney: { readonly now: number | null; readonly baseline: number | null };
  readonly targets: {
    readonly wasteMoneyWeekly: number | null;
    readonly wasteMinutesDaily: number | null;
    readonly goldenMinutesWeekly: number | null;
  };
  /** Tổng các danh mục có ngân sách tháng này. null = chưa đặt ngân sách nào. */
  readonly budget: {
    readonly spent: number;
    readonly budget: number;
    readonly pace: number;
  } | null;
  /** Giờ giành lại mỗi tuần, và giờ các mục tiêu cần. */
  readonly reclaimTime: {
    readonly perWeek: number;
    readonly needed: number;
    readonly ready: boolean;
  };
  /** Tiền giành lại mỗi tuần, và tiền đã đầu tư mỗi tuần cùng những tuần đó. */
  readonly reclaimMoney: {
    readonly perWeek: number;
    readonly invested: number | null;
    readonly ready: boolean;
  };
  /** Thói quen 4 tuần đã xong. */
  readonly habits: { readonly done: number; readonly target: number };
  readonly freeCapitalMonths: number | null;
  /** Tháng đã xong gần nhất. */
  readonly investRate: {
    readonly investment: number;
    readonly income: number;
    readonly month: string;
  } | null;
  /** Giờ vàng trung bình mỗi tuần (tuần đủ số), null nếu chưa có tuần nào. */
  readonly goldenWeekly: number | null;
  /** Ngày có tự ghi trong 28 ngày gần nhất. */
  readonly loggedDays: number;
}

/** Ngưỡng từng chỉ số, phần trăm của mục tiêu. Đặt tay; xem đầu file. */
export const SPEC = {
  wasteMin: { yellowAt: 90, greenAt: 100 },
  wasteMoney: { yellowAt: 90, greenAt: 100 },
  budget: { yellowAt: 85, greenAt: 100 },
  reclaimTime: { yellowAt: 50, greenAt: 100 },
  reclaimMoney: { yellowAt: 50, greenAt: 100 },
  habits: { yellowAt: 75, greenAt: 100 },
  freedom: { yellowAt: 50, greenAt: 100 },
  invest: { yellowAt: 50, greenAt: 100 },
  golden: { yellowAt: 80, greenAt: 100 },
  logged: { yellowAt: 60, greenAt: 100 },
} as const;

/** Quy tắc phổ biến, xem đầu file. */
export const RULE = {
  freedomMonths: 6,
  investShare: 0.2,
  /** Cách ngày trong 28 ngày. */
  loggedDays: 14,
  /** Thói quen: đạt 80% số lần đặt là đạt. */
  habitShare: 0.8,
} as const;

function kpi(
  base: Omit<Kpi, 'status' | 'yellowAt' | 'greenAt'>,
  spec: { readonly yellowAt: number; readonly greenAt: number },
): Kpi {
  const pct = base.pct === null ? null : Math.round(base.pct * 10) / 10;
  return { ...base, pct, ...spec, status: statusOf(pct, spec.yellowAt, spec.greenAt) };
}

function lowerKpi(
  id: string,
  name: string,
  now: number | null,
  baseline: number | null,
  userTarget: number | null,
  fmt: (n: number) => string,
  unit: string,
  source: string,
  to: string,
  spec: { readonly yellowAt: number; readonly greenAt: number },
): Kpi {
  // Mức đầu bằng 0 là "những tuần đầu chưa ghi khoản nào", không phải "từng không lãng phí
  // gì" (28/11/2026, audit). Gợi ý từ nó là mục tiêu 0, rồi ai cũng thành "Cần chú ý".
  const base = baseline !== null && baseline > 0 ? baseline : null;
  const target = userTarget ?? (base === null ? null : suggest(base));
  const from: TargetFrom | null =
    userTarget !== null ? 'user' : target !== null ? 'suggested' : null;
  return kpi(
    {
      id,
      name,
      detail:
        now === null
          ? 'Chưa đủ tuần ghi để tính'
          : `${fmt(now)} ${unit}${target === null ? '' : ` · mục tiêu ${fmt(target)}`}${base === null ? '' : ` · mức đầu ${fmt(base)}`}`,
      source,
      to,
      pct: now === null || target === null ? null : lowerBetter(now, target),
      targetFrom: from,
      missing:
        now === null
          ? 'Cần ít nhất 2 tuần ghi đủ 2 ngày'
          : target === null
            ? baseline === 0
              ? 'Chưa có mức đầu: những tuần đầu chưa ghi khoản nào'
              : 'Chưa có mục tiêu'
            : null,
    },
    spec,
  );
}

export function buildKpis(x: KpiInput): KpiGroup[] {
  const habitPct =
    x.habits.target === 0 ? null : (x.habits.done / x.habits.target / RULE.habitShare) * 100;

  return [
    {
      id: 'lang-phi',
      name: 'Giảm lãng phí',
      items: [
        lowerKpi(
          'gio-lang-phi',
          'Giờ lãng phí mỗi ngày',
          x.wasteMin.now,
          x.wasteMin.baseline,
          x.targets.wasteMinutesDaily,
          x.fmtMin,
          'mỗi ngày có ghi',
          'Thời gian · Tuần · trung bình 4 tuần gần đây',
          '/thoi-gian',
          SPEC.wasteMin,
        ),
        lowerKpi(
          'tien-lang-phi',
          'Tiền lãng phí mỗi tuần',
          x.wasteMoney.now,
          x.wasteMoney.baseline,
          x.targets.wasteMoneyWeekly,
          x.fmtVnd,
          'mỗi tuần',
          'Tài chính · Tuần · trung bình 4 tuần gần đây',
          '/tai-chinh',
          SPEC.wasteMoney,
        ),
        kpi(
          {
            id: 'ngan-sach',
            name: 'Chi tiêu trong nhịp ngân sách',
            detail:
              x.budget === null
                ? 'Chưa danh mục nào có ngân sách'
                : `Đã tiêu ${x.fmtVnd(x.budget.spent)} / ${x.fmtVnd(x.budget.budget)} · đã qua ${Math.round(x.budget.pace * 100)}% tháng`,
            source: 'Tài chính · Tháng · danh mục có ngân sách',
            to: '/tai-chinh',
            // Trong nhịp (tiêu chậm hơn số ngày đã qua) là 100%. Nhanh hơn nhịp thì tụt.
            pct:
              x.budget === null || x.budget.budget === 0
                ? null
                : x.budget.spent === 0
                  ? 100
                  : Math.min(200, (x.budget.pace / (x.budget.spent / x.budget.budget)) * 100),
            targetFrom: x.budget === null ? null : 'user',
            missing: x.budget === null ? 'Đặt ngân sách ở màn Tài chính' : null,
          },
          SPEC.budget,
        ),
      ],
    },
    {
      id: 'muc-tieu',
      name: 'Đầu tư vào mục tiêu',
      items: [
        kpi(
          {
            id: 'gio-gianh-lai',
            name: 'Giờ giành lại đủ nuôi mục tiêu',
            detail:
              x.reclaimTime.needed === 0
                ? 'Chưa mục tiêu nào lấy giờ từ lãng phí'
                : !x.reclaimTime.ready
                  ? `Mục tiêu cần ${x.fmtMin(x.reclaimTime.needed)} mỗi tuần; chưa đủ tuần sau mức đầu để tính phần giành lại`
                  : `Giành lại ${x.fmtMin(x.reclaimTime.perWeek)} / mục tiêu cần ${x.fmtMin(x.reclaimTime.needed)} mỗi tuần`,
            source: 'Mục tiêu · Tuần · so với mức đầu',
            to: '/muc-tieu',
            pct:
              x.reclaimTime.needed === 0 || !x.reclaimTime.ready
                ? null
                : higherBetter(x.reclaimTime.perWeek, x.reclaimTime.needed),
            targetFrom: x.reclaimTime.needed === 0 ? null : 'user',
            missing:
              x.reclaimTime.needed === 0
                ? 'Tạo mục tiêu lấy giờ từ lãng phí'
                : !x.reclaimTime.ready
                  ? 'Cần thêm tuần ghi sau mức đầu'
                  : null,
          },
          SPEC.reclaimTime,
        ),
        kpi(
          {
            id: 'tien-sang-dau-tu',
            name: 'Tiền giành lại đã sang đầu tư',
            detail:
              !x.reclaimMoney.ready || x.reclaimMoney.perWeek === 0
                ? 'Chưa giành lại được tiền lãng phí nào'
                : `Đầu tư ${x.fmtVnd(x.reclaimMoney.invested ?? 0)} / giành lại ${x.fmtVnd(x.reclaimMoney.perWeek)} mỗi tuần`,
            source: 'Tài chính · Tuần · cùng những tuần với phần giành lại',
            to: '/muc-tieu',
            pct:
              !x.reclaimMoney.ready || x.reclaimMoney.perWeek === 0
                ? null
                : higherBetter(x.reclaimMoney.invested ?? 0, x.reclaimMoney.perWeek),
            targetFrom: 'rule',
            missing:
              !x.reclaimMoney.ready || x.reclaimMoney.perWeek === 0
                ? 'Chưa có phần giành lại để đầu tư'
                : null,
          },
          SPEC.reclaimMoney,
        ),
        kpi(
          {
            id: 'thoi-quen',
            name: 'Thói quen đạt số lần đặt',
            detail:
              x.habits.target === 0
                ? 'Chưa có thói quen nào'
                : `${x.habits.done} / ${x.habits.target} lần trong 4 tuần · đạt ${Math.round((x.habits.done / x.habits.target) * 100)}%, mốc ${RULE.habitShare * 100}%`,
            source: 'Mục tiêu · Thói quen · 4 tuần đã xong',
            to: '/muc-tieu?xem=thoi-quen',
            pct: habitPct,
            targetFrom: x.habits.target === 0 ? null : 'rule',
            missing: x.habits.target === 0 ? 'Tạo thói quen ở màn Mục tiêu' : null,
          },
          SPEC.habits,
        ),
      ],
    },
    {
      id: 'tai-chinh',
      name: 'Tự do tài chính',
      items: [
        kpi(
          {
            id: 'von-tu-do',
            name: 'Vốn tự do',
            detail:
              x.freeCapitalMonths === null
                ? 'Chưa đủ ô tài sản và chi tiêu để tính'
                : `${freeMonthsLabel(x.freeCapitalMonths)} sống được · mốc ${RULE.freedomMonths} tháng`,
            source: 'Tài chính · Tháng · tài sản ròng ÷ chi tiêu tháng',
            to: '/tai-chinh',
            pct:
              x.freeCapitalMonths === null
                ? null
                : higherBetter(x.freeCapitalMonths, RULE.freedomMonths),
            targetFrom: 'rule',
            missing: x.freeCapitalMonths === null ? 'Nhập tài sản ròng ở màn Tài chính' : null,
          },
          SPEC.freedom,
        ),
        kpi(
          {
            id: 'ty-le-dau-tu',
            name: 'Phần thu nhập đem đầu tư',
            detail:
              x.investRate === null
                ? 'Chưa có tháng nào đủ thu nhập để tính'
                : `${x.fmtVnd(x.investRate.investment)} / ${x.fmtVnd(x.investRate.income)} tháng ${Number(x.investRate.month.slice(5))} · mốc ${RULE.investShare * 100}%`,
            source: 'Tài chính · Tháng · tháng đã xong gần nhất',
            to: '/tai-chinh',
            pct:
              x.investRate === null || x.investRate.income <= 0
                ? null
                : higherBetter(x.investRate.investment / x.investRate.income, RULE.investShare),
            targetFrom: 'rule',
            missing: x.investRate === null ? 'Ghi thu nhập và đầu tư cả tháng' : null,
          },
          SPEC.invest,
        ),
      ],
    },
    {
      id: 'nguoi-va-nhip',
      name: 'Người quan trọng, nhịp ghi',
      items: [
        // Giờ vàng đang tắt (GOLDEN_HOURS = false): không hiện chỉ số của một khái niệm
        // đã tạm bỏ (28/11/2026, audit).
        ...(GOLDEN_HOURS
          ? [
              kpi(
                {
                  id: 'gio-vang',
                  name: 'Giờ vàng mỗi tuần',
                  detail:
                    x.goldenWeekly === null
                      ? 'Chưa có tuần nào ghi đủ'
                      : `${x.fmtMin(x.goldenWeekly)} mỗi tuần${x.targets.goldenMinutesWeekly === null ? '' : ` · mục tiêu ${x.fmtMin(x.targets.goldenMinutesWeekly)}`}`,
                  source: 'Thời gian · Tuần · trung bình 4 tuần đã xong',
                  to: '/thoi-gian',
                  pct:
                    x.goldenWeekly === null || x.targets.goldenMinutesWeekly === null
                      ? null
                      : higherBetter(x.goldenWeekly, x.targets.goldenMinutesWeekly),
                  targetFrom: x.targets.goldenMinutesWeekly === null ? null : 'user',
                  missing:
                    x.goldenWeekly === null
                      ? 'Ghi giờ Gia đình đủ 2 ngày mỗi tuần'
                      : x.targets.goldenMinutesWeekly === null
                        ? 'Chưa đặt mục tiêu giờ vàng'
                        : null,
                },
                SPEC.golden,
              ),
            ]
          : []),
        kpi(
          {
            id: 'ngay-co-ghi',
            name: 'Ngày có tự ghi',
            detail: `${x.loggedDays} / 28 ngày gần nhất · mốc ${RULE.loggedDays} ngày (cách ngày)`,
            source: 'Hôm nay · Ngày · giờ, tiền hoặc hạt bạn tự ghi',
            to: '/',
            pct: higherBetter(x.loggedDays, RULE.loggedDays),
            targetFrom: 'rule',
            missing: null,
          },
          SPEC.logged,
        ),
      ],
    },
  ];
}

export function countByStatus(groups: readonly KpiGroup[]): Record<KpiStatus, number> {
  const c: Record<KpiStatus, number> = { dat: 0, 'theo-doi': 0, 'chu-y': 0, 'chua-co': 0 };
  for (const g of groups) for (const k of g.items) c[k.status] += 1;
  return c;
}
