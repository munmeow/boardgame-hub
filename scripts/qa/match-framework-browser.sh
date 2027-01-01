#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
test -f apps/web/dist/index.html
scratch="$(mktemp -d)"
PORT=3001 ROOM_DB_PATH="$scratch/rooms.sqlite" WEB_ORIGINS=http://localhost:4173 \
  node apps/server/src/index.mjs >"$scratch/server.log" 2>&1 & api=$!
python -m http.server 4173 --bind 127.0.0.1 --directory apps/web/dist >"$scratch/web.log" 2>&1 & web=$!
trap 'kill "$api" "$web" 2>/dev/null || true; rm -rf "$scratch"' EXIT
for attempt in {1..80}; do
  if curl --fail --silent http://localhost:3001/health >/dev/null &&
     curl --fail --silent http://localhost:4173/ >/dev/null; then
    timeout 240 python scripts/qa/match-framework-browser.py
    exit 0
  fi
  sleep .25
done
cat "$scratch/"*.log >&2
exit 1
