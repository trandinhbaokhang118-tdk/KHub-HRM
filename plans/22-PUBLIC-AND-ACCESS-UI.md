# Trang công khai và truy cập tài khoản

Yêu cầu trực tiếp 07/10/2026: hoàn thiện landing, đăng nhập, đăng ký, quên mật khẩu, liên hệ và các trang hỗ trợ; dùng sub-agent, kỹ năng thiết kế và chuyển động. Lát cắt này thay giao diện và điều hướng, giữ API/RBAC hiện tại.

## Luồng và nghiệm thu

| Route | Nội dung | Điều kiện |
| --- | --- | --- |
| `/quan-ly-nhan-su-khub` | Landing (địa chỉ `/`, `/welcome` chuyển hướng và giữ query/hash) | Mở không cần đăng nhập, CTA dẫn đúng route |
| `/login` | Đăng nhập và MFA | Gọi API thật; báo lỗi; tới `/app` hoặc đúng QR |
| `/register` | Nhân viên đăng ký | Mã mời từ quản lý, xác nhận mật khẩu |
| `/activate-owner` | Kích hoạt chủ doanh nghiệp | Mã admin đã cấp; không tự cấp quyền owner |
| `/forgot-password` | Khôi phục mật khẩu | Mã đã được cấp sau xác minh; không giả gửi email |
| `/contact` | Liên hệ | Tạo/sao chép/tải bản nháp; dịch vụ tiếp nhận chưa cấu hình |
| `/about` | Giới thiệu | Đúng phạm vi HRM, không hứa POS hay chống gian lận tuyệt đối |
| `/help` | Hướng dẫn | Mã mời, kích hoạt, khôi phục, QR, quyền và công thực |
| `/app` | Tổng quan sau đăng nhập | Route nội bộ mới; đổi cơ sở vẫn trở về đây |

Ngữ cảnh QR branch/period UUID được giữ qua các trang tài khoản và phục hồi trước tải `/me`. Backend vẫn kiểm tra quyền cơ sở. Trang công khai không phải chờ refresh session; refresh giới hạn 15 giây.

## Thiết kế và phân công

- Sub-agent public_pages: Public.tsx, public-experience.css, tài liệu UX.
- Sub-agent auth_pages: Auth.tsx, auth-experience.css, kiểm tra độc lập tích hợp.
- Sub-agent spatial_motion: SpatialCoffee.tsx, spatial-coffee.css, tài liệu chuyển động.
- Root: route, API navigation, dependency, kiểm chứng browser và checkpoint.

Design DNA gồm tokens, phong cách và hiệu ứng tại `docs/ux/PUBLIC-DESIGN-DNA.json`. Xanh rừng/kem/vàng ấm, typography hỗ trợ tiếng Việt, focus nhẹ, hover không phóng đại input. Icon Lucide ánh xạ theo nghiệp vụ; lặp cho cùng hành động được phép, không dùng một icon cho mọi module.

Three.js tạo ly/đĩa bằng hình học; GSAP điều phối intro/parallax. Lazy chunk, giới hạn DPR, cleanup, pause, giảm chuyển động và SVG fallback. Không thêm Framer Motion/R3F vì không cần nhiều engine cho scene nhỏ.

## Kỹ năng và nguồn

Đã tải hướng dẫn Genjutsu từ [AThevon/genjutsu](https://github.com/AThevon/genjutsu), GSAP từ [greensock/gsap-skills](https://github.com/greensock/gsap-skills) vào skill local. Áp dụng các module Three.js, GSAP, motion-principles, design-audit cùng product-ui-ux/product-animation/design-dna. Không chạy toàn bộ pipeline Bunshin hay xem static audit là chứng nhận accessibility.

[NameThatUI](https://namethatui.com/) dùng để tham khảo tên và cách tổ chức các mẫu form, menu, FAQ, CTA, focus; không sao chép thương hiệu. Tài liệu chính thức: [Three.js](https://threejs.org/docs/), [GSAP context](https://gsap.com/docs/v3/GSAP/gsap.context()/).

## Giới hạn

Nghiệm thu local của trang công khai không thay thế UAT điện thoại thật, đo tải/FPS, email hỗ trợ, hosting/domain/HTTPS hoặc toàn bộ 14 nhóm HRM. Biên bản lệnh và ảnh tại `docs/verification/PUBLIC-UI-2026-10-07.md`.

## Bộ ngôn ngữ tài khoản — 17/11/2026

Theo yêu cầu chuyển đổi Anh/Việt: toàn bộ AuthPage (login/MFA/register/activate/forgot) dùng dictionary typed và locale lưu phía trình duyệt. Acceptance: giữ lựa chọn qua route/reload, không mất input/MFA khi đổi, dịch nhãn/lỗi/pending/success; browser evidence và giới hạn tại [AUTH-LANGUAGE](../docs/verification/AUTH-LANGUAGE-2026-11-17.md). Landing và module sau đăng nhập chưa được dịch trong lát cắt này.

18/11 đăng ký theo ảnh: bố cục một cột Email/password/confirm và mã mời bắt buộc, header quay lại, title24, Google chưa cấu hình, Việt/Anh. Email thay username trong UI đăng ký; payload login và backend hỗ trợ legacy username giữ nguyên. Kiểm chứng thực tại STATUS/evidence register-reference-2026-11-18.

## Đăng ký chủ cơ sở tự phục vụ — 18/11/2026

Người dùng xác nhận public signup không invitation là owner mới. `/register`→`/auth/register-owner` (email/password), role fixed owner + tenant riêng atomic. `/register-employee` giữ luồng mã mời/API cũ. Sau signup và đăng nhập lại nếu pending: `/branches`→khai báo cập nhật branch tạm→Wi-Fi/QR web hiện hữu theo plan30. ADR-015 thay phần giới hạn owner provisioning cũ; acceptance role injection/cross-tenant/duplicate race/origin/rate/setup version và desktop/mobile. Kết quả thực trong STATUS.

## Đăng ký owner xác thực email —03/12/2026
Yêu cầu trực tiếp thay luồng đăng ký chủ cơ sở: /register nhập email, mật khẩu, nhập lại; POST register-owner chỉ tạo phiên chờ, không tạo user/tenant/token. Mã 6 số qua SMTP, hiệu lực 5 phút, gửi lại sau 60 giây, tối đa 5 lượt gửi/5 lần nhập sai mỗi phiên giờ. Verify thành công mới provision owner và cơ sở onboarding. Giữ /register-employee qua invitation. Email dùng thương hiệu KHub; không trả mã hoặc mật khẩu qua API. Migration0062 lưu hash, hết phiên không xác thực được; SMTP chưa cấu hình trả503 trung thực. Bằng chứng tại docs/verification/owner-email-signup-2026-12-03.

## Google trực tiếp —03/12/2026
Theo yêu cầu user thay explicit-link: ADR030 verifiedemail đăng nhập existingowner/employee, nhận một invitation hợp lệ đúngrecipient hoặc tạoowner riêng nếuemail hoàn toànmới. BỏGoogleAccount tạiCàiđặt; giữMFA/disabled/issuerpermission vàkhôngauto-admin. Kiểmchứng ghiSTATUS; khôngcoiproviderfixture làGooglethật.

## Mật khẩu đăng ký —04/12/2026
Theo yêu cầu trực tiếp: đăng ký owner/employee tối thiểu8, tốiđa128, bắtbuộc chữ/số/kýtựđặcbiệt (space khôngtính ký tựđặcbiệt). Checklist4điều kiện và meter đỏ/cam/vàng/xanh cậpnhật khi nhập. Xanh chỉ đạt composition, không chứngnhận entropy/rò rỉ. Backend AccountRegister/OwnerRegister dùngvalidatorchung. Đăngnhập/passwordcũ, activation/reset/admin giữpolicyhiệnhữu. Khôngghi mật khẩu vào log/provider. KhôngschemaDBmigration.
05/12: đăng ký công khai chọn Tạo công ty mới hoặc Gia nhập công ty. Google email mới chưa có lời mời hợp lệ giữ phiên xác minh ngắn hạn và chỉ tạo chủ cơ sở khi chọn Tạo công ty mới; Gia nhập mở form mã mời. Tài khoản đã có hoặc lui từ email mời đi thẳng luồng tương ứng; quyền và tính hợp lệ lời mời do backend kiểm tra.

### Xử lý email đã đăng ký sau OTP — 06/12/2026

- Đăng ký chủ cơ sở gửi mã 6 số qua SMTP hiện có. Sau khi xác minh đúng mã, API trả 409 `OWNER_EMAIL_ALREADY_REGISTERED` nếu địa chỉ đã thuộc tài khoản. Phiên xác thực được tiêu thụ và xóa các giá trị hash tạm. Giao diện mở hộp thoại có Đăng nhập và Quên mật khẩu, chuyển email qua navigation state để điền sẵn. Quy trình mời nhân viên vẫn đi theo API riêng.

## Mũi tên nổi về đầu landing — 07/12/2026

Bỏ dòng ghi chú dự án trong footer công khai. Landing hiển thị mũi tên cố định ở góc dưới bên phải sau khi cuộn, có nhãn truy cập và khoảng đệm vùng an toàn màn hình. Nghiệm thu tại 390px và 1440px: mũi tên giữ vị trí giữa và cuối trang, bấm chuột hoặc Enter đưa focus và nội dung về đầu, footer không còn dòng ghi chú.
