// The operator screen's backdrop: a dim resistance armoury (concrete, lockers, crates, a hanging lamp) lit like a portrait, camera waist-up.
import * as THREE from 'three';

const mat = (color, roughness = 0.9, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: true });

function box(w, h, d, m, x, y, z, ry = 0) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  b.rotation.y = ry;
  b.receiveShadow = true;
  return b;
}

function locker(x, z, ry, m) {
  const g = new THREE.Group();
  g.add(box(0.6, 1.95, 0.5, m, 0, 0.975, 0));
  for (const y of [0.55, 1.45]) g.add(box(0.5, 0.04, 0.02, mat(0x1a1c18), 0, y, -0.26)); // vents
  g.add(box(0.03, 0.18, 0.03, mat(0x8a8a80, 0.4, 0.7), 0.22, 1.0, -0.27));
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  return g;
}

/** Builds the room once. Rebel stands at the origin facing -z; the camera looks at them from -z. */
export function buildRoom() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d0f0d);
  scene.fog = new THREE.Fog(0x0d0f0d, 4.5, 11);
  const concrete = mat(0x3b3d38), dark = mat(0x262823), green = mat(0x2f3a2a, 0.7, 0.3), wood = mat(0x5a4630);
  scene.add(box(14, 0.1, 14, dark, 0, -0.05, 2));
  scene.add(box(14, 5, 0.3, concrete, 0, 2.5, 2.6));
  scene.add(box(0.3, 5, 8, concrete, -3.4, 2.5, 0.5), box(0.3, 5, 8, concrete, 3.4, 2.5, 0.5));
  // painted resistance stripe on the back wall
  scene.add(box(5.2, 0.32, 0.02, mat(0x7a2219, 0.95), 0.4, 2.05, 2.44));
  for (let i = 0; i < 4; i++) scene.add(locker(-2.6 + i * 0.64, 2.15, 0, green));
  for (let i = 0; i < 3; i++) scene.add(locker(1.55 + i * 0.64, 2.15, 0, green));
  // crates and an ammo can stack to the right, a rack bar on the left
  scene.add(box(0.9, 0.55, 0.6, wood, 1.9, 0.275, 1.1, 0.3), box(0.7, 0.45, 0.5, wood, 1.85, 0.775, 1.15, 0.1), box(0.35, 0.2, 0.18, mat(0x3c4430, 0.6, 0.4), 1.75, 1.1, 1.1, -0.2));
  scene.add(box(0.05, 0.05, 2.2, mat(0x6a6a60, 0.4, 0.8), -2.2, 1.6, 0.9));
  // hanging lamp: cord, shade, warm bulb
  const lamp = new THREE.Group();
  lamp.add(box(0.01, 1.2, 0.01, mat(0x111111), 0, 0.6, 0));
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 12, 1, true), mat(0x2b3326, 0.6, 0.4));
  shade.material.side = THREE.DoubleSide;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));
  bulb.position.y = -0.06;
  lamp.add(shade, bulb);
  lamp.position.set(-0.9, 2.55, 1.3);
  scene.add(lamp);

  scene.add(new THREE.HemisphereLight(0x8a9488, 0x1a1712, 0.55));
  const key = new THREE.SpotLight(0xffd6a8, 34, 9, 0.55, 0.6, 1.6);
  key.position.set(-1.3, 2.6, -1.9);
  key.target.position.set(0, 1.25, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  const rim = new THREE.DirectionalLight(0x9fb7d6, 2.4);
  rim.position.set(1.8, 2.4, 2.2);
  const fill = new THREE.PointLight(0xffc890, 3, 4, 1.5);
  fill.position.set(-0.9, 2.4, 1.3);
  scene.add(key, key.target, rim, fill);

  const camera = new THREE.PerspectiveCamera(26, 16 / 9, 0.1, 30);
  return { scene, camera, key };
}

/** Waist-up framing: keeps the rebel's waist-to-head span in view at any aspect, slightly below eye level. */
export function frameCamera(camera, aspect) {
  camera.aspect = aspect;
  // very wide windows: open the vertical field a touch so side panels do not crowd the rebel
  camera.fov = aspect > 2.2 ? 24 : aspect < 1.5 ? 30 : 26;
  camera.updateProjectionMatrix();
  camera.position.set(0.05, 1.38, -2.95);
  camera.lookAt(0.02, 1.3, 0);
}
