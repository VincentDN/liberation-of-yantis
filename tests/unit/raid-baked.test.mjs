// Unit tests for the maps baked from Escape From Claudov: JSON data sanity (nothing inside walls, enough raid content) and the loader shape.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as THREE from 'three';
import { BAKED_IDS, bakedLevel, heightField } from '../../src/level-baked.js';

const load = (id) => JSON.parse(readFileSync(new URL(`../../assets/levels/${id}.json`, import.meta.url), 'utf8'));
/** A body (0.25 to 1.6 m above its feet, 0.25 m around the point) overlapping a box. */
const inside = (boxes, x, z, y, r = 0.25) => boxes.some(([x0, y0, z0, x1, y1, z1]) => y0 < y + 1.6 && y1 > y + 0.25 &&
  x + r > x0 && x - r < x1 && z + r > z0 && z - r < z1);

test('every baked map has its GLB and JSON', () => {
  assert.deepEqual(BAKED_IDS, ['claudov', 'khamsin', 'simoun']);
  for (const id of BAKED_IDS) {
    assert.ok(existsSync(new URL(`../../assets/levels/${id}.glb`, import.meta.url)), `${id}.glb`);
    const d = load(id);
    assert.equal(d.id, id);
    assert.ok(d.boxes.length > 50, `${id}: ${d.boxes.length} boxes`);
    assert.ok(d.boxes.every((b) => b.length === 6 && b[0] <= b[3] && b[1] <= b[4] && b[2] <= b[5]), `${id} boxes are min/max`);
    assert.ok(d.extracts.length >= 2, `${id} extracts`);
    assert.ok(d.enemies.length >= 6, `${id}: ${d.enemies.length} enemies`);
    assert.ok(d.loot.length >= 6 && d.loot.every((l) => ['crate', 'ammo', 'weapons', 'medical'].includes(l.kind) && l.efcTable), `${id} loot kinds`);
    assert.ok(d.enemies.some((e) => e.kind === 'shield') && d.enemies.some((e) => e.kind === 'marksman'), `${id} shield and marksman`);
    assert.ok(d.half > 40 && d.fog.far > d.fog.near && d.sky.sun.length === 3, `${id} half, fog, sky`);
  }
});

test('spawn, inserts, extracts, enemies, patrols and loot are not inside boxes at body height', () => {
  for (const id of BAKED_IDS) {
    const d = load(id), B = d.boxes, gy = heightField(d.ground);
    assert.ok(!inside(B, d.spawn.x, d.spawn.z, d.spawn.y), `${id} spawn`);
    for (const p of d.inserts) assert.ok(!inside(B, p.x, p.z, p.y), `${id} insert ${p.x},${p.z}`);
    for (const x of d.extracts) assert.ok(!inside(B, x.x, x.z, gy(x.x, x.z), 0), `${id} extract ${x.name}`);
    for (const e of d.enemies) {
      assert.ok(!inside(B, e.x, e.z, e.y), `${id} ${e.kind} ${e.x},${e.z}`);
      for (const [x, z] of e.patrol) assert.ok(!inside(B, x, z, e.y), `${id} patrol ${x},${z}`);
      for (const [x, z] of e.perches || []) assert.ok(!inside(B, x, z, e.y), `${id} perch ${x},${z}`);
    }
    for (const l of d.loot) assert.ok(!inside(B, l.x, l.z, l.y, 0.1), `${id} loot ${l.efcTable} ${l.x},${l.z}`);
  }
});

test('Simoun carries its dune relief and the height field follows it', () => {
  const d = load('simoun'), g = d.ground, gy = heightField(g);
  assert.ok(g && g.data.length === g.w * g.h, 'grid size');
  assert.equal(gy(g.x0 + 3 * g.step, g.z0 + 5 * g.step), g.data[5 * g.w + 3]);
  assert.ok(Math.abs(gy(d.spawn.x, d.spawn.z) - d.spawn.y) < 0.05, 'spawn on the sand');
  assert.equal(load('claudov').ground, null);
});

test('bakedLevel returns the Level shape with rolled loot, Box3 boxes and lights', () => {
  const d = load('claudov'), L = bakedLevel(d, new THREE.Group(), 4), L2 = bakedLevel(d, new THREE.Group(), 4);
  assert.ok(L.group.isGroup && L.boxes.length === d.boxes.length && L.boxes[0].isBox3);
  assert.ok(L.loot.every((l) => Array.isArray(l.items) && l.items.length > 0));
  assert.equal(JSON.stringify(L.loot), JSON.stringify(L2.loot), 'same seed, same loot');
  assert.ok(L.group.children.some((c) => c.isHemisphereLight) && L.group.children.some((c) => c.isDirectionalLight));
  const m = L.enemies.find((e) => e.kind === 'marksman');
  assert.ok(m.y > 3 && m.perches.length >= 1, 'marksman on a roof');
  assert.ok(L.enemies.filter((e) => e.kind !== 'marksman').every((e) => e.y === undefined || e.y > 0.5), 'ground soldiers carry no y');
  const night = bakedLevel(d, new THREE.Group(), 4, { night: true });
  assert.ok(night.night && night.sightScale < 1 && night.group.children.some((c) => c.isPointLight));
});
