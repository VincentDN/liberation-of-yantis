# P5: the new camp (Vincent, 1 Jan 2027)

> "Walking through the camp often is not the correct loop I think. Rather, true camp visits should be occasional and there should be some kind of
> 'dialogue' system where you talk to your fighters from the island world map without dropping into levels. The camp needs to be updated with a
> prominent weapon workbench and range, with a laptop and VR station to play small combat room simulations. Basically what we have in Firing Range
> but in universe. Then, camp becomes a place to tune your weapons and test abilities and engagements you have unlocked. Fighters sit around there
> with ! markers if they have dialogue, and you can improve their morale in ways (minigame?) so they level and or fight better"

> 09:58 UTC, on the four suggestions: "Good ideas, they are all approved. The shooting minigame should have some playful banter, a moment to engage in
> no stakes combat"

**Filed as P5 next to co-op ([COOP.md](COOP.md)). The ideas are approved; no card below starts before Vincent says go.** Co-op comes first (Vincent, 1 Jan, 15:04 UTC). Numbers, wording and the order of the
cards are still Claude's proposal.

**The loop in one line:** talk to your people on the map, every day, in seconds; go to the camp now and then, to tune a gun, try something new and lift the band.

## What is there today (read in the code of `beta` 237f3e01, 1 Jan; nothing was run)

| Piece | Today | For this plan |
| --- | --- | --- |
| The walk through the camp | Five camps (lodge, farm, fort, beach, hills), dusk, fire, guitar, beam, beds. F gives a line or two. "Walk the camp" stands on the band card all the time **and after every raid** | Keep the places, change when you are sent there |
| Gun rack | F opens the stash, loadout and 3D workbench over the camp, nothing reloads (`98m5`) | The workbench screen already works in the camp. What is missing is a bench you see |
| Firing Range | A bench with an AK, every gun on tables, steel plates that ring, and a hall with six Wardens where you go down and come back at the doors (`66-*`) | Nearly all of the lane and the simulations. It is a separate map with its own loading |
| Talk | On the map: a full talk screen for a town's spokesperson, with portrait and keyboard choices (`village-dialogue.js`). In the camp: Kaiser Cat's question panel and his "!" bubble on the range (`66-efc-range-fox*`) | Both halves of the dialogue system, and the "!" |
| What they can say | 36 conversations in raids, 20 by the fire, true to this war (`98o`, `98p2`, `war-talk.js`) | The facts are ready. They are lines you overhear: nobody asks you anything |
| Morale | **None.** Towns have moods, fighters do not | New system |
| Fighters' levels | **Only the rebel you play earns levels.** Fighters who come along earn promotion points, but their level never rises from it. The raid does read an ally's level: 3 % more of the normal damage a level | "So they level" needs this first (CM9) |
| Enemies you have met | Nine systems are remembered, in the browser, not in the campaign save (`99i-met`) | The idea behind "engagements you have unlocked"; it must move into the save |

## How it would play

**On the island map**

- A fighter with something to say gets a **"!"** on the band card. One click opens the talk over the map: face, name, home, two to five lines, and two or three answers. The clock stops. No loading.
- At most two "!" at a time, and none is urgent. A talk waits three campaign days and then goes quietly. Nothing is lost by not clicking.
- Talks come from what happened: a friend died, their town was freed or lost, a first raid, a wound, a promotion, a new gun, a shut town.
- An answer does one small thing: morale, a true rumour, or a **wish** ("take me along when you go to Lithia"). A wish is always an operation the map already offers, never a new mission.

**When you go to the camp**

- "Walk the camp" leaves the raid report. The button stays on the band card, and lights up only for a reason: a new gun or part kind, a new simulation, a fighter lost, a place freed, or low morale. Aim: a reason every two or three campaign days, so some five visits in a war of about 13 days.
- The visit still costs no campaign time. **No visit is ever needed to win.**

**In the camp**

- **The workbench** stands in lamplight near the fire, the first thing you see after it, with the gun you last worked on lying on it. F opens the 3D workbench.
- **The lane** is beside it: a few steel plates at 10, 25 and 50 m, where the ground allows. Step up and you hold the gun from the bench; step away and it is put down. No shot can hurt anybody.
- **The laptop and headset** start a simulation: short fights in the range's hall, one to three minutes. Going down takes the headset off. No loot, no wounds, no raid experience.
- **People** sit where they sit now. Whoever has a talk carries the "!", the same talk as on the map: once had, it is gone from both.

**Simulations open as you meet things.** The first one is open from the start.

| Simulation | Opens when | Built from |
| --- | --- | --- |
| Clear the hall | At once | The six Wardens of today |
| Hold the room | First defence or counter-attack | The same hall, they come to you |
| Marksman | First one met | Already on his perch |
| Shield | First one met | Already in the hall |
| Grenadier and gunner | First one met | `96f` heavies |
| Lights out | First night raid | `96b` night |
| With a friend | First promotion | One ally of your choice and the class abilities (`98e` to `98u`). Allies are switched off on the range today |
| Your own | After three others | The range's enemy tuning board, as the laptop's screen |

**Morale: low, steady or high, one word per fighter, never a number or a bar.**

| | Low | Steady | High |
| --- | --- | --- | --- |
| Goes up by | | a place freed, a talk, a wish kept, an evening at the camp | the same, and a contest, won or lost |
| Goes down by | a friend's death, a place lost, a bad wound, two lost raids in a row | the same | slowly back to steady, after four days |
| Experience | 3/4 | normal | 5/4 |
| In a raid | fights two levels lower | normal | fights two levels higher (7 to 10 % more damage) |

Nobody refuses to fight, leaves or is punished for a day you did not play. An evening at the camp counts once every two days, so visiting more often gives nothing.

## Decided (Vincent, 1 Jan 2027)

1. **The headset is stolen.** `YANTIS.md` keeps home handmade and everything digital with the Occupier. So it is his: he trained his men on it, and the band turned it
   round. You practise against Wardens on their own machine. Proposed: it comes home from an early raid, so the station is earned.
2. **The minigame is a shooting contest** on the lane against one of your fighters, with playful banter and nothing at stake (below).
3. **Morale can fall, mildly**, as in the table. Nobody deserts.
4. **Only the "!" in the camp:** no task list, no counter, no reward text. This replaces "no quest marks" in the camp's rules of 22 Dec (`GREATEST.md`, W16).

### The contest: a minute of fun between raids

- You against one fighter, five plates each, best time. Each shoots with their own gun; you use the one from the bench.
- **They talk all the way through:** a dare before, teasing on a miss (yours and theirs), a grudging word for a good shot, a last line that depends on who won.
  Friends teasing friends: warm, short, never cruel, and never about the dead or a wound. Captions, as everywhere in the camp.
- **It remembers a little:** who won last time and by how much, so the next dare picks up from there. Others by the fire may call something over.
- **No stakes at all:** no ammunition spent, no entry price, no loot, no wound, no campaign time, no score table. Win or lose, their morale rises the same.
- "Again?" is one key. A second round the same evening is just for fun and adds no more morale.
- Tone of the lines, as examples for Vincent to change: "Loser carries the water." "The plate is the one that rings." "I let you have that one." "You did not."

## The cards

S, M and L are sizes, not dates. Each stage is worth having without the next.

### Stage 1: talk on the map, visit less

| Card | What | Done when | After | Size |
| --- | --- | --- | --- | --- |
| CM1 One store of talks | One data file both pages read: who, when it is true, lines, answers, what an answer does. What was said is kept in the campaign save. Old saves open unchanged | A test proves each talk can happen, and that none claims something untrue | go | M |
| CM2 Talk on the map | "!" on the band card and in the band panel; the town talk screen, ported for fighters, with their own face. Keyboard, every window size. The band card becomes one line in the simpler campaign menu ([CAMPAIGN-SCREENS.md](CAMPAIGN-SCREENS.md), P2), so there the "!" stands on "Rebel band" | From "!" to the first line in one click, without loading | CM1 | M |
| CM3 The first thirty talks | Ten causes, three talks each, in the band's voice. Captions only. New names and words go to Vincent first | Vincent has read them | CM1 | M |
| CM4 Visit for a reason | The button leaves the raid report; the reasons above; one line on the card says why | Ten simulated wars: a reason every two to three days, never two days running | CM2 | S |

**Gate 1:** Vincent plays three campaign days. Does he click the "!" without being told, and does he miss the walk after each raid?

### Stage 2: the camp as a workshop

| Card | What | Done when | After | Size |
| --- | --- | --- | --- | --- |
| CM5 The bench in the yard | The range's bench in all five camps, near the fire, with your gun on it and a lamp. The rack stays for the loadout | F opens the workbench in each camp, Back returns without loading | Gate 1 | M |
| CM6 The lane | Plates and a firing spot per camp, range rules for ammunition; gun in hand only there. Safe for people, and the fire's songs go on | In each camp: tune, shoot, back to the bench in under 5 seconds. Opening the camp stays within a second of today (8.4 s on Rocinante, 23 Dec) | CM5 | L |
| CM7 The station, first two simulations | Laptop and headset; "Clear the hall" and "Hold the room"; there and back to the same spot. First measure: load the range map, or build the hall with the camp | Under 5 s each way on Rocinante, and no trace in save, stash or kit | CM5 | L |
| CM8 The other simulations | The rest of the table, opened from a record of what you met, kept in the campaign save; allies and class abilities in the hall | Each opens at its moment and can be won and lost | CM7 | L |

**Gate 2:** Vincent tunes a gun, shoots it and plays two simulations in one visit, and wants to come back.

### Stage 3: morale

| Card | What | Done when | After | Size |
| --- | --- | --- | --- | --- |
| CM9 Fighters earn levels | A fighter who comes along earns level experience too: a third of yours, as a first number. Worth doing by itself | After a raid the report names who rose. Whole simulated wars show how much easier it gets | go | M |
| CM10 Morale | The table above, in the save, as one word in the band panel, the kit screen and the raid report. Every change says why | 400 simulated wars: never visiting the camp costs at most one day. No spiral: a band at low recovers within four quiet days | CM1, CM9 | L |
| CM11 The contest | As decided above: challenge a fighter at the lane, banter from dare to last line; they shoot better at a higher level. Lines for each moment, enough that three contests in a row repeat nothing | One minute, in all five camps; nothing changes in save, stash or kit but morale and the last result. Vincent has read the lines | CM6, CM10 | M |
| CM12 Numbers and handbook | Raid odds with low, steady and high bands; handbook entry, captions, controls page; full suite | Odds differ enough to feel, and no raid needs high morale | CM8, CM11 | M |

**Gate 3:** one whole war by hand. Does a name on the beam change how the next days feel?

## What stays, what goes

- **Stays:** the five camps, dusk, songs, beam, beds, map table, and M to leave. The Firing Range in the main menu, with Kaiser Cat, for people without a campaign.
- **Goes:** "Walk the camp" in the raid report.
- **Not in this plan:** voices, romance, feeding or washing anybody, camp building and upgrades, a second visitor (co-op leaves the camp out).

## Risks

| Risk | Answer |
| --- | --- |
| Talks repeat and turn into chores | Few at a time, they expire, and each is said once a war. CM3 is writing work, so it has its own card |
| Good bands snowball and bad ones sink | Small steps, high fades, low heals by itself; CM10 measures it before it ships |
| The camp gets heavy to load | CM6 and CM7 each have a limit, measured on Rocinante |
| The headset breaks the spell | It is the enemy's machine, with a plain look: the same hall, no neon, no score screen |

On a go, CM1 and CM2 come first: they fix the loop by themselves. CM9 can run beside them.
