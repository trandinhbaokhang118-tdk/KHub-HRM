# Quy tắc landing page KHub và đối chiếu iPOS HRM

Ngày khảo sát: 14/11/2026. Nguồn: https://ipos.vn/phan-mem-quan-ly-nhan-su-ipos-hrm/
Đã đọc nội dung và xem trực tiếp hero, thẻ chấm công, vùng xếp lịch, khu vực khách hàng qua trình duyệt. FAQ, giá, giao việc, lương được kiểm tra bằng nội dung trang. Đây là nghiên cứu bố cục, không sao chép hình ảnh, thương hiệu hay nội dung quảng cáo.

## Phạm vi và nghiệm thu

Yêu cầu trực tiếp mới thay hướng landing chỉ nhận diện ở plan28: giới thiệu sản phẩm HRM cho F&B và giải thích đầy đủ chuỗi thao tác. Task nối plan22/T25–T30, chỉ thay lớp giới thiệu công khai; không tự coi module backend còn thiếu là đã triển khai. Người dùng gồm khách, chủ cơ sở và nhân viên tìm lối vào tài khoản. Giữ route `/quan-ly-nhan-su-khub`, đăng nhập/đăng ký theo mã mời và RBAC hiện có.

Files chính: `frontend/src/pages/Public.tsx` (điều hướng/landing), `frontend/src/landing-product.css` (bố cục riêng), tài liệu này, plan28 và STATUS. Không thay auth đang được chỉnh riêng, không migration/API mới.

## Nguyên tắc học từ trang tham khảo

| ID | Quy tắc áp dụng cho KHub | Cách nghiệm thu |
|---|---|---|
| L01 | Hero nói ngay phần mềm quản lý nhân sự F&B, lợi ích cụ thể và hành động tiếp theo | Một H1; có Đăng nhập và xem quy trình ngay đầu trang |
| L02 | Nền trắng/xám rất nhạt, một màu nhấn cam KHub, chữ tối, khoảng cách đều | Nội dung chính rộng tối đa 1200px, không dùng scene3D làm nền chữ |
| L03 | Điều hướng ngắn theo mục: tính năng, quy trình, hỏi đáp, đăng nhập | Anchor thật, header không che heading; menu mobile mở/đóng được, Escape trả focus |
| L04 | Chia nhóm nghiệp vụ, tiêu đề rõ và tối đa 3 ý chính mỗi nhóm | Có đội ngũ/cơ sở, lịch, công, việc, lương, nghỉ/đổi ca |
| L05 | Quy trình hiển thị liên tục theo thứ tự công việc của quán | Thiết lập → đăng ký rảnh → xếp/duyệt/công bố → thực hiện ca → duyệt công → chốt lương |
| L06 | Phân biệt phần giới thiệu và thao tác hệ thống | Preview ghi Minh họa quy trình, không giả nút chạy thật/số liệu khách hàng |
| L07 | CTA đúng khả năng sản phẩm | Đăng nhập, đăng ký bằng mã mời, kích hoạt chủ cơ sở; không hứa dùng thử/bảng giá/kênh tư vấn chưa có |
| L08 | FAQ trả lời câu hỏi thực tế | Vai trò, mã mời, nhiều cơ sở, ca qua đêm, công/lương, giới hạn tính năng |
| L09 | Mobile đọc một cột, không bắt cuộn ngang để tìm tính năng | Kiểm tra 360px, 768px và desktop; nút chính tối thiểu 44px; zoom không cắt nội dung |
| L10 | Tiếng Việt rõ, chữ thân bài khoảng 15–16px, focus bàn phím dễ thấy | Kiểm tra menu, FAQ native details và các liên kết bằng bàn phím |
| L11 | Không mượn bằng chứng của iPOS | Không logo khách hàng, giải thưởng, số liệu hay giá iPOS; không nói bảo mật/chống gian lận 100% |
| L12 | Nội dung bám chức năng và quyền thực tế của KHub | Phân biệt giờ phân công và công thực đã duyệt; ghi rõ lương cơ bản, thanh toán chỉ là sổ ghi nhận |

## Quy trình F&B và bằng chứng mã nguồn

| Bước | Chủ/quản lý | Nhân viên | Nguồn hiện có / giới hạn |
|---|---|---|---|
| 1. Thiết lập | Cơ sở, nhân viên, kỹ năng và quyền theo cơ sở | Nhận mã mời đúng cơ sở | Branches.tsx, Employees.tsx, ROLE-RULES.md; admin không mặc định đọc lương |
| 2. Chuẩn bị lịch | Tạo kỳ, nhu cầu nhân sự và ca | Đăng ký rảnh và nguyện vọng | Schedule.tsx, Employee.tsx; xử lý ca qua đêm |
| 3. Phân công | Gán thủ công hoặc tối ưu, kiểm tra rồi công bố | Xem lịch đã công bố, yêu cầu đổi/nghỉ | Schedule.tsx, Leave.tsx; AI không tự ghi lịch, solver không thay người phê duyệt |
| 4. Thực hiện ca | Giao checklist, kiểm tra kết quả | Hoàn tất checklist, gửi duyệt | Tasks.tsx; không quảng cáo ảnh minh chứng/FaceID khi chưa xác nhận |
| 5. Duyệt công | Đối chiếu, duyệt/từ chối yêu cầu điều chỉnh | Gửi yêu cầu điều chỉnh công, theo dõi trạng thái | Attendance.tsx; provider camera/vị trí/thiết bị chưa nghiệm thu production |
| 6. Chốt kỳ | Đơn giá có hiệu lực, tính nháp, kiểm tra và chốt, ghi tiền đã trả | Xem phiếu lương cá nhân | Payroll.tsx; lương cơ bản từ công đã duyệt, không tự chuyển khoản; policy nâng cao còn thiếu |
| Ngoại lệ | Duyệt nghỉ/đổi ca độc lập, xử lý sự cố | Giải trình và theo dõi yêu cầu | Leave.tsx, Employee.tsx, Incidents.tsx; sự cố không tự khấu trừ lương |

## Đối chiếu trước chỉnh sửa

| Tiêu chí | Hiện trạng đọc từ source | Đánh giá | Sửa |
|---|---|---|---|
| L01, L07 | Hero “Giữ nhịp quán”, CTA câu chuyện/about | Chưa đạt | Định vị HRM, CTA tài khoản và quy trình |
| L02, L09 | Hero3D, hành trình ngang, nhiều đoạn khẩu hiệu | Chưa đạt cho mục tiêu mới | Layout sáng, preview tĩnh, nội dung cuộn dọc |
| L03 | Nav khám phá/about/help/contact | Một phần | Thêm anchor tính năng/quy trình/FAQ |
| L04, L05 | Ba giá trị con người/bản sắc/niềm tin | Chưa đạt | Sáu nhóm chức năng và sáu bước vận hành |
| L06, L11 | Không giả số liệu; BrandPulse gọi aggregate công khai | Đạt nguyên tắc dữ liệu | Không cần số liệu aggregate trên landing mới |
| L08 | FAQ chỉ ở /help | Một phần | FAQ sản phẩm ngay landing, giữ /help |
| L10 | Có skip link/focus/menu Escape | Một phần | Giữ nền tảng, tăng độ rõ nội dung |
| L12 | /about nêu phạm vi thật nhưng landing thiếu | Một phần | Đặt giới hạn công/lương/provider sát tính năng |

## Sau chỉnh sửa

Đã triển khai cấu trúc L01–L12 trong source. Typecheck/lint cuối không báo lỗi; 3 suites / 12 tests hiện có pass khi dùng thư mục tạm trong workspace (ERR-032). Browser local bị chặn socket (ERR-031), vì vậy layout responsive và tương tác chưa nghiệm thu trực quan. Kết quả build và chi tiết ở `docs/verification/LANDING-PRODUCT-2026-11-14.md`. Không coi đối chiếu source là nghiệm thu browser hoặc hoàn thành nghiệp vụ. Các module chưa hoàn thiện vẫn theo STATUS; POS/order/kho/kế toán không thuộc đợt HRM này.

## Điều chỉnh trực tiếp 02/12/2026 — kể chuyện bằng hình và kéo ngang

Yêu cầu mới ưu tiên danh sách kéo qua lại, thay L09 chỉ đọc dọc đối với riêng hành trình. Giữ tính năng/FAQ cuộn dọc; hành trình có nút trước/sau, chọn bước, bàn phím Arrow/Home/End, touch native và kéo chuột, không chiếm wheel dọc. Ba chương: chiến lược nhân sự → sáu bước vận hành → nhóm công cụ. Hình SVG nguyên bản trong WorkforceStory.tsx minh họa từng nhóm, không phải ảnh khách hàng hoặc dữ liệu thật. Giữ public site-settings, auth và giới hạn công/lương. Evidence: docs/verification/landing-story-2026-12-02/results.json; 360/768/1440 pass. Thiết bị touch thật chưa nghiệm thu.

02/12/2026: hình SVG lịch sử được thay bằng6ảnh raster photorealistic tạo bởi built-in image_gen,12WebP responsive640/1280, prompt recipe tại frontend/public/media/workforce/prompts.json. Ghi nhãn ảnh AI, không coi người trong ảnh là khách hàng thực. Nội dung và tương tác rail giữ nguyên; evidence landing-photo-2026-12-02.
