# Liberation of Yantis (LoYa): roadmap

8 December 2026, evening, updated 22 Dec (Sheepdog checked 22 Dec 07:39 UTC, nothing newer than 21 Dec 20:09 UTC; done marks checked against `beta` 5ae0994; updated 31 Dec against `beta` `c7a7db51` — open list in [qa/2026-12-open-list.md](qa/2026-12-open-list.md)) · owner: Vincent De Nil · **stealth build**: no jam, no fixed deadline, public release decided later

> 11 Dec: Vincent dropped the OpenGame Game Jam. The jam facts, day plan and date-driven cut list are gone; the old budgets stay
> only as soft targets (section 1). Work goes by priority: P0s, owner fixes (F-rows), then section 4. Gemini agents also commit
> here (`neon/*`, `LOYA-ui`); read new non-Claude commits on `beta` before each task.

> In LoYa, you are the Resistance. This game blends the mechanics of extraction shooters with the overworld and faction building
> of games like Bannerlord. Push the Occupier from your land by fighting an insurgency struggle across the island of Yantis. Loot
> his weapons to grow your Resistance. Level up your rebels and take back your land. Free YANTIS!

> 13 Dec: what Yantis and the Invader are, what breaks belief in the build today and the ranked hooks to fix it:
> [YANTIS.md](YANTIS.md) (**approved by Vincent 16 Dec**; Yantov is the capital).

> 22 Dec: the vision, the five pillars, the six phases and the W cards (from W1) are in [GREATEST.md](GREATEST.md). This file keeps
> the S, F and N cards, bugs and owner fixes.

## P0 — Listening mode points to the nearest way out (Vincent, 1 Jan 2027; plan only)

> "in listening mode, the arrow pointing to your nearest extract is gone from beta, this should be restored"

**Nothing is built; it starts when Vincent says go.** Size S.

**Cause.** The arrow exists, but only on the other key. Holding R (magazine check) shows it bottom right, before the name and distance of the nearest open extract (S14, 16 Dec, `64-efc-bodycam-hud.js`),
and it still works: run on `beta` `8f3db2be`, Claudov map. Holding 1 (listening) shows nothing there, because that corner opens only for the magazine check or the fire selector
(`efcBhudShow('efcOsdBR', check || sel)`). No commit since LoYa began (8 Dec) ever drew it while listening, so no change removed it and there is nothing to revert: it has to be added to hold 1.

**Fix (EX1).** While 1 is held, the bottom right shows the same line as the magazine check: arrow, name, distance. R keeps it too.

1. `efcBhudUpdate` in `64-efc-bodycam-hud.js`: when `efcListenOn()` and no magazine check, empty the weapon, ammunition and tick rows, draw the line with the code that is there (`efcBhudArrow` and the distance text,
   moved out of the `check` branch so both use it) and show the corner. Listening goes before the fire selector's readout. `listen:change` sets `EFC_BHUD.t = 0`, so it appears and goes at once.
2. Same choice of extract as today: the nearest open one, else the nearest. The arrow turns with the camera. No extracts (the range): no line.
3. Empty hands: `23c-efc-loya-bare-hands.js` hides that whole corner. It must stay visible while listening, because a player without a gun needs the way out most. Scouting unarmed (`99d`) keeps its own rules.
4. Only the arrow line. The small radar, the clock and the health stay on R.
5. With the Bodycam HUD setting off nothing changes: that HUD lists the extracts all the time.

**Also:** one sentence in the handbook's "Listening" entry (`88d-efc-loya-handbook.js`) and in `CONTROLS.md`.
**Check:** extend `tools/dev/efc/test-loya-listen.mjs`: hold 1 and the arrow shows, points at the nearest open extract after a turn, and goes on release, on aim and when downed; the same with empty hands; none on the range; the radar stays hidden.
Run `test-loya-check-osd`, `test-bodycam-hud` and `test-loya-bare-hands` again. One picture over a bright sky and one at night, since listening darkens the world.

## P0 — Rifle ammo you can see in loot (Vincent, 1 Jan 2027; plan only)

> "p0 roadmap, rifle ammo doesnt seem to appear in loot anywhere"

**Nothing is built; it starts when Vincent says go.** Size S. Measured on `beta` `f2de6e72`.

**It does drop.** Rifle rounds lie in 4 to 6 of the 26 to 35 containers of each map tried (roadblock, outpost, village, convoy, suburbs, Claudov; 250 rolls each), 125 to 175 rounds a raid, and on
every Occupier who carried a rifle. At most 2 raids in 100 have none in containers. Two things hide it:

1. **They leave the backpack within a second.** With an AK in hand, 40 rifle rounds taken from a crate were in the backpack, then gone: `efcRaidKitTick` (`10-efc-raidkit.js`) moves matching rounds into the gun's spare rounds
   (60 to 100 in the run), up to the gun's limit (120 for the AK). Nothing on the screen says so, and the gun's tile does not show its spare rounds. Other rounds stay in the backpack, so only the ones you need seem missing.
2. **The Mosin does not use them.** The free rifle takes "Marksman rounds", which are rare: about 8 to 13 rounds in a whole raid, in 1 or 2 containers, and 19 to 34 raids in 100 have none. Rifle rounds do nothing for it, and no text says so.

Which of the two Vincent met depends on the gun he carried; the fix covers both. The easier first three raids (`4a25ef92`) do not touch loot.

**Fix.**

- **RA1, say where the rounds went.** When the tick moves rounds, one line: "40 rifle rounds loaded for your AKMS". One line per take, all stacks added up. It must also be readable while the loot or backpack screen is open, where the raid's own messages are covered.
- **RA2, show the count on the gun.** The gun's tile in the loot, backpack and kit screens shows loaded and spare rounds ("30 + 100"), from `mag` and `res` on the item. Today that is only in the hover card. It follows the magazine check setting: with exact counts off, no number in a raid.
- **RA3, say which gun it feeds.** The ammo's hover card says "For your AKMS" or "None of your guns use this", the way attachments already do (`efcPartFits`, `52-efc-thumb-preview.js`), instead of "Replenishes matching weapons."
- **RA4, more Marksman rounds.** In `24-efc-loot-tables.js`: crates from weight 5 (4 to 10 rounds) to 10 (5 to 12), weapons crates from 4 to 8, and new in bags at 4 (4 to 10). Tried on the roadblock, 500 rolls: 8 rounds a raid become 24, in 2.7 containers
  instead of 1.1, and raids with none go from 34 to 6 in 100. Rifle rounds stay about the same (133 to 130). Numbers are Claude's, not confirmed.

Rounds keep loading themselves into the gun, and what is left still comes home as ammunition (30 Dec). Once "Fewer guns in the campaign" (P1) is built, Marksman rounds feed only the Mosin and the M82; RA4 stays as it is. Not in this card: rounds that stay in the backpack until you reload, which would be a new system.

**Check:** extend `test-loya-ammo-home.mjs` (the line names the gun and the count, comes once per take, and never for rounds that fit no gun), and a loot test for RA4 over the small maps. Run `test-items`, `test-world`, `test-loya-part-loot`, `test-loya-class-reach`
and `test-loya-container-ui` again. One picture of the loot screen right after taking rounds.

## P1 — The "Free Yantis" opener (Vincent, 1 Jan 2027)

The playable opening (`src/efc/97d-efc-loya-intro.js`, "This is Yantis"). **On `beta` 1 Jan 2027, waits for Vincent's look:**

- No sniper: the truck's crew is five riflemen, never the rooftop Marksman, a shield or a launcher, and nobody carries a long-range rifle.
- The player takes a fifth of a hit, heals all the time and never drops under 45 health. He cannot die here (that was already so).
- The title waits for the last man, however long it takes. He falls in slow motion, the picture blurs out, then the title comes.
- After 20 s a line says how many soldiers are left, and they come looking for the player. Numbers are Claude's, not confirmed.

## P1 — Soldiers that never get stuck (Vincent, 24 Dec 2026)

Enemies and allies get stuck on the map. Causes, measurements and the eleven steps (PF1 to PF11): [PATHFINDING.md](PATHFINDING.md). **On `beta` 24 Dec:** all eleven steps; waits for Vincent's look.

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

**Fits with the P2 campaign menu** (below): Rebel band stays there, so both buttons keep their place. Either can be built first.

**Files:** new `island/loya/save-file.js`; `island/loya/saves-panel.js`, `save-rescue.js`; `src/efc/50-efc-ui-menu.js`, `90-efc-loya-bridge.js`; `build.py`; BRIDGE.md, the handbook.
**Check:** new `tools/dev/island/test-save-file.mjs`: save in one browser profile, load in an empty one, and the day, band, stash, looks, volume and mouse speed are the same; on a normal build and on
a beta build (as `tools/dev/loya/test-pages-handoff.mjs` makes one). Also a damaged file, a newer one, full storage, a second open tab, and a file with page code in a rebel's name (it must show as text).
Run `test-saves` and `test-save-rescue` again.

## P1 — Pan and zoom freely in the workbench (Vincent, 1 Jan 2027; plan only)

> "in workbench you should be able to pan and zoom on the gun freely. Changing an attachment will always bring you back to the normal camera view for that part"

**Nothing is built; it starts when Vincent says go.** One card, **WB1 (S)**. Today you can turn the gun and zoom, but only towards the middle of the view: nothing pans. Every mouse button turns it.

| What you do | What happens |
| --- | --- |
| Drag with the right or middle mouse button, or Shift + drag | Pans: the gun follows the pointer one to one, at any zoom |
| Mouse wheel | Zooms towards the pointer, not the middle. Same limits as today. A touchpad zooms by how far you move, not a full step per tick |
| Left drag, or a click on a part | As today: turns the gun (round the spot you look at), slides the part in view on its rail, or picks the part |
| Shift + arrow keys, + and -, Home | Pan, zoom and the whole gun by keyboard |
| Change an attachment | The camera always snaps to that part's normal view, wherever you were |

**Rules**

1. **Every change of an attachment snaps back**, also "As it came" and also when that slot was already picked. A part with no view of its own (furniture) goes to the whole gun; today that
   change leaves the turn and zoom as they were.
2. **Nothing else takes your view away.** Finish and paint leave the camera alone. Sliding a part on its rail follows the part as today, until you have moved the camera yourself; then it stays put.
   Picking another slot, or clicking a part, still goes to that part, as today.
3. The middle of the view always stays on the gun, so it can't be lost off screen. "Whole gun" shows as soon as you have moved the camera, not only when a part is picked.

**How.** In `50c-efc-loya-bench-cam.js`: panning moves `S.look` across the screen plane, turned back into the gun's own frame and held inside the gun's box. A flag `S.free` is set by pan, zoom and turn and
cleared by `efcB3Focus` and `efcB3Hero`. `efcB3Glide` must be told whether a part changed or only slid, since both arrive there through `bench3d:show`. The snap itself (`EFC_B3_VIEWS`, `efcB3MoveTo`) stays as it is.

**Traps.** A right click must not pick a part or start a turn. Without a picked slot, `efcB3Glide` pulls the view back to the middle of the gun on every new build, finish and paint included: that would undo a pan.

**Fits with the P2 guns plan** (below), which changes the same screen; either can be built first. Taking a part from another gun (ZN4) snaps to that part. Strip (ZN3) and using a build (ZN5) change many parts
at once, so they show the whole gun. Colors (ZN6) leave the camera alone, so you can paint up close. ZN4's own list snaps on a choice, not while you move through it.

**Files:** `50c-efc-loya-bench-cam.js`, `50b-efc-loya-bench3d.js` (button, spoken label), `50-efc-ui-workbench.js`; the key list in `tools/dev/loya/controls-doc.mjs`, which writes CONTROLS.md.
**Check:** extend `test-loya-bench3d.mjs`: pan, zoom at the pointer, then change each slot from a far-off view and compare with the view that slot has on a fresh bench; the same part changed twice; finish, paint
and a rail slide keep the view; a right click picks nothing; all of it by keyboard and with reduced motion. At the stash bench and the range bench, on the AKMS, a pistol and the PKM.

**Claude's picks, for Vincent to overrule:** right drag to pan, zoom towards the pointer, and rule 2.

## P1 — Fewer guns in the campaign (Vincent, 1 Jan 2027; plan only)

> "reduce the amount of weapons in the campaign so there is less loot type dispersement. AKMS family becomes the main gun you find often in various attachments configurations. Low tier
> enemies have basic AK,s higher tier have better gear, naturally"
>
> "take out al the guns on the special table in the firing range, keep the PPSH and MP5 and vektor, reduce sniper rifle to Mosin Nagant (once you get the scope and heavy ammo upgrade) and one
> heavy anti amterial rifle"
>
> (on the guns he had not named, 14:07 Brussels time) "A but make the Draco a normal find, STG44 a rarer find". A was the short list below, with special guns only at the dealer.

**Nothing is built; it starts when Vincent says go.** Measured on `beta` `ebf62972` with the built game (roadblock and Suburbs, 100 rolls of every container each).

**Today: 45 guns.** Each enemy draws his at random from nearly all of them, with no thought for rank (`botArmForMap`, `07-bots.js`; 200 draws of the roadblock's eleven men): ten different guns a raid, and one man in a hundred has an AKMS.
One in ten carries a gun from the special table, for that draw never asks whether a gun is meant for the range only, and his body drops it. Three in a hundred carry a Barrett.
In containers the AKMS turns up about once in 50 raids, the SKS about three times in every raid.

**Then: 13 guns in raids, 3 more only from the Black Market Dealer, 29 gone.** The list is confirmed by Vincent, 1 Jan.

| | In raids | Dealer only | Gone |
| --- | --- | --- | --- |
| Rifles | **AKMS**, **Draco**, **StG 44** (rare), AK-15K (elites) | M4A1, SAK-21 | SKS, M16A1, SCAR-H, FAMAS, G3A3, SIG Spear, SIG MCX; **AK-74M Zenitco** (ZN1) |
| The new-guns table | | | **Honey Badger, CZ 805, IMBEL IA2, M4A1 Carbine, G3 Modernized, both vz. 58s**, and the table itself |
| Submachine guns | **MP5, PPSh-41, Vector** | | **MP7, UMP-45** |
| Snipers | **Mosin, Barrett M82** | | **L96A1, SVD, Mk 14** |
| Machine guns | PKM (armoured column), AKMS with the Super Heavy Barrel (ZN7) | | Bren, Chauchat; **both RPKs** (ZN7) |
| Shotguns | Remington 870 | SPAS-12 | M1014, AA-12 |
| Pistols | M9, Revolver (the Shield Warden's) | | USP .45, Glock 18, Desert Eagle |

SAK-21 and SPAS-12 were brought in at Vincent's own request, so they move to the dealer instead of going. The firing range's main table shows the 16 guns that are left.

**Open:** the StG family Vincent had drawn the same day (StGMS as a plain starter gun, Kurze, STGK) is pictures only. It is not in this list; if he wants it built, it needs its own places here, for this list makes the StG 44 a rare find.

### FG1 The guns go, and owners keep a gun (L)

- **Out of:** loot (`24`), what enemies carry (`BOT_WEAPONS` and `botArmForMap` in `07-bots.js`, the sharpshooter and SKS roles in `82` and `99b`), allies and rebels (`98`, `98l`, `99c`), convoys (`97j`, `cargo.js`), both range tables (`66`).
  The dealer-only guns leave loot and enemies, nothing else.
- **A gun you own becomes the nearest one that stays**, through `efcItemNorm` (20), as ZN1 does it: one gun in, one gun out, never fewer.

| Owned | Becomes |
| --- | --- |
| SKS, both vz. 58s | AKMS |
| M16A1, SCAR-H, FAMAS, G3s, Spear, MCX, CZ 805, IA2, Honey Badger, M4A1 Carbine | AKMS with the railed barrel, PT-1 stock, RK-3 grip and DTK-1 brake (ZN1's build) |
| Bren, Chauchat | AKMS with the Super Heavy Barrel and Ammo |
| L96A1, SVD, Mk 14 | Mosin with scope and heavy ammo (FG3) |
| MP7, UMP-45 · M1014, AA-12 · USP, Glock 18, Desert Eagle | MP5 · Remington 870 · M9 |

- Parts on it that fit the new gun stay, the others go loose into the stash. A part that fits none of the 16 guns is no longer found, and one you own becomes a thing of the same value to sell.
- **Traps.** A swapped gun can be larger than its place in the stash or backpack and must be laid again, never dropped. Retired ids also sit in fighters' own guns (`a.model`), the standard gun (`c.arms.models`, `issue`, `carry`)
  and a raid's result still on its way home. Rounds for a retired gun's family must not vanish.
- **Files:** retired models leave the download (the seven table guns alone are 3.4 MB) once nothing draws them. Code and credits stay in the repo.

### FG2 The AKMS everywhere, better with rank (M)

**In containers:** as many guns a raid as now, 4 to 5, but 2 to 3 of them AKMS, where the SKS was. The rest is a Draco (about every other raid), one of the three submachine guns, the shotgun or the M9.
The StG 44 lies in crates and weapons crates about once in 12 raids. AK-15K and M82 in weapons crates only, the M82 about once in 25 raids, and no enemy carries one any more.

**On enemies,** by how hard the Occupier is looking for you (`response`, 0 to 3), with six fixed AKMS builds so that few models need loading:

| Who | Carries |
| --- | --- |
| Ordinary soldier, routine patrol | Plain AKMS in wood. One in ten a Draco, one in ten a PPSh-41 |
| Active search | Plain AKMS, half with one part (red dot or bigger magazine). One in ten a Draco, one in ten an MP5 |
| Containment | Railed AKMS with two parts. One in five a Vector |
| Suppression | Railed AKMS with three or four parts; some suppressed |
| Elite post | AK-15K or a full AKMS build |
| One man in about 100, any rank | StG 44 |
| Specialists | Grenadier: railed AKMS. Machine gunner: Super Heavy AKMS. Breacher: Remington 870. Marksman: scoped Mosin. Shield Warden: Revolver |

Quick raids and large battles use the same table at active search. The opener keeps its AKMS crew.

**You take the gun he carried, parts and all.** Today a body drops it bare. This meets ZN2, which allows 1 or 2 fitting parts a raid: that count stays for **loose** parts, and parts on a gun do not count, for you must carry the
whole gun home to strip it (ZN3). Else a raid could not hold AKMS in various builds. Measure what the stand-in player brings home; if it is more than two fitting parts a raid on average, containment and suppression builds lose a part.

**Difficulty.** An AKMS hits for 38, a submachine gun for 22 to 34, so men who carried one hit harder; the one-shot rifles (L96A1, M82) leave at the same time. Which way it tips is not known. Run the raid odds (`play-odds.mjs`) before and after at routine and active search and correct with spread, not with the gun.

### FG3 The Mosin becomes the sniper rifle (M)

- **Two new Mosin parts:** the **PU scope** (3.5x, on a side mount, drawn in code) and **Heavy ammo** (damage 84 to 110, what the L96 did: one body hit for a man without plates; still five rounds and the same slow bolt). Heavy ammo is a part you own,
  like Super Heavy Ammo (ZN7), and uses the same Marksman rounds. The knockdown stays.
- **Where:** while you carry a Mosin and lack them, ZN2's fitting part is one of these two half of the time, the scope first. The enemy Marksman carries a scoped Mosin, half of them with heavy ammo, and drops it as it is.
- The iron sights stay usable under the scope, and clip loading must still work: a real PU scope blocks the clip, so with it on, rounds go in one by one. That is the price of the scope.
- **The M82** is the one heavy rifle: rare, 12.9 kg, one hit. Claude's addition: it can hurt an APC's wheels and optics, or "anti-materiel" is only a name. Small, and can be left out.

### FG4 Promotions and standard guns keep working (M)

Kinds and counts in the save stay, as ZN1 and ZN7 decided; only names and what fills them change. The raid's result has to send the parts on a gun along, not just its id.

| Kind | Name then | Filled by |
| --- | --- | --- |
| `ak74` | AKMS and older rifles | plain or lightly fitted AKMS, Draco, StG 44, as now |
| `ak74m` | Railed AKMS | an AKMS with the railed barrel |
| `rpk` | Light machine gun | an AKMS with the Super Heavy Barrel |
| `hunting` | Mosin | any other Mosin taken from the enemy, never the free one; also the M82 |
| `svd` | Scoped Mosin | a Mosin with the scope |
| `mk14` | Heavy Mosin | a Mosin with scope and heavy ammo |
| `smg`, `shotgun`, `ak15k`, `pkm` | as now | MP5, PPSh-41, Vector; 870; AK-15K; PKM |

- A better gun may pay for a lesser one (Heavy for Scoped for plain Mosin; railed AKMS for AKMS), or a Marksman could not be promoted for want of a worse rifle.
- **First promotion:** it asks for a railed AKMS, which routine patrols do not carry. So the post's leader in the first raids always has one, until the first promotion. Same idea as the sure vest (`97e`).
- **Standard gun:** eight of a kind makes one. With an AKMS on nearly every body that comes after a raid or two instead of 40 % into the war. Measure with the campaign simulator and raise the number for `ak74` alone.
- Ghost Sniper also needs a suppressor, but the Mosin takes none. The class keeps the cost and a suppressed Mosin is allowed for that class only, or the cost becomes binoculars. Decide when building.
- Suppliers: the supply convoy brings 2 railed AKMS, and its scope fits the Mosin too.

### Order and how it fits the other plans

**FG1 with ZN1 and ZN7 in one go**, for all three swap guns in saves, loot, allies and convoys, so those two move up from P2 with this card. Then FG3, FG4, FG2. Then ZN2, counted for the new list. FG2 is not released before FG4.

| Plan | What changed in it today |
| --- | --- |
| P2 Guns and attachments | ZN1: convoys bring railed AKMS, not M4A1s, and "Modern rifle" is the railed AKMS. ZN2: loose parts only. ZN7: the Bren and Chauchat no longer count as light machine guns, they are gone |
| P2 Black Market Dealer | Its special guns were the seven from the table. Now M4A1, SAK-21, SPAS-12 and the M82 |
| P0 Rifle ammo | No change to its numbers. Marksman rounds then feed only the Mosin and the M82, and rifle rounds nearly everything else |

**Check.** Every old save in `tools/dev/loya/fixtures/`, and one made with all 45 guns in stash, backpack, loadout and fighters' hands: same number of guns, none retired, nothing lost, and a second load changes nothing. 200 rolls on all sixteen
maps: no retired gun in any container, body, convoy, ally or standard issue, and 2 to 3 AKMS in containers. Every class reachable (`test-loya-class-reach`), promotions no later (simulator). Raid odds and load time before and after.
Mosin with and without scope: sight line, clip, allies. 38 test and tool files name a gun that goes and change with it. One sheet of the six AKMS builds and the scoped Mosin for Vincent to judge.

**Claude's picks, for Vincent to overrule:** how often the Draco and StG 44 turn up; what owned guns turn into; the enemy table; mounted parts do not count towards the 1 or 2; the Mosin's numbers; retired guns leave Quick raids and the range too, not only the campaign.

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

**Fix.** One at a time: the banner first, then the rest.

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

## P2 — Guns and attachments: retire the Zenitco and the RPK, fewer parts a raid, strip, take, name and color (Vincent, 1 Jan 2027; plan only)

> "AK Zenitco can now be deprecated as it is part of the AKMS upgrade tree. I would tune the amount of attachments you can find for the gun you are
> carrying to 1-2 per raid. And unrelated attachments 1-2 as well"
>
> "we will also need some kind of Strip Weapon feature, where you can take all attachments and release them to inventory. When selecting attachments, you
> should also be able to take them from other weapons, with a small mention of 'take from [other gun]'. You should be able to name guns and pre-save gun
> builds with names as well"
>
> "add an option to set color per part as well. You should also be able to color your magazine. So when done, you can separately color your stock,
> handguard, small attachments, grip, magazine and silencer"
>
> "the RPK should also be fully deprecated and its parts pulled into the AKMS family. the special RPK furniture should all become AKMS high tier upgrades, its
> sand color should become a default option for [cut off; he confirmed: every AKMS part]. Call the barrel and furniture 'Super Heavy Barrel (RPK mod)'. Call the magazine 'Super
> Heavy Ammo (RPK)'. The magazine on this build should not be transparent. the micro dot sight currently clips into the furniture"
>
> "make sure that this RPK can be rebuilt exactly (within the AKMS family, and with the fixes I asked for above) after the restructuring"

**Nothing is built; it starts when Vincent says go.** Pictures: project files, `liberation-of-yantis/zenitco/2027-01-01_zenitco-and-akms-same-view.png`.

**Updated the same day for "Fewer guns in the campaign" (P1, above),** which retires most other guns too. ZN1 and ZN7 are built together with it, and ZN2 after it. Where this plan still names a retired gun as it is today, that card decides.

**His screenshot** is the Zenitco held at the hip. The pale spots that look like holes are its bare-metal stock latch and pins. The AKMS with the railed
barrel, PT-1 stock, RK-3 grip and DTK-1 brake looks the same from there without them (18gc blackened those pieces), so the fault goes with the gun.

### ZN1 The Zenitco goes, its model stays (M)

The AKMS is built on the Zenitco's model (`18g`), so the model, its file and its credit stay. What goes is the gun as a thing of its own.

| Where | Today | Then |
| --- | --- | --- |
| Loot (`24`) and the firing range (`66`) | in the rifle pool; on the table | in neither |
| Guns players own (stash, loadout, fighters' guns) | `w_ak74m` | becomes an AKMS with those four parts, through `efcItemNorm` (20), where retired guns are already renamed. The player's own parts win over the four; what does not fit the AKMS goes loose into the stash (two Zenitco-only magazines become the AKMS 45-round magazine and 75-round drum) |
| Enemy grenadiers (`96f`), allies (`98`, `99c`), rebels at home (`98l`) | carry it | carry that same AKMS build: the same look |
| Supply convoy (`97j`, `cargo.js`) | 2 of them | 2 of that same AKMS build |
| Campaign kind `ak74m` (promotions, 8 stolen guns make a standard gun) | "AK-74M", counts 12 guns | the kind and every count in the save stay, only its name changes to "Railed AKMS". An AKMS taken with the railed barrel on counts as one; the other 11 guns go (FG1, FG4). Its default model (`standard.js`) and a saved standard `w_ak74m` become that AKMS build |

- **The one trap:** an AKMS without the railed barrel counts as the older kind (`ak74`). The swap must happen on the game's side only and never recount what a save holds, or a band
  would lose modern rifles it needs for its first promotions (Guerrilla asks for one). A Zenitco still in a raid's result when the update lands counts as modern.
- What an owner notices: 600 rounds a minute instead of 640, and a heavier gun (3.15 kg before parts, was 2.55). Damage, magazine and rounds are the same.
- Nine parts fit the Zenitco but not the AKMS, besides the two magazines (two magazines, two grips, a folding stock, three muzzle parts, a pull loop). They stay for the AK-15K; what fits no gun that is left goes by FG1's rule.

### ZN2 One or two parts for your gun, one or two for others (M)

Counted today with the built game's own tables (ten maps, 150 or 300 rolls each, every container and eight bodies):

| Gun carried | Parts that fit it, a raid | None at all | 1 or 2 | 3 or more |
| --- | --- | --- | --- | --- |
| AKMS | 3.2 | 2 % | 34 % | 64 % |
| M4A1 | 1.7 | 18 % | 58 % | 24 % |
| SKS | 1.5 | 21 % | 60 % | 19 % |
| MP5 | 1.4 | 24 % | 59 % | 17 % |
| Remington 870 | 0.7 | 50 % | 47 % | 3 % |
| Mosin | 0.6 | 54 % | 43 % | 3 % |

A raid holds 6 to 7 loose parts in all. So an AKMS finds too many, and a Mosin often none.

- **The rule:** each raid draws 1 or 2 parts that fit the main gun the player walks in with, never one already on it, and 1 or 2 that do not fit it. Half the
  raids have one, half two. Containers and bodies together hold exactly these loose parts, 2 to 4 in all. Parts mounted on a gun an enemy carried do not count (FG2). The good parts (2,000 and up, U63) stay in the draw, rarer by price.
- **How:** the tables (`24`) stop rolling loose parts for containers and Wardens. Once all containers are rolled, `efcWorldRollList` (30) adds the drawn parts,
  from the same seed, so the gun warm-up (89d) and load (89y) still see the same loot. The gun is read before that roll and kept, also after picking up another.
- **Where they lie:** weapons crates first, then crates, in different places, and at least one fitting part in a weapons crate. They lie in the raid; nobody is
  promised to find them without searching.
- **No main gun, or one that takes no parts:** the pistol or second gun counts; if nothing takes a part, only the 1 or 2 others.
- **Not counted:** a scope or suppressor in a convoy's load, and what the trader sells. The opener and the camp have no loot and stay so.
- **Watch:** seven classes need a scope, suppressor or bipod to be promoted, and a raid will hold about half the parts it does now. So the unrelated draw leans
  towards those three while the band lacks them. Measure with the campaign simulator before and after; promotions may not come later.

### ZN3 Strip weapon (S)

- **Where:** a "Strip weapon" button in the workbench, and the same line in the right-click menu of any gun with parts, worn or in the stash (`92e`, beside Workbench).
- **What:** every part comes off and goes loose into the stash. The stash adds pages by itself, so there is always room. Paint, finish and the gun's name stay.
- In the workbench it changes the draft only: the gun shows bare, and nothing moves before "Save build". From the menu it happens at once, with a short line
  ("5 parts from AKMS are in your stash"). Rounds that no longer fit go to the gun's spare rounds, as today when a bigger magazine comes off.
- At the hideout only. In a raid only sights and side parts can be swapped, as today.

### ZN4 Take a part from another gun (M)

- Each slot's list shows loose parts first, as now. Below them come parts on your other guns, each with a small grey mention: "Holographic sight, take from
  AKMS" (or the gun's own name, ZN5). If a loose one lies in the stash, that is used and the other gun is not offered for it.
- Nothing moves before "Save build". Then both guns change in one go or not at all: `efcStashModSave` (`22-efc-stash-mods.js`) already works on a copy of the
  stash and checks that the gun is unchanged; it does the same for the gun that gives.
- The line under the numbers says what the save will do: "Takes the holographic sight from AKMS".
- Counted in: guns worn, in the backpack and in the stash. Not counted: free kit guns, and what fighters hold (the island counts those apart from the stash).
- The list is a plain browser menu today, which cannot show a small grey line. It becomes our own list in the main-menu look, working with the keyboard as now.

### ZN5 Name guns, save builds by name (M)

- **A gun's name:** click the title in the workbench, or "Name" in the right-click menu; up to 24 characters, empty takes it off. It shows with the model:
  "Night owl (AKMS)", in the stash, the workbench, the loadout, "take from" and the raid's ammunition corner. It belongs to that one gun: it goes into the
  raid with it, comes home with it, and is gone when the gun is lost.
- **A build:** "Save as a build" in the workbench keeps parts, rail positions, finish and paint under a name, per gun model, up to 20 each. "Builds" lists
  them: use, rename, delete. A build is a recipe and holds no parts, so losing the gun does not lose the build.
- **Using a build:** it fills the draft from loose parts first, then from other guns with the same "take from" mention. What you don't own is named: "Missing: PT-1
  stock", and the rest still goes on. Builds work at the firing range too, where every part is at hand. Using a build never renames the gun.
- **Trap:** every loader rebuilds an item from the fields it knows and would drop a name without a word: `efcItemNorm` (20), `efcWorldItem` (30), the stash load
  (22, which drops an unknown list of builds too). All need it, and a name is player text, so it is always escaped. Old saves need nothing.

### ZN6 A color for each part (M, then L for the other guns)

- **Today:** one Paint setting colors handguard, grip and stock together, on five guns only (AKMS, SKS, RPK, Draco, SAK-21; `18gb-efc-loya-paint.js`).
  The magazine, the suppressor and the other attachments can't be colored.
- **Then six colors, each set by itself:** stock, handguard, grip, magazine, silencer (any muzzle part), and small attachments together (sight, foregrip, side
  part). Glass, lasers and lamps are never painted. The gun's own body keeps the Finish setting (factory or camouflage).
- **In the workbench:** a row of color swatches under each of those parts, and "Color everything" on top, which does what Paint does now and adds the rest.
  Small attachments share one color, shown once. Colors stay free. To choose from: factory, the five of today, and three new ones:
  **sand** (the RPK furniture's own color), olive and white. Sand is a standard color for every AKMS part (Vincent, 1 Jan), and is offered on the other guns too.
- **The color belongs to the place on the gun, not to the loose part.** Swap the magazine and the new one is the same color. A part that is stripped (ZN3) or
  taken by another gun (ZN4) goes over in its factory color, so equal parts still stack in the stash. Builds (ZN5) remember all six.
- **How:** `mods.paint` becomes one color per place; an old save's single color is read as stock, handguard and grip. Each place gets its own hidden slot in the gun's
  key, as paint has now, so the same colors show on the soldier, on the ground, in pictures and on the magazine in the hand during a reload.
- **Two steps.** First the guns above (four once the RPK is gone, ZN7), all six places. Then the other guns: added attachments and magazines are pieces of their own on most of them, but
  factory stocks, handguards and grips are often one piece with the gun and have to be cut loose per gun. Where that can't be done cleanly the row is left out.
- **Watch:** guns seen on others and on the ground keep at most seven colors (`GUN_LOOKS.max`, 06) and merge the closest; six colors plus metal and glass can pass that.
  Measure the cost of a higher limit with a full raid of men before raising it. Magazines drawn with the gun's metal on them (18p) must not color the gun.

### ZN7 The RPK goes, its furniture becomes the AKMS's best parts (L)

Both RPKs go: the plain one, and the RPK Custom that enemy machine gunners carry and his picture shows. Model file and credits stay, for the parts use them.

**The card is done when this is true (Vincent):** the gun in his picture, an RPK Custom, can be built on the workbench from an AKMS and is the same gun, but for the two
fixes below. Picture to match: project files, `liberation-of-yantis/zenitco/2027-01-01_vincent-rpk-to-rebuild.png`. The build: Super Heavy Barrel, Super Heavy Ammo,
RPK folding stock, RPK grip, RPK tube red dot, RPK slotted brake, all sand with black metal as they come. It is also there as a ready-made build (ZN5) named "RPK".

- **So the Super Heavy Barrel brings the RPK's own receiver, sights and trigger along.** The AKMS's receiver has another shape; with the barrel alone it would be close, not the same.
  The gun is still an AKMS in the stash, and taking the barrel off gives the AKMS body back. Every other AKMS part must then fit both bodies.

| Part on the AKMS | Comes from | Notes |
| --- | --- | --- |
| **Super Heavy Barrel (RPK mod)**, Barrel slot | the RPK's long barrel, receiver and sights, the long sand handguard with riser and the black gas tube cover, as one part | Shoots like the RPK: 40 damage, 570 a minute, 1.25 kg heavier than an AKMS. To earn its place at the top: a fifth more range and steadier aim. That extra is Claude's pick |
| **Super Heavy Ammo (RPK)**, Magazine slot | the 40-round waffle magazine | 40 rounds, quick to change, as now. A magazine only: it does not change the damage |
| RPK folding stock, RPK grip, RPK tube red dot, RPK slotted brake, RPK bipod | the same parts today | Separate parts, so they mix with the rest and each takes its own color |

All of them count as good parts (2,000 and up): rare, from crates and weapons crates. They come in sand and take any color (ZN6).

**Two faults in his picture, found and to be fixed here**

- **See-through magazine:** the waffle's pockets are made of smoky plastic on purpose (`clear` in `18c-efc-rpk-custom.js`, 82 % solid). They become solid, in the
  magazine's color, and the rounds drawn inside go. The "translucent" RPK magazine goes too.
- **Sight in the furniture:** the furniture is one file, cut into parts by height (`efcRpkCustom`, `18j`), and the cut runs under the riser's top. So that top plate belongs
  to the sight: the sight's foot stands in the handguard, any other sight leaves a hole in the riser, and on the receiver the sight brings the plate along. Cut it
  where the sight's foot meets the riser, and set the foot on top. Picture: project files, `liberation-of-yantis/zenitco/2027-01-01_rpk-sight-and-riser.png`.

**What happens to what exists**

- An owned RPK becomes an AKMS with the Super Heavy Barrel and Ammo; an RPK Custom one with all the parts above. The player's own parts win, as in ZN1.
- Loose RPK parts: the railed handguard and waffle magazine are the two renamed parts; the translucent magazine becomes Super Heavy Ammo; the short barrel, M-LOK handguard,
  drum and 30-round magazine become the AKMS's own. Sight, brake, bipod, grip and stock stay. Parts shared with other guns stay as they are.
- Enemy machine gunners (`96f`, `99b`) and allied ones (`98`, `99c`) carry that full AKMS build: the look stays. Rules that know a machine gun by the name "rpk" (pinning
  `40h`, tracers `67c`, allies `98`, gunners `96f`) must ask for the barrel instead, and the PKM, which copies the RPK's numbers (`18n`), gets its own.
- **The campaign:** a Machine Gunner needs one gun of kind `rpk`, and eight of them make a standard gun. The kind stays, called "Light machine gun". An AKMS taken with the Super
  Heavy Barrel on counts as one (the raid's result must say so, today it sends only the gun's id). The Bren and the Chauchat, which count today, go (FG1). The armoured column's two RPKs become two such AKMS.

### Order, files and check

ZN1 first, ZN7 right behind it (the same swap of guns in saves, loot, allies and convoys), then ZN2, so parts are drawn for the final list of guns. ZN3, ZN4, ZN6 and ZN5 come after in that order (builds come last, so that they remember the colors); they do not wait for ZN2, and
matter more once parts are scarcer. They change `19`, `20`, `22`, `22-efc-stash-mods`, `30`, `50-efc-ui-workbench`, `92e` and the handbook. ZN1 and ZN2 change `20`, `24`, `30`, `66`, `96f`, `97j`, `98`, `98l`, `99c` in `src/efc/`; `island/loya/spoils.js`,
`standard.js`, `island/shared/campaign/cargo.js`, `island/band/troops.js`. The easier first raids (`97e`) touch the same roll: their sure vest stays.

1. All old saves in `tools/dev/loya/fixtures/` load with as many guns as before, no Zenitco, the same kinds and counts; a second load changes nothing.
2. `w_ak74m` cannot be rolled, issued, bought or lie on a table, and every class can still be reached (`test-loya-class-reach`).
3. `part-odds.mjs` for the AKMS, AK-15K, Mosin, MP5, Remington 870 and PKM on all sixteen maps: always 1 or 2 that fit and 1 or 2 that do not. Same seed, same loot.
4. About 29 tests name the gun and change with it. `test-loya-gun-combos` runs for the AKMS build, and allies and grenadiers are looked at close up and far away.
5. ZN3 to ZN5: after any strip, take or build, the number of each part owned is the same as before, also after a reload of the page. Cancel changes nothing. A named gun
   keeps its name through a raid and home. Extend `test-weaponmods.mjs` and `test-loya-inventory.mjs`; the workbench at all five screen sizes, by mouse and by keyboard.
6. ZN6: each place in a different color, seen close up, on an ally, on the ground, in the stash picture and during a reload; only that place changes. Old painted guns
   look as before. `test-loya-gun-combos`, `test-loya-gun-places` and `test-loya-crowd-cost` stay green.
7. ZN7: no `w_rpk` or `w_rpkc` can be rolled, issued or found, old saves keep as many guns, and a Machine Gunner can still be promoted from raids alone. The new parts with every
   other AKMS part (`test-loya-ak-combos`), the irons and every sight on the long barrel (`sight-check`), shots from its end (`test-loya-muzzle-end`). Magazine solid from all sides;
   each sight on the riser photographed up close: no overlap, no gap, no hole.
8. **The rebuild test:** the old RPK Custom is photographed before it goes, from six sides, in the hand, on a soldier and on the ground. The AKMS build is laid over those pictures:
   the only differences may be the magazine's pockets and the sight's foot. Damage, rate of fire, rounds and weight are compared too. Vincent gets the pair to judge.

**Claude's picks, for Vincent to overrule:** owners get the built-up AKMS, not a plain one; convoys bring that build too; enemies and allies keep the look as an AKMS; bodies count
towards the 1 or 2; the gun carried in decides, not one picked up; stripping keeps paint and name;
builds are shared by all campaigns, like the stash; a build with missing parts still fits the rest;
a color stays with the gun, not the part; the three new colors;
the RPK's barrel and handguard are one part while stock and grip stay separate; the Super Heavy Barrel's extra range and steadiness.

## P2 — The Black Market Dealer (Vincent, 1 Jan 2027; plan only)

> "the random loot should be sellable at a black market dealer (randomly spawns somewhere on island at certain intervals) that can also sell parts to the player and special guns"

**Nothing is built; it starts when Vincent says go.** His picture is the Boiler pressure gauge in the stash: one of the 13 valuables (tobacco, wrench roll, ship's chronometer...) that fill the
stash today and can't be sold there.

**In play.** Every few days the dealer turns up somewhere in the country and is marked on the map. March there, press Trade, sell your valuables for money, and buy gun parts or a gun that lies
in no raid. Then the dealer is gone, and comes back somewhere else with other things.

**What is there already, and is used**

| From | What |
| --- | --- |
| Claudov | the stash, its valuables with their prices, its pictures and drag and drop; every gun and part has a price too. Claudov itself never had a trader |
| Partisan | selling for money and buying (`sellGoods`, `buy`, `convoy/loot.js`), its word for money ("scrip"), weekly stock drawn from the campaign's seed (`village.js`), figures with a name plate on the map (`parties.js`) |
| LoYa | the way from the map to the stash and back (`openLoadout`) |

New is only the dealer: when and where they stand, and what they sell.

| Card | What | Size |
| --- | --- | --- |
| BM1 The dealer on the map | A figure with a name plate, "Black market", on open ground beside a road, never at a town, a post or your camp. First on day 3, stays 3 days, then away for 2, then another spot. A short message says it: "The black market dealer is near Myrtia. Gone in 3 days." The day before, the field log's rumour hints at it. Near them, the panel has one button: **Trade** | M |
| BM2 Sell | Trade opens the stash screen with the dealer on one side. Each valuable shows what they pay; click or drag to sell, and "Sell all valuables" with the sum. Money shows at the top of the stash | M |
| BM3 Buy | Six parts and two special guns a visit, one of each. Three or more parts fit the long rifle you carry at your first look; one of the six is a good part (2,000 and up). Each shows its price, and a gun can be looked at in 3D before you pay. Sold is sold: no new stock until the next visit | M |

**Why 3 days.** Measured on the island's own paths: a march between two places takes 28 hours in the middle case and 51 at most. A shorter stay would often be out of reach.
An average war lasts 15 to 25 days in simulation, so about 3 to 5 visits; a novice's is longer and sees more.

**Special guns** (changed 1 Jan by "Fewer guns in the campaign", P1): the M4A1, SAK-21 and SPAS-12, which leave raids and can then be had nowhere else, and the Barrett M82, rare in raids.
The seven guns of the range's special table are gone for good and are never sold. (This plan first said they lie in no raid; that holds for containers only, some enemies carry them today.) The PKM is not sold either: it stays a gun you take from the Occupier.

**Prices, a first guess**

| | |
| --- | --- |
| The dealer pays | the item's own price: gauge 1,300, tobacco 450, chronometer 11,000, sealed dispatch 16,000 |
| A part costs | three times its price: most about 4,500, the best drum 19,000 |
| A special gun costs | twelve times: 44,000 (SPAS-12) to 59,000, the M82 94,000 |

Measured with the built game's own tables (five maps, 200 rolls each, every container and six bodies): a raid holds 36,000 to 56,000 in valuables, 22 to 33 things. Nobody finds them all. **Assumed, not measured:** a player brings
home a third, about 15,000. At about one raid a day that is some 75,000 between two visits: one special gun, or a handful of parts. Before the prices are fixed, measure what the stand-in player really carries out.

**Rules**

1. **The dealer buys valuables only, not guns, parts or armour.** Every body drops a gun worth 3,000 to 5,000, so a few rifles would be worth more than all the valuables of a raid, and nobody would pick up a gauge again.
2. **What you buy is yours, not the band's.** It goes into the stash and counts for no promotion and no standard gun: those ask for stolen guns. Otherwise money would replace raiding.
3. **Money is only for the dealer.** Villages go on trading thing for thing.
4. The dealer takes no side and can't be attacked or robbed. Hunters can still catch you on the way.

**Two traps in today's code**

- **Each valuable exists twice.** What you carry out goes into the stash (`raid:commit`), and a copy goes on the campaign's list of things to trade with villages (`spoils.js`, `c.goods`). With a dealer the same gauge could be sold
  twice. So valuables get one home, the stash, and villages no longer take them, only equipment. That costs little: a gauge is worth 1 to a village, a rifle 30, a meal 6. The list in old saves is no longer used, for its things lie in the stash.
  The wrench roll and the radio valves also count as the band's tools and radio; the band keeps those, as it does for a gun.
- **Where the money is kept.** The stash is shared by all campaigns and is not part of a saved campaign. Money in the campaign's save would make "Go back" a cheat: buy a gun, go back, have the gun and the money. So money and
  what was bought at this visit are kept inside the stash (`efc_stash_v1`), and every sale is one write, all or nothing, as `efcStashModSave` does it. `efcStashLoad` (22) drops fields it does not know and must learn these. The `scrip` in old campaign saves is not used.

**How.** Spot, time and stock all follow from the campaign's seed and the day, so the island saves nothing new and a reload never changes them; the three fitting parts are fixed at the first look, so swapping guns brings no new ones.
Trade sends the visit along in `loya-op`, as the loadout does, and Back returns to the map.

**Fits with the other plans**

- *Guns and attachments* (above): raids go down to 1 or 2 parts for your gun, and the dealer is the sure, paid way to the part you miss. Dealer parts do not count towards those numbers. Retired guns and parts (ZN1, ZN7, FG1) are never sold.
  Best built after ZN2, so that prices are set on the new numbers.
- *Campaign menu* (above): nothing is added to the left panel; the dealer is a label on the map and a button when you are there. The red bar stays for counterattacks only. Trade uses MN1's one-step way into the stash, so MN1 goes first.
- *Save to a file* (P1): the money travels with the stash.

**Files:** new `island/loya/dealer.js` (when, where, stock number), new `src/efc/92f-efc-loya-dealer.js` (or the next free number); `island/map/parties.js`, `campaign-ui.js`, `village-services.js`, `island/shared/campaign/village.js`, `island/loya/rumours.js`, `bridge.js`;
`src/efc/22-efc-stash.js`, `50-efc-ui-hideout.js`, `92e`, the handbook (its "There is no money" goes), BRIDGE.md, `CONTROLS.md`, `LANES.md`.
**Check:** 200 seeds: always a spot that can be walked to, never at a town, post or camp, and the same after a reload. Sell and buy: money and things add up after every step, with full storage, a second open tab and "Go back"; nothing can be sold twice
or for more than it cost. A bought gun taken into a raid and home again counts for no promotion. Old saves load with all their things. The stash at all five screen sizes, by mouse and by keyboard. Village trade in the campaign simulator (`TRADE=all`) before and after.
Order: BM1, BM2, BM3; BM1 is not released alone.

**Claude's picks, for Vincent to overrule:** marked on the map rather than searched for; day 3, 3 days there, 2 away; the special guns; all prices; money called "scrip", shared by all campaigns like the stash; valuables only; villages stop taking valuables.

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
*The new camp* (P5) gets NL4.

**Files:** new `src/efc/90f-efc-loya-onepage.js`; `90-efc-loya-bridge.js`, `90e-efc-loya-return.js`, `91` (summary), `98i-efc-loya-home.js`, `66-efc-range.js`, `src/09h-update.js`; `island/loya/leave.js`, `bridge.js`, `music.js`, `walk-camp.js`,
`island/map/map-runtime.js`, `campaign-ui.js`, `island/shared/topbar.js`; BRIDGE.md (Navigation).
**Check:** new `tools/dev/loya/test-one-page.mjs`: menu, map, stash, change a gun, map, ten times over: no loading screen is ever painted, each switch is under 100 ms, the hidden page draws nothing, one song plays, and a changed look shows on the map.
The same on a beta build, with F5 and Back on each screen, and with a new build published while the map is open. `test-op-return`, `test-full-loop`, `test-pages-handoff`, `test-walk-camp`, `test-music` and `test-updates` again. `evening.mjs` with the map opened between
raids: memory must level off. On Rocinante, with Vincent's go: the switch, the memory, and a raid's frame rate before and after.

## On hold: Yantis under Vincent's own name (Vincent, 17 Dec; stealth mode since 1 Jan 2027)

> **1 Jan 2027, Vincent:** "I would like all that taken out for now as we make it a stealth mode project". The open source release is off
> for now: LoYa's own code is all rights reserved, and the pages, link previews, app manifest and Credits no longer offer the code. The
> credit line and the credits for other people's work stay. Where the rows below say MIT or open source for our own code, that no longer holds.

The 17 Dec plan was to release Yantis under Vincent's own name, open source. **22 Dec 09:05 UTC:
Vincent reversed the 17 Dec no-alias rule:** Credits say "Made by Vincent 'Kaiser Cat' De Nil.", the range developer becomes Kaiser
Cat and Neuralfox references flip to Kaiser Cat (that rename is the Neuralfox thread's). **Vincent, 22 Dec: yes to N2 and N3**, so his
17 Dec "do not execute yet" no longer applies to them. `main` still waits for his word. Full plan, inventory and open questions: [RELEASE-OWN-NAME.md](RELEASE-OWN-NAME.md).

| # | Item | Lane |
| --- | --- | --- |
| N1 | **On `beta` 22 Dec:** Credits open with "Made by Vincent 'Kaiser Cat' De Nil. Built with Claude Code." (Vincent 22 Dec; was "A Vincent De Nil game." earlier that day), source link to this repo, test `tools/dev/loya/test-credit-line.mjs`. Live on his go. The old publisher line stays in public Git history. | core |
| N2 | **On `beta` 22 Dec:** licence table in [LICENCES.md](LICENCES.md) (every gun model CC BY 4.0 from its source; G3 page gone, file says CC BY; Mixamo stays sealed), one ledger `assets/models-credits.json` writes NOTICE's gun section and the Credits screen's Gun models card; README and LICENSE say what is MIT. Partisan code (`island/`, `showcase/`) now MIT too (Vincent 22 Dec). **Open for Vincent:** Q-A (G3 page), Q-E (Mixamo) in LICENCES.md. Q-D answered 24 Dec: the StG 44 2044 rebuilds are Vincent's own. Was: **Open source check:** licence table from each source page (nine Q2 raid rifles with no licence stated, two Astra STG 44 variants with no source, RPK Custom missing from NOTICE, Partisan attachment sources, Mixamo animations and FP pack). Nothing marked cleared on a guess; unclear items to `outbound/rights-review/` and to Vincent. Then README, LICENSE and NOTICE rewritten for LoYa: what is MIT, what is third-party under its own terms. One ledger `assets/models-credits.json`. | core (docs) |
| N3 | **On `beta` 22 Dec:** two credit plaques, over the main table (facing the spawn) and the new-guns cabinet, built from the same ledger for exactly the guns on each table; the projected range rules moved 3.5 m downrange to make room; test `tools/dev/loya/test-models-credits.mjs`. Was: **Firing range gun credits sign:** small floating sign over the table, model name, author, licence where known, fed from the same ledger as the Credits screen, readable from the spawn, out of the line of fire, existing range sign style. With or after card 2E (same files). | workbench (`66-efc-range*.js`) |

## Where the work stands (22 Dec, checked against `beta` 5ae0994)

Everything that was marked "done on unstable" reached `beta` on 20 Dec (4e5dea4), so rows now say "on beta". Rows further down keep the
full story of each card; this is the short view. Vincent, 21 Dec: burndown mode, `beta` is the working branch.

| State | Cards |
| --- | --- |
| **In progress (22 Dec, evening)** | None of these cards. Running work is in [GREATEST.md](GREATEST.md), "The queue" (**Update 31 Dec:** that queue is done; active Claude cards U61–U63 and open U-cards are in [CLAUDE-ROADMAP.md](CLAUDE-ROADMAP.md), Gemini batch 3 finishes at G65) |
| **Ready, nothing needed from Vincent** | None of the S/N cards (**Update 31 Dec:** F30–F32 are logged as U61–U63, plus open U-cards and playtest leftovers; see [qa/2026-12-open-list.md](qa/2026-12-open-list.md)) |
| **Waits for Vincent's answer** | See "Questions for Vincent" below |
| **Waits for his look** | S27 barrel types and paint · S83 self-made sounds (listen) · S65 modern STG44 · V3 iron sights · V4 bodycam feel · S24 Mosin · S63 new militia and wardrobe (island map figure done in W62 `7bd95be`) · S64 workbench camera · night raids · counter-attacks · **Added 23–30 Dec:** F11 Draco, F23 SAK-21, F24 PKM and SPAS-12, F25 all 45 guns moddable, F26 Mosin knockdown, F27–F29 M16/AK/lofted mags, S62 third pass gloves (`95e7e8cf`), U10–U15, U23–U24, U30–U34, P1 pathfinding (`4956b86c`) |
| **Landed 21-22 Dec** | S84 Khamsin as Yantov's Outskirts · S78 beta site check · S79 lighter build · S81 song with a voice missing · S74 no lost raid results (b386c1f) · S73 loading lines and "taken back" summary · S76 Harbour signs (dd74b1b) · N1 credits line (eeb53ee) · S69 slow-mo bar (c6c6164) · S13, S24 to S26, S48, S50 part 3, S61, S62 first pass, S64, V1 to V4, P0-2b · S56: six districts, one city, district picker, slice mode, districts on the island map · YANTIS.md hooks 3, 5, 9 with their names · night raids · counter-attacks · every Gemini card · full suite green on 5ae0994. Commits: [STATUS.md](STATUS.md) |
| **Low, or ideas only** | S57b Imperial re-recordings (ElevenLabs credits) · S12 log only · S33 to S37 presentation ideas, no code until he asks |

### Questions for Vincent (22 Dec)

**Assumed on 22 Dec** ("assume an answer", easy to change later): one won raid frees Yantov; Yantov Harbour and Yantov Quarry keep their
names; so do the island places, homes and volunteers; the player's rebel stays "Lead rebel"; the credits say "A Vincent De Nil game".

**Answered by Vincent, 22 Dec 07:57 UTC:** yes to S77 ("dedicate a lot of resources to stutter"), S78, S79, N2, N3, S81 and S82 ("Green
Yantis seahorse flags everywhere"). Steady hands is a third less recoil (S80). F7 is on Claudov, "the shipping container you start in".
The final title is **Liberation of Yantis**. No sound libraries are bought for now: self-made synths and some ElevenLabs work (S83, built 22 Dec).
Khamsin becomes an outskirt of Yantov (S84, done).

| Card | Question | Recommended or used today |
| --- | --- | --- |
| S19 | His recorded pain sounds and spot gasps | Waits for his takes |
| Bench | Run `#bench` on his PC once: nobody has a real frame rate yet | |
| Release | When does `beta` go to `main`? | On his word |

## Top priority — Viewmodel fixes after the AK angle change (Vincent, 14 Dec; A/B round run, nothing merged)

**Status 21 Dec:** V1 and V2 are built with S62 (`EFC_HOLD` in `76i-efc-loya-handling.js`); S62 has a second pass running on the grips (**Update 30 Dec:** third pass glove hands landed in `95e7e8cf`, with U11 `3a482780` and U12 `a57d72fc`). Neither A/B
branch was merged ([ab/v1v2.md](ab/v1v2.md)). Every gun but the AKs rests as before 10 Dec; the AKs (AK-47, AKMS, AK-74M, AK-15K, RPK)
keep the 10 Dec angles at rest and while shooting, and blend to the older, lower pose for reload, inspection and magazine check.

The 10 Dec FPS pose change made for the AK (Gemini: 30e048a, 912342e, 8723588) patched every gun, not only the AK, and broke the
viewmodel on the others. It changed the engine-wide tables: the hip pose per class `VM_HIP` (rifle, smg, sniper, shotgun; pistol
untouched) and `fovHip` 58 -> 52 in `src/06-weapons.js`, and the arm IK targets and elbow poles (`L`, `LA`, `poleL`, `poleLA`) in
`src/06c-models.js`, plus the AK support-hand frame `Lcc` and `hand` in `src/efc/18-efc-partisan-rifles.js`.

| # | Item | Lane |
| --- | --- | --- |
| V1 | **Every non-AK gun gets its viewmodel back as it was before the change** (values at 30e048a^): hip pose, hip FOV and arm targets restored for them. Keep the new values as an AK-only override (by model template `ak47`: AKMS, AK-74M, AK-15K, RPK) instead of the shared class tables | workbench + core (`06-weapons.js`, `06c-models.js`) |
| V2 | **AK-class guns keep the new angles for idle and shooting** (Vincent: they look good there), but **mag check, reload and inspect** go back to roughly how they looked before the change: today they block too much of the screen | workbench |

Post-mortem of the 10 Dec change and the Gemini vs Opus A/B protocol (V1 + V2 is the first candidate round): [AB-TESTS.md](AB-TESTS.md).

## New cards, 22 Dec (Vincent's messages, and work left over from the night)

Sheepdog has no card newer than 21 Dec 20:09 UTC. S65 to S72 come from Vincent's messages on 22 Dec, most with their own thread. S73 to
S84 collect what the overnight threads and the code base review left open, so nothing sits only in a thread.

| # | Card | Lane | Size |
| --- | --- | --- | --- |
| S65 | **Modern STG44, rebuilt (done 22 Dec on beta, waits for Vincent's look).** New low-poly model from Vincent's concept sheets (`tools/dev/loya/build-stg44.py` makes `assets/guns/stg44.glb`; `18k-efc-loya-stg44.js` puts it in the game) with a bolt, trigger, selector, magazine catch and chambered round that move; its own tactical reload, empty reload and inspection (`76k`). The black sheet is the factory gun; the green sheet's stock, grip, magazine and olive colour are workbench parts, so the StG 44 is the sixth moddable gun. Tests `test-stg44.mjs`, `test-loya-guns.mjs` | workbench | L |
| S66 | **On beta 22 Dec, waits for Vincent's look. LoYa's own maps at Riposte quality.** A shared country kit (hills, furnished houses you can enter, trees, set dressing), a raid map of its own for the roadblock, then Lykos pass and Kastri rebuilt (`94`, `94a` to `94d`, `94f`). Check: `tools/dev/efc/loya-house-reach.mjs <map>` (enemies reach every floor past the crates) | raid (maps) | L |
| S67 | **Mountain woodland outpost, new map: Elatos ridge (on beta 22 Dec, waits for Vincent's look)** | raid (maps) | L |
| S68 | **River checkpoint, new map (on beta 22 Dec, bd6c51a, waits for Vincent's look; layout approved by him that day).** Three ways over the river, a tunnel into the customs hall, eight buildings to enter, room for S70's allies and larger enemy groups. Name is a placeholder (`94e`) | raid (maps) | L |
| S69 | **Slow motion as a bar (on beta 22 Dec, c6c6164).** It drains while used, refills by itself and can be used in bursts. Replaces the fixed time and cooldown of F2, so the perk ranks and the recharge ring (S15) change with it (`78-efc-slowmo.js`) | raid | M |
| S70 | **Allied militia in raids (built 22 Dec, waits for Vincent to play it).** 1 to 4 deployed fighters go in with you, one more with each Occupation response tier; they follow, hold their fire until the fight starts, fight from cover, pick you up when you go down and take five orders from a radial menu on hold F; 2, 3, 5 or 6 more Wardens and bigger reinforcements to match; Partisan's banter as captions. Not done: recorded voices (`98-efc-loya-allies.js`, `98b`, `98c`, `island/loya/allies.js`) | raid + campaign | L |
| S71 | **Convoy ambush, full mission (on beta 22 Dec).** Since the night of 22 Dec convoys use two roads in turn: Lykos pass and the forest road, Partisan's level as a map (`94g-efc-loya-forest-road.js`; the name is provisional, not yet played by a person). Vincent, 22 Dec: "an APC and an MRAP vehicle with a very dangerous 30mm turret that you can take out with an RPG". The convoy drives in on the Lykos pass map; S66 owns the terrain, this card owns vehicles, RPG and script: take an RPG from a crate, the column drives in, the charges or the first rocket stop it, the crews get out. MRAP with a 30 mm turret (360 health: two front hits, or one front and one side), APC with a machine gun; rifles do nothing to them (`97-efc-loya-vehicles.js`, `97b-efc-loya-rpg.js`, `97c-efc-loya-ambush.js`). Variant of the APC (22 Dec): Vincent's half-track with its own turret and camouflage and a 30 mm cannon, in about half the ambushes (`97h-efc-loya-halftrack.js`) | raid | L |
| S72 | **"This is Yantis" intro mission (on beta 22 Dec),** built from the convoy ambush: nine steps from waking up to the title, played on the first Campaign press and from the main menu (`97d-efc-loya-intro.js`). The song is Yantis anthem A and the friend whispers (ElevenLabs), both Vincent's answers of 22 Dec. Takes up the idea of S32 | raid + campaign | M |
| S73 | **Loading lines and summary in a Yantis voice (on beta 22 Dec).** Every place has its own line: Claudov and Khamsin use the approved ones from YANTIS.md section 6, the other nine are new and wait for Vincent's look. Simoun's tag is "Pine coast" everywhere. The summary says what was taken back for the band ("3 rifles and 1 pack taken back for the band."), without the kit the rebel went in with. A new map shows its description until it gets a line in `EFC_LOYA_PLACES` | core (`90b`, `91b`, `50-efc-ui-summary.js`) | S |
| S74 | **No lost raid results (on beta 22 Dec, b386c1f).** Quick raids now travel with a waiting campaign result, and the island removes a result only once the campaign is saved; a repeated result is not counted twice. Was: two small holes from the code review: a Quick raid's XP is dropped when a campaign result still waits for the island (`90-efc-loya-bridge.js`), and the island removes a result before it has saved the campaign (`island/loya/bridge.js`). Old saves must still load | core + campaign | S |
| S75 | **Done 22 Dec: the PP-19-01 is in LoYa** (Vincent). Sights corrected (`18f`), AK-style reload with a moving charging handle (`76i`), credit in NOTICE.md, on the Credits screen and on the range sign. Its file is sealed with LoYa's own `EFC_FPPACK_KEY`, not Claudov's; `main` keeps the old copy, so the live build has no PP-19-01 until beta is promoted | workbench | XS |
| S76 | **Landed 22 Dec (dd74b1b). Harbour price slate, posters and tide table** fit their boards, checked by `test-yantov-harbour.mjs` | raid (maps) | XS |
| S77 | **Steps 1 to 4 done 22 Dec on beta (report `PERF-S50.md`), waits for Vincent's check on his PC. Loading stutter plan,** the rest of S50: [plan](https://claude.ai/artifact/4AXKp8iuDmYwy8oTnztHbk). Steps 1 to 4: sounds, soldiers, item pictures and shaders prepared on the loading screen. Vincent, 22 Dec: "dedicate a lot of resources to stutter" | core | M |
| S78 | **Landed 22 Dec. Check of the beta site after every push:** `beta-check.yml` waits for the deploy, then `tools/dev/loya/check-live.mjs` plays the menus, a Quick raid, the island and an operation on the real site. Its first try found that the game never saw a new version (wrong address), fixed: an open page now updates itself at the main menu | core | S |
| S79 | **Landed 22 Dec. Lighter build:** the unused files are out of `dist/` ([report](qa/2026-12-21-unused-files.md)), the game script is its own file (`dist/game/`), and the browser keeps every file whose name carries a hash (`assets/pwa/sw.js`), so an update sends only what changed | core | M |
| S80 | **Perks do what their texts say (on beta 22 Dec).** Steady hands: a third less recoil (Vincent), sway 15 % less. Core's starting numbers, easy to change: Pack mule 10 more backpack squares (`EFC_CARRY.mule`, `25-efc-grid.js`), 55 at level 1 and 80 at level 10; Tough 120 health instead of 100 and 45 s of bleed-out instead of 30 (`EFC_LOYA_PERKS`, `91-efc-loya-raid.js`), in place of 10 % less damage. Slow-mo already matched | campaign + raid | XS |
| S81 | **On `beta` 22 Dec. The song with a voice missing** (YANTIS.md hook 14, `46b-efc-loya-missing-voice.js`, `test-loya-missing-voice.mjs`): after a death in a raid, the menu radio, the range radio and the song that comes home to the island play the anthem and the lament without their singer, until three more raids are over. Waits for Vincent's ear | campaign + raid | M |
| S87 | **On `beta` 22 Dec. Always a song between raids** (Vincent, 22 Dec: "always something playing", "sad songs when you died, happy songs when you succeeded"). The main menu opens on anthem A at every visit, with its singer. After a raid the summary plays the lament (killed, missing, somebody died for good, the place fell) or anthem B or C (out alive), then two more of that mood on the menu radio or the island, then the usual mix. The camp has its guitar player, or a radio on the stump when nobody is fit to play. The island always has a song, with a Music on / off switch beside Ambience. List and moods: `island/loya/songs.js`. Sad and happy were sorted by musical key, not by ear: waits for Vincent's ear | core (audio) + campaign | M |
| S82 | **On beta 22 Dec (7430759). Liberation you can see** (YANTIS.md hook 15): visible changes on the island map once a place is free. Vincent, 22 Dec: "Green Yantis seahorse flags everywhere" | campaign | M |
| S83 | **Built 22 Dec** (`97-efc-loya-sounds.js`, pack `loya_field`, made by `tools/sfx/loya_field.py`; test `test-loya-field-sounds.mjs`). **Self-made sounds instead of bought libraries:** the player's silenced AK, bullets into cars and sandbags, grenades under a roof and at middle distance, burning Molotov, smoke grenade, armour plates on Wardens close by and on the player, cloth on a change of stance, distant fighting (Settings, Audio, "Distant fighting"), and the open-air echo of the quarry and the harbours. 28 ElevenLabs takes, the rest our own. Levels set by measurement: Vincent's ear is still needed. S19's pain sounds still start from Vincent's voice | raid (audio) | M |
| S84 | **On beta 22 Dec. Khamsin as an outskirt of Yantov:** the hill village north of the citadel (`84i`, raid data `84i2`), the city's seventh district, on the island map too; Fort Orion's side now fights on Claudov, Vrisi and Myrtia on Simoun. The name "Yantov Outskirts" is assumed: edit `name` in `84i` | raid (maps) | M |
| S85 | **Done, on beta 22 Dec (Vincent: "good enough for now, it ships"). Occupiers after his own concept art** ("I want the Occupiers to look like this"; after the pilot: "make sure they all have distinct Stahlmhelm variations and helmet attachments"): all ten outfits have a sculpted body and their own Stahlmhelm (list at the top of `93i-efc-loya-occupiers.js`); the Line Grenadier wears soft Kevlar and a cloth scarf (Vincent: "no armor plates, too scifi"), the Night Jumper a helmet with rails, the Shield Warden his older body with only the new head (Vincent). The Marksman's blue cloak became a pea-dot shelter half (22 Dec evening, Claude's pick, waits for Vincent's look; `EFC_MK_CLOAK = 'storm'` in 82c brings the older one back). Names of those two provisional. `loya-occupiers.glb` baked by `build-occupiers.py`; pictures `loya-occupier-shots.mjs`. Later: the island's occupier figure (**Done 22 Dec:** W62 `7bd95be`) | operator | L |
| S86 | **Town defence (built 22 Dec, waits for Vincent to play it).** Vincent, 22 Dec: "Counter-attacks become a hold-the-town fight with your allies, instead of a normal extraction raid." You start in the square of the freed place under green flags with a minute to get ready; the column the island sent comes man for man in three waves, from one side, then two, then a road with an MRAP (small columns: an APC). An empty square falls to them. Held: loot, and home from the square. Fallen: the ways out open, but the place is theirs. Put together from Partisan's cave defence, the engine's Domination point, the Wardens and the ambush's vehicles (`98d-efc-loya-defence.js`, `test-loya-defence.mjs`). Not confirmed by Vincent: waves at 1:00, 2:35 and 4:20, held at 6:20; each place is defended on the map where it was freed, in a square picked by hand for every map (W46), with a vehicle on every map but Old Town and Central Station (W58). Open: militia of the town beside you (**Done 22 Dec:** W79 `f62c0ebc`), prepared sandbags and mines (W9, W10; **Done 22 Dec:** W70 `f1980b3`). |
| S88 | **No more scavengers; the Runner (built 22 Dec, waits for Vincent to play it).** Vincent, 22 Dec: "the scavenger enemy type should be deprecated and turned into a regular Imperial enemy, with maybe some interesting behaviour at your choosing". Claudov's two scavengers are ordinary Wardens now, so Claudov fields seven soldiers instead of five and two pistols, and one of them gets the shield. In every raid with five or more men one of the garrison is a Runner (two from ten): when his post is in a fight he runs to the next quiet post, and its men come to where he last saw you. Stop him on the way and nobody comes (`43-efc-loya-runner.js`, `test-loya-runner.mjs`). Since the evening of 22 Dec he has a sculpted look of his own (93i): pale hooded smock without a vest, white band and goggles on the helmet, olive bag with a white stripe; `EFC_LOYA_RUNNER = 'commando'` brings back the first one, the Commando's body in field brown. Not in the first raid, defences, prepared ambushes or the convoy. Not confirmed by Vincent: the behaviour, the numbers, the name, the look. |

## New cards, 17-21 Dec (Sheepdog and Vincent's messages, ingested 21 Dec 22:11 UTC)

Sheepdog cards after 16 Dec 11:45 UTC, up to 21 Dec 20:09 UTC: **one is about LoYa** (S61). The others are episode, character and
creativity notes for another project. S62 and S63 come from Vincent's messages in the project.

| # | Card | Lane | Size |
| --- | --- | --- | --- |
| S61 | **Kill skull, second pass (Sheepdog, 17 Dec; done on beta 21 Dec, `75b-efc-loya-kill-skull.js`, test `test-loya-kill-skull.mjs`; the red kill X opens up around the skull).** Changes S18: the skull gets a slash animation, as if split in two; sits directly over the crosshair (today just above it); retro pixel style instead of the smooth shape; about 20 % smaller. Read as centred on the crosshair, so check that it stays readable with the red kill X (`75-efc-hitmarker.js`). Reduced motion: no slash, fade only. `75b-efc-loya-kill-skull.js`; Gemini's unmerged `neon/t1-kill-skull-test` tests the old look | raid | S |
| S62 | **FPS hands and gun animations, full rework (Vincent, 21 Dec; first pass on beta; **third pass done 30 Dec** in `95e7e8cf`, U11 `3a482780`, U12 `a57d72fc`, waits for Vincent's look).** Vincent, 22 Dec: "I am still seeing weird grips and thumbs sticking out on many guns and animations". The second pass goes through every gun and every animation; the STG44 belongs to S65. First pass: Sculpted low-poly glove, gauntlet and sleeve (`76g`, `76h`), one line per gun for how it is worked (`EFC_GUNWORK` in `76i`), reloads built from it with charging handles, bolts and the revolver's drum that really move (`76j`). Test `test-loya-hands.mjs`. Settles V1 and V2. **Third pass, 30 Dec:** flat-shaded low-poly glove drawn in code (`76g-efc-loya-glove.js`) after Vincent's Ravenfield reference of 7 Dec, fitted to all 45 guns; the gun comes up during a magazine change (`EFC_PRESENT` in `76j`). Look at it with `tools/dev/loya/hands-sheet.mjs`. The Ravenfield mods were a visual reference only | workbench + core | L |
| S63 | **Militia redesign: island partisan (Vincent, 21 Dec; built on beta eedca31, waits for his review).** Option 4 of six (`93g-efc-loya-partisan.js`, `loya-partisan.glb`). Wardrobe added 22 Dec at his yes (`93h-efc-loya-wardrobe.js`, `loya-wardrobe.glb`): every hat and scarf fitted, 3 new jacket cuts, 2 rigs, 3 packs, a chest rig slot. Netted recon hood from the key art added 22 Dec (hat slot, `wardrobe_hood.py`), waits for his look. Left after his review: the island map figure (`rebel-militia.glb`) still shows the old body (**Done 22 Dec:** W62 `7bd95be` baked the new bodies into `island/assets/models/rebel-militia.glb` and `occupier.glb`) | operator | L |
| S64 | **Workbench camera and part sliders (Vincent, 21 Dec; done on beta, waits for his look).** Partisan's snap-to-part camera on the 3D bench (`50c-efc-loya-bench-cam.js`) and its -10 / +10 mm rail slider for the optic, underbarrel and side part (`18h-efc-loya-rails.js`; positions saved on the weapon as `mods.pos`, shown in hand and in the world). A new moddable gun joins with its own line in `EFC_RAILS`. Tests `test-loya-bench3d.mjs`, `test-loya-rails.mjs` | workbench | M |

## Mid priority — S56 The Escape From Yantov update (Vincent, 12 Dec; built on beta)

**Status 21 Dec:** all six districts are raidable on `beta`, with the shared skyline and palette: Yantov Harbour (Kervénec), Old Town
(Meltem), Suburbs (French Dream), Central Station (Val-Blanc), Classical Centre (Hortus) and Quarry (Tephra). Each has its loading
screen, menu picture and gunship wreck, and the slice mode lists them. **Names final (Vincent, 21 Dec):** Yantov Old Town, Yantov
Suburbs, Yantov Central Station, Yantov Classical Centre. **Names assumed (22 Dec, Vincent told us to
assume an answer):** Yantov Harbour and Yantov Quarry; to change one, edit `name` in `84b` or `84h`. Also done: the slice mode (187776c, e16d6ac), the district picker (3D, 3f51579), the one-city check (3E, 3d04eae, 7afc580) and
the districts on the island map (ffd5aaf). Simoun is done as a coast (F6); Khamsin is Yantov's Outskirts (Vincent, 22 Dec; S84).

**Goal:** bring back the old Riposte maps and redesign every one of them as a district or outskirt of **Yantov**, the capital of
Yantis: a Mediterranean capital that mixes classical stone (colonnades, domes, arcades, terracotta roofs), post-war modern concrete
blocks and a high-rise glass business district on the skyline. Each map should read as one piece of the same city, so the skyline
and landmarks (a domed cathedral or parliament, the harbour, the high-rise cluster) stay consistent from map to map. Size **L**
(one sub-card per map). Lanes: raid (maps) + core (menu, map list, loading screens).

**What exists (`src/02-map.js`, `MAPS`).** Riposte shipped ten maps; Vincent retired seven on 6 Dec. Their code and assets are
still in the repo (Stratus stays retired; the other six are candidates). They are only hidden (`dep: true`; `?cartesRetirees=1` or `window.EFC_DEPRECATED_MAPS = true` brings them back
in development):

| Map (id) | Riposte theme today | Files | Yantov idea (proposal, Vincent decides) |
| --- | --- | --- | --- |
| Kervénec (`embruns`) | Breton fishing port, fish market | `02u-embruns.js`, `02l-port.js`, `02m-water.js` | **Yantov harbour**: port, fish market, waterfront |
| Meltem (`meltem`) | Cycladic white village by the sea | `02yb`-`02yf` | **Old town**: whitewashed stepped lanes below the citadel |
| Hortus (`floreal`) | Botanical garden, big glasshouse, Paris-style boulevard ring outside | `02v-floreal.js`, `02q`-`02r`, `02w`, `02y-paris.js` | **Classical centre**: the city's botanical garden; the mansard ring becomes Mediterranean stone with the dome and towers behind |
| French Dream (`lotissement`) | Suburban housing estate | `02ym`-`02yn` | **Suburbs**: villas and modern blocks on the edge of the city |
| Val-Blanc (`givre`) | Snowy mountain railway station | `02t-givre.js`, `02i-hiver.js`, `02j-rail.js` | **Central station / rail yards**, snow off (or a hill station above the city) |
| Tephra (`tephra`) | Volcano research station in eruption | `02yg`-`02yh` | **Outskirts**: quarry or industrial zone on the hills (the eruption only if Yantis has a volcano) |
| Stratus (`stratus`) | Floating islands with rope bridges | `02yi`-`02yj` | **Stays retired** (Vincent, 12 Dec: floating islands make no sense in this setting) |
| Khamsin (`sable`), Simoun (`simoun`) | Desert village, oasis in dunes (kept, played today) | `02s-sable.js`, `02yk`-`02yl` | Simoun done as a coast (F6); Khamsin done as Yantov's Outskirts, `84i` (Vincent, 22 Dec; S84) |
| Claudov (`efc/60-efc-claudov.js`) | Claudov's own raid map (kept) | | Stays as it is unless Vincent says otherwise |

**How (port, never reinvent).** Keep each map's layout, collisions, nav and spawns, and re-dress it with the existing kit
(`02a-kit.js`, `02d-archi.js`, `02f-props.js`, the texture lab). Add new classical, modern and high-rise pieces only where the kit
has none, in the low-poly, minimal-texture style. Each map needs LoYa raid setup on top: Wardens, loot, extracts and a loading-screen
line (`90b-efc-loya-loading.js`). Rename everything to original Yantov district names; no French or real place names remain.
**No Riposte round-start sound** (removed in R1) and no Riposte branding come back with them.

**Decided 16 Dec (Vincent):** Kervénec becomes the **Yantov harbour pilot**; Yantov is the capital of Yantis (YANTIS.md approved). The other districts' names: see the status above.

**Order:** 1) Vincent picks which maps return and the district for each. 2) A shared Yantov skyline and palette, then one pilot
map (Kervénec as the harbour is the closest fit) taken all the way to raidable. 3) The rest, one sub-card each. 4) Yantov and its districts
on the island campaign map: **built 22 Dec** (`island/loya/districts.js`). The six districts stand round the city, named when the camera
is near. An operation on the capital picks its district (the nearest to the band is offered first) and is fought on that map; one won
raid still frees Yantov, as before (**Changed 22 Dec:** W22 `05acdcb` sets `CITY_RULE` in `island/loya/yantov.js` so Yantov frees district by district once all other places are freed; waits for Vincent's choice). Assumed 22 Dec, easy to change: the city does not
fall district by district.

## Mid priority — Bodycam feel tuning pass (Vincent, 14 Dec; built 21 Dec, waits for his play test)

Reference only: uncappedraven's Ravenfield videos (Steam Workshop collection 3245739806). None of that stack's models, animations
or sounds may be used: Workshop mods carry no licence, and several are ripped from other games (EFT, COD, Squad sounds, "stolen"
GMod audio). The feel comes from scripted camera, recoil and post-process layers, which Claudov already has. Tune ours; add no new
system and no outside asset.

| # | Item | Lane |
| --- | --- | --- |
| V4 | **Built 21 Dec** (`62b-efc-loya-bodycam.js`, all values in `EFC_BODYCAM`; test `test-loya-bodycam.mjs`; Settings, Video, Bodycam). Camera motion goes through the free look seam, so shots and sights stay on the aim; gun sway and recoil springs untouched. **Bodycam feel tuning pass**, after V1 to V3: chest-mounted camera offset and the camera lagging behind the gun (`76-efc-vm-sway.js`, `42-efc-lean.js`), camera shake that scales with recoil (`68-efc-recoil-v4r.js`), stronger fisheye, grain and sharpening (`62-efc-lens.js`), a short suppression blur. Sound side, same rule: tune our supersonic crack and flyby (`efcGunCrack`, `sfxWhiz` in `05-audio.js`) toward a louder crack and whiz; any new sound comes from our own pipeline (ElevenLabs SFX or a licensed pack logged in `assets/sfx/credits.json`). Values stay data, behind a Settings switch | core + raid |

## Mid priority — Iron-sight check on every gun (Vincent, 14 Dec; built 21 Dec)

| # | Item | Lane |
| --- | --- | --- |
| V3 | **Built 21 Dec, waits for Vincent's look.** 16 guns corrected (exact sight points in `EFC_SIGHT_READ`, `18f`; real notches on the USP and Glock; own irons on the G3 and Chauchat; revolver sights; Spear reticle), and in aim every gun with irons shoots at its drawn front post. Check: `node tools/dev/efc/sight-check.mjs` (all guns, about a minute). Not checked: the PP-19-01, whose sealed file the cloud cannot open (**Update 30 Dec:** U13 `c6025eca` checked 270 optic builds and 56 iron-sight builds; PP-19-01 remains unverified in the cloud until checked on the live site). **Iron-sight check pass on all guns:** aim down the irons on every gun and check that the rear and front sights line up with the point of impact and sit right on screen (sight calibration in `18f-efc-sight-cal.js`, per-gun `own` sight data in `18-efc-partisan-rifles.js`). Do it after V1 and V2 | workbench |

## P5 — Co-op raids for up to three players (Vincent, 1 Jan 2027; plan only)

Play raids with one or two friends in the same squad. The plan, what works today and the eleven cards (CO1 to CO11): [COOP.md](COOP.md). Stage 1 is a
Quick raid for three, stage 2 the campaign together. **Nothing starts before Vincent says go**; P5 is its place in line, behind P1 and the cards above.
**Ideas approved 1 Jan 2027:** it is the host's war, a guest's rebel can be wounded but never lost for good, and we start on the free connection service.

## P5 — The new camp (Vincent, 1 Jan 2027; plan only)

Talk to your fighters on the island map, without loading; visit the camp now and then, for a workbench, a shooting lane and a headset with small combat
simulations; lift your fighters' morale. The plan, what exists today and the twelve cards (CM1 to CM12): [CAMP.md](CAMP.md). **Nothing starts before Vincent
says go.** Filed beside co-op; which of the two goes first is his to say. He approved the ideas on 1 Jan (CAMP.md, "Decided").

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
| P0-1 | **Done 8 Dec** (d32e5d6; seven slots since the 11 Dec look pass). **Militia cosmetics MVP**: 3 bandanas, 3 shirts, 3 pants, 2 hats, per rebel, set in the loadout | On Claudov's soldier body (the one the raid uses), as outfit layers like `81-efc-warden-outfits.js`; plan C31 in `docs/plans/`. Shown on the operator screen and in first person (sleeves). | operator |
| P0-2 | **Done 8 Dec** (06e794b). **AK-47 is the only workbench gun** | Made from Claudov's **AK-74M Zenitco** model (D_U, CC BY), stripped to a classic AK-47, in the low-poly minimal-texture style (F4); on Claudov's workbench and stash mods (`50-efc-ui-workbench.js`, `22-efc-stash-mods.js`) with v1's 7 slots / 26 parts. The v1 AKMN GLB is dropped unless it matches F4. Every other gun is fixed. | workbench |
| P0-2b | **Done 21 Dec on beta** (`18i-efc-loya-guns.js`, `18j-efc-loya-spear-rpk.js`; test `test-loya-guns.mjs`). **The M4A1, SIG Spear, SKS and RPK are fully moddable too (Vincent, 21 Dec)** | Same depth, slots and saved shape as the AK: optic, muzzle, barrel, underbarrel, side rail, grip, stock, magazine, and furniture on the wooden two (the AK's khaki set). 20 to 30 parts per gun with the -10/+10 rail sliders and the snap camera, on both workbenches, in raids, in loot and in saves. A free kit gun (the starting rifle) stays plain. The SKS's 30-round magazine is detachable and reloads in one go; the Spear's suppressor, which floated ahead of the muzzle, is now a part. Pictures of every part: `tools/dev/efc/gun-parts-sheet.mjs` | workbench |
| P0-3 | **Done 8 Dec** (06e794b; the range became the Tutorial & Firing Range arena, F22, 11 Dec). **Simple bunker range, not the cave** | Claudov's range with every gun and every AK part on tables, in the older bunker room instead of the BD-23 cave (`66-efc-range-cave.js`). | workbench |
| P0-4 | **Done 8 Dec** (d32e5d6; B1, B2, S28, F20 polish 16 Dec). **CoD-style operator screen before each mission, one cool idle pose, subtle shifting** | Sheepdog 6 Dec reference: rebel waist-up centre, left operation / Ready up / Edit loadout / Edit rebel, right backpack and loadout. On the game page before insertion. | operator |

## Owner fixes (collected; Vincent adds more as he plays)

| # | Date | Fix | Status |
| --- | --- | --- | --- |
| F1 | 8 Dec | Main-menu hover orb: a **flat green dot** in the intro flag green, no gradient, no glow | Done by core (`shell.html`, `#1a6b5e`, both menu lists) |
| F2 | 8 Dec | Slow-mo moves from Caps Lock to **T** and becomes a ranked perk: rank 1 = 0.8x for 2 s, cooldown 35 s; rank 2 0.65x 3 s / 28 s; rank 3 0.5x 4 s / 22 s; costs more than the other perks | raid lane (**done**, `78-efc-slowmo.js`; every rebel starts at rank 1; 21 Dec: the free rank counts on the island too, so the first purchase gives rank 2; **22 Dec, Vincent:** a charge bar instead of burst and cooldown, T on and T off, the old cooldowns are now the time from empty to full) |
| F3 | 8 Dec | Occupiers keep Claudov's red accents | Kept by construction (Warden outfits untouched) |
| F4 | 8 Dec | **Art style: low-poly, minimal texture**, like the Zenitco AK from Claudov, for guns, parts, cosmetics and new assets | Rule for every lane (AGENTS.md) |
| F5 | 8 Dec | Body recovery raid after a first solo death (Claudov BD-28 / C39): free SKS kit, farthest insert, killed Wardens stay dead, two squads around the body | Done by raid lane (`40d-efc-recovery.js`, 8583dbe) |
| F6 | 8 Dec | Simoun as a coastal Mediterranean map | **Done 16 Dec on beta** (d9ea76a, e163bfc) |
| F7 | 8 Dec | Invisible wall at a starting container | **Fixed 22 Dec.** Claudov: the open containers were drawn open at both ends but closed for the player; their back is now a drawn steel wall (`60-efc-claudov-kit.js`). Raid starts also faced backwards on every map (`10-efc-raid.js`). Checked by `test-insert-start.mjs` and the `thin` list of `audit-map.mjs` |
| F8 | 8 Dec | Slow-mo at max rank by default in the shooting range | Done by workbench lane (`66-efc-range.js`, 6e9b57f) |
| F9 | 8 Dec | The range parts table becomes the main-menu workbench: walk up, press F, mod from the workbench screen | Done by workbench lane (`66-efc-range-workbench.js`, 4aa7b11) |
| F10 | 8 Dec | The moddable AK is the **AKMS**: Claudov's AK-74M Zenitco as the base, only its furniture swapped for the AKMN wood | **Done 9 Dec** (1d2dac1; grip and world wood fixed 20 Dec) |
| F11 | 8 Dec | **Stretch:** a second build trajectory, Draco to AK-15K: start from a bodycam-style Draco and build it out to an AK-15K once all its parts are found | **Done 22 Dec on beta, waits for Vincent's look.** `18l-efc-loya-draco.js`, test `test-loya-draco.mjs`. The Draco's own pieces (blond handguard with hand scoop, short barrel, gas tube rail, ribbed dust cover, grip, magazine) are modelled in code after the Bodycam picture in his Dropbox; barrel, dust cover, grip, stock and magazine swap one by one for the AK-15K's. The full build shoots like the AK-15K. The wood takes the five furniture paints of S27. It turns up as loot and lies on the range table. Not confirmed by him: the name, the part numbers |
| F12 | 8 Dec | Build number in the same font and style as the bottom links; "A fork of Riposte" moved from the title bar into Credits | Done by core |
| F13 | 8 Dec | The operator screen reachable in the normal flow: title menu Operator entry and before every Quick raid (not only campaign operations) | Done by core (`90-efc-loya-bridge.js`) |
| F14 | 8 Dec | Page title "Liberation of Yantis \| Insurgency Warfare Simulator" (game and island) | Done by core |
| F15 | 9 Dec | One tap on the build number opens a changelog of every version change in reasonable detail | Done by core (`88-efc-loya-changelog.js`; data from `tools/dev/loya/changelog.mjs`, regenerate before each promotion to main) |
| F16 | 10 Dec | Stash grid: pressing `R` rotates the gun icon 90° with its container, not only the container box | **Done 16 Dec on beta** (c150f3c) |
| F17 | 10 Dec | Stash equipment: weapon slots (`Long rifle`, `Short rifle`) at 3× vertical height so dragging a rifle in causes no content shift | **Done 16 Dec on beta** (c150f3c) |
| F18 | 10 Dec | Stash/inventory icons: scale weapon and item icons bigger to fill their container nearly edge to edge (~10% margin) | **Done 16 Dec on beta** (c150f3c) |
| F19 | 10 Dec | Site-wide minimal dark Last of Us-style scrollbars replacing bright browser-native scrollbars (stash and everywhere across game & island) | **Done 16 Dec** (shell.html, island/loya/theme.css) |
| F20 | 10 Dec | Hideout rebel stance: rotate hips, knees, and feet to follow the three-quarter body orientation naturally (≥90% match to Vincent's 10 Dec reference screenshot). **11 Dec:** the rebel render in the inventory is also low-res and static: render it sharp and give it the operator screen's idle motion **16 Dec (beta):** legs follow the bladed upper body (hips 12°, toes turned, knees re-solved; data in `EFC_LOYA_IDLE.stance`), on the hideout and operator screen; the raid inventory rebel renders at full pixel size with the idle. Needs Vincent to check against his 10 Dec reference (not in project files) | **Done 16 Dec on beta** (4434bae) |
| F21 | 11 Dec | **Quick raid** tooltip and behaviour: "(🕐 20 min) Play a quick solo raid with a free loadout. Any items you extract will be given to your campaign faction stash and count towards your campaign progress." Free loadout in, extracted loot goes to the campaign stash (Claudov stash = Resistance stash) and counts toward campaign progress | **Done** (beta, 11 Dec): free loadout forced; quick result in `loya-result` (quick: true) gives the XP to the first fit rebel, a journal entry and a map line; see BRIDGE.md. **22 Dec (Vincent: always a level-up screen, counts for the campaign character):** the XP goes to the Lead rebel, wounded or not; a finished raid pays at least 10; "Raid again" counts like the first |
| F22 | 11 Dec | **Tutorial & Firing Range** replaces "Firing Range" in the menu. Tooltip: "Learn LoYa's mechanics, try out all guns in the firing range, and talk to the developer, Kaiser Cat!" The movement room and combat room merge into one fighting arena: same enemy count spread over both rooms, obstacles and cover reworked for a good fight. The player can die in the combat room and respawns automatically when downed. The developer NPC is S31 | Done on beta 11 Dec (workbench): one 28 x 25 m arena (`66-efc-range-rooms.js`), 6 enemies over both halves, real damage inside, going down = 1.8 s veil then back at the doors at full health; menu line renamed, opt-in hover tooltip (`.mbtn.efc-tip`, shell.html). Kaiser Cat NPC still S31 (**Done 16 Dec:** `75de0a1`) |
| F23 | 23 Dec | "Ship this SAK21 model, remove the attachments on it and make it moddable" | **Done 23 Dec on beta, waits for Vincent's look.** `18m-efc-loya-sak21.js`, model cut by `tools/dev/loya/build-sak21.py`, tests `test-loya-guns.mjs`, `test-loya-hands.mjs`. Reflex sight and vertical grip taken off; nine parts of its own (two barrels, two grips, marksman stock, no stock, 20, 40 and 60 rounds) beside the shared ones, sliders, camouflage and paints. Not confirmed by him: the folding iron sights (the file has none), its numbers (an AK that kicks 8 % less), it turns up as loot and counts as a modern rifle on the island |
| F24 | 23 Dec | "The whole list" (the models the game lacked, on a decision card), "Assets look good, ship them" | **PKM done 23 Dec on beta, waits for Vincent's look.** `18n-efc-loya-pkm.js`, `76l-efc-loya-pkm-anims.js`, model drawn in code by `tools/dev/loya/build-pkm.py`, test `test-loya-pkm.mjs`. The gunner classes carry it instead of the custom RPK, the armoured column has two of them as guns you can use. Not confirmed by him: its numbers (650 rounds a minute, 47 damage, 5.2 s reload), that no crate or Warden has one, no optics on it (it takes them since 25 Dec, F25). **SPAS-12 done 23 Dec on beta, waits for his look:** its own model instead of the Remington's (`18o-efc-loya-spas12.js`, drawn in code by `tools/dev/loya/build-spas12.py`, test `test-loya-spas12.mjs`), stock folded out, still pump only; numbers and loot odds as before. |
| F25 | 25 Dec | "Also make sure you can mod all weapons from the firing ranger" | **Done 25 Dec on beta, waits for Vincent's look.** All 45 guns on the range's tables open at the workbench there and at the stash, pistols and SMGs included; 37 did not. `18p-efc-loya-allguns.js` (where a part sits on each gun, and the new parts), the revolver in `83b`, test `test-loya-allguns.mjs`. Nine had no parts at all: both vz. 58, IMBEL IA2, M4A1 Carbine, G3 Modernized, CZ 805 BREN, Honey Badger, Mosin-Nagant, PKM. Not confirmed by him: all numbers, the PKM's sight on its feed cover, the Mosin's sight in front of the bolt (no 4x), no suppressor on the revolver, the Mosin and the PKM (the kit screen's rule), the long sniper rifles keeping their own scope, and that the parts turn up as loot. Found on the way and fixed: the M4A1 Carbine's magazine stayed in the gun during a reload, and the SIG MCX's suppressor floated in front of its barrel. The RPG-7 stays as it is |
| F26 | 26 Dec | "the free bolt action needs a tweak to be more useful - it should have a high knockdown percentage, so that once you hit an an enemy you can stunlock him" | **Done 26 Dec on beta, waits for Vincent's look.** `knock` on the Mosin (`18i-efc-loya-mosin.js`), used by `79-efc-stagger.js`: 85 % of the player's hits put a Warden on the ground (was at most 15 %), about 50 % on the Shield Warden once a bullet gets past his shield; every further hit keeps him down, also while he gets up (2.8 s if left alone, 1.33 s between shots). Test `test-mosin.mjs`. Not confirmed by him: the two percentages, and that the band's own Mosins keep the ordinary odds |
| F27 | 30 Dec | "The M16 on the current build has a lot of clipping errors and loose polygons" | **Done 30 Dec on beta, waits for Vincent's look.** The light version of every imported gun came apart at its edges (`efcThin` in `89g`, `efcPartisanLowGeometry` in `18`); the M16's long, drum and translucent magazines and its lower rail sit right; its handguard and magazine well are no longer see-through. Test `test-loya-m16.mjs` |
| F28 | 30 Dec | "I would like the base AK to be cleaned up with proper attachments and modding that work in any combination" | **Done 30 Dec on beta, waits for Vincent's look.** Everything fitted to the AKMS sat 5.5 mm under and 4.4 mm beside its real bore; now on it. Folding stock hardware only with the PT-1, a closed receiver end and a steel handguard cap with the wood, a real sawn-off stub, grips on a short rail under the wood (the picked barrel stays), long and heavy guards with their metal, calmer wood and bakelite (`18gc-efc-loya-ak-fit.js`, `18g`, `18ga`). Test `test-loya-ak-combos.mjs`: every pair of parts and 300 full builds |
| F29 | 30 Dec | "the extended mag should curve more like this real example banana mag. The magazines themselves also show face and polygon errors"; "your front furniture also shows polygon and face errors" | **Done 30 Dec on beta, waits for Vincent's look.** Magazines of the AKMS, AK-74M, AK-15K, Draco and RPK, the drum, the wooden handguards and the wooden stock are drawn in code as closed shapes with a far version of their own (18gd). Test: `test-loya-ak-combos` |
| F30 | 30 Dec | "in campaign when readying for a mission, going to loadout and back out before a mission will drop you into the quick mission gui and you may drop out the campaign accidentally"; "its if you go from Edit Loadout in campaign, but click the Start Raid button on the bottom left" | **Logged, not started.** Card U61, first in [CLAUDE-ROADMAP.md](CLAUDE-ROADMAP.md) |
| F31 | 30 Dec | "you should be able to right click to open workbench from stash, not just from equipped weapon slot. the workbench feature should also be more clear" | **Logged, not started.** Card U62 in [CLAUDE-ROADMAP.md](CLAUDE-ROADMAP.md) |
| F32 | 30 Dec | "Lootable attachments should be added so players can find these in raids" | **Logged, not started.** Card U63 in [CLAUDE-ROADMAP.md](CLAUDE-ROADMAP.md); some parts already drop, the card counts them first |

## Sheepdog 9-10 Dec cards (ingested 11 Dec, grouped and deduplicated)

Vincent's Sheepdog notes are raw thoughts; they are sorted here by area, duplicates merged into existing rows, and the ones
already shipped marked done. Within each group the order is: bugs, then what the player feels most, then polish.

**Merged into existing rows (no new item):** "Campaign bugs" (no Yantis theme on launch, roadblock op boots to menu) = Bug 0 in
section 3 (fixed, Vincent 11 Dec). "Rotate the weapon icon too" = F16. "Minimal loading screens" (S4) now carries the 9 Dec loading-screen card (S16).
"FPS view and hands rework" = done by Gemini (30e048a, 912342e, 8723588; WAI for every gun, Vincent 11 Dec). The stash-screen
card (drop the left weapon-slot list and the quick-slot bar, rummaging foley on Sort stash) and the operator single rifle-up pose
= done by Gemini (9c27cb0, 8d829e8). Omnimovement stays in the cut list; its note is under S37.

**Cancelled by Vincent (11 Dec):** encumbrance warning (was S21), "MG44 hand plate" (was S38).

**Not LoYa** (left out, belong to other projects): two cards of other projects.

### Bugs

| # | Card | Lane | Size |
| --- | --- | --- | --- |
| S50 | **Parts 1 and 2 done 16 Dec on beta** (485078e, 1ea4c86; report `PERF-S50.md`): hard freeze after a kill, shaders compiled mid-raid, deploy hitch, sound memory 510 to 154 MB. **Part 3 done 21 Dec on beta** (9fb36fb, `89d-efc-loya-gunwarm.js`): one-off stutter on the first shot, first weapon pickup and first loot panel; no reload hitch found in our code. Left: item pictures in panels, loading hitches (now S77; **steps 1–4 done 22 Dec**, `13b0a4ac`, `PERF-S50.md`, and U03 memory cleanup `0eeb35e4` 30 Dec; waits for Rocinante check on remaining U02 items) | core | M |
| S10 | **Done 16 Dec on beta** (fb3eda7). Marksman (sniper) on the Claudov map seems to lose aggro on the player | raid | S |
| S11 | **Done 16 Dec on beta** (a298e94). Shield Wardens clip through building walls with their shields when they move along walls | raid | M |
| S12 | AK sounded wrong when fired after slow-mo. No repro yet: **log only, do not try to reproduce** | raid | - |
| S13 | **Done 21 Dec: no.** (**Update 30 Dec:** the range now has 45 guns; U12 `a57d72fc` checked reloads on all 142 gun-and-magazine pairs.) On all 41 guns, tactical and empty reload, the gun is back within 0.02 degrees and 0.2 mm a second after the reload, at the hip and in aim (`test-loya-reload-angle.mjs`). Check: does reloading change the gun angle (after the 10 Dec FPS pose change)? | workbench | S |
| S39 | **Done 11 Dec** (`48-efc-bench-route.js`; `test-bench-route.mjs`). `#bench` performance bench (Sheepdog 8 Dec: "closes on a tab reload, I don't see the test info logged anywhere", missed in that day's import). The reload between quality passes hit the engine's "Leave site?" guard mid-match, which stalled or seemed to kill the run. Now: bench reloads pass the guard, each pass logs `[bench]` lines in the console, a finished run is kept in localStorage (`loya-bench-history`, last 10) and shown again as "Last run" on the next `#bench` visit, a typed `#bench` URL starts it. Same fix on Claudov beta. **Pass 2 (11 Dec evening,** Vincent: "plays in full, then boots back to the start of the bench with no results screen"): every quality replays the same flight after a reload with no sign of which pass it was, so a five-quality run (about 9 min) looked like a restart. Now the quality and pass ("High quality, pass 2 of 5") show beside the progress bar and on the loading panel with the results so far, the start panel offers a 90 s current-quality run, and each pass records worst frame, hitches over 50 / 100 ms, freezes of 250 ms or more (time and place, also `[bench] freeze` console warnings) and the 20 slowest frames by engine stage, for S50 | core | S |

### Raid HUD and feel

| # | Card | Lane | Size |
| --- | --- | --- | --- |
| S14 | **Done 16 Dec on beta** (`64-efc-bodycam-hud.js` arrow, `64b-efc-loya-check-osd.js` radar: extracts lit, open bright, closed hollow, nearest ringed). Mag check (`R`): the bottom-right extract indicator shows an arrow to the nearest extract, and the radar lights up extract locations | raid | S |
| S15 | **Done 16 Dec on beta** (`64b-efc-loya-check-osd.js`: T key cap and a ring bottom left during the check; `78-efc-slowmo.js` posts no ready message). Drop the "slow-mo ready" indicator; show a small recharge circle for slow-mo during the mag check instead (22 Dec: a bar, also on screen whenever it is not full) | raid | S |
| S16 | **Done 11 Dec** (`90b-efc-loya-loading.js`, `shell.html`, `island.html`; `test-loya-loading.mjs`). Loading screens, one pass (11 Dec, merges S4's "minimal loading screens" 8 Dec, the 9 Dec card, Gemini's N14 tips and the 11 Dec font flicker report). **Flicker:** titles drew in a fallback font, then swapped to Barlow Condensed / Inter (fonts load lazily, `font-display: swap`, no preload; the island page also had no 700 face and a white first frame): preload the faces each loading screen uses, hold text until they are in (`font-display: block`, short), dark first frame. **Look:** no eyebrow (drop "RAID · SOLO"), tall title (Barlow Condensed, capitals, the island's Yantis title) in the Last of Us Part II manner, the place's one line, then a gameplay tip under it. **One screen per place:** "Tutorial & Firing Range: learn LoYa's mechanics, try out all guns in the firing range, and talk to the developer, Kaiser Cat!" (F22 wording, replaces 9 Dec's "Hideout & Tutorial"), "Claudov: the original map", Kastri and Lykos pass keep their lines; the game page's start screen shows Liberation of Yantis instead of the Claudov logo. Tips: N14's twelve, keys checked against the binds, shared by the island and the game page. Not in this pass: music through loading (21 Nov card, Bug 0) | core (+ campaign `island.html` fonts) | M |
| S17 | **Done 16 Dec** (look 11 Dec, 9f3c62d; text `90c-efc-loya-lockprompt.js`): "Click to play" and "Click to resume" in the same clean Last of Us-like style; remove the bottom text and its container | core | S |
| S18 | **Done 16 Dec on beta** (`75b-efc-loya-kill-skull.js`, above the red kill X). Kill feedback: a clean skull icon when you get a kill. **Changed by S61 (17 Dec)** | raid | S |
| S19 | **Waits for Vincent's voice takes.** Occupier hit yelps and grunts. Port Claudov's recorded hit barks (`46-efc-c21-audition.js`, B1-B14) first; for new ones, ask Vincent to record a sample for ElevenLabs **11 Dec (Vincent):** pain sounds when hit ("arghl", "urghl") and better gasps when they spot you. **Ask Vincent to voice-act them first;** his takes are the basis for the ElevenLabs clips | raid | M |
| S20 | **Done 11 Dec (`50-efc-ui-radio.js`, test `test-loya-radio-decode.mjs`): bottom left above R CHECK, OSD look, Yantis until Y is held; Y also lifts the call's voice.** **11 Dec, second pass (`78b-efc-loya-listen.js`, test `test-loya-listen.mjs`): Y is a listening mode: louder world, faint enemy silhouettes through walls within 30 m, left hand to a chest radio with the rifle lowered (aim or fire snaps back); bark captions are small Yantis text that decodes while listening; the radio callout is a short Yantis ticker by the Y key cap and the full lines roll in only while listening (Vincent's mockup).** **Third pass: "Y LISTEN" always above R CHECK (LISTEN turns into the Yantis ticker during chatter); bark captions back to the C16 size and box, still coded; listening darkens the world (3D veil) under bright silhouettes, footsteps louder, drier reverb, breathing, strap and squelch foley.** **Fourth pass (11 Dec evening): listening moved to hold **1** (Vincent); a tap on 1 still switches to the primary weapon, only a hold of 0.2 s listens; slow dolly zoom, heartbeat, one big breath.** Radio messages restyled to match the CRT look of the rest of the HUD. The player hears and reads only the Yantian language until they hold Y, then it decodes into captions. Hold **Y** to decode (Vincent, 11 Dec; T stays slow-mo). Y is free in the current binds | raid + core | M |
| S54 | **Done 16 Dec on beta** (`50-efc-ui-barks.js`: crosshair within 10 % of the screen height of a caption decodes it). **Look to decode (Vincent, 12 Dec):** looking directly at the radio/bark tooltip above an enemy's head decodes it to English too, even when not in listening mode (hold 1). Builds on the S20 bark captions (`78b-efc-loya-listen.js`, `50-efc-ui-radio.js`) | raid | S |

### Raid pressure and AI

| # | Card | Lane | Size |
| --- | --- | --- | --- |
| S22 | **Done 16 Dec on beta** (0107cf8, absorbed by S53). Escalation: more Occupiers arrive the longer the player stays in one area (radio call-ins, reinforcements). **Now part of S53 Escalation** | raid | M |
| S51 | **Done 16 Dec on beta** (`45c-efc-execution.js`: walk at 55 %, rifle finisher with the Marksman glint beyond 24 m, other hostiles who see it stop and watch; captions and radio decode while downed; test `test-loya-exec-far.mjs`). **When the player goes down (Vincent, 11 Dec):** every radio caption/tooltip decodes to English (no hold Y needed); all soldiers stop running around, casually stop and watch the executioner approach; the executioner walks casually. If he is too far away and the walk would take too long, he fires the finisher with his main rifle instead, telegraphed by a scope glint | raid | M |
| S55 | **Done 16 Dec on beta** (`45e-efc-exec-horror.js`: ringing at 0.5, white screen held, the line in dark ink). **Execution death screen (Vincent, 12 Dec):** lower the ear-ringing sound when you get executed by 50 % (too loud), and make the screen go fully white after the execution | raid | S |
| S52 | **Squad-lost radio chatter that escalates (Vincent, 11 Dec). Done: audio shipped 11 Dec (beta dfea1a3, `50b-efc-radio-chatter.js`, 18 exchanges, 46 lines, test `test-loya-radio-chatter.mjs`); proposal approved first as asked. Still to do under S57: re-record in Imperial.** more variety in lines and sound clips; HQ ("Actual") answers and dispatches soldiers; chatter gets more frantic as more squads go missing ("deploying special forces", "deploying shield", "rebels spotted in <area>"). **Audio only (Vincent, 11 Dec): actual gameplay and new enemies move to S53 Escalation.** **A written proposal of all the chatter comes first** (the radio thread drafts it) and Vincent approves it before anything goes in game. Ties into S22 escalation and the S20 radio (today one line, `efcRadioLine` in `50-efc-ui-radio.js`) | raid | M |
| S53 | **Done 16 Dec on beta** (0107cf8). **Escalation (feature card, Vincent 11 Dec; mid-roadmap priority, with the S40-S49 cards):** a wanted level. The more squads go missing, the more the Occupation escalates on the map: mortar support, elite forces, drones and other escalation. Takes the gameplay half of S52 (S52 is audio only: chatter and HQ replies) and absorbs S22 (more Occupiers the longer you stay); elite Wardens (S23) fit in as a tier | raid | L |
| S23 | **Done 16 Dec on beta** (a53883c). Elite Wardens dash and roll away from incoming fire (Destiny/Halo elite feel); fits the Skynet preset (A3) | raid | M |

### Loadout, guns and modding

| # | Card | Lane | Size |
| --- | --- | --- | --- |
| S24 | **Molotov and common SKS done 16 Dec on beta** (f79d336; lit rag and fire sounds e04180d, 20 Dec). **Mosin-Nagant done 22 Dec** (`18i-efc-loya-mosin.js`, test `test-mosin.mjs`): five rounds, bolt between shots, full clip only when empty, never found in loot. Free loadout: one **Molotov** replaces the two grenades (damage over time, burning area); the free rifle becomes a bolt-action **Mosin-Nagant**; the SKS becomes a cheap rifle found often in containers. Mosin model: `inbound/low-poly_mosin_nagant_189130.glb` (**16 Dec: source confirmed.** Free Sketchfab download, "low-poly Mosin Nagant 1891/30" by D_U (same author as the AK-74M Zenitco), **CC BY 4.0** (attribution required, commercial use allowed; Vincent remembered CC0, the GLB's own metadata and the Sketchfab page both say CC BY 4.0), 7,985 faces, https://sketchfab.com/3d-models/low-poly-mosin-nagant-189130-2eb25ee9fdcd4ea38a6cbc5b4e6f9b37. NOTICE line needed when it ships) | workbench + raid (`24` loot tables) | L |
| S25 | **Wood everywhere done 20 Dec on beta** (bde052c). **Khaki green done 21 Dec on beta** (`ak_khaki`, value 250, its own Furniture slot, paints whatever wood is left on the gun). AK-47 furniture shows khaki green in world view but wood in first person: make it wood everywhere; khaki green can be a small cheap upgrade | workbench | S |
| S26 | **Done 21 Dec on beta** (`18ga-efc-loya-ak-barrel.js`). Options: factory (wood), Railed barrel (the old railed handguard, same part id, so saved builds keep it), Short railed barrel (5 cm shorter), Long barrel (wood, 10 cm longer); short and long use the engine's own barrel stats. Fuller barrel types stay in S27. Front furniture and barrel become one attachment slot, named "Barrel": swapping it swaps the handguard and the barrel that sticks out of it | workbench | M |
| S27 | **Done 22 Dec on beta, waits for his look** (`18ga-efc-loya-ak-barrel.js`, `18gb-efc-loya-paint.js`). Barrel slot: Short railed (780 rpm, damage 30), Heavy (430 rpm, damage 49, thick ribbed barrel, wide wooden handguard) and Long (range and accuracy as before, longer wooden handguard); factory is 600 rpm, damage 38. Paint is a free setting next to Finish: Wood, Bakelite, Feldgrau, Khaki green, Black, Grey, on the AKMS, SKS and RPK. The khaki set is no longer a stash part (old builds keep the colour). The workbench line now shows damage and rate of fire. The numbers are our choice, not confirmed | workbench | L |

### Screens, characters and art

| # | Card | Lane | Size |
| --- | --- | --- | --- |
| S28 | Operator screen buttons get UI sounds, like the stash buttons. **Done 16 Dec (beta):** hover, confirm on Ready up, back, tick on look steps | operator | S |
| S29 | **Done 16 Dec on beta** (17c4fa2). Faces: the improved Tripo heads with slightly smaller eyes (less cartoony); determined or neutral expressions only, no sad faces. The low-poly look in Vincent's 9 Dec reference is approved. Hero-pose reference (10 Dec) for the operator screen | operator | M |
| S30 | **Done on beta 16 Dec (`91b-efc-loya-levelup.js`, test `test-loya-levelup.mjs`).** Summary of a LoYa raid adds enemies killed, headshots, accuracy, XP earned (no eyebrow line); leaving it opens the level-up screen: XP rows (kills, extracted, loot) fill one by one, then the level bar fills from the XP before the raid (Riposte end-of-match XP badge and bar, ported), badge pops per level, synthesized rising whooshes; Escape or click skips, reduced motion jumps to the end. The island still books the XP from `loya-result`. Original card: Extract result: stats screen (enemies killed, loot value), then a dramatic level-up screen with filling bars and rising whoosh sounds | campaign (XP) + core (screen) | M |

### Hideout, tutorial and the developer NPC

| # | Card | Lane | Size |
| --- | --- | --- | --- |
| S31 | **Done 16 Dec on beta** (75de0a1). Developer NPC on the range: Kaiser Cat (named Kaiser Cat until 22 Dec, when Vincent renamed him), Vincent's character, leans on the balcony with a speech bubble; looking at him shows his name and "Game Developer"; unique militia look with an eye patch; "Grey, tester" leans on a wall behind him, smoking. Dialogue options: *Why did you make this game?* (extraction that means something: "Every gun matters, every fighter matters, every bullet matters"), *What is Yantis based on?* (Greece and Bosnia, the Antistasi idea, a fictional Mediterranean-sounding language), *Future plans?* (wider, not deeper; simple 3D, good animations), plus the music and language (enemy language idea from Abiotic Factor). Concept art 9 Dec. Name: **Kaiser Cat** (Vincent, 11 Dec). Lives in Tutorial & Firing Range (F22) **11 Dec design (replaces the eye patch):** green kitsune fox mask, knitted neck wrap, militia fatigues, leaning on the yellow range railing; every earlier "developer you can chat to" card folds into this row | workbench (range) + operator (look) | L |

### Presentation and marketing (ideas; no code until Vincent asks)

| # | Card |
| --- | --- |
| S32 | *(built as a playable intro, S72)* Intro cinematic "This is Yantis": a slow opener with credits ("Studio Yantis proudly presents", "a game by ...", testers Ryoshi Grey and the lads from the Arma 3 server, voice actors, writers) |
| S33 | Trailer capture mode in Settings or a capture menu: helmet cam (Claudov bodycam lens `62`/`64`), super slow-mo and 120 fps capture, double-tap Alt free look (port `71-efc-free-look.js`), vertical capture for phones; record and play back movements; barrel camera pointing back at the operator during a breach. **Proof 22 Dec:** 1080p and vertical picture with matching depth, clown and clay videos from one staged shot, as a developer tool ([CAPTURE.md](CAPTURE.md)); recording your own play is not built |
| S34 | Taglines: "Kill the invader. Take their weapons. Grow the Resistance. Free Yantis." Mobile site idea: "You are the Resistance. Destroy the invader, take his weapons, and grow the revolution." |
| S35 | Update name ideas: The Hearts of the People; The Beauty of Our Struggle; The Strength of Our Arms; The Ghost in the Shell (last one is a film title: avoid) |
| S36 | Developer diary: art-directing a Blender MCP through review files back and forth (the FPS viewmodel redesign) |
| S37 | Omnimovement reference (stays cut): capture a full rotation in first and third person from a modern shooter and rebuild the keyframes as reference only, never copied |

## Sheepdog 11 Dec cards (ingested 11 Dec evening; Vincent: middling priority)

Cards posted 11 Dec 09:25-16:19 UTC, grouped by area. **Already done on beta, no new row:** Quick Raid = F21, Firing Range
changes = F22, "shift + right click hold breath and zoom" = A1/A2. **Merged into existing rows:** inventory three buttons = S3,
Neuralfox (now Kaiser Cat) new design = S31, music variety = next to S7 (S48). **Not LoYa:** "The no game jam play" and "The Two Roads part II"
(Neuralfox channel and marketing strategy) belong to another project. **Cancelled by Vincent (11 Dec):** SKS damage buff to match the AK (was S43). No Gemini commits since 10 Dec 20:03 UTC.

| # | Card | Lane | Size |
| --- | --- | --- | --- |
| S40 | **Done 16 Dec on beta** (23fba25). **Spot, then aggro:** AI notice you first and fire only after a delay; the gap is telegraphed by a radio line ("Echo, I think I see movement, investigating", "Actual, tango spotted, checking", "Wait, what's that") and maybe a "!" above the head. Read the delay from `efcAiDiff(b)` so the presets and sliders (A3/A4) scale it; radio lines go through the S20 radio (Yantis until decoded on hold 1) | raid | M |
| S41 | **Done 16 Dec on beta** (b2868b4, `66-efc-range-tune.js`; Vincent chose range-only: a board by the west arena door, Copy to my Settings writes a custom AI row). **Encounter tuning environment:** a place to tune encounter difficulty by hand, common knobs first (enemy spot distance, spotting speed, reaction). Start from the A4 sliders and the range arena (F22) rather than a new tool | raid + workbench | M |
| S42 | **Done 11 Dec** (`45a-efc-loya-headshot.js`; `test-loya-headshot.mjs`). **Headshots kill instantly, any weapon**: a player headshot kills any OPFOR soldier at once (elite and Shield Wardens included; switch: `EFC.cfg.headshotKill`). AI headshots on the player keep the x1.5 head multiplier (`06i-armes.js`), as Vincent asked. A headshot kill plays a CoD-style crunch on top of the kill confirm: the ElevenLabs Sound Effects v3 takes (flow T1eSKGNMnplc8CVSsP1U, import with `tools/sfx/loya_headshot.py`, keys `loya_hs`) once they are in the pack; until then our C21 bone snap (`c21_c3`) **12 Dec (Vincent): the crunch alone is the kill sound for every kill, body or head (no confirm, tick or bone snap) until better sounds ship; hit ticks unchanged.** | raid | S |
| S44 | **Done 11 Dec on beta** (1b27713, `56c-efc-loya-gore.js`). **Blood:** enemies emit a fairly big puff of blood when they go down | raid | S |
| S45 | **Done 16 Dec on beta** (858420e). **Bug:** a soldier who kills you from prone slides prone toward you for the execution (he should stand or crawl properly) | raid | S |
| S46 | **Done 16 Dec on beta** (c9451a6). **Bug:** the dunes on Simoun around the sniper position are easy to clip through | raid (map) | S |
| S47 | **Done 16 Dec on beta** (6b3e967). **Claude gunship prop:** a low-poly attack helicopter, prop only for now: flies over the map now and then during raids (low chance) and appears as a wreck or set dressing. No combat. Vincent's 11 Dec reference shot is in Sheepdog | raid + art | M |
| S48 | **Done 21 Dec** (`46-efc-music.js` EFC_SONGS, `56`, `66-efc-range-radio.js`; `test-loya-music-mix.mjs`). Menu and range radios share one list, 2 sung songs in 5: the anthem and Lai-lo Yantis against 6 guitar pieces and 3 Balkan folk pieces, all CC0 (approved by Vincent 21 Dec; Groma Yantis taken out, too aggressive); the menu radio now moves on when a song ends instead of looping it. **Music variety:** more Yantis folk songs; about 40 % with lyrics, 60 % instrumental (quiet Last of Us style guitar beds or gentle Balkan folk). Sits with S7; licence line in `NOTICE.md` for every track | core (audio) | M |
| S49 | **Done 16 Dec on beta** (17c4fa2). **Empire OPFOR cosmetics:** reference still (WW1-style helmet, iron face mask, ammo belts) for an OPFOR cosmetic set. Mood only: the image looks taken from a film or game, so design our own | operator + art | M |

## Sheepdog 14-16 Dec cards and Vincent's 16 Dec notes (ingested 16 Dec 12:2x UTC)

Cards posted after 13 Dec 21:21 up to 16 Dec 11:45 UTC. **No new LoYa card in Sheepdog:** "uncapped raven" (bodycam look)
is already V4 and the 14 Dec research; "KCC goes AI", "The Slow Bend", "Neuralfox" (channel), "dancing on the cyberpunk" and
"Learning more about agents" are other projects; the household notes are private. The rows below come from Vincent's message
in the project on 16 Dec 12:17 UTC (screenshot: downed in the arena, executioner behind a ramp-side wall).

| # | Card | Lane | Size |
| --- | --- | --- | --- |
| S58 | **Done 16 Dec on beta** (85bc0d6, `66-efc-range-rooms.js`, `test-range-kit.mjs`). **Firing range bandages (Vincent, 16 Dec):** in the Tutorial & Firing Range the player spawns with 2 bandages; pressing the range reset button also heals the player to full and refills the bandages to 2 (`66-efc-range-*.js`, F22) | workbench (range) | S |
| S59 | **Done 16 Dec on beta** (58bf26e, `45c-efc-execution.js`: no progress means he takes the shot; test G08). **Bug: executioner stuck on a ramp (Vincent, 16 Dec):** if the executioner gets stuck on a ramp while walking to a downed player, the execution never comes and the player waits out the downed timer. Needs a stuck check (no progress for a few seconds) that falls back to the S51 far finisher or a nav repath (`45c-efc-execution.js`) | raid | S |
| S60 | **Done 16 Dec on beta** (58bf26e, `45e-efc-exec-horror.js`; test G07). **Execution white screen line (Vincent, 16 Dec):** reads "OPFOR got you. Better luck next time, rebel" | raid | XS |

## Sheepdog 8 Dec cards (Vincent: only what really improves the demo or is easy)

| # | Card | Lane | Size |
| --- | --- | --- | --- |
| S1 | **Done 16 Dec on beta** (a53883c). Shot Wardens fall prone and keep firing back | raid | M |
| S2 | Player prone (Vincent: high priority): hold C 0.4 s, tap C or Space to crouch, sprint to stand | raid + core | **done** (`10-efc-raid-prone.js` + core hooks) |
| S3 | **Done 16 Dec on beta** (56f200b). Inventory: "Stash loot + basic loadout" button, Equip ammo, ammo highlighting, stash auto-sort. **11 Dec:** three buttons at the top, STASH LOOT, EQUIP BASIC LOADOUT, EQUIP AMMO, each with a hover tooltip; basic loadout = the cheapest armour you own plus up to two healing items | operator | M |
| S4 | Deploy and loading: remove the Riposte "Match begins in" countdown (**done**, `89-efc-loya-focus.js`; LoYa ops also skip the deploy screen), clicking a loadout slot opens the stash, minimal loading screens (now S16), the anthem on death | core | S-M |
| S5 | Build number tall, no box | core | **done** |
| S6 | Music pauses when the tab loses focus | core | **done** (`89-efc-loya-focus.js`) |
| S7 | Epic victory song when a town is liberated (ElevenLabs, credits approved) | campaign | done: banner, and Khrapa Yantis take B (his pick, 8 Dec) in `island/loya/victory.js` |
| S8 | Credits top line: "A Vincent De Nil game. Built with Claude Code." (22 Dec, N1; was a longer line) | core | **done** (credits screen); OpenGame support line removed 16 Dec |
| S9 | End screen: the soldiers pose for a group shot, plus a "support us on OpenGame" line | campaign (scene) + core (text) | **done** (`island/loya/endscreen.js`); OpenGame line removed 16 Dec |

Left out on purpose: radio listening mode on hold-T (T is slow-mo; the 9 Dec card brings it back as S20 on Y), canted aiming, gun tuning room, helmet-cam capture mode, squad
emblems, the sound redesign, the Partisan pivot notes.

## Low priority — The Occupier speaks Imperial (Vincent, 13 Dec; low priority confirmed 21 Dec)

Captions are done; only the voice re-recordings (S57b) are left, and nothing waits on them.

| # | Item | Lane |
| --- | --- | --- |
| S57 | **Done 16 Dec on beta** (a7fb002). **Occupiers speak Imperial, not Yantesian** (Vincent, 13 Dec: "Occupiers should speak Imperial", low priority). **Text half done on beta (16 Dec): radio and bark captions are called Imperial and drawn in the new EFC Imperial glyphs (angular runes, `tools/build_osd_fonts.py`, `EFC-Imperial.woff2`; helpers `efcImperialMake`/`efcImperialAdvance`); the Yantis script stays for the player HUD, range walls and rebels. Still open: re-record the S52 lines and older Warden barks in Imperial (needs ElevenLabs credits and the PC).** Today the enemy radio and bark captions are called "Yantian" and drawn in the Yantis script, and the S52 chatter was recorded in the older bark language (`VOrek`, `SHAvor`). Rename it Imperial in code, comments and player text (`50-efc-ui-radio.js`, `50-efc-ui-barks.js`, `78b-efc-loya-listen.js`, `50b-efc-radio-chatter.js`); give Imperial its own hard, angular glyphs (the Yantis script stays for rebels, songs and signs); re-record the S52 lines and the older Warden barks in Imperial (rules in `docs/barks.md` C36; `docs/audio/c52/plan.json` prompts). Background: `docs/loya/YANTIS.md` X1 | raid + core |
| S57b | **Imperial re-recordings (low priority, Vincent 16 Dec):** re-record the S52 chatter lines and the old Warden barks in Imperial (ElevenLabs on the PC). Deprecated to low priority; captions already read as Imperial | raid (audio) |

## Parked — Licensed AAA-realism sound libraries (Vincent, 15 Dec; research done, nothing bought)

Vincent asked to park this so he can come back to it. Full report with every category, licence quotes and store links: Claude Doc
https://claude.ai/artifact/2kneBFoDr5xYg2oKoBbXYz (copy in project files `liberation-of-yantis/sound-research/2026-12-15_aaa-sound-libraries-comparison.md`).
Prices are USD excluding VAT, single user, as listed on 15 Dec. Only vendor-recorded, properly licensed packs; nothing ripped.

| # | Item | Lane |
| --- | --- | --- |
| SND1 | **Closed for now (Vincent, 22 Dec: "we are buying no sound libraries for now"); see S83, built 22 Dec.** The research stays for later. Buy lists: recommended list about $1,140 to $1,300, or budget list $243.70 (tables below). Nobody buys or makes accounts but Vincent. BOOM sells to commercial customers only | owner |
| SND2 | **Ship bought sounds sealed, never as loose files in `dist/`.** A browser build lets players download every audio file. Sound Ideas, Soundsnap and the Unity store require that players cannot extract the raw sounds; A Sound Effect and BOOM forbid use "in the clear" or as accessible stems. Pack and encrypt bought audio and decode it into memory at load, the way the Mixamo clips are sealed; keep raw WAVs out of the repo; log each pack in `assets/sfx/credits.json`. Our own, ElevenLabs and CC0 sounds can stay loose. Needed before the first bought sound ships | core |

**Recommended list (about $1,140 to $1,300; BOOM edition prices show only in the cart):**

| Pick | Why | Price | Listen |
| --- | --- | --- | --- |
| BOOM Library Tactical Guns, Bundle | Only top-tier set with our Eastern-bloc guns: AK-47, PKM, SVD, Saiga-12, Skorpion, AKS-74U handling; 8 mic positions, 0 to 100 m | $269 | [Designed MP3](https://assets.boomlibrary.com/mp3/boom-library-tactical-guns-designed-demo-910e5ecf.mp3), [CK MP3](https://assets.boomlibrary.com/mp3/boom-library-tactical-guns-construction-kit-demo-78dd4594.mp3), [video](https://www.youtube.com/watch?v=_RjXNpYYLLY) |
| BOOM Library Silencers, Designed | Suppressed AK-47 and 30 more | $139 | [Designed MP3](https://assets.boomlibrary.com/mp3/boom-library-silencers-designed-demo-067a92b8.mp3), [video](https://www.youtube.com/watch?v=4-P4UkmOPAs) |
| Pole Position Indoor Gun Acoustics | AK47 in a stone hall, cafeteria, catacomb, corridor | $149 | [MP3](https://demos.asoundeffect.com/sc/472318887.mp3) |
| Pole Position Outdoor Gun Acoustics | AK47 on a forest road, valley, container camp | $149 | [MP3](https://demos.asoundeffect.com/sc/472315707.mp3) |
| Flysound AK-74 (Sonniss) | Real AK-74M fired and handled by a Russian military shooter | $43 | [Artlist clip, same name](https://artlist.io/sfx/track/ak-74---rifle-burst-of-shots-2-rounds-close-distance/33808) |
| Diegetix Bullet Impacts | Impacts by surface, body hits, passbys | $35 | [MP3](https://demos.asoundeffect.com/sc/195502901.mp3) |
| BOOM Library Urban Explosions, Designed | Real blasts in an abandoned town, indoor and outdoor | $139 | [Designed MP3](https://assets.boomlibrary.com/mp3/boom-library-urban-explosions-designed-demo-b9728828.mp3), [video](https://www.youtube.com/watch?v=CoGdM20NHoo) |
| The Sound Keeper Cinematic Gore | Bone breaks, flesh tears, blood | $55 | [SoundCloud](https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/222730057) |
| Sonic Moods Tactical Gear Foley (Cubebrush, commercial licence) | Armour walks, runs, crouch, buckles | $25 | no public preview |
| whizbangsound Combat Cloth | Cloth movement layers | $50 | [SoundCloud](https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/778841893) |
| Bluezone Interception Radio Transmission | Static, interference, walkie clicks for radio decode | $20.70 | [Sonniss page player](https://sonniss.com/product/interception-radio-transmission/) |
| Álvaro G. Zorrilla Gun Reflections | Gun tails rolling over forest and valleys | $65 | [video](https://www.youtube.com/watch?v=WHPZxqwLBuE) |

Also worth a listen: Pole Position Warfare 2, real grenades and claymores from a military exercise, price not shown
([MP3](https://demos.asoundeffect.com/sc/1196239615.mp3)).

**Budget list ($243.70):** Flysound AK-74 $43, Diegetix Bullet Impacts $35, Gun Reflections $65, Cinematic Gore $55, Sonic Moods
Tactical Gear $25, Bluezone radio $20.70, plus the free Sonniss GDC bundles and ElevenLabs for gaps. It loses the PKM, SVD and
Saiga, the indoor acoustics and the real explosions. Upgrade path: Tactical Guns first, then the two Pole Position libraries.

## Finished priority sections (all on `beta`, kept for reference)

### Rebel leg stance (P1) (Vincent, 16 Dec)

| # | Item | Lane |
| --- | --- | --- |
| L1 | **Done 16 Dec on beta.** **Rebel legs follow the body** (was the stash list's "hip, knee & foot orientation" and F20): right leg forward with knee and boot facing forward-right, left leg set slightly back and turned slightly out, in line with the rifle and body; knees solved over the boots. Data: `EFC_LOYA_IDLE.stance` in `92b-efc-loya-operator-pose.js` (hips 8°, boots 14° / -24°, boot spots); shared by the operator screen, hideout and raid inventory. Renders: project files `liberation-of-yantis/operator-screen/2026-12-16_p1-leg-fix_*` | operator |

### Operator screen and inventory bugs (top priority 0) (Vincent, 11 Dec)

| # | Bug | Lane |
| --- | --- | --- |
| B1 | **Operator render cropped on the right:** the rebel's render area cuts off at a hard vertical edge, slicing through his right arm and the rifle's muzzle end; the canvas (or its container) is narrower than the model's framing. Screenshot: project file `liberation-of-yantis/operator-screen/2026-12-11_operator-render-cropped-right.png` **Done 16 Dec (beta):** the canvas runs under both side columns with soft edges; the framing still fits the middle column. | operator |
| B2 | **Thin vertical line on the left of the operator render:** a 1 px light line runs top to bottom through the empty dark area left of the rebel (likely a canvas or panel edge, border or seam). Screenshot: `liberation-of-yantis/operator-screen/2026-12-11_operator-render-line-left.png` **Done 16 Dec (beta):** no hard canvas edge left (soft mask), no focus outline round the canvas. | operator |
| B3 | **Done 16 Dec on beta** (c150f3c). **Inventory carry stops at 22 units** (Vincent's screenshot shows 22/70). Should be **35 units on an unleveled character, rising with rebel level**. Lead: the Rigger frame pack has `pack: { cap: 22 }` in `src/efc/20-efc-items.js`; check where the 70 comes from. Screenshot: `liberation-of-yantis/operator-screen/2026-12-11_inventory-cap-22-of-70.png` | stash |

### Aim and difficulty settings (top priority 1) (Vincent, 11 Dec)

Player-facing options in **Settings**, not behind a dev menu. Port first: Claudov already has the parts named below.

| # | Item | How, on the Claudov base | Lane |
| --- | --- | --- | --- |
| A1 | **Hold Shift to steady aim** (done 11 Dec, `76d-efc-steady-aim.js`: the engine's scope breath hold extended to every sight; irons and red dots get 40 % of the scope drift; winded after 4 s until a release) | While aiming down sights, holding Shift (the sprint key, idle during ADS) calms sway and breathing for a few seconds; when the hold runs out the sway comes back stronger until it recovers. Built on the existing sway and breath (`VM.breath`, `EFC_VM_SWAY` in `76-efc-vm-sway.js`, the sight post in `18f-efc-sight-cal.js`), not a new aim model. On by default, can be turned off in Settings (Controls). | workbench (`76`, `18f`) + core (engine hook in `06-weapons.js`, key bind) |
| A2 | **Zoom while steadying** (done 11 Dec: about 1.16x on top of the sight, Settings toggle) | The same hold also zooms in a little on top of the optic's own magnification (`zoom` in the optic stats, `18a`/`18g`), eased in and out. Read as one CoD-style "hold breath and zoom" mechanic; if Vincent meant a separate zoom key, it becomes its own bind. Setting: zoom on hold on/off. | workbench + core |
| A3 | **Done 11 Dec (`95-efc-loya-difficulty.js`).** **AI difficulty presets in Settings: Easy, Casual, Gamer Dad, Skynet 💀** | Claudov's bot table `DIFF` (`07-bots.js`: Recrue, Régulier, Vétéran, 15 knobs each, read through `botDiff()` and `Settings.difficulty`) becomes the four presets: Easy = Recrue, Casual = Régulier, Gamer Dad = Vétéran, Skynet = a new fourth row past Vétéran (the level elite posts already force). The preset picker lives in Settings (Gameplay), with one-line hints like Claudov's `DIFF_HINT`. Elite Wardens keep playing one step above the chosen preset. | core (`07-bots.js`, `09e-menus.js`, `50-efc-ui-menu.js`, `i18n/`) |
| A4 | **Done 11 Dec (same file; test `test-loya-difficulty.mjs`).** **Detailed AI settings** under the presets | A "Custom" panel below the four presets exposes the `DIFF` knobs in plain words: reaction time, aim error and settle time, headshot chance, damage to the player, how many enemies may aim at you at once, grenade use, spotting speed, memory, chase time, turn speed. Changing any slider switches the preset label to Custom; "Reset to preset" restores it. Saved with the other settings. | core |

### Stash updates (top priority 2) (10 Dec)

All done 16 Dec on beta as F16 to F20 (c150f3c, 4434bae).

- **Rotate gun icon on `R`:** when pressing `R` while dragging a gun in the stash/backpack grid, the gun icon itself must rotate 90°, not only its container box. (Sheepdog 9 Dec repeats it: the rotated icon must still fill its box.)
- **Taller weapon equipment slots (3× vertical height):** the weapon slots (`Long rifle`, `Short rifle`) are too small and cause layout/content shift when dragging a rifle into them — give them 3× vertical height so they stay stable.
- **Bigger weapon and item icons (~10% margin):** scale weapon and item icons up so they fill their container nearly edge to edge with roughly 10% margin.
- **Minimal Last of Us scrollbars site-wide:** replace bright browser-native scrollbars (seen on the stash container and elsewhere) with clean, minimal dark Last of Us-style scrollbars across the entire site (game page and island page).
- **Promoted to P1 L1 (16 Dec, done on beta).** **Hideout rebel hip, knee & foot orientation:** the rebel's hips, knees, and feet are currently twisted awkwardly relative to the torso; rotate the pelvis, knees, and boots to follow the three-quarter torso stance naturally (right leg/knee facing forward-right, left leg set slightly back and turned slightly outward in line with the rifle/body, matching ≥90% similarity to Vincent's 10 Dec reference pose). (11 Dec: the inventory rebel render is also low-res and static; make it sharp and alive.)

### Riposte round-start sound removed (Vincent, 12 Dec)

| # | Item | Lane |
| --- | --- | --- |
| R1 | **Done 12 Dec.** **No Riposte round-start sound:** the orchestral "match starts" hit (`st_start`, Riposte's countdown "go") still played when the firing range (and every raid) opened, because LoYa skips the countdown but `cdGo` still fired the sting. Removed the whole round-start sound set in `09y-decompte.js`: the `st_start` sting, the per-second tick and the 3-2-1 radio beep (`cdSound`). Deleted `assets/sfx/series/st_start.mp3` and its `meta.json` entry, its generator in `tools/sfx/series.py` and its line in `tools/dev/audio.js`. The countdown logic itself stays (it releases bots, spawn timers and the clock at the start; LoYa keeps it at 0 s, silent). `st_ready`, `st_capture`, `st_lost` (other engine stings) are untouched. | core |

## 1. Release stance and soft targets

Stealth build: no jam, no submission, no deadline. Vincent decides on a public release later. Soft targets, not gates:
< 50 MB before first frame (18 MB on 9 Dec, `docs/loya/qa/dist-size.md`), < 10 s to playable, >= 45 fps at 1080p, < 1.2 GB,
clean from 1280x720 to 3440x1440. Relative URLs stay good practice (Pages serves under `/liberation-of-yantis/`);
`tools/dev/loya/check-dist.mjs` is advisory now.

## 2. The game loop

Title (Claudov's, retitled) → **Campaign** → the island page (Partisan's campaign map, 8 regions, Occupier control, band, turns,
columns) → pick an operation in a region → game page: **operator screen** (P0-4, P0-1) → Claudov raid on the map the region uses
(Claudov, Khamsin or Simoun; night variant) → extract or die → result written to the save → island page: control drops, region
flips, rebel XP, wounds, perks. Loot goes to Claudov's stash, which is the Resistance stash. Win: capital freed, anthem. Lose: camp
overrun. Range and workbench from the title and from the camp.

## 3. Order of work (replaces the jam day plan)

Order from 21 Dec (Vincent: burndown, `beta` is the working branch). The card list is "Where the work stands" at the top.

1. **Done 21-22 Dec:** the Yantov districts and slice (S56), island belief hooks (YANTIS.md 3, 5, 9), music (S48), Gemini merge.
2. **Done 21 Dec:** S50 part 3, first-action stutter.
3. **Done:** the open Gemini cards (`gemini/ROADMAP.md`).
4. **Done on `beta` (was running 22 Dec):** S62 (`95e7e8cf`, 30 Dec), S65–S72 (22 Dec).
5. **Done on `beta`:** S77–S83, N2, N3 (`08fe4667`, `e83184ca`). Full suite green on `59dfdb8a` (U01 `8cd215fc`, 30 Dec; 416 checks); resolution sweeps updated in G48–G53 (30 Dec).
6. Own-name release (N1, N2, N3 all on `beta`: `eeb53ee`, `08fe4667`, `e83184ca`); promote `beta` to `main` when he says so.
7. Low: S57b.
8. **Last step: full code base review by a Fable model (Vincent, 21 Dec).** A Fable model goes through the whole code base and looks at
   structure, optimisation and bug fixing. **Done 22 Dec:** two bugs fixed
   (4875cd2), override check added (2d59d17), report with five decisions for Vincent.

## 4. Cut list

Out of the demo: multiplayer, lobbies and the online relay (hidden, not deleted; co-op for three is planned as P5, [COOP.md](COOP.md)); Stratus (the other retired maps come back as Yantov districts, S56); omnimovement; weapon
modding beyond the AK-47, M4A1, SIG Spear, SKS, RPK (P0-2b) and StG 44 (S65) (**Note 30 Dec:** superseded by F11 Draco, F23 SAK-21 `0f5ea227` and F25 all 45 range guns `affc366a`, all on `beta`); Bannerlord free travel, lords and diplomacy beyond what Partisan's map already does.
Deferred (no date pressure, Vincent decides when): (1) ~~night variant~~ **done 21 Dec on beta** (`96b-efc-loya-night.js`, `test-loya-night.mjs`): every raid map has a moonlit night, ported from the engine's own (Val-Blanc) and Partisan's night sight rule (hostiles see 0.6 as well, the Marksman's night vision excepted); the island's clock decides it for operations, a Day / Night row for Quick raids, (2) Occupier counter-attacks on the island: **done 22 Dec on beta**, Partisan's system (`island/shared/campaign/territory.js`), one column 24 h after each liberation; the wait is `COUNTER_DELAY`, (3) perks beyond
slow-mo and one more, (4) a third map in the campaign. Never cut: the P0s, the full loop.

## 5. Risks

| Risk | Mitigation |
| --- | --- |
| Size: `dist/` is 127 MB | Soft target only: first frame is 18 MB; lazy-load per map, trim unused `showcase/` files. |
| Sealed Mixamo clips need `EFC_ANIM_KEY` | Vincent adds the secret to this repo; without it soldiers use procedural poses. |
| Two pages (island, game) with different three.js versions | Each page vendors its own; they share only `localStorage` (BRIDGE.md). |
| Several agents (Claude, Gemini) on one repo | Read new non-Claude commits before each task; lanes in `LANES.md`; main moves only from beta. |
