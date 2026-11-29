# 13 — Audit sản phẩm: Mira như một hệ điều hành đời sống cá nhân

> Ngày 28/11/2026. Theo yêu cầu "Master Product Audit" của Founder.
> Tài liệu này KHÔNG thay tài liệu nào. Nó đề xuất; chưa có thay đổi nghiệp vụ hay kiến trúc nào được làm.

## 0. Kết luận trong một trang

**Mira hiện là bốn công cụ tốt đứng cạnh nhau, chưa phải một hệ thống.** Từng trụ ghi và hiển thị tốt. Chỗ yếu nằm ở giữa các trụ: mục tiêu không biết gì về tiền, giờ không biết mình phục vụ mục tiêu nào, hạt giống gieo xong không đi đâu, và không có chỗ nào nhìn lại để điều chỉnh.

Năm việc đáng làm nhất, theo thứ tự:

1. **Viết lại tầm nhìn trong `docs/`** (Critical). `00-vision.md` và `12-mo-hinh-mira.md` vẫn nói Mira "trả lời đúng hai câu hỏi" và từ chối mọi thứ ngoài hai câu đó. Tầm nhìn năm trụ mâu thuẫn trực tiếp với luật này, mà agent viết mã đang được dặn tuân theo nó.
2. **Cho mục tiêu một đích đo được** (Critical). Mục tiêu hiện chỉ có tên và số phút mỗi tuần. Không có "vì sao", không có con số đích, không có "đang ở đâu". Thiếu thứ này thì không trụ nào nối vào mục tiêu được.
3. **Nối ba mối còn hở** (High): hạt giống → mục tiêu; mục tiêu tài chính → số thật bên Tài chính; giờ đã ghi → mục tiêu nó phục vụ.
4. **Thêm màn Hôm nay** (High). Không có màn nào trả lời "hôm nay tôi cần làm gì". Thói quen, việc dùng hằng ngày nhất, nằm sau hai lần chạm.
5. **Thêm vòng nhìn lại tuần** (High). Đây là mắt xích "kết quả → điều chỉnh mục tiêu", và là lý do quay lại không cần streak.

Phần còn lại của tài liệu là căn cứ cho năm việc này.

### Phương pháp và giới hạn

- Đọc mã: mô hình dữ liệu (`code/contract`, 20 migration), 14 route, 37 file `web/src/lib`, các màn trong `web/src/features`.
- Chạy thử bản web cỡ điện thoại (375×812 và 375×667) trên tài khoản demo, suốt phiên làm việc ngày 28/11.
- **Chưa làm:** thử với người dùng thật, đo tốc độ tải, kiểm bằng trình đọc màn hình, kiểm trên iOS thật. Mọi nhận định về "người dùng sẽ hiểu hay không" là suy luận của người audit, chưa phải số đo.
- Mức ưu tiên (Critical / High / Medium / Low) là tôi xếp theo một tiêu chí: thiếu nó thì năm câu hỏi cuối cùng của Founder có trả lời được không.

---

# GIAI ĐOẠN 1 — KHẢO SÁT

## 1.1 Sản phẩm hiện có gì

| Tab | Route | Trả lời câu gì | Thành phần chính |
|---|---|---|---|
| Nhật ký | `/` | Ghi một câu | Thẻ Cuộc sống (hũ, % ngọt, 3 ô số), chip mẫu, khung chat, lời nhắc |
| Thời gian | `/thoi-gian`, `/tung-tuan`, `/:bucket` | Giờ đi đâu | Vòng 4 nhóm, dải Lãng phí, thẻ Từng tuần, nếp, danh mục |
| Tài chính | `/tai-chinh`, `/tung-thang`, `/tong-quan`, `/:cell` | Tiền ở đâu | Điểm sức khoẻ, thẻ Dòng tiền (treemap), ngân sách, tài sản ròng |
| Mục tiêu | `/muc-tieu`, `/hanh-trinh` | Muốn gì | Lưới 6 mảng đời, 3 tầng mục tiêu, tab Thói quen, thẻ Giành lại |
| Tôi | `/hu` | Đã sống thế nào | Dòng thời gian tháng, hàng hạt một năm, danh sách hạt, hỏi lại muối sau 42 ngày |
| (ẩn) | `/chi-so` | Tiến bộ ra sao | 9 chỉ số, đặt mục tiêu cá nhân |
| (ẩn) | `/toi` | Thiết lập | Nhắc, cài app, xuất/nhập, xoá tài khoản |

Cách nhập liệu chính là **một câu gõ ở Nhật ký**, đọc bằng luật (không dùng AI). Đây là tài sản lớn nhất của sản phẩm: ghi một việc mất vài giây.

## 1.2 Mô hình dữ liệu và các mối nối ĐANG có

```
time_entry ── category, routine (nếp)          bucket: work | family | personal | waste
money_entry ── money_category                  cell: thu, chi, lãng phí, đầu tư, trả nợ, vay…
money (theo tháng) ── tài sản, nợ
moment ── kind: candy | salt | seed, tag
goal ── tier, area (6 mảng), weekly_minutes, source_bucket
habit ── goal_id (tuỳ chọn) ── habit_check
user_target ── mức lãng phí tự đặt
```

Mối nối giữa các trụ, đếm được trong mã:

| Mối nối | Có chưa | Ở đâu |
|---|---|---|
| Thói quen → Mục tiêu | Có | `habit.goal_id` |
| Mục tiêu → Thời gian | Một nửa | `weekly_minutes` + `source_bucket`; thẻ Giành lại so lãng phí trước và sau khi đặt mục tiêu |
| Ghi → Cảnh báo | Có | `lib/alerts.ts`: báo lúc vượt ngân sách hoặc vượt mức tự đặt |
| Mọi trụ → Chỉ số | Có, nhưng ẩn | `lib/kpi.ts`, màn `/chi-so` |
| Hạt giống → Mục tiêu | **Không** | — |
| Mục tiêu → Tài chính | **Không** | Mục tiêu không có số tiền đích |
| Giờ đã ghi → Mục tiêu | **Không** | `time_entry` không có `goal_id` |
| Hạt → Mảng đời / Mục tiêu | **Không** | — |
| Kết quả → Điều chỉnh mục tiêu | **Không** | Không có màn nhìn lại |

## 1.3 Hành trình người dùng hiện tại

1. **Lần đầu:** màn chào → đăng ký → Mira hỏi 8 câu làm quen trong chat (thu nhập, nợ, tài sản, chi, giờ làm, lãng phí, gia đình, một hạt).
2. **Hằng ngày:** mở app → gõ một câu → thẻ kết quả hiện ngay, sửa hoặc xoá được.
3. **Khi tò mò:** sang Thời gian hoặc Tài chính xem số.
4. **Thỉnh thoảng:** sang Mục tiêu đặt mục tiêu, sang tab Thói quen đánh dấu.
5. **Sau 42 ngày:** hạt muối được hỏi lại "bây giờ nhìn lại, nó thế nào".

Bước 1–3 liền mạch. Từ bước 4 trở đi hành trình đứt: không có gì dẫn người dùng từ "thấy số" sang "đặt mục tiêu", rồi từ "đặt mục tiêu" sang "làm hôm nay".

---

# GIAI ĐOẠN 2 — AUDIT

## 2.1 Từng trụ

### A. Cuộc sống và trải nghiệm — mạnh nhất về cảm xúc

**Được:** ghi bằng một câu; ba loại hạt có hình và màu riêng; nhãn con (niềm vui, khoảnh khắc, thử thách, nỗi buồn); hỏi lại hạt muối sau 42 ngày là ý tưởng hiếm và đúng; hạt cũ nổi lên ở Nhật ký.

| # | Vấn đề | Mức |
|---|---|---|
| A1 | **Hạt giống là ngõ cụt.** Gieo xong nó nằm trong hũ như một hạt bình thường. Bản thiết kế gọi nó là "điều muốn vun trồng", nhưng không có đường nào từ hạt giống tới mục tiêu. | High |
| A2 | Chỉ nhìn lại được theo tháng (dòng thời gian) và theo danh sách. Không có nhìn lại tuần, năm. | High |
| A3 | Hạt không gắn với mảng đời hay mục tiêu, nên không trả lời được "tôi vui nhất ở mảng nào". | Medium |
| A4 | Tab mang nhãn "Tôi" nhưng biểu tượng là cái hũ, nội dung là hũ, còn màn "Tôi" thật (`/toi`) lại là Thiết lập. Ba cái tên cho hai thứ. | Medium |
| A5 | Vừa bỏ số đếm ở Hũ. Giờ không còn chỗ nào cho biết tháng này mấy hạt, trừ % ngọt. Đủ cho cái nhìn nhanh; thiếu khi so hai tháng. | Low |

### B. Thời gian — đo tốt, chưa giúp quyết định

**Được:** bốn nhóm dễ hiểu; nếp tự ghi việc lặp lại; thẻ Từng tuần bỏ tuần ghi thưa và không trách tuần nặng; cảnh báo ngày ghi quá 24h.

| # | Vấn đề | Mức |
|---|---|---|
| B1 | **Bốn nhóm giờ không khớp sáu mảng đời.** Giờ chia: công việc, gia đình, cá nhân, lãng phí. Mục tiêu chia: sự nghiệp, tài chính, sức khoẻ, gia đình, trải nghiệm, phát triển. Sức khoẻ, học tập, trải nghiệm đều rơi vào "cá nhân". Vì vậy câu "tôi có đủ giờ cho mục tiêu sức khoẻ không" không trả lời được. | Critical |
| B2 | **Không có dự định, chỉ có thực tế.** Tầm nhìn đòi "thời gian thực tế so với dự định" và "kế hoạch ngày, tuần". Hiện chỉ có `weekly_minutes` của mục tiêu, và không có gì so nó với giờ đã ghi. | High |
| B3 | Giờ đã ghi không gắn được với mục tiêu. Ghi "chạy bộ 30 phút" không làm mục tiêu "Chạy 5km" nhúc nhích. | High |
| B4 | "Lãng phí" là một nhóm ngang hàng với ba nhóm kia. Nó là phán xét, không phải loại hoạt động: xem phim với con là gia đình hay lãng phí? Người dùng phải tự xử mỗi lần ghi. | Medium |

### C. Tài chính — hoàn chỉnh nhất

**Được:** thẻ Dòng tiền đọc được trong ba giây; điểm sức khoẻ có giải thích từng phần và không chấm khi thiếu số; tách dòng chảy (tổng từ các khoản) và mức (gõ tay); ngân sách báo đúng lúc ghi; không biến thành sổ kế toán.

| # | Vấn đề | Mức |
|---|---|---|
| C1 | **Không có mục tiêu tài chính.** Mảng "Tự do tài chính" ở Mục tiêu chỉ chứa tiêu đề. Câu "tôi cần bao lâu để đạt 5 tỷ" không có chỗ trả lời, dù mọi số cần thiết (tài sản ròng, mức dư tháng) đã có. | Critical |
| C2 | Bốn ngưỡng của điểm sức khoẻ là đặt tay (đã ghi rõ trong `finScore.ts`). Chưa kiểm với dữ liệu người thật. | Medium |
| C3 | Hai cách ghi tài sản cùng tồn tại: cột cũ (`net_worth`, `debt_balance`) và cột cơ cấu mới. Cột mới thắng khi có. Người dùng không biết điều đó. | Medium |
| C4 | "Tháng tự do" là chỉ số hay nhất của trụ này nhưng chỉ là một dòng nhỏ ở đầu màn. | Low |

### D. Mục tiêu và định hướng — có khung, chưa có ruột

**Được:** sáu mảng đời là khung tốt, đúng với tầm nhìn; ba tầng (dài hạn, quý, nhịp tuần); trang Hành trình bốn chặng; thẻ Giành lại nói đúng triết lý "bớt lãng phí để đầu tư vào mục tiêu".

| # | Vấn đề | Mức |
|---|---|---|
| D1 | **Mục tiêu chỉ là tên + phút mỗi tuần.** Không có "vì sao", không có đích đo được, không có "đang ở đâu", không có tiến độ. Tầm nhìn đòi sáu thứ: mong muốn, hiện tại, khoảng cách, nguồn lực, kế hoạch, tiến độ. Hiện có được một rưỡi. | Critical |
| D2 | Chặng "04 My Progress" của Hành trình chỉ đếm số thói quen đạt tuần này. Nó không nói mục tiêu nào đang tiến, mục tiêu nào đứng yên. | High |
| D3 | Không có tầng "tầm nhìn" bằng chữ. Chặng "01 My Vision" đếm số mảng có mục tiêu, chưa cho người dùng viết "tôi muốn cuộc đời mình thế nào". | High |
| D4 | Trang Hành trình dùng tiếng Anh ("My Vision", "My Goals"); phần còn lại của app thuần tiếng Việt. | Low |

### E. Thói quen và hành động — bị chôn và bị trùng

**Được:** thói quen gắn được vào mục tiêu; đếm theo tuần thay vì chuỗi ngày, nên một ngày lỡ không xoá sạch công sức; giới hạn 5 thói quen.

| # | Vấn đề | Mức |
|---|---|---|
| E1 | **Việc dùng hằng ngày nhất lại xa nhất.** Đánh dấu thói quen: tab Mục tiêu → tab con Thói quen → chạm. Không có ở Nhật ký. | Critical |
| E2 | **Hai khái niệm trùng nhau: "thói quen" và "nếp".** Thói quen (ở Mục tiêu) là ô đánh dấu. Nếp (ở Thời gian) là việc lặp lại tự sinh giờ. "Chạy bộ" trong tài khoản demo tồn tại ở ba nơi: thói quen, danh mục giờ, và câu gõ tay. Đánh dấu thói quen không sinh giờ; ghi giờ không đánh dấu thói quen. | High |
| E3 | Không có "bỏ một thói quen xấu". Chỉ có xây. Thứ gần nhất là mức lãng phí tự đặt ở màn Chỉ số. | Medium |

## 2.2 Hệ thống tích hợp — phần quan trọng nhất

Chuỗi Founder mô tả: **Mục tiêu → Nguồn lực → Kế hoạch → Hành động → Trải nghiệm → Kết quả → Điều chỉnh.**

| Mắt xích | Trạng thái | Vì sao |
|---|---|---|
| Mục tiêu → Nguồn lực (giờ) | Một nửa | Có phút mỗi tuần và nguồn giờ; không so với giờ thật |
| Mục tiêu → Nguồn lực (tiền) | Đứt | Mục tiêu không có số tiền |
| Nguồn lực → Kế hoạch | Đứt | Không có khái niệm kế hoạch |
| Kế hoạch → Hành động | Một nửa | Thói quen gắn mục tiêu; nhưng không hiện ở nơi người dùng mở mỗi ngày |
| Hành động → Trải nghiệm | Đứt | Hạt không biết nó thuộc mục tiêu nào |
| Trải nghiệm → Kết quả | Đứt | Không có màn tổng hợp |
| Kết quả → Điều chỉnh | Đứt | Không có vòng nhìn lại |

Thử hai ví dụ của Founder trên sản phẩm hiện tại:

- **"Tự do tài chính, tài sản ròng 5 tỷ."** Tạo được mục tiêu tên như vậy ở mảng Tài chính. Bên Tài chính thấy tài sản ròng 300tr. **Hai con số không gặp nhau ở đâu cả.** Người dùng phải tự trừ.
- **"Cải thiện sức khoẻ."** Tạo mục tiêu, gắn thói quen "Chạy bộ". Ghi "chạy bộ 30 phút" ở Nhật ký thì giờ vào nhóm Cá nhân, **thói quen không được đánh dấu, mục tiêu không đổi.** Gõ "hôm nay chạy xong thấy khoẻ" thì thành một viên kẹo không liên quan gì tới mục tiêu.

**Nguyên tắc nối:** Founder đã nói không bắt mọi dữ liệu phải liên kết. Tôi đề xuất chỉ nối khi mối nối trả lời được một câu người dùng thật sự hỏi. Bốn mối đạt tiêu chí đó nằm ở mục 3.1. Các mối tôi đề xuất **không** làm: gắn từng khoản chi vào mục tiêu, gắn từng hạt vào từng mục giờ.

## 2.3 Kiến trúc thông tin

| # | Vấn đề | Mức |
|---|---|---|
| I1 | **Không có màn tổng quan đời sống.** Thẻ Cuộc sống ở Nhật ký là mầm của nó (hũ, tháng tự do, giờ bản thân, lãng phí) nhưng thiếu mục tiêu, thói quen, và "hôm nay làm gì". | High |
| I2 | Màn Chỉ số (9 chỉ số, thứ gần "Insights" nhất) chỉ vào được qua hai dòng chữ nhỏ ở Mục tiêu và Thiết lập. | High |
| I3 | Năm tab là bốn "kho dữ liệu" và một "hũ". Không tab nào là "việc cần làm". App tổ chức theo loại dữ liệu, chưa theo việc người dùng muốn làm. | Medium |
| I4 | Tên gọi lệch nhau: tab "Tôi" là hũ; `/toi` là thiết lập; "kẹo" và "hạt đường" dùng lẫn; "nếp" và "thói quen". | Medium |

## 2.4 Insights

Hiện có ba thứ gần với insight:

- **Xu hướng một chiều** trong từng trụ (lãng phí tuần này so 4 tuần trước, tài sản ròng so tháng trước).
- **Cảnh báo lúc ghi** khi vượt ngân sách hoặc vượt mức tự đặt. Thiết kế đúng: báo lúc còn đổi được ý.
- **Thẻ Giành lại:** insight liên trụ duy nhất (lãng phí giảm → giờ cho mục tiêu).

Chưa có insight nào thuộc loại Founder nêu: "giải trí tăng mà mục tiêu đứng yên", "đặt nhiều mục tiêu mà ít hành động", "giai đoạn khó mà vẫn giữ được thói quen". Lý do không phải thiếu thuật toán mà **thiếu dữ liệu nối**: chừng nào mục tiêu chưa có tiến độ (D1) và giờ chưa biết mục tiêu (B3), các câu đó không tính được.

Một insight tính được ngay với dữ liệu hiện có: **tuần có hạt muối mà thói quen vẫn đạt.** Cả hai bảng đã có ngày.

## 2.5 UX/UI

**Được:**
- Bảng màu có luật viết ra và có script kiểm (`check-colors.mjs`): tương phản chữ, và từ hôm nay so từng cặp ô trong cùng biểu đồ.
- Giọng văn nhất quán: không trách, không đỏ, thiếu số thì nói thiếu chứ không điền 0.
- Trạng thái trống có câu hướng dẫn cụ thể ("Hũ còn trống. Gõ một dòng…").

| # | Vấn đề | Mức |
|---|---|---|
| U1 | `styles/tokens.css` dài 3.405 dòng, chứa cả token lẫn CSS của từng màn. Song song đó nhiều màn dùng `style={{…}}` trực tiếp (TabBar, JarScreen). Hai cách cùng tồn tại nên sửa một kiểu dáng phải tìm ở hai nơi. | High |
| U2 | Không có thang chữ và thang khoảng cách đặt tên. Cỡ chữ viết số trực tiếp (11, 12, 13, 13.5, 15, 17, 18, 19, 26px xuất hiện chỉ riêng ở thẻ Cuộc sống). | Medium |
| U3 | Trợ năng: cả mã chỉ có 2 chỗ `:focus-visible`, không có `prefers-reduced-motion`, không có chế độ tối. Chưa kiểm bằng trình đọc màn hình. Ngày của từng hạt trong dòng thời gian giờ chỉ nằm ở `title`, điện thoại không xem được. | Medium |
| U4 | Trạng thái lỗi mạng chưa nhất quán: nhiều lệnh tải dùng `.catch(() => [])`, tức là lỗi biến thành "không có dữ liệu". Người dùng không phân biệt được "chưa ghi gì" với "mất mạng". | High |
| U5 | Hôm nay màu hạt và màu biểu đồ đổi năm lần trong một buổi. Dấu hiệu là thiếu một bảng màu chốt trước, không phải thiếu tay nghề chỉnh. | Medium |
| U6 | Hình cái hũ: hiện ở thẻ Cuộc sống, biểu tượng tab, và màn Hũ. Mức này vừa đủ. Không nên thêm. | — |

## 2.6 Giữ chân

Bộ mô phỏng trước đây của dự án đã kết luận "giữ chân là chỗ thắt". Audit này đồng ý, và chỉ ra vì sao:

| Lý do quay lại | Có chưa |
|---|---|
| Ghi nhanh một câu | Có, tốt |
| Lời nhắc tự đặt (tối đa 3) + thông báo đẩy | Có |
| Hạt muối hỏi lại sau 42 ngày | Có, độc đáo |
| Đánh dấu thói quen hôm nay | Có nhưng chôn sâu (E1) |
| Thấy mục tiêu tiến lên | **Không** (D1) |
| Nhìn lại tuần | **Không** |
| Nhìn lại tháng, năm | **Không** |

Hiện Mira **yêu cầu** người dùng mỗi ngày (ghi) nhiều hơn **trả lại** cho họ mỗi ngày. Thứ trả lại (biểu đồ) cần hai tuần dữ liệu mới có nghĩa. Vòng nhìn lại tuần là thứ trả lại sớm nhất có thể làm.

## 2.7 Kỹ thuật và dữ liệu

**Được:** monorepo tách `contract` / `api-client` / `be` / `web`; kiểu dữ liệu chung một nguồn; 211 test web và 211 test BE; xoá mềm khắp nơi; migration đánh số; có giới hạn tần suất; `chat_log` được coi là bảng riêng tư nhất; có xuất, nhập và xoá tài khoản.

| # | Vấn đề | Mức |
|---|---|---|
| T1 | **API chạy trên một máy tính cá nhân qua đường hầm.** Máy tắt là sản phẩm tắt. Tôi không tìm thấy lịch sao lưu Postgres trong repo. Với dữ liệu đời tư, đây là rủi ro lớn nhất. | Critical |
| T2 | `user_id` cho phép NULL ở các bảng `goal`, `habit`, `habit_check`, `moment`, `money`, `time_entry` (di sản từ thời một người dùng). Một câu lệnh quên điều kiện `user_id` sẽ không bị cơ sở dữ liệu chặn. | High |
| T3 | Tám bảng cũ không còn mã nào đọc: `expense`, `health`, `item`, `letter`, `mood`, `space`, `weight_on_mind`, `work_load`. Bảng `goal` còn cột `cost_amount_per_month` không có trong contract. | Low |
| T4 | Web không có bộ nhớ đệm dữ liệu: mỗi lần đổi tab là tải lại. Chưa đo, nhưng trên mạng yếu sẽ thấy. `ChatScreen.tsx` dài 981 dòng, tải 8 nguồn song song. | Medium |
| T5 | Token đăng nhập nằm trong `localStorage`. Mã đã ghi rõ đây là đánh đổi có chủ ý. Chấp nhận được ở quy mô hiện tại; cần xem lại nếu thêm nội dung bên thứ ba. | Low |
| T6 | Không có test đầu-cuối. Mọi kiểm tra giao diện hôm nay đều làm tay. | Medium |

**Kiến trúc có đỡ được việc nối năm trụ không?** Có. Bốn mối nối đề xuất ở mục 3.1 đều là **thêm cột cho phép NULL hoặc thêm bảng**, không sửa cột cũ, không cần chuyển dữ liệu. Contract chung một nguồn nên thêm trường là thấy ngay chỗ nào chưa xử lý.

---

# GIAI ĐOẠN 3 — ĐỀ XUẤT

## 3.1 Kiến trúc sản phẩm

Giữ đúng sơ đồ Founder gửi, thêm các mũi tên dữ liệu còn thiếu:

```
                    TẦM NHÌN  (một đoạn chữ cho mỗi mảng đời)
                        │
        ┌───────────────┼───────────────┐
   THỜI GIAN        MỤC TIÊU        TÀI CHÍNH
   (nguồn lực)   đích · hiện tại    (nguồn lực)
        │         · vì sao              │
        └──── ① ───────┼────── ② ───────┘
                   THÓI QUEN
                  (hành động)
                        │ ③
                  HÀNH TRÌNH   kẹo · muối · hạt giống ── ④ ──▶ mục tiêu
                        │
                   NHÌN LẠI    tuần · tháng · năm ──▶ điều chỉnh mục tiêu
```

Bốn mối nối, mỗi mối trả lời một câu:

| | Mối nối | Câu nó trả lời | Thay đổi dữ liệu |
|---|---|---|---|
| ① | Giờ → Mục tiêu | "Tuần này tôi đã dành mấy giờ cho mục tiêu này, so với dự định?" | `time_entry.goal_id` (NULL được). Tự điền khi danh mục giờ trùng thói quen của mục tiêu. |
| ② | Mục tiêu → Tài chính | "Còn bao lâu tới 5 tỷ?" | `goal.metric` (tài sản ròng, quỹ dự phòng, dư nợ, hoặc tự nhập) + `goal.target_value`. Hiện tại lấy thẳng từ Tài chính. |
| ③ | Thói quen ↔ Giờ | "Ghi 'chạy bộ 30 phút' thì thói quen tự được đánh dấu." | `habit.category_id` (NULL được). Gộp dần khái niệm nếp và thói quen. |
| ④ | Hạt giống → Mục tiêu | "Điều tôi ước đã thành việc tôi làm chưa?" | `goal.seed_moment_id` (NULL được). Nút "Biến thành mục tiêu" trên hạt giống. |

Và một thay đổi không phải mối nối nhưng là nền của tất cả: **mục tiêu có thêm `why` (một câu), `target_value`, `unit`.**

**Tác động:** bốn migration, đều thêm cột NULL được. Không sửa dữ liệu cũ. Mục tiêu cũ tiếp tục chạy như hiện nay.

## 3.2 Kiến trúc thông tin

Giữ năm tab, đổi vai hai tab:

| Hiện tại | Đề xuất | Lý do |
|---|---|---|
| Nhật ký | **Hôm nay** | Vẫn là nơi gõ. Thêm phần "hôm nay": thói quen cần đánh dấu, lời nhắc. |
| Thời gian | Thời gian | Giữ. |
| Tài chính | Tài chính | Giữ. |
| Mục tiêu | Mục tiêu | Giữ. Thói quen vẫn quản lý ở đây, nhưng đánh dấu ở Hôm nay. |
| Tôi (hũ) | **Hành trình** | Hũ + Nhìn lại + Chỉ số. Đây là "Life Journey" và "Life Insights" trong sơ đồ. Thiết lập ở nút ⋯. |

Tôi **không** đề xuất thêm tab thứ sáu cho Thói quen hay Insights. Năm tab là giới hạn dùng một tay; thói quen thuộc về "hôm nay", insight thuộc về "nhìn lại".

Điều này đảo lại một quyết định hôm nay (đổi nhãn tab cuối thành "Tôi"). Lý do: "Tôi" không nói bên trong có gì, còn sơ đồ của Founder gọi đúng khối này là Life Journey. Đây là đề xuất, Founder quyết.

## 3.3 Màn Hôm nay

Một màn, cuộn được, ô gõ đứng yên ở đáy. Từ trên xuống:

1. **Một dòng hướng đi:** mục tiêu dài hạn đang theo, và nó đang ở đâu so với đích. Một dòng, không phải thẻ.
2. **Thẻ Cuộc sống** (đã có): hũ tháng này, % ngọt, ba ô số.
3. **Hôm nay:** các thói quen chưa đánh dấu, chạm để đánh dấu. Xong hết thì khối này thu lại thành một dòng.
4. **Dòng chat** (đã có) và chip mẫu.

Thứ **không** đưa vào: biểu đồ, điểm sức khoẻ tài chính, danh sách mục tiêu. Mỗi thứ đó đã có màn riêng, và màn này phải đọc xong trong năm giây.

Trả lời bảy câu của Founder ở mục 5:

| Câu | Ở đâu trên màn |
|---|---|
| Đang hướng đến gì | Dòng 1 |
| Hôm nay cần làm gì | Khối 3 |
| Dùng thời gian ra sao | Ô "bản thân tuần", "lãng phí tuần" |
| Tài chính thế nào | Ô "tháng tự do" |
| Thói quen nào đang giữ | Khối 3 |
| Đã trải qua gì | Cái hũ |
| Tiến bộ đến đâu | Dòng 1 + mũi tên % ở ba ô |

## 3.4 Nhìn lại và Insights

**Nhìn lại tuần** (mỗi tuần một lần, tự hiện vào sáng thứ hai, bỏ qua được):

- Tuần qua trong bốn con số: giờ theo nhóm, tiền lãng phí, thói quen đạt, hạt trong hũ.
- Mỗi mục tiêu đang chạy: tiến hay đứng yên.
- **Tối đa hai câu nhận xét liên trụ**, chỉ hiện khi dữ liệu đủ.
- Một câu hỏi cuối: "Tuần tới giữ nguyên, hay đổi gì?" Dẫn thẳng tới sửa mục tiêu, thói quen.

**Luật cho câu nhận xét** (để không phán xét, không suy diễn):

1. Chỉ nói điều hai con số cùng cho thấy. "Tuần này lãng phí tăng 3 giờ; giờ cho mục tiêu 'Chạy 5km' giảm 2 giờ." Không viết "vì".
2. Không nói về cảm xúc. Hạt muối là sự kiện người dùng tự ghi, không phải chẩn đoán.
3. Thiếu dữ liệu thì im. Luật có sẵn của dự án: bỏ tuần ghi thưa, không trách tuần nặng.
4. Ưu tiên câu ghi nhận trước câu cảnh báo. "Tuần có hai hạt muối, bạn vẫn giữ đủ ba buổi chạy."

Sáu mẫu nhận xét đầu tiên chính là sáu ví dụ ở mục 6 của bản yêu cầu. Bốn trong số đó cần mối nối ① và mục tiêu có tiến độ; hai cái làm được ngay.

## 3.5 Hệ thiết kế

Không đổi ngôn ngữ thiết kế: nó đã đúng hướng (tối giản, trưởng thành, không giống dashboard doanh nghiệp). Việc cần làm là **chốt và dọn**:

1. **Chốt bảng màu một lần**, viết thành một trang: màu nào cho trụ nào, màu nào cho hạt nào, màu nào chỉ dành cho cảnh báo. Mọi đổi màu sau đó đi qua trang này.
2. **Thang chữ 6 bậc và thang khoảng cách 6 bậc**, đặt tên, thay cho số viết trực tiếp.
3. **Tách `tokens.css`:** một file token, mỗi màn một file CSS. Bỏ dần `style={{…}}`.
4. **Bốn trạng thái cho mọi khối dữ liệu:** đang tải, trống, lỗi (khác với trống), có số.
5. **Trợ năng tối thiểu:** viền focus cho mọi phần tử chạm được; tôn trọng `prefers-reduced-motion`.

## 3.6 Lộ trình

Cỡ việc: S (dưới một ngày), M (vài ngày), L (hơn một tuần). Đây là ước lượng thô của tôi, chưa tính thời gian Founder duyệt.

**Đợt 0 — nền (làm trước mọi thứ)**

| Việc | Cỡ | Gỡ vấn đề |
|---|---|---|
| Viết lại `00-vision.md`, `12-mo-hinh-mira.md` theo năm trụ | S | Mâu thuẫn tầm nhìn |
| Sao lưu Postgres tự động hằng ngày, thử khôi phục một lần | S | T1 |
| `user_id` NOT NULL ở sáu bảng (sau khi kiểm không còn hàng NULL) | S | T2 |
| Phân biệt "lỗi tải" với "không có dữ liệu" | M | U4 |

**Đợt 1 — mục tiêu có ruột**

| Việc | Cỡ | Gỡ vấn đề |
|---|---|---|
| Mục tiêu thêm "vì sao", đích, đơn vị, tiến độ | M | D1 |
| Mục tiêu tài chính lấy số từ Tài chính, tính "còn bao lâu" | M | C1, mối nối ② |
| Một đoạn tầm nhìn cho mỗi mảng đời | S | D3 |
| Hạt giống → "Biến thành mục tiêu" | S | A1, mối nối ④ |

**Đợt 2 — hằng ngày**

| Việc | Cỡ | Gỡ vấn đề |
|---|---|---|
| Thói quen hiện và đánh dấu được ở màn Hôm nay | M | E1, I1 |
| Thói quen gắn danh mục giờ; ghi giờ tự đánh dấu | M | E2, mối nối ③ |
| Giờ gắn mục tiêu; mục tiêu hiện "dự định so với thực tế" | M | B2, B3, mối nối ① |

**Đợt 3 — nhìn lại**

| Việc | Cỡ | Gỡ vấn đề |
|---|---|---|
| Nhìn lại tuần, hai mẫu nhận xét đầu | L | A2, giữ chân |
| Tab cuối thành Hành trình: Hũ + Nhìn lại + Chỉ số | M | I2, A4 |
| Bốn mẫu nhận xét còn lại; nhìn lại tháng, năm | L | Insights |

**Đợt 4 — dọn**

Tách CSS, thang chữ, trợ năng, test đầu-cuối, gỡ tám bảng cũ. Làm xen kẽ, không chặn đợt nào.

**Việc tôi đề xuất KHÔNG làm:** thêm tab; streak và huy hiệu; AI viết nhận xét tự do (trái luật "chỉ nói điều số liệu cho thấy"); gắn từng khoản chi vào mục tiêu; đổi bốn nhóm giờ thành sáu (xem câu hỏi 1 dưới đây).

## 3.7 Ba quyết định cần Founder

1. **Bốn nhóm giờ và sáu mảng đời (B1).** Hai cách: (a) giữ bốn nhóm, cho mỗi *danh mục giờ* thuộc một mảng đời; (b) đổi nhóm giờ thành sáu mảng + lãng phí. Tôi nghiêng về (a): không đụng dữ liệu cũ, không bắt người dùng học lại. Cái giá: thêm một khái niệm.
2. **Thói quen và nếp (E2).** Gộp thành một ("thói quen", có thể kèm số phút) hay giữ hai? Tôi nghiêng về gộp. Cái giá: phải chuyển dữ liệu nếp, là thay đổi nghiệp vụ lớn nhất trong tài liệu này.
3. **Tên tab cuối (A4).** "Tôi" (vừa đổi hôm nay) hay "Hành trình"?

## 3.8 Cải tiến giao diện an toàn, làm được ngay nếu Founder đồng ý

Không đụng nghiệp vụ, không đụng dữ liệu:

- Đưa link Chỉ số lên thành một thẻ ở tab cuối (I2).
- Việt hoá bốn chặng của trang Hành trình (D4).
- Thống nhất chữ "kẹo" và "hạt đường" về một (I4).
- Chạm vào hạt trong dòng thời gian thì hiện ngày và câu chuyện, thay cho `title` (U3).
- Thêm viền focus và `prefers-reduced-motion` (U3).

Tôi chưa làm việc nào trong danh sách này.

---

## Phụ lục — Năm câu hỏi cuối, chấm theo hiện trạng

| Câu hỏi | Trả lời được chưa | Thiếu gì |
|---|---|---|
| 1. Tôi đang sống như thế nào? | Phần lớn | Nhìn lại tuần, năm |
| 2. Thời gian và tiền của tôi đang đi đâu? | Được | — |
| 3. Tôi thực sự muốn gì? | Một nửa | Tầm nhìn bằng chữ, "vì sao" của mục tiêu |
| 4. Tôi đang làm gì để đạt được điều đó? | Yếu | Thói quen ở Hôm nay, giờ gắn mục tiêu |
| 5. Cuộc đời tôi đang thay đổi như thế nào? | Chưa | Tiến độ mục tiêu, vòng nhìn lại |

Mira trả lời tốt câu 2, là câu nó được sinh ra để trả lời. Ba câu sau là phần mới của tầm nhìn, và là nơi toàn bộ lộ trình trên hướng tới.

---

## Quyết định của Founder sau khi đọc (28/11/2026)

- **Việc 1:** đồng ý. `00-vision.md` và mục 1 của `12-mo-hinh-mira.md` đã viết lại.
- **Tên tab:** tab đầu là "Hôm nay" (chỉ đổi nhãn), tab cuối là "Hành trình", có thanh điều hướng Hũ | Chỉ số. Đã lên bản live.
- **Nguyên tắc kế thừa toàn bộ:** không bỏ hay viết lại màn, khái niệm, dữ liệu nào đang có. Hệ quả: câu hỏi 1 và 2 ở mục 3.7 đóng lại theo hướng **không đổi** (giữ bốn nhóm giờ; không gộp thói quen với nếp, chỉ nối chúng).
- **Việc 2, 3, 4, 5:** mở rộng concept trước khi duyệt. Bản concept, kèm bản đồ mười mối nối và bảng kế thừa từng màn: `concept/mira-concept-nam-tru.html`.
- **Giữ chân:** Founder không đặt việc này lên trước; người dùng thật sẽ cho biết. Điểm giữ chân trong các bảng so sánh là ước lượng, không dùng để chọn việc.
- **Giao diện:** đồng ý mọi cải tiến giúp app nói rõ hơn. Mục 3.8 đã làm (28/11/2026):
  - Chỉ số: vào bằng thanh Hũ | Chỉ số ở tab Hành trình (I2).
  - Trang "Hành trình của tôi" đổi tên thành "Con đường mục tiêu"; bốn chặng thành Tầm nhìn, Mục tiêu, Lộ trình, Tiến độ (D4).
  - Chú giải thẻ Cuộc sống: Founder chốt giữ chữ "đường" (I4 để nguyên có chủ ý).
  - Chạm vào hạt trong dòng thời gian thì hiện ngày và câu chuyện (U3).
  - Viền focus khi đi bằng bàn phím, và tắt hiệu ứng khi máy đã tắt chuyển động (U3).
- **Thêm (28/11/2026), theo lời Founder "fix đi":**
  - U4: lệnh đọc hỏng vì mất mạng hay máy chủ lỗi thì hiện dải "Không tải được số liệu. Màn này có thể đang thiếu, không phải bạn chưa ghi." kèm nút Thử lại. Máy chủ trả 4xx ("không có") thì không báo. Mã: `lib/netIssue.ts`, `ui/NetNotice.tsx`.
  - U2: 26 cỡ chữ gom về mười bậc `--fs-2xs` … `--fs-4xl` trong `tokens.css`. Cỡ trình bày 30–40px để nguyên.
- **Màn chào dựng lại (28/11/2026):** năm trang theo năm trụ và tên tab mới; số trên thẻ là của tài khoản demo "anh Minh", có nhãn "Ví dụ".
- **Làm quen:** concept mới `concept/mira-concept-lam-quen.html`. Hỏi khung thường ngày (đi làm, ngủ, thu nhập, khoản cố định) và điều ưu tiên, thay cho tám câu về "hôm nay". Chờ duyệt.
