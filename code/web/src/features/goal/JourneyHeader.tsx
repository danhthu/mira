import type { Goal } from '@mira/contract';
import { Link } from 'react-router-dom';
import { areaOf } from '../../lib/goalArea';
import { Icon } from '../../ui/Icon';

/**
 * Dải đầu màn Mục tiêu (29/11/2026, theo ý Founder): thay cho tiêu đề, cùng khuôn hai
 * dòng với dải "Tổng quan tài chính" bên Tài chính. Dòng hai là ba con số in đậm: mấy
 * mảng đời đã có mục tiêu, mấy mục tiêu, mấy thói quen. Bên phải là số giờ mỗi tuần các
 * mục tiêu đang đòi. Cả dải là một nút, mở trang Hành trình.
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
        <b className="cm__ten">Hành trình của tôi</b>
        <span className="cm__chu">
          {goals === null ? (
            '…'
          ) : ds.length === 0 ? (
            'Chưa có mục tiêu nào'
          ) : (
            <>
              <b>{mang}/6</b> mảng · <b>{ds.length}</b> mục tiêu · <b>{habits}</b> thói quen
            </>
          )}
        </span>
      </div>
      <b className="cm__so">
        {goals === null ? '—' : `${gio}h`}
        <small>mỗi tuần</small>
      </b>
    </Link>
  );
}
