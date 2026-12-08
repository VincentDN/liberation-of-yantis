// Occupier soldier body for the raid lane: the baked heavy soldier with helmet, mask and carrier, procedural walk / crouch / aim, hit proxies.
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/SkeletonUtils.js';
import { loadGlb, dress, loadPoses, poseTargets } from './rebel.js';
import { buildAk47 } from './model-ak47.js';
import { buildPm } from './model-pm.js';

const D2R = Math.PI / 180;
const X = new THREE.Vector3(1, 0, 0);
const TINT = { rifleman: 0xffffff, sentry: 0xd8dccf, officer: 0x9ca3b4 };
let loaded = null;

/** Loads the Occupier model, poses and rifle once; occupierBody() is synchronous after this resolves. */
export function preloadOccupiers() {
  loaded ??= Promise.all([loadGlb('assets/models/rebel-occupier.glb'), loadPoses(), buildAk47().catch(() => null)])
    .then(([gltf, data, gun]) => (loaded = { gltf, data, gun }));
  return loaded instanceof Promise ? loaded : Promise.resolve(loaded);
}

/** Invisible boxes that follow the bones, tagged userData.part for hit damage (the skinned body itself is not ray-tested). */
function hitProxies(bones, skel) {
  const rest = (n) => skel.boneInverses[skel.bones.indexOf(bones[n])].clone().invert();
  const at = (n) => new THREE.Vector3().setFromMatrixPosition(rest(n));
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const seg = (bone, a, b, w, d, part) => {
    const dir = new THREE.Vector3().subVectors(b, a), len = dir.length();
    const g = new THREE.BoxGeometry(w, len, d).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()))
      .translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2).applyMatrix4(rest(bone).invert());
    const m = new THREE.Mesh(g, hidden);
    m.userData.part = part;
    bones[bone].add(m);
  };
  const neck = at('neck'), head = at('head');
  seg('head', neck.clone().lerp(head, 0.6), head.clone().add(new THREE.Vector3(0, 0.2, 0)), 0.27, 0.29, 'head');
  seg('spine', at('pelvis').add(new THREE.Vector3(0, 0.05, 0)), neck, 0.5, 0.34, 'body');
  for (const s of ['L', 'R']) {
    seg(`upperArm${s}`, at(`upperArm${s}`), at(`foreArm${s}`), 0.14, 0.14, 'body');
    seg(`thigh${s}`, at(`thigh${s}`), at(`shin${s}`), 0.2, 0.2, 'legs');
    seg(`shin${s}`, at(`shin${s}`), at(`foot${s}`), 0.16, 0.16, 'legs');
  }
}

/**
 * Raid lane contract (setBodyBuilder in src/ai-body.js): kind 'rifleman' | 'sentry' | 'officer' ->
 * { root (feet at y 0, facing -z), gun, eyeHeight(crouch), pose({ walk phase, crouch 0..1, aim 0..1 }) }. Call preloadOccupiers() first.
 */
export function occupierBody(kind = 'rifleman') {
  if (!loaded || loaded instanceof Promise) throw new Error('occupierBody: call preloadOccupiers() first');
  const { gltf, data, gun: ak } = loaded;
  const root = new THREE.Group();
  const body = cloneSkinned(gltf.scene);
  root.add(body);
  root.name = `occupier-${kind}`;
  const mats = dress(body);
  if (mats.gear) mats.gear.color.set(TINT[kind] ?? 0xffffff);
  const bones = {};
  let skel = null;
  body.traverse((o) => {
    if (o.isBone) bones[o.name] = o;
    if (o.isSkinnedMesh) { skel = o.skeleton; o.raycast = () => {}; o.castShadow = true; }
  });
  hitProxies(bones, skel);
  const restPos = Object.fromEntries(Object.entries(bones).map(([k, b]) => [k, b.position.clone()]));
  const ready = poseTargets(data.poses.ready, restPos), aimed = poseTargets(data.poses.aim, restPos);
  const slot = new THREE.Group();
  bones[data.poses.ready.gun.bone].add(slot);
  const g0 = data.poses.ready.gun, g1 = data.poses.aim.gun;
  const gq0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(...g0.rot.map((d) => d * D2R))), gq1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(...g1.rot.map((d) => d * D2R)));
  let gun;
  const pistol = kind === 'officer';
  if (pistol || ak) {
    gun = pistol ? buildPm() : ak.clone(true); // officers carry the PM they drop
    const fit = data.gunModels[pistol ? 'pm' : 'ak47'];
    gun.position.set(...fit.pos);
    gun.rotation.set(...fit.rot.map((d) => d * D2R));
    gun.scale.setScalar(fit.scale);
    gun.traverse((o) => { if (o.isMesh) o.userData.part = 'body'; });
  } else gun = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.9), new THREE.MeshLambertMaterial({ color: 0x333333 }));
  slot.add(gun);
  const dq = new THREE.Quaternion(), pq = new THREE.Quaternion(), rq = new THREE.Quaternion(), ax = new THREE.Vector3();
  let lastWalk = 0, stride = 0;
  /** Turns a bone about the body's own x axis (whatever its parent's frame is): limb bones carry Riposte's segment frames. */
  const bend = (b, angle) => {
    if (!angle) return;
    b.parent.updateWorldMatrix(true, false);
    b.parent.getWorldQuaternion(pq);
    root.getWorldQuaternion(rq);
    ax.copy(X).applyQuaternion(rq).applyQuaternion(pq.invert());
    b.quaternion.premultiply(dq.setFromAxisAngle(ax, angle));
  };

  function pose({ walk = 0, crouch = 0, aim = 0 } = {}) {
    for (const [name, b] of Object.entries(bones)) {
      const a = ready[name], z = aimed[name];
      if (!a) continue;
      b.quaternion.slerpQuaternions(a.q, z.q, aim);
      if (a.p) b.position.lerpVectors(a.p, z.p || a.p, aim);
      b.scale.setScalar(aim < 0.5 ? a.s : z.s);
    }
    slot.position.lerpVectors(new THREE.Vector3(...g0.pos), new THREE.Vector3(...g1.pos), aim);
    slot.quaternion.slerpQuaternions(gq0, gq1, aim);
    // legs: the stride grows while the walk phase moves and settles when it stops; knee lifts on the forward swing;
    // crouch folds hips, knees and ankles
    stride += ((walk !== lastWalk ? 1 : 0) - stride) * 0.2;
    lastWalk = walk;
    const sw = 0.42 * stride * (1 - crouch * 0.6);
    bones.pelvis.position.y -= crouch * 0.4 - Math.abs(Math.cos(walk)) * 0.02 * stride * (1 - crouch);
    bones.pelvis.position.z += crouch * 0.1;
    bend(bones.spine, -0.3 * crouch);
    for (const [s, ph] of [['L', 0], ['R', Math.PI]]) {
      const w = Math.sin(walk + ph), lift = Math.max(0, Math.cos(walk + ph)) * stride;
      bend(bones[`thigh${s}`], w * sw + crouch * 1.25);
      bend(bones[`shin${s}`], -lift * 0.8 * (1 - crouch) - crouch * 2.1);
      bend(bones[`foot${s}`], crouch * 0.85);
    }
  }
  pose();
  return { root, gun, bones, eyeHeight: (crouch) => 1.62 - crouch * 0.5, pose };
}

/** Contract name in docs/LANES.md: async, resolves to the same body (preloads on first use). */
export async function buildOccupierBody(variant = 'rifleman') {
  await preloadOccupiers();
  return occupierBody(variant);
}
