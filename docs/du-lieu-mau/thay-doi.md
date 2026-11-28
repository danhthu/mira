# Người dùng có thấy đúng sự thay đổi không

> Sinh bởi `code/tools/thay-doi.mjs`. 300 người, Mira bản nay (giả định như `tai-kiem.mjs`).
> "Đúng" = câu app nói cùng chiều với giờ lãng phí thật. Lệch dưới 1 giờ/tuần là "bằng".
> Giả định thêm: giờ người dùng THẤY = giờ thật × số ngày ghi / 7.

| Cách hiển thị | Số câu | Đúng chiều | Khen giả | Trách oan | Lật chiều |
|---|---|---|---|---|---|
| A · So với tuần trước | 5278 | **45%** | 14% | 21% | 50% |
| B · Như A, im ở tuần nặng | 4908 | **44%** | 15% | 18% | 47% |
| C · Bốn tuần so bốn tuần, bỏ tuần ghi dưới 4 ngày, im ở tuần nặng | 368 | **65%** | 4% | 14% | 8% |
| D · Như C, nhưng tính trung bình mỗi ngày có ghi, nhận tuần từ 2 ngày | 3296 | **100%** | 0% | 17% | 10% |

- **Khen giả**: nói "ít hơn" trong lúc giờ thật tăng — thường do tuần đó ghi thưa.
- **Trách oan**: nói "nhiều hơn" trong lúc chính người đó không cài app cũng tăng bằng hoặc hơn.
- **Lật chiều**: câu tuần này ngược chiều câu tuần trước.

## Câu cuối cùng người ở lại tới tuần 26 nghe

- **A**: tốt hơn 50% · bằng 12% · tệ hơn 39% — đúng chiều 54%
- **B**: tốt hơn 54% · bằng 13% · tệ hơn 33% — đúng chiều 50%
- **C**: tốt hơn 42% · bằng 25% · tệ hơn 32% — đúng chiều 59%
- **D**: tốt hơn 44% · bằng 17% · tệ hơn 39% — đúng chiều 100%
