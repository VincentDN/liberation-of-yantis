# Whole campaigns with the new raid odds (U43, 1 Jan 2027)

`campaign-sim.mjs` already knew the large battles (`LARGE=1`) and the lost war. It now also plays every kind of raid with the chance the
stand-in had in real raids (`ODDS=novice`, `average` or `good`, from `tools/dev/island/raid-odds.json`, measured in
[RAID-ODDS-2027-01-01.md](RAID-ODDS-2027-01-01.md)), instead of one chance for all. 40 campaigns a row, 480 in all, up to 120 days.
No number of the game was changed.

| Player | Skill | Yantov freed | War lost | Day, half / nine in ten | Raids, half / nine in ten | Hours of play | Dead for good | First promotion, day |
|---|---|---|---|---|---|---|---|---|
| Straight for Yantov | novice | 92.5 % | 5 % | 33 / 82 | 34 / 60 | 11.8 | 13.1 | 11.5 |
| Town by town | novice | 92.5 % | 2.5 % | 51 / 89 | 43 / 60 | 14.8 | 14.9 | 14.1 |
| Convoys and posts first | novice | 97.5 % | 0 % | 49 / 82 | 65 / 96 | 22.2 | 22.5 | 1.3 |
| Straight for Yantov | average | 100 % | 0 % | 15 / 31 | 21 / 28 | 7.1 | 5.2 | 6.6 |
| Town by town | average | 100 % | 0 % | 18 / 31 | 19 / 27 | 6.6 | 4.9 | 7.5 |
| Convoys and posts first | average | 92.5 % | 7.5 % | 25 / 51 | 43 / 67 | 14.6 | 13.4 | 3.5 |
| Straight for Yantov | good | 100 % | 0 % | 10 / 21 | 14 / 23 | 4.8 | 3.4 | 3 |
| Town by town | good | 100 % | 0 % | 10 / 22 | 14 / 22 | 4.8 | 3.1 | 3.6 |
| Convoys and posts first | good | 100 % | 0 % | 21 / 31 | 38 / 47 | 12.9 | 10.1 | 1.3 |

"Town by town, sends six" plays like "Town by town" and is left out.

## What it says

- **The war can be won at every skill.** No campaign of the 480 ended in a dead end. A novice is still fighting on day 120 in 2 to 5 of 100.
- **Skill decides the length, not the end:** about 5 hours for a good player who takes the towns, 7 for an average one, 15 for a novice.
  Somebody who also fights the convoys and posts plays 13 to 22 hours.
- **The war is lost only now and then** (0 to 7.5 of 100 campaigns), and that is rather too often: the stand-ins won all twelve of their camp
  defences, which the simulator takes as three of four.
- **Convoys and posts are what promotes.** Without them there are about 7 promotions in a war and the first comes between day 3 and 14;
  with them over 40, and a stolen gun becomes standard issue in every campaign instead of one in ten.
- **A novice stands before the villages longest:** 15 to 17 village raids a war, against 4 to 5 for the others. He won 1 of 4.

## Seldom met

- **The large battle for holding a town** came up 0 to 0.3 times a campaign. Hardly anybody will see it.
- **The large convoy battle** comes only to those who keep fighting convoys late in the war (6 to 8 times for them, never for the others).
- **The camp defence** is met by 15 to 20 of 100 good players who go for the towns, by 75 to 80 of 100 novices.
- Posts and convoys are never met by a player who only takes towns. That is his choice, but he also misses nearly all promotions.

## To keep in mind

Each chance rests on four to sixteen real raids, drawn towards one half because the numbers are small. What stays rough: length to within a
third, and the order of the rows. Hours count a raid as long as `RAID_MINUTES` in the simulator.

Run it again: `ODDS=average LARGE=1 node tools/dev/island/campaign-sim.mjs 40 120 '' ' 0.7'`, about 2 minutes a skill.
