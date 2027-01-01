# G74: Marks at the edge of the screen

Lane: raid. Size: M. Branch: `neon/g74-edge-marks`. Rules: [RULES.md](../RULES.md), read them first.

New on 1 Jan 2027: `efcEdgeMark()` (91e) keeps the rocket crate's and your own body's mark at the edge of the screen when they are out of view.

**Do:** write a test that turns the camera in 24 steps round a convoy ambush and a recovery raid at 1024x640, 1280x720, 2560x1440 and 3440x1440, and checks that the mark is wholly on screen, its arrow points the short way round, and it covers no caption, compass, ammunition count or radio line. Report overlaps with a picture; do not move anything.

**Files you may change:** a new `tools/dev/efc/test-loya-edge-marks.mjs`.

**Test:** itself, with `EFC_SEED=1`, `2`, `3`; prove it can fail.
