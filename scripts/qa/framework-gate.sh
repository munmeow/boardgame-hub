#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
case "${1:-fast}" in
  fast)
    npm run build
    node scripts/qa/framework-compliance.mjs
    node --test scripts/qa/framework-registration.test.mjs
    npm run test:framework
    npm run test:adapters
    npm run test:spl
    npm exec -w web -- vitest run
    npm run build:gemstone -w @boardgame-hub/server
    mapfile -t server_tests < <(find apps/server/test -type f -name '*.test.mjs' ! -name '*simulation*' | sort)
    node --test --test-concurrency=2 "${server_tests[@]}"
    if [[ -f scripts/scaffold-game.test.mjs ]]; then node --test scripts/scaffold-game.test.mjs; fi
    ;;
  simulations)
    npm run build:rail -w @boardgame-hub/server
    npm run simulate:rail -w @boardgame-hub/server
    npm run simulate:mosaic
    ;;
  *)
    echo 'Usage: bash scripts/qa/framework-gate.sh [fast|simulations]' >&2
    exit 2
    ;;
esac
