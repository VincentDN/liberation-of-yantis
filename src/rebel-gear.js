// Militia head and neck gear: bandanas (face, neck, wrap) and hats (beanie, boonie), grown as skinned shells off the rebel's own head.
import * as THREE from 'three';

/** Head box in bind (model) space from the vertices whose strongest bone is the head, plus the rest matrix of the head bone. */
export function headShape(skinned) {
  const sk = skinned.skeleton, idx = (n) => sk.bones.findIndex((b) => b.name === n), ih = idx('head');
  const head = new THREE.Box3(), p = new THREE.Vector3();
  skinned.parent.traverse((m) => {
    if (!m.isSkinnedMesh) return;
    const g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pos = g.attributes.position, ix = g.index.array;
    for (const v of ix) if (strongest(si, sw, v) === ih) head.expandByPoint(p.fromBufferAttribute(pos, v));
  });
  return { head, headRest: sk.boneInverses[ih].clone().invert(), bones: { head: ih, neck: idx('neck'), chest: idx('chest') } };
}

function strongest(si, sw, v) {
  let best = 0, w = -1;
  for (let j = 0; j < 4; j++) if (sw.getComponent(v, j) > w) { w = sw.getComponent(v, j); best = si.getComponent(v, j); }
  return best;
}

const HAIR = '#3b2a1d';
const cloth = (side = THREE.FrontSide) => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0, side });

/** Cloth whose edge follows the shell's cut field (aCut < 0 is cut away), so hairlines and hems run smooth across triangles. */
function cutCloth() {
  const m = cloth();
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCut;\nvarying float vCut;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = aCut;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCut;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vCut < 0.0) discard;');
  };
  return m;
}

/**
 * A skinned shell over the body: every triangle whose three corners pass keep(u, bone) is copied, pushed out along its normals by
 * `offset` metres, and bound to the same skeleton, so it follows the pose like the body does. u = position in head units
 * (head centre 0, head half-size 1; -z is the face).
 */
function shell(meshes, shape, keep, offset) {
  const c = shape.head.getCenter(new THREE.Vector3()), h = shape.head.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const P = [], N = [], SI = [], SW = [], C = [], I = [], u = new THREE.Vector3(), p = new THREE.Vector3(), n = new THREE.Vector3();
  for (const m of meshes) {
    const g = m.geometry, A = g.attributes, ix = g.index.array, map = new Map(), ok = new Map();
    const cut = (v) => {
      if (!ok.has(v)) { p.fromBufferAttribute(A.position, v); u.subVectors(p, c).divide(h); ok.set(v, keep(u, strongest(A.skinIndex, A.skinWeight, v), p)); }
      return ok.get(v);
    };
    for (let t = 0; t < ix.length; t += 3) {
      if (Math.max(cut(ix[t]), cut(ix[t + 1]), cut(ix[t + 2])) <= 0) continue;
      for (let k = 0; k < 3; k++) {
        const v = ix[t + k];
        if (!map.has(v)) {
          map.set(v, P.length / 3);
          p.fromBufferAttribute(A.position, v); n.fromBufferAttribute(A.normal, v).normalize();
          P.push(p.x + n.x * offset, p.y + n.y * offset, p.z + n.z * offset); N.push(n.x, n.y, n.z); C.push(cut(v));
          for (let j = 0; j < 4; j++) { SI.push(A.skinIndex.getComponent(v, j)); SW.push(A.skinWeight.getComponent(v, j)); }
        }
        I.push(map.get(v));
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
  geo.setAttribute('aCut', new THREE.Float32BufferAttribute(C, 1));
  geo.setIndex(I);
  return geo;
}

/** Rigid geometry authored in head units, placed on the head bone (brims, knots, tails, the face flap). */
function rigid(geo, shape, bones) {
  const c = shape.head.getCenter(new THREE.Vector3()), h = shape.head.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  geo.scale(h.x, h.y, h.z).translate(c.x, c.y, c.z).applyMatrix4(shape.headRest.clone().invert());
  return { geo, bone: bones.head };
}

// Brow line in head units: front (z -1) at `front`, back (z +1) at `back`; above it is hat.
const above = (front, back) => (u) => u.y - ((front + back) / 2 + ((back - front) / 2) * u.z);
const isHead = (b, s) => (b === s.bones.head ? 1 : -1);
const all = (...d) => Math.min(...d);
const flap = (pts) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); return g; };

/** Each piece: { skin: [keep, offset] } (a shell) or { rigid: geometry in head units }; trim pieces take the item's trim colour. */
const PIECES = {
  'base:hair': (s) => [{ skin: [(u, b) => all(isHead(b, s), above(0.5, -0.45)(u)), 0.005] }],
  'hat:beanie': (s) => [
    { skin: [(u, b) => all(isHead(b, s), above(0.32, -0.12)(u)), 0.016] },
    { skin: [(u, b) => all(isHead(b, s), above(0.32, -0.12)(u), -above(0.52, 0.1)(u)), 0.026] },
  ],
  'hat:boonie': (s) => [
    { skin: [(u, b) => all(isHead(b, s), above(0.36, -0.02)(u)), 0.022] },
    { rigid: new THREE.CylinderGeometry(1.12, 1.62, 0.2, 28, 1, true).translate(0, 0.08, 0).rotateX(0.19), double: true },
  ],
  'bandana:face': (s) => [
    { skin: [(u, b, p) => all(b === s.bones.head || b === s.bones.neck ? 1 : -1, 0.02 - u.y, 0.3 - u.z, (p.y - s.head.min.y + 0.08) * 10), 0.009] },
    { rigid: flap([[-0.62, -0.95, -0.62], [0.62, -0.95, -0.62], [0, -1.55, -0.78]]), double: true },
    { rigid: new THREE.SphereGeometry(0.13, 8, 6).scale(1.4, 0.8, 0.8).translate(0, -0.2, 1.02), trim: true },
  ],
  'bandana:wrap': (s) => [
    { skin: [(u, b) => all(isHead(b, s), above(0.42, -0.35)(u)), 0.01] },
    { rigid: new THREE.BoxGeometry(0.16, 0.5, 0.03).rotateX(0.3).translate(0.08, -0.45, 1.02), trim: true },
    { rigid: new THREE.BoxGeometry(0.14, 0.4, 0.03).rotateX(0.25).rotateZ(-0.3).translate(-0.12, -0.4, 1.0), trim: true },
  ],
  'bandana:neck': (s) => [
    { skin: [(u, b, p) => all([s.bones.neck, s.bones.head, s.bones.chest].includes(b) ? 1 : -1, (s.head.min.y + 0.035 - p.y) * 10, (p.y - s.head.min.y + 0.11) * 10, 1.15 - Math.hypot(u.x, u.z * 0.9)), 0.022] },
    { rigid: flap([[-0.5, -1.35, -0.95], [0.5, -1.35, -0.95], [0, -2.0, -1.15]]), double: true },
  ],
};

/** Builds every hat and bandana once (hidden); set({ bandana, hat }) shows the chosen pieces in their catalogue colours. */
export function buildGear(skinned, shape) {
  const meshes = [];
  skinned.parent.traverse((m) => { if (m.isSkinnedMesh && !m.userData.gear) meshes.push(m); });
  const bones = skinned.skeleton.bones, sets = {};
  for (const [key, fn] of Object.entries(PIECES)) {
    sets[key] = fn(shape).map((piece) => {
      let mesh;
      if (piece.skin) {
        mesh = new THREE.SkinnedMesh(shell(meshes, shape, ...piece.skin), cutCloth());
        mesh.bind(skinned.skeleton, skinned.bindMatrix);
        skinned.parent.add(mesh);
      } else {
        const r = rigid(piece.rigid, shape, shape.bones);
        mesh = new THREE.Mesh(r.geo, cloth(piece.double ? THREE.DoubleSide : THREE.FrontSide));
        bones[r.bone].add(mesh);
      }
      Object.assign(mesh, { name: key, visible: false, frustumCulled: false, castShadow: true });
      mesh.userData = { gear: true, trim: !!piece.trim };
      return mesh;
    });
  }
  function set({ bandana, hat }) {
    for (const pieces of Object.values(sets)) for (const m of pieces) m.visible = false;
    const bare = !hat?.shape && bandana?.shape !== 'wrap';
    for (const m of sets['base:hair']) { m.visible = bare; m.material.color.set(HAIR); }
    for (const [kind, it] of [['bandana', bandana], ['hat', hat]]) {
      for (const m of (it?.shape && sets[`${kind}:${it.shape}`]) || []) {
        m.visible = true;
        m.material.color.set(m.userData.trim && it.trim ? it.trim : it.colour);
      }
    }
  }
  return { set, sets };
}
