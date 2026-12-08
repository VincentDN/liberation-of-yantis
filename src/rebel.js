// The rebel body: the baked heavy Claudov soldier (rebel.glb), dressed in militia cosmetics, posed from data/poses.json, with idle shifting.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/SkeletonUtils.js';
import { loadCatalogue, item } from './cosmetics.js';
import { buildGear, headShape } from './rebel-gear.js';

const loader = new GLTFLoader();
const cache = new Map();
let posesP = null;
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const D2R = Math.PI / 180;
const AXES = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };

const loadGlb = (url) => (cache.has(url) ? cache : cache.set(url, loader.loadAsync(url))).get(url);
export const loadPoses = () => (posesP ??= fetch('data/poses.json').then((r) => r.json()));

/** Base local quaternion, position and scale of each bone for a pose record (degrees XYZ, as stored in data/poses.json). */
export function poseTargets(pose, restPos = {}) {
  const out = {};
  for (const [name, b] of Object.entries(pose.bones)) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(b.rot[0] * D2R, b.rot[1] * D2R, b.rot[2] * D2R, 'XYZ'));
    out[name] = { q, p: b.pos ? new THREE.Vector3(...b.pos) : restPos[name]?.clone(), s: b.scale ?? 1 };
  }
  return out;
}

/** The idle loop as an AnimationClip: the pose plus the motion layers (rotations in the parent's space, small moves), sampled 8 times a second. */
export function idleClip(base, motion, fps = 8) {
  const T = motion.period, n = Math.round(T * fps) + 1, times = Float32Array.from({ length: n }, (_, i) => (i / (n - 1)) * T);
  const tracks = [], bones = [...new Set(motion.layers.map((l) => l.bone))].filter((b) => base[b]);
  const wave = (l, t) => Math.sin(2 * Math.PI * ((l.cycles * t) / T + (l.phase || 0)));
  const dq = new THREE.Quaternion();
  for (const bone of bones) {
    const rot = new Float32Array(n * 4), pos = new Float32Array(n * 3), layers = motion.layers.filter((l) => l.bone === bone);
    let moves = false;
    times.forEach((t, i) => {
      const q = base[bone].q.clone(), p = base[bone].p ? base[bone].p.clone() : new THREE.Vector3();
      for (const l of layers) {
        if (l.axis) q.premultiply(dq.setFromAxisAngle(AXES[l.axis], l.deg * D2R * wave(l, t)));
        if (l.move) { moves = true; p.addScaledVector(new THREE.Vector3(...l.move), wave(l, t)); }
      }
      q.toArray(rot, i * 4);
      p.toArray(pos, i * 3);
    });
    tracks.push(new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, times, rot));
    if (moves) tracks.push(new THREE.VectorKeyframeTrack(`${bone}.position`, times, pos));
  }
  return new THREE.AnimationClip('idle-shift', T, tracks);
}

function dress(group) {
  const mats = {};
  group.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    const name = o.material.name;
    o.material = mats[name] ??= new THREE.MeshStandardMaterial({ name, vertexColors: true, roughness: name === 'gear' ? 0.75 : 0.92, metalness: 0 });
  });
  return mats;
}

/**
 * Contract (docs/LANES.md): buildRebel(looks) -> Promise<{ group, mixer, setLooks(looks), idle() }>.
 * Also: pose(name) for the static poses, hold(gunGroup, key) to put a gun in the right hand, update(dt) = mixer.update.
 */
export async function buildRebel(looks = {}) {
  const [gltf, , data] = await Promise.all([loadGlb('assets/models/rebel.glb'), loadCatalogue(), loadPoses()]);
  const group = cloneSkinned(gltf.scene);
  group.name = 'rebel';
  const mats = dress(group);
  const bones = {};
  group.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  const restPos = Object.fromEntries(Object.entries(bones).map(([k, b]) => [k, b.position.clone()]));
  const skinned = group.getObjectByProperty('isSkinnedMesh', true);
  const head = headShape(skinned);
  const gear = buildGear(skinned, head);
  const mixer = new THREE.AnimationMixer(group);
  const gunSlot = new THREE.Group();
  gunSlot.name = 'gun-slot';
  let action = null, current = 'idle';

  function pose(name = 'idle') {
    const P = data.poses[name];
    if (!P) throw new Error(`no pose '${name}'`);
    current = name;
    action?.stop();
    action = null;
    for (const [bone, t] of Object.entries(poseTargets(P, restPos))) {
      const b = bones[bone];
      if (!b) continue;
      b.quaternion.copy(t.q);
      if (t.p) b.position.copy(t.p);
      b.scale.setScalar(t.s);
    }
    const g = P.gun, hand = bones[g.bone];
    hand.add(gunSlot);
    gunSlot.position.set(...g.pos);
    gunSlot.quaternion.setFromEuler(new THREE.Euler(g.rot[0] * D2R, g.rot[1] * D2R, g.rot[2] * D2R, 'XYZ'));
    group.updateMatrixWorld(true);
  }

  function idle() {
    pose('idle');
    if (still()) return null; // reduced motion: the pose holds still
    action = mixer.clipAction(idleClip(poseTargets(data.poses.idle, restPos), data.motion));
    action.play();
    return action;
  }

  function setLooks(next) {
    looks = { ...looks, ...next };
    mats.shirt?.color.set(item('shirt', looks.shirt).colour);
    mats.pants?.color.set(item('pants', looks.pants).colour);
    gear.set({ bandana: item('bandana', looks.bandana), hat: item('hat', looks.hat) });
    return looks;
  }

  /** Puts a gun model in the hands; key picks its fit from data/poses.json gunModels. Pass null to empty the hands. */
  function hold(gun, key = 'ak47') {
    gunSlot.clear();
    if (!gun) return;
    const fit = data.gunModels[key] || data.gunModels.ak47;
    gun.position.set(...fit.pos);
    gun.rotation.set(fit.rot[0] * D2R, fit.rot[1] * D2R, fit.rot[2] * D2R);
    gun.scale.setScalar(fit.scale);
    gunSlot.add(gun);
  }

  setLooks(looks);
  pose('idle');
  return { group, mixer, bones, setLooks, idle, pose, hold, update: (dt) => mixer.update(dt), get looks() { return looks; }, get current() { return current; } };
}

/** Occupier body for the raid lane: same skeleton and poses, helmet, mask and plate carrier baked in. variant is reserved (one look for now). */
export async function buildOccupierBody(variant = 'rifleman') {
  const [gltf, data] = await Promise.all([loadGlb('assets/models/occupier.glb'), loadPoses()]);
  const group = cloneSkinned(gltf.scene);
  group.name = `occupier-${variant}`;
  dress(group);
  const bones = {};
  group.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  const restPos = Object.fromEntries(Object.entries(bones).map(([k, b]) => [k, b.position.clone()]));
  const pose = (name = 'ready') => {
    for (const [bone, t] of Object.entries(poseTargets(data.poses[name], restPos))) {
      if (!bones[bone]) continue;
      bones[bone].quaternion.copy(t.q);
      if (t.p) bones[bone].position.copy(t.p);
      bones[bone].scale.setScalar(t.s);
    }
  };
  pose('ready');
  return { group, bones, pose, mixer: new THREE.AnimationMixer(group) };
}
