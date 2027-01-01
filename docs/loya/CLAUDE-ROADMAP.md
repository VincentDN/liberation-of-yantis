# Claude's own roadmap

30 December 2026 · asked by Vincent De Nil: "write a thick roadmap for yourself as well. As much work as you can do without needing any
further supervision from me." From `beta` b81df065.

Every card here can be started, finished, checked and merged to `beta` by one Claude thread without a question to Vincent. Nothing here is
a wholly new system: each card repairs, finishes, ports, measures or checks something the game already has. What does need him is in one
short list at the end, and no card waits for it.

The vision and the W cards stay in [GREATEST.md](GREATEST.md), owner fixes in [ROADMAP.md](ROADMAP.md), Gemini's cards (G38 and up) in
[gemini/ROADMAP.md](gemini/ROADMAP.md).

## Rules for every card

1. **Branch from `beta`, merge to `beta`, never `main`.** No pull requests. Before the merge: `python3 build.py`,
   `python3 tools/dev/check_decl.py`, `node tools/dev/efc/smoke.mjs`, and the card's own tests. The full run belongs to U01 and U50.
2. **Measure before changing.** Write down the fault with a number or a picture first. If a card finds nothing wrong, it says so and
   closes. "Looked at, no fault" is a good result.
3. **Look at it, too.** Every visual card ends with pictures the thread has judged itself: close up, from the player's eyes, and at the
   far-away level of detail. Pictures go to the project files, one contact sheet a card.
4. **Difficulty, story, names and looks he approved stay as they are.** A card that finds one of these wrong writes the proposal down and
   carries on with the rest.
5. **Files.** A card changes only the files it names. If it needs another card's file, it sends that thread the change.
6. **One thread at a time measures on Rocinante**, on the coordinator's word, muted. Nobody else pushes to `beta` during a run that plays
   the public site.
7. **Every fix leaves a test behind**, with its line in `run-all.sh`, and a changelog line when the player can notice it.
8. **Done means:** on `beta`, the live check (`beta-check.yml`) green, the card's row here updated, project memory updated.

Sizes: S is one short sitting, M a normal thread, L a long one.

## The split with Gemini

| Gemini (G38 and up) | Claude (this file) |
|---|---|
| New tests for finished systems, generated docs, STATUS and ROADMAP catch-up, wording, layout and screen sizes, keyboard focus, reports that change no code, small single-file fixes on the island | Guns, hands, attachments and the workbench; soldiers and allies; vehicles and mines; battles and the second core; speed; the maps; everything on Rocinante; the stand-in player and simulators; the full test run |

Agreed with the Antigravity thread on 30 Dec. Gemini touches no file in `src/` except the generated changelog data (88a). Both sides add lines to
`run-all.sh`: keep both. If a G card and a U card still meet in one file, the G card goes first when it is already started; otherwise the U card does.

## The waves

| Wave | Goal | Cards |
|---|---|---|
| 0 | Running now, in threads of their own | AK, glove hands |
| 1 | A sure base: tests green, real speed known, unexplained faults explained | U01 to U06 |
| 2 | Every gun as good as the new AK | U10 to U18 |
| 3 | Soldiers and allies that look and act right | U20 to U26 |
| 4 | Every map looked over once more | U30 to U34 |
| 5 | The war measured by a player who plays like a person | U40 to U45 |
| 6 | Everything together, ready for the day he says "live" | U50 to U57 |

Waves 1, 3 and 4 can run at the same time. Wave 2 waits for the two running threads. Wave 5 needs only U40 first. Wave 6 closes.

## Next up: what Vincent reported or asked for

These go before the open cards of the waves when work resumes.

| Card | What it does | Done when | Files | After | Size |
|---|---|---|---|---|---|
| **U61** The loadout must lead back to the mission | Vincent, 30 Dec 2026: "in campaign when readying for a mission, going to loadout and back out before a mission will drop you into the quick mission gui and you may drop out the campaign accidentally". **Done 1 Jan 2027:** the button at the bottom of the loadout screen always opened the Quick raid screen. In an operation it now starts that operation; opened for looks only it says Done and goes back to the operator | Case `loadout` in `tools/dev/loya/test-op-return.mjs`, with a reload and a visit to the workbench on the way | `50-efc-ui-hideout` | nothing | S |
| **U62** The workbench, easy to open and easy to find | Vincent, 30 Dec 2026: "you should be able to right click to open workbench from stash, not just from equipped weapon slot. the workbench feature should also be more clear". **Done 1 Jan 2027, look not confirmed:** right-click or the menu key offers Workbench on every gun that takes parts, worn or in the stash; a Workbench button beside Sort stash is always there and lists all those guns | `test-loya-inventory.mjs` | `92e-efc-loya-inventory-ui` | U61 | S |
| **U64** The operator holds the gun you chose | Vincent, 30 Dec 2026: "I selected a different gun but world model is the m4" (a SAK-21 in the loadout). **Done 1 Jan 2027:** any gun with a part fitted was not recognised on that screen, so the soldier held the class gun, an M4. Also: a gun drawn before its file had loaded kept its stand-in shape there | `test-loya-inventory.mjs` | `92-efc-loya-operator`, `18d`, `92b` | nothing | S |
| **U63** Attachments worth finding in raids | Vincent, 30 Dec 2026: "Lootable attachments should be added so players can find these in raids". **Done 1 Jan 2027, chances not confirmed.** Counted first: about five parts already lay in every raid, but mostly the cheapest (sawn-off stocks, hand stops); the good ones, 2,000 and up, each about once in 500 raids. Now about six a raid, three raids in four hold a good one, and the rarest of all 118 comes once in about 70. The item card says which of your guns a part fits, or which guns it is for, and taking one that fits says so | `test-loya-part-loot.mjs`; counted by map with `tools/dev/loya/part-odds.mjs` | `24-efc-loot-tables`, `52-efc-thumb-preview` | nothing | M |

**Faults from Gemini batch 3 that needed game code, done 1 Jan 2027:** the objective line of a large battle stayed on "Your squads attack soon" after the attack began (G49);
the pause menu's lines and the first-raid hint were small at 2560 and up (G49), and the pause lines moved under reduced motion (G51); the rocket crate's mark showed only
when already in view, now it waits at the edge of the screen with an arrow; a recovery raid marks your body; nobody who is down himself is told to help somebody else
(G58, 8, 9 and 30). `test-loya-ally-guns` and `test-loya-loss` were red since the Claudov starts moved into the container's doorway: both tests measured from a spot that
was no longer open. Still open: (the outward hut doors of G59, 13 are meant: no post sees you come in, `efcLcHut`; the item preview of G59, 17 stands over the operator's picture in the real bag, not over the list, measured 1 Jan at 1280x720); the
developer battles list at small and very large screens (G49).

## Wave 0: running now

| Card | What | Files |
|---|---|---|
| AK | Vincent, 30 Dec: "the base AK to be cleaned up with proper attachments and modding that work in any combination". Thread "Clean up the base AK and its mods" | 18*, 22-efc-stash-mods, 50-efc-ui-workbench, 50b-bench3d, 50c-bench-cam, 89g, assets/guns |
| Hands | Vincent, 30 Dec: "the Ravenfield glove hands". Our own model; the mod is a visual reference only. Thread "Build the Ravenfield-style glove hands" | 76c, 76g to 76l, 06f-hands, build-hands.py, fit-grips.mjs |

## Wave 1: a sure base

| Card | What it does | Done when | Files | After | Size |
|---|---|---|---|---|---|
| **U01 Full test run green on today's beta** | The last full run (26 Dec, on 51f9c175) had two red parts: `test-op-return` and `test-loya-home`, plus a loading check that timed out. 7043ae69 answers one of them. Nothing since has had a full run. Run it, find each cause, fix the game or the check. **Done 30 Dec 2026:** green on 59dfdb8a (run 52756286398, 416 checks). One fault in the game: Ready up right after the operation on the kit screen changed said "Loading the map failed" (ccd4230e). The rest were checks: ways back from a raid, fetching ahead, forest ambush, crossroads battle | One full run green on one `beta` commit, its number written in `flaky-tests.md` | tests, tools/dev | nothing | M |
| **U02 The measurements still owed on Rocinante** | In this order, old and new in turns inside one run: soldiers behind walls (EFC_UNSEEN, EFC_CALM), map drawing (89x), our own processor work, ordinary raids on the second core, loading behind the kit screen, late pictures, easing (89n) once more | Every row has a number. A switch goes on only when it gains 5 % or more and the picture is the same; otherwise it stays off and the report says so | PERF-S50.md, the switches in 89*, 99zx | Rocinante free | L |
| **U03 The memory pause** | A raid makes about 830 KB of throwaway memory a picture, and once or twice a minute the browser stops 30 to 90 ms (headless) to clean up. Find the ten biggest makers and reuse their objects. **Done 30 Dec, for the pause itself:** what piles up until a large cleanup went from 43 to 23 KB a picture, large cleanups in one 60 s raid from 5 to 3. Throwaway memory fell by a quarter (875 to 657 KB), not by half: the soldiers' poses are what is left. The run on Rocinante is prepared (PERF-S50.md, "The memory pause") | Throwaway memory a picture halved in the heaviest Suburbs raid; the same fight ends the same | the functions it finds in 07-bots, 40*, 89*; no rule changes | nothing | M |
| **U04 Three faults nobody could explain** | A Warden who stands still for 8 seconds while hunting (twice on 24 Dec, once lying pinned); an allied breach that goes off and hurts nobody; the sapper's mine check that failed twice and then passed. Hundreds of seeded raids with the state logged. **Done 30 Dec:** the Warden waited without limit for a free moment to call out before he moved (up to 127 s, now 1.5 s and the call), and paced in front of a cover he could not quite reach (45b, 07b-tactics); a breach could start inside a low sill (98p). **Open:** the breach test still failed twice in about 150 tries, cause unknown; the test logs it now (flaky-tests.md, 10). The sapper: 255 tries without the fault, no cause found. Difficulty the same: the stand-in won 13 of 35 raids before and 14 after. Proposal, not built: the shared "Contact!" call also holds back the alert to the squad, up to 20 s; freeing it would make raids harder | Each has a cause and a fix, or a written count of raids without it | 40*, 98o, 98p-ally-blasts, 97n | nothing | M |
| **U05 Fifth code review** | Everything merged since the review of 24 Dec 23:15: loading behind the kit screen, all guns moddable, Mosin knockdown, easier large battles, the M16 repair, the pause fix. Then forty raids over changing maps for leaks. **Done 30 Dec:** 118 commits read; two faults in loading behind the operator screen fixed (out and straight back in failed the load; soldiers were made while the mouse moved); 44 raids and camp visits, memory flat | Report in the project files; faults fixed; memory flat | what it finds, except wave 0's files | nothing | M |
| **U06 Clear out dead code** | Files and functions nothing calls (76c once the hands thread agrees, leftovers of the scavengers, old switches whose answer is known). Remove only what the build and a search prove unused **Done 1 Jan 2027:** every top-level name in the source counted; 25 functions and constants nothing calls are gone, and the whole of 76c. Small, because the code review of 30 Dec had already taken the rest | Smaller build, same pictures, all tests green | small deletions | U01, U05 | S |

## Wave 2: every gun as good as the AK

The AK thread sets the standard and its combination checker. These cards take it to the other 44 guns.

| Card | What it does | Done when | Files | After | Size |
|---|---|---|---|---|---|
| **U10 Every part on every gun, in any combination** | All pairs of parts on all 45 range guns, plus random full builds: nothing floats, cuts through another part, hides the sight or vanishes; nothing sits off its rail. Includes the known ones: the drums on the G3 and Mk 14 and the Mk 14's translucent magazine sit too far forward. **Done 30 Dec:** 24 kinds of fault found and fixed; about 4,900 pairs, 540 full builds and every slider end are clean (`test-loya-gun-combos.mjs`, four parts in the suite). Left for U15: guns seen from afar draw tan as olive | The checker is green on all 45 and runs in the suite; contact sheet of the worst twenty, before and after | 18*, 19, assets/guns | AK | L |
| **U11 The new gloves on every gun and grip** | Both hands on 45 guns with each foregrip, short and long handguard, each stock: fingers closed, no thumb sticking out, no wrist through the sleeve, seen from the side and behind as well **Done 30 Dec:** 723 builds measured from the hip and aiming (`test-loya-hands-parts.mjs`, four parts in the suite), all clean. Fixed: the right hand that turned off its grip while aiming (modern RPK worst, also the AKs, both Spears and the SPAS-12), the palm pressed a few millimetres into handguards, and the support hand hanging under bipods and hand stops | `test-loya-hands` measures every combination; pictures of the ten hardest | 76g to 76l, fit-grips | Hands, U10 | L |
| **U12 Reloads that match the gun** | The magazine in the hand is the one on the gun (drum, long, translucent, clip); the hand meets the magazine and the handle; an empty and a half-full reload differ; inspect and magazine check do not cover the screen **Done 30 Dec:** both reloads, the inspection and the magazine check measured with all 142 gun and magazine pairs (`test-loya-reload-parts.mjs`, four parts in the suite). The magazine in the hand is the one on the gun and the counts are right on every one. Fixed: the gun is held further off while it is worked on (the middle of the view was up to all covered, now under 62% at the worst moment, about 45% on a typical rifle), the palm that sank 4 cm into drums, the fingers that closed only after the fresh magazine was in view, the hand in front of the Mk 14's magazine, a finger in the L96's, and the M4A1 carbine's magazine, torn into spikes above the well | Picture strip of every gun's reload, judged frame by frame; the count of rounds right in each | 74-reload-close, 76i, 76j | U11 | L |
| **U13 Every sight tells the truth** | Each optic on each gun: the dot or tick is where the bullet goes at 25 and 100 m, nothing blocks it, canted and magnified ones too. The PP-19-01, whose sealed file the cloud can't open, is checked on the live beta site. **Done 30 Dec:** 270 builds. Held still, every mark was already on the shot; in a burst 252 drifted off it, by up to 2 m at 100 m. Now the mark stays on the shot and the housing moves round it (74); where bullets go did not change. The StG 44's sight stands 1.5 mm higher, clear of its front hood. No gun has a canted sight | `sight-check.mjs` covers gun times optic and is green | 18e, 18f, 74-reticle-lag | U10 | M |
| **U14 The muzzle end** | Flash, smoke, tracer and sound start at the end of the barrel that is fitted; a suppressor hides the flash and changes the sound on every gun that takes one; cases leave from the port, on the right side. **Done 30 Dec:** every barrel with every muzzle device on 44 guns, in the hand and on the gun other people see. The point was already at the end of whatever is fitted, but 5 to 17 mm beside the bore on twelve guns, and the Spear's and RPK's devices sat 6 to 7 mm under the barrel; cases of fifteen guns left behind or above their port, the PKM's flew into the gun, the revolver threw one a shot. Also repaired: brakes from the workbench had no side jets, and the tracers' trail was commented out by accident. All suppressors already silenced. Open: the Honey Badger is drawn with a suppressor of its own but fires loud | `test-loya-muzzle-end.mjs`, all guns with bare, brake and suppressor | 67, 67b, 67c, 77 | U10 | M |
| **U15 The gun other people see** | The same build on the ground, on an ally, on the operator screen, in the stash picture and at the workbench looks the same, near and far, and ties to the hands in third person. **Done 30 Dec:** a third of every gun had another colour on other people than at the workbench (tan drawn olive, all metals one grey); now under one part in a hundred up close and about six in a hundred far away. Stash, loadout, loot and card pictures showed the factory gun whatever was fitted, and the card forgot the parts' rounds and weight; both now follow the build. A gun dropped in a raid lies there itself, with its parts, instead of a pouch. The far version keeps thin barrels whole for the same number of triangles. Soldiers, allies, the operator screen and the range bench already had the right build in the hands | `test-loya-gun-places.mjs`, 45 guns in 91 builds; contact sheet: `gun-places-sheet.mjs`, project files `liberation-of-yantis/gun-places/` | 18p, 52-efc-thumbs, 98r-ally-gear, 89g | U10 | M |
| **U16 Numbers at the workbench are real** | Fire every part's build at a wall by script: recoil, spread, reload time, aim time and noise change by what the panel says. **Done 1 Jan 2027:** all 118 parts fired in the hand: aim time, reload time, spread, recoil and sound change by exactly what the bench says. What was wrong was the panel: it left out reload time, sideways recoil, moving speed, reach and the bipod, and stood below the fold; it now lists them and stays in view above Save | Table of claimed against measured; wrong labels or missing effects repaired, balance untouched | 18*, 19, 50-efc-ui-workbench | U10 | M |
| **U17 Gun sounds as one set** | Levels of every gun, near, far, indoors and suppressed, through the game's own sound path; guns that borrow a wrong sound; clicks, cuts and double shots at full rate of fire. Made with our own tools, no credits. **Done 1 Jan 2027, sound not confirmed by ear:** all 17 sounds measured at eight distances, suppressed and at full fire (`sound-levels.mjs guns=1`). Nothing clips. Fixed: shots did not get quieter past 41 m, because their echo ignored distance; sniper rifles fell 16 dB between 39 and 41 m; far submachine guns were 8 dB under a pistol. Left: the revolver borrows the 9 mm pistol's sound | Loudness table with no outlier; listening page in the project files | 58, 59, 59b, 45-efc-sounds, tools/sfx | U14 | M |
| **U18 A picture of its own for every part** | About 79 workbench parts are reported to share stand-in pictures in the stash and at the workbench. Draw each from its real model. **Done 1 Jan 2027:** all 118 are taken off a gun that wears them; only the 75-round drums look alike, because the game gives them one model. Sheet in the project files, `gun-parts/` | No two different parts with the same picture; contact sheet | 52-efc-thumb-props, 52-efc-thumbs | U10 | M |

## Wave 3: soldiers and allies

| Card | What it does | Done when | Files | After | Size |
|---|---|---|---|---|---|
| **U20 The twelve abilities the raid leaves out** | **Done 30 Dec 2026** (98u-efc-loya-ally-moves.js, `test-loya-ally-moves`). All twelve work, and Assault, a thirteenth that was missing. Scavenger and Light touch say on their card that they do nothing in raids. Not built, being new systems: a reserve squad that comes when called, starting a raid inside the enemy position. The soldier cards promise 88 abilities; twelve are never mentioned in the raid's code: Take cover, Bound, Rally, Drag, Call for help, Spoof, Lead in, Silent kill, Return fire, Disguise, Behind the lines, Cut the wires. Port each from Partisan's battle with its numbers. One that would be a new system here is not built: its card says so | Every ability on a card works in a raid or is marked island only; `test-loya-ally-classes` compares both lists | 98e (tables), 98p-ally-passives, one new 98 file for the ported actions, island/band/troops.js (text) | nothing | L |
| **U21 Soldiers who don't stand in each other** | Soldiers of one side walk through each other, which put a rebel's head in the player's eyes on 24 Dec. Measure how often two stand on one spot, then keep standing men apart. **Done 1 Jan 2027:** measured in four raids and two large battles: under 0.1 % of standing time is shared, so nothing was needed between soldiers. An ally now steps out of the player's face (`efcFacePush`); `nav-audit.mjs` prints both numbers. Moving men may still pass | Under 1 % of standing time shared, no new stuck men, same speed | 07-bots, 40c, 98 | U04 | M |
| **U22 They only know what they can see** | On all 16 maps in play: rays from every post to a grid of spots, compared with what is drawn. Finds shots through walls, eyes through doors and closed shutters, and cover that looks solid but isn't, both ways | List per map, walls and boxes repaired; before and after counts. **Done 30 Dec:** 30,000 looks per map, before > after. Looks and shots that pass something drawn: 2,146 > 660; stopped by nothing drawn: 949 > 439. Passes/nothing per map: Claudov 177/107 > 16/44, convoy 105/87 > 25/21, Elatos 146/7 > 48/6, Harbour (embruns) 232/79 > 58/21, Centre (floreal) 114/101 > 37/95, forest 66/64 > 22/44, givre 48/31 > 19/20, Suburbs (lotissement) 133/25 > 26/5, Old Town (meltem) 47/29 > 36/16, outpost 118/79 > 48/8, river 113/24 > 82/20, roadblock 184/116 > 68/24, sable 198/14 > 60/9, Simoun 148/58 > 38/58, tephra 134/30 > 12/25, village 183/98 > 65/23. Repaired everywhere: roof tiles, ridges, chimneys and parapets, car roofs; cloth, canvas, camouflage nets and dark window glass now stop looks both ways while shots still pass. Per map: crashed helicopter, burnt bus, forklifts, crane legs, fish market roof, church tower, felled trees, and the invisible corners of country rocks and trunks. Left on purpose: the Centre's greenhouse glass (solid by the engine's design, most of its 95), thin poles, lattice masts, twigs, Simoun's own rocks. Guards, allies and marksmen see a little less, so U41 measures the odds after this. Tool: `tools/dev/loya/sight-truth.mjs <map>`; test: `test-loya-see-through.mjs` | collision data in the map files, one map at a time with wave 4 | nothing | L |
| **U23 Bodies in every pose** | Eleven Occupiers, the militia with its whole wardrobe, townspeople, volunteers: standing, crouched, prone, running, reloading, down, carried, near and far. Finds cloth through legs, floating bags, torn far versions, necks | Contact sheets judged; faults fixed without changing the look he accepted. **Done 30 Dec:** far versions remade without tears (up to 11 m of open edge a piece, now under 0.6), right elbow down (one line of 06b), coat and skirt hems, Shield Warden's handle; pictures with `loya-pose-sheet.mjs`, guarded by `test-loya-far-bodies.mjs`. No carried pose exists. Left: a gap between glove and cuff in part of the walk of townsmen in militia jackets; camp poses not photographed | 81*, 82c, 83*, 93* | nothing | L |
| **U24 Feet, stairs and slopes** | Sliding feet, soldiers floating on stairs or sunk into slopes, sudden turns, prone on a ridge | Measured foot slide and height error, halved where it shows. **Done 30 Dec:** on the public beta's walking clips, in a real raid, feet slid 30 cm for every metre walked and now under 5; slow walks 78 to 109 cm and now under 6; stairs lifted the hips up to 24 cm in one picture, now under 5; a man lying down follows the ground, and his hit volumes with him (`41b-efc-loya-feet.js`, measured with `loya-foot-slide.mjs`, guarded by `test-loya-feet.mjs`). Costs nothing measurable. Left: feet are not tilted sideways across a slope; a fast run down a stair lets both feet leave it | 41b, 06b, 10, 23a | U23 | M |
| **U25 The right words at the right time. DONE 30 Dec** | 44 raids, 2 hours, logged before and after (`line-log.mjs`): the same words from allies within 10 s 161 to 0, three allies at once 236 to 10 (only "… is down!"), answers on the radio from nobody 76 to 0, radio lines pushed off unread 146 to 35 (what is left are HQ's own answers, 96, which warn of what comes), a Warden in the words of the man before him 708 to 0. Conversations fit the place, the weather and who has them. `test-loya-line-moments.mjs`. Was: Two hours of raids with every caption logged: lines said in the wrong place, twice in ten seconds, about people who are not there, or on top of each other. Fixes when a line may be said; the lines stay | Log before and after; a check for place and repetition | 98c, 98o-war-lines, 98p-war-talk, 98r-captions, 50b-radio-chatter | nothing | M |
| **U26 More names for the volunteers. DONE 30 Dec** | 240 names now, each place with its own; 500 campaigns, up to 197 people in one, no name twice (`test-people-names.mjs`). Was: 24 first names serve about 50 volunteers, so names repeat among the fallen. More names in the same Yantis style, none twice alive in one save, old saves keep theirs | No repeat in 500 simulated campaigns | island/loya/people.js, sources.js, 99ze | nothing | S |

## Wave 4: every map once more

One thread a card; they share no files. Each does the same five things on its maps: run `audit-map.mjs`; walk every room and roof; take the
contact sheet by day, dusk, night, rain and fog; look for floating or doubled things, flickering faces, holes, dark rooms, and walls that can
be walked or shot through; fix, and play one raid to extraction from each start.

| Card | Maps | Known already | Files | After | Size |
|---|---|---|---|---|---|
| **U30** | Yantov Harbour, Old Town, Classical Centre | **Done 30 Dec.** 96 day views and 90 in other light and weather a map. Fixed: open sky in the fish market's skylight and gables and the fish traders' gables, roof copings floating 7 cm (the bright edges), a marksman's perch inside the skylight roof, three crates half on something, a slit in the church apse, trees with bare stumps and cypresses inside them, butterflies that shone at night and in rain. A raid to the way out from all 12 starts. Test: `test-yantov-holes.mjs`; tool: `tools/dev/loya/map-walk.mjs`. Left: corrugated roofs shimmer in fine stripes at a distance (shared material, 02c) | 84, 84a (the shared city files), 84b to 84d2, 84g, 84g2 | nothing | L |
| **U31** | Yantov Suburbs, Central Station, Quarry, Outskirts | Central Station's rooms are dark and need lamps. **Done 30 Dec:** Station lit and its roof ends closed, Quarry bunkhouses walled, Suburbs' wall tiles closed from below, no more marksman beside the Quarry tanks, loads solid; all 16 starts get out. Test: `test-yantov-solid.mjs`. Tools for the next maps: `map-rooms.mjs`, `map-seams.mjs`, `map-starts.mjs` | 84e, 84f, 84h, 84i and their raid files | nothing | L |
| **U32** | Lykos pass, forest road, river checkpoint, Oros crossroads | **Done 30 Dec.** Every place on the four maps seen by day, and a sample at dusk and night and in rain and fog (`loya-map-tour.mjs`). Fixed: concrete barriers at Oros, bunks (the soldier in the bunk), roof tanks, chimneys and the chapel bell had no substance; lockers stood in the middle of rooms; grass grew in barns and start huts; cells and garage at the river burnt out white at night; white jerrycans, oil stains like holes. Test: `test-loya-solid-things.mjs`. Left for U45 (97c): the felled trees across the convoy road are plain, and one walks through their leaves | 94b, 94e river files, 94f, 94g | nothing | L |
| **U33** | Fort Orion (Kastri), village, Elatos ridge | Elatos is the heaviest map at Low, because of its firs; start 2 lies badly for a checkpoint raid; the rebels' pickup there is still the old car although 94j has a pickup model. **Done 30 Dec, paused with three leftovers:** Elatos at Low 2,004k to 1,753k triangles a picture (firs, rocks, far ground), two starts moved so the roadblock and sawmill raids keep their garrison, the 94j pickup, a gun rack; Fort Orion's bunks solid, gate arm raised, halls lit; the village's stalls and barriers solid; all 14 starts get out. Test: `test-loya-u33-solid.mjs`. Left: Elatos is still a little above the roadblock map (1,707k); its roadblock shack cannot be entered by the enemy; run `audit-map.mjs` again on the three maps once U32's `94d` is on beta | 94a, 94h, 94h2, 94e elatos files, 94i | nothing | L |
| **U34** | Claudov, Simoun, the firing range, the five camps | Claudov starts facing a wall one or two metres away: turn to the nearest open way. **Done 30 Dec:** all six Claudov starts stand in the container's doorway and look along the open lane, still hidden. Simoun: the sand by the start huts and ruined corners is drawn where feet stand (up to 1.7 m off before), no more black patches at the foot of the rocks. Claudov: both boats have a real wheelhouse, no slot between the floors of the housing block, the gate arm is up over the way out, forklift loads are solid, no marksman beside the fuel tanks. The range and the five camps needed nothing. All 11 starts get out. Test: `test-loya-u34-solid.mjs` | 60*, 82*, 66*, 98i to 98m5 | U30 to U33 have shown what to look for | L |

## Wave 5: the war, played properly

| Card | What it does | Done when | Files | After | Size |
|---|---|---|---|---|---|
| **U40 A stand-in who plays like a person** | **Done, on beta 30 Dec.** `play-person.js` (`PLAYER=person` in play-odds), three skills, test-play-person. 117 of 176 raids won at full damage against 67 of 174 for the old one; better on 18 of 22 kinds, level or one raid behind on the four easy ones. Report: STAND-IN-2026-12-30.md. For U41: the good player does not yet win more than the average one (12 and 13 of 20) | Beats the old one on every kind of raid at full damage, with believable times and kills | tools/dev/loya/play-bot.js, play-odds.mjs | nothing | L |
| **U41 The odds of every raid, again** | All kinds of raid, 24 each, with U40 at three skills: after the squad repair, the Mosin's knockdown, the moved starts and the easier large battles **Done 1 Jan 2027** ([RAID-ODDS-2027-01-01.md](RAID-ODDS-2027-01-01.md)): 440 raids; a novice won 51 of 88, an average player 61, a good one 72. Two sets behind a developer row, off: easier 71 of 88, harder 57. Patrol post and armoured column are lost by everybody (2 of 12 each) | New odds report beside the old. Numbers in the game unchanged; one tested set of easier and harder numbers ready behind a switch for Vincent | RAID-ODDS report, WHATIF sets | U40 | L |
| **U42 Three whole wars at full damage** | From a new save to the ending: a careful player, a loud one, and one who loses the camp twice. With large battles, save slots, recovery raids, scouting and defences **Done 1 Jan 2027** ([THREE-WARS-2027-01-01.md](THREE-WARS-2027-01-01.md)): one won on day 18, two lost by the rules, no error; one wrong message repaired | Three campaigns finished or properly lost, with no dead end, no error and no wrong report | fixes where found in island/ | U40, U01 | L |
| **U43 The simulator catches up** | Teach `campaign-sim.mjs` the large battles, the lost war and the new odds, then check length, deaths, promotions and how often the fun parts happen **Done 1 Jan 2027** ([CAMPAIGN-SOAK-2027-01-01.md](CAMPAIGN-SOAK-2027-01-01.md)): `ODDS=` plays with the measured chances; 480 campaigns, no dead end, 5 to 22 hours a war; the large battle for holding a town is hardly ever met | New soak report; rules no simulated player ever meets are listed | tools/dev/island, CAMPAIGN-SOAK report | U41 | M |
| **U44 The first hour, minute by minute** | Ten first hours by the stand-in with every prompt logged: when each lesson comes, what is said while the player can't read it, how long nothing happens, whether the first promotion can arrive **Done 1 Jan 2027** on two first hours (seven raids) instead of ten, by the stand-in who plays like a person (`PLAYER=person PROMPTS=1 play-campaign.mjs`). Fixed: the line with the way out jumped between two exits and four directions up to three times a second; "Search the one who fell" stood there during the firefight, and now waits until nobody has you in his sights. No lines over each other, never more than 29 s without a word, and the first promotion came after the third raid both times. Radio lines are still cut by the next call (U25) | Timeline picture; prompts that overlap, come late or lie are repaired | 97d, 97e, 99i-met, first-hour.js | U40 | M |
| **U45 The first battle on every road** | The convoy, armoured column, patrol and fuel convoy: vehicles that stop short, turn on the spot, or are destroyed before they do anything; rockets and mines on each. The driving truck is a plain box beside the parked army truck: give it the same body. **Done 30 Dec, on beta, not yet played by a person.** Before: on each convoy road 7 of 20 raids left vehicles off the map, when the column was seen or mined early; no fault in 120 town raids or 4 patrols. Now the column drives on until its turrets are on the map, and a burning vehicle rolls to the verge so the rest get past. Tool: `road-audit.mjs`. Not in the audit: the vehicle of the town defences, and Station street, where it only stands | Twenty runs a road with no stuck vehicle; one truck, driving or parked | 97*, 99g | nothing | M |

## Wave 6: everything together

| Card | What it does | Done when | Files | After | Size |
|---|---|---|---|---|---|
| **U50 The full run after each wave** | One thread owns the full suite: runs it when a wave closes, finds the change that broke it, sends it back or fixes it | Green number per wave in this file | tests | each wave | M |
| **U51 Bug hunt with the new things** | The random player on every screen and kind of raid, with random gun builds, on saves from early to late war **Partly done 1 Jan 2027:** 88 raids of every kind by the person-like stand-in, a new random gun build in his hands every 25 s (`random-builds.js`): no game error, 60 won (61 with his own gun). `test-loya-random-builds.mjs` fires and reloads 150 builds. Left: the random player on every screen, saves from late in the war | 100 raids without an error; report | what it finds | waves 2, 3 | L |
| **U52 Four hours without a reload** | Raids, camp, range, large battles and the island in one sitting: memory, speed, sound and saves at the end as at the start **Memory done 1 Jan 2027:** sixteen raids and camp visits in one tab (`ROUNDS=3 evening.mjs`): after the second evening 85.8, 84.8, after the third 84.1, 84.4 MB of objects for the same maps, pictures and sound the same to the megabyte, no listener more. Left: speed at the end against the start (the cloud machine was busy with other runs) | Numbers at each half hour, flat | 89l, 90 | U03, U05 | M |
| **U53 Lighter to download** | Sounds are 35 MB of the source files, characters 17, textures 13. Doubled takes, sounds nobody can hear, over-large textures. Same ear, same eye | First raid downloads less than today's figure in `qa/dist-size.md`; picture and sound compared | build.py packs, tools/sfx | U17, U23 | M |
| **U54 Other browsers and screens** | Chrome, Edge and Firefox on Rocinante, 1080p to 4K, Low to High, muted: starts, plays a raid, keeps its save | Table of what works; faults fixed | what it finds | U02 | M |
| **U55 The public slice again** | The slice mode with the new AK, gloves, parts and maps; nothing of the campaign shows **Done 1 Jan 2027:** `test-slice-loop.mjs` on all eight maps, menu to extraction, summary, level-up, a second raid; `test-slice.mjs` green in the full run | All eight maps to extraction | 90d | waves 2, 4 | S |
| **U56 Dress rehearsal for going live** | Everything in the go-live steps except the last one: full run on the exact commit, changelog, licence check, old saves, page tags. `main` is not touched | "Ready" with the commit named, or the list of what is not | changelog, docs | U50 to U55 | M |
| **U57 One page to look at** | After each wave: one page with that wave's pictures, before and after, in the order they matter, so Vincent can look for five minutes instead of opening twenty threads | One link a wave | project files | each wave | S |

## What can run side by side

Start with these eight. They share no files with each other or with the two running threads:

1. **U01** full test run
2. **U02** Rocinante, the only one allowed there
3. **U40** the stand-in player, because all of wave 5 waits for it
4. **U04** three unexplained faults
5. **U20** the twelve abilities
6. **U23** bodies in every pose
7. **U30** maps, first set
8. **U31** maps, second set

Then, as places free up: U05, U32, U33, U25, U45, U26. U03 follows U04 (both read 40*). U22 follows U30 to U33 map by map, U21 follows U04,
U24 follows U23. When the AK is on `beta`: U10, then U13, U14, U15, U16 and U18, one after another where they share 18* or 52*. U11 needs both the
gloves and U10; U12 follows it.

## Needs Vincent, so not in any card

Nothing above waits for these.

- **U60, for later: more AK barrel types.** Vincent, 30 Dec 2026: "add to roadmap for later - more AK barrel types; ask vincent for references,
  this is only a rough mockup". Whoever starts it asks Vincent for references first. The mockup (project files,
  `liberation-of-yantis/references/2026-12-30_ak-barrel-rough-mockup.png`) shows a long tan railed handguard with slots over the barrel, a rail along
  the whole top, and a ported muzzle brake. The parts go in the "Barrel" slot (18ga), drawn as closed shapes like the wooden handguards (18gd).
- Playing it: how hard and how good it feels. The numbers in U41 are prepared for that evening.
- Wholly new systems: raids that cost campaign time, torches or night vision, small fights settled from the map.
- Marezha's own map; Oros, the river bridge, Kastri and the village as Quick raids.
- Yantov: when it can be freed, and the Suburbs, the hardest district. HQ's reinforcement squads also find no hidden way into the Suburbs and
  the Old Town; giving them one makes both harder.
- A reason of its own for a supply raid.
- The larger rewrites from the code review.
- Voices: his own takes for pain and spotting (S19), and ElevenLabs credits for allies and soldiers.
- Going live, and whether search engines may find it.
- Difficulty (RAID-ODDS-2027-01-01.md): keep the numbers or make the easier set the standard; the patrol post and the armoured column easier, or named as the hard ones.
- When the camp falls it moves to another freed place, also one the Occupier strikes at next: in a whole war played on 1 Jan the second
  camp (Marezha) fell a day and a half after the first and ended the war. Should it choose a place nobody marches on?
- After a long defeat all six saves offered are from the last few days: keep one from before the first camp fell?
- From the work of 1 Jan 2027: the look of the Workbench button and its list; how many gun parts lie in a raid (about six, a good one in three raids
  of four); far gunshots getting quieter with distance, by ear; the class cards, where 49 abilities do something else in a raid than they say
  (change the words or the raid); the Honey Badger, drawn with a suppressor but loud; the revolver's own sound.
  **Settled the same day by Vincent's plans ([ROADMAP.md](ROADMAP.md), top):** parts in a raid go down to 1 or 2 for your gun and 1 or 2 others (ZN2), and the Honey Badger retires (FG1).

## Results

| Wave | Full run | Page to look at | Closed |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |
| 4 | | | |
| 5 | | | |
| 6 | | | |
