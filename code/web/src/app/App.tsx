import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { User } from '@mira/contract';
import { TabBar } from '../ui/TabBar';
import { AlertHost } from '../ui/AlertHost';
import { AuthScreen } from '../features/auth/AuthScreen';
import { WelcomeScreen } from '../features/auth/WelcomeScreen';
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
import { WeeksScreen } from '../features/time/WeeksScreen';
import { MonthsScreen } from '../features/money/MonthsScreen';
import { FinOverviewScreen } from '../features/money/FinOverviewScreen';
import { hasToken, closeSession } from '../lib/session';
import { store } from '../lib/store';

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
  // Chưa có token thì vào màn chào trước, không phải màn đăng nhập. Thoát ra thì về
  // 'chua-vao' chứ không về 'chao': người vừa đăng xuất không cần xem lại lời giới thiệu.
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
          Đang mở phiên…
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
          <Route path="/chi-so" element={<KpiScreen />} />
          <Route
            path="/toi"
            element={
              <MeScreen user={phien.user} onSignOut={() => setPhien({ trang_thai: 'chua-vao' })} />
            }
          />
        </Routes>
        <AlertHost />
        <TabBar />
      </div>
    </BrowserRouter>
  );
}
