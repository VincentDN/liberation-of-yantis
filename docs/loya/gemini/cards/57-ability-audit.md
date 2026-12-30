# G57: What do the class cards promise that a raid does not do?

Lane: campaign. Size: M. Branch: `neon/g57-ability-audit`. Rules: [RULES.md](../RULES.md), read them first.

The class cards on the island (`island/band/troops.js`) name an ability and say what it does. In a raid, `EFC_AC` in `src/efc/98e-efc-loya-ally-classes.js` and
the files 98g, 98o and 98p do it. A review on 22 Dec counted 88 abilities on the cards against 32 names in the raid.

**Do:** write `tools/dev/loya/ability-audit.mjs`, which reads both real tables and prints class, ability, the card's words, and whether the raid, the island's
rules or nothing uses it. A name in a table is not proof: find the code that reads it. Write the outcome to `docs/loya/qa/2026-12-abilities.md` in three groups:
works as written, works differently (say how), does nothing. Propose for the last group a shorter honest text, or name the existing code it could use.

**Files you may change:** the new tool and the new report. Which way to go is Vincent's choice.
