# G50: Fix the layout faults the island sweep found

Lane: campaign. Size: S. Branch: `neon/g50-fix-island-layout`. After: G48. Rules: [RULES.md](../RULES.md), read them first.

Fix what G48 wrote down, and nothing else. No faults there: mark this card **already there**.

**Rules for sizes:** fixed boxes get `zoom` at 1440 high; never also raise a font or padding in the same media query, or it is scaled twice. The kit
screen's grid must not be zoomed: dragging counts its cells in window pixels.

**Files you may change:** `island/loya/theme.css`, `island/map/map.css`, `island/map/campaign-ui.css`.

**Test:** the groups of `island-screens.mjs` you touched, `test-island-sizes.mjs dist`. Attach before and after pictures at 1280x720 and 3440x1440.
