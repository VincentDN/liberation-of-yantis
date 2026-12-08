// Unit tests for the 3D island map: region partition, picking, anchors and sync (pure parts, no WebGL).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { REGIONS } from '../../src/campaign.js';
import { buildIsland } from '../../src/island.js';
import { regionAt, heightAt, SPOTS } from '../../src/campaign-island-terrain.js';

const world = buildIsland();
const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.5, 500);
camera.position.set(0, 95, 70);
camera.lookAt(0, 0, 4);
camera.updateMatrixWorld();

const campaign = (extra = {}) => ({
  regions: Object.fromEntries(REGIONS.map((r) => [r.id, { owner: r.start === 'resistance' ? 'resistance' : 'occupier', control: r.start ? 0 : 100 }])),
  band: 'doru', ...extra,
});

test('every region centre is land and belongs to its own region; open sea belongs to none', () => {
  for (const r of REGIONS) {
    assert.ok(heightAt(r.x, r.z) > 0.5, `${r.id} above the sea`);
    assert.equal(regionAt(r.x, r.z), r.id);
  }
  assert.equal(regionAt(150, 150), null);
  assert.equal(regionAt(-120, -80), null);
});

test('reserved spots for band, column and camp lie on land', () => {
  for (const r of REGIONS) for (const key of ['band', 'column', 'camp']) assert.ok(heightAt(...SPOTS[r.id][key]) > 0, `${r.id}.${key}`);
});

test('anchor gives a point above every region node, null for unknown ids', () => {
  for (const r of REGIONS) {
    const a = world.anchor(r.id);
    assert.ok(a instanceof THREE.Vector3, r.id);
    assert.equal(a.x, r.x);
    assert.equal(a.z, r.z);
    assert.ok(a.y > heightAt(r.x, r.z), `${r.id} above ground`);
  }
  assert.equal(world.anchor('nowhere'), null);
});

test('pick from the overworld camera finds each region at its node and null over the sea', () => {
  for (const r of REGIONS) {
    const p = new THREE.Vector3(r.x, heightAt(r.x, r.z), r.z).project(camera);
    assert.equal(world.pick(new THREE.Vector2(p.x, p.y), camera), r.id);
  }
  assert.equal(world.pick(new THREE.Vector2(0.97, 0.97), camera), null);
  assert.equal(world.pick(new THREE.Vector2(-0.98, -0.98), camera), null);
});

test('sync works with and without columns, camp and unknown targets', () => {
  assert.doesNotThrow(() => world.sync(campaign()));
  assert.doesNotThrow(() => world.sync(campaign({ camp: 'kervo', columns: [] })));
  const columns = [
    { id: 'c1', at: 'oros', to: 'ilyra', strength: 3 }, { id: 'c2', at: 'claudov', to: 'vaela', strength: 2 },
    { id: 'c3', at: 'khamsin', to: null, strength: 1 }, { id: 'c4', at: 'claudov', to: 'simoun', strength: 1 },
  ];
  assert.doesNotThrow(() => world.sync(campaign({ band: 'kervo', camp: 'doru', columns })));
  const trucks = world.scene.getObjectByName('markers').children.filter((o) => o.isInstancedMesh && o.count === 7);
  assert.ok(trucks.length >= 1, 'one truck per strength point');
  assert.doesNotThrow(() => world.sync(campaign({ columns: [{ id: 'x', at: 'nowhere', to: 'oros', strength: 2 }] })));
});

test('hover, selection and animation do not throw, reduced motion leaves the sea still', () => {
  world.sync(campaign());
  world.setHover('ilyra');
  world.setSelected('vaela');
  world.setHover(null);
  world.setSelected(null);
  const sea = world.scene.getObjectByName('sea'), before = Float32Array.from(sea.geometry.attributes.position.array);
  world.update(0.5, true);
  assert.deepEqual(Float32Array.from(sea.geometry.attributes.position.array), before);
  world.update(0.5, false);
  assert.notDeepEqual(Float32Array.from(sea.geometry.attributes.position.array), before);
});

test('the scene stays within the draw-call budget', () => {
  let meshes = 0;
  world.scene.traverse((o) => { if (o.isMesh || o.isLine) meshes++; });
  assert.ok(meshes < 150, `${meshes} meshes`);
});
