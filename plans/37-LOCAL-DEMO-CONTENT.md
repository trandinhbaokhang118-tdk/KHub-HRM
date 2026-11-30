# Nội dung trình diễn local — 23/11/2026

Yêu cầu: các trang có nội dung để trình diễn và không có banner mock kỹ thuật. Giả định giữ giao diện hiện có, bổ sung dữ liệu PostgreSQL; không thay API bằng phản hồi giả. Các dữ liệu tổng hợp không phải số liệu khảo sát hoặc vận hành thật.

Phạm vi: cơ sở demo đã tạo, nhân viên/bộ phận/danh mục/kỹ năng, tuần/ca/lịch, công việc, thông báo/nội quy, tuyển dụng, hợp đồng, nghỉ phép, công/lương/chứng từ, sự cố, cấu hình và báo cáo từ các nguồn đó. Trang kết nối provider, thiết bị hoặc MFA giữ trạng thái cấu hình thực.

Giữ branch.demo và audit; không xóa lịch sử hoặc test fixtures. Bỏ banner hiển thị và dùng tên cơ sở/nhân viên tự nhiên. Chỉ seed cơ sở demo local được chỉ định. Không thay dữ liệu nguồn Word/PDF/RAG, không gửi thông báo ngoài.

Nghiệm thu: dữ liệu lưu PostgreSQL với FK đúng, lịch validate/publish qua nghiệp vụ, công chỉ được tính lương sau phê duyệt độc lập; không đổi quyền. Kiểm tra trang owner/employee theo quyền, desktop/mobile, typecheck/lint. STATUS ghi số trang/kết quả thực và giới hạn.
