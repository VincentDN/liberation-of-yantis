# Rules for every Gemini card from G38 on

Read this once per session, then `AGENTS.md` and `docs/loya/LANES.md`. A card adds to these rules and never loosens them.

## Files

1. **Change only the files the card lists.** Always allowed as well: one line for your new test in `tools/dev/efc/run-all.sh`, and the status of
   your own card in `docs/loya/gemini/ROADMAP.md`. Need a change anywhere else? Write the exact change in the status or report, and leave the file alone.
2. **Never touch these, whatever a test shows:** anything in `src/` except where a card names the file, `assets/`, `build.py`, `.github/`,
   `NOTICE.md`, `AGENTS.md`, and the tests `test-loya-ak`, `test-loya-rails`, `test-loya-guns`, `test-loya-allguns`, `test-loya-hands`.
   Claude threads are working on guns, hands, the workbench, soldiers, vehicles, maps, battles and performance (their list: `docs/loya/CLAUDE-ROADMAP.md`, once it is on `beta`).
3. A shared value (one that other guns, maps, screens or soldiers read too) is never changed to fix one case. Report it.
4. If what the card asks for already exists on `beta`, write that in the status and go to the next card. No second version.
5. No new systems, no changed game numbers (damage, prices, times, odds), no invented lore, names or places. Those are Vincent's.

## Branch and merge

1. `git fetch origin beta && git checkout -b neon/g<NN>-<topic> origin/beta`. Read `git log origin/beta -20` first and build on it.
2. When the card is green: fetch again, merge `origin/beta` into your branch, run the checks again, then
   `git checkout beta && git pull --ff-only && git merge --no-ff neon/g<NN>-<topic>` and push `beta`.
3. **Never push to `main`, never dispatch Pages, never force-push, no pull requests.**
4. Conflict in `run-all.sh`: keep both sides. Conflict in any file your card does not list: stop that card and report it.
5. If your merge turns out to break something on `beta`, revert your own merge commit at once and say so.

## Checks

1. Before every commit: `python3 build.py`, `python3 tools/dev/check_decl.py`, `node tools/dev/efc/smoke.mjs`, and the tests the card names.
   A card that changes documents only needs `python3 tools/dev/loya/check-release.py`.
2. Browsers run headless and muted (`--mute-audio`), at most two at a time. Never use Vincent's own Chrome profile or his campaign save.
3. Never skip, loosen or delete a check to make it pass. Never hide a race with retries or long sleeps. Read `docs/loya/flaky-tests.md` before
   you write a test, and run a new test with `EFC_SEED=1`, `2` and `3` if it plays a raid.
4. **Prove a new test can fail:** break the thing it guards in your working copy, see the test fail, undo the break. Say in the commit body what you broke.
5. A new test that finds a real fault in the game: do not fix the game unless the card lists that file. Do not commit a failing check either:
   leave that check out, and describe the fault in the card's status with the steps to repeat it.
6. The commit body holds the real output of the checks. Never claim a check you did not run.

## Style

- Commits: `feat|fix|test|docs(LOYA-<lane>): subject (G<NN>)`. The body lists every file changed.
- Player text is English, short and plain. One word per thing: the enemy is "the Occupier" ("they"); "free", not liberate; "place", not
  settlement; "raid", not mission or operation in running text. Kept on purpose: "Destroy the invader", "Occupation response", "Operations" in the menu.
- Look: Claudov's main menu. Never eyebrow text. Never coloured stripes on the edges of boxes.
- No full personal paths (drive letters, Dropbox, user folders) in any file. Never post `EFC_ANIM_KEY`. Never send emails.
- Pictures for Vincent: `YYYY-MM-DD_<what>.png`, attached to your report, never committed.
