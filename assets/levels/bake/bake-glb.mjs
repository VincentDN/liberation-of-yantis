// Bake-time only: writes baked map geometry and WebP textures as one GLB, quantised (KHR_mesh_quantization) and meshopt-compressed.
import { MeshoptEncoder } from './meshopt_encoder.module.js';

const ALIGN = (n) => (n + 3) & ~3;
const b64 = (s, T) => { const b = Buffer.from(s, 'base64'); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };

const UVQ = 512; // texture coordinate steps per tile (2 px on a 1024 px texture)
const TT = { KHR_texture_transform: { scale: [1 / UVQ, 1 / UVQ] } };
/** Textures repeat, so each connected piece of a mesh may shift its UVs by whole tiles: small UVs survive the exponential filter. */
function recentreUv(U, idx, n) {
  const up = new Int32Array(n).map((_, i) => i), find = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  for (let i = 0; i < idx.length; i += 3) { const a = find(idx[i]); up[find(idx[i + 1])] = a; up[find(idx[i + 2])] = a; }
  const lo = new Map();
  for (let v = 0; v < n; v++) { const r = find(v), m = lo.get(r) || [Infinity, Infinity]; m[0] = Math.min(m[0], U[v * 2]); m[1] = Math.min(m[1], U[v * 2 + 1]); lo.set(r, m); }
  for (let v = 0; v < n; v++) { const m = lo.get(find(v)); U[v * 2] -= Math.floor(m[0]); U[v * 2 + 1] -= Math.floor(m[1]); }
}

/**
 * groups: [{ name, mat, count, pos, nor, uv, col, idx }] (base64 arrays from the page), mats: material records, images: [{ url }] WebP data
 * URLs. Returns a Buffer holding the GLB. Each group becomes one mesh on its own node (quantisation offset and scale on the node).
 */
export async function writeGlb(rootName, groups, mats, images) {
  await MeshoptEncoder.ready;
  const gl = { asset: { version: '2.0', generator: 'LoYa bake-maps (Escape From Claudov beta)' }, scene: 0, scenes: [{ nodes: [0] }],
    nodes: [{ name: rootName, children: [] }], meshes: [], materials: [], textures: [], images: [], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }],
    accessors: [], bufferViews: [], buffers: [],
    extensionsUsed: ['KHR_texture_transform', 'EXT_meshopt_compression', 'KHR_mesh_quantization', 'EXT_texture_webp', 'KHR_materials_unlit'],
    extensionsRequired: ['EXT_meshopt_compression', 'KHR_mesh_quantization', 'EXT_texture_webp'] };
  const bin = [], fallbackLen = { n: 0 };
  let binLen = 0;
  const push = (bytes) => { const off = binLen; bin.push(Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)); binLen += bytes.byteLength; const pad = ALIGN(binLen) - binLen; if (pad) { bin.push(Buffer.alloc(pad)); binLen += pad; } return off; };
  /** A meshopt-compressed buffer view: raw bytes go to the fallback buffer's layout, the encoded bytes to the GLB chunk. */
  const view = (raw, count, stride, mode, target, filter) => {
    if (filter === 'EXPONENTIAL') raw = MeshoptEncoder.encodeFilterExp(raw, count, stride, 16, 'Separate');
    if (filter === 'OCTAHEDRAL') raw = MeshoptEncoder.encodeFilterOct(raw, count, stride, 8);
    const enc = mode === 'TRIANGLES' ? MeshoptEncoder.encodeIndexBuffer(raw, count, stride) : MeshoptEncoder.encodeVertexBuffer(raw, count, stride);
    const off = push(enc), fo = fallbackLen.n;
    fallbackLen.n = ALIGN(fo + raw.byteLength);
    const ext = { buffer: 0, byteOffset: off, byteLength: enc.byteLength, byteStride: stride, mode, count };
    if (filter) ext.filter = filter;
    gl.bufferViews.push({ buffer: 1, byteOffset: fo, byteLength: raw.byteLength, ...(mode === 'ATTRIBUTES' ? { byteStride: stride } : {}), target, extensions: { EXT_meshopt_compression: ext } });
    return gl.bufferViews.length - 1;
  };
  const acc = (bv, componentType, count, type, extra = {}) => { gl.accessors.push({ bufferView: bv, componentType, count, type, ...extra }); return gl.accessors.length - 1; };

  images.forEach((im) => {
    const bytes = Buffer.from(im.url.split(',')[1], 'base64');
    gl.bufferViews.push({ buffer: 0, byteOffset: push(new Uint8Array(bytes)), byteLength: bytes.length });
    gl.images.push({ bufferView: gl.bufferViews.length - 1, mimeType: 'image/webp' });
    gl.textures.push({ sampler: 0, extensions: { EXT_texture_webp: { source: gl.images.length - 1 } } });
  });
  for (const m of mats) {
    const o = { name: m.name, pbrMetallicRoughness: { baseColorFactor: [...m.color.slice(0, 3), m.opacity ?? 1], metallicFactor: 0, roughnessFactor: Math.max(0.05, m.rough ?? 1) } };
    if (m.map >= 0) o.pbrMetallicRoughness.baseColorTexture = { index: m.map, extensions: TT };
    if (m.normal >= 0 && !m.unlit) o.normalTexture = { index: m.normal, extensions: TT };
    if (m.cut) { o.alphaMode = 'MASK'; o.alphaCutoff = m.cut; } else if (m.blend) o.alphaMode = 'BLEND';
    if (m.double || m.cut) o.doubleSided = true;
    if (m.unlit) o.extensions = { KHR_materials_unlit: {} };
    if (m.emissive && m.emissive.some((v) => v > 0)) o.emissiveFactor = m.emissive.slice(0, 3);
    gl.materials.push(o);
  }

  let tris = 0;
  for (const g of groups) {
    const n = g.count, pos = b64(g.pos, Float32Array), nor = b64(g.nor, Float32Array), col = b64(g.col, Uint8Array), idx = b64(g.idx, Uint32Array);
    const uv = g.uv ? b64(g.uv, Float32Array) : null;
    if (!idx.length || !n) continue;
    const [remap, unique] = MeshoptEncoder.reorderMesh(idx, true, false); // idx is now remapped and in cache order (in place)
    // quantised position: int16 on a node offset and one uniform scale (normals stay correct)
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { mn[c] = Math.min(mn[c], pos[i * 3 + c]); mx[c] = Math.max(mx[c], pos[i * 3 + c]); }
    const ctr = [0, 1, 2].map((c) => (mn[c] + mx[c]) / 2), s = Math.max(1e-6, ...[0, 1, 2].map((c) => (mx[c] - mn[c]) / 2)) / 32767;
    const P = new Int16Array(unique * 4), N = new Int8Array(unique * 4), C = new Uint8Array(unique * 4), U = uv ? new Float32Array(unique * 2) : null;
    for (let i = 0; i < n; i++) {
      const r = remap[i];
      if (r === 0xffffffff) continue;
      for (let c = 0; c < 3; c++) { P[r * 4 + c] = Math.round((pos[i * 3 + c] - ctr[c]) / s); N[r * 4 + c] = Math.round(Math.max(-1, Math.min(1, nor[i * 3 + c])) * 127); }
      for (let c = 0; c < 4; c++) C[r * 4 + c] = col[i * 4 + c];
      if (U) { U[r * 2] = uv[i * 2]; U[r * 2 + 1] = uv[i * 2 + 1]; }
    }
    if (U) recentreUv(U, idx, unique);
    const NF = new Float32Array(unique * 4);
    for (let r = 0; r < unique; r++) { const l = Math.hypot(N[r * 4], N[r * 4 + 1], N[r * 4 + 2]) || 1; for (let c = 0; c < 3; c++) NF[r * 4 + c] = N[r * 4 + c] / l; }
    const qmin = [32767, 32767, 32767], qmax = [-32767, -32767, -32767];
    for (let r = 0; r < unique; r++) for (let c = 0; c < 3; c++) { qmin[c] = Math.min(qmin[c], P[r * 4 + c]); qmax[c] = Math.max(qmax[c], P[r * 4 + c]); }
    const big = unique > 65535, I = big ? new Uint32Array(idx.length) : new Uint16Array(idx.length);
    I.set(idx);
    tris += idx.length / 3;
    const attributes = {
      POSITION: acc(view(new Uint8Array(P.buffer), unique, 8, 'ATTRIBUTES', 34962), 5122, unique, 'VEC3', { min: qmin, max: qmax }),
      NORMAL: acc(view(new Uint8Array(NF.buffer), unique, 4, 'ATTRIBUTES', 34962, 'OCTAHEDRAL'), 5120, unique, 'VEC3', { normalized: true }),
      COLOR_0: acc(view(C, unique, 4, 'ATTRIBUTES', 34962), 5121, unique, 'VEC4', { normalized: true }),
    };
    if (U) {
      // UVs in 1/UVQ tile steps: int16 when the piece fits, else float (same scale: the materials' texture transform undoes it)
      let big = 0;
      for (let i = 0; i < U.length; i++) { U[i] *= UVQ; big = Math.max(big, Math.abs(U[i])); }
      if (big < 32767) attributes.TEXCOORD_0 = acc(view(new Uint8Array(Int16Array.from(U, Math.round).buffer), unique, 4, 'ATTRIBUTES', 34962), 5122, unique, 'VEC2');
      else attributes.TEXCOORD_0 = acc(view(new Uint8Array(U.buffer), unique, 8, 'ATTRIBUTES', 34962), 5126, unique, 'VEC2');
    }
    const indices = acc(view(new Uint8Array(I.buffer), idx.length, big ? 4 : 2, 'TRIANGLES', 34963), big ? 5125 : 5123, idx.length, 'SCALAR');
    gl.meshes.push({ name: g.name, primitives: [{ attributes, indices, material: g.mat }] });
    gl.nodes.push({ name: g.name, mesh: gl.meshes.length - 1, translation: ctr, scale: [s, s, s] });
    gl.nodes[0].children.push(gl.nodes.length - 1);
  }
  gl.buffers.push({ byteLength: binLen }, { byteLength: fallbackLen.n, extensions: { EXT_meshopt_compression: { fallback: true } } });
  // drop unused samplers/textures is not needed; materials keep their indices
  const json = Buffer.from(JSON.stringify(gl));
  const jpad = Buffer.alloc(ALIGN(json.length) - json.length, 0x20), body = Buffer.concat(bin);
  const total = 12 + 8 + json.length + jpad.length + 8 + body.length;
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(total, 8);
  const jh = Buffer.alloc(8); jh.writeUInt32LE(json.length + jpad.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
  const bh = Buffer.alloc(8); bh.writeUInt32LE(body.length, 0); bh.writeUInt32LE(0x004e4942, 4);
  return { glb: Buffer.concat([head, jh, json, jpad, bh, body]), tris, meshes: gl.meshes.length };
}
