#!/bin/sh
# Revive the TouchAwards preview. Idempotent: exit if already healthy.
if curl -sf -o /dev/null --max-time 2 http://127.0.0.1:8080/; then
  exit 0
fi
SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$SCRIPT_DIR" || exit 1
npm run dev > /tmp/touchline-dev.log 2>&1 &
exit 0
