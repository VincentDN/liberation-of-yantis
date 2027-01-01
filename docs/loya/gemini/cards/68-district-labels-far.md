# G68: Names of Yantov's districts from far away

Lane: campaign. Size: S. Branch: `neon/g68-district-labels-far`. Rules: [RULES.md](../RULES.md), read them first.

`tools/dev/island/test-districts.mjs:41` is red: at distance 400 the district names are still on the map, though only the city itself should be named there.

**Do:** find the commit that changed it (`git log -S` on the label code, or bisect with this one test). If the game is wrong, repair the label rule. If the distances were changed on purpose and the commit says so, bring the check up to date and name that commit.

**Files you may change:** `island/loya/district-props.js`, `island/map/map-runtime.js` (the label rule only), `tools/dev/island/test-districts.mjs`.

**Test:** `test-districts.mjs`, `test-map-marks.mjs`.
