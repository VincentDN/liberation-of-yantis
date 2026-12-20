# Gemini card G06: English signs in the Yantis script in the range (workbench)

Written 20 Dec 2026 from `beta` ed48d02. Paste everything below the line into a fresh Gemini session, one card per session.

---

You are working on **Liberation of Yantis** (LoYa), Vincent De Nil's PvE extraction shooter, repo `VincentDN/liberation-of-yantis`
(private). Read `AGENTS.md` first and follow it, then `docs/loya/LANES.md`. Global-scope script: every new top-level name starts
with `EFC`/`efc`; the inherited engine (`src/*.js`, French) stays French and is touched only where this card says so. Rule zero is
**port, never reinvent**: if Claudov, Riposte or Partisan already has a system for this, extend it. Ask Vincent before you replace one.

## Branch and merge (read twice)

- Base: `git fetch origin beta && git checkout -b neon/g06-range-signs origin/beta`. Before you start, read the newest commits on
  `beta` (`git log origin/beta -20`) that touch your files, and build on them.
- Work and commit on `neon/g06-range-signs` only. When the card is done and green: `git fetch origin beta`, merge `origin/beta` into your
  branch, re-run the checks, then merge your branch into `beta` (`git checkout beta && git merge --no-ff neon/g06-range-signs`) and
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

## Card G06: the Tutorial & Firing Range still shows the old French port signs

Lane: workbench (range). Size: S.

The range map (`src/efc/66-efc-range.js`, `kit: () => portKit()`) builds its sign and decal atlases with Riposte's `portKit()` from
`src/02l-port.js` (`PORT_SIGNS`: French port words). Yantov Harbour already fixed this **on its own map only**:
`src/efc/84b-efc-yantov-harbour.js` keeps a table of the French/Breton words on the left and what the sign says in Yantov on the
right, drawn as English words in the Yantis script, and swaps them in for its map. Do the same for the range, by porting the
harbour's method (read `84b` first, copy its approach, do not change `84b`).

- English words in the Yantis script, plain and short, fitting a militia hideout and firing range (for example "RANGE", "AMMO",
  "NO SMOKING", "ARMOURY", "EXIT"). Reuse the harbour's words where a sign is the same thing. No new place or person names.
- Do not change `src/02l-port.js` or `84b`. Swap the words from a range file, only while the range map is built.
- The Claudov map (`src/efc/60-efc-claudov.js`) uses `portKit()` too. **Do not change Claudov**; list in your report which of its
  signs are still French, for Vincent to decide.

**Files you may change:** new `src/efc/66-efc-range-signs.js` (or a few lines in `66-efc-range.js` if a hook is needed), new
`tools/dev/efc/test-range-signs.mjs`, one line in `run-all.sh`. Not `test-range.mjs`.

**Test:** `test-range-signs.mjs`: boot the range, assert none of the `PORT_SIGNS` French words is in the range's sign atlas
source table, and that the harbour (map `embruns`) and Claudov still build their own atlases unchanged (no page errors). Also run
`test-range-kit.mjs`, `test-yantov-harbour.mjs`.

**Shots:** two or three views of the range walls with the new signs, to `liberation-of-yantis/range/2026-12-20_signs-*.png`.
