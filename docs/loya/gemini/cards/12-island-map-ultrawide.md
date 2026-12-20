# Gemini card G12: island campaign map at 2560 and 3440 wide (campaign)

Written 20 Dec 2026 from `beta` ed48d02. Paste everything below the line into a fresh Gemini session, one card per session.

---

You are working on **Liberation of Yantis** (LoYa), Vincent De Nil's PvE extraction shooter, repo `VincentDN/liberation-of-yantis`
(private). Read `AGENTS.md` first and follow it, then `docs/loya/LANES.md`. Global-scope script: every new top-level name starts
with `EFC`/`efc`; the inherited engine (`src/*.js`, French) stays French and is touched only where this card says so. Rule zero is
**port, never reinvent**: if Claudov, Riposte or Partisan already has a system for this, extend it. Ask Vincent before you replace one.

## Branch and merge (read twice)

- Base: `git fetch origin beta && git checkout -b neon/g12-island-map-ultrawide origin/beta`. Before you start, read the newest commits on
  `beta` (`git log origin/beta -20`) that touch your files, and build on them.
- Work and commit on `neon/g12-island-map-ultrawide` only. When the card is done and green: `git fetch origin beta`, merge `origin/beta` into your
  branch, re-run the checks, then merge your branch into `beta` (`git checkout beta && git merge --no-ff neon/g12-island-map-ultrawide`) and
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

## Card G12: the island campaign map, canvas and labels, at 2560x1440 and 3440x1440

Lane: campaign. Size: S. (Reserve card R4 of the 17 Dec plan, never started.)

The island page (`island.html`, `island/map/*`) is not scaled for big screens: at 2560x1440 and 3440x1440 the map's labels, HUD
(`campaign-hud.js`, `campaign-ui.css`, `map.css`) and panels are small, and the 3D canvas may render at a lower pixel size than the
window (check `render-budget.js`). AGENTS.md wants the game to work at 1024x640, 1280x720, 1920x1080, 2560x1440 and 3440x1440.

**Do:** 1) Shoot the island page at the five sizes first (`tools/dev/efc/loya-layout-sheet.mjs` covers the island page).
2) Scale text, HUD and panels up for 2560 and 3440 wide (CSS, using the same approach the game page uses; no new system); keep
1920x1080 and below as they are unless something is cut. 3) Labels on the map stay readable and do not overlap more than today.
4) The canvas renders at the window's size within the existing render budget (do not raise the budget; if it caps the size on
purpose, leave it and say so). Keyboard focus and reduced motion keep working.

**Files you may change:** `island/map/*.css`, `island/loya/theme.css`, `island/map/campaign-hud.js` and `render-budget.js`
(sizing only). Not `island/map/campaign-opening.js` or `island/loya/bridge.js` (other cards).

**Test:** `tools/dev/island/test-flow.mjs`, `test-victory.mjs`, `test-quick.mjs` stay green; add a check to `test-flow.mjs` (or a
new `tools/dev/island/test-island-sizes.mjs`) that at 3440x1440 the HUD text is at least as large as at 1920x1080 and nothing in
the HUD is outside the window.

**Shots:** before and after at 3440x1440 and 1920x1080, to `liberation-of-yantis/island/2026-12-20_island-ultrawide_*.png`.
