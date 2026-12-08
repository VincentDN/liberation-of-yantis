// Occupier senses: sight with a field of view, distance and stance, suspicion that builds before a spot, and hearing gunfire.
import * as THREE from 'three';

/**
 * Tuning knobs, all in one place (seconds and metres). Standing in plain view and in the centre of his view, a calm soldier
 * notices you in about 2.6 s at 20 m and 4.4 s at 40 m; crouched about twice as long. Until the player fires (`quiet`),
 * sight is slower still, so there is generous room to sneak (Vincent's Claudov note of 7 Dec).
 */
export const SENSE = {
  sight: 65, quiet: 0.7, fovCalm: Math.cos(THREE.MathUtils.degToRad(60)), fovAlert: Math.cos(THREE.MathUtils.degToRad(100)),
  base: 0.6, perMetre: 0.07, crouch: 0.55, sprint: 1.4, edge: 0.6, decay: 0.3, alertBoost: 2.2,
  hearShot: 60, hearShotWall: 32, hearRun: 9, hearWalk: 4,
};

const _eye = new THREE.Vector3(), _to = new THREE.Vector3(), _fwd = new THREE.Vector3();

/** The soldier's eye in world space. */
export function eyeOf(o, out = _eye) {
  return out.set(o.pos.x, o.pos.y + o.body.eyeHeight(o.crouch), o.pos.z);
}

/** Line of sight from the soldier's eye to a world point; true when nothing in the level is in between. */
export function clearLine(o, point, raycast) {
  eyeOf(o);
  _to.subVectors(point, _eye);
  const d = _to.length();
  if (d < 0.01) return true;
  _to.divideScalar(d);
  const hit = raycast(_eye, _to, d);
  return !hit || hit.dist >= d - 0.3;
}

/**
 * Can this soldier see the player right now? Returns { seen, dist, central } where `central` means within 30 degrees of where
 * he looks. Checks the player's eye and chest so a head over cover still counts.
 */
export function look(o, player, raycast, sightScale = 1) {
  const dx = player.pos.x - o.pos.x, dz = player.pos.z - o.pos.z;
  const dist = Math.hypot(dx, dz);
  const res = { seen: false, dist, central: false };
  if (dist > SENSE.sight * sightScale) return res;
  _fwd.set(-Math.sin(o.yaw), 0, -Math.cos(o.yaw));
  const dot = dist > 0.01 ? (_fwd.x * dx + _fwd.z * dz) / dist : 1;
  const alert = o.state !== 'patrol';
  if (dist > 3 && dot < (alert ? SENSE.fovAlert : SENSE.fovCalm)) return res;
  res.central = dot > 0.866;
  const eyeY = player.pos.y + (player.eye ?? 1.65);
  const head = new THREE.Vector3(player.pos.x, eyeY, player.pos.z);
  const chest = new THREE.Vector3(player.pos.x, player.pos.y + Math.max(0.6, (player.eye ?? 1.65) - 0.6), player.pos.z);
  res.seen = clearLine(o, head, raycast) || clearLine(o, chest, raycast);
  return res;
}

/** Suspicion per second for a player in sight: faster close, slower crouched or at the edge of view, faster when sprinting. */
export function noticeRate(seen, player, alert, quiet = false) {
  let r = 1 / (SENSE.base + seen.dist * SENSE.perMetre);
  if (player.crouch) r *= SENSE.crouch;
  if ((player.speed ?? 0) > 4.5) r *= SENSE.sprint;
  if (!seen.central) r *= SENSE.edge;
  if (alert) r *= SENSE.alertBoost;
  if (quiet) r *= SENSE.quiet;
  return r;
}

/**
 * How well a soldier hears a gunshot at `pos`: 'clear' (knows roughly where), or null. Walls cut the range nearly in half.
 */
export function hearShot(o, pos, raycast) {
  const d = o.pos.distanceTo(pos);
  if (d > SENSE.hearShot) return null;
  if (d < SENSE.hearShotWall) return 'clear';
  return clearLine(o, pos, raycast) ? 'clear' : null;
}
