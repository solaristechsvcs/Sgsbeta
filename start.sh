#!/bin/sh
set -eu
cd "$(dirname "$0")"
node setup.js
if ! node update.js; then
  echo "[SGS updater] Update unavailable; using last prepared release if present."
fi
if [ -f .sgs-releases/active/.ready ]; then
  exec node .sgs-releases/active/server.js
fi
echo "[SGS updater] No prepared release; starting installed local files."
npm install --omit=dev
exec node server.js
