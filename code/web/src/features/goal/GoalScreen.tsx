import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { GOAL_TIER_CAP, type Goal, type GoalArea, type GoalTier } from '@mira/contract';
import { store } from '../../lib/store';
import { useAsync } from '../../lib/useAsync';
import { addDays, today, weekStartOf } from '../../lib/date';
import { weekStarts, weeklySeries } from '../../lib/weekly';
import { anchorWeek, investedPerWeek, reclaim } from '../../lib/reclaim';
import { AREA, GOAL_AREAS, areaOf, guessArea } from '../../lib/goalArea';
import { ReclaimCard } from './ReclaimCard';
import { JourneyHeader } from './JourneyHeader';
import { AreaGrid } from './AreaGrid';
import { minutes as fmtMinutes } from '../../lib/format';
import { HabitSection } from './HabitSection';
import { HabitHistoryCard } from './HabitHistoryCard';
import { habitSeries } from '../../lib/habits';
import { Sheet } from '../../ui/Sheet';
import { AddButton } from '../../ui/AddButton';
import { RowActions } from '../../ui/RowActions';

const TIER_LABEL: Record<GoalTier, string> = {
  long: 'Dài hạn',
  quarter: 'Quý',
  rhythm: 'Nhịp tuần',
};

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
      store.listTimeEntries(tu, den).catch(() => []),
      store.listMoments(tu, den).catch(() => []),
      store.listMoneyEntries(tu, den).catch(() => []),
    ]);
    // Mười hai tuần thói quen chỉ tải khi đang xem phần Thói quen: mười một lượt gọi nữa.
    const habitWeeks = new Map<string, Awaited<ReturnType<typeof store.habitWeek>>>();
    if (xem === 'habit') {
      const ws = weekStarts(week, 12).filter((w) => w !== week);
      const rs = await Promise.all(ws.map((w) => store.habitWeek(w).catch(() => [])));
      ws.forEach((w, i) => habitWeeks.set(w, rs[i] ?? []));
      habitWeeks.set(week, habits);
    }
    return { budget, habits, all, entries, moments, money, habitWeeks };
  }, [week, xem]);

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
      setTitle('');
      setError(null);
      setMoKhay(false);
      state.reload();
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'Không tạo được mục tiêu');
    }
  }

  async function end(goal: Goal, handOverTo: string | null): Promise<void> {
    await store.endGoal(goal.id, { handOverTo });
    setEnding(null);
    state.reload();
  }

  const doan = title.trim() === '' ? null : guessArea(title);

  return (
    <div className="screen-body">
      <JourneyHeader goals={all} habits={state.data?.habits.length ?? 0} />

      <div className="seg" role="tablist">
        {(
          [
            ['goal', 'Mục tiêu'],
            ['habit', 'Thói quen'],
          ] as const
        ).map(([v, ten]) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={xem === v}
            onClick={() => setParams(v === 'habit' ? { xem: 'thoi-quen' } : {}, { replace: true })}
          >
            {ten}
          </button>
        ))}
      </div>

      {xem === 'habit' && state.data !== null && state.data !== undefined && (
        <>
          {/* Chưa có thói quen nào thì biểu đồ chỉ là mười hai vạch trống: ẩn. */}
          {state.data.habits.length > 0 && (
            <HabitHistoryCard
              series={habitSeries(
                weekStarts(week, 12),
                state.data.habitWeeks,
                week,
                state.data.moments,
              )}
            />
          )}
          <HabitSection
            weekStart={week}
            weeks={state.data.habits}
            goals={all ?? []}
            onChanged={state.reload}
          />
        </>
      )}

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
                ? 'Chưa có mục tiêu nào. Ít thì thường đi được xa hơn.'
                : `Chưa có mục tiêu nào ở mảng ${AREA[nhom].label.toLowerCase()}.`}
            </p>
          )}

          {nhomList.map(({ key, goals }) => (
            <section key={key ?? 'khac'}>
              <div className="label">
                {key === null ? 'Chưa xếp mảng' : AREA[key].label} ·{' '}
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
                  onOpenHabits={() => setParams({ xem: 'thoi-quen' }, { replace: true })}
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

          <AddButton label="Thêm mục tiêu" onPress={moKhay} />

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
            Xem mọi chỉ số so với mục tiêu ›
          </Link>

          <Sheet open={sheetOpen} headline="Thêm mục tiêu" onClose={() => setMoKhay(false)}>
            <input
              id="goal-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Bạn muốn làm thêm điều gì?"
              style={{
                marginTop: 10,
                width: '100%',
                background: 'var(--screen)',
                border: '1.5px solid #d7dfe9',
                borderRadius: 12,
                padding: '10px 12px',
                fontSize: 16,
              }}
            />

            <div className="sm" style={{ marginTop: 12 }}>
              Mảng
              {area === null && doan !== null ? ` · Mira đoán: ${AREA[doan].label}` : ''}
            </div>
            <AreaPicker value={area} onChange={setArea} />

            <div className="sm" style={{ marginTop: 12 }}>
              Tầng
            </div>
            <div className="pills">
              {TIER_ORDER.map((t) => (
                <button key={t} type="button" aria-pressed={tier === t} onClick={() => setTier(t)}>
                  {TIER_LABEL[t]}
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
                  fontSize: 16,
                }}
              />
              <span className="sm">giờ mỗi tuần, lấy từ giờ lãng phí</span>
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
              {full ? `Tầng ${TIER_LABEL[tier].toLowerCase()} đã đầy` : 'Tạo mục tiêu'}
            </button>
            {full && (
              <p className="empty" style={{ marginTop: 10 }}>
                Tối đa {cap} mục tiêu ở tầng này. Bỏ bớt một cái đã. Mira không bán chỗ gỡ trần.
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
          {AREA[a].label}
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
          <div style={{ fontSize: 16, fontWeight: 600 }}>{goal.title}</div>
          <div className="sm">
            {TIER_LABEL[goal.tier]} · {fmtMinutes(goal.weeklyMinutes)} mỗi tuần
            {goal.expiresOn === null ? '' : ` · hết hạn ${goal.expiresOn}`}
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
            Số giờ này chuyển sang đâu?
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
              Trả lại cho mình, chưa định làm gì
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="row-foot" style={{ marginTop: 10 }}>
            <button type="button" onClick={onEnd} style={{ fontSize: 14, color: 'var(--fg-dim)' }}>
              Kết thúc mục tiêu này
            </button>
            <RowActions
              onEdit={onEdit}
              editing={editing}
              onDelete={onDelete}
              question={`Xoá hẳn “${goal.title}”?`}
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
      setLoi(cause instanceof Error ? cause.message : 'Không lưu được.');
      setDangChay(false);
    }
  }

  return (
    <div className="edit">
      <input
        className="edit__text"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Bạn muốn làm thêm điều gì?"
        aria-label="Tên mục tiêu"
      />
      <AreaPicker value={area} onChange={setArea} />
      <div className="edit__row" style={{ marginTop: 10 }}>
        <input
          value={hours}
          onChange={(event) => setHours(event.target.value)}
          inputMode="decimal"
          aria-label="Số giờ mỗi tuần"
        />
        <span className="sm">giờ mỗi tuần</span>
        <button
          type="button"
          className="edit__save"
          disabled={!hopLe || busy || !changed}
          onClick={() => void save()}
        >
          {busy ? 'Đang lưu…' : 'Lưu'}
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
