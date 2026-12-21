# Soft targets report (card G15), 21 Dec 2026

How LoYa stands against the soft targets in `AGENTS.md`, with tonight's six Yantov districts. Build: `beta` 6bfde74, measured headless in a
cloud container (4 cores, software graphics, audio muted). Card G15 asked for a report only; Vincent's request for tonight also covered
the draw cost, so the districts were made lighter in the same work (first table).

**In short:** download size and start-up are well inside the targets on this machine. Memory during a raid is the one to watch.
Frame rate is still unknown: it needs Vincent's PC (steps at the end).

## What each map draws

Triangles and draw calls per frame on High, mean of 36 views at player height (9 places, 4 directions), scenery only: no bots, no gun.
All three shadow cascades are redrawn in every counted frame; the game staggers the two far ones, so a real frame is lighter. There is
no written triangle target, so the yardsticks are the same map's old Riposte look and Claudov.

| Map | Before tonight's fix | Now | Change | Old look | Draw calls before | Now |
|---|---|---|---|---|---|---|
| Yantov Harbour (`embruns`) | 2.43 M | 1.46 M | -40 % | 1.98 M | 507 | 469 |
| Old Town (`meltem`) | 1.54 M | 1.22 M | -21 % | 1.22 M | 751 | 627 |
| Classical Centre (`floreal`) | 1.27 M | 1.15 M | -10 % | 1.11 M | 377 | 387 |
| Central Station (`givre`) | 1.39 M | 1.10 M | -21 % | 1.55 M | 447 | 451 |
| Suburbs (`lotissement`) | 1.17 M | 0.81 M | -31 % | 0.58 M | 506 | 508 |
| Quarry Outskirts (`tephra`) | 0.91 M | 0.57 M | -38 % | 0.30 M | 265 | 266 |
| Claudov (reference) | 1.29 M | not changed | | | 377 | |
| Simoun (reference) | 1.56 M | not changed | | | 399 | |

The old-look counts for the first five were taken on the same evening's earlier beta (7bfa72a), before the gunship wrecks were placed.
The Suburbs and the Quarry still draw more than their old look, because they now show a whole city, but they are the two lightest maps.
The Old Town still has the most draw calls; it already did before the re-dress (697), mostly its fishing boats.

What changed (`84-efc-yantov.js`, `02a`, `02i`, `02m`, `02u`): the windows of the far city no longer go into the shadow maps; far faces
that point away from everywhere a camera can stand are dropped; heavy far materials are cut into six sectors; the harbour's breakwater
rocks are simpler and cast no shadow; a moored boat casts one joined shadow instead of one per material. Before and after pictures of
all six districts match, apart from clouds, wind and film grain.

## Download

Target: under 50 MB before the first frame.

| Step | Size | Against the target |
|---|---|---|
| To the main menu | 6.0 to 6.2 MB | OK |
| Leaving the menu (guns, heads, rifle parts) | 13.5 MB more | no target |
| Starting a raid: Quarry, Simoun | 36.4 MB more | no target |
| Old Town | 37.0 MB more | no target |
| Claudov | 37.4 MB more | no target |
| Classical Centre, Sable (retired map) | 37.9 MB more | no target |
| Harbour | 38.4 MB more | no target |
| Suburbs | 39.0 MB more | no target |
| Central Station | 40.0 MB more | no target |

A first raid is about 56 to 60 MB in total. 14.4 MB of that is one file, the enemy barks.

## Start-up

Target: renders within 30 s, aim under 10 s. Median of three cold starts per map setting. The files came from the same machine, so
download time is not included.

| Step | Time | Against the target |
|---|---|---|
| First paint (page background and text) | 0.11 to 0.12 s | OK |
| Main menu ready | 3.4 to 3.6 s | OK |
| Building a district (Harbour, Old Town, Suburbs) | 22 to 24 s | software graphics: expect less on a real card |

## Memory

Target: under 1.2 GB. Read after 60 s of simulated raid (one run per map).

| | Menu | Harbour raid | Old Town raid | Suburbs raid |
|---|---|---|---|---|
| JavaScript heap | 29 to 32 MB | 77 MB | 77 MB | 74 MB |
| Page process | 354 to 374 MB | 774 MB | 734 MB | 812 MB |
| Graphics process | 148 to 158 MB | 659 MB | 643 MB | 609 MB |
| Page and graphics together | about 0.5 GB, OK | 1.43 GB, over by 0.23 | 1.38 GB, over by 0.18 | 1.42 GB, over by 0.22 |

Here the graphics process holds in ordinary memory what a real card keeps in video memory, so the page process alone (0.73 to 0.81 GB)
is the closer figure for a PC. That is a guess until it is read on one.

## Size of `dist/`

125.5 MB in 474 files. By folder: `sfx` 38.1, `tex` 27.0, `showcase` 19.0, `music` 16.9, `island` 9.0, `guns` 5.6, `index.html` 4.4,
`characters` 2.8, `maps` 2.0 MB. The 20 biggest files:

| MB | File | MB | File |
|---|---|---|---|
| 14.4 | sfx/barks | 1.6 | guns/akm.glb |
| 5.2 | tex/partisan-geo | 1.6 | sfx/armes |
| 4.4 | index.html | 1.5 | showcase stg44-2044-b.glb |
| 4.2 | showcase abdulena.mp3 | 1.4 | showcase campaign-acoustic-guitars.mp3 |
| 3.8 | sfx/pain | 1.3 | showcase light-surefire.glb |
| 3.2 | sfx/realism_body | 1.3 | sfx/inventory_foley |
| 2.8 | showcase duce-uniform.mp3 | 1.3 | music/menu-theme |
| 2.7 | music/bed-drone | 1.2 | sfx/weapon_foley |
| 2.2 | sfx/realism_fire | 1.2 | tex/sky_kloppenheim_02 |
| 1.8 | island khrapa-yantis.mp3 | 1.8 | showcase stg44-2044-a.glb |

## Five biggest wins left (suggestions, nothing done)

1. Split the 14.4 MB barks file per voice and load only the voices in the raid.
2. Leave the unused parts of `showcase/` out of `dist/` (up to 19 MB on disk; the main menu's opening scene uses part of it). It is not
   downloaded today, so this saves hosting, not waiting.
3. Load the ten-odd gun models one at a time when first shown, instead of all on leaving the menu.
4. Join the materials of the Old Town's fishing boats, or use a simple boat for the far ones: its draw calls are the highest.
5. Use a coarser water mesh away from the quay: 84,000 triangles on the Harbour and the Old Town.

## Still to measure on Vincent's PC

Frame rate (45 fps or more at 1080p) and real memory cannot be read here.

1. Settings, Video: tick "Show performance". Play at 1920x1080 on High.
2. Play two minutes in Yantov Harbour, then two in the Old Town (the most triangles and the most draw calls).
3. Open "Performance report" after each raid and send both. Chrome's task manager (Shift+Esc) shows the tab's memory and the
   GPU process.

## Commands

- `node tools/dev/loya/district-weight.mjs <map> [out.json]` (`OLD=1` for the old look, `MATS=1` for far triangles by material)
- `node tools/dev/loya/load-weight.mjs <map>`
- `node tools/dev/loya/load-time.mjs <map> 3`
