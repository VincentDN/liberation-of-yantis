# G81: Campaign saves from before still open

Lane: campaign. Size: M. Branch: `neon/g81-saves-since-22dec`. Rules: [RULES.md](../RULES.md), read them first.

G33 tests saves up to 21 Dec. Since then came large battles, lost wars, several saves, gear for fighters, moods, volunteers and auto-resolve.

**Do:** make one real save with the code of each of 22, 24, 26 and 30 Dec (check that commit out in a second worktree, play some days by script, save), keep them as small fixtures, and load each on today's page: it opens, a day passes, a raid starts and its result comes home, and nothing is lost that was there.

**Files you may change:** a new `tools/dev/island/test-saves-since.mjs`, a new folder `tools/dev/island/saves/`.

**Test:** itself; no fixture over 40 KB.
