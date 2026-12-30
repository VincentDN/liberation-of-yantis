# G59: Go back through the raids and combat report

Lane: core. Size: L. Branch: `neon/g59-recheck-raids`. Rules: [RULES.md](../RULES.md), read them first.

Testers played the beta on 23 Dec and wrote [raids-and-combat.md](../../qa/playtest-2026-12-23/raids-and-combat.md). Three threads fixed much of it that day. Nobody has gone back through the list.

**Do:** take every numbered fault in the report. Find the fix in the history or the code, then try it on today's build, headless, in the way the report
describes. For sight pictures use `gun-fps-render.mjs` and `sight-check.mjs`. Also try the list under "Not reached", as far as it can be done headless. Write `docs/loya/qa/2026-12-recheck-raids-and-combat.md`: number, the fault in a few words, and one of: **gone** (with the commit and
what you saw), **still there** (steps, file and line, and the smallest fix you would make), **on purpose** (with where that is written), or **could not try** (why).
Reading the code alone is not enough for "gone".

**Files you may change:** the new report only. No fixes.
