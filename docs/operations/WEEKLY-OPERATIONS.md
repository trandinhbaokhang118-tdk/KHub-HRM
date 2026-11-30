# Bảng công tuần và đăng ký lịch

Bảng chấm công mở chế độ chi tiết hoặc tổng quan theo tuần bắt đầu thứ Hai. Chọn tuần rồi Lọc; tổng giờ chỉ cộng ApprovedWork. Công qua đêm được chia theo ngày Việt Nam; pending/rejected/cancelled không vào tổng. Owner xem nhân viên active của cơ sở, người dùng khác chỉ hồ sơ chính mình. Backend không dựa vào bộ lọc UI để giới hạn quyền.

Nút + gắn nhân viên và ngày của ô đang chọn. Chọn ca thuộc ngày đó nếu có, nhập giờ thực tế, đánh dấu kết thúc hôm sau cho ca qua đêm, ghi căn cứ và ảnhPNG/JPEG tùy chọn tối đa300KB. Ảnh được sanitize và truy cập riêng trong phạm vi công. Quên check-in/out là cờ cần xem xét, không tự khấu trừ. Công mới pending, cần người khác có quyền duyệt; giữ chặn tương lai/trùng/kỳ lương chốt và không sửa raw attendance event.

Mục Duyệt lịch làm việc hiển thị đăng ký tuần đang chọn, cấu hình theo cơ sở: cho phép đăng ký, quyền hiện số lượng/tên, thứ/giờ mở-đóng, số tuần trước. Giờ Việt Nam. Đợt từng tuần vẫn bị giới hạn bởi deadline hiện hữu; không có policy thì giữ cơ chế cũ để tương thích. Thay policy áp dụng các tuần chưa duyệt. Duyệt một lần ghi snapshot đăng ký và khóa thay đổi đăng ký tuần đó.

Duyệt đăng ký không tự tạo phân công hoặc công bố lịch. Mở Lịch làm việc để phân vị trí/kiểm tra constraint và công bố. Auto-review chạy worker mỗi60giây cho tuần tương lai đã đóng có đăng ký; không tự publish. Khởi động lại worker sau nâng cấp để nạp code mới. Không coi đăng ký là giờ công thực tế.

Bộ chọn hiện hỗ trợ tuần; tháng và kỳ lương tiếp tục dùng màn hình công/lương hiện hữu qua Duyệt công và lịch sử. Legend chỉ hiển thị trạng thái có dữ liệu thực, không suy đúng giờ/đi muộn/vắng từ ô trống. Không tự tạo tiền phạt hoặc dùng giờ phân công tính lương.
