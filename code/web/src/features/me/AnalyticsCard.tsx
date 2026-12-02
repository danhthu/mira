import { useState } from 'react';
import { analyticsAvailable, analyticsOn, setAnalytics, track } from '../../lib/track';
import { t } from '../../i18n';

/**
 * Nút tắt đo lường.
 *
 * Chỉ hiện trong app Android: web không gửi gì cho GA4, nên bày một cái nút không điều
 * khiển gì thì chỉ làm người ta hoang mang.
 *
 * Mặc định BẬT, và nói thẳng ra là đang bật — không giấu trong một trang cài đặt nào.
 * Mira là nhật ký đời người; người ta có quyền biết Mira đếm gì và tắt được ngay tại đây.
 */
export function AnalyticsCard() {
  const [on, setOn] = useState(analyticsOn);

  if (!analyticsAvailable) return null;

  return (
    <div className="card">
      <div className="label">{t('me.analyticsTitle')}</div>
      <p style={{ marginTop: 8, fontSize: 'var(--fs-base)', lineHeight: 1.5 }}>
        {t('me.analyticsBody')}
      </p>
      <p className="sm faint" style={{ marginTop: 8 }}>
        {on ? t('me.analyticsOnNow') : t('me.analyticsOffNow')}
      </p>
      <button
        type="button"
        onClick={() => {
          const next = !on;
          // Ghi TRƯỚC khi tắt. Tắt rồi thì `track` không gửi nữa, và lần tắt cuối cùng —
          // con số đáng quan tâm nhất ở đây — sẽ không bao giờ được đếm.
          if (!next) track('setting_change', { what: 'analytics', val: '0' });
          setAnalytics(next);
          if (next) track('setting_change', { what: 'analytics', val: '1' });
          setOn(next);
        }}
        style={{ marginTop: 10 }}
      >
        {on ? t('me.turnOff') : t('me.turnOn')}
      </button>
      <p className="empty" style={{ marginTop: 8 }}>
        {t('me.analyticsRestart')}
      </p>
    </div>
  );
}
