# Không gian đăng nhập Ca Mộc

Thiết kế mới 07/10/2026 dùng nền xanh rừng đậm và kem, ánh sáng mềm, chữ lớn và điểm nhấn vàng ấm. Ly/đĩa được dựng bằng Three.js, GSAP điều phối chuyển động; SVG là fallback khi giảm chuyển động hoặc WebGL lỗi. Xem [Design DNA](PUBLIC-DESIGN-DNA.json) và [Spatial motion](SPATIAL-MOTION.md).

## Luồng và chuyển động

- `/login`, `/register`, `/forgot-password`, `/activate-owner` là bốn route độc lập, liên kết tài khoản dùng được bằng bàn phím. Password có hiện/ẩn và nhắc Caps Lock; lỗi/pending phản ánh request thật, chặn submit đồng thời. MFA là disclosure có label riêng.
- Đăng ký dùng mã mời quản lý: hồ sơ đã có, mã dùng một lần trong 7 ngày. Không tự đăng ký vai trò quản lý.
- Thành công chuyển về `/app`, hoặc `/availability` với branch/period QR đã xác thực định dạng. Khôi phục scope trước tải hồ sơ; backend vẫn kiểm tra quyền. Overlay trang trí 1,8 giây rót đầy cốc rồi thu nhỏ về vùng thương hiệu; không chặn tương tác hoặc trì hoãn dữ liệu.
- Owner chỉ kích hoạt bằng mã admin cấp; khôi phục mật khẩu dùng mã có hạn sau xác minh danh tính. Không tự cấp role, không giả thông báo email đã gửi.
- Trang nội bộ có chuyển cảnh opacity/translate 430ms. Loading dùng cốc rót đầy lặp và lời nhắc đang tải; không giả phần trăm tiến độ.
- `prefers-reduced-motion` tắt chuyển động và ẩn overlay; listener dọn timer khi đổi preference/logout/unmount.

## Responsive và trạng thái

Desktop hai cột; cửa sổ thấp nén khoảng cách để nút đăng nhập nằm trong màn hình. Mobile xếp hero trên form, input 16px và vùng bấm rõ; đăng ký dài dùng cuộn dọc. 360px ẩn đoạn giới thiệu phụ để tránh bị card che.

Nguồn: `frontend/src/pages/Auth.tsx`, `frontend/src/experience.tsx`, `frontend/src/auth-experience.css`, `frontend/src/SpatialCoffee.tsx`. Scene lazy load, giới hạn DPR, có pause và cleanup. Nút pause 44×44 đã đo tại viewport360/390/768/820; selector có scope tránh CSS lazy ghi đè min-height. Modifier `auth-portal--forgot` tránh trùng class của link quên mật khẩu.

Đã mở ảnh các trang trên browser thật, kiểm tra hover/focus không đổi geometry, password toggle, MFA bằng Enter, lỗi API và QR. Chưa đo FPS hoặc UAT thiết bị vật lý. Kết quả trong [biên bản UI](../verification/PUBLIC-UI-2026-10-07.md).
