// Writes docs/loya/CONTROLS.md (G37): the default keys, read from the built game's own BIND_DEFS, plus LoYa's tap, hold and fixed-key
// rules from the tables below. Run after python3 build.py: node tools/dev/loya/controls-doc.mjs   (--check: fail if the page is out of date)
// It stops when a bind has no line here, when a rule's source text is gone from its file, and prints every loading tip whose key disagrees.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { openGame, REPO } from '../efc/harness.mjs';

const OUT = path.join(REPO, 'docs/loya/CONTROLS.md');
const RR = 'Raid, range';

/* Every bind of 08a-binds.js: id -> rows [action, how, note]. null: listed in Settings but it does nothing in a raid or on the range. */
const BINDS = {
  fwd: [['Move forward', 'Hold']], back: [['Move back', 'Hold']], left: [['Move left', 'Hold']], right: [['Move right', 'Hold']],
  jump: [['Jump; from prone, come up to a crouch', 'Tap']],
  sprint: [['Sprint; from prone, stand up and run', 'Hold'], ['Steady the aim and zoom in a little', 'Hold while aiming']],
  crouch: [['Crouch; slide when sprinting', 'Hold']],
  crouchT: [['Crouch or stand; slide when sprinting; from prone, come up to a crouch', 'Tap'], ['Go prone', 'Hold']],
  reload: [['Reload', 'Tap'], ['Check the magazine', 'Hold']],
  w1: [['Primary weapon', 'Tap'], ['Listen: enemy radio and speech turn into English, enemies nearby show as outlines', 'Hold']],
  w2: [['Secondary weapon', 'Tap']],
  swap: [['Swap weapon', 'Tap']],
  knife: [['Save a friend who is down, or take a dead friend\'s gun', 'Hold'], ['Search a body or crate', 'Hold'], ['Cut the enemy radio set without a sound', 'Hold'], ['Open a rocket crate, take what is in it', 'Tap'], ['Knife stab', 'Tap'], ['Keep the knife in hand (with no ally beside you)', 'Hold'], ['Orders to your allies: point the mouse at one, then let go', 'Hold'], ['Silent takedown, from behind an enemy who has not noticed you', 'Tap'], ['On the range: take what you look at, talk to Kaiser Cat, use a board', 'Tap']],
  nade: [['Throw a grenade', 'Tap'], ['Cook the grenade, release to throw', 'Hold']],
  inspect: [['Inspect the weapon', 'Tap']],
  leanL: [['Lean left, tap again to stand up', 'Tap']], leanR: [['Lean right, tap again to stand up', 'Tap']],
  heal: [['Use a medical item', 'Hold']],
  mine: [['Lay a mine from your pack', 'Hold']],
  w3: [['Rocket launcher, when you carry one', 'Tap']],
  raidSafety: [['Weapon safety on or off', 'Tap']], raidFireMode: [['Next fire mode', 'Tap']],
  use: null, ks1: null, ks2: null, ks3: null,
  board: [['Open or close the inventory', 'Tap']],
};

/* Keys the game reads directly: they cannot be changed in Settings. [action, key, how, where] */
const FIXED = [
  ['Pick an order while the order menu is open', '1 to 5', 'Tap', RR],
  ['Slow-mo on or off; it drains a bar that refills by itself', 'T', 'Tap', RR],
  ['Look around without turning', 'Alt', 'Hold', RR],
  ['Fire', 'Left mouse', 'Tap or hold', RR],
  ['Aim down sights', 'Right mouse', 'Hold', RR],
  ['Swap weapon', 'Mouse wheel', 'Scroll', RR],
  ['Skip the death view', 'Space, Enter, F or left mouse', 'Tap', RR],
  ['Pause', 'Esc or P', 'Tap', RR],
  ['Developer panel', 'F12', 'Tap', 'Range'],
];
/* Owners of the use key (10-efc-loya-use.js), in words */
const USES = { takedown: 'a silent takedown', stab: 'a stab at an enemy right in front of you', revive: 'a friend who is down', search: 'a body or crate', range: 'what you look at on the range',
  radio: 'the enemy radio set', rocket: 'a rocket crate', orders: 'orders to your allies' };
const INVENTORY = [
  ['Close', 'Tab or Esc', 'Tap'],
  ['Take the selected item', 'F', 'Tap, while searching'],
  ['Use quick slot 1 to 9, or put the selected item in it', '1 to 9', 'Tap'],
  ['Turn the item you are dragging', 'R', 'Tap'],
  ['Pick an item up, then put it down', 'Enter', 'Tap'],
  ['Move the item you picked up; with Shift, jump to the next grid', 'Arrow keys', 'Tap'],
  ['Move an item to the other side at once', 'Shift + left mouse, or double click', 'Click'],
  ['Split a stack in half', 'Ctrl + drag', 'Hold'],
];
const MENUS = [
  ['Leave the title screen', 'Any key', 'Tap', 'Title'],
  ['Move between entries', 'Arrow keys or Tab', 'Tap', 'Menus, dialogue with Kaiser Cat'],
  ['Choose', 'Enter', 'Tap', 'Menus, dialogue with Kaiser Cat'],
  ['Back', 'Esc', 'Tap', 'Menus, dialogue with Kaiser Cat'],
  ['Pick an answer', '1 to 5', 'Tap', 'Dialogue with Kaiser Cat'],
  ['Turn the rebel', 'Drag, or Left and Right arrows', 'Hold', 'Operator screen'],
  ['Turn the gun', 'Drag, or arrow keys', 'Hold', 'Workbench'],
  ['Zoom on the gun', 'Mouse wheel, or + and -', 'Scroll or tap', 'Workbench'],
  ['Show the whole gun', 'Home', 'Tap', 'Workbench'],
  ['Zoom on the rebel', 'Mouse wheel, or Up and Down arrows', 'Scroll or tap', 'Operator screen'],
];
const ISLAND = [
  ['Move the view', 'W A S D, arrow keys, or drag', 'Hold'],
  ['Turn the view', 'Q and E, or right mouse drag', 'Hold'],
  ['Zoom', 'Mouse wheel, + and -', 'Scroll or tap'],
  ['Stop or start time', 'Space', 'Tap'],
  ['Time speed', '1, 2, 3', 'Tap'],
  ['Back to your band', 'F', 'Tap'],
  ['Party', 'P', 'Tap'],
  ['Pick an answer in a village', 'A to D', 'Tap'],
  ['Close a panel', 'Esc', 'Tap'],
];

/* Where each LoYa rule comes from: [rule, file, text that must still be in it]. A changed key or a moved rule stops the script. */
const SOURCES = [
  ['Tap 1 primary weapon, hold 1 listen', 'src/efc/78b-efc-loya-listen.js', 'if (p && !p.held) switchWeapon(0);'],
  ['Hold C prone, tap C up', 'src/efc/10-efc-raid-prone.js', 'C >= EFC_PRONE.hold'],
  ['Tap R reload, hold R magazine check', 'src/efc/10-efc-raid-magcheck.js', 'MATCH.time - check.start < EFC_MAG_CHECK_HOLD'],
  ['Shift steadies the aim', 'src/efc/76d-efc-steady-aim.js', 'KEYS.ShiftLeft'],
  ['T slow-mo', 'src/efc/78-efc-slowmo.js', "key: 'KeyT'"],
  ['F takedown', 'src/efc/10-efc-raid-takedown.js', "keyCanon(e.code) !== 'KeyF'"],
  ['F search, Tab inventory', 'src/efc/50-efc-ui-raid.js', "efcUseIs('search')"],
  ['F on the range', 'src/efc/66-efc-range.js', "efcUseIs('range')"],
  ['Which action F gives when several are in reach', 'src/efc/10-efc-loya-use.js', 'efcUseAdd(id, order, ready)'],
  ['F saves a friend', 'src/efc/50-efc-ui-downed.js', "efcUseIs('revive')"],
  ['F cuts the radio', 'src/efc/96d-efc-loya-radio-cut.js', "efcUseIs('radio')"],
  ['F at a rocket crate, 3 the launcher', 'src/efc/97b-efc-loya-rpg.js', "efcUseIs('rocket')"],
  ['F orders', 'src/efc/98b-efc-loya-ally-orders.js', "efcUseIs('orders')"],
  ['How each system works', 'src/efc/88d-efc-loya-handbook.js', 'const EFC_HANDBOOK'],
  ['Hold H medical item', 'src/efc/23-efc-vitals.js', "keyCanon(e.code) !== 'KeyH'"],
  ['Hold X lay a mine', 'src/efc/97i-efc-loya-mines.js', "key: 'KeyX'"],
  ['Q and E lean', 'src/efc/42-efc-lean.js', 'KEYS.LeanL'],
  ['Alt free look', 'src/efc/71-efc-free-look.js', "event.code !== 'AltLeft'"],
  ['Inventory keys', 'src/efc/55-efc-operator.js', "event.code !== 'KeyR' || !pick?.started"],
  ['Dialogue with Kaiser Cat', 'src/efc/66-efc-range-fox-talk.js', '1-5 pick, arrows and Tab move'],
  ['F12 developer panel', 'src/efc/66-efc-range-debug.js', "e.code === 'F12'"],
  ['Operator screen', 'src/efc/92-efc-loya-operator.js', 'ArrowLeft: 0.3'],
  ['Workbench', 'src/efc/50c-efc-loya-bench-cam.js', 'arrows turn, + and - zoom, Home for the whole gun'],
  ['Island map keys', 'island/map/map-runtime.js', "keys.has('q')"],
  ['Island: back to your band', 'island/map/travel.js', "k === 'f'"],
  ['Island: Party', 'island/map/campaign-ui.js', "e.key.toLowerCase() === 'p'"],
  ['Island: village answers', 'island/map/village-dialogue.js', "'abcd'.indexOf"],
];

/* Loading tips: a topic, and the key(s) a tip about it must name (bind ids, or a fixed key) */
const TIP_TOPICS = [
  [/magazine/i, ['reload']], [/\bprone\b/i, ['crouchT']], [/slow-mo/i, ['=T']], [/patch wounds|\bheal/i, ['heal']], [/fire modes?/i, ['raidFireMode']],
  [/^Search\b/, ['knife']], [/\bsearch fallen\b/i, ['knife']], [/orders/i, ['knife']], [/is down/i, ['knife']], [/lay a mine/i, ['mine']], [/lift (?:one|a mine)/i, ['mine']], [/radio set/i, ['knife']], [/\blean\b/i, ['leanL', 'leanR']], [/\blisten/i, ['w1']], [/steady/i, ['sprint']], [/takedown/i, ['knife']], [/inventory/i, ['board']],
];

for (const [rule, file, text] of SOURCES)
  if (!readFileSync(path.join(REPO, file), 'utf8').includes(text)) throw new Error(`"${rule}": ${file} no longer has \`${text}\`; check the rule, then update the tables in controls-doc.mjs`);

const { browser, page } = await openGame({ noMap: true });
const game = await page.evaluate(() => ({ binds: BIND_DEFS.map(([id]) => ({ id, key: keyLabel(bindDefault(id)) })), tips: EFC_LOYA_TIPS,
  uses: EFC_USE.list.map((u) => u.id), book: EFC_HB_GROUPS.map((g) => [g, EFC_HANDBOOK.filter((h) => h.group === g).map((h) => [h.title, h.text.replace(/\{(=?)(\w+)\}/g, (m, fixed, id) => (fixed ? id : keyLabel(bindDefault(id))))])]) }));
await browser.close();

const key = Object.fromEntries(game.binds.map((b) => [b.id, b.key]));
const missing = game.binds.filter((b) => !(b.id in BINDS)).map((b) => b.id), gone = Object.keys(BINDS).filter((id) => !(id in key));
if (missing.length || gone.length) throw new Error(`BINDS table out of date: no line for [${missing}], no such bind [${gone}]`);

const wordless = game.uses.filter((u) => !USES[u]); if (wordless.length) throw new Error(`USES has no words for ${wordless}`);
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${' --- |'.repeat(head.length)}`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const unused = game.binds.filter((b) => !BINDS[b.id]);
const md = `# Controls

Default keys, mouse and keyboard. Generated from the game's own key binds by \`tools/dev/loya/controls-doc.mjs\`; do not edit by hand
(\`python3 build.py\`, then \`node tools/dev/loya/controls-doc.mjs\`).

## In a raid and on the firing range

These can be changed in Settings, Controls${key.board === 'Tab' ? ' (except Tab, which the inventory always uses)' : ''}.

${table(['Action', 'Key', 'Tap or hold', 'Where'], game.binds.flatMap((b) => (BINDS[b.id] || []).map(([a, how]) => [a, b.key, how, RR])))}

These are fixed.

${table(['Action', 'Key', 'Tap or hold', 'Where'], FIXED)}

In Settings, lean can be switched to hold and aim to toggle.

## When several things are in reach

One press of ${key.knife} does one thing, and only that one shows on the screen. The first of these that is possible wins:
${game.uses.map((u) => USES[u]).join(', ')}, and last the knife itself.

## Inventory and searching

${table(['Action', 'Key', 'Tap or hold'], INVENTORY)}

## Menus and dialogue

${table(['Action', 'Key', 'Tap or hold', 'Where'], MENUS)}

## Island map

${table(['Action', 'Key', 'Tap or hold'], ISLAND)}

## How each system works

The same text is in the game, in Settings, Handbook (\`src/efc/88d-efc-loya-handbook.js\`: a new system adds one entry there).

${game.book.map(([g, l]) => `### ${g}\n\n${l.map(([t, x]) => `- **${t}.** ${x}`).join('\n')}`).join('\n\n')}

## Unused in LoYa, left out of Settings

${unused.map((b) => b.key).join(', ')}: picking up a dropped gun and the three kill streaks, from the original engine. Raids and the range have neither.

## Where the rules come from

${table(['Rule', 'File'], [['Key binds', '`src/08a-binds.js`'], ['Key handling', '`src/08-player.js`'], ...SOURCES.map(([r, f]) => [r, `\`${f}\``])])}
`;

let wrong = 0;
for (const tip of game.tips) {
  const named = [...tip.matchAll(/\b([B-HJ-Z]|Shift|Tab|Alt|Space|[1-9])\b/g)].map((m) => m[1]);
  const topic = TIP_TOPICS.find(([re]) => re.test(tip));
  if (!named.length) continue;
  const want = topic ? topic[1].map((t) => (t[0] === '=' ? t.slice(1) : key[t])) : null;
  if (want && want.length === named.length && want.every((k) => named.some((n) => k.includes(n)))) continue;
  wrong++; console.log(`TIP ${want ? `says ${named.join(', ')}, the game uses ${want.join(', ')}` : 'names a key but has no topic in TIP_TOPICS'}: "${tip}"`);
}
console.log(`${game.tips.length} loading tips read, ${wrong} disagree with the keys`);
if (process.argv.includes('--check')) {
  const same = readFileSync(OUT, 'utf8') === md;
  console.log(same ? 'CONTROLS.md is up to date' : 'CONTROLS.md is out of date: run node tools/dev/loya/controls-doc.mjs');
  process.exit(same && !wrong ? 0 : 1);
}
writeFileSync(OUT, md); console.log(`wrote docs/loya/CONTROLS.md (${game.binds.length} binds)`);
