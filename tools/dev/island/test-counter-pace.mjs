// W39: the occupier has one counter-attack out at a time and pauses between them, the pause survives a save, columns stay finite, and the
// raid report names the hour the rules will really use. No page, no browser. Usage: node tools/dev/island/test-counter-pace.mjs
import './pp.mjs';
import assert from 'node:assert/strict';
const {newCampaign, normalize} = await import('pp/shared/campaign/state.js');
const {stepTerritory, counterDue, COUNTER_EVERY, COUNTER_WEARS} = await import('pp/shared/campaign/territory.js');
const {buildNav} = await import('pp/shared/campaign/nav.js');
const nav = buildNav(), OUT = ['marching', 'besieging'], at = c => c.world.clock.day * 24 + c.world.clock.hour;
let c = newCampaign(7);
const start = at(c), freed = ['korfos', 'myrtia', 'agia-marina'];
c.world.counterattacks = {};
freed.forEach((id, i) => (c.world.settlements[id] = {owner: 'resistance', garrison: 0, militia: 0, taken: 1, counterAt: start + 24 + i}));
const due = freed.map(id => counterDue(c, id)), sent = {};
assert.deepEqual(due, [start + 24, start + 24 + COUNTER_EVERY, start + 24 + COUNTER_EVERY * 2 + COUNTER_WEARS], 'the report does not know the queue');
for (let h = 0; h < 24 * 14; h++) {
  c.world.clock.hour++;
  if (c.world.clock.hour >= 24) (c.world.clock.hour -= 24), c.world.clock.day++;
  for (const e of stepTerritory(c, {dt: 40 / 24, nav, party: {x: 9999, z: 9999}})) if (e.kind === 'out') sent[e.target] = at(c);
  const live = Object.values(c.world.counterattacks).filter(a => OUT.includes(a.state));
  assert.ok(live.length <= 1, `${live.length} columns out at once`);
  if (live[0]?.state === 'besieging') live[0].state = 'defeated'; // the band holds every place
  c = normalize(structuredClone(c)); // a save and a reload every hour
}
assert.deepEqual(Object.keys(sent), freed, 'not one column for every freed place, the longest free first');
freed.forEach((id, i) => assert.ok(Math.abs(sent[id] - due[i]) <= 1, `${id}: due ${due[i]}, sent ${sent[id]}`));
assert.equal(counterDue(c, 'myrtia'), null, 'a place that held draws a second column');
console.log('ok: one column at a time, every', COUNTER_EVERY, 'hours at most');
