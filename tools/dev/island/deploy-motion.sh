#!/usr/bin/env bash
# Deploy step (pages.yml, after sealed-clips.sh open and build.py, run in each tree): gives the campaign map's soldiers the same baked
# Mixamo walk the Wardens use in raids, written to dist/island/assets/models/soldier-motion.json (never committed). Without the opened
# clips it does nothing and the map keeps Claudov's procedural walk. Needs Node 22; installs Playwright and Chromium when missing.
#   bash tools/dev/island/deploy-motion.sh
set -euo pipefail
cd "$(dirname "$0")/../../.."
if [[ ! -f assets/anim/clips.json || ! -d dist/island ]]; then echo "island motion: skipped (no opened clips or no dist/island)"; exit 0; fi
if ! node -e "require('playwright')" 2>/dev/null; then
  PW="${RUNNER_TEMP:-/tmp}/loya-playwright"
  if [[ ! -d "$PW/node_modules/playwright" ]]; then
    npm install --prefix "$PW" --no-audit --no-fund playwright >/dev/null
    "$PW/node_modules/.bin/playwright" install --with-deps chromium >/dev/null
  fi
  export NODE_PATH="$PW/node_modules"
fi
node tools/dev/island/bake-soldiers.mjs --clips || echo "::warning::island motion: bake failed, the map keeps the procedural walk"
