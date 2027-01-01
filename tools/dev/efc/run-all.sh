#!/usr/bin/env bash
# Builds the game and runs every Escape From Claudov check. Run from the repo root: bash tools/dev/efc/run-all.sh
# Needs Python 3, Node and Playwright with Chromium. Over two hours in one go with software rendering: CI splits it (EFC_SHARD below).
export NODE_PATH="${NODE_PATH:-/opt/node22/lib/node_modules}"
fail=0
failed=()
test_number=0
if [ -n "${EFC_TEST_LOG_DIR:-}" ]; then mkdir -p "$EFC_TEST_LOG_DIR" || exit 1; fi
# EFC_SHARD=i/n (CI): this run takes every n-th check from the i-th (0-based); the build always runs (checks.yml runs n shards side by side)
shard_i=-1; shard_n=1
if [ -n "${EFC_SHARD:-}" ]; then shard_i=${EFC_SHARD%/*}; shard_n=${EFC_SHARD#*/}; fi
run() {
  test_number=$((test_number + 1))
  if [ "$shard_i" -ge 0 ] && [ "$*" != "python3 build.py" ] && [ $(( (test_number - 2) % shard_n )) -ne "$shard_i" ]; then return; fi
  # EFC_ONLY=pattern: only the checks whose command matches it (and the build)
  if [ -n "${EFC_ONLY:-}" ] && [ "$*" != "python3 build.py" ] && ! grep -qE -- "$EFC_ONLY" <<< "$*"; then return; fi
  echo "### $*"
  local log=/tmp/efc-run.log
  if [ -n "${EFC_TEST_LOG_DIR:-}" ]; then log="$EFC_TEST_LOG_DIR/$test_number.log"; fi
  # one test may not hold the whole run: EFC_TEST_TIMEOUT seconds each (default 15 min; the slowest check takes about 3 min since 16 Dec)
  if timeout --kill-after=20 "${EFC_TEST_TIMEOUT:-900}" "$@" > "$log" 2>&1; then tail -1 "$log"; return; fi
  grep -vE "^\s+at " "$log" | tail -25; fail=1
  # Once more, only to say what kind of failure it is; it counts as failed either way. Tests play the same raids every time (harness.mjs, EFC_SEED)
  if timeout --kill-after=20 "${EFC_TEST_TIMEOUT:-900}" "$@" > "${log%.log}-again.log" 2>&1; then failed+=("$* (passed the second time: it depends on time or chance)"); else failed+=("$*"); fi
  echo "FAILED: ${failed[-1]}"
}
run python3 build.py
# Some tests need the game over HTTP (the workbench iframe, the #bench route). CI sets EFC_TEST_URL; locally, serve dist/ here.
if [ -z "${EFC_TEST_URL:-}" ]; then
  python3 -m http.server 8231 --bind 127.0.0.1 --directory dist > /dev/null 2>&1 &
  efc_server_pid=$!
  trap 'kill "$efc_server_pid" 2>/dev/null' EXIT
  export EFC_TEST_URL=http://127.0.0.1:8231/
  sleep 1
fi
run python3 tools/dev/check_decl.py
run python3 tools/dev/loya/check-overrides.py
run python3 tools/dev/loya/check-release.py
run python3 tools/dev/check_i18n.py
run node tools/dev/loya/check-dist.mjs dist
run node tools/dev/efc/smoke.mjs
run env MODE=raid MAP=claudov node tools/dev/efc/smoke.mjs
run node tools/dev/efc/test-items.mjs
run node tools/dev/efc/test-world.mjs
run node tools/dev/efc/test-raid.mjs
run node tools/dev/efc/test-warden.mjs
run node tools/dev/efc/test-ui.mjs
run node tools/dev/efc/test-fonts.mjs
run node tools/dev/efc/test-loya-english.mjs
run node tools/dev/efc/test-inventory-layout.mjs
run node tools/dev/efc/test-grid-placement.mjs
run node tools/dev/efc/test-inventory-keys.mjs
run node tools/dev/efc/test-inventory-drag.mjs
run node tools/dev/efc/test-loya-container-ui.mjs
run node tools/dev/efc/test-weapon-check.mjs
run node tools/dev/efc/test-panel-event.mjs
run node tools/dev/efc/test-thumbs.mjs
run node tools/dev/efc/test-sounds.mjs
run node tools/dev/efc/test-wounds.mjs
run node tools/dev/efc/test-pain.mjs
run node tools/dev/efc/test-bark-voice.mjs
run node tools/dev/efc/test-spaces.mjs
run node tools/dev/efc/test-slapback.mjs
run node tools/dev/efc/test-gunfire.mjs
run node tools/dev/efc/test-mix.mjs
run node tools/dev/efc/test-hdr.mjs
run node tools/dev/efc/test-lens.mjs
run node tools/dev/efc/test-lens-vignette.mjs
run node tools/dev/efc/test-bodycam-hud.mjs
run node tools/dev/efc/test-shot-fx.mjs
run node tools/dev/efc/test-recoil-v4r.mjs
run node tools/dev/efc/test-vm-poses.mjs
run node tools/dev/efc/test-flash.mjs
run node tools/dev/efc/test-free-look.mjs
run node tools/dev/efc/test-c21-page.mjs
run node tools/dev/efc/test-own-shot.mjs
run node tools/dev/efc/test-slowmo.mjs
run node tools/dev/efc/test-fire-modes.mjs
run node tools/dev/efc/test-slowmo-net.mjs
run node tools/dev/efc/test-bench.mjs
run node tools/dev/efc/test-artlab.mjs
run node tools/dev/efc/test-sks.mjs
run node tools/dev/efc/test-mosin.mjs
run node tools/dev/efc/test-warden-pace.mjs
run node tools/dev/efc/test-warden-outfits.mjs
run node tools/dev/efc/test-loya-far-bodies.mjs
run node tools/dev/efc/test-loya-feet.mjs
run node tools/dev/efc/test-lean.mjs
run node tools/dev/efc/test-music.mjs
run node tools/dev/efc/test-map.mjs
run node tools/dev/efc/test-insert-start.mjs
run node tools/dev/efc/test-simoun-raid.mjs
run node tools/dev/efc/test-yantov-centre.mjs
run node tools/dev/efc/test-yantov-city.mjs
run node tools/dev/efc/test-yantov-harbour.mjs
run node tools/dev/efc/test-loya-harbour-edge.mjs
run node tools/dev/efc/test-yantov-quarry.mjs
run node tools/dev/efc/test-loya-elatos.mjs
run node tools/dev/efc/test-loya-u33-solid.mjs
run node tools/dev/efc/test-yantov-hill.mjs
run node tools/dev/efc/test-yantov-oldtown.mjs
run node tools/dev/efc/test-yantov-holes.mjs
run node tools/dev/efc/test-yantov-suburbs.mjs
run node tools/dev/efc/test-yantov-station.mjs
run node tools/dev/efc/test-yantov-solid.mjs
run node tools/dev/efc/test-loya-u34-solid.mjs
run node tools/dev/efc/test-loya-see-through.mjs
run node tools/dev/efc/map-starts.mjs lotissement,givre,tephra,sable
run node tools/dev/efc/test-loya-districts.mjs
run node tools/dev/efc/test-spawns.mjs
run node tools/dev/efc/test-operator.mjs
run node tools/dev/efc/test-weaponmods.mjs
run node tools/dev/efc/test-loya-ak.mjs
run node tools/dev/efc/test-loya-ak-combos.mjs
run node tools/dev/efc/test-loya-guns.mjs
run node tools/dev/efc/test-loya-allguns.mjs
run node tools/dev/efc/test-loya-gun-combos.mjs 1/4
run node tools/dev/efc/test-loya-gun-combos.mjs 2/4
run node tools/dev/efc/test-loya-gun-combos.mjs 3/4
run node tools/dev/efc/test-loya-gun-combos.mjs 4/4
run node tools/dev/efc/test-loya-muzzle-end.mjs
run node tools/dev/efc/test-loya-gun-places.mjs
run node tools/dev/efc/test-loya-m16.mjs
run node tools/dev/efc/test-loya-draco.mjs
run node tools/dev/efc/test-loya-hands.mjs
run node tools/dev/efc/test-loya-hands-parts.mjs 1/4
run node tools/dev/efc/test-loya-hands-parts.mjs 2/4
run node tools/dev/efc/test-loya-hands-parts.mjs 3/4
run node tools/dev/efc/test-loya-hands-parts.mjs 4/4
run node tools/dev/efc/test-loya-reload-parts.mjs 1/4
run node tools/dev/efc/test-loya-reload-parts.mjs 2/4
run node tools/dev/efc/test-loya-reload-parts.mjs 3/4
run node tools/dev/efc/test-loya-reload-parts.mjs 4/4
run node tools/dev/efc/test-loya-reload-angle.mjs
run node tools/dev/efc/sight-check.mjs all --jobs=2
run node tools/dev/efc/sight-check.mjs optics --part=1/3 --jobs=2
run node tools/dev/efc/sight-check.mjs optics --part=2/3 --jobs=2
run node tools/dev/efc/sight-check.mjs optics --part=3/3 --jobs=2
run node tools/dev/efc/test-loya-bench3d.mjs
run node tools/dev/efc/test-loya-rails.mjs
run node tools/dev/efc/test-loya-escalation.mjs
run node tools/dev/efc/test-loya-radio-cut.mjs
for m in simoun meltem lotissement embruns givre floreal tephra sable outpost roadblock village elatos river; do run node tools/dev/efc/test-loya-radio-cut.mjs $m; done
run node tools/dev/efc/test-loya-radio-operator.mjs
run node tools/dev/efc/test-loya-heavies.mjs
run node tools/dev/efc/test-loya-leaves.mjs claudov simoun village floreal lotissement elatos
run node tools/dev/efc/test-loya-captions.mjs
run node tools/dev/efc/test-loya-night.mjs
run node tools/dev/efc/test-loya-weather.mjs
run node tools/dev/efc/test-loya-molotov.mjs
run node tools/dev/loya/test-lazy-load.mjs
run node tools/dev/efc/test-loya-ragdoll-nan.mjs
run node tools/dev/efc/test-loya-s50-stutter.mjs
run node tools/dev/efc/test-loya-action-stutter.mjs
run node tools/dev/efc/test-loya-sound-ready.mjs
run node tools/dev/efc/test-loya-shader-warm.mjs
run env MINES=1 node tools/dev/efc/test-loya-shader-warm.mjs
run env MAP=roadblock node tools/dev/efc/test-loya-shader-warm.mjs
run node tools/dev/efc/test-loya-loadfill.mjs
run node tools/dev/efc/test-loya-ahead.mjs
run node tools/dev/efc/test-loya-kitload.mjs
run node tools/dev/efc/test-live-tries.mjs
run node tools/dev/efc/test-loya-crowd-cost.mjs
run node tools/dev/efc/test-loya-scene-cost.mjs
run node tools/dev/efc/test-loya-shapes.mjs
run node tools/dev/efc/test-loya-far-men.mjs
run node tools/dev/efc/test-loya-lowcost.mjs
run node tools/dev/efc/test-loya-ease.mjs
run node tools/dev/efc/test-loya-order.mjs
run node tools/dev/efc/test-loya-mapcells.mjs
run node tools/dev/efc/test-loya-litter.mjs
run node tools/dev/efc/test-loya-readback.mjs
run node tools/dev/efc/test-loya-behind.mjs
run node tools/dev/efc/test-loya-slow-moments.mjs
run node tools/dev/efc/test-loya-caption-reads.mjs
run node tools/dev/efc/test-loya-old-thumbs.mjs
run node tools/dev/efc/test-loya-op-loot.mjs
run node tools/dev/efc/test-loya-ammo-home.mjs
run node tools/dev/efc/test-loya-objective.mjs
run node tools/dev/efc/test-loya-extras.mjs
run node tools/dev/efc/test-loya-felt.mjs
run node tools/dev/efc/test-loya-met.mjs
run node tools/dev/efc/test-loya-patrol.mjs
run node tools/dev/efc/test-loya-cache-maps.mjs
run node tools/dev/efc/test-loya-cargo-news.mjs
run node tools/dev/efc/test-loya-class-reach.mjs
run node tools/dev/efc/test-loya-part-loot.mjs
run node tools/dev/efc/test-loya-bench-numbers.mjs
run node tools/dev/efc/test-loya-odds-switch.mjs
run node tools/dev/efc/test-loya-random-builds.mjs
run node tools/dev/efc/test-loya-part-thumbs.mjs
run node tools/dev/efc/test-loya-convoy-light.mjs
run node tools/dev/efc/test-range-signs.mjs
run node tools/dev/efc/test-loya-exec-horror.mjs
run node tools/dev/efc/test-loya-exec-stuck.mjs
run node tools/dev/efc/test-loya-paths.mjs
run node tools/dev/efc/test-loya-look-decode.mjs
run node tools/dev/efc/test-loya-title-rules.mjs
run node tools/dev/efc/test-loya-belief.mjs
run node tools/dev/efc/test-loya-music-mix.mjs
run node tools/dev/efc/test-loya-missing-voice.mjs
run node tools/dev/efc/test-loya-raid-songs.mjs
run node tools/dev/island/test-names.mjs dist
run node tools/dev/island/test-freedom.mjs dist
run node tools/dev/island/test-districts.mjs dist
run node tools/dev/island/test-counterattack.mjs dist
run node tools/dev/island/test-convoy-road.mjs
run node tools/dev/island/test-map-rest.mjs
run node tools/dev/island/test-counter-pace.mjs
run node tools/dev/island/test-felt.mjs
run node tools/dev/island/test-relief.mjs
run node tools/dev/island/test-auto-supplies.mjs
run node tools/dev/island/test-band-looks.mjs
run node tools/dev/island/test-people-names.mjs
run node tools/dev/island/test-island-notices.mjs dist
run node tools/dev/island/test-island-dialogs.mjs dist
run node tools/dev/island/test-village-services.mjs dist
run node tools/dev/island/test-travel.mjs dist
run node tools/dev/island/test-map-marks.mjs dist
run node tools/dev/island/test-island-names.mjs dist
run node tools/dev/island/test-war.mjs dist
run node tools/dev/island/test-homecoming.mjs dist
run node tools/dev/island/test-ahead.mjs dist
run node tools/dev/loya/test-glb-pack.mjs
run node tools/dev/island/test-raid-report.mjs dist
run node tools/dev/island/test-scout.mjs dist
run node tools/dev/island/test-standard.mjs dist
run node tools/dev/island/test-volunteers.mjs dist
run node tools/dev/island/test-playtest-fixes.mjs dist
run node tools/dev/island/test-saves.mjs dist
run node tools/dev/island/test-fallen.mjs dist
run node tools/dev/island/test-moods.mjs dist
run node tools/dev/island/test-ending.mjs dist
run node tools/dev/island/test-map-soldiers.mjs
run node tools/dev/island/test-old-saves.mjs dist
run node tools/dev/island/test-save-rescue.mjs dist
run node tools/dev/island/test-broken-saves.mjs dist
run node tools/dev/island/test-perks.mjs
run node tools/dev/island/test-first-hour.mjs dist
run node tools/dev/efc/test-loya-first-raid.mjs
run node tools/dev/island/test-campaign-soak.mjs
run node tools/dev/island/test-yantov.mjs
run node tools/dev/island/test-large.mjs
run node tools/dev/island/test-scatter.mjs dist
run node tools/dev/island/test-camp.mjs dist
run node tools/dev/island/test-camp-hunt.mjs dist
run node tools/dev/island/test-rumours.mjs
run node tools/dev/island/test-walk-camp.mjs dist
run node tools/dev/island/test-music.mjs dist
run node tools/dev/efc/test-loya-imperial.mjs
run node tools/dev/efc/test-loya-keyboard.mjs
# every island panel, card and banner at the five window sizes, then with Tab (layout audit, no pictures)
run env SHOTS=0 PART=cards,band node tools/dev/island/island-screens.mjs /tmp/island-screens
run env SHOTS=0 PART=fight,end node tools/dev/island/island-screens.mjs /tmp/island-screens
run env SHOTS=0 PART=map node tools/dev/island/island-screens.mjs /tmp/island-screens
run env SHOTS=0 PART=kit,save,people node tools/dev/island/island-screens.mjs /tmp/island-screens
run node tools/dev/efc/test-loya-no-stripes.mjs
run node tools/dev/efc/test-loya-reduced-motion.mjs
run node tools/dev/efc/test-loya-scrollbars.mjs
run node tools/dev/efc/test-console-clean.mjs
run node tools/dev/efc/test-loya-packs.mjs
run node tools/dev/loya/test-updates.mjs
run node tools/dev/efc/test-loya-operator-canvas.mjs
run node tools/dev/loya/test-old-saves.mjs
run node tools/dev/efc/test-loya-kill-skull.mjs
run node tools/dev/efc/test-loya-check-osd.mjs
run node tools/dev/efc/test-loya-lockprompt.mjs
run node tools/dev/efc/test-loya-mouse-back.mjs
run node tools/dev/efc/test-loya-focus.mjs
run node tools/dev/efc/test-loya-changelog.mjs
run node tools/dev/efc/test-loya-broken-settings.mjs
run node tools/dev/efc/test-loya-sharp.mjs
run node tools/dev/loya/test-picker.mjs
run node tools/dev/loya/test-slice.mjs
run node tools/dev/loya/test-credit-line.mjs
run node tools/dev/loya/test-models-credits.mjs
run node tools/dev/loya/test-slice-loop.mjs
run node tools/dev/efc/test-partisan-rifles.mjs
run node tools/dev/efc/test-rpk-custom.mjs
run node tools/dev/efc/test-glbguns.mjs
run node tools/dev/efc/test-muzzle-tracers.mjs
run node tools/dev/efc/test-stg44.mjs
run node tools/dev/efc/test-preview-close.mjs
run node tools/dev/efc/test-simoun-sun.mjs
run node tools/dev/efc/test-reticle-lag.mjs
run node tools/dev/efc/test-loya-runner.mjs
run node tools/dev/efc/test-marksman.mjs
run node tools/dev/efc/test-migration.mjs
run node tools/dev/efc/test-container-collision.mjs
run node tools/dev/efc/test-iron-sight-kick.mjs
run node tools/dev/efc/test-bench-route.mjs
run env MAP=sable node tools/dev/efc/test-e2e.mjs
run env MAP=claudov node tools/dev/efc/test-e2e.mjs
run node tools/dev/efc/test-hit-react.mjs
run node tools/dev/efc/test-shield-warden.mjs
run node tools/dev/efc/test-shield-warden-net.mjs
run node tools/dev/efc/test-net.mjs
run node tools/dev/efc/test-e2e-net.mjs
run node tools/dev/efc/test-weapon-check-net.mjs
# Raid and AI (G18)
run node tools/dev/efc/test-bark-ai.mjs
run node tools/dev/efc/test-bark-captions.mjs
run node tools/dev/efc/test-barks.mjs
run node tools/dev/efc/test-downed.mjs
run node tools/dev/efc/test-gore-swap.mjs
run node tools/dev/efc/test-hitmarker.mjs
run node tools/dev/efc/test-lost-contact.mjs
run node tools/dev/efc/test-loya-bodycam.mjs
run node tools/dev/efc/test-loya-exec-far.mjs
run node tools/dev/efc/test-loya-gore.mjs
run node tools/dev/efc/test-loya-headshot.mjs
run node tools/dev/efc/test-loya-prone.mjs
run node tools/dev/efc/test-loya-spot.mjs
run node tools/dev/efc/test-loya-takedown.mjs
run node tools/dev/efc/test-loya-warden-dodge.mjs
run node tools/dev/efc/test-loya-warden-prone.mjs
run node tools/dev/efc/test-loya-warden-break.mjs
run node tools/dev/efc/test-loya-warden-bound.mjs
run node tools/dev/efc/test-loya-standing.mjs
run node tools/dev/efc/test-self-legs.mjs
run node tools/dev/efc/test-shield-exec.mjs
run node tools/dev/efc/test-shield-fit.mjs
run node tools/dev/efc/test-simoun-walls.mjs
# LoYa loop and screens (G19)
run node tools/dev/efc/test-bandage.mjs
run node tools/dev/efc/test-inv-foley.mjs
run node tools/dev/efc/test-inventory-carry.mjs
run node tools/dev/efc/test-loya-body-loot.mjs
run node tools/dev/efc/test-loya-convoy.mjs
run node tools/dev/efc/test-loya-convoy.mjs forest
run node tools/dev/loya/road-audit.mjs convoy 6
run node tools/dev/loya/road-audit.mjs forest 6 mine,seen,two
run node tools/dev/efc/test-loya-mines.mjs
run node tools/dev/efc/test-loya-mine-silent.mjs
run node tools/dev/efc/test-loya-mines.mjs forest
run node tools/dev/efc/test-loya-minefields.mjs roadblock claudov elatos
run node tools/dev/efc/test-loya-mines-ahead.mjs 1
run node tools/dev/efc/test-loya-mines-ahead.mjs 2
run node tools/dev/efc/test-loya-mines-ahead.mjs 3
run node tools/dev/efc/test-loya-halftrack.mjs
run node tools/dev/efc/test-loya-second-raid.mjs
run node tools/dev/efc/test-loya-intro.mjs
run node tools/dev/efc/test-loya-difficulty.mjs
run node tools/dev/efc/test-loya-gunship-range.mjs
run node tools/dev/efc/test-loya-gunship.mjs
run node tools/dev/efc/test-loya-inventory.mjs
run node tools/dev/efc/test-loya-levelup.mjs
run node tools/dev/efc/test-loya-listen.mjs
run node tools/dev/efc/test-loya-listen-way.mjs
run node tools/dev/efc/test-loya-loading.mjs
run node tools/dev/efc/test-loya-keys.mjs
run node tools/dev/efc/test-loya-missions.mjs
run node tools/dev/efc/test-loya-solid-things.mjs
run node tools/dev/efc/test-loya-missions.mjs convoy
run node tools/dev/efc/test-loya-missions.mjs roadblock
run node tools/dev/efc/test-loya-missions.mjs village
run node tools/dev/efc/test-loya-missions.mjs river
run node tools/dev/efc/test-loya-missions.mjs forest
run node tools/dev/efc/test-loya-operator.mjs
run node tools/dev/efc/test-loya-field-sounds.mjs
run node tools/dev/efc/test-loya-quick.mjs
run node tools/dev/efc/test-loya-radio-chatter.mjs
run node tools/dev/efc/test-loya-radio-mix.mjs
run node tools/dev/efc/test-loya-raid.mjs
run node tools/dev/efc/test-loya-recovery.mjs
run node tools/dev/efc/test-loya-slowmo.mjs
run node tools/dev/efc/test-magcheck.mjs
run node tools/dev/efc/test-minimal-hud.mjs
run node tools/dev/efc/test-search-foley.mjs
run node tools/dev/efc/test-steady-aim.mjs
# the Quick raid on every map, in four parts (one map takes up to a minute and a half)
run env QUICK_MAPS=0/2 node tools/dev/efc/test-loya-quick-men.mjs
run env QUICK_MAPS=1/2 node tools/dev/efc/test-loya-quick-men.mjs
run env QUICK_MAPS=0/4 node tools/dev/efc/test-loya-quick-maps.mjs
run env QUICK_MAPS=1/4 node tools/dev/efc/test-loya-quick-maps.mjs
run env QUICK_MAPS=2/4 node tools/dev/efc/test-loya-quick-maps.mjs
run env QUICK_MAPS=3/4 node tools/dev/efc/test-loya-quick-maps.mjs
# Range, operator flow and island (G20)
run node tools/dev/efc/test-range-fox.mjs
run node tools/dev/efc/test-loya-allies.mjs
run node tools/dev/efc/test-loya-war-talk.mjs
run node tools/dev/efc/test-loya-line-moments.mjs
run node tools/dev/efc/test-loya-camp-talk.mjs
run node tools/dev/efc/test-loya-armour.mjs
run node tools/dev/efc/test-loya-armour-models.mjs
run node tools/dev/efc/test-loya-village-props.mjs
run node tools/dev/efc/test-loya-city-volunteers.mjs
run node tools/dev/efc/test-loya-moods.mjs
run node tools/dev/efc/test-loya-defence.mjs
run node tools/dev/efc/test-loya-defence-maps.mjs claudov village simoun outpost embruns meltem
run node tools/dev/efc/test-loya-defence-maps.mjs floreal givre lotissement tephra sable
run node tools/dev/efc/test-loya-dug-in.mjs roadblock claudov village simoun outpost embruns
run node tools/dev/efc/test-loya-dug-in.mjs meltem floreal givre lotissement tephra sable
run node tools/dev/efc/test-loya-camp.mjs
run node tools/dev/efc/test-loya-camp-sites.mjs
run node tools/dev/efc/test-loya-compass.mjs
run node tools/dev/efc/test-loya-hilltop.mjs held
run node tools/dev/efc/test-loya-hilltop.mjs fallen
run node tools/dev/efc/test-loya-hilltop.mjs after
run node tools/dev/efc/test-loya-home.mjs
run node tools/dev/efc/test-loya-home-radio.mjs
run node tools/dev/efc/test-loya-home-sites.mjs
run node tools/dev/efc/test-loya-home-day.mjs
run node tools/dev/efc/test-loya-home-do.mjs
run node tools/dev/efc/test-loya-home-quick.mjs
run node tools/dev/efc/test-loya-prepared.mjs elatos claudov
run node tools/dev/efc/test-loya-prepared.mjs simoun convoy
run node tools/dev/efc/test-loya-prepared.mjs forest
run node tools/dev/efc/test-loya-response.mjs
run node tools/dev/efc/test-loya-ally-classes.mjs
run node tools/dev/efc/test-loya-loss.mjs
run node tools/dev/efc/test-loya-scout.mjs
run node tools/dev/efc/test-loya-soldier-drop.mjs
run node tools/dev/efc/test-loya-band-women.mjs
run node tools/dev/efc/test-loya-townsmen.mjs
run node tools/dev/efc/test-loya-pkm.mjs
run node tools/dev/efc/test-loya-spas12.mjs
run node tools/dev/efc/test-loya-letgo-rest.mjs
run node tools/dev/efc/test-loya-letgo.mjs
run node tools/dev/efc/test-loya-pause.mjs
run node tools/dev/efc/test-loya-scout-towns.mjs
run node tools/dev/efc/test-loya-standard.mjs
run node tools/dev/efc/test-loya-ally-rockets.mjs
run node tools/dev/efc/test-loya-ally-guns.mjs
run node tools/dev/efc/test-loya-ally-gear.mjs
run node tools/dev/efc/test-loya-ally-through.mjs
run node tools/dev/efc/test-loya-ally-passives.mjs
run node tools/dev/efc/test-loya-new-sounds.mjs
run node tools/dev/efc/test-loya-post-music.mjs
run node tools/dev/efc/test-loya-ally-cache.mjs
run node tools/dev/efc/test-loya-ally-works.mjs
run node tools/dev/efc/test-loya-ally-blasts.mjs
run node tools/dev/efc/test-loya-ally-moves.mjs
run node tools/dev/efc/test-loya-raid-manners.mjs
run node tools/dev/efc/test-loya-battles.mjs suburbs orion
run node tools/dev/efc/test-loya-battles.mjs crossroads marezha
run node tools/dev/efc/test-loya-battles.mjs ridge column
run node tools/dev/efc/test-loya-battles.mjs win
run node tools/dev/efc/test-loya-battle-hud.mjs
run node tools/dev/efc/test-loya-seahorse.mjs
run node tools/dev/efc/test-loya-large.mjs city
run node tools/dev/efc/test-loya-large.mjs fort hold
run node tools/dev/efc/test-loya-large.mjs column weak off
# on a second processor core (99zx to 99zz)
run node tools/dev/efc/test-loya-front.mjs draw
run node tools/dev/efc/test-loya-front.mjs defence
run node tools/dev/efc/test-loya-front.mjs alone
run node tools/dev/efc/test-loya-core2-on.mjs
run node tools/dev/efc/test-loya-fight-again.mjs
run node tools/dev/efc/test-loya-core2.mjs suburbs front
run node tools/dev/efc/test-loya-core2.mjs suburbs
run node tools/dev/efc/test-loya-core2.mjs column
run node tools/dev/efc/test-loya-core2-large.mjs city
run node tools/dev/efc/test-loya-core2-large.mjs hold
run node tools/dev/efc/test-loya-core2-raid.mjs roadblock '{"op":"checkpoint","response":3,"allies":[{"id":"a1","name":"Ivo","class":"insurgent","level":3}]}'
run node tools/dev/efc/test-loya-core2-raid.mjs convoy '{"op":"column","level":"convoy","response":2}'
run node tools/dev/efc/test-loya-core2-raid.mjs elatos '{"op":"ambush","level":"hilltop","prepared":true,"strength":16,"response":0}'
run node tools/dev/efc/test-range-kit.mjs
run node tools/dev/efc/test-range-leave.mjs
run node tools/dev/efc/test-range-steel.mjs
run node tools/dev/efc/test-range-tune.mjs
run node tools/dev/efc/test-range.mjs
run node tools/dev/loya/test-op-return.mjs
run node tools/dev/loya/test-changelog.mjs
run node tools/dev/loya/test-op-flow.mjs
run node tools/dev/loya/test-post-room.mjs
run node tools/dev/loya/test-play-person.mjs
run node tools/dev/loya/test-quick-operator.mjs
run node tools/dev/island/test-flow.mjs dist
run node tools/dev/island/test-island-sizes.mjs dist
run node tools/dev/island/test-opening.mjs dist
run node tools/dev/island/test-quick.mjs dist
run node tools/dev/island/test-allies.mjs
run node tools/dev/island/test-gear.mjs
run node tools/dev/island/test-prepared.mjs dist
run node tools/dev/island/test-victory.mjs dist
# The two pages on a build made the way /beta/ is (EFC_BETA_PAGES=1): makes its own build in a scratch folder
run node tools/dev/loya/test-pages-handoff.mjs
# Multiplayer, hidden in the demo but kept
run node tools/dev/efc/test-bark-voice-net.mjs
run node tools/dev/efc/test-magcheck-net.mjs
# Left out: loya/test-full-loop.mjs (10 minutes, run by hand before a promotion), loya/test-ab-review.mjs (needs an A/B build),
# efc/test-downed-net.mjs and efc/test-warden-cover.mjs (flaky, docs/loya/flaky-tests.md), efc/test-pp19.mjs (needs the opened weapon pack, which CI does not have),
# efc/test-menu-render.mjs (compares with the live Partisan site)
if [ $fail != 0 ]; then echo; echo "Failed:"; printf '  %s\n' "${failed[@]}"; fi
[ $fail = 0 ] && echo "ALL CHECKS PASSED" || echo "SOME CHECKS FAILED"
exit $fail
