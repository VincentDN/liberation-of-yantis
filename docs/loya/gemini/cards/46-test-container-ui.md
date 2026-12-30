# G46: Test: arranging a crate during a raid

Lane: stash. Size: S. Branch: `neon/g46-test-container-ui`. Rules: [RULES.md](../RULES.md), read them first.

`src/efc/50-efc-ui-container.js` lets you move things about inside a crate, with the mouse or the arrow keys.

**Do:** write `tools/dev/efc/test-loya-container-ui.mjs` and add its line to `run-all.sh`. Check:

- Mouse: drag an item to a free cell and it is there in the crate itself, not only on screen. Onto a taken cell: nothing changes and nothing is lost.
- Keyboard: pick up, move with the arrows, put down; the arrows stop at the edges.
- Close the panel or open another crate with something picked up: nothing stays picked up, and the number of items is the same.
- A dropped bag has no arrange button.

**Read first:** `tools/dev/efc/test-inventory-drag.mjs`. If one of these checks is already made there, leave it out and say so.

**Files you may change:** new `tools/dev/efc/test-loya-container-ui.mjs` only. No game code.
