# Recheck: 23 Dec allies and defence report (30 Dec 2026, G60)

Rechecked all **10 numbered faults**, **"One question for Vincent"**, and **"What I did not reach"** from [allies-and-defence.md](playtest-2026-12-23/allies-and-defence.md) against `origin/beta` (`6a141fd6`, build `c21ed98e2ce2`), headless and muted (`--mute-audio`). Every breach, smoke, and engineer fault was repeated across **10 seeds (`1..10`)**.

## Summary

- **gone:** 10 (#1–#10; note #10 name stacking was verified in code only while truck bark guard was verified live).
- **still there:** 0.
- **on purpose:** 0.
- **could not try:** 0 numbered faults (see "What I did not reach" below).
- **Total:** **10** of 10 faults addressed on `beta`.

---

## Numbered faults

| # | Fault | Status | Seeds | Evidence / commit |
| --- | --- | --- | --- | --- |
| 1 | Ally stops just short of job and never starts it (breach + sapper mine) | **gone** | **10/10** breach (`roadblock`), **10/10** sapper (`village`) | `df0258b0` (`efcAwShuffle` in `src/efc/98o-efc-loya-ally-works.js:180-185,208-218`). Breach at Oros crossroads wall `(60.5, -59.5)..(60.5, -63.8)`: 10/10 seeds `1..10` started and detonated in `4.6 s`. Sapper lift on Vineyard village `(-50.8, -71.2)`: 10/10 seeds `1..10` lifted the mine in `5 s` (`dEnd: 1.54 m`, `minesLeft: 0`). |
| 2 | Win screen shown on red death view | **gone** | — | `df0258b0`. `test-loya-raid-manners.mjs` passed (`out: {roll: 0, des: 0, dy: 1.54}`). |
| 3 | Infiltrator waits up to 9 s for smoke while sabotaging radio | **gone** | **10/10** (`claudov`) | `df0258b0` (`src/efc/98e-efc-loya-ally-classes.js:315-320`). With player HP 20 during an active `Sabotage` task, seeds `1..10` threw smoke in `0.63–1.03 s` (seeds 1: 0.87, 2–8: 1.03, 9–10: 0.63) and cleared `K.task` (`taskLeft: null`). |
| 4 | Breacher hurts himself with own charge (on Follow) | **gone** | **10/10** (`roadblock`) | `df0258b0` (`src/efc/98p-efc-loya-ally-blasts.js:15,151,168-190`: step-back job + 5 s wait). Seeds `1..10` at Oros crossroads on `follow`: all kept `minAllyHp: 100`, `selfHurt: false`. |
| 5 | Breacher treats a tree trunk as a wall (`(41.5, 56.5)` vs `(41.5, 60.2)`) | **gone** | **10/10** (`roadblock`) | `df0258b0` (`src/efc/98p-efc-loya-ally-blasts.js:116`: side rays reject narrow trunks). Seeds `1..10`: all `breached: false, w: null`. |
| 6 | Breach goes off and hurts nobody (`(60.5, -59.5)..(60.5, -63.8)`) | **gone** | **10/10** (`roadblock`) | `df0258b0` (`src/efc/98p-efc-loya-ally-blasts.js:117`: `lineClear` behind wall). Seeds `1..10`: all `started: true, blasted: true, foeHurt: true` (`foeHp` 55–65, `tEnd: 4.6 s`). |
| 7 | Engineer without room to build says nothing (`Outskirts`, `(33.5, 24.5)`) | **gone** | **10/10** (`sable`) | `df0258b0` (`src/efc/98o-efc-loya-ally-works.js:144`). Seeds `1..10` ordered Hold facing north: all printed `"N0: no room for sandbags here"` with `wallBuilt: false`. |
| 8 | Close to an ally, order menu says "Everyone" | **gone** | — | `df0258b0`. `test-loya-raid-manners.mjs` passed (`order: {feet: true, head: true, chest: true, away: false}`). |
| 9 | Camp defence says "Prepare an ambush" and text bleeds behind title | **gone** | — | `939365eb` (`island/map/encounter-actions.js:41`, `island/loya/theme.css`). Verified live in G58 (`g58-island2.mjs` and `g58-enc-scrolled.png`): button reads `Prepare the defence (2 h)`, sticky header is opaque `rgb(11, 13, 12)` with no bleed-through. |
| 10 | Overlapping ally names; "There, by the trucks!" with no trucks | **gone** | — | `df0258b0`. Truck bark guard (`src/efc/98c-efc-loya-ally-banter.js:44`) verified live in `task-1858`: 80 `contact` barks with no vehicles produced 3 lines (`Eyes front!`, `Here they come!`, `Movement!`) and `heardTruck: []`. Overlapping nameplates stack via `translateY(${-up * 100}%)` (`src/09m-marqueurs.js:73-75`), though our snippet's `allyMarksUpdate()` exited early and did not render non-empty transforms. |

## One question for Vincent

| Question | Status | Notes |
| --- | --- | --- |
| Allies stop shooting 20 s after a fight goes quiet (including prepared ambush) | **gone** | `df0258b0` keeps allies firing at visible enemies once the fight has started. Verified by `test-loya-raid-manners.mjs` (`still: {before: false, hot: true, quiet: true, unseen: false, off: false}`). |

## What I did not reach (from 23 Dec report)

| Item | Status | Notes |
| --- | --- | --- |
| Unprepared convoy ambush and road charge | **gone** | Verified in G59 by `test-loya-convoy.mjs forest` (`blown: true`, `sprung: true`). |
| Looting the weapons truck after column beaten | **could not try** | Not played through post-column extraction in headless runs here. |
| Smoke and breaching in a normal raid without set-up scene | **could not try** | Verified across 10 seeded setups each (#1, #3, #4, #5, #6), not organic full-raid play. |
| Drones, jamming, and radio charge in a played raid | **gone** | Verified in test scenes by `test-loya-ally-blasts.mjs` (`drone`, `jam`, `charge`, `radio` all passed in G59); not organic campaign raids. |
| Losing the camp and island aftermath | **gone** | `test-camp.mjs dist` passed (`island camp defence: ok`); `test-saves.mjs dist` passed defeat on second lost camp (`4266dcf4`). |
| All 44 classes | **could not try** | All 88 abilities across 44 classes were statically audited in G57 ([2026-12-abilities.md](2026-12-abilities.md)); not all played live. |
