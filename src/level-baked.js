// Raid maps baked from Escape From Claudov (assets/levels/<id>.glb + .json) returned in the Level shape of src/levels.js.
import * as THREE from 'three';
import { loadModel } from './loader.js';
import { rollLoot, seeded } from './loot-table.js';

/** Baked maps: Claudov (sealed port), Khamsin (village of alleys), Simoun (oasis in the dunes). */
export const BAKED_IDS = ['claudov', 'khamsin', 'simoun'];
const NIGHT = { sky: 0x3a4a66, moon: 0x9fb4e0, fog: { colour: 0x141a24, near: 6, far: 60 }, sight: 0.55 };

/** The map's JSON: collision boxes, relief, raid data and atmosphere (see assets/levels/bake/bake-maps.mjs). */
export async function loadBakedData(id) {
  const res = await fetch(`assets/levels/${id}.json`);
  if (!res.ok) throw new Error(`baked level ${id}: ${res.status}`);
  return res.json();
}

/**
 * Loads a baked map. Same return shape as `buildLevel` (`{ id, name, brief, half, group, boxes, spawn, enemies, extracts, loot, fog,
 * sky, lamps, night, sightScale }`) plus `groundAt(x, z)` (relief height, 0 on flat maps), `inserts`, `posts` and `ramps`.
 * The same id and seed always give the same loot. Every third raid is at night unless `night` says otherwise.
 */
export async function loadBakedLevel(id, seed = 1, { night = seed % 3 === 2 } = {}) {
  if (!BAKED_IDS.includes(id)) throw new Error(`unknown baked level ${id}`);
  const [data, model] = await Promise.all([loadBakedData(id), loadModel(`assets/levels/${id}.glb`)]);
  return bakedLevel(data, model, seed, { night });
}

/** Height of the baked relief grid at (x, z): the triangle of the cell split by its (x0, z0)-(x1, z1) diagonal, as the engine's mesh. */
export function heightField(g) {
  if (!g) return () => 0;
  return (x, z) => {
    const fx = Math.min(Math.max((x - g.x0) / g.step, 0), g.w - 1.001), fz = Math.min(Math.max((z - g.z0) / g.step, 0), g.h - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, at = (a, b) => g.data[(j + b) * g.w + i + a];
    return u >= v ? at(0, 0) + (at(1, 0) - at(0, 0)) * u + (at(1, 1) - at(1, 0)) * v : at(0, 0) + (at(0, 1) - at(0, 0)) * v + (at(1, 1) - at(0, 1)) * u;
  };
}

/** Builds the level from already-loaded data and model (no network; unit tests pass an empty group). */
export function bakedLevel(data, model, seed = 1, { night = false } = {}) {
  const rng = seeded(seed * 7919 + data.id.length);
  const group = new THREE.Group();
  group.name = `level-${data.id}`;
  group.add(model);
  const hemi = data.hemi || [0xb6c2ce, 0x4c5156, 1];
  group.add(new THREE.HemisphereLight(night ? NIGHT.sky : hemi[0], night ? 0x3a3326 : hemi[1], night ? 0.45 : 6 * hemi[2]));
  // a low sun (Khamsin's evening) lights walls side-on: weaker, as the engine's haze softens it
  const low = Math.min(1, Math.max(0.35, (data.sky.sun[1] / 100) * 2.5));
  const sun = new THREE.DirectionalLight(night ? NIGHT.moon : data.sunColour ?? 0xffe8c0, night ? 0.6 : 3.5 * low * (data.sunIntensity ?? 1));
  sun.position.set(...data.sky.sun);
  group.add(sun);
  const groundAt = heightField(data.ground);
  if (night) {
    for (const [x, z, y] of (data.lamps || []).slice(0, 6)) {
      const lamp = new THREE.PointLight(0xffc27a, 14, 16, 1.6);
      lamp.position.set(x, (y ?? groundAt(x, z) + 3.2) - 0.2, z);
      group.add(lamp);
    }
  }
  const boxes = data.boxes.map(([x0, y0, z0, x1, y1, z1]) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)));
  // y only for soldiers above the ground (mezzanines, roofs, the Marksman): the AI treats a soldier with a y as holding his spot
  const enemies = data.enemies.map(({ x, z, y, yaw, kind, patrol, perches }) => ({
    x, z, yaw, kind, patrol: patrol || [], ...(y - groundAt(x, z) > 0.5 || kind === 'marksman' ? { y } : {}), ...(perches ? { perches } : {}),
  }));
  const loot = data.loot.map((l) => ({ ...l, items: rollLoot(l.kind, rng) }));
  return {
    id: data.id, name: data.name, brief: data.brief, half: data.half, bounds: data.bounds, group, boxes, groundAt,
    spawn: { ...data.spawn }, inserts: data.inserts, enemies, extracts: data.extracts.map((e) => ({ ...e })), loot, posts: data.posts,
    ramps: data.ramps, lamps: (data.lamps || []).map(([x, z]) => [x, z]),
    fog: night ? { ...NIGHT.fog } : { ...data.fog }, sky: { ...data.sky }, night, sightScale: night ? NIGHT.sight : 1,
  };
}
