import type { Goal, GoalArea } from '@mira/contract';
import { AREA, GOAL_AREAS, areaOf } from '../../lib/goalArea';
import { Icon } from '../../ui/Icon';
import { t } from '../../i18n';
import { areaLabel, areaSub } from './labels';

/**
 * Lưới sáu mảng đời (29/11/2026, theo ảnh mẫu "My Life Journey" Founder gửi): mỗi mảng
 * một ô màu, đang có mấy mục tiêu. Mảng trống vẫn hiện — thấy mảng nào đang bỏ ngỏ là
 * việc chính của lưới này. Chạm một ô để chọn mảng; chạm lại để bỏ chọn.
 */
export function AreaGrid({
  goals,
  selected,
  onSelect,
}: {
  /** Mục tiêu đang chạy. null = chưa tải xong. */
  readonly goals: readonly Goal[] | null;
  readonly selected: GoalArea | null;
  readonly onSelect: (a: GoalArea | null) => void;
}) {
  return (
    <div className="ht-luoi">
      {GOAL_AREAS.map((a) => {
        const m = AREA[a];
        const n = (goals ?? []).filter((g) => areaOf(g) === a).length;
        return (
          <button
            key={a}
            type="button"
            className={`ht-o${selected === a ? ' ht-o--chon' : ''}`}
            aria-pressed={selected === a}
            onClick={() => onSelect(selected === a ? null : a)}
            style={{ background: m.soft, ['--ink' as string]: m.ink }}
          >
            <span className="ht-o__icon" aria-hidden="true">
              <Icon name={m.icon} size={20} />
            </span>
            <b className="ht-o__ten">{areaLabel(a)}</b>
            <span className="ht-o__phu">{areaSub(a)}</span>
            <span className={`ht-o__chip${n === 0 ? ' ht-o__chip--trong' : ''}`}>
              {goals === null ? '…' : n === 0 ? t('goal.noneYet') : t('goal.goalCount', { n })}
            </span>
          </button>
        );
      })}
    </div>
  );
}
