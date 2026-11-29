import { MOMENT_TAGS, type Moment, type MomentKind, type MomentTag } from '@mira/contract';
import { t } from '../i18n';

/**
 * Ba loại hạt (29/11/2026): viên kẹo (ngày vui), hạt muối (ngày nặng), hạt giống (một
 * mong ước gieo cho tương lai). Kẹo và muối có loại con không bắt buộc; giống thì không.
 */
export const GRAIN_KINDS: readonly MomentKind[] = ['candy', 'salt', 'seed'];

export const GRAIN_LABEL: Record<MomentKind, string> = {
  candy: t('lib.grainCandy'),
  salt: t('lib.grainSalt'),
  seed: t('lib.grainSeed'),
};

export const GRAIN_COLOR: Record<MomentKind, string> = {
  candy: 'var(--joy)',
  // Hạt muối xanh xám nhạt có viền (30/11/2026, theo ý Founder).
  salt: 'var(--salt-grain)',
  seed: 'var(--seed)',
};

/** Viền của hạt: chỉ hạt muối có, vì nền nó nhạt. */
export const GRAIN_EDGE: Partial<Record<MomentKind, string>> = {
  candy: 'var(--joy-edge)',
  salt: 'var(--salt-edge)',
};

/**
 * Hình hạt (28/11/2026, theo ý Founder): cùng một cỡ, phân biệt bằng hình. Kẹo tròn, muối
 * vuông bo nhẹ, hạt giống hình giọt nước (đỉnh nhọn hướng lên).
 */
export const GRAIN_RADIUS: Record<MomentKind, string> = {
  candy: '50%',
  salt: '22%',
  // Một góc nhọn, ba góc tròn, xoay −45° là thành giọt nước đỉnh lên (xem grainDot).
  seed: '50% 0 50% 50%',
};

/** Kiểu cho chấm hạt dùng ở chú giải, danh sách: nền và viền trong (không đổi cỡ). */
export function grainDot(kind: MomentKind): {
  background: string;
  borderRadius: string;
  transform?: string;
  boxShadow?: string;
} {
  const edge = GRAIN_EDGE[kind];
  const base = {
    background: GRAIN_COLOR[kind],
    borderRadius: GRAIN_RADIUS[kind],
    ...(kind === 'seed' ? { transform: 'rotate(-45deg)' } : {}),
  };
  return edge === undefined ? base : { ...base, boxShadow: `inset 0 0 0 1.5px ${edge}` };
}

export { MOMENT_TAGS };

export function tagLabel(tag: MomentTag): string {
  return t(`lib.tag_${tag}`);
}

/**
 * Tên kể chuyện của một hạt: "Một niềm vui", "Một thử thách"… Chưa chọn loại con thì gọi
 * theo loại hạt, không đoán: kẹo chưa xếp là "Một ngày vui", muối là "Một ngày nặng".
 */
export function storyTitle(m: Pick<Moment, 'kind' | 'tag'>): string {
  if (m.tag !== null) return tagLabel(m.tag);
  return m.kind === 'candy'
    ? t('lib.storyGoodDay')
    : m.kind === 'salt'
      ? t('lib.storyHardDay')
      : t('lib.storyWish');
}
