-- 017 — ngân sách tháng theo danh mục, và mục tiêu cá nhân cho màn Chỉ số.
--
-- NGÂN SÁCH nằm trên danh mục tiền: "Ăn ngoài 2 triệu/tháng". NULL = chưa đặt. VND
-- nguyên, BIGINT vì ngân sách vài tỷ vượt INTEGER.
--
-- MỤC TIÊU CÁ NHÂN là một hàng mỗi người: tiền lãng phí mỗi tuần, giờ lãng phí mỗi ngày,
-- giờ vàng mỗi tuần. Ba con số người dùng TỰ ĐẶT. Màn Chỉ số gợi ý mức đầu −10% nhưng
-- không bao giờ tự ghi vào đây: con số Mira tự chọn thì không phải mục tiêu của ai cả.
--
-- Chỉ thêm cột và thêm bảng, không đổi hàng nào.

ALTER TABLE money_category ADD COLUMN IF NOT EXISTS monthly_budget BIGINT;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'money_category_budget_pos') THEN
    ALTER TABLE money_category ADD CONSTRAINT money_category_budget_pos
      CHECK (monthly_budget IS NULL OR monthly_budget > 0);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS user_target (
  user_id              TEXT PRIMARY KEY REFERENCES app_user (id) ON DELETE CASCADE,
  waste_money_weekly   BIGINT  CHECK (waste_money_weekly IS NULL OR waste_money_weekly >= 0),
  waste_minutes_daily  INTEGER CHECK (waste_minutes_daily IS NULL OR waste_minutes_daily BETWEEN 0 AND 1440),
  golden_minutes_weekly INTEGER CHECK (golden_minutes_weekly IS NULL OR golden_minutes_weekly BETWEEN 0 AND 10080),
  updated_at           TEXT NOT NULL
);
