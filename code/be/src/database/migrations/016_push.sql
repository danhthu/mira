-- 016 — thông báo đẩy cho lời nhắc.
--
-- ─────────────────────── VÌ SAO GIỜ MỚI LÀM ───────────────────────
--
-- Migration 008 cố ý không đẩy: "hứa nhắc rồi im lặng là cách nhanh nhất làm hỏng niềm
-- tin". Lời hứa đó vẫn giữ: màn Nhắc nói thẳng rằng thông báo chỉ tới khi máy chủ Mira
-- đang bật. Lời nhắc trong khung chat vẫn còn nguyên, đẩy chỉ là lớp thêm.
--
-- ─────────────────────── MÚI GIỜ ĐI THEO THIẾT BỊ ───────────────────────
--
-- 008 nói máy chủ không biết múi giờ, nên không trả lời được "nhắc nào tới hạn". Muốn đẩy
-- thì máy chủ PHẢI trả lời câu đó. Nên mỗi thiết bị đăng ký đẩy gửi kèm múi giờ IANA của
-- chính nó ('Asia/Ho_Chi_Minh'). Đó là múi giờ thật của chỗ người dùng đang ngồi, không
-- phải đoán. "21:00" được đọc theo múi giờ của thiết bị đăng ký gần nhất.
--
-- ─────────────────────── MỖI LỜI NHẮC MỘT LẦN MỘT NGÀY ───────────────────────
--
-- `reminder_sent` giữ (lời nhắc, ngày) đã gửi. Bộ hẹn giờ chạy mỗi phút; không có bảng
-- này thì máy chủ khởi động lại lúc 21:03 sẽ gửi lại lời nhắc 21:00.

CREATE TABLE IF NOT EXISTS push_subscription (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
  -- URL do dịch vụ đẩy của trình duyệt cấp. Một thiết bị một URL; đăng ký lại thì ghi đè.
  endpoint    TEXT NOT NULL,
  p256dh      TEXT NOT NULL,
  auth        TEXT NOT NULL,
  time_zone   TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS push_subscription_endpoint_key ON push_subscription (endpoint);
CREATE INDEX IF NOT EXISTS push_subscription_user_idx ON push_subscription (user_id);

CREATE TABLE IF NOT EXISTS reminder_sent (
  reminder_id TEXT NOT NULL REFERENCES reminder (id) ON DELETE CASCADE,
  user_id     TEXT NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
  -- Ngày theo múi giờ của người dùng, YYYY-MM-DD.
  date        TEXT NOT NULL,
  sent_at     TEXT NOT NULL,
  PRIMARY KEY (reminder_id, date)
);
