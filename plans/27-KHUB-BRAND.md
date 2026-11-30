# KHub — thương hiệu đã chọn 13/10/2026

Theo yêu cầu trực tiếp, đổi thương hiệu Ca Mộc sang KHub và mẫu K ribbon cam san hô/champagne tại docs/branding/KHUB-APPROVED-REFERENCE.png. Dùng skill hoạch định và product-ui-ux. Acceptance: public/auth/sidebar/admin/title/install/offline/API display/export tên mới, logo trên header/sidebar/footer, favicon/PWAicons đúng kích thước; phối primary warm coral + charcoal/paper, contrast/focus/mobile tốt. Logo vector web theo hình dáng ribbon của mẫu, reference gốc giữ nguyên. Không áp dụng glossy toàn bộ controls gây khó đọc.

Không đổi tên cơ sở/người dùng/dữ liệu thật hoặc tài liệu đề tài nguồn. Giữ DB/Compose names, JWT issuer/audience, Redis prefix và session/storage/event keys camoc để không mất phiên/dữ liệu hoặc đổi ACL. Đổi MFA provisioning label chỉ cho đăng ký mới; seed/code/phiên hiện hữu không đổi. Không migration nghiệp vụ. Không tuyên bố production hoặc phoneUAT từ rebrand.

Checks: frontend typecheck/lint/tests, existingPWAsecurity tests (cache mới dọn cả cache public cũ), build cuối sau edits; browser public/auth desktop/mobile/sidebar nếu session demo available, keyboard/overflow/images. Backend chỉ title/label không đổi quyền, chạy checks phù hợp. Ghi STATUS/evidence và ERR-017/022 khi xảy ra lỗi công cụ.

Kết quả13/10: hoàn tất rebrand local, checks/build pass; [biên bản và ảnh](../docs/verification/KHUB-BRAND-2026-10-13.md). Thiết bị thật/deploy vẫn theo release gates.

Phản hồi 13/10: bản K trong header chưa giống dải gấp của ảnh duyệt. Acceptance bổ sung: thân K, nhánh chéo, nếp gấp champagne và bóng lớp đọc rõ ở header 48px; icon PWA và favicon dùng cùng ngôn ngữ; so sánh trực tiếp với ảnh duyệt trước khi đóng task.


Kết quả sửa fold: [logo header](../docs/verification/branding/khub-logo-header-after.png), [logo auth](../docs/verification/branding/khub-logo-auth-after.png), PWA icon512 đã xem; XML/PNG/hash source-dist và PWA5tests pass. JS/CSS không đổi, dist static cập nhật theo source.

## Bổ sung 14/10 — dùng logo trong ảnh người dùng

Ảnh mới là chuẩn duyệt cho cả chữ K dạng dải gấp, nét chữ `Hub` cách điệu và biểu tượng app. Bản SVG tự dựng và chữ Hub từ font hiện tại chưa đúng. Thay bằng asset tách từ mẫu người dùng trong component chung ở public/auth/sidebar/footer, đồng bộ favicon/PWA. Rà toàn bộ nội dung hiển thị còn tên Ca Mộc/camoc và đổi thành KHub. Kiểm tra ở desktop/mobile và build cuối. Các định danh backend gắn trực tiếp database, token, cookie, Redis và tài liệu kiểm chứng lịch sử cần giữ khả năng tương thích; nếu đổi phải có migration và xác nhận không làm mất dữ liệu/phiên.

Kết quả và giới hạn ngày14/10: [biên bản logo](../docs/verification/KHUB-LOGO-2026-10-14.md). Asset, PWA tests, typecheck/lint, browser desktop/mobile và build cuối đã kiểm chứng local; PWA thiết bị thật và production deploy chưa nghiệm thu.


## Mobile loading chữ K — 17/11/2026
Theo yêu cầu trực tiếp, fullscreen loading trên mobile dùng SVG dải lụa xoay/ghép thành K rồi zoom, viền sáng trang trí; desktop giữ hiện hữu. Không giữ loading sau khi dữ liệu sẵn sàng; reduced-motion tĩnh. [Evidence](../docs/verification/MOBILE-LOADING-2026-11-17.md).
