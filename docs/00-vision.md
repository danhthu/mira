# 00 — Tầm nhìn

> Viết lại ngày 28/11/2026, theo định hướng của Founder: Mira là hệ điều hành quản lý
> đời sống cá nhân. Bản trước định vị Mira bằng hai câu hỏi (giờ và tiền); hai câu đó
> nay là một trong năm trụ. Căn cứ: `13-audit-he-dieu-hanh-doi-song.md`.

## Một câu định vị

> Mira giúp một người hiểu mình đang sống thế nào, và chủ động kiến tạo cuộc sống mình muốn.

Không chỉ quản lý những gì đang có. Mira nối điều người dùng muốn với giờ, tiền và việc làm mỗi ngày của họ, rồi cho họ nhìn lại để điều chỉnh.

## Vấn đề

Người trưởng thành đi làm mất cân bằng không phải vì thiếu công cụ. Họ đã có app ghi chi tiêu, app thói quen, app nhật ký. Họ mất cân bằng vì:

- Không thấy được **cái giá thật** của mỗi lời đồng ý (nhận thêm việc, mua thêm đồ).
- Không thấy được **quỹ thời gian với người thân đang cạn dần**.
- Đo "giàu" bằng số dư tài khoản thay vì bằng số tháng có thể sống mà không cần đi làm.
- Có mong muốn nhưng **không thấy đường nối** từ mong muốn tới việc làm hôm nay. Mỗi app giữ một mảnh, không app nào giữ cả bức tranh.

## Năm trụ

| Trụ | Câu hỏi nó trả lời | Trong sản phẩm |
|---|---|---|
| Cuộc sống và trải nghiệm | Tôi đang sống như thế nào? | Hũ: kẹo, muối, hạt giống |
| Thời gian | Thời gian của tôi đang đi đâu? | Bốn nhóm giờ, nếp, từng tuần |
| Tài chính | Tiền của tôi đang ở đâu? | Dòng tiền, tài sản ròng, ngân sách |
| Mục tiêu và định hướng | Tôi muốn gì trong cuộc đời? | Sáu mảng đời, mục tiêu theo tầng |
| Thói quen và hành động | Tôi đang làm gì mỗi ngày để đổi nó? | Thói quen gắn mục tiêu |

**Kẹo** là niềm vui. **Muối** là khó khăn. **Hạt giống** là điều muốn vun trồng. Kẹo và muối ghi nhận trải nghiệm đã qua; hạt giống là ý định cho tương lai.

## Thứ nối năm trụ

Năm trụ không được chạy như năm app chung một icon. Chúng nối nhau theo một vòng:

**Mục tiêu → Nguồn lực (giờ, tiền) → Kế hoạch → Hành động → Trải nghiệm → Kết quả → Điều chỉnh mục tiêu.**

Luật khi thêm một mối nối: chỉ nối khi mối nối trả lời được một câu người dùng thật sự hỏi. Không bắt mọi dữ liệu phải liên kết với nhau.

## Năm câu người dùng phải trả lời được

1. Tôi đang sống như thế nào?
2. Thời gian và tiền bạc của tôi đang đi đâu?
3. Tôi thực sự muốn gì?
4. Tôi đang làm gì để đạt được điều đó?
5. Cuộc đời tôi đang thay đổi như thế nào?

Mọi đề xuất tính năng phải chỉ ra nó giúp trả lời câu nào trong năm câu này.

## Mira KHÔNG phải là gì

- Không phải app quản lý công việc. Không có danh sách việc cần làm, không giúp làm được nhiều hơn.
- Không phải app kế toán. Không phân loại chi tiêu theo danh mục ngân hàng.
- Không phải app đếm chuỗi ngày. Không streak, không huy hiệu, không bảng xếp hạng.
- Không phải mạng xã hội. Không feed, không follower, không like.
- Không phải một tập hợp công cụ quản lý cá nhân. Tính năng nào không nối được với trụ khác thì cân nhắc kỹ trước khi thêm.

## Chỉ số đáng nhớ

1. **Vốn tự do (tháng):** tài sản ròng chia cho chi tiêu trung bình tháng. Đây là định nghĩa lại chữ "giàu".
2. **Phần ngọt của hũ (%):** kẹo trên tổng kẹo và muối của tháng.
3. **Giờ giành lại:** lãng phí bớt được từ khi đặt mục tiêu, là nguồn giờ của mục tiêu.

Chỉ số "giờ vàng" của bản trước đang tắt trong sản phẩm (`GOLDEN_HOURS = false`).

## Giọng của sản phẩm

Như một người bạn điềm đạm, không như huấn luyện viên.

- Đặt sự thật lên bàn, không phán xét. Người dùng tự quyết.
- Không dùng chữ "nên", "phải", "hãy" trong thông báo.
- Không bao giờ nói người dùng làm chưa đủ.
- Nhận xét chỉ nói điều hai con số cùng cho thấy. Không suy diễn cảm xúc, không viết "vì".
- Sentence case, không viết hoa đầu từ, không dấu chấm than.

Ví dụ đúng:
> Tuần này lãng phí tăng 3 giờ. Giờ cho mục tiêu "Chạy 5km" giảm 2 giờ.

Ví dụ sai:
> Cảnh báo! Bạn đang lười tập vì nghiện điện thoại. Hãy cố gắng hơn!

## Rủi ro đã biết, phải thiết kế để chống

1. **Thuế nhập liệu.** Năm trụ là năm chỗ phải ghi. Mira dễ thành app tốn công nhập nhất trên máy. → Một câu gõ ở Nhật ký vẫn là cách ghi chính; mối nối giữa các trụ phải tự điền, không bắt người dùng gắn tay.
2. **Thành năm app rời.** Mỗi trụ tự hoàn thiện thì dễ, nối chúng thì khó. → Ưu tiên mối nối hơn tính năng mới trong từng trụ.
3. **Vốn tự do sẽ làm nhiều người thấy tệ.** Phần lớn sẽ ra 2–6 tháng. → Luôn hiển thị kèm quãng đường phía trước.
4. **Mục tiêu thành nguồn tội lỗi.** Thanh tiến độ đứng yên là lời trách ngầm. → Không trách tuần nặng, không hiện số âm; mục tiêu kết thúc hoặc đổi hướng là chuyện bình thường.
5. **Nhận xét sai còn tệ hơn không nhận xét.** → Thiếu dữ liệu thì im.
