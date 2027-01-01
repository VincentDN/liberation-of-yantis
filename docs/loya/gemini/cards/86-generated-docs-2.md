# G86: Changelog, code map, controls and owners, made again

Lane: core. Size: S. Branch: `neon/g86-generated-docs-2`. After: all other cards. Rules: [RULES.md](../RULES.md), read them first.

**Do:** as G65: `git fetch --unshallow` if needed, then the three generators and `LANES.md` for files that are new. Nothing edited by hand.

**Files you may change:** `src/efc/88a-efc-loya-changelog-data.js`, `docs/loya/CODEMAP.md`, `docs/loya/CONTROLS.md`, `docs/loya/LANES.md`.

**Test:** `test-changelog.mjs`, `test-loya-changelog.mjs`, `controls-doc.mjs --check`, `check-release.py`.
