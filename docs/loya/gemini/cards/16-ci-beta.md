# Gemini card G16: full test suite green on beta (core, tests)

Written 20 Dec 2026 from `beta` ed48d02. Paste everything below the line into a fresh Gemini session, one card per session.

---

You are working on **Liberation of Yantis** (LoYa), Vincent De Nil's PvE extraction shooter, repo `VincentDN/liberation-of-yantis`
(private). Read `AGENTS.md` first and follow it, then `docs/loya/LANES.md`. Global-scope script: every new top-level name starts
with `EFC`/`efc`; the inherited engine (`src/*.js`, French) stays French and is touched only where this card says so. Rule zero is
**port, never reinvent**: if Claudov, Riposte or Partisan already has a system for this, extend it. Ask Vincent before you replace one.

## Branch and merge (read twice)

- Base: `git fetch origin beta && git checkout -b neon/g16-ci-beta origin/beta`. Before you start, read the newest commits on
  `beta` (`git log origin/beta -20`) that touch your files, and build on them.
- Work and commit on `neon/g16-ci-beta` only. When the card is done and green: `git fetch origin beta`, merge `origin/beta` into your
  branch, re-run the checks, then merge your branch into `beta` (`git checkout beta && git merge --no-ff neon/g16-ci-beta`) and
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

## Card G16: the full test suite on `beta`

Lane: core. Size: M. **Run this after the other cards have merged** (G01-G15 and G18-G37; G18-G20 add about 60 tests to the suite), just before G17.

The full suite runs on GitHub, not locally (over 2 hours on one machine): `.github/workflows/checks.yml`, four shards
(`EFC_SHARD` in `tools/dev/efc/run-all.sh`), started by `workflow_dispatch`. Dispatch it on `beta`
(`gh workflow run checks.yml --ref beta`, or the API equivalent). If you cannot dispatch from where you run, stop and tell Vincent.

**Do:** 1) Dispatch, wait, and read every red check's log. 2) For each red: if it is the test that is wrong (stale expectation, a
race in the test), fix the test; if the game is wrong, make the smallest fix in the LoYa file that owns it (`src/efc/` only, never
an engine file: write that change in your report), and name the commit that broke it. 3) Re-dispatch until green, or until two runs
in a row show only the same known flakes. 4) Record every flake in `docs/loya/flaky-tests.md`: test, how often, what fails, likely
cause. Never skip, quarantine, loosen or delete a test or an assertion to get green.

**Files you may change:** `tools/dev/**` tests, `docs/loya/flaky-tests.md`, and small LoYa-only game fixes as above. Not
`.github/`, `build.py` or engine files.
