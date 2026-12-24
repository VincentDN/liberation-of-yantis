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
