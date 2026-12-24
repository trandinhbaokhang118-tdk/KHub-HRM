"""KHub invitation content shared by SMTP text and HTML alternatives."""

from html import escape


def invitation_content(
    *, name, branch, position, recipient, code, url, expires, employee_code=""
):
    text = (
        f"KHub HRM — Lời mời gia nhập {branch}\n\n"
        f"Thân gửi {name},\n\n"
        f"Bạn được mời làm việc tại {branch} trên KHub HRM, hệ thống quản lý nhân viên và ca làm cho cơ sở F&B.\n\n"
        f"Email dùng đăng ký: {recipient}\nMã nhân viên: {employee_code}\nChức vụ: {position}\n"
        f"Mã mời: {code}\nHiệu lực đến: {expires} (giờ Việt Nam)\n\n"
        "Đã có tài khoản? Đăng nhập, vào Đổi nơi làm việc → Thêm công ty → Gia nhập công ty và nhập mã.\n"
        f"Nếu chưa có tài khoản:\n1. Mở {url}\n2. Nhập mã mời và đúng địa chỉ email nhận thư này.\n"
        "3. Tự đặt mật khẩu để kích hoạt tài khoản, sau đó đăng nhập KHub HRM.\n\n"
        "Mã mời mới có hiệu lực 10 phút và chỉ dùng một lần. Không chia sẻ mã hoặc mật khẩu với người khác. "
        "KHub không gửi mật khẩu đăng nhập qua email.\n"
        "Nếu lời mời không dành cho bạn hoặc cần cấp lại mã, hãy liên hệ người quản lý cơ sở.\n\n"
        "KHub HRM | Cùng đội ngũ vận hành mỗi ca làm."
    )
    employee_code = escape(str(employee_code), quote=True)
    name, branch, position, recipient, code, url, expires = (
        escape(str(value), quote=True)
        for value in (name, branch, position, recipient, code, url, expires)
    )
    html = f"""<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lời mời gia nhập KHub HRM</title></head>
<body style="margin:0;padding:0;background:#f2f4f7;color:#283442;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">{branch} mời bạn gia nhập đội ngũ trên KHub HRM. Kích hoạt tài khoản bằng mã mời.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f4f7"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:white;border:1px solid #e2e7ed;border-radius:16px;overflow:hidden">
<tr><td style="background:#12649a;padding:28px 28px 26px;color:white"><div style="font-size:24px;font-weight:750;letter-spacing:-.5px">KHub<span style="color:#ffd6ba"> HRM</span></div><h1 style="font-size:23px;line-height:1.4;margin:20px 0 8px;color:white">Lời mời gia nhập đội ngũ</h1><p style="font-size:14px;margin:0;color:#e3f1fb">Từ {branch}</p></td></tr>
<tr><td style="padding:28px;font-size:15px;line-height:1.65"><p style="margin:0 0 14px">Thân gửi <strong>{name}</strong>,</p><p style="margin:0 0 22px">Bạn được mời làm việc tại <strong>{branch}</strong> trên KHub HRM — nơi theo dõi lịch làm, công việc và thông tin của đội ngũ.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f8fa;border:1px solid #e7ebf0;border-radius:10px"><tr><td style="padding:16px;font-size:14px;line-height:1.8;word-break:break-word"><span style="color:#657181">Email dùng đăng ký</span><br><strong>{recipient}</strong><br><span>Mã nhân viên: {employee_code}</span><br><span style="color:#657181">Chức vụ</span><br><strong>{position}</strong></td></tr></table>
<p style="margin:22px 0 8px;font-weight:650">Mã mời kích hoạt tài khoản</p><div style="padding:14px 16px;background:#edf6fc;border:1px dashed #a7cbe3;border-radius:9px;font-family:Consolas,monospace;font-size:16px;line-height:1.6;color:#125582;word-break:break-all">{code}</div><p style="font-size:12px;color:#657181;margin:8px 0 22px">Hiệu lực đến {expires} (giờ Việt Nam). Mã chỉ dùng một lần.</p>
<p style="margin:0 0 20px"><a href="{url}" style="display:inline-block;background:#12649a;color:white;text-decoration:none;font-weight:650;font-size:15px;padding:13px 22px;border-radius:8px">Kích hoạt tài khoản KHub</a></p>
<p>Đã có tài khoản? Đăng nhập, vào Đổi nơi làm việc → Thêm công ty → Gia nhập công ty và nhập mã.</p>
<p style="margin:0 0 8px;font-weight:650">Tài khoản mới · Bắt đầu trong 3 bước</p><ol style="padding-left:22px;margin:0 0 22px"><li>Mở trang kích hoạt từ nút phía trên.</li><li>Nhập mã mời và đúng địa chỉ email nhận thư này.</li><li>Tự đặt mật khẩu, sau đó đăng nhập KHub HRM.</li></ol>
<div style="padding:14px 16px;background:#fff5ec;border-radius:9px;color:#895021;font-size:13px">Mã mời mới có hiệu lực 10 phút. Giữ riêng mã mời và mật khẩu. KHub không gửi mật khẩu đăng nhập qua email.</div>
<p style="font-size:13px;color:#657181;margin:20px 0 10px">Nếu lời mời không dành cho bạn hoặc cần cấp lại mã, hãy liên hệ người quản lý cơ sở.</p><p style="font-size:12px;color:#657181;margin:0;word-break:break-all">Không mở được nút? Truy cập: <a href="{url}" style="color:#12649a">{url}</a></p>
</td></tr></table><p style="font-size:12px;color:#798492;line-height:1.6;margin:20px 0 0">KHub HRM<br>Cùng đội ngũ vận hành mỗi ca làm.</p></td></tr></table></body></html>"""
    return text, html
