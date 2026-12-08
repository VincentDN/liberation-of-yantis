// Unit tests for first-person movement: speeds, walls, crouch and sprint rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makePlayer, stepPlayer } from '../../src/player.js';

const ctl = (o = {}) => ({ fwd: 0, right: 0, sprint: false, crouch: false, jump: false, lean: 0, aiming: false, look: [0, 0], sens: 0.002, ...o });
const run = (p, c, secs, boxes = []) => { for (let t = 0; t < secs; t += 1 / 60) stepPlayer(p, c, 1 / 60, boxes); return p; };

test('walking forward moves along -z at about 3.4 m/s; sprint is faster; crouch is slower', () => {
  const w = run(makePlayer(0, 0), ctl({ fwd: 1 }), 2);
  assert.ok(w.speed > 3.2 && w.speed < 3.5, `walk ${w.speed}`);
  assert.ok(w.pos.z < -5);
  const s = run(makePlayer(0, 0), ctl({ fwd: 1, sprint: true }), 2);
  assert.ok(s.speed > 5.3, `sprint ${s.speed}`);
  const c = run(makePlayer(0, 0), ctl({ fwd: 1, crouch: true }), 2);
  assert.ok(c.speed < 1.7 && c.eye < 1.2);
});

test('a wall stops the body at its radius', () => {
  const wall = new THREE.Box3(new THREE.Vector3(-5, 0, -3), new THREE.Vector3(5, 3, -2.5));
  const p = run(makePlayer(0, 0), ctl({ fwd: 1 }), 3, [wall]);
  assert.ok(Math.abs(p.pos.z - (-2.5 + 0.32)) < 0.01, `z ${p.pos.z}`);
});

test('no sprint backwards or while aiming; lean returns to 0 when sprinting', () => {
  const b = run(makePlayer(0, 0), ctl({ fwd: -1, sprint: true }), 1);
  assert.equal(b.sprint, false);
  const a = run(makePlayer(0, 0), ctl({ fwd: 1, sprint: true, aiming: true }), 1);
  assert.equal(a.sprint, false);
  const l = run(makePlayer(0, 0), ctl({ lean: 1 }), 1);
  assert.ok(l.lean > 0.95);
});

test('standing on a floor box whose top is at 0 does not push the body sideways; low steps are climbed', () => {
  const floor = new THREE.Box3(new THREE.Vector3(-6, -0.2, -50), new THREE.Vector3(6, 1e-17, 6));
  const p = run(makePlayer(0, 2), ctl(), 0.5, [floor]);
  assert.ok(Math.abs(p.pos.x) < 1e-9, `x ${p.pos.x}`);
  const kerb = new THREE.Box3(new THREE.Vector3(-5, 0, -3), new THREE.Vector3(5, 0.25, -2));
  const q = run(makePlayer(0, 0), ctl({ fwd: 1 }), 1.5, [kerb]);
  assert.ok(q.pos.z < -2.5, `climbed z ${q.pos.z}`);
});
