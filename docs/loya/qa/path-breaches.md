# Jam Path Check Report (N18)

Generated on `origin/beta` (`9c32e88`) by running `node tools/dev/loya/check-dist.mjs dist` plus a full scan for `../` and `/api/` references across `dist/` and source files. Report only — no code was changed.

## `check-dist.mjs` summary

- `dist/`: 451 files, 126.9 MB
- Exit code: `1` (20 path rule breaches reported by `check-dist.mjs`)
- `dist/island.html` and `dist/island/**`: **0 breaches** (`island.html` already maps `pp/` cleanly and rewrites `GLTFLoader` to `three/addons/utils/`).

## 1. Breaches in `dist/index.html` (`/api/` calls)

All `/api/` references come from inherited Riposte account/cloud-arsenal code. Accounts and online features are hidden/unused in the solo jam demo, so none of these fire during normal demo play.

| Dist file & line | Source file & line | Reference | Flagged by `check-dist.mjs` | Demo page usage |
| --- | --- | --- | --- | --- |
| `dist/index.html:8468` | `src/09p-avatar.js:147` | `im.src = '/api/avatar?v=' + u.avatar` | Yes | `index.html` (dormant: account avatar editor, gated behind `ACCT.user`) |
| `dist/index.html:6434` | `src/06r-arsenal.js:319` | `fetch('/api/arsenal', ...)` | No (not in regex) | `index.html` (dormant: cloud arsenal sync, gated behind account) |
| `dist/index.html:8179` | `src/09j-compte.js:36` | `fetch('/api/' + name, ...)` | No (concatenated) | `index.html` (dormant: account API helper) |
| `dist/index.html:8188` | `src/09j-compte.js:79` | `<img src="/api/avatar?...">` | No (template literal) | `index.html` (dormant: avatar renderer, gated behind `user.avatar`) |
| `dist/index.html:8284` | `src/09j-compte.js:374` | `fetch('/api/account-export', ...)` | No (fetch call) | `index.html` (dormant: account data export button) |

## 2. `../` breaches actively loaded by the demo (`index.html`)

`src/efc/55-efc-opening.js:24` embeds `showcase/intro/` in an `<iframe>` (`#efcIntroFrame`) as the live title-screen backdrop on `index.html`. These three breaches are loaded at startup:

| Dist file & line | Reference | Demo page usage |
| --- | --- | --- |
| `dist/showcase/intro/index.html:7` | `href="../shared/loader.css"` | `index.html` (title backdrop iframe) |
| `dist/showcase/intro/workbench.js:10` | `import ... from '../shared/loader.js'` | `index.html` (title backdrop iframe) |
| `dist/showcase/vendor/three/examples/jsm/loaders/GLTFLoader.js:68` | `import { toTrianglesDrawMode } from '../utils/BufferGeometryUtils.js'` | `index.html` (imported by `showcase/intro/workbench.js` via `three/addons/loaders/GLTFLoader.js`) |

## 3. `../` breaches in `showcase/` pages not used by the jam demo

These files live under `dist/showcase/` (inherited Claudov/Partisan module index and StG 44 workbench pages). None are loaded by `index.html` or `island.html` during the LoYa demo flow (`dist/index.html:487` only has a footer link to `showcase/modules/`, and `src/efc/72-efc-stg44-native.js:83` sets `EFC_EXT.benchPreview = 'showcase/workbench/stg44/raid-preview.html'`).

| Dist file & line | Reference | Demo page usage |
| --- | --- | --- |
| `dist/showcase/modules/index.html:8` | `href="../assets/img/favicon.svg"` | None (standalone dev/module index) |
| `dist/showcase/modules/index.html:58` | `href="../../"` | None (standalone dev/module index) |
| `dist/showcase/modules/index.html:76` | `href="../../"` | None (standalone dev/module index) |
| `dist/showcase/modules/index.html:77` | `href="../workbench/stg44/"` | None (standalone dev/module index) |
| `dist/showcase/modules/index.html:78` | `href="../../#sounds"` | None (standalone dev/module index) |
| `dist/showcase/modules/index.html:79` | `href="../../#bench"` | None (standalone dev/module index) |
| `dist/showcase/modules/index.html:80` | `href="../../?diag"` | None (standalone dev/module index) |
| `dist/showcase/shared/topbar.js:5` | `../shared/topbar.js` (comment/example) | None (also `new URL('../', ...)` on L10 and `'../'` on L54) |
| `dist/showcase/workbench/attachment-model.js:3` | `import {loadModel} from '../shared/model-cache.js'` | None (StG 44 showcase workbench; also `new URL('../assets/...')` on L14, L17, L48, L51) |
| `dist/showcase/workbench/stg44/bench.js:3` | `import * as mech from '../../shared/mech.js'` | None (StG 44 showcase workbench) |
| `dist/showcase/workbench/stg44/index.html:5` | `href="../../modules/"` | None (also `importmap` `../../vendor/...` on L3) |
| `dist/showcase/workbench/stg44/parts.js:2` | `import {real, Z_FWD} from '../attachment-model.js'` | None (StG 44 showcase workbench) |
| `dist/showcase/workbench/stg44/parts.js:3` | `import {buildScope} from '../attachment-mounts.js'` | None (StG 44 showcase workbench) |
| `dist/showcase/workbench/stg44/raid-preview.js:3` | `import { MODELS } from '../../intro/ak15-weapon-customiser/models.js'` | None (dev StG 44 raid preview; also `new URL('../../assets/...')` on L85) |
| `dist/showcase/workbench/stg44/raid-preview.js:4` | `import { loadModel } from '../../shared/model-cache.js'` | None (dev StG 44 raid preview) |
| `dist/showcase/workbench/stg44/rifle.js:4` | `import {correctNeuroMagazines} from '../neuro-magazines.js'` | None (StG 44 showcase workbench; also `new URL('../../assets/...')` on L43) |

*(Additional `new URL('../...')` / `importmap` `../` strings exist in `showcase/shared/music.js`, `showcase/shared/mech.js`, `showcase/workbench/stg44/stage.js`, and `showcase/workbench/stg44/raid-preview.html` — all unused by the jam demo.)*
