# Hoàn thiện các chức năng còn thiếu — 18/11/2026

Yêu cầu trực tiếp: hoàn thành chức năng còn thiếu, gom mọi bước bắt buộc người dùng tự thực hiện vào một file hướng dẫn chi tiết. Đây là triển khai, không chỉ lập kế hoạch. Giữ bất biến quyền/UTC/published/payroll và không đổi tài liệu nguồn.

| Gate | Kết quả cần có | Trạng thái |
|---|---|---|
| B01 | Ảnh công việc và tệp hợp đồng riêng tư: upload/xem/tải/xóa/retention/audit/quota, scope trước dữ liệu, PG và UI | verified_local;10PGpass/browser1440/360pass |
| B02 | Xuất PDF Unicode và ký PDF bằng certificate cấu hình, kiểm chứng chữ ký; tệp scan gắn đúng revision | verified_local;3PGpass/PDFUnicode-render/crypto-validation/browser1440/360pass |
| B03 | Google OAuth authorization-code/PKCE/state/nonce, liên kết có xác minh, không tự cấp role, giữ MFA | verified_local;9PGpass/browser1440/360pass; Google Cloud thật cần cấu hình thủ công |
| B04 | Quy trình duyệt nhiều bước theo phiên bản, độc lập duyệt/step authority/scope/race/audit | verified_local;22PGpass/browser1440/360pass |
| B05 | Công thức lương cấu hình hiệu lực/preview/snapshot/closed invariant; không tự áp luật hoặc khoản tiền mặc định | verified_local;14PGpass/browser1440/360pass |
| B06 | Chấm công server nonce/WebAuthn/vị trí/session/event/review→approvedwork, camera/liveness adapter thật khi cấu hình | verified_local;6PGdevicepass/browser1440/360pass; cloud/physical UAT thủ công |
| B07 | Hoàn thiện UI/báo cáo/settings/manual guide/fullPG/build/browser/runtime | verified_local;164PGpass/1Redis skip/build4632/23source+6finalbundlepass |

File duy nhất người dùng cần đọc để tự cấu hình: `docs/operations/HUONG-DAN-CAC-BUOC-THU-CONG.md`. Ghi rõ thao tác người dùng và kết quả kiểm tra; không gọi thiếu mã triển khai là việc thủ công. Các tài khoản cloud, DNS, chứng thư/khóa riêng, consent và thao tác trên điện thoại thật không thể giả chứng minh trong fixture. Không mua/deploy hoặc lấy sinh trắc người thật tự động. Cấu hình chưa có phải fail-closed với nhãn thật, vẫn hoàn thiện API/UI và kiểm thử adapter ở local.

B01 thay models/migration0028/private_files.py/authorization/main + component PrivateFiles/Tasks/Contracts, worker purge, tests/docs. Giả định tệp tối đa700000bytes; ảnh JPEG/PNG được decode/re-encode bỏ metadata, PDF tải dưới dạng attachment; mặc định retention90ngày cấu hình, không gửi tệp tới AI. Gate cần PG IDOR/quota/deleted/expiry/version/terminal, browser upload/error/download/readonly ở1440/360.

B07 chốt19/11: mã nghiệp vụ giữ nguyên sau fullPG; lỗi layout mobile đã sửa, buildfinal12m56 và6nhóm bundle chịu ảnh hưởng đạt ở1440/360.23nhóm source sau sửa và23nhóm bundle trước sửa đều đạt. Acceptance/source/dist hashes trong docs/verification/remaining-hrm-2026-11-18/acceptance.json; provider thật/thiết bị/hosting vàRedis riêng theo manual, chưa deploy.
