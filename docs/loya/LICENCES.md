# Licence check for the open source release (N2)

22 Dec 2026, on `beta` · part of [RELEASE-OWN-NAME.md](RELEASE-OWN-NAME.md) · nothing here is marked cleared on a guess: each licence
below is what the source itself states, read on the date given.

How it was read: each Sketchfab model page through Sketchfab's public API (`api.sketchfab.com/v3/models/<uid>`: title, author,
licence), cross-checked with the licence block Sketchfab writes into every downloaded glTF (`asset.extras`: author, licence,
source, title). "CC Attribution" on Sketchfab is CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).

The ledger with every row (title, author, source, files, changes) is `assets/models-credits.json`. NOTICE.md's gun section, the
Credits screen's "Gun models" card and the firing range credit signs are all built from it (`tools/dev/loya/models-credits.py`,
`src/efc/88c-efc-loya-model-credits.js`, `src/efc/66-efc-range-credits.js`); `tools/dev/loya/test-models-credits.mjs` fails if a gun on
a range table has no row, or if NOTICE.md is stale.

## 1. The eight guns with no licence in the old notice

| In game | Source model | Author | Licence the source states | Read from |
| --- | --- | --- | --- | --- |
| HK G3A3 | low-poly HK G3 | D_U (DU1701) | CC BY 4.0 | **File only.** The recorded page (`86ff0182…`) is gone (404). The same author lists "low-poly HK G3" under CC BY 4.0 at `0ee5f98c…` (published 8 Nov 2026), not compared mesh for mesh. See Q-A. |
| M16A1 | Low-Poly M16 | TastyTony | CC BY 4.0 | page + file |
| Mk 14 EBR | Low-Poly Mk14 EBR | TastyTony | CC BY 4.0 | page + file |
| SIG Spear, MCX retro textures | low-poly SIG MCX Spear | D_U | CC BY 4.0 | page + file |
| PPSh-41 | low-poly PPSH-41 | D_U | CC BY 4.0 | page + file |
| Bren | Low-Poly Bren Gun | TastyTony | CC BY 4.0 | page + file |
| Chauchat | Low-Poly Chauchat | TastyTony | CC BY 4.0 | page + file |
| RPK (7.62×39), RPK Custom | low-poly RPK 7.62 | D_U | CC BY 4.0 | page + file |

The old notice also listed `stg44.glb` (D_U, CC BY 4.0 on its page); the game's StG 44 is now built in code, so it no longer uses it.

## 2. Every other outside gun model in the game

All CC BY 4.0, read from the page and the file: AK-74M Zenitco and AK-15K (D_U), AKMN and AKMN ZENITCO (suspensy, the AKMS wood),
Mosin Nagant 1891/30 (D_U), and the seven new-guns table rifles: CZ 805 Bren and vz.58 (TastyTony), Modernized G3 (notcplkerry),
Q Honey Badger and Sa vz.58 (D_U), IMBEL IA2 (BixFeo), Colt M4A1 (puresaltt). The 14 gun-part sources (D_U, notcplkerry, GoldbergR,
8sianDude, aayushsahaywork) are CC BY 4.0 too. 21 guns are built in code (Riposte engine and our own), MIT.

CC BY 4.0 fits an open source release: anyone may copy and change the models, commercially too, as long as the author is credited,
the licence is linked and changes are indicated. The notice, the Credits screen and the range signs now do that.

## 3. Animations

| What | Source | Terms the source states | Open source? |
| --- | --- | --- | --- |
| 50 soldier clips (`assets/anim-sealed.enc`) | Mixamo (Adobe), the owner's account | Adobe's Mixamo FAQ (https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html): royalty free "for personal, commercial, and non-profit projects", including video games. It says nothing about the raw files; Adobe's community FAQ reads redistribution of raw character and animation files as not allowed. | **No.** Kept sealed in the repo, opened only by the deploy with a private key. A fork runs on procedural poses. The built game still carries the clips inside its script, as any game using them does. |
| PP-19-01 pose (`assets/fppack-sealed.enc`) | "Animated PP-19-01" by JUST, Sketchfab | CC BY 4.0 (page read 22 Dec 2026) | Licence allows it; it is sealed only by the owner's choice (7 Dec), and ships in LoYa once the deploy has its key (S75, Vincent 22 Dec). |

## 4. Open questions for Vincent

| # | Item | Why it is unclear | Options |
| --- | --- | --- | --- |
| Q-A | HK G3A3 model (D_U) | The downloaded file says CC BY 4.0, but its page is gone; a page with the same title by the same author is up under CC BY 4.0 | Keep with the credit as is (the licence travels with the file and CC BY cannot be withdrawn), or swap to the live page's file |
| Q-B | `island/` and `showcase/` code (Partisan Project) | Partisan's own licence is "all rights reserved", held by Atelier Vincent De Nil BV | Release those folders under MIT too (the copyright holder's decision), or keep them out of the open source claim (today's README) |
| Q-C | Who holds the copyright line in `LICENSE` | Added "Copyright (c) 2026 Vincent De Nil" beside BenDBSS; Partisan names the BV | Vincent personally, or Atelier Vincent De Nil BV |
| Q-D | Four StG 44 (2044) files in `showcase/assets/models/weapons/` | Not used by the game. Two are Tripo meshes made through Magnific; two are built on a Magnific base with parts from Sketchfab files ("AK-47 4K many pieces", "Low-Poly AKB-15") whose licences are not recorded | Remove them (the unused-files cleanup already lists them), or trace the donors first |
| Q-E | Mixamo clips inside the built game | Allowed in a game; the raw files stay sealed in the repo | Keep as is, or replace with CC0 / own animations later |

These items are also in `outbound/rights-review/own-name-release/rights-review-sheet.csv` for a reviewer's decision.
