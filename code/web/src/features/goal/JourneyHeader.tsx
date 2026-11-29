import type { Goal } from '@mira/contract';
import { Link } from 'react-router-dom';
import { areaOf } from '../../lib/goalArea';
import { Icon } from '../../ui/Icon';
import { t } from '../../i18n';

/**
 * Dải đầu màn Mục tiêu (29/11/2026, theo ý Founder): thay cho tiêu đề, cùng khuôn hai
 * dòng với dải "Tổng quan tài chính" bên Tài chính. Dòng hai là ba con số in đậm: mấy
 * mảng đời đã có mục tiêu, mấy mục tiêu, mấy thói quen. Bên phải là số giờ mỗi tuần các
 * mục tiêu đang đòi. Cả dải là một nút, mở trang Con đường mục tiêu
 * (tên cũ "Hành trình của tôi", đổi 28/11/2026 vì trùng với tab cuối).
 */
export function JourneyHeader({
  goals,
  habits,
}: {
  /** Mục tiêu đang chạy. null = chưa tải xong. */
  readonly goals: readonly Goal[] | null;
  readonly habits: number;
}) {
  const ds = goals ?? [];
  const mang = new Set(ds.map(areaOf).filter((a) => a !== null)).size;
  const gio = Math.round(ds.reduce((s, g) => s + g.weeklyMinutes, 0) / 60);

  return (
    <Link to="/muc-tieu/hanh-trinh" className="cm cm--link cm--hanhtrinh">
      <span className="cm__icon" aria-hidden="true">
        <Icon name="target" size={16} />
      </span>
      <div className="cm__giua">
        <b className="cm__ten">{t('goal.goalPath')}</b>
        <span className="cm__chu">
          {goals === null ? (
            '…'
          ) : ds.length === 0 ? (
            t('goal.noGoals')
          ) : (
            <>
              <b>{mang}/6</b> {t('goal.areasWord', { n: 6 })} · <b>{ds.length}</b>{' '}
              {t('goal.goalsWord', { n: ds.length })} · <b>{habits}</b>{' '}
              {t('goal.habitsWord', { n: habits })}
            </>
          )}
        </span>
      </div>
      <b className="cm__so">
        {goals === null ? '—' : t('goal.hoursShort', { n: gio })}
        <small>{t('goal.perWeek')}</small>
      </b>
    </Link>
  );
}
