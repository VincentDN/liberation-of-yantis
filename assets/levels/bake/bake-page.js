// Bake-time only (never shipped code): runs inside a built Escape From Claudov page and reads one built map out of the engine.
/* global MAPL, MAP, MAP_DEFS, COL, RAMPS, RELIEF, NAV, LAMPS, THREE, renderer, gy0, lightAt, skyCurve, groundHeight, efcCall, efcMkRoofs, WMU */
/* Classic script added with page.addScriptTag. Every global is prefixed loyaBake. The Node driver calls, in order:
   loyaBakeInfo() -> groups, materials, textures, ground grid, collision, raid data; loyaBakeGroup(i) -> one merged geometry as base64;
   loyaBakeTexture(j) -> one texture as a WebP data URL. Geometry is in world space (metres, y up), the frame of the map's collisions. */
const LOYA_BAKE = { groups: [], mats: [], texs: [], texKey: new Map(), ground: null };

function loyaBakeB64(ta) {
  const u = new Uint8Array(ta.buffer, ta.byteOffset, ta.byteLength);
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}
const loyaBakeShown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
/* Sky visibility from the baked light volume (EFC lights only indirect light with it; LoYa has no shadows, so it darkens the vertices) */
function loyaBakeSky(x, y, z) {
  const L = window.LIGHT;
  if (!L || !L.data || x < L.x0 || z < L.z0 || x > L.x0 + L.nx * L.d || z > L.z0 + L.nz * L.d || y > L.ny * L.d) return 1;
  return skyCurve(lightAt(x, y, z)[0]);
}
/* A texture registered once per (texture, size, alpha, colour space); returns its index */
function loyaBakeTex(t, max, alpha) {
  if (!t) return -1;
  const im = t.image || {}, w = Math.min(max, im.width || max), h = Math.min(max, im.height || max), key = t.uuid + '|' + w + '|' + alpha;
  if (!LOYA_BAKE.texKey.has(key)) { LOYA_BAKE.texKey.set(key, LOYA_BAKE.texs.length); LOYA_BAKE.texs.push({ t, w, h, alpha, srgb: t.encoding === 3001 }); }
  return LOYA_BAKE.texKey.get(key);
}
/* glTF material record from an engine material. Water and other shader-only surfaces get a plain stand-in. */
function loyaBakeMat(m, name) {
  const key = m.uuid;
  const found = LOYA_BAKE.mats.findIndex((r) => r.key === key);
  if (found >= 0) return found;
  const u = m.userData && m.userData.wmU, cut = m.alphaTest > 0, water = /water|pond/.test(name);
  const r = { key, name, color: m.color ? m.color.toArray() : [1, 1, 1], opacity: m.opacity, rough: m.roughness !== undefined ? m.roughness : 1,
    uvScale: u && u.uWMs ? u.uWMs.value : 1, cut: cut ? m.alphaTest : 0, blend: !!m.transparent && !cut, double: m.side === 2, unlit: m.type === 'MeshBasicMaterial',
    emissive: m.emissive ? m.emissive.toArray() : [0, 0, 0], map: -1, normal: -1, water };
  if (water) Object.assign(r, { color: name.includes('pond') ? [0.03, 0.06, 0.06] : [0.02, 0.045, 0.055], rough: 0.12, opacity: name.includes('pond') ? 0.85 : 1, blend: name.includes('pond') });
  else {
    r.map = loyaBakeTex(m.map, 1024, cut || r.blend);
    r.normal = m.normalMap ? loyaBakeTex(m.normalMap, 512, false) : -1;
  }
  LOYA_BAKE.mats.push(r);
  return LOYA_BAKE.mats.length - 1;
}

/* Meshes of the map's root (sky dome, particles, soldiers and the viewmodel live outside it); scatter (cls 3) on request */
function loyaBakeCollect(opts) {
  MAPL.root.updateMatrixWorld(true);
  const out = [], skipped = {};
  const skip = (why, o) => { skipped[why] = (skipped[why] || 0) + 1; void o; };
  MAPL.root.traverse((o) => {
    if (!o.isMesh) { if (o.isPoints || o.isLine) skip(o.type, o); return; }
    if (!loyaBakeShown(o)) return skip('hidden', o);
    const m = Array.isArray(o.material) ? o.material[0] : o.material, name = o.name || '';
    if (m.type === 'ShaderMaterial' || m.type === 'RawShaderMaterial') return skip('shader:' + name, o);
    if (/^map:[^:]+:3:/.test(name) && !opts.scatter) return skip('scatter', o);
    if (!o.geometry.attributes.position || !o.geometry.attributes.position.array) return skip('freed', o);
    out.push(o);
  });
  return { meshes: out, skipped };
}

/* One merged group per source mesh; instanced props are merged by material (one group each) */
function loyaBakePlan(opts) {
  const { meshes, skipped } = loyaBakeCollect(opts), byMat = new Map(), G = LOYA_BAKE.groups;
  for (const o of meshes) {
    const m = Array.isArray(o.material) ? o.material[0] : o.material, matName = (o.name.split(':')[1] || m.name || 'basic').split('|')[0];
    const splat = !!(m.defines && 'WM_SPLAT' in m.defines);
    if (splat) { LOYA_BAKE.ground = LOYA_BAKE.ground || { mat: m, meshes: [] }; LOYA_BAKE.ground.meshes.push(o); continue; }
    const mi = loyaBakeMat(m, o.name.startsWith('prop:') ? o.name.split(':').pop() : matName);
    if (o.isInstancedMesh) {
      if (!byMat.has(mi)) { byMat.set(mi, { name: 'props:' + LOYA_BAKE.mats[mi].name, mat: mi, parts: [] }); G.push(byMat.get(mi)); }
      byMat.get(mi).parts.push(o);
    } else G.push({ name: o.name, mat: mi, parts: [o] });
  }
  return skipped;
}

/* World-space vertex arrays of a group: position, normal, uv (scaled to texture tiles), colour (tint x contact AO x sky) */
function loyaBakeGroup(i) {
  const g = LOYA_BAKE.groups[i], mat = LOYA_BAKE.mats[g.mat], P = [], N = [], U = [], C = [], I = [];
  const M = new THREE.Matrix4(), IM = new THREE.Matrix4(), NM = new THREE.Matrix3(), v = new THREE.Vector3(), n = new THREE.Vector3(), ic = new THREE.Color();
  for (const o of g.parts) {
    const geo = o.geometry, A = geo.attributes, pos = A.position, nor = A.normal, uv = A.uv, col = A.color, aoc = A.aoc;
    const idx = geo.index ? geo.index.array : null, cnt = pos.count, inst = o.isInstancedMesh ? o.count : 1;
    for (let k = 0; k < inst; k++) {
      M.copy(o.matrixWorld);
      if (o.isInstancedMesh) { o.getMatrixAt(k, IM); M.multiply(IM); if (o.instanceColor) o.getColorAt(k, ic); else ic.setRGB(1, 1, 1); } else ic.setRGB(1, 1, 1);
      NM.getNormalMatrix(M);
      const base = P.length / 3;
      for (let j = 0; j < cnt; j++) {
        v.fromBufferAttribute(pos, j).applyMatrix4(M);
        if (nor) n.fromBufferAttribute(nor, j).applyMatrix3(NM).normalize(); else n.set(0, 1, 0);
        if (g.drop) v.y -= g.drop;
        P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z);
        if (g.uvWorld) U.push(v.x / g.uvWorld, -v.z / g.uvWorld);
        else if (uv) U.push(uv.getX(j) * mat.uvScale, uv.getY(j) * mat.uvScale);
        const sky = mat.unlit || mat.water ? 1 : 0.42 + 0.58 * loyaBakeSky(v.x + n.x * 0.4, v.y + n.y * 0.4, v.z + n.z * 0.4);
        const ao = aoc && !mat.unlit ? 0.72 + 0.28 * aoc.getX(j) : 1, k2 = sky * ao;
        const r = col ? col.getX(j) : 1, gg = col ? col.getY(j) : 1, b = col ? col.getZ(j) : 1, a = col && col.itemSize === 4 ? col.getW(j) : 1;
        C.push(r * ic.r * k2, gg * ic.g * k2, b * ic.b * k2, a);
      }
      const tri = idx ? idx.length : cnt, at = (j) => (idx ? idx[j] : j);
      const inClip = (q) => { const c = g.clip, x = P[(base + q) * 3], z = P[(base + q) * 3 + 2]; return x > c[0] && z > c[1] && x < c[2] && z < c[3]; };
      for (let j = 0; j < tri; j += 3) {
        if (g.clip && inClip(at(j)) && inClip(at(j + 1)) && inClip(at(j + 2))) continue; // covered by the ground grid
        I.push(base + at(j), base + at(j + 1), base + at(j + 2));
      }
    }
  }
  return loyaBakeOut(g.name, g.mat, P, N, U, C, I);
}
const loyaBakeGroupCount = () => LOYA_BAKE.groups.length;
function loyaBakeOut(name, mat, P, N, U, C, I) {
  const col = new Uint8Array(C.length);
  for (let j = 0; j < C.length; j++) col[j] = Math.round(Math.min(1, Math.max(0, C[j])) * 255);
  return { name, mat, count: P.length / 3, pos: loyaBakeB64(new Float32Array(P)), nor: loyaBakeB64(new Float32Array(N)),
    uv: U.length ? loyaBakeB64(new Float32Array(U)) : null, col: loyaBakeB64(col), idx: loyaBakeB64(new Uint32Array(I)) };
}

/* Draws a texture (or a shader) into a w x h target and returns the raw RGBA rows (row 0 = v 0) */
const LOYA_BAKE_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
function loyaBakeDraw(w, h, frag, uniforms) {
  const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: LOYA_BAKE_VS, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false }));
  const sc = new THREE.Scene(), cam = new THREE.Camera(); sc.add(q); q.frustumCulled = false;
  const prev = renderer.getRenderTarget(), auto = renderer.autoClear;
  renderer.setRenderTarget(rt); renderer.autoClear = true; renderer.render(sc, cam);
  const px = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, h, px);
  renderer.setRenderTarget(prev); renderer.autoClear = auto;
  rt.dispose(); q.geometry.dispose(); q.material.dispose();
  return px;
}
const LOYA_BAKE_SRGB = 'vec3 loyaS(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }';
function loyaBakeTexture(j) {
  const T = LOYA_BAKE.texs[j];
  const px = loyaBakeDraw(T.w, T.h, `uniform sampler2D t; varying vec2 vUv; ${LOYA_BAKE_SRGB}
    void main() { vec4 c = texture2D(t, vUv); gl_FragColor = vec4(${T.srgb ? 'loyaS(c.rgb)' : 'c.rgb'}, ${T.alpha ? 'c.a' : '1.0'}); }`, { t: { value: T.t } });
  return loyaBakeWebp(px, T.w, T.h, T.alpha ? 0.9 : 0.82);
}
function loyaBakeWebp(px, w, h, q) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d'), id = cx.createImageData(w, h); id.data.set(px); cx.putImageData(id, 0, 0);
  let mean = [0, 0, 0]; for (let i = 0; i < px.length; i += 4) for (let c = 0; c < 3; c++) mean[c] += px[i + c];
  mean = mean.map((s) => s / (px.length / 4) / 255);
  return { url: cv.toDataURL('image/webp', q), mean };
}
