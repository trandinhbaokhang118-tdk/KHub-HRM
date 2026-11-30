# Skeleton và trạng thái dữ liệu

Component dùng chung `ContentSkeleton.tsx` và `skeleton.css`; `Loading` trong components.tsx nhận variant/label. Mọi placeholder chỉ là hình khối aria-hidden, không là dữ liệu hoặc control giả. Wrapper có role=status, aria-live=polite, aria-busy=true; nhãn tiếng Việt theo vùng dữ liệu. Chưa kiểm chứng bằng screen reader thật.

| Variant | Vùng sử dụng |
|---|---|
| table | Nhân viên, hồ sơ, công, lương, đơn giá, audit |
| list | Thông báo, ca làm, đổi ca, loại nghỉ, công điều chỉnh, quản lý cơ sở, giao việc, lịch sử |
| cards | Cơ sở, doanh nghiệp, lịch cá nhân, số dư nghỉ |
| calendar | Lịch tuần, đăng ký thời gian |
| dashboard | Tổng quan và chờ tuần làm việc |
| profile | Fallback hồ sơ tài khoản |
| report | Thống kê giờ phân công, phương án OR-Tools đang xử lý |
| qr | Modal QR đăng ký lịch |

Skeleton xuất hiện khi query isLoading, giữ dữ liệu khi refetch nền. Lỗi dùng ErrorBox/retry, không giữ skeleton vô hạn. OR-Tools error được xét trước queued/running; trạng thái đang xử lý không giả phần trăm hay gợi ý đã tối ưu thành công.

Shimmer 1.8s chỉ một pseudo layer transform/container; prefers-reduced-motion không animate. Mobile card 1 cột, metrics 2 cột, bảng 2 cột placeholder, lịch 7 ngày cuộn nội bộ giống schedule board. CoffeeLoading full và welcome transition giữ cho khởi tạo phiên/public lazy load; form submit dùng spinner/disabled hiện có.

Polish: section text đọc rõ hơn, table header 11px, focus-within hàng bảng, lỗi dài không phá layout. Không đổi quyền, dữ liệu hoặc API. Plan 24 và docs/verification/SKELETON-UI-2026-10-07.md ghi checks.
