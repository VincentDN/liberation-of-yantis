# Settling a small fight from the map (W84), 22 December 2026

A report with proposed numbers. Nothing in the game was changed.

**In short:** settling from the map is hardly ever offered, never kills anybody and pays in AK-74s only. When it is offered, it is either a good deal
(the fuel convoy, 82 %) or a trap (the Orion patrol, about one chance in three, five of eight wounded). The proposal makes it an honest second
choice: offered more often, about as deadly as a raid, and paid in the guns Wardens really carry.

## What it does today

Posts and convoys only (`island/shared/campaign/auto-resolve.js`). Everybody sent needs a gun and enough rounds, and the squad must be worth 2.5 times
the enemy. The Orion patrol skips that second rule.

**It is offered 1 to 2 times in a campaign**, to a player who goes after every convoy and post. 60 campaigns, 70 % of raids survived:

| Fight | Met | Offered | Chance when offered |
| --- | --- | --- | --- |
| Fuel convoy, 9 men | 194 | 67 | 82 % |
| Supply convoy, 14 | 268 | 1 | 75 % |
| Armoured column, 18 | 349 | 0 | |
| Khorava checkpoint, 12 | 102 | 0 | |
| Orion patrol, 24 | 110 | 27 | 23 to 35 % |

Two causes, both left over from Partisan, where missions gave rounds and guns back to these kits. In LoYa the raid does not touch them:

- **The rounds never come back.** Every fighter starts with ten. Settling a fight spends them for good; playing a raid neither uses nor refills them.
- **The gun never changes.** A promoted fighter still counts with the Mosin of the first morning. A volunteer has no gun at all until somebody opens
  their kit screen, and one fighter without a gun is enough to refuse the whole squad.

## Played and settled, side by side

Average per fight, lost ones included, 100 campaigns. "Played" is a player who survives 70 % of raids and then clears the target in 80 %. To get enough
settled fights everybody was given rounds. Worth is the price of what came home, as the village trader counts it.

| Fight | Way | Won | Experience, whole squad | Guns | Worth | Wounded | Dead |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Fuel convoy | played | 54 % | 341 | 1.2 | 189 | 1.1 | 0.20 |
| | from the map | 85 % | 97 | 0.9, all AK-74 | 95 | 2.9 | 0 |
| Orion patrol | played | 52 % | 301 | 1.2 | 61 | 0.8 | 0.19 |
| | from the map | 35 % | 55 | 1.4, all AK-74 | 42 | 5.0 | 0 |

- **Playing pays better**, as it should: about four times the experience and twice the kit.
- **The map is free of loss.** One raid in five costs a life; the map never does. A careful player should settle every fuel convoy.
- **The AK-74s are too many at once.** A patrol beaten from the map pays four. Eight make the AK-74 standard issue, so two such wins are enough. A played raid
  brings home about one gun, and one in eight of those is an AK-74.
- A won convoy pays three quarters of its load, rounded down. Single pieces (surgical kit, GP-25, scope, night vision) are always lost. That is
  what the panel promises ("no rare bonus cargo"), so I would keep it.

## Proposed numbers

| | Today | Proposed |
| --- | --- | --- |
| Who may be sent | gun and rounds in Partisan's kit | any fit fighter; no rounds counted or spent |
| A fighter's strength | class tier x old gun x rounds | class tier |
| Offered from | 2.5 times the enemy; the patrol always | 2 times, the patrol too (76 % or better on routine patrols, less as the response rises) |
| Guns for a win | AK-74s, 3 for every 16 men | one for every 12 men, at least one, at most two, of the kinds Wardens carry |
| Deaths | none | one dies in 10 % of wins and 60 % of losses, among the wounded, never the lead |
| Wounds, experience, three quarters of the load | as it is | as it is |

The same campaigns with these numbers, for a player who settles everything offered at 50 % or better:

| Fight | Won | Experience | Guns | Worth | Wounded | Dead (played: 0.20 to 0.25) |
| --- | --- | --- | --- | --- | --- | --- |
| Fuel convoy | 83 % | 92 | 0.8 | 93 | 2.7 | 0.16 |
| Khorava checkpoint | 79 % | 77 | 0.8 | 24 | 2.7 | 0.22 |
| Supply convoy | 77 % | 89 | 3.9 | 172 | 3.2 | 0.27 |
| Armoured column | 71 % | 87 | 2.8 | 151 | 3.8 | 0.23 |

| Whole campaign | Settled | Raids played | Hours of play | Day won | Deaths | Promotions |
| --- | --- | --- | --- | --- | --- | --- |
| 70 %, plays everything | 0 | 42 | 14.2 | 20.6 | 9.6 | 43.5 |
| 70 %, settles, today | 1.3 | 40 | 13.6 | 21.1 | 9.2 | 41.4 |
| 70 %, settles, proposed | 6.6 | 36 | 12.2 | 21.8 | 10.0 | 38.8 |
| 50 %, plays everything | 0 | 66 | 22.4 | 41.6 | 20.0 | 49.0 |
| 50 %, settles, proposed | 5.8 | 59 | 20.1 | 39.8 | 19.4 | 46.0 |

So it saves about two hours of play and costs some promotions, without making the war shorter for a good player. The patrol is no longer offered at bad
odds; in these runs no band was strong enough for it.

**What stays open.** The map wins a fight more often than a 70 % player does. That is fair only because it wounds two to three times as many and pays
half; if it feels too safe, raise the 60 % first. The panel would have to say that somebody can die.

**How sure this is.** The settled side runs the game's own code. The played side is the simulator's assumed player, who always gets the full load of a won
convoy (in the game only what is in the crates you open), so played convoys look a little too rich.

Run it again: `AUTO=0.5 AUTO_AMMO=1 LOYA_WHATIF="$(cat tools/dev/island/whatif-auto.json)" node tools/dev/island/campaign-sim.mjs 100 120 '' 'thorough 0.[57]'`.
Without `LOYA_WHATIF` and `AUTO_AMMO` it plays today's rules.
