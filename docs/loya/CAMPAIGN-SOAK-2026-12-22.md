# Playing the campaign to the end (W8), 22 December 2026

## Supply raids and quiet raids (W109), 22 December

**In short:** neither changes the pace of the war much for a normal player. A quiet player is hunted less. A supply raid before you free a place costs a
little more than it brings; while you wait for Yantov it is worth it. 300 campaigns a row; no number in the game was changed.

The simulator now also makes a worn-down place easier, as the game does (fewer than 16 men field fewer Wardens). That alone moves the first row from day 13.3 to 12.8,
so compare these rows with each other and not with the W78 table below.

Town by town, 70 % of raids survived:

| How they play | Days to win | Raids | Caught by hunters | Counter-attacks | Deaths | Promotions |
| --- | --- | --- | --- | --- | --- | --- |
| As before: loud, no supply raids | 12.8 | 20 | 3.4 | 3.0 | 4.6 | 8.8 |
| Half of the raids quiet where that is possible | 12.5 | 19 | 3.1 | 3.0 | 4.5 | 8.7 |
| Every raid quiet where that is possible | 12.5 | 18 | 2.5 | 2.8 | 4.1 | 8.4 |
| Loud, but the radio always silenced | 12.5 | 19 | 3.4 | 2.9 | 4.4 | 8.6 |
| One supply raid at every place before freeing it | 14.3 | 22 | 3.9 | 3.2 | 5.0 | 10.3 |
| The same, all quiet | 13.2 | 22 | 2.8 | 3.0 | 4.7 | 9.8 |
| Supply raids until half the men are gone | 18.1 | 30 | 5.1 | 3.5 | 6.6 | 12.8 |
| A supply raid a day in Yantov while a district is held | 12.9 | 22 | 3.7 | 2.9 | 5.2 | 10.1 |

A weaker player (50 %) and one who hunts every convoy and post (70 %), days to win and times caught:

| How they play | 50 %: days | 50 %: caught | Convoys first: days | Convoys first: caught |
| --- | --- | --- | --- | --- |
| Loud, no supply raids | 23.7 | 5.4 | 20.6 | 5.1 |
| Every raid quiet where possible | 20.9 | 2.7 | 20.4 | 4.8 |
| Loud, radio always silenced | 22.0 | 5.3 | 20.5 | 5.1 |
| One supply raid at every place first | 29.4 | 5.8 | 22.0 | 5.3 |

Every row is won in 99 to 100 % of campaigns, except one, below.

**Quiet raids (W107)**
- The average heat halves, from 48 to 22, and the band is caught about once less in a campaign. A weak player gains most.
- Someone who hunts every convoy hardly notices. Ambushes always count as loud, and they fill the heat again.
- With no heat at all for a quiet raid, 0 instead of 4, hunters would all but vanish (caught 0.3 times). So 4 is a reasonable number.
- Clearing a post raises the alarm unless its radio goes first, so a quiet player silences 8.5 radios in 18 raids.

**A silenced radio** barely shows in the length of a campaign for a normal player, and saves a weaker one about two days. One day without men or a column is short beside the three
days between columns. Its real worth is in the next raid there on the same day (4 to 5 raids in a campaign), where headquarters sends nobody. The simulator counts
that and does not make the raid easier.

**Burnt armour** is rarely felt when places are freed one by one: 1.4 vehicles burnt in a campaign, and only 0.3 fights with one missing, because the place is
usually freed in the same raid or falls soon after. Hunting every convoy: 2.7 burnt, 1.5 missing.

**Supply raids (W60)**
- One at each place before freeing it costs a day and a half, two raids and 0.4 dead, for 1.5 more promotions. A raid that frees the place brings the same loot,
  only without the cache.
- They cost the people's trust: a fight at the gates while the Occupier stays. A town that rises beside you happens in 0.4 campaigns, and in
  none with a supply raid first.
- **A trap for weaker players:** at 50 %, wearing every place down to half first wins only 60 % of the campaigns within 120 days, against 100 % without.
- While a district of Yantov is held they fill the wait well: two more raids for 1.3 more promotions and 0.6 dead, and no time lost.

**Worth thinking about, for Vincent:** a supply raid before freeing a place needs a reason of its own. Two that fit the rules there are: no loss of trust when it stayed
quiet, or a cache that holds what a promotion is waiting for. Neither is built.

Assumed, not measured: the cache is carried out in 80 % of the raids survived, as likely as clearing a target; a raid takes about seven of their men; a quiet raid is as
survivable as a loud one. Which maps have a radio or a street for armour is read from the game's own tables.

Run it again: `SUPPLY=first|soften|wait`, `CACHE`, `QUIET`, `RADIO`, `ARMOUR` (explained in `tools/dev/island/campaign-sim.mjs`), for example
`SUPPLY=first QUIET=1 node tools/dev/island/campaign-sim.mjs 300 120 '' 'steady 0.7'`. `EASE=0` plays worn-down places as in W78.

## After the evening of 22 December (W78)

The campaign kept its length. "Before" is beta 0ad99965 with the simulator of that hour, "now" is beta c94c7dbc with hunters who come up a hilltop
(W59), trade in freed towns (W66) and rare kit in raids and convoys (W72); 300 campaigns a row, target cleared in 80 % of the raids survived.

| Player, raids survived | Days to win | Slowest tenth | Raids | Counter-attacks | Deaths | Promotions |
| --- | --- | --- | --- | --- | --- | --- |
| Town by town, 90 % | 7.4, now 7.4 | 12.5, now 12.5 | 15, now 14 | 2.3, now 2.2 | 2.4, now 2.2 | 7.6, now 8.3 |
| Town by town, 70 % | 13.1, now 13.3 | 24.1, now 24.4 | 21, now 20 | 3.1, now 3.1 | 4.9, now 4.8 | 8.1, now 8.9 |
| Town by town, 50 % | 26.7, now 27.3 | 57.9, now 58.2 | 34, now 34 | 4.7, now 4.7 | 10.5, now 10.7 | 7.8, now 9.0 |
| Convoys and posts first, 90 % | 15.0, now 14.6 | 18.3, now 18.4 | 31, now 31 | 3.2, now 3.1 | 5.0, now 4.9 | 34.4, now 38.7 |
| Convoys and posts first, 70 % | 21.6, now 21.3 | 33.4, now 30.2 | 43, now 42 | 4.1, now 4.0 | 9.9, now 9.6 | 39.1, now 43.4 |
| Convoys and posts first, 50 % | 47.5, now 44.8 | 73.9, now 71.9 | 69, now 68 | 5.9, now 5.7 | 21.4, now 20.6 | 45.9, now 49.1 |

- **Won:** every row 100 %, except 2 of 300 now unfinished after 120 days (town by town, 50 %). Before, 2 of 300 were (convoys first, 50 %).
  Nobody got stuck.
- **Hunters in the open (W59):** 2 to 4 hilltop fights in a town by town campaign, up to 6 for a weak player who also hunts convoys. A held hilltop always breaks the hunters,
  where the old raid also needed its target cleared, so the band is caught a little less often (4.1 to 3.4 times at 70 %).
- **Trade (W66):** a player who trades wherever they can wins on day 12.6 instead of 13.3 (town by town, 70 %), with 12.2 promotions instead of 8.9;
  at 50 % on day 25.0 instead of 27.3. It helps, and it does not decide a campaign.
- **Rare kit (W72):** about one promotion more town by town, three to four more for a player who hunts convoys.
- **Supply caches (W60) do not show.** They only change raids for supplies, and no player in this measurement makes one (the section above does).

Still assumed, not measured: how often a raid is survived, and that a hilltop fight is as survivable as any other. A raid counts for 20 minutes, so
70 % town by town is about 7 hours. The containers opened per raid (two weapons crates, one medical crate, two lockers) are a guess as well.

## The pace of the middle (W39), 22 December

Before, the occupier sent a column for every freed place at once, a day after each fell. Now one column is out at a time, the next leaves at least
three days after the last set out, and every column sent makes the next a day slower to raise (`COUNTER_EVERY`, `COUNTER_WEARS`,
`island/shared/campaign/territory.js`). "Before" is beta 1ef5042, 60 campaigns a row, with the honest garrisons (W37), the Yantov districts (W22),
the camp hunt (W31) and the moods (W15) in; "now" is 100 campaigns a row on top of that.

| Player, raids survived | Counter-attacks | Places lost again | Raids | Days to win | Deaths | Not won in 120 days |
| --- | --- | --- | --- | --- | --- | --- |
| Town by town, 70 % | 5.8, now 2.3 | 3.0, now 1.4 | 24, now 19 | 14.2, now 9.9 | 5.9, now 4.0 | 0, now 0 |
| Town by town, 50 % | 10.0, now 4.0 | 7.8, now 3.1 | 43, now 32 | 32.1, now 22.7 | 14.4, now 9.3 | 1.7 %, now 0 |
| Convoys and posts first, 70 % | 7.9, now 3.3 | 4.5, now 1.9 | 46, now 39 | 21.7, now 17.5 | 11.3, now 8.5 | 1.7 %, now 0 |
| Convoys and posts first, 50 % | 14.0, now 5.3 | 11.2, now 4.5 | 85, now 66 | 53, now 44.1 | 28, now 19.3 | 10 %, now 0 |

With the three days alone, one campaign in 60 at 50 % still did not end: two far-apart places fell in turn. The day added per column closes that.
The price is a shorter campaign, about a quarter to a third for a player who goes town by town.

**Yantov takes days, not minutes.** The four districts could fall within 12 campaign minutes, because a raid costs no campaign time. A freed
district must now be held for 24 h before the next can be freed (`CITY_RULE.hours`, `island/loya/yantov.js`); until then the city can only be raided
for supplies, and the band may rest in a free place. 100 campaigns a row, before and now; every one is won:

| Player, raids survived | Days for the city | Days to win | Raids | Counter-attacks | Deaths |
| --- | --- | --- | --- | --- | --- |
| Town by town, 70 % | 1.1, now 4.9 | 9.9, now 13.4 | 19, now 21 | 2.3, now 3.1 | 4.0, now 5.0 |
| Town by town, 50 % | 5.4, now 10.9 | 22.7, now 25.9 | 32, now 35 | 4.0, now 4.7 | 9.3, now 10.2 |
| Convoys and posts first, 70 % | 1.2, now 5.7 | 17.5, now 21.9 | 39, now 43 | 3.3, now 4.0 | 8.5, now 9.6 |

With 12 h the win comes on day 11.9 and the city takes 3.2 days (town by town, 70 %).

**The first convoys.** The raid always fielded the full column with the APC, whatever the map showed. A supply or fuel convoy is now a lead truck,
the weapons truck and the MRAP, with no more men than its escort (14 and 9); the armoured column keeps the APC, the MRAP and 18 men. After your
charges the turrets stay silent for 6 s, and on routine patrols the turret gunner is one difficulty preset easier. `convoy-odds.mjs`, one ally, a
stand-in player who never takes cover and takes 35 % of the damage: full column won 1 of 8, light column 3 of 8 without the silent seconds and 5 of 8
with them. Eight raids are few, so take the direction from it, not the numbers. Part of the earlier losses was the stand-in itself: it walked onto the
road to fire its rockets. It now fires from the slope first.

## Do promotions come too fast? (W25), 22 December

No. Five more rifles count as the band's modern rifle (`island/loya/spoils.js`) and the first Warden down at the Oros roadblock wears a vest. 100
campaigns per row at 70 % skill, old gun table and new; both have the vest. The simulator now draws guns from what Wardens really carry (275 counted in the game), so its
promotions are lower than in the tables further down.

| Player | Takes | First promotion, day | In the first 3 days | In the first 7 days | Whole campaign |
| --- | --- | --- | --- | --- | --- |
| Town by town | any gun | 4.0, 3.9 | 0.9, 1.1 | 3.0, 3.2 | 6.4, 6.9 |
| Town by town | the rifle that promotes | 3.6, 3.0 | 1.5, 1.5 | 4.6, 4.5 | 9.4, 8.5 |
| Convoys and posts first | any gun | 1.3, 1.3 | 4.2, 4.4 | 12.6, 13.1 | 36.5, 36.9 |
| Convoys and posts first | the rifle that promotes | 1.3, 1.1 | 4.5, 3.8 | 14.8, 13.6 | 36.4, 36.2 |

These differences are small, and some go the other way, so they are within luck. Anyone who hunts every convoy gets about 36 promotions with
either table, over some 43 raids.

## After "Big garrisons fight harder" (W30), 22 December

Garrison size now counts past a village. `BIG_GARRISON` in `island/shared/campaign/contacts.js` runs from 45 men (1.6, as before) to Fort Orion's
340 (2.4); a place worn down below that gets easier again. The raid turns it into Wardens (`91e-efc-loya-objective.js`), at most 24 enemy bots with
reserves, which is what a town defence fields already. Occupiers on the Claudov map in the test, fresh raid without allies, then with four:

| Place | Men | Scale, before and now | No allies, before and now | Four allies, before and now |
| --- | --- | --- | --- | --- |
| Myrtia | 43 | 1.6, 1.6 | 7, 7 | 15, 15 |
| Agia Marina | 190 | 1.6, 2.17 | not run | not run |
| Yantov | 260 | 1.6, 2.29 | 7, 10 (tried at 2.2) | not run |
| Fort Orion | 340 | 1.6, 2.4 | 7, 11 | 15, 18 |

With four allies the limit of 24 leaves room for three more. Two more on that map are scavengers and are not counted.

1,800 campaigns again (100 seeds per row for "sends six" and "convoys first", 200 for the rest). New assumption: each extra Warden is as dangerous as
the others, so a 70 % player comes home from Yantov about 60 % of the time. No campaign locked up.

| Player | Skill | Won | Day of the win, before and now | Raids, before and now |
| --- | --- | --- | --- | --- |
| Straight for Yantov | 50 % | 100 % | 2, 2 | 2, 3 |
| Straight for Yantov | 70 % | 100 % | 2, 2 | 1, 2 |
| Straight for Yantov | 90 % | 100 % | 2, 2 | 1, 1 |
| Town by town, sends everyone | 50 % | 98 % | 18, 22 | 28, 31 |
| Town by town, sends everyone | 70 % | 100 % | 11, 13 | 16, 18 |
| Town by town, sends everyone | 90 % | 100 % | 6, 7 | 12, 12 |
| Town by town, sends six | 50 % | 98 % | 18, 21 | 28, 32 |
| Town by town, sends six | 70 % | 100 % | 11, 12 | 16, 18 |
| Town by town, sends six | 90 % | 100 % | 6, 7 | 12, 12 |
| Convoys and posts first | 50 % | 96 % | 35, 35 | 66, 70 |
| Convoys and posts first | 70 % | 100 % | 21, 21 | 43, 43 |
| Convoys and posts first | 90 % | 100 % | 14, 15 | 30, 31 |

**Yantov is harder, but still falls first.** Winning with the very first raid drops from 58 % to 50 % at 70 % skill. More Wardens alone will not
make it the last step; when it can be freed is Vincent's open choice.

## After "Raids decide the war" (W1 to W3, W28), beta e8177b9

Measured again the same day: 2,400 campaigns, 200 per row, up to 120 days. A raid you come home from has now cleared its target 80 % of the time
(assumed); otherwise it is only a raid and the place stands. The volunteers (W17) and the town defence (S86) are in as well.

- **Nobody gets locked up any more:** 0 in 2,400.
- **Yantov still falls first, on day 2.** Between 42 % and 72 % of the players who march straight there win with their first raid.
- **Yantov is no harder than a village.** The island sends 1.6 times the usual Wardens, the most it can, for any garrison above about 25 men.
  Myrtia (43), Agia Marina (190), Yantov (260) and Fort Orion (340) all get the same. About 10 fall in a raid, so wearing Yantov down shows
  only after some 24 raids. At 70 % skill, 92 % of the town-by-town player's raids on places met that same maximum.
- **Stolen guns now promote people:** the first promotion is on day 3 and about 11 follow by the win. Before, that player got none.
- **Town by town, a win is 16 raids and 11 days** at 70 % skill. Fewer days than before, because fewer are wounded.

| Player | Skill | Won | Day of the win | Raids | Days spent resting | First promotion, day | Promotions | Places lost again |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Straight for Yantov | 50 % | 100 % | 2 | 2 | 6 % | - | 0 | 0 |
| Straight for Yantov | 70 % | 100 % | 2 | 1 | 3 % | - | 0 | 0 |
| Straight for Yantov | 90 % | 100 % | 2 | 1 | 1 % | - | 0 | 0 |
| Town by town, sends everyone | 50 % | 99 % | 18 | 28 | 26 % | 5 | 14 | 5.9 |
| Town by town, sends everyone | 70 % | 100 % | 11 | 16 | 18 % | 3 | 11 | 2.4 |
| Town by town, sends everyone | 90 % | 100 % | 6 | 12 | 8 % | 2 | 9 | 1.1 |
| Town by town, sends six | 50 % | 98 % | 18 | 28 | 25 % | 5 | 13 | 6.8 |
| Town by town, sends six | 70 % | 100 % | 11 | 16 | 18 % | 4 | 10 | 3.1 |
| Town by town, sends six | 90 % | 100 % | 6 | 12 | 8 % | 2 | 7 | 1.1 |
| Convoys and posts first | 50 % | 99 % | 35 | 66 | 30 % | 4 | 41 | 9.3 |
| Convoys and posts first | 70 % | 100 % | 21 | 43 | 23 % | 1 | 37 | 5.5 |
| Convoys and posts first | 90 % | 100 % | 14 | 30 | 10 % | 1 | 30 | 3.3 |

The rest ran out of days; none got stuck. Rows are rounded.

Two assumptions tried on 100 seeds at 70 % skill. Clearing the target only half the time: town by town takes 23 raids and 13 days, and Yantov first
still wins on day 2. Carrying nothing out: no promotions town by town, so all of them come from stolen gear; the length hardly changes.

### What I would change now

1. **Make Yantov the last step.** The raid changes did not do it. Either it can only be freed once other towns are (Vincent's choice), or it takes
   more than one raid, for example one won raid per district.
2. **Let the size of a garrison count above 25 men.** `variant.strength` in `island/shared/campaign/contacts.js` stops at 1.6. A scale from
   Myrtia to Fort Orion would let raids on Yantov wear it down in a way you feel. How many Wardens a map can hold sets the limit.
3. Leave the loot as it is: the first promotion comes early without a flood of them, unless you hunt every convoy (30 to 40).

### What is assumed on top of the notes at the end

Two guns come out of each raid you survive (one long, one short), sometimes a vest, a plate carrier, a trauma kit or a part. The dead are your kills
and one for each ally. A defence is held when you come home. The odds are the same everywhere, so a raid with 1.6 times the Wardens is not
harder here than a small one; in the game it is.

## Before: the first measurement, beta 8584371

Before "Make raids decide the war". Nothing in the rules was changed. 2,400 campaigns: four
kinds of player, three levels of skill, 200 seeds each, up to 120 campaign days.

### What a player would notice

- **You can win in one raid.** March straight to Yantov, come home alive once, and the end screen plays: day 2, about 20 minutes.
- **The campaign can lock up for good.** After a lost raid all eight fighters are wounded. If a hunter column then catches the band, every
  button on the panel is off, the rest of the screen is covered, and a reload brings the same panel back. Only a new campaign helps.
- **Taken town by town, a win is about 14 raids and 15 days** (some 5 hours), and nearly a third of the days go to resting.
- **Nobody gets promoted that way.** Towns give no gear, so only a player who hits convoys sees a promotion.

### Fixed the same day

The panel now has a way out when nobody is fit: **Scatter into the hills**. The wounded get away, a third of each stash stack stays behind, and
those hunters go home for 24 hours (`scatter` in `island/shared/campaign/stances.js`). A save that was already stuck opens with that button. On
600 campaigns (two players, three skills, with W17) none locked up. The third and the 24 hours are Claude's pick, not yet Vincent's. Wounding
only those who went in comes with W1 to W3. The figures below are from before the fix.

### Results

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

### Where bands get stuck

1. **Caught with nobody fit.** Fighting needs six fit fighters, a rearguard needs one, and "Leave" is off when hunters have caught you. With
   none fit there is no move. It comes a median of 2 to 5 campaign hours after a lost raid. The panel's default sends everyone, and a lost
   raid wounds everyone sent, so accepting the default is enough. Reproduced in the real map with a save set up that way, in open country
   and at a safe haven (project file `liberation-of-yantis/campaign-soak/2026-12-22_dead-end-panel.png`).
2. **Freeing towns nobody can hold.** At 70 %, the town-by-town player faces 4.7 counter-attacks and loses 2.2 places again. Half of those
   fall while the band is away or healing.
3. **Waiting to heal.** A lost raid costs two days for the lead and one for everyone else sent, whether they fought or not.

Also seen: a town you defend once is never attacked again, because the beaten column stays on record.

### Which numbers I would change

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

### More volunteers (W17), measured the same day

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

- A raid is a dice roll with the same odds everywhere.
- A raid takes 20 minutes with its loading. An ally goes down in 30 % of the raids you come home from.
- The player is simple: never buys, prepares an ambush, auto-resolves or plays Quick raids, and fights hunters whenever six are fit.
  A careful person would lock up less often.

## Run it again

- `node tools/dev/island/campaign-sim.mjs 200 120` prints every row in about three minutes on four cores.
- `LOYA_WHATIF='{"shared/campaign/territory.js":[["COUNTER_DELAY = 24","COUNTER_DELAY = 72"]]}'` in front of it tries another number
  without touching the game (`tools/dev/island/pp.mjs`).
- `CLEAR=0.5` in front of it changes the chance to clear the target, `LOOT=0` brings nothing home, `LOOT=best` always the rifle that
  promotes.
- `node tools/dev/island/test-campaign-soak.mjs` is Partisan's soak test, now in the suite: 90 encounters in a row, then 20 campaigns.
