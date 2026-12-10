# Dev console error and warning sweep (N22)

Headless Chromium (`--mute-audio`, SwiftShader WebGL) sweep against `origin/beta` (`3146ba2`, built with `python3 build.py`, build `224467e4f7d0`, served locally from `dist/`). Report only — no fixes applied.

## Summary

| Page / flow | `console.error` | `console.warning` | `pageerror` |
|---|---:|---:|---:|
| Title menu (`index.html`) | 1 | 1 | 0 |
| Island (`island.html`) | 0 | 0 | 0 |
| Quick raid (`index.html` → `simoun`) | 1 | 1 | 0 |
| Campaign op (`index.html#loya-op` → `column` / `convoy`) | 1 | 1 | 0 |
| **Total** | **3** | **3** | **0** |

Every `index.html` entry produces the exact same 2 startup messages (one `/api/me` 404 from the inherited Riposte account check and one GLTFLoader extension warning); no gameplay, map-build, or raid-runtime errors or warnings occurred on any page.

---

## 1. Title menu (`index.html`)

Loaded `index.html` at 1280×720, waited for `MATCH.state === "menu"` and `UI.screen === "main"`, plus 3 s settle.

| Level | Count | Message | First stack / source line |
|---|---:|---|---|
| `console.error` | 1 | `Failed to load resource: the server responded with a status of 404 (File not found)` | `http://127.0.0.1:8232/api/me:1:1` |
| `console.warning` | 1 | `THREE.GLTFLoader: Unknown extension "KHR_materials_pbrSpecularGlossiness".` | `http://127.0.0.1:8232/tex/three.b9568eee.js:4145:17` |
| `pageerror` | 0 | — | — |

## 2. Island (`island.html`)

Loaded `island.html` at 1280×720, waited for `#loading` to clear, plus 2.5 s settle.

| Level | Count | Message | First stack / source line |
|---|---:|---|---|
| `console.error` | 0 | — | — |
| `console.warning` | 0 | — | — |
| `pageerror` | 0 | — | — |

## 3. Quick raid (`index.html` → `simoun`)

Loaded `index.html`, awaited `mapEnsure("simoun")`, started a solo raid (`startMatch({})`), stepped 60 ticks (`time: 2.0 s`, `MATCH.state === "playing"`), plus 1 s settle.

| Level | Count | Message | First stack / source line |
|---|---:|---|---|
| `console.error` | 1 | `Failed to load resource: the server responded with a status of 404 (File not found)` | `http://127.0.0.1:8232/api/me:1:1` |
| `console.warning` | 1 | `THREE.GLTFLoader: Unknown extension "KHR_materials_pbrSpecularGlossiness".` | `http://127.0.0.1:8232/tex/three.b9568eee.js:4145:17` |
| `pageerror` | 0 | — | — |

## 4. Campaign op (`index.html#loya-op` → `column` / `convoy`)

Seeded `loya-op` (`{ id: "op-n22", region: "vrisi", op: "column", map: "simoun", night: false, seed: 7, rebel: ... }`), loaded `index.html#loya-op` to `UI.screen === "loyaop"`, clicked `[data-lo=ready]`, waited for `MATCH.state === "playing"` on `MAPL.id === "convoy"`, stepped 60 ticks (`time: 2.1 s`), plus 1 s settle.

| Level | Count | Message | First stack / source line |
|---|---:|---|---|
| `console.error` | 1 | `Failed to load resource: the server responded with a status of 404 (File not found)` | `http://127.0.0.1:8232/api/me:1:1` |
| `console.warning` | 1 | `THREE.GLTFLoader: Unknown extension "KHR_materials_pbrSpecularGlossiness".` | `http://127.0.0.1:8232/tex/three.b9568eee.js:4145:17` |
| `pageerror` | 0 | — | — |

## Notes

- **`/api/me` 404**: emitted on every `index.html` page load by the inherited Riposte account bootstrap (`src/09l-compte.js`), which is unused in the solo offline jam build (also logged in `docs/loya/qa/path-breaches.md` / N18).
- **`KHR_materials_pbrSpecularGlossiness` warning**: emitted once per `index.html` load by `GLTFLoader` in `three.js` r147 when loading an opening-scene / weapon GLB that still declares the deprecated glTF extension.
