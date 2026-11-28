import { useState } from 'react';
import { fourWeekTrend, trendSentence, weeksUntilTrend } from '../../lib/weekly';
import type { HabitPoint } from '../../lib/habits';
import { Bars, dm, type ViewSpec } from '../time/WeeklyCard';

const pc = (n: number) => `${Math.round(n / 10)}%`;

/** Cùng khuôn cột với thẻ "Từng tuần" ở màn Thời gian, để hai thẻ đọc theo một cách. */
const SPEC: ViewSpec = {
  label: 'Thói quen',
  unit: 'số lần đã đặt',
  fmt: pc,
  diff: (n) => `${Math.round(n / 10)} điểm phần trăm`,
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
        <div className="label">Từng tuần</div>
        <div className="sm">12 tuần</div>
      </div>

      <div className="tuan__so">
        {picked !== null ? (
          <>
            <b>{picked.value === null ? '—' : pc(picked.value)}</b>
            <span>
              Tuần {dm(picked.week)}
              {picked.partial ? ' (đang chạy)' : ''}
              {picked.target > 0 ? ` · ${picked.done}/${picked.target} lần` : ''}
              {picked.hard ? ' · tuần nặng' : ''}
              {picked.value === null ? ' · chưa đánh dấu lần nào' : ''}
            </span>
          </>
        ) : (
          <>
            <b>{trend !== null ? pc(trend.now) : tb !== null ? pc(tb) : '—'}</b>
            <span>
              {trend !== null
                ? `${SPEC.unit}, trung bình ${k} tuần gần đây`
                : tb !== null
                  ? `${SPEC.unit}, trung bình ${daGhi.length} tuần đã đánh dấu`
                  : 'Chưa có tuần nào đã xong để tính.'}
            </span>
          </>
        )}
      </div>

      <Bars series={series} trend={trend} spec={SPEC} pick={pick} onPick={setPick} />

      {sentence === null ? (
        <div className="phi-band__xu">
          Đánh dấu thêm {weeksUntilTrend(series)} tuần nữa là Mira so được bốn tuần gần đây với bốn
          tuần trước đó.
        </div>
      ) : (
        <div className={`phi-band__xu${sentence.good === true ? ' phi-band__xu--tot' : ''}`}>
          {sentence.text}
        </div>
      )}
      <div className="sm tuan__chu">
        Mỗi cột là một tuần riêng. Tuần không đánh dấu ô nào thì để trống, vì quên ghi khác với bỏ.
        Làm quá số lần đặt không bù cho thói quen khác. Chạm một cột để xem tuần đó.
      </div>
    </div>
  );
}
