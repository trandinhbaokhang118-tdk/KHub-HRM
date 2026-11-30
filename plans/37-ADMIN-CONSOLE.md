# Admin Console — 23/11/2026

Yêu cầu: thiết kế và mock UI admin riêng, báo cáo trực quan, chi tiết và phân quyền. Dùng product-ui-ux/skill dự án. Giả định giữ admin nền tảng theo ROLE-RULES: không đọc lương, hồ sơ nhân sự, nội dung hợp đồng của tenant. Không tạo DB/testDB/seed. Không đổi role qua UI khi chưa có API cho phép.

Acceptance: shell riêng responsive, overview với chart từ metadata được phép, drill-down doanh nghiệp/cơ sở, báo cáo theo module, ma trận role, MFA, export dữ liệu đang xem, search/filter/empty/error/loading. Luồng live dùng endpoint hiện có và giữ MFA gate; bản thiết kế độc lập qua entry Vite chỉ dành phát triển, dữ liệu minh họa không fallback vào live và không có trong dist chính. Preview tương tác bằng state, không mô phỏng ghi dữ liệu thành công. Verify typecheck/lint và browser 1440/390, tab navigation/filter/drilldown/export/overflow/error. Chưa chứng nhận DB runtime do người dùng tự tạo DB.

Files: frontend/src/admin/* (shell/charts/style/data design), frontend/admin-design.html (entry riêng), App.tsx thay admin header cũ bằng workspace; docs/STATUS/evidence. Không đổi backend/RBAC/schema.

Kết quả UI local: typecheck/lint pass; browser1440/390 và MFA/empty/error/retry fixture pass, ảnh đã xem. Không builddist/PG hoặc tạo dữ liệu. Evidence docs/verification/ADMIN-CONSOLE-2026-11-23.md.
