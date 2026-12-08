// Placeholder Occupier body (capsule-and-box soldier with helmet and rifle) until the operator lane ships buildOccupierBody.
import * as THREE from 'three';
import { PAL } from './level-kit.js';

const mat = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
const M = { uniform: mat(PAL.occupier), dark: mat(0x2c333a), skin: mat(0xb08a6a), steel: mat(0x3a3d40), wood: mat(0x5a3d22), cap: mat(0x2a3a52) };
const G = {
  leg: new THREE.BoxGeometry(0.17, 0.85, 0.2).translate(0, -0.42, 0),
  torso: new THREE.BoxGeometry(0.46, 0.62, 0.28).translate(0, 0.31, 0),
  head: new THREE.IcosahedronGeometry(0.13, 1),
  helmet: new THREE.SphereGeometry(0.16, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2),
  cap: new THREE.CylinderGeometry(0.15, 0.14, 0.1, 8),
  arm: new THREE.BoxGeometry(0.12, 0.12, 0.5).translate(0, 0, -0.25),
  rifle: new THREE.BoxGeometry(0.06, 0.12, 0.9).translate(0, 0, -0.35),
  pistol: new THREE.BoxGeometry(0.04, 0.1, 0.22).translate(0, 0, -0.1),
};

/**
 * Builds a soldier: `root` stands on its feet at y = 0. Every mesh carries `userData.part` ('head', 'body', 'legs') for hit
 * damage. `pose(state)` sets { walk (phase), crouch 0..1, aim 0..1 }. The operator lane can swap this through `setBodyBuilder`.
 */
export function capsuleSoldier(kind) {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.92;
  root.add(hips);
  const legL = new THREE.Mesh(G.leg, M.dark), legR = new THREE.Mesh(G.leg, M.dark);
  legL.position.x = -0.11; legR.position.x = 0.11;
  const torso = new THREE.Mesh(G.torso, M.uniform);
  const head = new THREE.Mesh(G.head, M.skin);
  head.position.y = 0.78;
  const hat = new THREE.Mesh(kind === 'officer' ? G.cap : G.helmet, kind === 'officer' ? M.cap : M.steel);
  hat.position.y = kind === 'officer' ? 0.88 : 0.8;
  head.userData.part = hat.userData.part = 'head';
  legL.userData.part = legR.userData.part = 'legs';
  torso.userData.part = 'body';
  const arms = new THREE.Group();
  arms.position.set(0, 0.5, 0);
  const armL = new THREE.Mesh(G.arm, M.uniform), armR = new THREE.Mesh(G.arm, M.uniform);
  armL.position.x = -0.2; armR.position.x = 0.2;
  armL.userData.part = armR.userData.part = 'body';
  const gun = new THREE.Mesh(kind === 'officer' ? G.pistol : G.rifle, kind === 'officer' ? M.steel : M.wood);
  gun.position.set(0.08, 0.02, -0.4);
  gun.userData.part = 'body';
  arms.add(armL, armR, gun);
  hips.add(legL, legR, torso, head, hat, arms);
  root.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return {
    root, gun,
    /** Muzzle height above the feet when standing or crouched, for shots and sight. */
    eyeHeight: (crouch) => 1.7 - crouch * 0.55,
    pose({ walk = 0, crouch = 0, aim = 0 }) {
      hips.position.y = 0.92 - crouch * 0.5;
      legL.rotation.x = Math.sin(walk) * 0.5 - crouch * 1.1;
      legR.rotation.x = -Math.sin(walk) * 0.5 - crouch * 1.1;
      torso.rotation.x = -crouch * 0.25;
      arms.rotation.x = -0.9 + aim * 0.9;
    },
  };
}

let builder = capsuleSoldier;
/** Lets the operator lane's `buildOccupierBody` replace the placeholder (same returned shape: root, gun, eyeHeight, pose). */
export function setBodyBuilder(fn) { builder = fn; }
export const buildSoldier = (kind) => builder(kind);

/**
 * Starts loading the operator lane's baked Occupier body (src/rebel-occupier.js) and swaps it in once loaded. Raids that start
 * before it arrives, or builds without that module, keep the capsule soldier. Resolves to true when the real body is in use.
 */
export const bodiesReady = typeof document === 'undefined' ? Promise.resolve(false) :
  import('./rebel-occupier.js')
    .then(async (m) => { await m.preloadOccupiers(); setBodyBuilder(m.occupierBody); return true; })
    .catch((e) => { console.warn('[raid] Occupier body not loaded, using capsules:', e.message); return false; });
