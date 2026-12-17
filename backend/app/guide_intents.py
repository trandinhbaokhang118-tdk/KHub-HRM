"""Reviewed FAQs and conservative Vietnamese workflow intent matching."""

import re
import unicodedata

# Reviewed workflows with internal references to the packaged handbook.
FAQ = {
    "tạo ca": "Ca làm, nhu cầu nhân sự và lịch nháp",
    "đăng ký ca": "Đăng ký ca và thời gian rảnh",
    "đổi ca": "Đổi ca",
    "xin nghỉ phép": "Nghỉ phép và hạn mức",
    "chấm công": "Chấm công và theo dõi ngày làm việc",
    "công bố lịch": "Kiểm tra, công bố và xem lịch cá nhân",
    "bổ sung công": "Chấm công: đề nghị bổ sung và lịch sử",
}
STEPS = {
    "tạo ca": [
        "Mở **Danh mục** → **Ca làm việc**. Nếu chưa có tuần làm việc, chọn **Tạo tuần** rồi nhập ngày bắt đầu (thứ Hai) và hạn đăng ký.",
        "Bấm **Tạo ca** và nhập **Tên ca**, ví dụ Ca sáng.",
        "Chọn **Bắt đầu** và **Kết thúc** theo giờ Việt Nam. Nếu ca qua đêm, chọn ngày kết thúc là ngày hôm sau.",
        "Trong **Nhu cầu nhân sự**, nhập **Vị trí** và **Số người**. Chọn **Thêm vị trí** nếu cần.",
        "Kiểm tra lại rồi bấm **Tạo ca làm**.",
    ],
    "đăng ký ca": [
        "Mở **Đăng ký ca** và kiểm tra đợt đăng ký còn mở.",
        "Trong **Ca mở đăng ký**, xem ngày và giờ rồi bấm **Đăng ký** ở ca phù hợp.",
        "Kiểm tra nút chuyển thành **Đã đăng ký**. Sau khi quản lý công bố lịch, mở **Lịch của tôi** để xem ca được phân công.",
    ],
    "đổi ca": [
        "Mở **Lịch của tôi** và chọn ca đã công bố, chưa bắt đầu.",
        "Chọn đồng nghiệp rồi bấm **Xin đổi ca với** người đó.",
        "Chọn ca của đồng nghiệp và bấm **Gửi yêu cầu đổi ca**.",
        "Chờ đồng nghiệp đồng ý và quản lý duyệt. Kiểm tra lịch mới trước khi đổi ca.",
    ],
    "xin nghỉ phép": [
        "Mở **Nghỉ phép**, kiểm tra số dư và bấm **Xin nghỉ phép**.",
        "Chọn **Loại nghỉ**, chọn ngày trên lịch và nhập **Lý do**.",
        "Bấm **Gửi để phê duyệt** và theo dõi trạng thái yêu cầu.",
    ],
    "chấm công": [
        "Mở **Bảng chấm công của tôi** và kiểm tra ca đang làm.",
        "Chọn **Chấm công vào ca** khi bắt đầu. Làm theo yêu cầu xác minh của cơ sở nếu có.",
        "Khi kết thúc, chọn **Chấm công ra ca** và kiểm tra giờ đã ghi nhận.",
    ],
    "công bố lịch": [
        "Mở **Lịch làm việc**, chọn tuần cần công bố và chọn **Tạo bản nháp** nếu chưa có bản nháp.",
        "Hoàn tất phân công trong bản nháp rồi bấm **Kiểm tra**.",
        "Xử lý các lỗi, kiểm tra lại và bấm **Công bố lịch** khi đủ điều kiện.",
        "Đối chiếu lịch lần cuối rồi chọn **Xác nhận công bố**.",
    ],
    "bổ sung công": [
        "Mở **Chấm công** → **Yêu cầu** rồi chọn **Đề nghị bổ sung công**.",
        "Nhập thời gian làm thực tế, khoảng nghỉ, lý do và căn cứ kiểm tra.",
        "Bấm **Gửi yêu cầu kiểm tra** và theo dõi kết quả duyệt.",
    ],
}

# Each group describes the same action AND object. Extra qualifiers, negative
# forms, dates, cancellation and compound requests must fall through to RAG.
ACTIONS = {
    "đăng ký ca": (
        "đăng kí ca",
        "đăng ký ca làm việc",
        "đăng kí ca làm việc",
        "đăng ký lịch làm việc",
    ),
    "đổi ca": ("đổi ca làm việc", "gửi yêu cầu đổi ca", "hoán đổi ca"),
    "xin nghỉ phép": (
        "gửi yêu cầu nghỉ phép",
        "tạo đơn xin nghỉ phép",
        "gửi đơn nghỉ phép",
    ),
    "chấm công": ("ghi nhận chấm công", "chấm công theo ca"),
    "công bố lịch": (
        "công bố lịch làm việc",
        "tạo và công bố lịch làm việc",
        "xuất bản lịch làm việc",
    ),
    "bổ sung công": ("gửi đề nghị bổ sung công", "đề nghị bổ sung công thực"),
    "mời nhân viên": ("gửi lời mời nhân viên", "mời nhân viên vào cơ sở"),
    "tạo ca": ("tạo ca làm việc", "thêm ca làm việc"),
    "tạo bình chọn": ("tạo cuộc bình chọn", "lập bình chọn"),
    "giao việc": ("giao nhiệm vụ", "giao việc cho nhân viên"),
    "xem lịch cá nhân": ("xem lịch làm việc của tôi", "xem lịch của tôi"),
}
PREFIX = re.compile(
    r"^(?:(?:xin |vui lòng )?(?:hướng dẫn|chỉ)(?: cho)?(?: tôi| mình| em)?(?: cách)?|"
    r"(?:tôi|mình|em) (?:muốn|cần|phải|làm sao để)|cách|làm (?:sao|thế nào)(?: để)?|"
    r"quy trình|(?:hướng dẫn )?(?:các|từng) bước(?: để)?|làm thế nào để) "
)
SUFFIX = re.compile(
    r"(?: (?:trên|trong) khub)?(?: như thế nào| thế nào| ra sao| ở đâu| làm sao)?(?: ạ)?$"
)


def normalize(question):
    return " ".join(unicodedata.normalize("NFC", question).casefold().split()).rstrip(
        "?.!"
    )


def intent(question):
    question = re.sub(
        r"^(?:hướng dẫn|chỉ)(?: cho)?(?: tôi| mình| em)? (?:theo )?(?:từng|các) bước (?:để )?",
        "",
        question,
    )
    question = re.sub(
        r" (?:theo từng bước|từng bước|gồm những bước nào|có những bước nào|có mấy bước|gồm mấy bước)$",
        "",
        question,
    )
    action = SUFFIX.sub("", PREFIX.sub("", question))
    for name, synonyms in ACTIONS.items():
        if action == name or action in synonyms:
            return name
    return None


def fixed_answer(action, documents):
    section = FAQ.get(action)
    sources = [doc for doc in documents if doc["section"] == section]
    if len(sources) == 1:
        return dict(
            mode="faq",
            retrieval="guide",
            action=action,
            answer="\n".join(f"{i}. {step}" for i, step in enumerate(STEPS[action], 1)),
            sources=sources,
        )
    return None
