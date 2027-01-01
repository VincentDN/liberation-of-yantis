# P5: co-op raids for up to three players (Vincent, 1 Jan 2027)

> "Yes build a plan for co-op up to three players. Plan only for now, to be filed to roadmap as P5"

**Plan only. No card below starts before Vincent says go.** Until then the rule in `AGENTS.md` stands: LoYa is solo, multiplayer entries stay hidden.

**Port, never reinvent:** co-op uses the lobby, squads, revive and shared loot that came with Claudov (`src/09c-net.js`, `35-efc-netlobby.js`,
`23a-efc-downed.js`, `30-efc-world.js`). What is new is teaching LoYa's own systems, all built for one player, that there are three.

## What works today (checked 1 Jan on `beta` 5c4f010b, headless)

One player's game is the host: it runs the enemies, the loot and the clock. The others join with a five-letter code.

| Tried | Result |
| --- | --- |
| The old two-player checks (lobby, loot, squads, shield, slow-mo, voices, weapon check, magazine check) | Pass. Most already run in the full suite, which was green on `cfb84a2d` |
| `test-downed-net.mjs` (down and revive) | Passes too (1 run). It is still left out of `run-all.sh` as flaky, although it was repaired on 22 Dec |
| **Three players** in one squad, on Claudov and on the village map (a throwaway script, 1 run each) | All three reach the raid, are allies, and see the same number of enemies and boxes. One goes down and all three see it. No page errors |
| A guest leaves | The raid goes on for the others |
| **The host leaves** | The guest is thrown to the main menu with no raid summary. Only lobbies on a game server hand over to another player, and LoYa has no server |
| Where they start | **Bug:** all three stand on exactly the same spot |
| Traffic | About 1.5 KB per update with 6 or 7 enemies, at most 15 updates a second: some 25 KB/s to each guest. It grows with every soldier |

**Not tried:** a real internet connection (the tests use a stand-in inside one browser), frame rate with three players, and whole raids to extraction.

## What is missing

| Gap | Why |
| --- | --- |
| Campaign raids do not exist online | The operation, its goal, allies, time of day, weather, HQ's response, lasting deaths and results all switch off when the match is online (29 `*loya*` files test `MATCH.online`) |
| Allies would be enemies | Online, every soldier the host runs is made a Warden (`netBotOn`) |
| LoYa's own things are not sent to guests | Mines, minefields, vehicles, the RPG and gunship have no network code. Enemy choices often look only at "the player" (`PL.ent`), which is the host |
| No way in | The lobby entry is hidden, and the screen has four rival squads |
| Connecting depends on others | Without a server of ours it uses PeerJS's free public service, which promises nothing. Players connect directly, so they can see each other's IP address |

**A head start:** the second core for large battles (`99zx` to `99zz`) already treats the page as "a player who joined" and describes vehicles, rockets, drones and
goals in small messages. CO6 reuses those descriptions. Running co-op and the second core together is not part of this plan.

## How it would play

These are proposals. The three marked **Vincent** are his to pick before the stage that needs them.

- **One squad of up to three, no rival players.** Friends by invite link only: no public list, no accounts, no matchmaking.
- **Players take ally places.** A raid has five places on our side: with three players, up to two allies come along. Volunteers stay extra.
- **Going down** works as now: a friend has 30 s to hold F. Out of the raid means watching the others until it ends.
- **Each player leaves with what they carry.** The raid ends when everybody is out, dead or out of time.
- **The pause menu does not stop the raid**; slow-mo stays off, as it is online today.
- **Vincent, before stage 2: whose war is it?** Recommended: the host's. The place falls on the host's island; guests play their own rebel and take loot and XP home to
  their own campaign. Alternative: guests play fighters of the host's band and take nothing home (simpler, but nothing to keep).
- **Vincent, before stage 2: can a guest's rebel be wounded or die for good in a friend's war?** Recommended: wounded yes, lost for good no.
- **Vincent, before CO2: our own small relay server or the free service?** Recommended: start on the free service, and decide from what CO2 measures. A relay hides
  IP addresses and gets through strict networks, but is something to run and pay for. The relay client is in the game; its server code is not in this repository.

## The cards

S, M and L are sizes, not dates. Every card keeps solo raids exactly as they are; co-op stays behind a developer switch until Vincent opens it.

### Stage 1: a Quick raid with two friends

| Card | What | Done when | After | Size |
| --- | --- | --- | --- | --- |
| CO1 Three-player test rig | `net2.mjs` opens three pages; the three-player run above becomes a check; `test-downed-net` goes back into the suite; messages are delayed and dropped on purpose | Three players, 150 ms delay and 2 % loss, green ten times in a row | go | S |
| CO2 Connect for real | Two and three PCs on different home networks: does it connect, how long does it take, what delay. Plain words when it fails | A table of real connections, and the server question ready to answer | CO1 | M |
| CO3 The way in | "Play with friends" under Quick raid: one squad of three, invite link, map, day or night, ready. Claudov's menu look, English. The `beta` and live sites cannot mix | A friend goes from the link to the raid without help | CO1 | M |
| CO4 Start, leave, end | Three separate starting spots; the host leaving gives every guest a summary and what they carry; a dropped guest can come back to the same body; watching when out | Every way to leave a raid ends in a right summary, on each side | CO1 | M |
| CO5 LoYa's raid for three | Night and weather for everybody, allies as allies, and who gives them orders (the host; a guest's allies if the host is out). Enemies look at all three players, not only the host | Each of the eight Quick raid maps played to extraction by three automatic players | CO3, CO4 | L |
| CO6 LoYa's own things for three | Runner, heavy soldiers, radio set and operator, mines and minefields, molotov, rockets, gunship, vehicles: the host decides, guests see and can hurt them | One check per thing: a guest sees it, is hurt by it, and can destroy it | CO5 | L |
| CO7 Hard enough for three | The raid odds tool with one, two and three players; enemy numbers by players, not only allies. Numbers stay a proposal until Vincent has played | Three average players win about as often as one player with four allies today (36 of 44) | CO6 | M |

**Gate 1:** Vincent plays three Quick raids with two friends on real connections. Stage 2 starts only if that is fun.

### Stage 2: the campaign together

| Card | What | Done when | After | Size |
| --- | --- | --- | --- | --- |
| CO8 The host's operation reaches the guests | The island's operation (goal, place, hour, weather, response, allies) goes to the lobby; "Invite friends" on the operation screen | Roadblock, checkpoint, patrol post, village, town and fort: same goal and same result for all three | Gate 1, Vincent's pick | L |
| CO9 Results for each player | The host's island gets the won or lost place once; each guest's campaign gets only their loot, XP and wounds. Nothing counts twice after a lost connection or a reload | Every ending, for host and guests, leaves correct saves; old saves untouched | CO8 | L |
| CO10 The special missions | Town and camp defence, convoys, prepared ambush, then Yantov's seven districts. Each is its own piece of work | Each played to the end by three automatic players | CO9 | L |
| CO11 Smooth for three | Frame rate and traffic on real PCs in the heaviest raids; fewer updates for far soldiers if needed | Host keeps the 60 fps target; a guest needs at most 100 KB/s | CO10 | M |

**Gate 2:** Vincent and two friends free a town together, and each finds the right things in their own campaign afterwards.

### Left out

The four large battles, scouting a town unarmed, the first-hour lessons, the camp you walk through, the firing range, player against player, voice chat, more
than three players, phones, and handing the raid to another player when the host leaves (it needs a server).

## Risks

| Risk | Answer |
| --- | --- |
| Every new solo system makes co-op more work | Once stage 1 starts, each new card says what a guest sees |
| It breaks solo | The full solo suite runs on every co-op card; the switch stays off |
| Cheating | Accepted: friends by invite only. The shooter's own game decides its hits |
| A weak PC as host | CO11 measures it; the lobby can advise the strongest PC to host |

The first thing to do on a go is CO1, then CO2: small, and they show early whether connecting is good enough to build the rest on.
