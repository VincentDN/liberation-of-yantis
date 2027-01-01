# Three whole wars at full damage (U42, 1 Jan 2027)

Played from a new save in the built game, headless, by `tools/dev/loya/play-campaign.mjs`. No page error in any of the three.

| | Careful | Loud | Losing |
|---|---|---|---|
| Player | like a person, good, large battles as shipped | storms every post, large battles on | like a person, novice, three times the damage |
| Raids | 41 | 34 | 23 |
| Came home from | 23 | 25 | 2 |
| End | lost on day 42: the camp fell twice | **Yantov free on day 18**, six large battles | lost on day 60: the camp fell on day 24 and again on day 60 |

## Found and repaired

- When the second camp fell, the message still said "If the camp falls again, the war is lost" and where the new camp stands, seconds before
  "The war is lost" filled the screen. It now says that it was the second camp.
- `play-campaign.mjs` did not know a lost war and reported "no panel"; it now names it.

## For Vincent to choose

- **The second camp can be doomed from the start.** In the careful war Oros Camp fell on day 40 and the camp moved to Marezha, the last place
  freed, while the Occupier was about to strike back there. Marezha fell on day 42 and ended a war of 41 raids with four places freed. Should the camp move to a
  place nobody marches on, when there is one?
- **The saves do not reach back far enough after a long defeat.** All six offered in the losing war were from days 55 to 59, with one fighter
  left. One kept from before the first camp fell would give a real way back.

Nothing of the rules was changed.
