# LoYa bridge: island page <-> game page

Two pages at the root of `dist/`, each with its own three.js; they share only `localStorage` and plain relative links.

| Page | What | Owner |
| --- | --- | --- |
| `index.html` | Claudov's game (title, menu, stash, range, workbench, operator screen, raids), built by `build.py` | core + raid, operator, workbench lanes |
| `island.html` + `island/` | Partisan's campaign map, ported (ES modules, own vendored three.js under `island/vendor/`) | island lane |

`build.py` copies `island.html` and `island/` into `dist/` as they are. Everything under `island/` imports with `./` only.

## Keys (JSON in localStorage)

- `loya-campaign-v1` (island lane owns the schema): regions, control, turn, band, roster (rebels with id, name, level, xp, perks,
  wound turns, cosmetics), camp, win/lose. The game page reads it only through `EFC.loya.rebel(id)`; it never writes it.
- `loya-op` (island writes, game consumes and deletes):
  `{ id, region, op, map: 'claudov'|'sable'|'simoun', night: bool, seed, rebel: { id, name, level, perks: { slowmo: 0-3, ... }, cosmetics: { bandana, shirt, pants, hat } } }`
  `rebel` also carries `home` (the true name of the place they come from, or null) and `days` (whole days with the band, or null); the raid
  summary says them ("Ana, of Vrisi. Two seasons with the band."). The save's fighters keep `home` (settlement id), `homeName`, `joined`
  (campaign day) and, for volunteers of older saves, `name` (`island/loya/people.js`); a Quick raid reads them there.
- `loya-result` (game writes, island consumes and deletes):
  `{ opId, outcome: 'extracted'|'killed'|'timeout', kills, xp, carriedValue, items: [itemId...] }`
  Quick raids (title menu, 11 Dec) write it too, with no trip to the island: `{ opId: 'quick-…', quick: true, raids, extracted, map,
  rebel, outcome, kills, xp, xpBy?: { [rebelId]: xp }, carriedValue, items }`. A Quick raid takes Claudov's free loadout (SKS, 30 rounds); its extracted items
  are banked in Claudov's stash (the Resistance stash) as any raid's are. Quick raids played before the island opens add up in one
  result; a waiting operation result is never overwritten. The island (`island/loya/bridge.js` takeQuick) gives the XP to `rebel` (the
  band's first fit fighter, chosen by the game page from `c.band.fighters`), writes a `quick-raid` journal entry and says it on the
  map; it touches no deployment and no settlement.
- `loya-rebel-look` (operator lane): cosmetics edits made on the operator screen, `{ rebelId: { bandana, shirt, pants, hat } }`;
  the island folds it into the roster on return.
- Claudov's own stash and inventory keys stay as they are: **Claudov's stash is the Resistance stash.**

## Navigation

- Title "Campaign" / "Continue" → `island.html`.
- Island "Launch operation" writes `loya-op` → `index.html#loya-op`.
- Game page with `#loya-op`: skips the title, opens the operator screen for that rebel (P0-4), Ready up starts the raid on `map`
  with Claudov's raid rules; the raid end writes `loya-result` → `island.html#result`.
- Island "Range" / "Workbench" → `index.html#range` / `index.html#workbench`.

Game-side code: `src/efc/90-efc-loya-bridge.js` (core) exposes `EFC.loya = { op, rebel(id), finish(result), toIsland(hash) }`
and emits `loya:op` on the core event bus; lanes listen there instead of reading the keys themselves.
