-- 015 — thói quen gắn với mục tiêu (không bắt buộc).
--
-- Thói quen là bước hằng tuần để đi tới một mục tiêu: "học 30 phút, 4 lần/tuần" phục vụ
-- "IELTS, 3 giờ/tuần lấy từ lãng phí". Gắn hai thứ lại thì màn Mục tiêu trả lời trọn câu
-- hỏi: giờ giành lại được đã chảy vào việc gì.
--
-- Cột NULL được: thói quen cũ giữ NULL, và thói quen không phục vụ mục tiêu nào ("không
-- lướt sau 23h") vẫn hợp lệ. Mục tiêu dừng thì thói quen KHÔNG tự dừng theo — người dùng
-- tự quyết; giao diện chỉ thôi hiện tên mục tiêu đã dừng.
--
-- Chỉ thêm cột, không đổi hàng nào: chạy trên bản thật không mất dữ liệu.

ALTER TABLE habit ADD COLUMN IF NOT EXISTS goal_id TEXT REFERENCES goal (id);

CREATE INDEX IF NOT EXISTS habit_goal_idx ON habit (goal_id) WHERE goal_id IS NOT NULL;
