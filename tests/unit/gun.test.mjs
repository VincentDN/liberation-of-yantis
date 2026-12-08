// Unit tests for gun cadence, fire modes, reloads and the body (bleeding, bandage).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGun, tick, startReload, cycleMode } from '../../src/gun.js';
import { makeBody, hit, tickBody, BANDAGE_TIME } from '../../src/health.js';

test('the AK fires 10 rounds a second on auto, one per press on semi', () => {
  const g = makeGun('ak47');
  let n = 0;
  for (let i = 0; i < 100; i++) n += tick(g, 0.01, true);
  assert.ok(n >= 10 && n <= 11, `auto shots ${n}`);
  cycleMode(g);
  assert.equal(g.mode, 'semi');
  n = 0;
  for (let i = 0; i < 100; i++) n += tick(g, 0.01, true);
  assert.equal(n, 0, 'semi needs a new press');
  tick(g, 0.01, false);
  assert.equal(tick(g, 0.01, true), 1);
});

test('tactical reload keeps one in the chamber, empty reload does not, reserve is conserved', () => {
  const g = makeGun('ak47', 90);
  g.mag = 10;
  startReload(g);
  for (let i = 0; i < 300; i++) tick(g, 0.01, false);
  assert.equal(g.mag, 31);
  assert.equal(g.reserve, 69);
  g.mag = 0;
  startReload(g);
  assert.equal(g.reloading, g.def.reloadEmpty);
  for (let i = 0; i < 400; i++) tick(g, 0.01, false);
  assert.equal(g.mag, 30);
  assert.equal(g.reserve, 39, 'the 30 rounds came out of the reserve');
});

test('no fire while reloading, no reload with an empty reserve', () => {
  const g = makeGun('pm', 0);
  g.mag = 3;
  assert.equal(startReload(g), false);
  const h = makeGun('pm', 16);
  h.mag = 2;
  startReload(h);
  assert.equal(tick(h, 0.01, true), 0);
});

test('a bleed drains health until a bandage closes it', () => {
  const b = makeBody();
  hit(b, 30);
  assert.equal(b.bleeds, 1);
  tickBody(b, 2, false);
  assert.equal(b.hp, 67);
  for (let t = 0; t < BANDAGE_TIME + 0.05; t += 0.05) tickBody(b, 0.05, true);
  assert.equal(b.bleeds, 0);
  assert.equal(b.bandages, 2);
  hit(b, 200);
  assert.equal(b.dead, true);
});
