import { Link, useNavigate } from 'react-router-dom';
import { t } from '../i18n';

/**
 * Thanh điều hướng trong tab Hành trình (28/11/2026, theo ý Founder).
 *
 * Tab cuối đổi nhãn từ "Tôi" thành "Hành trình" và gom những màn nhìn lại đã có: Hũ và
 * Chỉ số. Nguyên tắc là KẾ THỪA: không màn nào bị bỏ hay viết lại, chỉ thêm đường đi
 * giữa chúng. Màn Chỉ số trước đây chỉ vào được qua hai dòng chữ nhỏ.
 *
 * Nút ⋯ bên phải vào Thiết lập, như cũ.
 */
// Thói quen thêm vào giữa (28/11/2026, theo ý Founder: "Hành trình có Hũ, Thói quen, Chỉ số").
const MUC = [
  // Hũ ra tab riêng, Mục tiêu vào đây (29/11/2026, theo ý Founder).
  { to: '/muc-tieu', ten: t('ui.navGoal') },
  // Nhìn lại (28/11/2026): năm câu persona hỏi mà số đã có sẵn. Xem features/review.
  { to: '/nhin-lai', ten: t('ui.navReview') },
  { to: '/thoi-quen', ten: t('ui.navHabit') },
  { to: '/chi-so', ten: t('ui.navMetrics') },
] as const;

export function JourneyNav({ here }: { readonly here: (typeof MUC)[number]['to'] }) {
  const navigate = useNavigate();
  return (
    <div className="ht-nav">
      <div className="seg" role="tablist" aria-label={t('common.tabMe')}>
        {MUC.map((m) => (
          <button
            key={m.to}
            type="button"
            role="tab"
            aria-selected={m.to === here}
            onClick={() => {
              if (m.to !== here) navigate(m.to);
            }}
          >
            {m.ten}
          </button>
        ))}
      </div>
      <Link to="/toi" className="nut-them" aria-label={t('ui.settings')}>
        <span aria-hidden="true">⋯</span>
      </Link>
    </div>
  );
}
