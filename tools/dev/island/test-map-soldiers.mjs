// The people on the island map are the people of the raids (W62): the baked bodies hold every default look the game has today and the
// occupiers' kinds, and a fighter gets the body nearest to what the player dressed them in. Pure: node tools/dev/island/test-map-soldiers.mjs
// Fails after a change of the default looks in src/efc/93-efc-loya-cosmetics.js: run tools/dev/island/bake-soldiers.mjs (and --ending) again.
import './pp.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const {NEWCOMERS, NEWCOMER_WOMEN, isWoman} = await import('pp/loya/people.js');
const {bodyFor, common, lookBase, WOMEN} = await import('pp/loya/rebel-looks.js');

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
/** The JSON part of a GLB. */
const glb = f => {
  const b = fs.readFileSync(path.join(REPO, 'island/assets/models', f));
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
};
const bodies = j => j.nodes.filter(n => n.mesh !== undefined).map(n => ({name: n.name, userData: n.extras || {}, tris: j.accessors[j.meshes[n.mesh].primitives[0].indices].count / 3}));

const src = fs.readFileSync(path.join(REPO, 'src/efc/93-efc-loya-cosmetics.js'), 'utf8'), at = src.indexOf('  defaults: {');
const defaults = vm.runInNewContext(`({${src.slice(at, src.indexOf('\n  },', at))}}})`).defaults;
const looks = Object.fromEntries(Object.entries(defaults).filter(([id]) => !/^r[2-9]$/.test(id)));

const rebels = bodies(glb('rebel-militia.glb')), army = bodies(glb('occupier.glb'));
for (const [file, all] of [['rebel-militia.glb', rebels], ['ending-band.glb', bodies(glb('ending-band.glb'))]])
  assert.deepEqual(Object.fromEntries(common(all).map(b => [b.name, b.userData.look])), JSON.parse(JSON.stringify(looks)), `${file} wears the looks of today`);
for (const all of [rebels, bodies(glb('ending-band.glb'))]) assert.deepEqual(all.filter(b => !common(all).includes(b)).map(b => b.name), WOMEN.map(id => `${id}-w`), 'the women have bodies of their own');
assert.deepEqual(army.map(b => b.name), ['grenadier', 'assault', 'sentry', 'smg']);
for (const b of [...rebels, ...army]) assert.ok(b.tris < 7000, `${b.name}: ${b.tris} triangles is too many for the map`);
for (const f of ['rebel-militia.glb', 'occupier.glb']) assert.deepEqual(glb(f).animations.map(a => a.name), ['idle', 'walk']);

assert.equal(bodyFor(rebels, {base: lookBase('player')}), 'r1', 'the lead in their first clothes');
assert.equal(bodyFor(rebels, {base: lookBase('mila')}), 'mila');
assert.equal(bodyFor(rebels, {base: 'mila', look: looks.dragan}), 'dragan', 'dressed as somebody else');
assert.equal(bodyFor(rebels, {base: 'mila', look: {...looks.sara, pants: 'khaki'}}), 'sara', 'the nearest body');
assert.equal(bodyFor(rebels, {base: 'nobody'}), 'r1');
assert.equal(bodyFor(rebels, {id: 'mila', base: 'mila'}), 'mila-w', 'on by default');
assert.equal(bodyFor(rebels, {id: 'mila', base: 'mila'}, false), 'mila', 'with the switch off');
assert.equal(bodyFor(rebels, {id: 'mila', base: 'mila', look: looks.dragan}, true), 'mila-w', 'with the switch on she is herself');
assert.equal(bodyFor(rebels, {id: 'Marko', base: 'mila'}, true), 'mila', 'a volunteer who only borrows her clothes is not');
for (const id of NEWCOMERS) {
  assert.equal(/-w$/.test(bodyFor(rebels, {id, base: lookBase(id)})), NEWCOMER_WOMEN.includes(id), `${id} (W104)`);
  assert.doesNotMatch(bodyFor(rebels, {id, base: lookBase(id)}, false), /-w$/);
}
assert.equal(bodyFor(rebels, {id: 'from-oros', name: 'Ana', base: 'from-oros', look: looks.sara}), 'sara-w', 'in the clothes nearest to hers');
assert.ok(isWoman('Ana 2') && !isWoman('Marko 2'));
console.log('map soldiers ok');
