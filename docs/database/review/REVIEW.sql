-- KHub • Kịch bản review trên pgAdmin / KHub - Giang vien (14 views)
-- Chọn một khối SELECT rồi nhấn F5. Chạy cả tệp sẽ hiện kết quả cuối cùng.
-- Chỉ sử dụng dữ liệu demo. Mã thay thế có thể đổi khi tập dữ liệu thay đổi.
-- Thời gian hiển thị theo Asia/Ho_Chi_Minh. Không cần mở bảng public.

-- A. Xác minh đúng kết nối và quyền trước khi trình chiếu.
SELECT current_database() AS csdl, current_user AS tai_khoan,
       current_setting('transaction_read_only') AS chi_doc,
       has_table_privilege(current_user,'public.users','SELECT') AS doc_bang_tai_khoan,
       has_table_privilege(current_user,'public.employees','UPDATE') AS sua_nhan_vien;

-- 01. Quy mô schema public và phạm vi demo. Xem mã migration trước khi so với VPS.
SELECT * FROM khub_review."01_database_overview";

-- 02. Số tài khoản từng vai trò thuộc cơ sở demo. Số 0 không loại trừ tài khoản ngoài demo.
SELECT * FROM khub_review."02_account_roles" ORDER BY vai_tro;

-- 03. Mỗi cơ sở có giới hạn giờ và thời gian nghỉ nào?
SELECT * FROM khub_review."03_branch_overview" ORDER BY co_so;

-- 04. Nhân viên có thể có nhiều kỹ năng. NULL là chưa có kỹ năng.
SELECT * FROM khub_review."04_employee_skills" ORDER BY co_so, nhan_vien, ky_nang LIMIT 50;

-- 05. Khoảng rảnh đã khai báo, không phải thời lượng được xếp làm.
SELECT * FROM khub_review."05_availability" ORDER BY ky, nhan_vien, tu_luc LIMIT 50;

-- 06. Phân biệt worker chạy xong với solver tìm được phương án.
-- Nếu không thấy hàng, kiểm tra so_tac_vu_toi_uu ở câu 01.
SELECT * FROM khub_review."06_optimization_results" ORDER BY tao_luc DESC LIMIT 20;

-- 07. Theo dõi lịch nháp, đã công bố và đã thay thế.
SELECT * FROM khub_review."07_schedule_versions" ORDER BY tu_ngay DESC, ban_lich DESC;

-- 08. Lịch có hiệu lực, đối chiếu cùng mã KY và NV ở 05, 07.
SELECT * FROM khub_review."08_shift_assignments" ORDER BY bat_dau, nhan_vien LIMIT 50;

-- 09. Trước và sau khi thao tác trên ứng dụng, so sánh trạng thái và phiên bản.
SELECT * FROM khub_review."09_swap_requests" ORDER BY tao_luc DESC LIMIT 20;

-- 10. Hai ca tiếp giáp không trùng. Mỗi cặp trùng chỉ đếm một lần.
SELECT * FROM khub_review."10_overlap_check" ORDER BY so_cap_trung DESC, nhan_vien;

-- 11. Khoảng công đã duyệt trừ nghỉ, nhóm theo tháng bắt đầu. Có thể có công điều chỉnh.
SELECT * FROM khub_review."11_attendance_summary" ORDER BY thang DESC;

-- 12. Chỉ số lượng và trạng thái phiếu lương. Không hiển thị số tiền.
SELECT * FROM khub_review."12_payroll_summary" ORDER BY thang DESC, trang_thai;

-- 13. Nhật ký theo ngày và loại thao tác, không có nội dung chi tiết hay danh tính.
SELECT * FROM khub_review."13_audit_history" ORDER BY ngay DESC, thao_tac LIMIT 60;

-- 14. Các ràng buộc thực sự tồn tại ở database đang kết nối.
SELECT * FROM khub_review."14_database_constraints"
WHERE bang IN ('swaps','schedules','assignments','active_assignments','approved_work')
ORDER BY bang, loai, rang_buoc;

-- B. Đối chiếu quan hệ n-n giữa nhân viên và kỹ năng.
SELECT nhan_vien, count(ky_nang) AS so_ky_nang
FROM khub_review."04_employee_skills" GROUP BY nhan_vien ORDER BY 2 DESC, 1;

-- C. Kiểm tra kỳ có nhiều hơn một lịch published. Kết quả mong đợi là không có dòng.
SELECT ky, count(*) AS so_ban_cong_bo FROM khub_review."07_schedule_versions"
WHERE trang_thai='published' GROUP BY ky HAVING count(*) > 1;

-- D. Phân biệt chưa có phân công với đã kiểm tra và không trùng.
SELECT count(*) FILTER (WHERE so_ca_hieu_luc>0) AS nhan_vien_co_ca,
       coalesce(sum(so_ca_hieu_luc),0) AS so_ca,
       coalesce(sum(so_cap_trung),0) AS cap_trung,
       CASE WHEN coalesce(sum(so_ca_hieu_luc),0)=0 THEN 'Chưa có ca'
            WHEN sum(so_cap_trung)=0 THEN 'Không phát hiện ca trùng'
            ELSE 'Cần kiểm tra lại lịch' END AS ket_luan
FROM khub_review."10_overlap_check";
