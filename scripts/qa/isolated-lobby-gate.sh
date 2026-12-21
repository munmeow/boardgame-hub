#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
baseline="${1:?pass the prebuilt baseline dist directory}"
test -f "$baseline/index.html"
test -f apps/web/dist/index.html
scratch="$(mktemp -d)"
PORT=3001 ROOM_DB_PATH="$scratch/rooms.sqlite" WEB_ORIGINS=http://localhost:4173,http://localhost:4174 \
  node apps/server/src/index.mjs >"$scratch/server.log" 2>&1 & api=$!
python -m http.server 4174 --bind 127.0.0.1 --directory "$baseline" >"$scratch/baseline.log" 2>&1 & before=$!
python -m http.server 4173 --bind 127.0.0.1 --directory apps/web/dist >"$scratch/candidate.log" 2>&1 & after=$!
trap 'kill "$api" "$before" "$after" 2>/dev/null || true' EXIT
healthy=false
for attempt in {1..40}; do
  if curl --fail --silent http://localhost:3001/health >/dev/null &&
     curl --fail --silent http://localhost:4173/ >/dev/null &&
     curl --fail --silent http://localhost:4174/ >/dev/null; then
    healthy=true
    break
  fi
  sleep .25
done
if [[ "$healthy" != true ]]; then
  cat "$scratch/"*.log >&2
  exit 1
fi
timeout 150 python scripts/qa/phase3-lobbies.py
