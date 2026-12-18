# Probation roadmap: work we can hand to a less trusted model (Vincent, 18 Dec 2026)

Cards a weaker or untrusted model (Gemini Neon 4 today) can do without risk to the game. Every card has its own `neon/` branch
from `origin/unstable`, never unstable, beta or main, names the only files it may touch, and is reviewed before core merges it.
Work through the tiers in order. A card is **clean** when it passes review with no scope breach, no loosened assertion and no
claimed check that did not run.

## Tier 1: tests only (no game code can change)

| Card | Branch | What |
| --- | --- | --- |
| N-T1 | `neon/t1-kill-skull-test` | Test for the kill skull (S18) |
| N-T2 | `neon/t2-mag-check-osd-test` | Test for the mag-check radar and slow-mo ring (S14, S15) |
| N-T3 | `neon/t3-hit-react-flake` | Make the flaky hit-reaction test deterministic |
| N-T4 | `neon/t4-range-test-flake` | Make the flaky firing-range test deterministic; find, not patch, its NaN (likely fixed by unstable c64b279) |
| N-T5 | `neon/t5-lockprompt-test` | Test for "Click to play" / "Click to resume" (S17) |
| N-T6 | `neon/t6-focus-pause-test` | Test for sound pausing when the tab loses focus (S6) |
| N-T7 | `neon/t7-changelog-test` | Test for the changelog screen and its generated data |

## Tier 2: docs, reports and dev tools (after 3 clean tier 1 cards)

| Card | Branch | What |
| --- | --- | --- |
| N-D1 | `neon/d1-codemap` | Script that writes a one-line-per-file code map of `src/efc/` |
| N-D2 | `neon/d2-flaky-report` | Run every LoYa test 3 times and report, no fixes |
| N-R1 | `neon/r1-s13-reload-angle` | Report only: does reloading change the gun angle (S13). Locked until the V1 + V2 winner is merged |

## Tier 3: small code changes (only when Vincent says so)

Not written yet. Candidates once tiers 1 and 2 are clean: one isolated LoYa-only file with an existing test (no engine files,
no gun files, no AI, saves, netcode or the island bridge), for example player-text or UI polish rows from the roadmap.

## Never on a probation card

Engine files (`src/*.js`), gun and viewmodel files (`18*`, `06*`), Warden AI, save formats, the campaign bridge, CI and Pages
workflows, `build.py`, assets and licences, and anything a running burndown thread owns.

From N-T5 on, every card ends with a reporting rule: at most five plain sentences to Vincent, logs only in the commit body.
