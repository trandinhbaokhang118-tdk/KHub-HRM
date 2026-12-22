FROM python:3.12.14-slim@sha256:f77ac9e44ae96ef2c90b8053ea08c31f8be030f824196b0ae4db6d462c84e51f
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PYTHONIOENCODING=utf-8
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
COPY backend/requirements.lock /app/backend/requirements.lock
COPY backend/harden_pillow.py /app/backend/harden_pillow.py
RUN pip install --no-cache-dir -r backend/requirements.lock && python backend/harden_pillow.py --remove && useradd --create-home --uid 10001 khub
COPY backend /app/backend
RUN chmod -R a+rX /app/backend
USER khub
RUN python backend/harden_pillow.py
CMD ["uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "8000", "--no-proxy-headers", "--limit-concurrency", "128", "--timeout-keep-alive", "5"]
