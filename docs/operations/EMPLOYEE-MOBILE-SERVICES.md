# Các màn hình Khub HRM bổ sung

Code theo yêu cầu tiếp tục hoàn thiện ảnh, ngày30/11/2026. Bản trước chỉ có phần chính; đợt này có backend mới và migration0044. [ADR026](../architecture/ADR-026-EMPLOYEE-MOBILE-SERVICES.md) ghi phạm vi và quyền.

## Lối vào để thử

| Màn hình | Đường dẫn | Có thể thử |
|---|---|---|
| Tin nhắn | `/employee/messages` | Tạo tin cá nhân, tạo nhóm, chọn người cùng chi nhánh, gửi văn bản, phân trang tin cũ, mở kênh thông báo |
| Nhật ký ca | `/employee/history` | Mở phiên, xem giờ vào/ra theo server, trạng thái duyệt, sự kiện xác minh, chia sẻ tóm tắt ca |
| Sau vào/ra ca | `/attendance` | Modal kết quả chỉ hiện khi proofAPI đã lưu, mở nhật ký; thiếu cấu hình vẫn báo lỗi thật |
| Yêu cầu | `/employee/requests` | Tạm ứng, trao đổi điều chỉnh lương, góp ý/báo lỗi; xem lịch sử, hủy ownpending |
| Chủ cơ sở | Sidebar Yêu cầu nhân viên | Chấp thuận/từ chối có lý do và version; không tự tạo giao dịch tiền hoặc đổi đơn giá |
| Lương cá nhân | `/employee/pay` | Đơn giá theo ngày hiệu lực, liên kết phiếu lương, đề nghị tạm ứng/điều chỉnh |
| Cá nhân | `/employee/account` | Đổi chi nhánh được phép, nền giấy/trắng lưu local theo user, bảo mật, góp ý, giới thiệu/chia sẻ app, cài app |
| Thông báo | `/notifications` | Thông báo tin nhắn/yêu cầu, link đến luồng tương ứng, kết quả công và xác nhận phiếu lương hiện có |

Tin nhắn nhóm không cho owner tự đọc nếu không là thành viên. Danh sách người nhận chỉ ID/tên, không lộ hồ sơ, lịch hoặc lương. Người ngoài chi nhánh/ngoài nhóm không đọc được. Nhân viên archived bị chặn. Thăm dò5s khi mở tin/10s danh sách, không push hệ điều hành hoặc dịch vụ nhắn bên ngoài. Chưa có file/voice, thêm/xóa thành viên hoặc tìm toàn bộ lịch sử; paging đọc được lịch sử cũ.

Form gửi giữ clientkey khi retry cùng nội dung, backend unique và branchlock chặn gửi kép. Nếu đổi nội dung thì tạo key mới. Tin được gửi xong xóa nội dung composer. Nhóm được tạo bằng form chống submit kép; thành viên cố định ở đợt này.

**Tiền và chính sách:** các yêu cầu được lưu/xử lý thật nhưng approve không có nghĩa là đã trả tiền, không tạo khoản khấu trừ tạm ứng hoặc tăng lương. Đơn giá và chứng từ vẫn dùng quy trình lương hiện có. Lương đang giữ hiển thị trạng thái chưa có sổ riêng, không đổi số còn phải trả thành tiền giữ. Quy tắc tăng lương tự động, thưởng giới thiệu và cộng đồng mạng xã hội chưa có căn cứ/cấu hình nên không giả chức năng đó.

**Cài native:** displayname của Capacitor/Android/iOS đã đổi thành Khub HRM, BundleID giữ nguyên. Cần build/sync/cài lại native theo quy trình native riêng; APK đã tạo trước thay đổi chưa được coi là chứa UI/name mới. PWA tiếp tục dùng website hiện hành; không tự deploy hoặc kết nối điện thoại qua mạng mới trong đợt này.

Migration local0044 đã áp dụng và cấp quyền runtime cho ba bảng mới; không thêm mẫu tin nhắn/yêu cầu hoặc tiền vào database người dùng. Test PostgreSQL chạy database riêng `khub_mobile_services_test` qua `scripts/run-mobile-services-tests.py`. Evidence: [kiểm chứng](../verification/employee-services-2026-11-30/README.md).
