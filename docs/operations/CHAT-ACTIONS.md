# Chat nhóm và kết quả chấm công

## Cập nhật ứng dụng
Migration 0066 thêm loại tin nhắn, nội dung tác vụ, dữ liệu tệp và trạng thái nhắc hẹn. Chạy migration bằng tài khoản migration trước khi chạy API/worker mới. Không reset database hoặc dùng fixture kiểm thử trên dữ liệu vận hành.

Nhóm có thể chỉ có người tạo; trò chuyện cá nhân vẫn cần hai người. Nền, tiêu đề, sự kiện tạo nhóm và tin nhắn hiển thị trên desktop/mobile. Không bịa số người trực tuyến.

## Năm tác vụ chat
- Chụp ảnh: mở camera/file picker tùy thiết bị và trình duyệt; nhận JPEG/PNG.
- Mở bộ sưu tập: chọn JPEG/PNG.
- Tài liệu: nhận PDF. Tệp tối đa 700.000 bytes; ảnh được đọc và tái mã hóa, PDF có mã hóa hoặc nội dung chủ động bị từ chối. Không nhận HTML, SVG, executable.
- Bình chọn: 2–10 lựa chọn khác nhau, mỗi lựa chọn tối đa 120 ký tự. Mỗi tài khoản một phiếu và có thể đổi lựa chọn; khóa giao dịch chống mất phiếu khi đồng thời.
- Nhắc hẹn: thời điểm có múi giờ trong tương lai, tối đa 366 ngày. Worker kiểm tra mỗi 60 giây và tạo thông báo trong ứng dụng cho thành viên còn đủ điều kiện. Đây không phải báo thức OS hay thông báo push ngoài hệ thống.

Tệp không có URL công khai. Đọc/tải tệp, xem nhóm và bỏ phiếu đều kiểm tra phiên, cơ sở và quyền cuộc trò chuyện. Retry cùng client_key và nội dung không tạo tin nhắn mới; nội dung khác trả 409. Nhắc hẹn dùng khóa dòng, cờ đã gửi và event_key chống gửi lặp.

## Kết quả chấm công
Hiển thị sau khi backend xác nhận. Giờ vào/ra và trạng thái lấy từ server. Thời gian ghi nhận chưa phải giờ công đã duyệt hoặc tiền lương. Không gắn nhãn Đúng giờ khi API chưa xác nhận. Khoảng cách chỉ hiển thị bucket có sẵn, không suy ra khoảng cách chính xác từ ảnh. Thêm ghi chú dẫn đến form bổ sung công hiện có. Chia sẻ dùng OS share/clipboard theo thao tác người dùng.

Giao diện dùng KHub và dữ liệu thực, không sao chép tên/số điện thoại hoặc thương hiệu iPOS trong ảnh. Chưa thêm ghi âm/cuộc gọi vì không có backend tương ứng, không dựng nút giả.

## API bổ sung
POST /api/v1/mobile/conversations/{cid}/messages: body/client_key cũ vẫn dùng được; thêm kind, options, due_at, filename, content_base64 theo loại.
GET /api/v1/mobile/conversations/{cid}/messages/{mid}/file: trả base64/metadata sau kiểm quyền, no-store.
PUT /api/v1/mobile/conversations/{cid}/messages/{mid}/vote: option là chỉ số lựa chọn.

## Kiểm chứng
PostgreSQL: backend/tests/test_chat_actions.py, test_employee_mobile.py, test_attendance_device.py; chỉ dùng TEST_DATABASE_URL riêng. Các fixture có TRUNCATE, không dùng database vận hành.
Browser: scripts/verify-chat-reference.mjs và scripts/verify-checkout-reference.mjs dùng dữ liệu tổng hợp tại localhost:5173. Checkout dùng passkey/GPS ảo CDP, không chứng nhận camera/Wi-Fi/thiết bị thật. Xem STATUS và evidence để biết kết quả thực tế.
