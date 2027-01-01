# G80: Changelog lines a player understands

Lane: core. Size: S. Branch: `neon/g80-changelog-clean`. Rules: [RULES.md](../RULES.md), read them first.

G65 left eleven lines of the in-game changelog that only a developer understands (its row in the roadmap names the commits).

**Do:** add the purely internal ones to `HIDE` in `tools/dev/loya/changelog.mjs`. For the others improve the tidying rules; do not write special cases for single commits. Go through all entries since 22 Dec the same way.

**Files you may change:** `tools/dev/loya/changelog.mjs`.

**Test:** `test-changelog.mjs`, `test-loya-changelog.mjs`; list in the commit body every line that disappeared.
