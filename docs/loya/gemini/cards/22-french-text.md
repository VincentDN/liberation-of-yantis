# Gemini card G22: French text the player still sees (core)

Written 20 Dec 2026 from `beta` 14a7e28. Paste everything below the line into a fresh Gemini session, one card per session.

---

You are working on **Liberation of Yantis** (LoYa), Vincent De Nil's PvE extraction shooter, repo `VincentDN/liberation-of-yantis`
(private). Read `AGENTS.md` first and follow it, then `docs/loya/LANES.md`. Global-scope script: every new top-level name starts
with `EFC`/`efc`; the inherited engine (`src/*.js`, French) stays French and is touched only where this card says so. Rule zero is
**port, never reinvent**: if Claudov, Riposte or Partisan already has a system for this, extend it. Ask Vincent before you replace one.

## Branch and merge (read twice)

- Base: `git fetch origin beta && git checkout -b neon/g22-french-text origin/beta`. Before you start, read the newest commits on
  `beta` (`git log origin/beta -20`) that touch your files, and build on them.
- Work and commit on `neon/g22-french-text` only. When the card is done and green: `git fetch origin beta`, merge `origin/beta` into your
  branch, re-run the checks, then merge your branch into `beta` (`git checkout beta && git merge --no-ff neon/g22-french-text`) and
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

## Card G22: French words the player still sees

Lane: core. Size: M.

The engine is French and stays French **in code**, but every word the player sees must be English. Player text goes through the
i18n layer (`i18n/en.txt`, checked by `python3 tools/dev/check_i18n.py`, with `i18n/ignore.txt` for strings that are not text).
Some French still reaches the screen (Riposte menus, tooltips, HUD lines, toasts, settings labels, map and item names, death and
result screens, the island page).

**Do:** 1) Find it: walk the screens headless (title menu, every Settings tab, stash, operator, raid HUD, pause menu, mag check,
downed and death screens, extract result and level-up, range, Kaiser Cat talk, tuning board, island page) and collect visible text
(`document.body.innerText` per screen, plus canvas text you can find in code); flag French words. Also grep the LoYa and engine
sources for French strings that reach `textContent`/`innerHTML` without going through i18n. 2) Fix each through the i18n layer
(an English entry in `i18n/en.txt`), the way existing strings are translated. Never rename French identifiers in engine code.
3) Text you would have to invent (a name, a place, lore) is not yours to write: list it for Vincent. Keep tone short and plain.

**Files you may change:** `i18n/en.txt`, `i18n/ignore.txt` (only for real non-text strings), LoYa files under `src/efc/` and
`island/` where a string bypasses i18n (route it through i18n; do not reword). Engine files: write the change in your report.

**Test:** `check_i18n.py`, `test-ui.mjs`, `test-fonts.mjs`; add `tools/dev/efc/test-loya-english.mjs` that visits the screens
above and fails on a list of common French words (`Partie`, `Joueur`, `Arme`, `Munitions`, `Retour`, `Paramètres`, `Charger`,
...: build the list from what you found) in visible text. Report the list of strings you fixed and those left for Vincent.
