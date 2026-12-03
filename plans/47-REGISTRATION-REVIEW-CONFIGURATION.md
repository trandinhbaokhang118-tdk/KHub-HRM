# Duyệt và cấu hình đăng ký lịch —04/12/2026

Yêu cầu trực tiếp: trang chưa mở đăng ký, modal toàn màn hình, màu xanh/font sans/bố cục theo5ảnh; daily/weekly/monthly, timepicker2cột, switches và copy ca phải hoạt động; push GitHub. Dùng skill hoạch định và product-ui-ux; không thay header/sidebar thương hiệu KHub hay tự deploy.

Acceptance: owner chọn chi nhánh theo ownership; cấu hình lưu DB/version/audit, mở lại đúng; các mode điều khiển cửa sổ đăng ký thực; show_count/show_names giữ guard hiện có; allow_overlap chỉ áp đăng ký nguyện vọng, không hạ constraints phân công/publish. auto_review là chốt snapshot, không tự gán/công bố. Chọn mẫu ca của branch theo weekday; copy thiết lập một ngày sang6ngày còn lại. Không tự sinh ca/tuần hoặc thông báo push chưa provider.

Schema dùng registration_policies.settings JSONB hiện có, không migration DDL. Mặc định dữ liệu cũ giữ weekly/allow_overlap và tất cả ca. Trường mới cadence,advance_days,open_month_day,close_month_day,allow_overlap,shift_rules. null shift_rules giữ mọi ca; [] không mở ca nào. Template phải cùng branch, đối chiếu tên và giờ local khi đăng ký. Số người lấy requirement của mẫu; chỉnh nhu cầu ở quản lý mẫu ca hiện hữu.

Time windows Asia/Ho_Chi_Minh, interval [start,end), phút đóng23:59 kết thúc00:00 hôm sau; hard deadline của period luôn thắng. Daily trước ngày ca Nngày, monthly tháng trước tháng ca (ngày31 clamp cuối tháng); weekly giữ cũ. Review tuần chờ tất cả cửa sổ ca trong tuần đóng. Các cấu hình không mở lại tuần đãchốt. Không thay lịch published, không gán tự động từ đăng ký.

Files: registration_settings.py/api.py, RegistrationReview/RegistrationPolicyForm/CSS, backend tests và browser verifier, STATUS/playbook. PostgreSQL thật cho permission/window/overlap/template/version/worker; UI fixture desktop/mobile cho3mode/time/copy/save/reopen/error. Evidence thực ghi STATUS.
