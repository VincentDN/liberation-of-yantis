// A low-poly PM-style pistol built in code: slide, frame, grip, trigger guard; barrel along +x like the AK, in the same units.
import * as THREE from 'three';

export const PM_POINTS = { muzzle: new THREE.Vector3(1.55, 0.32, 0), sightY: 0.52, length: 1.75 };

export function buildPm() {
  const blued = new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.4, metalness: 0.75, flatShading: true });
  const bakelite = new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 0.7, flatShading: true });
  const g = new THREE.Group();
  g.name = 'pm';
  const box = (w, h, d, x, y, mat, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, 0); m.rotation.z = rz; g.add(m); return m; };
  box(1.6, 0.36, 0.26, 0.7, 0.32, blued); // slide
  box(1.3, 0.2, 0.22, 0.75, 0.06, blued); // frame
  box(0.42, 0.9, 0.28, -0.02, -0.36, bakelite, -0.25); // grip
  box(0.06, 0.08, 0.06, 1.42, 0.54, blued); // front sight
  box(0.12, 0.08, 0.2, 0.0, 0.54, blued); // rear sight
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 4, 8, Math.PI), blued);
  guard.rotation.z = Math.PI;
  guard.position.set(0.5, -0.04, 0);
  g.add(guard);
  return g;
}
