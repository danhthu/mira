import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { JourneyNav } from '../../ui/JourneyNav';
import { GOAL_TIER_CAP, type Goal, type GoalArea, type GoalTier } from '@mira/contract';
import { store } from '../../lib/store';
import { track } from '../../lib/track';
import { useAsync } from '../../lib/useAsync';
import { addDays, today, weekStartOf } from '../../lib/date';
import { weekStarts, weeklySeries } from '../../lib/weekly';
import { anchorWeek, investedPerWeek, reclaim } from '../../lib/reclaim';
import { AREA, GOAL_AREAS, areaOf, guessArea } from '../../lib/goalArea';
import { ReclaimCard } from './ReclaimCard';
import { JourneyHeader } from './JourneyHeader';
import { AreaGrid } from './AreaGrid';
import { minutes as fmtMinutes } from '../../lib/format';
import { Sheet } from '../../ui/Sheet';
import { AddButton } from '../../ui/AddButton';
import { RowActions } from '../../ui/RowActions';
import { softly } from '../../lib/netIssue';
import { t } from '../../i18n';
import { areaLabel, tierLabel } from './labels';

const TIER_ORDER: readonly GoalTier[] = ['long', 'quarter', 'rhythm'];

/**
 * Màn Mục tiêu. Ba quyết định của bản chốt nằm cả ở đây:
 *   - Mục tiêu nói bằng thứ muốn thêm, nên ô nhập gợi ý theo lối đó.
 *   - Khai nguồn từng mục tiêu một, ngay lúc tạo — không gộp thành một màn tổng.
 *   - Bỏ bớt luôn có bước hai: giờ vừa giải phóng chuyển sang mục tiêu nào.
 *
 * 29/11/2026, theo ý Founder: tiêu đề nhường chỗ cho dải Hành trình (mở trang Hành trình),
 * và danh sách chia theo MẢNG ĐỜI thay cho ba viên tầng. Tầng không mất: nó là chữ đầu
 * dòng phụ của từng mục tiêu, và vẫn là thứ chọn khi tạo — trần của tầng vẫn canh ở đó.
 */
export function GoalScreen() {
  const week = weekStartOf(today());
  // Hai phần của cùng một màn: mục tiêu là cái đích, thói quen là bước hằng tuần đi tới
  // nó. Nằm trên URL để thẻ Trang chủ mở thẳng vào phần Thói quen.
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const xem: 'goal' | 'habit' = params.get('xem') === 'thoi-quen' ? 'habit' : 'goal';
  // Lọc theo mảng: trang Hành trình mở vào đây bằng ?nhom=health.
  const nhomRaw = params.get('nhom');
  const nhom = (GOAL_AREAS as readonly string[]).includes(nhomRaw ?? '')
    ? (nhomRaw as GoalArea)
    : null;

  const state = useAsync(async () => {
    // Mười sáu tuần: đủ bốn tuần trước mốc cho mục tiêu đặt từ ba tháng trước.
    const tu = addDays(week, -105);
    const den = addDays(week, 6);
    const [budget, habits, all, entries, moments, money] = await Promise.all([
      store.goalBudget(week),
      store.habitWeek(week),
      store.listGoals(),
      store.listTimeEntries(tu, den).catch(softly([])),
      store.listMoments(tu, den).catch(softly([])),
      store.listMoneyEntries(tu, den).catch(softly([])),
    ]);
    return { budget, habits, all, entries, moments, money };
  }, [week]);

  const [tier, setTier] = useState<GoalTier>('quarter');
  const [area, setArea] = useState<GoalArea | null>(null);
  const [title, setTitle] = useState('');
  const [hours, setHours] = useState('2');
  const [error, setError] = useState<string | null>(null);
  const [ending, setEnding] = useState<Goal | null>(null);
  const [sua, setSua] = useState<Goal | null>(null);
  // Thẻ "Thêm mục tiêu" chuyển vào khay sau nút cộng, giống màn Tài chính và Thời gian.
  const [sheetOpen, setMoKhay] = useState(false);

  const all = state.data?.all ?? null;
  const demTang = (t: GoalTier): number => (all ?? []).filter((g) => g.tier === t).length;
  const budget = state.data?.budget ?? null;
  const cap = GOAL_TIER_CAP[tier];
  const full = demTang(tier) >= cap;

  // Chia theo mảng, theo thứ tự sáu mảng cố định; "Chưa xếp mảng" cuối cùng. Trong một
  // mảng: dài hạn trước, rồi quý, rồi nhịp tuần.
  const nhomList: { readonly key: GoalArea | null; readonly goals: Goal[] }[] = [];
  for (const k of [...GOAL_AREAS, null] as const) {
    if (nhom !== null && k !== nhom) continue;
    const gs = (all ?? [])
      .filter((g) => areaOf(g) === k)
      .sort((a, b) => TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier));
    if (gs.length > 0) nhomList.push({ key: k, goals: gs });
  }

  // Lãng phí → Mục tiêu: mốc là tuần mục tiêu lấy giờ từ lãng phí sớm nhất bắt đầu.
  const moc =
    all === null
      ? null
      : anchorWeek(
          all.filter((g) => g.sourceBucket === 'waste').map((g) => g.startedOn),
          weekStartOf,
        );
  const giu = (() => {
    if (moc === null || state.data === null || state.data === undefined) return null;
    const ws = weekStarts(week, 16);
    const { entries, moments, money } = state.data;
    return {
      time: reclaim(weeklySeries('waste', ws, week, entries, moments), moc, true),
      money: reclaim(weeklySeries('wastedMoney', ws, week, entries, moments, money), moc, false),
      invested: investedPerWeek(money, moc, week),
    };
  })();

  function moKhay(): void {
    // Đang lọc một mảng thì mục tiêu mới mặc định thuộc mảng đó.
    setArea(nhom);
    // Tầng đầu tiên còn chỗ, ưu tiên Quý như trước.
    const con = (['quarter', 'rhythm', 'long'] as const).find((t) => demTang(t) < GOAL_TIER_CAP[t]);
    if (con !== undefined) setTier(con);
    setMoKhay(true);
  }

  async function create(): Promise<void> {
    const weeklyMinutes = Math.round(Number(hours.replace(',', '.')) * 60);
    if (title.trim() === '' || !Number.isInteger(weeklyMinutes) || weeklyMinutes <= 0) return;
    try {
      await store.createGoal({ tier, title, weeklyMinutes, area });
      // `tier` và `area` là hằng trong mã (bậc và vùng đời), không phải chữ người dùng gõ.
      // `title` thì tuyệt đối không gửi.
      track('goal_saved', { kind: tier, what: area ?? 'none' });
      setTitle('');
      setError(null);
      setMoKhay(false);
      state.reload();
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : t('goal.createFailed'));
    }
  }

  async function end(goal: Goal, handOverTo: string | null): Promise<void> {
    await store.endGoal(goal.id, { handOverTo });
    setEnding(null);
    state.reload();
  }

  const doan = title.trim() === '' ? null : guessArea(title);

  // Đường cũ ?xem=thoi-quen (thẻ Trang chủ, link đã lưu) đi sang màn Thói quen riêng.
  if (xem === 'habit') return <Navigate to="/thoi-quen" replace />;

  return (
    <div className="screen-body">
      <JourneyNav here="/muc-tieu" />
      <JourneyHeader goals={all} habits={state.data?.habits.length ?? 0} />

      {xem === 'goal' && (
        <>
          {/* Vào thẳng lưới sáu mảng (29/11/2026, theo ảnh mẫu Founder gửi). Chạm một mảng
              thì danh sách bên dưới chỉ còn mảng đó. */}
          <AreaGrid
            goals={all}
            selected={nhom}
            onSelect={(a) => setParams(a === null ? {} : { nhom: a }, { replace: true })}
          />

          {all !== null && nhomList.length === 0 && (
            <p className="empty">
              {nhom === null
                ? t('goal.emptyAll')
                : t('goal.emptyArea', { area: areaLabel(nhom).toLowerCase() })}
            </p>
          )}

          {nhomList.map(({ key, goals }) => (
            <section key={key ?? 'khac'}>
              <div className="label">
                {key === null ? t('goal.unsorted') : areaLabel(key)} ·{' '}
                <span className="label__so">{goals.length}</span>
              </div>
              {goals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  ink={key === null ? 'var(--fg-dim)' : AREA[key].ink}
                  others={(all ?? []).filter((o) => o.id !== goal.id)}
                  habits={(state.data?.habits ?? []).filter((w) => w.habit.goalId === goal.id)}
                  ending={ending?.id === goal.id}
                  editing={sua?.id === goal.id}
                  onOpenHabits={() => navigate('/thoi-quen')}
                  onEnd={() => setEnding(goal)}
                  onHandOver={(to) => void end(goal, to)}
                  onEdit={() => setSua(sua?.id === goal.id ? null : goal)}
                  onDelete={async () => {
                    await store.deleteGoal(goal.id);
                    state.reload();
                  }}
                  onEdited={() => {
                    setSua(null);
                    state.reload();
                  }}
                />
              ))}
            </section>
          ))}

          <AddButton label={t('goal.addGoal')} onPress={moKhay} />

          {/* Thay hai thẻ "Nguyên liệu lấy từ đâu" / "Không đủ nguyên liệu" (27/11/2026): thẻ cũ
          lấy giờ lãng phí đã ghi làm nguồn, nên càng lãng phí càng "đủ". Xem lib/reclaim.ts. */}
          {giu !== null && nhom === null && (
            <ReclaimCard
              time={giu.time}
              money={giu.money}
              neededMinutes={budget?.neededMinutes ?? 0}
              investedWeekly={giu.invested}
            />
          )}

          <Link to="/chi-so" className="sm">
            {t('goal.seeAllMetrics')}
          </Link>

          <Sheet open={sheetOpen} headline={t('goal.addGoal')} onClose={() => setMoKhay(false)}>
            <input
              id="goal-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t('goal.titlePlaceholder')}
              style={{
                marginTop: 10,
                width: '100%',
                background: 'var(--screen)',
                border: '1.5px solid #d7dfe9',
                borderRadius: 12,
                padding: '10px 12px',
                fontSize: 'var(--fs-lg)',
              }}
            />

            <div className="sm" style={{ marginTop: 12 }}>
              {t('goal.areaLabel')}
              {area === null && doan !== null
                ? ` · ${t('goal.miraGuess', { area: areaLabel(doan) })}`
                : ''}
            </div>
            <AreaPicker value={area} onChange={setArea} />

            <div className="sm" style={{ marginTop: 12 }}>
              {t('goal.tierLabel')}
            </div>
            <div className="pills">
              {TIER_ORDER.map((t) => (
                <button key={t} type="button" aria-pressed={tier === t} onClick={() => setTier(t)}>
                  {tierLabel(t)}
                  {all !== null && (
                    <span className="pill-dem">
                      {' '}
                      {demTang(t)}/{GOAL_TIER_CAP[t]}
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="row" style={{ marginTop: 10 }}>
              <input
                id="goal-hours"
                value={hours}
                onChange={(event) => setHours(event.target.value)}
                inputMode="decimal"
                disabled={full}
                style={{
                  width: 90,
                  background: 'var(--screen)',
                  border: '1.5px solid #d7dfe9',
                  borderRadius: 12,
                  padding: '10px 12px',
                  fontSize: 'var(--fs-lg)',
                }}
              />
              <span className="sm">{t('goal.hoursFromWaste')}</span>
            </div>
            <button
              type="button"
              onClick={() => void create()}
              disabled={full}
              style={{
                marginTop: 12,
                width: '100%',
                background: full ? '#d8dce3' : 'var(--navy)',
                color: full ? 'var(--fg-dim)' : '#fff',
                borderRadius: 12,
                padding: '11px 15px',
                fontWeight: 600,
              }}
            >
              {full
                ? t('goal.tierFull', { tier: tierLabel(tier).toLowerCase() })
                : t('goal.createGoal')}
            </button>
            {full && (
              <p className="empty" style={{ marginTop: 10 }}>
                {t('goal.capNote', { cap })}
              </p>
            )}
            {error !== null && (
              <p className="empty" style={{ marginTop: 10, color: 'var(--amber)' }}>
                {error}
              </p>
            )}
          </Sheet>
        </>
      )}
    </div>
  );
}

/** Sáu viên mảng. Chạm viên đang chọn thì bỏ chọn (để Mira đoán). */
function AreaPicker({
  value,
  onChange,
}: {
  readonly value: GoalArea | null;
  readonly onChange: (a: GoalArea | null) => void;
}) {
  return (
    <div className="pills pills--wrap">
      {GOAL_AREAS.map((a) => (
        <button
          key={a}
          type="button"
          aria-pressed={value === a}
          onClick={() => onChange(value === a ? null : a)}
        >
          {areaLabel(a)}
        </button>
      ))}
    </div>
  );
}

function GoalCard({
  goal,
  ink,
  others,
  habits,
  ending,
  editing,
  onOpenHabits,
  onEnd,
  onHandOver,
  onEdit,
  onDelete,
  onEdited,
}: {
  readonly goal: Goal;
  readonly ink: string;
  readonly others: readonly Goal[];
  readonly habits: Awaited<ReturnType<typeof store.habitWeek>>;
  readonly ending: boolean;
  readonly editing: boolean;
  readonly onOpenHabits: () => void;
  readonly onEnd: () => void;
  readonly onHandOver: (to: string | null) => void;
  readonly onEdit: () => void;
  readonly onDelete: () => Promise<void>;
  readonly onEdited: () => void;
}) {
  return (
    <div className="card" style={{ padding: '14px 18px' }}>
      <div className="row">
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 600 }}>{goal.title}</div>
          <div className="sm">
            {t('goal.goalLine', {
              tier: tierLabel(goal.tier),
              time: fmtMinutes(goal.weeklyMinutes),
            })}
            {goal.expiresOn === null ? '' : ` · ${t('goal.expires', { date: goal.expiresOn })}`}
          </div>
          <GoalHabits habits={habits} onOpen={onOpenHabits} />
        </div>
        <span
          style={{
            width: 11,
            height: 11,
            borderRadius: '50%',
            background: ink,
            flex: 'none',
          }}
        />
      </div>

      {/* BA việc, không phải một.
          Sửa      — gõ nhầm tên, đổi số giờ mỗi tuần, hoặc đổi mảng.
          Xoá      — "tôi gõ nhầm, nó chưa từng là mục tiêu của tôi".
          Kết thúc — "tôi đã theo đuổi nó, giờ thôi", và có bước hai hỏi số giờ
                     vừa giải phóng chuyển sang đâu.
        Gộp xoá với kết thúc thì một dòng gõ nhầm nằm vĩnh viễn trong lịch sử
        như một lần bỏ cuộc không có thật. */}
      {ending ? (
        <div style={{ marginTop: 12 }}>
          <div className="sm" style={{ marginBottom: 8 }}>
            {t('goal.handOverQ')}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {others.map((other) => (
              <button
                key={other.id}
                type="button"
                onClick={() => onHandOver(other.id)}
                style={{
                  textAlign: 'left',
                  border: '1.5px solid #e2e8f0',
                  borderRadius: 12,
                  padding: '10px 12px',
                }}
              >
                {other.title}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onHandOver(null)}
              style={{
                textAlign: 'left',
                border: '1.5px solid #e2e8f0',
                borderRadius: 12,
                padding: '10px 12px',
                color: 'var(--fg-dim)',
              }}
            >
              {t('goal.handOverSelf')}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="row-foot" style={{ marginTop: 10 }}>
            <button
              type="button"
              onClick={onEnd}
              style={{ fontSize: 'var(--fs-md)', color: 'var(--fg-dim)' }}
            >
              {t('goal.endGoal')}
            </button>
            <RowActions
              onEdit={onEdit}
              editing={editing}
              onDelete={onDelete}
              question={t('goal.deleteQ', { title: goal.title })}
            />
          </div>

          {editing && <EditGoal goal={goal} onDone={onEdited} />}
        </>
      )}
    </div>
  );
}

/** Dưới mỗi mục tiêu: thói quen phục vụ nó, tuần này đã mấy lần. Chạm để sang phần Thói quen. */
function GoalHabits({
  habits,
  onOpen,
}: {
  readonly habits: Awaited<ReturnType<typeof store.habitWeek>>;
  readonly onOpen: () => void;
}) {
  if (habits.length === 0) return null;
  return (
    <button type="button" className="sm thoiquen__duoi" onClick={onOpen}>
      {habits.map((w) => `${w.habit.title} ${w.done}/${w.habit.targetPerWeek}`).join(' · ')}
    </button>
  );
}

/**
 * Sửa một mục tiêu đang chạy: tên, số giờ mỗi tuần, và mảng (đổi mảng không đụng trần).
 *
 * Không sửa được tầng. Đổi tầng là đổi trần đang áp cho mục tiêu, và kéo một cái sang
 * tầng khác có thể làm tầng ấy vượt trần — mà chính cái trần mới chữa được bệnh đặt quá
 * nhiều. Muốn đổi tầng thì kết thúc cái cũ, tạo cái mới: đi qua đúng cửa kiểm trần.
 */
function EditGoal({ goal, onDone }: { readonly goal: Goal; readonly onDone: () => void }) {
  const [title, setTitle] = useState(goal.title);
  const [hours, setHours] = useState((goal.weeklyMinutes / 60).toFixed(2).replace(/\.?0+$/, ''));
  const [busy, setDangChay] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);

  const phut = Math.round(Number(hours.replace(',', '.')) * 60);
  const hopLe = title.trim() !== '' && Number.isInteger(phut) && phut > 0;
  const [area, setArea] = useState<GoalArea | null>(goal.area);
  const changed = title.trim() !== goal.title || phut !== goal.weeklyMinutes || area !== goal.area;

  async function save(): Promise<void> {
    setDangChay(true);
    setLoi(null);
    try {
      await store.updateGoal(goal.id, {
        title: title.trim(),
        weeklyMinutes: phut,
        area,
      });
      onDone();
    } catch (cause: unknown) {
      setLoi(cause instanceof Error ? cause.message : t('common.saveFailed'));
      setDangChay(false);
    }
  }

  return (
    <div className="edit">
      <input
        className="edit__text"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder={t('goal.titlePlaceholder')}
        aria-label={t('goal.goalNameAria')}
      />
      <AreaPicker value={area} onChange={setArea} />
      <div className="edit__row" style={{ marginTop: 10 }}>
        <input
          value={hours}
          onChange={(event) => setHours(event.target.value)}
          inputMode="decimal"
          aria-label={t('goal.hoursPerWeekAria')}
        />
        <span className="sm">{t('goal.hoursPerWeek')}</span>
        <button
          type="button"
          className="edit__save"
          disabled={!hopLe || busy || !changed}
          onClick={() => void save()}
        >
          {busy ? t('common.saving') : t('common.save')}
        </button>
      </div>
      {loi !== null && (
        <p className="empty" style={{ color: 'var(--amber)', marginTop: 8 }}>
          {loi}
        </p>
      )}
    </div>
  );
}
