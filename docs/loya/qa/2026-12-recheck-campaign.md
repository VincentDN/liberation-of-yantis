# Recheck: 23 Dec campaign playtest report (30 Dec 2026, G58)

Rechecked all **36 numbered faults** (plus "One thing to know") from [campaign.md](playtest-2026-12-23/campaign.md) against `origin/beta` (`1125a5c0`, build `c21ed98e2ce2`), headless and muted (`--mute-audio`), without touching Vincent's save.

## Summary

- **gone:** 24 (#1, #2, #3, #4, #5, #6, #7, #10, #11, #12, #14, #16, #17, #21, #22, #23, #24, #25, #27, #29, #33, #34, #35, #36), plus "One thing to know" (campaign defeat added).
- **still there:** 10 (#8, #9, #13 partial, #15 partial, #19 partial, #20 partial, #28 partial, #30, #31, #32 partial).
- **on purpose:** 1 (#26).
- **could not try:** 1 (#18 — promotion toast selector hit clock `"Paused"`).
- **Total:** 24 + 10 + 1 + 1 = **36**.
- **Unrelated failure seen during recheck:** `node tools/dev/efc/test-loya-loss.mjs save` failed at line 43 (`save.far` was `true` when checking `hold && !save.far`).

---

## Serious

| # | Fault | Status | Evidence / steps, `file:line`, and smallest fix |
| --- | --- | --- | --- |
| 1 | "Back to the island" before a raid wounds the band | **gone** | `939365eb`. `test-playtest-fixes.mjs dist` passed: `takeBack(c)` returns `true` and restores stash, fighters, deployment, log, and settled when `loya-op-began` is absent; page check confirmed zero wounds on reload before raid start. |

## Medium

| # | Fault | Status | Evidence / steps, `file:line`, and smallest fix |
| --- | --- | --- | --- |
| 2 | New volunteers join with no gun and no rounds | **gone** | `939365eb`. `test-playtest-fixes.mjs dist` passed: `recruit()` gives a Mosin and 10 rounds; live Playwright check on `dist/island.html` showed newly recruited volunteer Desislava's card reading `Fit for deployment · 10 carried rounds` on first open. |
| 3 | Rounds for auto-resolve never come back; missing fighter unnamed | **gone** | `939365eb`. `test-playtest-fixes.mjs dist` passed: `rest(..., 24)` refills starting guns up to 10 rounds. Node `autoChoice` check (`orion-patrol`, 6 fit fighters with Mila emptied) printed: `Auto-resolve is not possible. Mila, Dragan and Lena have too few rounds: this fight takes 16 each. Leave them out, or take more fighters.` (On forbidden encounters like `oros-roadblock`, `.enc-auto` stays hidden. Auto-resolve cost and reward remain Vincent's choice.) |
| 4 | Wrong person is mourned; caught scout reads "Killed in action" | **gone** | `939365eb`, `df0258b0`. `test-loya-loss.mjs end` passed: `"Carried home wounded"` when player lives, `"PETAR. YANTIS REMEMBERS."` only for Petar, `"NIKO. YANTIS REMEMBERS."` for Niko. Caught scout title is `'Caught'` (`src/efc/98h-efc-loya-loss.js:129`). |
| 5 | Resting stops a siege | **gone** | `939365eb`. `test-playtest-fixes.mjs dist` passed: `#rest-siege` shows `Myrtia is under siege.` and clicking `Rest 12 h` opens the `Town defence` encounter panel. |
| 6 | No button to start a new campaign | **gone** | `939365eb`. Live `dist/index.html` with a save showed `#efcMmNew` (`New campaignStart again from day 1`, `hidden: false`); `test-playtest-fixes.mjs dist` verified `#start-over` asks before replacing a day-12 save. |
| 7 | Guns change name on the way home | **gone** | `939365eb`. `test-playtest-fixes.mjs dist` passed: `takeReport().loot` returned `2 MP7 (Submachine gun), 1 SCAR-H (AK-74M), 1 Medical kit`. |
| 8 | Convoy ambush: RPG marker only shows when already on screen | **still there** | Steps: start a convoy ambush facing away from the RPG crate. `src/efc/97c-efc-loya-ambush.js:194` sets `const on = _ambP.z < 1 && Math.abs(_ambP.x) < 0.97 && Math.abs(_ambP.y) < 0.95; el.style.display = on ? 'block' : 'none';`. Smallest fix: clamp off-screen projection to the viewport edge with a directional arrow in `efcAmbMarkAt()`. |
| 9 | Recovery raid: your body has no marker | **still there** | Steps: die once in a solo raid and click Recovery raid. `src/efc/40d-efc-recovery.js:93` only calls `hudMsg('Recovery raid: your body is ' + ... + ' m away', 'ally', 4)` with no world marker or compass mark. Smallest fix: project a persistent DOM marker onto `EFC_RECOVERY.body` until looted. |
| 10 | Orders unreadable in fog / first order runs under "Click to play" | **gone** | `df0258b0`, `7a76fdf1`. Live `g58-game.mjs` confirmed multi-layer dark `textShadow` on `#msg` and `#efcCompass` (`rgba(0, 0, 0, 0.95) 0px 0px 1px, rgba(0, 0, 0, 0.8) 0px 1px 2px, rgba(0, 0, 0, 0.42) 0px 0px 7px`); `#efcObj` CSS (`src/efc/91e-efc-loya-objective.js:145`) adds dark `text-shadow`. `src/efc/99k-efc-loya-pause.js:14` holds solo raids paused while `#lockPrompt.show` is visible. |
| 11 | Four guards or ten (Oros roadblock and hunters) | **gone** | `4171ea36`, `939365eb`. Live `g58-day.png` showed guide `"Ten guards hold the Oros roadblock"` and map plate `Oros roadblock \| 10`; live roadblock encounter panel showed `Roadblock · 10 enemies`. `SOURCES` (`island/shared/campaign/contacts.js:21,34,36`) has `oros-roadblock: 10`, `raiders: 16`, `orion-hunters: 14`. |
| 12 | Fighter cards show keys that do nothing in a raid | **gone** | `939365eb` (`island/convoy/camp.js:83`). Live `g58-band-scrolled.png` showed `Take cover`, `Hold breath · Take cover`, `Deploy bipod · Take cover` with no `Z` or `X` keys. |
| 13 | Kit screen shows two different guns | **still there** | Partial (`20f6e4c5` renamed the lower section `Old kit`). Live `dist/island.html` kit screen still read `Kept at the camp / Old kit and loose rounds, beside the band’s armoury. A rifle you move into the Primary slot here is the one they carry in a raid.`, which contradicts the `In a raid` slot above when an arms gun is chosen. `island/map/kit-screen.js:52`. Smallest fix: change that sentence to say the `In a raid` gun slot above overrides the rifle kept in Old kit. |

## Small

| # | Fault | Status | Evidence / steps, `file:line`, and smallest fix |
| --- | --- | --- | --- |
| 14 | Pre-raid screen says "Map: Claudov" (Marezha) / "Map: Simoun" (Khorava) | **gone** | `939365eb`. Live `g58-game.mjs` checked `efcLoyaOpCardHtml()` for Marezha (`claudov`) and Khorava (`simoun`): both omitted the `Map` row (`marezha: false, khorava: false`), displaying only `Region: Marezha` / `Region: Khorava` (`src/efc/92-efc-loya-operator.js:46`). |
| 15 | Fuel convoy keeps leaving from Fort Orion after freeing Fort Orion | **still there** | Partial. `939365eb` added `startOf()` (`island/shared/campaign/convoys.js:99`, verified by `test-playtest-fixes.mjs dist` returning `'myrtia'`), so departure *text* updates. However, `CONVOYS` roads (`convoys.js:11-15,27`) still drive physical vehicles back and forth to freed Fort Orion. Vincent's choice (per G61). |
| 16 | Empty loadout shows modern rifle in hands before raid | **gone** | `ee814306`. `test-loya-operator.mjs` passed; `src/efc/55-efc-operator.js:105` and `src/efc/92-efc-loya-operator.js:105` pass `null` for empty hands when no gun is equipped. |
| 17 | "Withdraw, leaving a rearguard" select has no label / missing from field reports | **gone** | `939365eb`. Live `g58-enc-scrolled.png` showed visible label `Who holds the rear, and comes back wounded` beside `#enc-rearguard-who`. Node check confirmed `journalEntry` logs `'Lena held the rear against the raiders while the band got away, and came back wounded.'`. |
| 18 | Promoting Lena took MP7 without a message | **could not try** | `island/map/campaign-ui.js:541-542` builds `"<name> gave up the <gun> for it."` (`939365eb`), and clicking `button[data-promote="lena:guerrilla"]` ran in `task-1731`, but our DOM selector matched the clock's `role="status"` `"Paused"` span instead of the toast element. Needs a targeted toast selector check to confirm rendered text. |
| 19 | Lost ambush says "the others got away wounded" and "still out there" next to "no hunters are out yet" | **still there** | Partial (`939365eb` fixed the single-survivor phrasing in `island/loya/raid-report.js:164`: live Node `raidReport` printed `"Lead rebel got away wounded."`). However, the same `raidReport` call returned title `"The raiding party is still out there."` AND row `"What they do next": "No hunters are looking for you yet."` when `hunters` is empty or `hunting: false`. `island/loya/raid-report.js:147`. Smallest fix: skip `'No hunters are looking for you yet.'` when `SOURCES[e.source]?.kind === 'hunters'`. |
| 20 | "24 troops lost" when camp falls, no screen shows troops | **still there** | Partial (`939365eb` removed `"and X troops"` from the overrun event text in `island/shared/campaign/contacts.js:271`). However, `campStakes()` in `island/loya/camp.js:47-49` still warns `"They have found Oros Camp. If it falls, half of the stash and of the troops is lost and the band moves to Lithia."` while `c.band.troops` (52 hidden troops; `overrun()` still returns `{troops: 24}`) is shown nowhere in the UI. Smallest fix: drop `${troops ? ' and of the troops' : ''}` from `island/loya/camp.js:49`. |
| 21 | After Khorava fell, camp warning still said Khorava sends hunters wrong way | **gone** | `4266dcf4` / `939365eb`. Node `campHuntStatus` check printed `"Khorava sends them the wrong way."` when Khorava was `'resistance'` and warm, and omitted it when Khorava was `'invader'`. |
| 22 | Island very dark at night | **gone** | `939365eb` (`island/map/daylight.js`). Visual inspection of `g58-night.png` (02:00) vs `g58-day.png` (12:00) confirmed terrain, road, trees, band, and Oros roadblock remain clearly readable at night. |
| 23 | Text shows through top and bottom of band and attack panels when scrolled | **gone** | Live `g58-band-scrolled.png` and `g58-enc-scrolled.png` showed solid opaque `rgb(11, 13, 12)` sticky headers and footers with zero text bleeding through. |
| 24 | Attack panels open already scrolled down | **gone** | `939365eb`. `test-playtest-fixes.mjs dist` passed `scrollTop === 0`, and live hunters encounter panel opened at `scrollTopInit: 0`. |
| 25 | Map labels slide under top bar/side panels; opening view hides half the band | **gone** | `939365eb`. Live `g58-island.mjs` reported `coveredLabels: []`, and `g58-day.png` showed the band and Oros roadblock completely clear of all panels. |
| 26 | "Scatter into the hills" says a third of the stash, lost 7 of 52 | **on purpose** | `939365eb`. Tooltip at `island/map/encounter-actions.js:68` reads `"up to a third of the stash stays behind"` because `scatter()` floors `1/3` per stack (`island/shared/campaign/stances.js:81`). Node check lost `0` of 12 (all stacks `<= 2`) and `4` of 12 (stacks 3 and 6). |
| 27 | Trade list shows no price per item | **gone** | `939365eb`. `test-village-services.mjs dist` passed; `island/map/village-services.js:56,64` prints `· value ${price(id, part)} each`. |
| 28 | "Ambush the convoy" vs "Prepare an ambush (2 h)"; 14 enemies vs 8 in report | **still there** | Partial (wording is **gone**: live convoy panel in `task-1693` showed `Ambush the convoy` and `Dig in first, then ambush (2 h)`). Enemy count stays `14 enemies` from `SOURCES['supply-convoy'].strength` while `src/efc/97c-efc-loya-ambush.js:59` holds posts 0–2 inside the vehicles; end-of-raid convoy report count was not replayed live here. |
| 29 | Auto-resolve report has a different, longer layout than raid report | **gone** | `939365eb`. Live `task-1693` on `orion-patrol` showed `.enc-changed` reusing `reportNodes()` (`Orion garrison patrol still stands.`) with `<details class="enc-detail">` (`Item by item`) collapsed (`open: false`). |
| 30 | While you are down yourself, game orders you to help Mila | **still there** | Steps: be downed (`PL.ent.efcDowned`) when an ally goes down for the first time. Live `g58-game.mjs` emitted `died` for Mila while `PL.ent.efcDowned` was true and printed `"Mila is down. Get to them before you leave"`. `src/efc/98h-efc-loya-loss.js:41`. Smallest fix: guard the `else` branch with `else if (!PL.ent.efcDowned) hudMsg(...)`. |
| 31 | Clock keeps running after the band arrives | **still there** | Steps: march the band to Oros Camp at 3× speed and wait for arrival. Live `task-1693` showed `.timebar` staying `Running · 3×` after `route` cleared to `null`. `island/map/travel.js:210-214` never calls `setSpeed(0)` on arrival. Vincent's choice (per G61). |
| 32 | Names differ (`Checkpoint`, `Hilltop defence`, `Warden` vs `Occupier`) | **still there** | Partial (`939365eb` changed roadblock to `Roadblock`, hunters to `Caught in the open` / `Camp defence`, and `src/efc/45e-efc-exec-horror.js:14` uses `OPFOR got you.`). However, enemy bodies still read `Warden` (`test-loya-raid-manners.mjs`: `other: "Warden"`, `src/efc/40-efc-wardens.js:46`), and `post` contacts remain `Checkpoint assault` (`island/shared/campaign/contacts.js:53`). Vincent's call (see G54 `2026-12-wording.md`). |
| 33 | Road up to Oros Camp broken/sunk | **gone** | `939365eb` (`island/map/props.js:285`). Visual inspection of `g58-day.png` showed the pale road ribbon smooth and continuous. |
| 34 | Numbers in "Your band" touch edge of card | **gone** | `939365eb` (`island/loya/theme.css`). Live `g58-island.mjs` measured `12px` left/right padding on `.command-panel .party-card`, and `g58-day.png` showed clean right margin. |
| 35 | Grammar (`a Anti-Armour`, `a Insurgent`, `2 Submachine gun`, `column fall back`) | **gone** | `939365eb`, `ad971171` (G54). `test-playtest-fixes.mjs dist` and Node checks confirmed `an Insurgent`, `an FPV Pilot`, `an Anti-Armour Gunner`, `2 Submachine guns`, and `campaign-ui.js` uses `falls back to its post.` |
| 36 | No report after won supply raid on Fort Orion (reloaded) | **gone** | `939365eb` (`justFought` in `island/map/campaign-ui.js:101-107,874-877`). Live `task-1731` injected a Fort Orion raid result, confirmed the raid report opened, reloaded, and measured `firstEnc: 0, afterReloadEnc: 0`. |

## One thing to know

| Item | Status | Evidence |
| --- | --- | --- |
| You cannot lose the campaign | **gone** | `4266dcf4`. `CAMPS_LOST_MAX = 2` in `island/shared/campaign/defence.js:17`; losing a second camp triggers the defeat screen (`island/loya/defeat.js`), verified by `test-saves.mjs dist`. |
