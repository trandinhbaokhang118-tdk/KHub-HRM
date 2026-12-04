# Đổi tên kỹ thuật thống nhất KHub — 19/11/2026

Yêu cầu trực tiếp: đổi toàn bộ tên đang dùng của dự án sang KHub, gồm PostgreSQL roles/database, .env, Docker/Linux user/network proxy, Redis ACL/prefix, JWT/cookie, frontend storage/PWA, scripts/tests và tài liệu vận hành. Giữ nguyên dữ liệu sao lưu, Word/PDF/ảnh nguồn và bằng chứng lịch sử, không sửa chúng để làm sai kết quả cũ.

Acceptance: code/config đang dùng không còn namespace cũ; DB dự kiến khub, DDL role khub_owner và runtime khub_app; roles thực tế được đổi tên giữ ownership, không tự tạo database vì người dùng muốn tạo thủ công. .env đồng bộ, khóa MFA giữ nguyên; secret đã lộ trong chat được thay bằng giá trị mới không in ra. Cập nhật hướng dẫn pgAdmin để người dùng tự tạo khub và bảng. Kiểm tra namespaces/JWT/cookie/PWA, Ruff/typecheck/lint/build và kiểm chứng roles/kết nốipostgres. Không tạo testDB hoặc chạy test xóa dữ liệu trái ý người dùng; nếu chưa có testDB thì ghi rõ PG suite chưa chạy.

Kết quả: hoàn tất phạm vi đổi tên; roles/config/secret và hướng dẫn đồng bộ. Checks/build đạt như STATUS/evidence. Không tạo database hoặc chạy lại PG suite; bước thủ công mục11 dành cho người dùng. Tên backup/evidence lịch sử giữ nguyên.

## Nghiệm thu bổ sung Docker local —04/12/2026

Theo yêu cầu trực tiếp mới, đổi nốt clusterDocker cũ: databasecamoc→khub, rolecamoc→khub_owner và camoc_app→khub_app bằng ALTERgiữOID/ownership; đổi credentialDB riêng.env.docker, khôngđổi.envnative hoặc khóa mãhóa ứng dụng. Schema0016→0065,42bảngkhônggiảmsốdòng,backuprestorevàhash tài khoản/mật khẩu khớp. Runtimeimage rebuild từsourcehiện tại,41testPGngoàiRAGpass;2APIhealthy/worker/web/RedisDB chạy. KhôngsửafileRAG,khôngdeployVPS. Lệnhhiện hành/hướngdẫn: docs/operations/DOCKER-LOCAL.md; evidence docs/verification/khub-sync-2026-12-04.
