# Gemini card G05: Molotov: lit rag and fire sounds (raid)

Written 20 Dec 2026 from `beta` ed48d02. Paste everything below the line into a fresh Gemini session, one card per session.

---

You are working on **Liberation of Yantis** (LoYa), Vincent De Nil's PvE extraction shooter, repo `VincentDN/liberation-of-yantis`
(private). Read `AGENTS.md` first and follow it, then `docs/loya/LANES.md`. Global-scope script: every new top-level name starts
with `EFC`/`efc`; the inherited engine (`src/*.js`, French) stays French and is touched only where this card says so. Rule zero is
**port, never reinvent**: if Claudov, Riposte or Partisan already has a system for this, extend it. Ask Vincent before you replace one.

## Branch and merge (read twice)

- Base: `git fetch origin beta && git checkout -b neon/g05-molotov-fire origin/beta`. Before you start, read the newest commits on
  `beta` (`git log origin/beta -20`) that touch your files, and build on them.
- Work and commit on `neon/g05-molotov-fire` only. When the card is done and green: `git fetch origin beta`, merge `origin/beta` into your
  branch, re-run the checks, then merge your branch into `beta` (`git checkout beta && git merge --no-ff neon/g05-molotov-fire`) and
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

## Card G05: the Molotov's rag is not lit, and its fire makes no sound

Lane: raid. Size: M. File: `src/efc/45h-efc-loya-molotov.js` (S24a, read it fully first).

1. **Lit rag.** The rag on the bottle is lit on the pull (no cooking) but nothing shows it. Add a small low-poly flame on the rag,
   in the hand (first person) and in flight: additive cones like the ground fire already in this file, a little flicker, no new
   shader. A point light only if the light count does not change (three.js recompiles every lit program when the number of lights
   changes, which causes a stutter: a hidden light that is always there and only changes intensity is fine). Out when it breaks.
2. **Fire sounds.** Today the break plays glass (`sfxPropBreak`) and a smoke pop. Add: a whoosh when the pool catches, a burning
   loop at the fire's position for the fire's life, and a soft crackle on the lit rag in the hand. **Use sounds that already exist
   in the repo:** search first (`grep -il "fire\|burn\|flame\|crackle" assets/sfx/*/meta.json`, and the engine's synthesized
   sounds in `src/05-audio.js`). If nothing fits, build them from the engine's existing synth helpers (filtered noise), never
   from a download. Positional, through the engine's existing 3D sound path, so distance and walls work like other sounds.
   Every loop stops when the fire ends, when the raid ends and on death (test this).
3. Keep the damage, timing and balance exactly as they are.

**Files you may change:** `src/efc/45h-efc-loya-molotov.js`, `tools/dev/efc/test-loya-molotov.mjs`.

**Test:** extend `test-loya-molotov.mjs`: the rag flame exists in hand and in flight and is gone after the break; the burn loop
starts on ignition and is stopped after the fire's life, after the raid ends and after the player dies; no new shader program is
compiled on the first throw (count `renderer.info.programs.length` before and after). Also run `test-loya-quick.mjs`, `test-sounds.mjs`.

**Shots:** held bottle with the lit rag, and the fire, to `liberation-of-yantis/molotov/2026-12-20_*.png`.
