// Offline tool: turns the raw heavy Claudov soldier dump (Riposte MIT body builder + EFC bulk) into rebel.glb, occupier.glb and data/poses.json.
// Usage: node assets/models/rebel-bake.mjs <raw.json>   (raw.json comes from the Claudov extract script described in docs/OPERATOR.md)
import fs from 'node:fs';
import * as THREE from '../../vendor/three/three.module.js';

const raw = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const here = new URL('.', import.meta.url);
const NAMES = ['pelvis', 'spine', 'chest', 'neck', 'head', 'upperArmL', 'elbowL', 'foreArmL', 'twistL', 'handL', 'upperArmR', 'elbowR', 'foreArmR',
  'twistR', 'handR', 'thighL', 'kneeL', 'shinL', 'footL', 'toesL', 'thighR', 'kneeR', 'shinR', 'footR', 'toesR', 'hipL', 'hipR',
  'shoulderL', 'shoulderR', 'handSupportL', 'handGripL'];
const PARENT = { spine: 'pelvis', chest: 'spine', neck: 'chest', head: 'neck', 'hipL': 'pelvis', 'hipR': 'pelvis', 'shoulderL': 'chest', 'shoulderR': 'chest',
  'handSupportL': 'foreArmL', 'handGripL': 'foreArmL' };
for (const s of ['L', 'R']) Object.assign(PARENT, { [`upperArm${s}`]: 'chest', [`elbow${s}`]: `upperArm${s}`, [`foreArm${s}`]: `upperArm${s}`, [`twist${s}`]: `foreArm${s}`,
  [`hand${s}`]: `foreArm${s}`, [`thigh${s}`]: 'pelvis', [`knee${s}`]: `thigh${s}`, [`shin${s}`]: `thigh${s}`, [`foot${s}`]: `shin${s}`, [`toes${s}`]: `foot${s}` });
const PI = NAMES.map((n) => (PARENT[n] ? NAMES.indexOf(PARENT[n]) : -1));
const HANDS = new Set([9, 14, 29, 30]), HEAD = new Set([3, 4]);

const dec = (s, T) => { const b = Buffer.from(s, 'base64'); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };

/** Local (parent-relative) TRS of each bone from model-space matrices. */
function locals(world) {
  return world.map((m, i) => {
    const l = PI[i] < 0 ? m.clone() : world[PI[i]].clone().invert().multiply(m);
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    l.decompose(p, q, s);
    return { p, q, s };
  });
}

function bake(d, regionOf, tintable) {
  const n = d.n, pos = dec(d.pos, Float32Array), nrm = dec(d.nrm, Float32Array), col = dec(d.col, Float32Array), si = dec(d.si, Float32Array);
  const sw = dec(d.sw, Float32Array), ao = dec(d.ao, Float32Array), tex = dec(d.tex, Uint8Array), idx = dec(d.idx, Uint32Array);
  const tri = idx.length / 3, region = new Array(tri), mats = [...new Set(Object.values(tintable).concat(['skin', 'gear']))];
  const top = (v) => { let b = 0, w = -1; for (let j = 0; j < 4; j++) if (sw[v * 4 + j] > w) { w = sw[v * 4 + j]; b = si[v * 4 + j]; } return b; };
  for (const [name, a, b] of d.sections) for (let i = a; i < b; i += 3) {
    const bones = [idx[i], idx[i + 1], idx[i + 2]].map(top);
    region[i / 3] = regionOf(name, bones);
  }
  // per-vertex region (first triangle wins) for the colour rule
  const vreg = new Array(n);
  for (let t = 0; t < tri; t++) for (let k = 0; k < 3; k++) vreg[idx[t * 3 + k]] ??= region[t];
  const lum = (v) => (0.2126 * lin(tex[v * 3]) + 0.7152 * lin(tex[v * 3 + 1]) + 0.0722 * lin(tex[v * 3 + 2]));
  const mean = {}, cnt = {};
  for (let v = 0; v < n; v++) { mean[vreg[v]] = (mean[vreg[v]] || 0) + lum(v); cnt[vreg[v]] = (cnt[vreg[v]] || 0) + 1; }
  const rgba = new Uint8Array(n * 4);
  for (let v = 0; v < n; v++) {
    const r = vreg[v], k = (1 - 0.6 * ao[v]);
    let c;
    if (r === 'skin' || r === 'gear') c = [lin(tex[v * 3]), lin(tex[v * 3 + 1]), lin(tex[v * 3 + 2])].map((x, j) => x * k * col[v * 3 + j]);
    else { const dl = Math.min(1.3, Math.max(0.6, lum(v) / (mean[r] / cnt[r]))); c = [0, 1, 2].map((j) => dl * k * col[v * 3 + j]); }
    for (let j = 0; j < 3; j++) rgba[v * 4 + j] = Math.round(Math.min(1, Math.max(0, c[j])) * 255);
    rgba[v * 4 + 3] = 255;
  }
  const joints = new Uint8Array(n * 4), weights = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i++) { joints[i] = si[i]; weights[i] = sw[i]; }
  const groups = mats.map((m) => { const l = []; for (let t = 0; t < tri; t++) if (region[t] === m) l.push(idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]); return { m, idx: new Uint16Array(l) }; }).filter((g) => g.idx.length);
  return { n, pos, nrm, rgba, joints, weights, groups, tris: tri };
}

function writeGlb(file, mesh, rest, name) {
  const chunks = [], views = [], accessors = [];
  let off = 0;
  const add = (ta, target) => { const pad = (4 - (off % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; }
    views.push({ buffer: 0, byteOffset: off, byteLength: ta.byteLength, ...(target ? { target } : {}) }); chunks.push(Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength)); off += ta.byteLength; return views.length - 1; };
  const acc = (ta, type, ct, target, extra = {}) => { accessors.push({ bufferView: add(ta, target), componentType: ct, count: ta.length / { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 }[type], type, ...extra }); return accessors.length - 1; };
  const box = new THREE.Box3(); for (let i = 0; i < mesh.n; i++) box.expandByPoint(new THREE.Vector3(mesh.pos[i * 3], mesh.pos[i * 3 + 1], mesh.pos[i * 3 + 2]));
  const aPos = acc(mesh.pos, 'VEC3', 5126, 34962, { min: box.min.toArray(), max: box.max.toArray() });
  const aNrm = acc(mesh.nrm, 'VEC3', 5126, 34962), aCol = acc(mesh.rgba, 'VEC4', 5121, 34962, { normalized: true });
  const aJ = acc(mesh.joints, 'VEC4', 5121, 34962), aW = acc(mesh.weights, 'VEC4', 5126, 34962);
  const restW = rest.map((e) => new THREE.Matrix4().fromArray(e));
  const ibm = new Float32Array(restW.length * 16); restW.forEach((m, i) => ibm.set(m.clone().invert().elements, i * 16));
  const aIbm = acc(ibm, 'MAT4', 5126);
  const materials = mesh.groups.map((g) => ({ name: g.m, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.9 } }));
  const primitives = mesh.groups.map((g, i) => ({ attributes: { POSITION: aPos, NORMAL: aNrm, COLOR_0: aCol, JOINTS_0: aJ, WEIGHTS_0: aW }, indices: acc(g.idx, 'SCALAR', 5123, 34963), material: i }));
  const L = locals(restW);
  const nodes = NAMES.map((nm, i) => ({ name: nm, translation: L[i].p.toArray(), rotation: L[i].q.toArray(), children: NAMES.map((_, j) => j).filter((j) => PI[j] === i) }));
  for (const nd of nodes) if (!nd.children.length) delete nd.children;
  nodes.push({ name, mesh: 0, skin: 0 }, { name: `${name}-root`, children: [0, NAMES.length] });
  const json = { asset: { version: '2.0', generator: 'LoYa rebel-bake (Riposte MIT soldier builder + EFC heavy bulk)' }, scene: 0, scenes: [{ nodes: [NAMES.length + 1] }], nodes,
    meshes: [{ name, primitives }], materials, skins: [{ joints: NAMES.map((_, i) => i), inverseBindMatrices: aIbm, skeleton: 0 }], accessors, bufferViews: views, buffers: [{ byteLength: off }] };
  const bin = Buffer.concat(chunks); const jb = Buffer.from(JSON.stringify(json)); const jpad = Buffer.alloc((4 - (jb.length % 4)) % 4, 0x20); const bpad = Buffer.alloc((4 - (bin.length % 4)) % 4);
  const J = Buffer.concat([jb, jpad]), Bn = Buffer.concat([bin, bpad]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + J.length + 8 + Bn.length, 8);
  const ch = (b, t) => { const h = Buffer.alloc(8); h.writeUInt32LE(b.length, 0); h.writeUInt32LE(t, 4); return h; };
  fs.writeFileSync(file, Buffer.concat([head, ch(J, 0x4e4f534a), J, ch(Bn, 0x004e4942), Bn]));
  return fs.statSync(file).size;
}

const shirtOrGear = (bones) => (bones.every((b) => HANDS.has(b)) ? 'gear' : bones.some((b) => HANDS.has(b)) && bones.filter((b) => HANDS.has(b)).length >= 2 ? 'gear' : 'shirt');
const rebelRegion = (sec, bones) => {
  if (sec === 'jambes' || sec === 'pantalon') return 'pants';
  if (sec === 'torse') return 'shirt';
  if (sec === 'bras-mains') return shirtOrGear(bones);
  return bones.filter((b) => HEAD.has(b) || b === 2).length >= 2 ? 'skin' : 'gear';
};
const rebel = bake(raw.rebel, rebelRegion, { pants: 'pants', shirt: 'shirt' });
const occRegion = (sec, bones) => (sec === 'bottes' && bones.filter((b) => HEAD.has(b) || b === 2).length >= 2 ? 'skin' : 'gear');
const occ = bake(raw.occ, occRegion, {});
console.log('rebel', rebel.n, 'verts', rebel.tris, 'tris', writeGlb(new URL('rebel.glb', here), rebel, raw.rest, 'rebel'), 'bytes');
console.log('occupier', occ.n, 'verts', occ.tris, 'tris', writeGlb(new URL('rebel-occupier.glb', here), occ, raw.rest, 'occupier'), 'bytes');

// Poses: local rotations (degrees, XYZ order) per bone, parent-relative, plus the gun on the right hand.
const deg = (q) => { const e = new THREE.Euler().setFromQuaternion(q, 'XYZ'); return [e.x, e.y, e.z].map((r) => +THREE.MathUtils.radToDeg(r).toFixed(2)); };
const poses = {};
for (const [pn, P] of Object.entries(raw.poses)) {
  const world = P.bones.map((b) => new THREE.Matrix4().compose(new THREE.Vector3(...b.p), new THREE.Quaternion(...b.q), new THREE.Vector3(1, 1, 1)));
  const L = locals(world), restL = locals(raw.rest.map((e) => new THREE.Matrix4().fromArray(e)));
  const bones = {};
  NAMES.forEach((nm, i) => {
    const e = { rot: deg(L[i].q) };
    if (L[i].p.distanceTo(restL[i].p) > 1e-4) e.pos = L[i].p.toArray().map((x) => +x.toFixed(4));
    if (Math.abs(P.bones[i].s[0] - 1) > 1e-3) e.scale = +P.bones[i].s[0].toFixed(3);
    bones[nm] = e;
  });
  const gw = new THREE.Matrix4().compose(new THREE.Vector3(...P.gun.p), new THREE.Quaternion(...P.gun.q), new THREE.Vector3(1, 1, 1));
  const gl = world[14].clone().invert().multiply(gw), gp = new THREE.Vector3(), gq = new THREE.Quaternion(); gl.decompose(gp, gq, new THREE.Vector3());
  poses[pn] = { bones, gun: { bone: 'handR', pos: gp.toArray().map((x) => +x.toFixed(4)), rot: deg(gq) } };
}
const file = new URL('../../data/poses.json', here), keep = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
fs.writeFileSync(file, JSON.stringify({ ...keep, poses }, null, 1) + '\n'); // keeps the hand-tuned motion and gun fits
