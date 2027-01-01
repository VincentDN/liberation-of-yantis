# Licence check for the open source release (N2)

> **On hold since 1 Jan 2027.** Vincent: "I would like all that taken out for now as we make it a stealth mode project". LoYa is not open
> source: its own code is all rights reserved (`LICENSE`). What this file says about MIT or an open source release of our own code is
> history. The credits and licences of other people's work still hold.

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
| SIG Spear, SIG MCX | low-poly SIG MCX Spear | D_U | CC BY 4.0 | page + file |
| PPSh-41 | low-poly PPSH-41 | D_U | CC BY 4.0 | page + file |
| Bren | Low-Poly Bren Gun | TastyTony | CC BY 4.0 | page + file |
| Chauchat | Low-Poly Chauchat | TastyTony | CC BY 4.0 | page + file |
| RPK (7.62×39), RPK Custom | low-poly RPK 7.62 | D_U | CC BY 4.0 | page + file |

The old notice also listed `stg44.glb` (D_U, CC BY 4.0 on its page); the game's StG 44 is now built in code, so it no longer uses it.

## 2. Every other outside gun model in the game

All CC BY 4.0, read from the page and the file: AK-74M Zenitco and AK-15K (D_U), AKMN and AKMN ZENITCO (suspensy, the AKMS wood),
Mosin Nagant 1891/30 (D_U), and the seven new-guns table rifles: CZ 805 Bren and vz.58 (TastyTony), Modernized G3 (notcplkerry),
Q Honey Badger and Sa vz.58 (D_U), IMBEL IA2 (BixFeo), Colt M4A1 (puresaltt). The 14 gun-part sources (D_U, notcplkerry, GoldbergR,
8sianDude, aayushsahaywork) are CC BY 4.0 too. 21 guns are built in code: Riposte's (MIT) and our own.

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
| Q-B | `island/` and `showcase/` code (Partisan Project) | **Answered 22 Dec (Vincent: "yes it's all open source").** **Reversed 1 Jan 2027 (stealth project): all rights reserved, `showcase/LICENSE.Partisan`** | Done |
| Q-C | Who holds the copyright line in `LICENSE` | "Copyright (c) 2026 Vincent De Nil" beside BenDBSS; Vincent did not ask for the BV, so it stays | Change only if he asks |
| Q-D | Four StG 44 (2044) files in `showcase/assets/models/weapons/` | **Answered 24 Dec (Vincent: "the stg44 rebuilds are all mine, made them with codex and earlier claude").** Not used by the game. Two are Tripo meshes made through Magnific, one (A) is built in code after a Magnific base, one (B) keeps that base's hull and adds parts from two Sketchfab models. Those two are CC BY 4.0 on their pages (read 24 Dec 2026) and in the files: ["AK-47 4K RIFLE many pieces"](https://sketchfab.com/3d-models/ak-47-4k-rifle-many-pieces-8a764a84c90b40a98999b05e79a34e52) by Stonaaa, ["Low-Poly AKB-15"](https://sketchfab.com/3d-models/low-poly-akb-15-3d085c97637c46ce8f15c173430de971) by TastyTony | Done; B carries their credit in NOTICE.md |
| Q-E | Mixamo clips inside the built game | Allowed in a game; the raw files stay sealed in the repo | Keep as is, or replace with CC0 / own animations later |

These items are also in `outbound/rights-review/own-name-release/rights-review-sheet.csv` for a reviewer's decision.
