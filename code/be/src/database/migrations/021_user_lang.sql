-- 021 — tiếng của người dùng (29/11/2026, khi web có tiếng Anh và tiếng Indonesia).
--
-- Câu trả lời chat và câu lỗi đọc tiếng từ header accept-language của từng request. Thông
-- báo đẩy thì chạy nền mỗi phút, KHÔNG có request nào để đọc — nên máy chủ phải nhớ người
-- này nói tiếng gì. Cột được cập nhật mỗi khi một request đã đăng nhập mang tiếng khác với
-- giá trị đang lưu (xem src/http/userLang.ts).
--
-- Mặc định 'vi': mọi tài khoản cũ đang dùng tiếng Việt. Chỉ thêm cột, không đổi hàng nào.

ALTER TABLE app_user ADD COLUMN IF NOT EXISTS lang TEXT NOT NULL DEFAULT 'vi';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'app_user_lang_check') THEN
    ALTER TABLE app_user ADD CONSTRAINT app_user_lang_check CHECK (lang IN ('vi', 'en', 'id'));
  END IF;
END $$;
