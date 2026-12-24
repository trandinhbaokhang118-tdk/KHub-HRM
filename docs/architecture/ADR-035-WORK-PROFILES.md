# ADR-035 · Một tài khoản có nhiều nơi làm việc

Ngày 25/12/2026. Chấp nhận theo yêu cầu nhân viên được làm thêm tại chi nhánh khác và mở công ty riêng. Bổ sung ADR-008.

## Quyết định

Một lần đăng nhập có thể gắn với nhiều hồ sơ nhân viên và nhiều hồ sơ chủ công ty. Mỗi công ty có hồ sơ chủ riêng, kể cả khi cùng một người sở hữu. Công ty có thể có nhiều chi nhánh. Mỗi chi nhánh có một ngữ cảnh làm việc cho tài khoản. Không tự liên kết theo email, không cấp admin qua luồng này.

Migration 0096 thêm khóa ngoại users.account_id. Dòng gốc giữ đăng nhập, mật khẩu, MFA và phiên hiện có. Các dòng liên kết dùng định danh nội bộ, không đăng nhập trực tiếp. Mỗi hồ sơ giữ quan hệ nhân viên hoặc sở hữu, quyền, dữ liệu nghiệp vụ và audit riêng. Dữ liệu cũ giữ nguyên. Downgrade dừng khi còn hồ sơ liên kết.

Migration 0097 bỏ chỉ mục uq_workplace_owner. Mỗi lần tạo khóa tài khoản đăng nhập và kiểm tra tên trong danh sách công ty người đó sở hữu, không phân biệt hoa thường. Trùng tên trả 409, tên của công ty do người khác sở hữu không chặn thao tác. Downgrade dừng nếu nhiều hồ sơ chủ liên kết cùng tài khoản.

## Giao diện và API

- GET /api/v1/workplaces liệt kê nơi làm việc được phép truy cập. Khi chuyển nơi làm việc, máy khách gửi X-Branch-ID. Backend chọn hồ sơ và kiểm tra quyền trên từng yêu cầu.
- POST /api/v1/workplaces/join nhận invitation từ người đã đăng nhập. Phải kiểm tra lại người cấp, hồ sơ, email nếu có, hạn, trạng thái và chống dùng lại mã. Nhận lời mời giữ nguyên nơi làm cũ.
- POST /api/v1/workplaces/company nhận company_name và owner_name. Trả về chi nhánh đầu tiên cần thiết lập. Người dùng có thể quay lại nơi làm cũ trong lúc thiết lập.
- Ngừng một hồ sơ nhân viên không khóa các nơi khác. Không cấp hoặc dùng mã khôi phục do chủ cơ sở cấp cho tài khoản nhiều hồ sơ.

## Tính nhất quán

Khi kiểm tra lịch, ánh xạ ca đã công bố ở chi nhánh khác về nhân viên tại chỗ để xét thời gian và nghỉ giữa ca. Khóa tài khoản theo thứ tự cố định khi công bố. Kiểm tra ca chấm công đang mở theo tài khoản. Kết ca tại nơi đã vào ca. Các quy tắc duyệt công và tính lương giữ nguyên.

[Xem kiểm thử cục bộ](../verification/workplaces-2026-12-25/README.md).
