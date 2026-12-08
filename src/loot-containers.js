// Lootables in a raid: crates placed by the level, Occupier bodies (the body is the container) and their dropped guns (BD-29).
import * as THREE from 'three';
import { emit } from './events.js';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { PAL } from './level-kit.js';

const LOOK = {
  crate: { size: [1, 0.8, 0.8], colour: PAL.wood, name: 'Supply crate' },
  ammo: { size: [0.8, 0.45, 0.45], colour: PAL.green, name: 'Ammo box' },
  weapons: { size: [1.6, 0.5, 0.6], colour: 0x4b5a3a, name: 'Weapons case' },
  medical: { size: [0.7, 0.45, 0.45], colour: PAL.white, name: 'Medical box' },
};
const outlineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide, transparent: true, opacity: 0.8, depthWrite: false });
/** A dropped rifle reads as one: receiver and barrel, wooden stock, curved magazine, lying on its side. */
const gunGeo = mergeGeometries([
  new THREE.BoxGeometry(0.62, 0.07, 0.05).translate(0.12, 0, 0),
  new THREE.BoxGeometry(0.3, 0.09, 0.05).translate(-0.33, -0.02, 0),
  new THREE.BoxGeometry(0.07, 0.05, 0.2).translate(0.05, 0, 0.12),
].map((g) => g.toNonIndexed()));
const pistolGeo = new THREE.BoxGeometry(0.22, 0.05, 0.12);
const gunMat = new THREE.MeshLambertMaterial({ color: 0x6a4a2a });

/** A mesh with a thin white outline shell (backside, 6 % larger), as the BD-29 idea asks for lootables. */
function outlined(geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  const shell = new THREE.Mesh(geo, outlineMat);
  shell.scale.setScalar(1.06);
  shell.name = 'outline';
  m.add(shell);
  return m;
}

/** Places the level's crates. Returns the loot state used by every other function here. */
export function makeLoot(scene, levelLoot) {
  const state = { scene, list: [], taken: [], seen: new WeakSet() };
  for (const l of levelLoot) {
    const look = LOOK[l.kind] || LOOK.crate;
    const [w, h, d] = look.size;
    const mesh = outlined(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: look.colour, flatShading: true }));
    mesh.position.set(l.x, h / 2, l.z);
    scene.add(mesh);
    state.list.push({ kind: l.kind, name: look.name, pos: new THREE.Vector3(l.x, 0, l.z), items: [...l.items], mesh });
  }
  return state;
}

/** Turns newly dead soldiers into lootables: the body holds his pockets, his gun lies beside him as its own item. */
export function syncBodies(state, occupiers) {
  for (const o of occupiers) {
    if (!o.dead || state.seen.has(o)) continue;
    state.seen.add(o);
    const a = o.actor;
    if (a.loot) state.list.push({ kind: 'body', name: a.loot.name, pos: o.pos.clone(), items: a.loot.items, mesh: null, body: o });
    if (a.gunDrop) {
      const pistol = a.gunDrop.item.id === 'pm';
      const mesh = outlined(pistol ? pistolGeo : gunGeo, gunMat);
      mesh.scale.setScalar(1.25);
      mesh.position.copy(a.gunDrop.pos).setY(o.pos.y + 0.06);
      mesh.rotation.y = o.yaw + 0.6;
      state.scene.add(mesh);
      state.list.push({ kind: 'gun', name: pistol ? 'Dropped PM' : 'Dropped AK-47', pos: a.gunDrop.pos.clone().setY(o.pos.y), items: [a.gunDrop.item], mesh });
    }
  }
}

/** The lootable the player is looking at within reach (2.2 m, in front, not empty), or null. */
export function nearestLootable(state, pos, yaw) {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  let best = null, score = Infinity;
  for (const c of state.list) {
    if (!c.items.length) continue;
    if (Math.abs(c.pos.y - pos.y) > 1.5) continue;
    const dx = c.pos.x - pos.x, dz = c.pos.z - pos.z;
    const d = Math.hypot(dx, dz);
    if (d > 2.2) continue;
    const dot = d > 0.3 ? (dx * fx + dz * fz) / d : 1;
    if (dot < 0.3) continue;
    const s = d * (2 - dot);
    if (s < score) { best = c; score = s; }
  }
  return best;
}

/** Takes one item out of a lootable into the raid haul, announces it, and removes an emptied dropped gun from the ground. */
export function takeItem(state, c, index) {
  const [item] = c.items.splice(index, 1);
  if (!item) return null;
  state.taken.push(item);
  emit('loot:take', { item });
  if (!c.items.length && c.kind === 'gun' && c.mesh) { state.scene.remove(c.mesh); c.mesh = null; }
  if (!c.items.length && c.mesh) c.mesh.getObjectByName('outline')?.removeFromParent();
  return item;
}

export function takeAll(state, c) {
  const out = [];
  while (c.items.length) out.push(takeItem(state, c, 0));
  return out;
}

export function disposeLoot(state) {
  for (const c of state.list) if (c.mesh) state.scene.remove(c.mesh);
  state.list.length = 0;
}
