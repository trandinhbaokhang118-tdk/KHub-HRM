-- Dùng trong giao dịch của scripts/install-lecturer.py trên KHub local.
-- Không cấp quyền bảng nguồn. Mã thứ tự chỉ có ý nghĩa trong bộ dữ liệu demo hiện tại.
CREATE SCHEMA IF NOT EXISTS khub_review;
SET LOCAL search_path = pg_catalog, public;

CREATE OR REPLACE VIEW khub_review."01_database_overview" WITH (security_barrier=true) AS
SELECT (SELECT version_num FROM public.alembic_version LIMIT 1) AS phien_ban_local,
       (SELECT count(*) FROM pg_tables WHERE schemaname='public') AS so_bang,
       (SELECT count(*) FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype='f') AS khoa_ngoai,
       (SELECT count(*) FROM branches WHERE demo) AS co_so_demo,
       (SELECT count(*) FROM employees e JOIN branches b ON b.id=e.branch_id WHERE b.demo) AS nhan_vien_demo,
       (SELECT count(*) FROM jobs j JOIN branches b ON b.id=j.branch_id WHERE b.demo) AS tac_vu_toi_uu;

CREATE OR REPLACE VIEW khub_review."02_account_roles" WITH (security_barrier=true) AS
SELECT r.vai_tro, count(u.id) AS so_tai_khoan, count(*) FILTER (WHERE u.active) AS dang_hoat_dong
FROM (VALUES ('admin'),('owner'),('employee')) r(vai_tro)
LEFT JOIN (SELECT u.id,u.role,u.active FROM users u JOIN branches b ON b.id=u.branch_id WHERE b.demo) u
ON u.role=r.vai_tro GROUP BY r.vai_tro;

CREATE OR REPLACE VIEW khub_review."03_branch_overview" WITH (security_barrier=true) AS
SELECT 'CS-'||row_number() OVER (ORDER BY b.id) AS co_so,
       CASE WHEN b.organization_id IS NOT NULL THEN 'TC-'||dense_rank() OVER (ORDER BY b.organization_id) END AS to_chuc,
       b.active AS hoat_dong, b.daily_minutes AS gioi_han_phut_ngay, b.rest_minutes AS nghi_toi_thieu_phut,
       (SELECT count(*) FROM employees e WHERE e.branch_id=b.id AND e.active) AS nhan_vien_dang_lam,
       (SELECT count(*) FROM branch_managements g WHERE g.branch_id=b.id AND g.active) AS luot_cap_quyen_quan_ly
FROM branches b WHERE b.demo;

CREATE OR REPLACE VIEW khub_review."04_employee_skills" WITH (security_barrier=true) AS
WITH b AS (SELECT id, 'CS-'||row_number() OVER (ORDER BY id) AS cs FROM branches WHERE demo),
e AS (SELECT e.id,e.branch_id,b.cs,'NV-'||row_number() OVER (ORDER BY e.id) AS nv,e.weekly_minutes FROM employees e JOIN b ON b.id=e.branch_id),
k AS (SELECT s.id,s.branch_id,'KN-'||row_number() OVER (ORDER BY s.id) AS kn FROM skills s JOIN b ON b.id=s.branch_id)
SELECT e.cs AS co_so,e.nv AS nhan_vien,k.kn AS ky_nang,es.level AS cap_do,e.weekly_minutes AS gioi_han_phut_tuan
FROM e LEFT JOIN employee_skills es ON e.id=es.employee_id LEFT JOIN k ON k.id=es.skill_id AND k.branch_id=e.branch_id
WHERE es.skill_id IS NULL OR k.id IS NOT NULL;

CREATE OR REPLACE VIEW khub_review."05_availability" WITH (security_barrier=true) AS
WITH e AS (SELECT e.id,e.branch_id,'NV-'||row_number() OVER (ORDER BY e.id) AS nv FROM employees e JOIN branches b ON b.id=e.branch_id WHERE b.demo),
p AS (SELECT p.id,p.branch_id,'KY-'||row_number() OVER (ORDER BY p.start_at,p.id) AS ky FROM periods p JOIN branches b ON b.id=p.branch_id WHERE b.demo)
SELECT p.ky AS ky,e.nv AS nhan_vien,a.start_at AT TIME ZONE 'Asia/Ho_Chi_Minh' AS tu_luc,
       a.end_at AT TIME ZONE 'Asia/Ho_Chi_Minh' AS den_luc,round(extract(epoch FROM a.end_at-a.start_at)/60) AS phut_ranh
FROM availability a JOIN e ON e.id=a.employee_id JOIN p ON p.id=a.period_id AND p.branch_id=e.branch_id;

CREATE OR REPLACE VIEW khub_review."06_optimization_results" WITH (security_barrier=true) AS
WITH p AS (SELECT p.id,p.branch_id,'KY-'||row_number() OVER (ORDER BY p.start_at,p.id) AS ky FROM periods p JOIN branches b ON b.id=p.branch_id WHERE b.demo)
SELECT p.ky AS ky,s.revision AS ban_lich,j.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh' AS tao_luc,
       j.status AS trang_thai,j.attempts AS so_lan_chay,
       CASE WHEN j.result->>'solver_status' IN ('OPTIMAL','FEASIBLE','INFEASIBLE','MODEL_INVALID','UNKNOWN') THEN j.result->>'solver_status' END AS ket_qua_solver,
       CASE WHEN jsonb_typeof(j.result->'assignments')='array' THEN jsonb_array_length(j.result->'assignments') END AS so_phan_cong_de_xuat
FROM jobs j JOIN schedules s ON s.id=j.schedule_id JOIN p ON p.id=s.period_id AND p.branch_id=j.branch_id;

CREATE OR REPLACE VIEW khub_review."07_schedule_versions" WITH (security_barrier=true) AS
WITH p AS (SELECT p.id,p.branch_id,p.start_at,'KY-'||row_number() OVER (ORDER BY p.start_at,p.id) AS ky FROM periods p JOIN branches b ON b.id=p.branch_id WHERE b.demo)
SELECT p.ky AS ky,(p.start_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS tu_ngay,s.revision AS ban_lich,s.state AS trang_thai,
       s.version AS phien_ban_ghi,s.input_revision AS phien_ban_dau_vao,
       (SELECT count(*) FROM assignments a WHERE a.schedule_id=s.id) AS so_phan_cong,
       s.publication_snapshot IS NOT NULL AS co_ban_chup
FROM schedules s JOIN p ON p.id=s.period_id;

CREATE OR REPLACE VIEW khub_review."08_shift_assignments" WITH (security_barrier=true) AS
WITH e AS (SELECT e.id,e.branch_id,'NV-'||row_number() OVER (ORDER BY e.id) AS nv FROM employees e JOIN branches b ON b.id=e.branch_id WHERE b.demo),
p AS (SELECT p.id,p.branch_id,'KY-'||row_number() OVER (ORDER BY p.start_at,p.id) AS ky FROM periods p JOIN branches b ON b.id=p.branch_id WHERE b.demo)
SELECT p.ky AS ky,s.revision AS ban_lich,e.nv AS nhan_vien,
       a.start_at AT TIME ZONE 'Asia/Ho_Chi_Minh' AS bat_dau,a.end_at AT TIME ZONE 'Asia/Ho_Chi_Minh' AS ket_thuc,
       round(extract(epoch FROM a.end_at-a.start_at)/3600,2) AS gio_phan_cong
FROM active_assignments a JOIN e ON e.id=a.employee_id AND e.branch_id=a.branch_id
JOIN p ON p.id=a.period_id AND p.branch_id=a.branch_id
JOIN assignments x ON x.id=a.assignment_id AND x.employee_id=a.employee_id
JOIN schedules s ON s.id=x.schedule_id AND s.period_id=p.id;

CREATE OR REPLACE VIEW khub_review."09_swap_requests" WITH (security_barrier=true) AS
WITH e AS (SELECT e.id,e.branch_id,'NV-'||row_number() OVER (ORDER BY e.id) AS nv FROM employees e JOIN branches b ON b.id=e.branch_id WHERE b.demo)
SELECT 'DC-'||row_number() OVER (ORDER BY x.created_at,x.id) AS yeu_cau,
       a.nv AS nguoi_gui,b.nv AS nguoi_nhan,x.status AS trang_thai,x.version AS phien_ban,
       x.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh' AS tao_luc
FROM swaps x JOIN e a ON a.id=x.requester_id AND a.branch_id=x.branch_id
JOIN e b ON b.id=x.recipient_id AND b.branch_id=x.branch_id;

CREATE OR REPLACE VIEW khub_review."10_overlap_check" WITH (security_barrier=true) AS
WITH e AS (SELECT e.id,'NV-'||row_number() OVER (ORDER BY e.id) AS nv FROM employees e JOIN branches b ON b.id=e.branch_id WHERE b.demo),
a AS (SELECT a.id,a.employee_id,a.start_at,a.end_at FROM active_assignments a JOIN branches b ON b.id=a.branch_id WHERE b.demo)
SELECT e.nv AS nhan_vien,count(DISTINCT x.id) AS so_ca_hieu_luc,count(y.id) AS so_cap_trung
FROM e LEFT JOIN a x ON x.employee_id=e.id
LEFT JOIN a y ON y.employee_id=x.employee_id AND x.id<y.id AND x.start_at<y.end_at AND y.start_at<x.end_at
GROUP BY e.nv;

CREATE OR REPLACE VIEW khub_review."11_attendance_summary" WITH (security_barrier=true) AS
WITH data AS (
 SELECT a.branch_id,a.start_at,1 AS cham,0 AS duyet,0::numeric AS phut
 FROM attendance_sessions a JOIN branches b ON b.id=a.branch_id WHERE b.demo
 UNION ALL
 SELECT w.branch_id,w.start_at,0,1,extract(epoch FROM w.end_at-w.start_at-coalesce(w.break_end-w.break_start,interval '0'))/60
 FROM approved_work w JOIN branches b ON b.id=w.branch_id
 WHERE b.demo AND (to_jsonb(w)->>'replaced_by') IS NULL
)
SELECT date_trunc('month',start_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS thang,
       sum(cham) AS phien_cham_cong,sum(duyet) AS khoang_da_duyet,round(sum(phut)/60,2) AS gio_da_duyet_theo_thang_bat_dau
FROM data GROUP BY 1;

CREATE OR REPLACE VIEW khub_review."12_payroll_summary" WITH (security_barrier=true) AS
SELECT p.month AS thang,p.status AS trang_thai,count(*) AS so_phieu,
       count(DISTINCT p.employee_id) AS so_nhan_vien,count(p.approved_at) AS so_phieu_co_moc_duyet
FROM payrolls p JOIN branches b ON b.id=p.branch_id WHERE b.demo GROUP BY p.month,p.status;

CREATE OR REPLACE VIEW khub_review."13_audit_history" WITH (security_barrier=true) AS
SELECT (a.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS ngay,
       CASE WHEN a.action ~ '^[a-z_]+(\.[a-z_]+){1,4}$' THEN a.action ELSE 'other' END AS thao_tac,
       count(*) AS so_lan
FROM audit a JOIN branches b ON b.id=a.branch_id WHERE b.demo GROUP BY 1,2;

CREATE OR REPLACE VIEW khub_review."14_database_constraints" WITH (security_barrier=true) AS
SELECT t.relname AS bang,c.conname AS rang_buoc,
       CASE c.contype WHEN 'p' THEN 'PRIMARY KEY' WHEN 'u' THEN 'UNIQUE' WHEN 'f' THEN 'FOREIGN KEY'
       WHEN 'c' THEN 'CHECK' WHEN 'x' THEN 'EXCLUDE' END AS loai,
       r.relname AS bang_dich,c.convalidated AS da_xac_thuc
FROM pg_constraint c JOIN pg_class t ON t.oid=c.conrelid LEFT JOIN pg_class r ON r.oid=c.confrelid
WHERE t.relnamespace='public'::regnamespace AND c.contype IN ('p','u','f','c','x');
