// Convoys are ambushed on two roads in turn, Lykos pass and the forest road (contacts.js convoyRoad): the first by its ground, then never the
// same road twice running; one settled on the map without playing it changes nothing; the raid gets a column on the level the card named; a won
// ambush on either road is no captured place. No browser. Usage: node tools/dev/island/test-convoy-road.mjs
import './pp.mjs';
import assert from 'node:assert/strict';
const {newCampaign, normalize} = await import('pp/shared/campaign/state.js');
const {deploy, enter, writeResult, settle} = await import('pp/shared/campaign/encounter.js');
const {encounterFor, fitFighters, passTime} = await import('pp/shared/campaign/contacts.js');
const {toPartisan, opFor} = await import('pp/loya/bridge.js');
globalThis.localStorage ??= {getItem: () => null, setItem() {}, removeItem() {}};

const fight = (c, src, ground, auto) => {
  while (fitFighters(c).length < 2) passTime(c, 6);
  const e = encounterFor(c, src, undefined, {ground});
  deploy(c, e);
  if (auto) c.deployment.resolution = 'auto';
  enter(c, e.id);
  const op = opFor(c);
  assert.equal(op.op, src.includes('convoy') ? 'column' : op.op);
  assert.equal(op.level, e.level);
  const r = toPartisan(c.deployment, {id: e.id, outcome: 'extracted', won: true, kills: 3, spoils: []});
  if (src.includes('convoy')) assert.ok(!r.captured, e.level + ' is not a place');
  writeResult(c, e.id, r);
  settle(c, e.id);
  return e.level;
};
for (const [ground, first] of [['plain', 'convoy'], ['forest', 'forest-road'], ['mountain', 'forest-road']]) {
  let c = newCampaign({id: 'roads', seed: 3});
  const seen = [];
  for (let i = 0; i < 6; i++) {
    seen.push(fight(c, i % 2 ? 'fuel-convoy' : 'supply-convoy', ground));
    fight(c, 'oros-roadblock', 'plain'); // other fights in between do not matter
    c = normalize(JSON.parse(JSON.stringify(c))); // nor does a reload
  }
  assert.equal(seen[0], first);
  for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1], seen.join());
  const next = encounterFor(c, 'supply-convoy').level;
  assert.equal(fight(c, 'supply-convoy', ground, true), next);
  assert.equal(encounterFor(c, 'supply-convoy').level, next, 'a convoy settled on the map does not take the turn');
  console.log(ground, seen.join(' '));
}
console.log('test-convoy-road ok');
