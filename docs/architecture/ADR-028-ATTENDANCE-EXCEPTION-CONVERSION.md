# ADR-028 — Quy đổi giờ qua duyệt ngoại lệ

Ngày02/12/2026. Người dùng xác nhận tùy chọn “Cho phép quy đổi qua duyệt ngoại lệ” trong chat, mở rộng bất biến cũ chỉ dùng khoảng giờ đề nghị gốc.

Giữ raw check-in/out và WorkCorrection gốc bất biến. Owner bật capability theo cơ sở; người duyệt độc lập chỉ nhập approved_start_at/approved_end_at ở bước cuối, reason≥10. Giờ được chấp nhận nằm trong khoảng hợp lệ≤24giờ và không tương lai, break phải hợp lệ; sai lệch mỗi đầu≤24giờ so đề nghị gốc. Không tự lấy giờ phân công làm công, không tự duyệt, không thay nonce/passkey/GPS hoặc bypass payrolllock.

ApprovedWork lưu khoảng giờ đã được duyệt. Thẩm quyền/version/trạng thái/gateworkflow kiểm lại dưới branchlock; kiểm overlap công đã duyệt và khóa lương cho cả khoảng gốc lẫn khoảng mới. Chưa hỗ trợ đổi giờ tại bước trung gian vì cần before/after bất biến của từng vote. Chưa cho sửa ApprovedWork đã chốt; dùng quy trình điều chỉnh hiện có.

Migration0060 lưu setting. Kiểm chứng ở test_owner_settings/test_attendance và STATUS; UI form chỉ hiện capability bật. Không claim tự rounding theo lịch hoặc hợp pháp mọi phương án tính tiền.
