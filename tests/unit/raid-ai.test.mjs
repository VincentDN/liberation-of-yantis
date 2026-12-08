// Unit tests for the Occupier AI without rendering: notice time, bark lead before the first shot, walls, hearing, cover, death and loot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { spawnOccupiers, updateOccupiers, disposeOccupiers, actorOf } from '../../src/ai-occupier.js';
import { boxRaycaster } from '../../src/levels.js';
import { makeLoot, syncBodies, nearestLootable, takeAll } from '../../src/loot-containers.js';
import { seeded } from '../../src/loot-table.js';
import { on, emit } from '../../src/events.js';

const box = (x0, z0, x1, z1, h = 2.5) => new THREE.Box3(new THREE.Vector3(x0, 0, z0), new THREE.Vector3(x1, h, z1));

/** A test yard: one soldier at the origin looking north (-z), the player somewhere, optional boxes. */
function yard({ px = 0, pz = -20, crouch = false, boxes = [], enemy = {} } = {}) {
  const scene = new THREE.Scene();
  const list = spawnOccupiers(scene, [{ x: 0, z: 0, yaw: 0, kind: 'rifleman', patrol: [], ...enemy }], { boxes, rng: seeded(4) });
  const log = { hurt: [], shots: [], barks: [] };
  const offs = [on('shot', (s) => s.by === 'occupier' && log.shots.push(list.now)), on('bark', (b) => log.barks.push({ line: b.line, t: list.now }))];
  const world = {
    player: { pos: new THREE.Vector3(px, 0, pz), eye: crouch ? 1.1 : 1.65, crouch, speed: 0 },
    raycast: boxRaycaster(boxes),
    hurtPlayer: (d) => log.hurt.push(d),
  };
  const run = (secs, until) => { for (let t = 0; t < secs; t += 1 / 60) { updateOccupiers(list, 1 / 60, world); if (until?.()) break; } };
  const done = () => { offs.forEach((f) => f()); disposeOccupiers(scene, list); };
  return { scene, list, o: list[0], world, log, run, done };
}

test('a standing player in plain view at 20 m is spotted in 1-3 s, with a spot bark 0.6 s before the first shot', () => {
  const y = yard();
  y.run(6, () => y.log.shots.length > 0);
  const spot = y.log.barks.find((b) => b.line === 'spot');
  assert.ok(spot, 'barked spot');
  assert.ok(spot.t > 0.8 && spot.t < 3, `spotted at ${spot.t.toFixed(2)} s`);
  assert.ok(y.log.shots[0] - spot.t >= 0.6, `first shot ${(y.log.shots[0] - spot.t).toFixed(2)} s after the bark`);
  y.done();
});

test('crouching at 40 m takes longer to notice than standing at 20 m', () => {
  const a = yard(); a.run(10, () => a.o.state !== 'patrol'); const ta = a.list.now; a.done();
  const b = yard({ pz: -40, crouch: true }); b.run(15, () => b.o.state !== 'patrol'); const tb = b.list.now; b.done();
  assert.ok(tb > ta * 1.8, `20 m standing ${ta.toFixed(2)} s, 40 m crouched ${tb.toFixed(2)} s`);
});

test('a wall between the soldier and the player hides the player; behind him is outside his view', () => {
  const w = yard({ boxes: [box(-3, -6, 3, -5.5, 3)] });
  w.run(8);
  assert.equal(w.o.state, 'patrol');
  w.done();
  const b = yard({ pz: 15 });
  b.run(8);
  assert.equal(b.o.state, 'patrol');
  b.done();
});

test('a player gunshot within earshot alerts a soldier who cannot see the player', () => {
  const y = yard({ pz: 30 });
  emit('shot', { gun: 'ak47', pos: new THREE.Vector3(0, 1.6, 30), dir: new THREE.Vector3(0, 0, -1) });
  y.run(0.2);
  assert.ok(y.log.barks.some((b) => b.line === 'shots'));
  y.run(1.5);
  assert.ok(['combat', 'search'].includes(y.o.state), y.o.state);
  y.done();
});

test('once in combat the soldier fires and hits sometimes, reloads after a magazine', () => {
  const y = yard({ pz: -15 });
  y.run(25);
  assert.ok(y.log.hurt.length > 2, `hits ${y.log.hurt.length}`);
  assert.ok(y.log.hurt.length < y.log.shots.length, 'misses too');
  assert.ok(y.log.barks.some((b) => b.line === 'reload') || y.log.shots.length <= 30);
  y.done();
});

test('in combat he runs to a cover point that hides him from the player', () => {
  const crate = box(-0.6, -9, 0.6, -8, 1.05);
  const y = yard({ pz: -25, boxes: [crate] });
  y.run(8);
  assert.ok(y.o.cover, 'picked cover');
  assert.ok(y.o.cover.pos.z > -8 && Math.abs(y.o.cover.pos.x) < 1, `cover at ${y.o.cover.pos.x},${y.o.cover.pos.z}`);
  assert.ok(y.o.pos.distanceTo(y.o.cover.pos) < 0.6, 'reached it');
  y.done();
});

test('a head hit kills; the body becomes a lootable and his gun drops beside him as its own lootable', () => {
  const y = yard({ pz: 30 });
  const mesh = y.o.root.children[0].children.find((m) => m.userData.part === 'head');
  const actor = actorOf(mesh);
  assert.equal(actor, y.o.actor);
  assert.deepEqual(actor.hurt(38, 'legs'), { kill: false });
  assert.deepEqual(actor.hurt(38, 'head'), { kill: true });
  assert.ok(actor.dead && actor.loot.items.length > 0);
  y.run(1);
  assert.ok(Math.abs(y.o.root.rotation.x - Math.PI / 2) < 0.01, 'lying down');
  const loot = makeLoot(y.scene, []);
  syncBodies(loot, y.list);
  syncBodies(loot, y.list);
  assert.deepEqual(loot.list.map((c) => c.kind), ['body', 'gun']);
  assert.equal(loot.list[1].items[0].id, 'ak47');
  const near = nearestLootable(loot, new THREE.Vector3(0, 0, 1.2), 0);
  assert.ok(near);
  const taken = [];
  const off = on('loot:take', (e) => taken.push(e.item));
  takeAll(loot, loot.list[1]);
  assert.equal(taken[0].id, 'ak47');
  assert.equal(loot.list[1].mesh, null, 'dropped gun picked up off the ground');
  off();
  y.done();
});

test('a dead comrade nearby puts the others on alert with a man-down bark', () => {
  const scene = new THREE.Scene();
  const list = spawnOccupiers(scene, [{ x: 0, z: 0, yaw: 0, kind: 'rifleman' }, { x: 8, z: 0, yaw: Math.PI, kind: 'officer' }], { rng: seeded(2) });
  const lines = [];
  const off = on('bark', (b) => lines.push(b.line));
  const world = { player: { pos: new THREE.Vector3(0, 0, 60), eye: 1.65 }, raycast: () => null, hurtPlayer() {} };
  updateOccupiers(list, 0.016, world);
  list[0].actor.hurt(200, 'body');
  for (let i = 0; i < 90; i++) updateOccupiers(list, 1 / 60, world);
  assert.ok(lines.includes('man_down'));
  assert.notEqual(list[1].state, 'patrol');
  off();
  disposeOccupiers(scene, list);
});
