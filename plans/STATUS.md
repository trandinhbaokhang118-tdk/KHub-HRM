## ERR-223 · Chọn nhân viên khi phân công
node .run/checksuggest.cjs chạy [kiểm thử Edge](../scripts/verify-schedule-suggestion.mjs) với API giả lập, đạt 1440×720 và 360×720, kể cả phản hồi muộn khi mở lại. npm run typecheck, ESLint Schedule.tsx và git diff --check frontend scripts đạt. Chưa triển khai VPS. Bước tiếp theo kiểm thử trên demo khi triển khai.

## Kiểm tra hiển thị lịch công bố · ERR-198
PostgreSQL VPS chỉ đọc đối chiếu my_schedule tuần 21/12/2026 khớp 2 ca của 1 nhân viên. .venv/Scripts/python.exe -u .run/user-publish.py trên HTTPS với hai phiên Edge mobile demo riêng, cùng chọn tuần sau. [Log](../.run/user-publish3.log) ghi nhận 4 ca, mỗi người 2 ca và 1 thông báo, không reload, đã khóa demo. Khi kiểm tra lịch tiếp theo chọn đúng tuần đã công bố. [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md).

## ERR-196 · Đồng bộ khi rút quyền quản lý
[CI 7c8e981](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51682966516) đạt, triển khai cùng 6c1a33a. pwsh -File .run/access-live.ps1 [29 test](../.run/revoke-keep-pg.log), [Admin local](../.run/check7c8/.run/live.log), Ruff, ESLint và typecheck bản tách riêng đạt. .venv/Scripts/python.exe -u .run/revoke-online.py qua khub.io.vn [kết quả](../.run/revoke-online.log) và [ảnh](../.run/revoke-online.png). Chuỗi thu hồi do chủ demo, Edge mobile 390×844 không reload, 403 quản lý và 200 lịch cá nhân. Đã khóa demo. Có thể kiểm thêm nút Admin trên máy thật khi có phiên Admin. [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md).

## ERR-196 · Đối chiếu thu hồi trên VPS
8c3562e đã chạy trên VPS, web, worker và hai API healthy. Kiểm tra trên khub.io.vn qua Edge và truy vấn chỉ đọc xác nhận thu hồi, không còn quyền quản lý và phiên hoạt động. pwsh -File .run/revoke-live.ps1 [thử cục bộ](../.run/revoke-live.log) yêu cầu đăng nhập lại, sau đó về nhân viên. [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md). Chưa quan sát trực tiếp màn hình điện thoại, cần xác nhận sau đăng nhập lại.

## ERR-196 · Thu hồi quyền tại Cơ sở
AdminBranchAccess mở hộp thoại xác nhận. Edge 390/1440 API mô phỏng [trước sửa](../.run/revoke-before.log), [sau sửa](../.run/revoke-after.log) và [bộ kiểm tra Admin](../.run/revoke-suite.log) đạt sau sửa. pwsh -File .run/revoke-test.ps1 [4 test PostgreSQL đạt](../.run/revoke-test.log), ESLint và npm run typecheck đạt. [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md). Local, chưa triển khai VPS hay thay đổi quyền thật. Kiểm tra trên giao diện HTTPS khi phát hành.

## ERR-219 và ERR-203 · Yêu cầu đúng nơi làm việc và nút về tổng quan
b7a6e46 đã triển khai VPS, [CI đạt](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51672995518), web, worker và 2 API healthy, [cursor](../.run/branch-deploy.log). Ruff, ESLint, npm run typecheck, npm test -- --run src/api.test.ts 18 test, pwsh -File .run/branch-test.ps1 [15 test](../.run/branch-pg.log) đạt. pwsh -File .run/branch-tabs.ps1 với Edge 390, FastAPI và PostgreSQL cục bộ xác nhận hai tab Coffee và F&B giữ riêng, đúng một yêu cầu và đúng chủ [log](../.run/branch-tabs2.log), hủy kết nối khi dừng máy chủ thử. Trên giao diện khub.io.vn với API giả lập, node .run/branch-mobile.mjs [gửi và tự thử lại](../.run/branch-ui-live.log) và node .run/qr-back.mjs [nút tổng quan](../.run/qr-back-live.log) đạt. Không tạo yêu cầu thật trên VPS. Nếu tái diễn cần đối chiếu loại yêu cầu và thao tác mở lại tab. [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md).

## Đơn xin về sớm trong danh sách duyệt
Chủ cơ sở xem đơn early_departure theo chi nhánh tại /approvals?category=early và xử lý bằng API quyết định hiện có. Không cần migration. Đã chạy pytest backend/tests/test_approvals.py với PostgreSQL 17 riêng (5 đạt, 2 cảnh báo deprecation), chạy lại test early_departure sau khi thêm kiểm tra quyền (1 đạt). Ruff, TypeScript và ESLint đạt. Playwright với API giả lập kiểm tra duyệt desktop 1440 px và từ chối mobile 360 px. Chưa kiểm tra dữ liệu production.

## Vùng an toàn phía trên màn hình nhân viên
Bổ sung khoảng đệm chung cho mobile, giữ đệm riêng cho các tiêu đề toàn chiều rộng và bỏ đệm trùng ở tài khoản. Chạy bản kiểm tra scripts/verify-employee-mobile-headers.mjs với Edge, Vite local, API giả lập, lưu bằng chứng riêng trong .run. Đạt 25 đường dẫn ở mỗi cấu hình 360×800 (0 px), 375×812 (47 px), 390×844 (59 px) và kiểm tra tiêu đề desktop 1440 px. Bài kiểm tra đo phần tử điều hướng hoặc tiêu đề đầu tiên, gồm cả đường dẫn chuyển hướng. Cần đối chiếu trên iPhone thật sau triển khai.

## ERR-203 · Về tổng quan từ mã tại quầy
Đã thêm nút ở /clock-display và /attendance-qr. node .run/qr-back.mjs đạt trên Edge với API giả lập ở 1366 và 390 px, kiểm tra cả khi đăng xuất. [Log](../.run/qr-back.log) · [Sổ lỗi ERR-203, ERR-013, ERR-017](../docs/operations/ERROR-PLAYBOOK.md). ESLint, npm run typecheck và git diff --check trên phần sửa đạt. Chưa triển khai VPS. Bước tiếp theo khi phát hành là kiểm tra với phiên chủ cơ sở thật.

## ERR-216 · Dải mô hình landing
landing-product.css đổi nền #2A3042 và căn mép dưới theo cửa sổ desktop. node .run/fold.cjs với cấu hình mặc định và git diff --check đạt. [Số đo](../.run/fold.log) · [Ảnh](../.run/fold-1680-812.png) · [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md). Bản local, chưa triển khai.

## ERR-203 · Chấm công QR từ hai máy qua khub.io.vn
VPS d9348b9 · .venv/Scripts/python.exe -u .run/qr-host.py · [kết quả](../.run/qr-real-hosts2.log) · [sổ lỗi ERR-017](../docs/operations/ERROR-PLAYBOOK.md). Edge Windows và Chromium VPS, 2 phiên thật, 131 giây. Cùng QR, PIN và hạn qua 4 kỳ, 972 cặp khớp, 3 mẫu đang tải, không F5, chênh đếm ngược tối đa 1 giây. Đã vô hiệu hóa demo và dừng container tạm. Không sửa hay triển khai mới.

## ERR-203 · Hai phiên chủ cơ sở thật trên HTTPS
VPS 5b27591 · .venv/Scripts/python.exe -u .run/qr-production.py dùng Edge 159 và Chrome 159 trên cùng máy với hai phiên đăng nhập cùng chủ demo, không mock. Chỉ Edge có cookie máy tại quầy. [Kết quả](../.run/qr-real-first.log) 537 mẫu cả hai cùng hiện, 3 kỳ mã, 2 lượt tự đổi, cùng nội dung QR/PIN và hạn, không tải lại, bộ đếm chênh tối đa 1 giây. Đã thu hồi 2 phiên, tắt tài khoản, cơ sở và máy demo. Không đổi mã nguồn hay triển khai mới.

## ERR-203 · QR trên các trình duyệt đăng nhập chủ cơ sở
[CI a0c849a](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51642609231) và [VPS 5b27591](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51643795454) đạt. Ruff, ESLint, typecheck đạt. pwsh -File .run/owner-qr.ps1 [4 test PostgreSQL](../.run/owner-qr.log) đạt, hai cảnh báo dependency. HTTPS health ok, owner-display không đăng nhập trả 401. node .run/owner-browser.mjs [hai hồ sơ Edge](../.run/owner-browser-live.log) đạt với API mô phỏng trên giao diện VPS. Chưa kiểm hai phiên chủ thật trên production. [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md).

## ERR-203 · Quyền hiển thị mã theo hồ sơ trình duyệt

ClockDisplay, ClockManagement, clock-display.css đã xử lý trạng thái máy tại quầy. node .run/profiles-qr.mjs [đạt 390/850/1366](../.run/qr-final.log), node .run/two-profiles.mjs [đạt hai hồ sơ Edge](../.run/two-profiles.log) với API mô phỏng. pwsh -File .run/check-qr-profile.ps1 đạt 2 test PostgreSQL, 2 cảnh báo dependency. ESLint, npm run typecheck và git diff --check đạt. [Sổ lỗi ERR-203 và ERR-017](../docs/operations/ERROR-PLAYBOOK.md). Chưa triển khai VPS.

## ERR-218 · Local 0095 và bộ demo giảng viên
Đã kiểm tra khub Docker local 55432, pg_dump -Fc và phục hồi thử vào khub_review_check_0095 (đã đóng kết nối mới), Alembic upgrade 0095. So sánh cấu trúc public với VPS, không lấy dòng dữ liệu VPS. Hai cơ sở, 8 nhân viên, 4 lần giải OR-Tools, 56 phân công, 0 trùng, 28 phiên công, 8 phiếu lương. Dùng psql -w và psycopg với khub_lecturer xác minh 14 view, 18 truy vấn và 8 thử nghiệm từ chối. [Bắt đầu](../docs/database/review/BAT-DAU.sql) · [Kiểm chứng](../.run/review95/verification.json) · [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md). ERD cũ 0071 cần xuất lại nếu dùng cho 0095.

## ERR-218 · [Đối chiếu số dòng](../docs/operations/ERROR-PLAYBOOK.md)
SELECT count(*) trên local 0065 cho 0 tài khoản, VPS 0095 có 74. Chưa xác định nguồn demo 0071, không ghi dữ liệu.

## ERR-218 · Khôi phục kết nối review local
[Nhật ký](../docs/operations/ERROR-PLAYBOOK.md) · pgAdmin runtime psql -w với pgpass cũ kết nối được 127.0.0.1:55432/khub. 14 view đọc được, [18 câu review](../docs/database/review/REVIEW.sql) đạt, 6 thử nghiệm truy cập ngoài quyền bị chặn. Giữ migration 0065. Mật khẩu owner qua TCP cần kiểm tra riêng.

## ERR-218 · [Chẩn đoán pgAdmin](../docs/operations/ERROR-PLAYBOOK.md)
psql xác nhận khub local và VPS hoạt động, local 0065 thiếu role và schema review. Kiểm tra đúng server trước khi khôi phục, chưa thay đổi dữ liệu.

## 507dfd7 · Tối giản tạo chi nhánh và triển khai ERR-217

[CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51630170225) và VPS đạt. ESLint, npm run typecheck, git -c core.whitespace=cr-at-eol diff --check đạt (ERR-017). node .run/focus-live.mjs --live trên bản HTTPS với API mô phỏng kiểm tra 360/850/1440, [kết quả](../.run/onboarding-focused-live/ui-results.json). Ô tên hiện ngay, một cập nhật và không tạo thêm chi nhánh khi hoàn tất bước đầu. node .run/account-live.cjs đạt 7 kích thước, [ảnh](../.run/online-account850.png). Chưa kiểm trên iPad vật lý.

## ERR-217 · Chọn loại tài khoản trên tablet

App.tsx và account-type.css dùng một cột căn giữa, radio 20px. ESLint App.tsx và npm run typecheck đạt. node .run/account-tablet.cjs với phiên ẩn danh mô phỏng (ERR-013) kiểm tra chạm, phím mũi tên và điều hướng gia nhập trên 7 kích thước Edge, [log](../.run/account-tablet.log) và [ảnh 850px](../.run/account850.png). Chưa triển khai và chưa kiểm iPad vật lý.

## ERR-216 · Landing KHub 5cb4648

Đã đổi màu và loại ảnh lặp trong LandingProduct, WorkforceStory và landing-product.css. npm run build đạt, cảnh báo kích thước chunk. [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51582144596) và VPS đạt. node .run/test-story.mjs chạy bản verify-landing-story trên cổng 5186, [đạt 3 chiều rộng](../.run/verify-story.log) sau chỉnh nhãn bước 2 (ERR-017). node .run/landing.cjs https://khub.io.vn live [đạt 4 chiều rộng](../.run/landing-live.log), 8 ảnh khác nhau, 6 thẻ tính năng, không tràn ngang. Giữ kiểm tra trùng ảnh khi thay nội dung.

## ERR-200 · Hai máy cùng công bố lịch nháp demo trên khub.io.vn

[CI a99a1ab](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50838103620) đạt 3 bước. .run/check-pp.ps1 đạt 10 test PostgreSQL. VPS đã cập nhật, hai API healthy. Chạy .run/pp-race.py với Edge Windows và Chromium VPS. [Trước sửa](../.run/pp-before.log) nhân viên có 3 ca nhận 3 thông báo. [Sau sửa](../.run/pp-after.log) 3/3 lượt (0, +155, -155 ms) trả 200/409 theo thứ tự đến, đúng 1 lần công bố, 4 ca, mỗi người 1 thông báo trên chuông và DB. Hai lịch nhân viên tự cập nhật. Đã vô hiệu hóa demo và phiên. [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md). Giữ test_publish_race.py trong CI.

## Công bố đồng thời với áp dụng tối ưu · bb0eecc

.venv/Scripts/python.exe -u .run/po-race.py trên khub.io.vn qua HTTPS, Edge Windows và Chromium VPS, 2 phiên chủ và 2 phiên nhân viên. [Lượt đầu](../.run/po-first.log) và [chạy lại](../.run/po-final.log) đều đạt 3/3 về đồng bộ UI và DB, không tải lại trang. Cùng lúc và áp dụng trước 155 ms đều chỉ đổi nháp. Công bố trước 155 ms thì giữ đúng phân công đã công bố, không áp dụng phương án cũ. Mỗi lượt một 200 và một 409, tăng một phiên bản và đúng một thao tác được ghi nhận. Đã đóng cả hai demo. [ERR-017](../docs/operations/ERROR-PLAYBOOK.md) timeout đóng trình duyệt lần đầu, lần sau thoát 0. Không cần phát hành.

## Bỏ gán tất cả đồng thời với áp dụng tối ưu · 9b65a42

.venv/Scripts/python.exe -u .run/opt-race.py trên khub.io.vn qua HTTPS, Edge Windows và Chromium VPS, 2 phiên chủ và 2 phiên nhân viên. [Log](../.run/opt-first.log) · [ERR-197, ERR-198](../docs/operations/ERROR-PLAYBOOK.md). 3/3 đồng bộ không tải lại, cả ba phương án OPTIMAL. Cùng lúc và áp dụng trước 155 ms đều áp dụng đúng 2 vị trí kể cả người cố định. Bỏ gán trước 155 ms để nháp trống, nút áp dụng cũ bị khóa. Mỗi lượt có một HTTP 200 và một 409, DB tăng đúng 1 phiên bản, không đổi ca, lịch công bố hoặc lịch cá nhân. Đóng demo, xác nhận không còn phiên và tài khoản hoạt động. Không cần sửa hay triển khai lại.

## ERR-198 · Bỏ gán tất cả đồng thời với công bố lịch

[CI 9b65a42](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50759741558) đạt, VPS đúng commit, hai API healthy. .run/check-pub.ps1 đạt 7 test PostgreSQL, Ruff, ESLint và typecheck đạt. .venv/Scripts/python.exe -u .run/pub-race.py qua HTTPS, Edge Windows và Chromium VPS với 2 phiên quản lý, 2 phiên nhân viên. [Trước sửa](../.run/pub-before.log) công bố thắng nhưng cả hai nhân viên vẫn thấy ca cũ. [Sau sửa](../.run/pub-after.log) 3/3 đồng bộ, công bố thắng 2, bỏ gán thắng 1, mỗi lượt một 200 và một 409. Màn hình nhân viên giữ mở xuyên suốt, không tải lại. Khung ca, bản lịch hiệu lực và kết quả hai nhân viên khớp PostgreSQL. Không có 429, demo đã ngừng, 0 tài khoản và phiên hoạt động. [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md).

## ERR-197 · Gán đồng thời với bỏ gán cả lịch nháp trên hai máy

[CI b489ce3](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50751067733) đạt. VPS khớp commit, 2 API healthy. .run/check-draft.ps1 đạt 5 bài PostgreSQL, Ruff, ESLint và typecheck đạt. .venv/Scripts/python.exe -u .run/clear-race.py dùng Edge Windows và Chromium VPS qua HTTPS với hai phiên chủ cùng chi nhánh demo. [Trước sửa](../.run/clear-before.log) 2/3 lượt lệch màn hình. [Sau sửa](../.run/clear-after.log) 3/3 đồng bộ, hai lần đổi dữ liệu giữa lượt tự cập nhật không reload. Mỗi lượt một 200 và một 409, tăng đúng một phiên bản. Không thay đổi ca, lịch công bố và lịch cá nhân. Đã ngừng demo, 0 phiên hoạt động. [Kiểm lại audit](../.run/clear-audit.log) theo ERR-017 và [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md).

## Kiểm tra trực tiếp Bỏ gán tất cả · khub.io.vn · 66417bf

.venv/Scripts/python.exe -u .run/clear-real.py đạt qua HTTPS trên Edge, dữ liệu demo riêng tuần 21–27/12/2026. Hủy không gửi DELETE, xác nhận gửi một DELETE 200. Nháp v1 có 2 lượt thành v2 còn 0, tải lại nút vô hiệu hóa. Đối chiếu không đổi cả 2 ca, yêu cầu nhân sự, lịch công bố, snapshot PostgreSQL, 2 phân công hiệu lực và lịch cá nhân của cả hai tài khoản. Một audit. Đã đóng demo và xác minh 0 tài khoản, 0 phiên hoạt động. Không cần sửa hoặc phát hành. [Log](../.run/clear-real.log) · [Xác nhận](../.run/clear-real-confirm.png) · [Sau tải lại](../.run/clear-real-after.png).

## Bỏ gán tất cả trong lịch nháp tuần · 8525a23

[Kiểm thử](../backend/tests/test_clear_assignments.py) · [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50620827361) · [ERR-017](../docs/operations/ERROR-PLAYBOOK.md). .run/check-clear.ps1 đạt 3 bài PostgreSQL, gồm gỡ đồng thời và giữ lịch công bố. Ruff, ESLint, typecheck và cả ba nhóm CI đạt. git push origin HEAD:main, cursor VPS khớp 8525a23, hai API healthy, curl HTTPS /api/health ok. node .run/clear-ui.mjs local và LIVE=1 qua HTTPS dùng API mô phỏng đạt 360/1280/1422/1440/1742/1920. Không gỡ lịch thật. Khi dùng cần kiểm tra tuần và cơ sở trong xác nhận, áp dụng cả người bị bộ lọc ẩn.

## ERR-196 · Phân quyền Admin theo chi nhánh và nâng quyền tài khoản

Đã kiểm tra local theo [ADR-034](../docs/architecture/ADR-034-ADMIN-PROMOTION.md) và [test_admin_promotion.py](../backend/tests/test_admin_promotion.py). .run/check-adminrole.ps1 chạy migration 0089 trên PostgreSQL tách biệt và pytest test_admin_promotion, test_admin_resources, test_admin_operations đạt 13/13 với hai cảnh báo thư viện. node .run/admin-role-ui.mjs chạy Edge 390 và 1440 với mock đạt. Ruff cho API quản trị, migration và test mới, ESLint bốn tệp Admin, npm run typecheck và git diff --check trên mã sửa đều đạt. Không đổi tài khoản thật. Khi phát hành cần áp dụng 0089 trước khi chạy backend mới.

## Bộ review pgAdmin local cho giảng viên

[Hướng dẫn](../docs/database/review/HUONG-DAN.md) · [18 câu SQL](../docs/database/review/REVIEW.sql) · [ERD](../docs/database/review/ERD.html) · [ERR-017](../docs/operations/ERROR-PLAYBOOK.md). Local khub 0071 PostgreSQL 17.11. `.venv/Scripts/python.exe -X utf8 scripts/install-lecturer.py` chạy lại đạt, Ruff đạt. pgAdmin load-servers --no-replace thêm kết nối KHub - Giang vien (14 views). Đọc lại cấu hình server và kết nối bằng passfile, 18 SELECT đạt, 14 view được phép SELECT, không có quyền đọc bảng public, 7 phép thử âm tính bị chặn ngay cả trong giao dịch READ WRITE. View cũ giữ nguyên và không cấp quyền. Demo có 14 phân công, 0 cặp trùng, chưa có jobs hoặc attendance_sessions. Edge kiểm tra 23 sơ đồ bao phủ 113 bảng, 245 FK, PDF 24 trang với 23 liên kết mục lục. Không thay đổi VPS. Cần xuất lại ERD và đối chiếu quyền sau khi đổi schema.

## Người nhận và chủ cùng từ chối sau khi đã đồng ý

`.venv/Scripts/python.exe .run/both-reject.py` đạt 3/3 trên khub.io.vn bản ed7c661. [Log cục bộ](../.run/both-reject.log) · [ERR-062](../docs/operations/ERROR-PLAYBOOK.md). Edge trên Windows và Chromium trên VPS, ba tài khoản demo. Mỗi cặp một 200 và một 409. Mỗi yêu cầu chỉ có một swap.reject, lần lượt của chủ, người nhận, chủ. Người gửi thấy Đã từ chối sau khoảng một giây, số chờ 1 → 0. Không còn hộp cũ. Một lịch công bố, hai ca gốc, 0 HTTP 429 trên 381 yêu cầu trình duyệt. Đã khóa cơ sở và tài khoản demo, thu hồi phiên. Không có lỗi mới cần phát hành. Kiểm tra lại khi thay luồng từ chối.

## Người nhận rút đồng ý đồng thời chủ duyệt qua khub.io.vn

`.venv/Scripts/python.exe .run/reject-approve.py` đạt 3/3 trên 54fdb9d. [Log](../.run/reject-approve-live.log) · [ERR-062](../docs/operations/ERROR-PLAYBOOK.md). Edge Windows từ chối sau khi đã đồng ý, Chromium VPS duyệt, người gửi ở hai phiên riêng theo dõi lịch và yêu cầu. Kết quả duyệt, từ chối, duyệt. Mỗi cặp một 200 và một 409, cùng trạng thái phiên bản 3. Người gửi thấy kết quả sau khoảng 1,1 giây, 1 lịch công bố, 2 ca đúng người, 0 chờ duyệt, 385 yêu cầu trình duyệt không có 429. Lần khởi tạo trước đó gặp 502 đăng nhập khi triển khai, chưa gửi đổi ca. Cả hai cơ sở demo đã khóa và thu hồi phiên. Không phát hiện lỗi đổi ca cần phát hành. Kiểm lại khi thay quy trình duyệt.

## Nhân viên hủy đồng thời với chủ từ chối sau khi người nhận đồng ý

`.venv/Scripts/python.exe .run/owner-reject-race.py` đạt 3/3 trên khub.io.vn bản 4a2976c. Edge Windows hủy, Chromium VPS từ chối và theo dõi người nhận ở phiên riêng. [Log cục bộ](../.run/owner-reject-race.log) · [ERR-062](../docs/operations/ERROR-PLAYBOOK.md). Lần lượt từ chối, hủy, từ chối. Mỗi lượt chỉ một HTTP 200, thao tác còn lại 409, ba vai trò cùng trạng thái phiên bản 3, số chờ 1 → 0. Không còn hộp hoặc nút quyết định cũ. Một lịch, hai ca gốc, 0 HTTP 429 trên 383 yêu cầu trình duyệt. Đã khóa cơ sở và tài khoản demo, thu hồi phiên. Không có lỗi mới cần phát hành. Kiểm lại khi thay xử lý quyết định.

## Hủy đồng thời với từ chối đổi ca trên khub.io.vn

`.venv/Scripts/python.exe .run/reject-race.py` đạt 3/3 trên 4a2976c qua HTTPS. Edge Windows gửi và hủy, Chromium VPS từ chối và theo dõi bằng phiên chủ độc lập. [Log cục bộ](../.run/reject-race.log) · [ERR-062](../docs/operations/ERROR-PLAYBOOK.md). Ba lượt lần lượt từ chối, hủy, từ chối. Mỗi cặp một HTTP 200 và một 409, cả ba tài khoản cùng trạng thái, không còn hộp cũ, không có nút duyệt và số chờ luôn 0. Một lịch công bố, hai ca giữ nguyên. 287 yêu cầu API trình duyệt, 0 HTTP 429. Cơ sở và tài khoản thử đã khóa, phiên thử đã thu hồi. Không cần phát hành bản sửa. Kiểm lại khi thay luồng từ chối.

## Hủy đồng thời với đồng ý nhận ca qua khub.io.vn

`.venv/Scripts/python.exe .run/accept-race.py` đạt 3/3 trên 4a2976c. Edge Windows gửi và hủy, Chromium VPS nhận và theo dõi bằng tài khoản chủ độc lập. [Log cục bộ](../.run/accept-race.log) · [ERR-062](../docs/operations/ERROR-PLAYBOOK.md). Mỗi lượt có một HTTP 200 và một 409, phiên bản 2. Hai lượt đồng ý trước hiện đúng 1 chờ duyệt, lượt hủy trước hiện 0 và không có nút duyệt. Sau đối chiếu đã hủy riêng hai yêu cầu chờ bằng phiên bản mới, số chờ về 0. Lịch gốc duy nhất, mỗi người một ca, không còn hộp cũ, 354 yêu cầu trình duyệt không có 429. Đã ngừng cơ sở, khóa tài khoản và thu hồi phiên thử. Không có lỗi mới cần triển khai. Kiểm lại khi thay quy trình nhận ca.

## Hủy đồng thời với duyệt đổi ca trên khub.io.vn

[CI 4a2976c](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50587520612) đạt, cursor VPS khớp. [ERR-062 và ERR-017](../docs/operations/ERROR-PLAYBOOK.md). Đã sửa hộp cũ sau xung đột và phiên bản tăng hai lần. Ruff, ESLint, npm run typecheck đạt. .run/check-swap.ps1 chạy PostgreSQL đạt 9, bỏ chọn 34, hai cảnh báo deprecation. [Test đồng thời](../backend/tests/test_workflows.py).

.run/race.py dùng Edge Windows và Chromium VPS qua HTTPS công khai với ba tài khoản demo. [Trước](../.run/race.log) và [sau](../.run/race-after.log). Ba lượt lần lượt duyệt, hủy, duyệt. Mỗi lượt một 200 và một 409, mỗi yêu cầu kết thúc phiên bản 3. Cả ba tài khoản cùng trạng thái, không còn hộp xác nhận cũ. Mỗi lần kiểm tra có đúng một lịch công bố và hai phân công khác ca khác người, 0 yêu cầu chờ. 381 request trình duyệt không có 429. Đã ngừng cơ sở, khóa tài khoản và thu hồi phiên thử. Chạy lại khi thay quy trình công bố hoặc xử lý xung đột.

## Giao việc tự động mục 2–4 ngày 20/12/2026

[Plan 18](18-TASKS-AND-CHECKLISTS.md) · [ERR-193, ERR-013, ERR-017](../docs/operations/ERROR-PLAYBOOK.md). .venv/Scripts/python.exe .run/tre-final.py chạy PostgreSQL riêng cho task_rules, staff_tasks và action_permissions, 29 đạt, 2 cảnh báo deprecation. Ruff check, npm run typecheck, ESLint đạt. node scripts/verify-automatic-task-editor.mjs với KHUB_TEST_ORIGIN=http://127.0.0.1:5187 đạt 1440/390 px dùng API giả lập, [kết quả](../.run/automatic-task-editor/results.json). [Ảnh chọn bộ phận](../.run/automatic-task-editor/department-390.png). Đã push [856e0dd](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50587247972), VPS [4a2976c](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50587520612) chứa bản sửa, CI đạt cả hai. Health ok, hai API healthy, worker đang chạy. KHUB_TEST_ORIGIN=https://khub.io.vn node scripts/verify-automatic-task-editor.mjs với API giả lập đạt 1440/390, cả bốn offset 0, không lỗi JS. Tiếp theo theo dõi lịch nhắc thực tế. Migration 0086 đã được đưa vào commit 49b4871 của thay đổi ảnh đồng thời. Khi triển khai cần đồng bộ web, API và worker.

## Hủy và từ chối đổi ca qua HTTPS công khai

`.venv/Scripts/python.exe .run/negative.py` đạt 4/4 trên khub.io.vn, Edge Windows và Chromium VPS. Người gửi hủy trước và sau khi người nhận đồng ý, người nhận từ chối, chủ từ chối sau khi người nhận đồng ý. Ba tài khoản thấy trạng thái cuối và không còn nút quyết định. Số chờ duyệt giữ 0 hoặc 0 → 1 → 0 đúng bước. Đăng nhập lại xác nhận hai ID ca giữ nguyên, 0 chờ duyệt. 258 + 149 request API trong trình duyệt, 0 HTTP 429. Đã thu hồi các phiên, khóa tài khoản và ngừng cơ sở demo, giữ lịch sử. [Log cục bộ](../.run/negative.log) · [ERR-062](../docs/operations/ERROR-PLAYBOOK.md). Không cần phát hành bản sửa. Kiểm lại khi thay quy trình duyệt.

## Kiểm tra đổi ca trực tiếp qua HTTPS trên khub.io.vn

Bản VPS 78faadc. Chạy `.venv/Scripts/python.exe .run/direct-swap.py` với Edge Windows và Chromium VPS qua HTTPS công khai, chứng chỉ mặc định, không giả lập API. Cơ sở mới đánh dấu demo, hai nhân viên và một chủ. Cả năm phiên trình duyệt nhận SSE 200. Gửi 201, đồng ý 200, duyệt 200. Hai lịch tự cập nhật, đăng nhập lại đối chiếu đúng hai ID ca đã đổi và hàng chờ về 0. Trình duyệt ghi nhận 147 + 31 yêu cầu API, không có 429. Đã ngừng cơ sở và tổ chức demo, khóa 3 tài khoản, thu hồi toàn bộ phiên thử, giữ lịch sử đã duyệt. [ERR-062](../docs/operations/ERROR-PLAYBOOK.md). Không có lỗi mới cần phát hành. Theo dõi khi tải thực tế tăng.

## Đổi ca HTTPS và giới hạn khi dùng chung mạng

[CI 4e56e0d](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50581330972) đạt, git merge-base xác nhận VPS 78faadc chứa bản sửa. Đã sao lưu và đồng bộ nginx.preview.conf đang mount, nginx -t và reload đạt. Hai API healthy, HTTPS /api/health ok, luồng SSE không JWT trả 401. [ERR-062 và ERR-017](../docs/operations/ERROR-PLAYBOOK.md).

- Ruff, ESLint và npm run typecheck đạt. .run/test-swap-redis.py PostgreSQL và Redis riêng [22 đạt](../test-results/swap-live.xml), 34 bỏ chọn, 2 cảnh báo deprecation. [Test chia hạn mức](../backend/tests/test_request_security.py).
- .run/busy.py [lượt 1](../.run/busy-result.log) và [lượt 2](../.run/busy-again.log) đạt 249 và 250 request API, 0 HTTP 429. Edge Windows qua SSH chuyển tiếp HTTPS, Chromium VPS qua HTTPS, ghim khóa chứng chỉ thử, 7 tài khoản, 9 phiên, đăng nhập thật trong môi trường riêng từ image đang chạy. Chủ nhận và duyệt, cả hai lịch tự đổi, 4 người ngoài không thấy yêu cầu. Đã dọn môi trường tạm. Chưa kiểm thử luồng ghi trên tên miền công khai. Theo dõi tần suất 429 khi nhiều cơ sở dùng chung IP.

## Phát hành đổi ca 28fe5b8

[CI đạt cả ba nhóm](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50530925999), cursor VPS khớp, hai API healthy, curl /api/health ok và /api/v1/swap-requests/events thiếu JWT trả 401. [ERR-062](../docs/operations/ERROR-PLAYBOOK.md). Chạy `.venv/Scripts/python.exe .run/dual.py` hai lần đạt TWO HOSTS PASS. Edge trên Windows chạy hai nhân viên và quan sát chủ qua SSH tunnel, client chủ trên VPS nhận SSE và POST duyệt 200. Dùng image web và API đang chạy, nginx qua HTTP nội bộ, PostgreSQL tạm riêng, cấp JWT thử qua refresh giả lập. Hàng chờ 0 → 1 → 0, hai lịch tự đổi. Lần mở đồng loạt có GET 429 tự phục hồi, mở cách nhau không gặp. Tiếp tục theo dõi tải nhiều phiên cùng IP. Chưa thử hai trình duyệt trên hai thiết bị đầu cuối qua HTTPS với dữ liệu thật.

## Đổi ca giữa hai nhân viên và chủ thương hiệu — kiểm tra cục bộ

- [ERR-062 và ERR-088](../docs/operations/ERROR-PLAYBOOK.md) · [SSE](04-DATA-AND-API.md) · [kiểm thử PostgreSQL](../backend/tests/test_swap_events.py). Sửa lịch tuần Việt Nam, dòng trạng thái và đồng bộ sau commit. Khi mất luồng, trang đang mở kiểm tra lại mỗi 10 giây.
- `.run/check-swap.ps1` đạt 8, bỏ chọn 34, gồm quyền, rollback và duyệt cạnh tranh. Ruff, ESLint các tệp liên quan, `npm run typecheck` và `git -c core.whitespace=cr-at-eol diff --check` phần sửa đạt.
- Chạy `../check-swap-ui.ps1` trong `.run/swap-live` đạt 1/1, hai cảnh báo deprecation. [JUnit cục bộ](../.run/swap-live/test-results/swap-live.xml). Bốn phiên Edge trên một máy, ba tài khoản thử, cấp JWT qua refresh giả lập, hai Uvicorn dùng chung PostgreSQL riêng. A gửi, B đồng ý, chủ duyệt. Hai lịch và API đổi ca tương ứng, trạng thái tự cập nhật và số chờ duyệt về 0. Không tải lại trang.
- Tiếp theo kiểm tra qua proxy VPS trên hai thiết bị thật sau khi phát hành. Chưa triển khai thay đổi đổi ca.

## Phát hành Tin nhắn — 18/12/2026

[CI c8db1d2](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50302523626) đạt. Cursor khub-release khớp, hai API healthy và curl https://khub.io.vn/api/health ok. node scripts/verify-chat-interactions.mjs https://khub.io.vn đạt nhân viên 390 và chủ 1440 với mock API/video. [ERR-172](../docs/operations/ERROR-PLAYBOOK.md). Chưa thử camera vật lý và gửi tệp thật.

## Camera trong chat — 18/12/2026

[CI aebefe3](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50299587028) đạt, cursor VPS khớp, health ok. [ERR-172](../docs/operations/ERROR-PLAYBOOK.md) bổ sung thử lại camera sau khi từ chối quyền. node scripts/verify-chat-interactions.mjs http://127.0.0.1:5187 đạt Edge 390 và 1440 với API và video giả lập. Kiểm tra thêm trên thiết bị thật khi có điều kiện.

## Bảng giá và lương ngày 18/12/2026

[Subscription.tsx](../frontend/src/pages/Subscription.tsx) bỏ nhãn ngoài ô, giữ aria-label và điều hướng. ESLint và git diff --check đạt. [CI 70185f4](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50298630763) đạt, cursor VPS 70185f4, health ok. node .run/price-label.mjs tại local và khub.io.vn dùng API giả lập đổi chi nhánh ở 1440/390 đạt. [ERR-017](../docs/operations/ERROR-PLAYBOOK.md).

Lương 12ff6c9 nằm trong [bản phát hành bc36ae4](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50155012655). .run/salary2.ps1 trên PostgreSQL 17.11 riêng đạt 36 bài, 2 cảnh báo thư viện, test-results/salary-logic2.xml. node .run/salary-ui.mjs trên khub.io.vn dùng API giả lập 1910/390 đạt lưu, tải lại, kiểm mẫu và các công tắc. Theo dõi trên thiết bị thật, không chạy chuyển tiền.

## Rà thao tác và giao diện theo vai trò — 18/12/2026

npm run build đạt sau khi có đủ tệp chat, còn cảnh báo chunk trên 500 kB. Đã chạy lại 16 trang chủ cơ sở tại hai chiều rộng sau cập nhật theme, 32 lượt nền main #f8f9fb, không tràn ngang. scripts/verify-notice-detail.mjs kiểm thêm đánh dấu tất cả và trường hợp không còn tin chưa đọc, exit 0.

Đã sửa chuông, hộp thư và tin vận hành, bộ lọc và menu giao việc, giải thích lựa chọn cố định của quy tắc tự động, kích thước nút, màu chữ hồ sơ và chấm công. [Báo cáo và danh sách trang local](../docs/verification/UI-REVIEW-2026-12-18.md), [sổ lỗi ERR-017, ERR-037, ERR-040, ERR-043, ERR-088, ERR-181–185](../docs/operations/ERROR-PLAYBOOK.md).

Edge với API giả lập trên Vite 5197, node .run/qa-vite-sweep.mjs đã đo 103 tổ hợp vai trò và đường dẫn ở 1440/360, không có pageerror hoặc tràn ngang toàn trang trong 206 lượt. Có 7 lượt xuất hiện vùng alert. Đã bấm 19 mục quản trị ở hai chiều rộng trên bundle thử. node scripts/verify-notice-detail.mjs với QA_URL local, bản local verify-task-directory, verify-action-permissions và verify-auth-focus đạt hai chiều rộng. npm test đạt 30/30, npm run lint 0 lỗi và 3 cảnh báo Fast Refresh ở ApprovalStatusFilter.tsx. Còn cần xác nhận với dữ liệu PostgreSQL thật, thiết bị và từng trạng thái nghiệp vụ ngoài fixture.

## Tin nhắn và bình chọn — 18/12/2026

[ERR-172](../docs/operations/ERROR-PLAYBOOK.md). [Edge](../scripts/verify-chat-interactions.mjs) chạy node scripts/verify-chat-interactions.mjs http://127.0.0.1:5187 trên API mô phỏng ở 390 và 1440. Đã kiểm các màu nút, bình chọn giữa khung, ẩn hiện giờ, chèn emoji, camera giả lập, chọn ảnh và PDF, mở nhắc hẹn. Không đổi quyền, API hoặc schema. Chưa thử camera vật lý. Bản trước bc36ae4 đạt CI và cursor VPS. Tiếp theo kiểm bản mới trên tên miền.

## Phân trang hồ sơ nhân viên — 18/12/2026

[ERR-179, ERR-088](../docs/operations/ERROR-PLAYBOOK.md). Edge node .run/act-employee.mjs kiểm 32 mục giả lập, trang sau không lặp trang đầu, không tràn ngang ở 1440 và 360. [CSS](../frontend/src/pages/personal-profile.css). Kiểm lại trên bản VPS sau CI.

## Lương, bảo hiểm ngày 18/12/2026

[Plan 44](44-OWNER-SETTINGS.md) và [kiểm thử](../backend/tests/test_salary_settings.py). Ruff check, ESLint, npm run typecheck đạt. Edge node .run/salary-ui.mjs với API giả lập ở 1910/390 px kiểm 6 công tắc, mẫu ghi chú, header cố định, lưu và tải lại, không tràn ngang. PostgreSQL 17.11 riêng qua .run/salary2.ps1 đang chạy bộ hồi quy. Tiếp theo xác minh CI và bản phát hành. [ERR-001, ERR-004, ERR-017, ERR-088](../docs/operations/ERROR-PLAYBOOK.md).

## Đồng bộ nút và nhật ký hồ sơ — 18/12/2026

[ERR-179, ERR-004, ERR-017](../docs/operations/ERROR-PLAYBOOK.md). [API](04-DATA-AND-API.md) và [UI](07-UI-UX.md). Ruff, npm run typecheck và ESLint các TSX đã kiểm tra đạt. PostgreSQL 17.11 riêng, python -m pytest backend/tests/test_profiles.py backend/tests/test_account_profile.py -q đạt 5 test, 2 cảnh báo. [Kiểm quyền](../backend/tests/test_profiles.py). Edge node .run/act-ui.mjs với API mô phỏng đạt 1440/360, thêm chi nhánh, ba trường hồ sơ và chuyển trang lịch sử. Không hỗ trợ đồng bộ FABi hay chuyển dữ liệu nhân viên giữa cơ sở. Tiếp theo kiểm CI và VPS.

## Bảo mật và cấu hình khác — 18/12/2026

A14. Hộp thoại chủ cơ sở mở vào tài khoản và MFA, tách thiết bị, nghiệp vụ và nhật ký. ESLint ba tệp TSX, tsc -b và git diff --check đạt. Edge với API giả lập qua node .run/security.mjs đạt 1440 và 360 px, bốn nhóm không tràn ngang, giữ giờ nghỉ khi đổi nhóm và đóng bằng Escape. [Giao diện](../frontend/src/pages/Reports.tsx) và [ERR-017, ERR-088](../docs/operations/ERROR-PLAYBOOK.md). Đã phát hành f61e76e, [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50149644053) đạt cả ba job, health ok. npm run build đạt, có cảnh báo chunk. node .run/security-dist.mjs và node .run/security-release.mjs với CHECK_URL=https://khub.io.vn đạt 1440/360 px, API giả lập, mở và đóng đổi mật khẩu, không gửi biểu mẫu. [Ảnh desktop](../.run/sec-1440-Bảo%20mật.png). Tiếp theo theo dõi phản hồi trên thiết bị thật.

## Chatbot hướng dẫn thao tác — 17/12/2026

Đã push và phát hành 6b2ef87, gồm cả bản đọc chỉ mục embedding. [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50042748590) đạt. .run/guide-real.ps1 25 passed, 2 cảnh báo. Ruff, TypeScript và ESLint đạt. Docker Compose build api web, hai API healthy, Nginx -t đạt và health 200. [X01](49-PROJECT-KNOWLEDGE-ACCEPTANCE.md) và [ERR-001, ERR-017, ERR-088, ERR-174](../docs/operations/ERROR-PLAYBOOK.md).

Edge trực tiếp khub.io.vn với phiên demo đã logout. node .run/guide-ui.mjs ở 1440/390 kiểm 5 bước, nút ngoài căn giữa, ô nhập tự giãn và mở biểu mẫu Tạo ca làm mà không lưu. node .run/guide-employee.mjs không có nút tạo ca và mở được /availability từ 3 bước đăng ký. node .run/guide-history.mjs kiểm spinner, 4 câu HTTP 200 và cuộn sát cuối khi tăng chiều cao ô nhập. Chưa thử bàn phím điện thoại vật lý. Theo dõi thêm chất lượng câu ngoài FAQ.

## FAQ và Semantic Cache cho RAG — 16/12/2026

[X01](49-PROJECT-KNOWLEDGE-ACCEPTANCE.md) triển khai query và stream qua Redis, FAQ cố định, kho PostgreSQL mã hóa, đối chiếu ngữ nghĩa theo 11 nhóm thao tác rồi RAG. Thêm migration 0080 sau 0079, trả ngay trên ProjectKnowledge.tsx khi cached. Câu AI có nguồn không còn hết hạn sau 7 ngày. Đổi tài liệu hoặc cấu hình tạo phạm vi khóa mới.

Docker Redis 8 với ACL dự án và PostgreSQL 17.11 riêng. Chạy python -m backend.app.migrate rồi python -m pytest backend/tests/test_project_knowledge.py -q --tb=short với TEST_DATABASE_URL và TEST_REDIS_URL cô lập, 23 đạt, 2 cảnh báo deprecation trong 12,57 giây. [Bài kiểm thử](../backend/tests/test_project_knowledge.py) bao gồm Redis hết hạn, trùng vị trí, nạp lại từ PostgreSQL, phân tách actor, ghi đồng thời, FAQ và vector giả lập. Ruff check backend, format --check các file cache, npm run typecheck và ESLint ProjectKnowledge.tsx đạt. [ERR-004, ERR-017, ERR-074, ERR-084, ERR-088, ERR-120](../docs/operations/ERROR-PLAYBOOK.md) đã xử lý cho đợt kiểm thử. Chưa triển khai VPS, chưa đo tải hoặc thử model thật. Tiếp theo kiểm định ngưỡng cosine trên câu diễn đạt thực tế.


## Số chờ duyệt và tin nhắn — 16/12/2026

Đổi màu #F89523 và nâng chữ số 1px. Prettier, diff --check và node .run/check-nav-dot.mjs đạt với CSS local trên Edge 1440/390 px, API giả lập 8, 22 và 120. Ảnh .run/dot-1440-8-after.png và .run/dot-390-120-after.png. [ERR-017](../docs/operations/ERROR-PLAYBOOK.md). 17/12 VPS 4b9bfb8 chứa 6d60e71, CI 49850960188 đạt, health ok. node .run/check-nav-dot-live.mjs đạt 6 trường hợp với API giả lập.

## Thanh lọc Tổng quan Admin — 16/12/2026

AC06. Migration 0079 gửi NOTIFY khi thay đổi đơn, sổ thu hoặc tài khoản. GET /api/v1/admin/analytics/events kiểm tra Admin, MFA và gửi SSE báo nguồn thay đổi. Tab hiện gom sự kiện 300 ms, khi ngắt dùng chu kỳ 15 giây. Chạy .run/check-analytics.py trên PostgreSQL riêng đạt 3 ca, .run/http-sse.py nhận sự kiện sau commit qua HTTP thật, Edge .run/sse-ui.mjs ở 390/1440 px với SSE giả lập gom 20 tín hiệu thành 1 lần tải. Ruff, ESLint đạt sau [ERR-017](../docs/operations/ERROR-PLAYBOOK.md). Chưa phát hành VPS.

Nút về kỳ hiện tại đổi nhãn theo chế độ, tự cập nhật dùng Timer và TimerOff. TypeScript, ESLint, Edge với API giả lập qua node .run/bar.mjs đạt 390/1366/1440 px sau khi mở lại Vite ([ERR-017](../docs/operations/ERROR-PLAYBOOK.md)). Chưa phát hành VPS.

Gộp làm mới và xuất CSV vào thanh lọc. TypeScript, ESLint và Edge local với API giả lập đạt ở 390/1280/1366/1440 px, kiểm yêu cầu tải lại và tải tệp CSV. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#thanh-lọc-tổng-quan-admin--16122026). Chưa phát hành VPS.

## Chuông thương hiệu — 16/12/2026

Đưa số chưa đọc sát chuông ở header quản lý, nhãn dài mở sang phải. Prettier và `node .run/check-brand-bell.mjs preview` đạt trên Edge 1440/390 px với API giả lập, số 4 và 99+. Ảnh .run/bell-1440-4.png và .run/bell-390-120.png. [ERR-017, ERR-088](../docs/operations/ERROR-PLAYBOOK.md). VPS 0b11566 chứa bbf9874, CI 49639778459 đạt. /api/health trả ok. Chạy node .run/check-brand-bell.mjs trên khub.io.vn đạt cả 4 trường hợp với API giả lập. Có thể đối chiếu thêm với số thông báo thật.

## Tiêu đề Admin — 16/12/2026

Đã phát hành tiêu đề, bỏ footer và đổi viền focus ô nhập Admin sang xanh nhẹ trong commit 53f46e7. CI 49623276535 đạt, cursor VPS khớp, health ok. Edge `node .run/check-header-only.mjs https://khub.io.vn` đạt 1440/390 px với API giả lập, gồm ô nhập, tìm kiếm, bàn phím và tiêu đề dài.

Đưa tên mục đang chọn lên header và bỏ footer quản trị. Edge local với API giả lập qua `node .run/check-header-only.mjs http://127.0.0.1:53327` đạt 1440/390 px, chữ 26/18 px, tiêu đề dài vừa vùng hiển thị. Prettier và git diff --check đạt sau khi sửa [ERR-017](../docs/operations/ERROR-PLAYBOOK.md). Chưa phát hành VPS.

## Nhân sự theo cơ sở — 16/12/2026

AC07. Commit 890b603 đã lên VPS, CI 49618674086 đạt, HTTPS health ok. TypeScript và ESLint đạt. Edge `node .run/verify-staff-ui.mjs https://khub.io.vn` đạt 390/1440 px với API giả lập cho danh sách, tìm kiếm, đổi cơ sở, báo cáo trống, thử lại, tuyển dụng, lịch và công việc. Ảnh tại .run/staff-390.png và .run/staff-1440.png. [ERR-017](../docs/operations/ERROR-PLAYBOOK.md) khi đọc mã đã xử lý bằng UTF-8. Có thể đối chiếu số liệu bằng phiên Admin thật.

## Dữ liệu quay video sidebar chủ cơ sở — 11/12/2026

- Chi nhánh demo KHub Coffee · Nguyễn Huệ trên PostgreSQL VPS. `scripts/seed-sidebar-demo.py` đã chạy dry run và `--apply`. Tuần 07–13/12 có 14 lượt phân công công bố sau kiểm tra quy tắc, tuần 14–20/12 có đăng ký và bản nháp để chạy tối ưu. Báo cáo tháng 12 có 31 dòng công đã duyệt và 9 dòng đối chiếu giờ. Tháng 11 có 2 phiếu lương đã chốt qua luồng duyệt, dùng cho Cơ cấu lương và Lương đang giữ; tháng 12 có 5 phiếu nháp.
- Edge trên HTTPS dùng phiên chủ cơ sở demo mở được 57 liên kết sidebar và 7 nhóm duyệt đã kết nối. Kết quả tại `.run/sidebar-vps-2026-12-11.json`. Tin nội bộ, thông báo, thông điệp và nội quy có nội dung. Dữ liệu thiết bị minh họa ghi rõ mô phỏng và không ghi vào bảng sự kiện thiết bị. Các mục tích hợp đọc cấu hình thực. TypeScript, ESLint, Prettier và Ruff đạt. CI của `1ae0adc` đạt cả 3 job. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#bổ-sung-dữ-liệu-demo-sidebar-vps--11122026).
- Bảy nhóm duyệt có dữ liệu chờ xử lý sau khi bổ sung hai đơn nghỉ để thay ví dụ đã xử lý. Đã kiểm lại Edge tại `.run/sidebar-vps-2026-12-11-approvals.json`. OR-Tools đọc tuần 14/12 trên PostgreSQL VPS cho 14 phân công và 0 thiếu, qua kiểm tra toàn bộ quy tắc.
- Bản sửa `9d579be` giới hạn mẫu thiết bị đúng báo cáo Thiết bị. `pytest backend/tests/test_hr_reports.py -q --tb=short` đạt 5 ca với PostgreSQL cô lập; chạy đọc trên cơ sở demo VPS với mã sửa cho dữ liệu ở đủ 10 báo cáo, trong đó thiết bị có 2 dòng mô phỏng. CI 48758544432 đạt cả 3 job. Cursor VPS xác nhận `9d579be`, HTTPS health trả `ok`.
- Edge trên bản phát hành `9d579be` đạt 64 lượt điều hướng với phiên chủ cơ sở thật, gồm 57 liên kết sidebar và 7 nhóm duyệt. Tất cả 10 báo cáo có dòng dữ liệu. Lương đang giữ có 2 phiếu, công việc cá nhân hiện việc chủ cơ sở đã giao, lời chào và cấu hình quỹ 42.000.000đ hiện trong biểu mẫu. Không có lỗi HTTP trong dữ liệu kiểm tra. Evidence `.run/sidebar-vps-2026-12-11-release.json`. Có thể dùng tuần 07/12 cho lịch công bố và tuần 14/12 cho tối ưu.

## Nút đăng xuất ở thanh bên Admin — 11/12/2026

T02, giao diện Admin Console. Nút đăng xuất nằm trước ảnh đại diện và dùng biểu tượng mũi tên hướng trái. Nhãn đọc màn hình và thao tác gửi `POST /auth/logout` được giữ. Nếu đăng xuất lỗi, thông báo hiển thị dưới cụm tài khoản.

Commit `551eb4d` đã push lên `main`. ESLint và Prettier trên các file sửa, `npm test` (30 bài), kiểm tra diff và CI `48756701652` đều đạt. VPS chạy `a604159` chứa bản sửa sau khi CI `48757174219` đạt. HTTPS `/api/health` trả `ok`. Edge `node .run/verify-admin-logout-left.mjs https://khub.io.vn` đạt ở 390 và 1440 px, kiểm nút bên trái, hướng mũi tên, phím Enter, hiển thị lỗi và đăng xuất thành công khi thử lại với API giả lập. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#err-017-tái-diễn-khi-kiểm-nút-đăng-xuất-admin--11122026).

Tinh chỉnh biểu tượng đăng xuất Admin từ 19 xuống 17 px. ESLint, Prettier và kiểm tra diff đạt. Biểu tượng 17 px được dùng trên màn hình xác thực hai bước.

Yêu cầu tiếp theo thay biểu tượng đăng xuất ở thanh bên bằng chính ảnh đại diện cạnh tên. Edge local `node .run/verify-admin-logout-left.mjs http://127.0.0.1:53284` đạt ở 390 và 1440 px với API giả lập. Xác nhận một ảnh đại diện, vùng bấm tối thiểu 44 px, phím Enter, thông báo lỗi và thử lại thành công. TypeScript, ESLint, Prettier và kiểm tra diff đạt.

Đã phát hành commit `8b8a812` lên VPS. GitHub Actions `48762574230` đạt và cursor VPS khớp commit. HTTPS `/api/health` trả `ok`. Edge `node .run/verify-admin-logout-left.mjs https://khub.io.vn` đạt ở 390 và 1440 px với API giả lập.

## VietQR ngay trên đơn nâng cấp gói — 09/12/2026

P03/P04. Chủ cơ sở mở đơn chuyển khoản production còn hạn sẽ thấy VietQR theo số tiền và mã giao dịch do server cấp khi đã cấu hình tài khoản nhận và webhook. Webhook HMAC chỉ kích hoạt quyền một lần, kiểm đúng tài khoản, mã, số tiền và thời hạn. Sai số tiền hoặc thời hạn được ghi để đối soát. Thẻ và sandbox giữ checkout SePay. Không có migration cho lát cắt này.

`scripts/run-subscription-tests.py` đạt 12 ca trên PostgreSQL thử nghiệm riêng. Edge `.run/verify-subscription-inline-qr.mjs` đạt 1440/390 px với API giả lập tại local và trên khub.io.vn. Bản `6e328ef` đã lên VPS, GitHub Actions `48190494896` đạt, HTTPS health OK. Đã bật webhook HMAC riêng cho MBBank theo xác nhận của người dùng. SePay gửi sự kiện mẫu và nhận HTTP 200. Đọc DTO đơn thật 200.000đ qua VPS xác nhận đúng mã, đúng tài khoản đã chọn và ảnh PNG từ VietQR; sau kiểm tra đơn vẫn chờ tiền vào. Trình duyệt Edge không có phiên KHub đã xác thực nên kiểm giao diện công khai bằng fixture. Chưa chuyển tiền thật. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#qr-nâng-cấp-gói-chỉ-hiện-biểu-tượng--09122026).

Kiểm lại theo ảnh đơn 600.000đ: VPS đang chạy `6e328ef`, API trả VietQR đúng đơn, URL chuyển hướng rỗng. Edge với phiên chủ cơ sở thật trên khub.io.vn tải được ảnh VietQR (naturalWidth 360) trên chính đơn đó, 0 nút Tiếp tục qua SePay. Tab được giữ mở. Chưa xác định được vì sao phiên trong ảnh giữ giao diện cũ.

## Quản lý tài khoản nhân viên theo chủ cơ sở — 09/12/2026

AC04/AC07. Từ tên chủ cơ sở hoặc nút Quản lý nhân viên, admin có thể chọn một cơ sở thuộc người đó, tìm tên, lọc trạng thái và phân trang tài khoản nhân viên. Nút Cấp / thu hồi quyền mở luồng phân quyền nghiệp vụ hiện có của cơ sở. API danh sách cơ sở dựa vào BranchOwnership và giữ gate admin. TypeScript, ESLint, Ruff và 10 test PostgreSQL đạt. Edge fixture 390/1440 px xác nhận mở danh sách, tìm, đổi cơ sở và mở phân quyền. Ảnh tại .run/admin-owner-accounts. Commit 5e938de đã push main, CI 48184622812 đạt. VPS chạy c5573ab chứa sửa đổi, release success lúc 06:29:13 giờ Việt Nam, HTTPS health OK. Edge fixture trên domain 390/1440 px exit 0, ảnh và kết quả tại .run/admin-owner-accounts-public. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#quản-lý-nhân-viên-theo-chủ-cơ-sở--09122026).

## Thanh công cụ bảng lương theo chi nhánh

Thu gọn trường lọc và nút để Tính lại lương và Thao tác nằm bên phải cùng hàng ở desktop, giữ chung hàng trên mobile. Edge `.run/verify-payroll-toolbar.mjs` đạt 1575/1440/1280/360 px với API giả lập. Commit e4052f8 đã push main, CI 48183779767 đạt cả ba nhóm. VPS đã chuyển cursor sang c5573ab chứa e4052f8, HTTPS health ok. Edge trên khub.io.vn với API giả lập đạt 1917/1575/1440/1280/360 px. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#thanh-công-cụ-bảng-lương).

## Ghi chú ngắn khi bổ sung công — 09/12/2026

Bỏ mức tối thiểu 10 ký tự ở Bảng chấm công → Bổ sung công. Ghi chú có nội dung và tối đa 1.000 ký tự. API giữ kiểm tra giờ thực đã qua và luồng duyệt. PostgreSQL `pytest backend/tests/test_weekly_operations.py backend/tests/test_attendance.py -q --tb=short` đạt 7 test, gồm ghi chú ngắn được lưu và ghi chú chỉ có khoảng trắng bị từ chối. Ruff, Prettier, ESLint theo phạm vi và diff check đạt. Commit 64f1089 đã push lên main, GitHub Actions 48181814786 đạt. Edge kiểm tra lại trực tiếp trên VPS đạt 1440/390px với API giả lập, gửi được ghi chú ngắn. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#ghi-chú-ngắn-trong-form-bổ-sung-công--09122026).

## Doanh thu thật trên admin — 09/12/2026

Biểu đồ mặc định đọc giao dịch SePay production đã xác nhận, bao gồm giao dịch đã thu tiền còn chờ xử lý gói. Sổ thu thủ công xem riêng để tránh cộng trùng. Bỏ dữ liệu mô phỏng. Tài khoản, doanh nghiệp và cơ sở lấy từ API và làm mới định kỳ. TypeScript, ESLint, Ruff và 2 test PostgreSQL đạt. Commit 36ee0b2 nằm trong bản VPS 64f1089 phát hành lúc 06:08:12 giờ Việt Nam. CI 48181416753 và 48181814786 đạt, HTTPS health OK. Edge fixture public 390/1440 px đạt, kết quả .run/admin-real-income-public. Truy vấn chỉ đọc trên VPS xác nhận tháng 12/2026 có 0 giao dịch SePay production xác nhận và 0 bút toán sổ thu, cùng 11 tài khoản hoạt động, 4 cơ sở và 4 doanh nghiệp. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#dữ-liệu-doanh-thu-thật-trên-admin--09122026).

## T05 · Giải thích lỗi thiếu giờ rảnh khi thêm ca — 09/12/2026

Tạo ca phát sinh và thêm người vào ca báo tên nhân viên cùng khung giờ Việt Nam khi giờ rảnh đăng ký chưa phủ toàn bộ ca. Form giải thích điều kiện áp dụng cả khi bật Tăng ca. PostgreSQL: `pytest backend/tests/test_extra_shifts.py -q --tb=short` đạt 4 test, gồm ca 05:30–10:00 bị từ chối và hoàn tác khi thiếu 05:30–06:00, sau đó thành công khi bổ sung đủ giờ. Ruff, Prettier, TypeScript và diff check đạt. Commit cc7d1d2 đã push main, GitHub Actions 48177620352 đạt cả ba nhóm. Edge fixture local 1440/360 px đạt hiển thị lỗi và giữ lựa chọn. HTTPS /schedule tải bundle mới Schedule-O2C44DzE.js có hướng dẫn ca phát sinh và /api/health trả ok. Edge fixture trực tiếp trên khub.io.vn ở 1440/360 px đạt, dùng API giả lập và không ghi lịch thật. Lượt sửa tiếp theo đã push main ở commit 2ccef9a (GitHub Actions 48180435482 đang chạy lúc kiểm tra lại, chưa xác nhận VPS): phản hồi 422 liệt kê giờ rảnh đã lưu trong ngày của ca hoặc báo ngày chưa có khoảng rảnh. `pytest backend/tests/test_extra_shifts.py -q --tb=short` đạt 4 test, gồm ngày không có giờ rảnh, ngày có giờ rảnh một phần và ghi thành công khi đủ giờ. Ruff và diff check đạt. SSH đọc cursor/journal bị từ chối xác thực; chứng cứ phát hành từ tài nguyên công khai. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#tạo-ca-phát-sinh-báo-không-rảnh-toàn-bộ-ca--09122026).

## Màu mục Cho nghỉ việc — 09/12/2026

Danh sách nhân viên hiển thị chữ và biểu tượng đỏ trên nền trắng cho mục Cho nghỉ việc. Edge fixture tại 1440 px đạt màu thường, hover, focus bàn phím và đóng menu với Escape. Prettier và diff check đạt. Commit a97dbee đã push main. Kiểm tra lại: GitHub Actions 48171815403 thành công, nhưng /employees trên domain vẫn tải index-C171sUhH.css; /api/health trả ok. SSH chỉ đọc bị từ chối xác thực nên chưa xem được phiên bản và nhật ký triển khai. Xem [ERR-017](../docs/operations/ERROR-PLAYBOOK.md#màu-mục-cho-nghỉ-việc--09122026).

## Thu gọn biểu đồ thu nhập Tổng quan admin — 08/12/2026

Giảm khoảng cách từ đầu trang đến biểu đồ, thu gọn bộ lọc và thẻ số liệu. Biểu đồ dùng nền xanh đậm, trục/chú giải/chữ tóm tắt trắng. Sidebar dùng chữ trắng. Edge fixture 390/1440 px đạt kiểm tra vị trí, màu thực, bộ lọc, bàn phím, thử lại và không tràn ngang. Prettier đạt. Ảnh tại .run/admin-overview-contrast.

## Bộ chọn giờ và nhân viên trong lịch — 08/12/2026

Hai chat đã chạy lại và hoàn tất. Edge kiểm tra 1440/360px cho thao tác cuộn cột Giờ/Phút trong hộp thoại và chọn nhân viên khi thêm ca phát sinh. `git ls-remote origin refs/heads/main` xác nhận c0934c8 trên main, chứa c390863. GitHub Actions 48054363831 đang chạy tại thời điểm kiểm tra. HTTPS health OK, chưa xác nhận hai commit trên VPS. Xem [ERR-017](../docs/operations/ERROR-PLAYBOOK.md#theo-dõi-phát-hành-bộ-chọn-lịch--08122026).

## Hạn mức gói Free và thanh toán một lần

Free có 1 hồ sơ đang hoạt động mỗi chi nhánh. Backend áp hạn mức từ gói production còn hạn khi tạo/kích hoạt hồ sơ, từ nhập Excel và tuyển dụng tới tạo tài khoản của quản trị. Hộp nâng cấp giữ form phía sau. Đơn chờ cùng lựa chọn được tái sử dụng ngay cả khi yêu cầu đến từ hai tab với hai khóa khác nhau. IPN đúng đơn cập nhật gói một lần; sandbox không mở hạn mức thật. Không tạo giao dịch tiền thật.

Kiểm tra PostgreSQL: nhóm 61 test có hai fixture lời mời cần bổ sung gói trả phí. Rerun subscription và employee directory đạt 12, kiểm lại 2 test hạn mức/mua lặp sau thay đổi cuối đạt. TypeScript, Ruff, ESLint kiểm theo phạm vi và 16 Vitest API đạt. Edge fixture tại .run/verify-employee-limit.mjs đạt 1440/360px. Bản sửa ở workspace.

## Giữ phiên khi quay lại tab — 08/12/2026

Frontend chỉ báo phiên hết hạn khi refresh trả 401, giữ phiên hiện có khi lỗi mạng/429/5xx. Lần khởi tạo lỗi có Thử lại và giữ đường dẫn. Dùng Web Locks để các tab lần lượt sử dụng cookie refresh trên trình duyệt hỗ trợ. Vitest 30 test, TypeScript, ESLint theo phạm vi, Prettier và diff check đạt. Edge fixture `.run/verify-auth-refresh-recovery.mjs` exit 0: /app phản hồi 503 khi làm mới, không hiện form đăng nhập, Thử lại mở lại /app. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#mất-phiên-khi-quay-lại-tab--08122026). Chưa kiểm bằng phiên thật của người dùng hoặc triển khai VPS.

## Danh mục ca làm việc cố định

Form tạo và sửa ca cố định gom chi nhánh, bộ phận, giờ ca/nghỉ, phút đi muộn/về sớm, check-out, tăng ca, cách tính giờ, thứ tự và trạng thái. Chi nhánh theo ngữ cảnh đang chọn. Dữ liệu lưu trên mẫu với migration 0076. Edge fixture 1440/360px kiểm tra lưu, mở lại và nút Xem danh sách ca. Ruff, TypeScript và diff check đạt. PostgreSQL test mẫu ca đạt. Push 0a93375, GitHub Actions 48042270199 success. VPS phát hành lúc 17:52:57, HTTPS health OK. Edge fixture trên VPS 1440/360px đạt, không ghi mẫu thật.

## Sidebar admin chỉ mở một nhóm — 08/12/2026

Commit af9dcbc. Mở nhóm mới sẽ đóng nhóm trước đó. Nhấn lại nhóm đang mở sẽ thu gọn. Điều hướng trực tiếp chỉ mở nhóm chứa trang đích, còn Tổng quan đóng các nhóm. Edge fixture 390/1440 px xác nhận bằng click và Enter. ESLint đạt. GitHub Actions 48042270199 success. VPS chạy 0a93375 chứa af9dcbc, release success lúc 17:52:57 giờ Việt Nam và HTTPS health OK. Edge fixture public 390/1440 px exit 0, kết quả ở .run/admin-sidebar-public. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#sidebar-admin-chỉ-mở-một-nhóm).

## Thu gọn Tổng quan trên laptop

Tổng quan giảm đệm, nút lọc cao 34px, rút nhãn và bỏ chân trang lặp. Giữ chọn chi nhánh/ngày, chỉ số, tóm tắt lương, lịch và liên kết công việc. Danh sách dài cuộn trong thẻ. Edge fixture 1440×768, 1366×768 và 1024×600 đạt kiểm tra không cuộn toàn trang với dữ liệu trống và có ca/công việc, mở tóm tắt lương và lọc ngày. ESLint đạt. Ảnh .run/dashboard-compact.

## Phát hành toàn bộ thay đổi — 08/12/2026

Commit 7f6bf01 gồm 29 tệp, đã push main. GitHub Actions 48037012869 qua frontend/backend/images. TypeScript, ESLint (3 cảnh báo Fast Refresh hiện có), Vitest 25 test, Ruff và PostgreSQL 5 test đạt. VPS chạy commit này từ 17:21:05 giờ Việt Nam, migration 0075 và HTTPS health OK. Edge fixture trực tiếp bản public đạt ở 1440/390px cho màu ca quên check-in và chú thích. Ảnh `.run/attendance-colors-vps-1440.png`.

## Màu trạng thái bảng chấm công — 08/12/2026

Bảng chi tiết hiện ca từ ActiveAssignment của lịch công bố. Ca đã kết thúc thiếu check-in hiện đỏ theo từng nhân viên; ca tương lai hiện xám. Chấm công thiết bị, bổ sung công gắn ca và nghỉ đã duyệt được dùng khi phân loại. Chú thích dùng cùng màu với bảng và giải thích biểu tượng chỉnh sửa/tăng ca. Tổng giờ và Excel vẫn lấy giờ công đã duyệt. PostgreSQL test_weekly_operations.py 3 passed, gồm hai người cùng bỏ lỡ ca, cập nhật trạng thái sau khi có check-in, quyền nhân viên và giữ tổng giờ 0. Edge fixture 1440/390px, Ruff, ESLint, TypeScript, Prettier và diff check đạt. Ảnh `.run/attendance-colors-1440.png`. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#màu-trạng-thái-bảng-chấm-công--08122026).

## Minh hoạ Tổng ca làm việc

Thẻ Tổng quan dùng minh hoạ quán cà phê WebP 840×630 có alpha, khoảng 116 KB. Edge fixture ở 1440 và 768px xác nhận ảnh tải và nằm trong thẻ, không tràn ngang. Prettier và ESLint theo phạm vi đạt. Ảnh kiểm tra ở .run/dashboard-cafe-art. Bản sửa trong workspace.

## Bốn lựa chọn trạng thái duyệt

Bộ chọn chung desktop/mobile hiển thị Chưa duyệt, Đã duyệt, Đã từ chối, Đã huỷ. API trả yêu cầu huỷ theo chi nhánh và quyền hiện hành. pytest backend/tests/test_approvals.py đạt 4 test, Ruff đạt, Edge fixture .run/verify-approval-four-statuses.mjs đạt 1440/360px. Push main 3ad3c5b.

## Màu menu thao tác — 08/12/2026

Nút xổ xuống ở Hợp đồng, Nhân viên, Bảng lương và Giao việc nhanh dùng xanh đậm khi hover/mở, menu cùng màu và chữ trắng. Edge fixture CSS 1440/390px đạt cho bốn nhóm: hover nút, trạng thái mở, nền panel, màu chữ và hover mục. Dùng token xanh hiện có, giữ các thay đổi khác ngoài bản phát hành.

VPS chạy 778b5ea từ 16:28:39, GitHub run 48028177061 success, HTTPS health OK và asset public có selector menu mới.

## Bộ lọc trạng thái Trung tâm yêu cầu

Thanh lọc desktop và bộ lọc mobile có Chưa duyệt, Đã duyệt, Từ chối / Trả lại, Tất cả trạng thái. API dùng chung cho bảy mục duyệt đã kết nối. Kết hợp trạng thái với tên và ngày gửi, giữ số đếm menu theo yêu cầu đang chờ duyệt. Hồ sơ đã xử lý chỉ xem. PostgreSQL test_approvals.py và test_approval_workflows.py đạt 10 tests. Edge fixture .run/verify-approval-status.mjs đạt 1440/360px. GitHub Actions 48026635566 đạt cả ba nhóm. VPS chạy 24d1267 lúc 16:19:38 giờ Việt Nam, health OK. Edge trên website thật với dữ liệu giả lập đạt 1440/360px. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#bộ-lọc-trạng-thái-yêu-cầu-duyệt).

## Thanh công cụ và trạng thái kiểm tra lịch — 08/12/2026

Trang lịch thủ công gộp bộ lọc và thao tác vào một thanh; màn hẹp xuống dòng trong cùng khung. Tiêu đề ngày/tên ca đen đậm. Kiểm tra hiển thị Đang kiểm tra và khóa trong lúc API chạy, trả về Kiểm tra khi kết thúc. Lỗi hiển thị tên nhân viên, ca nếu có và vị trí còn thiếu; thành công đổi màu nút và thông báo cho trình đọc màn hình. Edge fixture 1440/1280/360px đạt, gồm bố cục một hàng ở 1440px, không tràn ngang, lỗi trùng giờ và thiếu người, kiểm tra lại thành công. Prettier/ESLint theo phạm vi, TypeScript và diff check đạt. Ảnh `.run/schedule-toolbar`. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#thanh-công-cụ-lịch-và-kiểm-tra--08122026).

- VPS đã lên dd830a3 lúc 16:13:06 giờ Việt Nam. CI 48025368791 đạt cả ba job. Edge public 1440/1280/360px đạt cả phản hồi lỗi và kiểm tra lại thành công với API giả lập. Health VPS OK. Commit 278839c không được triển khai vì lỗi CI khi tách hunk; dd830a3 đã sửa lỗi trước khi phát hành.

## Tối ưu ca thiếu người và đối chiếu giờ

- `npm run build` tại `frontend` exit 0. Vite hoàn tất trong 4 phút 53 giây, có cảnh báo import tĩnh/động dùng chung và kích thước chunk. Kết quả áp dụng cho workspace local. Bước phát hành cần tách phạm vi T05 khỏi các chỉnh sửa đang có và chạy migration 0075.
- Kiểm chứng lại 08/12: 23 ca PostgreSQL đạt khi chạy `pytest` ngoài sandbox, gồm hai ca tối ưu/chức vụ và các bộ test solver, workflow, sửa ca, ca phát sinh. `node .run/verify-optimize-staffing.mjs` đạt trên Edge 1440 và 360px với API giả lập. Ruff và `git -c core.whitespace=cr-at-eol diff --check` đạt. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#đối-chiếu-giờ-và-chức-vụ-khi-tối-ưu-lịch) cho hai lỗi quyền Windows đã vượt qua.

T05: OR-Tools ưu tiên lấp vị trí, sau đó giảm tổng số phút thiếu so với mục tiêu. Kết quả hiện ca thiếu và giờ đăng ký, giờ nháp, giờ đề xuất. Form Tối ưu lịch có tùy chọn chỉ nhận lịch đủ người. Migration 0075 thêm chức vụ bắt buộc theo từng nhu cầu ca, có kiểm tra cùng cơ sở và cùng quy tắc gán/áp dụng. Lịch công bố vẫn phải qua kiểm tra đầy đủ.

PostgreSQL: pytest test_domain_solver_ai.py, test_workflows.py, test_shift_edit.py và test_extra_shifts.py đạt 21 test. pytest test_optimizer_staffing.py đạt 2 test sau sửa assertion ERR-010. Ruff, TypeScript và ESLint đạt. Edge fixture .run/verify-optimize-staffing.mjs đạt 1440 và 360px, ảnh .run/optimize-form-360.png và .run/optimize-review-360.png. Kiểm tra UI dùng dữ liệu giả lập. Bản sửa ở workspace, khi phát hành cần chạy migration 0075.

## Thêm người ngay trong ca làm việc — 08/12/2026

Lịch theo ca có dấu cộng dưới nhóm nhân viên ở ca thường và ca phát sinh. Thêm người giữ nguyên ID, ngày và giờ của ca, kể cả khi đã đủ số vị trí cũ; nhu cầu tăng trong bản nháp bằng migration 0074. Ca mới trong bản điều chỉnh không thay đổi snapshot đã công bố. Bỏ nhãn Bản nháp vN khỏi thanh thao tác lịch thủ công. Edge fixture desktop 1440/mobile 360 đạt: dấu cộng ở sáng/chiều, thêm người thứ ba vào ca phát sinh vẫn một ID, loại người đã chọn và không tràn ngang. Ảnh `.run/schedule-plus-cards.png`. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#dấu-cộng-trên-ca-đã-có-nhân-viên--08122026).

PostgreSQL: 15 test ca phát sinh và workflow đạt; chạy lại riêng 3 test đạt, có hai yêu cầu đồng thời cùng version cho một kết quả 200 và một 409. TypeScript, ESLint, Ruff và kiểm tra khoảng trắng đạt.

- VPS đã lên b9aac48 lúc 13:21:42 giờ Việt Nam, GitHub run 48000002987 cả 3 job success, Alembic 0074, health OK. Edge fixture trực tiếp khub.io.vn 1440/360px exit 0, không ghi lịch thật. Ảnh `.run/schedule-plus-cards-vps.png`.

## Tổng quan tất cả cơ sở cho admin — 08/12/2026

Theo AC07, dưới biểu đồ Tổng quan có bốn thẻ: tổng cơ sở, hoạt động, tạm khóa và hợp đồng sắp hết hạn. Các thẻ trạng thái mở danh sách theo đúng bộ lọc; thẻ hợp đồng mở số lượng theo cơ sở. Chế độ contracts_only của API admin dùng cùng quyền hiện có và tổng hợp cả cơ sở tạm khóa, không trả nội dung hợp đồng. TypeScript, ESLint, Ruff và Edge fixture 390/1440 px đạt. PostgreSQL qua hai test quyền/phạm vi, gồm hợp đồng ở cơ sở khóa. Ảnh và kết quả local tại .run/admin-branch-overview. Commit 7932cb5, GitHub Actions 47998918434 đạt cả ba nhóm. VPS cursor khớp commit, khub-release success và HTTPS health OK. Edge fixture trực tiếp trên khub.io.vn đạt ở 390/1440 px. Kết quả tại .run/admin-branch-overview-public. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#thẻ-tình-hình-cơ-sở-admin--08122026).

## Xác nhận trang Xu hướng công khai — 08/12/2026

Bản khub.io.vn phục vụ bố cục chứa sửa đổi e4d6742. Edge fixture trực tiếp trên domain 390/1440 px exit 0, xác nhận một tiêu đề chính và biểu đồ trong trang Xu hướng. Ảnh tại `.run/admin-trends-public`. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#tiêu-đề-xu-hướng-trên-bản-công-khai--08122026).

## Thẻ từng nhân viên trên lịch làm việc — 08/12/2026

Bảng theo ca dùng thẻ tên ca, giờ và tên nhân viên cho từng phân công ở cả ca cố định và ca phát sinh. Khi còn thiếu người, giữ số vị trí và thao tác chọn vị trí. Edge fixture 1440/360px xác nhận hai thẻ trong cùng ô ca cố định, hai thẻ ca phát sinh và thêm người thứ ba từ dấu +. Ảnh tại `.run/schedule-person-cards.png`. Prettier, ESLint và kiểm tra khoảng trắng đạt. Commit 3853d01 push main, GitHub Actions 47997286127 success, VPS xác nhận đúng commit lúc 13:00:09. HTTPS health OK và Edge fixture trên website public đạt ở 1440/360px. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#thẻ-nhân-viên-trên-bảng-lịch-tuần--08122026).

## Đối chiếu lại phần dưới bảng Lịch làm việc trên VPS — 08/12/2026

Kiểm tra theo ảnh báo còn khối cũ. Trên bản df5bd29, Edge fixture public 1440/360px, cả lần mở trực tiếp lẫn tải lại với service worker mặc định, đều không còn ba phần ở cuối bảng. Kiểm tra lịch và mở xác nhận công bố đạt, không công bố dữ liệu thật. Ảnh cuối bảng ở `.run/schedule-bottom-recheck-vps`. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#kiểm-tra-khối-dưới-bảng-lịch-còn-hiện--08122026).


## Bỏ tiêu đề trùng trên trang Xu hướng — 08/12/2026

Trang Xu hướng và Tổng quan dùng một tiêu đề chính của khối phân tích. Bỏ dòng phụ dưới tiêu đề, mô tả đơn vị thời gian và lời hướng dẫn dưới biểu đồ. Giữ chú giải, bộ lọc và chức năng xem số liệu. Edge fixture theo `node scripts/verify-admin-analytics.mjs` exit 0 tại 390/1440 px, xác nhận một H1 và biểu đồ hiển thị sau khi điều hướng từ sidebar. Prettier và ESLint theo phạm vi đạt. Ảnh tại `.run/admin-trends-clean`.

## Thu gọn Tổng quan admin — 08/12/2026

Theo AC06, đưa khối xu hướng lên đầu nội dung và chuyển các thẻ theo dõi, thẻ doanh nghiệp/cơ sở xuống phần Vận hành nền tảng. Thẻ chỉ giữ nhãn, số và biểu tượng khi có. Rút gọn mô tả biểu đồ và giữ bộ lọc, làm mới, trạng thái tải/lỗi cùng chi tiết từng mốc. Phạm vi frontend admin, dùng API hiện có. Prettier, ESLint và TypeScript đạt. `node scripts/verify-admin-analytics.mjs` exit 0 với fixture Edge 390/1440 px, xác nhận biểu đồ ở đầu, thẻ gọn, bộ lọc, bàn phím, thử lại khi lỗi và không tràn ngang. Kết quả và ảnh tại `.run/admin-compact`. Nhật ký kiểm chứng tại [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#bố-cục-admin--08122026).

## Thêm ca phát sinh từ lịch tuần — 08/12/2026

Dấu + mở hộp thoại tạo ca theo ngày, nhập tên và giờ, tìm và chọn nhiều nhân viên. Lịch nhóm thẻ theo tên và khung giờ, với dấu + điền lại ca và bỏ khỏi danh sách những người đã phân công vào khung đó. API lưu toàn bộ cùng giao dịch, áp dụng quyền ghi lịch và kiểm tra quy tắc phân ca hiện có. Migration 0073 bổ sung dấu phân loại ca phát sinh. Ruff, TypeScript và ESLint đạt. Sau recovery ERR-004, pytest test_extra_shifts.py và test_shift_edit.py đạt 2 tests trên PostgreSQL local. GitHub Actions 47994705236 đạt cả ba nhóm kiểm tra. VPS cursor eb79d93, service success lúc 12:40:17 giờ Việt Nam, HTTPS /api/health trả ok. Edge fixture trên khub.io.vn đạt ở 1440px và 360px với dữ liệu giả lập, kiểm tra tìm và thêm hai người rồi dùng dấu + cùng khung giờ để thêm người thứ ba. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#thêm-ca-phát-sinh-từ-lịch-làm-việc--08122026).

## Bộ chọn ngôn ngữ tài khoản —30/11/2026

- Bản kế tiếp eb79d93 cũng đạt kiểm chứng Edge public 1440/360px sau khi VPS chuyển phiên bản lúc 12:40:17; HTTPS health OK.

## Thu gọn phần dưới bảng Lịch làm việc — 08/12/2026

Trang lịch phân công bỏ khối Thao tác lịch, thống kê lặp lại và ghi chú dưới bảng. Các thao tác tạo bản nháp/điều chỉnh, kiểm tra, tối ưu và công bố dùng thanh phía trên, giữ điều kiện quyền, trạng thái và xác nhận hiện có. Edge fixture 1440/360px đạt kiểm tra bố cục, gọi validate, mở/hủy xác nhận công bố, không gửi yêu cầu công bố. Ảnh `.run/schedule-clean-footer`. Prettier và ESLint theo phạm vi đạt.


## Triển khai nút nổi về đầu trang — 07/12/2026

Main đã có bbcbdef. VPS cursor khớp commit, khub-release.service Result=success lúc 22:42 giờ Việt Nam; HTTPS /api/health trả ok. Edge public exit 0 ở 390px và 1440px, nút hiện khi cuộn xuống và đưa về đầu trang khi bấm. Trong lượt theo dõi, GitHub REST giới hạn quota nên xác minh bản phát hành qua journal và cursor VPS.


## Thu gọn form cấu hình WiFi — 07/12/2026

Form Tổng quan và Cài đặt dùng footer chung, Tải lại cấu hình bên trái và Lưu bên phải. Web điền cấu hình chi nhánh đã lưu; app đọc SSID/BSSID đang kết nối qua bridge rồi điền nháp. Lỗi tải giữ giá trị đang nhập, nút Lưu là thao tác gửi PUT. Edge fixture 1440/390/320px và bridge Android giả lập 390px đều đạt, gồm đo footer, xác nhận khi có nháp, giữ bản nháp lúc lỗi và đúng một PUT sau Lưu. TypeScript, ESLint, Vitest 25 tests và Ruff đạt. Ảnh tại `.run/wifi-compact`. Xem [nhật ký](../docs/operations/ERROR-PLAYBOOK.md#thu-gọn-biểu-mẫu-wifi--07122026).


## Thông báo thiết lập WiFi chấm công — 07/12/2026

Popup bắt buộc trên trang Tổng quan chủ cơ sở hiển thị tên chi nhánh, trạng thái WiFi và giải thích mục đích chấm công qua WiFi. Dùng xanh KHub cho khung và nút với hover xanh đậm. CSS scoped ở bước thông báo, giữ form và điều kiện mở hiện có. Edge fixture 1440/390/320px exit 0, xác nhận nội dung, màu nút, focus trong dialog, mở form và lưu đúng một lần, popup không hiện lại sau lưu. Đã xem ảnh desktop/mobile tại `.run/wifi-notice-khub`. Prettier, ESLint và kiểm tra khoảng trắng theo phạm vi đạt.


## Triển khai menu ảnh đại diện lên VPS — 07/12/2026

Commit 36756bc push main, GitHub Actions 47846469152 frontend/backend/images success. Cursor VPS khớp commit và khub-release.service Result=success lúc 22:00 theo giờ Việt Nam. HTTPS /api/health trả ok, CSS public index-BNk-A5M2.css chứa kích thước mới. Edge fixture trên URL public exit 0 ở 1440×900, 1024×600 và 390×700, menu không tràn và Escape trả focus về ảnh đại diện. Kiểm tra dùng dữ liệu giả lập, không đăng nhập bằng tài khoản thật. Xem [nhật ký](../docs/operations/ERROR-PLAYBOOK.md#kiểm-tra-menu-ảnh-đại-diện-trên-vps--07122026).


## Thu gọn menu ảnh đại diện — 07/12/2026

Menu trên thanh đầu trang dùng khung 320px, giảm padding phần nhận diện và giữ hàng 40px desktop, 44px trên màn hình hẹp. Edge fixture trang /app exit 0 ở 1440×900, 1024×600 và 390×700. Tất cả mục gồm Đăng xuất nằm trong viewport, scrollHeight bằng clientHeight, Escape đóng và đưa focus về ảnh đại diện. Đã xem ảnh tại `.run/avatar-menu-1024x600.png`. Prettier CSS và git diff check theo phạm vi đạt.


## Nút về đầu landing page — 07/12/2026

Chân trang landing có liên kết Về đầu trang, đưa vị trí cuộn và focus về đầu nội dung chính. Edge exit 0 ở 390 và 1440px, kiểm tra bấm chuột và Enter, tiêu đề đầu trang hiện lại, và không có nút ở trang Liên hệ. Prettier cho TSX với CRLF, CSS và diff whitespace đều đạt. Xem [ERR-088](../docs/operations/ERROR-PLAYBOOK.md#err-088-git-diff--check-coi-crlf-là-khoảng-trắng-cuối-dòng-30112026).


## Nền logo đăng nhập mobile — 06/12/2026

Dùng chung gradient xanh–cam của màn chọn loại tài khoản cho header đăng nhập ở viewport tối đa 820px. Logo giữ căn giữa, có nền sáng để chữ KHub rõ trên gradient. Prettier ba tệp CSS và kiểm tra khoảng trắng đạt. Edge fixture exit 0 ở 320, 390 và 1440px, kiểm tra gradient, căn logo, thao tác bàn phím với bộ chọn ngôn ngữ và không tràn ngang. Ảnh đã xem tại `.run/login-gradient-390.png`. Lỗi thao tác xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#gradient-logo-đăng-nhập-mobile--06122026).

## Duyệt lịch gọn hơn và màu tương tác nút xanh — 06/12/2026

Theo plan 47, cửa sổ cấu hình giữ bố cục hai cột trên desktop và xếp một cột trên mobile. Tiêu đề 20px, nhãn 15px, mô tả 13px và khoảng cách gọn hơn. Các nhóm nút nền xanh dùng xanh đậm khi rê chuột và đậm hơn khi nhấn. Thay đổi chỉ ở CSS, giữ API và dữ liệu đăng ký.
- Edge 1920px với fixture API đã kiểm tra màu hover/active của nút mở và lưu, nhãn 15px, ba kiểu đăng ký, chọn giờ, sao chép ca, lưu và mở lại. Ảnh ở `.run/registration-ui-2026-12-06/weekly-1920.png`. Lượt 390px chạy chung dừng ở bước mở trang khi máy thiếu bộ nhớ. Build đã qua `tsc -b` rồi dừng ở bước Vite transform trong lượt chạy song song.

- Edge chạy riêng 390px exit 0, gồm đổi màu hover/active, chọn giờ, sao chép ca, lưu và mở lại, thử lại sau 409, không tràn ngang hoặc lỗi JS. Đã xem ảnh hai kích thước. Kết quả tại `.run/registration-ui-2026-12-06/results.json`.

- Kiểm tra CSS của commit `3aba108` bằng esbuild: 19 tệp transform thành công, không cảnh báo. Build production chạy riêng qua TypeScript, sau đó dừng Vite ở bước transform vì không có thêm đầu ra; chưa xác nhận bundle production.
- Kiểm tra khoảng trắng `git -c core.whitespace=cr-at-eol diff --check` exit 0. Lỗi chạy công cụ xem [nhật ký duyệt lịch](../docs/operations/ERROR-PLAYBOOK.md#rà-giao-diện-duyệt-lịch--06122026).


Theo ảnh: panel ngôn ngữ chỉ còn lựa chọn Tiếng Việt/English, bỏ câu mô tả. Hai lựa chọn dùng radio input cùng `name`, hiển thị cờ/nhãn, trạng thái chọn xanh, focus-visible; đổi lựa chọn vẫn đi qua `useLocale`, đồng bộ trang đăng nhập và localStorage hiện tại. Prettier check, ESLint `MobileAccount.tsx`, `npm run typecheck` và `git diff --check` đều exit0. Không đổi persistence/locale contract.

## Tài khoản mobile: ba trang trượt ngang —30/11/2026

Không tìm thấy thư mục `user_info`; dùng route `/employee/account` hiện có trong `MobileAccount.tsx`. Thẻ tên/email thành hàng hồ sơ lớn bấm được tới `/profiles`, icon mini hai mũi tên phủ góc avatar mở bộ chọn cơ sở (`/branches`), không giả lập đổi tài khoản đăng nhập. Nội dung chia 3 trang tab Tài khoản/Cài đặt/Hỗ trợ, bấm tab trượt track ngang; vuốt ngang đổi trang, vuốt dọc vẫn cuộn bình thường; vùng vuốt né 24px mép màn hình để giữ thao tác back hệ điều hành, multi-touch không đổi tab. Trang giữ rows/actions đã có: hồ sơ/bảo mật/thông báo; giao diện/ngôn ngữ/version; giới thiệu/góp ý/cộng đồng/đăng xuất. Tab ARIA, trang không hiện dùng inert, vùng điều khiển ≥44px, transition tắt khi prefers-reduced-motion. Prettier check 3 file, ESLint `MobileAccount.tsx`, `npm run typecheck`, `node --check scripts/verify-mobile-account.mjs`, `git diff --check` đều exit0. Browser/device visual review chưa chạy do ERR-093 (Edge bị spawn EPERM và CUA browser không khả dụng); cập nhật verifier hiện có cho ba tab và icon đổi cơ sở, chưa chạy do giới hạn browser. Tra cứu source cuối lượt bằng `rg` sửa sang `-F` sau regex quoting PowerShell lỗi, ghi tại [ERR-094](../docs/operations/ERROR-PLAYBOOK.md#err-094-rg-regex-trong-powershell-dùng-dấu-ngoặc-kép-bị-parse-sai-30112026).

## Giới thiệu KHub và trạng thái nhận thưởng —30/11/2026

Theo 2 ảnh mẫu: giữ bố cục trang dài trên mobile gồm banner, thẻ chia sẻ/link, nhóm đối tượng, quy chế, cách tham gia và thẻ thông tin nhận thưởng; font SF/system, cấp chữ tiêu đề/nội dung và bo góc theo giao diện tài khoản hiện hữu. Chép ý tham chiếu về mã mời, hai mức hoa hồng 20%/25% theo doanh thu 15 triệu, trả ngày 05, không giới hạn lượt và điều kiện mua bản quyền; không áp dụng các điều khoản/brand iPOS sang KHub. Quy chế Khub hiện không có chương trình giới thiệu thưởng đã duyệt, không có mã referral hoặc luồng thanh toán; giao diện ghi rõ chưa mở, không hứa tiền/tỷ lệ/ngày trả, không thu thông tin ngân hàng. Link ứng dụng chỉ mở app, account/quyền do cơ sở cấp. Thêm đường dẫn Bản tin và hướng dẫn tới `/internal/bulletins`; nút sao chép link có trạng thái thành công/lỗi; thẻ thưởng cuộn về nội dung quy chế. Không API/schema/DB thay đổi.

Prettier 3 file, ESLint `MobileAccount.tsx`, `npm run typecheck`, `node --check scripts/verify-mobile-referral.mjs` exit0. Fixture browser không chạy được: Edge headless `spawn EPERM`, CUA browser unavailable; chưa xác nhận ảnh 360/390/1440. Đã ghi [ERR-093](../docs/operations/ERROR-PLAYBOOK.md#err-093-browser-review-referral-không-chạy-được-30112026). Tiếp theo: chạy browser review ở môi trường có provider, kiểm tra copy link/scroll/overflow. Không chạy chương trình referral, truyền tin cho người ngoài, API hay lưu payment info.

## Đối chiếu tờ nhiệm vụ với source —30/11/2026

Read-only sản phẩm, ghi [evidence đối chiếu](../docs/verification/THESIS-REQUIREMENTS-AUDIT-2026-11-30.md). Có module/stack cốt lõi, chưa kết luận hoàn thành toàn bộ đề tài: thiếu bằng chứng khảo sát thực địa/AI online-quality/nghiệmthu bảncuối và bộ bàn giao. Sơ đồ kiếntrúc cũ mộtcơsở/hairole/khôngRedis cần đồngbộ source. Pytest lõi khôngDB6passed22.70s; scheduler artifactvalidator exit0,24cases144runs/checksums/matrix/hardvalid; Vitest6files19pass3.36s. Typecheck lượtđầu TS1005 EmployeeServices.tsx(66,1767), file thayđổi tronglúc rà; đangchạy kiểmtrađộclập bảnhiện tại, chưaclaim buildpass. [ERR-079](../docs/operations/ERROR-PLAYBOOK.md#err-079-typecheck-trong-lúc-source-đang-thay-đổi-30/11/2026). Không tạo/resetDB/provider/deploy. Tiếp: chốt source/checks và nghiệmthu PG/E2E/AI thật, cậpnhật hồsơ/slide/package.

## Lịch nhân viên mobile và lịch chung —30/11/2026
Ảnh người dùng ngày 30/11 cho thấy lỗi: banner “Một tuần của bạn” vẫn hiện, lịch cá nhân không có dải tuần/thẻ ngày. Đã sửa CSS để ẩn PageHeading xuyên `.route-scene`, đặt ba thẻ tuần trước danh sách bảy thẻ ngày cá nhân, hiện “Không có lịch” khi trống và giữ chi tiết/đổi ca cho ngày có ca. Lịch chung xếp bộ lọc → dải ngày → “Ca phát sinh” → các khung ca; bộ lọc mở sheet bộ phận/tìm nhân viên, lọc đúng người, avatar bấm để xem tên. Vuốt ngang đổi tuần/ngày; pinch được cô lập khỏi swipe ngày. Header mobile có tiêu đề + lịch chung + hỗ trợ + home; tai nghe mở hướng dẫn mục đích và route 9 chức năng nhân viên. Backend GET `/me/schedule/shared?pid=` trả projection tối thiểu phân công published cùng branch, policy personal.

Sau ảnh: Prettier trên 3 file và `npm run typecheck` exit0; ESLint targeted cho `Employee.tsx`/`ShiftWeekCalendar.tsx` exit0; `git diff --check` chạy từ workspace root exit0. Chưa xác nhận trực quan browser/thiết bị sau patch, không claim pixel-perfect. Đã ghi nguyên nhân và hướng sửa tại [ERR-091](../docs/operations/ERROR-PLAYBOOK.md#err-091-lịch-làm-việc-mobile-còn-tiêu-đề-cũ-và-bố-cục-sai-30112026); lệnh check sai working directory được ghi tại [ERR-092](../docs/operations/ERROR-PLAYBOOK.md#err-092-lệnh-check-frontend-chạy-nhầm-workspace-30112026). Backend test `backend/tests/test_employee_app.py` trước đó 3 passed (fixture ERR-089); không chạy lại cho thay đổi frontend này.

## Icon lễ/kỷ niệm trên lịch —29/11/2026
calendar-events.ts danh mục13ngày dươnglịch cốđịnh, CalendarEventMark iconflag/tooltip hover+keyboard. LeaveDayPicker wrapper giữmark tươngtác cảngày đãqua disabled; ShiftWeekCalendar header cùngmark khôngthêmchiềucao. Không API sync/âm lịch/nghỉbù; khôngđánhđồngkỷniệm với phép/lương. Chưa browserdoERR025. Typecheck/lint exit0. Nguồn20/11: https://xaydungchinhsach.chinhphu.vn/toan-van-quyet-dinh-so-167-hdbt-ve-ngay-nha-giao-viet-nam-119231120070916265.htm .

## Ba loại nghỉ đã chốt —29/11/2026
Người dùng xác nhận Nghỉ ngày thường/Nghỉ lễ/Nghỉ thai sản. leave-label.ts chuẩn hóa lựa chọn tên ở Catalog/Leave, nhãn legacy nghỉnăm/thaykỳ→ngày thường trong form nhânviên. Nghỉ thaykỳdài chỉ mode chọnrange, khôngloạithứ4. Dữliệucũ/ID/quota giữ nguyên, chỉnh tên qua ownerform cóversion; không tự áp hưởnglương/pháplý hoặc sửaDBlịch sử. Frontendchecks đangchạy.

## Chọn ngày nghỉ trên lịch —29/11/2026
LeaveDayPicker táidùng /leave và form đăngkýca: nhiều ngày clicktoggle hoặc range bắtđầu/kếtthúc inclusive, monthpicker/selectedstate, trọnngàyHCM từngàymai. Nhãn Nghỉphépnăm/Nghỉnăm hiểnthị Nghỉthaykỳ, giữ ID/quota/historyDB không tự chuyển chínhsách. API POST leave-requests/batch1..31interval, reusecreateguard own/overlap/quota/year/31days, commit toàntransaction chặnpartial. Khôngschema; mỗiinterval thành1đơn chờduyệt, range1đơn. Typecheck exit0; lint sau táchlabel đangchốt. Ruffpass, PG leave3passed16.33s + batch1passed3.68s xác nhận rollbackatomic/ownpending/privacy. ERR076 routepolicybatch403 đã sửa/rerunpass; chưa browser cuối.

## Lịch ba khung buổi —29/11/2026
ShiftWeekCalendar chia7ngày×3frame Sáng00–12/Chiều12–18/Tối18–24; subgrid canh hàng cùng chiều cao toàn tuần. Ca giao nhiều buổi xuất hiện từng đoạn [start,end), sốca/tổnggiờ khôngđếmđôi, đổi ca chỉởđoạnđầu. Mốcbuổi là phânnhómUI khôngđổi giờca/nghiệpvụ. Prettier/typecheck/lint exit0; chưa browserdoERR025.

## Ngày hiện tại trong lịch —29/11/2026
Bỏ nhãn Hôm nay khỏi ShiftWeekCalendar; header ngày chung minheight76px/boxsizingborderbox, ngàyhiệntại xanhdươngnhạt#e6f0ff/chữxanhđậm, nềncột#f8fbff. Khôngthêmchiềucaoriêng cho ngàyhiệntại. CSS/JSXonly, chưa browsercuối.

## Đổi mật khẩu dạng nút trong hồ sơ —29/11/2026
Profiles thêm cardBảomật và ChangePasswordButton modal; Settings thay formtrực tiếp bằng cùngbutton. Mật khẩuhiệntại/mới/xácnhận, min12/max128, mismatch chặn gửi; PUTauth/password hiệnhữu, thànhcôngsessionexpired→đăngnhậplại. Khôngbackend/schema, khôngtựđổi credential. Typecheck/lint exit0, chưa browserdoERR025.

## Chuẩn hóa phân cấp trang hồ sơ —29/11/2026
Profiles.tsx/profiles.css: wrapper scoped, page26/section18/name15/body13/meta10–12, spacing20/12/8. Section yêu cầu có heading+description và historybutton cùngnhóm, requestheader name/status, lýdo nềnphụ, actionfooter. Không ảnh hưởng API/quyền. Prettier/typecheck/lint exit0; chưa browser cuối do ERR025 localbrowserunavailable.

## Bỏ cuộn header và thu nhỏ nội dung —29/11/2026
Theo chỉnhý người dùng: employee-app.css nav bỏ overflowxauto/cho wrap, mobile grid4cột không thanh kéo. Thu bannerpadding16/20,title22/body12, shortcut48px, thẻpadding16/title18/giờ22, thôngtinphụ11–12. Giữ CTA sắc nét và chức năng. CSSonly, chưa browser cuối vì ERR025 localbrowserunavailable; khôngclaim responsivepass.

## Phân cấp chữ và màu thẻ nhân viên —29/11/2026
EmployeeHome.tsx/CSS: thêm is-empty để phân biệt thẻ thông tin trống, giảm banner/padding/spacing, body13–14px, ca21px/giờ26px, emptytitle16px. Palette camđất#935337/hover#74412b, xanh#3e624c, nềnneutral. Lịch shortcut xanhđậm/chữtrắng; cácaction border/nền rõ, CTAca camđấtfilled, hover/tập trung keyboard giữ. Khôngphóng to mô tả; thẻtrống không kéo cao bằng thẻca.
Prettier/typecheck/lint exit0. CUA không truycập localbrowser trongchat (ERR025), chưa xácnhận ảnh desktop/mobile cuối; khôngclaim browserpass. Không API/DB đổi.

## Đồng nghiệp cùng ca → xin đổi ca —28/11/2026
API me/schedule thêm teammates id/name cùngactive shift/cơsở; swapoptions thêm employee_id. Calendar thẻnhânviên click→modal giờca/ngườinhận→xinđổica→lọc ca khác của đúngngười, lýdo, đủ ngàygiờ; khôngtự nhậpgiờ và không gửi khi options chưa tải/lỗi/khôngphùhợp. Đóng stale modal khi đổituần; success chờngườinhận/quảnlý. Types đồngbộ, khôngschema.
Ruff/typecheck/lint exit0 (lint sửa !! dư ERR017). PostgreSQL2passed5.42s, positive cùngshiftBob/khôngEve/draftprivate/noticeforeign404; JUnit test-results/coworker-swap.xml. Swapregression2passed10deselected13.77s. Chưa browserpositive/sendE2E; runtime demo hiện khôngđồngnghiệp trongca khôngtạo fake.

## Thời khóa biểu ca làm —28/11/2026
Employee.tsx dùng ShiftWeekCalendar.tsx/CSS:7ngày, thẻca theo buổi/giờ/vịtrí/trạngthái/coworker, giữformswap, caquađêm tiếpngàyhôm sau, hômnayhighlight. Tổnggiờphâncông khôngcôngthực. Banner nextshift giảmcamgắt. BrowserEdge /my-schedule days7/cards3/rootOverflowfalse, screenshotđãxem. Typecheck/lint exit0 sauxóaClock3thừa ERR017. Chưa mobile/overnightfixture; khôngDB/backendđổi.

## Avatar menu và tiện ích lên header —28/11/2026
App employee header gom tuần/chuông/avatar cùng hàng; topbar phụ ẩn cho employee. Avatar mở panel tên/Xem hồ sơ/Đăng xuất tái sử dụng LogoutControl API thật; outside/Escape đóng và focus về trigger. CSS hover/panel/mobile scoped, ownerheader giữ nguyên. BrowserEdge đã click avatar, AX thấy profilelink/logout, screenshot đã xem. Chưa kích hoạt logout để giữ phiên; typecheck/lint exit0.

## Header nhân viên gọn và hover —28/11/2026
employee-app.css: header desktop68px, thu padding/navfont và giữlogout1dòng; hàng tuần44px, giảm khoảng trống đầu; hover nền sage/text xanh đậm, activecamkem, focusvisible và reducedmotion. Thẻlốitắt/yêucầu cóhovernhẹ khôngdịchchuyển. CSSonly, prettierpass. BrowserEdge /employee computedheader68/rootOverflowfalse, screenshotđãxem; chưa testmobilethật/build.

## Tách khung app nhân viên —28/11/2026
Phản hồi người dùng: giao diện trước còn dùng sidebar cũ. App.tsx thêm /employee, /app employee→/employee; header/nav riêng xuyên các trang con, employee-shell không sidebar quản lý, owner/delegate giữ nguyên. CSS specificity ERR073 ban đầu header chiếm hết flex đã sửa .app-shell.employee-shell display:block; browser Edge /employee hiển thị thực, root overflowfalse và screenshot đã xem. Typecheck/lint exit0; chỉ frontend không DB/schema.

## Không gian nhân viên riêng —28/11/2026
Đã viết [ý tưởng/tính năng trước code](39-EMPLOYEE-APP.md). EmployeeHome.tsx/CSS, App routes/nav employee-shell: Hôm nay, ca hiện tại/sắp tới, lối tắt yêu cầu/cá nhân/nội quy và notifications own mark-read. Backend me/schedule bổ sung whitelist tên cùng active shift; types đồng bộ. Tái dùng đăng nhập/mãmời/hồsơ/leave/swap/attendance/internal hiện hữu. Owner/delegate/admin giữ quyền, không schema.
Ruffpass; typecheck/lint exit0, typecheck sau fallbackfield exit0. PostgreSQL4regressionpass18.96s + employee-app1pass3.96s (published-only/notificationforeign404), JUnit test-results/employee-app*.xml. Browser Edge runtime employee /app đã xem heading/nextshift29/11, shortcuts/nav, ảnhdesktop đã xem. Chưa mobile/positivecoworker/fullE2E; Backendlive đã khởi động lại run-local -Reload/startupcomplete để nạp coworkers field; UI không coi thiếufield là không đồngnghiệp. Không build/deploy. Phiếu7ngày/quota3ngày vẫn task riêng chưa done. ERR017 link nội quy đã sửa sang policies.

## Dịu màu banner Tổng quan —28/11/2026
Theo yêu cầu: styles.css dashboard-hero đổi cam đỏ #b63d1c sang cam đất giảm bão hòa #9b5b40; mô tả/link đổi kem #fff4eb. Đo contrast bằng relative luminance: trắng5.30 và kem4.89 (xem kết quả command thực). Chỉ CSS màu, chưa build/browser owner. ERR017 wildcard đã ghi.

## Đối chiếu iPOS bằng browser —23/11/2026
Theo yêu cầu trực tiếp: [plan38](38-IPOS-PAGE-BY-PAGE.md), giữ gate từng trang plan32. CUA Edge phiên đang đăng nhập đã xem dashboard, bảng lương chi nhánh/công ty, mở menu Thao tác read-only; không gửi phiếu/chạy tiền/sửa dữ liệu iPOS. Menu/cột/bộ lọc ghi trong plan38. KHub /payroll browser phiên employee tải bảng empty, không hiển thị owneractions; screenshot đã xem. Chưa browser owner/mobile.
Payroll.tsx/CSS đổi cards→table ngang/sticky, tháng/tên/trạng thái/Lọc/reset, giữ modal tínhdraft/chốt/trả; thêm càiđặtcột và CSVtranghiệntại. Backend payroll list thêm q/status trước count/page và DTO metadata bộ phận/level/loại nhân viên hiện hành. Thiếu nguồn sốca/OT dùng—; không đổi côngthức/snapshot/rulecôngthực. Không tạoDB/schema/deploy.
Ruff exit0; typecheck/lint sau bổ sung display/CSV exit0. ERR017 import/ERR025 clicktimeout ghi playbook. Chưa PostgreSQL/filter/RBAC integration vì testDB thiếu theo ERR004, chưa nghiệmthu page1 hoàn chỉnh nên chưa chuyển triểnkhai page2. CSV không phải XLSX/toànbộ; menu gửi/hủy/thanh toán hàngloạt còn thiếu, không tạo nút giả.

## Lọc và thao tác loại ngày nghỉ —23/11/2026
Theo ảnh/plan17: Catalog leave thêm bộ lọc loại nghỉ/trạng thái, Lọc/Đặt lại, giữ thêm/sửa thật; modal Quy tắc chuyển đổi mô tả phút/giờ, modal Xem ngày nghỉ còn lại chọn nhân viên/tìm kiếm/trang/năm. API GET /leave-balances owner-only + employee scoped, đọc số dư approved theo năm; không migration. Files: Catalog.tsx, LeaveBalanceViewer.tsx, leave.py.
Typecheck/lint sau formatter exit0; Ruff/compileall exit0. Chưa browser/runtime/PostgreSQL endpoint mới vì testDB thiếu theo ERR004; không chứng nhận quyền/race từ static. Quy tắc đổi giờ→ngày hay chuyển dư đang chờ người dùng, nút hiện thông tin chứ chưa sửa công thức. Hạn mức3ngày/tháng/phiếu7ngày vẫn còn thiếu theo checkpoint trước.

## Form xin nghỉ từ đăng ký ca —23/11/2026
Theo yêu cầu trực tiếp/plan17: thêm LeaveRequestForm vào AvailabilityPage. Họ tên/cơ sở tự điền read-only; loại nghỉ + từ/đến + lý do/giải trình; POST API nghỉ hiện hữu, chống submit kép qua Form, báo Chờ duyệt và link /leave. Có loading/error/retry/thiếu loại nghỉ; API vẫn pending/quyền/duyệt độc lập và chặn published conflict. Không migration/backend mới.
Typecheck/lint exit0; node scripts/verify-leave-request-form.mjs exit0: browser Edge1440/360 APIfixture, đúng payload giờ Việt Nam→UTC, read-only tên, mỗi lượt1POST, thông báo chờ duyệt, pageErrors[]. [Evidence](../docs/verification/leave-request-form-2026-11-23/results.json). ERR017 harness thiếu outfile đã sửa và rerunpass. Chưa PG/backendE2E/builddist/deploy; testDB thiếu theo ERR004 lượt trước, không tạo DB. Đăng ký đủ7ngày và kiểm tra tối đa3ngày nghỉ/tháng còn thiếu, không coi form là đã áp dụng rule; ngưỡng liên tiếp chưa chốt.

## Đăng ký đúng ca cơ sở —23/11/2026
T04 theo yêu cầu trực tiếp: Employee bỏ form giờ tự do, chọn ca có sẵn; POST lưu Availability đúng interval ca nếu thiếu, giữ guard deadline/leave/scope và published, audit create. Schedule thêm bảng đăng ký theo schedule.read/scope; admin MFA bảng chỉ đọc trong mục Cơ sở, API phân trang100. Không schema mới. Hủy preference giữ availability để bảo toàn lịch.
Typecheck/lint exit0; Ruff exit0. Quyết định [ADR022](../docs/architecture/ADR-022-REGISTRATION-READ-ACCESS.md). Pytest targeted dừng setup vì khub_test chưa tồn tại (ERR-004), chưa kiểm chứng PostgreSQL/race/quyền/browser runtime. Test đã bổ sung backend/tests/test_direct_registration.py. ERR-017 lookup đã sửa. Tiếp: chuẩn bị testDB thủ công rồi chạy targeted + quyền admin/delegate/foreign/deadline/leave/race và browser trước nghiệm thu hoàn tất.

## Bản thảo báo cáo khóa luận KHub — 23/11/2026

Theo yêu cầu trực tiếp và bộ mẫu Khoa người dùng cung cấp: viết lại5chương, thay nội dung/ảnh dự án cũ bằng KHub;2bìa,nhiệmvụ,cảmơn,mởđầu,nhậnxéttrống,mụclục,danhmục,TLTK,phụlục. TNR13/line1.5 nội dung, các cỡ bìa theo mẫu, A4/lề hướng dẫn. Xuất3DOCX tại output/docx: báo cáo, nhiệm vụ và phiếu đăng ký; nguồn giữ nguyên. Nội dung ghi đúng kiểm thử lịch sử/fixture và giới hạnDB mới/provider/UAT, không thay đổi trạng thái triển khai sản phẩm. Word16/PDF/PNG QA, package scan không còn từ khóa dự án cũ; số trang và manifest cuối trong [evidence](../docs/verification/khub-report-2026-11-23/README.md). ERR075 ghi lỗi renderer/encoding/WordCOM/style và cách khắc phục. Đây bản thảo chưa có chữ ký/nhận xét thực, cần GVHD rà nội dung và bổ sung kết quả nghiệmthu cuối trước nộp10/12. Không deploy hoặc thayDB.

## Admin Console riêng — 23/11/2026

Theo yêu cầu UI/mock/plan37: shell admin riêng, KPI/charts từ metadata được phép, danh mục/detail/filter/CSV, reports, rolematrix và security. App dùng AdminWorkspace giữ MFA gate, tái sử dụng API và forms thật; không đổi RBAC/backend hoặc tạo database. Entry thiết kế riêng http://localhost:5173/admin-design.html dùng dữ liệu minh họa, không import vào App, không fallback khi live lỗi. Phân quyền là ma trận/quy trình, chưa thêm thao tác đổi role toàn nền tảng.

npm --prefix frontend run typecheck/lint exit0. Browser1440/390 pass filter/empty/detailEscape/CSV4rows/roles/reports/security, rootoverflowfalse/pageerrors[]; API adapter fixtures MFA gate0privateReads, empty/error/retrypass. [Evidence](../docs/verification/ADMIN-CONSOLE-2026-11-23.md), [results](../docs/verification/admin-console-2026-11-23/results.json). ERR073 mobileoverflow fixed containingblock; ERR017 import/session/lookup corrected. Ảnhdesktop/mobileđãxem. Chưa builddist/PG/runtime thật, không tự tạo DB/testDB/seed. Các thay đổi nhánh/cơ sở của lượt khác giữ nguyên. Tiếp: xem duyệt UI tại entry thiết kế; chỉ nghiệm thu runtime sau DB do người dùng tạo.

## Sửa chọn/tạo cơ sở — 23/11/2026

Theo yêu cầu trực tiếp/T15/plan30: ERR-076, bỏ khóa bộ chọn khi chỉ có một cơ sở, thêm lối tạo mới cho owner ở thanh bên và route /branches?create=1; phân biệt yêu cầu tạo mới với cơ sở pending. Typecheck/lint exit0; browser API mô phỏng desktop1440/mobile360 pass: creates1, chuyển cơ sở, SSID/QR/stale, pageErrors=[]/không tràn ngang. CSS esbuild bỏ Tailwind directives; chưa PG/backend E2E/QR login. Không đổi DB/API/RBAC, chưa build dist/deploy. [Evidence](../docs/verification/BRANCH-SWITCH-2026-11-23.md). Tiếp: UAT với cơ sở thật và build production khi cần.

## Đổi toàn bộ namespace kỹ thuật sang KHub — 19/11/2026

Theo yêu cầu trực tiếp, [plan36](36-KHUB-TECHNICAL-NAMING.md)/[ADR021](../docs/architecture/ADR-021-KHUB-TECHNICAL-NAMESPACE.md): mã/config Docker/nginx/Redis/JWT/cookie/PWA/storage/scripts/tests/CI và hướng dẫn hiện hành đổi sang KHub. SQL roles thực tế `khub_owner`/`khub_app`, không còn role tên cũ; kết nối cả hai đã xác minh. Chỉ còn database `postgres`, không tự tạo `khub` hoặc `khub_test` để giữ yêu cầu tạo thủ công. Đồng bộ .env, thay secret đã lộ, giữ khóa MFA. API/worker vẫn dừng đến khi người dùng tạo schema/tài khoản.

Ruff, frontend typecheck/lint, 19 unit tests, 5 PWA tests pass. JWT issuer/audience, cookie smoke pass, sai issuer/audience bị từ chối; scan281 activefiles và bundle không có namespace cũ. docker compose config --quiet exit0, CI YAML parse pass (không chạy CI/Docker engine/deploy). npm --prefix frontend run build exit0,4632 modules/7m47s, còn cảnh báo chunk>500kB; dist service worker khớp source. Chưa chạy lại PostgreSQL nghiệp vụ vì chưa có testDB, không dùng kết quả cũ làm chứng nhận runtime hiện tại. [Evidence](../docs/verification/khub-renaming-2026-11-19/checks.json), [roles/DB](../docs/verification/khub-renaming-2026-11-19/final-postgresql.json). ERR074 BOM/CRCRLF xử lý và xác nhận, ERR017 E402 có chú thích bootstrap và Ruff pass.

Tên trong backup/evidence lịch sử giữ nguyên để truy nguyên. Hướng dẫn duy nhất tại [mục11](../docs/operations/HUONG-DAN-CAC-BUOC-THU-CONG.md), SQL QueryTool đã chuẩn bị nhưng chưa chạy. Tiếp theo: người dùng tự tạo `khub`, owner `khub_owner`, chạy SQL và bootstrap theo hướng dẫn; sau đó mới nghiệm thu runtime/database mới.

## Đăng ký chủ cơ sở công khai — 18/11/2026

Theo xác nhận người dùng/ADR-015: /register bỏ invitation, fixedowner + tenant riêng atomic qua /auth/register-owner; employeeinvite giữ /register-employee/APIcũ. Migration0019 onboarding_pending, me/listtypes; wizard tự mở/tiếp tục reload, PUTbranch tạm→Wi-Fi/QR, không branchduplicate. Role-rules/publichelp/plan22/30 cập nhật. PGtargeted15passed2warnings18.83s (scope/race/origin/rate/duplicate/stale+invitationregression); typecheck/lint/Ruff/compile pass; Vitest5suites17pass. EdgeVite1440/360 ownerflow signup1/PUT1/POSTbranch0/reload/nooverflow/pageErrors=[]; branchwizardregression và authlanguage pass; ảnh cuối đãxem. [Evidence](../docs/verification/OWNER-SIGNUP-2026-11-18.md). ERR-004 PGstartrecovery→ready, khôngreset; ERR-006 thiếuenv sửa bằng migrationloader exit0/đãáp0019local. Backendrun-localReload startupcomplete/health200. ERR-010 fixturecontract sửa, không appbug. Chưa builddist/deploy/fullbrowserDBE2E/GoogleOAuth; Wi-Fiweb là hướngdẫn/kiểmtrakếtnối, khôngcheckinauto.

## Onboarding theo phong cách KHub — 18/11/2026

Đã xác nhận onboardingchi nhánh có sẵn: owner→Cơ sở→Thêm cơ sở/Thiết lập chấm công. Theo ảnhthamkhảo, chỉnh BranchOnboarding.tsx/CSS nềnkem-teal#147568/hover#0e594f/điểmnhấncam, progress2bước sticky và nội dung3bước+QR, mobilexếpdọc. Giữ chức năng thật và quyền hiện có, không thêm appnative/check-inWi-Fi giả hoặc đăngkýcánhân. [Evidence](../docs/verification/ONBOARDING-KHUB-2026-11-18.md). Typecheck/lint exit0; node scripts/verify-branch-onboarding.mjs --live cuối exit0,1440/360: creates1/SSIDfixturepersist/stalerecovery/QRdownload/branchentry/loginreturn/nooverflow/pageErrors=[]; ảnh cuối đãxem. APIbrowserfixture, khôngDB/backendE2E; chưa builddist/deploy. Tiếp UAT cơ sở thật; đăngkýcánhân không mãmời chưa triểnkhai.

## Đăng ký theo mẫu — 18/11/2026

Auth.tsx/auth-clean.css/auth-messages: headerQuaylại, title24px, form1cột Email/password/confirm/invitation(required), dấu*, nútĐăngký, divider/Google. Giữ invitation/backendcontract, min12password, contextQR vàlocale; Google chưa cấu hình chỉ phản hồi nhãn, không OAuth. Bỏ mô tả marketing/switch/ownerlink trongregister, màuKHub. Typecheck/lint exit0; Vitest5suites17pass. Edge1440/360 xác nhận4input1cột/title24/locale/back/nooverflow, ảnh đã xem. Runfixture trước đi qua mismatch0registerwrite→matching1write/API422 đúng rồi dừng clickaria-disabled (ERR-013); runcuối dispatchEvent phản hồiGooglepass. ERR-010 countrefresh sửa chỉ register. Evidence docs/verification/register-reference-2026-11-18/results.json và register-*.png. Không PG/backendE2E/builddist/deploy.

## Tiêu đề đăng nhập24px — 18/11/2026

Theo yêu cầu trực tiếp: auth-clean.css scoped portal-heading h1 ở login font-size24px!important, vượt uniform15px. Browser Edge/Vite1440/360 computed24px pass (inline Playwright assertion exit0). Chỉ CSS; chưa builddist/deploy.

## Ô đăng nhập cao35px — 18/11/2026

Theo yêu cầu trực tiếp: auth-clean.css scoped login/password input height+min-height35px/box-sizing border-box/font15px/padding6px; eye33px vừa lòng input. Edge/Vite1440+360 đo cả2input35px/font15px, togglepassword pass, khôngoverflow; ảnh360 đã xem. Evidence docs/verification/auth-inputs-2026-11-18/results.json và login-*.png. Không đổi MFA/register/API; CSS-only, chưa builddist/deploy.

## Banner nền liền và ánh sao — 17/11/2026

Built-in image_gen tạo auth-team-starlight.png tương tự cảnh F&B, giữ asset cũ; Auth.tsx/CSS hòa navy/mask cạnh ảnh và sao opacity5s, reduced-motion tĩnh. Typecheck/lint exit0; Edge1440/1366/1024/360 decode/nooverflow/mask/reduced-motion pass; ảnh cuối1440/1366 đã xem, không vạch cắt. [Evidence](../docs/verification/AUTH-STARLIGHT-2026-11-17.md). ERR-035 mask phải bám mép phần tử ảnh thật, đã sửa. Chưa builddist/deploy.

## Banner ba từ xếp dọc — 17/11/2026

Theo ảnh người dùng: Auth.tsx thay câu dài bằng “Smarter / Shift / Planning”, viết hoa chữ đầu, br cố định mỗi từ một dòng. Edge/Vite1440x900,1366x650,1024x768 xác nhận2br/3dòng, không overflow; ảnh1366 đã xem. Evidence docs/verification/auth-language-2026-11-17/banner-stacked.json và banner-stacked-*.png. Chỉ đổi copy/linebreak, chưa builddist/deploy.

## Tăng cỡ tiêu đề banner — 17/11/2026

Theo yêu cầu trực tiếp: auth-clean.css tăng banner clamp(36px,4vw,64px), thêm ngoại lệ riêng cho h2 trước rule typography15px important hiện có; chữ form giữ nguyên. Edge/Vite ở1440/1366/1024 đo57.6/54.64/40.96px, không overflow; ảnh1440 đã xem. Evidence: docs/verification/auth-language-2026-11-17/banner-size.json và banner-larger-1440.png. ERR-035 tái diễn cascade đã sửa; chưa builddist/deploy.

## Bộ tiếng Anh cho chuyển đổi tài khoản — 17/11/2026

Auth.tsx + auth-messages/locale/auth-errors và props tùy chọn Form: Việt/Anh cho login/MFA/register/activate-owner/forgot-password, nhớ lựa chọn, giữ input, dịch nhãn/hướng dẫn/lỗi/pending/success/title/accessibility. Cùng locale store có thể dùng cho module tiếp theo; chưa dịch landing/dashboard/nghiệp vụ. Typecheck/lint exit0; Vitest5suites/17pass. Edge/Vite1440+360 fixtureAPI qua persistence/navigation/MFA/lỗi đổi ngôn ngữ/success/storageblocked; pageErrors rỗng, MFA khôngoverflow, ảnh đã xem. ERR-013 timeout đầu chưa rõ nguyên nhân, diagnostic+runsau pass; ERR-017 path/encoding đã sửa. [Evidence](../docs/verification/AUTH-LANGUAGE-2026-11-17.md). Không đổi DB/API/RBAC, không backendE2E, chưa rebuilddist/deploy. Tiếp: i18n module nghiệp vụ khi mở rộng phạm vi.

## Sửa màu nút và hover — 17/11/2026

Theo yêu cầu rà tất cả nút: sửa cascade chữ/nền/hover ở styles/brand/public/landing/auth, guard disabled, danger filled/outline, selected navigation và link auth nhạt (ERR-043). Giữ thay đổi auth-focus cùng ngày, login teal #147568→#0e594f. [Evidence](../docs/verification/BUTTON-COLORS-2026-11-17.md). Typecheck/lint exit0; Vitest4suites/13pass. `node scripts/verify-button-colors.mjs` source cuối exit0:1258control occurrences×4states trên1440/360,8public/auth routes và15owner+10employee+1admin routes/matrix; contrast/disabled/focus/pageErrors đều rỗng vớiAPIfixture, không ghiDB. Build1 exit0/1776modules/7m54s nhưng thiếu sửa cuối portal-secondary (ERR-016), build cuối exit0/1776modules/5m9s; probeCSS cuối pass. Browserproduction251controls×4states (cả menu ngôn ngữ mở) exit0, contrast/disabled/focus/pageErrors đều rỗng, ảnh cuối đã xem. Harness đã sửa ERR-010/013/017, không đổi app theo fixture/locator. Không deploy; tiếp UAT dữ liệu thật và các dialog có dữ liệu nghiệp vụ khi cần, không suy APIfixture thành backendE2E.

## Tinh giản đăng nhập — 17/11/2026

Theo yêu cầu trực tiếp: câu banner “Smarter shifts. Better service.”, menu cờ Việt/Anh cho login, nền kem/nút teal, bỏ quảng bá/Google chưa cấu hình/footer. [Evidence](../docs/verification/AUTH-FOCUS-2026-11-17.md). Lint exit0; browser Edge/Vite1440+360 exit0, không overflow, chuyển ngôn ngữ/Escape/input giữ được, màu nút #147568. ERR-017 path và typecheck TS2367 được sửa; kết quả typecheck cuối bên dưới. Không đổi API/RBAC/DB, chưa build dist/deploy; lỗi API và trang tài khoản khác còn tiếng Việt. Tiếp: kiểm tra runtime đăng nhập thật khi cần nghiệm thu auth đầy đủ.

## Tiếp tục PostgreSQL — 16/11/2026

Người dùng báo healthOK từ Terminal của họ; Agent probe5173/8000/55432 vẫn PermissionError13 (ERR-031). Đã thêm `scripts/verify-postgres.ps1` kiểm tra health+actualDB_test rồi fullpytest và xuất JUnit/resultJSON. Parser/ASCII/ValidateOnly/WindowsPowerShell pass; guard từ chối DBcamoc exit3 trước socket. Agent chạy đầy đủ dừng blocked_health, database chưa kiểm tra/pytest_exit_code=null; chưa DBassertionpass. [Evidence](../docs/verification/POSTGRES-VERIFICATION-2026-11-16.md). Không thay runtime/app/DB/firewall, không lặp migration. Tiếp: người dùng chạy script từ Terminal đang có kết nối, rồi đọc báo cáo để sửa lỗi thực.

## Rà soát thao tác đối tượng — 15/11/2026

Theo [plan31](31-OBJECT-ACTION-HARDENING.md), đã sửa form chống gửi trùng/disabled, giữ kỹ năng/bộ phận/khoảng rảnh, thông báo/đăng xuất lỗi, reset lịch theo tuần, focus modal và phản hồi mã mời/lưu/lưu trữ muộn đúng phiên dialog (ERR-036–041). [Evidence](../docs/verification/OBJECT-ACTIONS-2026-11-15.md). Typecheck/lint/Ruff/compile exit0; Vitest4suites/13pass; PWA5pass; backend84tests collected (không phải assertion pass). SourceStrictMode27checks/viewport1440+360 pass; Viteproduction24checks/viewport1440+360 pass vớiAPI mô phỏng, pageErrors=[]/nooverflow. Build cuối36748 exit0/1776modules/333.1s, index491.67KB;5sourceSHA256 trước/sau khớp+manifest6assets. Onboardingproduction sau build pass1440/360. Ảnh cuối đã xem; nút đăng nhập thường#096aaa/hover#07518a, chữ tách khỏi minh họa. Socket5173/8000/55432 vẫn PermissionError13 (ERR-031); fullPG trước dừng migration1error, không business assertion pass. Không đổi DB/RBAC/rule, không deploy; chưa chứng nhận productionruntime/toànbộđềtài. Tiếp: PG thật và fullmutationE2E khi môi trường cho socket.

## Local migration timeout — 15/11/2026

ERR-004 tái diễn: người dùng chạy migration nhận ConnectionTimeout. Cấu hình an toàn kiểm tra cùng127.0.0.1:55432, log xác nhận workspacePostgreSQL shutdown14/11 16:07:04+07. Đã chạy scripts/start-db.ps1: pg_ctl no server running→server started; log15/11 06:02:22+07 listen55432/ready. Script exit1 vì pg_isready từagent noresponse (liên quan giới hạnERR-031), chưa chứng minh kết nối/migration0018/testDBpass. Khôngreset/initdb/đổicredential/firewall. [Evidence](../docs/verification/BRANCH-ONBOARDING-2026-11-14.md#chẩn-đoán-timeout-người-dùng--15112026). Hướng dẫn chạy local cập nhật đủ start-db trước run-local -Migrate -Reload; tiếp người dùng chạy migration từPowerShell có quyềnsocket.

## Branch onboarding theo ảnh — 14/11/2026

Theo yêu cầu trực tiếp/[plan30](30-BRANCH-ONBOARDING.md), bổ sung wizardCơ sở hai bước, tên/province/ward/detail, banner hướng dẫn, card mởlại thiết lập, lưu/xóaSSID có version/audit/owner/objectpermission, QR web thật/tảiSVG/mởlink/copy/error, QRlogin giữbranch context, kiểm tra kết nối không tạo công. Model/migration0018/types/API/editor đồng bộ; legacyaddress giữ được. Không FABi/nativeapp/xác thựcWi-Fi/check-in tự động. [Evidence + ảnh](../docs/verification/BRANCH-ONBOARDING-2026-11-14.md).

Typecheck/lint exit0; frontend4suites/13tests pass; Ruff/py_compile/schema+QR smoke pass. Browser UI1440/360 trênApp thật vớiAPI mô phỏng/esbuildCSS pass tạo1lần/lưu+reopenfixtureSSID/409recovery/tảiQR/dirty/copyerror/QRlogin/nooverflow; ảnh đã xem. Không thayE2Ebackend/phoneUAT. PostgreSQLtest bị chặn ởmigrationfixture socket10013Permissiondenied (ERR-031/004), chưaPGassertionpass hoặc ápmigration0018runtime. Không restart/resetDB. Cần chạy `scripts/run-local.ps1 -Migrate -Reload` từ môi trường có quyềnsocket trước dùngmodelmới, rồi rerunPGtests. ERR-017 ghi thao tác/path/harnessfont và đã sửa; buildđangchạy, kết quảsẽbổsung. Chưadeploy/chưanghiệmthutoànbộT15/T19.

Kết quả cuối onboarding14/11: buildexit0/1776modules/7m40s, index489.39KB/CSS89.29KB; distmarkerwizard/API/CSS verified. ChromeQAcuối `node scripts/verify-branch-onboarding.mjs --production` exit0 trênViteproductionJS/CSS thật+APImôphỏng1440/360, thêmVàochinhánh→/app+contextđúng; nooverflow/nopageerror, ảnhcuối đãxem. `--collect-only`7PGtests collected, chưaassertionPGpass; runtime migration0018vẫnbịERR-031chặn. Chưadeploy.

## Auth copy placement, hover and Google affordance - 14/11/2026

ERR-035: preserve illustration blank space using contain/bottom and smaller editorial copy; override brand hover specificity with scoped dark blue #07518a. Added Google button on password login only, disabled with explicit not-configured message; no Google OAuth backend found, full Google login remains pending provider setup and backend integration. [Evidence](../docs/verification/AUTH-ASSET-2026-11-14.md). Typecheck/lint exit0; browser unavailable; no production build in this follow-up. Vite source updates on reload; dist still needs build before release.

## Auth illustration missing asset repaired — 14/11/2026

ERR-034: /login screenshot broken image; Auth.tsx references /images/auth-team.png but public file was missing. Dedicated illustration now installed at frontend/public/images/auth-team.png and synchronized to existing dist. PNG1122x1402/1775475bytes, CRC/decompression and public/dist SHA256 passed. No application logic/CSS changed; no JS build needed. [Evidence](../docs/verification/AUTH-ASSET-2026-11-14.md). ERR-017 initial PIL check recovered using stdlib. Browser tools unavailable, visual/HTTP verification not claimed; next reload login/register and confirm display. Google OAuth not integrated by this asset repair.

## Landing sản phẩm theo iPOS — 14/11/2026

Theo yêu cầu mới: [quy tắc và đối chiếu](../docs/ux/KHUB-LANDING-RULES.md), [evidence](../docs/verification/LANDING-PRODUCT-2026-11-14.md). LandingProduct.tsx/CSS riêng thay hero3D/hành trình ngang bằng hero sáng, preview có nhãn minh họa, sáu nhóm chức năng/sáu bước vận hành/FAQ/vai trò/CTA tài khoản; Public.tsx cập nhật anchor điều hướng. Giữ route đã chọn, API/RBAC/auth. Plan28 cập nhật hướng mới. Typecheck/lint cuối không báo lỗi; Vitest cuối 3 suites / 12 tests pass2.39s sau đổi process-local TEMP/TMP (ERR-032). Build cuối exit0/1773modules/475.4s; PublicJS29.21KB, CSS31.62KB, dist kiểm tra heading/anchor/CSS/route/giới hạn provider đạt. ReactDOMServer render đạt cấu trúc một H1/sáuFAQ/baanchor, không thay browserQA. Browser local bị chặn socket ERR-031 (liên quan ERR-025/ERR-017), chưa responsive/browser/E2E acceptance, chưa deploy. Đã dừng riêng dev kiểm tra5174. File quy tắc đã lưu thành công; helper metadata local không hỗ trợ Windows xattrs, ghi ERR-033 và checkpoint riêng. Tiếp: nghiệm thu responsive/menu/FAQ/CTA bằng browser khi môi trường cho truy cập local.

## Landing URL Khub - 14/11/2026

Direct user request: landing route `/quan-ly-nhan-su-khub`, header/footer/navigation links updated, `/` and `/welcome` redirect preserving search/hash. Landing tab title updated to Phần mềm quản lý nhân sự Khub; initial HTML title updated. Domain/hosting unchanged. Acceptance: new public landing route, old entry points redirect, auth routes unchanged. `npm run typecheck` and `npm run lint` exit 0. Source inspection confirms route/title/redirect; browser verification blocked by missing Playwright executable (ERR-030), not claimed passed. No production build/deployment performed. ERR-017 records command availability/cwd/quoting recovery in [error playbook](../docs/operations/ERROR-PLAYBOOK.md). Next: browser checks when executable is available, then production build before release.

# Trạng thái thực hiện

## Hoàn thiện incidents và đánh giá — 13/11/2026

Theo plan29: schema0017/API/UI Sự cố và giải trình + collection riêng khỏi payroll đã có; PGfull79passed1skipRedis2warnings346.09s sau recovery cluster55432 (ERR-004). Frontendtypecheck/lint/12tests pass; browserlayout1366/360 dùngmock, chưa mutationE2Ethật; evidence [COMPLETION13/11](../docs/verification/COMPLETION-2026-11-13.md). Benchmark09/11 hoàn thành24cases144runs, hashes/matrix/devholdout/allhardvalid verified13/11, [kết quả](../docs/verification/SCHEDULER-EVALUATION-2026-11-13.md). AI smoke tool đã chuẩn bị, configprobe chưaprovider nên chưaonline. Buildcuối exit0/1784modules/11m10s; dist incidents/search/title verified, warningThree746.95KB hiện hữu; khôngproductionready. Còn privatefiles/contracts/recurrence, attendanceprovider, payrolladvanced/reversal, releaseDocker/TLS/UAT, khảo sát/báocáo/slide. Tiếp kết quảbuild rồi privatefiles/ACL.

## Rà soát checklist — 09/11/2026

Theo yêu cầu người dùng, đối chiếu plans/README, backlog/requirements/scope, source backend/frontend, migrations0001–0016, tests và evidence06–14/10. [Checklist hiện trạng và ưu tiên](../docs/verification/PROJECT-CHECKLIST-2026-11-09.md) phân biệt chức năng có+local, lát cắt partial, chưa nghiệm thu và chưa làm. Checklist07/10/PROJECT_PLAN06/10 có trạng thái cũ (QR/grants/leave/tasks/payroll) nên không dùng riêng để quyết định xây lại. Không chạy tests/build/runtime/provider/Docker trong lượt audit tài liệu; số pass cũ không phải kết quả09/11. Không sửa application hoặc deploy. Ưu tiên chốt scope/tái lập checkpoint → AI thật+đánh giá → E2E lịch cốt lõi → Compose/HTTPS/UAT; viết báo cáo/slide song song, HRM mở rộng theo cam kết/GVHD. Chưa đánh dấu production hoặc toàn đề tài hoàn tất.

## Logo KHub theo ảnh duyệt — 14/10/2026

Theo yêu cầu trực tiếp và [plan27](27-KHUB-BRAND.md): thay chữ Hub ghép font/SVG K cũ bằng wordmark dải gấp + Hub cách điệu theo ảnh người dùng, đồng bộ app icon/favicon/PWA180/192/512, chuyển SVG sai mẫu ra khỏi `frontend/public`; header admin cũng dùng component logo chung. Nội dung hiển thị do app kiểm soát là KHub; frontend event keys đổi `khub-*`, lựa chọn cơ sở cũ `camoc-branch` được chuyển một lần; seed demo mới dùng `@khub.local`. Tên cơ sở/tài khoản đã lưu và định danh DB/JWT/cookie/Redis không đổi để giữ dữ liệu/phiên. Typecheck/lint/py_compile exit0; PWA5pass; Playwright local `/welcome`1440/360 và `/login`1440 HTTP200, ảnh decode và đối chiếu trực quan. Build production exit0/1781modules/10m45s, cảnh báo Three.js746.95KB còn; SHA-256 7asset source/dist khớp, bundle có admin logo. [Biên bản + ảnh](../docs/verification/KHUB-LOGO-2026-10-14.md). ERR-023 tái diễn đã xử lý, ERR-025 CUA timeout dùng Playwright thay. Chưa UAT PWA thiết bị thật/deploy.

## Landing chỉ nhận diện — 14/10/2026

Kết quả cuối: build bị dừng sau hơn30phút Vite transforming, exit1; chưa production pass/dist acceptance, thay thế ghi chú build đang chạy bên dưới. [ERR-026](../docs/operations/ERROR-PLAYBOOK.md#err-026-vite-build-vượt-thời-gian-chờ) đang điều tra; tiếp chẩn đoán timing/resource trước retry. Typecheck/lint/PG/browser kết quả riêng vẫn giữ, dev5173/API8000 vẫn chạy. Lỗi thao tác Git tại workspace không có repository được ghi [ERR-017](../docs/operations/ERROR-PLAYBOOK.md#err-017-sai-working-directory-hoặc-tool-flags).

Theo chỉnh hướng trực tiếp/plan28: bỏ dashboard screenshot/dialog/lịch demo và workflow khỏi landing; copy hướng con người F&B, ba giá trị, manifesto, CTA/about-contact. Theo phản hồi cuối của người dùng, thay đồng hồ/số liệu ngành tạm thời bằng tổng nhân viên đang hoạt động, ca có phân công đã công bố trong ngày và giờ phân công trong ngày của KHub. API public chỉ bảy trường tổng hợp toàn hệ thống, loại cơ sở demo/ngừng hoạt động, cắt giờ ca qua đêm theo ngày Việt Nam; cache/cập nhật 60 giây, rate limit, từ chối query và mã cơ sở. Frontend không gửi token/cookie/mã cơ sở; lỗi hiển thị thiếu dữ liệu, không giả số. [ADR-014](../docs/architecture/ADR-014-PUBLIC-AGGREGATES.md) ghi phạm vi công khai và rủi ro suy luận còn lại; không đổi RBAC API nội bộ, không migration. PostgreSQL tests 2passed/2warnings/12.15s; Ruff/typecheck/lint pass. Browser 1440/360 kiểm tra dữ liệu thật, lỗi503/retry, request không credentials và không overflow pass; ảnh đã xem/lưu bền, Tabbit finish confirmed. API hiện trả 0 đúng dữ liệu: không có cơ sở active ngoài demo. Backend local8000 và frontend5173 được giữ. [Evidence](../docs/verification/BRAND-LANDING-2026-10-14.md). Build cuối đang chạy; tiếp kết quả build. Chưa FPS/phoneUAT/deploy.

## Landing storytelling — 13/10/2026


Theo yêu cầu trực tiếp và [plan28](28-LANDING-STORYTELLING.md): hero3D full-width, ba chương ngang một ngày vận hành, mouse wheel/drag/native touch, keyboard/nút, phát-pause/reduced-motion, preview ảnh demo nghiêng và dialog zoom. Typecheck/lint exit0; Tabbit1440/360 checks wheel/drag/Home/End/boundary/zoom/Escape/reduced/autoplay và image load pass; canvas mobile cuối643màu, frames desktop khác nhau. [Evidence và ảnh bền](../docs/verification/STORYTELLING-2026-10-13.md). ERR-017 path đã sửa; ERR-013 locator đã sửa; ERR-024 scene mobile đã sửa; ERR-020 docpatch thứ tự đã sửa. Build cuối exit0/1781modules/5m20s; Public112.12KB, Three.js746.95KB warning hiện hữu. Lát cắt UI đã kiểm chứng local; server5173 có sẵn được giữ, Tabbit finish confirmed. Chưa video nguồn, FPS/phoneUAT/deploy; touch native chưa đo thiết bị. Tiếp: tư liệu video sản phẩm và UAT thiết bị thật khi có.

## KHub — sửa dải gấp của chữ K 13/10/2026

Theo phản hồi người dùng, logo cũ chưa giống ảnh duyệt. Cập nhật khub-mark.svg, khub-app.svg, favicon/PWA PNG180/192/512; thêm nếp gấp champagne rõ ở cỡ header, cùng lớp bóng/mép sáng. Kiểm tra ảnh SVG phóng lớn/48px, logo thực trên welcome/login, icon512; [ảnh và biên bản](../docs/verification/KHUB-BRAND-2026-10-13.md). PWA cache v3 loại v2; `node --test scripts/tests/mobile-pwa.test.mjs`: 5pass; `.venv/Scripts/python.exe .run/khub-fold-verification.py`: SVG XML, PNG dimensions và hash public/dist pass. JS/CSS không đổi nên dist chỉ đồng bộ public assets. Theo dõi [ERR-023](../docs/operations/ERROR-PLAYBOOK.md#err-023-branding-chưa-đồng-bộ). Chưa đổi logic nghiệp vụ.



## KHub — thay thương hiệu 13/10/2026

Triển khai [plan27](27-KHUB-BRAND.md): logo K ribbon cam/champagne, Brand.tsx dùng chung, public/auth/sidebar/admin/title/install/offline/favicon/PWA, palette primary/navigation, API/OpenAPI/MFA label mới; docs hiện hành và quy chuẩn đồng bộ. Giữ dữ liệu cơ sở, định danh hệ thống và tài liệu nguồn. [Evidence](../docs/verification/KHUB-BRAND-2026-10-13.md) có ảnh và checks: typecheck/lint/frontend12/PWA5/Ruff pass; backend account_security5pass/2warnings trên PG thật. Build cuối pass1777modules/12m59s sau mọi sửa nguồn; dist filename/theme/brand/PWA hashes khớp source. Còn warning Three.js746.95KB hiện hữu.

Lỗi được theo dõi trong [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md): ERR-004/007/013/016/017/022/023. Đã phục hồi PostgreSQL native và API local QA origin5173; .env origin8080 giữ nguyên. Browser owner demo đăng nhập /app được; public/auth kiểm tra mobile360. Chưa phoneUAT/PWA install thật hoặc deploy. Rebrand hoàn tất trong môi trường local. Tiếp theo phoneUAT/PWA install thật và các release gates đang có; chưa deploy công khai.


## Docker tái diễn khi chạy thủ công — 12/10/2026 16:01

Composeup thiếupipe khi inspectcamoc-worker. Đọc ERR-001/002/log mới xác nhận crashInference/dockerInference rồiSecretsEngine/engine.sock. Xác minh absolute runtime targets/socket0byte, giữ backup run155915 rồirun+Secrets160016, tạo lại/mởDesktop. Không reset/xóa volume/DB/settings; container khác tự restart giữ nguyên. docker version boundedcheck exit0/29.1.3; WSLRunning2;dockerps exit0. ERR-001/002 cập nhật. Chưa Composebuild/upCaMộc; người dùng chạy lại thủ công. Diagnostic timeout20s/check startup thiếupipe không pass. Hai patch lỗi được ghi ERR-020 rồi sửa cấu trúc/thứ tự hunks.

## Sổ lỗi dùng chung — 12/10/2026

Kiểm tra bằng Python stdin đọc Markdown: lượt đầu exit1 do regex đếm heading trong fenced mẫu, đã ghi ngay ERR-019 và sửa validator bỏ fenced blocks. Lượt cuối exit0:19ID duy nhất, mục lục/headings khớp, toàn link local/anchors hợp lệ, AGENTS/README có reference. Không chạy application tests cho thay đổi tài liệu này.

Theo yêu cầu người dùng, tạo `docs/operations/ERROR-PLAYBOOK.md` với18mục từ bằng chứng06–12/10: Dockerpipe/socketstale, RedisACL, PGcổng, DBruntime/migration, origin/sessionrace/rate tests, contract/query, Tabbit/locators/checklist/mutationretry, build/cwd vàUI. Phân biệt cách sửa Docker đã kiểm chứng08/10 với tái diễn12/10 chưa xác minh nguyên nhân. Có mục lục, bước xử lý, điều kiện áp dụng, xác nhận, nguồn và template lỗi mới; chưa rõ nguyên nhân ghi đang điều tra. AGENTS bắt buộc đọc trước tính năng/xử lý lỗi, ghi ngay khi gặp và cập nhật sau sửa/tái diễn; APP_README thêm link. Lượt này chỉ sửa tài liệu/hướng dẫn, không chạy sửa Docker hay thay runtime. Kiểm tra link/mục lục thực theo command ở lượt này; không chạy lại app tests vì không đổi code.

## Luồng trang và bảo mật — 12/10/2026

Yêu cầu trực tiếp xem/hoàn thiện trang, frontend/backend/database/rate limit. Plan26 + T02/T11/Plan25: sửa race refresh/logout/đổi account, expired clear bearer/cache, fetch timeout30s/refresh15s và429Retry-After không auto replay mutation; guard owner không employee profile khỏi /availability,/my-schedule. Refresh thêm limiter IP/tokenhash. DBconnection statement30s/lock5s/idletransaction60s, bounded config,503safe/noSQL/poolerror. Production API startup từ chối DBrole có DDL/quản trị/ghi alembic_version.

Phát hiện .env local dùng camoc superuser; kiểm tra credential camoc_app hiện hữu rồi chuyển runtime sang role này, tách MIGRATION_DATABASE_URL trong .env ignored. run-local -Migrate dùng migration/provision riêng rồi bỏ credential migration khỏi environmentAPI; ComposeAPI/worker cũng bỏ URLmigration. Không đổi schema/data/role/password/businesspolicy. Migration helper dùng sys.executable -m alembic. Runtime camoc_app/schema0016/payroll readable/noCREATEpublic/noWritealembic verified; health200. API8000/frontend5173 hiện dùng runtime local; test API vàViteQA đã dừng, Tabbit finish confirmed.

Checks thực: PostgreSQLfull **71passed1skipped2warnings92.32s**, DBtarget3passed3.31s; frontendtypecheck/lint exit0,12tests1.06s;PWA5passed;Ruff/compileall/Composeconfig--quiet/PowerShellparser pass. npm audit--omit=dev0vulnerabilities; pip_audit requirements.lock exit0 No known vulnerabilities. Buildcuối1775modules4m51s exit0,index469.41KB/lazyThree746.95KB warning;dist có route guards. Browser owner14route1280,employee11route360/public-auth7route360 pass tải trang/noalert/APIerror/overflow theo ma trận; employee5routequảnlý redirect,owner2routecánhân redirect/logout→loginrole pass. Đã xem ảnhactivation360. Đây là read-route smoke + PGworkflowtests, chưa tất cả mutation browser/adminMFA/UATphone.

Attempts:PGđầu offline/default5432 gây setup errors; sửa đúngcluster55432. Refresh regression test quên1attemptrotation nên1failed, sửa expectation rồi pass. Tabbit --code unsupported và role=status gồm countstatus gâyfailedattempt, sửa stdin/skeletonselector vàrerun pass. Buildđầu thiếu routeguardcuối, buildlại vàcheckdist. DockerDesktop startup thử bình thường nhưng docker version treo, đã ngắtcommand; Redisrealintegration skip rõ ràng, không resetengine/settings/volumes. Docs `docs/verification/WORKFLOW-SECURITY-2026-10-12.md` + ảnh; operationdocs/APP_README/envexample cập nhật. Còn Docker/Redis2API/load/HTTPS/provider/UAT và moduleplanned theo backlog; không đánh dấu dự án/production hoàn thành.

## Khôi phục Docker và kiểm thử Redis thật — 08/10/2026

Nginx -t trong đúng image frontend pin digest, bind configs read-only, đã exit0/syntax ok/test successful; container --rm đã dọn. Tiếp kiểm thử chia tải2API thực và vận hành HTTPS/edge, không coi syntax check là loadtest.

Sau người dùng gửi lỗi Docker: dừng process bị kẹt, kiểm tra thư mục chỉ chứa socket runtime, rename giữ bản dự phòng tại LocalAppData (run-stale-20261008-185118, run-stale-20261008-185259, docker-secrets-engine-stale-20261008-185259). Không reset Docker/xóa volume/database/settings. Engine29.1.3 và WSL docker-desktop Running; socket inference đã qua, sau đó xử lý thêm engine.sock stale. Script test-security-redis.ps1 đã chạy Redis pin digest thật/healthy trên project riêng: lượt đầu11passed1failed do ACL chưa cho phép TTL kiểm tra expiry; thêm quyền read-only TTL trong camoc:* rồi lượt cuối12passed2warnings7.45s, không skip. Lua atomic2limiter/32attempt10accepted22denied, cache hit/branch-revision/TTL, CONFIG bị chặn đạt. Script dọn container/network test, không đụng các container dự án khác được Docker tự khởi động. Full67passed ở lượt trước vẫn là chứng cứ backend; không tuyên bố full suite68 chạy lại hoặc production/loadtest đã đạt. Đang kiểm tra Nginx config runtime; tiếp smoke2API/TLS/edge.

## Bảo vệ request, Redis và cân bằng tải — 08/10/2026

Plan25/ADR-013: thêm limiter Lua shared theo IP/account-token hash, chỉ tin proxy web /32; production Redis lỗi trả503,429 có Retry-After. Guard body thực1MB/10s, headers/query/path/Host và JSON/text bounds; giữ SQLAlchemy bind/React escaping, password không trim. Cache skills/templates60s theo branch/revision, check quyền DB trước hit; template writes bump revision atomic. Compose private Redis ACL/password/noeviction128MiB, pin digest,2API replicas; Nginx least_conn/DNS/limits/no replay write; pool/concurrency có bounds. Không migration/quyền mới.

Checks thực: Ruff/compileall/Compose config --quiet/PowerShell syntax exit0; full PostgreSQL cuối67passed1skipped2warnings136.58s; Redis real integration skip do thiếu runtime. Native health200. Cache permission/revision/isolation test trên PostgreSQL với cache double, không coi Redis thật. Biên bản `docs/verification/SECURITY-REDIS-2026-10-08.md`, vận hành `docs/operations/SECURITY-REDIS-LOAD-BALANCE.md`, script isolated `scripts/test-security-redis.ps1`. Docker Desktop crash ở socket dockerInference, WSLengine stopped; chưaRedis/nginx -t/smoke2API/scan/loadtest/publicTLS-CDN. Đã viết cấu hình, chưa production_verified hoặc chống DDoS100%. Bước tiếp: khôi phục Docker runtime → Redis/Nginx2replica integration → HTTPS/edge/load/UAT.

## UI sạch và skeleton — 07/10/2026

Plan24:8variant Loading theo bảng/list/cards/calendar/dashboard/profile/report/QR; cốc giữ cho khởi tạo/full page. Label thật/aria-hidden/no fake controls, shimmer transform1layer/reduced-motion, polish text/header/focus/error wrap. Không hiển thị0 khi count chưa tải; solver job.error xét trước queued để không bị loading che. Typecheck/lint exit0,9tests pass; browser delayedGET thật360/1280, ready/error/retry/reduced-motion và QR/calendar đạt. Docs `docs/verification/SKELETON-UI-2026-10-07.md` + `docs/ux/SKELETON-LOADING.md` có proof/giới hạn. Build cuối exit0/1775modules/3m20s; dist CSS và nhãn pending/QR khớp; lazyThree746.95KB còn warning. Chưa đo CLS/FPS hoặc UAT thiết bị/screen reader thật. Bước tiếp: UAT mobile và tiếp tục backlog nghiệp vụ.

## Mobile và PWA — 07/10/2026

Plan23: sửa tràn bảng nhân viên, bảng cuộn riêng/có hint và focus; input16px, touch44px, safe area/modal, menu khóa cuộn + focus select + Escape. Có manifest/icons/local SW public-only, card cài app ở Settings/help và trạng thái mất mạng. Không đổi API/schema/quyền. Typecheck/lint exit0,9frontendtests và5PWAsecurity/assettests pass; browser owner16routes/employee7routes/auth4/public4 ở360, thêm320/768 cho4route đạt không tràn. PWA preview4173 SW activated/cache chỉ3publicURLs; dừng máy chủ vẫn trả reconnect360 không có PII. Docs `docs/verification/MOBILE-PWA-2026-10-07.md` ghi proof, `docs/ux/MOBILE-APP.md` ghi chính sách. Build cuối exit0/1773modules/7m58s, dist CSS/mobile16px khớp và production5173 phone360/desktop1280 đạt; lazyThree746.95KB còn warning. Preview4173 bị allowlist chặn login đúng, không nới rule. Đã khôi phục dev5173 sau QA. Chưa HTTPS/UAT điện thoại thật/Docker, chưa hoàn thiện14nhóm. Bước tiếp: deploy HTTPS + UAT Android/iPhone và tiếp tục backlog HRM.

## Font tiếng Việt — 07/10/2026

Đã đổi font toàn UI sang Be Vietnam Pro, chữ nhấn Lora;8fileWOFF2 lưu cục bộ có OFL/source SHA, verified154codepoint NFC/NFD mỗi font. Nới tracking/line-height tiêu đề, preload Regular và cập nhật hai Design DNA. Browser đã xem landing desktop/mobile và dashboard;8route public/auth ở390 không tràn ngang. Chi tiết `docs/verification/TYPOGRAPHY-2026-10-07.md`; typecheck/lint pass,build exit0(1771modules/5m46s),8font dist khớpSHA256; cảnh báo lazyThreechunk lớn giữ nguyên. Không đổi API/schema/quyền.

## UI công khai và tài khoản — 07/10/2026

Ba sub-agent theo yêu cầu trực tiếp đã tạo landing/liên hệ/giới thiệu/hướng dẫn và login/register/forgot/activate-owner; root tích hợp route `/app`, lazy import, semantic icons, QR context và sửa điều hướng đổi cơ sở. Có Three.js/GSAP thật, pause/reduced-motion/SVG fallback. Plan22 và `docs/verification/PUBLIC-UI-2026-10-07.md` ghi checks, attempts và giới hạn. Typecheck/lint pass,9tests pass; build đầu pass với cảnh báo lazy Three.js chunk lớn, build cuối pass, 1770 modules/5m18s; production preview dist thật kiểm tra forgot/grid, pause mobile và landing đạt. Contact là bản nháp; recovery dùng mã đã được cấp, không giả email. Chưa production/UAT điện thoại hoặc hoàn thành14nhóm.

## Hoàn thiện14nhóm — đang thực thi 07/10/2026

- T19a/T22a/T23a đã thêm schema0014/0015, API/UI công điều chỉnh có duyệt độc lập, công ngày-tháng/khấu trừ khoảng nghỉ, đơn giá ngày hiệu lực, bản nháp/chốt tháng bất biến và sổ ghi tiền đã trả chống trùng/trả vượt. Plan21/ADR-012 ghi phạm vi và giới hạn. Không gọi đây là check-in verified; chưa thiết bị/GPS/face, chưa phụ cấp/OT/paidleave/thuế/khấu trừ, chưa reversal kỳ chốt hoặc sự cố.
- Bổ sung0016 receipt unique(payroll/method/reference); trả lương lịch sử vẫn được khi employee archived. Target3payrolltests passed4.66s sau sửa; frontend9tests passed407ms gồm payment retry sau refresh giữ key/body. Browser employee→workrequest→ownerapprove→rate→draft→close→payment→employeeownslip pass trên demo; ảnh desktop/mobile390×844 đã xem. Failed attempt do frontend reload/modal biến mất được ghi, không gửi lại mutation. Biên bản `docs/verification/WORK-PAYROLL-2026-10-07.md`.
- Backup schema0016 restore DBmới`camoc_restore_payroll_0016_20261007` khớp counts;camoc_app đọc bảng mới/khôngCREATEpublic. Kết quả `docs/verification/hrm/restore-payroll-0016.json`. Chưa restore container/public hoặc phone UAT; không gọi production_verified.
- Checks cuối sau0016: Ruff/typecheck/lint pass; production build exit0,1759modules,3m28s,CSS57.91kB/JS463.19kB. OpenAPI live export lại; browser đóng modal/trả viewport1280×800/giữ trang phiếu lương employee. T19a/T22a/T23a verified_local với giới hạn plan21; tiếp T23b incidents và T28b/T29 private files/contracts, chưa hoàn thành tổng thể14nhóm.
- Live native đã migrate0015; `ruff check backend` pass, frontend typecheck/lint pass,8tests passed392ms. PostgreSQL target7tests passed6.98s; toàn bộ56tests passed59.07s,2deprecationwarnings. Browser công/lương đang chạy, production build đang chạy; chưa đánh dấu toàn14nhóm hoặc production xong.

- Người dùng chốt bản khóa luận phải chạy thật với hosting trả phí, tên miền riêng/HTTPS; cho tạo thêm chi nhánh, không cần chốt số cơ sở trước; ngân sách tính sau. Plan20 cập nhật acceptance bàn giao và tách capacity khỏi giới hạn tính năng. Đang chờ tên miền/tài khoản dịch vụ; chưa mua hoặc deploy và chưa chọn nhà cung cấp từ yêu cầu này.

- Cập nhật cuối: backend đầy đủ49tests passed53.45s trên PostgreSQL schema0013,2deprecationwarnings. Sau chỉnh kiểm thử replay tránh mốc chuyển TOTP:5securitytests passed9.74s; frontend8tests passed415ms, Ruff pass. Build0013 exit0,1757modules,3m51s,CSS57.91kB/JS445.25kB. OpenAPI live đã export lại.
- Browser owner: login về Tổng quan (attempt chờ heading Profiles ngay sau login thất bại do điều hướng, không phải pass); sau mở link Profiles, tìm NV001 trả đúng một dòng; cập nhật bộ phận demo/trạng thái và mở history thành công. Đã xem ảnh ổn định modal lịch sử; ảnh đầu trong lúc animation không dùng làm bằng chứng layout cuối. Chỉ dữ liệu demo, chưa UAT điện thoại thật/admin MFA.
- Đã xem thêm ảnh viewport390×844: modal lịch sử nằm trong khung, chữ xuống dòng đọc được; đóng modal và trả viewport1280×800. Ảnh `docs/verification/hrm/profile-history.png` và `profile-history-mobile.png`; không suy ra smartphone camera/MFA đạt từ viewport mô phỏng.
- Người dùng yêu cầu đề xuất tech trước khi chọn: plan20 ghi Render/paid PostgreSQL/AWS liveness+face matching/Gemini hoặc VPS; đã hỏi quy mô/ngân sách. Chưa chọn/chưa mua/chưa gọi provider thật/chưa deploy. ADR-011 và hướng dẫn tài khoản/khóa MFA được bổ sung.

- T25a: Organization/tenant metadata, migration0010 backfill theo owner; admin provisioning owner inactive/mã kích hoạt48h một lần; owner tự đặt password. Owner profile doanh nghiệp và branch mới gắn organization. Candidate quản lý có tìm kiếm/page30 thay limit200. ADR-010/plan19 ghi scope; chuyển giao và membership effective chưa có.
- T26a: Bộ phận theo doanh nghiệp, nhãn thử việc/chính thức/bán thời gian/chưa xác định, cập nhật chức vụ có lý do, before/after history, yêu cầu sửa tên → quản lý khác duyệt; version stale không ghi đè. Migration0011, API/UI cùng thay đổi. Existing CRUD/archive cũng ghi history. Không tự đổi legacy staff thành chính thức.
- Bộ backend sau0011:44passed52.72s trên PostgreSQL; Ruff/typecheck/lint pass, frontend8tests705ms. Build0011 đã khởi chạy nhưng chưa lấy kết quả; chưa coi đó là build0013.
- Tài khoản: mã khôi phục mật khẩu do owner/admin đã xác minh cấp, hết hạn30phút, hash/replay guard, thu hồi session, giữ MFA. MFA TOTP chuẩnRFC6238, secret Fernet mã hóa bằng khóa riêng, counter chống replay và10backupcodes hash, admin bị chặn nghiệp vụ quản trị trước MFA. Migration0012/0013 đã lên local; target security/organization/branch tests11passed11.84s trước thêm cột reason0013. Checks cuối/browser MFA còn đang chạy.
- Đã xem browser doanh nghiệp và tạo bộ phận demo; phát hiện Profiles/Tasks gửi search thay vì q, sửa hai callsite. Attempt filter cũ chưa pass; không tạo lại bộ phận khi retry. Cần xác minh lifecycle/history và onboarding admin/owner.
- Ngoại lệ: chưa có chọn provider face/liveness/AI hoặc hosting/domain; đã hỏi thông tin tên/cấu hình, không yêu cầu secret trong chat. T19–T24/T28b/T29/reports/release/khảo sát và báo cáo/slide vẫn chưa hoàn thành. Không đánh dấu14nhóm xong.

## HRM — kết quả kiểm chứng cuối 07/10/2026

- Đã triển khai bốn lát cắt có API/UI/PostgreSQL: giao quyền quản lý cơ sở (ADR-009), nghỉ phép/quota/lịch sử và tích hợp scheduling, QR đăng ký giữ scope qua login, giao việc/checklist/gửi kiểm tra/duyệt/trả lại. Plan17/18 ghi acceptance và phần chưa có. T25 còn tenant onboarding; T27 verified_local theo quota giờ, chưa paid-leave payroll; T28a verified_local, T28b ảnh/private upload/lặp lại chưa triển khai.
- Migration local0009; OpenAPI đã export. Backend full38tests passed43.97s; test bổ sung bảo vệ tài khoản owner/admin chạy riêng4managementtests passed6.75s sau sửa biến trong test. Ruff/typecheck/lint pass; frontend8tests pass653ms. Build cuối1754modules3m39s,CSS57.91kB/JS424.54kB,exit0.
- `pip_audit` requirements.lock exit0: không có lỗ hổng đã biết; có cảnh báo hash dependency, chưa scan container.
- Browser thật owner→delegate, owner→employee nghỉ→duyệt, QR→logout/login đúng branch/period, giao việc→checklist→gửi→owner duyệt→reload pass. Đã xem ảnh desktop/mobile390×844; sửa phản hồi checkbox chậm. Biên bản và các attempt lỗi: `docs/verification/HRM-2026-10-07.md`.
- Backup native schema0009 restore sangDBriêng camoc_restore_hrm_20261007, counts khớp; runtime đọc bảng mới/noCREATE verified. Không ghi đè DB source. `docker version`exit1 vì engine pipe chưa tồn tại; chưa deploy/public/HTTPS/UAT smartphone.
- Còn: tổ chức/tenant và chuyển cơ sở theo hiệu lực, chấm công xác thực thật/ngoại lệ, công duyệt/rates/lương ngày-tháng/thanh toán/incident, hợp đồng/nội quy/tệp riêng, task recurrence và release gates. Không coi request “từ đầu đến cuối” đã hoàn thành. Bước tiếp T19/T20 trước T22, T21 phụ thuộc lựa chọn face/liveness; toàn bộ module tiền chỉ nhận actual approved work.

## HRM triển khai — 07/10/2026 (checkpoint)

- Phạm vi thực thi: HRM nhiều cơ sở; POS/đặt món chưa triển khai. ADR-009 giữ ba role và thêm quyền quản lý theo cơ sở do owner cấp/thu hồi. Backend recheck grant dưới branch lock; quản lý không được cấp quyền, đổi chính sách owner hay duyệt nghỉ/đổi ca của chính mình. UI có màu quản lý xanh dương và thao tác cấp quyền từ cơ sở.
- Module nghỉ phép end-to-end có loại nghỉ/quota theo giờ, yêu cầu, duyệt/từ chối/hủy/thu hồi và lịch sử quyết định. Approved leave chặn eligibility/manual/solver; duyệt xung đột lịch published trả409, không sửa published. Flag paid chưa tính vào lương.
- QR đăng ký lịch tạo SVG tại server, trỏ đúng cơ sở/tuần và giữ context qua đăng nhập. Đây là liên kết điều hướng, không cấp quyền hay bằng chứng chấm công. API kiểm tra scope/hạn đăng ký. Migration local đã lên0008.
- `ruff check backend`: pass; `pytest backend/tests -q`:35passed24.04s trên PostgreSQL camoc_test,2deprecationwarnings. Frontend typecheck/lint exit0;8tests/3files pass457ms. Các sửa bảo vệ hồ sơ đặc quyền và điều hướng cá nhân sau checkpoint này cần checks cuối.
- Browser thật: owner cấp NV001 quản lý, đăng nhập NV001 thấy trang nhân viên và không có menu quản trị cơ sở; screenshot `docs/verification/hrm/delegation.png`. Nghỉ phép/QR chưa hoàn tất QA trình duyệt; build mới và OpenAPI cần cập nhật.
- Chấm công/face/liveness/lương/thanh toán/thiệt hại, giao việc, contracts và tenant provisioning chưa hoàn thành. Không gọi bản này là production hay ngang toàn iPOS HRM. Tiếp tục kiểm chứng và triển khai các lát cắt còn thiếu.

## Nghiên cứu iPOS và nâng UI cơ sở — 07/10/2026

- Đã thu thập19nguồn công khai chính thức; docs/research/IPOS-2026-10-07.md ghi version/date,18nhóm HRM, hệ sinh thái và giới hạn chứng cứ. Plan15 có dependency/quyền/data/UI/acceptance; plan16 có workflow POS/QR/online→bếp→thanh toán và chống duplicate/object ACL. Người dùng đang hỏi về đặt món, chưa chọn toàn hệ sinh thái hay HRM; module mới vẫn planned.
- Code trang cơ sở có tìm kiếm không dấu tên/địa chỉ/chủ, lọc trạng thái/reset, tổng cơ sở/active/locked từ API. UI hero xanh đậm/cards và responsive; không đổi backend/schema/quyền và không thêm dữ liệu giả.
- Typecheck/lint exit0;6tests/2files passed719ms. Browser Tabbit thật: lọc/reset/keyboard pass, đã xem ảnh desktop và390×844, mobile dialog nằm trong viewport/Escape pass. Failed attempts origin127.0.0.1 và login lại khi session đã refresh được ghi rõ trong biên bản, không coi là pass.
- PostgreSQL native đã khởi động lại trên 55432; API8000 và Vite5173 chạy local. Không deploy. Production build cuối exit0, 1750 modules, 2m58s, CSS55.98kB/JS400.74kB. Typecheck chạy lại sau nhãn cuối exit0; ảnh chụp trước đổi nhãn nhỏ được ghi rõ trong biên bản.
- Evidence: docs/verification/IPOS-RESEARCH-UI-2026-10-07.md và docs/verification/ipos-ui/*.png. Chưa UAT smartphone/admin; chưa hoàn thành toàn HRM/POS hoặc production gates. Bước tiếp: chốt scope đặt món, T25 quyền/tenant trước các module mới.

## Ba vai trò và nhiều cơ sở — cập nhật 06/10

- Người dùng chốt employee/owner/admin; thay đề xuất cấp1/2/3. Đã triển khai role/schema0005/ownership, catalog/create/edit/context switch và admin status/deny nghiệp vụ. Màu có nhãn: employee xanh, owner vàng, admin tím.
- Đã migrate local, API khởi động với code mới. Thêm hai cơ sở demo thuộc owner demo trong PostgreSQL, không tạo nhân viên/lịch giả và không sửa dữ liệu cũ.
- PostgreSQL bản cuối28tests passed (37,81s),2deprecationwarnings; role/active/membership recheck dưới row lock và audit đúng target branch. Ruff pass. Typecheck/lint và frontend6tests pass, gồm branch header isolation; Bản cuối typecheck/lint exit0,6frontendtests passed; build exit0 (6m25s), CSS53,99kB/JS397,62kB.
- Browser thật đã xem cards3cơ sở, chuyển sang Thủ Đức thấy dashboard zero-data và context đúng. Chưa UAT mobile/admin UI hay provisioning/chuyển nhượng quyền.
- User bổ sung chấm công điện thoại + Face ID/vị trí/xác thực thiết bị, lương theo giờ thực/ngày/tháng. Rule và plan14 đã ghi; chưa triển khai attendance/face/liveness/payroll/incident/QR. Không cam kết chống gian lận100%, không gọi selfie là verified, không tự phạt/trừ lương.


## Sửa hover/focus theo ảnh người dùng — 06/10/2026

- Nguyên nhân: outline focus-visible chung 3px/offset3px vẽ quanh input con bên trong khung search, tạo hai khung lệch. Sửa `frontend/src/styles.css`: search dùng focus-within một khung, bỏ outline/shadow của input con; field focus có border/shadow mảnh, keyboard focus nút vẫn rõ 2px. Search chữ14px, cao44px, icon không co.
- `frontend/src/auth-experience.css`: giảm halo input từ4px xuống2px, bỏ translateY hover nút login, giữ bóng nhẹ. Không đổi animation cốc/chuyển cảnh.
- `npm run typecheck`, `npm run lint`: exit0. Đã đăng nhập manager trên local và click search trang nhân viên, xem screenshot cửa sổ1130×810: chỉ một khung bao cả icon/input, không còn outline nổi riêng quanh input. Không chạy lại production build cho thay đổi CSS này; dist trước đó chưa chứa bản sửa.

Cập nhật thực thi: 06/10/2026. Người dùng đã yêu cầu triển khai từ prompt đã điền; đây không còn là lượt chỉ lập plan.

## Không gian đăng nhập / đăng ký 06/10

- UI mới kem/mint và xanh đậm, cốc SVG nổi có bóng/ánh sáng; login/register tabs, hiện mật khẩu và trạng thái lỗi thật. Login/signup về trang chủ đúng role, overlay rót cốc/thu nhỏ 1,8s, loading cốc và chuyển cảnh trang; có reduced-motion fallback.
- Đăng ký thật bằng mã mời manager (giả định đã thông báo), một lần/7 ngày; giữ hồ sơ và scope hiện hữu. Migration0004, ADR-007, OpenAPI/types/docs cùng cập nhật. Không gửi thông báo bên ngoài.
- PostgreSQL: 25 tests passed; Ruff pass. Frontend typecheck/lint pass, 5 tests passed; build cuối exit 0 (8m06s), CSS51,63kB/JS391,70kB.
- Đã xem cửa sổ thật desktop/360×597: error login, manager home, cấp mã, signup nhân viên và refresh session thành công. Sửa CTA desktop thấp và đoạn copy bị che ở 360px. Chi tiết `docs/verification/AUTH-EXPERIENCE-2026-10-06.md` và `docs/ux/AUTH-EXPERIENCE.md`.
- Đã bật thử reduced-motion trong DevTools trên login. Bước tiếp: kiểm tra chuyển cảnh khi reduce/thiết bị thật, UAT policy mã mời; các gate release Docker/HTTPS vẫn chưa đạt.

## Rà soát thị giác 06/10

- T11/UI: đã xem ảnh cửa sổ thật qua Computer Use, desktop và viewport DevTools 360×597/430px, hai role. Sửa sidebar quản lý không cuộn tới đăng xuất, chữ phụ quá nhỏ, lịch hai cột quá chật ở 360px; tăng vùng bấm vị trí lên 44px. File: `frontend/src/styles.css`.
- Kiểm tra lại ảnh: menu cuộn thấy đăng xuất; lịch 360px một cột, 430px hai cột; modal đổi ca/vị trí gọn trong viewport. Giới hạn và kết quả checks ở `docs/verification/VISUAL-QA-2026-10-06.md`. Chưa phải review tất cả trang/trạng thái hoặc UAT điện thoại thật.
- `npm run lint`, `npm run typecheck`: exit 0; `npm test`: 5 passed. `npm run build` bản cuối exit 0 (7m20s), CSS37.58kB/JS380.54kB. Chi tiết biên bản QA; chưa build/scan container.
- Tabbit CLI lỗi attachment trước dispatch; đã finish task. Không coi các attempt thất bại là pass. Tab cũ có cấu hình emulation sai; lỗi cắt ngang không tái hiện trên tab mới.

## Đã hoàn thành

- Đọc hai file Word ở gốc workspace, trích lịch từ PDF và xem 10 ảnh RAG.
- Tạo bộ kế hoạch Markdown, AGENTS.md và skill hoạch định Agent ở phạm vi dự án.
- Điền toàn bộ prompt gốc trong PROJECT_PROMPT.md và tạo PROJECT_PLAN.md theo workflow.
- Triển khai backend FastAPI/SQLAlchemy/PG, auth/JWT/RBAC/session, nhân viên/skills, templates/ca/requirements, availability/preferences, versioned schedule/publish/audit, swap, notifications/reports, AI adapter/fallback và CP-SAT worker.
- Triển khai UI Ca Mộc React/Vite/Tailwind với responsive, modal/focus, error states, CSS motion/reduced motion; Design DNA ở docs/ux.
- PostgreSQL17.11 native: migration0001–0003, bootstrap DB mới, runtime role noDDL, backup/restore DB riêng thực.
- Browser E2E quản lý→solver/apply/publish/report, CRUD nhân viên, employee availability/registration, hai employee→manager swap, template overnight và keyboard/small-screen.
- Tài liệu APP_README.md, deploy/user guide/manifest, architecture/ERD/sequence/usecases/classes và OpenAPI export.

## Task

| Task | Trạng thái | Giới hạn |
|---|---|---|
|T01|partial|Skeleton/schema/native health có; clean Docker startup bị chặn|
|T02,T03|verified_local|PG tests và UI nhân viên pass; chưa UAT thực tế|
|T04,T05,T06|verified_local|Templates/ca/rảnh/preference, schedule/publish/swap guards và browser workflows|
|T07|partial|Mock+fallback pass; provider thật chưa có credentials|
|T08,T09|verified_local|Solver worker/apply/stale, reports scope/count và in-app notifications|
|T10|partial|Raw synthetic+greedy+independent evaluator; chưa holdout/provider rubric/khảo sát|
|T11|partial|Native restore/E2E/Compose parse có; container build/start/scan/HTTPS chưa kiểm chứng|
|T12|partial|Guides/sơ đồ/manifest có; chưa báo cáo/slide/demo recording hoàn chỉnh|
|T13|deferred|Chờ G4, không bật RAG|

`verified_local` không phải production readiness. Không đánh dấu toàn bộ khóa luận done.

## Commands và evidence

- `.venv\Scripts\python -m pytest backend/tests -q`: **20 passed**,2warnings deprecation test libraries.
- `.venv\Scripts\ruff check backend`: **All checks passed**.
- `npm run typecheck`, `npm run lint`: pass,0warnings; `npm test`: **5 passed**; `npm run build`: pass (kết quả cuối ghi VERIFICATION).
- `npm audit`:0vulnerabilities; `pip-audit -r backend/requirements.lock`:No known vulnerabilities found. Chưa scan OS/image.
- `docker compose config --quiet`:pass, không in secret. Cả4image đã verify manifest registry200 và pin digest; tagNginx không tồn tại đã sửa, chưa build/scan.
- `backend.app.migrate`/`bootstrap` DB trống:pass; camoc_app SELECT được,CREATE TABLE bị permission denied.
- Native dump/restore schema0003:13employees/63active assignments/1template trên DB riêng.
- `python scripts/benchmark.py`:12/24/48employees,CP-SAT OPTIMAL/FEASIBLE/FEASIBLE,hard_valid cả shared+independent evaluator; raw docs/verification/benchmark.json.
- `python scripts/benchmark-api.py`:13employees/50reads direct local API,p95=13.715ms; không phải SLA50employees/concurrency.
- Browser receipt summary docs/verification/e2e-results.json. Một số attempt locator fail được ghi, corrections chạy lại pass. Small-screen thực tế488px; screenshot trang thật timeout, chưa visual review360px.

## Blocker và bước kế tiếp

Docker Desktop engine fail ở Inference manager/dockerInference socket path; không reset/xóa data Docker. PostgreSQL native đã dùng để tiếp tục phần độc lập. Cần Docker host hoạt động để build/scan/clean Compose start và restore container.

Chưa có hosting/domain, provider key/model hoặc policy cơ sở xác nhận. Public deployment/HTTPS/provider online/UAT và báo cáo/slide thật vẫn pending. Không dùng credentials từ tab ngoài phạm vi. Chưa commit/push remote vì chưa có repo đích/hướng dẫn.

Chi tiết docs/verification/VERIFICATION.md. Bước tiếp theo: release gates trong PROJECT_PLAN.md; không lặp lại T01 từ đầu.

## Quyết định và giả định cần xác minh

Đọc A01–A06 trong `00-SOURCES-AND-SCOPE.md`. Xác minh thời gian thực tế mỗi tuần, quy mô cơ sở, policy giờ/nghỉ, quyền quản lý và provider/ngân sách API trước khi chốt implementation tương ứng. Đề xuất mặc định một cơ sở, hai vai trò; mở rộng RAG không chặn phần cốt lõi.

## Mẫu checkpoint cho lần cập nhật tiếp

```text
Ngày / task / trạng thái:
Yêu cầu Rxx và file đã thay đổi:
Quyết định / giả định mới:
Commands và kết quả kiểm tra thật:
Lỗi hoặc blocker cụ thể:
Artifact/evidence:
Bước kế tiếp:
```

## Mở rộng nhiều cơ sở và QR — 06/10/2026

Đã đọc scope code hiện tại, tạo plan13 và ADR-008: ma trận quyền đề xuất, workflow, dữ liệu/API, UI và acceptance T14–T18. Người dùng trực tiếp yêu cầu mở rộng; ý nghĩa cấp1/2/3 đang hỏi. Chưa đổi role/schema/quyền tài khoản hiện tại. Availability/chọn ca/solver đã có và sẽ mở rộng theo scope. Lượt này cập nhật thiết kế, chưa chạy test tính năng mới; multi-branch/QR chưa triển khai. Tiếp theo chốt cấp và ánh xạ manager cũ rồi thực hiện T14–T18.

## Checklist tờ nhiệm vụ — 07/10/2026

Đã đọc lại Word và đối chiếu bằng chứng, tạo docs/verification/THESIS-CHECKLIST-2026-10-07.md: chia22mục theo dõi,12verified_local/6partial/4not_done. Đây là cách chia để theo dõi, không phải trọng số hoặc %hoàn thành. Không chạy lại tests trong lượt này; số liệu test gần nhất06/10. Phần mở rộng QR/chấm công/lương/thiệt hại/quản lý được ủy quyền chưa triển khai. Bước tiếp: khảo sát/chốt scope, AI thật, Docker/UAT, báo cáo/slide/bàn giao.

13/10/2026 — Preview logo KHub: ERR-022 attachment /C:/ gây error123; view_image với C:/ đã đọc đúng ảnh. Evidence: docs/operations/ERROR-PLAYBOOK.md#err-022-đường-dẫn-ảnh-windows-có-slash-trước-ổ-đĩa. Chỉ tạo mẫu màu xem trước, chưa đổi branding web.


## Minh họa nhân viên trang tài khoản — 13/10/2026

[Plan28](28-AUTH-WORKFORCE-VILLAGE.md): thay ly café ở khung Auth bằng sa bàn SVG/CSS có sáu nhân viên, kho/hồ sơ và ba quầy nước/đồ ăn/gà rán; chuyển động lặp có pause/resume, reduced-motion tĩnh, tự dừng khi ngoài viewport/ẩn tab và cleanup. Không thêm nghiệp vụ kho/game/backend. Typecheck/lint pass, frontend12tests pass; browser desktop1280/mobile360 đã xem, không overflow, chuyển động/pause/resume/reduced/offscreen/routes pass. Form mock503 hiển thị fallback/nút hoạt động, không gửi login thật. [Evidence](../docs/verification/AUTH-WORKFORCE-VILLAGE-2026-10-13.md). Build cuối exit0,1779modules/5m22s; dist Auth chứa mô hình/CSS reduced-motion, warning Three.js746.95KB hiện hữu. Hoàn tất UI local. Lỗi thao tác ERR-013/017/020 ghi trong sổ lỗi; không có lỗi sản phẩm xác nhận. Tiếp theo chốt build và trải nghiệm thực trên điện thoại.


## Mô hình ca làm tương tác — 14/10/2026

Theo [plan28](28-AUTH-WORKFORCE-VILLAGE.md): thêm quầy thu ngân/bảng phân ca, sáu điểm click có mô tả công việc; bốn bước nhận ca/chuẩn bị/phục vụ/bàn giao đổi tuyến và vật phẩm hồ sơ/bảng ca/checklist/nguyên liệu/khay/hóa đơn. Wheel opt-in trên map, trả scroll ở boundary, nút/keyboard/Escape/mobile; reduced-motion có trạng thái tĩnh. Typecheck/lint exit0,12tests pass; browser1440/360 click6quầy/wheel2chiều/boundary/opt-out/keyboard/reduced/pause/offscreen/formfocus pass; ảnh cuối đã xem. [Evidence](../docs/verification/AUTH-WORKFORCE-INTERACTION-2026-10-14.md). ERR-013 timeout/click/stale runtime kiểm tra trạng thái/reload và rerun pass (nguyên nhân chưa xác minh); ERR-017 rg path/glob; ERR-026 lượt build có timing từ frontend exit0/1782modules/9m18s sau ngắt lượt cwdroot để sửa CSS cuối; dist Auth28.97KB/CSS5.96KB chứa tương tác cuối. Warning Three.js746.95KB hiện hữu; nguyên nhân build chậm chưa xác minh. Hoàn tất UI local, chưa phoneUAT/deploy. Bước tiếp trải nghiệm touch thiết bị thật.


## Login/register vừa laptop — 14/10/2026

Theo yêu cầu và plan28, thêm auth-viewport.css/import Auth.tsx: bố cục desktop100dvh chia model map/story theo không gian còn lại, hero/form compact, register2cột đủ4field; không che form bằng overflow. Typecheck/lint exit0; browsermatrix cuối login/register1366x768/1280x720/1366x650/1024x600 doc height=viewport/nooverflow/input-submit-footer-model trong bounds; register mismatch error vàlogin mởMFA600px pass, mini-store/keyboard giữ hoạt động; mobile360 nooverflow/submitreachable. [Evidence](../docs/verification/AUTH-LAPTOP-2026-10-14.md), ảnh đã xem. ERR-027 hai failedattempt638/646px đã sửa/rerunpass. Buildcuối exit0/1783modules/9m30s; AuthCSS10.16KB, dist100dvh/register2cột/heightquery pass. Warning Three.js746.95KB hiện hữu. Hoàn tất UI local; bước tiếp xác nhận trên laptop người dùng, chưa deploy.


## Auth văn phòng và thông tin theo chấm — 14/10/2026

Theo yêu cầu tiếp/plan28: thông tin mặc định đóng, dot từng khu chỉ mở mô tả, dot xanh nhân viên mở quy trình bốn bước phân công/checklist/thực hiện/bàn giao và wheel opt-in. Bỏ gà rán, văn phòng kho/hồ sơ và điều phối cutaway ở trung tâm. Bỏ fixed100dvh, giữmin-height/documentflow: default1366doc768, mởworkflowdoc986/cuộnngoàimap được;1024x600doc845/footerreachable; mobile360/register/reduced/phases pass. Typecheck/lint exit0,12tests pass trước SVG/copycuối; ảnh đã xem, [evidence](../docs/verification/AUTH-OFFICE-2026-10-14.md). ERR-027 phản hồi mới áp dụng, ERR-028 đầuđườngSVG thu vào nền. Build cuối exit0/1783modules/5m6s; dist office/workflow/heightauto/ngừng nhãn gà rán pass. Warning Three.js746.95KB hiện hữu. UI local hoàn tất, chưa phoneUAT/deploy.


## Auth gọn/nhà kín/MFA sau mật khẩu —14/10

Theo yêu cầu tiếp plan28: roads hub→cửa quầy/văn phòng/thungân không nhánhtrống; office nhàkín, bỏ play/pause; form desktopsticky viewportcenter không kéo xuống cùngscene; login chỉtitle/input/submit và mục liênquan, bỏcopy/sidebarMFA banđầu. Backend401MFA_REQUIRED chỉsaupasswordđúng, chưatoken/cookie/session; frontendstepOTP/proofmemory/back/reset; ordinaryemployee passwordlogin, MFA tựbật hiện hữu giữ nguyên. Ruff/frontendtypecheck/lintpass, frontend12tests pass, PGaccount/MFA8passed2warnings35.52s; browsermockstepOTP/error/reset, desktoplogin/registercenter/mobile360pass, ảnh cuối đã xem. [Evidence](../docs/verification/AUTH-CLEAN-MFA-2026-10-14.md). ERR-028 roads, ERR-013 loading/animation retrypass, ERR-017 guessedpaths. Build cuối exit0/1783modules/5m27s, Auth29.71KB/CSS10.79KB, dist stepOTP/roads/sticky/no pause pass; warning Three.js746.95KB hiện hữu. UI/auth local hoàn tất; chưadeploy/phoneUAT.



## Manual local startup - 13/11/2026

Configured ignored .env APP_ORIGIN=http://localhost:5173 for Vite local development; preserved database credentials and other settings. Added scripts/start-db.ps1 wrapping existing native cluster startup (55432), checking pg_ctl status before starting and pg_isready afterwards; no initdb/reset. PowerShell Parser::ParseFile: no syntax errors. APP_ORIGIN readback confirmed. No services started and no runtime health claim. Backend command: .\scripts\run-local.ps1 -Reload; frontend: npm run dev from frontend. Next: operator runs start-db, API and frontend and checks /api/health. Existing origin guidance: ERR-007; PostgreSQL port guidance: ERR-004.
## ERR-029 local launcher repair - 13/11/2026

User PostgreSQL output: accepting connections at 127.0.0.1:55432; API launcher failed parsing Vietnamese strings. Replaced three run-local.ps1 exception messages with ASCII for Windows PowerShell compatibility. Host parser, ASCII-byte check and powershell.exe -NoProfile parser check passed. No backend startup/health claim. Evidence and prevention: [ERR-029](../docs/operations/ERROR-PLAYBOOK.md#err-029-windows-powershell-script-encoding). Next: rerun .\scripts\run-local.ps1 -Reload.
## Login availability investigation - 14/11/2026

User reports server unavailable at login. Agent health probes were blocked by socket permissions, so backend/database runtime status is unverified. See [ERR-030](../docs/operations/ERROR-PLAYBOOK.md#err-030-local-availability-diagnosis-blocked-by-socket-permissions). No runtime configuration changes. Next: inspect user terminal backend startup log and local /api/health response.

## Tái kiểm tra quyền socket — 16/11/2026 02:05 giờ Việt Nam

ERR-031 vẫn tái hiện: Python socket.create_connection127.0.0.1:5173/8000/55432 đều PermissionError errno13/winerror10013; HTTPhealth8000 URLError chứa10013. Chưa xác minh lớp từ chối cụ thể; không suy ra app/DB offline. Không thay firewall/ACL hoặc retry migration/fullPG. [Evidence](../docs/verification/POSTGRES-VERIFICATION-2026-11-16.md). Tiếp: chạy scripts/verify-postgres.ps1 trong Terminal người dùng có kết nối và đọc report.

## Điều tra mở quyền mạng — 16/11/2026

ERR-031: xác nhận CODEX_SANDBOX_NETWORK_DISABLED=1 trong tiến trình Agent; local config windows.sandbox=unelevated/trustedKLTN nhưng không có mục bật workspace-write network. Không tìm thấy requirements tại hai vị trí kiểm tra; CIMfirewall/listener không đọc được, logchưa xác minh nguyên nhânhost. Đã đối chiếu tài liệu OpenAI về restartclient, config mạng và allowlistlocalhost; chưa thay cấu hình hoặc mở quyền, chưaPGpass. [Evidence](../docs/verification/POSTGRES-VERIFICATION-2026-11-16.md). Tiếp: người dùng nạp lại client/phiên với quyền mạng, probe quyền thực tế; nếu còn restricted gửi Support hoặc chạy runner trong Terminal có kết nối.

## Mở website local — 17/11/2026
- Khởi động Vite bằng node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173 --strictPort; ready. GET http://localhost:5173 trả200; GET http://127.0.0.1:8000/api/health trả status ok/version1.0.0. API và PostgreSQL đã chạy sẵn. Không migration/reset DB. Mở preview trong Codex; bước tiếp: người dùng thao tác website.
- Lệnh Start-Process ghép khởi động/mở URL bị policy công cụ từ chối; chuyển chạy Vite foreground và mở preview bằng công cụ Codex.


## Mobile loading chữ K — 17/11/2026
Đã thêm lụa xoay/ghép/zoom và viền sáng cho fullscreen <=640px; desktop giữ cốc, reduced-motion bỏ chuyển động logo, không trì hoãn tải. Typecheck/lint exit0; Edge harness component thật StrictMode360/390/reduced360/desktop1440 pass, không overflow/pageerror; ảnh cuối360 đã xem. ERR-017/030 đã xử lý. Build đang chạy session14272, chưa claim productionpass. [Evidence](../docs/verification/MOBILE-LOADING-2026-11-17.md). Tiếp: hoàn tất build và kiểm tra trên thiết bị thật.

Xác nhận cuối: `npm --prefix frontend run typecheck` exit0 sau sửa TS2367; lint exit0.

Mobile loading build cuối17/11: session14272 exit0/1776modules/559.4s, index494.19KB/CSS92.56KB; dist markers SVG/CSS animation true. Typecheck/lint pass; Edge source component harness pass như evidence. Chưa deploy/phoneUAT; production bundle browserQA chưa thực hiện.

## Khôi phục website local — 17/11/2026
ERR-044: frontend5173 không còn listener, API8000/PG55432 vẫn chạy. Khởi động Vite nền hidden PID30820, log .run/vite-runtime.stdout.log và stderr; ready2685ms, GET /quan-ly-nhan-su-khub200, /api/health statusok. Mở lại preview. Không restart/resetDB/API hoặc sửa source. Chưa xác minh nguyên nhân tiến trình cũ kết thúc; dùng tiến trình nền có log cho runtime lần này.

Auth banner17/11: Auth.tsx đổi thành Smarter shifts for better service, bỏ br/hai dấu chấm theo yêu cầu. Source xác nhận; chưa rebuild cho copy. ERR-017 quoting docs đã sửa. Evidence: docs/verification/AUTH-FOCUS-2026-11-17.md.

## Thêm Hoặc và Google theo ảnh — 17/11/2026
Yêu cầu trực tiếp: thêm dưới login, giữ màuteal hiện có. Auth.tsx/auth-clean.css/auth-messages.ts: dividerHoặc/Or, GoogleSVG4màu, nút nềnxanhnhạt cao46px/inset5px; khoảng cách mép login→tâmdivider39px và tâmdivider→mépGoogle39px. Chỉ passwordlogin, không hiện ởMFA/register. Chưa có GoogleOAuthbackend; aria-disabled, click chỉ hiện nhãn chưa cấu hình, không gửi API/submitform. Typecheck/lint exit0. node scripts/verify-google-entry.mjs exit0 ở1440/360: cả hai gap39/height46/inset5, nooverflow/pageErrors, writes0, Anh/Việtpass, registerkhôngGoogle; ảnh đã xem. Evidence docs/verification/google-entry-2026-11-17/results.json và ảnh. VitelocalHTTP200; chưa build lại dist/deploy trong lượt sửaUI này.

Auth typography17/11: toàn login/register15px, stack ưu tiên SF Pro Display trong auth-clean.css. Không có font SF bundled, máy thiếu dùng fallback. node scripts/verify-auth-typography.mjs exit0: Edge/Vite login+register1440/360 computed15px/font stack/nooverflow/nopageerror; ảnh login360 đã xem. Evidence docs/verification/AUTH-TYPOGRAPHY-2026-11-17.md. Chưa build dist/deploy.

## Sidebar HRM theo mẫu — 18/11/2026
Plan32 ghi đủ14nhóm/submenu và gate tuần tự theo yêu cầu mới; chưa tuyên bố hoàn thành toàn bộ. S01 App.tsx sửa empty chưa có ca/tuần, CTA thật, nhãn nguồn nháp/công bố, empty giờ công bố và target0. ERR-045: sửa code, browser kiểm chứng empty/tuần/target0/error; chưa kiểm chứng dữ liệu có ca, retry và phân quyền thật nên S01 còn mở, chưa chuyển S02.
Checks: npm --prefix frontend run typecheck và lint exit0. node scripts/verify-dashboard-reference.mjs exit0,8cases1440/360, nooverflow/pageErrors=[], CTA đến /shifts. API fixture, không ghiDB/không backendE2E/không builddist/deploy. Evidence: docs/verification/dashboard-reference-2026-11-18/results.json. ERR-010 harness prefix đã sửa/pass; ERR-017 workspace khôngGit; ERR-020 docs anchor sai đã sửa bằng append. Tiếp: S01 dữ liệu có ca/nháp/công bố, retry, scope backend và build; sau gate mới S02. Các nhóm tuyển dụng/hợp đồng/nội bộ/cấu hình tài chính chưa triển khai.

S01 tiếp tục18/11: PG4passed2warnings10.68s (dashboard_scope+branch_scope); browser16cases1440/360 exit0 ca/nháp/công bố/retry/no-week-error, ảnh mobile đã xem. Sửa thêm retry không refetch query disabled khi chưa có tuần. ERR-010 kỳ vọng403/404 và deadlinefixture đã sửa, không appbug. S01 acceptance chức năng verified_local; build session88844 đang chạy và chưa xác nhận source cuối. Bắt đầu S02 inbox hợp nhất, hợp đồng trong plan32; không thay endpoint quyết định domain. Chưa production/build-final/deploy.

S02 verified_local18/11: approvals.py GET manager-only/union3loại/filter/counts/page30/exclude-self; Approvals.tsx approve/reject qua endpointcũ/version, stale409 khóa gửi và tải lại, modalbusy/focus, App menu và tổng số dùng cùng nguồn. PG9passed2warnings15.98s (approvals/leave/attendance), swaprace/rollback2passed11.85s. Browser1440/360 pass filter/approve/reject/swapdetails/stale/retry/pagination/focus/employeeDenied, errors=[]; ảnh360đãxem. Typecheck/lint/Ruffpass. Evidence SIDEBAR-HRM-2026-11-18.md. Build88844 exit0/1779modules/6m31 nhưng source thay trong build, khôngfinalbundleclaim (ERR-016); cần build cuối. S01 source regression chạy lại sau nối approvals. Tiếp S03 mời/danh sách/filter/thu hồi và sidebar nhóm; không tự gửi lời mời ra ngoài.

S03 verified_local18/11: sidebar nhóm Nhânviên→Mời/Danhsách, API employees filter active/account/skill trước page/count; DELETE account-invitation branchlock/scoped/audit, UIconfirmrevoke và thôngbáo. PG10passed10deselected2warnings18.42s (directory/account_registration/CRUD), gồm revoke-claimrace. Browseremployee-sidebar1440/360 flow CRUD/filter/search/invite/revoke/submenu pass/errors=[]; ảnhsidebar360đãxem. Objectactions--employees-only pass lateinvitation/edit/archive/skills-error-retry/focus. Full harness dừng auth màu cũ (ERR-010), không claimfullpass. Typecheck/lint/Ruffexit0. Evidence SIDEBAR-HRM-2026-11-18. Tiếp S04 tuyển dụng3mục; finalbuild còn chờ sourcecuối.

S04 verified_local18/11: ADR016/migration0020 recruitment4tables, API3nhóm/list/filter/page/version/history/channelarchive/poststatus; hire→Employee chưaaccount atomic dưới branchlock và capacity. PG3passed6.43s; combinedS01-S04 12passed2warnings22.04s, JUnit recruitment-2026-11-18/postgres.xml. Browser1440/360 tạo kênh/tin/ứngviên/sửa/transition/hire409retry/history/filter/errorretry/archive pass/errors=[],ảnh360đãxem. Typecheck/lint/Ruffexit0. Migration+runtimegrantslocal exit0 khôngreset. ERR-017 trùng typeCandidateAI đã đổi RecruitmentCandidate; không đổi scheduler. Build36610 đangchạy, chưafinalbundle. Tiếp S05 thiết kế hợpđồngprivate/version/phụlục, không tự tạo điều khoản pháp lý; câu hỏi policy lương đãgửi async, chưa có trả lời.

S05 verified_local18/11 trong scope kho plaintextprivate/TXT/phá thàn h nội bộ: migration0021/5tables/appendonlytriggers; owner mẫu/draft/revise/publish/end, employeeownpublished (delegatekhôngbypass), parentaddendum/period/version/history. PG3passed2warnings6.32s JUnit contracts-2026-11-18/postgres.xml; browser1440/3608fixturewrites/viewport pass templatehistory/create/publish409retry/drafthidden/ownprivateTXT/otherempty/addendum/errors=[],ảnhmobileđãxem. ERR046 notify employee_id sửa/PGpass; ERR047 thiếuyear sửa/browser2030/2031pass. Migrationlocal+grants exit0, khôngreset. Chưa chữkýsố/uploadscan/PDF-DOCX/UATpháplý/deploy. S04build36610exit0/1781modules/6m26s trước nốiS05, chunkwarning>500KB; cần finalbuildsourcecuối. Tiếp S06 nhóm lịch3routes, giữ invariants và kiểm tra stalevalidation. Câu hỏi lương async chưa có trảlời.

S06 verified_local18/11: sidebar3routes manual/review/automatic; reviewreadonly/validatesnapshot+modalcapturesversion; solver applynháp khôngpublish; thiếuđếm theo requirement, load101employees và run singleflight. PG22passed2warnings33.93s JUnit schedule-sidebar-2026-11-18/postgres.xml. Browser1440/3603routes/validateinvalid/stalesnapshot/publish409retry/solverstaleblock/FEASIBLE/apply/manualdrawer/101employees errors=[];ảnhmobileđãxem. ERR048 sửa; ERR010fixturejobid trùng sửa khôngforcecache. Typecheck/lint đangcheckcuối. Tiếp S07 bảng chấmcông tháng/approvedmanual/source/CSV và correctionmonthfilter; khôngcheckinproviderclaim. Evidence SIDEBAR-HRM-2026-11-18.

S07 verified_local18/11 cho bảngcôngapprovedmanual: monthfilter corrections trướcpage/count, bảngtháng/filtername/CSVgiâychínhxác/formulaescape; createpast autochọn tháng, scope và source thật. PG7passed2warnings13.64s JUnit attendance-sidebar-2026-11-18/postgres.xml. Browser1440/360 request→ownerapprove→history/monthsplit1h+2h/CSV3600s/filter/errorretry/empty/employeeown pass/errors=[],ảnh360đãxem. Typecheck/lint/Ruffexit0. KhôngT20/T21checkinprovider/UATclaim. Tiếp S08 task3routes+quytắclặp/worker/dedupe/liveauthority, giữ quyền và độc lậpduyệt. Finalbuild còn sau sourcecuối; chưadeploy.

S08 verified_local18/11 (checklist+privateghi chú/lặp, chưauploadảnhretentionT28b): migration0022 taskrules+occurrences, workerbranch-first/liveauthor/employee/dedupe/skippast/pause; /tasks,/tasks/mine,/tasks/automatic, personalfilterserver và versionmanualrun. PG6passed2warnings13.05s JUnit task-sidebar-2026-11-18/postgres.xml; browser1440/360manualcreate→checklist→submit→ownerreview/rulecreate/notdue409retry/runhistory/pause/ownscope errors=[],ảnhđãxem. Typecheck/lint/Ruffpass. Migrationlocal+grants exit0; hiddenworkerlauncher22724/Python25572+28440 quan sátactive,stderrtrống; khôngseedoperationaljobs. ERR049 inactiveforeignscope sửa+PGtest. Tiếp S09 bản tin/nộiquy versionprivate/xácnhậnđọc, submenu là giảđịnh vìảnhchưa mở. Sourcecuối cần build; chưadeploy.

S09 verified_local18/11 (plaintextprivate): migration0023/5tables/immutablecontent+publish+read+events, 2routes bản tin/nộiquy, managerpublish/archive/restore vàemployeeownackactiveversion; ackoldpreserve/newversionreset/stale409/receiptsrosteractivepage30. PG3passed2warnings8.25s JUnit internal-posts-2026-11-18/postgres.xml; browser1440/360create/edit/publish/read/stale-recovery/scriptinert/receipts/archive-restore/retry/routes errors=[],ảnhđãxem. Typecheck/lint/Ruffexit0,migrationlocal+grantsexit0. ERR050 reasonlost đãsửa+PGpass. Tiếp S10 tài chính; policyuserchưatrảlờiasync nên theo assumption đãnêu: chủcơsở tựkhai báo, không khoản tựáp mặcđịnh. Cần nguồn luật mới trước phiếutrừ/tiềnphạt, giữ nguyên côngđãduyệt và kỳđãchốt.
ERR05118/11 phát hiện khi đọcSchema choS10: cap4000 lệchS04/S05/S09 longtext. Reopen kiểmchứng3domain boundary và fixscopedDTOlimits trước tiếp tài chính; các test ngắn trước vẫn đúng nhưng chưa chứngminh longtext.
ERR051resolved18/11: scopedDTOlimits đúngbody100000/description10000, giữdefault4000/controlchar/extraforbid. JUnit long-content-postgres.xml23tests=22pass1skip,0fail/0error33.256s; longboundaryAPI+DB và3domain/requestsecurityregression. Session46887 đãmất host, lấykếtquả từartifact thật(ERR017). TiếpS10, sourcecuối cầnfullchecks/build.

S10 nghiệm thu18/11: migration0024 + runtime grants đã áp local, không reset. Ledger phiếu cộng/trừ/thưởng/BH, KPI Decimal, snapshot lương và chống thu bồi thường hai lần; sidebar8routes, companyaggregate và sốcònphảitrả. PostgreSQL11passed2warnings24.44s (payroll_finance/payroll/incidents), JUnit payroll-sidebar-2026-11-18/postgres.xml. Browser1440/360 fixture pass create/approve/stale-reload/employeeack/KPIbonus/BHexplicit/company/outstanding/8links/errorretry, errors=[]; ảnhmobileđãxem và chỉnhpadding đang regression. Typecheck/lint/Ruffexit0. ERR052 defaultButton sửa+contracts/employeeharnesspass trước S10; ERR006 migrationcase sửa trước áp local. Chưa provider thuế/BH/tự chuyển khoản/UAT/deploy. Tiếp S11 báo cáo nguồn thật, nhận diện rõ nguồn thiết bị/giờ vào-ra chưa có. Finalbuild sau sourcecuối.

S11 verified_local18/11 trongnguồn hiệncó:10routes báo cáo, manager nhân sự/lịch/công/task; ownerfinancialonly. HRreports API snapshotnhucầu/côngbố, công approvedchiaHCM, payrollclosed/payment/ratehistory, nguồnthiếtbị unavailablethật. PG5passed2warnings10.55s gồm4HRreports+dashboardregression; JUnit reports-sidebar-2026-11-18/postgres.xml. Browser1440/360 tenroutes/CSVformula-whitespace/month/empty/errorretry/owner10vsdelegate7links errors=[];ảnh360đãxem. Typecheck/lint/Ruffpass sau tách constantReactRefresh. Giới hạn:khôngthiếtbịprovider, khôngsuylịch sửroster,tăngtựđộng chưaS12,muộnsớm chỉđốichiếu1-1 côngđiềuchỉnh. ERR017lệnhđọctênfileđoán/import đãsửa. TiếpS12 cấu hình cóversion/effective/audit,khôngáp tiền mặcđịnh.

S12 verified_local18/11 trongscope cấu hìnhrõ:9owner-routes, policyversionappendonly/effectivedate/idempotency; allowancepreview→draftvoucher vàraisespreview→confirmedWageRate, khôngbackgroundtựthaytiền. Phạt/giữ dùngincident/outstanding; union/standard/factor chỉthamchiếu,khôngngầmtrừ/đổibase. Budget/staffing nối reportđốichiếu. PG8passed2warnings21.17s gồm policy4+reports4, JUnit payroll-policy-2026-11-18/postgres.xml. Browser1440/3609config/create/versiondisable/preview0writes/stale-repreview/apply/errorretry/9links errors=[];ảnh360đãxem. Typecheck/lint/Ruffpass,migration0025local+grants exit0. ERR053missing-effectiveguard sửa vàPG409pass; ERR013exactlocator/ERR020patchanchor đãsửa. TiếpS13danhmục8nhóm;finalbuildchưachạy,khôngproductionclaim.

S13 verified_local18/11:8catalogroutes; position/level/area cóFKscopeDB/namecasefoldunique/version/archive, classifygiữreference/clearnew/wrongkindscopeguard, renamesyncprofile/audit, department/leaveforms vàshifts/branches táisửdụng. Workflow hiểnthịrulesđangchạy+grant/revokeowner. Migration0026local+grants exit0. PG11passed2warnings26.63s (catalog2/profiles/management/leave), JUnit catalog-sidebar-2026-11-18/postgres.xml. Browser1440/3608routes/5forms/gán→archive→gỡ/grant-revoke/errorretry/8links errors=[],ảnh360đãxem. Typecheck/lint/Ruffpass. ERR054gỡsailiênkếtUIguard vàERR013pendingEscape/readiness đãsửa/pass. Khôngcustomapprovalgraph/GPS/tựáp kỹnăngtheolevel. TiếpS14 MFAsettings/policystalesnapshot/sidebarorder/finalchecks/build/productionbundleQA;chưadeploy.

S14 chức năng source18/11 đãxácnhận: MFAtrongSettingsmọirole nghiệpvụ, snapshotpolicy/registrationatomic+capturedrevision+explicitreload, auditretry, sidebarowner13mục+Settings=14đúngthứtự/50submenu, lazyHRMpages/Suspenseregion. PG9passed2warnings22.77s(settings/account_security/login_mfa); browser1440/360 MFAsuccess/stale409-reload-save/auditretry/role/order errors=[];ảnhsourceđãxem. Ruffallbackend/app+tests pass, frontendtypecheck/lintpass, unit17pass. FullPGsession2129/build84687 vàproductionbundleQA đangchờ;khôngclaimfinalpass. BrowserregressionS01–S13 đãcókếtquảpass từngsuite, scheduleharnessroutetimingERR013 sửa vàrerun61927pass. ERR030APIlocalrefusedđãkhôiphụcriênghiddenlauncher25768/reloader25420/server8112 health200;khôngresetDB. Source-manifest139files lưuhrm-final-2026-11-18,không.env.

Full backend cuối18/11: pytest backend/tests -q --junitxml=docs/verification/hrm-final-2026-11-18/postgres.xml exit0:122passed1skipped2warnings379.23s. Skip test_request_security realRedis cầnTEST_REDIS_URL, khôngclaimRedispass. Toàn bộ hardinvariants/ACL/state/race có testPGthật trongsuite. Build84687 cònchạy transforming; productionbundleQA chờbuild thật, khôngdùngdistcũ. ERR013scheduleisolatedrerunpass; nguồnfrontend/backend manifest139files khôngđổi kểtừcheckpointbuild.

## Hoàn tất checkpoint sidebar HRM — 18/11/2026
S01–S14 verified_local theo phạmviđãghitrongplan32,14nhómđúngthứtự/50submenu. Fullbackend122pass1skip(RedisTEST_REDIS_URL)2warnings379.23s; frontendunit17pass/typecheck/lintpass/Ruffallbackend+testspass. Build84687exit0:1791modules9m8s,index532.67KB/gzip154.48KB (warning>500KB), HRMlazy chunksriêng. Khôngnguồnappnàođổi so139filemanifest saucheckpointbuild.
BundleQA:preview4173,13suite sourcecopyproduction trongsession47416exit0,14th settingssuite97908exit0; desktop1440/mobile360 toàn14suitepass/errors=[], sourceharness cũngpass. Runtimecamoc_appkhôngsuperuser/head0026/quyềnpolicy+catalogđúng; frontend5173proxyhealthok/API8000health200/unauthreport401. APIhidden25768/reloader25420/server8112active, khôngresetDB. Evidence hrm-final-2026-11-18/{postgres.xml,build-evidence.json,production-browser-commands.json,acceptance.json}; biênbản HRM-SIDEBAR-RESULT-2026-11-18.md.
Giới hạn được giữrõtrênUI/docs: côngmanualapproved,thiếtbị/GPS/mặtchưaUAT; hợpđồngplaintextprivate/TXTchưakýsố/scan; taskảnhretentionT28b; khôngtựsuythuếBH/tựchuyểnkhoản; union/standard/factorchỉthamchiếu, raises/allowancecầnownerconfirm, chưaautobackgroundtiền; approvalgraphcốđịnh/livegrants. Chưadeployhosting hoặcđánhhoànthànhtoànkhóaluận/provider. Bước tiếp theo nếu mởscope: chọnprovider/policy vàUAT riêng theo cácgatecòntrongplan14/20/29; khôngcầnlàmthêmmenugiả đểđủsố.

## Đối chiếu phân quyền và database pgAdmin — 18/11/2026
Plan33 thực hiện: docs/architecture/IPOS-KHUB-PERMISSIONS.md đối chiếuiPOS6chứcvụ/configpermissionvớiKHub3role+branchgrant, ma trận4actor/code/DB; chưatựđổirolehoặcpermissiontheochứcvụ. PostgreSQLscope/management/reports/finance/catalog/database_security21passed2warnings26.36s JUnit permissions-pgadmin-2026-11-18/postgres.xml.
pgAdmin9.19đãcàiởLocalPrograms; khởitạoconfigdesktopvàimport1servergroupKHub/1serverKHub-Databasechidoc bằngCLIofficial, khôngreplace. Databasecamoc127.0.0.1:55432/head0026/68publictables150FKgiữnguyên, khôngreset/seed/đổilượcđồnghiệpvụ. ThêmSQLrolekhub_pgadmin_readonly+viewkhub_review.account_roles chỉdevinspection; loại8bảngauth/privatekhỏiSELECT. API vẫn camoc_app(nonsuperuser). Passfilelocal.runACLchỉcurrentWindowsuser,khôngpasswordtrongJSON/Git/report.
DriverpgAdminkếtnốithực tếquaexportconfig/passfileOK,readonlyon/timezoneHCM; tắtmặcđịnhreadonlyrồiDELETEWHEREFALSEvẫnbị42501, SELECTpassword_hashWHEREFALSEbị42501,khôngrowbịghi. inspect.sql9resultsetpass; setupscriptchạylạiidempotent/Ruffpass. schema.sqlschemaonly/FKjson/sơđồMermaid vàhướngdẫndocs/database/KHUB-PGADMIN.mdđãtạo. ERR017PowerShellbrace/ERR057ACLargv/ERR058configchưakhởitạođãsửa+verify; khôngclaimGUIđãđượcbấmhoặcproviderproduction. Bướctiếp: mởpgAdmin→Servers→KHub→KHub-Databasechidoc→camoc→QueryToolmởinspect.sql; chỉnhRBACtheochứcvụlàscope/ADRriêngnếucóyêucầu.

## Phân quyền chi tiết A01 — 18/11/2026
ADR018/migration0027 đã áp local + runtime grants, giữ dữ liệu. Thêm role/grant/event theo cơ sở,28action permissions/phụ thuộc, scope bộ phận cho domain hỗ trợ, filter trước page/count, per-object/live mutation/session/worker guards. Owner-only finance/contracts/access/admin separation giữ nguyên. UI Danh mục→Vai trò & phân quyền: tạo/sửa/tắt, giao theo bộ phận/toàn cơ sở, thay legacy rõ, revoke/version/history actor/page30; menu/direct-route/button guards và refresh quyền/cache.
PG combined23passed2warnings28.20s(action_permissions/account_security/management/branch_scope/approvals/task_rules), bổ sung lifecycle7passed2warnings18.23s; JUnit action-permissions-2026-11-18/{postgres,roles-postgres}.xml. Browser source fixtures1440/360 pass dependency/read-only/department grant/replace legacy/stale reload/history/revoke/direct route/live403→refresh; errors=[], ảnh360 đã xem. Frontend unit19pass; typecheck sau sửa fixture đang xác nhận. Ruff đã pass trước chỉnh format cuối. ERR059 snapshot datetime sửa; ERR060 session midrequest tái hiện201→fix401 và regressionpass. Không claim fullPG/build-final hoặc backend browserE2E. Tiếp A02 dashboard/inbox, chưa đánh các nhóm sau done.

A02 verified_local18/11: Tổng quan chỉ dùng khi có quyền xem toàn cơ sở cần thiết, CTA sửa ca ẩn/đổi thành xem khi không có schedule.write; inbox/count/filter theo action+scope và độc lập duyệt. Browser dashboard16cases + approvals1440/360 pass/errors=[]; PG dashboard/inbox/action matrix trong pages-a02-a03-postgres.xml18pass54.37s. A03 đang rà nhân viên/hồ sơ/mời: phát hiện ERR061 claim mã mời chỉ xét bất kỳ quyền quản lý, PG tái hiện201 sai; sửa live employees.invite + bộ phận hiện tại, regression18pass. UI hồ sơ thêm retry/empty có thật; employee-sidebar và object-actions employees-only1440/360pass. Đang kiểm tra profile loading/retry/quan hệ và quyền nhận việc tiếp sau A03.

A03 verified_local: employee-sidebar và object-actions profiles-only1440/360 pass/errors=[], loading/error bộ phận chặn lưu và retry giữ tham chiếu archived. PG18pass gồm profile/invite/dashboard/inbox và action scope. ERR061 resolved: claim422 sau mất invite hoặc chuyển ngoài bộ phận; cấp lại đúng scope mới201, không tiêu thụ mã khi bị từ chối.
A04 verified_local: UI tuyển dụng thêm action guards read/write/hire riêng; PG12pass36.03s, browser3trang CRUD/pipeline/stale/history/archive/read-only/hire-only1440/360pass/errors=[]. A05 verified_local: contracts PG3pass9.49s, browser1440/360 mẫu/version/draft/publish409/own-privateTXT/ẩn bản nháp/phụ lụcpass; giữ plaintext/TXT, chưa provider ký số/upload scan/PDF. A06 đang gate:28PGpass90.95s, schedule3route fixturespass, thêm quyền đăng ký/kỹ năng/audit trongSettings và guard leave/swap; kiểm chứng đọc lịch còn chờ test phụ thuộc và Settings delegate. ERR062 đã tái hiện recipient403 và sửa personal fallback, regressionpass. ERR063 phụ thuộc đọc nhân viên cho xem lịch đã nối catalog/resolver, đang regression.

A06 verified_local cuối: schedule read-only fixture1440/360 không nút ghi/gợi ý/bỏ gán/publish; Settings delegation registration+audit1440/360pass, owner policy không hiện cho delegate. PG10permission cuối28.53s và28domain90.95s đều pass. ERR062/063 resolved theo regression. A07 verified_local: attendance month/approved/overnight/request/selfreview/history/CSV/errorretry/employeeown fixtures1440/360pass, PG5pass11.85s; action department matrix ở permission suite. Không chứng nhận checkin thiết bị/GPS/face/UAT.

A08 verified_local18/11: nhiệm vụ/checklist/submit/độc lập duyệt, quy tắc lặp/worker/dedupe/live scope. PG19pass53.48s; browser1440/360 create→checklist→submit→review/rulecreate→run409retry→history→pause/personal/noauto quyềnpass/errors=[]. ERR064 picker thêm purpose whitelist lọc đúng hành động trước count/page; test đọc3người nhưng chọn để giao chỉ1, missingautomation403. Fallback route tự động không có quyền→tasks/mine, giữ tác vụ cá nhân. Private ảnh/retention chưa thuộc acceptance đã triển khai, không gọi có upload. Tiếp A09 nội bộ, rồi A10 lương theo gate.

A09 verified_local18/11: backend14pass40.10s(action permissions+internal_posts), gồm soạn≠phát hành≠receipt actions; browser1440/360 draft/versions/ack reset/stale409/plaintext inert/receipt/archive-restore/retry/2routespass/errors=[]. Không custom approval graph, đây là workflow cố định đã triển khai. Bắt đầu A10 lương8trang và kiểm tra custom delegate đủ mọi quyền nghiệp vụ vẫn không đọc tài chính/hợp đồng người khác.


A10 verified_local18/11:8trang lương và phiếu/KPI/BH, PostgreSQL12pass34.98s gồm customrole đủ28quyền vẫn không đọc hợp đồng/TXT/chứng từ người khác, rate/company/outstanding/policy/role/financial report403. Browser1440/360 create→approve→stale reload/insuranceexplicit/KPIbonus/employeeack/company-outstanding/8links/retrypass/errors=[]. Không tự áp khoản tiền, không provider thuế/BH/chuyển khoản. A11 đang kiểm tra10report và thống kê phân công; ERR065 thêm boundary whitespaceCSV/target0, không thay số liệu tính lương.

A11 verified_local18/11:10report và thống kê phân công, PG5pass20.50s; browser1440/36010routes/CSVwhitespace/month/empty/retry/owner10vsdelegate7/target0width0/assignmentCSVescape pass/errors=[]. ERR065 resolved nguồn: cả CSV path chặn whitespace formula và target0 không NaN; không chứng nhận thiết bị chưa có. A12 bắt đầu kiểm tra9cấu hình phiên bản/hiệu lực/preview-confirm và quyền owner-only.

A12 verified_local18/11:9config fixtures1440/360 versions/disable/effective/preview→confirm/stale repreview/retry/nine links pass, PG4pass10.97s. Union/standard/factor reference-only, allowance tạo draftvoucher, raises tạo rate ownerconfirm, không worker tự thay tiền.
A13 verified_local18/11:8catalog cũ + Vai trò & phân quyền mới thành9submenu, workflow link và thông báo legacywide→fine role rõ. Catalog fixtures1440/360 CRUD/classify/archive/remove/legacygrant/revoke/retry/nine linkspass; PG9pass24.83s. Quy trình duyệt cố định, không graph tùy biến. A14 đang kiểm tra toàn suite/build/source-final. ERR060 bổ sung lock riêng owner/admin đã tái hiện legacygrant200 sau revoke; sửa recheck session ở branch edit/Wi-Fi/status, management, provisioning, đang regression. Setup-pgadmin rerunexit0:head0027/71tables/158FK, read_onlytrue, write/create/authreadfalse; schema/FK/Mermaid đã cập nhật, không reset/seed vận hành. Fullbuild session36821 đang bước checks, chưa claim pass.

A14 checkpoint: source frontend cuối sau refresh branches đang build47754; typecheck/lintpass, unit19pass. Source manifest148files cập nhật sau backend ERR066/067; không thay code app trong khi chờ kết quả cuối. Runtime API8000 và Vite5173 health200, /catalog/permissions200. Fullcandidate94565 có134pass1fail1skip(Redis): lỗi templates legacy403(ERR067), không nghiệm thu candidate. Đã sửa GET nhận schedule.read + personal fallback; branchswitch/count scope và templatecache regression2pass7.93s. Owner/admin lock session11pass33.11s. Full-final-postgres.xml đang chạy từ source cuối, không chạy đồng thời nhiều suite cùng testDB. PGAdmin head0027/71tables158FK, schema-only refreshpass. Browser actionpermissions1440/360pass thêm refresh branch selector sau403, unit19pass.

A14 runtime kiểm chứng chỉ đọc: API vẫn camoc_app nonsuperuser/nocreatedb, migration0027, publicCREATEfalse, quyền runtime đủ SELECT/INSERT/UPDATE3bảngrole/grant/events (events vẫn có immutabletrigger). GET permissions API chưa auth401. Artifact runtime-database.json; không ghi businessrow. Frontend typecheck/lint/Ruffpass, unit19pass; build47754 và full-final93271 vẫn chạy nên chưa nghiệm thu A14. Source manifest148files không đổi.

Build cuối A14 session47754 exit0:1793modules/9m50s; index537.71KB gzip156.01KB, AccessRoles13.03KB lazychunk; warningindex>500KB. Manifest148files đúng source cuối, build-evidence.json ghi hashes dist. Không đổi app sau checkpoint. Production preview4173 giữ chạy, runner11990 đang tuần tự15suite (desktop1440/mobile360) với APIfixtures; dashboard/approvals/employees đãexit0. Full-finalPG93271 đang chạy, chưa claim toàn bộpass. Runtimecamoc_app/head0027health200/unauthaccess401 đã xác minh riêng. Chưa deploy.

Full-final A14 session93271 exit0 từsourcecuối:136passed1skipped2warnings410.68s,0fail/0error. Skip duy nhất test_real_redis_shared_atomic_window_and_acl vì thiếuTEST_REDIS_URL; không claimRedispass. JUnit full-final-postgres.xml, candidate failure giữ lại riêng để audit. ERR067 templatecache regression đã qua trong full suite; ERR066 custom branch selector/count cũngpass. Source148file vẫn giữ nguyên, build47754exit0. Production15suite runner11990 còn chạy từng nhóm; không đánhA14done trước kết quả browser cuối.

## Hoàn tất phân quyền và rà từng nhóm trang — 18/11/2026
Plan34 A01–A14 verified_local tuần tự:14nhóm/51submenu (50theomẫu+Vai trò & phân quyền).28action permissions, role/grant theo cơ sở/bộ phận hỗ trợ, backend/object/filter-before-page, live session/revoke/worker, legacywide→fine rõ, UI menu/route/button/cache/branchselector. Hoàn thiện các lỗi chức năng/quan hệ/quyền ở từng nhóm; không coi provider chưa có là đã làm.
Kết quả cuối: full PG136passed1skipped(RedisTEST_REDIS_URL)2warnings410.68s; unit19passed; typecheck/lint/Ruffpass; build1793modules9m50s/index537.71KB/gzip156.01KB warning>500KB.15production browser suites1440/360 exit0/errors=[]; sourceharness đã pass tương ứng. Recheck riêng quyền source+bundle sau chuẩn hóa ảnh focus/scroll đều pass. Ảnh mobile sidebar/quyền/lịch/chứng từ đã xem. Manifest148file và hashesdist không đổi; acceptance.json kiểm chứng đủ JUnit/suites/width/hash trước ghi verified_local.
Database migration0027local/71tables158FK schema-only+FK/Mermaid; camoc_appnonsuperuser/nocreatedb/publicCREATEfalse,pgAdminreadonly khôngwrite/authread. Khôngreset/seed dữ liệu vận hành. Worker cũ01:40 đã nạp lại riênghidden30244/Python11880+33736 lúc20:20:15,stderrtrống; API8000/proxy5173health200, preview4173/catalog/permissions200, unauthaccess401. Khôngclaimworkerđãxửlýjobvậnhànhmới.
Evidence: docs/verification/STRICT-PERMISSIONS-PAGES-2026-11-18.md; action-permissions-2026-11-18/{full-final-postgres.xml,build-evidence.json,acceptance.json,runtime-database.json,worker-processes.json}; action-permissions-production-2026-11-18/commands.json. ERR059–068 có kết quả xác nhận trong ERROR-PLAYBOOK; candidate failure không thay cho finalpass.
Giới hạn còn rõ trên UI/biên bản: côngmanualapproved chưacheckin thiết bị/GPS/face/WebAuthn/liveness; hợpđồngplaintext/TXT chưakýsố/scan/PDF; taskchưaảnh/retention; union/standard/factorreference, allowance/raises cầnownerconfirm, khôngtựchuyểnkhoản/thuếBH; approvalgraphcốđịnh; GoogleOAuthchưacấuhình. Chưa deploy/providerUAT hoặc đánhhoànthànhtoànkhóaluận. Bước sau ngoài checkpoint: cấu hìnhprovider/policy vàUAT riêng theo plans14/20/29 khi được chọn; khôngcầnthêmmenugiả.

## Plan35 B01 — tệp riêng tư18/11
Theo yêu cầu mới hoàn thành phần thiếu, đã thêm migration0028/private_files lưu bytea bounded,ảnhJPEG/PNG decode/reencode bỏmetadata,PDF kiểm tra cấu trúc và chặn action/embedded/encrypted; route object scope trướcpayload, retrydedupe/hash, limit10active/object700000bytes/file100MB/branch,expiry90ngàydefaultconfig vàpurge worker60s giữauditmetadata. Taskownassignedupload, quản lýreadscope, contractsowneruploaddraft/ownpublishedread; khôngsửa tệp đãpublish thủcông. UIPrivateFiles gắnTasks/Contracts đủupload/download/delete reason/retry/empty/expiry/readonly.
PG10passed2warnings12.88s(private_files/staff_tasks/contracts), files-postgres.xml; browserfiles1440/360upload/download/delete/retry2writes/errors=[]; typecheck/lint/Ruffpass. ERR069routecollision taskaction422 đãsửa routecụthểtrướctổngquát. Migration0028local+runtimegrantsexit0 khôngreset/seed. requirements.lock đã thêmdependencyPIL/PDF/WebAuthn/AWS; chưabuild-final hoặcUATprovider. Filehướngdẫn duy nhất docs/operations/HUONG-DAN-CAC-BUOC-THU-CONG.md đãtạo vàtiếptụcđiền theomãthật. B01verified_local; B02PDF/DOCX/cert đang triểnkhai, B03–B07chưa xong.

B02 verified_local18/11: migration0029 certificatebranch PKCS12 mã hóa và SignedContractPdfimmutable; API PDFUnicode/DOCXexport+configure/disable cert+sign password/version/idempotent, ownpublishedread vàdelegatekhông ký. UISettingscert/ContractsPDF-DOCX-sign-download đúngstate; fontsize10/title16 A4, PDFđãrender/xemtiếngViệt. PG3pass5.82s độc lậpvalidate chữ kýintact/valid/trusted với trustroot test, khôngCApháplýclaim; browser1440/360config/export/missing-signature/sign/download2writes/errors=[]. Typecheck/lint/Ruffpass. Migration0029local+runtimegrants exit0, fontDockerDejaVu+dependencyclosurelock cậpnhật; chưaDockerbuild/providerCAUAT. Manualfile mục2 viếtcụthể chứngthư/keyencryption/quyềnký/rotation/font/verify. TiếpB03GoogleOIDC, khôngautolink bằngemail hoặcautocấprole.

## Tiếp tục19/11 — B03 GoogleOIDC
Đã đọc lại yêu cầu hoàn thành phần thiếu và STATUS, không ghiđè scope. B03 models/google_auth/migration0030/UIAuth+Settings đầyđủ start/link/unlink/callback/MFA, PKCE/state+browsercookie/nonce/RS256+aud+iss+expiry+verifiedemail, khôngautolink email/autocấp role. Link cópasswordproof vàlive session recheck; loginGoogle vẫnMFA, ticketone-use5phút, flowcleanup sau1ngày. secretschỉbackend; pgAdminEXCLUDEDthêmcert/privateauthtables. PG9passed2warnings9.851s (Google+loginMFAsuite), browserGoogle1440/360start/link/unlink/MFA/missingconfig pass/errors=[]; nguồnfixtureconsent/token, khôngGoogleproviderthật. ERR013 thiếuconfigclickaria-disabled đãsửa harnesskhôngforceclick. Migration0030local+runtimegrants exit0, typecheck/lint/Ruff đangcheckcuối65647. Manualfile mục3 viếtchi tiếtGoogleCloud Branding/Audience/Clients/callback/.env/test/errorsvàchứngminhproviderthật; không cầnngườidùnggửi secret. ChưaGoogleCloudUAT vìchưaID/secret, khôngchặn B04 độc lập. B04quytrìnhduyệtnhiềubước đangthiếtkếtriểnkhai; B05–B07chưa xong.

## B04 — 19/11, quy trình duyệt nhiều bước
Core+UI đã nối5loại nghỉ/công/hồ sơ/côngviệc/đổica; snapshotphiênbản, reviewerđộc lập/cap+scopehiện tại, intermediatekhôngghiApprovedWork/khôngpublish, race200/409, rerouteversion+audit vàresubmitcycle. PG22pass2warnings31.94s, bao gồm rollbackbước cuối khi employeeinactive; typecheck/lint/Ruffpass, browser1440/360configure2steps/history/reroute/errors=[] vớiAPIfixtures. Sau đó bổ sungfilterrecipientdepartment cho listcaseđổica; fullfinal sẽ kiểmtra lại. Migration0031đangáp local; không reset. B04verified_local theo bằngchứng; B05côngthứclương bắtđầu, B06/B07chưa xong.

B05 verified_local19/11: migration0032 đơn giá tháng hoặc giờ XOR, công chuẩn/hệ sốtheongàyopt-in, employerunionđầuthángtáchkhỏinet, previewfingerprint+confirm/recheckvàclosedguard. 14PGpass2warnings21.76s (formulas/payroll/policy/finance) có overnight/month/race200409/nguồnđổi/missingstandard/halfup/privacy/referencekhôngáp. Browser1440/360monthlyrate→preview→409repreview→confirm/errors=[]; typecheck/Ruffpass. ERR013locatorChọnđãsửađúngUI. Manualmục5 ghi côngthức, dữliệuvậnhành, chốtvàtrảtiền. B06thiếtbị/vịtrí/camera bắtđầu; B07chưaxong.

B06 verified_local19/11: models/migrations0033–0034, WebAuthn UV bắtbuộc với chữ ký thật/counter/origin/RP/challenge gắn phiên+ca+policy, GPSfresh/accuracy/distance, sessionopenunique, eventsappendonly/scope, checkout→WorkCorrectionđộc lập/chưatínhlương, nghỉkhônghưởnglươngkhai báo, abandonkhôngtạocông. Device revokeown/owner, facesconsent+livenessAWS+ownerđốichiếu+mãhóa+xóa/expiryworker. AWSboto3adapter+AmplifyCorelazy vàCSP/IAMtemplates; chưacloudcredential/physicalUAT. PGdevice6pass12.50s gồm realcrypto/replayrace/IDOR/GPS/UV/origin/stale/sessionbinding/expiry/erase+adapterfailclosed; regression19pass39.72s trước thêmtestretention; browser1440/360CDPvirtualpasskey+GPS/register/in/out/pending/retry/missingcamera/settings/revokepass/errors=[]. SDKthậtmount1440/360vànhánhWSSbịchặnpass, khôngcloudcall/khôngclaimlivenesssuccess. ERR071resolvedlocal; ERR070audit0vuln saupatchdeps, upstreampeerwarningđãghimanual. Manualmục6chi tiếtIAM/consent/HTTPS/device/ca/ngoạilệ/UAT; B07fullchecks/build/runtimeđanglàm. ThêmB07consistency côngđoànchọnngườithuộcdiện vàraisesgiữnguyênbasistháng/giờ, đangPGregression.

## B07 kiểm chứng tổng thể — 19/11
PostgreSQL full sau patch dependency:164passed1Redis skip2deprecation warnings389.78s (full-final-postgres.xml), trước patch164pass367.92s giữ riêng. AuditPython0known vulnerabilities sau certifi2026.10.19/OTAPI1.45.2; npm0vuln, pipcheckpass. Typecheck/lint/unit19pass. Fresh migration emptykhub_migration_20261119_test→head0034/85tables/indexexpirytrue, khôngcopybusinessrows. Runtimecamoc_app khôngsuperuser/DDL, grantsdeviceđủ; pgAdminreadonlykhôngreadkeys/face/privatefiles/signedpdf. Schema85tables201FK đãrefresh. API/proxyhealth200/deviceunauth401. API/workerreloaded04:45saupatchdeps; workerstderr0bytes.
Buildcandidate4632modules14m23pass, main582.77KB/camera1639.03KBlazy, warning>500KB.23productionfixtures1440/360pass từcandidate. Khi xem ảnh phát hiện ERR073 panelworkflowmobileclipping; scopedwrap/minwidthđãsửa, testinternaloverflow+ảnh360rerunpass. Khôngnghiệmthubuildcandidate cũ làmfinal; source layout-only3file manifestđãcậpnhật, buildfinal89629đangchạy. Source23suite đangrerun, finalproduction sẽchạy sau buildmới. Manualfile10mụcchi tiết gồmAI/Redis/Google/CA/AWS/device/DB/lương/backup, khôngđẩythiếucode sangngườidùng.

## Chốt B01–B07 — 19/11/2026 05:06, verified_local
Hoàn thiện phạm vi plan35 gồm tệp riêng tư, PDF/DOCX/chữ ký, GoogleOIDC giữMFA, quy trình5loại/1–5bước, lươnggiờ/tháng/côngchuẩn/hệsố/côngđoàntheođốitượng/raises, chấm côngWebAuthnGPS vàAWSFaceadapter/consent/retention. Hướng dẫn mọi việc phải người dùng tự thực hiện nằm duy nhất tại [HUONG-DAN-CAC-BUOC-THU-CONG.md](../docs/operations/HUONG-DAN-CAC-BUOC-THU-CONG.md),10mục có lệnh/thao tác/kiểm tra/lỗi. Không giao người dùng tự viết module còn thiếu.

Bằng chứng cuối: fullPG164passed1Redisskip0fail/errors389.78s sau dependency patch; unit19pass/typecheck/lint/Ruffpass; npm/Python audit0knownvuln/pipcheckpass.23nhóm source sau sửa mobile đạt cả1440/360;23nhóm candidatebundle đạt trước layoutfix;6nhóm bundle cuối chịu ảnh hưởng đạt saufix. Buildfinal4632modules/12m56, warningmain582.87KB/camera1639.03KBlazy>500KB, không giấu warning. Hash180sourcefiles/toàndist khôngđổi saucheck. ERR069–073resolved_local/fixture theo sổ, SDKkhôngcloudclaim. [Acceptance](../docs/verification/remaining-hrm-2026-11-18/acceptance.json), [biên bản](../docs/verification/COMPLETE-REMAINING-HRM-2026-11-19.md).

Runtime DBcamoc_app/nonsuperuser/noDDL/head0034,85tables201FK; pgAdminreadonly khôngread auth/key/face/privatepayload; schema/FK/2sơđồmetadata cập nhật. Fresh emptytestDB migrationhead34pass, khôngcopybusinessrows. API8000/worker reloadsaupatch, dev5173/preview4173 reloadVite6.4.6; healthAPI/proxy200/preview200/deviceunauth401; worker/dev/previewstderr0bytes. Khôngseed/resetDB/deploy/gửi thông báo ngoài.

Giới hạn vận hành ghi thật: Google/AI/AWS/CA/điện thoại thật, thông báoconsent/chínhsách/tọađộ/thỏa thuậnlương vàhostingHTTPS/backup cần chủ dự án tự cấu hình/nghiệmthu. Redis integrationduynhất vẫnskip; DockerCLIserverprobeexit1, khôngtựáp sửa socketngoàiworkspace khi chưalogkhớp. Manualmục10 ghi cách test cô lập khiDockerready. RAGoptional/POSngoàiphạmvi khôngtựgọiđãxong. Không có việc triển khai B01–B07 còn mở trong phạm vi đã chốt; chưachứngnhậnproduction/providerUAT.

## Yêu cầu mới19/11: xóa database để người dùng tự tạo trong pgAdmin
Đã hỏi rõ phạm vi vì có9DBvận hành/test/restore; người dùng chọn xóa tất cả DB dự án. Sao lưu từng DB ở .run/backups/before-manual-all-20261119-115801 vớiACL riêng; pg_restore --list đều đọc được, khôngclaimrestoretest. Dừng đúng API/workerD:\KLTN và descendants; xóa9DB được chỉ định với kết nốimaintenancepostgres. Kiểmtra sauxóa chỉ cònpostgres (ngoàitemplate), giữcluster/roles vàkhôngtạoDBmới. Evidence docs/verification/database-manual-reset-2026-11-19.json. Runtimehealth/acceptance trước đó là lịch sử; API hiện dừng vàDBcamoc không tồn tại theo yêu cầu này.

Hướng dẫn từng click trongpgAdmin nằm mục11của docs/operations/HUONG-DAN-CAC-BUOC-THU-CONG.md: registeradmin127.0.0.1:55432/maintenancepostgres/usercamoc, tựCreateDatabasecamocUTF8/ownercamoc, tựQueryTool chạySQLschema. Chuẩn bị docs/database/TAO-BANG-THU-CONG-PGADMIN.sql từschema-onlygốc, bỏ2metacommandspsql, thêmtransaction/marker0034/grantsruntime; khôngchạyfileSQLthayngườidùng. Khôngsửa sourceWord/PDF/codebusiness hoặc.env. Tiếptheo người dùng tự tạoDB/bảng theo hướng dẫn rồi mới khởi độngAPI/worker/tạotàikhoản thật.

## Yêu cầu tạo user/admin — 23/11/2026
Đã khởi động cluster PostgreSQL hiện hữu bằng pg_ctl, pg_isready55432 accepting; query pg_database chỉ có postgres. Chưa tạo hai tài khoản vì chưa có database khub/schema và yêu cầu trước giữ bước tạo database thủ công. ERR-004 ghi trong [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md). Tiếp theo: người dùng tạo database/schema theo mục11 hoặc cho phép Agent thực hiện bước này; sau đó provision employee/admin và kiểm chứng đăng nhập. Không lưu mật khẩu vào Git.

## Database và tài khoản demo — 23/11/2026
Người dùng cho phép tạo database/schema và demo. Đã CREATE DATABASE khub owner khub_owner, import TAO-BANG-THU-CONG-PGADMIN.sql; connection mới xác nhận migration0034. Tạo một cơ sở KHub Demo (demo=true), organization/ownership, ba tài khoản owner/employee/admin, một hồ sơ employee liên kết và audit provisioning. Password hash verify3/3. API run-local startup complete; POST /api/v1/auth/login và GET /api/v1/me HTTP200 cho cả3role qua runtime khub_app. Không lưu password/token trong repository. SQL đọc demo: docs/database/DEMO-LOCAL.sql. ERR006 search_path khắc phục bằng connection mới; probe8000 chạy lại sau startup pass. Chưa tạo ca/lương hoặc nghiệm thu toàn workflow; admin vẫn cần MFA cho thao tác được bảo vệ.

## Kiểm tra chức năng cơ bản — 23/11/2026
Đọc API đang chạy/PostgreSQL khub migration0034: scripts/check-basic-runtime.py lượt đầu cuối54/54pass (đăng nhập3role, GET nghiệp vụ, employee tài chính403, anonymous401); npm --prefix frontend test:6suites19pass. Evidence basic-runtime-2026-11-23.json và basic-runtime-database-2026-11-23.json. Không chạy mutation/fullPG;164PGpass là evidence19/11. Dữ liệu demo có7employees/14activeassignments/6approvedwork/2payrolls. AI chưa cấu hình, Google enabledfalse. Evidence browser có153pages,2review ở employee availability403; source hiện đã có personal fallback nhưng chưa xác nhận runtime mới. Lượt chạy lại bị ERR004 health WinError10061; chưa xác minh nguyên nhân API dừng, không ghi đè bằng chứng54pass. ERR010 query harness resolved; ERR017 lookup đã ghi. Tiếp: API ready rồi kiểm tra employee availability và mutationE2E tách biệt.


## Nội dung toàn bộ trang demo local — 23/11/2026
Theo xác nhận giữUI/thêmdata: plan37, seed-local-demo.py lưu dữ liệu quaAPI thật vào khub;7hồsơ/14ca+14activeassignments/6tasks/6candidates/3contracts/6approvedwork/2payrolls/9vouchers/9policies/5workflows. BỏbannerApp/Branches vàCSS thừa, tên cơ sở/nhân viên tự nhiên; giữdemo flag/audit. Lịch validate+publish, công duyệt độc lập và payroll tháng10chốt/tháng11nháp theo rule; không sửa quyền để giả luồng. ERR076availability403đãsửa:2PGpass14deselected trênkhub_ui_scope_test; focused8mànhình1440/360pass assertions, lượt153mànhìnhtrước sửa chỉ2availabilityreview/adminmobilechưaghi. Ruffpass/typecheckpass; lintđangchờexitcuối. Khôngbuilddist/deploy; provider/thiếtbị/MFAadminkhônggiảchứngnhận. [Evidence](../docs/verification/LOCAL-DEMO-2026-11-23.md). Tiếp: demo owner tại/app; employee xem ca/công/hợpđồng, lươngchốt chọn10/2026; adminthiếtlậpMFA thật.
- Chốt kiểm tra23/11: Ruff/typecheck/lint đều exit0. Focused8mànhình assertionspass, Playwright còn chờ browser.close nên khôngclaimexit0toànscript. Lệnh mởpanelCodex đãdispatch nhưngkhôngtrảtrongthờigianchờ; dùng URLlocal trực tiếp. API/Vitedangchạy.

## Tổng quan cửa hàng gọn, sáng theo ảnh — 29/11/2026
Yêu cầu trực tiếp: tổng quan owner/được giao quản lý theo ảnh iPOS; App.tsx thay banner lớn bằng tổng ca/nhân viên đã xếp lịch, dải xanh giờ phân công/yêu cầu, CSS scoped store-overview.css nhập sau brand. Hai cột desktop, nền trắng/xanh nhạt, header navy, bốn thẻ nhỏ và panel ưu tiên/giờ đội ngũ. Giữ API/quyền, phân biệt draft/published, không điền giả lương/chấm công theo ảnh. Dùng lịch tuần hiện hữu thay bộ lọc ngày chưa có contract.
Acceptance: phần tổng quan vừa viewport desktop thông dụng; mobile xếp dọc, không tràn ngang; dữ liệu trống/lỗi/retry và điều hướng giữ hoạt động. Không dùng scale hoặc ẩn nội dung để ép vừa; panel danh sách dài cuộn nội bộ. UI ít chiều cao hơn có thể cuộn trang để giữ khả năng đọc.
Files: frontend/src/App.tsx, main.tsx, store-overview.css; browser harness scripts/verify-dashboard-compact.mjs. npm run typecheck và npm run lint exit0. Lượt browser đầu 1440/360: 16 trường hợp pass bằng API fixture, không mutation DB; đã xem screenshot desktop. Harness cũ ghi lại evidence tại thư mục dashboard-reference-2026-11-18 (lượt chạy thực 29/11); evidence lượt cuối dùng thư mục dashboard-reference-2026-11-29. ERR-017 lookup/Git đã ghi playbook. Không backend/schema/build/deploy.
Chốt browser cuối: node scripts/verify-dashboard-compact.mjs exit0, 24/24 trường hợp API fixture ở1366×768/1440×900/360×900; không root overflow ngang và published overview bottom <= viewport desktop. Evidence docs/verification/dashboard-reference-2026-11-29/results.json, ảnh desktop/mobile. Đã xem ảnh laptop cuối. Không chứng nhận E2E backend từ fixture.

## Danh mục ngày nghỉ theo ảnh —29/11/2026
Lát cắt tiếp nối T17/plan17: CatalogPage /catalog/leave-types thêm bảng mã ID thực/tên/loại hưởng lương/hạn mức giờ năm/hạn mức tháng chưa cấu hình/áp dụng/thao tác; toolbar nút xanh Lọc/reset/quy tắc/số dư/thêm mới. Không tự đặt chính sách tháng hoặc quy đổi ngày. Phân trang client 20/50/100, đầu/trước/sau/cuối, tổng và clamp trang khi dữ liệu giảm; lọc loại+trạng thái áp dụng bằng nút, tìm tên dùng nhãn hiển thị. Poll30s khi trang active cho catalog/types/requests/balances; refresh mutation invalidate các query liên quan; số dư vẫn API approved-only hiện hữu. Không schema/API/DB thay đổi.
Files: frontend/src/pages/Catalog.tsx, catalog-table.css, Leave.tsx, frontend/src/LeaveBalanceViewer.tsx. Evidence [results](../docs/verification/leave-catalog-2026-11-29/results.json), harness scripts/verify-leave-catalog.mjs. Edge headless1440/360: pagination/filter/modal/emptysearch/polling pass, errors=[], rootOverflowfalse; ảnh đã xem. Harness API fixture, không chứng nhận luồng 2tài khoản/PG thật hay production shell. ERR017 cwd CSS/esbuild style/fonts/import trùng được sửa trước rerun. Bước tiếp: xác nhận owner–employee trên runtime thật; quy đổi giờ/ngày và hạn mức tháng cần policy được chốt.
Checks source cuối: npm run typecheck và npm run lint tại frontend exit0; prettier các tệp UI đã đổi hoàn tất. node scripts/verify-leave-catalog.mjs exit0 cả1440/360; không chạy migration/PG vì thay đổi frontend dùng contract hiện hữu.

## Chi nhánh và Gia hạn riêng —29/11/2026
Theo yêu cầu trực tiếp: bỏ link tạo trên sidebar; Branches/BranchTable bảng giống ảnh, lọc/reset/tìm không dấu/phân trang/thao tác thật, tạo giữ onboarding. SubscriptionPage route riêng owner /branches/:branchId/subscription, không sidebar item;6gói KHub dự kiến, chọn branch/chu kỳ, chặn gói thấp hơn headcount, tải dự toán. Giá tham khảo ảnh chưa user chốt, không backend billing/entitlement/payment/FABi; không thể gọi đủ tích hợp thương mại đã hoàn thành. FABi mở thông tin chưa kết nối; nâng cấp mở dự toán không gia hạn giả. Plan30 ghi phạm vi/giới hạn.
Files App/access/types BranchOption, BranchTable/branches-table.css, Subscription/subscription.css/subscription-plans, branches.py và test_branch_onboarding; không migration. npm typecheck/lint exit0, npm test6suites19passed; Ruffpass. PostgreSQL thật pytest test_branch_onboarding + test_branch_scope:7passed37.66s,2deprecationwarnings, JUnit test-results/branch-catalog-2026-11-29.xml. Assert WiFi owner true/false và employee null/noSSID.
Browser node scripts/verify-branch-subscription.mjs exit0,1440/360 APIfixture+CSS Vite thật:25rows pagination, tìm tên khôngdấu, FABi trạng thái thật,6cards/gia hạn/branchselect/capacityguard/12tháng/tải dựtoán/nohorizontaloverflow/pageErrors[]. node scripts/verify-branch-onboarding.mjs --live exit0,1440/360:1POSTcreate,WiFi persistence/stale recovery/QRdownload/entry; fixture không DBbillingE2E. Evidence docs/verification/branch-catalog-2026-11-29,đãxemảnhdesktop. ERR013 mobile locator duplicate đã sửa .mobile-menu-close/rerunpass; ERR017 lookup ghi sổ. Chưa build/deploy; bước tiếp chốt gói/giá và provider nếu cần giao dịch thật.
Lượt browser cuối sau sửa breadcrumb Gia hạn và trạng thái WiFi chưa tải: subscription harness exit0 desktop/mobile, pageErrors[]. Chưa trả phí hoặc đồng bộ bên ngoài.

## Bảo mật tài khoản từ avatar —29/11/2026
Tiếp nối T02/T11 plan26 theo ảnh người dùng. frontend AccountMenu.tsx dùng chung menu avatar owner/employee: tên/login thực, cá nhân/bảo mật/ngôn ngữ Việt/đăng xuất; App route /account/security, breadcrumb; AccountSecurity.tsx/CSS hai tab devices/password, responsive. ChangePasswordButton dùng lại PasswordChangeForm show/hide/current/new/confirm min12/max128. Không thêm chức năng bản quyền/giới thiệu giả. Backend api.py GET auth/sessions ownactive, POST sessions/{id}/revoke và revoke-all; lock account+sessions, foreign404, cookie clear nếu current/all, audit. models + migration0035 nullable user_agent/created_at; api/google/activation ghi metadata mới, lịch sử không backfill. /me thêm login optional type. Không lưu email tham chiếu ảnh.
Migration local bằng backend.app.migrate với MIGRATION_DATABASE_URL exit0 (chỉ thêm2cột; không reset DB). PG test_account_sessions:1passed19.20s, test-results/account-sessions.xml. Browser headlessEdge1440/360 pass: menu securitylink/Escape, devices/current/oldunknown, revoke1, password mismatch0POST/match1POST/showhide/sessionexpired, errors[], khôngrootOverflow. Ảnh devices/password đã xem; evidence docs/verification/account-security-2026-11-29/results.json. Đây API fixture không phải browser thật hai tài khoản. Ruff check pass; final frontend và regression request-security đang chốt. ERR017 lookup và ERR074 encoding xử lý; không giấu lỗi lượt đầu. Bước tiếp: xác nhận runtime owner/employee sau reload backend và ảnh trong app shell đầy đủ.
Chốt checks security29/11: npm run typecheck + npm run lint exit0; Ruff pass. PostgreSQL test_account_sessions + test_request_security:13passed1skipped44.90s, skip yêu cầu TEST_REDIS_URL thật (không tínhpassRedis), test-results/account-security-final.xml. Harness menu/page cuối1440/360 exit0, ảnh menu đã xem. Formatter CSS modal cuối exit0; chưa fullshell runtime browser hoặc build/deploy.

## Bỏ toàn khung cơ sở khỏi sidebar —29/11/2026
Người dùng làm rõ ảnh: xóa cả Cơ sở đang chọn/Đổi cơ sở, không chỉ link tạo. App.tsx xóa workspace-selector, query branches và imports chỉ dùng trong khung. Giữ lựa chọn/tạo/vào ở Danh mục→Chi nhánh qua BranchTable. Acceptance sidebar không có workspace-selector; onboarding/SSID/QR/vào chi nhánh vẫn hoạt động desktop/mobile. ERR018 ghi nguyên nhân hiểu thiếu và sửa đúng JSX; không backend/schema.
Xác nhận browser sau xóa khung: node scripts/verify-branch-onboarding.mjs --live exit0 ở1440/360; assert sidebar .workspace-selector count0, tạo1POST/WiFi/stale/QR/Vào từ bảng/nohorizontaloverflow/pageErrors[] pass. Typecheck đã exit0; lint đang chốt. Evidence branch-catalog-2026-11-29/ui-results.json (APIfixture).

## Bỏ thẻ quảng bá sidebar —29/11/2026
Theo ảnh người dùng: App.tsx xóa toàn sidebar-tip gồm icon, Cùng đội ngũ phát triển và mô tả; giữ Cài đặt/đăng xuất bên dưới. Kiểm tra source PowerShell xác nhận không còn nội dung hoặc JSX sidebar-tip: PASS. Thay đổi xóa markup tĩnh, không API/schema; chưa browser riêng cho sửa này.

## Menu avatar giống ảnh, bỏ đăng xuất sidebar —29/11/2026
App.tsx bỏ logout sidebar, giữ AccountMenu owner/employee và admin logout riêng. AccountMenu.tsx/account-menu.css bố cục thông tin tài khoản, các hàng icon/divider, ngôn ngữ Việt, nhóm theo ảnh, đỏ logout cuối. Owner Đổi công ty/chi nhánh→catalog/branches; cookie modal giải thích phiên bắt buộc, tải PWA prompt hoặc hướng dẫn thật/badgeWeb. Nhận thưởng/lịch sử mua bản quyền/lịch sử thao tác disabled+Chưa hỗ trợ vì khôngservice, không bịa dữliệu. Khôngchép PIIảnh hoặcversioniPOS, không backend/schema thayđổi. Plan26 cậpnhật.
Browser node scripts/verify-account-security.mjs:1440/360 pass menu/securitylink/Escape/revoke/mismatch/password, pageErrors[], ảnhmenu360đãxem; APIfixture không chứngnhậnlogout backendE2E. Harness bổsung assertiondisabled và đangrerun. Typecheck exit0; lintđangchốt. Tiếp: triểnkhai cácservice lịch sử/giới thiệu khi cóphạmvi riêng, khônggọi disabled là tínhnăng hoànthành.
Chốt avatar: typecheck/lint exit0; browser rerun gồm unsupported disabled assertions exit0 cả1440/360. Sidebar không còn LogoutControl, logout chỉ ở avatar (admin console giữ riêng). Evidence account-security-2026-11-29/results.json và ảnhmenu.

## Sidebar icon và hover flyout —29/11/2026
Theo ảnh: App.tsx bỏ nav-label dưới logo, toggle desktop thu/mở, collapsed80px/contentoffset80/BrandMark36; SidebarGroup hover/focus mở tên nhóm/linkcon bằng fixedflyout khôngbịscrollclip, clickgiữroutepermission. sidebar-layout.css nhập saupalette cũ: scrollbarthin4px, bỏnềncam hover/active, chỉselected chữcam; mobilegiữdrawer. Khôngbackend/schema. npmtypecheck/lint lượtđầuexit0.
Browser node scripts/verify-sidebar-layout.mjs exit0 desktop1440/mobile360, APIfixtureViteCSS: labelremoved/collapse80/logo/flyoutvisible/clickURL/toggletwoways và regressionfilter/subscription/noerrors. Đãxemảnhcollapsed-flyout; evidence docs/verification/sidebar-layout-2026-11-29. ERR013 testexpand sauemployeesfixturetimeout ghi sổ; sửa thứtự toggletrướcnavigation,rérunpass; khôngforceclick/sửaappnéfixture. Sửacuối ariaexpanded và màutênnhóm chưaactive neutral; finalcheckđangchốt. Khôngbuild/deploy.
Chốt sidebar: sửa patcharia nhầm Notification (ERR020) trả đúng open, ariaexpandedflyout chỉtrongSidebarGroup. npm typecheck/lint cuối exit0; sidebarbrowser rerun cuối1440/360exit0/errors[]. Evidence sidebar-layout-2026-11-29. Không tính lượt lỗi TS2304/browserheadingtimeout là pass.

## Header gọn theo ảnh —29/11/2026
Yêu cầu trực tiếp: headerdesktop62px/mobile56, nềnnavy#2a3042 táchbodysáng, bỏbreadcrumb Khônggianlàmviệc/chỉtêntrang. HeaderTools tìmchứcnăng lọctênkhôngdấu qua modal, Ctrl/MetaK, routeAllowed; hướngdẫn4bước/mởchinhánhowner, hỗtrợ/messagemodal trạngtháichưaonline, chuông/avatargiữ thật. Khônggiả huyhiệu1/4 hoặcnotificationcount. Bộchọntuần giữdesktop và mobileiconselectkhi cótuần, khôngbỏlọcnghiệpvụ. Khôngbackend/schema.
Files App/main/HeaderTools/header-layout.css; plan07 ghi acceptance. npmtypecheck/lint lượtđầuexit0, finalcheckđangchốt. Browser verify-header-layout.mjs cuối exit0 ở1440/360:height62/56/searchbao mat/setup/support/sidebarflyout/regressionbranchsubscription/nooverflow/errors[]. APIfixtureViteCSS khôngDBE2E. Đãxemảnhheader1440; evidence docs/verification/header-layout-2026-11-29. ERR018 mobiletrigger thiếuaccessiblelabel đãthêm aria-label/rerun; ERR013fixture employees wrongshape đãsửa DTO,rérunpass. Khôngbuild/deploy.

## Form tìm chức năng và chữ sidebar theo ảnh —29/11/2026
Tiếp yêu cầu formsearch: FunctionSearch.tsx/CSS modal750px, ônhậpicon/close top, listicon xanh/tên/nhóm, selectedneutral, scrollvùngkếtquả/footer↑↓EnterEsc. CtrlK mở, lọckhôngdấu/tênnhóm,↑↓chọn/scroll,Enterroute,Escapeđóng; links lọcrouteAllowed, thêm cácroutepayroll hiệnhữu. ModalRadix giữtrapfocus/returnfocus. KhôngAPI/schema.
Yêu cầu tiếp sidebarfont: sidebar-layout.css fontstack SF Pro Display,-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif; mụccha15px/line1.5/weight400, mụccon14px/line1.5/padding6.4/17.6, màu thường#545a6d; selectedcam giữ. KhôngtảifontSFkhôngcóbảnquyền; fallbackOSnếukhôngcài.
Browser verify-function-search.mjs exit0 desktop1440/mobile360 APIfixture/ViteCSS:computedfont15/14, searchluong/arrowindex1/screenshot,chi nhanhEnterroute,CtrlK/Esc,sidebar/regression/nooverflow/errors[]. Evidence docs/verification/function-search-2026-11-29. Headerharness cuối pass sau ERR013 tênbutton cósubtitle→aria-labeltênchính; khônggiấu lỗi lượt đầu. Typecheck/lint trước pass, finalđangchốt. Khôngbuild/deploy.
Chốt tìmkiếm/font: typecheck/lint exit0; browser function-search rerun sau CSSspecificity trắng/selected riêng exit0 cả1440/360. Đãxemảnhsearchdesktop; SFfontfallback theo máy, khôngclaim exactfontbinary.

## Yêu cầu duyệt: danh mục, bảng và thông báo —29/11/2026
App/Approvals/approval-categories/types/CSS đổi dropdowncards→danhmụctrái+bảngphải theoảnh, lọcnhânviên/reset/phântrang10/20/50; summary15s/focus riêngbranch; sidebar+nhómchấmđỏ, notificationgroupdeeplink/approvalcategory. Backend approvals.py category/q/page_size/category_counts giữ scope/quyền/khôngtựduyệt/actionableworkflow/domainmutationversion. Khôngschema/migration. Runtimeuvicorn hiệncó --reload nên khôngrestart/DBmutation runtime từtask.
Các luồngthật: nghỉ/đổica/công/hồsơ/task. Danhmụcmớiảnh chưaendpointform (đimuộn/vềsớm/làmthay/xoayca/rangoài/nhânviênmới/thiếtbị/ứnglương/WiFi/đổilương/chứcvụ) hiểnthịchưacóluồng,khôngclaimdone; câu hỏi policy async đangchờuser. Plan34 ghigiớihạn/bướctiếp; khôngtựđổigiờcônghaylương.
Ruffformat/checkpass; PG test_approvals2passed7.57s,2deprecationwarnings, test-results/approvals-inbox-2026-11-29.xml; đãbổsung categorycounts/q/filterescaped/page_sizevalidation, giữscope/recipientstate/decisions/ownpending/paginationtests. Browser verify-approvals-inbox.mjs exit0 APIfixtureCSSVite 1440/360:sidebar/groupdots/notification→category/queryfilter/reset/approve1POST/countupdate/errors[]/nohorizontaloverflow. Evidence docs/verification/approvals-inbox-2026-11-29; desktopảnhđãxem. Typecheck/lint lượtđầupass; final đangchốt saueffectreset/CSS. ERR017 wildcardlookup đãghi; khôngbuild/deploy/fullDBE2E/providerclaim.
Chốt approvals29/11: npm typecheck/lint cuối exit0; browser rerun sau CSSpagination/bellred/blueborder exit0 cả1440/360. Đãxácnhậnkhôngschema. Bước tiếp cần chốtluồng mới đểtriểnkhaicho các mục chưaendpoint, khôngđánh dấu yêu cầu toànảnh hoànthành.

## Khoảng cách menu và ẩn scrollbar trái —29/11/2026
Theo ảnh: sidebar-layout.css mụccha14px(thay15), row48px/padding12/gap12/marginblock2; child14giữ. Trang cóapproval-inbox ẩn scrollbar sidebarchính bằng scrollbar-width:none/WebKitdisplaynone,giữoverflowauto đểcuộnchuột/keyboard. Categories14px/line22/padding14/minheight50, mobile14không13; bênphải giữscrollbarthin. Khôngẩncuộntoànapp/khôngDBAPIđổi.
Browser verify-approvals-inbox.mjs exit0 1440/360:computedfont14/scrollbarWidthnone và fullregression thôngbáo/filter/reset/duyệt/errors[]/nohorizontaloverflow. ERR043 mobileoverride13đãsửa14. ERR039 filterraceeffectresetmuộn đãsửa resetsearch/filter ởselectCategory đồngbộ,effectchỉpage/decision,rérunpass. Typecheck/lint đangchốt. Khôngbuild/deploy.

## Menu yêu cầu sát sidebar —29/11/2026
Theo ảnhmới làmrõ khoảngtrốnggiữamenu: approvals-inbox.css desktopmain scoped bỏpadding/margin/maxwidth, menucategories liềncạnhsidebarvàngaydướiheader, bỏcardborder/radius/headerlặp, gap0 giữa2vùng; contentpadding12, menucột230px/row46px/chữ14. Heightviewport-header62/categorystay-scroll, contentcuộnriêng, footertrangẩnchỉởapprovaldesktop. Mobilegiữstack khôngép2cột. Khôngbackend/schema.
Browser verify-approvals-inbox.mjs exit0 ở1440/360: đocạnhcategory.left=sidebar.right vàcategory.top=header.bottom sai số≤1px; regressionnotification/filter/reset/approve1POST/fonts14/scrollbarleftnone/nooverflow/errors[]. Đãxemảnhdesktopmới. ERR043 selector :has(>approval) banđầukhôngkhớp vìroute-scene wrapper gây36pxpadding; sửa descendant :has(.approval-inbox), đo pass. CSSonly không cầnPG/typecheckmới, khôngbuild/deploy.

## Khoảng cách Danh mục–Cài đặt —29/11/2026
sidebar-layout.css override sidebar-bottom margin-top:auto/padding-top24 thành0/0 để Cài đặt nối ngay sau menu, giữ row48px và margin2px giống mục khác. CSSonly không API/schema. Đã đọc cascade styles.css trước sửa; chưa browser riêng cho thay đổi nhỏ này.
-29/11 lệnh khởi động ngắn: thêm dev.ps1 root gọi start-db hiện hữu, mở terminal Backend/Frontend/Worker, bỏ qua port đã dùng và worker cùng venv. PowerShell parser pass; chưa chạy launcher/startup E2E. Policy chặn command ban đầu có ExecutionPolicy Bypass; phiên bản cuối không đổi policy. Không reset DB hoặc cấu hình ngoài workspace.
-29/11 launcher CMD: thêm dev.cmd cho người dùng gõ dev từ D:\KLTN trong cmd; ưu tiên pwsh nếu có, fallback powershell, đường dẫn script quoted, giữ errorlevel và pause khi lỗi. ERR017 shell mismatch theo screenshot; chưa xác nhận startup full từ terminal người dùng.

## Bỏ Tất cả yêu cầu —29/11/2026
Approvals.tsx xóa entryTấtcảyêucầu; routekhôngcategory hoặclegacyall mặcđịnh chọn loại cóluồngduyệt đầu tiên trong phạmvi quyền, khônghiểnthịlistgộpkhôngcómụcđangchọn. Chỉfrontend/khôngAPI/schema. Formatterpass; checks đangchốt.

## Thanh lọc yêu cầu theo số đo ảnh —29/11/2026
Approvals.tsx/CSS: thanhwidthfitcontent/nền#f2f2f4/padding6/minheight48/gap8/font15 stackSF/OS; branch200px/status150/search200/inputheight36. Chưa duyệt làoptionduynhất vìAPIpendingonly, khôngthêmstatusgiả; branchcurrentonlygiữobjectscope. Nút… mởngàygửitừ/đến, Lọc ápdụng, badge1 chỉrangeđãáp; resetxóađủfields/ngày vàtảilại. Bộlọcthời gian backend date_from/date_to dateHCM→interval[start00,nextday00), ngàyđảochặn422, querylọctrướccount/pagination; summarycounts khônglọctheo ngàyđểkhôngmấtpendingnotification. Khôngschema/migration, khôngduyệthàngloạtcheckboxgiả.
Typecheck/lint exit0; Ruffformat/checkpass. Browser verify-approvals-filter.mjs1440/360exit0:advanceddateparams/badge1/inputheight36 +notification/filterreset/decision/errors[]/nooverflow; fixtureViteCSS khôngDBE2E. Evidence docs/verification/approvals-filter-2026-11-29,đãxemdesktopảnh. PGtestsđangchốtmới bổsungboundary16:59Z/17:00Z ứngHCM/ngàyđảo422; output test-results/approvals-filter-2026-11-29.xml. Khôngbuild/deploy.
Chốt filter29/11: PostgreSQL test_approvals3passed24.55s, boundaryHCM16:59/17:00 vàngàyđảo422pass. CSSnútreset thêm specificity buttonđểgiữnềnxám thaysecondarytrắng. Không đổiAPIquyền.

## Nhân viên: bảng, form và Excel —29/11/2026
Theo yêu cầu mới/plan40: owner dùng EmployeeDirectory bảng8cột/filterdept/status/type/pagination/export/menu chínhthức/thửviệc/Excel; invitation/delegate cơbản giữ quyền. Formowner2cột/fullprofile, autoNV dướilock, danhmụctạo inline, contact/address/bank/CCCD/ảnhprivate/trial/salary/giờ. Form footeroptional trong components chỉkíchhoạtcho formnày. Excel2bước/filedragdrop/template2sheet/rowerrors/showfields/commit; create/upsert theo code đúngbranch, serverreparse/digest/lock/atomic. Nguồn DDownloads giữnguyên, chỉđọc16/21headers; khôngcommit hàngdemo vàoDBthật.
Migration0036 JSONB additive đãchạy backend.app.migrate bằng migrationURLprocessonly/khônginsecret exit0. /employee-records owner-only; listchung chỉcontact/branch/dept, nofullprofile. PARTTIMEgiờ/FULLTIMEtháng theo userreply; WageRate>0 initialjoin/cùngratekhôngdup/cùngngàykhácchặn/kỳchốtchặn/0khôngrate; KPIlưu khôngtựthưởng. ADR023 cho noaccountinitialrate, giữguardchốt/trả. Ảnh300KB sanitizeJPEG ownerprivate; XLSX600KB/1000rows/zip25MB,formula/external/macroDTDreject. Autohoànthànhtrial true báolỗichưahỗtrợ.
TestsPG đầu2failed2passed do owned_employee chặnmớinoaccount ERR077; sửa ownerinitialrate,khôngnớichốttrả. Rerun4passed10.08s. Hồi quy records+employee_directory+branch_scope+payroll:13passed34.46s/2deprecationwarnings, test-results/employee-records-final.xml. Thêmtrial/closedpayroll/bankpreservation:5passed12.93s, employee-records-extra.xml. Ruffpass; typecheck/lint pass trước sửa nhãnpreview/CSScuối. Browser verify-employee-directory.mjs exit0 cả1440/360 APIfixtureViteCSS:formcreate1POST/phone0/PARTTIME25000/listrefresh/exportdownload/import2steps1POSTsuccess/errors[]/nooverflow. Đãxemảnhlist/form/importdesktopmobile; evidence docs/verification/employee-directory-2026-11-29. Chưa liveuserDBimportE2E: khôngtựnhậppersonalfile, chưabuild/deploy.
ERR074 stdoutUTF8 resolved; ERR020anchorđãđọclại; ERR043modalmax700/portalpalette đãoverridescoped,không!important. ERR077 resolved thêmrateownerprofilechưaaccount nhưngkhôngphátsinhcông/payroll/payment. Tiếptheo finalchecks, người dùngchọnfileđúngbranch/xemerrorsdanhmục rồi confirm.
Chốt employee29/11: npmtypecheck/lint exit0; vitest6suites19passed842ms. Ruff toànfileaffectedpass; browserdirectory reruncuối1440/360exit0. PG13regressionpassed+5recordextraPassed là hai lượt riêng, khôngcộngthành18testduynhất (4recordtrùng). Đãxemảnhform/importcuối. Migration0036đãápdụnglocal; khôngnhập dữliệufileuser vàoDBvận hành.
-29/11 theo yêu cầu kiểm tra/sync database pgAdmin: kết nối migration khub_owner và runtime khub_app vào khub thành công; trước chạy đã0036/85bảng. backend.app.migrate exit0, cập nhật grants runtime; xác nhận cuối tại docs/verification/database-sync-2026-11-29.json. Không import SQLdump/seed/reset hoặc ghi dữ liệu mẫu; database hiện hữu giữ nguyên. Đây kiểm chứng kết nối/schema/read, không toàn nghiệp vụE2E.

## File mẫu10nhânviên —29/11/2026
Tạo output/xlsx/sample-employees/KHub-10-nhan-vien-mau.xlsx bằng bundledartifacttool,10MAU001–010/5FULLTIME5PARTTIME, đúngbranch KHubCoffeeNguyễnHuệ/dept/catalog hiệnhữu, contactgiả email.test, lươngtheođơnvịđãchốt. ĐọcDBreadonly và gọi preparekhôngcommit đểxácnhận10/10valid/giữphone0; DB7trướcsau7. validation.json chứngminh, khôngnhậpfilevàoDBthayuser. NgàyExcelserial typednumber/formatddmmyyyy tươngthíchreader; filemẫusourcegiữnguyên.

## Bước2 kiểmtraExcel theoảnh —29/11/2026
EmployeeImport/CSS: noticecam đúngtrạngtháichưasendemail, tabHợplệ/Khônghợplệcócountthật, tablemã/email/tên/details và errorlýdo. NútQuaylại/Thêmnhânviên, khóa khierror/busy, giữcommitatomic. Backendpreview thêmemailraw cho dònginvalid. Khôngschema. Browser1440/360exit0 qua previewtabs/count/empty vàcommit1POST,noerrors. Evidence employee-directory-2026-11-29/review*.png đãxemdesktop. Ruffpass; PG vàtypecheck/lintđangchốt.

## Dropdown đồng bộ và Mời nhân viên thủ công/Excel —29/11/2026
Dropdowns.css importmain: select/picker appearancebase-select dưới@supports, radiusinherit, padding5/optionradius5,shadow/selectedblue/fade140/reducedmotionnone; Thêmmới/avatar/flyout rowsbo5. Edge158 hỗ trợ base-select đãđo9pxtrigger=9pxpicker/modalSelect/Esc/keyboard/1440/360pass (verify-dropdowns.mjs). Browserkhônghỗtrợ giữnativefallback,khôngđổiformstateevents. NguồnChrome chínhthức base-select đãđốichiếu. ModalEscape guardselect:open đểđóngpicker trướcform (ERR018),rerunpass. KhôngDBschema.
Yêucầutiếp: owneremployees/invitations dùngdirectoryhas_account=false/purposeemployees.invite/active=true; Thêmmới→Thêmthủcông/ThêmtừExcel. EmployeeInvitationForm fullname/email/phone/joinbranch/dept/position/type/hourmonth/salary/level/KPI/trialswitch/inlinecreatedeptlevel/footerconfirm; genderChưacungcấp khôngtựsuy. POST employee-records/invitation owner-only createsprofile+rate+7dayinvite cùngtransaction, rejectprecreatedaccount. Excelcreate_invitations flag previeweligibility/commitatomic/revalidatedigest, tạo/cậpnhậtnoaccount rồireissue/revokeold. Resulttokenschỉtrả1lần, DBhash/khôngsecretlog. UIcopyriêng/expiry/register-employee,khôngfakeemail vìchưaSMTP. Cấplạimãtronglist. Delegatetrangcũ giữpermissionskhôngmởsalary.
PGrecords+directory9passed24.34s/2deprecationwarnings, test-results/employee-invitations-2026-11-29.xml. Tests tokenhash/noautoaccount/employee403/import2invitations/revokeold/replay409 vàrate/atomic/concurrency. Ruffpass/typechecklintpass trướcCSSswitchcuối. Browser verify-employee-invitations.mjs1440/360exit0/create1/import1/errors[]/nooverflow,APIfixtureViteCSS,codefixtureonly. Đãxemformdesktop1000px/footer; evidence employee-invitations-2026-11-29. ERR017fixtureifnogroup/ERR013nestedstatus sửa rồirerunpass.
Khôngschema/migration,khôngliveDBmẫuimport/sendemail. Finalchecksđangchốt; usertạo/mờiUI,nhânviên dùngcodeđăngký;khôngclaimprovider/account đãkíchhoạt.
Chốt dropdown+invitation29/11: npmtypecheck/lint exit0; vitest6suites19passed647ms. Ruffaffectedpass; browserdropdown vàinvitationcuối1440/360exit0/noerrors. PG9passed24.34s là evidencebackend thực. FormtrialtoggleCSScuốiverified trongbrowser. Không emailsent/liveuserDBimport hoặcbuild/deploy.

## Email nhân viên —29/11/2026
Migration0037 employee_emails đã áp dụng local; tạo hồ sơ/import và email outbox cùng transaction. Worker TLS SMTP, mã mời 7 ngày dùng một lần, payload Fernet, retry3, cleanup mã hết hạn/thu hồi/tiêu thụ, quyền kiểm tra lại. UI phân biệt queued/blocked/sent/failed, không báo đã gửi khi thiếu cấu hình. Sender lưu local .env, SMTP_PASSWORD chưa có; chưa gửi thư thật. ADR024 và docs/operations/KHUB-EMAIL.md mô tả vận hành/at-least-once.
PG records+directory+mail12passed52.70s; sau sửa cleanup/audit chạy lại mail3passed15.04s, test-results/employee-email-final.xml (2deprecationwarnings). Ruff/typecheck/lint pass. Browser verify-employee-email.mjs1440/360exit0 fixtureAPI/ViteCSS, create1/import1/errors[]/nooverflow; đã xem email-status-1440.png trong docs/verification/employee-email-2026-11-29. Không claim SMTP thật/inbox delivery. Tiếp theo điền app password local rồi restart API+worker; không gửi sample ra ngoài.

## Bộ lọc nhân viên mở rộng và sidebar —29/11/2026
Theo ảnh mới: nút ba chấm badge6 mở inline2hàng3cột dưới3trường chính, không popover che bảng. Sáu trường active/position/level/work_form/employment_status/birth_date, Lọc áp dụng đồng thời, reset về mặc định. Ngày sinh match đủ ngày/tháng/năm hồ sơ; không suy ngày chưa khai báo. API bổ sung position_id/level_id kiểm đúng kind+branch, work_form Literal/birth_date typeddate; tất cả where trước count/pagination và giữ employee_condition. Khôngschema/migration. Sidebar active fontweight400 toànmenu/children, childnowrap/paddingleft24 để Danhsáchnhânviên1dòng.
PG test_employee_directory4passed27.89s/2deprecationwarnings, test-results/employee-advanced-filter.xml; kiểm giao filters/countbeforepagination/dateinvalid/kindwrong/foreigncatalog404/employee403. Ruffpass. Browser verify-employee-advanced-filter.mjs exit0 tại1440/900/360, APIquery đủfields/reset/6controls/sidebarweight400nowrapkhôngclip/nooverflow/errors[]; fixtureAPI+CSSthật, không liveDBUI. Đãxem expanded1440.png, evidence docs/verification/employee-advanced-filter-2026-11-29. ERR013 reset dùngcache, sửa assertform; ERR017 unusedField xóaimport, finaltypechecklintđangchốt. Khôngdeploy/gửiemailthật.
Chốt advanced-filter29/11: npm run typecheck và npm run lint cuối exit0; Ruffcheckpass. ERR013 browser rerunpass; ERR017 unusedimport đã sửa, finalcheckpass. Không thay DB ngoài fixture tests, không gửi email thật. Gmail sender đã lưu local; chờ app password trong .env để bật gửi.
29/11 header setup theo yêu cầu trực tiếp: HeaderTools.tsx/header-layout.css thêm4 nhiệm vụ đọc/xác nhận, badge0–4/4, localStorage theo user+branch; đủ4 thay Bảng giá gradient tới /branches/:id/subscription. Hướng dẫn chữ thay video chưa có. Browser fixture desktop1440 pass hoàn thành/persist reload/navigation (scripts/verify-setup-progress.mjs); mobile chưa nghiệm thu vì CSS hiện hữu ẩn header utilities <=700px, ERR013. npm run lint exit0; npm run typecheck fail TS6133 Field unused EmployeeDirectory.tsx:19 ngoài phạm vi, ERR017. Prettier pass. Không API/DB đổi. Tiếp: xử lý lỗi typecheck độc lập và chốt thiết kế tiện ích mobile nếu cần.
## Lịch làm việc ba chế độ —30/11/2026
Theo yêu cầu ảnh29/11: ScheduleViews/ScheduleWeekPicker/schedule-week/schedule-views.css thay board cũ bằng lịch theo ca, nhân viên và Timeline24giờ; toast gócphải khiđổi, lọc bộphận/tên khôngdấu, chọn cơsở owner, weekpicker tôcảhàng/tháng/năm chỉ chọn tuầnđãtạo. Workspace cungcấp periods/selectPeriod đồngbộ header. Remount ScheduleContent theo branch/period/mode để khônggiữ selection/preview/validation cũ khiđổituần. Tái dùng choose và API phâncông/validate/publish hiệnhữu, khôngđổi backend/schema/rule.
Tổngquan toàn tuần dùng assignment hiện tại (draft ưu tiên), giờ cộng từngnhânviên và clip giao intervaltuần; caquađêm hiệntừngngày nhưng countkhôngđôi. Quỹlương/lương/tăngca chưa cónguồn hiểnthị chưa cấuhình/chưa dữliệu/chưa phânloại, không coi giờlịch là côngthực.
Kiểm chứng: npm run typecheck và npm run lint exit0; prettier cácfileảnhhưởngpass. node scripts/verify-schedule-views.mjs exit0 cả1440/360: 3views/filter/overnightsplit/weekboundary5h/overview/weekpicker/detailphâncông/khôngoverflow/pageErrors[]/khôngPOSTnghiệpvụ. FixtureAPI dùngViteCSSthật, khôngDB/backendE2E hoặcchứngnhận publishmutation. Đãxem ảnh timeline1440/weekpicker1440/shifts360/overview360. Evidence [results](../docs/verification/schedule-views-2026-11-29/results.json). ERR017 FastRefresh táchutility; ERR013 nhãnngày dd/MM đãsửa vàrerunpass. Khôngbuild/deploy. Tiếp: nghiệmthu dữliệuthật và workflow mutation nếu cần, không suy fixture thành DBpass.

## Hợp đồng theo ảnh và Excel —30/11/2026
Plan41: ContractDirectory owner bốnthẻ/nhânviênchưacóhợpđồng/filterserver/menuimportexport; ContractForm cá nhân loại4/mẫu/date/tháng/codeauto/xemtrước/lưu/in/dirtyconfirm. Giữ ContractsPage scopedemployee lịch sử/phát hành/phụlục/PDFDOCX/tệp; employee route cũ giữ quyền riêng. Import9header đúngnguồn, previewerrors+atomicdigestbranchlock; mãNV/email/tên/mẫuactive kiểm lại; không tựtạo điều khoản. Trạngtháiký khai báo không chữkýsố. DBdatesUTC[start,end) với ngàyhếthạnUIinclusive. Migration0038 đãápdụnglocal khôngresetDB. File nguồn không đổi; lưu private ContractImportTemplate cho cơ sở active duy nhất, bytes/SHA256khớp; khôngGit/publicassets/khôngimporthợpđồngnguồn.
PG12passed90.47s records+contracts+employee_records, test-results/contract-directory-final.xml; test đầu1failed5passed do assertionsochuỗiUTCoffset thayawareinstant (ERR010), sửa test rerunpass. Browser verify-contract-directory1440/360 exit0 fixtureAPI/ViteCSS: form1POST/calcdate/preview/printmock/import1POST/downloadbytesexactsource/export/dirtydialog/filterquery/errors[]/nooverflow. Đãxemảnhform/listdesktop, evidence docs/verification/contract-directory-2026-11-29. Typecheck/lintpass trước sửa cuốinameclick/hiddenaddbutton; finalchecksđangchốt. Ruffpass. Khônggửiemail/deploy/tựnhậpPIIfile vào hợp đồng.
ERR074 stdoutcp1252 đọcXLSX sửaUTF8; ERR017 rg wildcard Windows sửa -g. Tiếptheo kiểmcuối và tài liệu giới hạn: sheetMẫuhợpđồng chỉ tên/loại, cần nội dungmẫu doowner nhập trước import.
Chốt contract30/11: npm run typecheck/lint cuối exit0; Ruffpass. PG contract_records sau thayexporttype/datebound3passed27.41s, test-results/contract-records-last.xml; regression12passed90.47s trước thay nhỏ. Browser finalrerun1440/360exit0/downloadsourcebytesequal/formpreviewprintmock/import1POST/dirtyconfirm/filterquery/nooverflow/errors[]. Đãxemảnhmobileimport vàdesktopform/list. SourceprivateDB xácnhậnkhớpfile10KB, không cóhợpđồngmẫutựnhập. Hướngdẫn docs/operations/CONTRACT-EXCEL.md. Khôngbuild/deploy/sendemail, chưatestprintdialogthật hoặcuserfilecommitliveDB. ERR010 resolvedawaretimeassert; ERR074 resolvedUTF8. Phạmvi triển khai hoàn thành, người dùngcần tạo nội dungmẫu và sửa các hàngfile khớphồ sơ trướcupload.

## Bảng công tuần và đăng ký —30/11/2026
Plan42: attendance_calendar projection7ngày/querytrướcpaging/ownscope personal/ownerbranch; splitHCMApprovedWork, pendingkhôngcộng. Owner bổsung targethoặcpersonalown cùnghelperexisting cóclosedpayroll/overlap/futureguards, photoprivatesanitize/flagsforgetkhôngtựphạt. UIWeeklyPicker/detail-summary/filter/export/legend/+form/userdayweekkey/overnight/dirtyconfirm, legacyreviewhistory giữduyệtđộclập. /schedule/review ownerRegistrationReview7ngày/settingswindowHCM/showcountnames/advanceweeks/receipt1lần; khóa đổiregistration sau receipt. AutoReviewworker60s snapshots đăngký, khônpublish. EmployeeCondition trướcprivacy nhưcũ; owner-only config/review/export; personalread+add chỉown. Migration0039 đãápdụnglocal trước thay0040/0041 ngoàitask; khôngresetDB. docs/operations/WEEKLY-OPERATIONS.md nêugiớihạn/chỉtuần/khôngfakeontime.
LượtPGđầu6passed39.65s; sau personal-scope final6setuperrorsUndefinedTablepayroll_access do ngoài task model0041đangviết (ERR006), chưaclaim pass, đangrerun saupytestkháckếtthúc. Rufffinalpass. Browserverifyweekly1440/360fixtureAPI/ViteCSSexit0/addition1/targetdayweek/toggle0h/policy1/review1disabled/dirty/errors[]/nooverflow. Đãxemcalendar/policydesktop; evidence docs/verification/weekly-operations-2026-11-30. TypecheckđầubịTasks missingfiles/unused ngoài phạmvi, filesđãxuấthiện/rerunđangchốt. Khôngsửađètaskkhác. Khôngdeploy/khônggửithư/thêmcôngmẫuvàoDBlive.

## Payroll gửi phiếu và fit chữ bộ lọc —30/11/2026
Theo ảnh người dùng/plan38: PayrollAccess servergate free/expired cho preview/generate; popup có chi nhánh/góihiệntại/Đểsau/linkgói. Sáu thao tác thật gửi/thanh toán/hủygửi/hủychứngtừ/XLSX/hiểnthị. Gửi toàn phiếu chốt tháng chi nhánh, idempotent theo active delivery+branchlock; notificationown, deadlineHCMaware/remind0off/worker60s-once. EmployeeNotifications thẻsốtiền/công/hạn/note/confirmown, APIforeign404/deadline409/cancel409; confirmedkhôngnghĩalànhậntiền. Chủthấytrạngtháigửi trongbảng. Hủygửi giữlýdo/thờigiancũ/audit; PaymentReversalappendonly khôngsửaledgergốc, guardPGkhóapayroll/unique, đối soátpaid/còntrả/company/hrreports loạichứngtừhủy. Exceltoàntháng inlineOOXML, khôngformula.
Theo phản hồi tiếp: dropdownfont14px/lineheight1.4/nowrap, giữnguyênnativekeyboard/picker; payrollinput14, mobilechi nhánhtrọnhàngđểkhôngchènchữ/titlefull. KhôngđổiquyềntừCSS.
Migration0041/0042 đãápdụnglocal, grantscoped3bảng, khôngsửacredential/khôngtựkíchhoạtgói; workerlocalđãrestartloadnhắc, errorlogrỗng. Databasekiểmthửriêngkhub_payroll_delivery_test tránhpytesttuầnđangchạy. PG13passed44.46s (delivery/payroll/finance); targetedcuốisauDTO5passed16.84s, JUnittest-results/payroll-delivery*.xml. Ruffexit0; frontendtypecheck/lintcuốiexit0. Browserverify-payroll-delivery.mjs1440/360exit0sauchỉnhfitfont/mobile, computed14pxnowrap/menu6/send1POST/UTC/confirm/nooverflow/pageErrors[]. Đãxemảnhdesktopfilter/send,mobileupgrade/filter. Evidence docs/verification/payroll-delivery-2026-11-30/README.md + results.json; hướngdẫn docs/operations/PAYROLL-DELIVERY.md. ERR010 concurrentfixture/ERR017 iconversion đãresolvedvàghi playbook.
Giớihạn: browserAPIfixture, khônggửiphiếutàichínhmẫu/chuyểntiềnthật; billingvẫnbảngdựtoánchưaprovider/kíchhoạttựđộng. Khôngbuilddist/deploy. Tiếptheo UATvớiphiếuthậtdongườidùngchọn/cấpgóiquavậnhànhkhiđãxácminh; khôngcoilàhoànthànhtoànHRM.

## Thống nhất typography bảng —30/11/2026
Theo ảnh người dùng: table-typography.css dùng BeVietnamPro, cell/header/name/button14px lineheight1.5; header/name600, data400, secondarysmall/badge/tag12px. Sharedapp-shell/modalportal/admin, importmain sau styles; giữlayout/màu/quyền, khôngđổiAPI/DB. Nguyênnhân tênnhỏ: globaltdstrong12px trongstyles.css so cell14px, headergốc10px và từngmoduleoverridekhácnhau. Browser verify-table-typography.mjs exit0 với8lượt employees/payroll/branches/catalogpositions×1440/360, computedfont/sizeđúng/mainnowrap khôngtrànroot/errors[]. Đãxemảnhemployeesdesktop. Evidence docs/verification/table-typography-2026-11-30/results.json. Typecheckcuốiđangchốt, CSSonly+import. Khôngclaimbrowsermọimodule/admin/portals, sharedrulesápdụngchung; khôngbuild/deploy.
Typography30/11 chốt: npm run typecheck exit0. Browser8lượt exit0, ảnhemployeesdesktopđãxem; khôngbackend/schema đổi.

## Danh sách công việc ba dạng —30/11/2026
Tasks/TaskDirectory/TaskCreate/task-types/tasks-directory.css triển khai bảng/danh sách/cột bốnnhóm, filterdate/name/status/priority/employee, quickassign Việclẻ và Checklist. Form1000px footer cốđịnh, checklist1–30mục thêm/xóa, dueHCM23:59default, priority/photo/notify gửi thật. Backend/models/migration0040 đãápdụnglocal (xácnhận3cột), submit chặnthiếuảnh/ảnhhếthạn, approve notifycreator khi bật; giữscope/version/independentapproval. Cộtphạt—, mô tảtextthuần khôngrichtext; chưa hỗtrợ giao đa cơsở/nhóm hoặc mẫuchecklist.
PostgreSQL riêng khub_tasks_test8passed62.872s/0failure0error, test-results/task-directory-isolated.xml: filters/count/page31/privacy, requiredphotoexpiry, notificationtoggle, lifecycle/version và taskrulesregression. LượtDBtestchung lỗi setup do concurrentfixtures, không tínhpass; ERR004/ERR010 đãghi. npm typecheck/lint cuối exit0; Ruffaffectedpass. Browser scripts/verify-task-directory.mjs cuối1440/360exit0:3view/filter/detail/2POSTđúngpayload/mỗi form1POST/errors[]/nooverflow; fixtureAPI khônggiao việc thật. Đãxem formdesktop/mobile vàcolumn ảnh, evidence docs/verification/task-directory-2026-11-30/results.json. ERR043 width/footer/toggle đãsửa/rerunpass. Khôngbuild/deploy hoặcgửithôngbáongoài. Kếtquả PG từ JUnitđãđọc vì sessionpollIDhếthạn, không đoánexit từID.

## Căn nút Nâng cấp các gói —30/11/2026
Subscription.tsx/subscription.css: cards CSSsubgrid5hàng, wrappernotices để heading/capacity/price/button/notice thẳnghàng kểcảtextxuốngdòng. ERR043: margin-topauto nguyênnhânkhởiđầu; margin0chỉđạt1440,900vẫnlệch vìwrap, thay bằngsubgrid. node scripts/verify-subscription-alignment.mjs exit0 ở1440/900/360 với17nhânviên: nútcùnghànglệch≤1px, KH20enabled/KH10disabled đúngcapacity. Khôngđổigiá/API/thanh toán. Prettierpass.
30/11 header: theo ảnh người dùng, xóa hẳn period-select/ô tuần khỏi cả header quản lý và nhân viên trong App.tsx. Giữ period context/selectPeriod cho lịch từng trang. Không CSSẩn/khôngđổiAPI hoặc dữliệu. Typecheck đang xácnhận.
Header30/11 chốt: npm --prefix frontend run typecheck exit0. Đã bỏ cả hai khối selector tuần; chưa browser lại.
30/11 sidebar spacing theo yêu cầu: sidebar-layout.css mụcchính/navgroup/bottom height=minheight43px borderbox, padding10px12, marginblock0 thay48px+margin2; collapsed43px cùngquytắc. Menucon giữcompact34px. node scripts/verify-sidebar-spacing.mjs exit0 desktop1440/mobile360 vàcollapsed: mọi hàngchính đo43px, khôngAPI/DBđổi.
30/11 header spacing theo ảnh: header-layout.css desktop dùng chung --header-item-gap16px cho topbar/utility/actions, justifyflexstart và search marginauto giữtitletrái. Browser node scripts/verify-header-spacing.mjs exit0 tại1600:5khoảngcáchliêntiếp search/setup/support/messages/notification/avatar đều16px. KhôngđổiAPI, breakpointmobilegiữ hiệnhữu.

## Tổng quan theo ảnh —30/11/2026
pages/Dashboard.tsx/dashboard.css + App.tsx táchdashboard: filter cơsở/ngày, hai cột hero/8metric/tasks và payrolldaily/schedule, SVG code-native đúng chủđề quán vàempty. Chọn ngày tìm period từ Workspace, ca giao [daystartHCM,nextday), publishedonly người/lịch/giờ, caquađêmclip. Côngđãduyệt từ attendance/work hiệnhữu, khônggọi thành chấmcôngrealtime. Tasks theo due_from/due_to server với total và3preview; quỹlương/chỉsốchưa tính hiểnthị—vànhãn thật. Khôngbackend/schema/DB đổi, khônggiả dữliệu. Skill planning/productuiux áp dụng. Plan07 cậpnhật acceptance/nguồn.
node scripts/verify-dashboard-reference.mjs cuối exit0 tại1440/360: filter/publishedonly/overnight6h/empty/noperiod/nooverflow/errors[]; fixtureAPI+ViteCSS khôngbackendE2E. Evidence docs/verification/dashboard-2026-11-30/results.json, đãxemdesktopempty/mobilepopulated cuối. Prettierpass; typecheckcuối exit0, lint đangchốt. ERR017 unusedimportsuseNavigate/Empty đãgỡ; khôngnới rule. Khôngbuild/deploy.
Chốt dashboard30/11: npm run typecheck và npm run lint cuối exit0. ERR017 resolved; browser1440/360cuốipass, không kiểm chứng bằng dữliệugiả thànhbackendpass.

## Đưa mã nguồn lên GitHub —30/11/2026
Theo yêu cầu trực tiếp: khởi tạo Git main và origin trandinhbaokhang118-tdk/KHub-HRM; remote trống, ls-remote exit0. ERR-078 ghi nhận chưa có Git/gh, dùng Git HTTPS. .gitignore bổ sung tài liệu nguồn và dữ liệu cục bộ/evidence; không xóa file nguồn. Không thay code sản phẩm, không chạy lại test ứng dụng cho thao tác xuất bản Git. Đang commit/push, kết quả xác nhận qua remote ref sau push.


GitHub30/11 xác nhận: commit8bebcf1 (559files), git push -u origin main exit0 và git ls-remote origin refs/heads/main khớp commit. ERR-078 resolved; ERR-074 UTF8 scanner exit0. Bản ghi kết quả được commit bổ sung; bước tiếp theo phát triển theo backlog, chưa deploy.


## WiFi chấm công trong Cài đặt —30/11/2026
Theo4ảnhasset: thêm Settings cardCài đặt/WiFichấmcông; /settings/wifi owner-only và FunctionSearch, web2trường/mobile1cột. Chọnbranch, infobox, nútLấyWiFi hiệntại giảithích browserkhôngđọcSSID/MAC, nhậpSSID/MAC+clear+Lưu/reload. Formdirtyguard đổibranch/back/beforeunload, reloadsameversion remount, pendingdisablebranch, version409 giữnộidung. Tổngquan thêm Chấm công owner và noticechưaWiFi dẫn cấuhình. Khôngblock cácphươngthức attendance khác chỉvì metadataWiFi.
API/models/migration0043 wifi_bssid đãápdụnglocal bằngAlembicupgrade0043 exit0: regex6hexpairs/uppercasecolon/pairvalidation/SSID32UTF8bytes; legacy khônggửiMAC giữ nếuSSIDkhôngđổi, đổitên/xóa clearMAC đểkhôngghépsai. Ownerownership/liveSession/branchactive/versionlock/audit giữ; save1notificationtrongapp choowner. Khôngảnhnguồn/SSIDMACthực vàoGit, khôngnativeapp/khôngđọcWiFireal/chốnggianlận giả/khôngtạocông.
PG riêng khub_wifi_test5passed36.53s (2deprecationwarnings), test-results/attendance-wifi.xml: addressregression/owner403/foreign404/revocation/concurrent1success1conflict/MACnormalizevalidation/legacy/noattendance/notificationcount. Ruffaffectedpass. npm run typecheck/lint cuối exit0. Prettierpass. Browser node scripts/verify-attendance-wifi.mjs cuối1440/360exit0: singlePUT/normalize/persist/dirtyguard/reloadsameversion/409preserve/nooverflow/errors[]/noticeNavigation. Evidence docs/verification/attendance-wifi-2026-11-30/results.json; đãxem ảnhsaveddesktop/mobile vànotice mobile, ảnhmobilecuốimàuxanhđãxem. ERR043 globalbuttoncolor/labelwrap sửa scoped vàrerunpass. Chưa kiểm chứng browserWiFinative/OSpush hoặcgateway; browser dùngfixtureAPI khôngliveattendance. Plan30/04/07 đồngbộ. Khôngbuild/deploy/pushGit hoặcnotificationngoài.

## Khub HRM mobile —30/11/2026
Theo folderasset/user_chamcong13ảnh, plan43: EmployeeMobile.tsx/CSS thêmHome/Utilities/Account/Attendance3tab; shell nhânviênheaderKhubHRM/bottomnav4mục360pxsafearea. Homeopen_sessionAPIđểvào/raca, caownpublished, côngapprovedwork, taskmine; empty/error/retrykhôngfakedata. CompactAttendanceCapture giữnguyênproofpasskey/GPS/camera/ngoạilệ, deviceconfigdisclosure; AttendancePagehideCapturetránhdup khi tabrequests. Reusecalendar/corrections/payroll/notification/accountlogout/install, owner/delegate/admin giữshell. Manifest/Appleinstalltitle KhubHRM, khôngcacheAPIhoặcofflinequeue. Ảnhnguồnchỉđọc, khôngcopyasset/banner/iconnguồn. Khôngbackend/schemađổiởtasknày. CóluồngWiFi/nativekhácđangsửafiles/dependencychungđượcgiữnguyên, khôngclaimphầnđólàđãxongbởitaskUI.
Typecheck/lint exit0, prettierpass. Browserharness đangchốt: goto5173timeout, 5174firstlauncherrootarg404đãsửađúngCLI; HTTP /employee200vàEmployeeMobilemodule200nhưngbrowserloadtimeout, ERR025/017. Đang thửIPv4/DOMContentLoaded; chưaclaimbrowserpass/thiếtbịthật.

KhubHRM30/11 chốtUI: node scripts/verify-khub-hrm-mobile.mjs cuối exit0 trênVite5174IPv4,360/390/1440 home/4nav/utility/attendance3tab/disclosure/formrequest/account/install/error/nooverflow/pageErrors[]/noWrites. Evidence docs/verification/khub-hrm-mobile-2026-11-30/results.json. Đãxemảnhhome390/attendance360, phát hiệnERR043headernavcascade vàsửađúngspecificity, rerunassertnavhiddenpass. Typecheck/lintđãexit0, cuối chỉCSSheader. ERR025 firstserver/ERR017cwd/ERR043resolved, khôngsuytimeoutlàlỗinghiệpvụ. Hướngdẫn docs/operations/KHUB-HRM-MOBILE.md. ChưaPGmới vìkhôngđổiAPI/invariants; chưachấmthiếtbịthật/HTTPS/cameraprovider/UAT hoặcAPKIPA/builddist/deploy. LuồngnativeWiFiđangcótaskkhác đượcgiữnguyên.

## App native chấm công WiFi —30/11/2026
Yêu cầu trực tiếp mới: điệnthoại appđọcWiFi/côngty, webchỉcấuhình. ADR025 thay baselinePWA-only choluồngnày; plan39/README/04 và docs/operations/MOBILE-WIFI-ATTENDANCE.md. Thêm Capacitor8.6.3 pin/core/android/ios/cli, androidproject + pluginKHubWifi đọcSSID/BSSID/cấpquyềnvịtríchínhxác/bậtlocation/WiFinoVPN, iOSSwiftNEHotspotNetwork+entitlement+storyboardregister. JSreadCompanyWifi failweb/deny/redacted; đọc trướcchallenge và lầncuối trướcproof. APPHTTPSorigin config quaKHUB_MOBILE_ORIGIN, thiếuorigin chỉshellcấuhìnhthiếu, khôngURL/secrets giả. Khôngtựdeploy/đổicấuhìnhngoàiworkspace.
BackenddeviceProof thêmwifi(ssid,bssid,platform), luônrequireWifi choin/out, branchthiếucấuhình409/missingwrongnetwork403 dướibranchlock; statuswifi_required=true/wifi_configured. Eventchỉwifi_clientreportedmatch/platform, khôngrawSSIDMAC; khôngattestation/chốnggianlận100%, giữpasskey/GPS/facepolicy/nonce/replay/version/independentreview. Khôngtựapprovedwork/payroll. LegacybranchSSIDonly cầnbổsungMAC trướcdevicecapture, khôngbypass.
Android .gradlew --no-daemon --max-workers=1 quoted-Dorg.gradle.jvmargs=-Xmx512m assembleDebug exit0 BUILD SUCCESSFUL1m29s, APK frontend/android/app/build/outputs/apk/debug/app-debug.apk5176026bytes. ChưaURLnênAPK hiệnchỉshell, khôngcài/khônggọilàmobileE2E. Java21/SDK36 hiệncó; WebKit1.14/credentials1.5 directdeps đểpasskeyWebView, cầnassetlinks/signingdomainthật. iOS plist/entitlement parseOK, chưacompile trênWindows (cầnMac/Xcode/signing/associateddomains). adbkhôngthấyphone, khôngcài hoặc giảUAT.
PG riêng khub_native_wifi_test final7passed58.65s/2deprecationwarnings, test-results/native-wifi-final.xml: realWebAuthnserver/challenge/replay/privacy/retention/GPS/camera/independentreview + WiFiunconfigured/missing/wrongSSID/wrongBSSID/lowercase/inout/noapprovedwork. Lượtđầu6passed1fixture401, rerunfocused2passed27s rồifullfinal7pass; khôngđổi authđểné. Ruffpass. Prettierpass; typecheck/lint cuốiđangpoll. ERR079 RAMcrash xácminh từhs_err, giảmheapworkers buildpass; ERR017 directWebKit/PowerShellquote/lintgenerated bỏquaandroidiosproject (srcgiữrules); ERR020 patchanchorđãsửa. Giữ chỉnhsửamobilePWA từchatkhác, khôngghiđè/reset.
Còn cầnngườidùngchọnAndroid/iPhone vàHTTPSorigin đểsync/buildđúngmáychủ, domainassetlinks/AASA và testWiFiphonethật/cấpquyền/passkey. Hai câu hỏiđãgửi, chưacótrảlời; khôngclaim tasktoànluồng hoànthành.
Chốtcheck nativeWiFi30/11: npmtypecheck cuối sauthiếuconfigguard exit0; npmlint exit0, Ruffpass, AndroidassembleDebugpass, PG7pass. ChờHTTPSorigin/platform/userphone để nghiệmthu thực, chưaappstore/deploy/UAT.

## Build Android Emulator Demo —30/11/2026
Yêu cầu builddemoAndroid: capacitor.config KHUB_EMULATOR_DEMO=1 dùnghttp://localhost:5173 quaADB reverse, AndroiddebugManifest cho cleartext, releaseprebuildguard từchốiemulatorHTTP. Scriptbuild-android-demo.ps1 syncandroid/Gradledebug/copyartifacts, run-android-demo.ps1 checkbootsuccess/reverse/install/start. Khôngphápasskey/GPS/WiFigate/backend hoặcđổicấuhìnhWiFicơsởthật.
Buildscript exit0 BUILD SUCCESSFUL57s/94tasks, artifact artifacts/KHub-Android-Emulator-Demo.apk5178573bytes SHA256AF123942C2C3517AF707DCA43A15022CB8681F037484497B5FE1527190CEB7C2. Androidapksignerverifyexit0. Vite5173HTTP200/API8000/api/health200; probe/health404dođườngdẫnsaiđãsửa, khôngrestartAPI. PixelAVD chạy1536MB2cores, adboffline→device→packageservicefound. Lượtinstallđầu quá sớm Cantfindservicepackage, thêmbootguard/script. RAMcòn630MB nênbootchậm, installrerunđangchờ. Khôngclaimappopened hoặcattendanceE2E. DocsMOBILE-WIFI-ATTENDANCE hướngdẫnbuild/run/môphỏng, artifactsignoredGit. Khôngdeploy/ngoàinetwork/phístore.
Androiddemochốt: installrerun adb Success exit0; amstart MainActivity exit0, sys.boot_completed1, appPID2022. Logcat nativeKHubWifiregistered/Loadinglocalhost5173/Appstarted/resumed. Ảnhđầu vẫnCapacitorsplashdoWebViewcoldstart/RAMthấp, chưaxácnhậnloginUI hoặcchấmcôngE2E; khônggọi screenshot splash làflowpass. APKsẵnsàng artifacts/KHub-Android-Emulator-Demo.apk, scriptbuild/runđãtạo. Khôngtựđăngnhập/ghiDBdemo.

Chốt weekly30/11 sau tiếp: đọc JUnit database riêng khub_weekly_20261130_test xác nhận6tests/errors0/failures0/time78.631s, test-results/weekly-isolated-final.xml. Bao gồm personalcalendar chỉown/targetkhác404/pending0/approvedsplitHCM/overlap/weekwrong/configCAS/workerreceipt/replay và attendanceinvariants. Lượtshared6errors rồi5errors1failure không dùng để kếtluậncodefail/pass vìfixturedbbị3suitekhác tácđộng; ERR006 đãtáchDBtestkhôngresetlive. Ruff cuối allaffectedpass. Browser/typecheck/lint cuối tiếp tục chạy, kếtquả nêu riêng sauchốt.

Kết quả tiếp30/11: PostgreSQLriêng weekly-isolated-final.xml6/6pass78.631s và Ruffaffectedpass; browser hai lượt trước1440/360pass bằngchứngresults.json/ảnhđãxem. Lượt browser cuối dướiRAMthấp bịtreo đãdừngđúnghelperPID, khônggọipass. Globaltypecheck cuốiOOMNewSpace(ERR079), globallint EmployeeServices parseerror filekhác đangviết(ERR017); khôngsửađè. Targetedlint5filetask vànode384MB/semi1typecheckđangchốt. Khônggọiallprojectchecks xanh. UIcácfilekhác thayđổisong song ngoài phạmvi.
Weeklyfinaltargetedlint30/11: node --max-old-space-size=384 --max-semi-space-size=1 eslint AttendanceCalendar/RegistrationReview/WeeklyPicker/weekly-dates/App exit0. Cleanup chỉ headlessbrowserconPID20076 từ helper treo (matchmsedge/headless/playwright), khôngbrowseruser. TypeScriptlimit384MB đangpoll.
Chốtcuốiweekly30/11: TypeScript giảmheap hoàn tất exit1 duy nhất EmployeeServices.tsx(66,1767) TS1005 '}' expected, file ngoài phạm vi đang thayđổi; không báo globalpass/khôngsửađè. Targetedlint5filetaskexit0/Ruffpass/PG6pass riêng/browserfixtures2lượt1440/360pass. Không còn kiểm tra đang chạy của tasknày. Phần yêu cầu đã triển khai; giới hạn TypeScript toànrepo hiệnblock bởi filekhác nêu rõ khi bàn giao.

## Khub HRM — code tiếp phần ảnh còn thiếu30/11/2026
Yêu cầu trực tiếp "code trước tôi sẽ test sau": mởrộngplan43/ADR026. Backendemployee_mobile/models/migration0044: privateconversationfixedmembers/directcanonicalkey, peerIDnameactivebranch+owner, textmessages2000/paging50/poll5s/senderclientkeyunique+branchlock/replaybody409; ownmember đọc, ownerkhôngmember404, archived403, notifykhôngbody. ServiceRequestadvance/salary_review/feedback owncreate/cancel, ownerreviewother/version/reason/audit/notify; approvenotpayment/notchangerate. Ownwagehistory endpoint. KhôngthêmAIđọctin/externalsend.
FrontendEmployeeServices: Messagesnewdirect/group/memberpicker/lastmessage/oldpaging/composerresetretrykey, Requestsformhistorydecision, AttendanceHistorydetailsserverevent/status/share, PayHubownrates/links/chưacósổgiữlương. AttendanceCapture modalreceiptchỉsauproofsaved, khôngtựduyệt. EmployeeMobilebottomnavTin nhắn/utilityThôngbáo+CáNhânbranchpicker/nềnlocalshareabout/gópý. Owner/delegatesidebarrequests/messages, headerchaticonđếnchat; APIvẫnguardownerreview. Notificationscólinkđúngmessage/request/correction. NativeCapacitor/Android/iOSdisplaynameKhubHRM (iOSkeycũmojibakeđãsửa), khôngBundleID/provisionchange/khôngrebuildAPKởtasknày.
Migration0044local+scopedruntimegrantsđãápdụng, khôngghi mẫuhoặctiềnvàoDBứngdụng. PGdatabasekhub_mobile_services_test final5passed29.56s/2deprecationwarnings: group/privateIDOR/owner-notmember/foreign/archived/replay/race1row/noPayrollEffects/ownrates; JUnittest-results/employee-mobile-services.xml. Ruffaffectedexit0. Frontendtypecheck/lintcuốitrướclinknotificationexit0; targetedlintsaulinkđangchốt. Browserverify-employee-services.mjs390/1440exit0newmessage/request/history/wagerate/appearance/nooverflow/errors[]; screenshotmessages390/history390đãxem. Reruncomposerempty cuốiđangchạy. Evidence docs/verification/employee-services-2026-11-30/results.json/README.md. Hướngdẫn docs/operations/EMPLOYEE-MOBILE-SERVICES.md.
ERR017CoreCLRthiếuRAM/cmdquoting/lookup, ERR020shareJSX đãsửa; khôngdừngemulator/tiếntrìnhtaskkhác. Người dùngtestthiếtbịsaunhưyêucầu; chưadeviceGPS/passkey/cameralive/OSpush/nativeartifactmới/builddist/deploy. Cácmụcảnhcầnpolicygiữlương/tựtănglương/thưởngreferral chưaautomate, UIghiđúngchưacấuhìnhkhôngtựpháttien. Chỉapproveđềnghị, khônggọilàđãtrảtiền.

Mobile-services chốt lượt tiếp30/11: targetedESLint6files+tsc-b exit0; browserverify-employee-services cuối390/1440exit0 gồmcomposerxóarỗngsausend, messages/request/history/wagerates/appearance/nooverflow/pageErrors[]. JUnitPG5passed29.56s đãđọclại. Devserver5173đãmởlạisauERR044connectionrefused; khôngđổiapptheolỗimôi trường. Khôngcònchecksđangchạy. UI/APIđãcóđểuserUAT; khôngrebuildnativeAPK/deploy hoặcgửitintrênDBthật. Evidence docs/verification/employee-services-2026-11-30/results.json.

## Trang chủ điện thoại một khung —30/11/2026
Yêu cầu ảnhmobile: EmployeeMobile.tsx thêmphone-home chỉ≤700px, landscapeCSS trời/xanh/đồi/cây, lời chào theoHCM/name/branchthật, CTAchấmcônggradienttímxanhđậm insetgloss/contrastwhite,4tilelịch/yêucầu/lương/bảngtin vàtaskpreview. Trangchủgridcochiềucao100dvh trừbottomnav/safearea, 360x640chếđộcompact; ẩn cácblockdesktoptrênhomephone vàkhóaoverflowscoped:has(phone-home), khôngẩn nộidungtrangkhác. Chi tiết mởdestination thật; khônggán0lương/tincountgiả. Desktophomegiữcũ. NavnhãntheoảnhTrangchủ/Tácvụ/Tinnhắn/Tàikhoản. Skillproduct-ui-ux/projectplanningđãápdụng.
Browser verify-phone-home-fit.mjs exit0 360x640/390x844/1440x844, phone scrollHeight≤innerHeight/nohorizontal/tasksabovebottomnav/wheelY0/4tile/attendancehref, desktopphonehidden/cardvisible/errors[]. Evidence docs/verification/phone-home-fit-2026-11-30; đãxemhome390. TypeScriptnode512MB tsc-b vàtargetedeslintEmployeeMobileexit0. Prettierpass. ERR044scriptcũ5174refused đổi5173serverhiệnhữurerunpass. KhôngAPI/schema/migration/DBwrite/deploy/buildAPK.

## Home chấm công bottomsheet —30/11/2026
Theo5ảnhasset/home_user và3ảnhchat: giữ4tile2x2 Lịch/Yêucầu/Kỳlương/Bảngtin destinationthật, chỉnhcăntrái; phoneCTAbuttonbỏchevron/mởModalbottomsheetkhôngnavigate. AttendanceCapturereusehook/proofpasskey/GPS/WiFi/camera vớihomeSheetOpen, chọnassignmenttừstatusAPI, previewWiFiđọcNative/denywebthật, mapOSMpolicycoords, consent/device/policyrequired/chặnthiếuca. Đồngýsửdụngstart/completehiệnhữu, successproof→đóngsheet/invalidatequerystatus→CTAcheckout; khôngoptimisticfake. ReceiptcheckoutfullmobileKếtquảchấmcông/congratulation/name/elapsedphiên/serverinout/day/branch/status/giảitrình; nhãnkhôngcoielapsedlàcôngtrảlương/khôngbịađúnggiờhoặcdistance0. Khôngbackend/schemađổi.
Typechecktsc-bfrontendexit0, targetedESLint2filesexit0, prettierpass. Browserverify-home-clock-sheet.mjs360x640/390x844/1440exit0fit4tile/noarrow/opencheckinsheet/WiFilabel/reloadserveropen→checkoutlabel/checkoutdialog/nooverflow/errors[]. Evidence docs/verification/home-clock-sheet-2026-11-30/results.json, sheet390đãxem. TestAPIfixturekhôngproofthiếtbịthật; mànkếtquảcheckoutwiredsuccesschưacameraGPSphoneUAT. KhôngbuildAPK/deployhoặctạocôngDBthật.

## Tác vụ dạng hộp theo đề mục —30/11/2026
EmployeeMobile EmployeeUtilities đổi tiêuđềTácvụ,5nhómLịchlàmviệc/Chấmcông/Lương/Yêucầuvàcôngviệc/Thôngtin; từngnhómwhiteboxfullwidth/grid3cột/xuốnghàng/iconnềnxanhnạt vàlabelđen#17171715pxweight400fontSFProDisplayOSfallback. Lịchnhómđầuchínhxác2linkLịchlàmviệcchung→my-schedule/Đăngkýlịchlàmviệc→availability. Giữdestinationthật, khôngthêmtiếptrìnhtănglương/tuyểndụnggiảchưa cóquyền. Tạmứngmởrequesthubcóluồngsẵn, khônggắnquerykhôngđượcđọc. CSSscopedhrm-task-hubkhôngđụnghomeoneviewport/chấmcôngbottomsheetđangđổi từchatkhác.
Browser verify-task-hub-boxes360/390/1440exit0/group5/2schedulelinks/labelcomputed15pxrgb23weight400SFstack/nohorizontal/errors[]; đãxemảnh390,evidence docs/verification/task-hub-boxes-2026-11-30. Prettierpass; typecheck/targetedlintđangchốt. Khôngschema/API/DBwrite/buildAPK/deploy.
Chốt taskhub30/11: TypeScript tsc-b node512MB exit0 và targetedESLintEmployeeMobile exit0. Browser360/390/1440pass nhưtrên; chỉsửaqueryhrefrequestkhôngeffectcấutrúc, khôngcầnDBtestschoCSS/navigationreversible.
30/11 Tác vụheader: bỏlegacybrandheaderchỉtaskhub, titleTácvụ+search+togglegridlist+support/home. Searchlọckhôngdấu/theogroup, emptyreset; togglelưulocalStorage, listfullwidthnhưảnh2. KhôngAPI/schemađổi. Typecheck/targetedlint exit0, browserverify-task-header360/390/1440exit0headerhidden/view/search/empty/reset/nooverflow/errors[]. ERR073marginheader-16vớiparentpadding12gây4pxoverflowđãsửa-12rerunpass; evidence docs/verification/task-header-2026-11-30/results.json. Khôngbuild/deploy.

## Cá nhân mobile theo account_user —30/11/2026
Đọc6ảnhsourceasset/account_user(gópý/báolỗi/referral/notif/appearance), khôngcopyPII hoặc điều kiệnthưởngiPOS. TáchMobileAccount.tsx/css scoped từEmployeeMobile, giữheaderprofilelink/profiles/switchbranchAPI/securityexisting/logoutverified. Nhómtrắngbo19px/đen15SFstack, phiênbản1.0.0theopackage; languageuseLocalevi-en cùngkhub-localetrangAuth, thayngônngữaccountreal/live/storagesync. Appearance standard/floatingbottomnav+warm/neutral localuserpref, mount/unmountdataset; khôngảnhhưởnghomeoneviewport. Feedback2tabform POSTmobile/requests kindfeedback/idempotentclient_key, khôngmật khẩu. Referralscopyappaddress/nochươngtrìnhthưởng, communitychưacấuhìnhURL, notificationslinkreal; khônggiảreminders/attachmentunsupported.
Browserverify-mobile-account360/390/1440exit0 localevi→en→vi/localstorage/appearancefloating/feedbackPOSTstatussuccess/nooverflow/errors[]. Evidence docs/verification/mobile-account-2026-11-30, đãxemaccount390, sauảnhsửaspecificityẩnappheader đểgầnsource. InitialtypecheckunusedButton sửaimport(ERR017); finalcheckđangchốt. KhôngAPI/schema/migration/buildAPK/deploy/gửiemail. Các luồng phầnthưởng/nhómFB/ảnhfeedback/nhắcgiờ chưaimplementprovider/backendreceipt khônggọihoànthành.
Chốtaccount30/11: tsc-bnode512MBexit0; targetedESLintMobileAccount+EmployeeMobileexit0. Browser3widthpass localeappearancefeedbackUIAPI-fixture; khônglivefeedbackDBwrite hoặcSMTP. Cácfileảnhnguồngiữnguyên. Giớihạn chi tiếtnêu trên khôngbịađãtíchhợprerferral/FB/push/attachment.

## Tin nhắn vận hành —30/11/2026
Đọc4ảnhasset/tinnhan, EmployeeServices/OperationalMessages/CSS: headerTin nhắn/search/supporthome bỏlegacybrandchỉmessages, operationentryđầucópreview/dotunread; new/group/channel/actionsdướiemptystate. Operationfeed5filter/ownmarkread/retry/links, poll15s. API/mobile/operationsaggregateownnotifications100/ownattendance50sessions/checkinout/correctionown/serviceown-hoặcownerbranch/activeinternalrevisionpublished50, sortUTC200cap. Khônglộdraft/foreignnotice/request; khôngghiDBtrênGET/khôngmigration. Chủpháthànhbản tinquaInternalPosts hiệncó, userrequestnguồnthật; khôngtựgửitinbênngoài.
PG6passed52.20s/2deprecationwarnings JUnitemployee-mobile-services.xml, Ruffpass. Browserverify-operational-messages390/1440exit0entry/feed/checkincard/headerhidden/back/messagesend/request/history/wage/nooverflow/errors[]; accountappearancekhôngthuộcscopeharnesscuối. Đãxemoperations390. Evidence docs/verification/operational-messages-2026-11-30/results.json. Typecheck/lintcuốiđangchốt; khôngbuildAPK/deploy/deviceUAT. ERR013inheritedaccountlocator/ERR017mixedexportsemicolonđãgiảiquyết.

30/11 tiếp: rà scope đúng nghiệp vụ owner cần nhận chấm công từ toàn chi nhánh: `/mobile/operations` giữ feed riêng cho employee và bổ sung check-in/check-out các phiên trong branch cho owner, tiêu đề kèm tên nhân viên. Test được mở rộng: tạo phiên attendance bằng assignment đã publish, kiểm tra employee feed và owner 2 event; bob không thấy request/notice người khác. Ruff check/format exit0; TypeScript `tsc -b` Node heap512 exit0; ESLint hai file tin nhắn exit0. Runner `python scripts/run-mobile-services-tests.py` lượt này: 4 passed rồi fixture Argon2 `Memory allocation error` (1 setup error, 49.10s), test owner attendance mới chưa thực thi do setup dừng trước; không ghi đè bằng kết quả suite trước khi test thay đổi. ERR-080 trong [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#err-080-argon2-fixture-thiếu-bộ-nhớ-khi-chạy-postgresql-mobile-messages-30112026). Browser không đổi sau kiểm tra giao diện trước đó. Tiếp: rerun test DB cô lập khi máy đủ bộ nhớ.

Push cập nhật GitHub30/11: bổ sung mobile services/Wi-Fi attendance, native Android/iOS shell, migrations0043/0044, ADR025/026 và plan43. Trước push loại asset ảnh người dùng, cache/build native, TypeScript cache và docs/verification. ERR-079 ghi nhận cache từng tracked. Đang commit/push và xác minh remote main.



## Đồng bộ hover trang Tin nhắn —30/11/2026

## Thẻ trang chủ mobile: mô tả và kỳ lương —30/11/2026

Theo phản hồi ảnh trang chủ: khôi phục dòng phụ xám đúng nội dung cho bốn ô: lịch làm việc (“Đổi ca / Nhờ làm thay”), yêu cầu (“Tạo và quản lý yêu cầu”), kỳ lương và bản tin. Kỳ lương hiện khoảng ngày 01 đến ngày cuối tháng theo múi giờ HCM và tổng `total_vnd` từ các phiếu lương đã duyệt của chính nhân viên; khi tải lỗi hoặc chưa có phiếu, hiện trạng thái rõ ràng, không giả định số tiền bằng 0. Bản tin hiện số bài đã phát hành theo nhánh từ `/internal-posts?kind=bulletin`.

Kiểm chứng: TypeScript `tsc -b` exit 0; ESLint `EmployeeMobile.tsx` exit 0; Prettier check exit 0. ERR-081 ghi nhận lần format check đầu exit 1 và cách xử lý. Không chạy browser/test suite trong lượt sửa này. Không đổi API, schema, migration, dữ liệu hoặc quyền truy cập; không triển khai/deploy.

## Ẩn header cũ trên mọi route nhân viên mobile —30/11/2026

Ảnh người dùng là `.employee-app-header` dùng chung (logo Khub HRM, tên cơ sở, chuông, avatar); trước đây chỉ một số route ẩn thanh này. Thêm quy tắc scoped cho `.app-shell.employee-shell` trong media ≤700px: `display:none`, không còn chiều cao; giữ bottom nav và tiêu đề/nội dung từng trang. Desktop không đổi.

Rà 23 route nhân viên: `/employee`, `/employee/messages`, `/employee/requests`, `/employee/history`, `/employee/pay`, `/employee/work`, `/employee/account`, `/account/security`, `/notifications`, `/availability`, `/my-schedule`, `/swaps`, `/internal/bulletins`, `/internal/policies`, `/leave`, `/tasks/mine`, `/incidents`, `/profiles`, `/contracts`, `/attendance`, `/payroll`, `/reports`, `/app`. `node scripts/verify-employee-mobile-headers.mjs` với Vite local 5174 exit0: mỗi route mobile390x844 có `display:none` và `height:0`; desktop1440 header visible; `pageErrors=[]`. Fixture chỉ kiểm tra shell/header, API không cấp dữ liệu chạy ở trạng thái lỗi/tải; không ghi DB. Đã xem `employee-home-390.png`. Evidence [results.json](../docs/verification/employee-header-mobile-2026-11-30/results.json), [ảnh mobile](../docs/verification/employee-header-mobile-2026-11-30/employee-home-390.png). Script syntax `node --check` exit0.

Rà trình duyệt ban đầu phát hiện fixture sai kiểu cho notifications/periods/schedule và Vite 500 do `ShiftWeekCalendar.tsx` syntax. Fixture đã sửa; source hiện hành được cập nhật trong workspace khi kiểm tra tiếp và route request mount được. Lỗi kiểm tra ERR-082 và parse ERR-083 đã ghi/sửa trong [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md). Không đổi quyền, API hay dữ liệu. Không deploy.

## Căn cụm nút trên trang Tin nhắn —30/11/2026

Đưa “Kênh thông báo cơ sở” vào cùng cụm với “Tin nhắn mới” và “Tạo nhóm”; cả ba dùng một cột rộng tối đa 320px, căn giữa, nút cao tối thiểu 48px. Link kênh có nền xanh nhạt, viền bo và hover/focus xanh đồng bộ, nên luôn nhận diện như nút điều hướng. Kiểm tra Prettier 2 file, ESLint `EmployeeServices.tsx`, `git diff --check` đều exit0. Không chạy browser/test suite theo phạm vi CSS/markup nhỏ; không đổi API/schema/dữ liệu.
Theo yêu cầu: `frontend/src/pages/employee-mobile.css` thêm token xanh dương scoped `.hrm-messages`; đồng nhất chuyển màu 150ms kiểu trang chủ cho hàng Tin nhắn vận hành, cuộc trò chuyện, liên kết và nút lọc. Hover nền xanh nhạt/viền xanh và bóng nhẹ; lọc được chọn xanh dương đậm; icon/focus/nút phụ cùng palette, không đổi vị trí. Reduced-motion tắt transition. Chỉ format CSS bằng Prettier (`node node_modules/prettier/bin/prettier.cjs --write src/pages/employee-mobile.css` và `--check` exit0). Không chạy test theo phạm vi CSS-only. Chưa nghiệm thu browser trực quan cuối.

## Trung tâm yêu cầu nhân viên —30/11/2026

Theo 4 ảnh và yêu cầu: `EmployeeMobile.tsx` tile Yêu cầu mở `/employee/request-center`; trang Tác vụ bỏ các lối tắt yêu cầu trùng, giữ nhóm Công việc/Công việc được giao. `EmployeeRequestCenter.tsx` có danh mục theo nhóm, bộ lọc tất cả/chờ duyệt, danh sách API riêng của người dùng và form từng loại. Bổ sung công mở trực tiếp `AttendancePage` modal hiện hữu; nghỉ/đổi ca/tạm ứng/hồ sơ/điều chỉnh lương/góp ý nối API/page hiện hành. Đi muộn/về sớm/ra ngoài/nhờ làm thay/xoay ca gửi service request có chi tiết ngày/giờ/ca, chủ cơ sở xử lý; gửi không thay đổi giờ công/lịch đã phát hành. Backend thêm `StaffServiceRequest.details` JSONB và kind constraint qua migration0045; `/mobile/my-requests` chỉ đọc các loại đơn thuộc chính nhân viên, tối đa200, owner bị403. Chữ trong trung tâm theo phân cấp cỡ UI hiện hành, màu đen/tối; màu trạng thái chỉ dùng badge có nhãn.

Kiểm tra thực tế: `npm run typecheck` exit0; ESLint 5 trang exit0; Prettier check 6 file exit0 sau khi thêm đường dẫn điều chỉnh lương/góp ý hiện hữu. Ruff check/format 4 backend files exit0. `python scripts/run-mobile-services-tests.py` final: 7 passed, 2 deprecation warnings, 38.07s; JUnit `test-results/employee-mobile-services.xml`. Test mới xác nhận own-scope, pending visibility, structured details, idempotent replay, validation reject, owner forbidden. Các lần dừng assertion/fixture trước đó đã ghi và đóng trong ERR-084–088. `git diff --check` trên file track dùng `core.whitespace=cr-at-eol` exit0; hai file mới được no-index check, output rỗng và exit1 do có diff với `/dev/null`. Chưa chạy browser cuối theo yêu cầu người dùng tự test; không áp migration production, build APK, deploy hoặc ghi dữ liệu cơ sở thật.
## Header Tin nhắn vận hành —30/11/2026

Tiếp theo 5 ảnh: tách thẻ vận hành khỏi danh sách chat, căn cụm ba nút trong thẻ hội thoại, thêm màn Góp ý/Báo lỗi gửi qua API hiện hữu và màn Kênh thông báo dẫn tới bản tin cơ sở. Trạng thái trống vận hành căn giữa, giữ nút đánh dấu đã đọc. Chưa có tạo kênh riêng và ảnh đính kèm. Prettier ghi định dạng thành công. Chưa kiểm tra trình duyệt.

Theo ảnh và yêu cầu: trang Tin nhắn vận hành có nút quay lại dạng chevron đen bên trái tiêu đề đen đậm; thay kính lúp bằng CheckCheck. `PATCH /notifications/read-all` cập nhật toàn bộ notification chưa đọc chỉ thuộc tài khoản hiện tại, không bị giới hạn100 dòng của feed; giao diện gọi endpoint, tải lại feed và invalidates danh sách thông báo, báo lỗi nếu thất bại. Hook feed tách sang `useOperations.ts` dùng chung cache/key với trang vận hành. Typecheck `npm run typecheck`, lint `npm run lint`, Ruff `ruff check app/api.py` đều exit0. Chưa xác minh UI trên browser/device thật; chưa chạy kiểm thử API quyền bằng PostgreSQL.


## Sửa Trung tâm yêu cầu trên mobile
Tiêu đề và điều hướng riêng. Hai nút chọn loại/trạng thái mở bộ lọc, biểu tượng mở cả hai trường. Bấm Áp dụng mới lọc. Mặc định chờ phê duyệt. Form tạo dùng danh mục có sẵn. Thanh tạo yêu cầu nằm sau vùng kết quả và được đẩy xuống đáy màn hình khi danh sách ngắn. API hiện gom các đơn nghỉ dưới một loại Nghỉ phép.
ERR-091: Alembic upgrade 0045 trên PostgreSQL localhost thành công, tài khoản runtime SELECT details được và my_requests gọi trực tiếp trả 10 dòng. Chưa xác nhận trên thiết bị.

Trang chủ mobile: chỉnh màu chữ trong thẻ Công việc cần làm, gồm tiêu đề, tên việc, số việc đang chờ và liên kết Xem tất cả. Giữ nguyên độ dày chữ.

Thanh điều hướng mobile dùng cùng màu xanh dương cho chữ và icon khi chọn, rê chuột hoặc focus. Mục chưa chọn dùng xám đậm hơn. Đã bỏ màu riêng của Trang chủ. Chưa kiểm tra trình duyệt.
Trang Tin nhắn mobile: căn giữa nhãn ba nút, tăng độ rõ của icon và đồng bộ phân cấp font. Chưa kiểm tra trình duyệt.
Tin nhắn: căn giữa cột ba nút và cho grid giãn đều theo chiều rộng cột. Chuông vàng có số thông báo chưa đọc trong feed vận hành. Chưa kiểm tra trên trình duyệt.
Trang chủ mobile: bỏ nút chuông ở phần chào.
Trang chủ mobile dùng bốn ảnh bìa WebP và lời chào theo giờ Việt Nam. Chọn JPG/PNG/WebP từ thiết bị, thu ảnh trước khi lưu cục bộ theo tài khoản. Nút Theo giờ xóa tùy chọn riêng. Chưa kiểm tra trình duyệt.

## Rà nút quay lại trên giao diện nhân viên mobile
Đối chiếu route trong App.tsx và tìm ChevronLeft/ArrowLeft/Quay lại trong source bằng rg. Lịch làm việc, Trung tâm yêu cầu và ba màn con Tin nhắn có chevron tối. Nhiều route con dùng PageHeading và thiếu nút chuẩn. Hội thoại dùng mũi tên kèm chữ. Các Modal dùng nút X. Đây là rà mã nguồn, chưa xác nhận trên thiết bị.

## Đồng bộ nút quay lại mobile
EmployeeBackButton dùng ChevronLeft, vùng bấm 44px và tên truy cập Quay lại. Shell nhân viên thêm nút trên route con mobile. Trung tâm yêu cầu, lịch và các màn con Tin nhắn dùng chung nút tại header riêng. Mở trực tiếp route con dùng Trang chủ làm đích dự phòng. Hộp thoại dùng dấu đóng. TypeScript, ESLint các file liên quan và git diff --check với cr-at-eol exit0. Chưa xác nhận trên thiết bị.
Trang chủ mobile: bỏ dải nền tên chi nhánh, mở hộp chọn ảnh đại diện hoặc ảnh bìa từ avatar. Ảnh lưu cục bộ theo tài khoản, bìa mặc định đổi theo giờ.
Chấm công từ trang chủ tự đọc Wi-Fi và BSSID qua app, GPS từ thiết bị và mở Google Maps ở tọa độ hiện tại. Status trả tên Wi-Fi của chi nhánh hiện tại. Backend tiếp tục đối chiếu SSID/BSSID khi gửi bằng chứng. Bảng hiển thị thông báo nhẹ và cho đọc lại. Chưa nghiệm thu GPS và Wi-Fi trên thiết bị thật.
Hộp Ảnh trang chủ bỏ mô tả mặc định, hướng dẫn quyền ảnh theo trình chọn của thiết bị và chỉ áp dụng hai lựa chọn ảnh khi bấm Lưu. Lưu cả hai trong một mục cục bộ theo tài khoản, đọc được ảnh lưu theo cấu trúc cũ. Chưa kiểm tra trên thiết bị.
Chọn ngôn ngữ trong Tài khoản áp dụng ngay và đóng hộp thoại. Thanh điều hướng mobile và lời chào đăng ký theo dõi locale chung. Một số màn chưa có bản dịch.
Giao diện nhân viên mobile và Tài khoản: tăng nhẹ độ đậm của nền xám, chữ phụ và icon xám bằng mã màu. Chưa kiểm tra trình duyệt.

## Rà responsive mobile
Edge Playwright mobile emulation đo 518 lượt trên 7 viewport (320x568, 360x640, 390x844, 430x932, 568x320, 844x390, 768x1024). Gồm 25 màn nhân viên, 39 màn chủ cơ sở, 9 trang công khai/tài khoản và tổng quan admin. Sau sửa import Button ở EmployeeMobile, lượt đo cuối không ghi nhận tràn ngang toàn trang hay lỗi JavaScript. Bộ lọc và Tạo yêu cầu mở/đóng và nằm trong viewport ở 14 lượt. Dùng fixture, một số endpoint trả trạng thái lỗi/rỗng. Không suy ra bảng có dữ liệu dài, mọi màn con admin hoặc thiết bị thật đã đạt. Báo cáo docs/verification/mobile-responsive/results.json.
Trang chủ mobile: thêm huy hiệu máy ảnh tròn vào góc dưới bên phải ảnh đại diện, dùng chung nút mở hộp đổi ảnh.

## Bỏ giới hạn lý do duyệt và nhấn mạnh nội dung form —30/11/2026
Yêu cầu trực tiếp/ERR-095: bỏ min/max độ dài lý do quyết định cho duyệt công/nghỉ/hồ sơ/công việc (vẫn cần nội dung), không thay form tạo yêu cầu. API/schema base hỗ trợ riêng reason không cap; migration0046 chuyển7cột quyết định/event sang TEXT, workflow không truncate. Đã migrate local và cập nhật runtime grants. Approvals.tsx in đậm thời gian và lý do nhân viên.
Kiểm chứng: `.venv/Scripts/python.exe -m pytest backend/tests/test_approval_reason.py backend/tests/test_attendance.py -q -p no:cacheprovider --tb=short --junitxml=test-results/approval-reason.xml` với TEST_DATABASE_URL database riêng khub_approval_reason_test:10passed61.88s,2dependencywarnings. Ruff targeted exit0. Lượt typecheck/ESLint trước bổ sungstrong exit0; lượt cuối đang chốt. `node scripts/verify-approval-reason.mjs` elevated exit0:1440/360,okPOST/6000ký tựvalid/khôngminmax/strong; ảnhmobileđãxem. Evidence [browser results](../docs/verification/approval-reason-2026-11-30/results.json), [ERR-095](../docs/operations/ERROR-PLAYBOOK.md#err-095-giới-hạn-ký-tự-lý-do-duyệt-yêu-cầu-30112026). Không thay quyền/version/approvedwork. Tiếp: triển khai API cùngmigration0046 ở môi trường khác khi được yêu cầu.

Chốt ERR-095: lượt cuối sau strong — Prettier Approvals.tsx, `npm run typecheck` và ESLint5file exit0; `git -c core.whitespace=cr-at-eol diff --check` exit0. Không còn check đang chờ ở task này.
## Hai vùng thao tác trên thẻ tài khoản mobile

Đối chiếu tám ảnh trong `asset/user_info`. Bên phải thẻ mở hồ sơ Cá nhân / Công việc / Lịch sử, chuyển ngang bằng tab hoặc vuốt. Avatar và huy hiệu mở bảng tài khoản đang dùng với thao tác đăng xuất để đăng nhập tài khoản khác. Các trường hồ sơ dùng dữ liệu KHub hiện có. Lịch sử dùng API hồ sơ cá nhân. Đã cập nhật kịch bản trình duyệt hiện có, chưa xác nhận trên thiết bị.

## Sidebar bỏ khối tài khoản và thanh cuộn mảnh —30/11/2026
Theo ảnh người dùng: bỏ avatar/tên/role phía dưới Cài đặt trong App.tsx; sidebar-layout.css dùng scrollbar4px, khôngbutton2đầu. Chromium chọn scrollbar-width/color auto để pseudoCSS có hiệu lực, Firefox fallbackthin. Giữ cuộn và linkCài đặt.
Kiểm chứng: Prettier đã format2file; ESLintApp.tsx và npmrun typecheck cuối exit0. Lượtđầu Avatarunused ERR017 đãxóaimport, khôngtínhpass. `node scripts/verify-sidebar-scroll.mjs` cuối exit0 tại1440/360: khôngsidebar-user, scrollbar4px/buttonnone, cuộnđược, khôngpageerror; ảnhdesktopđãxem. [Evidence](../docs/verification/sidebar-scroll-2026-11-30/results.json). gitdiffcheck cr-at-eol exit0. Không API/database thayđổi.

## Bổ sung thông tin trong ba trang hồ sơ mobile

Đối chiếu `asset/user_info`. Màn Cá nhân hiển thị thông tin cơ bản, căn cước, liên hệ, địa chỉ và ngân hàng. Màn Công việc hiển thị mã, bộ phận, chức vụ, cấp bậc, lương cấu hình và thử việc, kèm các liên kết chấm công, hợp đồng và thu nhập. Lịch sử hiển thị sự kiện hồ sơ từ API hiện có. GET /mobile/own-profile lấy nhân viên từ người đăng nhập và cơ sở đang dùng. Response giới hạn trường và chỉ gửi trạng thái có ảnh căn cước. Ruff format/check qua. Chưa kiểm tra trình duyệt hoặc PostgreSQL cho thay đổi này.
Lịch mobile: ô tuần thấp hơn, dải ngày dd/mm - dd/mm, số tuần ISO, tách icon lịch chung khỏi cụm hỗ trợ/home, nền lịch chung trắng. Bảng hỗ trợ mở hướng dẫn, góp ý, báo lỗi và liên hệ cơ sở. Facebook chưa có cấu hình. Chưa kiểm tra trình duyệt.

## Sửa lỗi duyệt hồ sơ tên đã khớp —30/11/2026
ERR-096: DBreadonly xácnhậnrequestemployeeversion3/current4, tênđãkhớp. profiles.decide cho matchingname chốtquyếtđịnh đúngworkflow khôngghiđèhoặctăngversionhồsơ. Đổi tên thực vẫnchặnstale409; giữactor/scope/requestversion/active/state. Không sửa pending hoặc tựduyệtthật.
Kiểmchứng: pytest backend/tests/test_profiles.py backend/tests/test_approval_reason.py -q -p no:cacheprovider --tb=short --junitxml=test-results/profile-review.xml vớiPGriêngkhub_profile_review_test:9passed31.97s,2dependencywarnings. Ruffcheck/formatcheck2files vàdiffcheck exit0. API8000/api/openapi.json200 córouteprofiledecision, serverreloadhiệnhữu. Evidence:test-results/profile-review.xml; chi tiết docs/operations/ERROR-PLAYBOOK.md ERR-096. Không cầnmigration. Tiếp: đóng/mởlạiform vàxácnhậnduyệttrongphiênngườidùng.

## Rà header mobile và nút quay lại Tài khoản
Thêm chevron đen ở đầu trang Tài khoản. Chín mục mở từ trang này dùng một chevron bên trái trong header để đóng và về Tài khoản. Edge Playwright 390x844 với API fixture đã kiểm 25 route/trạng thái, bấm 22 nút quay lại và cả 9 chevron ở Tài khoản. Kiểm thêm tìm kiếm Tin nhắn, Góp ý/quay lại, Lịch chung/quay lại, hỗ trợ Lịch và tìm kiếm/hỗ trợ Tác vụ. Route Thông báo đo riêng sau timeout và đã qua. TypeScript exit0. Báo cáo docs/verification/mobile-responsive/header-audit.json. Chưa xác nhận điện thoại thật hay mọi nút phụ.

## Tab Cá nhân: hoàn thiện các thẻ theo ảnh

Ba thẻ có đầu đề đậm và nút Sửa xanh mở đề nghị theo từng nhóm qua POST /profile-requests. Ảnh CCCD nằm cùng thẻ căn cước, hai ô cạnh nhau cho mặt trước và sau. Thông tin thêm gồm số điện thoại khẩn cấp, hôn nhân, dân tộc và tôn giáo. GET /mobile/own-profile đọc các trường tùy chọn trong hồ sơ riêng. Chưa xác minh nguyên nhân banner lỗi từ ảnh trên môi trường đang chạy.

## Sửa font và lỗi tải hồ sơ mobile

Hộp hồ sơ dùng cùng font hệ thống với trang Tài khoản dù được render qua portal. Bỏ câu mô tả mặc định dưới tiêu đề. Backend local cũ thiếu route và trả 404. Sau khi khởi động lại, OpenAPI có GET /api/v1/mobile/own-profile, cổng 8000 và proxy 5173 đều trả 401 khi thử không có phiên. Prettier qua. Chưa xác minh giao diện và phản hồi có dữ liệu bằng phiên nhân viên.

## Checkbox và duyệt nhiều yêu cầu —30/11/2026
Approvals.tsx: checkbox trước#, chọntrang/indeterminate, chọnriêng/tôdòng/barsticky; iconcheckxanhláđậm/xđỏ. Chọnđượcgiữtheoid+version; đổitrang/filter/category/branch bỏchọn. Modalxácnhậncólýdo, POSTtừngrequestvớiversion; kếtquảtáchsuccess/failure, khônggửilạisuccess. Phântrangđầu/cuối10/20/50/100 vàclamp; SwapsPage thêmserverpaging30; TaskDirectory thêm20/50/100 trênlistđãtảiđủ.
BrowserAPIfixture1440/360 cuối exit0: indeterminate/selectall/pageReset/partialfailure/retryfailedonly/iconcolors/nooverflow/pageerrors; ảnhmobileđãxem, evidence docs/verification/approval-selection-2026-11-30/results.json. PGriêngkhub_profile_review_test pytesttest_approvals.py4passed23.75s,2dependencywarnings, JUnit test-results/approval-selection.xml. Typecheck/ESLint3TSX exit0,Ruffapi/diffcheckexit0. LượtPGgộpworkflow processkếtkhôngJUnitkhôngtínhpass; browserfixturemessageđãsửa, VitekhôngchạyđãkhởilạiIPv4. Khôngtựduyệt dữliệuthật.

## Form thông tin cơ bản của nhân viên

Nút Sửa mở màn riêng với font chung, nhập họ tên, ngày sinh, giới tính, email và điện thoại. Form gửi dữ liệu có cấu trúc qua luồng duyệt hồ sơ. Backend kiểm tra phiên, đối tượng và version trước khi duyệt và cập nhật. Migration 0048 đã chạy trên PostgreSQL local. Ruff qua. Chưa kiểm tra giao diện trên thiết bị hoặc gửi/duyệt bằng tài khoản thật.

## Banner và native push nhân viên —30/11/2026
Theo xácnhậncảkhimở/đóngapp: MobileLiveNotices bannerKHub kếtquảduyệt/thayđổihồsơ/lịch/côngviệc vànhắcca activepublished; poll10/30s, dedupeID+eventkey/tàikhoản, clickroute. DevicePushSettings ởThôngbáo đăngkýCapacitorpush8.1.3 cóquyềnOS. Backendmobile_push migration0047: tokenmãhóagắnuser/session, queueunique/device/notice, retry5lần/skiplocked; bỏgửikhoá/đăngxuất/tokeninvalid; FCMHTTPv1/APNsHTTP2, workerhiệnhữu tạo nhắc ca vàdispatchsaucommit. ADR027 và docs/operations/MOBILE-PUSH.md ghi setup/giớihạn.
Kiểmchứng: migration0047local/runtimegrants thànhcông; capsyncAndroid/iOSexit0; AndroidassembleDebug BUILD SUCCESSFUL3m58s126tasks, APKdebug9,166,694bytes. Typecheck/ESLinttargetedexit0; Vitestmobile-notices2passed; Rufftargeted/diffcheckexit0. PGpush+profiles+approvalreason14passed87.51s; suitepushcuốithêmrollback/concurrency/retryđangchốt. Browser390/1440exit0: noOldFlood/banner/dedupe/publishedreminder/navigate/nooverflow/noJSerror; ảnh390đãxem. Evidence docs/verification/mobile-live-notices-2026-11-30/results.json, test-results/mobile-push.xml.
Đãkiểmchỉtrạngtháicấuhìnhkhônginsecret: chưaFCM/APNs credentials, chưagoogle-services.json, chưaphátpushprovider/phoneE2E hoặcbuildsigniOS. Khôngtựgửithôngbáothật/chạyruntimeworkerđểphát. Web/PWAchỉforeground; backgroundcầnnativebuildmới/provider/permission/worker24h. Tiếp:cấuhìnhtheohướngdẫnvànghiệmthuthiếtbịthật.

Chốt mobilepush30/11: PGsuitecuối test_mobile_push.py7passed69.08s,2dependencywarnings; gồmrollback/concurrentworkers/retry/tokenaccountswitch/revoked/private/encryption/publishedreminderdedupe. JUnit test-results/mobile-push-final.xml. Khôngcòncheckđangchờ; provider/thiếtbịthậtchưanghiệmthu do chưa credentials. Browserreruncuối390/1440exit0.

## Danh mục và màn chỉnh sửa hồ sơ mobile

Đối chiếu 11 ảnh asset/user_info/info_edit. Form cơ bản gồm email, họ/tên, điện thoại, ngày sinh, giới tính, ngân hàng và hai nhóm địa chỉ. Form thông tin thêm gồm điện thoại khẩn cấp, hôn nhân, dân tộc và tôn giáo. Danh mục địa chỉ là snapshot Province Open API v2 (34 tỉnh/thành và 3321 cấp xã), tham chiếu Quyết định 19/2025/QĐ-TTg. 54 dân tộc trích từ bảng của Cục Thống kê. Danh mục ngân hàng tham chiếu NAPAS và tôn giáo tham chiếu bảng mã Bộ Nội vụ. Tìm kiếm tiếng Việt không dấu và lọc xã/phường theo tỉnh. Dữ liệu đề nghị dùng cột JSONB của 0048, phê duyệt theo quy trình hồ sơ hiện có. Không có migration mới. Chưa xác nhận giao diện trên điện thoại.

Kiểm chứng info_edit: PostgreSQL test_profiles.py 4 passed, gồm quyền riêng tư, chặn tự duyệt và chỉ lưu thông tin thêm sau khi được duyệt. Ruff, Prettier và ESLint qua. OpenAPI local sau khi khởi động lại trả 200 và có additional_changes. Nguồn danh mục: https://chinhphu.vn/?classid=1&docid=214409&pageid=27160&typegroupid=5 ; https://provinces.open-api.vn/ ; https://www.nso.gov.vn/phuong-phap-luan-thong-ke/danh-muc/cac-dan-toc-viet-nam/ ; https://napas.com.vn/dich-vu-chuyen-tien-nhanh-napas-247-ngan-hang
Tab Công việc hồ sơ mobile: sắp xếp thông tin công việc, hạch toán, chấm công, giấy tờ, hợp đồng và thuế bảo hiểm theo thứ tự ảnh. Đọc trạng thái thiết bị và mặt theo API hiện có. Trường thuế bảo hiểm chưa có nguồn hiển thị dạng trống. Chưa kiểm tra trình duyệt.

## Đầu màn hồ sơ và bảng tác vụ mobile

Vùng tên ở bên phải avatar mở hồ sơ có avatar/tên, nút quay lại, dấu ba chấm, hỗ trợ và trang chủ. Dấu ba chấm mở sheet Tác vụ với một mục Tự nghỉ việc, sau đó mở hộp xác nhận phủ trên hồ sơ. Chưa có API tự nghỉ việc hay trạng thái tìm việc nên trường mật khẩu và nút đồng ý bị khóa, không thay đổi trạng thái nhân viên. Kiểm tra thiết bị còn chờ.
Prettier, ESLint cho components và MobileAccount, npm run typecheck và git diff --check đều exit 0. Chưa kiểm tra giao diện trên điện thoại.
Giới thiệu và nhận thưởng chuyển thành màn hình riêng trong Tài khoản qua tham số view=referral, có nút quay lại và hỗ trợ lịch sử trình duyệt. Chưa kiểm tra trình duyệt.

## Đổi công ty và nền phủ
Tài khoản mở bảng trượt từ đáy trên mobile, hiển thị các cơ sở được cấp quyền, nhãn Công ty hiện tại và nút Thêm công ty mở luồng đổi tài khoản hiện có. Modal, lớp phủ hồ sơ, menu trượt và bảng quản trị dùng cùng độ tối, cho màu #757575 trên nền trắng. Prettier đã định dạng hai file giao diện và git diff --check với cr-at-eol exit0. Chưa xác nhận trên thiết bị.
Tài khoản mobile: bỏ dòng Hồ sơ cá nhân trong danh sách. Mở hồ sơ bằng cách bấm tên nhân viên ở đầu trang.

## Rà lớp phủ mobile
Rà CSS và nơi gọi Modal trong frontend. Hộp thoại chung, bảng trượt hồ sơ, sidebar mobile, menu và chi tiết admin, dialog native dùng chung màu phủ cho #757575 trên nền trắng. Với Modal xếp chồng, chỉ lớp trên cùng làm tối để tránh màu đậm gấp đôi. Backdrop native chỉ áp dụng dialog, giữ hành vi danh sách chọn. Edge fixture 390x844 có meta viewport: năm lớp trên cùng cùng màu rgba(0,0,0,0.54) theo computed style, lớp modal dưới trong suốt, exit0. Chưa đo trên thiết bị thật.
Thêm công ty mobile: ba màn chọn luồng, thông tin chủ cơ sở và mã mời. Tiếp tục qua đăng ký hiện hữu để đặt mật khẩu cho tài khoản mới. OwnerRegister nhận thêm tên công ty và tên chủ để lưu khi đăng ký. Mã mời chuyển trong bộ nhớ phiên chạy. Nền phối màu KHub bằng CSS. Chưa hỗ trợ nối công ty vào cùng tài khoản, đồng bộ POS hoặc lưu trường bổ sung. Prettier đã chạy. Chưa kiểm tra browser hoặc PostgreSQL.
Thêm công ty mobile: khóa kích thước radio và chọn ngôn ngữ, giữ Quay lại một dòng, ẩn điều hướng dưới trong luồng và đổi gradient cam–xanh biển. Chưa xác nhận trên thiết bị.

## Công việc cá nhân mở từ Trang chủ

Màn nhân viên /tasks/mine dùng GET /staff-tasks?mine=true, phân trang 30, làm mới định kỳ 30 giây cùng thẻ Trang chủ. Bộ lọc hạn theo ngày Việt Nam, ưu tiên, trạng thái và tên chỉ áp dụng khi bấm Áp dụng. Hai dải cuộn ngang độc lập. Tab Chưa phát sinh hiển thị trống vì API cá nhân chỉ trả việc đã tạo. Bấm việc mở luồng chi tiết, checklist và gửi kiểm tra hiện có. Mặc định xem mọi ngày để thấy cả việc mới có hạn tương lai. Không đổi API hoặc schema. Chưa kiểm tra thao tác vuốt trên thiết bị.
Thêm công ty: tiêu đề, hướng dẫn, trường và nút của ba bước cập nhật theo locale chung. Prettier exit 0. Chưa kiểm tra trên thiết bị.

## Đồng bộ họ font frontend
Font chính SF Pro Display ở token dùng chung. Rà trang công khai, xác thực, admin, nhân viên, bảng, nhãn SVG và offline. Giữ họ font dự phòng cho thiết bị không có SF Pro Display, không thay thông số font-size/weight/line-height. Rà source và git diff --check.
Thêm công ty: thay select ngôn ngữ native bằng menu hai lựa chọn có cờ và tên, cập nhật locale khi chọn.
Thêm công ty: bộ đổi ngôn ngữ hiển thị cờ hiện tại và chỉ xổ cờ còn lại.
Thêm công ty: thu gọn nút Quay lại trên nền chuyển sắc.
Tạo công ty: sửa checkbox bị giãn, đồng bộ chiều cao và khoảng cách ô, bổ sung mô tả mã giới thiệu. Chưa xác nhận trên thiết bị.
Thêm công ty: căn cờ xổ xuống cùng trục với cờ hiện tại và dùng cờ Mỹ cho English.

## Huy hiệu số yêu cầu nền cam —01/12/2026
Approvals categories và sidebar/header approval links thay chấm đỏ bằng số thật từ approvalsummary, nềncamKHub#b63d1c/chữtrắng/bo tròn, ẩn khi0. Khôngđổi API hoặc gọi count là sốđãđọc; đây là số yêu cầu chờxửlý theoquyền. Browser fixture1440/360 exit0,count23/orange/zeroHidden/noJSerror; ảnhdesktopđãxem. Evidence docs/verification/approval-badges-2026-12-01/results.json. Prettier/ESLint2TSX exit0; typecheckđangchốt; diffcheckexit0.

01/12 cậpnhật trực tiếp: đổi nền huyhiệusố thành #FB3C16 theo mã người dùng, giữchữtrắng. Typechecklượtcuốiexit0. Browsercheckđổi expectedRGB251/60/22.

01/12 huyhiệusố: theoyêucầuthu gọn, height/minwidth18px thay22/24, padding5px, chữ10px thay12; giữ#FB3C16. Browserbadge1440/360rerun.

Badgecompact: diffcheckexit0; browserrerun bịEdgecrashngaylaunchERR025 nênchưaxácnhậntrựcquanlượt18px.

## Tìm app Android cũ — 01/12/2026
Kiểmtra adb: flutter_emulator5554/pixel_phone5556 không có vn.khub kểcả-u; hai máy chỉ1userOwner. APKdemo30/11cònartifacts. Pháthiện Medium_Phone.avd thiếuiniđăngký, registrytạmTEMP; khởiđộngthiếubộnhớERR077, đóngpixelvừa mở vàretry1536MB; snapshotfailed/adb5558offline nênchưaxácnhậnappmáycũ. Khôngwipe/càiđè/xóadata. HướngdẫncàithủcôngAPKdemo+adbreverse khi người dùng chọn cài; dev khởiđộngdịchvụ.

## Sidebar nhãn một dòng —01/12/2026
sidebar-layout.css đặtwhite-space nowrap cho nav/group/settings vàspanlabel; minwidth0/ellipsis khi quáhẹp, SVGkhôngshrink đểkhôngđẩybadge/icon. Giữfontsize/sidebarwidth vàcollapsed behavior. Diffcheckexit0; browserbadgeđangrerun.

## Dòng yêu cầu thu gọn —01/12/2026
Theo2ảnh: Approvals rendererchung mọi nhóm bỏlinkXemchitiết/dòngGửi/nhãnloạilặp; tên/nộidung/lýdo một dòngellipsis/title; táchngày/bắtđầu/kếtthúc, profilekhônglặpthờigiankếtthúc, quangàyghingàykếtthúc. Cellpadding10px/middle,2iconcùnghàng. FormxácnhậngiữDetailsđầyđủvàWorkflowBadge. KhôngAPI/permissionthayđổi. Browserselection1440/360exit0, compactharnessđangchốt, Prettier/ESLinttargetedexit0; typecheckđangchốt.

Compactchốttrựcquan: scripts/verify-approval-compact.mjs1440/360exit0, rowheight≤64px/nowrap/noXemchitiết/selectall/partialfailretryđạt; ảnh1440đãxem. Evidence docs/verification/approval-compact-2026-12-01/results.json. MáyfreeRAM~510MB nêntypecheckchậm, khônggọipasskhiđangchờ.

Compactfinal: npmrun typecheckexit0; khôngcòncheckđangchờ.
01/12: dùng CSS phân trang chung cho các danh sách web đã có phân trang, ghim đáy khi cuộn, nút 32px. Rà các wrapper hàng nút và danh sách đăng ký của admin. Chưa kiểm tra trình duyệt.
01/12: bảng duyệt desktop giãn theo chiều cao vùng nội dung và phân trang sát đáy. Các danh sách có phân trang ở cấp nội dung hoặc trong khối trực tiếp dùng bố cục đẩy phân trang xuống đáy. Chưa kiểm tra trình duyệt.
01/12 tiếp phân trang: vùng cuộn bảng nhân viên, hợp đồng và chi nhánh ở khối có phân trang giãn xuống trên footer. Giữ margin-top của các trang đẩy phân trang sát đáy. Diff check qua. Chưa xác nhận trên trình duyệt.
01/12: cụm phân trang Yêu cầu, Chi nhánh, Nhân viên, Hợp đồng dùng điều hướng liền viền với nút đầu/trước/sau/cuối và số trang ở giữa. Chưa kiểm tra trình duyệt.

## Sidebar chừa vùng nhãn và huy hiệu —01/12/2026
Theoảnhbịchữellipsis: sidebar-layout.css rộng288px/paddingngang12/gap8, navgrid3cộticon/label/badge đểchừachỗriêngsố. Desktopappmargin288 đồngbộ; collapsed80giữflexvàbadgegóc, mobileoverlay288. Browser scripts/verify-sidebar-label-room.mjs1600/1440/800/360/320exit0: mọilabelmainkhôngscrollWidthvượtclientWidth,badgekhôngđèlabel,count23/cam/zeroHidden/noJSerror. Ảnh1440đãxem, Prettiercheck/diffcheckexit0. Evidence docs/verification/sidebar-label-room-2026-12-01/results.json. Khôngđổi fontsize hoặcAPI.

01/12sidebarlabelroomfinal: collapsedbadge top-9/right-5 đủtáchicon; -5toplượttrướcvẫngiaonênkhôngtínhpass. Browser1600/1440/800/360/320exit0, mainlabelkhôngcắt/badgekhôngđè, desktopcollapse80/expand288 vàbadgekhônggiaoicon. Diffcheckexit0; evidence docs/verification/sidebar-label-room-2026-12-01/results.json.
01/12 APKiconKcam: nativekhub_kvector adaptive+legacylauncher vàsystemsplash thayCapacitorlogo. MainActivity coldstart6panelrotationY/fade mởvải850ms+350hold, reducedmotionAnimatorScale0 bỏ; khôngAPI/DBđổi. scripts/build-android-demo.ps1 exit0 BUILD SUCCESSFUL1m53/126tasks; apksignerverifyexit0, adbinstall-rSuccess/amstartOK/PID11917. Đãxem screenshot artifacts/khub-k.png Kcamthậttrênmáyảo; systemsplash vẫnchờWebViewload nên chưaquan sátđủchuỗianimationend-to-end, khôngclaimeffectvisualpass. Video6s chỉ3KBkhôngdùnglàevidence. Focusednativegitdiffcheckexit0, toànrepo whitespaceởdocs taskkhác khôngsửa. APK mới tạiartifacts/KHub-Android-Emulator-Demo.apk. Plan39bổsung; khôngđổilogoweb/sourcebrand. Giữpushpluginthêm bởi taskkhác.

01/12: header đăng nhập mobile (<=820px) căn logo ở tâm bằng grid, đặt nút ngôn ngữ cách mép phải 8px hoặc theo safe area, cờ 20x14px. Thay đổi CSS, git diff --check file liên quan exit0. Chưa đo trên thiết bị.

## 2026-12-01 — Cấu hình đăng nhập Google

- Kiểm tra .env bằng PowerShell và git check-ignore .env. APP_ORIGIN đang là http://localhost:5173, chưa có thông tin OAuth. Đã thêm hai biến GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET rỗng trong .env cục bộ được Git bỏ qua.
- Compose đọc .env. Web chờ OAuth client từ Google Cloud. App Capacitor cần luồng trình duyệt hệ thống và trả phiên an toàn về app. Chưa xác thực đầu cuối.
01/12 brandedlaunch ảnhHRM: MainActivity coldintro trắng/KHubHRMcam38sp/subtitleQuảnlýnhânsựF&B15spgray/centerY52.5, hold900msrồifoldeffectgiữ. iOSLaunchScreenstoryboardnhãntươngứngXMLparseOK,chưaXcode. FinalGradleassembleDebugexit0BUILD SUCCESSFUL1m27/126tasks saukhôiphụclỗiERR020newlinecleanup; APKcopiedartifacts/apksignerverifyexit0/adbinstallSuccess/startOK. ChưavisualendtoendvìsystemWebViewcoldload, khôngclaimảnhnativebrandpass. KhôngAPI/DB/logowebđổi. Kiconlaunchergiữcam. Plan39cậpnhật.

## Bảng duyệt thêm nguồn/trạng thái và ghim thao tác —01/12/2026
Approvals.tsx thêmNguồn(theoloạiyêucầuthật)/TrạngtháiChưaduyệt sauGhi chú. CSSminwidth1440/overflowautothanhcuộnngang, cộtThao tácstickyright0 cóbackgroundopaque/selected vàshadow. Khônggiảnguồnthiếtbị/chấmcôngcaphátsinh khikhôngcódữliệu. Browser verify-approval-sticky.mjs1440/360exit0: có2cột/scrollWidth>clientWidth/vịtrícộtactionkhôngđổi≤1px/checkselectionpartialfailuređạt. Ảnh1440đãxem; evidence docs/verification/approval-sticky-2026-12-01/results.json. Prettier/ESLinttargetedexit0,diffcheckexit0; typecheckđangchốt. KhôngAPI/schema/quyềnđổi.

Chốt bảngduyệtsticky01/12: npmrun typecheckexit0 sauchờ; khôngcòncheckđangchờ. Browser1440/360 vàảnhdesktopđãxem; Nguồn/Trạngthái/scrollngang/actionstickyđạt.

## Rà soát mobile/cache/load balance —01/12/2026
KếtluậnchưaMobileProductionReady/chưachứngminhchịutảitốt. Report docs/operations/MOBILE-READINESS-AUDIT-2026-12-01.md: APKdemo buildđược nhưngremoteVite/devHTTP+adbreverse, chưastartup/login/passkey/checkin/outfull/deviceUAT. iOSchưabuild/sign, associateddomains/camerapermissionthiếu; Googleclientcredentials/nativebrowserflowchưa, pushFirebase/APNsempty, releaseguardchưađủkhithiếuURL. KhôngclaimAPKpasslàreleasepass.
Cachecode: RedisreferenceTTL60/branchrevision/checkquyền/fallbackDB; APIprivate no-store/SWkhôngcachePII; static hashimmutableNginx. Compose2API/least_conn/cappedpool/RedisACLđãcóconfig nhưnglocalREDIS_URLempty/enginepipekhôngcó. composeconfigquietexit0; Docker version/psfailERR001, không2replicaruntime/loadbenchmark. DemoVitekhôngđiNginx nênkhôngtậndụngLBproduction.
Checks: SWnode5passed261ms; PGisolatedkhub_mobile_audit_test requestsecurity12passed1skipped79.57s/2deprecationwarnings, JUnit test-results/mobile-cache-audit.xml. Cachepermission/revision/fallback/rateatomicguardsđạt, realRedisskipkhôngTEST_REDIS_URL, khôngnóiRedislivepass. npmrunbuildTSqua→Vitetransforming chưahoànthành, dừngbuildsessionkhiRAM390MB(ERR026), khôngdistcũthaybằngchứng. Khôngthaycodehệthống/cache/nghiệpvụtrongreview; thứtựfixvàacceptance trongreport.

01/12thuiconduyệt: nútrow32pxthay38, iconCheck/X17pxthay20; Chưaduyệtmàucamvàng#d97706. Browsersticky1440/360exit0, diffcheckchốt; khôngAPIđổi.

01/12: lối mở từ biểu tượng Khub HRM Android/iOS hoặc PWA standalone chuyển các đường dẫn landing sang /login bằng redirect replace, giữ query/hash. Phiên hiện hữu được xử lý qua luồng đăng nhập hiện tại để vào /app. Web mở trong tab trình duyệt vẫn dùng landing. Kiểm diff App.tsx không báo lỗi whitespace. Chưa mở lại APK trên máy ảo trong lượt này.

01/12duyệtnút30x30: CSSwidth/minwidth/height/minheight30borderbox, hoverxanhlásáng#dcfce7/đỏsáng#fee2e2, active#bbf7d0/#fecaca giữiconđậm. Prettier/diffcheckexit0; browserfixturekhôngcórow nênchưaxácnhậnvisualstates, đãghisổlỗi.

01/12 theo mã người dùng: nền hover/active nút duyệt#00DD00, từchối#FF3333; giữ30x30px. Prettiercheck CSS vàdiffcheck.

01/12 bổsung: iconCheck/X dùngwhite khihover/active trênnền#00DD00/#FF3333, trạngtháithườnggiữiconđậm. CSSPrettiercheck/diffcheckexit0.

## Hoàn thiện mobile demo local —01/12/2026

Người dùng chọn chưa có HTTPS, làm demo local. Theo skill karpathy-thesis-planning, acceptance là bundle production qua loopback5175/ADB reverse origin5173, gzip/cache public assets, API no-store; Android retry lỗi tải và camera permission, release chặn thiếuURL/HTTP. App.tsx tách lazy các route quản lý; không đổi API/schema/quyền. Nginx thêm gzip/font cache7ngày. Có scripts serve-mobile-demo.mjs, run-cache-checks.ps1, check-mobile-readiness.py và hướng dẫn docs/operations/MOBILE-LOCAL-FINALIZATION.md.

Checks đã hoàn tất: npm --prefix frontend run lint exit0; Ruff readiness script exit0; node --test scripts/tests/mobile-pwa.test.mjs 5passed; native XML parse và PowerShell scripts syntax pass; git diff --check các file tracked thuộc task exit0. Server local verify-mobile-demo-server.mjs exit0: HTML200/no-cache, JS200/gzip/immutable/Vary, APIhealth200/no-store, missingasset404, POSTstatic405, traversal403. Evidence docs/verification/mobile-local-2026-12-01/server.json. Lượt servercheck đầu dùng nhầm /api/v1/health404, sửa theo actual /api/health, không thay API.

Build production đang chạy (tsc đã qua, Vite transforming), không dùng dist cũ làm kết quả mới. Android retry build lần đầu fail AAPT2 resource link khi freeRAM~550MB; nguyên nhân chưa xác minh, tránh build nặng đồng thời (ERROR-PLAYBOOK). APK cũ còn trên disk chưa phải artifact của thay đổi hiện tại. Docker/Redis/twoAPI chưa runtime test; Google native/push/iOS/WiFi thật chưa nghiệm thu.

01/12 phântrangtheoảnh: Approvals ghépselect20/trang+Tổngtrongpage-size-summary liềnviền, cụmnavigation36px/cell32/số56px khônggiãnrộng, khoảngcách10px; arrowdisabledxám#75869b/opacity1đậmhơn. Prettier/ESLinttargeted/diffcheckexit0. BrowserkhôngđếnUI vìCannot access lazy before initialization, chưa xácnhậntrựcquan; docs/operations/ERROR-PLAYBOOK.md đãghi.

## Icon launcher K dải lụa —01/12/2026
Android dùng lại ảnh gốc public/icons/khub-app.png cho foreground adaptive icon, đặt inset 8dp và nền cam gradient. Round và mặc định cùng asset. Android cũ dùng tile 512px. Build scripts/build-android-demo.ps1 thành công (1m36s, 126 tasks), adb install -r Success trên emulator-5554. Đã xem artifacts/khub-launcher-preview.png, launcher tròn giữ đủ nét K. Chưa kiểm tra mặt nạ vuông trên launcher thật.

Chốt checks demo local01/12: production build exit0/4728modules/24m59s. Main JS719.23kB/gzip210.21kB; AttendanceCamera1.639MB/gzip326.69kB lazy; cảnh báo >500kB và3module dynamic+static vẫn tồn tại, không gọi tối ưu hoàn toàn. Build snapshot không bao gồm mọi thay đổi đồng thời trong workspace. Android assembleDebug retry exit0/1m7s/126tasks, apksigner verify exit0, adb installSuccess/startOK; SHA2562EA1DD7117057D8D73E00523BC6484DC97C75A49C239C40419D5BA1F13968800 là bản trước sửa initialURL/login cuối. ReleasepreReleaseBuild bị từ chối đúng kỳ vọng với HTTPdemo, exit1 thông báo guard. Browser fixture đã sửa theo collection hiện tại, home360/390/1440 pass incoming/outgoing/error/nooverflow/noJSerror/noWrites. Evidence docs/verification/mobile-local-2026-12-01/browser/results.json; screenshot390 đã xem. Không claim fixture là login/checkin thật. Native screenshot launcherK và sauđóblank, CDP xácnhận landingDOM/nativeandroid; sửa initialserverURL/login để tách khỏi redirect frontend cậpnhậtđồngthời, buildcuốiđangchốt. Docker và WiFi thiết bị thật vẫn chưa nghiệm thu.

01/12 phântrangcompact: summary/navigationheight30px, control28px. Vạchngăntừngôdùnginsetshadow1px thayborderdễbịapprovalbuttonborder0ghiđè; gồm«|‹|page|›|». Prettiercheck/diffcheckexit0.
Chốt artifact cuối01/12 initialURL/login: scripts/build-android-demo.ps1 exit0 BUILD SUCCESSFUL53s/126tasks; run-android-demo.ps1 installSuccess/startOK; apksignerverifyexit0; SHA2561DFCBEA672A6A44B64CEED9EF5858E7EB1BC7A7D64211443B9B5167FB8AB87C4. Nativecoldstart được mở lại đểkiểmURL, chưaclaimloginE2E. Readiness release_https_originfalse/Firebasefalse đúnggiới hạndemo. Serverloopback5175/API8000 giữchạy. Browserhome3viewports/noJSerror/noWrites vàPWA5passed đãchốt. KhôngcầnngườidùngmuaHTTPSchodemolocal.

01/12sidebarcollapsed: theoảnh/yêucầumớiẩnapprovalbadge khi sidebar-collapsed; mởrộngbằngtogglethìruleẩnkhôngápdụngvàsốhiệnlạitheodata. Bỏbadgepositioncũ, khôngđổicount/API. Diffcheckexit0.

Chốt native coldstart cuối01/12: dùng Bridge.setWebViewClient và khởi động lại request đầu sau setup đã xử lý blank. assembleDebug exit0/1m22s/126tasks; apksignerverifyexit0; adbinstallSuccess/force-stop/startOK. Đãxem artifacts/khub-native-login-final.png: mànĐăngnhậphiệnđủlogo/form/nút, khôngcầntựreload hoặcCDPnavigation. Artifact cuối artifacts/KHub-Android-Emulator-Demo.apk SHA256643B3AE687643532CA0EBB203EDB3138F27ACBDE5A1D8C715F6523439F76DC03 thayhashtrước. Chỉnghiệmthustartup→loginUI, khônglogincredential/passkey/WiFithật. FinalPrettier/diffchecktargetedexit0. Manualsteps trong MOBILE-LOCAL-FINALIZATION.md, DockerEngine/realRedis/twoAPI/push/nativeGoogle/iOS vẫnchưachốt.

## Ngôn ngữ và thông báo phiên bản mobile —01/12/2026
Đăng nhập và Tài khoản dùng chung bốn lựa chọn locale lưu cục bộ. English dùng cờ Anh. Trung/Hàn có từ điển cho nhãn chính của đăng nhập, Tài khoản, thanh điều hướng và thông báo cập nhật. Chuỗi chưa dịch dùng tiếng Anh trong luồng đã nối từ điển. Các trang nghiệp vụ chưa có đầy đủ bản dịch. PWA cho hiện nút Cập nhật và chấm đỏ khi service worker mới chờ, chỉ kích hoạt/tải lại khi bấm. Vite gắn dấu build vào sw.js theo danh sách output. Không cập nhật APK qua cơ chế này. Typecheck lượt sau khi xóa biến thừa exit0, diff whitespace exit0, chưa chạy build production hoặc mô phỏng release trên thiết bị trong lượt này.

## Hỗ trợ chạy frontend từ terminal —01/12/2026
Xác nhận `frontend/package.json` có script dev Vite; root không có package.json nên lệnh npm tại root báo ENOENT. Ghi tái diễn ERR-092 trong [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#err-092-lệnh-check-frontend-chạy-nhầm-workspace-30112026). Kiểm tra: liệt kê package và đọc scripts, exit0. Hướng tiếp: chạy npm trong frontend hoặc dùng --prefix frontend; chưa chạy server trong lượt này.

## Form đăng nhập nhãn nổi —01/12/2026
Yêu cầu trực tiếp ảnh mobile: Email/Mật khẩu nhãn ở giữa khi trống, thu nhỏ12px/lên trong ô khi focus/cógiátrị/autofill; ô56px/font16px/bo9px, passwordclear/toggle vàCapsLock. Giữ login payload username/password, không giới hạn email-only để tránh phá tài khoản hiện hữu; đăng ký/MFA không đổi. Mobile nút xanh/Quênmậtkhẩu dưới submit/Google theoảnh, giữbrandKHub. Files Auth.tsx/auth-clean.css; App.tsx chuyểnReactimport trước lazy để sửa dev runtime TDZ đãtìm trongQA. Browser verify-login-floating.mjs390/360/1440 exit0: empty→focus→filled→blur→emptylabel, clear/toggle/height56/nooverflow; evidence docs/verification/login-floating-2026-12-01/results.json vàảnhfilled390đãxem. Lint targeted exit0, typecheck cuối đangchốt. KhôngbuildAPK/bundleproduction trongtaskUI; serverdemo5175 vẫn bundletrước. ERROR-PLAYBOOK ghi devimport/cwdchecks.
`nChốt floatingauth01/12: typecheckcuối exit0; browserrerun sauoverrideblue exit0 đủ3viewport; ảnhfilled390đãxem nútxanhđúng. Diffchecktargetedexit0. Khôngcòncheckđangchờ trongtaskUI.
01/12 chẩnđoán iPhoneLANlogin403: APP_ORIGINlocal chỉlocalhost5173, api.py rejectOrigintrướccheckpassword. Report lỗi trong ERROR-PLAYBOOK cuốifile; chưađổicấu hình/restart, chưatestthiếtbị. CầnoriginđúngURLLAN; khôngbỏkiểmCSRF.

01/12 sửa ERR-007 đăng ký mobile LAN: API dùng AUTH_ORIGINS chung cho auth, CORS và lỗi RequestGuard. APP_DEV_ORIGINS chỉ ở development, từng origin tường minh. Local thêm Wi-Fi 192.168.100.58:5173 và trusted host tương ứng. TestClient POST register-owner với DB stub không ghi dữ liệu: LAN/localhost tới nhánh email đã tồn tại 409; origin lạ/thiếu 403. Ruff và diff check qua. API đang chạy tại 8000 trả preflight 400 theo môi trường cũ; cần khởi động lại tiến trình từ terminal sở hữu để nạp .env. PID listener không xác minh được qua CIM nên chưa dừng.
01/12 iPhoneLANenabled: web/login+apihealth200 at192.168.100.58:5173; existingexplicitAPP_DEV_ORIGINS includesLAN andlocalhost. Restart staleAPIworker11892 (parent31344gone) via scripts/run-local.ps1, newAPI19520session71127 startupOK. ThroughLANproxyrefresh LAN/local401sessionexpired (originaccepted), untrustedorigin403stillblocked. No fakecredentiallogin/no productionconfigchanged. User openSafari http://192.168.100.58:5173/login on sameWiFi and reload. HTTPdemo doesnotprovepasskey/camera securecontext on iPhone.

01/12 kiểm backend khi chạy trùng: 8000 đang được Uvicorn KHub PID19520 giữ. OPTIONS đăng ký chủ cơ sở từ origin Wi-Fi trả200 và đúng allow-origin trên backend live. Không tạo tài khoản thử thật.

01/12: máy ảo đơ, adb shell HOME ban đầu treo. Cold boot flutter_emulator không wipe thành công, Android nhận Home trở về launcher. Log ghi Google Play Services ANR khi boot; Khub MainActivity hiển thị sau 37,5s. ADB reverse 5173→5173. CDP xác nhận /login có portal-floating-label và thao tác touchStart/touchEnd focus ô login. Bản dist cũ trên 5175 chưa rebuild do RAM thấp. Playwright locator.tap không hỗ trợ context CDP hiện tại, dùng Input.dispatchTouchEvent thành công.

01/12: sửa nhãn nổi ô đăng nhập bằng focus-within trên label và tách selector autofill để WebView không bỏ cả quy tắc focus khi không hỗ trợ pseudo-class. Nhãn nổi 12px khi focus hoặc đã nhập. Kiểm diff whitespace file CSS exit0, chưa xác nhận trên thiết bị.

## Đồng bộ bảng mọi mục chờ duyệt —01/12/2026
Theoảnhuser: mọi mục con đều dùng filter/table/empty/pagination dù có yêu cầu haykhông. Approvals.tsx bỏapproval-unavailablecard; query vẫn chỉenabled cho category cóbackendkind, rows/total0 khi chưa cókind đểkhônglộ dữliệucategorykhác; Lọc dùngđược mọi mục. Giữ phânquyền/endpoint/duyệtthật, khônggiảlập yêu cầu hoặcchứngnhận module chưa cóbackendđãhoànthành. Browser verify-approval-empty-all.mjs18categories×1440/390exit0: headers/empty/pagination/filterenabled/noJSerror, ảnhdesktopđãxem. Evidence docs/verification/approval-empty-all-2026-12-01/results.json. Targetedlint/diffcheckexit0, typecheck vàpopulatedregressionđangchốt.
`nChốtbảngmọimục01/12: typecheckcuốiexit0; regressionpopulated1440/360exit0 selectall/indeterminate/pageReset/partialfailure/retryFailedOnly/noJSerror; diffcheckexit0. Khôngcòncheckđangchờ.

## 01/12/2026 — Tài khoản web trắng màn hình khi thiếu randomUUID

Edge 390 px với API fixture và randomUUID bị tắt tái hiện PROFILE_MISSING, lỗi crypto.randomUUID is not a function lúc render MobileAccount. Chỉ tạo khóa gửi góp ý lúc submit bằng getRandomValues, giữ khóa khi retry và xóa sau thành công. Đọc tùy chọn có fallback khi storage bị chặn. Chạy lại fixture cùng điều kiện: PROFILE_VISIBLE, FEEDBACK_OK, NO_PAGE_ERRORS, exit 0. Chưa xác nhận trên điện thoại thật.

01/12/2026: bỏ thanh quay lại chung ở /tasks/mine cho nhân viên vì PersonalTasks đã có nút quay lại trong header. Kiểm tra diff whitespace qua.

01/12/2026: căn giữa icon máy ảnh trên avatar Trang chủ. Quy tắc nhãn chi nhánh trước đó áp nhầm display block và margin-top lên huy hiệu. Thu hẹp selector về nhãn chi nhánh. Kiểm tra diff whitespace qua, chưa đo trên thiết bị.
01/12/2026: bảng đổi ảnh Trang chủ trượt từ đáy, hai dòng trắng chữ đen với vạch xám. Chọn ảnh hợp lệ tự lưu và đóng bảng. Lỗi ảnh vẫn hiện khi cần. Kiểm tra diff whitespace.

01/12/2026: bảng đổi ảnh tập trung focus vào vùng hộp thoại khi mở thay vì tự focus ô chọn tệp đầu tiên. Viền điều hướng vẫn có khi focus bàn phím. Hai dòng tiếp tục mở trình chọn tệp ảnh của thiết bị. Kiểm tra diff whitespace, chưa xác nhận hộp quyền trên điện thoại.
Kiểm tra Edge 390px có cảm ứng qua API fixture: focus trên bảng, không viền, hai dòng đều mở file chooser. TypeScript và ESLint qua. Hộp cấp quyền hệ điều hành chưa kiểm tra trên thiết bị thật.

01/12: căn giữa cụm chữ trong nút Chấm công trang chủ mobile bằng hai cột biên đối xứng, tăng tiêu đề lên 23–29px và dòng phụ lên 12px. Diff whitespace qua. Chưa kiểm tra trên thiết bị.

01/12: Tin nhắn vận hành đưa bộ lọc lên một hàng cuộn ngang, thêm Chưa đọc, Đã đọc, Vào ca, Ra ca/kết thúc ca và Bổ sung công từ dữ liệu feed hiện có. Thẻ gọn hơn, toàn thẻ là link và bỏ hàng thao tác. Mở thông báo chưa đọc gửi PATCH hiện có rồi làm mới cache. Prettier, ESLint file và diff whitespace qua. Chưa kiểm tra cảm ứng.

01/12: sửa tin vận hành mở cả danh sách vì bấm thẻ chuyển theo href của nguồn. Bấm thẻ giờ chọn đúng một bản ghi và mở màn chỉ đọc, header quay lại bộ lọc đang dùng. Trang Thông báo mở nội dung từng thẻ bằng hộp thoại chỉ đọc. Hai nơi giữ API đánh dấu đã đọc và đồng bộ cache. Thẻ tin dài có preview hai dòng, chi tiết giữ nguyên nội dung.

Kiểm tra sửa chi tiết thông báo: ESLint bốn file, npm run typecheck và git diff --check phạm vi trang đều exit0. Chưa xác nhận trên điện thoại.

01/12: Trang chủ mobile hiển thị các ca đang diễn ra và sắp tới đã công bố thành thẻ riêng, có tên, giờ Việt Nam, ngày và ghi chú. Nhiều ca cuộn ngang; trang cho cuộn dọc khi có dải ca. API hiện chưa có ghi chú ca nên hiện dấu gạch. Diff whitespace qua, chưa thử trên thiết bị.

01/12: thêm AccessError với ảnh Khub, mã lỗi và nút quay lại. Đường dẫn con xác thực sai và route không khớp trong workspace hiển thị 404. Mật khẩu sai và MFA vẫn xử lý tại form, API login 404/5xx/lỗi mạng mở màn riêng. ESLint các file liên quan và diff whitespace qua. Chưa nghiệm thu trên thiết bị.

01/12: chuông thông báo web có hai tab Từ hệ thống và Yêu cầu nhân viên, chỉnh độ tương phản tiêu đề và mục. Tab yêu cầu gom số chờ duyệt theo quyền và thông báo yêu cầu dịch vụ có event_key theo bản ghi/người nhận, nhận diện cả nội dung cũ. Bỏ câu Không có thông báo khác. Tái dùng hộp thư hệ thống hiện có. ESLint App.tsx, Ruff và diff whitespace qua. Chưa xác nhận trên trình duyệt.

01/12: nút Tin nhắn cạnh chuông trên web mở menu gọn có tìm theo tên, hội thoại gần đây, tin mới, nhóm, kênh và Xem tất cả. Các lựa chọn chuyển tới vùng nội dung Tin nhắn của workspace, giữ sidebar, không mở overlay toàn màn hình. Tái dùng API hội thoại và cache hiện có. ESLint, typecheck và diff check qua. Chưa đo trực quan trên trình duyệt.

01/12: hai bộ lọc thông báo web dùng chung thanh bo góc với nền xanh trượt 200ms, tắt animation theo reduced motion. Tiêu đề 17px, nút và nội dung 13px, thời gian 11px. Giữ họ font ứng dụng. Diff whitespace qua, chưa kiểm tra trình duyệt.

01/12: chuông thông báo trên web dùng các hàng riêng với đường phân cách, biểu tượng theo nhóm nội dung và tiêu đề/số yêu cầu ở hai dòng. Nút dấu tích đôi dùng PATCH /notifications/read-all hiện có và làm mới cache. Số yêu cầu chờ duyệt vẫn phản ánh nghiệp vụ, không bị xóa do đánh dấu đã đọc. ESLint App.tsx và diff whitespace qua. Chưa kiểm trực quan trên trình duyệt.

01/12: màn trạng thái Khub thay lỗi hồ sơ toàn màn hình trong App. Phân biệt lỗi mất mạng, 401/403, 404, máy chủ và bảo trì. Nút Thử lại gọi lại truy vấn, nút về cơ sở gốc chỉ hiện cho 403/404. Mở /maintenance để xem giao diện. VITE_KHUB_MAINTENANCE=1 lúc build bật trang toàn web, mặc định tắt. ApiError code MAINTENANCE ở truy vấn hồ sơ dùng màn bảo trì, 503 thông thường vẫn là dịch vụ tạm không khả dụng. ESLint và diff whitespace qua. Chưa kiểm tra bằng trình duyệt.

01/12 tiếp: Edge Playwright fixture 360px và 1440px xác nhận /maintenance, /login/missing và /employee/messages khi API trả 503 đều hiện đúng tiêu đề, không tràn ngang. Bấm Thử lại ở màn 503 và kiểm tra màn tiếp tục báo lỗi khi API fixture vẫn trả 503. Exit0.

01/12 webloading: CoffeeLoading không render ly nữa; thay bằng RibbonLoadingMark biểu tượng dải gập thành K, dùng compact112px thường/240px full và mobile330px. Giữ role status/label/progress và thời gian flow. Prettier/ESLintexperience/typecheck exit0; chưa browser visual riêng lượt này.
## Ảnh đại diện trang chủ và tài khoản —01/12/2026

Sửa đồng bộ avatar mobile: trang chủ và tài khoản dùng chung `khub-home-images:{userId}`; cập nhật cùng tab qua custom event, tab khác qua `storage`. Prettier và `npm run typecheck` frontend exit0. Chưa chạy browser/device visual review.

## Tạo nhóm tin nhắn —01/12/2026

Mở rộng luồng `EmployeeMessages` và `/mobile/conversations` để tạo nhóm với tìm theo ID/tên, lọc bộ phận, checkbox chọn thành viên, chọn tất cả, ảnh đại diện tối đa 2MB và quyền riêng tư riêng tư/công khai. Nhóm lưu `privacy` và `avatar_url`, migration `0049_conversation_privacy_avatar.py`; danh sách hội thoại trả hai trường này. Frontend `npm run typecheck` exit0, backend `python -m compileall -q app migrations` exit0 và `git diff --check` với `cr-at-eol` không có diagnostic. Chưa kiểm tra trực quan trình duyệt và chưa chạy migration trên database thật.


01/12 bổ sung đồng bộ avatar: Account đọc fallback khóa avatar riêng của phiên cũ, Home ghi đồng thời khóa riêng và object ảnh mới. Typecheck, ESLint hai trang và diff check exit0. Chưa xác nhận browser/thiết bị; xem mục ảnh đại diện trong ERROR-PLAYBOOK. Không thay API/DB; ảnh vẫn lưu local theo thiết bị.

## Công tắc giao diện trắng/đen —01/12/2026

Thay Màu nền trong Tài khoản → Cài đặt → Giao diện bằng nút gạt role=switch: trắng hiện Sun, đen hiện Moon; hỗ trợ bàn phím/focus và reduced motion. Lưu lựa chọn theo tài khoản; giá trị warm/neutral cũ trở về trắng. Thêm màu tối cho shell/header/nav, thẻ đồng hồ và vùng tài khoản/modal. File: MobileAccount.tsx, EmployeeMobile.tsx, employee-account.css, employee-mobile.css. Prettier đã chạy; git diff whitespace phạm vi bốn file exit0. Typecheck/ESLint đang xác nhận. Chưa nghiệm thu trực quan toàn bộ trang/thiết bị. Lỗi tra cứu glob Windows ghi bổ sung ERR-017 trong ERROR-PLAYBOOK.

Xác nhận cuối lượt: npm run typecheck và ESLint MobileAccount.tsx/EmployeeMobile.tsx hoàn tất exit0; git diff --check bốn file giao diện exit0. Chưa chạy browser/device visual review.
01/12: Tài khoản mobile dùng useSyncExternalStore để đọc ảnh ngay khi đổi người dùng và khi trang chủ lưu ảnh. npm --prefix frontend run typecheck exit 0. Chưa thử trên máy ảo. [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md).
01/12/2026: hoàn tất form tạo nhóm với tìm theo tên/mã/ID, lọc chi nhánh được cấp quyền và bộ phận, chọn tất cả kết quả tối đa 49 người, ảnh nén 128 px, quyền riêng tư và cài đặt đổi quyền/ảnh cho người tạo. Migration 0049 local exit 0. PostgreSQL test_employee_mobile.py -k group_privacy: 1 passed, 7 deselected. Ruff và diff check qua. Chưa xác nhận thao tác giao diện trên điện thoại.

## Hoàn thiện tạo và quản lý nhóm tin nhắn — 01/12/2026

EmployeeServices hỗ trợ tìm ID/mã/tên kể cả không dấu, lọc chi nhánh và bộ phận, giữ lựa chọn khi tìm/lọc và chọn tất cả kết quả trong giới hạn 49 người. Chủ cơ sở chọn chi nhánh đang sở hữu và có thể mở lại nhóm từ danh sách theo chi nhánh. API dùng chi nhánh đã được xác thực cho tạo/đọc/gửi/sửa. Ảnh JPG/PNG/WebP tối đa 2 MB được xử lý thành JPEG nhỏ, hiển thị trong danh sách và cuộc trò chuyện. Riêng tư là mặc định. Công khai cho người đủ điều kiện trong chi nhánh xem/gửi tin. Chỉ người tạo chỉnh riêng tư và ảnh.

PostgreSQL suite scripts/run-mobile-services-tests.py: 8 passed, 2 cảnh báo dependency, 133.48 giây. Ca mới xác nhận ảnh lưu và gỡ được, người chưa được thêm có thể xem/gửi khi công khai, không được xem/gửi khi chuyển riêng tư, thành viên vẫn đọc được, người khác không sửa được và chi nhánh khác bị chặn. Local khub đã upgrade 0049 → 0050 và xác nhận ràng buộc visibility cùng quyền UPDATE hai cột cho khub_app. Sổ lỗi [ERR-097/098](../docs/operations/ERROR-PLAYBOOK.md#err-097-tạo-nhóm-không-tải-được-ảnh-và-migration-sai-revision-01122026).

Edge 390px với fixture owner xác nhận chọn chi nhánh khác, lọc bộ phận/mã, chọn tất cả kết quả, tải ảnh, tạo nhóm và lưu quyền/gỡ ảnh, không tràn ngang. Typecheck, ESLint targeted, Prettier, Ruff và diff check đều qua. OpenAPI local cổng 8000 đã có route cài đặt nhóm. Browser dùng dữ liệu giả lập, quyền backend kiểm riêng bằng PostgreSQL.

## Chọn ca check-in mobile trong khung —01/12/2026
Thay select native trong AttendanceDevice bằng nút disclosure có ChevronDown, danh sách ca dọc trong normal flow và dấu chọn; chọn xong đóng danh sách và trả focus về nút. Giữ chosenShift/API chấm công và khóa chọn khi đang làm/busy. CSS trong employee-mobile.css. Prettier, ESLint targeted và diff check exit0; TypeScript đang chạy. Chưa xác nhận trực quan trên thiết bị. Evidence: docs/operations/ERROR-PLAYBOOK.md (mục chọn ca check-in mobile).

Xác nhận cuối chọn ca mobile: npm run typecheck exit0. Chưa chạy browser/device review.


## Kiểm tra ảnh lỗi đăng nhập —01/12/2026

ERR-007: kiểm tra runtime qua urllib POST refresh và login (proxy Vite5173), localhost:5173 và 192.168.100.58:5173 đã qua origin guard; login dùng tài khoản mô phỏng không tồn tại trả401, nguồn lạ trả403 đúng bảo vệ. Không sử dụng credential trong ảnh, không đổi tài khoản/cấu hình. Chưa xác nhận URL trình duyệt người dùng hoặc đăng nhập thật. Tiếp theo: mở URL local/LAN được phép và đối chiếu URL nếu lỗi còn. Evidence command/result tại [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md).


## Xác định lỗi URL desktop —01/12/2026
CUA Edge xác nhận URL thực 192.168.32.1:5173 (adapter VMware VMnet8) không nằm origin allowlist, gây ERR-007. Đã chuyển tab về localhost:5173/login và xác nhận form hiển thị. Chưa submit đăng nhập thật; không đổi phần điện thoại. Evidence tại ERROR-PLAYBOOK ERR-007 desktop01/12.


## Chỉnh khung chọn ca check-in —01/12/2026
Theo yêu cầu trực tiếp: AttendanceDevice và employee-mobile.css gom trigger/danh sách ca vào chung viền; chọn ca cập nhật trigger/thu danh sách và focus về trigger. Bỏ dòng chưa có ca được công bố ngoài picker. Nút đóng modal check-in/out không viền đỏ, hover trung tính, giữ focus bàn phím xanh. Tên Wi-Fi chỉ từ native readCompanyWifi của kết nối thực, bỏ fallback tên mạng cấu hình cơ sở; web không đọc được SSID hiển thị chưa đọc được. Không thay guard/proof/backend.
Prettier, ESLint AttendanceDevice, npm run typecheck và focused diffcheck exit0. Edge fixture360/390 xác nhận mở/chọn/đóng, cùng wrapper, close border0px, không lấy tên mạng cấu hình làm mạng đang kết nối, không pageerror. Evidence docs/verification/checkin-picker-2026-12-01/results.json và picker-390.png (đã xem). Chưa UAT Wi-Fi native thật; không dùng fixture để xác nhận SSID thiết bị.


## Check-in giữ vị trí khi xổ ca —02/12/2026
AttendanceDevice bỏ dòng chưa có passkey và link thiết lập trong sheet; focus ban đầu vào container. CSS nút X nền trong suốt cả hover, border0, giữ vùng bấm44px. Sheet chiều cao cố định87dvh mobile (desktop min760px/viewport) nên mở options chỉ đẩy nội dung phía dưới, không kéo top/trigger lên. Edge fixture360/390: triggerY249.5 trước/sau mở, modalY117 trước/sau; chọn ca cập nhật/đóng và giữ vị trí, X border0/background transparent, không passkeytext/pageerror. Evidence docs/verification/checkin-stable-2026-12-02/results.json và expanded-390.png đã xem. Prettier/ESLint/focused diffcheck exit0; Typecheck kết quả ghi bổ sung sau. Không đổi proof/passkey backend hoặc điều kiện cho phép chấm công.
Check-in 02/12: npm run typecheck kết thúc exit0; Prettier, ESLint, browser fixture và focused diffcheck đều qua.


## Danh sách ca nổi một lớp —02/12/2026
Người dùng đính chính: xổ xuống overlay, không chiếm khoảng cách. CSS picker frame relative, options absolute top100% z-index5 nền trắng/bóng nhẹ, không clip; trigger và dữ liệu bên dưới giữ vị trí. Edge fixture360/390 pass: triggerY249.5 không đổi, WiFiY314.5 trước/sau mở; options nổi đúng dưới trigger và nhận hit-test phía trên Wi-Fi, chọn ca cập nhật/thu lại, pageerrors rỗng. Prettier exit0; CSS-only không sửa TypeScript/backend. Evidence docs/verification/checkin-floating-2026-12-02/results.json, expanded-390.png đã xem.


## Check-in bỏ nhãn/đường kẻ và sửa bo góc —02/12/2026
Bỏ nhãn Ca làm việc phía trên trigger, header check-in không border dưới; trigger kế thừa radius10px từ frame để nền trắng không che góc. Accessibility name dùng home-shift-value. Edge fixture360/390 xác nhận đủ4radius10px, không label/headerborder, chọn ca đúng và dropdown vẫn overlay không đẩy Wi-Fi, không pageerror. Đã xem closed-390.png. Evidence docs/verification/checkin-corners-2026-12-02/results.json. Prettier/ESLint/focused diffcheck exit0; typecheck đang chờ. Không backend/schema thay đổi.
Check-in bo góc02/12: npm run typecheck kết thúc exit0.


## Nút đánh dấu tất cả đã đọc trên web —02/12/2026
Người dùng làm rõ chỉ nút read-all. CUA thực panel có0unread nhưng chuông chấm theo2approvalpending; nút bị disabled vì0unread. App.tsx tách badge unread khỏi pending, cho read-all khi tải danh sách thành công, feedback updated0/thành công/lỗi và retry danh sách. Không đổi mở chi tiết/route/backend, không duyệt yêu cầu. scripts/verify-notification-read-all.mjs fixture Edge1440/1024 pass markall, updated0, pending links giữ nguyên, lỗi503/retry,3PATCH mong đợi, không pageerror. Evidence docs/verification/notification-read-all-2026-12-02/results.json. Prettier/ESLint/diffcheck exit0; typecheck kết quả bổ sung sau. Không thực hiện read-all trên dữ liệu người dùng.
Read-all web02/12: npm run typecheck cuối exit0.

## Thông tin cá nhân chủ cơ sở trên web —02/12/2026
Sửa ERR-099: AccountMenu đi /account/profile thay /profiles quản lý nhân viên. PersonalProfile.tsx + personal-profile.css tạo cột danh tính và hai tab theo ảnh; Công việc gồm toàn bộ các phần ảnh2–5 trong một trang cuộn. App.tsx thêm lazy route/tiêu đề. Bảo mật giữ route riêng. Dữ liệu me và /mobile/own-profile chỉ khi có employee_id; không sao chép PII từ ảnh, không lưu localStorage giả, không tạo employee cho owner. Owner không có employee liên kết hiện trường thiếu rõ ràng; chưa bổ sung persistence hồ sơ owner độc lập. Đây là lát cắt thiết kế chỉ đọc theo yêu cầu, không triển khai mới tax/insurance/face recognition. Chưa nghiệm thu trực quan bằng browser trong lượt này. Tiếp: đối chiếu trực quan desktop/mobile và xác định nguồn dữ liệu owner nếu cần chức năng chỉnh sửa. Evidence và kiểm tra tại ERROR-PLAYBOOK ERR-099.
Kiểm chứng trang cá nhân web: npm run typecheck exit0; ESLint targeted exit0; Prettier và focused diffcheck exit0. TS18048 lượt đầu đã sửa (ERR-099). Chưa kiểm chứng trực quan browser.

## Chủ cơ sở mobile — WiFi đầu vào, form và trang chủ 02/12/2026
Yêu cầu trực tiếp ba ảnh: mở notice khi owner vào home mobile và branches.wifi_configured=false, hai nút Quay lại/Cấu hình WiFi; form SSID/MAC/clear/capture/Lưu; PUT thành công mới về /app kèm banner dữ liệu tài khoản thật. Dashboard.tsx, AttendanceWifi.tsx, attendance-wifi.css và owner-morning.svg. Native dùng readCompanyWifi hiện hữu; web hướng dẫn nhập thủ công. Giữ API/version/RBAC, không schema hay dữ liệu mẫu. Font SF Pro Display theo tên hệ thống, chưa có file font để bảo đảm Windows/Android giống iOS. Không sao chép PII/logo iPOS. Các chỉ số chưa có projection dùng —, không giả số0. Cảnh nền SVG dựng theo hình tham chiếu, chưa khẳng định trùng pixel.
Kiểm chứng: scripts/verify-owner-mobile-wifi.mjs Edge360/390 pass mở notice/form/singlePUT/trở home/banner/nooverflow/no pageerrors. Evidence docs/verification/owner-mobile-wifi-2026-12-02/results.json và ảnh; đã xem notice390/form390. npm run typecheck exit0; ESLint targeted, Prettier và focused diffcheck exit0 (lượt format cuối đang chốt). ERR-092 tái diễn sai working directory đã sửa bằng chạy lệnh file tại root. Chưa kiểm chứng native permission/thiết bị thật; backend contract không đổi. Tiếp: đối chiếu iOS thực và font SF đã cấp phép nếu cần đóng gói.

## Form cập nhật và lịch sử cá nhân owner —02/12/2026
PersonalProfile/Editor/fields/CSS thêm nút từng khối, modal cập nhật dữ liệu thật, lịch sử sự kiện; font SF Pro Display local/system fallback, layout desktop1000px/address3col và mobile1col. API profiles.py + AccountProfile/models.py + migration0051: owner self-only, serialize first insert, version409, validation/field whitelist và audit không PII. Local đã upgrade0051 và kiểm quyền runtime SELECT/INSERT/UPDATE true; không seed/copy thông tin ảnh.
PostgreSQL scripts/run-account-profile-tests.py:1passed10.65s,2dependencywarnings; xác nhận403employee, invalid422, stale409, dữ liệu merge/đọc lại/history, isolation record khác, không tạo employee owner. Browser scripts/verify-personal-profile.mjs: Edge1440/390 pass save/history/6workdialogs/error giữform/nooverflow/no pageerrors; fixture không ghi account thật. Evidence docs/verification/personal-profile-2026-12-02/results.json, editor-1440.png đã xem. Ruff targeted exit0; ESLint sau tách constants không lỗi/cảnh báo; TypeScript đang xác nhận cuối. ERR-100 ghi lỗi locator/testsetup đã sửa.
Giới hạn: khối attendance/documents/contract/salary lưu ghi chú hồ sơ, chưa nối editor nghiệp vụ/upload; định danh mới số/ngày cấp; activity chỉ cập nhật hồ sơ từ tính năng mới. Không dùng metadata này để cấp quyền/tính lương. Tiếp: nghiệm thu bằng phiên owner thật và mở rộng liên kết module nếu yêu cầu.
Xác nhận cuối form owner02/12: TypeScript exit0; ESLint targeted exit0 sau tách constants; Ruff exit0; browser sau chỉnh footer chạy lại pass1440/390. SF Pro Display cần có trên máy, fallback system. Chưa thao tác lưu dữ liệu thật bằng phiên owner.

## Số đếm yêu cầu sidebar ổn định —02/12/2026
ERR-101: chuyển .approval-dot + sidebar alignment từ CSS route lazy approvals-inbox sang sidebar-layout.css đã import global trong main.tsx. Badge nền đỏ/chữ trắng không phụ thuộc từng mở trang approvals; giữ số từ API. Focused diffcheck exit0. CSS-only; không thay TypeScript/backend. Nghiệm thu trực quan reload/chuyển trang thực còn cần xác nhận.

02/12/2026: theo yêu cầu trực tiếp, đổi riêng nhãn sidebar route /employee/requests từ Yêu cầu nhân viên thành Nhân viên trong App.tsx. Không đổi route/chức năng/tab thông báo. Kiểm tra source và focused diffcheck exit0.

02/12/2026: tab Lịch sử hoạt động theo ảnh mới gồm4card thử việc/thay đổi lương/chi nhánh/bộ phận; emptyillustration SVG inline và nhãn giữa, card268px desktop/240px mobile. Giữ audit cập nhật hiện có trong details Nhật ký cập nhật hồ sơ bên dưới. Nguồn bốn lịch sử nghiệp vụ owner chưa có, đây là UI empty-state, không giả history từ ghi chú metadata. Không đổi API/DB. Browser/check kết quả bổ sung cuối.
Xác nhận lịch sử4khối: ESLint targeted và npm run typecheck exit0. Edge fixture1440/390 pass4cards, nhật ký thu gọn mở được, khôngoverflow/pageerror; regression lưu/form qua. Evidence docs/verification/personal-profile-2026-12-02/history-1440.png, history-390.png và results.json. Không testDB mới vì chỉ đổi trình bày.

## Sửa menu đáy owner mobile —02/12/2026
ERR-102: chuyển nav khỏi Dashboard/route-scene sang shell owner, CSS global trong sidebar-layout.css; NavLink active đúng mục, safe-area và khoảng trống nội dung. Không đổi API/quyền. Prettier, TypeScript và ESLint targeted exit0; git diffcheck exit0. Edge ngoài sandbox scripts/verify-owner-bottom-nav.mjs exit0: 360/390px chuyển cả4mục, scroll, reload vẫn hiện, bottom=844 khớp viewport844 và hit-test pass, không pageerror. Evidence docs/verification/owner-bottom-nav-2026-12-02/results.json. Chưa UAT điện thoại thật.

## Tác vụ chủ cơ sở theo5ảnh —02/12/2026
OwnerTasks.tsx/owner-tasks.css/owner-task-items.json + Tasks.tsx: hub mobile13nhóm57mục, thứ tự ảnh, icon gốc qua CSS sprite tại public/task-reference, header sticky/tìm kiếm không dấu/empty/list-grid/help/home. Link nghiệp vụ hiện có; danh sách công việc /tasks?view=work, subscription dùng branchID thật, lịch sử thao tác hiện giới hạn nguồn từng module thay fake audit. Không thay API/permission/schema; desktop/employee giữ màn công việc. SF Pro Display ưu tiên local/system, chưa có tệp font để đóng gói.
Kiểm chứng scripts/verify-owner-tasks.mjs Edge360/390/430 và1440 exit0: đúng13nhóm57mục, khôngoverflow/pageerror, tìmWiFi/empty, list-grid, helpEscape, mởwork/quayhub/reload, desktop vẫn taskdirectory. Evidence docs/verification/owner-tasks-2026-12-02/results.json; đã xem top390 và cấu hình390. Prettier, npm run typecheck, ESLint targeted, git diffcheck exit0. Lượt cuối tăng vùng bấm header44px đang kiểm lại. Chưa UAT iOS/font thực; không claim pixelperfect100%. ERR017 tra cứu glob đã ghi sổ.

Tác vụ owner xác nhận cuối: tăng vùng bấm header44×44px; Edge360/390/430/1440 chạy lại exit0. Prettier check sau write exit0 và diffcheck exit0. Đã xem ảnh cấu hình và trang đầu390; font fallback trên Windows chưa phải SF bản đóng gói.

## Đồng bộ Tài khoản mobile quản lý —02/12/2026
ERR-103: App owner bottom nav trỏ /employee/account, route dùng chung MobileAccount cho owner/employee kể cả can_manage_branch; admin riêng. Shell manager-account-shell scoped mobile 700px ẩn chrome desktop/footer và giữ khoảng trống bottomnav. MobileAccount owner mở hồ sơ /account/profile; employee/manager dùng ownprofile như cũ; nút back fallback /app cho quản lý. Không đổi API/quyền/schema.
Edge fixture scripts/verify-manager-mobile-account.mjs: owner/employee quản lý/employee thường tại360/390 đều pass accountrows/languagepanel/profilescope/nooverflow/no pageerror; owner active nav đúng. Evidence docs/verification/manager-mobile-account-2026-12-02/results.json và owner-390.png đã xem. Typecheck/ESLint targeted exit0 trước chỉnh back fallback (prop hiện hữu). Không thao tác đăng xuất/lưu thông tin thật, chưa UAT thiết bị thật.


## WiFi thủ công Safari và hoàn thiện source iOS —02/12/2026
Theo yêu cầu: AttendanceWifi.tsx phân biệt web/native, Safari nhập SSID/BSSID thủ công với hướng dẫn nguồn router và tránh MAC WAN/LAN/iPhone. Giữ validation, version/API/RBAC; nút native loading/disabled trong lúc đọc. Swift plugin kiểm dịch vụ vị trí, timeout30s, chống đọc trùng callback, từ chối BSSID redacted. Không thay proof/GPS/passkey hoặc cho nhập tay mạng để vượt chấm công. Tọa độ/chính sách hiện có giữ nguyên, không thêm Google Maps provider.
Kiểm chứng: npm run typecheck + ESLint AttendanceWifi.tsx exit0; fixture Edge360/390 lần đầu exit0 (singlePUT, quayhome, nooverflow/pageerrors). Xem ảnh phát hiện ERR-104 nútLưu bị navche; CSS đã nâng nút lên trên nav/safearea, đang xác nhận fixture cuối. Hướng dẫn Windows→Mac/signing/install trong docs/operations/MOBILE-WIFI-ATTENDANCE.md. Chưa compile Swift/Xcode hoặc test iPhone thật, không gọi iOS hoàn tất nghiệmthu. Không migration/backend mutation/dữ liệu thật. Tiếp: build trên Mac với HTTPS/signing thật, kiểm permission/WiFi/GPS/passkey trên iPhone.
Xác nhận cuối: fixture Edge360/390 sau sửa ERR-104 exit0; đã xem ảnh390 nút Lưu nằm đầy đủ phía trên menu đáy. ESLint targeted và focused diffcheck exit0. ERR-104 đã xác nhận sửa bằng ảnh, chưa UAT Safari/iPhone thật.

## Header Tin nhắn owner theo nhân viên —02/12/2026
EmployeeServices.tsx giữ chung header/actions hiện hữu, Home owner/manager về /app và employee thường /employee. employee-mobile.css scope owner mobile ẩn topbar/pageheading/footer, padding giống employee, bỏ animation route để sticky theo viewport; menu đáy giữ. Không đổi API/quyền/schema. Fixture scripts/verify-owner-message-header.mjs Edge owner/employee360/390 exit0: tìm kiếm/gópý/lịchsửyêucầu/back/tinvậnhành/readall visible/Home đúng/sticky/nooverflow/no pageerror; chưa gửi tin hoặc góp ý thật. Evidence docs/verification/owner-message-header-2026-12-02/results.json; đã xem owner390. Prettier và diffcheck exit0; TypeScript/ESLint đang chờ.

Header Tin nhắn xác nhận cuối: npm run typecheck và ESLint EmployeeServices.tsx exit0. Chưa UAT điện thoại thật.

## Ảnh đại diện và vùng tên quản lý mobile dùng luồng user —02/12/2026
Bổ sung ERR103: MobileAccount owner không navigate desktop/profile nữa, vùng tên mở modal mobile chung Cá nhân/Công việc/Lịch sử. Avatar mở switch panel chung. Owner ownprofile adapter dùng /account/profile, history /account/profile-history; sửa basic/additional lưu PUT owner API với version, không POST profile-requests và không gọi ownemployee/status nếu owner. Employee/manager giữ pipeline employee. Home trong profile về /app cho manager. Không đổi backend/quyền/schema.
Edge fixture owner/manager/employee360/390 pass avatar panel/name profile/3tabs giữ URL mobile/nooverflow/no pageerrors; ảnh owner-profile-390.png đã xem. Evidence docs/verification/manager-mobile-account-2026-12-02/results.json và scripts/verify-manager-mobile-account.mjs. Kiểm saveowner thêm đang xác nhận; Typecheck/ESLint kết quả bổ sung cuối.
Xác nhận cuối avatar/name owner: npm run typecheck và ESLint MobileAccount exit0; Edge fixture cả6 trường hợp exit0, owner editadditional→PUT/account/profile/additional→feedback đã lưu, không /profile-requests; focused diffcheck exit0. Chưa lưu dữ liệu user thật.

## Bổ sung cuối home owner và chi tiết công/lương —02/12/2026
Dashboard dùng OwnerHomeTotals/OwnerBranchSummary và owner-branch-summary.css: thẻ công/lương/quỹ, kỳ tháng, liên kết2màn chi tiết theo3ảnh. Nguồn /attendance/work, /payroll paginated, /hr-reports/fund và punctuality hiện có. Lương gồm phiếu nháp/chốt hiện có, không tính người chưa có phiếu. Phụ cấp/KPI/phạt/giữ/ứng/ra ngoài chưa có projection riêng hiện —; công đoàn là chi phí doanh nghiệp của snapshot, không trừ mới. Header filter branch/month, help, back/home, actionbar safearea, không bottomnav trên màn chi tiết; xem công theo ngày bằng modal đúng tháng. Payroll.tsx thêm query calculate=1 mở picker theo access.enabled, không tự ghi DB.
Kiểm chứng scripts/verify-owner-home-totals.mjs Edge360/390 exit0: tổng2giờ/120000đ từ fixture, late0.5h/early0.25h, không fake unavailable, đổi tháng, công refetch/detail, mở picker tính lương qua gate, khôngoverflow/pageerror. Evidence docs/verification/owner-home-totals-2026-12-02/results.json và home/work/payroll390; đã xem ảnh. npm run typecheck, targetedESLint, Prettier write và git diffcheck exit0. ERR-105 fixture thiếu trường đã sửa; không gửi phép tính/ghi lương thật. Không backend/schema/rule thay đổi. Font SFProDisplay local/system, chưa có file font để đảm bảo100% hoặc UAT iPhone thật. Tiếp: nghiệmthu bằng owner thật và font trên thiết bị.
## Yêu cầu chờ duyệt chủ cơ sở mobile —02/12/2026
Theo4ảnh: tổng quát gom loại có count và >, chi tiết từng yêu cầu có tên/thời gian/lýdo và duyệt/từchối qua confirmation/version hiện có. Toolbar2icon/chips cuộn ngang, panel lọc bottomsheet tái dùng API web: branch hiện tại, pending, loại, tên, khoảng ngày gửi; Apply mới áp dụng/Đặt lại chỉ draft. Không thêm bộ phận/status/branch switch giả khi API web chưa hỗ trợ. Số nhóm qua endpoint category/page_size1 với cùng filters để không đếm sai do phân trang. Loại hiện chưa có inbox backend không dựng dữ liệu.
Files Approvals.tsx, OwnerApprovalsMobile.tsx, approvals-inbox.css; desktop giữ bảng hiện có, không đổi backend/schema/quyền. npm run typecheck và targeted ESLint exit0. Edge scripts/verify-owner-approvals.mjs exit0 tại360/390/1440: tổngquát/detail/filter/empty/Apply/cancel/nooverflow/no pageerror, bounds sheet; evidence docs/verification/owner-approvals-2026-12-02/results.json và ảnh overview/detail/filter. Đã xem overview390/filter390. ERR106 animation modal lệch đã sửa animation:none và xác nhận bounds/ảnh. ERR017/092 tra cứu/cwd đã ghi; script patch Python lần đầu mặc định cp1252 không đọc UTF8, chạy lại encoding utf8 thành công, không ghi source ở lượt lỗi. Chưa UAT điện thoại thật hoặc gửi quyết định vào DB thực; giữ logic mutation cũ. Tiếp: UAT owner dữ liệu thật và nguồn inbox các loại chưa hỗ trợ.

## Bỏ back trang Tài khoản và sửa back hồ sơ —02/12/2026
ERR-106: bỏ EmployeeBackButton ở header Tài khoản MobileAccount. Reset ma-profile-top-back nềntransparent/border0/text#202124 cho normal/hover/active/focus; keyboardfocus xanh rõ44px. Edge fixture scripts/verify-manager-mobile-account.mjs cả6role/viewport360/390 exit0: khôngbackheader, computedborder0/backgroundtransparent/textđen normal+hover, profile/saveowner vẫnpass, khôngpageerror. ESLint MobileAccount exit0; Prettier2files hoàn tất. Không API/schema/rule thay đổi.
02/12/2026: theo yêu cầu bỏ luôn chữ Tài khoản cạnh mũi tên đã xóa; bỏ nguyên header rỗng trên trang gốc MobileAccount, giữ thẻ avatar/tên và menuđáy. Không thay tiêu đề panel con. Đã kiểm source và focused diffcheck exit0.
Xác nhận tiếp owner approvals: Edge fixture360/390/1440 exit0 sau bổ sung click nhóm→URLcategoryattendance→card, cả Duyệt/Từ chối mở confirmation đúng EmployeeTest/có lýdo và Escape đóng; không submit mutation. Bounds bottomsheet nằm trong viewport. TypeScript/lint đang kiểm lại cuối.
Xác nhận cuối tiếp owner approvals: npm run typecheck, ESLint targeted và focused git diffcheck đều exit0. Chưa UAT điện thoại thật; không ghi quyết định vào dữ liệu thật.
02/12 avatar switch: bỏ mô tả đăng xuất, CTA Thêm tài khoản/iconUserRoundPlus; back modal scoped border0/nềntransparent/textđen hover/focus. CTA dùng xác nhận rõ kếtthúcphiên trước khi về đăngnhập, do chưa có multi-session; không logout thật. Không đổi nút đăngxuất chính. Evidence scripts/verify-manager-mobile-account.mjs; kết quả cuối bổ sung sau.
Avatar switch xác nhận: Edge6cases360/390 exit0 CTA thêmaccount/khôngmôtả/backborder0hover; ESLint targeted exit0, focused diffcheck exit0. Typecheck đang đợi kếtthúc, không claim pass trước.
02/12/2026 — Theo yêu cầu đổi nền Tin nhắn/Tài khoản mobile sang xám nhạt #f2f3f5: CSS scoped <=700px cho shell/main-content/page, giữ thẻ trắng; min-height100dvh phủ nền tới menu đáy. Prettier và focused diffcheck exit0; verify-owner-message-header.mjs và verify-manager-mobile-account.mjs exit0 (owner/manager/employee360/390). Đã xem ảnh owner messages390 xác nhận nền xám. Không đổi API/nghiệp vụ.
## Trang con Tài khoản mobile và header owner —02/12/2026
ERR107: mở rộng manager-account-shell từ account hub sang /account/security,/notifications,/internal/bulletins. Dùng header mobile chung cho cả owner/manager/employee, back về /employee/account và Home theo quyền; ẩn topbar/employee legacy header, heading security trùng; giữ nền xám. Panel branch/appearance/language/feedback/community dùng cùng MobileAccount, owner ownprofile adapter giữ API owner; không thay quyền/API/schema. Không áp dụng header mobile cho desktop.
Kiểm chứng npm run typecheck và ESLint App.tsx exit0, Prettier2files/focused diffcheck exit0. scripts/verify-account-subpages.mjs Edge owner/manager/employee360/390 exit0: 5panels, 3routes, nolegacyheader, backaccount, nooverflow/no pageerror. Evidence docs/verification/account-subpages-2026-12-02; đã xem ownersecurity390/notifications390. Bổ sung wait security loaded/passwordtab đang chạy cuối; không submit mật khẩu/gópý hoặc revoke session thật. Chưa UAT điện thoại thật. ERR107 ghi testlocator Ngônngữ exact và đọc ảnh quá sớm, đã xử lý.
ERR107 xác nhận cuối: fixture chạy lại với wait account-security tải xong và mở tab Đổi mật khẩu, cả6case exit0. Đã xem owner-account-security390 nội dung form đầy đủ, header trắng/back/home và nền xám; không nhập hoặc submit password thật.

## Cấu hình quỹ từ Trang chủ —02/12/2026
Theo ảnh: PayrollFund.tsx/payroll-fund.css thay màn budget trong PayrollPolicy, loạiquỹ branch/company, chi nhánhcheckbox/tấtcả từ /branches, chu kỳweekly/monthly/yearly/specific_month và thángYYYY-MM khi cụthể, amount/note/Lưu. Branch scope amount cho từngbranch; company scope tổngchung không chia/nhân amount. Một cấu hình hiện hành theo owner, lưu mới thaycấu hình hiệnhành với version; không phải nhiều quy tắc đồng thời. Backend PayrollFundConfig/migration0052 + GET/PUT /payroll-policies/fund/configuration owner-only, parentlock/expectedversion, activeownership/cùngorganization, validation. Không tự trả lương/đổi công hoặc chia ngân sách vào phiếu lương. HomeOwner hiển thị config áp dụng branch/tháng với nhãnchu kỳ đúng; báo cáo fund lịch sử/policy cũ giữ nguồn cũ, chưa chuyển báo cáo ngân sách mới sang quy đổi tháng.
Local schema0052 và runtimegrants true. PG scripts/run-payroll-fund-tests.py:1passed20.25s/2dependencywarnings,403employee/foreignbranch,422invalidmonth/amount,409stale,4cycles/companypersist. Typecheck/ESLint frontend exit0; Ruff backend exit0; Prettier hoàn tất. ERR108 fixture desktop inviewport đã sửa scroll, mobilefixed đúng; header360 nowrap và formbottompadding. Browser final kếtquả bổsung sau. Không lưu ngân sách thật trong userDB. Evidence docs/verification/payroll-fund-2026-12-02.
Quỹ lương xác nhận cuối: browser scripts/verify-payroll-fund.mjs Edge360/390/1440 exit0, mỗi case1PUTfixture, chọn2scope/4cycles/branches all/monthinput, persistence mởlại và khôngoverflow/pageerrors; đã xem form390. Typecheck/ESLint/Ruff/diffcheck exit0. ERR108 resolved fixture desktop scroll. Chưa userUAT/không submit ngân sách thật. Home không dùng config để tính pay.

## Responsive owner dùng chung web —02/12/2026
Theo yêu cầu mới: mobile adaptation chức năng/route/API web, không xây nghiệp vụ riêng. Thêm owner-mobile-responsive.css scope<=700px/importmain: dùng varfont chung có Vietnamese fallback, controls>=16px, textwrap cho name/email/title/label/actions/nav và branch dài, minwidth0. Không đổi API/DB trong lượt này. Các màn budget/account/tasks vẫn route/component dùng chung; riêng ngân sách/reportlegacy khác nguồn đã ghi giới hạn trước, chưa suy tấtcả đồngbộ.
Kiểm chứng scripts/verify-owner-responsive.mjs Edge18cases3routes(account/tasks/budget)x320/360/390/430/700/1440 exit0: nooverflow, longnamekhôngclip, titlekhôngclip, computedfontcóBeVietnamfallback, savemobilevisible, nopageerror. verify-payroll-fund.mjs360/390/1440 regressionexit0. Evidence docs/verification/owner-responsive-2026-12-02/results.json và account320 đã xem. ESLintmainexit0/Prettierexit0, Typecheckđangchờ. Không claim57chứcnăngđãaudit, khôngfontSFbinary trênWindows, chưa UATiPhone.
Responsive owner xác nhận cuối: npm run typecheck exit0; ESLintmain/Prettier/focuseddiffcheckexit0. Fixture18cases pass; chụp lại reducedmotion để tránh ảnh giữa transition. Font dùng tokenứngdụng không tựđónggói SFProDisplay.
## Bỏ viền nhỏ trong ô nhập hồ sơ —02/12/2026
ERR108: employee-account.css reset border/outline/box-shadow controls nằm trong label của ma-basic-editor và ma-editor-search, focus-within chỉ ở khung ngoài. Không thay focus của button/input độc lập. Fixture scripts/verify-profile-input-focus.mjs Edge owner/manager/employee360/390 exit0: kiểm8input email/họ/tên/phone/birthdate/bank/address/currentaddress mỗi case, inner shadow none/outline none/border0 và outer shadow tồn tại; nhập số tài khoản fixture không submit. Evidence docs/verification/profile-input-focus-2026-12-02/results.json, đã xem owner390 xác nhận một khung ngoài. Prettier check/focused diffcheck exit0; chỉ CSS không API/schema. Chưa UAT thiết bị thật.

## Tin nhắn menu mobile có tổng chưa đọc —02/12/2026
MessageUnreadBadge + message-unread.css dùng chung menu EmployeeBottomNav và owner/manager bottomnav: sốtrắng#fff/nềnđỏcam#fb431f/round,0ẩn,>99hiện99+ (ARIA tổngthật), poll10s/refocus. Shell/nav quảnlý dùng menu cơ sở; adminplatform không có modulemessage theo eligible hiệncó. Backend GET/mobile/message-unread đếm nonown messages trong hội thoại branch cóquyền trừ readreceipts + Notification chưađọc; source_message_id trên notificationmới tránhdoublecount chat. POST/conversations/{cid}/read kiểm actor/cid/messageIDs<=50, idempotentONCONFLICT; đánhdấuthôngbáoliênkết đãđọc. Frontend chỉ gửiIDs đãtải khi mởchat, khôngđánhdấukhi operations/subpage/documenthidden; invalidatebadge sau receipt/readall. Migration0053 thêm staff_message_reads/notificationFK; localschema0053/grantstrue, khôngghi tin/đọc dữliệuthật.
PG scripts/run-message-unread-tests.py1passed14.47s/2dependencywarnings: chatownexcluded/foreign404/invalidIDs422/GETread-only/receiptidempotent/no doublecount/operations/readall. Browser scripts/verify-message-unread.mjs6cases owner/manager/employee360/390 exit0: count5,white/redorange/round,0hidden,99+ARIA120,nopageerror. Evidence docs/verification/message-unread-2026-12-02/results.json. Ruffexit0; ESLintexit0; Typecheck đầu thiếu useEffect đã sửaERR109, đang kiểm lại.
Giớihạn: cậpnhật polling khôngpushrealtime; oldchatnotify trước0053 chưa cósourceFK không tựmap bằngtext, cóthể cònhiệnnhưnotice độc lập; readreceipt khôngbackfill giả. ChưaUATdevice hoặc concurrency đổi privacy trong lúc nhậnread. Tiếp: nghiệmthu luồng2phiênthật.
Message badge xác nhận cuối: npm run typecheck exit0 sau importuseEffect; ESLinttargeted/Ruff/Prettier/focuseddiffcheck exit0. Đã xem owner390 huyhiệu5 trênicon Tin nhắn đúng white/redorange. ERR109 resolved. Khôngsend/readchat thật.
## Giao việc tự động owner theo3ảnh —02/12/2026
Yêu cầu trực tiếp: giao diện trước, bốn phần Nội dung/Đối tượng/Đặt lịch/Thông báo, dropdown trong cùng khung, back<, SFProDisplay và màu KHub. TaskRules.tsx dùng TaskRuleEditor.tsx/task-rules.css cho tạo/sửa, modal fullscreen mobile/stickyheader/footer2nút safearea; desktop dialog760px. Không thay API/schema/RBAC/worker. Form lưu /task-rules POST hoặc PUT có version/active như cũ; title/description/checklist1–30/nhânviênactivecóaccount/days/time/due1–1440. Việc lẻ1đầumục, Checklist nhiều mục. Inline picker search/pagination nhânviên, ngày tuần/giờ/hạn, thôngtin chi nhánh; mẫu mởca/đóngca chỉ điền để sửa, không tự giao. Ví dụ/help và back/home thật. Không claim SFPro file đónggói: ưu tiên local/system fallback hiệncó.
API hiện chỉ hỗ trợ1nhânviên và một lượt/ngày đã chọn, không ngày bắt đầu/kết thúc, priority/penalty/groupcompletion/attendancegate/reminder/notifycompletion settings. UI trình bày rõ disabled/chưa hỗ trợ hoặc giá trị thực (medium, đến khi tạm dừng), không gửi field bị bỏ qua, không tự trừ công/lương. Hoàn thành vẫn gửi kiểm tra/duyệt hiện có; lượt quá hạn bỏ qua, không bù hàngloạt. Chưa mở rộng engine để thực thi các tùy chọn ảnh chưa có contract.
Kiểm chứng scripts/verify-automatic-task-editor.mjs Edge360/390/1440 exit0: form/chọn người trong khung/ngày tuần/09:00+90phút/mẫu mởca3mục/checklist/back, POST fixture đúng employee/title/checklist/weekdays/run_time/due_minutes, no pageerror/nooverflow. Evidence docs/verification/automatic-task-editor-2026-12-02/results.json và content/recipient/schedule; đã xem content360/recipient390/schedule390. Không POST dữ liệu thật hoặc kích worker thật. ERR109 testlocator exact tên dính mã đã sửa, reset fieldset inherited scoped; manual validation khi picker đóng. Prettier write và focused diffcheck exit0. Typecheck/ESLint cuối đang xác nhận; bước tiếp UAT owner/device và nếu yêu cầu, thiết kế persistence/backend cho advancedoptions.
Xác nhận cuối giao việc tự động: npm run typecheck và ESLint TaskRuleEditor.tsx/TaskRules.tsx exit0. Browser fixture cuối360/390/1440 exit0 sau thêm khoảng thời gian áp dụng; ERR109 resolved. Chưa UAT thiết bị thật hoặc lưu/chạy quy tắc dữ liệu thật.


## Chẩn đoán lỗi 500 trang tài khoản —02/12/2026

[ERR-111](../docs/operations/ERROR-PLAYBOOK.md#err-111-trang-tài-khoản-lỗi-500-do-thiếu-usersadmin_version-02122026): PostgreSQL log 12:17–12:18 (+07) báo thiếu users.admin_version; truy vấn SQLAlchemy chỉ đọc xác nhận database revision0053 và cột chưa tồn tại, source thêm cột ở migration0055. Backend/Vite còn hoạt động; refresh không cookie trả401 đúng dự kiến. Chưa migration/sửa database hoặc xác nhận phiên thật. Tiếp: chốt và áp migration local phù hợp rồi kiểm tra đăng nhập/hồ sơ. Docker pipe thiếu (ERR-001) là quan sát riêng, chưa là nguyên nhân500.

## Admin cấp hệ thống AC02 —02/12/2026
Theo yêu cầu trực tiếp và plan37/ADR028: mở rộng AdminConsole11mục, nhiều biểu đồ metadata thật và3roleflow; accountcatalog owner/employee search/filter/page30/statuslockunlock/version/reason/history; revokeallsessions, MFA/backendscope. Cài đặt singleton/version/audit, homepage title/subtitle/palette preview+lưu và publicwhitelist; backup policy retention/frequency/note lưuDB, DBhealth/schema và runbook. Security có MFA/own sessions/password hiện hữu. Không tự đổi role hoặc mở quyền nghiệp vụ lương/sinh trắc/hồ sơ riêng.
Migration0054–0056 có audit immutabletriggers chống UPDATE/DELETE. PG scripts/run-admin-console-tests.py4passed53.90s/2deprecationwarnings: scope/MFA/whitelist/revokesessions/staleversion/concurrent200409/immutableaudit. Hostfullaccess chạy được sau childWin10013; không suy fail socket thành lỗi sản phẩm. Helper scripts/migrate-admin-console.py tạo localarchive/checksum/catalog trước nâng userDB0053→0056; khôngreset/restore/seed hoặc ghi thay đổi tài khoản thật. Runtime public/site-settings200 whitelist3field.
Browser scripts/verify-admin-platform.mjs Edge390/1440 pass accountlock/history/settingspersist/conflict-preservesdraft/explicitreload/security/publichomepage/datahistory/backuptruthful/nooverflow/noerrors; writes fixture2/case. Existing verify-admin-console.mjs preview1440/390 + MFAlive/empty/error/retry pass sau cậpnhật fixturecontract. Đã xem ảnh desktop/mobile; ERR110 bố cục trạng thái mobile resolved; ERR093 launchsandbox resolved trênhost. ESLint/TypeScript/Ruff/focuseddiffcheck exit0. Build cuối đang chạy, không claim trước.
Giới hạn: policy chưa workerbackup hoặc restoreverified; archivecatalog đọc được chưa diễn tập khôi phục. Khôngdeploy/cloud/accountchanges. Evidence docs/verification/ADMIN-PLATFORM-2026-12-02.md và docs/verification/admin-platform-2026-12-02/results.json. Bước tiếp: nghiệmthu owner/admin thật và kết nối dịch vụbackup/restoretest độc lập khi có cấu hình vận hành.
AC02 runtime xác nhận schema0056, khub_app nonsuperuser/nocreatedb,2immutabletriggersenabled; broad runtimegrants vẫn có UPDATEaudit nhưng trigger bắt buộc chặn UPDATE/DELETE như PGtests. Browser cuối390/1440 sau thêm cache invalidation/security exit0. Không sửa runtime role ngoài task.
AC02 rà soát lockorder: settings chuyển khóa operator trước session để cùng thứ tự với statuswrite, tránh đảo khóa giữa hai luồng quản trị mới. Ruffexit0; PostgreSQL suite chạy lại4passed35.09s/2deprecationwarnings. Không đổi quyền hoặc APIcontract.
AC02 build cuối: TypeScript exit0, Vite transforming chưa hoàn tất; ERR026 tái diễn freeRAM503MB/RSSnode3.04GB, dừng đúng ownbuildPID23924 để giảm áp tài nguyên, không dùngdistcũ hoặc claimbuildpass. Tiếp chạy lại npm run build khi đủRAM. Các checks PG4passed35.09s/browser3901440/ESLint/Ruff/Prettier/focuseddiffcheck đãpass.
Đính chính build AC02: lúc Stop-Process thì PID23924 đã không còn; session53588 trả exit1 không có diagnostic mới. Không xác nhận đã dừng được process, không kết luận RAM gây exit1. Build production chưa pass; các checks độc lập giữ nguyên.


## Dev: mỗi dịch vụ một terminal —02/12/2026
Theo yêu cầu trực tiếp, dev.ps1 thay thế app trees được xác minh thuộc workspace, chặn port thuộc process ngoài workspace trước khi dừng app. scripts/dev-service.ps1 mở4PowerShell riêng tên Database/Backend/Frontend/Worker; DB chỉ tail log, không restart cluster, frontend giữ LAN. APP_README cập nhật cách chạy/dừng. [ERR-112](../docs/operations/ERROR-PLAYBOOK.md#err-112-dev-giữ-dịch-vụ-nền-khiến-không-thấy-terminal-và-trùng-cổng-02122026). Kiểm chứng thực: AST parser2file không lỗi; .\dev.ps1 exit0,4shell sống; backend /api/health200, frontend200, worker process sống; diffcheck scoped exit0. Chưa visual desktop/phiên đăng nhập thật. Tiếp: người dùng kiểm tra4terminal và reload hồ sơ. Dev không tự migration.
02/12/2026 — Theo ảnh bỏ nút Chấm công dưới bộ lọc Tổng quan web owner: xóa WifiAttendanceAction ở layout desktop Dashboard.tsx; giữ invocation mobile autoNotice hiện có. Không đổi quyền/route/API hoặc luồng mobile. Focused diffcheck exit0; Prettier/ESLint targeted đang xác nhận.
Xác nhận bỏ nút Chấm công web owner: Prettier check Dashboard.tsx và ESLint targeted đều exit0.
02/12/2026 — Làm nhạt scrollbar mục Yêu cầu chờ duyệt theo yêu cầu: thumb #dce1e7/track #f8f9fb cho bảng, danh mục và pane nội dung bên phải; giữ thin. CSS scoped approvals-inbox.css, không đổi cuộn/chức năng. Prettier check và focused diffcheck exit0.
Đính chính kiểm scrollbar: Prettier lượt đầu cảnh báo format, đã write rồi check lại exit0; focused diffcheck exit0. ERR017 ghi nhận.
02/12/2026 — Bỏ Tin nhắn đội ngũ khỏi items sidebar quản lý trong App.tsx theo yêu cầu, giữ HeaderMessages và route /employee/messages cho nút header; không đổi quyền/API hoặc mobile bottomnav. Focused diffcheck exit0; Prettier/ESLint targeted đang xác nhận.
Xác nhận bỏ sidebar Tin nhắn đội ngũ: Prettier check và ESLint App.tsx exit0; HeaderMessages vẫn chứa nút Tin nhắn đội ngũ và link /employee/messages.
## Form mời thủ công và email KHub theo2ảnh —02/12/2026
Đọc plan40/KHUB-EMAIL và code trước sửa. EmployeeInvitationForm.tsx/employee-directory.css: giữ các trường theo ảnh,2cột desktop/1cột mobile, Tạo bộphận/level ngang label, footer cố định xácnhận/quaylại/Gửi lời mời, phonepattern, khóa Quaylại khi submit; note nêu email/mã/kíchhoạt/password tựđặt. Chi nhánh giữ context hiện tại, không mời chéo branch. Không chép điều khoản iPOS hoặc tạo claim account active khi chỉ cấp invitation.
Backend employee_mail.message dùng invitation_email_template.py tạo plain+HTML KHub: header xanh KHub, tên cơ sở/người nhận/chức vụ/email, mã mộtlần/hết hạn, CTA/register-employee,3bước và fallbacklink; escape toàn bộ dữ liệu động. Giữ sender/subject/MIME/outbox/encryption/expiry/worker/retry hiện có, không schema/quyền/transaction đổi. Không gửi mật khẩu dài hạn qua thư.
Checks: scripts/verify-invitation-email-template.py exit0 (KHub/plainHTML/escape hostile data/link; preview chỉ synthetic), scripts/verify-invitation-email-preview.mjs Edge390/760 exit0/nooverflow, scripts/verify-manual-invitation.mjs Edge1440/360 exit0 đúng POST/phone/PARTTIME/salary/dept và UI queued/blocked, không pageerror/overflow. Đã xem form1440 và email390. Evidence docs/verification/manual-invitation-2026-12-02/results.json/email-preview.html/email390/form1440. npm run typecheck/targetedESLint exit0; Ruff2files exit0, Prettier write và focused diffcheck exit0. Không gửi SMTP hoặc ghi nhân viên vào DB thật; không testPG mới vì chỉ template/presentation, không thay invariants. ERR017 tra cứu path/glob ghi sổ.
Cấu hình local kiểm flag không lộ secret: SMTP_HOST/FROM/USERNAME có, SMTP_PASSWORD trống; MFA_ENCRYPTION_KEY env trống nhưng .run/mfa.key tồn tại và code development có fallback. Chưa xác nhận khóa runtime hợp lệ; không đổi khóa vì dữ liệu MFA/outbox hiện có. Gửi Gmail thật chưa nghiệmthu và chưa thể gửi với password trống; người dùng điền SMTP_PASSWORD riêng trong .env theo KHUB-EMAIL.md, backend/worker cần nạp lại. Không claim sent/inbox từ browserfixture. Tiếp: sau cấu hình, UAT lời mời/đăngký và SMTP thật với địa chỉ người dùng chỉ định.


## Cố định cột bảng yêu cầu chờ duyệt —02/12/2026
Theo2ảnh: Approvals.tsx/approvals-inbox.css sticky checkbox/#/Nhân viên trái và Thao tác phải cảthead/tbody, nền opaque và shadow; giữa cuộn ngang gồm ngày+ca/nội dung, khoảnggiờxin, ghi chú, nguồn, trạng thái. Ngày ghép dưới ca và giờ thành một khoảng. Áp dụng chung18category desktop, giữ card owner mobile. ERR113: small margin gây hàng68px đã giảm2px; verifier cũ mobile ẩn bảng và timing remount đã chỉnh đúng scope. Typecheck/ESLint exit0; Prettier2file/focused diffcheck exit0; browser sticky1440/1024pass vị trí/nooverlap/giữ selection+bulkworkflow fixture; empty18category×2viewportpass. Evidence [sticky](../docs/verification/approval-sticky-2026-12-02/results.json), [mọi nhóm](../docs/verification/approval-empty-all-2026-12-02/results.json); đã xem ảnh sticky1440. Không API/schema/ghi dữliệu thật; chưa UAT người dùng.


## Đồng bộ font SF Pro Display —02/12/2026
Rà soát frontend/src CSS/TSX/index: token --font-sans chỉ SF Pro Display; thay stack riêng9CSS và font shorthand TaskRuleEditor, bỏ BeVietnam/Lora @font-face/preload; fonts.css định nghĩa family cho root/control/code. Không tải font từ nguồn không rõ, không đổi nhãn font khác thành SF. Prettier12file exit0, scoped diffcheck exit0; rg tênfont thaythế trong source/index không cònmatch. Giới hạn: chưa có fileSF hoặc càiWindowsFont, nên browser tự fallback vẫn xảy ra; chưa hoàn tất yêu cầu rendered SF trên mọi máy. Cần người dùng cung cấp filefont cóquyềnweb. Không claim document.fonts.check chứngnhận renderedfont.
## Lịch làm việc3chế độ theo4ảnh —02/12/2026
ScheduleViews.tsx/schedule-views.css/Schedule.tsx: toolbar3icon theo ca/nhânviên/timeline, week/branch/dept/search/filter/copy/exportCSV/overview; bảng tuần headerT2-CN, hàng ca phát sinh/+ và ô nhânviên+, timeline mới có strip Hômnay/ngày/prevnext. + mở danh sách ca/ngày→onChoose hiện có, không gán tựđộng vào người/không bypass candidatevalidation. Empty ca link /shifts thật. Clipboard chỉ copy lịch đang xem, CSV UTF8 phòng formula; không giả chức năng clone ghi lịch. Tổngquan dialog650px, các dòng hours/regular/overtime/staff/shifts, thiếu salary/classification giữ nhãn thật. Settings quỹ tới payrollcompany, không tự cấu hình/ghi lương. Manual page ưu tiên bảng fullheight trắng/fontSFProDisplay local/system; actions create draft/validate/publish/optimize vẫn trong disclosure Thao tác lịch bên dưới; review/automatic giữ open.
Không backend/schema/quyền/rulemutation đổi. Fixture scripts/verify-schedule-redesign.mjs1440/360 exit0:3views/filter/overnight split/boundaryclipping/total5h/weekpicker/detail/noWrites/pageerrors/overflow. Evidence docs/verification/schedule-redesign-2026-12-02; đã xem employees1440 phát hiện font fallback serif, thêm font scoped sans và toolbar nowrap đang review cuối. ERR110 lazyroute5s và locator tổng giờ match3labels đã xử lý30s/exactdt; ERR017 eslint prefixcwd đã chạy đúng frontend. ESLint targeted đã qua, typecheck đang hoàn tất. Chưa pixelperfect100%, UAT thiết bị thật hoặc gửi mutationPG; currency/OT cần nguồn xác thực, không dựng0.
Xác nhận static cuối schedule redesign: npm run typecheck và ESLint ScheduleViews.tsx/Schedule.tsx exit0, focused diffcheck exit0. Browser sau chỉnh font/toolbar đang chạy lại.
Browser cuối schedule redesign sau font/toolbar1440/360 exit0; không pageerror/overflow/writes. Đã xem lại employees1440. Không chứng nhận pixelperfect100% với ảnh khác độphângiải/brand/dữliệu.

02/12 font theoảnh mới: token toànsite SF Pro Display,-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif; fonts.css dùng token chung thay literal singlefamily. Prettier2file/scopeddiffcheck exit0. Chưa visual nghiệmthu với người dùng: ảnh1 serif do máy thiếuSF trước đó, stackảnh2 không đảm bảo serif haySFthật trênWindows. Cần người dùng chốt nếu mục tiêu là nét serif giốngảnh1 thay vì stackảnh2.

## Landing KHub: chiến lược, hình minh họa và hành trình ngang —02/12/2026

Lát cắt nối T25–T30/plan28 theo yêu cầu trực tiếp: LandingProduct.tsx giữ cấu hình homepage từ Admin, CTA và FAQ; thêm phần chiến lược và sắp mạch chiến lược → quy trình → công cụ. WorkforceStory.tsx tạo SVG minh họa sáu loại nội dung, rail6bước với mouse drag/touch native/buttons/pagination/keyboard, reduced-motion không cuộn smooth. landing-product.css scoped responsive. Quy tắc cập nhật docs/ux/KHUB-LANDING-RULES.md; không đổi API/schema/quyền.

Kiểm chứng: npm run typecheck exit0; npx eslint src/pages/LandingProduct.tsx src/pages/WorkforceStory.tsx exit0; Prettier write3file exit0; focused git diff --check exit0. node scripts/verify-landing-story.mjs ngoài sandbox exit0:360/768/1440,6chapter/6featureimages, arrows/Home/End/mouse drag/no document overflow/no pageerrors. Đã xem ảnh fullpage1440 và story360; bằng chứng [results](../docs/verification/landing-story-2026-12-02/results.json). ERR-093 sandbox Edge crashpad0x6D tái diễn, ngoài sandbox đã chạy thành công. Không gọi đây là nghiệmthu thiết bị touch thật hoặc toàn bộ HRM. Không chạy productionbuild trong lượt UI này. Tiếp: người dùng review nội dung/hình; nghiệmthu swipe trên thiết bị thật nếu cần.

## Tạm bỏ MFA khi đăng nhập local —02/12/2026
Yêu cầu trực tiếp: bật marker ignored .run/mfa-login-paused, policyconfig kiểm động chỉ development. Login password/Google và actor/admin mutation dùng cùng policy; /me.mfa_required giúp admin shell không kẹt ở gate. Không đánh dấu mfa_verified giả, không xóa MFAsecret/recovery hoặc cấp quyền khác. Production luôn enforce, xóa marker bật lại và session chưa MFA bị chặn. Backend reload local hiện hữu, configprobe environmentdevelopment/mfa_requiredfalse/markertrue. Không đăngnhập bằng tài khoản thật.
TypeScript/ESLintAdminWorkspace/focuseddiffcheck exit0. Ruff sau sửa importE402 exit0 trước vòngtestcuối; test lầnđầu4pass52.51s, lượt2 overlap isolatedDB gây duplicatefixturemanager4pass1error; đãghi sổ và chạy lại tuần tự5test, đangchờkếtquả. Fixture autouse dùng marker tmp để không cho pause local làm mất test MFAbaseline. Khôngmigration/deploy.
MFApause xác nhận cuối: PostgreSQL test_login_mfa_step5passed36.77s/2deprecationwarnings, gồm adminpause khôngfakeverified/bậtlại403/productionenforce/passwordbeforeMFA. Ruff toàn file task exit0; TypeScript/ESLint/diffcheck exit0. Markerlocal hiện bật, người dùng reload login để bỏ OTP.

## Logo và nút Admin đúng KHub —02/12/2026
Theo ảnh người dùng: AdminConsole thay logo k-blue tựdựng bằng BrandLogo approved /branding/khub-wordmark.png, không sửaảnhnguồn. Paletteprimarycam#b63d1c/hover#923015 cho nav/nút/biểuđồchính, foregroundfont dùngSF/systemtoken đồngbộglobal; fallbackpreview khắcphục TimesNewRoman khi --font-sans không có. FontfileSF chưađónggói nên không claim renderedSF trênWindows.
Browser scripts/verify-admin-brand.mjs390/1440 exit0 logoactualsrc/loaded/navcam/fontstack/khôngoldmark/nooverflow/noerrors; ảnhbrand1440 đãxem. ESLintAdminConsole exit0, Prettierwrite4files/focuseddiffcheck exit0. Typecheck đangchờcuối. Không API/schema/quyền hoặc artworknguồn thayđổi.
Adminbrand xác nhận cuối: npm run typecheck exit0; browser rerun390/1440 exit0 sau format, ESLint/Prettier/focuseddiffcheck đãqua. Reload trangadmin để nhận logo/nútcam/fontstack mới.

## Dashboard admin: kích thước, màu và ưu tiên —02/12/2026
Theo yêu cầu: đưa KPI Cầnxemxét lêntrước, cảhàngKPI đứngtrước banner. Nhãn13–14px/chúthích12px/heading16px, thẻmin148px, nút>=40px/44pxmobile; table14px giữtoken. CamKHubchoaction/quymô, xanhláhoạtđộng/vàngtạmkhóa thốngnhất donut/stack/accountbars; semanticqualitytím cònphânbệt. Thêm AdminDataCharts.tsx/admin-data-charts.css: nhómquymô0/1/2–5/>5, completeness3trường và matrix2×2 doanhnghiệp/chủ. Dữliệumetadata hiệncó, scope doanhnghiệpđãtải ghi rõ; khôngbịa time-series/uptime hoặc đọc dữliệuriêng.
Browser scripts/verify-admin-hierarchy.mjs390/1024/1440 exit0 priorityfirst/readablelabels/3chartcounts/nooverflow/noerrors; đãxem hierarchy1440/390. Fixturecount histogram0/0/2/4, matrix5/0/1/0. ESLint2TSX/Prettier3file/focuseddiffcheck exit0; Typecheck và regression adminplatform đangchờkếtthúc. KhôngAPI/schema/quyền thayđổi, chưaUATthiếtbịthật.
Dashboardadmin xácnhậncuối: npm run typecheck exit0; Prettiercheck3file exit0; regression verify-admin-platform.mjs390/1440 exit0 account/history/settingsconflict/publichomepage/backuptruthful, nopageerror. Không productionbuild cho lượtUI; các screenshotpreview là dữliệuminhhọa táchkhỏi live.

## Sidebar admin: icon đăng xuất và chữ trắng —02/12/2026
Theo yêu cầu trực tiếp: LogoutControl admin chỉ hiện icon LogOut, có aria-label/title theo trạng thái pending; giữ handler API/chặn double-submit/error hiện hữu. Sidebar admin đổi chữ nav/nhãn/mô tả/hồ sơ sang trắng; nút icon 44px, hover/focus hiện hữu. Không thay nội dung trên nền trắng hoặc backend. Prettier write hai file exit0; git -c core.whitespace=cr-at-eol diff --check hai file exit0. Typecheck/ESLint đã khởi chạy nhưng chưa trả kết quả, chưa ghi pass; chưa visual browser. Tra cứu path wildcard Windows gặp ERR-017, đã sửa sang đường dẫn thật; xem lịch sử trong ERROR-PLAYBOOK. Tiếp: xác nhận kết quả typecheck/ESLint và xem sidebar live.

## AC04 — Admin tài khoản, cơ sở, quyền và phân trang —02/12/2026
Theo yêu cầu trực tiếp: mục Tài khoản & người dùng đã có tạo/sửa tài khoản employee, khóa/mở và “Xóa quyền truy cập” theo soft-delete giữ lịch sử; mục Cơ sở đã có thêm/sửa/ngừng hoạt động, nút Phân quyền mở vai trò và grant theo từng cơ sở. Backend mới `/admin/accounts` POST/PUT, `/admin/branches` POST/PUT, `/admin/branches/{bid}/access`, roles/grants có MFA/live session, origin, actor/object scope, version, lý do, whitelist permission/dependencies, cùng doanh nghiệp/ownership check và thu hồi AuthSession khi thay đổi quyền. Không đổi role chính, ownership, hard-delete, hoặc quyền lương/sinh trắc/hợp đồng. API capabilities cập nhật create/update/rule.

UI thêm số trang/khoảng bản ghi/first-last/ellipsis/keyboard, phân trang lịch sử tài khoản, role/grant/candidate; màu nút theo nghĩa: đỏ khóa/xóa/thu hồi, xanh mở/cấp lại, cam primary, trung tính sửa/phân quyền. Xóa là ngừng truy cập/ngừng hoạt động, dữ liệu liên quan giữ nguyên.

Evidence: `node scripts/verify-admin-resources.mjs` exit0 ở390/1440, pagination/accountCreateEditStopAccess/branchEdit/grantAndRevoke/semanticColors/rootOverflow/pageerrors pass, writes7; ảnh `docs/verification/admin-resources-2026-12-02`. Backend `.venv/Scripts/python.exe -m pytest backend/tests/test_admin_resources.py backend/tests/test_admin_operations.py -q --tb=short -p no:cacheprovider` — 6 passed, 2 warnings. Ruff check pass, frontend Prettier/ESLint/typecheck pass, `git diff --check` pass. Local migration helper backup catalog/checksum: schema0058→0059, chưa diễn tập restore. Migration0059 trigger append-only cho bảng `audit`; ERR-112 đã xác nhận. Không claim PostgreSQL production/restore/browser thật ngoài fixture.

## AC03 — Editor trực quan, backup và sổ thu nền tảng —02/12/2026
Theo yêu cầu: HomepageEditor xem toàn trang dùng chung LandingProduct, hover/focus côngcụ theo8vùng, kéo taynắm/drop và nútlên/xuống, undo20bước, ẩn vùng (giữhero), sửa tiêuđềbanner/môtả/titlevùng/bannerillustration, màu/font3enum/cỡchữbounded, fullscreen/phonepreview. Lưu&côngbốversion/reason, public chỉwhitelist, xungđột giữdraft và tải lại cóxácnhận; cảnhbáo rời khi chưa côngbố. Không arbitraryHTML/CSS/fontURL/script hoặc uploadảnhngoài.
Backup POST cần password/reason/rate limit/adminsession/MFApolicy, jobdurablequeued/running/succeeded/failed, onestactivejob/lease, recheckauthoritybefore/afterdump, fixedserverpaths/subprocesstimeout/noshell; pg_restorecatalog+checksum, Fernetencrypted, xóaplaintext, ACLlocal. UI tạo/refresh/list/downloadmanifest khôngdownloadarchive/restoreoverwrite. Localprovider riêng khub_backup_readonly nonsuperuser/nocreatedb/nocreaterole/defaultreadonly; khóa mãhóa riêng trongignored.run cóACL. Kiểmthật localpgdump/catalog/encryptdecrypt pass622412bytes, khôngrestore. Không gửi secret hoặc dữliệubackup lênGit/chat.
Thu nhập chưa người dùng chốt nghĩa; đãnêu giảđịnh phídịchvụKHub và triểnkhai riêng ServiceReceipt: tổngthu/khoảnđảo/nettheothángHCM, manualreceipt/password/referenceunique/audit, búttoánđảo1lần/giữchứngtừgốc, immutabletrigger0058. Khônglấy lươngquảnlý/tenantPOS, không tựthutiền hoặc fakepaymentgateway. No real receipts entered.
Ma trậncapability sátAPI, strictstatusbool/version khôngcoercion/rolepayloadreject, adminmutationsorigincheck; organizationsprovision/branchstatus dùngplatformadmin. Settings dùngplatformadmin vàsafeJSON. ACLriêng cơsở/tàikhoản từAC04 giữ nguyên taskđồngthời.
PG scripts/run-admin-console-tests.py cuối8passed53.60s/2deprecationwarnings, coverCRUD/version/session/origin/builderwhitelist/revenue reversalrace/backupencrypted&failure/auditimmutable. Trướcđó8passed103.61s; transient oldfixture405/422 và icaclsfakeprocess đã ghiERRORPLAYBOOK. Ruffexit0, frontendESLint/typecheckexit0. Browsereditor3901440pass hover/reorder/dragdropundo/fontcomputed/color/size/title/save/backupdialog; financebackup3901440pass create+reverse/passworderrorpreserve/status/nooverflow/noerrors; generalplatformfixture saueditorcontractđổipass. Finalbrowserrerun đangchờ. Local schemahiện0059 từAC04helper, backupreadrole cầncậpsau migrations. Khôngproductionbuild lượt này, khôngdeployment, chưarestoreUAT/touchdevice thật.
AC03 xácnhậncuối02/12: PGsuite8passed53.60s/2deprecationwarnings trênsourcehiệntại (oldtestunsupportedPOST đãđồngbộAC04routecreate). FrontendESLint/typecheckexit0, Prettiercheck7fileexit0, Ruffexit0 vàfocuseddiffcheckexit0. Browsereditor3901440 lầncuốipass hover/select/sectiontitle/actualfont/color/size/dragdropundo/expandEsc/publish/backupprompt, financebackup3901440pass receiptcreate+reverse/passworderrorpreservesform/jobsuccess/nooverflow/noerrors. Đãxemeditor1440, previewlogo/CTA/CSS đãsửavàfontserif hiểnthịđúngslidertest. Generalplatformfixture cậpnhậtnhãnAC04 vàhistoryrowbuttonđangchạycuối. Khôngproductionbuild mới; backuprestore chưanghiệmthu. Key/providerignored.run ACL đãgiớihạnuserhiệntại vàkhônglộsecrets. Readonlybackuprole refreshSELECT sau0059 giữcredential/key. Hướngdẫn: Admin→Giao diệntrangchủ→chọnvùng/hover/edit→lýdo→Lưu&côngbố; Admin→Saolưu→Tạobảnsaolưu→password/reason; Admin→Thunhậpphídịchvụ→ghi/đảochứngtừ. Thu nhập là phídịchvụKHub theo giảđịnhđãnêu, không tenantpayroll/POS.
AC03 generalplatformfixturecuối390/1440 exit0 sauđồngbộAC04label/history, accounts/history/settingsstale/reload/publichomepage/security/backuptruthful/nopageerrors. Cácworkflowsđãkiểm xong; chưaproductionbuild/restoredeviceUAT.

## Ảnh chân thực cho landing —02/12/2026

Theo yêu cầu thay hoạt hình: dùng built-in image_gen tạo6ảnh photorealistic người trưởng thành trong quán cà phê Việt Nam: team/availability/schedule/tasks/attendance/payroll. Lưu12WebP640/1280 tại frontend/public/media/workforce (khoảng42–165KB/file); nguồnPNG giữ trong Codex generated_images. Prompt recipe và từng cảnh ở docs/ux/WORKFORCE-IMAGE-PROMPTS.json. WorkforceArt dùng img/srcset/lazy/alt/draggable=false; CSS crop3:2 giữ mặt và thao tác; ghi nhãn ảnh AI ở hero và hành trình, không nhận khách hàng thật. Không thay nghiệp vụ/cấu hình homepage.

npm run typecheck và ESLint2TSX exit0, Prettier3file exit0. Browser360/768/1440 pass rail6bước,6ảnh tínhnăng, arrow/Home/End/drag/nooverflow/noerrors; [evidence](../docs/verification/landing-photo-2026-12-02/results.json). Fixture đầu timeout do ảnh lazy ngoài viewport, đổi fixture eager+decode trước ảnh toàntrang; không đổi lazy sảnphẩm. Đã xem ảnh nguồn6cảnh và ảnh trang360/1440. Không kiểm thiết bị touch thật hoặc productionbuild.
02/12/2026 — Theo ảnh bỏ phần / Nội dung ở tiêu đề cột bảng Yêu cầu duyệt dùng chung các loại; còn Ngày làm việc & ca. Chỉ sửa text Approvals.tsx, focused diffcheck exit0.
02/12 theo ảnh chỉnh khoảng cách Chủ đã kích hoạt và Cấp mã khôi phục: wrapper organization-card-actions flex/aligncenter/gap12px/margintop10/wrap. Hai card và owner dùng chung, không đổi handler/quyền/API. Focused diffcheck exit0; Prettier/ESLint targeted kếtquả cuối riêng.
02/12 pagination theo yêu cầu: componentchung AdminPagination thứtự << < | ôsốtrang/tổng | > >>, first/last/trước/sau disabledđúngbiên, nhậpEnter/blurđổitrang vàgiátrịngoàiphạmvi trảvềtranghiện tại; flexnowrapvớibutton40/44mobile. Organizations dùngcomponentchung thayTrước/Sau cũ; accounts/branches/access/history kếthừa. Prettier/ESLint2TSX/focuseddiffcheck exit0; browser390passfirstlast/inputinvalid/nooverflow,1440/typecheckđangchờ.
Pagination browsercuối390/1440pass4buttonsorder/firstlastdisabled/type2/invalid99reset/nooverflow. KhôngAPI/schema thayđổi.
02/12 phântrangtheoảnhrolechủ: AdminPagination táisửdụng PageNavigation.tsx + list-pagination.css/page-size-summary, bốtríselect N/trang | TổngN và«‹current/total›», bo8px/viềnnối/màunhạt giốngApprovals. Khônggiữônhậptrangkiểucũ. Accounts/Organizations API thêmpage_size10..100 default30, FEquerykey/paramsstateđúng, Branches clientsidepageSize20mặcđịnh; onsize resetpage1. Lịchsử/roles/grants còncontractfixedpage thìselectdisabledhiệnsize thật, khônggiảđổisizekhôngcóAPI. Browser390/1440pass4buttons/boundaries/select20→1/5/nooverflow. Ruff/Prettier/ESLint/focuseddiffcheckexit0; Typecheck/PGregressionđangchờ. Khôngđổiquyềnscope/countfilter.

## AC05 — Thiết kế lại thu nhập phí dịch vụ và thời điểm thu —02/12/2026
AdminRevenue overview/full dùng thẻ gross xanh lá, khoản đảo vàng, net xanh dương; CTA ghi thu cam nổi, refresh xanh đậm, đảo chứng từ amber. Kỳ có icon, previous/next/current, khoảng ngày đầu→cuối tháng chính xác (UTC+7, ranh giới đầu tháng sau loại trừ); table hiển thị cả giờ/phút/giây. Form nhập ngày+giờ thu bắt buộc, preview dd/MM/yyyy HH:mm và kỳ tương ứng; convert bằng offset+07:00, chặn future client, giữ backend timezone/future guard hiện hữu. Bổ sung empty state/pagination. Không backend/schema hoặc số liệu thật thay đổi.
`node scripts/verify-admin-finance-backup.mjs` fixture390/1440 pass create/reverse/passworderror/backupstatus/nooverflow/noerrors, assert23:45HCM→2026-12-01T16:45:00.000Z. Đã xem ảnh mobile/desktop trong docs/verification/admin-finance-backup-2026-12-02; dữ liệu ảnh là fixture. ESLint exit0, Prettierwrite exit0, focused diffcheck exit0; typecheck đang chờ kết quả cuối. Selector fixture role=status bị trùng pagination đã scope notice, rerunpass (ERROR-PLAYBOOK). Không ghi khoảnthu thật/không đổi cách tổnghợp kỳ.
02/12 — Xin nghỉ ngày: header riêng theo ảnh #/Nhân viên yêu cầu/Loại ngày nghỉ/Thời gian nghỉ/Lý do ghi chú/Thao tác; bỏ2cột nguồn/trạngthái riêng leave_day, ngày nghỉ chuyển vào cột thời gian. Giữ loại khác và luồng quyết định hiện có. Prettier write/focused diffcheck exit0.
Pagerreuse xácnhận: PGsuite8passed107.27s/2deprecationwarnings, TypeScript lượt20915exit0, Prettiercheck5fileexit0, ESLintexit0, browser3901440pass. ReusePageNavigation/listpaginationrolechủ đãápdụng, không thayquyền hoặc defaultAPI30.
02/12/2026 — Form duyệt chấm công theo ảnh: AttendanceApprovalFields.tsx/Approvals.tsx/approvals-inbox.css riêng singleattendanceapprove, dialog1000px, branch/date/ca/time/employee/employee-note readonly, duyệt-note required, ảnh/OT/phạt disabled rõ trạng thái chưa hỗ trợ, footer Quay lại/Lưu. API Decision hiện chỉ version/reason, không cho sửa timestamps trong quyết định; giữ nguyên quyền/overlap/payroll-lock/workflow/race backend. Không fake upload hoặc trừ lương. Other decisions giữ cũ. scripts/verify-attendance-approval-form.mjs Edge390/1440 exit0 fields/readOnly/notes/back/nooverflow/no pageerror, không submit dữ liệu thật. Evidence docs/verification/attendance-approval-form-2026-12-02/results.json; đã xem form1440. Prettier write/focused diffcheck exit0; typecheck/lint đang xác nhận cuối. UI chỉ theo ảnh trong phần contract hỗ trợ; editablehours cần mở rộng nghiệp vụ/API riêng.
Xác nhận cuối form duyệt chấm công: npm run typecheck và ESLint Approvals.tsx/AttendanceApprovalFields.tsx exit0. Không đổi backend, chưa UAT thiết bị thật.

## AC06 — Biểu đồ tăng trưởng tổng quan admin —02/12/2026
Đã đặt biểu đồ tổngthu/khoảnđảo/net đầu màn hình thay wallcards, filter ngày/tháng/quý/năm, số liệu hover/touch/keyboard và bảng chi tiết; bên phải net/%delta/absolute/nhậnđịnh. Thẻ nền green/amber/blue/violet có gross/reversal/tổnguser/chủ và tỷtrọngactive/owner. Không tạo sốtăngtrưởngaccount khi chưa cóhistory, không nhận định thịtrườngtừKHub. Poll60s khi mởtab, toggle/refresh/timestamp; kỳpartial so cùngngàygiờ kỳtrước capthángngắn, zero/negativebase null%, future chưađến. APIreadonly adminMFA/session, SQLaggregates whitelist metadata; khôngschema/migration.
Tải shell/chart táchkhỏimetadata, placeholder/errorretry từngvùng; secondaryIntersectionObserver lazy, sốcountup850ms córeducedmotion. AdminDataCharts bổsungvalue/% vàkếtluận phânloại/quality, khôngfabricatedgrowth.
PG `.venv/Scripts/python.exe -m pytest backend/tests/test_admin_analytics.py backend/tests/test_admin_revenue.py -q --tb=short -p no:cacheprovider`:2passed32.58s/2deprecationwarnings. Ruffformat/checkpass. Browser `node scripts/verify-admin-analytics.mjs`390/1440pass modes/delta+25%-50%/zerobase/future/keyboard/errorretry/accounttotals/nooverflow/noerrors; fixturetimezoneAmericaNewYork kiểmUIHCM. Evidence docs/verification/admin-analytics-2026-12-02, desktopảnhđãxem. Typecheck/ESLintpassbảnđầu, reruncuối sauregionloading đangchờ. ERR114fixtureâmthiếureversal_of đãsửa đúngconstraint, ERR092lintcwd chạy lạifrontend. Không chứngtừthật/deploy/migration, chưaUATtouchdevice.
AC06 cuối: browser390/1440 rerunexit0 sau bỏmetadatafullgate; Prettiercheck5fileexit0, targetedESLintexit0, Ruff/diffcheckexit0; OpenAPI local có GET/admin/analytics. Typecheckcuối gặpERR079 Approvals.tsxđangsửađồngthời (unusedLink/clock), đãđọclạivàrerun, chưaclaimfulltypecheckpass. Không sửa đè trangduyệt đanghoạtđộng.
## Rà soát form Yêu cầu chờ duyệt theo nghiệp vụ —02/12/2026
ERR111: ApprovalDetails.tsx + approval-detail-utils.ts thay textchung bằng nhãn riêng5kind; title action/kind/nhânviên/date. Nghỉ đủ type/startendfull/reason; swap2người riêng/current2ca/after2ca và tableheaders táchngười, targetfullinterval. Chấm công giữ form riêng; profile/task inbox thiếu beforeafter/checklist nên gate approve và dẫn /profiles,/tasks?view=work để đốichiếu, reject/return vẫn dùng API. Batch cũng gate. Unsupported categories báo rõ/link nghiệp vụ. Common modalfont/spacing/footer/actionlabel/colors, bỏ ảnh hứa suông và hoverneon. Submit trimreason, completeness/canact guards, stale409 khóa và tải lại. Không đổi backend/quyền/schema; UIguard không thay backendsecurity.
Audit đủ18category và giới hạn trong docs/verification/approval-form-audit-2026-12-02/AUDIT.md. Browser scripts/verify-approval-form-audit.mjs 20case5kind2action390/1440 exit0/nooverflow/no pageerror; mockPOST409 kiểmversion2/reasontrim/singlewrite/stalelock; profile/task reviewgate. Đã xem swap1440. PG thật 17passed184.32s2deprecationwarnings: test_approvals/test_approval_workflows/test_attendance/test_leave. Không tự ghi DBứngdụng, SMTP hoặcdeploy. Concurrent swap + invalidskills rollback đang kiểm bổ sung; TypeScript/lint cuối sau táchhelper đang chạy. ERR111 ghi import dư/fastrefresh cảnh báo đã sửa và kiểm lại. Giới hạn: chưa allappforms/UAT/device/fontfile và không claim khôngthểlách100%.
ERR111 bổ sung PG: test_workflows.py -k swap_complete_three_actors_and_concurrent_approval or swap_invalid_skills_rolls_back —2passed10deselected30.11s,2deprecationwarnings. Tổng2lượt19tests qua; không mởrộng test thêm khi chưa có concern mới. Prettier check4files/focused diffcheck cuối exit0.
ERR111 xác nhận cuối: npm run typecheck và ESLint Approvals/ApprovalDetails/approval-detail-utils exit0 không warning sau táchhelper. Bằng chứng19PGtests/20browsercases và AUDIT.md hoàn tất phạm vi inbox; các capability chưa có được liệt kê rõ, không coi tất cả module hoàn tất.

02/12 AC06 calendar: thay icon native nhỏ/trùng bằng nút lịch riêng22px trong vùngbấm44×44 bênphải control; ngày/tháng mở nativepicker, quý/năm mở selectnăm, focus/manualinput cònhoạtđộng nếu showPicker khônghỗtrợ. Nativeindicator ẩn riênganalytics, khôngđổi logic kỳ/API. Prettierwrite/focuseddiffcheck exit0; browser390/1440 và typeslint đangchốt.
Calendar xác nhận: node scripts/verify-admin-analytics.mjs390/1440exit0, modes/keyboard/nooverflow/noerrors pass; ESLinttargetexit0. Typecheckđãkhởichạy,chưatrảkếtquảcuối.
02/12 phântrangcânđối/cuốitrang: thêm data-admin-section scopeusers/branches/organizations; mainflex minviewport, panelgrow, pager margintopauto/stickybottom, ẩnfooterbrand riêng3màn đểpagerlàcuốivùngnội dung. Cả2nhóm segmentedheight38/inner36, viền/radius8/buttonđềunhau, gap12desktop8mobile. Browser390pass equalheight/pagerbottomviewport1000±3px/nooverflow vàfirstlastsize, desktopđangchờ. KhôngAPI/quyền thayđổi.
02/12 theo yêu cầu: bỏ hai section Luồng quản trị nền tảng và Danh mục cơ sở (bảng preview5cơsở) khỏi overview AdminConsole, xóa import GitBranch không dùng. Sidebar/trang Cơ sở và các biểu đồ chất lượng danh mục giữ nguyên. Focused diffcheck exit0; Prettier/ESLint targeted đang kiểm.
## Sửa chế độ sáng/tối mobile —02/12/2026
ERR112: mobile-dark-theme.css tokens bg#111827/surface#1f2937/text#f1f5f9/muted#c0ccda/border#435268/link#8bc9ff; phủ shell/page/account/messages/profile/editor/modal/nav/header/input/placeholder/button và trạng thái chọn. Scoped<=700px vì preference hiện là khub-mobile-appearance; desktop giữ giao diện cũ. Giữ focus outerfield, bỏ nền inputlồng, logout darksurface/redlight. main.tsx import theme; App.Shell restore theme theo user+cleanup, bỏ restore trùng trong EmployeeBottomNav để owner cũng reload/route ổn. Không đổi key/storage/API/schema.
Kiểm scripts/verify-dark-theme.mjs Edgeowner/employee360/390: switchdark→account→reload→profile→editinput→messages→light pass; samples title/profile/input/header contrast≥4.5, no pageerror; đây là samplecontrast không toànappcertification. Evidence docs/verification/dark-theme-2026-12-02/results.json; đã xem owneraccount390/input390, phát hiện innersurface/logoutwhite sửa scoped và đang chạy lại cuối. npm typecheck/ESLint đang xác nhận; Prettier/diffcheck bổ sung cuối. Chưa UAT OS/Safari/iPhone hoặc kiểm toànbộroute/desktopdark, không claim tất cả contrast đạt.
ERR112 xác nhận cuối: TypeScript và ESLint App.tsx/EmployeeMobile.tsx exit0; Prettier4files/diffcheck exit0. Browser chạy lại4case exit0 sau sửa innerinput/logout, đã xem owneraccount390 nềnĐăngxuất dark. Contrast4sample/case≥4.5 và lightrestore pass. Chưa toànroute/UAT thiếtbị.

02/12 adminheader: scrollbar sidebar thin5px whitealpha14%/hover25%, tracktransparent. AdminHeaderAlerts headerconnectionstatus/refresh/bell mởModalinline, bỏ helpbuttonđếnroles sidebar và bỏ nhãnPhiênbảomậtgiả khiMFAlocalpause. Poll30s operations/backups, cảnhbáokếtnốilỗi/backuperror/providerunconfigured/nojob/MFApause, backupactiveinfo; refresh/retry vàthờigiancheck. Khôngtạocảnhbáogiả hoặc linktrùngsidebar; khôngclaimpush/monitoringngoàiapp. Frontendread-onlyAPIhiệnhữu, khôngbackend/schema. Prettier4file/ESLinttargetedexit0; typecheck/browser3901440đangchờ.
Adminheader browsercuối scripts/verify-admin-header.mjs390/1440exit0 inlinealerts2/503error/recovery/refresh3reads/nohelplink/nooverflow/noerrors, scrollbarcomputedrgba2552552550.14transparent. Đãxemheader390. Prettiercheck4fileexit0; TypeScript chưa kếtthúc ởcheckpoint, khôngclaimpass. Khôngghi dữliệuthật/khôngchạybackup.

## Cài đặt web owner theo9ảnh —02/12/2026
Phạm vi và các chỗ còn thiếu công tắc ảnh: [plan44](44-OWNER-SETTINGS.md). OwnerSettings.tsx/owner-settings.css6nhóm, header Lưu, dùng /owner-settings theo section cóversion/scopedowner; Reports giữ LegacySettings trong modal Bảo mật. Logo sanitize/privateDB, employeeformat/contractformat được gọi khi sinh mã, schedulingcutoff hooked các mutation; preferences nối RegistrationPolicy. Attendancegate/tasks/window/notifyowner/delegatelimit đã backend, không chỉ lưuJSON. Người dùng chọn conversion qua duyệt ngoại lệ: Decision approvedstart/end, giữ rawrequest/events, cuốiworkflow/reason10/interval/break/future/overlap/payrolllocks/version/race checks. PolicyAPI trả capability, form hiển thị conversion khi bật.
Migration0060 tableOwnerHrmSettings đã applylocal qua migrationrole; SELECT kiểm schema0060/runtimegrantstrue. PG8passed+2passed+6passed (4testlặptrongsuitecuối),2dependencywarnings mỗi lượt. Browser6tabs/5save/condition/adddelete/info1440/390 exit0; đã xem company/attendance1440 và sửa gapwrapper .app-content. Typecheck/lint lượt trước exit0, chốt sau reloadfix đang chạy. Ruffcheckpass; ERR113 ghi testtimezone/patchindent/path/visual và fixes.
Không coi mọi yêu cầu ảnh hoàn thành: autodismissal chờ userpolicy async, crossbranch/GPSonly/bypass/autoapprove chưa triểnkhai thayrule; UI fixedinfobutton giải thích. Salaryinsurance link module cóthật. Không payrolllockoverride/seed/deploy/provideractions. Cần UAT và các capability còn thiếu trong plan44, không gọi done100%.
Owner settings tiếp02/12: sửa reload sau409 cập nhật localversion/draft, thêm ADR028 theo câu trả lời user và plan14. Conversionbrowser verify-attendance-conversion-form.mjs390/1440 exit0: capability→checkbox→datetimefields/back; không POST thật. Typecheck/lint4TSX cuối exit0; Prettier5files/focuseddiffcheck exit0. PG thêm conversionoverlap/future đang kiểm. Userpolicy autodismissal vẫn pending, không tự quyết số ngày.
02/12 phân trang admin: bỏ CSS ghi đè box-shadow của nút, phục hồi vạch ngăn giữa mọi ô và giữa số dòng với tổng, giữ nút cân đều và tăng ký hiệu lên 20px. Prettier và diffcheck đã chạy.
Owner settings cuối lượt tiếp: test_conversion_overlap_and_future_still_rejected1passed14.72s, giữpending/noApprovedWork sau lỗi;2depwarnings. Đã xem company1440 sau bỏ sidebargap, đúng sidebarcàiđặt trái. Focuseddiffcheck toànfiletask exit0. Các policychờ và unsupported trong plan44 vẫn còn, không đánhdấu hoànthành tấtcảảnh.
AC07: đã kiểm kê nhóm owner và lập lộ trình trong plan37. Admin sidebar 6 nhóm xổ xuống, 16 mục; tách xu hướng, đăng ký ca, phiên và chính sách backup sang màn riêng dùng component/API thật. Mục con dùng xanh biển. Các module nghiệp vụ liên doanh nghiệp còn cần API, scope và nghiệm thu riêng; chưa mở quyền tenant. Prettier và git diff --check đã chạy.
02/12 chỉnh bố cục Settings theo ảnh user đầy đủ: khôi phục sidebarchính/header toggle, menu settings thứ2rộngclamp220–312px, nội dung thứ3; company logo250px/cột40% form60%/padding20–22px. Bỏ override .app-content margin0 và hideprimarynav. verify-owner-settings1920/1440/390 exit0 gồm boundingboxes3vùng desktop,6tabs/5saves/conditions/noerrors/nooverflow; đã xem company1920. CSSonly logic giữ; focused diffcheck/Prettierwrite exit0. ERR113 cập nhật nguyênnhân hiểu nhầm ảnh crop trước.
02/12/2026 — Theo ảnh chỉnh từng mục menu Cài đặt cao đúng45px (height/min-height45, paddingdọc0, flex-shrink0); desktop/mobile giữ cùng chiều cao. Chỉ CSS owner-settings.css, Prettiercheck/focuseddiffcheck exit0.
## Tăng ca trong form Duyệt công —02/12/2026
Theoảnh côngtắc Tăngca mở PaytypePercentage/percentdefault100/taxabledefaulttrue, inline2cột desktop/1mobile; tắt unmountkhônggửipayload, bật lại100. Payload overtime typed percentage/strictint1–1000/taxable. Chỉapprove/cuốiflow, independentpermission/version/overlap/payrolllocks cũ giữ. ApprovedWork overtime JSONBnullable với checkconstraint; correctionDTO trả cấu hình đã duyệt. Migration0061 addcolumn/check đã áp local bằngmigrationrole, không reset/seed.
Payroll split day theo seconds/break hiệncó, overtime dùng explicitpercent thay factorchung (khôngstack), normal giữ factor. Group overtime_segments trong snapshot có workid/seconds/percent/taxable/amount; taxable chỉ classification không tính withholding. Áp dụng cả khoảngcôngđượcduyệt của request, không tự suy OT từ ngoài ca. UI ghi rõ. Browser verify-attendance-overtime.mjs390/1440exit0 mở/ẩn/default/fields/switch/back/noerrors, đã xem form1440. Ruffcheckexit0, focused diffcheckexit0; ESLinttargetđangchờ. Typecheck báo AdminConsole.tsx329 Section→never ngoài phạmvi; không sửa module khác khi không thuộc task.
ERR114: PG overtimepass, regressnormal409 do JSONnull mapping, fix none_as_null=True; đang chạy lại4tests overtime+payroll. Chưa claim fullpass đến kếtquả. Không tạo dữliệulương/thưthật. Thiếtbịthật/UI thật chưanghiệmthu.
ERR114 xác nhậncuối: payroll+overtime4passed40.35s2depwarnings sau none_as_nullfix; ESLint targetedexit0, browser390/1440exit0. Typecheckwholeapp hiện lỗiAdminConsole329ngoàitask, chưaclaimtypecheckpass. Không thayAdminConsole. Snapshot tax chỉclassification. Evidence docs/verification/attendance-overtime-2026-12-02/form1440/390.
AC07 lát cắt báo cáo cơ sở: thêm nhóm Vận hành cơ sở gồm Nhân sự, Tuyển dụng, Kỳ đăng ký lịch, Tiến độ công việc. GET /admin/branch-operations/{branch_id} chỉ trả đếm theo trạng thái; chọn cơ sở trước khi tải. Sửa kiểu điều hướng Section→never đã ghi ở lượt trước. PostgreSQL test_admin_operations -k branch_operations: 1 passed, 2 cảnh báo thư viện. Ruff, ESLint, Prettier và diff check qua. Chưa triển khai ghi nghiệp vụ liên doanh nghiệp.
Admin sidebar: Tổng quan là mục độc lập đầu tiên và mặc định khi vào admin. Nhóm con mặc định thu gọn, mũi tên ở mép phải hướng xuống và xoay lên khi mở. Chỉ chỉnh điều hướng giao diện.

## Đăng ký chủ cơ sở bằng mã email —03/12/2026
/register nhập email/mật khẩu/xác nhận rồi chuyển màn OTP bên phải, giữ hình dự án. Backend start/resend/verify, OTP6digits 5phút, cooldown60s, 5lượt gửi/nhập sai, hash mã + mật khẩu, khóa email chống tạo trùng. Chỉ verify mới tạo owner/cơ sở/token. Email HTML/plain KHub. Migration0062 additive đã chạy qua script migrate-owner-email-verification.py exit0. PostgreSQL test_owner_email_verification 3passed31.05s; test_owner_signup cập nhật hai bước3passed23.65s (2 deprecation warnings mỗi bộ). Typecheck + ESLint Auth/OwnerEmailCode exit0; Ruff targeted pass. Browser fixture1440/390 start/verify lỗi/resend/back/nooverflow/nopassword bước OTP pass; ảnh tại docs/verification/owner-email-signup-2026-12-03. ERR-115 ghi fixture Origin/locator/encoding và kết quả. SMTP_PASSWORD hiện trống: chưa nghiệm thu gửi email thật; API trả503 khi chưa cấu hình, không giả gửi thành công. Global diffcheck có whitespace file Admin ngoài task; targeted signup đã chuẩn hóa LF. Tiếp: bổ sung SMTP credential qua môi trường riêng và nghiệm thu hộp thư thật.

03/12 OTP theo ảnh mới: SF Pro Display/system fallback, số30px weight600/tabular, spacing10px, ô70px; sửa CSS chung!important gây15px (ERR116). Chỉ nhận0–9 tối đa6, giữ số0 đầu, chưa đủ6 nút disabled, đangverify khóa nhập/gửi lại, gửi lại thành công xóa mã cũ. Backend verify thật giữ hash/expiry/attempt/replay/concurrency. PostgreSQL test_owner_email_verification3passed20.25s2depwarnings; typecheck/ESLint exit0. Browser1440/390 pass computed30px/10px, lọc kýtự, đủ6 mớibật, mãsai/resendclear/back/nooverflow. Đã xem ảnh desktop. SMTP thật còn thiếupassword như lượttrước.
03/12 admin Tổng quan: thêm Ca thiếu người từ snapshot công bố và active assignments, Yêu cầu chờ từ ApprovalCase, Hợp đồng chính sắp hết hạn từ revision đang hiệu lực. Ba thẻ mở số tổng hợp theo cơ sở hoạt động, không gửi hồ sơ cá nhân. PostgreSQL test_admin_operations -k attention: 1 pass xác nhận quyền và số 0; Ruff, ESLint qua. Chưa kiểm browser hoặc số liệu dương.
03/12 admin sidebar: nút nhóm chiếm đủ chiều rộng, grid ba cột giữ chevron cùng mép phải kể cả nhãn xuống dòng. Diff check có phạm vi exit0.
03/12 nhãn sidebar admin giữ một dòng, cắt bằng dấu ba chấm khi thiếu chỗ và title cho nhãn nhóm/mục con. Kiểm tra diff theo phạm vi.

## Chấm công điện thoại: đối chiếu và preflight —03/12/2026
Đã đọc plan14/43, backlog T19–T24, native plugins/bridge, frontend AttendanceDevice và backend WiFi/GPS. Bổ sung scripts/check-mobile-attendance.ps1 và hướng dẫn docs/operations/MOBILE-WIFI-ATTENDANCE.md mục03/12: có source đọc SSID/BSSID, GPS/passkey; chưa chứng nhận thiết bị thật. Preflight cơ bản exit0: SDK/Java/dependencies/APK có; synced config còn emulator HTTP localhost. -CheckDevices sandbox fail (ERR-117), rerun ngoài sandbox exit0:0physical/0emulator/0unauthorized. Không in ID/SSID/MAC hay đọc dữ liệu nhân viên. Chưa chạy lại PG hoặc build native; không đổi API/schema/dữ liệu/deploy. Tiếp: cung cấp điện thoại thật và HTTPS origin do chủ dự án kiểm soát, cấu hình WiFi/GPS cơ sở và passkey association, build/install/UAT vào-ra/quyền/replay/duyệt. Evidence: docs/operations/MOBILE-WIFI-ATTENDANCE.md và ERR-117.

03/12 AC07 theo thứ tự sidebar: mục Nhân sự theo cơ sở thêm hai biểu đồ loại hình làm việc và bộ phận, tính nhân sự đang hoạt động với nhóm chưa phân bộ phận. Giữ biểu đồ trạng thái toàn bộ hồ sơ. Ruff và ESLint đạt. Tiếp theo Tuyển dụng theo cơ sở; chưa kiểm browser.

## Chuẩn bị triển khai VPS —03/12/2026
Người dùng đã mua VPS Ubuntu24.04,3vCPU/6GB/80GB, Docker hello-world thành công theo output người dùng. Kiểm tra SSH từ agent ngoài sandbox tới server nhưng xác thực bị từ chối: ERR-118 trong docs/operations/ERROR-PLAYBOOK.md. Tạo key riêng Gitignored tại .run/deploy; chờ operator thêm publickey. Frontend npm run build đang chạy; chưa có kết quả hoặc deployment pass. Không đưa development env/database/secret lên VPS; chưa cấu hình domain/HTTPS. Tiếp: keyauth, chốt build, đóng gói source có allowlist, khởi chạy nội bộ trước domain.
03/12 VPS tiếp tục: SSH keyauth đã xác nhận. Source allowlist430files chuyển /opt/khub (archiveSHA256 trong docs/operations/VPS-PREVIEW-2026-12-03.md), env production/secrets mới server-only, previewTLS localhost8443 chỉloopback. Cleanstart gặp ERR120 runtime role trướcGRANT, sửa migrate.py commitrole trướcAlembic; Ruffcheck/formatcheckexit0, backendrebuildexit0, schema0062/migrateexit0/2APIhealthy/DBRedishealthy/workerup. Frontendbuild đang xử lý ERR026 GCdominated, đã tăng heap4096 chỉbuildstage và rerun riêngweb. ERR119 audit4vulnerabilities chưa xử lý trướcpublic. Chưa domain/SMTP/AI/accountdata/backuprestore/publicUAT; khôngclaimdeploymentcomplete.
03/12 VPS preview chạy: webbuildexit0 (282.6s) sau scopedReactDOMruntime giữ nguyênlibrary; migrate0062exit0,2API/DBRedishealthy,workerwebup,nginxtestpass,/api/healthok,/login200. Browser thật Edge quaSSHtunnel1440/390: titleĐăngnhậpKHub/logininputvisible/no pageerrors, evidence .run/deploy/browser-results.json+loginimages localignored. ESLint/Prettier viteconfigexit0, scope diffcheck3filesexit0. Tài liệu docs/operations/VPS-PREVIEW-2026-12-03.md. Chưaadmin/domain/publicTLS/SMTP/AI/backuprestore; ERR119dependencies cònopen. Previewlocalhost8443 selfsigned chỉSSH; không gọi publicproductioncomplete.

03/12 sửa ô mật khẩu login theo ảnh: bỏ nútxóa, ẩn nativeEdge reveal chốngtrùng, icon/aria/focus toggle đúng; floatinginput70px boxsizing/padding/lineheight vừa carettext. Browser1440/390 toggleẩnhiện giữfocus/noX/nooverflow pass, đã xemdesktop. ERR117 ghi nguyênnhân núttrùng và giới hạn táihiệncaret. Không đổi authAPI.
## Tạm tắt MFA admin VPS theo yêu cầu —03/12/2026
User xác nhận tạm tắt MFA admin VPS. Thêm ADMIN_MFA_TEMPORARILY_DISABLED defaultfalse, mfa_login_required(role) chỉbypassadmin khi true; cậpnhật login/Google/session/actor/admincapabilities/backupauthority; giữ password/JWT/session/RBAC/MFAsecrets/verifiedflags. VPS flagtrue, backendbuild/up thànhcông,2APIhealthy,healthok. Remote smoke khôngghiDB: adminfalse owneremployeetrue,capabilities200 khi pause/403 khi restore. Ruff6filepass; localPGsuite blockedconnectiontimeout ERRplaybook, khôngclaimfullsuite. Hướng bật lại trong VPS-PREVIEW-2026-12-03.md. Accountrecovery guards giữnguyên. Chưapublic/domain.
03/12 nối domain khub.io.vn user đãđăngký: đọc cấu hìnhVPS,80/443chưalisten,Caddychưacài; DNSlocal/VPSfail,Google+CloudflareDoH SERVFAIL/authorityREFUSED ERR121. Chưađổi origin/nginx hoặc cấpACME đểgiữpreview. Chờthôngtin registrar/zoneDNScủauser, A@trỏ180.93.61.231 và kiểm authoritative trướcHTTPS.
03/12 DNSlượt2: khub.io.vn đãresolve nhưngGoogle/Cloudflare/VPS đều127.0.0.1, khôngphải180.93.61.231(ERR121). Chưađổiorigin/cấpHTTPS; chờsửabản ghiA@ ởDNSđangactive. Preview vàbackend vẫnhealthy.
03/12 khub.io.vn nốiHTTPSthànhcông: publicDNSGoogleCloudflaređúng180.93.61.231, Caddyofficial/systemdenabledactive/2LetsEncryptcertvalid. CanonicalAPP_ORIGINkhub.io.vn,wwwredirect301,httpredirect308,nginxtrustgateway/32/httpsheader,2APIhealthy/workerup. TLSLinuxcurlkhông-k healthok/login200. Edge1440/390domain quaresolveroverride(WindowsDNScachecũ),ignoreHTTPSErrorsfalse:loginvisible,titleĐăngnhậpKHub,noJSerrors. Invalidlogin401quaoriginthật(sauflushVPSDNScache),khôngdùngcredentialthật. Evidence .run/deploy/domain-browser-results.json; vận hànhVPS-PREVIEW-2026-12-03.md. ERR121resolved; ERR119deps/SMTPAI/offsitebackuprestore/monitoringcònchưađạt. AdminMFApausegiữtheouser. Khônggọiproductionfullyaccepted.

## Google OAuth domain thật —03/12/2026
B03: VPSstatus configured:false nhưng callback đãđúnghttps://khub.io.vn/api/v1/auth/google/callback. Đã chuẩn bị form client KHub HRM trên GoogleCloud: thêmoriginhttps://khub.io.vn vàredirectHTTPS, giữlocalhost cho development; chưaSave. LocalID/secret cósẵn, chưainsecret. ERR122. Tiếp: xácnhận thayđổi OAuthtrustedredirect, lưuGoogle và nạpcredentialserver-only, recreateAPI rồi kiểmflowGoogle thật; chưaclaimloginpass.

03/12 GoogleVPS: userSaveConsole, localIDkhớpclient. Đã nạp2credential từ localdotenv quaSSHstdin vào server.env, backup600trongdir700, khônginsecret/khôngcommit. Recreateapi/worker,2APIhealthy. GETstatusconfiguredtrue/callbackhttps://khub.io.vn/api/v1/auth/google/callback. POSTstartOriginthật tạoflowcookie,PKCES256,scopeopenidemail; GoogleGETHTTP200/signin,khôngredirect_uri_mismatch/oautherrorpage. Chưaconsent/link/loginuserthật. TabbitdomainERR_CONNECTION_REFUSED do đườnglocalchưakiểmresolver, liênkếtERR121/122; khôngbypasscert. Tiếp:userpasswordlogin→settingslinkGoogle→logoutGooglelogin; Googleunlinkedkhôngtựtạoaccount/role.


## Sửa cờ bộ chọn ngôn ngữ đăng nhập —03/12/2026
Theo ảnh user: VN/CN/KR do emoji không hiển thị cờ trên Windows. LanguageFlag.tsx dùng SVG nội bộ cho vi/zh/ko, giữ en và locale contract. Prettier/ESLint file, npm run typecheck, scoped git diff --check exit0. Browser local5174 timeout load30s, chưa nghiệm thu trực quan (ERR-123, docs/operations/ERROR-PLAYBOOK.md). Chưa deploy VPS; tiếp kiểm browser và cập nhật runtime khi được yêu cầu.


03/12 ERR118 xác nhận runtime: 8443 làSSHforward DockerVPS, đãbackupAuth/CSS vàcopy2file, dockercomposebuildweb thànhcông/up-d--no-depsweb exit0. Browser Edge thực https://localhost:8443/app noClear/toggle2chiều/focus pass; đãxem password-live-8443.png. Không reset DB hoặc thay API. Lượttrước5173 chưađại diện8443, lần này kiểmđúngURL.

03/12 xác nhận deploy côngkhai https://khub.io.vn/app trả200 cùngassetindex-OnWYMyo8.js với8443; Edgefresh1440/390 noClear/toggle2chiều pass qua scripts/verify-public-password.cjs, ảnhpassword-public1440/390. SWv4 chỉcacheofflinestatic, navigationnetworkfirst khôngcacheauthbundle. Khôngxácminhcache phiênuser; khôngkếtluận cache lànguyênnhân đãchứngminh.

03/12 ôlogin70→62px,padding25/7 line24, mắt top9. CờSVGvi/en/zh/ko thayemoji remoteWindows. CậpnhậtCSS+LanguageFlag trênVPS, dockercomposebuildweb/up--no-depsweb thànhcông. Browserpublichttps://khub.io.vn/app1440/390 computedheight62/4SVGflags/chuyển4locale/nooverflow pass qua scripts/verify-login-compact-flags.cjs; localcũngpass. PrettierCSSwrite; buildtscpass/cảnhbáochunkmix hiệncó. KhôngđổiAPI.

03/12 xóa dòng hướng dẫn dướiGoogle theoảnh: bỏ copy accountlinked trongAuth, giữ lỗi/unconfigured cầnthiết. ESLintAuth exit0; remote dockercomposebuildweb/up--no-depsweb exit0. Browserpublichttps://khub.io.vn/app1440/390 nútGooglevisible/copyđãxóa count0 pass; ảnhgoogle-no-helper1440/390. Khôngđổi luồngOAuth.

## Chuyển database local lên VPS —03/12/2026
Đã thực hiện theo user: pg_dump custom438351bytes → SSH → staging restore --exit-on-error → đối chiếu108bảng/schema0062 → cutover giữ DBcũ khub_before_import_20261203 và2bảnbackuproot-only. Dữ liệu active9users/17employees/2branches; local không sửa. Runtime đọc108tables với rolsuperfalse/schemaCREATEfalse;2APIhealthy/DBRedishealthy/workerup, HTTPShealth200/app200. Khôngclaim đăngnhập thật/UAT/offsitebackup. Evidence và rollback: docs/operations/VPS-PREVIEW-2026-12-03.md mục Chuyển dữ liệu local lên VPS. ERR124 module/path sửa; ERR125 recovery local xong; ERR126 oneoffroot kiểmchứng xong, khôngnới quyền backup. Tiếp: userđăngnhập bằng tài khoảnlocal kiểm dữliệu và thiết lậpbackupngoàiVPS.

## Khởi động thanh toán nâng cấp gói —03/12/2026
Đã tra cứu source/plans/docs: Subscription hiện dự toán, không tìm thấy tích hợp SePay trong phạm vi tìm; PayrollAccess là grant dịch vụ hiện hữu. Đọc tài liệu chính thức SePay Payment Gateway: ngân hàng/thẻ quốc tế, form ký server và IPN. Tạo plan45 với P01–P05, acceptance RBAC/giá backend/IPN/idempotency/race/atomic entitlement, danh sách file dự kiến. Đang chờ vị trí tích hợp SePay từng chạy và xác nhận giá/policy; chưa thay API/UI/schema, chưa sandbox/giao dịch thật/deploy. ERR-017 tra cứu wildcard Windows đã đối chiếu bằng thư mục/file thật. Tiếp: xác định credentials loại Payment Gateway và chính sách thương mại trước khi bật thu tiền.

03/12 thanh toán cập nhật: user xác nhận SePay cũ trong LifeSync (chưa có đường dẫn) và dùng bảng giá tháng hiện tại. Đã cập nhật plan45. Đang đối chiếu VietQR/SePay/VNPAY theo yêu cầu mới trước khi chọn provider; chưa thay runtime hoặc thu tiền.

03/12 ảnhcopyGooglekhác: bỏ trạngtháiunlinked dướiGoogle; giữcancelled/error/MFA. Push ef041d1; deploybuild/upwebexit0. Browserpublic /app?google=unlinked1440/390 nútvisible/messagecount0 pass; ảnhno-unlinked1440/390. ESLintpass. Verifytrướckhôngquerybỏsótcallback, khôngquycho usercache.

03/12 điều traGooglelogin: deploy0GoogleIdentity, OAuthcallbackunlinkedkhôngtạophiên; chưaphảithấtbạichọnGoogle. Liênkếtlầnđầutại/settings dùngpasswordproof quaGoogleAccount; khôngtựghépemail/thayrolepolicy. Đãhướngdẫnuser; chưathực hiệnliênkếtthậtthayuser.

## Thanh toán SePay từ LifeSync vào KHub —03/12/2026
Đã đọc source D:/LifeSync AI/backend/src/payments: checkout HMAC/form và IPN + bankwebhook; không sửa LifeSync/không sao chép credential. Triển khai local module subscription_payments, models SubscriptionOrder/BranchSubscription và migration0063, router, Subscription UI, CSP haihostSePay, envexample, runner/7PGtests và browserverifier. Backend tính snapshotgiá; owner+ownership+branchlock/sessionrecheck; uniqueidempotency+transaction, atomicIPN/audit/grant; sandbox riêng khôngmởPayrollAccess. Theo user đổi gói ngay khônghoàn/bù, gia hạncùnggói cộngtiếp, thángtheoHCM. VOID/capacitychanged cầnđốisoát. Chưa bankwebhookfree/recurring/refund/mànđốisoát/giớihạntoànCRUD.
Checks: .venv/Scripts/python.exe scripts/run-subscription-tests.py exit0,7passed95.20s/2dependencywarnings, database riêng khub_subscription_test migration0063; evidence test-results/subscription-payments.xml. Browser node scripts/verify-subscription-payments.mjs exit0 desktop1440/mobile390: unconfiguredblocked/methods/amount/signedformpost/returnkhôngconfirm/backendpaid/nooverflow/pageErrors[], đãxemảnh390. API fixture, khônggiao dịchSePaythật. Ruff scopedpass, frontendESLint/typecheckpass; build đangchạy. ERR127ownership vàERR128fixture đãsửa/xácnhận. Hướngdẫn chi tiết docs/operations/SEPAY-SUBSCRIPTIONS.md vàADR029. Chưadeploy/migrateDBngườidùng/cấuhìnhSePay/giaodịchthật; tiếpngườidùngchọnmerchantKHub/TestMode, giữIPNLifeSync, credentialsserver-only rồi deploy endpoint vàsandbox thật.

Thanh toán finalchecks03/12: frontendESLint + Prettier2files exit0, TypeScript exit0; Ruff cả main/models/module/migration/tests/runner exit0, scoped diffcheckexit0, node--check browserverifierexit0. Đãxem cảảnh1440/390, khôngpháthiệnoverflow. Build Vite vẫn transforming (chưa có exitcode), khônggọibuildpass trước kếtthúc. Worktree có thayđổiGoogle/Reports/ADR030 đồngthời ngoài task, giữnguyênkhôngđưa vào claim thanh toán.

Thanh toánbuildcuối: phiên npm run build mất sau toolaborted/Unknownprocess90083, chỉxácnhậntscđãqua/Vitetransforming, chưa cóexitcodebuild. Chưadeploy. GiữkếtquảPG7/browser2viewports/lint/typecheckpassđãcó; build cầnchạylại trướcdeploy.

## Google đăng nhập trực tiếp —03/12/2026
Yêu cầu mới thayexplicitlink qua ADR030. VerifiedGoogleemail dùngexistingowner/employee hoặcaccept1validinvitationrecipient; emailmới tạoowneronboarding riêng. Khôngauto-admin, giữactive/MFA/browsernonce/PKCE, emailadvisorylock chốngraceOTP/direct. Invites stale/revoked/multiple khôngtạoowner. BỏGoogleAccountUI trongCàiđặt. Push e0f62da. PGGoogle8passed68.59s; Direct bổsung3passed27.50s2depwarnings gồmfreshownerrace/existingemployee/conflicts/unverified/revoked/expired/ambiguous/admin. Rufftarget/typecheck/ESLintReports pass. Deploybuildapi+web vàup--no-depsapiweb exit0, 2apihealthy,modulegoogle_signinimportpass; publicstatusconfiguredtrue200/health200. Chưa thao tácGooglethật thayuser, nghiệmthu callbackproviderthật cầnuser chọnGoogle; khôngclaimđãloginthật. Khôngmigration hoặcresetDB. ERR119 ghi fixtureassert và tránhsong songtestDB.

03/12 landingtheo5ảnh: heroimageonly bỏcaption/khungxanh +paddingbottom; khoảngrảnh→thờigianrảnh; vận hành→giaoviệc/checklist/theodõitiếnđộ/xácnhận; xóa2disclosure vàworkflow-note userđánhdấu. ShareReactdesktop/mobile/web/PWA, chưabuildbinarynative. Pushf5bcf2a/deploywebbuild/up--no-deps exit0. ESLint2TSX/typecheckpass; publicbrowser1440/768/390imageonly/copyupdated/nonotes/nooverflowpass scripts/verify-landing-clean.cjs. Đãxemảnh390. KhôngđổiAPI/nghiệpvụ hoặc claimảnhlàkháchhàngthật.


## Chặn bắt buộc cấu hình WiFi và kiểm tra nhãn chi nhánh —03/12/2026
Áp dụng gate owner toàn Shell (desktop/mobile/direct route), bỏ auto notice cục bộ Dashboard; khi branch wifi_configured=false và onboarding đã xong, modal không đóng bằng Escape/outside/nút X, giữ focus trong modal, cho nhập/lưu cấu hình bằng form hiện hữu. Overlay/content z1000/1001 vượt sidebar z100. Không đổi API/schema/quyền hoặc tự deploy. ERR-129 ghi diagnostic và fixture.
Kiểm chứng: npm run typecheck, ESLint 4 TSX, scoped git diff --check và node --check verifier exit0. scripts/verify-owner-wifi-gate.mjs pass API fixture Edge1440/390: gate, Escape/outside, Tab trap, lưu một PUT rồi đóng; bộ lọc bảng lương hiện Branch fixture trong khi actor Personal fixture. Evidence docs/verification/owner-wifi-gate-2026-12-03/results.json. Chưa xác minh tên chi nhánh thực trên phiên user: source các bộ lọc đọc me.branch.name và backend đọc Branch.name; đang chờ tên đúng/trang cụ thể, không tự đổi tên dữ liệu. Bước tiếp: đối chiếu dữ liệu/runtime user và triển khai chỉ khi được yêu cầu.


## Landing: Liên hệ, CTA và banner —03/12/2026
Theo yêu cầu: bỏ CTA Đăng nhập KHub bên trái hero; default/legacy title rút thành Nhân sự gọn. / Ca làm rõ ràng. (hai dòng, giữ custom title admin); primary/login công khai dùng cam#b63d1c, hover#923015 cho mọi route. Căn đều đoạn dài, bố cục Liên hệ responsive, input48px, form trắng/CTA đồng nhất; bỏ tải bản nháp, thay sao chép yêu cầu với phản hồi clipboard thật. Chưa gửi trực tiếp vì chưa có nơi nhận; đã hỏi user email/kênh nhận, không giả gửi thành công. Không deploy/API/schema.
Browser scripts/verify-landing-contact.cjs exit0: 1440/768/390, Landing/Contact/About/Help login cam, hero2dòng/noheroLogin, clipboardpass/nooverflow/pageerrors[]; đã xem ảnhdesktop/mobile. Evidence docs/verification/landing-contact-2026-12-03/results.json. Prettierpass, ESLint targetedpass; typecheck cuối đang chờ exit (lượt trước FileCheck2 import thiếu đã sửa). ERR130 ghi nguyên nhân và xác nhận. Giữ newline gốc để diff hẹp. Tiếp: chốt typecheck và nối gửi khi có nơi nhận; chưa triển khai website.

03/12 ERR130 final: npm run typecheck exit0 sau phục hồi FileCheck2; Prettier/ESLint/scoped diffcheck/node syntax/browser3viewports đều exit0. Process probe sau completion không còn PID tsc (đã exit0), không phải lỗi sản phẩm. Chưa deploy/gửi liên hệ ngoài hệ thống.

03/12 tiếp tục landing: kiểm tra lại source hiện tại, không cần sửa thêm UI. Browser verify-landing-contact.cjs exit0 ở1440/768/390 trên landing/contact/about/help: login cam nhất quán, hero đúng2dòng và không CTA đăng nhập, contact clipboard thật, không overflow/pageerror. Đã xem ảnh hero/contact desktop. npm run typecheck và ESLint Public.tsx/LandingProduct.tsx exit0. ERR130 giữ resolved; contact chưa có nơi nhận trực tiếp, chưa deploy.

03/12 yêu cầu trang thanh toán thật: xác minh VPS chưa có module subscription và cả3credential SePay đều chưa cấu hình (chỉboolean,khônginsecret). User xácnhận chỉsandbox/chưaLIVE. Đãbackupsource/DBVPS trước đưa source4file+appendmodels/router+scopedCSP, remote buildapiweb đangchạy; buildmigrate/run riêngexit0. Local npm run build exit0 (Vite4m40,chunkwarningshiệnhữu). Chưabậtthutiền/chưaLIVEcredential. ERR017 SSH inline quoting đã sửa bằngstdin,readinessbooleanxácnhậnthànhcông.

03/12 thanh toán deploy: backup source+DB /opt/khub/backups/subscription-20261203-220652 (dump464935bytes/rootonly), scoped4files+model/router/CSP triểnkhai. Remote dockercomposebuildapiweb exit0; buildmigrate/run exit0; schema0063/orders0 confirmed; up--no-depsapiweb exit0/2APIhealthy. Nginx-tpass, publicHTTPShealth200, POSTIPN{}503messageThanh toán chưa sẵn sàng; moduleimportpass, readyfalse/sandbox, khongcredconfigured. Không cógiao dịch/khôngbậtthutiền. Userxácnhận chưaLIVE. Tiếp: userđăngkýProduction merchantKHub/lấyLIVEcredentials, nạpbímật+IPNsecret khớp rồinghiệmthu providerthật; khônggọipaymentaccepted từ503.

## Chuyển merchant LIVE chỉ phục vụ KHub —03/12/2026
User yêu cầu ngừng LifeSync/dùngmỗiKHub; hiểu phạmvi chuyểnpayment/IPN, khôngxóasourceDBLifeSync. Khôngcòn yêu cầu routerIPNchung. Kiểmtrasựhiệndiệnkey localLifeSync backend.env: merchantIDcó, merchantSecretKeyrỗng; SEPAY_SECRET_KEYcó nhưng source dùng làmIPNfallback, khôngcoilàmerchantkey. Khôngin/copysecret. KHubLIVE vẫn chờmerchantsecret/IPNkhớp trướcđổiURL; chưađổiIPNtrênSePay. Tiếp:userdùngmerchantSecretKeyLIVEđãlưu hoặc tựxácnhậnrotate nếu khôngcònlưu, nạpserver-onlyrồichuyểnIPN.

03/12 landing LIVE theo yêu cầu user: backup4file /opt/khub/backups/landing-20261203/source-before.tar.gz, chuyển LandingProduct/Public/homepage-config/public-experience.css; docker compose build web và up -d --no-deps web exit0, nginx-t pass. Browser HTTPS khub.io.vn/quan-ly-nhan-su-khub ở1440/390: hero login count0, title Nhân sự gọn./Ca làm rõ ràng. đúng2dòng, login header cam, pageErrors[]; evidence docs/verification/landing-contact-live-2026-12-03/results.json. Không đổiDB/API. ERR130 resolved public.

03/12 SePayLIVE credentialentry: userđãrotate key saupastechat; khôngdùngkeychat. Chuẩnbị scripts/configure-sepay-live.ps1 (ReadHostSecureString→JSONSSHstdin; recoveryDPAPI; IPNrandom48bytes→clipboard) + configure-sepay-live-server.py (validateLIVE/atomicenv/rootonlybackup, enabledfalse/cardfalse). UploadhelperVPSthànhcông/py_compilepass; PowerShellparse/Ruffpass; chưachạynhậpkey/chưacredentialtransfer/chưađổiIPN. ERR017 missing VPSscripts dir đãsửa mkdir/upload. Tiếp usertựchạyPS nhậpkey vàpasteIPNsecrettrênSePay; saulưu mớirecreateAPI+bậtflagkiểmchứng.

03/12 landing feature copy/alignment: sửa6thẻ câu ngắn tựnhiên, căntrái mô tả tránhgiãnchữ, subgrid5hàng canh tiêuđề/môtả/list, chuyển2ghi chú thànhlưuýchung. Typecheck/ESLint/Prettier/scopeddiffpass. Browserlocal+public1440/768/390 geometrysame-row/leftalign/nooverflow pass(APIanonymousfixture); publicunmockedscreenshot bổsung. Deploy2file backup /opt/khub/backups/landing-copy-20261203/source-before.tar.gz, buildweb/up--no-deps/nginx-t exit0. Evidence docs/verification/landing-feature-copy-live-2026-12-03/results.json. KhôngđổiAPI/DB. ERR130 resolved.

03/12 ERR131: configure-sepay-live rerun usernhậpsaiformatmerchant, validatorrejecttrướcghi. KiểmVPS envchỉboolean: LIVEmerchantkeyvalidformattrue/IPNvalidformattrue/enabledfalse; cấu hìnhlầnđầucònnguyên. Tạocopy-sepay-ipn.ps1 + read-sepay-ipn.py, uploadVPS600/pycompile vàPSparsepass; helperchỉcopyIPNđãlưuvàoclipboarduser, khôngrotate/reconfigure hoặcprintsecret. Tiếp userchạycopyhelper→dánôIPNSecretKey→lưu, rồi xácminhprovider/bậtAPI sau.

SePay LIVE: user báo đã lưu IPN. Bật BANK_TRANSFER trên VPS, recreate 2 API exit0. HTTPS health 200; POST IPN rỗng không secret 401, secret backend 422 (qua xác thực, không tạo giao dịch). Chưa chứng minh callback từ SePay hay giao dịch thật. Thẻ vẫn tắt.

03/12 pricingwizard theo3ảnh: frontendSubscription/CSS3bước, chọnmớimởorder2cột, consent trướccreateorder, màn3ordercountdown/status/poll/POSTSePayhosted. Giữ6góiKHub/cycles1/3/6/12, khôngcopyPII/discount/referralfake; QRthật tạiSePay. ESLint/typecheckpass; browserfixture1440/390pass3steps/unconfigured/limits/total/consent/formPOST/returnpending/serverpaid/nooverflow/noerrors, đãxemorder1440/390/payment1440. Khônggiaodịchthật. Remotewebbuildđangchạy/chưaclaimdeployxong.

Pricingwizardfinal: push54de62b, remotewebbuild/up--no-deps exit0. Publichttpskhub.io.vn frontendasset+APIfixture1440/390 pass full3steps/paymentPOST/serverpaid/nooverflow/noerrors. KhôngSePaythật/khôngQRfake; QRthật tạiSePay. Verifierthêmoriginoptionđểcheckpublic; screenshotdocs/verification/subscription-payments-2026-12-03.
KH4 test LIVE: gia tam 6.000d/thang tren VPS, backup file gia goc tai /opt/khub/backups/kh4-price-test. Compose build/up exit0, 2 API healthy va PLANS KH4=6000, public health200, bundle Subscription public co gia6000. Don cu giu snapshot; khoi phuc 80000 khi user bao test xong.

03/12 pricingoverviewtheoảnhbổsung: thêmstep0sáugóiKH/thángvớinútNângcấp; step1thờihạn1/3/6/12củađúnggói, chọn→step2→payment. Backgiữngữcảnh. Browserfixture1440/390fullflowpass, lint/typecheckpass. Push219b79d; remotewebbuildđangchạy. Khôngđổigiáserverhoặctạocombokhởitạogiảmgiá.

## Mẫu hợp đồng/phụ lục và thư viện web —03/12/2026
Theo ảnh user: bảng STT/tên/loại/trạng thái/icon, lọc tức thì tên/loại/trạng thái, reset/reload, phân trang10/20/50; xem/sửa/sao chép/ngừng dùng/khôi phục/lịch sử qua API hiện có. Tách ContractTemplates.tsx và CSS riêng; giữ brand KHub. Thêm7 đề cương hợp đồng/thử việc/phụ lục/nội quy/tác phong F&B với link nguồn Dragon, Bộ luật hợp nhất2026, Highlands; mở xem hoặc điền form trước lưu. Không tự seed/ban hành chính sách/chữ ký/tác động lương. [Plan46](46-CONTRACT-TEMPLATE-LIBRARY.md).
Kiểm chứng: npm run typecheck và ESLint targeted exit0; browser Edge API fixture1440/390 pass filter/pagination/preview/copy/archive/library/nooverflow/pageerrors[]. Evidence docs/verification/contract-templates-2026-12-03/results.json; đã xem screenshot bảng desktop/thư viện mobile. API/schema không đổi; fixture không chứng minh DB mới/nguồn provider. ERR-132 setter callback dư đã xóa, fixture rerun pass; ERR-017/092 thao tác cwd/glob được sửa. Không deploy; push riêng phần task, giữ thay đổi ngoài scope.
Bien nhan subscription: man paid co dau tich xanh va phao hoa mot lan, reduced motion, in/luu PDF qua browser print, dung snapshot don. Typecheck/ESLint/Playwright fixture 1440/390 exit0, co assert ban in an nut va ma don. ERR-013 timeout verifier da qua khi doi moc load. Chua deploy, chua co nha cung cap hoa don dien tu.

Overviewfinal219b79d đãdeploybuild/upwebexit0; publicfrontend+APIfixture1440/390 fulloverview→upgrade→term→order→payment→serverpaid pass,noerrors/nooverflow. Verifierlocalsource bịtaskreceiptthayđồngthời, snapshot.run/verify-overview-live.mjs đúngdeploy dùngđểverify, khôngghiđèReceipt. Khônggiao dịchthật.

03/12 ERR-129 tên bộ lọc: user xác nhận tên đúng Khub. Đối chiếu PostgreSQL VPS thấy Branch.name lưu tên cá nhân; source Dashboard/Approvals/Schedule/Payroll và các bộ lọc dùng me.branch.name, API /me đọc Branch.name. Đã đổi đúng một branch sang Khub trong transaction/row lock, revision4→5, audit branch.rename.user_requested, backup tên cũ root-only trên server. Đọc lại session DB mới xác nhận committed name=Khub. Không đổi User.name, chi nhánh khác hoặc tên organization; không thay source/deploy. Người dùng tải lại trang để /me lấy tên mới. Chưa nghiệmthu phiên browser người dùng.

03/12 sidebar: bỏmụcmanager/employee/requests nhãnNhânviêndư, giữgroup/employees/menucon. Commit5accc46chỉ1linedelete, partialindexkhônglấyOwnerWifiGateđangtaskkhác; pushsuccess. RemoteApppatchonly1line/buildwebđangchạy.

Sidebar5accc46 final: ESLintApp/typecheckexit0, remotewebbuild/upsuccess. PublicfrontendAPIfixture #workspace-navigation noemployee/requests pass. InlineNode quotingPowerShellfail→fileverifier.runpass, khôngproducterror.

## Bộ lọc theo số chi nhánh sở hữu —03/12/2026
Yêu cầu bổ sung ERR-129: dropdown liệt kê chi nhánh của tài khoản, chọn phải đổi context dữ liệu. /branches đã lọc BranchOwnership theo user.id ở backend. Tổng quan/Lịch/Công việc/WiFi đã dùng catalog; sửa4 bộ lọc cố định ở Approvals, OwnerApprovalsMobile, Payroll, RegistrationReview sang BranchFilter chung. API /branches là nguồn danh sách, không lấy tên owner; branch inactive được disabled. Đổi X-Branch-ID qua setActiveBranch và reload cùng route để loại cache/forms context cũ. Form đối tượng cụ thể (nhập hợp đồng, duyệt bổ sung công) vẫn khóa branch đúng đối tượng. Không thay RBAC/API/schema hoặc deployment.
Acceptance: owner có2branch→2options, chuyển lựa chọn→request context/Me đổi; tên cá nhân không xuất hiện. ESLint5file/typecheck/scoped diffcheck exit0; scripts/verify-branch-filters.mjs Edge API fixture1440/390 exit0,2options và sessionStorage context đổi, pageerrors[]. Evidence docs/verification/branch-filters-2026-12-03/results.json. Backend ACL không thay; không gọi fixture là PG permission test mới. Chưa deploy bản source này lên VPS.

## Duyệt lịch và cấu hình đăng ký theo5ảnh —04/12/2026
[Plan47](47-REGISTRATION-REVIEW-CONFIGURATION.md): trang chưa mở,3bước, modal toàn màn hình2cột, xanh#0867a9/font Arial-sans,3tab ngày/tuần/tháng, chọn giờ/phút2cột, switches, chọn mẫu ca theo7ngày/copy sang ngày khác; lưu/mở lại DB bằng version/audit. Backend JSONB bổ sung cadence/daily/monthly/allow_overlap/shift_rules, validate template cùngbranch, cửa sổ theo ngày ca/HCM, clamp cuối tháng và harddeadline; worker chốt sau mọi cửa sổ trong tuần. Không tự phân công/công bố, không hạ hardconstraints. Mẫu ca/nhu cầu người chỉnh tại Lịch làm việc; không tự sinh tuần/ca/pushnotification. Các dropdown branch dùng catalog ownership, kèm BranchFilter và4page sửa từtasktrước.
Kiểm chứng: .venv/Scripts/python.exe scripts/run-registration-tests.py —6passed55.19s PostgreSQL riêng khub_registration_test (ACL/version/race/daily/monthly/leap/shift/overlap/worker+weekly regression);2dependency warnings. Ruff checkpass. Browser scripts/verify-registration-config.mjs APIfixture1920/390pass3modes/timepicker/copy/save-reopen/409preserve/nooverflow/noerrors; screenshot đãxem weeklydesktop/dailymobile. Evidence docs/verification/registration-config-2026-12-04/results.json. Typecheck/ESLint targeted kếtquả cuối ghi bổsung. ERR133 resolved sau dời validation trước addpolicy và worker chọn period.end thaystart; CSSglobal legacy được tách khỏi modal mới. Không DDLmigration vì JSONB; không deploy VPS trong task này.

04/12 registration final: npm run typecheck exit0; ESLint BranchFilter/RegistrationReview/RegistrationPolicyForm exit0; Ruff và scoped staged diffcheck exit0. Browser fullwidth1920/390 đãxem, PG6pass. Push scope gồm bộ lọc chi nhánh từtasktrước; không lấy subscription/payment/secret/env đangworktree.


## Bảng chấm công không phân trang —04/12/2026
Theo ảnh và yêu cầu trực tiếp: bỏ Trước/Sau/trang/tổng ở AttendanceCalendar; gom đủ trang API100 để hiển thị tất cả nhân viên theo bộ lọc, STT liên tục; giữ duyệt công/lịch sử. API/schema/quyền/tính giờ không thay.
Checks: npm run typecheck, ESLint AttendanceCalendar và scoped git diff --check exit0. node scripts/verify-attendance-no-pagination.mjs browser API fixture1440/390 pass125nhân viên, trangAPI2, lọc/reset, không pager, pageerrors[]. Evidence docs/verification/attendance-no-pagination-2026-12-04/results.json. [ERR-134](../docs/operations/ERROR-PLAYBOOK.md#err-134-bảng-chấm-công-còn-phân-trang-trái-ảnh-tham-chiếu-04122026). Không nghiệm thu DB mới/deploy; bước tiếp theo tải lại bản đã triển khai để đối chiếu dữ liệu thực.

## Bảng giá trước wizard nâng cấp —04/12/2026
Xác nhận Bảng giá hiện 6 gói; Nâng cấp mới mở bước1 Gói thuê bao, Chọn mở bước2, thanh toán bước3. Hoàn thiện thẻ thời hạn/icon/nút và nhấn gói12tháng, giữ catalog1/3/6/12 và giáKHub đãchốt; không tựáp phíkhởi tạo/giácombo12/15/30 củaảnhthamchiếu. Sửa Back từstep3 vềoverview thay vìstep1 thiếuselected. Typecheck/ESLint/Prettier/scoped diffcheck exit0; browser scripts/verify-subscription-payments.mjs fixture1440/390 exit0, nooverflow/pageerrors. Evidence docs/verification/subscription-payments-2026-12-03/browser-results.json (fixture, không giao dịch thật). Browser lầnđầu HTTPfailure rồi refused, khởiđộng lạiVite từfrontend vàrerunpass; xem ERROR-PLAYBOOK. Chỉpush thayđổiUI này, khôngdeploy.

## Danh mục Bộ phận theo ba ảnh —04/12/2026
Đã tách Departments.tsx/CSS: lọc tên+đang/ngưng/tất cả, Lọc/reset, bảng5cột, phân trang20/50/100 và4nút; modal bộ phận mẫu4tên có chọn tất cả/đã có/disabled; form thêm/sửa tên/mô tả/công tắc active, lỗi giữ form. Backend lưu mô tả/trạng thái lúc tạo, bulk mẫu trong transaction bỏ tên đã có, giữ owner/orgscope/version/audit. Migration0065 sau0064 bổ sung description default rỗng;0064 là prerequisite schema của lát cắt Chức vụ đang cùng workspace, không lấy UI/API chưa hoàn tất của lát cắt đó.
Kiểm chứng: npm run typecheck, ESLint Departments/Catalog và Ruff profiles/migration/test exit0. .venv/Scripts/python.exe scripts/run-department-tests.py —5passed73.63s,2dependency warnings; DB riêng khub_departments_test kiểm quyền, orgscope, description/status, version409, templatevalid/duplicate và hồi quy profiles. Test evidence test-results/departments.xml. Browser scripts/verify-departments.mjs chưa hoàn tất: thiếu bộ nhớ→Target crashed/browserclosed, Vite gián đoạn; đã xem screenshot templates1440, chưa xác nhận fullflow1440/390. ERR080 ghi lịch sử trong ERROR-PLAYBOOK. Không deploy; bước tiếp theo chạy lại browser fixture sau khi tài nguyên máy ổn định và migrate khi triển khai.

## Danh mục Chức vụ theo hai ảnh —04/12/2026
Plan48/ADR031: tách Positions.tsx/CSS; bảng6cột/lọc tên+trạng thái/reset/phân trang20/50/100/xem/thêm/sửa/sao chép/xóa. Form tên/mô tả/active/CMS+KHub HRM, nhóm quyền allowlist/dependencies, lưu mẫu BranchAccessRole atomic, version cảcatalog+role; phân loại hồ sơ không tự cấp grant, gán tài khoản tại Phân quyền. Ngừng chức vụ ngừng mẫu, giữ lựa chọn CMS; xóa chặn employee/grant history và archive role bất biến. Migration0064/model prerequisite đã vào commit77c3af5 của lát cắt Bộ phận cùngworkspace, không sửa lại migration đãcommit; chưa migrate production/deploy.
Kiểm chứng: scripts/run-position-tests.py PostgreSQL riêng khub_positions_v2_test:4passed70.72s; bổsung -k concurrent --junitxml=test-results/positions-race.xml:1passed17.91s (race200/409, đúng1version và chặn xóa role cógrant); rerun -k filter_pagination --junitxml=test-results/positions-template.xml:1passed16.94s sau chặn omission permissions/role_version khiarchive. 5testkhácnhau;2dependencywarnings, không gọi fixtures là production. Browser scripts/verify-positions.mjs API fixture1920/390 exit0: filters/pagination/create/reopen/dependency/copy/delete/409preserve/usedguard/nooverflow/errors[], đãxem screenshots modaldesktop/mobile; evidence docs/verification/positions-2026-12-04/results.json. npm run typecheck, ESLint Positions/Catalog, Prettier TSX/CSS và Ruff scoped exit0; scoped diffcheck kếtquả ở commit. ERR136 resolved: archive role thayDELETE; ERR080/ERR001 phục hồi Docker khôngresetvolume, chạy kiểmtra tuần tự sau memory failure. Bước tiếp: triển khai migration khi có yêu cầu deploy, nghiệm thu trên dữ liệu thực.
## AI và nghiệm thu lõi theo tờ nhiệm vụ —04/12/2026

Đang thực hiện theo yêu cầu trực tiếp: T07/T10/T11, bốn nhóm AI online, đánh giá AI, PostgreSQL toàn luồng và Docker sạch/backup/restore. Đã đọc đủ10ảnh gốc trong RAG: indexing→chunk→embedding→retrieval→generation/citation/evaluation, không phải fine-tuning. Không sửa/ingest ảnh nguồn thành nội quy. Cấu hình local AI_BASE_URL/AI_MODEL/AI_API_KEY đều chưa có; đã hỏi provider và hướng dẫn nhập key riêng, tiếp tục phần độc lập. Acceptance: shortlist hợp lệ/quyền backend/fallback thật; dataset tổng hợp tách online/mock; API workflow qua PG mới; Compose project/DB mới, không reset môi trường hiện hữu. Dự kiến sửa ai.py/tests, công cụ đánh giá/nghiệm thu và docs liên quan; không deploy VPS.


## Audit bảo mật thực tế —04/12/2026
Read-only source sản phẩm; PostgreSQL riêng: `.venv\Scripts\python.exe .run/security-audit-runner.py` exit0,22passed1skipped140s (Redis thật thiếu TEST_REDIS_URL). SQL payload/search, DB safe error, limiter/body/proxy, branch revocation/private files pass trong scope. Mở ERR-137 hashing budget, ERR-138 wildcard search; email registration409 cho phép suy đoán tồn tại email. [Evidence](../docs/verification/SECURITY-AUDIT-2026-12-04.md), JUnit test-results/security-audit-2026-12-04.xml. Chưa sửa product/chưa public penetration/loadtest/chưa chứng nhận không rò rỉ hoặc chống DDoS. Tiếp: harden hashing/search, isolated Redis và kiểm config deployment thật.

## Mật khẩu đăng ký8ký tự và thanh độ mạnh —04/12/2026
Frontend Auth đăngkýowner/employee dùngmin8 + Unicodeletter/decimal/specialpattern, confirm8, giữshow/hide/CapsLock vàmatchcheck. PasswordStrength cómeter4mức đỏ/cam/vàng/xanh, checklistlive, tiếngViệt/English và nhãnxanh đạt yêu cầu khônghứa antoàntuyệtđối; input liênkết mô tảaccessible. Backend RegistrationPassword kếthừa cho AccountRegister/OwnerRegister, requiredletter/number/special và8..128. Không đổi login/activation/reset/admin, khôngmigration/DB/userdata. Kiểm scripts/check-registration-password.py14casespass; scripts/verify-registration-password.mjs fixture1440/390 exit0fourcolors/eightvalid/confirmpass/lettersonlyinvalid/noerrors/nooverflow, evidence docs/verification/registration-password-2026-12-04/results.json. Typecheck exit0; ESLint warningexporthelper sửa thànhlocal rồi rerun, Ruffpass. Chưa deploy. ERR017/ERR092 ghi thao táctra cứu/modulepath và cáchsửa.

04/12 password final: typecheck/ESLint exit0, Prettierwrite/check4filesexit0; giữCRLFAuth đểkhôngdiffwholefile vàcheck end-of-linecrlf riêng. Backend14case/browser1440/390 pass. Chưa commit/push/deploy tronglượtnày.


## Sửa lỗi audit bảo mật —04/12/2026
Đã sửa: `hash_password()` dùng semaphore4 chung với verify và thay các HTTP password-hash call sites; owner registration không tiết lộ email tồn tại trước OTP, chỉ trả409 sau mã đúng; search nhân viên/catalog/management/organization/payroll/KPI/voucher dùng `icontains(autoescape=True)` để `%`, `_`, `\` là dữ liệu. Ruff/diffcheck pass. PostgreSQL regression rerun chọn lọc 2passed; Redis cô lập `python .run/security-real-redis.py` exit0, 1passed6.05s. Full suite trước patch có 32passed nhưng fixture private-file login401 chưa xác minh trong lượt đó; không dùng làm pass. Xem [security audit](../docs/verification/SECURITY-AUDIT-2026-12-04.md) và [security hardening](../docs/operations/SECURITY-REDIS-LOAD-BALANCE.md). Chưa deploy/public pentest/WAF; bootstrap/seed hash trực tiếp chỉ dùng offline.
## AI local/RAG và nghiệm thu lõi —04/12/2026 (cập nhật)

Đã triển khai backend/app/project_knowledge.py, corpus backend/knowledge/project.md, UI `/project-knowledge`, link Hỗ trợ, policy employee/owner, fallback sources_only/no_evidence, keyword retrieval và optional Ollama local `/api/embed` + `/api/chat` có citation allowlist, giới hạn đồng thời/timeout/SSRF. Đọc đủ10 ảnh RAG trong `RAG/`: chunking, embedding, retrieval, prompt/citation, evaluation; không coi là fine-tuning và không ingest ảnh nguồn.

Kết quả thực: `.venv/Scripts/python.exe scripts/evaluate_ai.py` 30 case rule acceptance pass; `scripts/evaluate_project_knowledge.py` 30 câu retrieval, recall@4 holdout=1.0, 5 unknown và 5 security probes nguồn chỉ từ corpus. `scripts/run-core-acceptance.py` trên DB PostgreSQL mới: **35 passed**, 2 dependency warnings, evidence `docs/verification/core-acceptance-2026-12-04`. Bao gồm AI stale snapshot/session, luồng đăng ký→AI→manual→solver→apply→publish→swap→report, RBAC, race, exclusion và knowledge local.

Frontend host build sau khi giải phóng RAM: Vite 4.800 modules, exit0, sealed 299 source files/120 assets bằng `scripts/seal-frontend-build.py`; cảnh báo chunk lớn và dynamic import đã ghi nhận. Docker isolated `scripts/verify-release.py --prebuilt-web`: config, backend/frontend image, DB mới, migration lặp, API/worker/Redis, synthetic login, pg_dump/restore DB khác, checksum bảng và runtime role pass; evidence `docs/verification/khub-accept-ad1240bd/result.json`. Không chạm container/DB dự án hiện hữu.

Giới hạn còn lại: máy chưa có Ollama runtime/model (docker pull trước đó bị EOF do memory pressure), nên `local_verified=false`; RAG hiện chạy keyword/sources_only và adapter local đã test mock/citation nhưng chưa gọi mô hình local thật. Không claim provider online, model quality hoặc fine-tuning. Bước tiếp theo nếu muốn AI trả lời sinh câu thật: cài Ollama và model chat đa ngôn ngữ + embedding trên máy/host, đặt `RAG_CHAT_MODEL`/`RAG_EMBED_MODEL`, chạy `scripts/evaluate_project_knowledge.py --local` và `scripts/verify-project-knowledge.mjs` trên container isolated.

## Chuẩn hóa tên dự án Docker local thành KHub và rà soát ngoài RAG — 04/12/2026

Theo yêu cầu trực tiếp, giữ nguyên RAG/sourceđanglàm. Source Compose đã namekhub nhưng runtime container còn nhãncamoc. Đã backupcustom/listcatalog, stopold→copyvolume riêngkhub_khub_db→đối chiếu số dòng từngbảng→DBRedis2APIhealthy/workerup→gỡcontainerold. Volumecamoc_camoc_db giữrollback; web/migrateCreated như trạng thái trước, không tựmigrate/deploysource mới. Runtime vẫn DB/rolecamoc bêntrong theo imagecũ, cấuhình vận hành đúng `.run/docker-rename-20261204-115532/compose.runtime.json`; không gọi source/runtime đãđồngbộtoànbộ. Sửa mô tả lỗi thời ởIMPLEMENTATION; ERD/class vẫn lõi. Evidence/hướngdẫn [đổi project](../docs/operations/DOCKER-PROJECT-RENAME-2026-12-04.md). ERR143createflag đãsửa, Redishealth dollarCompose đãescape/rerunhealthy. Không chạm projectkhác hoặc xóa volume/DB, không chạy lại suite để suy passcho worktree đangthayđổi.

## Đồng bộ toàn bộ Docker KHub và kiểm tra ngoài RAG —04/12/2026

Theo yêu cầu “đổi hết và kiểm tra fix”: backupcustom trước ALTERDB/roles, camoc→khub, camoc→khub_owner/camoc_app→khub_app giữOID/ownership. CredentialDocker riêng.env.docker (gitignored/dockerignored), không đổi.envnative hoặc fileRAG; compose.local.yaml env_file!override tránh mergecredentialnative. scripts/docker-local.ps1 là lệnh vận hành. Giữ volumeoldofflinecho rollback; xóa networkcamoc_default và tagimagecamoc khôngcònsửdụng, khôngxóavolumedữliệu.

Backendbuild và migration0016→0065 exit0;42bảngcũ không giảm sốdòng. RestorebackupDBriêngkhub_pre_sync_check exit0, hashID/login/passwordhashusers khớp; rolekhub_app superuser/createdb/createrole/schemaCREATE/migrationDML đều false. DB/Redis/2APIhealthy,workerup,weblocalhost8080up;nginx-tpass. Verify-runtime-source:137Pythonfilescủa2APIvàworker khớphost,299frontendinputkhớpsealedmanifest;120assetquaHTTPchecksumkhớp. KhôngcònDB/role/constraint/envruntimecamoc.

Kiểmtra ngoàiRAG: scripts/run-core-acceptance.py với9suite workflows/branch_scope/database_security/security_hardening/owner_email_verification/catalog/departments/templates/registration_configuration: **41passed196.05s**,2dependencydeprecationwarnings. DBtestmớiriêng,khôngghiDBvậnhành. BrowserEdgeDockerthật1440/390 loginvisible/titleKHub/nooverflow/pageerrors[]; đãxem2screenshot. APIhealth/login200,me401khiẩn danh,invalidlogin401. KhôngtựresetmậtkhẩuhoặcmạodanhuserđểUATphiênthật.

Evidence: docs/verification/khub-sync-2026-12-04 (browser.json/source-runtime.json/summary.json), core-acceptance-2026-12-04/pytest.xml;backuplocal.run/khub-sync-20261204-120036. ERR144restoretmpđãxửlý,ERR143createflagđãxửlý. HướngdẫnDOCKER-LOCAL.mdthaycấuhìnhtạmcủalượtđổiprojecttrước. RAG/modelvàdịchvụngoàigiữtrạngtháiriêng;khôngclaimmọimodulehoặcproductionđãnghiệmthu từ41tests.

## Kiểm tra logic BSSID/GPS điện thoại —04/12/2026

Theo yêu cầu chỉkiểmtra: Java KHubWifiPlugin đọcWifiInfoSSID/BSSID, SwiftNEHotspotNetwork.fetchCurrent vớiCLLocationManagerfullAccuracy, entitlementWiFi vàđăngkýbridgeđãcó. AttendanceDevice lấy navigator.geolocation highaccuracy/maximumAge0/timeout15s, latitude/longitude/accuracy/timestamp vàđọclạiWiFi khigửiproof. Backendcompany_wifi soSSID/BSSIDbranchởcảin/out;position chặncũ>60s/tươnglai>5s/accuracyquángưỡng, Haversine+accuracyphảinằmtrongradius. Không lấyMACđiệnthoại; đây làMACradiocủađiểmphát. Proofclientkhônglàhardwareattestation.

Chạy `.venv/Scripts/python.exe scripts/run-core-acceptance.py backend/tests/test_attendance_device.py` trênDBtestmới:7passed38.40s/2dependencywarnings. Evidence docs/verification/attendance-device-audit-2026-12-04. Testchứngminhbackend/fixtureWebAuthn,WIFI/GPSbad/replay/quyền,khôngphảiđọcAPIphầncứngthật. iOSgeneratedcapacitorconfigchưacóserverURL, pbxprojchưacóDEVELOPMENT_TEAM;entitlementchỉwifi-info,khôngcóAssociatedDomains. Chưan build/sign/install/UATiPhone. KhôngsửasourceRAG/native/apphoặcconfigthiếtbịtronglượtkiểmtra.

## RAG chỉ hướng dẫn người dùng —04/12/2026
Theo phạmvi mới đãchốt: project.md bỏstack/API/SQL/revision/thuậttoánnộibộ; chỉ côngdụng/thao tác/quytrình/chính sách đãcôngbố. Loader APPROVED_FILES=(project.md), khôngglob; khôngDB/toolsđọcfiletùyý. Refusal trước retrieval/model cho câu hỏi kỹthuật/riêngtư thườnggặp; khôngcoiguardkeyword làbiênbảomật. UI mô tả phạmvi. Chạy `.venv/Scripts/python.exe scripts/run-core-acceptance.py backend/tests/test_project_knowledge.py`:8passed12.71s/2deprecationwarnings. Tests nguồnallowlistcanary/noexternalURL/auth/citation/fallback/busy vàrefusalnocall. Eval30câu tổnghợp dev10/holdout20:recall@4section1.0,khôngđo modelthật; evidence project-knowledge-2026-12-04/retrieval.json. Ruff/ESLint/Prettier/scopeddiffcheckpass. Chưa deployVPS/chưacàimodel/chưatestchấtlượngLLM; tiếp chỉmục bền/ngân sáchtàinguyên/modelrunner trênVPS6GB. Khôngthayschema/credential/dữliệuvậnhành.

## Tùy chỉnh AI API nghiệp vụ KHub —04/12/2026
Theo useryêucầu tài liệuAPI/customsystemprompt: backend/app/ai.py có SYSTEM_PROMPT KHub versionkhub-candidate-order-v3 (scopeF&B, availability/skills/hours/rest, chỉadvice, khôngwrites, khôngsuygiờcông/lương); strictPydanticschemaforbidextra vàreasonlistbounds trướckiểmID/facts. Payload aliases/score/reasons/minutesgiữnguyên, khônggửitên/nhãncatựdo. Giữ explanationtemplateKHub, providerchỉrank. Tài liệu [KHUB-AI-API](../docs/operations/KHUB-AI-API.md) mô tảAPIquyền/error/config/prompt/privacy/khácfine-tuning; khôngingestRAG. `.venv/Scripts/python.exe scripts/run-core-acceptance.py backend/tests/test_khub_ai_contract.py backend/tests/test_domain_solver_ai.py backend/tests/test_ai_acceptance.py`:16passed24.57s,2deprecationwarnings, PGtestmới. Ruff/scopeddiffcheckpass. Evidence docs/verification/core-acceptance-2026-12-04/pytest.xml. Mockproviderkhônglàonline; chưaproviderthật/chưadeploy/fine-tune. Tiếp chọnproviderđãduyệt,nhậpkeyriêngvàsmokethật/đochấtlượng; khônglưukeyvàoGit/chat.

## Tiếp tục AI API —04/12/2026
Đãkiểmtrabooleanconfig .env/.env.docker sau unquote: AI_BASE_URL/MODEL/KEY đềutrống; khônginvalue/secret. Chuẩnbị scripts/configure-khub-ai.py nhậpkeyẩn,getHTTPSbase/model, chỉsửa3biến trongenvgitignored, optional3syntheticsmoke, khôngrestart. Ruff/--helppass. `python scripts/evaluate_ai.py`:30cases rule_acceptance_passedtrue,online_verifiedfalse,provider_configuredfalse. Chờ userchọnprovider/cókey; khônggiảonline hoặc tựchọndịchvụtínhphí. Promptv3và16testtrước đãđạt; chưadeployVPS.

## Gemini + Grok xAI dự phòng —04/12/2026
Userủyquyềntíchhợp2API: AI_PROVIDER_MODE=gemini_grok, officialfixedHTTPS endpoints, key/modelriêng; legacydefaultgiữhồiquy. configured_providers chọnGeminitrước,Groksau,tốiđa2attempts; timeout/network/429/5xx/schemafactsinvalidchuyểndựphòng,4xxkhácdừng; chungpromptv3/validation/contextgiảdanh. Responseprovidernullable,frontendtypeđicùng. Helper --dual nhậphai keyẩn/modelID, optionalsmoketáchmỗibên3syntheticrequests; khôngrestart/deploy/đặtmặcđịnhmodelchưaxácminh. Tài liệu docs/operations/KHUB-AI-API.md cậpnhậtendpoint/config/policy/nguồnchínhthức. RunnerPGriêng4suites(ai_dual_provider/khub_ai_contract/domain_solver_ai/ai_acceptance):25passed28.07s/2deprecationwarnings. Ruff/py_compile/scopeddiffcheckpass; evaluate_ai30casebaselinepass,provider_configuredfalse/online_verifiedfalse. Typecheckđangchạy. Chưa cókey/modelthật,khônggọiAPItrảphí/chưadeployVPS. Tiếp usernhậpkeyriêng bằng configure-khub-ai --target docker --dual --smoke rồi xemartifact từngprovider.

## Đính chính Gemini + Groq —04/12/2026
Theo userxácnhận GroqkhôngGrok: đổi AI_PROVIDER_MODE=gemini_groq và GROQ_API_KEY/GROQ_MODEL, endpointofficial https://api.groq.com/openai/v1; khôngtựchuyểncredentialxAI. Helper--dual defaultmodel gemini-3.5-flash-lite/openai/gpt-oss-20b (Enterchọn), nhậpkeyẩn, smoke riênggemini/groq; modelavailability/quota chờkeythật. Types/docs/envexample/testđicùng. RunnerPGmới4suite ai_dual_provider/khub_ai_contract/domain_solver_ai/ai_acceptance:25passed29.29s/2deprecationwarnings. Testsassert exacthost/path vàfailover; Ruff/compile/helperhelp/scopeddiffcheckpass. Chưa gọiAPIthật/chưarestart/deployVPS; userchạylạihelperđểlưumode/keyđúng.

## Kiểm API thật sau nhập key —04/12/2026
Userhelper lưu.env.docker; khônginsecret. Geminiartifactbanđầu2/3online,1fallback4.248s nênonline_verifiedfalse. Groqrecheck3/3online,valid/inputunchangedtrue; Geminidiagnostic1requestonline,nhưngchưađạtổnđịnhtoànbộrecheck. ERR145 nguyênnhânbanđầuchưaxácminh; thêm logan toànprovider/type/status vàhelperkhôngdừngkiểmGroqkhiGeminifail. Evidence ai-smoke-gemini.json/ai-smoke-gemini-recheck.json/ai-smoke-groq-recheck.json. Khônggửidữliệuthật/chưarestart/deployVPS.

## Kích hoạt AI local và chẩn đoán Gemini —04/12/2026
Useryêucầulàmthật: Gemini diagnostic3syntheticresponses HTTP200/finishstop/schemađúng/4candidateđủ,online3/3. Lỗifallbackcũ chưa táihiện,khôngxácnhận timeout/quota/keyerror. Runtime buildapi exit0 rồi up-d--no-deps--no-buildapi recreate2APIlocal,khôngmigration/worker/web/DBwrite. Probe từkhub-api-1 và2 mỗi bênGemini/Groq:4/4onlinepromptv3/modegemini_groq. dockerps2healthy; HTTP8080health200/meanonymous401. Evidence docs/verification/ai-runtime-2026-12-04/results.json. Giữnguyêncredential,khônginsecret/PII,chỉsyntheticcall. AIgiờactiveDockerlocal; chưaVPS/chưabrowserUATnhânviênthật. ERR145 nguyênnhâncũcònchưaxácminh; safelogtype/statusđãđónggói đểtheodõilầnsau.
## Thử build iOS qua xtool —04/12/2026

Theo yêu cầu trực tiếp đã đọc repositoryxtool vàclonepre/2.x vào.run/xtool-beta,đọchướngdẫnLinux/Windows+source. Đây làhướngcrosscompilekhôngbắtbuộcMac;nhậnđịnhtrước“luôncầnMac”quátuyệtđối. Máy chỉWSLdocker-desktop,chưaUbuntu/Swift/SDK,Xcode.xipchưacótrongDownloads. ĐãhỏingườidùngtảiXIPquaAppleauthenticationrồicungcấpđườngdẫn,khônghỏisecret. KHubCapacitorcóstoryboard;xtool2betacảnhbáohỗtrợLinuxstoryboard/assetcatalogchưađủ,cầnthửbuildthậtsaukhiSDKsẵn. ChưabuildIPA/chưasign/chưacàiapp;khôngsửanative/RAGhoặcdistroDocker. Hướngdẫn docs/operations/IOS-XTOOL.md.


## Chạy KHub cổng5173 —04/12/2026
Useryêucầubỏ8000dùng5173: native8000healthtimeout,khôngkillprocess. compose.localweb thêmloopback5173->8080giữ8080; .env.dockerdevelopment thêm2originlocalhost/127.0.0.1:5173khôngđổisecret. Recreate2API/webno-build,no-deps;2healthywebStarted. HTTP5173root/health200,invalidloginsynthetic401xácnhậnoriginđượcphép. Initialprobe10061trướcwebstartđãrerunpass. Gemini/Groqgiữenvđãlưu;khôngVPS/DBmutation. 5173nayphụcvụDockerbuiltfrontend,khôngViteHMR.

## Khôi phục datasource native5173 —04/12/2026
ERR146: owneraccountcóactiveownerDBnative,khôngcóDocker; agentmapDocker5173gâynhầmdatasource. ĐãbỏDocker5173,giữ8080;Vite5173proxy8000khôiphục. Probe8000/5173health200. Khôngcopyuser/resetpassword/DBmutation. HelpernativeAIbind10048vì8000đãđượcbênkháckhởichạy;khôngkilllặplại,chưachứngminhAIconfigprocessđó. Userđăngnhậplạibằngmậtkhẩucũ,nếuMFAtheoluồnghiệnhữu.

## Nhóm chat, tác vụ và kết quả chấm công theo ảnh —04/12/2026
Triển khai plan50: chat responsive, avatar/sự kiện tạo nhóm, composer/menu5tác vụ; ảnhJPEGPNG/PDF private<=700KB qua validator; poll1vote/user có đổi lựa chọn, nhắc hẹn workerinapp có eventkey/sentflag. Migration0066/model/types đi cùng. Nhóm1ngườitạođượcphép,chatcánhânvẫn2người. Receiptmobilefullscreen, server timestamps/status, share/note link, khôngfakeĐúnggiờ/PII/onlinecount. BộPG chat_actions+employee_mobile:11passed90.04s; bổsungPDF/singlegroup+attendanceregression:11passed87.35s. Browserfixture1440/390chat create/text/5actions/ảnhPDF/poll/reminder vàcheckoutvirtualpasskey/GPS đạt,noerrors/nooverflow; khôngcamera/thếtbịthật. Typecheck lượt trướcpass, final đangxácnhận; Ruff/ESLint/nodecheckpass. Evidence chat-reference-2026-12-04,checkout-reference-2026-12-04,core-acceptance-2026-12-04. Lỗi pollreplay409 đãsửa bằng so definition khôngso mutablevotes; localAppViteTDZ phầnRAGđãchỉnhkhônggộmRAGvàocommitchat. Chưa migrateDBvậnhành/deployVPS. Tiếp: migrate0066+API/worker release, UAT camera/share thật.

04/12 chatreceipt final: TypeScript và ESLint exit0; browser chat1440/390 tạo/text/ảnhPDF/poll/reminder5actions và checkout1440/390 virtualpasskey/GPS,nooverflow/pageerrors[] đều exit0. Receiptmobile geometry y0/height900 đúng viewport và đãxemảnh. Chưa chứngnhận camera/OSshare thật hoặc khớp100%mọithiếtbị. Commit chỉ18filescopechat/receipt, không chứa secret hoặc worktreeAI/RAG.

## Ba thao tác trong danh sách nhân viên —04/12/2026
Theo ảnh và yêu cầu push: cột thao tác từ trái sang phải là thông tin chi tiết (ContactRound), thiết bị chấm công (Smartphone), menu ba chấm. Thiết bị tải managed-devices với employee_id; backend owner-only, kiểm tra nhân viên thuộc chi nhánh hiện tại trước lọc và phân trang. Menu mở các chỉnh sửa qua form hồ sơ hiện có, mời tài khoản và xác nhận nghỉ việc qua luồng lưu trữ hiện hữu; đổi chi nhánh báo chưa hỗ trợ, chưa triển khai nghiệp vụ chuyển hồ sơ. Portal tránh menu bị cắt trong bảng, Escape/outside/blur đóng và trả focus.
Kiểm chứng: npm run typecheck, ESLint EmployeeActions/EmployeeDirectory exit0; Ruff check/format đạt. scripts/verify-employee-actions.mjs browser Edge1440 với API giả lập: thứ tự3icon, employee_id trong request, dialog thiết bị, menu/Escape/focus đạt, không pageerror. PostgreSQL mới qua scripts/run-core-acceptance.py backend/tests/test_attendance_device.py -k managed_devices_employee_scope:1passed7deselected23.32s,2dependencywarnings; evidence docs/verification/core-acceptance-2026-12-04/pytest.xml. Không nghiệm thu thiết bị vật lý. ERR-017 tái diễn thao tác path đã xử lý; không đổi DB vận hành/deploy. Bước tiếp: UAT thiết bị thật; nghiệp vụ chuyển chi nhánh cần lát cắt riêng.

## RAG sinh câu trả lời trên local5173 —04/12/2026
UserủyquyềndùngGemini/Groq chohỏiđáphướngdẫn: project_knowledgeproviderbranch opt-inRAG_GENERATION_MODE=providers, chỉretrievedallowlist/citationvalidation/boundedfailover; localdefaultgiữ. HeaderTools thêmHỏiAIKHubtrựctiếp. PGsuite9passed15.41s,Ruff/ESLintpass. Runtimeactivationbịautoreviewtừchốistop/relaunch,cầnuserrestartforegroundqua scripts/run-rag-local.ps1; chưaclaimwebonline. Đãchuẩnbịsmokethậtsynthetic câuđăngkýca. KhôngđổiVPS/database/account/secret.

## Hồ sơ theo hai ảnh và bộ chọn ngày —04/12/2026
Plan51: PersonalProfile dùngchung account/nhânviênownerchọn, Arial18/header22/cột395/avatar224/tab/cardspacing theoảnh; dữliệu/brandKHubgiữthật. Directory chi tiết vàEmployeeActions.onEdit mởtrangchung; actionlương/chứcvụ/hạchtoán focus đúngfieldformhiệnhữu; nghỉviệc dùngDELETEversion/query vàguardcũ. Đổi chi nhánh chỉnoticechưahỗtrợ, khôngfakeworkflow. IdentityEditorCCCĐ/hộchiếu1000px/2cột/preview/requirednumber+date+ảnh/lưu+busy; endpointowneraccount/owneremployee/selfemployee riêng, scope+version+branch/accountlock+audit. GETảnhno-store/querygcTime0, metadatachỉflags, decodeJPEG/PNG chuẩnhoáprivate_files; JSONBgiữảnh khi cậpnhậtfieldkhác, khôngmigration/ngoạiprovider. DateInputnhẹ gõdd/mm/yyyy, tháng/nămtrựctiếp/ngàynhuận/minmax/hômnay/xóa/Escape; dùngtrongpersonal/mobile/employee/invitation/filterbirthdate. ERR146 Escape trướcđóngparentRadix, sửacờdata-date-open vàguardModal; browserrerunpass.
PG .venv/Scripts/python.exe scripts/run-profile-identity-tests.py:10passed46.66s/2dependencywarnings, riêngkhub_profile_identity_test, ba suite identity/accountprofile/employeerecords: ACL/crossbranch/selfisolation/privateflags/imageinvalidrollback/dateinvalid/version/race200-409 vàhồsơ/Excelhồiquy. Browser scripts/verify-profile-reference.mjs fixture1590/390×own/employee pass save/reopen/passport/409preserve/basicupdate/daytyping/leapday/Escape/actions/nooverflow/pageerrors[]; fullshellscripts/verify-profile-shell.mjs1920/390pass ownerprofile/identity/directorytodetail, ảnhđãxem. Evidence docs/verification/profile-reference-2026-12-04/results.json vàshell-results.json; ảnhfixturesynthetic, khôngPIIthật. Typecheck/ESLint trướcfinalpass, Prettier/Rufffinalvàrerunbrowser saupatchcuốighi bổsung. Chưa push/deploy; khôngclaimpixelperfectmọithiếtbị hoặcngàytenurelàngàycôngthực.

04/12 RAGlocalportfix: userbind8000WinError10048. run-rag-local.ps1 default8001 probeportloopbacktrướckhởiđộng,syncViteproxygiữwebsite5173,vẫnDBnative; khôngkillbackendcũ. Scriptparsecheck, runtimecầnuserchạylại.

04/12 hồsơ final: TypeScript exit0; ESLint10TSX exit0; Prettier13files --end-of-line auto exit0 (giữnewlinefilecũ); Ruff6Python exit0; scopedgitdiffcheck exit0. PGsectionregression -k employee_documents sauguardtên120/80vànoteattendance:1passed5.66s/9deselected/2depwarnings, ảnhgiữsauPUTbasic/note. Fullsuite10passed46.66s trướcđó; khôngcộngrerunthànhtestmới. Fullshell1920/390 rerun exit0 cócảactionmenuonEditvàdetailentry; screenshotdesktop/mobile đãxem. Source đầyđủlocal, khôngpush/deploy.

## Nút nổi trợ lý và AI phân công tách biệt —04/12/2026
Theo user: KnowledgeAssistant núttrònKcam/gócdưới, mởpanelhỏiđápnhỏ, Escape/close/focusreturn/mobilebottomsafearea; bỏnúttextheader,giữroutefullpage. Chỉauthenticatedowner/employee,khôngadmin. Employee directory cólinkđếnschedule; tại chọnrequirementca ghiNhânviênphùhợpvớica và3tiêuchí availability/skills/allocatedhours, APIrecommendationsgiữnguyênquyền/validator. RAGproviderschỉguidecorpus riêng,khôngđưa hồsơvàochat. run-rag-local.ps1 thựcchạyforeground8001/uvicornPID37712,5173proxyhealth200; nativeDBtài khoảncũgiữ. RealGeminisyntheticguide modeonline/citationĐăngkýcavàthờigianrảnh; browserwidget owner/employee360/390opens/closes/focus/noerrorspass. ESLintpass,TypeScriptfinalđangđợi. KhôngrestartDB/VPS/pushtronglượtnày. Toolpatchsubstring/cwderrđãsửaquareread,khôngcoilàproductrootcause.

## Commit va push toan bo theo yeu cau -04/12/2026
Kiem tra staged secret: khong phat hien credential local/provider key/private key. npm run typecheck exit0; Python compileall backend/app scripts exit0; git -c core.whitespace=cr-at-eol diff --cached --check exit0 (ERR-088). Gom thay doi ho so, AI/RAG, security, Docker, scripts va docs; khong dua env rieng/evidence/backup bi gitignore vao Git. Push main theo yeu cau truc tiep; khong deploy, khong chay lai toan bo PostgreSQL suite trong luot push.

04/12 tinhgọntrợlýtheoảnh: bỏsubtitleHướngdẫn/Quytrình/Chínhsáchvàđoạnmôtảgiớihạntrênform; guardnguồn/quyềnbackendgiữ. ChữKởtrigger/headerthànhSVGbotnhiềumàutím/xanh/cam/vàng,khôngassetngoài. Prettier/ESLinttargetedpass;khôngđổiAPI/model/runtime.

## Sua icon thao tac con cu sau refresh -04/12/2026
ERR-147: legacy list cho delegated employee van Pencil/Ticket/Archive; thay ContactRound/Smartphone/shared overflow, giu permission scopes. Serializer them account_role de an overflow owner/admin, khong suy tu position. Device button delegated disabled vi API owner-only. Browser fixture owner va employee tren5173 deu pass menu/Escape/focus/owner-row-hidden; TypeScript exit0, ESLint/Ruff pass, PG CRUD regression 1passed11deselected29.09s/2depwarnings. Evidence core-acceptance-2026-12-04/pytest.xml. API native8001 khong --reload: can khoi dong lai foreground de nap account_role; khong tu kill process. Chi push file scope nay; RAG thay doi song song khong gom.

## Tin tuyển dụng: tám cột theo ảnh —04/12/2026
Recruitment.tsx đổi thứ tự tiêu đề #/Tin tuyển dụng/Chi nhánh/Kênh đăng/Ứng viên/Hạn nhận/Trạng thái/Thao tác; header cả khi rỗng, STT theo trang30. API post_dict thêm candidate_count theo post+branch; types đồng bộ. Kênh đăng/hạn nhận chưa có trường lưu, ghi Chưa thiết lập; vị trí/chỉ tiêu trong details. Nút Tạo tin tuyển dụng giữ quyền cũ. PostgreSQL runner recruitment:3passed37.22s/2dependencywarnings, evidence docs/verification/core-acceptance-2026-12-04/pytest.xml. Ruff/ESLint/Prettier/scopeddiffcheck exit0. Typecheck đang chờ. ERR017 ghi lỗi tra cứu đường dẫn; chưa browser visual review. Tiếp: đối chiếu trực quan và bổ sung dữ liệu kênh đăng/hạn nhận nếu có yêu cầu nghiệp vụ.

04/12 RAGcomposer: bỏlabelCâuhỏicủabạn,giữaria-label;EnterrequestSubmit/ShiftEnternewline/IMEguard. Greetlocalhi/hello/chào khônggọiAPI,shortnon-greetinghiệnlỗirõthaydisabledimlặng; backendmin3giữnguyên. Browserwidgetfixture4caseowneremployee360390gửiEntervànhậnanswerpass,khôngsuyrarealusersessionpass. ESLint/Prettierpass.
Typecheck cuối lượt: npm run typecheck exit0. Chưa kiểm chứng trực quan browser; không claim giống ảnh tuyệt đối.

04/12 ERR-148: public khub.io.vn read-only diagnosis confirms old VPS archive (/opt/khub no .git, EmployeeDirectory lacks ContactRound/EmployeeActions), not current GitHub main. CI only checks/builds, no auto deploy. Agent earlier localhost instruction did not address user public site. Actual VPS release remains pending; no server mutation in diagnostic.

04/12 RAGMessenger: thayform1answerbằngtranscriptbubbleuserphải/bottrái,cleardraftngaysend,Enter/ShiftEnter,typing,busyrefchốngdouble,statuserror+retrygiữquestion,sourcecollapsible. Greetinghi xửlýlocalkhôngfakeprovider; câuhỏihướngdẫnvẫngọiAPI. Panelgiữmountkhiđóngđểmấthistorykhông xảyra,resetkhiaccount/branchkeyđổi; khôngpersistPIIlênstorage/providerhistory. Browserfixture4caseowneremployee360390gửihi→gửiquestionbằngEnter,2userbubbles/inputcleared/answer/noerrorspass;ESLint/Prettierpass. Khôngbackendmutation/VPS.

04/12 kiểm tra user chưa thấy bảng: HTTP localhost5173 trả Vite/sourceRecruitment mới no-cache; node .run/check-recruitment-local.cjs browserEdge route /recruitment/posts với APIfixture rỗng trả đúng8header và pageerrors[]. Không chứng nhận phiên đăng nhập user/APIthật. khub.io.vn trả productionHTML, chưa deploy patch local. Không restart/đổi datasource/deploy trong lượt này.

04/12 ERR-148 corrected: auto-deploy DOES exist via khub-release.timer/service and /usr/local/sbin/khub-release; /opt/khub-github is separate checkout. Latest commits detected in journal but checks failure stops release. Earlier inspection of runtime directory alone was incomplete; public site stale because release gate failed, not missing automation.

## Thanh lọc Tin tuyển dụng theo ảnh —04/12/2026
Recruitment.tsx + recruitment-posts.css: thanh gọn3select/search/menu reset/Lọc/reload, nút Tạo bên phải; bỏ heading lớn. Search/status draft tới khi submit/Enter, page reset1. Scope branch hiện hành; kênh đăng chưa lưu chỉ có Chưa thiết lập. Browser fixture localhost1920/390:8headers, filterrequest q/status chính xác, pageerrors[], không document overflow390. Ảnh .run/recruitment-toolbar-desktop.png/mobile.png. Prettier/ESLint pass. ERR079 type thiếu candidate_count được bổ sung optional tương thích server cũ, typecheck đang rerun. Chưa deploy khub.io.vn; không restart hoặc đổi datasource.
04/12 cuối lượt toolbar: Prettier3files --end-of-line auto/ESLint/diffcheck exit0. TypeScript rerun còn đang chạy, chưa ghi pass; lỗi TS2339 đã sửa khai báo optional. Browser1920/390 đã xác nhận toolbar/search submit. Không deploy public.
TypeScript cuối cùng npm run typecheck exit0; toolbar checks hoàn tất. ERR079 khai báo count và ERR081 format đã xác nhận sửa.


04/12 RAG assistant: identity path, concise grounded prompt, employee lifecycle/role guide, hierarchical source cards, authenticated backend NDJSON stages + elapsed request timer. Native backend on8002 and Vite5173 proxy8002; native DB preserved. 11 tests pass via scripts/run-core-acceptance.py backend/tests/test_project_knowledge.py (docs/verification/core-acceptance-2026-12-04/pytest.xml). Targeted ESLint and tsc -b pass; browser owner/employee360390 message send/clear/close pass (.run/rag-widget-results.json). Live archive answer modeonline; registration first run sources_only, no universal provider-success claim. No VPS deploy/Git push in this change.
04/12 follow-up: corrected full-provider smoke returned mode online / provider gemini for registration question, concise two-sentence answer with one matching citation. Four browser cases additionally verify parent guide heading and expanded child excerpt; screenshots .run/rag-owner-390.png and corresponding role/width files. Endpoint remains native8002.

04/12 ERR-119/ERR-148: npm audit exit0 (0 findings) after dependency updates, pushed c587450 to main. VPS latest read showed 1c56b16 blocked and checkout 96f929c. New CI and isolated PostgreSQL backend run pending. Public icon release unverified.

## Thanh lọc nhỏ và trạng thái bổ sung —04/12/2026
Recruitment toolbar ô/nút desktop38px/font13px; mobilebutton44px. Dấu... huy hiệu1 biểu thị1filterbổsung, aria-expanded mở dòngselect Đang hoạt động/Đã xóa. SubmitLọc áp dụng trạng thái; không đổi closed thànhdeleted. Modelchưacósoftdelete: deleted hiệndanh sáchtrống/thôngbáochưahỗtrợ, khônggiảrecord. Browserfixture1920/390: mởselect/chuyểndeleted/active/height38/nooverflow/noerrors pass, ảnh .run/recruitment-toolbar-compact.png. ESLint/Prettierpass; typecheck đangchạy. Khôngdeploy/schema/APIchange.
Compact toolbar cuối: typecheck exit0, Prettiercheck exit0, browserrerun1920/390pass. Bổ sung min-height38 cho select vượt global44 và hover... xám theoảnh. Khônggiả badgeunread:1là bộlọcbổsung.

04/12 ERR-120 CI: pushed ec74d8e (release migration provisions khub_app before pytest on fresh CI DB). GitHub Actions run 47375025790 pending final result. Local full suite observed failures before final report; isolated admin analytics 1 passed. VPS deploy unverified.

## Danh sách Tin tuyển dụng theo mẫu bảng chung —04/12/2026
Recruitment.tsx/recruitment-posts.css: checkboxchọntrang/dòng+count/bỏchọn, resetselection khiLọc/đổitrang; hàngcompactheaderxám/chữxanh/titlelink; bỏdetailsexpandertrongrow, thêmmodalchitiết; iconEye/Pencil36pxdesktop44pxmobile, cộtThao tácstickyright. Dùngpalette/border/fontEmployeeDirectory hiệncó, giữpermission/versionedit. Publicroutekhub.io.vn/employees mởđược bằngPlaywright nhưngkhôngxácnhậnbảnglivevớiphiênuser, khôngclaimđãđốichiếunộidungtenant. scripts/verify-recruitment-list.mjs: fixture1600/390pass selection/indeterminate/clear/view/edit/sticky/nooverflow/noerrors; ảnh .run/recruitment-list-1600.png/390.png. ESLint/Prettierpass; typecheckđangchờ. KhôngAPI/schema/deploychange.
Danhsáchtin cuối lượt: npm run typecheck exit0; Prettier3files/node--checkverifier/diffcheck exit0. Browserfixture đãpass. Tiếp nghiệmthu phiênthật/local vàrelease theoủyquyền; chưadeploykhub.io.vn.

04/12 ERR-149 checks #40: migration, frontend and images passed; backend pytest failed. Fixed admin branch report organization-scoped Department join and GROUP BY, isolated branch regression 1 passed. Aligned duplicate owner signup test to verified OTP conflict, isolated signup/email suites 6 passed. Ruff passed. New CI and VPS release pending.

04/12 full PostgreSQL baseline completed 317 passed, 1 skipped (isolated Redis not configured), exactly 2 failures just fixed and verified separately. Pushed d2589f2. GitHub checks #41 run 47376684725 contains both fixes; production awaits successful CI and timer deployment.
04/12 AI gợi ý ca: API chỉ truyền mã và tên của ứng viên đã lọc, vẫn kiểm tra phản hồi theo ID tạm. Prompt v4, 22 test qua core acceptance (dual provider, contract, domain/solver), Ruff và scoped diff check đạt. Test provider giả lập, chưa nạp bản sửa vào backend đang chạy. ERR-017 và ERR-088 đã ghi trong playbook.

## Xóa tin tuyển dụng, footer và scroll —04/12/2026
Migration0067 additive deleted, APIsoftdelete version/branchlock/scope/audit, listdeletedflag, đóngtinđểchặnnhậnhồsơ/hire, giữcandidates. FrontendTrash2confirm/version/errorform, Đãxóalistthật, ẩnedit/deletechotinđãxóa. FooterbỏPaginationchung/list-pagination: countngaybảng,navigationchỉ>30. Minwidth980giúpfitdesktop, mobilevẫncuộnđủcột. PG recruitment4passed21.38s/2depwarnings; evidence docs/verification/core-acceptance-2026-12-04/pytest.xml. Verifier1600/390pass:selection/view/edit/deleteconfirm/deletedfilter/nohorizontaloverflowdesktop/nooldnav/noerrors. ESLint/Prettier/Ruff/Typecheck/diffcheckexit0. Migrationnativeupgrade0067exit0; APInew8003 chạyqua run-rag-local -Port8003, Vite5173proxy8003 giữDB/secretnguồncũ, /api/healthdirectvàproxy200, anonymousdelete401. KhôngkillAPI8001/8002hoặcdeployVPS; chưaxóadữliệuuserthật/chưacórestore. Lỗitrahealthpath/shellsearchghiERR017.

04/12 ERR-149 checks #41: frontend/images pass; backend 316 pass/1 skip/1 fail timestamp representation. Replaced string match with parsed UTC instant equality, Ruff pass, pushed cb0b5df. Waiting CI and deployment.

04/12 ERR-150: checks #42 all success. VPS auto-build succeeded but runtime user khub could not read root-only backend checkout copied into image, migration stopped with module not found. Network-isolated image reproduction confirmed permission denied. Pushed e08339c to normalize image source read/traverse permissions and verify module resolution as default runtime user in CI. Checked deployment cursor still 96f929c; VPS release pending.

## Phân trang tuyển dụng dùng chung Nhân viên —04/12/2026
Sửa lại theo user: luônhiện PageNavigation giốngEmployeeDirectory vàselect10/20/50/100(default10), page_sizeAPI/querykey/STTđồngbộ/resetpage+selection. Bỏcountx tin tuyển dụng, ẩnapp-footerbrand/timezone chỉtrangrecruitment/posts cảdesktop/mobile. Checkboxheader21pxviềnvuông/chọntrang/indeterminate. Browserfixture1600/390pass navigation1/1disabled/page_sizerequest20/headercheckbox/footerhidden/delete/edit/nooverflow/noerrors. ESLint/Prettierpass, typecheckđangchờ. KhôngAPI/schema/runtime/deploychange.
Phântrangcuốilượt: npm run typecheck exit0, diffcheckexit0. Đãxemảnh1600x900: select20/trang vànav1/1hiệnởfooter, khôngcount/brand/timezone; checkboxheaderhiện. Khôngclaimdeploypublic.

04/12 production recovery: #42 and #43 all green. e08339c migration/API healthy; web initially HTTP502 from nginx config mode 600. Recreated web only with corrected image. Public health OK and /employees bundle Employees-CwUSLIis.js includes role guard and new detail/device/menu actions. Durable Dockerfile fix pushed f0c8256, #44 pending automatic release. Authenticated production UI not inspected.

05/12 ERR-150 verified complete: checks #44 success, VPS release cursor f0c8256, service Result=success, public health OK and /employees public bundle contains detail/device/overflow plus row-role guard. Authenticated screen not inspected.
05/12 RAG: bổ sung quy trình tạo lịch 5 bước đối chiếu Schedule.tsx. Mọi tin nhắn qua stream với checking; truy vấn tài liệu thêm retrieving/drafting khi thực hiện. Core acceptance 13 pass, Ruff pass, browser fixture 4 pass. Gemini smoke trả đúng 5 bước và nguồn. Backend local 8004 qua 5173 hoạt động, stream chưa xác thực trả 401.

05/12 ERR-151: compact employee detail sidebar only. Playwright .run/verify-profile-fit.mjs passed 1920x950 and 1366x768 (all 5 actions inside initial viewport), and 390px mobile without horizontal overflow. Directory -> employee detail and identity dialog fixture pass. CSS Prettier/diff check pass. Local only.

## Form và bài đăng tuyển dụng —05/12/2026
Recruitment.tsx/recruitment-posts.css: dialog820px/header/subtitle; chi tiếtbadge/title/branch/facts4ô, articlechiađoạntheodòngtrống/renderplaintextsafe, thôngtinđăng/ngàytạođủnăm, footerĐóng/Chỉnhsửaxanh. Editor2sectionThôngtin/Bàiđăng/grid2cộtdesktop1mobile, textarea10rowsplaceholdergợiýkhônglưunộidunggiả, Hủy/Lưufootersticky,busygiữguard. Khôngđổicontract/API/RBAC. Browserverifier1600/390pass detail/edit/selection/delete/filter/pagination/nooverflow/noerrors, ảnh .run/recruitment-detail-1600.png/390.png vàrecruitment-editor-1600.png/390.png. Typecheck/ESLint/Prettierpass. Chưađổikhub.io.vn.

05/12 checkboxheader: đổi dấu trừ nativeindeterminate sang tích trắng/nền xanh theoảnhuser. Giữaria/nativepartialstate vàlogicchọn/bỏchọn; CSSonlyrecruitment. Prettiercheck/browserverifier1600/390selection/edit/delete/paginationpass, diffcheckexit0. LocalchưaVPS.

05/12 RAG handbook: 33 mục trong backend/knowledge/khub-handbook.md, đối chiếu các route App và thao tác các module chính. Bổ sung allowlist, giữ project.md. Ruff và scoped diff check đạt. Còn đối chiếu toàn bộ nút theo role/trạng thái và trang quản trị. Local launcher chuyển Vite 5173 sang native 8005.
05/12 kiểm chứng handbook: core acceptance cho test_project_knowledge.py đạt 14 test, gồm tìm đúng mục nghỉ phép, thanh toán, tin tuyển dụng và bổ sung công. Qua 5173, stream chưa xác thực trả 401. Chưa thử Gemini với sổ tay mới.

05/12: Recruitment.tsx va recruitment-posts.css dong bo Ung vien/Kenh tuyen dung theo Tin tuyen dung. Edge fixtures .run/verify-recruitment-lists.mjs 1440 va 390 pass: loc, empty state, sua kenh, lich su ung vien, nut moi phong van, khong overflow/pageerror. Khong doi API/DB. Local, chua push.

## Gỡ mục Xin đi muộn và trang quản lý cũ —05/12/2026
Theo2ảnhuser: bỏcategorylatekhỏimenuapprovals, URLcategorykhônghợplệfallbackcategorythật thaycardplaceholder. Routeemployee/requestsowner/managerredirectapprovals, khônghiệnXửlýyêucầunhânviêncũ; giữEmployeeServiceRequestschoemployee vàdữliệu/APIđãlưu. Browser .run/verify-remove-late.cjs pass ownerredirect/khôngmenuLate/khôngoldpagetitle/lateURLfallback. ESLintpass; typecheckđangchờ. Khôngxóadữliệu hoặcdeploy.

05/12 checkboxallTin tuyểndụng: giảm21→18px bằngcheckboxrowvàapproval-select-cell18px; glyphpartialcheck15px, giữtíchkhôngminus. Prettiercheck/browserfixtureselection1600/390pass. CSSonly/local.

05/12 recruitment lists final: npm run typecheck, ESLint Recruitment.tsx and Prettier both files exit 0 after PostPicker pagination reference fix.

05/12 checkboxall sửa sauảnhuser: khóa padding0/box-sizingborder-box/minmax18 choheader. Browserđo header18x18, row118x18,row218x18; scriptverify-recruitment-list thêmassertkíchthướcbằngnhau. CSSonly, khôngđổiselection hoặcdeploy.
05/12 RAG HRM chung: chỉnh prompt và thêm nguồn ví dụ phần mềm HRM. Gemini smoke câu hỏi người dùng trả KHub HRM, BambooHR, Zoho People và OrangeHRM, dẫn đúng mục. Ruff pass; native 8006 sau readiness, proxy 5173 stream trả 401 khi chưa xác thực. Core acceptance 15 test pass.

05/12 đồngbộcheckboxvớiYêucầuduyệt: bỏheadercustomSVG/appearance:none, nativeCSS18pxgiốngapproval-select-cellchoheader+rows. Chọnmộtphầnhiệntíchnative, clickheaderbỏchọn. Browserđo3ô18x18/selection/view/edit/delete/pagination1600/390pass, ESLintpass; Typecheckđangchạy. Khôngdeploy.

05/12 refinement: screenshot of KHub posts informed toolbar/filter order and spacing for candidates/channels; reset inside ellipsis, match outline icon colors, blue primary and red rejection, match modal styling, 72px table row target. Edge fixture 1440/390 passed after change; no API/schema change, local only.

05/12 recruitment action icons: scoped shared icon control for candidate/channel actions, short hover/focus hints, hover and pressed colors, 44px mobile. Existing capability/status handlers preserved. Edge .run/verify-recruitment-icons.mjs passed 1440/390 for hover label/color, interview/reject/history/channel edit dialogs and filters. No API/DB change. Local only.

05/12 push toàn bộ theo user:35files sản phẩm/docs/tests, stagedsecretpatternscan0/keyfilename0. npm run typecheck exit0; Ruffbackendexit0; compileallbackend/app/scriptsexit0; stageddiffcheckCRLFawareexit0. Pushmain vàtheodõiCI/CD; khôngbypasschecks. Kếtquảreleaseghiởlượtverifytiếp.
05/12 bot hybrid: local RAG cho hướng dẫn và Gemini/Groq general khi đủ điều kiện. Backend 16 test, typecheck/ESLint/Ruff đạt. Gemini smoke Sao Hỏa mode general. 4 browser fixture xác nhận nhãn Kiến thức chung và nguồn. Native 8007 qua 5173, chưa deploy VPS.

05/12 GitHubpush c8e2e9b+3cde07c: workflow47412596563frontend/imagespass, backend323pass1skip2fail vìtestwrapperskhôngnhậnemployee_identitykwargs. Fix testchanged/revokedforwardkwargs; gitarchiveHEAD+testdelta PG3passed23.32s/2warnings, evidence .run/ci-ai-isolated/docs/verification/core-acceptance-2026-12-04/pytest.xml. Workspaceprivacyđangtriểnkhaikháckhônggomvàofix. TiếppushCIrồiđợiCD; VPSvẫnf0c8256trướcchecksđạt.
05/12 bot privacy/legal: strict string, max 1000, extra fields and control characters rejected. Block private/internal and recognized legal questions before retrieval/provider. Core acceptance 18 pass, Ruff pass, local 8008 via 5173 auth guard 401. No live legal verification or VPS deployment.

## Chính sách bảo mật và checkbox web/mobile —05/12/2026
Plan52: /privacypublic cómục lục/nhómdữliệu+mụcđích/nhàcungcấp/lưuxóa/quyền/căncứ, footerlink. AccountFormcheckboxkhôngtíchsẵn, cùng1lựachọnchomậtkhẩuvàGoogle, OwnerEmailCode cócheckboxverify; gửi/resendemailuserkhởitạo(invitation/create/import/resendOTP) dùngPrivacyConsentHostquaAPIhelper, cancel khôngrequest; importcreate_invitations cũnggatevìenqueue thật. Contactchỉcopynhưcũ cócheckbox. Native mởreadertrongappgiữdraft, webtabmới. BackendDependency kiểmheaderpolicyversion2026-12-05.1, sai/thiếu428; migration0068minimalreceiptUUID/version/purpose/time cùngsessionkhôngemail/IP/formdata; khôngcoilàhồsơconsentđủdanh tính. Refresh/GET/preview khônggate; workerchỉgửithưđãqueuekhôngUIgate. Cóunitguardđổiphientrongkhichờconfirmationkhônggửi bằngaccountkhác.
Đãtra nguồnofficial: Luật91/2025/QH15hiệulực01/01/2026/NĐ356/2025, LuậtDữliệu60/2024, chốngthưrác91/2020; khôngdùngNĐ13/2023làcăncứhiệnhànhduynhất. Tài liệunộibộKHubchỉxácnhậnrulekỹthuật/quyền, chưacóquychếcôngtyđãbanhành. UserchođềxuấttênCôngtyTNHHCôngnghệvàGiảiphápKHub; publicghi rõtêndựkiến/chưaxácminhđăngký, khôngbịaMST/địachỉ/email. docs/operations/PRIVACY-LEGAL-REVIEW-2026-12-05.md ghima trậnnguồn/giớihạn/triểnkhaicầnxácnhận; khôngclaimtuânthủ100%.
Kiểm chứng banđầu scripts/run-privacy-tests.py6passed33.50s gồmprivacy/OTP; mởrộngGoogle gặpDockercrash/PGrecoveryvàArgon2resourcefailure, khôngresetvolume; saumởDesktophiddenfullrunner8passed1setuperror163.59s (Argon2Threadingfailure trước testcaseOTP), rerunriêngresendđangchờ. Frontendapi.test.ts10passed1.03s, gồmconfirmcancel/sessionchange/header. scripts/verify-privacy.mjs1440/390fixturepass unchecked/password/Google/register/OTPresend/emailgate/publicpolicy/nooverflow/errors[]; scripts/verify-privacy-native.mjsCapacitorandroidemulationpassreader/draft/nestedemailgate, chưanativephysicaldevice. Evidence docs/verification/privacy-2026-12-05/results.json vàprivacy-native-2026-12-05/results.json. Typecheck/ESLint đãqua trước finalminorcopy; finalchecks/chốtPGghi bổsung. Khônggửimailthật/Googlethật, khôngmigratedatabasevậnhành hoặcdeploy. Cầnmigrate0068+đồngbộfrontend/backendkhi triểnkhai.

05/12 releaseverified: GitHubchecks47413742694success, VPSreleasecursor vàcheckoutbc2dc3532a7ea60233e4e1163e17e5c66f941b29; khub-releaseResultsuccess;2APIhealthy/web+worker running,migration0067,pre-releasebackup tồn tại; publicapihealth200. PublicRecruitment-BEeovB6w.js códelete/page_size/detailmarkers. Evidence .run/release-verified-2026-12-05.json. ChưakiểmphiênđăngnhậpusertrênVPS. Privacy/newRAGđangtriểnkhaisausnapshotkhôngthuộcreleasenày; khônggomthayđổidởdang.

05/12 privacyPGchốt: artifactprivacy-resend.xml có1passed/0failure/0error25.800s choresend_cooldown, bổsunglượtfull8pass1setuperror163.59s;9testkhácnhauđãquatrongcáclượt, khônggọi1lượtfullsuitepass. Typecheckexit0, ESLint9filesexit0, Prettier10files --end-of-line autopass, Ruff11Pythonpass. /privacyđượclazyload/Suspenseđểkhôngkéolandingbundlelênlogin; nativepolicyreaderlazyload. Browserfinalcócontactgateđangrerun sauVitephụchồi.

05/12 privacybrowserfinalexit0:1440/390login/passwordGoogle/register/resendmail/cancel/directserviceemail/publicpolicy/contactcopygate/nooverflow/errors[]; đãxemảnhregister/emailmobile. Nativeandroidplatformemulationgiữformvànestedreaderpass, khôngdeviceUATthật. Biênnhậnchỉpurpose/version/timekhôngsubjectidentity, chưafullconsentregistry. Chỉnhfixturesconftest/post, registrationOrigin vàGooglepublicclients gửiheaderhiệnhành; releaseverifier+tests/e2e thêmackđểkhôngbypassUIgate, chưachạylạiComposeacceptance/E2Elegacy. Khôngtựđổitham sốArgon2hoặcsửaOSconfig.

05/12 privacyfinalguardregression: scripts/run-privacy-tests.py -k receipt_same_transaction/missing_old/email_endpoints --junitxml=test-results/privacy-gates-final.xml3passed16.37s/6deselected/2depwarnings sauchốtheadertestfixture+importcreate_invitationsgate. UnitAPI10pass, UIbrowser/nativeemulation đãpass; Ruff12filepass, TypeScript/ESLint/Prettierpass vàscopednewlinecheck. Khôngpush/deploy/migrationruntime.

05/12 userpushallremaining:41filesprivacy0068/RAGguard/auth/headerfixtures/E2E/docs. Stagedsecretpattern0/sensitivefilename0. Typecheckexit0,Ruffbackendexit0,compileallbackendapp+scriptsexit0,Vitestapi10passed1.11s,diffcheckCRLFawareexit0. Pushmain; CI/CDtựchạysaupush, khôngclaimVPSđãnhậntrướckiểmtra.

05/12 userbỏdòngKhôngbaogồmquảngcáo...ởlogin/register: PrivacyCheckboxẩnsmallchopurposeaccount/registrationcảVI/EN; giữemail/contact vàcheckbox/link/policygate. CopyonlykhôngAPIchange; localchưapush.

05/12 logoERR154: xácminhpubliclogo403/runtimefile600,Nginxpermissiondenied. Dockerfilefrontendnormalizemode755dirs/644filesdist, CIimageassertnonrootreadlogo+icon. Cùngcommitẩnsmallprivacyaccount/registertheouser. ChờCI/CDvàpublicimageHTTP200trướckếtluậnsửaVPS.

05/12 logoCIgates: run47485316909frontend/imagespass(includingnonrootbrandread), backend329pass1skip1failrawregistrationtestthiếupolicyheader. Sửa3requesttest_action_permissionsgiữassertissuer/department, PGtarget1passed15deselected14.30s/2warnings,Ruffpass. PushfixđểCDtiếp, chưaquypubliclogopasstrướcHTTPverify.

05/12: Audited frontend numeric inputs and zero defaults; official/KPI/probation salary, payroll fund, finance components and reminders now show placeholder 0 when no default is stored, hidden on focus. Explicit/saved zero and blank-to-zero request behavior retained for the changed fields. Edge interaction fixture passed, typecheck/ESLint/Prettier/scoped diff passed. Local only.

05/12 sidebaraccordiontheouser: mởSidebarGroupmớiphátgroupid, nhómkhácthuopen/flyout; activeroutemountđóngnhómkhác, giữcollapsedhover/keyboard. Browser .run/verify-sidebar-accordion.cjs recruitment→employees→recruitment→closepass. ESLint/Prettierpass; typecheckđangchờ. Localchưapush. CIlogo47485727279success,VPSđangbuilddcc0fd7chưakếtluậnHTTPlogo.

05/12 sidebarTypecheckexit0. LogoERR154releaseverified: VPScursordcc0fd7432c64f7d253eb65e520e2e154f02dcf1/khub-releaseResultsuccess; publichealth200, wordmarkPNG200791163bytes/appiconPNG2001054164bytes. CI47485727279success. Sidebaraccordionmớilàlocalchưapush.

05/12 userpushremaining+logo: publicEdgefreshshell/mockAPIimgdecodecomplete/natural2006x784/render164x64.09, ảnh .run/public-logo-check.png; HTTPlogo/icon/health200. Chưatáihiệnuseroldsessionlỗi, khôngquycacheđãxácminh. BrandURL?v=2đểtảilạisaupermissionfix. Gomsidebaraccordion/numericplaceholderđãcótheouserpushall; ESLint7filepass/BrandPrettierpass/secretscan0/diffcheckpass. Typecheckđangđợi; chưaclaimnewreleaseVPS.
PushremainingTypeScriptcuối exit0.

## Lời mời10phút, đồng hồ và SMTP local —05/12/2026
account_invitation10phút/employee_id/registration_url, InvitationResultcardclock màuHSLxanh→đỏ/giờcòn lại/expiryreissue/copydetailsdựphòng/fullURL. Workeremail dùngexpires_atthật(sửaoldassumption7days), payloadsnapshotmãNV+thờihạn, templatehọ tên/email/cơsở/chứcvụ/mã/link, khôngCCCD/lương/password. CácsửaAPI/UI/template/CSSđãđượccommitfd3f12acùngtasksidebarđồngthời; phầnchốttypeemployee.id/workeractualexpiry/tests/helperSMTPcònlocal, khôngtựrevertcommitkhác. PostgreSQLscripts/run-invitation-clock-tests.py8passed51.82s/2depwarnings khub_invitation_clock_test emailoutbox/revoke/expiry/accountregistration; fixturemailkhôngSMTPthật. Browserverify-invitation-clock.mjs1440/390pass10:00/05:00/00:00/reissue/consent/fullLink/noerrors/nooverflow, ảnh390đãxem; evidence docs/verification/invitation-clock-2026-12-05/results.json. Ruff6filespass; typecheckcuốiđangchờ. Readinessbooleanlocal.envSMTPhost/from/usertrue,passwordfalse,keyfalse; .env.dockerallfalse. Userchọnlocal, helperẩncredentialđãsẵnsàng, chưacấusecret/gửimailthật/restart/deploy.

## Chủ thương hiệu trong danh sách Nhân viên —05/12/2026
APIemployeesdirectorytrueowner-onlyprojectiontừuser/accountprofilekhiunlinked, ownerlinkedorderfirstcaseSQL, count/offset/page_sizeđúng. KhôngtạoEmployee/migration/giờlươngmặcđịnh. Dòngprojectioncode—, positionChủthươnghiệu, profilechínhowner; DeviceAPIown_accountlọcuserhiệnhànhbranch, permissionownergiữ. UI2nútvìEmployeeActionshiệncóẩnowner; profile/deviceđúngaccount. PGtest_owner_directory1passed15.10s/2warnings pagination/filter/nomutation/devices; Edge .run/verify-owner-directory.cjspassownerfirst/twoactions/ownaccountquery. Typecheck/ESLint/Ruffpass; newlineEmployeeDirectorygiữHEAD. LocalAPI8009đangkhởiđộngquahelper, khôngdeploy/pushtronglượt.
OwnerdirectorylocalAPI8009startupcomplete; direct/proxy5173health200. Chưakiểmphiênuserthật; fixture/APItestđãqua.

05/12 userthu3nútthao tácNhânviên: CSSscopedemployee-directory-table row-actionsgap6px/buttons32x32padding0/flexbasis32, giữicon/handlers/quyền. Browser .run/verify-employee-action-size.cjs đo gap6px/buttons32x32, Prettiercheckpass; khôngAPIchange/localchưapush.

## Thao tác Kênh tuyển dụng và kích thước nút bảng —05/12/2026
RecruitmentChannelsPage:viewmodal/edithiệnhữu/archive-restoreconfirmationPUTname+active+version;409giữform, readonlychỉXem, khôngharddeletecandidatehistory. componentsButtongắnclassicononly, table-actions.cssđượcimportmain áp dụngcácbảngapp-shell: icon32x32/gap6/svg16/radius6, mobile<=70044px; textactionsmin32/mobile44giữnhãn, khôngđổitoolbar/dialog. Ràsoátrow-actions/positions/payroll/recruitment/approval/catalog/branchcards trongtables. scripts/verify-table-actions.mjsrerunpassview/archive/restore/stale409+4routesemployees/posts/channels/departments1440/390,size+gap; khôngclaimđãvisualUATmọitrang. Typecheckriêngheap2048exit0sauERR080; ESLint/Prettierkiểmcuốiđangchờ. KhôngAPI/schema/runtime/push/deploychange. ExistingPGarchivehistorytestđãđọchợpđồng, khôngchạylạiDBvìUIonly.
TableactionscuốilượtESLint3files/Prettier5files/diffcheckexit0. Changeslocalchưapush.

05/12 usercheckpushallVPS:24filesownerprojection/devicesownaccount/channelactions/sharedtablebuttons/invitationclockmail/tests/docs/helperSMTP(noenvsecrets). Ruffbackend/compileall/TypeScriptheap2048/ESLint6filesexit0; Vitestapi10pass1.08s; stagedsecretfilename0/pattern0/diffcheckCRLFawarepass. ExistingPGowner1pass/channelUI4routespass/invitation8pass evidenceởtrên. IMEdd→dđchưatáihiện/chưacóbảnsửađãxácnhận; khôngclaimreleasefixTelex. Pushmainvàđợichecks/CDtrướctestVPS.

05/12 invitation inline consent: EmployeeInvitationForm checkbox bắt buộc gộp quyền mời + đồng ý chính sách, link /privacy (native mở reader), truyền PRIVACY_VERSION chỉ sau checked để bỏ modal email trùng. Nhắc owner yêu cầu nhân viên xem Inbox/Spam nhận mã10phút/link đăng ký trước và sau tạo, không khẳng định sent khi chưa có status. Thêm API regression inline header/no second dialog. Prettier đã chạy; Vitest chưa chạy được do ERR080 worker EINVAL/OOM, tsc cũng OOM, chưa xác nhận test/typecheck/browser. Các thay đổi task khác hiện đồng thời trong workspace được giữ nguyên. Chưa push trong lượt này.

05/12: Auth back navigation. Password recovery, activation and both registration forms have a shared header link back to login. Account chooser shows the back link above the form and forwards QR hash. Edge fixtures pass at widths 1440 and 360. Local only.
05/12 chọn công ty: local 5173 với backend native 8002. Google OIDC/PQ acceptance 10 pass, TypeScript/Ruff đạt, Edge local xác nhận màn chọn, nhánh đăng ký chủ và bỏ màn chọn ở link nhân viên. OAuth dùng fixture, chưa thử tài khoản Google thật. ERR luồng Google check constraint đã ghi playbook. Chưa VPS.

## Quên mật khẩu qua email —05/12/2026
Plan53: /forgot-password email→mã6số/mật khẩu mới/nhập lại→success, gửi lại60s/đổiemail/checklist12ký tự. Migration0069 PasswordEmailReset HMAC/hash, expiry5phút/5attempts/singleuse/rowlock; Origin/privacy/rate limit, thu hồi sessions/recovery grants, giữMFA, khôngauto-login. Chỉemailđăngnhậpduynhất, adminkhôi phụcquaquytrìnhiệnhữu; khôngdùngemailhồsơchưaxácminh. SMTPchounknownemailcùngresponse, khôngdiscloseaccount; lỗiSMTP503rollback.
PG scripts/run-core-acceptance.py backend/tests/test_password_email_reset.py:4passed17.74s/2warnings gồmreplay/expiry/resend/attempts/race/revocation/MFA/SMTProllback/origin/privacy/password. Browser scripts/verify-password-email-reset.mjs1440/390pass email/code/mismatch/error/success/cooldown/nooverflow; ảnh .run/password-reset-code-390.png. Typecheckheap2048/ESLint/Ruff/Prettierpass. VPSread-onlysmtp_configuredFalse: chưagửithưthật/chưaSMTPUAT. Pushcodescopeonly; cácđổilogin/terminationkhácgiữlocal, khônggom.

05/12 web loading: replaced the missed post-login coffee cup in WelcomeTransition with RibbonLoadingMark. Edge component render, ESLint and scoped diff check pass. Local only; VPS not updated.
05/12 hồ sơ cá nhân và chi tiết nhân viên dùng chung personal-profile.css. Đồng bộ chữ nội dung, tiêu đề, tab, nút và form 15px; giữ chữ avatar. Kiểm tra Prettier và scoped diff.

## Truyền thông nội bộ theo ảnh —05/12/2026
Bốn route Tin tức/Thông báo/Thông điệp/Nội quy; bảng7cột, tìm tiêu đề, lọc/reset, phân trang10/20/50/100, thêm/sửa/phát hành/lưu trữ/khôi phục/đọc và receipts giữ hợp đồng version/ACL. Scope cơ sở đang chọn, tất cả bộ phận; không giả all-branch hoặc ảnh bài viết chưa có nguồn. Cột nhân viên đã xem là số xác nhận đọc active revision, không tracking mở trang. Migration0070 mở constraint kind; giữ nội dung cũ. PostgreSQL scripts/run-core-acceptance.py backend/tests/test_internal_posts.py:7passed/2deprecationwarnings73.47s. Browser scripts/verify-internal-communications.mjs:4routes1440/390,7columns/adddialog/nooverflow pass; ảnh .run/communications-1440.png và390. Không chứng nhận live/VPS.

05/12 communications final: TypeScript heap2048, ESLint App/InternalPosts và CRLF-aware staged diff check exit0. Browser screenshot reviewed desktop; mobile overflow assertion passed.

## Bảng lương chi nhánh theo ba ảnh —05/12/2026
Theo yêu cầu UI: bỏ eyebrow/mô tả/nút lập lương lặp và source note trên bảng; lọc gọn, nút xanh dương/xanh lá, chữ18px, footer tổng/trang theo API cố định30. Hai modal rộng1000px: gửi phiếu có ngày/giờ riêng, nhắc phút, ghi chú; thanh toán có phương thức/ghi chú và trạng thái ảnh chưa hỗ trợ. Không giả lưu ảnh hoặc gửi thông báo thanh toán khi API chưa có. Ghi nhận hàng loạt dùng API chứng từ hiện hữu cho phiếu approved còn phải trả, key/payload ổn định trong lần mở modal, đếm partial failure và retry bỏ phiếu thành công; từng phiếu là transaction riêng, không gọi toàn batch atomic. Giữ quyền/backend/nguồn công thực đã duyệt, không đổi schema.
Acceptance UI: scripts/verify-payroll-reference.mjs Edge1440/390 pass gửi deadline10:00HCM→03:00Z, payment amount/method, zero pageerrors/no horizontal page overflow; fixture không là chuyển khoản thật/PG regression. Ảnh .run/payroll-send-1440.png, payroll-pay-1440.png và390. TypeScript tsc-b, ESLint2files, Prettier3files, scoped CRLF-aware diffcheck exit0. Đã xem ảnh desktop, sửa nền modal trắng/fieldset default theo ảnh. ERR017 glob PowerShell ghi playbook. Local, chưa push/deploy. API ảnh chứng từ/notification thanh toán và batch atomic là giới hạn chưa triển khai.

## Truyền thông theo ba ảnh bổ sung —05/12/2026
Thông báo có đúng7cột #/Tiêu đề/Nội dung/Chi nhánh áp dụng/Bộ phận áp dụng/Nhóm nhân viên/Thao tác; Nội quy4cột #/Nội dung/Trạng thái/Thao tác, chọn nội quy và nội dung excerpt. Thanh lọc chọn cơ sở/nội quy, nút44px, empty giữa bảng; hover/active/focus xanh #0869af, sidebar chọn/hover xanh và nút hỗ trợ xanh. Thông điệp editor80ký tự/default/livepreview và PUTversioned theo cơ sở; migration0071 branch_greetings, backendmanager/livebranchlock/audit/409, employeehome dùng thông điệp đã lưu. Không đổi scope sang all-branch hoặc giả department audience; lưu trữ vẫn giữ lịch sử.
Kiểm chứng: PostgreSQL8passed/2warnings50.88s; sau bổ sung trim/whitespace guard rerun greeting1passed12.18s. Migrationlocal qua backend.app.migrate exit0, khôngresetdatabase. Browser scripts/verify-internal-communications.mjs1920/390pass exactheaders/select44px/bluehover+selected/nooverflow/save/default/409draft/employeehome. Ảnh .run/communications-{announcements,policies,message}-{1920,390}.png; xem ảnhdesktop vàmobile. TypeScript heap2048/ESLint/Ruff exit0. Lỗi Emptyimport/mobileheaderoverflow vàfixtureattendance ghi ERROR-PLAYBOOK; đãrerunpass. Chưa kiểmchứng releaseVPS.

## Thu gọn Cài đặt —05/12/2026
Theo yêu cầu trực tiếp: owner-settings.css thu sidebar còn200px, logo180px, cột logo cố định/gap24px; giảm khoảng cách field12px/row10px, giới hạn body1000px, nút Lưu sát tiêu đề16px và giữ sticky. Không đổi API/quyền/nghiệp vụ. Edge scripts/verify-owner-settings.mjs pass1920/1440/390:6nhóm/5lưu/thêm-xóa điều kiện/nooverflow/no pageerrors. Kiểm tra bổ sung .run/settings-compact/results.json: companyBottom763.7px <844px ở1920/1440 trước lưu, saveGap16px; ảnh company-1440.png đã xem. Prettier CSS pass. Lỗi tra glob đã cập nhật ERR-017 trong ERROR-PLAYBOOK. Local chưa push/deploy; nhóm Chấm công dài vẫn cuộn để truy cập đầy đủ tùy chọn.

## Đồng bộ danh sách các mục con sidebar —05/12/2026
Theo yêu cầu dùng Nhân viên/Yêu cầu chờ duyệt làm mẫu. Thêm sidebar-lists.css và route scope trongApp/main: SF/system14px cho bảng/nút/bộlọc, phụ12px, heading22px; cột/filter/action giữ theo domain. TaskRules/AccessRoles chuyển card thành table (rule8cột, roles/grants6cột), icon32desktop/44mobile có aria-label/title, handler/version/ACL cũ. Mẫu hợp đồng/Mời nhân viên/Ca làm/phiếu lương tài chính/KPI/config/history/report có nguồn giữ header khi empty. /tasks ownermobile mởTaskDirectory thayOwnerTasks hub. Không thêm API/schema/migration hoặc checkbox/batchaction giả; formQuỹlương/Thôngđiệp, workflow/calendar giữ đặc thù.
Kiểm chứng: scripts/verify-sidebar-lists.mjs audit42route1440/390 + final8route + seeded3route, gộp46route/92cặpviewport cótable/header14px, zero pageerrors và documentoverflow; seed mởeditorSửaquytắc/Sửavaitrò đúng dữliệu. Chỉfixture, báo cáo dùngcộtAPIfixture đểverifyrenderer, khôngchứngnhậnsốliệu/liveUAT. Evidence [results](../docs/verification/sidebar-lists-2026-12-05/results.json), ảnh .run/sidebar-permissions-1440.png, sidebar-automatic-390.png đãxem. ERR156nguồn/khắcpục/verify vàERR017/ERR025/ERR092tooling đãghi playbook. TypeScriptheap2048exit0, ESLint11filesexit0, Prettier13filescheckpass/scopeddiffcheckCRLFawareexit0; cuốiđổi1nhãnheaderCa làm khôngđổitype. PayrollFinance giữCRLFgốcđểkhôngchurn. KhôngDBtestrerunvìUIonly, khôngAPI/quyềnđổi. Localchưapush/deploy; cácsửakháccủaworkspace giữnguyên. Bướctiếp: reviewtrựctiếpdữliệuthậtvàpushkhingườidùngyêucầu.
06/12 sidebar release verified: commit fe828f3a928ae1e0c0e85d3b42c91f15152b943b pushedmain; GitHub checks47545079857frontend/backend/images success. VPSreleasecursor khớpcommit, serviceResultsuccess, webrecreated00:07:44HCM, API2healthy/worker running. Public /payroll HTTP200 vàCSS index-DSlrDJCj.css có .sidebar-list-page; /api/health statusok. Evidence .run/sidebar-release-public.json. Chưa authenticated liveUAT với dữliệu user; khôngclaimfixture thànhlive.

## Công việc: cuối bảng, phân trang và màu nút —06/12/2026
TaskDirectory bỏ td-caption, dùng PageNavigation chung «/‹/trang/›/», số dòng10/20/50/100; footer Tổng theo toàn bộ kết quả API đã tải, selector người nhận dùng toàn bộ thay vì trang hiện tại. tasks-directory.css đồng bộ nút lọc/giao việc xanh, reset xám, view đang chọn xanh; ẩn app-footer riêng route task-directory, dàn footer cuối vùng nội dung desktop và chừa vùng AI/mobilebottomnav để nút không bị che. Không đổi API/quyền/schema.
Kiểm chứng Edge .run/verify-tasks-footer.mjs pass1440/390:45việc qua2trangAPI, next/last/đổi10dòng về1/5,45ngườinhận, nofooter/nooverflow/no pageerrors/nút xanh; .run/tasks-footer-results.json, ảnh tasks-footer-1440.png và390 đã xem. npm run typecheck với heap2048, ESLint TaskDirectory, Prettier2files, scoped CRLF-aware diffcheck exit0. ERR-156 bổ sung lỗi nút bị widget che và kết quả sửa trong ERROR-PLAYBOOK; ERR-017 tra file cũng cập nhật. Fixture không chứng nhận dữ liệu live; local chưa push/deploy.

06/12 Mẫu hợp đồng/phụ lục: đồng bộ standalone với Nhân viên/Yêu cầu chờ duyệt; font14px, phụ12px, header22px, bảng min780, toolbar/nút xanh, archive đỏ, mobile44px, PageNavigation chung đủ đầu/trước/sau/cuối và total. Không phụ thuộc record-table import từ trang khác. scripts/verify-contract-templates.mjs Edge1440/390 fixture pass filter/pagination/empty header/preview/copy/archive/library/nooverflow; ảnh docs/verification/contract-templates-2026-12-06/table-1440.png. TypeScript/ESLint/Prettier pass. Chưa push/deploy.

## Bảng chấm công theo ảnh mẫu —06/12/2026
Theo ảnh tham chiếu: AttendanceCalendar giữ thanh lọc tuần/cơ sở/bộ phận/tìm kiếm, bảng 7 ngày và ô thêm công; bỏ cột Tổng giờ đã duyệt và nhãn trạng thái trong từng ô để khớp mật độ mẫu. Đồng bộ font Arial/system, màu xanh #0567ad, nền đầu bảng #f8fafc, viền nhạt, cỡ tên nhân viên16px, ô thời gian bo8px và ô thêm công viền nét đứt. Không đổi API, quyền, validation hay dữ liệu thực.
Kiểm chứng: `npx prettier --write src/pages/AttendanceCalendar.tsx src/pages/weekly-operations.css` exit0; `npm run typecheck` tại frontend exit0; `git diff --check` với `core.whitespace=cr-at-eol` exit0. Chưa chạy browser visual review trong lượt này.
## Đồng bộ báo cáo KHub theo tài liệu mẫu — 06/12/2026

Đã đọc tài liệu mẫu người dùng cung cấp làm mẫu hình thức và đồng bộ báo cáo KHub. A4/lề3.5/2/2.5/3cm, Times New Roman13, Heading1 14pt line1.3 trước6 sau10, Heading2 line1.5 trước5 sau2, Heading3 line1.5 trước3 sau2, caption bảng/hình theo nhịp mẫu. Tên chương tách hai dòng và căn giữa. Báo cáo Word xuất54trang. Quét XML cuối không còn từ khóa dự án cũ. Sơ đồ KHub được vẽ mới theo phong cách sơ đồ trong mẫu, nội dung quan hệ phản ánh mô hình KHub. Không sửa file mẫu hoặc mã nguồn sản phẩm.


## Sơ đồ và hình Chương 4 — 06/12/2026

Bản báo cáo _SoDo.docx bổ sung hai sơ đồ ca sử dụng, hai bảng đặc tả, ERD phân công trích từ models.py, vẽ lại luồng kiến trúc/AI và chỉnh nền bảng trắng. Chương 4 thêm ba ảnh browser fixture từ hồ sơ 18–19/11. Edge CUA chưa kết nối (ERR-093), không có ảnh mới từ phiên người dùng. Word xuất 57 trang, cập nhật trường tham chiếu. Không có kết quả chạy mới của ứng dụng.

## Kiểm tra nút Bảng chấm công —06/12/2026
Phát hiện và sửa ERR-157 helper hours bị xóa trong lượt chỉnh UI trước. Typecheck lại không báo lỗi. Browser fixture attendance-only 1440/360 pass chọn tuần/Lọc, chuyển tổng quan/chi tiết, mở bổ sung công, nhập giờ/lý do/đánh dấu quên vào, POST đúng employee/week/timezone và đóng modal; zero pageerrors. Evidence `.run/attendance-buttons-2026-12-06/results.json`. Đây là API fixture, chưa xác nhận ghi PostgreSQL thật. Chưa kiểm đủ Excel/đổi cơ sở/bộ phận/chú thích/ảnh/duyệt/lỗi quyền/retry; không kết luận tất cả nút hoạt động. Full weekly verifier fail ở phần registration renderer cũ; no-pagination timeout chưa đến assertion, ghi ERR-157 và ERR-025/123. Build đã khởi chạy nhưng không thu được kết quả cuối nên chưa báo pass. Chưa kiểm toàn bộ858button JSX frontend, chưa push/deploy.

06/12 bổ sung kiểm chứng nút attendance: browser fixture 1440/360 đã pass Excel download tên attendance.xlsx, chú thích đóng/mở, lọc q/department, Quay lại khi sạch, tiếp tục sửa giữ giờ và Đóng không lưu; không pageerrors. Lần mở rộng chi tiết/ảnh→duyệt fail vì fixture attendance-device/status mặc định [] thiếu contract; đã bổ sung fixture nhưng không thu được exit code lượt cuối nên không báo pass phần này. PostgreSQL thật runner core với test_weekly_operations.py/test_attendance.py exit0:6passed,2dependencywarnings,706.74s; gồm scope/ca qua đêm/thêm pending/approve/export. ERR157 resolved phần helper; visual fixture lịch sử chưa nghiệm thu. Script tái hiện scripts/verify-attendance-buttons-audit.mjs. Chưa xác nhận tất cả nút của toàn hệ thống.

## Giao việc tự động theo năm ảnh — 06/12/2026

Trang `/tasks/automatic` dùng bộ lọc chi nhánh hiện tại/độ ưu tiên/tên cấu hình, bảng bảy cột và phân trang chung. Hộp thoại thêm/sửa có điều hướng bốn phần và footer cố định. Hộp thoại con lưu tên công việc và mô tả văn bản thuần cho việc riêng lẻ, khung giờ qua nửa đêm quy đổi thành hạn theo contract cũ. Checklist dùng mô tả chung. Tùy chọn nghiệp vụ chưa có hỗ trợ được khóa và ghi rõ trên form. Phạm vi thay đổi ở TaskRules, TaskRuleEditor, CSS và focus tùy chọn của Modal dùng chung.

`npm run typecheck`, ESLint theo ba TSX, Prettier các file giao việc và `git diff --check` theo phạm vi đều exit 0. `node scripts/verify-automatic-task-editor.mjs` exit 0 ở Edge 1440/390 px với 32 cấu hình qua hai trang API, tìm theo tên, luồng thêm/hủy và hoàn trả focus, mẫu Mở ca, payload qua nửa đêm 90 phút và không lỗi runtime. Đã xem ảnh danh sách, form cấu hình, hộp thoại con và màn đặt lịch. [Kết quả fixture](../.run/automatic-task-editor/results.json) và [ERR-158](../docs/operations/ERROR-PLAYBOOK.md#err-158-focus-khi-mở-hộp-thoại-thêm-công-việc--06122026). Kiểm thử dùng API giả lập. Lưu và chạy quy tắc với dữ liệu thật chưa được nghiệm thu trong lượt giao diện này.

06/12/2026 ho tro pgAdmin: ERR-001 tai dien, port55432 khong co listener, docker ps exit1 thieu engine pipe. Evidence: docs/operations/ERROR-PLAYBOOK.md (ERR-001, ghi chu06/12). Chua xac nhan ket noi DB; buoc tiep mo Docker Desktop, kiem tra PostgreSQL roi ket noi lai.

## Kiểm tra trước khi push toàn bộ — 06/12/2026

Build frontend, TypeScript trong build, ESLint toàn frontend và Ruff toàn backend đều exit 0. Vitest đạt 25 test. PostgreSQL trên database kiểm thử mới đạt 11 test về đăng nhập, xác nhận chính sách, Google OIDC, hồ sơ nghỉ việc và giao việc tự động. Lượt đầu dừng vì PostgreSQL native chưa sẵn sàng và lượt sau đạt sau khi recovery hoàn tất ([ERR-125](../docs/operations/ERROR-PLAYBOOK.md#err-125-postgresql-local-dừng-trước-chuyển-vps-03122026)).

Edge kiểm tra luồng chính sách 1440/390 px, chấm công 1440/360 px và giao việc tự động 1440/390 px bằng API giả lập. Chấm công xác nhận thêm công, điều hướng, lọc và hủy chỉnh sửa trong lượt này. Git diff kiểm tra theo CRLF và rà mẫu secret trước khi push. Artifacts kiểm thử nằm trong .run cục bộ.

## Rà logic giao diện —06/12/2026
Rà source read-only sản phẩm: Incidents thiếu retry (ERR-159), còn card-grid/phân trang riêng; PayrollFund lưu về /app và chưa có dirty guard; HrReports trộn lọc tháng theo nút với tìm tức thời; PayrollFinance xuất trang hiện tại trong khi HrReports xuất toàn bộ kết quả lọc; AttendanceWifi dùng alert/confirm native. Đây là source audit, chưa kiểm chứng browser/computed styles, chưa sửa UI. Tiếp: ưu tiên retry và bảo vệ dữ liệu chưa lưu rồi đồng bộ tương tác. Các điểm khác biệt thiết kế cần xét ngữ cảnh, chưa kết luận đều là lỗi.

## Sửa logic giao diện theo rà soát —06/12/2026
Theo yêu cầu fix và push: Sự cố dùng bảng giữ header khi rỗng, PageNavigation chung và callback thử lại cho danh sách/chọn nhân viên (ERR-159). Quỹ lương lưu tại trang, thông báo thành công và xóa thông báo khi chỉnh tiếp, tắt refetch focus/reconnect tránh thay form đang sửa. Quỹ lương/WiFi xác nhận khi bấm liên kết nội bộ có thay đổi chưa lưu, dùng beforeunload cho tải lại/đóng; WiFi đổi chi nhánh/tải lại/hướng dẫn dùng Modal chung. Báo cáo áp dụng tháng+tìm kiếm qua Lọc hoặc Enter, nhãn CSV ghi rõ toàn bộ kết quả đã lọc; tài chính giữ nhãn xuất trang hiện tại và contract sẵn có. Không thay API/RBAC/database.
Giới hạn guard: BrowserRouter hiện tại chưa có blocker cho popstate/navigate bằng code; không coi guard liên kết là bao phủ nút Back/Forward hệ điều hành/trình duyệt. Lát cắt này kiểm tra liên kết nội bộ và cảnh báo unload, chưa chứng nhận mọi đường rời trang.
- Kiểm chứng cuối UI: Edge scripts/verify-ui-consistency.mjs exit0 ở1440/390px, gồm 503/retry hai nguồn, bảng rỗng/có hồ sơ, mở/hủy giải trình, computed border phân trang, bấm Trang cuối/Trang đầu không force-click, lọc báo cáo, lưu/quay lại quỹ, modal WiFi và không pageerror. Đã xem ảnh Sự cố desktop/mobile và WiFi mobile. ESLint theo phạm vi exit0; Vitest7files/25tests pass; Prettier theo phạm vi và diff whitespace exit0. Build đang chờ kết quả, chưa ghi pass. Evidence: .run/ui-consistency/results.json; fixture API giả lập, chưa nghiệm thu DB thật. Guard Back/Forward vẫn là giới hạn đã nêu.
- Build production `npm run build` exit0, TypeScript và Vite hoàn tất; Vite báo cảnh báo mixed static/dynamic imports và chunk >500kB. Không đổi cấu hình bundle trong lượt UI. Bộ CSS khoảng trống phân trang cuối được kiểm tra thêm bằng browser fixture. Kết quả kiểm tra đã đủ cho phạm vi frontend; không chạy DB/provider/deploy.
## Tài liệu thiết kế hợp nhất — 06/12/2026

Đã viết [SYSTEM-DESIGN](../docs/architecture/SYSTEM-DESIGN.md) từ source hiện có, plan và ADR: cấu trúc thư mục, mô hình bảng/ERD, quyền và bất biến, API FastAPI, frontend React, triển khai và acceptance. Đây là tài liệu thiết kế; không xác nhận các module đã nghiệm thu production. Đã đối chiếu `backend/app/models.py`, router `backend/app`, `frontend/src`, migration mới nhất `0071` và sửa tên bảng reversal, cấu trúc frontend cho khớp source. Kiểm tra `git diff --no-index --check -- NUL docs/architecture/SYSTEM-DESIGN.md`: không có diagnostic; exit 1 là khác biệt dự kiến của file mới so với NUL. Không chạy test ứng dụng vì chỉ thay tài liệu. Bước tiếp: rà từng module theo acceptance trước khi dùng nội dung này làm mô tả kết quả khóa luận.

## Thiết kế chi tiết từ database đến frontend — 06/12/2026

Tạo [tài liệu kiến trúc KHub HRM](../docs/architecture/SYSTEM-DESIGN.md) theo mã nguồn `6b38e1a`. Tài liệu nối màn hình, API và bảng dữ liệu, mô tả quyền đa cơ sở, công bố lịch, solver/AI, duyệt công, tính lương và xử lý sự cố.

Kiểm tra tĩnh bằng Python `ast.parse`, `pathlib` và `json.loads` đạt đối chiếu 113 bảng, 913 cột, 51 cặp phương thức/đường dẫn HTTP và 93 lượt liên kết sau khi bổ sung migration 0072. Khi HEAD chuyển từ d2fc470 lên 6b38e1a, đối chiếu phát hiện bảng support_feedback mới. Đã đồng bộ phụ lục, API hỗ trợ và chạy lại thành công. Đã kiểm cấu trúc ba khối Mermaid và ví dụ JSON. Phạm vi lượt này là tài liệu, chưa chạy lại ứng dụng, thiết bị hoặc provider. Nhật ký thao tác và điểm cần đối chiếu tại [ERR-017](../docs/operations/ERROR-PLAYBOOK.md#err-017-sai-working-directory-hoặc-tool-flags), [ERR-160](../docs/operations/ERROR-PLAYBOOK.md#err-160-lệnh-windows-vượt-giới-hạn-khi-tạo-tài-liệu-thiết-kế) và [ERR-161](../docs/operations/ERROR-PLAYBOOK.md#err-161-mô-tả-giả-danh-trong-tài-liệu-ai-khác-payload-của-adapter). Khi thay model, migration hoặc nội dung gửi AI, cập nhật các mục tương ứng và kiểm lại hợp đồng.

## Rà soát bộ lọc trên các phân hệ — 06/12/2026

- Kiểm tra theo S03–S13 trong [kế hoạch sidebar](32-HRM-SIDEBAR-EXECUTION.md). Tiêu chí là mọi điều khiển có thể chọn phải tác động đến danh sách hoặc ngữ cảnh cơ sở, lọc trước phân trang, giữ scope và cho trạng thái rỗng khi không có dữ liệu khớp.
- [ERR-162](../docs/operations/ERROR-PLAYBOOK.md#err-162-bộ-lọc-tin-tuyển-dụng-không-đồng-bộ--06122026): trang tin tuyển dụng gửi trạng thái xóa ngay khi đổi, trở về trang đầu, bỏ chọn hàng cũ và hiển thị thông báo riêng khi rỗng. Bỏ hai select không có tác dụng vì API chỉ lấy chi nhánh hiện hành và tin chưa lưu kênh đăng. Hộp thư duyệt đổi select cố định thành nhãn Chưa duyệt.
- [ERR-163](../docs/operations/ERROR-PLAYBOOK.md#err-163-bộ-lọc-cấu-hình-lương-chỉ-xét-trang-đang-mở--06122026): API cấu hình lương lọc theo trạng thái, căn cứ, lý do và tên người nhận trước phân trang. API trả phiên bản mới nhất của loại cấu hình để luồng tạo phiên bản tiếp nối đúng khi bảng đang lọc.
- Rà đường đi bộ lọc tại nhân viên, hợp đồng, công việc quản lý/cá nhân, chấm công, duyệt desktop/mobile, yêu cầu nhân viên, lương chi nhánh/công ty, bản tin nội bộ và danh mục. Trung tâm yêu cầu nhân viên có lọc trạng thái/loại trong tập gần đây do API giới hạn 50 bản ghi mỗi nhóm nguồn. Đây là giới hạn lịch sử hiện tại, chưa mở rộng API trong đợt này.

- Edge/Vite fixture: tuyển dụng 1600/390 qua chọn Đã xóa khi rỗng và sau xóa; công việc 1440/360 qua tìm kiếm/đặt lại; bảng lương 1440/390 qua đổi chi nhánh. Ca tập trung qua lọc tên/ngày và đặt lại Duyệt yêu cầu (desktop), lọc nâng cao Nhân viên (1440/900/360) và loại hợp đồng (1440/360). Kết quả fixture chỉ xác nhận tương tác và tham số gửi đi.
- PostgreSQL test riêng: 8 test tuyển dụng/cấu hình lương hiện hữu qua trong lần chạy chung. Ca mới lọc lịch sử 31 phiên bản qua 1/1 khi chạy lại sau sửa fixture. Ruff qua. Đối chiếu thêm mã lịch theo tuần và báo cáo HRM; chưa chạy lại từng route/role trên dữ liệu người dùng. Trung tâm yêu cầu còn giới hạn 200 bản ghi tổng trong phản hồi.
- Kiểm tra cuối tại frontend: npm run typecheck, ESLint ba trang sửa, Prettier bốn file và git -c core.whitespace=cr-at-eol diff --check đều exit 0. Chưa triển khai production.

### Trung tâm yêu cầu nhân viên — hoàn tất giới hạn lọc

- ERR-164: giao diện lọc loại/trạng thái ở API trước khi giới hạn, phân trang 30 yêu cầu và về trang đầu khi áp dụng. Có tùy chọn Đã hủy, trạng thái rỗng theo bộ lọc và giữ nhóm Chờ phê duyệt. Tài liệu API tại [kế hoạch mobile](43-KHUB-HRM-MOBILE.md#lọc-lịch-sử-trung-tâm-yêu-cầu--06122026).
- PostgreSQL test riêng: 2 passed, 7 deselected, 2 cảnh báo dependency. Ca mới kiểm 62 bản ghi, kết quả cũ ngoài 50 dòng nguồn, 3 trang theo thứ tự và quyền riêng tư. Ruff qua.
- Edge 390px với fixture API qua trạng thái Đã duyệt/Đã hủy, rỗng, phân trang và đặt lại trang. TypeScript và ESLint EmployeeRequestCenter exit 0. Không chạy với dữ liệu production.

## Vừa chiều rộng màn hình điện thoại — 06/12/2026

- [ERR-165](../docs/operations/ERROR-PLAYBOOK.md#err-165-website-bị-tràn-ngang-trên-điện-thoại--06122026): Edge mobile 320px tái hiện trang Cấu hình WiFi rộng 367px với tên chi nhánh dài. Sửa .wifi-branch-filter label co theo hàng, select không vượt khung và giữ vùng chạm 44px. CSS chung chặn tràn và overscroll ngang cấp document trong breakpoint mobile, vẫn cho bảng rộng cuộn trong vùng riêng.

- Edge/Vite mobile với fixture API: 79 lượt trang ở 320/360/390/430px cho document.scrollWidth bằng viewport, không có pageerror trong các lượt đo. Kéo chạm ngang WiFi và bảng Tin tuyển dụng ở cả bốn cỡ giữ window.scrollX và visualViewport.offsetLeft bằng 0; bảng tuyển dụng vẫn cuộn nội bộ. Runner chính exit 1 do lượt mở / ở 320px timeout lần đầu, kiểm lại riêng. Prettier hai CSS và diff whitespace exit 0.
- Landing 360/390/430px vừa viewport. Lượt kiểm lại landing 320px dừng ở timeout của Vite/Edge; chưa xác nhận sau sửa ở kích cỡ đó. Bản sửa nằm trong workspace local.

## Nút Hỗ trợ AI trên đầu trang — 06/12/2026

- Chuyển launcher nổi của Trợ lý KHub lên thanh tiện ích chủ cơ sở và header nhân viên. Trang chủ mobile dùng header riêng; đặt nút tại phần chào, còn thanh chung mobile dùng biểu tượng gọn với tên truy cập Hỗ trợ AI. Tia sáng trắng và quầng xanh dùng CSS tĩnh.
- Dùng chung panel và phiên chat cho các nút. Panel mở từ trên, co theo viewport, Escape/nút đóng trả focus về nút mở. Liên kết Hướng dẫn trong panel mở hộp hỗ trợ cơ sở hiện có. Một số màn mobile có header riêng chưa gắn nút, truy cập trợ lý từ trang chủ. API và luồng hỏi đáp giữ nguyên.
- Edge/Vite fixture 5 ca qua: chủ cơ sở /tasks 1440, /app 320, /employees 390; nhân viên /employee 320 và 1440. Kiểm một nút hiện, quầng CSS, panel vừa viewport, Escape/tiêu điểm, mở Hướng dẫn cho chủ cơ sở. Đã xem ảnh .run/support-ai-1440.png và .run/support-ai-320.png. TypeScript, ESLint, Prettier và diff whitespace exit 0. Fixture đầu timeout ca nhân viên; chạy lại sau khi bổ sung response shape đúng, xem ERR-166. Bản sửa local, chưa push/deploy.

## Bộ hỗ trợ KHub — trợ lý, góp ý và mã đối chiếu — 06/12/2026

- Panel theo nhận diện KHub có ba mục. Trợ lý dùng API RAG hiện có, hiện phản hồi theo kiểu đánh máy, giữ nguồn và cho trích dẫn tin của mình hoặc trợ lý khi gửi câu hỏi tiếp. Góp ý/Báo lỗi lưu lịch sử riêng, có ảnh tùy chọn và chống gửi trùng. Mã do backend phát hành có thời hạn 15 phút, dùng gắn phản hồi, không tham gia xác thực. API quản trị chỉ dành cho platform admin theo cơ chế MFA hiện có. [Hợp đồng API](49-PROJECT-KNOWLEDGE-ACCEPTANCE.md#bộ-hỗ-trợ-khub--06122026).
- PostgreSQL test riêng: 18 ca project knowledge qua; ca mới hỗ trợ qua sau chuẩn hóa UTC, gồm lịch sử riêng, gửi lặp, hết hạn, xem ảnh admin và 403 người dùng khác. Migration 0072 chạy qua fixture. Edge fixture 1440/320px qua đánh máy/giảm chuyển động, trích dẫn, tạo mã, gửi báo lỗi, lịch sử, Escape và khung vừa màn hình. TypeScript, ESLint, Ruff, Prettier và git diff check qua. Chưa gọi model production, chưa triển khai production.

## Đăng ký chủ cơ sở: mã 6 số và hộp thoại email trùng — 06/12/2026

- Bắt lỗi OWNER_EMAIL_ALREADY_REGISTERED sau OTP hợp lệ, tiêu thụ challenge và xóa hash tạm. Hộp thoại KHub có Đăng nhập/Quên mật khẩu, điền sẵn email bằng state. Sai mã vẫn lỗi kiểm tra mã và chưa hiển thị tình trạng tài khoản. Không đổi luồng mời nhân viên.
- PostgreSQL `pytest backend/tests/test_owner_email_verification.py -q -p no:cacheprovider --tb=short`: 3 passed, 2 cảnh báo dependency. Gồm email SMTP mô phỏng có 6 số, resend/expiry, email trùng chỉ sau mã đúng và replay bị từ chối. Vite Edge fixture 1440/390 qua lần lượt nút Đăng nhập/Quên mật khẩu, email được điền sẵn, không mang mật khẩu, hộp thoại vừa màn hình; đã xem ảnh 390. TypeScript, ESLint, Ruff, Prettier, diff check qua.
- Cấu hình file local .env đạt kiểm tra boolean, .env.docker chưa đạt. Chưa gửi thư qua SMTP thật, chưa kiểm cấu hình website đang chạy, chưa triển khai.

## Chỉnh lại bố cục ba mục Hỗ trợ — 06/12/2026

- Chiều cao chung của panel giữ nguyên khi đổi giữa Trợ lý, Góp ý, Mã hỗ trợ; thân cuộn độc lập. Góp ý có phân đoạn Ý kiến/Báo lỗi, ghi chú, ô ảnh riêng và nút Gửi sát đáy. Mã hỗ trợ giải thích đúng vai trò quản trị viên chỉ đối chiếu phản hồi từ trang quản trị.
- Chat thêm nút tệp văn bản, nút ảnh và mũi tên xuống khi chưa ở tin mới nhất. Tệp gửi trích đoạn có giới hạn vào API RAG hiện hữu; ảnh chỉ xem trong chat và có thể gửi qua Góp ý. Acceptance tại kế hoạch 49, ERR-168 ghi lỗi chiều cao/CTA.
- Edge/Vite fixture 1440/320 pass: file chooser và nội dung tệp đến API, image chooser và gỡ ảnh, cuộn lên rồi nhảy về cuối, chiều cao panel nhất quán, CTA Góp ý sát thanh dưới, lấy mã và gửi/lịch sử phản hồi. Đã xem ảnh .run/khub-support-feedback-320.png. TypeScript, ESLint, Prettier, scoped git diff check exit 0. Chưa push/deploy.

## Đánh giá trợ lý và tóm tắt banner lương — 06/12/2026

- Panel Hỗ trợ thêm nút Gặp nhân viên hỗ trợ dẫn đến biểu mẫu gửi yêu cầu. Thẻ đánh giá 1–5 sao ở cuối chat sau 3 phút im lặng kể từ phản hồi hợp lệ; không hiện khi có bản nháp hoặc đang chờ AI. Gửi qua API góp ý hiện có và không đính kèm lịch sử chat.
- Tổng quan thay SVG lịch trống bằng ảnh quán cà phê tạo riêng cho KHub, WebP 768×512 khoảng 43 KB. Banner lương mở modal theo ngày đã lọc, tên và giờ công lấy từ công đã duyệt trong phạm vi quyền. Lương ngày hiển thị — khi chưa có nguồn, nút dưới mở bảng lương theo kỳ.
- Edge/Vite fixture 1440/320 pass: ảnh trống tải, hộp tóm tắt desktop hiển thị công mẫu, thẻ chưa hiện trước 3 phút rồi hiện, gửi 5 sao không kèm chat, Hỗ trợ tiếp trả focus, gửi yêu cầu nhân viên. TypeScript, ESLint, scoped diff check exit 0. ERR-169 sửa nhánh fixture trùng. Chưa push hoặc triển khai.

## Bật SMTP trên VPS — 07/12/2026

- Dùng cấu hình SMTP đã lưu của dự án, truyền qua SSH stdin và giữ riêng trong .env VPS. Xác thực SMTP và TLS cổng 587 thành công từ container API trước ghi. Recreate đúng hai API và worker từ image đang chạy, cả ba qua healthcheck; API trả smtp_configured=True và public /api/health thành công. Chưa gửi thư thực hoặc dùng mã OTP của tài khoản.

## Rút gọn màn Quên mật khẩu — 07/12/2026

- Bỏ checkbox ở gửi mã, gửi lại và xác nhận; API chỉ miễn header chính sách cho hai endpoint đặt lại mật khẩu. Rút chữ, bỏ Đổi email, đưa Gửi lại mã thành liên kết xanh căn giữa. Giữ giới hạn 60 giây, mã 6 số và điều kiện bảo mật của OTP.
- Edge/Vite fixture 1440×720 và 390×670 đều vừa hai bước nhập dữ liệu, qua gửi/gửi lại, mật khẩu không khớp, lỗi OTP và hoàn tất. Ruff và Prettier exit 0. PostgreSQL lượt đầu dừng do cluster local đang khôi phục, xem ERR-170.
- 07/12 bổ sung nghiệm thu website: khub.io.vn tải asset Auth mới. Edge live 1916×882/390×670 qua hai bước Quên mật khẩu, không checkbox/Đổi email, Gửi lại mã hiển thị, chiều cao vừa viewport. API gửi mã được fixture chặn để không gửi thư. VPS kiểm trực tiếp route không yêu cầu header đồng ý, health OK.
- 07/12 bỏ liên kết Quay lại đăng nhập thừa dưới hai bước Quên mật khẩu; giữ nút đầu trang và liên kết sau khi đặt lại thành công. Edge fixture 1440×720/390×670 qua cả hai bước, kiểm liên kết dưới không xuất hiện và nút đầu trang còn.
- 07/12 liên kết Quay lại đăng nhập dưới biểu mẫu được bỏ trong d24922b; VPS cập nhật release 36756bc. Edge live 1916×882 và 390×670 xác nhận ở hai bước: không liên kết dưới form, không checkbox, không nút Đổi email, không cuộn dọc, còn Gửi lại mã. API health OK, không gửi thư thật trong fixture.

## Bộ chọn địa chỉ chi nhánh — 07/12/2026

Commit 5d554df thay hai ô nhập địa danh bằng danh sách hai cấp, phù hợp cả chi nhánh mới và chi nhánh chờ khởi tạo. Kiểm kê 34 tỉnh/thành phố, 3.321 mã cấp xã duy nhất. Typecheck, ESLint scoped và kiểm tra khoảng trắng exit 0. `node scripts/verify-branch-onboarding.mjs` exit 0 ở 1440 và 360px với API giả lập: xã bị khóa ban đầu, được xóa khi đổi tỉnh, bộ lựa chọn đúng tỉnh, tên địa danh đầy đủ trong POST, một lần tạo, không lỗi JS hoặc tràn ngang. Kết quả `.run/onboarding-address-2026-12-07/ui-results.json`. Đang theo dõi CI 47849206743 và VPS. Xử lý fixture và SSH xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#bộ-chọn-địa-chỉ-chi-nhánh--07122026).
- Fixture bổ sung cho chi nhánh chờ khởi tạo exit 0 ở 1440 và 360px, PUT mang tên tỉnh/phường và version đúng, đúng một PUT và không có POST. Kết quả `.run/onboarding-address-pending-2026-12-07/ui-results.json`.
- VPS hoàn tất lúc 22:14:40 giờ Việt Nam. CI 47849206743 thành công cả backend, frontend và images. Cursor khớp 5d554df, release service success, web/worker và hai API healthy, HTTPS /branches và /api/health đều 200. Edge nạp tài nguyên từ khub.io.vn ở 1440/360, API giả lập để xác minh dropdown và payload mà không tạo dữ liệu production. Kết quả `.run/onboarding-address-live-2026-12-07/ui-results.json`.

## Nghiệm thu nút về đầu landing trên VPS — 07/12/2026

Cursor a08ad63, GitHub CI 47852307342 success, release service success và health OK lúc 22:28:17. `node .run/verify-landing-back-to-start-live.mjs` exit 0 trên khub.io.vn, Edge 390/1440px: liên kết trong chân trang hiện khi cuộn xuống, bấm chuột hoặc Enter trả về đầu trang, focus vào main, tiêu đề trở lại viewport; trang Liên hệ không có nút. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#nút-về-đầu-landing-trên-vps--07122026).

## Mũi tên nổi về đầu landing — 07/12/2026

Commit bbcbdef: bỏ dòng ghi chú dự án trong footer công khai, thay liên kết trong footer landing bằng mũi tên cố định ở góc phải dưới sau 160px cuộn. Edge 390/1440px local exit 0: footer bỏ dòng, vị trí cố định từ giữa tới cuối, quay lại đầu bằng bấm chuột và Enter, focus vào main. Ảnh `.run/landing-floating-local-390.png` và `.run/landing-floating-local-1440.png`. Formatter theo CRLF, ESLint và kiểm tra khoảng trắng đạt. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#mũi-tên-nổi-về-đầu-landing--07122026). Đang theo dõi VPS.

## Điền cấu hình WiFi từ máy Windows của khách — 07/12/2026

- KHub web Windows thêm nút hướng dẫn lấy WiFi bằng PowerShell, sao chép lệnh, nhập hai dòng kết quả qua clipboard hoặc dán. Xác nhận trước lưu; giữ scope/kiểm tra API và luồng native hiện có.
- Edge fixture pass copy/paste, lỗi thiếu BSSID, điền đủ và không PUT trước khi bấm Lưu. Lệnh sinh ra được chạy trên Windows hiện tại với ghi clipboard bị thay bằng xuất nội bộ để kiểm parser; qua đọc mạng và loại MAC rỗng. Không lưu SSID/BSSID thật vào nhật ký hoặc thay đổi chi nhánh thật. Chưa push/deploy.
- VPS đã cập nhật bbcbdef lúc 22:42:27, release success và API health ok. Edge kiểm tra trực tiếp bằng `node .run/verify-landing-floating.mjs --live` exit 0 tại 390 và 1440px. Ảnh `.run/landing-floating-live-390.png` và `.run/landing-floating-live-1440.png`.

## Viền focus sidebar — 08/12/2026

Sidebar dùng viền xanh khi điều hướng bằng bàn phím, đặt viền vào trong mục để tránh cấn mép. Edge 1440px với API giả lập xác nhận bấm chuột mục Lương không có outline, Tab và Shift+Tab hiện focus xanh, Enter đóng được nhóm và accordion Nhân viên/Tuyển dụng vẫn hoạt động. Prettier và kiểm tra khoảng trắng theo phạm vi đạt. Bản sửa ở workspace.

## Bộ lọc mở rộng bảng lương chi nhánh — 08/12/2026

Trang /payroll của owner dùng tên “Bảng lương theo chi nhánh” ở header, bỏ tiêu đề lặp. Nút ba chấm mở ô lọc nổi; Escape trả focus, bấm ngoài đóng, Lọc và Đặt lại dùng hợp đồng sẵn có. Edge fixture .run/verify-payroll-filter.mjs ở 1440/360px đạt: tiêu đề hiển thị, ô nằm trong viewport, lọc trạng thái và reset đúng tham số. Ảnh .run/payroll-filter-360.png và .run/payroll-filter-1440.png. ESLint scoped, Prettier và diff check đạt. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#bộ-lọc-bảng-lương--08122026). Bản sửa ở workspace.

## Bộ chọn ngày giờ dùng chung — 08/12/2026

Các màn hình dùng chung khung, biểu tượng và bảng bật lên cho ngày, tuần, tháng, giờ và ngày kèm giờ. Tuần vẫn chỉ chọn trong kỳ đã tạo. Giờ dùng định dạng 24 giờ. Giữ nguyên các giá trị ISO và tên trường khi gửi form; Hôm nay tính theo Asia/Ho_Chi_Minh. Edge fixture 1440/360px đạt chọn tuần, ngày có giới hạn, giờ, ngày kèm giờ, Escape và dữ liệu gửi form. TypeScript đạt. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#bộ-chọn-ngày-giờ-dùng-chung--08122026).

Bổ sung tuần chấm công và ngày trong hồ sơ vào cùng bộ chọn (84012c7). Edge 1440/360px đạt đổi năm sinh, đổi tuần chấm công, chọn tháng và Escape trong hộp thoại. Đã push qua nhánh phát hành, đang chờ xác nhận cursor VPS.
VPS đã phát hành 3ad3c5b chứa cả fe226ff và 84012c7, CI 48030173313 success, health công khai 200/ok. Edge trên /schedule với fixture 1440/360px đạt đổi tuần và chọn giờ ca phát sinh (17:45), không phát sinh ghi dữ liệu. Bằng chứng: .run/calendar-vps/schedule-1440.png và schedule-360.png.

## Căn nút tuần và tên chi nhánh trang Lịch làm việc

Nút tuần và các ô lọc cùng cao 34px trên desktop, 44px trên mobile. Nhãn tuần một dòng. Danh sách chi nhánh dùng dấu ba chấm khi tên vượt chiều rộng và giữ mũi tên của select. Thanh công cụ có thể xuống hàng dưới 1440px. Edge fixture ở 1440/1366/1024/390/360px xác nhận chiều cao, tên dài, focus bàn phím, mở/đóng lịch và không chồng nút Tổng quan. Ảnh .run/schedule-toolbar-fit. Prettier và diff check đạt. Bản sửa trong workspace.

## Cấu hình số công chuẩn theo tháng

Trang /payroll-config/standard có bảng 12 tháng, giờ/công, ngày hiệu lực, phạm vi cơ sở, lọc trạng thái và tạo phiên bản. Mỗi tháng bỏ trống dùng số công mặc định. Cấu hình cũ dùng dữ liệu hiện có; lương tháng đọc giá trị theo tháng của ngày công đã duyệt. Quyền, guard kỳ đã chốt và cơ chế lưu phiên bản giữ ở API. Không cần migration vì cấu hình lưu JSONB. PostgreSQL DB riêng 9 pass, Ruff, TypeScript, ESLint và Prettier đạt. Edge fixture 1440/390px đạt hiển thị dữ liệu cũ, sửa tháng và lọc; ảnh .run/standard-workdays. Bản sửa trong workspace.

## Form thêm ca phát sinh — 08/12/2026

Form tạo ca bố trí theo ảnh tham chiếu với giờ bắt đầu/kết thúc, bộ chọn nhiều nhân viên thu gọn, công tắc tăng ca và cách tính giờ. Migration 0077 lưu các tuỳ chọn của ca mới. Luồng thêm người vào ca đã có chỉ thêm phân công. Edge fixture `.run/verify-extra-shift-form.mjs` đạt ở 1440/360 px, kiểm tra tạo ca với hai người và thêm người vào ca đã tạo. TypeScript, ESLint (3 cảnh báo Fast Refresh hiện có), Vitest (30 test), Ruff theo phạm vi và diff check đạt. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#form-thêm-ca-phát-sinh--08122026).

## Sao chép lịch sang tuần khác

Nút mở form chọn nguồn, đích, bộ phận từ danh mục và công tắc ca phát sinh. Sao chép vào nháp, giữ phân công sẵn có và qua kiểm tra nghiệp vụ tuần đích. PostgreSQL riêng: test_schedule_copy.py và test_extra_shifts.py đạt 4 test. Edge fixture 1440/360px đạt gửi payload, hiển thị số phân công và mở tuần đích; ảnh .run/schedule-copy. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#sao-chép-lịch-sang-tuần-khác).

## Bộ chọn nhân viên trong ca phát sinh — 08/12/2026

Danh sách xổ phía trên ô chọn và cuộn riêng. Tìm theo tên, mã, email hoặc bộ phận. Giữ giới hạn 50 người và loại người đã có trong ca khi thêm phân công. Edge fixture `.run/verify-extra-employee-picker.mjs` đạt ở 1440/360 px. TypeScript, Prettier và ESLint tệp sửa đạt. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#bộ-chọn-nhân-viên-trong-ca-phát-sinh--08122026).

## Cuộn chuột trong bộ chọn giờ

Hai cột giờ và phút hỗ trợ cuộn chuột trong popover. Edge fixture .run/time-wheel-browser.mjs đạt 1440/360px; TypeScript, ESLint và diff check đạt.

## Tổng quan vừa chiều cao màn hình

Hai cột tận dụng chiều cao còn lại, cách đáy 12px ở Edge fixture 1920×914, 1440×820 và 1024×600. Màn hình cao tăng chiều cao thẻ và căn giữa nội dung lịch trống. Kiểm chứng trạng thái trống, lọc ngày có ca, mở tóm tắt lương và không tràn trang. Ảnh .run/dashboard-viewport. Bản sửa trong workspace.
VPS đã phát hành b960cb7 lúc 19:31:30 ngày 08/12/2026 (CI 48058837598 success). Edge kiểm trực tiếp khub.io.vn/app với dữ liệu giả lập ở 1920×914, 1440×820 và 1024×600, cả ba cách đáy 12px. Ảnh và kết quả tại .run/dashboard-viewport-public.

## Tổng quan dùng kích thước theo nội dung

Bỏ giãn thẻ theo chiều cao cửa sổ. Từ chiều cao 780px, nút lọc và ô nhập cao 44px, chữ nhãn 15px và khoảng đệm thẻ lớn hơn; laptop thấp giữ bố cục gọn. Edge fixture 1920×914, 1440×820 và 1024×600 đạt, ảnh .run/dashboard-fit-content.

## Bố trí Tổng quan kín khung

Công việc trải ngang bên dưới hai cột. Edge kiểm chứng ở 1920×914, 1440×820 và 1024×600, gồm trạng thái chưa có lịch và ngày có ca. Hai màn hình cao giữ lề đáy 16px. Ảnh .run/dashboard-balanced.
Đã xác minh VPS chạy d276f9f, health OK. Edge kiểm trực tiếp /app với dữ liệu giả lập ở 1920×914, 1440×820 và 1024×600, khối Công việc trải ngang và hai kích thước lớn cách đáy 16px. Ảnh .run/dashboard-balanced-public.

## Rà dữ liệu chi nhánh trình diễn trên VPS — 09/12/2026

Chi nhánh KHub Coffee · Nguyễn Huệ có cờ demo. PostgreSQL đổi 10 mã MAU sang KH008–KH017 trong một giao dịch, giữ khóa định danh và tăng version. Xác nhận 19 hồ sơ, 17 mã KH, 0 mã MAU. Kiểm tra tên tác vụ, ứng viên, ca và sự cố không còn nhãn mẫu theo truy vấn.

## Bổ sung dữ liệu chi nhánh trình diễn trên VPS — 09/12/2026

PostgreSQL xác nhận bổ sung hai tuần 07/12 và 14/12, mỗi tuần 14 ca cố định và một lịch nháp. Thêm 7 email hồ sơ còn thiếu và đổi 6 email ứng viên giả lập sang miền khub.example. Giữ email hiện có ngoài miền example.invalid. Không tạo chấm công thiết bị, dữ liệu sinh trắc hoặc giao dịch.

## Dòng tiền mô phỏng Admin

Tổng quan Admin có chuyển Thu thực tế/Mô phỏng. Chế độ mô phỏng dựng dòng tiền theo kỳ đã quan sát và đọc số tài khoản từ API như cũ. Edge fixture .run/admin-sim-check.mjs xác nhận chuyển chế độ và khôi phục số thu thật. ESLint và TypeScript đạt.

## Cố định header chủ thương hiệu — 09/12/2026

Edge fixture `.run/verify-owner-sticky-header.mjs` kiểm tra cuộn hai chiều trên /employees và /catalog/branches ở 1440/360 px, nút tìm kiếm và thu gọn sidebar. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#header-chủ-thương-hiệu-biến-mất-khi-cuộn).

## Header Admin cố định khi cuộn

Edge fixture .run/verify-admin-sticky.mjs đạt ở 390/1440px. Header giữ tọa độ y=0 sau khi cuộn hơn 100px, sidebar chỉ mở một nhóm và nhấn lại thu gọn.

## Phiếu cộng tiền

Commit 05406c1 thêm bố cục KHub cho bộ lọc, nút Thêm mới, bảng và phân trang API. TypeScript, Ruff và 5 test backend đạt. GitHub Actions 48168679776 success. Cursor VPS xác nhận 05406c1. Edge fixture .run/verify-payroll-credits.mjs đạt trên bản local và https://khub.io.vn ở 1440/360 px với API mô phỏng.

## Biểu đồ thu nhập Admin nền trắng

Đường thu ròng xanh, vùng tô chuyển sắc và chấm xanh/đỏ theo thay đổi so với mốc liền trước. Edge fixture .run/verify-admin-income-white.mjs đạt 390/1440px về nền, SVG, nhãn tăng giảm, bàn phím, bộ lọc và tải lại. TypeScript, ESLint và Prettier đạt.

## Tiêu đề gọn trong Admin

AdminConsole lấy tiêu đề chính từ điều hướng. Bỏ phần lặp ở Doanh nghiệp, Cơ sở, Tài khoản, Thu nhập, Xu hướng và Cài đặt. Edge fixture .run/admin-single-heading.mjs đạt 390/1440px, kiểm đúng một h1 Doanh nghiệp và mở form cấp doanh nghiệp.

## Dong bo bo cuc nhom Luong

Cap nhat 6 trang tham chieu va dia chi Phieu cong tien dung chung bo cuc. Tim nhan vien trong Luong con phai tra loc truoc phan trang va giu scope chu co so. .run/verify-payroll-pages.mjs dat 7 trang o 1440/360 px voi API mo phong. Pytest backend/tests/test_payroll_finance.py dat 5. Ruff, ESLint va TypeScript dat. Tra cuu PowerShell ghi ERR-017 trong so loi. Chua phat hanh VPS.
VPS chạy cdbc6f324fffdeef7173bddf703d1e03956c1136 chứa 53e75ff. Health OK; Edge public với dữ liệu giả lập xác nhận duy nhất tiêu đề Doanh nghiệp và mở form cấp doanh nghiệp ở 390/1440px.

### Phát hành nhóm Lương lên VPS

Đã push cdbc6f3 lên main. Dịch vụ phát hành vượt bước kiểm tra CI và cursor VPS ghi đúng commit. .run/verify-payroll-pages.mjs chạy trên bản HTTPS của VPS, đạt cả 7 trang tại 1440/360 px với API mô phỏng. Giới hạn API theo dõi CI đã xử lý qua nhật ký VPS, xem ERR-017 trong sổ lỗi.

## Cố định tiêu đề trang Cài đặt

Thanh tiêu đề và nút Lưu cài đặt giữ nguyên vị trí, chỉ vùng biểu mẫu cuộn. Nút lưu canh phải, còn tab Lương, bảo hiểm dùng liên kết đến trang nghiệp vụ. Edge fixture .run/verify-owner-settings-layout.mjs đạt ở 1440 và 360 px, kiểm tra cuộn, vị trí nút, gửi một yêu cầu lưu và chuyển tab với API mô phỏng. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#tiêu-đề-và-nút-lưu-cài-đặt-khi-cuộn). Chưa phát hành VPS.

## Đối chiếu phân công khi tối ưu lịch

Kết quả mở ngay phần so sánh bản nháp và phương án theo ca, vị trí và nhân viên được thêm hoặc bỏ. Bảng giờ có chênh lệch; nút áp dụng dùng phiên bản bản nháp lúc gửi và khóa khi phiên bản đang xem đã đổi. Edge fixture .run/verify-optimize-changes.mjs đạt 1440 và 360 px, kiểm tra trường hợp thêm người, thay người, thay đổi giờ và gửi áp dụng với API mô phỏng. Ảnh chụp thật từ Edge với dữ liệu mẫu ở .run/optimize-demo. TypeScript, ESLint, Prettier và 5 test backend/test_domain_solver_ai đạt. Đã phát hành trên VPS, xem mục kiểm tra bên dưới. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#ảnh-demo-đối-chiếu-tối-ưu-lịch).

## Danh sách quy trình phê duyệt

Bảng năm luồng thật, lọc loại, tạo cấu hình còn thiếu, chỉnh hoặc sao chép sang loại khác, theo dõi tiến trình ở tab riêng. Giữ API, permission, expected_version và ảnh chụp quy trình của yêu cầu đã gửi. Edge fixture 1440/360px đạt lọc, lưu, điền bản sao, xem lịch sử và đổi người duyệt. ESLint và Prettier đạt.

### Phát hành giao diện tối ưu lịch

Đã push 452fa8e lên main. Cursor VPS xác nhận 2ccef9a chứa thay đổi. Edge chạy .run/verify-optimize-changes.mjs trên https://khub.io.vn ở 1440 và 360 px, đạt kiểm tra so sánh phân công, chênh lệch giờ và thao tác áp dụng với API mô phỏng. Ảnh chụp tại .run/optimize-demo.
VPS chạy 2ccef9a chứa 4202790 và edd139f. HTTPS health 200/ok. Edge kiểm trực tiếp URL public bằng fixture ở 1440/360px đạt lọc, lưu phiên bản, mở bản sao, xem tiến trình và đổi người duyệt; không ghi dữ liệu thật.

## Thu gọn cảnh báo thiếu người trên lịch

Edge fixture .run/verify-optimize-changes.mjs đạt 1440/360 px cho cảnh báo và luồng tối ưu. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#cảnh-báo-thiếu-người-che-bảng-lịch).

## Dữ liệu bảng lương demo cho Hình 4.13

VPS: chạy thử rồi áp dụng luồng nghiệp vụ qua container API. Truy vấn PostgreSQL xác nhận sáu bảng lương tháng 10/2026 ở trạng thái approved trong cơ sở demo, gồm năm bản mới KH002–KH006. Không đổi mã ứng dụng hoặc cấu hình phát hành. Bước tiếp theo: chụp danh sách hoặc chi tiết kỳ lương. [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#bảng-lương-demo-cho-hình-413).

## Tổng quan Admin tự xem mô phỏng khi kỳ chưa có thu

Edge fixture 390/1440px xác nhận tự mở mô phỏng khi kỳ trống, có điểm tăng và giảm, chọn SePay trả lại số thu thực. Push c5573ab.
VPS xác nhận c5573ab, HTTPS health ok. Edge public với fixture xác nhận kỳ trống tự hiển thị mô phỏng có điểm tăng/giảm và chuyển về SePay ở 390/1440px.
Đã push d2c44ba; VPS chạy c5573ab chứa bản sửa. Edge HTTPS 1440/360 px đạt với API mô phỏng.

## Tối ưu tuần 51 của chi nhánh demo

Đã xác định 14 vị trí không có ứng viên rảnh trọn ca. Bổ sung 14 khoảng giờ rảnh mẫu vào hồ sơ trình diễn không liên kết tài khoản. Chạy lại OR-Tools từ PostgreSQL sau commit giao dịch đạt 14 phân công, 0 thiếu và validate full hợp lệ; chưa áp dụng lịch. UI 5b889ca giải thích phương án rỗng và ẩn nút áp dụng; Edge local đạt 1440/360 px. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#tối-ưu-lịch-demo-trả-0-phân-công).

## Trùng mã chứng từ Phiếu cộng tiền

API trả thông báo rõ khi mã chứng từ đã dùng tại chi nhánh. Kiểm tra PostgreSQL test_credit_pending_stale_close_idempotency_and_immutability đạt, Ruff đạt. Bản sửa trong workspace. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#trùng-mã-chứng-từ-phiếu-cộng-tiền).
VPS xác nhận commit 5b889ca. Edge HTTPS kiểm tra phương án rỗng và liên kết đăng ký ở 1440/360 px đạt.

## Rà ảnh và danh mục Chương 4 báo cáo Word — 09/12/2026

Đối chiếu trực tiếp 18 ảnh Chương 4, sửa chú thích/mô tả, đánh số 4.1–4.24 và đặt 6 vị trí dán ảnh có nội dung. Thêm mục 4.4.8 về trợ lý hỏi đáp tài liệu KHub. Cập nhật mục lục và danh mục hình/bảng, nối lại các tham chiếu danh mục Chương 3. Word `Fields.Update=0`, PDF nội bộ 91 trang. Đối chiếu DOCX xác nhận 24 mục hình và 6 mục bảng Chương 4 khớp chú thích, 18 ảnh Chương 4 được giữ nguyên và không có lỗi trường hiển thị. Bước tiếp theo là dán ảnh vào vị trí tô vàng rồi cập nhật số trang trong Word. [Bản Word đã chỉnh](../output/docx/KHub_BaoCaoDoAn_QuanTri_Chuong4_DaChinhSua.docx) · [ERR-017](../docs/operations/ERROR-PLAYBOOK.md#err-017-tái-diễn--09122026-rà-ảnh-chương-4-báo-cáo).

## Bảng lương theo chi nhánh demo tháng 12/2026

VPS xác nhận 5 phiếu nháp tổng 2.980.000đ, đã trả 0, chi nhánh demo KHub Coffee · Nguyễn Huệ. Dùng luồng duyệt công và lập nháp, không chốt kỳ đang mở. Mở /payroll?month=2026-12. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#bảng-lương-trình-diễn-tháng-đang-mở).

## Giao diện phân quyền nghiệp vụ nhân viên trong admin

Form nhóm quyền theo nghiệp vụ, dùng màu admin hiện có và badge trạng thái. Dùng chung từ danh sách tài khoản và cơ sở. Edge local 390/1440 px đạt tạo vai trò, cấp và thu hồi quyền với API mô phỏng. Commit 8913233 đã push.

## Chẩn đoán nguồn trả lời chatbot VPS

Kiểm trực tiếp container API: chế độ local, không có provider AI được cấu hình, không có model chat/embedding local. Probe câu công bố lịch trả sources_only, keyword và 4 nguồn. Không đổi cấu hình VPS.

## Số ca và số giờ trên bảng lương

60047cf đã chạy trên VPS. Số ca đếm ID nguồn công đã duyệt duy nhất trong snapshot. Giờ thường lấy tổng trừ giờ tăng ca. PostgreSQL VPS xác nhận 5 phiếu demo tháng 12 có 3–5 lượt công mỗi phiếu. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#cột-số-ca-bảng-lương-bỏ-trống).
- VPS đang chạy 60047cf có chứa 8913233. CI 48197814278 thành công, HTTPS health ok. Edge trực tiếp trên khub.io.vn đạt 390/1440 px cho tạo vai trò, cấp và thu hồi với API giả lập.
Chatbot VPS bật RAG_GENERATION_MODE=providers với Gemini/Groq. Probe trên cả hai API với câu đăng ký ca đều online, có nguồn. Không in khóa API.

## Hiển thị hồ sơ nhân viên trong form phân quyền admin

Tên/mã hồ sơ xuất hiện ở bộ chọn, người nhận và bảng quyền đã cấp. Hồ sơ chưa có tài khoản có nhãn riêng; quyền ghi vẫn kiểm tra ở backend. PostgreSQL test_branch_crud_permissions_versions_and_live_revocation và Edge local 390/1440 px đạt.

## Bộ chọn Ngôn ngữ trong menu tài khoản

Thay nhãn tĩnh bằng bộ chọn bốn ngôn ngữ từ locale store. Edge .run/verify-account-language.mjs đạt 1440/1280 px, kiểm tra lưu qua tải lại và thao tác mở/chọn bằng chuột. Prettier và diff check đạt. Bản sửa ở workspace.

## Chèn ảnh hỗ trợ và thanh toán, rà soát báo cáo Word — 09/12/2026

Chèn 5 ảnh người dùng gửi, giữ ảnh RAG đã có và cập nhật mô tả theo ảnh thật. Gộp hai ảnh cùng màn hình bảng lương, giữ ảnh tháng 12. Rà chính tả, số mục và thứ tự ERD, biên tập các mục 5.1–5.4 theo bằng chứng Chương 4 và cập nhật mục lục, danh mục hình/bảng. Word `Fields.Update=0`, PDF kiểm tra 95 trang, danh mục khớp 49 mục hình và 31 mục bảng. Phụ lục là một section riêng và hiển thị số trang 1. Còn vị trí Hình 4.22 dành cho ảnh hộp thoại phân quyền theo cơ sở vì bộ ảnh gửi chưa có màn hình này. [Bản Word rà soát](../output/docx/KHub_BaoCaoDoAn_QuanTri_BanRaSoat.docx) · [ERR-017](../docs/operations/ERROR-PLAYBOOK.md#err-017--rà-soát-bản-word-nộp-khóa-luận-09122026).
- Push fa8f5b9, CI 48202469985 thành công. VPS cursor fa8f5b9, HTTPS health ok. Edge trên domain 1440/1280px đạt mở, đổi ngôn ngữ và tải lại.

## Chuẩn hóa tài liệu tham khảo báo cáo — 09/12/2026

Sắp 18 nguồn theo nhóm tiếng Việt và tiếng Anh, chuẩn hóa mô tả nguồn và ngày truy cập. So khớp 30 trích dẫn trong thân tài liệu với số mới, đưa trích dẫn nguồn ảnh xuống chú thích phù hợp, chèn 22 hyperlink Word và thử HTTP. Word Fields.Update=0, PDF kiểm tra 95 trang, danh mục nguồn ở hai trang trước phụ lục, số phụ lục vẫn là 1. Các tệp JSON nội bộ giữ tên tệp và gắn nhật ký công khai. [Bản Word](../output/docx/KHub_BaoCaoDoAn_QuanTri_TaiLieuThamKhao.docx) · [ERR-017](../docs/operations/ERROR-PLAYBOOK.md#err-017--kiểm-tra-liên-kết-tài-liệu-tham-khảo-word-09122026).

## Đối chiếu mục lục bản Word cuối — 09/12/2026

Word kiểm 90 mục lục, 49 mục hình và 31 mục bảng khớp tiêu đề, số trang và thứ tự sau khi tách Hình 3.3 khỏi đoạn chú thích. Sửa ba khoảng trắng dính với tên tệp/lệnh Docker. PDF 95 trang và phụ lục số 1. Bước tiếp theo là bổ sung ảnh phân quyền Hình 4.22 và làm mới số trang. [Bản kiểm tra cuối](../output/docx/KHub_BaoCaoDoAn_QuanTri_BanKiemTraCuoi.docx) · [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#rà-mục-lục-và-lỗi-dính-chữ-trong-báo-cáo-word).

## Phân trang phân quyền cơ sở trong admin

API page_size 1–100, mặc định 30. Các bảng vai trò, quyền đã cấp và ứng viên chọn số dòng riêng; giữ form khi tải trang tiếp theo. PostgreSQL test_branch_crud_permissions_versions_and_live_revocation và Edge .run/verify-admin-access-pagination.mjs tại 390/1440px đạt.

## Danh sách tài khoản Admin theo chủ cơ sở

Mặc định chỉ tải tài khoản chủ. Nút Quản lý nhân viên dùng danh sách cơ sở thuộc chủ đã có. Chế độ Nhân viên cho chọn cơ sở hoặc nhập tên tìm toàn hệ thống, dùng branch_id hiện có và reset phân trang khi đổi lọc. TypeScript, diff check và Edge fixture .run/verify-admin-account-group.mjs đạt 390/1440px. Bản sửa trong workspace.
Tăng khoảng cách bộ lọc, chiều cao ô nhập và khoảng đệm hàng bảng; Edge fixture 390/1440px đạt. Push 3b00b08.
- Push 401c986, CI 48210186885 đạt, VPS cursor 401c986 và HTTPS health ok. Edge trên domain 390/1440px kiểm đổi 10 dòng, qua trang 2, giữ nhân viên/lý do và cấp/thu hồi bằng API giả lập.
- Bổ sung: form phân quyền chỉ hiện điều khiển cho danh sách có nhiều trang; footer nằm đúng vị trí trong form. Edge local 390/1440 px đã kiểm cả dữ liệu một và nhiều trang.
- Bổ sung selector cho modal portal; Edge nhiều trang đã đạt vị trí static và chuyển đúng dữ liệu.
- VPS cursor 154ba05, CI 48212186327 đạt, Edge public 390/1440px xác nhận không có thanh phân trang khi ba danh sách tối đa một trang, danh sách nhiều trang vẫn đổi trang và giữ nội dung.

## Bỏ phân trang cuối mục Phân quyền cho cơ sở

Danh sách phân công quyền tải nối các trang API và hiển thị liên tục. Edge fixture .run/admin-grants-check.mjs xác nhận đủ 102 bản ghi qua 2 trang API và không còn footer phân trang. ESLint đạt. Bản sửa trong workspace.
Đã push 0404c42 lên main.

## Đăng ký ngay mở thẳng form

Bỏ chuyển hướng /register tới trang chọn loại tài khoản. Giữ link riêng đăng ký nhân viên có mã mời, API gửi mã owner và luồng Google. Edge verify-privacy.mjs đạt 1440/390px với API fixture, ESLint đạt. Bản sửa trong workspace.

## Rà soát báo cáo tốt nghiệp — 10/12/2026

Word xuất PDF từ bản báo cáo và mẫu ở chế độ chỉ đọc, lần lượt 94 và 16 trang. Đối chiếu thêm PDF quy định một trang, văn bản trích xuất, trường danh mục, trang minh chứng và hồ sơ kiểm chứng cục bộ. Báo cáo có 76 trang của năm chương, 78 trang đến hết tài liệu tham khảo, thiếu hai hình trong danh mục và có mục danh mục bảng lệch số trang. Ghi nhận nội dung nhạy cảm trong phần minh họa, khác biệt giới hạn giữa hai tài liệu và các vị trí cần sửa. Bản nguồn giữ nguyên. Xem [ERR-017](../docs/operations/ERROR-PLAYBOOK.md#rà-soát-báo-cáo-tốt-nghiệp).

Rà lại bản Word cập nhật. Word COM trên bản sao chỉ đọc xuất PDF 91 trang, gồm 73 trang của năm chương và 75 trang đến hết tài liệu tham khảo. Đối chiếu văn bản, trường TOC, số trang bản xuất, kiểu chú thích, ảnh và vị trí đã sửa. Hai hình thiếu lần trước đã có trong danh mục. Mục lục chính còn dùng số trang cũ, Bảng 4.6 lệch một trang và hình minh chứng nhạy cảm giữ nguyên. Phản hồi ghi lại các lỗi còn tồn tại và lỗi câu chữ mới theo số in trên trang. Bản nguồn không thay đổi.

Kiểm thêm lỗi nội dung ảnh hưởng nghiệp vụ và hình thức. SHA-256 của tệp đính kèm trùng bản sao đã xuất 91 trang. Đọc thuộc tính Word, trích font và tọa độ từ PDF, xem sáu trang đại diện và đối chiếu luồng email tại revision `0a93375`. Kết quả gồm bước xác thực email chưa được đặc tả, mốc lược đồ chưa gắn rõ, hình ERD vật lý vượt vùng chữ, lệch cỡ chữ ở hai trang nhiệm vụ và tiểu đề trang 43, căn lề không đều ở đoạn văn trang 13 và hyperlink xanh ở tài liệu tham khảo. Không chỉnh báo cáo. [ERR-017](../docs/operations/ERROR-PLAYBOOK.md#rà-soát-báo-cáo-tốt-nghiệp).

Rà nguồn 10 hình Chương 2. Đối chiếu vị trí ảnh nhúng, danh mục hình bản trước và hyperlink trong Tài liệu tham khảo của bản hiện tại. Bảy ảnh có nguồn tương ứng đã ghi trong Word. React, FastAPI và PostgreSQL có nguồn thay thế được kiểm tra trên Devicon. Tên nguồn được cung cấp trong phản hồi, không chỉnh báo cáo.

Tra nguồn trên web theo yêu cầu. FastAPI Docs và PostgreSQL Wiki trả tệp trùng từng byte. SVG Devicon v2.17.0 của React, Tailwind CSS và Docker khớp pixel sau raster hóa. Ảnh JWT, OIDC và RBAC khớp pixel với các nguồn trong Word. Ảnh Argon2 khớp về thiết kế khi chuẩn hóa kích thước. TypeScript có bản gần trùng sau đổi kích thước trong bài Medium của Muhammad Adeel. Cập nhật cách ghi nguồn theo kết quả đối chiếu, không chỉnh báo cáo.

Đối chiếu bảng 10 liên kết mới do người dùng gửi. Tách trang đăng ảnh khỏi trang kết quả Bing, xác nhận React theo FreeLogoVectors, FastAPI theo Wikimedia Commons, PostgreSQL và Docker theo 1000logos, OpenID theo PNGEgg khi dùng ảnh từ các liên kết mới. Các ảnh mới tra được ở FastAPI, PostgreSQL, OpenID, Docker và Tailwind có kích thước hoặc pixel khác ảnh trong bản Word đã rà. Tệp ảnh Theodo chưa xác minh được. Cung cấp dòng nguồn theo lựa chọn ảnh, không chỉnh tài liệu.

## Kiểm tra trước push toàn bộ thay đổi — 11/12/2026

Edge scripts/verify-privacy.mjs đạt 1440/390 px với API giả lập. ESLint, Ruff và diff check đạt. PostgreSQL local không phản hồi trong lần đầu chạy lại ca Phiếu cộng tiền; cluster workspace đã được khởi động và đang phục hồi. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#kiểm-tra-trước-push-ngày-11122026).

## Dọn tệp thừa trên GitHub — 11/12/2026

Xóa hai ảnh web cũ không còn tham chiếu, cây thư mục sinh tự động, lockfile rỗng ở gốc và tóm tắt hướng dẫn AI không dùng. Chuyển prompt tạo ảnh sang docs/ux. npm run build đạt; npm test đạt 30/30; Edge tải ảnh đăng nhập/trang chủ thành công. Bản dist vẫn có ảnh theo kích thước, sprite công việc, icon PWA và service worker. Backend và cấu hình triển khai giữ nguyên.

## Chuẩn hóa cách viết tên KHub — 11/12/2026

Tiêu đề web, nhãn ứng dụng iOS trên web, chú thích migration 0001 và đề mục tài liệu dùng KHub. Giữ định danh cũ trong nhật ký và hướng dẫn khôi phục lịch sử. Alembic heads trả 0077; HTTP local /login xác nhận tiêu đề KHub; tìm lại trong mã và cấu hình không thấy tên cũ.

## Menu thao tác nhân viên nền trắng — 11/12/2026

Menu theo tông trắng, chữ và icon tối, hover xám nhẹ, Cho nghỉ việc đỏ và có đường phân cách. Edge local 390/1440 px đạt màu, hover, thao tác bàn phím và Escape với API mô phỏng. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#menu-thao-tác-ở-danh-sách-nhân-viên--11122026).

## Thiết bị chấm công từ danh sách nhân viên

Hộp thoại truy vấn passkey theo hồ sơ, phân biệt danh sách trống và đưa chủ cơ sở tới /settings?section=attendance. Edge fixture .run/verify-employee-device-link.mjs đạt 1440/360 px. Pytest test_managed_devices_employee_scope đạt 1, TypeScript và ESLint đạt. Chưa phát hành VPS.
- Commit 70d57e6 đã push. VPS cursor 1ae0adc chứa bản sửa, HTTPS health ok; Edge trên khub.io.vn đạt 1440/390 px với API mô phỏng.
VPS chạy 1ae0adc chứa 5c220fe. Edge HTTPS 1440/360 px đạt với API mô phỏng.

## T19 · Tám chỉ số chấm công trên Tổng quan — 11/12/2026

Tổng quan desktop/mobile đọc `/attendance/daily-summary` theo chi nhánh, ngày Việt Nam và quyền `attendance.read`. Hiện 0 khi chỉ số không có phát sinh và cho thử lại khi API lỗi. Nguồn gồm phân công công bố, phiên thiết bị, phiếu bổ sung công và nghỉ đã duyệt. Không có migration. Giới hạn của passkey và quy tắc ca qua đêm ghi ở [plan 14](14-ATTENDANCE-PAYROLL-INCIDENTS.md#số-liệu-chấm-công-trên-tổng-quan--11122026).

TypeScript, ESLint theo phạm vi, Prettier, Ruff và diff check đạt. PostgreSQL đã có 7 ca hiện hữu đạt, chạy lại riêng ca bổ sung đạt 1/1. Commit `cc14354` đã push lên main, đang theo dõi CI `48758450173` và VPS. Xem [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#tổng-quan-chưa-có-số-liệu-chấm-công-theo-ngày--11122026).

CI `48758450173` và `48758544432` thành công. VPS đang chạy `9d579be` chứa `cc14354`, `/api/health` OK. Edge trên HTTPS dùng phiên chủ chi nhánh demo đã đối chiếu tám ô với API thực ở 1440/390 px và đổi ngày 11/12 sang 10/12. Ngày 11/12 có 1 đi muộn, 1 về sớm, 1 quên check-in, 1 nghỉ không phép và bốn ô còn lại là 0. Evidence `.run/dashboard-daily-attendance/vps-results.json`, `vps-desktop.png` và `vps-mobile.png`. Lượt kiểm tra chỉ đọc số liệu chấm công hiện có.

## Menu tài khoản thương hiệu 16/12/2026

Theo [plan 45](45-SUBSCRIPTION-PAYMENTS.md) và [ADR-033](../docs/architecture/ADR-033-BRAND.md). Commit e36b88a và 0dcb9a2 có migration 0078, API và UI chủ thương hiệu. Hạn thưởng cộng ngay khi gói còn hạn, nếu chưa mua hoặc đã hết hạn thì cộng vào lần mua gói tiếp theo. Mua nhiều chi nhánh tạo từng đơn riêng.

- PostgreSQL thật trên khub_subscription_test qua .run/test-brand.py chạy test_subscription_payments và test_owner_email_verification đạt 19/19, hai cảnh báo thư viện. Log .run/brand-pg2.log. Kiểm email và SePay dùng sự kiện giả lập.
- Ruff, TypeScript, ESLint theo file, git diff --check đạt. Edge 1440 và 390 px dùng API giả lập cho ba trang, menu thiết lập, số chưa đọc và hai đơn khác chi nhánh. Script [verify-brand-account](../scripts/verify-brand-account.mjs), log .run/brand-ui2.log. [ERR-004, ERR-017](../docs/operations/ERROR-PLAYBOOK.md).
- CI 49630348841 đạt. Cần kiểm tra CI 49631455251 và tên miền sau phát hành. Chưa giao dịch thật.
Kết quả cuối 16/12. [CI 49632041344](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/49632041344) đạt cả ba job, cursor VPS khớp d160644 lúc 03:02, hai API, web và worker Healthy. HTTPS /api/health ok, /api/v1/brand/activity chưa đăng nhập trả 401. node scripts/verify-brand-account.mjs https://khub.io.vn đạt 1440/390 px với API giả lập, log .run/brand-live.log. Không tạo giao dịch thật. Khi có giao dịch thật tiếp theo có thể đối chiếu ngày hết hạn. Xem ERR-017 trong sổ lỗi.

## Tìm kiếm chức năng — 16/12/2026
[ERR-171](../docs/operations/ERROR-PLAYBOOK.md) sửa FunctionSearch.tsx và function-search.css. Edge với API giả lập qua [kiểm thử phím mũi tên](../scripts/verify-search-arrows.mjs) trên http://localhost:53339/referral/overview đạt 1440/390 px. Từ khóa “nhân” có ba kết quả, kiểm ↑ từ thẻ, vòng đầu/cuối, cuộn dưới chuột, nhập tiếp, Enter và Esc. npm run typecheck, ESLint và Prettier theo phạm vi đạt. Chưa phát hành bản sửa lên VPS.
ERR-171 đã phát hành 5b04ce4. [CI 49636250478](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/49636250478) đạt ba job. Cursor VPS khớp, HTTPS health ok. node scripts/verify-search-arrows.mjs https://khub.io.vn/referral/overview đạt Edge 1440 và 390 px với API giả lập, ba kết quả cho “nhân”. Không còn bước phát hành.

## Phòng trò chuyện — 16/12/2026
[ERR-172](../docs/operations/ERROR-PLAYBOOK.md) · App, EmployeeServices, ChatRoom, useChatRoom và chat-room.css. [Edge](../scripts/verify-room-layout.mjs) qua node scripts/verify-room-layout.mjs đạt owner/employee 390 và 1440 px với API giả lập, đổi chiều cao, phân trang, tin đến, gửi, nút xuống cuối, nền màu/ảnh, cập nhật avatar và quyền riêng tư. ESLint và npm run typecheck đạt. Chờ kiểm tra VPS. Chưa thử bàn phím ảo trên máy thật.
ERR-172 đã phát hành commit 0b11566. [CI 49639778459](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/49639778459) đạt 3 job. Cursor VPS khớp và /api/health OK. node scripts/verify-room-layout.mjs https://khub.io.vn đạt 4/4 trường hợp owner, employee ở 390 và 1440 px với API giả lập. Có thể kiểm tra thêm bàn phím ảo trên thiết bị thật.

### Phát hành AC06 ngày 17/12/2026
[CI 4b9bfb8](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/49850975775) đạt cả ba job. systemctl start khub-release.service hoàn tất, cursor 4b9bfb8, psql xác nhận 0079 sau [ERR-173](../docs/operations/ERROR-PLAYBOOK.md). Hai API healthy, /api/health ok, GET /api/v1/admin/analytics/events không đăng nhập trả 401. Còn kiểm tra sự kiện bằng phiên admin trên VPS.
17/12 kiểm tra X01 chỉ đọc. [CI ea07ff3](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/49852258899) success. /api/health HTTP 200, bundle dùng cached, psql alembic_version 0080, docker exec sha256sum knowledge_cache.py, guide_intents.py, project_knowledge.py trên hai API khớp commit. [ERR-017](../docs/operations/ERROR-PLAYBOOK.md). RAG_EMBED_MODEL chưa đặt, chưa thử hội thoại đăng nhập trên VPS.

## Bật embedding trên VPS 17/12/2026

Đã chạy Ollama nội mạng, giới hạn 2 CPU và 2200 MiB. EmbeddingGemma 85462619ee72, 768 chiều, 46 đoạn tài liệu theo X01. Compose override trong /opt/khub, RAG_DOCUMENT_INDEX chỉ đọc. Khi đổi sổ tay cần tạo lại chỉ mục theo [ERR-174, ERR-017 và ERR-074](../docs/operations/ERROR-PLAYBOOK.md). Bản sửa đọc chỉ mục trong backend/app/project_knowledge.py giống nhau trên VPS và workspace, chưa push. Không ghi token hoặc thông tin đăng nhập.

Ruff check và format --check đạt, .run/guide-real.ps1 chạy migration và pytest backend/tests/test_project_knowledge.py 24 đạt, hai cảnh báo deprecation. API thử nghiệm trên VPS retrieve hybrid bốn nguồn 195 ms. Hai API và Ollama healthy, /api/health HTTP 200. POST /api/v1/project-knowledge/stream qua HTTPS bằng phiên demo đã thu hồi, 6/6 HTTP 200 complete. Hỏi mời nhân viên lần đầu online hybrid 2121 ms, hỏi lại postgres 211 ms rồi redis 30 ms, đổi đại từ semantic 128 ms, cùng hash câu trả lời. FAQ đăng ký ca 36 ms, biến thể 32 ms. Mẫu đơn, chưa đo tải. Bước tiếp là đồng bộ bản sửa lên Git trước đợt phát hành tiếp theo.
18/12 S13 đồng bộ 9 trang Danh mục và CalendarField. ERR-175 trong docs/operations/ERROR-PLAYBOOK.md. node .run/cat-test.mjs và node .run/cat-touch.mjs trên Edge 1440,390,640,360 với API giả kiểm tra layout, áp dụng, Escape, chạm ngoài và chọn lại. ESLint các TSX đã sửa, npm run typecheck đạt. Tiếp theo xác minh bản phát hành.
18/12 S13 [Ca làm việc](../frontend/src/pages/Schedule.tsx) tách số người theo nhiệm vụ và cấp kỹ năng tùy chọn, dùng chung mẫu cố định. node .run/staff.mjs và node .run/staff-edit.mjs đạt ở 390/1440 Edge với API giả. POST 5+10, PATCH 10+5+1 giữ coffee cấp 5 và version 4, chặn dòng 11. ESLint Schedule.tsx, npm run typecheck và git diff --check -- frontend đạt. Chưa phát hành phần nhân sự theo nhiệm vụ. Tiếp theo kiểm tra lưu qua API thật.
18/12 [Cài đặt](44-OWNER-SETTINGS.md) [ERR-177](../docs/operations/ERROR-PLAYBOOK.md). node .run/check-settings-spacing.mjs với dữ liệu giả trên Edge, 7 mục và 4 nhóm Bảo mật tại 1440/768/360 không tràn ngang, link WiFi nhận được thao tác. [CSS](../frontend/src/pages/owner-settings.css) Prettier, git diff --check đạt. Chưa deploy. Bước tiếp theo đối chiếu với dữ liệu thiết bị thực.

## Nền thanh lọc — 18/12/2026

[ERR-176, ERR-148, ERR-017, ERR-088](../docs/operations/ERROR-PLAYBOOK.md). Đã push fed4600, a7533ba và 4b7b3a3. [CI đạt](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50148257473), VPS cursor 4b7b3a3, /api/health 200. Rà CSS frontend và chạy node .run/filter-fit.mjs, node .run/filter-tasks-footer.mjs, node .run/filter-attendance-colors.mjs trên khub.io.vn với API giả lập. 21 lượt đo từ nút cuối đúng đệm Lịch 4 px, Công việc 7 px, Chấm công 6 px. [Ảnh Lịch](../.run/filter-fit/toolbar-1440.png). Tiếp theo theo dõi khi thêm nút mới, kiểm tra cả hàng cuối lúc xuống dòng.

## Kiểu chữ và công tắc vị trí trong Cài đặt — 18/12/2026

[ERR-178 và ERR-017](../docs/operations/ERROR-PLAYBOOK.md). Edge node .run/os-font.mjs với API mô phỏng ở 1440 và 360, 5 ô công ty cùng kiểu chữ với nhãn. [Ảnh form](../.run/os-font-1440.png), [công tắc cố định không có icon](../.run/os-switch-1440.png). ESLint OwnerSettings.tsx không báo lỗi, tsc -b và git diff --check hai file đạt. Chưa phát hành thay đổi này. Kiểm tra thêm trên máy cài SF Pro Display khi nghiệm thu.
18/12 [Cài đặt 44](44-OWNER-SETTINGS.md) ce56aa9. ERR-004/006/017/120/178 [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md). .run/test-settings-final.py 16 passed 2 warnings PostgreSQL, [test](../backend/tests/test_owner_settings.py). Edge .run/switches.mjs 390/1440 với API giả lưu và tải lại 13 công tắc hai chiều, typecheck, lint đạt. Theo dõi [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50152926281).

## Xếp lịch tự động và điểm cuối danh sách — 18/12/2026

[ERR-180, ERR-178, ERR-017](../docs/operations/ERROR-PLAYBOOK.md). Đã push b181771 và 76ceba2, [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50153894966) đạt. VPS cursor bc36ae4 chứa cả hai commit, GET /api/health 200. Edge với API giả lập trên khub.io.vn qua node .run/test-auto-bar.mjs, node .run/test-pager-end.mjs, node .run/os-font-release.mjs. Thanh lịch cao 36px ở 1366/1440/1920, nền #F8F9FB. Danh sách nhân viên dừng cuộn với phân trang sát đáy màn hình desktop và ngay trên điều hướng ở 390. Nhãn và ô nhập cùng font, không còn icon cạnh show_positions. [Ảnh thanh lịch](../.run/auto-bar-1440.png). Tiếp theo kiểm tra trên thiết bị cảm ứng thật.

18/12 — ERR-186, ERR-017 — [4d00454](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/commit/4d00454). Edge .run/verified-owner.mjs và .run/last-audit.mjs kiểm nền #F8F9FB, font và khả năng bấm trên 52 trang chủ cơ sở 1440px, 43 trang 390px. Kiểm kết quả cụ thể ở Mời nhân viên, Lương và quy tắc công việc. git diff --check đạt trên phần sửa. Theo dõi [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50300938304) và cursor VPS.
ERR-186, ERR-017 — CI 50300938304 đạt cả ba job. VPS khub-release thành công 20h13 ngày 18/12, cursor 4d00454, GET https://khub.io.vn/api/health trả ok.

## Ẩn số phiên bản nháp — 18/12/2026

[Schedule.tsx](../frontend/src/pages/Schedule.tsx) chỉ hiển thị Bản nháp, giữ revision cho lịch đã công bố. [CI ef5c72f](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50302232726) đạt. VPS c8db1d2 chứa commit, /api/health 200. Edge node .run/draft-label.mjs với dữ liệu mô phỏng trên khub.io.vn đạt 1440/390 cho chủ và quản lý. [ERR-017](../docs/operations/ERROR-PLAYBOOK.md). Khi đổi router kiểm tra lại cả hai vai trò.

## Đồng bộ thanh công cụ lịch — 18/12/2026

[CSS](../frontend/src/schedule-views.css) dùng chuẩn Nhân viên/Tuyển dụng cho lịch thủ công, tự động và thanh lọc dùng chung. [ERR-180, ERR-017](../docs/operations/ERROR-PLAYBOOK.md). Edge với API mô phỏng, node .run/toolbar-size-local.mjs kiểm 12 cỡ 360–1920, node .run/toolbar-qa-local.mjs kiểm lại 360/390/414/1440/1920. Nút và ô nhập 38px desktop, 44px mobile. Kiểm chọn tuần, lọc và đặt lại, hai thanh rộng 1598px ở 1920. git diff --check -- frontend/src/schedule-views.css đạt. [Ảnh](../.run/toolbar-size/toolbar-1920.png). Chưa phát hành, tiếp theo đối chiếu trên thiết bị thật.

## Ghi chú cuối lịch tự động — 18/12/2026

[Schedule.tsx](../frontend/src/pages/Schedule.tsx) chỉ hiển thị hai ghi chú trong chế độ review. git diff --check -- frontend/src/pages/Schedule.tsx và node .run/schedule-notes-local.mjs đạt. Edge 1440/390 API giả lập kiểm tra chủ và nhân viên quản lý không còn ghi chú trên trang tự động, chế độ review vẫn có đủ hai. Chưa phát hành. Kiểm lại khi triển khai.
ERR-186 — d5a2ef2 [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50309102593) đạt, cursor VPS xác nhận, health ok. node .run/dots.mjs với BASE=https://khub.io.vn đạt Edge 1440/360 dùng fixture.
19/12 ERR-017, ERR-088 — 0ee077f bổ sung công hàng loạt tối đa 50 người, xem, sửa gửi duyệt lại hoặc hủy đề nghị do chủ cơ sở tạo. API POST /attendance-calendar/batch, /attendance-calendar/{cid}/revise và /attendance-calendar/{cid}/remove. Giữ lịch sử, không tự phạt, không sửa công đã duyệt. .venv/Scripts/python.exe .run/caltest.py chạy 13 test weekly_operations, attendance và approvals đạt trên PostgreSQL thử. node .run/cal.mjs đạt 1440/360. Ruff, TypeScript, ESLint đạt. Theo dõi [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50372214828) và xác minh cursor VPS.
19/12 02h42 VPS khub-release triển khai 0ee077f thành công. CI 50372214828 đạt cả ba job. API health ok. BASE=https://khub.io.vn node .run/cal.mjs đạt cả ba hộp thoại và thao tác hủy trên giao diện đã phát hành với API giả lập ở 1440/360.

## Phát hành thanh lịch và ghi chú — 19/12/2026

[CI 6f3304b](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50373928517) đạt, cursor VPS khớp, GET /api/health 200. CALENDAR_BASE=https://khub.io.vn, node .run/schedule-notes.mjs kiểm hai vai trò ở 1440/390 và node .run/toolbar-qa.mjs kiểm 360/390/414/1440/1920 bằng Edge với API mô phỏng. Hai ghi chú không còn trên lịch tự động, chế độ review giữ đủ. Các nút 38px desktop, 44px mobile, không tràn khi lọc. [ERR-180](../docs/operations/ERROR-PLAYBOOK.md). Tiếp theo theo dõi trên thiết bị thật.
19/12 ERR-187 — [2740e7b CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50498287216) đạt. VPS cursor 2740e7b lúc 21h34, health ok. .run/synctest.py 21 passed trên PostgreSQL thử, Ruff, tsc -b, ESLint đạt. BASE=https://khub.io.vn node .run/sync.mjs và node .run/cal.mjs đạt Edge 1440/360 với API giả lập. Kỳ chưa có nháp cần lập lần đầu, nháp thiếu đơn giá cần tính lại.
19/12 ERR-187 — [c1ce0b6 CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50501900054) đạt. .run/autodraft.py 39 passed, .run/autoextra.py 4 passed có chạy lại. Ruff, tsc, ESLint đạt. VPS cursor c1ce0b6 lúc 22h09, API ok. node .run/draft-ui.mjs trên web với API giả lập Edge 1440/360 tự hiện đúng 1 nháp 2 lượt và 5 giờ từ danh sách trống.
19/12 ERR-187 ERR-017 [d6117cf CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50504230128) đạt. .run/ratetest.py 55 passed, .run/rateextra.py 5 passed có chạy lại, Ruff/ESLint/tsc đạt. VPS cursor d6117cf lúc 22h32 API ok. node .run/rate-ui.mjs Edge 1440/360 trên web với API giả lập đã lưu đơn giá và kiểm đúng 1 nháp 5 giờ 300.000 đồng.

## Thanh lịch một hàng ở 1440px — 19/12/2026

[CI ea16e68](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50503836476) đạt. VPS d6117cf chứa bản sửa, /api/health 200. Edge node .run/row-check.mjs với CALENDAR_BASE=https://khub.io.vn và API mô phỏng đạt 6/6 trường hợp 1440px, nút 38px. [Ảnh](../.run/row-check/draft-toolbar-1440.png), [ERR-180](../docs/operations/ERROR-PLAYBOOK.md). Khi thêm nút kiểm lại giới hạn chiều ngang với Đặt lại.
20/12 ERR-187 — [00f13a1 CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50519811080) đạt. .run/revise.py 59 passed, .run/rateaction.py chạy lại 2 test đạt, tsc, Prettier, ESLint, Ruff đạt. VPS cursor 00f13a1 lúc 01h04, DB 0081, API ok. BASE=https://khub.io.vn node .run/revise-ui.mjs Edge 1440/360 với API giả lập đạt thêm sửa quay lại và xác nhận xóa.

## Thanh Lịch làm việc 1280 và 1366 — 20/12/2026

[CI 9829a39](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50519278886) đạt, VPS 00f13a1 chứa bản sửa, health 200. CALENDAR_BASE=https://khub.io.vn node .run/row-narrow.mjs đạt 12/12 với dữ liệu mô phỏng trên Edge. node .run/row-check-local.mjs kiểm lại 1440 đạt 6/6. [Ảnh 1280](../.run/row-narrow/draft-toolbar-1280.png), [ERR-180](../docs/operations/ERROR-PLAYBOOK.md). Khi bổ sung thao tác kiểm lại các mốc chiều rộng.

## Thanh lọc lịch tự động 1280 và 1366 — 20/12/2026

[CI 227c1bd](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50525317188) đạt, cursor VPS 227c1bd, health 200. CALENDAR_BASE=https://khub.io.vn node .run/auto-narrow.mjs trên Edge với API mô phỏng đạt 12/12 trước và sau lọc. [Ảnh 1280](../.run/auto-narrow/draft-toolbar-1280.png), [ERR-180](../docs/operations/ERROR-PLAYBOOK.md). Khi thêm bộ lọc kiểm lại cả hai mốc.

20/12/2026 · Mở lại phiếu lương chưa trả theo nhân viên 687c2c4. ERR-188, ERR-088 trong [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md). .run/reopen.py 61 passed PostgreSQL, ruff check, ESLint, tsc -b đạt. [Kiểm thử](../backend/tests/test_payroll_reopen.py) và [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50527435992). VPS 389113d chứa 687c2c4, alembic_version 0082, health ok. node .run/reopen-ui.mjs Edge 1440/360 đạt local và live với API mô phỏng. Tiếp theo theo dõi lần mở lại thực tế đầu tiên.

## Thanh lọc duyệt lịch — 20/12/2026

[CI 389113d](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50527810072) đạt, VPS khớp commit, health 200. CALENDAR_BASE=https://khub.io.vn node .run/review-fit.mjs với API mô phỏng đạt 6/6 trên Edge. Chủ và quản lý ở 1280/1366/1440 đều một hàng, Lọc và chọn tuần hoạt động. [Ảnh chủ 1280](../.run/review-fit/owner1280.png), [ERR-180](../docs/operations/ERROR-PLAYBOOK.md). Theo dõi riêng mốc 1200 của quản lý nếu mở rộng phạm vi.

## Thanh lọc Bảng chấm công — 20/12/2026

[CI 4e32a4e](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50529525827) đạt, VPS đúng commit và health 200. CALENDAR_BASE=https://khub.io.vn node .run/attendance-size.mjs trên Edge với API mô phỏng đạt 8/8 ở 1200/1280/1366/1440, cả chi tiết và tổng quan. Thanh một hàng 52px, giữ chiều cao nút. [Ảnh 1280](../.run/attendance-detail1280.png), [ERR-180](../docs/operations/ERROR-PLAYBOOK.md). Khi đổi nhãn kiểm lại mốc 1200.
20/12/2026 · Điều chỉnh lương đã trả 56298e7. [ERR-189 và 502 khi khởi động bản trước](../docs/operations/ERROR-PLAYBOOK.md) đã kiểm lại. .run/paid.py 64 passed trên PostgreSQL, [test](../backend/tests/test_paid_adjustments.py), Ruff, ESLint, tsc -b và [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50531617679) đạt. VPS 0083, cursor 56298e7, health ok. node .run/paid-ui.mjs Edge 1440/360 local và live với API giả lập đạt. Tiếp theo đối soát kỳ nhận đầu tiên.

## Thanh lọc Công việc — 20/12/2026

[CI 7cb99b7](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50581161048) đạt. VPS 78faadc chứa bản sửa, health 200. CALENDAR_BASE=https://khub.io.vn node .run/tasks-bar.mjs với API mô phỏng trên Edge đạt 9/9 ở 1280/1366/1440. Kiểm chọn ngày, lọc, đặt lại, bộ lọc mở rộng và menu giao việc nhanh. [Ảnh 1280](../.run/tasks-bar-1280.png), [ERR-180, ERR-017](../docs/operations/ERROR-PLAYBOOK.md). Kiểm lại khi thay đổi ô lịch.
20/12/2026 · Lương trả một phần 78faadc. [ERR-190/191](../docs/operations/ERROR-PLAYBOOK.md) đã kiểm lại. .run/partial.py 67 passed, .run/guardpartial.py -k partial 6 passed gồm test bổ sung tại [test_paid_adjustments](../backend/tests/test_paid_adjustments.py). Ruff, ESLint, tsc -b, [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50581817021) đạt. VPS 0084, health ok, Edge .run/partial-ui.mjs và .run/remaining-ui.mjs 360/1440 local và live với API mô phỏng đạt. Theo dõi đối chiếu kỳ thực tế đầu tiên.

## Ảnh hoàn thành việc tự động 20/12/2026
[ERR-192 và ERR-017](../docs/operations/ERROR-PLAYBOOK.md#err-192-công-tắc-ảnh-việc-tự-động-bị-khóa) · [85bcad6 CI đạt](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50584765899). .venv/Scripts/python .run/rulephoto.py PostgreSQL 9 passed, Ruff và tsc -b đạt. VPS cursor 85bcad6, health 200. KHUB_TEST_ORIGIN=https://khub.io.vn node scripts/verify-automatic-task-editor.mjs đạt 1440/390 với API mô phỏng. [Ảnh](../.run/automatic-task-editor/item-1440.png). Chạy lại khi đổi worker hoặc form.

## Số ảnh và cách cung cấp ảnh — 20/12/2026
[ERR-192 và ERR-017](../docs/operations/ERROR-PLAYBOOK.md#err-192-công-tắc-ảnh-việc-tự-động-bị-khóa). .venv/Scripts/python .run/photomin.py đạt 16/16 PostgreSQL, Ruff và tsc -b đạt. node scripts/verify-automatic-task-editor.mjs local 1440/390 đạt, [ảnh](../.run/automatic-task-editor/item-390.png). node .run/mincam.mjs true và false đạt với camera và API mô phỏng. Khi triển khai cần migration 0087 sau 0086 và kiểm trên thiết bị thật.
20/12/2026 · Bù trừ nhiều kỳ 61262fb. .run/multi.py 70 passed, sau tối ưu .run/multirate.py nhóm liên quan 21 passed, [test](../backend/tests/test_paid_adjustments.py), Ruff, ESLint, tsc -b và [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50585644881) đạt. VPS cursor 61262fb health ok. node .run/multi-ui.mjs local/live, .run/partial-ui.mjs live 360/1440 với API mô phỏng đạt. Theo dõi đối soát các kỳ thực tế đầu tiên.
20/12/2026 · [CI 49b4871](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50586705970) đạt. VPS 4a2976c chứa 49b4871, health 200. KHUB_TEST_ORIGIN=https://khub.io.vn node scripts/verify-automatic-task-editor.mjs đạt 1440/390 với API giả lập. [ERR-192, ERR-017](../docs/operations/ERROR-PLAYBOOK.md). Kiểm thêm camera vật lý khi có thiết bị.
20/12/2026 · [ERR-194](../docs/operations/ERROR-PLAYBOOK.md#err-194-phiên-khub-hết-hạn-sau-10-phút) kiểm git show fd3f12a, mã chạy VPS và HTTP 401. Phiên bị giới hạn cố định 10 phút. Chờ quyết định thời hạn phiên, giữ riêng hạn thư mời.
20/12/2026 · Hạn mức thu hồi 54fdb9d. .run/cap.py 73 passed PostgreSQL, [kiểm thử](../backend/tests/test_paid_adjustments.py), Ruff, ESLint, tsc -b và [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50601127779) đạt. [ERR-017](../docs/operations/ERROR-PLAYBOOK.md) kiểm tra tiến trình đã thoát bằng log. VPS cursor 54fdb9d, health ok. node .run/cap-ui.mjs Edge 1440/360 local và live API mô phỏng đạt. Chủ cơ sở chọn và lưu hạn mức để áp dụng.
20/12/2026 · [ERR-194](../docs/operations/ERROR-PLAYBOOK.md#err-194-phiên-khub-hết-hạn-sau-10-phút) đã sửa. [CI a705b57](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50602516454) đạt. .venv/Scripts/python .run/session7.py PostgreSQL 27 đạt, 1 bỏ qua do thiếu Redis riêng, Ruff đạt. VPS cursor a705b57, xác nhận 7 ngày và 10 phút trên cả hai API, health 200. Phiên mới nhận thời hạn mới.

## 20/12/2026 · Duyệt đăng ký nhiều đợt trong tuần

- Migration 0088 giữ biên nhận gốc. Mở đợt có hạn riêng, chốt thay đổi, lưu cảnh báo và lịch sử. Xem [hướng dẫn](../docs/operations/WEEKLY-OPERATIONS.md), [ERR-017 và ERR-195](../docs/operations/ERROR-PLAYBOOK.md).
- PostgreSQL riêng, pytest backend/tests/test_registration_rounds.py backend/tests/test_registration_configuration.py backend/tests/test_weekly_operations.py backend/tests/test_workflows.py::test_manual_publish_idempotency_and_immutable_history -q đạt 13/13, hai cảnh báo thư viện. [Kiểm thử](../backend/tests/test_registration_rounds.py) bao gồm tranh chấp duyệt, biên nhận cũ, hủy hết, tự duyệt, lịch đã công bố.
- ruff check backend, npm run typecheck, eslint src/pages/RegistrationReview.tsx đạt. node [scripts/verify-registration-rounds.mjs](../scripts/verify-registration-rounds.mjs) đạt 1440 và 390 px trên Edge với API mô phỏng. Tiếp theo theo dõi CI, bản phát hành VPS và kiểm tra lại trang công khai.

- Duyệt bổ sung ed7c661 đã lên VPS ngày 20/12/2026 lúc 15:57. [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50603522759) frontend/backend/images thành công. Cursor khớp, SELECT version_num FROM alembic_version trả 0088, hai API healthy, worker chạy, /api/health trả ok. KHUB_TEST_ORIGIN=https://khub.io.vn node scripts/verify-registration-rounds.mjs đạt 1440/390 với API mô phỏng, không ghi dữ liệu người dùng.
20/12/2026 · [ERR-194](../docs/operations/ERROR-PLAYBOOK.md#err-194-phiên-khub-hết-hạn-sau-10-phút) node .run/tabcheck.mjs và node .run/tabrenew.mjs đều đạt trên Edge thường, giao diện VPS ed7c661, API PostgreSQL cô lập. Mốc thời gian mô phỏng. Không cần đổi mã. Nếu tái diễn, kiểm tra cookie và hồ sơ trình duyệt.
20/12/2026 · Hạn mức riêng 44d0b02. .run/individual.py 75 passed PostgreSQL, [kiểm thử](../backend/tests/test_paid_adjustments.py), Ruff, ESLint, tsc -b, [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50606487124) đạt. VPS 44d0b02 health ok. node .run/individual-ui.mjs Edge 1440/360 local và live API mô phỏng đạt. Theo dõi khi chủ cơ sở lưu ngoại lệ đầu tiên.
ERR-023 · VPS f5541e2, health ok, [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50617547036), node --test scripts/tests/mobile-pwa.test.mjs 6 đạt, Edge node .run/tab-icon.mjs local và live đạt. [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md). Nếu còn hình con trỏ kiểm tra tab trong hồ sơ Edge hiện tại.
Kiểm tra đăng xuất admin [ERR-017](../docs/operations/ERROR-PLAYBOOK.md) · node .run/check-admin-exit.mjs Edge live API giả lập 390/1440 đạt. .run/adminexit.py PostgreSQL 2 passed [thu hồi phiên](../backend/tests/test_request_security.py). Không đổi ứng dụng.

## Trang 12 báo cáo KHub ngày 20/12/2026

Tại .run/slide12, node build.mjs, python merge.py và node final2.mjs đạt sau [ERR-017](../docs/operations/ERROR-PLAYBOOK.md). [Dữ liệu holdout](../docs/verification/evaluation-2026-11-09/results.json) có 48 lượt mỗi thuật toán. [Ảnh PowerPoint](../.run/slide12/final.png) và [bản trình bày](../output/docx/KHub-trang-12.pptx). Chỉ nội dung và ghi chú trang 12 thay đổi. Tính lại bảng khi thay bộ thử.
Admin 66417bf · Bỏ avatar tài khoản trên thanh đầu và cuối menu, nút đăng xuất trái 44px. ESLint và [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50622072722) đạt. VPS cursor 66417bf health ok. node .run/admin-exit-icon.mjs Edge 390/1440 local và live API mô phỏng đạt kiểm tra icon, lỗi, thử lại và tải lại. Không thay logic phiên.

- Giải thích CP-SAT trang 12, [ERR-017](../docs/operations/ERROR-PLAYBOOK.md). Python Counter trên [kết quả holdout](../docs/verification/evaluation-2026-11-09/results.json) ghi nhận 14 OPTIMAL và 34 FEASIBLE. Phân biệt lịch hợp lệ và tối ưu khi trình bày.
Admin 8398f52 · Nút đăng xuất chỉ còn icon, không nền viền bóng cả khi hover. [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50638055452) đạt, VPS cursor 8398f52 health ok. node .run/admin-exit-bare.mjs Edge 390/1440 local và live API mô phỏng đạt kiểm tra CSS và đăng xuất. Không còn bước triển khai.
Admin a28fcc0 · [ERR-195](../docs/operations/ERROR-PLAYBOOK.md) đã xử lý, icon đỏ và xác nhận đăng xuất. ESLint, tsc, [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50651350144) đạt. VPS cursor a28fcc0 health ok. Edge 390/1440 local và live node .run/confirm-exit.mjs API mô phỏng đạt. Đã triển khai.
21/12 · Đăng xuất 4382898, [ERR-195/017](../docs/operations/ERROR-PLAYBOOK.md). [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50653207951) đạt. VPS cursor 4382898 health ok. Edge 390/1440 local và live API mô phỏng node .run/shared-exit.mjs và .run/confirm-exit.mjs đạt. Đã triển khai.

### Đồng bộ web nhân viên theo mobile
Dùng chung ảnh bìa, nút chấm công, thẻ và 4 mục điều hướng. Web từ 701 px đặt thanh ở trên. ERR-017 đã sửa fixture. Playwright với API giả lập `node .run/parity.mjs 1440 768 390` kiểm tra 6 trang, `node .run/interaction.mjs 701 1440 390` mở và đóng hộp chấm công, chuyển 4 mục và kiểm tràn ngang đạt. Chạy lại 1440 sau đổi lối tắt Bảng công. [Ảnh web cục bộ](../.run/parity/1440-employee.png). Frontend eslint src/main.tsx src/pages/EmployeeMobile.tsx, tsc -b và git diff --check các tệp đã theo dõi đạt. Tiếp theo kiểm tra với dữ liệu ca thực trước khi triển khai.
21/12 · [ERR-194](../docs/operations/ERROR-PLAYBOOK.md#err-194-phiên-khub-hết-hạn-sau-10-phút) node .run/chrometest.mjs Windows và node .run/checkpixel.mjs Android 16 AVD Chrome đều đạt. Giao diện VPS, API và PostgreSQL thử riêng, thời gian mô phỏng. Không sửa hoặc triển khai. Nếu tái diễn, kiểm hồ sơ và cookie thiết bị thực.
21/12 · [ERR-194, ERR-017](../docs/operations/ERROR-PLAYBOOK.md#err-194-phiên-khub-hết-hạn-sau-10-phút) .venv/Scripts/python .run/webkitserver.py và node .run/iphone7.mjs đạt khôi phục phiên WebKit sau 3 lần mở lại trong hạn. Không tái hiện lỗi, không triển khai. Cần Safari trên iPhone thật để xác nhận hành vi lưu cookie iOS.
21/12 · [ERR-194](../docs/operations/ERROR-PLAYBOOK.md#err-194-phiên-khub-hết-hạn-sau-10-phút) .venv/Scripts/python .run/webkittabserver.py và node .run/iphone5tabs.mjs đạt 5 tab sau 4 lần khởi động lại WebKit, API HTTPS và PostgreSQL thử riêng. Không cần sửa hay triển khai. Chờ kiểm chứng trên iPhone thật nếu có thiết bị.
Kiểm chấm công mobile · ERR-017 đã xử lý fixture. adb pixel_phone read-only và APK debug API giả lập, quyền vị trí một lần, GPS giả lập, sai mạng khóa nút, đúng mạng cho tiếp tục, phiên mở chuyển ra ca. [Ảnh vào](../.run/parity/apk-in.png), [sai mạng](../.run/parity/apk-wrong.png), [ra](../.run/parity/apk-out.png). node .run/check.mjs 390px passkey ảo register/in/out mỗi thao tác một lần, chờ duyệt. node .run/cam.mjs 360px SDK camera giả lỗi mạng không xác nhận thành công. Còn UAT điện thoại thật với HTTPS và máy chủ thật.
21/12 · [CI 3fde468](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50781067241) đạt, VPS cursor khớp, health ok. ERR-199 và ERR-077 đã xử lý. cap sync android, assembleRelease, apksigner verify v2/v3 và zipalign đạt. [APK 1.1](../artifacts/KHub-HRM-1.1-Android.apk) SHA256 CDB94029601F5D0D5C1E73E75E6ECB5624950EB05FCC274F44D1D2C00C31FFA6. [Máy ảo mở login](../.run/parity/release2.png). Khớp assetlinks và PASSKEY_ORIGINS trên VPS. Còn kiểm chấm công bằng passkey điện thoại thật.
21/12 · [ERR-194, ERR-062, ERR-017](../docs/operations/ERROR-PLAYBOOK.md#err-194-phiên-khub-hết-hạn-sau-10-phút) đã sửa. [CI 23cc2c7](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50784678008) và [CI bb0eecc](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50785101411) đạt. VPS bb0eecc, health ok và 2 API có X-KHub-Resume. .run/resumecheck.py PostgreSQL 28 đạt, 1 bỏ qua do thiếu Redis riêng, Vitest 17 đạt, ESLint, Ruff, tsc -b đạt. .run/pixel5release.py và node .run/pixel5.mjs Chrome 133 Android 16 AVD, giao diện VPS, API riêng đạt 5/5 sau dừng hẳn mở lại ở 16 phút và 6 ngày 23:55 mô phỏng. Kiểm tiếp trên thiết bị thật khi có.
21/12 · [ERR-194](../docs/operations/ERROR-PLAYBOOK.md#err-194-phiên-khub-hết-hạn-sau-10-phút) .venv/Scripts/python .run/afterandroid.py và node .run/afterandroid.mjs chrome, msedge, webkit đạt cả 45 lượt khôi phục sau khi mở lại trong hạn trên bản bb0eecc, 15/15 từ chối sau hạn. Chưa xác nhận trực tiếp trên iPhone thật. Không thay đổi ứng dụng hay triển khai lại.

Chấm công web tại chỗ, migration 0090. Giữ Wi-Fi native, mã đối chiếu theo lượt do owner xác nhận, GPS, passkey và camera theo chính sách. [Quy trình](../docs/operations/MOBILE-WIFI-ATTENDANCE.md). .run/witness.ps1 PostgreSQL 9 passed, 2 cảnh báo thư viện, [kết quả](../test-results/witness.xml). Ruff, ESLint và tsc -b không báo lỗi. ERR-017 đã xử lý, node .run/witness.mjs kiểm web 390/1366 và node .run/witness-owner.mjs kiểm owner đạt với API giả lập. Local, chưa triển khai. Cần UAT iPhone và Windows với tài khoản kiểm thử.
Đã triển khai [be43cde](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50858028121) lên VPS, cursor khớp, 2 API healthy, SELECT LIMIT 0 xác nhận đủ 3 cột migration 0090, API witness không đăng nhập trả 401. Edge .run/live-witness.mjs 390/1366 và live-witness-owner.mjs đạt, WebKit live-witness-webkit.mjs 390 hiển thị mã và chờ xác nhận đạt sau ERR-017. Giao diện thật API mô phỏng. Chưa thử iPhone vật lý.

Migration 0091, attendance_device, ClockDisplay và AttendanceDevice. [Quy trình](../docs/operations/MOBILE-WIFI-ATTENDANCE.md). .run/display.ps1 PostgreSQL 10 passed 2 cảnh báo thư viện, [JUnit cục bộ](../test-results/display.xml). Ruff, ESLint, tsc -b đạt. node .run/display.mjs đăng ký, vào, ra ca ở 390 và 1366, display-owner.mjs ghép máy và đổi mã, display-webkit.mjs WebKit 390 nhập mã đạt, API trình duyệt mô phỏng. ERR-017 dùng rg -g. Chưa triển khai hoặc UAT thiết bị thật.
QR tại quầy 60 giây 0b78970 và ea60abd đã push main. ERR-017 · [CI 50976912969](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/50976912969) frontend, Docker đạt, 434 bài backend đạt, 2 skipped, pip-audit chặn Pillow 13.0.0 CVE-2026-137940 chưa có bản vá. Không bỏ qua kiểm tra. Local .run/qr-clock.ps1 10 đạt, vitest attendance-link 2 đạt, .run/qr-link.mjs WebKit 390, qr-read và qr-manual 390/1366, qr-owner.mjs đạt với API mô phỏng. [Ảnh minh họa](../.run/clock-preview.png). Chờ quyết định trước triển khai, cần kiểm tra iPhone thật.
Chấm công QR 4 số local · [Xem thử](http://127.0.0.1:53550) và [ảnh](../.run/qr4-hub.png), dữ liệu mẫu. ERR-017. .run/qr4.ps1 PostgreSQL 17 đạt, 2 cảnh báo thư viện [JUnit](../test-results/qr4.xml). Ruff, ESLint, tsc -b, 2 Vitest attendance-link đạt. WebKit qr4-link.mjs 390, Edge qr4-read.mjs 390/1366, preview4.mjs và hub-test.mjs đạt với API mẫu và camera giả lập. Quyền quản trị chỉ xem trạng thái, chủ cơ sở quản lý máy. Chưa push, chưa thử điện thoại thật. Cần kiểm lại CI trước khi phát hành.

### Điểm danh theo vai trò · local

Đã nối màn hình phát mã, danh sách phân công theo ngày cho chủ và thống kê từng ca cho admin. Nhân viên có lối vào thẳng quét/nhập mã. Xem [quy trình](../docs/operations/MOBILE-WIFI-ATTENDANCE.md). Ruff check backend, ESLint bốn tệp TSX thay đổi, tsc -b và git diff --check backend frontend đạt. .run/qr4.ps1 trên PostgreSQL tạm đạt 17 test, hai cảnh báo deprecation ([JUnit local](../test-results/qr4.xml)). node .run/hub-test.mjs kiểm tra bốn màn hình với dữ liệu mẫu, .run/preview4.mjs kiểm tra chủ và admin ở 390/1366px. Chưa kiểm thử iPhone thật hay triển khai VPS. Tiếp theo thử trên thiết bị thật qua HTTPS sau khi duyệt local.

ERR-017 · bc7a9dd push main, [CI 51037394367](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51037394367) frontend, images và pytest đạt. pip-audit -r backend/requirements.lock lỗi, tái kiểm tra local --no-deps --disable-pip xác nhận duy nhất Pillow 13.0.0 CVE-2026-137940 chưa có phiên bản sửa trên PyPI. VPS cursor be43cde, /api/health ok. WebKit qr4-link, qr4-read mô phỏng camera 390/1366 và vitest attendance-link 2 đạt. Chờ bản vá hoặc quyết định về loại bỏ ImageMath kèm ngoại lệ giới hạn. Chưa thử iPhone thật.

ERR-017 · Rà quyền nhân viên. Reader dùng queueMicrotask kiểm tra live. node .run/deny-camera.mjs WebKit xác nhận chỉ một yêu cầu camera sau click, audio false, từ chối vẫn nhập 0123. deny-gps.mjs 390/1366 không ghi công, qr4-read.mjs đăng ký/vào/ra mô phỏng đạt. ESLint ClockEntry và diff --check đạt. .run/permissions.ps1 PostgreSQL tạm 37 đạt, 2 cảnh báo deprecation ([JUnit local](../test-results/permissions.xml)). VPS chỉ đọc, chưa cấu hình chính sách chấm công thiết bị. Cần chủ cấu hình và thử trên iPhone thật sau triển khai. Chưa đổi quyền hoặc triển khai.

ERR-017 · 1a81ee5 đã triển khai. [CI 51078858174](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51078858174) backend, frontend và images đạt. Pillow 13.0.0 loại bỏ PIL._imagingmath và PIL.ImageMath trong image và CI, chỉ miễn CVE-2026-137940 sau kiểm tra, cần gỡ ngoại lệ khi nâng bản vá. VPS backup có dữ liệu, cursor đúng, Alembic 0091, 2 API healthy, python backend/harden_pillow.py đạt trên cả hai, health ok. GET display máy lạ 403, roll-call và clock-summary chưa đăng nhập 401. TypeScript, ESLint, prod-qr4-link, prod-qr4-read, prod-deny-gps đạt. prod-device ban đầu chặn POST refresh mẫu, đã cho refresh qua mock local, chạy lại 390 WebKit và 1366 Edge đạt ([ảnh](../.run/prod-dp-390.png)). Dùng giao diện từ khub.io.vn với API giả lập, chưa ghi công thật. Bước tiếp theo chủ cơ sở cấu hình vị trí, kích hoạt máy và thử iPhone thật.

9ff989c · Nút Lấy vị trí hiện tại cho chủ tại cấu hình chấm công. [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51124150825) đạt cả 3 nhóm. ESLint AttendanceDevice, tsc -b và diff --check đạt. node .run/owner-geo.mjs local và LIVE=1 với giao diện khub.io.vn, API và GPS mô phỏng đạt WebKit 390/Edge 1366. Đã thử từ chối, timeout, không xác định được vị trí, đóng mở lại, sai số lớn, sửa tay và lưu mẫu. [Ảnh](../.run/owner-geo-390.png). VPS đúng cursor, backup có dữ liệu, health OK. Chủ cần lấy GPS thật tại cơ sở và tự xác nhận lưu.

ERR-017 · Chỉ dùng vị trí theo chính sách chủ, local. Sau 0092 guard kiểm tra challenge đã dùng, actor, ca, cơ sở và đúng chính sách GPS. .run/qr4.ps1 [18 đạt](../test-results/qr4.xml) với 2 cảnh báo deprecation, gồm 2 yêu cầu vào đồng thời trả 201/409, vào và ra khác phạm vi, GPS cũ và sai số cao. Ruff, ESLint và tsc -b đạt. node .run/owner-location.mjs, location-check.mjs, home-location.mjs, qr4-read.mjs với dữ liệu giả lập 390 và 1366 đạt. [Luồng](../docs/operations/MOBILE-WIFI-ATTENDANCE.md). Chưa triển khai 0092 hoặc thay chính sách thật, cần kiểm tra iPhone thật sau triển khai.

GPS cf5328d triển khai VPS. [CI 51131497813](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51131497813) đạt 3 nhóm. Đúng cursor, backup có dữ liệu, Alembic 0092, 2 API healthy, /api/health OK, POST /attendance-device/location chưa đăng nhập 401. LIVE=1 node .run/owner-location.mjs, live-location-check.mjs và live-home-location.mjs đạt WebKit 390 và Edge 1366 với giao diện VPS và API/GPS mô phỏng. Chưa có chính sách hay ca đang diễn ra khi kiểm tra. Chủ cấu hình và thử iPhone thật, chưa tạo dữ liệu công.

ERR-017 · 41d4aa3 và bf59596 triển khai VPS sau [CI 51422636409](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51422636409) đạt cả 3 nhóm. 0093 tách trạng thái khỏi phiên công, giữ nguyên trigger. .run/qr4.ps1 [19 đạt](../test-results/qr4.xml), pypdf 7.2.0 audit không thêm ngoại lệ, .run/presence-pdf.ps1 [11 đạt](../test-results/presence-pdf.xml). VPS cursor bf59596, backup có dữ liệu, API healthy, worker hoạt động, GET shift-presence chưa xác thực 401. LIVE=1 node .run/presence-map.mjs, watch-check.mjs và roster-check.mjs đạt WebKit 390 và Edge 1366 với frontend VPS, API/GPS mô phỏng. [Bản đồ](../.run/map-390.png) và [lọc](../.run/gps-owner-390.png). Chưa có chính sách trên VPS, chưa thử iPhone thật. Chủ bật và kiểm tra theo [hướng dẫn](../docs/operations/MOBILE-WIFI-ATTENDANCE.md).

## Hộp thoại đăng xuất chủ cơ sở

Chỉ đổi giao diện owner. node .run/check-owner-logout.mjs chạy Edge local với API giả lập ở 1440 và 360px, viền dưới 0px, không tràn ngang, focus Hủy, Hủy và Esc đóng được. [Máy tính](../.run/logout-1440.png) · [Điện thoại](../.run/logout-360.png) · [ERR-017](../docs/operations/ERROR-PLAYBOOK.md) đã bổ sung fixture mobile. ESLint AccountMenu.tsx và MobileAccount.tsx, git diff --check trên ba file giao diện đạt. Chưa thử đăng xuất phiên thật. Bước tiếp theo khi phát hành là kiểm tra trên bản triển khai.

### 24/12/2026 · Định vị trong ca trên iPhone
- [ERR-017](../docs/operations/ERROR-PLAYBOOK.md) · f84ce0a. .run/qr4.ps1 PostgreSQL 19 passed (test-results/qr4.xml). tsc -b, ESLint PresenceWatch và ios-presence đạt. node .run/ios-bridge.mjs và node .run/watch-check.mjs đạt với WebKit giả lập. Chờ [gói iPhone](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51428433694) và kiểm tra khóa màn hình thật.

### 24/12/2026 · Kiểm tra Cài đặt owner
- .venv/Scripts/python .run/owner-real.py đạt 39 test. node .run/owner-real.mjs với testsections.js, revconfirm.js, ownerextra.js, gpsverify.js và ownersecurity.js kiểm tra trên Chrome với API và PostgreSQL thử riêng. [Kết quả](../docs/operations/OWNER-SETTINGS-CHECK-20261224.md).
- Còn ERR-201 và ERR-202. Cần đồng bộ phiên bản hai biểu mẫu Nghiệp vụ và kiểm tra bộ phận theo tổ chức trước khi thử lại. Chưa sửa ứng dụng hay triển khai.

### 24/12/2026 · Sửa Cài đặt owner
- ERR-201 và ERR-202 đã sửa. .venv/Scripts/python .run/owner-real.py đạt 40 kiểm thử PostgreSQL. Ruff, ESLint Reports.tsx, npm run build đạt. node .run/owner-real.mjs với fixdepartment.js và fixrevision.js chạy Chrome bằng owner thử, [kết quả sau sửa](../docs/operations/OWNER-SETTINGS-CHECK-20261224.md). Tiếp theo kiểm tra phát hành VPS.

- [iOS Intel 51429036045](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51429036045) build arm64 đạt. Hủy hai lượt chờ trùng. .run/KHub-iPhone.ipa SHA-256 91fb277e7804e70755bb4c4cd8da945cbd2a91dca38786334fb1d7172bc0ef0b khớp, testzip, plist location và origin đạt. [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51428433775) đạt. VPS cursor f84ce0a, backup có, 2 API healthy, /api/health ok, POST ios-presence thiếu xác thực 401. LIVE=1 WebKit mock và GPS 390/1366 đạt với API giả lập. Cần ký, cài và thử khóa máy thật theo .run/KHub-iPhone.txt.
24/12 · ERR-201, ERR-202 · af6c82d đã lên VPS, [CI đạt](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51430704037), cursor khớp, hai API healthy và worker chạy. Chrome lấy giao diện khub.io.vn dùng API, PostgreSQL riêng với owner thử. Thêm, tải lại, xóa điều kiện và lưu Nghiệp vụ cả hai thứ tự, sau tạo kỹ năng đều 200 (.run/livefixdepartment.log và .run/livefixrevision.log). Không ghi dữ liệu thử lên VPS.
24/12 · ERR-017 · Cơ sở demo trên VPS, ca thử 14:07–15:07 giờ Việt Nam. Kiểm tra bằng attendance_device.status rồi SELECT active_assignments sau commit trả một ca published, current_shift=true. Chưa bật chính sách thiết bị hay ghép máy hiển thị. Chủ cơ sở xác nhận vị trí và kích hoạt tại quầy. Không lưu định danh nhân viên.

### 24/12 · Điểm danh chủ cơ sở
[ERR-203](../docs/operations/ERROR-PLAYBOOK.md) · ESLint, npm run typecheck và node .run/checkqr.mjs đạt trên Edge 1280, 1366, 1440 và WebKit 390 với API mô phỏng. [Desktop](../.run/aligned1366.png) · [Mobile](../.run/aligned390.png). Tiếp theo kiểm tra VPS và ghép trình duyệt tại quầy bằng tài khoản chủ.
Owner GPS/WiFi [ERR-017](../docs/operations/ERROR-PLAYBOOK.md) · d1d14b1 [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51532325120) đạt, VPS cursor d1d14b1 health ok. node .run/owner-geo.mjs local và .run/owner-auto.mjs local/LIVE=1 đạt 390/1366 với API và WiFi giả lập. Cần xác nhận capability WiFi trên bản ký thật và chủ tự xác nhận mật khẩu khi lưu.
24/12 · ERR-203 · 33deb1e [CI đạt](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51534421301), cursor VPS khớp, health ok. node .run/owner-real.mjs qrpair.js dùng giao diện VPS với API và PostgreSQL riêng, Chrome ghép máy, QR và 4 số hiện, chuyển điểm danh đạt (.run/qr-pair.log). Chủ cơ sở cần bật và ghép trình duyệt thực.

## ERR-205 · Đăng nhập Google qua trình duyệt ngoài trên điện thoại
24/12 · [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#err-205-google-trả-json-403-trên-safari) và [test hồi quy](../backend/tests/test_google_auth.py). pwsh -File .run/check-google204.ps1 chạy test_google_auth.py và test_privacy.py với PostgreSQL riêng, [13 đạt, 2 cảnh báo thư viện](../.run/google204-final.log). Ruff, ESLint Auth.tsx và npm run typecheck đạt. node .run/verify-google204.cjs đạt trên Edge 390 px mô phỏng Capacitor iOS, nhập mã có số 0 đầu rồi mở MFA. Chưa deploy. Sau phát hành cần thử app iPhone và Safari với tài khoản Google thật.

### 24/12 · Khôi phục mật khẩu trên điện thoại
[ERR-204](../docs/operations/ERROR-PLAYBOOK.md) · node .run/fp-flow.mjs (scripts/verify-password-email-reset.mjs đổi cổng 53427) đạt Edge 320, 390, 1440. node .run/fp.mjs kiểm tra cả hai bước Chrome và WebKit mô phỏng 320–1440, [ảnh](../.run/fp-webkitconfirm.png). API giả lập, không phát email. Tiếp theo đối chiếu VPS.

## Khôi phục trang Tổng quan trên iPhone · ERR-207 và ERR-206
[Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md) · [Kịch bản WebKit](../scripts/verify-dashboard-recovery.mjs). node scripts/verify-dashboard-recovery.mjs http://127.0.0.1:53427 đạt 3/3 với API giả lập, 390px. Đăng nhập một lần, tự tải lại khi thiếu JS, hiện Tải lại khi lỗi tiếp diễn và kiểm tra nhân viên được phân quyền. npm run typecheck, ESLint src/App.tsx và git diff --check các file sửa đạt. Chưa xác minh trên thiết bị thật sau phát hành.

## ERR-208 · Tổng quan chủ cơ sở trên điện thoại
[Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md) · [Test](../scripts/verify-dashboard-recovery.mjs) · [320px](../.run/owner-date-320.png) · [390px](../.run/owner-date-390.png). node scripts/verify-dashboard-recovery.mjs http://127.0.0.1:53427 với API giả lập đạt cả 3 kịch bản và 7 chiều rộng WebKit, chọn ngày và đóng lịch thành công. ESLint Dashboard.tsx, npm run typecheck đạt. Cần kiểm tra trên iPhone thật sau phát hành.

## ERR-205 · Phát hành Google trên khub.io.vn
24/12 14:53 · VPS 9e95332 chứa 6cacf82, [CI đạt](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51538099702). Đã sao lưu, migration, xác nhận cursor, 2 API healthy. [Kiểm tra HTTPS](../.run/google205-live.log) bằng .venv/Scripts/python.exe -X utf8 .run/google205-live.py đạt cả 9 bước. Google trả 200 tại màn hình đăng nhập. [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#err-205-google-trả-json-403-trên-safari). Cần người dùng xác thực Google thật để xác nhận bước cuối trong app.
24/12 · ERR-204 · 9e95332 đã lên VPS, [CI đạt](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51538099702), health ok. LIVE=1 node .run/fp.mjs kiểm tra hai bước trên Chrome và WebKit mô phỏng, 11 chiều rộng 320–1440, không thấy tràn ngang, input 16px ở 360. API giả lập, chưa thử máy vật lý. [Log](../.run/fp.log).
iPhone WiFi · [ERR-017](../docs/operations/ERROR-PLAYBOOK.md) f2c7f6a, [build 4](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51537378471) và checks 51537378436 đạt. .run/KHub-iPhone-v2.ipa cho ký miễn phí, .run/KHub-WiFi-v2.ipa cần profile có wifi-info. VPS 9e95332 chứa f2c7f6a, health ok. node .run/wifi-ios2.mjs local và LIVE=1 đạt trên WebKit giả lập lỗi và thử lại thành công. Chưa ký lên iPhone thật, cần kiểm tra hồ sơ Apple trên máy.

## ERR-209 · Chừa vùng camera iPhone cho thanh tiêu đề
[Nguyên nhân và cách sửa](../docs/operations/ERROR-PLAYBOOK.md#err-209--tiêu-đề-tin-nhắn-và-thanh-công-cụ-chồng-giờ-pin-trên-iphone). Edge với API giả lập, BASE_URL=http://127.0.0.1:53789 và EVIDENCE_DIR=.run/safe209-regression chạy node scripts/verify-owner-message-header.mjs đạt [4/4](../.run/safe209-regression/results.json). node .run/safe209.mjs --check đạt [16 lần đo](../.run/safe209.log) trước và sau cuộn, inset 0/20/47/59px, desktop 1280px vẫn cao 62px. git diff --check đạt trên các CSS đã chỉnh. Chưa phát hành, cần đối chiếu iPhone thật sau cập nhật.
### 24/12 · Tự gửi QR và mã 4 số
ERR-210, ERR-017 · ESLint hai component, npm run typecheck và vitest run src/attendance-link.test.ts (2 đạt). Edge với WebAuthn ảo, GPS, camera và API mô phỏng. node .run/instantqr.mjs, instantlink.mjs, instantmulti.mjs đạt 390/1366px và homeinstant.mjs đạt 390px. [QR](../.run/instantqr.log) · [Trang chủ](../.run/homeinstant.log) · [Nhiều ca](../.run/instantmulti.log). Chờ phát hành và thử điện thoại thật.

ERR-208 · [CI 402489c](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51539443839) đạt, đã nhận giao diện mới trên khub.io.vn. node .run/swipe208.mjs https://khub.io.vn với API giả lập, [WebKit](../.run/208-webkit.log) và [Chromium vuốt ngang](../.run/208-touch.log) không tràn ở 320–700px, chọn ngày đạt. Cần kiểm trên iPhone sau mở lại app.
ERR-017 · 24/12 ca demo dời theo xác nhận, bản 2, 15:15–16:15 giờ Việt Nam. Dùng extra_shift_create, publish, attendance_device.status trong giao dịch, kiểm tra active_assignments sau commit. Giữ bản công bố đầu. Không ghi công.

## ERR-209 · Đã phát hành d4a5e22 ngày 24/12 lúc 15:19
[CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51542248827) đạt cả 3 job. VPS xác nhận cursor d4a5e22, hai API healthy, curl -fsS https://khub.io.vn/api/health trả ok. BASE_URL=https://khub.io.vn EVIDENCE_DIR=.run/safe209-live node scripts/verify-owner-message-header.mjs đạt [4/4](../.run/safe209-live/results.json). node .run/safe209-vps.mjs after --check đạt 22 lần đo [trước](../.run/safe209-vps-before.log) và [sau](../.run/safe209-vps-after.log). Edge mô phỏng vùng an toàn 59px trên giao diện VPS với API mẫu, [Tin nhắn](../.run/safe209-after-messages-0.png) 69px và [Công việc](../.run/safe209-after-tasks-0.png) 64,5px, giữ vị trí sau cuộn. Còn đối chiếu trên iPhone thật.
24/12 · ERR-210 đã triển khai trên VPS d4a5e22 chứa e14d325 và commit riêng ERR-209. [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51542248827) đạt, health ok, hai API healthy. node .run/live-instantqr.mjs, live-instantlink.mjs, live-instantmulti.mjs 390/1366 và live-homeinstant.mjs 390 đạt trên giao diện VPS với API, camera, passkey và GPS mô phỏng. [Kết quả](../.run/live-instantqr.log). Chưa ghi công thật.

## ERR-211 · Cố định chiều ngang Tác vụ chủ thương hiệu
24/12 · [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md#err-211--tác-vụ-chủ-thương-hiệu-kéo-ngang-trên-điện-thoại). BASE_URL=http://127.0.0.1:53791 và PLAYWRIGHT_BROWSERS_PATH=D:/KLTN/.run/webkit-browser, node scripts/verify-owner-task-width.mjs với API mẫu. [Trước](../.run/ot211-before.log) và [sau](../.run/ot211-after.log). WebKit và Chromium đạt 30 lượt tại 320/375/390/430/700px, thêm lọc mở rộng, menu, cuộn dọc, bảng trống và desktop 1440px. ESLint TaskDirectory.tsx và Prettier CSS đạt. Cần kiểm tra thiết bị iPhone thật sau phát hành.
24/12 · ERR-212 · ESLint và npm run typecheck đạt. node .run/qrstatus.mjs chạy Edge 390 với WebAuthn ảo, API và GPS giả lập, [kết quả](../.run/qrstatus.log). Tiếp theo kiểm tra bản phát hành và điện thoại thật.

## Gỡ trợ lý AI khỏi giao diện nhân viên
App.tsx và HeaderTools.tsx chỉ mở trợ lý, liên kết hỏi đáp và /project-knowledge cho chủ cơ sở trong giao diện nghiệp vụ. Không đổi quyền API. node .run/employee-ai.mjs http://127.0.0.1:53784 với WebKit và API mẫu đạt 6/6 ở 390 và 1440px cho nhân viên, nhân viên có quyền quản lý và chủ cơ sở. ESLint hai file, npm run typecheck và git diff --check đạt. Đang ở local, cần kiểm tra lại khi phát hành.
24/12 · [ERR-017](../docs/operations/ERROR-PLAYBOOK.md) [iPhone build 5](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51545671880) .run/KHub-iPhone-v3.ipa đã kiểm hash, scheme, native plugin. Vitest shortcut-wifi.test.ts 10/10, ESLint và tsc đạt. [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51547535408) VPS bf1a50e healthy. curl GET KHub%20WiFi.shortcut 200 hash trùng. node .run/shortcut-ui.mjs local/LIVE=1 WebKit mock đạt. Cần kiểm tra cài file ký và roundtrip iPhone thật. Hướng dẫn .run/KHub-WiFi-huong-dan.txt.
ERR-017 · [Kiểm tra đăng nhập PostgreSQL local](../docs/operations/ERROR-PLAYBOOK.md). docker start khub-db-1 và psycopg SELECT current_user xác nhận khub_owner dùng cấu hình .env.docker. Có thể dùng kết nối này trong pgAdmin.
ERR-017 · [Đồng bộ .env local](../docs/operations/ERROR-PLAYBOOK.md). .venv/Scripts/python.exe và SQLAlchemy kiểm tra DATABASE_URL và MIGRATION_DATABASE_URL thành công trên khub. TEST_DATABASE_URL đã đồng bộ mật khẩu, chưa có database khub_test để thử.
24/12 · ERR-212 VPS cursor 4d6c98a, [CI đạt](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51549232201), health ok. node .run/live-qrstatus.mjs đạt Edge 390 với giao diện VPS, API và thiết bị mô phỏng, [log](../.run/live-qrstatus.log). Cần đăng ký passkey và thử điện thoại thật.
ERR-017 · [PostgreSQL local qua Radmin](../docs/operations/ERROR-PLAYBOOK.md). docker port khub-db-1 xác nhận 2 địa chỉ cổng 55432, DB và hai API healthy. SQLAlchemy SELECT current_user,current_database() đạt 4 kết nối từ máy chủ. Thử từ máy cùng VPN bằng Test-NetConnection trước khi đăng nhập pgAdmin.
Gỡ AI nhân viên · git push origin main thành công, git ls-remote xác nhận 59807d0efa6830d14cbd2032783e835bcb55fd94. Chờ CI và kiểm tra sau phát hành.

24/12 · [ERR-212](../docs/operations/ERROR-PLAYBOOK.md) · 65af48d · QR và mã 4 số tự chấm không cần passkey. Migration 0094. pytest backend/tests/test_attendance_device.py backend/tests/test_admin_operations.py trên PostgreSQL đạt 22, ruff, eslint, npm run typecheck đạt. [Kiểm thử](../backend/tests/test_attendance_device.py). node .run/no-key-qr.mjs mô phỏng giao diện 390px, WebAuthn tắt, quét, trạng thái ca, mã sai và ra ca đạt. Chờ xác nhận VPS. ERR-074, ERR-017 đã xử lý.

24/12 17h39 · ERR-212 · [CI đạt](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51565371007), VPS 65af48d health ok, Alembic 0094. node .run/no-key-live.mjs đạt trên web đã triển khai với API và camera mô phỏng. Chưa thử ca thật trên điện thoại vật lý.
24/12 · ERR-017 · [CI 3d500dd](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51564507850), VPS 65af48d chứa commit, health ok. .run/qr4.ps1 đạt 20 test PostgreSQL, Ruff, ESLint và tsc -b đạt. node .run/wifi-auto.mjs local và LIVE=1 WebKit mock một lần gọi shortcut không QR, dữ liệu ios_shortcut đối chiếu SSID/BSSID, GPS và passkey. Chờ thử máy thật.
Gỡ AI nhân viên · VPS cursor 65af48d chứa 59807d0, health ok. ERR-017 · node .run/employee-ai-live.mjs https://khub.io.vn đạt trên [WebKit](../.run/employee-ai-webkit.log) và [Edge](../.run/employee-ai-edge.log) 390 và 1440px, API giả lập. Nhân viên thường và quản lý không có nút hoặc liên kết AI, đường dẫn cũ chuyển về trang chính. Chủ cơ sở còn nút AI. Chưa thử trên điện thoại vật lý.

24/12 · ERR-213 · d1fec7f · ESLint 3 file, npm run typecheck và node [verify-invitation-position.mjs](../scripts/verify-invitation-position.mjs) local Edge 1440/360 đạt. Không gửi thư thật. Đang kiểm tra phát hành.
24/12 18h01 · ERR-213 · [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51569040533) đạt. VPS d1fec7f health ok. BASE_URL=https://khub.io.vn node scripts/verify-invitation-position.mjs đạt 1440 và 360 với API giả lập. Đã triển khai.
24/12 · Ca thử demo chưa có công được dời sang 18:16–19:16 giờ Việt Nam, công bố bản 3. Kiểm tra attendance_device.status và SELECT active_assignments sau commit. Wi-Fi đã cấu hình, chưa đăng ký passkey.
24/12 · ERR-214 · 483d68e · ESLint, npm run typecheck, node scripts/verify-invitation-position.mjs và node .run/clock214.mjs (bản sao verify-invitation-clock.mjs đổi đường dẫn ảnh) đạt. Kiểm tra form khách và chủ, hết hạn, cấp lại, không gửi thư thật.
ERR-215, ERR-017 · 052842b đã push main. node .run/home215.mjs http://127.0.0.1:53785 final đạt 12/12 WebKit 320–430 px, API và vùng an toàn mô phỏng. [Log](../.run/home215-final.log) · [Trước](../.run/home215-before.png) · [Sau](../.run/home215-final.png). git diff --cached --check đạt. Chờ CI và xác minh trên iPhone sau phát hành.
24/12 18h41 · ERR-214 · [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51575243475) đạt. VPS 483d68e health ok. BASE_URL=https://khub.io.vn node scripts/verify-invitation-position.mjs đạt 1440/360, API giả lập. [Ảnh kết quả](../.run/issued-1440.png).

24/12 · ERR-215 · Kiểm tra ràng buộc một tài khoản nhân viên với một công ty, đối chiếu email mã mời và UX trang hồ sơ.
24/12 · ERR-215 · 72fc0cb · PostgreSQL .run/claim215.ps1 đạt 41, chạy lại nhóm đăng ký, Google, email .run/claim215b.ps1 đạt 15 sau bổ sung test. Ruff, ESLint, tsc -b và [kiểm thử giao diện](../scripts/verify-company-join.mjs) Edge WebKit cùng [đăng ký](../scripts/verify-invitation-position.mjs) 360/1440 đạt local.
24/12 · [ERR-017](../docs/operations/ERROR-PLAYBOOK.md) [CI 745f29a](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51577711404) 3 jobs đạt. VPS cursor 745f29a, health ok. ESLint, tsc -b, node .run/unified-sheet.mjs và node .run/wifi-auto.mjs local, LIVE=1 đạt WebKit 390 và Edge 1366, API mẫu. Kiểm tra thêm iPhone thật khi có ca. Không ghi công thật.
24/12 19h10 · ERR-215 · [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51579693775) đạt. VPS 72fc0cb health ok, Alembic 0095 có cột recipient. BASE_URL=https://khub.io.vn node scripts/verify-company-join.mjs Edge và WebKit, node scripts/verify-invitation-position.mjs 1440 và 360 đạt với API giả lập. Không gửi mã thật.

## Demo 3 phút · 24/12/2026

ERR-017, ERR-120 · [Kiểm chứng](../docs/verification/khub-demo-2026-12-24.md). backend.app.migrate và node .run/film/live.cjs trên PostgreSQL tạm, 3 phiên web và APK giả lập. Tối ưu, kiểm tra, công bố 4 ca đạt, lịch tự xuất hiện trên web/app sau 1546/5899 ms. Vào/ra ca 201, bảng công tự hiện chờ duyệt sau 10670 ms từ thao tác ra ca. .run/film/render.py và FFmpeg xác nhận 4500 khung, 180 giây. [Video local](../output/KHub-Demo/KHub-3-phut.mp4) và [lời dẫn](../output/KHub-Demo/Kich-ban.md). Tiếp theo thử GPS và thao tác trực tiếp trên điện thoại thật ở phòng bảo vệ.

Kiểm tra tab KHub 24/12 [ERR-017](../docs/operations/ERROR-PLAYBOOK.md). Đã xác minh chủ cơ sở và nhân viên trên hai phiên web độc lập, danh mục chi nhánh không khớp với cơ sở ở trang chủ nhân viên. Chưa có tuần làm việc bên chủ. Cần chọn cặp tài khoản cùng cơ sở và xác định email admin trước khi demo liên thông.
25/12 · ERR-215 · 161e20c · [Kiểm tra mã và chuyển cơ sở](../scripts/verify-company-join.mjs) Edge và WebKit, [hồ sơ chưa liên kết](../scripts/verify-invitation-position.mjs) Edge 1440/360 qua API giả lập, ESLint và typecheck đạt. Cần triển khai cùng API workplaces.

## 25/12/2026 · Hồ sơ nhiều nơi làm việc

- [ADR-035](../docs/architecture/ADR-035-WORK-PROFILES.md), migration 0096. Một tài khoản nhận mã làm nhân viên tại chi nhánh khác hoặc mở một công ty riêng. Chuyển ngữ cảnh theo quyền từng nơi, kiểm tra lịch công bố và phiên chấm công theo tài khoản.
- pytest -q trên PostgreSQL 17 tạm với test_workplaces, test_account_registration, test_account_security, test_branch_scope, test_publish_race, test_attendance_device, test_employee_mail, test_optimizer_staffing đạt 41/42 lần đầu. [ERR-017](../docs/operations/ERROR-PLAYBOOK.md) sửa người cấp mã trong fixture, chạy lại test_workplaces đạt 5/5 gồm ca lỗi. Đã dừng PostgreSQL tạm sau kiểm tra. Ruff, ESLint theo tệp và tsc -b đạt.
- node scripts/verify-company-join.mjs đạt. [Bằng chứng Edge với API thật, dữ liệu giả lập cục bộ](../docs/verification/workplaces-2026-12-25/README.md). Chưa triển khai. Khi phát hành cần chạy migration trước API mới, đồng bộ giao diện và kiểm tra app thiết bị thật.
- ERR-017 / ERR-026 · 25/12 · node ../.run/workplaces/verify.mjs trong frontend đóng gói 4.872 mô-đun thành công trong 2m44s khi tắt tree shaking và minify. Có cảnh báo import tĩnh và động. Chưa xác nhận build tối ưu mặc định, cần kiểm tra trước phát hành.
25/12 · ERR-215 · [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51640333224) đạt. 512bea5 lên VPS health ok, migration 0096. PostgreSQL .run/wp-verify.ps1 đạt 13. BASE_URL=https://khub.io.vn node scripts/verify-company-join.mjs trên Edge và WebKit, verify-invitation-position.mjs 1440/360 đạt với API giả lập. Đã kiểm tra cấp lại một lời mời theo yêu cầu, máy chủ thư nhận sau một lần gửi. Chờ người nhận xác nhận trên điện thoại.

## 25/12/2026 · T15 nhiều công ty cùng chủ

[5b27591](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/commit/5b27591ac73cb6a135c8a01ea561e66bccd0e5b3) mở rộng ADR-035. Bỏ chỉ mục giới hạn qua 0097, bảo vệ thao tác tạo trùng theo tên cùng chủ, giữ quyền theo công ty. pytest test_account_registration, test_workplaces, test_branch_scope trên PostgreSQL tạm đạt 16/16, Ruff và git diff --check (cr-at-eol) đạt. [Edge hai việc, hai công ty](../docs/verification/workplaces-2026-12-25/README.md) đạt sau khi chọn đúng nhãn (ERR-017). ERR-026 · [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51643795454) frontend npm run build mặc định và Docker images đã đạt.

25/12/2026 01:42 · 5b27591 đã phát hành lên khub.io.vn. CI 51643795454 đạt cả backend, frontend và images. ERR-026 build Windows có tối ưu đạt 4m11s, VPS 4m. Bản sao lưu trước phát hành đọc được danh mục bằng pg_restore -l, migration 0097, còn uq_workplace_profile và đã bỏ uq_workplace_owner. ERR-017 502 khi thay container, sau đó hai API healthy có mã mới, cursor đúng commit, /api/health ok và GET /api/v1/workplaces không đăng nhập trả 401. Edge và WebKit chạy .run/public97.mjs với giao diện thật trên khub.io.vn và API giả lập đạt. [Kết quả](../docs/verification/workplaces-2026-12-25/README.md). Chưa ghi dữ liệu công ty thử lên production.
ERR-215 · d9348b9 · .run/directoryjoin.ps1 PostgreSQL 27 đạt (test-results/directoryjoin.xml), ruff check, eslint EmployeeDirectory.tsx, npm run typecheck đạt. Edge node scripts/verify-invitation-position.mjs API mô phỏng đạt 1440/360. Đang chờ VPS.
ERR-215 · [CI đạt](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51652992942), VPS d9348b9 health ok 02:43 ngày 25/12, .run/directoryrelease.log. Edge bản web khub.io.vn API mô phỏng 1440 và 360 đạt. Chờ nhân viên tự xác nhận mã.
25/12 · [ERR-017](../docs/operations/ERROR-PLAYBOOK.md) · python -X utf8 kiểm tra Addition với giờ giả lập trước và sau giờ kết thúc, từ chối rồi chấp nhận như dự kiến. Không thay đổi công thực tế.

### 25/12/2026 · ERR-017 · Giờ bổ sung công và ca làm
- dc30791 kiểm tra thời gian khi gửi cả hai form. Mẫu ca qua đêm giữ ngày kết thúc kế tiếp khi đổi ngày, tuần đầu giữ mẫu. Đã tạo 12 mẫu riêng qua API chủ và đọc lại 13 mẫu gồm mẫu cũ, không tạo công hay phân lịch thật.
- Vitest run [shift-time.test.ts](../frontend/src/pages/shift-time.test.ts) đạt 4/4, ESLint các file sửa và npm run typecheck đạt. Python Addition, CorrectionRequest từ chối 04:26:59 và nhận khoảng 120 giây lúc 04:27:00. node .run/fbui.mjs giao diện API giả lập nhấn chọn giờ, phút trên [Edge](../.run/fbpc.log) và [WebKit](../.run/fbpw.log) đạt 3/3 mỗi trình duyệt. Theo dõi [checks](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51672174737) và phiên bản public.

## ERR-220 · Kiểm tra kết nối iPhone và web chủ cơ sở
curl.exe GET / đạt 200 ở cả local và HTTPS. Get-NetTCPConnection cho thấy 127.0.0.1:8080. [Bằng chứng và tuyến cần kiểm tra](../docs/operations/ERROR-PLAYBOOK.md#err-220--chủ-cơ-sở-không-thấy-yêu-cầu-từ-iphone). Chờ xác định máy chủ, chi nhánh, loại và trạng thái yêu cầu trước khi kết luận. Chưa sửa hay deploy.
05:03:34 +07 · ERR-017 · [CI bản triển khai](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51672995518) đạt 3/3. VPS cursor b7a6e46, health ok. GET /shifts 200, [bundle công](https://khub.io.vn/assets/index-CG513uoZ.js) và [bundle lịch](https://khub.io.vn/assets/Schedule-Brg5qD31.js) có nội dung mới. Đếm lại 13 mẫu. Chính sách tự động chặn Playwright trên URL public, chưa gửi thật, chưa thử iPhone vật lý.
ERR-220 · 2905f53. [Đối chiếu](../docs/verification/ERR-220.md), [pytest 15 đạt](../.run/220-test.log). npm run typecheck, ESLint, Ruff đạt. Chờ xác nhận sau phát hành.
ERR-196 · Đã đối chiếu quyền chi nhánh bằng SELECT chỉ đọc và [cột chức vụ](../frontend/src/pages/EmployeeDirectory.tsx#L434), [danh sách cấp quyền](../frontend/src/pages/AccessRoles.tsx#L600). Không thay đổi dữ liệu, chưa kiểm thử bằng phiên nhân viên.
ERR-220 · 1e55532 · .run/earlyverify.ps1 chạy test_approvals, test_employee_mobile, test_workplaces 20 đạt (test-results/earlyverify.xml). [CI đạt](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51674266098), .run/earlyrelease.log health ok. Kiểm tra inbox trên VPS trong giao dịch chỉ đọc khớp đơn chờ và giờ Việt Nam. Quyết định đơn thật dành cho chủ cơ sở.

## Xóa cơ sở đã ngừng hoạt động · 82f7920
[ADR-036](../docs/architecture/ADR-036-BRANCH-DELETION.md) · [CI đạt](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51675647861). pwsh -File .run/check-delbranch.ps1 PostgreSQL riêng migration 0098, [23 đạt](../.run/check-delbranch.log), [1 bài mở lại đồng thời với xóa và chuyển chi nhánh mặc định đạt](../.run/delbranch-extra.log), 2 cảnh báo thư viện mỗi lượt. Ruff, ESLint AdminBranches.tsx, npm run typecheck và kiểm tra whitespace với cr-at-eol đạt. ERR-017 [sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md), node scripts/verify-admin-branch-delete.mjs http://127.0.0.1:53786 đạt 390/1440 với API giả lập. Đã push main, theo dõi triển khai.
ERR-220 · f2a3025 · .run/allrequests.ps1 PostgreSQL 22 đạt (test-results/allrequests.xml), Ruff, ESLint, npm run typecheck và node .run/checkrequests.mjs mock duyệt 1440 và từ chối 360 đạt. Đơn position_review là đề xuất chức vụ, duyệt không tự sửa hồ sơ, lương, quyền hay lịch. Chờ VPS.
VPS xác nhận cursor 82f7920, bản sao trước phát hành có dữ liệu, Alembic 0098, branches.deleted_at và ck_branch_deleted_inactive tồn tại. Hai API healthy và GET /api/health ok. node scripts/verify-admin-branch-delete.mjs https://khub.io.vn đạt [390/1440](../.run/delbranch-live.log) trên giao diện đã phát hành, API giả lập. Chưa xóa dữ liệu thật. Giữ kiểm thử quyền và race khi thay đổi luồng khóa hoặc mở lại.
ERR-220 · Đã phát hành 2905f53 trong 82f7920. [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51675474429) đạt. [Đối chiếu chỉ đọc VPS](../docs/verification/ERR-220.md) đủ 4/4 trên hai API. [Giao diện thật, API giả lập](../.run/220-live.log) đạt 4/4. Chưa kiểm tra trực tiếp phiên đăng nhập của người dùng. Khi thay bộ lọc chạy lại test_owner_mobile_requests_inbox.

### ERR-196 · 25/12 · Đồng bộ phân quyền cơ sở
[dd3e222](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/commit/dd3e22273f411131c2aa64b79cecce4233be10ca) thêm tín hiệu sau commit cho ba vai trò và cột riêng trên danh sách chủ. Không thay chức vụ, quyền và quy tắc phiên. [Kiểm thử PostgreSQL](../backend/tests/test_swap_events.py), [log 27 đạt](../.run/rbpg.log), [ESLint và typecheck](../.run/rblint.log) đạt, Ruff đạt. Ba phiên Edge trên FastAPI cục bộ và PostgreSQL riêng, phiên ban đầu từ fixture, SSE/API thật. [Chủ cấp và admin thu hồi](../.run/rbe2e.log) đạt, [admin cấp/thu hồi qua giao diện và nhân viên đăng nhập lại](../.run/rbfinal.log) đạt với giao diện modal đang chỉnh trong workspace. Không dùng số đo cục bộ làm SLA production. Chờ xác minh phiên bản triển khai và quyền thực.

## ERR-221 · Bổ sung công AM/PM · a76eb6c
[Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md) · pwsh -File .run/check-time221.ps1 [11 test PostgreSQL đạt, 2 cảnh báo thư viện](../.run/time221.log). Ruff, ESLint, npm run typecheck và 6 Vitest shift-time.test.ts đạt. node scripts/verify-work-am-pm.mjs và .run/time221-night.mjs với http://127.0.0.1:53787 đạt WebKit 390/Edge 1440 hai vai trò, 05:31–05:49 AM và 11:51 PM–12:09 AM qua tháng, giờ nghỉ. [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51679912599). Đã push, chờ VPS.
ERR-196 · 05:43:12 +07 · [CI 3/3](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51678362558) và khub-release 8c3562e đạt. Hai API healthy, đọc riêng resolve_access, role_labels và grant_dict đồng nhất với quyền trong audit cuối cùng. [Trang nhân viên](https://khub.io.vn/employees) HTTP 200 và [bundle](https://khub.io.vn/assets/Employees-DRdeVhB5.js) có cột Vai trò được cấp. Không thao tác cấp/thu hồi trên production.
ERR-220 · [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51677442654) đạt, VPS 8c3562e chứa f2a3025, .run/allrequestsrelease.log health ok, migration 0099. Đối chiếu inbox chỉ đọc theo cơ sở khớp ID và số đếm 7 nhóm. Edge trên khub.io.vn mock API .run/checkrequests.mjs đạt cả 14 trường hợp, không sửa đơn thật.
ERR-196, ERR-017 · Thu hồi một quyền bổ sung qua giao diện quản trị HTTPS theo yêu cầu. [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md). Kiểm tra lại giao diện nhân viên sau đăng nhập trên thiết bị thật.
25/12 · ERR-017 · [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md). Ca mẫu QR 05:54–06:54 giờ Việt Nam, thêm khoảng rảnh tương ứng, extra_shift_create và publish bản 4 giữ ca hôm trước. API thứ hai xác nhận lúc 05:52 bằng attendance_device.status và assigned, display_active true, cho vào sớm 30 phút. Chưa ghi công, chờ quét thực tế.
ERR-221 · CI đạt, VPS cursor a76eb6c, hai API healthy, curl -fsS https://khub.io.vn/api/health ok. node scripts/verify-work-am-pm.mjs https://khub.io.vn [4/4](../.run/time221-live.log) và node .run/time221-night.mjs https://khub.io.vn [4/4](../.run/time221-live-night.log) với API mô phỏng. Không ghi công thật. Cần đối chiếu trên thiết bị thực nếu còn báo lỗi.
ERR-222 · 65e104f · [PostgreSQL](../.run/222-test.log), [QR nhân viên](../.run/staff222.log), [lịch chủ](../.run/owner222.log), [sổ lỗi ERR-017](../docs/operations/ERROR-PLAYBOOK.md). npm run typecheck, ESLint và Ruff đạt. Kiểm tra sau phát hành bằng truy vấn chỉ đọc.
Chạy thử .run/sample-week-20261228.py trên VPS, rollback cả hai giao dịch. OR-Tools xếp đủ 28/28 và 7/7, gợi ý theo quy tắc 4 và 1 ứng viên ở vị trí đầu. Chờ xác định cơ sở trước khi ghi bản nháp.
ERR-221 / ERR-017 · a667264 đưa AM/PM vào CalendarField và các ô giờ còn lại. npm run typecheck, ESLint file liên quan, Vitest shift-time.test.ts (6/6), node .run/test-clock.mjs WebKit 390 và Edge 1440 đạt. Evidence cục bộ .run/test-clock6.log, .run/time-field-390.png. Theo dõi CI 51683603672 và VPS.
VPS · Đã lưu bản nháp tuần 53 năm 2026 tại cơ sở demo được đề xuất bằng .run/sample-week-20261228.py với apply=True và chặn nếu số nhân viên khác 8. Đọc lại bản nháp chưa phân công, kiểm tra OR-Tools đủ 28/28, 4 ứng viên qua quy tắc cho vị trí hỗ trợ đầu tuần. Chưa công bố.

### 25/12 · Giờ tan ca riêng sau check-in
6c1a33a · Mục Chỉnh giờ tan ca trong Lịch làm việc chủ. Chỉ cho phép phiên đang mở thuộc chi nhánh, lưu phiên bản và lý do riêng theo migration 0100. Nhân viên tự ra ca, giữ lịch công bố và công thực chờ duyệt. [Test phân quyền và tranh chấp](../backend/tests/test_checkout_plans.py), [27 test đạt](../.run/checkout.log), [2 test chạy lại với QR ra khác giờ dự kiến](../.run/ctqr.log), [ESLint và typecheck](../.run/ctlint.log), Ruff đạt. ERR-017 [hai trang Edge](../.run/ctverify.log) và [ảnh](../.run/ctpanel.png) trên DB riêng. Theo dõi [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51683644375) và VPS.
ERR-222 · .run/personaldates.ps1 PostgreSQL 7 đạt (test-results/personaldates.xml). Ruff, ESLint, npm run typecheck, node .run/checkdates.mjs Edge 1366/390 mock API đạt. VPS chỉ đọc my_schedule xác nhận tuần đã công bố có ca, tuần bản nháp chưa có. Chưa công bố lịch thật.
ERR-221 · CI 51683603672 và 51683644375 thành công. VPS cursor 6c1a33a chứa a667264 (git merge-base --is-ancestor = 0), health ok. node .run/am-pm-live.mjs https://khub.io.vn và node scripts/verify-work-am-pm.mjs https://khub.io.vn đạt trên WebKit 390 / Edge 1440 với API giả lập. Evidence .run/ampmlive390.png. Còn kiểm tra trên thiết bị iPhone thực.
06:23:18 +07 · VPS 6c1a33a thành công, CI đạt 3/3, DB 0100 có checkout_plans, hai API healthy. [Trang lịch](https://khub.io.vn/schedule) 200, [gói giao diện](https://khub.io.vn/assets/Schedule-Bvus_2TM.js) có Chỉnh giờ tan ca và Lưu giờ tan ca. API chưa đăng nhập 401. Không ghi dữ liệu sản xuất.
ERR-222 · Đã phát hành 65e104f trong 6c1a33a. [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51683099173), [PostgreSQL 16 đạt](../.run/222-full.log), [QR 390](../.run/staff222-live.log), [chủ 1440/360](../.run/owner222-live.log). Hai API chỉ đọc khớp ca thật. Giao diện HTTPS dùng dữ liệu giả lập, chưa kiểm tra trên iPhone vật lý. [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md). Khi đổi lịch kiểm tra cùng ca nhiều người và trạng thái sau ra ca.
ERR-222, ERR-223 · 183bfdf · node scripts/verify-schedule-suggestion.mjs, ESLint, npm run typecheck đạt. Chờ VPS.
ERR-222, ERR-223 · VPS 183bfdf đã xác nhận qua .run/suggestrelease.log và SSH. Edge với BASE_URL=https://khub.io.vn và API mô phỏng đạt scripts/verify-schedule-suggestion.mjs 1440/360, .run/checkdates.mjs 1366/390. Không ghi lịch thật.
ERR-223 · PostgreSQL riêng .run/suggestflow.ps1 đạt 6/6, test-results/suggestflow.xml. Bài bổ sung lưu tại .run/test_local_suggest_183bfdf.py (chép vào backend/tests khi chạy). Chọn ứng viên thứ hai, lưu locked, đọc lại đúng người, gửi trùng version trả 409, chưa hiện lịch cá nhân khi còn nháp. Không thay đổi VPS.
ERR-222, ERR-223 · Đưa kiểm thử đã chạy vào scripts/verify-personal-schedule-dates.mjs và backend/tests/test_schedule_suggestion.py. Docker Compose config --quiet và Ruff cho script pgAdmin đạt. Tài liệu review và cấu hình Compose dành cho local.
ERR-017 · d84cc14. Bỏ passkey khỏi Quyền thiết bị, chuyển sang Xác minh chấm công. [Kiểm thử PostgreSQL](../.run/224-test.log) 16 đạt, [Edge 390 px](../.run/224-check.log) API giả lập đạt. npm run typecheck, ESLint, Ruff, git diff --check với cr-at-eol đạt. [Sổ lỗi](../docs/operations/ERROR-PLAYBOOK.md). Chờ kiểm tra sau phát hành.

### 25/12/2026 · Công bố bản nháp có ít nhất một phân công hợp lệ
- 4ebe531 và 2284f97 cho phép công bố sau giờ khóa xếp lịch, cảnh báo thiếu người. Giữ điều kiện chỉnh sửa, kiểm tra ràng buộc, quyền và phiên bản.
- [Kiểm thử](../backend/tests/test_partial_publication.py) · .run/partial.ps1 trên PostgreSQL riêng [33 passed, 2 warnings](../.run/partial.log). ERR-222 và ERR-223 · [Edge](../.run/pubtest.log) công bố từ trang duyệt khi chưa mở đăng ký, [nhân viên nhận lịch](../.run/pubempafter.png). Đang theo dõi [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51692558114) và VPS.
ERR-225, ERR-004, ERR-017 · 9fd013e · .run/225b-test.ps1 PostgreSQL tách biệt, 16 đạt [.run/225.xml](../.run/225.xml). node .run/225-web.mjs trên Edge 1366,390 check-in và check-out sau 403 đạt [log](../.run/225-web.log). node .run/225-kiosk.mjs mô phỏng ngủ đạt. Ruff, ESLint, npm run typecheck đạt. Chờ kiểm tra VPS.
ERR-225 · [CI 51693093783](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51693093783) đạt, VPS cursor 9fd013e health ok. node .run/225-kiosk.mjs và .run/225-web.mjs https://khub.io.vn [đạt](../.run/225-web-live.log), dữ liệu API mô phỏng. Cần đối chiếu tài khoản thật nếu còn lỗi 403.
ERR-017 · VPS 9fd013e chứa d84cc14. [CI](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51691829254) đạt. Hai API chỉ đọc trả cấu hình SSID, BSSID khớp cơ sở, có vị trí và bán kính. [Edge 390 trên HTTPS](../.run/224-live.log) với API giả lập đạt Quyền thiết bị, xác minh riêng, GPS, QR và ra ca. Chưa thử iPhone vật lý.
- 07:35 · [CI bản phát hành 9fd013e](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/51693093783) thành công. VPS khub-release success, hai API healthy và có điều kiện publication, /api/health ok. GET /schedule 200, kiểm tra ScheduleWeekPicker-BbTrQADm.js có cảnh báo thiếu người và xác nhận /publish dùng chung hai trang. Không công bố dữ liệu thật. Khi sử dụng chọn đúng tuần đã phân ca.
