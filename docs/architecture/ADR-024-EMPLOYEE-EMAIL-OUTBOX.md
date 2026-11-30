# ADR-024: Email mời nhân viên qua transactional outbox

Ngày: 29/11/2026. Trạng thái: triển khai local, chưa xác nhận nhà cung cấp thật.

Người dùng yêu cầu gửi email sau khi thêm nhân viên thủ công hoặc từ Excel. SMTP không thể atomic cùng PostgreSQL; gọi SMTP trong request tạo nhân viên có thể gửi thư cho transaction thất bại hoặc khiến người dùng tạo trùng khi retry.

Migration 0037 bổ sung employee_emails. Tạo hồ sơ, invitation và outbox cùng transaction; worker gửi sau commit, kiểm tra lại cơ sở, nhân viên, quyền người cấp và hạn mã. Khóa cơ sở trước hàng đợi để cùng thứ tự mutation hiện hữu. Lỗi gửi không rollback hồ sơ, thử tối đa ba lần với thời gian chờ tăng dần. Cấu hình thiếu hiển thị blocked, không tuyên bố đã gửi.

Giữ cơ chế đăng ký mã một lần hiện hữu: không tự tạo tài khoản hoặc gửi mật khẩu lâu dài. Outbox cần mã gốc để soạn thư nên mã hóa payload bằng Fernet của ứng dụng; bảng invitation vẫn chỉ lưu hash. Xóa payload khi đã gửi/thu hồi/tiêu thụ/hết hạn. Không trả payload ở endpoint trạng thái owner và không log nội dung lỗi provider.

SMTP dùng TLS starttls/ssl, credential chỉ trong môi trường. Hệ thống xác nhận SMTP accepted, không xác nhận inbox delivery; có giới hạn at-least-once khi sự cố xảy ra giữa SMTP và DB commit. Chưa bổ sung tracking pixel, webhook delivery hoặc nhà cung cấp phụ.

Kiểm chứng: PostgreSQL integration test với SMTP adapter giả lập; browser API fixture desktop/mobile. Bằng chứng và giới hạn tại plans/STATUS.md; vận hành tại docs/operations/KHUB-EMAIL.md.
