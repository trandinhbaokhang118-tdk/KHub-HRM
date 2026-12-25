-- Chạy toàn bộ bằng F5 trong kết nối giảng viên. Mỗi dòng tương ứng một view.
SELECT ten_view, noi_dung, so_dong, current_user AS tai_khoan,
       current_setting('transaction_read_only') AS chi_doc
FROM (
  SELECT '01_database_overview' AS ten_view, 'Tổng quan cơ sở dữ liệu' AS noi_dung, count(*) AS so_dong FROM khub_review."01_database_overview"
  UNION ALL
  SELECT '02_account_roles' AS ten_view, 'Vai trò tài khoản' AS noi_dung, count(*) AS so_dong FROM khub_review."02_account_roles"
  UNION ALL
  SELECT '03_branch_overview' AS ten_view, 'Cơ sở' AS noi_dung, count(*) AS so_dong FROM khub_review."03_branch_overview"
  UNION ALL
  SELECT '04_employee_skills' AS ten_view, 'Kỹ năng nhân viên' AS noi_dung, count(*) AS so_dong FROM khub_review."04_employee_skills"
  UNION ALL
  SELECT '05_availability' AS ten_view, 'Thời gian rảnh' AS noi_dung, count(*) AS so_dong FROM khub_review."05_availability"
  UNION ALL
  SELECT '06_optimization_results' AS ten_view, 'Kết quả tối ưu' AS noi_dung, count(*) AS so_dong FROM khub_review."06_optimization_results"
  UNION ALL
  SELECT '07_schedule_versions' AS ten_view, 'Phiên bản lịch' AS noi_dung, count(*) AS so_dong FROM khub_review."07_schedule_versions"
  UNION ALL
  SELECT '08_shift_assignments' AS ten_view, 'Phân công có hiệu lực' AS noi_dung, count(*) AS so_dong FROM khub_review."08_shift_assignments"
  UNION ALL
  SELECT '09_swap_requests' AS ten_view, 'Yêu cầu đổi ca' AS noi_dung, count(*) AS so_dong FROM khub_review."09_swap_requests"
  UNION ALL
  SELECT '10_overlap_check' AS ten_view, 'Kiểm tra trùng ca' AS noi_dung, count(*) AS so_dong FROM khub_review."10_overlap_check"
  UNION ALL
  SELECT '11_attendance_summary' AS ten_view, 'Tổng hợp công' AS noi_dung, count(*) AS so_dong FROM khub_review."11_attendance_summary"
  UNION ALL
  SELECT '12_payroll_summary' AS ten_view, 'Tổng hợp phiếu lương' AS noi_dung, count(*) AS so_dong FROM khub_review."12_payroll_summary"
  UNION ALL
  SELECT '13_audit_history' AS ten_view, 'Nhật ký thao tác' AS noi_dung, count(*) AS so_dong FROM khub_review."13_audit_history"
  UNION ALL
  SELECT '14_database_constraints' AS ten_view, 'Ràng buộc dữ liệu' AS noi_dung, count(*) AS so_dong FROM khub_review."14_database_constraints"
) AS tong_hop
ORDER BY ten_view;
