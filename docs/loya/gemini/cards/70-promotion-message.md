# G70: Does a promotion say which gun was given up?

Lane: campaign. Size: S. Branch: `neon/g70-promotion-message`. Rules: [RULES.md](../RULES.md), read them first.

Playtest fault 18 could not be checked in G58: the test read the clock's "Paused" line instead of the message.

**Do:** promote a fighter whose new class takes a gun from them, and read the message by its own element. Is the sentence there, long enough to read, and is the gun back in the armoury? If not, repair the message only.

**Files you may change:** `tools/dev/island/test-playtest-fixes.mjs`, `island/map/campaign-ui.js` (the message only).

**Test:** `test-playtest-fixes.mjs`; prove that it fails without the sentence.
