# Khub HRM trên điện thoại

Mở website KHub, đăng nhập tài khoản nhân viên thông thường. `/employee` là trang Hôm nay; tài khoản quản lý/owner/admin vẫn có giao diện theo quyền hiện có.

- **Hôm nay:** trạng thái phiên chấm công đang mở từ server, ca công bố sắp tới, số giờ công đã duyệt trong tháng và công việc được giao. Đồng hồ được ghi nhãn giờ thiết bị, không dùng làm bằng chứng giờ vào/ra.
- **Chấm công:** `/attendance` có Vào/ra ca, Bảng công, Yêu cầu. Mở Thiết lập thiết bị và xác minh để đăng ký/thu hồi passkey hoặc hồ sơ camera theo chính sách cơ sở. Giữ xác minh và API hiện có; thiếu cấu hình/provider thì hiển thị trạng thái thật.
- **Bổ sung công:** Tiện ích → Bổ sung công hoặc tab Yêu cầu → Đề nghị bổ sung công. Khai thời gian đã làm và căn cứ; công chờ duyệt không được cộng vào lương.
- **Tiện ích:** lịch, đăng ký ca, nghỉ phép, đổi ca, công việc, lương, hợp đồng và thông tin nội bộ theo API/phân quyền có sẵn.
- **Thông báo:** hộp thư cá nhân, đánh dấu đã đọc và xác nhận phiếu lương theo luồng hiện có. Đây không phải dịch vụ chat mới.
- **Cá nhân:** hồ sơ, bảo mật, thiết bị, cài đặt, cài app và đăng xuất thật có phản hồi lỗi.

PWA có tên cài **Khub HRM**, dùng icon KHub hiện hữu. Trên Android chọn Cài ứng dụng/Thêm vào màn hình chính; iPhone dùng Chia sẻ → Thêm vào màn hình chính. Cài từ địa chỉ HTTPS có thể truy cập bằng điện thoại. Cơ chế cài phụ thuộc trình duyệt, không tự tạo APK/IPA từ thay đổi UI này. Trong workspace có luồng native/Wi-Fi riêng, kết quả build/thiết bị của luồng đó phải nghiệm thu riêng.

Không cache API/hồ sơ/lương hoặc gửi chấm công offline. GPS/passkey/camera trên thiết bị thật cần kiểm tra HTTPS, quyền người dùng và chính sách cơ sở. Không suy screenshot hoặc API fixture thành bằng chứng chấm công thật.

13 ảnh trong `asset/user_chamcong` chỉ dùng để hiểu nghiệp vụ; không nhập ảnh/logo/nội dung cá nhân vào sản phẩm. Giao diện mới dùng màu cam đất, xanh lá dịu, nền giấy, chữ Be Vietnam Pro và bố cục KHub. Đây là thay đổi thiết kế sản phẩm, không phải kết luận pháp lý về bản quyền.
