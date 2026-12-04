# Phân quyền chặt chẽ và hoàn thiện từng trang — 18/11/2026

Yêu cầu trực tiếp: triển khai phân quyền chặt chẽ, sau đó kiểm tra và hoàn thiện từng trang con cùng logic nghiệp vụ đến hết. Mở rộng plan32/33; không coi checklist sidebar cũ là bằng chứng đầy đủ cho quyền mới.

## Giả định và bất biến

- Giữ employee/owner/admin. Vai trò nghiệp vụ được owner khai báo và cấp rõ theo cơ sở/bộ phận; đổi chức vụ hồ sơ không tự tăng quyền.
- Quyền là tập hành động cụ thể; nhiều vai trò hợp quyền. Không cấp tài chính/ownership/admin cho delegate. Không có dữ liệu ngoài scope chỉ vì biết UUID hoặc sửa URL/body.
- Owner-only tiếp tục gồm quyền cơ sở, tài chính, hợp đồng và phân quyền. Baseline nhân viên chỉ dữ liệu cá nhân; admin nền tảng không có nghiệp vụ.
- Phạm vi bộ phận chỉ hỗ trợ chức năng đã có lọc và kiểm tra object đầy đủ: xem nhân viên/hồ sơ, công/nghỉ, công việc/quy tắc lặp. Lịch/solver/công bố/báo cáo tổng hợp/tuyển dụng/nội bộ nháp cần quyền toàn cơ sở; API từ chối gán quyền bộ phận không hỗ trợ.
- Quyền đọc lại sau branch lock trước mutation; worker cũng kiểm tra hành động và người nhận hiện tại. Legacy grant toàn cơ sở phải được thay/thu hồi rõ, không che việc nó đang hợp thêm toàn quyền.
- Không đổi constraints lịch, immutable published, công được duyệt để tính lương, kỳ lương đã chốt và quy tắc tự duyệt.

## Thứ tự và gate

| Phần | Đầu ra và acceptance | Trạng thái |
|---|---|---|
| A01 | ADR018/schema/API/authorization theo hành động, scope bộ phận, role/grant audit/version, recheck mutation/worker; PG permission matrix/IDOR/revoke/race, UI phân quyền và menu/route | verified_local; full136pass và production browser, xem biên bản cuối |
| A02 | Tổng quan + yêu cầu duyệt: đúng capability/scope/totals/empty/error/stale | verified_local; evidence theo STATUS|
| A03 | Nhân viên/mời/hồ sơ/bộ phận: CRUD/quan hệ/import nếu cần, vòng đời/invitation/recovery; không lộ dữ liệu ngoài bộ phận | verified_local; evidence theo STATUS|
| A04 | Tuyển dụng3trang: nguồn/kênh/tin/ứng viên/nhận việc; search/filter/pagination/trạng thái | verified_local; evidence theo STATUS|
| A05 | Hợp đồng2trang: mẫu/nội dung/phiên bản/phát hành/hiệu lực/xuất riêng tư; file/signing chưa provider không giả thành đã ký | verified_local; evidence theo STATUS|
| A06 | Lịch3trang + ca/đăng ký/đổi ca/nghỉ: mọi write revalidate/timezone/phiên bản/solver/độc lập duyệt | verified_local; evidence theo STATUS|
| A07 | Chấm công: tháng/break/overnight/correction/approved/scope/CSV; thiết bị provider/UAT ghi gate riêng | verified_local; evidence theo STATUS|
| A08 | Công việc3trang: CRUD/checklist/submit/review/recurrence/dedupe/scope/ảnh riêng tư nếu triển khai | verified_local; evidence theo STATUS|
| A09 | Nội bộ2trang: draft/publish/ack version/receipt/scope/archive | verified_local; evidence theo STATUS|
| A10 | Lương8trang: nguồn/chốt/trả/chứng từ/KPI/BH/debit; policy thật, không trừ/phạt/giữ tiền ngầm | verified_local; evidence theo STATUS|
| A11 | Báo cáo10trang: nguồn/scope/csv/thời gian/đối soát, unavailable trung thực khi chưa có nguồn | verified_local; evidence theo STATUS|
| A12 | Cấu hình9trang: hiệu lực/version/audit/preview-confirm, không gọi cấu hình tham chiếu là công thức đã áp | verified_local; evidence theo STATUS|
| A13 | Danh mục8trang: CRUD/archive/reference/scope, bộ phận/chức vụ/quyền và quy trình duyệt thực | verified_local; evidence theo STATUS|
| A14 | Cài đặt/auth/MFA/phiên/audit/QR/mobile; fullPG/frontend/build và kiểm tra bundle từng route | verified_local; full136pass1Redis skip, unit19pass, typecheck/lint/Ruff/buildpass,15production suites1440/360pass |

Kết quả cuối: [biên bản](../docs/verification/STRICT-PERMISSIONS-PAGES-2026-11-18.md), [acceptance](../docs/verification/action-permissions-2026-11-18/acceptance.json).14nhóm/51submenu gồm trang phân quyền mới. Không chứng nhận các provider hoặc chức năng chưa triển khai được liệt kê trong biên bản.
Từng trang có: actor/action/scope; tải/empty/error/retry; tìm/lọc/phân trang; tạo/sửa/archive; relation validation; confirm/busy/version/idempotency; backend/state/audit; mobile/keyboard; evidence command/result. Không tự tạo dữ liệu người dùng trong DB vận hành, không reset, không deploy hoặc gửi ngoài.

Files A01: models/migration0027, authorization.py/access_roles.py/security/services + các query domain bị scope, worker, types/access helpers/AccessRoles.tsx/sidebar/routes/button guards, PG tests/browser/docs. Phát hiện lỗi ghi ngay ERROR-PLAYBOOK. Chưa đánh dấu phần sau hoàn tất từ kết quả cũ.



## Yêu cầu duyệt hai vùng theo ảnh —29/11/2026
Yêu cầu trực tiếp/A02: danh mục phía trái như ảnh, bảng tương ứng bên phải; chấmđỏ cho nhóm cópending và bênphải sidebar Yêucầuchờduyệt, thôngbáo chuông tổnghợp nhóm và deeplink category. App/approval-categories/Approvals/types/CSS và backend approvals.py. Querysummarypoll15s + focus, perbranchkey, backend scoped/independent reviewer/actionableworkflow. Duyệt/từchối giữdomainendpoint/version/staleform chốngreplay; invalidatequerysauquyếtđịnh xóapendingdot. Khôngschema/migration.
Nguồncóthật: nghỉ(ngày/nghỉca/tha sản phânloại theo tênloạinghỉ đãlưu), bổsungcông, đổi ca(awaiting_manager), cậpnhậthồsơ, hoànthànhcôngviệc. API category_counts/category/q/page_size1..100 lọc server trước phântrang; counts khôngbịsearchtrang làm mấtpending. Khôngsuy nghỉca từduration vì chưapolicy. Permission-filter menu cho delegate; ownercácmụcảnh.
Giớihạnchưađạtđủmọiluồngảnh: late/early/cover/rotate/outside/newemployee/device/advance/wifi/salary/position hiện là danh mục với thôngbáo chưa cóluồng, khôngdatafake hoặcduyệtgiả. Chưa thêm statushistory/bulkcheckbox giả khi endpointchỉpending. Đãhỏi preference luồngmới duyệtđềnghị haytựápdụnglịch/lương,hộpthoạiasyncchưanhậntrảlời; khôngtựđổirulepayroll/scheduling. Cầnchốtpolicy/triểnkhaiformworkflow tươngứng đểgọimọiluồnghoànthành.
Acceptance látcắthiệncó: category→listđúng,searchreset/pagination,notificationdeeplink/chấmđỏchỉpendingcóquyền,duyệt1POST/dotbiếnmất. Kiểmchứng ởSTATUS.

05/12 usergỡXinđimuộntronginboxvàtrangownerliênkếtcũ: bỏcategorylate, invalidcategoryfallback, owner/manageremployee/requestsredirectapprovals. Giữrequestemployeevàbackendhistory; đây làthayđổigiao diệnkhôngxóadữliệu.
