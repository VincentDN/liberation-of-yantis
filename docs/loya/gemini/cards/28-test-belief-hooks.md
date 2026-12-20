# Gemini card G28: test the Yantis belief hooks on the game page (tests only)

Written 20 Dec 2026 from `beta` 14a7e28. Paste everything below the line into a fresh Gemini session, one card per session.

---

You are working on **Liberation of Yantis** (LoYa), Vincent De Nil's PvE extraction shooter, repo `VincentDN/liberation-of-yantis`
(private). Read `AGENTS.md` first and follow it, then `docs/loya/LANES.md`. Global-scope script: every new top-level name starts
with `EFC`/`efc`; the inherited engine (`src/*.js`, French) stays French and is touched only where this card says so. Rule zero is
**port, never reinvent**: if Claudov, Riposte or Partisan already has a system for this, extend it. Ask Vincent before you replace one.

## Branch and merge (read twice)

- Base: `git fetch origin beta && git checkout -b neon/g28-test-belief-hooks origin/beta`. Before you start, read the newest commits on
  `beta` (`git log origin/beta -20`) that touch your files, and build on them.
- Work and commit on `neon/g28-test-belief-hooks` only. When the card is done and green: `git fetch origin beta`, merge `origin/beta` into your
  branch, re-run the checks, then merge your branch into `beta` (`git checkout beta && git merge --no-ff neon/g28-test-belief-hooks`) and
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

## Card G28: a test for the Yantis belief hooks already built on the game page

Lane: core. Tests only: **game code under `src/` and `island/` is read-only for this card.** If you think game code is wrong, say so with the file and line in your report. Drive things the way the game does (real input, real events); never call internal functions with made-up state to fake a pass. Style: `tools/dev/efc/test-loya-headshot.mjs` (comment header saying what is checked, `assert/strict`, "no page errors" at the end). Add the test as one line in `tools/dev/efc/run-all.sh` and run it three times in a row; all must pass. If a test for this already exists, stop and report that.

Built 16 Dec (YANTIS.md section 5; commit c6969e0 and after): **hook 2** death plays the lament Lai-lo Yantis
(`EFC_MUSIC.deathAnthem` in `src/efc/46-efc-music.js`), faded in on death and out on leave; **hook 4** six S52 radio captions
rewritten (the English lines in the chatter plan match what decodes); **hook 8** each militia cosmetic with an `origin` line
(`src/efc/93-efc-loya-cosmetics.js`) shows it under the rebel in the operator screen's Edit rebel panel; **hook 12** is covered by
card G07, skip it. Check each: a) dying in a raid starts the lament track (not anthem A) and leaving the death screen fades it out;
b) every caption line of the chatter plan decodes to the English text the plan gives (read where the plan lives from
`50b-efc-radio-chatter.js`); c) opening Edit rebel and picking each cosmetic with an `origin` shows that exact line; d) no page
errors. Look in `test-music.mjs`, `test-loya-radio-chatter.mjs` and `test-loya-operator.mjs` first: if one already checks a part,
skip that part and say so.

**Files you may change:** new `tools/dev/efc/test-loya-belief.mjs`, one line in `run-all.sh`.
