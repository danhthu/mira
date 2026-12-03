import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { User } from '@mira/contract';
import { TabBar } from '../ui/TabBar';
import { AlertHost } from '../ui/AlertHost';
import { WelcomeScreen } from '../features/auth/WelcomeScreen';
import { NetNotice } from '../ui/NetNotice';
import { AuthScreen } from '../features/auth/AuthScreen';
import { ChatScreen } from '../features/chat/ChatScreen';
import { TimeScreen } from '../features/time/TimeScreen';
import { BucketScreen } from '../features/time/BucketScreen';
import { JarScreen } from '../features/home/JarScreen';
import { MoneyScreen } from '../features/money/MoneyScreen';
import { MoneyCellScreen } from '../features/money/MoneyCellScreen';
import { GoalScreen } from '../features/goal/GoalScreen';
import { JourneyScreen } from '../features/goal/JourneyScreen';
import { MeScreen } from '../features/me/MeScreen';
import { KpiScreen } from '../features/kpi/KpiScreen';
import { HabitScreen } from '../features/goal/HabitScreen';
import { ReviewScreen } from '../features/review/ReviewScreen';
import { WeeksScreen } from '../features/time/WeeksScreen';
import { MonthsScreen } from '../features/money/MonthsScreen';
import { FinOverviewScreen } from '../features/money/FinOverviewScreen';
import { AdminScreen } from '../features/admin/AdminScreen';
import { hasToken, closeSession } from '../lib/session';
import { store } from '../lib/store';
import { trackScreen } from '../lib/track';
import { t } from '../i18n';

/**
 * Ghi tên màn cho GA4. Phải nằm *trong* router, vì `useLocation` chỉ có nghĩa ở đó.
 * Vẽ ra `null`: nó không phải một phần giao diện, chỉ là một cái tai nghe đường dẫn.
 */
function ScreenTracker() {
  const { pathname } = useLocation();
  useEffect(() => {
    trackScreen(pathname);
  }, [pathname]);
  return null;
}

/**
 * Ba trạng thái, không phải hai. Trước đây chỉ có "có user" và "không có user" vì user
 * đọc được ngay từ localStorage. Giờ user đến từ máy chủ nên có quãng giữa — và quãng đó
 * phải vẽ ra cái gì đó, không thì mỗi lần mở app sẽ nháy qua màn đăng nhập một nhịp dù
 * đang đăng nhập.
 */
type Phien =
  | { trang_thai: 'dang-hoi' }
  | { trang_thai: 'chao' }
  | { trang_thai: 'chua-vao' }
  | { trang_thai: 'da-vao'; user: User };

export function App() {
  // Chưa có token thì vào màn chào trước; xem hết (Bắt đầu) hoặc bấm Bỏ qua thì sang màn
  // đăng nhập (28/11/2026, theo ý Founder: gộp hai màn làm một rồi tách lại). Thoát ra
  // thì về 'chua-vao' chứ không về 'chao': người vừa đăng xuất không cần xem lại lời chào.
  const [phien, setPhien] = useState<Phien>(() =>
    hasToken() ? { trang_thai: 'dang-hoi' } : { trang_thai: 'chao' },
  );

  useEffect(() => {
    if (phien.trang_thai !== 'dang-hoi') return;
    let stillValid = true;

    void store
      .me()
      .then((user: User) => {
        if (stillValid) setPhien({ trang_thai: 'da-vao', user });
      })
      .catch(() => {
        // Token hết hạn, bị thu hồi, hoặc máy chủ không trả lời. Trường hợp nào cũng
        // không vào được, nên xoá token cho khỏi thử lại vô ích mỗi lần mở app.
        closeSession();
        if (stillValid) setPhien({ trang_thai: 'chua-vao' });
      });

    return () => {
      stillValid = false;
    };
  }, [phien.trang_thai]);

  if (phien.trang_thai === 'dang-hoi') {
    return (
      <div className="screen">
        <div className="card" style={{ margin: 16, textAlign: 'center' }}>
          {t('app.openingSession')}
        </div>
      </div>
    );
  }

  if (phien.trang_thai === 'chao') {
    return <WelcomeScreen onSignIn={() => setPhien({ trang_thai: 'chua-vao' })} />;
  }

  // Chưa đăng nhập thì không dựng router: không màn nào trong app có nghĩa khi chưa biết
  // dữ liệu của ai.
  if (phien.trang_thai === 'chua-vao') {
    return (
      <div className="screen">
        <AuthScreen onSignIn={(user) => setPhien({ trang_thai: 'da-vao', user })} />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="screen">
        <ScreenTracker />
        <NetNotice />
        <Routes>
          {/* Màn đầu là chat: đây là chỗ GÕ. Màn tóm tắt cũ /tom-tat đã bỏ (28/11/2026, audit):
              không tab nào dẫn tới, số và chữ đã cũ. Link cũ thì về Nhật ký. */}
          <Route path="/" element={<ChatScreen />} />
          <Route path="/tom-tat" element={<Navigate to="/" replace />} />
          <Route path="/thoi-gian" element={<TimeScreen />} />
          <Route path="/thoi-gian/tung-tuan" element={<WeeksScreen />} />
          <Route path="/thoi-gian/:bucket" element={<BucketScreen />} />
          <Route path="/hu" element={<JarScreen />} />
          <Route path="/tai-chinh" element={<MoneyScreen />} />
          <Route path="/tai-chinh/tung-thang" element={<MonthsScreen />} />
          <Route path="/tai-chinh/tong-quan" element={<FinOverviewScreen />} />
          <Route path="/tai-chinh/:cell" element={<MoneyCellScreen />} />
          <Route path="/muc-tieu" element={<GoalScreen />} />
          <Route path="/muc-tieu/hanh-trinh" element={<JourneyScreen />} />
          <Route path="/nhin-lai" element={<ReviewScreen />} />
          <Route path="/thoi-quen" element={<HabitScreen />} />
          <Route path="/chi-so" element={<KpiScreen />} />
          <Route
            path="/toi"
            element={
              <MeScreen user={phien.user} onSignOut={() => setPhien({ trang_thai: 'chua-vao' })} />
            }
          />
          {/* Quản trị: chỉ số tổng hợp của cả sản phẩm, qua `GET /admin/chi-so`. Không có
              link nào dẫn tới đây và không nằm trong TabBar — gõ đường dẫn thì vào, còn
              cửa chặn thật là `ADMIN_USERS` ở máy chủ (trả 403). Xem features/admin. */}
          <Route path="/quan-tri" element={<AdminScreen />} />
          {/* Đường dẫn không có thật (gõ tay, link cũ) thì về màn đầu, đừng để màn trắng. */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <AlertHost />
        <TabBar />
      </div>
    </BrowserRouter>
  );
}
