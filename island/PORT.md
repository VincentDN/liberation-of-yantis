# island/: Partisan's campaign, ported whole

Source: VincentDN/partisan-project main b6d9324, `map/` (entry `map/map.js` -> `map-runtime.js` + `hd2d.js`) and everything it
imports (`shared/campaign/`, `shared/inventory/`, the `convoy/` rules the campaign uses for auto-resolve and squads, `band/troops.js`).
Copied by `tools/dev/island/port-partisan.mjs` with Partisan's folder layout; the only mechanical change is `../` module paths ->
bare `pp/<path>` (island.html's import map: `"pp/": "./island/"`), because the jam forbids `../`.

To re-port after Partisan changes: run the tool on a Partisan checkout, then re-apply the LoYa changes below (each is marked
`LoYa` in the code).

## LoYa changes on top of the port

| File | Change |
| --- | --- |
| `island.html` | Partisan's `map/index.html` at the dist root: LoYa title, fonts, `loya/theme.css`, import map with `pp/` |
| `map/map.js` | Sprite layer -> `loya/soldier-parties.js` (Claudov militia/Warden bodies; Partisan's sprite art is murky, never ship) |
| `map/vehicles.js`, `map/aftermath.js` | Every vehicle is Claudov's baked army truck, cab facing the way it drives; wrecks are the baked burnt truck |
| `map/terrain.js`, `map/water.js`, `map/map-runtime.js` | v1 warm palette (terrain tints, haze, sky light) and v1 warm teal sea |
| `map/campaign-shell.js` | Brand "YANTIS", no subtitle (no eyebrow text) |
| `map/campaign-ui.js` | Attack -> `loya/bridge.js` launch (Claudov raid); perks section; guns -> `index.html#workbench`; band/ screen not ported |
| `map/travel.js` | Always a campaign (no `?campaign` needed), `#new` restarts, `loya-result` taken in before settling |
| `map/campaign-ambience.js` | Paths through `pp/` |
| `shared/campaign/state.js`, `store.js` | Save key `loya-campaign-v1`; fighters keep `career`, `perks`, `cosmetics`; no migration of Partisan saves |
| `shared/topbar.js` | LoYa top bar (main menu, range, workbench) instead of Partisan's site bar and music player (music files not shipped) |
| `shared/inventory/foley.js` | Partisan's recorded foley bank not shipped; the synthesised fallback plays |
| `loya/` | `bridge.js` (loya-op / loya-result, docs/loya/BRIDGE.md), `perks.js` (levels, slow-mo 2 points a rank), `soldier-parties.js`, `theme.css` |

Checks: `node tools/dev/island/test-flow.mjs dist [extracted|killed|timeout]` (island -> roadblock -> operator screen -> result settled).
| `island.html`, `island/loya/theme.css` | Loading screen in Claudov's match-loading look (title, one line, step, thin bar) over the whole window; top bar and HUD hidden until the map is up (Vincent 8 Dec: no Partisan loader) |
| `island/loya/music.js` | Always a song on the map: the menu's or the after-raid song carries on (sessionStorage `loya-music`, written by core), then the shared list (`songs.js`) |
| `island/loya/bridge.js` `openLoadout`, `perks.js`, `campaign-ui.js` | "Loadout and looks" under the band card and per rebel in the band panel: opens the game's operator screen with op `loadout` |
| `tools/dev/island/deploy-motion.sh` | Deploy step: map soldiers walk with the baked Mixamo clips the Wardens use (soldier-motion.json in dist only) |
