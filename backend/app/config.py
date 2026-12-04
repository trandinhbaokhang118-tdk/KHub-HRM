import os
from pathlib import Path
from ipaddress import ip_network
from urllib.parse import urlsplit

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://khub_app:replace-with-app-runtime-password@127.0.0.1:55432/khub",
)
SECRET = os.getenv("JWT_SECRET", "")
ENV = os.getenv("APP_ENV", "development")
ORIGIN = os.getenv("APP_ORIGIN", "http://localhost:5173")
AUTH_ORIGINS = [ORIGIN]
if ENV == "development":
    for value in os.getenv("APP_DEV_ORIGINS", "").split(","):
        value = value.strip()
        if not value:
            continue
        parsed = urlsplit(value)
        if (
            parsed.scheme not in {"http", "https"}
            or not parsed.hostname
            or parsed.username is not None
            or parsed.password is not None
            or value != f"{parsed.scheme}://{parsed.netloc}"
            or "*" in value
        ):
            raise RuntimeError(
                "APP_DEV_ORIGINS chỉ nhận origin cụ thể, không có đường dẫn."
            )
        if value not in AUTH_ORIGINS:
            AUTH_ORIGINS.append(value)
if len(SECRET) < 32:
    raise RuntimeError(
        "JWT_SECRET phải có ít nhất 32 ký tự; tạo bằng secrets.token_urlsafe(48)."
    )
if ENV == "production" and not ORIGIN.startswith("https://"):
    raise RuntimeError("APP_ORIGIN production phải dùng HTTPS.")
if ENV == "production" and (
    SECRET.startswith("replace-") or not os.getenv("DATABASE_URL")
):
    raise RuntimeError(
        "Production cần DATABASE_URL và JWT_SECRET riêng, không dùng placeholder."
    )
AI_BASE_URL = os.getenv("AI_BASE_URL", "")
AI_API_KEY = os.getenv("AI_API_KEY", "")
AI_MODEL = os.getenv("AI_MODEL", "")
AI_PROVIDER_MODE = os.getenv("AI_PROVIDER_MODE", "legacy")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "")
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "")
if AI_PROVIDER_MODE not in {"legacy", "gemini_groq"}:
    raise RuntimeError("AI_PROVIDER_MODE must be legacy or gemini_groq")

REDIS_URL = os.getenv("REDIS_URL", "")
REDIS_USERNAME = os.getenv("REDIS_USERNAME", "app")
REDIS_PASSWORD = os.getenv("REDIS_PASSWORD", "")
if REDIS_URL and urlsplit(REDIS_URL).scheme not in {"redis", "rediss"}:
    raise RuntimeError("REDIS_URL chỉ nhận redis:// hoặc rediss://.")
REDIS_REQUIRED = (
    ENV == "production" or os.getenv("REDIS_REQUIRED", "false").lower() == "true"
)
REDIS_PREFIX = os.getenv("REDIS_PREFIX", "khub:")
if not REDIS_PREFIX.startswith("khub:") or len(REDIS_PREFIX) > 100:
    raise RuntimeError("REDIS_PREFIX phải bắt đầu bằng khub: và tối đa 100 ký tự.")
if ENV == "production" and (
    not REDIS_URL or len(REDIS_PASSWORD) < 32 or REDIS_PASSWORD.startswith("replace-")
):
    raise RuntimeError(
        "Production cần Redis riêng và REDIS_PASSWORD mạnh tối thiểu 32 ký tự."
    )
ALLOWED_HOSTS = [
    x.strip()
    for x in os.getenv("ALLOWED_HOSTS", "localhost,127.0.0.1,testserver").split(",")
    if x.strip()
]
if ENV == "production" and (not os.getenv("ALLOWED_HOSTS") or "*" in ALLOWED_HOSTS):
    raise RuntimeError("Production cần ALLOWED_HOSTS cụ thể; không dùng wildcard.")
TRUSTED_PROXY_NETWORKS = [
    x.strip() for x in os.getenv("TRUSTED_PROXY_NETWORKS", "").split(",") if x.strip()
]
for network in TRUSTED_PROXY_NETWORKS:
    ip_network(network)
API_RATE_LIMIT = int(os.getenv("API_RATE_LIMIT", "240"))
AUTH_IP_RATE_LIMIT = int(os.getenv("AUTH_IP_RATE_LIMIT", "60"))
DB_POOL_SIZE = int(os.getenv("DB_POOL_SIZE", "5"))
DB_MAX_OVERFLOW = int(os.getenv("DB_MAX_OVERFLOW", "5"))
DB_STATEMENT_TIMEOUT_MS = int(os.getenv("DB_STATEMENT_TIMEOUT_MS", "30000"))
DB_LOCK_TIMEOUT_MS = int(os.getenv("DB_LOCK_TIMEOUT_MS", "5000"))
DB_IDLE_TRANSACTION_TIMEOUT_MS = int(
    os.getenv("DB_IDLE_TRANSACTION_TIMEOUT_MS", "60000")
)
if not (
    1 <= API_RATE_LIMIT <= 10000
    and 1 <= AUTH_IP_RATE_LIMIT <= 1000
    and 1 <= DB_POOL_SIZE <= 50
    and 0 <= DB_MAX_OVERFLOW <= 50
    and 1000 <= DB_STATEMENT_TIMEOUT_MS <= 120000
    and 100 <= DB_LOCK_TIMEOUT_MS <= DB_STATEMENT_TIMEOUT_MS
    and 1000 <= DB_IDLE_TRANSACTION_TIMEOUT_MS <= 300000
):
    raise RuntimeError("Rate limit hoặc pool DB ngoài giới hạn cấu hình.")


MFA_PAUSE_FILE = Path(__file__).resolve().parents[2] / ".run" / "mfa-login-paused"


def mfa_login_required(role=None):
    """Reversible operator pause for admin preview; default remains enforced."""
    if (
        role == "admin"
        and os.getenv("ADMIN_MFA_TEMPORARILY_DISABLED", "false") == "true"
    ):
        return False
    return ENV != "development" or not MFA_PAUSE_FILE.is_file()
