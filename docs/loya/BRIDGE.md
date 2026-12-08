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
- `loya-result` (game writes, island consumes and deletes):
  `{ opId, outcome: 'extracted'|'killed'|'timeout', kills, xp, carriedValue, items: [itemId...] }`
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
