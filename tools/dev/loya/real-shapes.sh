#!/bin/bash
# LoYa: one layout for every soldier (89v) against the old way (?shapes=0) on a real graphics card, in turns, on one core and on two. About 15 minutes.
# On two cores this shows the page's own part only: the second core always has the new layout.
# bash real-shapes.sh [outdir]   env: REPS=3 BATTLES=suburbs,crossroads SECS=30 URL (the site). Hidden, muted Chrome, through real-battle.mjs beside it.
cd "$(dirname "$0")" || exit 1
out=${1:-shapes-out} site=${URL:-https://vincentdn.github.io/liberation-of-yantis/beta/index.html}
for r in $(seq 1 "${REPS:-3}"); do for core in 0 1; do for shapes in 1 0; do
  d="$out/core2-$core/shapes-$shapes/$r"; mkdir -p "$d"
  URL="$site?core2=$core&shapes=$shapes" BATTLES=${BATTLES:-suburbs,crossroads} SIZES=huge SCREENS=1080 SECS=${SECS:-30} node real-battle.mjs "$d" 2>&1 | tee "$d/log.txt"
done; done; done
