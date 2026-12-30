# G53: No French on the new screens

Lane: core. Size: S. Branch: `neon/g53-english-new`. After: G49. Rules: [RULES.md](../RULES.md), read them first.

`tools/dev/efc/test-loya-english.mjs` walks the screens and fails on French words. It was written on 21 Dec, and much has been added since.

**Do:** add the screens of G48 and G49, a scouted town, the walkable camp, a town defence and a large battle, where they are missing. Fix text on the game page
through `i18n/en.txt`. A text that goes round the translation layer in `src/`: write the file, the line and the change in the card's status.

**Files you may change:** `tools/dev/efc/test-loya-english.mjs`, `i18n/en.txt`, `i18n/ignore.txt` (only for what is not text).

**Test:** that test, `python3 tools/dev/check_i18n.py`.
