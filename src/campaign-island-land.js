// Island meshes for the campaign map: faceted vertex-coloured land, region border ribbons, roads along links, and the sea.
import * as THREE from 'three';
import { REGIONS } from './campaign.js';
import { look, heightAt, regionDistances, regionIndexAt, fbm, noise, bounds } from './campaign-island-terrain.js';

const C = (hex) => new THREE.Color(hex);
const PAL = {
  sand: C(0xdcc58f), wetSand: C(0xb9a273), shelf: C(0x7fbcb0), deep: C(0x1f5f6a), dry: C(0xbfa860), grass: C(0x9a9a52), olive: C(0x6f7f3e),
  forest: C(0x4e6834), rock: C(0x8e8272), pale: C(0xb9ad98), ochre: C(0xc4964c), salt: C(0xeae4d6), saltPink: C(0xdcc3bc),
  field1: C(0xc9ad5a), field2: C(0x8f9a4a), city: C(0xc2b17c),
};
const CELL = 1.25;
const tmp = new THREE.Color();

function faceColour(kind, x, z, h, slope, out) {
  const n = fbm(x * 0.3, z * 0.3), m = noise(x * 0.9, z * 0.9);
  if (h < 0.15) return out.copy(PAL.deep).lerp(PAL.shelf, Math.max(0, Math.min(1, (h + 4.5) / 3.5))).lerp(PAL.wetSand, Math.max(0, Math.min(1, (h + 0.8) / 1)) * 0.7);
  if (h < 0.85) return out.copy(PAL.sand).lerp(PAL.wetSand, m * 0.35);
  if (slope > 0.55 || h > 10) return out.copy(PAL.rock).lerp(PAL.pale, h > 13 ? 0.7 : m * 0.5);
  switch (kind) {
    case 'forest': return out.copy(PAL.forest).lerp(PAL.olive, n * 0.8);
    case 'mountain': return out.copy(PAL.olive).lerp(PAL.rock, Math.min(1, h / 9 + m * 0.3));
    case 'hills': return out.copy(PAL.olive).lerp(PAL.dry, n);
    case 'plain': {
      const cell = Math.floor(x / 4.5 + noise(z * 0.2, 1) * 2) * 31 + Math.floor(z / 3.5);
      return out.copy(cell % 3 === 0 ? PAL.field2 : PAL.field1).lerp(PAL.ochre, m * 0.5);
    }
    case 'salt': return h < 2 ? out.copy(PAL.salt).lerp(PAL.saltPink, m * 0.6) : out.copy(PAL.dry).lerp(PAL.ochre, m);
    case 'city': return out.copy(PAL.city).lerp(PAL.dry, n);
    default: return out.copy(PAL.grass).lerp(PAL.dry, n * 0.9);
  }
}

/** Faceted land: per-face terrain colour, per-vertex region index (255 = under water) for the owner tint. */
export function buildLand() {
  const b = bounds(), nx = Math.ceil((b.x1 - b.x0) / CELL), nz = Math.ceil((b.z1 - b.z0) / CELL);
  const H = new Float32Array((nx + 1) * (nz + 1)), RI = new Uint8Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = b.x0 + i * CELL + (j % 2) * CELL * 0.5, z = b.z0 + j * CELL, k = j * (nx + 1) + i;
    H[k] = heightAt(x, z); RI[k] = H[k] < 0.15 ? 255 : regionIndexAt(x, z);
  }
  const P = (i, j) => [b.x0 + i * CELL + (j % 2) * CELL * 0.5, H[j * (nx + 1) + i], b.z0 + j * CELL, RI[j * (nx + 1) + i]];
  const pos = [], base = [], reg = [], tris = [];
  const a = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const push = (p, q, r) => {
    e1.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); e2.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]);
    a.crossVectors(e2, e1).normalize();
    if (a.y < 0) a.negate();
    const cx = (p[0] + q[0] + r[0]) / 3, cy = (p[1] + q[1] + r[1]) / 3, cz = (p[2] + q[2] + r[2]) / 3;
    faceColour(look(REGIONS[regionIndexAt(cx, cz)].id).kind, cx, cz, cy, 1 - a.y, tmp);
    for (const v of [p, q, r]) { pos.push(v[0], v[1], v[2]); base.push(tmp.r, tmp.g, tmp.b); reg.push(v[3]); }
    tris.push([p, q, r]);
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const p00 = P(i, j), p10 = P(i + 1, j), p01 = P(i, j + 1), p11 = P(i + 1, j + 1);
    if (j % 2 === 0) { push(p00, p01, p10); push(p10, p01, p11); } else { push(p00, p11, p10); push(p00, p01, p11); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(base.slice(), 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  mesh.name = 'land';
  return { mesh, base: new Float32Array(base), region: new Uint8Array(reg), borders: buildBorders(tris) };
}

/** Flat ribbon quads lying on the terrain, one per segment. */
function ribbon(segs, width, lift) {
  const out = [];
  for (const [ax, az, bx, bz] of segs) {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, px = (-dz / l) * width * 0.5, pz = (dx / l) * width * 0.5;
    const c = [[ax + px, az + pz], [ax - px, az - pz], [bx - px, bz - pz], [bx + px, bz + pz]].map(([x, z]) => [x, Math.max(heightAt(x, z), 0.1) + lift, z]);
    for (const k of [0, 1, 2, 0, 2, 3]) out.push(...c[k]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  g.computeVertexNormals();
  return g;
}

/** Border segments where the partition changes inside a land triangle (crossing points by linear interpolation). */
function buildBorders(tris) {
  const segs = [], d0 = new Float32Array(REGIONS.length), d1 = new Float32Array(REGIONS.length);
  const cross = (p, q) => {
    regionDistances(p[0], p[2], d0); regionDistances(q[0], q[2], d1);
    const ga = d0[p[3]] - d0[q[3]], gb = d1[p[3]] - d1[q[3]], t = Math.min(1, Math.max(0, ga / (ga - gb || 1)));
    return [p[0] + (q[0] - p[0]) * t, p[2] + (q[2] - p[2]) * t];
  };
  for (const [p, q, r] of tris) {
    if (p[3] === 255 || q[3] === 255 || r[3] === 255) continue;
    if (p[3] === q[3] && q[3] === r[3]) continue;
    const pts = [];
    if (p[3] !== q[3]) pts.push(cross(p, q));
    if (q[3] !== r[3]) pts.push(cross(q, r));
    if (r[3] !== p[3]) pts.push(cross(r, p));
    if (pts.length === 2) segs.push([...pts[0], ...pts[1]]);
    else if (pts.length === 3) {
      const mx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, mz = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
      for (const s of pts) segs.push([s[0], s[1], mx, mz]);
    }
  }
  const mesh = new THREE.Mesh(ribbon(segs, 0.48, 0.3), new THREE.MeshBasicMaterial({ color: 0x33291d, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
  mesh.name = 'borders';
  mesh.renderOrder = 2;
  return mesh;
}

/** Dirt roads along every region link, gently curved, skipped where they would cross water. */
export function buildRoads() {
  const segs = [], seen = new Set();
  for (const r of REGIONS) for (const id of r.links) {
    const o = REGIONS.find((q) => q.id === id), key = [r.id, id].sort().join('-');
    if (!o || seen.has(key)) continue;
    seen.add(key);
    const nx = -(o.z - r.z), nz = o.x - r.x, l = Math.hypot(nx, nz), bend = (noise(r.x * 0.3, o.z * 0.3) - 0.5) * 0.3;
    let prev = null;
    for (let s = 0; s <= 24; s++) {
      const t = s / 24, w = Math.sin(t * Math.PI) * bend * l + Math.sin(t * Math.PI * 3) * 0.8;
      const x = r.x + (o.x - r.x) * t + (nx / l) * w, z = r.z + (o.z - r.z) * t + (nz / l) * w;
      const wet = heightAt(x, z) < 0.3 || Math.hypot(x - r.x, z - r.z) < (r.capital ? 5 : 2) || Math.hypot(x - o.x, z - o.z) < (o.capital ? 5 : 2);
      if (prev && !wet) segs.push([prev[0], prev[1], x, z]);
      prev = wet ? null : [x, z];
    }
  }
  const mesh = new THREE.Mesh(ribbon(segs, 0.6, 0.22), new THREE.MeshLambertMaterial({ color: 0xd6c595, side: THREE.DoubleSide }));
  mesh.name = 'roads';
  return mesh;
}

/** Faceted teal sea; its vertices bob gently in update(). */
export function buildSea() {
  const geo = new THREE.PlaneGeometry(900, 900, 72, 72).rotateX(-Math.PI / 2);
  const mat = new THREE.MeshPhongMaterial({ color: 0x2f8790, specular: 0x557777, shininess: 40, flatShading: true, transparent: true, opacity: 0.82 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'sea';
  const rest = Float32Array.from(geo.attributes.position.array);
  /** Moves the sea vertices for time t. */
  mesh.userData.wave = (t) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = rest[i * 3], z = rest[i * 3 + 2];
      p.array[i * 3 + 1] = Math.sin(x * 0.11 + t * 0.9) * 0.18 + Math.cos(z * 0.13 - t * 0.7) * 0.18;
    }
    p.needsUpdate = true;
  };
  mesh.userData.wave(0);
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: PAL.deep.clone().multiplyScalar(0.8) }));
  bed.position.y = -5;
  bed.name = 'seabed';
  mesh.add(bed);
  return mesh;
}
