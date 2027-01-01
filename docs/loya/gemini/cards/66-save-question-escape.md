# G66: Escape closes the question about a save

Lane: campaign. Size: S. Branch: `neon/g66-save-question-escape`. Rules: [RULES.md](../RULES.md), read them first.

G51 found that the questions built by `ask()` in `island/loya/save-rescue.js` ("Go back to this save?", "Start a new campaign?") ignore Escape, and that Escape closes the band panel underneath instead, so the focus is lost.

**Do:** give `ask()` an optional third argument: the choice that Escape makes. Pass it only where a choice means "change nothing" (Stay, Cancel). Escape then does that choice, goes no further, and the focus returns to the button that opened the question. **The damaged save question has no such choice: Escape does nothing there**, and the panel under it must not close either.

**Files you may change:** `island/loya/save-rescue.js`, the callers of `ask()` in `island/loya/` and `island/map/campaign-ui.js`, `tools/dev/island/test-island-dialogs.mjs`.

**Test:** `test-island-dialogs.mjs`: Escape on each of the three questions; the damaged save stays untouched.
