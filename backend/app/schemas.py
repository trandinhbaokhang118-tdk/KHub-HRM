from datetime import date, datetime
import re
from typing import Annotated, ClassVar, Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

Name = Annotated[str, Field(min_length=1, max_length=120)]


class Schema(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=False)
    text_limits: ClassVar[dict[str, int | None]] = {}

    @field_validator("*", mode="before")
    @classmethod
    def safe_text(cls, value, info):
        def clean(item):
            if isinstance(item, str):
                if re.search(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", item):
                    raise ValueError("Không dùng ký tự điều khiển trong dữ liệu.")
                limit = cls.text_limits.get(info.field_name, 4000)
                if limit is not None and len(item) > limit:
                    raise ValueError(f"Nội dung văn bản vượt giới hạn {limit} ký tự.")
                # Passwords are opaque: preserve leading/trailing whitespace.
                return item if "password" in info.field_name else item.strip()
            if isinstance(item, dict):
                for key in item:
                    if isinstance(key, str) and (
                        len(key) > 4000
                        or re.search(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", key)
                    ):
                        raise ValueError("Khóa dữ liệu không hợp lệ.")
                return {key: clean(val) for key, val in item.items()}
            if isinstance(item, list):
                return [clean(val) for val in item]
            return item

        return clean(value)


class Login(Schema):
    login: Annotated[
        str, Field(min_length=1, max_length=120, pattern=r"^[A-Za-z0-9._@+\-]+$")
    ]
    password: Annotated[str, Field(min_length=1, max_length=128)]
    otp: str = Field(default="", max_length=64)


class Password(Schema):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=12, max_length=128)


class RegistrationPassword(Schema):
    password: str = Field(min_length=8, max_length=128)

    @field_validator("password")
    @classmethod
    def password_composition(cls, value):
        if not (
            any(c.isalpha() for c in value)
            and any(c.isdecimal() for c in value)
            and any(not c.isalnum() and not c.isspace() for c in value)
        ):
            raise ValueError(
                "Mật khẩu cần ít nhất 8 ký tự, có chữ, số và ký tự đặc biệt."
            )
        return value


class AccountRegister(RegistrationPassword):
    invitation: str = Field(min_length=32, max_length=128, pattern=r"^[A-Za-z0-9_-]+$")
    login: str = Field(min_length=3, max_length=120, pattern=r"^[A-Za-z0-9._@+\-]+$")


class OwnerRegister(RegistrationPassword):
    referral_code: str | None = Field(default=None,max_length=12)
    company_name: Name | None = None
    owner_name: Name | None = None

    login: str = Field(min_length=3, max_length=120, pattern=r"^[A-Za-z0-9._@+\-]+$")

    @field_validator("login")
    @classmethod
    def email_login(cls, value):
        if not re.fullmatch(
            r"[A-Za-z0-9._+\-]+@[A-Za-z0-9](?:[A-Za-z0-9\-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9\-]*[A-Za-z0-9])?)+",
            value,
        ):
            raise ValueError("Vui lòng nhập email hợp lệ.")
        return value.lower()


class Version(Schema):
    version: int = Field(ge=1)


class SkillLevel(Schema):
    skill_id: str
    level: int = Field(ge=1, le=5)


class EmployeeCreate(Schema):
    code: str = Field(min_length=1, max_length=40, pattern=r"^[A-Za-z0-9_-]+$")
    name: Name
    position: str = Field(default="Nhân viên", min_length=1, max_length=80)
    weekly_minutes: int = Field(default=2400, ge=60, le=10080)
    target_minutes: int = Field(default=1920, ge=60, le=10080)
    skills: list[SkillLevel] = Field(default_factory=list, max_length=50)
    login: str | None = Field(
        default=None, min_length=3, max_length=120, pattern=r"^[A-Za-z0-9._@+\-]+$"
    )
    password: str | None = Field(default=None, min_length=12, max_length=128)

    @model_validator(mode="after")
    def limits(self):
        if self.target_minutes > self.weekly_minutes:
            raise ValueError("Giờ mục tiêu không được vượt giới hạn tuần.")
        if bool(self.login) != bool(self.password):
            raise ValueError("Tài khoản và mật khẩu phải được nhập cùng nhau.")
        if len({s.skill_id for s in self.skills}) != len(self.skills):
            raise ValueError("Kỹ năng không được trùng.")
        return self


class EmployeeUpdate(EmployeeCreate):
    version: int = Field(ge=1)
    active: bool = True


class SkillCreate(Schema):
    name: str = Field(min_length=1, max_length=80)


class Interval(Schema):
    start_at: datetime
    end_at: datetime

    @field_validator("start_at", "end_at")
    @classmethod
    def aware(cls, value):
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("Thời gian phải có múi giờ.")
        if value.second or value.microsecond:
            raise ValueError("Thời gian phải có độ chính xác theo phút.")
        return value

    @model_validator(mode="after")
    def ordered(self):
        if self.end_at <= self.start_at:
            raise ValueError("Thời gian kết thúc phải sau bắt đầu.")
        return self


class PeriodCreate(Interval):
    deadline: datetime

    @field_validator("deadline")
    @classmethod
    def deadline_aware(cls, value):
        if value.tzinfo is None:
            raise ValueError("Deadline phải có múi giờ.")
        return value


class PeriodUpdate(Schema):
    registration_open: bool
    deadline: datetime
    revision: int


class RequirementCreate(Schema):
    position_id: str | None = Field(default=None, min_length=1, max_length=36)
    label: str = Field(min_length=1, max_length=80)
    headcount: int = Field(ge=1, le=50)
    skills: dict[str, Annotated[int, Field(ge=1, le=5)]] = Field(
        default_factory=dict, max_length=20
    )


class ShiftCreate(Interval):
    label: str = Field(min_length=1, max_length=80)
    requirements: list[RequirementCreate] = Field(min_length=1, max_length=10)


class ExtraShiftCreate(Interval):
    label: str = Field(min_length=1, max_length=80)
    employee_ids: set[str] = Field(min_length=1, max_length=50)
    overtime: bool = False
    work_time_mode: Literal["scheduled", "actual"] = "scheduled"


class ShiftUpdate(ShiftCreate):
    version: int = Field(ge=1)


class FixedShiftSettings(Schema):
    department_id: str | None = Field(default=None, min_length=1, max_length=36)
    break_start_minute: int | None = Field(default=None, ge=0, le=1439)
    break_end_minute: int | None = Field(default=None, ge=0, le=1439)
    late_grace_minutes: int = Field(default=0, ge=0, le=1439)
    early_grace_minutes: int = Field(default=0, ge=0, le=1439)
    require_checkout: bool = True
    overtime: bool = False
    work_time_mode: Literal["scheduled", "actual"] = "scheduled"
    sort_order: int = Field(default=1, ge=1, le=9999)
    active: bool = True


class TemplateCreate(Schema):
    settings: FixedShiftSettings = Field(default_factory=FixedShiftSettings)

    @model_validator(mode="after")
    def check_break_and_grace(self):
        settings = self.settings
        duration = (self.end_minute - self.start_minute) % 1440 or 1440
        start, end = settings.break_start_minute, settings.break_end_minute
        if start is not None or end is not None:
            if start is None or end is None:
                raise ValueError("Nhập đủ giờ bắt đầu và kết thúc nghỉ giữa ca.")
            offset = (start - self.start_minute) % 1440
            length = (end - start) % 1440
            if not 0 < length < duration or offset + length > duration:
                raise ValueError("Giờ nghỉ phải nằm trong ca và ngắn hơn ca.")
        if max(settings.late_grace_minutes, settings.early_grace_minutes) >= duration:
            raise ValueError("Số phút đi muộn hoặc về sớm phải nhỏ hơn thời lượng ca.")
        return self

    name: str = Field(min_length=1, max_length=80)
    start_minute: int = Field(ge=0, le=1439)
    end_minute: int = Field(ge=0, le=1439)
    requirements: list[RequirementCreate] = Field(min_length=1, max_length=10)


class TemplateUpdate(TemplateCreate):
    version: int = Field(ge=1)


class AvailabilityInput(Schema):
    intervals: list[Interval] = Field(max_length=100)
    revision: int = Field(ge=1)


class AssignInput(Version):
    employee_id: str
    requirement_id: str
    locked: bool = False


class ScheduleCopy(Schema):
    source_period_id: str = Field(min_length=1, max_length=64)
    department_id: str | None = Field(default=None, min_length=1, max_length=64)
    include_extra: bool = False


class AddShiftEmployees(Version):
    requirement_id: str
    employee_ids: set[str] = Field(min_length=1, max_length=50)


class PublishInput(Version):
    input_revision: int = Field(ge=1)


class SwapCreate(Schema):
    source_id: str
    target_id: str
    reason: str = Field(min_length=1, max_length=500)


class JobCreate(Version):
    diagnostic: bool = False


class PolicyUpdate(Schema):
    revision: int = Field(ge=1)
    rest_minutes: int = Field(ge=0, le=1440)
    daily_minutes: int = Field(ge=60, le=1440)


class RecommendationInput(Schema):
    schedule_id: str
    requirement_id: str


class EmployeeTermination(Schema):
    leave_date: date
    note: str = Field(default="", max_length=1000)
