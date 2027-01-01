# Flaky tests

## Since 24 Dec 2026: the same raids on every run

About 130 tests never fixed `Math.random`, so every full run played other raids and 3 to 11 of its 368 tests failed, seldom the same ones.
`tools/dev/efc/harness.mjs` now gives each page and each raid its own fixed numbers:

- A test plays the same raids on every run: a failure can be repeated with the command alone.
- `EFC_SEED=2 node tools/dev/efc/<test>.mjs` plays other raids. Loop over a few before you trust a new check; `EFC_SEED=random` is the game's own chance.
- The full run takes a `seed` too (Actions, "LoYa checks", Run workflow). A test that fails there but not with seed 1 holds by luck, and will fail one day when the game changes.
- A failed test runs once more. "(passed the second time: it depends on time or chance)" means the clock, as the raid was the same. It counts as failed.
- The live loop stops the moment a test replaces `requestAnimationFrame`; no picture is left over to step the game once more.

What the failures of 24 Dec were, and what to avoid in a new test:

| Cause | Tests | Instead |
|---|---|---|
| A fixed wait (120 ms) for something the page does itself | captions, keyboard | wait for the thing: the new size is in `--app-h`, two pictures after a screen opened |
| Seconds of game time stepped in a moment, against a cache kept by the clock on the wall | captions | empty the cache between steps |
| A spot picked at random that is no good: beyond the map's edge wall, a lane with a corner beside it, a man behind a wall | gore, Shield Warden, second core column | look for a spot that fits, or try several men |
| A threshold on the edge of what is normal | crossroads battle (first man falls after 45 to 70 s), bot matches (a guard walks 9 m a minute), lean over the network | measure a few seeds first, then leave room |
| Comparing what is each page's own | second core city battle (the name over the man you look at) | compare the people |
| Work the game finishes behind the screen (a soldier's crease shading, `SOLDIER_AO`) | operator look | wait until its queue is empty |
| Something the rules allow, now and then: a drone shot down, an ally watching the rear | ally drones, sharpshooter | rule it out in that check (`d.hp`, turn him to his target) |
| The test throws away what the game still uses (a second `kit()` call disposes the map's sign picture) | hill district | keep the game's own aside |
| Something else at work on the same page: the map built behind the kit screen (99zzb) had begun, or not | ways back from a raid, fetching ahead | `EFC_KITLOAD.off = true`, or drop it and wait until `K.on` is false |
| Counting the fallen when the other side may win the fight | forest ambush | count the men hit as well |

**Last full green run: 30 Dec 2026, run 52756286398, `beta` 59dfdb8a, 416 checks (card U01).** Before it: 25 Dec, 9b724a7b. A red check after this is a
new change until shown otherwise.

To run a few checks alone on GitHub: start `checks.yml` with `only` = a grep pattern, such as `test-loya-operator` (about 5 minutes instead of an hour).

## The older triage (N8)

Report-only triage against `origin/beta` (`3146ba2`, build `224467e4f7d0`, served locally over HTTP with `--mute-audio` in headless Chromium). Each test was run 3 times sequentially. No fixes are applied in this PR.

## Summary

| Test | Runs (pass/total) | Classification | Old or new? | One-line suggested fix |
|---|---:|---|---|---|
| `tools/dev/efc/test-spawns.mjs` | **3 / 3** | Passing on `beta` | Old (fixed in `f65e258`) | Already fixed on `beta`; if ever run with equipped armour, raise raw test damage above `150` so `dmg * aiDmg * (1 - cut) >= 100`. |
| `tools/dev/efc/test-hit-react.mjs` | **5 / 5** on `unstable` | Fixed (N20 / `2b48327`) | Old test + LoYa `2da4614` / Marksman | Already landed in `2b48327` (`efcRng` + `insertSeed`, `!e.efcMarksman`, clear `efcProne`/`efcPlate`, `efcStgWall` fall dir, wider wait); `5 / 5` on `origin/unstable` (pre-N20 revert `2b48327^` also passed `5 / 5`). |
| `tools/dev/efc/test-warden.mjs` | **3 / 3** (was 0 / 3 in N8) | Passing on `beta` | Old (fixed in `baba759`/`98792cb`/`8469a5e` + G10) | Fixed on `beta`; G10 added explicit Marksman rooftop perch and non-Marksman guard-post checks (20 Dec 2026). |
| `tools/dev/efc/test-range.mjs` | **5 / 5** HTTP (post-fix) | Fixed (N-T4, pick race) | Old / LoYa `#range` race | Pauses `requestAnimationFrame` after `#range` boot (restored for `shot`), zeroes `PL.ent.vel` in `extra`, and guards `ui:busy`/dialogs before scripted picks; baseline (`4458b01b`) also passed `5 / 5` (`485078e` fixed the body-fall NaN). |
| `tools/dev/efc/test-downed-net.mjs` | **2 / 3** (22 Dec, four tests side by side) | Flaky, left out of `run-all.sh` | Old (multiplayer, hidden in the demo) | See section 5. |
| `tools/dev/efc/test-warden-cover.mjs` | **4 / 6** (22 Dec, after two fixes) | Flaky, left out of `run-all.sh` | Old unseeded test, made worse by S23 | See section 6. |
| `tools/dev/efc/test-loya-warden-break.mjs` | was **1 / 3** (22 Dec) | Fixed 22 Dec | The men did run and rally; the test measured the distance up to 50 s later, when some had come back to attack | Measures where they stop, raid start seeded. Again 22 Dec (W63): a man who started within 6 m of the player never turned his back; the player now stands clear |

---

## 1. `tools/dev/efc/test-spawns.mjs`

- **Command**: `MAPS=claudov,simoun,sable STARTS=1 IDLE=10 LONG=120 node tools/dev/efc/test-spawns.mjs`
- **Results**: Run 1 PASS, Run 2 PASS, Run 3 PASS (all 3 quick-raidable maps + one-shot rule `{"body":95,"head":150,"elite":99,"hurt":59}`).
- **Error**: None on current `origin/beta`.
- **Old or new**: Old — the one-shot rule failure (`elite`/`hurt` after the 5 Dec downed rule) predated LoYa and was already updated on `beta` in commit `f65e258` (`fix(LOYA-raid): quick raids keep Claudov's summary buttons; one-shot test follows the downed rule`).
- **Suggested fix**: None needed on `beta`; if the starter loadout ever equips armour during this test, bump the synthetic hit above `150` so the elite hit stays lethal after `aiDmg` and armour cut.

## 2. `tools/dev/efc/test-hit-react.mjs`

- **Command**: `node tools/dev/efc/test-hit-react.mjs`
- **Historical N8 Results**: Run 1 PASS, Run 2 PASS, Run 3 PASS on `origin/beta` (during extended verification on the same baseline, run 4 failed on `(2d)` tip-over).
- **What failed (N8)**: Section `(2d)` C27-4 tip-over / get-up check (`tools/dev/efc/test-hit-react.mjs:59-73, 112-114`). Unseeded `startSolo` spawns `e4` at a random spot; when `e4` stands next to a wall/prop (or is the roof Marksman), pushing along fixed `+x` caught the ragdoll above `0.8 m` (`headMin`), and the fixed `150`-tick (`5.0 s`) loop left no margin beyond `EFC_STG.tipMax` while also allowing post-get-up bot crouching to drop `headEnd` below `1.2 m`.
- **Error (N8)**:
  ```text
  AssertionError [ERR_ASSERTION]: he goes down: head 0.86
      at file:///.../tools/dev/efc/test-hit-react.mjs:112:10
  ```
- **Old or new**: Old unseeded test, made more sensitive by LoYa's 8 Dec knock-down/plate tuning (`2da4614`) and Simoun's roof Marksman.
- **Suggested fix (N8)**: Seed `Math.random` with `efcRng` and fix `EFC.cfg.insertSeed` before `startSolo`, exclude `efcMarksman`, clear `e4.efcPlate`/`e4.efcProne`, push along the clearest `efcStgWall` cardinal direction, and wait `tipFall + tipLie + tipUp + 3 s` stopping once `e4` finishes standing up.
- **Status (N-T3, verified against `origin/unstable` `4458b01b`, build `4c3e9bd9c0cf`)**: Commit `2b48327` (`test(LOYA-raid): make test-hit-react get-up check deterministic (N20)`, merged via `4b7ae98`) already landed this exact fix in `tools/dev/efc/test-hit-react.mjs` (`window.requestAnimationFrame = () => 0; EFC.cfg.insertSeed = 1; Math.random = efcRng(20261209);` at line 9, `!e.efcMarksman` at line 59, clearing `e4.efcProne`/`e4.efcPlate` at lines 60–61, clearest `efcStgWall` cardinal `tipDir` at line 62, `tipRnd` re-seeding at line 64, and `tipTicks = Math.ceil((tipFall + tipLie + tipUp + 3.0) * 30)` with `++stood >= 15` at lines 71–75). `tools/dev/efc/test-hit-react.mjs` was left unchanged on `neon/t3-hit-react-flake`.
  - **5 / 5 PASS on `origin/unstable` (`4458b01b`)**:
    - Run 1 PASS: `armOut: 0.54`, `tip: { alive: true, headMin: 0.38, phases: "fall,lie,up", fired: 0, done: true, headEnd: 1.5 }`
    - Run 2 PASS: `armOut: 0.54`, `tip: { alive: true, headMin: 0.39, phases: "fall,lie,up", fired: 0, done: true, headEnd: 1.54 }`
    - Run 3 PASS: `armOut: 0.53`, `tip: { alive: true, headMin: 0.13, phases: "fall,lie,up", fired: 0, done: true, headEnd: 1.59 }`
    - Run 4 PASS: `armOut: 0.54`, `tip: { alive: true, headMin: 0.38, phases: "fall,lie,up", fired: 0, done: true, headEnd: 1.49 }`
    - Run 5 PASS: `armOut: 0.55`, `tip: { alive: true, headMin: -0.09, phases: "fall,lie,up", fired: 0, done: true, headEnd: 1.54 }`
  - **Observation (untouched)**: Minor run-to-run variance remains in `armOut` (`0.53`–`0.55`), `headMin` (`-0.09`–`0.39`), and `headEnd` (`1.49`–`1.59`) because `openGame()` runs live `requestAnimationFrame` frames during menu/map load before line 9 disables `requestAnimationFrame` and seeds `Math.random`, though all assertions pass with wide margin (`headMin <= 0.39 < 0.8`, `headEnd >= 1.49 > 1.2`).
  - **Pre-N20 revert check (`2b48327^`, `tools/dev/efc/test-hit-react.mjs` restored cleanly afterwards)**: Reverting `2b48327` also passed `5 / 5` (`armOut`: `0.47`–`0.54`, `headMin`: `0.13`, `headEnd`: `1.5`–`1.51`); the ~1-in-4 pre-N20 flake did not reproduce in 5 runs.

## 3. `tools/dev/efc/test-warden.mjs`

- **Command**: `node tools/dev/efc/test-warden.mjs`
- **Results (20 Dec 2026, G10 on `beta`)**: Run 1 PASS, Run 2 PASS, Run 3 PASS (previously 0 / 3 on `3146ba2` in N8).
- **What failed before**: Test imported cleanly and booted Simoun, then failed deterministically on `Marksman Tolvar` (`src/efc/82-efc-marksman.js`, `efcPost === -1`, elevated roof perch):
  1. Name check `/^(Shield )?Warden /` rejected `"Marksman Tolvar"`.
  2. Post-radius check got `null` distance for `Marksman Tolvar` (`efcPost === -1`).
  3. `simRun` crashed indexing `EFC.wd.posts[e.efcPost].x` when `e.efcPost === -1`.
- **Old or new**: **Old** — inherited from Escape From Claudov `391dfc8` when `82-efc-marksman.js` was added without updating `test-warden.mjs`.
- **Fix applied**: Commits `baba759`, `98792cb`, and `8469a5e` accepted `Marksman ` names and filtered `e.efcPost >= 0` for guard-post checks. Card G10 tightened the guard-post check to require `b.efcMarksman` when `efcPost < 0`, added separate `(a)` and `(b)` Marksman rooftop perch assertions (bolt rifle `l96`, `roofH >= mkRoofH`, stays on perch and does not target parked player), and added a `(b)` check that no non-Marksman Warden lacks a guard post.

## 4. `tools/dev/efc/test-range.mjs`

- **Command**: `EFC_TEST_URL=http://localhost:8000/dist/index.html node tools/dev/efc/test-range.mjs`
- **Historical N8 Results**: Run 1 FAIL (exit 1), Run 2 PASS (exit 0), Run 3 FAIL (exit 1) on `origin/beta`.
- **What fails (N8)**: Section `extra` (`tools/dev/efc/test-range.mjs:69-98` on base) — after `#range` boot, all 34 weapons, and infinite ammo pass, `efcRangePick()` returned `null` for all 5 grenades and knives (`nade:frag`, `nade:flash`, `nade:smoke`, `nade:knife`, `blade:combat`), while all wall texts immediately after still decoded normally.
- **Error (N8)**:
  ```text
  {"take":{"nade:frag":"picked null","nade:flash":"picked null","nade:smoke":"picked null","nade:knife":"picked null","blade:combat":"picked null"}, ...}
  AssertionError [ERR_ASSERTION]: every grenade and knife can be taken
      at file:///.../tools/dev/efc/test-range.mjs:98:10
  ```
- **Old or new**: Race condition in `test-range.mjs` (live `requestAnimationFrame` was not paused during scripted camera/player placement, `PL.ent.vel` was not zeroed before aiming in `extra`, and `KeyF` dispatch across all 34 weapons in `takes` could interact with live frames / range dialog state).
- **Status (N-T4, `origin/unstable` `4458b01b`, build `4c3e9bd9c0cf`)**:
  - **Baseline 5 HTTP runs on `4458b01b` (`5 / 5` PASS)**:
    - Run 1 PASS (`1m53.930s`, `first.tries: 1`)
    - Run 2 PASS (`1m44.011s`, `first.tries: 2` — `baba759` combat retry caught a stray standing headshot)
    - Run 3 PASS (`1m42.858s`, `first.tries: 1`)
    - Run 4 PASS (`2m01.841s`, `first.tries: 1`)
    - Run 5 PASS (`2m05.839s`, `first.tries: 1`)
    - Neither the `extra` pick flake nor the ragdoll body-fall NaN error reproduced in 5 baseline HTTP runs on `4458b01b`.
  - **Test-only pick-race fix applied (`tools/dev/efc/test-range.mjs`)**:
    - Drained and paused `window.requestAnimationFrame` right after `#range` boot (`waitForFunction`), queueing paused callbacks in `_efcPausedRaf` and restoring `_efcRealRaf` at the top of `if (shot)` so screenshot mode still renders.
    - Guarded `takes`, `extra`, and `radio` against `!efcCall('ui:busy') && !EFC_BENCH.dialog?.open && !EFC_FOX_TALK.open && !EFC_TUNE.open` before calling `efcRangePick()`.
    - Zeroed `PL.ent.vel.set(0, 0, 0)` before aiming at each grenade and knife in `extra`.
  - **Post-fix 5 HTTP runs (`5 / 5` PASS, `ok   no page errors`)**:
    - Run 1 PASS (`1m50.405s`, `ready: true`, `first.tries: 1`)
    - Run 2 PASS (`1m51.740s`, `ready: true`, `first.tries: 1`)
    - Run 3 PASS (`1m46.953s`, `ready: true`, `first.tries: 1`)
    - Run 4 PASS (`1m50.803s`, `ready: true`, `first.tries: 1`)
    - Run 5 PASS (`1m50.142s`, `ready: true`, `first.tries: 1`)
  - **Ragdoll body-fall NaN root cause (read-only finding; `src/` untouched)**:
    - Primary root cause already fixed on `origin/unstable` by commit `485078e` (`fix(LOYA-core): S50 post-kill freeze, first-explosion shader stall, bark memory, bench Minimum label`): previously `killEnt` (`src/09-game.js:94`) created a fallback `v.lastForce` without `lift` (hit on scripted kills such as `test-range.mjs` arena cleanup `killEnt(e, ...)`), so `ragKnock` (`src/06h-ragdoll.js:86,89`) computed `undefined * 0.1 * hi = NaN`, poisoning ragdoll joint positions (`R.p`) which then reached `ragThud` (`src/06h-ragdoll.js:240`) -> `sfxBodyFall(p, k)` (`src/05-audio.js:762-764`) -> `auOut(pos, ...)` (`src/05-audio.js:110-113`). Commit `485078e` added `lift: 0.5` at `src/09-game.js:94` and `Number.isFinite` defaults for `mag`/`lift` at `src/06h-ragdoll.js:79`.
    - Residual defensive gap left untouched in `src/`: `sfxBodyFall` (`src/05-audio.js:763`) uses `const d = pos.distanceTo(camera.position); if (d > 40) return;` — if `pos` ever contains `NaN`, `d` is `NaN` and `NaN > 40` evaluates to `false`, letting `NaN` pass into `Math.min(d / 343, 0.12)` (`src/05-audio.js:764`) and `auOut` (`src/05-audio.js:110-113`), which assigns non-finite `NaN` values to `lp.frequency.value`, `p.positionX/Y/Z.value`, and `s.gain.value` (`AudioParam` non-finite `TypeError`). Guarding `if (!(d <= 40)) return;` (plus finite checks on `pos`/`k`) in `sfxBodyFall` and `auOut` would close that residual path.

## 5. `tools/dev/efc/test-downed-net.mjs`

- **Results (22 Dec 2026, cards G18 to G20)**: 1 failure in 3 on `beta` 6b2bab4; it also passed on 7bfa72a.
- **What fails**: the last part, where a host Warden executes a downed guest. In the failing run no execution started in 12 s (the host's
  execution log stayed empty), so `the guest sees the executioner draw the pistol` failed.
- **Likely cause (not proven)**: positions are drawn at random and the host stands 40 m away in the open, so the placed Warden may pick the host
  as its target instead of the downed guest.
- **Suggested fix**: seed `Math.random` on both pages, put the host out of the Warden's sight, and print the Warden's target when it fails.
- **Fixed on 22 Dec 2026 (W54)**, 9 of 9 runs. Two causes, both in the test: a wall put the host 14.6 m from the guest and nobody is executed with
  a friend within `EFC.cfg.execGuard` (15 m); and the Warden, who had not seen the guest, strolled off before the host heard the guest was down.

## 6. `tools/dev/efc/test-warden-cover.mjs`

- **Fixed on 22 Dec 2026**: the elite Warden's dash (S23, `a53883c`) counted as a step out of cover (13 of 24 seeded tries; 0 of 24 with the
  dash off), and some runs placed every Warden where `findCover` has nothing within reach, so nobody took cover (now 12 of 12 seeds do).
- **Still fails, 2 of 6 runs**: once `maxOff` 1.25 m instead of under 0.9 m, once a single step (1 of about 2,400) with the move `strafe`.
- **Likely causes (not proven)**: the second part starts while the Warden is still running, so he slides past the half step; a Warden that has
  just entered the `fight` tactic may keep the engine's starting move `strafe` for one step before `efcWcFightMove` picks another.
- **Suggested fix**: stop the Warden (`vel`, `path`, `goal`) before the second part, and look at where `b.move` is first set in
  `src/07b-tactics.js`. The strafe check should stay as strict as it is.
- **Fixed on 22 Dec 2026 (W54)**, seeded (`SEED=n`). The second part inherited the first: time in cover (after 12 s the engine has him choose
  again), called moves, grenades, no sight of the player, a squad that breaks. It now lets those play out and starts with him alone and in view.

## 7. `tools/dev/efc/test-loya-ally-classes.mjs`, the `steady` part

- **Symptom** (22 Dec 2026): `"used":0,"shots":0`, the sharpshooter never spots the hostile in 30 s. `SEED=21` fails, seeds 3, 7 and 12 pass,
  the same with and without W65; once in a full run on the default seed.
- **Likely cause (not proven)**: the spot picked for him depends on the seed, and from some he has no clear line once he moves.
- **Re-run alone**: `node tools/dev/efc/test-loya-ally-classes.mjs steady`.

## 8. `tools/dev/efc/test-loya-action-stutter.mjs`

- **Fixed on 22 Dec 2026 (W54)**, 7 of 7 runs, 6 of them three at a time. On a busy machine the bandage had no picture yet: pictures are drawn in the
  order of the loadout, ammunition before the bandage, and the test read the order after the ammunition had gone into the guns. The time budgets
  now grow with the slowest idle frame, and the middle first use is held to 60 ms, with 150 ms as the limit for any single one.

## 9. `tools/dev/efc/test-loya-minefields.mjs`, the sapper part

- **Symptom** (22 Dec 2026): failed twice, then passed five times. Not found again in 8 runs. It prints what was there: read that first.
- **U04, 30 Dec 2026: not found in 255 tries** with the test's own setting (response 1): 220 on the builds of 22 and 23 Dec, 35 on today's. No cause to show.
  In a raid at response 3 he does stop now and then (3 of 21 at the roadblock): the enemy's APC is firing at him, and field work waits for quiet, as designed.
  Paths can end up to 2.4 m short of a job; he walks the rest by himself, now with a limit of 3 m (`EFC_AW.short` was asked for and never given a value).
- `test-loya-radio-operator.mjs` was here too. Cause found on 23 Dec: now and then every man who could be the Runner has a sniper rifle, and the raid
  has no Runner. The test now starts another raid.

## 10. Allied abilities: `test-loya-ally-blasts.mjs` (breach) and `test-loya-ally-classes.mjs` (smoke)

- **Symptom** (full run on 8177203c, 23 Dec 2026): the breach came after 12 s and did no damage (`hp` 100, `n` 1, `stun` 1); the smoke came
  (`clouds` 1) but never stood between the hostile and you (`block` false).
- **Not found again**: breach 4 of 4 and smoke 8 of 8 pass alone, on several seeds.
- **U04, 30 Dec 2026, the breach.** On that build (8177203c) 7 of 200 breaches failed: 6 times he never got to the wall (his path ended 1.4 to 1.6 m short), once the charge
  went off and hurt nobody. df0258b0 (23 Dec) cured the first. The second still came once in 48 in the village and once in the Suburbs: the check looked from
  another point than the blast does, and that point could lie inside a low sill. The check now looks from where the blast looks (`efcAbWall`). After it 60 of 60, and
  part `walls` of the test breaches ten walls in the Suburbs.
- **Still open: a second, rarer failure.** Twice on 30 Dec the whole test failed at the breach on a busy machine (`hp` 100, `n` 1, no damage in 12 s, then in 22 s), the same
  look as on 23 Dec. About 150 more breaches in the same place, 25 of them in full runs, some under the same load, passed. Not the cause: a glimpse of the enemy, after which he
  starts again 6 s later (`n` would be 2, or the blast comes by 12 s). The test now prints every step he took and every blast when it fails: read that first.
- The smoke was not looked into.

## Seen 24 Dec 2026 (pathfinding runs)

- `test-loya-battles.mjs crossroads`, "the squads fight without you": now and then nobody has fallen after 70 s. The same on the build before the pathfinding work (1 of 8 seeded fights there, 0 of 8 after it). A lone failure here is chance.
- `test-loya-keyboard.mjs`, "waiting for .efc-hb": failed now and then on every build. The menu puts the focus on its first tab a frame after it opens, sometimes after the test had put it on Handbook. The test waits for that now: 3 of 3.
- `test-music.mjs`, "currentTime ... non-finite": the test read a song's length before the song had loaded. It waits now.
- `test-warden.mjs` (c): a guard 45 m or more away who holds his post may see a player who stands in the open. The test now asks that the post in front of the player sees him first.

## 1 Jan 2027

Full run 53095037027 on 2a7ea249: every check passed, two only at the second try.

- `test-loya-ally-blasts.mjs` (the breach, number 10 above): found, and it was the test. Above 175 pictures a second the game moves half of
  the soldiers in each picture, by the picture's number (`HF.k`). The test steps the raid without drawing, so that number stood still and
  half of the men never moved: the watched man's body stayed at his old post, 61 m from the charge. It needs a machine that draws the menu
  that fast, so it was rare. With `HF.k = 2` set by hand it failed the same way. `harness.mjs` now keeps it at 1, for every test that
  steps the raid itself.
- `test-loya-soldier-drop.mjs`: 169 textures after the third walk against 168 after the second; one late picture, not seen before. When the third walk
  differs the test now takes a fourth, which must leave the same number as the third: a leak grows with every walk.
