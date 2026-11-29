import { Link } from 'react-router-dom';
import { store } from '../../lib/store';
import { useAsync } from '../../lib/useAsync';
import { addDays, today, weekStartOf } from '../../lib/date';
import { weekStarts } from '../../lib/weekly';
import { WeeklyCard } from './WeeklyCard';
import { softly } from '../../lib/netIssue';
import { t } from '../../i18n';

/**
 * "Xem tất cả" của thẻ Tổng quan tuần này: mười hai tuần, cột chồng bốn nhóm. Thẻ này
 * từng nằm thẳng trên màn Thời gian; 28/11/2026 dời vào đây theo bản thiết kế mới.
 */
export function WeeksScreen() {
  const week = weekStartOf(today());
  const state = useAsync(async () => {
    const tu = addDays(week, -77);
    const den = addDays(week, 6);
    const [entries, moments] = await Promise.all([
      store.listTimeEntries(tu, den),
      store.listMoments(tu, den).catch(softly([])),
    ]);
    return { entries, moments };
  }, [week]);

  return (
    <div className="screen-body">
      <Link to="/thoi-gian" className="sm">
        ‹ {t('common.tabTime')}
      </Link>
      <div className="title">{t('time.weekByWeek')}</div>
      {state.data !== null && state.data !== undefined && (
        <WeeklyCard
          weeks={weekStarts(week)}
          currentWeek={week}
          entries={state.data.entries}
          moments={state.data.moments}
        />
      )}
    </div>
  );
}
