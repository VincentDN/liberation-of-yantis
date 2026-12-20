# Gemini card G35: decode bark sounds per voice, not per bank (core, perf) - after the stutter job

Written 20 Dec 2026 from `beta` 14a7e28. Paste everything below the line into a fresh Gemini session, one card per session.

---

You are working on **Liberation of Yantis** (LoYa), Vincent De Nil's PvE extraction shooter, repo `VincentDN/liberation-of-yantis`
(private). Read `AGENTS.md` first and follow it, then `docs/loya/LANES.md`. Global-scope script: every new top-level name starts
with `EFC`/`efc`; the inherited engine (`src/*.js`, French) stays French and is touched only where this card says so. Rule zero is
**port, never reinvent**: if Claudov, Riposte or Partisan already has a system for this, extend it. Ask Vincent before you replace one.

## Branch and merge (read twice)

- Base: `git fetch origin beta && git checkout -b neon/g35-barks-per-voice origin/beta`. Before you start, read the newest commits on
  `beta` (`git log origin/beta -20`) that touch your files, and build on them.
- Work and commit on `neon/g35-barks-per-voice` only. When the card is done and green: `git fetch origin beta`, merge `origin/beta` into your
  branch, re-run the checks, then merge your branch into `beta` (`git checkout beta && git merge --no-ff neon/g35-barks-per-voice`) and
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

## Card G35: decode the bark banks per voice

Lane: core (perf). Size: M. **Start only after `neon/s50-action-stutter` has merged into `beta`** (it changes the same sound
decode path). If it has not, stop and say so.

Sound takes decode on first use (`src/05a-sfx.js`, `sfxWake`), but the bark banks still decode a whole bank at once: about 235 MB
of PCM at 24 kHz, most of it voices that never speak in a given raid. Read `docs/loya/PERF-S50.md` (including the stutter job's
Part 3) first.

**Do:** decode bark takes per voice: when a speaker spawns or is first heard on the radio, wake that voice's takes in the
background, so the first line plays without a gap or a hitch (never decode in the frame the line starts). The barks that play
before any spawn (radio intro, range lines) keep decoding eagerly. Port the existing take-wake path; do not write a second decoder.
Measure PCM memory before and after with the S50 scripts (`sfx-cost.mjs`, in Vincent's project files under
`liberation-of-yantis/perf/scripts/`; if you do not have them, measure decoded `AudioBuffer` bytes the same way: sum of
`length * numberOfChannels * 4`) at the menu, after 60 s of a Simoun raid, and after 5 minutes.

**Files you may change:** the bark loader `src/efc/46b-efc-c21-barks.js` and `45d-efc-bark-voice.js`, a hook of a few lines in
`src/05a-sfx.js` only if needed (say so), `docs/loya/PERF-S50.md` (new "Barks per voice" section), `test-bark-voice.mjs`.

**Test:** `test-bark-voice.mjs` (extend: a voice's takes are decoded only after its speaker spawns or is heard, and the first line
of a new voice plays its real take, not a stand-in), `test-sounds.mjs`, `test-loya-radio-chatter.mjs`, `test-loya-s50-stutter.mjs`.
