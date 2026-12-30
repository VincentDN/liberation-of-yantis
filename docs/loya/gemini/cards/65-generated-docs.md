# G65: Changelog, code map and controls, made again

Lane: core. Size: S. Branch: `neon/g65-generated-docs`. After: all other cards. Rules: [RULES.md](../RULES.md), read them first.

The in-game changelog was last made on 23 Dec, so tapping the build number does not show the last week.

**Do:** with the full git history (`git fetch --unshallow` if needed) run `node tools/dev/loya/changelog.mjs`, `node tools/dev/loya/codemap.mjs`, then after a build
`node tools/dev/loya/controls-doc.mjs`. Read the new changelog entries as a player would. An unclear line comes from a commit subject: list it in the status, do not edit the generated file.

**Files you may change, only by running the tools:** `src/efc/88a-efc-loya-changelog-data.js`, `docs/loya/CODEMAP.md`, `docs/loya/CONTROLS.md`.

**Test:** `node tools/dev/loya/test-changelog.mjs`.
