# Files in `dist/` that nothing loads (G26)

21 Dec 2026, on `beta` with the G25 fixes. Report only: nothing was deleted and `build.py` was not changed.

**22 Dec: done in `build.py` (S79, Vincent's yes), with two differences.** The `kloppenheim_02` sky stays, because night raids use it now, and so does the
APC wreck, which is tiny and may serve the convoy work. The sources stay in the repository. `test-loya-packs.mjs` fails when a map names a pack that is left out.

`dist/` holds **467 files, 125.3 MB**. A full session fetched 303; 164 files (34.6 MB) were never asked for.
**20.6 MB of that could go.** The rest is there on purpose or loads on a path the sweep did not take.

How it was measured: `tools/dev/loya/console-sweep.mjs` (request log of the test server) on the menus, Settings, stash, workbench, operator, the
range, a Quick raid on all nine Quick raid maps, a campaign operation and the island page, on low graphics, plus the menus, island, Claudov and
Khamsin on high. Every unfetched group was then looked up in the code. The reasons below come from that reading, not from a run without the files:
whoever drops a group should run the sweep again after. The sealed soldier clips and test guns are only in the Pages build, so they are not counted here.

## Could go

| Group | Files | Size | Why it was not loaded | `build.py` rule that would drop it |
| --- | ---: | ---: | --- | --- |
| Old menu songs | 3 | 8.48 MB | No longer in the radio's track list (`EFC_MENU_TRACKS`, `EFC_SONGS`); `build.py` still names them in the music table | remove the `for track in ("duce-uniform", "abdulena", "campaign-acoustic-guitars")` loop and the three files from the showcase copy |
| Partisan StG 44 workbench: page, its models and shared scripts | 96 | 8.41 MB | The game's own 3D bench (`50b`) replaced it: the one gun with mod slots (AK-47) never opens the old iframe. Only way in left: the "Module index" link in the developer panel (`shell.html:3315`), which `test-bench.mjs` checks | replace `copytree("showcase", …)` by the `showcase/intro/` set: `intro/` without `ak15-weapon-customiser/mech.js` and `sfx.js`, `shared/loader.js` and `.css`, `assets/models/weapons/ak-74m-zenitco.glb`, `assets/lighting/`, `vendor/three/`; drop the `showcase_foley` step, the link and its test lines |
| Snow and volcano sound beds, volcano ash | 3 | 1.85 MB | Central Station and Quarry now use `amb_floreal` and `amb_simoun`; the Quarry no longer lists the ash surface | skip `amb_givre`, `amb_tephra` in the `assets/sfx/*/` loop and `ash` in the `assets/tex/*/` loop. Same condition as the skies |
| Skies of maps since re-dressed | 6 | 1.77 MB | Central Station, Classical Centre and Quarry now use the clear `kloofendal_48d` sky | skip these keys in the `assets/sky/*.webp` loop. Needed again only if a district's `on` switch is set to false |
| Island leftovers | 5 | 43 KB | Port notes, two stylesheets no page links, a wreck model no code names | `ignore=` list on `copytree("island", …)` |

## Stays

| Group | Files | Size | Why it was not loaded |
| --- | ---: | ---: | --- |
| Songs and range voices | 18 | 10.16 MB | Picked at random or in Settings, or streamed later in the range (`46`, `56`, `66-efc-range-hideout`): one session hears a few |
| Campaign moments the sweep did not reach | 4 | 2.03 MB | Victory song, end screen APC, truck wreck after a won ambush, fighter kit screen: each is named in the island's code |
| Stratus (retired map) | 5 | 1.06 MB | Retired on purpose (`dep: true` in `src/02-map.js`), kept |
| Icons, manifest, robots, sitemap, link preview | 12 | 0.26 MB | Asked for by the browser, search engines or link previews, not by the page |
| French voices | 1 | 0.26 MB | Only when the language is French |
| Full-size skies | 2 | 0.23 MB | Loaded on medium graphics and up; most of the sweep ran on low (which takes the `_lo` files) |
| Licences and credits | 9 | 0.05 MB | Must travel with the files they cover. If the showcase group goes, trim `asset-credits.json` to match |

## Every file

**Old menu songs** (could go)

- `showcase/assets/audio/`: abdulena.mp3 (4.21 MB), duce-uniform.mp3 (2.85 MB), campaign-acoustic-guitars.mp3 (1.42 MB)

**Partisan StG 44 workbench: page, its models and shared scripts** (could go)

- `showcase/assets/audio/foley/`: manifest.json (1 KB)
- `showcase/assets/audio/foley/click/`: hf_click-3.mp3 (2 KB), hf_click-4.mp3 (2 KB), hf_click-5.mp3 (2 KB), hf_click-6.mp3 (2 KB), hf_click-2.mp3 (2 KB), hf_click-1.mp3 (2 KB)
- `showcase/assets/audio/foley/clunk/`: hf_clunk-2.mp3 (3 KB), hf_clunk-9.mp3 (3 KB), hf_clunk-7.mp3 (3 KB), hf_clunk-3.mp3 (3 KB), hf_clunk-8.mp3 (2 KB), hf_clunk-5.mp3 (2 KB), hf_clunk-4.mp3 (2 KB), hf_clunk-1.mp3 (2 KB), hf_clunk-6.mp3 (2 KB)
- `showcase/assets/audio/foley/handle/`: hf_handle-3.mp3 (4 KB), hf_handle-2.mp3 (3 KB), hf_handle-5.mp3 (3 KB), hf_handle-1.mp3 (3 KB), hf_handle-6.mp3 (3 KB), hf_handle-4.mp3 (2 KB)
- `showcase/assets/audio/foley/hit/`: hf_hit-3.mp3 (4 KB), hf_hit-4.mp3 (3 KB), hf_hit-1.mp3 (3 KB), hf_hit-5.mp3 (3 KB), hf_hit-6.mp3 (2 KB), hf_hit-2.mp3 (2 KB)
- `showcase/assets/audio/foley/long/`: hf_long-1.mp3 (8 KB), hf_long-3.mp3 (6 KB), hf_long-7.mp3 (6 KB), hf_long-6.mp3 (5 KB), hf_long-8.mp3 (5 KB), hf_long-5.mp3 (5 KB), hf_long-4.mp3 (5 KB), hf_long-2.mp3 (5 KB), hf_long-9.mp3 (5 KB)
- `showcase/assets/audio/foley/ratchet/`: hf_ratchet-2.mp3 (8 KB), hf_ratchet-3.mp3 (7 KB), hf_ratchet-6.mp3 (6 KB), hf_ratchet-5.mp3 (6 KB), hf_ratchet-1.mp3 (6 KB), hf_ratchet-4.mp3 (5 KB)
- `showcase/assets/audio/foley/slide/`: hf_slide-6.mp3 (5 KB), hf_slide-3.mp3 (5 KB), hf_slide-2.mp3 (5 KB), hf_slide-4.mp3 (5 KB), hf_slide-5.mp3 (5 KB), hf_slide-1.mp3 (5 KB)
- `showcase/assets/img/`: favicon.svg (31 KB)
- `showcase/assets/models/weapons/`: stg44-2044-a.glb (1.79 MB), stg44-2044-b.glb (1.48 MB), light-surefire.glb (1.35 MB), stg44-2044-astra-a.glb (1.20 MB), stg44-2044-astra-b.glb (1.19 MB), ak-15k.glb (0.40 MB), collimator-set.glb (0.20 MB), eotech.glb (0.09 MB), scope-zf4.glb (0.09 MB), peq15.glb (0.07 MB), muzzle-set.glb (0.06 MB), grip-afg.glb (42 KB), peq2.glb (30 KB), grip-rvg.glb (17 KB), g3-bipod.glb (12 KB)
- `showcase/intro/ak15-weapon-customiser/`: mech.js (14 KB), sfx.js (3 KB)
- `showcase/modules/`: index.html (4 KB)
- `showcase/shared/`: mech.js (17 KB), music.js (12 KB), bench-audio.js (11 KB), topbar.js (5 KB), sound-layer.js (4 KB), topbar.css (4 KB), music-ui.js (3 KB), model-cache.js (2 KB), sfx.js (1 KB), frame.js (0 KB)
- `showcase/vendor/three/examples/jsm/controls/`: OrbitControls.js (32 KB)
- `showcase/vendor/three/examples/jsm/utils/`: SkeletonUtils.js (9 KB)
- `showcase/workbench/`: attachment-model.js (4 KB), attachment-mounts.js (2 KB), neuro-magazines.js (1 KB)
- `showcase/workbench/stg44/`: bench.js (10 KB), raid-preview.js (7 KB), parts.js (4 KB), panel.js (4 KB), finish.js (4 KB), rifle.js (4 KB), bench.css (3 KB), index.html (2 KB), showroom.js (1 KB), stage.js (1 KB), build-state.js (1 KB), raid-preview.html (1 KB), floor.js (1 KB)

**Snow and volcano sound beds, volcano ash** (could go)

- `sfx/`: amb_tephra.87e6660b.js (0.85 MB), amb_givre.ad5891e7.js (0.66 MB)
- `tex/`: ash.4eb918ce.js (0.34 MB)

**Skies of maps since re-dressed** (could go)

- `tex/`: sky_kloppenheim_02.21aa8c20.js (1.21 MB), sky_kloppenheim_02_lo.5e1cddcc.js (0.21 MB), sky_sunflowers.c7df20eb.js (0.20 MB), sky_wasteland_feu.ba40c7cb.js (0.07 MB), sky_sunflowers_lo.0d28e3ec.js (0.06 MB), sky_wasteland_feu_lo.353850ac.js (21 KB)

**Island leftovers** (could go)

- `island/`: PORT.md (3 KB)
- `island/assets/models/vehicles/`: occupier-apc-wreck.glb (33 KB)
- `island/shared/`: panel-ui.css (7 KB), tokens.css (0 KB)
- `island/vendor/`: VENDORED.txt (0 KB)

**Songs and range voices** (stays)

- `music/`: menu-theme.2a4dcd4f.ogg (1.30 MB), folk-settlement.38f5f7a3.ogg (1.19 MB), folk-caravan.acd63f36.ogg (1.03 MB), folk-scavenger.3b69a05d.ogg (0.73 MB), radio-yantis-c.4f7d6c12.ogg (0.70 MB), radio-lailo-a.707b1044.ogg (0.70 MB), radio-yantis-b.12da5895.ogg (0.69 MB), radio-lailo-b.303e90e0.ogg (0.69 MB), folk-prelude.14331e14.ogg (0.53 MB), range-hideout-amb-room-2.0d15a403.ogg (0.44 MB), folk-river.a3161bae.ogg (0.43 MB), folk-three-guitars.2fdde888.ogg (0.33 MB), range-hideout-voices-1.6d3db6a7.ogg (0.33 MB), range-hideout-voices-2.28273541.ogg (0.28 MB), range-hideout-amb-room-1.a8fd2e0a.ogg (0.27 MB), folk-mandolin.ebf5ab17.ogg (0.20 MB), folk-accordion.b0c30493.ogg (0.16 MB), folk-ballad.ffc2d282.ogg (0.16 MB)

**Campaign moments the sweep did not reach** (stays)

- `island/assets/audio/victory/`: khrapa-yantis.mp3 (1.80 MB)
- `island/assets/models/vehicles/`: occupier-apc.glb (30 KB), occupier-truck-wreck.glb (28 KB)
- `island/convoy/data/`: inventory-items.json (0.17 MB)

**Stratus (retired map)** (stays)

- `maps/`: stratus.4418edf1.webp (0.20 MB)
- `sfx/`: amb_stratus.1e0f816b.js (0.71 MB)
- `tex/`: fx_cristal.48842a55.js (0.08 MB), sky_qwantani_dawn.d6b2801a.js (0.05 MB), sky_qwantani_dawn_lo.7976bfc4.js (15 KB)

**Icons, manifest, robots, sitemap, link preview** (stays)

- `./`: favicon.ico (6 KB), manifest.webmanifest (1 KB), sitemap.xml (0 KB), robots.txt (0 KB)
- `icons/`: apercu.00d9d361.jpg (0.08 MB), icon-512.acbd5369.png (0.07 MB), maskable-512.1ab76135.png (0.05 MB), icon-192.f4e280a0.png (17 KB), apple-touch-icon.02df7fd2.png (17 KB), maskable-192.ded151aa.png (12 KB), favicon-96.441b58d1.png (6 KB), favicon-64.3fc6ad45.png (4 KB)

**French voices** (stays)

- `sfx/`: voix_fr.e8c63b4c.js (0.26 MB)

**Full-size skies** (stays)

- `tex/`: sky_kloofendal_48d.31ce939d.js (0.19 MB), sky_quarry_01.29896df5.js (40 KB)

**Licences and credits** (stays)

- `assets/fonts/barlow-condensed/`: OFL.txt (4 KB)
- `assets/fonts/inter/`: OFL.txt (4 KB)
- `assets/vendor/`: peerjs-1.5.5.LICENSE (1 KB)
- `island/vendor/`: LICENSE (1 KB)
- `showcase/`: asset-credits.json (41 KB), README.md (1 KB), LICENSE.Partisan (0 KB)
- `showcase/vendor/three/`: LICENSE (1 KB), VENDORED.txt (0 KB)
