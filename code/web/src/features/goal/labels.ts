import type { GoalArea, GoalTier } from '@mira/contract';
import { t } from '../../i18n';

/** Tên mảng theo ngôn ngữ đang dùng (khoá `goal.area_*`). */
export const areaLabel = (a: GoalArea): string => t(`goal.area_${a}`);

/** Dòng phụ của mảng (khoá `goal.areaSub_*`). */
export const areaSub = (a: GoalArea): string => t(`goal.areaSub_${a}`);

/** Tên tầng: Dài hạn / Quý / Nhịp tuần (khoá `goal.tier_*`). */
export const tierLabel = (tier: GoalTier): string => t(`goal.tier_${tier}`);
