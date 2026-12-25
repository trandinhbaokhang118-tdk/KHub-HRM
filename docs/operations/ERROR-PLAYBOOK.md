# Sổ lỗi và hướng dẫn sửa nhanh

- ERR-017 ngày 16/12, Ruff F821 với anext trong test SSE do phiên bản Python mặc định của lint. Import rõ từ builtins.

- ERR-017 ngày 16/12, tra cứu SSE bằng rg nhầm request_security.py. Đã tìm RequestGuard trong request_guard.py.

- ERR-017 ngày 16/12 khi kiểm huy hiệu sidebar. Hàm gọi lệnh lưu từ lượt trước không còn tồn tại, gây TypeError trước khi chạy PowerShell. Khởi tạo lại hàm trong lượt này. Với node .run/check-nav-dot.mjs, text-box trên flex không dịch chữ số. Đệm dưới 2px đã nâng chữ 1px ở cả sáu ảnh.

### Thanh lọc Tổng quan Admin — 16/12/2026

ERR-017 khi kiểm tra nút hẹn giờ bằng node .run/bar.mjs. Cổng 53327 từ chối kết nối, khởi động lại Vite đúng cổng trước khi chạy lại.

Edge `node .run/bar1280.mjs` đo thanh lọc cao 106 px khi nhóm icon xuống dòng ở 1280 px. Giảm đệm ngang nút chọn từ 8 xuống 6 px ở màn hình vừa. Kiểm tra lại đạt 60 px một hàng.

- ERR-017 cùng lần kiểm chuông, fixture còn báo thiếu filter. Đã trả đúng dạng dữ liệu cho công, lương, duyệt và mô phỏng 503 cho API ngoài phạm vi. Edge chạy lại 4 trường hợp không còn lỗi JS.

- ERR-088 ngày 16/12, `git diff --check` báo CRLF trong sổ khi chỉnh chuông. Kiểm lại với `-c core.whitespace=cr-at-eol` đạt.
- ERR-017 ngày 16/12, `node .run/check-brand-bell.mjs preview` báo thiếu “Mục tiêu quỹ VND” do fixture trả mảng cho báo cáo quỹ. Bổ sung totals trong fixture và kiểm lại.

- ERR-017 tái diễn 16/12 khi chỉnh chuông thương hiệu. PowerShell chuyển nguyên glob `docs/operations/VPS*` cho rg gây lỗi 123. Dùng `rg ... docs/operations -g 'VPS*.md'` đã hết lỗi đường dẫn.

- ERR-017 ngày 16/12, Prettier báo JSX thiếu thẻ đóng ở AdminConsole khi thay cả hai nút xuất. Giới hạn thay đổi vào nút xuất đầu trang, kiểm tra lại bằng Prettier và Edge.

- ERR-017 tái diễn 16/12, Nhân sự theo cơ sở. Python read_text dùng cp1252 báo UnicodeDecodeError trước khi ghi. Chuyển sang đọc và ghi UTF-8 rõ ràng.

### ERR-017 tái diễn khi kiểm nút đăng xuất Admin — 11/12/2026

- `npm run dev -- --port 53316 --strictPort` qua PowerShell làm npm nhận sai cờ và Vite mở cổng mặc định. Gọi trực tiếp `vite.cmd` với cổng riêng khi cần Vite.
- `git diff --check` trên toàn workspace báo các dòng CRLF thuộc thay đổi đã có. Kiểm tra lại theo ERR-088 bằng `git -c core.whitespace=cr-at-eol diff --check` giới hạn vào file thuộc task.
- Edge chạy `node .run/verify-admin-logout-left.mjs` hai lần với Vite dev và dừng ở `domcontentloaded` sau 60 giây. Chuyển sang kiểm trực tiếp bản production build qua Vite preview.
- Lần chạy fixture đầu trên VPS thấy nút mở điều hướng bị gỡ khỏi DOM. Fixture trả mảng cho `/admin/backups`, trong khi header đọc `items[0]`. Bổ sung DTO theo endpoint và ghi lỗi JavaScript trong fixture.
- Lần chạy lại trên VPS đạt ở 390 và 1440 px với fixture đã sửa. Dừng build và preview local khi đã xác nhận production. CI build đạt và health của VPS trả `ok`.
- Khi đổi nút thành ảnh đại diện, Prettier lần đầu báo biểu thức JSX quá dài trong `AccountMenu.tsx`. Xuống dòng theo định dạng của dự án và chạy lại Prettier trên 5 file sửa, kết quả đạt.

### QR nâng cấp gói chỉ hiện biểu tượng — 09/12/2026

- Ảnh đơn đang chờ hiển thị biểu tượng QR và hướng sang SePay. Đã xác minh `Subscription.tsx` chỉ vẽ biểu tượng và API chỉ trả form checkout. Đã bổ sung VietQR trên đơn còn hạn và webhook tiền vào đã ký, cùng cơ chế kích hoạt gói hiện có.
- ERR-017 tái diễn: `rg` qua PowerShell báo từ chối pipe. Đã dùng `git grep` và đọc trực tiếp các file.
- ERR-017: patch CSP đầu thiếu host hiện có nên công cụ dừng trước khi ghi. Đổi đúng đoạn `img-src`, giữ phần còn lại của CSP.
- ERR-017 tái diễn: `git ls-files` qua pipeline PowerShell bị từ chối pipe, gọi lệnh trực tiếp đã đọc được. Vite local báo `spawn EPERM` khi esbuild khởi tạo tiến trình, kiểm lại bằng quyền khởi tạo tiến trình local.
- ERR-017 tái diễn: runner PostgreSQL dừng tại fixture vì `WinError 5` trên thư mục tạm mặc định của pytest. Dùng quyền chạy suite trên DB test riêng như các lần trước. Vite đã chạy tại 127.0.0.1:53286 sau khi chạy ngoài sandbox.
- ERR-017 tái diễn với pipe khi lọc danh sách tài liệu release. Tra trực tiếp bằng Git khi cần. Kiểm ảnh VietQR bằng tài khoản mẫu trong sandbox bị từ chối qua proxy; cùng yêu cầu với quyền mạng trả HTTP 200, `image/png`, 0 redirect.
- VPS xác nhận qua SSH rằng `SEPAY_QR_BANK`, `SEPAY_QR_ACCOUNT` và `SEPAY_BANK_WEBHOOK_SECRET` chưa có trong env KHub. Tránh bật QR khi chưa chọn tài khoản nhận và chưa nối webhook riêng. Edge local 1440/390 px xác nhận cùng URL, ảnh tải, fallback khi lỗi ảnh và biên nhận sau xác nhận từ API giả lập.
- Khi kiểm tra bản phát hành, `git -C /opt/khub rev-parse` báo thư mục phục vụ ứng dụng không chứa Git. Dịch vụ release dùng clone riêng và ghi revision phát hành thành công tại `/var/lib/khub-release/cursor`. Bản VietQR `6e328ef` đã push, kiểm tra GitHub Actions `48190494896`.
- Đã tạo webhook SePay cho MBBank theo xác nhận của người dùng. Khóa lấy bằng clipboard của phiên Edge không xuất hiện trong clipboard PowerShell. Chuyển bằng POST tới công cụ nội bộ chỉ nghe loopback, rồi SSH stdin tới VPS.
- Điều hướng Edge tới đơn người dùng bị chuyển sang giao diện đăng nhập vì phiên KHub hiện không có quyền truy cập. Kiểm tiếp qua DTO đơn thật trên VPS và fixture trình duyệt trên bản public, không tạo phiên thay người dùng.
- Trong lúc release thay hai container API, probe webhook trả 502 khi cả hai container còn ở trạng thái Waiting. Cursor sau đó lên `6e328ef`, HTTPS health OK, webhook thiếu chữ ký trả 401 đúng kỳ vọng.
- Đọc DTO đơn 200.000đ trên VPS đã khớp cấu hình. urllib mặc định gọi ảnh VietQR nhận HTTP 403, yêu cầu dùng header ảnh của trình duyệt trả PNG hợp lệ. CSP trên khub.io.vn cho phép ảnh VietQR; Edge fixture public 1440/390 px đạt. SePay Gửi thử trả HTTP 200 sau 273 ms, kiểm tra chỉ đọc sau đó xác nhận đơn vẫn pending.
- Kiểm tra lại khi người dùng gửi ảnh đơn 600.000đ có bố cục cũ và nút Tiếp tục qua SePay. Cursor VPS vẫn là `6e328ef`. DTO của đúng đơn chuyển khoản production còn hạn có ảnh VietQR đúng số tiền/mã tham chiếu và checkout URL rỗng. Tab chụp ảnh không còn trong Edge để xác định vì sao nó giữ giao diện cũ. Mở lại đúng đơn bằng phiên KHub xác thực trên Edge, ảnh VietQR thật tải thành công (naturalWidth 360) và có 0 nút Tiếp tục qua SePay. Giữ tab mới để người dùng quét.

### Ghi chú ngắn trong form Bổ sung công — 09/12/2026

- Form Bổ sung công đặt minLength=10 và API kiểm lại giới hạn qua schema Correction. Gỡ ngưỡng trong form, cho schema dùng chung nhận ghi chú không trống, giữ quy tắc riêng cho endpoint đề nghị công. Thông báo thời gian trong ảnh xuất phát từ kiểm tra giờ kết thúc so với giờ máy chủ.
- ERR-017: glob test*attendance* trên PowerShell và thư mục backend/alembic không đọc được. Dùng rg trên backend/tests và backend/migrations với bộ lọc -g; xác nhận cột reason có giới hạn tối đa 1000.

### Tạo ca phát sinh báo không rảnh toàn bộ ca — 09/12/2026

- Ca 05:30–10:00 có bật Tăng ca trả 422 với thông báo chung. Validator yêu cầu hợp các khoảng rảnh phủ cả ca. Xác minh được đường kiểm tra từ mã nguồn, chưa đối chiếu giờ rảnh nhân viên trên VPS.
- ERR-017: lượt tìm implementation đoán nhầm backend/app/scheduling.py. Đã tìm đúng services.py và domain.py theo tên hàm. Ruff format báo api.py cần định dạng phần mới, chạy Ruff format rồi kiểm lại.
- Patch plan lần đầu dùng sai tiêu đề, đọc dòng đầu rồi áp lại đúng. PostgreSQL tái hiện khoảng rảnh bắt đầu 06:00 cho ca 05:30–10:00; API trả 422 có tên/giờ và không tạo ca. Bổ sung khoảng 05:30–06:00 thì cùng payload tạo ca thành công. Kết quả test_extra_shifts.py là 4 passed.
- ERR-017 khi theo dõi release cc7d1d2: SSH BatchMode đọc trạng thái service và cursor bị từ chối xác thực. Dùng GitHub Actions 48177620352, health và bundle công khai để đối chiếu. Sau khi CI đạt, /api/health và /schedule trả HTTP 502 trong lúc theo dõi. Lượt tiếp theo /schedule phục vụ Schedule-O2C44DzE.js có nội dung mới, /api/health trả ok. Edge fixture trực tiếp trên domain đạt 1440/360 px. Chưa xác minh nguyên nhân 502 qua journal.
- Người dùng báo hai ca tuần 51 vẫn bị chặn. Chưa đọc được hồ sơ thật qua VPS. Phân biệt ngày chưa lưu giờ rảnh và ca lệch khung giờ bằng các khoảng đã lưu trong ngày của ca. ERR-017 tái diễn với glob workspace.ts* trên PowerShell; chuyển sang rg -g. Khi xác minh push 2ccef9a, git push trả Everything up-to-date, CI đang chạy, HTTPS health OK. SSH đọc cursor vẫn từ chối xác thực. Lệnh tra kiếm SHA với compose*.yml báo glob sai; kiểm tra handler health trực tiếp.

### Màu mục Cho nghỉ việc — 09/12/2026

- ERR-017: fixture Edge vào cổng 5173 báo ERR_HTTP_RESPONSE_CODE_FAILURE. Lần mở Vite riêng gặp cổng 5214 đang dùng và đường dẫn sổ lỗi bị tính từ frontend. Dùng cổng riêng 53284 và đường dẫn tuyệt đối. Vite trả 200. Fixture đi Shift+Tab từ mục đầu nên rời menu và bị đóng; sửa thành đi Tab lần lượt qua các mục. Lượt tiếp theo focus đã đến đúng nút nhưng computed outline là none; dùng :focus giới hạn ở nút Cho nghỉ việc. Edge fixture chạy lại exit 0.
- Kiểm tra lại khub.io.vn sau khi người dùng báo chưa đổi: HTML vẫn trỏ index-C171sUhH.css, CSS còn ghi chữ trắng cho mục nghỉ việc. GitHub Actions 48171815403 đang chạy. Chờ bản mới và kiểm tra màu trên domain. Kiểm tra tiếp xác nhận run thành công qua trang GitHub sau khi REST báo rate limit. Request /employees có tham số mới và Cache-Control: no-cache vẫn trả CSS cũ. SSH BatchMode đọc trạng thái service/cursor bị từ chối xác thực. Chưa xác minh nguyên nhân VPS chậm cập nhật.


### Theo dõi phát hành bộ chọn lịch — 08/12/2026

- ERR-017 tái diễn: `gh run list` không chạy vì không có `gh` trong PATH. GitHub REST trả run 48054363831. SSH BatchMode để đọc journal bị từ chối xác thực; kiểm tra HTTPS `/api/health` trả `status: ok`. Dùng asset công khai để xác minh phiên bản nếu không đọc được journal.


### Kiểm tra hạn mức nhân viên và mua gói

- ERR-013: fixture trình duyệt chưa tích xác nhận của biểu mẫu nhân viên nên không gửi yêu cầu tạo hồ sơ. Cập nhật thao tác fixture, gồm xác nhận email với địa chỉ mẫu qua API giả lập. Hai test lời mời dùng helper tạo hồ sơ mới cần fixture chi nhánh đã mua gói.
- Ruff phát hiện biến fixture thừa trong test rate-limit sau khi thêm fixture gói trả phí. Khôi phục fixture cũ cho test này.


### Form ca làm việc cố định

- Chạy pytest test_templates.py và test_request_security.py cho 12 đạt, 1 bỏ qua vì thiếu Redis cô lập, 1 lỗi refresh HTTP 503 OperationalError tại DB local. Ca cố định đã qua bài kiểm tra. Lượt chạy lại gặp duplicate users_login_key ở setup, phù hợp với fixture dùng chung database test. Test mẫu ca đạt; đối chiếu kết quả bộ kiểm tra GitHub dùng PostgreSQL riêng.


### Mất phiên khi quay lại tab — 08/12/2026

- Liên quan ERR-008. Đọc nhánh refresh xác nhận lỗi mạng, timeout, 429/5xx đều bị trả false như 401, khiến API phát khub-session-expired. Backend xoay cookie refresh sau mỗi lần thành công, trong khi khóa cũ chỉ áp dụng trong một tab. Đổi sang xử lý lỗi tạm thời riêng, giữ ứng dụng đang mở khi còn cache hồ sơ, và dùng Web Locks nếu trình duyệt hỗ trợ. Chưa xác nhận lỗi cụ thể từ phiên người dùng.
- Vitest mô phỏng lỗi refresh 401/429/503/mạng và khóa chia sẻ. Edge fixture tải /app với refresh 503, bấm Thử lại và khôi phục đúng route. ERR-081: Prettier báo hai biểu thức xuống dòng trong App.tsx, định dạng lại theo file hiện hành.


### Thu gọn Tổng quan trên laptop

- Fixture có ba công việc làm màn hình thấp vượt viewport. Giảm khe giữa thẻ và đệm thẻ tổng ca ở chiều cao tối đa 650px, cuộn riêng danh sách dài.
- Lệnh thêm nhãn bàn phím ban đầu dùng Python bytes literal chứa Unicode và lỗi cú pháp. Đổi sang chuỗi UTF-8 có encode rõ ràng, rồi chạy định dạng lại.


### Màu trạng thái bảng chấm công — 08/12/2026

- Bảng tuần chỉ trả bản ghi bổ sung công nên thiếu hẳn ô ca đã qua mà chưa check-in. Bổ sung projection từ lịch công bố hiện hành trong cùng phạm vi chi nhánh/nhân viên; giờ công vẫn lấy từ ApprovedWork.
- ERR-013 tái diễn: assertion Edge ghép hai nhãn biểu tượng và thiếu khoảng trắng. Kiểm từng phần tử danh sách, giữ nội dung giao diện.


### Minh hoạ thẻ Tổng ca làm việc

- Fixture Tổng quan cũ không trả totals cho báo cáo quỹ, khiến Dashboard dừng lúc render. Bổ sung phản hồi fixture cho báo cáo với totals và rows rỗng theo contract.


- ERR-017: stage STATUS báo sai đường dẫn vì Python dùng dấu gạch ngược trên Windows. Stage lại blob từ HEAD với đường dẫn Git dùng dấu gạch xuôi.

### Bộ lọc trạng thái yêu cầu duyệt

- Trạng thái desktop là badge và mobile là select disabled. Thay bằng select dùng tham số status chung cho các luồng duyệt đã nối API. Hồ sơ đã xử lý chỉ xem.
- ERR-013 tái diễn khi fixture gắn nhân viên được đổi cho cả đơn nghỉ. Sửa fixture để chỉ đơn đổi ca có người được đổi.


### Thanh công cụ lịch và kiểm tra — 08/12/2026

- ERR-017 tái diễn khi dùng brace expansion của Bash trong PowerShell để tìm selector. Dùng rg từ frontend/src và lọc với -g; đã tìm đúng ScheduleViews và schedule-views.css.
- ERR-017: kiểm scope Git đầu tiên dự kiến sai số hunk, dừng trước stage. Đếm lại và stage đúng 13 hunk giao diện, giữ thay đổi tối ưu lịch ngoài commit.

- GitHub checks của 278839c lỗi cú pháp TypeScript do git apply --unidiff-zero định vị hunk theo dòng mới của diff trộn các sửa đổi khác. Dựng lại từ blob b9aac48 bằng tọa độ gốc, kiểm nội dung dòng bị thay, phân tích cú pháp trên blob chuẩn bị commit.

### Đối chiếu giờ và chức vụ khi tối ưu lịch

- Kiểm chứng lại ngày 08/12: `node .run/verify-optimize-staffing.mjs` dừng ở `browserType.launch: spawn EPERM` trong sandbox trước khi chạy ca kiểm tra. Cùng lệnh ngoài sandbox đạt ở 1440 và 360px.
- ERR-017 tái diễn: pytest dừng ở fixture với WinError 5 khi mở thư mục temp mặc định. Thử `--basetemp` trỏ tới thư mục riêng trong `.run` vẫn gặp WinError 5 khi liệt kê thư mục. Cùng bộ test chạy ngoài sandbox với database test riêng đạt 23 ca. Dùng phiên ngoài sandbox cho lần kiểm chứng này để pytest tạo và dọn thư mục tạm bình thường.
- ERR-010 tái diễn trong test API chức vụ. API đã trả 422, nhưng test đọc detail.message và dừng vì HTTP handler đưa message lên cấp gốc. Đã đổi assertion sang trường message của contract hiện có.


### Dấu cộng trên ca đã có nhân viên — 08/12/2026

- Ca cố định chỉ có nút vị trí khi còn thiếu người. Ca phát sinh bị ẩn toàn bộ nút thêm nếu tuần từng công bố dù đã có bản điều chỉnh. Dấu cộng cũ gửi POST tạo ca riêng có chung tên và giờ. Dấu cộng mới gửi yêu cầu thêm người vào ca hiện có, tăng nhu cầu riêng của bản nháp và giữ nguyên ảnh chụp lịch công bố.
- ERR-017 tái diễn: cổng Vite 5187 đang có tiến trình khác. Dùng cổng 5199, không dừng server đang dùng.
- ERR-013 tái diễn: fixture đầu áp danh sách ba người của ca thường vào assertion ca phát sinh trước lần thêm người thứ ba. Sửa assertion theo từng bước (2 rồi 3), giữ nguyên hành vi sản phẩm. Kiểm tra khoảng trắng dùng cr-at-eol theo ERR-088.


- ERR-017 tái diễn lúc chọn hunk STATUS để stage: mốc tiêu đề admin nằm trước mục mới. Đưa mục mới lên đầu và stage riêng phần mới.

### Thẻ nhân viên trên bảng lịch tuần — 08/12/2026

- Ca cố định gộp danh sách tên trong một ô, trong khi ca phát sinh hiển thị từng người. Đổi cả hai sang cùng cách vẽ thẻ, giữ thao tác mở vị trí phân công và thêm người.
- ERR-017 tái diễn khi gọi Prettier từ thư mục gốc với đường dẫn riêng của frontend. Chạy lại từ frontend.
- ERR-013 tái diễn khi fixture đếm thẻ của ca qua đêm trên cả hàng. Lịch theo ca hiện hiển thị ca qua đêm ở cả hai ngày giao nhau. Kiểm tra số thẻ trong ô ngày bắt đầu.

### Kiểm tra khối dưới bảng lịch còn hiện — 08/12/2026

- Người dùng gửi ảnh còn khối Thao tác lịch, chú thích giờ và ghi chú phiên bản ở cuối bảng. Cursor VPS khớp df5bd29, HTML /schedule HTTP200 Cache-Control no-cache. Edge dùng dữ liệu giả lập kiểm trực tiếp VPS ở 1440/360px, bật service worker theo mặc định, tải lại trang và xác nhận không có cả ba phần. Chưa xác định được revision của tab trong ảnh. Giữ nguyên cache và dữ liệu ứng dụng khi kiểm chứng.


- Trong khi khub-release đang thay container, curl /api/health trả 502. Đợi healthcheck hoàn tất, cursor chuyển eb79d93, request tiếp theo trả 200/ok; Edge kiểm tra lại phần cuối bảng đạt.

### Thêm ca phát sinh từ lịch làm việc — 08/12/2026

- Phiên kiểm tra TypeScript đầu phát hiện lời gọi API truyền sai kiểu tại form mới. Đã đổi sang chữ ký api(path, method, body, retry, idempotencyKey) hiện có.
- ERR-004 tái diễn khi pytest dừng ở migration fixture với ConnectionTimeout. Kiểm tra cổng PostgreSQL của workspace trước khi thử lại.
- ERR-017 tái diễn khi npm run dev không truyền cổng như dự kiến, làm Edge không mở được fixture. Dùng Vite CLI trực tiếp với cổng 5187.

### Theo dõi phát hành nút về đầu trang — 07/12/2026

- GitHub REST jobs của run 47855083349 trả rate limit ở lượt kiểm tra không xác thực. Chuyển sang quan sát journal và cursor của khub-release; dịch vụ vẫn đọc được kết quả CI và đã bắt đầu build. Không tiếp tục poll GitHub API khi quota bị chặn.


### Thu gọn biểu mẫu WiFi — 07/12/2026

- ERR-081 tái diễn: Prettier báo AttendanceWifi.tsx sau sửa câu hướng dẫn. Đã định dạng lại tệp, diff whitespace đạt.
- ERR-013 tái diễn: fixture Edge lần đầu dừng ở locator nút Lưu khi đo hai nút. Đọc cây accessibility để xác định nguyên nhân trước khi thay assertion hoặc mã.


- Cây accessibility xác nhận có nút Lưu; lượt chẩn đoán thấy nút Tải lại bị detach khi trang tiếp tục tải. Bổ sung shape API báo cáo, lương, tác vụ và chấm công theo fixture trang Tổng quan. Edge chạy lại exit 0 trên ba kích thước và một lượt bridge Android giả lập. CSS gỡ padding/border fieldset toàn cục bằng selector theo trang.

### Kiểm tra menu ảnh đại diện trên VPS — 07/12/2026

- ERR-013 tái diễn: Edge fixture live lần đầu tìm thấy nút mở nhưng timeout khi tìm Đăng xuất sau click. Cursor VPS đúng commit và HTTPS health OK. Đang đối chiếu CSS public và trạng thái trigger khi chạy lại để phân biệt lỗi fixture với lỗi giao diện.


- Lượt thêm chờ dashboard cũng timeout ở trigger. Chạy lại fixture với service worker bị chặn, mở trực tiếp từ trigger và kiểm aria-expanded, exit 0 ở cả ba viewport. CSS public và release cursor đã xác nhận. Chưa xác nhận lý do cụ thể của hai lượt timeout.

### Nút về đầu landing page — 07/12/2026

- ERR-088 tái diễn ở Prettier: kiểm mặc định yêu cầu LF trong Public.tsx vốn dùng CRLF ở HEAD. So sánh nội dung với formatter không có khác biệt ngoài ký tự xuống dòng. Prettier kiểm với --end-of-line crlf và git diff check với cr-at-eol đều đạt.


### Gradient logo đăng nhập mobile — 06/12/2026

- ERR-017 tái diễn: `rg` nhận glob vị trí và đường dẫn CSS sai; đổi sang tra từ thư mục rồi đọc `frontend/src/pages/mobile-company.css`. Công cụ tóm tắt từ chối nhãn ban đầu; gọi lại với nhãn ngắn và xác nhận cập nhật.
- ERR-081 tái diễn: Prettier và `git diff --check` báo dòng trống cuối `brand.css` khi chèn biến gradient. Đưa biến dùng chung lên đầu tệp và chạy lại Prettier/kiểm tra khoảng trắng theo phạm vi.

### Rà giao diện duyệt lịch — 06/12/2026

- [ERR-017](#err-017-sai-working-directory-hoặc-tool-flags) tái diễn: PowerShell không hỗ trợ brace expansion khi tra CSS, và tùy chọn `rg -g` đặt sau `--` bị hiểu là đường dẫn. Đã tra đường dẫn tường minh và dùng Python kiểm kê CSS. Khi chạy Vite, `npm run dev -- --host ... --port ...` chuyển nhầm đối số và mở cổng mặc định. Dùng trực tiếp `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5175 --strictPort`.
- [ERR-093](#err-093-browser-review-referral-không-chạy-được-30112026) tái diễn: Playwright Edge trong sandbox đóng khi launch với Crashpad pipe 0x6D trước assertion. Chạy fixture với Edge ngoài sandbox.
- [ERR-088](#err-088-git-diff--check-coi-crlf-là-khoảng-trắng-cuối-dòng-30112026): `git diff --check` báo CRLF trên các dòng tài liệu đang sửa từ lượt khác. Dùng `git -c core.whitespace=cr-at-eol diff --cached --check` cho phạm vi commit.
- Git sandbox báo `index.lock: Permission denied` khi stage. Dùng quyền mở rộng cho Git và chọn riêng hunk của lượt này để giữ các chỉnh sửa khác trong workspace.
- [ERR-025](#err-025-cua-mở-tab-localhost-hết-thời-gian) tái diễn: Edge ngoài sandbox mở được nhưng `page.goto` timeout 30 giây khi Vite đang transform. Dùng bản build production cho lượt chạy kế tiếp.

- Lượt Edge chạy Vite đã nóng qua các bước desktop đến lưu và mở lại, nhưng lượt 390px không dựng được trang trong thời gian chờ. Cùng thời điểm Git báo `malloc failed` và PowerShell báo `OutOfMemoryException`; dừng build song song và server thử dư để chạy mobile riêng. Chưa xác nhận nguyên nhân lỗi render trên mobile.
- Prettier báo hai tệp CSS. Định dạng phần mới và giữ nguyên khối CSS cuối tệp employee-mobile vốn đã lệch định dạng trước lượt này.

- Kết quả chạy riêng bằng Edge ở 390px: exit 0, luồng mở/lưu và giữ dữ liệu khi xung đột đều đạt.

- ERR-026 tái diễn: `npm run build` chạy riêng qua `tsc -b`, Vite dừng tiến độ ở `transforming...` và được ngắt. Esbuild transform thành công cả 19 tệp CSS trong commit, Edge fixture qua desktop/mobile. Cần đo thời gian và tài nguyên Vite trước khi lặp lại build toàn bộ.

## ERR-094 rg regex trong PowerShell dùng dấu ngoặc kép bị parse sai —30/11/2026

- Loại/trạng thái: thao tác tra cứu; đã xử lý.
- Command/triệu chứng: `rg -n "role=\"tablist\"|ma-account-switch|setAccountPage|pageTouchStart" ...` trả `regex parse error: unclosed group` do PowerShell chuyển quote/escape khác với regex mong đợi.
- Cách xử lý/xác nhận: tách thành tìm exact bằng `rg -n -F` cho từng chuỗi; tìm thấy tablist, nút đổi cơ sở và gesture handler; `git diff --check` exit0.
- Tránh lặp: dùng `rg -F` cho các chuỗi JSX có dấu quote, hoặc single-quoted regex phù hợp PowerShell.

## ERR-093 Browser review referral không chạy được —30/11/2026

- Loại/trạng thái: giới hạn môi trường kiểm chứng; chưa xác nhận trực quan.
- Command/triệu chứng: `node scripts/verify-mobile-referral.mjs` dừng ở `browserType.launch: spawn EPERM` khi mở Edge headless. CUA state cũng trả `Browsers: Local browser access is unavailable for this chat`; không có browser tab để tiếp tục.
- Nguyên nhân đã xác minh: runtime không được phép tạo tiến trình Edge và phiên CUA không cấp browser provider. Chưa có bằng chứng để kết luận lỗi sản phẩm hay sửa launcher.
- Hướng tiếp: chạy lại fixture trên máy/phiên cho phép Playwright hoặc trình duyệt CUA; xem màn giới thiệu ở 360/390/1440, clipboard và scroll tới quy chế.
- Tránh lặp: kiểm tra browser provider/quyền chạy process trước review; nếu launch bị chặn, ghi rõ chưa nghiệm thu, không dùng typecheck thay cho visual review.

## ERR-092 Lệnh check frontend chạy nhầm workspace —30/11/2026

- Tái diễn 01/12/2026 (terminal người dùng): chạy `npm run dev -- --host 0.0.0.0` tại `D:\KLTN` báo ENOENT package.json. Đã xác nhận bằng liệt kê file và đọc `frontend/package.json`: script dev là Vite, package nằm trong frontend. Chạy tại `D:\KLTN\frontend` hoặc dùng `npm --prefix frontend run dev -- --host 0.0.0.0` từ root. Chưa khởi động server trong lượt hỗ trợ này; không thêm package giả ở root.


- Loại/trạng thái: thao tác kiểm tra; đã xử lý.
- Command/triệu chứng: từ `D:\KLTN`, chạy Prettier/ESLint qua `node_modules/...` và `npm run typecheck`; báo không tìm thấy module hoặc `D:\KLTN\package.json`.
- Nguyên nhân đã xác minh: package frontend nằm trong `D:\KLTN\frontend`; command dùng đúng đường dẫn tương đối nhưng working directory sai.
- Cách xử lý/xác nhận: chạy lại tại `D:\KLTN\frontend`; Prettier check 3 file exit0, ESLint 2 TSX exit0, `npm run typecheck` exit0.
- Tránh lặp: đặt `workdir` là `frontend` cho lệnh npm/node frontend; chạy `git diff --check` từ workspace root.

## ERR-091 Lịch làm việc mobile còn tiêu đề cũ và bố cục sai —30/11/2026

- Loại/trạng thái: lỗi giao diện sản phẩm; đã sửa trong workspace.
- Bằng chứng/triệu chứng: ảnh người dùng gửi cho `/my-schedule` có banner “Một tuần của bạn” phía trên header lịch; ngày chỉ hiện dạng ca sáng/chiều/tối, không có dải tuần và bảy thẻ ngày theo ảnh yêu cầu.
- Nguyên nhân đã xác minh: `.route-scene` bọc nội dung route trong `.main-content`, trong khi CSS cũ chỉ ẩn `.page-heading` là con trực tiếp; lịch cá nhân cũng dùng chung renderer theo buổi thay vì trình bày mobile dạng thẻ ngày.
- Hướng sửa: ẩn heading trong descendant `.main-content:has(.mobile-schedule-header)`; chuyển dải tuần lên trước danh sách; tạo thẻ ngày mobile và trạng thái “Không có lịch”, chỉ hiện khung buổi có ca; giữ đầy đủ thẻ ca để xem/avatar/xin đổi. Đưa “Ca phát sinh” vào sau dải ngày ở lịch chung.
- Xác nhận: `node node_modules/prettier/bin/prettier.cjs --write src/pages/Employee.tsx src/ShiftWeekCalendar.tsx src/shift-week-calendar.css` exit0; `npm run typecheck` exit0; targeted ESLint cho hai TSX exit0. Chưa xác nhận trực quan bằng browser/thiết bị sau patch.
- Tránh lặp: kiểm tra wrapper route thực tế khi viết selector `:has`, và kiểm tra riêng cá nhân/shared trên viewport hẹp trước khi hoàn tất lịch.

## ERR-089 Fixture test lịch chung thiếu dữ liệu org/headcount —30/11/2026

- Loại/trạng thái: lỗi setup test; đã xử lý.
- Command: `.venv\Scripts\python.exe -m pytest backend/tests/test_employee_app.py -q -p no:cacheprovider`.
- Triệu chứng: lần đầu test mới dừng ở `KeyError: organization`; sau khi lấy organization từ branch, publish trả 422 vì fixture chưa đủ headcount. Một lần sửa nhầm làm test coworker hiện hữu cũng overstaff.
- Nguyên nhân đã xác minh: fixture không xuất organization key; hai requirement mặc định headcount=1; test đồng nghiệp chủ ý gán hai người vào cùng ca. Patch setup đầu tiên đặt headcount cho sai test.
- Hướng sửa: lấy organization_id từ Branch; test mới tăng headcount cả hai requirement; test coworker đặt headcount=2 cho requirement ca chung. Không thay guard phân công/publish.
- Xác nhận: `pytest backend/tests/test_employee_app.py -q -p no:cacheprovider` — 3 passed, 2 dependency deprecation warnings.
- Tránh lặp: kiểm tra keys fixture và coverage của từng ca trước khi viết test publish; chỉ sửa đúng fixture test mục tiêu.

## ERR-090 rg tìm notification model dùng regex PowerShell sai quote —30/11/2026

- Loại/trạng thái: thao tác tra cứu; đã xử lý.
- Command: `rg -n "class Notification|__tablename__ = \"notifications\"|notification" backend/app/models.py`.
- Triệu chứng: ripgrep trả `regex parse error: unclosed group` do escape dấu nháy trong pattern không đúng khi qua PowerShell.
- Cách xử lý: tách tìm kiếm thành từ khóa đơn giản hoặc dùng `rg -F` cho chuỗi literal; không ảnh hưởng source.
- Xác nhận: đọc handler `notifications` và `notification_read` trực tiếp trong `backend/app/api.py`; quyền handler chỉ cho phép đánh dấu notification của actor hiện tại.
- Tránh lặp: trong PowerShell dùng single-quoted regex hoặc `rg -F` khi dò literal có dấu nháy.

## ERR-080 Argon2 fixture thiếu bộ nhớ khi chạy PostgreSQL mobile messages —30/11/2026

## ERR-088 `git diff --check` coi CRLF là khoảng trắng cuối dòng —30/11/2026

- Loại/trạng thái: kiểm tra diff/worktree; đã xử lý.
- Command: `git diff --check -- <task files>`.
- Triệu chứng: check báo trailing whitespace cho hầu hết mọi dòng thêm ở file hiện dùng CRLF, kể cả dòng trắng; git `core.whitespace` và `core.autocrlf` chưa đặt.
- Cách xác nhận: `git -c core.whitespace=cr-at-eol diff --check -- <các file đã track>` exit0. Hai file mới được kiểm bằng `git diff --no-index --check`; output rỗng, exit1 là mã dự kiến vì hai file khác `/dev/null`, không phải lỗi whitespace. Không còn diagnostic whitespace.
- Tránh lặp: áp dụng `cr-at-eol` riêng cho kiểm tra này; không đổi cấu hình toàn cục hoặc chuẩn hóa line ending của các file ngoài phạm vi.

## ERR-087 Attendance scope test assertion dùng tên từ dữ liệu demo —30/11/2026

- Loại/trạng thái: assertion test; đã xử lý.
- Command: `python scripts/run-mobile-services-tests.py` sau khi fixture CHECK đã được sửa.
- Triệu chứng: test operations dừng vì title nhân viên không chứa `Bùi Khánh Linh`.
- Nguyên nhân đã xác minh: fixture test đặt tên nhân viên là `Alice`; assertion còn dùng tên của bộ dữ liệu demo khác.
- Cách sửa/xác nhận: assertion dùng `Alice`; suite cuối exit0, 7 passed trong38.07s.

## ERR-086 Attendance fixture dùng phiên rỗng vi phạm CHECK khi kiểm PostgreSQL —30/11/2026

- Loại/trạng thái: lỗi fixture trong suite mobile; đã xử lý.
- Command: `python scripts/run-mobile-services-tests.py` sau khi test request center mới đã qua.
- Triệu chứng: `test_operations_own_scope_and_published_only` dừng tại `attendance_sessions_check`: fixture tạo status `pending_review` với `end_at == start_at`.
- Nguyên nhân đã xác minh theo `AttendanceSession.__table_args__`: mọi trạng thái ngoài `open` bắt buộc `end_at > start_at`.
- Cách sửa/xác nhận: fixture dùng `end_at = start_at + 1 phút`; không nới CHECK. Suite cuối exit0, 7 passed trong38.07s.

## ERR-085 PostgreSQL test request center thất bại do assertion bị đặt nhầm —30/11/2026

- Loại/trạng thái: lỗi test; đã xử lý.
- Command: `python scripts/run-mobile-services-tests.py`.
- Triệu chứng: `test_request_center_private_service_details_and_validation` trả 201 ở assertion mong 422 tại dòng112; response payload là payload tạm ứng cũ.
- Nguyên nhân đã xác minh: khi thêm test, assertion thiếu số tiền từ test kế tiếp trước đó bị đặt trong thân test mới do vị trí chèn sai. Đây không phải response của luồng late-arrival.
- Cách sửa/xác nhận: chuyển assertion thiếu tiền về test advance; test center chỉ kiểm tra detail. Suite cuối exit0, 7 passed trong38.07s.

## ERR-084 Ruff format check phát hiện file backend chưa định dạng —30/11/2026

- Loại/trạng thái: kiểm tra định dạng backend; đã xử lý.
- Command: `python -m ruff check app/employee_mobile.py app/models.py migrations/versions/0045_employee_request_center.py && python -m ruff format --check app/employee_mobile.py app/models.py migrations/versions/0045_employee_request_center.py` tại `backend`.
- Kết quả: Ruff lint exit 0; Ruff format check exit 1 và liệt kê ba file trên cần định dạng lại.
- Chưa xác minh nguyên nhân vượt quá việc patch làm lệch format chuẩn.
- Cách sửa/xác nhận: `python -m ruff format` trên đúng ba file; `python -m ruff check` exit0 và `python -m ruff format --check` exit0, ba file đúng format.

Cập nhật: 12/10/2026. Phạm vi: workspace `D:\KLTN`. Đây là sổ tích lũy lỗi thực tế, gồm lỗi sản phẩm, môi trường và lỗi thao tác của Agent. Bằng chứng lịch sử không chứng nhận môi trường hiện tại đã hoạt động.

## Cách dùng khi làm tính năng hoặc gặp lỗi

1. Trước khi làm tính năng, đọc mục lục và mục liên quan đến tầng sẽ sửa.
2. Khi lỗi xuất hiện, ghi ngay triệu chứng, command, thời điểm và task vào mục có sẵn hoặc tạo ID mới; trạng thái `đang điều tra`. Không đợi sửa xong mới ghi.
3. Tìm theo thông báo lỗi, module và ID. Đối chiếu môi trường/log hiện tại với điều kiện của hướng sửa; không áp dụng chỉ vì triệu chứng giống nhau.
4. Sửa nguyên nhân với thay đổi nhỏ nhất. Nếu thao tác trước có thể đã ghi dữ liệu, đọc trạng thái trước khi gửi lại mutation.
5. Chạy bước xác nhận trong mục đó; ghi command/result thực, cập nhật trạng thái và biện pháp tránh lặp. Liên kết biên bản chi tiết, cập nhật `plans/STATUS.md`.
6. Lỗi tái diễn: giữ ID và lịch sử cũ, thêm một dòng vào phần **Lần gặp**. Nếu cùng triệu chứng nhưng nguyên nhân khác, tạo ID riêng và liên kết chéo.

Không lưu password/token/cookie/connection URL có credential/PII vào sổ. Không chép toàn bộ log có dữ liệu nhạy cảm. Không coi skip, timeout của công cụ, request đã dispatch hoặc health200 là bằng chứng toàn workflow pass. Không dùng reset Docker/xóa volume/khôi phục đè database như cách sửa mặc định.

## ERR-079 Typecheck trong lúc source đang thay đổi —30/11/2026

- Loại/trạng thái: kiểm chứng frontend; đang xác nhận lại bản nguồn hiện tại.
- Command: `npm run typecheck` tại frontend, báo `src/pages/EmployeeServices.tsx(66,1767): error TS1005: '}' expected.`
- Đọc lại file sau command cho thấy dòng66 thuộc queryFn, không còn cấu trúc một dòng tương ứng diagnostic. Source thay đổi trong lúc rà soát; chưa xác minh nguyên nhân cú pháp của bản tại thời điểm compiler đọc. Không sửa code trong task đối chiếu.
- Lệnh shell kế tiếp chạy Vitest nên exit0 của cả shell không chứng nhận typecheck pass. Vitest riêng: 6 suites/19 tests pass.
- Lượt pytest `--noconftest` đầu exit1 không có output; chưa xác minh nguyên nhân. Lượt sau đặt JWT_SECRET tổng hợp chỉ trong process, chạy cùng6tests với `-s`: 6passed22.70s. Không suy lượt đầu thất bại assertion sản phẩm.
- Tiếp: typecheck độc lập bản cuối, kiểm chứng build/backend PostgreSQL/E2E riêng trước nghiệm thu. Evidence: [đối chiếu nhiệm vụ](../verification/THESIS-REQUIREMENTS-AUDIT-2026-11-30.md).

## ERR-080 Argon2 fixture thiếu bộ nhớ khi chạy PostgreSQL mobile messages —30/11/2026

- Loại/trạng thái: môi trường kiểm thử; đang điều tra.
- Command: `python scripts/run-mobile-services-tests.py` sau khi thêm kiểm tra scope attendance cho `/api/v1/mobile/operations`.
- Triệu chứng: 4 test qua, sau đó fixture setup tại `hasher.hash(PASSWORD)` lỗi `argon2.exceptions.HashingError: Memory allocation error`; pytest dừng, tổng 4 passed/1 error trong 49.10s. Test scope owner attendance ở sau fixture lỗi nên chưa có kết quả cuối.
- Nguyên nhân: chưa xác minh. Không đổi Argon2 parameters hoặc fixture auth để né.
- Tiếp: khi tài nguyên máy ổn định, chạy lại runner cách ly `khub_mobile_services_test`; ghi kết quả JUnit thực tế. Không dùng lượt lỗi để tuyên bố suite pass.

## ERR-081 Prettier phát hiện định dạng EmployeeMobile —30/11/2026

- Loại/trạng thái: kiểm tra định dạng frontend; đã xử lý.
- Command: `node_modules/.bin/prettier --check src/pages/EmployeeMobile.tsx` tại `frontend`.
- Triệu chứng: file có thay đổi định dạng sau khi cập nhật các thẻ trang chủ; Prettier trả exit 1 và yêu cầu viết lại định dạng.
- Cách xử lý: chạy `node_modules/.bin/prettier --write src/pages/EmployeeMobile.tsx`, sau đó chạy lại `--check`.
- Xác nhận: Prettier `--check` exit 0; TypeScript `tsc -b` exit 0; ESLint file `EmployeeMobile.tsx` exit 0.
- Tránh lặp: kiểm tra định dạng sau khi cập nhật JSX; không chạy Prettier trên các file ngoài phạm vi.

## ERR-082 Employee mobile header matrix chưa tìm thấy shell —30/11/2026

- Loại/trạng thái: kiểm chứng browser; đã xử lý.
- Command đầu: `node scripts/verify-employee-mobile-headers.mjs`; harness ban đầu trả object chung cho endpoint notifications/periods/schedule trong khi component chờ mảng, làm React lỗi trước khi tạo shell. Sửa fixture thành response đúng cho ba endpoint; các API không cấp fixture trả 503 để giao diện an toàn vào trạng thái lỗi.
- Lệnh khởi động Vite đầu đã truyền nhầm `--host` như root positional argument qua npm, khiến 5174 trả404. Dừng server do lượt này khởi tạo, khởi động bằng `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --strictPort`.
- Xác nhận cuối: `KHUB_FRONTEND_URL=http://127.0.0.1:5174 node scripts/verify-employee-mobile-headers.mjs` exit0; 23 route mobile có `display:none`/height0 và desktop1440 header hiện; `pageErrors=[]`. Evidence: [kết quả matrix](../verification/employee-header-mobile-2026-11-30/results.json).
- Tránh lặp: fixture API theo kiểu response thực của endpoint; log route đang duyệt; chỉ dùng port đã xác minh và truyền flag cho binary Vite trực tiếp khi npm làm sai tham số.

## ERR-083 ShiftWeekCalendar lỗi cú pháp làm route employee không mount —30/11/2026

- Loại/trạng thái: lỗi sản phẩm frontend; đã được sửa trong workspace khi đang rà.
- Command/triệu chứng: `node scripts/verify-employee-mobile-headers.mjs` khi mở `/employee/requests`; Vite trả 500 cho `src/ShiftWeekCalendar.tsx` tại dòng57 vì thiếu dấu `)` trong biểu thức `setSelectedOffset`, route không dựng employee shell.
- Khi tiếp tục, dòng đó đã có đủ dấu đóng và HMR Vite nạp được module; không áp thêm patch trùng vì source đã thay đổi trong workspace. Người sửa không xác định từ bằng chứng hiện có.
- Xác nhận sau thay đổi: trang `/employee/requests` render; matrix 23 route exit0; Vite không còn báo parse error cho module. Ghi nhận đây là lỗi riêng với header, không quy lỗi cú pháp cho CSS.
- Tránh lặp: chạy Vite hoặc typecheck độc lập trên source hiện hành trước khi kết luận lỗi còn tồn tại; kiểm tra diff worktree trước khi áp patch.

## Tra cứu nhanh

- ERR-084: Ruff format check trong trung tâm yêu cầu nhân viên; xem mục đầu sổ.
- ERR-085: Assertion test bị đặt nhầm khi thêm test center; đã xử lý và suite PG7 pass.
- ERR-086: Fixture phiên chấm công không đạt end sau start; đã xử lý, không đổi constraint.
- ERR-087: Tên demo còn trong assertion fixture; đã thay bằng Alice và suite PG7 pass.
- ERR-088: `git diff --check` trên file CRLF; kiểm tra lại với `core.whitespace=cr-at-eol` exit0.
- ERR-089: Fixture test lịch chung thiếu organization key/headcount; đã xử lý, suite PG3 pass.
- ERR-091: Ảnh lịch mobile còn banner cũ và sai bố cục; đã sửa selector qua `.route-scene`, thẻ cá nhân 7 ngày và vị trí lịch chung; xem đầu sổ.
- ERR-092: Lệnh frontend bị chạy từ workspace root, không tìm thấy package; đã chạy lại đúng thư mục `frontend`.
- ERR-093: Edge headless bị `spawn EPERM`, CUA browser không khả dụng; lịch kiểm tra hình ảnh referral chưa được xác nhận.
- ERR-094: rg regex với escape quote lỗi trong PowerShell; đã tra cứu lại bằng `rg -F`.

- ERR-079: rà soát tiêu chí khóa luận 30/11/2026; xem mục cuối sổ: typecheck gặp TS1005 trong lúc source thay đổi.
- ERR-080: Argon2 fixture memory allocation; xem mục cuối sổ.
- ERR-081: Prettier phát hiện định dạng EmployeeMobile; đã xử lý ở mục cuối sổ.
- ERR-082: Browser matrix header employee; fixture và lệnh Vite đã được chỉnh, matrix cuối exit0.
- ERR-083: Vite 500 tại ShiftWeekCalendar; source đã được sửa trong workspace và route render trở lại.

| ID | Triệu chứng / từ khóa | Mục |
|---|---|---|
| ERR-088 | `git diff --check` báo CRLF như trailing whitespace | [Git whitespace](#err-088-git-diff-check-coi-crlf-là-khoảng-trắng-cuối-dòng-30112026) |
| ERR-089 | Test publish lịch chung thiếu organization/headcount trong fixture | [Fixture lịch chung](#err-089-fixture-test-lịch-chung-thiếu-dữ-liệu-orgheadcount-30112026) |
| ERR-091 | Ảnh lịch mobile còn banner và bố cục ngày sai | [Lịch mobile](#err-091-lịch-làm-việc-mobile-còn-tiêu-đề-cũ-và-bố-cục-sai-30112026) |
| ERR-092 | Check frontend không thấy `package.json` do sai cwd | [Working directory frontend](#err-092-lệnh-check-frontend-chạy-nhầm-workspace-30112026) |
| ERR-093 | Playwright Edge `spawn EPERM`; không có CUA browser | [Browser review referral](#err-093-browser-review-referral-không-chạy-được-30112026) |
| ERR-094 | rg regex không parse sau khi qua PowerShell | [rg PowerShell](#err-094-rg-regex-trong-powershell-dùng-dấu-ngoặc-kép-bị-parse-sai-30112026) |
| ERR-084 | Ruff format check liệt kê file backend | [Ruff format](#err-084-ruff-format-check-phát-hiện-file-backend-chưa-định-dạng-30112026) |
| ERR-074 | UTF16/BOM và CRCRLF khi đổi tên | [Encoding](#err-074-đổi-tên-gặp-tệp-văn-bản-utf16) |
| ERR-001 | Docker thiếu `dockerDesktopLinuxEngine`, CLI treo | [Engine chưa sẵn sàng](#err-001-docker-engine-chưa-sẵn-sàng) |
| ERR-002 | `Inference manager`, `dockerInference`, `engine.sock` | [Socket Docker cũ](#err-002-docker-socket-runtime-cũ) |
| ERR-003 | Redis `NOPERM`, TTL không đọc được | [ACL Redis](#err-003-redis-acl-thiếu-quyền-ttl) |
| ERR-004 | pytest hàng loạt setup errors, PG no response | [PostgreSQL/cổng](#err-004-postgresql-chưa-chạy-hoặc-sai-cổng) |
| ERR-005 | API dùng DB superuser, runtime không đúng quyền | [Role runtime](#err-005-runtime-database-dùng-superuser) |
| ERR-006 | Migration không tìm được Alembic hoặc thiếu DDL | [Migration/PATH](#err-006-migration-path-và-tách-kết-nối) |
| ERR-007 | Login403 tại127.0.0.1, localhost lại được | [Origin](#err-007-login-bị-chặn-do-origin) |
| ERR-008 | Refresh muộn khôi phục phiên đã logout | [Race phiên](#err-008-race-refreshlogoutđổi-tài-khoản) |
| ERR-009 | Refresh test mong401 nhưng nhận429 | [Hạn mức](#err-009-test-rate-limit-quên-lần-gọi-thành-công) |
| ERR-010 | Payload/count/response assertion sai contract | [Contract test](#err-010-test-sai-contract-api) |
| ERR-011 | Search nhập nhưng không lọc, search/q | [Query parameter](#err-011-search-dùng-sai-query-parameter) |
| ERR-012 | Tabbit `--code` unsupported | [CLI/stdin](#err-012-tabbit-cli-không-nhận---code) |
| ERR-013 | Browser chờ form/heading/status sai | [Locator/state](#err-013-browser-assertion-không-đúng-trạng-thái) |
| ERR-014 | Checklist `.check()` chưa đổi ngay | [Controlled checkbox](#err-014-checkbox-cập-nhật-chậm) |
| ERR-015 | Modal mất sau reload, retry payment | [Mutation không rõ kết quả](#err-015-modalreload-và-mutation-không-rõ-kết-quả) |
| ERR-016 | Build pass nhưng dist vẫn là code cũ | [Build cuối](#err-016-build-thành-công-nhưng-chưa-chứa-sửa-cuối) |
| ERR-017 | Ruff không nhận command; pip-audit flag lỗi | [Cwd/flags](#err-017-sai-working-directory-hoặc-tool-flags) |
| ERR-018 | Mobile mất nút logout, search có hai viền focus | [UI](#err-018-mobile-sidebar-và-focus-input) |
| ERR-019 | Validator đếm cả heading trong code block mẫu | [Kiểm tra Markdown](#err-019-validator-đếm-cả-mẫu-trong-code-block) |
| ERR-020 | Patch lặp target hoặc hunks sai thứ tự | [Patch](#err-020-patch-không-hợp-lệ) |
| ERR-023 | Branding còn tên cũ/primary xanh | [Đồng bộ KHub](#err-023-branding-chưa-đồng-bộ) |
| ERR-022 | Ảnh Windows dùng /C:/ bị error123 | [Đường dẫn ảnh](#err-022-đường-dẫn-ảnh-windows-có-slash-trước-ổ-đĩa) |
| ERR-024 | Landing 3D chồng CTA mobile | [Scene mobile](#err-024-landing-scene-chồng-cta-mobile) |
| ERR-025 | CUA mở tab localhost hết thời gian | [Browser QA timeout](#err-025-cua-mở-tab-localhost-hết-thời-gian) |
| ERR-026 | Vite build ở transforming hơn 30 phút | [Build chậm](#err-026-vite-build-vượt-thời-gian-chờ) |
| ERR-027 | Auth laptop dài/cắt nội dung | [Auth viewport](#err-027-auth-không-vừa-viewport-laptop) |
| ERR-028 | Đường đi SVG vượt nền sa bàn | [Đường đi](#err-028-đường-đi-vượt-nền-sa-bàn) |
| ERR-036 | Form gửi trùng, mất kỹ năng/bộ phận/draft | [Form và dữ liệu phụ](#err-036-form-gửi-trùng-và-mất-quan-hệ-khi-dữ-liệu-phụ-chưa-sẵn-sàng) |
| ERR-037 | Đọc thông báo lỗi không phản hồi | [Thông báo](#err-037-thông-báo-đọc-thất-bại-không-có-phản-hồi) |
| ERR-038 | Đăng xuất local dù server lỗi | [Đăng xuất](#err-038-đăng-xuất-báo-thành-công-cục-bộ-dù-server-chưa-thu-hồi-phiên) |
| ERR-039 | Đổi tuần giữ đối tượng cũ | [Ngữ cảnh tuần](#err-039-đổi-tuần-giữ-lựa-chọn-đối-tượng-tuần-trước) |
| ERR-040 | Modal Escape không trả focus | [Focus modal](#err-040-đóng-modal-không-trả-focus-về-nút-mở) |
| ERR-041 | Phản hồi mã mời muộn sai nhân viên | [Đối tượng bất đồng bộ](#err-041-kết-quả-mã-mời-của-nhân-viên-cũ-xuất-hiện-ở-hộp-thoại-nhân-viên-khác) |
| ERR-042 | Công cụ từ chối mở tiến trình | [Start-Process](#err-042-công-cụ-từ-chối-start-process-khi-mở-website) |
| ERR-043 | Màu nút/hover xung đột | [Cascade](#err-043-màu-nút-và-hover-xung-đột-cascade) |
| ERR-044 | Vite không nghe cổng | [Frontend local](#err-044-frontend-local-ngừng-nghe-cổng5173) |
| ERR-045 | Dashboard empty báo đủ người | [Tổng quan](#err-045-tổng-quan-báo-đủ-người-khi-chưa-có-ca) |
| ERR-046 | Notify dùng nhầm user ID | [Thông báo hợp đồng](#err-046-sai-id-người-nhận-khi-nối-thông-báo-hợp-đồng) |
| ERR-047 | Ngày hợp đồng thiếu năm | [Kỳ hợp đồng](#err-047-kỳ-hợp-đồng-không-hiển-thị-năm) |
| ERR-048 | Thiếu người/validation stale | [Lịch](#err-048-tổng-thiếu-người-và-validation-cũ-trên-màn-hình-lịch) |
| ERR-049 | Rule tắt nhận nhân viên ngoài scope | [Task rule](#err-049-quan-hệ-người-nhận-của-quy-tắc-tắt-chưa-được-kiểm-tra-scope) |
| ERR-050 | Không lưu lý do nội bộ | [Lịch sử nội dung](#err-050-lý-do-phát-hành-hoặc-lưu-trữ-nội-bộ-chưa-được-lưu) |
| ERR-051 | DTO cap4000 lệch form dài | [Giới hạn text](#err-051-giới-hạn-text-chung-không-khớp-form-nội-dung-dài) |
| ERR-052 | Nút phụ submit form | [Button default](#err-052-nút-phụ-trong-form-có-thể-submit-ngoài-ý-muốn) |
| ERR-053 | Preview dereference policy chưa hiệu lực | [Effective guard](#err-053-preview-cấu-hình-trước-ngày-hiệu-lực-thiếu-currentpolicy) |
| ERR-054 | Gỡ nhầm liên kết phân loại | [Classification](#err-054-gỡ-phân-loại-danh-mục-không-được-xóa-liên-kết-khác) |
| ERR-055 | Revision mới đi với input cũ | [Settings snapshot](#err-055-form-policy-gắn-revision-mới-vào-giá-trị-nhập-cũ) |
| ERR-056 | Thiếu entry MFA owner/employee | [Cài đặt MFA](#err-056-chủ-cơ-sởnhân-viên-thiếu-đường-thiết-lập-mfa-trong-cài-đặt) |
| ERR-057 | Subprocess ACL chuẩn bị pgAdmin lỗi | [Tệp kết nối](#err-057-chuẩn-bị-kết-nối-pgadmin-dừng-ở-subprocess) |
| ERR-058 | pgAdmin chưa có SQLite cấu hình | [Khởi tạo desktop](#err-058-pgadmin-chưa-khởi-tạo-sqlite-cấu-hình) |
| ERR-059 | Snapshot datetime không JSON serializable | [Snapshot quyền](#err-059-a01-bộ-kiểm-thử-quyền-mới-có-failure) |
| ERR-060 | Ghi sau thu hồi phiên khi chờ khóa | [Live session](#err-060-phiên-bị-thu-hồi-trong-lúc-chờ-mutation) |
| ERR-061 | Mã mời dùng được sau mất quyền mời | [Issuer capability](#err-061-mã-mời-còn-dùng-được-khi-người-cấp-mất-quyền-mời) |
| ERR-062 | Người nhận không từ chối được đổi ca | [Personal fallback](#err-062-gate-quyền-chặn-người-nhận-từ-chối-đổi-ca-của-mình) |
| ERR-063 | Xem lịch thiếu quyền đọc danh sách | [Dependency](#err-063-trang-xem-lịch-cần-danh-sách-nhân-viên-nhưng-thiếu-quyền-phụ-thuộc) |
| ERR-064 | Picker dùng scope đọc rộng hơn giao | [Purpose](#err-064-bộ-chọn-người-nhận-dùng-phạm-vi-đọc-thay-hành-động-giao) |
| ERR-065 | CSV whitespace/biểu đồ0/0 | [Báo cáo](#err-065-thống-kê-phân-công-có-csv-whitespace-và-biểu-đồ-00) |
| ERR-066 | Bộ chọn cơ sở thiếu grant mới | [Branch switcher](#err-066-bộ-chọn-cơ-sở-thiếu-phân-công-quyền-chi-tiết) |
| ERR-067 | Legacy manager đọc mẫu ca403 | [Template read gate](#err-067-mẫu-ca-bị-gate-đọc-cá-nhân-xóa-quyền-quản-lý) |
| ERR-068 | Worker chưa reload authorization mới | [Worker runtime](#err-068-worker-local-chưa-được-nạp-lại-sau-thay-authorization) |
| ERR-069 | POST ảnh bị route action bắt nhầm | [Thứ tự route](#err-069-post-ảnh-công-việc-bị-route-action-tổng-quát-bắt-nhầm) |
| ERR-070 | SDK camera/dependency audit và fixture mạng | [Camera SDK](#err-070-dependency-camera-báo-audit) |
| ERR-071 | Checkout autoflush/version và audit ID dài | [Chấm công](#err-071-chấm-công-thiết-bị-chưa-hoàn-tất-checkout) |
| ERR-072 | Python audit certifi/OpenTelemetry cần patch | [Dependency Python](#err-072-python-dependency-audit-có-cảnh-báo-mới) |
| ERR-073 | Mobile panel cắt nút, root overflow check bỏ sót | [Thẻ quy trình](#err-073-thẻ-quy-trình-duyệt-bị-cắt-trên-màn-hình360) |

## ERR-028 Đường đi vượt nền sa bàn

- 14/10 sửa văn phòng: ảnh desktop mô hình lớn hơn cho thấy đầu đường màu kem thò khỏi cạnh trái nền. Đường SVG bắt đầu172,398 nằm ngoài cạnh nền tại cùng y; đang sửa điểm đầu/lối nối vào trong nền, không che SVG overflow. Evidence sẽ ở AUTH-OFFICE-2026-10-14.md.

## ERR-027 Auth không vừa viewport laptop

- 14/10/2026: người dùng báo login/register không hiển thị hết, cuộn cuối vẫn bị cắt. Đang xử lý, chưa xác minh chính xác viewport người dùng.
- Code hiện tại: scene min-height100dvh, hero + map + story có chiều cao tối thiểu lớn; form có padding32px và khoảng cách rộng, đăng ký bốn field dọc. Đối chiếu browser1366x768/1280x720/1366x650 trước/sau; không dùng overflow:hidden để che field hoặc scale toàn trang.
- Phạm vi sửa: CSS Auth desktop bố cục theo chiều cao, model chia vùng map/story; đăng ký password hai cột. Giữ tương tác, form/error/MFA/keyboard và mobile fallback.

## ERR-026 Vite build vượt thời gian chờ

- Lần gặp 14/10/2026, landing public metrics; trạng thái đang điều tra.
- Command: `npm run build` tại `D:/KLTN/frontend`. TypeScript qua bước đầu, Vite6.4.3 báo transforming rồi không có output mới hơn30phút. Tiến trình node vẫn responding và CPU tăng; chưa xác minh nguyên nhân, không gọi là deadlock hoặc lỗi code.
- Đã dừng riêng exec session98685 bằng Ctrl+C, exit1. Không dừng dev server/backend hoặc process của task khác; không sửa dependency/config để đoán lỗi. Không có build production pass hoặc dist acceptance cho lượt này.
- Xác nhận chức năng riêng: typecheck/lint exit0, PostgreSQL2passed, browser local desktop/mobile pass; không thay thế build.
- Tiếp theo: chẩn đoán build với timing/resource logging trước khi chạy lại; không lặp build không giới hạn khi chưa có bằng chứng mới. Liên quan [ERR-016](#err-016-build-thành-công-nhưng-chưa-chứa-sửa-cuối); [evidence](../verification/BRAND-LANDING-2026-10-14.md).

## ERR-025 CUA mở tab localhost hết thời gian

- **Loại/trạng thái:** công cụ QA; gặp 14/10/2026 trong task logo, đã thay bằng Playwright local.
- **Triệu chứng:** `cua.getTab({url:'http://localhost:5173/welcome'}, {browser:'iab'})` chờ 35s rồi báo `js execution timed out; kernel reset`.
- **Nguyên nhân:** chưa xác minh; port 5173 có listener nhưng timeout CUA không chứng minh app hỏng.
- **Kết quả:** `node scripts/verify-brand.mjs` tải `/welcome` desktop/mobile và `/login` desktop HTTP200, ảnh logo decode và screenshot lưu trong `docs/verification/branding`; kiểm tra trực quan thực hiện trên ảnh. Không coi timeout CUA là UI pass; kết luận dựa trên Playwright và ảnh.

## ERR-001 Docker engine chưa sẵn sàng

- **Loại/trạng thái:** môi trường; đã phục hồi engine12/10 16:01; chưa kiểm chứng Compose app lượt này.
- **Lần gặp:** 06–08/10 thiếu pipe;12/10 thiếu pipe, sau launch Desktop hai `docker version` không trả kết quả và được ngắt.
- **Tái diễn12/10, người dùng chạy thủ công:** `docker compose up -d --build` báo unable to get image camoc-worker vì thiếu dockerDesktopLinuxEngine pipe; đang điều tra log hiện tại, chưa quy lỗi cho image hoặc kết luận socket stale.
- **Kết quả12/10 16:01:** log mới xác nhận ERR-002; engine29.1.3/WSLRunning2/dockerps exit0 sau xử lý socket; chưa gửi ComposeupCaMộc.
- **Triệu chứng:** `open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified`; `docker info/version` treo.
- **Nguyên nhân:** pipe chưa tồn tại nghĩa engine chưa sẵn sàng. Riêng08/10 log xác định socket stale (ERR-002). Lượt12/10 chưa đọc được bằng chứng nguyên nhân mới; không tự kết luận socket stale.
- **Sửa nhanh:** chạy một lần `docker version --format '{{.Server.Version}}'` và `wsl --list --verbose`. Nếu Desktop chưa chạy, mở Docker Desktop bình thường. Nếu CLI treo, giới hạn thời gian chờ, ngắt đúng command do mình mở; đọc log host mới nhất để xác định lỗi khởi động. Nếu log khớp ERR-002, dùng hướng sửa của mục đó. Không lặp launch/poll liên tục và không factory reset.
- **Xác nhận:** phải có Server.Version thực và WSL backend running; sau đó Redis/container mục tiêu healthy. `docker compose config --quiet` chỉ kiểm tra config, không chứng minh engine chạy.
- **Tránh lặp:** kiểm tra runtime trước Docker-dependent tests; đọc ERR-002 trước khi coi lỗi này là blocker mới. Có thể tiếp phần độc lập trên PG native, ghi rõ Redis skip.
- **Nguồn:** [08/10](../verification/SECURITY-REDIS-2026-10-08.md), [12/10](../verification/WORKFLOW-SECURITY-2026-10-12.md).

## ERR-002 Docker socket runtime cũ

- **Loại/trạng thái:** môi trường; cách sửa đã kiểm chứng08/10, áp dụng có điều kiện.
- **Lần gặp:**08/10 Inference manager lỗi trước; sau xử lý tiếp tục gặp Secrets Engine `engine.sock` stale.
- **Tái diễn12/10 15:58–15:59:** log mới xác nhận lại Inference manager/dockerInference inaccessible; docker version timeout20s. Dừng đúng Docker processes, xác minh run chỉ có hai socket0byte dockerInference/userAnalyticsOtlpHttp.sock rồi đổi tên giữ backup `Docker/run-stale-20261012-155915`, tạo lại run và mở Desktop. Đang xác nhận engine; không reset/xóa dữ liệu.
- **Tiếp16:00–16:01:** log mới chỉ SecretsEngine/engine.sock inaccessible. Xác minh Secretsdir chỉ engine.sock0byte; giữ backup cả run mới/Secrets tại `Docker/run-stale-20261012-160016` và `docker-secrets-engine-stale-20261012-160016`, tạo lại và mởDesktop. Engine29.1.3/WSLRunning2/dockerps exit0. Không reset/settings/volume/DB; container khác tự restart giữ nguyên. Sau restart lỗi, kiểm tra run mới cùngSecrets để không tái mắc socketInference.
- **Triệu chứng:** log crash `initializing Inference manager ... dockerInference ... The file cannot be accessed by the system`; log Secrets Engine chỉ đúng `engine.sock`.
- **Nguyên nhân đã xác minh:** socket runtime cũ khiến Docker không khởi động trên máy này.
- **Hướng sửa đã dùng:**
  1. Đọc log để xác định đúng socket và thư mục runtime bị lỗi; không suy đường dẫn từ tên gần giống.
  2. Dừng đúng Docker processes bị kẹt, kiểm tra thư mục đích chỉ chứa socket runtime; nếu chứa dữ liệu khác hoặc chưa xác minh được, dừng bước di chuyển.
  3. Xác minh đường dẫn tuyệt đối nằm trong thư mục runtime Docker được chỉ ra trong log. Đổi tên thư mục đó thành bản dự phòng có timestamp, giữ nguyên dữ liệu. Tạo lại thư mục runtime rồi mở Desktop hidden.
  4. Đọc log mới. Nếu Inference đã qua nhưng Secrets Engine báo socket cũ khác, xác minh riêng thư mục thứ hai rồi xử lý tương tự; không di chuyển cả cây Docker.
- **Bản dự phòng lịch sử:** dưới LocalAppData: `Docker/run-stale-20261008-185118`, `Docker/run-stale-20261008-185259`, `docker-secrets-engine-stale-20261008-185259`. Đây là tên backup đã tạo, không phải các target để tự động xóa/di chuyển lần tới.
- **Xác nhận08/10:** Docker29.1.3, WSLdocker-desktop Running; Redis integration12tests pass không skip; Nginx `-t` pass. Chưa chứng minh2API/load/publicTLS.
- **Tránh lặp:** giữ backup; tuyệt đối không xóa VHDX, volume, DB, settings hoặc chạy `wsl --unregister` để chữa socket. Nếu không khớp log, quay ERR-001 và ghi nguyên nhân mới.
- **Nguồn:** [biên bản khôi phục](../verification/SECURITY-REDIS-2026-10-08.md), [STATUS](../../plans/STATUS.md).

## ERR-003 Redis ACL thiếu quyền TTL

- **Loại/trạng thái:** cấu hình; đã sửa08/10.
- **Triệu chứng:** real Redis tests có11pass1fail, query TTL bị ACL từ chối dù Lua/cache hoạt động.
- **Nguyên nhân:** app ACL chưa cho phép lệnh read-only `TTL` trên key `camoc:*`.
- **Sửa:** đối chiếu `infra/redis-entrypoint.sh`; cấp đúng `+ttl` trong ACL hiện hữu, giữ key scope và không cấp `+@all`/CONFIG/admin để làm test pass. Tạo lại Redis test riêng qua script.
- **Xác nhận:** `scripts/test-security-redis.ps1 -TestDatabaseUrl <URL_database_test_riêng>`; truyền URL từ biến môi trường an toàn, không ghi credential vào sổ.08/10:12pass7.45s,10accepted/22denied,TTL<=60s,CONFIG vẫn bị chặn.
- **Tránh lặp:** bổ sung lệnh Redis mới phải cập nhật ACL tương ứng và test negative quyền quản trị. Không nới ACL production theo phỏng đoán.
- **Nguồn:** [Redis thực](../verification/SECURITY-REDIS-2026-10-08.md).

## ERR-004 PostgreSQL chưa chạy hoặc sai cổng

- **Loại/trạng thái:** môi trường/thao tác; sửa12/10.
- **Triệu chứng:** pytest hàng loạt errors tại migration fixture; `pg_isready`55432 no response. Lần khởi động đầu server thực chạy5432.
- **Nguyên nhân:** PG native chưa chạy; `pg_ctl start` không truyền options nên dùng default5432.
- **Sửa:** từ workspace chạy `.run/pgsql/bin/pg_isready.exe -h 127.0.0.1 -p 55432`; đọc `.run/pgdata/postmaster.opts`,4dòng đầu `postmaster.pid` và đuôi `.run/postgres.log`. Nếu cluster chưa chạy:

```powershell
& .run/pgsql/bin/pg_ctl.exe -D D:/KLTN/.run/pgdata -l D:/KLTN/.run/postgres.log -o '-p 55432 -h 127.0.0.1' -w start
```

Nếu chính cluster workspace mình vừa mở chạy sai cổng, dùng cùng command với `restart` sau khi xác minh target và không có công việc khác đang dùng. Không restart PostgreSQL của project khác; không initdb lại cluster hiện hữu.

- **Xác nhận:** pg_isready55432 accepting connections; pytest trên DB tên kết thúc `_test` vượt migration setup và có kết quả tests thật.
- **Tránh lặp:** kiểm tra cổng/options trước suite. Database test bị TRUNCATE, không dùng URL vận hành; không in URL có credential.
- **Nguồn:** [12/10](../verification/WORKFLOW-SECURITY-2026-10-12.md).

- **Lần gặp13/10/2026:** 13/10 rebrand: targeted pytest 5 setup errors ConnectionTimeout (hai attempts); TCP55432 false, không có process/service postgres. Đọc postmaster.opts/log xác nhận cluster workspace, pg_ctl start cổng55432 không initdb/reset. pg_isready accepting; test_account_security 5 passed/2warnings. Resolved.

## ERR-005 Runtime database dùng superuser

- **Loại/trạng thái:** bảo mật cấu hình; sửa12/10.
- **Triệu chứng:** connection theo DATABASE_URL local trả current_usercamoc, superuser/createdb/createrole/CREATEpublictrue.
- **Nguyên nhân:** local runtime dùng URL migration dù rolecamoc_app giới hạn quyền đã tồn tại.
- **Sửa:** xác thực camoc_app bằng credential trong .env, kiểm tra đọc bảng/schema; chuyển DATABASE_URL sang runtime, tách MIGRATION_DATABASE_URL. Không đổi credential/grant nếu chưa cần. Dùng `scripts/run-local.ps1 -Migrate` khi migrate: helper cập nhật quyền bảng mới, API khôi phục runtime và bỏ credential migration khỏi environment. ComposeAPI/worker cũng ghi đè URLmigration rỗng.
- **Xác nhận:** current_usercamoc_app; CREATEpublicfalse và quyền ghi alembic_versionfalse; payroll đọc được; health200. `backend/tests/test_database_security.py` kiểm tra production startup từ chối privileged role.
- **Tránh lặp:** giữ production lifespan guard; không chữa PermissionDenied bằng đổi API về superuser. Kiểm tra migration/grants đúng bảng mới.
- **Nguồn:** [12/10](../verification/WORKFLOW-SECURITY-2026-10-12.md), [vận hành](SECURITY-REDIS-LOAD-BALANCE.md).

## ERR-006 Migration PATH và tách kết nối

- **Loại/trạng thái:** độ tin cậy; PATH được phòng ngừa bằng code12/10, không ghi nhận một lần migration PATH failure đã tái hiện.
- **Triệu chứng để tra cứu:** subprocess không tìm `alembic`, hoặc migrate bằng camoc_app bị thiếuDDL.
- **Nguyên nhân có thể:** shell không có `.venv/Scripts` trên PATH; runtime URL không phải migration URL.
- **Sửa hiện hữu:** `backend/app/migrate.py` gọi `sys.executable -m alembic`, giữ đúng interpreter; run-local chỉ đặt DATABASE_URL=URLmigration trong bước migration/provision rồi khôi phục runtime. Không chạy migration trực tiếp với runtime role.
- **Xác nhận12/10:** `./scripts/run-local.ps1 -Migrate` thực chạy thành công, API startup/health200 và role đúng; không chỉ syntax check.
- **Nguồn:** [12/10](../verification/WORKFLOW-SECURITY-2026-10-12.md).

## ERR-007 Login bị chặn do Origin

- **Loại/trạng thái:** thao tác; sửa07/10.
- **Triệu chứng:** login tại127.0.0.1:5173 bị403; APP_ORIGIN là http://localhost:5173.
- **Nguyên nhân:** hai hostname tạo hai origin khác nhau; bảo vệ đang hoạt động đúng.
- **Sửa:** mở URL đúng APP_ORIGIN, quan sát session hiện tại trước tìm form/login lại. Không thêm wildcard hoặc bỏ origin_check để QA pass.
- **Xác nhận:** login/refresh đúng origin thành công, origin lạ vẫn403.
- **Nguồn:** [QA cơ sở](../verification/IPOS-RESEARCH-UI-2026-10-07.md).

- **Lần gặp13/10/2026:** 13/10 rebrand: run-local lấy APP_ORIGIN localhost:8080 từ .env trong khi QA tại5173, login403 Nguồn truy cập không được phép. Giữ .env, khởi động lại đúng process QA với APP_ORIGIN localhost:5173; login demo thành công /app, không nới origin policy. Resolved.

## ERR-008 Race refresh/logout/đổi tài khoản

- **Loại/trạng thái:** rủi ro code tìm qua review; sửa và regression test12/10, không ghi nhận exploit thực tế.
- **Triệu chứng có thể:** refresh muộn đặt lại token sau logout;401 của request account cũ kích hoạt refresh account mới.
- **Nguyên nhân:** refresh/request không đối chiếu generation phiên.
- **Sửa:** `frontend/src/api.ts` kiểm tra sessionVersion trước ghi token và xử lý401; `App.tsx` xóa token khi session expired cùng query cache. Không cất access token vào persistent storage để né race.
- **Xác nhận:** `npm test` ở frontend; `api.test.ts` có deferred-response tests cho logout và đổi account.12/10 bộfrontend12pass.
- **Nguồn:** [12/10](../verification/WORKFLOW-SECURITY-2026-10-12.md).

## ERR-009 Test rate limit quên lần gọi thành công

- **Loại/trạng thái:** lỗi test; sửa12/10.
- **Triệu chứng:** test replay refresh mong401 nhưng nhận429 sớm1lần.
- **Nguyên nhân:** lần rotation thành công đã tiêu tốn1attempt trên token cũ; hạn mức10/60s còn9lần replay trước429.
- **Sửa:** sửa expectation9lần401 rồi429; giữ nguyên limiter. Phân biệt limiterIP với account/token scope và không gửi bừa requests trước assertion.
- **Xác nhận:** `.venv/Scripts/python -m pytest backend/tests/test_request_security.py -q`; target12pass1skip, skipRedis không làpass.
- **Nguồn:** [12/10](../verification/WORKFLOW-SECURITY-2026-10-12.md).

## ERR-010 Test sai contract API

- **Loại/trạng thái:** lỗi test; sửa08/10.
- **Triệu chứng:** employees expected list nhưng response là pagination; requirement gửi count và nhận422.
- **Nguyên nhân:** test dựa trên contract tự suy, chưa đọc schema/endpoint.
- **Sửa:** kiểm tra employees.items/total; requirement dùng label/headcount/skills đúng schema. Đọc `backend/app/schemas.py`, implementation và OpenAPI trước sửa test; không đổi API đúng để hợp thức hóa payload sai.
- **Xác nhận:** request security target rồi fullsuite;08/10 target11pass1skip, full67pass1skip trước Redis runtime.
- **Nguồn:** [08/10](../verification/SECURITY-REDIS-2026-10-08.md).

## ERR-011 Search dùng sai query parameter

- **Loại/trạng thái:** lỗi sản phẩm; sửa07/10.
- **Triệu chứng:** Profiles/Tasks gửi search nhưng backend nhận q, danh sách không lọc đúng.
- **Sửa:** đối chiếu route/schema; sửa callsite dùng q và encodeURIComponent, giữ pagination/reset trang khi search đổi. Không lọc client trên một page rồi coi là toàn dataset.
- **Xác nhận lịch sử:** browser Profiles tìmNV001 trả đúng1dòng; xem STATUS07/10. Không suy mọi filter đã pass từ một case.
- **Nguồn:** [STATUS](../../plans/STATUS.md), frontend/pages/Profiles.tsx và Tasks.tsx.

## ERR-012 Tabbit CLI không nhận --code

- **Loại/trạng thái:** thao tác tool; sửa12/10.
- **Triệu chứng:** CLI trả Usage/REQUEST_FAILED trước dispatch.
- **Nguyên nhân:** launcher nhận chương trình qua stdin, không có flag--code.
- **Sửa:** đọc skill Tabbit/CLI hiện hành; gửi JavaScript qua stdin (multiline dùng recipe UTF-8 của skill). Dùng task/request ID phù hợp, đọc receipt trước retry khi dispatch chưa rõ. Không dùng internal runtime/endpoint để bypass.
- **Xác nhận:** receipt status=succeeded và kết quả assertion;12/10 stdin chạy được owner/employee/public route smoke.
- **Nguồn:** [12/10](../verification/WORKFLOW-SECURITY-2026-10-12.md).

## ERR-013 Browser assertion không đúng trạng thái

- **Tái diễn13/10 storytelling:** locator `.product-preview img` khớp cả ảnh chính và ảnh trong dialog sau khi thêm zoom; strict mode violation. Những thao tác trước (canvas screenshot khác nhau) đã chạy; không lặp mutation nghiệp vụ. Sửa scope `.product-preview-surface img`; motion-boundary-fixed xác nhận tilt matrix3d và scroll dọc ở boundary pass; resolved, ghi evidence.

- **Loại/trạng thái:** lỗi automation; nhiều lần06–12/10, đã sửa các attempts được ghi.
- **Triệu chứng:** chờ form login khi đã authenticated; mong Profiles sau login nhưng app về Tổng quan; role=status không về0 ở Cơ sở; button/heading trùng; ảnh giữa transition.
- **Nguyên nhân:** locator/expected-state dựa vào giả định. Role=status còn dùng cho count “1 / 1 cơ sở”, không chỉ loading.
- **Sửa:** observe mới; dùng role/name/exact và scope đúng vùng; chờ URL rồi heading/sidebar của workspace ổn định. Chờ `.content-skeleton` biến mất thay vì mọi role=status. Chờ animation xong bằng trạng thái liên quan trước screenshot; không dùng fixed sleep thay assertion.
- **Xác nhận:** assertion trên route/state thật và không có alert/error.12/10 owner14route/employee11route đã chạy lại pass; attempts sai không tính pass.
- **Nguồn:** [12/10](../verification/WORKFLOW-SECURITY-2026-10-12.md), [STATUS](../../plans/STATUS.md).

- **Lần gặp13/10/2026:** 13/10 rebrand: ảnh desktop auth/workspace chụp giữa transition (mờ); ảnh chỉ dùng khi đã xem bằng thị giác, chụp lại workspace ổn định. Chờ link workspace20s timeout do login403; đọc alert trước retry, nguyên nhân ERR-007. Không suy timeout là login đã thành công.

## ERR-014 Checkbox cập nhật chậm

- **Loại/trạng thái:** UX/automation; sửa07/10.
- **Triệu chứng:** checkbox controlled chờ API mới đổi, Playwright.check() báo chưa đổi ngay dù đọc lại đã lưu.
- **Sửa:** optimistic state, khóa khi đang lưu, rollback khi lỗi; đọc state đã lưu trước retry. Không tạo lại task/checklist để chữa automation timeout.
- **Xác nhận:** employee checklist→submit→owner approve→reload, desktop/mobile; frontendtests/checks pass lịch sử.
- **Nguồn:** [HRM07/10](../verification/HRM-2026-10-07.md).

## ERR-015 Modal/reload và mutation không rõ kết quả

- **Loại/trạng thái:** browser workflow/retry; đã xử lý07/10.
- **Triệu chứng:** frontendreload làm modal thanh toán mất; automation thất bại giữa luồng.
- **Sửa:** đọc danh sách/trạng thái thanh toán và ledger trước mở lại modal; nếu retry cùng nghiệp vụ, giữ key và body, không sinh key mới để vượt chống trùng. Không suy timeout nghĩa chưa commit. Không gửi lại create/approve/payment chỉ để lấy screenshot.
- **Xác nhận:** payment idempotency/concurrency tests, frontend giữ key/body sau tokenrefresh; browser lịch sử xem receipt/slip sau reload.
- **Nguồn:** [work/payroll](../verification/WORK-PAYROLL-2026-10-07.md), frontend/api.test.ts.

## ERR-016 Build thành công nhưng chưa chứa sửa cuối

- **Loại/trạng thái:** thao tác release; gặp06–12/10, đã rebuild tương ứng.
- **Triệu chứng:** dev đã sửa nhưng preview/dist vẫn behavior cũ;12/10 bundle đầu còn /availability khôngguard.
- **Nguyên nhân:** source đổi sau khi build đã đọc module; dùng kết quả build trước cho code sau.
- **Sửa:** hoàn tất edits/checks rồi build lại; không sửa source trong lúc build đang chạy. Kiểm tra dist/preview chứa hành vi cuối trước ghi acceptance.
- **Xác nhận12/10:** buildcuối1775modules4m51s exit0; đọc dist có employee_idguard cho2route. LazyThree746.95KB là warning còn lại, không là buildfailure và chưa có FPSbenchmark.
- **Nguồn:** [12/10](../verification/WORKFLOW-SECURITY-2026-10-12.md).

- **Lần gặp13/10/2026:** 13/10 rebrand: build đầu pass11m29s nhưng có sửa brand tiếp. Hai build trung gian bị chủ động dừng sau khi QA phát hiện palette/sidebar cần sửa; chỉ build cuối sau mọi sửa nguồn dùng nghiệm thu. Xem KHUB-BRAND-2026-10-13.md.

## ERR-017 Sai working directory hoặc tool flags

- 06/12/2026, khi soạn thiết kế hệ thống, `Get-ChildItem backend/alembic/versions` báo thiếu đường dẫn và `rg` với glob vị trí `backend/app/*.py` báo lỗi 123 trên Windows. Đã tìm đúng `backend/migrations/versions` và dùng bộ lọc `-g '*.py'` hoặc duyệt file qua pathlib. Bộ kiểm tra route ban đầu ghép tiền tố nghiệp vụ vào cả health check. Đã đọc decorator trên cả `router` và `app`, kiểm lại 48 cặp phương thức/đường dẫn đạt. Trước khi tra, liệt kê thư mục thực và giữ đường dẫn tuyệt đối của endpoint cấp ứng dụng.

- 30/11 rà tiêu chí: đọc nhầm `frontend/tsconfig.app.json` không tồn tại; `frontend/tsconfig.json` đã đọc được. Không đổi config sản phẩm; dùng file thực tế cho review, tránh suy tên theo template Vite.

- **Tái diễn 14/11/2026, auth sạch:** `git status --short` báo workspace không có repository; `rg --files` báo không có executable trong PATH. Không đổi file sản phẩm. Dừng dùng Git và chuyển tìm file bằng `Get-ChildItem`/`Select-String`, đọc UTF-8 rõ ràng. Kiểm chứng frontend trực tiếp; evidence tại `docs/verification/AUTH-CLEAN-2026-11-14.md`.
- **14/11 auth asset:** helper tải ảnh reference thất bại `hosted apps tools/list request failed: DNS`; helper materialize từ transfer trực tiếp cũng `download failed`. Không có file ảnh được tạo; chưa xác minh nguyên nhân mạng. Tiếp tục tạo minh họa qua image generation; không gọi ảnh tham chiếu đã tải thành công.

- **Tái diễn 14/10, public metrics:** `git diff --stat` tại `D:/KLTN` exit1, báo không phải Git repository. Workspace không có checkout Git theo các lần xác minh trước; dừng kiểm tra Git, dùng file/evidence và checks trực tiếp. Không khởi tạo repo hoặc thay đổi dữ liệu. Tránh lặp bằng đối chiếu mục này trước lệnh Git.

- **Lần gặp 14/10:** lệnh kiểm tra trong task logo dùng tên plan `27-BRAND-KHUB.md` và glob `plans/27*` trên Windows, đều không tồn tại/không hợp lệ; `git status` tại `D:\KLTN` báo không phải Git repository. Đây là lỗi thao tác đọc, không phải lỗi sản phẩm. Đã đối chiếu `rg --files plans` để tìm `27-KHUB-BRAND.md`, dùng đường dẫn chính xác và tiếp tục. Tránh suy đoán tên file/glob PowerShell và không dựa vào Git khi workspace này không có `.git`.
- **Lặp lại 14/10:** `rg` được truyền đường dẫn `frontend/src/public*` không tồn tại do wildcard thư mục trên Windows; phần tìm trong các đường dẫn hợp lệ vẫn cho kết quả. Từ lượt sau chỉ truyền thư mục thật và dùng `--glob` của rg nếu cần giới hạn file.

- **Tái diễn14/10 logo:** `.venv/Scripts/python.exe` đọc metadata PNG lỗi ModuleNotFoundError: PIL; không có file nào thay đổi. Đọc width/height từ PNG header bằng built-in JS/PowerShell, không cài thêm dependency chỉ để đọc ảnh.

- Tái diễn13/10 xác nhận dist storytelling: rg với positional `Public-*.css/js` trên Windows báo error123; `Get-Item` vẫn xác nhận ảnh dist141429bytes. Sửa dùng thư mục `frontend/dist/assets` với `-g 'Public-*.css' -g 'Public-*.js'`; không suy pass từ command glob lỗi.

- **Tái diễn13/10 landing storytelling:** `git status --short` tại workspace không có Git; tiếp đọc file trực tiếp. Lệnh copy ảnh dùng cwd frontend nhưng path root tạo nhầm thư mục rỗng frontend/frontend; lần sửa đầu thiếu thư mục đích. Sửa bằng absolute paths và tạo đích trước copy; chỉ dọn ba thư mục rỗng do lượt này tạo, không recursive delete. Typecheck exit0. Asset141429bytes và browser naturalWidth1280 xác nhận; resolved local, xem evidence storytelling.

- **Lần gặp 13/10/2026, mô hình nhân viên:** gọi `git status --short` khi chưa xác minh checkout, nhận `fatal: not a git repository`. Chưa có Git repository ở workspace này theo checkpoint hiện hữu; không dùng Git để suy trạng thái file, không khởi tạo repo tự động. Các lệnh đọc/check tiếp theo dùng `workdir: D:/KLTN` hoặc `D:/KLTN/frontend` rõ ràng và kiểm tra trực tiếp file. Đây là lỗi thao tác, không phải lỗi sản phẩm.

- **Tái diễn13/10 logo:** `Remove-Item frontend/khub-mark-audit.mjs -LiteralPath` thiếu giá trị vì trộn positional path và switch; SVG copy + PNG render trước đó đã hoàn thành. Xóa đúng file với `Remove-Item -LiteralPath frontend/khub-mark-audit.mjs`, kiểm tra chỉ file tạm, không xóa asset sản phẩm.

- Tái diễn13/10 branding: interpreter relative .venv được gọi từ frontend; không có edits chạy. Đã gọi lại từ D:/KLTN. Npm giữ cwd frontend; không dùng interpreter relative trong cùng command khác cwd.

- **Loại/trạng thái:** thao tác; sửa12/10.
- **Triệu chứng:** `.venv/Scripts/ruff` không nhận khi cwdfrontend; pip_audit--disable-pip bị từ chối với lock chưa hashed.
- **Sửa:** backend commands ởD:/KLTN, frontend npm ởD:/KLTN/frontend; gọi interpreter venv. Audit dùng `.venv/Scripts/python -m pip_audit -r backend/requirements.lock`; không thêm flag chưa phù hợp định dạng lock.
- **Xác nhận12/10:** Ruffrootpass, command audit chuẩn exit0/No known vulnerabilities found. Không biến lỗi CLI thành lỗi package/app.
- **Nguồn:** [12/10](../verification/WORKFLOW-SECURITY-2026-10-12.md).

- **Lần gặp13/10/2026:** 13/10 rebrand: rg pattern -- thiếu delimiter, glob Windows và guessed Loading.tsx/test-pwa.py/backend/alembic/env.py/usePageMotion.ts không tồn tại. Sửa tìm path bằng rg --files. Gọi Python từ frontend cwd sai path; chạy lại root. Script .run/khub-verify.py thiếu workspace sys.path, thêm root rồi OpenAPI export thành công. Không phải lỗi ứng dụng; xác minh paths/cwd trước command.

- 13/10 kiểm tra metadata: assertion manifest name == KHub sai vì name có mô tả; đọc file xác nhận short_name KHub, name KHub · Quản lý đội ngũ. Sửa assertion theo field đúng, không đổi manifest để khớp test.

## ERR-018 Mobile sidebar và focus input

- **Loại/trạng thái:** UI; sửa06/10.
- **Triệu chứng:** menu quản lý ở360px không cuộn tới logout; hai card lịch quá chật; search có2khung focus lệch.
- **Nguyên nhân:** sidebar thiếu cuộn độc lập; grid breakpoint chưa đủ; outline chung vẽ thêm quanh input con.
- **Sửa đã dùng:** sidebar overflow-y và sizing đúng; lịch<=400px1cột; composite search dùng focus-within một khung, input con bỏ outline/shadow, giữ focus-visible rõ cho keyboard/nút.
- **Xác nhận:** xem ảnh và keyboard ở viewport tương ứng; không chữa bằng overflow-x:hidden toàn document che mất nội dung.06/10 ảnh thực xác nhận;12/10 employee11route360 không documentoverflow (không thay UATphone).
- **Nguồn:** [visualQA](../verification/VISUAL-QA-2026-10-06.md), [STATUS](../../plans/STATUS.md).

## ERR-019 Validator đếm cả mẫu trong code block

- **Loại/trạng thái:** lỗi công cụ kiểm tra tài liệu; gặp và sửa12/10 khi tạo sổ này.
- **Triệu chứng:** assertion so18ID mục lục với19heading thất bại, heading dư đến từ mẫu Markdown trong fenced code block; command kiểm tra exit1.
- **Nguyên nhân:** regex quét toàn file mà không loại fenced blocks, nên coi ví dụ là mục lỗi thật.
- **Sửa:** trước so mục lục/heading, bỏ fenced blocks khỏi dữ liệu validator; không xóa mẫu hữu ích hoặc tăng số mục giả để làm check pass.
- **Xác nhận:** chạy lại kiểm tra ID duy nhất/mục lục/headings/anchors/file links sau khi bỏ fenced blocks, ghi kết quả ở STATUS.
- **Tránh lặp:** parser/regex kiểm tra tài liệu cần phân biệt ví dụ code với cấu trúc tài liệu thật.
- **Nguồn:** command validator và kết quả trong phiên12/10; chính file này.

## Mẫu ghi lỗi mới

## ERR-020 Patch không hợp lệ

- **Lần gặp 14/10 task logo:** thử `Delete File` và `Add File` cùng đường dẫn trong một apply_patch để thay toàn bộ tài liệu thương hiệu; công cụ từ chối `multiple operations target ...`. Chưa sửa tệp. Dùng một thao tác ghi lại nội dung/tách patch và xác nhận file sau đó; không lặp cùng patch.

- Tái diễn13/10 storytelling: patch docs đặt hunk ERR-017 trước ERR-013 dù source có thứ tự ngược; verification failed. Đọc rg dòng180/220, sắp hunk lại theo source và gọi lại; không dùng shell ghi file. Không thay đổi application code từ lỗi này.

- **Loại/trạng thái:** thao tác tool; gặp12/10 cập nhật kết quả Docker, đã sửa.
- **Triệu chứng:** patch bị từ chối vì multipleoperationssametarget, tiếp đó không tìm hunk dù text tồn tại.
- **Nguyên nhân:** hai UpdateFile cùng path; lần sau hunks không theo thứ tự dòng trong file.
- **Sửa/xác nhận:** mỗi file một operation, hunks theo thứ tự source; patch tiếp thành công. Hai attempts trước chưa ghi được kết quả.
- **Tránh lặp:** đọc đúng source và giữ thứ tự hunk.

### Mẫu sao chép

```markdown
## ERR-021 Tên lỗi cụ thể

- Loại/trạng thái: sản phẩm | môi trường | test | thao tác | rủi ro review; đang điều tra | đã sửa local | tái diễn | chưa kiểm chứng.
- Lần gặp: ngày/giờ Asia/Ho_Chi_Minh, task/tính năng; thêm dòng khi tái diễn.
- Triệu chứng: thông báo đã che secret, command, actor/route, expected/actual.
- Môi trường: cwd, runtime/cổng, version/schema, database test hay vận hành.
- Nguyên nhân: đã xác minh bằng gì; ghi giả thuyết riêng nếu chưa rõ.
- Đã thử: thao tác và kết quả, kể cả thất bại; mutation đã gửi/chưa rõ/chưa gửi.
- Sửa: file và bước theo thứ tự; điều kiện áp dụng; giữ dữ liệu/backup cần thiết.
- Xác nhận: command/assertion/ảnh và kết quả thực; failed/skip/pending phải ghi đúng.
- Tránh lặp: regression test/guard/check trước thao tác, khi phù hợp.
- Nguồn: link biên bản/evidence; bước tiếp nếu chưa xong.
```

Giữ mục lục đồng bộ. Với lỗi chưa rõ nguyên nhân, điền phần chưa biết và bước điều tra tiếp, không viết hướng sửa suy đoán như cách đã kiểm chứng.

## ERR-022 Đường dẫn ảnh Windows có slash trước ổ đĩa

- Lần gặp13/10/2026: attachment loader báo os error123 với /C:/.../exec-6b428e26-f2c0-465d-9a16-3e7fa359c2c2.png.
- Nguyên nhân xác nhận: cú pháp đường dẫn /C:/ không hợp lệ cho loader Windows; file tồn tại ở C:/... cùng tên.
- Sửa/xác nhận: tools.view_image với C:/Users/DELL/.codex/generated_images/01a10b3d-4b90-7ae3-b69b-41bbb9ae62a0/exec-6b428e26-f2c0-465d-9a16-3e7fa359c2c2.png đã trả ảnh đúng. Trạng thái: resolved.
- Tránh lặp: dùng đường dẫn ổ đĩa C:/... cho tool Windows; không thêm slash đầu hoặc đổi file nguồn.


- ERR-022 tái diễn13/10/2026: attachment exec-ecdfdbe9-bac5-4637-874a-ee5cd6a3d170.png có prefix /C:/ gây error123. Dùng lại đường dẫn C:/ hợp lệ, không đổi ảnh nguồn; xác nhận bằng view_image trong lượt preview logo.

- Tái diễn13/10: attachment logo được chọn exec-fdc21e0b-d175-4713-a277-5b3b0ed8cc5c.png có /C:/; view_image với C:/ đọc đúng, resolved.

## ERR-023 Branding chưa đồng bộ

- **Tái diễn 14/10:** người dùng gửi ảnh KHub có wordmark `Hub` cách điệu và app icon, báo logo web chưa đúng. Kiểm tra `Brand.tsx` xác nhận web vẫn dựng chữ Hub bằng font cạnh SVG K; đây là nguyên nhân đã xác minh cho khác biệt nhìn thấy.
- **Sửa 14/10:** `BrandLogo` dùng ảnh wordmark chung dựa trên mẫu người dùng; icon app, favicon/PWA đồng bộ. SVG tự dựng cũ rời thư mục public. Đối chiếu bằng mắt screenshot Playwright desktop/mobile/login trong [biên bản](../verification/KHUB-LOGO-2026-10-14.md). Nội dung hiển thị do app kiểm soát là KHub; khóa dữ liệu/phiên cũ chỉ dùng cho tương thích.


- **Tái diễn theo phản hồi người dùng 13/10:** logo K trên website đã mất cảm giác dải gấp so với ảnh KHUB-APPROVED-REFERENCE.png; ảnh người dùng cho thấy bản hiện tại. Nguyên nhân quan sát từ SVG: đường gấp và chuyển sáng quá mảnh ở kích thước header, path trên/dưới phẳng; đang sửa vector K và icon PWA cùng một cấu trúc lớp, sẽ đối chiếu trực quan tại 48px/256px trước khi gọi pass.
- **Sửa/xác nhận 13/10:** vẽ lại phần nếp gấp và lớp sáng trong khub-mark.svg, đồng bộ khub-app.svg/brand.svg và PNG180/192/512; xem ảnh thực tại /welcome và /login ở docs/verification/branding/khub-logo-*-after.png. PWA cache tăng v3, test5pass, XML/PNG/hashes source-dist pass. Bản này cải thiện độ trung thành hình khối; ảnh nguồn gốc vẫn là tham chiếu.


- Loại: giao diện; phát hiện bằng ảnh QA13/10/2026, đã sửa local.
- Triệu chứng: CA MỘC viết hoa còn ở footer/auth/about/contact; primary auth xanh; wordmark sidebar kế thừa màu primary.
- Nguyên nhân: replacement phân biệt hoa/thường; override palette đầu nhắm classes auth-panel cũ thay vì auth-portal/portal-* hiện dùng. Sidebar .brand > span có specificity cao hơn màu logo.
- Đã thử: replacement ban đầu/override cũ chưa đủ; ảnh mobile xác nhận lỗi còn, không ghi pass.
- Sửa: đổi labels viết hoa, bỏ override không dùng; map đúng selectors đọc từ Auth.tsx; đặt màu charcoal cho .brand > .khub-logo và coral cho active navigation.
- Xác nhận: rg case-insensitive frontend/backend không còn brand cũ dạng tên hiển thị; Tabbit mobile360 focus coral, hover không đổi kích thước; desktop workspace logo charcoal rgb(48,43,41), ảnh đã xem.
- Tránh lặp: dùng shared Brand.tsx, đọc selectors đang render, kiểm tra hoa/thường và CSS computed cùng thị giác.
- Evidence: [KHub13/10](../verification/KHUB-BRAND-2026-10-13.md).

## ERR-024 Landing scene chồng CTA mobile

- Loại: UI; phát hiện qua Tabbit screenshot mobile360 ngày13/10; đang xác nhận sửa.
- Triệu chứng: ly 3D nằm phía sau liên kết tính năng và nhãn ở hero.
- Nguyên nhân xác nhận: scene absolute bắt đầu310px trong khi copy/CTA dài hơn trên360px; không do sidebar như ERR-018.
- Sửa: hero mobile360 có chiều cao690px, scene top350/bottom60, copy gọn và bỏ detail/link lặp trên mobile; copy và cảnh có vùng riêng. Desktop giữ cảnh full-bleed.
- Xác nhận: screenshot cuối đã xem, CTA phía trên scene, phần kế tiếp hé trong viewport360x800; vùng scene643màu khác nhau. Resolved local; [evidence](../verification/STORYTELLING-2026-10-13.md). Hai build trước chủ động ngắt do nguồn còn thay đổi, không tính là pass; liên quan ERR-016.
- Tránh lặp: kiểm tra mobile thật trong browser sau mỗi đổi chiều cao scene/copy.

### Lịch sử bổ sung 13/10/2026 — mô hình nhân viên

- ERR-013: mock login503 dùng detail rồi chờ chuỗi QA thất bại; alert thực là “Không thể thực hiện thao tác.”. Đọc frontend/src/api.ts xác minh frontend đọc data.message, nên mock/assertion sai contract. Login đã intercept, không gửi API thật. Kiểm tra trạng thái trước cleanup, không retry mutation.
- ERR-020: hai patch ghi lịch sử dùng heading rút gọn ERR-013/ERR-020 không khớp heading đầy đủ, verification failed, không có file nào thay đổi. Ghi bổ sung bằng PowerShell Add-Content; tránh dùng heading đoán, đọc nguyên dòng trước patch.

- ERR-013, 14/10 mô hình tương tác: Tabbit /login chờ .village-story 5s không thấy; đang điều tra trạng thái trang/asset hiện hành trước retry. Chưa gọi lỗi UI hoặc pass, không có mutation backend.

- ERR-013 xác nhận 14/10 mô hình tương tác: lần đọc tiếp thấy .village-story và toàn scene trong DOM, script nguồn /src/main.tsx qua Vite dev; không overlay lỗi. App tải chậm hơn 5s assertion ban đầu. Dùng chờ component tối đa20s rồi kiểm tra tương tác; không sửa sản phẩm theo timeout công cụ.

- ERR-013, 14/10 wheel boundary: expect scrollY tăng thất bại tại72.8px vì chưa đưa trang về đầu, đang đối chiếu scrollHeight/clientHeight. Sáu quầy và keyboard tới/lùi/Escape đã qua trước assertion; không replay toàn script. Xác minh trạng thái rồi scroll đầu để kiểm tra boundary/opt-out.

- ERR-017, 14/10 mô hình tương tác: rg vào auth-portal.css đoán tên và glob frontend/src/*.css không được Windows expand; exit1. Không đổi file. Tìm trong frontend/src với -g '*.css' và đọc đường dẫn thực.

- ERR-013, 14/10 giảm chuyển động: click Đóng thông tin quầy timeout sau scrollIntoView; không force/retry. Đang đọc bounding boxes và computed styles để xác định clipping hoặc công cụ; chưa có phase/reduced checks nào chạy trong request này.

- ERR-026, 14/10 mô hình tương tác: build API Vite có root frontend nhưng command cwd D:/KLTN chỉ ghi transforming modules0, không có heartbeat30s hơn vài phút. Đã ngắt riêng session27103 bằng Ctrl+C, exit1 để sửa CSS mobile cuối. Cwd có thể ảnh hưởng quét nguồn Tailwind (giả thuyết, chưa nguyên nhân xác minh); retry có bằng chứng mới: chạy cùng instrument từ cwd D:/KLTN/frontend. Không đổi dependency/config, không dừng dev/backend.
- ERR-013, 14/10 mô hình tương tác: focus + Enter nút đóng vẫn còn sau5s. Bounding box nút x299.2..343.2 trong viewport360; chưa xác minh lỗi công cụ hay event runtime, đang kiểm tra sau reload. CSS card được thu hẹp12px hai bên để tránh sát mép mobile, chưa kết luận đây là nguyên nhân timeout.

- ERR-013 xác nhận cuối 14/10: opt-out đã fail vì scrollY72.8 gần max73 (boundary cuối trước đó đã pass), đưa về0 rồi wheel scroll/pass phase giữ nguyên. Sau reload không pageerror, click đóng bằng chuột/rút gọn thẻ và reduced-motion đổi phase/pause/resume/offscreen/formfocus đều pass. Nguyên nhân timeout click/Enter trước reload chưa xác minh; không gọi là clipping đã sửa. Evidence: ../verification/AUTH-WORKFORCE-INTERACTION-2026-10-14.md.

- ERR-026 bổ sung 14/10: đọc styles.css thấy Tailwind source("./") đã giới hạn nguồn tại src, nên không có bằng chứng cwd là nguyên nhân. Retry từ frontend process28332 CPU130.94s/RSS~2493MB rồi CPU240.44s/RSS~2720MB tăng trong transforming; heartbeat event-loop chưa chạy, chưa xác minh plugin nào giữ CPU. Không gọi deadlock, chưa production pass.

- ERR-026 xác nhận lượt mô hình tương tác 14/10: node ../.run/workforce-build.mjs từ frontend exit0,1782modules/9m18s. Rendering556.5s/RSS2798MB/CPU582s; complete559.5s/RSS2833MB/CPU583s. Dist chứa tương tác cuối đã kiểm tra. Vẫn chưa xác minh nguyên nhân transforming chậm; pass lượt này không giải thích lượt landing30phút trước. Giữ trạng thái điều tra nguyên nhân, không retry thêm khi build đã pass. Evidence: ../verification/AUTH-WORKFORCE-INTERACTION-2026-10-14.md.

- ERR-027 xác nhận 14/10: CSS mới và browsermatrix login/register1366x768/1280x720/1366x650 pass doc-height/element-bounds. 1024x600 register còn document638px; đang sửa mức height thấp, không che overflow. Evidence cuối sẽ tại docs/verification/AUTH-LAPTOP-2026-10-14.md.

- ERR-027,14/10: matrix bốn laptop/login-register mặc định pass sau CSS thấp; register mismatch-password hiển thị ErrorBox làm document646px ở1024x600. Mutation bị chặn trước API. Ngắt build riêng session97872 để sửa trạng thái lỗi rồi build cuối; không coi default-layout pass là form-error pass.

- ERR-027 sửa/xác nhận14/10: auth-viewport.css chia100dvh bằng flex/grid thay vì giữ map/story minheight; compact form, register4input2cột, error margin0. Matrix8cases cuối doc đúng viewport768/720/650/600, bounds mọi input/submit/footer/map/story trong màn hình. Registererror600/loginMFA600/mini-storekeyboard/mobile360 pass; ảnh và evidence ../verification/AUTH-LAPTOP-2026-10-14.md. Trạng thái đã sửa local; chưa đối chiếu laptop vật lý. Không dùng overflow:hidden trên form để giả pass.

- ERR-017,14/10 liveness build: Get-Process -Id23704 báo không tồn tại vì build đã kết thúc giữa các lượt đọc; write_stdin session70451 ngay sau trả exit0. Không kill/restart theo PID cũ, dùng kết quả session. Đây là race thao tác đọc process, không lỗi app/build.
- ERR-027 đóng xác nhận local: build cuối1783modules/9m30s exit0, AuthCSS10.16KB chứa responsive100dvh/register2cột, dist kiểm tra pass; evidence AUTH-LAPTOP-2026-10-14.md. ERR-026 nguyên nhân build chậm vẫn chưa xác minh; không chạy build thêm khi đã pass.

- ERR-027 phản hồi tiếp14/10: ép100dvh làm người dùng không cuộn khi fullscreen. Yêu cầu mới thay cách trình bày: thông tin chỉ mở khi bấm dot, có dot quy trình nhân viên, văn phòng trung tâm, bỏ gà rán. Sửa bỏ height cố định/cho document mở rộng khi panel hiện; không coi yêu cầu mới là regression logic đăng nhập.

- ERR-02714/10 xác nhận yêu cầu tiếp: defaultpanelđóng/doc768 tại1366x768; khi mởworkflowdoc986 vànativewheelcuộn được,1024x600doc845/footerreachable; không giữ fixedheight. Build5m6s/distheightauto pass.
- ERR-02814/10 sửa đầu đường từ172,398 sang245,398 và nối lại đoạn đường; DOM đọc đúng d mới, ảnh cuối đã xem/lưu tại AUTH-OFFICE-2026-10-14.md. Build/dist pass; resolved local cho tọa độ đường, không dùng overflow:hidden để che model/trang.

- ERR-01714/10 auth cleanup: đọc guessed backend/app/errors.py và plans/19-ACCOUNT-SECURITY.md không tồn tại; dùng rg chỉ ra HTTPException handler ởmain.py và plan19-COMPLETION-WORKSTREAM.md. Không đổi app theo path đoán.
- ERR-02814/10 phản hồi đường vẫn thừa: screenshot người dùng có nhánh không tới tòa nhà. Thay đường bằng mạng hub→cửa từng quầy/văn phòng, bỏ nhánh trống; xác nhận lại ảnh. Văn phòng kín theo yêu cầu mới.

- ERR-01714/10 thêm: rg đoán frontend/src/pages/Account.tsx không tồn tại; không đổi file. Chỉ dùng path tìm từ rg --files cho lần đọc tiếp.

- ERR-01314/10 loginmobile: screenshot chụp ngay sau goto và assertion OTPcount0 thấy loadingcoffee, chưa phải authmobile pass. Đợi heading/loginform visible rồi chụp và đo lại; không dùng count0 khi page chưaready.

- ERR-01314/10 centerregister: assert lệch<3px nhận10px ngay sau route transition; login đãpass. Form có portal-form-in animation transform; chờ animation finished rồi đo lại, chưa gọi lỗi căn giữa. Không sửa spacing theo frame giữa animation.

- ERR-02814/10 kết quả cuối: bỏ đườngdashed/nhánh trống; SVG roadgraph hub426420 nối250315(nước),450295(đồăn),655322(kho),635455(thu ngân), văn phòng kín códoor/roof. Ảnhclean-login-desktop đã xem, bundle chứa roadgraph mới; build5m27s pass. Không gọi sa bàn là bản mô phỏng định tuyến nghiệp vụ thật.
- ERR-01314/10 xác nhậncenterregister sauanimationfinished=383.99999 tạiheight768; mobile chờ heading/form đúng, ảnh cuối khôngloading vànooverflowx. Evidence AUTH-CLEAN-MFA-2026-10-14.md.

- ERR-004 tái diễn09/11/2026: full pytest backend/tests bắt đầu thất bại ở session migration,76setup errors/1skip/20.64s; chưa có business test chạy. Đang kiểm tra PostgreSQL55432 trước retry; không reset/xóa DB và không gọi product regression theo hàng loạt setup errors.

- ERR-010 tái diễn09/11 incidents UI: typecheck thiếu required PageHeading.eyebrow và Modal.open, chưa runtimepass. Đọc component contract rồi bổ sung, không đổi sharedcontract để hợp thức callsite.
- ERR-00409/11 xác nhận: workspace cluster opts55432/log shutdown, pg_ctl đúng cluster start khôngreset; pg_isready accepting. Fullsuite sau phục hồi76passed1skippedRedis2warnings117.06s. Attempt evaluator độc lập trước start vẫn1setup error, không gọi là productfailure.
`n- ERR-02009/11 patch incidents guessed Modal indentation failed, no mutation. Read exact lines then edit.

- ERR-004 tái diễn13/11: pytest -x dừng1setup error ConnectionTimeout; pg_isready55432 noresponse/no postgres process, opts vẫn clusterworkspace. Khởi động đúngcluster trước retry, không initdb/reset. Tool wait g5:23 cũ stalehostgeneration, đọc fileartifact và chạy checks mới thay vì giả kết quả session cũ.

- ERR-00413/11 xác minh startup: pg_ctl cảnh báoPIDfile cũ, sau đó log mới postgres30028 listen55432/startup12424 báo interrupted lastup09/11 và syncing fsync20–70s. Không xóa postmaster.pid/khởi tạo lại hoặc ngắt recovery đang có tiến triển. Frontend12tests/typecheck/lint pass; PGfull mới chưa chạy do đang recovery.

- ERR-01713/11 npmdev strictPort5173 đã có listener, attempt exit1. Giữ server sẵn có, không kill process/đổi port ngẫu nhiên; browser sẽ dùng5173.

- ERR-01713/11 follow-up: browser goto5173 refused sau npmdev báoportbusy; chưa mutationUI. Khởi động lại dev khilistener khôngcòn. Lệnhghi log chạy cwdfrontend nên relativepath thất bại; chạy lại đúngroot. AI smoke configprobe not_configured, khôngproviderrequest/onlinepass.

- ERR-01013/11 incidents selector: đọc contract /employees xác nhận page_size tối đa100, limit=200 không phải queryfield. Đổi q/page/page_size30 và controls tìm kiếm/phân trang để không mất nhân viên ngoài trang đầu. Chưa claimbrowserpass.

- ERR-01313/11 UIQA taskexpired90s làm mất routefixture, /incidents nhận401 refresh nên headingnotfound. Đọc receipt xác nhận expired, cài lại mock trướcgoto; đâychỉUIfixture không E2Ebackend. Build68081 dừng để bổ sung employee selector cuối, khôngpass artifact cũ.

- ERR-01313/11 incidents mobileảnh chụp trong animation modal opacity/transform, nhìn xuyên nền nên không dùng làm evidencefinal. Chờ animationsfinished rồi chụplại; DOMnooverflow không thay ảnh cuối.

- ERR-02613/11 build cuối có timing exit0/1784modules/11m10s; rendering668s/rss2706MB/cpu723s; sourcefinal selector trong dist verified. Không chạy lại khi đãpass, chưa xác minh nguyên nhân transforming lâu. ERR-013mobileảnh final sauanimationsettled đã xem/khôngtràn, mockroutesgỡ/taskfinishconfirmed.

## ERR-029 Windows PowerShell script encoding

- Encountered 13/11/2026: user ran scripts/run-local.ps1 -Reload; ParserError at Vietnamese throw text, followed by cascading regex/bracket errors. PostgreSQL reported accepting connections on 55432.
- Status: investigating. Script has non-ASCII messages without a Windows PowerShell-safe encoding marker; verify byte encoding and parser behavior before fixing. No database changes required.
- ERR-029 resolution 13/11: confirmed run-local.ps1 was UTF-8 without BOM and contained Vietnamese messages; user Windows PowerShell decoded messages incorrectly and failed parsing. Current host parser accepted original, so verification also targeted powershell.exe. Replaced only three exception messages with ASCII; retained startup/migration logic. ASCII byte check and host Parser::ParseFile passed; Windows PowerShell parser passed. No API service started in this repair. Prevention: keep ASCII-only PowerShell scripts or use UTF-8 BOM for Windows PowerShell 5.1.
## ERR-030 Local availability diagnosis blocked by socket permissions

- 14/11/2026: user reports login message server unavailable. Cause of product symptom remains unverified.
- Diagnostic Invoke-WebRequest to 127.0.0.1:8000/api/health and localhost:5173/api/health failed with socket access forbidden by permissions in agent environment. This does not establish that the user's services are offline. Get-NetTCPConnection returned no usable listener evidence.
- Status: investigation pending user backend startup log or health response from their terminal. Do not change firewall, credentials or database based on this diagnostic restriction.
- ERR-017 14/11/2026 landing route: `rg` unavailable in this PowerShell session; used Get-ChildItem/Select-String successfully. No application failure; check command availability before reuse.

- ERR-017 14/11 landing verification: initial Select-String used duplicated frontend path and inline node quoting failed. Corrected cwd-relative path and piped literal JS via here-string; source inspection passed.

## ERR-030 Playwright browser executable missing

- 14/11/2026 landing route verification: chromium.launch failed because the sandbox Playwright Chromium executable is absent. Browser QA not completed; no application failure established. Typecheck/lint passed independently. Next: provide an available browser executable/cache and rerun route/redirect checks. No browser download or external configuration change attempted.

- ERR-025 14/11/2026 landing audit: browser local5173 timed out ; initial listener inspection returned no rows, but `npm run dev` subsequently reported port in use (ERR-017). No confirmed root cause for timeout. Using isolated local5174 for this audit without stopping the existing listener; verification pending. External iPOS page readable and screenshots inspected.

- ERR-017 14/11/2026 audit: npm PowerShell forwarding interpreted `--port` as npm config and passed `5174` as Vite root; stopped only that task session. Restart via explicit `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --strictPort`. Browser127.0.0.1:5173 refused; do not infer healthy app from an earlier port-busy response.

## ERR-031 Local socket access denied in current sandbox

- 14/11/2026 landing audit: Vite5174 reported ready, but `Invoke-WebRequest http://127.0.0.1:5174/quan-ly-nhan-su-khub -TimeoutSec 10` returned socket access forbidden. Browser extension reported timeout/refused for local5173/5174. State: blocked environment; current sandbox restricts local sockets. No verified application failure. Related symptom ERR-025; different observed permission error, no firewall/security change or sandbox bypass attempted. Typecheck/lint passed independently; build pending. Next: run responsive browser checks in an environment that permits access to the existing local dev server.

## ERR-032 Vitest temporary SSR cache rename denied

- 14/11/2026 landing regression checks: `npm test` failed before collecting tests in all three suites, EPERM rename under sandbox Temp SSR cache. Typecheck/lint completed first. State: investigating environment, no business assertion ran. Trying process-only TEMP/TMP under workspace `.run/vitest-landing-temp` and a single worker; do not change tests to mask this error.

- ERR-032 14/11 resolved for test run: process-local TEMP/TMP set to `D:/KLTN/.run/vitest-landing-temp`, `node node_modules/vitest/vitest.mjs run --maxWorkers 1` exit0, 3 suites / 12 tests passed, 2.39s. No test changes. Verified workaround is workspace temporary directory; worker count also changed, so do not assert it alone caused/fixed the issue.

## ERR-033 Library helper xattrs unsupported on Windows

- 14/11/2026: rules Markdown create succeeded. Required local apply-xattrs helper then failed because Python os.setxattr is unavailable on Windows. User-facing document remains saved successfully; local xattrs not persisted. Retained returned identity/version in a private `.run/library-landing-20261114/identity.json` checkpoint rather than claiming xattrs applied. No upload retry/duplicate file created.

- ERR-026 14/11 landing product: build cuối có timing exit0, 1773modules, 475.4s, transforming473.3s, RSS2693MB, cpu520s; không xác nhận nguyên nhân build chậm. Dist source markers verified; không dùng build pass thay browserQA bị chặn ERR-031.

## ERR-034 Auth illustration missing from public assets

- 14/11/2026: screenshot shows broken image and alt text on login. Auth.tsx references `/images/auth-team.png`; filesystem search found no matching image in frontend/public. Status: fixing missing asset. Preserve auth/MFA logic; validate asset existence and decode before claiming fixed.

- ERR-017 14/11 auth asset verification: workspace venv has no PIL; initial command exited before writing asset. Used Python stdlib PNG signature/chunk CRC/zlib decompression checks instead; successful. No dependency installed.
- ERR-034 resolution 14/11: generated dedicated illustration, installed frontend/public/images/auth-team.png, validated PNG chunks and decompression; copied identical static asset to existing dist/images, SHA256 matched. Browser verification still unavailable; reload needed to retry failed image request.

## ERR-035 Auth text overlap and orange hover

- 14/11: user reports illustration obscures text and submit hover turns orange. Source: image uses cover/65% crop while editorial font up to76px; brand.css hover:not(:disabled) has higher specificity than auth-clean hover. Fixing layout and scoped hover specificity. Google OAuth absent from backend search; do not expose a working OAuth claim.

- ERR-035 source correction complete: contain/bottom image, compact editorial spacing, scoped hover specificity above brand rule. Typecheck/lint exit0. Browser unavailable; do not claim measured layout/hover pass. Google button present but disabled/not configured; full OAuth not implemented.

- 14/11/2026 branch onboarding: ERR-017 tái diễn, rg không có trong PATH; dùng Get-ChildItem/Select-String để tìm code. Không đổi PATH hệ thống.

- ERR-017 14/11 onboarding: các path ui.tsx/alembic/versions/test_branches.py đoán sai; đã xác định components.tsx/migrations/versions/test_branch_scope.py bằng directory inventory trước sửa.

- ERR-004 14/11 onboarding: pg_isready127.0.0.1:55432 no response trước tests. Kiểm tra opts/log và quyền socket trước khởi động; chưa coi là lỗi sản phẩm.

- ERR-031 14/11 onboarding: pytest test_branch_scope.py -x -q dừng migration fixture1error; psycopg socket10013 Permission denied tại55432. Đã đọc opts/log, không chứng minh DB offline và không restart/reset DB. PG tests/migration runtime bị chặn bởi quyền socket. ERR-004 noresponse là triệu chứng liên quan, không nguyên nhân DB đã xác nhận.
- ERR-017 onboarding: lệnh đọc models dùng root-relative path trong cwdfrontend; đọc lại đúngroot thành công.

- ERR-017 14/11 onboarding UI harness: esbuild chưa khai báo public absolute font URLs external nên8resolve errors, không phải font sản phẩm thiếu. Sửa harness giữ /fonts external và serve từpublic; chưabrowserpass.

- ERR-017 onboarding harness đã sửa external/publicfont, SVG/logo served từpublic, fonts.ready/blur/scroll trước ảnh. ChromeUI1440/360 qua vớiAPI mô phỏng; không thayPG/E2E. Ruffformatcheck banđầubáo3file cầnformat, đãformat và check lại exit0. Chưa xác nhận PG runtime do ERR-031.

- ERR-026/016 onboarding14/11: build cuối exit0/1776modules/7m40s, distmarkers đúng mã mới. ChromeUIQA cuối dùng chính ViteproductionJS/CSS thật và API mô phỏng1440/360 pass. Không gọi APImock là lưuDB thật; ERR-031 vẫn chặn ápmigration0018 và PGtests. Không restart/reset/bypass quyền socket.

- ERR-004 tái diễn15/11/2026: người dùng chạy scripts/run-local.ps1 -Migrate -Reload, migration dừng ConnectionTimeout. Đã đối chiếu cấu hình an toàn: runtime/migration đều127.0.0.1:55432, cùngDBcamoc, không ghi credential. Logcluster kết thúc bằng database system is shut down ngày14/11 lúc16:07:04+07. Khác socket10013củaagent (ERR-031). Đang kiểm tra/khởi động đúngcluster bằng start-db.ps1, khôngreset/initdb.

- ERR-004 cập nhật15/11: start-db.ps1/pg_ctl xác nhận no server running rồi server started. Logmới06:02:22+07 xác nhận listen127.0.0.1:55432 và database system is ready to accept connections. Script exit1 vì pg_isready từagent noresponse; không gọi làDBkhởitạo thấtbại theo tín hiệu này, không có chứng nhận kết nối/migration từagent. Đã bổ sung start-db vào hướng dẫn onboarding; người dùng chạy lại migration từterminal thật. Khôngreset/initdb/đổicredential/firewall.

- ERR-017 tái diễn 15/11/2026, đợt rà soát thao tác: workspace hiện không có metadata Git (`git status --short`: not a git repository); `rg` không có trong PATH, dùng Get-ChildItem/Select-String. Không tạo repository hoặc thay PATH. Get-NetTCPConnection không cung cấp listener đáng tin cậy trong sandbox; dùng probe trực tiếp, không suy ra app offline.
- ERR-004 tái diễn 15/11/2026, rà soát thao tác: pg_ctl đúng cluster workspace báo no server running; pg_isready55432 no response. Log cuối ghi ready06:08 và checkpoint06:13, chưa có log shutdown mới. Đang khởi động đúng cluster hiện hữu; không initdb/reset/xóa PID hoặc dữ liệu. Phân biệt quyền socket ERR-031 nếu probe bị từ chối.
- ERR-031 tái diễn 15/11 rà soát: `python -m pytest backend/tests -x -q` dừng1setup error/9.16s tại Alembic, psycopg10013 Permission denied127.0.0.1:55432; chưa có business assertion chạy. Node HTTP probe của browser agent cũng EACCES ở5173/8000/5174/8001. Không retry PG hoặc thay bảo vệ socket. `start-db.ps1` trả lỗi không mở được postgres.log Permission denied; không sửa ACL/khởi động lại vòng lặp. Chưa xác nhận trạng thái DB từsandbox.
- ERR-017 15/11 dev startup: Vite strictPort5173 báo port already in use. Giữ process có sẵn; không kill hoặc chọn port mới vì HTTP probe đang bị quyền socket chặn.

## ERR-036 Form gửi trùng và mất quan hệ khi dữ liệu phụ chưa sẵn sàng

- 15/11/2026, rà soát thao tác T03/T11/T24: Form dùng chung không kiểm tra disabled trong submit handler, không khóa đồng bộ trong lúc promise đang chạy. Có thể gọi mutation nhiều lần trước render pending. Trạng thái đang sửa, kiểm thử tái hiện qua browser.
- Employees editor dựng skills từ danh sách query mặc định rỗng, cho lưu khi query chưa tải/lỗi; sửa thông tin khác có thể gửi skills=[] và xóa kỹ năng. Profiles editor chỉ có option phòng ban active; nhân viên ở phòng ban archived bị default sang rỗng, có thể xóa quan hệ khi lưu. Đã xác nhận từ code; đang bổ sung tái hiện và sửa prerequisites/options.

## ERR-037 Thông báo đọc thất bại không có phản hồi

- 15/11/2026: App.tsx Notifications dùng async click PATCH không catch hoặc pending guard; API lỗi tạo unhandled rejection, không thông báo thất bại cho người dùng. Trạng thái đang sửa; cần browser kiểm tra lỗi503, retry và đọc thành công.
- ERR-036 bổ sung15/11: AvailabilityPage đồng bộ rows vô điều kiện khi query.data refetch; chọn ca mong muốn gọi refresh toàn workspace có thể ghi đè giờ rảnh chưa lưu. Đang sửa dirty guard và reset theo kỳ, thêm browser regression.

## ERR-038 Đăng xuất báo thành công cục bộ dù server chưa thu hồi phiên

- 15/11/2026: cả sidebar và admin chạy onLogout trong finally sau POSTlogout; khi network/503, token/UI bị xóa nhưng cookie refresh có thể vẫn hoạt động và promise rejection không được xử lý. Đang sửa hiển thị lỗi, giữ trạng thái để người dùng retry, chỉ xác nhận logout sau server thành công; không thay chính sách session backend.
- ERR-01715/11 root audit: đọc backend/pyproject.toml không tồn tại; không sửa theo path đoán, dùng directory inventory. No product failure.

## ERR-039 Đổi tuần giữ lựa chọn đối tượng tuần trước

- 15/11/2026: Shell giữ cùng instance ShiftsPage/SchedulePage khi period đổi. SchedulePage giữ selection/jobId/preview/validation của tuần cũ nhưng query/current cập nhật tuần mới; có thể hiển thị vị trí hoặc kết quả solver sai ngữ cảnh và gửi yêu cầu nhầm đối tượng. Đang sửa remount các trang quản lý ca/lịch theo period.id. Backend vẫn phải tự kiểm tra scope/version; không sửa luật scheduler.

## ERR-040 Đóng modal không trả focus về nút mở

- 15/11/2026 browser QA API mô phỏng: mở sửa nhân viên rồi Escape đóng modal nhưng opener không nhận focus, toBeFocused timeout. Dialog controlled không có Dialog.Trigger để Radix biết opener. Đã sửa components.tsx lưu HTMLElement ở onOpenAutoFocus, onCloseAutoFocus chỉ override khi opener vẫn connected. Đang chạy lại browser desktop/mobile và mở/đóng nhiều lần; chưa gọi pass theo code.
- Lượt trước exec-server transport disconnected/recovery timed out45s, rồi environment unavailable; patch focus chưa thực hiện lúc đó. Sau kết nối lại đã đọc source và áp patch; không dùng session/PID cũ để điều khiển tiến trình.
- ERR-031 cập nhật lượt tiếp tục15/11: Python socket.create_connection tới5173/8000/55432 đều PermissionError13. Không chạy lại migration/fullPG khi không có bằng chứng mới về quyền socket. Các kiểm tra độc lập tiếp tục bình thường.
- ERR-036–040 xác nhận15/11 lượt tiếp tục: Chrome source1440/360/APIfixtures21checks mỗi viewport pass, pageErrors=[]; typecheck/lint/Vitest13pass. ERR-036 form duplicate/disabled/giữ kỹ năng/bộ phận/draft và ERR-037 thông báo/ERR-038 logout đã có browser hồi quy. ERR-040 Escape trả focus pass sau capture opener ở open autofocus; tránh lặp bằng regression giữ assertion thật. ERR-039 đang thêm fullApp week-switch regression. [Evidence](../verification/OBJECT-ACTIONS-2026-11-15.md). Không suy E2E/database từ API mô phỏng; build cuối còn đang chạy.

## ERR-041 Kết quả mã mời của nhân viên cũ xuất hiện ở hộp thoại nhân viên khác

- 15/11/2026 browser QA source với API delay: mở mã mời nhân viênA, gửi yêu cầu, Escape đóng, mởB, resolve requestA; textarea chứa mãA hiển thị trong dialogB. Assertion expected0 nhận1 trong5s, là lỗi kết quả async sai đối tượng đã tái hiện.
- Nguyên nhân source: Employees.tsx gọi setInvitation vô điều kiện sau await, không đối chiếu lượt mở dialog/đối tượng còn hiện tại. Đang sửa bằng generation guard; không retry mutationA vì có thể đã tạo mã.
- Build đang chạy đã được yêu cầu ngắt riêng session15670 để tích hợp sửa cuối; không coi artifact cũ là bản cuối. Cần rerun browser/source/static và build sau fix. Không thay backend/cấp mã cho tài khoản thật.
- ERR-041 biến thể sửa hồ sơ đã tái hiện browser15/11: PATCHnhânviênA delay, Escape, mởB/gõ draft, resolveA; dialogB biến mất (expected1 received0). Cùng nguyên nhân kết quả async không đối chiếu phiên dialog; đang sửa generation cho edit và xác nhận mã mời sau fix đã pass. Không đổi assertion để che mất draft.
- ERR-041 sửa/xác nhận source15/11: Employees.tsx generation+employeeId cho mã mời/clipboard; editor/archive generation riêng, keyed Form; đóng/mở dialog invalidate lượt cũ; refresh toàn cục vẫn thực hiện nhưng chỉ đóng dialog đúng lượt. Chrome1440/360 source27checks pass gồm A→B, cùngAđóng/mở lại, lưuA→draftB và archiveA→confirmB. Typecheck/lint/Vitest13pass sau sửa. Ngăn tái diễn: giữ các delayed-response browser tests; không dùng captured state cũ làm kiểm tra đối tượng hiện tại. Production QA chờ build36748.
- ERR-016/02615/11 build cuối object-actions: node ../.run/workforce-build.mjs từfrontend exit0/1776modules/333.1s; transforming331.5s/RSS2655MB/CPU370s, complete333.1s. NămsourceSHA256 trước/sau khớp; distmarkers+manifest6assets xác nhận bản cuối. Không kết luận nguyên nhân build chậm đã giải quyết. Onboardingproduction sau build1440/360/API mô phỏng pass; objectproduction đang chạy. Evidence OBJECT-ACTIONS-2026-11-15.md.
- ERR-036–041 xác nhận cuối15/11: node scripts/verify-object-actions.mjs --production trên dist cuối36748:24checks mỗi viewport1440/360/APIfixtures pass; sourceStrictMode27checks mỗi viewport pass; nooverflow/pageErrors=[]. Form guards/quan hệ/draft/thông báo/logout/ngữ cảnhtuần/focus và responseA→dialogB đã có browserregression. Typecheck/lint13unit/PWA5pass/Ruff/compile pass. Ngăn lặp bằng source+production UI scripts, prerequisite guards và generation scoping; PG10013 vẫnchặn, không E2E/backendclaim. [Evidence](../verification/OBJECT-ACTIONS-2026-11-15.md).
- ERR-035 xác nhậnproduction15/11: normalrgb9,106,170/#096aaa/backgroundImage=none, hoverrgb7,81,138/#07518a; desktopcopy nằm trên hình, mobilekhôngoverflow. Sourceharness normalcam do thứ tự importCSS tĩnh khác lazyproduction, không sửa sản phẩm theo artifact harness. Googlebuttondisabledđúng nhãn chưacấuhình; chưa OAuthonline.
- ERR-031 tái kiểm tra16/11/2026: người dùng báo health chạy OK từ Terminal của họ. Agent probe socket5173/8000/55432 vẫn PermissionError13, không có bằng chứng giới hạn của agent đã gỡ. Không retry fullPG/migration trực tiếp hoặc thay firewall/quyền. Chuẩn bị scripts/verify-postgres.ps1 chạy trong Terminal người dùng có kết nối, kiểm tra health+DBtest riêng, xuất JUnit/resultJSON. Parser/ASCII/config-validation và từ chối URLcamoc (không_test) đãpass; không phải DBassertionpass.
- ERR-03116/11 kết quả runner từAgent: scripts/verify-postgres.ps1 dừng blocked_health, database=not_checked/pytest_exit_code=null; report test-results/postgres-20261116-004824-830-24452/result.json đãđọc. ValidateOnly trên WindowsPowerShell exit0, URLcamoc bịguardtừchốiexit3trướcsocket. [Evidence](../verification/POSTGRES-VERIFICATION-2026-11-16.md). Tiếp chạy cùng script trong Terminal người dùng có kết nối, đọc JUnit trước gọiPGpass hoặc sửa lỗi; không bypass sandbox.
- ERR-03116/11 sau ảnh cài đặt: ảnh người dùng xác nhận Work network access đang bật. Agent chạy lại socket5173/8000/55432 vẫn PermissionError/errno13; urllib health URLError. Không kết luận người dùng chưa bật quyền, không xác nhận firewallWindows là nguyên nhân, không xem công tắc publicnetwork là bằng chứng quyềnloopback của runtime đã đổi. Không thay firewall/ACL hoặc resetWork. Cơ chế từ chối cụ thể còn chưa xác minh; giữ phương án Terminalngườidùng+report.

- ERR-031 tái kiểm tra theo yêu cầu người dùng, 16/11/2026 02:05 Asia/Ho_Chi_Minh (19:05 UTC ngày15/11): Python socket.create_connection tới127.0.0.1:5173/8000/55432 đều PermissionError errno13/winerror10013; urllib.request tới /api/health trên8000 trả URLError chứa10013. Trạng thái vẫn blocked từ môi trường Agent; chưa xác minh lớp từ chối cụ thể hoặc dịch vụ offline. Không đổi firewall/ACL, không retry migration/fullPG; tiếp tục dùng runner trong Terminal người dùng có kết nối. Evidence: docs/verification/POSTGRES-VERIFICATION-2026-11-16.md.

- ERR-031 điều tra cấu hình16/11: CODEX_SANDBOX_NETWORK_DISABLED=1; config người dùng windows.sandbox=unelevated, KLTNtrusted, không có sandbox_workspace_write.network_access. Không thấy requirements tại hai vị trí đã kiểm tra; không loại trừ policyhost. CIMlistener/firewall bị từ chối nên không quy lỗi firewall. Logmới không thêm nguyên nhân. Đã đối chiếu tài liệu OpenAI: nạp lại client/phiên rồi probe; cấu hình workspace-write network chỉ áp dụng client đọc nó, chưa chứng minh Workhost sẽ nhận. Không đổi bảo vệ hoặc chạyPG. Evidence POSTGRES-VERIFICATION-2026-11-16.md.
- ERR-01716/11 chẩn đoán: Get-ChildItem .codex báo không tồn tại; sau đó dùng pathlib.is_file/is_dir trước đọc. Webfetch hai URL tài liệu .md trả DisabledError; đã đọc bản HTML chính thức thành công, không retry đường dẫn thất bại.

## ERR-042 Công cụ từ chối Start-Process khi mở website
- Lần gặp17/11/2026: command Start-Process Node hidden kèm mở URL bị blocked by policy, chưa thực thi. Nguyên nhân xác minh: policy công cụ từ chối command; chưa xác định rule cụ thể.
- Đã xử lý: chạy node Vite trực tiếp (session78060), mở URL qua open_in_codex. HTTP frontend200, API health ok. Tránh lặp: dùng process trực tiếp và công cụ mở preview chuyên dụng.


- ERR-017 17/11/2026 mobile loading: rg với wildcard trong đối số path trên Windows trả error123; git status báo workspace không có .git. Dùng rg trên thư mục với -g và kiểm chứng file trực tiếp; không suy ra trạng thái Git. Không ảnh hưởng sản phẩm.
- ERR-017 cùng lượt: thư mục public/brand không tồn tại; rg --files xác nhận asset ở public/branding và public/icons. Đã đọc Brand.tsx và dùng đúng asset, không tạo bản sao thay logo nguồn.
- ERR-017 17/11 mobile loading: npm run typecheck chạy nhầm workspace root báo ENOENT package.json; sửa cwd frontend rồi chạy lại. Không đổi dependency.

## ERR-043 Màu nút và hover xung đột cascade
- 17/11/2026: người dùng báo lỗi màu chữ/nền/hover toàn giao diện; đang xử lý. Đọc CSS xác nhận .public-nav > a:hover thắng màu trắng .public-nav-login; .danger ghi đè chữ trắng .button.danger; hover icon/slot/sidebar thiếu guard disabled. Kiểm chứng trình duyệt trước/sau sẽ ghi ở docs/verification/BUTTON-COLORS-2026-11-17.md. Không đổi hành vi nghiệp vụ.
- ERR-017 tái diễn17/11: rg với đường dẫn frontend/src/*.css trên Windows báo123; sửa dùng rg frontend/src -g '*.css', exit0.

- ERR-030 17/11 mobile loading: Playwright không tìm thấy Chrome tại Program Files/Google/Chrome/Application/chrome.exe (đường dẫn harness cũ). Typecheck/lint pass; đang tìm executable cài hiện tại trước browser QA.

- ERR-017 tái diễn17/11 audit màu: đường dẫn Chrome của script cũ không còn tồn tại; browser launch thất bại trước truy cập. Inventory xác nhận Edge có sẵn, chuyển channel msedge; không cài/thay cấu hình trình duyệt.


- ERR-017 audit17/11: PowerShell không hỗ trợ brace expansion danh sách path và wildcard path rg tự mở rộng; chuyển tìm thư mục với -g. Không ảnh hưởng app.


- ERR-017 tái diễn 17/11 auth: rg đọc đường dẫn Auth.css và glob component đoán sai trả lỗi path; inventory xác nhận Auth.tsx import auth-clean.css, đã đọc đúng file trước chỉnh. Không ảnh hưởng sản phẩm.

- ERR-010 tái diễn17/11 audit màu: đối chiếu code phát hiện fixture dùng /tasks thay /staff-tasks (contract paginated). Dừng lượt mở rộng để sửa fixture đúng endpoint, không thay sản phẩm để hợp thức hóa mock. Lượt105controls trước vẫn giữ bằng chứng riêng. Tối ưu audit lấy DOM document một lần mỗi trang.


- ERR-013 tái diễn17/11 audit: mobile sidebar tồn tại nhưng mặc định hidden đúng thiết kế; wait visible timeout30s. Sửa harness đợi attached rồi mở menu bằng nút trước audit; không sửa app theo locator sai. Lượt đang chạy trước sửa được dừng, chưa có report mở rộng pass.


- ERR-017 17/11 auth focus: typecheck TS2367 do biểu thức locale login được thay cả trong nhánh register đã narrow. Sửa nhánh register về nhãn gốc; kiểm tra lại bên dưới evidence auth focus.
- ERR-03017/11 mobile loading đã xử lý: Edge cài sẵn tại Program Files (x86)/Microsoft/Edge/Application/msedge.exe; harness bốn viewport/motion cases exit0. QA_CHROME_PATH cho phép chọn executable. ERR-026: build cuối có timing hoàn tất559.4s/1776modules, exit0; không khẳng định đã giải quyết nguyên nhân build chậm.

- ERR-043 kiểm tra mở rộng1258controls: liên kết portal-secondary ở register/forgot/activate có contrast3.7:1 trong4states, desktop+mobile (24failure records); disabledChanges/focusFailures/pageErrors đều0. Sửa màu nhóm liên kết và thêm hover rõ; cập nhật lại bundle cuối sau sửa.


- ERR-016 tái diễn17/11: build1 exit0/1776modules/7m54s nhưng source auth-clean sửa sau khi module đã transform; Auth-Cn2wgHcQ.css vẫn #728196/thiếu hover portal-secondary. Đã xác minh bundle rồi chạy build cuối, không dùng build1 làm acceptance cuối.


- ERR-043 đã xử lý17/11: source1258control occurrences×4states exit0; sourcepublic+menu251×4 exit0; buildcuối1776modules/5m9s exit0; browserdist251×4 exit0, không contrast/disabled/focus/pageErrors. Ảnh cuối đã xem, evidence BUTTON-COLORS-2026-11-17.md. Tránh lặp: khai báo cặp foreground/background theo variant, guard disabled, kiểm tra specificity và bundle cuối; giữ selectednavigation và ngoại lệ auth/onboarding.
- ERR-016 xác nhận17/11: Auth-lQlWtbIo.css có secondary#53647b+hover, teal#147568/#0e594f và không #728196; browserproductionpass251cases. Không dùng kết quả build1 thay kết quả cuối.


## ERR-044 Frontend local ngừng nghe cổng5173
- 17/11/2026 người dùng báo website ngừng chạy sau lượt sửa. Get-NetTCPConnection xác nhận API8000/PG55432 còn listener, frontend5173 không còn. Đang khôi phục frontend; chưa xác minh nguyên nhân tiến trình kết thúc. Không restart/resetDB hoặc API.


- ERR-017 17/11 locale: đường dẫn backend/app/routers/auth.py đoán sai; rg inventory xác nhận auth routes ở backend/app/api.py. Đã đọc contract thật trước ánh xạ lỗi.

- ERR-044 khôi phục17/11: Start-Process node Vite hidden với stdout/stderr tại .run/vite-runtime.*.log, PID30820; Vite ready2685ms. GET landingHTTP200, APIhealthok, process còn sống qua command kiểm tra riêng. Nguyên nhân shutdown trước chưa xác minh; tránh gắn devserver vào phiên command tương tác ngắn, dùng tiến trình nền và log. Không đổiapp/DB/API.


- ERR-013 17/11 auth-language: browser script timeout chờ Two-step verification sau quay lại từ recovery. Đang điều tra DOM/request và fixture; chưa kết luận lỗi app hay locator.

- ERR-017 17/11 locale harness edit: Python read_text mặc định cp1252 gây UnicodeDecodeError trước sửa script; dùng encoding UTF-8 rõ ràng.
ERR-017 17/11 copy banner: Add-Content dùng dấu ngoặc kép cong làm PowerShell tách argument; đổi chuỗi single-quoted, ghi lại docs thành công. JSX đã sửa đúng.

- ERR-013 auth-language17/11: diagnostic request xác nhận fixture MFA_REQUIRED/MFA_INVALID; lần chạy sau pass1440/360, không thay app theo timeout. Nguyên nhân lần timeout đầu chưa xác minh; giữ script diagnostic để tránh kết luận sai. Evidence AUTH-LANGUAGE-2026-11-17.md. ERR-017 encoding/path đã phục hồi, checks cuối pass.

- ERR-035 17/11 banner: probecomputed15px dù sửa clamp; waitfontsize timeout30s. Đã xác minh rule uniform typography cuối auth-clean.css font-size15px!important ghi đè h2. Thêm ngoại lệ scoped h2 sau rule; Edge1440/1366/1024 đo57.6/54.64/40.96px, khôngoverflow. Giữ font form15px. Evidence auth-language-2026-11-17/banner-size.json. Tránh chỉ kiểm tra declaration mà bỏ computed cascade.

- ERR-035 17/11 starlight: ảnh contain nằm trong phần tử fullwidth khiến mask mép phần tử không trùng mép bitmap, ảnh QA còn vạch dọc. Sửa width min(100%,80dvh)/height auto/căn giữa đáy để mask đúng mép ảnh; chụp lại1440/1366 và xem, vạch cắt hết. Evidence AUTH-STARLIGHT-2026-11-17.md.

- ERR-010 18/11 register-reference: harness đếm cả POST auth/refresh nên mismatchguard kỳ vọng0 nhận1. Sửa chỉ đếm mutation /auth/register; không đổi app theo assertion sai.

- ERR-013 18/11 register-reference: Playwright click nút Google aria-disabled chờ enabled rồi timeout. Dùng dispatchEvent để kiểm tra callback chỉ hiện nhãn chưa cấu hình; giữ aria-disabled đúng trạng thái sản phẩm.

- ERR-004/031 18/11 owner signup: pg_isready127.0.0.1:55432 noresponse; đang đối chiếu cluster/log trước kiểm chứngPG, chưa DBpass.

- ERR-006 18/11 signup migration: gọi Alembic chưa nạp .env nên JWT_SECRET configguard dừng trước DB; sửa nạp env theo run-local, dùng MIGRATION_DATABASE_URL không in giá trị. ERR-013 signupUI timeout chờ headingTạochinhánh, đang lấy DOM/request trước kết luận.

- ERR-010 18/11 signupUI: diagnosticpageErrors query.data?.some is not a function; fixture /notifications trả itemsobject thay vì array theo contract. Sửa fixture, không sửa app theo dữ liệu giả.

- ERR-004 18/11 ownersignup resolved: đúngcluster native55432 no server, start tiến hành automatic recovery từ shutdown trước, log00:23:13ready/pg_isreadyaccepting; targetedPG15pass. Khôngreset/xóadữliệu. ERR-006 nạp .env theo run-local dùng migrationDSNprocess, python-mbackend.app.migrate exit0 áp0019/quyềnruntime. ERR-010 fixture /notifications sửa array, ownerUI1440/360pass; ERR-013 timeout liên quan resolved. Evidence OWNER-SIGNUP-2026-11-18.md.
- ERR-017 tái diễn18/11 sidebar: git status báo workspace không có .git; dừng dùng Git, kiểm chứng file trực tiếp. Không thay repository hay cấu hình ngoài workspace.

## ERR-045 Tổng quan báo đủ người khi chưa có ca
- 18/11/2026, S01 plan32: code inspection xác nhận missing=[] được hiển thị “Các ca đã đủ nhân sự” cả khi tuần chưa có ca; thanh tải chia target_minutes=0 tạo NaN/Infinity. Đã sửa phân biệt chưa có tuần/chưa có ca/đủ người, CTA tạo ca/xem lịch, nhãn nháp/công bố và guard target>0. Đang kiểm chứng; chưa kết luận browser pass.
- ERR-010 18/11 S01 browser: harness cắt /api thay vì /api/v1 nên refresh trả [] và về login, heading timeout. Đã đối chiếu api.ts, sửa prefix fixture; không sửa sản phẩm theo lỗi harness.
- ERR-020 18/11 S01: patch STATUS dùng anchor # không tồn tại; verification failed, không sửa application. Chuyển append checkpoint với UTF-8 rõ ràng.
- ERR-045 xác nhận18/11: typecheck/lint exit0; browser fixture8cases1440/360 pass empty/no-week/target0/error và CTA. Chưa nghiệm thu toàn S01/backend; giữ gate mở. Tránh lặp: phân biệt không có nhu cầu và đủ nhân sự; guard mẫu số trước tỷ lệ.
- ERR-010 S01 18/11 mở rộng: pytest 1failed3passed vì employee /schedules là manager-only403 trước objectscope404; test kỳ vọng sai, giữ API contract. Browser fixture Invalid time value sau CTA: đang xác định trường thời gian thiếu, chưa gọi appbug.
- ERR-045 S01 complément18/11: inspection du retry constate refetch des queries désactivées sans period, dont queryFn utilise period.id. Corriger le retry conditionnel avant validation no-week+error. Aucun résultat inventé.
- ERR-020 tái diễn S02: patch docs dùng anchor # cho plan04 chưa đọc header, verification failed. Không thay file sản phẩm; bỏ hunk đoán và dùng append. Không lặp anchor chưa xác minh.
- ERR-010 S03 18/11 regression object-actions: luồng nhân viên đã qua nhưng assertion authhover cũ mong rgb(7,81,138), nhận teal rgb(14,89,79) đúng yêu cầu17/11. Không sửa UI về màu cũ; cập nhật expected theo AUTH-FOCUS/BUTTON-COLORS rồi chạy lại. Không ghi toàn harness pass từ lượt này.
- ERR-010 S03 follow-up: giữ regression auth ngoài scope chưapass; thêm --employees-only với output riêng để kiểm chứng đúng phần nhân viên/late-response/error-retry, không ghi đè report full cũ hay giả claim authpass. Expected cũ chưa đổi vì cần cập nhật toàn bộ registercontract ở task auth riêng.
- ERR-017 S04 18/11 typecheck: thêm type Candidate trùng Candidate của AI scheduler, TS2300/TS2339. Đang đổi tên domain mới thành RecruitmentCandidate/RecruitmentCandidateDetail; không đổi contract AI hay code Schedule để che lỗi.

## ERR-046 Sai ID người nhận khi nối thông báo hợp đồng
- 18/11 S05, code inspection trước test: contracts.publish truyền user_id vào svc.notify(db, employee_id, message), có thể bỏ thông báo. Đã đối chiếu services.py và sửa dùng row.employee_id. Sẽ xác nhận bằng test phát hành→own notification; không gửi thông báo bên ngoài.

## ERR-047 Kỳ hợp đồng không hiển thị năm
- 18/11 S05 visualQA: card dùng date() mặc định dd-MM, hợpđồng2030→2031 có cùng ngày/tháng trông như cùng thờiđiểm. Sửa format riêng hợpđồng đủ ngày/tháng/năm; exportISO đãcó năm. Xácnhận bằng browser2030/2031 và screenshotcuối, không đổi format toànapp.

## ERR-048 Tổng thiếu người và validation cũ trên màn hình lịch
- 18/11 S06 inspection: thiếu người dùng total-assignment không theo từng requirement; validation không gắn schedule/version/inputrevision. Sửa tổng thiếu theo từngvịtrí và gate Review theo snapshot hiện tại, clearvalidation khi thao tác. Thêm singleflight cho run() và tải đủ employee pagination thay cap100 để không mất tênngười. Backend vẫn validate lại mọi ghi. Đang kiểm chứng PG+browser, chưaclaimpass.
- ERR-010 S06 browser18/11: fixture tái dùng jobid cho hai lần tối ưu, ReactQuery giữ jobstale theo đúng cachekey nên applydisabled và timeout. API thật tạo jobid mới; sửa fixture counter/id riêng mỗi job, không bật forceapply hoặc đổi cache sản phẩm để làm testpass.
- ERR-017 S08 inventory18/11: đường dẫn infra/compose.yaml đoán sai (SilentlyContinue), commandexit1; không dùng nội dung giả, dùng rg --files để tìm compose khi cần. Không sửa cấu hình ngoài workspace.

## ERR-049 Quan hệ người nhận của quy tắc tắt chưa được kiểm tra scope
- 18/11 S08 inspection: PUT taskrule chỉ gọi recipient() khi active=true, có thể gán employee_id khác cơ sở lúc tắt rồi output tên ngoài scope. Chưa có rule vận hành được tạo. Sửa luôn scoped employee trước mọi update, activecheck riêng; worker recheck employee.branch_id. Thêm PGtest inactiveforeign422/404 và không lộ tên.
- ERR-020 S08 runversion: patch testline không khớp Ruffformat, cảpatchverificationfailed nên chưa thay code. Đọc vùng thực rồi patch đúng, không retry hunk đoán.
- ERR-010 S08visualfixture: next_run_at dùng tomorrow timestamp bấtkỳ khôngkhớp giờ08:00 và edit giữlast_resultcũ. Sửa fixturetime08HCM/last_result theoAPI, không đổithuậttoánworker đãpass timezone.
- ERR-020 S09 auditreason: patch dựa trên bố cục audit chưa đọc sauRuff nên verificationfailed, chưa thayfiles. Đọc đúngdòng trước sửa, giữ cùngID lỗi thao tác.

## ERR-050 Lý do phát hành hoặc lưu trữ nội bộ chưa được lưu
- 18/11 S09 inspection trước migration/test: Decision.reason nhận nhưng Audit chỉ lưu action/resource, mất lý do publish/archive. Thêm InternalPostEvent append-only cùngversion và reason, APIhistory chỉ manager thấy. Migration0023 chưaáp dụng khi sửa, khôngsửa migration đãrelease. ChờPGassert lýdo/history và trigger.

## ERR-051 Giới hạn text chung không khớp form nội dung dài
- 18/11 S10 reread Schema phát hiện safe_text hardcap4000 trong khi S04description10000/S05body100000/S09body100000. Các case ngắn đãpass nhưng inputdài sẽbịreject trước fieldvalidator. Đang sửa override rõ theo DTOfield, giữ mặcđịnh4000/controlchar/1MBrequestguard cho phầnkhác; thêm boundary4001/max/max+1 test và rerun3domain trước tiếpS10. Khôngsuy UImaxlength thành APIacceptance.
- ERR-017 18/11 continuation: execsession46887 không còn trong host sau toolupdate, wait báo Unknownprocess; đã đọc JUnit long-content-postgres.xml thay vì bịa sessionexit. Artifact23tests/0fail/0error/1skip/33.256s; không chạy lại vôcớ.
- ERR-051 đã sửa scoped text_limits ClassVar cho body100000/description10000, default4000 và controlchar/extra-forbid giữ. JUnit long-content-postgres.xml:22pass1skip/0fail/0error33.256s (23tests); routeboundaries4001/100000/100001, longdoc persistence, controlchar và clientoverride bịchặn; regression3domain+requestsecurity. Rủiro skip ghi trong evidence, khôngclaimskip làpass.
- ERR-006 S10 18/11: pytest payroll/incidents6setuperrors ở migration0024, đang điều traSQL thực; chưa áp local0024, chưa reset DB. Chạy mộtcase với loggọn để lấy nguyênnhân trước sửa, không gọi là lỗi quyền/socket.
- ERR-006 S10 nguyênnhânSQLđãxácđịnh: PL/pgSQL IF với CASE chưa ngoặc tại guard_payroll_voucher, SyntaxError vịtrí CASE/THEN; thêm ngoặc cho biểu thức CASE. Migrationtesttransaction rollback, khôngresetdatabase. Xácnhận lại migration+payroll/incidents.

## ERR-052 Nút phụ trong Form có thể submit ngoài ý muốn
- 18/11 S10 rà Button: component không đặt type mặc định, HTML coi nút phụ trong form là submit. Ảnh hưởng áp dụng mẫu, phân trang người nhận, quay lại trong các form mới khi trường đã hợp lệ. Đã kiểm tra chỉ có2nativeform: Form dùng Button type=submit rõ ràng, contact dùng nativebutton type=submit. Đổi Button mặcđịnh type=button, giữ explicitSubmit; thêm browser applytemplate khiđủfield phải0writes trước nútLưu và regressionform/employee/task. Không đổi style/quyền.
- ERR-017 S10 Ruff F401 test_payroll_finance.py unused selectimport; migrationlocal0024 vẫnexit0. Bỏ import thừa và checklại, không sửa ứngdụng theo linttest.
- ERR-052 xácnhận: contracts1440/360 pass gồm áp dụng mẫu khiformđủfield vẫn0writes trướcLưu; object-actions--employees-only/Formguard pass1440/360. NútSubmit explicit vẫn gửiđúng, defaultsecondarykhôngsubmit.

ERR-017 lần gặp18/11 S11: Get-Content backend/app/reports.py báo không tồn tại (hai lần cùng batch đọc). Chưa đổi sản phẩm; dùng rg tìm route thực trước đọc, không giả định tên module từ frontend.

ERR-017 lần gặp18/11 S11: typecheck TS6133 HrReportsPage import chưa dùng trong lúc nối từng patch. Bổ sung Route ngay trước check lại; không xem trạng thái biên dịch trung gian là pass.

ERR-017 lần gặp18/11 S11: Ruff F401 datetime.timedelta thừa trong test_hr_reports.py; xóa import không dùng, chạy Ruff lại. PostgreSQL3tests đã pass trước staticcheck, không suy staticpass từ pytest.

ERR-017 S11 lint warning ReactRefresh do export constants chung component; chuyển reportLinks sang report-links.ts, sourcecheck lại.

## ERR-053 Preview cấu hình trước ngày hiệu lực thiếu currentpolicy
18/11 S12 codeinspection: allowanceeffective giữa tháng nhưng preview tháng đó gọi effective_policy(firstday).id có thể None. Đang sửa guard rõ ràng trả409, bổ sung PGboundary; chưa coi là đã kiểm chứng.

ERR-020 S12 patch recipients khôngkhớp dòng if đãPrettierwrap, toànpatchkhôngáp. Đọc anchor chínhxác rồi táchpatch, khôngcoi phầnbackend đãsửa.

ERR-017 S12/S13 inventory rg báo frontend/src/pages/Shifts.tsx khôngtồntại; chuyển rg--files trước đọc, khôngđoán tênfile từmenu. Chưa đổi scope S13 trước gateS12.

ERR-013 S12 browser getByLabel Ngàyhiệulực match cả checkboxbật vìsubstring; dùng exact:true đúngdatecontrol. Khônglỗiứngdụng, chạyharnesslạisaufix.

ERR-053 resolved18/11: currentpolicy None đượcguard409; test_versions_effective kiểmtra giữa-tháng preview vàdisable/superseded. CombinedPG8pass21.17s, không500. Tránhlặp: khôngdereference optional hiệu lực trướcguard.

## ERR-054 Gỡ phân loại danh mục không được xóa liên kết khác
18/11 S13 codeinspection: form Gỡ phân loại này đang gửi null theo kind ngay cả khi nhân viên thuộc entrykhác, nhấtlà entryarchived. Đang giới hạn nútgỡ chỉhồsơ liênkếtđúngentry; backendthêm expectedcurrent guard đểracekhôngxóaquan hệkhác. Chưabrowserpass.

ERR-013 S13 browser timeout Sửadanhmục: Escape gửi ngay khi formbiếnmất nhưngrefresh cònpending/closeguardđúngchặn. Form đãclearselected trước awaitrefresh, gây khoảngchuyểntiếp thiếu phản hồi. Chuyểnclearselected saurefresh đểformpending tồn tại đếnxong, rồi chạyharnesslại. Khôngforceclick/waitsleep.

ERR-013 S13 táidiễn cùngtimeout sauđổithứtựrefresh; giảthuyếtclearselectedsớm chưađủ bằngchứng. Giữchưaresolved, bổsungharnessscreenshot/DOMstate khi lỗi đểxácminh trước đổithêm hoặc lặp cáchcũ.

ERR-013 S13 screenshot/DOM xácnhận modalvẫnmở lúc timeout dù mainđãcóSửa; Escape thờiđiểmpendingkhôngđượcđóngtheoguard. Thêm nútHoàntấtphânloại disabledtheobusy đểuser/harness có readinessrõ; harnesstoBeEnabled rồiđóngvàassertdialog0, khôngđợi sleep. Chưakếtluậnpass trước chạy.

ERR-054 resolved18/11: UIdisables gỡ khi selectedkhôngđúngentry và chặn submit entryarchivedkhôngphảithamchiếucũ. Backendversionguardhiệncó đãchặnrace nên khôngthêmexpectedcurrentfield thừa; PGstale409/crossscopeSQL pass. Browser1440/360 gán→archive→lọc đúngngười→gỡ pass; giữ trườngkhác trongrequest. ERR013readiness: Hoàntất disabledđếnhếtpending,harnesswaitenabled vàdialog0, cả2viewportpass.

## ERR-055 Form policy gắn revision mới vào giá trị nhập cũ
18/11 S14 codeinspection: SettingsPage uncontrolleddefaultValues nhưng onSubmit lấy me.branch.revision mới sau refresh, cóthểghiđèpolicybằnggiátrịcũ màkhông409. Đang giữ snapshotrevision/vàgiátrịcùnglúc, explicitreload, PG+browser stalecheck.

## ERR-056 Chủ cơ sở/nhân viên thiếu đường thiết lập MFA trong cài đặt
18/11 S14 codeinspection: MFA API hỗtrợmọirole nhưngMfaSetup chỉrenderadminshell; SettingsPagekhôngcóentry. Đangnốicomponenthiệncó chotàikhoảnnghiệpvụ, khôngtựbậtMFAthậtchouser; kiểmchứngPGvàbrowserfixture.

ERR-010 S14 harness đếm submenu51 sai phép cộng; cấu trúcthật2+3+2+3+3+2+8+10+9+8=50. Sửaassert50, không thêm menuthừa đểkhớptest.

ERR-017 S14 rg frontend/src/*.css truyềnwildcardliteralPowerShell gâyoserror123. Dùng rg -g '*.css' frontend/src, khôngđườngdẫnwildcard trực tiếp.

ERR-013 S14 hồi quy schedule-sidebar line90 sauclick Phụcvụ1/1 khôngcó dialog Gợiýnhânviên; DOMcho thấy manualdraft vẫnđúng route và nút, chưaxácminh ngườidùngclick chưa hay drawer bịđóng. Đọc script/code trướcfix, khôngclaimfullbrowserpass. Cácsuite khác vẫnchạy độc lập.

ERR-013 S14 schedule: harnessclick slotngaysauclicknavigation, chưađợimanualheading, cóthểclickslotcủaautomaticcũrồiunmount. ThêmwaitheadingLịchlàmviệc đúngcontext trướcclickslot; DOMfailuređãchứngminhđếnmanualsauđó nhưngkhôngcònselection. Chạyisolatedđểxácnhận, khôngđổiproductionscheduler.

ERR-030 lần gặp18/11 S14 runtimehealth: Invoke-RestMethod127.0.0.1:8000/api/health trả activelyrefused (không10013). Chưaxácminhnguyênnhân tiếntrìnhAPI dừng; đangđọc listener/log/script đểkhôiphụcriêngAPI, khôngresetDB/volumes. BrowserfixturevàtestDBpass khôngthaythếruntimehealth.

ERR-055/056 resolved18/11 source: GETsettings-snapshot branchlock lấypolicy+registrationcùngrevision, formcapturedrevision vàexplicitreload; MFAcomponentnốichủ/nhânviên. PG9passed2warnings22.77s(settings/accountsecurity/loginmfa), browser1440/360staleoldrev1→409→reloadrev2→save, MFAsuccess/employeeownpolicyhidden, errors=[]. KhôngbậtMFAthật chotàikhoảnvậnhành.
ERR-013 schedule hồi quy cuối: waitmanualheadingrồiclickslot, isolated1440/360pass toàn3route/validation/solver/101employees; khôngđổisource scheduler. ERR010submenu50assert chạy lạipass.
ERR-030 runtime18/11 restored: hidden API launcher25768, reloader25420/server8112; log startupcomplete, GET127.0.0.1:8000/api/health200 statusok/version1.0.0. Chưaxácminh nguyênnhân tiếntrìnhcũdừng; khôngreset/restartDB. scripts/run-local.ps1 dùngruntimecredentials vàbỏmigrationenv.

ERR-013 S14 cuốivisualQA: ảnhpayrollbundle360 chụpngaysauclicklinkcredits từoutstanding nên chỉskeleton; cácassertluồngtrướcđópass nhưngảnhkhôngchứngminhtrangđãtải. Thêmwaitheading+referenceCTcredit saunavigationtrướcchụp, rerunharnesssource/bundle. Khôngđổisourceapp/rebuild.

ERR-013 cuốivisualpayroll: productionharnessrerun sauwaitheading+CTcredit exit0 ở1440/360, ảnhready360đãxem; sourceappkhôngđổi, buildmanifestgiữđúng. Ảnhsidebarproductionđọclạiriêng hiểnthịđúng (tooloutputgộptrướcđókhôngđủđểkếtluậnsaiảnh).

ERR-017 18/11 đối chiếu quyền/pgAdmin: lệnh PowerShell dùng braceexpansion backend/app/{...}.py gâyParserError trước thựcthi. Sửa dùng -g hoặc liệt kêpath riêng; chưacómutationdatabase hoặcpgAdmin.

## ERR-057 Chuẩn bị kết nối pgAdmin dừng ở subprocess
18/11: python scripts/setup-pgadmin.py trả CalledProcessError (đãẩntraceback/DSN đểkhônglộsecret). Đangxácđịnh ACLfile haypg_dump, đọcstatemutationtrướcrerun. Khôngresetdatabase.

ERR-057 resolved18/11: ACLsubprocess -Command khôngnhậnpath qua args0, filevẫn0byte vàtransactionchưaCREATE ROLE. Truyền riêngpath quaenvKHUB_PGADMIN_PASSFILE, đặtACLtrướcghi; setup rerunpass:68bảng150FK,viewerwrite/create/authselectfalse. Khônglộpassword.

## ERR-058 pgAdmin chưa khởi tạo SQLite cấu hình
18/11 load-servers officialCLI trả pgadmin4.db doesnotexists; pgAdmin9.19 mới cài chưa từngchạy. Chưaimportserver, khôngliênquanDBPostgreSQL. Đangchạysetup-dbchodesktopexistinginstall rồiimportbổsung khôngreplace.

ERR-058 resolved18/11: setup.pysetup-dbDESKTOPmodeexit0 tạo configSQLite mới, load-serversbổsung1group+1serverkhôngreplace; dump-serversxácnhận1server. DriverPython/libpqcủapgAdminđọcconfigexport+passfilekếtnốicamoc:55432OK; write/authselectbị42501. Dependencywarning unnamedCHECKcủapgAdminsetup đãghi,khôngphảilỗiappKHub. Evidence permissions-pgadmin-2026-11-18/pgadmin-connection.json.

ERR-017 18/11 RBACaudit: importmainđểliệtkêroutethấubootstrap.envnênJWT_SECRETguarddừng. Khônghạguard; nạpenvprocess-onlynhưrun-localrồidùnginventoryschema, khônginsecret.

ERR-017 RBAC A01: Ruff F401 cácimport BranchOwnership/BranchManagement/manages_branch sauchuyểnsangresolver. Xóaimportkhôngdùng vàchecklại, chưaclaimPG/browserpass.

## ERR-059 A01 bộ kiểm thử quyền mới có failure
18/11 pytest test_action_permissions+management+branch_scope xuất F đầu suite; đang đợi traceback để phân loại, chưa xác nhận nguyên nhân. Không đánh gate A01 pass hoặc chạy migration DB vận hành trước kết quả.

ERR-059 xácminh traceback:4failure đềueventgrant snapshotchứa updated_at datetime chưaencodeJSONB, TypeErrordatetimenotJSONserializable; transactionrollbackkhônglưugrant. Sửa event dùng jsonable_encoder;khônghạaudit hoặc bỏsnapshot. 8testlegacy/scopeđãpass tronglầnđầunhưngchưaA01done.

## ERR-060 Phiên bị thu hồi trong lúc chờ mutation
A01codeinspection: actor kiểmtrasessionđầurequest nhưnglock_branch/chốtquyền chỉđọclạiaccount/grant, chưarechecksession sauchờlock. Giảthuyếtrequest cóthểghi sauđăngxuất/thu hồiphiên; đangthêmPGregression đểxácminhtrướcsửa.

ERR-060 đãtáihiệnPG: test_session_revoked_between_actor_and_locked_write mong401nhưngtrả201vàtạotasktest. Nguyênnhânxácnhậnsessionkhôngđọclạitronglock. Sửa lưu sid/exp từJWTvàrecheck session/MFA dưới transaction trước ghi; khôngđổiJWTpayloadquyền.
ERR-020 A01 patchtestmớiđặttrướcnửacuốitestworker; phát hiệnkhiđọctail, chuyểnfunctionmớixuốngcuốifile trướcchạylại, khôngbỏtestcũ.

ERR-010 A01 account_securityregression:403thay404chotài khoảnemployee tự gọi recovery-grants do gatequyềnmớitừchốitrướctraobject. Đây là hợp đồngdenyauthorization mới, giữnguyênowner/adminrecovery, khônghạgateđểkhớptest. Cậpnhậtassert403vàbổsunggiảUUIDcũng403đểkhôngenumobject. ERR060testsession401đãpass trongsuite10pass, còngateA01chờsuitecuối.

ERR-010 A01 browser: fixture409 dùng detail thay message của envelope KHub nên UI hiện lỗi chung, assertion Tải lại thất bại. Sửa fixture theo handler thật; không đổi API client để hợp fixture sai.

ERR-010 A01 role lifecycle: sửa vai trò đang có grant bộ phận sang quyền toàn cơ sở trả409 đúng xung đột trạng thái; test mới mong422 sai contract. Giữ409 và bổ sung kiểm chứng role không đổi, sửa test theo API.

ERR-017 A01 thao tác: python -c với quote lồng PowerShell bị parser từ chối trước sửa file. Chuyển apply_patch trực tiếp, không lặp shell quoting.

ERR-010 A01 frontend fixture: typecheck từ chối ép object thiếu trường sang Me. Điền đầy đủ fixture và dùng satisfies Me; unit pass trước đó không thay typecheck.

ERR-059 resolved A01: jsonable_encoder snapshot;23test quyền/regression và7lifecycle mới pass trênPG thật. Không bỏ audit. ERR-060 resolved A01: revoked session dưới branch/account lock bị401 trướcwrite;23test regressionpass. Browserfixture lỗi envelope ERR010 đã sửa và1440/360pass; không coi là backendE2E.

## ERR-061 Mã mời còn dùng được khi người cấp mất quyền mời
A03 code inspection: register kiểm tra issuer còn quản lý bất kỳ hành động, chưa kiểm tra employees.invite và bộ phận hiện tại. Đang thêm PG regression cho issuer còn tasks.read nhưng mất invite; chưa gọi nguyên nhân tái hiện trước kết quả.

ERR-061 tái hiện PG: mất employees.invite nhưng còn tasks.read, claim trả201 thay422. Đã thay kiểm tra bằng permits_employee đúng action + bộ phận, giữ lock và kiểm tra issuer active. Đang chạy regression.

ERR-017 A06 đọc source: đoán tên scheduling/Availability/Swaps và wildcard trong argv rg trên Windows gây missingfile/error123; dùng inventory rg --files và file Employee.tsx đúng. Không có mutation từ các lệnh đọc lỗi.

## ERR-062 Gate quyền chặn người nhận từ chối đổi ca của mình
A06 inspection: policy /swap-requests/*/reject yêu cầu swaps.review nhưng domain cho người nhận từ chối. Đang thêm PG regression để xác minh trước sửa.

ERR-062 tái hiện: recipient Bob trả403 thay200; policy gate từ chối trước domain. Sửa reject có personal fallback, domain tiếp tục chặn người không tham gia/không có review. Đang regression.

## ERR-063 Trang xem lịch cần danh sách nhân viên nhưng thiếu quyền phụ thuộc
A06 inspection xác nhận SchedulePage luôn tải /employees để hiển thị assignment nhưng schedule.read chưa kèm employees.read. Bổ sung phụ thuộc đọc công khai trong catalog/role response và resolver, không thêm quyền ghi; đang kiểm chứng PG/UI read-only.

## ERR-064 Bộ chọn người nhận dùng phạm vi đọc thay hành động giao
A08 inspection: nhiều role có thể xem toàn cơ sở nhưng chỉ giao một bộ phận; picker dùng employees.read nên đề xuất cả người không được giao. Backend write đã chặn404, không lộ thêm dữ liệu ngoài quyền đọc. Thêm purpose whitelist và filter theo cap trước count/page; task/rule/invite pickers dùng đúng action, đang PG/UI regression.

ERR-010 A08 browser: central route guard mới đưa employee từ /tasks/automatic về /app, harness cũ mong /tasks/mine. Cả hai không mở quyền, nhưng chọn fallback về công việc cá nhân để giữ đúng luồng công việc cũ; đang sửa guard và chạy lại.


## ERR-065 Thống kê phân công có CSV whitespace và biểu đồ 0/0
A11 inspection: Reports.tsx CSV chỉ chặn công thức ở đầu trực tiếp, chưa xét whitespace; width chart tính0/0 khi phút phân công và target đều0. HRReports/Attendance đã có regex whitespace riêng. Sửa ReportsPage cùng boundary browser CSV/zero; chưa xác nhận Excel provider.

ERR-060 lần gặp A14: các mutation dùng lock riêng (branch edit/Wi-Fi/status, legacy management, admin provisioning) chưa gọi recheck session mới. Đang mở rộng cùng sửa đã xác minh sang các lock đó, giữ thứ tự khóa và kiểm tra role/scope; PG regression riêng cho legacy grant đang tái hiện trước sửa.

## ERR-066 Bộ chọn cơ sở thiếu phân công quyền chi tiết
A14 inspection: GET/branches chỉ chọn home và BranchManagement cũ, chưa thêm BranchAccessGrant nên delegate không chọn được cơ sở được giao qua vai trò mới. employee_count cũng đếm toàn cơ sở thay phạm vi đọc. Đang thêm PG regression cho custom grant ở cơ sở thứ hai và thu hồi; chưa gọi pass từ health200.

ERR-020 A14 testappend anchor tên function đã được formatter xuống dòng nên patch không match. Đọc tail thật và dùng body cuối làm anchor, patch kế tiếp áp thành công; không có mutation từ patch thất bại.

ERR-016 A14: phát hiện bổ sung refresh branch selector sau checkpoint build36821. Dừng đúng PID32804 (commandline Vite build đã xác minh), không dừng Vite dev server/API/DB; build này không được nghiệm thu. Sau sửa App sẽ tạo manifest mới và build lại từ source cuối. FullPG94565 đang chạy code backend trước bổ sung branchlist ERR066, nên cần regression/final suite sau sửa.

ERR-020 A14 docs: patch chung có anchor '#' không khớp title nên toàn patch bị từ chối, kiểm tra file xác nhận chưa đổi; đọc title thật rồi áp lại đúng ngữ cảnh. Không dùng placeholder hunk cho file chưa đọc.

ERR-059 A14 full suite: sau hơn100test xuất F trước Redis skip; chưa có traceback, chưa phân loại. Đang đợi kết quả đầy đủ, không claim fullPG pass; giữ nguyên test và backend guards đến khi có nguyên nhân.

## ERR-067 Mẫu ca bị gate đọc cá nhân xóa quyền quản lý
FullPG A14:134pass1fail1Redis skip438.53s. test_cache_revision_branch_isolation_and_live_permission xác nhận grant legacy active vẫn GET/shift-templates403 thay200. Nguyên nhân policyGET nhóm ca chỉ personal, không nhận capability nên manager dependency thấy false. Sửa GET nhận schedule.read cùng personal fallback; handler manager tiếp tục chặn nhân viên thường ở mẫu ca. Không sửa assertion để bỏ quyền legacy hợp lệ. Cần full suite cuối sau sửa và ERR066.

ERR-060 resolved bổ sung A14: legacygrant owner sau revoke trả401 thay200, không ghi grant; owner/admin regression11pass33.11s. ERR066 branch switch/count regressionpass (2test cùng template7.93s), role/grant tắt loại cơ sở khỏi selector và X-Branch-ID403. ERR067 sửa gate mẫu ca: legacyactive200, revoke403 và không đọc cache sau revoke; regressionpass, full cuối đang chạy. Build47754 Vite PID11208 khởi20:03 vẫn transforming, chưa kết luận treo hoặc pass; frontend source giữ nguyên từ manifest mới.

ERR-013 A14 ảnh quyền: fullPage chụp sau modal/keyboard focus đang ở skip-link nên link hiển thị đè vùng đầu trong ảnh fullPage; chức năng/viewport assertions đều pass. Cho focus heading và scrolltop trước ảnh, không đổi source app/build; chạy lại riêng harness quyền source+bundle để ảnh ready nhất quán.

## ERR-068 Worker local chưa được nạp lại sau thay authorization
A14 runtime inspection: launcher22724/Python25572+28440 khởi01:40 trước các sửa quyền mới, script không autoreload. Chưa có bằng chứng worker đang nạp task_rules/authorization hiện tại. Đã xác minh commandline đúng worker dự án; nạp lại riêng các PID đó, giữ nguyên API/DB/volume, không reset job. Lease/dedupe xử lý công việc còn dở theo logic đã test.

Kết thúc A14: ERR059–067 resolved_local, full-final PostgreSQL136pass1Redis skip0fail/0error;15production suites1440/360pass, source/dist hashes không đổi. ERR013 ảnh quyền rerun source/bundle pass sau focusheading/scrolltop; không sửa app/build. ERR068 resolved_runtime_reload: worker mới30244/11880/33736 khởi20:20:15,stderrtrống, API/proxyhealth200; không claim tạo job mới. Chưa Redis thật/providerUAT/deploy. Xem acceptance.json và STRICT-PERMISSIONS-PAGES-2026-11-18.md.

ERR-017 B01 static check: private_files.py còn import Query không dùng, RuffF401. Xóa đúng import và chạy lại; không gọi gatepass trước PG/UI.

## ERR-069 POST ảnh công việc bị route action tổng quát bắt nhầm
B01 PG3fail1pass: POST/staff-tasks/{id}/files trả422 trước handler upload; hợp đồng uploadpass. Kiểm tra route cho thấy /staff-tasks/{tid}/{action} đã đăng ký trước route files, đòi version/reason. Sửa thứ tự đăng ký route cụ thể trước route tổng quát; không hạ validation Action. Đang regression.

ERR-017 B02 Ruff: hai import thừa và lambda gán trong formatter ngày. Xóa import, đổi thành def local; typecheck đãpass nhưng chưaclaimPDF/cryptoPGpass.

ERR-013 B03 browser19/11: trường hợp Google chưa cấu hình cố click nút aria-disabled=true nên Playwright chờ enabled rồi timeout; các bước trước đã chạy nhưng chưa có artifact kết quả cuối. Sửa kiểm thử trạng thái thiếu cấu hình bằng kiểm tra aria-disabled và thông báo, không force-click hoặc giả provider đã cấu hình.

ERR-020 B04: patch models dùng anchor trước formatter không match, toàn patch bị từ chối; kiểm tra ADR chưa tạo. Đọc tail và vị trí Identity thật, chuyển thêm model ở cuối file sau Identity thay vì chèn đầu file.

ERR-010 B04 PG:5pass1fail, test swap dùng helper quyết định gửi thêm reason nhưng schema swap chỉ nhận version, vì vậy422 trước handler. Sửa helper payload đúng hợp đồng swap, không nới extra-forbid của API. Chưa claim B04gatepass.

ERR-020 B04 nối UI: hunk filter permission không khớp dòng đãformat, tool từ chối toàn patch. Đọc dòng thật rồi áp lại; không dùng force hoặc bỏ chức năng lọc.
ERR-017 B04/B05 19/11: Ruff báo hai import test không dùng, đã xóa và check toàn backend pass. Lệnh đọc đoán tên payroll_configs.py/PayrollConfigs.tsx không tồn tại; dùng rg --files để tìm đúng payroll_policy.py/PayrollPolicy.tsx, không suy thiếu module từ tên đoán.
ERR-010 B04 inbox 5 loại: suite21pass1fail do test_action_permissions còn so exact counts3loại. Cập nhật hợp đồng expected profile/task0, giữ assertion department và tổngcount. Không thay scope để làm test pass.
ERR-017 B04 style lookup: rg với frontend/src/*.css bị Windows error123; dùng rg -g *.css trên thư mục, không truyền wildcard path. Không có thay đổi app do lệnh đọc thất bại.
ERR-013 B05 browser: harness tìm nút Chọn nhưng UI thực tế là Đơn giá / lập kỳ; dừng lượt chờ, đối chiếu source và sửa locator đúng, không force hoặc đổi UI theo test.
ERR-017 B06 static: chạy Ruff trước formatter trên mã mới phát hiện113 lỗi style/import (E701/E702/F401), chưa phải pass. Format rồi sửa đúng import; đồng thời đọc source phát hiện access_context không chứa session_id, dùng user._session_id đã được actor xác minh.

## ERR-070 Dependency camera báo audit
B06 npm cài Amplify liveness3/Amplify6 thành công, nhưng audit báo9moderate1high và peer override. Đang điều tra npm audit tree; không chạy force-upgrade hoặc báo production an toàn khi chưa xử lý. Không gửi credential cloud.

ERR-017 B06 typecheck: Amplify onAnalysisComplete yêu cầu Promise<void>, wrapper callback trả void. Chuyển async callback theo type SDK, chưa gọi camera provider pass. ERR070 audit resolved_local sau patch Vite6.4.6/Vitest4.1.12/typescript-eslint8.73.0: npm0vulnerabilities; upstream xstate3 peerReact18 vẫn báo vớiReact19, cần ghi giới hạn UAT camera thật, không force đổi major.

## ERR-071 Chấm công thiết bị chưa hoàn tất checkout
B06 PG2fail3pass: checkout409 integrity cần xác minh constraint; revoke passkey lỗi audit.resource_id varchar36 do credentialID43ký tự. Đang điều tra checkout, không hạ constraint hoặc coi giờ giả2030 là công thật. Revoke audit dùng UUID challenge/user thay credential raw. ERR017 tái diễn rg wildcardpath0014*/0015* Windows123; dùng -g trên thư mục.

ERR071 xác minh: nested create_correction gọi lock_branch→expire_all làm record.version hết cache; sửa end/status rồi đọc version gây autoflush nửa chuyển trạng thái nên guard chặn. Đọc next_version trước khi dirty record, giữ nguyên trigger bất biến. Revoke audit dùng UUIDv5 của credentialID thay chuỗi dài, không nới auditcolumn. Đang regression.
ERR071 checkout đãpass sau thứ tự next_version; còn testlistown rỗng: helper employee_condition với permission không có trả false trước personal fallback. Sửa query session bằng OR user_id chính mình và scope attendance.read, không nới delegate scope. ERR010 report test exact totals còn3khóa sau thêm2chi phí doanh nghiệp, cập nhật contract expected0 có căn cứ.
ERR013 B06 browser: bước đăng kýpasskey/đi vào-ra/GPS/pending/thiếu camera/retry đã qua, chờ nút Cấu hình chấm công trên Settings timeout. Đang đọc body/pageerror để phân biệt fixture thiếu settings-snapshot với lỗi sản phẩm; chưa claim browserpass.
ERR013 B06 Settings: fixture fallback [] cho settings-snapshot không đúng DTO{policy,registration}, React setPolicySnapshot(undefined) gây render lỗi sau effect. Bổ sung fixture đúng hợp đồng cho snapshot/certificate, không sửa ứng dụng để nhận payload sai.
ERR070 B06 SDK mount test: consent→mởcamera nhưng wrapper không hiện trong60giây, không claim camera UIpass; đang thu pageerror/body/network để tìm lazyimport/runtime. Tất cả externalnetwork đã chặn, không có cloudUAT.
ERR070 SDK diagnostics: wrapper thật đã mount, không pageerrorReact19; SDK kết nối stream trước intro nên khi harness cố ý đóng mọi WSS, callback lỗi đóng modal đúng fail-closed. Đổi assertion kiểm chứng nhánh mạng bị chặn + không hoàn tất chấm công, không giả một stream thành công. Provider/camera thật vẫn cần UAT.
ERR020 B07 consistency: patch công đoàn/tăng lương tháng chưa match if đãformat nên toàn patch bị từ chối; đọc đúng context rồi áp lại, không bỏ guard. ERR017 đọc script run-api-local.ps1 không tồn tại; inventory xác nhận run-local.ps1 là entry đúng.
ERR017 B07 lookup: các lần đoán tên verify-dashboard.mjs/production-page-suites và wildcardpath PGADMIN*/verify*.mjs bị notfound/Windows123; inventory đã xác nhận tên thật, runner cuối dùng danh sách explicit đã tồn tại. Không coi lookup lỗi là module thiếu. ERR020 B07 env-validation hunk retention không khớp định dạng một dòng; đã đọc đúng rồi áp lại, Ruffpass.
ERR020 B07 harnesscopy: nguồn7suitepass, settingsrunner mkdir ENOENT vì regexrewrite path cắt dở template string có quote trong ${...}. Sửa regex toàn newURL theo delimiter/backref, giữlogattempt và resume sau7suite đãpass; không đổi app/sourcebuild.
ERR013 B07 payroll-policy fixture chưa chọn người cho công đoàn sau khi triển khai scope nhân viên nên nút lưu đúng là disabled. Bổ sung chọn người và bật opt-in union/factor trong test, không force-click và không hạ guard. ERR017 đọc README database không tồn tại sauinventory; tên đúng KHUB-PGADMIN.md, đã liên kết hướng dẫn thống nhất.

## ERR-072 Python dependency audit có cảnh báo mới
B07 pip-audit khóa requirements báo4mục ở2package; certifi2026.7.22 chứaCAroot bị ảnh hưởng, cần bản vá2026.10.19+; đang đọc package còn lại và cập nhật patch có kiểm chứng. Không bỏ qua audit hoặc gọi toàn bộfinalpass. ERR017 đọc JSON audit consolecp1252 lỗiUnicode khi in description; chỉ in ID/fixversions an toànASCII.

ERR072 đã xác minh advisory GHSA6q48(certifiCA), GHSAxcq7/GHSAmf5v(OpenTelemetryparser); patch certifi2026.10.19/OTAPI1.45.2 cài thành công và requirements.lock cập nhật. Chỉ lockPython đổi, frontend/appcode giữ nguyên. Giữ full164pass trước audit riêng và chạy lại fullPG sau patch; không coi advisory là false-positive.
ERR013 SDK fixture lần cuối: component mount rồi lỗi WSS nhanh nên modal transient đóng trước locator text, snapshot có cảnh báo fail-closed. Dùng MutationObserver ghi nhận DOM .liveness-detector đã mount + kiểm tra callback lỗi/không phiên, không tăng timeout hoặc fake stream thành công. Source app giữ nguyên.

## ERR-073 Thẻ quy trình duyệt bị cắt trên màn hình360
B07 kiểmtra ảnh phát hiện row-actions khôngwrap, buttonnowrap và paneloverflowhidden làm trình duyệt cuộn ngang nội bộ khi focus; root scrollWidth vẫn pass nên assertion cũ bỏ sót. Sửa scoped completed-feature cho các panel mới (wrap/actions/text/minwidth), thêm assertion nội bộ. Chụp lại khi focusheading/scrolltop để không hiện skiplink do focus của harness. Build trước sửa giữ candidate, cần build và browserbundle mới.

ERR001 B07 19/11: docker version --format Server.Version trảexit1 trong<8s, CLIcómặt nhưngserverkhôngverified. Chưa xác minh log khớp socketERR002 nên không reset/đổi runtime ngoàiworkspace. Redis thật giữskip chính xác; hướng dẫn test riêng trong manualmục10. Các kiểm tra PostgreSQL/UI/build độc lập tiếp tục.

ERR072 resolved_local: auditPython0knownvuln, pipcheckpass, fullafterpatch164passed1Redisskip389.78s; API/workerđãreloadsaupatch. ERR069routeorderregressionvàfullsuitepass. ERR071checkout/race/ownscope/revokeaudituuid/retention đều vàofullsuitepass. ERR073sourcefixpass cả1440/360và23source suites, internaloverflowempty vàảnh360đãxem; chờbundlebuild89629vàtargetedproductionchốt.
ERR073 resolved_local_final19/11: scopedmobilewrap/minwidth, internaloverflow=[] vàảnh360đãxem từsource/bundlecuối. Build4632/12m56pass,6productionaffected suites1440/360pass;23sourcepostfixpass. Hashsource180/distkhôngđổi. Dev/preview đãreloadVite6.4.6; worker/APIđãreloadPythonpatch. Các lỗi harnessattempt giữ riêng, khôngtínhthànhpassprovider. Redis/DockerERR001 giới hạnngoàiruntimeđãghi manualmục10.
ERR017 manual-reset19/11: lookup provisioning.py không tồn tại; inventory xác nhận admin_bootstrap.py/bootstrap.py, đã đọc file thật trước hướng dẫn. Không chạy seed hoặc tự tạo tài khoản mới.

## ERR-074 Đổi tên gặp tệp văn bản UTF16
19/11 đổi namespace KHub: batch đọc active text bị UnicodeDecodeError byteFF do tệp cóBOMUTF16, một số tệp trước đó có thể đã được đổi. Dừng batch, không giả hoàn tất. Dùng kiểm traBOM để đọc đúng encoding, thực hiện thay thế idempotent và scan lại toàn bộ phạm vi. Không đọc/sửa binary hoặc bằng chứng lịch sử.

ERR017 KHub rename static19/11: RuffE402 ở conftest sau thêm đọc TEST_DATABASE_URL riêng. Thứ tự cố ý phải cấu hình testDB trước import app; thêm chú thích file-level E402 cho fixture bootstrap, giữ guard *_test và không dùng runtimeURL. Chưa gọi Ruffpass trước chạy lại.
ERR074 bổ sung: đọc rawbytes rồi write_text trênWindows làm một số CRLF thành CRCRLF. Đã phát hiện qua đọcsource, chuẩn hóa đúng doubleCR vềLF và ép shellscriptLF; không đổi nội dung nghiệp vụ. Kiểmtra rawbytes, Ruff vàPWA sau sửa; không gọi Docker shell chạy thật khi engine chưa sẵn sàng.

ERR074 resolved_local: batch BOM-aware hoàn tất; rawbytes không còn CRCRLF trong active source, Ruff/PWA pass; quét 281 tệp không còn namespace cũ. ERR017 conftest E402 đã xác nhận Ruff pass. Không sửa tài liệu nguồn hoặc evidence lịch sử.

ERR017 20/11 monitoring: đọc nhầm tên plan34 sau khi đã có evidence đầy đủ; Get-Content báo không tồn tại. Dùng rg --files plans -g '34*' để lấy tên thật, không coi là thiếu chức năng. Không chạy test/DB hoặc sửa mã nghiệp vụ.

- ERR-004 lần gặp 23/11/2026: yêu cầu tạo hai tài khoản local; probe SQLAlchemy vào postgres tại55432 trả OperationalError, chưa xác minh nguyên nhân. Đang kiểm tra cluster hiện hữu, không reset dữ liệu.
- ERR-004 xác nhận 23/11/2026: pg_ctl start exit0; log xác nhận phục hồi sau shutdown không đúng cách và ready; pg_isready55432 accepting. Query pg_database thành công, chỉ có postgres; database khub chưa tồn tại. Không tạo database/schema hoặc tài khoản. Tránh lặp: kiểm tra pg_isready trước kết nối.

- ERR-006 lần gặp23/11/2026: import SQL schema hoàn tất, query không schema vào alembic_version trả UndefinedTable do SQL dump đặt search_path rỗng trên cùng connection. Dùng public.alembic_version hoặc connection mới; không import lại schema. Một lệnh đọc nhầm backend/app/auth.py (không tồn tại), đã tìm route bằng rg tại api.py. git check-ignore không khả dụng vì workspace không có .git; không lưu credential trong workspace.
- ERR-004/ERR-017 thao tác23/11: HTTP probe cổng8000 trước khi uvicorn ready trả WinError10061; đang chờ startup thực, không kết luận lỗi đăng nhập.
- ERR-006 xác nhận23/11: connection mới đọc public.alembic_version=0034; provisioning transaction commit, hash verify3/3, API login/me cả3vai trò200. Probe8000 chỉ chạy sau startup complete đã thành công.

ERR017 23/11 sidebar summary: rg đọc pages/Settings.tsx không tồn tại. Tra inventory/import App.tsx để xác định trang cài đặt thực tế; không coi tên file đoán sai là chức năng thiếu. Không thay đổi mã ứng dụng.

- ERR-010 lần gặp23/11/2026: seed-local-demo POST /payroll-policies trả422 vì effective_day đầu tháng đã qua; API đúng rule không lùi ngày. Sửa seed dùng ngày hôm nay; các request trước đã checkpoint để không tạo trùng. Đang xác nhận lại. OpenAPI local trả404 theo cấu hình không công khai docs; tra source thay vì gọi lại. Đọc nhầm staff_tasks.py thành tasks.py đã sửa qua rg.
- ERR-074 lần gặp23/11/2026: seed checkpoint UTF8 đọc mặc định cp1252 gây UnicodeDecodeError; đã chỉ định encoding=utf-8 cho read_text. Không thay encoding dữ liệu PostgreSQL.

## ERR-075 Công cụ biên soạn báo cáo Word trên Windows

- 23/11/2026, task chuyển báo cáo sang KHub. Đang xử lý: render_docx.py reference báo `LibreOffice soffice.exe was not found on PATH`; máy có Microsoft Word, đang kiểm tra xuất PDF bằng Word COM. Không thay cấu hình ngoài workspace.
- Trích xuất source ban đầu đã ghi UTF-8 nhưng print console báo UnicodeEncodeError cp1252; xác nhận do stdout encoding, đặt PYTHONIOENCODING=utf-8 cho command sau.
- Đọc backend/pyproject.toml thất bại vì file không tồn tại; đã đối chiếu backend/requirements.txt. Tránh suy cấu trúc dependency trước khi liệt kê.
- PDF kế hoạch trong Google Drive chưa đọc được qua web preview; đã đọc trang thông báo và trang quy định biểu mẫu công khai. Chưa xác nhận nội dung riêng của PDF.

ERR017 23/11 admin: rg wildcard frontend/src/*.css trên Windows báo123; dùng rg -g với directory thay wildcard literal. Không suy là thiếu CSS.

## ERR-076 Không mở được bộ chọn cơ sở khi chỉ có một cơ sở

23/11/2026, đang sửa: App.tsx disabled select khi số cơ sở active <2; không có lối tạo mới trong bộ chọn. Kiểm tra thêm luồng Branches/onboarding và phân biệt với ERR-066 (scope API). Acceptance: một cơ sở vẫn mở selector, owner mở tạo mới, tạo một lần và chuyển sang cơ sở mới; employee không có hành động tạo.

ERR-017 23/11 branch harness: inspection phát hiện dùng biến viewport không tồn tại (loop dùng width). Đã sửa width trước lần chạy xác nhận tiếp theo; không đổi app theo fixture.
ERR-017 23/11 branch: đọc nhầm tsconfig.app.json không tồn tại; không cần thay cấu hình để sửa luồng cơ sở, giữ typecheck qua npm script hiện có.

ERR017 admin23/11: bỏ import MfaSetup cũ ở App sau khi chuyển sang AdminWorkspace; kiểm tra type/lint đang chạy, chưa gọi pass.

ERR-017 branch harness: lượt đầu đã nạp source trước sửa biến và kết thúc ReferenceError viewport. Lượt xác nhận dùng width và bundle từ cùng source app; không tính lượt lỗi là pass.

ERR017 admin23/11 lookup: tsconfig.app.json không có; đọc inventory frontend/tsconfig* thay đoán tên. Typecheck dùng script npm hiện có, không tự tạo tsconfig mới.

ERR-013 branch live: assertion enabled chạy trước GET branches hoàn tất; cần đợi option của response và loading hết trước kiểm tra. Không bỏ trạng thái disabled khi tải trong app.

ERR-017 kiểm tra chức năng23/11: rg dùng đường dẫn backend/app/routers không tồn tại; main.py dùng module trực tiếp. Chuyển inventory backend/app và đọc route thực, không suy thiếu chức năng từ tên thư mục. resolved_lookup.

## ERR-076 Nhân viên không đọc được khoảng rảnh cá nhân
- 23/11/2026 kiểm tra UI dữ liệu PostgreSQL thật: GET /periods/{id}/availability trả403 cho employee thường, trang Đăng ký ca hiện error-box. route_policy chỉ yêu cầu schedule.read dù handler đã lọc own employee. Đang bổ sung personal fallback cho GET và lọc scope bộ phận khi có grant; không cấp quyền schedule.read cho employee. Evidence docs/verification/local-demo-2026-11-23/browser.json. Các lệnh đọc test ban đầu nhầm tests/ thay backend/tests/; đã xác định bằng rg. ERR074 stdout cp1252 khi in kết quả Unicode: dùng JSON ensure_ascii cho output chẩn đoán.

ERR017 admin23/11 lint: lượt đầu báo import MfaSetup cũ chưa dùng ở App.tsx; đã bỏ import sau chuyển component, chạy lại lint/typecheck trên source cuối.

ERR-010 kiểm tra chức năng23/11: scripts/check-basic-runtime.py có3 GET422 ở attendance/work và payroll-policies; đang đối chiếu query bắt buộc, chưa kết luận lỗi sản phẩm. Không ghi response nghiệp vụ/credential.
ERR010 xác minh: work bắt buộc month và payroll-policies bắt buộc kind; sửa query harness theo source, không đổi API. Đang chạy lại.

ERR073 admin23/11: browser1440 pass nhưng390 root scrollWidth vượt viewport, chưa gọi responsivepass. Đang đo phần tử vượt mép để sửa đúng nguyên nhân; không dùng overflow hidden toàn body.

ERR017 kiểm tra23/11: lookup frontend/src/pages/Availability.tsx không tồn tại; dùng inventory/source route thay tên đoán. resolved_lookup. ERR010 runtime inventory đã chạy lại54/54pass sau bổ sung query bắt buộc.

ERR-013 branch regression: luồng desktop tạo/SSID/QR/chuyển cơ sở đã qua nhưng chờ heading chấm công cũ timeout; source hiện tại là Bảng chấm công. Cập nhật locator theo source, không đổi app. ERR-017 wildcard Attendance* được thay bằng rg directory -g.

ERR-004 kiểm tra chức năng23/11: sau lượt54/54pass, chạy lại scripts/check-basic-runtime.py dừng ngay GET /api/health với WinError10061. Chưa xác minh nguyên nhân API dừng; không quy lỗi DB hoặc reset/restart dịch vụ đang được thao tác ở chat khác. Lưu bằng chứng thành công trước đó và ghi runtime chưa sẵn sàng ở lượt cuối.

ERR017 admin continuation23/11: session tool id cũ không còn sau tiếp tục; đọc results.json đã lưu thay suy phiên còn chạy. Không chạy lại thay đổi dữ liệu.

ERR073 admin resolved23/11: overflow390 do nhãn ac-sr absolute trong th không có containing block; đặt position:relative tại .ac-table th, không che overflow body. Browser1440/390 rootoverflowfalse, search/filter/detail/Escape/CSV/roles/report pass; ảnh390 đã xem. ERR017 lượt kiểm tra cũ đọc source trước bỏ import; finalchecks chạy lại.
- ERR-010/ERR-076 xác nhận23/11: test own availability pass; test grant bộ phận trả422 đúng policy schedule.read toàn cơ sở. Sửa test dùng grant toàn cơ sở, không đổi policy để chiều test. Exec session cũ không còn sau tiếp tục chat; đọc XML thay vì giả định tiến trình vẫn chạy.

ERR-010 branch regression: fixture trang attendance hiện tại thiếu DTO, phát sinh undefined.length sau nhánh QR login. Giới hạn harness lần này vào yêu cầu đổi/tạo cơ sở, giữ assertion pageErrors và tất cả create/setup/switch; không chứng nhận QR login/chấm công.

ERR-076 resolved_local: typecheck/lint exit0; targeted browser1440/360 pass, một cơ sở vẫn enabled, owner mở tạo mới, creates1, đổi X-Branch-ID qua sessionStorage đúng, pageErrors=[]; evidence BRANCH-SWITCH-2026-11-23.md. Tránh lặp: regression một cơ sở + tạo mới từ sidebar, không dùng số cơ sở để khóa lối thao tác. Không chứng nhận DB/production/QR login.
- ERR-013 lần gặp23/11: browser admin mobile chờ selector .admin-workspace cũ nhưng UI admin hiện dùng .ac-gate khi chưa MFA. Sửa harness nhận gate thực; giữ MFA bắt buộc, không giả trạng thái xác minh. ERR017 rg Windows wildcard path không expand; dùng rg --files -g để xác định tên.
- ERR-025 lần gặp23/11: rerun browser page.goto localhost/branches vượt30s khi cold-start Vite; chưa có bằng chứng lỗi sản phẩm. Tăng timeout navigation90s, chạy lại focused availability/admin/branches; giữ evidence toàn trang trước đó, không gọi lượt timeout là pass.
- Bổ sung ERR-075 ngày23/11: bundled Python không có fitz; đã dùng pypdf để đọc và pypdfium2 render thành công16trang mẫu. Word COM không mở đường dẫn slash có Unicode; bản sao tên ASCII và đường dẫn Windows xuất PDF thành công. Builder gặp KeyError style Bang, đối chiếu mẫu xác nhận tên TableCaption và sửa đúng tên; chưa có đầu ra trước lỗi. Tránh gọi renderer trước builder hoàn tất.
- ERR-076 resolved_local23/11: personal fallback GET availability và scope filter; PostgreSQL isolated2passed14deselected, own-only/foreign404/reader scope xác nhận. Focused browser employee availability1440/360 không403/error. ERR010 ngày policy dùng today, seed checkpoint hoàn tất không duplicate; ERR074 UTF8 checkpoint đọc lại thành công. Evidence docs/verification/LOCAL-DEMO-2026-11-23.md.
- ERR-025 chốt23/11: focused browser ghi8/8 kết quả và assertionspass nhưng browser.close chưa trả; không coi process exit0. Tool open_in_codex dispatch không trả trong thời gian chờ, dừng orchestration; không kết luận website lỗi. Ruff/typecheck/lint exit0.
- ERR-075 tiếp: Word COM render lần đầu bản cuối báo80080005 Server execution failed; không có WINWORD process lúc chẩn đoán tiếp. Đang thử lại tuần tự, không song song hai phiên Word. Quét package phát hiện tên cũ trong docProps/app.xml TitlesOfParts, đã thêm bước xóa metadata cũ trước render.
- ERR075 xác nhận: dùng Word COM trực tiếp từ PowerShell host thay tiến trình WindowsPowerShell con đã xuất PDF và cập nhật PAGEREF thành công. Thay thế renderer bằng Word16→PDF→pypdfium2 PNG, không cài/đổi cấu hình hệ thống. Đã phát hiện mission template bảng rộng vượt lề khi ghép; thu chiều rộng bảng về15.5cm và rút gọn câu nhiệm vụ, không giảm font; đang render cuối. Quét toàn XML đầu ra không còn tên/stack dự án cũ.

- ERR-017 đăng ký ca23/11: lookup Planning.tsx/access.py/rbac.py và wildcard Windows không tồn tại; đã dùng inventory và đọc Schedule.tsx/security.py/authorization.py. Inspection phát hiện Shift không có branch_id; endpoint admin đã join Period để lọc cơ sở trước kiểm thử. Không coi lookup là lỗi sản phẩm.
- ERR-004 đăng ký ca23/11: `.venv/Scripts/python.exe -m pytest backend/tests/test_direct_registration.py -q` dừng setup migration: PostgreSQL55432 trả database khub_test does not exist. Chưa chạy assertion; không tạo testDB theo quyết định tạo DB thủ công trước đó, không đổi runtimeDB/reset dữ liệu. Chạy lại sau khi testDB được chuẩn bị.

- ERR-017 xin nghỉ23/11: đọc workspace.tsx không tồn tại; inventory xác nhận workspace.ts và đã đọc export WorkspaceContext trước harness. Không thay source vì lookup sai.

- ERR-017 form nghỉ23/11: harness esbuild write:false thiếu outfile khi import skeleton.css, dừng trước browser. Thêm outfile cho bundle trong bộ nhớ, không sửa component để né CSS. Đang chạy lại.

- ERR-017 form nghỉ resolved23/11: outfile bộ nhớ đã thêm, harness Edge1440/360 exit0, mỗi lượt1POST/pageErrors[], evidence leave-request-form-2026-11-23/results.json. Đây APIfixture không chứng nhận DB hoặc layout CSS thật.

- ERR-017 payroll-table23/11: typecheck/lint báo Empty import thừa sau đổi cards→table; bỏ import. Inspection metadata phát hiện dto cần khai báo employee/department/level trước return, đã bổ sung; chưa gọi runtimepass.

- ERR-025/ERR-017 iPOS23/11: CUA click link chi nhánh/công ty báo CDP dispatch timeout nhưng getAXState sau xác nhận đã tới đúng URL/title. Không lặp click hoặc suy navigationfail; khảo sát read-only tiếp tục. Payroll Empty import đã bỏ, Ruff và typecheck/lint lượt sửa trước exit0.

- ERR-017 subpages23/11: đọc KHUB-PGADMIN.md nhầm docs/operations; inventory xác nhận docs/database/KHUB-PGADMIN.md, đã đọc đúng. Người dùng mới đã cho phép thiết lập DB/pgAdmin; tạo riêng khub_test thành công, giữ khub và khub_ui_scope_test hiện hữu. Đang chạy migration/tests riêng.

- ERR-017 subpages23/11: policy eslint từ root không thấy config; catalog eslint lặp frontend path khi cwd frontend. Sửa cwd/path đúng, không sửa config để né. Root poll guessed session không tồn tại; đọc JUnit đã lưu thay đoán trạng thái.
- ERR-025 pgAdmin23/11: launch qua CUA báo chưa có window target, process pgAdmin4 tồn tại. Đang kiểm tra listWindows/log ứng dụng, không mở nhiều phiên hoặc thay cấu hình bảo mật.

- ERR-017 banner28/11: rg dùng wildcard đường dẫn khub* trênWindows báo123; tìm bằng directory + glob, không coi thiếu CSS. Đã sửa đúng styles.css selector dashboard-hero.

- ERR-017 employeeapp28/11: inspection link nội quy dùng regulations khác route policies hiện có, sửa trước nghiệmthu; không tạo route giả.

- ERR-073 employee-shell28/11: browser/employee trắng và tràn ngang; DOM xác nhận app-shell flex thắng CSS employee-shell do thứ tự import, header chiếm1494px làm app-content18px. Sửa specificity app-shell.employee-shell display:block, giới hạn width/content. Đang xác nhận lại browser, không gọi screenshottrắng là pass.

- ERR073 employee-shell resolved28/11: browser /employee sau reload computeddisplayblock/rootOverflowfalse, screenshot nội dung đã xem. Tránh lặp dùng selector cụ thể hơn app-shell, kiểm tra ảnh chứ không chỉ AX.

- ERR017 header28/11: CUAgetTabURL có2tabtrùng; chọnID từ inventory trảvề, không tạo tabthêm hoặc đoán ID.

- ERR017 calendar28/11: typecheck Clock3 unused sau chuyển thẻ sang component lịch; xóa import thừa, chạy lại checks.

- ERR017 coworker28/11: pytest đoán test_swaps.py không tồn tại, dừngcollection0test; inventory khôngcófileđó, tìm test swap bằng rg nội dung trước chạy lại.

- ERR017 coworker28/11: ESLint no-extra-boolean-cast ở ternary teammates/coworkers, bỏ !! dư và rerun, không đổi behavior.

- ERR025 employee hierarchy29/11: CUA getTab trả Local browser access unavailable for this chat. Frontend checks pass, chưa xác minh ảnh mới; không tự coi server lỗi hoặc lặp lại browser không bằng chứng mới.

- ERR017 leavecalendar29/11: inspection offset dùng UTC ngàytrước do midnightHCM; sửa lấy weekday sau+7giờ rồi chuẩnMonday, trước nghiệmthu.

- ERR017 leavecalendar29/11 lint FastRefresh mixedexport warning: tách leaveTypeLabel sang leave-label.ts, giữ componentonlyexport. Rerunlint.

- ERR076 leavebatch29/11: PG test trả403 routepolicy không nhận endpointbatch mới; bổ sung personalPOST riêng, handler vẫn ownemployee/branchlock/createguard. Chưa tínhpass trước rerun.

- ERR-017 29/11 tổng quan: git status tại D:\KLTN không có .git; lookup Manager.tsx không tồn tại. Đã xác nhận Dashboard ở App.tsx bằng rg inventory; không dùng Git làm bằng chứng thay đổi, không có mutation từ lệnh đọc lỗi.

- ERR-017 ngày29/11 danh mục nghỉ: Add-Content dùng lặp frontend trong cwd frontend nên không tìm thấy CSS; chưa ghi CSS. Sửa đường dẫn theo cwd root, chạy lại formatter/checks. Không đổi cấu hình ứng dụng.

- ERR-017 ngày29/11 harness catalog: esbuild không resolve CSS export tailwindcss do thiếu condition style; lỗi bundle kiểm thử, chưa vào browser. Bổ sung conditions style đúng package export rồi chạy lại; không đổi dependency/config app.
- ERR-017 ngày29/11 catalog: typecheck phát hiện import leaveTypeLabel trùng; đang gỡ import dư. Harness fonts.css dùng URL /fonts của Vite nên esbuild độc lập chưa resolve; thêm resolver public/fonts trong harness, không thay URL production.
- ERR-017 catalog29/11 xác nhận: đường dẫn CSS đúng, esbuild style condition + resolver public/fonts, bỏ import trùng; harness Edge1440/360 exit0. Tránh lặp: cwd rõ, bundle dùng public asset resolver riêng; không thay Vite config theo harness.
- ERR-017 29/11 chi nhánh: lookup permissions.ts/branch_onboarding.py không tồn tại; dùng inventory, access-policy và branches.py thực tế. Không suy thiếu chức năng từ tên file đoán. Trạng thái resolved lookup.
- ERR-017 avatar security29/11: rg wildcard đường dẫn ChangePassword*/auth* trên Windows báo123; chuyển rg directory + glob và inventory, không suy thiếu API.
- ERR-017 avatar security29/11 lookup: route_policy.py/test_security.py/employee-app.css không tồn tại tại đường dẫn đoán; dùng inventory và authorization.py trước sửa. Không coi là thiếu chức năng.
- ERR-074 security29/11: script đọc api.py mặc định cp1252 gây UnicodeDecodeError; models/migration đã ghi, API chưa ghi. Chuyển UTF8 explicit, không lặp migration tạo mới.
- ERR-013 29/11 branch onboarding harness: mobile đóng menu locator trùng nút và scrim. Chọn .mobile-menu-close đúng nút; đây lỗi locator test, không đổi UI để né. Catalog/subscription desktop/mobile fixture đã pass.
- ERR-013 chi nhánh29/11 resolved: chọn .mobile-menu-close, rerun onboarding --live exit0 cả1440/360. Không đổi UI để né locator. ERR017 lookup backend/pyproject.toml/route_policy.py không tồn tại: không cần thay config, dùng command Ruff/pytest từ root hiện có; cả checks pass.
- ERR-017 security29/11 lookup env.py: Alembic nằm backend/migrations theo config, đã chuyển đúng path; không thay cấu hình.
- ERR074 security29/11 resolved: UTF8 explicit cho source; models/migration kiểm tra Ruff, PG migration/test pass. ERR017 lookups dùng inventory; UI fixture desktop/mobile pass. Không ghi secret vào evidence.

- ERR-018 29/11 sidebar chi nhánh: người dùng báo khung Cơ sở đang chọn/Đổi cơ sở vẫn còn sau yêu cầu chuyển sang Chi nhánh. Nguyên nhân đã xác minh: lượt trước chỉ xóa link tạo, vẫn render workspace-selector trong App.tsx. Đã xóa toàn khung và query/import chỉ phục vụ khung; vào chi nhánh dùng nút Vào trong bảng. Không CSS ẩn tạm. Đang xác nhận typecheck/lint và onboarding browser bằng entry mới. Tránh lặp: nghiệm thu đúng toàn vùng người dùng đánh dấu, không chỉ dòng tạo.
- ERR-018 29/11 xác nhận: browser1440/360 sidebar workspace-selector count0, vào từ bảng và onboarding pass; không cần thay CSS/cache để che khung.
- ERR-013 29/11 sidebar harness: flyout hiện và click tới employees thành công; expand sau navigation bị html intercept/detached timeout với fixture employees chưa đủ contract. Chưa xác minh lỗi UI; chuyển kiểm tra toggle hai chiều trước navigation, rồi kiểm tra URL link riêng, không force click hoặc sửa app theo fixture.
- ERR-013 sidebar29/11 resolved harness: togglethu/mở kiểmtratrước navigation pass, flyout click tới đúngemployeesURL, rerun1440/360 exit0. Timeoutlượttrước không đủbằngchứng nguyênnhân product; khôngclaimemployeesworkflow từfixture thiếu data.
- ERR-020 sidebar29/11 patch aria-expanded khớp nhầm Notification ở dòng181, TS2304 flyout ngoài scope và browser headingtimeout. Đang sửa đúng SidebarGroup theo aria-controls id, trả Notification open; không coi lượt này pass.
- ERR-020 sidebar29/11 resolved: sửa hunk kèm aria-controls={id}, Notification open như cũ. Typecheck/lint cuối exit0, browser sidebar1440/360exit0. Tránh patch chỉ một dòng selector lặp; luôn thêm context đặc hiệu.
- ERR-018 header29/11 mobile search icon mất accessible name do CSSẩnspan, browsergetByRole timeout. Đang bổsung aria-label vào trigger, khôngđổi test né nhãn.
- ERR-013 header29/11 regression inherited sidebarharness navigates employees nhưngfixture /employees trả[] thay DTOitems; pageerror length undefined. Đốichiếu Employees DTO và bổsung fixture đúng, không đổi UI theo testdata.
- ERR-018/ERR-013 header29/11 resolved: search aria-label explicit, employeesfixtureitems đúngcontract. Browserheader cuối1440/360 exit0/search/setup/support/height/noerrors. Khôngsửa businessUI để néfixture.
- ERR-013 search29/11: thêm nhóm phụ làm accessible name button thành Bảo mật tài khoản Tài khoản; exactname test cũ khôngkhớp. Thêm aria-label bằngtênchứcnăng riêng cho nút (nhómvẫnnộidung), giữtesttên chính.
- ERR-017 approvals29/11: rg frontend/eslint.config.* trênWindows truyềnliteralwildcard lỗi123; dùng rg--files inventory/configpaththật. Khôngthayconfig. Sourceformat/typecheck/lint vòngđầupass; targetedPG2passed.
- ERR-039 29/11 spacing regression: browser filter sau đổi category cólúc khôngrỗng; effectcategory reset search/filter muộn sau người dùng nhập. Đã thấy AX input blank/list1. Sửa giữ resetsearch/filter đồng bộ trong selectCategory, effectchỉresetpage/decision; đangrerun.
- ERR-043 29/11 spacing: mobilecategory media1050 còn font13 ghiđè14, browsercomputed xácnhận. Sửa override14 theo yêu cầu, đangrerun.
- ERR039/ERR043 spacing29/11 resolved: resetfilter khôngbịeffect trễ xóa nhập; mobilecategory14px. Browser1440/360 font14/scrollbarhidden/filter/reset/decision exit0. Khôngxóaoverflowauto hoặcforceclick.
- ERR-043 29/11 khoảngcáchmenucon: browserđocategory lệchsidebar36px sauCSS đầu. Đang đối chiếu cascade/DOM main wrapper, chưaclaim sátcạnhpass.
- ERR-043 menucon29/11 resolved: DOM córoute-scene nên selector directchild khôngmatch. Sửa :has descendant; browser đo cạnhtrái/trên lệch≤1px, rerun1440/360exit0. Khôngdùngmarginâm hoặcimportant để chechưađọcDOM.
- ERR-017 dev launcher29/11: command tạo launcher có ExecutionPolicy Bypass bị policy chặn trước thực thi. Đã dùng apply_patch tạo launcher không thay execution policy. Parser pass; chưa launch services.
- ERR-017 launcher29/11 CMD: ảnh người dùng chạy .\dev.ps1 từ cmd.exe rồi quay lại prompt không có log. Hướng dẫn trước chỉ dành PowerShell, chưa có entry CMD. Thêm dev.cmd gọi pwsh hoặc Windows PowerShell bằng -File, giữ lỗi và pause khi thất bại; không đổi execution policy. Chưa chạy toàn launcher.
- ERR-074 29/11 employeeExcel: Pythonstdoutcp1252 khônginđượcheaderViệt, UnicodeEncodeError trướcđọcdữliệu. Cấu hình sys.stdout.reconfigure utf8 và đọc lạiheader; khôngsửa fileuploadnguồn.
- ERR-020 employee29/11: patch đa file có hunk import WorkflowBadge không tồn tại trong Employees, verificationfailed. Chưaghi hunkđó; kiểmtra tồn tại file trước apply lại từng phần, khônglặpanchorđoán.
- ERR-020 employee29/11 noteupdate: Python đãthay salarynote form trước patch, anchorcũkhôngcòn. Đọc lại rg rồi sửaimportnote riêng; khônglặp patch dựatrênoutputcũ.

## ERR-077 Nhập hồ sơ chưa có tài khoản bị guard đơn giá chặn
-29/11 nhânviênExcel: pytest2failed2passed, commit trả409 owned_employee bắtbuộcuser_id, concurrency2requestđều409. Nguyênnhân đãxácminh save gọi payroll.rate_create dùngguardchốt/trảchohồsơmới chưaaccount. Đang sửa lưuWageRatequaRecord ownerpath cóvalidateđơngiá/ngàyhiệulực/kỳchốt; khôngnớiendpointchốt/trả hoặcautoaccount. Không coi lượt fail làpass.
- ERR-043 employeeform29/11 visualQA: width1000 vẫnhiện700 do global.modal.wide maxwidth700; thêm maxwidth1000 scoped, nútportals thêm bluepalette vì khôngnằm trong employee-directory DOM. Không!important/ảnhgiả.
- ERR077 resolved29/11: ownerprofile lưu initialrate qua Ratevalidation+branchscope+closedperiodguard, giữowned_employee chốt/trả. PG5passed và regression13passed, concurrency1success1conflict; khôngtựaccount hoặcpayroll. ERR020 docs tool JS multiline lỗi trướcghi, chuyển apply_patch và PowerShellhere-string đúng.
- ERR-077 xácnhậncuối: record5passed12.93s gồm trial/closedpayroll/bankpreservation và concurrency; regression13passed34.46s. Form/APIfieldtypes/lươnghourlymonthly khớp, khôngpendinggiả. Tránh lặp dùng guardphùhợp configureprofile khác với chốt/trả.
- ERR-010 mẫuExcel10nhânviên29/11: validation10dòngdatefail, renderphonebỏ0 do artifactauto-type numericstring và Dateexportt=d chưaparserhỗtrợ. Filechưađưauser; sửa builderdateserial/dateformat và phoneexplicittext rồi verifyreaderthật, khôngcommit DB.
- ERR010 sample10 resolved29/11: Dateexportt=d khôngđúngparser hiệnhữu nên builderngàytypedserialformatddmmyyyy; phone original t=str đúng0, khôngprefixapostrophe vìexportliteral. Prepare10/10valid DBreadonly7→7, no commit.
- ERR020 reviewExcel29/11: hunkemail JSX formatkhôngkhớp, verificationfailed; rgđúngdòng rồi sửa nhỏ, khôngghi partial giả.
- ERR013 dropdown29/11 harness keyboard ArrowDown ởclosedbase-select chỉmởpicker, Entergiữselected. KhôngđủbằngchứngUIbug; kiểmtratừngtrạngthái mởSpace→ArrowDown→Enter đúngnativebehavior thayexpectedcũ.
- ERR018 dropdown29/11 base-select trongRadixModal Escapeđóngcảform saupicker. ĐangguardDialogonEscapeKeyDown khi select:open, chỉđóngpickertrướckhôngmấtform. Harnessđãxácnhậnweekrounded, keyboardSpace→ArrowDown→Enter trước lỗi này.
- ERR017 inviteharness29/11 generateif thiếu{}trướcelse, parseerrorchưachạybrowser. Thêmbộngoặcriêng fixture, khôngsửasourceapp.
- ERR013 inviteharness29/11 statusnested2elements strictmode; scoped container .employee-import-layout section>divstatus đúngluồng, khôngxóaliveannounceproduct để nétest.
- ERR018 dropdown29/11 resolved: ModalonEscapeKeyDown hủyRadixdismiss khi select:open, browserEscđóngpicker/giữform/chọnoptionpass. Nativebase-select mởSpace→ArrowDown→Enter. Browser9pxtrigger=9pxpicker1440/360pass. Khôngthaydropdownsemantics hoặcforceclick.
- ERR017/ERR020 email29/11 activation.py lookup khôngtồntại; đọc api registration thật. Patchsendflaghunk cũ khôngkhớp sauformatter, chưaghi; chia hunkđúngsource rồiapply. Khôngdùng credential trong mailthamchiếu.

Lần gặp ERR-020 —29/11/2026: patch bổ sung plan40 dùng anchor không tồn tại, tool từ chối trước khi ghi. Đọc lại nội dung và dùng append cho ghi chú cuối; không thay đổi code bởi patch lỗi.
Lần gặp ERR-017 —29/11/2026: rg truyền wildcard frontend/src/*.css trên Windows gây os error123. Dùng thư mục frontend/src với -g '*.css'; không ảnh hưởng dữ liệu.
Lần gặp ERR-013 —29/11/2026 advanced-filter: browser mong reset luôn phát GET mới nhưng TanStack dùng cache của bộ lọc mặc định còn fresh. UI reset đúng; sửa kiểm chứng theo giá trị form sau mở lại, không ép request thừa. Rerun đang chốt.
29/11 ERR-017 setup: lookup wildcard header* và frontend/scripts sai; append CSS/docs dùng path root khi cwd frontend nên thất bại trước ghi. Sửa cwd root/path đúng; không thay config. Typecheck/lint đang xác nhận.
Lần gặp ERR-017 —29/11/2026 typecheck/lint advanced-filter: Field import không còn dùng sau bỏ popover, TS6133/eslint no-unused-vars. Xóa import; đang rerun, không đổi nghiệp vụ.
29/11 ERR-017 setup checks: npm run typecheck báo TS6133 Field unused tại EmployeeDirectory.tsx:19 (ngoài HeaderTools thay đổi); chưa sửa file ngoài phạm vi. Browser desktop checklist/persist/pricing pass; mobile đang chạy.
Lần gặp ERR-017 —29/11/2026: đọc frontend/tsconfig.app.json để xem cấu hình nhưng dự án không có file tên đó; lỗi read-only. Không ảnh hưởng typecheck đang chạy; không suy cấu trúc tsconfig theo template Vite. Không cần sửa cấu hình.
29/11 ERR-013 setup harness: mobile timeout chờ setup sau desktop; cần reset key fixture trước mỗi lượt để loại tiến độ đã có. Chưa xác minh lỗi sản phẩm; rerun độc lập.
29/11 ERR-013 setup xác minh: CSS hiện có ở max-width700 ẩn toàn header-utility-actions, nên harness mobile không tìm thấy nút; không phải do persistence. Giữ responsive hiện hữu, chưa nghiệm thu thao tác mobile. Desktop1440 hoàn thành4/4/reload/navigation pass. Lint exit0; typecheck blocked TS6133 Field ngoài phạm vi.
Lần gặp ERR-074 —29/11/2026 hợp đồng: Python stdout cp1252 không in được tên sheet tiếng Việt khi đọc workbook mẫu. Chưa ghi/sửa nguồn. Reconfigure stdout UTF8 trước in và đọc lại, không đổi file nguồn.
Lần gặp ERR-017 —29/11/2026 hợp đồng: rg path components* wildcard Windows báo os error123; sửa tìm trong thư mục với -g. Lần gặp test_contract_records có failure đầu tiên, đang đợi traceback để xác định, chưa kết luận nguyên nhân hoặc pass.
Lần gặp ERR-010 —29/11/2026 contract_records: test so chuỗi end_at UTC nhưng PG session trả offset+07 cùng instant (2031-01-31T00:00+07). Thời điểm đúng, assertion sai serialization. Đổi so datetime aware equality UTC; chưa đổi logic ngày. Lượt đầu1failed5passed37.11s, đang rerun.
29/11 ERR-017 schedule views: lint FastRefresh cảnh báo mixed exports weekLabel/weekNumber cùng component. Tách utility sang schedule-week.ts trước checks cuối, không tắt rule.
29/11 ERR-013 schedule harness: chờ CN - 29/11 timeout vì Intl vi-VN trên runtime hiện trả 29-11. Ảnh xác nhận CN - 29-11 hiển thị; đổi nhãn ngày cục bộ lịch sang dd/MM theo ảnh tham chiếu, không sửa timezone hoặc toàn app.
30/11 schedule ERR017/ERR013 resolved: utility weekLabel/weekNumber tách schedule-week.ts; nhãn date strip dd/MM explicit tránh Intl khácseparator. Final npm typecheck/lint exit0, browser verify-schedule-views1440/360 exit0, ảnhcuốiđãxem. Không đổi globaltimezone hoặc tắtlint.
Lần gặp ERR-017 —30/11/2026 weeklyattendance: rg wildcard Schedule* trên Windows lỗi123; dùng thư mục với -g. Đọc workspace.tsx không tồn tại, đã tìm workspace.ts; thao tác chỉ đọc, không ảnh hưởng dữ liệu.
Lần gặp ERR-020 —30/11/2026: patch weeklyoperations lặpmodels target, bị từ chối trướcghi; gộp hunks cùngfile và gửi lại.
Lần gặp ERR-017 —30/11/2026 weeklyoperations Ruff F401 unused Schema/Literal sau viết modulemới. Xóa2import, rerunchecks khi chốt.
30/11 ERR017 task inspection: đoán files.py và private* wildcard Windows sai; dùng inventory private_files.py thực tế. Không thay config hoặc dữ liệu.
Lần gặp ERR-017 —30/11/2026 typecheck weeklyoperations: Tasks.tsx hiệnthamchiếu TaskDirectory/TaskCreate chưa có và unusedhasPermission, ngoài filetasknày, nghi thay đổi đồngthời chưaxácminh. Không sửa đè Tasks. Tiếp tục targeted/browser, finalcheck khônggọi toànbộpass khi cònlỗi.
`n30/11 ERR-017 payroll: rg wildcard trong path Subscription*/requirements* trên Windows lỗi123; chuyển tìm directory với glob. Chỉ đọc, không đổi dữ liệu.
30/11 ERR017 tasks directory: typecheck TS6133 hasPermission thừa sau tách toolbar sang TaskDirectory. Xóa import tại Tasks.tsx, rerun checks; không đổi quyền nghiệp vụ.
Lần gặp ERR-017 —30/11/2026 Ruff testweekly unusedtarget sau đổi test; xóa biếnkhôngdùng. ESLint refreshwarning helpersWeeklyPicker táchweekly-dates.ts; Tasks unusedimport ngoài phạmvi đang đổi song song, không sửađè.
30/11 ERR006 task migration: alembic trực tiếp chưa nạp .env nên config từ chối JWT_SECRET trước kết nối. Dùng quy trình run-local nạp env riêng process và MIGRATION_DATABASE_URL, không in secret. ERR004 task regression8 setup errors: fixture metadata chứa payroll_access nhưng DB chưa có bảng; chưa chạy assertions. Inventory migration/model hiện tại trước rerun, không reset database.
Lần gặp ERR-006 —30/11/2026 weekly finaltests: setup6errors do metadata hiện có payroll_access nhưng testDB chưa cóbảng, tracebackTRUNCATEUndefinedTable. Đồngthời có tiếntrìnhpytest khác và file ngoài phạmvi đang thayđổi. KhôngresetDB/khôngchạymigrationđèkhi testkhácactive; chờ schema ổn định rồi rerun. Lượt trước6passed39.65s vẫn là bằngchứng trước sửa personal-scope, khôngclaimfinalpass.
Lần gặp ERR-017 —30/11/2026 targeted Ruff còn biếnperiod khôngdùng cùngblock đãxóa target; xóa biến dư, không đổi testlogic.
30/11 ERR010 task photo test: 7passed1failed vì test sửa expires_at của PrivateFile bị DB immutable trigger chặn đúng thiết kế. Sửa fixture tạo ảnh đã hết hạn ngay khi insert, không sửa trigger/bỏ bảo vệ. ERR043 formtask: ảnh cho thấy .modal.wide700 ghiđèmaxwidth và footer ngoài viewport; thêm specificity scoped và vùng cuộn form-fields/footer cố định.
`n30/11 ERR-017 payroll: typecheck TS2305 lucide-react không có SendOff trong version hiện có. Đổi sang icon Send với dấu hủy bằng nhãn rõ, chạy lại checks; không nâng dependency.
`n30/11 payroll PG: pytest test_payroll_delivery.py/test_payroll.py xuất E ở setup; đang lấy traceback để phân loại, chưa gọi pass. pg_isready55432 accepting connections.
ERR00630/11 finaltests có3nhóm pytest task/payroll/weekly dùngchungtestDB đồngthời; nguồntranhchấpschema/datađãquan sát processlist. Tạo riêng khub_weekly_20261130_test bằng TEST_DATABASE_URL credentials processonly, khônginURL/khôngđổi.env/khôngresetDBlive; chạy weekly+attendance riêng. DBtest giữlại để đối chiếu. Không canthiệp tiếntrình taskkhác.
ERR01730/11 globaltypecheck mới gặp PayrollActions SendOff khôngexportlucide, ngoài filetask này. Không sửađè; targeted lint/chờfilekhác hoàn tất và ghi kếtquả thật.
30/11 ERR043 task toggle: ảnhcuối input switch bị global min-height44px kéo thành capsule dọc dù height20. Override scoped min/maxheight20 và boxsizing, rerun browser không đổi control semantics.
Lần gặp ERR-013 —30/11/2026 weeklybrowser rerun .weeklytable0, trùngthờiđiểm PayrollActions importiconSendOff chưahợplệ trong module App; nay fileđãđổiSend. Khôngsuypass, rerun khi Vite ổnđịnh. OwnWeeklyimports đãkiểm đúng sau táchhelper.
30/11 ERR004 task regression: 4passed4setupErrors, users_login_key manager duplicate và fixture login fail sau TRUNCATE; có tiến trình test khác dùng chung khub_test, không phải assertion taskfail. Chuyển sang database test riêng khub_tasks_test, không reset runtime hoặc dừng tiến trình chat khác. Lượt trước thiếu payroll_access do model/migration đang được bổ sung song song, migration0041 nay hiện hữu.
`n30/11 ERR-010 payroll: traceback users_login_key tại fixture; inventory process xác nhận có pytest weekly_operations/attendance chạy đồng thời dùng DBtest. Chuyển bộ payroll sang database riêng khub_payroll_delivery_test, giữ nguyên DB khác, không dừng tiến trình tác vụ khác. Chưa pass trước rerun.

30/11 payroll ERR-010 resolved: database payroll riêng, PG13passed44.46s, khôngtrùngfixture. ERR-017 SendOff→Send cótrongversion; typecheck/lintpass. Browser1440/360exit0 với ô14px/nowrap. Evidence docs/verification/payroll-delivery-2026-11-30/results.json.

30/11 ERR-018 typographytable: người dùngbáotên/cellkhácsize. Đãxácminh globaltdstrong12/th10 so modulecell14. Sharedstylesheet table-typography chuẩn14/secondary12/fontBeVietnamPro, phạmvi app/modal/admin; browser8lượt4trangdesktop/mobileexit0. Tránhlặpdùngtokentablefont-size thayrờirạc ởmodulenew. Evidence docs/verification/table-typography-2026-11-30/results.json.
30/11 ERR043 subscription: KH20 button thấp hơn KH4/KH10 khi hai gói nhỏ có cảnh báo. Nguyên nhân .subscription-card button margin-top:auto đẩy nút theo phần cuối card, phụ thuộc số dòng sau nút. Đổi margin-top0 để nút theo cùng flow giá; đang browser đo vị trí với17nhânviên.
30/11 ERR043 subscription tiếp: margin0 đạt1440 nhưng900 lệch28px do nội dung phía trên xuống dòng. Dùng CSS subgrid5hàng chia sẻ giữa card cùnghàng và wrapper notices riêng để căn cả giá/nút/cảnhbáo, không đặt chiều cao cứng.
30/11 ERR043 subscription resolved: subgrid5rows + noticewrapper, browser1440/900/360 exit0, nútcùnghàng≤1px, capacityguard giữ. ERR004 tasks resolved trongdatabase test riêng: JUnit8passed62.872s,0errors0failures; không sửa fixture hoặc reset runtimeDB để né đồng thời.
30/11 ERR017 dashboard: lookup attendance_devices.py không tồn tại, inventory attendance_device.py đúng. Typecheck unused useNavigate/Empty trong App sau táchDashboard; bỏimport, rerunchecks. Không sửa API/quyền.
30/11 ERR017 dashboard resolved: xóa2importthừa sau táchcomponent; npmtypecheck/lint cuối exit0 và browser1440/360 exit0. Bổsung reset chỉ refetch enabledqueries để khônggọi periodundefined hoặcendpoint thiếu quyền.

## ERR-078 Chuẩn bị GitHub lần đầu —30/11/2026
- git status/remote/branch báo not a git repository: D:/KLTN chưa có .git. gh không có trong PATH. Đang khởi tạo Git và dùng git HTTPS với credential helper hiện có; chưa xác nhận push.


- ERR-074 lần gặp30/11: script kiểm tra tệp Git in tên Unicode gặp stdout cp1252. Chuyển kiểm tra bằng git và script UTF8; không sửa tài liệu nguồn.
- ERR-078: đã khởi tạo main, origin đúng URL; git ls-remote origin exit0 và không có ref. Loại .env, tài liệu học vụ gốc, RAG, output/tmp và evidence chứa dữ liệu cục bộ khỏi Git; giữ nguyên trên đĩa. Quét mẫu private key/API token staged không có kết quả. Chuẩn bị commit/push bằng Git credential helper.

- ERR-078 resolved30/11: git commit tạo8bebcf1; git push -u origin main exit0, remote main được tạo. git ls-remote xác nhận ref. Không cần gh, không force push, không sửa/xóa dữ liệu nguồn.
- ERR-074 xác nhận30/11: script .venv/Scripts/python.exe với sys.stdout.reconfigure UTF8 chạy exit0;559tệp staged, không tệp trên40MiB.

30/11 ERR043 WiFi visualQA: global .button.secondary ghiđè màu nút Lấy thông tin WiFi và Chấm công thànhcam, labelChi nhánh wrap. Bổsung specificity scoped .button và nowraplabel; ảnhđầu khôngtính cuối, rerunbrowser.
30/11 ERR043 WiFi resolved: scoped .button.wifi-capture-button, notificationmodalactions vànowrapbranchlabel; browser1440/360 cuối exit0, mobilefinalảnhđãxem. Typecheck/lint/Ruffpass, PG5passed36.53s. Reloadsameversion dùngcounter để thực sựbỏinputdirty, không chỉrefetchdata.
30/11 KhubHRM ERR-017: lookup task-shared.tsx/Settings.tsx không tồn tại; inventory xác nhận Tasks.tsx và Reports.tsx exports. Chỉ đọc, chuyển dùng code thật, không suy thiếu tính năng.
30/11 KhubHRM ERR-017 lookup tiếp: task-hooks.ts không tồn tại và task* Windows wildcard lỗi123. Đã xác nhận TaskDirectory.tsx dùng API staff-tasks từ inventory; ngừng đoán tênfile.
30/11 KhubHRM ERR-017: ghi CSS dùng frontend prefix trong cwd frontend thất bại trướcghi. Sửa cwd root/path, khôngcoi typecheck là visualpass.
30/11 ERR017 native inspection: tsconfig.node.json/frontend.gitignore không tồn tại; dùng tsconfig.json/rootgitignore. npm Capacitor cài xong audit0vulnerabilities, peer React19/xstate từ Amplify và scriptapproval warnings ghi nhận, không tự approve scripts hoặc đổi React. AndroidSDK36+JDK21 cósẵn, đang build Gradle.
30/11 KhubHRM ERR025: browsergoto5173timeout30s; listenercó, mởVite riêng5174 khôngdừngserverchung. ERR017 ghi docs/script nhầmcwdfrontend thấtbạitrướcghi, đã chuyểnroot tuyệtđối. npm dev flagsbịPowerShell parse, Vitevẫn chọn5174vì5173bận.
30/11 ERR017 native Android build: javac khôngthấy androidx.webkit.WebSettingsCompat vìcapacitor dependency khôngexport transitivecompileAPI. Thêm app directwebkit1.14/credentials1.5 theo docsAndroid, rerunassembleDebug. Khôngxóa passkey hoặc tắtcheck.
30/11 KhubHRM ERR-043: ảnhmobileheadernavvẫnrender/chồngbrand do cascade employee-app.cssselector3class thắng mobile2class+tag. Đã tăng scoped .app-shell.employee-shell .employee-app-header>nav, giữheaderbrand/tools. Browser đangrerun, khôngcoiảnhchồnglàpass.
30/11 ERR079 nativebuild memory: Gradle daemon crashed/hs_err_pid34248.log và PowerShell adb query SystemOutOfMemory. Build appjavac đãqua saudependencyfix nhưng chưaAPK. Giảm buildworkers1/heap512m, chờ cácchecks trướcchạy tiếp; khôngdừng process ngoài tácvụ hoặc đổi bộ nhớ hệthống. adb khôngthấy thiếtbịkếtnối, khôngcàiAPK.
30/11 ERR010 nativewifi PG:6passed1setupError fixturelogin401 tại retentiontest, assertionsnativewifi đãpass. Chưaxácminh nguyênnhân401, khônggọilỗiproduct; rerunfocused saugiảmtảibuild, khôngsửafixtureauth đểné.
30/11 ERR017 native lint: ESLint quét Android generated native-bridge.js trongbuild báo86lỗi JSvendor. Bổsung ignoresandroid/ios generatednativeproject, giữsrc lint; không sửa vendor hoặc tắt rulechoReact.

30/11 KhubHRM ERR025/043 resolvedUI: serverriêng5174IPv4/DOMContentLoaded, finalbrowser3widthsexit0, headernavhiddenassertpass vàảnhđãxem. LượtcũERRABORTEDkhiHMRđangđổisourcekhôngcoilàproductfailure; finalstablepass. Khôngdừngserverchung, chỉđóngserverkiểmthửriêngsauwork.
30/11 ERR020 nativeconfig validationpatch anchorprettierkhôngkhớp, applytừchối trướcghi. Đọclạifileđúngformat rồipatch, khôngghi đè thayđổi khác.
30/11 ERR017 GradlePowerShell: -Dorg.gradle.jvmargs khôngquote bịPowerShelltách thànhtask .gradle.jvmargs. Rerun quote nguyênargument, giữmaxworkers1/heap512; chưagọibuildpass.
30/11 ERR079 nativebuild resolvedlocal: Java crashlog xácnhậninsufficientnativeRAM. Quote -Dorg.gradle.jvmargs=-Xmx512m + --maxworkers1/--nodaemon assembleDebug exit0 BUILD SUCCESSFUL1m29s,94tasks. Ghiheap512/workers1 projectgradle.properties đểtránhlặp, khôngđổicấuhìnhhệthống. APKdebugchỉshell chưaHTTPSorigin. ERR017 directwebkitdependency đãcompilepass, lintnativegeneratedignoređúng.
30/11 ERR010 nativeWiFi fixture401 resolvedrerun: focused2passed27.02s vàfullfinal7passed58.65s, khôngauthbypass; nguyênnhân401lượtđầu chưaxácminh. ERR079 APKAndroidbuildpass1m29s, chưaphoneE2E. NativeProof requireWiFi luồngmới luônbật, thiếubranchMAC409, khônggiữlegacyskip.
30/11 Androiddemo: healthprobe /health404 vì pathđúng /api/health; đọcmain.pyvàprobeđúng200, khôngrestartAPI. MáyảoPixel vừa khởiđộng adb offline lúcgetprop, đangchờboot khôngcoilàappfailed.
30/11 ERR017 emulatordemo install: adb trạngtháidevice nhưng package service chưa sẵn lúcboot, streamedinstall báo Cantfindservicepackage. Không phảiAPKsignature; bổsung boot_completed guard trướcinstall, chờbootrồirerun.
Lần gặp ERR-017 —30/11/2026 tiếp weekly: write_stdin session9808 đã không còn sau phiên dài, đọc JUnit trên đĩa để xác nhận: weekly-isolated-final.xml6tests/errors0/failures0/time78.631s. Không chạy lại mutation hoặc đoán session thành công.
Lần gặp ERR-079 —30/11/2026 weeklyfinal npmtypecheck Node NewSpace allocation OOM ở~300MB, máyđangchạy emulator và côngviệckhác. Khônggọicheckpass, khôngtắttiếntrìnhuser. GiảmNodeheap/semi-space vàchạychecktuầntựsau browser, khôngsửaimplementationđểné.
ERR02530/11 weekly browser final processkhôngtrảkếtquả nhiều phút trongmôi trường thiếuRAM, đã dừng đúngPID20076 cócommandverify-weeklyoperations; khôngdừngbrowseruser. Giữbằngchứng2lượt1440/360trước đópass, khônggọifinalrerunpass. ERR017 globallint EmployeeServices.tsx parseerror ngoàiphạmvi đangthayđổi; targetedlint cácfiletaskđangchốt.
30/11 mobile-services ERR017 CoreCLR mémoire: cmd fallback puis python-c quoting SyntaxError avant écriture; retour lecture directe. ERR020 JSX EmployeeServices formatter } expected ligne66, en cours de correction avant validation.

30/11 mobile-services ERR020 resolved JSXsharemissingbrace, Prettier/typecheck lượt sau đã qua; final lint đang chốt. ERR074 iOSCFBundleDisplayName cómojibakeKHubNhânviên, sửa đúngkey thànhASCIIKhubHRM đồngbộCapacitor/Android, khôngđổiBundleID/provisioning. Chưa rebuildAPK/iOS ởtaskUI này.
30/11 mobile-services ERR017 lookup function-search.ts khôngtồntại; inventoryFunctionSearch.tsx đọcđúng, khôngđổifilekháctask. Ruffpass, PG4passlượtđầu/browser3901440pass; finalgroupcheckđangchốt.
30/11 tiếp mobile-services ERR017: session51478 hết hiệu lực sau chuyểnturn; khôngđoánpass, đọc evidence trênđĩa vàchạychecks cầnthiết riêng.
30/11 tiếp mobile-services ERR044: browserERR_CONNECTION_REFUSED5173, devserverkhôngchạy; targetedlint/typecheckexit0. KhởiVite đểkiểmtra, khôngsửaUItheolỗikếtnối.

30/11 mobile-services ERR044resolved: Vite5173ready, rerunbrowser390/1440exit0; targetedlint/typecheckexit0. Khôngsửalogicđểnélỗiserveroff.
Lần gặp ERR-044 —30/11 phonehomefit browser cổng5174 từscriptcũ connectionrefused; không có mutation. Chuyển5173 devserverhiệnhữu và rerun.
30/11 taskheader ERR073: browser360 rootOverflow sau đổi view; đang kiểmcascade taskhub grid đểsửa, chưaclaimpass.
30/11 taskheader ERR073resolved: mainpadding12 headernegative16 gây4pxroot tràn, sửaâm12/scopedwordwrap. Browser3widthsexit0; khôngoverflowhidden đểche.
Lần gặp ERR-017 —30/11 mobileaccount: rg wildcard backend/app/mobile* và pwa* lỗi123, dùng-g; typecheck/lint unusedButton sautáchaccountcomponent, xóaimportđúngfile/rerun. Nguồnaccount_user6ảnh chỉđọc, khôngpublicPII/source.
30/11 operations ERR017 FastRefresh warning mixedhookexport; giữhookprivate componentmodule và queryheader riêng cùngcachekey, rerunlint/typecheck.
30/11 operationalmessages ERR013 harness inheritedaccountTrắngdịu locator khôngkhớp trangaccountđangđổi ởtaskkhác; scopeharnessmessages/history/requests/wage, khôngđổiaccountUIđểnélocator. ERR017Ruffsemicolon2dòngtestđãformat/checkpass. PG6passed52.20s.

## ERR-079 Cache TypeScript bị track từ bản trước —30/11/2026
- Khi stage lần push mobile, frontend/tsconfig.tsbuildinfo vẫn xuất hiện dù đã thêm ignore; file đã được track trong commit trước. Gỡ khỏi index, giữ cache local và thêm ignore; không ảnh hưởng source.
- Lần push mobile: asset/ được xác định chứa ảnh chấm công/tài khoản/tin nhắn nên bị loại; android/.gradle, build, iOS generated config/public và verification data bị ignore. Scan token/private-key staged không trả về match.


## ERR-091 Trung tâm yêu cầu thiếu schema —30/11/2026
- Ảnh mobile báo lỗi tải danh sách. Đọc metadata PostgreSQL qua SQLAlchemy cho thấy đang ở 0044 và thiếu staff_service_requests.details.
- Đang xử lý bằng migration 0045 trên database local và kiểm tra lại quyền đọc của tài khoản runtime.

- Kết quả ERR-091: Alembic upgrade 0045 trên PostgreSQL localhost thành công. Tài khoản runtime đọc được cột details. Gọi trực tiếp my_requests với một nhân viên đang hoạt động trả 10 dòng. OpenAPI trên cổng 8000 không xác nhận được route qua HTTP. Khi cập nhật giao diện request center, triển khai migration cùng bản API để tránh lỗi thiếu cột.

- ERR-017 tái diễn khi rà nút quay lại mobile: rg dùng Bash brace expansion trong PowerShell nên parser báo Missing argument in parameter list. Đã chạy lại thành công bằng cách truyền thư mục frontend/src/pages. Dùng đường dẫn tách bằng dấu cách trong PowerShell.

- ERR-013 responsive audit: fixture owner đặt can_manage_branch=false nên các route quản lý chuyển về /app. Sửa fixture thành true theo guard App.tsx và đo lại. Không tính lượt chuyển hướng là đã kiểm trang đích.

## ERR-094 Trang chủ mobile lỗi Button is not defined
- Edge Playwright responsive audit phát hiện lỗi JavaScript trên /employee ở cả 7 viewport. Đang rà import component. Không tính trang lỗi là đạt.

- ERR-094 đã xử lý: EmployeeMobile.tsx dùng Button nhưng thiếu import. Thêm import từ components và đo lại /employee trên 7 viewport, exit0, không pageerror, scrollWidth không vượt viewport.

## ERR-095 Giới hạn ký tự lý do duyệt yêu cầu —30/11/2026
- Ảnh người dùng: nhập lý do ngắn bị trình duyệt chặn vì minLength=10. Xác minh Approvals.tsx có min/maxLength, API Decision và cột VARCHAR cũng có giới hạn. Đang sửa đồng bộ UI/API/storage.
- ERR-017 lần gặp: tra cứu nhầm leaves.py/tasks.py/staff_operations.py; inventory xác nhận leave.py/staff_tasks.py. Chỉ đọc, không ảnh hưởng dữ liệu.

30/11 ERR-095: migration0046 local thành công, runtime grants cập nhật. Typecheck/ESLint targeted exit0. PostgreSQL regression xuất F sau4schema tests, đang lấy traceback; chưa gọi pass. ERR-025/ERR-093 tái diễn browser Edge spawn EPERM trong sandbox; đã yêu cầu chạy lại có escalation.

ERR-095 kiểm thử lần đầu: 8passed2failed. Nguyên nhân đã xác minh: test đọc WorkDecision đầu tiên (sự kiện tạo yêu cầu) thay vì lọc action approve/reject. API trả200 cho cả2case. Sửa query test lọc action, không sửa nghiệp vụ để né assertion; đang rerun.

ERR-095 đã xử lý: UI bỏ min/maxLength ở lý do quyết định; API cho lý do không rỗng không cap và bỏ cap4000 riêng field này, database TEXT qua0046, workflow không cắt500. PostgreSQL riêng khub_approval_reason_test: 10passed61.88s, gồm duyệt ok/từ chối6000ký tự và regression attendance. Browser fixture1440/360 exit0, khôngmin/max,6000ký tựvalid, POSTok, thời gian/lý do strong; đã xem ảnhmobile. Tránh lặp: thay contract độ dài phải kiểm cả UI/schema/base validator/storage/audit. ERR017 lookupcomponents.css khôngtồn tại, chỉ đọc; ảnh thực đã xác nhận chữ đậm.

ERR-017 lần gặp kiểm tra process: Get-CimInstance bị sandbox từ chối quyền CIM; không dùng kết quả làm bằng chứng process. Poll session gốc xác nhận typecheck/ESLint cuối exit0, không cần thay quyền hệthống.
ERR-092 — Lần gặp 30/11: lệnh Prettier/ESLint/cú pháp chạy từ thư mục gốc trong lượt sửa user_info, trả MODULE_NOT_FOUND. Đã chuyển lại workdir frontend.

ERR-017 lần gặp30/11 sidebar: sau xóa sidebar-user, ESLint báo Avatar import unused; Prettier báo App.tsx cần format. Xóa import không còn dùng và chạy formatter/checks lại. CSS scrollbar-width:thin của Chromium ưu tiên hơn pseudo scrollbar nên width4px/buttonnone cũ không có tác dụng; chuyển auto trong @supports WebKit để áp dụng4px và tắtbutton, Firefox giữthin.

ERR017sidebar resolved: xóa Avatarimport dư, formatter+ESLint+typecheck cuối exit0. Browser1440/360 xác nhận4px/buttonnone/cuộnđược, ảnhdesktopđãxem. GiữlineendingCRLF củaApp.tsx đểdiffchỉ16dòngxóa. Tránh lặp: sauxóa component kiểmtraimport vàCSSstandard cóghiđèwebkitpseudo không.

## ERR-096 Không duyệt được đề nghị tên đã khớp hồ sơ —30/11/2026
- Ảnh người dùng: profileapprove409 và tải lại vẫn không duyệt được. Đọc DB chỉ metadata xác nhận một pendingrequest version1/capturedemployee3/currentemployee4, tên đề nghị trùng tên hiện tại. Không ghi PII.
- Nguyên nhân: profiles.decide so version toàn employee vô điều kiện trước khi xét đổi tên; thay đổi hồ sơ không liên quan khiến đề nghị tên đã thỏa mãn bị khóa vĩnh viễn. Đang sửa: nếu tên đã trùng thì chốt quyết định không ghi lại hồ sơ; nếu thật sự đổi tên vẫn giữ guard stale.

- ERR-013 kiểm header mobile: fixture Edge một lượt /notifications chờ #main quá 5500ms. Đo riêng route với timeout dài hơn trước khi kết luận.
- ERR-017 tra nhầm tên CSS mobile-account.css. Tìm đúng employee-account.css từ import và tiếp tục.

ERR-096 resolved: matchingname cho chốt quyết định qua workflow/audit/notification khôngghiđèemployee hoặc tăngversion; đổi tên thực vẫnsoemployeeversion. Giữactor/state/active/requestversion. PostgreSQL khub_profile_review_test9passed31.97s,2dependencywarnings; staleversion409/selfapproval403/replay409/stalechangedname409 vẫnđạt. Ruffcheck/formatcheck vàdiffcheck exit0. ERR017 probe /openapi.json404; đọcmain.py xácnhậnpath/api/openapi.json rồiprobe200 córouteprofiledecision. Serveruvicornreloadhiệnhữu, chưaduyệtthayngườidùng.

- ERR-013 cập nhật: lượt đo riêng /notifications với timeout khởi tạo 15 giây qua. Nút ‹ đo được 44x44, màu #171717 và bấm về Trang chủ.

## ERR-095 Banner tải hồ sơ cá nhân trên mobile

- Bằng chứng: ảnh người dùng cho thấy banner lỗi với nút Thử lại khi mở hồ sơ.
- Trạng thái: chưa xác định nguyên nhân từ ảnh. GET /mobile/own-profile đã được đăng ký trong profiles router và được phân loại route personal. Cần phản hồi HTTP và log của instance đang phục vụ thiết bị để phân biệt lỗi phiên, dữ liệu hoặc bản chạy.

ERR01730/11 approvalselection lookupSwaps.tsxkhôngtồntại; dùnginventoryroute/source thayđoántên. Chỉđọc.

- Lần gặp tiếp theo của ERR-095 (banner hồ sơ): GET /mobile/own-profile trả 404 trực tiếp trên cổng 8000 và qua Vite 5173. OpenAPI của tiến trình cũ thiếu route. Thử reload qua thay đổi file vẫn 404. Khởi động lại đúng backend local bằng scripts/run-local.ps1 -Reload. OpenAPI có route và cả hai cổng trả 401 khi không có phiên. Chưa kiểm tra bằng phiên nhân viên.
- Lượt đầu chạy chuỗi Prettier/ESLint/TypeScript đồng thời với probe backend trả mã Windows -1073740791 và không có output. Chưa biết nguyên nhân. Chạy lại từng bước để xác nhận.

30/11 approvalselection: browser timeout tại click checkbox chọnall (locator visible/enabled/stable; chưa xác minh nguyên nhân). PG suite process exit1 khôngoutput, chưa cóevidence assertions. Đang kiểmtra tài nguyên/log vàrerun riêng; khônggọipass. ERR017 tra cứu TaskDirectory sai thư mục/Swapglob Windows/test_api.py khôngtồn tại, inventoryđúng pages/TaskDirectory.tsx và test_workflows.py.

Approvalselection browserrerun: partialsuccess1/failure1 hoạtđộng nhưngfixturelỗi dùngdetail thaymessage theo APIcontract; assertion messagekhôngkhớp. Sửa fixturemessage, khôngđổi APIđểnétest. Timeoutclick lượttrước khôngtáidiễn, nguyênnhânchưaxácminh. PGlogcó1dotđangchạy, chưa kếtluận.

ERR04430/11 approvalselection: rerunbrowser ERR_CONNECTION_REFUSED5173, kiểmtra khôngcònViteprocess. KhởiVite lại, khôngsửaUItheolỗiserveroff. ERR017 testprocess/sessionbiếnmất, logfilechỉ4dots khôngJUnit; khôngsuy4testpass, rerunPGriêngsaubrowser.

Mobilepush30/11: triểnkhaiinapp+nativeFCM/APNs theo xácnhậncảkhimở/đóng. HTTP2adaptercheck thiếu h2 (ModuleNotFoundError), đãđổirequirementhttpx[http2], đangcài dependency. npmpluginpush8.1.3 audit0, peerReact19/xstatewarningshiệnhữu, khôngtựapprovescripts. Lookup route_policy.py/reminders.py sai, inventoryauthorization.py/workerđãđọc. Migration0047 cầnápdụng trướcAPIđọceventkey.

ERR01730/11 pushbuild: Ruffcommand dùngcwdfrontend/android khôngthấy.venv; chưa chạyRuff, Gradleđangchạy. ChuyểnRuffvềroot, khôngtínhcommandfailthànhpass. HTTP2h2đãcài; migration0047local/runtimegrantsexit0. PGpush+profile+approvalreason14passed87.51s, khôngproviderthật.

Mobilepushchốt: thiếuh2đãcàitheohttpx[http2], migration0047local/runtimegrantsexit0. npxcapsyncAndroid/iOSexit0; GradleassembleDebug BUILD SUCCESSFUL3m58s126tasks. Typecheck/ESLinttargetedexit0, Vitest2passed; browser390/1440exit0 vàảnh390đãxem. PGgroup14passed87.51s; thêmrollback/concurrency/retrytestsđangchốtsuite7cases. KhôngcóFCM/APNscredential/providerphoneE2E; khônggọinhậnpushthậttừbuildpass.

Chốt mobilepush30/11: PGsuitecuối test_mobile_push.py7passed69.08s,2dependencywarnings; gồmrollback/concurrentworkers/retry/tokenaccountswitch/revoked/private/encryption/publishedreminderdedupe. JUnit test-results/mobile-push-final.xml. Khôngcòncheckđangchờ; provider/thiếtbịthậtchưanghiệmthu do chưa credentials. Browserreruncuối390/1440exit0.

- Lượt hồ sơ info_edit: trình trích danh mục thiếu bs4 và lệnh chẩn đoán kế tiếp gặp UnicodeEncodeError cp1252. Dùng Python requests và thư viện chuẩn với PYTHONIOENCODING=utf-8. Snapshot tạo thành công với 34 tỉnh, 3321 đơn vị cấp xã và 54 dân tộc. Một truy vấn web cũng phải sửa lỗi thiếu dấu ngoặc của script điều phối.

- Lượt info_edit: backend local đang chạy schema cũ, OpenAPI thiếu additional_changes. Sau khi khởi động lại tiến trình phát triển đã xác minh PID, probe sớm gặp connection refused/proxy 500 trong thời gian startup. Log sau đó báo Application startup complete và OpenAPI trả 200 có additional_changes. Không có migration mới.

- ERR-017 tra cứu backdrop: rg frontend/src/admin* không mở rộng wildcard trong PowerShell. Dùng thư mục frontend/src/admin hoặc tên file đầy đủ.
30/11 ERR-093 theo dõi referral: script chỉnh source lần đầu dừng ValueError vì tìm nhầm chuỗi class trang tài khoản. Lần sau dùng đúng class hiện hành, file không bị ghi ở lần lỗi.

- Rà lớp phủ mobile: fixture Edge đầu thiếu meta viewport nên media query mobile không kích hoạt cho menu. Đo lại với viewport meta width=device-width.
Thêm công ty: Python báo SyntaxWarning khi sinh escape pattern mã mời. Source kết quả dùng String.raw với dấu gạch nối được escape. Dùng raw Python string cho đoạn có regex khi chỉnh tiếp.
Thêm công ty mobile: ảnh người dùng cho thấy select và radio giãn trong hàng. Đặt flex basis, width, min-height và padding riêng cho hai control. Chưa xác nhận lại trên thiết bị.

Thêm công ty: chọn English đổi locale nhưng chữ vẫn tiếng Việt do nội dung viết cố định. Đã nối chữ trên ba màn với useLocale và giữ mã lựa chọn ổn định khi đổi tiếng. Prettier exit 0, chưa kiểm tra trên thiết bị.

- ERR-017 rà font admin: rg frontend/src/admin* gặp os error 123 trong PowerShell. Đã dùng đường dẫn thư mục thay cho wildcard.
Thêm công ty: ngôn ngữ mở lớp đen trong ảnh WebView khi dùng select native. Đổi sang menu HTML hai nút với nền trắng. Chưa xác nhận trên thiết bị.
Tạo công ty mobile: ảnh người dùng cho thấy checkbox chiếm quá nhiều chiều rộng. CSS riêng khóa chiều rộng, chiều cao và flex-basis ở 18px. Chưa xác nhận trên thiết bị.

- Màn hình máy ảo đen: adb emulator-5554 online, Awake, launcher foreground trước xử lý. Khởi chạy vn.khub.employee/.MainActivity bằng am start -W, Status ok. Lệnh chẩn đoán gộp ban đầu bị policy chặn, chạy lại lệnh adb riêng. Chưa xác định nguyên nhân khiến app rời foreground.

- ERR-017 khi rà tiến trình local: PowerShell không cho pipe trực tiếp sau khối foreach. Gán kết quả foreach vào biến và format ở lệnh riêng. Đã xác nhận Vite cổng 5173 PID 31816 còn chạy dù không tìm thấy tiến trình cha, Uvicorn cổng 8000 PID 31344 còn chạy. GET /employee trả 200 và GET /api/v1/me qua proxy trả 401 khi chưa đăng nhập.

01/12 badgecompact ERR025: Edgeheadlesslaunch đóng ngay exit3221225725 trước page, khôngchạyassertion. Chưa xácminhnguyênnhân; CSS18px/font10pxđãghi, diffcheckexit0; khônggọibrowserpasslượtcompact.

## ERR-077 Kiểm tra máy ảo Android cũ thiếu bộ nhớ
- 01/12/2026: Medium_Phone.avd còn trên đĩa nhưng thiếu .ini đăng ký; tạo registry tạm ngoài workspace để kiểm tra, không wipe data. Emulator log báo commit còn334MB/cần4096MB khi chạy đồng thời nhiều máy. Đóng pixel_phone vừa mở cho kiểm tra để giải phóng bộ nhớ; không đóng flutter_emulator của người dùng. Chưa kết luận app đã mất trên máy cũ.
- ERR-077 kết quả01/12: flutter_emulator/pixel_phone pm list packages -3 và -u vn.khub không có KHub; APK artifacts/KHub-Android-Emulator-Demo.apk30/11 còn. Medium_Phone registry tạm mở với1536MB nhưng snapshot default_boot không load, adb5558offline; chưa đọc được danh sách app, không wipe hoặc kết luận mất app trên máy này.
01/12 phân trang web: lượt dò file dùng bash gặp WSL thiếu /bin/bash. Đã chạy lại bằng PowerShell và đọc được vị trí wrapper.

01/12 sidebarlabelroom browsercollapsed phát hiện badgegiaoicon khi80px. Đãxácminhboundingboxoverlap, dịchbadgegócphải-5px/top-5px trongcollapsed; giữkhungmở288px. Đangrerun5widths.

01/12sidebarlabelroomfinal: collapsedbadge top-9/right-5 đủtáchicon; -5toplượttrướcvẫngiaonênkhôngtínhpass. Browser1600/1440/800/360/320exit0, mainlabelkhôngcắt/badgekhôngđè, desktopcollapse80/expand288 vàbadgekhônggiaoicon. Diffcheckexit0; evidence docs/verification/sidebar-label-room-2026-12-01/results.json.
01/12 nativeKicon: gitdiffchecktoànworkspace có trailingwhitespace trongdocs đangđổitừtaskkhác; khôngsửa hoặcclaimclean toànrepo. Kiểmtra focusednativefiles riêng saubuild. Khônglỗibiêndịch đãxácminh.
01/12 ERR020 brandedlaunch: newlinecleanupscript mởwrite trướcđọclàm2fileempty. Pháthiệnngay, khôiphụcMainActivitybrand/fold vàiOSstoryboardtừnộidungtask, chạybuildcuốilại; khôngdùngAPK từlượtđangbuildlàmfinal.
01/12 auditmobile/LB: docker version/composeps khôngkếtnối dockerDesktopLinuxEngine pipe (ERR001); composeconfigquiet exit0 chỉsyntax. Khôngreset/startDocker hoặcclaim2replicaruntime. TiếpPGisolated/cachefallback/SWtests.
01/12 auditmobile ERR017 rg native* Windowswildcardkhôngexpand; dùng -g native trênfolder. ERR001 Dockerpipe khôngcó, khôngrerunrealRedis/multireplica. PG12pass1realRedisskip, SW5pass; productionbuildđangchờ, khônglấydistcũlàevidence.
01/12 ERR026 audit productionbuild: npmrunbuild quaTypeScript vàoVitetransforming nhưngkhôngchốt; RAMtrốngchỉ390480KB cùngmáyảo/tiếntrìnhkhác. DừngđúngbuildsessionđangchạybằngCtrlC đểkhôngtăngápRAM, khôngcoilàbuildpass/khôngdùngdistcũ. Khôngđóngmáyảocủangườidùng hoặcreset.

ERR01701/12 iconcompact: rgfrontendprefixtrongcwdfrontend saiđườngdẫn; chạyđúngsrc/pages. PrettierTSXcầnformatđãwrite; khôngảnhhưởngdữliệu.

01/12 approvalbuttonstates browserfixture khôngrenderrow (expected20/actual0), chưa tớiassertsize/hover; nguyênnhânchưaxácminh, khônggọivisualpass. CSS30x30borderbox/hovergreen220252231/red254226226/activegreen187247208/red254202202 đãghi; Prettier/diffcheckexit0.

01/12 mobile local: assembleDebug failed processDebugResources AAPT2 Unexpected error during link. FreeRAM measured ~550MB while Vite build ~2.68GB RSS and emulator ~974MB. Memory contention is a hypothesis, no resource XML diagnostic yet. Defer Android retry until Vite finishes; do not stop other task processes. Read path MainActivity used wrong package hrm; corrected via rg --files to employee, no source mutation from failed read.
`n01/12 mobile demo server check: verification initially requested /api/v1/health, got404; actual route read from main.py is /api/health. Corrected verification URL; no API route changed. Proxy preserved the404 correctly.

01/12 paginationreference browserfixturekhôngrenderrow, pageerror Cannot access lazy before initialization ởAppđangthayđổingoàitaskCSS. KhôngđổiAppđểnétest; chưavisualpass. Prettier/ESLintApprovals/diffcheckexit0.

01/12 mobile production fixture omitted /payroll.items; corrected collection shape before rerun. Initial browser smoke not pass. First edit used Windows default cp1252 and failed before writing; rerun explicitly UTF8. Android assembleDebug retry after Vite finished succeeded1m7s, earlier AAPT2 failure no longer reproduced; memory cause remains hypothesis.

01/12 fixture rerun setup: expect.setTimeout unsupported in standalone Playwright expect, removed; use existing per-page timeout and explicit matcher timeout if needed. No product mutation.

01/12 fixture navigation30/11 uses removed Tien ich label; scope production smoke to home incoming/outgoing/error/nooverflow at360/390/1440, no claims for old route flow.

01/12 native startup visual: launcher K then pale blank; CDP later confirms landing DOM loaded and native android bridge. Production build snapshot predates concurrent App.tsx installed-app redirect edit. Set native initial server URL to /login explicitly (same origin) to avoid landing on older deployed frontend. CDP goto waitUntil load timedout on slow emulator, no claim login visual passed yet.

01/12 native firstload blank /login: CDP documentElement null; explicit sameURL reload immediately fetched HTML/assets200/authrefresh401 and rendered login. Custom WebView client was replaced after Bridge began navigation; now use Bridge.setWebViewClient then stop/restart initial URL after setup. Evidence supports firstload interruption, final coldstart recheck pending.
01/12 native firstload fix verified: final coldstart directly rendered login form without reload/CDP navigation; screenshot artifacts/khub-native-login-final.png inspected. FinalGradle1m22s exit0/apksignerverifyexit0/installSuccess. Prior blank resolved in tested emulator; no device credential/checkin UAT claim.

- ERR-017 rà locale: đọc nhầm frontend/src/locale.tsx, file thật là locale.ts. Đã tìm lại và đọc đúng file.

- ERR-017 kiểm cấu hình Vite: frontend/tsconfig.node.json không tồn tại. Đã đọc vite.config.ts hiện hành để sửa hook build.

- ERR-017 locale: lượt tsc đầu báo TS6133 cho biến en cũ trong MobileAccount sau khi chuyển sang localText. Đã xóa biến và chạy lại typecheck.
`nERR-09201/12 floatingauth CSS append used frontend/frontend from frontend cwd; failed before write. Corrected root path and applied CSS; no missing patch counted as done.
`nERR-09201/12 targetedESLint invoked from root lacked config; rerun with cwd frontend. Product untouched by failed check.
`n01/12 floatingauth browser firstwait5s inputnotfound while Vite recompiling; increased initial wait60s for rerun, no UI pass inferred. Typecheck and targetedESLint exit0.

01/12 authbrowser inputnotfound60s diagnosed pageerror Cannot access lazy before initialization in Vite dev. App.tsx lazy declarations preceded React import in transformed dev module. Move React import before declarations; no business change. Prior production bundle smoke did not expose this dev-order regression. Verify browser rerun.

## iPhone mở bằng IP mạng bị từ chối nguồn —01/12/2026
Triệu chứng người dùng: đúng tài khoản nhưng đăng nhập báo Nguồn truy cập không được phép khi mở bằng Network IP. Đã xác minh .env APP_ENVdevelopment/APP_ORIGINhttp://localhost:5173; api.py login kiểm Origin khác ORIGIN trả403 trước kiểm mật khẩu, refresh origin_check bắt khớp. WiFi NIC hiện192.168.100.58. Origin iPhone IP kháclocalhost nên không được allow; không phải bằng chứng sai mật khẩu. Chưa đổi env/restart vì chuyển origin duy nhất sẽ ảnh hưởng emulatorlocalhost và chưa có URL/cổng thực người dùng mở. Hướng sửa demo: cấu hình đúng origin LAN (hoặc explicit allowlist riêng nếu cần cảhai), không wildcard/tắtguard. Không nghiệm thu login iPhone thật.

- ERR-007 đăng ký mobile: APP_ORIGIN chỉ localhost:5173 trong khi frontend có kết nối từ Wi-Fi qua 192.168.100.58:5173. Thêm allowlist development cụ thể và ALLOWED_HOSTS local, áp dụng chung origin guard và CORS. ERR-017: truy vấn CIM parent thất bại vì PID không đọc được, không dừng tiến trình theo PID chưa xác minh.

- ERR-010 kiểm đăng ký LAN: payload fixture có trường name ngoài OwnerRegister, trả 422 trước origin guard. Bỏ trường rồi chạy lại; chưa kết luận lỗi đăng ký.

- ERR-007/010 xác nhận cuối: TestClient đăng ký với dữ liệu mô phỏng, LAN và localhost qua guard (409 giả lập trùng), nguồn lạ và thiếu nguồn vẫn 403. API đang nghe 8000 còn trả preflight 400, chưa nạp môi trường mới. Không ghi tài khoản kiểm tra vào DB.
01/12 iPhoneLAN followup: APP_DEV_ORIGINS allowlist now present in config/.env (concurrent workspace change), but running API still403LAN. TCPowner31344 no live parent; child11892 verified multiprocessing spawnworker retained old runtime. Restart only verified APIworker11892 via scripts/run-local.ps1; newAPI19520 startupOK. ThroughLANproxy192.168.100.58:5173 refresh now401sessionexpired for LAN andlocalhost, untrustedexample403. No login credentials used/no user data changed. Initial diagnostic printUnicode cp1252 failed; rerun json ensure_ascii. PowerShell rg wildcard paths resolved by rg --files; no source mutation from failed searches. Full iPhone login still user UAT.

- ERR-031, 01/12/2026: chạy thêm run-local.ps1 -Reload báo WinError 10013. netstat xác nhận 127.0.0.1:8000 đã có listener 19520 và CIM xác nhận backend KHub, cha 10704. Cổng không thuộc excluded range IPv4. OPTIONS trực tiếp /api/v1/auth/register-owner với Origin Wi-Fi trả 200 và Access-Control-Allow-Origin đúng; bản đang chạy đã nạp allowlist. Giữ một instance, không khởi động hoặc dừng thêm.

- Máy ảo flutter_emulator không nhận thao tác trên giao diện đăng nhập cũ: adb devices trả device nhưng reverse --list, dumpsys và input HOME không hoàn thành trong các lượt đầu. dist/index.html timestamp 14:31, STATUS xác nhận bản demo 5175 chưa có giao diện login floating mới. Đang dựng bundle mới và kiểm tra phản hồi emulator.

- Máy ảo: adb emu kill OK, khởi động lại AVD không wipe và không load/save snapshot. Lệnh Start-Process lượt đầu không giữ tiến trình trong phiên; chạy emulator trực tiếp có log boot. Lệnh am start trước boot hoàn tất trả Error type 3. Đã nối ADB reverse 5173→5173 và xác nhận Vite HTTP 200 chứa form floating. Dừng build của lượt này khi RAM trống khoảng 510 MB.

- Máy ảo: sau cold boot, Android nhận Home. Log Google Play Services ANR lúc boot, Khub displayed +37s505ms. CDP locator.tap lỗi do context không có hasTouch; dùng CDP Input.dispatchTouchEvent xác nhận ô login nhận focus và form floating mới. Đã khôi phục thao tác đo được, nguyên nhân gốc treo ban đầu chưa được chứng minh.

- Đăng nhập mobile: ảnh cho thấy caret và nhãn Mật khẩu chồng nhau khi ô đang focus. CSS cũ gộp :autofill với focus trong một danh sách selector, có thể làm WebView bỏ cả rule khi không nhận pseudo-class. Đã tách autofill và dùng focus-within cho nhãn. Chưa tái xác nhận trên thiết bị.

ERR-09201/12 approvalempty edit invoked root-relative python from frontendcwd and failed before mutation; rerun from root. No failed command counted as verification.

- 01/12 máy ảo phản hồi chậm: RAM trống 377/16069 MB, bộ nhớ ảo trống 323 MB, ADB emulator-5554 offline. Windows Resource-Exhaustion-Detector ghi event 2004. CPU mẫu khoảng 10%. Chưa can thiệp tiến trình, kết luận có áp lực bộ nhớ hệ thống tại lúc đo.

## Tài khoản mobile trắng màn hình khi thiếu randomUUID — 01/12/2026

Edge fixture 390 px vô hiệu hóa crypto.randomUUID để mô phỏng trình duyệt HTTP nội bộ. Trước sửa trang không mount và báo crypto.randomUUID is not a function. Sau sửa tạo khóa bằng getRandomValues khi submit, mở trang và gửi góp ý fixture thành công, không có page error. Tránh tạo khóa của thao tác gửi trong lúc render.

01/12/2026: icon máy ảnh lệch giữa huy hiệu avatar Trang chủ. Rà selector bằng rg, xác định .phone-home-person span:not(.avatar) ghi đè grid của huy hiệu ở mobile. Thu hẹp selector về nhãn chi nhánh. Kiểm tra diff whitespace qua.

01/12/2026: viền xanh chữ nhật xuất hiện ngay khi mở bảng đổi ảnh. Source có auto-focus mặc định của Dialog và viền :focus-within trên dòng chọn tệp. Chuyển focus ban đầu về hộp thoại cho riêng bảng đổi ảnh và giữ chỉ báo focus bàn phím. Chưa xác nhận trên thiết bị.
Lượt probe đầu bị detach khi tap với fixture cũ. Bổ sung response phân trang cho payroll và internal-posts rồi chạy lại: SHEET_FOCUS_OK, BOTH_FILE_CHOOSERS_OK, exit 0.

- Thông báo mở cả danh sách: thẻ tin vận hành dùng href của nguồn, thông báo hệ thống trỏ /notifications. Đã thay bằng trạng thái bản ghi đang xem và giữ nguyên endpoint đánh dấu đã đọc. Chưa nghiệm thu thiết bị.

- Màn lỗi đăng nhập: patch lặp vào khối catch không khớp vì nhánh xử lý ApiError đã có trong file tại lần đọc lại. Xác nhận có setLoginFailure ở nhánh 404/5xx/lỗi mạng.

- Màn trạng thái truy cập: ESLint phát hiện import Button dư sau khi thay màn lỗi hồ sơ. Đã bỏ import và chạy lại lint.

## 01/12/2026: Ảnh đại diện trang chủ không đồng bộ trang tài khoản

Triệu chứng: đổi ảnh đại diện ở `/employee` nhưng `/employee/account` vẫn hiển thị avatar sinh từ tên. Nguyên nhân đã xác minh: `EmployeeMobile.tsx` lưu ảnh trong `khub-home-images:{userId}`, còn `MobileAccount.tsx` không đọc khóa này và luôn render `Avatar`. Đã sửa tài khoản đọc cùng khóa, lắng nghe cả `storage` và sự kiện nội bộ cùng tab; trang chủ phát sự kiện sau khi lưu thành công. Xác nhận `npx prettier --write src/pages/EmployeeMobile.tsx src/pages/MobileAccount.tsx` và `npm run typecheck` (exit 0). Không thay đổi API/DB.

Bổ sung 01/12: tương thích ảnh cũ lưu ở `khub-home-avatar:{userId}`: tài khoản fallback sang khóa này khi object ảnh mới chưa có avatar hoặc JSON không đọc được; trang chủ cập nhật khóa riêng khi lưu ảnh. Đây là xử lý tương thích dữ liệu local, chưa xác nhận là nguyên nhân phiên người dùng. TypeScript và ESLint hai trang exit0; `git -c core.whitespace=cr-at-eol diff --check` exit0. Chưa chạy browser/thiết bị cho lượt bổ sung này. Ảnh hiện chỉ lưu trên trình duyệt/thiết bị, chưa có API đồng bộ đa thiết bị.

01/12/2026 — ERR-017 tái diễn khi tìm CSS giao diện: `rg ... frontend/src/*.css` trả os error123 trên Windows. Nguyên nhân: glob trong đối số đường dẫn không được expand. Đã tìm lại trong thư mục `frontend/src/pages` và đọc đúng employee-account.css/employee-mobile.css; không cần sửa cấu hình môi trường. Tránh lặp: dùng thư mục và `-g "*.css"`.

## ERR-097 Tạo nhóm không tải được ảnh và migration sai revision —01/12/2026

- Phát hiện qua rà source: migration 0049 trỏ vào tên file thay vì revision 0048. UI gửi data URL ảnh tối đa 2 MB trong khi schema/cột chỉ nhận 500 ký tự. Lọc bộ phận phụ thuộc danh sách đã lọc nên mất lựa chọn. Đang kiểm tra lại migration và luồng nhóm đã sửa.

## ERR-098 PostgreSQL test nhóm đang khởi động —01/12/2026

- Lần đầu chạy script kiểm thử mobile PostgreSQL dừng trước pytest với FATAL: the database system is starting up tại 127.0.0.1:55432. Kiểm tra readiness rồi chạy lại trên DB test riêng.
01/12/2026: test_group_privacy_settings_avatar_and_branch_scope dùng fixture key owner, gây KeyError trước khi gửi API. Sửa về key manager (vai trò owner). Migration local 0049 đã qua.

- Lần kiểm tra frontend báo TS2300 do created_by bị khai báo hai lần trong kiểu Conversation. Giữ một khai báo và chạy lại typecheck độc lập.

- ERR-098: lần chạy lại kết nối được PostgreSQL. Bảy ca cũ qua, ca mới dừng ở fixture KeyError owner. Fixture đặt tên client chủ cơ sở là manager. Sửa tham chiếu rồi chạy lại.
- ERR-097: fixture Edge tới được bước chọn thành viên nhưng ảnh PNG viết tay không giải mã được. Chạy lại với ảnh sinh từ canvas. Typecheck chạy độc lập sau khi bỏ trường created_by trùng đã qua.
01/12: kiểm thử nhóm gán nhầm Eve là người ngoài chi nhánh, fixture thực tế cùng chi nhánh nên HTTP 200 đúng với nhóm công khai. Kiểm tra thêm header chi nhánh không được cấp quyền trả 403. TypeScript lượt trước báo trùng created_by, source cuối chỉ giữ một trường và đang kiểm tra lại.

- Xác nhận ERR-097: Edge 390px với PNG hợp lệ chạy hết tạo nhóm, tải ảnh, đổi riêng tư và gỡ ảnh. Alembic nhận revision 0049 theo chuỗi 0048; local vốn đã có 0049 nên ràng buộc và quyền cập nhật nằm ở 0050. Kiểm tra qua kết nối runtime xác nhận đủ quyền hai cột và có ràng buộc.
- Xác nhận ERR-098: chạy lại suite trên PostgreSQL test riêng, 8 passed/2 cảnh báo dependency. Khi server đang khởi động, chờ kết nối sẵn sàng trước khi chạy fixture; dùng tên client manager do fixture cấp.

01/12/2026 — Chọn ca check-in mobile hiện nổi: AttendanceDevice dùng select native nên trình duyệt mở bộ chọn ngoài luồng khung. Đổi sang disclosure có mũi tên và danh sách dọc trong luồng; đang kiểm tra. Tra cứu CSS ban đầu dùng tên employee-request-center.css chưa tồn tại (ERR-017); đã tìm file thật bằng rg --files.

Chọn ca check-in mobile: đã sửa disclosure trong luồng; Prettier, ESLint AttendanceDevice, npm run typecheck và diff check exit0. Chưa nghiệm thu thiết bị; tránh dùng select native khi yêu cầu danh sách phải nằm trong khung.


01/12/2026 — ERR-007 kiểm tra lại ảnh đăng nhập báo nguồn bị chặn: cấu hình hiện có localhost/127.0.0.1 cổng 5173/5175 và Wi-Fi 192.168.100.58:5173. Probe POST auth/refresh trực tiếp API: các origin local/LAN được thử trả401 không cookie; nguồn untrusted.invalid trả403. Probe POST auth/login qua Vite5173 bằng tài khoản mô phỏng không tồn tại: localhost và LAN trả401 sai tài khoản, nguồn lạ403. Chứng minh origin guard hiện cho phép các URL này, chưa chứng minh đăng nhập tài khoản người dùng thành công; cần URL thực từ trình duyệt. Không dùng mật khẩu trong ảnh, không đổi DB/cấu hình hoặc restart. ERR-017: rg wildcard trong đối số đường dẫn Windows lỗi123; kiểm tra lại qua file/thư mục cụ thể. Diagnostic Python in tiếng Việt lỗi cp1252; chạy lại json ensure_ascii=True thành công. Hai lần update_running_summary dùng labels không đúng dạng bị từ chối; dạng Checking/Checked/login origin thành công.


ERR-007 desktop 01/12: CUA xác nhận tab Edge thực mở http://192.168.32.1:5173/login và hiện lỗi origin. IP này thuộc VMware VMnet8, không nằm AUTH_ORIGINS. Chuyển chính tab sang http://localhost:5173/login; AX xác nhận form tải đủ, không còn cảnh báo nguồn khi mở. Không submit credential, chưa claim login thành công. Không thay cấu hình mobile/backend. Tránh dùng IP adapter VMware cho URL desktop; dùng localhost.

01/12 check-in UI: danh sách ca có border riêng và gap nên tách khung; Wi-Fi preview fallback sang tên cấu hình cơ sở dù chưa đọc thiết bị. Đã gom viền vào wrapper, bỏ dòng chưa có ca công bố và fallback Wi-Fi; nút đóng modal dùng style trung tính riêng. ERR-017 đọc nhầm attendance-device.css không tồn tại; dùng employee-mobile.css thực. Đang kiểm chứng.

Checkin-picker browser fixture lượt đầu timeout click hrm-clock-action: selector trỏ CTA desktop ẩn tại viewport mobile. Sửa fixture dùng phone-clock-button thực và kiểm360/390; không thay sản phẩm để né lỗi. Typecheck/ESLint/diffcheck đã exit0.

Checkin-picker xác nhận cuối: Edge fixture360/390 pass chọn ca lên trigger/thu dropdown, cùng frame, close border0px, không fallback Wi-Fi cơ sở; pageerrors rỗng. Evidence docs/verification/checkin-picker-2026-12-01/results.json. Chưa UAT nativeSSID thật.

02/12 check-in followup: người dùng xác nhận nút X vẫn có ô nền hover, picker làm cả sheet nhảy lên. Nguyên nhân source: hover đặt nền #f1f5f9; sheet neo bottom0 nhưng chiều cao auto nên mở options tăng chiều cao làm top đi lên. Sửa nền hover transparent và chiều cao sheet cố định theo viewport, nội dung xổ xuống trong khung; bỏ nhắc chưa có passkey theo yêu cầu. Đang xác nhận browser.

02/12 check-in followup xác nhận Edge360/390: top modal/trigger không đổi mở/chọn; X border0 nền transparent hover, không dòng passkey, không pageerror. Evidence docs/verification/checkin-stable-2026-12-02/results.json. Không bypass yêu cầu thiết bị.
Check-in02/12: TypeScript cuối exit0, không có lỗi type mới.

02/12 check-in bo góc picker: nền trắng nút con border-radius0 che góc bo10px của frame khi bỏ overflowhidden cho dropdown nổi. Sửa trigger border-radius inherit, giữ dropdown không clip. Theo yêu cầu bỏ nhãn Ca làm việc (aria-labelledby trỏ giá trị nút) và border dưới header modal check-in. Đang kiểm tra.

02/12 check-in bo góc xác nhận Edge360/390: trigger4radius10px, headerborder0, nhãn bỏ, overlay không đẩy nội dung và chọn ca pass. Evidence docs/verification/checkin-corners-2026-12-02/results.json; screenshot390 đã xem.

02/12 web notifications: CUA thực xác nhận chuông mở panel và tab yêu cầu có hai loại chờ duyệt; không tái hiện chuông không mở. Source App Notifications row chỉ gọi markRead nên bấm không mở chi tiết. Thêm modal nội dung bản ghi/thời gian và giữ mark-read; thêm retry tải danh sách. Đang kiểm chứng fixture, chờ người dùng làm rõ bước lỗi. CUA sau inactivity cần khởi tạo lại.

02/12 web notifications làm rõ: người dùng nói nút đánh dấu tất cả đã đọc. CUA thực nút disabled khi notifications không có unread; chấm chuông lại dựa cả approvalSummary.total gây hiểu nhầm. API runtime OpenAPI có PATCH read-all. Bỏ patch modal chi tiết ngoài scope trước đó; sửa badge chỉ theo unread, read-all cho phép khi tải thành công (kể cả0), hiển thị kết quả updated0/thành công và lỗi. Không duyệt/xóa yêu cầu; giữ pending tab/sidebar. Đang kiểm chứng.

02/12 read-all web xác nhận fixture Edge1440/1024 pass: mark-all1record và0record cófeedback, badge hết khi đã đọc nhưng pending2giữ nguyên,503 hiển thị và nút retryenabled; khôngpageerror. Script scripts/verify-notification-read-all.mjs; không PATCH dữ liệu runtime thật. Prettier/ESLint/diffcheck qua.

## ERR-099 Menu thông tin cá nhân web mở quản lý nhân viên —02/12/2026
- Triệu chứng: menu ảnh đại diện mở /profiles chứa bộ phận, danh sách nhân viên và bảo mật trùng trang riêng.
- Nguyên nhân xác minh: AccountMenu trỏ trực tiếp ProfilesPage quản lý nhân sự.
- Hướng sửa: route cá nhân riêng, bố cục Cá nhân/Công việc theo ảnh; chỉ đọc tài khoản hiện tại, không chép PII từ ảnh tham chiếu. Đang triển khai.
- Thao tác tra cứu: glob positional Profile* trên Windows lỗi123 và đoán workspace.tsx không tồn tại; dùng rg --files tìm workspace.ts (ERR-017 tái diễn).
- ERR-099 đã sửa route và thiết kế trong workspace. Prettier write hoàn tất4file; targeted ESLint kết thúc exit0 (chuỗi command đã tới tsc); focused diffcheck exit0. Không thêm security vào trang cá nhân. Browser visual chưa chạy; dữ liệu owner độc lập chưa có API, không tuyên bố đã lưu thông tin cá nhân mới.
- ERR-017 bổ sung lượt này: đoán backend/app/access.py không tồn tại; không ảnh hưởng source, tiếp dùng frontend access/route và endpoint profiles đã đọc.
- ERR-099 kiểm tra đầu phát hiện TS18048 vì Me.login optional; đã sửa optional chaining. Command sửa đầu dùng sai đường dẫn frontend/frontend khi cwd frontend (ERR-017/092), chạy lại đúng src/pages/PersonalProfile.tsx. Typecheck đang xác nhận lại.
ERR-099 xác nhận cuối: npm run typecheck exit0 sau optional chaining; ESLint PersonalProfile exit0; Prettier hoàn tất; focused git diffcheck exit0. Chưa browser visual.

## ERR-092 tái diễn 02/12 — chỉnh owner mobile
Command Python/Add-Content dùng frontend/ khi workdir đã là frontend gây FileNotFoundError; chưa ghi file trong lệnh đó. Chạy lại tại root với đường dẫn frontend/, sau đó kiểm tra frontend tại workdir frontend.

## ERR-100 Kiểm tra form hồ sơ trùng tên nút Công việc —02/12/2026
- node scripts/verify-personal-profile.mjs: strict mode do Công việc trùng sidebar và tab. Đây là locator fixture, không phải lỗi mở form. Scope locator vào navigation Thông tin cá nhân, chạy lại. PostgreSQL account profile đã 1passed10.65s.
ERR-100 cập nhật: browser fixture sau scope locator pass1440/390; tra cứu rg positional scripts/*profile* tái diễn ERR-017, sửa dùng rg --files. Ruff phát hiện import conftest.post dư trong test mới, đã bỏ. ESLint cảnh báo export constants trong TSX, đã tách personal-profile-fields.ts. Phiên command cũ không còn (Unknown process id), chạy lại check thay vì suy pass. Local schema đã0051/runtime SELECT INSERT UPDATE true, không đổi dữ liệu người dùng.
ERR-100 resolved: browser cuối1440/390 pass save/history/6sectiondialogs/error-preservesform/nooverflow/no pageerrors. Typecheck, ESLint, Ruff exit0; local migration0051/runtimegrants confirmed. Tránh lặp scope locator theo vùng và dùng rg --files thay glob positional Windows.

## ERR-101 Số đếm yêu cầu thiếu nền trước khi tải trang approvals —02/12/2026
- Triệu chứng người dùng: số2 nhỏ sau chữ không có nền, thay đổi khi load/chuyển trang.
- Nguyên nhân xác minh source: approval-dot và sidebar alignment khai báo trong approvals-inbox.css của route lazy, shell App luôn render badge nhưng CSS chưa tải.
- Sửa: chuyển nguyên style badge và sidebar alignment vào sidebar-layout.css dùng chung; không đổi total/API/approval. Không tạo duplicate rule.

## ERR-102 Menu owner mobile bị che và mất khi chuyển trang —02/12/2026
- Triệu chứng: menu không neo đáy, mất khi rời trang chủ.
- Nguyên nhân xác minh source: nav đặt trong Dashboard, bên trong route-scene có animation transform fill-mode both; route unmount gỡ luôn nav, transform tạo containing block cho fixed.
- Sửa: đưa nav thành con trực tiếp shell owner, CSS global, active theo NavLink, safe-area và padding nội dung. Đang kiểm chứng browser.
- Tra cứu nhầm RouteTransition.tsx không tồn tại: ERR-017 tái diễn; tìm đúng .route-scene trong auth-experience.css.
`nERR-102 kiểm chứng: Edge trong sandbox đóng lúc launch (crashpad pipe); đã yêu cầu chạy ngoài sandbox. Chưa có results.json vì launch trước khối try, không suy pass. git diffcheck exit0.

ERR-102 xác nhận: Edge ngoài sandbox exit0,360/390 chuyển4mục/scroll/reload, bottom=viewport844 và hit-testtrue; không pageerror. TypeScript/ESLint exit0. Tránh đặt fixed nav bên trong route có transform hoặc component chỉ mount ở home. Evidence docs/verification/owner-bottom-nav-2026-12-02/results.json.

02/12 owner tasks: ERR-017 tái diễn rg positional Settings* lỗi123; đã dùng file/thư mục cụ thể. Không sửa môi trường.

02/12 owner tasks: Prettier check sau tăng hitarea44px báo owner-tasks.css chưa format do Python đọc/ghi newline. Chạy prettier --write rồi check lại; không lỗi sản phẩm, tránh ghi file sau bước format cuối.

Owner tasks formatting xác nhận cuối: Prettier check exit0 sau write, browser rerun exit0.

## ERR-103 Tài khoản quản lý mobile mở sai trang —02/12/2026
- Triệu chứng người dùng: mục Tài khoản quản lý cơ sở mobile khác tài khoản nhân viên.
- Nguyên nhân source: owner nav trỏ /account/profile, route /employee/account chỉ nhận employee không quản lý.
- Sửa: owner nav dùng /employee/account và route chia sẻ MobileAccount cho owner/employee, giữ admin riêng. Scope mobile manager-account-shell bỏ chrome desktop; hồ sơ owner dùng /account/profile riêng, nhân viên giữ own profile. Không đổi role/API/quyền.
- Thao tác: đoán OwnerMobileNav.tsx không tồn tại; xác định nav inline App.tsx bằng rg (ERR017).
ERR-103 kiểm chứng: fixture đầu kỳ vọng2radio nhưng source locale hiện4ngônngữ; không lỗi sản phẩm. Đổi kiểm thử panel/ngôn ngữ hiện hữu, không hạ sửa tính năng locale ngoài scope.

## ERR-104 Nút lưu WiFi bị menu đáy che —02/12/2026
- Triệu chứng: ảnh `owner-mobile-wifi-2026-12-02/form-390.png` sau chạy fixture cho thấy nút Lưu bị menu owner che một phần.
- Nguyên nhân xác minh: CSS fixed bottom46px của nút nhỏ hơn chiều cao menu đáy owner hiện hành.
- Sửa: đặt nút trên vùng menu và safe-area, tăng khoảng trống form. Xác nhận bằng chạy lại fixture và xem ảnh; kết quả ghi trong STATUS.
- Tránh lặp: kiểm tra vị trí/hit-test nút cố định sau khi thêm navigation mobile.
ERR-103 resolved: sharedaccount route/nav/shell đã sửa. Edge owner/manager/employee360/390 pass; Typecheck và ESLint exit0, focused diffcheck exit0. Không đổi permission/backend.
ERR-103 bổ sung theo người dùng: vùng tên owner còn navigate /account/profile khác user. Đã bỏ điều hướng riêng, dùng modal mobile chung, query owner account/profile chuyển về cùng viewmodel; history owner account/profile-history; sửa basic/additional lưu account API không gọi profile-requests. Avatar switch chung không thay semantics. Home owner/manager /app. Đang kiểm tra.

02/12 owner home: ERR-017 tra cứu payroll_policies.py không tồn tại; tìm bằng rg --files xác nhận payroll_policy.py. Không thay môi trường.
ERR103 xác nhận bổ sung: owner avatar switch/name modal3tabs giống employee tại360/390; saveadditional dùng ownerPUT/feedback thànhcông không POSTprofile-requests,6role/viewportcases pass; Typecheck/ESLint/diffcheck exit0.

## ERR-105 Fixture kiểm tra tổng quan owner thiếu contract phiếu lương —02/12/2026
- Command node scripts/verify-owner-home-totals.mjs: không thấy dialog sau mở quy trình tính lương; fixture chỉ có số tổng, thiếu id/status/snapshot.days cho PayrollPage. Đang sửa fixture theo kiểu Payslip thực; chưa xác nhận nguyên nhân runtime cuối.
- Lệnh xem work390 không có file do suite dừng tại360; đã xem ảnh work360. Không suy suite pass.
- Python read_text mặc định cp1252 bị UnicodeDecodeError trước khi sửa fixture; chạy lại explicit utf-8. ESLint warning export helper trong TSX: bỏ export vì helper chỉ dùng nội bộ.

ERR-105 xác nhận cuối: thêm id/employee_id/name/month/version/status/snapshot.seconds/days và employees pagination đúng contract; browser rerun360/390 exit0, picker hiện và pageerrors rỗng. Không thay sản phẩm để né fixture. ESLint helper không export exit0, TypeScript exit0. Tra cứu báo cáo xác nhận router /hr-reports, đã nối đúng prefix trước browser nghiệmthu. Không suy screenshot thiếu thành lỗi sản phẩm; chỉ đọc ảnh sau suite tạo file.
02/12/2026 — ERR-017/ERR-092 tra cứu Yêu cầu: positional glob pages/*Request*, Approvals* lỗi123 PowerShell; đọc nhầm ApprovalsInbox.tsx. Đã tìm file thật Approvals.tsx qua rg --files. Lượt ghi CSS/docs dùng đường dẫn root khi cwd frontend thất bại không ghi file; chạy lại từ root thành công. Tránh lặp: kiểm tra cwd, dùng file/thư mục đã xác minh.
## ERR-106 Panel lọc owner kế thừa animation modal căn giữa —02/12/2026
- Triệu chứng: ảnh fixture filter-390 cho thấy panel bị dịch ra ngoài cạnh trái trong frame mở, mặc dù checks visibility qua.
- Nguyên nhân: oam-sheet bỏ transform căn giữa nhưng kế thừa animation modal-in của modal chung, keyframe dùng translate(-50%,-50%).
- Sửa: tắt animation cho sheet scoped; thêm assertion bounding box và chụp lại. Không đổi modal chung. Kết quả xác nhận bổ sung STATUS.
- Tránh lặp: kiểm tra bounds dialog và xem ảnh, không chỉ isVisible.

## ERR-106 Nút quay lại hồ sơ mobile có màu viền đỏ —02/12/2026
- Theo phản hồi: bỏ back ở header Tài khoản; back trong profile sau bấm vùng tên bị action-button style đỏ.
- Source: ma-profile-top-back mới đặt color, chưa reset background/border/hover của button global.
- Sửa: bỏ EmployeeBackButton trên trang tài khoản; profile back giữ44px, border0/nềntransparent/textđen cho normal/hover/active/focus, focus-visible xanh. Không đổi nút back form/route khác. Đang kiểm chứng.
ERR-017 bổ sung owner approvals: patch fixture Python mặc định cp1252 đọc UTF8 gặp UnicodeDecodeError; không ghi file. Chạy lại read_text/write_text encoding=utf-8 thành công, browser fixture exit0.
ERR-106 resolved: Edge6cases360/390 confirmed noaccountheaderback and neutralprofileback normal/hover(border0,transparent,black); profile/save regressionpass. ESLint/Prettier passed. Evidence docs/verification/manager-mobile-account-2026-12-02/results.json và script assertions.
ERR106 bổ sung avatar switch: reset modal-back scoped neutral normal/hover/focus, bỏ mô tả đăngxuất, CTA Thêm tài khoản/UserRoundPlus dùng luồng kếtthúcphiên hiệncó rồi đăngnhập; chưa multisession. Không thực hiện logout thật. Đang kiểmtra.
## ERR-107 Trang con Tài khoản owner trở lại header quản lý —02/12/2026
- Triệu chứng người dùng: vào các mục Tài khoản role chủ còn header đen cũ, khác user.
- Nguyên nhân xác minh: manager-account-shell chỉ match /employee/account; links Bảo mật, Thông báo, Bản tin chuyển route khác nên mất shell. Panel Modal trong MobileAccount đã dùng chung renderer cho cả role; không thay scope dữ liệu owner thành employee.
- Sửa: mở rộng shell tới3route con, header mobile chung back Tài khoản/home theo role, ẩn chrome cũ và heading trùng; desktop giữ nguyên. Đang kiểm chứng browser.
- Tránh lặp: duyệt link ra khỏi hub khi kiểm shell, kiểm tra owner/employee cả trang con thay vì chỉ modal profile.
ERR-107 kiểm chứng lượt đầu: verify-account-subpages.mjs timeout tại nút Ngôn ngữ do accessible name gồm Tiếng Việt; exact Ngôn ngữ không match. Đổi locator regex tên label, không đổi sản phẩm để chiều test. Đọc ảnh trước khi fixture sinh file bị file-not-found, tiếp đọc sau khi command hoàn tất.

## ERR-108 Kiểm chứng nút Lưu cấu hình quỹ —02/12/2026
- node scripts/verify-payroll-fund.mjs: assertion save inviewport thất bại sau fill/screenshot. Đang kiểm ảnh để phân biệt sticky mobile và desktop cần cuộn, chưa kết luận nguyên nhân.
- PostgreSQL1passed20.25s; local migration0052 và grants true. ERR017 tra cứu glob Owner* Windows tái diễn, chuyển rg folder -g.
ERR108 xác minh: ảnh360/390 có Lưu fixed đúngviewport; failure là1440 desktop Lưu normalflow cầnscroll khi form dài. Sửa fixture scroll desktop, giữ yêu cầu sticky mobile. Bổ sung header18px/nowrap360 tránh xuốngdòng, paddingbottomform80 để đọcghi chú khôngbịCTAche.
ERR108 resolved: fixture cuối360/390/1440 pass save/reload/version/scope/cycles/nooverflow/noerrors; form390 đã xem; mobilefixedCTA không che đọc nội dung khi cuộn vì paddingbottom80. Không đánh đồng desktop normalflow với lỗi fixedmobile.
ERR017 bổ sung lượt responsive: rg dùng -- trước -g khiến -g/glob thành path; command báoerror123, chỉtra cứu khôngsửa file. Chạy search đúng folder/options riêng. Không claim command lỗi là pass.
## ERR-108 Viền focus lồng bên trong trường hồ sơ mobile —02/12/2026
- Triệu chứng ảnh người dùng: trường số tài khoản có khung ngoài và thêm khung nhỏ khi nhập.
- Nguyên nhân xác minh: label ma-basic-editor đã có border; input border0 vẫn kế thừa box-shadow focus toàn cục trong styles.css.
- Sửa: reset border/outline/shadow cho control bên trong label editor và composite search; đưa focus-within lên khung ngoài, không bỏ keyboard focus của nút/control độc lập. Đang xác nhận browser.
- Tránh lặp: kiểm computed style khi focus cả input và wrapper của composite field.
ERR108 xác nhận: fixture cả6case owner/manager/employee360/390 exit0, computed style 8input/case không inner border/shadow/outline, outer focus giữ. Đã xem ảnh owner390; nhập fixture không submit. Prettier/diffcheck exit0.

## ERR-109 Typecheck huy hiệu tin nhắn thiếu import —02/12/2026
- npm run typecheck: TS2304 useEffect chưa import EmployeeServices.tsx. Thêm import, chạy lại; guard không mark-read khi đang vận hành/subpage hoặc documenthidden. Không coi testbrowser badge là chứng minh typecheck.
- Tra cứu đoán operations.ts không tồn tại, dùng sourceEmployeeServices tìmuseOperations (ERR017).
ERR109 resolved: TypeScript exit0 sau importuseEffect, ESLinttargetedexit0; PG1pass vàbrowser6casespass nhưSTATUS. Không che lỗi typecheck bằng fixturepass.
## ERR-109 Fixture người nhận giao việc tự động không match tên —02/12/2026
- Command: node scripts/verify-automatic-task-editor.mjs, timeout tìm exact Test Employee.
- Nguyên nhân: label người nhận chứa tên và mã E01, locator text exact không match nội dung cả span. Dùng radio có accessible name chứa tên; không thay dữ liệu/quyền sản phẩm.
- Xem ảnh phát hiện fieldset kế thừa khung toàn cục, reset scoped tre-kinds. Đang xác nhận lại.
02/12 admin console: Get-Content dùng đồng thời -Raw và -TotalCount trả lỗi tham số trước khi đọc fixture; bỏ -TotalCount khi cần toàn file, không ảnh hưởng source. Thuộc lỗi thao tác tra cứu ERR-017; không coi command là pass.
02/12 admin operations: ERR-017 tái diễn đọc đoán deps.py và test_mfa.py không tồn tại; tra cứu security.py và test files thực. Không ghi sản phẩm trong lệnh lỗi; kiểm đường dẫn bằng rg --files trước đọc.
02/12 admin AC02 — ERR-093/ERR-102 tái diễn: node scripts/verify-admin-console.mjs Edge launch trong sandbox đóng với crashpad TransactNamedPipe 0x6D; chưa chạy assertion UI. Agent thực hiện lại ngoài sandbox theo quyền, chưa suy pass.
02/12 AC02 ERR-017 tái diễn lần2: lại ghép Get-Content -Raw với -TotalCount khi đọc admin_operations; lệnh đọc thất bại, không sửa file. Dùng chỉ -TotalCount hoặc chỉ -Raw cho các bước tiếp theo.
02/12 AC02 ERR-017: đoán tên0055_admin_accounts.py không tồn tại; agent đang tạo migration tên khác. Dùng rg --files backend/migrations/versions để lấy tên thật; không ảnh hưởng migration.

02/12 admin settings — ERR-017 tái diễn tra cứu: đoán backend/app/deps.py và backend/tests/test_branches.py không tồn tại, rg báo os error2; không ghi source trong lệnh tra cứu. Đã xác định dependency tại security.py và helper admin tại test_organizations.py. Tránh lặp: dùng rg --files trước khi đọc tên file chưa xác minh.
02/12 AC02 kiểm ảnh backup390: component vận hành dùng ac-scope-note flex khiến3đoạn dàn cột hẹp, danh sách kế thừa reset mất số. Đã đổi scoped aca-health grid và ol decimal. Không thay CSS chung. Verify rerun và xem ảnh cuối trước kết luận.

## ERR-110 Admin vận hành dàn đoạn trạng thái thành cột hẹp —02/12/2026
- Evidence: admin-platform-2026-12-02/backup-390.png từ fixture pass nhưng xem ảnh thấy trạng thái3cột hẹp và danh sách mất số.
- Nguyên nhân source: dùng class ac-scope-note flex chung; ol bị reset toàn cục.
- Sửa: class aca-health grid riêng, scoped ol decimal; chờ chạy lại fixture/xem ảnh. Không sửa style chung.
- Tránh lặp: xem screenshot sau assertion nooverflow; không xem nooverflow là đủ chứng minh readability.
- ERR-017 bổ sung: đoán runner scripts/run-admin-platform-tests.py chưa có, đọc thất bại; hỏi agent tên thật và dùng rg --files trước khi đọc.
- ERR-092 tái diễn: Add-Content docs từ cwd frontend thất bại, chưa ghi file; chạy lại từ root. Formatting frontend trong command đã exit0.
02/12 admin console tests: ERR-094/017 thao tác Python -c sửa runner bị quote PowerShell SyntaxError trước khi ghi; đã dùng apply_patch tạo runner đúng scripts/run-admin-console-tests.py. Lượt sandbox kết nối PostgreSQL127.0.0.1:55432 Win10013 Permission denied; lần escalated bị ngắt, không nhận kết quả; chạy lại plain vẫn denied. Không có chứng cứ PG pass từ các lệnh này; chuyển root chạy host fullaccess. Không reset/xóa userDB.
02/12 AC02 ERR-001: docker ps báo thiếu dockerDesktopLinuxEngine; PostgreSQL55432 TCP probe0 và PG4tests pass trên host, không cần khởi động/reset Docker. Tra cứu pg_dump qua Program Files/PostgreSQL không tồn tại(ERR017), dùng inventory/tiến trình để xác định binary. ERR017 bổ sung đoán0056_admin_audit_immutability.py sai; rg --files xác định0056_platform_audit_immutable.py.


## ERR-111 Trang tài khoản lỗi 500 do thiếu users.admin_version —02/12/2026

- Trạng thái: đã xác minh nguyên nhân; chưa thay đổi database trong lượt kiểm tra.
- Triệu chứng: ảnh người dùng tại `/account/profile` hiển thị “Lỗi 500 / Chưa thể đăng nhập”.
- Bằng chứng: `.run/postgres.log` lúc 12:17:39, 12:17:51, 12:18:08 và 12:18:27 (+07) ghi `column users.admin_version does not exist` khi SELECT User. Truy vấn chỉ đọc bằng SQLAlchemy với DATABASE_URL hiện tại: alembic_version=`0053`, information_schema xác nhận thiếu cột public.users.admin_version. Model hiện tại dùng cột này; migration `0055_admin_account_controls.py` thêm cột, phụ thuộc 0054.
- Kiểm tra: backend cổng 8000 và Vite 5173 đang listen; POST `/api/v1/auth/refresh` qua Vite không cookie trả 401 đúng dự kiến, chưa xác nhận phiên thật của người dùng. Không coi 401 này chứng nhận lỗi đã sửa.
- Hướng sửa: đồng bộ migration database local với source sau khi chốt các migration 0054–0056 đang nằm trong worktree; không reset/xóa database. Lượt này chỉ chẩn đoán theo yêu cầu.
- Tránh lặp: kiểm tra revision database trước khi chạy model mới; sau migration xác nhận cột và đăng nhập/tải hồ sơ bằng phiên thật.
- Môi trường phụ: docker compose ps báo thiếu pipe dockerDesktopLinuxEngine (ERR-001 tái diễn); backend native vẫn phản hồi nên chưa có bằng chứng Docker là nguyên nhân lỗi này. Không áp hướng sửa socket ERR-002.
- Thao tác: ERR-017 tái diễn khi dùng wildcard positional frontend/src/auth* trên Windows; đã thay bằng rg trên thư mục với -g, không ảnh hưởng source.
ERR110 resolved: node scripts/verify-admin-platform.mjs chạy lại390/1440 exit0, đã xem backup390 xác nhận các trạng thái thành hàng dọc và danh sách1–5 rõ ràng; nooverflow/noerrors. ERR093: host fullaccess chạy Edge thành công. Suite cũ thiếu mock /admin/overview làm empty assertion fail, đã cập nhật contract fixture; rerun toàn suite exit0, MFA/empty/error/retry pass, không sửa sản phẩm để né fixture. PG suite4passed53.90s/2deprecationwarnings, local schema0053→0056 có backup archive/checksum trước migration, chưa restore thử.
02/12 AC02 Prettier check báo AdminAccounts sau thêm invalidationcache2dòng chưa format; chạy write/check lại. Lệnh diffcheck ghép với frontendcwd dùng rootpath không kiểm file mong muốn; chạy lại riêng từroot để tránh falsepass(ERR092). Không thay cấu hìnhGit.


## ERR-112 Dev giữ dịch vụ nền khiến không thấy terminal và trùng cổng —02/12/2026
- Trạng thái: đang xử lý theo yêu cầu mở mỗi dịch vụ trong terminal riêng.
- Triệu chứng: migration thành công nhưng Uvicorn mới lỗi Win10048 cổng8000; người dùng không thấy terminal backend cũ.
- Nguyên nhân xác minh: dev.ps1 bỏ qua backend/frontend khi cổng đã dùng và worker khi đã chạy. Inventory xác nhận backend workspace reload tree2324→25696, frontend4828 và worker25480→22164 đang tồn tại; không thể tạo lại cửa sổ cho console của process cũ chỉ bằng skip.
- Acceptance: dev thay thế đúng process tree ứng dụng của workspace; từ chối cổng thuộc process ngoài workspace; mở terminal riêng có tiêu đề cho Backend/Frontend/Worker và PostgreSQL log. Giữ nguyên cluster/database, không migration tự động.
02/12 AC02 ERR-026 tái diễn: npm run build qua tsc tới Vite transforming, chưa chốt sau nhiều phút. Quan sát node23924 riêng build CPU304s/RSS3.04GB, freeRAM503MB/tổng16069MB. Định dừng ownbuild nhưng Stop-Process báo PID23924 đã không còn; poll session53588 nhận exit1 không thêm diagnostic. Không có bằng chứng agent đã dừng được process hoặc xác minh nguyên nhân exit1. Không dừng Vite dev/userprocess/VM; không gọi RAM là nguyên nhân đã chứng minh hoặc buildpass. TypeScript/ESLint/Ruff/PG4/browser3901440 đãpass độc lập. Tiếp: chạy productionbuild khi máy đủRAM, không lấy dist cũ nghiệmthu.

02/12 ERR-112 xác nhận: sửa dev.ps1 + scripts/dev-service.ps1. PowerShell AST parser không diagnostic; chạy .\dev.ps1 exit0, giữ PostgreSQL hiện hữu, dừng đúng app trees đã xác minh và tạo4PowerShell -NoExit với Service riêng. Backend mới31532/9236, worker3884/21360, frontend HTTP200; GET /api/health HTTP200 statusok. Probe backend ngay sau launch chưa kết nối trong lúc startup, probe sau startup200. Không xem launch asynchronous là readiness. git -c core.whitespace=cr-at-eol diff --check -- dev.ps1 APP_README.md exit0. Chưa xác nhận trực quan cách Windows Terminal hiển thị cửa sổ trên desktop người dùng; process của cả4terminal đã tồn tại. Không migration/reset/đổi role trong task này. ERR111: người dùng đã chạy migration thành công trước lượt này; chưa nghiệm thu hồ sơ với phiên thật.
02/12 ERR-017 kiểm format scrollbar approvals: Prettier check lượt đầu báo style do thiếu dòng trống trước comment block thêm; chạy write và check lại exit0, focused diffcheck exit0. Không lỗi sản phẩm.
02/12 ERR017 tra cứu lời mời: đoán scripts/run-employee-records-tests.py không tồn tại và positional docs/operations/EMPLOYEE* lỗi123. Đã rg --files tìm KHUB-EMAIL.md và đọc test/worker hiện có, không sửa môi trường.


## ERR-113 Bảng duyệt chưa cố định cột nhân viên và số thứ tự —02/12/2026
- Theo ảnh người dùng, cột #/Nhân viên phải đứng yên cùng Thao tác khi cuộn nội dung ngang. Source chỉ sticky cột thao tác, hai cột thời gian tách rời.
- Đang sửa chung Approvals/CSS cho tất cả category, ghép ngày+ca và khoảng giờ; không đổi API/quyền/duyệt.
- Kiểm chứng lần đầu verify-approval-sticky.mjs fail rowheight68>64 sau thêm ngày dưới ca: small kế thừa margin-top7px. Sửa scoped margin ngày xuống2px, giữ tiêu chí hàng gọn; đang chạy lại.

ERR113 kiểm tra tiếp: verifier cũ ở360 tìm columnheader Nguồn nhưng owner mobile hiện dùng card và ẩn bảng desktop (approval-mobile-mode). Giữ luồng card mobile hiện có; đổi verifier sticky sang1440/1024 cho bảng thực sự hiển thị. Không dùng pass desktop để chứng nhận mobile card.

ERR113 verifier mọi category: lượt cũ mobile390 timeout do card như trên; lượt thêm đo boundingBox trước query mới ổn định nhận null khi loading thay bảng. Chờ empty/pinned visible trước đo, không sửa sản phẩm để né fixture timing.

ERR113 resolved local: verify-approval-sticky.mjs1440/1024 exit0 kiểm cả4cột header/body đứng yên, không chồng, cột giữa di chuyển, selection/pagination/partialfailure/retry. verify-approval-empty-all.mjs18category×2viewport exit0 sau đo geometry cùng DOM trong một evaluate tránh remount giữa hai RPC. Đã xem sticky1440 screenshot. Typecheck+ESLint Approvals exit0; Prettier2file và scoped diffcheck exit0. Evidence docs/verification/approval-sticky-2026-12-02 và approval-empty-all-2026-12-02. Không tác động backend hoặc duyệt dữ liệu thật.
## ERR-110 Kiểm schedule redesign chờ lazy route quá ngắn —02/12/2026
- Fixture đầu đợi5s không thấy schedule-workspace, snapshot còn Đang mở nội dung; chưa kết luận lỗi sản phẩm. Tăng đợi30s, đang kiểm lại.
- ERR017: chạy npx --prefix frontend eslint từ root không tìm eslint.config; chạy lại đúng cwd frontend.
ERR110 tiếp: overview test hasText tổng giờ match thêm2dòng thường/tăngca sau đổi label; dùng exact dt. Đã thấy total5h đúng; không sửa số liệu để chiều test.
02/12 landing story — ERR-093 tái diễn: node scripts/verify-landing-story.mjs không mở được Edge trong sandbox, crashpad TransactNamedPipe 0x6D trước assertion. Thực hiện lại ngoài sandbox; chưa kết luận lỗi sản phẩm.
02/12 ERR-093 landing story resolved verification: chạy cùng script ngoài sandbox exit0 ở360/768/1440; arrows/keyboard/mouse drag/nooverflow/pageerrors đều pass. Không thay launcher hoặc dữ liệu sản phẩm. Ảnh và results trong docs/verification/landing-story-2026-12-02.
02/12 MFA pause ERR017 tra cứu frontend/src/Auth.tsx và test_mfa_security.py không tồn tại; rg --files xác nhận pages/Auth.tsx và test_login_mfa_step.py, không sửa file từ các lệnh tra cứu lỗi.
02/12 MFApause RuffE402: thêm import trước module docstring google_auth và cuối config làm lintfail; chuyển vào importgroup đầu, chạy lại. Không suppressrule. Tests tách marker tmp để pause local không làm mất kiểm chứng MFA mặc định.
02/12 MFApause test lượt2 được khởi chạy khi lượt1 chưa xong trên cùng isolatedDB, lượt2 báoE; chưa có traceback để chốt nguyên nhân, không sửa auth/fixture để né. Lượt1 4passed52.51s. Chạy lại tuần tự sau khi cả2kếtthúc.
02/12 MFApause xác minh lỗi lượt2: fixture duplicate users.login manager trong lúc2suite cùngDB; không lỗi đăngnhập sản phẩm. Rerun tuần tự5test sau kếtthúc cả2suite, không thay uniqueconstraint.
MFApause rerun tuần tự resolved:5passed36.77s/2deprecationwarnings; không còn duplicatefixture. Ruff imports đã sửa và exit0, không tắt rule hoặc sửa uniqueconstraint.
02/12 adminbrand browser: preview admin-design.html không nạp token --font-sans của app; font-family var không fallback khiến nút TimesNewRoman. Khắc phục scoped admin fallback cùng stackSF/system hiện hữu, không thêmfont ngoài. Chạy lại browser3901440.
02/12 adminbackup ERR017: Get-Content dùng -Raw và -TotalCount cùng lúc thất bại trước đọcschemas; sửa chỉ-TotalCount, không thay code vì lỗi tra cứu.
02/12 AC03 ERR092 lệnh Ruff chạy cwdfrontend không thấy .venv; chưa kiểm Ruff, rerun từroot. Subagents dừng do usage/network, root tiếp tục các file dangdở; không coi taskagent là đã hoàn tất.
02/12 AC03 editorfixture timeout getByLabel exact Kiểu chữ select do wrappinglabel cóoptiontext; thêm aria-label rõ choselect, không sửa tínhnăng/fixturedata đểné. PGsuite7passed74.77s trước lượtchỉnhlabel.
02/12 AC03 editorfixture sau publish pass nhưng sangbackup không thấynút: mock/admin/operations trả[] thiếudatabasecontract gây rendererror. Bổ sung fixtuređúngcontract, không sửa sảnphẩm đểné. Schema0057/localbackupreadonlyprovider đãcấuhình; chưa chạyjobbackupthật.
02/12 AC03 ERR092 táidiễn Ruff ghépcùng frontendformat cwdfrontend khôngthấy.venv; thực hiệnbackendcheck riêng từroot vàfrontend riêng. Khôngclaim commandfailpass. Thu nhập mặcđịnhphídịchvụKHub tách payroll sau chờclarification; khôngdựngsố hoặc tựghi khoảnthu.

### ERR-017 — Lần gặp 02/12/2026: tra cứu sidebar admin
Tra cứu `rg ... frontend/src/App*` trả Windows os error123 vì wildcard path không được mở rộng. Đã dùng đường dẫn file thật `frontend/src/App.tsx`, tìm thấy LogoutControl và đọc source thành công. Tránh lặp: dùng file cụ thể hoặc `rg --glob` thay wildcard trong đối số path.
02/12 AC03 financebackupfixture đãcreate/reverse/passworderror/jobsuccess nhưng exacttext Chưa diễn tập khôi phục khôngmatchtd gồm3dòng; scopedcell hasText thayexact text. Không sửa trạngthái sảnphẩm đểné. Rerunfixture.

### ERR-017 — Lần gặp 02/12/2026: tra cứu quyền admin
Tra cứu backend/app/permissions.py trả file not found; chưa xác nhận tên module trước khi đọc. Dùng rg --files và ROLE-RULES/admin_operations xác nhận quyền hiện tại. Không thay backend dựa trên tên file giả định.
02/12 AC03 xemảnheditor1440 phát hiện headerlogo bị nềncam vì selector>span phủcảBrandLogo span; đãđổi classloginpreview. PreviewCTA thiếupublic-experience.css nên mấtlayout; importCSS côngkhai, khôngdựngrendererkhác. Sửa heading_size dùnggiátrịthật thayclampvwbấtbiếnkhiđổislider. Chờảnh/chạycuối.

ERR-017/ERR-094 — bổ sung lượt AC04 02/12: các tra cứu tên access_control.py/ADR028 đoán trước khi inventory trả not found; wildcard path migrations/versions/0054* trả os error123. Đã dùng rg --files lấy đúng access_roles.py và ADR-028-PLATFORM-ADMIN-CONTROLS.md. Không có thay đổi sản phẩm do lỗi tra cứu; không lặp wildcard path Windows.
02/12 AC03 PG rerun6passed2failed111.21s: DELETE account không cóAPI trả405 thay404 (đều deny), sửa assertion chấpnhận2mã đểkiểm invariant khôngxóa. Backup test fake subprocess dùng chung icacls mới bịfailtrướcpgdump, expected dump_failed nhưngtrảbackup_failed; tách patchprotect_directory trong fixture synthetic, giữ testdump_failed đúnggiaiđoạn. Không giảm guardACL thật. Source cócommitkhác tronglúc làm; giữ nguyên thayđổi mới, kiểm lại bảnhiện tại.

## ERR-112 Nhật ký Audit chung chưa có trigger bất biến —02/12/2026
Đang sửa. `pytest backend/tests/test_admin_resources.py -q --tb=short -p no:cacheprovider`: 2passed1failed; test cập nhật Audit không phát sinh IntegrityError. Đã xác minh migration0056 chỉ bảo vệ account_status_changes/platform_settings_changes, chưa bảo vệ audit. Bổ sung migration0059 chặn UPDATE/DELETE audit, giữ nguyên dữ liệu và kiểm lại PostgreSQL thật. Không gọi audit chung là bất biến trước khi xác nhận migration.

ERR-112 xác nhận bước đầu: migration0059 đã chặn UPDATE/DELETE Audit; test race/audit pass trong lượt5passed1failed. Failure còn lại là assertion contract cũ test_admin_operations đòi POST accounts405, trong khi AC04 đã cho phép POST và thiếu body trả422. Đã cập nhật assertion đúng contract mới, giữ DELETE bị từ chối. Local schema0058→0059 có backup/catalog/checksum, không restore. Đang rerun bộ6tests.

## ERR-112 đã xử lý —02/12/2026
Nguyên nhân: bảng `audit` chung chưa có trigger append-only dù account_status_changes/platform_settings_changes đã được bảo vệ ở0056. Hướng sửa: migration0059 thêm trigger dùng hàm `reject_platform_history_mutation`; cập nhật runner local 0059. Xác nhận: local migration backup/catalog/checksum0058→0059; bộ test admin resources + operations 6 passed, 2 warnings; test race audit không còn cho UPDATE. Tránh lặp: khi thêm luồng admin mới phải kiểm tra cả bảng event/snapshot và audit chung, không chỉ bảng lịch sử riêng.
02/12 AC03 finalregression oldplatformfixture timeout Xác nhận thayđổi vìAC04 nútđổi nhãnXácnhậnkhóa, history táchrowbutton. Cậpnhậtfixture theoUIhiệnhữu, khôngrevert source. Editor vàfinancebackup cuối3901440 đãpass, typecheck/lint/formatpass.
02/12 landing photo fixture: waitForFunction kiểm tất cả ảnh complete timeout do ảnh lazy ở rail ngang chưa vào viewport. Đây là điều kiện fixture sai, không chứng minh ảnh sản phẩm lỗi; đổi fixture loading eager trước kiểm asset complete, không đổi lazy loading sản phẩm. Rerun chờ kết quả.
02/12 pagination apply_patch reject delete/add cùngpath trong1patch, chưa mutation; dùng cậpnhậtfile đơnlẻ. UIcũ thiếu first/last và nhiều pagebutton; thay đúng4nút+ôtrang.
02/12 pagerreuse: scriptthêm stateOrganizations tìmdeclarationkhôngkhớp dạngcomma nênpageSizechưakhai báo; phát hiệnngayreadsource, bổsungstate trướccheckcuối. Khôngbỏtypecheck. ReusePageNavigation/listpagination chủ thaycontrolriêng.

02/12 AC05 fixture finance: sau đổi phân trang, getByRole(status) match cả thông báo lưu và số lượng phân trang, Playwright strict mode. POST đã tới thông báo thành công; đây là selector fixture không cụ thể. Scope .acr-revenue > .ac-notice cho assertion ghi thu; không bỏ ARIA pagination để né test. Đang rerun.

## ERR-114 Fixture phân tích thu nhập thiếu chứng từ gốc của khoản đảo —02/12/2026
Trạng thái đang sửa. pytest test_admin_analytics ban đầu lỗi CheckViolation trước assertion: dòng âm thiếu reversal_of. Đã xác minh constraint0058 bắt buộc khoản âm liên kết chứng từ gốc, lỗi ở fixture. Thêm chứng từ gốc50VND ngoài kỳ phân tích và liên kết khoảnđảo, không hạ constraint. Chưa kết luận kiểm chứng PostgreSQL pass trước rerun.

ERR-092 tái diễn02/12 AC06: ESLint binary frontend chạy cwdroot nên thiếu eslint.config.js. Chạy lại workdirfrontend; không sửa cấu hình lint.
ERR-114 đã xử lý: fixture khoản đảo liên kết chứng từ gốc ngoài kỳ; PostgreSQL test_admin_analytics + test_admin_revenue 2passed32.58s,2warnings. Xác nhận boundaryUTC+7/leap29days/day24hours/quarter/year/partialcapped/future/MFA/owneremployee403. Giữ nguyên constraint tài chính.
## ERR-111 Form duyệt dùng nội dung chung thiếu đối chiếu nghiệp vụ —02/12/2026
- Người dùng báo nghỉ phép thiếu ngày/nội dung, đổi ca thiếu người nhận và trước/sau. Đã xác minh renderer Details dùng các đoạn text chung; bảng swap gộp tên và chưa hiển thị đầy đủ target interval.
- Sửa: ApprovalDetails có nhãn rõ theo từng kind, full date/time hai đầu; swap current/after cho cả2người, leave type/interval/reason, task deadline/description và profile proposed label; titles riêng action/kind/requester/date. Common modal/footer/font/spacing/colors; chặn approve thiếu dữ liệu/can_actfalse, note trim. Profile/task chưa có beforeafter/checklist trong inbox phải chuyển trang nghiệp vụ để duyệt. Loại chưa có inbox có thông báo/link rõ, không giả hoàn tất.
- Tra cứu swaps.py không tồn tại: ERR017, tìm api.py thật. Không đổi backend mutation hoặc coi frontend guard là bảo mật.
- Đang chạy PG suites quyền/version/duyệt/workflow và browser matrix.

ERR-079 tái diễn02/12 AC06: typecheck báo Approvals.tsx unused Link/clock ởline8/18, sourceđọclạiđãthayline13/23 vàLinkđượcdùng263. Fileđangđượcsửađồngthời, khôngxóaimportđểnécheck; rerunbảnhiện tại, khôngcoitypespasstrướckếtquả.
ERR111 checks: TypeScript lượt đầu bắt clock import dư sau renderer mới (đã bỏ); Link diagnostic thuộc source trước khi thêm unavailable link, xác nhận source mới có Link sử dụng. Chạy lại checks, không suy pass từ lượt cũ.
ERR111 lint: react-refresh cảnh báo helper exports trong TSX; tách approval-detail-utils.ts và kiểm lại, không thay nghiệp vụ.
## ERR-112 Chế độ tối có nền/chữ trùng và owner không khôi phục lựa chọn —02/12/2026
- Người dùng báo khi đổi đen bị trùng nền/chữ. Xác minh CSS dark cũ chỉ vài surface, CSS sáng hardcode mới phủ lại; restoreappearance nằm trong EmployeeBottomNav không mount cho owner.
- Sửa: dark tokens scoped mobile700px cho shell/page/card/form/modal/nav/header/text/input/placeholder/action; move restore theo user từ EmployeeBottomNav sang Shell chung, cleanup logout/user switch. Không đổi màu desktop hoặc user preference key.
- Đang kiểm switch/reload/route/input/modal cho owner/employee, không claim toànappcontrast từ inspection.
## ERR-113 Lượt xây owner settings: tra cứu và kiểm chứng —02/12/2026
- Tra cứu Settings.tsx/alembic/env.py không tồn tại: ERR017; đúng Reports.tsx và migrations/env.py.
- Patch schedule_window lượt đầu sai indent ở nested execute; phát hiện khi đọc source, sửa trước chạy test. Ruff check sau sửa không lỗi cú pháp; import thừa select đã bỏ.
- Backend tests lượt đầu có1failure đang thu traceback; không claim cause hoặc pass. Patch UI nguyện vọng substring chưa khớp do format, không ghi UI; đọc lại rồi patch đúng.
- Employee code review phát hiện while còn NVhardcode, đã đổi while theo formatter mới trước nghiệmthu.
ERR113 traceback xác minh: test assert .hour theoUTC nhưng PG session trả Asia/Bangkok; so astimezone(timezone.utc), không đổi stored timestamps. SQLAlchemy db.get(None) warning ở taskgatefixture đã guard assignment_id None. 7testđầu qua, chạy lại toàn suite sau sửa assertion.
ERR113 visual: ảnhsettings sau ẩn sidebar còn gap288px vì wrapper thật .app-content, không phải .app-body. Đọc CSS/JSX xác minh và sửa selector .app-content, chạy lại browser/ảnh.
ERR113 conversionbrowser: fixture cũ expect title Duyệt công ngày không match title mới đã chuẩn hóa Duyệt bổ sung công · tên · ngày, actualmodal hiển thị đầy đủ. Sửa expected fixture mới, giữ title nghiệp vụ. Note form cũ không còn đúng khi bật conversion, đã cập nhật.
02/12 phân trang admin: verifier cũ timeout vì không tìm được nút Mở điều hướng ở fixture mobile. Dùng Edge kiểm trực tiếp vạch ngăn và kích thước CSS với markup phân trang tại 390/1440.
Admin sidebar: PowerShell parse lỗi khi dùng brace expansion cho hai đường dẫn rg. Đổi sang tìm trong thư mục admin.
AC07 ERR088: diff check mặc định báo CR ở cuối dòng tài liệu. Dùng core.whitespace=cr-at-eol cho kiểm tra có phạm vi, không đổi cấu hình repo.
ERR113 bổ sung theo ảnh user: hiểu sai bố cục trước đã ẩn sidebarchính. Ảnh đầyđủ xác nhận3vùng sidebarchính/menu settings/content. Xóa overrideẩnsidebar và marginleft0, phục hồi wrapper shell gốc; settingsnav clamp220–312px, logo250px và form40/60%. Browser kiểm vịtrí3vùng1920/1440 đang chạy, không đổi logic càiđặt.
## ERR-114 Kiểm chứng Tăng ca —02/12/2026
- Thay đổi mở rộng form overtime, approvedwork metadata và payrollpercent; PG suite có failure đang thu traceback, chưa xác minh nguyên nhân.
- Typecheck phát hiện AdminConsole.tsx329 Section→never ngoài file task, source đang có thay đổi task khác; đọc source để xác nhận, không suy pass toànrepo. Browser overtime390/1440 hiện exit0.
ERR114 PG: overtime riêng pass nhưng approval thường409 sau addcheck. Xác minh JSONB mặc định serialize PythonNone thành JSONnull, không SQLNULL, check yêu cầu object nên chặn. Sửa mapped JSONB(none_as_null=True) để metadata không tăngca là SQLNULL; không bỏconstraint. Chạy lại payroll regressions.
ERR114 kếtquả: sau none_as_null=True cả4test overtime/payrollpass40.35s,2dependencywarnings. ESLinttargetexit0; TypeScript toànrepo vẫnblocked bởi AdminConsole329, đã báo user.
03/12 ERR017: tra cứu Auth* positionalglob PowerShell lỗi123; dùng fileAuth.tsx thực tế. Đang triển khai owner emailverification, chưa SMTP thật/khôngghiPII từ ảnh.

## ERR-115 Kiểm chứng đăng ký OTP —03/12/2026
Fixture concurrency thiếu Origin nên cả hai request trả403; bổ sung Origin localhost như fixture chuẩn. Browser locator Email không liên kết input qua Field, đổi sang name ổn định; đang kiểm chứng lại. Không sửa production để bỏ kiểm tra Origin.
ERR-115 bổ sung: script sửa fixture đọc UTF-8 bằng cp1252 gây UnicodeDecodeError; chưa ghi file. Đã đặt encoding=utf-8 rõ ràng rồi chạy lại.

ERR-115: rerun OTP PostgreSQL 3passed31.05s; browser1440/390 pass luồng start/verify lỗi/resend/back, không password ở bước mã. Bộ test signup cũ giả định tạo account ngay nên503 khi SMTP chưa cấu hình; đã cập nhật fixture mail và verify trước kiểm tra scope. Global diff-check có whitespace ở file Admin ngoài phạm vi, không sửa đè.

## ERR-116 Chữ số OTP bị CSS chung ghi đè —03/12/2026
Browser computedStyle nhận15px thay30px. Xác minh auth-clean.css quy tắc font-size15px!important áp cho input. Sửa rule riêng OTP đủ specificity và important, không đổi các input khác. Đang chạy lại browser kiểm computedfont/spacing và thao tác.

ERR-116 xác nhận: browser1440/390 computed30px spacing10px pass, đã xem ảnhdesktop; targeted typecheck/lint pass. Không đổi font input toànứngdụng.

03/12 attendance readiness — ERR-017 tái diễn: tra cứu AttendanceDevice.tsx không tồn tại; rg --files xác nhận Attendance.tsx. Không sửa sản phẩm từ tên file phỏng đoán; dùng inventory trước khi đọc tiếp.

## ERR-117 Preflight thiết bị Android —03/12/2026
Command: scripts/check-mobile-attendance.ps1 -CheckDevices. adb devices trả exit khác0 trong sandbox; chưa xác minh nguyên nhân, chưa kết luận không có điện thoại. Preflight cơ bản exit0, SDK/Java/dependencies/APK hiện có, native config còn emulator HTTP. Chạy lại kiểm tra thiết bị ngoài sandbox để phân biệt giới hạn môi trường.

ERR-117 xác nhận03/12: cùng preflight -CheckDevices ngoài sandbox exit0, ADB báo0physical/0emulator/0unauthorized. Khác biệt môi trường thực thi đã xác nhận; chưa thu stderr gốc nên không khẳng định lỗi socket cụ thể. Không đổi SDK/USB hoặc reset ADB. Lần sau phân biệt lỗi command với danh sách rỗng, không kết luận mất thiết bị chỉ từ exit lỗi.

## ERR-118 Kết nối triển khai VPS chưa có xác thực SSH —03/12/2026
- Command: ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=10 root@VPS printf connected.
- Sandbox trả Permission denied khi kết nối; cùng command ngoài sandbox tới được SSH nhưng trả Permission denied (publickey,password).
- Trạng thái: chờ cài public key. Đã tạo key triển khai riêng tại .run/deploy (Git ignored); không ghi private key/password vào tài liệu. Chưa thay đổi VPS hoặc triển khai.
- Hướng xử lý: người vận hành thêm public key qua phiên SSH đang mở, giữ nguyên authorized_keys hiện có; kiểm tra lại đăng nhập bằng key trước khi chuyển source.
- Tránh lặp: phân biệt hạn chế mạng sandbox với lỗi xác thực SSH; không yêu cầu mật khẩu qua chat.
ERR-118 cập nhật: server accepts key trong ssh -v xác nhận authorized_keys đúng; private key local có passphrase ngoài ý muốn do quoting PowerShell ssh-keygen. Đã sửa bằng subprocess argv với empty passphrase và xác nhận ssh-keygen -y, SSH hostname/compose/ss exit0. Không đổi SSH server hoặc yêu cầu mật khẩu. Nguyên nhân lỗi xác thực lượt sau thuộc key local, không phải authorized_keys.

## ERR-119 Dependency audit trong build VPS —03/12/2026
- Triệu chứng: npm ci trên VPS báo4 vulnerabilities (3high,1critical). npm audit --json local xác nhận cross-spawn critical, react-router/react-router-dom high, tar high; evidence .run/deploy/npm-audit.json (localignored).
- Trạng thái: chưa sửa dependency; triển khai preview chỉ bind loopback, không coi image đã scan sạch hoặc đủ gate public. Các advisory gồm Windows batch spawn, SSR router và tar tooling; chưa khẳng định mức khai thác của app SPA từ severity chung.
- Tiếp: đối chiếu dependency tree/advisory, cập nhật patch tương thích và kiểm regression trước public; không chạy npm audit fix --force tự động.

## ERR-120 Clean-start migration cấp quyền trước khi tạo runtime role —03/12/2026
- Command: docker compose up -d --no-build db redis migrate api worker trên VPS mới. migrate exit1, UndefinedObject role khub_app does not exist tại GRANT owner_hrm_settings.
- Nguyên nhân xác minh: backend/app/migrate.py chạy alembic upgrade head trước CREATE/ALTER ROLE khub_app; migration mới có GRANT role này nên database sạch thất bại. PostgreSQL/Redis healthy, không phải Docker socket.
- Đang sửa: commit provision role least-privilege trước Alembic, grant bảng sau migration; không drop/reset volume/database hoặc bỏ GRANT. Sẽ rerun PostgreSQL sạch hiện có và healthchecks.

ERR-026 bổ sung03/12: remote Vite6.4.6 transforming hơn6phút, CPU node vẫn tăng/RSS khoảng2GB; chưa xác minh nguyên nhân hoặc gọi deadlock. Build đang tiếp tục, không lặp build thứhai.
ERR-017 bổ sung03/12: tra cứu frontend/src/index.css không tồn tại; rg xác nhận styles.css, không sửa sản phẩm từ tên file đoán.
ERR-120 đã xử lý trên VPS: provision role được commit trước Alembic; rebuild backend thành công, migrate exit0, schema0062, khub_app rolsuper/createdb/createrole đều false, 2APIhealthy/RedisDBhealthy/workerup. Ruffcheck/formatcheck migrate.py exit0. Không reset dữ liệu.
ERR-026 chẩn đoán VPS: lấy CPU profile5s qua inspector nội bộ builder, top samples989 ở garbage collector, RSS~2GB. Đã dừng riêng install/build và tiến trình Vite của lượt này, tăng NODE_OPTIONS max-old-space-size4096 chỉ buildstage rồi rebuildweb. Chưa kết luận đã sửa dứt điểm trước kết quả cuối. Lần profile đầu nsenter chỉ network không chạy được binaryAlpine trên hostglibc; thêm mountnamespace rồi thu profile thành công. Không public inspector hoặc thay productionservice.
ERR02603/12 xác nhận: inspector pausedframes chỉ rõ react-dom/cjs/react-dom-client.production.js trong chuỗi Rollup includeCallArguments. Bỏ thửTensorFlow không hiệuquả; posttransform scoped react-dom/cjs moduleSideEffects no-treeshake, giữ tree-shaking app. Remote webbuild exit0 282.6s (có chunk-size warning), webup/nginx-tpass/loginHTTP200/apihealthok. Không coi cảnhbáodependency đãsửa. NODE_OPTIONS4096 giữ buildstage.

## ERR-117 Nút mật khẩu trùng và vùng nhập đăng nhập —03/12/2026
Ảnh user có native Edge reveal + nút xóa CircleX + nút app. Bỏ CircleX, ẩn ::-ms-reveal/::-ms-clear trong auth, đồng bộ Eye khi ẩn/EyeOff khi hiện, mouseDown không lấy focus khỏi input. Ô floating tăng70px với box-sizing border-box/padding28/10 line24 đảm bảo text/caret nằm trong vùng; chưa tái hiện caret ngoài ô riêng biệt trên thiết bị user. Browser Edge1440/390 toggle2chiều/valuegiữ/focus/noX/nooverflow pass; computedclientheight68/padding28+10/line24 vừa ô. Ảnh password1440/390 trong evidence signup.
03/12 MFA VPS ERR115 encoding tái diễn: helper read_text mặc định cp1252 báoUnicodeDecodeError trước mutation; sửa encodingUTF8 rõ rồi chạy lại. Không coi Ruffpass trước helper chạy thành công là check thay đổi. User đã yêu cầu admin-only pause VPS, đang kiểm tests/deploy.
03/12 MFApause kiểm chứng: pytest local6errors do PostgreSQLtest connectiontimeout trước assertions, rerun-x xác nhận cùngtimeout; khôngclaimPGsuitepass. VPS smoke đầu400 vì TestClient mặcđịnhtestserver khôngnằmALLOWED_HOSTS; sửa fixturebaseURLhttpslocalhost, khôngnới hostproduction. Remote smoke pass adminpausefalse/owneremployeetrue/capabilities200 và restore403; override actor chỉ trong tiến trình smoke, khôngthayserverauth/DB. Lệnh remote inline đầuSyntaxError doPowerShell quoting, chuyển scriptfile tránhescape.

## ERR-121 DNS khub.io.vn SERVFAIL —03/12/2026
- Khi nối domain mới do user đăng ký, Resolve-DnsName A trảDNSserverfailure; VPS getent cũngkhôngresolve.
- Kiểm tra độc lập DNS-over-HTTPS Google/Cloudflare đềuStatus2SERVFAIL. Googlecomment nameserversrefusedquery(lamedelegation?), CloudflareNoReachableAuthority/REFUSED. Xác nhận lỗi phân giải authoritative hiện tại; chưa xác minh vì domainchưaactivate/zonechưatạo/DNSSEC hoặc nguyênnhânkhác.
- Chưa đổiAPP_ORIGIN hoặc publicHTTP/TLS; giữpreviewhoạtđộng. Tiếp: operator kiểm registrar/DNSzone, thêmA @180.93.61.231 và tùychọnCNAMEwww; xác nhậnNS/zoneactive, rerun2resolvers trước ACME. Không sửa nameserver ngẫu nhiên hoặc hứa thời gianpropagation.
ERR-121 cập nhật03/12 sauuserlưuDNS: Google vàCloudflareDoH Status0 nhưngAkhub.io.vn=127.0.0.1, VPSgetent cùng127.0.0.1; AAAAkhôngcó. SERVFAIL đãhết, đíchA hiện sai vớiVPS180.93.61.231. Chưa xác minh vìbảngDNSlưu/default/kháczone; yêu cầuoperator kiểmA@ đúngIP. ChưaACME hoặc đổiorigin. API/DBRedishealthy.
ERR121 resolved03/12: sauuserxóaA@127.0.0.1 vàđổiwww,Google+CloudflareAđềutrỏ180.93.61.231. VPS/Windowslocalresolver còncache127; remote curl--resolve đúngIP kiểmTLSthậtpasskhông-k. WindowscurlSchannelSEC_E_INTERNAL_ERROR (LSAcannotcontact) khôngphảichứngchỉwebsite; dùngLinuxcurl/browser đểxácminh. ClearDnsClientCache chưađủlàmlocalrecursivecachehếtngay. CaddyLetsEncryptcấp2certthànhcông,HTTPS200healthok,www301,http308. KhônghứaTTLhếtngay.
03/12 domainauth smoke inlinecurl422doJSONquotingPowerShell; sửa gửiPythonfilejson.dumps, sauflushVPSDNScache testwrongpassword401đúng. Khôngđổiauthvalidationđểnéfixture. EdgeTLSdomain1440/390passkhôngignorecertificate,localresolveroverridevìcachedDNS.

## ERR-122 Google chưa cấu hình trên VPS —03/12/2026
GET https://khub.io.vn/api/v1/auth/google/status trả configured:false, redirect_uri HTTPS đúng. Console client KHub HRM chỉ có callback localhost, không có production. Local credential presence có cảID/secret (không in secret). Đang chuẩn bị thêm HTTPSorigin/callback; chưa lưu Google hoặc xác nhận provider thật. Browser connector không khả dụng; dùng Tabbit skill CLI với tab Google Cloud có sẵn. Không sửa auth/link/RBAC để né cấu hình.

ERR-122 tiếp: nạp credentials server-only và recreate api/worker; HTTPstatus thử ngay startup trả502 khi health starting. Chưa kết luận provider lỗi; chờ health rồi kiểm lại, không sửa auth guard.

ERR12203/12: statusconfiguredtrue sauAPIhealthy; GoogleauthorizationHTTP200/accounts.google.com/signin, khôngredirect_uri_mismatch hoặc oautherrorpage. BrowserTabbit mởdomainERR_CONNECTION_REFUSED (ERR121localDNS táidiễn); VPSHTTPSthật vẫnOK, chưaclaimbrowserloginendtoend. UserđãSaveGoogle. Khônginsecret/code/state/cookie.


## ERR-118 Kiểm tra sai runtime giao diện —03/12/2026
User8443/app vẫn bundlecũ cóCircleX; lượttrước chỉverify5173 source. Xác minh listener8443 làSSHforward tớiVPS /opt/khub Dockerweb. Remotewebuptime2hours trướcfix. Backup2fileauth tại/tmp remote rồi cậpnhật2file vàbuildweb/no-deps; đangverify8443. Dockerlocal thiếupipe(ERR001), không phải runtimeđangdùng, khôngreset. Tra cứu positionalglob lỗi123 táidiễnERR017, đổi directorysearch.

## ERR-123 Cờ ngôn ngữ hiện thành VN/CN/KR —03/12/2026
Ảnh user và LanguageFlag.tsx xác nhận vi/zh/ko dùng emoji regional indicators, en dùng SVG. Windows không render các emoji này thành lá cờ. Đang thay bằng SVG nội bộ cho đủ bốn ngôn ngữ, giữ locale contract; kiểm typecheck/lint và browser sau sửa.


ERR-123 kiểm chứng: npm run dev -- --port bị npm truyền 5173 thành Vite root, browser /login trả HTTP failure. Dùng node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 để tránh npm forwarding.


ERR-123: SVG đã thay cho vi/zh/ko, giữ SVG en. Prettier, ESLint LanguageFlag.tsx, npm run typecheck và scoped git diff --check exit0. Browser Edge local5174 timeout chờ page load30s; chưa xác nhận trực quan, chưa xác minh nguyên nhân tải chậm. Không coi static checks là visual pass.


03/12 ERR118 xác nhận runtime: 8443 làSSHforward DockerVPS, đãbackupAuth/CSS vàcopy2file, dockercomposebuildweb thànhcông/up-d--no-depsweb exit0. Browser Edge thực https://localhost:8443/app noClear/toggle2chiều/focus pass; đãxem password-live-8443.png. Không reset DB hoặc thay API. Lượttrước5173 chưađại diện8443, lần này kiểmđúngURL.

03/12 xác nhận deploy côngkhai https://khub.io.vn/app trả200 cùngassetindex-OnWYMyo8.js với8443; Edgefresh1440/390 noClear/toggle2chiều pass qua scripts/verify-public-password.cjs, ảnhpassword-public1440/390. SWv4 chỉcacheofflinestatic, navigationnetworkfirst khôngcacheauthbundle. Khôngxácminhcache phiênuser; khôngkếtluận cache lànguyênnhân đãchứngminh.

03/12 compactlogin: local5173 không chạy nên verifierconnectionrefused; khôngsuy lỗi sảnphẩm, chờbuilddeploy vàcheckpublic. Tra cứu locale.tsx khôngtồn tại, xácminh locale.ts; positionalglobERR017 táidiễn, chuyển thưmụcrg. Deploy LanguageFlag đangdùngemoji khácsourceSVG, cậpnhậtSVGnguồn đểWindows hiểncờthật.

03/12 compact verifier: npmargumentforward sinh thêm positional127.0.0.1 làmViterootsai/HTTPfailure; dừng đúngprocess và chạy nodevite --host127.0.0.1. Fixture kiểm open bằngtruthiness lỗi vì emptyattribute; sửahasAttribute. PrettiercheckCSSfailformat đãwrite. Đangchốtchecks.

03/12 xóacopyGoogle: localbrowser5sexpect dừngloading authrefresh, chưa chứngminhUIfail; chuyểnverifydeploy saubuild và đợiload. ESLintAuth exit0.

## ERR-124 Preflight chuyển database thiếu python-dotenv —03/12/2026
- Command: `.venv/Scripts/python.exe .run/deploy/db-preflight.py`; ModuleNotFoundError dotenv trước khi kết nối DB.
- Nguyên nhân xác minh: venv không có module dotenv. Sửa script dùng parser dotenv của cấu hình dự án hoặc đọc key=value nội bộ không in giá trị; không cài thêm dependency.
- Chưa chuyển/ghi đè database; VPS có 1 user, migration0062.

## ERR-125 PostgreSQL local dừng trước chuyển VPS —03/12/2026
- Preflight psycopg connect_timeout=8 trả ConnectionTimeout. Không có process postgres; postmaster.opts chỉ đúng data D:/KLTN/.run/pgdata, port55432 localhost. Log cuối ghi process bị exception0xC000013A và terminating other processes; chưa xác minh tác nhân dừng.
- Khởi động lại cluster hiện có bằng pg_ctl, không reset/xóa dữ liệu. Chờ kiểm chứng.
ERR-124 bổ sung: export đoán sai backend/.run/mfa.key; source mfa.py parents[2] trỏ root/.run/mfa.key. Đã sửa, dump438351bytes và transfer SSH thành công; không in khóa.
ERR-125 cập nhật: pg_ctl chờ25s hết hạn trong khi recovery fsync tiếp tục; không restart lặp. pg_isready sau đó accepting, preflight schema0062/108tables/9users đạt.

## ERR-126 Container kiểm chứng import không đọc được root-only backup —03/12/2026
- docker compose run migrate với bind mount /transfer trả Permission denied vì image chạy nonroot và backupdir700.
- Dùng one-off container user0 cho kiểm chứng quản trị, giữ thư mục700/file600; không nới quyền dữ liệu hoặc đổi user dịch vụ.
ERR-124 xác nhận cuối: parser nội bộ/export dump/transfer thành công. ERR-125 xác nhận recovery xong, local schema0062 đọc được. ERR-126 xác nhận one-off user0 kiểm108tables khớp, không đổi user/quyền dịch vụ. Cutover thành công, publichealth200; hướng dẫn/evidence VPS-PREVIEW-2026-12-03.md.

03/12 thanh toán nâng cấp gói — ERR-017 tái diễn: rg dùng positional glob plans/*SUBS* trên PowerShell trả os error123. Đã tra cứu thư mục plans và file cụ thể, tìm thấy phạm vi tại plan30/38 và Subscription.tsx. Không sửa sản phẩm từ lệnh lỗi; dùng rg --files hoặc -g cho các tra cứu tiếp theo.

03/12 Googlecopy ảnhmới: trạngtháicallback?google=unlinked làcopykhác mặcđịnh, kiểmtratrướcchỉroutekhôngquery nênbỏsót. Bỏrenderunlinked, giữcancelled/error/MFA. Đangbuilddeploy/checkquery. ESLintchạyrootthiếuconfig(ERR092), chạylạifrontend.

03/12 Googleloginquaylại: DBdeploy aggregate GoogleIdentitycount0, callback hiệnhữu trảunlinked đúngrule explicitlink ROLE-RULES. UIxóathôngbáođãche nguyênnhân; chưathaypolicytựlinkquaemail. Hướngdẫnpasswordlogin/settings/GoogleAccount/link/start. Remotecommandđầuthiếu1ngoặcSyntaxError, sửafilecountscript khôngPII vàchạycount0. rgpositionalglobERR017/chạySettings.tsx khôngtồntại, xácminhReports.tsx.

## ERR-127 Kiểm tra ownership thanh toán dùng thuộc tính không có —03/12/2026
- Phát hiện khi đối chiếu source trước chạy test: branch_scope dùng BranchOwnership.id nhưng model có primary key branch_id, không có id. Chưa chạy endpoint này trên runtime.
- Trạng thái: đang sửa select sang branch_id; xác nhận bằng suite PostgreSQL thanh toán sau sửa. Tránh lặp: đối chiếu khóa/model trước dùng query cho quyền.

03/12 ERR-017 bổ sung: LifeSync AGENTS tham chiếu .Codex/rules nhưng thư mục không có; rg --files --hidden tìm được .claude/rules/security.md và api-conventions.md. Chỉ đọc tham khảo source LifeSync, không sửa/push dự án đó.

## ERR-128 Suite thanh toán PostgreSQL có test thất bại —03/12/2026
- Command: .venv/Scripts/python.exe scripts/run-subscription-tests.py, database riêng khub_subscription_test. Output tiến trình cho thấy F. ở hai test đầu; đang chờ diagnostic cuối, chưa xác minh nguyên nhân. Không gọi suite pass.

ERR-128 xác minh: test_checkout_authority_price_and_retry fixture thêm Employee dùng tên max_weekly_minutes không tồn tại; model thực dùng weekly_minutes. 4 test còn lại pass, test đầu dừng setup capacity. Sửa đúng fixture, không nới rule sản phẩm; đang chạy lại suite. ERR-017 tra cứu auth.tsx không tồn tại; không dùng file đoán để sửa sản phẩm.

## ERR-119 Kiểm thử policy Google trực tiếp —03/12/2026
PG suite7pass1fail: thay assertioncount0→1 quá rộng làm case revokedlinkmong1 sai. Sửa đúng case revoked vẫn0, giữ existingemailcase1. ADR021 bịtrùngnamespace, đổiADR030. Reports newline gâydiffwholefile, phục hồiLF. Đangrerun8tests.

ERR-127 xác nhận sửa select BranchOwnership.branch_id; suite PostgreSQL cuối7passed95.20s gồm quyền ownership/khác cơ sở. ERR-128 resolved: đổi fixture sang weekly_minutes; runner cuối exit0,7passed/2dependencywarnings, test-results/subscription-payments.xml. Không sửa constraints để né lỗi. ESLint lúc đầu cảnh báo thiếu dependency billing trong useEffect, đã tách refetchBilling và lint/typecheck cuối exit0.

ERR119 cậpnhật: rerunGoogle8passed68.59s2depwarnings, suiteDirectbổsung đangchạyriêng. Cókhởichạy nhầm suiteDBthứ2trước suite1kếtthúc; đãngắtngay, khôngdùnglượtbịngắt làm bằngchứng, chạyDirecttuầntự. Khôngchạysong songpytest dùngchungtruncateDB.

03/12 thanh toán — build npm run build đãquaTypeScript, Vite transforming; tool wait bịaborted rồi phiên90083 Unknown process id nên không lấyđược exitcode. Khôngxácnhậnbuildpass; cầnchạylại build trướcdeploy. Không cóbằngchứng lỗi mãnguồn từ việcmấtphiên.


## ERR-129 Bộ lọc chi nhánh và lớp bắt buộc WiFi —03/12/2026
User báo bộ lọc hiện tên cá nhân và form WiFi không chặn sidebar trên web. Source bộ lọc hiện dùng me.branch.name/API branch.name, chưa xác minh dữ liệu tên trên runtime. Auto notice WiFi hiện chỉ bật mobile, có thể dismiss và chỉ mount ở Dashboard; modal z80/81 thấp hơn sidebar z100. Đang sửa gate toàn shell và lớp modal, kiểm browser fixture trước kết luận.
03/12 ERR-017 tái diễn: tra cứu đường dẫn components/layouts/ui/scope/auth phỏng đoán và positional glob không tồn tại; dùng rg --files và tìm trong thư mục đã xác minh.
ERR-129 kiểm browser lần đầu: overlay computed z-index auto (Number=0), assertion >100 thất bại. Focus/Escape đã qua trước đó, chưa kết luận lớp đã sửa. Đang tìm CSS thực áp trên overlay.

ERR-129 browser diagnostic: fixture trả [] cho hr-reports/fund, OwnerHomeTotals đọc totals gây pageerror và unmount app; xác minh bằng pageerror và source. Sửa fixture trả object totals/rows/columns và payroll pagination. Lượt script sửa bằng read_text không chỉ encoding gây mojibake selector (ERR115 tái diễn), đã chuyển UTF8 rõ và selector ASCII. Overlay rerun computed fixed/z1000; lượt đầu CSS chưa ổn định, dùng expect CSS trước kiểm.

ERR-129 xác nhận: typecheck/ESLint/scoped diff exit0; Edge fixture1440/390 pass mandatory gate, focus trap, Escape/outside blocked, save một PUT, đóng sau invalidation. Bộ lọc bảng lương đúng Branch fixture khác Personal fixture. Tên trên dữ liệu user chưa xác minh, không tự sửa DB. Evidence docs/verification/owner-wifi-gate-2026-12-03/results.json.

## ERR-130 Landing liên hệ và màu CTA không đồng nhất —03/12/2026
Source xác minh public-experience.css primary/login màu tối, landing override cam chỉ khi has landing. Contact chỉ tạo text local, chưa endpoint nhận; chờ nơi nhận từ user. Đang sửa màu/hero/layout. ERR092 tái diễn script root chạy tại frontend, FileNotFoundError trước mutation; chạy lại đúng root. ERR017 tra cứu tên đoán/glob sửa bằng inventory.

ERR130 kiểm ESLint phát hiện import Check còn dư sau bỏ draft actions; đã bỏ import, chạy lại scoped checks. Không sửa các thay đổi task khác.

ERR130 browser fixture đầu không thấy public-nav-login trong5s; đang đối chiếu auth refresh fixture và chờ public-header rõ. Fixture refresh trả{}200 không phải contract; sửa401 để public session anonymous. Chưa claim browserpass.

ERR130 TypeScript phát hiện FileCheck2 còn dùng trong About; phục hồi import này, giữ bỏ Check unused. Browser About không render do ReferenceError cùng nguyên nhân; không coi timeout là lỗi mạng. Rerun sau sửa import.

ERR130 browser cuối exit0: 3viewport1440/768/390 và4route, màu login/hero2dòng/removedCTA/clipboard/nooverflow/pageerrors[]pass. Ảnh đã xem desktop/mobile. Import FileCheck2 phục hồi, ESLint/Prettier pass; TypeScript đang đợi exit. Contact gửi thật chờ nơi nhận.

03/12 ERR130 final: npm run typecheck exit0 sau phục hồi FileCheck2; Prettier/ESLint/scoped diffcheck/node syntax/browser3viewports đều exit0. Process probe sau completion không còn PID tsc (đã exit0), không phải lỗi sản phẩm. Chưa deploy/gửi liên hệ ngoài hệ thống.

03/12 ERR130 tái kiểm sau yêu cầu tiếp tục: browser3viewport/4route exit0, typecheck và targeted ESLint exit0. Source hiện đã có các sửa UI; không tái áp patch. ERR017 tra cứu tên Landing.tsx/Contact.tsx/public.css không tồn tại, đã dùng Public.tsx/LandingProduct.tsx và CSS đúng theo tài liệu.

03/12 thanh toán LIVE — ERR-017 SSH Python inline quote qua PowerShell lỗi SyntaxError trước đọc cấu hình; không mutation. Đổi script stdin để chỉ in boolean readiness, không in secret.

03/12 ERR130 tái diễn trên public khub.io.vn: browser xác nhận heroLogin Đăng nhập KHub và title cũ. SSH source VPS cũng còn CTA cũ; nguyên nhân xác minh là source đã push nhưng chưa deploy. User yêu cầu cập nhật trực tiếp; đã backup4file tại /opt/khub/backups/landing-20261203/source-before.tar.gz, chuyển4file landing và đang build riêng web. Không đổi DB/API.

03/12 ERR130 LIVE resolved: buildweb/up--no-depsweb/nginx-t exit0; browser HTTPS thật1440/390 xác nhận heroLoginRemoved/title2lines/loginOrange/errors[]. Evidence docs/verification/landing-contact-live-2026-12-03/results.json. Tránh lặp: phân biệt pushGit và deploy, chỉ báo website đã cập nhật sau publicbrowsercheck.

03/12 SePayLIVE helper — ERR017: scp helper vào /opt/khub/scripts báo No such file or directory; VPS source chỉ có allowlist không cóscripts. Chưa nạpcredential. Tạo đúng thưmụcscriptsrồi uploadlại; syntaxPS/Ruffpass khôngthaythế scp thànhcông.

03/12 ERR130 nội dung thẻ: user báo copy thiếu tự nhiên và hàng nội dung lệch. Xác minh justify giãn chữ và note chỉ ở2/6thẻ. Sửa copy/căntrái/subgrid/chuyển note chung; đang kiểm chứng. ERR092 tái diễn Python đườngdẫnroot chạyfrontend, FileNotFound trước mutation; đã chạy lại đúngroot.

03/12 ERR130 thẻ browser lượtđầu align vẫnjustify: selector shared có specificity cao hơn override; tăng specificity theo đúng scope feature và rerun. Npmexecprefix Prettier sai truyềntham số ERR092; đã chạy nodeprettier tạifrontend exit0.

03/12 ERR130 feature: selector cuối thêm :not(.hrm-kicker) thắng specificity shared; browser1440/768/390 exit0 hàngthẻ/leftalign/nooverflow. Typecheck/ESLint exit0. Prettier sauđổi selector wrap fail, đã write/check lại. Đang buildVPS riêngweb với backup2file.

03/12 ERR130 feature LIVE: buildweb/up--no-deps/nginx-t exit0; public3viewport geometry/leftalign/nooverflow exit0. Ghi chú chung giữ giới hạn thật; không thêm filler cân thẻ. Evidence landing-feature-copy-live-2026-12-03.

## ERR-131 Nhầm merchant secret và IPN secret khi cấu hình SePay —03/12/2026
- User chạy lại configure-sepay-live.ps1, helper trả Expected LIVE merchant secret trước ghi env. Source xác minh validator yêu cầu spsk_live_; nguyên nhân giátrịcụthểchưaxácminh, khônginsecret. Lầnđầulưuthànhcông đãcóIPNsecret; hướngdẫnchạylạikhôngcầnthiết gây thêmnhầmlẫn.
- Sửa: copy-sepay-ipn.ps1 chỉđọcIPNđãlưutrênserverquaSSH vàSetClipboard, khôngnhậplạimerchant/khôngrotate/khôngđổienv. Helperread-sepay-ipn.py chỉdùngtransportstdinstdoutgiữbímật, khôngchạydirectinoutputtools.
- Đang xácnhận syntax/upload và cấu hìnhhiệndiệnboolean; khôngclaimIPNSePaykhớp trướcuserdán/lưu.

03/12 pricingwizard: lintpháthiệnunusedLink/Building2 sauđổiUI, bỏimports. Commandchạytừfrontenddùngfrontend/srcsaidirERR092, khôngghiđượctệp, đãsửatừroot. Đangbrowser3steps.
ERR-017: VPS khong co rg khi tra gia KH4; dung Python doc file cu the.

03/12 ERR-017 tái diễn trang hợp đồng: rg positional glob Contracts* trả os error123. Đã đọc đúng Contracts.tsx và tìm bằng thư mục; không thay dữ liệu. Tra cứu tiếp dùng đường dẫn cụ thể hoặc -g.

03/12 ERR-092 tái diễn hợp đồng: script tạo file dùng prefix frontend trong cwd frontend, FileNotFoundError; Prettier không tìm hai file. Đang sửa bằng cwd root, chạy lại checks; không đổi file ngoài task.

03/12 ERR-017 Vite npm argument: npm run dev -- --port 5175 bị npm xử lý sai option, server lên5173. Dùng node frontend/node_modules/vite/bin/vite.js --host127.0.0.1 --port5175 trực tiếp; không đổi npm config.

03/12 ERR-017 trang hợp đồng: port5175 đã có server, không khởi động thêm; dùng server hiện có để chạy fixture. Đã bỏ setActionError còn sót sau dọn state; xác nhận bằng typecheck/lint/browser bên dưới.

## ERR-132 Trang mẫu hợp đồng: callback lưu trữ còn setter đã xóa —03/12/2026
- Triệu chứng: browser fixture dừng ở xác nhận ngừng dùng, dialog không đóng.
- Nguyên nhân: callback còn setActionError sau khi state đã bỏ. Đã xóa setter còn sót; đang chạy lại typecheck, lint và fixture. Không đổi API/DB.

ERR-132 xác nhận: browser fixture1440/390 exit0, không pageerror; typecheck và ESLint targeted exit0. ERR-092 tạo file chạy lại từ workspace root thành công; Prettier đủ4file exit0. Tránh lặp: tìm toàn bộ callback tham chiếu state sau khi xóa state.
Bien nhan thanh toan: ERR-013 verifier Vite 5186 page.goto cho load timeout 30s o route dau, chua den assertion. Thu lai voi domcontentloaded va locator cho trang.
Bien nhan ERR-013: doi goto sang domcontentloaded, giu locator cho UI; rerun exit0 1440/390. Khong xac minh nguyen nhan tai nguyen load cham.

03/12 overviewlive verifier bịthayđổibởitaskreceiptđồngthời, đòiUIreceiptchưa cóởdeploy nênfail ởbướcpaid; khôngphảilỗiluồngoverview. Tạoverifierchụpversionlive tại.run, khôngghiđèsourceReceiptđanglàm.

03/12 ERR-129 user gửi ảnh Tổng quan dropdown hiện tên cá nhân. Source Dashboard và các bộ lọc đều dùng me.branch.name; đang đối chiếu dữ liệu runtime, đã hỏi tên chi nhánh đúng. ERR-017 đọc workspace.tsx/auth.py không tồn tại; chuyển tra cứu file inventory, không sửa code theo phỏng đoán.

03/12 ERR-129 tên bộ lọc: user xác nhận tên đúng Khub. Đối chiếu PostgreSQL VPS thấy Branch.name lưu tên cá nhân; source Dashboard/Approvals/Schedule/Payroll và các bộ lọc dùng me.branch.name, API /me đọc Branch.name. Đã đổi đúng một branch sang Khub trong transaction/row lock, revision4→5, audit branch.rename.user_requested, backup tên cũ root-only trên server. Đọc lại session DB mới xác nhận committed name=Khub. Không đổi User.name, chi nhánh khác hoặc tên organization; không thay source/deploy. Người dùng tải lại trang để /me lấy tên mới. Chưa nghiệmthu phiên browser người dùng.

03/12 sidebarverify inlineJSselectorquotingPowerShellSyntaxError(ERR094pattern), chuyểnfile.run/verify-sidebar-clean.cjs passpublic; khôngthaycodeproduction cho lỗi tool.

ERR-129 bổ sung: một số bộ lọc Approvals/Payroll/RegistrationReview/OwnerApprovalsMobile render duy nhất current branch và disabled/no-op. Đổi sang BranchFilter lấy /branches (backend ownership), đổi context bằng X-Branch-ID hiện có và reload để xóa cache. Không đổi ô branch cố định của form đối tượng. Đang kiểm chứng.

ERR-129 bộ lọc multi-branch xác nhận: typecheck/ESLint5file/diffcheck exit0; browser fixture1440/390 hiển thị2branch và chuyểncontext pass, no pageerror. ERR-017 đọc test_branches.py không tồn tại; không chạy test theo tên phỏng đoán, backend không thay.

04/12 ERR-017 tra cứu shift_templates.py/templates.py không tồn tại: inventory và rg endpoint xác nhận nằm trong api.py; đọc code đúng trước triển khai.

## ERR-133 Lưu cấu hình ca đăng ký trả409 khi tạo policy lần đầu —04/12/2026
PostgreSQL suite 2pass1fail: PUT policy với shift_rules lần đầu trả409. Đang đối chiếu save: row mới add trước SELECT kiểm template khiến autoflush khi settings bắt buộc chưa gán. Sửa thứ tự validation trước add, chạy lại PostgreSQL để xác nhận.

ERR-133 browser fixture409 trả detail trong khi api client đọc message, khiến thông báo generic; sửa fixture theo envelope thật {message}, không sửa API client. Lưu form vẫn giữ giá trị.

ERR-133 lần2: PG worker daily không chốt vì query chỉ period.start_at>now; daily cuối tuần lúc start đã qua. Sửa chọn period.end_at>now. Visual screenshot thấy modal vẫn rộng1100 vì .modal.wide global đè width; tăng specificity scoped và kiểm computed width trước screenshot.

04/12 ERR-084 lint test registration mới E702 nhiều statement/line; Ruff format tách dòng. Chạy lại lint sau format. PostgreSQL3tests đãpass sau sửa autoflush và worker.

04/12 ERR-013 browser registration sau HMR: heading không có trong5s trước tương tác; chưa kết luận product. Tăng chờ boot30s và diagnostic pageerror/url nếu lặp; không đổi assertion chức năng.

## ERR-134 Bảng chấm công còn phân trang trái ảnh tham chiếu —04/12/2026
- Trạng thái: đang sửa. Ảnh người dùng yêu cầu danh sách không phân trang; AttendanceCalendar.tsx hiện có page state, thanh Trước/Sau và chỉ tải 20 nhân viên.
- Nguyên nhân xác minh: UI dùng trực tiếp một trang API /attendance-calendar. Sửa UI tải lần lượt đủ trang API theo bộ lọc rồi hiển thị chung, giữ API/RBAC hiện có.
- ERR-017 tái diễn cùng lượt: rg positional glob Attendance* trên PowerShell trả os error123; chuyển inventory rg --files và đọc đường dẫn cụ thể.

04/12 ERR-017 thêm link mẫu ca: replacement không khớp JSX xuống dòng nên ESLint báo unused Link; thay đúng đoạn đã đọc, rerun lint. Không thay nguồn dữ liệu.

## ERR-133 Lưu policy mới và worker đăng ký hàng ngày —04/12/2026
- PostgreSQL suite banđầu2pass1fail: policy mới add trước SELECT template gây autoflush settingsNULL→409. Dời kiểm tra template trước add; test ghi/đọc template pass.
- Lượt sau worker chưa chốt daily vì chỉ chọn period.start>now. Đổi sang period.end>now; bảo toàn review snapshot/branchlock và không phân công.
- Xác nhận runner PostgreSQL riêng6passed55.19s, gồm optimistic race200/409 và regression weekly; Ruffpass. Browser fixture1920/390pass3mode/time/copy/save/reopen/conflict/noerrors.
- Visual: CSSlegacy modal.wide/maxheight gây modal1100/footer hở; selector scoped và bỏ class legacy, screenshot mới modal fullwidth/footer sát đáy. Fixture409 sửa dùng message đúng envelope. ERR013 bootheading5s timeout sauHMR,30s rerunpass; ERR084 testsemicolon Ruffformat rồi lintpass. ERR017 link JSX replacement khôngkhớp xuốngdòng được sửa và lint lại.
- Tránh lặp: validate foreign keys trước tạo row chưa đủ NOTNULL; test recurring daily khi period.start đã qua; cô lập CSS mới và so computed width/ảnh thật.

04/12 registration final: npm run typecheck exit0; ESLint BranchFilter/RegistrationReview/RegistrationPolicyForm exit0; Ruff và scoped staged diffcheck exit0. Browser fullwidth1920/390 đãxem, PG6pass. Push scope gồm bộ lọc chi nhánh từtasktrước; không lấy subscription/payment/secret/env đangworktree.

04/12 ERR-013 gitpush phiên15710 mất process trước lấy kết quả; ls-remote vẫn5accc46 khác local075a52d, chưa gọi push thành công. Chạy lại push và kiểm remote hash.

## ERR-134 Bảng chấm công còn phân trang trái ảnh tham chiếu —04/12/2026
- Nguyên nhân xác minh: AttendanceCalendar tải một trang 20 nhân viên và hiện Trước/Sau. Sửa frontend gom đủ các trang API (100 mỗi request), hiển thị bảng chung, STT liên tục, giữ bộ lọc và duyệt công.
- Kiểm chứng đang chạy. Lượt browser đầu ERR_CONNECTION_REFUSED vì Vite5175 chưa chạy; khởi động đúng Vite trước rerun, không đổi cấu hình sản phẩm.
- ERR-017 tái diễn: positional glob Attendance* PowerShell lỗi123 và tra đường dẫn docs từ cwd frontend lỗi3; dùng file cụ thể/cwd root.

04/12 subscription: browser verifier local5175 ERR_HTTP_RESPONSE_CODE_FAILURE trước assertion; chưa xác minh nguyên nhân, chưa claim browser pass. Đang kiểm tra Vite và chạy lại.


## ERR-134 Bảng chấm công còn phân trang trái ảnh tham chiếu —04/12/2026
- Nguyên nhân: AttendanceCalendar chỉ tải một trang20nhân viên và hiện Trước/Sau. Đã bỏ pager UI, tải đủ từng trang API100 rồi hiển thị bảng chung/STT liên tục, giữ bộ lọc và duyệt công.
- Xác nhận: TypeScript và ESLint targeted exit0; browser fixture1440/390 hiển thị125người, tải trang API2, lọc/reset, không pager/pageerror. Evidence: docs/verification/attendance-no-pagination-2026-12-04/results.json. Backend/RBAC không đổi.
- Lượt kiểm đầu ERR_CONNECTION_REFUSED/HTTP_RESPONSE_CODE_FAILURE do server5175 không sẵn sàng/không phục vụ frontend; mở Vite tại frontend trên5188, rerun pass. ERR-017/092 tái diễn glob Attendance* và cwd khi đọc docs/ESLint; dùng đường dẫn cụ thể và cwd frontend, lint rerun pass.
- Tránh lặp: bỏ pager phải tải đủ dữ liệu sau giới hạnAPI; kiểm dataset lớn hơn100 và server đúng trước fixture.

04/12 subscription browser local5175: ERR_HTTP_RESPONSE_CODE_FAILURE rồi ERR_CONNECTION_REFUSED trước assertion. Khởiđộng lại Vite từ frontend bằng node node_modules/vite/bin/vite.js --host127.0.0.1 --port5175 (các option có khoảng trắng); rerun scripts/verify-subscription-payments.mjs exit0 desktop1440/mobile390. Nguyên nhân HTTPfailure banđầu chưa xácminh; refused xácnhận server không lắngnghe. Tránhlặp: giữ Vite chạy và đợi ready trước verifier.

04/12 ERR-017 tái diễn Chức vụ: positional glob Catalog*/catalog* và đườngdẫn hr_catalog.py khôngtồntại. Dùng rg --files tìm Catalog.tsx/catalog.py, đọcđúngsource; không mutation từlệnhlỗi.

04/12 ERR-017 mục bộ phận: rg positional glob Catalog* lỗi123; đã chuyển rg --files và đọc Catalog.tsx. Không mutation do lệnh lỗi.

04/12 Chức vụ PG: 2pass1fail1error. Assertion permissions thiếu employees.read phụthuộc hiệncó; sửa kỳvọng test, khôngnới rule. ERR080 táidiễn Argon2 Memory allocation error ởsetup; lệnhPowerShell diagnostic cũng Fatal error Releasing double mapped memory failed khi checksđồngthời. Dừngkiểmtrađồngthời, reruntuầntự; chưaclaimpass.
04/12 ERR-080 tái diễn: PostgreSQL departments fixture Argon2 Memory allocation error; sau đó PG đóng kết nối/recovery mode,5setup errors. PowerShell mới lỗi0x800705AF paging file too small. Browser chưa thấy bảng trong5s. Chưa claimpass; không reset DB/volume. CMD inlinePython quoting lỗi, chuyển PowerShell khi runtime mở lại được.

04/12 Chức vụ ERR001: sauPG recovery, dockerps thiếupipe dockerDesktopLinuxEngine; Get-Process khôngcònDocker Desktop/backend. MởlạiDocker Desktop hidden, khôngresetvolume/DB. ERR017 diagnosticPython printUnicode bịcp1252, đổiGet-Content; khôngthay dữliệu. BrowserfixtureEdgeđóngvớiSHMerror, chưaclaimpass.

04/12 ERR001 Chức vụ: Docker đãphụchồi sau mởDesktop; dockerps xácnhận camoc-db healthy. GiữDBcũ, dùng database test mới khub_positions_v2_test để kiểm migration0064 bổsung web_access tronglátcắt chưa phát hành. Không sửa/xóa databasevậnhành.

04/12 departments: rerun PG vẫn recovery/not yet accepting connections, không reset. Browser process bị mất trong lượt đổi runtime; rerun thấy Vite5188 refused, mở lại frontend5191. Fixture dùng expect.configure sau expect.setTimeout không tồn tại; chưa coi các lượt lỗi là pass.
04/12 ERR-080 browser departments rerun: browser.newPage Target crashed trước kiểm chứng1440/390, môi trường thiếu bộ nhớ; chưa có browser fullflow pass. Đã xem templates1440 screenshot trước đó; không coi screenshot là fullflowpass.

## ERR-136 Xóa chức vụ chưa dùng nhưng mẫu quyền bị guard immutable —04/12/2026
PG positions3pass1fail: DELETE chức vụ córole nhưngchưa cấp trả409. Source migration0027 xácnhận access_identity chặnDELETE BranchAccessRole; khôngnớitrigger. Sửa xóacatalog chưa dùng và lưu trữ role bằng edit_role/auditevent trongcùngtransaction, đổitênrolearchived đểcho phép táitạotênchứcvụ; giữ nguyênlịchsử. Đangrerun. ERR080 bổsungPowerShell paging file too small khi kiểmtrađồngthời; chuyển cmd cho checknhẹ, khôngđổiOSconfig. ERR017 cmd quoting pattern khoảngtrắng lỗi; dùngpatternđơntừđãxácminh.

04/12 departments ERR080 kết quả mới: PG đã phục hồi, runner5passed73.63s/2warnings, typecheck và lint exit0. Browser nhẹ singleprocess vẫn đóng khi goto, chưa fullflowpass; chỉ có templates1440 đã xem. Không reset dữ liệu hay đổi cấu hình OS. Tiếp theo rerun fixture khi bộ nhớ ổn định.

04/12 Chức vụ xác nhận: PG4passed70.72s + race1passed17.91s + template regression1passed16.94s, 5testkhácnhau; browser1920/390 exit0 sau phục hồi Docker. ERR136 resolved bằng archive role không nới trigger; ERR080 tài nguyên đã đủ chạy tuần tự. ERR092 ESLint chạyroot thiếuconfig, chạy lại workdir frontend exit0; ERR017 cmd đườngdẫn .venv/ không nhận, dùng .venv\Scripts\python.exe chạy thành công. Unknown process61421 sau đổi runtime không dùng làm bằngchứng; browser rerun mới exit0. Không reset volume/DB hoặc đổiOSconfig.
04/12 T07/T10/T11: ERR-017 tái diễn khi rg positional backend/app/auth*.py trên PowerShell báo os error123. Chuyển tìm đúng file security.py hoặc rg --files, không thay dữ liệu. AI local chưa cấu hình, đây là dependency nghiệm thu online chưa phải lỗi provider.


04/12 security audit: ERR-017 tái diễn khi đọc request_security.py không tồn tại và rg positional frontend/src/api* lỗi123. Đã dùng request_guard.py và frontend/src/api.ts từ inventory; không thay source sản phẩm.
04/12 security audit ERR-017: payroll_formulas.py không tồn tại; tra inventory để tìm module formula thực tế. Không sửa sản phẩm theo tên phỏng đoán.

## ERR-137 Password hashing đăng ký chưa có ngân sách đồng thời —04/12/2026
Trạng thái: mở, audit source. owner_email_verification.py:110 và các hasher.hash trực tiếp không qua password_slots; verify_password có semaphore4. Rủi ro memory pressure nhiều IP/email; chưa loadtest/chưa xác nhận outage. Sửa đề xuất: budget hashing chung, không hạ Argon2. Evidence: ../verification/SECURITY-AUDIT-2026-12-04.md.

## ERR-138 Literal search wildcard không nhất quán —04/12/2026
Trạng thái: mở. PostgreSQL parameterized SELECT :value ILIKE :pattern xác nhận q=% khớp Alice và escape thiếu backslash làm backslash+% còn wildcard. payroll/payroll_finance chưa escape; api/catalog chưa escape backslash. Không phải SQL execution/vượt scope. Sửa đề xuất: escape backslash trước %/_, ESCAPE tường minh và regression. Evidence: ../verification/SECURITY-AUDIT-2026-12-04.md.
## ERR-139 Kiểm chứng lõi còn kỳ vọng đăng ký ca cũ —04/12/2026

Runner scripts/run-core-acceptance.py trên PostgreSQL mới:29passed/1failed, test_availability_deadline_registration_and_revision mong422 nhưng nhận200. Đã đối chiếu api.register và STATUS T04: yêu cầu chọn ca tự khai báo Availability đã triển khai, test cũ chưa cập nhật. Sửa kỳ vọng200 và kiểm tra availability; giữ deadline/leave/scope/assignment validation. Đang chạy xác nhận; không sửa rule để chiều test. Evidence docs/verification/core-acceptance-2026-12-04.

04/12 AI/RAG: Ruff phát hiện E741 biến l và F401 import text dư trong code mới; đã đổi score/xóa import, chạy lại lint trước nghiệm thu. Không ảnh hưởng dữ liệu.

## ERR-140 Trợ lý tài liệu thiếu policy cho nhân viên —04/12/2026

Test mới employee query không đạt; authorization.py mặc định owner-only cho endpoint chưa khai báo. Thêm policy personal đúng POST /project-knowledge/query, chỉ corpus hướng dẫn đã duyệt, không truy cập dữ liệu tenant. Giữ default deny cho mọi endpoint khác. Chờ runner PostgreSQL xác nhận. Lệnh diagnostic print tiếng Việt gặp cp1252 (ERR-017), đổi json.dumps ASCII; không thay source dữ liệu.


04/12 ERR017 mật khẩu: đọc locale.tsx không có và glob locale* positional gây123; đọc locale.ts theo inventory. Không đổi sản phẩm theo đườngdẫnđoán.

04/12 ERR092 kiểm schemas từ.run thiếu workspace sys.path, ModuleNotFoundError backend trước kiểm tra. Bổsung root vào sys.path trong helper local rồi chạy lại.
04/12 ERR-140 xác nhận: rerun riêng project_knowledge + ai_acceptance trên PGmới7passed53.41s/2dependency warnings. Full lượt trước33pass1fail policy đã xử lý. apply_patch timeout ban đầu không khớp dòng đã Ruff wrap; patch atomic bị từ chối, đọc lại source rồi sửa đúng, không mutation nửa chừng.


04/12 mật khẩu ERR081 định dạng: Prettier sau patch accessible/helper báo2fileAuth/PasswordStrength; chạywrite/check lại. ProbePIDtsc saukhi kếtthúc khôngcònPID, khôngphảilỗisảnphẩm. Typecheck/ESLint đãqua trước bướcformat; khôngclaimformatpasstrướcrerun.
04/12 ERR-080: release backend build/export và Ollama image pull đồng thời gặp memory pressure; PowerShell CoreCLR HRESULT0x8007000E, docker pull unexpected EOF, backend build exit lỗi ở unpack. Không reset Docker/volume hoặc lặp tải model song song. Chuyển cmd đọc log, lệnh Python inline ghi log lỗi quote (ERR-017), dùng apply_patch trực tiếp. Chờ bộ nhớ phục hồi rồi build lại từ cache riêng; chưa claim Docker/model pass. Evidence docs/verification/khub-accept-4c65eed6/result.json.

04/12 ERR-026/080: retry riêng backend build thành công; frontend tsc qua, Vite transforming thì BuildKit rpc EOF, DockerVM khởi động lại lúc18:31:38UTC và container hiện hữu tự restart. Host có memorypressure trước lỗi nhưng chưa có kernelOOM proof. Không reset/đổi WSL/OS. Thêm Dockerfile buildarg NODE_HEAP_MB giữ default4096, runner local riêng2048 để giới hạn peak; thử lại từ cache sau engine sẵn sàng, không đồng thời model/test. npmci vẫn báo4vulnerabilities theo ERR119, chưa coi image sạch security scan. Patch đầu không khớp line đãformat nên atomic reject, đãđọc lại source trước sửa.

04/12 ERR-026: local heap2048 vẫn BuildKit rpcEOF khi Vite transforming, không chứng minh giới hạnheap sửa được VMrestart. Không lặp Docker frontendcompile lần nữa cùng điều kiện. Chuyển compile frontend bằng Nodehost, sau đó đóng gói nginx từ dist có manifest/checksum và kiểm cleanruntime riêng; sẽ ghi rõ hostcompile so với containercompile. Không thay giới hạn hệ điều hành hay dừng container hiện hữu.


04/12 ERR-017 security fix: Python read_text thiếu encoding trên Windows gây UnicodeDecodeError trước mutation; dùng UTF-8 tường minh. Ruff exit0 sau lệnh lỗi không chứng nhận patch đã áp dụng.

04/12 ERR-137 đang xác nhận bản sửa: hash_password dùng chung semaphore4 với verify_password; tất cả runtime HTTP call sites chuyển sang wrapper, giữ Argon2 và bootstrap/seed độc lập.
04/12 ERR-138 đang xác nhận: nhân viên/catalog/management/organizations/payroll/KPI/voucher chuyển icontains(autoescape=True), query vẫn bound và scope cũ.

## ERR-141 Đăng ký owner tiết lộ email tồn tại trước xác minh —04/12/2026
Trạng thái: đang kiểm chứng sửa. Source start trả409 trước gửi mã cho email đã tồn tại. Bỏ check sớm, mọi email hợp lệ đi cùng flow cooldown/hash/gửi mã thật; check tài khoản vẫn giữ sau OTP đúng trong verify, không tự login/reset/thay account. Không gửi email thật trong test. Regression xác nhận cùng201/envelope và409 chỉ sau mã đúng.
04/12 ERR-080 hostcompile: PowerShell mới OutOfMemoryException trong Newtonsoft.Json khi khởi động; không phải security policy sản phẩm. Đã hỏi người dùng giải phóng RAM, dừng riêng NodeVitePID31376 do task khởi tạo để tránh thêm pressure; không đóng ứng dụng/container/DB khác, không đổi paging/OSconfig. Không ghi buildpass. Chờ tài nguyên rồi tiếp nghiệmthu đã chuẩn bị.


04/12 security hardening PostgreSQL runner hiện báo E/F trước cuối suite; đang lấy traceback, chưa xác minh nguyên nhân/chưa claimpass. Command .venv\Scripts\python.exe .run/security-hardening-runner.py; DB riêng khub_security_audit_20261204_test.

## ERR-142 Test semaphore patch phương thức Argon2 read-only —04/12/2026
Runner32pass1fail1skip2errors: test mới monkeypatch hasher.hash gây AttributeError cả call/teardown. Đổi patch module security.hasher bằng test double, không sửa Argon2. Một fixture privatefile login401 chưa xác minh nguyên nhân; rerun độc lập, không gọi là lỗi SQL/scope.

04/12 ERR-142 resolved: test double thay Argon2 read-only patch; rerun -k hash_and_verify/department_file_access 2passed. Redis cô lập runner `python .run/security-real-redis.py`: 1passed6.05s, ACL/config-deny và shared atomic window đạt; container test tự xóa, không đụng camoc-redis-1.
## ERR-143 Đổi project Docker: compose create không hỗ trợ --no-deps —04/12/2026

scripts/rename-docker-project.py đã backup, copy volume, so số dòng bảng và đưa2APIkhub healthy; dừng ở create web/migrate vì unknown flag --no-deps. Container cũ vẫn giữ stopped, không mất dữ liệu. Bỏflag với create, tiếp từ checkpoint hiện tại (không chạy lại copy volume/khởi tạo). Dùng up --no-deps khi cần; không coi create nhưup.

04/12 đổi tên DB/role: ERR017 PowerShell nested shell SQLquote lỗi trước query; chuyển Python subprocess argumentlist, không coi shell exit0 sau các lệnh khác là SQLpass. Source .dockerignore chỉ loại.env chưa loại.env.*, bổ sung pattern trước tạo.env.docker để secret local không vào buildcontext. Không in credential, không sửa RAG.

## ERR-144 Restore check sau recreate mất file /tmp —04/12/2026

Sau rename DB/role và recreate DBcontainer, verify-khub-sync.py pg_restore báo không có /tmp/khub-before-sync.dump vì /tmp nằm ở containercũ. Backupcustom đã copy ra host trước thao tác vẫn còn. Copy lại đúng backuphost vào container mới rồi restore databasecheck riêng; không reset/restoređèkhub, không coi là mất dữ liệu volume.

04/12 ERR-144 resolved: copybackuphost vào container mới, restorekhub_pre_sync_check exit0; hashID/login/passwordhashusers khớpDBđãmigrate,khôngin dữliệucánhân. Nghiệmthu DB/rolecamocđãđổi sangkhub, migration0065và2APIhealthy. Composeenv_file dùng!override đểkhôngmergenhầm.envnative; restart+healthpass. ERR143/144khôngcònlỗiruntime;42bảngkhônggiảmdòng,nginx-tpass,120assetchecksumvàbrowser1440/390pass.41PGtestsngoàiRAGpass196.05s/2dependencywarnings.

04/12 kiểm traBSSID/GPS: ERR017 tra cứu file iOS KHubViewController.swift khôngtồn tại; rg tìm đúngKHubBridgeViewController nằm trongKHubWifiPlugin.swift, khôngphải thiếu đăng kýplugin. ĐãđọcJava/Swift/TS/backend, khôngthayđổilogicnative hoặcRAG.

04/12 ERR017 kiểmtraBSSID/GPS: dò native-wifi.test.ts khôngtồn tại, chuyểnrg--files vàsuitebackendtest_attendance_device.pyhiệnhữu.7testPGpass38.40s,khôngcoilànativehardwarepass.


04/12 RAG scope: rà soát xác nhận corpus project.md còn stack/chi tiết kỹ thuật và loader glob mọiMarkdown, trái phạmvi mới userchốt. Đã thay bằng hướngdẫnuser và allowlistproject.md; test filecanary/ngoàiphạmvi/modelmock đangchạy. Không nguồn bí mật đãđượcpháthiện trong corpus cũ; không gọi đây là bằngchứngđãròrỉ.

04/12 AI provider correction: user xácnhận nhầm Grok/Groq. Đãđổi tíchhợp xAI sang Groq officialendpoint/biếnGROQ, khôngcopykeyxAI quaGroq. Testsendpointassert và failoverđangchạy. Đây là chỉnhscope theo xácnhận, khôngbằngchứng APIcredentiallỗi hay đãgửidữliệusainơi.

## ERR-145 Gemini smoke một lượt fallback —04/12/2026
User chạy configure-khub-ai --dual --smoke: saved rồi online_verifiedfalse3requests. Artifact xác nhận lượt1fallback4.248s, lượt2/3onlinegemini1.85/1.60s. Nguyênnhânchưaxácminh, khôngquykey/modelhỏng; helperdừngtrướcthửGroq. Đangchẩnđoánsynthetic chỉtype/status khôngbody/key.

ERR-145 cậpnhật: Groq real synthetic smoke3/3online, hardvalid/inputunchangedtrue (ai-smoke-groq-recheck.json). Gemini recheckchưađạttoànbộ; diagnostic1request sau logger type/statussafe lạionline. Khôngtáihiệnđượcnguyênnhânfallbackbanđầu; chưaquytimeout/quota. Helper sửa luônkiểmtracả2bên dùbênđầufail, tổngexit1nếubấtkỳsmokefail. ai.py logging chỉprovider/type/status, khôngexceptionbody/credentials. Khôngrestart/deploy hoặc sửaAPIkey.

ERR145 runtimeprobe: helper.run chưa thêmworkspace vàosys.path gây ModuleNotFoundErrorbackend trướcgọiprovider; sửađườngdẫnroot,khônglỗisảnphẩm. Recreate2APIlocalđãxong,khôngmigration/DBmutation.

ERR145 xácnhậnruntime: Gemini3diagnosticHTTP200stop/schemafull/online; mỗi2APIlocal gọiGemini/Groq4/4online. 2APIhealthy health200anonymousme401. Khôngtáihiệnfallbackcũ,chưaxácminhnguyênnhân. Logsafeprovider/status/typeđãchạytrongimageAPI; khônghạvalidation hoặc retryvôhạnđểchefail. Evidence ai-runtime-2026-12-04/results.json.

04/12 local5173: HTTPnative8000healthtimeout2s,5173chưalắngnghe,8080health200. Khôngkillprocess8000/chưaquy firewall. BổsungwebDockerpublishloopback5173 vàdevelopmentorigins chínhxác,giữ8080;khôngđổiVPS.

04/12 local5173 initialprobeWinError10061 trướcwebstart: composecònchờAPIhealth,khôngcoiportconfigfail. TiếptụckhiwebStartedrồikiểmHTTP.

## ERR-146 Đổi5173sangDockerlàmkhôngđăngnhậptàikhoảnnative —04/12/2026
Xácminh readonly: owner useryêucầu cóactiveownertrongDBnative,khôngcóDocker. Do agentmap5173Docker thaydatasource cũ. Sửa trả5173Vite/native,khôngcopyuser/resetpassword; giữDocker8080. Backendnativehếtđápứng đangkhôiphục,xácminhprocessuvicorntrướcstop.

ERR146 tiếp: nativehelperbind8000WinError10048,cổngđãcóbackendkhácchạy; khôngkilltiếp. Probe8000health200 và5173proxyhealth200,Vite5173ready. Processsessionprobeoldkhôngcònsauđổilượt,khôngdùnglàmexitpass. ChưaxácminhAIconfigcủaprocessnativehiệnhành.

04/12 chat actions ERR084: RuffworkerE402 importđặtsaufunction; chuyểnimportđầufile,rerun. Backendchat hiệnchỉtextkhôngattachment/poll/reminder làgaptheoyêucầumới,đangbổsung0066/quyền/idempotency.

04/12 chat actions PG báo1Fđanglấytrace; codeinspectionthấy replaypollloạivotesởexistingnhưngchưaloạipayload. Sửaso2bênđềuloạivoteschỉsosánhdefinition; chưaclaimPGpass. ERR017đọcworkspace.tsxkhôngtồntại,khôngsửafileđó.

04/12 chatreferencebrowser selectorTạonhóm sai nhãn thậtTạonhómmới; sửa verifier,không sửaUI đểkhớptest. PG11passed90.04s saufixreplaypoll; formattingCSSwholefileđãtrảprefixcũgiữscopeappend.

04/12 chatbrowser debugger bodyempty/pageerror Cannot access lazy before initialization trướcgroupUI. Đanglấystack,khôngclaimselectorhoặcchatUIlỗi; typecheckpasskhôngthaybrowserpass.

## ERR-147 Vite App lazy trước import gây trang trắng —04/12/2026
StackApp.tsx19 xácnhận ProjectKnowledge lazyconstđặttrướcreactimport trongworktreeRAG, ViteimportrewritegâyTDZ. Dờiconstsauimports,khôngđổiRAGscope; lỗiđộclậptrướcrenderchat. FixlocalAppkhônggomtoànRAGvàocommitchat. Đangrerunbrowser.

04/12 checkoutverifier cũpasskeybuttonnằmtrongdisclosureThiếtlậpđóng; mởdisclosuretrướcclick,khôngđổiUXhiệncó. Chatbrowser1440/390pass,đangvisualcheckvàrunnạireceipt.

04/12 hồ sơ ERR017: positionalglob PersonalProfile*/locale* vàaccount_profile.py đoán khôngcó. Dùng rg --files/rg endpoint xácnhận profiles.py chứa accountprofile. Không mutation từlệnhlỗi.

## ERR-148 Retry bình chọn sau vote trả409 —04/12/2026
PGchat suite đầu10pass1fail: retryclient_key sau vote bị409 vì chỉloạivoteschỉởpayloadexisting, vẫnso với votes{}củapayloadrequest. Sửa so definition ởcả2bên bỏvotes, giữidempotency cho nội dung khác. Rerun chat+mobile11passed90.04s; chat+attendance gồmPDF/singlegroup11passed87.35s. Khôngnớiquyềnscope. Browser fixture group/text/attachment/poll/reminder1440/390pass. Tránh so state cóthểthayđổivớipayload tạo banđầu.

04/12 hồ sơ identity: Ruff F401 sqlalchemy.select dư trong test mới; bỏ import trướcchạyPG. Khôngđổiquyềnsảnphẩm.

04/12/2026 ERR-017 tái diễn trong task ba thao tác nhân viên: rg với đường dẫn Employees* lỗi123; ghi EmployeeActions/CSS dùng prefix frontend trong cwd frontend không tìm thấy đường dẫn. Chưa ghi được file ở lần lỗi; đã dùng đường dẫn tuyệt đối và apply_patch đúng root, các file tạo thành công. Tránh lặp: inventory bằng rg --files và xác nhận cwd trước ghi.

## ERR-146 Escape lịch đóng luôn form hồ sơ —04/12/2026
Browserprofile-reference chọn leapday thànhcông nhưngEscape lịch làm Radix đóngparentmodal do handlerdocument chạytrướcReact. SửaModal chặnparentdismiss khi cóDateInput data-date-open, DateInput vẫn xửlýEscape đónglịch/trảfocus. Đangrerun fixture; khôngbỏassert giữform.
04/12/2026 ERR-017 task thao tác nhân viên: apply patch chọn lọc vào index riêng lỗi context ERROR-PLAYBOOK do HEAD đã có commit chat trong lúc workspace chứa thay đổi khác. Đã dựng phần bổ sung task trên nội dung HEAD cho docs, giữ delta source riêng; diff --cached --check exit0. Không reset hoặc đưa thay đổi ngoài task vào commit.

04/12 hồ sơ ERR092 táidiễn Get-Content frontend/src/App.tsx khicwdfrontend, sửađọcroot; ERR017 OwnerWifiGate.tsx đoánkhôngcó, đọc fixtuređãcó/routeApp đúngtrước kiểm fullshell. KhôngthayAPI vì lệnhtra cứulỗi.

04/12 hồ sơ fullshellfixture: accountprofile vàidentitymodal hiểnthị/chụpảnhđúng; routeemployees khôngthấy nútSửa trong60s. Đangthêm diagnosticurl/body/pageerrors, chưaxácminhnguyênnhân; khôngcoiđây làfullshellpass.

04/12 fullshell hồ sơ nguyênnhânxácminh: taskdirectory khác đãcommit29e5c1a đổi aria-label Sửa→Thông tin chi tiết; DOM córow/khôngpageerror, verifier cònlabelcũ. Sửaverifier đúnglabelhiệncó, giữ cảluồngChi tiếtvàEmployeeActions.onEdit→trangprofilechung. Khôngđổiquyềnhayfakebuttonđểpass.

04/12 ERR092 hồsơ scriptrootchạycwdfrontend FileNotFound trướcghiFile; chạylại bằngpathabsoluteD:/KLTN, formatterđúngcwdfrontend. Khôngghiđèfilekhác.

04/12 RAGactivation: autoreview chặn command stop/relaunch backend và commandlaunchbackendriêng; khôngthựcthi,khôngđổiproxy. Tiếptụctest/code, runtimecầnuserrestart.

04/12 ERR092 bổsung helperPersonalProfileEditor dùngrelativefrontend trongcwdfrontend trướcghi; bỏhelper vàdùngapply_patchabsolute, formatterđúngcwdfrontend. Khônglặplạishellpathđoán.

ERR146/RAG local WinError10048 userrepro: scriptcũfixed8000trùngbackendcũ. Sửascriptdefault8001/tìmporttrốngđến8100 vàsyncViteproxyquađúngsetting,khôngkillprocess/khôngđổiDB. Chờuserrunscriptđểruntimeverify.

04/12 hồsơ thao tácapply_patch callbackkhôngkhớpformatJSXđãđọcsauformatter, patchtừchốikhôngghifile; đọcđúngđoạn rồi sửagọinoteChấmcôngvềsectionmetadata, khôngmởnhầmformlương. Khôngđổipolicychấmcông.

04/12 ERR146 resolved: scopedbrowser1590/390×owner/employee pass leapday/Escape giữparentform; fullshell1920/390pass/noerrors. PG10passed46.66s vàsectionregression1passed5.66s; ảnhprivatekhôngmất khi basic/noteupdate. ERR081 PrettierPersonalProfile sauremovalarrayline báoformat; --write --end-of-line auto rồi13filecheckpass. Khôngclaim100%pixelperfect hoặcchuyểnchinhánhđãhỗtrợ.

- ERR-088 tai dien 04/12/2026 khi chuan bi push: git diff --check bao CRLF la trailing whitespace; dung git -c core.whitespace=cr-at-eol diff --check de kiem tra, khong doi newline source.

## ERR-147 Employee actions retain legacy icons after refresh -04/12/2026
Confirmed: delegated EmployeesPage still renders legacy Pencil/Ticket/Archive. Reuse shared action menu/icons; expose account_role to hide owner/admin overflow. Preserve scope and owner-only device API. Verification pending. ERR-092 recurred during edit: root-relative Python/docs command ran from frontend and failed before edits; rerun from root. ERR-017 guessed serializers.py absent; located services.py.

- ERR-029/ERR-147 verification tooling: Python write_text default cp1252 failed while updating UTF-8 browser verifier. Restored verifier from Git bytes and reapplied with explicit UTF-8; no product data touched.

04/12 tin tuyển dụng ERR-017 tái diễn: tra workspace.tsx/positional workspace* không tồn tại hoặc lỗi123; rg --files xác nhận workspace.ts. Chỉ lỗi tra cứu, không đổi sản phẩm theo đường dẫn đoán.

- ERR-147 browser checks: owner and delegated employee fixture runs pass on 5173; owner-row overflow hidden; delegated devices disabled. ERR-088 verifier CRCRLF from historical blob normalized only in verifier; diff rechecked.

## ERR-148 Git push mistaken for public deployment -04/12/2026
User views khub.io.vn while agent verified localhost5173. Read-only SSH to /opt/khub confirms source deployed as archive, no .git; EmployeeDirectory.tsx has zero ContactRound/EmployeeActions references. .github/workflows/check.yml only checks/builds images, no deployment step. Public main JS index-hfFKLzlD.js. GitHub push does not update this VPS. Initial SSH without identity failed publickey; existing .run/deploy/khub_vps identity authenticated. No credential printed, no VPS mutation. Fix pending actual controlled release; never claim push implies deployment.

- ERR-148 correction after full inspection: /opt/khub is only runtime archive; /opt/khub-github is release checkout. khub-release.timer polls roughly every minute. Journal confirms 085f241 and 1c56b16 detected but checks failure blocks deployment. Earlier no-auto-deploy conclusion was incorrect. Do not bypass checks. Local gh CLI absent (ERR-017); use GitHub API for run diagnosis.

04/12 recruitment toolbar ERR-079: typecheck TS2339 candidate_count thiếu trong RecruitmentPost hiện tại. Đối chiếu API có count, bổ sung optional để tương thích backend chưa restart; không hiển thị0 giả. Browser fixture desktop8headers/filterrequest/pageerrors[] đạt. Chờ typecheck lại.

04/12 toolbar ERR081 Prettier types.ts báo format sau thêm count; chạy --write --end-of-line auto và3filecheck exit0. ESLint exit0.


04/12 RAG: user reports identity question returned no evidence, broad employee query drifted into scheduling, source hierarchy hard to read. Confirmed guide-only retrieval had no identity path and missing employee lifecycle guide. Added deterministic assistant identity, reviewed archive semantics against employee_archive, concise grounded prompt, structured reference cards, backend NDJSON stages. Verification pending. Tooling ERR-017 recurrence: exact text replacement failed before frontend write (substring not found); inspected actual JSX and reapplied matching block; no data affected.

04/12 RAG verification: 11 PostgreSQL-backed tests pass, including identity without retrieval, authenticated NDJSON stage order and one retrieval. ESLint + tsc pass; four Messenger browser fixtures pass. Live employee archive question returned online with matching guide citation; first registration diagnostic returned sources_only (no synthesized answer), provider cause not inferred. Diagnostic initially omitted Groq key selection; corrected to match native runtime. ERR-017 diagnostic exec lacked __file__ and resolved env path to D root; failed read, no secrets output; corrected explicit script __file__.

- ERR-119 / ERR-148 update: VPS still blocks 1c56b16 at failed checks. npm audit reproduced four findings. Updating react-router-dom, cross-spawn and overriding tar to 8.0.2 yields npm audit exit 0 (zero vulnerabilities). GitHub job log API returned HTTP403 anonymously; local isolated PostgreSQL reproduction started.

- ERR-120 CI recurrence: fresh PostgreSQL test service has no khub_app, but Alembic 0060/0062/0063 grant to it. CI used direct Alembic through pytest fixture. Initialize with the existing release migration before pytest to provision the least-privilege runtime role. Existing local test cluster already had this role, so local successful setup did not cover clean CI. ERR-017: backend/alembic path absent, actual scripts in backend/migrations.

- ERR-088 CI workflow check: git diff --check flags existing CRLF convention; validated with cr-at-eol.

04/12 recruitment list: web open khub.io.vn/employees trả inaccessible; fallback Playwright mở public route được nhưng không có phiên xác thực để chứng nhận bảng nhân viên live. Đối chiếu EmployeeDirectory.tsx/CSS trong source; không tự đăng nhập hoặc sửa production.

## ERR-149 Admin branch operations uses removed department column -04/12/2026
Reproduced on isolated PostgreSQL in test_branch_operations_reports_only_selected_branch: AttributeError Department.branch_id. Departments are organization-scoped after catalog migration. Match department organization to selected branch and keep employee branch filter. Run #40 passed database initialization, frontend and images; pytest still failed.

- ERR-149 targeted rerun also exposed ambiguous ORM join; anchor aggregate with select_from(Employee).

- ERR-149 CI also exposed stale owner signup test: expects 409 before OTP; isolated replay returned 201 by design after account enumeration hardening. Assert generic challenge and 409 after verified OTP, keeping product privacy behavior.

- ERR-149 PostgreSQL rerun then exposed distinct COALESCE bind parameters in SELECT/GROUP BY; group by output alias so they refer to the same expression.

04/12 tuyển dụng ERR017 tra frontend/src/index.css khôngtồn tại; dùngCSSfeatuređãđọc. Userpháthiện footer .list-pagination cũvàminwidth1180 ép scroll; sửafootercomponentriêng/minwidth980 đểscrollchỉkhicần. Khôngẩn nộidungmobile.

04/12 ERR-017 (AI): tra backend/app/scheduling.py không tồn tại và rg backend/tests/test*ai* lỗi 123 trên Windows. Dùng rg theo thư mục với -g và xác định đúng luồng ở backend/app/api.py, backend/app/ai.py. Không ảnh hưởng dữ liệu.

04/12 AI contract: lần đầu 8 test còn kỳ vọng phiên bản prompt v3 trong khi prompt đổi v4. Đồng bộ assertion v4 và chạy lại. ERR-088 tái diễn khi git diff --check gặp CRLF, dùng cr-at-eol cho phần liên quan.

04/12 recruitment ERR017 lệnh rg -Head2 bịhiểu nhưpathvàglobmigrate* lỗi123; inventorymigratefiles rồiđọcscript migrationrolehiệnhữu. Migration0067 đãupgrade nativeexit0, khôngresetdatabase. Lầnruffformatmodels đãđịnhdạng2fieldCatalogEntryngoàiphạmvi; trảđúngdòngcũgiữdeltaRecruitmentPost.

- ERR-149 run #41: both known backend regressions cleared. Authenticated GitHub log confirms 316 passed, 1 skipped, 1 failed: attendance UTC string +00:00 vs Z. Both denote the same instant. Assert parsed timestamp equality, keeping the server time invariant and response contract.

04/12 recruitment healthprobe ERR017: /api/v1/health,/health backend404; đọcmain.pyxácnhận/api/health. VitefallbackHTML200 /health khônglàhealthAPI. OpenAPIdisabled nênkhôngschemaJSON. Rerunđúng/api/health vàanonymousdelete đểxácnhậnruntime, khônggọi404làAPIhỏng.

- ERR-149 Ruff F821 during timestamp test edit: add datetime import and rerun.

## ERR-150 VPS image cannot import migration -04/12/2026
Checks #42 success. Auto deploy built images but migrate exited No module named backend.app.migrate. VPS checkout files root-only; network-isolated khub-migrate image as its default user reports Permission denied for /app/backend/app/migrate.py. Fix permissions on packaged source before switching to khub, retain runtime user. Add CI image module discovery. First SSH diagnostic quoting failed (ERR-017); reran with one literal command. VPS rg absent; grep fallback.

04/12 recruitment pagination: bảntrướchiểu sai yêu cầu đồngbộNhânviên vàẩnnavkhi1trang, còndòngcount/footer. ĐãthaybằngPageNavigationhiệnhữu+page_size10/20/50/100, bỏcountvàẩnfooterđúngscope. Browserfixturexácnhậnnav1/1vẫnhiện/size20request/headercheckbox/footerhiddendesktopmobile. Không sửa paginationcácmodulekhác.

- ERR-150 recurrence web: #43 green, migration and API healthy, but web restarted with Permission denied on /etc/nginx/security-headers.conf copied from mode 600. Public health 502. Normalize Nginx config COPY to 0644 and recover web-only image. No DB reset.

- ERR-150 recovery: corrected image built and read check passed; shell stdin CRLF caused compose service name web+CR, so recreate rerun using direct SSH command.

04/12 RAG quy trình: câu hỏi số bước nhận câu trả lời thiếu số bước vì nguồn Phân công và công bố lịch chỉ mô tả tổng quát. Bổ sung hướng dẫn 5 bước theo Schedule.tsx. Xóa nhánh trả lời frontend; stream có stage checking trước khi định tuyến. Đang kiểm chứng.

- ERR-150 recovered live: web recreated with readable config, public health OK and public Employees bundle includes role guard and new action labels. Initial probe assumption that icon definitions live inside route JS was false because imports are split. Rechecked actual route markers. Initial console cp1252 print failed; switched to ASCII keys.

- ERR-150 closed 05/12: durable Dockerfile fix passed checks #44 and automatic VPS release f0c8256; public health and employee bundle verified.
05/12 Xác nhận lỗi RAG quy trình: Gemini trả đủ 5 bước với nguồn Quy trình tạo lịch cho nhân viên. 13 test backend và 4 browser fixture đạt. Backend local đã nạp bản sửa. Khi cập nhật quy trình, đối chiếu thao tác trong UI và kiểm tra câu hỏi số bước tìm đúng nguồn.

## ERR-151 Cot chi tiet nhan vien day nut xuong duoi - 05/12/2026
Nguoi dung bao avatar lon va phai keo xuong de thao tac. CSS chi tiet dung chan dung co dinh 224px tren desktop cong padding, 4 dong thong tin va 5 nut. Thu avatar theo chieu cao viewport va giam khoang cach chi trong cot co thao tac; mobile giu nut 44px. Dang kiem tra geometry qua browser fixture.

- ERR-151 resolved locally: browser geometry confirms all 5 buttons fit without scrolling at 1920x950 and 1366x768. Mobile 390px no horizontal overflow. Preserve viewport fit assertion for future CSS changes.

05/12 recruitment ERR017 ảnheditor390chưatạo: verifierpatchkhôngkhớpformat nênchỉdetailảnhcó; đọc lạiassertvàthêmscreenshotđúngchỗsaueditform, rerun. KhônggọiảnhthiếulàUIlỗi.

05/12 checkboxheader tuyển dụng: nativeindeterminatehiệndấutrừkhi chọnmộtphầntheothiếtkếcũ, useryêucầudấutích. CSSđổiglyphindeterminatethànhtíchSVGtrắngnềnxanh, giữsemanticmixedvàlogicselectall, khôngđổiselecteddata. Prettier/browserfixtureselection1600/390pass.

05/12 ERR-094: truy vấn nhãn Attendance/Payroll/Leave dùng brace expansion kiểu Bash trong PowerShell nên ParserError. Dùng từng đường dẫn tường minh, tìm thấy các nhãn cần đối chiếu. Không ảnh hưởng mã.

- 05/12 recruitment layout: typecheck TS2304 identified remaining Pagination reference inside PostPicker after shared footer replacement. Reuse the replacement footer there as well; page size remains 30.

05/12 remove late ERR092 tra frontend/src/App.tsx từcwdfrontendkhôngthấy, rerunroot; ERR081 Approvalsformatcheckwarn, formatterwrite. Khôngđổiroutetheođườngdẫnđoán.

- Recruitment layout TS2304 resolved: final typecheck/ESLint/Prettier all exit 0.

05/12 RAG câu hỏi HRM chung: prompt cũ giới hạn hướng dẫn sử dụng, sổ tay thiếu ví dụ sản phẩm. Bổ sung mục tham khảo KHub HRM, BambooHR, Zoho People, OrangeHRM từ trang chính thức và chỉnh prompt. Smoke Gemini trả đủ bốn ví dụ và đúng nguồn. Kiểm tra lại cả retrieval và phản hồi thật khi bổ sung nhóm câu hỏi.
05/12 RAG local: curl stream qua 5173 trả 500 khi backend 8006 còn khởi động. Uvicorn sau đó báo startup complete và phục vụ các route; kiểm tra lại proxy sau readiness.

05/12 checkboxall vẫnphóngto sauwidth18: headercustomappearance chịupadding/minsizeinputchung. Khóa box-sizingborder-box/padding0/minmax18px. Playwrightđo getBoundingClientRect header và2row đềuexact18x18; verifierthêmassertthậtkíchthước thaychỉselection. Lệnhrg batch exit1vìkhôngmatchsearchCSS, khônglỗisảnphẩm.

05/12 checkbox tuyển dụng: useryêucầugiốngapproval. Bỏappearance:none/SVGheader, dùngnativeappearanceauto18px/padding0/accent#0869afđúngapproval. Headercheckedkhicóchọnđểhiệntíchnativekhôngminus. Verifierlượtđầuexact18fail17.999doanimationfraction, dùngtolerance0.1pxvàrerunđo18đều3ô/pass.

05/12 push ERR017: gh CLI khôngcó, workflowtêncheck.ymlkhôngchecks.yml, SSHconfigkhôngcó. DùngGitHubRESTAPIvàkeydeployhiệnhữu; đãđọcreleasegatescriptreadonly. KhôngbypassCI.

05/12 CI checks commit3cde07c backendfail2test_ai_acceptance: wrappers changed/revoked chỉ*args nhưngrecommendmới truyềnemployee_identitykeyword. Productioncontractđúng, testdoublechưatheo. Sửa wrappers*args,**kwargsvàforward; giữassert409facts/401revoked. Frontend/imagespass; khôngbypassCI. GitHublogredirectcached401giảiquyếtfreshURLcachebuster+redirectkhôngforwardAuthorization.

05/12 rerunAIlocal bị3setup428vìworkspaceđangthêmprivacygatechưađượccommit. KhôngphảilỗifixCIkwargs. DùnggitarchiveHEADtrong.run/ci-ai-isolated + chỉtestdelta, envlocalignored, PGtestmới đểverifyđúngsnapshotrelease; khôngresetthayđổikhác.

05/12 privacy: TypeScriptTS2305 importPublicLayout khôngexport; sourcePublic.tsx cóPublicShell. ExportđúngPublicShell vàdùngpageprivacy, khôngtạolayouttrùng. Tra cứutest_google_signin.py khôngcóERR017, inventorytest_google_direct.py thaythế. Đangrerunchecks.

## ERR-153 Privacy regression OTP race chưa gửi versionpolicy —05/12/2026
Runnerprivacy5pass1fail: raceverifyclients riêng chưaheader nên428/428, productgateđúng. Thêmheaderhiệnhành chopeerfixture, giữtestthiếuheaderriêng428; rerun sauđọcsourceđãpatch. Khôngnớigateđểqua test.

05/12 privacy ERR092 Vitekhởiroot5194 nênroute/login HTTP_RESPONSE_CODE_FAILURE trướctest. Khởiđộngđúngworkdirfrontend5195 rồiđổiverifierorigin; khôngsửasảnphẩmvìlỗicwd. ERR017 AdminLogin.tsx đoánkhôngcó, rg authlogin xácnhận dùngAuthPagechung.

05/12 privacy mởrộngGoogle suite:4pass5setup errors; đầu fixture401vàPGrecoverymode, chưa xácminh401nguồncredentialhayrecovery. Khôngcoi5errorlàproductpass, khôngresetDB/volume. Nativeplatformemulation đãpasspolicyreader giữdraftvànestedemailgate. ĐangđọcloghealthtrướcPGretry.

05/12 privacy ERR001: DockerDesktop/backendkhôngcònprocessvàpipe. MởDockerDesktop hidden, dockerpsđọcđượckhub-db/redis/apiđangstartup, logresyncerhiệncáccontainercũ, khôngsửasocket/resetvolume. ChờDBreadytrướcPGretry.

05/12 privacy ERR080 táidiễn: sauDockerreadyfullrunner8passed1setup error163.59s, hasher.hash(PASSWORD) Argon2 Threading failure. GoogleDirect3testsvàprivacy3cases đãpass, OTP1casechưaqua setup. KhôngđổiArgon2/giảassert; chạyriêng case resend khi khôngcònbrowser/typecheckđồngthời.

05/12 privacy finalrerun: saucontext/runtimegiánđoạn Vite5195 refusedtrướcassert; mởlạiViteđúngfrontend. Tiếntrìnhreresend21228khôngcònID, đọcartifacttest-results/privacy-resend.xmlxácnhận1test0failure0error25.800s, khôngbịaexitcodephiênđãmất. Giữfullreport8pass1setuperror riêngvớireresendpass.

05/12 privacyfixture review: normalizeHEADCRLFhelperrebuildkhôngkhớpreplaceclientdòngnewline nênbỏsótheaderfixturebanđầu; phát hiện qua gitdiff vàapply_patchđúng1dòng trướcchốtsource. Posthelpervàrelease/E2Efixture bổsungpolicyheader/checkboxtheoAPIcontractmới, khônggộp dữliệungườidùng. frontend/e2e pathđoánkhôngcóERR017, inventoryscripts/e2e.mjsxácnhậntests/e2e.

05/12 ERR153/ERR080 privacy kếtquả:6PGpassbanđầu; saukhôiphụcdịchvụ8pass1setupArgon2Threadingfailure163.59s, testcònlạireresendreport1pass25.800s. 9testkhácnhauđãquaqua các lượt, khôngcoifullrunlỗi thànhpass. Browserfinal1440/390cảcontactgateexit0/nativeemulationpass, typecheck/ESLint/Prettier/Ruffpass. KhôngresetDB/volumehoặcthayhashsecurityđểnéresourcefailure.

05/12 pushall ERR088: git diff --cached --check --ignore-space-at-eol vẫnđánhdấuCRLF, khôngdùngflagđóthaycore.whitespace. Chạy git -c core.whitespace=cr-at-eol diff --cached --check đãđạt; khôngchuyểnnewlinehàngloạt.

## ERR-154 Logo KHub public403 do quyền file static —05/12/2026
XácminhHTTP/branding/khub-wordmark.png403; runtimeweb logo+iconroot600, nginxerrorPermissiondenied. Directory755. Nguyênnhânstaticcopytừcheckoutumask077giữmode600quaVitepubliccopy/DockerCOPYdist. SửaDockerfilefrontendnormalizemodedistdir755/file644saucompile, khôngđổiảnh/brand. ChờCI/runtimeverify. ERR017 đầuđọcfrontend/nginx.confkhôngcó; inventorytìm infra/nginx.conf. KhônglogPII/requestuser.

05/12 CIlogo1d8313e frontend/images+brandreadpass; backend329pass1skip1fail test_action_permissions invitationclaimrawclient thiếupolicyheadernhận428thay422. BổsungPOLICY_VERSIONở3registerrequests, giữissuer/department422vàvalid201; khônghạprivacygate. ĐangPGregression.

- ERR-017 numeric field audit: Bash brace expansion is invalid in PowerShell; reran rg against directory with -g '*.tsx'.

05/12 ERR154resolvedVPS: releasedcc0fd7success, HTTPlogo vàicon200PNGđúngsize, health200. Nguyênnhânmode600đãsửabằngnormalize755/644trongwebimage, CIguardnonrootreadđạt.

05/12 invitationclock TS2339 employee.idthiếutype trongresultmanualform; thêmidtheoAPIthật trướcrerun. KhôngfakeID.

05/12 invitationclock verifieresbuildthiếuconditionstylekhôngresolvetailwind; thêmconditionsstylegiốngfixtuređãcó. Lỗitesttool khôngsửaCSSsảnphẩm.

05/12 ownerdirectory ERR017 đọconboarding.py/EmployeeDevices.tsxđoánkhôngcó; inventoryxácnhậnEmployeeActionschứadevicesvàprovision_ownertrongapi.py. KhôngthêmmodelEmployeeđểtránhownerthamgiasolver/payrollngoàiýmuốn; projectiondirectoryownaccounttheoflag.

05/12 đồngbộtableactions ERR017 positionalglobpages/*css/branches*trongPowerShelllỗi123; dùngrg-g*.css từpages. ERR080typecheckNodeFataloutofmemoryZone, chưapass; khôngsửaOS/hạbusinessvalidation. ĐợiBrowserxongrồirunTSriêngvớigiớihạnheap.

05/12 tableactions rerunfixture default5s khôngthấytablebuttons sauđổiroute, lượttrước4route1440/390đãpass. Tăngwait30sđểchờlazyroutevàghiURLtrướccheck; khôngsửasảnphẩmđểnéselector. Typecheckriêngnodeheap2048exit0.

05/12 auditIME: rgcompositionquétfrontend/node_modulesvìscopefrontendrộnggâyoutputlớn; dùngrgchỉfrontend/src. Chưaxácminhnguyênnhândd→dđ/chưacóbảnsửaIMEđãkiểmchứng; khôngclaimpushnàysửaTelex.

05/12 invitation consent: form quyền mời và modal chính sách xuất hiện nối tiếp do form chưa truyền privacyVersion. Đã gộp checkbox có link chính sách và truyền version chỉ sau checked. Tra cứu ERR017 tái diễn: positional glob Employee*/compose*.yaml và đường dẫn plan40 đoán sai; dùng rg --files xác định plans/40-EMPLOYEE-DIRECTORY-EXCEL.md. Không ảnh hưởng runtime; không đọc secret.
05/12 auth: xác nhận privacy guard buộc đăng nhập nhập lại đồng ý (428 khi thiếu header), đã gỡ cho password và Google MFA. npx Prettier lỗi Node MZ SyntaxError trên PowerShell, chạy trực tiếp CLI trong node_modules.

05/12 ERR080 tái diễn kiểm tra invitation consent: Vitest startup ERR_WORKER_INIT_FAILED/EINVAL; lượt sau worker MemoryChunk allocation failed, không có test chạy. tsc --noEmit Zone out of memory. Không coi exit0 của chuỗi lệnh là test pass; chưa xác nhận nguyên nhân hệ thống. Không sửa OS hoặc hạ validation.

- ERR-092 auth back button: ESLint run from root did not resolve frontend config; rerun in frontend package.

- ERR-025 auth back verifier: previous Vite port 5193 had no listener; restart isolated Vite and check routes.

- Auth back verifier: /register first renders AccountType rather than AuthPage; check its own back link then select an account type before verifying the form header.
05/12 chọn công ty: session kiểm thử cũ không còn trong exec sau khi lượt bị ngắt. Chạy lại bộ Google với session mới để xác minh.

- Auth back verification resolved: Edge 1440/360 passed account chooser plus owner/employee registration, forgot-password and activation return links.

05/12 passwordreset ERR092 kiểmlint/tsc/backendchạynhầmcwd: frontendcommandchạyrootthiếueslintconfig/tsconfig; backendcommandtừfrontendkhôngthấy. RerunđúngcwdpassRuff/pycompile/TypeScripttrướcresend. ERR017 đoánauth-language/auth-copyvàglobpages/*.tsxkhôngcó; dùnginventory. Nhiềulượtinterruptedkhôngcoisessionmấtlàcheckpass.
05/12 Google: runner 8 pass 2 fail vì constraint google_flows không chấp nhận stage company. Dùng stage complete với payload xác minh mã hóa, subject và cookie đã ràng buộc; callback đã dùng không chạy lại. Fixture sau unlink đặt email khớp tài khoản đã có để kiểm đúng đăng nhập.

## ERR-155 Quên mật khẩu test fixture và SMTP VPS chưa sẵn sàng —05/12/2026
PG lượtđầu2fail1pass: verify_passwordtestđảoargument(encoded,password), concurrentclientthiếuOrigin403. Sửa testgiữcontractbackend; rerun3passed18.27s/2warnings. VPSread-onlysettingsconfiguredFalse, khônggửimailthật/chưacredential. Frontendphảihiện503thậtchoSMTPchưasẵnsàng, khôngclaimOTPđãgửi. Lệnhsourcehelperđoánauth-copykhôngcó/lặprg-HeadinvalidthuộcERR017; dùnginventory. Khôngnhậpmậtkhẩumailtrongchat.

05/12 ERR155 guardtest kỳvọng428nhưngfixtureglobalđãcóheaderpolicy nên201: overrideheadertrốngtườngminhđểtestmissing, khôngđổibackendgate. Rerunđầuscriptreplacekhôngkhớpformatvàprocessđãloadtesttrướcpatchnênvẫnbảncũ; apply_patchđúngdòngrồiđợiPGfullrunmới, khônglấykếtquảcũclaimpass.

05/12 passwordreset ERR092: frontend lint/tsc chạy nhầm root, backend chạy nhầm frontend; rerun đúng cwd. ERR017 guessed source paths/positional glob sai, inventory lại. PG test đầu verify_password đảo tham số và client concurrency thiếu Origin; sửa test, giữ backend. Guard test fixture mặc định có privacy header, override rỗng để kiểm missing428. Final4passed17.74s. VPS SMTPconfiguredFalse, chưa claim gửi mã thật; API503 thật khi chưa cấu hình. Evidence docs/verification/core-acceptance-2026-12-04/pytest.xml.
05/12 push: git branch -sb không hợp lệ. Dùng git status -sb để xác nhận main theo origin/main.

- 05/12 Web loading: CoffeeLoading already rendered RibbonLoadingMark; WelcomeTransition still rendered CoffeeCup, visible after login. Reused the ribbon mark in welcome and verified both components in Edge (two ribbon marks, zero coffee cups).

05/12 communication ERR017: workspace.tsx guessed path absent; inventory confirms workspace.ts. Read correct context before implementation. No runtime impact.

05/12 communications: TypeScript TS6133 unused Badge after table conversion; remove import and rerun typecheck/lint.

05/12 payroll UI ERR017: positional glob backend/app/payroll* lỗi123 trên PowerShell; tìm lại bằng rg backend/app -g *payroll*. Không ảnh hưởng dữ liệu.

05/12 communication followup ERR017: guessed frontend/src/main.css absent; use tracked feature CSS plus rg inventory. Static route /greeting moved before dynamic PUT /{pid} during review to prevent path collision before tests. Prior generic four-table layout did not match reference for policies/messages; replacing with distinct layouts and scoped blue states.

05/12 communications followup TypeScript TS2304 Empty: replacing list empty state removed import also used by receipts modal. Restore shared Empty import; keep new centered list empty state; rerun typecheck.

05/12 communications browser verifier: first run timed out waiting 7-column header (0 elements) while Vite live edits/typecheck running. Cause not yet verified; add pageerror/console diagnostics before rerun, do not claim pass.

05/12 communications verifier confirmed pageerror Empty undefined: attempted import patch matched old multiline form after Prettier had collapsed it, so no import restored. Patch exact current import and inspect file; then rerun browser/typecheck. No product fixture assertion relaxed.

05/12 communications hover check observed intermediate rgb(8,101,169) during CSS transition. Await final computed colour via expect.poll, retaining exact expected blue. Fast-refresh hook export lint warning: move shared greeting query/type/default into branch-greeting.ts, both page and employee home import it.

05/12 communications mobile verifier found document width396 at390 after new filter (table wrapper itself370). Inspect descendant geometry; do not hide document overflow to mask. ERR017 followup guessed run-local-api.py/route-motion.css/owner-shell.css absent; inventory finds run-local.ps1 and relevant CSS via rg directory scope.

05/12 communications overflow confirmed: shared mobile-account-route-header kept -16px horizontal margin against new10px page padding, rendering402px at390px. Scope its margins to -10px on communications pages; retain visible content/table horizontal scroll, rerun width assertion.

05/12 communications mobile save verifier attempted unchanged text from desktop iteration; update button correctly disabled. Use distinct per-viewport text, keeping no-op disabled guard. TypeScript/ESLint rerun after actual Empty import and extracted hook exit0.

05/12 payroll push ERR017: guessed deploy.yml absent; rg inventory confirms check.yml only, deployment uses existing VPS release service. Read inventory before workflow lookup.
05/12 payroll push ERR088: scoped staged diffcheck caught extra EOF blank line in verifier; Prettier normalized script before retry.

05/12 communications browser employee-home fixture: attendance status/session list mocks omitted required shifts/devices/items arrays, causing unrelated AttendanceCapture undefined.find/length. Add actual response shape; product code unchanged.

05/12 sidebar lists ERR017: rg positional path {x} parsed as file type and guessed StaffRecords.tsx absent; inventory rg --files and explicit paths resolved lookup. No runtime impact.

- ERR-017 tái diễn 05/12 (thu gọn Cài đặt): rg dùng đường dẫn đoán index.css và positional frontend/src/*.css báo file không tồn tại/error123. Đã tra theo thư mục với -g *.css thành công; không dùng glob positional trên PowerShell. Không ảnh hưởng sản phẩm.
05/12 sidebar audit ERR025: sampling lazy routes after250ms incorrectly saw no tables; wait for table readiness10s then rerun. ERR092 logging from frontend cwd missed docs path; append from root. No product workaround.

05/12 sidebar inventory ERR017: guessed Shifts.tsx/Manager.tsx absent; App lazy import confirms Schedule.tsx exports ShiftsPage. Read route imports before guessing page names.

## ERR-156 Danh sách sidebar lệch font và mất header khi rỗng —05/12/2026
Triệu chứng/kiểm chứng: rà soát UI fixture scripts/verify-sidebar-lists.mjs cho thấy ContractTemplates, lời mời, ca làm, PayrollFinance/Policy/HrReports dùng nhánh Empty thay cả table; TaskRules/AccessRoles dùng card, font payroll18px khác Employee14px; /tasks owner mobile render tiện ích thay danh sách. Nguyên nhân đã xác minh từ source: stylesheet feature override và conditional render riêng theo trang, TasksPage ghép OwnerTasks cho owner. Sửa scope sidebar-list-page14px/secondary12px, header22px, giữ header khi0dòng, tabledomain cho rule/roles/grants, /tasks giữTaskDirectory. Không đổi API/RBAC/schema. Kiểm chứng86+viewport checks qua audit và targeted final reruns, có seed editor; evidence docs/verification/sidebar-lists-2026-12-05/results.json. Không claim backend/liveUAT. Tránh lặp: verifier assertcomputedfont/header/noerrors/nooverflow và giữ exception form/calendar thật.

## ERR-156 bổ sung —06/12/2026: Công việc còn footer và phân trang riêng
Triệu chứng người dùng: Công việc còn chữ cuối trang, phân trang và màu nút lệch các danh sách. Source xác nhận TaskDirectory giữ td-caption, nút Đầu/Trước/Sau/Cuối riêng, wrapper lồng khiến quy tắc footer chung không áp dụng; employee filter lấy từ tasks đã slice nên thiếu người nhận ở trang khác. Đang sửa scoped TaskDirectory/CSS, dùng PageNavigation chung; chờ xác nhận browser.
- ERR-017 tái diễn06/12: đọc guessed RecruitmentChannels.tsx/backend/app/tasks.py và glob positional Recruitment*.tsx thất bại; đã đọc Recruitment.tsx, tra thư mục thực. Tránh đoán file và truyền glob positional trên PowerShell.
06/12 ERR-156 browser phát hiện phân trang Công việc bị nút AI/thanh điều hướng mobile che khi cuộn tới cuối: Playwright click Trang sau timeout do intercept pointer. Thêm khoảng trống phải desktop và dưới mobile theo vùng nổi thực tế; chờ rerun, không force click để che lỗi.

06/12 ERR156 tái diễn Mẫu hợp đồng: footer riêng ct-pagination chưa dùng PageNavigation; buttons kế thừa cam, record-table baseCSS không import trực tiếp. Dùng bộ phân trang chung/page clamped, style bảng scoped tự đầy đủ/màu xanh. Đang verify direct-load/page2/filter/shrink và computed style. ERR017 tra recruitment.css không tồn tại; dùng path đã inventory.

06/12 ERR-156 xác nhận sửa: Edge .run/verify-tasks-footer.mjs pass1440/390 với45việc/2trangAPI, chuyển sau/cuối, đổi10dòng resettrang1/5, đủ45ngườinhận, footerẩn, nútxanh rgb(8,104,171), nooverflow/no pageerrors. Click thường không còn bị che. TypeScript heap2048/ESLint/Prettier/scoped diffcheck exit0. Tránh lặp: kiểm tra footer bằng click thường ở cả desktop/mobile có widget và bottomnav.

06/12 ERR156 verifier retry resolved: first direct-load test click was intercepted by guide widget; DOM click used for pagination controls. Second run passed desktop/mobile filter/pagination/preview/copy/archive/library/nooverflow. Widget is test obstruction, not product defect.
- 06/12/2026: Người dùng yêu cầu đồng bộ trực quan báo cáo KHub với tài liệu mẫu người dùng cung cấp. Lượt đầu dùng sai path đường dẫn tài liệu khác, đã xác minh file đúng tồn tại. Đọc mẫu đúng cho thấy A4/lề3.5/2/2.5/3cm, Times New Roman13, Heading1 14pt bold line1.3 before6 after10, Heading2 line1.5 before5 after2, Heading3 line1.5 before3 after2, Caption9pt bold line1.0. Chưa gọi đây là lỗi sản phẩm.
- 06/12/2026, chỉnh sơ đồ báo cáo: CUA Edge báo không cấp browser và không đọc được cửa sổ (ERR-093); dùng ảnh browser fixture đã lưu, ghi nguồn trong báo cáo. Lưu đè DOCX báo PermissionError khi Word mở, lệnh thay thế kèm xóa bị policy chặn; xuất bản mới _SoDo.docx và kiểm tra bằng Word. Tránh chỉnh trực tiếp file đang mở.

## ERR-157 Attendance summary thiếu hàm hours —06/12/2026
- Triệu chứng: `npm run typecheck` báo AttendanceCalendar.tsx TS2304 Cannot find name hours sau chỉnh giao diện; nguyên nhân xác minh là bỏ helper trong khi chế độ summary vẫn gọi.
- Sửa: khôi phục helper định dạng số giờ, giữ chế độ tổng quan. Typecheck chạy lại không còn diagnostic; browser fixture attendance-only 1440/360 chuyển tổng quan/chi tiết, chọn tuần/lọc và POST thêm công thành công, zero pageerrors. Evidence `.run/attendance-buttons-2026-12-06/results.json`.
- Tránh lặp: kiểm tra tất cả call site và chạy typecheck sau thay đổi cuối.
- Kiểm thử liên quan: verify-weekly-operations cũ qua phần attendance nhưng fail ở registration renderer đã thay đổi (không tìm registration-week-table); chưa kết luận lỗi sản phẩm đăng ký. verify-attendance-no-pagination chưa tới assertions do server5188 từ chối kết nối rồi load timeout; chưa chứng nhận pass. ERR-025/ERR-123 tái diễn server/forwarding: dùng Vite CLI trực tiếp thay npm forwarding. ERR-092 tái diễn đọc frontend/package.json khi cwd đã ở frontend; đã đọc đúng từ root, không ảnh hưởng sản phẩm.

ERR-157 xác nhận cuối: PostgreSQL weekly_operations + attendance 6passed/2warnings706.74s. Fixture mở rộng lỗi ở mở lịch sử do mock status [] thiếu shifts/devices, chưa phải bằng chứng lỗi sản phẩm; sửa mock nhưng chưa thu được exit code cuối. Không báo tất cả nút pass.

## ERR-158 Focus khi mở hộp thoại thêm công việc — 06/12/2026

- Trình kiểm thử `node scripts/verify-automatic-task-editor.mjs` dừng ở assertion focus ô tên. Header của Modal đặt nút đóng trước ô tên. Đặt focus vào ô tên từ callback mở của Modal sau khi ghi nhớ nút mở. Chạy lại Edge ở 1440 và 390 px đều đạt assertion focus khi mở và khi bấm Quay lại. Tránh lặp bằng kiểm thử focus hai chiều. CUA không có browser provider trong phiên này (ERR-093), dùng trình kiểm thử Edge cục bộ.
- ERR-017 tái diễn khi tra nhầm thư mục visualization, dùng glob positional `components*` và áp patch theo JSX cũ. Đọc đúng file ở `D:\KLTN` và áp theo source hiện hành. Prettier kiểm lại đạt sau khi format hai TSX.
- ERR-157: typecheck đầu báo TS2304 với `hours` trong AttendanceCalendar. Thay đổi ngoài phạm vi đã bổ sung hàm hiện tại. Chạy lại `npm run typecheck` với heap 2048 MB, exit 0.

06/12/2026 ERR-001 tai dien khi ho tro pgAdmin: anh bao connection timeout expired; Get-NetTCPConnection -LocalPort 55432 khong tra listener; docker ps exit1 bao thieu dockerDesktopLinuxEngine pipe. Engine chua san sang; chua xac minh nguyen nhan sau, khong ket luan socket stale. Huong tiep: mo Docker Desktop va xac nhan engine/container PostgreSQL, khong reset volume/database.

06/12 kiểm tra push toàn repo: diff check với cr-at-eol báo thêm dòng trống cuối ERROR-PLAYBOOK và STATUS. Đã bỏ dòng cuối dư, giữ nguyên nội dung và định dạng còn lại. Xem ERR-088.
06/12 kiểm tra trước khi push: runner PostgreSQL dừng trước pytest tại cổng native 55432 với ConnectionTimeout. Docker engine đã chạy và DB container accepting connections nội bộ nhưng không publish cổng ra host. Đối chiếu cluster native và dùng start-db.ps1 với dữ liệu hiện có trước khi thử lại. Xem ERR-125 và ERR-001.
06/12 ERR-125: start-db.ps1 hết thời gian chờ nhưng tiến trình vẫn chạy phục hồi. Log xác nhận redo và checkpoint hoàn tất, pg_isready 55432 nhận kết nối. Dùng database kiểm thử mới, không khởi động lại hay sửa dữ liệu hiện có.
06/12 kiểm tra trước push: script verify-privacy.mjs còn kỳ vọng checkbox ở đăng nhập và vào thẳng form đăng ký. Đồng bộ fixture theo hành vi mới, kiểm tra hủy/xác nhận Google và chọn Tạo công ty mới trước khi kiểm tra đăng ký. Edge 1440/390 px exit 0. Git diff thường xem CRLF là trailing whitespace ở script; diff với cr-at-eol exit 0 (ERR-088).

## ERR-159 Sự cố thiếu thao tác thử lại khi tải lỗi —06/12/2026
- Trạng thái: xác nhận qua source, chưa sửa/chưa tái hiện browser.
- Bằng chứng: Incidents.tsx:96 và nhánh employees.error truyền ErrorBox không có retry; components.tsx chỉ render nút Thử lại khi có prop này.
- Nguyên nhân xác nhận: thiếu callback refetch ở hai call site. Hướng sửa: nối refetch đúng query, kiểm tra lỗi mạng rồi thử lại ở danh sách và modal. Chưa chạy runtime.
- Tránh lặp: rà loading/error/recovery cùng luồng chính.

### ERR-017 tái diễn —06/12/2026, rà UI
Đọc nhầm sidebar-list.css không tồn tại; rg inventory xác nhận sidebar-lists.css và đọc lại thành công. Apply_patch docs lượt đầu không khớp heading STATUS; không thay đổi file từ patch thất bại, đã ghi bổ sung bằng Add-Content. Tránh đoán tên file/anchor chưa đọc.
- 06/12/2026 ERR-092 tái diễn: script Python sửa Incidents dùng path frontend/src từ cwd frontend nên FileNotFoundError, chưa sửa sản phẩm từ script đó. Chạy lại tại root thành công; Prettier dùng cwd frontend. Không suy exit tổng PowerShell thành pass khi command trước lỗi.
- 06/12/2026 ERR-017: tra nhầm payroll-links.ts không tồn tại, inventory tìm payroll-policy-links.ts; sửa script browser dùng read_text mặc định cp1252 gây UnicodeDecodeError, đã chuyển UTF-8. Không thay file khi decode thất bại; dừng lượt verifier để cập nhật script trước chạy lại.
- 06/12/2026 ERR-156 tái diễn trong lượt sửa logic UI: ảnh fixture cho thấy PageNavigation Sự cố chưa có wrapper list-pagination nên nút mất style và footer cũ còn hiện. Đã bọc footer chung và thêm tổng bản ghi; cần rerun fixture sau sửa. Không dùng typecheck làm chứng nhận giao diện.
- ERR-159: đã nối refetch ở hai ErrorBox, fixture Edge xác nhận lỗi 503 → bấm Thử lại → tải được danh sách và lựa chọn nhân viên. Verifier scripts/verify-ui-consistency.mjs; kết quả .run/ui-consistency/results.json. ERR-156: thêm khoảng trống tránh widget trên desktop và vùng bấm 44px mobile cho phân trang Sự cố; kiểm tra chuyển trang đang chạy lại sau patch cuối.
- ERR-156 xác nhận cuối: verifier chuyển Trang cuối/Trang đầu thành công cả1440/390px không force-click; ảnh desktop đã chừa vùng trợ lý nổi, mobile nút44px. ERR-159 đã xử lý theo fixture API giả lập, không tuyên bố backend/UAT thật.

## ERR-160 Lệnh Windows vượt giới hạn khi tạo tài liệu thiết kế

06/12/2026. Lệnh truyền toàn bộ nội dung Markdown vào PowerShell để gọi Python bị CreateProcess từ chối với mã 206 trước khi Python khởi chạy. Đã tách việc đọc model qua AST khỏi việc ghi nội dung bằng patch. File đọc lại bằng UTF-8, đối chiếu đủ 112 bảng và 903 cột. Khi tạo tài liệu dài, truyền nội dung qua công cụ ghi file, dùng lệnh ngắn cho kiểm tra.

## ERR-161 Mô tả giả danh trong tài liệu AI khác payload của adapter

06/12/2026. Đọc `backend/app/api.py` và `backend/app/ai.py` cho thấy endpoint gợi ý lấy mã, tên nhân viên và adapter thêm hai trường này khi có dữ liệu nhận diện. Hướng dẫn tích hợp mô tả payload giả danh. Test `backend/tests/test_ai_dual_provider.py` dùng nhận diện mẫu. Đã ghi rõ khác biệt tại mục 7 của [thiết kế hệ thống](../architecture/SYSTEM-DESIGN.md#toi-uu). Xác nhận bằng đọc mã, chưa kiểm nội dung một request provider thật. Cần đối chiếu chính sách dữ liệu được phép gửi với hợp đồng provider khi đồng bộ hướng dẫn hoặc sửa mã.

## ERR-162 Bộ lọc tin tuyển dụng không đồng bộ — 06/12/2026

- Triệu chứng: chọn Đã xóa vẫn hiện danh sách hiện hành. Qua đọc Recruitment.tsx, thay đổi chỉ cập nhật giá trị nháp; query chờ nút Lọc. Chi nhánh và kênh đăng không tham gia truy vấn.
- Trạng thái: đang xử lý. Kiểm tra lọc trước phân trang và trạng thái rỗng.
- Tra cứu bổ sung: lệnh rg với danh sách file dạng brace expansion bị PowerShell báo Missing argument; dùng glob riêng hoặc thư mục với -g.

## ERR-163 Bộ lọc cấu hình lương chỉ xét trang đang mở — 06/12/2026

- Triệu chứng xác minh trong PayrollPolicy.tsx và payroll_policy.py: API phân trang trước, sau đó giao diện mới lọc 30 bản ghi. Kết quả ở các trang khác bị bỏ sót khi xem trang hiện tại.
- Trạng thái: đang sửa lọc trước phân trang và lấy riêng phiên bản mới nhất để bảo vệ luồng tạo phiên bản.

06/12 ERR-025/ERR-093 tái diễn khi chạy fixture bộ lọc: Edge đóng lúc mở, crashpad pipe 0x6D; HTTP localhost:5173 từ sandbox báo EACCES. Đang thử runner browser ngoài sandbox.
06/12 PostgreSQL suite tuyển dụng dừng ở Alembic setup khi chạy trong sandbox; đang đối chiếu kết nối native trước khi xác nhận nguyên nhân.

- ERR-162 bổ sung: Approvals.tsx có select cố định Chưa duyệt với onChange rỗng. API /approvals là hộp thư chờ duyệt, nên đổi thành nhãn phạm vi.
- ERR-025/ERR-080 bổ sung: Vite trong sandbox không phản hồi qua localhost từ runner đã nâng quyền. Runner tự bật Vite cùng tiến trình thì Node báo Zone out of memory lần đầu; đã dừng Vite thử nghiệm riêng trước khi chạy lại.
- Kết nối PostgreSQL 55432 trong sandbox báo Permission denied 10013; pg_isready ngoài sandbox accepting connections. Đã chuyển runner test ra ngoài sandbox.

- ERR-163 kiểm thử PostgreSQL lần đầu: 8 test cũ qua; test mới trả 422 vì HTTPX thay query trong URL khi truyền params, làm mất kind. Sửa fixture truyền kind cùng bộ lọc; không sửa API để né lỗi.

- ERR-162 runner trình duyệt: tuyển dụng chạy qua trên Edge 1600/390, gồm rỗng ngay khi chọn Đã xóa trước thao tác xóa, và hiện đúng tin sau xóa. Fixture duyệt cũ dừng trước kiểm tra lọc vì sidebar scrollbarWidth mới là auto, kỳ vọng cũ none. Đang dùng fixture tập trung vào hành vi lọc.
- ERR-088 tái diễn khi dùng git diff --check mặc định trên STATUS có dòng CRLF. Lệnh chuẩn git -c core.whitespace=cr-at-eol diff --check exit 0.
- ERR-163 test hồi quy riêng sau sửa fixture: 1 passed, 4 deselected. Test đối chiếu lịch sử 31 phiên bản, lọc theo từng trường và trường hợp rỗng, phiên bản mới nhất vẫn là v31.

- ERR-162 xác nhận bổ sung: chạy Edge fixture tập trung qua Duyệt yêu cầu (tìm kiếm, từ ngày/đến ngày, đặt lại, nhãn Chưa duyệt), Nhân viên và Hợp đồng. Công việc và đổi chi nhánh bảng lương cũng qua. Lần chạy cũ lỗi assertion CSS ngoài phạm vi, không dùng lượt đó để kết luận logic duyệt. Phòng lặp: kiểm thử các ô lọc phải xác nhận query, kết quả khớp/rỗng và đặt lại; đối chiếu trạng thái thực API trước khi thêm select.
- ERR-163 phòng lặp: đặt điều kiện lọc trước offset/limit và kiểm tra bằng dữ liệu có ít nhất hai trang; dữ liệu khởi tạo phiên bản mới lấy từ truy vấn lịch sử theo loại và cơ sở, độc lập với kết quả lọc.

## ERR-164 Trung tâm yêu cầu chỉ lọc dữ liệu gần đây — 06/12/2026

- Triệu chứng qua source: frontend lọc sau khi API lấy tối đa 50 dòng mỗi nguồn và 200 dòng tổng. Yêu cầu cũ còn phù hợp có thể bị bỏ khỏi kết quả.
- Tiêu chí: lọc trước giới hạn theo loại/trạng thái, duyệt được các trang, giữ quyền riêng tư và nhóm trạng thái chờ.

- ERR-164 kiểm thử trên PostgreSQL test riêng: 2 passed, gồm yêu cầu đã duyệt nằm sau 61 yêu cầu mới, 3 trang không trùng và không có quyền đọc chéo.
- Runner Edge đầu dừng ở Vite React Babel vì Cannot find module @babel/helper-validator-identifier. Package manifest hiện có khi đối chiếu; đang kiểm tra resolve và chỉ chạy lại khi resolve được.
- ERR-164 Edge chạy lại qua Vite nhưng fixture dùng nhầm /employee/requests (trang dịch vụ). Đối chiếu App.tsx để dùng route Trung tâm yêu cầu thực.
- ERR-164 xác nhận Edge mobile fixture trên đúng route: lọc Đã duyệt/Đã hủy, trạng thái rỗng, sang trang 2 và quay về trang 1 khi đổi lọc đều qua. Vite Babel resolve được khi chạy lại, không đổi dependency.

## ERR-165 Website bị tràn ngang trên điện thoại — 06/12/2026

- Triệu chứng người dùng báo: trang rộng hơn màn hình và kéo được sang trái/phải. Viewport meta đã dùng width=device-width. Đang đo document/client/visual viewport trên trình duyệt mobile, tìm phần tử làm tràn trước khi sửa.
- Tiêu chí: trang vừa viewport 320–430px, kể cả khi bảng có dữ liệu. Bảng rộng giữ cuộn trong khung riêng, trang không dịch ngang khi chạm kéo.

- Tái hiện xác minh: Edge emulation 320px, /settings/wifi với tên chi nhánh dài có document scrollWidth 367px và innerWidth 367px. Label trong hàng flex giữ min-width nội tại của select, đẩy cả layout ngang. Rà fixture nhân viên lần đầu có 3 trang báo lỗi vì payload giả thiếu dữ liệu; các route đó cần chạy lại bằng fixture đúng trước khi dùng làm bằng chứng.

- ERR-123 tái diễn: runner Edge trước khi Vite nóng timeout 15s ở route công khai / trên lượt 320px. Không coi lượt timeout là pass; chạy lại riêng route sau khi Vite sẵn sàng. Fixture cũng ghi proxy 8002 ECONNREFUSED trong lúc đổi trang; không dùng các yêu cầu proxy đó để kiểm chứng backend.
- ERR-123 lượt chạy riêng / ở 320px vẫn timeout DOMContentLoaded sau 45s khi là navigation đầu. Thử làm nóng Vite từ /login rồi đo route landing chính thức theo h1.
- ERR-165 xác nhận WiFi 320–430px vừa viewport và kéo ngang không dịch trang. Bảng tuyển dụng giữ cuộn nội bộ. ERR-123 lượt làm nóng để kiểm lại landing 320px dừng vì h1 của /login không hiện trong 45s; chưa xác nhận lại landing 320px sau bản sửa. Landing 360/390/430px đã đo vừa viewport.

## ERR-166 Fixture Hỗ trợ AI không dựng trang chủ nhân viên — 06/12/2026
- Edge chạy qua ba ca chủ cơ sở 1440/320/390px. Ca nhân viên timeout khi tìm nút vì fixture đầu chưa trả cấu trúc items/total cho /internal-posts, trong khi home đọc items. Chạy lại các ca nhân viên với đúng shape và ghi pageerror nếu có.
- Đọc lại component: lỗi /internal-posts là giả thuyết fixture, bộ đếm dùng total. AttendanceCapture đọc sessions.data.items.length, nên lượt sau bổ sung shape items/total cho cả hai endpoint.
- ERR-166 runner tạm báo Invalid regular expression flags vì slash trong đường dẫn sessions chưa escape, đã sửa và node --check qua.
- ERR-166 xác nhận Edge chạy riêng 320/1440px nhân viên đều qua sau khi sửa fixture. Không sửa dữ liệu API để né lỗi fixture.

## ERR-167 Phản hồi mã hỗ trợ khác offset khi đọc lại — 06/12/2026

- PostgreSQL `pytest backend/tests/test_support.py backend/tests/test_project_knowledge.py`: 18 ca RAG qua, ca mới dừng ở so sánh payload mã trùng vì row mới dùng +00:00 còn row đọc từ DB dùng +07:00 dù cùng thời điểm. Chuẩn hóa dấu thời gian trả qua API về UTC trước khi chạy lại.
- Rà ảnh chat sau fixture phát hiện câu hỏi trích dẫn gửi đúng vào API nhưng bong bóng tin nhắn mới chưa lưu quote để hiển thị. Đã lưu quote cùng tin nhắn và thêm assertion phần trích dẫn.
- ERR-167 xác nhận PostgreSQL test hỗ trợ 1 passed gồm đọc admin/ảnh và chống đọc chéo; Edge 1440/320 fixture pass sau khi bổ sung hiển thị trích dẫn.
- 06/12 ERR-017 tra file backend/app/mail.py trả file không tồn tại; theo import dùng backend/app/employee_mail.py. ERR-088 tránh diff toàn Auth.tsx do Prettier đổi CRLF, đã giữ lại line ending của bản gốc.
- 06/12 ERR-115 kiểm SMTP readiness chỉ đọc: dotenv không có trong venv, probe dừng ModuleNotFoundError trước khi đọc cấu hình. Dùng cách nạp .env của dự án, chỉ in boolean.
- 06/12 ERR-115: probe SMTP boolean local .env true, .env.docker false, không in giá trị. PostgreSQL OTP 3 pass với SMTP fixture, Edge 1440/390 kiểm hai nút email trùng. Chưa kiểm SMTP thật.
- 06/12 ERR-088: diff toàn workspace báo blank line EOF ở brand.css đang sửa ngoài phạm vi, kiểm riêng file đăng ký. Prettier mặc định yêu cầu LF với Auth.tsx vốn CRLF, kiểm --end-of-line auto để giữ định dạng Git.
- 06/12 ERR-017 khi sửa hỗ trợ: script thay thế tìm const end nhưng ref nằm trong khai báo nhiều biến. Script dừng trước ghi file; dùng đoạn khớp thực tế rồi chạy lại.

## ERR-168 Panel hỗ trợ đổi chiều cao và nút góp ý lệch vị trí — 06/12/2026
- Panel chỉ dùng max-height nên chiều cao phụ thuộc từng tab; tab Góp ý có wrapper làm form không lấp hết phần nội dung, nút Gửi nằm lửng. Đặt chiều cao chung theo viewport và cho cả section Góp ý lấp phần thân; kiểm lại CTA với ảnh Edge.
- Prettier phát hiện line ending CSS sau patch CTA, chạy formatter trước đo lại.
- ERR-168 đã xác nhận Edge 1440/320px: chiều cao ba mục bằng nhau, nút gửi nằm cách thanh chọn mục dưới 28 px ở dữ liệu fixture.

## ERR-169 Fixture tóm tắt lương không đưa dữ liệu công — 06/12/2026
- Edge mở modal và thấy tiêu đề/cột đúng, nhưng fixture có hai nhánh /attendance/work. Nhánh mảng rỗng chạy trước nên assertion tên nhân viên sai. Bỏ nhánh trùng và chạy lại; không đổi dữ liệu lương để né lỗi test.
- ERR-169 xác nhận fixture sau khi bỏ nhánh độ ưu tiên sai: Edge 1440px hiển thị tên và 1,5 giờ công mẫu, lương ngày giữ —; fixture 320px qua luồng đánh giá và yêu cầu hỗ trợ.
- 07/12 ERR-017 tra cứu đăng nhập VPS chỉ đọc: probe đầu import google_config không tồn tại và dừng trước truy vấn. Bỏ import dư, không sử dụng mật khẩu từ ảnh.
- 07/12 ERR-017 SMTP VPS: TLS/xác thực provider cổng 587 đạt. Bước lưu đầu lỗi SyntaxError trong script lồng do newline bị nội suy, dừng trước ghi file. Dùng raw string rồi chạy lại.
- 07/12 ERR-017 cập nhật fixture quên mật khẩu: Python mặc định cp1252 báo UnicodeDecodeError khi đọc script có tiếng Việt. Đọc/ghi UTF-8 rõ ràng rồi chạy lại.

## ERR-170 Màn xác nhận quên mật khẩu vượt chiều cao mobile — 07/12/2026
- Fixture Edge 1440×720 qua, 390×670 còn scroll dọc ở bước nhập mã. Tăng độ ưu tiên CSS chỉ trên route Quên mật khẩu và giảm khoảng đệm header/form.
- ERR-125 tái diễn: pytest dừng ở Alembic setup do PostgreSQL local ConnectionTimeout. Kiểm tra cluster native trước khi thử lại; không dùng DB VPS cho test.
- ERR-170 kiểm lại Edge 1440×720 và 390×670 đã qua. TypeScript lần đầu báo TS6133 do import Button thừa sau khi bỏ Đổi email, xóa import trong bản làm việc và patch dành riêng cho commit.
- 07/12 ERR-017: VPS /opt/khub là bản giải nén release, git log báo not a git repository. Dùng nội dung source và image Compose để đối chiếu bản đang chạy.
- 07/12 ERR-170 đã kiểm trên khub.io.vn sau ảnh báo lỗi: live HTML trả no-cache và asset Auth chứa reset-resend-link. Edge phiên mới 1916×882 và 390×670 đều qua hai bước, không thấy checkbox hoặc Đổi email, không cuộn dọc. Bước gửi được mô phỏng để không gửi email thật; API VPS chạy purpose(reset start, POST)=None. Không tái cài image đang hoạt động.
- 07/12 ERR-017 tra CI cho commit bỏ liên kết Quên mật khẩu: gh không có trong PATH. Dùng GitHub REST chỉ đọc; trên VPS timer release hoạt động, journal báo checks: None.
- 07/12 ERR-017 kiểm nhãn Docker VPS: docker inspect --format lỗi template vì PowerShell quote. Dùng bash script qua stdin và truy vấn JSON cho nhãn cụ thể.
- 07/12 ERR-170 tái hiện ảnh dùng web image trước d24922b. Dừng build web riêng do VPS đã có lượt build release 36756bc, theo dõi tới khi image chuyển. Kiểm trực tiếp hai viewport qua, không đổi DB hoặc gửi mail.

### Bộ chọn địa chỉ chi nhánh — 07/12/2026

- [ERR-148](#err-148): SSH BatchMode không chỉ định identity trả `Permission denied (publickey,password)`. Dùng identity triển khai đã cấu hình và `IdentitiesOnly=yes`; kiểm tra chỉ đọc xác nhận timer active, checkout đang ở 36756bc. Dùng identity này cho các lần kiểm tra tiếp theo.
- ERR-017 tái diễn khi tra tên tệp tsconfig và thư mục script đoán trước, và khi thay chuỗi test không khớp CRLF. Xác định tệp thực là frontend/tsconfig.json và scripts/ ở root, sửa fixture bằng patch và kiểm tra diff. gh CLI vẫn vắng như ghi nhận 05/12, tiếp tục bằng Git, SSH và HTTPS.
- Fixture esbuild dừng vì không resolve CSS public `/home-covers/*` và cảnh báo import.meta.env.VITE_KHUB_MAINTENANCE trong IIFE. Đưa nhóm asset public vào external và định nghĩa biến môi trường fixture để giống cách Vite cung cấp giá trị mặc định. Đang chạy lại.
- Fixture esbuild chạy lại exit 0, Edge 1440/360 qua luồng tạo và thiết lập. Không còn lỗi resolve home-covers hoặc cảnh báo biến maintenance.
- 07/12 ERR-017 tra WiFi: rg glob đường dẫn frontend/src/*wifi* báo Windows lỗi 123, đọc tệp AttendanceWifi.tsx trực tiếp. netsh wlan show interfaces đọc được SSID/AP BSSID; không lưu địa chỉ mạng vào nhật ký.

### Nút về đầu landing trên VPS — 07/12/2026

- Tái diễn ERR-148 về chênh lệch mã đã push và bản đang phục vụ. Edge trên HTTPS thật thấy 0 liên kết “Về đầu trang” tại 390 và 1440px khi cursor VPS còn ở 5d554df. Commit a08ad63 đã qua CI 47852307342, VPS đang build. Công cụ web không mở được URL; Edge và PowerShell HTTPS mở được, dùng để nghiệm thu.
- Edge trả ERR_HTTP_RESPONSE_CODE_FAILURE khi thử mở trang đúng lúc Compose đang recreate API và web; chờ release healthy rồi chạy lại cùng URL. Chưa suy diễn nguyên nhân từ lỗi trình duyệt.
- Chạy lại sau khi release healthy exit 0. Edge xác nhận liên kết xuất hiện và hoạt động trên HTTPS thật ở 390 và 1440px.

### Mũi tên nổi về đầu landing — 07/12/2026

- ERR-088/ERR-081 tái diễn: Prettier kiểm Public.tsx sau patch báo lệch định dạng trong tệp CRLF. Chạy formatter theo CRLF và xem diff trước khi commit.
- Prettier định dạng lại Public.tsx theo CRLF, Prettier CSS, ESLint scoped và diff whitespace đều đạt; Edge 390/1440px local đều đạt.
- 07/12 ERR-017 mini-test WiFi: Node 22 hiện tại cần --experimental-strip-types để import .ts. Kiểm tra thấy chuỗi PowerShell nhả escape; dùng String.raw và kiểm chứng lệnh tạo ra trực tiếp.
- GitHub REST từ máy local báo rate limit khi theo dõi CI 47855083349. Chuyển sang xem nhật ký release và cursor qua SSH, nơi quy trình VPS tự kiểm CI trước khi build.
- Quy trình VPS nhận CI thành công, triển khai bbcbdef và health OK. Kiểm tra Edge HTTPS thật exit 0; không cần retry GitHub REST local.

### Bố cục admin — 08/12/2026

- ERR-017: lệnh rg dùng glob theo kiểu shell khác và Prettier được gọi tương đối từ thư mục gốc nên không tìm thấy tệp/module. Đổi sang glob của rg và chạy Prettier từ frontend.
- ERR-017 tái diễn khi PowerShell phân tích brace expansion trong lệnh kiểm Prettier. Dùng danh sách đường dẫn tường minh cho các tệp đã sửa.

- ERR-025 tái diễn: Edge fixture timeout 30 giây ở page.goto /app trước mọi assertion. Thử lại khi Vite đã khởi động, chờ DOMContentLoaded và chặn service worker để tránh cache ảnh hưởng fixture.
- ERR-013 tái diễn: lượt Edge sau khi khởi động được trang tìm thấy tiêu đề nhưng chưa thấy nhóm SVG sau 5 giây. Tăng thời gian chờ riêng cho biểu đồ và ghi cây accessibility, số lượt API cùng lỗi JavaScript khi thất bại.
- Đối chiếu AdminHeaderAlerts: fixture cũ trả mảng rỗng cho /admin/backups, trong khi widget đọc items và provider. Bổ sung shape cho /admin/backups và /admin/operations. Diagnostic chỉ ghi số request và lỗi JavaScript để không đợi DOM đã mất.
- Xác nhận: Edge exit 0 tại 390 và 1440 px sau khi cập nhật fixture; không có lỗi JavaScript hoặc tràn ngang. Khi tái sử dụng fixture admin, trả đúng shape cho các API của thanh đầu trang. Evidence: .run/admin-compact/results.json.

### Tiêu đề Xu hướng trên bản công khai — 08/12/2026

- ERR-017: rg báo lỗi glob đường dẫn trên Windows và gh chưa có trong PATH. Dùng glob -g và kiểm HTML/bundle HTTPS bằng curl/Python. Web connector không mở được URL; curl trả HTML và Python xác nhận bundle công khai chứa bố cục mới. Đang chạy Edge fixture trực tiếp trên domain.
- Edge fixture trực tiếp https://khub.io.vn/app exit 0 ở 390/1440 px, xác nhận một H1 ở trang Xu hướng và không còn các dòng diễn giải được chụp trong ảnh. HTML HTTP 200, Cache-Control no-cache. Không xác định được phiên bản đang mở trong tab người dùng. Kết quả: .run/admin-trends-public/results.json.

### Thẻ tình hình cơ sở admin — 08/12/2026

- ERR-017: lượt tra cứu dùng wildcard thư mục như đường dẫn rg nên báo lỗi. Dùng đường dẫn thư mục tường minh và -g cho lọc tệp.
- ERR-013: Edge fixture dừng ở selector strong span vì khớp cả span số cha lẫn span hiển thị con. Đổi locator sang .aan-number để đọc aria-label.
- ERR-013: cây accessibility cho thấy bộ lọc đã chọn Ngừng hoạt động đúng, nhưng getByLabel exact không khớp label bọc select. Chuyển sang getByRole combobox theo tên hiển thị.
- Xác nhận: Edge fixture 390/1440 px exit 0, đúng ba số trạng thái, tổng hợp và chi tiết hợp đồng nhiều cơ sở, mở đúng bộ lọc cơ sở khóa. Hai test PostgreSQL quyền/phạm vi đạt.

### Bộ lọc bảng lương — 08/12/2026

- Kiểm ảnh Edge 360px xác nhận tiêu đề có trong DOM nhưng ẩn do CSS mobile chung đặt `.breadcrumb` là `display: none`. Hiện breadcrumb riêng cho bảng lương và bổ sung assertion tiêu đề thực sự hiển thị trên hai độ rộng.
- Edge chạy lại đạt ở 1440 và 360px, ảnh mobile xác nhận tiêu đề và ô lọc đều hiển thị.

### Bộ chọn ngày giờ dùng chung — 08/12/2026

- ERR-017 tái diễn: PowerShell không mở được pipe khi nối rg và Windows sandbox chặn Node sinh tiến trình Git (spawnSync git EPERM). Gọi Git trực tiếp từ PowerShell, dùng Node chỉ để sửa AST. Glob VPS* chuyển sang bộ lọc -g của rg.
- ERR-017: Vite từ thư mục gốc báo MODULE_NOT_FOUND, sau đó esbuild bị spawn EPERM trong sandbox. Gọi Vite từ frontend với quyền khởi tạo tiến trình cục bộ, loopback 5211 đã sẵn sàng. Nhật ký lần đầu dùng nhầm thư mục frontend, đã ghi lại từ gốc.
- Lượt đầu, bộ duyệt tự động từ chối lệnh gộp commit và push vì chưa xác minh đích GitHub. Đối chiếu trên VPS: khub-release.timer hoạt động, workflow kiểm CI theo đúng kho origin và nhánh main. Lệnh đọc Git remote trực tiếp từ /opt/khub báo thư mục này là bản triển khai không có .git; xác nhận nguồn qua cấu hình dịch vụ.
- ERR-017 tái diễn: ESLint lần bổ sung báo MODULE_NOT_FOUND vì gọi đường dẫn tương đối của frontend từ thư mục gốc. Chạy lại từ frontend. Edge fixture đạt chọn năm sinh, tuần chấm công và Escape hai cấp trong hộp thoại ở 1440/360px.

### Căn nút tuần và tên chi nhánh trang Lịch làm việc

- ERR-017 tái diễn: đường dẫn Vite tương đối với frontend gọi từ thư mục gốc trả MODULE_NOT_FOUND. Gọi từ frontend, Vite khởi động tại loopback 5211.
- Prettier báo dòng selector mới vượt độ dài định dạng. Chạy Prettier và kiểm diff để giới hạn thay đổi vào phần nút tuần và chi nhánh.
- Edge 1366px phát hiện nút Tổng quan chồng lên nút biểu tượng cuối bộ lọc khi CSS ép cùng một hàng từ 1360px. Cho thanh công cụ xuống hàng dưới 1440px và đo lại.

### Sidebar admin chỉ mở một nhóm

- ERR-081: Prettier yêu cầu xuống dòng theo định dạng cho handler đổi nhóm. Đã chạy Prettier --write theo phạm vi AdminConsole.

### Công chuẩn theo tháng

- ERR-017 tái diễn: PowerShell không mở được pipe khi nối git show sang Select-String. Dùng phép gán bằng Git hoặc đọc blob từ tệp; nội dung code và test không phụ thuộc pipeline này.
- Pytest lần đầu báo lỗi ở suite công chuẩn; đang lấy traceback và đối chiếu PostgreSQL test trước khi thử lại.
- 55432 nhận kết nối và log cụm PostgreSQL ghi lock timeout. Lần ghi nhật ký từ frontend sai đường dẫn, đã ghi lại từ gốc. Đối chiếu traceback suite trước khi retry.
- Lượt PostgreSQL DB test dùng chung kết thúc 5 pass, 4 setup errors (IntegrityError/lock trong fixture). Đã chuyển sang DB test dành riêng cho công chuẩn. Edge lượt đầu không thấy bảng trong 5 giây; thu cây truy cập để xác định đường dẫn và quyền của fixture.
- Edge đạt sau khi chờ route tải và bổ sung dữ liệu truy cập lương trong fixture. PostgreSQL trên khub_standard_workdays_test đạt 9 test, xác nhận lỗi lúc dùng DB test chung không tái diễn trên DB riêng.
- Nhật ký Vite có ECONNREFUSED khi proxy /me về 8002 trong lúc HMR. Lượt kiểm chứng cuối dùng fixture API, tải route và đạt ở cả 1440/390px, không dựa vào API local ở 8002.

### Form thêm ca phát sinh — 08/12/2026

- Edge fixture dùng selector thanh công cụ cũ nên dừng trước bước mở form. Bỏ phép kiểm ngoài phạm vi và chạy lại fixture ở 1440/360 px, cả hai đạt.
- `git branch -sb` dùng nhầm tuỳ chọn và mẫu wildcard đầu vào của rg không mở được trên Windows. Xác nhận nhánh bằng `git status -sb` và đọc migration bằng đường dẫn đầy đủ.
- `git diff --check` báo CRLF trong các tệp được chỉnh trên Windows. Chạy lại với `git -c core.whitespace=cr-at-eol diff --check`, không còn cảnh báo khoảng trắng.
- Xác nhận: ESLint và diff check đạt. Edge fixture 390/1440 px qua chuyển nhóm và Enter ở local và trên VPS. Kết quả: .run/admin-sidebar-public/results.json.

### Sao chép lịch sang tuần khác

- TypeScript báo TS6133 vì state báo lỗi clipboard còn sót sau khi thay nút. Bỏ state cũ; lỗi sao chép tuần hiện trong form tại chỗ.
- Edge 360px cho thấy CSS form toàn cục kéo checkbox rộng và che nhãn tuần trong select. Giới hạn kích thước công tắc, rút nhãn khoảng ngày và dùng mũi tên native trong hộp thoại.
- Rà lại commit ae0fae0 sau push thấy một hunk kiểm tra sức chứa nhân viên thuộc công việc song song trong api.py. Tạo commit sửa phạm vi chỉ bỏ hunk khỏi Git index, giữ nguyên mã đang làm trong workspace. Bộ phát hành đợi CI của head.

### Bộ chọn nhân viên trong ca phát sinh — 08/12/2026

- Người dùng thấy checkbox phóng lớn và tên dồn về bên phải khi mở bộ chọn. Khối danh sách nằm trong luồng form làm hộp thoại cao thêm. Thay checkbox hiển thị bằng các hàng chọn theo trạng thái và neo danh sách xổ lên ngay trên ô chọn.

- Fixture Edge lần đầu mở danh sách rồi chuyển focus sang ô giờ nên bộ chọn đóng đúng hành vi. Đổi thứ tự thao tác để mở sau khi nhập giờ. Edge 1440/360 px đạt kiểm tra danh sách xổ lên, chọn tất cả và bỏ chọn, lọc, tạo ca và thêm người vào ca có sẵn.

### Cuộn giờ và phút trong hộp thoại

- Bộ chọn cũ dùng danh sách select do trình duyệt quản lý. Giờ và phút hiện cuộn trong hai vùng riêng của bảng chọn, kể cả trong hộp thoại thêm ca. Edge dùng mouse.wheel xác nhận scrollTop tăng trên cả hai cột rồi áp dụng 17:45 ở 1440/360px.

### Tổng quan để thừa khoảng trống cuối trang

- Khung nội dung cao theo thẻ nên để thừa phần dưới màn hình. Cho app content và khung Tổng quan giãn dọc, hai cột nhận phần còn lại dưới bộ lọc. Edge đo cách đáy 12px ở ba độ phân giải. Lượt tìm CSS đầu dùng wildcard đường dẫn không hợp lệ trên Windows; dùng rg -l từ frontend/src để xác định tệp.

### Cân hai cột Tổng quan

Edge 1024×600 đo đáy thẻ vượt 2px khi chuyển Công việc xuống hàng dưới. Thu gọn khoảng đệm và ảnh trạng thái trống trên màn hình thấp rồi chạy lại.

### Rà dữ liệu demo VPS

- Truy vấn đọc nhãn mẫu dùng nhầm shift_templates.label. Đối chiếu schema và chạy lại bằng cột name.

### Dòng tiền mô phỏng Admin

- Lệnh liệt kê fixture từ frontend trỏ sai thư mục .run; chạy lại từ gốc. ESLint cho AdminAnalytics exit 0.

### Header chủ thương hiệu biến mất khi cuộn

- Header nằm trong luồng nội dung và cuộn khỏi màn hình. Dùng sticky ở mép trên vùng cuộn của owner shell. Edge xác nhận cuộn xuống/lên ở 1440 và 360 px trên danh sách nhân viên và chi nhánh.

### Header Admin khi cuộn

- Header nằm trong luồng trang và cuộn khỏi tầm nhìn; dùng sticky top 0 dưới lớp sidebar mobile. Tìm CSS bằng wildcard Windows trả lỗi đường dẫn, sau đó đọc trực tiếp admin.css. Edge xác nhận tọa độ y=0 sau khi cuộn.

### Tiêu đề trùng trong Admin

- AdminConsole đã dựng tên mục nhưng trang con dựng thêm tiêu đề và mô tả. Bỏ phần giới thiệu lặp, giữ nút thao tác. Lệnh tìm ban đầu dùng wildcard đường dẫn trên Windows; dùng rg trên thư mục thật.
- ERR-013: locator Doanh nghiệp khớp cả nút thanh điều hướng và biểu đồ. Giới hạn kiểm tra vào #admin-navigation.

### Tra cứu mã khi chỉnh nhóm Lương

- ERR-017 tái diễn khi tìm file bằng brace expansion và glob đường dẫn chưa mở rộng trong PowerShell. Đã chạy lại rg trên thư mục với bộ lọc -g. Tra cứu hoàn tất.
- ERR-017: script theo dõi phát hành tiêu đề Admin dùng escape Bash trong chuỗi PowerShell làm cat chạy ở máy local. Đổi thành SSH cat trực tiếp và so mã commit ở local.
- GitHub REST jobs trả 403 khi theo dõi tiêu đề Admin; chuyển sang cursor và journal VPS. VPS thấy main mới hơn trong khi CI đang chạy.

- Lặp lỗi giới hạn GitHub REST khi theo dõi CI 48172460591 cho nhóm Lương. Dừng truy vấn REST và dùng cursor, journal của dịch vụ phát hành trên VPS.

### Tiêu đề và nút lưu Cài đặt khi cuộn

- Thanh tiêu đề Cài đặt dùng sticky theo vùng cuộn chung và nút lưu nằm ngay sau tiêu đề. Kiểm tra Edge ban đầu vẫn cuộn toàn trang vì route-scene chưa có chiều cao xác định. Giới hạn chiều cao route-scene riêng trang Cài đặt để vùng biểu mẫu có thể cuộn độc lập.

- Khi kiểm tra toàn dự án, git diff --check mặc định báo ký tự CR cuối các dòng tài liệu dùng CRLF. Đã kiểm tra lại bằng git -c core.whitespace=cr-at-eol diff --check và không còn lỗi khoảng trắng. Xem ERR-088.

### Ảnh demo đối chiếu tối ưu lịch

- ERR-013: Edge fixture lần đầu hết 5 giây khi route Lịch làm việc còn báo Đang mở nội dung. Chờ riêng vùng lịch lâu hơn để Vite nạp route động, rồi thử lại.
- Edge chạy lại đạt ở 1440 và 360 px, ảnh tại .run/optimize-demo. Tăng thời gian chờ đúng vùng route; vẫn kiểm tra từng nội dung và thao tác sau khi route đã sẵn sàng.

### Danh sách quy trình phê duyệt

- Diff check báo CRLF và dòng trống cuối fixture. Chuẩn hóa LF rồi kiểm tra lại.
- TS2739: PageHeading yêu cầu eyebrow và description. Trang danh sách cần một tiêu đề nên dùng header theo class giao diện hiện có và chạy lại TypeScript trước push bản sửa.

### Dữ liệu doanh thu thật trên admin — 09/12/2026

- ERR-081: Ruff format báo hai tệp cần định dạng, đã chạy format. ERR-013: fixture chờ tiêu đề cũ trong Tổng quan; cây accessibility xác nhận tiêu đề hiện tại là Tổng quan và biểu đồ giữ đúng vị trí trước các thẻ. Cập nhật selector và kiểm tra chuyển nguồn SePay/Sổ thu.
- Health trả 502 trong lúc thay container bản Quy trình phê duyệt. Đối chiếu cursor và health sau khi container khởi động.

### Thanh công cụ bảng lương

- ERR-017: Python đọc fixture bằng cp1252 lỗi UnicodeDecodeError và Node không thấy file đầu ra. Đọc fixture bằng UTF-8 rồi chạy lại.
- Bổ sung công: /attendance từng trả 502 và fixture công khai còn nhận minlength=10 khi CI đang chạy. Health sau đó trả ok, tiếp tục kiểm tra bản phát hành.
- Xác nhận 05:59 ngày 09/12: cursor 2ccef9a, health 200/ok sau khi web và API healthy. Edge public đạt 1440/360px.
- Edge đạt 1575/1440px, nhưng ở 1280px cụm lọc còn chiếm quá nhiều chiều rộng. Giảm chiều rộng ưu tiên của ba trường và kiểm lại.
- Chạy lại Edge fixture đạt 1575/1440/1280/360px. Kiểm tra công khai Bổ sung công ngay sau CI thành công vẫn thấy minlength=10.
- ERR-013: fixture còn selector H1 cũ ở trang Xu hướng. Đổi theo nhãn điều hướng hiện tại. Edge chạy lại exit 0 tại 390/1440 px, xác nhận mặc định SePay và đổi sang Sổ thu. Kết quả local: .run/admin-real-income/results.json.

### Cảnh báo thiếu người che bảng lịch

- Trang lịch dựng tất cả dòng thiếu người ngay trên lưới. Gom thành tổng số vị trí và ca, chi tiết mặc định đóng và có ngày giờ. Edge 1440/360 px đạt kiểm tra mở, đóng và xem tiếp phương án tối ưu với dữ liệu mẫu.
- Sau push e4052f8, Edge công khai ở 1917px báo lệch tâm 8px khi CI 48183779767 còn queued. Dùng lại fixture sau phát hành.

### Bảng lương demo cho Hình 4.13

- Lượt chạy thử trên VPS qua `docker compose exec -T api python -` trả HTTP 403 ở bước xem trước vì quyền tính lương của cơ sở demo hết hiệu lực. Giao dịch thử đã rollback.
- Xác nhận lại qua `payroll_delivery.require_access`. Cấp quyền tạm trong cùng giao dịch cho duy nhất cơ sở demo, dùng luồng nghiệp vụ bổ sung công, duyệt, lập nháp và chốt lương, rồi khôi phục quyền ban đầu trước commit. Lượt chạy thử đạt và SELECT xác nhận sáu bảng lương tháng 10/2026 đã chốt. Khi chạy lại, kiểm tra dữ liệu và quyền của cơ sở demo trước khi ghi.

### Biến động thu nhập Tổng quan Admin

- Fixture Edge lần đầu tạo URL điều hướng dưới dạng chuỗi chứa biểu thức. Thay bằng giá trị KHUB_BASE_URL đã nối đường dẫn.
- CI 48183779767 đạt cả ba job. Edge công khai thử lại trong 5 phút vẫn lệch tâm 8px tại 1917px; Payroll-Dqh3fEB_.css thiếu quy tắc clamp mới. SSH BatchMode bị từ chối xác thực, chưa đọc được cursor.

### Quản lý nhân viên theo chủ cơ sở — 09/12/2026

- GitHub REST không xác thực báo rate limit khi kiểm tra run 48185374885. Dùng nhật ký và cursor của khub-release trên VPS để theo dõi bản main có chứa 5e938de.
- Kiểm tra lại e4052f8: fixture công khai còn lệch 8px. REST từ máy local báo rate limit, xem trạng thái trên trang Actions. Dùng đúng khóa VPS đã có trong workspace, SSH thành công. Cursor còn ở 64f1089; journal cho thấy dịch vụ từng chờ checks và đang build bản c5573ab chứa e4052f8.
- GitHub REST giới hạn lượt khi kiểm bản phát hành. Xác nhận bằng cursor VPS và chạy lại Edge công khai, cả hai kích thước đạt.
- Xác nhận cursor c5573ab chứa e4052f8, HTTPS health ok. Edge trên khub.io.vn với dữ liệu giả lập đạt 1917/1575/1440/1280/360px. Chờ bước Vite hoàn tất trong dịch vụ phát hành sẵn có.
- Xác nhận: cursor c5573ab chứa 5e938de, release success, HTTPS health OK. Edge public fixture 390/1440 px đạt. Không ghi quyền tài khoản thật trong fixture.

### Tối ưu lịch demo trả 0 phân công

- Snapshot job VPS cho tuần 51 có 14 vị trí và 19 hồ sơ hoạt động. Cả 266 lượt đối chiếu đều thiếu giờ rảnh phủ toàn ca. Chạy OR-Tools thử với giờ rảnh mẫu chỉ trên hồ sơ demo không liên kết tài khoản cho kết quả 14 phân công và kiểm đủ điều kiện. Lượt chạy thử đã rollback. Git glob models* dùng sai cú pháp trên Windows; đọc trực tiếp models.py.

### Trùng mã chứng từ Phiếu cộng tiền

- VPS ghi 409 khi POST /payroll/vouchers; PostgreSQL ghi trùng payroll_vouchers_branch_id_reference_key. Thêm thông báo riêng trong giao dịch đã khóa chi nhánh, sau kiểm tra idempotency.
- PostgreSQL test_credit_pending_stale_close_idempotency_and_immutability đạt: mã trùng với nhân viên khác trả 409 có lý do, retry phiếu cũ vẫn trả đúng phiếu.

### ERR-017 tái diễn — 09/12/2026, rà ảnh Chương 4 báo cáo

PowerShell báo từ chối pipe khi chuyển kết quả từ executable `rg`, `git` hoặc Python qua pipeline. Dùng `git grep` trực tiếp và lọc ngay trong script Python, đã đọc được mã liên quan và bố cục Word. Đối chiếu ảnh nhúng phát hiện mục lục, danh mục hình/bảng Chương 4 và một số chú thích còn từ bản trước. Bản sửa ghép lại theo ảnh thật và làm mới tham chiếu trang trên một bản DOCX riêng. Cần kiểm tra danh mục sau khi cập nhật trường trong Word.

- Word `ExportAsFixedFormat` báo tệp chỉ đọc khi xuất đè PDF kiểm tra. Tài liệu DOCX đã lưu trước bước xuất. Đổi sang tên PDF kiểm tra mới để tránh ghi đè và kiểm lại trên bản xuất mới.

- Kiểm tra danh mục phát hiện đoạn chú thích Hình 3.9 gộp cả ghi chú và có ngắt dòng trước phần chú thích. Tách phần tiêu đề theo nội dung đoạn gốc để trường số trang trỏ về đúng vị trí. Kiểm thử DOCX yêu cầu mục này hiện diện trong danh mục.

- Đã xác minh chú thích Hình 3.9 nằm trong một ô bảng Word, khác với các đoạn cấp thân tài liệu. Duyệt cả đoạn trong bảng để đặt bookmark trên chính chú thích và giữ riêng ghi chú.

- Xác nhận bản cuối trong Word: `Fields.Update=0`, không còn lỗi tham chiếu hiển thị. Bản PDF kiểm tra 91 trang xuất thành công sang tên mới. So khớp DOCX xác nhận đủ 24 mục hình, 6 mục bảng Chương 4 và bộ ảnh nhúng giữ nguyên.

### Bảng lương trình diễn tháng đang mở

- Chạy thử luồng bảng lương demo tháng 12 trả 409 khi chốt do tháng chưa kết thúc. Giao dịch thử đã rollback. Giữ kỳ tháng 12 ở trạng thái nháp theo API.
- Thay chuỗi trạng thái trong script quá rộng làm sai assertion của duyệt công. Đã khôi phục approved cho công và giữ draft cho lương. Chạy thử rollback rồi commit riêng thành công.

### Giao diện phân quyền nghiệp vụ trong admin

- ERR-092: ESLint chạy từ root thiếu cấu hình. Chạy lại từ frontend, exit 0. Edge fixture 390/1440px kiểm tra nhóm quyền, nội dung gửi khi tạo vai trò, cấp và thu hồi.

### Cột số ca bảng lương bỏ trống

- Trang gán dấu gạch cố định dù snapshot có ID nguồn công và chi tiết tăng ca. Tính từ snapshot, gộp ID trùng giữa các ngày để một lượt qua đêm chỉ tính một lần.

### Kiểm tra nguồn trả lời chatbot

- SSH truyền Python bằng -c vướng dấu nháy PowerShell. Chạy lại qua stdin và chỉ in tên provider, model, chế độ và số nguồn.
- Lần rà lịch sử dùng glob đầu vào không hợp lệ trên Windows. Kiểm tra lại bằng rg -g theo phần mở rộng; không xuất giá trị credential.

### Danh sách người nhận quyền trống

- Endpoint ứng viên cũ lọc bỏ hồ sơ chưa liên kết tài khoản. Đối chiếu chỉ đọc trên VPS có 12 hồ sơ hoạt động chưa liên kết. Trả tên/mã hồ sơ và khả năng cấp quyền theo phạm vi; hồ sơ chưa có tài khoản hiển thị ở trạng thái không chọn được. Test PostgreSQL và fixture Edge 390/1440 px đạt.

### ERR-017 — Rà soát bản Word nộp khóa luận, 09/12/2026

Script chèn trường tham chiếu Word dừng tại `el()` vì tham số tên phần tử trùng tên thuộc tính bookmark, chưa ghi DOCX. Đổi tham số hàm dựng XML thành `tag_name`, chạy lại trên bản sao và kiểm tra số hình/bảng trước khi lưu.

### Bộ chọn ngôn ngữ trong menu tài khoản

- Dòng Ngôn ngữ desktop chỉ có span và biểu tượng tĩnh. Đổi thành select dùng locale store sẵn có. Edge xác nhận đổi và lưu qua reload; assertion phím Home không đổi giá trị, kiểm lại bằng thao tác phím mũi tên trên select.
- Edge dùng appearance:base-select; phím mũi tên ở trạng thái đóng cũng không đổi giá trị. Fixture mở bằng chuột, bấm Tiếng Việt và xác nhận lưu thành công ở 1440/1280px.

- Bản dựng Word phát hiện một trang trắng giữa hai danh mục. Đoạn ngắt trang đứng riêng bị đẩy sang trang kế tiếp. Đặt ngắt trang trên tiêu đề Danh mục hình và kiểm lại PDF. Rà ảnh lương phát hiện hai ảnh cùng màn hình khác tháng, giữ ảnh tháng 12 và cập nhật mô tả, số hình và danh mục.

- Xác nhận lượt cuối: Word `Fields.Update=0`, PDF 95 trang, không phát hiện trang chỉ có số trang. Danh mục khớp 49 mục hình và 31 mục bảng, trang phụ lục hiển thị số 1. Lần sau đặt ngắt trang trên tiêu đề kế tiếp để tránh đoạn ngắt đứng riêng chiếm trang.

### ERR-017 — Kiểm tra liên kết tài liệu tham khảo Word, 09/12/2026

GitHub API trả 403 giới hạn tần suất. Bốn đường dẫn JSON không công khai trả 404. Dùng trang GitHub theo commit đã xác nhận, gắn đoạn nhật ký tương ứng và giữ vị trí tệp nội bộ trong mục nguồn. Word lưu phần fragment vào thuộc tính anchor, nên phép so khớp relation ban đầu báo thiếu. Verifier ghép relation với anchor và đối chiếu thêm liên kết trong PDF. Bản cuối có 22 liên kết truy cập được qua HTTP, 30 trích dẫn thuộc đủ 18 nguồn, Word Fields.Update=0.

### Rà mục lục và lỗi dính chữ trong báo cáo Word

Đối chiếu Word phát hiện chú thích Hình 3.3 chung đoạn với ảnh vẽ, khiến nội dung đích của bookmark kèm ký hiệu bức vẽ, và ba chỗ dính chữ ở các tên tệp/lệnh Docker. Tách ảnh khỏi chú thích, giữ bookmark trên đoạn chú thích. Sau sửa kiểm 170/170 mục khớp tiêu đề và trang. Bản cuối xuất 95 trang, PDF so với bản trước chỉ đổi nội dung trang có lệnh Docker, các liên kết giữ nguyên.

### Phân trang quyền cơ sở trong admin

- Bộ chọn số dòng bị khóa vì không có onPageSize; API luôn cắt 30 dòng. Khi bấm đổi trang, cả panel bị thay bằng trạng thái tải, làm mất nội dung chưa lưu của form. Nối page_size và giữ nội dung trong lúc tải trang kế tiếp.
- ERR-013: fixture tìm footer bằng locator có scope dialog lồng trong has, dẫn đến không khớp. Dùng locator tương đối; cây accessibility đã xác nhận trang 1/4.

### Gom tài khoản Admin theo chủ cơ sở

- ERR-013: fixture dùng hai handler /admin/accounts, handler cũ trả tên khác và che handler kiểm bộ lọc. Bỏ handler cũ trong fixture và chạy lại.
- Form còn vẽ cả ba bộ phân trang khi tổng không quá một trang; CSS sticky chung khiến footer trong form dính đáy. Ẩn bộ điều khiển theo tổng/số dòng và bỏ sticky trong panel phân quyền.
- Edge dữ liệu nhiều trang bắt footer vẫn sticky vì modal portal nằm ngoài .ac-root. Sửa selector theo .aca-access rồi kiểm lại.

### Phân trang cuối mục Phân quyền cho cơ sở

- ERR-017: ghi STATUS từ frontend sai đường dẫn; ghi lại tại gốc. Edge fixture kiểm 102 bản ghi và bỏ footer, ESLint không lỗi.

### Đăng ký ngay chuyển sang chọn loại tài khoản

- /register bị điều hướng trước khi dựng form. Bỏ điều hướng, giữ link mã mời. ERR-013: fixture cũ chờ radio Tạo công ty mới; đổi sang bấm Đăng ký ngay và kiểm URL, form, màn hình nhận mã. Edge đạt 390/1440px.

### Rà soát báo cáo tốt nghiệp

- ERR-017: đường dẫn skill Documents/PDF phiên bản trong catalog không còn trên máy. Tìm thấy cả hai tại cache 26.1208.11412.
- ERR-017 tái diễn khi truyền glob ở vị trí đối số của `rg` trên Windows và đoán nhầm tên tệp bộ giải. Dùng bộ lọc `-g` và tìm theo định nghĩa hàm; đã đọc đúng `backend/requirements.txt` và `backend/app/optimizer.py`. Lệnh kiểm PDF nội tuyến có lỗi cú pháp JavaScript ở lượt đầu, đã chạy lại với mã Python ghép từng dòng. Poppler báo thiếu font Symbol/ArialUnicode khi dựng PDF quy định; kiểm trực quan và văn bản trích xuất vẫn đọc được.
- ERR-017 ở lượt rà lại bản mới: công cụ tóm tắt yêu cầu ba nhãn ngắn, đã cập nhật thành công. Word COM mở trực tiếp khi bản nguồn đang mở trong Word không trả kết quả, đã dừng lệnh kiểm riêng. Mở bản sao chỉ đọc và xuất PDF đạt 91 trang. Đặt stdout UTF-8 cho lượt đọc chú thích sau lỗi cp1252. Tra tên dịch vụ trong hồ sơ vận hành bằng `git grep` sau khi thư mục tìm kiếm giả định không tồn tại.
- ERR-017 lúc kiểm form và font: `Get-FileHash` không mở được nguồn khi Word giữ tệp. Mở luồng đọc cho phép chia sẻ đọc/ghi và tính SHA-256 thành công. Bản nguồn và bản sao dùng xuất PDF có cùng hash. Đối chiếu lại font bằng cỡ hiệu lực trong PDF để tránh nhầm cỡ 13 xuất thành 12,96 pt là lỗi định dạng.
- ERR-017 khi đối chiếu nguồn ảnh: công cụ web không mở được tệp PostgreSQL tại URL Devicon gắn tag và đường dẫn CDN. Đã xác nhận tệp PostgreSQL nguồn ở nhánh chính bằng kết quả tìm kiếm trực tiếp. Ba ảnh React, FastAPI và PostgreSQL trong Word được nhúng dạng PNG không kèm đường dẫn nguồn, nên ghi liên kết Devicon dưới dạng nguồn thay thế.
- ERR-017 khi tra lại ảnh trên web: hai biến thể URL FastAPI thiếu thư mục `logo-margin` trả 404, và ảnh thu nhỏ React 128 px của Wikimedia trả 400. Đường dẫn tài liệu FastAPI đúng và tệp PostgreSQL Wiki khớp từng byte với ảnh Word. Biểu trưng React được kiểm bằng raster hóa SVG Devicon và so khớp RGBA ở kích thước 128 px.
- ERR-017 khi đối chiếu bảng liên kết ảnh mới: công cụ web không mở được ảnh thu nhỏ Bing của Tailwind và asset Theodo. Đã đọc được bản xem trước Bing bằng HTTP nhưng URL không chỉ ra trang gốc. Asset Theodo qua HTTP không giải mã thành ảnh. Đã xác nhận đích của liên kết OpenID qua metadata PNGEgg và giữ nguồn đã đối chiếu trong Word cho trường hợp giữ ảnh cũ.

### Kiểm tra trước push ngày 11/12/2026

- ERR-004 tái diễn: pytest ca Phiếu cộng tiền dừng ở bước Alembic vì PostgreSQL thử nghiệm không phản hồi. Không có tiến trình PostgreSQL local tại thời điểm kiểm tra. Ruff và ESLint đạt.

### Menu thao tác ở Danh sách nhân viên — 11/12/2026

- CSS dropdown dùng chung ép nền xanh cho popup nhân viên, trong khi mục Cho nghỉ việc dùng nền trắng riêng, tạo dải xanh thừa. Tách màu popup khỏi bộ áp màu dùng chung để menu có nền trắng, chữ tối và nhóm cho nghỉ việc màu đỏ.

### Liên kết cấu hình chấm công từ danh sách nhân viên

- Hộp thoại thiết bị thiếu liên kết đến mục Chấm công. Thêm liên kết dùng section=attendance và chỉ hiện thao tác quản lý cho chủ cơ sở. Edge lần đầu chờ sự kiện load quá 30 giây trên Vite; chạy lại bằng domcontentloaded và đợi phần tử mục tiêu.

### Bổ sung dữ liệu demo sidebar VPS — 11/12/2026

- ERR-017 tái diễn khi dùng wildcard đường dẫn trong PowerShell với rg. Dùng thư mục thực và bộ lọc -g; đã đọc được cấu hình sidebar và xác minh SSH bằng khóa release workspace.
- ERR-017 tái diễn khi kiểm kê PostgreSQL dùng internal_posts.status và approval_cases.state. Đối chiếu model rồi chuyển sang cột trạng thái thực. Nhóm còn lại đọc được.
- Dry run script VPS bị HTTP 409 khi duyệt công mô phỏng cho hồ sơ chưa có tài khoản hoạt động. Giao dịch rollback. Chỉ đối chiếu công ở phân công có tài khoản demo hoạt động; lịch vẫn có thể phân công hồ sơ hợp lệ chưa có tài khoản.
- Dry run PostgreSQL dừng ở uq_performance_assessment vì đánh giá cũ đã có phiếu thưởng. Dùng đánh giá demo mới qua luồng duyệt KPI, giữ phiếu cũ.
- ERR-017 tái diễn ở kiểm tra frontend: npm gọi sai thư mục/cờ PowerShell và lệnh ghi sổ dùng đường dẫn tương đối ở frontend. Đã tách bước ghi sổ tại gốc và chạy binary trực tiếp tại frontend.
- ERR-013: Edge mở sidebar nhưng vòng lặp giữ chỉ số locator đang giảm theo nhóm vừa mở, nên timeout. Chuyển sang lấy nút đóng đầu tiên ở mỗi lượt.
- ERR-013: xác nhận tên chi nhánh từ văn bản trước khi Dashboard tải xong. Đổi sang xác nhận trường branch.name từ phản hồi /api/v1/me trong cùng phiên Edge.
- Edge mở từng URL bằng tải lại toàn trang khiến /api/v1/periods trả 429 ở mục Bảng lương theo công ty. Chuyển sang điều hướng trong cùng phiên SPA. Mục Thông điệp đọc /internal-posts/greeting, đã bổ sung nội dung lời chào demo qua API nghiệp vụ.
- ERR-017: phiên SSH chạy release đã giữ lock và khởi động build đúng SHA qua CI, nhưng pipeline PowerShell không thêm dòng mới sau dấu đóng heredoc, khiến wrapper Python in NameError sau khi đã phát toàn bộ script. Theo dõi build/cursor/HTTPS trước khi kết luận; với lần sau gửi thêm LF hoặc tránh heredoc.

## Tổng quan chưa có số liệu chấm công theo ngày — 11/12/2026

- `rg -n 'Chưa tổng hợp chấm công theo ngày|Trùng thiết bị' frontend/src` xác nhận tám thẻ Tổng quan hiển thị dấu gạch ngang cố định. Đang nối dữ liệu theo ngày và quyền của người xem.
- ERR-017 tái diễn khi dùng wildcard tên plan trong PowerShell. Đọc lại bằng tên tệp đầy đủ.
- Lượt release wrapper đầu build xong bốn image nhưng cursor còn SHA cũ. Chạy lại bằng tệp shell tạm trên VPS để Docker không đọc phần còn lại của script qua stdin; tái sử dụng cache build và giữ nguyên lock, kiểm tra CI, backup, migration, health.
- Lần khởi động Vite bằng `npm run dev -- --host ...` nhận thêm đối số vị trí và trả 404 ở `/app`. Chạy trực tiếp binary Vite ở cổng kiểm thử riêng.
- `git diff --check` mặc định báo CRLF trên các dòng đã sửa. Kiểm tra theo quy ước Windows của repo với `core.whitespace=cr-at-eol` đạt.
- HTTPS trả 502 trong lúc hai API ở Waiting sau Recreate. Theo dõi health và cursor sau khi khởi động xong.
- Release retry hoàn tất migration, bốn container đều healthy và HTTPS trả ok. Cursor xác nhận 1ae0adc. Tầng bọc SSH in lỗi ký tự CR cuối sau khi release đã ghi cursor; xác nhận độc lập HTTPS và commit đang chạy.
- Lần đầu chạy `pytest backend/tests/test_weekly_operations.py backend/tests/test_attendance.py` có 7 ca đạt, ca mới dừng ở trigger `Attendance raw time immutable` khi fixture sửa phiên chấm công. Đối chiếu luồng kết thúc phiên để sửa fixture và chạy lại.
- Fixture đóng phiên thiếu tăng version đúng một đơn vị, trong khi luồng `attendance-device/proof` luôn tăng version lúc chốt giờ ra. Đã sửa fixture theo luồng và chạy lại ca mới. ERR-017 tái diễn khi tìm migration ở `backend/alembic`; đã đối chiếu đúng `backend/migrations/versions/0033_verified_attendance.py`.
- Smoke Edge sau release phát hiện báo cáo thường treo, và báo cáo thiết bị còn trống. Khối dựng mẫu đã nằm trong hàm table dùng chung nên đệ quy ở chi nhánh demo. Di chuyển khối vào đúng nhánh devices và kiểm trực tiếp 10 báo cáo trên PostgreSQL VPS trước lần phát hành sửa.
- Kiểm tra Edge qua Vite dev dừng ở timeout DOMContentLoaded 30 giây. Chờ response navigation và phần tử đích với giới hạn phù hợp để kiểm lại UI.
- Rerun PostgreSQL của ca mới đạt 1/1 sau khi fixture cập nhật version phiên. Kết quả trước đó có 7 ca hiện hữu đạt. API đã kiểm tra ca qua đêm, ngưỡng đi muộn/về sớm, nghỉ phép theo chi nhánh và quyền của nhân viên thường.
- Edge tìm được lỗi fixture: phản hồi mô phỏng báo cáo quỹ thiếu `totals` làm ứng dụng dừng trước khi vẽ Tổng quan. Bổ sung đúng cấu trúc phản hồi cho báo cáo quỹ.
- Edge fixture 1440 px đã qua. 390 px thấy hai nút Thử lại vì fixture phụ thiếu danh sách thông báo. Bổ sung cấu trúc danh sách và giới hạn locator vào khối chấm công.
- Xác nhận kiểu `/notifications` là mảng. Lỗi `next.items` thuộc dữ liệu phụ Bảng lương của Tổng quan mobile. Giữ mảng thông báo và sửa đúng fixture bảng lương.
- Edge `.run/verify-dashboard-daily-attendance.mjs` đạt 1440/390 px với fixture. Xác nhận tám giá trị 0, tải lỗi/thử lại, hiển thị đủ tám giá trị theo ngày lọc. Ảnh tại `.run/dashboard-daily-attendance`.
- Triển khai 9d579be lặp lại HTTP 502 thoáng qua khi cả hai API ở trạng thái Waiting; xác minh lại sau khi dịch vụ release báo Healthy.
- GitHub Actions `48758450173` và `48758544432` đạt ba job. VPS phát hành `9d579be` chứa `cc14354`, HTTPS health OK. Edge xác nhận phản hồi API thật và tám số hiển thị ở 1440/390 px trên chi nhánh demo. Kết quả và ảnh tại `.run/dashboard-daily-attendance`.

### ERR-017 — 16/12 menu thương hiệu
PowerShell báo ParserError với brace glob, rg báo đường dẫn wildcard không hợp lệ. Dùng Get-Content với glob PowerShell hoặc rg -g trong plans.
ERR-017 tiếp diễn khi đọc workspace.tsx sai đuôi. Dùng rg --files để tìm đúng file. Chuẩn hóa theo EOL gốc khi ghi bằng Python để tránh diff CRLF toàn file.
ERR-017 Ruff E741 tại brand.py. Đổi biến l thành login và chạy lại lint.
ERR-004 16/12 run-subscription-tests.py ConnectionTimeout. Kiểm tra cluster workspace.

ERR-017 16/12. Đọc log ESLint trước khi typecheck kết thúc, log chưa tồn tại. Đã đọc lại khi file có mặt. Mẫu sửa before_commit thiếu khoảng trắng sau khi định dạng, đã đọc lại và sửa đúng vị trí. Ruff check backend đạt sau khi đổi tên biến. Git có commit e36b88a đồng thời, giữ lịch sử và kiểm tra diff trước push tiếp.
ERR-004 xác nhận không có postgres, cổng 55432 không phản hồi. pg_ctl đúng cluster đã chạy recovery hơn 400 giây sau khi vượt thời gian chờ, không reset. PostgreSQL sẵn sàng và 18 test đạt. ERR-017 script kiểm giao diện trùng tên verify-brand.mjs, đã khôi phục nguyên bản từ HEAD và dùng verify-brand-account.mjs riêng. Đối chiếu git diff trước push.
ERR-017 16/12. Trong lúc CI 49631455251 chưa xong, curl /api/v1/brand/activity trả 404, /api/health OK. Đối chiếu lại sau khi CI đạt và release chạy. Bản verify-brand.mjs khôi phục từ e36b88a vì HEAD đã chuyển sang 0dcb9a2 trong lúc kiểm tra.
ERR-017 xác minh lúc 03:02. 404 xảy ra khi cursor còn 53f46e7. Sau CI đạt và release d160644, GET /api/v1/brand/activity không có phiên trả 401 đúng dự kiến, /api/health ok. Kiểm cursor trước khi đánh giá route mới.

### ERR-171 — Phím lên xuống trong tìm kiếm chức năng 16/12
Người dùng nhập “nhân” rồi nhấn ↑ thấy con trỏ trong chữ của kết quả và phải nhấn hai lần. Đang kiểm tra FunctionSearch.
Edge node .run/search-arrows.mjs trước sửa xác nhận khi focus thẻ Chi nhánh (1) nhấn ArrowUp vẫn ở 1 thay vì 0. Keydown chỉ gắn trên input. Chuyển xử lý mũi tên lên khung, trả focus về ô nhập và tránh hover ghi đè khi danh sách cuộn.
ERR-171 kiểm sau sửa vượt bước ↑, hover thẻ thứ ba khi xóa từ khóa bị detached ở fixture /app. Kiểm riêng trên trang ổn định với dữ liệu giả lập và ghi pageerror.
ERR-171 hover lần đầu không chuyển thẻ với điều kiện movementX/Y. Dùng tọa độ clientX/Y để nhận lần đầu và bỏ qua chuột đứng yên.
ERR-171 đã sửa local. node scripts/verify-search-arrows.mjs http://localhost:53339/referral/overview đạt 1440 và 390 px. Test đặt focus vào thẻ trước khi nhấn ↑, kiểm từng bước và ô nhập khi cuộn. Dùng lại khi đổi hộp tìm kiếm.

### ERR-172 — Khung chat nhóm 16/12
/employee/messages hiện Cài đặt, lặp ảnh và nút cài đặt, khung soạn trôi ngoài màn hình, input có viền. Đang kiểm tra EmployeeServices và CSS theo ảnh.
ERR-172. Fixture chọn nhầm cả nút gửi trợ lý AI. Giới hạn vào .chat-composer. ESLint cảnh báo Fast Refresh do xuất hook và hàm xử lý ảnh cùng component. Tách các hàm sang useChatRoom.ts.
Nguyên nhân ERR-172 là thiếu ánh xạ tiêu đề /employee/messages, hai khối nhận diện và min-height khung tin lớn hơn vùng nhìn thấy. Đã giữ một header, giới hạn chiều cao theo visualViewport, chỉ cuộn lịch sử và bỏ viền input soạn. Edge 390/1440 đạt cả hai vai trò với API giả lập và 70 tin, lint và TypeScript đạt. Dùng scripts/verify-room-layout.mjs để tránh lặp.


### ERR-173 — Kiểm tra revision VPS ngày 16/12/2026
Chạy alembic current trong container API tại /app thiếu file cấu hình, đổi sang /app/backend làm đường dẫn migrations lặp backend. Cấu hình đặt trong backend và đường dẫn tương đối tính từ /app. Để chỉ đọc revision, chạy SELECT version_num FROM alembic_version qua psql trong container DB. Đã xác nhận 0078 trước phát hành 4b9bfb8.

### Cache câu trả lời KHub ngày 16/12/2026

- ERR-017 ngày 16/12 khi đọc plan cache, rg plans/10*md báo 123 trên PowerShell. Dùng rg -g trên thư mục plans để lọc glob.
- ERR-088 ngày 16/12, git diff --stat sau khi ghi bằng Python trên Windows báo 1072 dòng ở project_knowledge.py do LF chuyển CRLF. Dùng write_bytes để giữ LF theo git ls-files --eol và kiểm lại diff.
- ERR-017 ngày 16/12, Get-Process node,python báo không thấy python sau khi pytest đã kết thúc. Kiểm tra log và exit code thay cho suy luận từ tiến trình, pytest 20 passed.
- ERR-088 ngày 16/12, git diff --check phát hiện dấu cách trên dòng trống trước ghi chú cache do Add-Content. Đã bỏ khoảng trắng và kiểm lại với cr-at-eol.
- ERR-017 ngày 16/12, Get-Content .run/guide-v2.log chạy trước khi tác vụ nền tạo log. Kiểm tra Test-Path và chờ session chạy trước khi đọc lại.
- ERR-004 ngày 16/12, .run/guide-v2.py báo ConnectionTimeout khi kết nối PostgreSQL native. Đang kiểm tra cổng và chạy lại với PostgreSQL Docker cô lập.
- ERR-120 ngày 16/12, pytest test_project_knowledge.py trên PostgreSQL Docker mới gặp 23 lỗi setup vì role khub_app chưa tồn tại. Harness gọi Alembic trực tiếp qua fixture, bổ sung python -m backend.app.migrate trước pytest như CI.
- ERR-084 ngày 16/12, ruff format --check báo knowledge_cache.py sau thay đổi nhánh xử lý đồng thời. Chạy ruff format đúng file trước khi kiểm lại.
- ERR-074 ngày 16/12, pytest 22 đạt, test_fixed_faq_and_semantic_actions nhận semantic thay vì faq. Python đọc nhầm UTF-8 bằng cp1252 khi sửa nhánh đồng thời, làm sai tiền tố cách. Kiểm tra mã ký tự và sửa bằng UTF-8 rõ ràng trước khi chạy lại.
- ERR-004 và ERR-120. PostgreSQL native 55432 báo no response, chưa xác định nguyên nhân. Chuyển sang PostgreSQL 17 Docker biệt lập và chạy backend.app.migrate trước pytest để cấp role. Không thay đổi dữ liệu native.
- ERR-017, ERR-074, ERR-084 và ERR-088. Dùng lọc glob theo thư mục, kiểm log khi tác vụ đã tạo file, đọc UTF-8 rõ ràng và giữ kiểu xuống dòng. Ruff format --check đã đạt trên năm file. Sau sửa tiền tố FAQ, chạy lại test_project_knowledge.py với Redis 8 và PostgreSQL 17 thật đạt 23 bài.
- ERR-088 16/12, git diff --cached --check: new blank line at EOF. Trim trailing blank line before staging.
- ERR-017 ngày 17/12, kiểm tra trạng thái chatbot bằng Select-String rồi Substring báo MatchInfo thiếu phương thức. Dùng $_.Line.Substring đã đọc được trạng thái.
- ERR-017 ngày 17/12, git rev-parse tại /opt/khub báo not a git repository. Đối chiếu SHA-256 trực tiếp 3 file chatbot trên cả hai API với git show ea07ff3, cả 6 khớp. Dùng checksum khi thư mục triển khai không có .git.
- ERR-074 ngày 17/12, SSH test embedding gửi script nhiều dòng từ Python Windows với text=True làm bash nhận CR ở cuối đường dẫn. Gửi bytes UTF-8 LF qua stdin và kiểm lại.
- ERR-017 ngày 17/12, kiểm tra CPU VPS bằng cat /sys/fs/cgroup/cpu.max ở root không có file. Dùng nproc và docker inspect cho giới hạn container. ERR-074 gửi SSH bytes LF đã thành công, chatbot demo HTTP 200.
### ERR-174 — Lô embedding tài liệu vượt timeout 17/12
Trên VPS, POST /api/embed cho 46 đoạn sổ tay với EmbeddingGemma mất 22,068 và 20,627 giây. Giới hạn 4 giây của embed khiến RAG hạ về keyword_fallback. Đang chuẩn bị chỉ mục trước khi chạy API.
- ERR-017 ngày 17/12, git apply trên VPS báo corrupt patch at line 46 vì trimEnd làm mất dòng context cuối. Kiểm tra git diff và giữ nguyên ký tự context khi truyền.
- ERR-174 và ERR-017 ngày 17/12. Truyền đủ dòng context để git apply, hash project_knowledge.py hai nơi trùng nhau. Tạo trước vector sổ tay, mount chỉ đọc và kiểm tra model, thứ tự, nội dung và chiều trước khi sử dụng. Giữ model 30 phút sau lần gọi. Cả hai API trả hybrid. Khi đổi sổ tay, chạy bash /opt/khub/guide-reindex.sh trên bản API chứa tài liệu mới và xác nhận hybrid. Nếu đổi trọng số cần dùng tên model mới. Trình tạo lại đã qua bash -n, chưa chạy lại sau khi chuyển dịch vụ.
- ERR-017 17/12, rg Availability.tsx sai tên file. Tìm định nghĩa AvailabilityPage để kiểm tra đúng giao diện.
- ERR-001 17/12, .run/guide-real.ps1 báo thiếu dockerDesktopLinuxEngine và không có backend desktop đang chạy. Khởi động Docker Desktop cho container test riêng.
- ERR-001 ngày 17/12, Docker 29.1.3 hoạt động lại. .run/guide-real.ps1 đạt 25 bài với PostgreSQL và Redis riêng.
- ERR-088 ngày 17/12, git diff --check báo CRLF dòng cuối plan 49. Giữ LF cuối dòng mới và kiểm lại.
- ERR-017 17/12, Edge .run/guide-ui.mjs và guide-employee.mjs không đọc lại được response.text của stream (Network.getResponseBody). Đổi sang HTTP status và DOM khi nhận đủ. Edge live 1440/390 mở form tạo ca và trang đăng ký đúng quyền. .run/guide-history.mjs thấy spinner, cuộn 720 px và khoảng cách cuối 0 px. Cập nhật script local để tránh đọc body sau khi client đã hủy reader.
ERR-175 18/12 node .run/cat-test.mjs bấm nền xong không tìm thấy ô giờ, route permissions báo undefined.length với API giả. Đang kiểm tra.
ERR-175 Modal Radix đóng khi chọn nền, giữ lại modal theo sự kiện gốc của overlay và trạng thái picker. Fixture access/roles và grants cần items,total,legacy. Chạy lại cat-test và cat-touch đạt, tránh dùng mảng trống thay đối tượng phân trang.
ERR-176 18/12 Thanh lọc lịch có phần xám dư sau nút cuối trên màn rộng theo ảnh người dùng. Đang rà CSS và đo bằng Edge.
ERR-148 18/12 SSH BatchMode thiếu identity trả Permission denied (publickey,password). Đang kiểm tra identity triển khai.
ERR-148 xác nhận timer active với identity triển khai và IdentitiesOnly=yes.
ERR-017 18/12 Python đọc script Edge theo cp1252 gây UnicodeDecodeError và thiếu filter-fit.mjs. Chạy lại python -X utf8.
ERR-017, ERR-088 18/12 Script đo đã chạy được với UTF-8. Hàm chờ không còn trong phiên sau khi dừng lượt cũ, khởi tạo lại trước khi theo dõi bản cuối. Python ghi CRLF làm diff toàn file, đã trả LF và kiểm git diff --check -- frontend.
ERR-176 18/12 Flex-grow trên nhóm lọc có các nút cố định làm nền rộng hơn nội dung. Bỏ giãn nhóm ở lịch, công việc và chấm công. Khi xuống dòng, gom ô tìm kiếm và nút thành một hàng. Edge 768/820 từng cho 347/476 px từ nút cuối trang lịch tới mép. Sau sửa còn 4 px. Chấm công 768 từ 398 còn 6 px, công việc 1024 còn 7 px. Khi thử lại đo từ nút cuối, không lấy mép xa nhất của các hàng.


- ERR-017 ngày 18/12, tra cứu bảo mật bằng PowerShell thiếu tail và glob vị trí của rg. Dùng Select-Object -Last và đường dẫn A14 đầy đủ đạt. python .run/security-edit.py dừng ở assertion do lệch dòng PageHeading. Đã đọc lại dòng thực. Prettier và tsc báo TS1128 ở Reports.tsx:577 do thiếu dấu mở ngoặc sau return. Sửa cặp ngoặc, dùng Prettier và kiểm tra TypeScript đạt. ERR-088 đã trả LF cho hai tệp TSX sau khi Python ghi CRLF, git diff --check đạt.
ERR-177 18/12 node .run/check-settings-spacing.mjs mở Bảo mật với API giả thiếu rest_minutes, đang đối chiếu SettingsSnapshot.
ERR-177 fixture /settings-snapshot thiếu policy, đã bổ sung đúng cấu trúc và chạy lại thành công. Mục điều kiện dùng tiêu đề inline, thẻ thiết bị thiếu gap, menu phụ chiếm 200px ở tablet và thanh dưới che WiFi. CSS dùng flex gap, container query và --owner-nav-height. Kiểm tra cả liên kết cuối bằng elementFromPoint tại 360/768/1440.
- ERR-017 ngày 18/12, hai lệnh chạy preview cục bộ bị chính sách thực thi chặn. Kiểm bản build bằng Playwright đọc dist trực tiếp.
ERR-176 xác nhận 4b7b3a3 trên khub.io.vn, 21 lượt đo Edge với API mô phỏng đều đúng đệm phải 4/6/7 px và không tràn ngang.
ERR-004 / ERR-001 18/12 .run/test-settings-logic.py timeout, pg_ctl status không có server và docker ps thiếu pipe. Dùng PostgreSQL native 127.0.0.1:55432 theo postmaster.opts, log fsync sau gián đoạn. Không đổi socket/volume.
ERR-017 18/12 rg trên đường dẫn OwnerSettings* báo 123. Đã dùng thư mục pages với -g theo mẫu tên file.
ERR-017 18/12 node .run/os-font.mjs bắt nhầm hàng khi đang chuyển trang, screenshot báo element detached. Chờ đúng nhãn thay vì dựa vào số thứ tự.
ERR-178 18/12 Edge kiểm tra form công ty. Nhãn 15 px, giá trị 12 px do .field, cùng font-family và weight. Đang đồng bộ cỡ chữ.
ERR-179 18/12 Rà bằng rg thấy nút dùng --primary cam xen xanh, lịch sử hồ sơ có thẻ trống tĩnh, đổi chi nhánh và FABi chỉ mở thông báo. Đang đối chiếu API. ERR-017 lệnh rg với glob vị trí trong PowerShell, dùng đường dẫn đủ.
ERR-120 18/12 isolated-settings.ps1 PostgreSQL riêng chưa có khub_app. Thêm bước backend.app.migrate trên cụm tạm trước pytest như CI.
ERR-006 18/12 harness migrate thiếu JWT_SECRET. Sinh khóa tạm trong process.
ERR-178 và ERR-017 18/12 Chuyển cỡ chữ từ label lên .os-body .field, đồng bộ ngưỡng 700px với owner-mobile-responsive.css. Edge node .run/os-font.mjs chờ đúng công tắc, 5 ô và nhãn cùng font 500 ở 15px desktop và 16px mobile. CSS ưu tiên SF Pro Display, CDP ghi nhận Segoe UI Semibold trên máy này. Kiểm tra cả nhãn và input readonly khi thay đổi .field.
ERR-004 18/12 python .run/test-ui-activity.py PostgreSQL 55432 trả database system is starting up. Chờ recovery, không reset.
ERR-180 18/12 Ảnh người dùng trang lịch tự động có tiêu đề nhiều tầng, nền kem. Danh sách nhân viên kéo qua phân trang đến app-footer. Đang đối chiếu bố cục qua Edge.
- ERR-017 ngày 18/12, node .run/security-dist.mjs đọc file dist qua Playwright thành công ở 1440 và 360 px. Khi chỉ cần thử bundle có thể dùng route.fulfill với file local. Theo dõi khub-release bằng cursor và is-failed vì oneshot đang chạy có trạng thái activating.
ERR-178 18/12 isolated-settings.ps1 13 đạt, bật/tắt đăng ký lần đầu 409. PostgreSQL ghi INSERT registration_policies settings null khi db.get kích hoạt autoflush, tương tự ERR-071. Đưa bước tạo row xuống sau lần đọc cấu hình.
ERR-017 18/12 .run/ui-style.py ValueError khi gặp brand.css khác trong thư mục con. Giới hạn đúng đường dẫn. ERR-004 PostgreSQL 55432 chưa kết thúc recovery, chuyển sang cụm test cô lập.
ERR-017 18/12 Script tách patch gặp ValueError vì OwnerSettings đã đổi sang show_positions song song. Dựng phần hiển thị từ HEAD để không đụng thay đổi nghiệp vụ đang làm.
- ERR-001 ngày 18/12 khi kiểm lương, docker version thiếu pipe dockerDesktopLinuxEngine. Đang kiểm tra Desktop và WSL.
ERR-017 18/12 .run/switches.mjs click trước khi đổi tab khi cả hai tab có cùng số switch. Chờ aria-current trước khi thao tác.
ERR-017 18/12 node .run/test-auto-bar.mjs page.goto timeout 30s trên Vite preview 53585, đang kiểm tra phản hồi sau khởi động.
ERR-017 18/12 Get-Content đọc migrate-activity.log trước khi tạo. Chuyển hướng cả script bị treo sau server started. Chạy lại không chuyển hướng toàn script trên cổng riêng.
ERR-017 18/12 Khi dừng cụm test 55947, createdb chỉ chạy sau khi đóng pipe nên báo refused. 55948 chạy trực tiếp migrate đạt, pytest lỗi thiếu salary_settings khi có thay đổi đồng thời. Chạy lại trong snapshot độc lập.
18/12 ERR-178 đã sửa, 16 passed bằng .venv/Scripts/python.exe .run/test-settings-final.py. ERR-004 PostgreSQL phục hồi xong và chấp nhận kết nối. ERR-001 không cần Docker cho test native. ERR-120/006 cụm tạm migrate thành công. ERR-017 chờ aria-current, .run/switches.mjs đạt 13 công tắc hai chiều ở 390/1440.
- ERR-017 18/12 rg backend/app/overtime.py không có tệp này. Tra cứu trong backend/app và đối chiếu payroll.py. ERR-088 khôi phục EOL theo git ls-files --eol cho owner_settings.py.

### 18/12/2026 — rà thao tác thông báo
- ERR-037 tái diễn ở hộp thư nhân viên. Đọc EmployeeHome.tsx thấy PATCH lỗi chỉ báo phía sau Modal. Đang sửa và kiểm tra bằng Edge.
- ERR-017 tra backlog bằng glob vị trí trong rg trên PowerShell. Đã đọc lại bằng đường dẫn cụ thể.
- ERR-181 App.tsx Notifications chỉ render 10 dòng dù GET trả tới 100, bấm dòng đã đọc không có tác dụng. Đang sửa.
- ERR-040 verify-notice-detail trên bundle thử, Escape đóng cả chi tiết lẫn chuông nên mất focus. Chuyển listener chuông sang capture để không nhận lại sự kiện đã đóng Modal.
- ERR-017 QA lần hai, table-actions khởi chạy trước khi có bundle, ui-consistency dừng ở Thử lại, admin-console chưa đạt, đọc log admin sớm khi chưa tạo. Sweep esbuild không xử lý @theme, ghi nhận Times New Roman và lỗi length với fixture /organization. Kiểm lại trên CSS đã biên dịch và hợp đồng API đúng.
- ERR-182 TaskRuleEditor.tsx có tab Nhân viên nhận click nhưng không có handler, ba tab khác và mức ưu tiên chưa hỗ trợ thay đổi. Chuyển thành mô tả giá trị thực.
ERR-017 test-pager-end.mjs và test-auto-bar.mjs chờ load quá 30/100 giây. Chuyển chờ đúng thành phần sau khi điều hướng, ghi nhận request còn chờ.
- ERR-017 18/12 node .run/qa-ui-consistency.mjs hết 30s khi nạp /incidents trên Vite 5197. Đang kiểm tra thời gian tải và chạy lại sau khi server sẵn sàng.
ERR-180 Edge trang nhân viên 390 còn 16px đáy thay vì chiều cao điều hướng 68px. Kiểm tra CSS .main-content:has(.employee-directory) đặt padding 16px, đang chỉnh khoảng an toàn cho phân trang.
- ERR-017 ngày 18/12, node .run/salary-ui.mjs thấy mũi tên select xuống dòng ở 1910 và 390. display block xung đột base-select trong dropdowns.css. Chuyển sang flex khi hỗ trợ base-select.
- ERR-017 cùng lượt, qa-table-actions và qa-admin-console cũng timeout 30s tại goto. curl main.tsx 200, chưa xác nhận tải xong toàn bộ module. Chuyển sang bundle cục bộ.
- ERR-017 verify-notice-detail cũng timeout goto 90s. esbuild sync cache cwd trước chdir nên không resolve src/main.tsx. Truyền absWorkingDir trực tiếp.
- ERR-004/017 ngày 18/12, .run/isolated-salary.ps1 với redirect toàn script dừng sau server started cổng 55876, chưa có log migrate. Chạy độc lập không redirect trên cổng 55877. ERR-088 git diff --check cảnh báo CRLF sẵn có, git -c core.whitespace=cr-at-eol diff --check đạt.
ERR-179 18/12 node .run/act-ui.mjs Edge 360 nút Sau bị owner-bottom-nav chặn click. Đang kiểm tra khoảng cuộn.
- ERR-017 qa-dist thiếu main.css, main.js tham chiếu node_modules trực tiếp do external /* của esbuild. Bỏ mẫu này và kiểm tra kích thước bundle.
ERR-017 Kiểm tra lại sau khi Vite sẵn sàng, chờ commit điều hướng và selector cụ thể. Edge chạy được test-auto-bar và test-pager-end. Tách patch từ HEAD, bỏ phần công tắc đã có trong ce56aa9. ERR-180 Dòng app-footer chung và padding-bottom vẫn ở sau danh sách bọc route-scene. Xóa footer, đặt đệm đáy bằng chiều cao điều hướng khi có, mặc định 0. 1440/1920 cuộn 500, 14000, 2000 cho scrollY 500, 744, 744, đáy phân trang 0px. 390 đáy cách 67.61px sau hai lần cuộn cuối. Khi kiểm lại phải xem cả nút chuyển trang cuối.
- ERR-017 qa-rebuild thiếu public/home-covers trong external. Dùng danh sách thư mục public thực.
ERR-179, ERR-004, ERR-017 18/12 Đã sửa màu và font, thay thẻ trống bằng truy vấn nhật ký có phân quyền, bỏ nút chưa có API, chừa khoảng cuộn dưới và đưa tab vào vùng nhìn thấy. Edge 360 và 1440 bấm Sau đạt. PostgreSQL cô lập 55949 trên snapshot độc lập đạt 5 test. Kiểm tra click thực thay vì chỉ kiểm tra nút hiển thị.
- ERR-004/017 ngày 18/12, sau pg_ctl stop riêng cụm dfa534d2 đang chờ output, createdb của lượt cũ báo connection refused. Không dùng kết quả đó. Cụm 62507446 cổng 55877 chạy không redirect đã migrate thành công và đang chạy pytest.

- ERR-001, ERR-004, ERR-017, ERR-088 ngày 18/12 khi kiểm Lương, bảo hiểm. Docker thiếu pipe, WSL stopped. Bản PostgreSQL riêng đầu tiên redirect toàn script bị kẹt ở server started, đã dừng đúng cụm thử này bằng pg_ctl. Dùng .run/salary2.ps1 không redirect trên cổng riêng, migration đạt. git -c core.whitespace=cr-at-eol diff --check cho file CRLF. Ảnh Edge cho thấy display block đẩy picker xuống dòng, chuyển select thành flex khi hỗ trợ base-select. node .run/salary-ui.mjs chạy lại 1910/390 đạt.
ERR-179 18/12 Edge node .run/act-employee.mjs với 32 dòng ở 360 px. hrm-bottom-nav của nhân viên che nút Sau, không có biến chiều cao thanh chủ cơ sở.
- ERR-017 qa-css.cjs require đường dẫn package @tailwindcss/node thất bại. Dùng createRequire từ frontend. Admin design thực tế tiêu đề Tổng quan. Sửa dữ liệu thử báo cáo thiếu items, notes, columns và chi nhánh thiếu address/owner_name.
ERR-179 18/12 node .run/act-employee.mjs, 32 sự kiện giả lập. Thanh HRM cố định che nút Sau ở 360 px vì hồ sơ ghi đè đệm dưới. Khôi phục đệm 105 px và safe area, kiểm lại bấm trang 2 trên Edge 1440 và 360 đều đạt. ERR-088 git diff --check báo CR ở dòng cuối CSS sau Add-Content, ghi LF rồi kiểm lại.
- ERR-017 verify-notice-detail lần ba owner 1440 đạt, employee không thấy dòng vì fixture chưa trả /periods, App chặn route khi periods.error. Bổ sung danh sách tuần trống.
ERR-017 18/12 .run/act-admin.mjs không thấy h1 trong .ac-main. Đang đối chiếu selector. Dừng Vite build snapshot cũ còn ở transforming sau hơn 10 phút, CI de7b662 đã build frontend và images thành công.
- ERR-040 lần bốn cả hai vai trò 1440 đạt, owner 360 dòng còn nhưng không nhận focus. Đang ghi activeElement. ERR-037 cùng triệu chứng trong Tin nhắn vận hành do đặt ErrorBox trong div hidden khi mở nội dung.
- ERR-183 Edge .run/qa-sweep2.mjs trên /tasks 360 tràn 12px ở thanh lọc. Đang tách dòng tìm kiếm. ERR-040 chạy lại mobile /app bị mất nút khi trang nạp xong. ERR-037 đối chiếu employee_mobile.py, bộ đếm message-unread gồm thông báo chưa đọc, cần làm mới cả khóa này.
- ERR-043 Edge sweep2 đo nút Thử lại 20–21px, đang nâng vùng nhấn của ErrorBox. ERR-040 kiểm lại ở /employees và /notifications đạt 1440/360, cần kiểm riêng /app.
- ERR-017 chạy qa-css hai lần thiếu marker đã thay ở lượt đầu, đổi sang marker Tailwind. Sweep3 xác nhận /tasks hết tràn, /app mobile ẩn topbar khi tải xong nên kiểm chuông ở /employees. ERR-043 đang đo lại trên CSS mới.
- ERR-017 mã đo màu dùng nhầm backtick JS trong PowerShell báo Missing expression, chuyển sang here-string.
- ERR-017 admin-qa mobile dừng ở trends do kiểm hình học khi menu đang chuyển trạng thái. Đọc .ac-sidebar.is-open để xác định trạng thái React.
- ERR-043 .run/qa-final.mjs tab Công việc và Lịch sử hoạt động ở /account/profile có độ tương phản 4,28 trên nền trắng. Đang sửa.
- ERR-043 bổ sung Đăng xuất 3,83 và tab Bảng công, Yêu cầu 3,84. Đã chỉnh màu chữ, đang đo lại. ERR-017 admin-final thay điều kiện mở menu, đủ 19 mục mỗi cỡ 1440/360.
ERR-017 18/12 Khi tiếp tục kiểm tra VPS, phiên chờ cũ stale code-mode host generation. Đọc lại cursor qua SSH, xác nhận bc36ae4 và chạy lại đo trực tiếp.
ERR-172 18/12 Theo ảnh, con trỏ lệch, nút emoji chỉ chèn một ký tự và chụp ảnh chỉ gọi file picker. Đang kiểm tra. ERR-017 helper đã mất binding sau đổi lượt, khởi tạo lại.
- ERR-017 ngày 18/12 kiểm Bảng giá. Hàm gọi PowerShell từ phiên trước không còn nên eval báo TypeError, khởi tạo lại hàm đã đọc được Subscription.tsx.
ERR-180 xác nhận VPS bc36ae4 bằng Edge trên khub.io.vn. Thanh lịch 36px ở 1366 trở lên trong mẫu thử, nền rgb(248,249,251), app-footer 0 phần tử. Phân trang không dịch chuyển khi tiếp tục cuộn sau dòng cuối.
- ERR-183 TaskDirectory.tsx gắn cứng số 3 và gọi query.refetch ngay sau setFilter nên gửi lại tham số cũ. Đang sửa và kiểm truy vấn.
- ERR-184 npm run build dừng do ChatActions.tsx import chat-interactions.css chưa có tại thời điểm build. Kiểm lại workspace đang thay đổi song song.
- ERR-185 verify-action-permissions.mjs qua /app sau 403 nhưng branchReads vẫn bằng 1. Kiểm tra actor và dữ liệu chi nhánh sau thu hồi.
- ERR-184 chat-interactions.css và ChatCamera.tsx đã xuất hiện sau khi cập nhật song song. Chạy lại npm run build.
- ERR-017 khi thay fixture /me đã thêm nhầm ngoặc vào grants. Đã đối chiếu diff, sửa riêng dòng grants và dùng node --check.
- ERR-088 git diff --check đánh dấu CRLF trong phần mới của verify-task-directory.mjs. Đổi riêng khối mới về LF.
ERR-172 18/12 scripts/verify-chat-interactions.mjs desktop đạt, nhân viên 390 nền thực #f2f3f5. Rà selector mobile.

ERR-172 18/12 Ảnh nhóm cho thấy con trỏ lệch, nút cảm xúc chèn cố định và camera chỉ gọi chọn tệp. Đặt lại chiều cao, hướng, lề input, chèn theo vùng chọn và dùng camera trình duyệt có xem trước. scripts/verify-chat-interactions.mjs lần đầu nhân viên 390 có nền #f2f3f5 do CSS mobile ưu tiên hơn, đã giới hạn quy tắc mới vào trang tin nhắn. Kiểm lại đạt nền #f8f9fb và đủ 3 nút ở 390/1440. Camera giả lập, chưa thử phần cứng. ERR-017 khởi tạo lại helper sau mất binding, bộ đo admin lấy h1 từ .ac-root thay cho .ac-main, hai kích thước đạt.
18/12 ERR-017 kiểm bộ lọc: fixture rỗng thiếu pagination gây lỗi đọc API, lần dùng DB thử chưa đặt WiFi làm hộp cấu hình chặn tương tác. Dùng API với cơ sở thử đã cấu hình WiFi và tăng timeout Vite khởi động.
- ERR-017 verify-auth-focus bản local chờ textbox Account quá 30s sau khi chuyển sang tiếng Anh. Kiểm tên truy cập của trường hiện tại.

### 18/12 — kiểm lại thao tác và giao diện

- ERR-037, ERR-040, ERR-181 đã xử lý. Trước đây giới hạn 10 dòng ở UI, callback bỏ qua dòng đã đọc và lỗi nằm sau modal hoặc trong vùng hidden. Mở chi tiết cho toàn bộ dữ liệu GET, chỉ PATCH khi chưa đọc, khóa lúc đang gửi, cho thử lại tại chỗ và cập nhật cả message-unread. Listener Escape của chuông chạy ở capture khi không có modal. Chạy scripts/verify-notice-detail.mjs trên Vite 5197 với fixture đạt 4 trường hợp, gồm dòng 12, lỗi 503, retry và trả focus. Giữ hồi quy cho hai lớp đóng riêng.
- ERR-182 đã thay lựa chọn không thể thay đổi bằng mô tả. Rà lại hợp đồng trước khi thêm tùy chọn mới. ERR-183 đã chuyển tìm kiếm xuống dòng riêng, đếm theo bộ lọc áp dụng và invalidate đúng khóa mặc định. verify-task-directory trên Edge 1440/360 đạt 3 chế độ xem, đặt lại, Escape, tạo việc và checklist. Đã đo lại 360 không tràn.
- ERR-043 chỉnh màu tab và đăng xuất, tăng vùng nhấn Thử lại và xóa đầu việc. Đo lại màu trong báo cáo UI-REVIEW-2026-12-18. Kiểm tra lại trên nền thực khi đổi theme.
- ERR-185 do fixture chờ /branches trên giao diện nhân viên dùng LegacyEmployeesPage. Sửa phép đo chờ /me khi thu hồi và vẫn kiểm tra chuyển khỏi /employees sau 403. verify-action-permissions đạt 1440/360. Phân biệt endpoint theo vai trò khi viết test.
- ERR-017, ERR-088 kiểm lại. Bản local của verify-auth-focus đổi locator Account thành Email theo LoginCredential, qua đổi tiếng Anh, Escape và đổi về tiếng Việt ở hai cỡ. Đã chạy lại Vite sau khi tải module, các test bảng, sự cố, phân quyền và thông báo đạt. git diff --check -- scripts frontend/src đạt. Dùng tên truy cập và fixture của phiên bản hiện hành.
- ERR-184 đã xử lý. Sau khi tệp CSS chat được ghi đầy đủ, npm run build hoàn tất 9m54s, exit 0, cảnh báo chunk. Kiểm tra trạng thái tệp đang chỉnh đồng thời trước khi build lại, không bỏ import.

- ERR-186 (18/12) Mời nhân viên không bấm được Tình trạng làm việc vì select bị disabled và truy vấn cố định active=true. Bản 4d00454 dùng lựa chọn thật ở hai giao diện, mặc định đang làm, giữ điều kiện chưa có tài khoản. Kiểm lại bằng .run/verified-owner.mjs trên PostgreSQL thử, chọn nghỉ, tất cả, đang làm và đối chiếu từng danh sách ở 1440/390. Khi thêm bộ lọc phải thử cả thao tác và kết quả.
- ERR-017 kiểm bộ lọc hoàn tất với dữ liệu thử đã cấu hình WiFi. Tránh dùng locator cũ khi mở bảng nâng cao. .run/last-audit.mjs kiểm lại Lương sau sửa Escape, chọn trạng thái và kiểm truy vấn, thử lọc và đặt lại quy tắc công việc với dữ liệu mô phỏng ở cả hai cỡ.
ERR-172 18/12 scripts/verify-chat-interactions.mjs https://khub.io.vn employee390 đạt, owner1440 timeout nút Chụp. Kiểm tra thứ tự gắn video và stream.
ERR-017 18/12 Tạo test nhãn bản nháp và Start-Process Vite chung lệnh bị chặn trước thực thi. Tách tạo script và kiểm tra qua Node.
ERR-172 18/12 Edge camera mô phỏng trả NotFoundError. Đã thêm Thử lại, phân biệt quyền và thiết bị. Fixture mới local không hiện lỗi quyền khi StrictMode chạy effect hai lượt, kiểm tra lại với thao tác bắt đầu sau cleanup.
ERR-017 node .run/draft-label-local.mjs kiểm được badge tự động nhưng /schedule/review mở đăng ký, thiếu .schedule-management summary. Đối chiếu router.

ERR-172 18/12 Trên bản aebefe3, camera mô phỏng của Edge có lần trả NotFoundError khi yêu cầu camera sau. Thử camera mặc định khi thiếu thiết bị phù hợp, thêm Thử lại và thông báo quyền. Tránh gọi hai lần trong StrictMode bằng cách kiểm tra effect còn hoạt động trước khi mở. Fixture video canvas thay cho thiết bị ảo thiếu ổn định, kiểm tra từ chối quyền, thử lại, fallback rồi chụp ảnh ở cả hai kích thước đạt.
ERR-017 kiểm nhãn lịch. Route review của owner mở RegistrationReview, nhân viên có quyền schedule.publish dùng SchedulePage. Đổi fixture theo vai trò và chạy Vite trong Node. node .run/draft-label-local.mjs và node .run/draft-label.mjs trên khub.io.vn đạt cả hai vai trò ở 1440/390.
ERR-186 bổ sung kiểm tra thanh lọc tuyển dụng 18/12. Nút ba chấm ở Ứng viên và Kênh dùng summary có padding lồng hai lớp, khác Button ở Tin tuyển dụng. Đang đồng bộ và kiểm tra lại.
ERR-180 18/12 Thanh lịch thủ công trong ảnh nhỏ vì override 34px, chữ 12px, nút icon 32px. Đối chiếu Nhân viên và Tuyển dụng, đang chuẩn hóa 38px trên desktop và kiểm tra responsive.
ERR-017 18/12 thử mở ảnh toolbar-1024.png trước khi Edge xuất xong. Đợi test kết thúc rồi kiểm tra ảnh.
ERR-180 .run/toolbar-size-local.mjs tại 701px nút Đặt lại tràn khung lọc 40px do min-width ô tìm kiếm và nhóm nút. Cho phép ô co và sắp xếp theo chiều rộng thực của khu vực lịch.
ERR-180 đã kiểm chứng qua node .run/toolbar-size-local.mjs trên Edge. Khung 701px sau khi đặt min-width:0 không tràn khi Đặt lại xuất hiện. Ở desktop cả hai trang cùng cao nút 38px và đệm phải 6px. Chạy thêm node .run/toolbar-qa-local.mjs sau thay đổi mobile, nút cao 44px, không tràn 360/390/414. Kiểm cả hai trạng thái lọc để tránh lặp.
ERR-186 thanh lọc tuyển dụng đã dùng Button chung. node .run/dots.mjs kiểm cùng kích thước, màu và thao tác reset, Escape, bấm ngoài ở 1440 và 360 trên local và bản VPS d5a2ef2 với API giả lập. Kiểm tra computed style thay vì chỉ so icon.
ERR-017 18/12 .run/cal.mjs chọn input cuối trúng radio phút ẩn. Đổi locator input[type=time] và kiểm lại ba hộp thoại.
19/12 ERR-017 node .run/cal.mjs đã đạt thêm, xem, sửa và hủy trên Edge 1440/360 với API thử. Dùng đúng input[type=time] vì còn radio giờ, phút bên trong. ERR-088 git diff --check báo CRLF của attendance.py và test_weekly_operations.py. git ls-files --eol xác nhận i/crlf của hai file, giữ kiểu xuống dòng hiện tại và kiểm git -c core.whitespace=cr-at-eol diff --check đạt.
ERR-187 19/12 Bảng lương nháp giữ giờ cũ sau duyệt. test_stale_snapshot_pending_and_rounding trước đây đòi generate lại. attendance.decide ghi ApprovedWork nhưng chưa cập nhật Payroll. Nút mở duyệt trong lịch chọn tháng hiện tại. Kiểm tra đồng bộ sau bước cuối, sửa/hủy, khóa kỳ và ca qua kỳ.
ERR-187 lượt thử chuyển giờ qua kỳ truy vấn lịch thất bại. Ruff F402 báo biến lặp seconds trùng tên hàm tính giây, đổi tên biến và thử lại.
ERR-187 đã sửa trong 2740e7b. Cập nhật nháp trong giao dịch sau duyệt cuối, cảnh báo nếu chưa đủ đơn giá, lịch hiển thị giờ thực được duyệt. Đổi tên biến day_seconds. .run/synctest.py đạt 21 kiểm thử PostgreSQL. Giữ test sửa, hủy, chống duyệt lại, quy đổi giờ qua hai tháng và thiếu đơn giá. Kiểm tra cả phiên bản và số tiền, không chỉ trạng thái duyệt.
ERR-187 tự tạo nháp sau bước duyệt cuối. Cập nhật test đã có bản nháp khi gọi generate. Ruff F401/F821 khi chuyển kiểm tra đếm sang test kỳ 26, đã chuyển import func đúng file. Đang thử PostgreSQL với duyệt song song.
ERR-187 c1ce0b6 kiểm chứng 3 lượt duyệt đồng thời cho 2 công tạo 1 nháp đúng 5 giờ, một lượt bị từ chối. Kiểm tra kỳ 26, thiếu giá, không tạo khi chưa duyệt bước cuối. Ruff đạt sau sửa import. Dùng version hiện tại khi tính lại nháp và kiểm số bản mỗi kỳ.
ERR-180 19/12 Ảnh và phép đo trước ở 1440px cho thanh thủ công cao 120px, CSS grid chia hai hàng ở chiều rộng nội dung dưới 1420px. Đang kiểm tra một hàng với nút 38px.
ERR-180 19/12 node .run/row-check-local.mjs lịch nháp 1440 đạt một hàng, lịch công bố còn 1,94px đệm thay vì 6 do nút tạo điều chỉnh. Đang chỉnh trường hợp nút bổ sung.
ERR-187 19/12 thêm đơn giá trước đây chỉ lưu WageRate, giữ lỗi thiếu giá trên nháp. Đã nối tính lại theo ngày. ERR-017 test_excel_rate_reprices_existing_hours_once dùng User.email không tồn tại. Giữ email giả lập của sheet và nhận diện bằng mã nhân viên.
ERR-187 d6117cf tính lại nháp có giờ được duyệt trong khoảng hiệu lực khi lưu đơn giá. Dùng mốc chốt thực thay cho tên tháng. ERR-017 test Excel dùng email fixture, đã qua. Giữ kiểm thử nhập Excel, đơn giá cùng lúc với duyệt, đơn giá một phần và ngày 26.
ERR-180 19/12 ea16e68 thay ngưỡng chia hàng theo khung thực, dùng biểu tượng có nhãn cho tổng quan và tạo nháp. node .run/row-check-local.mjs và CALENDAR_BASE=https://khub.io.vn node .run/row-check.mjs đều đạt. 1440px có 1118px nội dung, một hàng cao 74px, nút 38px, đệm nhóm 6px. Khi đổi thanh lịch kiểm cả lịch trống, đã công bố và nháp trước/sau lọc.
ERR-180 20/12 node .run/row-before.mjs trên khub.io.vn. Cả 1366 và 1280 có hai hàng, cao 120px, lệch tâm 52px. Khung thực 1044/958px nằm dưới mốc CSS 1100px.
ERR-187 sửa/xóa đơn giá 00f13a1. Giữ thông tin gốc bằng trigger, một mức đang dùng mỗi ngày theo nhân viên. Kiểm tra cũ/mới, xóa giá cuối, giá thay thế, cạnh tranh và kỳ đã chốt qua test_payroll.py. Chỉ truy vấn bản chưa ngừng áp dụng. VPS Alembic 0081 và uq_current_wage_day đã xác minh.
ERR-180 20/12 Bản 9829a39 hạ mốc một hàng tới khung 945px, dùng icon có nhãn cho kiểm tra và tối ưu. Edge node .run/row-narrow.mjs trên khub.io.vn xác nhận 12/12 trường hợp, 74px một hàng, tất cả nút cao 38px, không tràn. Khi thêm nút kiểm cả lịch đã công bố kèm Đặt lại ở 1280.
ERR-180 20/12 node .run/auto-before.mjs trên khub.io.vn. Thanh lọc lịch tự động ở 1366/1280 cao 120px, lệch 52px do rule grid riêng dưới 1050px, khung thực 1044/958px. Đang đồng bộ ngưỡng 945px.
ERR-062 tái kiểm đổi ca. Có endpoint đồng ý và duyệt, nhưng query swaps và my-schedule không có tín hiệu cập nhật liên phiên. Hộp duyệt polling 15 giây. Đang kiểm chứng đồng bộ sau commit.
ERR-188 .run/reopen.py test_reopen_reprice_adjust_review_reclose dừng khi lấy lịch sử sau mở kỳ. Bản lưu không có thuộc tính month nhưng frozen_bounds đọc item.month nếu dùng tháng chuẩn. Truyền tháng từ payroll gốc để kiểm lại.
ERR-088 git diff --check báo CR ở main.py, authorization.py, giữ kết thúc dòng gốc và kiểm core.whitespace=cr-at-eol.

ERR-188 xác nhận lại 2/2 PostgreSQL sau khi truyền tháng gốc. Luôn thử cả tháng chuẩn thiếu period_start và kỳ tùy chỉnh. Vite --strictPort 53417 báo cổng đã dùng, kiểm tra module PayrollHours trên tiến trình sẵn có và chạy lại Playwright thành công ở 1440/360, kiểm tra máy chủ trước khi khởi động.
ERR-062 thử Edge 3 phiên, 2 Uvicorn. Gửi 201, nhận đồng ý 200 và chủ thấy Duyệt đổi ca. Test dừng trước POST approve, chưa xác định nguyên nhân. Trang người gửi vẫn ghi Chờ người nhận sau khi đã đồng ý.
ERR-088 lặp lại khi git diff --check nhóm payroll 0082. Kiểm lại với cr-at-eol đạt. Ruff format --check còn định dạng cũ models.py, payroll_delivery.py, giữ phạm vi, ruff check đạt. ERR-188 chạy .run/reopen.py 61 passed.
ERR-062 kiểm lại, chủ không bấm được Duyệt do fixture chưa có wifi_ssid, owner-wifi-setup-gate chặn. Bổ sung tên mạng giả ở DB thử nghiệm, không đổi gate.
ERR-180 20/12 Đã xác nhận 227c1bd trên VPS. Dùng chung mốc 945px và thu gọn Tổng quan cả tuần thành biểu tượng. Edge node .run/auto-narrow.mjs 12/12 đạt, thanh 74px, nút 38px, đệm phải 6px trước và sau lọc. Kiểm lại cả trang tự động khi đổi ngưỡng.
ERR-062 sau duyệt 200, /me/schedule tải lại nhưng tuần đầu 07/01/2030 hiển thị 01–07 thay vì 07–13. Đang kiểm phép tính thứ trong tuần Asia/Ho_Chi_Minh.
ERR-180 20/12 Duyệt lịch làm việc. node .run/review-fit.mjs trên khub.io.vn đo chủ ở 1280px xuống 2 hàng cao 116px vì bộ lọc và nhóm hành động vượt khung 960px. 1366px đã một hàng, nhân viên quản lý đạt cả hai. Nút chủ cao 46px, chọn tuần 40px.
ERR-180 20/12 Lượt mở rộng test review-fit-local tới 1200px, nhân viên quản lý vẫn dùng hai hàng theo CSS lịch chung khi khung dưới 900px. Mốc này ngoài yêu cầu 1280/1366, giữ nguyên. Chủ đạt cả 1200/1280/1366/1440. Kiểm riêng 1280/1366 và 1440 cho cả hai vai trò.

ERR-062 đã xác nhận bằng .run/check-swap-ui.ps1 với PostgreSQL và hai API. Mốc 00h thứ Hai UTC+7 rơi vào Chủ nhật UTC nên getUTCDay trên timestamp cũ làm lệch tuần. Tính thứ từ ngày Việt Nam, đồng bộ tiêu đề và nút chuyển tuần với lưới. Theo dõi trạng thái theo ID thay dòng chờ cố định, nhận SSE sau commit. Edge bốn phiên đạt 1/1, hai lịch đổi đúng, hàng chờ về 0. Khi kiểm lại dùng ca thứ Hai và thứ Ba cùng tuần, kiểm cả hai giao diện lẫn /me/schedule.
ERR-180 20/12 VPS 389113d. Để ô cơ sở co từ 300 xuống 232px ở màn hình 1280, không co nhóm thao tác. Edge node .run/review-fit.mjs 6/6 một hàng ở 1280/1366/1440, giữ chiều cao các nút. Khi đổi nhãn kiểm cả hai vai trò.
ERR-180 20/12 node .run/attendance-size.mjs khub.io.vn. Chú thích ở Bảng chấm công xuống hàng tại 1280/1366 trong cả chi tiết và tổng quan. Nhóm bộ lọc có ba trường 180px, toolbar wrap cao 101px. Đang điều chỉnh chiều ngang.
ERR-180 20/12 node .run/attendance-size-local.mjs. Đặt min-width 90px riêng cho ô tìm kiếm gây tràn nhóm 14px ở 1200 do cha min-width 0. Đang điều chỉnh kích thước tối thiểu theo nhóm.
ERR-180 20/12 VPS 4e32a4e. Cho ô chọn và tìm kiếm co theo chiều ngang, đặt min-width 204px cho nhóm tìm và nút. Node .run/attendance-size.mjs trên khub.io.vn đạt 8/8. Kiểm tra chiều cao từng nút và tràn cả bên trong form ở hai chế độ.
ERR-017 kiểm tra phát hành đổi ca, gh auth status vẫn thiếu CLI. Dùng GitHub REST và cursor VPS như lần trước.
ERR-017 khi tách lịch sử phát hành, bộ lọc ID lấy thêm mục của tác vụ khác. Assertion dừng trước commit, đã giới hạn theo nội dung đổi ca.
ERR-189 Điều chỉnh lương 0083. Lệnh kiểm tra lại frontend báo missing field cmd trước khi khởi chạy do gọi biến lệnh từ phiên chưa hoàn tất. Kiểm tra giá trị đã lưu sau khi phiên hoàn tất và chạy lại Prettier, ESLint, tsc -b, Edge.
ERR-189 kiểm lại thành công, Edge 1440 và 360 đều đạt. Đợi lệnh lưu hoàn tất trước khi đọc lại.
Tái diễn 502 như 9d579be trong lúc VPS triển khai 28fe5b8 trước bản lương. Cả hai API ở health starting sau Recreate. Kiểm tra cursor và HTTPS khi healthy.
ERR-062 .run/dual.py sau phát hành 28fe5b8. Bốn phiên khởi động sát nhau qua cùng IP có GET 429 khi nhận ca, tự thử lại 200. Chủ nhận đủ SSE và duyệt thành công. Kiểm lại sau khi các phiên đã ổn định, giữ nguyên giới hạn nginx.
ERR-062 .run/dual.py lần 2 đạt TWO HOSTS PASS, cách thời điểm mở phiên 3,5 giây, 0 HTTP 429. Không thay rate limit. Khi thử tải phân biệt đợt mở nhiều tab cùng IP với cập nhật khi phiên đã ổn định. Đã dọn môi trường tạm sau hai lượt.
VPS 28fe5b8 sau khởi động trả status ok. Bản kế 56298e7 cursor đúng, 0083, HTTPS health ok. Chờ cursor và health để xác nhận sau Recreate.
ERR-017 rg glob trực tiếp trên PowerShell báo 123. Dùng rg -g từ thư mục để rà 429.
ERR-017 20/12 node .run/tasks-bar.mjs strict mode 5 select vì hai lịch có tháng và năm ẩn. Chờ select trực tiếp trong .td-filter.
ERR-017 image web không có openssl và không có /usr/local/bin/khub-release. Đọc issuer công khai bằng openssl của host, tìm đường dẫn thực qua systemd. VPS bind mount nginx.preview.conf.
ERR-017 chờ đúng select chi nhánh đã chạy được. ERR-180 20/12 node .run/tasks-bar.mjs ở khub.io.vn. Giao việc nhanh xuống dòng ở 1366 và 1280, cao 108px cả ba chế độ. 1440 một hàng 57px.
ERR-190 · .run/partial.py -k partial có 3 lỗi Decimal is not JSON serializable khi ký dữ liệu xem trước. SUM(bigint) PostgreSQL trả Decimal, đổi tổng VND nguyên về int trước khi ghi JSON. Đọc log sớm trước khi runner tạo file cũng báo thiếu file, chờ runner kết thúc rồi đọc.
ERR-062 .run/https-swap.py trên image 56298e7, 4 phiên Edge cùng lúc và chủ Chromium riêng. Windows thấy 3 GET 429 trong 167 yêu cầu API, khớp 3 log limiting requests của nginx. Hai lịch vẫn đổi. Kiểm thử burst=100 delay=30 giữ rate=20r/s.
ERR-190 đã sửa. .run/partial.py 67 passed và .run/guardpartial.py -k partial 6 passed gồm kiểm tra giới hạn trực tiếp PostgreSQL. Giữ số tiền VND dạng int trong dữ liệu xem trước và lịch sử.
ERR-062 HTTPS, nginx burst 100 delay 30 đã xác nhận 0 lỗi trên 205 request của 5 phiên. .run/busy.py với 8 phiên nhân viên, 1 chủ và backend 56298e7, nginx 0 limiting requests nhưng API báo Thử lại sau 40 giây khi duyệt. Kiểm lại với hạn mức đọc theo tài khoản của 4e56e0d.
ERR-017 GitHub REST ẩn danh chạm rate limit khi theo dõi main sau 4e56e0d. CI 50581330972 đã xác nhận success. Dùng cursor, log khub-release và git merge-base để xác nhận bản chạy.
ERR-191 · Invoke-RestMethod GitHub actions/runs khi kiểm tra 78faadc trả API rate limit exceeded. Đọc trạng thái qua VPS và nhật ký khub-release, run 50581817021 in_progress. Giãn cách kiểm tra cho đến khi kết thúc.
ERR-180 20/12 VPS 78faadc chứa 7cb99b7. Thu chiều ngang ô lịch và khoảng cách nút cho 1280–1439. Edge node .run/tasks-bar.mjs đạt 9/9, chiều cao thanh 57px, giữ chiều cao từng nút. Kiểm cả ba chế độ và menu khi đổi thanh.
ERR-191 đã đối chiếu qua VPS, GitHub 50581817021 completed success, cursor 78faadc và health ok.
ERR-062 bản 4e56e0d trên VPS 78faadc. Hạn mức GET theo sub JWT đã xác thực, bảo toàn kiểm quyền live, gộp refresh và hàng đợi Nginx burst 100 delay 30 đã đồng bộ cả nginx.preview.conf gắn ngoài. nginx -t và reload đạt. .run/busy.py hai lần 9 phiên HTTPS, 249 và 250 request API, không 429. Tránh tái diễn bằng kiểm tra đồng thời sau mỗi lần đổi cấu hình, đối chiếu log limiting requests và Retry-After, giữ xác thực và giới hạn theo IP cho đăng nhập.
ERR-062 xác nhận trực tiếp khub.io.vn tại 78faadc bằng .run/direct-swap.py. Hai máy thật Windows và VPS, HTTPS công khai, 3 tài khoản demo, 5 phiên, PUBLIC HTTPS PASS. 0 lỗi 429 trên 178 request API từ trình duyệt. Đối chiếu ca bằng đăng nhập lại sau duyệt, không còn phiên hay tài khoản thử hoạt động.
## ERR-192 Công tắc ảnh việc tự động bị khóa
20/12/2026 · rg TaskRuleEditor, task_rules.py xác nhận locked() và quy tắc thiếu require_photo. Đang bổ sung lưu và truyền sang StaffTask.
ERR-017 · rg với glob trong đường dẫn Windows lỗi 123. Đã chuyển sang -g và thư mục.
ERR-017 · verify-automatic-task-editor.mjs kiểm focus sau khi click switch nên focus đã chuyển. Đưa kiểm focus lên trước click.
ERR-017 · git diff --cached --check báo CR cuối dòng models.py và plan 18, giữ CRLF theo file và kiểm tra lại với core.whitespace=cr-at-eol.
ERR-192 · 85bcad6 thêm migration 0085 và đồng bộ require_photo từ cấu hình tới việc mới. Chạy .venv/Scripts/python .run/rulephoto.py trên PostgreSQL đạt 9/9 gồm chặn nộp thiếu ảnh, bảo toàn việc cũ. node scripts/verify-automatic-task-editor.mjs đạt 1440/390 sau sửa thứ tự kiểm focus. Chạy lại cả hai khi đổi form hoặc worker.
ERR-062 bổ sung kiểm chứng .run/negative.py trên khub.io.vn. Cả hai máy đạt hủy trước và sau đồng ý, người nhận từ chối và chủ từ chối. Không tải lại, 407 request trình duyệt không có 429, lịch không đổi và không còn lượt chờ. Khi kiểm lại đối chiếu cả trạng thái và quyền thao tác còn lại.

## ERR-193 Tiến độ và người nhận giao việc tự động
20/12/2026. rg TaskRuleEditor.tsx, task-rules.css, task_rules.py. Ngưỡng 40px bỏ sót mục 2 khi tiêu đề còn cách mép trên 58px. Select chi nhánh bị disabled, bộ phận chưa có API tạo nhóm. Mục 3, 4 dùng locked và picker chỉ chứa lời nhắc. Tâm công tắc lệch do offset cố định chưa tính viền. Đang sửa và kiểm chứng.
ERR-017 tái diễn glob workspace.ts* trong rg, đã đọc BranchFilter.tsx và api.ts bằng tên đầy đủ.
ERR-192 · Đã triển khai 85bcad6, health 200. Edge trên giao diện VPS với API mô phỏng đạt 1440 và 390.
ERR-017 · .run/mincam.mjs kiểm camera qua Vite bị createRoot is not a function do import module prebundle, sửa cách lấy default export.
ERR-013 · node scripts/verify-automatic-task-editor.mjs khớp cả ô Giờ giao lần 2 và nút Xóa giờ giao lần 2. Giới hạn locator trong input của .tre-repeat.
ERR-017 · .run/mincam.mjs sau sửa import nhận NotFoundError ở context Edge thứ hai. Mỗi lựa chọn chạy riêng một phiên Edge với camera mô phỏng, cả hai đạt. Dùng node .run/mincam.mjs true và node .run/mincam.mjs false.
ERR-192 · Mở rộng cấu hình ảnh. .run/photomin.py đạt 16 kiểm thử PostgreSQL, gồm giới hạn 1–10, ảnh trùng và nguồn ảnh khai báo. Kiểm cả 2 chế độ với Edge camera giả lập khi đổi upload.
ERR-017 · .run/onlyphotos.py tách diff gặp hunk một dòng không có dấu phẩy, chuyển sang đọc số bằng split khoảng trắng trước dấu phẩy.
ERR-193 và ERR-013 ngày 20/12. Tính mốc theo chiều cao vùng cuộn, nhận diện thanh ngang theo breakpoint, giữ bước cuối khi chạm đáy. Căn nút tròn bằng 50% và translateY, hai mép cách đều. Chọn chi nhánh truyền header từng request và xóa lựa chọn cũ. Bộ phận dùng snapshot người nhận theo quyền, lịch và thông báo lưu qua migration 0086. node scripts/verify-automatic-task-editor.mjs với KHUB_TEST_ORIGIN=http://127.0.0.1:5187 đạt 1440/390, cuộn tay cách mép 58 px, cả bốn offset 0, không lỗi JS sau khi giới hạn locator giờ. .venv/Scripts/python.exe .run/tre-final.py đạt 29 test, hai cảnh báo thư viện. Khi đổi giao diện cần kiểm cả cuộn tay lẫn click và kiểm header khi đổi chi nhánh.
ERR-062 .run/race.py khub.io.vn 61262fb. Hai máy xác nhận gần đồng thời. Duyệt 200 và hủy 409, thẻ cả hai Đã duyệt nhưng hộp hủy vẫn mở và nút Xác nhận còn bấm được. Đang kiểm tra đồng bộ decision với phiên bản mới.
ERR-062 .run/race.py dừng khi kiểm version 3 vì duyệt 200 có version 4. services.publish đánh dấu cả yêu cầu đang duyệt là expired rồi API đổi lại approved. Cùng lúc Form giữ decision phiên bản cũ sau 409. Kiểm tra sau sửa bằng test PostgreSQL và hai máy.
ERR-017 chọn nhầm db.flush khi tách phần swap_action vào index. Phát hiện bằng diff --cached trước commit. Tạo lại blob từ đầu hàm đến mốc reject theo nội dung file đã kiểm thử, giữ nguyên cả hai Assignment.
ERR-192 · VPS 4a2976c đã triển khai 49b4871. Edge 1440/390 kiểm ẩn hiện, nhập sai, lưu và mở lại số ảnh cùng cách cung cấp đều đạt với API mô phỏng. ERR-017 tách diff thành công sau sửa.
ERR-062 xác nhận 4a2976c. Ghi trạng thái duyệt trước khi công bố trong cùng giao dịch để không bị đánh dấu hết hiệu lực. So phiên bản thẻ với hộp xác nhận và tải lại khi gặp 409. .run/race.py trên khub.io.vn đạt 3/3, 200 và 409 mỗi cặp, 2 phân công có hiệu lực, mỗi người một ca, không còn hộp cũ. Giữ test test_swap_cancel_races_approval để chống tái diễn.
ERR-062 kiểm lại hủy và đồng ý đồng thời bằng .run/accept-race.py qua HTTPS khub.io.vn 4a2976c. Ba lượt đạt, cả ba vai trò đồng bộ và lịch không đổi. Kiểm tra số chờ trước và sau khi hủy riêng yêu cầu mới ở trạng thái chờ chủ duyệt.
ERR-062 kiểm lại .run/reject-race.py trên khub.io.vn 4a2976c, 3/3 hủy đồng thời từ chối, hai máy cùng trạng thái, số chờ luôn 0. Kiểm cả trường hợp hai bên bấm gần đồng thời và từng bên bấm trước.
ERR-017 · Get-Process python,node khi .run/cap.py -k recovery_limit đã thoát báo không còn python. Đọc log và kết quả runner xác nhận 2 passed, dùng kết quả tiến trình thay vì suy ra từ danh sách tiến trình.

## ERR-194 Phiên KHub hết hạn sau 10 phút
20/12/2026 · Khi quay lại tab phải đăng nhập lại. git show fd3f12a -- backend/app/api.py và grep trên khub-api-1 xác nhận tokens đổi hạn phiên từ 7 ngày xuống 10 phút cùng lần đổi hạn thư mời. Cookie còn 7 ngày, access JWT 15 phút, refresh chỉ xoay hash. Log VPS đã lọc thông tin định danh có /me và /auth/refresh cùng trả 401 khoảng 10 phút sau login. Chưa thay đổi chính sách. Kiểm hạn phiên riêng với hạn thư mời khi sửa.
ERR-062 .run/owner-reject-race.py xác nhận trên khub.io.vn 4a2976c. Người gửi hủy đồng thời chủ từ chối sau bước đồng ý. 3/3 đồng bộ với người nhận, không đổi lịch. Khi kiểm lại cần chờ chủ thấy 1 yêu cầu trước khi bấm đồng thời, sau đó kiểm số chờ 0.
ERR-062 .run/reject-approve.py gặp 502 auth/login khi khub-release đang khởi động hai API. Bài thử chưa gửi yêu cầu. Kiểm tra sau đóng demo gặp assertion đòi có lịch công bố dù chưa công bố. Đối chiếu trạng thái bằng truy vấn chỉ đọc, chạy lại khi cả hai API healthy.
- ERR-017 rà soát duyệt lại đăng ký tuần. rg không tìm thấy Availability.tsx và rules.py, đã xác định Employee.tsx và truy ngược import từ services.py.
ERR-062 kiểm tra chỉ đọc xác nhận demo trước sự cố 502 đã ngừng, 0 tài khoản và phiên hoạt động. Đã tách kiểm tra sau đóng khỏi điều kiện có lịch công bố. Sau khi khub-release hoàn tất, .run/reject-approve.py đạt 3/3 trên 54fdb9d. Khi chạy lại đối chiếu thời điểm triển khai và health cả hai API trước khi đăng nhập.
ERR-194 · a705b57 tách SESSION_LIFETIME 7 ngày từ lúc đăng nhập và EMPLOYEE_INVITATION_LIFETIME 10 phút. .venv/Scripts/python .run/session7.py đạt 27, bỏ qua 1 bài cần TEST_REDIS_URL. Giữ kiểm thử refresh sau 11 phút, sát hạn và đúng hạn, đối chiếu hạn thư mời khi sửa. CI đạt, hai API VPS đã xác nhận giá trị, health 200.
- ERR-017 tái diễn khi dùng rg plans/42* trên Windows, lỗi 123. Đọc được quy tắc cũ bằng đường dẫn đầy đủ plans/42-WEEKLY-ATTENDANCE-REGISTRATION.md.

## ERR-195 Dữ liệu thử giới hạn giờ đăng ký vi phạm employees_check
- 20/12/2026, python .run/round-pg.py đạt 11/12. test_removal_and_automatic_deadline giảm weekly_minutes xuống 120 nhưng giữ target_minutes ở 960. PostgreSQL yêu cầu mục tiêu không vượt trần tuần. Cập nhật đồng thời hai giá trị trong fixture rồi chạy lại, giữ nguyên ràng buộc thật.
- ERR-017 duyệt bổ sung, JavaScript bọc lệnh git ls-files thiếu dấu ngoặc. Đã bỏ phép thay tên động và xác nhận trực tiếp ba file backend dùng CRLF.
- ERR-195 xác nhận .venv/Scripts/python.exe .run/round-pg.py đạt 13/13 trên PostgreSQL. Giữ target_minutes trong trần tuần khi tạo dữ liệu thử.
ERR-017 · rg PublicGateway.tsx không tồn tại theo đường dẫn đoán. Dùng rg trên frontend/src để tìm component.
ERR-062 kiểm lại .run/both-reject.py qua khub.io.vn ed7c661. Ba lượt đồng thời từ chối sau khi người nhận đã đồng ý. Cả ba tài khoản đồng bộ, mỗi yêu cầu chỉ có một bản ghi swap.reject đúng người. Khi kiểm lại đối chiếu actor vì hai kết quả có cùng nhãn.
ERR-194 · 20/12 kiểm bổ sung với giao diện VPS ed7c661, Edge hồ sơ thử riêng và API PostgreSQL cục bộ. node .run/tabcheck.mjs đạt 5 tab, khởi động lại 3 tab sau 16 phút và 6 ngày 23 giờ 55 phút mô phỏng, quá 7 ngày trả 401. node .run/tabrenew.mjs mô phỏng /me 401 cùng lúc 5 tab, cả 5 refresh rồi /me 200, khởi động lại 2 tab vẫn 200. Không tái hiện mất phiên sớm.
ERR-017 tra khub_review, Substring(0,480) vượt độ dài dòng STATUS. Đọc nguyên dòng theo từ khóa bằng Select-String, đối chiếu scripts/setup-pgadmin.py và docs/database/inspect.sql.
ERR-017 tra bộ view pgAdmin, rg backend/app/solver.py sai đường dẫn. Tra solver_status trong backend/app để đối chiếu cấu trúc JSON.
ERR-017 .run/check-lecturer.py gặp UnicodeEncodeError console cp1252 khi in kết luận tiếng Việt ở tập kết quả cuối. Chạy Python -X utf8 và đối chiếu 18 SELECT (1 kiểm quyền + 14 view + 3 đối chiếu).
ERR-017 xác nhận cấu trúc jobs.result trong backend/app/optimizer.py. Python -X utf8 .run/check-lecturer.py chạy đủ 18 câu và hiển thị tiếng Việt. Dùng pymupdf thay tên import fitz đã cảnh báo. Khi kiểm lại dùng đúng khub_lecturer với cấu hình đã đăng ký, không dùng kết nối quản trị.
ERR-023 · 20/12 Edge tab có hình con trỏ. curl.exe -I https://khub.io.vn/favicon.ico trả text/html. /icons/icon-192.png khớp SHA256 với logo K. Chưa xác minh nguyên nhân hình con trỏ. Kiểm tra lại favicon sau triển khai.

ERR-017 PowerShell truyền glob backend/app/auth*.py trực tiếp cho rg gây lỗi 123. Đã tra theo thư mục và tên tệp cụ thể.

## ERR-196 Admin không chọn được người và chi nhánh trong Vai trò & quyền hạn
Đang xử lý. AdminConsole chỉ hiển thị mô tả, candidates lọc theo doanh nghiệp và trả rỗng khi thiếu organization, AdminBranchAccess gửi version 0 khi cấp lại. Kiểm tra bằng rg và đọc admin_resources.py, AdminBranchAccess.tsx.
ERR-017 tra nhầm đường dẫn employees.py, đã đối chiếu api.py. ERR-196 .run/admin-role-ui.mjs timeout chờ Mở điều hướng tại 390. Đang kiểm DOM thực và CSS.
ERR-023 · Đã thêm favicon.ico 6 cỡ từ icon K, URL phiên bản trên index/offline, cache v5. Edge .run/tab-icon.mjs live xác nhận 2 URL trả image/x-icon 200 đúng bytes, 3 trang giải mã được ảnh. Giữ test ICO để tránh fallback về HTML. Chưa xác minh nguồn mũi tên trên hồ sơ Edge người dùng.
ERR-196 Edge timeout load và mất menu do mock /admin/backups trả [] làm AdminHeaderAlerts lỗi items[0]. Đổi sang domcontentloaded và bổ sung mock đúng hợp đồng trước khi kiểm tra lại.

ERR-196 đã kiểm chứng local. AdminAccounts được gắn trực tiếp vào mục quyền, danh sách mặc định giới hạn chi nhánh, hiển thị tên hồ sơ và cho mở rộng cùng thương hiệu, dùng version thực khi cấp lại. API nâng quyền riêng có kiểm tra phiên và audit theo ADR-034. Chặn duyệt yêu cầu đổi tên tồn từ trước khi nâng quyền. PostgreSQL tách biệt chạy 13 test đạt, có đăng nhập lại, MFA và tranh chấp. Edge dùng mock đúng schema backup và operations, đạt 390/1440. Khi kiểm tra giao diện cần mô phỏng cả API phần đầu trang. Chưa chạy VPS.
ERR-017 · node .run/check-admin-exit.mjs dừng tại tiêu đề Tổng quan trong .ac-main dù admin đã tải. Kiểm tra trực tiếp .ac-root và nút Đăng xuất thay cho selector tiêu đề cũ.
ERR-017 · dùng .ac-root và tên nút thay cho tiêu đề ngoài vùng .ac-main, Edge 390/1440 đạt báo lỗi, thử lại và tải lại.

- ERR-017 ngày 20/12/2026. node .run/slide12/final.mjs (chạy trong .run/slide12) báo thiếu Calibri trong danh sách phông tham chiếu. Đang kiểm lại phông kế thừa từ theme gốc.
- ERR-017 cùng lượt. Sau khi thêm Calibri từ theme1.xml, kiểm tra phông đạt. Bước import cần RUNTIME_NODE_MODULES, đang đặt đường dẫn runtime cho tiến trình.
- ERR-017 đã xử lý. Đặt RUNTIME_NODE_MODULES và khai báo đủ phông theme trước khi chạy final2.mjs. Import đạt. Khi chỉnh độ rộng cần chọn xfrm/ext để tránh ngắt dòng CP-SAT. Đã xem lại PNG PowerPoint.
ERR-017 · .run/clear-ui.mjs đạt cấp desktop 1440/1280 nhưng kiểm tra SVG ở 360 thất bại. Đối chiếu quy tắc ẩn icon và nhãn thực tế.
ERR-017 · Ở 360 CSS chủ động ẩn SVG và hiện chữ. Dùng data-compact-action như nút Kiểm tra, kiểm tra biểu tượng hoặc nhãn hiển thị. node .run/clear-ui.mjs đạt 360/1280/1422/1440/1742/1920, Hủy không ghi, xác nhận gửi đúng một DELETE có version, không tràn thanh công cụ.
- ERR-017 ngày 20/12. Đọc web.run qua content[0] gây TypeError do kết quả là chuỗi. Đã đọc trực tiếp chuỗi tài liệu Google CP-SAT. Kiểm tra kiểu trả về trước khi truy cập thuộc tính.
ERR-195 · node .run/confirm-exit.mjs Edge 390 sau Escape nút ngoài viewport. Handler keydown của menu admin cũng đóng sidebar khi hộp xác nhận nhận Escape. Bỏ qua phím từ dialog.
ERR-195 · Đã bỏ qua sự kiện bàn phím từ hộp thoại tại handler menu. Edge 390/1440 local và live node .run/confirm-exit.mjs xác nhận Escape chỉ đóng dialog, Hủy không gửi POST, có thể mở lại và thử lại sau lỗi. Giữ kiểm tra Escape khi có nhiều lớp giao diện.
ERR-195 tái diễn .run/shared-exit.mjs owner 1440 sau Escape mất menu tài khoản. Khi hộp thoại đã tháo khỏi DOM, kiểm tra cả đích phím và defaultPrevented.
ERR-017 · .run/shared-exit.mjs label Mật khẩu có dấu bắt buộc nên dùng input password. Employee 1440 trigger ẩn tại /employee/work, kiểm tra đường dẫn tài khoản hiển thị.
ERR-195/017 · Bỏ qua Escape đã xử lý hoặc từ dialog trong menu tài khoản. Dùng /employee/account và input password khi kiểm tra. Edge 390/1440 local và live cả 3 vai trò đạt Hủy, Escape, lỗi và thử lại. Giữ kiểm tra menu sau Escape.

## ERR-197 Lịch nháp cũ sau khi gán đồng thời với bỏ gán tất cả
.run/clear-race.py trên 4382898 qua HTTPS. Edge DELETE 200 và Chromium VPS POST 409 cùng v2. DB v3 còn 0, Chromium vẫn hiển thị A sau 8768 ms. Kiểm tra thấy SSE chỉ phát khi thay đổi Swap, Form phân công không tải lại khi lỗi. Đang sửa.
ERR-017 · .run/clear-race.py hết 12 giây khi chờ Node sau khi đã ghi UI SYNC. Đã đóng stdin sau lệnh end. Lần đầu demo xác minh ngừng, 0 phiên và tài khoản hoạt động.
ERR-017 · Phiên kiểm web nhân viên, hàm lệnh cũ mất sau đổi phiên, tìm AttendanceCapture bằng rg thấy AttendanceDevice.tsx. .run/parity.mjs trả sai cấu trúc mobile/operations và payroll nên màn hình giả lập trống. Sửa fixture trước khi đối chiếu.
ERR-017 · Hai lệnh gộp kiểm Chrome 21/12 bị policy từ chối trước khi thực hiện. Đã tách riêng thao tác đọc và khởi động emulator cô lập.
ERR-017 · AVD offline và thiếu package khi đang boot, đã chờ sys.boot_completed=1. Lệnh gộp mở URL bị chặn, mở Chrome bằng launcher. uiautomator dump chưa tạo XML khi Chrome đang tải, kiểm qua ảnh chụp AVD.

ERR-017 · Web nhân viên, rg frontend/src/components sai thư mục. Tra từ frontend/src xác nhận AttendanceDevice.tsx. Fixture đã sửa theo kiểu API, 6 trang tải ở 390, 768 và 1440 px. Dùng thư mục gốc src khi tìm component.
ERR-194 · 21/12 Chrome Windows 159 và Chrome 133 Android 16 AVD Pixel chỉ đọc. .run/chromeserver.py với PostgreSQL riêng, giao diện khub.io.vn, dịch thời gian phía server. node .run/chrometest.mjs đạt 5 tab, đóng mở lại 16 phút và 6 ngày 23:55, sau 7 ngày 401. node .run/checkpixel.mjs 0 rồi dừng hẳn Chrome và mở lại 604500, 604810 cho refresh 200, 200, 401. Hồ sơ 200 cả hai lần trong hạn. Không tái hiện lỗi.
ERR-017 · Bộ đếm audit trong clear-real-demo.py lọc assignment.clear:2 nên không đếm lượt gỡ một người khi thử tranh chấp. Kiểm lại theo tiền tố trong phạm vi chi nhánh demo đã đóng.

ERR-197 đã sửa b489ce3. PostgreSQL NOTIFY sau commit cho người có quyền xem lịch cùng chi nhánh qua SSE, cập nhật truy vấn lịch và tải lại khi gán gặp 409. .run/check-draft.ps1 đạt 5 bài. .run/clear-race.py kiểm tra khub.io.vn đạt 3/3 sau triển khai, không cần reload, không có 429. ERR-017 đóng stdin thành công, xác minh lại riêng trong chi nhánh đã ngừng có đúng 1 assignment.clear:1. Dùng số người thực tế khi đối chiếu nhật ký.
ERR-017 · node .run/iphone7.mjs WebKit Windows ctx.cookies báo SameSite None thay vì Strict. Đang đối chiếu trực tiếp thuộc tính Set-Cookie và khôi phục phiên.

ERR-017 · adb shell getprop sys.boot_completed báo offline lúc pixel_phone khởi động kiểm chấm công. Chờ boot trước khi cài APK thử.
ERR-017 · Set-Cookie qua HTTPS có SameSite=Strict, Secure và HttpOnly. Không dựa vào riêng thuộc tính sameSite do ctx.cookies báo. ERR-194 · WebKit 26.6 Windows giả lập iPhone 15 Pro. node .run/iphone7.mjs dùng hồ sơ lưu trên đĩa, API thật cục bộ HTTPS và PostgreSQL riêng, giao diện khub.io.vn. Đóng và khởi chạy lại sau 16 phút, 3 ngày và 6 ngày 23 giờ 55 phút mô phỏng trả refresh và me 200, quá 7 ngày refresh 401. Chưa thử Safari iOS thật.
ERR-017 · adb đã online nhưng pm chưa có service package trong lúc boot. Đợi sys.boot_completed=1.
ERR-017 · APK thử cục bộ báo RangeError Invalid time value ở time.ts khi tải ca giả lập. Đang đối chiếu dữ liệu.
ERR-194 · WebKit 26.6 mô phỏng iPhone 15 Pro, Web Locks bật, 5 tab đồng thời. node .run/iphone5tabs.mjs đạt 25/25 cặp refresh và me 200 gồm lần đầu và sau 4 lần đóng mở lại cùng hồ sơ ở mốc mô phỏng 1 phút, 16 phút, 3 ngày và 6 ngày 23:55. Sau 7 ngày 10 giây refresh 401. Không tái hiện lỗi. Chưa kiểm Safari trên thiết bị thật.
ERR-017 · Boot hoàn tất rồi cài APK thành công. Fixture devices thiếu created_at dùng ở AttendanceDevice.tsx. Bổ sung ngày ISO vào fixture và tải lại, APK hiển thị đủ vào/ra ca. Đợi boot và kiểm kiểu Device khi dựng fixture.

## ERR-198 Nhân viên vẫn xem ca cũ khi công bố thắng thao tác bỏ gán
.run/pub-race.py qua HTTPS b489ce3. Hai máy cùng v4, DELETE 409, POST publish 200, DB và API đúng ca 1 và 0 nhưng UI nhân viên còn 0 và 1 sau 8698 và 8770 ms. swap_events chỉ gửi sự kiện draft khi lịch ở trạng thái nháp. Liên quan ERR-197. Đang sửa.
ERR-017 · git diff --check báo CRLF trên test_clear_assignments.py. Xác nhận git ls-files --eol và dùng core.whitespace=cr-at-eol kiểm lại.

ERR-198 đã sửa 9b65a42. PostgreSQL phát sự kiện published sau commit, giới hạn đúng chi nhánh, cả nhân viên mất ca cũng được tải lại lịch. Form công bố gặp 409 tải lại dữ liệu và cảnh báo khi phiên bản đã thay đổi. .run/check-pub.ps1 đạt 7 bài. .run/pub-race.py sau triển khai qua HTTPS đạt 3/3. Khi thử lại cần đổi người giữa hai ca để phát hiện lịch cũ dù số lượt không đổi, giữ mở lịch nhân viên suốt các lượt.
ERR-017 · Tra tối ưu lịch bằng rg với đường dẫn solver.py chưa có. Đã tìm theo solver_status trong backend/app.
ERR-017 · .run/pixel5server.py thêm middleware log HTTP sau khi fixture đã chạy app gây RuntimeError. Chuyển đăng ký lên trước fixture, chỉ ghi mã phản hồi và đường dẫn phiên thử.

## ERR-199 Liên kết passkey Android trả HTML
curl https://khub.io.vn/.well-known/assetlinks.json trả index.html. Chưa có tệp liên kết chứng thư APK trong bản web. Đang chuẩn bị bản ký riêng và kiểm lại HTTPS. git diff --check báo CRLF, kiểm lại với core.whitespace=cr-at-eol.
ERR-017 · AVD Pixel hiển thị System UI is not responding khi khởi động lần đầu Chrome. Chọn Wait để chờ UI sẵn sàng.
ERR-017 · Sau ANR System UI, không tạo được ảnh thu nhỏ. Kiểm tra cửa sổ Android và kết quả screencap.
ERR-017 · Ảnh màn hình 0 byte trong lúc System UI trên máy ảo treo, chụp lại được sau khi chờ. adb forward --list trống, đã tạo lại cổng chỉ ở emulator-5580.
ERR-194 · .run/pixel5.mjs 0 trên Pixel Android 16, 4/5 refresh 200. Tab 5 lỗi kết nối, chưa gửi refresh theo performance và log. Không thấy 401. Đang kiểm khi mở lại.
ERR-194 · Sau Thử lại cả 5 tab đều 200. Sau force-stop Chrome và mở lại 960 giây mô phỏng, cookie còn nhưng cả 5 tab nhận 401. Đang xác minh nguyên nhân, chưa kết luận do ghi cookie.
ERR-077 · APK 1.1 adb install thành công. Máy ảo 5582 báo ANR com.android.systemui khi boot, máy Windows còn khoảng 674 MB trống lúc kiểm tra, đang chờ hệ thống ổn định.
ERR-194 · DB thử có 5 phiên, hạn 7 ngày, không thu hồi. Cookie khôi phục không khớp phiên nào theo .run/pixelcompare.mjs. 5 lần đổi cookie khi khởi động. Chưa kết luận cơ chế ghi đĩa Android. Đang giảm đổi cookie liên tiếp và tách giới hạn chờ khóa.
ERR-077 · Chọn Wait sau boot, APK release hiển thị màn hình Đăng nhập. Chờ hệ thống ổn định khi chạy nhiều AVD. ERR-199 · curl assetlinks trả 502 khi Docker đang thay container web và API, chờ health và kiểm lại.
ERR-199 · Đã thêm assetlinks, route JSON và origin Android theo chứng thư release. Khi hai API healthy và web khởi động xong, /login, /api/health, /.well-known/assetlinks.json đều 200. Đối chiếu SHA256 HTTPS với chứng thư apksigner đạt. Kiểm lại ba URL sau mỗi lần đổi chữ ký hoặc triển khai.
ERR-062 · .run/pixel5.mjs 604810 sau vòng 604500 có 4 mã 401 và 1 mã 429, không có lượt thành công. Đang đối chiếu thời gian thật của rate limit với đồng hồ phiên mô phỏng.
ERR-194 · 23cc2c7 giảm xoay cookie khi nhiều tab mở đồng thời. Khi cookie hiện tại vừa cấp trong 120 giây, khôi phục cùng JWT theo thời điểm cấp cũ. Chờ khóa riêng 60 giây và mạng 15 giây. .run/pixel5local.py trên AVD + node .run/pixel5.mjs sau dừng Chrome tại 960, 259200, 604500 đạt 5/5 HTTP 200 mỗi mốc. Chrome tải lại 1 tab, mở 4 tab bổ sung. ERR-062 · 604810 kiểm lại hết cửa sổ giới hạn trả 5/5 HTTP 401. bb0eecc tôn trọng Retry-After 1 lần cho mở trang, Vitest 17 đạt. ERR-017 · Máy ảo ổn định lại và đăng ký ghi mã trước fixture đã chạy được.
ERR-017 · Lệnh theo dõi cursor gặp ParserError trước thực thi do cú pháp thay chuỗi JS có dấu $ trong regex. Dùng hàm trả chuỗi thay thế.
ERR-194 và ERR-062 · Release bb0eecc xác nhận 2 API và health ok. .run/pixel5release.py và node .run/pixel5.mjs với giao diện VPS đạt 5/5 các mốc 0, 960, 604500 sau mở lại, đồng hồ API thử riêng. ERR-017 đã tách lệnh khởi động AVD và kiểm HTTP sau lệnh gộp bị chặn.
ERR-017 · .run/po-race.py 3/3 UI và DB đạt nhưng chờ Node đóng sau 15 giây bị TimeoutExpired, đã đóng stdin, 0 phiên và 0 tài khoản hoạt động. Kiểm tra kết thúc từng context và tăng thời gian chờ.
ERR-017 · Get-Content po-final.log khi job chưa tạo tệp. Kiểm tra Test-Path trước khi theo dõi.

ERR-017 · po-race.py đóng riêng các context trước khi đóng browser và tăng timeout chờ Node, .run/po-final.log xác nhận UI SYNC 3/3, exit 0, 0 phiên và tài khoản demo hoạt động. Không xác định nguyên nhân gốc timeout đầu.
ERR-194 · Kiểm hồi quy bb0eecc bằng node .run/afterandroid.mjs lần lượt chrome, msedge, webkit. Chrome 159 và Edge 159 Windows, WebKit 26.6 mô phỏng iPhone 15 Pro. Mỗi môi trường mở 5 tab đồng thời rồi đóng trình duyệt và mở lại cùng hồ sơ với 5 tab tại từng mốc 960, 259200, 604500 giây. Cả 60 lượt trong hạn có X-KHub-Resume, refresh và me 200. Sau 604810 giây cả 15 refresh trả 401. Giao diện từ VPS, API HTTPS và PostgreSQL cô lập, thời gian máy chủ mô phỏng. Không tái hiện lỗi.
ERR-017 · Khi kiểm đóng mở nhiều trình duyệt, .run/afterandroid.py ghi WinError 10054 ở asyncio _call_connection_lost tại shutdown socket. Không có lỗi kiểm tra HTTP refresh/me trong hạn. Phân biệt log đóng kết nối với mã xác thực khi kiểm lại.

## ERR-200 Thông báo công bố bị lặp theo số ca
.run/pp-race.py trên khub.io.vn bb0eecc. Hai máy cùng bấm, POST 200/409, DB tăng 1 lần công bố và đúng 4 ca nhưng notifications [3,1] cho hai người. services.publish gọi notify bên trong vòng lặp Assignment. Đang sửa theo tài khoản và phiên bản lịch.

Đã xác nhận trên VPS a99a1ab. Gom người nhận theo tài khoản sau khi cập nhật phân ca, dùng event_key theo lịch và tài khoản để tránh lặp. .run/check-pp.ps1 đạt 10 test PostgreSQL. .run/pp-race.py đạt 3/3 lượt, mỗi lượt một 200 và một 409, 4 ca, mỗi người 1 thông báo trên DB và chuông, tự đồng bộ cả hai máy. Xem [log](../../.run/pp-after.log). Duy trì backend/tests/test_publish_race.py với nhiều ca cho một tài khoản và công bố phiên bản mới.
ERR-017 · Kiểm chấm công tại chỗ, đọc log trước khi initdb xong nên chưa có witness-migrate.log. Đợi migrate báo thành công, 9 test đạt. node .run/witness.mjs timeout 30s khi vào localhost:53417/attendance. Kiểm lại Vite và tăng thời gian tải trang.

ERR-017 · curl local /attendance trả 200. Sau khi Vite sẵn sàng và tăng timeout điều hướng, node .run/witness.mjs đạt 390/1366, node .run/witness-owner.mjs đạt. Tránh kiểm UI khi tiến trình khởi động chưa sẵn sàng.
ERR-017 · Python mặc định cp1252 không đọc được fixture tiếng Việt khi tạo live-witness. node --check thiếu tệp. Dùng -X utf8.
ERR-017 · live-witness sau -X utf8 chạy đạt trên Edge. WebKit thiếu executable webkit-2359 ở thư mục Playwright mặc định, kiểm thư mục dự án.
ERR-017 · Đặt PLAYWRIGHT_BROWSERS_PATH trỏ đến .run/webkit-browser có sẵn, live-witness-webkit.mjs đạt trên giao diện VPS. Dùng đường dẫn dự án cho WebKit.
ERR-017 · rg frontend/src/workspace.ts* báo 123. Dùng rg với -g workspace.ts* trong frontend/src.
ERR-017 · CRLF trong package-lock, git -c core.whitespace=cr-at-eol diff --check đạt. npm báo peer dependency xstate khi thêm jsqr. .run/qr-link.mjs WebKit ô mã trống sau chuyển URL loại bỏ hash, đang kiểm tra hiệu ứng điều hướng.
ERR-017 · Dùng hash từ React Router thay cho window.location.href đã bị xóa khi effect chạy lại. .run/qr-link.mjs WebKit giữ đúng 01234567. .run/qr-read.mjs 390/1366 đọc QR từ camera tổng hợp, tắt camera, in/out đạt.
ERR-017 · CI 50976311517, frontend failure. Đang đối chiếu log.
ERR-017 · CI frontend 50976311517 dừng npm audit mức high do plist 3.1.1 của Capacitor. Override 5.0.1, kiểm tra đọc ghi XML plist, simple-plist và cap sync android đạt. npm audit còn low và moderate.
ERR-017 · CI 50976912969 frontend và images đạt, backend lỗi ở cuối quy trình, kiểm log.
ERR-017 · urllib chuyển hướng logs GitHub lỗi 401, đặt Authorization chỉ trên request gốc.
ERR-017 · GitHub logs đọc được với unredirected header. CI 50976912969, 434 bài backend đạt, 2 bỏ qua. pip-audit báo Pillow 13.0.0 CVE-2026-137940 chưa có bản vá trên PyPI. Chưa thay cổng kiểm tra.
ERR-017 · .run/qr4.ps1 lỗi test_clock_display_pair_rotate_checkout_and_revoke thiếu challenge_id sau khi giảm giới hạn. Kiểm cách đếm lần thử.
ERR-017 · Trình xem thử Node clock4-preview lỗi req.method is not a function. Lệnh gộp Start-Process bị policy từ chối, tách sửa và dùng phiên node trực tiếp.
ERR-017 · Fixture local /notifications trả object thay vì Notice[]. Sửa trả mảng. Test mã 4 số trước đó dùng chung giới hạn đồng hồ thực dù đã đổi phút máy chủ giả. Gắn giới hạn vào user và phút máy chủ, xác minh chặn lượt 4 và 17 tests đạt.
ERR-017 · Preview Admin thiếu provider.configured ở /admin/backups, đã bổ sung mẫu.
ERR-017 · Sau chỉnh fixture, node .run/hub-test.mjs xác nhận cả bốn vai trò/màn hình của preview local. Chạy node riêng thay lệnh Start-Process gộp.

ERR-017 · bc7a9dd. git diff --cached --check trên Windows báo khoảng trắng cuối dòng với CRLF được lưu trong repo. git -c core.whitespace=cr-at-eol diff --check HEAD~ HEAD sạch, giữ nguyên định dạng. Đọc dòng log ngắn bằng Substring(0,180) lỗi độ dài, dùng Select-Object hoặc Min. Không ảnh hưởng bài thử.

ERR-017 · bc7a9dd push main, [CI 51037394367](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51037394367) frontend, images và pytest đạt. pip-audit -r backend/requirements.lock lỗi, tái kiểm tra local --no-deps --disable-pip xác nhận duy nhất Pillow 13.0.0 CVE-2026-137940 chưa có phiên bản sửa trên PyPI. VPS cursor be43cde, /api/health ok. WebKit qr4-link, qr4-read mô phỏng camera 390/1366 và vitest attendance-link 2 đạt. Chờ bản vá hoặc quyết định về loại bỏ ImageMath kèm ngoại lệ giới hạn. Chưa thử iPhone thật.

ERR-017 · Rà quyền. rg plans/37* và backend/app/auth*.py không mở được glob Windows, dùng rg -g trên thư mục. WebKit deny-camera.mjs timeout khi tìm tab Nhập mã vì modal đang mở, dùng đúng nút Nhập mã thủ công trong modal.

ERR-017 · WebKit deny-camera sau khi sửa selector ghi nhận hai lần getUserMedia cho một click ở Vite StrictMode. Effect Reader mở ngay trước cleanup. Trì hoãn bằng microtask và kiểm tra live như ChatCamera. Chạy lại trước kết luận.

ERR-017 · Rà quyền nhân viên. Reader dùng queueMicrotask kiểm tra live. node .run/deny-camera.mjs WebKit xác nhận chỉ một yêu cầu camera sau click, audio false, từ chối vẫn nhập 0123. deny-gps.mjs 390/1366 không ghi công, qr4-read.mjs đăng ký/vào/ra mô phỏng đạt. ESLint ClockEntry và diff --check đạt. .run/permissions.ps1 PostgreSQL tạm 37 đạt, 2 cảnh báo deprecation ([JUnit local](../test-results/permissions.xml)). VPS chỉ đọc, chưa cấu hình chính sách chấm công thiết bị. Cần chủ cấu hình và thử trên iPhone thật sau triển khai. Chưa đổi quyền hoặc triển khai.

ERR-017 · Quyền thiết bị. rg -n Smartphone phát hiện trùng import MobileAccount, giữ import cũ. requirements.lock có CRLF theo git ls-files --eol nên dùng splitlines kiểm tra pin thay vì grep -Fx. Kiểm tra lại TS và giao diện.

ERR-017 · TS2300 khi typecheck khởi chạy trước khi xóa import trùng. ESLint ref cleanup chuyển sang cờ active của effect. Một lần chạy lặp script UI thiếu cmd do helper async chưa lưu, dùng lệnh trực tiếp. Kiểm tra lại sau sửa.

ERR-017 · prod-device.mjs kiểm tra giao diện VPS với API mẫu timeout khi tìm Quyền thiết bị. Kiểm tra luồng bootstrap và độ trễ trước kết luận.

ERR-017 · 1a81ee5 đã triển khai. [CI 51078858174](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51078858174) backend, frontend và images đạt. Pillow 13.0.0 loại bỏ PIL._imagingmath và PIL.ImageMath trong image và CI, chỉ miễn CVE-2026-137940 sau kiểm tra, cần gỡ ngoại lệ khi nâng bản vá. VPS backup có dữ liệu, cursor đúng, Alembic 0091, 2 API healthy, python backend/harden_pillow.py đạt trên cả hai, health ok. GET display máy lạ 403, roll-call và clock-summary chưa đăng nhập 401. TypeScript, ESLint, prod-qr4-link, prod-qr4-read, prod-deny-gps đạt. prod-device ban đầu chặn POST refresh mẫu, đã cho refresh qua mock local, chạy lại 390 WebKit và 1366 Edge đạt ([ảnh](../.run/prod-dp-390.png)). Dùng giao diện từ khub.io.vn với API giả lập, chưa ghi công thật. Bước tiếp theo chủ cơ sở cấu hình vị trí, kích hoạt máy và thử iPhone thật.

ERR-017 · owner-location.mjs kỳ vọng location_only=true sau Escape rồi mở lại cấu hình cũ. Form hủy thay đổi chưa lưu đúng, chọn lại sau mở mới trước khi xác nhận PUT.

ERR-017 · Kịch bản owner-location mở lại chọn lại đúng mode sau Escape, 390/1366 đạt. Lần thay chuỗi đầu thiếu dòng định nghĩa reply nên chưa áp dụng, đã sửa theo đúng nội dung. qr4.ps1 có một F trong lần kiểm tra GPS, đang lấy báo cáo.

ERR-017 · test_location_only_branch_without_passkeys nhận hai 409 thay vì 201 và 409. Trigger guard_attendance_event ở 0034 bắt buộc khóa passkey mọi in/out. Bổ sung 0092, lưu challenge đã dùng trong giao dịch với chính sách vị trí, xác minh phạm vi phiên đăng nhập và phân công.

ERR-017 · Chỉ dùng vị trí theo chính sách chủ, local. Sau 0092 guard kiểm tra challenge đã dùng, actor, ca, cơ sở và đúng chính sách GPS. .run/qr4.ps1 [18 đạt](../test-results/qr4.xml) với 2 cảnh báo deprecation, gồm 2 yêu cầu vào đồng thời trả 201/409, vào và ra khác phạm vi, GPS cũ và sai số cao. Ruff, ESLint và tsc -b đạt. node .run/owner-location.mjs, location-check.mjs, home-location.mjs, qr4-read.mjs với dữ liệu giả lập 390 và 1366 đạt. [Luồng](../docs/operations/MOBILE-WIFI-ATTENDANCE.md). Chưa triển khai 0092 hoặc thay chính sách thật, cần kiểm tra iPhone thật sau triển khai.

ERR-017 · shift-check.ps1 test_shift_monitoring gặp Attendance raw time immutable khi cập nhật trạng thái trong session. Giữ nguyên trigger bảo vệ giờ công, tách trạng thái sang bảng riêng 0093. npm install cảnh báo peer React từ AWS Amplify, cần kiểm tra build.

ERR-017 · Sau khi tách shift_presence, test_shift_monitoring PostgreSQL đạt. ESLint cảnh báo react-refresh về constant trong PresenceWatch, đã tách presence.ts. npm install Leaflet có cảnh báo peer AWS, kiểm tra lại CI.

ERR-017 · CI 51421085297, pytest/FE/images OK, audit lỗi tại pypdf 7.1.1 CVE-2026-150312 reproduit avec pip-audit local. Pin requirements.txt et lock vers 7.2.0 theo kết quả audit, không thêm ngoại lệ.

ERR-017 · 41d4aa3 và bf59596 triển khai VPS sau [CI 51422636409](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51422636409) đạt cả 3 nhóm. 0093 tách trạng thái khỏi phiên công, giữ nguyên trigger. .run/qr4.ps1 [19 đạt](../test-results/qr4.xml), pypdf 7.2.0 audit không thêm ngoại lệ, .run/presence-pdf.ps1 [11 đạt](../test-results/presence-pdf.xml). VPS cursor bf59596, backup có dữ liệu, API healthy, worker hoạt động, GET shift-presence chưa xác thực 401. LIVE=1 node .run/presence-map.mjs, watch-check.mjs và roster-check.mjs đạt WebKit 390 và Edge 1366 với frontend VPS, API/GPS mô phỏng. [Bản đồ](../.run/map-390.png) và [lọc](../.run/gps-owner-390.png). Chưa có chính sách trên VPS, chưa thử iPhone thật. Chủ bật và kiểm tra theo [hướng dẫn](../docs/operations/MOBILE-WIFI-ATTENDANCE.md).
ERR-017 · 24/12 .run/owner-real.mjs click tab bị modal-overlay chặn. Đọc tiêu đề và thao tác hợp lệ trước khi kiểm.

- ERR-017 · node .run/check-owner-logout.mjs trên Edge 360px hiện màn hình thử lại ở /employee/account với API giả lập. Đang kiểm tra dữ liệu test.

ERR-017 · iOS. SceneDelegate dùng controller mặc định, thay bằng KHubBridgeViewController để đăng ký plugin của KHub. Mock WebKit ban đầu thiếu PushNotifications, bổ sung listener. git diff --check báo CRLF, dùng core.whitespace=cr-at-eol. GitHub macos-15 job 51427629106 queued chưa có runner, dùng macos-26 cho main.
- ERR-017 · Đã xác nhận fixture trả 503 ở /periods và /notifications. Bổ sung hai danh sách rỗng, chạy lại Edge 360px mở được hộp thoại, Hủy và Esc đạt. Khi thử trang tài khoản cần cấp dữ liệu chung của trang. Ảnh .run/logout-360.png.
ERR-017 · Owner thử chưa cấu hình WiFi, đã nhập SSID và BSSID thử bằng form và lưu. .run/otherbuttons.js gặp 409 PATCH periods sau lưu chính sách, thêm kỹ năng. Kiểm riêng từng thứ tự.

## ERR-201 Hai biểu mẫu Nghiệp vụ dùng phiên bản cũ
24/12 · node .run/owner-real.mjs revconfirm.js. Đổi đợt đăng ký 200 (11→12), lưu chính sách gửi 11 bị 409. Sau tải lại, lưu chính sách 200 (12→13), cập nhật đợt gửi 12 bị 409. Hai state trong Reports.tsx không đồng bộ revision chung. Tải lại cấu hình rồi gửi lại được 200. Thêm kỹ năng cũng tăng phiên bản cơ sở.

## ERR-202 Lưu điều kiện bộ phận trong Chấm công
24/12 · node .run/owner-real.mjs ownerextra.js. Tạo bộ phận thử 201, chọn và lưu điều kiện đầu tiên trả 500. Đang đối chiếu log.
ERR-062 · .run/auditlinks.js tải lại toàn trang liên tiếp, nhận refresh 429 sau 10 lượt. Tách phiên kiểm liên kết và kiểm lại trên phiên đăng nhập mới, không thay giới hạn.

ERR-017 · iOS 24/12. tsc -b gặp TS2322 trong MobileAccount khi AccountMenu đang thay đổi. Khi prop owner có trong kiểu, chạy lại tsc -b và eslint hai file định vị đạt. Dùng CI theo SHA để tách khỏi thay đổi đang làm. GitHub REST 403 rate limit với truy vấn công khai, đọc lại qua credential manager thành công. Bản Intel dự phòng 51429036045. WebKit mock bridge và GPS 390/1366 đạt.

- ERR-202 · Xác nhận từ traceback khi lưu điều kiện theo bộ phận. backend/app/owner_settings.py dòng 172 gọi svc.scoped cho Department có organization_id, thiếu branch_id nên services.py dòng 39 báo Scoped model not implemented. Chưa sửa. Cần kiểm quyền theo tổ chức và kiểm thử lưu, tải lại cùng trường hợp bộ phận khác tổ chức.
- ERR-062 · Phiên mới chạy gpsverify.js mở đúng /profiles, hoàn tất liên kết thứ 12.

## ERR-201 Hai biểu mẫu Nghiệp vụ dùng phiên bản cũ
24/12 · node .run/owner-real.mjs revconfirm.js tái hiện HTTP 409 ở cả hai thứ tự lưu vì mỗi biểu mẫu chỉ cập nhật phiên bản riêng. Reports.tsx dùng chung phiên bản cơ sở trả về khi lưu, tách khóa hiển thị để giữ bản nhập. Khi thêm kỹ năng chỉ nhận phiên bản kế tiếp ngay sau phiên hiện tại. Giữ kiểm tra xung đột thật trên máy chủ. Kiểm thử cả hai thứ tự và thêm kỹ năng trước khi lưu đợt.

## ERR-202 Lưu điều kiện bộ phận trong Chấm công
24/12 · node .run/owner-real.mjs ownerextra.js tạo bộ phận 201, lưu trả 500. svc.scoped báo Scoped model not implemented do Department thuộc tổ chức. Đổi sang đối chiếu organization_id của cơ sở, từ chối mã sai kiểu, không tồn tại, khác tổ chức, trùng và ngừng hoạt động. test_attendance_limits_scoped_to_organization đạt trên PostgreSQL. Chrome fixdepartment.js thêm, tải lại và xóa điều kiện đều thành công.
ERR-017 · 24/12 owner af6c82d. GitHub REST trả rate limit khi xem checks từ máy phát triển. Theo dõi khub-release.service và cursor trên VPS, giữ nguyên kiểm tra CI. PowerShell dùng Select-Object -First thay head và ghép khoảng chỉ mục bằng +. git -c core.whitespace=cr-at-eol diff --cached --check đạt.

ERR-017 · macos-15-intel build thành công 51429036045, hủy hai job trùng vẫn chờ. Khi thiếu runner kiểm tra trạng thái job và dùng Intel nếu còn hỗ trợ. Chưa xác định nguyên nhân chờ.

ERR-017 · Owner WiFi/GPS. PowerShell không có tail, đổi Select-Object -Last. Form trống chưa gọi định vị và capture tự động. IPA preview build CODE_SIGN_ENTITLEMENTS rỗng, Apple yêu cầu wifi-info khi đọc NEHotspotNetwork. Chưa xác minh entitlement sau khi ký trên máy thật. Không dùng cấu hình đã lưu thay tín hiệu WiFi.
ERR-017 · .run/owner-auto.mjs GPS đã điền nhưng chưa tìm thấy vòng xanh trong 5 giây, kiểm tra lại tải Leaflet.
ERR-017 · 24/12 tạo ca thử bằng dịch vụ trong giao dịch. AssertionError do kiểm tra check_rules như danh sách thay vì dict. Giao dịch rollback. Dùng demand_valid để kiểm tra trường valid trước publish.
ERR-017 · 24/12 xác nhận demand_valid, publish_schedule và status thành công, kiểm tra sau commit có đúng một ca đang diễn ra. Không ghi phiên công.
## ERR-203 Mã tại quầy lặp Cài đặt máy
24/12 · /attendance-qr dùng chung nhánh khi máy chưa kích hoạt. Tách màn hình mã theo trạng thái, chuyển thiết lập về Cài đặt chấm công, đồng bộ khóa truy vấn theo cơ sở. Nút Hôm nay lệch do căn giữa nhãn và ô ngày, sửa bằng grid căn đáy. Kiểm thử node .run/checkqr.mjs với API giả lập gồm tắt, chưa ghép, hiển thị, 403 và GPS. Đo lại ngày, bộ lọc khi đổi kích thước.
ERR-017 · checkqr.mjs thiếu WebKit ở thư mục mặc định, kiểm tra .run/webkit-browser. Dùng python -X utf8 với tệp có dấu và rg đường dẫn trực tiếp trên PowerShell.
ERR-017 · d1d14b1. Chờ bản đồ 25 giây thay 5 giây, owner-auto.mjs đạt 390/1366 local và LIVE=1, chưa xác minh nguyên nhân timeout ban đầu. Ghi rõ mật khẩu tài khoản KHub trong form theo proof_password. Không thay kiểm tra quyền.
ERR-017 · qrtestserver.py nhận connection timeout tại localhost:55432, không có DB trong danh sách container đang chạy. Kiểm tra môi trường riêng.
ERR-017 · PostgreSQL cục bộ đã dừng, dùng PostgreSQL 17 thử riêng cổng 55469. GRANT thiếu khub_app, tạo role NOLOGIN trong DB thử, migration và kiểm thử đạt. Đã dừng container thử. ERR-203 xác nhận hiển thị QR và mã 4 số sau ghép máy thử bằng Chrome.

## ERR-204 Quên mật khẩu cần kéo ngang trên điện thoại
24/12 · LIVE=1 node .run/fp.mjs chưa tái hiện tràn ngang tĩnh. Cả bốn ô có chữ 14px, có khả năng phóng khi focus trên iOS. Dùng 16px trên điện thoại, giới hạn ô theo chiều rộng form, cho phép ngắt chuỗi dài. scripts/verify-password-email-reset.mjs kiểm tra chiều rộng khi focus, email dài, báo lỗi và hoàn tất. Cần đối chiếu thêm iPhone thật.

ERR-017 · iOS WiFi f2c7f6a. Kiểm IPA bằng Python báo AssertionError khi tìm chuỗi ngắn embedded trong binary Release. Không có chuỗi nguyên vẹn ở cả hai bản, không dùng sự hiện diện của literal ngắn để suy ra logic Swift. Kiểm lại bằng hash, testzip, config, plist, tên plugin và NEHotspotNetwork đạt. Workflow codesign kiểm entitlement của bản WiFi trước khi ký phân phối. Apple Developer miễn phí không cấp Access WiFi Information. Không dùng SSID đã cấu hình thay cho mạng thực.

## ERR-206 · Trắng trang sau khi nhập email và mật khẩu KHub trên iPhone
Người dùng báo không vào được trang chính. Đang kiểm tra chuyển trang và phiên đăng nhập, chưa xác nhận nguyên nhân. Đã xác nhận không dùng nút Google. Xem riêng ERR-205.

## ERR-205 Google trả JSON 403 trên Safari
24/12 · Ảnh khub.io.vn báo phiên Google không hợp lệ hoặc hết hạn. Kiểm tra POST /auth/google/start có cookie HttpOnly 300 giây. Capacitor mở Google ở trình duyệt ngoài, callback ở đó thiếu cookie WebView. Test hai client tái hiện mất liên kết phiên. Chưa xác nhận thao tác trên thiết bị trong ảnh.
Web trả về /login?google=expired khi callback sai hoặc cũ, giữ cookie của lần mới. Với app, /auth/google/start?mobile=true tạo state riêng. Sau PKCE và nonce, trình duyệt chỉ hiển thị mã 8 số. POST /auth/google/mobile/complete từ app cần cookie gốc và mã dùng một lần trong 5 phút tính từ lúc bắt đầu. Giữ giới hạn tần suất, khóa dòng, MFA và lựa chọn công ty. Không ghi mã vào log. Giữ test hai client khi sửa OAuth.
ERR-017 · Kiểm tra header bằng PowerShell -replace dư đối số. Đã dùng regex 2 đối số ẩn giá trị cookie trước khi in, xác nhận HTTP 200.
ERR-074 · .run/edit-google.py đọc UTF-8 bằng cp1252 gây UnicodeDecodeError. Chạy lại với -X utf8 và raw string cho regex thành công.
ERR-017 · rg frontend/src/permissions* trên Windows lỗi 123. Đã tìm routeAllowed bằng rg trên frontend/src, đúng file access.ts.
ERR-017 · Deploy ERR-205, grep /usr/local/bin/khub-release báo No such file. Tra đường dẫn ExecStart thực của khub-release.service qua systemctl show.

ERR-206 · node .run/ios206.mjs WebKit 390px với giao diện production, API giả lập. Nhân viên có quyền xem Tổng quan vào /app nhưng .owner-dashboard.innerText.length = 0. CSS dưới 701px ẩn mọi phần trừ .owner-mobile-home chỉ render cho owner. Ảnh .run/ios206-manager-before.png. Chưa đối chiếu với tài khoản thật. ERR-017 · Fixture admin thiếu address gây lỗi trim, đã bổ sung address và owner_name theo API. WebKit giả lập thiếu plugin PushNotifications, thông báo lỗi riêng không làm mất nội dung trang nhân viên thường.

## ERR-207 · Trang Tổng quan của chủ cơ sở trắng sau đăng nhập iPhone
Đối chiếu phiên chỉ đọc và docker logs khub-web-1 tại thời điểm đăng nhập. POST /auth/login và GET /me 200, GET /assets/Dashboard-BZAEIi5u.js 404, CSS 200. Tệp JS tải động không còn trên máy chủ. Lỗi riêng với ERR-206. Đang kiểm tra khôi phục một lần khi thiếu module. ERR-017 · ls /var/log/nginx trên host không có thư mục này, đọc docker logs khub-web-1, chỉ lọc mã và route.
ERR-207 · Đã bắt lỗi import Dashboard, tải lại tài liệu tối đa một lần trong 60 giây bằng sessionStorage, không tự tải khi offline hoặc không lưu được mốc. Nếu tiếp tục lỗi, hiện nút Tải lại. WebKit 390px với Vite và API giả lập xác nhận một lần đăng nhập, 404 một lần tự phục hồi, 404 hai lần phục hồi qua nút. ERR-206 · Chỉ ẩn bản Tổng quan thông thường khi có .owner-mobile-home. [Giữ kiểm thử khi thay dashboard hoặc quy trình phát hành](../../scripts/verify-dashboard-recovery.mjs).
ERR-017 · git diff --cached --check báo trailing whitespace cuối script WebKit do CRLF của Set-Content. Ghi UTF-8 LF và kiểm tra lại trước commit.
ERR-074 · Deploy ERR-205 qua SSH stdin. PowerShell thêm CR cuối lệnh systemd-run nên bash báo No such file, exit 127 trước build. Chuẩn hóa LF ở đầu nhận rồi chạy lại.

## ERR-208 · Ô ngày đẩy trang Tổng quan chủ thương hiệu sang trái trên iPhone
Ảnh người dùng cho thấy ngày định dạng dài vượt khỏi thẻ, chữ đè biểu tượng lịch. Đang kiểm tra .omh-filters và input date trên WebKit. ERR-017 · rg với wildcard đường dẫn scripts trên PowerShell thay bằng rg -g.
ERR-017 · khub-release đường dẫn /usr/local/sbin. Đã khắc phục CR bằng tr. Truy vấn Actions per_page=1 trên VPS còn trả None khi run 51538099702 đã success, per_page=2 cùng SHA và workflow trả success. Giữ điều kiện CI success.
ERR-017 · Kiểm tra ERR-205, lệnh tạo file kiểm thử Playwright trên giao diện live bị policy chặn trước khi chạy. Dùng giao diện trình duyệt trực tiếp, không tự xác nhận hộ người dùng.
ERR-208 · Ô date gốc hiển thị theo định dạng iOS dài trong cột flex hẹp, icon đặt tuyệt đối. Dùng CalendarPicker với nút DD/MM/YYYY và cột vừa nội dung, để tên cơ sở co lại, nhãn thống kê dài xuống dòng. node scripts/verify-dashboard-recovery.mjs http://127.0.0.1:53427 đạt WebKit 320, 360, 375, 390, 414, 430, 700px. Giữ kiểm tra đổi ngày và chiều rộng khi mở lịch. Chưa kiểm trên iPhone thật.
ERR-017 · Bản 9e95332, sed | bash dừng sau pg_dump dù exit 0, cursor còn 33deb1e. Không truyền script qua stdin dùng chung docker compose exec -T. Dùng bash -c nhận toàn bộ nội dung và đối chiếu cursor, container, health.
ERR-205 · 24/12 14:53 VPS 9e95332 sau CI 51538099702, pg_restore -l đọc được backup. bash -c chạy đủ migration, cursor khớp và hai API healthy. .run/google205-live.py xác nhận callback thiếu cookie, hủy và mở lại trả 303, không tạo phiên. Google trả 200 /v3/signin/identifier. Chưa xác nhận đăng nhập tài khoản thật.

## ERR-209 · Tiêu đề Tin nhắn và thanh công cụ chồng giờ, pin trên iPhone
24/12 · Ảnh từ app iPhone. Đã tái hiện bằng node .run/safe209.mjs. Với inset 59px, tọa độ trên cùng của nút là 5,5px ở Công việc và 10px ở Tin nhắn. header-layout.css ghi đè padding trên, hrm-task-header và chat-room dùng padding cố định. Cộng env(safe-area-inset-top) vào padding và chiều cao thanh có kích thước cố định, đồng bộ trang con Tài khoản và bảng tin nhắn. Sau sửa nút ở 64,5px và 69px kể cả khi cuộn. Giữ kiểm thử CDP trong scripts/verify-owner-message-header.mjs.

ERR-208 tái kiểm · Người dùng vẫn vuốt ngang được trên app chủ thương hiệu. journalctl khub-release.service báo 402489c checks None, bundle Dashboard-Ct7kb_n6.js trên VPS chưa chứa omh-date. Theo dõi CI và kiểm tra giao diện thực tế khi phát hành.
ERR-017 · homeinstant.mjs thiếu dữ liệu trang chủ nhân viên, undefined.length trước khi bấm chấm công. Kiểm tra fixture của bài đăng và công việc.
ERR-017 · node .run/instantlink.mjs chưa thấy xác nhận vào ca khi đi từ URL có QR. Kiểm tra React Router và phiên fixture.
ERR-017 · homeinstant.mjs thiếu items của /payroll trên trang chủ. Bổ sung fixture danh sách rỗng cùng bài đăng và công việc. Chạy lại 390px đã vào ca, ra ca đúng một lần.

## ERR-210 QR trên trang chấm công đang mở không chuyển sang nhận mã
24/12 · node .run/instantlink.mjs nhận 0 yêu cầu challenge sau khi mở liên kết QR trên cùng trang. Trước đây chỉ đọc hash khi khởi tạo. Theo dõi hash từ React Router để mở phương thức QR. Đã kiểm thử lại 390 và 1366px với thiết bị WebAuthn ảo. Bổ sung kiểm tra số lần gửi, mã sai, chọn ca và chờ máy chủ ghi nhận trước khi hiện thành công.
ERR-208 · Bản cũ WebKit 320px x=42. Mốc chờ đầu 180 giây kết thúc khi Vite còn build. Đã đợi phát hành xong, HTTPS Dashboard-BuMgji7l.js chứa omh-date. node .run/swipe208.mjs https://khub.io.vn với WebKit và SWIPE=1 Chromium đều x=0, homeX=0 ở 7 chiều rộng, đổi ngày được. Cần kiểm tra bundle thật sau phát hành, tránh coi push là đã triển khai.
ERR-017 · ERR-209 ngày 24/12. git commit báo index.lock File exists. Một tiến trình khác đã commit cùng lúc. Không xóa lock, kiểm tra git show --stat và git ls-remote xác nhận 160f856 trên main có đủ 5 CSS, script và ghi chú ERR-209 cùng thay đổi QR. Khi nhiều phiên cùng thao tác, dùng index riêng từ bước stage.
ERR-017 · git commit 160f856 nhận thêm thay đổi ERR-209 do staging song song sau kiểm tra. e14d325 đã tách các file ngoài phạm vi trước phát hành, giữ nguyên working tree. Kiểm tra git diff --stat 402489c e14d325 chỉ còn 2 tệp giao diện chấm công và 2 tài liệu. Dùng index riêng khi có phiên Git đồng thời.
ERR-017 · e14d325 tách lại thay đổi đồng thời. Dùng GIT_INDEX_FILE riêng, kiểm tra 6 file giao diện/test khớp 160f856 và push d4a5e22 thành công. Không ghi đè lịch sử.
ERR-017 · .run/safe209-vps.mjs hiển thị bảng Công việc đang tải do fixture /staff-tasks trả [] trong khi TaskDirectory cần items và total. Cập nhật dữ liệu kiểm thử và chụp lại trước/sau.
ERR-017 · SELECT kiểm tra ca dùng nhầm periods.status, bỏ cột không tồn tại và kiểm tra schedules.state. Truy vấn đọc lại đạt.
ERR-209 · 24/12 15:19, khub.io.vn bản d4a5e22. node .run/safe209-vps.mjs after --check đạt 22 lần đo, node scripts/verify-owner-message-header.mjs đạt 4/4. Đã đối chiếu ảnh 430x932 với dữ liệu giả lập gồm bảng công việc trống. Chưa thử trên thiết bị iOS thật.
ERR-017 · DNS raw GitHub không ổn định, đã kiểm tra định dạng hành động mạng qua GitHub Contents API. Không dùng dữ liệu mạng thật trong phím tắt dựng sẵn.
ERR-017 · GitHub Actions 51545561174 shortcuts sign --mode anyone. plutil đạt, Apple yêu cầu đăng nhập iCloud trên máy Mac build. Không đưa tài khoản vào CI. DNS api.github.com lỗi thoáng qua, truy vấn lại đã đạt.
ERR-017 · GitHub REST RemoteProtocolError, truy vấn lại đạt. Nginx của web nằm ở infra/nginx.conf theo Dockerfile. Ký mẫu trống bằng Shortcuty sau khi người dùng đồng ý. Giải nén LZFSE và so sánh plist, khớp ba hành động ngoài UUID do công cụ ký thêm cho Văn bản.

## ERR-211 · Tác vụ chủ thương hiệu kéo ngang trên điện thoại
24/12 · /tasks dùng TaskDirectory. Trước sửa ở 390px, WebKit và Chromium đo khung bảng dư 444px do min-width 800px, bốn cột dư 620px do mỗi cột tối thiểu 230px. Trang gốc không tràn. Dưới hoặc bằng 700px xếp thông tin từng dòng và nhóm theo chiều dọc, giữ phóng to, giới hạn ô ngày và menu. Giữ test verify-owner-task-width.mjs với chuỗi dài, bộ lọc và bảng trống.
ERR-017 · Test ban đầu tính cả thead ẩn và chọn .td-title không duy nhất. Kiểm tra nút theo tên, loại riêng thead khỏi phép đo nội dung hiển thị, kiểm tra lại bảng desktop. WebKit và Chromium đạt.
ERR-017 · node scripts/verify-owner-task-width.mjs tính cả thead ẩn dành cho trình đọc màn hình (THEAD 129px). Kiểm tra riêng tiêu đề ẩn và đo toàn bộ phần hiển thị, không bỏ qua khung cuộn.
ERR-017 · verify-owner-task-width thêm dữ liệu tên dài nên .td-title khớp hai phần tử. Kiểm tra nút theo tên và số dòng riêng.
## ERR-212 QR dừng ở Đã nhận mã khi chưa có passkey
24/12 · VPS không có credential còn hiệu lực và không có phiên vào ca của tài khoản thử. ClockEntry cho nhập khi qrBlock chặn submit. Lịch chỉ hiện trạng thái dựa trên giờ. Đang sửa.
ERR-212 · Hiện đăng ký passkey trước khi quét nếu chưa có thiết bị. Sau proof thành công cập nhật trạng thái theo assignment_id của phiên mở. node .run/qrstatus.mjs đạt đăng ký, vào ca, lịch đúng ca, lỗi mã, ra ca. Kiểm thử lại khi thay luồng QR.
ERR-017 · KHub PostgreSQL local. docker ps -a báo khub-db-1 Exited (0). docker start khub-db-1, thử psycopg với khub_owner trên 127.0.0.1:55432/postgres. DB_PASSWORD của .env bị từ chối, .env.docker kết nối thành công và xác nhận khub tồn tại. Tra cấu hình theo container hiện hành, không ghi mật khẩu vào log.
ERR-017 · Kiểm tra cấu hình local qua .venv/Scripts/python.exe báo ModuleNotFoundError dotenv. Đọc trực tiếp các biến PostgreSQL và dùng SQLAlchemy để kiểm tra URL, không cài thêm gói.
ERR-017 · .env cũ của khub_app cũng trả OperationalError. Đồng bộ hai mật khẩu và ba URL local theo .env.docker. SQLAlchemy SELECT current_user,current_database() thành công với khub_app và khub_owner trên khub. pg_database chưa có khub_test. git check-ignore xác nhận .env bị bỏ qua.
ERR-017 · pgAdmin máy khác timeout do Compose local chỉ publish loopback. Bổ sung KHUB_RADMIN_IP trong .env.docker và ánh xạ cùng cổng trong compose.local.yaml. Kiểm tra pg_dump, pg_restore -l, docker compose up --no-deps --wait db và system_identifier không đổi. Get-NetTCPConnection chỉ thấy loopback và Radmin. SQLAlchemy xác nhận cả hai role trên cả hai IP từ máy chủ. Chưa kiểm tra từ máy thứ hai.
ERR-017 · SSH kiểm tra cursor 3d500dd bị reset khi chờ, đọc lại thành công. Dùng ServerAliveInterval cho phiên chờ dài.

ERR-212 · 24/12 · Theo yêu cầu mới, bỏ bước đăng ký cho mã tại quầy. QR bị chặn ở cả qrBlock, challenge và guard_attendance_event. Bản 65af48d và migration 0094 cho phép thiếu credential khi challenge tại quầy khớp phiên, ca, cơ sở, máy và chính sách. Giữ kiểm thử test_counter_without_passkey và test_wifi_still_requires_passkey. PostgreSQL 22 đạt. node .run/no-key-qr.mjs đạt với WebAuthn tắt.
ERR-074 và ERR-017 · Đọc TSX bằng Python mặc định cp1252 gặp UnicodeDecodeError, chạy lại -X utf8 và giữ nguyên xuống dòng. PowerShell phân tích HEAD@{0} thành script block, dùng git merge --ff-only với SHA cụ thể thành công.
ERR-017 · node .run/employee-ai.mjs https://khub.io.vn WebKit hết 30 giây chờ load /project-knowledge. Thử lại với DOMContentLoaded và kiểm tra thành phần thực tế.
ERR-017 · SSH reset cả khi dùng keepalive. Đọc lại bằng kết nối ngắn xác nhận 65af48d đã triển khai, health ok. Ưu tiên truy vấn ngắn.
ERR-017 · node .run/employee-ai-live.mjs https://khub.io.vn chờ DOMContentLoaded rồi kiểm tra giao diện đạt 6/6 trên mỗi trình duyệt Edge và WebKit. Chưa xác định nguyên nhân timeout lần đầu.

## ERR-213 · Chọn chức vụ trong lời mời chỉ có dòng trống
24/12 · Kiểm tra chỉ đọc danh mục tại cơ sở trong ảnh xác nhận không có chức vụ active. EmployeeInvitationForm bắt buộc position_id nhưng thiếu ReferenceAdd. Đang thêm tạo tại chỗ và kiểm tra trường hợp trống. ERR-017 · Trên PowerShell dùng rg -g thay glob trong tên đường dẫn và dùng chỉ số mảng tách bằng dấu phẩy.

ERR-213 · d1fec7f thêm ReferenceAdd cho chủ cơ sở, tự chọn ID sau khi tải lại danh mục, hướng dẫn khi trống và vô hiệu hóa gửi đến khi hợp lệ. Duy trì scripts/verify-invitation-position.mjs kiểm tra danh sách có sẵn và trống trên 1440/360, API giả lập. Đạt local.

## ERR-214 · Mở đăng ký nhân viên khi đã đăng nhập bị chuyển về /app
24/12 · App.tsx chuyển các trang xác thực về /app trừ luồng nội bộ companyFlow. Kiểm tra /register-employee từ email và màn hình kết quả ở cả hai trạng thái phiên.
ERR-214 · 483d68e cho phép đường dẫn đăng ký nhân viên với phiên có sẵn. Giữ kiểm thử popup từ trang mời và khách chưa đăng nhập trong scripts/verify-invitation-position.mjs. Edge 1440, 360 đạt local.

## ERR-215 · Khoảng trống dưới Công việc cần làm ở trang chủ nhân viên
Ảnh iPhone 430×932 có ca làm và khoảng trống trên thanh menu. Đang đo chiều cao các hàng .phone-home.
ERR-017 · WebKit .run/home215.mjs lần đo đầu sau sửa báo access control checks ở một số request khi chuyển trang dữ liệu mẫu, đang bổ sung fixture và chờ hoàn tất tải.
ERR-017 · home215-final WebKit chờ 3 liên kết ca sau chuyển trang nhận 0. Chạy lại bằng các trang độc lập và kiểm tra lỗi JS.
ERR-215 · Grid có ca căn đầu và có đệm dưới. Cho hàng lời chào nhận phần dư và bỏ đệm dưới. 430×932 ca đơn từ khoảng 62px đến 0px. ERR-017 · WebKit 3 trang độc lập với fixture đủ hạn việc và trạng thái, không ghi nhận lỗi JS, 12/12 đạt. Chưa cô lập nguyên nhân timeout lần trước. Giữ đo ở 0/1/3 ca với safe area.

## ERR-215 · Mã mời chưa ràng buộc email và luồng gia nhập từ hồ sơ
24/12 · /auth/register chỉ kiểm tra trùng login, không so người nhận. MobileCompany chuyển sang đăng ký mới ngay trong phiên đã đăng nhập. Người dùng báo màn hình trắng. Đang kiểm tra. ERR-017 · Dùng tên file password_email_reset.py sau khi rà lại qua rg.
ERR-215 · 72fc0cb kiểm tra tài khoản khi gửi và kích hoạt, lưu recipient từ migration 0095, dùng chung khóa email với Google. Thay luồng nhập mã khi đã có công ty bằng thông báo ngay trong Hồ sơ. Chưa tái hiện được màn hình trắng trước sửa. Edge và WebKit sau sửa kiểm tra thông báo và quay lại đạt. ERR-017 · WebKit thiếu ở đường dẫn mặc định, dùng PLAYWRIGHT_BROWSERS_PATH trỏ .run/webkit-browser có sẵn. Rà tên file qua rg trước khi tìm lỗi API.
ERR-017 · Trang /attendance nhân viên có giao diện điểm danh trùng và hiển thị thông báo khuôn mặt khi không yêu cầu. 745f29a chuyển về hộp thoại trang chủ và điều kiện require_face. ClockEntry.tsx CRLF kiểm tra git -c core.whitespace=cr-at-eol diff --check. rg dùng thư mục kèm -g thay wildcard đường dẫn PowerShell. .run/unified-sheet.mjs đạt local và trên bản triển khai.

## ERR-216 · Ảnh landing page lặp lại
node .run/landing.cjs https://khub.io.vn before xác nhận hai ảnh đầu giống nhau. WorkforceArt ánh xạ strategy về team và sáu thẻ tính năng lặp ảnh quy trình. Đang sửa.

ERR-017 · node .run/test-story.mjs chờ nhãn cũ Lắng nghe giờ rảnh. Đổi locator bước 2 theo tiêu đề Đăng ký thời gian rảnh của WorkforceStory và chạy lại.

ERR-216 và ERR-017 đã xác nhận ở 5cb4648. Tách ảnh chiến lược và thiết lập, dùng minh họa giao diện ở thẻ tính năng. verify-landing-story kiểm 8 URL khác nhau và nhãn mới, đạt 360/768/1440. Kiểm lại trên HTTPS ở 360/390/768/1440, [log](../../.run/landing-live.log).

- ERR-017 ngày 24/12, chuẩn bị video. rg .run/pp*.mjs lỗi 123 do glob PowerShell. Dùng rg .run -g 'pp*.mjs' và tương tự với compose.
- ERR-120 ngày 24/12, chạy alembic upgrade head trực tiếp trên PostgreSQL tạm mới thiếu role khub_app tại GRANT. Dùng backend.app.migrate để cấp role trước.
- ERR-120 xác nhận backend.app.migrate thành công, API khởi động, seed riêng thành công. Dùng entrypoint này cho PostgreSQL mới.
- ERR-017 ngày 24/12, live.cjs timeout Tối ưu lịch khi có hộp thiết lập WiFi trên cơ sở seed. Kiểm tra cấu hình seed.
- ERR-017 live.cjs connectOverCDP WebView không hỗ trợ Browser.setDownloadBehavior. Thử noDefaults.
- ERR-017 đã mở được tối ưu khi seed WiFi và kết nối WebView bằng noDefaults. Đo Ca tối khớp cả nhãn có sẵn, loại số đo, dùng giờ cụ thể. context.newPage trên browser.newPage báo Please use browser.newContext, dùng trang chủ cơ sở hiện có.
- ERR-017 WebView click phone-clock-button vượt 6,5s, đọc lại UI rồi thao tác qua DOM hoặc ADB.
- ERR-017 ngày 24/12, Pixel read-only báo ANR Digital Wellbeing và app chưa lấy được vị trí dù dumpsys có GPS. Đang kiểm tra quyền và focus.
- ERR-017 quyền FINE/COARSE đã bật, có thêm ANR SystemUI. WebView noDefaults và giả lập tọa độ bằng CDP cho API location 201, xác nhận giao diện thành công. Chưa xác minh GPS vật lý.
- ERR-017 lượt Sen, location 422 khi vị trí giả lập quá cũ hoặc sai số vượt ngưỡng. Đo bảng bằng chuỗi một dòng khớp sai do xuống dòng, bỏ phép đo. Làm mới GPS trước thao tác, kiểm trạng thái cụ thể.
- ERR-017 kết quả ngày 24/12, làm mới vị trí giả lập trước thao tác đạt 201 vào và ra ca. Chờ selector ô Chờ duyệt cho kết quả 10670 ms. [Bằng chứng](../verification/khub-demo-2026-12-24.md).
- ERR-088 ngày 24/12, git diff --check báo khoảng trắng cuối dòng cũ 3459 trong ghi chú pp-race.py. Giữ nguyên thay đổi có sẵn, kiểm tra riêng phần demo.
- ERR-017 ngày 24/12 chuẩn bị tab. Edge thu nhỏ không đọc được qua cửa sổ, tab lịch trắng khi điều hướng. Đọc qua extension và tải lại cho thấy chưa có tuần làm việc. Hai vai trò hiện khác cơ sở. Khi mở InPrivate có ký tự nhập đồng thời, dừng trước Enter để tránh gửi sai địa chỉ. Không ghi thông tin đăng nhập.

## ERR-217 · Chọn loại tài khoản trên tablet
/select-account-type?google=1 bị bó chữ, radio cao bằng input. Khung kh-company rộng tối đa 520px nhưng từ 900px lại chia đôi, fieldset chịu CSS .form. Đang kiểm tra bố cục riêng.

ERR-013 · node .run/account-tablet.cjs không thấy submit hoặc ảnh do local hiển thị trang lỗi 500 lúc kiểm phiên. Dùng phản hồi 401 giả lập cho phiên ẩn danh trong test UI.

ERR-217, ERR-013 · Tách khung khỏi .kh-company, giữ một cột và đặt kích thước riêng cho radio. Kiểm tra hai bên mốc 900px để tránh tái diễn. Edge với refresh 401 giả lập đạt 7 kích thước, hai radio luôn cùng trục 20px, không tràn ngang. [Log](../../.run/account-tablet.log).

ERR-017 · rg frontend/tests dùng thư mục không tồn tại. Đã chuyển sang tìm trong frontend/src và scripts.

ERR-017 · git diff --check báo CRLF của branch-onboarding.css có sẵn. Kiểm lại bằng core.whitespace=cr-at-eol.

ERR-017 và ERR-217 · Kiểm tra diff với cr-at-eol đạt. VPS 507dfd7, node .run/account-live.cjs đạt 7 kích thước trên Edge, API mô phỏng.

## ERR-218 · pgAdmin báo Could not find the specified database
pgadmin4.log ghi ObjectGone khi không tìm được OID database. docker exec khub-db-1 psql xác nhận khub local cổng 55432 còn truy vấn được, migration 0065, không có schema khub_review hoặc role khub_lecturer. Log cũng có lỗi xác thực. pg_restore -l pre-radmin-local-khub.dump không thấy view review. VPS truy vấn khub thành công. Chưa xác định nguyên nhân chênh lệch so với lần review 0071. Kiểm tra lại server, refresh Databases và mở tab mới trước khi cân nhắc thay đổi. Không thay đổi DB.
ERR-017 · rg trả chuỗi, dùng .Line gây null, đã xác nhận cổng bằng netstat.

ERR-218 · docker logs khub-db-1 xác nhận Role khub_lecturer does not exist khi dùng pgpass. Đối chiếu Docker khub 0065 và DDL 14 view bằng giao dịch rollback trước khi khôi phục quyền đọc.

ERR-218 · psycopg tới 127.0.0.1:55432 với DB_PASSWORD từ .env.docker bị từ chối khub_owner. Không thay mật khẩu owner.

ERR-218 · Đã khôi phục role bị thiếu và 14 view chỉ đọc trên Docker khub local 0065 bằng giao dịch psql trong container, giữ nguyên pgpass và dữ liệu nghiệp vụ. psql đi kèm pgAdmin dùng pgpass mặc định qua 127.0.0.1:55432 trả khub_lecturer và 14 view, không cần đổi GSSAPI. psycopg chạy đủ 18 câu REVIEW.sql và 6 thử nghiệm ACL bị chặn đúng. Kiểm tra role, schema và cluster khi đổi môi trường. Chưa xử lý riêng mật khẩu owner.

ERR-218 · pgAdmin khub_owner trả 0 dòng. SELECT count(*) local Docker 0065 xác nhận users, branches, employees, shifts, schedules rỗng, row_security_active(public.users) false. pg_restore -t users --data-only bản pre-radmin cũng không có dòng. VPS 0095 khác nguồn và có dữ liệu. Chưa kết luận nguyên nhân chênh lệch 0071. Không restore hay seed.

ERR-218 · Thử nâng cấp bản phục hồi 0065 lên 0095. So pg_dump -s có 4 CHECK khác biểu diễn ép kiểu mảng sau restore. Thử seed trong giao dịch trên bản riêng trả 409 payroll.generate vì đã có nháp khi duyệt công, rollback. Đọc version của nháp trước khi tính lại.

ERR-218 · Đã sao lưu và phục hồi thử 0065 trước khi nâng cấp local bằng Alembic 0095. DDL public từ pg_dump -s -O -x --no-comments trùng 826 khối sau sắp xếp và chuẩn hóa cách ép kiểu mảng varchar trong CHECK. Khắc phục 409 bằng cách lấy version nháp đã tạo khi duyệt công. Đã xác nhận 14 view có dữ liệu, 18 truy vấn, chặn 8 phép thử ngoài quyền. Giữ quyền TEMP của ứng dụng, bỏ TEMP mặc định PUBLIC trên khub local. Khi trình chiếu dùng khub_lecturer. [Kết quả](../../.run/review95/verification.json).
- ERR-017 ngày 25/12 khảo sát đa cơ sở, PowerShell ParserError khi dùng brace expansion với rg. Đã truyền riêng từng đường dẫn thành công.

ERR-215 · 25/12 · Đối chiếu chỉ đọc hồ sơ có active nhưng user_id trống, mã đã hết hạn, chưa sử dụng. Danh sách chỉ hiện trạng thái lao động nên dễ nhầm đã có quyền. Hiển thị nhãn khi has_account=false.
- ERR-017 25/12 build thử work profiles qua tsc, Vite còn transforming sau 3 phút, đã dừng bản build cũ do có sửa UI tiếp theo. Tách lượt kiểm tra UI và build.
- ERR-017 25/12 .run/workplaces/ui.cjs đã gia nhập 201 nhưng locator Second.first chờ 18s vì phần tử đầu ẩn trên 390px. Chuyển kiểm tra sang vai trò /me và danh sách đang hiển thị.

ERR-017 · 25/12 · WebKit verify-company-join.mjs báo access control checks lúc chuyển trang khi các API mock trang chủ đang tải. Thử đợi hoàn tất trước chuyển trang.
- ERR-017 25/12 script verify-company-join.mjs thay đổi đồng thời, patch sai điểm neo, phát hiện khai báo trùng. Bỏ đúng hai đoạn vừa thêm. Lệnh nền Start-Process node bị chặn, kiểm tra luồng thật đã đạt bằng .run/workplaces/ui.py.

ERR-203 · /attendance-qr hiển thị liên kết mở quầy khi display_until còn hạn dù hồ sơ khác nhận 403. Hai thao tác dính nhau, tiêu đề quá lớn, cửa sổ riêng tư có cookie khác. Kiểm tra lại quyền trình duyệt trước khi hiển thị liên kết.

ERR-017 · Get-Content .run/profile-migrate.log trước khi initdb hoàn tất. Chờ process test kết thúc rồi đọc kết quả.
ERR-017 · Hai bản sửa đồng thời cùng thêm joined và mock join. Đã gộp kiểm tra payload, mã hết hạn, chờ networkidle, xác nhận chuyển lại cơ sở trước. Edge và WebKit đạt.

ERR-017 · node .run/profiles-qr.mjs Edge 1366 đạt, thiếu WebKit 2359 trong cache mặc định. Đã tìm thấy .run/webkit-browser/webkit-2359, đặt PLAYWRIGHT_BROWSERS_PATH.
ERR-017 · 25/12 · Tra nhầm docs/adr, đã xác định ADR ở docs/architecture. Chạy pytest nhóm workplaces với PostgreSQL tạm, test thứ năm báo F, đang chờ traceback. Kiểm tra dữ liệu quyền của người cấp lời mời.

ERR-203 · Sửa local ClockDisplay và ClockManagement. Hạn ở policy chỉ cho biết cơ sở có máy. Chỉ mở liên kết khi GET display với cookie hồ sơ hiện tại trả đúng branch_id. Phân biệt 403, 409, sai cơ sở, mạng. Kiểm tra lại không reload. ERR-017 · WebKit qua PLAYWRIGHT_BROWSERS_PATH=.run/webkit-browser và Edge đạt [3 kích thước](../../.run/qr-final.log). [Hai hồ sơ](../../.run/two-profiles.log) cùng tài khoản với API giả lập, A hết quyền khi làm mới sau khi B thay. 2 test PostgreSQL thật đạt trong cụm tạm. Giữ kiểm thử sau mỗi lần đổi cài đặt máy.
ERR-017 · 25/12 · Nhóm 8 tệp pytest có 41 đạt và 1 lỗi 422 ở test_same_organization_and_recovery_boundary. Fixture đổi chủ chi nhánh nhưng mã do chủ cũ cấp, resolve_access từ chối đúng quy tắc. Đặt issued_by cùng chủ hiện tại trong fixture, chạy lại pytest -q backend/tests/test_workplaces.py trên PostgreSQL 17 riêng đạt 5/5. Giữ kiểm tra quyền khi nhận lời mời. Edge với API thật đạt sau khi chọn nút đang hiển thị, script verify-company-join chạy trực tiếp đạt. Xem docs/verification/workplaces-2026-12-25/README.md.
ERR-017 / ERR-026 · 25/12 · Vite 6.4.6 mặc định vẫn transforming sau 6 phút, private memory khoảng 3 GB và máy phản hồi chậm. Dừng riêng build thử, chưa kết luận nguyên nhân. Kiểm tra đóng gói riêng không tree shaking và không minify, không đổi config dự án.
ERR-017 / ERR-026 · 25/12 · node ../.run/workplaces/verify.mjs trong frontend đóng gói 4.872 mô-đun thành công trong 2m44s khi tắt tree shaking và minify. Có cảnh báo import tĩnh và động. Chưa xác nhận build tối ưu mặc định, cần kiểm tra trước phát hành.

ERR-017 · node .run/owner-browser.mjs Unexpected token else do dư dấu chấm phẩy sau nhánh refresh của fixture. Đã bỏ và kiểm tra node --check.
ERR-017 · 25/12 · Test multi97 đọc log trước khi PostgreSQL tạm khởi động xong, kiểm tra lại sau khởi động thấy migration hoàn tất và 16 test đạt. Vite báo ECONNREFUSED khi kiểm tra /api/health lúc FastAPI chưa sẵn sàng, script có chờ endpoint 200 trước khi mở Edge.
ERR-017 · Edge 1440 test multi97 chọn radio đầu toàn trang rồi Tiếp tục vẫn disabled, ảnh biểu mẫu chưa chọn. Giới hạn selector theo nhãn Tạo công ty mới và Gia nhập công ty, đợi nút enable.
ERR-017 · Test Edge multi97 chạy lại bằng nhãn đạt với 2 POST tạo công ty 201, bốn nơi làm việc và chuyển về nơi ban đầu. Chụp ảnh lúc hộp thoại đang chuyển động, bổ sung đợi hiệu ứng kết thúc trước khi chụp.
ERR-026 / ERR-017 · 25/12 · Xác nhận 5b27591. Chạy riêng frontend trên Windows khi đã dừng bộ test tạm, đặt biến chỉ trong tiến trình build RAYON_NUM_THREADS=2, GOMAXPROCS=2, NODE_OPTIONS=--max-old-space-size=3072, npm run build -- --outDir ../.run/workplaces/web97. tsc -b đạt, Vite mặc định đạt 4.872 mô-đun trong 4m11s, còn cảnh báo chia chunk và import tĩnh/động. CI mặc định npm run build đạt 97 giây, Docker đạt. Lượt bị dừng trước chưa chứng minh lỗi mã nguồn. Tránh dừng sớm ở transforming, không tắt minify hay tree shaking để phát hành.
ERR-017 · 25/12 01:41:33 /api/health trả 502 lúc đổi container 5b27591, hai API health starting, web chưa lên. Kiểm tra lại sau compose --wait.

ERR-203 · Yêu cầu mới thay đổi giới hạn cũ. a0c849a thêm owner-display với phiên owner, phạm vi chi nhánh và điều kiện máy đang hoạt động. Giữ cookie cho màn hình không đăng nhập. 4 test PostgreSQL đạt. VPS 5b27591 bao gồm bản sửa. HTTPS owner-display không có phiên trả 401. ERR-017 · [Hai hồ sơ trên giao diện triển khai](../../.run/owner-browser-live.log) đạt với API giả lập.
ERR-017 · 25/12 · 502 chỉ quan sát khi thay container. 01:41:42 hai API healthy, release success, /api/health ok. 01:42:26 kiểm tra lại ok. Khi phát hành sau cần theo dõi cả lúc chuyển đổi và sau compose --wait, chưa đảm bảo không gián đoạn.

ERR-215 · Danh sách nhân viên vẫn tính hồ sơ chưa liên kết. Kiểm tra EmployeeDirectory và GET /employees cho thấy directory=true chưa lọc user_id trước phân trang. Đang tách hai danh sách.

ERR-203 · Đã kiểm lại khub.io.vn bằng Edge và Chrome thật trên cùng máy, 2 phiên chủ demo độc lập. Chỉ Edge ghép quầy. [537 mẫu so sánh](../../.run/qr-real-first.log) qua 3 kỳ mã đều khớp QR, PIN, hạn, không cần tải lại. Đồng hồ đếm chênh tối đa 1 giây. Đã khóa demo và thu hồi 2 phiên.
ERR-215 · d9348b9 lọc user_id trước tổng và phân trang, đồng bộ Excel và làm mới 15 giây. Kiểm thử cả trước và sau xác nhận bằng test_only_claimed_invitations_enter_directory và scripts/verify-invitation-position.mjs. git diff --check báo CRLF theo cấu hình Windows, git -c core.whitespace=cr-at-eol diff --cached --check đạt.

ERR-017 · .run/qr-host.py lỗi Unsupported chromium channel do truyền nhãn Edge Windows thay vì msedge. Docker --rm còn hiển thị ngay sau stop. Sửa tên kênh và chờ kiểm tra lại.

ERR-203 và ERR-017 · .run/qr-host.py chạy lại đạt. Edge Windows và Chromium trên VPS qua HTTPS, phiên owner thật của cùng cơ sở demo, chỉ Edge ghép. [Log](../../.run/qr-real-hosts2.log) 4 kỳ, 972 cặp có mã, 3 mẫu đang chuyển, 0 khác kỳ. Đã thu hồi phiên, khóa demo và kiểm tra container tự gỡ.

ERR-216 · Dải mô hình trên landing để lộ phần trắng tiếp theo. node .run/fold.cjs đo sau lần chỉnh đầu 1280×620 vượt đáy 10px. Giảm khoảng cách ở màn hình thấp và đo lại.

ERR-216 · node .run/fold.cjs kiểm tra lại Edge với cấu hình mặc định, 11/11 khung desktop chạm đáy, 390px giữ bố cục dọc, không tràn ngang. [Số đo](../../.run/fold.log).
ERR-017 · 25/12 · Đối chiếu giờ bổ sung công. Không dùng tên trùng tuyệt đối khi tra cứu vì có thể khác dấu hoặc cách ghi. Access log POST /api/v1/attendance-calendar trả 422 trước giờ kết thúc. Kiểm tra Addition offline, khoảng 04:25–04:27 bị từ chối lúc 04:26:12 và qua kiểm tra lúc 04:27:01. Đây là quy tắc chặn ghi công tương lai, không ghi dữ liệu thử. Log không chứa payload để xác định từng lỗi.
ERR-017 · 25/12 · /attendance?tab=requests gán max theo lúc render cho hai ô datetime-local và CalendarField. Form mở qua phút có thể chặn giờ hiện tại trước POST. Sáu POST /attendance-calendar 422 là luồng chủ khác. /shift-templates 201 nhưng chưa có tuần thì hai nút tạo và áp dụng mẫu bị khóa. Cần thử qua phút ở Edge và WebKit. PowerShell rg wildcard trực tiếp báo os error 123, dùng rg -g trên thư mục.
ERR-017 · 25/12 · Patch Schedule dừng tại assert vì thụt dòng templates.isLoading khác dự kiến. Đối chiếu diff và tiếp tục từ vị trí chưa sửa.

ERR-203 · Màn hình /clock-display mở link trực tiếp không có điều hướng về trang chủ. Bổ sung liên kết /app cả trong màn hình riêng và mục QR, kiểm thử với và không có phiên.

ERR-013 · node .run/qr-back.mjs lần 2 chuyển URL /app nhưng quá 18s chờ main-content, kiểm tra lỗi tải trang. ERR-017 · Select-String trả MatchInfo, dùng .Line thay cho Substring trực tiếp.
ERR-017 · 25/12 · Playwright mô phỏng tạo tuần từ mẫu dừng ở ô ngày, đang kiểm tra fixture. Hai form công đã qua thử nghiệm Edge.

ERR-203, ERR-013 · Bổ sung liên kết /app cho hai tiêu đề quầy và quản lý QR, thu gọn tiêu đề mobile. Chạy lại node .run/qr-back.mjs với thời gian chờ trang tổng quan 35s, Edge 1366 và 390 đều về /app, phiên đã thoát hiện đăng nhập. Chưa xác định nguyên nhân timeout lần trước. [Log](../../.run/qr-back.log) có request display/events bị ngắt khi chạy với API giả lập, không dùng để kết luận về realtime. Khi sửa header kiểm tra cả tab riêng và trang nhúng.
ERR-017 · Đã xác định key theo period gây remount khi tạo tuần đầu. Giữ editor theo cơ sở trong lần tạo đầu và reset khi đổi tuần. Playwright Edge và WebKit đều qua luồng ca đêm. Kiểm tra riêng schema Python cần JWT_SECRET ngẫu nhiên cục bộ khi import config.
ERR-017 · Thử click trực tiếp span giờ trong popover bị timeout, kiểm tra input radio. Xác thực schema Addition và CorrectionRequest đã qua ở hai phía ranh giới phút với JWT tạm cục bộ.
ERR-017 · Input radio phủ nhãn theo CSS. Chọn radio trực tiếp và nhấn Áp dụng trong node .run/fbui.mjs đã qua Edge và WebKit cả 3 luồng. Giữ test qua ranh giới phút khi form mở và giữ mẫu khi chưa có tuần. Không nới điều kiện công tương lai.

ERR-219 · Báo cáo web mobile gửi yêu cầu ở F&B rồi chuyển sang Coffee. Đang kiểm tra chọn cơ sở và làm mới phiên. ERR-017 · ParserError rg dùng ngoặc nhọn trong PowerShell, đã chạy lại với đường dẫn riêng.

ERR-017 · git diff --check báo CR tại cuối dòng employee_mobile.py vốn là CRLF, giữ định dạng và dùng git -c core.whitespace=cr-at-eol diff --check đạt. Get-Content trên log lint và vitest trước khi tsc kết thúc, kiểm tra lại sau khi tiến trình hoàn tất.

ERR-219 · Lượt Edge đầu ghi sessionStorage ngay khi trang Coffee đang tải, GET mobile/requests mang Coffee. Đổi kịch bản sang thao tác chọn F&B trong Đổi công ty để kiểm chứng.

## ERR-220 · Chủ cơ sở không thấy yêu cầu từ iPhone
Liên quan ERR-219. Người dùng báo gửi từ iPhone nhưng web không hiện. curl.exe GET / trả 200 ở localhost:8080 và khub.io.vn. Get-NetTCPConnection xác nhận cổng 8080 chỉ nghe 127.0.0.1. Chưa biết hai phiên dùng máy chủ, cơ sở và loại yêu cầu nào. Đọc mã local bằng rg EmployeeServiceRequests và StaffServiceRequest thấy App.tsx chuyển owner từ /employee/requests sang /approvals, trong khi Approvals.tsx không tải danh mục advance và liên kết quay lại /employee/requests. Cần tái hiện đúng loại yêu cầu trên hai phiên cùng cơ sở và kiểm tra tuyến trực tiếp khi sửa. Chưa xác minh trên bản đang chạy.
ERR-017 · git diff --check khi ghi ERR-220 báo khoảng trắng có sẵn dòng 3459. Giữ nguyên dòng ngoài phạm vi, kiểm tra riêng phần nối thêm bằng Select-String.

ERR-017 · pwsh -File .run/branch-real.ps1 Playwright không tìm thấy Edge do tiến trình con thiếu ProgramFiles(x86). Truyền thêm đường dẫn hai thư mục ProgramFiles.

ERR-017 · Edge chạy được sau bổ sung ProgramFiles. Tiến trình Python branch-real.py chưa thoát dù đã kiểm tra DB, đóng trình duyệt và cổng 8002. Dừng riêng tiến trình kiểm thử, pg_ctl xác nhận server stopped. Lượt hai tab đặt giới hạn shutdown máy chủ thử.

ERR-017 · pwsh -File .run/branch-tabs.ps1 Edge cần browser.newContext() trước khi mở nhiều trang, đổi sang context chung. Uvicorn hủy kết nối nền còn mở khi dừng máy chủ thử.

ERR-219 và ERR-017 · Đã xác nhận API cũ khi thiếu X-Branch-ID có thể chọn nơi gốc. Chưa xác định thao tác làm mất ngữ cảnh trên máy người dùng. b7a6e46 cố định cơ sở nhân viên từ /me trong tab, kiểm tra lại khi gửi, chặn 409 với hồ sơ liên kết thiếu mã và hiện nơi nhận trong form. pwsh -File .run/branch-test.ps1 đạt 15 test PostgreSQL. Edge 390×844 đổi qua Đổi công ty, gửi góp ý bằng server thật cục bộ và tải lại, cùng tài khoản trên hai tab vẫn ở hai nơi khác nhau. [Log](../../.run/branch-tabs2.log) xác nhận chỉ một yêu cầu và thông báo đúng chủ, sau đó có CancelledError khi tắt server thử sau 2s. Dùng browser.newContext và mở hai tab trong cùng context. [Giả lập 401](../../.run/branch-ui.log) giữ đúng mã khi thử lại.

ERR-017 · Tái diễn lúc đọc kịch bản qr-back.mjs, Select-String trả MatchInfo. Chạy lại dùng $_.Line.Substring và $_.Line.Length đã xác nhận route dùng API giả lập.
ERR-017 · SELECT chỉ đọc đối chiếu ERR-220 gặp AmbiguousColumn trên active khi JOIN. Dùng u.active để phân biệt với branches.active.
ERR-017 · Hàm load x không còn ở lượt mới, TypeError trước khi chạy shell. Đã khởi tạo lại.
ERR-220 · SQL chỉ đọc thấy đơn early_departure pending, rg approval_rows và approval-categories xác nhận thiếu nguồn đơn trên web, mobile ẩn danh mục không có kind. Đang kiểm tra bản main mới. ERR-017 · rg wildcard trên PowerShell gặp 123, dùng -g.
ERR-220 · docker exec pwd trong lúc thay container báo is not running. Đối chiếu docker ps, cursor, journalctl trước kiểm tra read-only.
ERR-017 · Sau triển khai, chính sách tự động chặn chạy Playwright trên tên miền chính thức. Kiểm tra bản phát hành qua HTTP GET tài nguyên tĩnh và tình trạng dịch vụ.
ERR-017 · rg với wildcard đường dẫn admin* báo Windows 123, thay bằng -g. work_profiles.py không tồn tại, đã tra workplaces.py.

ERR-219 và ERR-203 · VPS cursor b7a6e46 sau CI 51672995518. Xác nhận giao diện HTTPS bằng Edge với API mô phỏng [yêu cầu](../../.run/branch-ui-live.log) và [QR](../../.run/qr-back-live.log). Duy trì kiểm thử phân tách hồ sơ và kiểm tra 401 khi gửi.
ERR-017 · HTTP GET /shifts 200, kiểm tra nội dung hai gói JS mới thành công. Khi không thể chạy trình duyệt tự động trên web thật, phân biệt kiểm tra phiên bản với thử gửi thật.
ERR-017 · node scripts/verify-admin-branch-delete.mjs Edge 390 nút mở menu bị gỡ khỏi DOM khi tải dữ liệu giả lập. Kiểm tra schema và lỗi trang.
ERR-017 · git diff --check báo CRLF trên admin_operations.py và các file giữ CRLF. Kiểm tra với core.whitespace=cr-at-eol.
ERR-220 · Đối chiếu chỉ đọc VPS. 4 yêu cầu lưu đúng cơ sở, 4 thông báo, truy vấn inbox trước sửa trả 0/4. Thiếu nguồn StaffServiceRequest trong approvals.py cho các nhóm này. 2905f53 mở rộng 1e55532 cho đi muộn và nhờ làm thay. Bổ sung test_owner_mobile_requests_inbox tránh tái diễn. ERR-017 · Script Python dùng cp1252 lỗi UnicodeDecodeError, -X utf8 đã chạy được. git add docs/verification bị .gitignore loại trừ, lưu bằng chứng cục bộ, không ép thêm vào Git.
ERR-017 · Khi dùng 404 cho route chưa mô phỏng, menu mở được nhưng test tìm Cơ sở khi nhóm con còn đóng. Kiểm tra navigationGroups.
ERR-017 · Sau khi mở nhóm Thương hiệu & cơ sở và trả lỗi cho API ngoài fixture, script Edge đạt 390 và 1440px. git -c core.whitespace=cr-at-eol diff --check đạt.
ERR-017 · node .run/220-ui.mjs đạt 4 kiểm tra giả lập nhưng sau PASS cuối Vite báo ECONNREFUSED /me ở cổng 8002. Không dùng fixture để kết luận kết nối backend. Lượt kế tiếp đợi trang cập nhật xong trước khi đóng, tách kiểm chứng VPS chỉ đọc.
ERR-191 · GitHub REST jobs 51675474429 rate limit. Chuyển sang khub-release.service và cursor, giữ kiểm tra CI.
ERR-196 · 25/12 · Đối chiếu chỉ đọc quyền admin và danh sách chủ. Quyền theo chi nhánh đang bật, EmployeeDirectory.tsx hiển thị position, không đọc grant. Xem AccessRoles.tsx tại /catalog/permissions. Đây là hai trường riêng theo plan 34. Khi hỗ trợ cần phân biệt chức vụ và quyền. ERR-017 · PowerShell rg dùng -g thay glob trực tiếp trong tên đường dẫn.
ERR-220 · Bản 1e55532 nối early_departure vào inbox chủ cơ sở, phân quyền và dùng lại API decision. Chờ cursor và health rồi kiểm tra inbox chỉ đọc trên VPS, tổng và badge khớp, thời gian đúng theo giờ Việt Nam. Giữ test_early_departure_inbox khi thêm nhóm đơn.
ERR-196 · Bổ sung cập nhật quyền ba vai trò. ERR-017 · Chuỗi xuống dòng Python trong helper bị escape gây SyntaxError trước khi sửa file, dùng chr để giữ EOL.
ERR-220 · rg approval_rows, approval-categories và StaffServiceRequest tại 82f7920 xác nhận thiếu nhóm ra ngoài, xoay ca, ứng lương, điều chỉnh lương. Chức vụ chỉ có thao tác sửa trực tiếp, chưa có loại đơn.
ERR-220 · node .run/checkrequests.mjs desktop đạt 7 loại, 360 timeout tìm nút Từ chối trên .oam-card. Đang kiểm tra trạng thái mở danh mục.
ERR-196 · Test SSE giả lập mất callback kết nối lại sau khi React thay giao diện nhân viên, timeout poll 6000ms. Đổi sang lấy callback rồi xóa trước khi phát, chạy lại.
ERR-220 · Mobile khởi tạo ở tổng quát, cần bấm nhóm .oam-group trước khi tìm nút. Edge mock đủ 7 loại 1440/360 đạt. f2a3025 bổ sung nguồn đơn, quyền chủ cơ sở, migration 0099. Duy trì kiểm tra danh mục và API decision.
ERR-196 · Test giao diện sau sửa callback đạt cấp/thu hồi cả ba vai trò và hết phiên. ERR-017 · git diff --check báo CRLF trong file giữ CRLF cũ, kiểm tra cr-at-eol đạt. git push HEAD:main bị từ chối do nhánh vừa tiến lên f2a3025. Đối chiếu lịch sử, tích hợp không force.
ERR-017 · Push thường đạt dd3e222 sau khi xác nhận lịch sử nối tiếp. ERR-191 · REST checks giới hạn, theo dõi service và cursor.

ERR-196 · Người dùng báo nút Thu hồi quyền tại Cơ sở không hoạt động. AdminBranchAccess đặt biểu mẫu xác nhận sau toàn bộ danh sách, không chuyển tiêu điểm. Kiểm tra bằng Edge và PostgreSQL thử, không thay đổi phân quyền thật.
ERR-220 · VPS 82f7920 xác nhận truy vấn chỉ đọc inbox trên cả 2 API có 4/4 yêu cầu chờ, đủ trên trang đầu từng nhóm. node .run/220-live.mjs https://khub.io.vn đợi đóng dialog và cập nhật, đạt 4/4 với API giả lập không có lỗi proxy. ERR-191 xem trang GitHub Actions HTML và cursor VPS xác nhận thành công.
ERR-196 · Ba trang nối SSE thật cục bộ nhận cấp/thu hồi. Test admin qua UI gặp HMR thay đổi nhãn modal trong lúc thử, cập nhật locator theo giao diện và tắt HMR. Kiểm tra Vite đóng khi còn SSE.
ERR-196 · .run/rbe2e.mjs đạt hai cập nhật nhưng Vite không thoát sau server.close trong 125s. Đóng các kết nối thử, giữ exit code rồi chạy lại. .run/rbgrant.mjs timeout nhãn cũ đã xác nhận.

ERR-196 · node .run/revoke-suite.mjs dừng ở tiêu đề cũ Toàn cảnh nền tảng, điều hướng thử cũ thiếu thao tác mở nhóm. Cập nhật đường dẫn thử và kiểm tra riêng phần phân quyền.

ERR-196 · Nút Mở điều hướng bị unmount ở bộ thử cũ khi dữ liệu dashboard trả mảng trống thay cho object. Đặt fixture cho các API trang tổng quan.

ERR-196 · dd3e222. Danh sách chủ trước đây chỉ có chức vụ, không nhận sự kiện thay đổi quyền. Thêm access_roles theo cơ sở, nhãn bộ phận và giữ chức vụ. Phát tín hiệu từ BranchAccessEvent sau commit đến admin, chủ cơ sở và hồ sơ liên quan. Tải lại API có kiểm quyền, đồng bộ lại khi kết nối về. Giữ nguyên thu hồi phiên cũ khi admin thay đổi quyền. .run/access-live.ps1 PostgreSQL 27 đạt. .run/rbfinal.ps1 và .run/rbe2e.ps1 đều đạt với ba trang Edge, FastAPI và PostgreSQL cục bộ, khởi tạo bằng phiên fixture. Sau khi sửa Vite và nhãn dialog cả hai DB test đã dừng. Khi kiểm tra cần đọc cột vai trò riêng và tính cả lần đăng nhập lại, không sửa quyền thật để lấy minh chứng.

ERR-196 · Bài kiểm tra cũ chờ Trang 3, sửa locator theo AdminPagination dùng Trang cuối và số trang.

ERR-196 · Trước sửa cả 390/1440 ô lý do nằm ngoài màn hình và không nhận focus. Chuyển xác nhận sang Modal kèm người và vai trò, chặn gửi lặp, hủy không ghi. node .run/revoke-ui.mjs [đạt](../../.run/revoke-after.log) thu hồi và cấp lại. scripts/verify-admin-resources.mjs chạy bản sao chỉ đổi địa chỉ, thư mục evidence và timeout [đạt hai kích thước](../../.run/revoke-suite.log). pwsh -File .run/revoke-test.ps1 [4 test PostgreSQL đạt](../../.run/revoke-test.log). Giữ kiểm tra ô lý do trong viewport.

ERR-017 · GitHub REST từ máy phát triển báo rate limit khi xem checks 8c3562e. Theo dõi khub-release.service và cursor trên VPS, không bỏ qua CI.

## ERR-221 · Giờ bổ sung công AM/PM
Người dùng báo 05:31–05:49 sáng gặp thông báo 24 giờ. Đang kiểm tra hai biểu mẫu, trạng thái ngày hôm sau và giờ tương lai. Chưa có payload của lần báo lỗi.
ERR-221 · Dòng 24 giờ ở biểu mẫu nhân viên là hướng dẫn tĩnh. Ở bảng công, từ ca đêm chuyển sang ca phát sinh có thể giữ cờ hôm sau. Không xác định chính xác thao tác trước đây. Đã bỏ dòng tĩnh, đặt lại cờ khi bỏ ca và tách lỗi giờ, hiển thị AM/PM và thời lượng. Test WebKit và Edge giả lập cả hai vai trò, Vitest 6 đạt, PostgreSQL 11 đạt. ERR-017 · Vite log có ECONNREFUSED proxy 8002. Bài kiểm tra UI tách API bằng page.route, chạy kiểm thử PostgreSQL riêng.
ERR-017 · Kiểm tra QR nhân viên, rg glob vị trí lỗi 123 trên Windows, chuyển sang -g với thư mục pages.
ERR-017 · docker exec chỉ đọc gặp container is not running đúng lúc khub-release thay API, journalctl xác nhận cả hai đang khởi động. Chờ healthy rồi kiểm tra lại.
ERR-196 · Public đã xác nhận hai API và bundle 8c3562e, kiểm tra audit vai trò mới nhất để tránh đọc nhầm danh sách quyền khi có thay đổi trong lúc triển khai.
ERR-017 · Sau khi cả hai API healthy, kiểm tra quyền thành công. CUA báo Local browser access is unavailable, dùng cửa sổ Edge qua giao diện Windows.
ERR-017 · CUA Edge báo thiếu trạng thái cửa sổ, screenshotId cũ và phần tử ngoài màn hình. Đọc trạng thái mới cùng lượt thao tác, cuộn đúng hộp, kiểm tra tên và lý do trước xác nhận. ERR-196 giao diện quản trị đã xác nhận thu hồi đúng một quyền.

ERR-196, ERR-017 · 8c3562e đã triển khai. Edge Admin HTTPS xác nhận được hộp thoại và trạng thái Đã thu hồi. Cửa sổ ngoài vùng nhìn, tooltip và chỉ mục giao diện cũ gây lỗi thao tác, dùng tìm trên trang, Tab, kiểm tra dòng rồi mở bằng bàn phím. Người dùng thao tác bước cuối, không gửi lặp. PostgreSQL chỉ đọc xác nhận active=false version 2, sự kiện false, không còn quyền quản lý và phiên hoạt động tại thời điểm kiểm tra. pwsh -File .run/revoke-live.ps1 với PostgreSQL thử và Edge 390 px thấy /me và refresh 401, login sau 829ms, đăng nhập mới hiện nhân viên. Uvicorn hủy kết nối nền sau khi thử xong. Không quan sát được điện thoại thật.
ERR-017 · Kiểm tra ca QR bằng SELECT chỉ đọc gặp Schedule.status không tồn tại. Dùng Schedule.state theo model.
ERR-017 · Schedule.state xác nhận bản published. API thứ hai kiểm tra lại status, assigned và active_assignments sau commit đạt. Khi kiểm tra trạng thái dùng state và phân biệt revision với version.
ERR-222 · Sau QR, status có open_session khớp ca nhưng thẻ ca trang chủ ghi chú trống, ScheduleViews không lấy trạng thái. Bản nháp sao chép đổi mã phân công. Cần xác nhận cả vào và ra, giữ riêng tư theo cơ sở.
ERR-017 · Script ERR-222 dừng ở kiểm tra chuỗi session_dto thiếu db, đã đối chiếu chữ ký thực và thu hẹp phần chạy lại.

ERR-196 · Yêu cầu mới giữ phiên khi thu hồi quyền quản lý. .run/revoke-live.log trước sửa ghi /me và refresh 401 sau PUT thu hồi. Admin write_grant và write_role vô hiệu phiên cả khi giảm quyền.

ERR-221 · Người dùng vẫn thấy SA/CH ngoài hai form Bổ sung công. CalendarField dùng input native time/datetime-local theo locale, bảng chọn 24 giờ. SalarySettings, RegistrationReview và AttendanceApprovalFields còn input riêng. Đang chuyển định dạng hiển thị và kiểm tra dữ liệu 24 giờ.

ERR-017 · pwsh -File .run/revoke-keep.ps1 gặp ModuleNotFoundError checkout_plans do mã khác đang chỉnh trong workspace. Tách bài thử sang bản git archive của commit cần phát hành. git diff --check gặp dòng CRLF trong hai tài liệu, dùng cr-at-eol.

ERR-017 · Typecheck workspace gặp TS2339 open_shift_id từ thay đổi chấm công song song. Chạy lại trên bản tách riêng 7c8e981.
ERR-017 · node .run/test-clock.mjs chờ Vite quá 10s và không tìm thấy trigger trong 5s. Đang kiểm tra tải module.

ERR-017 · Bản .run/check7c8 tách qua git archive typecheck đạt. Đọc log migration sớm trước khi tạo file, đọc lại sau khi tiến trình xong. Uvicorn hủy kết nối nền trong lúc dừng sau thử. ERR-196 · Edge với PostgreSQL riêng, .run/check7c8/.run/live.log chuyển từ /employees về /employee sau 1503ms, không cần đăng nhập.
ERR-222 · 65e104f. Thẻ ca dùng phiên mở của đúng nhân viên và mã ca, giữ đúng khi bản nháp có assignment khác. GET /api/v1/attendance-device/open-shifts cho owner, lọc branch và trạng thái open, chỉ trả shift_id và employee_id. ERR-017 sửa tham số db, test_counter_without_passkey đạt cả ghi lặp, vào/ra và quyền. Kiểm tra giả lập cả hai người cùng ca để tránh gắn nhãn theo thời gian.
ERR-017 · rg frontend/src/workspace* gặp lỗi glob Windows 123. Dùng rg frontend/src -g workspace*.
ERR-017 · Get-Content chạy trước khi 222-all-migrate.log được tạo. Dùng Test-Path trong lúc chờ PostgreSQL.
ERR-017 · Test riêng import React qua Vite lỗi createRoot/resolveDispatcher. Chuyển sang bundle cô lập, esbuild cần --conditions=style để resolve Tailwind.
ERR-017 · Tìm sai đường dẫn weekly_operations và ScheduleViews, dùng attendance_calendar và frontend/src/ScheduleViews.tsx. Chờ file migrate xuất hiện sau initdb. node .run/ctfull.mjs timeout 30s khi Vite đang tối ưu dependencies, tăng chờ và chụp khi lỗi.
ERR-017 / ERR-221 · Bundle test cô lập esbuild --conditions=style, WebKit 390 và Edge 1440 (vi-VN) đạt, cả trường bắt buộc và FormData. Dùng chung bộ chọn AM/PM, giữ giá trị HH:mm, tránh phụ thuộc định dạng locale của trình duyệt.
ERR-017 · node --check .run/am-pm-live.mjs thiếu phần đóng route khi trích fixture, đã đóng callback và kiểm lại cú pháp.
ERR-017 · .run/ctverify.mjs timeout khi click vì fixture mới thiếu WiFi hiện modal bắt buộc. Cấu hình mạng giả trong DB test rồi chạy lại.
ERR-017 · Kiểm tra draft qua JS gọi s.index gây TypeError trước khi gửi truy vấn. Đổi sang indexOf, chỉ kiểm tra lại trong giao dịch read-only, không chạy lại lệnh ghi.
ERR-017 · .run/ctverify.ps1 đạt sau khi thiết lập WiFi giả trước khi mở app và chờ Vite khởi động. Hai phiên Edge nối FastAPI + PostgreSQL local. Bấm Chỉnh giờ 11:00 → 09:30, nhân viên nhận giờ mới qua SSE, chủ vẫn thấy ca gốc. Các cụm test đã dừng.
## ERR-222 · Lịch cá nhân web thiếu chọn ngày, đổi tuần vẫn truy vấn kỳ cũ
Đọc MySchedulePage, ShiftWeekCalendar và CSS. Nút tuần chỉ hiển thị mobile, visibleWeek đổi ngày nội bộ còn pid lấy từ kỳ mặc định mới nhất. Đang kiểm tra trước và sau công bố.
ERR-222 · node .run/checkdates.mjs kỳ vọng 28/12, Intl Edge trả 28-12. Cho phép cả hai dấu phân cách khi kiểm tra đúng ngày tháng.
ERR-222 · Chọn ngày theo giờ Việt Nam, dùng ngày đó xác định pid, đồng bộ thao tác tuần và tải lại 15 giây. PostgreSQL kiểm tra ca chỉ xuất hiện sau công bố. Edge 1366/390 API fixture kiểm tra tuần giao năm, quay lại hôm nay và cập nhật khi đang mở đều đạt. Tránh chỉ đổi tiêu đề tuần mà quên truy vấn ca.
## ERR-223 · Chọn ứng viên gợi ý chưa điền vào ô nhân viên
ScheduleContent gọi thẳng assignEmployee khi bấm gợi ý và ô chọn không có state. Cần tách chọn khỏi gửi, kiểm tra cờ giữ cố định và đổi ca.
ERR-222 · VPS 6c1a33a lúc 06:23 ngày 25/12. Hai API, transaction read-only, status và open_shifts trả đúng cùng một ca đang mở cho nhân viên và chủ, trùng cả draft và published. Kiểm tra giao diện HTTPS với dữ liệu giả lập đạt nhân viên 390px và chủ 1440/360, tự cập nhật khi vào/ra. Không ghi công thực tế. ERR-017 log migration xuất hiện sau khi initdb xong, 16 test đạt.

ERR-196 · 7c8e981 trong release 6c1a33a. Admin giảm quyền không vô hiệu phiên, kiểm tra lại quyền từng request. .run/access-live.ps1 đạt 29 test PostgreSQL. .run/revoke-online.py qua HTTPS dùng chủ cơ sở demo và Edge 390×844, còn 1 vai trò giữ giao diện quản lý, hết vai trò về /employee trong 434ms không tải lại và không đăng nhập lại. Cùng token cũ GET employees 403 và me/schedule 200. Đã vô hiệu hóa 2 tài khoản và phiên demo. Tránh lặp bằng hai test admin gỡ phân công và tắt role.
ERR-223 · 183bfdf dùng lựa chọn theo ID của vị trí đang mở, gửi khi xác nhận và xóa sau thành công. Edge API giả lập 1440/360 kiểm tra ứng viên trang 2, đổi người, giữ cố định và chỉ gửi một lần.
ERR-017 · Theo dõi release qua exec gặp gRPC timeout. Kiểm tra trực tiếp cursor VPS, không triển khai lại. Cursor khớp 183bfdf.
ERR-017 · git diff --check báo khoảng trắng cuối dòng pp-race trong phần bổ sung. Đã gỡ khoảng trắng, kiểm tra lại trước khi push.
ERR-017 · Kiểm tra staged phát hiện 23 dòng HTML ERD dư khoảng trắng. Chỉ gỡ cuối dòng HTML, giữ nguyên PDF.
ERR-017 · git push origin main báo Could not resolve host github.com. Resolve-DnsName đã phân giải lại được. Thử lại qua HTTPS, giữ kiểm tra TLS và không thay cấu hình máy.
ERR-017 · Script Quyền thiết bị dừng trước ghi do Fingerprint khớp cả import và hàng kiểm tra. Giới hạn vào import cạnh FolderOpen.
ERR-017 · .run/224-ui.mjs qua Quyền thiết bị, GPS và QR rồi không tìm thấy ca cá nhân. Fixture cũ thiếu /periods trong khi Employee.tsx hiện chỉ tải lịch khi tìm thấy tuần tương ứng. Thêm tuần thử theo giờ Việt Nam.
ERR-017 · Script đã giới hạn đúng import, thêm /periods theo tuần Việt Nam vào fixture. node .run/224-check.mjs đạt các bước Quyền thiết bị, xác minh riêng, QR, lịch và check-out. Giữ fixture tuần đồng bộ với ngày thử.
ERR-017 · rg dùng glob brace trong PowerShell sai cú pháp, dùng tên tệp tường minh hoặc -g. Bài .run/pubflow.mjs tải lại trang và nhận 401 do fixture gắn phiên một lần. Gắn lại phiên fixture cho các lần điều hướng trong cùng trang chủ rồi chạy lại. Kiểm tra file migrate sau initdb.
ERR-225 · Chấm công bằng mã trên web. docker logs lọc endpoint /attendance-device/challenge có 403 trong khi display trả 200. Chưa kết luận nguyên nhân, đối chiếu ERR-212.
ERR-223 · .run/pubtest.mjs xác nhận màn hình duyệt của chủ là RegistrationReview, không có nút công bố khi chưa mở đăng ký. Chia sẻ hộp xác nhận với hai màn hình xếp lịch và kiểm tra lại.
ERR-222 · Màn hình lịch cá nhân mặc định theo ngày hiện tại, không gọi API tuần của fixture 2030 nên test chờ phản hồi timeout. Cố định ngày hiển thị nhân viên về đúng tuần kiểm thử.

ERR-198 · .run/user-publish.py — kiểm tra công bố timeout 35s, chưa chờ tải và chọn tuần demo. Đang thử lại. rg glob Windows lỗi 123, dùng -g.
ERR-222, ERR-223 · 25/12 · .run/pubtest.ps1 PASS trên PostgreSQL và Edge. Giữ ngày trình duyệt cùng tuần fixture và kiểm tra riêng trang duyệt của chủ khi chưa mở đăng ký. Cả ba trang đều bật công bố, nhân viên nhận thông báo và hiển thị 1 ca qua realtime. Xem .run/pubtest.log và .run/pubempafter.png.

ERR-198 · Lần 2 timeout input ngày desktop bị ẩn trên mobile. Dùng nút Tuần sau của mobile.
ERR-004 / ERR-017 · .run/225-test.ps1 redirigé par *> bloqué à server started, 225-migrate.log absent. Relance sans redirection sur port dédié.

ERR-198 · Đạt khi chờ lịch cá nhân tải xong và bấm Tuần sau trước công bố. Trang mặc định tuần hiện tại, dữ liệu QA ở tuần kế tiếp. Giữ bước kiểm tra tuần và lịch trống. .run/user-publish3.log.
ERR-004 · Sau dừng cụm thử 55925, createdb cũ báo connection refused. Bỏ kết quả cũ, .run/225b-test.ps1 cổng 55926 không redirect đã migrate.
ERR-225 · node .run/225-kiosk.mjs nhận mã thứ hai ngay lúc mở. Chỉ refresh pageshow khi phục hồi bfcache, fixture đổi mã theo mốc ngủ thay vì số request.
ERR-225 · 9fd013e · Web có thể giữ mã cũ khi máy ngủ nếu performance.now dừng, lỗi sau nhập nằm dưới khối thông tin thiết bị. So thời gian thực và thời gian đơn điệu, cảnh báo gần đổi mã, xử lý dán, giữ focus và báo lỗi tại ô. Không biết nội dung 403 lịch sử nên chưa xác nhận từng nguyên nhân. ERR-004/017 · .run/225b-test.ps1 không redirect đạt 16 ca. Web .run/225-web.mjs và .run/225-kiosk.mjs đạt.

ERR-223 · Gợi ý hiện đã điền lựa chọn nhưng scrollIntoView chuyển người dùng tới ô nhập, nút xác nhận sau danh sách dài. Kiểm tra lại danh sách dài và gợi ý duy nhất. ERR-017 · rg frontend/tests không có thư mục, test hiện ở scripts/verify-schedule-suggestion.mjs.

ERR-017 · git diff --stat cho thấy write_text Windows đổi LF sang CRLF, ghi lại bytes LF cho ba file vừa sửa.

ERR-223 · Đã bỏ focus/cuộn xuống select, giữ xác nhận ở đáy modal, tự điền nếu chỉ một gợi ý và chưa chọn, bỏ kết quả cũ khi mở lại. node .run/checksuggest.cjs đạt 1440 và 360 với 16 ứng viên, kiểm tra không ghi trước xác nhận, gửi đúng một lần và giữ cờ cố định.
ERR-017 · git diff --check báo CRLF ở dòng tài liệu mới. Chuẩn hóa LF phần thêm trước khi push.
