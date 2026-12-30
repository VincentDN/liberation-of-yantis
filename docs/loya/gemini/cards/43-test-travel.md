# G43: Test: marching on the island map

Lane: campaign. Size: M. Branch: `neon/g43-test-travel`. Rules: [RULES.md](../RULES.md), read them first.

`island/map/travel.js` moves the band, ties it to the clock and saves where it is.

**Do:** write `tools/dev/island/test-travel.mjs` and add its line to `run-all.sh`. Check:

- An order to a place starts a march; paused, the band stands still; on Play it arrives, and the clock moved on by the hours of the way.
- An order onto the sea is refused, and the band does not move.
- A new order during a march replaces the old one from where the band stands.
- Reload during a march: the band stands where it was, at the same hour, with the same way ahead.
- No order is taken while a dialog is open.

**Read first:** `tools/dev/island/test-flow.mjs`, `test-convoy-road.mjs` and `island/shared/campaign/nav.js`. If one of these checks is already made there, leave it out and say so.

**Files you may change:** new `tools/dev/island/test-travel.mjs` only. No game code.
