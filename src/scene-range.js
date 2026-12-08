// The bunker range: a plain concrete firing range with steel plates and poppers at 10, 25 and 50 m, and every gun on the table.
import * as THREE from 'three';
import { createFps } from './fps.js';
import { el, button } from './dom.js';
import { input } from './input.js';
import { newAk47, allPartsStash } from './attachments.js';
import { openWorkbench } from './workbench.js';

const LEN = 62, W = 12, H = 3.6;
let fps = null, scene = null, gameRef = null, pauseEl = null;
const rangeBench = { weapon: newAk47(), stash: allPartsStash(9) }; // every part to try (P0-3)

function concrete(c = 0x8b8a84) { return new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, flatShading: true }); }

function buildBunker() {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x1b1c1a);
  s.fog = new THREE.Fog(0x1b1c1a, 30, 90);
  const boxes = [], solids = [];
  const block = (w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.userData.surface = 'concrete';
    s.add(m);
    solids.push(m);
    boxes.push(new THREE.Box3().setFromObject(m));
    return m;
  };
  const wall = concrete(), floor = concrete(0x5d5c57), dark = concrete(0x3d3c38);
  block(W, 0.2, LEN, 0, -0.1, -LEN / 2 + 6, floor);
  block(W, 0.3, LEN, 0, H + 0.15, -LEN / 2 + 6, dark);
  block(0.4, H, LEN, -W / 2 - 0.2, H / 2, -LEN / 2 + 6, wall);
  block(0.4, H, LEN, W / 2 + 0.2, H / 2, -LEN / 2 + 6, wall);
  block(W, H, 0.4, 0, H / 2, 6.2, wall);
  block(W, H, 1.2, 0, H / 2, -LEN + 5.4, concrete(0x6d5a44)); // earth backstop
  block(W - 2, 1.05, 0.5, 0, 0.525, -1.5, dark); // firing line counter
  block(3, 0.9, 1, -3.5, 0.45, 3.5, concrete(0x5a4a36)); // gun table
  // Pillars and ceiling lamps.
  for (let z = -6; z > -LEN + 8; z -= 12) {
    block(0.6, H, 0.6, -W / 2 + 0.3, H / 2, z, wall);
    block(0.6, H, 0.6, W / 2 - 0.3, H / 2, z, wall);
  }
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffe2a8 });
  for (let z = 4; z > -LEN + 8; z -= 10) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.2), lampMat);
    lamp.position.set(0, H - 0.05, z);
    s.add(lamp);
  }
  for (const z of [2, -12, -26, -42]) { const l = new THREE.PointLight(0xffe0b0, 90, 30, 1.4); l.position.set(0, H - 0.4, z); s.add(l); }
  s.add(new THREE.HemisphereLight(0xbfc4c0, 0x3a332a, 1.6));
  return { s, boxes, solids };
}

function plate(scene, x, z, r, popper) {
  const steel = new THREE.MeshStandardMaterial({ color: 0xc8c2b4, roughness: 0.5, metalness: 0.5, flatShading: true });
  const g = new THREE.Group();
  const face = popper
    ? new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.0, 0.04), steel)
    : new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.03, 12).rotateX(Math.PI / 2), steel);
  face.position.y = popper ? 0.5 : 1.3;
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, popper ? 0.1 : 1.3, 0.06), concrete(0x333333));
  post.position.y = popper ? 0.05 : 0.65;
  g.add(face, post);
  g.position.set(x, 0, z);
  let flash = 0, down = 0;
  g.userData.target = {
    hits: 0,
    hit() { this.hits++; flash = 0.12; if (popper) down = 2.5; },
    update(dt) {
      flash = Math.max(0, flash - dt);
      steel.color.setHex(flash > 0 ? 0xff5533 : 0xc8c2b4);
      if (popper) { down = Math.max(0, down - dt); face.rotation.x += ((down > 0 ? -1.4 : 0) - face.rotation.x) * Math.min(1, 12 * dt); }
    },
  };
  scene.add(g);
  return g;
}

function rack(scene, fpsRef) {
  const items = [
    { label: 'Take the AK-47', x: -4.4, make: () => fpsRef.give('primary', 'ak47', 120), model: 0x7b3e1c },
    { label: 'Take the PM pistol', x: -3.5, make: () => fpsRef.give('sidearm', 'pm', 32), model: 0x24262a },
    { label: 'Open the workbench', x: -5.3, model: 0x6b6b6b, again: true, make: () => {
      input.unlock();
      const st = rangeBench;
      openWorkbench(document.body, st.weapon, st.stash, (w, s) => { st.weapon = w; st.stash = s; fpsRef.modAk(w); });
    } },
    { label: 'Take ammunition', x: -2.6, make: () => { for (const g of Object.values(fpsRef.guns)) g.reserve += g.def.mag * 3; }, model: 0x3d5a2a, again: true },
  ];
  for (const it of items) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.25), new THREE.MeshStandardMaterial({ color: it.model }));
    m.position.set(it.x, 0.96, 3.5);
    scene.add(m);
    fpsRef.addPickup({ pos: m.position, label: it.label, take() { it.make(); if (!it.again) { this.taken = true; m.visible = false; } } });
  }
}

export async function enter(game) {
  gameRef = game;
  const { s, boxes, solids } = buildBunker();
  scene = s;
  const targets = [...solids];
  const ranges = [10, 25, 50];
  ranges.forEach((d, i) => { targets.push(plate(s, -3 + i * 3, -1.5 - d, 0.25, false)); targets.push(plate(s, -1.5 + i * 3, -1.5 - d, 0, true)); });
  fps = await createFps({ scene: s, ui: game.ui, spawn: { x: 0, z: 2, yaw: 0 }, boxes, targets, guns: { primary: 'ak47', sidearm: 'pm' }, test: game.test });
  rack(s, fps);
  fps.modAk(rangeBench.weapon);
  s.userData.plates = targets.filter((t) => t.userData.target);
  pauseEl = el('section', { className: 'panel range-pause' },
    el('h2', { textContent: 'Bunker range' }),
    el('p', { textContent: 'Click to play. Plates at 10, 25 and 50 m; poppers fall and reset. Guns, ammunition and the AK-47 workbench on the table behind you.' }),
    button('Back to the menu', () => game.go('leave')));
  game.ui.append(pauseEl);
  game.renderer.domElement.onclick = () => input.lock(game.renderer.domElement);
}

export function exit(game) {
  input.unlock();
  game.renderer.domElement.onclick = null;
  fps = null;
}

export function resize(aspect) { fps?.resize(aspect); }

export function frame(dt) {
  if (!fps) return null;
  fps.update(dt);
  for (const p of scene.userData.plates) p.userData.target.update(dt);
  pauseEl.style.display = input.locked || gameRef.test ? 'none' : '';
  return { scene, camera: fps.camera };
}

export const debug = () => fps;
export const debugHits = () => scene.userData.plates.reduce((n, p) => n + p.userData.target.hits, 0);
