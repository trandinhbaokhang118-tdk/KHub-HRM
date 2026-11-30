# Gửi và xác nhận phiếu lương

Luồng bảng lương chi nhánh theo yêu cầu 30/11/2026, plan38/T22–T23.

- Tính lương/xem trước công thức cần quyền dịch vụ còn hạn trong `payroll_access`. Không có bản ghi hoặc hết hạn được coi là gói miễn phí. API kiểm tra lại khi thực hiện; frontend hiển thị popup và liên kết đến trang gói của đúng chi nhánh.
- Trang gói hiện là bảng giá/dự toán. Chưa có nhà cung cấp thu tiền hoặc tự kích hoạt gói. Quyền dịch vụ do vận hành cấp sau khi xác minh, không có API cho owner tự bật; không tự cấp quyền cho dữ liệu đang có.
- Menu Thao tác: Gửi phiếu lương, Thanh toán lương, Hủy gửi phiếu lương, Hủy thanh toán lương, Xuất Excel, Cài đặt hiển thị.
- Gửi áp dụng cho toàn bộ phiếu đã chốt của tháng và chi nhánh, độc lập bộ lọc tên/phân trang. Chỉ nhân viên có tài khoản employee được nhận. Bản nháp không gửi. Gửi lại khi đang hiệu lực không tạo thông báo trùng; hủy gửi rồi có thể gửi mới.
- Form có hạn xác nhận theo giờ Việt Nam, số phút nhắc trước hạn (0 = tắt), ghi chú. Backend yêu cầu thời điểm aware ở tương lai; thời điểm nhắc phải sau hiện tại. Worker kiểm tra mỗi khoảng 60 giây, nhắc một lần cho phiếu còn hạn/chưa xác nhận/chưa hủy. Worker phải chạy; không gửi nhắc muộn sau hạn.
- Nhân viên mở Thông báo để xem số tiền, công đã duyệt, hạn/ghi chú và xác nhận. API chỉ cho chính chủ phiếu, chặn hết hạn/đã hủy; xác nhận lại không tạo tác dụng kép. Xác nhận nội dung không xác nhận đã nhận tiền. Phiếu hiển thị chi tiết tại `/payroll?month=YYYY-MM`.
- Hủy gửi lưu lý do, giữ thời điểm xác nhận cũ và thông báo lịch sử. Có thể xem tình trạng gửi/xác nhận trong cột trạng thái bảng lương.
- Thanh toán mở phiếu đã chốt rồi dùng form chứng từ hiện hữu, không chuyển khoản. Hủy thanh toán chọn một chứng từ, ghi lý do vào sổ reversal bất biến. Không xóa/sửa chứng từ gốc. Tổng đã trả/còn trả, bảng công ty và báo cáo loại chứng từ đã hủy; guard PostgreSQL vẫn chặn trả quá số còn lại. Muốn ghi lại dùng chứng từ/mã mới, không tái sử dụng mã cũ.
- Xuất `.xlsx` toàn bộ bảng lương tháng của chi nhánh; dùng OOXML inline text, không thực thi công thức từ tên nhân viên. Không đổi dữ liệu nguồn. Cài đặt hiển thị chỉ trong phiên trang hiện tại.

Migration 0041/0042 có trigger bảo toàn ledger và khóa payroll khi reversal. Đã áp dụng trên database local, cấp quyền runtime theo đúng ba bảng mới; chưa kích hoạt gói nào. Worker local đã khởi động lại để nạp nhắc phiếu.

Kiểm chứng: [evidence](../verification/payroll-delivery-2026-11-30/README.md). Không chứng nhận payment gateway, gói thương mại hay gửi email/SMS; thông báo nằm trong ứng dụng.
