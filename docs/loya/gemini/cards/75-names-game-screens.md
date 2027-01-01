# G75: Screen reader names on the game's own screens

Lane: core. Size: M. Branch: `neon/g75-names-game-screens`. After: G73. Rules: [RULES.md](../RULES.md), read them first.

G52 did the island page. **Do:** the same for the game page: title menu, operator, loadout, workbench, Quick raid, Settings, handbook, pause, summary. Every button and slider has a name that is unique on its screen, every dialog a title, every live line `aria-live`. Write the check first. Faults in `src/` go in a table with file, line and the exact attribute to add.

**Files you may change:** a new `tools/dev/efc/test-loya-names.mjs`, a new `docs/loya/qa/2027-01-names.md`.

**Test:** itself; only checks that pass are committed.
