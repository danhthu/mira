import { useState } from 'react';
import { HABIT_CAP, type Goal, type HabitWeek } from '@mira/contract';
import { groupByGoal } from '../../lib/habits';
import { store } from '../../lib/store';
import { addDays, today, weekdayShort } from '../../lib/date';
import { t } from '../../i18n';

const WEEKDAY = [0, 1, 2, 3, 4, 5, 6].map(weekdayShort);

/**
 * Thói quen của tuần. Mira hỗ trợ thói quen nhưng đếm theo tuần, không theo chuỗi ngày:
 * bảy ô là bảy ngày của tuần này, hết tuần thì đếm lại từ đầu. Không có số chuỗi,
 * không có huy hiệu, và ngày chưa làm để trống chứ không bôi đỏ.
 */
export function HabitSection({
  weekStart,
  weeks,
  goals,
  onChanged,
}: {
  readonly weekStart: string;
  readonly weeks: readonly HabitWeek[];
  /** Mục tiêu đang chạy, để gắn thói quen vào. */
  readonly goals: readonly Goal[];
  readonly onChanged: () => void;
}) {
  const [title, setTitle] = useState('');
  const [goalId, setGoalId] = useState('');
  const [target, setTarget] = useState('4');
  const [error, setError] = useState<string | null>(null);
  const day = today();
  const full = weeks.length >= HABIT_CAP;

  async function create(): Promise<void> {
    const targetPerWeek = Number(target);
    if (title.trim() === '') return;
    try {
      await store.createHabit({ title, targetPerWeek, goalId: goalId === '' ? null : goalId });
      setTitle('');
      setError(null);
      onChanged();
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : t('goal.createHabitFailed'));
    }
  }

  async function toggle(habitId: string, date: string, done: boolean): Promise<void> {
    await store.checkHabit(habitId, date, done);
    onChanged();
  }

  async function link(habitId: string, id: string): Promise<void> {
    try {
      await store.setHabitGoal(habitId, id === '' ? null : id);
      setError(null);
      onChanged();
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : t('goal.linkFailed'));
    }
  }

  const tongXong = weeks.reduce((t, w) => t + w.done, 0);
  const tongDat = weeks.reduce((t, w) => t + w.habit.targetPerWeek, 0);

  return (
    <>
      <div className="row" style={{ marginTop: 6 }}>
        <div className="label">{t('goal.habitsThisWeek')}</div>
        {weeks.length > 0 && (
          <div className="sm">{t('goal.timesDone', { done: tongXong, target: tongDat })}</div>
        )}
      </div>

      {weeks.length === 0 ? (
        <p className="empty">{t('goal.habitsEmpty', { cap: HABIT_CAP })}</p>
      ) : (
        groupByGoal(weeks, goals).flatMap(({ goal, habits }) => [
          <div className="sm thoiquen__nhom" key={`nhom-${goal?.id ?? 'le'}`}>
            {goal === null ? t('goal.noGoal') : `→ ${goal.title}`}
          </div>,
          ...habits.map(({ habit, done, dates }) => (
            <div className="card" key={habit.id} style={{ padding: '14px 18px' }}>
              <div className="row">
                <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, minWidth: 0 }}>
                  {habit.title}
                </div>
                <div
                  style={{
                    fontWeight: 700,
                    color: done >= habit.targetPerWeek ? 'var(--green)' : 'var(--fg)',
                  }}
                >
                  {done}/{habit.targetPerWeek}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
                {WEEKDAY.map((label, index) => {
                  const date = addDays(weekStart, index);
                  const checked = dates.includes(date);
                  const future = date > day;
                  return (
                    <button
                      key={date}
                      type="button"
                      aria-pressed={checked}
                      aria-label={`${habit.title} ${label}`}
                      disabled={future}
                      onClick={() => void toggle(habit.id, date, !checked)}
                      style={{
                        flex: 1,
                        height: 38,
                        borderRadius: 10,
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 600,
                        background: checked ? 'var(--green)' : 'var(--screen)',
                        color: checked ? '#fff' : future ? 'var(--fg-faint)' : 'var(--fg-dim)',
                        border: `1px solid ${checked ? 'var(--green)' : 'var(--line)'}`,
                        opacity: future ? 0.5 : 1,
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div className="row" style={{ marginTop: 10 }}>
                <select
                  className="thoiquen__gan"
                  aria-label={t('goal.goalOfAria', { title: habit.title })}
                  value={
                    habit.goalId !== null && goals.some((g) => g.id === habit.goalId)
                      ? habit.goalId
                      : ''
                  }
                  onChange={(event) => void link(habit.id, event.target.value)}
                >
                  <option value="">{t('goal.noGoal')}</option>
                  {goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      → {g.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    void store.endHabit(habit.id).then(onChanged);
                  }}
                  style={{ fontSize: 'var(--fs-md)', color: 'var(--fg-dim)', flex: 'none' }}
                >
                  {t('goal.stop')}
                </button>
              </div>
            </div>
          )),
        ])
      )}

      <div className="card">
        <div className="label">{t('goal.addHabit')}</div>
        <input
          id="habit-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={t('goal.habitPlaceholder')}
          disabled={full}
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
        <div className="row" style={{ marginTop: 10 }}>
          <select
            id="habit-target"
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            disabled={full}
            style={{
              background: 'var(--screen)',
              border: '1.5px solid #d7dfe9',
              borderRadius: 12,
              padding: '10px 12px',
              fontSize: 'var(--fs-lg)',
            }}
          >
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <span className="sm">{t('goal.timesPerWeek')}</span>
        </div>
        {goals.length > 0 && (
          <select
            id="habit-goal"
            className="thoiquen__gan"
            value={goalId}
            onChange={(event) => setGoalId(event.target.value)}
            disabled={full}
            style={{ marginTop: 10, width: '100%' }}
          >
            <option value="">{t('goal.noGoal')}</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {t('goal.serves', { title: g.title })}
              </option>
            ))}
          </select>
        )}
        <div className="row" style={{ marginTop: 10 }}>
          <button
            type="button"
            onClick={() => void create()}
            disabled={full}
            style={{
              marginLeft: 'auto',
              background: full ? '#d8dce3' : 'var(--navy)',
              color: full ? 'var(--fg-dim)' : '#fff',
              borderRadius: 12,
              padding: '10px 18px',
              fontWeight: 600,
            }}
          >
            {t('common.add')}
          </button>
        </div>
        {full && (
          <p className="empty" style={{ marginTop: 10 }}>
            {t('goal.habitCap', { cap: HABIT_CAP })}
          </p>
        )}
        {error !== null && (
          <p className="empty" style={{ marginTop: 10, color: 'var(--amber)' }}>
            {error}
          </p>
        )}
      </div>

      <p className="empty">{t('goal.habitNote')}</p>
    </>
  );
}
