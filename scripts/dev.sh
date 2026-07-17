#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
source .venv/bin/activate 2>/dev/null || { echo "Run scripts/start.sh first."; exit 1; }
exec uvicorn app.main:app --host 0.0.0.0 --port 9482 --reload
