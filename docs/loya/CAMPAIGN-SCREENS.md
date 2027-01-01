# Campaign screens: saves, messages, the menu and loading (Vincent, 1 Jan 2027)

**Plan only. No card starts before Vincent says go.** Order and priority of all plans: [ROADMAP.md](ROADMAP.md).

| Priority | Plan | Cards |
| --- | --- | --- |
| P1 | Save the campaign to a file and load it in another window | SF1, SF2 |
| P2 | "Khorava is free" runs through the other messages | BN1 |
| P2 | A campaign menu you can read at a glance | MN1 to MN3 |
| P3 | No loading between the stash and the campaign map | NL1 to NL4 |

**Order:** SF1, SF2, BN1, MN1, MN3, MN2, then NL1 and NL2. Vincent plays those two before NL3 and NL4.

## P1 — Save the campaign to a file and load it in another window (Vincent, 1 Jan 2027; plan only)

> "is there a way to save campaign progress to a disk and load it on an incognito window when I am testing?" · "P1 roadmap yes"

**Nothing is built; it starts when Vincent says go.** Today every save stays in the browser it was made in, so an incognito window starts empty.

| Card | What | Size |
| --- | --- | --- |
| SF1 Save to file | Rebel band, under Saves: "Save to file" next to "Save the campaign". It saves the campaign as it is now and downloads one small file, `yantis-day-12.json` | S |
| SF2 Load from file | "Load from file" in the same place, and on the main menu beside Campaign, because a new window has no campaign and so no Rebel band yet. The file is read first, then one question says what is in it and what it replaces, then the page opens on that campaign | M |

**In the file:** the campaign, the stash with its guns and builds, the rebels' looks, and the settings (volume, mouse speed, keys, graphics; Vincent said yes, 1 Jan). **Not in it:** the list of earlier saves, and a raid under way.

**Rules**

1. Nothing is written until the file has been read whole and the player has said yes. A damaged file, another kind of file, or one from a newer version gets one plain line, and the campaign stays as it was.
2. The campaign that was there is kept as a save, as "Go back" does today. The stash and the settings **are** replaced, unlike with "Go back", and have no copy in the browser. The question says so and offers "Save to file" first.
3. If storage runs out halfway, everything goes back to how it was: never a new campaign with the old stash or settings.
4. An incognito window forgets everything when it is closed. To keep what was played there, save to a file again.

**How.** Reuse what is there: `store.goBack` (its revision stops an open tab from writing over the loaded campaign), `keepSave`, `forgetRaid`, `ask`, `normalize` with
`save-check.js`. The main menu button opens `island.html#load-file`, which asks before the map is built, where `#start-over` is handled today, so there is one way in.

**Trap.** On /beta/ the game page stores the stash as `claudov-beta:efc_stash_v1` and the settings as `claudov-beta:dc_settings`; the island page does not know which channel it is on. `build.py` has to tell it. Do not add
either to `EFC_PAGES_SHARED`: live and beta would then share one stash. The volume (`loya-volume`) and the island's sound switches (`loya-island-music`, `parp-sfx`) have keys of their own. The file uses the plain names, so a beta file also loads on the live game.

**Fits with the P2 campaign menu** (MN1 to MN3, below): Rebel band stays there, so both buttons keep their place. Either can be built first. Names and builds of guns (ZN5) and the dealer's money (BM2) are kept in the stash, so they travel in the file too.

**Best built before the guns change** (FG1, ZN1, ZN7 in [GUNS.md](GUNS.md)): those turn owned guns into others, and a file is the way back.

**Files:** new `island/loya/save-file.js`; `island/loya/saves-panel.js`, `save-rescue.js`; `src/efc/50-efc-ui-menu.js`, `90-efc-loya-bridge.js`; `build.py`; BRIDGE.md, the handbook.
**Check:** new `tools/dev/island/test-save-file.mjs`: save in one browser profile, load in an empty one, and the day, band, stash, looks, volume and mouse speed are the same; on a normal build and on
a beta build (as `tools/dev/loya/test-pages-handoff.mjs` makes one). Also a damaged file, a newer one, full storage, a second open tab, and a file with page code in a rebel's name (it must show as text).
Run `test-saves` and `test-save-rescue` again.

## P2 — "Khorava is free" runs through the other messages (Vincent, 1 Jan 2027; plan only)

Back from the raid that frees a place, the banner (flag, "Khorava is free.", two lines) is drawn over the after-raid report and the texts run through
each other. **Nothing is built; it starts when Vincent says go.** Causes read from the code and his screenshot, not replayed.

**Cause.** `map/campaign-ui.js` starts the banner (`celebrate`, `loya/victory.js`) and the report (`showReport`, `loya/raid-report.js`) at the same moment.
The report waits for the banner only on windows up to 1000 px high (last `#raid-report` rule in `loya/theme.css`). On a taller window both show, and a full
report reaches up into the banner. It happens for every freed place. The same banner can also meet:

- the result panel after Auto-resolve, and any panel opened in the ten seconds the banner stays (it is drawn above them, and no rule covers them);
- the short messages, which move to the top of the map while a report is open, and can reach the banner on a low window;
- a second banner, when a village rises by itself while the first still shows: both stand in the same spot.

Also found: while the report is hidden and waiting, Escape closes it, so it can be lost unread.

**Fix (BN1, size S).** One at a time: the banner first, then the rest.

1. The report, the Auto-resolve result and short messages wait until the banner is gone, on every window size. The map stays paused behind a report, as today.
2. A click or any key ends the banner at once, so nobody has to sit out the ten seconds. That press does nothing else. The song plays on.
3. The report then appears, and Escape only closes it once it can be seen. The Auto-resolve panel gets its keyboard focus then too.
4. A second banner waits for the first. The war's ending still follows the last banner (`yantisIsFree`, timed in `loya/ending.js`, must follow an early end too).

**Files:** `island/loya/victory.js`, `raid-report.js`, `ending.js`, `theme.css`; `island/map/campaign-ui.js`, `map-runtime.js` (short messages).
**Check:** extend `tools/dev/island/test-victory.mjs`: free Khorava with a long report at 1024x640, 1920x1080, 2560x1440 and 3440x1440, by raid and by Auto-resolve;
no two message boxes may be visible together, and the report is there after the banner. Run `test-raid-report`, `test-names`, `test-first-hour` and `test-ending` again.

## P2 — A campaign menu you can read at a glance (Vincent, 1 Jan 2027; plan only)

> "campaign menu needs a bigger rework, its very messy and hard to know what to click. There should be one prominent Loadout and Stash button that drops
> you into stash, no separate workbench, and remove all the fluff and reports for now." On the foot of the panel: "remove all this, theres no point".
> "counterattacks should have a bright red bar so it is very clear"

**Nothing is built; it starts when Vincent says go.** Mock-up: project files, `liberation-of-yantis/campaign-menu/2027-01-01_campaign-menu-before-after.png`.

**The left panel becomes four things:** "Your band: 10 of 12 fit", one big green **Loadout and stash** button, Rebel band, Walk the camp.

| Card | What | Size |
| --- | --- | --- |
| MN1 One button to the stash | "Loadout and stash" opens the game's stash screen for the lead rebel at once. Today "Loadout and looks" stops at the operator screen first, and "Stash" only scrolls the band panel to another list. Done, Back and Escape return to the map. The workbench stays inside that screen, on each gun; its links in the top bar and in Rebel band go. Looks stay on each rebel in Rebel band | S |
| MN2 Clear the panel | Gone: the eight numbers, Overview, Stash, Operations, Intelligence, Journal, the travel text, Map key, Controls, Ambience and Music; on the right, Field reports and Operation progress; in the top bar, Shooting range. The right keeps one small card: the next goal and "Show on the map" | M |
| MN3 The red bar | While a column is out: one solid bright red bar at the top of the map, white text, "Khorava: counterattack, 11 hours" (until it arrives; under siege, until the place falls) and "Show". The label over the column turns the same red and says "20 men", not a bare "20". The whole bar is red, no coloured edge | S |

**Where the removed things are still found**

- Wounds, levels, perk points, rounds, the band's spare equipment, the Occupier's response and heat: Rebel band, as today. That equipment is for fighters and is
  not the stash behind the big button, so it is called "Band supplies" there.
- Sound: Settings in the main menu. The island's music follows it already; the ambience must start to. An old "off" from the removed switches is
  forgotten, or those players would have no way to turn it on again.
- Keys and how things work: Settings, Handbook. Travel: the line on the map and "Stop travel" in the clock bar.
- The reports: the log is still written to the save, only not shown, so it can come back. New events still pass as short messages.

**What must not get lost.** The goal card also carries the warning that the camp is being hunted, and "Prepare the defence (2 h)". The warning stays in the card.
The button moves onto the red bar with whether the band can be there in time, for it is only offered during a counterattack.

**Fits with the other plans**

- *"Khorava is free"* (above): the red bar waits while that banner shows, like every other message. The report after a raid stays; this plan does not touch it.
- *The new camp* ([CAMP.md](CAMP.md), P5): Walk the camp keeps its place and later lights up only for a reason (CM4). The "!" of CM2 goes on "Rebel band", because
  the band card it was planned for becomes one line.

**Files:** `island/map/campaign-shell.js`, `campaign-hud.js`, `campaign-ui.js`, `campaign-ambience.js`, `parties.js`, `campaign-world.js`; `island/shared/topbar.js`;
`island/loya/bridge.js`, `music.js`, `perks.js`, `theme.css`; `src/efc/50-efc-ui-hideout.js`, `90-efc-loya-bridge.js`, `90e-efc-loya-return.js`.
**Check:** a new player finds the stash in one click, and it is the lead rebel's. Change a gun, go back, and the map has it. `island-screens.mjs` (`PART=map,cards,band`) at
all five sizes, with a column out, a siege, and a column while the camp is hunted. Ten island tests read the log, the switches or the old buttons and change with it
(`test-counterattack`, `test-prepared`, `test-music`, `test-raid-report`, `test-scatter`, `test-homecoming`, `test-names`, `test-island-names`, `test-volunteers`, `island-screens`).
Handbook and `CONTROLS.md` follow. Order: MN1, MN3, MN2.

## P3 — No loading between the stash and the campaign map (Vincent, 1 Jan 2027; plan only)

> "there are too many loading screens in campaign, when we switch between stash and campaign map, it should be smooth with no loading screens. loading screens for dropping into a raid are acceptable"

**Nothing is built; it starts when Vincent says go.**

**Cause.** The campaign map (`island.html`) and the game with the stash (`index.html`) are two web pages. Every switch throws one away and builds the other from nothing.

**Every loading screen outside a raid**

| When | Today | After this plan |
| --- | --- | --- |
| Map to the stash, the workbench or looks | 3.7 to 4.3 s | None (NL1) |
| Stash back to the map | 1.4 to 1.5 s | None (NL1) |
| Main menu to the campaign, and back | One page load | None once the map is ready behind the menu; the normal screen if he clicks before that (NL1) |
| After a raid, and after the opening, to the map | One page load | None: the map is built behind the raid summary (NL2) |
| Map to a mission's ready screen, and back without a raid | One page load | None (NL3) |
| Walk the camp; the shooting range; and back | Page load, then the place itself. The camp: 8.4 s on Rocinante (23 Dec) | One shorter screen going in, because a 3D place is loaded; none coming back (NL4) |
| Go back to a save, start a new campaign, reload with F5 | One page load | Stays: rare, and the map really is a different one |

Times with a unit are from the cloud machine on 1 Jan, files already there, except the camp. They compare the ways; they are not what a PC takes.

**Fix.** The game page stays open all the time and the map opens inside it, in a frame that fills the window. A switch then only shows one and hides the other. Nothing is rewritten: same stash, same map, same saves.

Tried on 1 Jan in a throwaway test, no game code changed: **15 to 31 ms a switch** once both had been shown. The first stash took 1.0 s, so its guns and pictures must be made ready beforehand too.
That was a small window with software graphics, from the main menu. Coming home from a real raid (NL2) and a real graphics card were not tried.
Memory with both open was 756 to 824 MB, against about 240 MB for the map alone and 790 to 950 MB for the stash page today. A raid must not pay for that: the map is let go when one starts.

| Card | What | Size |
| --- | --- | --- |
| NL1 Stash and map side by side | The map opens in the game page; menu, stash, workbench and looks switch to it and back with a short fade (none with reduced motion) | M |
| NL2 Home from a raid | The map is built while the summary shows, with the raid already booked, so "To the island" opens it at once | S |
| NL3 The ready screen | "Launch operation" opens the ready screen in the same page. Then only Ready up loads anything | M |
| NL4 Camp and range | Opened in the same page: the page load goes, the loading of the place stays | S |

**Smaller step or all of it.** NL1 alone gives what Vincent asked for. NL2 is small and takes away the next most frequent one. NL3 carries the most risk: today every operation starts on a fresh page, which also
clears the memory of the raid before. Claude's pick: NL1 and NL2 first, he plays them, then NL3 and NL4.

**Why not the other ways.** The game hidden inside the map page is the same trick the other way round, but the game then loads behind a map in use: in the trial the map stood still for up to 2.2 s. Building the stash a second time on the
map page means two stashes to keep the same (port, never reinvent). Merging both into one program is a large rebuild and feels no smoother.

**Traps**

1. A page that is fully invisible is never drawn by the browser: its first showing then took 6 to 11 s in the trial. Drawn once at 1 % opacity behind the screen, it took 26 ms. So "ready" means drawn, not loaded.
2. The hidden page keeps running: the game drew 152 pictures in 4 s behind the map. The hidden one must stop its drawing, its music and, for the map, the campaign clock.
3. The game reloads itself for a new build when it believes it is on the main menu (`updSafe`, `09h-update.js`). It must not do that under an open map.
4. The map reads looks, a raid's result, Quick raid experience, the volume and an undone operation only when it opens (`takeResult`, `takeBack`, `rebel-looks.js`). It must read them each time it is shown.
5. The map and a raid never run side by side: an old map could write over the campaign the raid has changed.
6. Every way out of the map goes through `leaveFor`, also the plain links in `topbar.js`, `campaign-ui.js`, `ending.js` and `defeat.js`. Escape, the browser's Back and F5 must land on the screen he was on, never on the main menu or the Quick raid screen.
7. `island.html` opened by itself, from an old link, goes on working. So does the old way, behind one switch (`EFC_ONEPAGE.off`), for a graphics card that refuses both.
8. On /beta/ each page keeps its own storage names, so nothing changes there. No new shared keys.

**Fits with the other plans.** *Campaign menu* (P2, MN1): its one big "Loadout and stash" button is what this makes instant; MN1 first, then NL1. *Save to a file* (P1, SF2): loading a file replaces the stash, so the whole page must then reload, not only the map.
MN1 and MN2 also take the workbench and shooting range links off the map, so after them those two are reached from the stash and the main menu, and the rows above count for that way in.
*The new camp* ([CAMP.md](CAMP.md), P5) gets NL4.

**Files:** new `src/efc/90f-efc-loya-onepage.js`; `90-efc-loya-bridge.js`, `90e-efc-loya-return.js`, `91` (summary), `98i-efc-loya-home.js`, `66-efc-range.js`, `src/09h-update.js`; `island/loya/leave.js`, `bridge.js`, `music.js`, `walk-camp.js`,
`island/map/map-runtime.js`, `campaign-ui.js`, `island/shared/topbar.js`; BRIDGE.md (Navigation).
**Check:** new `tools/dev/loya/test-one-page.mjs`: menu, map, stash, change a gun, map, ten times over: no loading screen is ever painted, each switch is under 100 ms, the hidden page draws nothing, one song plays, and a changed look shows on the map.
The same on a beta build, with F5 and Back on each screen, and with a new build published while the map is open. `test-op-return`, `test-full-loop`, `test-pages-handoff`, `test-walk-camp`, `test-music` and `test-updates` again. `evening.mjs` with the map opened between
raids: memory must level off. On Rocinante, with Vincent's go: the switch, the memory, and a raid's frame rate before and after.
