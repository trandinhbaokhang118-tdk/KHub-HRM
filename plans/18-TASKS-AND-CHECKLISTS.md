# Giao việc và checklist tại cơ sở

Lát cắt T28a: quản lý tạo việc cho một nhân viên active thuộc cơ sở, có hạn UTC và checklist; nhân viên cập nhật mục rồi gửi hoàn thành; người quản lý khác người nhận kiểm tra và duyệt hoặc trả lại kèm lý do. Owner/delegate thấy việc của cơ sở, employee chỉ thấy việc được giao. Admin không tham gia nghiệp vụ.

State: assigned → submitted → completed; submitted → assigned khi trả lại; assigned/submitted → cancelled bởi quản lý. Completed/cancelled không sửa. Mỗi thao tác dùng version, branch lock, audit và lịch sử sự kiện; tự duyệt bị cấm. Quá hạn tính từ server UTC. Nội dung giới hạn, không tải tệp công khai.

Acceptance: API/DB/UI cùng luồng tạo → checklist → gửi → duyệt; test PostgreSQL quyền chéo nhân viên/cơ sở, version stale, tự duyệt, không gửi thiếu mục và terminal states. Browser đọc dữ liệu thật, desktop/mobile; build/typecheck/lint.

Phần T28b chưa làm: công việc lặp lại với dedupe, private upload ảnh và chính sách retention. Không gọi T28 hoàn thành toàn bộ khi chỉ đạt T28a.
## Danh sách công việc theo ảnh —30/11/2026
Yêu cầu trực tiếp mở rộng T28: ba chế độ Bảng/Danh sách/Cột dùng cùng kết quả API scoped, bốn nhóm Quá giờ/Cần thực hiện/Đang thực hiện/Đã hoàn thành. assigned chưa check→cần thực hiện, assigned cócheck hoặc submitted→đang thực hiện, overdue active ưu tiên quá giờ. cancelled xem riêng, completed chỉ sau duyệt. Filter hạn ngày HCM inclusive→UTC exclusive ngày kế, q/priority/employee/status trước count/page; UI tải các trang để nhóm và count không thiếu trang sau. Mặc định hạn hôm nay.
Giao việc nhanh có Việc lẻ (checklist một bước theo tên việc) và Checklist1–30mục riêng biệt, người nhận active có account trong branch/tasks.write scope. Mô tả text thuần giới hạn2000; không HTML/richtext upload. Hạn không chọn giờ=23:59HCM, phải tương lai≤366ngày. Migration0040 thêm priority low/medium/high, require_photo, notify_completion. submit kiểm ảnh private chưa xóa/chưa hết hạn; duyệt hoàn thành gửi notification trong app cho creator khi bật. Giữ version/branchlock/independentapproval. Không tạo chính sách phạt (cột—), không bulk đa cơ sở hoặc gửi thông báo ngoài.
Files: Tasks.tsx giữ detail/actions/PrivateFiles; TaskDirectory.tsx toolbar/views/filter; TaskCreate.tsx forms; task-types.ts; tasks-directory.css. API/models/migration/tests đi cùng. Acceptance và kết quả thực cập nhật STATUS/evidence task-directory-2026-11-30.
## Giao diện cấu hình theo3ảnh —02/12/2026
TaskRuleEditor trình bày4phần Nội dung/Đối tượng/Đặt lịch/Thông báo, SFProDisplay ưu tiên local/system và xanhKHub. Dropdown mở trong khung, headerback/home/help, footer Mẫu công việc/Lưu. Dùng contract /task-rules hiện có cho title/description/checklist1–30/employee/weekdays/run_time/due_minutes, edit version/active. Unsupported advanced settings hiển thị rõ chưa hỗ trợ, không giả tự phạt/đổi lương/giao theo nhóm hoặc gate attendance. Kết quả và giới hạn thực ở STATUS/evidence automatic-task-editor-2026-12-02; kế hoạch T28b cũ không phản ánh đầy đủ engine recurring hiện có.

## Danh sách và hộp thoại cấu hình giao việc tự động — 06/12/2026

Phạm vi giao diện theo năm ảnh: thanh lọc và bảng bảy cột, hộp thoại cấu hình cuộn qua bốn phần và hộp thoại con thêm công việc. Danh sách tìm theo tên cấu hình trên các trang API của chi nhánh đang làm việc. Bộ phân trang hiển thị tổng kết quả đã lọc. Giờ kết thúc sớm hơn hoặc bằng giờ bắt đầu thuộc ngày kế tiếp, chuyển sang hạn 1–1440 phút theo contract hiện có. Nội dung công việc riêng lẻ lưu vào mô tả quy tắc, checklist có một mô tả chung. Độ ưu tiên hiện là Trung bình. Nhóm người nhận ngoài Nhân viên, ảnh hoàn thành, lịch nhiều lượt/ngày, khoảng ngày, hình phạt, điều kiện chấm công và nhắc trước hạn vẫn được đánh dấu chưa hỗ trợ. Chi tiết kiểm chứng xem STATUS.

## Ảnh hoàn thành việc tự động — 20/12/2026
Migration 0085 bổ sung require_photo mặc định tắt. Bật hoặc tắt ở hộp thoại thêm hay sửa công việc, lưu cấu hình để áp dụng cho các lần giao tiếp theo. Một checklist là một việc nên dùng chung yêu cầu ảnh. Nhân viên phải có ảnh hợp lệ khi gửi duyệt nếu bật. Các việc đã giao giữ nguyên điều kiện ban đầu.

### Cấu hình ảnh chi tiết
0087 thêm min_photos 1–10 và camera_only mặc định false trên task_rules và staff_tasks. Khi bật, mặc định một ảnh từ camera hoặc thư viện. Chỉ chụp ảnh dùng camera trình duyệt và cờ from_camera do client khai báo, không chứng thực nguồn ảnh. Khi nộp đếm ảnh hợp lệ trong phạm vi việc. Ảnh trùng đã được loại khi tải lên.

## Mục 2–4 của cấu hình giao việc tự động ngày 20/12/2026

Tạo mới cho phép chủ cơ sở chọn một chi nhánh đang hoạt động. Truy vấn người nhận và lưu dùng cùng X-Branch-ID, đổi chi nhánh xóa người nhận trước. Sửa cấu hình giữ chi nhánh. GET /task-rules/departments chỉ trả bộ phận đang hoạt động có tài khoản đủ điều kiện theo tasks.automation tại cơ sở đó. POST /task-rules/department đối chiếu toàn bộ ID trong giao dịch khóa cơ sở, trả 409 nếu danh sách đổi. Mỗi người có một quy tắc riêng tại thời điểm lưu. Thành viên mới không tự được thêm.

Migration 0086 lưu options với ngày giao đầu và cuối theo giờ Việt Nam, tối đa 12 giờ giao khác nhau cùng thời lượng, tùy chọn đang chấm công, cho phép gửi trễ, thông báo người tạo sau duyệt và nhắc nhân viên trước hạn. Giữ điều kiện trên việc đã tạo. Worker bỏ lượt chưa có phiên chấm công mở nếu bật điều kiện này, dừng sau lượt cuối và chỉ nhắc việc còn assigned chưa quá hạn. Không tạo tiền phạt. Kiểm tra bằng scripts/verify-automatic-task-editor.mjs và backend/tests/test_task_rules.py.
