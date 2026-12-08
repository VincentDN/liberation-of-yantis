// Unit tests for raid levels, loot and extraction: contract shape, nothing spawns inside walls, seeds repeat, extract hold and timer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildLevel, LEVEL_IDS, boxRaycaster } from '../../src/levels.js';
import { makeRaid, updateRaid, RAID, bearing } from '../../src/extract.js';
import { rollLoot, seeded } from '../../src/loot-table.js';
import { on } from '../../src/events.js';

const inside = (boxes, x, z, y = 0, r = 0.3) => boxes.some((b) => b.min.y < y + 1.2 && b.max.y > y + 0.25 &&
  x + r > b.min.x && x - r < b.max.x && z + r > b.min.z && z - r < b.max.z);

test('three levels build to the Level contract', () => {
  assert.deepEqual(LEVEL_IDS, ['roadblock', 'checkpoint', 'depot']);
  for (const id of LEVEL_IDS) {
    const L = buildLevel(id, 3);
    assert.ok(L.group.isGroup && L.boxes.length > 20, id);
    assert.ok(L.enemies.length >= 6 && L.extracts.length >= 2 && L.loot.length >= 4, id);
    for (const e of L.enemies) assert.ok(Array.isArray(e.patrol) && typeof e.kind === 'string');
    assert.ok(L.loot.every((l) => Array.isArray(l.items) && l.items.length > 0), `${id} loot rolled`);
    assert.ok(L.group.children.length < 40, `${id}: ${L.group.children.length} draw groups (merged per colour)`);
  }
});

test('spawn, enemies, extracts, loot and patrol points are not inside solid boxes', () => {
  for (const id of LEVEL_IDS) {
    const L = buildLevel(id, 1);
    assert.ok(!inside(L.boxes, L.spawn.x, L.spawn.z), `${id} spawn`);
    for (const e of L.enemies) {
      assert.ok(!inside(L.boxes, e.x, e.z, e.y || 0), `${id} enemy ${e.x},${e.z}`);
      for (const [x, z] of e.patrol) assert.ok(!inside(L.boxes, x, z), `${id} patrol ${x},${z}`);
    }
    for (const x of L.extracts) assert.ok(!inside(L.boxes, x.x, x.z), `${id} extract ${x.name}`);
    for (const l of L.loot) assert.ok(!inside(L.boxes, l.x, l.z, 0, 0.5), `${id} loot ${l.x},${l.z}`);
  }
});

test('the same seed gives the same loot; another seed can differ', () => {
  const a = JSON.stringify(buildLevel('depot', 5).loot), b = JSON.stringify(buildLevel('depot', 5).loot);
  assert.equal(a, b);
  const many = new Set([1, 2, 3, 4, 6, 7].map((s) => JSON.stringify(buildLevel('depot', s).loot)));
  assert.ok(many.size > 1);
});

test('weapons cases always hold an AK-47; bodies always hold rounds', () => {
  const rng = seeded(9);
  for (let i = 0; i < 20; i++) {
    assert.ok(rollLoot('weapons', rng).some((it) => it.id === 'ak47' && it.kind === 'weapon'));
    assert.ok(rollLoot('body', rng).some((it) => it.kind === 'ammo' && it.n > 0));
  }
});

test('box raycaster sees walls and misses open ground', () => {
  const L = buildLevel('checkpoint', 1);
  const ray = boxRaycaster(L.boxes);
  const hit = ray(new THREE.Vector3(-54, 1.6, 2), new THREE.Vector3(1, 0, 0), 200);
  assert.ok(hit && hit.dist > 2, 'something along the street');
  assert.equal(ray(new THREE.Vector3(0, 30, 0), new THREE.Vector3(0, 1, 0), 50), null);
});

test('extraction needs a 5 s hold inside the zone; stepping out resets; the clock runs out to a timeout', () => {
  const L = buildLevel('roadblock', 1);
  const r = makeRaid(new THREE.Scene(), L, { time: 20 });
  const near = [];
  const off = on('extract:near', (e) => near.push(e.name));
  const ex = L.extracts[0];
  const inZone = new THREE.Vector3(ex.x, 0, ex.z), out = new THREE.Vector3(0, 0, 0);
  for (let t = 0; t < RAID.hold - 1; t += 0.1) assert.equal(updateRaid(r, inZone, 0.1), null);
  updateRaid(r, out, 0.1);
  assert.equal(r.hold, 0);
  let res = null;
  for (let t = 0; t < RAID.hold + 0.2 && !res; t += 0.1) res = updateRaid(r, inZone, 0.1);
  assert.equal(res, 'extracted');
  assert.deepEqual(near, [ex.name, ex.name]);
  off();
  const r2 = makeRaid(new THREE.Scene(), L, { time: 2 });
  let res2 = null;
  for (let t = 0; t < 3 && !res2; t += 0.1) res2 = updateRaid(r2, out, 0.1);
  assert.equal(res2, 'timeout');
});

test('bearing words: north is -z', () => {
  const o = new THREE.Vector3();
  assert.equal(bearing(o, { x: 0, z: -10 }), 'N');
  assert.equal(bearing(o, { x: 10, z: 0 }), 'E');
  assert.equal(bearing(o, { x: -10, z: 10 }), 'SW');
});

test('part drops use the workbench list (real ids and slots)', async () => {
  const { part } = await import('../../src/attachments.js');
  const rng = seeded(11);
  let parts = 0;
  for (let i = 0; i < 40; i++) for (const it of rollLoot('weapons', rng)) if (it.kind === 'part') { parts++; assert.equal(part(it.id).slot, it.slot); assert.ok(!part(it.id).base); }
  assert.ok(parts > 10);
});

test('every third seed is a night raid: dark fog, lamps, shorter Occupier sight', () => {
  const day = buildLevel('checkpoint', 1), night = buildLevel('checkpoint', 2);
  assert.equal(day.night, false);
  assert.equal(night.night, true);
  assert.ok(night.fog.far < day.fog.far && night.sightScale < 1);
  assert.ok(night.group.children.filter((c) => c.isPointLight).length >= 1);
  assert.equal(buildLevel('depot', 1, { night: true }).night, true);
});
