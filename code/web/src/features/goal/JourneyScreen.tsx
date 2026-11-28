import { Link } from 'react-router-dom';
import type { Goal, GoalTier } from '@mira/contract';
import { store } from '../../lib/store';
import { useAsync } from '../../lib/useAsync';
import { today, weekStartOf } from '../../lib/date';
import { AREA, areaOf } from '../../lib/goalArea';
import { minutes as fmtMinutes } from '../../lib/format';

const TIER_LABEL: Record<GoalTier, string> = {
  long: 'Dài hạn',
  quarter: 'Quý',
  rhythm: 'Nhịp tuần',
};

/** "2026-11-29" → "29/11/2026". */
function ngay(d: string): string {
  const [y, m, dd] = d.slice(0, 10).split('-');
  return `${dd}/${m}/${y}`;
}

/**
 * Trang Hành trình (29/11/2026, theo ảnh mẫu thứ hai Founder gửi): bốn chặng trong một thẻ.
 *
 *   01 My Vision   — cuộc đời tôi muốn sống: sáu mảng, mấy mảng đã có mục tiêu.
 *   02 My Goals    — điều tôi muốn đạt được: mục tiêu theo tầng.
 *   03 My Journey  — con đường tôi sẽ đi: các mốc, nằm ngay dưới thẻ.
 *   04 My Progress — tôi đang đi đến đâu: thói quen tuần này, và màn Chỉ số.
 *
 * Dòng mô tả của mỗi chặng là số thật của người dùng, không phải câu giới thiệu: trang
 * này phải trả lời được "tôi đang ở đâu" chứ không chỉ kể app có những gì.
 */
export function JourneyScreen() {
  const week = weekStartOf(today());
  const state = useAsync(async () => {
    const [all, habits] = await Promise.all([
      store.listGoals(undefined, true),
      store.habitWeek(week).catch(() => []),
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
      ten: 'My Vision',
      tieuDe: 'Cuộc đời tôi muốn sống',
      chip: 'Khám phá',
      mau: 'experience',
      mo: tai ? '…' : `${mang}/6 mảng đời đã có mục tiêu.`,
      to: '/muc-tieu',
    },
    {
      so: '02',
      ten: 'My Goals',
      tieuDe: 'Điều tôi muốn đạt được',
      chip: 'Mục tiêu',
      mau: 'finance',
      mo: tai
        ? '…'
        : chay.length === 0
          ? 'Chưa có mục tiêu nào.'
          : `${chay.length} mục tiêu: ${demTang('long')} dài hạn, ${demTang('quarter')} quý, ${demTang('rhythm')} nhịp tuần.`,
      to: '/muc-tieu',
    },
    {
      so: '03',
      ten: 'My Journey',
      tieuDe: 'Con đường tôi sẽ đi',
      chip: 'Hành trình',
      mau: 'family',
      mo: tai ? '…' : `${chay.length} đang đi, ${xong} đã xong. Các mốc ở ngay bên dưới.`,
      to: '#con-duong',
    },
    {
      so: '04',
      ten: 'My Progress',
      tieuDe: 'Tôi đang đi đến đâu?',
      chip: 'Theo dõi',
      mau: 'health',
      mo: tai
        ? '…'
        : habits.length === 0
          ? 'Chưa có thói quen nào. Xem chỉ số so với mục tiêu.'
          : `Tuần này ${datTQ}/${habits.length} thói quen đã đủ lần. Xem chỉ số.`,
      to: '/chi-so',
    },
  ];

  return (
    <div className="screen-body">
      <Link to="/muc-tieu" className="sm">
        ‹ Mục tiêu
      </Link>
      <div className="title">Hành trình của tôi</div>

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
        Con đường đã đi
      </div>
      <div className="card">
        {duong.length === 0 ? (
          <p className="empty">Chưa có mục tiêu nào. Bắt đầu từ một mảng ở màn Mục tiêu.</p>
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
        ? 'đang đi'
        : `đang đi · tới ${ngay(goal.expiresOn)}`
      : `xong ${ngay(goal.endedOn)}`;
  return (
    <li className={`ht-moc${goal.endedOn === null ? '' : ' ht-moc--xong'}`}>
      <span className="ht-moc__cham" style={{ background: ink }} aria-hidden="true" />
      <div className="ht-moc__giua">
        <b>{goal.title}</b>
        <span className="sm">
          {a === null ? 'Chưa xếp mảng' : AREA[a].label} · {TIER_LABEL[goal.tier]} ·{' '}
          {fmtMinutes(goal.weeklyMinutes)}/tuần
        </span>
        <span className="sm">
          Từ {ngay(goal.startedOn)} · {trangThai}
        </span>
      </div>
    </li>
  );
}
