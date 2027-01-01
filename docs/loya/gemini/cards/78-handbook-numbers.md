# G78: A check that keeps the handbook's numbers true

Lane: core. Size: M. Branch: `neon/g78-handbook-numbers`. After: G77. Rules: [RULES.md](../RULES.md), read them first.

A number in the handbook goes wrong silently when the game changes.

**Do:** a test that reads the built page: for every number in a handbook entry or tip that has a constant in the code (thunder 3.5 s, volunteers by mood, garrison sizes for the radio operator, saves kept, camp falls, scouting days, and the rest of G56's table), one row with the words and the constant, compared. Numbers without a constant are listed in the test with the reason.

**Files you may change:** a new `tools/dev/efc/test-loya-handbook-numbers.mjs`.

**Test:** itself; prove it fails when a constant changes.
