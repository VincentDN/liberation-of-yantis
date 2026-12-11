# LoYa lanes (restart 8 Dec, updated 11 Dec: stealth build, stash lane, Gemini)

Rule zero: **port, never reinvent.** Claudov (this repo) is the combat and extraction loop; Partisan (`VincentDN/partisan-project`
`main`) is the island campaign; the v1 archive (`archive/loya-v1-*`) only fills gaps. Writing a new version of a system that already
exists needs Vincent's yes. Branch `claude/loya2-<lane>` from `beta`; the core thread merges lanes into `beta`, and promotes tested builds from `beta` to `main` (what Vincent plays) with `git push origin beta:main`; nobody commits to `main` directly. Lanes talk through the core event bus and
`EFC.loya` (docs/loya/BRIDGE.md), never by editing each other's files. Gemini agents also work here on `neon/<task>` branches and merge into `beta`; before each task read new non-Claude commits in your
files and build on them. Checks before each commit: `python3 build.py`,
`python3 tools/dev/check_decl.py`, `node tools/dev/efc/smoke.mjs`, plus your focused `tools/dev/efc/test-*.mjs`. Headless and muted.

| Lane | Owns | Delivers |
| --- | --- | --- |
| **core** | `build.py`, `shell.html`, `src/efc/00-efc-core.js`, `46-efc-music.js`, `50-efc-ui-menu.js`, `55-efc-opening.js`, `57-efc-title.js`, `88*`-`90*`, `tools/dev/loya/`, `i18n/`, `tools/dev/efc/smoke.mjs`, `.github/`, `NOTICE.md`, `README.md`, `AGENTS.md`, `docs/loya/` | Branding (title, menu, icons), solo-only menu, Campaign entry, bridge, changelog, CI, perf (soft targets), merges and promotions, owner fixes not owned by a lane |
| **campaign** (was island; branch `claude/loya2-campaign`) | `island.html`, `island/**`, `tools/dev/island/**` | Partisan's campaign map (`map/`, `shared/campaign/`, its island, regions, columns, aftermath, HUD, journal, ambience) ported as a root page in the Claudov menu look; LoYa save `loya-campaign-v1`; operations per region and their map; roster, XP, perks (slow-mo costs more), wounds, recruits, win/lose; reads `loya-result` |
| **raid** | `src/efc/10-efc-raid*.js`, `40*-efc-warden*.js`, `40b`, `40c`, `41`, `43`, `45*`, `60-efc-claudov*.js`, `82-*.js`, `83-*.js`, `78-efc-slowmo.js`, `24-efc-loot-tables.js`, new `91-efc-loya-raid.js` | Launch a Claudov raid from `loya-op` (map, night, seed), write `loya-result`, map operations to inserts/extracts, Occupier naming in player text (Wardens = Occupier, red accents kept), slow-mo on T as a ranked perk (F2), solo raid tuning |
| **missions** (folded into raid from 11 Dec; `claude/loya2-missions`) | `src/efc/94*-efc-loya-*.js`, `tools/dev/efc/test-loya-missions.mjs`, `test-loya-convoy.mjs`, `loya-map-sheet.mjs` | New maps for the campaign's mission types: outpost (Kastri) and convoy ambush (Lykos pass); maps op 'outpost' and 'column' onto them |
| **stash** (new 11 Dec; Gemini's `LOYA-ui` work) | `25-efc-grid.js`, `50-efc-ui-hideout.js`, `55-efc-operator.js`, `81-efc-inv-foley.js`, `92e-efc-loya-inventory-ui.js`, `tools/dev/efc/test-grid-placement|inventory-*|items|operator.mjs` | Stash and backpack screens on Claudov's inventory: F16-F19 (icon rotation, tall rifle slots, bigger icons, dark scrollbars; the `shell.html` CSS part goes through core) |
| **operator** | new `92-efc-loya-operator*.js` (not `92e`), `93*-efc-loya-*.js`, cosmetic textures under `assets/loya/`, heads under `assets/characters/` | P0-4 operator screen on the game page (Claudov soldier body, one idle pose with subtle shifting, pose as data), P0-1 militia cosmetics per rebel shown on the screen and in first person; writes `loya-rebel-look` |
| **workbench** | `50-efc-ui-workbench.js`, `22-efc-stash-mods.js`, `18*-efc-*.js` gun files, `66-efc-range*.js`, `assets/guns/` | P0-2 AK-47 from Claudov's AK-74M Zenitco model (CC BY), low-poly minimal texture (F4), as the only moddable gun with v1's 7 slots / 26 parts on Claudov's workbench and stash mods; P0-3 bunker range (older simple room, every gun and AK part on tables) |

Engine files (`src/*.js`, French) belong to core: a lane that needs an engine hook asks core with the exact change. (10 Dec: the
workbench FPS pose and cant were changed in `06-weapons.js` and `06c-models.js`; they affect every gun's viewmodel: WAI, Vincent 11 Dec.)
