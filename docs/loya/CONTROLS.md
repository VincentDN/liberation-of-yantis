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
| Knife stab | F | Tap | Raid, range |
| Keep the knife in hand (with no ally beside you) | F | Hold | Raid, range |
| Orders to your allies: point the mouse at one, then let go | F | Hold | Raid, range |
| Silent takedown, from behind an enemy who has not noticed you | F | Tap | Raid, range |
| Throw a grenade | G | Tap | Raid, range |
| Cook the grenade, release to throw | G | Hold | Raid, range |
| Inspect the weapon | I | Tap | Raid, range |
| Lean left | Q | Hold | Raid, range |
| Lean right | E | Hold | Raid, range |
| Use a medical item | H | Hold | Raid, range |
| Weapon safety on or off | U | Tap | Raid, range |
| Next fire mode | B | Tap | Raid, range |
| Open or close the inventory | Tab | Tap | Raid, range |
| Lay a mine from your pack | X | Hold | Raid, range |

These are fixed. Searching and picking up stay on F even if the knife is moved to another key.

| Action | Key | Tap or hold | Where |
| --- | --- | --- | --- |
| Search a body or crate | F | Hold | Raid, range |
| Take what you look at, talk to Kaiser Cat, use a board | F | Tap | Range |
| Slow-mo on or off; it drains a bar that refills by itself | T | Tap | Raid, range |
| Look around without turning | Alt | Hold | Raid, range |
| Fire | Left mouse | Tap or hold | Raid, range |
| Aim down sights | Right mouse | Hold | Raid, range |
| Swap weapon | Mouse wheel | Scroll | Raid, range |
| Skip the death view | Space, Enter, F or left mouse | Tap | Raid, range |
| Pause | Esc or P | Tap | Raid, range |
| Developer panel | F12 | Tap | Range |

Lean and aim can be switched from hold to toggle in Settings.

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

## Listed in Settings, but unused in LoYa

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
