-- 020 — hạt giống, và loại con của từng hạt (29/11/2026, theo ý Founder).
--
-- HẠT GIỐNG (kind = 'seed'): một mong ước gieo cho tương lai — "một ngày nào đó đưa cả nhà
-- đi biển". Không phải ngày vui hay ngày nặng, nên không tính vào phần ngọt của hũ, và không
-- có hẹn hỏi lại (hẹn hỏi lại vẫn chỉ dành cho hạt muối).
--
-- LOẠI CON (tag), không bắt buộc:
--   kẹo  : joy (một niềm vui), moment (một khoảnh khắc)
--   muối : challenge (một thử thách), sadness (một nỗi buồn)
--   giống: không có loại con.
-- NULL = chưa chọn. Hạt cũ giữ NULL.
--
-- Chỉ nới ràng buộc và thêm cột, không đổi hàng nào.

ALTER TABLE moment DROP CONSTRAINT IF EXISTS moment_kind_check;
ALTER TABLE moment ADD CONSTRAINT moment_kind_check CHECK (kind IN ('candy', 'salt', 'seed'));

ALTER TABLE moment ADD COLUMN IF NOT EXISTS tag TEXT;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'moment_tag_check') THEN
    ALTER TABLE moment ADD CONSTRAINT moment_tag_check CHECK (
      tag IS NULL
      OR (kind = 'candy' AND tag IN ('joy', 'moment'))
      OR (kind = 'salt' AND tag IN ('challenge', 'sadness'))
    );
  END IF;
END $$;
