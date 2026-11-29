import { Link, useLocation } from 'react-router-dom';
import { t } from '../i18n';

/** Các màn thuộc tab Tôi: đứng ở màn nào trong số này thì tab cuối vẫn sáng. */
const THUOC_TOI = ['/muc-tieu', '/nhin-lai', '/thoi-quen', '/chi-so', '/toi'];
import { Icon, type IconName } from './Icon';

/**
 * Năm tab.
 *
 * Tab đầu đổi từ "Nhà" thành **Nhật ký**: cái tên cũ nói về một nơi, tên mới nói về việc
 * phải làm ở đó. Và việc đó giờ nằm trên cùng màn hình chứ không ở đáy.
 *
 * **Sáu tháng bỏ khỏi thanh tab 26/11/2026.** Nó hứa một thứ chưa có: chuyện sáu tháng
 * cần sáu tuần dữ liệu mới kể được, nên phần lớn thời gian bấm vào chỉ thấy biểu đồ mấy
 * tuần — thứ màn Thời gian đã nói rồi. Một tab mở ra là thấy "chưa đủ dữ liệu" làm người
 * ta thôi tin cả app. "Tôi" lấy lại chỗ đó.
 *
 * **Hũ lấy chỗ của Tôi 26/11/2026.** Hũ là nơi nằm của hạt cũ nổi lên và câu hỏi lại sau
 * 42 ngày — hai thứ kéo người ta quay lại — mà trước đó chỉ vào được qua một đường link
 * trong câu trả lời của chat. Tôi là màn cài đặt, mở vài tuần một lần: nó dời lên góc
 * phải của Nhật ký và của Hũ.
 */
const TABS: readonly { to: string; icon: IconName; label: string }[] = [
  // Nhãn "Hôm nay" (28/11/2026, theo ý Founder). Chỉ đổi nhãn: màn vẫn là khung gõ cũ.
  { to: '/', icon: 'journal', label: t('common.tabToday') },
  { to: '/thoi-gian', icon: 'clock', label: t('common.tabTime') },
  { to: '/tai-chinh', icon: 'wallet', label: t('common.tabMoney') },
  // Hũ thành tab riêng, tab cuối đổi nhãn "Tôi" và gom Mục tiêu, Nhìn lại, Thói quen, Chỉ số
  // (29/11/2026, theo ý Founder). Thiết lập vẫn ở nút ⋯ trong tab Tôi.
  { to: '/hu', icon: 'jar', label: t('common.tabJar') },
  { to: '/muc-tieu', icon: 'person', label: t('common.tabMe') },
];

/** Đường dẫn có thuộc tab này không: '/' chỉ khớp đúng nó, tab khác khớp cả màn con. */
const khopTab = (to: string, pathname: string): boolean =>
  to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`);

export function TabBar() {
  const { pathname } = useLocation();
  const oToi = THUOC_TOI.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  return (
    <nav
      style={{
        position: 'fixed',
        insetInline: 0,
        bottom: 0,
        height: 'var(--tab-height)',
        paddingBottom: 'var(--inset-bottom)',
        background: 'rgba(255,255,255,0.94)',
        backdropFilter: 'blur(10px)',
        borderTop: '1px solid var(--line)',
        display: 'flex',
        alignItems: 'center',
        maxWidth: 480,
        marginInline: 'auto',
      }}
    >
      {TABS.map((tab) => {
        // Tự tính "đang ở tab này" thay vì để NavLink tính: NavLink chỉ gắn aria-current
        // khi chính đường dẫn của nó khớp, nên tab Tôi sáng ở /nhin-lai mà trình đọc màn
        // hình không biết đó là tab đang chọn.
        const isActive = khopTab(tab.to, pathname) || (tab.to === '/muc-tieu' && oToi);
        return (
          <Link
            key={tab.to}
            to={tab.to}
            aria-current={isActive ? 'page' : undefined}
            style={{
              flex: 1,
              textAlign: 'center',
              fontSize: 'var(--fs-2xs)',
              textDecoration: 'none',
              fontWeight: isActive ? 600 : 400,
              color: isActive ? 'var(--brand)' : 'var(--fg-muted)',
            }}
          >
            {/* Icon nhuộm theo màu chữ của tab nhờ currentColor, nên tab đang chọn
                  sáng màu thương hiệu còn bốn tab kia xám. Emoji không làm được việc đó:
                  nó giữ màu của phông, nên cái đang chọn trông y hệt cái không chọn. */}
            <span style={{ display: 'flex', justifyContent: 'center', marginBottom: 5 }}>
              <Icon name={tab.icon} size={21} strokeWidth={isActive ? 1.95 : 1.6} />
            </span>
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
