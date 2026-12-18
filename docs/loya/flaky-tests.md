# 2026-12-18 - LoYa test-loya-* 3x flaky report (N-D2)

Report-only run against `origin/unstable` (`0274bc8`, build `4c3e9bd9c0cf`) served over local HTTP (`http://127.0.0.1:8231/index.html`) in headless Chromium with `--mute-audio`, 1 test at a time, 5-minute hang timeout per run. Stopped at the 1-hour N-D2 time box after completing 9 tests 3 times each plus 1 run of a 10th test. No fixes applied; no tests or `src/` files changed.

- **Summary (completed 3x)**: 8 passing (`3 / 3`), 0 flaky, 1 always failing (`0 / 3`: `test-loya-ak.mjs:50`), 1 incomplete at time box (`test-loya-gunship.mjs` `1 / 1` run), 20 not run within the 1-hour box.

| Test | Passes (out of 3) | Classification | First error line & assertion line |
| --- | --- | --- | --- |
| `tools/dev/efc/test-loya-ak.mjs` | **0 / 3** | always failing | `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:` (`tools/dev/efc/test-loya-ak.mjs:50`) |
| `tools/dev/efc/test-loya-body-loot.mjs` | **3 / 3** | passing | - |
| `tools/dev/efc/test-loya-convoy.mjs` | **3 / 3** | passing | - |
| `tools/dev/efc/test-loya-difficulty.mjs` | **3 / 3** | passing | - |
| `tools/dev/efc/test-loya-escalation.mjs` | **3 / 3** | passing | - |
| `tools/dev/efc/test-loya-exec-far.mjs` | **3 / 3** | passing | - |
| `tools/dev/efc/test-loya-gore.mjs` | **3 / 3** | passing | - |
| `tools/dev/efc/test-loya-gunship-range.mjs` | **3 / 3** | passing | - |
| `tools/dev/efc/test-loya-gunship.mjs` | **1 / 1** | incomplete (time box) | Run 1 PASS (272.6s); runs 2-3 deferred at 1-hour time box |
| `tools/dev/efc/test-loya-headshot.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-inventory.mjs` | **3 / 3** | passing | - |
| `tools/dev/efc/test-loya-levelup.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-listen.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-loading.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-missions.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-molotov.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-operator.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-prone.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-quick.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-radio-chatter.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-radio-mix.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-ragdoll-nan.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-raid.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-recovery.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-s50-stutter.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-slowmo.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-spot.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-takedown.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-warden-dodge.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |
| `tools/dev/efc/test-loya-warden-prone.mjs` | **0 / 0** | not run (time box) | Not run before 1-hour time box |

### Failure detail (`0 / 3`)

- `tools/dev/efc/test-loya-ak.mjs` (`128.2s`, `129.0s`, `124.5s`): fails deterministically on all 3 runs at `tools/dev/efc/test-loya-ak.mjs:50`:
  ```text
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
    actual:   [ false, true, 'playing', [ 'red', 'ak_drum', 'ak_pt1' ], 75, true ]
    expected: [ false, false, 'playing', [ 'red', 'ak_drum', 'ak_pt1' ], 75, true ]
  ```
  (`efcUiOverlayOpen()` returned `true` instead of `false` after clicking `.efc-bench-save`.)

---

# Flaky test triage (N8)

Report-only triage against `origin/beta` (`3146ba2`, build `224467e4f7d0`, served locally over HTTP with `--mute-audio` in headless Chromium). Each test was run 3 times sequentially. No fixes are applied in this PR.

## Summary

| Test | Runs (pass/total) | Classification | Old or new? | One-line suggested fix |
|---|---:|---|---|---|
| `tools/dev/efc/test-spawns.mjs` | **3 / 3** | Passing on `beta` | Old (fixed in `f65e258`) | Already fixed on `beta`; if ever run with equipped armour, raise raw test damage above `150` so `dmg * aiDmg * (1 - cut) >= 100`. |
| `tools/dev/efc/test-hit-react.mjs` | **3 / 3** (flaked on 4th extended run) | Flaky | Old test + LoYa `2da4614` / Marksman | Seed `Math.random` (`efcRng`) + `insertSeed` before `startSolo`, pick a non-Marksman `e4` with clear `efcStgWall` fall direction, and wait `tipFall + tipLie + tipUp + 3 s`. |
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
- **Results**: Run 1 PASS, Run 2 PASS, Run 3 PASS on `origin/beta` (during extended verification on the same baseline, run 4 failed on `(2d)` tip-over).
- **What fails**: Section `(2d)` C27-4 tip-over / get-up check (`tools/dev/efc/test-hit-react.mjs:59-73, 112-114`). Unseeded `startSolo` spawns `e4` at a random spot; when `e4` stands next to a wall/prop (or is the roof Marksman), pushing along fixed `+x` catches the ragdoll above `0.8 m` (`headMin`), and the fixed `150`-tick (`5.0 s`) loop leaves no margin beyond `EFC_STG.tipMax` while also allowing post-get-up bot crouching to drop `headEnd` below `1.2 m`.
- **Error**:
  ```text
  AssertionError [ERR_ASSERTION]: he goes down: head 0.86
      at file:///.../tools/dev/efc/test-hit-react.mjs:112:10
  ```
- **Old or new**: Old unseeded test, made more sensitive by LoYa's 8 Dec knock-down/plate tuning (`2da4614`) and Simoun's roof Marksman.
- **Suggested fix**: Seed `Math.random` with `efcRng` and fix `EFC.cfg.insertSeed` before `startSolo`, exclude `efcMarksman`, clear `e4.efcPlate`/`e4.efcProne`, push along the clearest `efcStgWall` cardinal direction, and wait `tipFall + tipLie + tipUp + 3 s` stopping once `e4` finishes standing up.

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
