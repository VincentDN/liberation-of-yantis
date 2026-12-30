# Wording audit (30 Dec 2026, G54)

Checked player-facing text across `island/loya/*.js`, `island/map/*.js`, `island/band/*.js`, `island/convoy/*.js`, `island/shared/campaign/*.js`, `i18n/en.txt`, `shell.html` (`#loyaTips`), and player-facing files in `src/efc/` (`88d`, `90b`, `91*`, `92`, `93`, `97e`, `98b`, `99i`, `99k`, `99z*`, `40d`, `66`).

Rules from `docs/loya/gemini/RULES.md` and `docs/loya/YANTIS.md`:
- One word per thing: **the Occupier** (`they`), **free** (not liberate), **place** (not settlement), **raid** (not mission or operation in running text).
- British spelling (`harbour`, `metres`, `calibre`, `cancelled`, `behaviour`).
- Correct articles (`a`/`an`) and singular/plural nouns.
- Left alone on purpose: `DESTROY THE INVADER.`, `Occupation response`, `Operations` in the menu, game title `Liberation of Yantis`, category names in parentheses such as `2 MP7 (Submachine gun)` (`tools/dev/island/test-playtest-fixes.mjs:58`), spoken dialogue/banter/songs/lore, `Fire mission` ability name, and code identifiers.

## Summary

- **Fixed in `island/loya/*.js` and `island/map/*.js`:** 7 rows across 4 files (5 changes).
- **Reported for other lanes or Vincent's call (not edited here):** 22 rows across `i18n/en.txt`, `src/efc/`, `shell.html`, `island/band/`, `island/shared/`, and `island/map/campaign-hud.js`.

## Findings

| File & line | Current text | What is wrong | Proposed text | Status |
| --- | --- | --- | --- | --- |
| `island/loya/large.js:129` | `At most ${own + Math.min(L.more, L.people.length)} and ${L.foes} of them fight at once, fewer on a slower computer. The rest come later.` | Missing nouns: renders as `At most 20 and 22 of them fight at once` | `At most ${own + Math.min(L.more, L.people.length)} rebels and ${L.foes} Occupiers fight at once, fewer on a slower computer. The rest come later.` | **Fixed** |
| `island/loya/first-hour.js:76` | `is ready to become a ${TROOPS[promotion.to].label}.` | Uses `a` before vowel-sound class names (`Insurgent`, `Anti-Armour Gunner`, `ATGM Team Leader`, `FPV Pilot`, `Overwatch Operator`, `EW Specialist`, `Infiltrator`) | Use `an(...)` helper (`a` / `an`) | **Fixed** |
| `island/loya/first-hour.js:99` | `To become a ${TROOPS[promotion.to].label} they still need:` | Same `a`/`an` mismatch before vowel-sound class names | Use `an(...)` helper (`a` / `an`) | **Fixed** |
| `island/loya/first-hour.js:89` | `Find an enemy post or column on the map and walk to it.` | Uses `enemy` instead of `Occupier` | `Find an Occupier post or column on the map and walk to it.` | **Fixed** |
| `island/loya/first-hour.js:95` | `The band needs better guns, and the enemy has them.` | Uses `the enemy` instead of `the Occupier` | `The band needs better guns, and the Occupier has them.` | **Fixed** |
| `island/loya/raid-report.js:83` | `No losses, ${men(c, place)} men.` | Says `1 men` when one man remains | `No losses, ${left} ${left === 1 ? 'man' : 'men'}.` | **Fixed** |
| `island/map/campaign-ui.js:687` | `Stash · ${gear.reduce((a, [, n]) => a + n, 0)} items` | Says `1 items` when one item is in the stash | `Stash · ${n} ${n === 1 ? 'item' : 'items'}` | **Fixed** |
| `i18n/en.txt:11` | `Fishing harbor and fish market` | US spelling (`harbor`) | `Fishing harbour and fish market` | Reported (outside G54 allowlist) |
| `i18n/en.txt:12` | `A Breton harbor at sunset.` | US spelling (`harbor`) | `A Breton harbour at sunset.` | Reported (outside G54 allowlist) |
| `i18n/en.txt:66` | `.50 caliber anti-materiel rifle.` | US spelling (`caliber`) | `.50 calibre anti-materiel rifle.` | Reported (outside G54 allowlist) |
| `i18n/en.txt:79` | `harmless beyond twenty meters.` | US spelling (`meters`) | `harmless beyond twenty metres.` | Reported (outside G54 allowlist) |
| `i18n/en.txt:199` | `Canceled` | US spelling (`Canceled`) | `Cancelled` | Reported (outside G54 allowlist) |
| `i18n/en.txt:382` | `Match canceled: the map could not be loaded.` | US spelling (`canceled`) | `Match cancelled: the map could not be loaded.` | Reported (outside G54 allowlist) |
| `i18n/en.txt:384` | `The host canceled the match.` | US spelling (`canceled`) | `The host cancelled the match.` | Reported (outside G54 allowlist) |
| `i18n/en.txt:899` | `Harbor Street` | US spelling (`Harbor`) | `Harbour Street` | Reported (outside G54 allowlist) |
| `i18n/en.txt:920` | `Harbor tavern` | US spelling (`Harbor`) | `Harbour tavern` | Reported (outside G54 allowlist) |
| `i18n/en.txt:1205` | `Behavior` | US spelling (`Behavior`) | `Behaviour` | Reported (outside G54 allowlist) |
| `i18n/en.txt:1642` | `A thick cloud about seven meters wide` | US spelling (`meters`) | `A thick cloud about seven metres wide` | Reported (outside G54 allowlist) |
| `src/efc/91e-efc-loya-objective.js:129` | `<span>Operation</span>` | Summary row label uses `Operation` instead of `Raid` | `<span>Raid</span>` | Reported (`src/` outside G54 allowlist) |
| `src/efc/99k-efc-loya-pause.js:59` | `The operation ends here, and what you found is lost.` | Running text uses `operation` instead of `raid` | `The raid ends here, and what you found is lost.` | Reported (`src/` outside G54 allowlist) |
| `src/efc/92-efc-loya-operator.js:49` | `'Operation'` (fallback heading) | Uses `Operation` instead of `Raid` | `'Raid'` | Reported (`src/` outside G54 allowlist) |
| `src/efc/93-efc-loya-cosmetics.js:20` | `Taken off a Warden at a checkpoint.` | Uses `Warden` rather than `Occupier` (`YANTIS.md` notes the Occupier calls itself Wardens) | Keep if intentional, or change to `an Occupier soldier` | Reported (Vincent's call) |
| `src/efc/40d-efc-recovery.js:10` | `The Wardens you killed stay dead` | Uses `Wardens` in player-facing text | Keep if intentional, or `Occupiers` | Reported (Vincent's call) |
| `src/efc/66-efc-range-tune.js:113,130` | `arena Warden`, `Shield Warden`, `Warden` | Uses `Warden` in developer range tuning board | Keep if intentional, or `Occupier` | Reported (Vincent's call) |
| `src/efc/88d-efc-loya-handbook.js:12,18,19,21,27,28,29` | `enemy` / `enemies` | Generic `enemy` alongside `the Occupier` | Keep where generic, or align to `Occupier` | Reported (Vincent's call) |
| `shell.html:2891` (`#loyaTips[15]`) | `enemies nearby show through walls.` | Generic `enemies` alongside `the Occupier` | `Occupiers nearby show through walls.` (if aligning handbook too) | Reported (Vincent's call) |
| `island/band/troops.js:395` | `Allies who go down near the doctor survive the mission.` | Uses `mission` instead of `raid` | `Allies who go down near the doctor survive the raid.` | Reported (outside G54 allowlist) |
| `island/shared/campaign/encounter.js:49` | `a mission is already under way` | Thrown error text uses `mission` instead of `raid` | `a raid is already under way` | Reported (outside G54 allowlist) |
| `island/map/campaign-hud.js:23` | `Operation progress` | Tied to Partisan's proper title `Operation Foothold` | Keep if `Operation Foothold` stays, or `Campaign progress` | Reported (Vincent's call) |

## Checked with no leftover issues

- **Place names (`docs/loya/YANTIS.md`):** `Agia Marina`, `Pelekas`, and `Korfos` appear only as internal IDs (e.g., `korfos-checkpoint`, `agia-marina`, `pelekas`), never as player-facing names; visible names come from `name` / `held` (`Yantov`/`Kastro`, `Marezha`/`Post Sirius`, `Velekha`, `Khorava`, `Ghoravi`/`Fort Orion`, `Myrtia`/`Station Myrtia`).
- **Pluraliser (`island/shared/campaign/cargo.js:22`):** `many()` handles `2 Submachine guns`, `2 Medical kits`, `2 AK-74`, `2 Grenades (x4)`, `Night vision`.
- **Save screens (`island/loya/saves.js`, `saves-panel.js`, `save-rescue.js`, `defeat.js`):** consistent singular/plural via `count()`, uses `the Occupier`, `place`, `raid`, and `Rebel band`.
