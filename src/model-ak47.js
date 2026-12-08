// The AK-47: the AK-74M Zenitco model (CC BY 4.0, D_U) stripped of its Zenitco kit and given classic wood furniture and a slant brake.
import * as THREE from 'three';
import { loadModel } from './loader.js';

/** Zenitco parts hidden on the classic AK-47; on day 8 they come back as workbench attachments. */
export const ZENITCO_PARTS = { muzzle: 'dtk1', grip: 'rk9', rail: 'b13', handguard: 'b10', foregrip: 'rk1', stock: 'pt1', optic: 'vzor1' };
const HIDE = new RegExp(`^(${Object.values(ZENITCO_PARTS).join('|')})`);

/** In model units (barrel along +x, bore at y 0.19). Used by the viewmodel for the muzzle and the sight line. */
export const AK_POINTS = { muzzle: new THREE.Vector3(5.36, 0.19, 0), sightY: 0.71, length: 10 };

const wood = new THREE.MeshStandardMaterial({ color: 0x7b3e1c, roughness: 0.62, metalness: 0, flatShading: true });
const steel = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.45, metalness: 0.7, flatShading: true });

function extrude(points, depth, mat) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
  g.translate(0, 0, -depth / 2);
  return new THREE.Mesh(g, mat);
}

function furniture() {
  const g = new THREE.Group();
  g.name = 'ak47-furniture';
  // Lower handguard, upper handguard, pistol grip, fixed stock, slant brake.
  // Child order is part of the workbench contract (attachments-model.js hides them by index): keep it, names are for reading.
  const named = (m, name) => { m.name = name; return m; };
  g.add(named(extrude([[1.55, 0.02], [3.45, 0.06], [3.45, 0.42], [1.55, 0.42]], 0.4, wood), 'lower-handguard'));
  g.add(named(extrude([[1.95, 0.44], [3.25, 0.44], [3.2, 0.62], [2.0, 0.62]], 0.28, wood), 'upper-handguard'));
  g.add(named(extrude([[-0.72, -0.05], [-0.42, -0.05], [-0.72, -1.12], [-1.05, -1.08]], 0.3, wood), 'grip'));
  g.add(named(extrude([[-1.15, 0.42], [-1.15, -0.12], [-4.15, -0.95], [-4.2, -0.02], [-2.2, 0.22]], 0.36, wood), 'stock'));
  const brake = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.36, 8).rotateZ(Math.PI / 2), steel);
  brake.position.set(5.16, 0.19, 0);
  brake.name = 'brake';
  g.add(brake);
  return g;
}

/** Resolves to a Group: the AK-47 with barrel along +x, origin at the receiver, in model units. */
export async function buildAk47() {
  const scene = await loadModel('assets/models/ak-74m-zenitco.glb');
  scene.traverse((o) => {
    if (o.name && HIDE.test(o.name)) o.visible = false;
    if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; }
  });
  const g = new THREE.Group();
  g.name = 'ak47';
  g.add(scene, furniture());
  return g;
}
