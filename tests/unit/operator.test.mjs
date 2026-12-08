// Unit tests for the operator lane: cosmetics catalogue and looks, loadout swaps with the stash, pose data and the idle clip (no browser).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { useCatalogue, looksFor, cycle, setSlot, sleeveColour, describe } from '../../src/cosmetics.js';
import { kitOf, equip, options, canDeploy } from '../../src/loadout.js';
import { poseTargets, idleClip } from '../../src/rebel.js';
import { newCampaign, stashCount } from '../../src/campaign.js';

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

test('loadout on the campaign stash: kit slots, options and swaps keep items conserved', () => {
  const c = newCampaign(1);
  const mira = c.rebels[0], teo = c.rebels[1];
  assert.equal(kitOf(mira).pockets.length, 4);
  assert.equal(mira.kit.primary.id, 'ak47');
  assert.ok(equip(c, mira.id, 'primary', null), 'unequip');
  assert.equal(mira.kit.primary, null);
  assert.equal(stashCount(c, 'ak47'), 1);
  const ak = options(c, 'primary')[0];
  assert.equal(ak.id, 'ak47');
  assert.ok(equip(c, teo.id, 'primary', ak));
  assert.equal(teo.kit.primary.id, 'ak47');
  assert.equal(stashCount(c, 'ak47'), 0);
  assert.equal(equip(c, teo.id, 'sidearm', options(c, 'pocket')[0]), false, 'a bandage is not a sidearm');
  const before = stashCount(c, 'ammo_762');
  const ammo = options(c, 'pocket').find((s) => s.id === 'ammo_762');
  assert.ok(equip(c, teo.id, 'pocket', ammo));
  assert.equal(stashCount(c, 'ammo_762'), before - 30, 'one pocket takes 30 rounds');
  assert.ok(equip(c, teo.id, 'pocket', null));
  assert.equal(stashCount(c, 'ammo_762'), before);
  assert.ok(!options(c, 'pocket').some((s) => s.id === 'supplies'), 'supplies stay in the camp');
});

test('campaign looks given as indices map onto the catalogue; wounded rebels cannot deploy', () => {
  const c = newCampaign(1);
  const ilka = looksFor(c.rebels[2]);
  assert.equal(ilka.bandana, cat.bandana.filter((i) => i.id !== 'none')[2].id);
  assert.equal(ilka.hat, cat.hat.filter((i) => i.id !== 'none')[0].id);
  assert.equal(looksFor(c.rebels[0]).hat, 'none');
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
