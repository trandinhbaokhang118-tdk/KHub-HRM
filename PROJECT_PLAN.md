# Ca Mộc — checkpoint thực thi

Cập nhật 06/10/2026. PROJECT_PROMPT.md giữ toàn bộ prompt gốc với 11 placeholder đã điền. APP_README.md là hướng dẫn ứng dụng; README.md nguồn cũ giữ nguyên.

| Mốc | Trạng thái | Bằng chứng / giới hạn |
|---|---|---|
| Scope/prompt và Design DNA | done | Nhiều cơ sở/employee-owner-admin, docs/ux/design-dna.json, ADR |
| Database/auth/nhân viên | verified_local | PostgreSQL 17.11, migration 0001–0005, login/RBAC/CRUD UI và đăng ký bằng mã mời |
| Mẫu ca/ca/rảnh/đăng ký | verified_local | CRUD templates, qua đêm next-day, UI save/reload; tests quyền/deadline |
| Draft/manual/solver/publish | verified_local | API hard rules, optimistic version, exclusion constraint, worker UI job/apply/publish |
| Đổi ca/notifications/reports | verified_local | Recipient→manager trên browser, concurrency/rollback PG, report published/own |
| AI adapter | tested_mock_and_fallback | Mock hợp lệ/unknown ID/ungrounded reason; provider thật chưa có key |
| UI responsive/motion | partial_verified | 06/10 ảnh thật desktop/360×597/430px; sửa sidebar cuộn/chữ nhỏ/lịch mobile. Chi tiết VISUAL-QA-2026-10-06.md; còn trang/trạng thái chưa review và UAT vật lý |
| Đăng nhập/đăng ký và không gian F&B | verified_local | Cốc SVG/zoom/loading, signup mã mời; PG 25 tests, UI đăng ký thật; docs/ux/AUTH-EXPERIENCE.md |
| Benchmark | partial | Raw synthetic 12/24/48, independent minute evaluator và API13employees/50reads; chưa holdout/provider rubric/load test |
| Release configuration | prepared_not_release_ready | Compose parse, least DB privileges/bootstrap, native restore pass; Docker engine lỗi nên chưa build/start/scan containers |
| Public deployment | pending_input | Hosting/domain/credentials chưa cung cấp; chưa công khai |
| Báo cáo/slide/UAT thực tế | pending | Hướng dẫn/sơ đồ/manifest có; chưa báo cáo/slide hoàn chỉnh, khảo sát hoặc UAT thật |

`verified_local` là workflow fixture lưu PostgreSQL, không chứng nhận production hay khảo sát thật. Gate Docker/HTTPS/image scan/UAT và AI online nếu bật phải được chứng minh trước ready. Không mở rộng RAG/POS/lương/chấm công.

## Việc tiếp theo

1. Máy Docker hoạt động: build/pull/scan, clean Compose start, bootstrap real branch, smoke hai role và restore container.
2. Hoàn tất review UI các trang/trạng thái còn lại, UAT điện thoại thật và xác nhận policy cơ sở.
3. Provider/key/model từ operator: smoke thật và đo quality/cost nếu bật online.
4. Hosting/domain được chỉ định: TLS/secrets, deploy và smoke URL/data; không tự mua dịch vụ/lấy credential ngoài phạm vi.
5. T10/T12: holdout, khảo sát thật, báo cáo/slide/demo recording. RAG deferred G4.

Commands/evidence/blocker: docs/verification/VERIFICATION.md và plans/STATUS.md.

Mở rộng06/10: nhiều cơ sở verified local (28PGtests); chấm công/lương/thiệt hại theo plan14 chưa triển khai.
