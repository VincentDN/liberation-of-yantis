# Gemini card G11: raid inventory at ultrawide sizes (stash)

Written 20 Dec 2026 from `beta` ed48d02. Paste everything below the line into a fresh Gemini session, one card per session.

---

You are working on **Liberation of Yantis** (LoYa), Vincent De Nil's PvE extraction shooter, repo `VincentDN/liberation-of-yantis`
(private). Read `AGENTS.md` first and follow it, then `docs/loya/LANES.md`. Global-scope script: every new top-level name starts
with `EFC`/`efc`; the inherited engine (`src/*.js`, French) stays French and is touched only where this card says so. Rule zero is
**port, never reinvent**: if Claudov, Riposte or Partisan already has a system for this, extend it. Ask Vincent before you replace one.

## Branch and merge (read twice)

- Base: `git fetch origin beta && git checkout -b neon/g11-inventory-ultrawide origin/beta`. Before you start, read the newest commits on
  `beta` (`git log origin/beta -20`) that touch your files, and build on them.
- Work and commit on `neon/g11-inventory-ultrawide` only. When the card is done and green: `git fetch origin beta`, merge `origin/beta` into your
  branch, re-run the checks, then merge your branch into `beta` (`git checkout beta && git merge --no-ff neon/g11-inventory-ultrawide`) and
  push `beta`. **Never push to `main`, never commit on `main`, never dispatch Pages.** No pull requests.
- If a merge conflict touches a file outside this card's list, stop and report instead of resolving it. On a conflict in
  `tools/dev/efc/run-all.sh`, keep both lines.
- Other agents work in parallel today: a Claude thread on the AK grip and the workbench (`src/efc/18*`, `src/06*`,
  `22-efc-stash-mods.js`, `50-efc-ui-workbench.js`, `50b-efc-loya-bench3d.js`, `66-efc-range-workbench.js`) and a Gemini job on first-action stutter
  (`89b`, `89c`, `src/05a-sfx.js`, `src/09a-loading.js`, `docs/loya/PERF-S50.md`). Do not edit those files.
- The roadmap of Gemini cards and every card's full text are on `beta` in `docs/loya/gemini/`. If another card is named, read it there.

## Rules for every card

1. **Only the files this card lists.** If you need a change anywhere else, write the exact change in your report instead.
   Do not edit `docs/loya/ROADMAP.md` or `STATUS.md` (a docs card at the end does that), `NOTICE.md`, `build.py`, `.github/`.
2. If what the card asks for already exists on `beta`, stop and report that instead of writing a second version.
3. Never skip, loosen or delete an assertion to make a test pass. Never add retries or long sleeps to hide a race.
4. Before every commit: `python3 build.py`, `python3 tools/dev/check_decl.py`, `node tools/dev/efc/smoke.mjs`, plus the tests this
   card names. Browser runs are headless and muted (`--mute-audio`). Put the real output in the commit body; never claim a check
   you did not run. The full suite is too slow locally; run only the focused tests.
5. Commit style `feat|fix|test|docs(LOYA-<lane>): subject`; the body lists every file changed and what you verified.
6. Look: Claudov main-menu style (Inter / Barlow Condensed, grey capital lines, flat green dot). **Never eyebrow text. Never
   coloured stripes on container edges.** Art: low-poly, minimal texture. Player text is English.
7. No invented lore, place names or character names in game without Vincent's yes: use the text the card gives you.
8. Images you make for Vincent (shots, sheets): name them `YYYY-MM-DD_<what>.png`, attach them to your report and say where they
   are on disk; do not commit them. Vincent files them in his project folder `liberation-of-yantis/<topic>/`.
9. Never post `EFC_ANIM_KEY` anywhere. Never send emails.
10. **Report to Vincent when done:** at most five plain sentences: what you did, whether it passes, the commit on `beta`, what is
    left, and anything he must decide. No logs or command lists in the report: those go in the commit body.

---

## Card G11: the raid inventory overlay at 2560x1440 and 3440x1440

Lane: stash. Size: S. (Reserve card R3 of the 17 Dec plan, never started.)

The in-raid inventory overlay (`src/efc/92e-efc-loya-inventory-ui.js`, logic in `92d-efc-loya-inventory.js`, its CSS is injected
by 92e) is not scaled up for big screens: at 2560x1440 and 3440x1440 the grid and text are small, and dragging uses raw pointer
coordinates (`e.clientX`/`clientY`), so once the overlay is scaled the drag ghost and the drop cell can drift from the pointer.

**Do:** 1) Shoot the overlay first at 1024x640, 1280x720, 1920x1080, 2560x1440 and 3440x1440 (`tools/dev/efc/loya-layout-sheet.mjs`
already covers the stash; add the raid inventory to your own shot script if it does not). 2) Scale the overlay with the screen the
same way the stash and operator screens already do (find how they scale, port that; no new scaling system). 3) Make drag and drop
use coordinates corrected for that scale, so the ghost sits under the pointer and the item lands in the cell under the pointer at
every size. Rotating with R (F16) must keep working. No change below 1920x1080 unless something is cut off there.

**Files you may change:** `src/efc/92e-efc-loya-inventory-ui.js`, `92d-efc-loya-inventory.js` (pointer maths only),
`tools/dev/efc/test-inventory-drag.mjs` (add a scaled-window case; do not loosen what is there), a shot script of your own.

**Test:** `test-inventory-drag.mjs` with the new 3440x1440 case (drag a gun into a known cell, assert it lands there),
`test-inventory-layout.mjs`, `test-loya-inventory.mjs`, `test-inventory-keys.mjs`.

**Shots:** before and after at 3440x1440 and 1280x720, to `liberation-of-yantis/raid-hud/2026-12-20_inventory-ultrawide_*.png`.
