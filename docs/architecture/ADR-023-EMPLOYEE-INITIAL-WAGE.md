# ADR-023 Cấu hình đơn giá hồ sơ nhân viên chưa tài khoản

Ngày29/11/2026, theo yêu cầu form/Excel và PARTTIMEgiờ/FULLTIMEtháng.

Thêm nhân viên cho phép lưu hồ sơ rồi mời đăng ký sau. Guard owned_employee của payroll yêu cầu user_id; gọi chung khi tạo rate cho profile mới làm nhập file luôn409 (ERR077).

Quyết định: owner-only /employee-records được cấu hình WageRate trước account. Dùng Rate validation hiện hữu, branch ownership/live session recheck dưới lock, cùngngày không ghi đè rate, không ảnh hưởng kỳ đã chốt. Preview/commit đều validate. Zero không tạo hoặc xóa rate. Không tạo approvedwork/payroll/payment/account, không tăng quyền.

Endpoint tính/chốt/trả hiện hữu vẫn giữ guard tài khoản/independent actor/approvedwork. Tiền trong Excel không chứng minh đã trả lương. Fullprofile ngân hàng/CCCD/lương chỉ owner đọc. Bằng chứng test_employee_records và hồi quy payroll/branchscope ghi STATUS.
