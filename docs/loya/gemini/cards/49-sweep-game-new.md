# G49: Game sweep: the screens added since 23 Dec

Lane: core. Size: M. Branch: `neon/g49-sweep-game-new`. Rules: [RULES.md](../RULES.md), read them first.

The game sweep (`tools/dev/efc/loya-screens-sheet.mjs`) has no pause menu, no large battle and no raid without a gun.

**Do:** add the pause menu in a raid and on the range, "Click to play", empty hands without a gun, the list of large battles in the developer menu (seven taps
on the build number), a large battle's HUD before and during the attack, and the first-time tip line. Run all five sizes and look at the sheets.

**Files you may change:** `tools/dev/efc/loya-screens-sheet.mjs`, `tools/dev/efc/loya-screens-lib.mjs` (new helpers only). Faults go in the card's status with
size, picture and the file at fault. Do not fix them: they are in `src/`.
