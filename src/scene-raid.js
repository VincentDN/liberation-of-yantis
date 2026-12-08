// Raid placeholder (day 1): a lit test yard with crates; Extract or Die end it. The first-person shooter replaces this on days 2-4.
import * as THREE from 'three';
import { region } from './campaign.js';
import { el, button } from './dom.js';

let scene, camera, t = 0;

function build() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x6d7a78);
  scene.fog = new THREE.Fog(0x6d7a78, 20, 90);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x6b6247 }));
  scene.add(ground, new THREE.HemisphereLight(0xdfe6e0, 0x3a3326, 1.4));
  const sun = new THREE.DirectionalLight(0xffe8c0, 2);
  sun.position.set(20, 40, 10);
  scene.add(sun);
  const crate = new THREE.BoxGeometry(1.2, 1.2, 1.2);
  const wood = new THREE.MeshLambertMaterial({ color: 0x6e5a3a });
  for (let i = 0; i < 24; i++) {
    const b = new THREE.Mesh(crate, wood);
    b.position.set(Math.sin(i * 2.4) * (6 + i), 0.6, Math.cos(i * 2.4) * (6 + i));
    scene.add(b);
  }
  camera = new THREE.PerspectiveCamera(70, 1, 0.05, 300);
}

export function enter(game, data) {
  if (!scene) build();
  resize(innerWidth / innerHeight);
  game.raid = { region: data.region };
  const panel = el('section', { className: 'panel' },
    el('h2', { textContent: `Raid: ${region(data.region).name}` }),
    el('p', { textContent: 'Placeholder raid. The first-person extraction raid lands on days 2 to 4.' }),
    button('Extract', () => game.go('extracted', { outcome: 'extracted' }), 'go'),
    button('Killed in action', () => game.go('killed', { outcome: 'killed' })));
  game.ui.append(el('div'), panel);
  panel.querySelector('button').focus();
}

export function resize(aspect) {
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}

export function frame(dt) {
  t += dt * 0.2;
  camera.position.set(0, 1.7, 0);
  camera.rotation.set(0, t, 0);
  return { scene, camera };
}
