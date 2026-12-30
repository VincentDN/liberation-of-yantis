# G41: Test: focus goes back when a dialog closes

Lane: campaign. Size: S. Branch: `neon/g41-test-island-dialogs`. Rules: [RULES.md](../RULES.md), read them first.

`island/shared/modal.js` promises three things for stacked dialogs: the page ignores its keys, Tab stays in the top dialog, and closing gives focus back.

**Do:** write `tools/dev/island/test-island-dialogs.mjs` and add its line to `run-all.sh`. Check:

- Open the band, then a kit on top, with the keyboard: Tab and Shift+Tab stay in the kit; closing it gives focus back to the button that opened it.
- While a dialog is open, Space and the map's own keys do not start the clock or move the map.
- The button that had focus is gone when the dialog closes: focus goes to the fallback, and nothing throws.

**Read first:** the Tab round in `tools/dev/island/island-screens.mjs`, which already checks that Tab reaches everything. If one of these checks is already made there, leave it out and say so.

**Files you may change:** new `tools/dev/island/test-island-dialogs.mjs` only. No game code.
