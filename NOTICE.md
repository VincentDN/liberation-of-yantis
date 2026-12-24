# Liberation of Yantis: credits and what is not under the MIT License

Liberation of Yantis is a game by Vincent De Nil, built on Escape From Claudov (his own earlier game) and Partisan Project (his own).
Its code is under the MIT License (`LICENSE`). The files listed below are third-party or generated assets under their own terms.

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
   - The friend's whispers in the opening (`assets/sfx/loya_intro/`, 22 December 2026): ElevenLabs speech (library voice "Panagiotis") made on the
     owner's account, under ElevenLabs' generated-output terms; built by `tools/sfx/loya_intro.py`
   - Rain (`assets/sfx/amb_rain/`, W5, 22 December 2026): one ElevenLabs Sound Effects v3 generation made on the owner's account, under
     ElevenLabs' generated-output terms; built by `tools/sfx/amb_rain.py`. Source `elevenlabs-loya-rain` in the ledger.
     Its thunder (`lx_thunder-1`, `-2`, W34) is a copy of the engine's Tephra takes: klangfabrik, freesound 127140, CC0 1.0.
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
   - The Occupier's music (`occupier-*`): our own pieces, computed by `tools/sfx/occupier_music.py`; no recording, sample or service
   - *Khrapa Yantis* (`island/assets/audio/victory/khrapa-yantis.mp3`), the song of a freed town: made the same way as the Yantis songs above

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
   - EFC-OSD, EFC-Yantis and EFC-Imperial (`assets/fonts/efc-osd/`): our own alphabets, drawn by `tools/build_osd_fonts.py`.

The 3D workbench stage (`src/efc/50b-efc-loya-bench3d.js`) ports Partisan Project's gunsmith bench code (stage lighting, showroom floor, turn and foley handling from `workbench/stg44/`), Vincent De Nil's own project, used here with his permission.

The raid StG 44 is our own model (Modern StG 44, below); no outside StG 44 mesh is used in the game.
The Partisan showcase workbench copy under `showcase/` still holds four StG 44 (2044) rebuilds. They are Vincent De Nil's
own work, made with Codex and Claude (`docs/loya/LICENCES.md`, Q-D), and are not part of the game. One of them, rebuild B
"Neuro-Bash" (`stg44-2044-b.glb`), also holds parts cut from two models by others, both [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), resized and recoloured:
["AK-47 4K RIFLE many pieces"](https://sketchfab.com/3d-models/ak-47-4k-rifle-many-pieces-8a764a84c90b40a98999b05e79a34e52) by [Stonaaa](https://sketchfab.com/nikostonabicz) and
["Low-Poly AKB-15"](https://sketchfab.com/3d-models/low-poly-akb-15-3d085c97637c46ce8f15c173430de971) by [TastyTony](https://sketchfab.com/TastyTony).

<!-- models-credits:begin (generated by tools/dev/loya/models-credits.py from assets/models-credits.json; do not edit by hand) -->

## Gun and gun-part models (CC BY 4.0, not under the MIT License)

Every outside gun model is listed here with its author, licence and source page (licences read on each source page on 2026-12-22). The Credits screen and the firing range credit signs are built from the same ledger, `assets/models-credits.json`. Every other gun is built in code: Riposte: Frontline engine (MIT) and Liberation of Yantis (MIT).

### Guns

- "low-poly AK-74M Zenitco" by D_U (https://sketchfab.com/DU1701), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-ak-74m-zenitco-35ad8e37a513453cbbbd04064fa5fb79. In game: `ak74m`; files: `assets/raid-models/partisan.json#ak74m`, `assets/guns/akm.glb (DTK-1, RK-1)`. Changes: Geometry baked, reoriented and quantized for the game (Partisan Project import); loose rounds and spare magazines left out.
- "low-poly AK-15 K" by D_U (https://sketchfab.com/DU1701), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-ak-15-k-68725380dd654391bb6b751e888e2c44. In game: `ak15k`, `draco`; files: `assets/raid-models/partisan.json#ak15k`. Changes: Geometry baked, reoriented and quantized for the game (Partisan Project import); loose rounds and spare magazines left out.
- "AKMN" by suspensy (https://sketchfab.com/suspensy), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/akmn-8a32337fe2eb4d528f82021d44e13bc8. In game: `ak47`; files: `assets/guns/akm.glb`. Changes: Wood furniture only, reduced to low-poly flat colours; the AKMS receiver, barrel and magazine are built in code.
- "AKMN ZENITCO" by suspensy (https://sketchfab.com/suspensy), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/akmn-zenitco-da587952abc9430fb2a2ae731c28daac. In game: `ak47`; files: `assets/guns/akm.glb`. Changes: Merged with the AKMN file in Blender, decimated, textures downscaled.
- "low-poly HK G3" by D_U (https://sketchfab.com/DU1701), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-hk-g3-86ff01824c394e349cda876a827fa69c. In game: `g3`; files: `assets/raid-models/partisan.json#g3`. Changes: Geometry baked, reoriented and quantized for the game (Partisan Project import); loose rounds and spare magazines left out. Licence stated by: The downloaded file's own metadata (CC-BY-4.0). The recorded Sketchfab page is gone (404 on 22 Dec 2026); the same author lists a "low-poly HK G3" under CC BY 4.0 at https://sketchfab.com/3d-models/low-poly-hk-g3-0ee5f98c934c4659ad62584b883b0471 (published 8 Nov 2026), not yet compared mesh for mesh.
- "Low-Poly M16" by TastyTony (https://sketchfab.com/TastyTony), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-m16-f7eddeb852f84094a7ba26e293223d10. In game: `m16`; files: `assets/raid-models/partisan.json#m16`. Changes: Geometry baked, reoriented and quantized for the game (Partisan Project import); loose rounds and spare magazines left out.
- "Low-Poly Mk14 EBR" by TastyTony (https://sketchfab.com/TastyTony), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-mk14-ebr-0dc89b4028ef4a1bbc1ed2ec077f3d21. In game: `mk14`; files: `assets/raid-models/partisan.json#mk14`. Changes: Geometry baked, reoriented and quantized for the game (Partisan Project import); loose rounds and spare magazines left out.
- "low-poly SIG MCX Spear" by D_U (https://sketchfab.com/DU1701), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-sig-mcx-spear-36ac159795ae465e8a4d44068bbaf434. In game: `spear`, `spearretro`; files: `assets/raid-models/partisan.json#spear`, `assets/raid-models/partisan.json#spear-retro`. Changes: Geometry baked, reoriented and quantized for the game (Partisan Project import); loose rounds and spare magazines left out. The retro variant only repaints it.
- "low-poly PPSH-41" by D_U (https://sketchfab.com/DU1701), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-ppsh-41-d610bf73066d4bb7a96834858772384a. In game: `ppsh41`; files: `assets/raid-models/partisan.json#ppsh41`. Changes: Geometry baked, reoriented and quantized for the game (Partisan Project import); loose rounds and spare magazines left out.
- "Low-Poly Bren Gun" by TastyTony (https://sketchfab.com/TastyTony), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-bren-gun-035555d607c142528e2eaf4c02af8c5b. In game: `bren`; files: `assets/raid-models/partisan.json#bren`. Changes: Geometry baked, reoriented and quantized for the game (Partisan Project import); loose rounds and spare magazines left out.
- "Low-Poly Chauchat" by TastyTony (https://sketchfab.com/TastyTony), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-chauchat-ae9d3c2b5c3542e0829aac8d0cb7d6e5. In game: `chauchat`; files: `assets/raid-models/partisan.json#chauchat`. Changes: Geometry baked, reoriented and quantized for the game (Partisan Project import); loose rounds and spare magazines left out.
- "low-poly RPK 7.62" by D_U (https://sketchfab.com/DU1701), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-rpk-762-628d823c021f4bfa814a66674ac658dc. In game: `rpk`, `rpkc`; files: `assets/raid-models/partisan.json#rpk`. Changes: Geometry baked, reoriented and quantized for the game (Partisan Project import); loose rounds and spare magazines left out. The RPK Custom keeps its receiver, barrel, sights and trigger; all its furniture is our own (assets/guns/rpkc.glb, Blender).
- "low-poly Mosin Nagant 1891/30" by D_U (https://sketchfab.com/DU1701), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-mosin-nagant-189130-2eb25ee9fdcd4ea38a6cbc5b4e6f9b37. In game: `mosin`; files: `assets/guns/mosin.glb`. Changes: Shrunk (prune, weld, quantize), baked at rest into our gun frame, recoloured in our palette; no animation or arms used.
- "Low-Poly CZ 805 Bren" by TastyTony (https://sketchfab.com/TastyTony), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-cz-805-bren-ffc93e9963ab4566b8908f57209f98a1. In game: `bren805`; files: `assets/guns/bren.glb`. Changes: Shrunk (prune, weld, quantize), baked at rest into our gun frame, recoloured in our palette; no animation or arms used.
- "Low-Poly Modernized G3" by notcplkerry (https://sketchfab.com/notcplkerry), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-modernized-g3-e2eb7378fd7a41c5bdeace2764bd1a8b. In game: `g3m`; files: `assets/guns/g3.glb`. Changes: Shrunk (prune, weld, quantize), baked at rest into our gun frame, recoloured in our palette; no animation or arms used.
- "low-poly Q Honey Badger" by D_U (https://sketchfab.com/DU1701), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-q-honey-badger-72e54e4bdf894b87bfa7297761902296. In game: `qhb`; files: `assets/guns/badger.glb`. Changes: Shrunk (prune, weld, quantize), baked at rest into our gun frame, recoloured in our palette; no animation or arms used.
- "Low Poly IMBEL IA2 (2010)" by BixFeo (https://sketchfab.com/BixFeo), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-imbel-ia2-2010-3ada7d5bf09145148e2589355e78cfb1. In game: `ia2`; files: `assets/guns/ia2.glb`. Changes: Shrunk (prune, weld, quantize), baked at rest into our gun frame, recoloured in our palette; no animation or arms used.
- "Low Poly Colt M4A1" by puresaltt (https://sketchfab.com/PureSaltt), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-colt-m4a1-de142447b4d047bbb0311c2974520f1e. In game: `m4a1lp`; files: `assets/guns/m4a1.glb`. Changes: Shrunk (prune, weld, quantize), baked at rest into our gun frame, recoloured in our palette; no animation or arms used.
- "Low-Poly vz.58" by TastyTony (https://sketchfab.com/TastyTony), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-vz58-ae3ef83660ea4616aedb179f5a774038. In game: `vz58a`; files: `assets/guns/vz58.glb`. Changes: Shrunk (prune, weld, quantize), baked at rest into our gun frame, recoloured in our palette; no animation or arms used.
- "low-poly Sa vz.58" by D_U (https://sketchfab.com/DU1701), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-sa-vz58-6c93b39c293b4930833df7635ca01c99. In game: `vz58b`; files: `assets/guns/vz58b.glb`. Changes: Shrunk (prune, weld, quantize), baked at rest into our gun frame, recoloured in our palette; no animation or arms used.
- "Animated PP-19-01" by JUST (https://sketchfab.com/teenjust500), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/animated-pp-19-01-15c8e4a315da4683976ad67b35f7e965. In game: `pp19`; files: `assets/fppack-sealed.enc`. Changes: Arms, hands and every clip but the idle pose removed; the gun's meshes frozen at that pose for our own first-person arms. Committed only sealed, opened when the site is built (owner's decision, 7 Dec 2026).
- "Low-Poly SAK-21" by TastyTony (https://sketchfab.com/TastyTony), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-sak-21-a63b9da9df36450e88a777c4e6110380. In game: `sak21`; files: `assets/guns/sak21.glb`. Changes: reflex sight and vertical grip taken off, cut into workbench parts, recoloured; folding iron sights, short and long barrel and other workbench parts are ours.

### Gun parts (attachments)

- "low-poly Muzzle Device Set" by D_U (https://sketchfab.com/DU1701), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-muzzle-device-set-07f62ec5ca604446848d1a0238b11f1d.
- "low-poly Collimator Set" by D_U (https://sketchfab.com/DU1701), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-collimator-set-288373d26dd84db2898920222ac3e430.
- "EOTech HWS XPS2 Sight (Low-Poly)" by GoldbergR (https://sketchfab.com/GoldbergR), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/eotech-hws-xps2-sight-low-poly-5c8f29d9895e48e183a085fefabf0e14.
- "low-poly Iron Sight Set" by D_U (https://sketchfab.com/DU1701), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-iron-sight-set-dd89d27a54474b2aa3bf1cadc699c556.
- "Low-Poly Magpul RVG" by notcplkerry (https://sketchfab.com/notcplkerry), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-magpul-rvg-86b3580a65c441db9d3401712c5c9b6d.
- "Low-Poly Magpul AFG" by notcplkerry (https://sketchfab.com/notcplkerry), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-magpul-afg-a92a52cbb5854f7c8e33507f579073f7.
- "low-poly AN/PEQ 15" by D_U (https://sketchfab.com/DU1701), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-anpeq-15-522f6a04c34946dbb168022187645c1a.
- "low-poly AN/PEQ 2" by D_U (https://sketchfab.com/DU1701), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-anpeq-2-820ee672677a4f8daab617f1723820a2.
- "SureFire 660 Weapon Light with Pressure Switch" by 8sianDude (https://sketchfab.com/haoliu95), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/surefire-660-weapon-light-with-pressure-switch-09bba490e5e44ac6a412cc363eb2b41e. Sketchfab user haoliu95.
- "Low-Poly AK grips" by notcplkerry (https://sketchfab.com/notcplkerry), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-ak-grips-044c2b403fc341738b5af9f3b90fefc9.
- "Low-poly AK hexagon suppressor" by notcplkerry (https://sketchfab.com/notcplkerry), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-ak-hexagon-suppressor-67d899ced2614887850c9af820786a89.
- "Low poly Ak74 fbx + drum mag + gl" by aayushsahaywork (https://sketchfab.com/aayushsahaywork), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-ak74-fbx-drum-mag-gl-8ae00f51dc1649b8b5b592d153f3a3f4.
- "low-poly GP-25" by D_U (https://sketchfab.com/DU1701), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/low-poly-gp-25-8dbdec74bad944a9b7eca73b2a6269fa.
- "HK G3 Steel Bipod (Low-Poly)" by GoldbergR (https://sketchfab.com/GoldbergR), **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/hk-g3-steel-bipod-low-poly-b525a696d09d48a484db53c2002d02fb.

<!-- models-credits:end -->

## Liberation of Yantis additions

- Militia cosmetics list and idle motion layers from the LoYa v1 operator lane (`archive/loya-v1-loya-operator`), own work.
- `assets/guns/akm.glb`: see the gun model list above (AKMN and AKMN ZENITCO by suspensy, AK-74M Zenitco by D_U, the AK parts by
  notcplkerry and D_U, all CC BY 4.0); the 75-round drum is our own Blender model.
- `assets/guns/mosin.glb`: see the gun model list above (D_U, CC BY 4.0); bolt and stripper clip split off as moving parts.
- `island/` code: the owner's own Partisan Project (main b6d9324), released here under the MIT License with the rest of the code (22 Dec 2026), ported whole: `map/`, `shared/campaign/`, `shared/inventory/`, the `convoy/`
  rules and `band/troops.js`, plus `convoy/data/inventory-items.json`. No Partisan sprites, music or foley ship. three.js r169 (MIT)
  vendored, `island/vendor/LICENSE`.
- `island/assets/terrain/*.jpg`: Poly Haven aerial textures, CC0.
- `island/assets/models/occupier-truck.glb`, `occupier-truck-wreck.glb`: baked from Escape From Claudov's own procedural army truck
  (`src/02g-vehicles.js`), MIT.
- `island/assets/audio/*.mp3`: from Partisan Project `assets/audio` (countryside ambience, gravel footstep, radio chatter, voices), cleared by the owner.
- `island/assets/models/rebel-militia.glb`, `occupier.glb`: baked by `tools/dev/island/bake-soldiers.mjs` from Claudov's soldier body
  (Riposte MIT body builder, our heavy build) wearing the militia of `loya-partisan.glb` and `loya-wardrobe.glb` and four occupiers of
  `loya-occupiers.glb`, all credited below; procedural motion, no Mixamo data.
  `ending-band.glb` (the last group shot, W24): the same bake (`--ending`) of the militia's default looks below, with the AK already credited above.
- `assets/characters/loya-partisan.glb` (the militia's body, head, hat and rucksack, 21 Dec 2026): generated for this project with Tripo through
  Magnific from our own concept image (option 4 of the militia redesign), then re-cut, coloured and skinned to the engine's skeleton by
  `tools/dev/loya/build-partisan.py`. No third-party model or texture in it.
- `assets/characters/loya-wardrobe.glb` (the militia's other hats, scarves, jackets, chest rigs and packs, 22 Dec 2026): made the same way from
  our own concept sheets, fitted to the body above by `tools/dev/loya/build-wardrobe.py`. No third-party model or texture in it. Its recon hood
  (netting, cords and seahorse patch from our own flag) is built from measurements by `tools/dev/loya/wardrobe_hood.py`.
- `assets/characters/loya-townswomen.glb` (the townswomen's heads and outfits, 22 Dec 2026): made the same way from our own concept sheets,
  fitted to the game's skeleton by `tools/dev/loya/build-townswomen.py`. No third-party model or texture in it.
- `assets/characters/loya-townsmen.glb` (the townsmen's heads and outfits, 23 Dec 2026): made the same way from our own model sheets, by
  `tools/dev/loya/build-townsmen.py`. No third-party model or texture in it.
- `assets/characters/loya-occupiers.glb` (all ten occupier outfits and the Runner, 22 Dec 2026): designed after Vincent De Nil's own
  concept art, generated for this project with Tripo through Magnific from our own model sheets, then re-cut, coloured and skinned by
  `tools/dev/loya/build-occupiers.py`. No third-party model or texture in it.
- `assets/scenery/loya-halftrack.glb` (the Occupier half-track, 22 Dec 2026): our own model, generated by script in Blender for Vincent De Nil in
  November 2026, simplified and recoloured by `tools/dev/loya/build-halftrack.py`. The turret and the small camouflage texture are built by the same script. No third-party model or texture in it.
- `assets/scenery/loya-armour.glb` (the Occupier MRAP, wheeled APC and helicopter, 23 Dec 2026): generated for this project with Tripo through Magnific from our
  own model sheets, then cut, simplified and recoloured by `tools/dev/loya/build-armour.py`. No third-party model or texture in it.
- `assets/scenery/loya-village.glb` (tractor, pickup, harbour statue, donkey, goat, dog, hen, 23 Dec 2026): made the same way, by
  `tools/dev/loya/build-village-props.py`. No third-party model or texture in it.
- `src/efc/76g-efc-loya-hands-data.js` (first-person hands, 21 Dec 2026): starts from the left hand of the WebXR Input Profiles
  `generic-hand` (npm `@webxr-input-profiles/assets` 1.0.20, MIT, immersive-web; source kept in `tools/dev/loya/src-hands/`), made into a
  work glove, re-rigged to the engine's hand bones and painted by `tools/dev/loya/build-hands.py`. Sleeve and gauntlet are our own code.

**PKM** (`assets/guns/pkm.glb`, 23 Dec 2026): our own model (MIT, with the rest of the code), built in code by `tools/dev/loya/build-pkm.py` after a drawing generated for this
project in Magnific. No outside mesh or texture.

**SPAS-12** (`assets/guns/spas12.glb`, 23 Dec 2026): our own model (MIT, with the rest of the code), built in code by `tools/dev/loya/build-spas12.py`. Its proportions were read
off published photographs of the real gun; none of them, and no outside mesh or texture, is in the repository.

**Modern StG 44** (`assets/guns/stg44.glb`, 22 Dec 2026): our own model, built from Vincent's concept sheets by `tools/dev/loya/build-stg44.py`. No outside mesh or texture
in it.

**Draco** (`src/efc/18l-efc-loya-draco.js`, 22 Dec 2026): its own pieces are built in code for this game; receiver and AK-15K parts are the Partisan AK-15K model
already listed here. No new outside asset.

**Workbench parts of the M4A1, SIG Spear, SKS and RPK** (`src/efc/18i-efc-loya-guns.js`, `18j-efc-loya-spear-rpk.js`, 21 Dec 2026): built in code for this
game, or taken from meshes already listed here (the Partisan attachment geometry and the RPK Custom's own furniture). No new outside asset.
