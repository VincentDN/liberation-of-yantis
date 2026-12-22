# `dist/` Size Report (N17)

Generated on `origin/beta` (`9c32e88`). Total `dist/`: **451 files**, **126.9 MB** (121.00 MiB).

## First-frame transfer totals (measured headless against `dist/`)

- `index.html` (to menu ready + title backdrop iframe): **37 requests**, **18.22 MB** (17.38 MiB)
- `island.html` (to first WebGL canvas frame): **145 requests**, **5.78 MB** (5.51 MiB)
- Both pages are well under the jam 50 MB first-frame budget, though `dist/` as a whole is 126.9 MB.

## 40 largest files in `dist/`

| # | File | Size | Loaded at first frame |
| ---: | --- | ---: | --- |
| 1 | `dist/sfx/barks.6df7fa13.js` | 23.90 MiB (24477 KiB) | Neither (lazy-loaded on raid/map start) |
| 2 | `dist/tex/partisan.213d7099.js` | 4.99 MiB (5106 KiB) | `index.html` |
| 3 | `dist/showcase/assets/audio/abdulena.mp3` | 4.01 MiB (4107 KiB) | Neither (unused `showcase/` page/audio) |
| 4 | `dist/index.html` | 3.67 MiB (3761 KiB) | `index.html` |
| 5 | `dist/sfx/pain.b75f82ea.js` | 3.61 MiB (3699 KiB) | Neither (lazy-loaded on raid/map start) |
| 6 | `dist/sfx/realism_body.3f594559.js` | 3.06 MiB (3134 KiB) | Neither (lazy-loaded on raid/map start) |
| 7 | `dist/showcase/assets/audio/duce-uniform.mp3` | 2.72 MiB (2781 KiB) | Neither (unused `showcase/` page/audio) |
| 8 | `dist/music/bed-drone.be0f530d.ogg` | 2.53 MiB (2595 KiB) | Neither (streamed on demand) |
| 9 | `dist/sfx/realism_fire.243ea946.js` | 2.13 MiB (2181 KiB) | Neither (lazy-loaded on raid/map start) |
| 10 | `dist/island/assets/audio/victory/khrapa-yantis.mp3` | 1.72 MiB (1759 KiB) | Neither (played on campaign victory) |
| 11 | `dist/showcase/assets/models/weapons/stg44-2044-a.glb` | 1.71 MiB (1751 KiB) | Neither (unused `showcase/` page/audio) |
| 12 | `dist/guns/akm.f4cf6b27.glb` | 1.53 MiB (1569 KiB) | `index.html` |
| 13 | `dist/sfx/armes.964930aa.js` | 1.52 MiB (1561 KiB) | Neither (lazy-loaded on raid/map start) |
| 14 | `dist/showcase/assets/models/weapons/stg44-2044-b.glb` | 1.41 MiB (1441 KiB) | Neither (unused `showcase/` page/audio) |
| 15 | `dist/showcase/assets/audio/campaign-acoustic-guitars.mp3` | 1.36 MiB (1391 KiB) | Neither (unused `showcase/` page/audio) |
| 16 | `dist/showcase/assets/models/weapons/light-surefire.glb` | 1.29 MiB (1316 KiB) | Neither (unused `showcase/` page/audio) |
| 17 | `dist/sfx/inventory_foley.e93625d5.js` | 1.27 MiB (1300 KiB) | Neither (lazy-loaded on raid/map start) |
| 18 | `dist/music/menu-theme.2a4dcd4f.ogg` | 1.24 MiB (1266 KiB) | Neither (streamed on demand) |
| 19 | `dist/sfx/weapon_foley.f8e198ff.js` | 1.18 MiB (1210 KiB) | Neither (lazy-loaded on raid/map start) |
| 20 | `dist/tex/sky_kloppenheim_02.21aa8c20.js` | 1.15 MiB (1179 KiB) | Neither (lazy-loaded per map) |
| 21 | `dist/showcase/assets/models/weapons/stg44-2044-astra-a.glb` | 1.15 MiB (1173 KiB) | Neither (unused `showcase/` page/audio) |
| 22 | `dist/showcase/assets/models/weapons/stg44-2044-astra-b.glb` | 1.14 MiB (1165 KiB) | Neither (unused `showcase/` page/audio) |
| 23 | `dist/music/bed-wastelands.560e4089.ogg` | 0.99 MiB (1013 KiB) | Neither (streamed on demand) |
| 24 | `dist/sfx/amb_meltem.ae69d1b2.js` | 0.94 MiB (961 KiB) | Neither (lazy-loaded on raid/map start) |
| 25 | `dist/sfx/amb_embruns.f5da852f.js` | 0.87 MiB (889 KiB) | Neither (lazy-loaded on raid/map start) |
| 26 | `dist/guns/badger.963b344a.glb` | 0.85 MiB (869 KiB) | `index.html` |
| 27 | `dist/tex/bark.096f5e9f.js` | 0.84 MiB (862 KiB) | Neither (lazy-loaded per map) |
| 28 | `dist/tex/three.b9568eee.js` | 0.84 MiB (861 KiB) | `index.html` |
| 29 | `dist/sfx/amb_tephra.87e6660b.js` | 0.81 MiB (827 KiB) | Neither (lazy-loaded on raid/map start) |
| 30 | `dist/island/assets/textures/terrain/dry_ground_rocks.jpg` | 0.79 MiB (807 KiB) | `island.html` |
| 31 | `dist/music/bed-machines.de21df7c.ogg` | 0.78 MiB (803 KiB) | Neither (streamed on demand) |
| 32 | `dist/tex/pavers.459d3886.js` | 0.77 MiB (788 KiB) | Neither (lazy-loaded per map) |
| 33 | `dist/tex/asphalt.34e7b3dc.js` | 0.75 MiB (771 KiB) | Neither (lazy-loaded per map) |
| 34 | `dist/island/assets/textures/terrain/aerial_rocks_02.jpg` | 0.75 MiB (768 KiB) | `island.html` |
| 35 | `dist/guns/bren.466c05a6.glb` | 0.74 MiB (754 KiB) | `index.html` |
| 36 | `dist/tex/pathgravel.56df6980.js` | 0.72 MiB (742 KiB) | Neither (lazy-loaded per map) |
| 37 | `dist/island/assets/textures/terrain/snow_field_aerial.jpg` | 0.72 MiB (737 KiB) | `island.html` |
| 38 | `dist/sfx/amb_stratus.1e0f816b.js` | 0.68 MiB (698 KiB) | Neither (lazy-loaded on raid/map start) |
| 39 | `dist/music/radio-yantis-a.8e03cd5f.ogg` | 0.68 MiB (697 KiB) | `index.html` |
| 40 | `dist/tex/cobble.39d7bc2e.js` | 0.68 MiB (693 KiB) | Neither (lazy-loaded per map) |

## Lazy-load and size-reduction suggestions (for core)

1. **Defer `tex/partisan.*.js` (5.23 MB)** — Loaded synchronously by `index.html` `<script>` before the title menu even renders. Load it on demand when entering the operator screen, workbench, or a raid.
2. **Defer `dist/guns/*.glb` preloads (5.56 MB across 9 GLBs)** — `index.html` fetches all 9 rifle/SMG GLBs (`akm`, `badger`, `bren`, `g3`, `rpkc`, `vz58`, `ia2`, `m4a1`, `vz58b`) at boot; load only the equipped gun for the operator preview and fetch others when needed in workbench/raid.
3. **Drop unused `dist/showcase/` assets from the jam build (~15+ MB)** — `stg44-2044-*.glb`, `light-surefire.glb`, `abdulena.mp3`, `duce-uniform.mp3`, and `campaign-acoustic-guitars.mp3` are never loaded by `index.html` or `island.html` (only `showcase/intro/` is used for the title backdrop).
4. **Deduplicate `three.module.min.js` (687 KiB × 2 + `tex/three.*.js` 882 KiB)** — `index.html` loads `tex/three.*.js` and the title iframe loads a second copy from `showcase/vendor/three/`. Sharing one vendored copy saves ~687 KiB at first frame.
5. **Trim unused `island/convoy/**` JS imports on `island.html`** — `island.html` statically imports Partisan tactical convoy simulation modules (`sim*.js`, `ai*.js`, `levels/*.js`) at startup even though LoYa launches raids on `index.html`.
6. **Defer `assets/vendor/peerjs-1.5.5.min.js` (87 KiB)** — Solo jam demo hides multiplayer; no need to fetch PeerJS on first frame.
7. **Audio packs (`sfx/barks.*.js` 25.1 MB, `pain` 3.8 MB, `realism_body` 3.2 MB)** — Already lazy-loaded (not fetched at first frame), but represent the largest share of the 126.9 MB upload bundle if total archive size ever needs shrinking.

## What a new player downloads (W96, 22 Dec 2026)

Measured with `node tools/dev/loya/load-weight.mjs` (serves gzip as GitHub Pages does; `ALL=1` lists every file). MB sent, first campaign
raid at the Oros roadblock, empty browser cache.

| Stage | Before | After |
|---|---|---|
| Menu | 2.73 | 2.86 (beta grew meanwhile) |
| Leaving the menu (guns, bodies, faces) | 12.12 | 9.58 |
| Loading the raid and its first seconds | 26.09 | 18.37 |
| Island page (one song of several is picked: up to 1 MB more or less) | 6.52 | 4.26 to 5.25 |
| Fetched quietly while the island map is on screen | 0 | 30.02 |
| Left for a first raid started from the island | everything above | 1.37 |

- `barks` and `pain` are split by `build.py` (`SFX_FIRST`): the first takes with the raid, the rest as `<pack>_more1..n` from 10 s into it
  (`89e-efc-loya-soundwarm.js`). No take is dropped (`test-loya-sound-ready.mjs` counts them against the sources).
- `tools/glb_light.py` rounds model numbers at build time so gzip packs them better; sources stay as they are. `tools/glb_webp.py` (by
  hand) turned the two rebel head textures from PNG to WebP. Four island ground pictures were saved again at quality 92.
- `island/loya/ahead.js` fetches the files `build.py` lists in `<meta name="efc-ahead">`, one at a time, not on a data-saving connection.
- `tools/glb_pack.py` packs the four body files (occupiers, wardrobe, militia, townswomen) in `dist/`: 6.4 to 5.2 MB sent, the occupiers 3.94 to
  3.14. `efcGlbUnpack` (`00b-efc-lazy.js`) puts the triangle lists back. `test-glb-pack.mjs` checks every triangle against the sources.
