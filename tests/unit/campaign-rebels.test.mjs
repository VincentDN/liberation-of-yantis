// Unit tests for rebels and the stash: stacking, taking, levels, perks, stats and equipping.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newCampaign, stashAdd, stashTake, stashCount, rebelStats, choosePerk, perkPoints, equip } from '../../src/campaign.js';
import { giveXp, levelFor } from '../../src/campaign-rebels.js';

test('stash stacks ammo, keeps weapons unique, takes part of a stack', () => {
  const c = newCampaign(1);
  stashAdd(c, [{ id: 'ammo_762', n: 10 }, { id: 'ak47', mods: {} }, { id: 'ak47', mods: { muzzle: 'dtk' } }, 'att:muzzle-dtk']);
  assert.equal(stashCount(c, 'ammo_762'), 100);
  assert.equal(stashCount(c, 'ak47'), 2);
  assert.deepEqual(stashTake(c, { id: 'ammo_762', n: 30 }), { id: 'ammo_762', n: 30 });
  assert.equal(stashCount(c, 'ammo_762'), 70);
  assert.equal(stashTake(c, 'att:muzzle-dtk').id, 'att:muzzle-dtk');
  assert.equal(stashTake(c, 'att:muzzle-dtk'), null);
  const modded = c.stash.find((s) => s.id === 'ak47' && s.mods.muzzle);
  assert.equal(stashTake(c, modded), modded);
});

test('levels from XP, one perk point per level, three passives change stats', () => {
  assert.equal(levelFor(0), 1);
  assert.equal(levelFor(100), 2);
  assert.equal(levelFor(99999), 10);
  const r = newCampaign(1).rebels[0];
  assert.equal(perkPoints(r), 0);
  assert.equal(choosePerk(r, 'tough'), false);
  giveXp(r, 460);
  assert.equal(r.level, 4);
  assert.equal(perkPoints(r), 3);
  assert.ok(choosePerk(r, 'tough') && choosePerk(r, 'steady') && choosePerk(r, 'mule'));
  assert.equal(choosePerk(r, 'mule'), false);
  const st = rebelStats(r);
  assert.deepEqual({ ...st, slowmo: undefined }, { health: 140, recoil: 0.67, pockets: 6, bleed: 0.7, slowmo: undefined });
  assert.equal(st.slowmo.rank, 0);
});

test('slow-mo costs 2 points a rank, has 3 ranks, and grows burst and recharge', () => {
  const r = newCampaign(1).rebels[0];
  giveXp(r, 100); // level 2: one point
  assert.equal(choosePerk(r, 'slowmo'), false);
  giveXp(r, 150); // level 3: two points
  assert.ok(choosePerk(r, 'slowmo'));
  assert.equal(perkPoints(r), 0);
  assert.deepEqual(rebelStats(r).slowmo, { rank: 1, scale: 0.2, burst: 1.5, recharge: 40 });
  giveXp(r, 99999);
  assert.ok(choosePerk(r, 'slowmo') && choosePerk(r, 'slowmo'));
  assert.equal(choosePerk(r, 'slowmo'), false);
  assert.deepEqual(rebelStats(r).slowmo, { rank: 3, scale: 0.2, burst: 3.5, recharge: 20 });
  assert.ok(choosePerk(r, 'tough') && choosePerk(r, 'steady') && choosePerk(r, 'mule'));
  assert.equal(perkPoints(r), 0); // level 10 buys everything exactly
});

test('equip moves a stash item into a slot and puts the old one back', () => {
  const c = newCampaign(1);
  stashAdd(c, [{ id: 'ak47', mods: {} }]);
  assert.ok(equip(c, 'r2', 'primary', 'ak47'));
  assert.equal(c.rebels[1].kit.primary.id, 'ak47');
  assert.equal(stashCount(c, 'ak47'), 0);
  assert.ok(equip(c, 'r2', 'primary', null));
  assert.equal(stashCount(c, 'ak47'), 1);
  assert.ok(equip(c, 'r2', 'pockets', { id: 'bandage', n: 1 }));
  assert.equal(stashCount(c, 'bandage'), 2);
});

test('free regions send supplies each turn; supplies treat a wounded rebel', async () => {
  const { endTurn, treat } = await import('../../src/campaign.js');
  const c = newCampaign(1);
  c.rebels[0].wounded = 2;
  assert.equal(treat(c, 'r1'), false);
  endTurn(c);
  assert.equal(stashCount(c, 'supplies'), 3);
  assert.ok(treat(c, 'r1'));
  assert.equal(c.rebels[0].wounded, 0);
  assert.equal(stashCount(c, 'supplies'), 0);
});

test('raid loot shapes from the raid lane stack in the stash', () => {
  const c = newCampaign(1);
  stashAdd(c, [{ id: 'ammo_762', kind: 'ammo', n: 40 }, { id: 'muzzle-pbs', kind: 'part', slot: 'muzzle' }, { id: 'supplies', kind: 'supply', n: 2 }]);
  assert.equal(stashCount(c, 'ammo_762'), 130);
  assert.equal(stashCount(c, 'supplies'), 4);
  assert.equal(c.stash.filter((s) => s.kind === 'part').length, 1);
});
