# Flaky test triage (N8)

Report-only triage against `origin/beta` (`3146ba2`, build `224467e4f7d0`, served locally over HTTP with `--mute-audio` in headless Chromium). Each test was run 3 times sequentially. No fixes are applied in this PR.

## Summary

| Test | Runs (pass/total) | Classification | Old or new? | One-line suggested fix |
|---|---:|---|---|---|
| `tools/dev/efc/test-spawns.mjs` | **3 / 3** | Passing on `beta` | Old (fixed in `f65e258`) | Already fixed on `beta`; if ever run with equipped armour, raise raw test damage above `150` so `dmg * aiDmg * (1 - cut) >= 100`. |
| `tools/dev/efc/test-hit-react.mjs` | **3 / 3** (flaked on 4th extended run) | Flaky | Old test + LoYa `2da4614` / Marksman | Seed `Math.random` (`efcRng`) + `insertSeed` before `startSolo`, pick a non-Marksman `e4` with clear `efcStgWall` fall direction, and wait `tipFall + tipLie + tipUp + 3 s`. |
| `tools/dev/efc/test-warden.mjs` | **3 / 3** (was 0 / 3 in N8) | Passing on `beta` | Old (fixed in `baba759`/`98792cb`/`8469a5e` + G10) | Fixed on `beta`; G10 added explicit Marksman rooftop perch and non-Marksman guard-post checks (20 Dec 2026). |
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
- **Results (20 Dec 2026, G10 on `beta`)**: Run 1 PASS, Run 2 PASS, Run 3 PASS (previously 0 / 3 on `3146ba2` in N8).
- **What failed before**: Test imported cleanly and booted Simoun, then failed deterministically on `Marksman Tolvar` (`src/efc/82-efc-marksman.js`, `efcPost === -1`, elevated roof perch):
  1. Name check `/^(Shield )?Warden /` rejected `"Marksman Tolvar"`.
  2. Post-radius check got `null` distance for `Marksman Tolvar` (`efcPost === -1`).
  3. `simRun` crashed indexing `EFC.wd.posts[e.efcPost].x` when `e.efcPost === -1`.
- **Old or new**: **Old** — inherited from Escape From Claudov `391dfc8` when `82-efc-marksman.js` was added without updating `test-warden.mjs`.
- **Fix applied**: Commits `baba759`, `98792cb`, and `8469a5e` accepted `Marksman ` names and filtered `e.efcPost >= 0` for guard-post checks. Card G10 tightened the guard-post check to require `b.efcMarksman` when `efcPost < 0`, added separate `(a)` and `(b)` Marksman rooftop perch assertions (bolt rifle `l96`, `roofH >= mkRoofH`, stays on perch and does not target parked player), and added a `(b)` check that no non-Marksman Warden lacks a guard post.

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
