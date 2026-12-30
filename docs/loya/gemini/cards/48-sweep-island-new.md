# G48: Island sweep: the screens added since 23 Dec

Lane: campaign. Size: M. Branch: `neon/g48-sweep-island-new`. Rules: [RULES.md](../RULES.md), read them first.

The island sweep (`tools/dev/island/island-screens.mjs`) opens each panel at five window sizes and goes round with Tab. The screens that came with
"saves to go back to" and "a campaign can be lost" are not in it: neither `defeat` nor the list of saves appears in the file.

**Do:** add, with saves made in `island-saves.mjs`: the list of saves in the Rebel band (empty and full), the question before going back, the question
before a new campaign, the lost war (`island/loya/defeat.js`), and a place whose fight is one of the four large battles. Give each its group in `PART`.
Run them at all five sizes and look at the sheets yourself: the audit misses layouts that are legal but ugly.

**Files you may change:** `tools/dev/island/island-screens.mjs`, `tools/dev/island/island-saves.mjs`. Faults go in the card's status with size and picture; card G50 fixes them.
