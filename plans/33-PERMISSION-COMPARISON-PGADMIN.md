# Đối chiếu phân quyền và kết nối pgAdmin — 18/11/2026

Yêu cầu trực tiếp: đối chiếu quyền iPOS/KHub và làm phần database sau khi người dùng cài pgAdmin. Dùng skill hoạch định dự án; đây là triển khai công cụ kiểm tra database và tài liệu đối chiếu, chưa phải yêu cầu thay mô hình quyền nghiệp vụ.

## Phạm vi và acceptance

1. Đối chiếu role chính, grant theo cơ sở, ACL từng đối tượng và những khác biệt so với chức vụ tùy chỉnh của iPOS. Phân biệt admin nền tảng, owner, delegated manager và nhân viên. Chức vụ/level hiện tại là metadata, không tự cấp quyền.
2. Kiểm tra database runtime/migration head/tables/FK và PostgreSQL role thực tế; không đọc hoặc in password/token/PII. Không tạo lại database, reset dữ liệu hoặc dùng database vận hành để chạy pytest.
3. Chuẩn bị server JSON không chứa password, SQL chỉ đọc và snapshot schema không chứa dữ liệu. Đăng ký kết nối vào pgAdmin9.19 bằng CLI chính thức, bổ sung server thay vì replace danh sách có sẵn.
4. Tạo role SQL riêng khub_pgadmin_readonly chỉ xem bảng nghiệp vụ, không sửa dữ liệu/schema; các bảng thông tin xác thực bị loại khỏi SELECT. Tệp passfile riêng local không vào Git, chỉ tài khoản Windows hiện tại truy cập. API vẫn dùng camoc_app; không cấp owner/admin ứng dụng qua SQLrole.
5. Xác nhận kết nối readonly thực tế, không quyền ghi/schema, giữ head và tablecount; kiểm thử role/scope hiện có trên PostgreSQL test riêng. Ghi kết quả thật và hướng mở pgAdmin/ERD.

Files: scripts/setup-pgadmin.py, docs/database/{KHUB-PGADMIN.md,khub-servers.json,inspect.sql,schema.sql,relationships.mmd}, docs/architecture/IPOS-KHUB-PERMISSIONS.md, STATUS và evidence. Thông tin máy/credential local ở .run, không ghi source.

## Kết quả đã xác nhận

- Đối chiếu quyền và các khác biệt đã ghi vào tài liệu; không tự thay đổi role nghiệp vụ.
- PostgreSQL21tests pass/2dependencywarnings/26,36s trên testDB riêng.
- Runtimecamoc/head0026/68tables/150FK, APIcamoc_app không superuser; dữ liệu giữ nguyên.
- pgAdmin9.19 desktop initialized, officialCLI thêm1group+1server, exportlại xác nhận server được lưu. Python/libpq của pgAdmin kết nối qua config đã export và passfile thành công; chưa thao tác GUI.
- RoleSQLchỉ đọc, probe ghi/auth bị42501 ngay cả khi tắt sessiondefaultreadonly. Tệp passfile ACLcurrentuseronly; JSON không password. inspect.sql thực chạy9resultsets.
- Schema-only/FK/sơ đồ và hướng dẫn đã tạo. Setupscript chạy lại không thêmrole/servertrùng hoặc đổi dữ liệu; Ruffpass. Evidence tại docs/verification/permissions-pgadmin-2026-11-18.
