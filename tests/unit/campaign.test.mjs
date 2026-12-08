// Unit tests for the campaign rules, the save and the screen flow (no browser).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newCampaign, targets, applyRaid, REGIONS, operations, moveBand, endTurn, launch, region } from '../../src/campaign.js';
import { save, load, SAVE_KEY } from '../../src/save.js';
import { next } from '../../src/flow.js';
import { on } from '../../src/events.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };

test('the island has 8 linked regions, links are two-way, every Occupier region offers operations', () => {
  assert.equal(REGIONS.length, 8);
  for (const r of REGIONS) for (const l of r.links) assert.ok(REGIONS.find((o) => o.id === l).links.includes(r.id), `${r.id}<->${l}`);
  for (const r of REGIONS) if (!r.start) assert.ok(r.ops.length >= 2, r.id);
});

test('a new campaign holds only the camp; the band can strike its neighbours', () => {
  const c = newCampaign(1);
  assert.equal(Object.values(c.regions).filter((r) => r.owner === 'resistance').length, 1);
  assert.deepEqual(targets(c).sort(), ['ilyra', 'kervo']);
  assert.deepEqual(operations(c).map((o) => o.level).sort(), ['checkpoint', 'checkpoint', 'depot', 'roadblock']);
  assert.equal(c.rebels.length, 4);
});

test('three checkpoint extractions free a region (with a recruit); freeing Claudov wins', () => {
  const c = newCampaign(1);
  const freed = [];
  const off = on('region:freed', (e) => freed.push(e.id));
  for (let i = 0; i < 3; i++) applyRaid(c, 'ilyra', 'extracted');
  off();
  assert.equal(c.regions.ilyra.owner, 'resistance');
  assert.deepEqual(freed, ['ilyra']);
  assert.equal(c.rebels.length, 5);
  for (let i = 0; i < 3; i++) applyRaid(c, 'claudov', { outcome: 'extracted', op: 'checkpoint' });
  assert.equal(c.result, 'liberated');
});

test('the band moves one link a turn; ending the turn lets it move again', () => {
  const c = newCampaign(1);
  assert.equal(moveBand(c, 'oros'), false);
  assert.equal(moveBand(c, 'ilyra'), true);
  assert.equal(moveBand(c, 'oros'), false);
  endTurn(c);
  assert.equal(moveBand(c, 'oros'), true);
  assert.ok(targets(c).includes('claudov'));
});

test('a rebel killed in a raid is wounded 2 turns and loses the kit; extraction gives loot and XP', () => {
  const c = newCampaign(1);
  const lost = [];
  const off = on('rebel:lost', (e) => lost.push(e.rebelId));
  launch(c, operations(c)[0], 'r1');
  applyRaid(c, 'ilyra', { outcome: 'killed', rebelId: 'r1' });
  off();
  const mira = c.rebels[0];
  assert.deepEqual(lost, ['r1']);
  assert.equal(mira.kit.primary, null);
  assert.equal(mira.wounded, 1); // one turn already passed
  assert.throws(() => launch(c, operations(c)[0], 'r1'));
  endTurn(c);
  assert.equal(mira.wounded, 0);
  const ammo = c.stash.find((s) => s.id === 'ammo_762').n;
  applyRaid(c, 'kervo', { outcome: 'extracted', rebelId: 'r2', op: 'depot', loot: [{ id: 'ak47', mods: {} }], xp: 40 });
  assert.equal(c.rebels[1].xp, 110);
  assert.equal(c.rebels[1].level, 2);
  assert.ok(c.stash.some((s) => s.id === 'ak47'));
  assert.ok(c.stash.find((s) => s.id === 'ammo_762').n >= ammo + 60);
});

test('columns leave Claudov, retake a free region, and overrun an empty camp', () => {
  const c = newCampaign(3);
  for (let i = 0; i < 3; i++) applyRaid(c, 'ilyra', 'extracted');
  assert.equal(c.columns.length, 1);
  assert.equal(c.columns[0].to, 'oros');
  endTurn(c);
  assert.equal(c.columns[0].at, 'oros');
  assert.equal(c.columns[0].to, 'ilyra');
  endTurn(c);
  assert.equal(c.regions.ilyra.owner, 'occupier');
  assert.equal(c.regions.ilyra.control, 50);
  c.band = 'kervo';
  c.columns = [{ id: 'x', at: 'ilyra', to: 'doru', strength: 2 }];
  endTurn(c);
  assert.equal(c.result, 'overrun');
});

test('the band in the camp beats off a column; an ambush destroys one', () => {
  const c = newCampaign(3);
  c.columns = [{ id: 'a', at: 'ilyra', to: 'doru', strength: 2 }];
  endTurn(c);
  assert.equal(c.result, null);
  assert.equal(c.columns.length, 0);
  assert.equal(c.rebels.filter((r) => r.wounded).length, 1);
  c.columns = [{ id: 'b', at: 'kervo', to: 'doru', strength: 1 }];
  const amb = operations(c).find((o) => o.op === 'column');
  assert.equal(amb.column, 'b');
  launch(c, amb, 'r3');
  applyRaid(c, 'kervo', { outcome: 'extracted' });
  assert.equal(c.columns.length, 0);
  assert.equal(region('kervo').name, 'Kervo Hills');
});

test('save round-trips and rejects other versions', () => {
  const s = memory();
  const c = newCampaign(7);
  save(s, c);
  assert.deepEqual(load(s), c);
  s.setItem(SAVE_KEY, JSON.stringify({ ...c, v: 1 }));
  assert.equal(load(s), null);
  s.setItem(SAVE_KEY, '{broken');
  assert.equal(load(s), null);
});

test('the flow allows only its own events', () => {
  assert.equal(next('title', 'start'), 'overworld');
  assert.equal(next('raid', 'extracted'), 'debrief');
  assert.throws(() => next('title', 'launch'));
});
