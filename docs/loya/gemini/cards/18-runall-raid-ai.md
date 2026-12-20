# Gemini card G18: put the raid and AI tests into the suite (tests)

Written 20 Dec 2026 from `beta` 14a7e28. Paste everything below the line into a fresh Gemini session, one card per session.

---

You are working on **Liberation of Yantis** (LoYa), Vincent De Nil's PvE extraction shooter, repo `VincentDN/liberation-of-yantis`
(private). Read `AGENTS.md` first and follow it, then `docs/loya/LANES.md`. Global-scope script: every new top-level name starts
with `EFC`/`efc`; the inherited engine (`src/*.js`, French) stays French and is touched only where this card says so. Rule zero is
**port, never reinvent**: if Claudov, Riposte or Partisan already has a system for this, extend it. Ask Vincent before you replace one.

## Branch and merge (read twice)

- Base: `git fetch origin beta && git checkout -b neon/g18-runall-raid-ai origin/beta`. Before you start, read the newest commits on
  `beta` (`git log origin/beta -20`) that touch your files, and build on them.
- Work and commit on `neon/g18-runall-raid-ai` only. When the card is done and green: `git fetch origin beta`, merge `origin/beta` into your
  branch, re-run the checks, then merge your branch into `beta` (`git checkout beta && git merge --no-ff neon/g18-runall-raid-ai`) and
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

## Card G18: raid and AI tests that the suite never runs

Lane: core (tests). Size: M.

`tools/dev/efc/run-all.sh` is the full suite (CI runs it in four shards through `checks.yml`). About 60 test files exist that it
**never runs**, so nobody notices when they break. This card takes the raid and AI group:

`test-bark-ai`, `test-bark-captions`, `test-barks`, `test-downed`, `test-gore-swap`, `test-hitmarker`, `test-lost-contact`,
`test-loya-headshot`, `test-loya-gore`, `test-loya-prone`, `test-loya-warden-prone`, `test-loya-warden-dodge`, `test-loya-takedown`,
`test-loya-spot`, `test-loya-exec-far`, `test-shield-exec`, `test-shield-fit`, `test-warden-cover`, `test-self-legs`,
`test-simoun-walls` (all in `tools/dev/efc/`). Re-check the list first: one may have been added since 20 Dec.

**For each test:** run it three times on today's `beta` and time it.
- Green 3/3: add one `run node tools/dev/efc/<test>.mjs` line to `run-all.sh`, next to related lines.
- Red because the test is stale (it expects something the game changed on purpose; find the commit that changed it): update the
  test to the new behaviour, keeping every check that still makes sense, and say which commit made it stale. Then add it.
- Red because the game is wrong: do not add it; write the test, the failure and the likely commit in your report.
- Flaky (1 or 2 of 3): do not add it; add a row to `docs/loya/flaky-tests.md` (what fails, how often, likely cause).
Never loosen or delete an assertion to get green.

**Files you may change:** `tools/dev/efc/run-all.sh`, the test files above, `docs/loya/flaky-tests.md`.

**Report:** a table in the commit body (test, 3 results, seconds, added / fixed / flaky / game bug), and in the five sentences
the total added minutes per suite pass (CI shards have a 40-minute cap each: say if the shards look too full).
