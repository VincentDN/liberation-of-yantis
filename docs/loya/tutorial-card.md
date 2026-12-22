# Liberation of Yantis — Tutorial Card Draft (N15)

Draft for the Mon 14 Dec tutorial card. Every control binding below was read directly from the codebase on `origin/beta` (`9c32e88`).

## 1. Controls

### Movement & Stance
- **Move:** `W` `A` `S` `D` (or Arrow keys)
- **Sprint:** Hold `Left Shift` (also holds breath while scoped)
- **Jump:** `Space`
- **Crouch:** Hold `Left Ctrl`, or tap `C` to toggle (pressing while sprinting slides)
- **Prone:** Hold `C` (`0.4 s`) to drop flat; tap `C`, press `Space`, or sprint forward to get up
- **Lean:** `Q` (left) / `E` (right)

### Combat & Weapon Handling
- **Fire:** Left Mouse Button (`LMB`)
- **Aim Down Sights (ADS):** Hold Right Mouse Button (`RMB`, or toggle in Options)
- **Reload:** Tap `R`
- **Magazine Check:** Hold `R` (`0.30 s`) to pull and check remaining rounds; jump, sprint, fire, aim, or switch cancels
- **Fire Selector:** `B` to step fire modes (semi / burst / auto, per weapon)
- **Weapon Safety:** `U` to toggle safety
- **Switch Weapons:** `1` (primary), `2` (secondary), `Z` (quick swap)

### Survival & Resistance Tools
- **Slow-mo:** `T` — slow-mo on, `T` again to stop, in solo raids. It drains a bar that refills by itself (every rebel starts at rank 1: 2 s at 80% speed, 35 s from empty to full)
- **Heal:** Hold `H` to apply a carried medical item
- **Interact / Search:** Hold `F` near containers or fallen bodies to search (`V` picks up a weapon on the ground; `F` outside search uses melee)
- **Inventory:** `Tab` to open or close the raid inventory (`Esc` also closes it)

## 2. Campaign Loop

1. **Island (`island.html`)** — Survey Yantis, move your rebel band between villages and regions, manage wounds, roster, recruits, perks, and camp supplies.
2. **Operation** — Select a region operation (checkpoint, convoy ambush, outpost assault, supply raid, etc.) or click **Loadout and looks** to prepare without deploying.
3. **Operator Screen (`index.html#loya-op`)** — Inspect the mission brief, edit your rebel's militia look, open the hideout/workbench to adjust weapons and pack, then press **Ready up**.
4. **Raid** — Deploy into the sector, fight or bypass Occupier patrols, search containers and bodies for gear and ammo, and complete the mission objective.
5. **Extract** — Reach an open extraction zone and hold until extraction completes; falling in combat costs the gear you carried in.
6. **Back to the Island** — Review the raid summary and return to `island.html`, where the outcome settles on the campaign map (region control, XP, perks, wounds, and loot).

## 3. Three Field Tips

1. **Check your mag before a breach.** Hold `R` in cover to see what is left in the magazine instead of finding an empty chamber mid-fight.
2. **Go flat when pinned.** Holding `C` drops you into prone for tighter recoil and a smaller silhouette against Occupier patrols; sprint forward or tap `C` to break cover.
3. **Save `T` for contact, not travel.** Slow-mo drains a bar that refills slowly, so use it in bursts: pop it when rounding a corner into a guard post or lining up a critical shot, then extract before reinforcements box you in.

---

## Binding Source References (verified from code)

| Control | Default Binding | Source File & Lines |
| --- | --- | --- |
| Move (`fwd`, `back`, `left`, `right`) | `KeyW`, `KeyS`, `KeyA`, `KeyD` (+ Arrow keys) | `src/08a-binds.js:15`, `src/08-player.js:341-342` |
| Jump | `Space` | `src/08a-binds.js:16`, `src/08-player.js:345,353` |
| Sprint / Hold breath | `ShiftLeft` | `src/08a-binds.js:16`, `src/08-player.js:343,353,450` |
| Crouch (hold / toggle) | `ControlLeft` (hold), `KeyC` (toggle) | `src/08a-binds.js:17`, `src/08-player.js:73-74,353` |
| Prone | Hold `KeyC` (`0.4 s`); up on tap `KeyC`, `Space`, or sprint forward | `src/efc/10-efc-raid-prone.js:6,36-42,49-56` |
| Lean left / right | `KeyQ` (`LeanL`), `KeyE` (`LeanR`) | `src/08a-binds.js:20`, `src/08-player.js:80-81` |
| Fire | Mouse button `0` (`LMB`) | `src/08-player.js:105,108` |
| Aim (ADS) | Mouse button `2` (`RMB`) | `src/08-player.js:106,108` |
| Reload (tap) | `KeyR` (tap in raid via release `< 0.30 s`) | `src/08a-binds.js:18`, `src/08-player.js:44-47,63-66` |
| Mag check (hold) | Hold `KeyR` (`EFC_MAG_CHECK_HOLD = 0.30 s`) | `src/efc/10-efc-raid-magcheck.js:6,24-27,40-46,133` |
| Fire selector | `KeyB` (`raidFireMode`) | `src/08a-binds.js:22`, `src/08-player.js:79`, `src/efc/45f-efc-fire-modes.js:2,49` |
| Weapon safety | `KeyU` (`raidSafety`) | `src/08a-binds.js:22`, `src/08-player.js:79` |
| Weapon slots / Quick swap | `Digit1`, `Digit2`, `KeyZ` (internal `KeyQ`) | `src/08a-binds.js:18`, `src/08-player.js:67-69` |
| Slow-mo | `KeyT` (`EFC_SLOWMO.key = 'KeyT'`, base rank `1`) | `src/efc/78-efc-slowmo.js:9,17-18,35-43,89-94` |
| Heal | Hold `KeyH` (`heal`) | `src/08a-binds.js:21`, `src/efc/23-efc-vitals.js:50` |
| Interact (search / pickup) | Hold `KeyF` (raid search); `KeyV` (internal `KeyE`, ground pickup) | `src/efc/50-efc-ui-raid.js:191,202`, `src/08a-binds.js:19`, `src/08-player.js:72` |
| Inventory | `Tab` (open/close in raid; `Escape` closes) | `src/efc/50-efc-ui-raid.js:186,201` |
