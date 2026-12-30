# G40: Test: loading, loading failed, and a second tab

Lane: campaign. Size: S. Branch: `neon/g40-test-island-notices`. Rules: [RULES.md](../RULES.md), read them first.

Three notices a player sees when something is wrong: the loader (`island/shared/loader.js`), its error state, and "This campaign changed in another tab"
(`island/shared/campaign/stale-notice.js`).

**Do:** write `tools/dev/island/test-island-notices.mjs` and add its line to `run-all.sh`. Check:

- On the built island page, block one file the map needs (route it to fail): the loader ends in its error state with a message, not in an endless spinner.
- `loaderProgress` clamps below 0 and above 1, and shows no number when the progress is unknown.
- Two tabs of one browser context on the same campaign: after tab 2 saves, tab 1 shows the notice once, stops writing, and Reload brings in tab 2's progress.

**Read first:** `tools/dev/island/test-save-rescue.mjs` and `island/shared/campaign/store.js`. If one of these checks is already made there, leave it out and say so.

**Files you may change:** new `tools/dev/island/test-island-notices.mjs` only. No game code.
