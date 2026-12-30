# G47: Test: your own flag over your own places

Lane: raid. Size: S. Branch: `neon/g47-test-seahorse-flags`. Rules: [RULES.md](../RULES.md), read them first.

Vincent wants green Yantis seahorse flags everywhere once a place is free (`src/efc/98n-efc-loya-seahorse.js`).

**Do:** write `tools/dev/efc/test-loya-seahorse.mjs` and add its line to `run-all.sh`. Check:

- Defending a freed town and walking the camp: the flags use the seahorse cloth.
- Raiding the same town while it is occupied: they do not.
- The picture cannot be loaded: the cloth is plain green, and no error reaches the console.
- Four map changes in one page: the number of textures (`renderer.info.memory.textures`) does not grow with every defence.

**Read first:** `tools/dev/efc/test-loya-defence.mjs` and `test-loya-home.mjs`. If one of these checks is already made there, leave it out and say so.

**Files you may change:** new `tools/dev/efc/test-loya-seahorse.mjs` only. No game code.
