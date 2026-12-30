# Handbook and loading tips audit (30 Dec 2026, G56)

Every entry of `EFC_HANDBOOK` (51 entries in `src/efc/88d-efc-loya-handbook.js:7-63` plus 1 pushed entry, `Minefields`, in `src/efc/97n-efc-loya-minefields.js:222` — **52 total**) and every loading tip in `#loyaTips` (`shell.html:2891` — **33 total**) checked against current code on `beta` (`0c452bc1`).

## Summary

- **Handbook entries (52):** 43 True · 8 Partial (missing important conditions, caps, or post-22 Dec rules) · 1 Not true (`Volunteers`: says "up to three... more when its people are with you", actual is 1/2/3/0 by mood).
- **Loading tips (33):** 31 True · 2 Partial (tip 26 thunder duration/effect; tip 10 rest wording misses rebuilding-camp exception).
- **Undocumented player-facing systems:** 9 systems with no standalone handbook entry (listed below with exact `file:line` proofs and proposed short entries).

## Handbook entries (52)

| Group | Title | Verdict | Proof (`file:line`) | Discrepancy & proposed text |
| --- | --- | --- | --- | --- |
| In a raid | Winning a place | True | `src/efc/91e-efc-loya-objective.js:1-8`; `island/loya/raid-report.js:80-83` | Accurate. |
| In a raid | Supply raids | True | `src/efc/91f-efc-loya-cache.js:3-14`; `src/efc/20-efc-items.js:27` (`med_kit` is named `Trauma kit`) | Accurate. |
| In a raid | Extras | True | `src/efc/99h-efc-loya-extras.js:1-20` (`xp: 40` each) | Accurate. |
| In a raid | Getting out | True | `src/efc/10-efc-raid.js`, `src/efc/22-efc-stash.js` | Accurate. |
| In a raid | One key for what is in front of you | True | `src/efc/10-efc-loya-use.js:11,24`; `10-efc-raid-takedown.js:174` (10); `50-efc-ui-downed.js:85` (30); `50-efc-ui-raid.js:207` (40); `96d-efc-loya-radio-cut.js:172` (50); `97b-efc-loya-rpg.js:242` (60); `98b-efc-loya-ally-orders.js:102` (90) | Accurate priority order (`takedown` 10, `stab` 20, `revive` 30, `search` 40, `radio` 50, `rocket` 60, `orders` 90). |
| In a raid | Searching | True | `src/efc/50-efc-ui-raid.js:148,204,207` (`searchTime` default `2 s`) | Accurate. |
| In a raid | Wounds | True | `src/efc/20-efc-items.js:27`; `src/efc/97n-efc-loya-minefields.js` | Accurate. |
| In a raid | Rounds left | True | `src/efc/88d-efc-loya-handbook.js:97` (`reload`) | Accurate. |
| In a raid | Slow-mo | True | `src/efc/78-efc-slowmo.js:20-24` (starts at rank 1: 0.8x, 2 s, 35 s refill) | Accurate. |
| Fight like an insurgent | Silent takedown | True | `src/efc/10-efc-raid-takedown.js:174` | Accurate. |
| Fight like an insurgent | Listening | True | `src/efc/88d-efc-loya-handbook.js:97` (`w1`); `src/efc/96d-efc-loya-radio-cut.js:9` | Accurate. |
| Fight like an insurgent | Cutting their radio | True | `src/efc/96d-efc-loya-radio-cut.js:4-13` (`hp: 150`, `hold: 2.5 s`) | Accurate; shells and drones already in the air still arrive (minor detail). |
| Fight like an insurgent | Mines | True | `src/efc/97n-efc-loya-minefields.js:9-17`; `src/efc/97i-efc-loya-mines.js` | Accurate. |
| Fight like an insurgent | Night, fog and rain | **Partial** | `src/efc/96b-efc-loya-night.js:5,12`; `src/efc/96c-efc-loya-weather.js:40-41` (`cover: 3.5, drown: 0.5`) | Says thunder covers a shot or run "for about three seconds". Actual `cover` is **3.5 s**, and it **halves carry distance** (`drown: 0.5`, e.g. 60 m -> 30 m) rather than fully silencing. Proposed: `"A clap of thunder cuts the reach of shots and steps in half for about three and a half seconds: wait for it."` |
| Fight like an insurgent | Trees and leaves | True | `src/efc/88a-efc-loya-changelog-data.js:25` (sight blocked by crowns) | Accurate. |
| Fight like an insurgent | Armoured vehicles | True | `src/efc/97-efc-loya-vehicles.js:12,26`; `src/efc/45h-efc-loya-molotov.js:8-11`; `src/efc/97b-efc-loya-rpg.js:242` | Accurate (3 Molotovs burn out an APC/MRAP; smoke blinds gunner). |
| Your people | Orders | True | `src/efc/98b-efc-loya-ally-orders.js:102` | Accurate. |
| Your people | What they do by themselves | True | `src/efc/98e-efc-loya-ally-classes.js:1-13`; `src/efc/98p-efc-loya-ally-passives.js:1-70` | Accurate at high level; see `docs/loya/qa/2026-12-abilities.md` (G57) for exact per-ability behaviour. |
| Your people | Engineers | True | `src/efc/98o-efc-loya-ally-works.js:4-12` (`Dig in` 6 s / 3 m, `Bunker` 15 s / 4 m, `Clear mines` 6 m) | Accurate. |
| Your people | Grenades, charges and drones | True | `src/efc/98e-efc-loya-ally-classes.js:46-47`; `src/efc/98p-efc-loya-ally-blasts.js:11,293-303` (`jam: 30`) | Accurate (`Jam` lasts 30 s within 80 m). |
| Your people | A friend who is down | True | `src/efc/23a-efc-downed.js:10` (`reviveTime: 5`); `src/efc/98h-efc-loya-loss.js:4-5,16,19` (`downs: 2`, `gunTime: 1.5`) | Accurate. |
| Your people | Who does not come home | **Partial** | `src/efc/98h-efc-loya-loss.js:8-20` (`wipe: 1`, `never: ['player']`) | Accurate for normal raids, but omits that **a town or camp that held** only kills on the second fall (`98h:11`), and in a **large battle** fallen volunteers die at once (`98h:12`, `how: 'battle'`). |
| Your people | The camp by the fire | True | `src/efc/98i-efc-loya-home.js`; `src/efc/98m5-efc-loya-home-do.js:3-9,74,78` | Accurate (rack opens stash/loadout/workbench, beam reads names, map table / `M` returns, no time passes). |
| Your people | Stolen guns | True | `island/convoy/camp.js:65`; `island/loya/spoils.js` | Accurate. |
| Your people | Standard issue | True | `island/loya/standard.js:10` (`NEED = 8`); `island/convoy/camp.js:61` | Accurate. |
| Your people | Volunteers | **Not true** | `island/loya/moods.js:73` (`{shut: 0, afraid: 1, watching: 2, with: 3, ready: 3}`); `island/loya/allies.js:34-43` | Says `"up to three volunteers a week, more when its people are with you and none when its doors are shut"`. Actually `volunteersOf` is **0** (shut), **1** (afraid), **2** (watching), **3** (with/ready) — never more than 3! Proposed: `"A place that is free sends one to three volunteers a week depending on its mood, and none when its doors are shut. Take the band there to let them join, for one meal each. When you attack Yantov, freed places send fighters of their own, up to five."` |
| Your people | Large battles | **Partial** | `island/loya/large.js:15-31,82-85,108`; `src/efc/99ze-efc-loya-large.js:9,13,19,49` | Omits conditions: town-hold defence is only large from **Occupation response tier 3** (`large.js:23,82`), armoured column only if it includes a `humvee` (`large.js:83`), Yantov only when `left === 1 && !waitingFor.length` (`large.js:85`), attacks bring up to **2× reserves** (`large.js:27,108`), and **no recovery raid** follows a large battle (`99ze:9`). Proposed: add those exact conditions in one sentence. |
| Your people | Losing the camp | **Partial** | `island/shared/campaign/defence.js:17,75-95`; `island/loya/saves.js:11,13` (`OWN = 6`, `KEEP = {raid: 3, day: 5, back: 2}`); `island/loya/defeat.js:13-19` | Accurate on half stash, second overrun losing the war, and 6 own saves; says `"saves before every raid and at the start of every day"` — actually keeps the newest **3 raid**, **5 morning**, and **2 before-going-back/new-campaign** copies (`saves.js:13`). |
| The Occupier | Headquarters answers | True | `src/efc/96-efc-loya-escalation.js:47-60` | Accurate. |
| The Occupier | Squads that break | True | `src/efc/88a-efc-loya-changelog-data.js:960` | Accurate. |
| The Occupier | The runner | True | `src/efc/88d-efc-loya-handbook.js:41` | Accurate (pale smock, white helmet band, olive bag with white stripe). |
| The Occupier | The radio operator | **Partial** | `src/efc/96e-efc-loya-radio-operator.js:3,15,43` (`min: 5, two: 10, call: 4`) | Says `"two in a large one"` without the threshold: **1** from 5 men, **2** from 10 men (`96e:15,43`). Proposed: `"One man in a garrison of five or more, two from ten men, carries a radio..."` |
| The Occupier | Their music | True | `src/efc/97n-efc-loya-post-music.js:1-19` (`calm: 40`) | Accurate. |
| The Occupier | The machine gunner | True | `src/efc/96f-efc-loya-heavies.js:15,95,163-178` | Accurate. |
| The Occupier | The grenadier | True | `src/efc/96f-efc-loya-heavies.js:16,102,111,163-184` | Accurate. |
| The Occupier | They grow with you | True | `src/efc/99b-efc-loya-response.js:1-21` | Accurate. |
| The Occupier | Minefields *(pushed)* | True | `src/efc/97n-efc-loya-minefields.js:3-17,213,222`; `src/efc/98o-efc-loya-ally-works.js:9-11` | Accurate (added in `97n-efc-loya-minefields.js:222`). |
| On the island | Trade | True | `island/loya/moods.js:78` (`discountOf`: 5% off when warm) | Accurate. |
| On the island | How the towns feel | True | `island/loya/moods.js:12-37,68-82` (`risers: 2`, `defenders: {with: 3, ready: 4}`) | Accurate. |
| On the island | Convoys | True | `island/shared/campaign/cargo.js:34-43` (half of burnt vehicle's share salvaged) | Accurate. |
| On the island | The Orion patrol | True | `island/shared/campaign/contacts.js:32`; `island/shared/campaign/stances.js:20` | Accurate. |
| On the island | Quick raids | True | `island/loya/bridge.js:220-260` | Accurate. |
| On the island | News from their radio | True | `island/loya/bridge.js:318-319` (`newsHome`) | Accurate. |
| On the island | What a raid leaves behind | True | `island/loya/felt.js:9-13` (`radio: 24`, `fights: 1`, `heat: {loud: 10, quiet: 4}` — 4 < half of 10) | Accurate. |
| On the island | Rumours | True | `island/loya/rumours.js` | Accurate. |
| On the island | Scouting a town unarmed | **Partial** | `island/loya/scout.js:37` (`SCOUT_LASTS = 72`); `src/efc/99d-efc-loya-scout.js:23` (`start: 2`) | Accurate on 3 days and 2 s on Gamer Dad (`99d:23`), though note `start: 2` is for Gamer Dad and the player's first shot ends the grace immediately. |
| On the island | Prepared ambushes | True | `src/efc/99-efc-loya-prepared.js:15` (`wait: 30`) | Accurate. |
| On the island | Holding a town | True | `island/shared/campaign/territory.js:17` (`COUNTER_EVERY = 72`), `stances.js:11` (`PREPARE_HOURS = 2`), `moods.js:36` (`with: 3, ready: 4`), `src/efc/98d-efc-loya-defence.js:16` | Accurate (3 days between columns, 2 h prep, 3–4 defenders when with/ready, 0 when afraid). |
| On the island | The battle for Yantov | True | `island/loya/yantov.js:15` (`after: 'towns', raids: 4, hours: 24`); `island/loya/districts.js:7-15` (7 districts) | Accurate. |
| On the island | Your camp | **Partial** | `island/shared/campaign/defence.js:17,75-95`; `island/shared/campaign/stances.js:14,81` (`SCATTER_LOSS = 1 / 3`) | Accurate on 3 waves, half stash, and 1/3 scatter rounded down, but omits **the second overrun ends the war** (`CAMPS_LOST_MAX = 2`; cross-ref `Losing the camp`). |
| On the island | Caught in the open | True | `island/loya/camp.js:27-31`; `src/efc/98q-efc-loya-hilltop.js:13` (`prep: 30`) | Accurate. |
| On the island | They look for your camp | **Partial** | `island/loya/camp-hunt.js:22-42` (`gatherHours: 24`, `drawHours: 24`); `island/shared/campaign/defence.js:17` | Accurate on clues, delay-once, and 1-day march, but omits **the second overrun ends the war** (`CAMPS_LOST_MAX = 2`). |

## Loading tips (`shell.html:2891`, 33 tips)

| # | Tip | Verdict | Proof (`file:line`) | Discrepancy & proposed text |
| --- | --- | --- | --- | --- |
| 0 | Hold R in cover to check your magazine before stepping into an Occupier patrol. | True | `src/efc/88d-efc-loya-handbook.js:97` | Accurate. |
| 1 | Hold C to drop prone. Low profile and tighter fire keep rebels alive on open ground. | True | `src/efc/88d-efc-loya-handbook.js:98` | Accurate. |
| 2 | Tap T for slow-mo when contact breaks out, tap again to stop. It drains a bar that refills, so spend it in bursts. | True | `src/efc/78-efc-slowmo.js:20-24` | Accurate. |
| 3 | Hold H to patch wounds behind cover. Bleeding out leaves your kit on the street. | True | `src/efc/88d-efc-loya-handbook.js:14` | Accurate. |
| 4 | A post that sees you, or falls silent, is reported to headquarters. Be gone before the answer arrives. | True | `src/efc/96-efc-loya-escalation.js:47-60` | Accurate. |
| 5 | Every piece of kit you carry into a raid is at stake until you reach a way out. | True | `src/efc/22-efc-stash.js` | Accurate. |
| 6 | Ambush Occupier convoys on the pass and the forest road. Their crates arm the next rebels. | True | `island/shared/campaign/cargo.js:12-16` | Accurate. |
| 7 | Switch fire modes with B. Semi-auto saves scarce rounds when holding a ridge. | True | `src/efc/45f-efc-fire-modes.js:30`; `controls-doc.mjs` | Accurate. |
| 8 | Hold F to search fallen Occupiers and crates, then pull out before reinforcements arrive. | True | `src/efc/50-efc-ui-raid.js:204,207` | Accurate (key topic added in G55). |
| 9 | Lean around corners with Q and E. Never give a checkpoint sentry your whole chest. | True | `src/efc/88d-efc-loya-handbook.js` / `controls-doc.mjs` | Accurate. |
| 10 | Rest wounded rebels in any place the Occupier does not hold. A fighter who dies is gone for good. | **Partial** | `island/shared/campaign/defence.js:6,15`; `island/map/campaign-ui.js:657` | True for resting, though a newly moved camp rebuilds for `72 h` (`REBUILD_HOURS`, no trade or kit changes meanwhile). |
| 11 | Yantis is won place by place. Take the villages and towns, then go for Yantov. | True | `island/loya/yantov.js:15` | Accurate. |
| 12 | Hold F to give your allies orders. Point at one of them first to tell only that one. | True | `src/efc/98b-efc-loya-ally-orders.js:102` | Accurate. |
| 13 | A friend is down? Hold F beside them. Whoever you leave behind dies there. | True | `src/efc/50-efc-ui-downed.js:85`; `src/efc/98h-efc-loya-loss.js:6` | Accurate. |
| 14 | Hold X to lay a mine on a road or in a doorway. Stand clear, the blast can hurt you too. | True | `src/efc/97i-efc-loya-mines.js`; `controls-doc.mjs` | Accurate. |
| 15 | Hold 1 to listen. Their radio turns into English, and enemies nearby show through walls. | True | `src/efc/88d-efc-loya-handbook.js:19,97` | Accurate. |
| 16 | Destroy their radio set and headquarters sends nobody else. Shoot it, or hold F beside it to cut it quietly. | True | `src/efc/96d-efc-loya-radio-cut.js:4-13,172` | Accurate. |
| 17 | They see less far in the dark, in fog and in rain. Rain also covers your steps. | True | `src/efc/96b-efc-loya-night.js:5,12`; `src/efc/96c-efc-loya-weather.js:23` | Accurate. |
| 18 | Three Molotovs burn out an armoured vehicle. Smoke blinds its gunner. | True | `src/efc/97-efc-loya-vehicles.js:12` | Accurate. |
| 19 | Clear the post you came for, then get out alive. Leave early and the place stays theirs. | True | `src/efc/91e-efc-loya-objective.js:1-8` | Accurate. |
| 20 | Every gun you carry home can arm the next fighter. | True | `island/loya/spoils.js` | Accurate. |
| 21 | Stop the convoy, but spare the truck. Burn it and half of the closed crates are lost. | True | `island/shared/campaign/cargo.js:34-43` | Accurate. |
| 22 | A beaten squad runs for the next post. Be there first. | True | `src/efc/88a-efc-loya-changelog-data.js:960` | Accurate. |
| 23 | Forgot how something works? Settings, Handbook explains it all. | True | `src/efc/88d-efc-loya-handbook.js:94` | Accurate. |
| 24 | The soldier with the tall antenna and the orange tag calls headquarters. Stop him before he is done and nobody comes. | True | `src/efc/96e-efc-loya-radio-operator.js:3,15` | Accurate. |
| 25 | A man in a pale smock who runs from a fight is fetching the next post. Stop him on the way and nobody comes. | True | `src/efc/88d-efc-loya-handbook.js:41` | Accurate. |
| 26 | A clap of thunder covers a shot or a run for about three seconds. Wait for it. | **Partial** | `src/efc/96c-efc-loya-weather.js:40-41` (`cover: 3.5, drown: 0.5`) | Duration is `3.5 s`, and sound carry is **halved** (`drown: 0.5`), not muted completely. Proposed: `"A clap of thunder halves the reach of shots and steps for about three and a half seconds. Wait for it."` |
| 27 | If you cannot see through the leaves, neither can they. Shots still go through. | True | `src/efc/88a-efc-loya-changelog-data.js:25` | Accurate. |
| 28 | At dawn and at dusk they see a little less far than by day. | True | `src/efc/96b-efc-loya-night.js:12` (`0.8×`) | Accurate. |
| 29 | Their supply cache is big. Make room in your pack before you open the crate. | True | `src/efc/91f-efc-loya-cache.js:3,10` (`size: [4, 3]`, `w: 12`) | Accurate. |
| 30 | Goals marked optional never decide a raid. Each one you do pays experience. | True | `src/efc/99h-efc-loya-extras.js:1-9` (`xp: 40`) | Accurate. |
| 31 | The Orion patrol walks the road and turns back at the end. Let it pass, then strike first. | True | `island/shared/campaign/contacts.js:32` | Accurate. |
| 32 | Red and white tape means mines. Go round it, or crouch and hold X to lift one. | True | `src/efc/97n-efc-loya-minefields.js:9,177,213` | Accurate (key topic added in G55). |

## Player-facing systems with no handbook entry

| System | Proof (`file:line`) | Proposed short handbook entry |
| --- | --- | --- |
| **Pause and leaving a raid** | `src/efc/99k-efc-loya-pause.js:8-89` | *"Pause (`{=P}` or `{=Esc}`) stops a solo raid completely, as do tabbing away and Click to play. Leaving a campaign raid from the pause menu loses what you carried and leaves anyone still down behind; the menu names who dies before you confirm."* |
| **Mosin knockdown** | `src/efc/18i-efc-loya-mosin.js:78` (`knock: 0.85`); `src/efc/79-efc-stagger.js:16,29,72-88` | *"The free Mosin-Nagant hits hard enough to knock an enemy flat on most body shots (less often on a Shield Warden), giving you time for a second shot. Your allies' Mosins follow normal stagger odds."* |
| **Workbench and gun parts** | `src/efc/50-efc-ui-workbench.js`; `src/efc/18i-efc-loya-guns.js`; `src/efc/18p-efc-loya-allguns.js:55`; `src/efc/22-efc-stash-mods.js:57` | *"Every gun on the firing range takes parts at the workbench (from the Hideout, the camp gun rack, or the Rebel band panel). Parts you carry out of raids fit any gun whose slots accept them."* |
| **Saves and defeat recovery** | `island/loya/saves.js:11,13`; `island/loya/saves-panel.js`; `island/loya/save-rescue.js`; `island/loya/defeat.js:13-19` | *"Rebel band holds your six own saves plus automatic copies (newest 3 before raids, 5 mornings, 2 before replacing a campaign). Going back keeps your current campaign as a copy and leaves your hideout stash alone. After a lost war you can still go back to an earlier save or start fresh."* |
| **Recovery raids** | `src/efc/40d-efc-recovery.js:10` | *"If you fall on an ordinary raid, a recovery raid lets you go back in with a free kit to loot your body. Enemies you killed stay dead, but extra squads patrol around your gear."* |
| **Looted ammunition** | `src/efc/10-efc-raidkit.js`; `island/loya/bridge.js` (`8efe6622`) | *"Spare rounds you loot and carry out of a raid are kept as ammunition when you get home."* |
| **Firing range, Kaiser Cat and tuning board** | `src/efc/66-efc-range.js`; `src/efc/66-efc-range-tune.js` | *"The firing range lets you test every gun and mod without risking your campaign. Talk to Kaiser Cat or open the tuning board to adjust targets and arena settings."* |
| **Occupation response tiers** | `src/efc/99b-efc-loya-response.js:1-21` | *"As you free places, the Occupation response steps through Routine Patrols, Active Search, Containment and Suppression. Higher tiers bring faster reactions, heavier specialists, more minefields, and tougher headquarters answers."* |
| **Carrying no gun (empty hands)** | `src/efc/98r-efc-loya-ally-gear.js` / empty-hands check (`G49`/`G53`) | *"If you deploy without a primary weapon or sidearm, you go in unarmed and see a warning when you try to fire. Check your loadout before clicking Ready up."* |
