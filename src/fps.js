// A first-person session shared by the range and the raid: movement, two guns, hitscan with recoil, body, HUD, pickups.
import * as THREE from 'three';
import { input } from './input.js';
import { makePlayer, stepPlayer, placeCamera } from './player.js';
import { makeGun, tick, startReload, cycleMode, setDef } from './gun.js';
import { gunStats } from './attachments.js';
import { makeBody, tickBody } from './health.js';
import { createViewmodel } from './viewmodel.js';
import { createFx } from './fx.js';
import { createHud } from './hud.js';
import { emit } from './events.js';

const SENS = 0.0022;
const ray = new THREE.Raycaster();
const v = new THREE.Vector3(), q = new THREE.Quaternion(), dir = new THREE.Vector3();

/** opts: { scene, ui, spawn: {x, z, yaw}, boxes, targets: Object3D[] (raycast set), guns: { primary, sidearm }, test } */
export async function createFps(opts) {
  const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 600);
  opts.scene.add(camera);
  const player = makePlayer(opts.spawn.x, opts.spawn.z, opts.spawn.yaw || 0);
  const vm = await createViewmodel(camera);
  const fx = createFx(opts.scene);
  const hud = createHud(opts.ui);
  const body = makeBody();
  const guns = {};
  if (opts.guns?.primary) guns.primary = makeGun(opts.guns.primary, 90);
  if (opts.guns?.sidearm) guns.sidearm = makeGun(opts.guns.sidearm, 24);
  let slot = guns.primary ? 'primary' : guns.sidearm ? 'sidearm' : null;
  if (slot) vm.show(guns[slot].id);
  const pickups = [];
  let climb = 0, aimT = 0, wasLocked = false, stride = 0;

  function equip(s) {
    if (!guns[s] || s === slot) return;
    slot = s;
    vm.show(guns[s].id);
    guns[s].reloading = 0;
  }

  function shoot(g) {
    const def = g.def;
    const moving = Math.min(1, player.speed / 3);
    const spread = THREE.MathUtils.lerp(def.hipSpread, def.spread, aimT) * (1 + moving * 1.5);
    camera.getWorldPosition(v);
    camera.getWorldDirection(dir);
    dir.x += (Math.random() - 0.5) * spread * 2; dir.y += (Math.random() - 0.5) * spread * 2; dir.z += (Math.random() - 0.5) * spread * 2;
    dir.normalize();
    ray.set(v, dir);
    ray.far = def.range;
    const hits = ray.intersectObjects(opts.targets, true);
    const h = hits.find((x) => x.object.visible);
    const muzzle = vm.muzzleWorld(new THREE.Vector3());
    camera.getWorldQuaternion(q);
    fx.flash(muzzle, q, def.flash ?? 1);
    const dist = h ? h.distance : def.range;
    const tracer = def.tracerEvery && g.shots % def.tracerEvery === 0;
    if (tracer) fx.tracer(muzzle, v.clone().addScaledVector(dir, dist).sub(muzzle).normalize(), dist);
    emit('shot', { gun: g.id, pos: muzzle, dir: dir.clone(), tracer, suppressed: !!def.suppressed });
    if (h) {
      let o = h.object;
      while (o && !o.userData.actor && !o.userData.target) o = o.parent;
      const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : dir.clone().negate();
      if (o?.userData.actor) {
        const r = o.userData.actor.hurt(def.damage, h.object.userData.part || 'body');
        hud.hitMarker(r?.kill);
        emit('hit', { pos: h.point, actor: o.userData.actor, kill: r?.kill });
      } else if (o?.userData.target) {
        o.userData.target.hit(h.point);
        hud.hitMarker(false);
        emit('hit', { pos: h.point });
      } else {
        fx.impact(h.point, n);
        emit('impact', { pos: h.point, normal: n, surface: h.object.userData.surface || 'concrete' });
      }
    }
    // Recoil: the view climbs, with a little random yaw; it recovers toward where you aimed.
    const k = (aimT > 0.5 ? 0.75 : 1) * (api.recoilScale ?? 1);
    const up = def.recoil.pitch * k * (0.85 + Math.random() * 0.3);
    player.pitch += up;
    climb += up;
    player.yaw += (Math.random() - 0.5) * def.recoil.yaw * 2 * k;
    vm.kick(def.kick);
  }

  const api = {
    camera, player, body, guns, hud, fx, recoilScale: 1,
    get slot() { return slot; },
    give(s, id, reserve) { guns[s] = makeGun(id, reserve); if (!slot || s === 'primary') { slot = null; equip(s); } },
    addPickup(p) { pickups.push(p); },
    setSleeve(hex) { vm.setSleeve(hex); },
    /** Apply a workbench weapon ({ id: 'ak47', mods }) to the primary AK: stats and the model. */
    async modAk(weapon) {
      const g = guns.primary;
      if (!g || g.id !== 'ak47') return;
      const def = gunStats(g.base || (g.base = g.def), weapon.mods);
      setDef(g, def);
      await vm.applyAk(weapon.mods, def);
    },
    update(dt) {
      const live = (input.locked || opts.test) && !this.frozen;
      if (input.locked !== wasLocked) { hud.setHelp(!input.locked); wasLocked = input.locked; }
      const look = live ? input.look() : (input.look(), [0, 0]);
      const g = guns[slot];
      const ctl = live ? {
        fwd: (input.down('KeyW') ? 1 : 0) - (input.down('KeyS') ? 1 : 0),
        right: (input.down('KeyD') ? 1 : 0) - (input.down('KeyA') ? 1 : 0),
        sprint: input.down('ShiftLeft'), crouch: input.down('KeyC') || input.down('ControlLeft'), jump: input.hit('Space'),
        lean: (input.down('KeyE') ? 1 : 0) - (input.down('KeyQ') ? 1 : 0), aiming: input.aim && !!g, look, sens: SENS,
      } : { fwd: 0, right: 0, sprint: false, crouch: player.crouch, jump: false, lean: 0, aiming: false, look: [0, 0], sens: SENS };
      if (!body.dead) stepPlayer(player, ctl, dt, opts.boxes);
      placeCamera(player, camera);
      camera.updateMatrixWorld();
      if (live && !body.dead) {
        if (input.hit('Digit1')) equip('primary');
        if (input.hit('Digit2')) equip('sidearm');
        if (g && input.hit('KeyR')) { const empty = g.mag === 0; if (startReload(g)) emit('reload', { gun: g.id, phase: 'start', empty }); }
        if (g && input.hit('KeyB')) emit('mode', { gun: g.id, mode: cycleMode(g) });
      }
      if (g) {
        const before = g.reloading;
        const firing = live && input.fire && !player.sprint && !body.dead;
        if (firing && g.mag === 0 && !g.held && g.reloading <= 0) emit('dry', { gun: g.id });
        const shots = tick(g, dt, firing);
        for (let i = 0; i < shots; i++) shoot(g);
        if (before > 0 && g.reloading <= 0) emit('reload', { gun: g.id, phase: 'end' });
      }
      // Recoil recovery: give back part of the climb.
      const back = Math.min(climb, climb * (g ? g.def.recoil.recover : 8) * dt * 0.6);
      player.pitch -= back;
      climb -= back;
      if (!input.fire) climb *= Math.exp(-2 * dt);
      const holdH = live && input.down('KeyH');
      const wasBandaging = body.bandaging > 0;
      tickBody(body, dt, holdH);
      if (!wasBandaging && body.bandaging > 0) emit('bandage', { phase: 'start' });
      // Footsteps every ~0.75 m walked (longer stride sprinting), only on the ground.
      if (player.onGround && player.speed > 0.6) {
        stride += player.speed * dt;
        if (stride > (player.sprint ? 1.1 : 0.75)) { stride = 0; emit('footstep', { surface: opts.surface || 'concrete', speed: player.speed }); }
      }
      placeCamera(player, camera);
      aimT = vm.update(dt, { aiming: ctl.aiming, look, speed: player.speed, sprint: player.sprint, reloading: g?.reloading > 0, adsTime: g?.def.ads || 0.2 });
      camera.fov = THREE.MathUtils.lerp(72, g?.def.adsFov || 72, aimT);
      camera.updateProjectionMatrix();
      fx.update(dt);
      // Pickups in reach (2 m, in front).
      let near = null;
      for (const p of pickups) {
        if (p.taken) continue;
        const d = Math.hypot(p.pos.x - player.pos.x, p.pos.z - player.pos.z);
        if (d < 2) { near = p; break; }
      }
      hud.prompt(near ? `F  ${near.label}` : '');
      if (near && live && input.hit('KeyF')) { near.take(this); emit('loot:take', { item: near.label }); }
      hud.update(dt, guns[slot], body);
      input.endFrame();
      if (body.dead && !this.deadSent) { this.deadSent = true; emit('player:dead'); }
    },
    resize(aspect) { camera.aspect = aspect; camera.updateProjectionMatrix(); },
  };
  return api;
}
