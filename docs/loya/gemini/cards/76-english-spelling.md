# G76: British spelling and one word per thing, the rest

Lane: core. Size: S. Branch: `neon/g76-english-spelling`. Rules: [RULES.md](../RULES.md), read them first.

The table in `docs/loya/qa/2026-12-wording.md` lists rows G54 could not change.

**Do:** the 11 rows of `i18n/en.txt` (harbour, metres, calibre, cancelled, behaviour; the right side of each line only, never the French key), `island/band/troops.js:395` and `island/shared/campaign/encounter.js:49` (mission to raid). Leave the rows marked "Vincent's call". Mark each row fixed in the table. The three `src/` rows for Operation: two are done on `beta`; leave `92-efc-loya-operator.js:49`.

**Files you may change:** `i18n/en.txt`, `island/band/troops.js`, `island/shared/campaign/encounter.js`, `docs/loya/qa/2026-12-wording.md`.

**Test:** `tools/dev/check_i18n.py`, `test-loya-english.mjs`, and a search that no test asks for the old words.
