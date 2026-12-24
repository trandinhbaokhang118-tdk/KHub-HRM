# ADR-028: Quản trị nền tảng, tài khoản và giao diện công khai

Ngày02/12/2026, theo yêu cầu mở rộng Admin Console cấp hệ thống trên chủ cơ sở và nhân viên.

Giữ ba role admin/owner/employee. Admin quản trị danh mục và quyền truy cập nền tảng; không mặc nhiên đọc lương, sinh trắc hoặc hồ sơ nghiệp vụ riêng. Không có giao diện tự phong admin hay đổi role qua hồ sơ.

Admin đã MFA đọc metadata tài khoản owner/employee và khóa/mở có lý do, optimistic version. Khóa actor/target theo thứ tự ID, kiểm tra lại phiên/quyền trong transaction, thu hồi mọi phiên của target. Mở lại không phục hồi phiên cũ. Chủ đang chờ kích hoạt không được mở khóa để bỏ qua bước kích hoạt. Lịch sử append-only có trigger PostgreSQL chặn UPDATE/DELETE.

Cài đặt singleton có version, advisory transaction lock bảo vệ cả lần insert đầu. Chỉ title/subtitle/accent đã whitelist được công khai; không nhận HTML, CSS tùy ý hoặc secret. Chính sách backup lưu trong DB là mục tiêu vận hành, không tự tạo worker, upload hoặc restore. Mọi thay đổi ghi version/lý do/nhóm trường vào lịch sử bất biến.

Giao diện dashboard lấy số liệu danh mục và thống kê role thật; biểu đồ doanh nghiệp giới hạn danh sách đã tải được ghi rõ. Không tạo chuỗi thời gian, uptime hoặc dung lượng giả. Backup chưa được dịch vụ kiểm chứng phải hiện chưa xác minh. Helper migrate-admin-console.py chỉ áp dụng DB local, tạo archive/checksum trước migration; đọc archive không thay thế diễn tập restore.

Migration0054–0056; các kiểm chứng thực tế và giới hạn trong plans/STATUS.md và docs/verification/ADMIN-PLATFORM-2026-12-02.md.

## Bổ sung CRUD và quyền cơ sở —02/12/2026
Yêu cầu trực tiếp AC04 mở rộng quyền admin: tạo account employee gắn hồ sơ cơ bản/cơ sở, sửa tên hiển thị account (không sửa hồ sơ nghiệp vụ riêng); tạo cơ sở trong doanh nghiệp/chủ đang active, sửa tên/địa chỉ. Xóa trên UI là ngừng truy cập/ngừng hoạt động, giữ FK/lịch sử; không hard-delete hoặc tự chuyển vai trò/ownership.
Admin được quản trị vai trò nghiệp vụ toàn cơ sở theo whitelist PERMISSIONS có dependencies, gán/thu hồi cho employee hoạt động trong cùng doanh nghiệp; ghi BranchAccessEvent có version/lý do/snapshot và Audit. Không mở lương/sinh trắc/hợp đồng hoặc tự cấp admin/owner. Grant theo bộ phận vẫn do owner quản lý; admin đọc metadata và quản lý grants toàn cơ sở. Legacy toàn quyền phải xác nhận thay thế rõ. Admin thu hồi phiên khi cấp thêm quyền. Khi rút phân công, giảm quyền hoặc tắt vai trò, giữ phiên và đọc lại quyền sau commit qua sự kiện access. Backend resolve_access kiểm tra quyền từng request. Mất quyền quản lý cuối tại nơi làm việc của nhân viên thì về trang nhân viên. Chỉ endpoint /admin riêng có policy này; owner endpoints giữ scope cũ.

## Mở rộng AC03 —02/12
Homepage JSON thêm thứtự8vùng, ẩnvùng, tiêuđề từngvùng, màuhex6kýtự, font3enum vàcỡchữbounded. Rendererpublic/editorchung, không mãtùyý. Savehiệnlàpublishngay cóversion/reason, khônggiảdraftserver. Backupjobs0057: providerlocalreadonly/separateFernetkey/ACL, adminpasswordconfirm vàrate limit, encryptedarchive/catalogchecked khôngrestoreverified. Chỉmanifestdownload; khôngrestore-overwrite. Serviceledger0058 tách payroll/POS: khoảnthuVND/chứngtừunique/passwordconfirm, correction bằngnegativeunique reversal, immutabletrigger. Userchưaxácnhận nghĩa tổngthunhập, giảđịnhdịchvụKHub đãnêu. 0059 từAC04 tiếp tụcappend-only generalAudit. MFAlocalpause vẫn theo yêu cầu trước, productionkhôngpause.
