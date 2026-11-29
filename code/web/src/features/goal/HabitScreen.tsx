import { store } from '../../lib/store';
import { useAsync } from '../../lib/useAsync';
import { addDays, today, weekStartOf } from '../../lib/date';
import { weekStarts } from '../../lib/weekly';
import { habitSeries } from '../../lib/habits';
import { softly } from '../../lib/netIssue';
import { JourneyNav } from '../../ui/JourneyNav';
import { HabitSection } from './HabitSection';
import { HabitHistoryCard } from './HabitHistoryCard';
import { t } from '../../i18n';

/**
 * Thói quen trong tab Hành trình (28/11/2026, theo ý Founder: "Hành trình có Hũ, Thói
 * quen, Chỉ số").
 *
 * KẾ THỪA: không viết lại gì. Hai thẻ `HabitHistoryCard` và `HabitSection` là đúng hai
 * thẻ của phần Thói quen bên màn Mục tiêu (`GoalScreen`, `?xem=thoi-quen`), cách tải số
 * cũng chép từ đó. Phần bên Mục tiêu vẫn giữ nguyên; màn này là thêm một đường vào.
 */
export function HabitScreen() {
  const week = weekStartOf(today());

  const state = useAsync(async () => {
    const tu = addDays(week, -105);
    const den = addDays(week, 6);
    const ws = weekStarts(week, 12).filter((w) => w !== week);
    const [habits, goals, moments, rs] = await Promise.all([
      store.habitWeek(week),
      store.listGoals(),
      store.listMoments(tu, den).catch(softly([])),
      Promise.all(ws.map((w) => store.habitWeek(w).catch(softly([])))),
    ]);
    const habitWeeks = new Map<string, Awaited<ReturnType<typeof store.habitWeek>>>();
    ws.forEach((w, i) => habitWeeks.set(w, rs[i] ?? []));
    habitWeeks.set(week, habits);
    return { habits, goals, moments, habitWeeks };
  }, [week]);

  const d = state.data;
  return (
    <div className="screen-body">
      <JourneyNav here="/thoi-quen" />
      {state.loading && d === null && <p className="empty">{t('goal.loadingHabits')}</p>}
      {d !== null && d !== undefined && (
        <>
          {/* Chưa có thói quen nào thì biểu đồ chỉ là mười hai vạch trống: ẩn. */}
          {d.habits.length > 0 && (
            <HabitHistoryCard
              series={habitSeries(weekStarts(week, 12), d.habitWeeks, week, d.moments)}
            />
          )}
          <HabitSection
            weekStart={week}
            weeks={d.habits}
            goals={d.goals}
            onChanged={state.reload}
          />
        </>
      )}
    </div>
  );
}
