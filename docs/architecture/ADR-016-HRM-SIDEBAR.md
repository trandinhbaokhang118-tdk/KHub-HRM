# ADR-016: Mở rộng HRM theo sidebar tham khảo

18/11/2026. Yêu cầu trực tiếp triển khai tất cả nhóm sidebar, hoàn thiện tuần tự. Giữ React/FastAPI/PostgreSQL modular monolith và ba role ADR-008/009; scope mới không mở POS/native. Nhãn menu không chứng nhận module hoàn thành; gate và evidence ở plan32/STATUS.

Tuyển dụng thuộc S04: owner và employee có grant quản lý trong cơ sở, admin/employee thường không đọc hồ sơ ứng viên. Tin nháp/đang tuyển/đã đóng, kênh active/archive; ứng viên tiếp nhận→phỏng vấn→đề nghị→đã tuyển hoặc từ chối ở mỗi bước. Đây là giả định vận hành tối thiểu để review, không tuyên bố đã khảo sát quy trình cơ sở. Cho phép mở lại tin; không hạ chỉ tiêu dưới số đã tuyển.

Chuyển ứng viên offered→hired tạo Employee chưa account atomic dưới branch lock, mã nhân viên unique, không vượt chỉ tiêu. Tên/vị trí lấy từ candidate/job; giờ mục tiêu/giới hạn do quản lý nhập và validate. Không tự cấp account/role, gửi email, thêm AI chấm điểm ứng viên, CV public hoặc nội dung hợp đồng pháp lý. Trạng thái/version/history có audit. Chỉ lưu tên/email tùy chọn/ghi chú nghiệp vụ, không đưa PII vào provider/log/evidence.

Các policy tiền/khấu trừ/bảo hiểm và mẫu pháp lý ở nhóm sau vẫn cần giá trị được chủ cơ sở xác nhận, không tự đặt vì ảnh có tên menu. Nguồn tài liệu gốc giữ nguyên.
