from .privacy import require_privacy
from .password_email_reset import router as password_email_router
from .project_knowledge import router as project_knowledge_router
from .brand import router as brand_router
from .subscription_payments import router as subscription_payments_router
from .owner_email_verification import router as owner_email_router
from .owner_settings import router as owner_settings_router
from .platform_settings import router as platform_settings_router
from .employee_mobile import router as employee_mobile_router
from .support import router as support_router, admin_router as admin_support_router
from .admin_backup import router as admin_backup_router
from .admin_revenue import router as admin_revenue_router
from .admin_operations import router as admin_operations_router
from .admin_resources import router as admin_resources_router
from .admin_analytics import router as admin_analytics_router
from .swap_events import router as swap_events_router
import logging
import time
from contextlib import asynccontextmanager
from uuid import uuid4
from fastapi import FastAPI, Request, HTTPException, Depends
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError, OperationalError, TimeoutError as PoolTimeout
from .config import AUTH_ORIGINS, ENV, ALLOWED_HOSTS, REDIS_REQUIRED
from .cache import redis_client
from .request_guard import RequestGuard
from starlette.middleware.trustedhost import TrustedHostMiddleware
from redis import RedisError
from .db import engine
from .api import router
from .mobile_push import router as mobile_push_router
from .branches import router as branches_router
from .management import router as management_router
from .leave import router as leave_router
from .registration_qr import router as qr_router
from .staff_tasks import router as tasks_router
from .organizations import router as organizations_router
from .profiles import router as profiles_router
from .account_security import router as account_security_router
from .employee_records import router as employee_records_router
from .employee_mail import router as employee_mail_router
from .attendance import router as attendance_router
from .payroll import router as payroll_router
from .payroll_delivery import router as payroll_delivery_router
from .public_metrics import router as public_metrics_router
from .incidents import router as incidents_router
from .approvals import router as approvals_router
from .recruitment import router as recruitment_router
from .contracts import router as contracts_router
from .checkout_plans import router as checkout_plans_router
from .attendance_calendar import router as attendance_calendar_router
from .shift_requests import router as shift_requests_router
from .registration_settings import router as registration_settings_router
from .contract_records import router as contract_records_router
from .task_rules import router as task_rules_router
from .internal_posts import router as internal_posts_router
from .payroll_finance import router as payroll_finance_router
from .hr_reports import router as hr_reports_router
from .payroll_policy import router as payroll_policy_router
from .catalog import router as catalog_router
from .access_roles import router as access_roles_router
from .private_files import router as private_files_router
from .contract_documents import router as contract_documents_router
from .google_auth import router as google_auth_router
from .approval_workflows import router as approval_workflows_router
from .attendance_device import router as attendance_device_router


@asynccontextmanager
async def lifespan(app):
    if ENV == "production":
        with engine.connect() as conn:
            unsafe = conn.scalar(
                text(
                    "SELECT rolsuper OR rolcreatedb OR rolcreaterole "
                    "OR has_schema_privilege(current_user, 'public', 'CREATE') "
                    "OR has_table_privilege(current_user, 'alembic_version', 'INSERT,UPDATE,DELETE') "
                    "FROM pg_roles WHERE rolname = current_user"
                )
            )
            if unsafe is not False:
                raise RuntimeError(
                    "Production API cần role database runtime không có quyền DDL/quản trị/migration."
                )
    yield


app = FastAPI(
    title="KHub API",
    dependencies=[Depends(require_privacy)],
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs" if ENV != "production" else None,
    redoc_url=None,
    openapi_url=None if ENV == "production" else "/api/openapi.json",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=AUTH_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type", "Idempotency-Key", "X-Branch-ID", "X-Privacy-Acknowledgement"],
)
app.include_router(router)
app.include_router(project_knowledge_router)
app.include_router(subscription_payments_router)
app.include_router(brand_router)
app.include_router(owner_settings_router)
app.include_router(owner_email_router)
app.include_router(password_email_router)
app.include_router(admin_backup_router)
app.include_router(admin_revenue_router)
app.include_router(admin_resources_router)
app.include_router(admin_analytics_router)
app.include_router(swap_events_router)
app.include_router(mobile_push_router)
app.include_router(branches_router)
app.include_router(management_router)
app.include_router(leave_router)
app.include_router(qr_router)
app.include_router(private_files_router)
app.include_router(tasks_router)
app.include_router(incidents_router)
app.include_router(organizations_router)
app.include_router(profiles_router)
app.include_router(account_security_router)
app.include_router(employee_mail_router)
app.include_router(employee_records_router)
app.include_router(attendance_router)
app.include_router(payroll_delivery_router)
app.include_router(payroll_router)
app.include_router(employee_mobile_router)
app.include_router(support_router)
app.include_router(admin_support_router)
app.include_router(platform_settings_router)
app.include_router(admin_operations_router)
app.include_router(public_metrics_router)
app.include_router(approvals_router)
app.include_router(recruitment_router)
app.include_router(contracts_router)
app.include_router(attendance_calendar_router)
app.include_router(checkout_plans_router)
app.include_router(registration_settings_router)
app.include_router(shift_requests_router)
app.include_router(contract_records_router)
app.include_router(contract_documents_router)
app.include_router(google_auth_router)
app.include_router(approval_workflows_router)
app.include_router(task_rules_router)
app.include_router(internal_posts_router)
app.include_router(payroll_finance_router)
app.include_router(hr_reports_router)
app.include_router(payroll_policy_router)
app.include_router(catalog_router)
app.include_router(access_roles_router)
app.include_router(attendance_device_router)
log = logging.getLogger("khub")


@app.middleware("http")
async def request_metadata(request: Request, call_next):
    request.state.request_id = str(uuid4())
    start = time.monotonic()
    response = await call_next(request)
    response.headers["X-Request-ID"] = request.state.request_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Cache-Control"] = "no-store"
    log.info(
        "%s %s %s %.1fms request=%s",
        request.method,
        request.url.path,
        response.status_code,
        (time.monotonic() - start) * 1000,
        request.state.request_id,
    )
    return response


app.add_middleware(
    TrustedHostMiddleware, allowed_hosts=ALLOWED_HOSTS, www_redirect=False
)
app.add_middleware(RequestGuard)


@app.exception_handler(HTTPException)
async def http_error(request, exc):
    detail = exc.detail if isinstance(exc.detail, dict) else {"message": exc.detail}
    return JSONResponse(
        {
            "code": f"HTTP_{exc.status_code}",
            "request_id": getattr(request.state, "request_id", ""),
            **detail,
        },
        status_code=exc.status_code,
        headers=exc.headers,
    )


@app.exception_handler(RequestValidationError)
async def validation_error(request, exc):
    return JSONResponse(
        {
            "code": "VALIDATION",
            "message": "Vui lòng kiểm tra dữ liệu nhập.",
            "field_errors": [
                {"field": ".".join(str(x) for x in e["loc"][1:]), "message": e["msg"]}
                for e in exc.errors()
            ],
        },
        status_code=422,
    )


@app.exception_handler(IntegrityError)
async def integrity_error(request, exc):
    return JSONResponse(
        {
            "code": "CONFLICT",
            "message": "Dữ liệu trùng hoặc xung đột. Hãy kiểm tra và tải lại.",
            "request_id": getattr(request.state, "request_id", ""),
        },
        status_code=409,
    )


@app.exception_handler(Exception)
async def unexpected_error(request, exc):
    request_id = getattr(request.state, "request_id", "")
    # Never serialize exception repr/SQL parameters or request bodies to logs/client.
    log.error("Unhandled error type=%s request=%s", type(exc).__name__, request_id)
    return JSONResponse(
        {
            "code": "INTERNAL_ERROR",
            "message": "Có lỗi hệ thống. Vui lòng thử lại hoặc liên hệ quản lý với mã yêu cầu.",
            "request_id": request_id,
        },
        status_code=500,
    )


@app.exception_handler(OperationalError)
@app.exception_handler(PoolTimeout)
async def database_unavailable(request, exc):
    request_id = getattr(request.state, "request_id", "")
    log.error("Database unavailable type=%s request=%s", type(exc).__name__, request_id)
    return JSONResponse(
        {
            "code": "DATABASE_UNAVAILABLE",
            "message": "Dữ liệu đang bận hoặc tạm gián đoạn. Hãy tải lại trước khi thử lại thao tác.",
            "request_id": request_id,
        },
        status_code=503,
        headers={"Retry-After": "5", "Cache-Control": "no-store"},
    )


@app.get("/api/health")
def health():
    if REDIS_REQUIRED:
        try:
            client = redis_client()
            if client is None or not client.ping():
                raise HTTPException(503, "Redis chưa sẵn sàng.")
        except RedisError:
            raise HTTPException(503, "Redis chưa sẵn sàng.") from None
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
        conn.execute(text("SELECT version_num FROM alembic_version"))
    return {"status": "ok", "version": "1.0.0"}
