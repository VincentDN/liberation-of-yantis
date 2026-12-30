# G54: One word per thing, on every screen

Lane: campaign. Size: M. Branch: `neon/g54-wording-sweep`. Rules: [RULES.md](../RULES.md), read them first.

Many threads wrote text between 22 and 30 Dec. The rules are under "Style" in `RULES.md`; the names of people and places are in `docs/loya/YANTIS.md`.

**Do:** collect all player text: `i18n/en.txt`, the strings in `island/`, and in `src/efc/` the handbook, tips, captions, orders and reports. Write
`docs/loya/qa/2026-12-wording.md`: a table with file and line, the text, what is wrong (wrong word for a thing, grammar such as "a insurgent" or "2 Submachine
gun", spelling, two names for one place) and the text you propose. Then make the changes that are in `island/`.

**Leave alone:** lines a person says (allies, camp, towns, radio), songs, lore, everything Vincent wrote himself, and identifiers in code.

**Files you may change:** the new report; text only in `island/loya/*.js` and `island/map/*.js`. For `src/`, the table is the result.

**Test:** `python3 tools/dev/check_i18n.py`, the tests in `tools/dev/island/`. A test that compares a sentence you changed: change that sentence in it too, nothing else.
