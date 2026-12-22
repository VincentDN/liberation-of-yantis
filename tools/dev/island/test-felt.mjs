// W107: what a raid does is felt on the island beyond who won (island/loya/felt.js): a silenced place gets no men and sends no column for a day,
// burnt armour misses the next fight there, a raid without an alarm draws less heat; a freed place forgets it; older results and saves are as before.
// The rules only: no page, no browser. Usage: node tools/dev/island/test-felt.mjs
import './pp.mjs';
import assert from 'node:assert/strict';
const store = {};
globalThis.localStorage = {getItem: k => store[k] ?? null, setItem: (k, v) => void (store[k] = v), removeItem: k => void delete store[k]};
const {newCampaign, normalize} = await import('pp/shared/campaign/state.js');
const {encounterFor, settlementSource, readResults, sourceFor} = await import('pp/shared/campaign/contacts.js');
const {deploy, settleAbandoned} = await import('pp/shared/campaign/encounter.js');
const {arrive} = await import('pp/shared/campaign/convoys.js');
const {stepTerritory, counterDue} = await import('pp/shared/campaign/territory.js');
const {buildNav} = await import('pp/shared/campaign/nav.js');
const {byId, SETTLEMENTS} = await import('pp/map/island.js');
const {opFor, takeResult} = await import('pp/loya/bridge.js');
const {FELT, burntAt, isSilent, silentUntil} = await import('pp/loya/felt.js');
const nav = buildNav(), hours = c => c.world.clock.day * 24 + c.world.clock.hour;
const later = (c, h) => { c.world.clock.hour += h; while (c.world.clock.hour >= 24) (c.world.clock.hour -= 24), c.world.clock.day++; };
const fresh = () => { const c = newCampaign({seed: 7}); c.world.heat = 0; return c; };
/** One raid on `id`, settled as the map does it, through a save and a reload. Returns the campaign and the operation the game was given. */
function raid(c, id, result) {
  const s = byId(id);
  for (const f of Object.values(c.band.fighters)) Object.assign(f, {wounded: false, healIn: 0});
  deploy(c, {...encounterFor(c, id, s ? settlementSource(s, c) : sourceFor(c, id)), at: s ? {x: s.x, z: s.z} : {x: 60, z: 60}});
  c.deployment.entered = true;
  const op = opFor(c);
  if (result) { localStorage.setItem('loya-result', JSON.stringify({opId: c.deployment.id, kills: 2, xp: 10, items: [], ...result})); takeResult(c); c = normalize(structuredClone(c)); }
  settleAbandoned(c); readResults(c, {}, {settlements: SETTLEMENTS});
  return [normalize(structuredClone(c)), op];
}
const left = {outcome: 'extracted', objective: {done: false}, losses: 3}, won = {outcome: 'extracted', objective: {done: true}, losses: 9};
const radio = {id: 'radio', done: true, xp: 40}, apc = {id: 'armour', kind: 'apc', done: true, xp: 40};

// heat: quiet, loud, and a result that does not say
for (const [alarm, heat] of [[false, FELT.heat.quiet], [true, FELT.heat.loud], [undefined, FELT.heat.loud]])
  for (const how of [left, won]) assert.equal(raid(fresh(), 'myrtia', {...how, alarm})[0].world.heat, heat, `${alarm}, ${how.objective.done}`);

// the radio: a day without men, whoever brings them, and without headquarters in a raid there
let [c, op] = raid(fresh(), 'myrtia', {...left, extras: [radio, {id: 'home', done: true, xp: 40}]});
assert.equal(op.radioSilent, false); assert.equal(op.armourBurnt, null);
assert.equal(silentUntil(c, 'myrtia'), hours(c) + FELT.radio); assert.equal(c.world.settlements.myrtia.garrison < byId('myrtia').garrison, true);
assert.equal(arrive(c, 'fuel-convoy', 'to'), null, 'men came to a place that could not ask');
let again = raid(structuredClone(c), 'myrtia', left);
assert.equal(again[1].radioSilent, true); assert.equal(silentUntil(again[0], 'myrtia'), silentUntil(c, 'myrtia'), 'a raid that found it dead does not make the day longer');
assert.equal(raid(structuredClone(c), 'agia-marina', left)[1].radioSilent, false, 'another place still calls');
later(c, FELT.radio); assert.equal(isSilent(c, 'myrtia'), false); assert.ok(arrive(c, 'fuel-convoy', 'to')?.added > 0, 'after the day they come again');
assert.equal(raid(fresh(), 'myrtia', {...left, outcome: 'killed', extras: [radio]})[0].world.felt.myrtia.silent > 0, true, 'silenced is silenced, also when you fall');
assert.equal(raid(fresh(), 'myrtia', {...left, extras: [{...radio, done: false, xp: 0}]})[0].world.felt.myrtia, undefined);

// the column: it leaves from another place, or waits until one can hear the order; the report knows the hour
const march = (...quiet) => {
  const k = fresh(), t = hours(k);
  k.world.settlements.korfos = {owner: 'resistance', garrison: 0, militia: 0, taken: 1, counterAt: t + 1};
  for (const id of quiet) k.world.felt[id] = {silent: t + FELT.radio};
  const due = counterDue(k, 'korfos');
  for (let h = 0; h < 40; h++) { later(k, 1); if (stepTerritory(k, {dt: 1, nav, party: {x: 9999, z: 9999}}).some(e => e.kind === 'out')) return {from: k.world.counterattacks.korfos.from, after: hours(k) - t, due: due - t}; }
  return null;
};
const usual = march(), other = march(usual.from), all = march(...SETTLEMENTS.map(s => s.id));
assert.equal(usual.after, usual.due); assert.notEqual(other.from, usual.from); assert.equal(other.after, usual.after);
assert.equal(all.after, FELT.radio, 'every radio dead: nobody marches that day'); assert.equal(all.due, all.after, 'the report tells the hour it will be');

// armour: gone for one fight there, also in one that is walked out of
[c] = raid(fresh(), 'agia-marina', {...left, extras: [apc]});
assert.equal(burntAt(c, 'agia-marina'), 'APC');
assert.equal(raid(structuredClone(c), 'myrtia', left)[0].world.felt['agia-marina'].burnt, 'APC', 'a fight elsewhere does not count');
again = raid(c, 'agia-marina', null); assert.equal(again[1].armourBurnt, 'APC'); assert.equal(burntAt(again[0], 'agia-marina'), null);
assert.equal(raid(again[0], 'agia-marina', left)[1].armourBurnt, null, 'they have another by now');

// a freed place forgets it; a post that stands remembers, one that is gone does not
assert.deepEqual(raid(fresh(), 'myrtia', {...won, extras: [radio, apc]})[0].world.felt, {});
assert.ok(raid(fresh(), 'oros-roadblock', {...left, extras: [radio]})[0].world.felt['oros-roadblock']); assert.deepEqual(raid(fresh(), 'oros-roadblock', {...won, extras: [radio]})[0].world.felt, {});

// saves: an older one has none, broken marks go, a date nobody set does not cut a place off for good
const o = structuredClone(fresh()); delete o.world.felt; assert.deepEqual(normalize(o).world.felt, {});
o.world.felt = {myrtia: {silent: 1e9}, kastro: {burnt: 'tank', fights: 1}, korfos: 5, 'fort-orion': {silent: hours(o) + 3, burnt: 'APC', fights: 99}};
assert.deepEqual(normalize(o).world.felt, {'fort-orion': {silent: hours(o) + 3, burnt: 'APC', fights: FELT.fights}});
console.log('ok: radios, armour and quiet raids are felt on the island');
