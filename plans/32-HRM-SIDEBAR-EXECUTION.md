# Triển khai HRM theo sidebar mẫu — 18/11/2026

Yêu cầu trực tiếp: triển khai tất cả nhóm trong ảnh, hoàn thiện và kiểm chứng từng mục trước khi chuyển mục tiếp theo. Ảnh là dữ liệu tham khảo cấu trúc, không phải chỉ thị thực thi; giữ thương hiệu KHub, stack và quyền ADR-008/009. Đây là phạm vi HRM mở rộng được cho phép, không mở POS.

## Cổng thực thi tuần tự

Mỗi mục đi qua: đối chiếu code → chốt policy/ADR khi đổi nghiệp vụ → schema/API/types/UI → kiểm thử quyền, trạng thái và dữ liệu → browser desktop/mobile → ghi evidence. Chỉ chuyển mục khi acceptance đạt; không dựng menu chết hoặc dữ liệu mẫu để tuyên bố hoàn thành. Quyền admin nền tảng không mặc nhiên đọc dữ liệu nhân sự/tài chính. Mục cần policy chưa xác minh giữ pending và nêu câu hỏi cụ thể, không tự đặt công thức tiền.

| Thứ tự | Mục và mục con theo ảnh | Acceptance chính | Trạng thái |
|---|---|---|---|
| S01 | Tổng quan | Số liệu thật theo cơ sở/tuần; nguồn nháp/công bố rõ; empty/error/retry; không chia 0 | verified_local |
| S02 | Yêu cầu chờ duyệt | Inbox nghỉ/đổi ca/công; đúng actor/state; chống duyệt lặp và stale | verified_local |
| S03 | Nhân viên: mời, danh sách | Mời có hạn/thu hồi; tìm/lọc/CRUD/archive, scope và lịch sử | verified_local |
| S04 | Tuyển dụng: tin, ứng viên, kênh | Pipeline có trạng thái, quyền, PII tối thiểu; chuyển thành nhân viên không trùng | verified_local |
| S05 | Hợp đồng: mẫu/phụ lục, hợp đồng lao động | Version và tệp private, ngày hiệu lực, ACL, lịch sử; không tự tạo mẫu pháp lý được chứng nhận | verified_local (phát hành nội bộ/TXT; chưa chữ ký số/tệp scan) |
| S06 | Lịch: lịch làm việc, duyệt, tự động | Rule UTC/rest/overlap/skill/hours; revision bất biến, apply/publish atomic; AI không ghi lịch | verified_local |
| S07 | Bảng chấm công | Công thực đã duyệt; ngoại lệ/ca qua đêm, chống duyệt lặp; không nhận thiết bị đã xác minh khi chưa UAT | verified_local (công điều chỉnh đã duyệt; T20/T21 còn riêng) |
| S08 | Công việc: danh sách, cá nhân, giao tự động | Actor/assignee, checklist/evidence private; job lặp dedupe; duyệt hoàn thành | verified_local (checklist/ghi chú private; ảnh/retention T28b còn riêng) |
| S09 | Truyền thông nội bộ | Ảnh chưa mở submenu: giả định bản tin/nội quy/xác nhận đọc; ACL, version và scope | verified_local (plaintext private) |
| S10 | Lương: chi nhánh, công ty, đang giữ, phiếu cộng/trừ, KPI, thưởng hiệu suất, bảo hiểm | Decimal, công đã duyệt, policy effective; khóa kỳ immutable; ledger giữ/chi/hoàn không đếm đôi, quyền tài chính | verified_local (chứng từ nhập/duyệt; không tự áp tỷ lệ hoặc giữ lương) |
| S11 | Báo cáo: tổng quan nhân sự, số lượng theo giờ, chấm công, trùng thiết bị, muộn/sớm, cơ cấu lương, quỹ lương, tăng lương, giao việc, định biên | Tổng khớp dữ liệu nguồn; khoảng thời gian/scope, CSV an toàn; dấu hiệu trùng thiết bị không kết luận gian lận | verified_local (nguồn hiện có; thiết bị unavailable; tăng lương là lịch sử đơn giá) |
| S12 | Cấu hình lương: phạt, phụ cấp, công đoàn, công chuẩn, hệ số, quỹ, giữ lương, tăng tự động, định biên | Policy được xác nhận, effective/version/audit, không đổi kỳ đã khóa; không tự áp khấu trừ | verified_local (xem trước/xác nhận; công đoàn/công chuẩn/hệ số tham chiếu, không chạy tiền trong nền) |
| S13 | Danh mục: chi nhánh, bộ phận, ca, loại nghỉ, chức vụ, level, khu vực, quy trình duyệt | CRUD có scope/unique/archive/reference; đổi quy trình không làm sai yêu cầu đang xử lý | verified_local (quy trình cố định và ủy quyền đang thực thi) |
| S14 | Cài đặt | Profile/MFA/policy/quyền; không lộ secret, thu hồi quyền hiệu lực tại API | verified_local (14 nhóm/50 submenu; source và bundle desktop/mobile; giới hạn provider ghi riêng) |

## Nền đã có và giới hạn

Code hiện có ở App.tsx và pages/{Employees,Schedule,Attendance,Payroll,Tasks,Profiles,Branches,Leave,Reports,Incidents}.tsx. Sự tồn tại file không đồng nghĩa toàn bộ mục đã nghiệm thu. Tuyển dụng, hợp đồng, nội bộ, KPI, bảo hiểm và nhiều policy lương cần lát cắt mới. Plan14/15/17/18/21/29/31 và ROLE-RULES vẫn là căn cứ nghiệp vụ; yêu cầu mới bổ sung thứ tự thực thi, không bỏ hard invariants.

S01 dự kiến sửa App.tsx: empty tổng quan không báo đủ người khi chưa có ca; trạng thái nháp/công bố rõ; thanh tải giờ xử lý target=0. Không đổi DB/API trong lát cắt này. Các mục còn lại chưa triển khai trong checkpoint này.

### S01 nghiệm thu local
18/11: 16 browser cases desktop/mobile (empty/no-week/target0/draft-short/draft-full/published/error/no-week-error), CTA và retry; ảnh published1440/360 đã xem mobile. PostgreSQL4passed: nguồn công bố, draft không đổi total, own/all, tenant/object scope, admin denied và revoke. Lint/typecheck/Ruff pass. Đạt acceptance chức năng local S01, cho phép S02; build release vẫn chạy và phải kiểm tra lại source cuối trước chứng nhận production (ERR-016). Không deploy hoặc gọi hoàn tất toàn đề tài. Evidence dashboard-reference-2026-11-18/results.json; test_dashboard_scope.py và test_branch_scope.py.

### S02 hợp đồng thực thi
Actor owner/delegated manager trong cơ sở; nhân viên thường/admin không xem inbox. GET /approvals hợp nhất pending nghỉ/công và awaiting_manager đổi ca; loại tự duyệt, pagination30, filter kind và totals trên toàn tập. Chi tiết phải hiển thị tên/loại/khoảng thời gian/lý do/ca hai bên; modal quyết định gọi endpoint domain cũ với version, không thêm đường ghi bỏ qua constraints. 409 giữ form và có tải lại; pending khóa submit. Không thay quyền, schema hoặc policy phê duyệt hiện hành. Files dự kiến: backend/app/approvals.py/main.py, backend/tests/test_approvals.py, frontend/src/pages/Approvals.tsx/types.ts/App.tsx và browser harness. Acceptance PG scope/self/revoke/pagination/state/race cùng suites domain, browser filter/modal/approve/reject/stale/retry/mobile/keyboard; source checks và final build.

### S03 hợp đồng thực thi
Hoàn thiện menu Nhân viên mở/đóng gồm Mời nhân viên và Danh sách nhân viên; route thật giữ scope manager. Danh sách lọc trạng thái/tài khoản/kỹ năng ngay tại API trước pagination. Mời chỉ nhân viên active chưa account; mã7ngày/single-use giữ nguyên, thêm thu hồi toàn bộ mã chưa dùng dưới branch lock cùng thứ tự đăng ký. Không gửi email/SMS; giao mã riêng do người dùng thực hiện. Không thêm bảng; API/type/docs cùng thay đổi. Acceptance PG filter/scoping/revoke+claimrace và regression CRUD/archive/invitation; browser submenu/URL/search/filter/create/edit/archive/invite/revoke/error/stale/mobile.

### S05 hợp đồng thực thi
Owner quản lý mẫu/hợpđồng/phụlục; employee chỉ phiên bản đã phát hành của mình (delegate không mặc nhiên đọc hợpđồng đồngnghiệp), admin không nghiệp vụ. Mẫu trắng do chủ cơ sở nhập, loại main/addendum; không tự viết điều khoản pháp lý/ký số. Nội dung plaintext private trongDB, xuất TXT qua endpoint JWT/objectACL, không URLpublic. Revision mẫu/hợpđồng append-only có triggerDB, phát hành đổi activeprojection dưới branchlock/version; nháp không lộ employee. Phụlục liên kết hợpđồngchính cùngnhânviên, kỳ nằmtrong hợpđồngchính khi phát hành. Không sửa hoặc xóa nội dung đãlưu; chỉnhsửa tạo revision; chấmdứt córeason/audit và giữlịch sử. Không tự tácđộng lương/lịch. Acceptance PG ACL/crossscope/immutable/version/publishrace/privateexport và browser owner→publish→employeeown/download, draft/update/error/mobile. File mới models/migration0021/contracts.py/Contracts.tsx/types/sidebar/docs/test/harness.

### S06 hợp đồng thực thi
Ba route cùng nguồn lịch: /schedule gán thủcông/AIgợiý, /schedule/review kiểmtra+phêduyệtcôngbố, /schedule/automatic OR-Tools→preview→applynháp. Review/automatic xem chi tiết nhưng không gán tay từ drawer; automatic không tựpublish. Gate review cần validation đúng schedule.version/inputrevision hiện tại; backend vẫn validate mọi ghi. Giữ revisionpublished immutable, publishedprojectionatomic, H01–H08, ai fallback thật. Không đổi policy giờ/rest, không thêm cấpduyệt độc lập chưađược xácnhận. Scope backend hiện có, không migration. Acceptance PG workflows/domain/shift/template + browser3routes/validate/publish/solverpreview/apply/stale/error/desktop/mobile; hết mục mới sang chấmcông.

### S07 hợp đồng thực thi
Bảng công theo tháng HCM, nguồn chỉ ApprovedWork từ correction độc lập đãduyệt; lọc nhânviên trong dữliệu đượcphép, CSV UTF8 với giây chínhxác/chặn spreadsheetformula, montherror/retry. Yêu cầu correction lọc intervalgiao tháng trước pagination, quađêm/ranhtháng; gửi công lịch sử tựchọn đúngtháng để xemkếtquả. Không thêm checkin/vịtrí/mặt khi chưaprovider/UAT, không gọi công thủcông là bằngchứng thiếtbị. Khôngschema. Acceptance PGmonthboundary/scope/self/race/immutable + browserrequest/approve/history/filter/month/CSV/error/retry/employeeown/desktop/mobile.

### S08 hợp đồng thực thi
3routes /tasks danh sách(scopequảnlý), /tasks/mine côngviệccánhân(srvfilterown), /tasks/automatic rulelặp manager-only. Rule người nhận/ngàytuần/giờHCM/offsethạn/checklist; worker hiệncó tạo việc qua branchlock, liveauthority/activechecks, occurrenceunique chốnglặp. Mấtquyền/người nhậnngừng thì rulepause; bỏ lượt đã quáhạn, không bùhàngloạt khiworkerngừng; không tựduyệt hoànthành. Có nút chạy lượtđến hạn có kiểmtra thật, khônggọiđãchạy khiworkerchưađến. Checklist/ghi chú/lịch sử privategiữnguyên; uploadảnh/retentionfile T28b chưađược chứngnhận bởi module lặp này. Khôngtựthêm AIgiao việc hoặc gửi thôngbáo ngoài. Migration0022 rule+occurrence, API/UI/worker/docs/tests đồngbộ. Acceptance PG ownfilter/authorityrevoked/nextUTCweekday/dedupe2worker/skippast/stale/terminal và browser3routes/config/checklist/submit/review/retry/mobile.

### S09 hợp đồng thực thi
/internal/bulletins và /internal/policies. Manager tạo/sửa nháp→pháthành nội bộ/archive/restore; employee chỉpublished trongbranch, admin khôngđọc. Nội dung plaintextprivate versionappend-only, khôngtệpURLpublic/HTMLthực thi. Nhânviên xácnhậnđọc đúngactiveversion, requeststale409, lặp idempotent; bảnmới cần xácnhận lại, lưuackcũ. Quảnlý xemtiếnđộ trên nhânviên+account đangactive tại thờiđiểm xem, khôngcoi rosterđộng là snapshotpháplý. GETlistsearch/filter/page, detail/history, receiptpage. Khônggửi email/chatngoài hoặc tựsoạnnộiquypháplý. Migration0023 schema+triggers, API/types/UI/sidebar/docs/test/harness. AcceptancePG ACL/crossscope/drafthidden/immutable/publishrace/readrace/staleread/archived và browsercreate/edit/publish/read/version/retry/receipt/mobile.

### S10 hợp đồng thực thi
Owner tài chính trong scope, delegate chỉown; 8routes thật theo ảnh. Côngty chỉaggregate doanhnghiệp hiện tại, ownership và branchactive recheck. Lươngđanggiữ = sốđãchốt cònphảitrả, không tựgiữ/cắtlương. Phiếucộng/performance và insurance/taxmanual có basis/reference/idempotency, approve/void/version/audit và snapshotnguồn khi generate/close; chưasetdefault tựtínhrateBH/thuế/OT. KPIcriteriaDecimal/weights100%, scorebps; thưởng là khoảnownerxácnhận, khôngAI/quyền tựđộng.
Phiếutrừ chỉđềnghị thu hồi bồithường từincidentresolved nhânviênđãchấpnhận, cònnghĩavụ vànhânviênxácnhậnphiếucụthể; cần sốBH/thuếđãđốichiếu, trần30% trên lươnggiờđãduyệt sau cáckhoảnđó, không cộng thưởng để nớitrần. Khôngcó phạttiền thaykỷluật, disputedkhôngapply. Cashcollection + payrollreserved khôngvượtnghĩavụ (SQLguard+branch/incidentlock). Kỳđãchốtbấtbiến; pendingvouchers chặnclose; bodyledgerfixed/statusversionevents, voidchỉkỳcònmở. ChỉApprovedWorktínhlương; bonusđộc lập cóthểcóthángkhônggiờ nếuđãduyệt, khônglấygiờphâncông. GiátrịtiềnintVND/Decimal, khôngngầmnetđúngluậtkhithiếuthôngtin. S12cấuhìnhUI làm sau, mặcđịnhchưaáp policytựđộng. Migration0024 cầnschema/API/type/UI/crossmoduleincidents/docs/tests cùngnhau.

### S11 hợp đồng thực thi
10routes báo cáo theo thángHCM/cơsở; manager nhân sự/công/lịch/task, chỉowner tài chính. Nguồn roster hiện tại (không lịch sửheadcount), ActiveAssignment lịch côngbố, ApprovedWork trừbreak/chia ngày, Payrollsnapshotđãchốt/Paymentrecords, WageRateeffective, Taskdue và publicationrequirements. CSVUTF8 formulaescape cả khoảngtrắng. Thiếtbị chưa có nguồn T20/T21 phải trả availabilityunavailable, không số0 giả hoặc kết luận gianlận. Muộnsớm chỉ so khoảngcôngđiềuchỉnh với phâncông hiệnhành khi ghép1-1 duy nhất; không xácnhậnvi phạm/khôngảnhhưởngtiền. Tănglương báo lịch sử đơn giá đã lưu, khônggọi tựđộng khi chưa policyS12. Quỹ báo chi phí đãchốt/đãchi/còntrả, ngânsách chưađược cấu hình phải nêurõ; địnhbiên dùng nhu cầu của snapshot lịch côngbố chứkhôngtự suy doanhthu. Khôngmigration trongS11; API/types/UI/tests/docs cùngthayđổi.

### S12 hợp đồng thực thi
9route owneronly: policyappend-only theo kind/version/effective_day/reference/reason, branchlock+expectedversion+idempotency. Default chưa cấu hình; disabletạoversionmới, khôngrewrite kỳchốt. Phạt/giữ chỉincidentonly/outstandingonly, khôngphạttiền/giữđảmbảo. Phụ cấp cósốVND/ngườinhận: preview→ownerxácnhận tạo phiếucộngnháp, khôngapprove tựđộng; tănglươngrule%: preview từđơn giátrướcngàyhiệulực→ownerapprove tạo WageRate mới từngngày, kiểmtra kỳchốt/authority/duplicates. Cấu hình côngđoàn chỉghi nhận thamchiếu thỏathuận/sốtiền, khôngthu/trừtựđộng khi chưa nguồnpháplý/consenttrên từngphiếu. Côngchuẩn/hệsố là thamchiếu đãkhai báo, khôngđổi lươngtheogiờ thànhmonthlysalary/OT ngầm. Quỹlương/địnhbiên cómứcmụctiêu đểđốichiếu báo cáo; khôngtựsửa lịch. Khôngworkerchạy tiềntựđộng: ruleđềxuất cầnxácnhận. Migration0025 policy+execution immutable, types/UI/API/docs/PGtests/browser9routes.

### S13 hợp đồng thực thi
8danhmục route thật: chi nhánh dùngBranchPage, bộphận/loạinghỉ dùngAPI hiệncó vớiformdanhmục riêng, calàm dùngShiftsPage/templates; chức vụ/level/khuvực thêmCatalogEntry branchscope/nameunique/archive/version/audit, liênkếthồsơnhânviên bằng FK. Levelhồsơkháclevelkỹnăng; khuvựcthuộccơsở khôngphảiGPS/chấmcông. Archivegiữthamchiếucũ,chặn gánmới; renamechức vụ cậpnhậtnhãnhồsơđãliênkết/audit/version dướibranchlock, khôngrewrite publishedsnapshot. Quytrìnhduyệt trìnhbày stategraphthật cốđịnh và choowner quảnlý danh sáchngườiđượcủyquyền qua grantAPI hiệncó; khôngcustomgraphchưađượcthihành, pending vẫn kiểmtraliveactor/self/state tạiendpointdomain. Migration0026+employee FK/API/types/UI/docs/PGbrowser; giữ employeeCRUD nhậpchứcvụtựdo cũ nhưngđổikhác nhãn sẽclearchứcvụFK đểkhôngmâuthuẫn.

### S14 hợp đồng thực thi
Càiđặt tíchhợpMFAowner/employee(existingsecureAPI), profile/password/policy/audit/QR giữscope. Policyform giữsnapshotrevision khimở/chỉnh, stale409 yêu cầutảilại, khônggánrevisionmớivàogiátrịcũ; periodformkeyngữcảnh. Sidebarowner đúng14nhóm ảnh, nghiệpvụcũ nằmsubmenu/linksettings, employee/delegate chỉquyềnthật. Lazy-load HRMpages trongSuspense cục bộ tránhindexphình; khônganimationmới. FinalbackendPG+frontendlint/typecheck/unit/build, browserregression nguồn/dev vàbundleproduction desktop/mobile; ghievidence/thờiđiểmsourcecuối,khôngdeploy/providerUATclaim.

## Bộ phận theo ảnh tham chiếu —04/12/2026
Phạm vi: bảng STT/tên/mô tả/trạng thái/thao tác, lọc tên và active/inactive, reset, phân trang20/50/100, bộ phận mẫu chọn nhiều và form thêm/sửa tên/mô tả/active. Giữ quyền owner ghi, organization scope và optimistic version hiện có. Migration0065 thêm mô tả. Acceptance: lọc/reset, chọn mẫu tránh tạo trùng, thêm/sửa/ngừng/kích hoạt và lỗi409 giữ form; kiểm browser desktop/mobile, PostgreSQL quyền/phạm vi/version/persistence. Trạng thái theo STATUS.

## Tin tuyển dụng: tiêu đề bảng theo ảnh —04/12/2026
Acceptance: tám cột #/Tin tuyển dụng/Chi nhánh/Kênh đăng/Ứng viên/Hạn nhận/Trạng thái/Thao tác, giữ header khi rỗng, STT theo trang. Hiển thị branch hiện tại và tổng ứng viên thật; chưa có model kênh đăng/hạn nhận nên ghi Chưa thiết lập, không suy kênh đăng từ nguồn ứng viên. Giữ vị trí/chỉ tiêu trong nội dung mở rộng, quyền sửa cũ. Không mở rộng schema trong yêu cầu tiêu đề bảng này.

04/12 thanh lọc theo ảnh: bỏ PageHeading lớn tại trang tin; hàng select Chi nhánh/Trạng thái/Kênh đăng/search, menu reset, Lọc submit, reload, Tạo tin bên phải. Branch giới hạn branch hiện hành theo API; channel chỉ unset vì chưa có model post channel, không dùng nguồn ứng viên thay thế. Responsive wrap, không tràn document390px. Không schema/quyền mới.

04/12 yêu cầu tiếp: compact38px desktop, ... badge1 mở dòng recordstateactive/deleted. Chưa cósoftdelete model nên deletedempty thôngbáothật, khôngmappingclosed. Acceptance browseropen/select/submit/mobile và staticchecks; kết quả STATUS.

04/12 danh sách tin theo patternNhânviên/ảnh: checkboxtrang/từngdòng/STT, compactrows/titlelink/chitiếtmodal, iconXem/Sửa, stickyactionsright. Khôngnútduyệt/từchốivìkhácnghiệpvụ. GiữRBACsửa/APIversion. Browserselection/indeterminate/view/edit/scrollmobile vàstaticchecks, kếtquảSTATUS.

04/12 bổsungtheoyêucầuxóa: migration0067 deletedboolean, POSTposts/{id}/delete versioned/branchlock/audit/recruitment.write, chuyểnclosedgiữcandidatehistory. Listdeletedquery, sửa/nhậncandidatevàhiringkhôngđượcquatinđãxóa. UIxácnhậnthùngrácđỏ, danh sáchĐãxóathật. Footerriêngkhôngstickyoldpagination;1trangchỉcount,>30mớinavigation. Tablemin980thay1180giữscrollmobile. Chưacórestore.

05/12 polishform/chitiếtpost: chiaheader/facts/article/publishing/actions, plaintextsafeparagraph, editsections/gridresponsive/textarea/hủy+lưu. Acceptancebrowser1600/390vàstaticchecks, giữnguyênAPI/persistence.

05/12: Ung vien va Kenh tuyen dung dung thanh loc, bang va PageNavigation nhu Tin tuyen dung. Ung vien giu loc server theo ten/email va trang thai, lich su va chuyen trang thai theo quyen. Kenh loc va phan trang client, them/sua/trang thai theo API hien co. Tieu chi: co header khi rong, khong tran ngang desktop/mobile, khong mo rong schema.

05/12: cot thao tac Ung vien/Kenh tuyen dung dung icon co nhan ngan khi hover/focus, cung kich thuoc/khoang cach, nut buoc tiep xanh va tu choi do. Giu handler, hop thoai va quyen theo trang thai hien huu.

05/12 đồngbộthao tácbảng: KênhtuyểndụngthêmXem/Sửa/Lưutrữ-KíchhoạtlạiquaAPIversionedhiệnhữu, confirmation/errorgiữform. Sharedtable-actionsCSSdùngButtoniconmarker, desktop32x32/gap6/mobile44, nútchữgiữwidthnhãn/minheight. Khôngthêmharddelete/historygiả. Khôngđổipermission/endpoint/schema.

### S09 giao diện tham chiếu05/12
Yêu cầu trực tiếp: bổ sung announcement/message độc lập với bulletin/policy, giữ ACL cơ sở và version. Bảng tiêu đề/chi nhánh/bộ phận/xác nhận đọc/trạng thái/thao tác, filter/page-size; không hard-delete lịch sử, không giả thumbnail. Migration0070 cùng API/types/routes; acceptance và kết quả ở STATUS.

05/12 S09 bổ sung theo ảnh: announcement table7cột/policy4cột/message80ký tự và preview riêng; branchgreeting versioned/managerwrite/employeeread, migration0071. Màu blue tương tác/sidebar/header hỗ trợ, filter44px. Evidence và giới hạn theo STATUS.

## Danh sách các mục con sidebar —05/12/2026
Yêu cầu trực tiếp: dùng Nhân viên và Yêu cầu chờ duyệt làm chuẩn font/cỡ chữ cho danh sách, giữ nội dung/bộ lọc/thao tác đúng từng mục. Chuẩn bảng SF/system14px, chữ phụ12px, tiêu đề trang22px, nút và bộ lọc14px. Chỉ scope route danh sách của sidebar; không áp CSS sang auth/native employee hoặc modal tài chính theo ảnh đã chốt. API/RBAC và trạng thái nghiệp vụ giữ nguyên.
Rà soát Tuyển dụng, Hợp đồng, Công việc, Truyền thông, Lương, Danh mục, Cấu hình lương, Báo cáo. Giao việc tự động và hai danh sách Vai trò/Phân công quyền chuyển từ card sang table, dùng icon có nhãn truy cập và handler cũ. Giữ header bảng khi rỗng cho mẫu hợp đồng, lời mời, ca làm, phiếu cộng/trừ/thưởng/bảo hiểm, KPI, lịch sử cấu hình và báo cáo có nguồn. Danh sách công việc trên route /tasks luôn là danh sách, kể cả owner mobile; tiện ích riêng không thay thế nội dung route này.
Ngoại lệ đúng chức năng: Thông điệp là editor; Quỹ lương là form cấu hình; Quy trình phê duyệt là sơ đồ workflow; Lịch làm việc/Duyệt lịch/Tự động là calendar/workflow. Không tạo dòng dữ liệu giả hoặc bảng CRUD giả cho các màn này. Báo cáo chưa có nguồn vẫn ghi chưa có nguồn; có nguồn nhưng0dòng giữ header do API cung cấp. Phân trang giữ giới hạn thật của API, không hiển thị page-size giả.
Acceptance: từng route có table đúng domain và header khi empty; computedfont khớp14px, no pageerrors/no documentoverflow tại1440/390; seed quy tắc/vai trò xác nhận mở editor đúng đối tượng. Kết quả thực theo STATUS và docs/verification/sidebar-lists-2026-12-05/results.json, không suy fixture thành production UAT.

### S12. Công chuẩn theo tháng

Công chuẩn tại /payroll-config/standard dùng phạm vi cơ sở. Chủ cơ sở lưu số giờ cho một công, số công mặc định và tối đa 12 giá trị theo tháng trong cùng phiên bản. Một tháng để trống dùng số công mặc định. Dữ liệu cũ không có danh sách tháng vẫn dùng số công đã lưu. Khi tính lương tháng, chọn phiên bản hiệu lực và giá trị công chuẩn theo ngày công đã duyệt tại Asia/Ho_Chi_Minh. API giữ kiểm tra phiên bản, quyền chủ cơ sở, idempotency và kiểm tra kỳ đã chốt hiện có.
