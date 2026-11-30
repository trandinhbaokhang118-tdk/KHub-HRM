# Hoàn thiện các mục còn thiếu — 09/11/2026

Yêu cầu trực tiếp hoàn thành checklist09/11. Dùng karpathy-thesis-planning. Không tự coi phần phụ thuộc provider/thiết bị/khảo sát là done.

Thứ tự thực thi: tái lập full tests → đánh giá solver holdout/raw artifacts → incidents giải trình/quyết định/collection riêng khỏi payroll → private files/contracts/task recurrence → attendance state và provider adapters → release Compose/backup/HTTPS → hồ sơ báo cáo/slide. Policy OT/thuế/paid leave không tự đặt hệ số; provider/hosting/domain đang hỏi, không yêu cầu gửi secret vào chat. RAG/POS ngoài phạm vi HRM.

Acceptance bước nền: full PG tests trên DB `_test` tách biệt, frontendchecks pass; lỗi environment ghi playbook. Evaluation phải có manifest/input hashes, dev/holdout tách seeds, nhiều chế độ thiếu người/kỹ năng/rảnh/qua đêm và repeated runs, baseline+independentvalidator, không bịa AI online.

Incidents: owner tạo theo cơ sở, employee chỉ hồ sơ mình/giải trình; owner khác actor liên quan quyết định, stale/terminal/race/IDOR tests; collection ghi nhận riêng/idempotency/nooverpay/no payroll deduction; migration/models/API/UI/docs đi cùng. Không phải phán quyết pháp lý hay chuyển tiền thật.

13/11 checkpoint: evaluator24cases144runs đã hoàn thành với hashes/matrix/devholdoutverified; incidents migration0017/models/router/UI/OpenAPI/runbook, PGfull79pass1skipRedis/346.09s, frontend12/typecheck/lint/Ruffpass; browser mocklayout1366/360, chưa mutationE2Ethật. AI smoke tool cấu hình chưa có nên chưaonline. Evidence docs/verification/COMPLETION-2026-11-13.md. Build cuối đang chạy; mọi mục còn lại vẫnactivebacklog, khôngdone toàn dựán.

Build cuối13/11 exit0/1784modules/11m10s, dist incidents/search verified; module local đã có backendverification/UIlayout, chưa fullbrowsermutation/privateproof/reversal. Tiếp backlog privatefiles/ACL và báo cáo dựa trên benchmark thật.
