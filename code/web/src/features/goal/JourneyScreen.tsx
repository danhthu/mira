import { Link } from 'react-router-dom';
import type { Goal, GoalTier } from '@mira/contract';
import { store } from '../../lib/store';
import { useAsync } from '../../lib/useAsync';
import { today, weekStartOf } from '../../lib/date';
import { AREA, areaOf } from '../../lib/goalArea';
import { minutes as fmtMinutes } from '../../lib/format';
import { softly } from '../../lib/netIssue';
import { locale, t } from '../../i18n';
import { areaLabel, tierLabel } from './labels';

/** "2026-11-29" → "29/11/2026" (vi, id) · "11/29/2026" (en). */
function ngay(d: string): string {
  return new Date(`${d.slice(0, 10)}T00:00:00Z`).toLocaleDateString(locale(), {
    timeZone: 'UTC',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/**
 * Trang Con đường mục tiêu (29/11/2026, theo ảnh mẫu thứ hai Founder gửi): bốn chặng
 * trong một thẻ. Tên cũ "Hành trình của tôi" đổi ngày 28/11/2026 vì trùng với tab cuối;
 * bốn chặng đổi từ tiếng Anh sang tiếng Việt cùng ngày.
 *
 *   01 Tầm nhìn — cuộc đời tôi muốn sống: sáu mảng, mấy mảng đã có mục tiêu.
 *   02 Mục tiêu — điều tôi muốn đạt được: mục tiêu theo tầng.
 *   03 Lộ trình — con đường tôi sẽ đi: các mốc, nằm ngay dưới thẻ.
 *   04 Tiến độ  — tôi đang đi đến đâu: thói quen tuần này, và màn Chỉ số.
 *
 * Dòng mô tả của mỗi chặng là số thật của người dùng, không phải câu giới thiệu: trang
 * này phải trả lời được "tôi đang ở đâu" chứ không chỉ kể app có những gì.
 */
export function JourneyScreen() {
  const week = weekStartOf(today());
  const state = useAsync(async () => {
    const [all, habits] = await Promise.all([
      store.listGoals(undefined, true),
      store.habitWeek(week).catch(softly([])),
    ]);
    return { all, habits };
  }, [week]);
  const all = state.data?.all ?? [];
  const habits = state.data?.habits ?? [];
  const chay = all.filter((g) => g.endedOn === null);
  const xong = all.length - chay.length;
  const mang = new Set(chay.map(areaOf).filter((a) => a !== null)).size;
  const demTang = (t: GoalTier): number => chay.filter((g) => g.tier === t).length;
  const datTQ = habits.filter((w) => w.done >= w.habit.targetPerWeek).length;
  const duong = [...all].sort((a, b) => b.startedOn.localeCompare(a.startedOn));
  const tai = state.data === undefined;

  const chang: readonly {
    readonly so: string;
    readonly ten: string;
    readonly tieuDe: string;
    readonly chip: string;
    readonly mau: string;
    readonly mo: string;
    readonly to: string;
  }[] = [
    {
      so: '01',
      ten: t('goal.visionName'),
      tieuDe: t('goal.visionTitle'),
      chip: t('goal.chipExplore'),
      mau: 'experience',
      mo: tai ? '…' : t('goal.visionDesc', { n: mang }),
      to: '/muc-tieu',
    },
    {
      so: '02',
      ten: t('goal.goalsName'),
      tieuDe: t('goal.goalsTitle'),
      chip: t('goal.chipByTier'),
      mau: 'finance',
      mo: tai
        ? '…'
        : chay.length === 0
          ? t('goal.noGoalsDot')
          : t('goal.goalsDesc', {
              n: chay.length,
              long: demTang('long'),
              quarter: demTang('quarter'),
              rhythm: demTang('rhythm'),
            }),
      to: '/muc-tieu',
    },
    {
      so: '03',
      ten: t('goal.roadName'),
      tieuDe: t('goal.roadTitle'),
      chip: t('goal.chipMilestones'),
      mau: 'family',
      mo: tai ? '…' : t('goal.roadDesc', { active: chay.length, done: xong }),
      to: '#con-duong',
    },
    {
      so: '04',
      ten: t('goal.progressName'),
      tieuDe: t('goal.progressTitle'),
      chip: t('goal.chipTrack'),
      mau: 'health',
      mo: tai
        ? '…'
        : habits.length === 0
          ? t('goal.progressNoHabits')
          : t('goal.progressDesc', { done: datTQ, n: habits.length }),
      to: '/chi-so',
    },
  ];

  return (
    <div className="screen-body">
      <Link to="/muc-tieu" className="sm">
        {t('goal.backGoals')}
      </Link>
      <div className="title">{t('goal.goalPath')}</div>

      <div className="card ht-chang">
        {chang.map((c) => {
          const noiDung = (
            <>
              <div className="ht-chang__dau">
                <b>
                  {c.so} · {c.ten}
                </b>
                <span
                  className="ht-chang__chip"
                  style={{
                    background: `var(--area-${c.mau}-soft)`,
                    color: `var(--area-${c.mau}-ink)`,
                  }}
                >
                  {c.chip}
                </span>
              </div>
              <div className="ht-chang__ten">{c.tieuDe}</div>
              <div className="ht-chang__mo">{c.mo}</div>
            </>
          );
          return c.to.startsWith('#') ? (
            <a key={c.so} href={c.to} className="ht-chang__dong">
              {noiDung}
            </a>
          ) : (
            <Link key={c.so} to={c.to} className="ht-chang__dong">
              {noiDung}
            </Link>
          );
        })}
      </div>

      <div className="label" id="con-duong" style={{ marginTop: 18 }}>
        {t('goal.pathWalked')}
      </div>
      <div className="card">
        {duong.length === 0 ? (
          <p className="empty">{t('goal.pathEmpty')}</p>
        ) : (
          <ol className="ht-duong">
            {duong.map((g) => (
              <Moc key={g.id} goal={g} />
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

function Moc({ goal }: { readonly goal: Goal }) {
  const a = areaOf(goal);
  const ink = a === null ? 'var(--fg-dim)' : AREA[a].ink;
  const trangThai =
    goal.endedOn === null
      ? goal.expiresOn === null
        ? t('goal.statusActive')
        : t('goal.statusActiveUntil', { date: ngay(goal.expiresOn) })
      : t('goal.statusDone', { date: ngay(goal.endedOn) });
  return (
    <li className={`ht-moc${goal.endedOn === null ? '' : ' ht-moc--xong'}`}>
      <span className="ht-moc__cham" style={{ background: ink }} aria-hidden="true" />
      <div className="ht-moc__giua">
        <b>{goal.title}</b>
        <span className="sm">
          {a === null ? t('goal.unsorted') : areaLabel(a)} · {tierLabel(goal.tier)} ·{' '}
          {t('goal.perWeekX', { x: fmtMinutes(goal.weeklyMinutes) })}
        </span>
        <span className="sm">
          {t('goal.since', { date: ngay(goal.startedOn), status: trangThai })}
        </span>
      </div>
    </li>
  );
}
