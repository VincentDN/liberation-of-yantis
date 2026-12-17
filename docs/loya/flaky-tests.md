# Flaky test triage (N8)

Report-only triage against `origin/beta` (`3146ba2`, build `224467e4f7d0`, served locally over HTTP with `--mute-audio` in headless Chromium). Each test was run 3 times sequentially. No fixes are applied in this PR.

## Summary

| Test | Runs (pass/total) | Classification | Old or new? | One-line suggested fix |
|---|---:|---|---|---|
| `tools/dev/efc/test-spawns.mjs` | **3 / 3** | Passing on `beta` | Old (fixed in `f65e258`) | Already fixed on `beta`; if ever run with equipped armour, raise raw test damage above `150` so `dmg * aiDmg * (1 - cut) >= 100`. |
| `tools/dev/efc/test-hit-react.mjs` | **5 / 5** on `unstable` | Fixed (N20 / `2b48327`) | Old test + LoYa `2da4614` / Marksman | Already landed in `2b48327` (`efcRng` + `insertSeed`, `!e.efcMarksman`, clear `efcProne`/`efcPlate`, `efcStgWall` fall dir, wider wait); `5 / 5` on `origin/unstable` (pre-N20 revert `2b48327^` also passed `5 / 5`). |
| `tools/dev/efc/test-warden.mjs` | **0 / 3** | Deterministic fail | **Old** (Claudov `391dfc8`, 6 Dec burndown) | Accept `Marksman ` names and exclude `e.efcMarksman` (`efcPost === -1`) from post-radius and `EFC.wd.posts[e.efcPost]` checks. |
| `tools/dev/efc/test-range.mjs` | **1 / 3** | Flaky | Old / LoYa `#range` race | Pause `requestAnimationFrame` during scripted `efcRangePick()` checks, zero `PL.ent.vel` at line 73, and guard against `ui:busy`/dialog state before picking. |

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
- **Results**: Run 1 FAIL (exit 1), Run 2 FAIL (exit 1), Run 3 FAIL (exit 1).
- **What fails**: Test imports cleanly (no import failure) and boots Simoun, then fails deterministically on `Marksman Tolvar` (`src/efc/82-efc-marksman.js`, `efcPost === -1`, elevated roof perch):
  1. Line 59: `FAIL (a)` name check `/^(Shield )?Warden /` rejects `"Marksman Tolvar"`.
  2. Line 61: `FAIL (a)` post-radius check gets `null` distance for `Marksman Tolvar` (`efcPost === -1`).
  3. Line 79: crashes inside `simRun` indexing `EFC.wd.posts[e.efcPost].x` when `e.efcPost === -1`.
- **Error**:
  ```text
  page.evaluate: TypeError: Cannot read properties of undefined (reading 'x')
      at simRun (.../tools/dev/efc/harness.mjs:41:15)
      at .../tools/dev/efc/test-warden.mjs:79:20
  ```
- **Old or new**: **Old** — inherited from Escape From Claudov `391dfc8` when `82-efc-marksman.js` was added without updating `test-warden.mjs` (already recorded in `docs/plans/2026-12-06-burndown-roadmap.md:196`).
- **Suggested fix**: Update `tools/dev/efc/test-warden.mjs` to accept `Marksman ` names and handle `e.efcMarksman` (`efcPost === -1`) separately from guard-post Wardens.

## 4. `tools/dev/efc/test-range.mjs`

- **Command**: `node tools/dev/efc/test-range.mjs`
- **Results**: Run 1 FAIL (exit 1), Run 2 PASS (exit 0), Run 3 FAIL (exit 1).
- **What fails**: Section `extra` (`tools/dev/efc/test-range.mjs:69-98`) — after `#range` boot, all 34 weapons, and infinite ammo pass, `efcRangePick()` returns `null` for all 5 grenades and knives (`nade:frag`, `nade:flash`, `nade:smoke`, `nade:knife`, `blade:combat`), while all 18 wall texts immediately after still decode normally.
- **Error**:
  ```text
  {"take":{"nade:frag":"picked null","nade:flash":"picked null","nade:smoke":"picked null","nade:knife":"picked null","blade:combat":"picked null"}, ...}
  AssertionError [ERR_ASSERTION]: every grenade and knife can be taken
      at file:///.../tools/dev/efc/test-range.mjs:98:10
  ```
- **Old or new**: Race condition in `test-range.mjs` (live `requestAnimationFrame` is not paused during scripted camera/player placement, `PL.ent.vel` is not zeroed at line 73 unlike line 43, and `KeyF` dispatch across all 34 weapons in `takes` can interact with live frames / range bench state).
- **Suggested fix**: Pause `requestAnimationFrame` during scripted `efcRangePick()` loops in `test-range.mjs`, zero `PL.ent.vel` at line 73, and assert `!efcCall('ui:busy') && !EFC_BENCH.dialog?.open` before the grenade/knife loop.
