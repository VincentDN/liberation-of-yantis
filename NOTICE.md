# Escape From Claudov: credits and what is not under the MIT License

Escape From Claudov is built on the source code of **Riposte: Frontline 5.6.0** (https://github.com/BenDBSS/Riposte-Frontline-Source),
which its author published under the MIT License. The `LICENSE` file keeps that license and copyright notice. This game is a separate
work with its own name and logo; it is not the official Riposte: Frontline and is not endorsed by its author.

Removed from the Riposte snapshot because the MIT License does not cover them: the Riposte name, logo, icons and Steam Deck art, the
menu, rank-up and end-of-match music, the plain soldier animation files baked from Mixamo (see 4: shipped sealed only), and the
hit-marker sound sample. Do not add them back.

What remains under its own terms:

1. **Sounds and voices** (`assets/sfx/`): each source keeps its license, listed in `assets/sfx/credits.json`. Most are CC0; the CC BY
   ones require crediting their author, as that file does.
   - Workbench turn bank (`assets/sfx/workbench_foley/`): the 12 Partisan Project handling and hit recordings used by the StG 44
     workbench, supplied and cleared by Vincent De Nil for this repository. Shared handling uses ElevenLabs and CC0 takes. The
     `weapon_foley` pack combines ElevenLabs generations and credited legacy recordings. See `assets/sfx/credits.json` for sources.
   - First-person firing pack (`assets/sfx/platform_fire/`) layers ElevenLabs Sound Effects v2 attacks into CC0 Free Firearm Sound
     Library recordings. The credits ledger identifies both sources for every mix.
   - Enemy radio voices (`assets/sfx/barks/`, keys `bark_*` and `radio_*`, including the S52 escalating chatter of 11 December 2026):
     ElevenLabs eleven_v4 generations in our invented enemy bark language (to be re-recorded in Imperial, roadmap S57), made on the owner's account (source `elevenlabs-c16` in
     `assets/sfx/credits.json`, with every generation ID; prompts in `docs/audio/c16/manifest.json`).
   - Walkie-talkie key beeps (`assets/sfx/barks/radio_key_in-1`, `radio_key_out-1`): Freesound 701326 (sef7) and 732209
     (soundbitersfx), CC0 1.0 as supplied by the owner on 11 December 2026; trimmed and levelled by `tools/sfx/c52_radio_beeps.py`.
   - Headshot kill crunch (`assets/sfx/realism_body/loya_hs-1.mp3`, S42): Vincent De Nil's own ElevenLabs Sound Effects v3
     generation for Liberation of Yantis (11 December 2026, his pick), under ElevenLabs' generated-output terms; layered in game with our
     own bone snap `c21_c3`. Source `elevenlabs-loya-headshot` in the ledger.
   - Field sounds (`assets/sfx/loya_field/`, S83, 22 December 2026): ElevenLabs Sound Effects v3 generations made on the owner's account for
     Liberation of Yantis, under ElevenLabs' generated-output terms (source `elevenlabs-loya-field`, every generation ID in the ledger); and our
     own suppressed AK, middle-distance blast and distant gunfire, built by `tools/sfx/loya_field.py` from recordings already credited in
     the ledger (source `loya-field-own`). The quarry and harbour echoes are synthesized by `tools/sfx/ir_synth.py`.
2. **Textures, skies and HDRI** (`assets/tex/`, `assets/sky/`, `assets/vendor/hdri/`): Poly Haven and ambientCG, CC0 (`assets/tex/credits.json`).
3. **Libraries**: three.js r147 (MIT, notice at the top of `assets/vendor/three-r147.js`); PeerJS 1.5.5 (MIT), from
   https://registry.npmjs.org/peerjs/-/peerjs-1.5.5.tgz for online lobbies. Its distribution and license are in `assets/vendor/`.
4. **Soldier animations** (`assets/anim-sealed.enc`): 50 clips baked on 5 December 2026 from the owner's own Mixamo (Adobe) account
   (Pro Rifle Pack, Pistol/Handgun Locomotion Pack, Basic Shooter Pack and Running Slide, on X Bot) with `tools/dev/anim/fbx2glb.mjs`
   and `tools/dev/anim/cuire.mjs`. They are not under the MIT License: Mixamo's terms allow using them in a game, not redistributing
   them on their own, so this repository holds them only encrypted; the Pages deploy opens them with the `EFC_ANIM_KEY` secret and
   embeds them in the built game (`tools/dev/anim/sealed-clips.sh`). Without the key the game runs on the engine's procedural poses.
5. **Music and harbour layer** (`assets/music/`, P5): apart from our own songs (below) every file is CC0 1.0, each page fetched and its
   licence read on 15 November 2026 (radio songs of S48: 21 December 2026); title, author, source page and processing per file in `assets/music/credits.json`. CC0 needs no attribution,
   the authors are credited anyway:
   - Menu theme: *Tension* by Tsorthan Grove, https://opengameart.org/content/tension-0
   - Raid beds: *Dark Ambient Drone*, *Machines* and *Wastelands* by Tsorthan Grove, https://opengameart.org/content/dark-ambient-drone,
     https://opengameart.org/content/machines, https://opengameart.org/content/wastelands
   - Stings: *Dark Stinger 1* by Kresiek The Furry (https://opengameart.org/content/dark-stinger-1); *String and piano horror stings*
     by congusbongus (https://opengameart.org/content/string-and-piano-horror-stings); *Light Through a Pale Window* from
     *Background Drones Vol 1* by Tsorthan Grove (https://opengameart.org/content/background-drones-vol-1)
   - Claudov harbour chains: *Chain winch sounds* by bart (https://opengameart.org/content/chain-winch-sounds)
   - Shooting-range hideout bed (`range-hideout-*.ogg`): 15 CC0 Freesound recordings (room tone, walla, lamp hum, radio calls and
     squelches) from the Partisan Project warehouse set; title, author and Freesound page per file in `assets/music/credits.json`.

   - Radio songs (S48, `folk-*.ogg`), all CC0 1.0: *Wasteland Caravan* (https://opengameart.org/content/wasteland-caravan), *Desert
     Settlement* (https://opengameart.org/content/desert-settlement) and *Lone Scavenger*
     (https://opengameart.org/content/lone-scavenger) by vitalezzz; *Down the river* by Komiku / Loyalty Freak Music
     (https://opengameart.org/content/down-the-river); *3 Acoustic Guitars* (https://ccmixter.org/files/tobias_weber/56668) and
     *Prelude For Classical Guitar* (https://ccmixter.org/files/tobias_weber/57952) by Aussens@iter; *Serbian accordion Improvisation*
     (https://freesound.org/people/EKVelika/sounds/426938/) and *Folk ballad guitar improv.*
     (https://freesound.org/people/EKVelika/sounds/668509/) by EKVelika; *Sad Mandolin* by cottager
     (https://freesound.org/people/cottager/sounds/90058/)
   - Our own Yantis songs (`radio-yantis-*`, `radio-lailo-*`): our own lyrics, music generated with ElevenLabs Music v2.5
     on the owner's account, under ElevenLabs' generated-output terms; no reference audio. The `radio-*-missing` takes are the same
     recordings with the singer removed (track separation on the owner's Magnific account)
   - *Abdulena* (`yantis-abdulena.ogg`, the opening "This is Yantis"): supplied by the project owner, from
     `showcase/assets/audio/abdulena.mp3`; the owner re-confirms the recording rights before any public release

6. **Kotwica emblem** (`assets/brand/kotwica.svg`): the anchor sign of Polska Walcząca, the Polish Underground State (1942). The
   drawing used here is *Kotwica jako symbol Polski Walczącej* by Paweł Kruczyński, from Wikimedia Commons
   (https://commons.wikimedia.org/wiki/File:Kotwica_jako_symbol_Polski_Walcz%C4%85cej.svg), licensed **CC BY-SA 4.0**
   (https://creativecommons.org/licenses/by-sa/4.0/); file page read on 20 November 2026. Until 6 December 2026 the site icons
   (`assets/icon/`, `showcase/assets/img/favicon.svg`) were adaptations (placed on a red tile) made by `tools/dev/efc/brand-kotwica.mjs`,
   shared under the same CC BY-SA 4.0 licence; the Kotwica is no longer shown in the game. In Poland the sign is protected by the Act of 10 June 2014 on the protection of the Sign of Fighting Poland:
   use it respectfully. 

6a. **Yantis resistance seahorse coat of arms** (`assets/brand/yantis-resistance-seahorse-coa.svg`): supplied by the owner for the
   game's own setting. The intro flag texture (`showcase/intro/yantis-resistance-flag.png`) is drawn from it by
   `tools/dev/efc/brand-yantis-flag.mjs`, and the site icons (`assets/icon/`, `showcase/assets/img/favicon.svg`) by
   `tools/dev/efc/brand-yantis-icon.mjs`. The island map's flag and plate emblem (`island/assets/textures/yantis-flag.png`,
   `yantis-seahorse.png`) are drawn from it by `tools/dev/island/bake-flag.mjs`. The island's `island/assets/audio/church-bell.mp3` is a
   copy of `assets/sfx/amb_meltem/a_bell.mp3` (freesound 153580 by Thejack288, CC0 1.0, see `assets/sfx/credits.json`).


7. **UI fonts** (`assets/fonts/`), both under the **SIL Open Font License 1.1**. Each family includes its upstream `OFL.txt`.
   - Inter 4.1, weights 400, 600 and 700, from https://github.com/rsms/inter/releases/tag/v4.1.
     The web fonts are subset to Latin and extended Latin, common punctuation, currency, arrows and symbols.
   - Barlow Condensed 1.408, weights 400, 500, 600 and 700, from
     https://github.com/google/fonts/tree/6ebe737e44fd64ee736bbc6feed6136a6dbfd222/ofl/barlowcondensed.
     The upstream TrueType files were compressed to WOFF2 with their full character coverage.

The 3D workbench stage (`src/efc/50b-efc-loya-bench3d.js`) ports Partisan Project's gunsmith bench code (stage lighting, showroom floor, turn and foley handling from `workbench/stg44/`), Vincent De Nil's own project, used here with his permission.

The raid StG 44 model is a reduced derivative of the Partisan Project Neuro-Bash showcase asset, cleared by Vincent De Nil for this repository. See `showcase/asset-credits.json` and `docs/weapon-port.md`.

**Q2 raid rifle geometry** (`assets/raid-models/partisan.json`): from Partisan Project. Geometry is baked, reoriented and quantized for Claudov. Third-party assets retain their original terms. Source files and recorded credits are listed below.

- `ak-74m-zenitco.glb` — D_U · CC BY 4.0 · https://sketchfab.com/3d-models/low-poly-ak-74m-zenitco-35ad8e37a513453cbbbd04064fa5fb79
- `ak-15k.glb` — D_U · CC BY 4.0 · https://sketchfab.com/3d-models/low-poly-ak-15-k-68725380dd654391bb6b751e888e2c44
- `g3.glb` — DU1701 · https://sketchfab.com/3d-models/86ff01824c394e349cda876a827fa69c
- `m16.glb` — TastyTony · https://sketchfab.com/3d-models/f7eddeb852f84094a7ba26e293223d10
- `mk14.glb` — TastyTony · https://sketchfab.com/3d-models/0dc89b4028ef4a1bbc1ed2ec077f3d21
- `spear.glb` — DU1701 · https://sketchfab.com/3d-models/36ac159795ae465e8a4d44068bbaf434
- `stg44.glb` — DU1701 · https://sketchfab.com/3d-models/c343d3531806490e851976d4f0391c14
- `ppsh41.glb` — DU1701 · https://sketchfab.com/3d-models/d610bf73066d4bb7a96834858772384a
- `bren.glb` — TastyTony · https://sketchfab.com/3d-models/035555d607c142528e2eaf4c02af8c5b
- `chauchat.glb` — TastyTony · https://sketchfab.com/3d-models/ae9d3c2b5c3542e0829aac8d0cb7d6e5
- `rpk-762.glb` — DU1701 · https://sketchfab.com/3d-models/628d823c021f4bfa814a66674ac658dc
- `stg44-2044-astra-a.glb`
- `stg44-2044-astra-b.glb`

**Partisan attachment geometry** (`assets/raid-models/partisan-parts.json`), including procedurally generated Workbench parts and derivatives of these source models.

- `muzzle-set.glb` — DU1701 · https://sketchfab.com/3d-models/07f62ec5ca604446848d1a0238b11f1d
- `collimator-set.glb` — DU1701 · https://sketchfab.com/3d-models/288373d26dd84db2898920222ac3e430
- `eotech.glb` — GoldbergR · https://sketchfab.com/3d-models/5c8f29d9895e48e183a085fefabf0e14
- `iron-sight-set.glb` — DU1701 · https://sketchfab.com/3d-models/dd89d27a54474b2aa3bf1cadc699c556
- `grip-rvg.glb` — notcplkerry · https://sketchfab.com/3d-models/86b3580a65c441db9d3401712c5c9b6d
- `grip-afg.glb` — notcplkerry · https://sketchfab.com/3d-models/a92a52cbb5854f7c8e33507f579073f7
- `peq15.glb` — DU1701 · https://sketchfab.com/3d-models/522f6a04c34946dbb168022187645c1a
- `peq2.glb` — DU1701 · https://sketchfab.com/3d-models/820ee672677a4f8daab617f1723820a2
- `light-surefire.glb` — haoliu95 · https://sketchfab.com/3d-models/09bba490e5e44ac6a412cc363eb2b41e
- `ak-grips.glb` — notcplkerry · https://sketchfab.com/3d-models/044c2b403fc341738b5af9f3b90fefc9
- `ak74-drum.glb` — aayushsahaywork · https://sketchfab.com/3d-models/8ae00f51dc1649b8b5b592d153f3a3f4
- `gp25.glb` — DU1701 · https://sketchfab.com/3d-models/8dbdec74bad944a9b7eca73b2a6269fa
- `g3-bipod.glb` — GoldbergR · https://sketchfab.com/3d-models/b525a696d09d48a484db53c2002d02fb


## PP-19-01

The PP-19-01 gun model (`src/efc/18c-efc-pp19.js`) comes from "Animated PP-19-01" by JUST
(https://sketchfab.com/3d-models/animated-pp-19-01-15c8e4a315da4683976ad67b35f7e965), marked by its file as CC BY 4.0
(https://creativecommons.org/licenses/by/4.0/). Changes: the file's arms, hands and every clip but the idle pose were removed, and the
gun's meshes are frozen at that pose for our own viewmodel. It is committed only sealed (`assets/fppack-sealed.enc`) and opened when the
site is built (owner's decision, 7 December 2026). Not under the MIT License.

## Low-poly test rifles (range new-guns table)

The gun meshes in `assets/guns/` (used by `src/efc/18d-efc-glbguns.js`) come from Sketchfab, each marked by its own file metadata as
**CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/). Not under the MIT License. Credits:

- `vz58.glb`: "Low-Poly vz.58" by TastyTony, https://sketchfab.com/3d-models/low-poly-vz58-ae3ef83660ea4616aedb179f5a774038
- `vz58b.glb`: "low-poly Sa vz.58" by D.U., https://sketchfab.com/3d-models/low-poly-sa-vz58-6c93b39c293b4930833df7635ca01c99
- `ia2.glb`: "Low Poly IMBEL IA2 (2010)" by BixFeo, https://sketchfab.com/3d-models/low-poly-imbel-ia2-2010-3ada7d5bf09145148e2589355e78cfb1
- `m4a1.glb`: "Low Poly Colt M4A1" by puresaltt, https://sketchfab.com/3d-models/low-poly-colt-m4a1-de142447b4d047bbb0311c2974520f1e
- `g3.glb`: "Low-Poly Modernized G3" by notcplkerry, https://sketchfab.com/3d-models/low-poly-modernized-g3-e2eb7378fd7a41c5bdeace2764bd1a8b
- `bren.glb`: "Low-Poly CZ 805 Bren" by TastyTony, https://sketchfab.com/3d-models/low-poly-cz-805-bren-ffc93e9963ab4566b8908f57209f98a1
- `badger.glb`: "low-poly Q Honey Badger" by D_U, https://sketchfab.com/3d-models/low-poly-q-honey-badger-72e54e4bdf894b87bfa7297761902296

Changes (7 December 2026): files shrunk (gltf-transform prune, weld, quantize); in the game the meshes are baked at rest into our gun
frame, recoloured in our own palette, loose rounds and spare magazines left out, and the G3's sight and magnifier kept apart for a later
attachment. No animation or arms from the files are used.

## Liberation of Yantis additions

- Militia cosmetics list and idle motion layers from the LoYa v1 operator lane (`archive/loya-v1-loya-operator`), own work.
- `assets/guns/akm.glb`: AKMN and AKMN Zenitco by suspensy (Sketchfab), CC BY 4.0, reduced to low-poly flat colours; DTK-1 and RK-1
  from the AK-74M Zenitco by D_U (CC BY 4.0); port brake and flash hider from notcplkerry's muzzle pack, hex suppressor and hand stop /
  vertical grip sets (CC BY 4.0, as credited in the v1 archive's CREDITS.md workbench section); the 75-round drum is our own Blender model.
- `assets/guns/mosin.glb`: "low-poly Mosin Nagant 1891/30" by D_U (Sketchfab), CC BY 4.0,
  https://sketchfab.com/3d-models/low-poly-mosin-nagant-189130-2eb25ee9fdcd4ea38a6cbc5b4e6f9b37. File shrunk (gltf-transform prune,
  weld, quantize), recoloured in our palette, bolt and stripper clip split off as moving parts, loose rounds left out.
- `island/` code: the owner's own Partisan Project (main b6d9324) ported whole: `map/`, `shared/campaign/`, `shared/inventory/`, the `convoy/`
  rules and `band/troops.js`, plus `convoy/data/inventory-items.json`. No Partisan sprites, music or foley ship. three.js r169 (MIT)
  vendored, `island/vendor/LICENSE`.
- `island/assets/terrain/*.jpg`: Poly Haven aerial textures, CC0.
- `island/assets/models/occupier-truck.glb`, `occupier-truck-wreck.glb`: baked from Escape From Claudov's own procedural army truck
  (`src/02g-vehicles.js`), MIT.
- `island/assets/audio/*.mp3`: from Partisan Project `assets/audio` (countryside ambience, gravel footstep, radio chatter, voices), cleared by the owner.
- `island/assets/models/rebel-militia.glb`, `occupier.glb`: baked by `tools/dev/island/bake-soldiers.mjs` from Claudov's soldier body
  (Riposte MIT body builder, our heavy build, LoYa militia cosmetics / Warden Sentry), procedural motion, no Mixamo data.
- `assets/characters/loya-partisan.glb` (the militia's body, head, hat and rucksack, 21 Dec 2026): generated for this project with Tripo through
  Magnific from our own concept image (option 4 of the militia redesign), then re-cut, coloured and skinned to the engine's skeleton by
  `tools/dev/loya/build-partisan.py`. No third-party model or texture in it.
- `assets/characters/loya-wardrobe.glb` (the militia's other hats, scarves, jackets, chest rigs and packs, 22 Dec 2026): made the same way from
  our own concept sheets, fitted to the body above by `tools/dev/loya/build-wardrobe.py`. No third-party model or texture in it.
- `src/efc/76g-efc-loya-hands-data.js` (first-person hands, 21 Dec 2026): starts from the left hand of the WebXR Input Profiles
  `generic-hand` (npm `@webxr-input-profiles/assets` 1.0.20, MIT, immersive-web; source kept in `tools/dev/loya/src-hands/`), made into a
  work glove, re-rigged to the engine's hand bones and painted by `tools/dev/loya/build-hands.py`. Sleeve and gauntlet are our own code.

**Modern StG 44** (`assets/guns/stg44.glb`, 22 Dec 2026): our own model, built from Vincent's concept sheets by `tools/dev/loya/build-stg44.py`. No outside mesh or texture
in it.

**Workbench parts of the M4A1, SIG Spear, SKS and RPK** (`src/efc/18i-efc-loya-guns.js`, `18j-efc-loya-spear-rpk.js`, 21 Dec 2026): built in code for this
game, or taken from meshes already listed here (the Partisan attachment geometry and the RPK Custom's own furniture). No new outside asset.
