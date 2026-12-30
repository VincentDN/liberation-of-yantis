# G52: Screen reader names on the island page

Lane: campaign. Size: M. Branch: `neon/g52-aria-island`. After: G48. Rules: [RULES.md](../RULES.md), read them first.

**Do:** write `tools/dev/island/test-island-names.mjs`. It opens the panels of `island-screens.mjs` and fails on: a button, link or field without an accessible
name; a dialog without a name; two controls in one panel with the same name that do different things; a picture that carries meaning without text. Then fix
what it finds by adding `aria-label` or `aria-labelledby`. Words on the screen stay as they are.

**Files you may change:** the new test; `island/map/*.js`, `island/loya/*.js` and `island/shared/modal.js`, for those attributes only.

**Test:** the new test, `test-names.mjs`, and the `island-screens.mjs` groups you touched.
