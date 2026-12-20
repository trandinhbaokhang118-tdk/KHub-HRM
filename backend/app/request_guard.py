"""Bound actual streamed bodies before JSON parsing, including chunked requests."""

import asyncio
import jwt
import time
from uuid import uuid4
from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.concurrency import run_in_threadpool
from starlette.datastructures import MutableHeaders
from fastapi import HTTPException
from .security import decode_access_token
from .rate_limit import limiter, client_address
from .config import API_RATE_LIMIT, AUTH_ORIGINS


def read_quota(request):
    # Group reads across sessions by signed subject. Endpoint authorization
    # still checks the live session, role, branch and object permissions.
    if request.method == "GET" and not request.url.path.startswith("/api/v1/auth/"):
        auth = request.headers.get("authorization", "")
        if auth.startswith("Bearer "):
            try:
                subject = decode_access_token(auth[7:])["sub"]
                if isinstance(subject, str) and subject:
                    return "api-read-user", subject
            except (jwt.InvalidTokenError, ValueError, TypeError, OverflowError):
                pass
    return "api-ip", client_address(request)


class RequestGuard:
    def __init__(self, app, max_body=1_000_000, timeout=10):
        self.app, self.max_body, self.timeout = app, max_body, timeout

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        async def secure_send(message):
            if message["type"] == "http.response.start":
                headers = MutableHeaders(scope=message)
                headers["Cache-Control"] = "no-store"
                headers["X-Content-Type-Options"] = "nosniff"
                headers["X-Frame-Options"] = "DENY"
                headers.setdefault("X-Request-ID", str(uuid4()))
                # Guard responses precede CORSMiddleware; expose errors only to our UI.
                origin = request.headers.get("origin")
                if origin is not None and origin in AUTH_ORIGINS:
                    headers.setdefault("Access-Control-Allow-Origin", origin)
                    headers.setdefault("Access-Control-Allow-Credentials", "true")
                    headers.add_vary_header("Origin")
                    headers["Access-Control-Expose-Headers"] = (
                        "Retry-After, X-Request-ID"
                    )
            await send(message)

        async def reject(status, message, headers=None):
            await JSONResponse(
                {"code": f"HTTP_{status}", "message": message},
                status_code=status,
                headers=headers,
            )(scope, receive, secure_send)

        request = Request(scope)
        raw_headers = scope.get("headers", [])
        if (
            len(raw_headers) > 100
            or sum(len(k) + len(v) for k, v in raw_headers) > 32768
            or any(len(v) > 8192 for _, v in raw_headers)
        ):
            return await reject(431, "Header yêu cầu quá lớn.")
        if (
            len(scope.get("query_string", b"")) > 4096
            or len(scope.get("path", "")) > 2048
        ):
            return await reject(414, "Địa chỉ yêu cầu quá dài.")
        lengths = request.headers.getlist("content-length")
        if len(lengths) > 1 or (lengths and not lengths[0].isdigit()):
            return await reject(400, "Content-Length không hợp lệ.")
        if lengths and (len(lengths[0]) > 12 or int(lengths[0]) > self.max_body):
            return await reject(413, "Request quá lớn.")
        if scope["path"].startswith("/api/v1/"):
            try:
                await run_in_threadpool(
                    limiter.check, *read_quota(request), API_RATE_LIMIT
                )
            except HTTPException as exc:
                return await reject(exc.status_code, exc.detail, exc.headers)
        chunks, count = [], 0
        deadline = time.monotonic() + self.timeout
        while True:
            try:
                message = await asyncio.wait_for(
                    receive(), timeout=max(0.001, deadline - time.monotonic())
                )
            except asyncio.TimeoutError:
                return await reject(408, "Hết thời gian nhận dữ liệu.")
            if message["type"] == "http.disconnect":
                return
            chunk = message.get("body", b"")
            count += len(chunk)
            if count > self.max_body:
                return await reject(413, "Request quá lớn.")
            chunks.append(chunk)
            if not message.get("more_body", False):
                break
        if (
            count
            and request.headers.get("content-type", "").split(";", 1)[0].strip().lower()
            != "application/json"
        ):
            return await reject(415, "Endpoint này chỉ nhận dữ liệu JSON.")
        body = b"".join(chunks)
        consumed = False

        async def replay():
            nonlocal consumed
            if not consumed:
                consumed = True
                return {"type": "http.request", "body": body, "more_body": False}
            return await receive()

        await self.app(scope, replay, secure_send)
