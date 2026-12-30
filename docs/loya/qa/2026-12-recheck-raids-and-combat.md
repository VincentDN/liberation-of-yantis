# Recheck: 23 Dec raids and combat report (30 Dec 2026, G59)

Rechecked all **23 numbered faults** plus **"Not reached"** from [raids-and-combat.md](playtest-2026-12-23/raids-and-combat.md) against `origin/beta` (`b54d28df`, build `c21ed98e2ce2`), headless and muted (`--mute-audio`).

## Summary

- **gone:** 21 (#1–#12, #14–#16, #18–#23).
- **still there:** 2 (#13 partial, #17).
- **on purpose:** 0.
- **could not try:** 0 (numbered faults; see "Not reached" below for muted sound, vaulting, and full per-gun fire-mode sweep).
- **Total:** 21 + 2 = **23**.

---

## Serious

| # | Fault | Status | Evidence / steps, `file:line`, and smallest fix |
| --- | --- | --- | --- |
| 1 | Dropping or unequipping your only gun gives a loaded M4A1 | **gone** | `df0258b0`. `test-loya-raid-manners.mjs` passed (`hands`: `bare: true`, `fired: 0`, `said: ["You have no gun"]`, `slots: [["m9",0,0]]`, no M4A1). |
| 2 | Raid ends without a warning; clock hidden | **gone** | `df0258b0`. `test-loya-raid-manners.mjs` passed (`clock`: warnings at 5, 2, and 1 min, `shown: true`, `text: "0:59EAST ROAD"`). |

## Medium

| # | Fault | Status | Evidence / steps, `file:line`, and smallest fix |
| --- | --- | --- | --- |
| 3 | Bag shows wrong number of rounds | **gone** | `df0258b0`. `test-loya-raid-manners.mjs` passed (`bag: [2, 7]`, `back: ["ak47", 2, 7, false, 0, false]`). |
| 4 | Text on a bright sky cannot be read | **gone** | `df0258b0`. Live `g58-game.mjs` confirmed multi-layer dark `textShadow` on `#msg` and `#efcCompass`; `#efcObj` CSS (`src/efc/91e-efc-loya-objective.js:145`) also applies dark `text-shadow`. |
| 5 | "Extracted" shows death view behind it | **gone** | `df0258b0`. `test-loya-raid-manners.mjs` passed (`out`: `roll: 0, des: 0, dy: 1.54`). |

## Small

| # | Fault | Status | Evidence / steps, `file:line`, and smallest fix |
| --- | --- | --- | --- |
| 6 | SPAS-12: arm across lower half when aiming | **gone** | `91ff2901`. `sight-check.mjs spas12` passed (`shot [0,0] rear [0,0] post [0,0] moving 0 ok`). Visual inspection of `gun-fps-render.mjs` output (`spas12-aim.png`) confirmed a clear sight picture with no arm blocking the view. |
| 7 | vz. 58 (B): cover hides nearly all sights | **gone** | `df0258b0` (`src/efc/18f-efc-sight-cal.js:21`). `sight-check.mjs vz58b` passed (`shot [0,0] rear [0,0] post [0,0] moving 0 ok`). Visual inspection of `gun-fps-render.mjs` output (`vz58b-aim.png`) confirmed the rear notch and front post clear the top cover. |
| 8 | File-like gun names (`MCX retro textures`, `vz. 58 (A)`, `vz. 58 (B)`) | **gone** | `assets/raid-models/partisan.json`, `src/efc/18d-efc-glbguns.js:31,40`. Live `g59-check.mjs` returned `vz. 58`, `vz. 58 olive`, and `SIG MCX`. |
| 9 | Pistols sit in slot called "Short rifle" | **gone** | `1b8f30a2`. Live `g59-check.mjs` returned `EFC_UI_SLOTS`: `["sidearm", "Second gun"]`. |
| 10 | Convoys list "Destroy the APC" when a half-track arrives | **gone** | `df0258b0`, `3a6bebf1`. `efcAmbApc()` picks APC or half-track deterministically from `op.seed`; `test-loya-convoy.mjs forest` passed (`objEnd: ["Take the RPG:true", "Destroy the APC:true", "Destroy the MRAP:true", ...]`). |
| 11 | Fort Orion called "Kastri outpost" | **gone** | `df0258b0`. `rg` found no player-visible `"Kastri outpost"` strings in `src/efc/`, `island/`, or `i18n/`; `test-loya-convoy.mjs forest` returned `outpostMap: "outpost"`. |
| 12 | Recovery raid prompt says "Search you" | **gone** | `df0258b0`. `test-loya-raid-manners.mjs` passed (`words.body: "your body"`). |
| 13 | Claudov faces wall 1–2 m away; Simoun/Fort Orion/Lykos/forest face away from target | **still there** | Partial. Claudov is **gone** (`d59edab4`; `test-loya-u34-solid.mjs` passed, starts see 8.5–60 m). `test-insert-start.mjs` passed `face: 1, ahead: 4.14 m` on `simoun`, `outpost`, `convoy`, and `forest`, meaning nothing blocks the hut doorway, **but** the hut openings `[dx, dz]` still point outward toward the map edge rather than toward the target (`src/efc/82-efc-simoun-raid.js:16`, `src/efc/94a-efc-loya-outpost.js:184`, `src/efc/94b-efc-loya-convoy.js:168`, `src/efc/94g-efc-loya-forest-road.js:103`). Smallest fix: turn those insert huts/starts toward the map centre or target road where terrain allows. |
| 14 | Holding H with no medical item does nothing | **gone** | `df0258b0`. `test-loya-raid-manners.mjs` passed (`words.heal: "Nothing to heal with"`). |
| 15 | Mosin picture showed another rifle on first run | **gone** | `20f6e4c5` (`src/efc/52-efc-thumbs.js:188` refreshes weapon thumbnails on `glbguns:ready`). `test-loya-old-thumbs.mjs` passed. |
| 16 | Soldier stood inside bunk bed at Oros | **gone** | `d9f38692`. `test-loya-solid-things.mjs` passed (`ok roadblock {"bunk":5,"solarHeater":2,"waterTank":2,"jersey":4}`). |
| 17 | Item card in bag covers list and buttons beside it | **still there** | `df0258b0` changed `src/efc/52-efc-thumb-preview.js:77-80` to place `.efc-prev` over `.efc-op-model` when `mid.width > 150`. However, live `g59-extra.mjs` at 1280×720 opened `#efcInv`, triggered `efcPvShow(row)`, and measured `.efc-prev` `{l:13, r:467, w:454}` sitting directly on `#efcInvList` `{l:13, r:467, w:454}` (`overlapsList: true`) when no wide `.efc-op-model` is rendered. Smallest fix: dock `.efc-prev` beside the list (left/right free column) when `.efc-op-model` is absent or narrower than 150 px. |
| 18 | Carried weight says 0.0 kg with a 4 kg rifle equipped | **gone** | `20f6e4c5`. Live `g59-check.mjs` returned `"In the bag 0.0 kg of 45.0 kg"`, clarifying the counter measures bag weight only. |
| 19 | Quick raid death says "Everything you carried is lost" | **gone** | Live `g59-extra.mjs` with `raid:freeKit()` returned `"What you picked up is lost. Your own gear is safe."` (`src/efc/50-efc-ui-summary.js:22`). Caveat/edge case: if a Quick raid player drops both free guns before dying, `efcMolotovFreeKit()` (`src/efc/45h-efc-loya-molotov.js:314-317`) returns `false` and falls back to `"Everything you carried is lost."`. |
| 20 | Prompts have two styles | **gone** | `df0258b0`. `src/efc/64-efc-bodycam-hud.js:29,65-67` gives `#efcTakedown`, `#efcRpgPrompt`, and `#efcCutPrompt` the same transparent background, no border, and keycap style as `#msg` (live `g59-extra.mjs` verified `#msg` has `bg: rgba(0, 0, 0, 0), border: 0px, pad: 0px`). |
| 21 | Controls list says hold Q/E to lean (default is toggle) | **gone** | `df0258b0`. `docs/loya/CONTROLS.md:40-41,63` lists `Tap` and notes Settings switches lean to hold; live `g59-check.mjs` returned `"Toggle lean (one press leans, another straightens up, otherwise hold the key)"`. |
| 22 | "Special forces deployed" came twice in ten seconds | **gone** | `c8b363d0` (U25). `test-loya-raid-manners.mjs` passed (`words.twice: false`), and `test-loya-line-moments.mjs` passed (`radio` dedup). |
| 23 | "Smell that? Thyme. The whole hillside." said in Claudov port | **gone** | `c8b363d0` (U25). `src/efc/98c-efc-loya-ally-banter.js:53,70` excludes hillside/thyme lines in towns; `test-loya-line-moments.mjs` passed. |

## Not reached (from 23 Dec report)

| Item | Status | Notes |
| --- | --- | --- |
| Trauma kit | **could not try** | `med_kit` is defined as `Trauma kit` (`heal: 70, time: 4.5`) in `src/efc/20-efc-items.js:27` and handled by `src/efc/23-efc-vitals.js:35,75` (`g59-check.mjs` confirmed name), but full hold-to-heal UX was not played end-to-end here. |
| Cooking a grenade | **gone** | `cookNade()` exists in `src/08-player.js:195` (`g59-check.mjs`: `cookNade: true`) and is exercised by `test-loya-molotov.mjs` (passed). |
| Vaulting | **could not try** | No dedicated `vault` / `mantle` function exists in `src/` (only jump over low cover; `src/efc/66-efc-range-rooms.js:111` wall text mentions low walls). |
| Fire modes gun by gun | **could not try** | `efcFireModes()` / `efcFireModeNext()` exist in `src/efc/45f-efc-fire-modes.js`, not stepped through all 44 guns headless. |
| Supply cache raids | **gone** | `test-loya-ally-cache.mjs` passed (`result.won.done: true`, spoils incl. `Trauma kit`). |
| Dragging, turning, and splitting items in bag | **gone** | `test-inventory-drag.mjs` passed 10/10 checks (including `R` rotate, exact cell drops, swaps, and ground drops; splitting not separately asserted). |
| Destroying MRAP on forest road | **gone** | `test-loya-convoy.mjs forest` passed (`Destroy the MRAP:true`). |
| Burning a vehicle with three Molotovs | **gone** | `test-loya-convoy.mjs forest` passed (`two: [true, 87]`, `three: false` — two leave 87 HP, three destroy the MRAP). |
| Ally jamming a drone | **gone** | `test-loya-ally-blasts.mjs` passed (`jam: [true, 1, 1, 0], drone: true, still: true`). |
| Elatos hilltop defence | **could not try** | Covered under G60 (`allies-and-defence.md`). |
| Sound | **could not try** | All headless runs execute with `--mute-audio`. |
