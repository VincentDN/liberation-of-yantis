# Lanes: who owns which files

Parallel agents work in lanes from 8 Dec 2026. Each lane owns only its files, works on its own branch, and the **core** thread
integrates. Ideas, code and assets from Escape From Claudov, Riposte and Partisan may be reused (Vincent, 8 Dec); credit them in
`CREDITS.md`. Claudov is three.js r147 with one concatenated global script; LoYa is three.js r187 with plain ES modules, so ported
code becomes modules (no globals, `import`/`export`).

## Rules for every lane

1. Branch `claude/loya-<lane>` from `main`. Touch only the files your lane owns (below). Need a change in someone else's file?
   Write it in your handoff note; do not edit it.
2. Talk to other lanes only through `src/events.js` (`on` / `emit`) and the contracts below.
3. Before each push: `npm test` green, `node tools/check-paths.mjs` green, and `npm run test:e2e` (headless, `--mute-audio`).
   Long runs go to GitHub checks (the `checks` workflow runs on every push).
4. Push your branch at least twice a day. To get merged, `git merge origin/main` into your branch, re-run the checks, push, and
   message the core thread with the commit. The core thread merges lane branches into `main`. Never push to `main` yourself.
5. Audio stays muted on Vincent's PC. Screenshots for Vincent: also save to `outbound/wip-images/YYYY-MM-DD_HHMMSS.png` and commit.
6. Shared append-only files: `CREDITS.md` (add your lines under your lane's heading), `docs/STATUS.md` (one line per day).
7. **UI look (Vincent, 8 Dec):** use the shared theme in `src/style.css` (Claudov main-menu look: Inter, uppercase grey lines that
   turn white with the green orb on hover/focus, dark translucent panels). **Never eyebrow text** (no small overline label above a
   heading), **never a coloured stripe on the left (or any) edge of a container**, no bars or gradient fills on buttons. Use plain
   `button` elements and `.panel`; lane CSS only lays things out.
8. Modules < 300 lines, one-line purpose comment at the top, `feat|fix|docs|test(LOYA-<lane>): subject` with what you verified.

## Ownership

| Lane | Branch | Owns |
| --- | --- | --- |
| core (this thread) | `main` | `index.html`, `src/main.js`, `src/flow.js`, `src/events.js`, `src/style.css`, `src/input.js`, `src/player.js`, `src/gun.js`, `src/health.js`, `src/weapons-data.js`, `src/loader.js`, `src/model-ak47.js`, `src/model-pm.js`, `src/viewmodel.js`, `src/fx.js`, `src/hud.js`, `src/fps.js`, `src/scene-range.js`, `src/scene-raid.js`, `tests/e2e/smoke.mjs`, `package.json`, `.github/`, `tools/` |
| campaign | `claude/loya-campaign` | `src/campaign*.js`, `src/save.js`, `src/island.js`, `src/scene-overworld.js`, `src/scene-debrief.js`, `src/scene-end.js`, `src/scene-title.js`, `src/campaign.css`, `tests/unit/campaign*.test.mjs` |
| raid (maps + Occupier AI + loot + extraction) | `claude/loya-raid` | `src/level-*.js`, `src/levels.js`, `src/ai-*.js`, `src/loot-*.js`, `src/extract.js`, `src/raid.css`, `assets/levels/`, `assets/models/occupier*`, `tests/unit/raid*.test.mjs` |
| operator (rebel body, idle pose, cosmetics, operator screen, loadout) | `claude/loya-operator` | `src/rebel*.js`, `src/cosmetics*.js`, `src/scene-operator.js`, `src/loadout*.js`, `src/operator.css`, `data/cosmetics.json`, `data/poses.json`, `assets/models/rebel*`, `tests/unit/operator*.test.mjs` |
| workbench (AK-47 attachments and modding) | `claude/loya-workbench` | `src/attachments*.js`, `src/workbench*.js`, `src/workbench.css`, `data/attachments.json`, `assets/models/attachments/`, `tests/unit/workbench*.test.mjs` |
| audio (guns, foley, barks, music, mixer, settings) | `claude/loya-audio` | `src/audio*.js`, `src/audio.css`, `assets/audio/`, `data/audio.json`, `tests/unit/audio*.test.mjs` |

## Contracts

**Screens.** A screen module exports `enter(game, data)`, `frame(dt) -> { scene, camera }`, optional `resize(aspect)`, `exit(game)`.
`game` = `{ campaign, ui, renderer, go(event, data) }`. New screens and flow events: ask core (it owns `main.js` and `flow.js`).
Flow today: title -(start|continue)-> overworld -(launch {region})-> raid -(extracted|killed|timeout {outcome})-> debrief -(back|won)->
overworld|end. Core adds: overworld -(prepare {region})-> **operator** -(ready {rebelId})-> raid; title -(range)-> range.

**Events** (`src/events.js`): `shot {gun, pos, dir, tracer}`, `dry {gun}`, `reload {gun, phase: 'start'|'end'}`, `mode {gun, mode}`,
`hit {pos, actor?, part?, kill?}`, `impact {pos, normal, surface}`, `player:hurt {damage, from}`, `player:dead`, `bandage {phase}`,
`footstep {surface, speed}`, `raid:start {region, level, rebelId}`, `raid:end {outcome, loot}`, `loot:take {item}`, `extract:near {name}`,
`ui:click`, `ui:hover`, `region:freed {id}`, `bark {actor, line, caption}`, `screen {name}` (core, every screen change),
`campaign:won` and `rebel:lost {rebelId}` (campaign lane), `workbench:fit {part, slot}` (workbench lane). `shot` also carries
`suppressed`; Occupier shots pass `actor` and `dir`; `reload` start carries `empty`. Audio listens; nobody waits on audio.

**Level** (raid lane): `buildLevel(id, seed)` in `src/levels.js` returns `{ group, boxes: THREE.Box3[], spawn: {x, z, yaw},
enemies: [{x, z, yaw, patrol: [[x, z], ...], kind}], extracts: [{x, z, r, name}], loot: [{x, z, kind, items}], fog, sky }`.
Levels: Roadblock, Village checkpoint, Harbour depot (port Claudov, Khamsin or Simoun pieces if that is faster).

**Occupier AI** (raid lane): `spawnOccupiers(scene, level.enemies) -> list`, `updateOccupiers(list, dt, world)` with
`world = { player: { pos, eye, crouch }, raycast(from, dir, max) -> { dist, object } | null, hurtPlayer(damage, from) }`.
Each enemy root mesh has `userData.actor = { hurt(damage, part) -> { kill }, dead, loot }` so core's hitscan can damage it.

**Rebel body** (operator lane): `buildRebel(looks) -> Promise<{ group, mixer, setLooks(looks), idle() }>`; also used for the
first-person sleeves (`sleeveColour(looks)`). `buildOccupierBody(variant)` for the raid lane once ready (raid uses capsules until then).

**Campaign** (campaign lane): rebels `{ id, name, level, xp, wounded, looks, kit: { primary, sidearm, armour, pockets[] } }`; weapon
instances `{ id: 'ak47', mods: { muzzle, optic, handguard, foregrip, grip, stock, mag } }` (grip = pistol grip; foregrips need the
Zenitco handguard); attachment parts live in the stash as counts keyed by part id. Exports `applyRaid(c, regionId, { outcome, rebelId,
loot, xp })`, `stashAdd(c, items)`, `stashTake(c, item)`, `targets(c)`, `moveBand(c, regionId)`, `endTurn(c)`.

**Workbench** (workbench lane): `ATTACHMENTS` data, `applyMods(akGroup, mods)` (shows/hides model parts; `ZENITCO_PARTS` in
`src/model-ak47.js` names the nodes), `gunStats(def, mods) -> def'`, `openWorkbench(container, weapon, stash, onChange)`.

**Audio** (audio lane): `initAudio(settings, { camera })` called once by core (done), listener follows the screen camera; `setVolume(bus, v)`, `mute(on)`; everything else by events.
