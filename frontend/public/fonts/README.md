# Font cục bộ cho KHub

Be Vietnam Pro: nội dung, form, nút, lịch và dashboard. Trọng lượng thật 400/500/600/700/800, italic400. Lora variable400–700 normal/italic: câu nhấn trong tiêu đề.

Nguồn Google Fonts, revision và SHA-256 từng file trong [manifest.json](manifest.json). Hai giấy phép SIL Open Font License được giữ tại `bevietnampro-OFL.txt` và `lora-OFL.txt`. File TTF gốc chuyển sang WOFF2 bằng fontTools4.66.1/Brotli1.2.0, không sửa glyph hoặc subset bỏ ký tự. Tổng8file416356bytes; browser chỉ tải face đang dùng. Không có request font tới CDN lúc vận hành.

Đã kiểm tra cmap chứa154codepoint: các nguyên âm tiếng Việt với đủ5dấu thanh, chữ Đ/đ, dạng NFC và các combining marks NFD. Không suy ra từ font-family hoặc tên font rằng font đã hỗ trợ đầy đủ. Nguồn pinned: https://github.com/google/fonts/tree/587df9bc0168395fa1f780dee770cba04225a7bb/ofl.

Khai báo trong `src/fonts.css`, token `--font-sans` và `--font-serif`. `font-display: swap`, preload Regular, giữ fallback system khi tệp không tải được. Không dùng font-synthesis để giả nét đậm/nghiêng.
