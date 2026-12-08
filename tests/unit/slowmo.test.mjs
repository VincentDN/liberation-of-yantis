// Unit tests for the slow-mo perk: no perk no burst, burst length, scale, cooldown per level.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeSlowmo, triggerSlowmo, tickSlowmo, SLOWMO_LEVELS } from '../../src/slowmo.js';

test('level 0 never slows time', () => {
  const s = makeSlowmo(0);
  assert.equal(triggerSlowmo(s), false);
  assert.equal(tickSlowmo(s, 0.1), 1);
});

test('level 1 is a short 20 % burst, then a cooldown blocks the next one', () => {
  const s = makeSlowmo(1);
  assert.equal(triggerSlowmo(s), true);
  for (let t = 0; t < 1; t += 0.05) tickSlowmo(s, 0.05);
  assert.ok(Math.abs(s.scale - 0.8) < 0.01, `scale ${s.scale}`);
  for (let t = 0; t < 1.5; t += 0.05) tickSlowmo(s, 0.05);
  assert.equal(s.left, 0);
  assert.ok(s.cooldown > 30);
  assert.equal(triggerSlowmo(s), false);
  for (let t = 0; t < 40; t += 0.1) tickSlowmo(s, 0.1);
  assert.equal(s.scale, 1);
  assert.equal(triggerSlowmo(s), true);
});

test('higher levels slow more, last longer and recharge faster', () => {
  for (let i = 2; i < SLOWMO_LEVELS.length; i++) {
    const a = SLOWMO_LEVELS[i - 1], b = SLOWMO_LEVELS[i];
    assert.ok(b.scale < a.scale && b.burst > a.burst && b.cooldown < a.cooldown);
  }
});
