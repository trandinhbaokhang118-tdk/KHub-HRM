"""Reviewed FAQs and conservative Vietnamese workflow intent matching."""

import re
import unicodedata

# Answers are the actual approved guide sections, so citations never drift.
FAQ = {
    "đăng ký ca": "Đăng ký ca và thời gian rảnh",
    "đổi ca": "Đổi ca",
    "xin nghỉ phép": "Nghỉ phép và hạn mức",
    "chấm công": "Chấm công và theo dõi ngày làm việc",
    "công bố lịch": "Kiểm tra, công bố và xem lịch cá nhân",
    "bổ sung công": "Chấm công: đề nghị bổ sung và lịch sử",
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
    "công bố lịch": ("công bố lịch làm việc", "xuất bản lịch làm việc"),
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
    r"quy trình|các bước(?: để)?) "
)
SUFFIX = re.compile(
    r"(?: (?:trên|trong) khub)?(?: như thế nào| thế nào| ra sao| ở đâu| làm sao)?(?: ạ)?$"
)


def normalize(question):
    return " ".join(unicodedata.normalize("NFC", question).casefold().split()).rstrip(
        "?.!"
    )


def intent(question):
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
            mode="faq", retrieval="guide", answer=sources[0]["text"], sources=sources
        )
    return None
