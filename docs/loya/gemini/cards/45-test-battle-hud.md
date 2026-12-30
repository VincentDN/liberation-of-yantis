# G45: Test: the HUD in a large battle

Lane: raid. Size: S. Branch: `neon/g45-test-battle-hud`. Rules: [RULES.md](../RULES.md), read them first.

`src/efc/99zc-efc-loya-battle-hud.js` keeps the screen readable when thirty people fight: one count for the enemy, names only for your own four.

**Do:** write `tools/dev/efc/test-loya-battle-hud.mjs` and add its line to `run-all.sh`. Check:

- Before the attack the goal line says that your squads attack soon; in the fight it counts the enemy on the field and to come; at the end it says that the field is yours.
- Your own allies have names and call out; a man of another squad has no name and is only heard close by (`EFC_BATTLE_HUD.near`).
- In an ordinary raid after the battle, names, calls and goals are as they were before it.

**Read first:** `tools/dev/efc/test-loya-large.mjs`, `test-loya-battles.mjs` and `docs/loya/LARGE-BATTLES.md`. If one of these checks is already made there, leave it out and say so.

**Files you may change:** new `tools/dev/efc/test-loya-battle-hud.mjs` only. No game code.
