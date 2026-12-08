// Cover points for the Occupier AI: spots beside low and high solid boxes, and the test "is this spot hidden from the player".
import * as THREE from 'three';

const R = 0.35;

/** Precomputes cover points from level boxes: every 2.5 m along each face of boxes 0.8 to 3.5 m tall, 0.6 m out from the face. */
export function coverPoints(boxes, half = 60) {
  const pts = [];
  const free = (x, z) => Math.abs(x) < half - 1 && Math.abs(z) < half - 1 &&
    !boxes.some((b) => b.min.y < 1.2 && b.max.y > 0.2 && x > b.min.x - R && x < b.max.x + R && z > b.min.z - R && z < b.max.z + R);
  for (const b of boxes) {
    const h = b.max.y - b.min.y;
    if (b.min.y > 0.3 || h < 0.8 || h > 6) continue;
    const w = b.max.x - b.min.x, d = b.max.z - b.min.z;
    if (w > 40 || d > 40 || (w < 0.4 && d < 0.4)) continue; // map edges and poles are not cover
    const low = h < 1.4;
    const faces = [
      { nx: 0, nz: -1, x0: b.min.x, x1: b.max.x, z: b.min.z - 0.6 },
      { nx: 0, nz: 1, x0: b.min.x, x1: b.max.x, z: b.max.z + 0.6 },
      { nx: -1, nz: 0, z0: b.min.z, z1: b.max.z, x: b.min.x - 0.6 },
      { nx: 1, nz: 0, z0: b.min.z, z1: b.max.z, x: b.max.x + 0.6 },
    ];
    for (const f of faces) {
      const len = f.nz ? f.x1 - f.x0 : f.z1 - f.z0;
      const n = Math.max(1, Math.floor(len / 2.5));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const x = f.nz ? f.x0 + (f.x1 - f.x0) * t : f.x;
        const z = f.nz ? f.z : f.z0 + (f.z1 - f.z0) * t;
        if (free(x, z)) pts.push({ pos: new THREE.Vector3(x, 0, z), normal: new THREE.Vector3(f.nx, 0, f.nz), low, taken: null });
      }
    }
  }
  return pts;
}

const _from = new THREE.Vector3(), _dir = new THREE.Vector3();
/** True when the straight line from `eye` to the point at height `h` hits something before it arrives. */
export function hiddenFrom(eye, point, h, raycast) {
  _from.copy(eye);
  _dir.set(point.x, point.y + h, point.z).sub(eye);
  const dist = _dir.length();
  _dir.divideScalar(dist);
  const hit = raycast(_from, _dir, dist);
  return !!hit && hit.dist < dist - 0.4;
}

/**
 * Best cover for an Occupier at `pos` fighting a player whose eye is `eye`: near him (< 18 m), hidden at crouch height,
 * 6 to 45 m from the player, not taken by another soldier. Returns a point or null.
 */
export function pickCover(points, o, eye, raycast) {
  let best = null, score = Infinity;
  for (const c of points) {
    if (c.taken && c.taken !== o) continue;
    const run = c.pos.distanceTo(o.pos);
    if (run > 18) continue;
    const far = Math.hypot(c.pos.x - eye.x, c.pos.z - eye.z);
    if (far < 6 || far > 45) continue;
    const s = run + Math.abs(far - 20) * 0.3 + (c.low ? 0 : 1.5);
    if (s >= score) continue;
    if (!hiddenFrom(eye, c.pos, 1.0, raycast)) continue;
    best = c; score = s;
  }
  return best;
}
