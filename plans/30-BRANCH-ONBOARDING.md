# Khởi tạo chi nhánh KHub — 14/11/2026

## Cập nhật giao diện theo ảnh — 18/11/2026

Luồng hiện hữu: owner vào Cơ sở → Thêm cơ sở hoặc Thiết lập chấm công trên card. Theo yêu cầu mới, giữ bố cục tiến trình trái/nội dung ba bước và QR phải, áp dụng nền kem, teal#147568/#0e594f và điểm nhấn cam KHub. Thẻ tiến trình bám khi cuộn desktop, mobile xếp dọc; không thêm mục điều hướng/chức năng iPOS chưa có. Chỉ đổi presentation và browser harness; không đổi API/schema/RBAC. Đây là onboarding chi nhánh, chưa phải đăng ký tài khoản cá nhân không mã mời. Nghiệm thu: tạo một lần, SSID giữ được, stale recovery, QR tải được, branch/login return đúng, desktop/mobile không tràn; browser API fixture không chứng minh PostgreSQL hoặc check-in thật. Kết quả thực ở STATUS và evidence18/11.

Yêu cầu trực tiếp: đối chiếu hai ảnh onboarding iPOS, bổ sung trường và hoàn thiện form/nút/banner/QR. Lát cắt T15 + thiết lập hỗ trợ T19, không triển khai tích hợp POS hoặc xác thực Wi-Fi giả.

## Giả định và nghiệm thu

- Owner tạo chi nhánh bằng tên, tỉnh/thành phố, xã/phường, địa chỉ chi tiết. Nhập địa danh trực tiếp để không phụ thuộc danh mục bên ngoài; không tự suy địa chỉ cũ.
- Tạo thành công mới chuyển bước 2; không gửi lại POST khi quay lại. Có trở về danh sách, mở lại thiết lập từ card và vào chi nhánh vừa tạo.
- Lưu SSID (không mật khẩu), có kiểm tra phiên bản/quyền owner/object, dữ liệu giữ qua tải lại. Đây là hướng dẫn kết nối, không là bằng chứng hiện diện.
- QR thật do backend tạo, mở web KHub/chấm công với ngữ cảnh cơ sở sau đăng nhập; tải SVG, sao chép URL/tài khoản có phản hồi và lỗi. Không dùng QR iPOS hay link App Store giả. Cảnh báo loopback khi local không mở được trên điện thoại.
- Nút kiểm tra chỉ kiểm tra kết nối API và cấu hình đã lưu, không ghi công/lương; UI nói rõ chưa bật check-in tự động. Banner hướng dẫn có nội dung và hành động thật, không nút FABi không tích hợp.
- Giữ địa chỉ/API cũ tương thích, migration bổ sung không xóa dữ liệu; admin không được đọc/lưu thiết lập riêng của owner, employee không sửa chi nhánh.

## File và kiểm chứng

Models/migration/branches.py + tests PG thực; Branches.tsx + BranchOnboarding.tsx/CSS; entry helper và auth giữ return path nội bộ; STATUS/evidence/error playbook. Typecheck, lint, frontend tests, PG tests cho stale/IDOR/quyền/không phát sinh công, build; browser desktop/mobile nếu runtime cho phép, ghi rõ giới hạn khi bị chặn.

18/11 xác nhận tiếp: onboarding phục vụ public owner signup theo ADR-015. Branch tạm onboarding_pending được cập nhật ở bước1, không tạo chi nhánh thứ2; bước2 dùng thiết lập thực hiện hữu. Ràng buộc địa chỉ/version/ownership backend vẫn kiểm tra.

## Chi nhánh dạng bảng và trang gói riêng — 29/11/2026
Yêu cầu trực tiếp cập nhật: bỏ tạo cơ sở khỏi sidebar, chỉ giữ bộ chuyển cơ sở. Danh mục → Chi nhánh có bộ lọc hoạt động/WiFi, tìm tên không dấu + Lọc/reset, bảng #/ID/tên/địa chỉ/WiFi/bản quyền/trạng thái/thao tác và phân trang10/20/50. Tạo qua Thêm mới dùng onboarding có sẵn; sửa, giao quyền, WiFi/QR, vào cơ sở giữ API/quyền hiện hữu. Gia hạn mở /branches/:branchId/subscription không có sidebar entry; đọc danh sách owner để kiểm tra branch, route employee bị chặn.
Gói KHub dự kiến KH4/KH10/KH20/KH30/KH50/KH MAX, giới hạn4/10/20/30/50/khônggiới hạn; giá80/150/200/250/350/550 nghìn đồng/tháng lấy từ ảnh làm dự toán, chưa chính sách thương mại đã chốt. Chọn chi nhánh, chọn gói/chu kỳ1/3/6/12, kiểm tra vượt nhân viên, tính/tải dự toán UTF8. Chưa có billing, subscription entitlement, ngày hết hạn hoặc FABi credentials/API; không giả kích hoạt hay thành công đồng bộ. FABi hiển thị giải thích chưa kết nối; nút Nâng cấp mở dự toán và nêu trạng thái rõ. Cần người dùng chốt giá/gói, tích hợp thanh toán và FABi để hoàn tất các tích hợp thương mại; không áp giới hạn trả phí vào nghiệp vụ khi chưa chốt.
Backend list thêm wifi_configured boolean cho owner, null cho employee/admin, không lộ SSID; không schema/migration. Kiểm chứng và giới hạn ở STATUS.

29/11 làm rõ: bỏ toàn khung Cơ sở đang chọn/Đổi cơ sở trên sidebar, chuyển toàn thao tác sang bảng Chi nhánh. Browser harness chọn nút Vào chi nhánh thay selector đã xóa.

## WiFi chấm công trong Cài đặt —30/11/2026
Nguồn trực tiếp4ảnh trong asset (giữ nguyên). Trang /settings/wifi owner-only từ cardCài đặt và FunctionSearch, mobile1cột/web2trường ngang: chọnbranch, hộpinfo, LấyWiFihiệntại, SSID/MAC cóclear, Lưu, reloaddirtyconfirm; version409 khôngmấtinput, switchbranchdirtyguard, beforeunload và pending chặnđổi. Nút Chấm côngowner ở Tổng quan mở notice khi branches.wifi_configured=false rồi dẫn tới cấu hình; không biếnWiFi metadata thànhgating xácthực toàn bộattendance.
Schema0043 branches.wifi_bssid17char. APIattendance-setup GET/PUT thêm MACnormalizeuppercase/colon, validatepair/SSID32bytes, giữownerownership/revoked/liveSession/active/version/branchlock/audit. Clientlegacy bỏMAC giữ nếuSSIDkhôngđổi, đổiSSID/xóa thìclearMAC cũ; legacySSIDonly vẫn dùngđược. Save tạo1notificationtrongapp choowner, khôngpushOS/email. Khônglưupassword/khôngđổiverified hoặc tựtạocông. Browser khôngđọcSSID/BSSID; nútLấyinfo hiểnthị hướngdẫnnhậpthủcông, khôngbịa giátrị. NguồnkhảnăngAPI: https://developer.mozilla.org/en-US/docs/Web/API/NetworkInformation . Cầnnativebridge/gateway tin cậy riêng nếu sau này muốn tựđọc/xácthựcmạng.
Acceptance: PG quyền403/foreign404/revoked/stale/concurrency/MACvalidation/legacy/noattendance + UI1440/360/singlePUT/persist/dirty/reload/stale/notice. Kếtquả thực ở STATUS/evidence, không dùngảnhthamchiếu làmthànhcôngprovider.

## Danh mục địa chỉ khi tạo chi nhánh — 07/12/2026

Yêu cầu mới thay trường địa danh nhập tự do ở bước tạo bằng danh sách hai cấp. Bản chụp [Province Open API v2](https://provinces.open-api.vn/) theo [Quyết định 19/2025/QĐ-TTg](https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/19ttg.signed.pdf) gồm 34 tỉnh/thành phố và 3.321 đơn vị cấp xã, lưu trong frontend để không phụ thuộc vào API bên ngoài lúc mở form. Dùng mã để chọn và lọc, gửi tên đầy đủ qua hợp đồng API hiện tại. Đổi tỉnh phải xóa xã đã chọn. Áp dụng cho thao tác tạo mới và hoàn tất chi nhánh chờ khởi tạo.

### Đọc mạng đang kết nối trên Windows — 07/12/2026

Trên website Windows, nút Lấy thông tin WiFi từ Windows mở hướng dẫn sao chép lệnh PowerShell. Lệnh chỉ truy vấn SSID và BSSID của mạng hiện tại và chép hai dòng vào bộ nhớ tạm. Nút Điền cấu hình đọc kết quả hoặc dùng nội dung khách dán, kiểm tra định dạng, hiển thị lại trước khi người có quyền xác nhận Lưu. Không gửi mật khẩu WiFi, không đổi cơ chế ghi công hoặc quyền chi nhánh.
