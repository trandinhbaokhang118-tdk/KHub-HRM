# Mô hình nhân viên ở trang tài khoản — 13/10/2026

Yêu cầu trực tiếp: thay ly café ở đăng nhập bằng sa bàn có nhân vật mini đi lại, chuyển hàng/hồ sơ và điều phối tới quầy nước, đồ ăn, gà rán. Giả định: khung minh họa dùng chung login/register/forgot/activate sẽ dùng cùng mô hình; landing giữ hình hiện hữu. Đây là minh họa, không thêm POS/kho/nghiệp vụ game hoặc dữ liệu nhân viên thật.

Lát cắt T11/UI theo plan22/27. Dùng karpathy-thesis-planning và product-visual-effects. Hướng nhìn isometric, vật liệu kem/gỗ, cam KHub, các quầy màu nhận biết; SVG lập trình để giữ chi tiết rõ và không cần asset/provider/dependency mới.

Acceptance: có ba quầy và hub hồ sơ/kho; sáu nhân viên có tuyến đi/bước chân/mang hàng hoặc hồ sơ và dừng ngắn ở trạm; chạy liên tục khi thấy scene, pause/resume có button44px; reduced-motion có mô hình tĩnh; ẩn tab/ra viewport ngừng RAF và CSSmotion, unmount cleanup; form/keyboard/errors không bị scene chặn; desktop/mobile không overflow. Không gọi mô hình là dữ liệu hoạt động thực hoặc đã đoFPS.

Files: frontend/src/WorkforceVillage.tsx và workforce-village.css, pages/Auth.tsx thay component minh họa; docs/verification và STATUS. Không đổi backend/API/schema/auth.

Checks: typecheck/lint/frontendtests; browser desktop1280/mobile360, chuyển động/pause/reduced-motion/errorform/routeunmount; xem ảnh; build cuối sau edits. Ghi lỗi theo ERROR-PLAYBOOK trước sửa.

Kết quả: hoàn tất UI local, checks/evidence tại docs/verification/AUTH-WORKFORCE-VILLAGE-2026-10-13.md. Build cuối pass1779modules/5m22s. Chưa profiling FPS/memory, kiểm tra ẩn tab bằng hệ điều hành hoặc UAT điện thoại thật.

## Mở rộng tương tác theo yêu cầu 14/10/2026

Thêm quầy thu ngân có mái/terminal/hóa đơn/ngăn tiền, bảng phân ca; vật phẩm bảng ca, checklist, hồ sơ, phiếu giao nhận và khay đồ uống/món ăn. Chọn quầy bằng chuột/touch/keyboard hiển thị mô tả nhiệm vụ. Bốn bước nhận ca → chuẩn bị → phục vụ → bàn giao đổi vật phẩm và tuyến đi thực sự. Con lăn chỉ giữ scroll trong vùng map khi bật Khám phá, trả scroll ở hai đầu; Ctrl+wheel zoom trình duyệt không bị chặn. Có nút bước/arrow keys/Escape, reduced-motion vẫn đổi trạng thái tĩnh. Form độc lập; không POS/giao dịch/data thật. File đổi WorkforceVillage.tsx, workforce-model.ts, CSS và docs. Acceptance browser click6quầy, wheel tiến/lùi/boundary/opt-out, keyboard/mobile/reduced/pause, không overflow; typecheck/lint/tests/build cuối. ERR-026 cần chẩn đoán timing trước build vì lượt landing khác đã treo30phút.

14/10 tương tác hoàn tất local: typecheck/lint/12tests, browser click6quầy/wheel/keyboard/mobile/reduced/pause/offscreen/formfocus pass; build Vite config hiện hữu + timing exit0/1782modules/9m18s và dist acceptance pass. Evidence: docs/verification/AUTH-WORKFORCE-INTERACTION-2026-10-14.md. Không tuyên bố FPS/phoneUAT/production deploy.

## Laptop một màn hình — 14/10

Theo yêu cầu mới: login/register phải vừa một viewport laptop không cần cuộn trang. Acceptance tại1366x768/1280x720/1366x650: doc không overflow ngang/dọc, mọi input/submit/footer và toàn model/story trong viewport; kiểm tra chọn quầy/phase, error/MFA và keyboard; mobile vẫn đọc và thao tác được, không cố ép điện thoại/zoom cực lớn vào một màn hình. Chỉ CSS/component trình bày và docs, không auth logic. Theo dõi ERR-027, dùng skill project planning/product-ui-ux. Build cuối và dist acceptance sau sửa.

14/10 laptop: auth-viewport.css import riêng trong Auth.tsx; tất cả4field đăng ký bố cục2cột trên desktop. Matrix cuối8cases login/register1366x768/1280x720/1366x650/1024x600 novertical/horizontaloverflow và mọi control/footer/model/story trongbounds. Register error và login MFA tại600px, model keyboard/click, mobile360 đã kiểm chứng; ảnh/evidence docs/verification/AUTH-LAPTOP-2026-10-14.md. Build cuối vẫn đang chạy, chỉ gọi hoàn tất đóng gói sau exit0/distcheck.

Lượt laptop cuối: build exit0/1783modules/9m30s và dist CSS viewport2cột pass. UI local hoàn tất, chưa laptop vật lý/deploy. Evidence AUTH-LAPTOP-2026-10-14.md.

## Chỉnh mô hình theo phản hồi tiếp14/10

Ưu tiên yêu cầu mới: native page scroll được khi thông tin mở; default không mở thông tin. Dot riêng quy trình nhân viên mở bốn bước/controls; dot store chỉ mở mô tả tương ứng và đóng được. Bỏ quầy gà rán; kho/hồ sơ thành văn phòng nhỏ, điều phối là văn phòng trung tâm. Giữ6nhân vật/vật phẩm/pause/reduced/keyboard/wheel opt-in chỉ trong workflow. Acceptance desktop1366x768/1024x600/mobile360: default không panel, click đúng nội dung, native scroll khi mở/height thấp, formreachable, khôngoverflowx; checks/build cuối. Phạm vi SVG/CSS/model/docs, không API.

14/10 văn phòng/dot cuối: build1783modules/5m6s exit0, dist office/workflow/heightauto/no nhãn gà rán verified. Browser default đóngpanel, store chỉmôtả, employeeworkflow/wheel/mobile/reduced vànativepage scroll pass. Hoàn tất UIlocal; evidence AUTH-OFFICE-2026-10-14.md.

## Auth gọn/nhà kín/đường có đích —14/10

Yêu cầu mới: roads chỉ nối cửa các nhà; office kín có mái; bỏ nútplay/pause; form viewport-center độc lập scene dài; loại copy trang trí ở form chỉ login/register/forgot/activation liên quan. Login2bước: không hiệnOTP ban đầu, chỉ saubackendxác minh password và thông báo yêu cầuMFA; không cấp token/cookie trướcOTP. Ordinaryemployee mặc định passwordlogin hiện hữu, không dùngfrontend để bỏ MFA tài khoản đã chủ động bật. API typed header X-Auth-Step=mfa sauvalidpassword, không tiết lộ khiwrongpassword. Kiểm chứngPG wrongpass/noMFAchallenge/nosession,owner/adminOTP/replay; frontend mockchallenge/secondsubmit giữcredentials memory và reset khi đổiaccount;browser desktop/mobile centering/road/hiddeninitialOTP; buildcuối.

14/10 clean auth: contract thực dùng JSONcode MFA_REQUIRED/MFA_INVALID qua ApiError thay header đề xuất ban đầu. PG8tests+frontend12/typecheck/lint/Ruff+browserstepOTP/center/mobile pass. Buildcuối1783modules/5m27s exit0 và distacceptance pass. MFA đã bật giữ bảo vệ, ordinaryemployee passwordlogin; chưa thay policy enrollment/mandatoryMFA role. Evidence AUTH-CLEAN-MFA-2026-10-14.md.
