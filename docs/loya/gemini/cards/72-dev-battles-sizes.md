# G72: The list of test battles at every size

Lane: core. Size: S. Branch: `neon/g72-dev-battles-sizes`. Rules: [RULES.md](../RULES.md), read them first.

G49: the developer list of battles cuts its last line at 1024x640, stays small at 2560 and 3440, and still has the old amber edge.

**Do:** make the dialog scroll inside the window, give it the two size steps other screens use (1.333 from 1800x1200, 2 from 3000x2000), and replace the amber edge with the hairline of the other dialogs. Never a coloured stripe on an edge.

**Files you may change:** `src/efc/99zb-efc-loya-battle-menu.js`, the `#efcDevMenu` rules in `shell.html` (both allowed for this card, nothing else in them).

**Test:** `test-loya-battles.mjs`, the G49 sweep for `dev-battles`; pictures.
