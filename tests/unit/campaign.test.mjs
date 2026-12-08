// Unit tests for the campaign rules, the save and the screen flow (no browser).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newCampaign, targets, applyRaid, REGIONS } from '../../src/campaign.js';
import { save, load, SAVE_KEY } from '../../src/save.js';
import { next } from '../../src/flow.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };

test('the island has 8 linked regions, links are two-way', () => {
  assert.equal(REGIONS.length, 8);
  for (const r of REGIONS) for (const l of r.links) assert.ok(REGIONS.find((o) => o.id === l).links.includes(r.id), `${r.id}<->${l}`);
});

test('a new campaign holds only the camp; the band can strike its neighbours', () => {
  const c = newCampaign(1);
  assert.equal(Object.values(c.regions).filter((r) => r.owner === 'resistance').length, 1);
  assert.deepEqual(targets(c).sort(), ['ilyra', 'kervo']);
});

test('three extractions free a region; freeing Claudov wins', () => {
  const c = newCampaign(1);
  for (let i = 0; i < 3; i++) applyRaid(c, 'ilyra', 'extracted');
  assert.equal(c.regions.ilyra.owner, 'resistance');
  applyRaid(c, 'kervo', 'killed');
  assert.equal(c.regions.kervo.control, 100);
  for (let i = 0; i < 3; i++) applyRaid(c, 'claudov', 'extracted');
  assert.equal(c.result, 'liberated');
});

test('save round-trips and rejects other versions', () => {
  const s = memory();
  const c = newCampaign(7);
  save(s, c);
  assert.deepEqual(load(s), c);
  s.setItem(SAVE_KEY, JSON.stringify({ ...c, v: 99 }));
  assert.equal(load(s), null);
  s.setItem(SAVE_KEY, '{broken');
  assert.equal(load(s), null);
});

test('the flow allows only its own events', () => {
  assert.equal(next('title', 'start'), 'overworld');
  assert.equal(next('raid', 'extracted'), 'debrief');
  assert.throws(() => next('title', 'launch'));
});
