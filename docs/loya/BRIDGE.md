# LoYa bridge: island page <-> game page

Two pages at the root of `dist/`, each with its own three.js; they share only `localStorage` and plain relative links.

| Page | What | Owner |
| --- | --- | --- |
| `index.html` | Claudov's game (title, menu, stash, range, workbench, operator screen, raids), built by `build.py` | core + raid, operator, workbench lanes |
| `island.html` + `island/` | Partisan's campaign map, ported (ES modules, own vendored three.js under `island/vendor/`) | island lane |

`build.py` copies `island.html` and `island/` into `dist/` as they are. Everything under `island/` imports with `./` only.

## Keys (JSON in localStorage)

- `loya-campaign-v1-saves` and `loya-campaign-v1-save-<id>` (island page only, 23 Dec): the list of saves to go back to and each one's campaign text (`island/loya/saves.js`).
  Going back also forgets `loya-op`, `loya-op-began`, `loya-left` and `loya-result`. The camp overrun a second time ends the war: `lost` in the save (`island/loya/defeat.js`).
- `loya-campaign-v1-good` (island page only): the last good copy of the save below, written with every save; `loya-campaign-v1-corrupt`: a damaged
  save put aside (W83, `island/shared/campaign/store.js`, the player's choice in `island/loya/save-rescue.js`). A save that opens but holds broken values is repaired
  part by part on loading (W90, `island/shared/campaign/save-check.js`): a new field in the save gets its check there.
- `loya-campaign-v1` (island lane owns the schema): regions, control, turn, band, roster (rebels with id, name, level, xp, perks,
  wound turns, cosmetics), camp, win/lose. The game page reads it only through `EFC.loya.rebel(id)`; it never writes it.
  W13 (22 Dec): `arms: { taken: { [gear]: n }, models: { [item id]: { kind, name, n } }, carry, issue }`, the guns taken by kind
  (`island/loya/standard.js`, `NEED` of one kind = standard issue). The game reads only `arms.issue`, `{ gun: item id | null (Mosin), guns: { [gear]:
  item id } }` or null: the free loadout, an operation's empty rifle slot and the allies' guns (`src/efc/99c-efc-loya-standard.js`).
- `loya-op` (island writes, game consumes and deletes; the tab keeps its own copy, see Navigation):
  `{ id, region, op, map: 'claudov'|'simoun'|'village' (Myrtia and Vrisi, 94h)|a Yantov district's map ('sable' = the Outskirts), night: bool, seed, rebel: { id, name, level, perks: { slowmo: 1-3, ... }, cosmetics: { bandana, shirt, pants, hat } } }`
  An operation in the capital (`region: 'kastro'`) goes to a district's raid map (`island/loya/districts.js`; briefs in `91d`): the one
  picked on the encounter panel, else the nearest to the fight. The save gains `deployment.variant.settlement.district`.
  Freeing Yantov (W22): the whole rule is `CITY_RULE` in `island/loya/yantov.js`. `intent` is `'raid'` while any other place is occupied; then each
  won `'capture'` frees one district (`world.settlements.kastro.districts` in the save, a log entry's `district: {id, left}`) and the settlement's
  owner turns `'resistance'` with the last one needed. For `CITY_RULE.hours` (24) after each district (`kastro.holdUntil`, a campaign hour)
  `intent` is `'raid'` again. `target` is then the district ("Yantov Harbour").
  `place` is the region's true name, for the player (`region` is an id and may be an old name).
  `defend` (a place's true name, or null) marks an occupier counter-attack on a freed settlement: op `ambush`, but the operator card and the
  brief say "Defend Marezha", and the raid is the town defence (`src/efc/98d-efc-loya-defence.js`): you and your allies hold the square
  against `strength` men (the column's own number, 3 to 24; 12 without it) in three waves, on the operation's own `map` (the ground
  where the place was freed: `MAP_OF` in `bridge.js`, or the Yantov district) or, for Fort Orion, the outpost. A map needs a line in
  `EFC_DEF_MAPS` (98d); one without falls back to Oros crossroads. The result carries `defence: 'held' | 'fallen'`, and that alone says whose the place is: after it has fallen
  you can still extract with your loot (`outcome: 'extracted'`, `defence: 'fallen'`). Dying or leaving is always `fallen`.
  `camp` (a settlement id, or null) comes with `defend` when the hunters have caught the band at its camp (`island/loya/camp.js`): the same
  mission, `defend` being "Oros Camp" (fought on Elatos ridge, `src/efc/98f-efc-loya-camp.js`) or "the camp at Marezha" once the band has
  moved (fought in the camp itself, W71: the beach, the cottage, the farm or the fort, `src/efc/98r-efc-loya-camp-sites.js`). `strength` is then the share of the hunters that meets the lead and the allies: Partisan counts
  them for a squad of nine. With `prepared` the camp has sandbags towards every way in, and mines on its track.
  `defence: 'fallen'` settles as a lost fight at the camp, and Partisan's overrun() moves the camp.
  `hill: 'ridge'|'coast'|'country'` (W59, W113; false otherwise, `true` in an older save is the ridge) comes with `defend` ('the hilltop', 'the dune',
  'the chapel hill') when hunters have caught the band anywhere else and it had not dug in: Partisan's hilltop defence on Elatos ridge, at Simoun or
  over Oros crossroads (`src/efc/98q-efc-loya-hilltop.js`; `hillAt` in `island/loya/camp.js` picks: within 25 units of the sea, on a plain or a road, else the ridge). `strength` is the same share as at the camp. Held is a won fight, fallen
  a lost one; no place changes hands. With `prepared` there is no `hill`: the band ambushes them (below).
  `prepared: true` (W10) after "Prepare an ambush (2 h)" on the encounter panel (convoys, hunters and the Orion patrol): you and the allies start in a firing
  line behind sandbags that sees the road, with mines laid (`src/efc/99-efc-loya-prepared.js`). The hunters set out 30 s later and walk onto
  them; the column comes as it always does. A map with no room for it starts as usual. Any file can lay a
  wall with `efcCall('works:sandbag', { x, z, yaw, len? })`; walls go with the raid.
  With `defend` it means the band dug in before the column came (W70): "Prepare the defence (2 h)" in the objective panel, offered while the band is
  in the place and the column at least two hours off (`canDigIn`, `digIn` in stances.js; kept as `world.counterattacks[id].prepared`). The square then
  has sandbags towards its ways in and mines across two of them (`src/efc/99i-efc-loya-dug-in.js`, the camp included).
  `response` (W18): the Occupation response tier 0 to 3, or null (`src/efc/99b-efc-loya-response.js`). 0: no elite post, shield or Marksman,
  slower reactions, wider shots, and HQ lets the first silent post pass, sends two squads at most and
  nothing above mortars, a minute after its first call; 1: the raid as tuned, HQ taking a minute from
  each level to the next (W42); 2 and 3: the target post is elite, machine
  gunners, faster and straighter shots, HQ answers sooner (3: one more shield where there is a post for it). It adds no men: `force` does that.
  `early` (Vincent, 1 Jan 2027): raids won so far, 0 to 2, while the campaign's easy start lasts, else null (`EARLY_RAIDS`, `earlyOf` in `island/loya/bridge.js`). Then
  `response` is always 0, HQ sends nobody in the first raid and one squad at most in the next two (99b), and hits hurt less, fewer extra Wardens come for your
  allies and a downed rebel has longer (`EFC_ODDS.early`, `src/efc/99zzc-efc-loya-odds.js`). A lost raid does not use one up.
  On the maps of EFC_ARM_MAPS (Oros crossroads, Claudov and Yantov's Suburbs, Outskirts, Harbour, Classical Centre and Central Station) it also brings armour (W20, W49, `src/efc/97l-efc-loya-armour.js`): at 2 an APC or half-track parked
  in the street in every other raid (even `seed`), at 3 one that patrols it in every raid (Station street is too short: always parked); not with `defend` or `prepared`.
  `allies: [{ id, name, level, class, cosmetics }]` (22 Dec): the deployed fighters who go in beside the lead, 1 to 4 by the Occupation
  response tier (`island/loya/allies.js`); the count also stands in the save as `allies`, for Quick raids.
  Each may also carry what you gave them on the kit screen (W100, W101, `island/loya/gear.js`): `gun` (gear id, `ak74m`), `model` (item id, `w_m4`), `parts`
  (`scope`, `reddot`, `suppressor`, `bipod`), `wear` (`vest`, `plates`, `helmet`); each only when there is one. Without `gun` they carry the gun of
  their class. The save has the same per fighter as `gear: { [id]: ... }`, for Quick raids (`src/efc/98r-efc-loya-ally-gear.js`).
  `volunteers: [{ id: 'from-<place>', name, from, class, level }]` (W23): for an attack on Yantov, one fighter from each place the player freed,
  up to 5, beside the `allies`; `[]` otherwise. They bring no extra enemies and are only in the result when they die (`fallen`).
  `large: { kind: 'city'|'fort'|'hold'|'column', size, rebels }` (24 Dec, SC7, `island/loya/large.js`; only while its switch is on): one of the war's large battles. `men` (a
  defence: `strength` too) is then the Occupiers in all, `volunteers` everybody who comes, up to 50, ids `from-<place>-<n>`.
  W15: for an occupied place whose people are ready to rise they are two of its own (`from-<place>`, `from-<place>-2`), wherever it is.
  W79: for a counter-attack (`defend` on a town, not the camp or a hilltop) they are 0 to 4 people of that town, by its mood (`MOOD.defenders`).
  `mood` (W15, `island/loya/moods.js`): how the people of the place fought over feel, `'shut' | 'afraid' | 'watching' | 'with' | 'ready'`, or null
  on the road or at the camp. The raid shows it in small things on the walls (`src/efc/99c-efc-loya-moods.js`). Kept in the save as
  `world.settlements[id].mood` (`{ v, at, why, day, owed, ... }`): read it only through `moodOf` / `isWarm` / `isShut`, change it with `warm`.
  `strength` (22 Dec, W3): the enemy's men as the island counts them (a place's garrison and militia, a party, a counter-attack's column);
  `force` 0.6 to 1.6 scales how many Wardens stand on the map, within the bot budget; a place of more than 16 men goes on to 2.4 (W30,
  `BIG_GARRISON` in contacts.js), which adds up to half as many again, never past 24 enemy bots, reserves included; `men` is everybody there (a settlement's garrison and militia, a post,
  a roadblock, a hunter party, a convoy's escort; W37, W39), after
  which nobody comes back (null elsewhere). `intent`: `'capture'` or `'raid'` (supplies only). `target`: the place's true name.
  `patrol: true` (W69): the Orion patrol, `op: 'ambush'` on the forest road, without vehicles; it walks the road until contact (99g). With `prepared` (W87) the mines
  lie across that road and the patrol walks onto them.
  `level: 'convoy' | 'forest-road'` on a convoy picks its road: Lykos pass or the forest road (map `forest`, 94g). `contacts.js` sends them in
  turn, never the same twice running; the first goes by its ground (`test-convoy-road.mjs`).
  `column: { vehicles, armour } | null`: an ambushed convoy. `armour` false (W39; the supply and fuel convoys, no jeeps on the island's map) is
  a lead truck, the weapons truck and the MRAP; true or missing: the APC and a rear truck as well.
  `scout: true` (22 Dec, W21) with `free: true`, no allies and no volunteers: one fighter walks into an occupied town by day in plain clothes, without a
  rifle (`src/efc/99d-efc-loya-scout.js`, clothes 93k, townspeople 99e; `island/loya/scout.js`). `cover` (1; lower when the town hides you, higher when
  it is shut: from the town's mood, `coverIn`: shut 1.35, afraid 1.1, watching 1, with you 0.75, ready 0.6; in a shut town nobody beside you helps) and `known` (0 to 1, how well this fighter's face is known there) set how fast suspicion grows. Every
  occupied place offers it, Yantov one district at a time (W44): its map, or its own id where two places share one, needs a line in `EFC_SCT_TOWNS` (99d: start, shut
  buildings), `EFC_TOWN.places` (99e: the townspeople) and `SCOUT_WAYS` (island). The recognition numbers are in `EFC_SCT` alone, the same for all.
  Its result carries `scout: { seen: [post], radio, ways: [extract id], mines: [field], burnt, pistol }`. It never settles as a won or lost operation.
  `scouted: { seen, radio, ways, mines? } | null` on the next raids there, for 72 campaign hours: open red diamonds on those posts and the radio set,
  and those ways out open from the start (`src/efc/99f-efc-loya-scouted.js`). `mines` (W110) are indices into the map's minefields, marked too.
  Whether a raid has minefields at all is one rule in two places: `minesAhead` (`island/loya/minefields.js`) and `efcMfFor` (97n); `test-loya-mines-ahead.mjs` compares them.
  `cargo: { [gear id]: n } | null` (22 Dec, W11): an ambushed convoy's manifest (`island/shared/campaign/cargo.js`). In the raid it is the load
  of the weapons truck (`src/efc/97j-efc-loya-cargo.js`, `EFC_CARGO_ITEMS`: gear id to item; `island/loya/spoils.js` turns each back; W72: a new piece of kit also
  needs a word in `island/loya/sources.js`, and `test-loya-class-reach.mjs` fails when a class asks for something found nowhere).
  `news: [{ id, text }]` (W12): up to two true calls about a convoy or a hunting party on the island (`island/loya/homecoming.js`), said on the
  enemy net during the raid (`src/efc/97k-efc-loya-news.js`). Both are added in `launch`, not in `opFor`.
  `war: { fallen, freed, lost, held, homes, more }` (W64, `island/loya/war-talk.js`): what the allies talk about before the shooting
  (`src/efc/98p-efc-loya-war-talk.js`, lines in `98o`): the dead and the places freed or lost of the last week, a place that held in the last
  four days, and per ally id whether their home is free. Only facts of the save; a Quick raid has none.
  The camp by the fire (W98) gets the same and more in the key `loya-camp-war`, written by "Walk the camp" (`island/loya/walk-camp.js`):
  `{ day, ...war, done: [{ on: 'convoy'|'patrol'|'hilltop', source, went: [ids], days }], shut: [{ name, id }] }`, used on that campaign day only
  (`src/efc/98p2-efc-loya-camp-talk.js`).
  `rebel` also carries `home` (the true name of the place they come from, or null) and `days` (whole days with the band, or null); the raid
  summary says them ("Ana, of Vrisi. Two seasons with the band."). The save's fighters keep `home` (settlement id), `homeName`, `joined`
  (campaign day) and, for volunteers of older saves, `name` (`island/loya/people.js`); a Quick raid reads them there.
  `time: 'dawn'|'day'|'dusk'|'night'` (W67, the island's clock: dawn 5 to 7, dusk 18 to 21, `timeOf` in `island/shared/campaign/daylight.js`)
  loads the raid map in that light (`src/efc/96b-efc-loya-night.js`); `night` stays beside it for an operation written before (true = night).
  A Quick raid takes `Settings.efcRaidTime`, the Time row. `efcCall('raid:time')` says what the loaded map has, `'raid:night'` only whether it is night.
  `weather: 'clear'|'fog'|'rain'` (the encounter's own `variant.weather`, `island/shared/campaign/contacts.js`; missing or unknown = clear)
  loads the raid map in that weather, by day or night (`src/efc/96c-efc-loya-weather.js`); a Quick raid takes `Settings.efcRaidWeather`, the
  Weather row under Time. `efcCall('raid:weather')` says what the loaded map has.
- `loya-music` (sessionStorage, both pages write it on the way out; good for a minute): `{ id, url, at, t, vol, mood, left }`, the song that was playing, the
  point it had reached at time `t`, and how many more `'sad'` or `'happy'` songs are due after a raid. The island goes on with it
  (`island/loya/music.js`); the game does so only when it opens on an operation, the main menu opens on the anthem. `loya-volume` (the game writes):
  Music x Volume, 0 to 1, the island's music level. `loya-missing-voice` (the game writes): raids left without the fallen singer.
- `loya-left` (game writes from the moment an operation's raid begins; `src/efc/99k-efc-loya-pause.js`): the result the island takes when none comes, because
  the raid was quit, reloaded or closed: `{ opId, outcome: 'timeout', left: true, allies, fallen? }`. An ally who lies there then dies as at an exit, and
  who never went in stays fit. Once the summary is open it holds the raid's real result. Used only when `opId` is the open deployment and `loya-result` is
  not for it (`leftOf`, `island/loya/bridge.js`); `efcLoyaFinish` removes it. Not written for a Quick raid or a walk unarmed.
- `loya-result` (game writes; the island takes it on opening and deletes it only once the campaign holding it is saved, `resultSaved`):
  `{ opId, outcome: 'extracted'|'killed'|'timeout', kills, xp, carriedValue, items: [itemId...], rounds?: { [ammoId]: n } }`
  An operation's result also carries (22 Dec, W1 to W3; `src/efc/91e-efc-loya-objective.js`, read by `toPartisan` in `island/loya/bridge.js`):
  - `objective: { done, left, of }`. **Getting out wins only with `done: true`**: the target post cleared (or half its men down and the
    post held for 10 s), the convoy stopped, or, for `intent: 'raid'`, their supply cache carried out (`src/efc/91f-efc-loya-cache.js`; its contents stand in `spoils`). Out with `done: false` is a raid: loot and
    XP are kept, the place still stands. No `objective` at all (a result from before the change) counts as won.
  - `extras: [{ id: 'radio'|'armour'|'home', kind?, done, xp }]` (W86, `src/efc/99h-efc-loya-extras.js`; the row "Extras" of the island's raid report): the
    optional objectives this raid had. They never decide it; `xp` is already in the result's own `xp`. No `extras`: none, or an older result.
  - `alarm: true|false` (W107, `src/efc/99i-efc-loya-felt.js`): whether headquarters heard of the raid. Left out for a defence, a walk unarmed, a convoy and
    a Quick raid. With the radio and the armour in `extras` it decides what the island notices (`island/loya/felt.js`, every number in `FELT`; saved as
    `world.felt`). The next operation at that place carries `radioSilent: true` (within a day: the radio set is dead from the start) and
    `armourBurnt: 'APC'|'half-track'|null` (none on the street in the next fight there).
  - `losses`: Occupiers killed by anyone; a settlement's garrison and militia shrink by them, however the raid ended.
  - `spoils: [{ id, name, kind, cat, value }]`: what was carried out beyond the rebel's own kit. `island/loya/spoils.js` turns it into the
    band's equipment (`c.stash`, through the ledger) and trade goods, each thing once.
  - `cargo: [{ id, name, kind, cat }]` (W11, only when the operation had one): what is left in the convoy crates the player opened, on a won
    ambush; the band brings it, never more than the manifest. What the player carried is in `spoils`. A result without `cargo` keeps
    Partisan's rule (the whole manifest on a win).
  - `heard: [id]` (W12): the calls the player decoded and got out with. Each is an `intercept` entry in the field log, and its party keeps its
    nameplate on the map for a day.
  - `defence: 'held'|'fallen'`: a defence of a town; it alone decides the place, `outcome` only how the lead comes home. No `objective`.
  - `fallen: [{ id, name, from, how, gun }]` (`how: 'battle'`: a volunteer in a large battle; W14, `src/efc/98h-efc-loya-loss.js`; read by `island/loya/fallen.js`): who died for good, left out when nobody
    did. `how`: `left` (still down when you got out), `twice` (went down a second time), `all` (a lost
    raid with nobody left standing takes the one who went down first, `EFC_LOSS.wipe`), `lead` (the fighter you played, when no ally was there). `gun`: you brought their gun out, it goes to the armoury. An ally who
    was saved has `down: true` in `allies` and comes home wounded. Never the Lead rebel (`player`), never in a Quick raid; a result without it
    (auto-resolve, a raid that was left, an older one) only wounds. The dead stand in the save as `band.fallen` (name, home, day, place, how).
    The save's `ending: { day, hour, seen }` (W24): Yantis is free, set once by `yantisIsFree()` (`island/loya/ending.js`).
  A lost or timed-out raid wounds the lead and the `allies` it lists; the rest of the band stays fit.
  In the raid `efcCall('loya:objective')` is `{ done, ... }`, or null when it has none.
  Quick raids (title menu, 11 Dec) write it too, with no trip to the island: `{ opId: 'quick-…', quick: true, raids, extracted, map,
  rebel, outcome, kills, xp, xpBy?: { [rebelId]: xp }, carriedValue, items }`. A Quick raid takes Claudov's free loadout (Mosin-Nagant, 30 rounds); its extracted items
  are banked in Claudov's stash (the Resistance stash) as any raid's are. Quick raids played before the island opens add up in one
  result; a waiting operation result is never replaced: the quick raids travel inside it as `quickRaids` (a quick result, same shape), and
  an operation that ends while quick raids wait carries them the same way.
  `allies: { [id]: { down, kills } }` (22 Dec): on a won operation an ally who went down comes home wounded, and their kills count. The island (`island/loya/bridge.js` takeQuick) gives the XP to `rebel` (the
  Lead rebel, wounded or not, `efcLoyaQuickRebel`; before any campaign the XP waits for the new campaign's; a finished Quick raid pays at least 10), writes a `quick-raid` journal entry (its `raid` is the result's `opId`, so
  the same result is never counted twice) and says it on the
  map; it touches no deployment and no settlement.
- `loya-rebel-look` (operator lane): cosmetics edits made on the operator screen, `{ rebelId: { bandana, shirt, pants, hat } }`;
  the island folds it into the roster on return.
- `loya-large` (SC7): `'on'` or `'off'` turns the campaign's large battles on or off in this browser, whatever `LARGE.on` says (developer switch on the game page, `99ze`; read by `island/loya/large.js`).
- `loya-women` (W80): `'off'` when the women of the band (the four founders, and volunteers with a woman's name) do not wear a woman's head and build (developer switch on the game page, `93n`; the island
  reads it in `island/loya/rebel-looks.js`). Not set: on.
- Claudov's own stash and inventory keys stay as they are: **Claudov's stash is the Resistance stash.**

## Pre-release builds (/beta/, /unstable/)

`build.py` with `EFC_BETA_PAGES=1` puts `claudov-<channel>:` in front of the game page's storage keys, so a pre-release build keeps its own
stash and settings on the address it shares with the live game. The island page is copied as it is and has no channel, so the keys above
that the two pages hand to each other (`loya-campaign-v1`, `loya-op`, `loya-result`, `loya-rebel-look`, `loya-camp-war`, `loya-women`, `loya-volume`, `loya-missing-voice`, and `loya-music` in sessionStorage)
are left without the prefix (`EFC_PAGES_SHARED`, `src/00-efc-slice-store.js`). **A new key shared by both pages must be added to that list**,
or it works everywhere except on /beta/. Until 22 Dec 2026 the list did not exist: on /beta/ an operation launched on the island opened the
main menu and the game never saw the campaign's rebels. `tools/dev/loya/test-pages-handoff.mjs` makes such a build and checks both pages.
The campaign save is therefore one and the same on the live site, /beta/ and /unstable/ in one browser (it always was on the island's side).

## Navigation

- Between the two pages use `efcGoTo(url)` (game, `90`) or `leaveFor(url)` (island, `island/loya/leave.js`), never `location.href = `: Chrome
  keeps a page left that way for "Back", map and all, over 1 GB per raid (W52). Back works the same. Test: `tools/dev/loya/evening-pages.mjs`.
- Title "Campaign" / "Continue" → `island.html`.
- Island "Walk the camp" (`island/loya/walk-camp.js`) saves, then `index.html#camp=<name of the camp>&at=<settlement id>[&wx=rain|fog]` (`wx`: the day's weather, W73, `island/loya/day.js`; no `at`: Oros Camp; `98m` and `98m2` pick the lodge, a beach (Marezha, Myrtia), a hill cottage (Lithia, Vrisi), a farmyard or the fort) (W16, `98i-efc-loya-home.js`): the game page only reads `loya-campaign-v1` (`band.fighters`, `band.fallen`, `world.clock.day`, the last result's `changed`) and writes nothing; M goes back to `island.html`.
  Inside, F at the gun rack opens the game page's own stash screen (`efc_stash_v1` may change, by the player's choice), F at the map table leaves as M does (W111, `98m5`). The campaign save is not written there and no time passes.
- Island "Launch operation" writes `loya-op` → `index.html#loya-op`.
- Game page with `#loya-op`: skips the title, opens the operator screen for that rebel (P0-4), Ready up starts the raid on `map`
  with Claudov's raid rules; the raid end writes `loya-result` → `island.html#result`.
  The opening "This is Yantis" ends on `island.html#intro`: the island then skips its own opening lines, which say the same.
- **An operation never ends up on the main menu** (22 Dec 2026, `src/efc/90e-efc-loya-return.js`, `tools/dev/loya/test-op-return.mjs`). The game page keeps
  the operation it took in the tab's sessionStorage (`loya-op-live`, `{ op, began }`, the game's own key) until it is over: a reload before the raid
  begins opens it again, one during the raid goes to the island (withdrawn). The loading screen stays until the operator screen can show; a
  failed map load leads back to it; leaving the raid from the pause menu goes to `island.html#map`. `#loya-op` with no operation left opens the
  island. Coming back before the raid began costs nothing (23 Dec 2026): the game page writes the operation's id as `loya-op-began` at
  `raid:begin`, the island clears it when it launches, and an operation left without it is undone (`takeBack`, `undeploy`): kit, stash and
  log as they were, nobody wounded. Once begun, leaving still counts as withdrawn. A new screen between the island and the raid must keep to this.
- Island "Range" / "Workbench" → `index.html#range` / `index.html#workbench`.

Game-side code: `src/efc/90-efc-loya-bridge.js` (core) exposes `EFC.loya = { op, rebel(id), finish(result), toIsland(hash) }`
and emits `loya:op` on the core event bus; lanes listen there instead of reading the keys themselves.

## Public slice mode (title: `efc-slice` meta in `shell.html`)

`index.html?slice=1`, or a whole build with `python3 build.py --slice` (which also leaves `island.html` and `island/` out of `dist/`).
One switch, `EFC_SLICE` (`src/efc/90-efc-loya-bridge.js`): null in the normal game, else `{ title, save }`; the differences are in
`src/efc/90d-efc-loya-slice.js`. No Campaign entry, no island page, `loya-op` and `loya-result` neither read nor written.

- Maps: Simoun and every raidable `MAPS` entry with `yantov: true` or a name starting with "Yantov". A new district needs nothing else.
- Storage: every key has `slice:` in front (`EFC_SLICE_STORE`, `src/00-efc-slice-store.js`, put there by `build.py`; `''` in the normal
  game), so the stash, settings and looks are the slice's own. The first visit copies the normal game's settings, when there are any.
- `loya-slice-v1` stands in for `loya-campaign-v1`, in the same shape with one rebel: `{ version: 2, band: { fighters: { rebel: { career,
  perks, wounded } } } }`. A raid's XP is added to `career` when its summary is left.
- Perks: bought on the operator screen with the island's own rules (`island/loya/perks.js`, which `build.py` also puts in the game page as
  `EFC_PERKS`). Slow-mo's free first rank counts in both pages, so its first purchase gives rank 2.
