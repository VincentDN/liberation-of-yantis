# Playing the campaign to the end (W8), 22 December 2026

Measured on beta 8584371, before "Make raids decide the war" (W1 to W3). Nothing in the rules was changed. 2,400 campaigns: four
kinds of player, three levels of skill, 200 seeds each, up to 120 campaign days.

## What a player would notice

- **You can win in one raid.** March straight to Yantov, come home alive once, and the end screen plays: day 2, about 20 minutes.
- **The campaign can lock up for good.** After a lost raid all eight fighters are wounded. If a hunter column then catches the band, every
  button on the panel is off, the rest of the screen is covered, and a reload brings the same panel back. Only a new campaign helps.
- **Taken town by town, a win is about 14 raids and 15 days** (some 5 hours), and nearly a third of the days go to resting.
- **Nobody gets promoted that way.** Towns give no gear, so only a player who hits convoys sees a promotion.

## Fixed the same day

The panel now has a way out when nobody is fit: **Scatter into the hills**. The wounded get away, a third of each stash stack stays behind, and
those hunters go home for 24 hours (`scatter` in `island/shared/campaign/stances.js`). A save that was already stuck opens with that button. On
600 campaigns (two players, three skills, with W17) none locked up. The third and the 24 hours are Claude's pick, not yet Vincent's. Wounding
only those who went in comes with W1 to W3. The figures below are from before the fix.

## Results

"Skill" is the chance to come home from a raid. Days and raids are medians of the campaigns that were won.

| Player | Skill | Won | Locked up | Day of the win | Raids | Days spent resting | Promotions |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Straight for Yantov | 50 % | 100 % | 0 % | 2 | 1 | 9 % | 0 |
| Straight for Yantov | 70 % | 100 % | 0 % | 2 | 1 | 5 % | 0 |
| Straight for Yantov | 90 % | 100 % | 0 % | 2 | 1 | 2 % | 0 |
| Town by town, sends everyone | 50 % | 76 % | 25 % | 31 | 23 | 42 % | 0 |
| Town by town, sends everyone | 70 % | 90 % | 11 % | 15 | 14 | 31 % | 0 |
| Town by town, sends everyone | 90 % | 99 % | 2 % | 7 | 9 | 16 % | 0 |
| Town by town, sends six | 50 % | 92 % | 8 % | 31 | 24 | 38 % | 0 |
| Town by town, sends six | 70 % | 100 % | 1 % | 15 | 14 | 29 % | 0 |
| Town by town, sends six | 90 % | 100 % | 0 % | 7 | 9 | 16 % | 0 |
| Convoys and posts first | 50 % | 45 % | 55 % | 56 | 47 | 57 % | 3.7 |
| Convoys and posts first | 70 % | 57 % | 43 % | 29 | 32 | 42 % | 3.4 |
| Convoys and posts first | 90 % | 80 % | 20 % | 14 | 23 | 23 % | 4.0 |

Percentages are rounded, so a row can add up to 101. The rest of each row ran out of days.

## Where bands get stuck

1. **Caught with nobody fit.** Fighting needs six fit fighters, a rearguard needs one, and "Leave" is off when hunters have caught you. With
   none fit there is no move. It comes a median of 2 to 5 campaign hours after a lost raid. The panel's default sends everyone, and a lost
   raid wounds everyone sent, so accepting the default is enough. Reproduced in the real map with a save set up that way, in open country
   and at a safe haven (project file `liberation-of-yantis/campaign-soak/2026-12-22_dead-end-panel.png`).
2. **Freeing towns nobody can hold.** At 70 %, the town-by-town player faces 4.7 counter-attacks and loses 2.2 places again. Half of those
   fall while the band is away or healing.
3. **Waiting to heal.** A lost raid costs two days for the lead and one for everyone else sent, whether they fought or not.

Also seen: a town you defend once is never attacked again, because the beaten column stays on record.

## Which numbers I would change

Tried on 100 seeds at 70 % skill, one change at a time.

| Change | Locked up: town by town | Locked up: convoys first | Day of the win (each) |
| --- | --- | --- | --- |
| Today | 9 % | 46 % | 15 / 30 |
| **A lost raid wounds only those who went in** (lead and allies) | **0 %** | **0 %** | 12 / 25 |
| Healing takes half as long | 8 % | 36 % | 12 / 23 |
| Raiding party hunts from heat 40, not 20 | 5 % | 26 % | 15 / 29 |
| Hunters slower (3.5, not 4.5) | 4 % | 54 % | 16 / 29 |
| Fights need four fit fighters, not six | 9 % | 45 % | 15 / 29 |
| Counter-attack after 48 h, not 24 h | 28 % | 50 % | 17 / 33 |
| Counter-attack after 72 h, not 24 h | 6 % | 46 % | 9 / 31 |

With 100 seeds a difference under about 10 points can be luck.

1. **Wound only those who went in.** `toPartisan` in `island/loya/bridge.js` wounds the whole squad on a loss. Those left out of the raid
   should come home fit. It removes every lock-up here and shortens the campaign.
2. **Still give the panel a way out with nobody fit**, for example the band scatters: hunters go home, some stash is lost. The rule above
   makes the case rare, it does not make it impossible. This is a new rule, so it needs Vincent's yes.
3. **Make Yantov the last step, not the first.** For example it can only be freed once two other towns are. The town-by-town rows show the
   length that would give. Also a new rule. W3 (garrison size reaching the raid) may do part of this by making Yantov hard.
4. **Leave the counter-attack delay at 24 h.** 48 h was worse: the columns arrive when the band is further away.
5. **Give the first town some gear**, so that promotions start without convoys. W2 (stolen guns reach the stash) may settle this.

## More volunteers (W17), measured the same day

Freed towns and the fort now send two volunteers a week as well. On the same 100 seeds at 70 % skill, before and after:

| Player | Volunteers who joined | Day of the win | Locked up |
| --- | --- | --- | --- |
| Town by town, sends everyone | 3.5, now 8.2 | 15, now 14 | 9 %, now 4 % |
| Town by town, sends six | 3.5, now 7.4 | 14, now 11 | 1 %, now 2 % |
| Convoys and posts first | 2.2, now 6.3 | 30, now 24 | 46 %, now 40 % |

It is not too many: the band stays under its limit of 18 on average, and a win needs about as many raids as before. The Occupation response now
stands at its top tier in nearly every campaign by the time Yantov falls (it averaged 2.6 to 2.9 out of 3). The lock-ups remain.

## How far to trust this

The rules are the game's own: map, clock, convoys, hunters, counter-attacks, healing, the raid result. These parts are assumed:

- A raid is a dice roll with the same odds everywhere. That matches today, since garrison size does not reach the raid yet.
- A raid takes 20 minutes with its loading. An ally goes down in 30 % of the raids you come home from.
- The player is simple: never buys, prepares an ambush, auto-resolves or plays Quick raids, and fights hunters whenever six are fit.
  A careful person would lock up less often.

## Run it again

- `node tools/dev/island/campaign-sim.mjs 200 120` prints every row in about 70 seconds on four cores.
- `LOYA_WHATIF='{"shared/campaign/territory.js":[["COUNTER_DELAY = 24","COUNTER_DELAY = 72"]]}'` in front of it tries another number
  without touching the game (`tools/dev/island/pp.mjs`).
- `node tools/dev/island/test-campaign-soak.mjs` is Partisan's soak test, now in the suite: 90 encounters in a row, then 20 campaigns.
