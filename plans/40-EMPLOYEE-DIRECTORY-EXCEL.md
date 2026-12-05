# Danh sách nhân viên và nhập Excel —29/11/2026

Yêu cầu trực tiếp: bảng theo ảnh4, menu thêm theo ảnh3, form theo ảnh1/2, Excel2bước theo ảnh5 và mẫu cung cấp. Lát cắt A03/T03; nguồn được giữ nguyên, không tự nhập dữ liệu mẫu vào DB vận hành.

## Phạm vi nghiệm thu

- Owner: bảng mã/tên/email/điện thoại/chi nhánh/bộ phận/chức vụ/thao tác, phân trang, tìm tên/mã, lọc bộ phận/trạng thái/loại. Chọn chi nhánh đổi context, không gộp dữ liệu ngoài scope. Delegate/invitation giữ luồng cũ theo capability; không cấp fullprofile nhạy cảm cho delegate.
- Form owner: họ/tên/email/phone/join date, chức vụ/bộ phận/level; chính thức/thử việc độc lập FULLTIME/PARTTIME; lương/KPI, sinh nhật/giới tính, địa chỉ/bank/CCCD/ảnh hai mặt, thử việc và giới hạn giờ. Code trống sinh NV0001… dưới branch lock. Tạo danh mục inline bằng API thật. Thân cuộn/footer đứng yên. Không có provider kiểm tra chủ tài khoản ngân hàng hay địa giới.
- Reader nhận 2sheet16/21cột; XLSX≤600KB, zip giải nén≤25MB/250entries, mỗi sheet≤1000rows. Không nhận macro/externalLinks/formula/DTD/entity. Đọc ngàyExcel1900/1904/ddmmyyyy, giữ identifier text; điện thoại mất0 báo lỗi, không tự suy. Resolve branch/chức vụ/bộ phận/level đúng phạm vi, không tự tạo danh mục từ file.
- Preview row/errors/data trước commit; chọn sheet và create/upsert. Chỉ match code trong branch, không đoán tên/email. Batch atomic/digest file+branchrevision+rowversions; commit reparse/revalidate/lock. Kỹ năng/giờ và bank/address ngoài cột file giữ nguyên. Stale/lỗi không nhập partial. Không tạo tài khoản/mật khẩu từ Excel.
- Export toàn branch hiện tại có audit, template trắng hai sheet chính thức/thử việc đúng header nguồn, không sao chép hàng demo. Các ô export dùng inline text chống formula execution.

## Lương đã chốt

PARTTIME theo giờ, FULLTIME theo tháng (reply người dùng). Mức chính thức>0 tạo WageRate từ join date; thử việc có fixedamount>0 dùng mức thử việc. Cùngngày/cùngrate bỏ qua, cùngngày/ratekhác báo lỗi, kỳđãchốt ảnhhưởng chặn. Zero không tạo/xóa rate. KPI lưu hồ sơ, không tự phát sinh thưởng. Chưa có tác vụ tự chuyển kết thúc thử việc hoặc đơn giá; auto_complete=true báo lỗi rõ. ADR023 ghi cấu hình rate cho hồ sơ chưa có account, không nới quyền chốt/trả.

## Dữ liệu và giới hạn

Migration0036 employees.profile_data JSONB default{}, additive. /employee-records owner-only; list chung chỉ thêm contact/branch/dept, không trả bank/CCCD/salary/ảnh. Ảnh PNG/JPEG≤300KB/mặt decode/sanitizeJPEG, lưu private owner-only không publicURL. Giới hạn tương thích RequestGuard1MB, không nới guard toàn cục.

Evidence thực xem STATUS; APIfixture browser không chứng nhận liveDBE2E. Không tự commit workbook người dùng; người dùng xem preview/sửa danh mục rồi xác nhận. Không build/deploy hoặc gọi provider chưa tích hợp.
29/11 bước2 theoảnh: pillcountsvalid/invalid, tablecode/email/name/details/error, Thêmnhânviên chỉenabletoànfilevalid. Backendemailrawgiúpsửadònglỗi,khônggiảtựsendaccountemail.
29/11 ownerMờinhânviên formthủcông vàExcel2bước dùnglạimẫu. Createprofile+rate+7dayinvitationatomic;previeweligibility/digestflag,commitrevokeold/returncodes1lần. Tựđăngkýbằngmã,chưaSMTPkhôngbáoemailsent. Delegatecũgiữscope. TestsSTATUS.

29/11 email theo yêu cầu: outbox migration0037, SMTP worker và status UI; ADR024. Lưu hồ sơ trước/gửi sau commit, mã mời một lần thay mật khẩu lâu dài; credential chỉ .env. Kiểm chứng và giới hạn SMTP thật trong STATUS.

29/11 bộ lọc mở rộng theo ảnh: ba chấm badge6 mở2hàng3cột active/chức vụ/level/FULLTIME-PARTTIME/trạng thái/ngày sinh. Backend lọc giao trước phân trang, catalog đúngscope/kind; ngày sinh chính xác ISO. Reset đủfields; sidebar selected không bold, tên submenu1dòng. Tests/evidence xem STATUS.

## Mã mời10phút và email chính —05/12/2026
Theo userthay7ngày→10phút cho mãmớicấp, backendexpires_atlànguồnthật; khôngsửalạithờihạnmãcũđãpháthành. UIvòngtrònxanh→đỏ10:00→00:00/cấp lạiAPI khi hết, copyẩntrongdetailsdựphòng, linkđầyđủregister-employee. Mailchínhoutboxencrypted/workerSMTP, nội dunghọtên/email/mãNV/chứcvụ/cơsở/mãmời vàhếthạnthậttừinvitation. KhônggửiCCCD/lương/mậtkhẩulogin. Helperconfigure-smtp-local.py nhậpmậtkhẩuẩnchỉlocal.env/.env.docker, khônggửithử/restarttựđộng. Local thiếuSMTP_PASSWORD+MFA_ENCRYPTION_KEY, cầnngườidùngcấu hìnhtrướcgửithật.

05/12 ownerdirectorytheoảnh: directory=truechoownerchiếutàikhoảnchủbrandnếuchưacóemployeelinktrongbranch, khôngtạoEmployeeđểtránhsolver/payrollsideeffect; ownerfirsttrướcpagination, count+offsetđúng, khôngtrộninvitation/purpose/filterkhôngkhớp. Chủbrand2nútprofile/devicesownaccount, khôngoverflow. KhôngtựgánmãNV/phone/departmentkhôngcónguồn. Delegatekhôngđượcprojectionaccountownerngoàipermissionhiệncó.

05/12 xác nhận lời mời thủ công: gộp quyền mời + đồng ý xử lý thông tin/gửi email + link chính sách vào checkbox bắt buộc; gửi privacy header từ thao tác này để không mở modal trùng. Giữ modal ở luồng khác chưa có inline consent. Nhắc chủ thương hiệu hướng dẫn nhân viên xem Hộp thư đến/Spam, mã10phút/link đăng ký; kết quả theo trạng thái gửi thật.
