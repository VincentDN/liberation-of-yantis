# G67: The camp warning speaks of troops nobody can see

Lane: campaign. Size: XS. Branch: `neon/g67-camp-stakes-troops`. Rules: [RULES.md](../RULES.md), read them first.

Playtest fault 20: `campStakes()` (`island/loya/camp.js`) says half "of the troops" is lost, while no screen shows troops. The report after the fall no longer says it.

**Do:** drop "and of the troops" from the sentence and change the check in `test-camp.mjs` that asks for it. What is really lost stays as it is.

**Files you may change:** `island/loya/camp.js` (the sentence only), `tools/dev/island/test-camp.mjs`.

**Test:** `test-camp.mjs dist`, `test-playtest-fixes.mjs`.
