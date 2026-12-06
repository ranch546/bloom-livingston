#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [ ! -f .env.local ]; then
  pw="$(openssl rand -base64 48 | tr -d '\n' | cut -c1-48)"
  printf 'SESSION_PASSWORD=%s\nAPP_URL=http://localhost:3000\n' "$pw" > .env.local
fi
npm install
npm run db:setup
npm run build
