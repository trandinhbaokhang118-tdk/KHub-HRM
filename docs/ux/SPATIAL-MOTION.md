# Minh họa cà phê không gian

Component `frontend/src/SpatialCoffee.tsx` xuất `SpatialCoffee({ className?, tone?: "light" | "dark" })`. Cha cần cung cấp chiều cao; component có chiều cao tối thiểu 260 px. Đây là minh họa trang public/auth, không phải biểu tượng nghiệp vụ hay chứng cứ tính năng.

## Thiết kế

- Ly gốm màu kem, mặt cà phê nâu, đĩa gốm và ánh sáng ấm. Hình học dựng bằng Three.js Lathe/Torus/Cylinder; không tải texture, HDRI hoặc mô hình từ bên ngoài.
- GSAP/@gsap/react chạy intro 1,5 giây; chuyển động nhẹ và parallax chỉ cho con trỏ mouse. Không chặn nhập liệu hay buộc người dùng chờ animation.
- Nút tạm dừng/tiếp tục có accessible label, trạng thái aria-pressed và focus ring. Bề mặt canvas và hình SVG đều aria-hidden vì chỉ trang trí.
- Three.js dùng dynamic import tạo chunk riêng. Pixel ratio tối đa 1,5; không tạo đối tượng mới hoặc gọi React setState trong render loop.

## Fallback và tài nguyên

- Reduced motion hiển thị SVG tĩnh và không khởi tạo WebGL. Thay đổi tùy chọn hệ điều hành được theo dõi.
- SVG vẫn hiển thị trong lúc tải chunk, khi WebGL không khả dụng hoặc mất context.
- IntersectionObserver và document visibility dừng requestAnimationFrame/intro khi vùng minh họa không nhìn thấy. ResizeObserver cập nhật camera/renderer theo container.
- Unmount hoặc đổi reduced-motion hủy frame, observers, listeners, tween, geometries, materials, shadow map, renderer và canvas. Callback import kiểm tra trạng thái disposed trước khi tạo scene; hỗ trợ React StrictMode.

## Kiểm chứng

ESLint component đạt trong lượt triển khai. Typecheck component không có lỗi; lúc chạy tsc toàn frontend, phần App/Public của các agent khác còn đang tích hợp.

Tabbit browser thật ngày 07/10/2026: canvas `three.js r186` xuất hiện trên landing, ảnh desktop đã được mở xem; ly/đĩa hiển thị bên phải minh họa lịch. Pause/resume và aria-pressed đạt. Emulate reduced motion bỏ canvas và giữ SVG opacity 1; khôi phục preference tạo lại canvas. Fault injection bằng `WEBGL_lose_context` làm hiện fallback; reload khôi phục canvas. Lần wait đầu khi các file public còn đang tích hợp timeout; các kiểm tra kế tiếp đạt sau khi UI sẵn sàng.

Không có số liệu FPS hoặc kiểm thử điện thoại thật được tuyên bố ở đây. Kiểm chứng toàn trang và kích thước mobile được xử lý trong nghiệm thu UI chung.

## Skill áp dụng

- Genjutsu Three.js/R3F: hình học, giới hạn pixel ratio và disposal.
- Genjutsu GSAP, motion-principles và GSAP React: useGSAP/contextSafe, cleanup, reduced motion và nút pause.

Không dùng R3F hoặc postprocessing vì scene này chỉ có một đồ vật trang trí đơn giản.
