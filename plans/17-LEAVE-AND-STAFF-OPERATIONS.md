# HRM: nghỉ phép và vận hành nhân sự

07/10/2026. Thực thi HRM, không thêm POS. ADR-009 giữ ba role + quyền quản lý theo cơ sở. Scope và chi tiết nguồn iPOS ở plan15; rule nguồn Word vẫn giữ.

Nghỉ phép lát cắt đầu: owner tạo/sửa/archive loại nghỉ, cấu hình hạn mức giờ/năm hoặc không giới hạn; employee gửi interval UTC, xem số đã duyệt/hủy pending; quản lý độc lập approve/reject/revoke trước thời gian bắt đầu. Không tự đặt quota theo luật hoặc mặc định trả tiền nghỉ. Tính giờ nghỉ theo khoảng đã chọn, chưa quy đổi ngày công/tiền lương. Qua năm cần hai yêu cầu; loại nghỉ không giảm quota dưới số đã dùng. Paid flag giữ theo lúc gửi để sửa cấu hình không đổi yêu cầu cũ.

Branch lock serializes publish/leave/quota, version chống xử lý lặp. Nếu có ca published trùng nghỉ: yêu cầu quản lý điều chỉnh và công bố lịch trước, không sửa raw published version. Approved leave xuất hiện trong snapshot → eligibility → AI/solver/manual/apply/publish; đăng ký ca nghỉ bị chặn. Audit/notification và permissions phải có test PG thật.

Tiếp theo: bộ phận và lịch sử hồ sơ, QR chọn đúng kỳ/cơ sở (link không cấp quyền), checklist/giao việc, thông điệp nội bộ, hợp đồng private; attendance event/approval/rates/payroll theo plan14. Nền organization và multi-branch employee cần migration/rule liên cơ sở riêng trước khi gọi hoàn chỉnh T25/T26.

Acceptance: employee khác không thấy request, grant không tự duyệt, owner khác không chỉnh loại; quota check dưới lock, không duplicate, ca [start,end) boundary, ca đêm/năm; lịch manual/solver thật không gán người đang nghỉ. Browser owner cấu hình → employee gửi → owner xử lý, lỗi/retry/keyboard và mobile.

## Form giải trình từ trang đăng ký ca —23/11/2026
Theo xác nhận người dùng: nút Xin nghỉ dài hạn / vượt hạn mức mở modal, họ tên/cơ sở read-only từ tài khoản, chọn loại nghỉ, khoảng thời gian và lý do/giải trình bắt buộc. POST /leave-requests hiện hữu, trạng thái pending, link /leave xem đơn và quyết định. Không tự duyệt hoặc đổi published. Loại nghỉ chưa cấu hình phải hiện hướng dẫn, không tự tạo loại hoặc quota. Giữ giới hạn API 31 ngày/cùng năm và quy trình độc lập có version/MFA/scope.

Quy tắc đăng ký cả tuần/tối đa3ngày nghỉ thông thường mỗi tháng đã được người dùng yêu cầu nhưng chưa có bộ đếm/checklist tuần trong source hiện tại. Không gọi form này là đã thực thi hạn mức3ngày. Ngưỡng số ngày nghỉ liên tiếp chưa được chốt; không tự đặt con số. Cần lát cắt riêng cho phiếu7ngày, dữ liệu ngày nghỉ, ngoại lệ đã duyệt và validation đăng ký/publish.

## Danh mục loại nghỉ theo ảnh —23/11/2026
Catalog leave: lọc theo ID loại nghỉ thực và active/inactive/all, nút Lọc áp dụng, Đặt lại xóa tìm kiếm và tải lại. Thêm/sửa dùng API hiện hữu có version; tên loại tùy chủ cơ sở (ngày thường/lễ/thai sản), không tự seed nhãn thành chính sách pháp lý. Xem ngày nghỉ còn lại mở chọn nhân viên/tìm kiếm phân trang và năm, GET /leave-balances owner-only kiểm tra employee cùng branch. Chỉ approved được trừ, hiển thị giờ từ annual_minutes; không giả số ngày hoặc hạn mức tháng. Quy tắc chuyển đổi mở thông tin cách tính hiện tại; đã hỏi người dùng về đổi giờ/ngày hay carry-over, chưa cấu hình nghiệp vụ chưa chốt. Không thêm DB/schema.

## Hoàn thiện danh mục theo ảnh —29/11/2026
Phân trang20/50/100 dòng mặc định20, đầu/trước/sau/cuối; lọc loại/trạng thái và tìm theo nhãn, reset về trang1, trang hiện tại clamp khi dữ liệu giảm. Mã dùng ID thực, không tự sinh mã hiển thị thành dữ liệu nghiệp vụ. Hạn mức tháng chưa có policy nên hiển thị Chưa cấu hình; hạn mức năm giữ giờ. Toolbar gồm Lọc/đặt lại/quy tắc/số dư/thêm mới, owner sửa có version qua API sẵn có. Link sang đơn nghỉ user, tải lại mỗi30s cho danh mục/đơn/số dư khi trang đang hoạt động; không phải push realtime. Không đổi quyền/backend/schema. Kiểm chứng và giới hạn tại STATUS/evidence leave-catalog-2026-11-29.
