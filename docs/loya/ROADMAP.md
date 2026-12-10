# Liberation of Yantis (LoYa): jam demo roadmap, restart

8 December 2026, evening · owner: Vincent De Nil · target: OpenGame Game Jam #1 · submit Fri 18 Dec 18:00 Brussels

> In LoYa, you are the Resistance. This game blends the mechanics of extraction shooters with the overworld and faction building
> of games like Bannerlord. Push the Occupier from your land by fighting an insurgency struggle across the island of Yantis. Loot
> his weapons to grow your Resistance. Level up your rebels and take back your land. Free YANTIS!

## Top priority — Stash updates (10 Dec)

- **Rotate gun icon on `R`:** when pressing `R` while dragging a gun in the stash/backpack grid, the gun icon itself must rotate 90°, not only its container box.
- **Taller weapon equipment slots (3× vertical height):** the weapon slots (`Long rifle`, `Short rifle`) are too small and cause layout/content shift when dragging a rifle into them — give them 3× vertical height so they stay stable.
- **Bigger weapon and item icons (~10% margin):** scale weapon and item icons up so they fill their container nearly edge to edge with roughly 10% margin.
- **Minimal Last of Us scrollbars site-wide:** replace bright browser-native scrollbars (seen on the stash container and elsewhere) with clean, minimal dark Last of Us-style scrollbars across the entire site (game page and island page).
- **Hideout rebel hip, knee & foot orientation:** the rebel's hips, knees, and feet are currently twisted awkwardly relative to the torso; rotate the pelvis, knees, and boots to follow the three-quarter torso stance naturally (right leg/knee facing forward-right, left leg set slightly back and turned slightly outward in line with the rifle/body, matching ≥90% similarity to Vincent's 10 Dec reference pose).

## 0. What changed (8 Dec, 20:33)

Vincent lifted the "no reused code" jam rule, then asked to restart from the top: the first lanes had rebuilt systems Claudov
already solved. So:

- `main` is now **Escape From Claudov `beta` 391dfc8**, whole: FPS controller, guns, viewmodel, V4R recoil, ADS, reloads and mag
  check, fire selector, bodycam HUD, Wardens and every type (Shield, Marksman, cover AI, lost contact), barks, downed and
  execution, plates and pain, stagger and near-miss, loot, stash and inventory grid, extraction, the three kept maps (Claudov,
  Khamsin, Simoun), foley, music, title and main menu, range, slow-mo.
- The Occupier **is** the Wardens, red accents included (Claudov's look, untouched).
- On top: Partisan's island campaign (its `map/` and `shared/campaign/`), the operator screen, militia cosmetics, the AK-47
  workbench and the bunker range.
- The 8 Dec v1 build is on `archive/loya-v1-main` and `archive/loya-v1-loya-<lane>`. Its AKM GLB, rebel bodies, idle pose,
  cosmetics data and island logic may be reused where Claudov and Partisan have nothing.

## P0 owner items (never cut; we call it a "demo")

| # | Item | How, on the Claudov base | Lane |
| --- | --- | --- | --- |
| P0-1 | **Militia cosmetics MVP**: 3 bandanas, 3 shirts, 3 pants, 2 hats, per rebel, set in the loadout | On Claudov's soldier body (the one the raid uses), as outfit layers like `81-efc-warden-outfits.js`; plan C31 in `docs/plans/`. Shown on the operator screen and in first person (sleeves). | operator |
| P0-2 | **AK-47 is the only workbench gun** | Made from Claudov's **AK-74M Zenitco** model (D_U, CC BY), stripped to a classic AK-47, in the low-poly minimal-texture style (F4); on Claudov's workbench and stash mods (`50-efc-ui-workbench.js`, `22-efc-stash-mods.js`) with v1's 7 slots / 26 parts. The v1 AKMN GLB is dropped unless it matches F4. Every other gun is fixed. | workbench |
| P0-3 | **Simple bunker range, not the cave** | Claudov's range with every gun and every AK part on tables, in the older bunker room instead of the BD-23 cave (`66-efc-range-cave.js`). | workbench |
| P0-4 | **CoD-style operator screen before each mission, one cool idle pose, subtle shifting** | Sheepdog 6 Dec reference: rebel waist-up centre, left operation / Ready up / Edit loadout / Edit rebel, right backpack and loadout. On the game page before insertion. | operator |

## Owner fixes (collected; Vincent adds more as he plays)

| # | Date | Fix | Status |
| --- | --- | --- | --- |
| F1 | 8 Dec | Main-menu hover orb: a **flat green dot** in the intro flag green, no gradient, no glow | Done by core (`shell.html`, `#1a6b5e`, both menu lists) |
| F2 | 8 Dec | Slow-mo moves from Caps Lock to **T** and becomes a ranked perk: rank 1 = 0.8x for 2 s, cooldown 35 s; rank 2 0.65x 3 s / 28 s; rank 3 0.5x 4 s / 22 s; costs more than the other perks | raid lane |
| F3 | 8 Dec | Occupiers keep Claudov's red accents | Kept by construction (Warden outfits untouched) |
| F4 | 8 Dec | **Art style: low-poly, minimal texture**, like the Zenitco AK from Claudov, for guns, parts, cosmetics and new assets | Rule for every lane (AGENTS.md) |
| F5 | 8 Dec | Body recovery raid after a first solo death (Claudov BD-28 / C39): free SKS kit, farthest insert, killed Wardens stay dead, two squads around the body | Done by raid lane (`40d-efc-recovery.js`, 8583dbe) |
| F6 | 8 Dec | Simoun as a coastal Mediterranean map | Lowest priority, raid lane after the raid P0s |
| F7 | 8 Dec | Invisible wall at a starting container | Open: raid lane asked Vincent which map |
| F8 | 8 Dec | Slow-mo at max rank by default in the shooting range | Done by workbench lane (`66-efc-range.js`, 6e9b57f) |
| F9 | 8 Dec | The range parts table becomes the main-menu workbench: walk up, press F, mod from the workbench screen | Done by workbench lane (`66-efc-range-workbench.js`, 4aa7b11) |
| F10 | 8 Dec | The moddable AK is the **AKMS**: Claudov's AK-74M Zenitco as the base, only its furniture swapped for the AKMN wood | Workbench lane |
| F11 | 8 Dec | **Stretch, only if time at the end:** a second build trajectory, Draco to AK-15K: start from a bodycam-style Draco and build it out to an AK-15K once all its parts are found | Workbench lane, after every P0 |
| F12 | 8 Dec | Build number in the same font and style as the bottom links; "A fork of Riposte" moved from the title bar into Credits | Done by core |
| F13 | 8 Dec | The operator screen reachable in the normal flow: title menu Operator entry and before every Quick raid (not only campaign operations) | Done by core (`90-efc-loya-bridge.js`) |
| F14 | 8 Dec | Page title "Liberation of Yantis \| Insurgency Warfare Simulator" (game and island) | Done by core |
| F15 | 9 Dec | One tap on the build number opens a changelog of every version change in reasonable detail | Done by core (`88-efc-loya-changelog.js`; data from `tools/dev/loya/changelog.mjs`, regenerate before each promotion to main) |
| F16 | 10 Dec | Stash grid: pressing `R` rotates the gun icon 90° with its container, not only the container box | Open (top priority) |
| F17 | 10 Dec | Stash equipment: weapon slots (`Long rifle`, `Short rifle`) at 3× vertical height so dragging a rifle in causes no content shift | Open (top priority) |
| F18 | 10 Dec | Stash/inventory icons: scale weapon and item icons bigger to fill their container nearly edge to edge (~10% margin) | Open (top priority) |
| F19 | 10 Dec | Site-wide minimal dark Last of Us-style scrollbars replacing bright browser-native scrollbars (stash and everywhere across game & island) | Open (top priority) |
| F20 | 10 Dec | Hideout rebel stance: rotate hips, knees, and feet to follow the three-quarter body orientation naturally (≥90% match to Vincent's 10 Dec reference screenshot) | Open (top priority) |

## Sheepdog 8 Dec cards (Vincent: only what really improves the demo or is easy)

| # | Card | Lane | Size |
| --- | --- | --- | --- |
| S1 | Shot Wardens fall prone and keep firing back | raid | M |
| S2 | Player prone (Vincent: high priority): hold C 0.4 s, tap C or Space to crouch, sprint to stand | raid + core | **done** (`10-efc-raid-prone.js` + core hooks) |
| S3 | Inventory: "Stash loot + basic loadout" button, Equip ammo, ammo highlighting, stash auto-sort | operator | M |
| S4 | Deploy and loading: remove the Riposte "Match begins in" countdown (**done**, `89-efc-loya-focus.js`; LoYa ops also skip the deploy screen), clicking a loadout slot opens the stash, minimal loading screens, the anthem on death | core | S-M |
| S5 | Build number tall, no box | core | **done** |
| S6 | Music pauses when the tab loses focus | core | **done** (`89-efc-loya-focus.js`) |
| S7 | Epic victory song when a town is liberated (ElevenLabs, credits approved) | campaign | banner done; song waits for Vincent to drop the 6 Dec Groma Yantis takes |
| S8 | Credits top line: made by Vincent De Nil, published by Kaiser Cat Collective, built with Claude Code | core | **done** (credits screen, with the OpenGame support line) |
| S9 | End screen: the soldiers pose with Kaiser Six, plus a "support us on OpenGame" line | campaign (scene) + core (text) | **done** (`island/loya/endscreen.js`) |

Left out on purpose: radio listening mode on hold-T (T is slow-mo), canted aiming, gun tuning room, helmet-cam capture mode, squad
emblems, the sound redesign, the Partisan pivot notes.

## 1. Jam facts

Deadline **Fri 18 Dec 23:59 Pacific = Sat 19 Dec 08:59 Brussels**; our target Fri 18 Dec 18:00 Brussels. Deploy with the OpenGame
CLI (folder = `dist/`), pick a genre track (Shooter) and optionally ElevenLabs. Hard rules: `index.html` at the root, relative paths,
no `../`, no symlinks, renders within 30 s, five window sizes 1024x640 to 3440x1440, desktop, no login. Soft: < 50 MB before first
frame, < 10 s to playable, >= 45 fps at 1080p, < 1.2 GB. Judged on creativity, depth, fun, performance and visual fidelity.
The eligibility question to OpenGame (reused Claudov/Partisan code) is Vincent's call and stays open.

## 2. The demo loop

Title (Claudov's, retitled) → **Campaign** → the island page (Partisan's campaign map, 8 regions, Occupier control, band, turns,
columns) → pick an operation in a region → game page: **operator screen** (P0-4, P0-1) → Claudov raid on the map the region uses
(Claudov, Khamsin or Simoun; night variant) → extract or die → result written to the save → island page: control drops, region
flips, rebel XP, wounds, perks. Loot goes to Claudov's stash, which is the Resistance stash. Win: capital freed, anthem. Lose: camp
overrun. Range and workbench from the title and from the camp.

## 3. Days

| Day | Date | Gate at end of day |
| --- | --- | --- |
| 0 | Tue 8 Dec | Restart: Claudov imported, archive branches, this plan, lanes restarted |
| 1 | Wed 9 Dec | Core: LoYa title and branding, solo-only menu, `dist/` passes the jam path check, first OpenGame CLI test deploy. Island page runs Partisan's map on the LoYa save. Raid lane: operation → map launch from a URL. |
| 2 | Thu 10 Dec | Bridge works both ways: island → raid → island with the result. Bunker range back. |
| 3 | Fri 11 Dec | Operator screen and cosmetics on the Claudov body. AK-47 GLB in the workbench. Slow-mo perk on T. |
| 4 | Sat 12 Dec | **Loop feature-complete**: win and lose states, wounds, XP and perks from raids. |
| 5 | Sun 13 Dec | Perf pass 1 (first-frame size, load time, 1080p fps); second CLI deploy. |
| 6 | Mon 14 Dec | Polish from Vincent's fixes; tutorial card; entry text. |
| 7 | Tue 15 Dec | **Vincent plays** (30 min). |
| 8 | Wed 16 Dec | Fixes from the play session; perf pass 2. |
| 9 | Thu 17 Dec | Content freeze 18:00; 5 window sizes, bug bash; **Vincent plays** again. |
| 10 | Fri 18 Dec | **Submit by 18:00 Brussels.** No features. |

## 4. Cut list

Out of the demo: multiplayer, lobbies and the online relay (hidden, not deleted); the 7 deprecated maps; omnimovement; weapon
modding beyond the AK-47; Bannerlord free travel, lords and diplomacy beyond what Partisan's map already does.
Cut in this order if behind: (1) night variant, (2) Occupier counter-attacks on the island, (3) perks beyond slow-mo and one more,
(4) a third map in the campaign. Never cut: the P0s, the full loop, the CLI deploy, the budgets.

## 5. Risks

| Risk | Mitigation |
| --- | --- |
| Size: `dist/` is 115 MB | Lazy-load per map; first frame must stay < 50 MB (core perf pass, day 5). |
| Sealed Mixamo clips need `EFC_ANIM_KEY` | Vincent adds the secret to this repo; without it soldiers use procedural poses. |
| Two pages (island, game) with different three.js versions | Each page vendors its own; they share only `localStorage` (BRIDGE.md). |
| Eligibility challenged | Vincent's call; reuse is credited in `NOTICE.md`. |
