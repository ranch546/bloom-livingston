#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if curl -s -o /dev/null --max-time 2 http://127.0.0.1:3000; then
  exit 0
fi
nohup npm run start > /tmp/bloom.log 2>&1 &
for _ in $(seq 1 45); do
  if curl -s -o /dev/null --max-time 2 http://127.0.0.1:3000; then
    exit 0
  fi
  sleep 2
done
echo "Bloom did not start" >&2
tail -n 80 /tmp/bloom.log >&2 || true
exit 1
