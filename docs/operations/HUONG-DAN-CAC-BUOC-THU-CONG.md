> **Cập nhật đổi tên KHub 19/11:** tên kỹ thuật mới là database `khub`, quản trị SQL `khub_owner`, runtime `khub_app`. Mật khẩu kết nối quản trị lấy từ `DB_PASSWORD` trong `.env` hiện tại; các giá trị từng gửi trong chat đã được thay. Khóa mã hóa MFA giữ nguyên. Bắt đầu tại mục 11 vì database hiện chưa được tạo. Kết quả nghiệm thu ở các mục trước là lịch sử trước khi xóa database.

# Các bước bắt buộc làm thủ công cho KHub

> Cập nhật mới nhất: đã xóa database dự án theo yêu cầu để bạn tự tạo lại. Bắt đầu tại **mục11**; các kết quả runtime/pgAdmin ở mục trước là trạng thái trước khi xóa. API/worker đang dừng, chưa có database mới.

Tài liệu duy nhất tổng hợp cấu hình và nghiệm thu người vận hành phải tự thực hiện. Được cập nhật cùng từng gate của plan35. Không gửi mật khẩu, client secret, private key, ảnh mặt thật hay dữ liệu nhân viên vào chat. Cấu hình trong `.env` local hoặc secret manager môi trường đích; `.env.example` chỉ có tên biến và giá trị minh họa.

## Theo dõi trạng thái

B01–B07 đã kiểm chứng local cho phần mã và các luồng đã triển khai. Các mục dịch vụ bên ngoài chưa chứng nhận đã chạy thật. Các mục dưới đây ghi tên biến, đường dẫn thao tác và lệnh theo mã thực tế. Xem trạng thái mã và kiểm thử trong `plans/STATUS.md`.

| Việc người dùng bắt buộc tự làm | Vì sao cần người dùng | Điều kiện xác nhận |
|---|---|---|
| Chọn thời gian lưu tệp/bằng chứng và thông báo cho nhân viên | Chính sách doanh nghiệp, có dữ liệu riêng tư | Chính sách đã được xác nhận; thử xóa/hết hạn và restore backup ở môi trường riêng |
| Cấp khóa/model AI của nhà cung cấp đã chọn | Tài khoản và ngân sách do bạn sở hữu | Luồng thật có nhãn online; lỗi phải hiện fallback |
| Tạo Google Cloud OAuth client và consent screen | Cần tài khoản Google của chủ dự án, domain/test users và secret | Google login thật cùng origin/callback, deny/replay/MFA/link đều đúng |
| Cấp chứng thư ký số và nhập khóa riêng an toàn | Agent không thể mua/cấp tư cách pháp lý hay giữ khóa thay chủ thể ký | Chữ ký PDF xác minh bằng công cụ độc lập; xác nhận tư cách người ký |
| Khai báo tọa độ/radius và thử vị trí tại từng cơ sở | Tọa độ thực, chất lượng GPS và quyền trên điện thoại | Trong/ngoài vùng, từ chối quyền và accuracy kém được xử lý đúng |
| Đăng ký passkey trên thiết bị và thử điện thoại thật | Cần tương tác xác thực thiết bị của chính nhân viên | Đăng ký/check-in/out/thu hồi/replay/thiết bị mới thực tế |
| Tạo AWS identity/credential và enrollment có consent nếu dùng camera/liveness | Cloud account/chi phí/dữ liệu sinh trắc thật | Provider thật + kiểm thử ảnh/video giả và trường hợp từ chối; không chỉ fixture |
| Xác nhận công thức/hệ số lương và căn cứ thuế/BH/khấu trừ | Chính sách và nghĩa vụ thực tế không được tự suy ra | Chủ cơ sở duyệt preview, đối soát tháng mẫu và giữ kỳ đã chốt |
| Mua hosting/domain, DNS/HTTPS và secret production | Cần tài khoản, quyền sở hữu và chi phí của người dùng | Domain thật/HTTPS/backup-restore/monitoring và workflow end-to-end |

## 1. Tệp riêng tư và thời gian lưu

Không bật public URL hoặc phục vụ thư mục lưu tệp bằng web server. Tệp được tải qua API có session và kiểm tra quyền đối tượng. Ảnh công việc chỉ tải lên bởi người nhận khi việc còn thực hiện; quản lý được quyền xem mới xem được. Tệp hợp đồng gắn một phiên bản; nhân viên chỉ xem phiên bản đã phát hành của mình. Người phát triển không tự upload ảnh người thật để nghiệm thu.

Trước vận hành: ghi chính sách thời gian lưu, ai được xóa và cách xử lý hồ sơ cần giữ theo yêu cầu doanh nghiệp. Thử bằng dữ liệu kiểm thử: ngườiA tải tệp, ngườiB ngoài scope phải bị từ chối; sau khi xóa hoặc quá hạn phải không tải được nội dung. Backup database chứa tệp riêng tư phải được mã hóa và giới hạn người truy cập; chỉ restore vào môi trường tách biệt để diễn tập.

### Thao tác cụ thể B01

1. Mở `.env` bằng trình soạn thảo local, thêm `PRIVATE_FILE_RETENTION_DAYS=90` hoặc số ngày chính sách doanh nghiệp đã duyệt (1–3650). Giá trị được chốt vào từng tệp lúc tải lên; đổi biến không kéo dài tệp cũ.
2. Nạp lại API và worker qua `scripts/run-local.ps1 -Reload` và `scripts/run-worker-local.ps1` trong hai tiến trình riêng. Không chạy thêm worker trùng nếu đã có worker quản lý; người vận hành cần dừng đúng worker cũ rồi mở lại. Không xóa database.
3. Nhân viên mở Công việc cá nhân → **Ảnh minh chứng công việc** → chọn JPEG/PNG ≤700000bytes → **Tải tệp riêng tư lên**. Hoàn thành công việc trước/sau ảnh theo quy trình của cơ sở; khi đã gửi duyệt không thêm ảnh nữa. Ảnh được chuyểnJPEG và bỏmetadata; tối đa10tệp đang lưu mỗi việc.
4. Chủ cơ sở mở Hợp đồng → nội dung phiên bản nháp → **Tệp đính kèm phiên bản** → chọnPDF/JPEG/PNG. Kiểm tra tệp rồi phát hành phiên bản. Nhân viên chỉ xem tệp của phiên bản đã phát hành của mình. Không thay/xóa thủ công tệp đã phát hành; tạo revision mới nếu đổi tài liệu.
5. Dùng **Tải tệp…** để kiểm tra tải riêng tư. Với ảnh việc còn thực hiện hoặc hợp đồng nháp, **Xóa tệp…** yêu cầu lý do; payload bị xóa, metadatahash/audit còn. Hết hạn thì API trả410 ngay; worker xóa payload theo lô tối đa100tệp mỗi60giây.
6. Cơ sở có hạn mức100MB. Khi gần đầy, xác nhận chính sách và xử lý tệp nháp/ảnh không cần theo quyền; không dùngSQL sửa lịch sử hoặc mở bucketpublic. Dữ liệu nằm trong PostgreSQL, backupdatabase bao gồm tệp; không cần muaS3 cho chức năng B01.

Kiểm tra tự động không dùng dữ liệu thật: `.venv/Scripts/python.exe -m pytest backend/tests/test_private_files.py -q` (testDB riêng) và `node scripts/verify-private-files.mjs` (API fixtures). Đã có10PG tests gồm regression task/contract và browser 1440/360, không chứng minh chính sách lưu của doanh nghiệp đã được phê duyệt.

## 2. Chứng thư và ký PDF

1. Liên hệ đơn vị cấp chứng thư của bạn để có chứng thư được phép ký tài liệu và khóa PKCS12 `.p12/.pfx` với mật khẩu riêng. Chỉ người được ủy quyền ký có quyền sử dụng khóa. USB token/HSM không xuấtPKCS12 cần tích hợp riêng với nhà cung cấp; không dùng khóa test làm chứng thư doanh nghiệp.
2. Kiểm tra `MFA_ENCRYPTION_KEY` trong secret môi trường: khóaFernet riêng được tạo bằng `.venv/Scripts/python.exe -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`. Lệnh in secret trên máy bạn; không chụp/gửi đầu ra. Nếu hệ thống đã có khóa mã hóa, **giữ khóa hiện tại**, không tạo đè vì sẽ không giải mã được MFA/chứng thư cũ. Local có thể dùng `.run/mfa.key` đã được thiết lập; production phải dùng secret manager. Backup khóa riêng tách khỏi backupdatabase và kiểm soát truy cập.
3. Đăng nhập chủ cơ sở → chọn đúng cơ sở → **Cài đặt → Chứng thư ký PDF của cơ sở → Cấu hình chứng thư PDF**. Chọn `.p12/.pfx` ≤600000bytes, nhập mật khẩu chứng thư, xác nhận quyền sử dụng, nhập mật khẩu tài khoảnKHub rồi lưu. Kiểm tra subject/fingerprint/ngày hết hạn trùng chứng thư của đơn vị cấp. Khóa được mã hóa trong DB, API đọc lại chỉ trả metadata.
4. Mở Hợp đồng → **Xem nội dung và phiên bản**. Kiểm tra **Tải PDF v…** hoặc **Tải DOCX v…** trước; phát hành nội bộ đúng phiên bản rồi bấm **Ký số PDF v…**, nhập lý do và mật khẩu xác nhận. Ký chỉ áp dụng phiên bản đang phát hành, chưa kết thúc. Nhấn lại không tạo chữ ký trùng. Muốn đổi nội dung phải tạo/phát hành revision mới.
5. Tải **PDF đã ký v…** và mở bằng công cụ xác minh PDF độc lập. Kiểm tra chữ ký mật mã hợp lệ, tài liệu không bị sửa và chain củaCA được tin cậy; so fingerprint với cấu hình. Test của dự án dùng chứng thư tự ký chỉ để kiểm chứng kỹ thuật, không chứng nhận tư cách pháp lý. Chữ ký hiện tại là của chủ thể chứng thư chủ cơ sở, không tự tạo chữ ký/đồng ý của nhân viên. Thời gian server không phải dấu thời gianTSA/LTV; nếu quy trình doanh nghiệp cần các bảo đảm đó, phải chọn dịch vụ/cơ chế tương ứng và nghiệm thu riêng.
6. Khi hết quyền sử dụng hoặc nghi lộ khóa: **Cài đặt → Ngừng dùng khóa ký** rồi xác nhận mật khẩu; cấu hình khóa bị xóa, PDF đã ký vẫn giữ bất biến. Đồng thời liên hệCA thu hồi chứng thư khi cần. Thay chứng thư bằngtệp mới và kiểm tra fingerprint, không sửa trực tiếp bảng đã ký.
7. PDF tiếng Việt cần fontUnicode. Local Windows dùngArial hệ thống; Dockerfile đã càiDejaVuSans. Nếu môi trường riêng không có font, đặt `PDF_FONT_PATH` tới tệpTTF có quyền sử dụng rồi nạp lại API. Thiếu font trả503, không xuất chữ lỗi hoặc giả thành công.

Đã kiểm chứng local:3PG tests xác minhUnicodePDF/DOCX, quyền riêng tư, PKCS12 mã hóa, chữ kýpyHanko được validator kiểm tra `intact/valid/trusted` với trustroot test; browser 1440/360 cấu hình→xuấtPDF/DOCX→ký→tải. ẢnhrenderPDF tiếng Việt tại docs/verification/remaining-hrm-2026-11-18/contract-preview.png. Chứng thư thật và tư cách ký phải được người vận hành xác nhận.

## 3. Bật đăng nhập Google thật

### Tạo OAuth client bằng tài khoản của bạn

1. Mở [Google Cloud Console](https://console.cloud.google.com/) và tạo/chọn project của bạn. Trong **Google Auth Platform**, mở **Branding** để khai báo tên ứng dụng, email hỗ trợ và thông tin liên hệ đúng người chịu trách nhiệm. Khi dùng domain thật, khai báo domain/homepage/privacy policy thuộc quyền sở hữu của bạn theo yêu cầu Google.
2. Trong **Audience**, chọn nhóm người dùng phù hợp. Khi còn ở chế độ testing, thêm các tài khoản Google sẽ thử vào danh sách test users; tránh dùng tài khoản nhân viên thật khi chưa thông báo chính sách. Không tự chuyển app sangpublic/production nếu chưa hoàn tất yêu cầu Google.
3. Mở **Clients → Create client → Web application**. Tạo client riêng cho local và production nếu muốn tách môi trường. **Authorized redirect URIs** local phải có chính xác `http://localhost:5173/api/v1/auth/google/callback`. Đừng đổi thành `127.0.0.1`, đừng bỏport hoặc dấu `/api/v1`; callback được dựng từ `APP_ORIGIN`. URIproduction là `https://TEN-MIEN-CUA-BAN/api/v1/auth/google/callback` với domain/HTTPS thực tế.
4. Không cần service account cho luồng đăng nhập này. Nếu console yêu cầu JavaScript origin, dùng đúng origin không cópath (`http://localhost:5173` local hoặc originHTTPSproduction). Luồng dự án trao đổi authorizationcode ởbackend, không đưa secret vào trình duyệt.
5. Sao chép ClientID/ClientSecret vào `.env` **trên máy bạn**, không vào chat hoặc biến`VITE_*`:

   ```dotenv
   GOOGLE_CLIENT_ID=gia-tri-client-id-tu-console
   GOOGLE_CLIENT_SECRET=gia-tri-client-secret-tu-console
   APP_ORIGIN=http://localhost:5173
   ```

   Production dùng secret manager; khôngcommit fileJSONcredential hoặc`.env`. Nạp lại API sau khi sửa. Không cần muaGoogleWorkspace chỉ để dùng OAuthclientweb.

### Liên kết và kiểm tra

1. Mở `http://localhost:5173/api/v1/auth/google/status`; phải thấy `configured:true` và `redirect_uri` đúng URI đã khai báo. Endpoint không trảsecret. `configured:true` chỉ chứng minh đã điền biến; phải đi hết luồng thật để chứng minhGoogle chấp nhận.
2. Đăng nhậpKHub bằng mật khẩu → **Cài đặt → Liên kết tài khoản Google → Liên kết Google**. Nhập mật khẩuKHub để xác nhận, chọn đúng tài khoản ở trangGoogle consent và đồng ý scope đăng nhập/email. Không cấp quyềnDrive/Calendar không liên quan.
3. Quay vềCài đặt phải thấy email Google đã liên kết. Hệ thống không liên kết ngầm chỉ vì email trùng và không tự tạoowner/admin. Người mới đăng kýKHub hoặc nhận mã mời trước, sau đó mới liên kếtGoogle.
4. Đăng xuấtKHub → **Tiếp tục với Google** → chọnGoogle đã liên kết. Nếu tài khoản cóMFA, nhập mãTOTP hoặc mãkhôi phục củaKHub; không được bỏ qua bước này. Kiểm tra vẫn đúngtài khoản/vai trò/cơ sở cũ.
5. ThửGoogle chưa liên kết: phải nhận thông báođăng nhập mật khẩu rồi liên kết, không cóaccount/role mới. Thửhủyconsent, quay lạicallbackcũ và trình duyệt không cócookie: không được đăng nhập. Bắt đầu lại nếu quá5phút.
6. Muốn đổiGoogle: Cài đặt→**Gỡ liên kết Google**, nhập mật khẩuKHub, rồi liên kết tài khoản mới. Gỡ liên kết không xóa tài khoảnKHub hoặcquyền nghiệp vụ. Khi nghi lộ tài khoản, đổi mật khẩu/thu hồi phiên theo quy trình bảo mật riêng.

### Xử lý lỗi cấu hình thường gặp

| Hiện tượng | Cần kiểm tra |
|---|---|
| `redirect_uri_mismatch` | URIconsole phải trùng `APP_ORIGIN`+`/api/v1/auth/google/callback`, kể cảscheme/host/port/path; nạp lạiAPI sau đổi `.env` |
| `access_denied` hoặc appởtesting | Testuser/Audience, người dùng đãhủyconsent, cấu hình app củaGoogle |
| NútGoogle chưa sẵn sàng | ThiếuID/secret, API chưa nạp `.env`, endpointstatus lỗi; không tự bỏ kiểm tra cấu hình |
| Quay về `google=failed` | ClientID/secret sai, code đã dùng/hết hạn, đồng hồserver lệch hoặcGoogle không xác minh đượctoken; xemrequest_id/log, không đưa code/token vào ticket công khai |
| `google=unlinked` | Đây làGoogle chưa liên kết rõ vớiKHub; đăng nhập mật khẩu và liên kết trongCài đặt |
| MFA không đúng/đãdùng | Dùng mãmới hoặc mãkhôi phục chưa dùng, kiểm trađồng hồ; không tắtMFA để vượt qua |

Đã kiểm chứng:9PG tests gồmOIDCtokenRSA/aud/issuer/expiry/emailverified, browserstate/cookie/nonce/replay, link/unlink, sessionrevoke, MFAone-use; UI1440/360. Các kiểm thửdùngtoken/consentfixture, chưa phảiGoogle Cloudclient thật. Bước cấu hình và consentGoogle cần chínhbạnthựchiện. FlowDB hết hạnđược dọn theo lô sau1ngày; không lưuaccess/refreshtokenGoogle hoặc ảnhhồ sơ.

## Nguồn chính thức dùng khi cấu hình

- Google OpenID Connect: https://developers.google.com/identity/openid-connect/openid-connect
- Google OAuth web client setup: https://developers.google.com/identity/oauth2/web/guides/get-google-api-clientid ; https://developers.google.com/identity/protocols/oauth2/web-server
- WebAuthn: https://www.w3.org/TR/webauthn-3/ ; thư viện https://duo-labs.github.io/py_webauthn/
- AWS Face Liveness: https://docs.aws.amazon.com/rekognition/latest/dg/face-liveness.html
- PDF ký số: https://docs.pyhanko.eu/en/latest/lib-guide/signing.html và https://docs.pyhanko.eu/en/latest/lib-guide/validation/general-api.html

Không dùng tài liệu này làm chứng nhận pháp lý về chữ ký, lương hay sinh trắc. Việc chưa cấu hình phải được hiển thị đúng trong ứng dụng.

## 4. Thiết lập người duyệt thực tế

1. Chủ cơ sở chọn đúng cơ sở → **Danh mục → Vai trò & phân quyền**. Tạo vai trò có hành động duyệt cần thiết và phạm vi bộ phận/toàn cơ sở; giao cho tài khoản người quản lý có thật. Chức vụ trong hồ sơ không cấp quyền duyệt.
2. Mở **Danh mục → Quy trình phê duyệt → Cấu hình [loại yêu cầu]**. Bật áp dụng, thêm 1–5 bước, đặt tên và chọn 1–10 người thay thế cho mỗi bước. Mỗi bước chỉ cần một người quyết định. Không dùng lại cùng người ở nhiều bước; người tham gia yêu cầu bị loại khỏi danh sách khi gửi. Nếu một bước không còn người độc lập đủ quyền, hệ thống chặn gửi để sửa cấu hình.
3. Nhập lý do rồi **Lưu phiên bản quy trình**. Cấu hình chỉ áp dụng yêu cầu gửi mới (công việc khi gửi kiểm tra, đổi ca khi người nhận đồng ý). Yêu cầu cũ giữ quy trình đã chụp; tắt cấu hình cũng không bỏ bước của yêu cầu đang chờ.
4. Đăng nhập từng người theo thứ tự → **Yêu cầu chờ duyệt** → kiểm tra hồ sơ → **Duyệt bước…** hoặc từ chối/trả lại. Chỉ bước cuối mới hoàn tất nghiệp vụ. Có thể bấm tiến trình trên từng trang để xem đang chờ ai và lịch sử. Công chưa duyệt cuối không được tính lương.
5. Nếu người duyệt nghỉ việc/mất quyền: chủ cơ sở mở **Theo dõi quy trình đã gửi → Đổi người duyệt còn lại**, chọn người độc lập còn quyền và nhập lý do. Bước đã qua được giữ nguyên; thao tác tăng phiên bản nên người mở form cũ phải tải lại. Chủ cơ sở không được tự bỏ qua bước đang giao người khác.
6. Phân công nhân sự và quyền là quyết định vận hành của bạn. Dự án không tự tạo tài khoản quản lý hoặc cấp quyền rộng để làm quy trình chạy được. Lương/hợp đồng vẫn có quy tắc chủ cơ sở riêng; cấu hình này áp dụng năm loại yêu cầu đã nêu.

## 5. Chốt thỏa thuận công thức lương

1. Bạn phải xác nhận đơn giá, công chuẩn, hệ số, phụ cấp và nguồn bảo hiểm/thuế theo hợp đồng/chính sách đang áp dụng. Ứng dụng không tự gán tỷ lệ pháp luật hoặc tự quyết định nghĩa vụ của doanh nghiệp.
2. **Lương → Bảng lương theo chi nhánh → Đơn giá và lập bảng lương → Đơn giá / lập kỳ**: chọn **Theo giờ thực** hoặc **Lương tháng theo công thực / công chuẩn**, nhập tiền VND, ngày hiệu lực và căn cứ. Mỗi nhân viên/ngày chỉ có một đơn giá; đã lưu không sửa. Lương tháng cần công chuẩn có hiệu lực cho từng ngày được tính.
3. **Cấu hình tính lương → Số công chuẩn**: nhập ngày chuẩn/tháng và giờ chuẩn/ngày theo thỏa thuận. Công thức lương tháng = giây công thực đã duyệt × lương tháng / (ngày chuẩn × giờ chuẩn × 3600). Không lấy giờ phân công làm giờ công và không tự coi tháng đầy đủ khi chưa đủ công. Có thể phát sinh trên mức tháng khi công thực vượt chuẩn; phải đối chiếu thỏa thuận trước khi chốt.
4. **Hệ số lương**: nhập hệ số và căn cứ, đánh dấu **Áp dụng trong công thức lương** nếu thực sự muốn áp. Hệ số được xét theo từng ngày hiệu lực. Cấu hình cũ không bật vẫn chỉ tham chiếu. Không dùng hệ số chung này để giả định đã tính đúng mọi tình huống OT/ngày lễ.
5. **Tiền công đoàn** hiện quản lý chi phí công đoàn **doanh nghiệp** theo tháng, hiệu lực đầu tháng, chỉ áp cho danh sách nhân viên đã chọn khi đánh dấu rõ và có công thực được duyệt. Khoản này được tách khỏi tiền trả nhân viên, không tự thu đoàn phí hay trừ lương. Cần đối chiếu người thuộc diện và số tiền trước vận hành; không dùng ô này để khấu trừ nhân viên.
6. Trong màn đơn giá, chọn tháng → **Xem trước bảng lương**. Kiểm tra từng ngày/giờ/tiền, công thức và chi phí doanh nghiệp. Bấm **Xác nhận ghi bản nháp** khi đúng. Nếu nguồn thay đổi, hệ thống trả xung đột: xem trước lại rồi xác nhận; không gửi lại số tổng cũ.
7. Kiểm tra bản nháp và chứng từ, xử lý hết công/phiếu đang chờ. Chỉ chốt tháng đã kết thúc. Bản đã chốt giữ snapshot đơn giá/cấu hình, không ghi đè hoặc thêm công vào kỳ đó. Khoản tiền được làm tròn HALF_UP từng người/ngày, VND nguyên.
8. **Báo cáo → Cơ cấu lương/Quỹ lương** đối chiếu tiền nhân viên và chi phí doanh nghiệp. **Ghi nhận đã trả** là lưu chứng từ thanh toán thực tế do bạn nhập, không gọi ngân hàng chuyển tiền. Cần thực hiện chuyển tiền/đối chiếu ngân hàng bên ngoài rồi mới ghi chứng từ, tránh ghi đã trả trước khi tiền thực sự được trả.

## 6. Chấm công passkey, vị trí và camera thật

### A. Chuẩn bị vị trí và thiết bị

1. Chủ cơ sở kiểm tra tọa độ thật tại nơi chấm công (bản đồ và đo tại chỗ), bán kính và độ chính xác GPS chấp nhận. Trong **Cài đặt → Cấu hình chấm công thiết bị → Cấu hình chấm công**, nhập vĩ độ/kinh độ, bán kính20–2000m, accuracy1–200m (nhỏ hơn bán kính), vào sớm0–180phút, phiên tối đa1–24giờ. Không dùng tọa độ ví dụ10/106 của kiểm thử cho cơ sở thật.
2. Viết thông báo xử lý dữ liệu dễ hiểu: mục đích, vị trí, camera nếu có, nhà cung cấp/region xử lý, người có quyền đối chiếu, thời gian lưu, cách thu hồi/xóa và liên hệ xử lý ngoại lệ. Xác nhận chính sách/consent với người chịu trách nhiệm của doanh nghiệp trước khi bật camera. Không gửi mẫu mặt thật vào chat hoặc công cụ AI gợi ý lịch.
3. Nhập mật khẩu chủ cơ sở và lý do rồi lưu. Thiết lập này theo cơ sở và có phiên bản. Nếu chưa bật, trang vẫn cho gửi công ngoại lệ; không báo đã có check-in xác minh.
4. Nhân viên đăng nhập bằng tài khoản của mình trên điện thoại/trình duyệt hỗ trợ → **Bảng chấm công → Đăng ký passkey chấm công**. Nhập tên dễ nhận biết và mật khẩuKHub, làm theo hộp thoại của thiết bị. Cho phép xác minh người dùng bằng PIN/vân tay/mặt theo thiết bị. Tối đa5khóa đang dùng/cơ sở. Passkey có thể đồng bộ qua tài khoản thiết bị; không gọi đây là ràng buộc tuyệt đối với một phần cứng hoặc luôn dùng FaceID.
5. Production bắt buộc có HTTPS và domain ổn định trùng `APP_ORIGIN`; RP ID là hostname đó. Local dùng `http://localhost:5173` trên chính máy phát triển. `http://IP-LAN:5173` trên điện thoại không phải môi trường passkey/camera production; cần HTTPS/domain thật khi thử điện thoại. Đổi domain/RP có thể cần đăng ký passkey mới; không sửa credential trong SQL.
6. Cho phép vị trí chính xác khi bấm vào/ra. Trình duyệt lấy vị trí mới, không dùng cache; backend chỉ nhận mẫu tuổi≤60giây, accuracy hợp lệ và khoảng cách+accuracy trong bán kính. GPS client có thể giả; SSID/IP/checkbox không chứng minh hiện diện. Nếu bị từ chối, bật quyền/đợi định vị lại hoặc gửi ngoại lệ, không nới bán kính tùy tiện để làm nút thành công.

### B. Cấu hình AWS Face Liveness + CompareFaces (chỉ khi sử dụng camera)

1. Dùng tài khoản AWS của bạn, xem điều khoản xử lý dữ liệu, chi phí/quota và đặt cảnh báo ngân sách trước thử. Agent không tạo tài nguyên trả phí hay mua dịch vụ. Chọn region có Face Liveness; ví dụTokyo `ap-northeast-1`. Singapore `ap-southeast-1` có Rekognition thông thường nhưng không có streaming Face Liveness theo danh sách đã đối chiếu19/11/2026. Kiểm tra lại [AWS endpoints](https://docs.aws.amazon.com/general/latest/gr/rekognition.html) khi triển khai.
2. Tạo principal/role riêng cho backend (ưu tiên IAM role của workload). Gắn policy mẫu `infra/attendance-backend-policy.json`, thay `YOUR_ACCOUNT_ID` bằng account của bạn. Backend cần CreateFaceLivenessSession/GetFaceLivenessSessionResults/CompareFaces và AssumeRole đúng ARN role streaming. Các quyền Rekognition này dùng `Resource:"*"` theo API; không cấp toàn quyềnAWS.
3. Tạo role **KHubFaceStream**, gắn `infra/attendance-stream-policy.json`. Trust policy theo `infra/attendance-stream-trust.json`: thay accountID và `YOUR_BACKEND_ROLE` bằng role backend thật, không để `Principal:"*"`. Role này chỉ có StartFaceLivenessSession, không có Create/Get/Compare/S3/IAM. Backend AssumeRole với session policy cùng phạm vi và credential tạm900giây. Credential tạm chỉ truyền trong bộ nhớ trình duyệt phục vụ ký stream, không lưu localStorage/log. IAM không biến khóa này thành chứng cứ vật lý; server vẫn đọc kết quả của session đã gắn nonce.
4. Trong `.env` backend/secret manager đặt:

   ```dotenv
   ATTENDANCE_AWS_REGION=ap-northeast-1
   ATTENDANCE_STREAM_ROLE_ARN=arn:aws:iam::SO-ACCOUNT-CUA-BAN:role/KHubFaceStream
   ATTENDANCE_LIVENESS_MIN=90
   ATTENDANCE_FACE_MATCH_MIN=95
   ATTENDANCE_FACE_RETENTION_DAYS=90
   ```

   Đây là ngưỡng kỹ thuật khởi đầu, không phải mức đã đo độ chính xác tại cơ sở bạn. Cần thử sai/đúng và chọn ngưỡng phù hợp. SDK dùng chuỗi credentialAWS phía backend; production ưu tiên role workload, local có thể dùng profileAWS riêng. Không đặt accesskey dài hạn vào frontend, `VITE_*`, Git hoặc chat. Container dùng role/secretmount theo hạ tầng; không copy credential vào image. Không cầnCognito vì ứng dụng dùng custom credential provider STS. Chưa có quyền/credential sẽ trả503, không coi cấu hình biến là UATpass.
5. Nạp lại API và worker sau thay môi trường. Frontend có sẵn AmplifyFaceLivenessDetectorCore tải khi mở camera; backend dùng boto3 thật, không chấp nhận client gửi `verified:true`. CSPnginx đã cho AWSCDN mô hình/WASM và WSS của8region hỗ trợ tại thời điểm thực hiện; cho phép camera/vị trí của chính origin, tắt microphone. Không bỏCSP toàn bộ để né lỗi. Proxy/thiết bị phải ra được AWSCDN/WSS tương ứng. SDK hiện có cảnh báo peer xstate3 vớiReact19 dù typecheck/build có thểpass; phải nghiệm thu camera vật lý thực tế trước vận hành, không lấy fixture làm chứng nhận tương thích mọi thiết bị.
6. Chủ cơ sở bật **Bắt buộc camera liveness và khớp mẫu đã đối chiếu** chỉ sau khi cấu hình/UAT sẵn sàng. Nhân viên đọc thông báo, đánh dấu đồng ý cho lượt hiện tại → **Đăng ký mẫu qua camera liveness** → nhập mật khẩu → cho phép camera → làm theo hướng dẫn. Chỉ ảnh tham chiếu từ sessionAWS thành công được lưu mã hóa, mặc định90ngày (1–365); không có nút uploadselfie để giả đã qua liveness.
7. Chủ cơ sở → Cài đặt → **Đối chiếu mẫu khuôn mặt → Đối chiếu mẫu của [người]**. Đối chiếu trực tiếp đúng nhân viên với căn cứ danh tính đã được phép sử dụng; kiểm tra ảnh rồi xác nhận, nhập căn cứ và mật khẩu để kích hoạt. Nhân viên không tự duyệt mẫu. Chưa kích hoạt/đã hết hạn/thu hồi thì không dùng xác minh chấm công.
8. Nhân viên có quyền **Thu hồi và xóa mẫu khuôn mặt**, xác nhận mật khẩu/lý do; ciphertext được xóa, metadata/audit còn. Chủ cơ sở cũng có thể thu hồi mẫu đã kích hoạt. Worker xóa payload mẫu hết hạn theo lô100mỗi60giây, không xóa chứng cứ vào/ra. BackupDB có ciphertext cũ: chính sách backup/xóa và quyền giữ khóa mã hóa phải được bạn kiểm soát. Không có cơ chế tự xóa mọi backup bên ngoài. Nhà cung cấp có chính sách xử lý/retention riêng, cần xem [AWS FAQ/opt-out](https://docs.aws.amazon.com/rekognition/latest/dg/face-liveness-faq.html) trước thu thập thật.

### C. Đi hết một ca và xử lý ngoại lệ

1. Công bố lịch hợp lệ cho nhân viên trước. Trang tự hiện ca đang diễn ra/sắp bắt đầu≤3giờ; backend chỉ nhận check-in trong cửa sổ vào sớm đã cấu hình đến trước kết thúc ca. Không tự nhận lịch nháp hoặc ca người khác.
2. Nhân viên bấm **Xác minh và vào ca** → passkey → camera nếu bắt buộc → lấy vị trí mới → server ghi thời điểm vào. Nếu camera/GPS/quyền thất bại, chưa có phiên vào hợp lệ. Không dùng giờ điện thoại tự nhập để bù.
3. Khi ra, nhập đủ hai mốc nghỉ không hưởng lương nếu có (đây là khai báo cần quản lý đối chiếu) → **Xác minh và ra ca** → xác minh tương tự. Server ghi giờ ra và tạo yêu cầu công chờ duyệt, trừ nghỉ khai báo sau khi validate nằm trong phiên. Chưa tự tính lương. Mở lịch sử phiên và yêu cầu bên dưới để kiểm tra nguồn.
4. Người duyệt độc lập mở công chờ duyệt, đối chiếu bằng chứng/thời gian/nghỉ, duyệt đúng từng bước nếu cấu hình. Chỉ cuối quy trình mới sinh ApprovedWork. Không tự duyệt công của mình. Có xung đột công/kỳ đã chốt, hệ thống chặn; cần đối soát ngoại lệ, không sửa sự kiện gốc.
5. Quên ra/mất máy/phiên quá hạn: **Kết thúc ngoại lệ phiên mở**, nhập lý do. Thao tác chỉ đóng phiên treo dưới nhãn ngoại lệ, không giả checkout hoặc tạo công. Gửi **Đề nghị bổ sung công** với giờ thực/break/lý do để người khác xét. Chủ cơ sở/quản lý có attendance.review đúng scope cũng có thể đóng phiên treo; không tự xác nhận sự kiện đã xảy ra.
6. Mất thiết bị: nhân viên thu hồi passkey cũ bằng mật khẩu, hoặc chủ cơ sở → **Cài đặt → Thu hồi passkey khi mất thiết bị → Thu hồi passkey của [người]**. Đối chiếu danh tính trước hỗ trợ. Khóa bị thu hồi không xác minh được nonce đang mở; đăng ký khóa mới sau khi đã được xác minh. Nếu mất mật khẩu/MFA, dùng quy trình khôi phục tài khoản có kiểm soát hiện có, không đưa khóa bí mật cho người quản lý.
7. **Báo cáo → Chấm công trùng thiết bị** hiện thống kê dấu vân khóa công khai và sự kiện. Một khóa không chuyển qua tài khoản khác; khóa có thể đồng bộ nên báo cáo không kết luận cùng phần cứng hay không gian lận. Không có sự kiện tháng đó phải báo thiếu nguồn, không tự báo hệ thống không có bất thường.

### D. Checklist nghiệm thu vật lý trước vận hành

Thử trên điện thoại thật với tài khoản được phép: cấp/từ chối vị trí, camera, passkey; hủy hộp thoại; mạng mất giữa lượt; gửi lạinonce; vào hai tab đồng thời; sai ca/cơ sở; GPSngoài phạm vi/accuracycao; ra qua đêm; nhập nghỉ; quên ra; thu hồi thiết bị/mẫu; mẫu chưa duyệt/hết hạn; người khác/ảnh/video theo bộ thử được đồng ý. Ghi kết quả thật và falseaccept/falsereject, không dùng tên/ảnh thật trong repo. Kiểm tra ra ca chỉ tạo pending, quản lý độc lập mới có công và lương. Local đã kiểm thử chữ kýWebAuthn thật bằng authenticator mô phỏng +PG, UI vớiCDPvirtualauthenticator/GPS và providerstub; **chưa thay thế nghiệm thu điện thoại/AWS thật**.

## 7. Mở database trong pgAdmin và chạy ứng dụng

### Kết nối pgAdmin chỉ đọc

1. Mở pgAdmin. Nếu đã có server **KHub - Database chi doc**, mở **Databases → khub → Schemas → public → Tables** và bấm **Refresh**. Nếu chưa có, chọn **Tools → Import/Export Servers → Import**, chọn `D:\KLTN\docs\database\khub-servers.json`, chọn group KHub rồi hoàn tất. Không tạo database trống đè `khub`.
2. Kết nối đã chuẩn bị: host `127.0.0.1`, port `55432`, database `khub`, username `khub_pgadmin_readonly`, SSL mode `prefer`, timezone `Asia/Ho_Chi_Minh`. File import tham chiếu passfile riêng `D:\KLTN\.run\pgadmin-readonly.pgpass` đã giới hạn quyền đọc. Không mở, chụp hoặc gửi nội dung file này. Master password của pgAdmin do bạn đặt, khác với mật khẩu database. Nếu bị hỏi mật khẩu server dù đã import, kiểm tra **Connection Parameters → passfile** và đường dẫn trên máy này trước.
3. Mở **Query Tool**, chạy các câu chỉ đọc sau:

   ```sql
   SELECT current_user, current_database(), current_setting('transaction_read_only');
   SELECT version_num FROM public.alembic_version;
   SELECT has_schema_privilege(current_user,'public','CREATE') AS can_create,
          has_table_privilege(current_user,'public.employees','INSERT,UPDATE,DELETE') AS can_write,
          has_table_privilege(current_user,'public.users','SELECT') AS can_read_auth;
   SELECT table_name FROM information_schema.tables
   WHERE table_schema='public' ORDER BY table_name;
   ```

   Kết quả mong đợi: role chỉ đọc, database `khub`, `transaction_read_only=on`, migration `0034`; ba quyền đều `false`. Các bảng khóa, phiên đăng nhập, Google, mẫu mặt, credential và nội dung tệp riêng tư không cấp SELECT cho role này. Xem sơ đồ schema để học cấu trúc thay vì mở dữ liệu bí mật. Role kỹ thuật local này không thay thế employee/owner/admin trong ứng dụng.
4. Schema không có hàng dữ liệu ở `docs/database/schema.sql`, danh sách khóa ngoại ở `foreign-keys.json`, sơ đồ phân quyền ở `relationships.mmd` và các module mới ở `hrm-relationships.mmd` (cùng thư mục). Đã kiểm tra 85 bảng public và 201 khóa ngoại. Không import `schema.sql` vào database `khub` đang có. Không chạy seed, demo hoặc pytest bằng kết nối này.
5. Nếu PostgreSQL chưa chạy, mở PowerShell tại `D:\KLTN`, chạy `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-db.ps1`. Script kiểm tra cluster hiện có, không khởi tạo lại dữ liệu. Khi cần cập nhật quyền chỉ đọc và schema sau migration, chạy `.venv\Scripts\python.exe scripts\setup-pgadmin.py` trong workspace. Script không in mật khẩu và không reset dữ liệu.

### Chạy local sau khi khởi động lại máy

Mở các terminal PowerShell riêng tại `D:\KLTN`:

1. Database: `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-db.ps1`.
2. API: `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\run-local.ps1 -Reload`. Khi có migration chưa áp, dùng `-Migrate -Reload`; cần `MIGRATION_DATABASE_URL` có quyền DDL trong secret local. API dùng role `khub_app` giới hạn quyền, không dùng database superuser.
3. Worker: `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\run-worker-local.ps1`. Worker xử lý tối ưu, việc lặp và xóa nội dung hết hạn. Khởi động lại worker sau cập nhật mã. Không mở thêm launcher nếu worker đã chạy.
4. Web: `npm --prefix frontend run dev`, mở `http://localhost:5173`. Kiểm tra `http://localhost:5173/api/health` trả `ok`. Đăng nhập bằng tài khoản của bạn; không lấy token từ fixture kiểm thử.
5. Kiểm tra bundle local: chạy `npm --prefix frontend run build`. Ở terminal khác, chuyển thư mục bằng `Set-Location D:\KLTN\frontend`, rồi chạy `npm exec -- vite preview --host 127.0.0.1 --port 4173`. Preview dùng để kiểm tra giao diện build, không phải triển khai production. Không đổi OAuth callback sang port 4173 chỉ để chạy fixture.

### Triển khai, backup và nghiệm thu vận hành

1. Bạn chọn nhà cung cấp, domain, DNS và HTTPS. Cấu hình secret production theo `.env.example`: origin HTTPS, `ALLOWED_HOSTS` cụ thể, JWT secret riêng, khóa mã hóa giữ bền, database/Redis riêng và role đúng quyền. Không dùng giá trị ví dụ làm secret thật. Không đổi `MFA_ENCRYPTION_KEY` đang bảo vệ dữ liệu cũ nếu chưa có kế hoạch chuyển đổi mã hóa.
2. `compose.yaml` và Dockerfiles đã có migration, API, worker, Redis và nginx. Source đã cập nhật font PDF và CSP camera. Agent chưa triển khai hoặc nghiệm thu Docker cloud. Nếu Docker engine lỗi, đọc ERR-001/002 và đối chiếu log hiện tại; không reset hoặc xóa volume vì lỗi socket.
3. Chốt lịch backup, nơi lưu, mã hóa, quyền giữ khóa và thời gian lưu. Thử restore trên database riêng, không restore đè database đang vận hành. Backup gồm tệp, chứng từ và ảnh mã hóa; xóa trong ứng dụng không tự xóa backup bên ngoài.
4. Chọn nhân sự, bộ phận, chức vụ, ca và ngày nghỉ thật; cấp quyền đúng cơ sở. Chức vụ không tự cấp role. Owner quản lý cơ sở/tài chính; employee tự thao tác trong phạm vi; admin quản trị nền tảng. Chỉ mời tài khoản và dùng dữ liệu nhân viên khi đã được phép.
5. Những việc cần bạn trực tiếp thực hiện: sở hữu tài khoản cloud, chứng thư và tư cách ký; chốt chính sách/consent/thỏa thuận lương; nhập dữ liệu cơ sở thật; chuyển tiền thật; quản lý hạ tầng/backup và nghiệm thu điện thoại thật. Mã API, UI và adapter đã có; các mục này không yêu cầu bạn tự viết thêm module đã nêu.

## 8. Cách đọc kết quả kiểm tra

- Python dùng PostgreSQL test database riêng (`khub_test`), không dùng `khub`. Kiểm thử Redis thật chỉ chạy khi có `TEST_REDIS_URL` riêng; skip không tính là Redis pass. Không điền Redis production vào biến kiểm thử.
- Browser chạy React nguồn/bundle với API fixtures. Passkey tự động dùng CDP virtual authenticator; kiểm tra camera SDK chặn mọi kết nối bên ngoài. Các kết quả đó không chứng nhận điện thoại thật, AWS thật, Google thật, chứng thư CA thật hoặc triển khai production.
- Mã và bằng chứng cuối ở `docs/verification/remaining-hrm-2026-11-18/`. Thư mục giữ ngày bắt đầu lượt 18/11; xác nhận cuối thực hiện 19/11. Đọc `plans/STATUS.md` và biên bản nghiệm thu mới nhất; file plan riêng không chứng nhận tính năng đã hoàn thành.

## 9. Bật AI gợi ý lịch bằng tài khoản dịch vụ của bạn

1. Chọn dịch vụ có API tương thích Chat Completions và model hỗ trợ phản hồi JSON. Bạn tự tạo API key, chọn model được phép sử dụng và kiểm soát ngân sách của tài khoản đó. Agent không mua dịch vụ hoặc tự dùng khóa của người khác.
2. Đặt ba biến ở backend/secret manager: `AI_BASE_URL` là API base tin cậy (thường kết thúc `/v1`, không thêm `/chat/completions` vì mã tự nối); `AI_API_KEY` là khóa riêng; `AI_MODEL` là tên model chính xác do nhà cung cấp cấp. Không đặt khóa vào `VITE_*`, frontend, Git hoặc chat. Nạp lại API sau thay cấu hình.
3. Mở một lịch nháp có nhu cầu và nhân viên rảnh/đủ kỹ năng → gợi ý người phù hợp. Khi provider thật hoạt động, giao diện phải ghi nguồn AI trực tuyến. Khi thiếu khóa, hết hạn, timeout hoặc JSON sai, phải ghi rõ gợi ý theo quy tắc/fallback; không dùng nhãn online để nghiệm thu fallback.
4. Backend chỉ gửi mã ứng viên tạm C1… cùng điểm/ràng buộc đã lọc, không gửi tên, email, lương, ảnh mặt, hợp đồng hoặc tệp. AI chỉ đề xuất thứ tự trong tập hợp hợp lệ, không tự ghi/công bố lịch. Khi áp đề xuất, backend vẫn kiểm tra trùng ca, khoảng rảnh, kỹ năng, giờ và nghỉ.
5. Thử một lượt thật được phép và ghi nguồn/kết quả; không chép khóa hoặc dữ liệu nhân viên vào biên bản. OR-Tools và kiểm tra ràng buộc vẫn hoạt động khi dịch vụ AI không khả dụng. RAG là phần tùy chọn riêng, không yêu cầu người dùng tự viết RAG để hoàn tất các trang HRM của lượt này.

## 10. Kiểm thử Redis thật khi môi trường sẵn sàng

Lượt kiểm tra đầy đủ hiện có một test Redis bị skip do chưa có `TEST_REDIS_URL` riêng. Probe Docker ngày19/11 cho thấy CLI có mặt nhưng không lấy được phiên bản server (exit1); chưa kết luận lại là lỗi socket cũ. Agent không reset Docker, xóa volume hoặc thay cấu hình hệ thống ngoài workspace để né lỗi.

1. Người vận hành mở Docker Desktop và xác nhận engine đang chạy. Nếu lỗi, đọc mục ERR-001/ERR-002 trong `docs/operations/ERROR-PLAYBOOK.md`, đối chiếu log hiện tại trước xử lý. Không tự áp hướng sửa socket của lần cũ khi triệu chứng chưa khớp; không xóa database/volume/VHDX.
2. Tạo/chọn PostgreSQL test database riêng có tên kết thúc `_test`. Đặt connection URL của database đó vào biến môi trường `TEST_DATABASE_URL` ở terminal local; giữ credential trên máy, không gửi vào chat. Không dùng database `khub` đang vận hành.
3. Tại `D:\KLTN`, chạy `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\test-security-redis.ps1 -TestDatabaseUrl $env:TEST_DATABASE_URL`. Script tạo Redis riêng project `khub-security-test`, port local16379, credential ngẫu nhiên, chạy kiểm thử bảo mật rồi dọn container test. Nó không khởi động/reset database nghiệp vụ hoặc dừng các container ngoài project test.
4. Chỉ ghi Redis integration pass khi pytest thực sự chạy test Redis thật thành công, không dựa vào health hoặc kết quả skip. Khi triển khai production, cấu hình Redis dùng chung cho các API replicas theo `compose.yaml`; kiểm tra ACL/TTL/rate limit trước đưa người dùng thật vào.

## 11. Tạo lại database thủ công trong pgAdmin — yêu cầu mới 19/11

**Trạng thái hiện tại:** đã sao lưu và xóa 9 database dự án theo lựa chọn của bạn. Database hệ thống được giữ nguyên. Ngày 19/11, hai SQL role đã đổi thành `khub_owner` và `khub_app`, giữ nguyên ownership. Database mới `khub` chưa được tạo. API/worker đang dừng.

Bản sao lưu nằm tại `D:\KLTN\.run\backups\before-manual-all-20261119-115801`. Từng file `.dump` đã kiểm tra đọc được danh mục archive; chưa thực hiện restore thử. Thư mục hạn chế quyền đọc và chứa dữ liệu cũ, không gửi lên Git/chat. Không restore các bản này nếu muốn bắt đầu trống.

### Bước 1 — Mở pgAdmin và đăng ký kết nối có quyền tạo

1. Mở **pgAdmin 4**. Nếu hỏi master password, dùng mật khẩu pgAdmin do bạn đặt.
2. Ở cây bên trái, bấm chuột phải **Servers → Register → Server…**.
3. Tab **General**, Name nhập `KHub - Tao database thu cong`.
4. Tab **Connection**, điền:

   | Trường | Giá trị trên máy hiện tại |
   |---|---|
   | Host name/address | `127.0.0.1` |
   | Port | `55432` |
   | Maintenance database | `postgres` |
   | Username | `khub_owner` |
   | Password | Giá trị `DB_PASSWORD` trong `.env`, dành cho role `khub_owner` trong cấu hình riêng trên máy |

5. Mật khẩu này là mật khẩu PostgreSQL của phần `MIGRATION_DATABASE_URL` trong `D:\KLTN\.env`, không phải master password của pgAdmin, không phải password của `khub_app`. Không gửi giá trị đó vào chat. Nếu URL có ký tự được mã hóa `%...`, mật khẩu nhập phải là giá trị đã giải mã; không thay mật khẩu role chỉ bằng sửa `.env`.
6. Bấm **Save**. Kết nối `KHub - Database chi doc` cũ không dùng để tạo database vì role đó chỉ đọc và trước đây trỏ vào `khub` đã xóa. Dùng kết nối mới với maintenance database `postgres`.

Nếu **Connection refused**, PostgreSQL chưa chạy: tạiPowerShell `D:\KLTN`, chạy `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-db.ps1`, rồi kết nối lại. Không đổi sang5432 trừ khi bạn chủ động dùng một PostgreSQL server khác; server của dự án hiện ở55432.

### Bước 2 — Tự tạo database trống bằng giao diện

1. Mở server vừa đăng ký, bấm chuột phải **Databases → Create → Database…**.
2. Tab **General**:
   - **Database:** nhập `khub`.
   - **Owner:** chọn `khub_owner`.
3. Tab **Definition**:
   - **Encoding:** `UTF8`.
   - **Template:** `template0` nếu cần chọn; để mặc định các mục locale/collation/tablespace của server.
4. Bấm **Save**. Chuột phải **Databases → Refresh** nếu chưa thấy `khub`.
5. Lúc này mới có database trống, chưa có85bảng và chưa có tài khoản ứng dụng. Giữ tên `khub` để dùng nguyên cấu hình kết nối dự án. Nếu tự chọn tên khác, phải sửa database name ở `DATABASE_URL` và `MIGRATION_DATABASE_URL` riêng trên máy trước khi chạy ứng dụng.

### Bước 3 — Tạo bảng thủ công trong Query Tool

Bạn tự mở và chạySQL trong pgAdmin; không cần bấm tạo từng bảng/khóa ngoại bằng85hộp thoại.

1. Bấm chọn đúng **database `khub` vừa tạo** ở server dùng role `khub_owner`.
2. Chọn **Tools → Query Tool**.
3. Bấm **Open File** (biểu tượng thư mục), mở `D:\KLTN\docs\database\TAO-BANG-THU-CONG-PGADMIN.sql`.
4. Kiểm tra database ở thanh trên là `khub`, không phải `postgres`.
5. Bấm **Execute Script** (phímF5). File chạy trong một transaction: tạo bảng, khóa ngoại, chỉ mục, trigger và ghi migration head0034; cấp quyền runtime cho role `khub_app` còn tồn tại. Không chèn tài khoản, nhân viên hoặc dữ liệu mẫu cũ.
6. Chỉ khiMessages không cóERROR và kết thúcCOMMIT thì coi bước này thành công. Nếu có lỗi, dừng và đọc dòngERROR đầu tiên; có thể chạy `ROLLBACK;` nếu QueryTool báo transactionaborted. Không chạy lại trên database đã tạo đủ bảng hoặc dùngCASCADE để né lỗi.
7. Chuột phải **Schemas → public → Tables → Refresh**. Bản SQL dùngPostgreSQL17, khớp server hiện tại17.11; nếu bạn chuyển sang phiên bản khác cần kiểm tra tương thích trước.

Không mở trực tiếp `schema.sql` gốc để chạy ởQueryTool: đó là bản dump có lệnh `\restrict`/`\unrestrict` dành chopsql. File `TAO-BANG-THU-CONG-PGADMIN.sql` đã được chuẩn bị riêng choQueryTool và có quyền runtime/migration marker. File này chỉ được chuẩn bị, agent **chưa chạy** trên database mới.

### Bước 4 — Tự kiểm tra kết quả

Mở tabQueryTool mới của `khub`, chạy:

```sql
SELECT current_database(), current_user;
SELECT version_num FROM public.alembic_version;
SELECT count(*) AS so_bang
FROM information_schema.tables
WHERE table_schema='public' AND table_type='BASE TABLE';
SELECT count(*) AS so_khoa_ngoai
FROM information_schema.table_constraints
WHERE constraint_schema='public' AND constraint_type='FOREIGN KEY';
SELECT count(*) AS so_tai_khoan FROM public.users;
```

Kết quả mong đợi: database`khub`, user`khub_owner`, version`0034`, **85bảng**, **201khóa ngoại**, **0tài khoản**. Nếu số lượng khác hoặc cóERROR, không coi đã tạo xong. Có thể mở **ERD Tool/Generate ERD** để xem các quan hệ sau khiRefresh.

### Bước 5 — Chạy lại dự án khi bạn đã tạo xong

TạiPowerShell `D:\KLTN`:

1. API: `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\run-local.ps1 -Reload`. Không dùng`-Migrate` để thay cho bước tạo bảng nếu bạn đang muốn tự chạySQL trongpgAdmin.
2. Worker ởterminal khác: `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\run-worker-local.ps1`.
3. Web local hiện ở `http://localhost:5173`; refresh lại sau khiAPI hoạt động. Dữ liệu cũ đã xóa nên các tài khoản cũ không còn đăng nhập được.
4. Để tạo chủ cơ sở đầu tiên bằng cơ chế có hash mật khẩu đúng, mởterminal riêng, nạp `.env` vào môi trường tiến trình rồi chạy `.venv\Scripts\python.exe -m backend.app.bootstrap`. Lệnh hỏi tên cơ sở/tài khoản/tên/mật khẩu, chỉ tạo cơ sở vàowner bạn nhập, không tạo nhân viên hoặc lịch mẫu. Thực hiện bướcowner này trước nếu dùngbootstrap, vìbootstrap yêu cầu chưa cócơsở.
5. Nếu cầnadmin nền tảng, sau đó chạy `.venv\Scripts\python.exe -m backend.app.admin_bootstrap` với môi trường đã nạp; tự nhập thông tin, không gửi mật khẩu vàochat. Admin cần thiết lậpMFA theo giao diện. Hai thao tác tài khoản này tùy nhu cầu, agent chưa chạy thay bạn.

Đoạn nạp `.env` cho bước4/5 (không insecret):

```powershell
Set-Location D:\KLTN
foreach ($line in Get-Content -LiteralPath '.env') {
    if ($line -match '^([A-Z_]+)=(.*)$') {
        [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2], 'Process')
    }
}
.venv\Scripts\python.exe -m backend.app.bootstrap
```

Nếu muốn giữ kết nối chỉ đọc cũ, sau khi tạo xong có thể tự chạy `.venv\Scripts\python.exe scripts\setup-pgadmin.py` để cấp lại quyền đọc giới hạn và cấu hình passfile. Đây không phải bước tạo database và không bắt buộc khi bạn đang dùng kết nối quản trị để học schema.

Nếu cần chạy kiểm thử sau này, tự tạo thêm database `khub_test` riêng. Không dùng `khub` chopytest; fixture kiểm thử sẽ dọn dữ liệu của database `_test`.

Nguồn thao tác giao diện: [pgAdmin Server Dialog](https://www.pgadmin.org/docs/pgadmin4/latest/server_dialog.html), [pgAdmin Database Dialog](https://www.pgadmin.org/docs/pgadmin4/9.18/database_dialog.html). Các tên menu có thể khác nhẹ giữa phiên bản; host/port/role ở trên lấy từ cấu hình thực tế của máy này.

### Admin: chỉnh trang và backup local —02/12/2026
- Giao diện trang chủ: xem trước dùng chung renderer công khai, chọn vùng bằng rê chuột/Tab hoặc dropdown; kéo tay nắm hoặc dùng mũi tên để sắp xếp. Có hoàn tác, ẩn vùng phụ, font/màu/cỡ chữ, tiêu đề banner và vùng. Nhập lý do và Lưu & công bố để áp dụng. Màu chữ/nền do người quản trị chọn cần tự kiểm tra độ tương phản; không nhập HTML/script/CSS tùy ý.
- Backup: Tạo bản sao lưu yêu cầu mật khẩu quản trị và lý do. Archive local được mã hóa, kiểm catalog/checksum, không cho tải raw database qua HTTP. Biên bản chỉ metadata. Khóa mã hóa riêng tại cấu hình ignored `.run/admin-backup-provider.json`; giữ khóa an toàn và sao lưu riêng, không gửi Git/chat. Không mất hoặc tạo đè khóa khi còn archive cần đọc. Các tệp local được giới hạn ACL người chạy; không tự đưa lên cloud.
- Giữ backupreadrole có SELECT sau migration bằng `scripts/configure-local-admin-backup.py`; script giữ nguyên key/password khi cấu hình đã có. Chạy từ workspace. Không tự cấp superuser cho backup/runtime.
- Kiểm archive không là diễn tập restore; restore cần database độc lập và đối chiếu dữ liệu/quyền trước xác nhận. UI không có restore-overwrite, không có worker lịch tự động; retention/frequency chỉ chính sách.
- Thu nhập phí dịch vụ KHub: nhập chứng từ đã thu, không tự chuyển/thu tiền. Sai chứng từ thì đảo có lý do và mật khẩu; không sửa/xóa bản gốc. Tổng chỉ sổ nền tảng, không gộp lương hoặc doanh thu bán hàng cơ sở.
