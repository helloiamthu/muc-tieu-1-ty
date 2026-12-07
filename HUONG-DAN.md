# Mục tiêu 1 tỷ: hướng dẫn cài đặt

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

## 3. Lưu ý

- Ai có link kèm PIN đều nhập và xoá được dữ liệu, nên chỉ gửi riêng cho nhau.
- Dữ liệu nằm trong Sheet của bạn (hai tab `GiaoDich` và `CaiDat`), có thể xem và sửa trực tiếp ở đó.
- Có thể nhập tiền nhanh: `5tr`, `500k`, `1,5tr`, `12.000.000`. Ghi số âm (`-2tr`) cho khoản rút ra.
- Cách tính dự kiến: lấy tổng đã góp chia cho số ngày kể từ ngày bắt đầu để ra tốc độ trung bình, rồi lấy số tiền còn thiếu chia cho tốc độ đó.
