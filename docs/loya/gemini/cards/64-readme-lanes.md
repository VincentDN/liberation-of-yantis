# G64: README and the owners of new files

Lane: core. Size: S. Branch: `neon/g64-readme-lanes`. Rules: [RULES.md](../RULES.md), read them first.

**Do:** 1) list the files in `src/efc/`, `island/loya/` and `tools/dev/` that no row of `docs/loya/LANES.md` covers, and give each to the lane that owns its neighbours. 2) Read
`README.md` (last changed 22 Dec) as somebody who sees the project for the first time: do its commands work in a fresh clone, and is what it says about the game still true? Correct facts only.

**Files you may change:** `docs/loya/LANES.md` (owner lists only), `README.md`.

**Test:** `python3 tools/dev/loya/check-release.py`, `node tools/dev/loya/test-credit-line.mjs`.
