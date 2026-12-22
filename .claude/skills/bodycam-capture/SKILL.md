---
name: bodycam-capture
description: Use when Vincent asks to capture bodycam footage from the LoYa game, make depth, clown or clay passes, or turn a game shot photoreal with Seedance.
---

# Bodycam capture (stub)

Parked on 22 Dec 2026, to be revisited. The method works; this stub says where everything is and how to pick it up.

## Where things are

- **Local project folder (Vincent's PC):** folder `WW2044 LoYa Engine Bodycam Capture test`, inside `WW2044`.
  This repo is public: the full path is in project memory (`loya-capture-engine.md`), keep it out of here.
  Read `PROJECT LOG - LoYa bodycam capture.md` there first: results, costs, the full prompts, next steps. New results go into this folder.
- **Technical notes:** `docs/loya/CAPTURE.md`. **Tool:** `tools/dev/loya/capture-plates.mjs` with `capture-page.js`. **Roadmap:** S33.
- No access to the PC? The log and clips are also in the project files, `liberation-of-yantis/capture-engine/`.

## Steps

1. `python3 build.py`, then `node tools/dev/loya/capture-plates.mjs <out> --stills 3` to look at the shot first.
2. Film it: same command with `--seconds 5 --formats wide` (or `tall`). `--at 22.5,38.5` is the harbour street used so far.
3. Make one photoreal still from the first frame of `wide-beauty.mp4`. Check it against the first guide frame: no extra soldiers.
4. Seedance 2.6 (Vincent's pick), **generate**, not edit: the `guide` clip as video reference, the still as image reference, never the
   game picture. The prompt names each guide colour (from `legend.json`), the number of soldiers, and what happens when.
5. Compare with the game shot, then save to the local project folder.

## Rules

- Steps 3 and 4 cost Magnific credits (about 6,835 for 5 s at 1080p on 22 Dec). Check the price and get Vincent's yes first.
- All passes of a take must come from one run; a take cannot be repeated exactly.

## Next

Take 2 (gunfire in the clay) is filmed but not yet run through Seedance.
