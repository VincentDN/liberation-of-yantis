# Class ability audit (30 Dec 2026, G57)

Audited all **88 abilities across 44 classes** (45 active, 43 passive) in `island/band/troops.js` using `tools/dev/loya/ability-audit.mjs` against actual executable consumers in `src/efc/` (`98e`, `98g`, `98o`, `98p-ally-blasts`, `98p-ally-passives`, `98u`) and active LoYa island code (`island/loya/`, `island/shared/campaign/`, `island/map/`).

Note: `island/convoy/abilities.js` is Partisan's unused tactical sim (only tests import it in LoYa), and the single active island string hit (`island/loya/perks.js:9`, `'Pack mule'`) is the **player's perk** sharing the same name as the Heavy Fighter ability.

## Summary

- **Works as written:** 37 abilities (code matches the card's promise closely).
- **Works differently:** 49 abilities (active/passive runs in raids, usually via `98p-efc-loya-ally-passives.js` or simplified raid logic, so numbers, conditions, or effects differ from the card text).
- **Does nothing:** 2 abilities (`Scavenger` and `Light touch`, both marked `raid: false` and already disclosed on their cards).
- **Total:** 37 + 49 + 2 = **88**. Which cards to rewrite and which raid mechanics to deepen is **Vincent's choice**.

---

## 1. Works as written (37)

| Class | Ability | Card text | Proof (`file:line`) |
| --- | --- | --- | --- |
| volunteer | Hardy | +10 health. | `src/efc/98p-efc-loya-ally-passives.js:46` (`hp: 1.1` on 100 HP) |
| fighter | Rifle drill | Reloads 15% faster. | `src/efc/98p-efc-loya-ally-passives.js:67` (`reload: 0.85`) |
| fighter | Take cover | Drops into the nearest cover in reach; suppression builds 20% slower while in it. | `src/efc/98u-efc-loya-ally-moves.js:51,57` (`slow: 0.8`) |
| heavy | Armoured | Takes 15% less damage; moves 10% slower. | `src/efc/98p-efc-loya-ally-passives.js:46,59` (`taken: 0.85, speed: 0.9`) |
| guerrilla | Covering fire | Fires a suppressing burst at a point; enemies there are pinned 2 s longer. | `src/efc/98e-efc-loya-ally-classes.js:64,185` (`after: 2`) |
| machinegunner | Beaten zone | Every burst suppresses 30% wider. | `src/efc/98e-efc-loya-ally-classes.js:75,116` (`supp: 1.3`) |
| heavygunner | Hose down | Ten seconds of sustained fire; every enemy in the arc is pinned. | `src/efc/98e-efc-loya-ally-classes.js:34,185` (`dur: 10, r: 7`) |
| gunteamleader | Fire mission | Every machine gun within 30 m fires on the marked point for 6 s. | `src/efc/98e-efc-loya-ally-classes.js:35,185,189` (`30 m`, `dur: 6`; note `98e:13` omits Partisan's extra blast, which the card does not mention) |
| grenadier | Lob | An under-barrel grenade over cover to a point it can see or has been told about. | `src/efc/98p-efc-loya-ally-blasts.js:68,91,98` |
| antiarmour | Rocket | An RPG round: heavy damage to vehicles, a blast to infantry. | `src/efc/98g-efc-loya-ally-rockets.js:150,151,157` |
| rifleman | Bound | Sprints to the next cover while the squad covers it. | `src/efc/98u-efc-loya-ally-moves.js:65,67` |
| veteran | Unshakable | Suppression wears off twice as fast. | `src/efc/98p-efc-loya-ally-passives.js:68` (`recover: 2`) |
| squadleader | Rally | Pinned allies within 20 m recover at once. | `src/efc/98u-efc-loya-ally-moves.js:87,257` (`rally: 20`) |
| shocktrooper | Assault | Charges a position: suppression ignored for 5 s. | `src/efc/98u-efc-loya-ally-moves.js:42,77,80` (`dash: 5`) |
| engineer | Dig in | Builds a sandbag wall in 6 s. | `src/efc/98o-efc-loya-ally-works.js:25,147,148` (`works: 6, len: 3`) |
| engineer | Clear mines | Finds and lifts mines within 6 m. | `src/efc/98o-efc-loya-ally-works.js:134,137,138` (`lift: 6`) |
| sapper | Lay mines | Plants three mines along a road or path. | `src/efc/98o-efc-loya-ally-works.js:147,257` (`mines: 3`) |
| sapper | Improvised charge | Wires a charge to a road: it fires under the first vehicle. | `src/efc/98o-efc-loya-ally-works.js:123,128` (`mines: 1`) |
| medic | Patch up | Stops bleeding and restores 30 health in 4 s. | `src/efc/98e-efc-loya-ally-classes.js:32,236,357` (`amount: 30, dur: 4`) |
| medic | Drag | Pulls you up to 10 m into cover when you are down; you get up with 15 more health. | `src/efc/98u-efc-loya-ally-moves.js:206,217,229` (`haul: 10, amount: 15`) |
| surgeon | Revive | Brings a downed ally back to the fight in 8 s. | `src/efc/98e-efc-loya-ally-classes.js:33,225-228` (`dur: 8`) |
| droneop | Recon drone | A quadcopter shows every enemy within 40 m of a point for 20 s. | `src/efc/98g-efc-loya-ally-rockets.js:58` (`spot: 40, mark: 20`) |
| swarmcommander | Swarm | Three strike drones at once on up to three targets. | `src/efc/98p-efc-loya-ally-blasts.js:247` (`drones: 3`) |
| radioman | Call for help | Rallies every ally within 40 m over the radio; the worst hurt gets 25 health back. | `src/efc/98u-efc-loya-ally-moves.js:88,89,92` (`rally: 40, amount: 25`) |
| ewspecialist | Jam | Army radios and drones within 80 m go dead for 30 s. | `src/efc/98p-efc-loya-ally-blasts.js:295,298` (`jamR: 80, jam: 30`) |
| ewspecialist | Spoof | Sends a false callout: enemies within 50 m go looking behind their own lines. | `src/efc/98u-efc-loya-ally-moves.js:175,176,185` (`hear: 50`) |
| scout | Scout ahead | Moves out to a point; everything it sees is reported. | `src/efc/98g-efc-loya-ally-rockets.js:58` (`spot: 25, mark: 15`) |
| scout | Unseen | Enemies notice it 30% later. | `src/efc/98p-efc-loya-ally-passives.js:49,50,53` (`noise: 0.7`) |
| recon | Mark route | Finds the hidden way round a position for the band. | `src/efc/98g-efc-loya-ally-rockets.js:58` (`spot: 30, mark: 10, unseen: 6`) |
| pathfinder | Lead in | Hides the whole band for 12 s, until the first shot or an enemy within 4 m. | `src/efc/98u-efc-loya-ally-moves.js:111,112` (`hide: 12, close: 4`) |
| ghost | Silent kill | Takes down an unaware soldier without a sound. Send it with an Attack order. | `src/efc/98u-efc-loya-ally-moves.js:123,127,135` (`kill: 3`) |
| marksman | Long shot | Effective range +30%. | `src/efc/98p-efc-loya-ally-passives.js:41,42` (`range: 1.3`) |
| sharpshooter | Suppressing marksman | Each shot pins its target for 3 s. | `src/efc/98e-efc-loya-ally-classes.js:132,133` (`dur: 3`) |
| countersniper | Return fire | Fires back at an enemy marksman the moment it shoots. | `src/efc/98u-efc-loya-ally-moves.js:168,169` (`back: 20`) |
| infiltrator | Disguise | Passes as a soldier for 15 s, until it shoots or comes within 4 m. | `src/efc/98u-efc-loya-ally-moves.js:109` (`hide: 15, close: 4`) |
| shadow | Behind the lines | Walks unseen among the enemy for 20 s, until it shoots or comes within 4 m. | `src/efc/98u-efc-loya-ally-moves.js:109` (`hide: 20, close: 4`) |
| shadow | Cut the wires | The army loses its radio net for 60 s, the moment it would call for help. | `src/efc/98u-efc-loya-ally-moves.js:196,197` (`cut: 60`) |

---

## 2. Works differently (49)

| Class | Ability | Card text | Proof (`file:line`) | Actual raid behaviour |
| --- | --- | --- | --- | --- |
| volunteer | Local knowledge | Knows the paths: +10% move speed off-road on home ground. | `src/efc/98p-efc-loya-ally-passives.js:59` | Flat `speed: 1.05` (+5%) everywhere, not +10% off-road. |
| insurgent | Ambusher | +20% damage in the first 5 s after the ambush is sprung. | `src/efc/98p-efc-loya-ally-passives.js:46` | Flat `damage: 1.1` (+10%) always, not tied to ambush window. |
| heavy | Pack mule | Carries 30% more ammunition and loot. | `src/efc/98p-efc-loya-ally-passives.js:67` | Flat `reload: 0.95` (5% faster reload); no extra ammo or loot capacity (allies do not loot). |
| guerrilla | Fire and move | No accuracy penalty for the first 2 m of movement. | `src/efc/98p-efc-loya-ally-passives.js:41,42` | Flat `spread: 0.95` (5% tighter aim) always. |
| skirmisher | Light foot | +15% move speed; footsteps 40% quieter. | `src/efc/98p-efc-loya-ally-passives.js:49,50,53,59` | `speed: 1.15` matches, but `noise: 0.8` (20% quieter, not 40%) applied to sight, steps and shots. |
| skirmisher | Keen eyes | Sees 20% further. | `src/efc/98p-efc-loya-ally-passives.js:41,42` | `range: 1.05` (+5% sight distance, not +20%). |
| machinegunner | Deploy bipod | Set up on cover or prone: recoil -50%, turn speed -60%. | `src/efc/98e-efc-loya-ally-classes.js:61,128,139,141` | Triggers after standing still > 1 s; gives `err * 0.55` and `supp * 1.25` with no turn-speed penalty. |
| heavygunner | Belt-fed | 100-round belts; no reload while a loader is within 3 m. | `src/efc/98p-efc-loya-ally-passives.js:67` | Flat `reload: 0.6` (40% faster reload); no loader mechanic or 100-round override. |
| gunteamleader | Interlocking fire | Machine guns near the leader overlap arcs: +20% suppression for each. | `src/efc/98e-efc-loya-ally-classes.js:75,116` | Flat `supp: 1.2` on the leader's own rounds only, not overlapping MGs. |
| grenadier | Flush out | Enemies within 4 m of a blast leave cover. | `src/efc/98e-efc-loya-ally-classes.js:75,116` | Passive only adds `supp: 1.1`; it does not separately gate blast flush-out (`98p-blasts` `flush: 4`). |
| breacher | Breach | Blows a door or wall section in 3 s; enemies behind it are stunned for 2 s. | `src/efc/98p-efc-loya-ally-blasts.js:115,163,188` | Places a blast that hits and stuns enemies behind a wall for 2 s, but leaves wall/door geometry intact. |
| breacher | Close quarters | +30% damage within 8 m. | `src/efc/98p-efc-loya-ally-passives.js:46` | Flat `damage: 1.1` (+10%) at all distances. |
| demolitionist | Shaped charge | Destroys a vehicle, mast or bunker it reaches. | `src/efc/98p-efc-loya-ally-blasts.js:195,222` | Works on parked vehicles and radio sets only; no bunker target type. |
| demolitionist | Chain reaction | Its explosions set off other charges and fuel within 6 m. | `src/efc/98g-efc-loya-ally-rockets.js:203`; `98p-efc-loya-ally-blasts.js:28,169` | Flat `veh: 1.2` (+20% vehicle damage); does not chain-detonate other charges/fuel. |
| antiarmour | Steady launch | No backblast penalty to the next shot when reloaded by an ally. | `src/efc/98p-efc-loya-ally-passives.js:67` | Flat `reload: 0.85` (15% faster reload); no backblast/loader mechanic. |
| tankhunter | Weak spots | +50% damage to vehicles from the side or rear. | `src/efc/98g-efc-loya-ally-rockets.js:203`; `98p-efc-loya-ally-blasts.js:28,169` | Flat `veh: 1.5` from any angle, not only side or rear. |
| tankhunter | Tandem round | A round that ignores a vehicle’s first armour layer. | `src/efc/98g-efc-loya-ally-rockets.js:13,150` | Uses scaled damage/vehicle multipliers (`130/120`, `380/230`) rather than ignoring an ERA layer. |
| atgmteam | Guided missile | A wire-guided missile up to 400 m; follows the target. | `src/efc/98g-efc-loya-ally-rockets.js:13,150` | Raid `range: 130` m (not 400 m), with scaled damage/vehicle multipliers (`150/120`, `600/230`). |
| atgmteam | Ambush position | Unseen by vehicles until it fires. | `src/efc/98p-efc-loya-ally-passives.js:49,50,53` | Flat `noise: 0.7` (30% quieter/harder to spot for everyone), not vehicle invisibility. |
| rifleman | Marksmanship | Spread -15% on single shots. | `src/efc/98p-efc-loya-ally-passives.js:41,42` | Flat `spread: 0.85` on all shots, not only single shots. |
| veteran | Double tap | A second shot within 0.3 s of a hit deals +25% damage. | `src/efc/98p-efc-loya-ally-passives.js:46` | Flat `damage: 1.1` (+10%) on every shot. |
| squadleader | Leadership | Allies within 20 m reload and aim 10% faster. | `src/efc/98p-efc-loya-ally-passives.js:67` | Flat `reload: 0.9` on the squad leader himself only; no aura or aim-speed boost. |
| shocktrooper | Night fighter | Full sight at night. | `src/efc/98p-efc-loya-ally-passives.js:41,42` | Flat `spread: 0.95`; does not restore night sight distance. |
| mastersapper | Kill zone | Prepares a road over 30 s: mines, charges and a blocking wreck. | `src/efc/98o-efc-loya-ally-works.js:145,146` | Lays 5 mines and a 4 m sandbag wall (`98o:13` notes charge and wreck are not carried over). |
| mastersapper | Remote detonation | Fires its charges by radio from any distance. | `src/efc/98e-efc-loya-ally-classes.js:75,87` | Flat `cool: 0.85` (15% shorter cooldowns). |
| fortifier | Bunker | Builds a covered firing position in 15 s; holds 3. | `src/efc/98o-efc-loya-ally-works.js:60,147,148` | Builds a 4 m wall with two side walls; no roof or 3-man slot cap. |
| fortifier | Repair | Repairs vehicles and fieldworks twice as fast. | `src/efc/98e-efc-loya-ally-classes.js:58` (`work: 1.2`) | Speeds building fieldworks by +20% (`1.2×`), not 2×; no vehicle repair. |
| surgeon | Triage | Wounded allies within 15 m lose health 50% slower. | `src/efc/98p-efc-loya-ally-passives.js:46` | Flat `taken: 0.95` (5% less damage) on the surgeon himself only; no aura. |
| combatdoctor | Nobody left behind | Allies who go down near the doctor survive the mission. | `src/efc/98e-efc-loya-ally-classes.js:75,87` | Flat `cool: 0.8` (20% shorter cooldowns); does not override `98h` death rules. Also card says "mission". |
| combatdoctor | Adrenaline | An ally fights at full strength for 15 s, then collapses. | `src/efc/98e-efc-loya-ally-classes.js:32,236` | Restores up to 100 HP in 4 s on an ally below 35 HP; no 15 s timer or collapse. |
| droneop | Spotter | Enemies it has seen are marked for the band for 30 s. | `src/efc/98e-efc-loya-ally-classes.js:75,87` | Flat `cool: 0.9` (10% shorter cooldowns); does not auto-mark seen enemies for 30 s. |
| fpvpilot | FPV strike | Flies a strike drone into a target up to 600 m away. | `src/efc/98p-efc-loya-ally-blasts.js:247,347,357` | Raid `range: 150` m (not 600 m). |
| fpvpilot | Fast hands | Launches drones 40% faster. | `src/efc/98e-efc-loya-ally-classes.js:75,87` | `cool: 0.6` (40% shorter cooldown on all abilities). |
| swarmcommander | Hardened link | Its drones ignore enemy jamming. | `src/efc/98e-efc-loya-ally-classes.js:75,87` | Flat `cool: 0.9` (10% shorter cooldowns). |
| overwatchop | Overwatch | Keeps a drone over the band for 60 s: no ambush can surprise it. | `src/efc/98g-efc-loya-ally-rockets.js:58` | Reveals enemies within 50 m for 60 s; does not explicitly block ambushes. |
| overwatchop | Laser mark | Marks a target: allied fire on it +20% accurate. | `src/efc/98g-efc-loya-ally-rockets.js:54-56` | Reveals within 3 m for 20 s and pins within 2 m for 2 s; no +20% accuracy bonus. |
| signaller | Radio net | Callouts reach the whole band at once. | `src/efc/98e-efc-loya-ally-classes.js:75,87` | Flat `cool: 0.9` (10% shorter cooldowns). |
| signaller | Listen in | Hears army radio within 60 m: their next moves show on the map. | `src/efc/98g-efc-loya-ally-rockets.js:58` | Marks enemies within 60 m for 10 s; does not reveal future squad routes. |
| radioman | Relay | Doubles the range of every ally’s radio. | `src/efc/98e-efc-loya-ally-classes.js:75,87` | Flat `cool: 0.9` (10% shorter cooldowns). |
| recon | Night eyes | Full sight at night. | `src/efc/98p-efc-loya-ally-passives.js:41,42` | Flat `range: 1.05` (+5% sight distance); does not cancel the night sight cut. |
| pathfinder | Forward observer | Its marks reach every ally and every drone. | `src/efc/98e-efc-loya-ally-classes.js:75,87` | Flat `cool: 0.85` (15% shorter cooldowns). |
| ghost | Vanish | Breaking line of sight makes the army lose it entirely. | `src/efc/98p-efc-loya-ally-passives.js:49,50,53` | Flat `noise: 0.5` (50% detection distance/hearing); does not drop existing aggro on LoS break. |
| marksman | Hold breath | The next shot has no spread. | `src/efc/98e-efc-loya-ally-classes.js:61,128,136` | Cuts error to `0.2×` (`steady: 0.2`) and zeroes `bloom`, not literally zero spread. |
| sharpshooter | Priority targets | Picks officers, radio operators and gunners first: +25% damage to them. | `src/efc/98p-efc-loya-ally-passives.js:46` | Flat `damage: 1.15` (+15%) against all targets; no target-type priority. |
| sniper | One shot | An unaware target dies to one hit. | `src/efc/98p-efc-loya-ally-passives.js:46` | Flat `damage: 1.3` (+30%) against all targets; not guaranteed one-shot. |
| sniper | Hidden shooter | Its shots do not give away its position. | `src/efc/98p-efc-loya-ally-passives.js:49,50,53` | Flat `noise: 0.3` (shots still heard at 30% of normal radius). |
| countersniper | Glint | Sees enemy scopes and marksmen at any range. | `src/efc/98p-efc-loya-ally-passives.js:41,42` | Flat `spread: 0.9` (10% tighter aim); no marksman detection bonus. |
| saboteur | Sabotage | Disables a vehicle, generator or radio mast in 6 s, unheard. | `src/efc/98p-efc-loya-ally-blasts.js:195,222,345` | Works on parked vehicles and radio sets only; no generators. |
| infiltrator | Smoke out | Smoke screen across 15 m for 20 s. | `src/efc/98e-efc-loya-ally-classes.js:328,336,339` | Throws the engine's standard smoke grenade (~7 m cloud for ~15 s per `i18n/en.txt:1642`). |

---

## 3. Does nothing (2)

Both are explicitly flagged `raid: false` in `island/band/troops.js`, enforced by `tools/dev/efc/test-loya-ally-classes.mjs:29-33`, and already warn the player on the card.

| Class | Ability | Card text | Status | Proposed shorter honest text (Vincent's choice) |
| --- | --- | --- | --- | --- |
| insurgent | Scavenger | Loots bodies and crates 30% faster. Not in raids, where you do the looting. | `raid: false`, no raid or island consumer | Keep as-is (honest), or replace with a small raid passive (e.g. `speed: 1.05` or `reload: 0.95` from `98p-efc-loya-ally-passives.js`). |
| saboteur | Light touch | Steals from crates 50% faster and silently. Not in raids, where you do the looting. | `raid: false`, no raid or island consumer | Keep as-is (honest), or replace with a raid stealth passive (e.g. `noise: 0.85` from `98p-efc-loya-ally-passives.js`). |
