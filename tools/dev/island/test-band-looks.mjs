// Band looks (G39): verifies classLook, wornLook, wornFields, and catalogue slugs in island/shared/campaign/looks.js.
// Usage: node tools/dev/island/test-band-looks.mjs
import './pp.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const {classLook, wornLook, wornFields} = await import('pp/shared/campaign/looks.js');
const {TROOPS} = await import('pp/band/troops.js');
const {createCatalogue} = await import('pp/shared/inventory/catalogue.js');

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const cat = createCatalogue(JSON.parse(fs.readFileSync(path.join(REPO, 'island/convoy/data/inventory-items.json'), 'utf8')));

// 1. classLook returns a copy; mutating it never mutates TROOPS; unknown class returns {}.
for (const cls of Object.keys(TROOPS)) {
  const expected = structuredClone(TROOPS[cls]?.look || {});
  const copy = classLook(cls);
  assert.deepEqual(copy, expected, `classLook(${cls})`);
  copy.hat = 'MUTATED';
  copy.extra = 1;
  assert.deepEqual(TROOPS[cls]?.look || {}, expected, `mutating classLook(${cls}) must not mutate TROOPS`);
  assert.deepEqual(classLook(cls), expected, `second classLook(${cls}) call returns original data`);
}
for (const bad of ['no-such-class', '', undefined]) {
  assert.deepEqual(classLook(bad), {}, `classLook(${String(bad)})`);
}

// 2. wornLook for every helmet/vest in WORN, combined, unknown headgear (cap), unknown vest, and empty/missing kits.
assert.deepEqual(wornLook({headwear: {slug: 'ssh-68-steel-helmet'}}), {hat: 'SimpleHelmet', hatColor: '#4f553e'});
assert.deepEqual(wornLook({headwear: {slug: '6b47-helmet'}}), {hat: 'AdvancedHelmet', hatColor: '#4a503c'});
assert.deepEqual(wornLook({armor: {slug: 'flak-vest'}}), {shell: 'FlakVest', shellColor: '#5f6a4a'});
assert.deepEqual(wornLook({armor: {slug: 'plate-carrier'}}), {shell: 'PlateArmor', shellColor: '#4c5240'});
assert.deepEqual(
  wornLook({headwear: {slug: '6b47-helmet'}, armor: {slug: 'plate-carrier'}}),
  {hat: 'AdvancedHelmet', hatColor: '#4a503c', shell: 'PlateArmor', shellColor: '#4c5240'},
);
assert.deepEqual(wornLook({headwear: {slug: 'beanie-cap'}}), {hat: 'Tuque', hatColor: '#4a5236'});
assert.deepEqual(wornLook({armor: {slug: 'mystery-vest'}}), {});
for (const empty of [{}, null, undefined, {headwear: null, armor: null}]) {
  assert.deepEqual(wornLook(empty), {});
}

// 3. wornFields names only hat and shell.
assert.deepEqual(wornFields({}), []);
assert.deepEqual(wornFields(null), []);
assert.deepEqual(wornFields({armor: {slug: 'mystery-vest'}}), []);
assert.deepEqual(wornFields({headwear: {slug: 'ssh-68-steel-helmet'}}), ['hat']);
assert.deepEqual(wornFields({headwear: {slug: 'beanie-cap'}}), ['hat']);
assert.deepEqual(wornFields({armor: {slug: 'flak-vest'}}), ['shell']);
assert.deepEqual(wornFields({headwear: {slug: '6b47-helmet'}, armor: {slug: 'plate-carrier'}}), ['hat', 'shell']);

// 4. Every slug in WORN still exists in the item catalogue.
const src = fs.readFileSync(path.join(REPO, 'island/shared/campaign/looks.js'), 'utf8');
const m = src.match(/const WORN\s*=\s*\{([\s\S]*?)\};/);
assert.ok(m, 'WORN block found in looks.js');
const slugs = [...m[1].matchAll(/^\s*'([^']+)'\s*:/gm)].map(x => x[1]);
assert.ok(slugs.length >= 4, `expected at least 4 WORN slugs, got ${slugs.length}`);
for (const slug of slugs) {
  assert.ok(cat.has(slug), `catalogue has ${slug}`);
  assert.ok(['headwear', 'armor'].includes(cat.def(slug).kind), `${slug} is headwear or armor`);
}

console.log(`ok   band-looks: classLook copy, wornLook (${slugs.length} WORN + cap/unknown/empty), wornFields, catalogue`);
