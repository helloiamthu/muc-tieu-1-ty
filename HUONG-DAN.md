# Mục tiêu của Thu và Nam: hướng dẫn cài đặt

## 1. Tạo Google Sheet làm nơi lưu dữ liệu (khoảng 5 phút)

1. Vào https://sheets.new và đặt tên, ví dụ `Muc tieu 1 ty`.
2. Chọn menu **Tiện ích mở rộng → Apps Script**.
3. Xoá hết code mẫu, dán toàn bộ nội dung file `apps-script.gs`.
4. Sửa dòng `const PIN = '2468';` thành mã riêng của hai bạn, rồi bấm **Lưu**.
   - Muốn chạy thử thì ở ô chọn hàm trên thanh công cụ, chọn **`kiemTra`** rồi bấm **Chạy**. Không chọn `doGet`, vì hàm này chỉ chạy được khi có người mở link web. Nếu chạy ổn, phần nhật ký hiện `OK` và Sheet có thêm 2 tab.
5. Bấm **Triển khai → Tùy chọn triển khai mới**:
   - Bấm biểu tượng bánh răng và chọn loại **Ứng dụng web**.
   - **Thực thi với tư cách:** Tôi.
   - **Người có quyền truy cập:** Bất kỳ ai.
   - Bấm **Triển khai**, cấp quyền khi Google hỏi. Nếu thấy "Google chưa xác minh ứng dụng này", chọn **Nâng cao → Đi tới … (không an toàn)**. Đây là script của chính bạn nên không sao.
6. Chép **URL ứng dụng web** (link kết thúc bằng `/exec`).

> Sau này nếu sửa code Apps Script, hãy vào **Triển khai → Quản lý các bản triển khai → Sửa → Phiên bản mới**. Làm vậy thì link giữ nguyên.

## 2. Kết nối web

1. Mở web, bấm **Cài đặt** rồi dán link `/exec` và nhập mã PIN. Nếu muốn, sửa mục tiêu, ngày bắt đầu và tên. Cuối cùng bấm **Lưu**.
2. Bấm **Chia sẻ** để chép link đã kèm sẵn kết nối và gửi riêng cho Nam. Nam mở link một lần là máy Nam sẽ nhớ kết nối.

## 3. Cập nhật code Apps Script (khi có bản mới)

1. Chép lại toàn bộ `apps-script.gs` và dán đè code cũ.
2. **Điền lại PIN và TELEGRAM_TOKEN**, vì code trên GitHub để trống các giá trị này. Chỉ điền trong Apps Script, **không sửa trên GitHub**.
3. Chọn hàm `kiemTra` rồi bấm **Chạy**. Nếu Google xin thêm quyền thì bấm cho phép.
4. Vào **Triển khai → Quản lý các bản triển khai → bút chì → Phiên bản mới → Triển khai**.

## 4. Bot Telegram: báo tin và nhập Góp/Chi ngay trong nhóm

**Cài đặt (làm 1 lần):**

1. Nhắn **@BotFather**, gõ `/newbot` để tạo bot và nhận **token**. Nếu đã có bot thì dùng `/revoke` để lấy token mới.
2. Vẫn trong cuộc trò chuyện với @BotFather, gõ `/setprivacy`, chọn bot của bạn, rồi chọn **Disable**. Bước này cho phép bot đọc tin thường như `+5tr`. Nếu bỏ qua, bot chỉ đọc được các lệnh bắt đầu bằng `/`.
3. Tạo nhóm Telegram gồm Thu và Nam, rồi **thêm bot vào nhóm**. Nếu bot đã có trong nhóm từ trước bước 2, hãy xoá bot ra rồi thêm lại.
4. Trong Apps Script:
   - Điền `PIN` và `TELEGRAM_TOKEN`, rồi bấm **Lưu**.
   - Ở ô chọn hàm, chọn **`batBot`** rồi bấm **Chạy**, và cho phép khi Google xin quyền. Nhật ký phải hiện `OK, đã bật bot …`.
   - Bước này không cần triển khai lại. Từ giờ Apps Script tự kiểm tra tin mới mỗi phút.
5. Trong nhóm Telegram, gõ `/ketnoi <mã PIN>`. **Chờ tối đa 1 phút**, bot sẽ trả lời "Đã kết nối nhóm này". Muốn bot trả lời ngay thì bấm Chạy hàm `pollTelegram`.

> Cách phụ: hàm `caiWebhook` cho bot trả lời tức thì, nhưng phải điền `WEBAPP_URL` và triển khai phiên bản mới mỗi lần sửa code. Nếu không cần trả lời tức thì, dùng `batBot` cho đơn giản.

**Cách dùng trong nhóm:**

| Gõ | Kết quả |
|---|---|
| `+5tr lương` | Ghi một khoản góp 5.000.000 ₫ cho người nhắn |
| `-200k ăn tối` | Ghi một khoản chi 200.000 ₫ cho người nhắn |
| `+1,5tr #Nam` | Ghi hộ khoản góp cho Nam (thêm `#Thu` hoặc `#Nam` để ghi cho người kia) |
| `/toila Thu`, `/toila Nam` | Cho bot biết bạn là ai. Chỉ cần làm 1 lần, khi tên Telegram không có chữ Thu/Nam |
| `/gop 5tr …`, `/chi 200k …` | Cách ghi khác, cho kết quả giống `+` / `-` |
| `/tongket` | Xem tiến độ hiện tại |
| `/xoa` | Xoá khoản vừa nhập gần nhất |
| `/huongdan` | Xem lại cách dùng |

- Ngày của khoản ghi qua bot là ngày hôm nay. Muốn đổi ngày thì xoá khoản đó và nhập lại trên web.
- Web và bot chỉ có hai người là **Thu** và **Nam**. Bot tự nhận ra ai đang nhắn nếu tên Telegram có chữ Thu hoặc Nam; nếu không, bot sẽ hỏi lại và bạn trả lời bằng `/toila`.
- Nếu Sheet có dòng ghi tên lệch (như `thu`, `Thu Phạm`), chạy hàm `chuanHoaTen` một lần để sửa tất cả về đúng Thu hoặc Nam.
- Mỗi khi có người thêm hoặc xoá khoản, dù trên web hay trong bot, nhóm đều nhận tin báo kèm tổng tiền và ngày dự kiến đạt mục tiêu.

**Bot không trả lời?** Chạy hàm **`kiemTraBot`** rồi xem nhật ký. Nhật ký cho biết token đúng chưa, bot đã bật chưa, bot có đọc được tin thường không, và nhóm đã kết nối chưa.

> Messenger không làm được kiểu này: muốn bot gửi tin trên Messenger thì phải có Trang Facebook và app được Meta duyệt.

## 5. Lưu ý

- Ai có link kèm PIN đều nhập và xoá được dữ liệu, nên chỉ gửi riêng cho nhau.
- Dữ liệu nằm trong Sheet của bạn (hai tab `GiaoDich` và `CaiDat`), có thể xem và sửa trực tiếp ở đó.
- Có thể nhập tiền nhanh: `5tr`, `500k`, `1,5tr`, `12.000.000`. Chọn **Góp vào** hoặc **Chi ra** trước khi bấm Thêm.
- Khoản chi bị trừ vào số tiền hiện có, nên cũng làm thay đổi ngày dự kiến đạt mục tiêu.
- Cách tính dự kiến: lấy (tổng góp − tổng chi) chia cho số ngày kể từ ngày bắt đầu để ra tốc độ trung bình, rồi lấy số tiền còn thiếu chia cho tốc độ đó.
- Token Telegram chỉ nằm trong Apps Script của bạn, không đưa lên GitHub. Đừng dán token vào file trên GitHub.
