// Raid rules: the raid clock, extraction zones with a 5 s hold, their flare markers, and the outcome (extracted or timeout).
import * as THREE from 'three';
import { emit } from './events.js';

export const RAID = { time: 600, hold: 5, warnAt: 120 };

/** Green flare smoke column and ground ring for each extract, so the player can find it from afar. */
function marker(e) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(e.r - 0.15, e.r, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x7dff8a, transparent: true, opacity: 0.6, depthWrite: false }));
  ring.position.y = 0.04;
  const smoke = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.6, 14, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x9be3a0, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  smoke.position.y = 7;
  const flare = new THREE.PointLight(0x66ff77, 6, 10, 2);
  flare.position.y = 0.4;
  g.add(ring, smoke, flare);
  g.position.set(e.x, 0, e.z);
  g.userData.smoke = smoke;
  return g;
}

/** Starts the raid clock and places the extract markers. `time` in seconds. */
export function makeRaid(scene, level, { time = RAID.time } = {}) {
  const markers = level.extracts.map((e) => { const m = marker(e); scene.add(m); return m; });
  return { scene, level, left: time, hold: 0, inside: null, markers, outcome: null, t: 0 };
}

/** The extract zone the point stands in, or null. */
export function zoneAt(extracts, pos) {
  return extracts.find((e) => Math.hypot(pos.x - e.x, pos.z - e.z) <= e.r) || null;
}

/**
 * One step of the raid rules. Returns 'extracted', 'timeout' or null. Holding inside a zone for RAID.hold seconds extracts;
 * stepping out resets the hold. Emits `extract:near {name}` on entering a zone.
 */
export function updateRaid(r, pos, dt) {
  if (r.outcome) return r.outcome;
  r.t += dt;
  r.left = Math.max(0, r.left - dt);
  for (const m of r.markers) m.userData.smoke.rotation.y += dt * 0.3;
  const z = zoneAt(r.level.extracts, pos);
  if (z !== r.inside) { r.inside = z; r.hold = 0; if (z) emit('extract:near', { name: z.name }); }
  if (z) r.hold += dt;
  if (z && r.hold >= RAID.hold) r.outcome = 'extracted';
  else if (r.left === 0) r.outcome = 'timeout';
  return r.outcome;
}

export function disposeRaid(r) {
  for (const m of r.markers) r.scene.remove(m);
}

/** "9:58" style clock text. */
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Compass word for the direction from `from` to `to` (north is -z). */
export function bearing(from, to) {
  const a = Math.atan2(to.x - from.x, -(to.z - from.z));
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((a + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8];
}
