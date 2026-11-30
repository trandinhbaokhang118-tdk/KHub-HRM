
## ADR-020 — Chấm công xác minh và công thức lương

Chấp nhận19/11/2026 theo yêu cầu hoàn thiện phần thiếu. Đơn giá giờ/tháng là thỏa thuận phiên bản bất biến; lương tháng chỉ dùng công thực đã duyệt chia công chuẩn, hệ số opt-in theo ngày, chi phí công đoàn doanh nghiệp tách khỏi tiền nhân viên. Preview fingerprint được kiểm tra lại trước ghi và chốt; không tự áp luật/ngày lễ/thuế.

Chấm công dùng WebAuthn UV required, nonce một lần gắn phiên đăng nhập/user/branch/assignment/action/policy, GPS mới và server timestamp; session mở độc quyền theo user. Passkey có thể đồng bộ và xác thực bằng PIN/vân tay/mặt tùy thiết bị, không bảo đảm khóa một phần cứng. GPS là tín hiệu client có thể giả. Không tin SSID hoặc timestamp tự chọn để tạo công.

Check-out tạo WorkCorrection nguồn thiết bị và dùng luồng duyệt độc lập hiện có (gồm nhiều bước nếu bật); không tự tạo ApprovedWork. Sự kiện gốc bất biến. Quên check-out cần kết thúc phiên dưới nhãn ngoại lệ, gửi khoảng công có lý do theo quy trình thủ công; không sửa sự kiện để giả có checkout.

Camera tùy policy dùng Amazon Rekognition Face Liveness và CompareFaces, SDK giao tiếp backend thật, capture qua Amplify FaceLivenessDetectorCore. Chỉ backend đọc kết quả; client không gửi boolean verified. Đăng ký mẫu cần consent, liveness và chủ cơ sở đối chiếu con người trước kích hoạt. Ảnh tham chiếu mã hóa, không vào prompt/log/pgAdmin; thu hồi/xóa hoặc hết hạn không được dùng. Thiếu provider/IAM/camera không bỏ qua nếu policy yêu cầu. Chủ cơ sở cần xác nhận thông báo/consent và UAT thiết bị thật trước vận hành.
