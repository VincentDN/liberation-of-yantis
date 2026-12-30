# G60: Go back through the allies and defence report

Lane: core. Size: L. Branch: `neon/g60-recheck-allies`. Rules: [RULES.md](../RULES.md), read them first.

Testers played the beta on 23 Dec and wrote [allies-and-defence.md](../../qa/playtest-2026-12-23/allies-and-defence.md). Three threads fixed much of it that day. Nobody has gone back through the list.

**Do:** take every numbered fault in the report. Find the fix in the history or the code, then try it on today's build, headless, in the way the report
describes. Repeat each breach, smoke and engineer fault at least ten times with different seeds (`EFC_SEED`) before you call it gone. Also try "What I did not reach". Write `docs/loya/qa/2026-12-recheck-allies-and-defence.md`: number, the fault in a few words, and one of: **gone** (with the commit and
what you saw), **still there** (steps, file and line, and the smallest fix you would make), **on purpose** (with where that is written), or **could not try** (why).
Reading the code alone is not enough for "gone".

**Files you may change:** the new report only. No fixes.
