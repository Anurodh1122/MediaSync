#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

PY=${PYTHON:-python3}
VENV=${VENV:-.venv}

if [[ ! -d "$VENV" ]]; then
  "$PY" -m venv "$VENV"
  "$VENV/bin/pip" install --upgrade pip
  "$VENV/bin/pip" install -r requirements.txt
fi

# shellcheck disable=SC1091
source "$VENV/bin/activate"

HOST=${MEDIA_SYNC_HOST:-0.0.0.0}
PORT=${MEDIA_SYNC_PORT:-9482}

exec uvicorn app.main:app --host "$HOST" --port "$PORT" "$@"
