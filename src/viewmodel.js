// First-person gun on screen: hip and aim positions, sway, bob, recoil kick, reload dip, simple gloved hands; gives the muzzle point.
import * as THREE from 'three';
import { buildAk47, AK_POINTS } from './model-ak47.js';
import { buildPm, PM_POINTS } from './model-pm.js';
import { applyMods } from './attachments-model.js';

const LENGTH_M = { ak47: 0.88, pm: 0.162 };
const HIP = { ak47: new THREE.Vector3(0.13, -0.15, -0.3), pm: new THREE.Vector3(0.11, -0.12, -0.3) };
const AIM_Z = { ak47: -0.24, pm: -0.32 };

function hands(colour = 0x4a4f3a) {
  const glove = new THREE.MeshStandardMaterial({ color: 0x23211d, roughness: 0.9, flatShading: true });
  const sleeve = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.95, flatShading: true });
  const arm = (gx, gy, gz, rx, ry) => {
    const a = new THREE.Group();
    const fist = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.09), glove);
    const fore = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.32), sleeve);
    fore.position.z = 0.2;
    a.add(fist, fore);
    a.position.set(gx, gy, gz);
    a.rotation.set(rx, ry, 0);
    return a;
  };
  return { glove, sleeve, arm };
}

export async function createViewmodel(camera) {
  const root = new THREE.Group();
  camera.add(root);
  const models = {};
  const h = hands();
  for (const [id, build, pts] of [['ak47', buildAk47, AK_POINTS], ['pm', buildPm, PM_POINTS]]) {
    const holder = new THREE.Group();
    const gun = await build();
    const s = LENGTH_M[id] / pts.length;
    gun.scale.setScalar(s);
    gun.rotation.y = Math.PI / 2; // barrel +x -> camera forward (-z)
    holder.add(gun);
    // Hands: trigger hand at the grip, support hand under the handguard (AK) or wrapped on the grip (pistol).
    if (id === 'ak47') holder.add(h.arm(0.0, -0.07, -0.07, 1.05, -0.35), h.arm(-0.0, -0.04, -0.4, 0.75, 0.55));
    else holder.add(h.arm(0.0, -0.06, 0.0, 1.0, -0.3), h.arm(-0.025, -0.07, 0.02, 1.0, 0.45));
    const muzzle = new THREE.Object3D();
    muzzle.position.copy(pts.muzzle);
    gun.add(muzzle);
    holder.visible = false;
    root.add(holder);
    models[id] = { holder, gun, muzzle, aimY: -pts.sightY * s, scale: s, pts };
  }
  const st = { current: null, aim: 0, kick: 0, kickRot: 0, sway: new THREE.Vector2(), bob: 0, dip: 0 };

  return {
    root,
    show(id) { for (const k in models) models[k].holder.visible = k === id; st.current = id; },
    setSleeve(hex) { h.sleeve.color.setHex(hex); },
    /** Fit workbench parts on the AK and move the muzzle and the aim line to match (def from gunStats). */
    async applyAk(mods, def) {
      const m = models.ak47;
      await applyMods(m.gun, mods);
      m.muzzle.position.x = def.muzzleX ?? m.pts.muzzle.x;
      m.aimY = -(def.sightY ?? m.pts.sightY) * m.scale;
    },
    kick(amount) { st.kick += amount; st.kickRot += amount * 2.2; },
    /** Muzzle position in world space, for flash and tracers. */
    muzzleWorld(out = new THREE.Vector3()) { return models[st.current].muzzle.getWorldPosition(out); },
    /** Per frame: aiming 0..1 target, look deltas for sway, player speed for bob, reloading flag. */
    update(dt, { aiming, look, speed, sprint, reloading, adsTime }) {
      const m = models[st.current];
      if (!m) return 0;
      st.aim += ((aiming && !reloading ? 1 : 0) - st.aim) * Math.min(1, dt / Math.max(0.05, adsTime) * 3);
      st.kick *= Math.exp(-14 * dt);
      st.kickRot *= Math.exp(-12 * dt);
      st.sway.x += (-look[0] * 0.0004 - st.sway.x) * Math.min(1, 8 * dt);
      st.sway.y += (look[1] * 0.0004 - st.sway.y) * Math.min(1, 8 * dt);
      st.bob += dt * speed * 2.2;
      st.dip += ((reloading ? 1 : 0) - st.dip) * Math.min(1, 8 * dt);
      const hip = HIP[st.current];
      const k = 1 - st.aim;
      const bobAmp = (sprint ? 0.02 : 0.008) * k * Math.min(1, speed / 3);
      m.holder.position.set(
        hip.x * k + st.sway.x * k + Math.sin(st.bob) * bobAmp,
        (hip.y * k + m.aimY * st.aim) + st.sway.y * k - Math.abs(Math.cos(st.bob)) * bobAmp - st.dip * 0.08,
        hip.z * k + AIM_Z[st.current] * st.aim + st.kick,
      );
      m.holder.rotation.set(st.kickRot + st.dip * -0.5 + (sprint ? -0.35 : 0) * k, (sprint ? 0.5 : 0) * k, st.dip * 0.3);
      return st.aim;
    },
  };
}
