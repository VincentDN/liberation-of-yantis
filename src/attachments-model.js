// Shows the fitted parts on an AK-47 model (buildAk47 in model-ak47.js): toggles Zenitco and wood parts, loads looted part models.
import * as THREE from 'three';
import { loadModel } from './loader.js';
import { ATTACHMENTS, normaliseMods } from './attachments.js';

const ZEN_ROOT = 'GLTF_SceneRootNode';
const B13 = 'b13'; // Zenitco B-13 rail: shown whenever an optic is fitted

function zenNodes(ak) {
  const root = ak.getObjectByName(ZEN_ROOT);
  return root ? root.children : [];
}

/** Load the part's node out of its file, oriented, scaled and anchored at its seat. Cached per part id. */
const built = new Map();
function buildPart(p) {
  if (!built.has(p.id)) {
    built.set(p.id, loadModel(p.look.glb).then((src) => {
      src.updateMatrixWorld(true);
      const node = src.getObjectByName(p.look.node);
      if (!node) throw new Error(`${p.look.glb} has no node ${p.look.node}`);
      const inner = new THREE.Group();
      inner.attach(node);
      const wrap = new THREE.Group();
      wrap.add(inner);
      wrap.rotation.set(...(p.look.rot || [0, 0, 0]));
      wrap.scale.setScalar(p.look.scale || 1);
      const seat = new THREE.Group();
      seat.add(wrap);
      seat.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(wrap);
      const at = (i) => {
        const a = p.look.anchor?.[i] || 'c';
        return a === 'min' ? box.min.getComponent(i) : a === 'max' ? box.max.getComponent(i) : (box.min.getComponent(i) + box.max.getComponent(i)) / 2;
      };
      wrap.position.set(p.look.seat[0] - at(0), p.look.seat[1] - at(1), p.look.seat[2] - at(2));
      seat.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; } });
      return seat;
    }));
  }
  return built.get(p.id).then((g) => g.clone(true));
}

/** A copy of a model node stretched downward (AK frame) from `pivotY`: the long magazine. The original node stays hidden. */
function stretched(ak, node, k, pivotY) {
  ak.updateMatrixWorld(true);
  const copy = node.clone(true);
  copy.visible = true;
  const inAk = new THREE.Matrix4().copy(ak.matrixWorld).invert().multiply(node.matrixWorld);
  copy.matrixAutoUpdate = false;
  copy.matrix.copy(inAk);
  const g = new THREE.Group();
  g.scale.y = k;
  g.position.y = pivotY * (1 - k);
  g.add(copy);
  return g;
}

/**
 * Show the parts in `mods` on `ak` (a group from buildAk47). Zenitco and wood parts switch at once; looted part models load and
 * appear when ready. Resolves when every part is in place. Safe to call again with new mods; old loaded parts are removed.
 */
export async function applyMods(ak, mods) {
  const m = normaliseMods(mods);
  const fitted = new Set(Object.values(m));
  const wanted = ATTACHMENTS.filter((a) => fitted.has(a.id));
  const zen = zenNodes(ak);
  const furniture = ak.getObjectByName('ak47-furniture')?.children || [];
  // Everything any part can show starts hidden; the fitted parts switch theirs back on.
  for (const a of ATTACHMENTS) {
    if (a.look.zen) for (const n of zen) if (n.name.startsWith(a.look.zen)) n.visible = false;
    for (const i of [].concat(a.look.furn ?? [])) if (furniture[i]) furniture[i].visible = false;
  }
  for (const n of zen) if (n.name.startsWith(B13)) n.visible = m.optic !== 'optic-irons';
  const token = (ak.userData.modsToken = (ak.userData.modsToken || 0) + 1);
  const old = ak.getObjectByName('ak47-parts');
  if (old) ak.remove(old);
  const parts = new THREE.Group();
  parts.name = 'ak47-parts';
  ak.add(parts);
  const loads = [];
  for (const a of wanted) {
    if (a.look.zen) {
      for (const n of zen) {
        if (!n.name.startsWith(a.look.zen)) continue;
        if (a.look.stretch) parts.add(stretched(ak, n, a.look.stretch, a.look.pivotY ?? 0));
        else n.visible = true;
      }
    }
    for (const i of [].concat(a.look.furn ?? [])) if (furniture[i]) furniture[i].visible = true;
    if (a.look.glb) loads.push(buildPart(a).then((g) => { if (ak.userData.modsToken === token) parts.add(g); }));
  }
  await Promise.all(loads);
  return ak;
}
