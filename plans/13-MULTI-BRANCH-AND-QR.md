# Mở rộng quản lý nhiều cơ sở và QR đăng ký lịch

Cập nhật14/11: luồng tạo cơ sở hai bước/QR mở web chấm công theo [plan30](30-BRANCH-ONBOARDING.md). QR này chỉ điều hướng; không thay QR đăng ký lịch hoặc xác thực hiện diện. Trạng thái thực/migration0018/PG acceptance theo STATUS, không suy hoàn thành từ thiết kế bên dưới.

## Quyết định cập nhật 06/10

Người dùng chốt employee/owner/admin, thay đề xuất cấp1/2/3 bên dưới. Rule hiện hành: docs/architecture/ROLE-RULES.md. Ownership, catalog và bộ chọn cơ sở đã triển khai; QR chưa triển khai. Chấm công/lương/thiệt hại theo plan14.


Ngày 06/10/2026. Người dùng yêu cầu mở rộng trực tiếp; đây là phạm vi mới, không phải nội dung đã triển khai hoặc yêu cầu suy ra từ Word. Dùng stack hiện hữu, không thêm microservices.

## Quyền cần chốt

Đề xuất đang chờ người dùng xác nhận: cấp 1 quản lý toàn chuỗi, cấp 2 quản lý nhóm cơ sở được giao, cấp 3 quản lý một cơ sở; nhân viên là vai trò riêng. Phương án thay thế là cấp 3 trưởng ca, cần ma trận quyền khác. Chưa migration role khi ý nghĩa cấp chưa rõ.

| Hành động | Cấp 1 đề xuất | Cấp 2 đề xuất | Cấp 3 đề xuất | Nhân viên |
|---|---|---|---|---|
| Tạo/ngừng hoạt động cơ sở | Có | Không | Không | Không |
| Cấp/thu hồi quyền quản lý | Cấp 2/3 | Cấp 3 trong cơ sở được giao | Không | Không |
| Quản lý nhân viên, mở đăng ký, tạo QR | Toàn chuỗi | Cơ sở được giao | Cơ sở được giao | Không |
| Draft/solver/publish và duyệt đổi ca | Toàn chuỗi | Cơ sở được giao | Cơ sở được giao | Không |
| Khai báo rảnh, chọn ca | Không sửa thay mặc định | Không sửa thay mặc định | Không sửa thay mặc định | Chính mình |
| Báo cáo | Toàn chuỗi | Phạm vi được giao | Một cơ sở | Chính mình |

Không suy quyền từ số cấp đơn thuần: kiểm tra capability + membership + scope + object trên mỗi API. Cấp 2 không cấp quyền ngang/cao hơn mình; cấp 3 không thêm quản lý. Chặn tự nâng quyền và thu hồi chủ quản cuối cùng. Quyền thu hồi có hiệu lực với session đang mở, job/apply và QR đã cấp.

## Workflow mục tiêu

1. Cấp 1 tạo cơ sở, cấp tài khoản quản lý và gán phạm vi. Một tài khoản có thể quản lý nhiều cơ sở qua membership.
2. Quản lý chọn cơ sở; tạo hồ sơ nhân viên, mã mời tài khoản; thêm ca/nhu cầu và mở tuần đăng ký với deadline.
3. Tạo QR cho đợt đăng ký, hiển thị tên cơ sở/tuần/hạn và nút tải ảnh/in. Không tự gửi ra ngoài.
4. Nhân viên quét bằng camera điện thoại thông thường; mở URL ứng dụng, đăng nhập nếu cần rồi quay lại đúng đợt. Không cần camera scanner riêng trong app.
5. Nhân viên khai báo khoảng rảnh, chọn các ca nằm trong khoảng rảnh và xem xác nhận đã lưu. Đây là mong muốn, chưa phải lịch làm chính thức.
6. Quản lý xem người chưa đăng ký, đóng đợt; phân công thủ công/OR-Tools, xem thiếu người và công bố phiên bản hợp lệ.

## Dữ liệu và API đề xuất

Hiện `User.branch_id` và role manager/employee chi phối nhiều API; không thay bằng branch_id từ frontend rồi tin trực tiếp.

- Thêm phạm vi chuỗi được lưu rõ (organization), branch membership của quản lý và vai trò/capability. Migration bảo toàn tài khoản hiện tại; quy tắc ánh xạ manager cũ cần chốt, không tự phong thành chủ chuỗi.
- Giai đoạn đầu mỗi nhân viên thuộc một cơ sở; chưa điều chuyển/làm đồng thời nhiều cơ sở. Không xóa dữ liệu published khi đóng cơ sở.
- API cơ sở/manager-memberships và context chọn cơ sở; query keys, cache, URL, reports, audit và worker snapshot đều chứa scope đã kiểm tra.
- QR link lưu period_id, issuer, token_hash, expires_at, revoked, version. Token ngẫu nhiên trong URL fragment để tránh gửi vào access log/referrer; app POST resolve token, không ghi token vào analytics/log/cache lâu dài. Backend chỉ lưu hash.
- `POST /periods/{id}/registration-links`, `POST /registration-links/resolve`, `DELETE /registration-links/{id}`: tạo/resolve/thu hồi, kiểm tra quyền và trạng thái đợt.
- QR dùng chung cho đợt, không dùng một lần vì nhiều người cùng quét. Đây là liên kết điều hướng, không là session hoặc quyền đăng ký. Mã mời tài khoản hiện tại vẫn dùng một lần, riêng biệt.
- Resolve trước đăng nhập chỉ trả trạng thái chung, không lộ danh sách nhân viên/lịch. Sau đăng nhập kiểm tra employee membership, deadline/open, scope. Link đóng/hết hạn/thu hồi có màn hình rõ và đường về lịch cá nhân.
- Link hết hạn không muộn hơn deadline, kiểm tra lại mỗi mutation; deadline mở lại không tự hồi sinh link cũ. QR tải xuống không chứa PII.

## UI/UX

- Menu Cơ sở dạng cards: tên, địa chỉ, người phụ trách, số nhân viên; tìm/lọc và trạng thái. Danh sách chỉ trong scope.
- Branch switcher cố định trên header; đổi cơ sở xóa dữ liệu cache hiển thị cũ, reset tuần hợp lệ, chặn request cũ hiển thị nhầm.
- Trang Quản lý: tên, cấp, cơ sở được giao, trạng thái, lịch sử cấp quyền. Không dùng đăng ký công khai để tạo manager.
- Modal QR: preview, tuần/deadline, tải PNG/in, copy link, thu hồi/tạo lại. Có hướng dẫn text thay QR cho accessibility.
- Mobile đăng ký: chọn ngày, từ–đến/qua đêm, ca mong muốn, trạng thái lưu/lỗi; phân biệt rõ rảnh, mong muốn, đã phân công.
- Giữ design Ca Mộc và reduced motion; chuyển cơ sở dùng loading thật, không giấu lỗi bằng animation.

## Lát cắt triển khai và nghiệm thu

| Task | Dependency | Nghiệm thu |
|---|---|---|
| T14 Scope/RBAC nhiều cơ sở | Chốt cấp và migration manager cũ | PG tests cấp/thu hồi quyền, IDOR, foreign branch, quyền cao hơn; phiên cũ không giữ quyền đã thu hồi |
| T15 Cơ sở và quản lý | T14 | CRUD + memberships UI/API, bảo toàn dữ liệu cũ, không mất chủ quản cuối cùng, hai người sửa stale bị chặn |
| T16 Lịch theo cơ sở | T15 | Toàn chu kỳ rảnh→solver→publish→swap/report đúng scope; job stale/thu hồi quyền không apply; regression overnight/rest/overlap vẫn pass |
| T17 QR đăng ký | T16 | Tạo/tải/scan trên điện thoại, login return path an toàn; sai cơ sở/expired/revoked/closed bị chặn, submit race với đóng đợt không ghi lén |
| T18 E2E và bàn giao | T17 | Hai cơ sở, ba cấp và nhân viên; đổi context không lộ dữ liệu; migration/restore thật, docs/OpenAPI/types/ADR và recording có evidence |

Giữ mọi hard constraints UTC `[start,end)`, UI Asia/Ho_Chi_Minh; AI không ghi lịch; published bất biến. Chỉ đánh dấu verified khi có checks thực. Không lấy scope từ QR để bỏ qua quyền. Chưa xác nhận nhân viên đa cơ sở, không triển khai chức năng đó trong lát cắt này.
