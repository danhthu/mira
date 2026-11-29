import { useEffect, useState } from 'react';
import { canPromptInstall, onInstallChange, promptInstall } from '../../lib/install';
import { isIos, isStandalone } from '../../lib/push';
import { t } from '../../i18n';

/**
 * Cài Mira lên màn hình chính. Đã mở từ biểu tượng rồi thì thẻ này không hiện.
 *
 * Cài xong thì Mira mở toàn màn hình như một app, và trên iPhone mới bật được thông báo.
 */
export function InstallCard() {
  const [, ve] = useState(0);
  useEffect(() => onInstallChange(() => ve((n) => n + 1)), []);
  if (isStandalone()) return null;

  return (
    <div className="card">
      <div className="label">{t('me.installTitle')}</div>
      {canPromptInstall() ? (
        <>
          <p className="sm day__chu">{t('me.installBody')}</p>
          <button
            type="button"
            className="edit__save"
            style={{ marginLeft: 0, marginTop: 10 }}
            onClick={() => void promptInstall()}
          >
            {t('me.installButton')}
          </button>
        </>
      ) : isIos() ? (
        <ol className="sm day__buoc">
          <li>{t('me.iosStep1')}</li>
          <li>{t('me.iosStep2')}</li>
          <li>{t('me.iosStep3')}</li>
          <li>{t('me.iosStep4')}</li>
        </ol>
      ) : (
        <p className="sm day__chu">{t('me.installManual')}</p>
      )}
    </div>
  );
}
