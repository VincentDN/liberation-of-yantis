# Guns: fewer of them, one AKMS family, and a better workbench (Vincent, 1 Jan 2027)

**FG1 to FG4, ZN1 and ZN7 are built (1 Jan 2027, Vincent's go 15:04 UTC).** WB1 and ZN2 to ZN6 are on hold until he says go. Order and priority of all plans: [ROADMAP.md](ROADMAP.md).

## What was built (1 Jan 2027)

One gun, `w_ak47`, is the **AK Platform**; what is mounted on it names the build, with "AK Platform" in smaller text after it (`18q-efc-loya-ak-platform.js`).

| Build | Parts | Replaces |
| --- | --- | --- |
| AKMS | none | SKS, both vz. 58s |
| Railed AKMS | `ak_railhg`, `ak_pt1`, `ak_rk3`, `ak_dtk1` | AK-74M Zenitco and the other modern rifles |
| Super Heavy AKMS | `ak_rpk` Super Heavy Barrel (RPK mod), `rpk_waffle` Super Heavy Ammo (RPK); with `rpk_dot`, `rpk_brake`, `rpk_fold`, `rpk_grip` it is the RPK in Vincent's picture | both RPKs, Bren, Chauchat |
| Draco | `ak_draco` barrel, `nostock` | Draco |
| AK-15K | `ak_15k` barrel, `ak_polymer`, `drc_stock`, `drc_grip` | AK-15K |

- **Colors (Vincent, 1 Jan, evening):** the Draco's wood is called Pale Wood and is a color for every gun that takes one. The workbench lists the colors as a swatch and a name; the factory one follows the barrel (Draco Pale Wood, AK-15K Black, Super Heavy Sand). The DTK-1 on a Railed AKMS is a part: off, the plain AKMS muzzle is there.
- **Rebuild test:** `test-loya-ak-platform.mjs` holds the RPK, Draco and AK-15K builds against the old models (same triangles, same shape; the sight sits 4.3 mm higher so that it clears the furniture, the magazine is solid).
- **Measured** (`tools/dev/loya/gun-odds.mjs`, all 16 maps): 4.0 guns in containers a raid, of them AKMS 1.8, Draco 0.6, Railed AKMS, M9 and Remington 870 1 in 3 raids each, MP5 and Vector 1 in 6, PPSh 1 in 7,
  StG 44 1 in 13, AK-15K 1 in 16, Barrett M82 1 in 34. No retired gun on any map. Men: 79 % plain AKMS when HQ is calm, 91 % Railed AKMS at full response; elite posts 54 % Railed, 46 % AK-15K. A body drops the very gun it carried.
- **Campaign** (`campaign-sim.mjs`, 12 wars before and after): won as often (92 %), 19 raids became 20, first promotion on day 3 instead of 4.6. A plain AKMS becomes standard issue at 16 taken, other guns still at 8.
- **Claude's picks, not confirmed by Vincent:** the barrel's numbers (a fifth more range, steadier aim), sand on the magazine too, what retired guns turn into, the shares above, half the Marksmen with heavy ammo, the Mosin's scope as a full-screen scope
  with rounds loaded singly, a better gun pays for a lesser one in a promotion, the first target post's leader always carries a Railed AKMS until the first promotion.
- **Every pair of parts on every body** is checked for floating and cutting by `test-loya-gun-combos.mjs` (857 pairs on the AK Platform) and, on the AKMS's own body, `test-loya-ak-combos.mjs`.
- **Not done:** the frame rate on Rocinante (she was asleep).

The plans as they were written follow. Three plans that touch the same files:

| Priority | Plan | Cards |
| --- | --- | --- |
| P1 | Fewer guns in the campaign | FG1 to FG4 |
| P1 | Pan and zoom freely in the workbench | WB1 |
| P2 | Guns and attachments: retire the Zenitco and the RPK, fewer parts a raid, strip, take, name and color | ZN1 to ZN7 |

**Order:** WB1 any time. Then FG1 with ZN1 and ZN7, FG3, FG4, FG2, ZN2. Then ZN3, ZN4, ZN6, ZN5. **Before the RPK goes, photograph it** (the rebuild test, ZN7).

## P1 — Fewer guns in the campaign (Vincent, 1 Jan 2027; built the same day)

> "reduce the amount of weapons in the campaign so there is less loot type dispersement. AKMS family becomes the main gun you find often in various attachments configurations. Low tier
> enemies have basic AK,s higher tier have better gear, naturally"
>
> "take out al the guns on the special table in the firing range, keep the PPSH and MP5 and vektor, reduce sniper rifle to Mosin Nagant (once you get the scope and heavy ammo upgrade) and one
> heavy anti amterial rifle"
>
> (on the guns he had not named, 14:07 Brussels time) "A but make the Draco a normal find, STG44 a rarer find". A was the short list in the table here, with special guns only at the dealer.

Measured before the work on `beta` `ebf62972` with the built game (roadblock and Suburbs, 100 rolls of every container each).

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

### Order of the FG cards, and how they fit the other plans

**FG1 with ZN1 and ZN7 in one go**, for all three swap guns in saves, loot, allies and convoys. Vincent filed ZN1 and ZN7 as P2 and they keep that label; building them along with this P1 card is Claude's proposal. Then FG3, FG4, FG2. Then ZN2, counted for the new list. FG2 is not released before FG4.

| Plan | What changed in it today |
| --- | --- |
| P2 Guns and attachments | ZN1: convoys bring railed AKMS, not M4A1s, and "Modern rifle" is the railed AKMS. ZN2: loose parts only. ZN7: the Bren and Chauchat no longer count as light machine guns, they are gone |
| P2 Black Market Dealer | Its special guns were the seven from the table. Now M4A1, SAK-21, SPAS-12 and the M82 |
| P0 Rifle ammo | No change to its numbers. Marksman rounds then feed only the Mosin and the M82, and rifle rounds nearly everything else |

**Check.** Every old save in `tools/dev/loya/fixtures/`, and one made with all 45 guns in stash, backpack, loadout and fighters' hands: same number of guns, none retired, nothing lost, and a second load changes nothing. 200 rolls on all sixteen
maps: no retired gun in any container, body, convoy, ally or standard issue, and 2 to 3 AKMS in containers. Every class reachable (`test-loya-class-reach`), promotions no later (simulator). Raid odds and load time before and after.
Mosin with and without scope: sight line, clip, allies. 38 test and tool files name a gun that goes and change with it. One sheet of the six AKMS builds and the scoped Mosin for Vincent to judge.

**Claude's picks, for Vincent to overrule:** how often the Draco and StG 44 turn up; what owned guns turn into; the enemy table; mounted parts do not count towards the 1 or 2; the Mosin's numbers; retired guns leave Quick raids and the range too, not only the campaign.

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

**Updated the same day for "Fewer guns in the campaign" (P1, above),** which retires most other guns too. ZN1 and ZN7 are best built together with it, and ZN2 after it. Where this plan still names a retired gun as it is today, that card decides.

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

- **Today:** one Paint setting colors handguard, grip and stock together, on five guns only (AKMS, SKS, RPK, Draco, SAK-21, of which the SKS and RPK retire; `18gb-efc-loya-paint.js`).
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
- **Two steps.** First the AKMS, Draco and SAK-21 (what is left of those five after FG1 and ZN7), all six places. Then the other guns that stay (FG1): added attachments and magazines are pieces of their own on most of them, but
  factory stocks, handguards and grips are often one piece with the gun and have to be cut loose per gun. Where that can't be done cleanly the row is left out.
- **Watch:** guns seen on others and on the ground keep at most seven colors (`GUN_LOOKS.max`, 06) and merge the closest; six colors plus metal and glass can pass that.
  Measure the cost of a higher limit with a full raid of men before raising it. Magazines drawn with the gun's metal on them (18p) must not color the gun.

### ZN7 The RPK goes, its furniture becomes the AKMS's best parts (L)

Both RPKs go: the plain one, and the RPK Custom that enemy machine gunners carry and his picture shows. Model file and credits stay, for the parts use them.

**The card is done when this is true (Vincent):** the gun in his picture, an RPK Custom, can be built on the workbench from an AKMS and is the same gun, but for the two
fixes below. Picture to match: project files, `liberation-of-yantis/zenitco/2027-01-01_vincent-rpk-to-rebuild.png`. The build: Super Heavy Barrel, Super Heavy Ammo,
RPK folding stock, RPK grip, RPK tube red dot, RPK slotted brake, all sand with black metal as they come. It is also there as a ready-made build named "RPK"; that part comes with ZN5, and ZN7 does not wait for it.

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
