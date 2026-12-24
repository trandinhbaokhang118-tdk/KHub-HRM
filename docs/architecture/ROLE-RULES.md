# Quy tắc quyền KHub

## Cập nhật 19/11: các luồng đã hoàn thiện

[ADR019](ADR-019-VERSIONED-APPROVAL-STEPS.md) bổ sung 1–5 bước tuyến tính cho nghỉ phép/công/hồ sơ/công việc/đổi ca. Owner cấu hình phiên bản và đổi các bước còn lại có audit; không vượt quyền của người đang được giao bước. Mỗi quyết định kiểm tra quyền hiện tại, scope và người tham gia. Bước trung gian không tạo công tính lương hoặc công bố lịch. Yêu cầu cũ giữ snapshot quy trình.

[ADR020](ADR-020-VERIFIED-ATTENDANCE-FORMULAS.md) bổ sung passkey/GPS/phiên thiết bị, camera có consent và duyệt mẫu độc lập. Owner cấu hình; nhân viên đăng ký và chấm công cho mình, không tự duyệt công/mẫu. Chỉ công duyệt cuối mới tính lương. Công thức lương/PDF ký số vẫn owner-only; Google theo ADR-030 đăng nhập trực tiếp bằng email đã được Google xác minh; giữ quyền tài khoản hiện có, lời mời hợp lệ tạo employee và email mới tạo owner riêng. Các bước cloud, thiết bị thật và vận hành trong [file hướng dẫn thủ công](../operations/HUONG-DAN-CAC-BUOC-THU-CONG.md).

## Cập nhật18/11: quyền theo thao tác và bộ phận

[ADR018](ADR-018-ACTION-PERMISSIONS-DEPARTMENT-SCOPE.md) bổ sung vai trò nghiệp vụ do owner quản lý, giữ ba role chính. `/me` trả permissions và permission_scopes; mỗi quyền có toàn cơ sở hoặc tập bộ phận. Nhiều phân công hợp quyền; quyền đọc rộng không mở rộng quyền ghi hẹp. Chức vụ hồ sơ không tự cấp quyền. Legacy BranchManagement vẫn là toàn quyền nghiệp vụ cũ, phải xác nhận thay hoặc thu hồi khi cấp vai trò hạn chế.

[ADR031](ADR-031-POSITION-PERMISSION-TEMPLATES.md) bổ sung mẫu quyền CMS gắn với danh mục chức vụ. Owner lưu cấu hình mẫu, rồi cấp riêng cho tài khoản tại Phân quyền. Thay đổi mẫu đã cấp có hiệu lực qua resolver hiện hữu; ngừng chức vụ qua form ngừng mẫu liên kết. Không tự gán grant từ position_id và không mở quyền tài chính/owner/admin.

Owner cấp/thu hồi role/grant có version, lý do, lịch sử bất biến. Delegate không cấp quyền/tài chính/hợp đồng/ownership/admin. Backend lọc trước count/page và kiểm tra object; mutation đọc lại phiên, tài khoản và grant sau khóa. Worker kiểm tra quyền hiện tại và bộ phận người nhận. Quyền và dữ liệu cache giao diện được cập nhật khi `/me` đổi; API là nơi quyết định cuối cùng. Acceptance mới theo plan34, không suy ra từ ma trận lịch sử bên dưới.

## Bổ sung 07/10: quản lý được ủy quyền

Giao việc: owner/delegate tạo cho nhân viên active có tài khoản trong cơ sở; employee chỉ đọc/cập nhật checklist/gửi việc của mình. Quản lý khác người nhận duyệt hoặc trả lại; mọi quản lý trong scope được hủy việc chưa kết thúc. Completed/cancelled khóa thao tác; version/branch lock chống ghi đè. Admin không tham gia; API hồ sơ nhân viên không được khóa hay sửa account owner/admin.

Theo ADR-009, owner giao/thu hồi grant cho employee ở từng cơ sở. Employee có grant được quản lý đội ngũ/kỹ năng/ca/lịch/solver/đổi ca/báo cáo phân công trong scope đó; không cấp quyền, tạo/sửa cơ sở hay chỉnh policy giờ/nghỉ. Backend recheck grant sau branch lock. /me trả can_manage_branch; nhãn Quản lý cơ sở màu xanh lam có chữ, không đổi role tài khoản. Người quản lý không tự duyệt đổi ca hoặc nghỉ phép có mình tham gia. Quy tắc “không có role manager” bên dưới vẫn đúng; grant là lớp quyền bổ sung.

Nghỉ phép có pending/approved/rejected/cancelled và version; chỉ own request cho employee thường, quản lý độc lập phê duyệt; owner cấu hình loại/hạn mức. Không duyệt nghỉ trùng ca published trước khi điều chỉnh lịch; nghỉ approved bị loại khỏi eligibility/solver/apply/manual assignment. Quyền lương/sinh trắc chưa được cấp qua grant này.

Ngày 06/10/2026. Ba vai trò theo yêu cầu người dùng: `employee`, `owner`, `admin`. Mỗi tài khoản một vai trò. Màu chỉ hỗ trợ nhận biết; quyền do backend quyết định.

## Bất biến

- Deny by default; đăng ký công khai/mã mời không nhận role, quyền sở hữu, trạng thái thanh toán hay branch do người dùng tự chỉ định.
- Theo [ADR-035](ADR-035-WORK-PROFILES.md), mỗi hồ sơ nhân viên thuộc một chi nhánh. Một tài khoản có thể làm nhân viên ở nhiều nơi và đồng thời sở hữu nhiều công ty. Quyền chủ chỉ áp dụng trong công ty được chọn. Owner sở hữu nhiều cơ sở qua branch_ownerships; chọn cơ sở trên UI không thay quyền hoặc hồ sơ tài khoản. Admin không có quyền nghiệp vụ mặc định.
- Mọi request kiểm tra session, active account, active branch, ownership/membership và object scope. X-Branch-ID là yêu cầu chọn context, không là bằng chứng quyền.
- Owner A không xem/sửa nhân viên, lịch, lương, sự cố của owner B. Employee chỉ dữ liệu cá nhân; không xem draft lịch, lương hoặc sự cố người khác.
- Không dùng số cấp hay màu sắc để suy quyền. Không có role manager độc lập trong mô hình mới.
- Thu hồi membership/khóa account có hiệu lực với session còn hạn. Branch lock kiểm tra lại quyền trước mutation lịch. Không đổi role bằng API cập nhật hồ sơ.
- Lương, thiệt hại và sinh trắc học là dữ liệu riêng; admin chỉ vận hành hệ thống, không đọc nội dung mặc định. Quyền hỗ trợ khẩn cấp nếu bổ sung phải có phạm vi/thời hạn/lý do/audit riêng.

## Ma trận quyền mục tiêu

| Hành động | Employee | Owner | Admin |
|---|---|---|---|
| Profile/password | Chính mình | Chính mình | Chính mình |
| Danh sách cơ sở | Cơ sở mình | Cơ sở sở hữu | Danh mục hệ thống |
| Tạo/sửa tên, địa chỉ cơ sở | Không | Cơ sở sở hữu | Không sửa nghiệp vụ |
| Khóa/mở lại cơ sở | Không | Không | Có lý do/version/audit |
| Cấp chủ cơ sở, khóa account | Không | Không | Quy trình provisioning riêng |
| CRUD nhân viên/mã mời | Không | Cơ sở sở hữu | Không |
| Availability/đăng ký QR | Chính mình | Mở/đóng đợt của cơ sở | Không |
| Draft/solver/publish/swap/report | Own published/own request | Cơ sở sở hữu | Không |
| Chấm công | Chính mình | Chính mình + duyệt ngoại lệ nhân viên thuộc cơ sở | Không |
| Bảng lương | Bản đã chốt của mình | Soạn/chốt/xác nhận thanh toán trong scope | Không |
| Thiệt hại | Own hồ sơ/giải trình/khiếu nại | Lập/xác minh/quyết định trong scope | Không |

Quyền provisioning, chấm công, lương và thiệt hại phía trên là thiết kế mục tiêu, chưa là chứng nhận đã triển khai. Không tự tạo admin từ màn hình signup. Chủ cơ sở không cấp admin hoặc tự nhận cơ sở người khác.

## Migration và bản triển khai hiện tại

Migration0005 chuyển manager cũ thành owner của cơ sở hiện hữu; không phong thành admin. Nếu một cơ sở có nhiều manager, migration dừng để chọn chủ rõ ràng, không tự chọn một người và mất quyền những người còn lại. Dữ liệu nhân viên/lịch cũ giữ nguyên.

Đã triển khai ownership, catalog/create/edit, context switch, nhãn role, admin catalog/status và chặn admin khỏi API nghiệp vụ. Chưa có màn hình provisioning admin/owner hoặc chuyển nhượng cơ sở. DB không tự cấp owner cho user mới chỉ vì branch_id trùng.

## Acceptance bảo mật

Ngoại lệ công khai14/10 theo [ADR-014](ADR-014-PUBLIC-AGGREGATES.md): chỉ tổng nhân viên active/ca published trong ngày/phút phân công toàn hệ thống không demo,7trường whitelist, không filters. Không thay quyền đọc record/profile/lịch/lương của mọi vai trò hoặc khách chưa đăng nhập.

PostgreSQL thật kiểm tra owner đổi context không ghi branch_id account, nhân viên không chọn cơ sở khác, chủ khác bị chặn, admin không gọi API nghiệp vụ, khóa cơ sở có hiệu lực, stale version409 và membership thu hồi chặn session cũ. Mở rộng lương/chấm công phải thêm tests riêng, không suy pass từ tests scope hiện tại.

## Đăng ký chủ cơ sở — 18/11/2026

HRM sidebar18/11: Tuyển dụng cho owner/delegated manager trong cơ sở; employee thường/admin không đọc candidate. Hợp đồng: chỉ owner quản lý mẫu, nháp, phát hành và kết thúc; employee (kể cả delegate) chỉ xem/xuất phiên bản đã phát hành của chính mình, không thấy nháp hoặc hợp đồng đồng nghiệp. Nội dung plaintextprivate/phiên bản bất biến, không có URLpublic; phát hành nội bộ không chứng nhận chữ ký số hoặc hợp đồng đã ký. Không tự áp lương/lịch từ văn bản hợp đồng. ADR-016/plan32 và evidence ghi giới hạn.

Theo xác nhận trực tiếp và [ADR-015](ADR-015-SELF-SERVICE-OWNER.md), chủ cơ sở tự đăng ký email/password không mã mời, chỉ tạo organization/branch/ownership mới của mình. Không được chọn role hoặc cơ sở khác. Admin provisioning/activation vẫn giữ; nhân viên dùng mã mời ở `/register-employee`. Quy tắc trước đây chỉ admin cấp owner được mở rộng bởi quyết định này. Trạng thái kiểm chứng thực tại STATUS.

## Sidebar HRM — thực thi local 18/11/2026
Owner quản lý hợp đồng/mẫu, KPI, chứng từ tiền, cấu hình lương và danh mục phân loại; employee kể cả delegate chỉ hợp đồng đã phát hành/chứng từ tài chính của chính mình. Delegate không đọc lương đồng nghiệp, công ty, cấu hình tiền hoặc sửa catalog. Manager được báo cáo nhân sự/công/lịch/task trong cơ sở; báo cáo salary/fund/raises owner-only. Admin không nghiệp vụ.
Internalposts: manager draft/publish/archive, employee published/read-own, receiptprogress manager-only. Recruitment manager trong scope; hire tạo hồ sơ chưa account. Catalog position/level/area FK đúng kind+branch, archive giữ liên kết cũ và chặn gán mới; level hồ sơ không thay EmployeeSkill.
Cấu hình tiền có phiên bản/ngày hiệu lực và mặc định chưa áp. Phụ cấp preview→ownerxácnhận tạo voucher nháp; tăng đơn giá preview→ownerxácnhận tạo WageRate mới, không background tự thay tiền. Các policy công đoàn/công chuẩn/hệ số chỉ tham chiếu, không ngầm thành khấu trừ/công thức. Kỳ đã chốt giữ nguyên. Báo cáo thiết bị chưa có nguồn trả unavailable, không suy là không gian lận. Xem ADR017 và plan32/evidence để biết phạm vi kiểm chứng, không suy production từ đoạn này.

## Ngoại lệ đọc đăng ký ca23/11/2026
Theo yêu cầu trực tiếp, admin đã MFA được đọc danh sách đăng ký ca của cơ sở bằng GET /branches/{bid}/registrations, phân trang100. Owner/quản lý đọc GET /periods/{pid}/registrations theo schedule.read và scope nhân viên. Không cấp admin quyền ghi lịch hoặc sửa đăng ký. Ngoại lệ này thay quy tắc cấm đọc nghiệp vụ cho riêng danh sách đăng ký.

## Không gian nhân viên28/11
Employee thường có trang Hôm nay riêng; người có grant quản lý giữ workspace theo quyền. GET /me/schedule thêm coworkers chỉ danh sách tên nhân viên khác có ActiveAssignment cùng shift đã công bố/cùng cơ sở. Không cấp quyền đọc employee records hoặc lịch khác. Thông báo chỉ own, PATCH người khác404. Xem plan39; giao diện không thay actor/object permission.

## Admin nền tảng —02/12/2026
Theo ADR028: admin MFA quản lý metadata và khóa/mở tài khoản owner/employee có version, lý do, lịch sử bất biến; thu hồi toàn bộ phiên, không tự đổi role hoặc mở owner đang chờ kích hoạt. Cài đặt homepage/public whitelist và chính sách backup có version/audit. Quản lý phiên/mật khẩu vẫn chỉ tài khoản chính mình. Không mở quyền đọc lương/sinh trắc/hồ sơ riêng. Backup policy không đồng nghĩa worker backup đã chạy; trạng thái chưa kiểm chứng được thể hiện rõ.

02/12 ngoại lệ local theo người dùng: .run/mfa-login-paused tạm bỏ OTP cho đăng nhập và MFA gate admin ở development, không cấp quyền nghiệp vụ hoặc đổi role. mfa_verified vẫn phản ánh xác thực thật; /me.mfa_required cho UI. Production luôn yêu cầu MFA như trước. Xóa marker bật lại, giữ nguyên secret/recovery.

## Admin CRUD và cấp quyền cơ sở —02/12/2026 (AC04)
Theo yêu cầu người dùng, admin MFA được tạo/sửa tên hiển thị tài khoản employee, tạo/sửa metadata cơ sở thuộc doanh nghiệp hiện hữu; xóa quyền truy cập/cơ sở là ngừng truy cập/ngừng hoạt động, giữ dữ liệu lịch sử. Admin cấp/thu hồi vai trò nghiệp vụ whitelist theo toàn cơ sở cho employee hoạt động cùng doanh nghiệp, version/lý do/audit. Admin cấp thêm quyền thì thu hồi phiên. Khi rút quyền quản lý, giữ phiên hợp lệ và đồng bộ lại quyền theo ADR-028. Quyền theo bộ phận giữ luồng owner hiện hữu. Không đổi role chính, tự cấp admin/owner, chuyển ownership hoặc mở quyền đọc riêng lương/sinh trắc/hợp đồng. Ngoại lệ này thay hạn chế admin chỉ khóa/mở ở phần lịch sử trước; xem ADR028/plan37 và STATUS về kiểm chứng.
AC07: admin qua gate quản trị được đọc số lượng tổng hợp theo trạng thái cho nhân sự, tin tuyển dụng, kỳ đăng ký lịch và công việc tại một cơ sở đã chọn. API trả số đếm, quyền nghiệp vụ chi tiết tiếp tục theo tài nguyên.

## Quyết định bổ sung về nâng quyền

[ADR-034](ADR-034-ADMIN-PROMOTION.md) thay giới hạn đổi vai trò chính qua trang quản trị ở ADR-028 cho các trường hợp nhân viên thành chủ cơ sở mới, nhân viên hoặc chủ thành Admin và khôi phục Admin đã nâng quyền về vai trò cũ. Admin không tự đổi vai trò. Quyền chi nhánh hiện hữu vẫn đi qua phân công nghiệp vụ.

### Lời mời nhân viên từ 25/12/2026

Mỗi hồ sơ nhân viên thuộc một chi nhánh. Theo quyết định ngày 25/12, một tài khoản đăng nhập được liên kết thêm hồ sơ ở nơi khác sau khi người nhận xác nhận mã mời. Quyền quản lý được cấp ở nơi khác không tạo hồ sơ nhân viên thứ hai. Chủ cơ sở vẫn quản lý được nhiều chi nhánh.

- Hồ sơ mới chưa có tài khoản liên kết không cấp quyền. Email đã có tài khoản phải đăng nhập và xác nhận mã qua Gia nhập công ty. Giữ nguyên hồ sơ cũ, chặn liên kết trùng tại cùng chi nhánh. Không tự động chuyển hồ sơ, lịch, lương hay quyền giữa các nơi làm việc.
- Khi phát hành mã, lưu email nhận tại thời điểm cấp. So khớp email này với hồ sơ hiện hành và email đăng ký, bỏ khoảng trắng ngoài và không phân biệt hoa thường. Thay đổi email yêu cầu cấp mã mới. Mã không bị tiêu thụ khi nhập sai email.
- Hồ sơ cũ không có email dùng luồng mã thủ công. Luồng nhận mã qua email luôn yêu cầu đúng người nhận. Mã có hiệu lực 10 phút, một lần.

## Xóa cơ sở ngừng hoạt động
[ADR-036](ADR-036-BRANCH-DELETION.md) thay quy tắc đồng nhất khóa với xóa cơ sở. Chỉ admin qua kiểm tra phiên và MFA theo cấu hình được xóa cơ sở đã khóa. Không xóa hồ sơ, lịch, dữ liệu công hoặc lương.
