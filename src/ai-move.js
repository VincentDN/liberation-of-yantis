// Occupier footwork: walk toward a point, slide along level boxes, and sidestep when stuck on a corner.
const R = 0.35;

/** Pushes a circle at (x, z) out of every box at body height; returns the corrected position. */
export function pushOut(x, z, y, boxes) {
  for (const b of boxes) {
    if (b.max.y <= y + 0.25 || b.min.y >= y + 1.6) continue;
    if (x + R <= b.min.x || x - R >= b.max.x || z + R <= b.min.z || z - R >= b.max.z) continue;
    const pl = x + R - b.min.x, pr = b.max.x - (x - R), pn = z + R - b.min.z, ps = b.max.z - (z - R);
    const m = Math.min(pl, pr, pn, ps);
    if (m === pl) x -= pl; else if (m === pr) x += pr; else if (m === pn) z -= pn; else z += ps;
  }
  return [x, z];
}

/**
 * Moves `o.pos` toward `goal` at `speed` m/s for `dt`, facing the way it walks. Returns true once within 0.35 m.
 * When the soldier makes almost no progress for a second it sidesteps to the right for a moment to get round the corner.
 */
export function moveToward(o, goal, speed, dt, boxes) {
  const dx = goal.x - o.pos.x, dz = goal.z - o.pos.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.35) { o.stuck = 0; return true; }
  let ux = dx / d, uz = dz / d;
  if (o.side > 0) { o.side -= dt; [ux, uz] = [ux * 0.3 - uz * 0.95, uz * 0.3 + ux * 0.95]; }
  const step = Math.min(d, speed * dt);
  const [nx, nz] = pushOut(o.pos.x + ux * step, o.pos.z + uz * step, o.pos.y, boxes);
  const moved = Math.hypot(nx - o.pos.x, nz - o.pos.z);
  o.pos.x = nx; o.pos.z = nz;
  o.stuck = moved < step * 0.3 ? (o.stuck || 0) + dt : 0;
  if (o.stuck > 0.8) { o.side = 0.9; o.stuck = 0; }
  const want = Math.atan2(-ux, -uz);
  let a = want - o.yaw;
  a = Math.atan2(Math.sin(a), Math.cos(a));
  o.yaw += Math.max(-6 * dt, Math.min(6 * dt, a));
  return false;
}
