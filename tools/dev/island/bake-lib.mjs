// Shared helpers of the island bakes (bake-soldiers.mjs, bake-trucks.mjs): base64 typed arrays, vertex clustering, a small GLB (glTF 2.0) writer.
import fs from 'node:fs';
import path from 'node:path';
import {REPO} from '../efc/harness.mjs';

/** A typed array of type T from the page's base64 dump. */
export const dec = (s, T) => {
  const b = Buffer.from(s, 'base64');
  return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
export const enc = ta => Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength).toString('base64');

/**
 * Vertex clustering (low poly for map scale): vertices that fall in the same `cell` (m) and share the same `split(v, normals, colours, bone)` key merge into one
 * (mean position, colour and normal; the first one's joints and weights); triangles that collapse are dropped. By default the key is the
 * bone that leads the vertex (a skinned body); a hard-surface model splits on the normal instead, so its sharp edges stay sharp.
 * m: {n, pos, nrm, col, idx[, joints, weights]} (base64), returned in the same form.
 */
export function cluster(m, cell, split) {
  const pos = dec(m.pos, Float32Array), nrm = dec(m.nrm, Float32Array), col = dec(m.col, Uint8Array), idx = dec(m.idx, Uint32Array);
  const jo = m.joints ? dec(m.joints, Uint8Array) : new Uint8Array(m.n * 4), we = m.weights ? dec(m.weights, Uint8Array) : new Uint8Array(m.n * 4).fill(0);
  const lead = v => {
    let b = 0;
    for (let j = 1; j < 4; j++) if (we[v * 4 + j] > we[v * 4 + b]) b = j;
    return jo[v * 4 + b];
  };
  const key = split ? v => split(v, nrm, col, lead(v)) : lead;
  const keys = new Map(), map = new Int32Array(m.n), sums = [];
  for (let v = 0; v < m.n; v++) {
    const k = `${Math.round(pos[v * 3] / cell)},${Math.round(pos[v * 3 + 1] / cell)},${Math.round(pos[v * 3 + 2] / cell)},${key(v)}`;
    let c = keys.get(k);
    if (c === undefined) keys.set(k, (c = sums.length)), sums.push({v, n: 0, p: [0, 0, 0], q: [0, 0, 0], c: [0, 0, 0, 0]});
    const S = sums[c];
    S.n++;
    for (let j = 0; j < 3; j++) (S.p[j] += pos[v * 3 + j]), (S.q[j] += nrm[v * 3 + j]);
    for (let j = 0; j < 4; j++) S.c[j] += col[v * 4 + j];
    map[v] = c;
  }
  const n = sums.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Uint8Array(n * 4), JO = new Uint8Array(n * 4), WE = new Uint8Array(n * 4);
  sums.forEach((S, i) => {
    const l = Math.hypot(...S.q) || 1;
    for (let j = 0; j < 3; j++) (P[i * 3 + j] = S.p[j] / S.n), (N[i * 3 + j] = S.q[j] / l);
    for (let j = 0; j < 4; j++) (C[i * 4 + j] = Math.round(S.c[j] / S.n)), (JO[i * 4 + j] = jo[S.v * 4 + j]), (WE[i * 4 + j] = we[S.v * 4 + j]);
  });
  const I = [],
    seen = new Set();
  for (let t = 0; t < idx.length; t += 3) {
    const a = map[idx[t]], b = map[idx[t + 1]], c = map[idx[t + 2]];
    if (a === b || b === c || a === c) continue;
    const kk = `${a},${b},${c}`;
    if (seen.has(kk)) continue;
    seen.add(kk);
    I.push(a, b, c);
  }
  return {...m, n, pos: enc(P), nrm: enc(N), col: enc(C), joints: enc(JO), weights: enc(WE), idx: enc(new Uint32Array(I)), tris: I.length / 3};
}

/** Binary buffer of a GLB being written: acc() adds an accessor (and its buffer view), write() puts the file together. */
export function glbBuffer() {
  const chunks = [],
    views = [],
    accessors = [];
  let off = 0;
  const view = (ta, target) => {
    const pad = (4 - (off % 4)) % 4;
    if (pad) chunks.push(Buffer.alloc(pad)), (off += pad);
    views.push({buffer: 0, byteOffset: off, byteLength: ta.byteLength, ...(target ? {target} : {})});
    chunks.push(Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength));
    off += ta.byteLength;
    return views.length - 1;
  };
  const SIZE = {SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16};
  const acc = (ta, type, ct, target, extra = {}) => {
    accessors.push({bufferView: view(ta, target), componentType: ct, count: ta.length / SIZE[type], type, ...extra});
    return accessors.length - 1;
  };
  /** json without accessors, bufferViews and buffers (they are added here); returns the file's size. */
  const write = (file, json) => {
    json = {...json, accessors, bufferViews: views, buffers: [{byteLength: off}]};
    const bin = Buffer.concat(chunks),
      jb = Buffer.from(JSON.stringify(json));
    const J = Buffer.concat([jb, Buffer.alloc((4 - (jb.length % 4)) % 4, 0x20)]),
      Bn = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);
    const head = Buffer.alloc(12);
    head.writeUInt32LE(0x46546c67, 0), head.writeUInt32LE(2, 4), head.writeUInt32LE(12 + 8 + J.length + 8 + Bn.length, 8);
    const ch = (b, t) => {
      const h = Buffer.alloc(8);
      h.writeUInt32LE(b.length, 0), h.writeUInt32LE(t, 4);
      return h;
    };
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, Buffer.concat([head, ch(J, 0x4e4f534a), J, ch(Bn, 0x004e4942), Bn]));
    return fs.statSync(file).size;
  };
  return {acc, write};
}
/** Per-component min and max of a flat array of k-vectors (glTF accessor bounds). */
export const minmax = (a, k) => {
  const mn = Array(k).fill(Infinity),
    mx = Array(k).fill(-Infinity);
  for (let i = 0; i < a.length; i++) (mn[i % k] = Math.min(mn[i % k], a[i])), (mx[i % k] = Math.max(mx[i % k], a[i]));
  return {min: mn, max: mx};
};
/** The page dump cache (BAKE_RAW=<file>): reuse the dump there when it exists, else extract and keep it. */
export async function cachedRaw(extract) {
  const CACHE = process.env.BAKE_RAW;
  const raw = CACHE && fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : await extract();
  if (CACHE) fs.writeFileSync(CACHE, JSON.stringify(raw));
  return raw;
}
export {REPO};
