# Hoàn thiện tổng thể theo yêu cầu14nhóm

Thực thi theo dependency: T25 organization/admin onboarding → T26 department/lifecycle/membership → T19/T20 attendance/device/location → T21 face/liveness → T22/T23 payroll/payments/incidents → T28/T29 private files/recurrence/contracts/internal → reports/inbox → AI evaluation → release/hand-over. Chưa xóa trạng thái partial cho phần chưa đạt acceptance.

T25a: models Organization/OwnerActivation và migration0010, router organizations, owner activation public, UI admin provisioning/owner profile, candidate management search/pages. Acceptance real PostgreSQL: sai role/scope, replay/expiry/inactiveissuer, stale edit, branch organization association và migration lịch hiện hữu. Frontend typecheck/lint/build và browser workflow.

External dependencies cần tên/cấu hình riêng: hosting/domain, face/liveness provider, AI API, khảo sát cơ sở và mẫu trường. Không để secret trong chat/Git. Ghi actual result trong STATUS. Không giả nghiên cứu/khảo sát hoặc chữ ký nghiệm thu.

07/10: T19a/T22a/T23a công điều chỉnh và lương cơ bản đã kiểm chứng local theo plan21. Đây là lát cắt độc lập provider, không thay T20/T21 check-in thật hoặc payroll đủ policy. Bước tiếp còn ready: T23b hồ sơ sự cố/giải trình/collection riêng không tự khấu trừ; T28b/T29 tệp riêng/nội bộ/hợp đồng; T25b/T26b chuyển giao/membership hiệu lực. Chấm công thiết bị/face và release public vẫn cần lựa chọn/cấu hình bên ngoài; không chặn các phần độc lập.
