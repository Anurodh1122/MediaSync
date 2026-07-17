# syntax=docker/dockerfile:1.6
FROM python:3.12-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

# ffmpeg + ffprobe are the only system deps.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg mediainfo ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt ./
RUN pip install -r requirements.txt

COPY app ./app
COPY web ./web

# Volumes for persistent state.
VOLUME ["/app/media", "/app/cache", "/app/data"]

EXPOSE 9482

# Single worker: state lives in-process. Scale horizontally via shared rooms
# store (Redis) — see README.
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "9482", \
     "--proxy-headers", "--forwarded-allow-ips", "*"]
