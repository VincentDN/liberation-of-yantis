# G82: Every button on the island, pressed

Lane: campaign. Size: L. Branch: `neon/g82-two-weeks-clicks`. Rules: [RULES.md](../RULES.md), read them first.

**Do:** a player that presses, in random order with a fixed seed, everything that can be pressed on the island page for 300 steps: panels, trades, gear, perks, promotions, saves, marching, speed, scouting, auto-resolve (never Start raid). After every step: no error in the console, no number below zero, no `NaN` or `undefined` on screen, the save still loads. Ten seeds, from an early, a middle and a late save. Shrink each fault to the fewest steps.

**Files you may change:** a new `tools/dev/island/monkey.mjs`, a new `docs/loya/qa/2027-01-island-monkey.md`.

**Test:** ten seeds; one seed of 60 steps joins `run-all.sh` if it is steady.
