// The AK-47: suspensy's AKMN and AKMN Zenitco models (CC BY 4.0), merged in Blender into one GLB with a node per part.
import * as THREE from 'three';
import { loadModel } from './loader.js';

/**
 * Part nodes in assets/models/akm.glb (built by the workbench lane in Blender, AK model units). `base` is always shown; of the
 * rest, CLASSIC shows the plain AK-47 and the workbench (attachments-model.js) switches the others on.
 */
export const AK_NODES = ['base', 'muzzle-slant', 'handguard-wood', 'handguard-zenitco', 'rail-b13', 'grip-wood', 'grip-rk3',
  'stock-wood', 'stock-pt1', 'mag-30', 'mag-bakelite', 'mag-polymer'];
const CLASSIC = new Set(['base', 'muzzle-slant', 'handguard-wood', 'grip-wood', 'stock-wood', 'mag-30']);

/** The Zenitco parts of the model, by slot (kept for older callers; the workbench data is the full list). */
export const ZENITCO_PARTS = { grip: 'grip-rk3', rail: 'rail-b13', handguard: 'handguard-zenitco', stock: 'stock-pt1', mag: 'mag-polymer' };

/** In model units (barrel along +x, bore at y 0.185, 1 unit = 0.1038 m). Used by the viewmodel for the muzzle and the sight line. */
export const AK_POINTS = { muzzle: new THREE.Vector3(5.08, 0.185, 0), sightY: 0.69, length: 10 };

/** Resolves to a Group: the AK-47 with barrel along +x, origin at the receiver, in model units. */
export async function buildAk47() {
  const scene = await loadModel('assets/models/akm.glb');
  for (const c of scene.children) c.visible = CLASSIC.has(c.name);
  scene.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; } });
  scene.name = 'akm';
  const g = new THREE.Group();
  g.name = 'ak47';
  g.add(scene);
  return g;
}
