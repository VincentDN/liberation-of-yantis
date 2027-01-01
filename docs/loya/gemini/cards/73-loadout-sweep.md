# G73: The loadout screen with its new Workbench button

Lane: stash. Size: M. Branch: `neon/g73-loadout-sweep`. Rules: [RULES.md](../RULES.md), read them first.

New on 1 Jan 2027: a Workbench button beside Sort stash that lists every gun taking parts, and Workbench on the right-click menu of stash guns (`92e-efc-loya-inventory-ui.js`).

**Do:** add to the game sweep: the loadout screen with that list open, with twenty guns in the stash, with none, and the workbench opened from it. Judge every size from 1024x640 to 3440x1440. Then the whole way by keyboard: button, list, workbench, close, and the focus back on something sensible. Report faults, change no game code.

**Files you may change:** `tools/dev/efc/loya-screens-sheet.mjs`, `tools/dev/efc/test-loya-keyboard.mjs`.

**Test:** the sweep and the keyboard test.
