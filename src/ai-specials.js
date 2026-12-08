// Claudov's special Occupiers, ported: the Shield Warden (shield, charge, bash, revolver) and the rooftop Marksman (glint, relocate).
import * as THREE from 'three';
import { emit } from './events.js';
import { bark } from './ai-barks.js';
import { moveToward } from './ai-move.js';

/** Tuning, from Claudov's C4 values where they exist (shield 260 hp, bark lead before charge and before the first rifle shot). */
export const SPECIAL = {
  shieldHp: 260, approach: 2.2, chargeFrom: 11, chargeSpeed: 6.5, chargeMax: 1.6, windup: 0.8, bashReach: 1.7, bashDmg: 15,
  bashForce: 7, daze: 1.2, chargeEvery: 5,
  mkAim: 2.0, mkHit: [0, 0.45, 0.65], mkShotsPerPerch: 2, mkMove: 1.4, mkSight: 1.5,
};

const shieldGeo = new THREE.BoxGeometry(0.62, 1.15, 0.06);
const shieldMat = new THREE.MeshLambertMaterial({ color: 0x2b3238, flatShading: true });
const visorGeo = new THREE.BoxGeometry(0.36, 0.1, 0.07);
const visorMat = new THREE.MeshBasicMaterial({ color: 0x8fa6b8 });
const glintGeo = new THREE.SphereGeometry(0.09, 8, 6);
const glintMat = new THREE.MeshBasicMaterial({ color: 0xfff4c8, fog: false, transparent: true, depthWrite: false });

/** Gives a soldier his special kit: the Shield Warden's riot shield (hit part 'shield'), the Marksman's scope glint. */
export function equipSpecial(o, e) {
  if (o.kind === 'shield') {
    const shield = new THREE.Mesh(shieldGeo, shieldMat);
    shield.add(Object.assign(new THREE.Mesh(visorGeo, visorMat), { position: new THREE.Vector3(0, 0.36, -0.035) }));
    shield.position.set(-0.12, 1.05, -0.5);
    shield.userData.part = 'shield';
    shield.children[0].userData.part = 'shield';
    o.root.add(shield);
    o.shield = { mesh: shield, hp: SPECIAL.shieldHp, cool: 0, charge: 0, windup: 0 };
  }
  if (o.kind === 'marksman') {
    const glint = new THREE.Mesh(glintGeo, glintMat.clone());
    glint.position.set(0.05, 1.5, -0.55);
    glint.visible = false;
    o.root.add(glint);
    o.static = true;
    o.mk = { glint, perches: (e.perches || [[e.x, e.z]]).map(([x, z]) => new THREE.Vector3(x, e.y || 0, z)), at: 0, aim: 0, shots: 0, move: 0 };
  }
}

/** Damage the shield takes instead of the man behind it. Returns true when the hit was on the shield. */
export function shieldHit(o, damage, part, now, rng) {
  if (part !== 'shield' || !o.shield) return false;
  o.shield.hp -= damage;
  if (o.shield.hp <= 0) {
    o.root.remove(o.shield.mesh);
    o.shield = null;
    bark(o, 'shield_break', now, rng);
  }
  return true;
}

const _to = new THREE.Vector3();

/**
 * Shield Warden in combat: walks in behind the shield and fires the revolver over it; inside 11 m he barks his wind-up,
 * waits 0.8 s, then charges. A charge that reaches you is a bash: damage, a shove and a daze (`player:shove` for core).
 * Returns his speed (for the walk cycle), or null once the shield is gone (he then fights like a rifleman).
 */
export function shieldCombat(o, dt, world, list, seen, fire, face) {
  const s = o.shield;
  if (!s) return null;
  const p = world.player.pos;
  const dist = Math.hypot(p.x - o.pos.x, p.z - o.pos.z);
  s.cool -= dt;
  o.crouch = 0;
  o.aim = 1;
  if (s.windup > 0) {
    s.windup -= dt;
    face(o, p.x, p.z, dt, 8);
    if (s.windup <= 0) s.charge = SPECIAL.chargeMax;
    return 0;
  }
  if (s.charge > 0) {
    s.charge -= dt;
    moveToward(o, p, SPECIAL.chargeSpeed, dt, list.boxes);
    if (dist < SPECIAL.bashReach) {
      s.charge = 0;
      s.cool = SPECIAL.chargeEvery;
      _to.set(p.x - o.pos.x, 0, p.z - o.pos.z).normalize();
      world.hurtPlayer(SPECIAL.bashDmg, o.pos.clone());
      emit('player:shove', { dir: _to.clone(), force: SPECIAL.bashForce, daze: SPECIAL.daze, actor: o.actor });
    } else if (s.charge <= 0) s.cool = SPECIAL.chargeEvery;
    return SPECIAL.chargeSpeed;
  }
  if (seen.seen && dist < SPECIAL.chargeFrom && s.cool <= 0) {
    s.windup = Math.max(SPECIAL.windup, bark(o, 'windup', list.now, list.rng) || SPECIAL.windup);
    bark(o, 'charge', list.now + 0.01, list.rng);
    return 0;
  }
  const goal = o.lastSeen || p;
  if (dist > 4) moveToward(o, goal, SPECIAL.approach, dt, list.boxes);
  face(o, goal.x, goal.z, dt, 5);
  o.fireT -= dt;
  if (seen.seen && dist < o.arms.range && o.fireT <= 0 && o.mag > 0) { fire(o, world, list); o.fireT = 60 / o.arms.rpm + list.rng() * 0.6; }
  if (o.mag <= 0) { o.mag = o.arms.mag; o.fireT = o.arms.reload; bark(o, 'reload', list.now, list.rng); }
  return dist > 4 ? SPECIAL.approach : 0;
}

/**
 * Marksman on his roof: once alert he raises the scope (glint on, a bark) and holds the aim for 2 s before the first shot.
 * The first shot from a perch is a deliberate near miss; after two shots or a hit he moves to his other perch, glint off.
 */
export function marksmanCombat(o, dt, world, list, seen, fire, face) {
  const m = o.mk;
  const p = world.player.pos;
  o.crouch = 0;
  if (m.move > 0) {
    m.move -= dt;
    m.glint.visible = false;
    o.aim = 0.3;
    const goal = m.perches[m.at];
    const d = Math.hypot(goal.x - o.pos.x, goal.z - o.pos.z);
    if (d > 0.1) { const k = Math.min(1, (3.5 * dt) / d); o.pos.x += (goal.x - o.pos.x) * k; o.pos.z += (goal.z - o.pos.z) * k; }
    face(o, goal.x, goal.z, dt, 8);
    return 3.5;
  }
  face(o, (o.lastSeen || p).x, (o.lastSeen || p).z, dt, 3);
  if (!seen.seen) { m.aim = Math.max(0, m.aim - dt); m.glint.visible = m.aim > 0; return 0; }
  if (m.aim === 0) bark(o, 'marksman', list.now, list.rng);
  m.aim += dt;
  o.aim = 1;
  m.glint.visible = true;
  m.glint.material.opacity = 0.6 + 0.4 * Math.sin(list.now * 9);
  m.glint.scale.setScalar(1.4 + Math.sin(list.now * 9) * 0.4);
  if (m.aim < SPECIAL.mkAim) return 0;
  o.forceMiss = m.shots === 0;
  o.hitCap = SPECIAL.mkHit[Math.min(m.shots, SPECIAL.mkHit.length - 1)];
  fire(o, world, list);
  o.forceMiss = false;
  o.hitCap = null;
  m.shots += 1;
  m.aim = SPECIAL.mkAim - 60 / o.arms.rpm;
  if (m.shots >= SPECIAL.mkShotsPerPerch) relocate(o);
  return 0;
}

/** The Marksman leaves his perch for the next one (after two shots, or when hit). */
export function relocate(o) {
  const m = o.mk;
  if (!m || m.perches.length < 2) { if (m) m.aim = 0; return; }
  m.at = (m.at + 1) % m.perches.length;
  m.move = SPECIAL.mkMove;
  m.shots = 0;
  m.aim = 0;
}
