# G44: Test: the map shows who holds what

Lane: campaign. Size: M. Branch: `neon/g44-test-map-marks`. Rules: [RULES.md](../RULES.md), read them first.

Freed places get seahorse flags (`island/loya/freedom-props.js`), Yantov's districts their names (`district-props.js`), fights leave smoke
(`island/map/aftermath.js`), and rings show how far you and the hunters see (`sight-rings.js`).

**Do:** write `tools/dev/island/test-map-marks.mjs` and add its line to `run-all.sh`. Check:

- Flags and cloth are there for a freed place, gone after it is retaken, and there again when freed again. Read the instance matrices, not pixels.
- Each district has one name on the map, and it follows who holds the district.
- Smoke thins over two days and the wrecks go after two weeks (`aftermathLook`, `pruneAftermath`), and a save with old marks loads.
- One ring for the band, and one for each hunter column that is out; the ring goes when the column does.

**Read first:** `tools/dev/island/test-freedom.mjs` and `test-districts.mjs`. If one of these checks is already made there, leave it out and say so.

**Files you may change:** new `tools/dev/island/test-map-marks.mjs` only. No game code.
