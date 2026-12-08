// Unit tests for the operator lane: cosmetics catalogue and looks, loadout swaps with the stash, pose data and the idle clip (no browser).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { useCatalogue, looksFor, cycle, setSlot, sleeveColour, describe } from '../../src/cosmetics.js';
import { kitOf, equip, options, stashCounts, canDeploy, POCKETS } from '../../src/loadout.js';
import { poseTargets, idleClip } from '../../src/rebel.js';
import { newCampaign } from '../../src/campaign.js';

const cat = useCatalogue(JSON.parse(readFileSync(new URL('../../data/cosmetics.json', import.meta.url))));
const poses = JSON.parse(readFileSync(new URL('../../data/poses.json', import.meta.url)));

test('P0-1 militia MVP: 3 bandanas, 3 shirts, 3 pants, 2 hats (plus none for bandana and hat)', () => {
  const real = (slot) => cat[slot].filter((i) => i.id !== 'none');
  assert.equal(real('bandana').length, 3);
  assert.equal(real('shirt').length, 3);
  assert.equal(real('pants').length, 3);
  assert.equal(real('hat').length, 2);
  for (const slot of cat.slots) for (const i of real(slot)) assert.match(i.colour, /^#[0-9a-f]{6}$/i, `${slot}:${i.id}`);
  for (const i of [...real('bandana'), ...real('hat')]) assert.ok(i.shape, `${i.id} has a shape`);
});

test('every rebel gets complete looks: saved, else their default, else the first item', () => {
  const l = looksFor({ id: 'r2' });
  assert.deepEqual(Object.keys(l), cat.slots);
  assert.equal(l.hat, 'beanie');
  assert.equal(looksFor({ id: 'r2', looks: { hat: 'boonie', shirt: 'nonsense' } }).hat, 'boonie');
  assert.equal(looksFor({ id: 'r2', looks: { shirt: 'nonsense' } }).shirt, cat.shirt[0].id);
  assert.equal(looksFor({ id: 'r9' }).bandana, 'none');
});

test('cycling wraps both ways; setSlot ignores unknown ids; sleeves follow the shirt', () => {
  const l = looksFor({ id: 'r1' });
  let x = l;
  for (let i = 0; i < cat.shirt.length; i++) x = cycle(x, 'shirt', 1);
  assert.equal(x.shirt, l.shirt);
  assert.equal(cycle(l, 'hat', -1).hat, cat.hat[cat.hat.length - 1].id);
  assert.equal(setSlot(l, 'pants', 'kilt'), l);
  assert.equal(sleeveColour(setSlot(l, 'shirt', 'denim')), cat.shirt.find((s) => s.id === 'denim').colour);
  assert.ok(!describe({ ...l, hat: 'none' }).includes('Bare head'));
});

test('loadout: kit slots, stash options and swaps keep items conserved', () => {
  const c = newCampaign(1);
  c.stash = { ak: 1, ammo: 60, bandage: 3 };
  const r1 = c.rebels[0];
  assert.equal(kitOf(r1).pockets.length, POCKETS);
  assert.deepEqual(options(c, 'primary'), ['ak47']);
  equip(c, r1.id, 'primary', 'ak47');
  assert.equal(r1.kit.primary.id, 'ak47');
  assert.equal(stashCounts(c.stash).ak47 || 0, 0);
  assert.equal(stashCounts(c.stash).mosin, 1, 'the Mosin went back to the stash');
  equip(c, r1.id, 'pocket', 'bandage', 0);
  assert.equal(kitOf(r1).pockets[0], 'bandage');
  assert.equal(stashCounts(c.stash).bandage, 2);
  assert.throws(() => equip(c, r1.id, 'sidearm', 'ak47'), /does not fit/);
  assert.throws(() => equip(c, r1.id, 'primary', 'ak47'), /stash holds no/);
  equip(c, r1.id, 'primary', null);
  assert.equal(r1.kit.primary, null);
});

test('loadout also works with a list stash (weapon instances keep their mods)', () => {
  const c = newCampaign(1);
  c.stash = [{ id: 'ak47', mods: { muzzle: 'brake' } }, 'bandage'];
  equip(c, 'r3', 'primary', 'ak47');
  assert.deepEqual(c.rebels[2].kit.primary.mods, { muzzle: 'brake' });
  assert.equal(c.stash.length, 1);
  assert.equal(canDeploy({ wounded: 2 }), false);
  assert.equal(canDeploy(c.rebels[0]), true);
});

test('P0-4 poses are data: idle, ready and aim cover all 31 bones and put the gun in the right hand', () => {
  for (const name of ['idle', 'ready', 'aim']) {
    const p = poses.poses[name];
    assert.equal(Object.keys(p.bones).length, 31, name);
    assert.equal(p.gun.bone, 'handR');
    for (const b of Object.values(p.bones)) assert.ok(b.rot.every(Number.isFinite));
  }
  assert.ok(poses.gunModels.ak47.scale > 0);
});

test('the idle clip loops: first and last keys match, and it only nudges a few degrees', () => {
  const base = poseTargets(poses.poses.idle);
  const clip = idleClip(base, poses.motion);
  assert.equal(clip.duration, poses.motion.period);
  for (const t of clip.tracks) {
    const k = t.getValueSize(), v = t.values, n = v.length / k;
    for (let j = 0; j < k; j++) assert.ok(Math.abs(v[j] - v[(n - 1) * k + j]) < 1e-5, `${t.name} loops`);
  }
  const chest = clip.tracks.find((t) => t.name === 'chest.quaternion').values;
  const q0 = base.chest.q;
  let worst = 0;
  for (let i = 0; i < chest.length; i += 4) worst = Math.max(worst, 2 * Math.acos(Math.min(1, Math.abs(q0.x * chest[i] + q0.y * chest[i + 1] + q0.z * chest[i + 2] + q0.w * chest[i + 3]))));
  assert.ok(worst > 0 && worst < (3 * Math.PI) / 180, `chest moves ${worst} rad`);
});
