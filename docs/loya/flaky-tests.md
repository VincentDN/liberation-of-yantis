# Flaky test triage (N8)

Report-only triage against `origin/beta` (`3146ba2`, build `224467e4f7d0`, served locally over HTTP with `--mute-audio` in headless Chromium). Each test was run 3 times sequentially. No fixes are applied in this PR.

## Summary

| Test | Runs (pass/total) | Classification | Old or new? | One-line suggested fix |
|---|---:|---|---|---|
| `tools/dev/efc/test-spawns.mjs` | **3 / 3** | Passing on `beta` | Old (fixed in `f65e258`) | Already fixed on `beta`; if ever run with equipped armour, raise raw test damage above `150` so `dmg * aiDmg * (1 - cut) >= 100`. |
| `tools/dev/efc/test-hit-react.mjs` | **3 / 3** (flaked on 4th extended run) | Flaky | Old test + LoYa `2da4614` / Marksman | Seed `Math.random` (`efcRng`) + `insertSeed` before `startSolo`, pick a non-Marksman `e4` with clear `efcStgWall` fall direction, and wait `tipFall + tipLie + tipUp + 3 s`. |
| `tools/dev/efc/test-warden.mjs` | **0 / 3** | Deterministic fail | **Old** (Claudov `391dfc8`, 6 Dec burndown) | Accept `Marksman ` names and exclude `e.efcMarksman` (`efcPost === -1`) from post-radius and `EFC.wd.posts[e.efcPost]` checks. |
| `tools/dev/efc/test-range.mjs` | **5 / 5** HTTP (post-fix) | Fixed (N-T4, pick race) | Old / LoYa `#range` race | Pauses `requestAnimationFrame` after `#range` boot (restored for `shot`), zeroes `PL.ent.vel` in `extra`, and guards `ui:busy`/dialogs before scripted picks; baseline (`4458b01b`) also passed `5 / 5` (`485078e` fixed the body-fall NaN). |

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
