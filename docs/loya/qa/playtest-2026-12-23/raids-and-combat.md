# Raids and combat: test report, 23 December 2026

Tested on the beta, commit `a13e5985524f1df406023813eb74ae4e5ab16bef` (version 0.3.0, build 1b7df576154e), in Chrome on ROCI, muted.
My part: guns, movement, wounds, enemies, launchers, radio, and every raid map outside Yantov.

23 bugs: 2 serious, 3 medium, 18 small. The game never crashed, and Chrome logged no errors from the game's code.

## Serious

**1. Dropping or unequipping your only gun gives you a loaded M4A1.**
In a raid, press Tab, then UNEQUIP or DROP the only gun. The slots are empty, but your hands hold an M4A1 with 30 + 150 rounds, and key 2 brings an M9 with 15 + 60. Both guns are in your hands; I fired the M4A1. An empty rifle can always be swapped for a full M4A1. If you equip your own gun again after UNEQUIP, it takes over the M4A1's rounds: the Mosin came back with 30 + 150. The two guns do not come home with you. Repeated on Claudov, Oros and Simoun. Picture 01.

**2. The raid ends without a warning, and you lose everything.**
After 20 minutes you are "Missing in action". Nothing appeared on the screen in the last 33 seconds, and I found no warning in the code. The clock is only visible while you hold R, or near a way out. To repeat: stay in a raid until the time is over. I moved the clock forward to 33 seconds, so I did not watch the 20 minutes before that. Picture 02.

## Medium

**3. The bag shows the wrong number of rounds.**
It shows what you had when the kit was last loaded, not what is left. With 2 rounds left, the AKMS still showed 30 + 120. After DROP it lies on the ground as 30 + 120 too, so picking it up probably refills it (I did not get to pick that one up). To repeat: fire most of your rounds, then press Tab. Picture 03.

**4. Text on a bright sky cannot be read.**
The compass, orders and warnings are thin white letters without a dark edge. By day and in fog they disappear. This hides messages you need: "Half-track on the west road", "Stop him within 4 seconds", "Hit the side or the rear". Seen on Claudov, Simoun, Elatos, Oros, Khorava and both convoy maps. Picture 04.

**5. "Extracted" shows the death view behind it.**
Get out alive with full health, and behind the green title the camera lies on the ground with a blood-red screen. Every time, on three maps. Picture 05.

## Small

6. **SPAS-12:** when aiming, your own arm lies across the lower half of the view. Picture 06.
7. **vz. 58 (B):** when aiming, the cover of the gun hides nearly all of the sights. Picture 06.
8. **Gun names that read like file names:** "MCX retro textures", "vz. 58 (A)" and "vz. 58 (B)".
9. **Pistols sit in a slot called "Short rifle".** Picture 07.
10. **Convoys, Lykos pass and forest road:** the list says "Destroy the APC", but the vehicle is a half-track and the game says "Half-track destroyed". Picture 07.
11. **Fort Orion** is called "Kastri outpost" in the order and the list. Picture 07.
12. **Recovery raid:** the prompt at your own body says "Search you". Picture 07.
13. **Claudov** starts you facing a concrete wall one or two metres away. On Simoun, Fort Orion, Lykos and the forest patrol you start facing away from the target. Picture 08.
14. **Holding H with no medical item** does nothing and says nothing.
15. **Mosin picture:** the loadout showed another rifle during my first run. It was correct later. Picture 09.
16. **Bunk bed at Oros:** a soldier seemed to stand inside the bed in the guard hut. Seen once. Picture 09.
17. **The item card** in the bag covers the list and the buttons beside it. Picture 09.
18. **Carried weight** says 0.0 kg with a 4 kg rifle in the slot. It may be meant that way.
19. **Quick raid** says you have nothing to lose. After you die, it says "Everything you carried is lost".
20. **Prompts have two styles:** Search uses the camera letters, Takedown and the rocket crate use a dark box.
21. **Controls list** says to hold Q and E to lean. By default one tap leans and the next tap returns.
22. **"Special forces deployed"** came twice over the radio within ten seconds, word for word.
23. **"Smell that? Thyme. The whole hillside."** is said in Claudov's concrete port.

## What I covered

- **Maps:** Claudov (day, and night in rain), Simoun (day, and night in fog), Elatos (clear, fog, rain), Fort Orion (night), Lykos convoy (rain), forest convoy (day), forest patrol (night, rain), Oros (day), Khorava (fog, and night in rain), Vrisi (night).
- **Guns:** all 44 fire, run empty and reload to the right number. I looked at every sight picture and reload.
- **Movement:** walk, sprint, slide, jump, crouch, prone, crawl, lean, free look, slow-mo until empty, swapping guns with Z, 1, 2 and the wheel.
- **Wounds:** field dressing, letting go halfway, dressing while sprinting, no item left. A headshot kills at once. Downed: a soldier walks up, speaks and shoots you.
- **Close work:** silent takedown, knife in hand, Molotov.
- **Enemies:** Warden, Shield Warden, Grenadier, Marksman, Gunner, Runner and Operator; flashbangs, grenades, mortars, drones, the gunship flying over, and reinforcements.
- **Vehicles:** rocket crate, launcher, and rockets on trucks, half-tracks and an MRAP.
- **Radio:** decoding, the operator's call, killing him in time and too late, cutting the set.
- **Loot and the end of a raid:** bags and bodies, one way out each on Simoun, Khorava and Oros, death, recovery raid, time over.

## How I tested, and what it does not prove

- A helper steered with real keys and mouse. Most fights ran with damage off, so I cannot say if a raid is too hard or too easy.
- I put guns and medical items in hand myself, and placed myself behind the soldier for the takedown.
- I triggered being downed, the drones, the mortars and the gunship myself, and moved the clock forward. How often they come in normal play is not tested.

## Not reached

- The Trauma kit (the game used the dressings first), cooking a grenade, vaulting, fire modes gun by gun.
- Supply cache raids, dragging, turning and splitting items in the bag.
- Destroying the MRAP on the forest road: I wasted rockets on trucks. It worked on Lykos.
- Burning a vehicle with three Molotovs, and an ally jamming a drone.
- The Elatos hilltop defence. That belongs to the runner who tests defences.
- Sound: everything was muted.
