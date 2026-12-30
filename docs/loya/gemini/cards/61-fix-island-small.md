# G61: Fix the small island faults that are left

Lane: campaign. Size: M. Branch: `neon/g61-fix-island-small`. After: G58. Rules: [RULES.md](../RULES.md), read them first.

**Do:** from `docs/loya/qa/2026-12-recheck-campaign.md`, take the faults marked **still there** that need only text, a label, or the order or place of something on an
island panel. At most eight, one commit each, with a check in `tools/dev/island/test-playtest-fixes.mjs` for each.

**Not yours:** anything that changes a rule, a price, a time, a reward or a fight; anything in `src/`; anything marked **on purpose**. Vincent has to choose: convoys that
drive to freed places, the clock that runs on after the band arrives, and what auto-resolve costs and gives.

**Files you may change:** `island/map/*.js`, `island/map/*.css`, `island/loya/*.js`, `island/loya/theme.css`, `tools/dev/island/test-playtest-fixes.mjs`.

**Test:** `test-playtest-fixes.mjs`, the `island-screens.mjs` groups you touched, `test-flow.mjs dist`.
