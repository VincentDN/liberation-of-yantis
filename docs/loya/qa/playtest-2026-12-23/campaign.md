# Campaign test: from a new save up to Yantov

23 December 2026. Beta version 0.3.0, build 1b7df576154e, commit a13e5985524f1df406023813eb74ae4e5ab16bef.

Played in Google Chrome on Rocinante, muted, with its own profile. Vincent's save was not touched. Nothing in the game's code was changed.

**How it was played.** The island was played through its own buttons. In most raids a script aimed, shot and walked for me and I looked at pictures, so I cannot judge how hard the fights are or how the shooting feels. Waiting was sped up with a tool. I also moved the band with a tool a few times to save marching (to Vrisi, Khorava and Marezha), raised Velekha's mood to see it rise, and removed the other fighters to test a band of one.

**Result.** The campaign can be played from the first raid to the gates of Yantov without a crash or a dead end. 1 serious bug, 12 medium, the rest small.

## Serious

**1. "Back to the island" before a raid wounds the band.**
On the screen before a raid, "Back to the island" counts as running away. Every fighter you ticked is wounded for a day and the town is punished, even though nobody fought. There is no warning. Reloading the page on that screen does the same.
Repeat: open any raid from the map, then press "Back to the island".
Picture: bug-01-back-to-island-wounds-band.jpg

## Medium

**2. New volunteers join with no gun and no rounds.**
They count as "not supplied", so auto-resolve closes. Opening a volunteer's kit screen once gives them a Mosin and 10 rounds. Their card still says 0 until you close and reopen the band.
Repeat: take a volunteer in Vrisi, look at the card, open the kit, reopen the band.

**3. Rounds for auto-resolve never come back.**
One auto-resolve costs each fighter 8 of 10 rounds. Rest, trade and stolen guns do not give any back, so it works about once per campaign. The message says "8/9 fighters supplied" but not who is missing.
Repeat: auto-resolve one fight, rest 48 hours, try another.

**4. The wrong person is mourned.**
When the fighter you play goes down, the game says "Ivana. Yantis remembers." and "Killed in action", but Ivana is only wounded. Petar, who died for good, gets one small line. A scout who is caught also reads "Killed in action".
Repeat: go down in a raid while an ally is down.

**5. Resting stops a siege.**
Ghoravi would fall "in less than an hour". I rested 24 hours three times, everyone healed, and the siege stood still. Only Play starts the fight, and nothing says so.
Repeat: stand in a besieged town and press Rest 24 h.

**6. No button to start a new campaign.**
Campaign on the main menu always continues the old one. I found no other button, on screen or in the code, except when a save is damaged.

**7. Guns change name on the way home.**
An StG 44, a SCAR-H and two MP7s came back as "2 Submachine gun, 1 AK-74, 1 AK-74M". Two Barrett M82s became "2 Hunting rifle".
Repeat: bring out any gun that is not an AK and compare the two reports.

**8. Convoy ambush: "Take the RPG", but where?**
You can start in a hut facing away from it. Its marker only shows when it is already on your screen.

**9. Recovery raid: your body has no marker.**
The game says "your body is 111 m away", without a direction.

**10. Orders are unreadable in fog.**
White text on white. On a bright sky it is also hard to read. The first order also runs while "Click to play" covers it.

**11. Four guards or ten.**
The guide and the map say four guards hold the Oros roadblock. The attack panel says 10 enemies. The hunters have the same problem: 14 on the map, 8 in the panel.

**12. Fighter cards show keys that do nothing in a raid.**
"Z Take cover", "Z Lob · X Take cover". In a raid Z swaps your weapon, and only allies use these skills, by themselves.

**13. The kit screen shows two different guns.**
Marko has an MP7 "in a raid", but the slot below still shows his Mosin.

## Small

**14.** The screen before freeing Marezha says "Map: Claudov", and Khorava's says "Simoun".
**15.** The fuel convoy keeps leaving from Fort Orion after you freed Fort Orion.
**16.** With an empty loadout, the screen before a raid shows a modern rifle in your hands. You start with a Mosin.
**17.** "Withdraw, leaving a rearguard" has a list without a label, set to your lead rebel. Only a tooltip says what happens to them, and the field reports never mention it.
**18.** Promoting Lena took the MP7 I had given Marko, without a message.
**19.** A lost ambush says "the others got away wounded" when only the lead was. It also says "the raiding party is still out there" next to "no hunters are out yet".
**20.** "24 troops lost" when the camp falls, but no screen shows that you have troops.
**21.** After Khorava fell to the Occupier, the camp warning still said that Khorava sends the hunters the wrong way.
**22.** The island is very dark at night. Land and band are hard to see.
**23.** Text shows through the top and bottom of the band and attack panels when you scroll.
**24.** Attack panels with a large band open already scrolled down, with the first line half hidden.
**25.** Map labels slide under the top bar and the side panels. The opening view hides half the band behind the left panel.
**26.** "Scatter into the hills" says you lose a third of the stash. I lost 7 of 52 items.
**27.** The trade list shows no price per item, only totals.
**28.** "Ambush the convoy" and "Prepare an ambush (2 h)" sound the same. The convoy panel promises 14 enemies, the report counts 8.
**29.** The report after an auto-resolve has a different, much longer layout than the raid report.
**30.** While you are down yourself, the game orders you to go and help Mila.
**31.** The clock keeps running after the band arrives.
**32.** Names differ: the roadblock is titled "Checkpoint", and hunters who catch you on the road are "Hilltop defence". Enemies are "Warden" on the death screen and on bodies, and "Occupier" elsewhere.
**33.** The road up to Oros Camp is drawn in broken pieces, half sunk in the hill.
**34.** The numbers in "Your band" touch the edge of the card.
**35.** Grammar: "a Anti-Armour Gunner", "a Insurgent", "2 Submachine gun", "column fall back".
**36.** Seen once, not on a second try: after a won supply raid on Fort Orion there was no report, and the attack panel was open again.

## One thing to know

You cannot lose the campaign. The lead rebel never dies. With nobody else left, they heal in a day and can go on.

## Played and working

- Opening mission, the introduction, the first-hour steps, perks and promotions
- Raids on the roadblock, Khorava, Fort Orion, Myrtia and Marezha, both to free a place and for supplies
- Supply convoy, fuel convoy and armoured column, with a road charge and with a prepared ambush
- Being caught on the road, leaving a rearguard, scattering into the hills
- Scouting a town, once caught and once successful
- Counter-attacks: Ghoravi held, Khorava and Myrtia lost
- The camp: found by hunters, drawn off by a raid, moved, and fallen while the band was away
- Moods: closed markets, Khorava's people fighting beside you, Velekha rising by itself
- Trade, volunteers, telling a family about a death, auto-resolve
- Resuming: reloading the map, going through the main menu, closing the tab in the middle of a raid

## Not covered

- Yantov, the ending, and town and camp defences in depth (other testers had these)
- Sound, because everything was muted
- How the shooting feels by hand, and difficulty
- The highest levels of Occupier response, beyond containment
- Closing the whole browser and opening it again
- Screen sizes other than 1285 x 728

## Pictures

- bug-01-back-to-island-wounds-band.jpg: number 1
- pictures-1-band-and-menu.jpg: numbers 2 to 6
- pictures-2-raids.jpg: numbers 7 to 10 and 14
- pictures-3-island.jpg: numbers 11 to 13, 17, 19, 22 and 23
