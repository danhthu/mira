import { Link } from 'react-router-dom';
import type { User } from '@mira/contract';
import { closeSession } from '../../lib/session';
import { googleSignOut } from '../../lib/google';
import { LANGS, LANG_NAME, lang, setLang, t } from '../../i18n';
import { CURRENCIES, currency, currencySymbol, setCurrency } from '../../lib/currency';
import { ImportExport } from './ImportExport';
import { ReminderSettings } from './ReminderSettings';
import { InstallCard } from './InstallCard';
import { DeleteAccount } from './DeleteAccount';
import { AnalyticsCard } from './AnalyticsCard';
import { track } from '../../lib/track';

/**
 * Màn Tôi. Bốn việc: trả lời những hạt muối tới hạn, đặt giờ nhắc, mang dữ liệu vào ra,
 * và thoát. Không có hồ sơ — thứ gì không cần thì không bày.
 */
export function MeScreen({
  user,
  onSignOut,
}: {
  readonly user: User;
  readonly onSignOut: () => void;
}) {
  const curLang = lang();
  const curCurrency = currency();
  return (
    <div className="screen-body">
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div>
          <div className="title">{user.displayName ?? user.username}</div>
          <div className="sm" style={{ marginTop: 3 }}>
            @{user.username}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            closeSession();
            // Không tắt chỗ này thì Google tự đăng nhập lại ngay màn sau, và người vừa
            // bấm Thoát sẽ thấy mình vẫn đang ở trong.
            googleSignOut();
            onSignOut();
          }}
          style={{ fontSize: 'var(--fs-md)', color: 'var(--fg-dim)' }}
        >
          {t('me.signOut')}
        </button>
      </div>

      <div className="card">
        <div className="label">{t('me.language')}</div>
        <div className="pills pills--small" style={{ flexWrap: 'wrap', marginTop: 8 }}>
          {LANGS.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={l === curLang}
              onClick={() => {
                if (l === curLang) return;
                track('setting_change', { what: 'lang', val: l });
                setLang(l);
              }}
            >
              {LANG_NAME[l]}
            </button>
          ))}
        </div>

        <div className="label" style={{ marginTop: 14 }}>
          {t('me.currency')}
        </div>
        <div className="pills pills--small" style={{ flexWrap: 'wrap', marginTop: 8 }}>
          {CURRENCIES.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={c === curCurrency}
              onClick={() => {
                if (c === curCurrency) return;
                track('setting_change', { what: 'currency', val: c });
                setCurrency(c);
                window.location.reload();
              }}
            >
              {currencySymbol(c)} {c}
            </button>
          ))}
        </div>
        <p className="sm faint" style={{ marginTop: 8 }}>
          {t('me.currencyNote')}
        </p>
      </div>

      {/* Hạt muối tới hạn đã dời sang Hũ 26/11/2026: người ta vào đây để chỉnh cài đặt,
          không phải để nhìn lại một ngày tệ. Xem `features/home/DueSalt.tsx`. */}
      <Link to="/hu" className="sm">
        {t('me.jarLink')}
      </Link>

      <Link to="/chi-so" className="sm">
        {t('me.kpiLink')}
      </Link>

      <ReminderSettings />

      <InstallCard />

      <ImportExport />

      <div className="card">
        <div className="label">{t('me.privacy')}</div>
        <p style={{ marginTop: 8, fontSize: 'var(--fs-base)', lineHeight: 1.5 }}>
          {t('me.privacyBody')}
        </p>
        <p className="empty" style={{ marginTop: 8 }}>
          {t('me.hourglassOff')}
        </p>
      </div>

      {/* Ngay dưới thẻ Riêng tư, không chôn ở đâu khác: người vừa đọc "chỉ bạn đọc được"
          phải thấy luôn thứ Mira có gửi đi, và tắt được tại chỗ. */}
      <AnalyticsCard />

      <DeleteAccount username={user.username} onDeleted={onSignOut} />
    </div>
  );
}
