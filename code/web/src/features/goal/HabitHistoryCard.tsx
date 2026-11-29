import { useState } from 'react';
import { fourWeekTrend, trendSentence, weeksUntilTrend } from '../../lib/weekly';
import type { HabitPoint } from '../../lib/habits';
import { Bars, type ViewSpec } from '../time/WeeklyCard';
import { shortDate } from '../../lib/date';
import { t } from '../../i18n';

const pc = (n: number) => `${Math.round(n / 10)}%`;

/** Cùng khuôn cột với thẻ "Từng tuần" ở màn Thời gian, để hai thẻ đọc theo một cách. */
const SPEC: ViewSpec = {
  label: t('goal.habitsLabel'),
  unit: t('goal.habitUnit'),
  fmt: pc,
  diff: (n) => t('goal.pctPoints', { n: Math.round(n / 10) }),
  lowerIsBetter: false,
  threshold: 50,
  fill: 'var(--green)',
  ink: 'var(--green)',
};

/**
 * Mười hai tuần thói quen: mỗi cột là một tuần riêng, đạt bao nhiêu phần số lần đã đặt.
 * Không có số "mấy tuần liền" — xem `lib/habits.ts`.
 */
export function HabitHistoryCard({ series }: { readonly series: readonly HabitPoint[] }) {
  const [pick, setPick] = useState<number | null>(null);
  const trend = fourWeekTrend(series, SPEC.threshold);
  const sentence = trend === null ? null : trendSentence(trend, SPEC.diff, SPEC.lowerIsBetter);
  const picked = pick === null ? null : (series[pick] ?? null);
  const daGhi = series.filter((p) => !p.partial && p.value !== null);
  const tb =
    daGhi.length === 0 ? null : daGhi.reduce((t, p) => t + (p.value ?? 0), 0) / daGhi.length;
  const k = trend?.k ?? 4;

  return (
    <div className="card tuan">
      <div className="row">
        <div className="label">{t('goal.weekByWeek')}</div>
        <div className="sm">{t('goal.twelveWeeks')}</div>
      </div>

      <div className="tuan__so">
        {picked !== null ? (
          <>
            <b>{picked.value === null ? '—' : pc(picked.value)}</b>
            <span>
              {t('goal.weekOf', { date: shortDate(picked.week) })}
              {picked.partial ? ` (${t('goal.running')})` : ''}
              {picked.target > 0
                ? ` · ${t('goal.timesDone', { done: picked.done, target: picked.target })}`
                : ''}
              {picked.hard ? ` · ${t('goal.hardWeek')}` : ''}
              {picked.value === null ? ` · ${t('goal.noneChecked')}` : ''}
            </span>
          </>
        ) : (
          <>
            <b>{trend !== null ? pc(trend.now) : tb !== null ? pc(tb) : '—'}</b>
            <span>
              {trend !== null
                ? t('goal.avgRecent', { unit: SPEC.unit, k })
                : tb !== null
                  ? t('goal.avgLogged', { unit: SPEC.unit, n: daGhi.length })
                  : t('goal.noneDone')}
            </span>
          </>
        )}
      </div>

      <Bars series={series} trend={trend} spec={SPEC} pick={pick} onPick={setPick} />

      {sentence === null ? (
        <div className="phi-band__xu">{t('goal.moreWeeks', { n: weeksUntilTrend(series) })}</div>
      ) : (
        <div className={`phi-band__xu${sentence.good === true ? ' phi-band__xu--tot' : ''}`}>
          {sentence.text}
        </div>
      )}
      <div className="sm tuan__chu">{t('goal.historyNote')}</div>
    </div>
  );
}
