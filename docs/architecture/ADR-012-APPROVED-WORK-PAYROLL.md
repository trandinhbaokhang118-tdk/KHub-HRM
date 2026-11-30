# ADR-012 — công được duyệt và nghĩa vụ lương tháng

Chọn một nguồn ApprovedWork bất biến, không tạo tiền từ lịch phân công. T19a bổ sung yêu cầu công thủ công gắn nhãn manual_exception; không giả lập check-in verified khi provider chưa được chọn. Quyết định của quản lý khác tạo ApprovedWork; raw đề nghị và lịch sử còn để đối soát.

T22a áp đơn giá theo ngày hiệu lực và snapshot lương cơ bản. Công xuyên ngày/tháng chia theo Việt Nam; nghỉ không hưởng lương có khoảng chính xác để trừ đúng ngày. Tiền lưu số nguyên VND và BigInteger cho tổng/receipt; làm tròn theo ngày bằng Decimal ROUND_HALF_UP. Không có hệ số pháp lý mặc định hoặc khấu trừ sự cố tự động.

T23a dùng một nghĩa vụ employee/month. Ghi trả từng ngày hoặc nhiều lần vẫn phân bổ vào nghĩa vụ tháng; không cộng lại tiền ngày. PostgreSQL khóa payroll tại payment trigger, chặn trả vượt và giữ receipt bất biến. Idempotency ở API dùng key ổn định kể cả refresh session frontend; retry khác nội dung bị từ chối.

Owner quản lý tiền, delegated manager duyệt công độc lập nhưng không quản lý tiền; admin không có quyền dữ liệu nghiệp vụ. Kỳ chốt không sửa và chưa có reversal/adjustment: API từ chối thêm dữ liệu ảnh hưởng kỳ đó. Đây là giới hạn chức năng phải hoàn thiện, không giải quyết bằng chỉnh trực tiếp DB. Xem plan21 và STATUS cho kiểm chứng/local/production.
