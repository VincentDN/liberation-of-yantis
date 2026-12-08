// Occupier soldier AI (Occupier AI contract): patrol, notice, bark 0.6 s before acting, take cover, peek and shoot, search, die.
import * as THREE from 'three';
import { emit, on } from './events.js';
import { bark, resetBarks } from './ai-barks.js';
import { look, noticeRate, hearShot, eyeOf, SENSE } from './ai-sense.js';
import { coverPoints, pickCover, hiddenFrom } from './ai-cover.js';
import { buildSoldier } from './ai-body.js';
import { rollLoot, gunOf } from './loot-table.js';
import { moveToward, pushOut } from './ai-move.js';

/** Weapon handling per kind. Hit chance falls with distance and ramps up the longer a soldier has the player in sight. */
export const ARMS = {
  rifleman: { gun: 'ak47', rpm: 550, mag: 30, burst: [3, 6], pause: [0.7, 1.3], dmg: 22, range: 80, reload: 2.6 },
  sentry: { gun: 'ak47', rpm: 450, mag: 30, burst: [2, 4], pause: [0.9, 1.5], dmg: 22, range: 90, reload: 2.6 },
  officer: { gun: 'pm', rpm: 260, mag: 8, burst: [1, 3], pause: [0.6, 1.0], dmg: 14, range: 40, reload: 1.8 },
};
export const AI = { hp: 100, head: 3.5, legs: 0.7, walk: 1.6, run: 4.0, lostAfter: 4, searchFor: 10, coverEvery: [4, 7], alertRadius: 28 };

const rnd = (rng, [a, b]) => a + rng() * (b - a);

/** Spawns one soldier per level enemy into `scene`. Returns the list `updateOccupiers` drives. */
export function spawnOccupiers(scene, enemies, { boxes = [], half = 60, rng = Math.random, sightScale = 1 } = {}) {
  resetBarks();
  const list = enemies.map((e, i) => {
    const kind = e.kind || 'rifleman';
    const body = buildSoldier(kind);
    const o = {
      i, kind, body, root: body.root, pos: new THREE.Vector3(e.x, e.y || 0, e.z), yaw: e.yaw || 0, home: new THREE.Vector3(e.x, e.y || 0, e.z),
      homeYaw: e.yaw || 0, patrol: (e.patrol || []).map(([x, z]) => new THREE.Vector3(x, e.y || 0, z)), pi: 0, wait: rng() * 2,
      static: !!e.y || kind === 'sentry', state: 'patrol', hp: AI.hp, dead: false, suspicion: 0, lastSeen: null, seenT: 0,
      lostT: 0, lead: 0, after: null, cover: null, coverT: 0, crouch: 0, aim: 0, walk: 0, peek: 0, burst: 0, fireT: 0,
      mag: ARMS[kind].mag, reloadT: 0, stagger: 0, shots: 0, deadT: 0, tick: i * 0.033, arms: ARMS[kind],
    };
    o.actor = {
      kind, get dead() { return o.dead; }, get pos() { return o.pos; }, loot: null, gunDrop: null,
      hurt: (damage, part) => hurt(o, damage, part, list),
    };
    o.root.userData.actor = o.actor;
    o.root.traverse((m) => { m.userData.actor = o.actor; });
    o.root.position.copy(o.pos);
    scene.add(o.root);
    return o;
  });
  list.cover = coverPoints(boxes, half);
  list.boxes = boxes;
  list.rng = rng;
  list.sightScale = sightScale; // night: they see about half as far
  list.now = 0;
  list.heard = [];
  list.loud = false; // becomes true once the player fires: the quiet sneak phase is over
  list.off = on('shot', (s) => {
    if (s.by === 'occupier' || !s.pos) return;
    list.loud = true;
    list.heard.push(s.pos.clone ? s.pos.clone() : new THREE.Vector3(...s.pos));
  });
  return list;
}

/** Removes the soldiers and stops listening for gunfire. */
export function disposeOccupiers(scene, list) {
  list.off?.();
  for (const o of list) scene.remove(o.root);
}

/** The actor a hit mesh belongs to (walks up parents), for core's hitscan. */
export function actorOf(object) {
  for (let m = object; m; m = m.parent) if (m.userData?.actor) return m.userData.actor;
  return null;
}

function alertTo(o, where, line, list, delay = 0) {
  if (o.dead || o.state === 'combat') return;
  o.lastSeen = where.clone();
  if (o.state === 'alert') return;
  o.state = 'alert';
  o.suspicion = 1;
  o.lead = delay + (bark(o, line, list.now, list.rng) || 0.6); // bark first, act 0.6 s later (telegraph)
  o.after = 'combat';
}

function hurt(o, damage, part, list) {
  if (o.dead) return { kill: false };
  const mult = part === 'head' ? AI.head : part === 'legs' ? AI.legs : 1;
  o.hp -= damage * mult;
  o.stagger = 0.3;
  if (o.hp <= 0) { die(o, list); return { kill: true }; }
  bark(o, 'wounded', list.now, list.rng);
  if (o.state !== 'combat') { o.state = 'combat'; o.lead = 0.25; o.after = null; o.lastSeen = list.playerPos?.clone() || o.pos.clone(); }
  return { kill: false };
}

function die(o, list) {
  o.dead = true;
  o.state = 'dead';
  if (o.cover) o.cover.taken = null;
  o.actor.loot = { kind: 'body', name: `Occupier ${o.kind}`, items: rollLoot(o.kind === 'officer' ? 'officer' : 'body', list.rng) };
  // he falls backwards, so his gun lands in front of his feet, a little to his right, kept out of walls
  const [gx, gz] = pushOut(o.pos.x - Math.sin(o.yaw) * 0.9 + Math.cos(o.yaw) * 0.35, o.pos.z - Math.cos(o.yaw) * 0.9 - Math.sin(o.yaw) * 0.35, o.pos.y, list.boxes);
  o.actor.gunDrop = { item: gunOf(o.kind), pos: new THREE.Vector3(gx, o.pos.y, gz) };
  o.body.gun.visible = false;
  const near = list.filter((b) => !b.dead && b.pos.distanceTo(o.pos) < AI.alertRadius);
  near.sort((a, b) => a.pos.distanceTo(o.pos) - b.pos.distanceTo(o.pos));
  if (near[0]) bark(near[0], 'man_down', list.now, list.rng);
  for (const b of near) alertTo(b, list.playerPos || o.pos, 'man_down', list, 0.4);
}

function fire(o, world, list) {
  const a = o.arms;
  const eye = eyeOf(o, new THREE.Vector3());
  const target = new THREE.Vector3(world.player.pos.x, world.player.pos.y + (world.player.eye ?? 1.65) - 0.35, world.player.pos.z);
  const dist = eye.distanceTo(target);
  let p = THREE.MathUtils.clamp(0.62 - dist * 0.01, 0.08, 0.62) * Math.min(1, 0.25 + o.seenT * 0.25);
  if (world.player.crouch) p *= 0.75;
  if ((world.player.speed ?? 0) > 4.5) p *= 0.6;
  if (dist > a.range) p *= 0.3;
  const hit = list.rng() < p;
  const dir = target.sub(eye).normalize();
  if (!hit) dir.add(new THREE.Vector3(list.rng() - 0.5, (list.rng() - 0.3) * 0.5, list.rng() - 0.5).multiplyScalar(0.09)).normalize();
  o.shots += 1;
  o.mag -= 1;
  emit('shot', { gun: a.gun, pos: eye, dir, tracer: o.shots % 4 === 0, by: 'occupier', actor: o.actor, hit });
  if (hit) world.hurtPlayer(a.dmg, eye.clone());
}

/** Turns the soldier toward a point, at most `rate` radians per second. */
function face(o, x, z, dt, rate = 5) {
  const want = Math.atan2(-(x - o.pos.x), -(z - o.pos.z));
  let d = want - o.yaw;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  o.yaw += THREE.MathUtils.clamp(d, -rate * dt, rate * dt);
  return Math.abs(d) < 0.15;
}

function patrol(o, dt, list) {
  if (o.static || !o.patrol.length) { face(o, o.pos.x - Math.sin(o.homeYaw), o.pos.z - Math.cos(o.homeYaw), dt, 1.5); return 0; }
  if (o.wait > 0) { o.wait -= dt; return 0; }
  const goal = o.patrol[o.pi];
  if (moveToward(o, goal, AI.walk, dt, list.boxes)) { o.pi = (o.pi + 1) % o.patrol.length; o.wait = 1.5 + list.rng() * 2.5; }
  return AI.walk;
}

function combat(o, dt, world, list, seen) {
  const eye = world.player.pos.clone().setY(world.player.pos.y + (world.player.eye ?? 1.65));
  o.coverT -= dt;
  if (!o.static && (o.coverT <= 0 || (o.cover && !hiddenFrom(eye, o.cover.pos, 1.0, world.raycast)))) {
    if (o.cover) o.cover.taken = null;
    o.cover = pickCover(list.cover, o, eye, world.raycast);
    if (o.cover) o.cover.taken = o;
    o.coverT = rnd(list.rng, AI.coverEvery);
  }
  let speed = 0;
  if (o.cover && o.pos.distanceTo(o.cover.pos) > 0.4) {
    o.crouch = 0;
    moveToward(o, o.cover.pos, AI.run, dt, list.boxes);
    speed = AI.run;
    face(o, o.cover.pos.x, o.cover.pos.z, dt, 8);
    return speed;
  }
  face(o, o.lastSeen.x, o.lastSeen.z, dt, 6);
  if (o.reloadT > 0) { o.crouch = 1; o.reloadT -= dt; if (o.reloadT <= 0) o.mag = o.arms.mag; return 0; }
  if (o.mag <= 0) { bark(o, 'reload', list.now, list.rng); o.reloadT = o.arms.reload; return 0; }
  // peek cycle in cover: hidden, then up to shoot a burst; in the open: bursts with pauses
  o.fireT -= dt;
  if (o.burst > 0) {
    o.crouch = o.cover?.low ? 0 : o.crouch;
    o.aim = 1;
    if (o.fireT <= 0 && seen.seen) { fire(o, world, list); o.burst -= 1; o.fireT = 60 / o.arms.rpm; }
    else if (!seen.seen && o.fireT <= -0.4) o.burst = 0;
    if (o.burst === 0) o.fireT = rnd(list.rng, o.arms.pause) + (o.cover ? 0.8 : 0);
  } else {
    o.crouch = o.cover ? 1 : 0;
    o.aim = o.cover ? 0.3 : 0.8;
    if (o.fireT <= 0) { o.burst = Math.round(rnd(list.rng, o.arms.burst)); o.fireT = o.cover ? 0.35 : 0; o.crouch = o.cover?.low ? 0 : o.crouch; }
  }
  return 0;
}

function search(o, dt, list) {
  o.crouch = 0; o.aim = 0.6;
  o.lostT += dt;
  if (o.static) return 0;
  if (o.lastSeen && !moveToward(o, o.lastSeen, AI.walk * 1.4, dt, list.boxes)) return AI.walk * 1.4;
  o.yaw += dt * 0.8;
  return 0;
}

/**
 * One AI step for every soldier. `world` = { player: { pos, eye, crouch, speed? }, raycast(from, dir, max), hurtPlayer(dmg, from) }.
 * Perception runs ten times a second per soldier, staggered; movement and firing every frame.
 */
export function updateOccupiers(list, dt, world) {
  list.now += dt;
  list.playerPos = world.player.pos;
  const heard = list.heard.splice(0);
  for (const o of list) {
    if (o.dead) { fall(o, dt); continue; }
    for (const pos of heard) if (o.state !== 'combat' && hearShot(o, pos, world.raycast)) alertTo(o, pos, 'shots', list, list.rng() * 0.4);
    o.tick -= dt;
    if (o.tick <= 0) {
      o.tick += 0.1;
      o.seen = look(o, world.player, world.raycast, list.sightScale);
      if (o.seen.seen) {
        if (o.state === 'combat' || o.state === 'alert') { o.lastSeen = world.player.pos.clone(); o.lostT = 0; }
        else {
          o.suspicion += 0.1 * noticeRate(o.seen, world.player, o.state === 'search', !list.loud);
          if (o.suspicion >= 1) alertTo(o, world.player.pos, 'spot', list);
        }
      } else o.suspicion = Math.max(0, o.suspicion - SENSE.decay * 0.1);
    }
    const seen = o.seen || { seen: false };
    o.seenT = seen.seen && o.state === 'combat' ? o.seenT + dt : 0;
    let speed = 0;
    if (o.stagger > 0) o.stagger -= dt;
    else if (o.lead > 0) {
      o.lead -= dt;
      o.aim = Math.min(1, o.aim + dt * 2);
      if (o.lastSeen) face(o, o.lastSeen.x, o.lastSeen.z, dt, 6);
      if (o.lead <= 0 && o.after) { o.state = o.after; o.after = null; o.coverT = 0; o.fireT = 0.2; o.lostT = 0; }
    } else if (o.state === 'combat') {
      if (!seen.seen) o.lostT += dt;
      if (o.lostT > AI.lostAfter) { o.state = 'search'; o.lostT = 0; bark(o, 'lost', list.now, list.rng); }
      else speed = combat(o, dt, world, list, seen);
    } else if (o.state === 'search') {
      speed = search(o, dt, list);
      if (seen.seen) { o.state = 'combat'; o.lead = bark(o, 'spot', list.now, list.rng) || 0.3; }
      else if (o.lostT > AI.searchFor) { bark(o, 'all_clear', list.now, list.rng); o.state = 'patrol'; o.suspicion = 0.5; o.pi = 0; }
    } else if (o.state === 'patrol') { o.aim = 0; o.crouch = 0; speed = patrol(o, dt, list); }
    o.walk += dt * speed * 3.2;
    o.body.pose({ walk: speed > 0 ? o.walk : 0, crouch: o.crouch, aim: o.aim });
    o.root.position.copy(o.pos);
    o.root.rotation.y = o.yaw;
  }
}

/** A dead soldier topples over in about half a second and stays down. */
function fall(o, dt) {
  if (o.deadT >= 1) return;
  o.deadT = Math.min(1, o.deadT + dt * 2.2);
  const t = o.deadT * o.deadT;
  o.body.pose({ walk: 0, crouch: 0.3 * (1 - t), aim: 0 });
  o.root.rotation.set(t * Math.PI / 2, o.yaw, 0, 'YXZ');
  o.root.position.set(o.pos.x, o.pos.y + 0.15 * t, o.pos.z);
}
