# Nhận diện KHub

Tên sản phẩm là **KHub**. Biểu tượng chữ K dạng dải gấp màu san hô/champagne, chữ `Hub` góc cạnh màu than và app icon K trên nền san hô lấy theo [ảnh người dùng duyệt ngày 14/10/2026](KHUB-USER-REFERENCE-2026-10-14.png). Ảnh tham chiếu trước đó trong `KHUB-APPROVED-REFERENCE.png` cũng được giữ nguyên.

Web dùng [wordmark PNG](../../frontend/public/branding/khub-wordmark.png) trong [component chung](../../frontend/src/Brand.tsx) cho landing, auth, sidebar và footer. Biểu tượng độc lập là [app artwork](../../frontend/public/icons/khub-app.png); [script](../../scripts/render-brand-icons.mjs) tạo PNG 180/192/512 cho Apple, PWA và favicon. Bản SVG tự dựng trước đây chưa giống ảnh duyệt, được giữ trong [legacy](legacy/) để truy xuất lịch sử và không còn phân phối qua `frontend/public`.

Logo chữ tối dùng nền sáng; tại auth nền tối có tấm nền trắng ấm gọn để giữ tương phản. Không kéo giãn logo. Icon nghiệp vụ vẫn dùng biểu tượng đúng ngữ nghĩa; `#b63d1c` là màu nút chính, không dùng màu trang trí nhạt làm chữ nhỏ. Service worker `khub-offline-v4` chỉ cache trang offline và icon công khai, xóa cache công khai cũ của ứng dụng, không cache API/PII.

Toàn bộ nội dung hiển thị do ứng dụng kiểm soát dùng tên KHub. Tên cơ sở, tên người dùng và tài khoản đăng nhập là dữ liệu khách hàng, không được đổi chỉ bởi rebrand. Định danh nội bộ đang gắn database, JWT, cookie, Redis và tài liệu kiểm chứng lịch sử còn giữ để bảo toàn dữ liệu/phiên; chỉ đổi khi có migration tương thích và kiểm chứng riêng. Kết quả và giới hạn kiểm chứng xem [STATUS](../../plans/STATUS.md).
02/12 AdminConsole dùng lại BrandLogo approved thay k-blue tựdựng; accentprimarycam#b63d1c/hover#923015, controls kếthừa fontglobal cósystemfallback. Không thay artworknguồn; ảnhvàverifier trong admin-platform-2026-12-02/brand-results.json.
