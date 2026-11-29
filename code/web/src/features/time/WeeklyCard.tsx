import { useState } from 'react';
import { type Moment, type TimeBucket, type TimeEntry } from '@mira/contract';
import { t } from '../../i18n';
import { shortDate } from '../../lib/date';
import { bucketLabel } from './bucketLabel';
import { hours as fmtHours, minutes as fmtMinutes } from '../../lib/format';
import { BUCKET_FILL } from '../../lib/bucketColors';
import { fourWeekTrend, weeklyStack, type WeekPoint } from '../../lib/weekly';

export interface ViewSpec {
  readonly label: string;
  /** Câu ngắn cạnh con số: con số này là trung bình của cái gì. */
  readonly unit: string;
  readonly fmt: (n: number) => string;
  readonly diff: (n: number) => string;
  readonly lowerIsBetter: boolean | null;
  readonly threshold: number;
  readonly fill: string;
  readonly ink: string;
}

/** "16/11" từ "2026-11-16". */
export const dm = (d: string) => shortDate(d);

/** Dưới lên trên: công việc làm nền, lãng phí trên đỉnh cho dễ thấy. */
const STACK: readonly TimeBucket[] = ['work', 'family', 'personal', 'waste'];

/**
 * Thẻ "Từng tuần": mười hai tuần, mỗi tuần một cột chồng bốn nhóm (28/11/2026, theo ý
 * Founder: thay năm nút góc nhìn bằng một biểu đồ). Chạm một cột để xem số của tuần đó.
 *
 * Câu xu hướng không còn ở đây: xu hướng lãng phí đã nằm ở dải Lãng phí ngay trên, vẫn
 * theo luật bốn tuần với bốn tuần của `lib/weekly.ts`.
 */
export function WeeklyCard({
  weeks,
  currentWeek,
  entries,
  moments,
}: {
  readonly weeks: readonly string[];
  readonly currentWeek: string;
  readonly entries: readonly TimeEntry[];
  readonly moments: readonly Moment[];
}) {
  const [pick, setPick] = useState<number | null>(null);
  const stack = weeklyStack(weeks, currentWeek, entries, moments);
  const chon = pick === null ? null : (stack[pick] ?? null);
  const daXong = stack.filter((p) => !p.partial && p.total > 0);
  const tb = daXong.length === 0 ? null : daXong.reduce((t, p) => t + p.total, 0) / daXong.length;

  const W = 336;
  const H = 150;
  const top = 6;
  const base = 122;
  const slot = W / stack.length;
  const bw = slot * 0.62;
  const max = Math.max(60, ...stack.map((p) => p.total)) * 1.08;
  const h = (v: number) => ((base - top) * v) / max;
  const x = (i: number) => i * slot + (slot - bw) / 2;

  return (
    <div className="card tuan">
      <div className="row">
        <div className="label">{t('time.weekByWeek')}</div>
        <div className="sm">{t('time.twelveWeeks')}</div>
      </div>

      <div className="tuan__so">
        {chon !== null ? (
          <>
            <b>{fmtMinutes(chon.total)}</b>
            <span>
              {chon.partial
                ? t('time.weekPickRunning', { date: dm(chon.week), n: chon.handDays })
                : t('time.weekPick', { date: dm(chon.week), n: chon.handDays })}
              {chon.hard ? ` · ${t('time.hardWeek')}` : ''}
            </span>
          </>
        ) : (
          <>
            <b>{tb === null ? '—' : fmtMinutes(Math.round(tb))}</b>
            <span>
              {tb === null ? t('time.noWeekDone') : t('time.weeklyAvg', { n: daXong.length })}
            </span>
          </>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="tuan__svg"
        role="img"
        aria-label={t('time.weeklyAria')}
      >
        <line x1={0} x2={W} y1={base} y2={base} stroke="var(--line)" strokeWidth={1} />
        {stack.map((p, i) => {
          let y = base;
          const mo = p.partial ? 0.45 : pick === null || pick === i ? 1 : 0.5;
          return (
            <g
              key={p.week}
              onClick={() => setPick(pick === i ? null : i)}
              style={{ cursor: 'pointer' }}
            >
              <rect x={i * slot} y={0} width={slot} height={H} fill="transparent" />
              {p.total === 0 && (
                <rect x={x(i)} y={base - 3} width={bw} height={3} rx={1.5} fill="var(--line)" />
              )}
              {STACK.map((b) => {
                const hh = h(p.minutes[b]);
                if (hh <= 0) return null;
                y -= hh;
                return (
                  <rect
                    key={b}
                    x={x(i)}
                    y={y}
                    width={bw}
                    height={hh}
                    fill={BUCKET_FILL[b]}
                    opacity={mo}
                  />
                );
              })}
              {p.hard && <circle cx={x(i) + bw / 2} cy={base + 8} r={3} fill="var(--salt)" />}
              {(i === 0 || i === Math.floor(stack.length / 2) || i === stack.length - 1) && (
                <text
                  x={i === 0 ? x(i) : i === stack.length - 1 ? x(i) + bw : x(i) + bw / 2}
                  y={H - 4}
                  textAnchor={i === 0 ? 'start' : i === stack.length - 1 ? 'end' : 'middle'}
                  fontSize={10.5}
                  fill="var(--fg-dim)"
                >
                  {i === stack.length - 1 ? t('time.thisWeekLower') : dm(p.week)}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      <div className="sm tuan__chu">
        {[...STACK].reverse().map((b) => (
          <span key={b} className="tuan__muc">
            <span className="tuan__o" style={{ background: BUCKET_FILL[b] }} />
            {bucketLabel(b)}
            {chon !== null && ` ${fmtHours(chon.minutes[b])}`}
          </span>
        ))}
        <span className="tuan__muc">
          <span className="tuan__muoi" /> {t('time.hardWeek')}
        </span>
      </div>
      <div className="sm tuan__chu">{t('time.weeklyExplain')}</div>
    </div>
  );
}

export function Bars({
  series,
  trend,
  spec,
  pick,
  onPick,
}: {
  readonly series: readonly WeekPoint[];
  readonly trend: ReturnType<typeof fourWeekTrend>;
  readonly spec: ViewSpec;
  readonly pick: number | null;
  readonly onPick: (i: number | null) => void;
}) {
  const W = 336;
  const H = 132;
  const top = 8;
  const base = 104;
  const slot = W / series.length;
  const bw = slot * 0.62;
  const max =
    Math.max(1, ...series.map((p) => p.value ?? 0), trend?.now ?? 0, trend?.before ?? 0) * 1.1;
  const y = (v: number) => base - ((base - top) * v) / max;
  const x = (i: number) => i * slot + (slot - bw) / 2;
  const vach = (ix: readonly number[], v: number, dut: boolean) =>
    ix.length === 0 ? null : (
      <line
        x1={x(Math.min(...ix)) - 2}
        x2={x(Math.max(...ix)) + bw + 2}
        y1={y(v)}
        y2={y(v)}
        stroke={dut ? 'var(--fg-dim)' : spec.ink}
        strokeWidth={dut ? 1.5 : 2.5}
        strokeDasharray={dut ? '4 3' : undefined}
      />
    );

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="tuan__svg"
      role="img"
      aria-label={
        trend === null
          ? t('time.barsNotEnough', { label: spec.label })
          : t('time.barsAria', {
              label: spec.label,
              now: spec.fmt(trend.now),
              before: spec.fmt(trend.before),
            })
      }
    >
      <line x1={0} x2={W} y1={base} y2={base} stroke="var(--line)" strokeWidth={1} />
      {series.map((p, i) => {
        const v = p.value ?? 0;
        const h = Math.max(p.value === null ? 0 : 2, base - y(v));
        return (
          <g
            key={p.week}
            onClick={() => onPick(pick === i ? null : i)}
            style={{ cursor: 'pointer' }}
          >
            <rect x={i * slot} y={0} width={slot} height={H} fill="transparent" />
            {p.value === null ? (
              <rect x={x(i)} y={base - 3} width={bw} height={3} rx={1.5} fill="var(--line)" />
            ) : (
              <rect
                x={x(i)}
                y={base - h}
                width={bw}
                height={h}
                rx={3}
                fill={spec.fill}
                opacity={p.partial ? 0.4 : pick === null || pick === i ? 1 : 0.55}
              />
            )}
            {p.hard && <circle cx={x(i) + bw / 2} cy={base + 8} r={3} fill="var(--salt)" />}
            {(i === 0 || i === Math.floor(series.length / 2) || i === series.length - 1) && (
              <text
                // Nhãn đầu bám trái, nhãn cuối bám phải: canh giữa thì "tuần này" lòi ra mép.
                x={i === 0 ? x(i) : i === series.length - 1 ? x(i) + bw : x(i) + bw / 2}
                y={H - 4}
                textAnchor={i === 0 ? 'start' : i === series.length - 1 ? 'end' : 'middle'}
                fontSize={10.5}
                fill="var(--fg-dim)"
              >
                {i === series.length - 1 ? t('time.thisWeekLower') : dm(p.week)}
              </text>
            )}
          </g>
        );
      })}
      {trend !== null && vach(trend.beforeWeeks, trend.before, true)}
      {trend !== null && vach(trend.nowWeeks, trend.now, false)}
    </svg>
  );
}
