import { GOLDEN_HOURS } from './features';
import { freeMonths } from './format';
import { t } from '../i18n';

/** "36 tháng", "6,5 tháng", "10 năm+". */
const freeMonthsLabel = (m: number): string => {
  const s = freeMonths(m) ?? '';
  return s.endsWith('+') ? s : t('lib.nMonths', { n: s });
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
          ? t('lib.kpiNotEnoughWeeks')
          : [
              `${fmt(now)} ${unit}`,
              target === null ? null : t('lib.kpiTarget', { value: fmt(target) }),
              base === null ? null : t('lib.kpiBaseline', { value: fmt(base) }),
            ]
              .filter((x) => x !== null)
              .join(' · '),
      source,
      to,
      pct: now === null || target === null ? null : lowerBetter(now, target),
      targetFrom: from,
      missing:
        now === null
          ? t('lib.kpiNeed2Weeks')
          : target === null
            ? baseline === 0
              ? t('lib.kpiNoBaseline')
              : t('lib.kpiNoTarget')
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
      name: t('lib.kpiGroupWaste'),
      items: [
        lowerKpi(
          'gio-lang-phi',
          t('lib.kpiWasteTime'),
          x.wasteMin.now,
          x.wasteMin.baseline,
          x.targets.wasteMinutesDaily,
          x.fmtMin,
          t('lib.kpiUnitPerLoggedDay'),
          t('lib.kpiSrcWasteTime'),
          '/thoi-gian',
          SPEC.wasteMin,
        ),
        lowerKpi(
          'tien-lang-phi',
          t('lib.kpiWasteMoney'),
          x.wasteMoney.now,
          x.wasteMoney.baseline,
          x.targets.wasteMoneyWeekly,
          x.fmtVnd,
          t('lib.kpiUnitPerWeek'),
          t('lib.kpiSrcWasteMoney'),
          '/tai-chinh',
          SPEC.wasteMoney,
        ),
        kpi(
          {
            id: 'ngan-sach',
            name: t('lib.kpiBudget'),
            detail:
              x.budget === null
                ? t('lib.kpiBudgetNone')
                : t('lib.kpiBudgetDetail', {
                    spent: x.fmtVnd(x.budget.spent),
                    budget: x.fmtVnd(x.budget.budget),
                    pace: Math.round(x.budget.pace * 100),
                  }),
            source: t('lib.kpiSrcBudget'),
            to: '/tai-chinh',
            // Trong nhịp (tiêu chậm hơn số ngày đã qua) là 100%. Nhanh hơn nhịp thì tụt.
            pct:
              x.budget === null || x.budget.budget === 0
                ? null
                : x.budget.spent === 0
                  ? 100
                  : Math.min(200, (x.budget.pace / (x.budget.spent / x.budget.budget)) * 100),
            targetFrom: x.budget === null ? null : 'user',
            missing: x.budget === null ? t('lib.kpiBudgetMissing') : null,
          },
          SPEC.budget,
        ),
      ],
    },
    {
      id: 'muc-tieu',
      name: t('lib.kpiGroupGoals'),
      items: [
        kpi(
          {
            id: 'gio-gianh-lai',
            name: t('lib.kpiReclaimTime'),
            detail:
              x.reclaimTime.needed === 0
                ? t('lib.kpiReclaimTimeNone')
                : !x.reclaimTime.ready
                  ? t('lib.kpiReclaimTimeWait', { needed: x.fmtMin(x.reclaimTime.needed) })
                  : t('lib.kpiReclaimTimeDetail', {
                      got: x.fmtMin(x.reclaimTime.perWeek),
                      needed: x.fmtMin(x.reclaimTime.needed),
                    }),
            source: t('lib.kpiSrcReclaimTime'),
            to: '/muc-tieu',
            pct:
              x.reclaimTime.needed === 0 || !x.reclaimTime.ready
                ? null
                : higherBetter(x.reclaimTime.perWeek, x.reclaimTime.needed),
            targetFrom: x.reclaimTime.needed === 0 ? null : 'user',
            missing:
              x.reclaimTime.needed === 0
                ? t('lib.kpiReclaimTimeMissing')
                : !x.reclaimTime.ready
                  ? t('lib.kpiNeedMoreWeeks')
                  : null,
          },
          SPEC.reclaimTime,
        ),
        kpi(
          {
            id: 'tien-sang-dau-tu',
            name: t('lib.kpiReclaimMoney'),
            detail:
              !x.reclaimMoney.ready || x.reclaimMoney.perWeek === 0
                ? t('lib.kpiReclaimMoneyNone')
                : t('lib.kpiReclaimMoneyDetail', {
                    invested: x.fmtVnd(x.reclaimMoney.invested ?? 0),
                    got: x.fmtVnd(x.reclaimMoney.perWeek),
                  }),
            source: t('lib.kpiSrcReclaimMoney'),
            to: '/muc-tieu',
            pct:
              !x.reclaimMoney.ready || x.reclaimMoney.perWeek === 0
                ? null
                : higherBetter(x.reclaimMoney.invested ?? 0, x.reclaimMoney.perWeek),
            targetFrom: 'rule',
            missing:
              !x.reclaimMoney.ready || x.reclaimMoney.perWeek === 0
                ? t('lib.kpiReclaimMoneyMissing')
                : null,
          },
          SPEC.reclaimMoney,
        ),
        kpi(
          {
            id: 'thoi-quen',
            name: t('lib.kpiHabits'),
            detail:
              x.habits.target === 0
                ? t('lib.kpiHabitsNone')
                : t('lib.kpiHabitsDetail', {
                    done: x.habits.done,
                    target: x.habits.target,
                    pct: Math.round((x.habits.done / x.habits.target) * 100),
                    mark: RULE.habitShare * 100,
                  }),
            source: t('lib.kpiSrcHabits'),
            to: '/thoi-quen',
            pct: habitPct,
            targetFrom: x.habits.target === 0 ? null : 'rule',
            missing: x.habits.target === 0 ? t('lib.kpiHabitsMissing') : null,
          },
          SPEC.habits,
        ),
      ],
    },
    {
      id: 'tai-chinh',
      name: t('lib.kpiGroupFreedom'),
      items: [
        kpi(
          {
            id: 'von-tu-do',
            name: t('lib.kpiFreeCapital'),
            detail:
              x.freeCapitalMonths === null
                ? t('lib.kpiFreeCapitalNone')
                : t('lib.kpiFreeCapitalDetail', {
                    months: freeMonthsLabel(x.freeCapitalMonths),
                    mark: RULE.freedomMonths,
                  }),
            source: t('lib.kpiSrcFreeCapital'),
            to: '/tai-chinh',
            pct:
              x.freeCapitalMonths === null
                ? null
                : higherBetter(x.freeCapitalMonths, RULE.freedomMonths),
            targetFrom: 'rule',
            missing: x.freeCapitalMonths === null ? t('lib.kpiFreeCapitalMissing') : null,
          },
          SPEC.freedom,
        ),
        kpi(
          {
            id: 'ty-le-dau-tu',
            name: t('lib.kpiInvestRate'),
            detail:
              x.investRate === null
                ? t('lib.kpiInvestRateNone')
                : t('lib.kpiInvestRateDetail', {
                    invested: x.fmtVnd(x.investRate.investment),
                    income: x.fmtVnd(x.investRate.income),
                    m: Number(x.investRate.month.slice(5)),
                    mark: RULE.investShare * 100,
                  }),
            source: t('lib.kpiSrcInvestRate'),
            to: '/tai-chinh',
            pct:
              x.investRate === null || x.investRate.income <= 0
                ? null
                : higherBetter(x.investRate.investment / x.investRate.income, RULE.investShare),
            targetFrom: 'rule',
            missing: x.investRate === null ? t('lib.kpiInvestRateMissing') : null,
          },
          SPEC.invest,
        ),
      ],
    },
    {
      id: 'nguoi-va-nhip',
      name: t('lib.kpiGroupPeople'),
      items: [
        // Giờ vàng đang tắt (GOLDEN_HOURS = false): không hiện chỉ số của một khái niệm
        // đã tạm bỏ (28/11/2026, audit).
        ...(GOLDEN_HOURS
          ? [
              kpi(
                {
                  id: 'gio-vang',
                  name: t('lib.kpiGolden'),
                  detail:
                    x.goldenWeekly === null
                      ? t('lib.kpiGoldenNone')
                      : [
                          t('lib.kpiPerWeekValue', { value: x.fmtMin(x.goldenWeekly) }),
                          x.targets.goldenMinutesWeekly === null
                            ? null
                            : t('lib.kpiTarget', {
                                value: x.fmtMin(x.targets.goldenMinutesWeekly),
                              }),
                        ]
                          .filter((s) => s !== null)
                          .join(' · '),
                  source: t('lib.kpiSrcGolden'),
                  to: '/thoi-gian',
                  pct:
                    x.goldenWeekly === null || x.targets.goldenMinutesWeekly === null
                      ? null
                      : higherBetter(x.goldenWeekly, x.targets.goldenMinutesWeekly),
                  targetFrom: x.targets.goldenMinutesWeekly === null ? null : 'user',
                  missing:
                    x.goldenWeekly === null
                      ? t('lib.kpiGoldenMissingLog')
                      : x.targets.goldenMinutesWeekly === null
                        ? t('lib.kpiGoldenMissingTarget')
                        : null,
                },
                SPEC.golden,
              ),
            ]
          : []),
        kpi(
          {
            id: 'ngay-co-ghi',
            name: t('lib.kpiLoggedDays'),
            detail: t('lib.kpiLoggedDaysDetail', { n: x.loggedDays, mark: RULE.loggedDays }),
            source: t('lib.kpiSrcLogged'),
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
