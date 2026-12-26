# Large battles on two processor cores (plan, 24 Dec 2026)

> Vincent, 24 Dec 2026: "moving the soldiers thinking to a second processor core is approved. Prepare a detailed plan to make large scale battles possible inside our game"

Readable copy: https://claude.ai/artifact/BqbCu75EKmiu5a2TJ6Q4KM (change both). Status, 24 Dec evening: SC1 to SC4 are on beta behind the
switch (off); SC5 is measured and passed; SC6 is built, off, and meets its target there; SC7 is built and off; SC8 has started (Vincent, 24 Dec: "Execute the entire plan").

## What the trial showed

`node tools/dev/loya/second-core/run.mjs` boots the whole built game script in a Web Worker behind a stand-in page (`page.js`) and fights the Huge
Suburbs battle there. The soldiers' code is unchanged. A step costs 6 to 7 ms with about 50 men alive (bots 4.4 to 5.3, of which posing 1.7 to 2.0).
Packing the bone matrices of all men: 0.6 ms, 115 KB. Memory, nothing stripped: about 1 GB for the renderer process.

Main-core ms per frame, headless, 1920x1080, graphics calls empty (a frame needs under 16.7 for 60 a second):

| Huge battle | Today | `botsTick` away | `modeUpdate` away too |
| --- | --- | --- | --- |
| Suburbs, 58 men | 25.6 | 15.6 | 12.5 |
| Fort Orion, 63 men | 22.5 | 13.3 | 11.7 |

Best case: every man's bones were moved each frame, but the bots' shots, sounds and tracers were missing. Rocinante needed 26 to 33 ms on 24 Dec under load.

## Design

- **Worker = host, page = player.** The engine already splits an online raid that way (`09c-net.js`: `isRemote`, `netBot`, `netPresence`, `efcNetToAll`); extend it.
- **Page:** the player (movement, gun, his own hits, decided by what he sees), drawing, sound, HUD, inventory, save.
- **Worker:** every other soldier (sight, tactics, routes, shots, pose), squads, HQ, mortars, health, who has won; its own map (`COL`, nav), no pictures, sounds or body meshes.
- **To the worker:** the player's state, his hits, orders, thrown objects, time scale, pause. **To the page, 30 times a second:** 12 floats per bone per man (transferred
  `Float32Array`, blended between two steps) and a list of events (shot, sound, caption, death, explosion, object changed).
- **No SharedArrayBuffer:** it needs COOP and COEP headers, which GitHub Pages cannot send.
- Moving only sight and routes was rejected: it frees under 2 ms.

## Steps

The switch `EFC_CORE2.on` has been on for large battles since SC5 passed (24 Dec, late); `?core2=0` is the old way. Other raids (`EFC_CORE2.all`, `?core2=all`) stay off until they are measured.

| Step | What | Done when |
| --- | --- | --- |
| SC1 | The loading screen starts the battle's copy in a worker: same map, seed and men, stripped | Six battles run 10 minutes there without an error; as many fall per minute as today; at most 350 MB extra |
| SC2 | Men drawn from the poses received | Side by side with today nobody jumps, slides or holds his gun differently |
| SC3 | Fighting across the two: the player's hits, their shots, sounds, tracers, blood, captions | Looks and sounds the same; win and loss rates match |
| SC4 | Grenades, smoke, vehicles, mortars, drones, orders, downed and revival, executions, slow-mo, pause, summary | Battle and ally tests pass with the switch on |
| SC5 | On for the six test battles; old and new in turn on Rocinante, 1080p and 4K | Huge holds 60 at 1080p nine tenths of the time, or a list says what is missing. **Checkpoint: small gain = stop here** |
| SC6 | (built, off, target met on Rocinante) Size Front: 60 rebels and 90 Occupiers at once; cheaper name tags, shadows, distant crowds | 45 or more on Rocinante at 1080p |
| SC7 | Large battles in the campaign (built, on) | A whole campaign plays through; saves and losses right |
| SC8 | Every raid on two cores | The full test run passes both ways |

## In the campaign (SC7, built 24 Dec, on since 26 Dec with easier numbers)

Freeing Yantov (Front: the 50 people five places send, your four and you against 90 Occupiers, all there from the start; Large without the second core), storming Fort Orion, holding a large town late in the war, the armoured column (20 / 22, 68 in all; the test battles' Large has 32). What hits you does half (`EFC_LARGE.hurt`).
**The switch and every number: `LARGE` in `island/loya/large.js`.** `LARGE.on = true` since 26 Dec; for one browser: Settings > Game > "Large battles in the campaign
(developer)" (localStorage `loya-large`: `on` or `off` wins over `LARGE.on`). The game page (`src/efc/99ze-efc-loya-large.js`) only reacts to `op.large`.

- **When:** Yantov's last district (aim "Free the district"); Fort Orion (aim "Free the place"); a counter-attack on a town or base at response 3; a convoy with
  its armour. Always with two or more freed places that send people, else today's raid. Never auto-resolved. Remove a line of `LARGE.fights` to make one ordinary again.
- **Who:** `op.volunteers` is everybody who comes, up to 10 from each freed place by its mood, each a named person; five of a place stand together. The first wave starts,
  the others take the places of the fallen (`efcLargeInto`). Attacks bring up to twice the first wave, a defence the first wave only.
- **Dead:** a volunteer who falls is gone at once (`how: 'battle'` in the result) and stands in `band.fallen`; their place has one fewer to send (`settlements[id].fell`),
  one more each day, never under 3 a place. `LARGE.dead = false` undoes it. The garrison loses the same share as the battle's men, and a weakened one brings fewer next time.
- **Won:** an attack when none of them is left or to come (the last three run after 45 s), then you still have to get out; the column and a defence by their own rules.
  HQ's radio set stops their reserves, but only by your hand or your engineers' charge. No recovery raid.
- **At once:** Heavy (10 more rebels, 12 Occupiers here) on a weak PC (Low, easing step 2, or four processor threads and fewer), Large without the second core, else the fight's own size; totals never change.
  **For SC8:** `EFC_LARGE.core2 = () => true` once the second core carries campaign raids. `LARGE.total.city` keeps Yantov at 90 Occupiers in all: Front's own 180 would be three to each of them.
- **Checked headless:** `test-loya-large.mjs` (island, raid, island for each fight), `test-large.mjs` (rules, panel), `LARGE=1 campaign-sim.mjs`: 12 campaigns for each of
  four players, as many won as without, none stuck. `large-time.mjs`: without a shot of yours the squads bring down a third to all of them. Not checked: real frame rates, how it feels.
- **How often they are won,** by size, and easier numbers that were tried: [LARGE-ODDS-2026-12-24.md](LARGE-ODDS-2026-12-24.md).

## Front, the fourth size (SC6, built 24 Dec, switched off)

You, your four and 55 more against 90 Occupiers at once, 180 in all (`EFC_BATTLE_SIZES.front`). It is in the battle menu only when the second core is on. If the second
core does not start, the battle becomes a Large one and says so. A defence sends its 180 in three waves, never more than 90 at once.

- **Distant soldiers** (`89s-efc-loya-crowd.js`, on with the second core at every size): men under about 55 pixels tall are drawn as groups, one draw call for all who share a
  body, their poses in one texture; their guns and shadows the same way. Names and chevrons over your men are painted on one canvas. `EFC_CROWD.off = true` is the old way.
- **Measured headless:** all men in view, 1249 draw calls became 746. The main core's work a frame at Front in the Suburbs went from 27.6 to 21.7 ms, mostly the names;
  at the crossroads and Orion half a millisecond or less. Pictures old and new differ in at most 0.15 % of the pixels. The page takes about 70 MB more than at Huge.
- **On Rocinante** (24 Dec, High, 1080p, second core on, two runs of 30 s each; measured by the SC5 thread): the target of 45 holds in every run.

  | Battle | Fps, old drawing | Fps, new drawing | Frames over 16.7 ms, new |
  | --- | --- | --- | --- |
  | Suburbs | 57, 63 | 72, 71 | 12, 15 % |
  | Fort Orion | 57, 52 | 66, 73 | 19, 6 % |
  | Crossroads | 57, 60 | 62, 61 | 30, 36 % |

  95 % of the frames take at most 17 to 22 ms with the new drawing. Loading takes 13 to 16 s, the second core 12 to 14 s of it
  (one Huge run needed 20 s; the page waits 45 s, `EFC_CORE2.wait`, then falls back). Not measured at Front: Marezha, Elatos ridge,
  the armoured column, 4K. Again with `SIZES=front` and `AB=EFC_CROWD.off` in `real-battle.mjs` (with the second core off Front becomes Huge).
- Test: `test-loya-front.mjs [draw|defence|alone]`, and `test-loya-core2.mjs <battle> front`.

## SC5: measured on Rocinante, 24 Dec 2026

RTX 4070, Ryzen 7 5700X, High, beta 0437c833, hidden Chrome without a frame limit, two runs of 30 s each way in turn, Huge. Frames a second, one core -> second core:

| Battle | 1080p | 4K | Frames over 16.7 ms on the second core |
|---|---|---|---|
| Suburbs | 58, 57 -> 98, 91 | 70, 53 -> 105, 95 | 0.4 to 5.2 % |
| Crossroads | 52, 62 -> 94, 91 | 54, 45 -> 86, 93 | 1.2 to 2.4 % |
| Fort Orion | 66, 54 -> 112, 104 | 68, 75 -> 104, 104 | 0.1 to 0.5 % |
| Column | 81, 86 -> 109, 96 | | 0.7 to 2 % |
| Marezha | 110, 149 -> 181, 191 | | 0 to 0.1 % |
| Ridge | 172, 165 -> 147, 168 | | 0 to 0.1 % |

- The second core was ready after 11 to 20 s; the first battle in a browser loads as fast as before, playing it again took 12 to 15 s instead of 2 to 3.
  Since then the worker leaves out your own hands and guns (`efcGunWarm*`): headless 12 -> 7 to 8 s. What is left is the map (3 s) and the soldiers' guns (2.5 s).
- Two single frames of 0.4 s (ridge, Marezha), once each: not explained.
- Men seen in the air in the Suburbs jump over parked cars; they do so on one core as well (feet up to 0.9 m above the roof).
- Not measured: the campaign's own large battles, ordinary raids with `?core2=all`, other PCs.

## How it is built (read before touching a large battle or soldier code)

Try it with `?core2=1` in the address, or `EFC_CORE2.on = true` before the battle starts. `EFC_CORE2.live` says a battle is running on the second core.

| File | What |
| --- | --- |
| `src/core2/page.js` | The stand-in page the game script boots behind, inside the worker |
| `99zx-efc-loya-core2.js` | The switch, how a value crosses (`efcC2Pack`), the identical start (`efcC2StartSame`), whose event listeners run where (`EFC_C2_PAGE`) |
| `99zxa-efc-loya-core2-mirror.js` | What the page keeps in step besides the men: vehicles, things in the air, HUD numbers (`EFC_C2_STATE`), facts about a man (`EFC_C2_FACTS`) |
| `99zy-efc-loya-core2-worker.js` | The worker: strips itself, steps the raid 30 times a second, sends poses and calls, answers what the page asks (`EFC_C2_ASK`) |
| `99zz-efc-loya-core2-page.js` | The page: starts the worker with the loading screen, draws the men between two steps, sends the player; takes over when the worker is silent for 8 s |

- **Identical start.** Both sides place men, guns, crates and vehicles themselves from the same row of chance numbers (`op.seed`). Anything drawn from
  `Math.random` at the start on one side only (a model built, a picture made) shifts everything after it: wrap it in `efcC2Apart`.
- **A battle is recognised by `op.battle`.** Only then does the page start a worker. The worker gets a copy of `op` and the save, so whatever sizes a battle must
  be in `op` or in a file both sides load; a value set by hand on the page does not arrive there.
- **After the start the worker decides.** On the page `botsTick` and the raid's own step do not run. A new system in the worker needs: its numbers for the HUD in
  `EFC_C2_STATE`, its sounds and pictures in `EFC_C2_PICTURE`, `_BOTH` or `_LOUD`, its scene objects named and listed in `EFC_C2_THING`.
- **What the player does to the battle** is asked of the worker: `EFC_C2_WISH` on the page, `EFC_C2_ASK` in the worker.
- **Men who join later** come through `makeBot`, which runs on both sides.
- **Test:** `node tools/dev/efc/test-loya-core2.mjs <battle> <size>` compares both sides after the fight and lists scene objects it does not know (`unknown`).
- **Measure:** `real-battle.mjs` with `AB='!EFC_CORE2.on'` runs old and new in turn.
- **Other raids (SC8):** `?core2=all` or `EFC_CORE2.all`. All 16 maps and the missions (columns, patrol, prepared ambush, town, camp and hilltop defence, armour)
  run there. Scouting a town unarmed and the first raid with its intro stay on one core on purpose (`efcC2Alone`): a handful of men, watched every moment.
  Test: `test-loya-core2-raid.mjs [map] [op as JSON]` (looting, takedown, shield bash, slow motion, minefield, execution, the raid's result).
- **The campaign's large battles (SC7):** on the second core when `EFC_CORE2.on` or `.all` is. The page chooses the size (`efcLargeSize`) and sends it along (`job.large`).
  Test: `test-loya-core2-large.mjs [city|fort|hold|column]`.
- **A service must not be the only one to hold a function that is wrapped:** `efcC2Services` gives it the wrapped one on both sides.
- **Measured headless, 24 Dec:** a Huge battle takes 330 MB more memory (1.45 to 1.78 GB); three minutes of the Suburbs, Fort Orion and the crossroads at Large
  cost about as many lives on both ways (12 to 44 the old way, 22 to 40 the new).
- **A new field in the raid's result** is worked out on the page: whatever it reads must be in `EFC_C2_STATE` or `EFC_C2_FACTS`.

## Risks

- **Memory** (above): strip the worker's copy.
- **State on one side only:** 177 LoYa files were written for one core. A check compares both sides during every test.
- **Delay:** men are seen up to about 50 ms late; the player's own actions are not.
- **Other threads:** soldier code must never touch the document or the renderer; a test fails when it does (from SC1).
- **No worker, or an error in one:** before a battle, today's way with at most Large; during one, the page takes over from the last step it received.
