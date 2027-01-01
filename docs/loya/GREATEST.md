# The road to the greatest insurgency game

22 December 2026 · asked by Vincent De Nil: "Lay out a full new roadmap that takes this game to becoming the greatest insurgency
warfare simulator meets extraction shooter to ever release." This file is the vision and the order. Day-to-day cards, bugs and owner
fixes stay in [ROADMAP.md](ROADMAP.md); what Yantis is and why it hurts stays in [YANTIS.md](YANTIS.md).
What Claude works through on his own since 30 December is in [CLAUDE-ROADMAP.md](CLAUDE-ROADMAP.md) (U cards).

## The game in five lines

You are at home, and someone has taken it. You go out with a few friends and a bad rifle, and you come back with a better one, or
you come back without a friend. The rifle arms the next fighter. The fighter frees the next village. The village sings its song
again, and one voice is missing from it.

## Five pillars

Every card must serve one of these. If it serves none, it waits.

1. **Home is worth it.** Bread, green cloth, names, the song. The camp is gentle so that the fighting is terrible.
2. **Every raid changes the war, and the war changes every raid.** No raid is filler: guns, losses and ground all carry over.
3. **Every fighter matters.** People with names, faces and a place by the fire, never a squad size.
4. **You win as an insurgent.** Outgunned and outnumbered, you win by ambush, darkness, weather, stolen guns and leaving in time.
5. **The occupier answers.** He reinforces, hunts, counter-attacks and brings armour. When he is beaten he breaks and runs.

## What was broken on the morning of 22 December

Found by reading the code on `beta` bf2f176, not by playing. W1 to W5 and W28 were built the same day to fix all of it (`beta` e8177b9).
Their own tests pass; nobody has played it through yet.

- **Leaving counts as winning.** Any extraction is reported as a won operation (`toPartisan` in `island/loya/bridge.js`). You can walk
  in, walk out and free a place, and that includes Yantov, which ends the campaign.
- **Stolen guns do not arm the band.** Operation loot goes to your own stash and never to the campaign stash that promotions spend.
- **Garrisons are only a number on the map.** Their size never reaches the raid, and the soldiers you kill never leave the garrison.
- **The island's weather never reaches the raid**, and a fighter's class only decides the gun they carry.

## The order

Six phases. A phase is finished when its gate is true in play, not when its cards are merged. Later cards may start early when
their files are free, but nothing takes people or time from an open gate before it.

| Phase | What it does | Gate |
|---|---|---|
| 1. The raid decides the war | Victories, guns and losses carry between raid and island | A campaign is won from start to end with nothing given for free, and a gun stolen in a raid promotes a fighter |
| 2. Fight like an insurgent | Mines, prepared ambushes, stolen cargo, their radio | A planned ambush beats a force that beats you head on |
| 3. The people | Lasting loss, the camp, the towns | A player tells you about a fighter they lost, by name |
| 4. The occupier answers | He grows heavier where you grow stronger, and comes for your home | Holding ground is harder than taking it, and losing it hurts without ending the game |
| 5. The battle for Yantov | The whole island comes to the capital | The last fight uses everything you built, and the ending earns its silence |
| 6. Release | First hour, smoothness, real players | A stranger plays the first hour without help and wants the second |

Smooth frames (S50, S77) run through all six phases.

## Cards

**Port** = Claudov or Partisan already has it. **Wiring** = both ends exist and are not connected. **New** = a new system, which
needs Vincent's yes before anyone starts.

### Phase 1: the raid decides the war (all built 22 Dec; the gate holds for an automatic player, not yet for a person)

| Card | What changes for the player | Kind |
|---|---|---|
| W1 | **Done, beta e8177b9 (22 Dec).** A place is freed only when its objective is done. Leaving early is a raid: you keep loot and experience, the place stays occupied | Wiring |
| W2 | **Done, beta e8177b9 (22 Dec).** Guns and kit you carry out go into the band's stash and pay for promotions. Each gun counts once. Not covered: Quick raid loot, and binoculars. Helmets come from the supply convoy (W11) | Wiring |
| W3 | **Done, beta e8177b9 (22 Dec).** A strong garrison is a harder raid, and every soldier you kill is gone from it next time. Garrison size scales the enemy count from 0.6 to 1.6 | Wiring |
| W4 | **Done, beta 9fc12bc (22 Dec).** Your medic revives, your machine gunner pins them down, your marksman holds the long view. The founders are only a marksman and a machine gunner, so healing and smoke arrive with promotions, which need W2 | Port |
| W5 | **Done, beta 32200e3 (22 Dec).** Fog and rain on the island are fog and rain in the raid, and hide you. Every map works in fog and rain and Quick raids can choose it; W3 now sends the island's weather. Look, numbers and rain loudness not confirmed by Vincent | Port |
| W6 | **Done, beta bb71323 (22 Dec).** Enemy squads get pinned, fall back when they are losing, and break. They break when 40 % or less of the men in that fight still stand, and fight on from the next post (50 % on Easy, 34 % on Gamer Dad, never on Skynet; these three not confirmed by Vincent) | Port |
| W7 | **Done, beta 97d2dc8 (22 Dec).** Destroy the radio set on a raid map and headquarters sends no more squads, mortars or drones for the whole raid. Shoot it, blow it up, or hold F to do it silently. Lykos pass has no set | Port |
| W8 | **Measured twice, 22 Dec: [CAMPAIGN-SOAK-2026-12-22.md](CAMPAIGN-SOAK-2026-12-22.md).** On the new rules none of 2,400 simulated campaigns locked up. Town by town, at 70 % raid survival, a win takes 16 raids and 11 days, with the first promotion on day 3. Straight to Yantov still wins on day 2 (see W22 and W30) | Port, report only |
| W28 | **Done, beta e8177b9 (22 Dec).** A lost raid wounds only those who went in, so a bad day no longer locks the campaign for good (from W8) | Wiring |
| W29 | **Done, on beta (22 Dec).** "Scatter into the hills": when hunters catch a band with nobody fit, the wounded get away, a third of each kind of item stays behind and the hunters go home for 24 hours. The coordinator's pick, to fix a stuck campaign; rule and numbers not confirmed by Vincent | New rule |
| W30 | **Done, beta e0126ae (22 Dec).** Places with more than 45 men field more enemies, up to half as many again at Fort Orion, never more than 24 at once. Yantov itself is settled by W22. Numbers not confirmed by Vincent | Tuning |
| W32 | **Done 22 Dec.** An automatic player won a whole campaign from a new save: day 15, about 25 raids, no page errors, the first stolen-gun promotions on day 2. It took almost no damage, so the flow is proven and the difficulty is not. Tools: tools/dev/loya/play-campaign.mjs, play-worst.mjs | Test and fix |
| W37 | **Done, beta 20b2ffb (22 Dec), not yet played by a person.** The island counts a garrison as the raid meets it (Yantov 32, Ghoravi 40, Marezha 24, Myrtia 16), losses count one for one, nothing grows above its start, and the panel says who goes in. Numbers not confirmed by Vincent | Wiring |
| W38 | **Done, beta 853c979 (22 Dec), not yet played by a person.** The first raid stays small: until the campaign has won one, headquarters sends a single squad. At the lowest response level it sends two at most, and mortars wait at least a minute. Numbers not confirmed by Vincent | Tuning |
| W42 | **Done, beta 16e97c5 (22 Dec), not yet played by a person.** A post counts as silent once per raid, and at response 1 mortars, elites and drones each wait 60 seconds after the step before. Responses 2 and 3 have no wait. Numbers not confirmed by Vincent | Fix |
| W39 | **Done, beta 681e4382 (22 Dec), not yet played by a person.** One counter-attack at a time, with at least three days between them, and smaller early convoys. All 400 simulated campaigns are won. Town by town at 70 % raid survival a win now takes 19 raids and 10 days, which may be too short. The armoured column stays very hard with one ally. Numbers not confirmed by Vincent | Tuning |
| W40 | **Done, beta 9f9d59b (22 Dec), not yet played by a person.** One press of F gives one action, and only that one shows its prompt. Settings has a Handbook tab. Every new system adds an entry to EFC_HANDBOOK (88d), and a new action on F registers with efcUseAdd. Not confirmed by Vincent: the order of the F actions and the wording | Check and text |
| W41 | **Done, beta b6ef983 and 742fd6d (22 Dec).** Nine campaigns saved under the rules of 8, 16 and 21 Dec open and can reach the ending. The automatic player won a second whole campaign: day 15, 27 raids, 26 won, 9 dead, no page errors. It took an eighth of the damage, so the difficulty is still not proven (W45) | Test and fix |
| W33 | **Done, beta de22a7d (22 Dec).** After a raid the island shows a card with what it changed: whose the place is, garrison losses, what was taken, who is wounded, and the occupier's next move. Wording not confirmed by Vincent. New occupier behaviour needs a line in `nextMoves` in island/loya/raid-report.js | Wiring |

### Phase 2: fight like an insurgent (built 22 Dec except W13; gate not yet checked)

| Card | What changes for the player | Kind | Starts after |
|---|---|---|---|
| W9 | **Done, beta ca05127 (22 Dec).** Lay your own mines on a road or doorway, then wait (Partisan's mines, built like the Molotov). Hold X to lay one; a mine under the lead truck stops the column. Not confirmed by Vincent: the key, the 2.2 s, the blast hurting you, three mines in the convoy crate, none in the free Quick raid kit | Port | nothing |
| W10 | **Done, beta 2ea59c6 (22 Dec), not yet played by a person.** "Prepare an ambush" on the island means something in the raid: your people start in position, with sandbags and mines laid. Hunters set out after 30 seconds and walk onto the mines. In the Old Town and Suburbs only you get a wall | Wiring | W3, W9 |
| W11 | **Done, beta f4cb572 (22 Dec).** A convoy carries what the island said it carries. Stop the truck, take the crates, arm the band. After a won ambush the band also brings what is left in the crates you opened; burn the truck and half of the rest is lost. Not confirmed by Vincent: both rules and eight new carry-only items | Wiring | W2 |
| W12 | **Done, beta f4cb572 (22 Dec).** A radio message you decode in a raid becomes news on the island: a convoy's road, a hunting party's position. Up to two true calls a raid; get out alive and that party stays named on the map for a day. Cutting their radio ends the calls. Numbers not confirmed by Vincent | Wiring | W3 |
| W13 | **Done, beta eae09bc (22 Dec), not yet played by a person.** The enemy guns you steal most become your band's standard gun, no longer scarce (Antistasi's best idea). Eight of one kind make it standard; the free loadout and your allies then carry it. A player who skips convoys gets one in only about 1 campaign in 8. Vincent said yes to the system on 22 Dec; the numbers are not confirmed | New | W2 |
| W34 | **Done, beta bcada13 (22 Dec).** Rain hides your steps: enemies hear them at 0.6 of the usual distance, unless you are both under a roof. Thunder rolls now and then. Numbers and loudness not confirmed by Vincent | Wiring | W5 |
| W35 | **Done, beta cd930a3 (22 Dec), not yet played by a person.** Your allies scout ahead, mark enemies and fire rockets, if their class can. Rockets go to armed vehicles first and never at cargo trucks. Not confirmed by Vincent: no rocket limit beyond the cooldowns, and marks that show through walls for up to a minute | Port | W4 |

### Phase 3: the people

| Card | What changes for the player | Kind | Starts after |
|---|---|---|---|
| W14 | **Done, beta 806fb76 (22 Dec), not yet played by a person.** **Names on the beam.** A fighter can die. The camp carves the name, the song loses a voice, their gun can come home. Vincent said yes on 22 Dec | New | W2 |
| W15 | **Done, beta 052a43e (22 Dec), not yet played by a person.** **The towns choose.** Each town has a mood. Protect it and it hides you, feeds you, sends volunteers and in the end rises. Bring reprisals on it and it shuts its doors. A neutral village that is ready frees itself; Yantov never rises by itself. Rules in island/loya/moods.js. Vincent said yes on 22 Dec; numbers and wording are not confirmed | New | W14 |
| W16 | **Built, beta 6407daa (22 Dec), waits for Vincent's look.** **The camp by the fire.** A place you walk through between raids: the band, the wounded, the guitar, the beam. The rack shows the stolen guns, a named green cloth hangs for each freed place, and the guard says how near the occupier is. It follows the band when it moves (beta 860eb99): a beach near Marezha and Myrtia, a shepherd's cottage near Lithia and Vrisi, a walled farm near Yantov, Velekha and Khorava, the fort's compound at Ghoravi. Which place gets which camp is not confirmed by Vincent. Vincent said yes on 22 Dec | New | W14 |
| W17 | **Done, beta 5b029af (22 Dec).** Volunteers come from every place you freed, towns and the fort included, two a week, and the game says which place. Not confirmed by Vincent: the same two a week for towns; Lithia and Vrisi, free from the start, also send them | Port | W1 |

**Rules of W14, built** (Claude's, not confirmed by Vincent). Added while building: the Lead rebel never dies, a second fall in one raid is final,
and the last fighter is never lost. Softened the same day (beta e537d2c): a lost raid with nobody standing takes one fighter, the first who went
down, not the whole team (`EFC_LOSS.wipe`: 1, or 99 for the hard version). In simulation at 70 % raid survival a town by town player
loses about 4 in a campaign, one who also hits every convoy about 11:

1. An ally who goes down can still be saved: reach them and hold to pick them up, or a surgeon does it. Saved means home wounded.
   Left behind means dead.
2. When you go down for good and an ally still stands, they carry you home wounded, as now. If nobody stands, the first
   who went down dies.
3. No deaths in auto-resolve, Quick raids, "Scatter into the hills" or older results. The player must have seen why.
4. Bring their gun out and it is kept. Otherwise it is lost.
5. The raid report and the field log say who died, where and how. The hideout's beam carries the name, home and day (YANTIS.md hook 13),
   and the song loses their voice (hook 14, built). The tone is quiet, with no score.
6. The campaign can never get stuck: with too few fighters left, freed places still send volunteers.
7. Volunteers who fall at Yantov (W23) get their name on the beam too.
8. Measured with campaign-sim.mjs: a careful player loses a few fighters in a campaign, not a dozen.

**Rules of W15, as proposed** (Claude's, not confirmed by Vincent; keep the numbers easy to change):

1. Every village and town has a mood the player reads in words, never a score: shut, afraid, watching, with you, ready to rise.
2. It warms when you free the place, hold its defence, trade fairly, or bring a fighter from there home alive.
3. It cools when you raid nearby and leave the place to be punished, when you lose its defence, or when its fighters die and nobody
   comes back to say so. Coming back with the news is how you mend it.
4. With you: it warns you of columns and hunters nearby, gives a better trade, and sends one volunteer more. Shut: no trade and no
   volunteers, but you may always rest there, so the campaign can never get stuck.
5. Ready to rise: attack an occupied place in that mood and some of its people fight beside you, as W23 does for Yantov.
6. The occupier punishes openly: the raid report and the field log say what he did, where and why. No civilians are shown being hurt.
7. The raid shows the mood in small things only: open or shut shutters, green cloth, a light in a window (YANTIS.md).
8. Measured with campaign-sim.mjs: a careful player ends with most places warm, a careless one with some shut, and nobody locks up.

### Proposed rules for the four systems Vincent approved on 22 Dec

Claude's, not confirmed by Vincent; keep the numbers easy to change. His order: the walkable camp first.

**W16, the camp by the fire**

1. It is the place W19 already defends: the log lodge on Elatos ridge, or the free town the band has moved to. One camp, not a second.
   Port the hideout's beam, radio and bread; do not build new ones.
2. You arrive there after an operation and can leave for the island map at once with one key. It is never a toll before the next raid.
3. Everyone in it is real: the fighters of this save, by name and home. The wounded lie down, the fit clean guns, eat or sit by the fire.
4. An empty place stays empty: the seat of a fighter who died is not filled for a while.
5. What you did shows: stolen guns on the rack, a freed place's green cloth, fewer people after a bad week.
6. You can speak to people for one or two lines each. They speak of the last raid, of home, of who is missing. No quest marks.
   (Vincent, 1 Jan 2027: fighters with something to say do get a "!". Planned, not built: [CAMP.md](CAMP.md).)
7. The camp is acoustic and quiet: guitar, fire, wind. No menus open by themselves, no score, no tasks.
8. It loads as fast as a raid map or faster, and costs the raid nothing.

**W13, the band's standard gun**

1. Count each kind of gun the band has brought home. At eight of one kind (ten proved out of reach in simulation), that kind becomes standard issue.
2. Standard means the kind is no longer spent: promotions that need it are free of it, and every fighter may carry it.
3. It never reaches heavy things: rockets, night vision and armour stay scarce, so convoys keep their worth.
4. The player sees the count grow ("6 of 10") and gets one moment when it is reached: the band lifts the gun, said in the field log.
5. Guns already spent on promotions still count. Older saves start from what they hold.
6. Attachments are not standard; a good sight stays a find.
7. Measured with campaign-sim.mjs: the first standard gun near the middle of a campaign, not in the first days.

**W31, the occupier looks for the camp**

1. He searches faster when you give him cause: high heat, many raids from the same side of the island, or a shut town that talks (W15).
2. The player always gets warning first: a patrol near the camp, a warm town's word, a decoded call (W12). Never an attack from nothing.
3. Then there is a choice: move the camp in time, prepare, or lead him away with a raid elsewhere.
4. The attack is W19's defence as it is, fought in person. If the band is away, those at camp hold it and the player may hurry back.
5. At most once in several campaign days, and never while everyone is wounded.
6. Its next move is announced through `nextMoves` in island/loya/raid-report.js.

**W21, unarmed into town**

1. You go alone, in plain clothes, with no rifle; a pistol is a risk you choose. It is open only for occupied towns, by day.
2. You can see it all: posts, the radio set, armour, the way in. What you saw is marked on that town's next raid for a few days.
3. You are recognised by what you do: running, staring at a post from close by, a drawn gun, a place you should not be, or a face
   he knows after many raids. It builds slowly and is shown by the soldiers themselves, a turned head and a question, before any bar.
4. A town that is with you covers for you; a shut one does not (W15).
5. Recognised means run or fight with what you have. Reach the edge of town and you are out, but the garrison is alert for a while.
6. Going down here follows W14, so it is a real risk and never forced on the player.
7. No killing of civilians, by anyone. If townspeople are shown, nothing can hurt them.
8. Port first: night, weather and the quiet-approach rules in 40-efc-wardens.js already decide who notices you.

### Phase 4: the occupier answers

| Card | What changes for the player | Kind | Starts after |
|---|---|---|---|
| W18 | **Done, beta 2ea59c6 (22 Dec), not yet played by a person.** His response level on the island sets how good the enemy is: slow and careless at first, elite posts, machine gunners and quicker answers late. It adds no men; the garrison does that (W3, W30) | Wiring | W3, W7 |
| W19 | **Done, beta 3555f97 (22 Dec).** Hunters who catch you at your camp start a fight to hold it: three waves round the fire on Elatos ridge. Fall, and you lose half the stash and troops and the band moves. Not confirmed by Vincent: the place, the number of men, no vehicle in the last wave | Port | town defence |
| W31 | **Done, beta fcb04dc (22 Dec), not yet played by a person.** The occupier gathers clues about the camp, faster after noisy fights nearby, and you are warned twice before he knows. Then a column comes: hold the camp, beat it on the way, move the camp, lead it away, or delay it. In simulation it comes once or twice a campaign.  Vincent said yes on 22 Dec; the numbers are not confirmed | New rule | W15, W19 |
| W43 | **Done, beta 1ef5042 (22 Dec), not yet played by a person.** A town that is with you slows the occupier's search for the camp and warns you by name; a shut one speeds it up. In simulation a good player who frees towns quickly often sees no hunt, longer campaigns see one to three. Numbers not confirmed by Vincent | Wiring | W15, W31 |
| W20 | **Done, beta f9e83bc (22 Dec), not yet played by a person.** Late in the war an APC or halftrack stands in the streets of Oros crossroads, the Suburbs and the Outskirts, and at the highest response level one patrols. Avoid it, hide in smoke, burn it with three Molotovs, or fetch the RPG from a marked crate. Numbers not confirmed by Vincent | Wiring | W18 |
| W36 | **Done, beta 4943b66 (22 Dec), not yet played by a person.** Smoke and Molotovs work on every armoured vehicle, the convoy's and the town defence's too, as they do in W20. Three Molotovs burn one out; you carry two at most | Wiring | W20 |
| W21 | **Done, beta ded1155 (22 Dec), every town with W44, not yet played by a person.** You walk into an occupied town without a rifle, see everything, and must not be recognised. Vincent said yes on 22 Dec; numbers are not confirmed | New | W15 |
| W44 | **Done, beta 95f478f (22 Dec), not yet played by a person.** Every place the occupier holds can be scouted unarmed, Yantov one district at a time, among eight kinds of townspeople. Since beta 347506a the townswomen have heads and builds of their own, which wait for Vincent's look. Limits: the townsmen are still the militia body reshaped (**Done 23 Dec:** `d109013f` gave townsmen heads and clothes of their own), and the soldiers' new lines have no voices | Port of W21 | W21 |

### Phase 5: the battle for Yantov

| Card | What changes for the player | Kind | Starts after |
|---|---|---|---|
| W22 | **Done, beta 05acdcb (22 Dec), not yet played by a person. The coordinator's pick, not confirmed by Vincent; his card is still open.** While any other place is occupied, Yantov can only be raided for supplies. After that each won raid frees one district on its own map, and with the fourth of seven the occupier gives up the rest. The ending plays only when no other place is occupied. In simulation a win took 23 raids and 15 days, and 19 raids and 10 days since W39. Since beta 0ad9996 a freed district is held for a day before the next can be attacked. One constant, `CITY_RULE` in island/loya/yantov.js, switches to the other two choices | Vincent's choice | W1 |
| W23 | **Done, beta a750996 (22 Dec), not yet played by a person.** In an attack on Yantov every place you freed sends one fighter, up to five, beside your own allies, and the game says where each is from. Not confirmed by Vincent: Lithia and Vrisi send nobody, no extra enemies come for them, and nothing happens to one who falls | Wiring | W17, W22 |
| W24 | **Done, beta dfda0f9 (22 Dec), not yet played by a person.** The names of the dead come up to the anthem without its singer, then the last group shot, where the dead keep their places, empty. `island.html#end` shows it any time. When it plays stays with W22. Not confirmed by Vincent: the wording, the timings, the guns in the empty places | Wiring | W14, W22 |

### Phase 6: release

| Card | What changes for the player | Kind | Starts after |
|---|---|---|---|
| W25 | **Done, beta e43f98d (22 Dec), not yet played by a person.** A first hour that teaches by doing: first raid, first stolen gun, first promotion, first village. Open: a vest drops only about 12 % of the time, so the promotion can fall outside the first hour | Port (Operation Foothold) | gate 1 |
| W26 | Difficulty and pace set from W8's numbers and from people playing | Wiring | W8 |
| W27 | Play sessions with people who have never seen the game | People needed | gate 2 |
| N1 to N3 | Release under Vincent's own name, see ROADMAP.md | **Done on beta 22 Dec** (`eeb53ee`, `08fe4667`, `e83184ca`; promotion to `main` waits for Vincent) | |

### The queue (22 Dec, evening)

Vincent, 22 Dec: "burndown continues, launch runners as soon as one finishes". These extend, port or check what exists, so none needs a
new yes. Best first.

| Card | What changes for the player | Kind | Files it shares |
|---|---|---|---|
| W45 | **Done, beta b7fc82e (23 Dec), nothing in the game changed.** 771 raids by a stand-in who takes full damage: no crash. On the newest version he wins 88 of 192, 57 of 96 with four allies and 31 of 96 with one; night is no harder than day. He never won the Suburbs, Central Station, the Outskirts or the forest patrol (0 of 8 each), and the fuel convoy 1 of 12 times. He storms the post, so the rates compare raids and are not a person's odds. Report: [RAID-ODDS-2026-12-22.md](RAID-ODDS-2026-12-22.md) | Report | tools/dev/loya/play-odds.mjs |
| W46 | **Done, on beta (22 Dec), not yet played by a person.** You defend a town on the ground where you freed it: eleven maps have a square and ways in of their own (Marezha at the container yard, Fort Orion in its yard, each Yantov district at its market, station, glasshouse or square). Myrtia and Vrisi are defended round the well of their village (W47). Its vehicle's streets are W58 | Wiring | 98d (W58) |
| W47 | **Done, on beta (22 Dec), not yet played by a person.** Myrtia and Vrisi are fought in a village map of their own (`village`, 94h and 94h2), from Partisan's village raid. It is defended there once W46 adds its line in 98d | Port | 94h, 94h2, 94c, `MAP_OF` in island/loya/bridge.js |
| W48 | **Done, beta b2f1e0c (22 Dec), not yet played by a person.** Told to hold, cover or move, an engineer builds sandbag walls, a fortifier a bunker, and a sapper lays three mines, which they lift again when told to follow. The sapper can be reached only once W72 lands (**Done 22 Dec:** `b5c91d8`). When they do it is not confirmed by Vincent. The occupier lays no mines; that would be a new system | Port | 98o |
| W49 | **Done, beta 93eaefd (22 Dec), not yet played by a person.** Late-war armour also comes to Claudov, the Harbour, the Classical Centre and Central Station, where it only stands. A moving vehicle stops for an unarmed scout. Same rules as W20 | Wiring | 97l (W58) |
| W50 | The public slice is checked with everything of 22 Dec: played to extraction in each district, no campaign words or systems leaking in | **Done 22 Dec:** all eight maps play to extraction; paths no longer cut through thin walls; no campaign words in the changelog, tips or handbook | 90d |
| W51 | **Done, beta fde4ec1c (22 Dec), timed on Rocinante.** A map loads in about 11 s instead of 16, and the longest standstill of the loading page went from about 5.5 s to under 1 s: the programs that paint its textures are made once each, in the background (`PERF-S50.md`) | Performance | Engine material files, 89f |
| W52 | **On beta 91323b3 (22 Dec).** Memory no longer climbs: the game page stays near 2 GB raid after raid, where it grew by about 1.2 GB each time. Ten raids and two camp visits in one page level off too (numbers at the end of PERF-S50.md) | Test and fix | 89l, 90, island/loya/leave.js |
| W53 | **Done, beta 968cfa6 (22 Dec).** The Handbook, the controls page and the convoy loading tip match the evening's game: the Runner's real outfit, both convoy roads, the one-day hold in Yantov, three days between counter-attacks, and a new entry on Quick raids. Wording not confirmed by Vincent | Text | 88d |
| W54 | **Done, beta f7eedfa (22 Dec).** Warden cover, online downed, action stutter, the Runner and breaking squads no longer fail by chance; the fault was in the checks, not the game. Radio operator, the minefields' sapper and ally classes each failed once elsewhere and could not be made to fail again: see flaky-tests.md | Tests | Tests only |
| W55 | **Done, beta 8fd62ba (22 Dec), not yet played by a person.** When a column marches on a town, the map says when it arrives, when the place falls and how long the band needs, with a button that shows the place. No rule changed | Wiring | island/map/parties.js, campaign-world.js |
| W56 | **Done 22 Dec.** [A one-page sheet for the first play sessions](https://claude.ai/artifact/WCnVx27VhfHTQ6ABMrLdGu) (W27): what to ask, what to watch, and one message per player with the results in the project chat. A printable page is in the project files under liberation-of-yantis/play-sessions/ | Document | None |
| W57 | **Done, beta c94c7db (22 Dec), not yet played by a person.** Allies use Lob, Breach, Shaped charge, Improvised charge, Sabotage, FPV strike, Swarm and Jam, with Partisan's cooldowns, ranges and rounds. Breach sends the blast through a wall but the wall stays. Charges go on parked armed vehicles and the radio set, on trucks only when ordered. Not confirmed by Vincent | Port | 98p-ally-blasts |
| W58 | **Done, on beta (22 Dec), not yet played by a person.** The attack brings its MRAP (small columns: an APC) down a street of nine more maps, the village included, stops in sight of what you hold, and a rocket launcher lies there. Old Town and Central Station have no street it fits in: there the last wave is on foot. | Wiring | 98d, 84e |

**Second batch (22 Dec, 20:15 UTC).** W123 and W124 are given out. Where Claudov's engine already does part of a card, the
thread keeps that and ports only what is missing.

| Card | What changes for the player | Kind | Files it shares |
|---|---|---|---|
| W59 | **Done, beta d36926e (22 Dec), not yet played by a person.** Hunters who catch the band away from its camp come at you on the hilltop of Elatos ridge: 30 seconds to climb it, then three waves on foot, the last from every side. A prepared ambush stays an ambush. Not confirmed by Vincent: the same hilltop everywhere (**Updated 22 Dec:** W113 `4a7c3dd` added Simoun's high dune and Oros's chapel hill), 8 to 24 men | Port | 98q, 98d, island/loya/camp.js |
| W60 | **Done, beta e765d81 (22 Dec), not yet played by a person.** A supply raid is won only by getting out with the marked cache, which lies in a crate at the guarded post and drops where you go down. The band unpacks a helmet, a trauma kit, grenades and one more thing. Allies cannot carry it (W92 **Done 22 Dec:** `777df0b`) | Port | 91f, 91e, 91 |
| W61 | **Done, beta 99ca017 (22 Dec), not yet played by a person.** One man of the garrison, two from ten men, is the radio operator, with a tall antenna and an orange tag. When his post is attacked he needs four seconds on the handset to call a squad; kill him first and nobody comes. With no operator left, headquarters sends only mortars and drones. Not in the first campaign raid, defences, prepared ambushes or convoys. Numbers not confirmed by Vincent | Port | 96, 96d |
| W62 | **Done, beta 7bd95be (22 Dec), waits for Vincent's look.** The people on the island map wear the militia and Occupier bodies of the raids. Each fighter gets the body nearest to how you dressed them | Wiring | tools/dev/island/bake-soldiers.mjs, island/loya/soldier-parties.js |
| W63 | **Done, on beta (22 Dec), waits for a play.** Enemy squads advance in two halves: one runs to its next cover while the other stays and fires, then they swap (Partisan's bounding assault). Reinforcements, attack waves, men fetched by the Runner and guards who chase; guards who hold a post stay | Port | `40i-efc-warden-bound.js`, `test-loya-warden-bound.mjs` |
| W64 | **Done, beta 37fadf1 (22 Dec), not yet played by a person.** Your allies talk about this war in captions: the fallen, places freed, lost or held, their own homes, the gun you carry, rain, fog and night. 36 conversations, no voices | Text | 98o-war-lines, 98p, island/loya/war-talk.js |
| W65 | **Done, beta 80f073d (22 Dec), not yet played by a person.** 27 of Partisan's class passives work on the allies in a raid, not on the rebel you play. Partisan's sight bonuses make an ally spot enemies faster. Looting and repair are left out: allies do neither | Port | 98p-ally-passives |
| W66 | **Done, beta a492bef (22 Dec), not yet played by a person.** Every place that is not occupied trades, except the camp and a place with its doors shut. A player who trades wherever they can wins about a day sooner in simulation (13.6 to 12.5 days). Not confirmed by Vincent: the same stock everywhere | Wiring | village.js, village-services.js, moods.js |
| W67 | **Done, beta 0950899 (22 Dec), not yet played by a person.** Raids start at dawn (5:00 to 7:00), by day, at dusk (18:00 to 21:00) or by night, from the island's clock, and a Quick raid has the same four choices. Enemies see 0.8 as far at dawn and dusk. Numbers not confirmed by Vincent | Port | 96b, island/loya/bridge.js |
| W68 | **Done, beta 85b31ec (22 Dec), live and checked, not yet played by a person.** For 3.5 seconds after a clap of thunder, shots and steps carry half as far; the caption lasts as long as the cover. Rain leaves beads on the bodycam lens, never over the middle, and they dry under a roof. No lightning, on purpose. Numbers not confirmed by Vincent | Wiring | 96c, 62 |
| W69 | **Done, beta e3ff15e (22 Dec), not yet played by a person.** The Orion patrol is ambushed on the forest road, without a convoy. Six men, up to ten when you bring allies, walk the road in file and turn back at its end. They fight where you spring it, and walk on if they lose you. Numbers not confirmed by Vincent | Wiring | 94c, 91 |
| W70 | **Done, beta f1980b3 (22 Dec), not yet played by a person.** With the band in a freed place and the column at least two hours off, the island offers "Prepare the defence (2 h)". The raid then has sandbags towards the ways in and two rows of up to three mines, off the vehicle's road, on all 12 defence maps and at the camps. Not confirmed by Vincent: it costs only the two hours, once per attack | Wiring | 99i-dug-in, stances.js |
| W71 | **Done, beta beebfdd (22 Dec), not yet played by a person.** A camp that has moved is defended where it stands: the beach, the shepherd's cottage, the farm or the fort, with its own fire, cots and gun rack. A vehicle comes only at the farm and the fort, which lie on a road. Not confirmed by Vincent | Wiring | 98r-camp-sites |

**Third batch (22 Dec, 20:40 UTC).**

| Card | What changes for the player | Kind | Files it shares |
|---|---|---|---|
| W72 | **Done, beta b5c91d8 (22 Dec), not yet played by a person.** All 44 classes can be reached; 21 could not. The nine missing pieces come from raid loot, convoy loads and, for the hooded cloak, village trade. Weapons crates hold scopes and suppressors more often, and the band panel says where to look | Wiring | spoils.js, 24-efc-loot-tables, 97j, village.js |
| W73 | **Done, beta 70b9a38 (22 Dec), not yet played by a person.** The camp has the day's weather, with a tarpaulin over the fire in rain. Whoever was hurt in the last day has a bandage and a friend by the bed, and whoever just joined has a rucksack. Not confirmed by Vincent | Wiring | 98m3, island/loya/day.js |
| W74 | **Done, beta b57755c (22 Dec), not yet played by a person.** Eight people speak for their own place, one each: teacher, net mender, grandmother, baker, shepherd, carter, dyer and bell ringer. Each has a portrait of their own and six lines, chosen by what happened there. Roles, faces and lines not confirmed by Vincent | Text | island/loya/voices.js |
| W75 | **Done (22 Dec), measured headless only.** The island map was measured on the first morning, on days 9, 12 and 14 and after a hard war of 26 days and 55 raids (`tools/dev/island/map-perf.mjs`). Its own code costs 2.5 to 2.9 ms a frame at every point, saves take 2 to 3 ms, nothing grows in memory. The one cost that grew with the war is gone: parties that are destroyed or out of sight no longer have their bones worked out every frame (2.7 to 2.3 ms on day 26). What a frame costs the graphics card (about 800,000 triangles, 100 to 230 draw calls) is the same early and late and is not measured on a PC | Performance | island/map/map.js, render-budget.js |
| W76 | **Done, beta (22 Dec), not yet played by a person.** Each of the band's 44 classes carries the gun of its soldier card in a raid. The game has no AK-74: an AK-47 or vz. 58 stands in for it (the PKM has been in the game since 23 Dec, F24 `b3be6149`; `ak74m` is in `18-efc-partisan-rifles.js`, while `ak74` still uses `ak47`/`vz58a`). A standard gun replaces only its own kind, or an older rifle. Not confirmed by Vincent: the stand-ins, and which two models the submachine gun and shotgun classes share | Wiring | 98 `EFC_ALLY_KINDS`, 99c-standard |
| W77 | **Done, beta 82d6120 and 2b704e8 (22 Dec), live.** All 16 maps were pictured in 10 of the 12 mixes of time and weather (not dawn rain or dusk fog). On 15 maps the sun or moon in the sky photo stood 25 to 132 degrees away from the light; the turn now comes from one table. Also fixed: shade at dusk and dawn darker than at night, dark station platforms and ground under trees, photo sky through rain clouds, and water and sun shafts glowing at night. The lighter dusk and dawn was compared by picture on four maps. Looks not confirmed by Vincent | Test and fix | tools/dev/efc/loya-light-audit.mjs |
| W78 | **Done 22 Dec: [CAMPAIGN-SOAK-2026-12-22.md](CAMPAIGN-SOAK-2026-12-22.md), top section.** The evening's systems did not change the length. Town by town at 70 % survival a win takes 13.3 days (was 13.1), 20 raids and 4.8 deaths; with trading 12.6 days. No simulated player goes on supply raids, so W60 is not in it | Report | None |
| W79 | **Done, on beta (22 Dec), not yet played by a person.** The people of a town you defend stand in the square with you: nobody from a place that is afraid or shut, one if it is watching, three if it is with you, four at its best. The panel names them before you go; who dies there is remembered. The attack is no bigger for it. | Wiring | island/loya/allies.js, moods.js |
| W80 | **Done, beta 5ec0c34 (22 Dec), on for everyone; the look is Vincent's choice, faces showing.** Mila, Ivana, Lena and Sara have a woman's head and build in raids, at the camp, on the island map and in the last group shot. The women among the volunteers are W104 | Wiring | 93n |
| W81 | **Done, beta 4915941 (22 Dec), not yet played by a person.** The daily rumour in the field log comes from what is really going on: a column forming, the search for the camp, hunters out, a beaten convoy loading again, convoys on the road, a town's mood. Only a mood names its town | Text | island/loya/rumours.js |
| W82 | **Done, beta 6d98ce9 (22 Dec), not yet played by a person.** In a loud raid the captions of soldiers, allies and the radio covered each other at every window size; now they keep clear of each other and of the HUD. Settings has one switch and one text size (85 to 150 percent) for all captions. Not confirmed by Vincent | Test and fix | 50-efc-ui-barks, 50-efc-ui-radio, 98c |
| W83 | **Done, beta 36b371c (22 Dec), tried on the live beta site with a damaged save.** Every save is kept twice. When it cannot be read, the player is told before the map opens and carries on from the last good copy or starts anew. Not covered: a save that reads well but holds values that break the map later | Wiring | island/shared/campaign/store.js, island/map/travel.js |
| W84 | **Done 22 Dec: [AUTO-RESOLVE-2026-12-22.md](AUTO-RESOLVE-2026-12-22.md).** Settling is offered only once or twice a campaign, kills nobody and pays only AK-74s, because the fighters' kits on the island are never refilled and keep their first gun. The report proposes numbers; they wait for Vincent (below) | Report | None |
| W85 | **Done, on beta (22 Dec), not yet played by a person.** 94i counts the drawn leaves of every map into a grid, so a new map or tree needs no list; checked against the picture with `loya-leaf-truth.mjs`. Trees hide you on every map, and hide them from you. Today only on Elatos ridge and the forest road: elsewhere the enemy sees you through a tree crown that you cannot see through. One list per map of the crowns, the same rule, and the raid stays as fast | Wiring | `efcElCrownBlocks` in 94e3, one line per map with trees |
| W86 | **Done, beta 75051b6 (22 Dec), live and checked, not yet played by a person.** A raid names its extra goals: silence the radio, knock out the armour, bring everyone home. Each gives 40 XP and shows in the raid report under Extras. Not in the first raid, Quick raids, defences or scouting; a convoy has only the last one. Numbers not confirmed by Vincent | Port | 99h-extras, island/loya/raid-report.js |
| W87 | **Done, beta 4636f73 (22 Dec), not yet played by a person.** "Prepare an ambush" is offered against the Orion patrol, which walks onto your mines across the forest road | Wiring | stances.js, 99, 99g |
| W88 | **Done, beta 51cdbeb (22 Dec), nobody has listened to it yet.** The radio operator, the supply cache, engineers, medics, rockets and the patrol can be heard, with recordings we already had | Wiring | 97m-new-sounds |
| W89 | **Done, on beta (22 Dec).** The evening's new screens at every window size, by keyboard and with reduced motion. Fixed: the after-raid summary's list of the supply cache, the attack panel's choices, the cut edges of the villagers' pictures. Overlapping soldiers' calls are left to W82 | Test and fix | Styles only |
| W90 | **Done, beta 4331ba1 (22 Dec).** A save that opens but holds broken values is repaired part by part on loading; healthy and older saves load as before. Whoever adds a field to the campaign save adds its check in save-check.js | Wiring | island/shared/campaign/save-check.js |
| W91 | **Done, on beta (22 Dec).** The evening's systems played together, island to raid and back, on saves of the early, middle and late war. Five places where they did not agree are fixed: a jammed radio call was lost for good, enemies gave up their radio while a second operator still called, convoy crews were reported missing before they came, a supply raid was briefed as one that frees the place, a sapper's mines in a defence lay where nobody comes | Test and fix | 96e, 98p-ally-blasts, 40b, 91f, 98o-ally-works |
| W92 | **Done, beta 777df0b (22 Dec), not yet played by a person.** An ally carries the supply cache when told to move to it, or when you go down with it. The raid counts as won wherever he stands, as long as he is on his feet when you get out; if he falls, he drops it. Not confirmed by Vincent | Port | 98s-ally-cache |
| W93 | **Done, on beta (22 Dec), waits for a play.** Two more soldiers to look out for. The grenadier (a row of big red-tipped grenades on his chest) shouts and fires a launcher over your cover at where he last saw you, four rounds. The machine gunner (dark brown greatcoat, crossed ammunition belts, a big box on his back) stays put, fires long bursts and keeps firing at your cover. They replace the campaign response's own two specialists: none on routine patrols, grenadiers in an active search, both from containment on. Quick raids: one with five to seven men, both from eight. Not in the first campaign raid, defences, prepared ambushes or convoys. Numbers not confirmed by Vincent | Port | `96f-efc-loya-heavies.js`, 93i, 99b, `test-loya-heavies.mjs` |
| W94 | **Done, on beta (22 Dec).** Nothing new freezes a raid: every map and kind of raid played with the evening's systems; five things still built in mid-raid moved to the loading screen (list in PERF-S50.md). Left: Oros crossroads, where test-loya-shader-warm fails on four unfinished programs, with or without mines (**Update 30 Dec:** full suite green on `59dfdb8a`, U01 `8cd215fc`, and `PERF-S50.md` notes the shader number now stays until next map) | Performance | 89f, 96e, 98d, 98o, 99c |
| W95 | **Done, beta f109270 (22 Dec), not yet played by a person.** Vincent, 22 Dec 21:14 UTC: "Occupier Lays mines, yes, but telegraph them well". One minefield at active search, two at containment, three at suppression, on the ways to guarded posts and never closing one. Tape, red signs, blinking lights, a tick from 7 m and two lines on the screen warn you. Crouch and hold X for 3 seconds to lift a mine, which is then yours; a sapper lifts a whole field; grenades clear them. Not in Quick raids, on convoy roads, against the patrol, in defences or prepared ambushes. The Harbour, Old Town, Central Station, the Suburbs and the Outskirts have no ground big enough. Numbers not confirmed by Vincent | New, approved | 97i |
| W96 | **Done, beta 276f495 (22 Dec), headless checks only.** The game loads sooner. A new player downloads 9.6 MB instead of 12.1 before leaving the menu, and 18.4 MB instead of 26.1 for the first raid. The island fetches the first raid's files quietly, so a first raid from there has 1.4 MB left. The table is in qa/dist-size.md. Read models from `assets/characters/`, because the copies in `dist/` are packed | Performance | build.py, test-ahead.mjs, test-glb-pack.mjs |
| W97 | **Done, beta a2a4f11 (22 Dec).** What the evening's systems cost at Low and Medium is counted on every map, and those settings now turn the new costs down too (PERF-S50.md). Frame rates on a real computer with built-in graphics are not measured | Performance | 89m-lowcost, 89g, tools/dev/loya/low-cost.mjs |
| W98 | **Done, beta 3d2791d (22 Dec), not yet played by a person.** By the fire they talk about the convoy, the Orion patrol or the hilltop of the last four days, a place that shut its doors, rain and fog: 20 conversations, captions only. Wording not confirmed by Vincent | Text | 98p2, island/loya/war-talk.js |
| W99 | **Done, beta (23 Dec).** The automatic player won a third whole campaign from a new save: day 27, 45 raids, 29 won, 15 dead, no page errors (W41: day 15, 27 raids, 26 won, 9 dead). It took an eighth of the damage. The armoured column on the forest road beat it 4 times out of 5, the hunters on the hilltop 2 out of 3. Fixed: the last report no longer warns of a march on the camp once the island is free, and a prepared ambush no longer says "They are on their way" after the fight has begun. The player itself was repaired on the way (Rest button, lost towns, reaching the RPG crate) and rested longer and let armoured columns pass for the last two raids | Test and fix | Difficulty is Vincent's call |
| W100 | **Done, beta (22 Dec), not yet played by a person.** The kit screen could only swap the starting rifles; now it gives a fighter a gun, vest or helmet from the stash, and the raid (Quick raids too) uses it. One thing is on one fighter only, a promotion can still use it up, and the dead lose it unless their gun comes home. Not confirmed by Vincent: a helmet takes a fifth off head hits, as the padded vest does for the body | Wiring | island/loya/gear.js, 98, 98r-ally-gear |
| W101 | **Done, beta (22 Dec), not yet played by a person.** Sight, suppressor and bipod are on the ally's gun and on its model. Scope, red dot and bipod have Partisan's numbers; a suppressed shot is heard within 9 m, as yours is. A Mosin and a PKM take no suppressor | Port | island/loya/gear.js, 98r-ally-gear |
| W102 | **Done, beta d7eae62 (22 Dec), not yet heard by a person.** One post in most raids plays thin computed music from a small speaker, never in convoys, defences or prepared ambushes. Choices not confirmed by Vincent. It stops when a soldier notices something, comes back after 40 s of quiet, and ends for good when nobody is left there or a bullet breaks the speaker. Three pieces made by our own tool, no credits. A switch in Settings, Audio | Content | 97n-post-music, tools/sfx/occupier_music.py |
| W103 | **Done, beta 5d7bbc81 (22 Dec).** The evening's code checked as the afternoon's was: no new error, all 28 operation fields read and already in BRIDGE.md, 24 raids of random play clean. Two leaks fixed that only show when the map changes between raids: guns let go kept their magazines (89l), and the forest road and Elatos ridge kept their bent grass texture, which the next map's plants then read. Left open: textures still creep by about one every two raids across map changes; wrappers are at 410 | Test and fix | Whatever is found |
| W104 | **Done, beta 6b5c0d0 (22 Dec), not yet played by a person.** The 12 women among the volunteers have a woman's head and build in raids, at the camp, in plain clothes and on the operator screen. On the island map and in the last group shot they borrow the nearest founder's body. Vincent has not seen who has which hair | Wiring | 93n, island/loya/people.js |
| W105 | **Done, beta 08ac1f6 (22 Dec), not yet played by a person.** The first time you meet one of nine systems (radio operator, Runner, supply cache, extras, thunder, leaves, dawn and dusk, the Orion patrol, minefields) the game names it and says which Handbook entry has the rest. Nine loading tips added, six corrected. A new system joins with a row in `EFC_MET_ROWS` and `efcMet(id)` | Text | 99i-met, shell.html, loading-screen.js |
| W106 | **Done, beta f0e2698 (22 Dec), live, not yet played by a person.** The loading screen's picture is graded for dawn, dusk, night, fog and rain, and a line says it. | Wiring | 90b |
| W107 | **Done, beta af787e0 (22 Dec), live and checked, not yet played by a person.** What you do in a raid is felt on the island. A place whose radio you silenced gets no convoy men and sends no column for 24 hours, and its radio is dead in a raid there in that time. Armour you burnt is missing from the next fight there. A raid that never raised the alarm draws 4 heat instead of 10. A freed place forgets it all. The raid report and the operation card say so. Numbers not confirmed by Vincent (`FELT`) | Wiring | island/loya/felt.js, 99i-felt |
| W108 | **Done, on beta (22 Dec).** "Check the beta site" no longer goes red because a new deploy landed while it played: such a try does not count and is played again once the site serves one build everywhere. A real fault still goes red after two tries | Test and fix | tools/dev/loya/check-live.mjs, live-tries.mjs |
| W109 | **Done, beta 4a9ffa3 (22 Dec), simulation only.** Quiet raids halve the average heat and hunters catch the band 2.5 times instead of 3.4; the campaign stays as long (12.5 days). A supply raid at every place before freeing it costs 1.5 days and two raids for 1.5 more promotions, and for a weak player it is a trap: 60 % of those campaigns are won within 120 days instead of all. Report: CAMPAIGN-SOAK-2026-12-22.md | Report | tools/dev/island/campaign-sim.mjs |
| W110 | **Done, beta 865510d (22 Dec), not yet played by a person.** The island's panel and the operation card say "Mines are reported" exactly when the raid has minefields. A field seen on an unarmed walk is marked on the raids there for 72 hours, until it is cleared. Not confirmed by Vincent: no number of fields is given, a field is seen from 35 m, and none can be lifted while scouting. Loose end: the sapper part of test-loya-minefields failed twice, then passed five times, cause not found | Wiring | campaign-ui.js, 99f, 97n |
| W111 | **Done, beta 8dfb3e4 (22 Dec), not yet played by a person.** In all five camps F at the gun rack opens the stash, loadout and workbench over the camp, and Back returns to the fire without loading. F at the beam reads the names, and a map table leads back to the island. No campaign time passes. Escape in the workbench no longer acts on the screen behind it | Wiring | 98m5-home-do, 98l, 98i, walk-camp.js |
| W112 | **Done, beta 8da6ca1c (22 Dec), timed on Rocinante 23 Dec.** The camp no longer loads the enemies, their guns, raid sounds and raid shaders: half the shaders, 8.4 s instead of 14.7 s from the button to the first picture, the same picture at Oros and on the beach (`98m4`, `PERF-S50.md`) | Performance | 98i, loading (W111) |
| W113 | **Done, beta 4a7c3dd (22 Dec), not yet played by a person.** Hunters who catch the band in the open are met where they catch it: by the sea on the high dune at Simoun, on fields and roads on the chapel hill over Oros crossroads, in forest and mountain on Elatos ridge, all with W59's rules. The calls of every defence named north and south the wrong way round; fixed. Not confirmed by Vincent: the two places, and that near Yantov it is one of these three | Port | 98q, 98d, 98f, 98r, island/loya/camp.js |
| W114 | **Done, beta be401ab (22 Dec), not yet heard by a person.** All of tonight's sounds were measured through the game's own audio graph. The supply cache is 8 to 9 dB softer, the radio operator 3 to 10 dB louder, the occupier's music 5 dB softer beside its speaker, with small fixes to medics, sandbags, patrol and jammer. A listening page for Vincent is in the project files, sounds/2026-12-22_tonights-sounds.html | Test and fix | 97m, tools/dev/loya/sound-levels.mjs |
| W115 | **Done, on beta (22 Dec), waits for a play.** A Quick raid has enough enemies. The seven small maps (Sable, Givre, Embruns, Floreal, Meltem, Tephra, Lotissement) start with six men on their four posts and a Marksman, with the one ally every Quick raid brings; it was four men and a Marksman, with one post empty. No post is empty on any Quick raid map; Claudov, Simoun and Elatos keep their nine. The campaign's garrisons are unchanged. Numbers for Vincent to confirm: `EFC_QUICK` in 91e | Tuning | `91e-efc-loya-objective.js`, `test-loya-quick-men.mjs` |
| W116 | **Done, beta 348265c (22 Dec), live.** The six country maps (Lykos pass, the forest road, the river bridge, the Oros crossroads, Kastri and the village) have a loading picture taken in the game, and W106's grading works on them. The loading test fails if a map has no picture | Assets | assets/maps, test-loya-loading.mjs |
| W117 | **Done 22 Dec.** The public slice checked again with the evening's systems: all eight maps play to extraction, and nothing of the campaign shows in the menus, tips, Handbook, first-time lines or changelog. Fixed: the perks screen read "undefined kg" and "NaN%" for Pack mule and Tough, and the captions setting named townspeople. `build.py --slice` went from 113.4 to 112.6 MB | Test and fix | 90d, 09e |
| W118 | **Done, beta 77d690a (22 Dec), not yet heard by a person.** In dry weather a Warden walking 8 m away stands above the wind on every map; a gust close by in the Old Town can still bring him level with it. Gusts are 5 to 8 dB softer and the calm wind 3 to 4; steps and rain are unchanged. Rain still covers him part of the time, from 13 % on Claudov's concrete to 71 % on the Classical Centre's grass. Clips are at the top of W114's listening page | Fix | `ambCalm` in 05c-ambiance.js |
| W119 | **Done, beta 71c014a (22 Dec), headless tests only.** A mine does not say where you are. The men it hurts and their mates search round the mine, within about 10 m for some 12 seconds, and a vehicle that survives one no longer aims at its owner. Whoever saw you in the last five seconds keeps what he knows. Grenades and bullets tell as before, and so does a mine that stops the convoy (the ambush's own rule, 97c) | Fix | 97i, test-loya-mine-silent.mjs |
| W120 | **Done, beta f7dca87 (22 Dec), not yet looked at by a person.** Place names agree with the compass, where north is -z. North and south were turned round on Claudov, Simoun, Kastri, Lykos pass, the forest road, Oros crossroads and the village, in areas, exits and briefings. The Yantov districts were already right. Saves are untouched. A test checks every such name on every map, so a new map must follow it | Fix | The map files, test-loya-compass |
| W121 | **Done, on beta (23 Dec).** The last texture leak: every town, camp and hilltop defence made its own pair of flag pictures and kept them (98d); they are made once now. With the same raid played on two maps the count is flat, and in an evening of mixed raids it stayed at 103 after each of three raids of the second round. The 16 later game files pass the static checks, reset between raids and gave no error in 12 raids of random play. Wrappers: 436 | Test and fix | Whatever is found |
| W122 | **Done, on beta (23 Dec).** The screens that came after W89 at every window size, by keyboard and with reduced motion: a fighter's gun and armour on the kit screen (W100), "Prepare the defence" (W70), the mines line (W110), the raid report's new lines (W107), and the stash and workbench opened from the camp (W111). Fixed: the fight panel did not open when hunters met a band with nobody fit (since W110, the one fix that is not a style); "You are dug in" and any long message in a raid ran off the window; the kit screen was small at 1440 high and the band panel shone through it; captions shone through the camp's stash; rows showed behind the buttons of a long report or fight panel. Left: the kit screen's grid keeps its size at 1440 (dragging counts in window pixels) | Test and fix | Styles only |
| W123 | **Done, on beta (23 Dec).** No game fault stands in the way, but there is no fully green run on one commit yet (**Update 30 Dec:** U01 `8cd215fc` recorded a green full run on `59dfdb8a`, run 52756286398, 416 checks): the full run on 6e5f0d8a (run 51240565361) had two failures, both in the checks, fixed in 1dfb32f3 and passing when run again alone. Run the full suite once on the exact commit before promoting. An allied breach and an allied smoke failed once each earlier in the night, cause unknown. The title screen's changelog covers the evening and the night, without notes about the work itself. `check-release.py` passes. Saves of 11 Dec (the live build), 16, 21 and the morning of 22 Dec open with places, experience and stash kept, also in the middle of an operation. Nothing is promoted: that waits for Vincent | Test and fix | 88a (generated), the fixtures |
| W124 | **Done (23 Dec), on Rocinante.** The camp opens in 8.4 s instead of 14.7 s. The heaviest raids run at 77 to 96 frames a second at 1080p High (the two measured before: about 8 to 13 % slower than on 22 Dec, close to the noise), quiet ones at 122 and 139; no frame over 55 ms (`PERF-S50.md`) | Performance | PERF-S50.md |
| W125 | **Done, beta 7c1f98e (23 Dec), not yet played by a person.** Tree crowns and smoke now stop the Marksman's sight and shots too, on every map, as they did every other Warden's. Against the patrol he takes no roof overlooking your side of the road within 34 m of your start. His gun and damage are unchanged. In 16 raids before and 16 after, he landed the first hit in 5 and then in none. The patrol itself is as hard as it was: 0 won before, 1 after | Fix | The Marksman's sight, 99g, test-loya-patrol.mjs |
| W126 | **Done, beta cca17e0 (23 Dec), small samples.** The starts in three districts stood only 38 to 43 m from the target. No enemy may start within 50 m of you, so nearly the whole garrison was packed at one post. The starts moved: Central Station went from 0 of 8 won to 4 of 12, the Outskirts from 1 of 8 to 3 of 12. In the Suburbs three other starts and the covered way through the gardens were no clearly better, so nothing moved there. Report: [WAYS-IN-2026-12-23.md](WAYS-IN-2026-12-23.md) | Test and fix | The raid files of both districts |
| W127 | **Done, beta 2a565e6 (23 Dec), live, not yet played by a person.** Before a town, the fort or Yantov the panel says "One ally is too few for Marezha", that four make a big difference, and how to get the next one; never a block. How many come follows the band's strength (28 at the start, one more at 40, 60 and 80), so the line does not tell you to pick four. Not shown when volunteers or risen townspeople make up the number. In the first days nearly everyone who tries a town sees it | Text | island/loya/allies.js, campaign-ui.js |
| W128 | **Done, beta da4b222 (23 Dec), not yet played by a person.** The fuel convoy has a routine crew: no marksman, Shield Warden or elites, and an easier gunner. A shot fired while a convoy drives in no longer stops it off the map. Every column's turrets stay silent for 6 seconds after the charges, and in a prepared ambush the marksman cannot see your dug-in places. Won by the automatic player with four allies: Lykos fuel 14 of 16, armoured 6 of 16, armoured prepared 11 of 16; forest road 12 of 12, 11 of 12, 9 of 12. With one ally on Lykos, before the marksman change: 5 of 16 and 1 of 16. Numbers not confirmed by Vincent | Tuning | 97c, convoy-odds.mjs |
| W129 | **Done, beta f06fa92 (23 Dec): the starts stay where they were.** Moved out to 52 and 55 m, the Old Town went from 4 of 12 won to 1 of 12 and the Harbour from 3 of 12 to 1 of 12. Only one post in four stands empty there, and filling it puts more enemies on the way in. The new test fails when a target has no room for its men or more than one post is empty; it does not cover Quick raids. One exception is listed: on Elatos ridge the roadblock is empty when it is itself the target. The island sends nobody there yet, so that start must move before it does | Fix | tools/dev/loya/test-post-room.mjs |

### Waits for Vincent's yes

New systems and choices that are his. None of these is in the queue.

- When Yantov can be freed (W22).
- A map of its own for Marezha, today fought on Claudov.
- Oros crossroads, Potami bridge, Kastri and the new village as Quick raids.
- Raids that cost campaign time.
- Torches or night vision for the player.
- ElevenLabs credits for the voices of the allies and the soldiers' new lines.
- Small fights settled from the map ([AUTO-RESOLVE-2026-12-22.md](AUTO-RESOLVE-2026-12-22.md)): offered more often, paid in the guns Wardens carry, and a fighter can die in one. The parts belong together: offered more often without the risk, settling would be the safest way to win.
- From W91: whether defending Myrtia by night is too hard (it fell in all three tries of the automatic player; to be tried by hand first), a sapper's mines further out than 12 m in a defence, and two elite teams one after the other instead of a second apart.
- A reason of its own for a supply raid (W109): no loss of trust when it stayed quiet, or a cache that holds what a promotion is waiting for. Today it is worth doing only while a district of Yantov is held.
- Whether towns and Yantov should be easier for everybody (W45). No single number helps; several have to move together, and the report has a first set to measure. To be played by hand first.
- Yantov's Suburbs, the hardest district (W126): spread its posts further apart, or put cover at the street crossing. Moving the start did not help.
- The seven larger rewrites of the code review. The speed trade-offs in [PERF-S50.md](PERF-S50.md) are no longer needed: heavy raids run at about 100 frames a second on his PC (22 Dec; W124 measured 77 to 96 fps at 1080p High on 23 Dec, `1be1f49b`, `6bcaba35`).

## What we do not do

- No player against player and no seasons.
- No loot for its own sake. An item nobody in the war needs does not go in.
- No rewrite of what Claudov or Partisan already solves.
- No cheap deaths. When a fighter dies, the player must be able to say why.

## What other games teach

- **Antistasi** (Arma): stolen weapons unlock for everyone, towns choose sides, and enemy strength rises with the ground you hold.
  It proves the insurgency half. [Beginner guide](https://official-antistasi-community.github.io/A3-Antistasi-Docs/beginners_guide/raw_beginners_guide.html),
  [war level](https://official-antistasi-community.github.io/A3-Antistasi-Docs/reference_guide/concepts_info/concepts/war_level.html)
- **ARC Raiders**: reported to have fallen on Steam from about 466,000 players at once in January 2026 to about 90,000 in April
  ([SVG](https://www.svg.com/2187723/arc-raiders-lost-playerbase-explained/)). One critic blames thin late-game content
  ([Insider Gaming](https://insider-gaming.com/arc-raiders-review-six-months-later/)). Our reading: loot needs a purpose, and ours is the war.
- **Freeman: Guerrilla Warfare**: the nearest match in form, a campaign map with shooter battles. One reviewer liked the fights but
  found the factions nearly identical, supplies tedious and the enemy easy to beat once learned
  ([GrogHeads](https://grogheads.com/review/first-impressions/21283)). Our answer is pillars 1, 3 and 5.

## Rules for this file

The thread that wrote it keeps the W rows up to date; other threads report there. Numbers W1 to W129 belong to this file, S and F
numbers to ROADMAP.md. Vincent's word moves any card.
