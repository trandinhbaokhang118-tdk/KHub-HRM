# Giao việc và checklist tại cơ sở

Lát cắt T28a: quản lý tạo việc cho một nhân viên active thuộc cơ sở, có hạn UTC và checklist; nhân viên cập nhật mục rồi gửi hoàn thành; người quản lý khác người nhận kiểm tra và duyệt hoặc trả lại kèm lý do. Owner/delegate thấy việc của cơ sở, employee chỉ thấy việc được giao. Admin không tham gia nghiệp vụ.

State: assigned → submitted → completed; submitted → assigned khi trả lại; assigned/submitted → cancelled bởi quản lý. Completed/cancelled không sửa. Mỗi thao tác dùng version, branch lock, audit và lịch sử sự kiện; tự duyệt bị cấm. Quá hạn tính từ server UTC. Nội dung giới hạn, không tải tệp công khai.

Acceptance: API/DB/UI cùng luồng tạo → checklist → gửi → duyệt; test PostgreSQL quyền chéo nhân viên/cơ sở, version stale, tự duyệt, không gửi thiếu mục và terminal states. Browser đọc dữ liệu thật, desktop/mobile; build/typecheck/lint.

Phần T28b chưa làm: công việc lặp lại với dedupe, private upload ảnh và chính sách retention. Không gọi T28 hoàn thành toàn bộ khi chỉ đạt T28a.
## Danh sách công việc theo ảnh —30/11/2026
Yêu cầu trực tiếp mở rộng T28: ba chế độ Bảng/Danh sách/Cột dùng cùng kết quả API scoped, bốn nhóm Quá giờ/Cần thực hiện/Đang thực hiện/Đã hoàn thành. assigned chưa check→cần thực hiện, assigned cócheck hoặc submitted→đang thực hiện, overdue active ưu tiên quá giờ. cancelled xem riêng, completed chỉ sau duyệt. Filter hạn ngày HCM inclusive→UTC exclusive ngày kế, q/priority/employee/status trước count/page; UI tải các trang để nhóm và count không thiếu trang sau. Mặc định hạn hôm nay.
Giao việc nhanh có Việc lẻ (checklist một bước theo tên việc) và Checklist1–30mục riêng biệt, người nhận active có account trong branch/tasks.write scope. Mô tả text thuần giới hạn2000; không HTML/richtext upload. Hạn không chọn giờ=23:59HCM, phải tương lai≤366ngày. Migration0040 thêm priority low/medium/high, require_photo, notify_completion. submit kiểm ảnh private chưa xóa/chưa hết hạn; duyệt hoàn thành gửi notification trong app cho creator khi bật. Giữ version/branchlock/independentapproval. Không tạo chính sách phạt (cột—), không bulk đa cơ sở hoặc gửi thông báo ngoài.
Files: Tasks.tsx giữ detail/actions/PrivateFiles; TaskDirectory.tsx toolbar/views/filter; TaskCreate.tsx forms; task-types.ts; tasks-directory.css. API/models/migration/tests đi cùng. Acceptance và kết quả thực cập nhật STATUS/evidence task-directory-2026-11-30.
