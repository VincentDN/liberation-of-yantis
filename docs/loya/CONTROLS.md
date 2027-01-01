# Controls

Default keys, mouse and keyboard. Generated from the game's own key binds by `tools/dev/loya/controls-doc.mjs`; do not edit by hand
(`python3 build.py`, then `node tools/dev/loya/controls-doc.mjs`).

## In a raid and on the firing range

These can be changed in Settings, Controls (except Tab, which the inventory always uses).

| Action | Key | Tap or hold | Where |
| --- | --- | --- | --- |
| Move forward | W | Hold | Raid, range |
| Move back | S | Hold | Raid, range |
| Move left | A | Hold | Raid, range |
| Move right | D | Hold | Raid, range |
| Jump; from prone, come up to a crouch | Space | Tap | Raid, range |
| Sprint; from prone, stand up and run | Left Shift | Hold | Raid, range |
| Steady the aim and zoom in a little | Left Shift | Hold while aiming | Raid, range |
| Crouch; slide when sprinting | Left Ctrl | Hold | Raid, range |
| Crouch or stand; slide when sprinting; from prone, come up to a crouch | C | Tap | Raid, range |
| Go prone | C | Hold | Raid, range |
| Reload | R | Tap | Raid, range |
| Check the magazine | R | Hold | Raid, range |
| Primary weapon | 1 | Tap | Raid, range |
| Listen: enemy radio and speech turn into English, enemies nearby show as outlines | 1 | Hold | Raid, range |
| Secondary weapon | 2 | Tap | Raid, range |
| Swap weapon | Z | Tap | Raid, range |
| Save a friend who is down, or take a dead friend's gun | F | Hold | Raid, range |
| Search a body or crate | F | Hold | Raid, range |
| Cut the enemy radio set without a sound | F | Hold | Raid, range |
| Open a rocket crate, take what is in it | F | Tap | Raid, range |
| Knife stab | F | Tap | Raid, range |
| Keep the knife in hand (with no ally beside you) | F | Hold | Raid, range |
| Orders to your allies: point the mouse at one, then let go | F | Hold | Raid, range |
| Silent takedown, from behind an enemy who has not noticed you | F | Tap | Raid, range |
| On the range: take what you look at, talk to Kaiser Cat, use a board | F | Tap | Raid, range |
| Throw a grenade | G | Tap | Raid, range |
| Cook the grenade, release to throw | G | Hold | Raid, range |
| Inspect the weapon | I | Tap | Raid, range |
| Lean left, tap again to stand up | Q | Tap | Raid, range |
| Lean right, tap again to stand up | E | Tap | Raid, range |
| Use a medical item | H | Hold | Raid, range |
| Weapon safety on or off | U | Tap | Raid, range |
| Next fire mode | B | Tap | Raid, range |
| Open or close the inventory | Tab | Tap | Raid, range |
| Rocket launcher, when you carry one | 3 | Tap | Raid, range |
| Lay a mine from your pack | X | Hold | Raid, range |

These are fixed.

| Action | Key | Tap or hold | Where |
| --- | --- | --- | --- |
| Pick an order while the order menu is open | 1 to 5 | Tap | Raid, range |
| Slow-mo on or off; it drains a bar that refills by itself | T | Tap | Raid, range |
| Look around without turning | Alt | Hold | Raid, range |
| Fire | Left mouse | Tap or hold | Raid, range |
| Aim down sights | Right mouse | Hold | Raid, range |
| Swap weapon | Mouse wheel | Scroll | Raid, range |
| Skip the death view | Space, Enter, F or left mouse | Tap | Raid, range |
| Pause | Esc or P | Tap | Raid, range |
| Developer panel | F12 | Tap | Range |

In Settings, lean can be switched to hold and aim to toggle.

## When several things are in reach

One press of F does one thing, and only that one shows on the screen. The first of these that is possible wins:
a silent takedown, a stab at an enemy right in front of you, a friend who is down, a body or crate, what you look at on the range, the enemy radio set, a rocket crate, orders to your allies, and last the knife itself.

## Inventory and searching

| Action | Key | Tap or hold |
| --- | --- | --- |
| Close | Tab or Esc | Tap |
| Take the selected item | F | Tap, while searching |
| Use quick slot 1 to 9, or put the selected item in it | 1 to 9 | Tap |
| Turn the item you are dragging | R | Tap |
| Pick an item up, then put it down | Enter | Tap |
| Move the item you picked up; with Shift, jump to the next grid | Arrow keys | Tap |
| Move an item to the other side at once | Shift + left mouse, or double click | Click |
| Split a stack in half | Ctrl + drag | Hold |

## Menus and dialogue

| Action | Key | Tap or hold | Where |
| --- | --- | --- | --- |
| Leave the title screen | Any key | Tap | Title |
| Move between entries | Arrow keys or Tab | Tap | Menus, dialogue with Kaiser Cat |
| Choose | Enter | Tap | Menus, dialogue with Kaiser Cat |
| Back | Esc | Tap | Menus, dialogue with Kaiser Cat |
| Pick an answer | 1 to 5 | Tap | Dialogue with Kaiser Cat |
| Turn the rebel | Drag, or Left and Right arrows | Hold | Operator screen |
| Turn the gun | Drag, or arrow keys | Hold | Workbench |
| Zoom on the gun | Mouse wheel, or + and - | Scroll or tap | Workbench |
| Show the whole gun | Home | Tap | Workbench |
| Zoom on the rebel | Mouse wheel, or Up and Down arrows | Scroll or tap | Operator screen |

## Island map

| Action | Key | Tap or hold |
| --- | --- | --- |
| Move the view | W A S D, arrow keys, or drag | Hold |
| Turn the view | Q and E, or right mouse drag | Hold |
| Zoom | Mouse wheel, + and - | Scroll or tap |
| Stop or start time | Space | Tap |
| Time speed | 1, 2, 3 | Tap |
| Back to your band | F | Tap |
| Party | P | Tap |
| Pick an answer in a village | A to D | Tap |
| Close a panel | Esc | Tap |

## How each system works

The same text is in the game, in Settings, Handbook (`src/efc/88d-efc-loya-handbook.js`: a new system adds one entry there).

### In a raid

- **Winning a place.** The screen names the post you came for. Clear it, then get out alive, and the place is free. Leave early and you keep your loot and experience, but the place stays theirs. Every soldier you kill is missing from its garrison next time.
- **Supply raids.** Take their supply cache. It lies in a crate at a guarded post, and the screen marks it. It is big, so make room in your pack. Go down and it falls beside you, and an ally takes it. Order an ally to move to it and they carry it for you. Get out with it, or with them, and the band unpacks it: a helmet, a trauma kit, grenades and one thing more. The place stays theirs.
- **Extras.** Some goals on the screen are optional: silence their radio, knock out their armour, bring everyone home. They do not decide the fight. Each one you do pays experience, and the raid report says which.
- **Getting out.** Go to a way out and stay there until the count ends. What you carry comes home with you. Die and it stays there.
- **One key for what is in front of you.** F does one thing at a time, and the screen says which. First a silent takedown, then a stab at an enemy in front of you, then a friend who is down, a body or crate, their radio, a rocket crate. With nothing in reach, hold it for orders. With no ally beside you, hold it to keep the knife in hand. To get another action, step away from the first.
- **Searching.** Hold F at a body or a crate. Inside, tap F to take the selected item. Tab opens your own pack.
- **Wounds.** Hold H to use a medical item. You cannot shoot, search or lay a mine meanwhile. Let go and the item stays in your pack.
- **Rounds left.** There is no counter. Hold R to check the magazine, tap it to reload.
- **Slow-mo.** Tap T to slow time, tap again to stop. It drains a bar that refills by itself.

### Fight like an insurgent

- **Silent takedown.** Come up behind an enemy who has not noticed you and tap F. If none of their friends sees it, nobody calls it in.
- **Listening.** Hold 1. Their radio and speech turn into English, enemies nearby show through walls, and you see where their radio set stands. An arrow bottom right points to the nearest way out. A tap still takes your primary weapon.
- **Cutting their radio.** Most places have one radio set. Destroy it and headquarters sends no more squads, mortars or drones for the rest of the raid. Shoot it or blow it up, or hold F beside it to cut it without a sound.
- **Mines.** You find them in crates. Hold X to lay one an arm’s length ahead, and stand still while you do. It goes off under the enemy, on foot or in a vehicle, never under your own side. It does not give away where you are: they search round the mine. The blast can still hurt you.
- **Night, fog and rain.** They see less far in the dark, in fog and in rain. Rain also covers your steps, unless you are both under a roof. A clap of thunder covers a shot or a run for about three seconds: wait for it.
- **Trees and leaves.** If you cannot see through the leaves, neither can they. Shots still go through.
- **Armoured vehicles.** Bullets do little. Three Molotovs burn one out, and smoke blinds its gunner. Or use rockets: take the launcher from a marked crate with F, then 3 brings it up.

### Your people

- **Orders.** Hold F, move the mouse to an order and let go: follow me, move there, attack, cover that way, hold here. The keys 1 to 5 work too. Point at one ally first to tell only that one. The right mouse button closes the menu.
- **What they do by themselves.** They hold their fire until the fight starts. From then on they fire at every enemy they can see. A medic treats you, a machine gunner pins the enemy down, a scout marks enemies and a rocket gunner goes for armed vehicles. Each does what their class can do, and every promotion makes them a little better too: in aim, reloading, toughness or stealth. With an order other than follow, they help only within reach.
- **Engineers.** Tell an engineer to hold, cover or move, and they build sandbags there, then for friends close by, and for you if you stay crouched near them. A sapper also lays mines where the enemy would come from. Told to follow, they take their own mines back. Order one to move to a mine and they lift it, yours too.
- **Grenades, charges and drones.** In a fight, a grenadier lobs grenades over cover, a breacher sends a blast through the wall an enemy hides behind, and a drone pilot kneels and flies a strike drone. A demolitionist or a saboteur sets a charge on a parked armed vehicle or the enemy radio set. Order one to move onto it to be sure, then get clear: it waits for you. A jamming specialist keeps the enemy off the radio for 30 seconds.
- **A friend who is down.** Hold F beside them for five seconds, without moving. They fight on and come home wounded. A second fall in the same raid is final. You can then take their gun home, also with F.
- **Who does not come home.** Leave with a friend still down and they die. If you fall and an ally still stands, everyone who is down is carried home wounded. If nobody stands, one of you dies. Their name goes on the beam at the firing range and in the camp.
- **The camp by the fire.** Walk the camp from the map, whenever you like, wherever the band has made it. Everyone in the band is there, the wounded in bed, with the guns you hold in the rack and a green cloth for every place you freed. It has the weather of the day. Whoever was just hurt has a friend by the bed, and whoever just joined still wears their rucksack. Look at somebody and press F to talk. At the gun rack the same key opens your stash, loadout and workbench, under the beam it reads the names of the dead, and at the map table it takes you back to the island, as M does anywhere. No time passes.
- **Stolen guns.** Guns and kit you carry out of a raid go to the band. They pay for promotions, and promotions bring medics, scouts and heavier weapons. The rebel band screen says where to look for the rare kit a class still needs.
- **Standard issue.** Bring home eight guns of one kind and that kind becomes standard. Promotions no longer use one up, your free loadout carries it, and allies who use that kind carry it too.
- **Volunteers.** A place that is free sends up to three volunteers a week, more when its people are with you and none when its doors are shut. Take the band there to let them join, for one meal each. When you attack Yantov, freed places send fighters of their own, up to five.
- **Large battles.** Late in the war, with two or more places free, some fights bring everybody: Fort Orion, the armoured column, the last battle for Yantov and an attack on a town you hold. Volunteers from the free places fight in squads of their own, and what hits you does half the damage. Volunteers who fall are gone for good. On a slower computer fewer fight at once.
- **Losing the camp.** If the Occupier overruns your camp, half of the stash is gone and the band moves on. If it happens a second time, the war is lost. The game keeps saves before every raid and at the start of every day. You find them in Rebel band, with room for six of your own.

### The Occupier

- **Headquarters answers.** Posts that see you, or fall silent, are reported. Headquarters then sends squads, mortars and drones. Work quietly, leave in time, or cut their radio.
- **Squads that break.** Under heavy fire they keep their heads down. When too many of them fall, the rest run for the next post and fight on from there.
- **The runner.** One man in the garrison wears a pale hooded smock without a vest, a white band around his helmet and an olive bag with a white stripe. When his post is attacked he runs to the next one for help. Stop him on the way and nobody comes. If he gets there, they go to where he last saw you, so move.
- **The radio operator.** One man in the garrison, two in a large one, carries a radio with a tall antenna and an orange tag. When his post is attacked he kneels and calls headquarters, which takes four seconds. Kill him before he is done and nobody comes. With no operator left, headquarters sends no more squads, only mortars and drones. Hold 1 to find him.
- **Their music.** One post plays thin machine music from a small speaker. Follow it and you find that post. When it stops, somebody noticed something, or nobody is left to put the next piece on.
- **The machine gunner.** He wears a dark brown greatcoat with two brass ammunition belts and a large box on his back. When he loses sight of you, he keeps firing at your cover while the others come. Leave by the other side, or shoot when he reloads.
- **The grenadier.** He has a row of big red-tipped grenades across his chest. He has a launcher under his rifle and fires over your cover at the place he last saw you. When you hear the shout or the dull thump, move.
- **They grow with you.** The more you free, the better the soldiers they send. Late in the war, armour stands in some streets.
- **Minefields.** Once they are looking for you, they mine the ways to their posts. Red and white tape and red signs stand round every field, each mine has a blinking light, and it ticks when you are close. Go round, or crouch, move slowly, face a mine and hold X to lift it. It is yours then. The island tells you before a raid that mines are reported, and a field you saw on a walk unarmed is marked on your next raids there. Order a sapper into the field and they lift them all. A grenade clears them too, but everyone hears it.

### On the island

- **Trade.** Every place that is free or independent trades: villages, towns and the fort. Open the rebel band there and offer guns, kit or valuables for supplies. There is no money. Stocks refill each week, and free places give better rates. Your camp has no trader.
- **How the towns feel.** Each place has a mood, in words on the map: doors shut, afraid, watching, with you, ready to rise. Freeing it, holding it, trading and bringing its fighters home warm it. Losing it, leaving it to be punished for your raids and not coming home with news of its dead cool it. A place that is with you hides you, warns you and trades for less. One with its doors shut gives you a place to rest and nothing else. In a town they hold that is ready to rise, two of its people fight beside you.
- **Convoys.** Convoys use two roads, the Lykos pass and the forest road. Ambush one and the next you meet is on the other. A convoy carries what the map says it carries. Stop it and open the crates. The band also brings home what is left in the crates you opened. Burn the truck and half of what is in the closed ones is lost.
- **The Orion patrol.** The patrol from Fort Orion walks the forest road, up one way and down the other. Watch it pass, pick your spot and strike first, or prepare an ambush on the map and let it walk onto your mines. Once it has seen you it stands and fights. If it loses you for long enough, it walks on.
- **Quick raids.** A Quick raid from the main menu gives your lead rebel experience, even when it goes wrong. What you carry out goes to the Resistance stash. No place changes hands.
- **News from their radio.** A call you decode in a raid can name a convoy’s road or a hunting party. Get out alive and that party stays named on the map for a day.
- **What a raid leaves behind.** Silence the radio of a place and for a day it gets no new men, sends no column, and headquarters answers no call from a raid there. Armour you burn is missing from the next fight there. A raid that never raised the alarm draws less than half the heat: cut the radio first, or leave no post without a man to answer. The raid report says each.
- **Rumours.** Once a day local contacts pass on what they heard, in the field log. It is vague and nobody can confirm it, but there is something behind it.
- **Scouting a town unarmed.** By day, one fighter can walk into a place they hold, in plain clothes; in Yantov, into one district. Look at the guard posts and the radio set, find the closed way out, then leave by any edge of town. What you saw is marked on your raids there for three days. Do not run, stare or go where they stand guard: a question mark over a soldier turns red as he gets suspicious. Stay near townspeople: they cover for you, unless the town has shut its doors to you. Known, you have about two seconds to run or fight. A hidden pistol is your choice: 1 draws it and puts it away.
- **Prepared ambushes.** Dig in before an ambush on the map and your people start in place, behind sandbags, with mines laid. The Occupier walks in after half a minute. Let them come.
- **Holding a town.** They come back for what you freed, one place at a time, with at least three days in between. Go there in time and you fight for it in person: hold the square through three waves. With two hours to spare before they arrive, prepare the defence: you then fight with sandbags towards the ways in and mines across two of them. A place that is with you sends three or four of its own to stand beside you, an afraid one nobody. If nobody comes, the town falls.
- **The battle for Yantov.** You can raid the city for supplies at any time. To free it, every other place must be free first. Then take it one district at a time, each a raid of its own. After each one, hold it for a day before you can free the next: until then you can only raid the city for supplies. Win four of the seven and they give up the rest. If they take a town back meanwhile, free it again before you go on. The districts you won stay yours.
- **Your camp.** Hunters who catch you at your camp attack it. Hold it through three waves. Lose and half your stash is gone and the band moves. If nobody is fit to fight, the band can scatter into the hills: up to a third of every kind of thing in the stash stays behind.
- **Caught in the open.** Hunters who catch you anywhere else come at you too. You have thirty seconds to take the high ground nearby, a dune by the sea, the chapel hill in open country or the ridge in the forest, then three waves come up the slopes. Hold it until they give up the chase, or break every wave. Dig in first and you ambush them instead.
- **They look for your camp.** Heat, fights near the camp and places that shut their doors to you put the Occupier on its track. A place near the camp that is with you slows them down, and any place that is with you warns you sooner. You hear of it long before they know. Once they do, a column marches after a day. Be there to fight, stop it on the way, move the camp from Rebel band, or let the column see you and lose it far away. A raid won far away delays it by a day, once. If nobody comes, the camp falls and half the stash is gone.

## Unused in LoYa, left out of Settings

V, 4, 5, 6: picking up a dropped gun and the three kill streaks, from the original engine. Raids and the range have neither.

## Where the rules come from

| Rule | File |
| --- | --- |
| Key binds | `src/08a-binds.js` |
| Key handling | `src/08-player.js` |
| Tap 1 primary weapon, hold 1 listen | `src/efc/78b-efc-loya-listen.js` |
| Hold C prone, tap C up | `src/efc/10-efc-raid-prone.js` |
| Tap R reload, hold R magazine check | `src/efc/10-efc-raid-magcheck.js` |
| Shift steadies the aim | `src/efc/76d-efc-steady-aim.js` |
| T slow-mo | `src/efc/78-efc-slowmo.js` |
| F takedown | `src/efc/10-efc-raid-takedown.js` |
| F search, Tab inventory | `src/efc/50-efc-ui-raid.js` |
| F on the range | `src/efc/66-efc-range.js` |
| Which action F gives when several are in reach | `src/efc/10-efc-loya-use.js` |
| F saves a friend | `src/efc/50-efc-ui-downed.js` |
| F cuts the radio | `src/efc/96d-efc-loya-radio-cut.js` |
| F at a rocket crate, 3 the launcher | `src/efc/97b-efc-loya-rpg.js` |
| F orders | `src/efc/98b-efc-loya-ally-orders.js` |
| How each system works | `src/efc/88d-efc-loya-handbook.js` |
| Hold H medical item | `src/efc/23-efc-vitals.js` |
| Hold X lay a mine | `src/efc/97i-efc-loya-mines.js` |
| Q and E lean | `src/efc/42-efc-lean.js` |
| Alt free look | `src/efc/71-efc-free-look.js` |
| Inventory keys | `src/efc/55-efc-operator.js` |
| Dialogue with Kaiser Cat | `src/efc/66-efc-range-fox-talk.js` |
| F12 developer panel | `src/efc/66-efc-range-debug.js` |
| Operator screen | `src/efc/92-efc-loya-operator.js` |
| Workbench | `src/efc/50c-efc-loya-bench-cam.js` |
| Island map keys | `island/map/map-runtime.js` |
| Island: back to your band | `island/map/travel.js` |
| Island: Party | `island/map/campaign-ui.js` |
| Island: village answers | `island/map/village-dialogue.js` |
