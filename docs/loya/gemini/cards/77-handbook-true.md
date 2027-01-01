# G77: Make the handbook true again

Lane: core. Size: M. Branch: `neon/g77-handbook-true`. Rules: [RULES.md](../RULES.md), read them first.

G56 (`docs/loya/qa/2026-12-handbook.md`) found one entry that is wrong (Volunteers) and eight that leave something out, and two loading tips.

**Do:** rewrite those, starting from the proposed words in the report. Check every number once more in the code first. Short, plain sentences; no entry grows by more than two. Then `controls-doc.mjs`.

**Files you may change:** `src/efc/88d-efc-loya-handbook.js` and the two lines of `#loyaTips` in `shell.html` (allowed for this card), `docs/loya/CONTROLS.md` (by the tool).

**Test:** `controls-doc.mjs --check`, `test-loya-keys.mjs`, `test-loya-english.mjs`; a picture of the longest entry at 1024x640.
