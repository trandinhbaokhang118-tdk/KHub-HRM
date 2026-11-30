# Công điều chỉnh và lương cơ bản — T19a/T22a/T23a

Ngày07/10/2026. Triển khai phần độc lập với provider thiết bị/khuôn mặt; không gọi đây là check-in tự động hoặc hoàn thiện toàn payroll.

Actor: employee gửi khoảng công của chính mình; owner hoặc employee có grant quản lý cơ sở khác người gửi duyệt/từ chối. Employee hủy yêu cầu pending của mình. Admin không thao tác công/lương. Chỉ owner quản lý đơn giá, bản nháp/chốt kỳ và ghi nhận trả lương; delegated manager xem phiếu lương của chính mình sau khi chốt, không xem lương đồng nghiệp.

Khoảng công UTC[start,end), tối đa24giờ, đã xảy ra, giây nguyên. Một khoảng nghỉ không hưởng lương tùy chọn phải nằm trọn bên trong. Yêu cầu trùng pending/approved bị chặn; rejected/cancelled có thể gửi lại. Mọi quyết định có lý do và version, lưu append-only; duyệt độc lập tạo ApprovedWork bất biến. PostgreSQL exclusion ngăn công trùng và trigger ngăn sửa/xóa bằng DML. Chưa có sửa/reversal công đã duyệt; cần quy trình riêng trước vận hành trường hợp đó.

Công ngày/tháng chia theo Asia/Ho_Chi_Minh, trừ phần nghỉ tương ứng từng ngày. Không dùng giờ phân công và không gọi dữ liệu đề nghị thủ công là bằng chứng vị trí/khuôn mặt. Thiết bị, GPS, liveness, enrollment và camera phone UAT còn T20/T21.

Đơn giá VND/giờ bất biến theo ngày hiệu lực, tạo ngày mới thay vì ghi đè. Mỗi ngày tính seconds×hourly_vnd/3600, ROUND_HALF_UP đến VND nguyên; tổng tháng là tổng ngày. Đây chỉ là lương cơ bản theo giờ, chưa OT/holiday/night/allowance/paidleave/tax/insurance/deduction. Owner tự cấu hình đơn giá theo thỏa thuận; công thức không phải chứng nhận lương đúng luật đầy đủ.

Bản nháp có version và snapshot nguồn công/rate/công thức. Chốt tháng đã kết thúc, không còn pending công; tính lại so snapshot để từ chối stale. Kỳ chốt bất biến; không tạo thêm công hoặc đơn giá ảnh hưởng kỳ chốt. Điều chỉnh kỳ chốt chưa có, không được sửa SQL để thay nghiệp vụ.

PaymentRecord ghi tiền đã trả và mã chứng từ, không chuyển khoản. Khóa cơ sở, idempotency key theo phiếu lương và trigger khóa payroll kiểm tra phần còn lại; retry cùng payload trả lại receipt, khác payload409. Có thể ghi trả nhiều lần vào cùng nghĩa vụ tháng, không tạo nghĩa vụ ngày riêng rồi trả hai lần. Payment append-only. Chưa có chứng từ tệp riêng, reversal/refund hoặc gateway chuyển khoản.

Schema0014–0016; receipt unique theo phiếu/phương thức/mã chứng từ chặn nhập lại dưới retry key khác. Lương lịch sử vẫn đối soát/trả được khi nhân viên archived. Backend attendance.py/payroll.py; frontend Attendance.tsx/Payroll.tsx; tests quyền/selfapproval/race/overlap/immutable/day-month/rounding/stale/idempotency/overpay. Acceptance mỗi lát cắt: PostgreSQL tests, frontend checks, browser employee→request→ownerapprove→rate→draft→close→recordpayment→employeeownslip. Kết quả thật ghi STATUS, chưa đạt acceptance toàn14nhóm.

## Điều chỉnh lý do quyết định —30/11/2026
Theo yêu cầu trực tiếp, lý do duyệt/từ chối không có giới hạn độ dài; vẫn cần nội dung không rỗng. Áp dụng hộp duyệt chung và màn riêng công/nghỉ/hồ sơ/công việc, không đổi quy định lý do tạo yêu cầu. Migration0046 đổi cột quyết định và sự kiện workflow sang TEXT, lưu đầy đủ thay vì cắt500ký tự. Form duyệt nhấn đậm thời gian và lý do nhân viên. Quyền, version, trạng thái, độc lập người duyệt giữ nguyên.
