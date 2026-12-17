# Thiết kế UI và UX

## Thao tác trong ứng dụng 18/12/2026

Nút chính dùng xanh #0869af, hover #07558b và chữ trắng. Dùng font chung --font-sans. Giữ màu cảnh báo, nguy hiểm và nhận diện trang công khai. Quy tắc cố định hiển thị trạng thái khóa. Các mục thao tác phải mở đúng biểu mẫu hoặc dữ liệu được phép xem. Kiểm tra thao tác cuối trang ở 360 px khi thanh điều hướng dưới đang hiện.

## Lịch sử màu nút 17/11/2026

Theo yêu cầu sửa lỗi trực tiếp: nút dùng cặp foreground/background rõ cho normal/hover/active/focus; primary KHub cam, auth teal và onboarding xanh theo thiết kế hiện hành. Danger filled dùng chữ trắng/nền đỏ, danger outline giữ chữ đỏ/nền sáng; hover không đổi ý nghĩa hành động. Nút disabled không đổi màu khi hover. Navigation đang chọn giữ nền/màu selected; keyboard focus có outline rõ. Kiểm tra chữ enabled theo ngưỡng4.5:1, icon cũng được script kiểm tra ở ngưỡng này; disabled kiểm tra trạng thái riêng. Bằng chứng và giới hạn tại [kiểm chứng màu nút](../docs/verification/BUTTON-COLORS-2026-11-17.md); bảng token khởi điểm bên dưới là thiết kế lịch sử.

## Người dùng và mục tiêu

Quy ước tương tác cập nhật 06/10: hover chỉ đổi màu/bóng nhẹ, nút đăng nhập không dịch chuyển. Composite search có một khung focus-within quanh icon và input; input con không vẽ outline riêng. Field dùng border và halo2px nhẹ; keyboard focus trên nút/link giữ outline2px rõ. Không dùng viền focus chung3px/offset3px cho input lồng trong khung.

Quản lý cần thấy ca thiếu người, chọn ứng viên, so sánh lịch và công bố với ít thao tác. Nhân viên cần đăng ký rảnh, xem ca sắp tới và theo dõi đổi ca trên điện thoại. Ngôn ngữ sản phẩm là tiếng Việt; chữ “Đăng ký” và “Đã phân công” phải khác nhau rõ ràng.

Style đề xuất là dashboard vận hành F&B: nền sáng, khoảng trắng vừa phải, màu xanh teal chủ đạo, cam cho thiếu người, đỏ cho lỗi, text đậm dễ đọc. Bộ ảnh RAG được dùng để tham khảo kỹ thuật, không sao chép layout poster thành giao diện quản lý.

## Sitemap

| Quản lý | Nhân viên |
|---|---|
| Tổng quan → ca thiếu / việc cần duyệt | Hôm nay → ca kế tiếp |
| Nhân viên → hồ sơ/kỹ năng | Lịch của tôi |
| Ca làm → template/ca theo ngày | Đăng ký rảnh / ca mong muốn |
| Lịch tuần → draft/preview/publish | Yêu cầu đổi ca |
| Yêu cầu → đồng ý/từ chối | Thông báo |
| Thống kê → giờ phân công/tải | Hồ sơ / đổi mật khẩu |
| Cài đặt → policy/deadline; Knowledge nếu bật | Hỏi nội quy nếu bật |

## Thiết kế màn hình chi tiết

**Đăng nhập/đăng ký:** không gian cà phê nền sáng, xanh đậm/nâu espresso, ánh sáng mềm và cốc SVG chuyển động. Form có nhãn, toggle mật khẩu, Caps Lock, pending và lỗi chung. Tab đăng ký dùng mã mời quản lý theo ADR-007; không cho tự chọn role/branch. Đăng nhập/đăng ký thành công về trang chính của role, cốc làm đầy rồi thu nhỏ về góc thương hiệu trong 1.8s; lớp trang trí không nhận input. Loading cốc có nhãn thật, không giả phần trăm. Chuyển route 430ms; reduced motion bỏ chuyển cảnh/chuyển động, giữ feedback. Không thêm dependency animation/WebGL.

**Tổng quan quản lý:** bộ lọc tuần, tổng ca, số ca thiếu, giờ phân công, yêu cầu chờ. Bảng “Cần xử lý” ưu tiên đúng nghiệp vụ; không dựng số liệu giả để dashboard đẹp. Trạng thái zero-data dẫn đến thêm nhân viên/tạo ca.

**Nhân viên:** search tên/mã, filter kỹ năng/trạng thái, phân trang; không cho bảng tràn mobile. Hồ sơ chia thông tin tối thiểu, kỹ năng, hạn mức, lịch sử phân công. Archive xác nhận ảnh hưởng lịch tương lai, không xóa lịch sử.

**Đăng ký rảnh:** lịch tuần với nhập interval từ/đến, copy tuần trước để chỉnh, summary giờ rảnh, deadline và trạng thái lưu. Ca mong muốn là tab/section riêng, không dùng một màu để thể hiện đồng thời rảnh và assigned. Ca qua đêm hiển thị “22:00 ngày 12 → 02:00 ngày 13”.

**Lịch tuần quản lý:** trung tâm desktop, chọn chế độ theo ca hoặc theo người. Panel trái filter, thanh trên tuần/version/trạng thái và hành động, grid giữa, drawer phải chi tiết ca/ứng viên. Nút “Tối ưu lịch” mở config tối giản và preview; “Công bố” tách riêng. Không cần drag-and-drop ở MVP: nút gán/bỏ gán đủ tốt, keyboard hỗ trợ đầy đủ.

```text
┌───────────┬──────────────────────────────────────────────────┐
│ Điều hướng│ Tuần 12–18/10 | Nháp v3 | Kiểm tra | Tối ưu       │
│           ├──────────────────────────────────────┬───────────┤
│ Tổng quan │ Bộ lọc kỹ năng / nhân viên            │ Chi tiết  │
│ Nhân viên │ T2   T3   T4   T5   T6   T7   CN      │ ca        │
│ Ca làm    │ Sáng: 3/4 ⚠ thiếu pha chế             │ Ứng viên  │
│ Lịch tuần │ Chiều: 4/4 ✓                          │ Lý do     │
│ Yêu cầu   │ Tối: 2/3 ⚠ thiếu phục vụ              │ Gán người │
│ Thống kê  ├──────────────────────────────────────┴───────────┤
│           │ Chưa đủ nhu cầu: 2 ca | Xem lỗi | Công bố bị khóa│
└───────────┴──────────────────────────────────────────────────┘
```

**Drawer AI:** tên ứng viên, kỹ năng đạt, rảnh, giờ đã phân công/target, preference, lý do bị loại cho người quản lý khi cần. Nhãn “AI trực tuyến”/“Gợi ý theo quy tắc”. Giải thích có fact kiểm chứng, không diễn đạt phẩm chất cá nhân. Người không hợp lệ không xuất hiện trong danh sách có nút gán.

**Preview tối ưu:** hiển thị solver status, thời gian, số vị trí thiếu, vi phạm = 0 hoặc fail, tải từng người, số thay đổi. Side-by-side hoặc diff list, không chỉ toast “Tối ưu thành công”. Có “Áp dụng vào nháp”; FEASIBLE ghi “Tìm được lịch hợp lệ, chưa chứng minh tối ưu”.

**Nhân viên mobile:** bottom navigation Hôm nay/Lịch/Đăng ký/Yêu cầu; nội dung lịch dạng card ngày thay vì ép grid 7 cột. Ca sắp tới có thời gian, vị trí, địa điểm và trạng thái. Yêu cầu đổi hiển thị cả hai ca, người nhận, lý do và bước chờ hiện tại.

**Thống kê:** bar chart giờ phân công theo người + bảng có số phút/giờ chính xác, ca thiếu theo ngày. Mỗi biểu đồ có bảng thay thế. CSV có scope phù hợp; không hiển thị tiền lương khi ngoài phạm vi.

## Tokens khởi điểm

| Token | Giá trị đề xuất |
|---|---|
| Primary | #0F766E; hover #115E59 |
| Background / surface | #F8FAFC / #FFFFFF |
| Text / muted | #0F172A / #475569 |
| Border | #CBD5E1 |
| Success / warning / danger | #166534 / #92400E / #B91C1C |
| Font | system stack hỗ trợ tiếng Việt; body 16 px, label ≥14 px |
| Spacing | 4, 8, 12, 16, 24, 32 px |
| Radius | 8–12 px; modal tối đa chiều cao viewport và scroll |
| Touch target | ≥44 px cho thao tác mobile |

Phải đo contrast trên tổ hợp màu thật khi code; token đề xuất chưa chứng minh đạt WCAG. Tình trạng có icon + chữ, không chỉ màu. Focus ring rõ, tab order hợp lý, modal trap focus và trả focus về nút mở; form có label/error gắn trường, toast không thay thế lỗi inline.

## Trạng thái bắt buộc mỗi màn hình

Loading có skeleton đơn giản; empty có hành động phù hợp; error có retry; permission denied không lộ dữ liệu; success có dữ liệu mới; stale có so sánh và tải lại. Mutation pending khóa nút submit nhưng không khóa cả ứng dụng. Unsaved changes cảnh báo khi rời form dài. AI loading/fallback/quota và solver queued/running/stale có UI riêng.

## Nghiên cứu và nghiệm thu UX

Trước code dựng wireframe login, lịch tuần, đăng ký rảnh, đổi ca. Nếu tiếp cận được, thử với 1 quản lý và 3 nhân viên; ghi đây là sample nhỏ. Nhiệm vụ: đăng ký rảnh tuần tới, tìm ca ngày mai, đề xuất đổi ca, quản lý xử lý ca thiếu và công bố. Đo completion rate/thời gian/lỗi; mục tiêu đề xuất ≥80% hoàn thành không hướng dẫn sau một vòng sửa. Không có người thật thì dùng walkthrough và ghi rõ chưa usability test thực tế.

## Tổng quan cửa hàng theo ảnh — 29/11/2026
Yêu cầu giao diện trực tiếp cập nhật palette riêng trang tổng quan: nền #f6f8fb, surface trắng, hero xanh nhạt #b7ddf0–#c6ddfa, summary xanh #1764af–#2389cd, header #2a3042. Desktop hai cột vừa chiều cao cửa sổ thông dụng, mobile một cột. Giữ số liệu tuần/API thật, giờ phân công không phải giờ công tính lương; không sao chép số lương/chấm công chưa có nguồn dữ liệu. Triển khai và kiểm chứng xem STATUS.

## Sidebar thu gọn theo ảnh —29/11/2026
Yêu cầu trực tiếp: bỏ dòng KHÔNG GIAN LÀM VIỆC dưới logo; thanh cuộn mảnh; hover/selected không nền cam, selected chữ cam. Toggle desktop thu sidebar80px, content margin80px, logo dùng BrandMark36px; icon nhóm hover/focus mở flyout fixed bên phải, tên nhóm và link con giữ permission filter, click điều hướng thật. Mobile giữ drawer/toggle cũ. Chỉ App/main/sidebar-layout.css, không backend/schema.
Acceptance: toggle hai chiều, logo đổi theo trạng thái; flyout không bị sidebar overflow cắt, bấm link được; keyboardfocus/ESC và mobile drawer giữ dùng được. Test thực ở STATUS.

## Header quản lý —29/11/2026
Header62px desktop/56pxmobile, nềnnavy#2a3042/chữsáng, têntrang thaybreadcrumb dài. SearchCtrlK lọc chức năng theo quyền; nút setupxanh/supportcam và icon thôngtinhỗtrợ/chuông/avatar theoảnh. Khôngfake setupcompletion/supportonline; giữ tuần ở desktop/mobileiconselect. Acceptance height/search/modal/keyboard/nooverflow. Kếtquả STATUS/header-layout evidence.

29/11: sidebar mục lớn15px/mụccon14px/fontstack SF Pro Display rồi OS fallback/màu#545a6d; không nhúngfont proprietary. Form tìmchứcnăng theoảnh: iconnhóm/subtitle/footerkeyboard, ↑↓/Enter/Esc/CtrlK, scrollkếtquả khôngcuộntoànmodal; routepermissiongiữ. Evidence STATUS/function-search.

29/11 khoảng cách sidebar theoảnhmới: chữmụccha/con14px, rowcha48px/gap12/padding12, category50px/14px. Khi cóapproval-inbox chỉẩn thanhcuộntrái, vẫnscrollđược; giữscrollbarcategoryphải. Evidence approvals-inbox/STATUS.
29/11 menu yêu cầu con desktop nằm sát cạnhsidebar/dướiheader, không cardkhoảngtrống; mainpadding0 scoped/col230/gap0/row46/14px, contentpadding12. Mobile giữstack. Evidence STATUS.

29/11 thanhfilterapproval theoảnh: font15/input36/container48/padding6; advanceddatecreated rangeHCM inclusive UI/exclusive nextday backend; chỉpendingstatus vàcurrentbranch hợpcontract. Validation/kiểmchứngSTATUS.
Bộ lọc Trung tâm yêu cầu mặc định Chưa duyệt, có thêm Đã duyệt, Đã từ chối và Đã huỷ. Mỗi lần Lọc kết hợp trạng thái, tên nhân viên và ngày gửi. Hồ sơ đã xử lý chỉ có thao tác Xem. Số đếm ở menu vẫn đếm yêu cầu chờ xử lý.

29/11 dropdownnativecustomizable khi supported:pickerroundinherit/option5px/fade/reducedmotion; nativefallbackbrowsercũ. Edge158verified. ModalEscgiữformkhipickerđangmở. Nguồn https://developer.chrome.com/blog/a-customizable-select . Evidence dropdowns-2026-11-29/STATUS.
29/11 thiết lập header: 4 nhiệm vụ đọc hướng dẫn nhân viên/lịch/chấm công/hướng dẫn chấm công, xác nhận Đã xem; localStorage version1 theo account+branch. Đủ4/4 chuyển nút Bảng giá gradient tím-hồng tới subscription cơ sở. Chưa có video, dùng nội dung chữ thật. Không coi đọc hướng dẫn là hoàn tất cấu hình nghiệp vụ.

## Lịch làm việc theo ảnh —30/11/2026
Ba chế độ ca/nhânviên/Timeline dùng chung Schedule hiện tại, giữ nút phâncông/validate/publish và bảnnháp/revision. Toolbar chọn tuần ISO bằng calendar tô cả hàng, chỉ tuần đã tạo; cơ sở owner theo danh sách API scoped, bộphận/tên lọc sau bấm Lọc. Toast gócphải tựđóng3.5s. Mobile cuộn ngang từng vùng lịch, cột tên sticky, không che documentoverflow. Tổngquan toàn tuần độc lập filter, tổng giờphâncông clip tuần HCM [start,end), countca khôngđôi khi quađêm. Không giả quỹlương/lương/tăngca; dữliệuchưa có ghi rõ. Acceptance/browser/checks và giới hạn trong STATUS, scripts/verify-schedule-views.mjs và docs/verification/schedule-views-2026-11-29/results.json.

30/11 danh sách côngviệc theo ảnh: ba view bảng/danh sách/cột, filter scope/date/q/advanced3trường, quickassign hai form, modal1000px vùngcuộn riêng/footer cốđịnh, mobile cuộn cột/bảng trongregion. Giữ task approval độc lập. Phạmvi/nguồn dữliệu xem plan18, kếtquả thực STATUS.

## Typography bảng thống nhất30/11/2026
Bảng trong app/modal/admin dùng `table-typography.css`: Be Vietnam Pro, header/data/name/action14px lineheight1.5; header/tên600, datathường400; small/badge/tag12px. Khôngthu tênstrong xuống12px riêng hoặc phóngto cellso name. Tái sử dụng token `--table-font-family`, `--table-font-size`, `--table-secondary-size` cho bảng mới.
30/11 sidebar: mụcchính cao43px, marginblock0, padding10px12, cảcollapsed/mobile; menucon giữ34px. Browser đo43px tại1440/360 theo STATUS.
30/11 headerdesktop: các tiệních search/setuphoặcpricing/support/messages/notifications/avatar dùng khoảngcáchđều16px; xem STATUS bằngchứng đoDOM.

## Tổng quan theo ảnh30/11/2026
Dashboard tách App.tsx sang pages/Dashboard.tsx/dashboard.css: filterbranch/date/Lọc/reset; hai cột hero xanhnhạt/8metric/taskcard và payrollblue/schedulepanel, SVG minh họa code-native, responsive1cộtmobile. Filterngày tìm period tươngứng từ Workspace, giờHCM [daystart,nextday), totalca giao ngày; ngườiđượcxếp/lịchphải dùng published only khôngdraft; giờphâncông clipping từngassignment. Nhânviên cócôngđãduyệt lấy attendance/work month/days distinct, không gọi là checkin realtime. Tasks hạnngày từAPI hiệncó, preview3/tasktotalserver; giữ permission gates cho work/tasks/automation. Payroll/8metric chưanguồn dùng—/nhãn rõ, khôngfabricate0 hoặc lấy scheduledhourstínhlương. Khôngbackend/schema/DB thayđổi.
Acceptance: filter/empty/noperiod/published/overnight/nooverflow trên1440/360; docs/verification/dashboard-2026-11-30/results.json và scripts/verify-dashboard-reference.mjs. Kếtquả cuối trong STATUS. Không thêm nguồn ảnh ngoài.

30/11 WiFichấmcông: tile trongCàiđặt, route /settings/wifi owner-only, web2field/mobile1field ngangwidth, form tênWiFi/MACclear + blueSave, thôngtinhỗtrợnhậpthủcông khi browserkhôngđọcđược, noticechưaWiFi từTổngquan. Giao diện/permission/save thật xem plan30 và STATUS. Không sao chép tên/MAC mẫu từảnh.

## Thông tin cá nhân web —02/12/2026
Yêu cầu trực tiếp: menu avatar mở trang chủ tài khoản riêng /account/profile, không mở /profiles quản lý nhân sự và không lặp bảo mật. Acceptance: cột avatar/tên/vai trò/cơ sở, tab Cá nhân gồm cơ bản/định danh/thêm; tab Công việc là một trang dài gồm công việc/chấm công/giấy tờ/hợp đồng/cấu hình lương/thuế bảo hiểm. Giữ thương hiệu KHub; ảnh chỉ là mẫu bố cục, không seed PII. Lát cắt thiết kế chỉ đọc, không thêm nút cập nhật không có persistence. Tài khoản không liên kết employee dùng me; trường chưa có dữ liệu hiển thị Chưa cập nhật, không suy thành Có/Không hay cấu hình kế thừa. Không đổi API/schema/permission nghiệp vụ. Thiết kế đã triển khai trong PersonalProfile.tsx và personal-profile.css; kết quả kiểm chứng xem STATUS.

## Cập nhật từng khối và lịch sử hồ sơ owner —02/12/2026
Theo yêu cầu tiếp: nút Cập nhật ở header mỗi khối, modal 1000px hai cột/địa chỉ3ô, Quay lại/Lưu, SF Pro Display ưu tiên và system fallback (không tải font Apple). Thêm tab Lịch sử hoạt động, phân trang30, giờ HCM. AccountProfile lưu độc lập theo user, khóa parent user trước insert/update và optimistic version; owner-only API/account self, audit chỉ section/time không chép PII. Migration0051 và grant runtime; không sửa employee/payroll/policy. Khối chấm công/giấy tờ/hợp đồng/lương hiện chỉnh ghi chú hồ sơ, không giả upload/chuyển quyền/tính lương; công việc và thuế là metadata owner. Identity hiện sửa số/ngày cấp, chưa upload ảnh CCCD. Tiêu chí kiểm chứng và giới hạn ở STATUS.
02/12 lịch sử hoạt động theo ảnh:4khối Thử việc/Thay đổi lương/Thay đổi chi nhánh/Thay đổi bộ phận, minh họa empty ở giữa; audit hồ sơ giữ trong details bên dưới. Nghiệp vụ historyowner chưa được nối, không suy metadata thành sự kiện lịch sử.

## Tác vụ owner mobile —02/12/2026
Theo5ảnh người dùng: /tasks trên mobile owner là hub13nhóm57mục đúng thứ tự; danh sách công việc hiện hữu mở qua /tasks?view=work. Desktop và role employee giữ màn công việc. Header Tác vụ/tìm kiếm/đổi lưới-danh sách/hướng dẫn/home; nền #f5f5f5, thẻ trắng bo14px,3cột, icon36px, chữ SF Pro Display/system, label16px (15px ở360). Menu đáy shell giữ nguyên. Icon hiển thị bằng CSS sprite từ ảnh tham chiếu người dùng (bản gốc không sửa, chỉ vùng icon), không giả badge3/số liệu. Chưa có file font SF được cấp trong workspace; không bảo đảm font hệ thống khác khớp100%. Mục lịch sử thao tác giải thích nguồn từng module, chưa có màn audit tổng hợp. Không thêm module/API/nghiệp vụ mới.

## Cuối trang chủ owner và chi tiết tháng —02/12/2026
Theo3ảnh: cuối home gồm công việc/giờ công/lương/quỹ; kỳ01..cuối tháng theo tháng đang chọn. /app?summary=work|payroll&month=YYYY-MM có header back/help/home, chips cơ sở/kỳ/tháng, thẻ số liệu và2nút fixed dưới safearea; ẩn bottomnav chỉ ở màn chi tiết. Giờ công từ ApprovedWork; lương tổng hợp toàn bộ trang phiếu tháng gồm nháp+chốt và ghi thanh toán. Không tự dùng giờ phân công hoặc tính tiền từ dữ liệu chưa duyệt. Mục chưa có projection hiển thị —, không clone số0. Tính lại công refetch nguồn đã duyệt; tính lại lương mở /payroll?calculate=1 theo gate gói và luồng chọn nhân viên/xác nhận có sẵn. Không tự thực thi payroll mutation từ tổng quan.

## Quy tắc mobile owner dùng chung web —02/12/2026
Yêu cầu trực tiếp: tính năng web owner là nguồn, mobile chỉ adaptation giao diện; không tạo nghiệp vụ/nguồn lưu riêng khi đã có. owner-mobile-responsive.css nạp global scoped <=700px: thống nhất var(--font-sans) có SF/system/BeVietnam tiếng Việt, formcontrols>=16px, wrap tiêu đề/label/actions/nav và accountname/email, minwidth0, branchlabels44px. Không thay API/backend/schema trong lượt này. Rà màn tasks/account/fund/summary bằng fixture; không gọi toàn bộ57chức năng đãnghiệmthu. Cấu hình quỹ lượt trước hiện component/API dùng chung web và mobile; legacy report ngân sách vẫn có nguồnpolicy khác theo ghi nhận trước, chưa coi là đã đồng bộ hoàn toàn.


## Font duy nhất theo yêu cầu02/12/2026
Toàn bộ website khai báo duy nhất `SF Pro Display`, token sans/serif/mono quy về cùng family; không chỉ định font thay thế. Bỏ registration Be Vietnam Pro/Lora và preload cũ, giữ assets cũ không tham chiếu. Chưa có file SF Pro Display trong repo hoặc WindowsFonts lúc rà soát. Cần file webfont có quyền sử dụng để self-host và nghiệm thu rendered font trên mọi thiết bị; CSS family không chứng minh glyph thực tế.

02/12 cập nhật theo ảnh tiếp theo: người dùng yêu cầu stack SF Pro Display, -apple-system, BlinkMacSystemFont; bổ sung Segoe UI/sans-serif cho máy Windows thiếuSF. Chỉ định này thay yêu cầu CSS singlefamily trước đó. Không tự tải/đổi tên font. Ảnh sidebar serif là fallback khi thiếu font, chưa chứng minh đó làSF.

## Chuẩn danh sách sidebar —05/12/2026
Theo yêu cầu dùng trang Nhân viên và Yêu cầu chờ duyệt làm mẫu: bảng và bộ lọc/nút14px, thông tin phụ12px, tiêu đề trang22px, font var(--font-sans). Header600/khônguppercase; body400. Nội dung/cột/handler theo domain từng mục. Có dữ liệu rỗng vẫn giữ header; không thay sơ đồ/calendar/editor đặc thù bằng danh sách giả. Scope desktop shell/sidebar-list-page, giữ mobile touch targets và các dialog hiện hữu.
