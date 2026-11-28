-- 019 — mục tiêu thuộc mảng đời nào (29/11/2026, theo ý Founder: "mục tiêu chia ra theo group").
--
-- Sáu mảng: sự nghiệp, tự do tài chính, sức khoẻ, gia đình, trải nghiệm, phát triển bản
-- thân. NULL được: mục tiêu cũ giữ NULL, giao diện đoán mảng theo chữ trong tên cho tới khi
-- người dùng tự chọn. Đổi mảng không đụng tới trần của tầng, nên sửa được thoải mái.
--
-- Chỉ thêm cột, không đổi hàng nào.

ALTER TABLE goal ADD COLUMN IF NOT EXISTS area TEXT;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'goal_area_check') THEN
    ALTER TABLE goal ADD CONSTRAINT goal_area_check
      CHECK (area IS NULL OR area IN ('career', 'finance', 'health', 'family', 'experience', 'growth'));
  END IF;
END $$;
