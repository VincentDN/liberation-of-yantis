/* LoYa: less throwaway memory a picture (U03, docs/loya/PERF-S50.md "The memory pause"). The browser stops the game to clean up; how often depends on how
   much a picture leaves behind. The rest of the work is where the litter was made (06g, 03-nav, 89o, 89x); here is what three.js itself throws away:
   - A see-through material with two sides is drawn twice, back then front, and three.js worked out its whole program anew both times, a few KB of text and lists
     each. The same when one material is drawn on plain things and on instanced or skinned ones in turn. Now what it worked out is kept for each kind.
   - The last number sent for each uniform was compared in a way that made two new number objects each time.
   Rule for our own code: never clear() a long-lived Map or Set at every picture. Its old tables hold on to the new ones until the next large cleanup. */
const EFC_LITTER = { off: false, sides: 0 };
/* Everything three.js r147 notes on a material when it picks its program (getProgram, updateCommonMaterialProperties), and compares at the next draw */
class EfcProgKept {
  constructor(p) { this.put(p); }
  put(p) {
    this.currentProgram = p.currentProgram; this.uniformsList = p.uniformsList; this.lightsStateVersion = p.lightsStateVersion; this.environment = p.environment; this.fog = p.fog; this.envMap = p.envMap;
    this.outputEncoding = p.outputEncoding; this.instancing = p.instancing; this.skinning = p.skinning; this.morphTargets = p.morphTargets; this.morphNormals = p.morphNormals; this.morphColors = p.morphColors;
    this.morphTargetsCount = p.morphTargetsCount; this.numClippingPlanes = p.numClippingPlanes; this.numIntersection = p.numIntersection; this.vertexAlphas = p.vertexAlphas; this.vertexTangents = p.vertexTangents; this.toneMapping = p.toneMapping;
  }
  take(p) {
    p.currentProgram = this.currentProgram; p.uniformsList = this.uniformsList; p.environment = this.environment; p.fog = this.fog; p.envMap = this.envMap; // (lightsStateVersion is the same: see below)
    p.outputEncoding = this.outputEncoding; p.instancing = this.instancing; p.skinning = this.skinning; p.morphTargets = this.morphTargets; p.morphNormals = this.morphNormals; p.morphColors = this.morphColors;
    p.morphTargetsCount = this.morphTargetsCount; p.numClippingPlanes = this.numClippingPlanes; p.numIntersection = this.numIntersection; p.vertexAlphas = this.vertexAlphas; p.vertexTangents = this.vertexTangents; p.toneMapping = this.toneMapping;
  }
}
{
  const draw = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (cam, sc, geo, mat, o, group) {
    if (EFC_LITTER.off) return draw.call(this, cam, sc, geo, mat, o, group);
    const p = renderer.properties.get(mat), side = mat.transparent === true ? mat.side : 0, key = side * 4 + (o.isInstancedMesh ? 1 : o.isSkinnedMesh ? 2 : 0); let K = p.efcKept;
    if (K === undefined) K = p.efcKept = { v: -1, key: -1, of: [] };
    // three.js counts the version up for each of the two sides; any other change of it means the material itself changed, and nothing kept is true any more
    const twoSided = mat.version === K.v + 1 && side !== 2 && K.key >= 0 && side !== K.key >> 2;
    if (mat.version !== K.v && !twoSided) { K.of.length = 0; K.key = -1; }
    if (K.key >= 0 && (key !== K.key || twoSided)) {
      if (p.__version === K.v && p.currentProgram) { const was = K.of[K.key]; if (was) was.put(p); else K.of[K.key] = new EfcProgKept(p); }
      const kept = K.of[key];
      // the lights hang on the material, not on the program: with other lights since then three.js has to look again
      if (kept && p.__version === K.v && kept.lightsStateVersion === p.lightsStateVersion) { kept.take(p); p.__version = mat.version; EFC_LITTER.sides++; }
    }
    K.key = key; K.v = mat.version;
    return draw.call(this, cam, sc, geo, mat, o, group);
  };
}
/* The numbers three.js compares before it sends a uniform. It does that in one function for every kind of value, texture numbers and lists included, and code
   that has met everything wraps each number in an object: 32 for every matrix. These do the same for one kind each, and hand anything unusual to the old one */
const _litM = new Float32Array(16);
function efcLitterMat(gl, v) {
  const e = v.elements, c = this.efcC; if (e === undefined || EFC_LITTER.off) { c[0] = NaN; this.efcOld(gl, v); return; }
  let i = 0; while (i < 16 && c[i] === e[i]) i++; if (i === 16) return;
  for (i = 0; i < 16; i++) _litM[i] = c[i] = e[i];
  gl.uniformMatrix4fv(this.addr, false, _litM);
}
function efcLitterV3(gl, v) {
  const c = this.efcC; let x, y, z; if (EFC_LITTER.off) { c[0] = NaN; this.efcOld(gl, v); return; } if (v.isVector3) { x = v.x; y = v.y; z = v.z; } else if (v.isColor) { x = v.r; y = v.g; z = v.b; } else { c[0] = NaN; this.efcOld(gl, v); return; }
  if (c[0] === x && c[1] === y && c[2] === z) return;
  c[0] = x; c[1] = y; c[2] = z; gl.uniform3f(this.addr, x, y, z);
}
const EFC_LITTER_SET = [['uniformMatrix4fv', efcLitterMat, 16], ['uniform3fv', efcLitterV3, 3]], efcLitterKinds = new Map();
/* Once for each program, at the first picture after it was made */
function efcLitterUniforms(L) {
  for (const u of L) {
    if (u.seq) { efcLitterUniforms(u.seq); continue; }
    if (u.size !== undefined || u.efcOld || typeof u.setValue !== 'function') continue; // (a list of values keeps the old way)
    let k = efcLitterKinds.get(u.setValue); if (k === undefined) { const s = String(u.setValue); efcLitterKinds.set(u.setValue, k = EFC_LITTER_SET.find((q) => s.includes(q[0] + '(')) || null); }
    if (!k) continue;
    u.efcOld = function (gl, v) { u.cache.length = 0; u.efcWas.call(u, gl, v); }; u.efcWas = u.setValue; u.efcC = new Float64Array(k[2]).fill(NaN); u.setValue = k[1];
  }
}
const efcLitterRender0 = renderFrame;
renderFrame = function (dt) { // eslint-disable-line no-func-assign
  const P = renderer.info.programs;
  if (!EFC_LITTER.off && P) for (let i = 0; i < P.length; i++) { const g = P[i]; if (g.efcLit || !(g.usedTimes > 0)) continue; g.efcLit = true; efcLitterUniforms(g.getUniforms().seq); }
  return efcLitterRender0(dt);
};
