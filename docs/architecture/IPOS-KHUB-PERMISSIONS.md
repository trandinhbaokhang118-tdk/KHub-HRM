# Đối chiếu phân quyền iPOS HRM và KHub

Cập nhật sau triển khai18/11: [ADR018](ADR-018-ACTION-PERMISSIONS-DEPARTMENT-SCOPE.md) và [kiểm chứng từng trang](../verification/STRICT-PERMISSIONS-PAGES-2026-11-18.md) bổ sung28quyền theo hành động, vai trò nghiệp vụ owner cấu hình và phạm vi cơ sở/bộ phận hỗ trợ. Ma trận quản lý rộng và nhận xét “chưa có màn chỉnh permission” bên dưới là baseline trước plan34; giờ cần đọc từng capability/grant còn hiệu lực. Chức vụ hồ sơ vẫn không tự cấp quyền, quy trình duyệt hiện có 1–5 bước tuyến tính theo phiên bản (ADR019). Không suy ra KHub đã trùng hoàn toàn RBAC của iPOS.

Đối chiếu ngày 18/11/2026. KHub được kiểm tra từ code/API/database và PostgreSQL tests; iPOS từ tài liệu công khai, không suy quyền quản trị nội bộ nhà cung cấp.

## Điểm tương đồng và khác biệt

| Nội dung | iPOS HRM theo tài liệu | KHub đang thực thi |
|---|---|---|
| Vai trò/chức vụ | Có 6 chức vụ mặc định; thêm/sao chép chức vụ và chỉnh quyền |3 role chính employee/owner/admin; manager là employee có grant |
| Quyền chi tiết | Bật/tắt quyền theo chức vụ | 28 quyền theo hành động, vai trò nghiệp vụ do owner tạo và giao theo cơ sở/bộ phận; chức vụ hồ sơ không tự cấp quyền |
| Quản lý cơ sở | Quyền quản lý chi nhánh theo cấu hình | branch_access_roles/grants gán quyền và bộ phận/cơ sở; legacy branch_managements được giữ tương thích, cấp/thu hồi có version và audit |
| Quản lý nhân sự toàn công ty | Chức vụ có quyền trên tất cả chi nhánh | Chưa có role HR toàn công ty riêng; owner quản lý các cơ sở sở hữu |
| Phê duyệt nhiều cấp | Có thể cấu hình các cấp duyệt theo loại yêu cầu | 1–5 bước tuyến tính cho5loại yêu cầu, snapshot/reroute/audit và kiểm tra quyền hiện tại; chưa có đồ thị rẽ nhánh tùy ý |
| Chức vụ/level | Có thể đi kèm cấu hình quyền chức vụ | catalog_entries là phân loại hồ sơ; không tự trở thành quyền truy cập |

Nguồn: [iPOS — khai báo chức vụ/phân quyền](https://hrmdoc.ipos.vn/knowledge-base/huong-dan-tao-moi-va-cap-nhat-quyen-cua-cac-chuc-danh-trong-he-thong/), [iPOS — quy trình phê duyệt](https://hrmdoc.ipos.vn/knowledge-base/huong-dan-cau-hinh-quy-trinh-phe-duyet/). Đây là các khác biệt còn tồn tại; không gọi KHub đã sao chép toàn bộ RBAC của iPOS.

Tên mục “Quản trị hệ thống” trong tài liệu iPOS không đủ để suy ra quyền của admin nội bộ nhà cung cấp. Cột admin nền tảng bên dưới mô tả quyết định thiết kế của KHub.

## Ma trận quyền KHub hiện tại

Quản lý cơ sở vẫn có role employee. Các quyền quản lý chỉ áp dụng khi grant còn hiệu lực trong cơ sở được chọn; quyền dữ liệu cá nhân cần hồ sơ tương ứng. Mọi cột dưới đây chịu giới hạn scope, phiên bản và trạng thái, không phải quyền ghi bất kỳ lúc nào.

| Chức năng | Nhân viên | Quản lý cơ sở được ủy quyền | Chủ cơ sở | Admin nền tảng |
|---|---|---|---|---|
| Mật khẩu/MFA | Chính mình | Chính mình | Chính mình | Chính mình; MFA bắt buộc vào quản trị |
| Chọn cơ sở | Cơ sở gốc | Cơ sở gốc và được giao | Cơ sở sở hữu | Danh mục hệ thống |
| Tạo/sửa nghiệp vụ cơ sở | Không | Không | Có trong sở hữu | Không |
| Khóa/mở cơ sở | Không | Không | Không | Có version/lý do/audit |
| Cấp/thu hồi quản lý | Không | Không | Có trong sở hữu | Không qua API quản lý nghiệp vụ |
| Danh sách nhân viên/mời tài khoản | Không | Có trong cơ sở được giao | Có trong sở hữu | Không |
| Tuyển dụng/ứng viên/tuyển thành nhân viên | Không | Có trong scope | Có trong scope | Không |
| Mẫu và phát hành hợp đồng | Không | Không | Có trong scope | Không |
| Xem hợp đồng | Bản phát hành của mình | Bản phát hành của mình | Hợp đồng trong scope | Không |
| Tạo ca/lịch/solver/công bố | Không | Có; phải qua constraints | Có; phải qua constraints | Không |
| Khoảng rảnh/đăng ký/đổi ca | Cá nhân | Cá nhân và xử lý theo quyền | Quản lý trong scope | Không |
| Gửi công điều chỉnh | Cá nhân | Cá nhân | Cần hồ sơ cá nhân hợp lệ | Không |
| Duyệt công/nghỉ/đổi ca | Không | Độc lập, trong scope | Độc lập, trong scope | Không |
| Giao/duyệt công việc và quy tắc lặp | Làm việc của mình | Có, không tự duyệt mình | Có trong scope | Không |
| Nội bộ | Đọc/xác nhận bản phát hành | Soạn/phát hành/theo dõi đọc | Soạn/phát hành/theo dõi đọc | Không |
| Đơn giá/chốt lương/thanh toán/KPI/cấu hình tiền | Không | Không | Có; không tự xử lý tiền cho mình | Không |
| Phiếu lương/chứng từ của cá nhân | Bản được phép của mình | Bản được phép của mình | Quản lý trong scope | Không |
| Phiếu trừ bồi thường | Xác nhận/phản đối của mình | Xác nhận/phản đối của mình | Lập/duyệt theo căn cứ/giới hạn | Không |
| Báo cáo nhân sự/công/lịch/task | Giờ phân công cá nhân qua báo cáo cũ | Cơ sở được giao | Cơ sở sở hữu | Không |
| Báo cáo lương/quỹ/tăng đơn giá/công ty | Không | Không | Có trong scope | Không |
| Sửa danh mục chức vụ/level/khu vực | Không | Không | Có trong scope | Không |

Các endpoint tự phục vụ có thể yêu cầu tài khoản liên kết hồ sơ nhân viên; sở hữu cơ sở không tự tạo hồ sơ công/lương cho owner. Admin nền tảng không mặc nhiên đọc lương, hợp đồng hoặc nội dung nhân sự. KHub không dùng bậc chức vụ hoặc màu nhãn để quyết định quyền.

## Quan hệ trong database

- users.role: CHECK chỉ employee/owner/admin.
- branch_ownerships: liên kết chủ sở hữu với cơ sở.
- branch_managements: liên kết user/cơ sở, active/version/granted_by; không đổi users.role.
- employees.user_id: tài khoản gắn hồ sơ nhân viên; tài khoản chưa liên kết không tự có dữ liệu cá nhân.
- catalog_entries và employees.position_id/level_id/area_id: FK phân loại hồ sơ; không có bảng gán permission theo chức vụ.
- auth_sessions: session có thể bị thu hồi; backend đọc trạng thái account/cơ sở/grant hiện tại. Không chỉ ẩn nút frontend.

Nguồn code: backend/app/security.py, management.py, branches.py, contracts.py, payroll_finance.py, hr_reports.py, catalog.py và models.py. [Sơ đồ FK thực tế](../database/relationships.mmd), [database/pgAdmin](../database/KHUB-PGADMIN.md).

## Kiểm chứng và kết luận

21 tests PostgreSQL pass, 2 cảnh báo dependency, 26,36 giây: branch_scope, management, hr_reports, payroll_finance, catalog, database_security. [JUnit](../verification/permissions-pgadmin-2026-11-18/postgres.xml).

Đợt này đối chiếu và thiết lập pgAdmin, không chuyển KHub sang6 role hoặc RBAC tùy chỉnh. Nếu mở rộng theo iPOS, cần ADR/schema/API/UI cho permission theo chức vụ, scope HRtoàn công ty và workflow nhiều cấp; không chỉ thêm nhãn role trên giao diện.
