# G38: Test: rounds for auto-resolve

Lane: campaign. Size: S. Branch: `neon/g38-test-auto-supplies`. Rules: [RULES.md](../RULES.md), read them first.

`equipmentPlan` and `spentKits` in `island/shared/campaign/auto-equipment.js` decide who has the rounds for an auto-resolved fight and take them out
of the kits. A mistake here silently eats or duplicates a player's ammunition.

**Do:** write `tools/dev/island/test-auto-supplies.mjs` and add its line to `run-all.sh`. Check:

- Rounds count from the chamber, the magazine, and loose rounds and magazines in rig, pockets and backpack; rounds of another calibre do not.
- The same magazine (same `uid`) is never counted twice.
- `spentKits` takes exactly `required` rounds, leaves the campaign it was given unchanged, and throws when somebody is not ready.
- A fighter without a gun is not ready, and nothing throws.
- Every weapon in `PROFILE` exists in `ARMS` and has a calibre in `AMMO_INDEX`.

**Read first:** `tools/dev/island/test-playtest-fixes.mjs` and `test-relief.mjs` (how a test runs the rules without a page). If one of these checks is already made there, leave it out and say so.

**Files you may change:** new `tools/dev/island/test-auto-supplies.mjs` only. No game code.
