import type { MomentKind } from '@mira/contract';
import { grainDot } from '../lib/grain';
import { t } from '../i18n';

/**
 * Ba hình, ba màu. Viên kẹo bầu và dài, màu hồng (không vàng: vàng là màu cảnh báo); hạt muối vuông cạnh, màu xanh nguội;
 * hạt giống (29/11/2026) tròn, màu xanh lá — thứ chưa mọc. Nhìn hũ là biết tháng vừa rồi
 * mặn tới đâu, và đã gieo được gì, không cần đếm.
 */
export function Grain({ kind }: { readonly kind: MomentKind }) {
  const candy = kind === 'candy';
  const seed = kind === 'seed';
  return (
    <span
      aria-label={candy ? t('ui.grainCandy') : seed ? t('ui.grainSeed') : t('ui.grainSalt')}
      // Cùng cỡ 11px; kẹo tròn, muối vuông bo nhẹ, giống hình giọt nước (28/11/2026).
      style={{ width: 11, height: 11, flex: 'none', ...grainDot(kind) }}
    />
  );
}

export function Jar({ kinds }: { readonly kinds: readonly MomentKind[] }) {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 6,
        marginTop: 11,
      }}
    >
      {kinds.map((kind, index) => (
        <Grain key={index} kind={kind} />
      ))}
    </div>
  );
}
