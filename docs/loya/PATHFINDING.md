# P1: soldiers that never get stuck (Vincent, 24 Dec 2026)

> "pathfinding is a concern in this build, enemies and allied AI gets stuck on the map a lot. Prepare a detailed plan to improve all aspects of
> pathfinding as P1 priority, then execute"

This improves the engine's own path network and steering (`03-nav.js`, `07b-tactics.js`, `07e-humain.js`); it does not replace them.

## How it was measured (beta c5240665)

- `node tools/dev/loya/nav-links.mjs <maps>` walks a soldier's body along every link of the path network and along hundreds of routes on an empty map.
- `node tools/dev/loya/nav-audit.mjs <maps> walk|follow|fight|battle` watches every soldier of a real raid or large battle and lists where men wanted to walk and got nowhere.

## What goes wrong

| # | Cause | Seen |
| --- | --- | --- |
| 1 | **Shortcuts ignore the width of a body.** Routes are straightened along a line without thickness, so they brush wall ends, crates and the sides of ramps, and the man runs into the corner. He then asks for a route and gets the same one | On empty maps: Centre 32 of 570 routes, Marezha 15 of 309, Suburbs 17 of 594, Station 15 of 580 |
| 2 | **Some links cannot be walked**: a rise on a slope or sandbags that is higher in one step than a man can take | 81 on the forest road, 55 on Elatos, 49 on the convoy pass |
| 3 | **Things placed for the raid close narrow ways**: crates, the post's speaker, sandbags, parked vehicles. The network keeps more room round them than a body needs | Suburbs battle: the speaker shuts two men in an alley for the whole fight; a crate in a doorway cuts off a room |
| 4 | **Goals nobody can reach.** Tactics choose places behind such an obstacle; without a route the man stands, asks again every frame and stands | Suburbs battle: 2,323 of 8,914 requests failed |
| 5 | **Men who are where they should be ask for a new route every frame** (about 280 a second in the column battle): wasted processor time, and they shuffle | Column, Suburbs |
| 6 | **Getting free is weak**: the same moves are tried in the same place; a man on top of a crate or in a gap without network points finds no way back | 78 s on a ramp at the river, 11 s on Elatos |
| 7 | **Crowds**: men who meet in a doorway push against each other head-on | Large battles |

## The plan

| Step | What | Done when |
| --- | --- | --- |
| PF1 | Shortcuts are tested with the width of a body, including ramp sides and steps | No route on an empty map ends at a wall |
| PF2 | Links are checked with the game's own body movement when the map loads; those that fail are dropped | No link holds a body |
| PF3 | Raid objects: room for a body, not more; an object that closes a way is moved aside or does not block | No raid object cuts off part of a map |
| PF4 | No route: go to the nearest point that can be reached, and pause before asking again; posts and tactics choose places that can be reached | Failed requests under 1 % |
| PF5 | A man who is in place holds, without a new route | No request every frame |
| PF6 | Getting free: a route that avoids the place, step down from crates, wider search for a way back | Nobody held longer than 3 s |
| PF7 | The network remembers where men got stuck for a while and routes others round it | |
| PF8 | Men who meet pass on opposite sides, and one gives way in a narrow place | |
| PF9 | Vehicles: a route blocked by a vehicle that has stopped is planned again at once | |
| PF10 | Allies: keep up with a running player, catch up sooner when cut off | Nine times out of ten within 15 m |
| PF11 | Both tools become tests in the full run, so new maps and objects cannot bring it back | |

## Result (24 Dec 2026)

PF1 to PF11 are built. Same tools, same maps, before and after:

| | Before | After |
| --- | --- | --- |
| Links a body cannot walk | up to 81 a map | 0, except 4 on the convoy pass and 1 at the roadblock |
| Routes that hold a body, empty map | Centre 32 of 570, Suburbs 17 of 594, Station 15 of 580, Marezha 15 of 309 | 0, except 1 of 418 on Simoun |
| Longest anybody was held | 78 s | 1.5 s in raids, 3.8 s in a two-minute Suburbs battle |
| Failed route requests, Suburbs battle | 2,323 of 8,914 | 0 of 1,149 |
| Route requests a second, column battle | about 280 | about 160, most of them answered without a search |
| Allies, nine times out of ten within | 15.5 to 26.7 m | 12.6 to 17.3 m |

Where things are:

- `03-nav.js`: links and shortcuts tested with a body (`efcNavSweep`, `efcNavAside`), places to avoid for 15 s (`efcNavJamAt`), nearest place that can be reached (`efcNavNearest`), route shut by a new object (`efcNavPathShut`).
- `07-bots.js` `setPath`, `07e-humain.js` (getting free, stepping down, gaps), `07b-tactics.js` (passing each other, planning again).
- `40n-efc-loya-free-start.js`: at the start of a raid, crates that shut a room move up to 1.25 m and men who are shut in start beside it. New code that places an object asks `efcBoxShuts(box)` first. Marksmen on roofs stay shut in on purpose.
- Test: `tools/dev/efc/test-loya-paths.mjs` (full run). A new map: run `nav-links.mjs` and `nav-audit.mjs` on it.

Second round, the same day:

- Guards hold their posts. A man sent to a post on foot now stops there and stays 6 to 14 s, as the Occupier rules always asked (the hold never started). At Marezha, undisturbed, guards stand 54 % of the time (3 % before). A man who sees an enemy does not start a hold.
- The rows on allies above were measured with a leader who ran 8.1 m/s, faster than any player. With a leader at a player's 6.9 m/s, allies are within 12.7 m nine times out of ten at the river checkpoint, 11.4 m at the roadblock and 11.2 m on the convoy pass (14.2, 12.5 and 11.8 before they started running by themselves).
- Raids did not get harder. The stand-in player (`play-odds.mjs`, eight kinds by day, one and four allies) won 33 of 79 with guards who hold and 23 of 79 without; damage taken 127 and 130. Chance alone could give that gap (about 1 in 10), so read it as "not harder", not as "easier".
- Tests that asked every guard to walk 30 m a minute now ask 10 m; the checks for men who are stuck are unchanged.
- Stair notches: a missing floor corner is looked for at 30, 40, 60 and 70 % of a slanting step.
