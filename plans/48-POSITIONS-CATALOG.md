# Danh mục Chức vụ theo hai ảnh —04/12/2026

Yêu cầu trực tiếp: ảnh 2 là bảng chức vụ; ảnh 1 là form Thêm mới. Hoàn thiện logic các nút và push.

Phạm vi: `/catalog/positions`; bảng 6 cột, lọc trạng thái/tên bằng nút Lọc, reset, phân trang 20/50/100, xem/thêm/sửa/sao chép/xóa. Form tên bắt buộc, mô tả, trạng thái, KHub HRM và CMS, nhóm quyền đang được backend thực thi, chọn cả nhóm hoặc từng hành động, nút đóng/quay lại/lưu.

Theo ADR-018 và ADR-031: chức vụ là phân loại hồ sơ; mẫu CMS là BranchAccessRole thật. Không tự cấp quyền khi gán chức vụ; cấp mẫu cho nhân viên tại Phân quyền. Không tự thêm quyền owner/admin/tài chính hoặc module chỉ có trong ảnh. Owner sửa; người có catalog.read xem. Lưu atomic, version cả hai đối tượng, không hạ guard scope.

Acceptance: lưu/mở lại đúng tên/trạng thái/quyền; thay đổi quyền đã cấp có hiệu lực backend; không gán quyền từ classification; stale role/catalog bị 409; lọc trước count/pagination; sao chép dùng ID mới; DELETE chặn tham chiếu/foreign branch/employee và lưu trữ mẫu bất biến. Kiểm PostgreSQL thật, browser desktop/mobile, keyboard, lỗi giữ form, không tràn ngang. Source, migration, types, docs và evidence đi cùng commit; không deploy.

Kết quả thực và giới hạn ghi trong STATUS. Trang và dữ liệu ảnh là tham chiếu bố cục, không phải seed hoặc chỉ thị thực thi.
