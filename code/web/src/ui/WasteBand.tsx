import { Link } from 'react-router-dom';
import { Icon } from './Icon';
import type { WasteTrend } from '../lib/waste';
import { t } from '../i18n';

/**
 * Dải Lãng phí: một nút to, màu hổ phách, dẫn vào danh sách từng mục lãng phí.
 *
 * 27/11/2026, theo ý Founder: lãng phí là phần người dùng TỐI ƯU được, nên nó không được
 * nằm lẫn làm một dòng chú thích của vòng tròn. Dải nói ba điều: bao nhiêu, chiếm cỡ nào,
 * và phần lớn là gì — rồi chạm vào để xem từng mục.
 *
 * Không đỏ: Mira không doạ người dùng vì một buổi lướt điện thoại.
 */
export function WasteBand({
  to,
  title,
  value,
  share,
  top,
  empty,
  trend = null,
}: {
  readonly to: string;
  readonly title: string;
  /** null khi chưa ghi gì: dải vẫn hiện, để người ta biết chỗ này có. */
  readonly value: string | null;
  readonly share: string | null;
  readonly top: readonly { readonly name: string; readonly value: string }[];
  readonly empty: string;
  readonly trend?: WasteTrend | null;
}) {
  return (
    <Link to={to} className="phi-band">
      <div className="phi-band__dau">
        <Icon name="hourglass" size={19} />
        <span>{title}</span>
        <b>{value ?? '—'}</b>
        <i className="phi-band__toi" aria-hidden>
          ›
        </i>
      </div>
      {value === null ? (
        <div className="phi-band__chu">{empty}</div>
      ) : (
        <>
          {top.length > 0 && (
            <div className="phi-band__top">
              {top.map((t) => (
                <div key={t.name} className="phi-band__dong">
                  <span>{t.name}</span>
                  <b>{t.value}</b>
                </div>
              ))}
            </div>
          )}
          {trend !== null && (
            <div
              className={`phi-band__xu${trend.good === true ? ' phi-band__xu--tot' : trend.good === false ? ' phi-band__xu--xau' : ''}`}
            >
              {trend.text}
            </div>
          )}
          <div className="phi-band__chu">
            {share === null ? '' : `${share} · `}
            {t('ui.wasteTapHint')}
          </div>
        </>
      )}
    </Link>
  );
}

/**
 * Dải Lãng phí gọn một dòng, nền tối để làm điểm nhấn (màn Thời gian, 28/11/2026 theo ý
 * Founder): chỉ số giờ làm tròn và mũi tên tăng/giảm. Danh sách từng mục nằm ở màn chi
 * tiết, chạm vào là tới.
 */
export function WasteRow({
  to,
  title,
  value,
  sub = null,
  trend,
}: {
  readonly to: string;
  readonly title: string;
  readonly value: string | null;
  /** Dòng phụ dưới tên, ví dụ "Chủ yếu: lướt điện thoại". */
  readonly sub?: string | null;
  /** `good`: true khi ít đi (xanh), false khi nhiều lên (hổ phách), null là đứng yên. */
  readonly trend: WasteTrend | null;
}) {
  return (
    <Link to={to} className="phi-row">
      <Icon name="hourglass" size={18} />
      <span className="phi-row__ten">
        {title}
        {sub !== null && <small>{sub}</small>}
      </span>
      {trend !== null && (
        <span
          className={`phi-row__xu${trend.good === true ? ' phi-row__xu--tot' : trend.good === false ? ' phi-row__xu--xau' : ''}`}
        >
          {trend.text}
        </span>
      )}
      <b>{value ?? '—'}</b>
      <i aria-hidden>›</i>
    </Link>
  );
}
