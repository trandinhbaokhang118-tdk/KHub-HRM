# Landing storytelling KHub

## Điều chỉnh trực tiếp14/10/2026

**Chốt theo phản hồi mới:** số liệu tổng hợp thực của KHub: nhân viên active, ca published diễn ra hôm nay và giờ phân công trong ngày. Thay BrandPulse clock/số liệu ngành bằng GET /api/v1/public/metrics; refresh60giây, scope toàn hệ thống active không demo. Không dùng giờ phân công như công thực. [ADR-014](../docs/architecture/ADR-014-PUBLIC-AGGREGATES.md) ghi trường công khai, cấm filters và giới hạn bảo mật. Các giả định clock/ngành bên dưới là lịch sử đã thay thế.

Landing chỉ giới thiệu/tăng nhận diện: bỏ screenshot dashboard, dialog zoom, lịch demo và mô tả chi tiết workflow. Thay bằng câu chuyện con người F&B, ba giá trị đội ngũ/bản sắc/niềm tin, manifesto và CTA /about,/contact. Giữ đăng nhập ở nav cho người đã có tài khoản.

Chưa có API aggregate công khai được xác minh; không lấy counts từ dữ liệu tenant hoặc seed để làm thành tích. Hỏi nhóm số liệu mong muốn; trong khi chưa có phản hồi dùng giờ Việt Nam theo đồng hồ thiết bị, cập nhật mỗi giây, nhịp ngày và thanh thời gian0–24h. Đây là thời gian thực, không phải số khách hàng hoặc hoạt động thực tế tại quán. Không thêm API/DB/public permission.

Bổ sung bối cảnh ngành có nguồn primary iPOS/Nestlé, kỳ6tháng đầu2026: khoảng329.200cửa hàng, doanh thu ước432,7nghìn tỷ và tăng6,55%so cùng kỳ2025. Nhãn kỳ/công bố10/09/2026/link nguồn tại UI; các số là snapshot báo cáo, không realtime và không phải thành tích KHub.

Nghiệm thu mới: không render demo web app hoặc lịch minh họa; copy thương hiệu; clock Asia/Ho_Chi_Minh tick đúng, cleanup/ẩn tab; không live-announce mỗi giây; mobile360/desktop1440 không tràn; CTA/rail vẫn hoạt động; typecheck/lint/build. Evidence14/10 ghi riêng; nghiệm thu screenshot ở phần lịch sử dưới không còn là mục tiêu hiện tại.

Yêu cầu trực tiếp13/10/2026: landing kể chuyện chi tiết, sạch; cuộn ngang; tương tác 3D và chuyển động cho nội dung sản phẩm. Đây là lát cắt UI công khai nối plan22/27, không đổi API hay nghiệp vụ.

## Phạm vi và giả định

- Actor: khách chưa đăng nhập, owner/employee tìm lối vào tài khoản.
- Giữ thương hiệu KHub, câu chuyện một ngày F&B, CTA thật /login và /help.
- Dùng Three.js/GSAP đang có; ảnh tổng quan từ môi trường demo có nhãn dữ liệu mô phỏng.
- Không có video sản phẩm nguồn trong workspace; chưa tạo video hoặc tự nhận tư liệu khác là video sản phẩm.
- Không đổi cấu hình ngoài workspace, không deploy; server5173 đã chạy được tái sử dụng.

## Nghiệm thu

1. Hero thương hiệu rõ, scene3D theo chuột và có pause/fallback.
2. Ba chương06:30/12:00/22:00, cuộn ngang native qua wheel/trackpad, drag mouse, touch native; nút và keyboard Home/End/Arrow.
3. Cuộn dọc tiếp tục ở biên ngang, không bắt Ctrl+wheel zoom.
4. Phát/tạm dừng hành trình; tự ngừng khi ngoài viewport/tab ẩn; reduced motion không tự phát.
5. Ảnh giao diện demo theo chuột, mở lớn bằng dialog, Escape đóng/trả focus.
6. Không tràn document tại360/1440; ảnh/browser/canvas pixels có bằng chứng; typecheck/lint/build thực.

## Files

Public.tsx tích hợp hero/câu chuyện; StoryJourney.tsx và story-journey.css sở hữu hành trình/preview/motion; public/media chỉ thêm ảnh demo đã có; STATUS, playbook và biên bản kiểm chứng cập nhật.

Không gọi đây là nghiệm thu production/FPS/UAT thiết bị thật hay hoàn thành các module nghiệp vụ đang planned. Evidence: [storytelling](../docs/verification/STORYTELLING-2026-10-13.md).

## Điều chỉnh trực tiếp 14/11/2026 — landing sản phẩm HRM

Theo yêu cầu đọc/xem iPOS và chỉnh giao diện: landing chuyển từ câu chuyện thương hiệu sang giới thiệu quy trình HRM F&B. Quy tắc và đối chiếu trước/sau ở [KHUB-LANDING-RULES](../docs/ux/KHUB-LANDING-RULES.md). Hero sáng, preview tĩnh có nhãn minh họa, sáu nhóm chức năng, sáu bước vận hành, vai trò, FAQ và CTA tài khoản thật. Hướng chỉ nhận diện, scene3D và hành trình ngang phía trên là lịch sử, không còn acceptance cho landing mới. Giữ route đã chọn, auth/RBAC/API. Không quảng cáo provider chấm công chưa hoàn thiện hoặc ngân hàng tự chuyển tiền. Evidence theo STATUS.
