# UI sạch và skeleton — 07/10/2026

Phạm vi: polish giao diện hiện có và trạng thái tải ở cấp element; không đổi nghiệp vụ/API/schema. Giữ loading cốc cho khởi tạo phiên/trang public lazy, dùng skeleton cho dữ liệu bảng/card/lịch/hồ sơ/QR/report; không tạo dữ liệu giả hoặc phần trăm giả. Không skeleton khi đã có dữ liệu và chỉ refetch nền.

Acceptance: mỗi vùng đang tải có cấu trúc gần nội dung thật, aria status và decorative shapes aria-hidden; không có control giả nhận focus. Shimmer một lớp transform/container, prefers-reduced-motion tắt, không dependency mới. Mobile360 không tràn; lỗi phải kết thúc skeleton và cho retry, solver lỗi không bị queued fallback che. Font/focus/touch/permissions giữ nguyên.

Files: ContentSkeleton.tsx + components.tsx shared Loading; page Loading call sites chọn variant/label; skeleton.css và styles.css chỉ polish shared surfaces. Checks: typecheck/lint/existing tests/build; browser trạng thái tải có trì hoãn request thật, ready/error/reduced-motion/mobile/desktop, kiểm tra skeleton biến mất. Evidence/STATUS ghi kết quả thực và giới hạn.
