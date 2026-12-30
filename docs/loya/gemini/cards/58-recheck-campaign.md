# G58: Go back through the campaign report

Lane: core. Size: L. Branch: `neon/g58-recheck-campaign`. Rules: [RULES.md](../RULES.md), read them first.

Testers played the beta on 23 Dec and wrote [campaign.md](../../qa/playtest-2026-12-23/campaign.md). Three threads fixed much of it that day. Nobody has gone back through the list.

**Do:** take every numbered fault in the report. Find the fix in the history or the code, then try it on today's build, headless, in the way the report
describes. Its 36 faults are on the island page and between island and raid; `tools/dev/island/island-saves.mjs` makes the saves you need. Write `docs/loya/qa/2026-12-recheck-campaign.md`: number, the fault in a few words, and one of: **gone** (with the commit and
what you saw), **still there** (steps, file and line, and the smallest fix you would make), **on purpose** (with where that is written), or **could not try** (why).
Reading the code alone is not enough for "gone".

**Files you may change:** the new report only. No fixes.
