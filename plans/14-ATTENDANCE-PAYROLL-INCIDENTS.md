# Chấm công, lương và hồ sơ thiệt hại

Form Bổ sung công trên Bảng chấm công nhận ghi chú ngắn, với tối đa 1.000 ký tự và yêu cầu nội dung có chữ hoặc ký hiệu. API vẫn kiểm tra giờ kết thúc đã qua và chuyển đề nghị qua luồng duyệt công.

Ngày 06/10/2026. Phạm vi được người dùng mở rộng trực tiếp, thay cho loại trừ lương/chấm công ban đầu; không sửa Word nguồn. Người dùng chốt: điện thoại cá nhân, Face ID/vị trí/xác thực thiết bị; lương dựa trên thời gian check-in/out thực, tổng hợp theo ngày và tháng. Chưa triển khai module này.

## Chấm công nhiều lớp

1. Employee đăng nhập, thuộc cơ sở active và có ca hợp lệ; owner chấm công cho chính mình nếu có hồ sơ/ca riêng, không impersonate nhân viên.
2. Backend cấp nonce ngẫu nhiên ngắn hạn gắn user/branch/shift/loại vào-ra, dùng một lần. Thời điểm server là thời gian ghi nhận, không nhận timestamp tự chọn từ client.
3. Thiết bị đã đăng ký xác thực challenge bằng WebAuthn với userVerification required; verify signature, origin, RP ID, credential ownership, challenge expiry và replay. Reset thiết bị cần xác minh/audit; không chỉ gửi device_id tự đặt. Đồng bộ passkey không được quảng cáo là khóa chặt một phần cứng.
4. Geolocation mới có accuracy/timestamp, kiểm tra khoảng cách tới tọa độ cơ sở, mức accuracy và giới hạn tuổi dữ liệu. GPS client là tín hiệu, không bằng chứng vị trí không thể giả. HTTPS và quyền người dùng bắt buộc.
5. QR tại cơ sở nếu dùng phải là challenge động, gắn nonce/hạn và không dùng lại; QR đăng ký lịch là loại khác. Mạng tại quán chỉ là lớp bổ trợ nếu có gateway xác thực phía server; không tin SSID/checkbox do client gửi. IP chung hoặc VPN không chứng minh hiện diện.
6. Cập nhật ngày 25/12/2026 theo yêu cầu người dùng. Ngừng nhận diện khuôn mặt khi vào và ra ca. Không nhận đăng ký mẫu mới hay cho phép bật lại. Migration 0102 tạo phiên bản chính sách mới cho cơ sở đang yêu cầu khuôn mặt, giữ các điều kiện còn lại. Giữ lịch sử, thu hồi và xử lý dữ liệu cũ theo hạn lưu trữ.
7. Check-out kiểm tra tương tự; khóa phiên attendance chống hai check-in song song, checkout trước checkin, nonce replay và nhiều session mở. Ca qua đêm/cơ sở khác/ngày liền kề kiểm tra riêng.

Camera quét QR chỉ đọc mã tại quầy. QR và nhập 4 số cùng yêu cầu mã còn hiệu lực, đúng cơ sở, phiên hoặc ca hợp lệ và vị trí đạt chính sách. Passkey của thiết bị có thể dùng Face ID, vân tay hoặc PIN theo hệ điều hành. KHub không nhận ảnh từ passkey.

Nguồn: [W3C WebAuthn](https://www.w3.org/TR/webauthn-3/), [MDN Geolocation](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation). Các nguồn mô tả khả năng API, không chứng minh hệ thống đã chống gian lận.

## Ngoại lệ và dữ liệu

AttendanceEvent append-only: server_time, employee/branch/shift, type, nonce hash, credential reference, proof verdict, coarse location/accuracy theo retention; không lưu private key hoặc raw proof trong audit. Face template nếu cần phải mã hóa/retention/quyền consent/xóa riêng, không vào Git hoặc AI prompt.

AttendanceSession: open → checked_out → pending_review → approved/rejected. Quên checkout/mạng lỗi/ngoài vị trí không tự tính giờ. Correction có before/after, lý do, người duyệt/version/audit; employee xem và phản hồi. Owner không sửa raw event hoặc duyệt dữ liệu chấm công của chính mình; cần người duyệt độc lập được cấp quyền rõ trước khi bật trả lương cho owner.

Không chấm công offline bằng timestamp người dùng rồi coi là verified. Khi không xác minh được vị trí, xử lý qua quy trình ngoại lệ.

## Tính lương ngày và tháng

- PayableWork lấy phiên đã duyệt, thời gian thực hợp lệ, trừ nghỉ không hưởng lương theo policy đã chốt; không lấy giờ phân công làm giờ công. Ngày theo Asia/Ho_Chi_Minh, thời gian lưu UTC. Ca qua nửa đêm chia phần theo ngày; cộng tháng không đếm đôi.
- WageRate versioned theo thời điểm hiệu lực; lưu tiền nguyên VND, thời gian nguyên phút/giây và công thức rounding rõ. OT, ca đêm, nghỉ lễ, mức lương và nghỉ có hưởng lương phải là policy được xác nhận, không tự áp một hệ số pháp luật từ trí nhớ.
- Daily ledger và monthly payroll tham chiếu cùng session/rate snapshot; ngày là breakdown của tháng, không thêm tiền lần nữa nếu đã trả theo ngày. PaymentAllocation bảo đảm một nghĩa vụ không trả hai lần.
- Trạng thái draft → reviewed → approved → partially_paid/paid; bản approved bất biến, điều chỉnh bằng revision/reversal có audit. Employee xem phiên/bảng ngày-tháng đã công bố của mình, phản hồi sai giờ/tiền.
- PaymentRecord là ghi nhận đã trả với ngày, số tiền, phương thức và chứng từ; không tự chuyển khoản thật. Request retry/idempotency và khóa payroll chặn double payment; paid không được xóa rồi ghi lại.
- Bảo hiểm/thuế/khấu trừ khác chưa có dữ liệu/policy nên không tự tính hoặc gọi net salary đúng luật. Phải chốt policy và kiểm chứng trước vận hành thanh toán.

## Thiệt hại và bồi thường

Incident: reported → investigating → awaiting_employee_response → resolved/no_liability/disputed. Tách giá trị thiệt hại ước tính, thiệt hại được xác minh và số bồi thường có căn cứ; không dùng "làm sai" chung chung để tự phạt.

Owner ghi mô tả, thời gian, tài sản, bằng chứng, nhân viên liên quan; employee xem hồ sơ của mình, giải trình/khiếu nại. Quyết định có lý do, căn cứ và tài liệu; disputed không tự thành khoản khấu trừ. Collection là sổ riêng, không tự trừ vào payroll khi tạo incident.

Nếu bổ sung khấu trừ lương, phải có quyết định hợp lệ và rule kiểm tra giới hạn theo pháp luật áp dụng. Bộ luật Lao động2019 Điều102/129 quy định điều kiện bồi thường và giới hạn khấu trừ; không suy bất kỳ hư hỏng nào cũng được thu toàn bộ giá trị. Tham khảo [văn bản Chính phủ](https://datafiles.chinhphu.vn/cpp/files/vbpq/2019/12/45.signed.pdf); cần rà văn bản hiệu lực/policy khi triển khai nghiệp vụ thực. Bản đầu không có nút phạt/trừ tự động.

## UI và task

- Employee: Chấm công với step rõ vị trí → thiết bị → xác minh → ghi nhận; camera preview, pending/failed/exception, không giả thành công. Giờ thực theo ngày, phiếu lương tháng, hồ sơ sự cố và giải trình.
- Owner: cơ sở → attendance cần duyệt → rate/policy → payroll breakdown → payment receipt; màn Sự cố tách khỏi bảng lương. Badge role chữ+màu vàngowner/xanhemployee/tímadmin; admin không thấy menu lương/face.
- T19 Attendance schema/state/nonce và exception, T20 WebAuthn + geolocation, T21 adapter camera/liveness và consent (chờ lựa chọn), T22 approved work/rates/day-month payroll, T23 payment ledger + incidents/employee response, T24 tests/E2E/retention/UAT.
- PG tests bắt buộc: quyền/IDOR, nonce race/replay, doublecheckin, checkout bất hợp lệ, correctionstale, rate change, overnight/month boundary, duplicate daily/month allocation, paid rollback, disputed deduction bị chặn.
- Browser thiết bị thật: HTTPS/quyền camera/vị trí/passkey, denial/error/recovery, thiết bị mới, face spoof/liveness nếu bật. Không dùng mock passkey/ảnh mẫu để chứng nhận xác thực thật.

## Quỹ lương theo ảnh02/12/2026
Chủ cơ sở cấu hình quỹbranch/company, chọn activeownedbranches cùngcompany, chu kỳ tuần/tháng/năm/thángcụthể, sốtiền/ghi chú. Branch amount áp dụng riêng từngbranch; company amount tổngchung cho nhóm. Một cấu hìnhhiệnhành/owner cóversion; khôngautopay/khôngbiến quỹtuần/năm thànhtháng. GET/PUT payroll-policies/fund/configuration, modelPayrollFundConfig/migration0052. Home hiểnthị số/chu kỳ/scopethật; reportbudgetlegacy chưaquyđổi chu kỳ mới. Acceptance quyền/validation/stale/persist/browser theo STATUS.

## Quy đổi giờ ngoại lệ theo xác nhận02/12/2026
Người dùng chọn cho phép quy đổi qua duyệt ngoại lệ; [ADR028](../docs/architecture/ADR-028-ATTENDANCE-EXCEPTION-CONVERSION.md). Giữ rawtimestamp và đề nghị gốc, khoảng AcceptedWork/ApprovedWork chỉ sau người duyệt độc lập bước cuối có giải trình, không tự lấy giờ ca. Cấu hình tắt từ chối payload conversion. Version/overlap/break/khóa lương vẫn áp dụng. Đây là mở rộng rõ ràng của quy tắc giờ công, không biến giờ phân công tự động thành lương.
02/12 Tăngca theo ảnh: approvework lưu explicitpercentage1–1000/default100 và taxableclassification, cuốiworkflow; payrollsnapshot overtime_segments day/breaksplit, OT factor thay factorchung khôngstack, normal giữ cũ. Taxable không tựwithholding và percent người quản lý chọn không tựseedhệsốluật. Migration0061, tests/evidenceSTATUS.

## Số liệu chấm công trên Tổng quan — 11/12/2026

`GET /api/v1/attendance/daily-summary?day=YYYY-MM-DD` dùng ngày Việt Nam, chi nhánh đang chọn và phạm vi nhân viên của quyền `attendance.read`. Đi muộn, về sớm áp dụng ngưỡng của ca. Với ca qua đêm, chỉ số vào tính vào ngày bắt đầu, chỉ số ra và vắng tính vào ngày có phần cuối ca. Ca đã kết thúc thiếu mọi dấu vết chấm công hoặc bổ sung và không có nghỉ đã duyệt bao phủ được ghi nhận ở cả Quên check-in và Nghỉ không phép. Quên check-out xét yêu cầu của ca và dấu vết chấm hoặc cờ bổ sung. Nghỉ phép đếm nhân viên có đơn đã duyệt giao với ngày, Ca phát sinh đếm ca có phân công công bố giao với ngày. Trùng thiết bị đếm passkey được ghi nhận trong nhiều hồ sơ, với giới hạn của dữ liệu WebAuthn. Các số liệu này phục vụ vận hành. Bảng lương tiếp tục dùng công đã duyệt.

### 19/12/2026 — Đồng bộ duyệt công và bản nháp lương
Từ Bảng chấm công, chọn ô công chờ duyệt và Mở duyệt công hoặc vào Yêu cầu chờ duyệt → Duyệt chấm công. GET /approvals nhận correction_id trong phạm vi người duyệt. Sửa gửi lại để duyệt từ đầu. Xóa hủy yêu cầu và lưu lịch sử. Khi duyệt bước cuối, dùng khoảng giờ thực được duyệt để tính lại các bản nháp của nhân viên có kỳ giao nhau và gói tính lương còn hiệu lực, trong giao dịch khóa cơ sở. Nếu chưa có bản nháp, tạo đúng một bản cho nhân viên và từng kỳ có giờ thực được duyệt. Không sửa lương đã chốt. Khi thiếu đơn giá hoặc cấu hình, giữ giờ và cảnh báo work_sync_error trên nháp. Lưu đơn giá từ Lương, chính sách tăng lương hoặc hồ sơ kể cả nhập Excel sẽ tự tính lại nháp có công từ ngày hiệu lực đến trước đơn giá kế tiếp. Nếu còn thiếu dữ liệu, chưa cho chốt. Danh sách lương của chủ cơ sở có thể hiển thị bản nháp tự làm mới mỗi 15 giây, kể cả khi đang trống.

### Sửa và xóa đơn giá
Chủ cơ sở gửi POST /payroll/rates/{rid}/revise hoặc /remove kèm lý do. Phiên bản cũ giữ nguyên bằng chứng, ghi người và thời điểm ngừng áp dụng. Phiên bản mới dùng ID riêng. Chỉ được sửa giá có hiệu lực sau kỳ đã chốt gần nhất. Tính lại một lần mỗi nháp liên quan cả ngày cũ lẫn ngày mới. Xóa ưu tiên giá trước đó theo ngày công, nếu thiếu thì giữ giờ và chặn chốt. Danh sách đơn giá, báo cáo và chính sách tăng lương chỉ dùng giá còn hiệu lực.

### Mở lại kỳ theo nhân viên (0082)

Chủ cơ sở nhập lý do tối thiểu 10 ký tự để mở lại phiếu đã chốt chưa thanh toán. Kiểm tra phiên bản, lưu nguyên bản chốt và thu hồi phiếu đã gửi trong cùng giao dịch. Giữ ranh giới kỳ cũ. Cho phép điều chỉnh đơn giá trong phạm vi chưa khóa. Đề nghị sửa giờ giữ nguyên giờ nghỉ và ngày bắt đầu. Công cũ còn hiệu lực đến khi duyệt cuối, công thay thế chỉ tính một lần. Chặn chốt lại khi còn yêu cầu công chờ xử lý. Xem backend/tests/test_payroll_reopen.py.

### Điều chỉnh lương đã trả đủ (0083)

Chủ cơ sở chọn từng ngày đã có công trên phiếu đã trả đủ, nhập đơn giá ngày đó hoặc tổng thời gian thực sau nghỉ, ghi lý do và duyệt sau khi xem trước. Việc duyệt giờ ở đây chỉ cho phép tính chênh lệch tiền công, không ghi đè bảng chấm công, đơn giá gốc hay chứng từ. Giữ công chuẩn, giờ tăng ca, hệ số và cách làm tròn của bản chốt. Chỉ chuyển phần tăng giảm chưa xử lý vào kỳ mở tiếp theo. Phần giảm yêu cầu ghi căn cứ thỏa thuận với nhân viên. Không suy diễn thuế, bảo hiểm hoặc tự chuyển tiền.

Lưu lịch sử bất biến, khóa theo chi nhánh và kiểm tra lại phiên bản xem trước. Không hủy chứng từ gốc đã có điều chỉnh. Tránh âm bằng cách đánh dấu bản nháp chưa đủ lương và chặn chốt tới khi đủ. Bản trả một phần đối soát riêng. Kiểm thử tại backend/tests/test_paid_adjustments.py.

### Điều chỉnh trong kỳ đã trả một phần (0084)

Thay quy tắc đối soát riêng ở 0083. Chủ cơ sở xem trước, xác nhận giờ thực tế khi sửa giờ, ghi căn cứ và duyệt trên phiếu đã thanh toán một phần. Giữ nguyên chứng từ, bản chốt và dữ liệu chấm công. Khi còn nợ, số phải trả còn lại bằng lương đã sửa trừ tiền đã trả, tối thiểu 0. Nếu dư, giữ số đã trả làm tổng quyết toán kỳ nguồn và đưa đúng phần dư sang kỳ mở tiếp theo sau khi ghi căn cứ thỏa thuận. Nếu đã thanh toán đủ sau điều chỉnh, các thay đổi tiếp theo xử lý theo luồng đã trả đủ. Không chuyển tiền tự động.

Mỗi lần xác nhận đối chiếu lại tiền đã trả và số thứ tự điều chỉnh. Danh sách công nợ, báo cáo, xuất bảng và giới hạn thanh toán PostgreSQL đọc số quyết toán mới nhất. Không cộng lại điều chỉnh cùng kỳ khi tạo nháp kỳ khác. Xem backend/tests/test_paid_adjustments.py.

### Bù trừ lương trả dư qua nhiều kỳ

Thay phần chặn chốt do không đủ lương ở 0083. Sau khi chủ cơ sở duyệt điều chỉnh và ghi căn cứ thỏa thuận bù trừ, kỳ bắt đầu nhận điều chỉnh được lập hoặc cập nhật như trước. Tiền có thể khấu trừ là lương sau các khoản khác, làm tròn và cộng tiền truy lĩnh. Mỗi kỳ trừ tối đa số này, có thể còn 0 đồng. Khi không có lương thì không khấu trừ. Các bản nháp hiện có được phân bổ theo thứ tự tháng, các kỳ chưa lập nhận phần dư khi tính lương. Không sinh hàng loạt kỳ trống. Các khoản được ưu tiên theo kỳ bắt đầu, tháng nguồn và thứ tự điều chỉnh.

Mỗi khoản dùng ID paid_adjustments. Tính lại theo phiếu đã chốt còn hiệu lực và phần dự kiến trong nháp trước đó, bỏ qua bản đang tính và mọi bản lưu lịch sử. Dữ liệu cũ đã chốt dùng delta_vnd, bản mới dùng applied_vnd cho từng khoản. Giữ nguyên giao dịch khóa cơ sở, so phiên bản và tính lại trước khi chốt. Chốt, mở lại, sửa công, đổi đơn giá hoặc lập lại nháp đều đối chiếu phân bổ liên quan. Xem backend/tests/test_paid_adjustments.py.

### Hạn mức thu hồi lương trả dư

Chủ cơ sở đặt hạn mức theo từng cơ sở ở Cài đặt → Lương, bảo hiểm. Cấu hình salary lưu recovery_mode (all mặc định như trước, percent hoặc fixed), recovery_percent 1–100 nguyên, recovery_fixed_vnd số đồng nguyên dương. Dùng thiết lập hiện có, không cần migration. Các giá trị gợi ý 20% và 500.000 đồng chỉ có hiệu lực khi chọn và lưu.

Mỗi nhân viên có một hạn mức chung cho toàn bộ khoản trả dư trong kỳ. Căn cứ là lương khả dụng sau khi tính các khoản khác, làm tròn và cộng truy lĩnh. Làm tròn xuống đến đồng với mức phần trăm. Không thu vượt hạn mức, số dư hay lương khả dụng. Giữ thứ tự thu và chuyển tiếp, không tính lại chứng từ đã chốt. Đổi cấu hình cập nhật nháp liên quan theo thứ tự kỳ trong cùng giao dịch, khóa cơ sở và kiểm tra phiên bản. Xem backend/tests/test_paid_adjustments.py.

### Hạn mức riêng cho từng nhân viên

Chủ cơ sở tìm theo tên hoặc mã trong Cài đặt → Lương, bảo hiểm. Mỗi nhân viên có tối đa một thiết lập riêng trong salary.recovery_overrides theo ID nhân viên, gồm mode percent (1–100 nguyên) hoặc fixed (số đồng nguyên dương) và value. Chỉ nhận ID của cơ sở hiện tại. Không có ngoại lệ thì áp dụng mức chung của cơ sở, kể cả khi mức chung đổi. Dùng mức chung xóa ngoại lệ khi lưu.

Chỉ tính một hạn mức theo nhân viên và kỳ, chia cho mọi khoản trả dư. Thêm, sửa hoặc xóa mức riêng cập nhật nháp liên quan theo thứ tự tháng. Đổi mức chung giữ nguyên các ngoại lệ không thay đổi. Giữ nguyên bản đã chốt và lịch sử. Kết quả lưu nguồn mức riêng trong recovery_limit.personal. Không thêm chứng từ hoặc phát sinh khoản nợ khi lưu cài đặt. Xem backend/tests/test_paid_adjustments.py.

Nhân viên tự chấm công web bằng mã tại quầy. [Thiết lập và điều kiện](../docs/operations/MOBILE-WIFI-ATTENDANCE.md). Tách xác minh hiện diện khỏi duyệt công tính lương. Giữ Wi-Fi native và đối chiếu chủ cơ sở khi không có máy mã.

### Hiện diện theo yêu cầu bổ sung

Chủ chọn tâm và bán kính trên bản đồ. Theo dõi tùy chọn trong thời gian ca trên trình duyệt đang mở, có xác nhận của nhân viên. Không coi mất tín hiệu là ra ngoài. Miễn kiểm tra khi đơn ra ngoài đã duyệt có hiệu lực. Mỗi đợt ra ngoài đủ thời lượng có một cảnh báo chủ, không thay đổi dữ liệu công hoặc lương. [Vận hành](../docs/operations/MOBILE-WIFI-ATTENDANCE.md).

### Chấm công tại quầy từ 24/12/2026

Theo yêu cầu chủ dự án, QR và mã 4 số tự gửi cho cả vào và ra ca. Riêng phương thức này không yêu cầu passkey. Máy chủ kiểm tra mã của máy đã ghép tại cơ sở, phiên đăng nhập, ca, vị trí và camera theo chính sách. Lượt không dùng passkey lưu user_verified=false và không tự duyệt giờ công. Wi-Fi và đối chiếu trực tiếp giữ passkey.

### Bán kính chấm công tạm thời

Một phiên bản chính sách được cấp theo yêu cầu của chủ có thể kèm bán kính gốc và thời hạn có múi giờ. Máy chủ áp dụng bán kính gốc ngay từ thời điểm hết hạn cho cả đọc cấu hình và xác minh lượt chấm công, kể cả khi tác vụ khôi phục bị chậm. Giữ nguyên yêu cầu sai số, tuổi vị trí và xác minh phương thức. Lưu các thiết lập khác không gia hạn bán kính tạm. Thông báo cho người dùng hiển thị cả hai bán kính và giờ kết thúc theo giờ Việt Nam.
