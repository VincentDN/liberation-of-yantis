/* LoYa handbook (GREATEST.md W40): what every system does and which key it is on, in Settings, Handbook, from the main menu and from the
   pause menu. The same entries write the second half of docs/loya/CONTROLS.md (tools/dev/loya/controls-doc.mjs).
   A new system adds one entry: { group, title, text }, a few plain sentences, with keys written as {bind id} (08a-binds.js) or {=T} for a
   fixed key, so a changed key shows as the player set it. campaign: true leaves it out of the public slice, which has no island.
   From another file: EFC_HANDBOOK.push({ ... }). Groups show in EFC_HB_GROUPS order. */
const EFC_HB_GROUPS = ['In a raid', 'Fight like an insurgent', 'Your people', 'The Occupier', 'On the island'];
const EFC_HANDBOOK = [
  { group: 'In a raid', title: 'Winning a place', campaign: true, text: 'The screen names the post you came for. Clear it, then get out alive, and the place is free. Leave early and you keep your loot and experience, but the place stays theirs. Every soldier you kill is missing from its garrison next time.' },
  { group: 'In a raid', title: 'Supply raids', campaign: true, text: 'Take their supply cache. It lies in a crate at a guarded post, and the screen marks it. It is big, so make room in your pack. Go down and it falls beside you, and an ally takes it. Order an ally to move to it and they carry it for you. Get out with it, or with them, and the band unpacks it: a helmet, a trauma kit, grenades and one thing more. The place stays theirs.' },
  { group: 'In a raid', title: 'Extras', campaign: true, text: 'Some goals on the screen are optional: silence their radio, knock out their armour, bring everyone home. They do not decide the fight. Each one you do pays experience, and the raid report says which.' },
  { group: 'In a raid', title: 'Getting out', text: 'Go to a way out and stay there until the count ends. What you carry comes home with you. Die and it stays there.' },
  { group: 'In a raid', title: 'One key for what is in front of you', text: '{knife} does one thing at a time, and the screen says which. First a silent takedown, then a stab at an enemy in front of you, then a friend who is down, a body or crate, their radio, a rocket crate. With nothing in reach, hold it for orders. With no ally beside you, hold it to keep the knife in hand. To get another action, step away from the first.' },
  { group: 'In a raid', title: 'Searching', text: 'Hold {knife} at a body or a crate. Inside, tap {knife} to take the selected item. {=Tab} opens your own pack.' },
  { group: 'In a raid', title: 'Wounds', text: 'Hold {heal} to use a medical item. You cannot shoot, search or lay a mine meanwhile. Let go and the item stays in your pack.' },
  { group: 'In a raid', title: 'Rounds left', text: 'There is no counter. Hold {reload} to check the magazine, tap it to reload.' },
  { group: 'In a raid', title: 'Slow-mo', text: 'Tap {=T} to slow time, tap again to stop. It drains a bar that refills by itself.' },

  { group: 'Fight like an insurgent', title: 'Silent takedown', text: 'Come up behind an enemy who has not noticed you and tap {knife}. If none of their friends sees it, nobody calls it in.' },
  { group: 'Fight like an insurgent', title: 'Listening', text: 'Hold {w1}. Their radio and speech turn into English, enemies nearby show through walls, and you see where their radio set stands. A tap still takes your primary weapon.' },
  { group: 'Fight like an insurgent', title: 'Cutting their radio', text: 'Most places have one radio set. Destroy it and headquarters sends no more squads, mortars or drones for the rest of the raid. Shoot it or blow it up, or hold {knife} beside it to cut it without a sound.' },
  { group: 'Fight like an insurgent', title: 'Mines', text: 'You find them in crates. Hold {mine} to lay one an arm’s length ahead, and stand still while you do. It goes off under the enemy, on foot or in a vehicle, never under your own side. The blast can still hurt you.' },
  { group: 'Fight like an insurgent', title: 'Night, fog and rain', text: 'They see less far in the dark, in fog and in rain. Rain also covers your steps, unless you are both under a roof. A clap of thunder covers a shot or a run for about three seconds: wait for it.' },
  { group: 'Fight like an insurgent', title: 'Trees and leaves', text: 'If you cannot see through the leaves, neither can they. Shots still go through.' },
  { group: 'Fight like an insurgent', title: 'Armoured vehicles', text: 'Bullets do little. Three Molotovs burn one out, and smoke blinds its gunner. Or use rockets: take the launcher from a marked crate with {knife}, then {w3} brings it up.' },

  { group: 'Your people', title: 'Orders', text: 'Hold {knife}, move the mouse to an order and let go: follow me, move there, attack, cover that way, hold here. The keys 1 to 5 work too. Point at one ally first to tell only that one. The right mouse button closes the menu.' },
  { group: 'Your people', title: 'What they do by themselves', campaign: true, text: 'They hold their fire until the fight starts. A medic treats you, a machine gunner pins the enemy down, a scout marks enemies and a rocket gunner goes for armed vehicles. Each does what their class can do, and every promotion makes them a little better too: in aim, reloading, toughness or stealth. With an order other than follow, they help only within reach.' },
  { group: 'Your people', title: 'Engineers', campaign: true, text: 'Tell an engineer to hold, cover or move, and they build sandbags there, then for friends close by, and for you if you stay crouched near them. A sapper also lays mines where the enemy would come from. Told to follow, they take their own mines back. Order one to move to a mine and they lift it, yours too.' },
  { group: 'Your people', title: 'Grenades, charges and drones', campaign: true, text: 'In a fight, a grenadier lobs grenades over cover, a breacher sends a blast through the wall an enemy hides behind, and a drone pilot kneels and flies a strike drone. A demolitionist or a saboteur sets a charge on a parked armed vehicle or the enemy radio set. Order one to move onto it to be sure, then get clear: it waits for you. A jamming specialist keeps the enemy off the radio for 30 seconds.' },
  { group: 'Your people', title: 'A friend who is down', campaign: true, text: 'Hold {knife} beside them for five seconds, without moving. They fight on and come home wounded. A second fall in the same raid is final. You can then take their gun home, also with {knife}.' },
  { group: 'Your people', title: 'Who does not come home', campaign: true, text: 'Leave with a friend still down and they die. If you fall and an ally still stands, everyone who is down is carried home wounded. If nobody stands, one of you dies. Their name goes on the beam at the firing range and in the camp.' },
  { group: 'Your people', title: 'The camp by the fire', campaign: true, text: 'Walk the camp from the map, whenever you like, wherever the band has made it. Everyone in the band is there, the wounded in bed, with the guns you hold in the rack and a green cloth for every place you freed. It has the weather of the day. Whoever was just hurt has a friend by the bed, and whoever just joined still wears their rucksack. Look at somebody and press {knife} to talk. No time passes, and {=M} brings you back to the map.' },
  { group: 'Your people', title: 'Stolen guns', campaign: true, text: 'Guns and kit you carry out of a raid go to the band. They pay for promotions, and promotions bring medics, scouts and heavier weapons. The rebel band screen says where to look for the rare kit a class still needs.' },
  { group: 'Your people', title: 'Standard issue', campaign: true, text: 'Bring home eight guns of one kind and that kind becomes standard. Promotions no longer use one up, your free loadout carries it, and allies who use that kind carry it too.' },
  { group: 'Your people', title: 'Volunteers', campaign: true, text: 'A place that is free sends up to three volunteers a week, more when its people are with you and none when its doors are shut. Take the band there to let them join, for one meal each. When you attack Yantov, freed places send fighters of their own, up to five.' },

  { group: 'The Occupier', title: 'Headquarters answers', text: 'Posts that see you, or fall silent, are reported. Headquarters then sends squads, mortars and drones. Work quietly, leave in time, or cut their radio.' },
  { group: 'The Occupier', title: 'Squads that break', text: 'Under heavy fire they keep their heads down. When too many of them fall, the rest run for the next post and fight on from there.' },
  { group: 'The Occupier', title: 'The runner', text: 'One man in the garrison wears a pale hooded smock without a vest, a white band around his helmet and an olive bag with a white stripe. When his post is attacked he runs to the next one for help. Stop him on the way and nobody comes. If he gets there, they go to where he last saw you, so move.' },
  { group: 'The Occupier', title: 'The radio operator', text: 'One man in the garrison, two in a large one, carries a radio with a tall antenna and an orange tag. When his post is attacked he kneels and calls headquarters, which takes four seconds. Kill him before he is done and nobody comes. With no operator left, headquarters sends no more squads, only mortars and drones. Hold {w1} to find him.' },
  { group: 'The Occupier', title: 'Their music', text: 'One post plays thin machine music from a small speaker. Follow it and you find that post. When it stops, somebody noticed something, or nobody is left to put the next piece on.' },
  { group: 'The Occupier', title: 'The machine gunner', text: 'He wears a dark brown greatcoat with two brass ammunition belts and a large box on his back. When he loses sight of you, he keeps firing at your cover while the others come. Leave by the other side, or shoot when he reloads.' },
  { group: 'The Occupier', title: 'The grenadier', text: 'He has a row of big red-tipped grenades across his chest. He has a launcher under his rifle and fires over your cover at the place he last saw you. When you hear the shout or the dull thump, move.' },
  { group: 'The Occupier', title: 'They grow with you', campaign: true, text: 'The more you free, the better the soldiers they send. Late in the war, armour stands in some streets.' },

  { group: 'On the island', title: 'Trade', campaign: true, text: 'Every place that is free or independent trades: villages, towns and the fort. Open the rebel band there and offer guns, kit or valuables for supplies. There is no money. Stocks refill each week, and free places give better rates. Your camp has no trader.' },
  { group: 'On the island', title: 'How the towns feel', campaign: true, text: 'Each place has a mood, in words on the map: doors shut, afraid, watching, with you, ready to rise. Freeing it, holding it, trading and bringing its fighters home warm it. Losing it, leaving it to be punished for your raids and not coming home with news of its dead cool it. A place that is with you hides you, warns you and trades for less. One with its doors shut gives you a place to rest and nothing else. In a town they hold that is ready to rise, two of its people fight beside you.' },
  { group: 'On the island', title: 'Convoys', campaign: true, text: 'Convoys use two roads, the Lykos pass and the forest road. Ambush one and the next you meet is on the other. A convoy carries what the map says it carries. Stop it and open the crates. The band also brings home what is left in the crates you opened. Burn the truck and half of what is in the closed ones is lost.' },
  { group: 'On the island', title: 'The Orion patrol', campaign: true, text: 'The patrol from Fort Orion walks the forest road, up one way and down the other. Watch it pass, pick your spot and strike first, or prepare an ambush on the map and let it walk onto your mines. Once it has seen you it stands and fights. If it loses you for long enough, it walks on.' },
  { group: 'On the island', title: 'Quick raids', campaign: true, text: 'A Quick raid from the main menu gives your lead rebel experience, even when it goes wrong. What you carry out goes to the Resistance stash. No place changes hands.' },
  { group: 'On the island', title: 'News from their radio', campaign: true, text: 'A call you decode in a raid can name a convoy’s road or a hunting party. Get out alive and that party stays named on the map for a day.' },
  { group: 'On the island', title: 'What a raid leaves behind', campaign: true, text: 'Silence the radio of a place and for a day it gets no new men, sends no column, and headquarters answers no call from a raid there. Armour you burn is missing from the next fight there. A raid that never raised the alarm draws less than half the heat: cut the radio first, or leave no post without a man to answer. The raid report says each.' },
  { group: 'On the island', title: 'Rumours', campaign: true, text: 'Once a day local contacts pass on what they heard, in the field log. It is vague and nobody can confirm it, but there is something behind it.' },
  { group: 'On the island', title: 'Scouting a town unarmed', campaign: true, text: 'By day, one fighter can walk into a place they hold, in plain clothes; in Yantov, into one district. Look at the guard posts and the radio set, find the closed way out, then leave by any edge of town. What you saw is marked on your raids there for three days. Do not run, stare or go where they stand guard: a question mark over a soldier turns red as he gets suspicious. Stay near townspeople: they cover for you, unless the town has shut its doors to you. Known, you have about two seconds to run or fight. A hidden pistol is your choice: {w1} draws it and puts it away.' },
  { group: 'On the island', title: 'Prepared ambushes', campaign: true, text: 'Prepare an ambush on the map and your people start in place, behind sandbags, with mines laid. The Occupier walks in after half a minute. Let them come.' },
  { group: 'On the island', title: 'Holding a town', campaign: true, text: 'They come back for what you freed, one place at a time, with at least three days in between. Go there in time and you fight for it in person: hold the square through three waves. With two hours to spare before they arrive, prepare the defence: you then fight with sandbags towards the ways in and mines across two of them. A place that is with you sends three or four of its own to stand beside you, an afraid one nobody. If nobody comes, the town falls.' },
  { group: 'On the island', title: 'The battle for Yantov', campaign: true, text: 'You can raid the city for supplies at any time. To free it, every other place must be free first. Then take it one district at a time, each a raid of its own. After each one, hold it for a day before you can free the next: until then you can only raid the city for supplies. Win four of the seven and they give up the rest. If they take a town back meanwhile, free it again before you go on. The districts you won stay yours.' },
  { group: 'On the island', title: 'Your camp', campaign: true, text: 'Hunters who catch you at your camp attack it. Hold it through three waves. Lose and half your stash is gone and the band moves. If nobody is fit to fight, the band can scatter into the hills: a third of everything stays behind.' },
  { group: 'On the island', title: 'Caught in the open', campaign: true, text: 'Hunters who catch you anywhere else come at you too. You have thirty seconds to take a hilltop, then three waves come up the slopes. Hold it until they give up the chase, or break every wave. Dig in first and you ambush them instead.' },
  { group: 'On the island', title: 'They look for your camp', campaign: true, text: 'Heat, fights near the camp and places that shut their doors to you put the Occupier on its track. A place near the camp that is with you slows them down, and any place that is with you warns you sooner. You hear of it long before they know. Once they do, a column marches after a day. Be there to fight, stop it on the way, move the camp from Rebel band, or let the column see you and lose it far away. A raid won far away delays it by a day, once. If nobody comes, the camp falls and half the stash is gone.' },
];

/* {bind id} or {=fixed key} -> key(label); everything else as it is */
function efcHbText(text, key) {
  return text.replace(/\{(=?)(\w+)\}/g, (m, fixed, id) => key(fixed ? id : keyLabel(bindOf(id))));
}
function efcHbList() { const L = EFC_HANDBOOK.filter((h) => !(EFC_SLICE && h.campaign)); return EFC_HB_GROUPS.map((g) => [g, L.filter((h) => h.group === g)]).filter(([, l]) => l.length); }
let efcHbOpen = ''; // the entry left open
function efcHbDraw(body) {
  for (const [g, list] of efcHbList()) {
    const h = document.createElement('h4'); h.className = 'og'; h.textContent = g; body.appendChild(h);
    for (const it of list) {
      const b = document.createElement('button'), p = document.createElement('p'); b.type = 'button'; b.className = 'efc-hb'; b.textContent = it.title;
      p.className = 'efc-hb-t'; p.innerHTML = efcHbText(esc(it.text), (k) => `<b>${esc(k)}</b>`);
      const set = (on) => { b.setAttribute('aria-expanded', String(on)); p.hidden = !on; };
      set(efcHbOpen === it.title);
      b.addEventListener('click', () => { const on = p.hidden; for (const o of body.querySelectorAll('.efc-hb[aria-expanded="true"]')) { o.setAttribute('aria-expanded', 'false'); o.nextElementSibling.hidden = true; } set(on); efcHbOpen = on ? it.title : ''; sfxUi('click'); if (on) p.scrollIntoView({ block: 'nearest' }); b.scrollIntoView({ block: 'nearest' }); });
      body.append(b, p);
    }
  }
}
if (typeof document !== 'undefined') {
  const st = document.createElement('style');
  st.textContent = `.efc-hb { position: relative; display: block; width: 100%; min-height: var(--hit); padding: 8px 0 8px 22px; background: none; border: 0; border-bottom: 1px solid var(--line); color: var(--paper); font: 600 var(--fs-m)/1.3 var(--hud); text-align: left; cursor: pointer; }
.efc-hb::before { content: ''; position: absolute; left: 2px; top: 50%; width: 8px; height: 8px; margin-top: -4px; border-radius: 50%; background: #1a6b5e; opacity: 0; }
.efc-hb:hover::before, .efc-hb:focus-visible::before, .efc-hb[aria-expanded="true"]::before { opacity: 1; }
.efc-hb:focus-visible, .kbnav .efc-hb:focus, .padnav .efc-hb:focus { outline: none; box-shadow: none; }
.efc-hb-t { margin: 0; padding: 10px max(0px, calc(100% - 68ch)) 16px 22px; color: var(--dim); font-size: var(--fs-m); line-height: 1.5; border-bottom: 1px solid var(--line); }
.efc-hb-t b { padding: 0 .4em; border: 1px solid var(--line); color: var(--paper); font-weight: 700; white-space: nowrap; }`;
  document.head.appendChild(st);
}
OPT_TABS.push(['Handbook', efcHbDraw]);

/* Settings, Controls: the lines say what the keys do here, and the original engine's keys with nothing to do in LoYa are left out */
for (const [id, label] of [['knife', 'Use, search, knife (hold for orders, or to keep the knife in hand)'], ['w1', 'Primary weapon (hold to listen)'], ['reload', 'Reload (hold to check the magazine)'],
  ['crouchT', 'Crouch or stand, slide when sprinting (hold to go prone)'], ['sprint', 'Sprint, steady the aim']]) BIND_DEFS.find((d) => d[0] === id)[2] = label;
for (const id of ['use', 'ks1', 'ks2', 'ks3', 'board']) BIND_DEFS.find((d) => d[0] === id).hide = true;
KEYS_HELP.push(['Tab', 'Inventory'], ['T', 'Slow-mo on or off'], ['Alt', 'Look around without turning (hold)'], ['P', 'Pause']);
