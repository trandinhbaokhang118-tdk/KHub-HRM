# Đối chiếu chính sách bảo mật KHub —05/12/2026

Phạm vi: thực hiện yêu cầu checkbox trên đăng nhập/đăng ký/gửi email, trang công khai và đối chiếu quy định nội bộ/pháp luật. Đây là rà soát theo source và nguồn chính thức, không phải chứng nhận doanh nghiệp đã tuân thủ mọi nghĩa vụ.

## Pháp luật Việt Nam

| Nguồn chính thức đã tra cứu | Áp dụng trong thay đổi |
|---|---|
| [Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15](https://chinhphu.vn/?docid=214590&pageid=27160), [bản ký](https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/91qh.signed.pdf), hiệu lực 01/01/2026 | Điều 4: quyền chủ thể; Điều 9: xác nhận chủ động, mục đích riêng, không coi im lặng là đồng ý. Checkbox không tích sẵn, link xem trước, không gộp marketing/sinh trắc. Xác nhận chính sách không thay mọi căn cứ xử lý lao động. |
| [Nghị định 356/2025/NĐ-CP](https://vanban.chinhphu.vn/?docid=216387&pageid=27160), [bản ký](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/01/356-nd.signed.pdf) | Căn cứ hướng dẫn đang áp dụng. Theo điều khoản thi hành, Nghị định 13/2023/NĐ-CP hết hiệu lực từ 01/01/2026; không dùng 13/2023 làm căn cứ hiện hành duy nhất. Nghĩa vụ đánh giá tác động, tổ chức bảo vệ dữ liệu và chuyển xuyên biên giới phải đối chiếu triển khai thật, chưa chứng nhận đã thực hiện. |
| [Thông tin Chính phủ về Điều 25](https://xaydungchinhsach.chinhphu.vn/doanh-nghiep-phai-xoa-du-lieu-ca-nhan-nguoi-lao-dong-khi-cham-dut-hop-dong-119250728094419409.htm) | Dữ liệu tuyển dụng/lao động có mục đích và yêu cầu lưu/xóa riêng. Không gọi thao tác archive nhân viên là xóa dữ liệu. Chưa tự đặt thời hạn chung cho mọi hồ sơ hoặc xóa dữ liệu đang vận hành. |
| [Luật Dữ liệu 60/2024/QH15](https://chinhphu.vn/?classid=1&docid=212488&pageid=27160&typegroupid=3.), hiệu lực 01/07/2025 | Khung quản trị dữ liệu liên quan; không suy quyền truy cập, sở hữu hay chia sẻ dữ liệu chỉ từ việc người dùng tích checkbox. |
| [Thông tin cơ quan nhà nước về Nghị định 91/2020/NĐ-CP](https://cspl.mic.gov.vn/Pages/TinTuc/tinchitiet.aspx?tintucid=138202) | Thư quảng cáo cần căn cứ nhận riêng; thao tác gửi OTP/lời mời không được giới thiệu là đồng ý quảng cáo. Không triển khai marketing trong task này. |

## Quy định và thực trạng KHub

Đã đối chiếu AGENTS.md, docs/architecture/ROLE-RULES.md, ADR-018 (quyền theo hành động), ADR-020 (sinh trắc riêng), ADR-030 (Google trực tiếp), docs/branding/KHUB.md và HUONG-DAN-CAC-BUOC-THU-CONG.md. Đây là quy tắc dự án/kỹ thuật; chưa tìm thấy quyết định ban hành nội quy bảo mật công ty có pháp nhân, người phê duyệt và hiệu lực.

Người dùng cho phép tự đề xuất tên giống doanh nghiệp thật. Tên đề xuất là **Công ty TNHH Công nghệ và Giải pháp KHub**, được ghi rõ là dự kiến/chưa xác minh đăng ký. Không tự gán mã số thuế, địa chỉ hoặc email không có bằng chứng tồn tại. Bản công khai nêu trạng thái này; không gọi tên dự kiến là pháp nhân đã được xác lập.

| Chủ đề | Bằng chứng/ràng buộc thực tế | Nội dung công khai |
|---|---|---|
| Quyền nhân sự | Backend actor/branch/object, ba role chính; chức vụ không tự cấp quyền | Không hứa mọi quản lý có quyền xem lương/giấy tờ mọi người |
| Mật khẩu/OTP | Argon2, phiên, OTP email và OAuth hiện hữu | Không yêu cầu gửi mật khẩu/OTP qua liên hệ; checkbox không thay MFA |
| Giấy tờ/khuôn mặt | Giấy tờ theo API riêng; sinh trắc có luồng consent riêng | Xác nhận tài khoản không cho phép xử lý sinh trắc mọi mục đích |
| Thư | SMTP cấu hình riêng; OTP, lời mời và outbox | Chặn trước thao tác gửi; người gửi email người khác phải có thẩm quyền, không coi đó là đồng ý của người nhận |
| AI/provider | Google, SePay, Gemini/Groq, AWS tùy cấu hình | Công bố khả năng tích hợp và yêu cầu xác định bên nhận/region thật; không hứa không chuyển ra nước ngoài hoặc luôn lưu tại Việt Nam |
| Lưu/xóa | Archive, audit, private-file TTL, backup khác nhau | Không đặt một thời hạn hư cấu cho tất cả; chưa có bảng retention toàn diện/phê duyệt |
| Yêu cầu quyền dữ liệu | Có quản lý cơ sở, Contact hiện chỉ sao chép bản nháp | Nêu đúng giới hạn, không nói đã nhận email/yêu cầu pháp lý khi chưa có kênh thật |

## Cách ghi nhận phiên bản

Migration0068 tạo privacy_acknowledgements chỉ có UUID, phiên bản, nhóm thao tác và thời điểm. Dependency dùng cùng DB session với endpoint; thông thường rollback khi thao tác thất bại. Các endpoint có commit chủ động để ghi số lần OTP sai có thể giữ biên nhận xác nhận cho lần thử đó; biên nhận không chứng minh thao tác đã thành công. Không lưu email, IP, mật khẩu, nội dung biểu mẫu trong bảng này, không coi đây là hồ sơ chứng minh danh tính/consent toàn bộ hệ thống. Không tự đặt lịch xóa biên nhận khi chưa có lịch lưu giữ được duyệt.

Header phiên bản được kiểm ở server. Client không tự tích checkbox từ localStorage. Các thao tác email mở xác nhận theo từng lần; hủy không gửi request. Đổi phiên tài khoản khi hộp xác nhận đang mở hủy thao tác cũ. Web mở chính sách trong tab mới; native dùng màn đọc bên trong ứng dụng để giữ biểu mẫu, không mở localhost ra trình duyệt ngoài.

Trước khi vận hành chính thức cần xác nhận pháp nhân/đầu mối liên hệ, nơi xử lý/bên nhận thật, lịch lưu giữ và cơ chế thực hiện quyền; thỏa thuận với cơ sở/provider, đánh giá tác động và các nghĩa vụ tương ứng. Trang/checklist không thay thế những việc đó. Không deploy hoặc gửi email thật trong kiểm chứng task này.
