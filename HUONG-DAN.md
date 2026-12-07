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
2. **Điền lại PIN** (và TOKEN, CHAT_ID của Telegram nếu đã có), vì code trên GitHub để trống các giá trị này.
3. Chọn hàm `kiemTra` rồi bấm **Chạy**. Nếu Google xin thêm quyền thì bấm cho phép.
4. Vào **Triển khai → Quản lý các bản triển khai → bút chì → Phiên bản mới → Triển khai**.

## 4. Thông báo Telegram khi có khoản góp/chi

1. Trên Telegram, nhắn cho **@BotFather**, gõ `/newbot` và đặt tên cho bot (vd `ThuNam Muc Tieu`). Username của bot phải kết thúc bằng `bot`. BotFather sẽ gửi lại một **token** có dạng `7123456789:AAH...`.
2. Tạo **nhóm Telegram** gồm Thu và Nam, rồi thêm bot vừa tạo vào nhóm. Sau đó nhắn một tin bất kỳ trong nhóm, ví dụ `hello`.
3. Trong Apps Script, dán token vào `TELEGRAM_TOKEN`, bấm **Lưu**. Chọn hàm **`layChatId`** rồi bấm **Chạy**. Phần nhật ký sẽ hiện `CHAT_ID = -100...`; chép số đó, kể cả dấu `-`, vào `TELEGRAM_CHAT_ID`.
   - Nếu nhật ký báo chưa thấy tin nhắn: nhắn thêm một tin trong nhóm rồi chạy lại hàm.
4. Chọn hàm **`guiThuTelegram`** rồi bấm **Chạy**. Nhóm sẽ nhận được tin "Kết nối thông báo thành công".
5. **Triển khai phiên bản mới** như bước 4 ở mục 3.

Từ đó, mỗi khi ai thêm hoặc xoá một khoản, nhóm sẽ nhận tin có dạng:

```
💚 Thu góp 5.000.000 ₫
📝 Lương T12

💰 Tổng hiện có: 125.000.000 ₫ / 1.000.000.000 ₫ (12,5%)
🎯 Còn thiếu: 875.000.000 ₫
📅 Dự kiến đạt: 15/03/2028 (sớm hơn hạn ~9 tháng)
```

> Messenger không làm được kiểu này: muốn bot gửi tin trên Messenger thì phải có Trang Facebook và app được Meta duyệt.

## 5. Lưu ý

- Ai có link kèm PIN đều nhập và xoá được dữ liệu, nên chỉ gửi riêng cho nhau.
- Dữ liệu nằm trong Sheet của bạn (hai tab `GiaoDich` và `CaiDat`), có thể xem và sửa trực tiếp ở đó.
- Có thể nhập tiền nhanh: `5tr`, `500k`, `1,5tr`, `12.000.000`. Chọn **Góp vào** hoặc **Chi ra** trước khi bấm Thêm.
- Khoản chi bị trừ vào số tiền hiện có, nên cũng làm thay đổi ngày dự kiến đạt mục tiêu.
- Cách tính dự kiến: lấy (tổng góp − tổng chi) chia cho số ngày kể từ ngày bắt đầu để ra tốc độ trung bình, rồi lấy số tiền còn thiếu chia cho tốc độ đó.
- Token Telegram chỉ nằm trong Apps Script của bạn, không đưa lên GitHub. Đừng dán token vào file trên GitHub.
