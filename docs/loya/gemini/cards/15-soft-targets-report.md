# Gemini card G15: soft targets report (report only)

Written 20 Dec 2026 from `beta` ed48d02. Paste everything below the line into a fresh Gemini session, one card per session.

---

You are working on **Liberation of Yantis** (LoYa), Vincent De Nil's PvE extraction shooter, repo `VincentDN/liberation-of-yantis`
(private). Read `AGENTS.md` first and follow it, then `docs/loya/LANES.md`. Global-scope script: every new top-level name starts
with `EFC`/`efc`; the inherited engine (`src/*.js`, French) stays French and is touched only where this card says so. Rule zero is
**port, never reinvent**: if Claudov, Riposte or Partisan already has a system for this, extend it. Ask Vincent before you replace one.

## Branch and merge (read twice)

- Base: `git fetch origin beta && git checkout -b neon/g15-soft-targets-report origin/beta`. Before you start, read the newest commits on
  `beta` (`git log origin/beta -20`) that touch your files, and build on them.
- Work and commit on `neon/g15-soft-targets-report` only. When the card is done and green: `git fetch origin beta`, merge `origin/beta` into your
  branch, re-run the checks, then merge your branch into `beta` (`git checkout beta && git merge --no-ff neon/g15-soft-targets-report`) and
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

## Card G15: how the build stands against the soft targets (report only, no fixes)

Lane: core. Report only: **no game code changes.**

AGENTS.md soft targets: renders within 30 s (aim under 10 s), under 50 MB before the first frame, 45 fps or more at 1080p, under
1.2 GB memory; works at 1024x640 to 3440x1440. Measure what can be measured honestly and write it down.

**Measure:** 1) Download weight: `node tools/dev/loya/load-weight.mjs` for `simoun`, `claudov`, `sable` and `embruns` (Yantov
Harbour), plus the main menu: bytes before the first frame, on leaving the menu, and to start each raid. 2) Time to first frame and
to the main menu, headless (wall-clock, three runs, median). 3) JS heap after the menu and after 60 s of a raid
(`performance.memory` or CDP `Runtime.getHeapUsage`). 4) The size of `dist/` and its 20 biggest files.
**Headless frame times mean nothing** (SwiftShader, no GPU): do not report fps from the container; say that fps needs Vincent's PC
(Settings > Video > "Show performance" and the in-game "Performance report"), and give him the three steps to collect it.

**Write:** `docs/loya/qa/2026-12-20-soft-targets.md`: one table per measure, each row against its target (OK / over by N), the
commands you ran, and the five biggest wins you see (for example, a pack loaded before the first frame that could load later),
as suggestions only. Do not touch `docs/loya/PERF-S50.md` (another job is writing there today).

**Files you may change:** the new report, and new measuring scripts under `tools/dev/loya/` if the existing ones cannot do it.
