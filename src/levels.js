// Raid levels by id (Level contract in docs/LANES.md): builds the geometry, collision boxes, spawns, extracts and rolled loot.
import * as THREE from 'three';
import { makeKit } from './level-kit.js';
import { rollLoot, seeded } from './loot-table.js';
import * as roadblock from './level-roadblock.js';
import * as checkpoint from './level-checkpoint.js';
import * as depot from './level-depot.js';

const LEVELS = { roadblock, checkpoint, depot };
const NIGHT = { sky: 0x3a4a66, moon: 0x9fb4e0, fog: { colour: 0x141a24, near: 6, far: 60 }, sight: 0.55 };
export const LEVEL_IDS = Object.keys(LEVELS);
export const levelInfo = (id) => LEVELS[id].info;

/**
 * Returns `{ id, name, brief, group, boxes, spawn, enemies, extracts, loot, fog, sky, half }`.
 * The same id and seed always give the same level, patrols and loot. Fog and lights are in `group`; `fog`/`sky` are for the scene.
 * Every third raid is at night (`night` overrides): dark fog, moonlight, a few lamps at the Occupier's posts, shorter sight.
 */
export function buildLevel(id, seed = 1, { night = seed % 3 === 2 } = {}) {
  const mod = LEVELS[id];
  if (!mod) throw new Error(`unknown level ${id}`);
  const rng = seeded(seed * 7919 + id.length);
  const k = makeKit();
  const spec = mod.build(k, rng);
  const group = k.finish();
  group.name = `level-${id}`;
  group.add(new THREE.HemisphereLight(night ? NIGHT.sky : spec.sky.top, 0x3a3326, night ? 0.45 : 1.5));
  const sun = new THREE.DirectionalLight(night ? NIGHT.moon : 0xffe8c0, night ? 0.6 : 2.2);
  sun.position.set(...spec.sky.sun);
  group.add(sun);
  if (night) {
    spec.fog = { ...NIGHT.fog };
    for (const [x, z] of (spec.lamps || []).slice(0, 4)) {
      const lamp = new THREE.PointLight(0xffc27a, 14, 16, 1.6);
      lamp.position.set(x, 3.2, z);
      group.add(lamp);
    }
  }
  const loot = spec.loot.map((l) => ({ ...l, items: l.items || rollLoot(l.kind, rng) }));
  return { id, ...mod.info, ...spec, night, sightScale: night ? NIGHT.sight : 1, loot, group, boxes: k.boxes };
}

/** Sets a scene's background and fog from a level (call once when the raid starts). */
export function applySky(scene, level) {
  scene.background = new THREE.Color(level.fog.colour);
  scene.fog = new THREE.Fog(level.fog.colour, level.fog.near, level.fog.far);
}

const _ray = new THREE.Ray();
const _hit = new THREE.Vector3();
/**
 * A raycaster against a level's boxes only (cheap; good enough for AI sight and hearing through walls).
 * Returns `(from, dir, max) -> { dist, box } | null`; `dir` must be normalised.
 */
export function boxRaycaster(boxes) {
  return (from, dir, max = Infinity) => {
    _ray.set(from, dir);
    let best = null;
    for (const b of boxes) {
      if (!_ray.intersectBox(b, _hit)) continue;
      const d = _hit.distanceTo(from);
      if (d <= max && (!best || d < best.dist)) best = { dist: d, box: b };
    }
    return best;
  };
}
