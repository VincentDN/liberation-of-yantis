# Test report, runner 5: allies, breaching, engineers, ambushes and defence

- Game: Liberation of Yantis beta, version 0.3.0, commit `a13e598`
- When and where: 23 December 2026, in the installed Chrome on ROCI, one visible muted window with its own profile
- No game code was changed, and Vincent's own campaign save was not touched

## In short

Nothing crashed, and the game logged no errors of its own. Orders, launchers, charges, drones, jamming, mines, reviving and the defences all work. I found four real faults and six small ones. The most useful one to fix is the first: it very likely explains 10 of the 11 failed breaches, and it also stops sappers from lifting mines.

| # | What | How bad |
|---|---|---|
| 1 | An ally stops just short of his job and never starts it | High |
| 2 | Your own win screen is shown on the red death view | Medium |
| 3 | An infiltrator lets you wait up to 9 seconds for smoke while he works on a radio | Medium |
| 4 | A breacher can hurt himself with his own charge | Medium |
| 5 | A breacher treats a tree trunk as a wall | Low |
| 6 | Very rarely a breach goes off and hurts nobody | Low |
| 7 | An engineer without room to build says nothing | Low |
| 8 | Close to an ally, the order menu says "Everyone" | Low |
| 9 | Camp defence offers "Prepare an ambush", and text shows through the panel's title | Low |
| 10 | Overlapping names, and "by the trucks" with no trucks | Cosmetic |

## The faults

### 1. An ally stops just short of his job and never starts it (high)

**What happens.** You send an ally to breach a wall or lift a mine. He walks there, stops about 1.5 m away and stands still. After 20 seconds he gives up without a word, and may later try again with the same result.

**How often.** 10 of 141 breaches. In the Vineyard village, a sapper sent to one of your own mines failed in all 5 scripted runs from the same start, and once more when I watched it live.

**How to repeat.** Vineyard village, sapper with you, your own mine at (-50.8, -71.2). Order him to move to it. He stops at (-50.5, -68.9) and the mine is still there 30 seconds later.

**Cause.** Allies walk along a grid of points. They count as arrived 0.8 m before the last point (`07-bots.js:398`), and that point can itself be 0.9 m from the spot where the work is done. The work only starts within 1.3 m (`efcAwWork` in `98o-efc-loya-ally-works.js`). I measured this for the mine. The breach uses the same code, and there he also stood 1.3 to 2.1 m short in most cases.

![The sapper after 25 seconds, with your mine still lying in front of him](sapper-beside-the-mine.jpg)

### 2. Your own win screen is shown on the red death view (medium)

**What happens.** You hold the camp or walk out alive, and behind "Oros Camp held" or "Extracted" the world is red, grey and tilted, as if you had just been killed.

**How often.** Both raids I won.

**How to repeat.** Win any raid and look behind the result panel.

**Cause.** Leaving the map marks your character as not alive (`10-efc-raid.js:147`), and the screen effect reads that as dead (`09-game.js:809` and `811`).

![The win screen on the red view](win-on-red.jpg)

### 3. An infiltrator lets you wait for smoke while he works on a radio (medium)

**What happens.** You are badly hurt and under fire. The infiltrator should throw smoke at once. If he has already gone off to sabotage the radio, he finishes that first, for more than 6 seconds.

**How often.** In the first four runs smoke always came and always blocked the enemy's view, but it took 9.3 seconds in three of them and 1.9 seconds in the other. The automatic test stops looking after 9 seconds, so this is very likely why it failed once.

**How to repeat.** Claudov map, infiltrator, a fight near the Occupier's radio, your health at 20.

**Cause.** The smoke is refused while he has any other task (`efcAcSmokeTick` in `98e-efc-loya-ally-classes.js`).

![Waiting for smoke at 20 health](waiting-for-smoke.jpg)

### 4. A breacher can hurt himself with his own charge (medium)

**What happens.** The charge goes off while he is still too close. He was left with 28 to 73 health out of 100.

**How often.** 7 of 75 breaches while he was following you, and none of 66 while he was told to hold. You were never hurt.

**How to repeat.** Oros crossroads, breacher on Follow, an enemy behind a thin wall. Repeat about ten times. I have numbers for this one but no picture: the one time I watched it live, he got clear.

**Cause.** The breach never checks that he himself has got clear.

### 5. A breacher treats a tree trunk as a wall (low)

**What happens.** With an enemy behind a tree, he walks up to the trunk to breach it. In the case below he also stopped short and stood there.

**How to repeat.** Oros crossroads, breacher at (41.5, 56.5), enemy at (41.5, 60.2).

![The breacher at the tree](breacher-at-a-tree.jpg)

### 6. Very rarely a breach goes off and hurts nobody (low)

**What happens.** The charge explodes, but the man behind the wall keeps 100 health.

**How often.** 1 of 141. This looks the same as the breach that once failed in the automatic test.

**How to repeat.** Oros crossroads, wall between (60.5, -59.5) and (60.5, -63.8). There is no clear line from the point of the blast to the man, so the blast counts as blocked. I could not get it on screen.

### 7. An engineer without room to build says nothing (low)

**What happens.** You order Hold, the menu says "Digs in", he crouches and nothing is built. Refusing is right, for example in a doorway, but nothing tells you why.

**How often.** I checked several hundred open spots on each of four maps. There was no room for a wall at 1 in 3 on the Outskirts, and at about 1 in 8 at Oros crossroads, on the Claudov map and in the Vineyard village.

**How to repeat.** Outskirts map, engineer at (33.5, 24.5) in the warehouse, looking north, order Hold.

![The engineer after 20 seconds](engineer-does-nothing.jpg)

### 8. Close to an ally, the order menu says "Everyone" (low)

**What happens.** At 1.5 m, aiming at an ally's head or feet gives the order to the whole group. Only the chest and belly pick that one person. From 2.5 m only the feet miss.

![Ivana is right in front, the menu says Everyone](order-says-everyone.jpg)

### 9. The camp defence panel (low)

The second button says "Prepare an ambush (2 h)", but it digs you in at your own camp. Marezha's version, "Prepare the defence", would fit better. When you scroll down, the text also shows through behind the title "Raiding party".

![The camp defence panel](camp-defence-panel.jpg)

### 10. Cosmetic

- The names of allies who stand together are drawn over each other.
- At the start of a prepared convoy ambush an ally can shout "There, by the trucks!" about half a minute or more before any truck arrives.

## One question for Vincent

Allies stop shooting 20 seconds after a fight goes quiet, also in a prepared ambush that has already started. I held an enemy who did not shoot in plain view, 25 m in front of them. Three of the four stood up from behind their sandbags, looked at him for most of 18 seconds and did not fire. They fired as soon as the fight counted as running again. Is that what you want in an ambush?

## What I covered

**Played live, starting from the island map**

| Raid | Result |
|---|---|
| Counterattack on Marezha, by day | Two waves beaten, lost in the third while I was not at the controls, island report correct |
| Oros Camp, prepared, by day | Held, all three waves, 24 men |
| Hunting party, prepared ambush, by night | Won and walked out |
| Armoured column, prepared ambush, by day | Both armoured vehicles destroyed; I stopped there |
| Hilltop, by night | Two waves beaten, lost in the last seconds |

In the last four my health was topped up by a test aid, so they say nothing about difficulty.

**Tried in those raids:** all five orders with the keys, some with the mouse, and orders to one person; building and lifting; reviving by hand and by a surgeon; a second fall being final; taking a fallen ally's gun home; the warning when you leave people behind; taking and firing the RPG.

**Checked with the project's own test scenes, run in this Chrome**

| What | How much | Result |
|---|---|---|
| Allied breach, one map, six different starts | 141 | 130 good, see faults 1, 4, 5 and 6 |
| Allied smoke, one map | 4 | All came, three late, see fault 3. Later runs gave no answer, because my set-up hid the enemy |
| Grenade launcher, rockets, guided missile, scouting | 15 | Good |
| Charges on vehicles and on the radio, road charge, drones, swarm, jamming | 18 | Good |
| Engineer, fortifier, sapper and master sapper, four maps | 24 | Good, except fault 1 in the village and no room to build at the spot used on the Outskirts (fault 7) |
| Medic, surgeon, covering fire, machine gun, steady aim | 9 | Good |
| Class gear, class bonuses, supply cache, downed and lost allies | 9 | Good |
| The Occupier's marked minefields, seven maps | 7 | Good. The forest road and the Outskirts had none |
| Your own land mines against soldiers and vehicles | 2 | Good |
| Minefields shown on the island map before a raid | 22 places | Good |
| Prepared ambush: Elatos ridge, Claudov, the Orion patrol | 3 | Good |
| Prepared defence of a town, five maps, and unprepared, four maps | 9 | Good |

## What I did not reach

- An ordinary convoy ambush that was not prepared, and the road charge at its start.
- Looting the weapons truck after the column was beaten.
- Smoke and breaching in a normal raid without a set-up scene. Smoke was tried on one map and breaching on one map.
- Drones, jamming and the radio charge were checked in test scenes only, not seen in a played raid.
- Losing the camp, and what the island does after that.
- Every one of the many classes. I used about twenty of them.
