# ADR-026 — Trao đổi nội bộ và yêu cầu dịch vụ nhân viên

30/11/2026. Yêu cầu trực tiếp tiếp tục code những giao diện còn thiếu trong13ảnh, người dùng tự kiểm thử thiết bị sau.

## Quyết định

Mở rộng plan43 bằng tin nhắn cá nhân/nhóm trong chi nhánh, yêu cầu tạm ứng/trao đổi lương/góp ý, nhật ký ca và tùy chọn cá nhân. React/FastAPI/PostgreSQL hiện có, không service ngoài hoặc AI đọc tin nhắn.

`/mobile/peers` chỉ ID và tên tài khoản nhân viên đang hoạt động trong chi nhánh và chủ sở hữu chi nhánh. Đây là mở rộng riêng để chọn người nhận chat; không cấp đọc hồ sơ/email/lương/lịch người khác. Admin nền tảng không tham gia. Conversation chứa danh sách thành viên cố định sau tạo, giới hạn50người; không thêm/xóa thành viên hoặc publicchannel ở đợt này. Chủ sở hữu không được đọc hội thoại nếu không là thành viên. Nhân viên archived không còn quyền sử dụng. Handler xác minh actor/branch/member cho từng GET/POST.

Tin nhắn văn bản tối đa2000ký tự, phân trang50, polling5s trong hội thoại/10s danh sách. Không tệp/voice hoặc push bên ngoài. Sender/clientkey unique, branchlock và kiểm payload khi replay ngăn gửi trùng. Directconversation có key canonical unique theo chi nhánh và hai thành viên. Tạo nhóm qua form chống submit kép; chưa có API sửa thành viên. Notification trong app báo có tin nhắn nhưng không chứa body đầy đủ.

Yêu cầu nhân viên có loại advance/salary_review/feedback, pending → approved/rejected/cancelled, version kiểm stale, chỉ owncancel và ownerreview người khác. Lý do/decisionreason được lưu và audit. Duyệt yêu cầu không sửa WageRate, Payroll, Payment hoặc tạo nghĩa vụ trừ tiền. Chính sách tạm ứng/giữ lương/tăng lương tự động cần quyết định riêng; không suy từ ảnh. Lịch sử đơn giá chỉ chính chủ đọc.

Frontend thêm màn kết quả chấm công sau APIproof thành công, nhật ký từ phiênserver, share chỉ thông tin ca đã chọn sau người dùng bấm; không tự chia sẻ ảnh proof, GPS hoặc hồ sơ. Chọn nền lưu local theo user; đổi chi nhánh dùng APIphạm vi hiện có. Giới thiệu app bằng shareURL không thưởnggiớithiệu giả. Chưa có đường dẫn nhómmạngxãhội chínhthức nên không dựng link.

Migration0044 tạo3bảng; runtime có SELECT/INSERT cho messages/conversations và UPDATE thêm cho requests. Không quyền xóa dữ liệu mới từ runtime. Các bảng hiện hữu/credential giữ nguyên. Kiểm chứng và giới hạn trong STATUS/evidence.
