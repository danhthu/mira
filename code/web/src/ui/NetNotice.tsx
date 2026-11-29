import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { clearLoadFailure, loadFailed, onLoadFailure } from '../lib/netIssue';
import { t } from '../i18n';

/**
 * Dải báo "không tải được" ở đầu màn (28/11/2026, mục U4 của báo cáo audit).
 *
 * Câu chữ nói rõ hệ quả cho người dùng: số trên màn có thể thiếu, và đó không phải vì họ
 * chưa ghi. Không dùng màu đỏ (đỏ chỉ dành cho thâm hụt ở thẻ Dòng tiền).
 *
 * Sang màn khác thì dải tự ẩn; màn mới tải hỏng thì nó hiện lại.
 */
export function NetNotice() {
  const [on, setOn] = useState(loadFailed());
  const { pathname } = useLocation();

  useEffect(() => onLoadFailure(setOn), []);
  useEffect(() => {
    clearLoadFailure();
  }, [pathname]);

  if (!on) return null;
  return (
    <div className="net-notice" role="status">
      <span>{t('ui.netFailed')}</span>
      <button
        type="button"
        onClick={() => {
          clearLoadFailure();
          window.location.reload();
        }}
      >
        {t('common.retry')}
      </button>
    </div>
  );
}
