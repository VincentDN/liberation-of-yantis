// First-person movement: walk, sprint, crouch, lean, jump and gravity, colliding with axis-aligned boxes of the level.
import * as THREE from 'three';

const R = 0.32; // body radius
const STAND = 1.65, CROUCH = 1.1, STEP = 0.32;

export function makePlayer(x, z, yaw = 0) {
  return { pos: new THREE.Vector3(x, 0, z), vel: new THREE.Vector3(), yaw, pitch: 0, eye: STAND, lean: 0, onGround: true, crouch: false, sprint: false, speed: 0 };
}

/** Pushes the body out of every box it overlaps, one axis at a time (boxes: THREE.Box3 list). */
function collide(p, boxes, axis) {
  const h = p.eye + 0.15;
  for (const b of boxes) {
    if (p.pos.y + h <= b.min.y || p.pos.y >= b.max.y - 0.01) continue;
    if (p.pos.x + R <= b.min.x || p.pos.x - R >= b.max.x || p.pos.z + R <= b.min.z || p.pos.z - R >= b.max.z) continue;
    if (axis !== 'y' && p.onGround && b.max.y - p.pos.y <= STEP) { p.pos.y = b.max.y; continue; } // step up kerbs and stairs
    if (axis === 'x') p.pos.x = p.vel.x > 0 ? b.min.x - R : b.max.x + R;
    else if (axis === 'z') p.pos.z = p.vel.z > 0 ? b.min.z - R : b.max.z + R;
    else if (p.vel.y <= 0) { p.pos.y = b.max.y; p.vel.y = 0; p.onGround = true; } else { p.pos.y = b.min.y - h; p.vel.y = 0; }
  }
}

/**
 * One movement step. `ctl` = { fwd, right, sprint, crouch, jump, lean (-1..1), aiming, look: [dx, dy], sens }.
 * Sprint only forward and not while aiming; crouch slows and lowers the eye; lean is blocked while sprinting.
 */
export function stepPlayer(p, ctl, dt, boxes) {
  p.yaw -= ctl.look[0] * ctl.sens;
  p.pitch = THREE.MathUtils.clamp(p.pitch - ctl.look[1] * ctl.sens, -1.45, 1.45);
  p.crouch = ctl.crouch;
  p.sprint = ctl.sprint && ctl.fwd > 0 && !ctl.aiming && !p.crouch;
  const max = p.crouch ? 1.6 : p.sprint ? 5.6 : ctl.aiming ? 2.2 : 3.4;
  const len = Math.hypot(ctl.fwd, ctl.right) || 1;
  const f = ctl.fwd / len, r = ctl.right / len;
  const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw);
  const wantX = (-sin * f + cos * r) * max, wantZ = (-cos * f - sin * r) * max;
  const accel = p.onGround ? 14 : 3;
  p.vel.x += (wantX - p.vel.x) * Math.min(1, accel * dt);
  p.vel.z += (wantZ - p.vel.z) * Math.min(1, accel * dt);
  if (ctl.jump && p.onGround && !p.crouch) { p.vel.y = 4.2; p.onGround = false; }
  p.vel.y -= 13 * dt;
  p.pos.x += p.vel.x * dt; collide(p, boxes, 'x');
  p.pos.z += p.vel.z * dt; collide(p, boxes, 'z');
  p.onGround = false;
  p.pos.y += p.vel.y * dt;
  if (p.pos.y <= 0) { p.pos.y = 0; p.vel.y = 0; p.onGround = true; }
  collide(p, boxes, 'y');
  p.eye += ((p.crouch ? CROUCH : STAND) - p.eye) * Math.min(1, 10 * dt);
  const leanTo = p.sprint ? 0 : ctl.lean;
  p.lean += (leanTo - p.lean) * Math.min(1, 9 * dt);
  p.speed = Math.hypot(p.vel.x, p.vel.z);
  return p;
}

/** Places the camera at the eye, with lean as a sideways shift and roll. */
export function placeCamera(p, cam, extraPitch = 0, extraYaw = 0) {
  const side = p.lean * 0.38;
  cam.position.set(p.pos.x + Math.cos(p.yaw) * side, p.pos.y + p.eye - Math.abs(p.lean) * 0.06, p.pos.z - Math.sin(p.yaw) * side);
  cam.rotation.set(p.pitch + extraPitch, p.yaw + extraYaw, -p.lean * 0.14, 'YXZ');
}
