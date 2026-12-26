# How often the campaign's large battles are won (24 Dec 2026)

**In the game since 26 Dec** (Vincent: "Easier, then on"): `EFC_LARGE.sizes` and `EFC_LARGE.hurt` in `99ze-efc-loya-large.js`, `LARGE.sizes` on the island. Large 22 Occupiers at once,
Heavy 12 with ten rebels, and you take half the damage. Totals, Front's size, `toughDef` and the test battles are unchanged. The same stand-in now wins 22 of 34:

| Now | Heavy (slow PC) | Large |
| --- | --- | --- |
| Yantov | 2 of 5 | 2 of 5 |
| Fort Orion | 3 of 4 | 3 of 4 |
| Holding a town | 4 of 4 | 3 of 4 |
| Armoured column | 3 of 4 | 2 of 4 |

## Before, and what was tried

Headless, muted, full damage, the average stand-in player (`play-bot.js`, half a second before the first shot at a man), four allies, day and night in turn.
Tool: `LARGE=1 node tools/dev/loya/play-odds.mjs <out.jsonl> [n]`, with `ONLY=` (a cell such as `fort heavy` or `core2$`), `WHATIF=`, `TOUGH=`. About four battles of a kind,
so a cell says "nearly never" or "about half", not more. The stand-in storms with the squads and dies young: compare kinds, don't read the rates as a person's.

| | Heavy (slow PC) | Large | Front (second core) |
| --- | --- | --- | --- |
| Rebels with you and your four / Occupiers at once | 5 / 24 | 15 / 32 | 55 / 90 |
| Yantov | 0 of 4 | 0 of 5 | 2 of 5 |
| Fort Orion | 0 of 4 | 0 of 6 | - |
| Holding a town | 0 of 4 | 2 of 6 | - |
| Armoured column | 0 of 4 | 1 of 6 | - |

For comparison, ordinary raids of the same kinds (RAID-ODDS-2026-12-22.md, day, four allies or one): the fort 1 of 8, Yantov 13 of 56, the fort's defence 5 of 8.
So the size a computer allows decides more than the player does: fewer rebels fight beside you on a slow computer, while as many Occupiers come in all.

**Easier numbers tried** (before Vincent chose):

| Tried | Heavy | Large |
| --- | --- | --- |
| 12 / 22 Occupiers at once, `toughDef` 6 | column 2 of 4, holding 3 of 5, Yantov 0 of 5, fort 0 of 5 | column 2 of 4, holding 4 of 4, Yantov 1 of 5, fort 0 of 5 |
| the same at once, and you take half the damage | Yantov 0 of 4, fort 0 of 4 | Yantov 2 of 5, fort 2 of 4 |
| Heavy with 10 rebels against 12, `toughDef` 8, half the damage | Yantov 1 of 3, fort 0 of 2, holding 1 of 2 | - |

**Whole campaigns** (12 % damage, large battles and second core on): a new save to "Yantov is free" on day 18, 32 raids, 25 won, eight of them large, no page errors, the second core
never failed. It was resumed once. The stand-in leaves its fallen behind, so its 82 dead are too many.

**Found and fixed that night:** a defence counted the dead of earlier waves, so whole waves ran on arrival (ordinary defences are as hard as before: 8 of 24 held, 9 of 24 now);
a prepared ambush stood its men in other places on the second core; the island report counted 25 dead after a battle against 90.
