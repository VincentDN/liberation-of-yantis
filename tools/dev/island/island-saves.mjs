// Campaign saves for looking at the island's panels at their fullest: every row, warning and choice that can show at once does.
// Built on the island's own modules, so a save is always one the page would write. Used by island-screens.mjs and its keyboard check.
import './pp.mjs';
globalThis.location ??= {hash: ''};
globalThis.localStorage ??= {getItem: () => null, setItem() {}, removeItem() {}};
const {newCampaign, normalize} = await import('pp/shared/campaign/state.js');
const {createWorld} = await import('pp/shared/campaign/world.js');
const {PARTY_SPOTS, SETTLEMENTS, byId} = await import('pp/map/island.js');
const {deploy} = await import('pp/shared/campaign/encounter.js');
const C = await import('pp/shared/campaign/contacts.js');
const {asScout} = await import('pp/loya/scout.js');
const HOMES = {raiders: PARTY_SPOTS.raiders, 'orion-hunters': PARTY_SPOTS.column};
export const KEY = 'loya-campaign-v1';

const hold = (c, ids) => ids.forEach(id => (c.world.settlements[id] = {owner: 'resistance', garrison: 0, militia: 0, taken: 4, counterAt: 9999}));
const mood = (c, id, v, why) => ((c.world.settlements[id] ||= {}).mood = {v, at: c.world.clock.day * 24 + c.world.clock.hour, why, day: 11});
const dead = (c, name, home, more = {}) => c.band.fallen.push({id: name.toLowerCase(), name, home, homeName: byId(home).name, class: 'insurgent', level: 3, joined: 1, day: 9, hour: 5, place: 'agia-marina', near: false, how: 'left', gun: false, ...more});
const gone = (c, id) => c.world.parties.push({id, state: 'destroyed', day: 11, hour: 0});
const join = (c, id, home) => (c.band.fighters[id] = {class: 'volunteer', xp: 40, wounded: false, healIn: 0, kit: null, name: id, home, homeName: byId(home).name, joined: 6, career: 120});

/** A first morning: the introduction is over, nothing is done yet. */
export function first() {
  const c = newCampaign({seed: 5});
  c.world.openingSeen = true;
  return c;
}
/** The twelfth day of a long war: free places, volunteers, wounded, dead, stolen guns, every mood. `at`: the settlement the band stands beside. */
export function late(at = 'lithia', dx = 6) {
  const c = first(),
    s = byId(at);
  c.world.clock = {day: 12, hour: 10, speed: 0};
  c.world.party = {x: s.x + dx, z: s.z + dx, route: null};
  c.world.heat = 48;
  hold(c, ['korfos', 'myrtia']);
  mood(c, 'agia-marina', 80, 'You beat the occupier away from its doors.');
  mood(c, 'pelekas', 8, 'Ana and Yannis died with you. Nobody has come to tell them.');
  mood(c, 'korfos', 65, 'You held it against the occupier.');
  mood(c, 'myrtia', 25, 'After your fight there the occupier sealed the wells.');
  dead(c, 'Yannis', 'vrisi', {gun: true});
  dead(c, 'Vera', 'lithia', {how: 'all'});
  for (const [n, h] of [['Ana', 'korfos'], ['Luka', 'pelekas'], ['Eleni', 'myrtia'], ['Josip', 'korfos']]) join(c, n, h);
  Object.assign(c.band.fighters.lena, {wounded: true, healIn: 50});
  Object.assign(c.band.fighters.sara, {wounded: true, healIn: 20});
  for (const f of Object.values(c.band.fighters)) f.career = Math.max(f.career || 0, 320);
  c.stash = {ak74: 9, ak74m: 3, smg: 2, svd: 1, hunting: 2, medkit: 4, vest: 3};
  c.arms = {taken: {ak74: 12, smg: 9, svd: 3, hunting: 2}, models: {w_mp5: {kind: 'smg', name: 'MP5', n: 9}, w_ak47: {kind: 'ak74', name: 'AK-47', n: 12}}, carry: null, issue: null};
  for (const id of ['oros-roadblock', 'korfos-checkpoint']) gone(c, id);
  return normalize(JSON.parse(JSON.stringify(c)));
}
/** `late` with the camp found and the raiding party on the march: the longest warning there is. */
export function hunted(at = 'lithia') {
  const c = late(at);
  c.world.campHunt = {state: 'looking', clues: 99.9, told: 2, read: 0, quiet: 0};
  const w = createWorld(c, {hunters: HOMES});
  for (let i = 0; i < 9000 && c.world.campHunt.state !== 'marching'; i++) w.step(0.1);
  if (c.world.campHunt.state !== 'marching') throw new Error('nobody marched on the camp');
  return c;
}
/** A column on its way to Korfos with the band at the other end of the island: it cannot be there in time. `camp`: and the camp is hunted too. */
export function besieged(camp = false) {
  const c = camp ? hunted() : late();
  c.world.settlements.korfos.counterAt = 1;
  c.world.nextCounterAt = 1;
  createWorld(c, {hunters: HOMES}).skip(1);
  if (c.world.counterattacks.korfos?.state !== 'marching') throw new Error('no column marched on Korfos');
  return c;
}
/** A column on its way to Korfos and the band already there, with the time to dig in (W70). `done`: it has. */
export function digging(done = false) {
  const c = besieged(),
    s = byId('korfos');
  c.world.party = {x: s.x, z: s.z, route: null};
  c.world.hunters = {};
  if (done) c.world.counterattacks.korfos.prepared = true;
  return c;
}
/** The same column at the gates, the band in the place. */
export function atTheGates() {
  const c = digging(true),
    s = byId('korfos');
  Object.assign(c.world.counterattacks.korfos, {x: s.x + 3, z: s.z, route: null});
  return c;
}
/** Something of every kind in the stash for a fighter's raid gear (W100), the longest names among it. */
export function geared() {
  const c = late();
  Object.assign(c.stash, {plates: 2, helmet: 2, scope: 2, suppressor: 2, bipod: 1, shotgun: 1, pkm: 1});
  return c;
}
/** The band stands before Yantov, two districts free, every other place too: the choice of a district and the volunteers from every free place. */
export function yantov() {
  const c = late('kastro', 8);
  hold(c, ['korfos', 'myrtia', 'agia-marina', 'fort-orion', 'pelekas']);
  c.world.settlements.kastro = {districts: ['harbour', 'station'], garrison: 20};
  return c;
}
/** The same, an hour after the second district: it must be held before the next (CITY_RULE.hours). */
export function yantovHeld() {
  const c = yantov();
  c.world.settlements.kastro.holdUntil = c.world.clock.day * 24 + c.world.clock.hour + 23;
  return c;
}
/** Hunters have caught the band at its camp. `hurt`: nobody is fit to fight. */
export function caught(hurt = false) {
  const c = late('oros-camp', 3);
  if (hurt) for (const f of Object.values(c.band.fighters)) Object.assign(f, {wounded: true, healIn: 60});
  return c;
}
/** Back from a raid whose report has every row it can have. {save, result} for `loya-campaign-v1` and `loya-result`. `quiet`: nobody raised the alarm (W107). */
export function report(quiet = false) {
  const c = late('fort-orion', 0),
    s = byId('fort-orion');
  c.world.heat = 78;
  c.arms.taken.ak74 = 7;
  mood(c, 'fort-orion', 41, '');
  deploy(c, {...C.encounterFor(c, s.id, C.settlementSource(s, c)), at: {x: s.x, z: s.z}});
  c.deployment.entered = true;
  const gun = (id, name, cat) => ({id, name, kind: 'weapon', cat, value: 4900});
  return {
    save: c,
    result: {
      opId: c.deployment.id, outcome: 'extracted', objective: {done: false}, losses: 14, kills: 6, xp: 460, extras: [{id: 'radio', done: true, xp: 40}, {id: 'home', done: false, xp: 0}, {id: 'armour', kind: 'halftrack', done: true, xp: 40}], items: [],
      spoils: [gun('w_ak47', 'AK-47', 'ar'), gun('w_mp5', 'MP5', 'smg'), {id: 'armor_t2', name: 'x', kind: 'armor', value: 1}, {id: 'loot_x', name: 'Watch', kind: 'loot', value: 9000}],
      allies: {mila: {down: true, kills: 1}, dragan: {down: true, kills: 2}}, fallen: [{id: 'dragan', how: 'left', gun: true}], heard: ['supply-convoy', 'fuel-convoy'], ...(quiet ? {alarm: false} : {}),
    },
  };
}
/** Back from a walk through Marezha where the scout was recognised. */
export function walked() {
  const c = late('agia-marina', 0),
    s = byId('agia-marina');
  c.world.settlements['agia-marina'] = {};
  deploy(c, {...asScout(c, C.encounterFor(c, s.id, C.settlementSource(s, c))), at: {x: s.x, z: s.z}});
  c.deployment.entered = true;
  return {save: c, result: {opId: c.deployment.id, outcome: 'extracted', kills: 0, xp: 50, items: [], spoils: [], scout: {seen: [0, 2, 3], radio: true, ways: ['x2'], burnt: true}}};
}
/** Yantis is free, and `n` people did not live to see it. */
export function free(n) {
  const c = late('kastro', 0);
  hold(c, SETTLEMENTS.filter(s => s.faction !== 'resistance').map(s => s.id));
  c.band.fallen = [];
  const names = 'Konstantinos Vera Yannis Dragomira Luka Eleni Josip Mirela Stavros Ilinca Bojan Anastasia Teodor Marko Vesna Ruza Goran Nadia Pavle Irina Milos Zoran Katya Emil Sofia Andrei Lidija Oleg'.split(' ');
  for (let i = 0; i < n; i++) dead(c, names[i % names.length], ['vrisi', 'lithia', 'agia-marina', 'korfos', 'myrtia'][i % 5], {id: `d${i}`, day: 3 + i, how: i % 4 ? 'left' : 'twice'});
  c.ending = {day: 40, hour: 9, seen: true};
  return c;
}
/** `late` with a loaded gun for everybody, so that a fight can be resolved without playing it. */
export function armed() {
  const c = late(),
    kit = Object.values(c.band.fighters).map(f => f.kit).find(k => k?.primary?.mag?.rounds?.length);
  if (!kit) throw new Error('no fighter with a loaded gun');
  for (const f of Object.values(c.band.fighters)) {
    f.kit = structuredClone(kit);
    f.kit.primary.mag.rounds[0][1] = 60;
  }
  return c;
}
/** A save that cannot be read, with the last good copy beside it or without. {raw}: the storage as it is found. */
export function damaged(copy) {
  const c = late(),
    text = JSON.stringify(c);
  c.saved = Date.UTC(2026, 11, 22, 18, 45);
  return {raw: {[KEY]: text.slice(0, 900), ...(copy ? {[`${KEY}-good`]: JSON.stringify(c)} : {})}};
}
/** The band stands in a place that has something to say. what: 'died' (one of theirs, this week), 'freed' (this week), 'with' or 'afraid'. */
export function voice(id, what) {
  const c = late(id, 0);
  if (byId(id).faction !== 'neutral' || what === 'freed') hold(c, [id]);
  const s = (c.world.settlements[id] ||= {});
  if (what === 'freed') s.taken = 11;
  if (what === 'died') dead(c, 'Konstantinos', id, {day: 11});
  mood(c, id, what === 'afraid' ? 25 : 80, '');
  return c;
}
/** `late` with the saves list full: six own saves plus raid and morning copies. {raw}: localStorage entries. */
export function savesFull(lost = null) {
  const c = late(),
    text = JSON.stringify(c),
    base = Date.UTC(2026, 11, 22, 18, 45);
  const raw = {};
  const list = [];
  const push = (id, kind, name, day, hour, fighters, freed, i) => {
    raw[`${KEY}-save-${id}`] = text;
    list.push({id, kind, name, day, hour, fighters, freed, at: base - i * 3600000});
  };
  for (let i = 0; i < 6; i++) push(`own-${i}`, 'own', 'Saved by you', 12 - i, 10 + i, 12, 2, i);
  push('raid-1', 'raid', 'Before the raid on Marezha', 11, 14, 12, 2, 6);
  push('day-1', 'day', 'Start of day 10', 10, 6, 10, 1, 7);
  if (lost) c.lost = lost;
  raw[KEY] = JSON.stringify(c);
  raw[`${KEY}-saves`] = JSON.stringify(list);
  return {raw};
}
/** A lost campaign with earlier saves available to go back to (island/loya/defeat.js). */
export const defeated = () => savesFull({day: 12, hour: 10, camp: 'oros-camp'});
/** Late in the war at Fort Orion with every other place freed so the encounter is one of the four large battles. */
export function largeBattle() {
  const c = late('fort-orion', 0);
  hold(c, ['korfos', 'myrtia', 'agia-marina', 'pelekas']);
  for (const f of Object.values(c.band.fighters)) f.class = 'veteran';
  return normalize(JSON.parse(JSON.stringify(c)));
}

