import { useState } from 'react';
import {
  MONEY_CATEGORY_CAP,
  type CategoryColor,
  type CategoryIcon,
  type MoneyCategory,
  type MoneyFlowCell,
} from '@mira/contract';
import { store } from '../../lib/store';
import { IconColorPicker } from '../../ui/IconColorPicker';
import { t } from '../../i18n';

/**
 * Chọn danh mục tiền, và tạo mới ngay tại chỗ.
 *
 * Bản sao của `CategoryPicker` bên thời gian, từng luật một:
 *
 *   • "Không chọn" luôn có và đứng đầu — danh mục là TUỲ CHỌN. Bắt phân loại là thêm ma
 *     sát ghi, mà giảm ma sát mới là đòn bẩy +39%.
 *   • Tạo mới nằm ngay trong hàng chọn, không đẩy sang màn khác. Người ta nghĩ ra một
 *     danh mục đúng lúc đang ghi, không phải lúc ngồi dọn cài đặt.
 *
 * Chữ của chip là chữ NGƯỜI DÙNG ĐẶT. Mira không bày sẵn "Ăn uống", "Đi lại" — bày sẵn
 * là áp cách phân loại của người khác lên đời sống của họ, rồi họ ghi vào ô gần đúng
 * nhất và con số thành vô nghĩa.
 */
export function MoneyCategoryPicker({
  categories,
  cell,
  pick,
  onPick,
  onCreated,
}: {
  readonly categories: readonly MoneyCategory[];
  readonly cell: MoneyFlowCell;
  readonly pick: string | null;
  readonly onPick: (id: string | null) => void;
  readonly onCreated: (dm: MoneyCategory) => void;
}) {
  const [moTao, setMoTao] = useState(false);
  const [ten, setTen] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [icon, setIcon] = useState<CategoryIcon | null>(null);
  const [color, setColor] = useState<CategoryColor | null>(null);

  const inCell = categories.filter((d) => d.cell === cell);
  const dayO = inCell.length >= MONEY_CATEGORY_CAP;

  async function tao(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const moi = await store.createMoneyCategory({
        name: ten.trim(),
        cell,
        icon,
        color,
      });
      setTen('');
      setIcon(null);
      setColor(null);
      setMoTao(false);
      onCreated(moi);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : t('money.createFailed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ marginTop: 12 }}>
      <div className="pills" style={{ flexWrap: 'wrap' }}>
        <button type="button" aria-pressed={pick === null} onClick={() => onPick(null)}>
          {t('money.noCategory')}
        </button>
        {inCell.map((d) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={pick === d.id}
            onClick={() => onPick(d.id)}
          >
            {d.name}
          </button>
        ))}
        {!dayO && !moTao && (
          <button type="button" onClick={() => setMoTao(true)}>
            {t('money.newCategory')}
          </button>
        )}
      </div>

      {moTao && (
        <div className="edit__row" style={{ marginTop: 10 }}>
          <input
            value={ten}
            onChange={(e) => setTen(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && ten.trim() !== '') void tao();
            }}
            placeholder={t('money.categoryName')}
            style={{ flex: 1, minWidth: 0 }}
            aria-label={t('money.moneyCategoryName')}
          />
          <button
            type="button"
            className="edit__save"
            disabled={ten.trim() === '' || busy}
            onClick={() => void tao()}
          >
            {t('money.create')}
          </button>
          <button type="button" className="edit__cancel" onClick={() => setMoTao(false)}>
            {t('money.cancelShort')}
          </button>
        </div>
      )}
      {moTao && (
        <>
          {/* Hình và màu chọn NGAY lúc tạo, như Money Lover. Trước đây phải tạo xong rồi mở
              khay sửa mới gán được: hai bước cho một việc. Bỏ trống vẫn tạo được. */}
          <IconColorPicker icon={icon} color={color} onIcon={setIcon} onColor={setColor} />
        </>
      )}

      {error !== null && (
        <p className="empty" style={{ color: 'var(--amber)', marginTop: 8 }}>
          {error}
        </p>
      )}

      {dayO && (
        <p className="empty" style={{ marginTop: 8 }}>
          {t('money.cellFull', { n: MONEY_CATEGORY_CAP })}
        </p>
      )}
    </div>
  );
}
