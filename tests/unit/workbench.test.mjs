// Unit tests for AK-47 modding rules: valid builds, fitting from the stash, needs, gun stats and part loot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ATTACHMENTS, SLOTS, DEFAULT_MODS, part, newAk47, normaliseMods, fitPart, removePart, gunStats, ratings, rollPartLoot,
  allPartsStash, lootParts } from '../../src/attachments.js';
import { GUNS } from '../../src/weapons-data.js';

test('every part has a known slot, a unique id and a look; every slot has exactly one default base part', () => {
  const ids = new Set();
  for (const a of ATTACHMENTS) {
    assert.ok(SLOTS.some((s) => s.id === a.slot), a.id);
    assert.ok(!ids.has(a.id), `duplicate ${a.id}`);
    ids.add(a.id);
    assert.ok(a.base || a.weight > 0, `${a.id} needs a loot weight`);
    if (a.look.glb) assert.ok((a.look.seat || a.look.raw) && a.look.node, `${a.id} glb part needs a node and seat`);
  }
  for (const s of SLOTS) assert.equal(part(DEFAULT_MODS[s.id]).slot, s.id);
});

test('the plain AK-47 keeps the base gun numbers', () => {
  const d = gunStats(GUNS.ak47, newAk47().mods);
  for (const k of ['mag', 'reload', 'spread', 'hipSpread', 'ads', 'adsFov']) assert.equal(d[k], GUNS.ak47[k], k);
  assert.deepEqual(d.recoil, GUNS.ak47.recoil);
  assert.equal(d.suppressed, false);
  assert.equal(GUNS.ak47.recoil.pitch, 0.022, 'base def untouched');
});

test('fitting takes the part from the stash and returns the old one', () => {
  let { weapon, stash } = fitPart(newAk47(), { 'muzzle-dtk1': 1, 'muzzle-suppressor': 1 }, 'muzzle-dtk1');
  assert.equal(weapon.mods.muzzle, 'muzzle-dtk1');
  assert.equal(stash['muzzle-dtk1'], undefined);
  ({ weapon, stash } = fitPart(weapon, stash, 'muzzle-suppressor'));
  assert.equal(stash['muzzle-dtk1'], 1, 'DTK-1 back in the stash');
  ({ weapon, stash } = removePart(weapon, stash, 'muzzle'));
  assert.equal(weapon.mods.muzzle, 'muzzle-slant');
  assert.deepEqual(stash, { 'muzzle-dtk1': 1, 'muzzle-suppressor': 1 });
  assert.throws(() => fitPart(weapon, {}, 'optic-eotech'), /not in the stash/);
});

test('a foregrip needs the railed handguard and comes off with it', () => {
  const stash = { 'foregrip-rk1': 1, 'handguard-zenitco': 1 };
  assert.throws(() => fitPart(newAk47(), stash, 'foregrip-rk1'), /needs/);
  let s = fitPart(newAk47(), stash, 'handguard-zenitco');
  s = fitPart(s.weapon, s.stash, 'foregrip-rk1');
  assert.equal(s.weapon.mods.foregrip, 'foregrip-rk1');
  s = removePart(s.weapon, s.stash, 'handguard');
  assert.equal(s.weapon.mods.foregrip, 'foregrip-none');
  assert.deepEqual(s.stash, stash, 'both parts back');
  assert.equal(normaliseMods({ foregrip: 'foregrip-rk1' }).foregrip, 'foregrip-none');
});

test('mods change the numbers the right way', () => {
  const base = gunStats(GUNS.ak47, {});
  const tuned = gunStats(GUNS.ak47, { muzzle: 'muzzle-suppressor', optic: 'optic-eotech', mag: 'mag-drum', stock: 'stock-pt1' });
  assert.equal(tuned.mag, 75);
  assert.ok(tuned.suppressed);
  assert.ok(tuned.recoil.pitch < base.recoil.pitch);
  assert.ok(tuned.reload > base.reload);
  assert.ok(tuned.adsFov < base.adsFov);
  assert.ok(tuned.sightY > base.sightY);
  assert.ok(tuned.muzzleX > base.muzzleX);
  const r = ratings(tuned);
  for (const v of Object.values(r)) assert.ok(v >= 0 && v <= 100);
  assert.ok(ratings(gunStats(GUNS.ak47, { stock: 'stock-none' })).recoil < ratings(base).recoil);
});

test('loot rolls only loot parts, deterministic with a seeded rng', () => {
  let seed = 7;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const a = rollPartLoot(rng, 200);
  assert.equal(a.length, 200);
  for (const id of a) assert.ok(!part(id).base);
  seed = 7;
  assert.deepEqual(rollPartLoot(rng, 200), a);
  assert.ok(new Set(a).size > 10, 'variety');
  assert.ok(Object.keys(allPartsStash()).every((id) => !part(id).base));
  assert.deepEqual(lootParts({ mods: { optic: 'optic-eotech' } }), ['optic-eotech']);
});
