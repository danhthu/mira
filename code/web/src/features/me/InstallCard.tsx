import { useEffect, useState } from 'react';
import { canPromptInstall, onInstallChange, promptInstall } from '../../lib/install';
import { isIos, isStandalone } from '../../lib/push';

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
      <div className="label">Cài Mira</div>
      {canPromptInstall() ? (
        <>
          <p className="sm day__chu">
            Đặt Mira lên màn hình chính: mở một chạm, toàn màn hình, nhận được thông báo nhắc.
          </p>
          <button
            type="button"
            className="edit__save"
            style={{ marginLeft: 0, marginTop: 10 }}
            onClick={() => void promptInstall()}
          >
            Cài lên màn hình chính
          </button>
        </>
      ) : isIos() ? (
        <ol className="sm day__buoc">
          <li>Mở mira.joybit.one bằng Safari.</li>
          <li>Bấm nút Chia sẻ (ô vuông có mũi tên lên).</li>
          <li>Chọn “Thêm vào MH chính”, rồi “Thêm”.</li>
          <li>Mở Mira từ biểu tượng mới. Thông báo nhắc chỉ bật được khi mở theo cách này.</li>
        </ol>
      ) : (
        <p className="sm day__chu">
          Trình duyệt chưa đề nghị cài. Trên Chrome hoặc Edge, mở menu ⋮ rồi chọn “Cài đặt Mira”
          hoặc “Thêm vào màn hình chính”.
        </p>
      )}
    </div>
  );
}
