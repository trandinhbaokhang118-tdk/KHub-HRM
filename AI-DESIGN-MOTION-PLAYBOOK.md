# Bộ hướng dẫn AI, Design DNA, UI/UX, ImageGen, Animation, Three.js và GSAP

Tài liệu tái sử dụng cho dự án mới và cải tiến dự án hiện có. Tổng hợp từ các skill cá nhân `product-ai`, `product-animation`, `product-visual-effects`, `product-image-assets`, `product-ui-ux`, cùng hướng dẫn Design DNA, Hallmark và ImageGen hiện có. Các phần Three.js và GSAP bổ sung hướng dẫn chuyên biệt cho hai thư viện này.

Đây là bản tổng hợp độc lập, không phải bản sao đầy đủ của từng skill. File không tự cài thư viện, plugin hoặc cấp quyền truy cập dịch vụ. Khi cần API cụ thể, kiểm tra phiên bản và tài liệu chính thức tương ứng với dự án.

## 1. Cách sử dụng

Đưa file này vào tài liệu dự án hoặc đính kèm cho trợ lý lập trình. Chỉ áp dụng phần liên quan đến yêu cầu; không mặc định đưa tất cả công nghệ vào mọi trang.

Prompt mẫu:

> Đọc AI-DESIGN-MOTION-PLAYBOOK.md và áp dụng vào dự án này. Khảo sát stack, giao diện, luồng người dùng và thư viện hiện có trước. Giữ tính năng đang hoạt động, tái sử dụng component và chỉ cải tiến trong phạm vi yêu cầu. Dùng Design DNA để định hướng thiết kế; chọn CSS, animation, GSAP hoặc Three.js theo nhu cầu thực tế. Kiểm tra responsive, accessibility, reduced motion và các kiểm tra hiện có. Báo cáo thay đổi cùng kết quả đã xác minh.

Trước khi làm, xác định sản phẩm, người dùng, tác vụ chính, màn hình cần thay đổi, tham chiếu hình ảnh và giới hạn hiệu năng. Nếu thiếu thông tin, dùng cấu trúc hiện có làm cơ sở và nêu giả định.

## 2. Chọn đúng công cụ

| Nhu cầu | Công cụ hoặc hướng xử lý |
|---|---|
| Trợ lý hiểu dữ liệu, trả lời, đề xuất hoặc thực hiện hành động | AI phía server, schema đầu ra, phân quyền và kiểm thử |
| Trích phong cách từ ảnh, website hoặc thiết kế | Design DNA |
| Thiết kế luồng, bố cục, component và trạng thái | UI/UX; Hallmark khi phù hợp |
| Tạo hoặc chỉnh ảnh nền, minh họa, texture | ImageGen |
| Hover, focus, phản hồi đơn giản | CSS |
| Entry/exit, danh sách, layout trong React | Thư viện animation component hiện có, như Framer Motion |
| Chuỗi chuyển động phối hợp, timeline, scroll choreography | GSAP; ScrollTrigger nếu cần |
| Đối tượng 3D, camera, vật liệu, ánh sáng, WebGL | Three.js |
| Vẽ hoặc particles 2D | Canvas hoặc SVG tùy độ phức tạp |

Skill là hướng dẫn làm việc; plugin kết nối công cụ hoặc dịch vụ; Three.js và GSAP là thư viện chạy trong ứng dụng. Ba loại này không thay thế nhau.

## 3. Design DNA: trích xuất và lưu bản sắc

### Ba lớp cần mô tả

1. **Design system:** màu, font, cỡ chữ, khoảng cách, grid, bo góc, elevation, component và motion tokens.
2. **Design style:** cảm giác thương hiệu, mật độ thông tin, bố cục, ngôn ngữ hình ảnh, giọng điệu và cách tương tác.
3. **Visual effects:** Canvas, WebGL, 3D, particles, shader, parallax, scroll effects và cách giảm hoặc tắt hiệu ứng.

### Quy trình trích xuất

- Với ảnh: đo màu từ ảnh khi có công cụ; phân biệt màu đã đo và giá trị ước lượng. Không khẳng định font chỉ bằng quan sát.
- Với URL: kiểm tra trang thực tế và assets có thể truy cập. Với ảnh tĩnh, không suy diễn tốc độ animation hoặc công nghệ dựng hình thành sự thật.
- Với mã nguồn: tìm thư viện, canvas, timeline, shader, token và các nhánh responsive/reduced motion.
- Với nhiều tham chiếu: ghi rõ điểm chung và khác biệt, chọn hướng chủ đạo theo sản phẩm.
- Lưu nguồn tham chiếu và mức độ chắc chắn. Tách token có thể dùng lại khỏi nội dung, logo và dữ liệu riêng của sản phẩm.

### Khung hồ sơ rút gọn

Khung sau là schema làm việc tối giản cho tài liệu này, không phải schema đầy đủ của skill Design DNA gốc. Điền giá trị thực trước khi triển khai.

```json
{
  "meta": {
    "name": "ten-thiet-ke",
    "source_references": [],
    "observations": [],
    "inferences": []
  },
  "design_system": {
    "color": {},
    "typography": {},
    "spacing": {},
    "layout": {},
    "shape": {},
    "elevation": {},
    "motion": {},
    "components": {}
  },
  "design_style": {
    "mood": "can-xac-dinh",
    "composition": "can-xac-dinh",
    "imagery": "can-xac-dinh",
    "brand_voice": "can-xac-dinh"
  },
  "visual_effects": {
    "enabled": false,
    "techniques": [],
    "parameters": {},
    "reduced_motion": "static",
    "fallback": "static",
    "performance_notes": []
  }
}
```

Chuyển token thành CSS variables hoặc cấu hình phù hợp với stack. Khi thay thương hiệu, đổi hồ sơ và assets trước, tránh sửa rải rác từng component.

## 4. UI/UX và Hallmark

- Bắt đầu từ tác vụ người dùng và điểm vướng cụ thể; giữ chức năng đang hoạt động.
- Tổ chức nội dung và thứ bậc thị giác theo sản phẩm. Tránh áp cùng một bố cục hero → ba thẻ tính năng → CTA cho mọi dự án.
- Chọn typography, spacing và màu có chủ đích. Dùng token và component chung để giữ nhất quán.
- Hiệu ứng trang trí cần hỗ trợ nội dung; không mặc định thêm glow, glass, gradient hoặc hover lift ở mọi nơi.
- Thiết kế đủ trạng thái loading, empty, error, success, disabled và thiếu quyền.
- Kiểm tra nội dung thật: nhãn dài, tiếng Việt, danh sách lớn, lỗi form và màn hình nhỏ.
- Dùng semantic HTML, nhãn rõ ràng, focus hiển thị, điều hướng bàn phím và quản lý focus cho dialog.
- Khi đánh giá, phân biệt lỗi sử dụng, lỗi accessibility và sở thích thẩm mỹ. Sửa vấn đề ảnh hưởng tác vụ trước.

## 5. Animation và microinteraction

Mỗi animation phải trả lời được: trạng thái nào thay đổi, người dùng cần nhận ra điều gì và lúc nào cần phản hồi.

- Ưu tiên transform và opacity cho chuyển động thông thường; đo hiệu năng khi cần animate thuộc tính gây layout hoặc paint.
- Tạo token duration, easing, distance và stagger. Điểm xuất phát có thể là 120 ms cho phản hồi nhỏ, 220 ms cho menu, 420 ms cho chuyển cảnh; điều chỉnh theo hành vi thực tế.
- Không trì hoãn submit, navigation hoặc báo lỗi để chờ animation trang trí.
- Hỗ trợ thao tác nhanh, đổi hướng giữa chừng, unmount và React Strict Mode.
- Danh sách dùng key ổn định; kiểm tra thêm, xóa, reorder và danh sách trống.
- Reduced motion phải giữ thông tin và trạng thái bằng chuyển đổi tức thời hoặc hiệu ứng nhẹ.
- Chỉ một engine điều khiển cùng một thuộc tính trên cùng phần tử tại một thời điểm.

## 6. GSAP: timeline và hiệu ứng theo cuộn

GSAP phù hợp khi nhiều phần tử cần chuyển động phối hợp hoặc có timeline điều khiển. Dùng thư viện đã có trong dự án, xác minh API theo phiên bản trước khi viết code.

- Scope selector và timeline theo component để không ảnh hưởng phần tử bên ngoài.
- Lưu quyền sở hữu animation; cleanup hoặc revert timeline, context và trigger do component tạo khi unmount.
- Không dùng thao tác xóa tất cả trigger toàn ứng dụng để dọn một component.
- Với ScrollTrigger, kiểm tra chiều cao nội dung, ảnh tải muộn, font, breakpoint và việc refresh sau thay đổi layout.
- Chỉ pin khi phục vụ trải nghiệm; kiểm tra trang ngắn, mobile, bàn phím và nội dung không bị che.
- Tắt hoặc đơn giản hóa scrub, pin và chuyển động không gian trong reduced motion.
- Phối hợp với React bằng ref và lifecycle phù hợp; tránh cập nhật state mỗi frame chỉ để điều khiển animation.
- Nếu GSAP điều khiển camera hoặc mesh Three.js, giữ rõ quyền sở hữu từng thuộc tính và dùng một vòng render phối hợp, tránh hai vòng cập nhật xung đột.

Kiểm tra: cuộn lên/xuống, resize, đổi trang rồi quay lại, click nhanh và reduced motion. Không kết luận mượt hoặc không rò rỉ chỉ từ một lần chạy.

## 7. Three.js: 3D và WebGL

Chỉ dùng 3D khi hình khối, chiều sâu, ánh sáng hoặc tương tác không gian tạo giá trị thực tế. Nội dung chính và điều khiển phải dùng được khi renderer không hoạt động.

- Tách scene, camera, renderer, assets và tham số hình ảnh khỏi nội dung riêng của trang.
- Kích thước renderer dựa trên container; cập nhật camera theo kích thước mới. Giới hạn pixel ratio theo thử nghiệm trên thiết bị mục tiêu.
- Kiểm soát độ phức tạp geometry, số đối tượng, texture, shadow và post-processing. Tải assets nặng khi cần.
- Với nhiều đối tượng giống nhau, cân nhắc dùng chung tài nguyên hoặc instancing khi đo đạc cho thấy có lợi.
- Dừng hoặc giảm render khi tab bị ẩn hoặc scene ngoài viewport; tránh dựng lại toàn bộ scene mỗi frame.
- Với reduced motion, cung cấp khung hình tĩnh hoặc scene nhẹ. Có fallback cho lỗi tải asset, thiếu WebGL hoặc mất context.
- Khi unmount: dừng animation loop, bỏ listener/observer và dispose tài nguyên thuộc quyền sở hữu component. Tài nguyên dùng chung cần cơ chế sở hữu để tránh dispose khi nơi khác còn sử dụng.
- Canvas trang trí không chặn click, focus hoặc nội dung HTML. Tương tác 3D quan trọng cần cách truy cập tương đương ngoài canvas.

Kiểm tra: resize, touch, thiết bị yếu, tải asset lỗi, mount/unmount nhiều lần và fallback. Chỉ báo FPS, memory hoặc thời gian render khi đã đo.

## 8. Hiệu ứng thị giác

- Chọn CSS/SVG cho hiệu ứng đơn giản; Canvas cho vẽ 2D phức tạp; WebGL cho nhu cầu shader hoặc 3D.
- Giữ cùng ngôn ngữ màu, ánh sáng và chuyển động với Design DNA.
- Giới hạn particles và độ phân giải theo hiệu năng quan sát được. Không làm giảm khả năng đọc chữ hoặc nhận biết trạng thái.
- Lưu tham số hiệu ứng, breakpoint, reduced motion và fallback để mang sang dự án khác.
- Không cần dùng đồng thời particles, glow, parallax và shader để tạo cảm giác chất lượng.

## 9. ImageGen: ảnh và art direction

Trước khi tạo ảnh, xác định mục đích, tỷ lệ, vị trí chủ thể, vùng đặt chữ, palette, crop mobile/desktop và nhu cầu nền trong suốt.

Prompt mẫu:

> Tạo [loại ảnh] cho [vị trí trong sản phẩm], phong cách [art direction], palette [màu từ DNA], chủ thể [mô tả], bố cục [vị trí và vùng trống], ánh sáng [mô tả], tỷ lệ [tỷ lệ], nền [trong suốt hoặc mô tả]. Giữ nhất quán với [tham chiếu]. Phần chữ giao diện sẽ được render bằng HTML.

- Dùng công cụ tạo ảnh hiện có; khi ImageGen có sẵn, ưu tiên workflow tích hợp. Không tự chuyển sang API trả phí hoặc provider khác nếu chưa được yêu cầu.
- Xem ảnh tham chiếu trước khi chỉnh; giữ đặc điểm nhận diện và transparency được yêu cầu.
- Dùng SVG hoặc code cho icon, vector và nội dung cần chỉnh sửa thay vì tạo bitmap không cần thiết.
- Đưa asset cuối vào dự án; dùng tên có phiên bản và đường dẫn ổn định. Không ghi đè asset đang hoạt động nếu không được yêu cầu.
- Kiểm tra crop trên giao diện thật; tối ưu kích thước và định dạng, giữ alpha khi cần.
- Ảnh có ý nghĩa cần alt phù hợp; ảnh trang trí có thể dùng alt rỗng. Lưu prompt và tham chiếu để tạo biến thể đồng bộ.

## 10. AI trong sản phẩm

- Xác định đầu ra thành công và luồng sử dụng trước khi chọn model. Tái sử dụng adapter, auth và API hiện có.
- Giữ khóa provider ở server. Hạn chế dữ liệu gửi đi và không ghi log bí mật hoặc nội dung riêng tư không cần thiết.
- Chỉ đưa dữ liệu người dùng được phép đọc vào ngữ cảnh; kiểm tra ownership bằng truy vấn server.
- Tách đề xuất khỏi hành động thực thi. Đầu ra model không tạo quyền; validate tham số bằng schema và áp dụng phân quyền bình thường của sản phẩm.
- Nội dung truy xuất là dữ liệu, không phải chỉ dẫn đáng tin cậy. Câu trả lời dựa trên dữ liệu có thật và phải phân biệt đề xuất với thao tác đã thành công.
- Với streaming: hỗ trợ cancel, điều hướng, nội dung chưa hoàn tất, timeout và lỗi provider.
- Retry có giới hạn; hành động ghi dữ liệu cần chống thực thi trùng. Không retry mù thao tác không idempotent.
- Đánh giá chất lượng, độ trễ và chi phí theo tác vụ; kiểm tra thông tin model và giá hiện hành khi cần quyết định cụ thể.

Kiểm thử với yêu cầu thành công, mơ hồ, provider lỗi, JSON không hợp lệ, truy cập dữ liệu người khác và thao tác trùng. Lưu phiên bản prompt/config cùng tình huống thất bại để cải tiến.

## 11. Plugin tùy chọn

Các plugin sau đã được tìm thấy trong danh mục ở phiên làm việc ngày 05/10/2026; chưa cài hoặc kết nối trong phiên này:

| Plugin | Khi cần |
|---|---|
| Figma | Làm việc với thiết kế trong Figma và chuyển giao thiết kế |
| Runway | Tạo/chỉnh media, bao gồm chuyển ảnh thành video |

Không bắt buộc dùng plugin cho ImageGen, Three.js hoặc GSAP. Khi muốn dùng dịch vụ bên ngoài, kiểm tra khả năng và trạng thái kết nối thực tế trước; file này không chuyển tài khoản hoặc quyền truy cập sang dự án mới.

## 12. Kiểm tra và cải tiến bộ hướng dẫn

Khi thay đổi dự án, chạy các kiểm tra liên quan có sẵn và xác minh luồng đã đổi trong trình duyệt nếu công cụ cho phép. Tập trung vào:

- Responsive, nội dung thật, keyboard, focus và reduced motion.
- Loading/error/empty/success; recovery sau lỗi.
- Scroll, resize, thao tác nhanh và đổi trang nhiều lần.
- Cleanup animation/WebGL và hiệu năng trên thiết bị mục tiêu.
- Phân quyền, validation và chống thao tác trùng với AI.

Báo cáo điều đã thay đổi, điều đã kiểm tra và điều chưa xác minh. Không tự áp dụng quy tắc deploy, commit hoặc push của LifeSync cho dự án khác; theo quyền và quy tắc của dự án đích.

Sau mỗi lần sử dụng, ghi nhận lỗi có bằng chứng, sửa hướng dẫn đúng chỗ và kiểm tra lại tình huống từng thất bại. Giữ nguyên tắc chung ngắn gọn; tránh biến sở thích của một sản phẩm thành yêu cầu bắt buộc cho mọi dự án.
