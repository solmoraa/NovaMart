#!/usr/bin/env bash
set -euo pipefail

export PORT="${PORT:-10000}"
envsubst '${PORT}' </app/render/nginx.conf.template >/etc/nginx/conf.d/novamart.conf
nginx -t

python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 &
backend_pid=$!
python /app/render/mcp_entry.py &
mcp_pid=$!
nginx -g 'daemon off;' &
nginx_pid=$!

cleanup() {
    kill "$backend_pid" "$mcp_pid" "$nginx_pid" 2>/dev/null || true
    wait "$backend_pid" "$mcp_pid" "$nginx_pid" 2>/dev/null || true
}
trap cleanup EXIT
trap 'exit 0' TERM INT

wait -n "$backend_pid" "$mcp_pid" "$nginx_pid"
