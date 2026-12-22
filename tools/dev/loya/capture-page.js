/* Page side of capture-plates.mjs. Two parts:
   capPatch()  runs before the game: adds one early exit to three.js's alphatest_fragment chunk, so every game material can also output
               depth, an id colour or grey clay. Wind, skinning, cut-out leaves and instancing stay exactly as in the beauty picture.
   capSetup()  runs with a raid live: virtual clock, pass renderer, lens-matched output, the id map.
   Nothing here ships in the game. */
function capPatch() {
  const real = performance.now.bind(performance);
  window.PLATES = { vt: null, real };
  performance.now = () => (window.PLATES.vt === null ? real() : window.PLATES.vt);
  const patch = (C) => {
    C.common += '\n#ifndef CAP_U\n#define CAP_U\nuniform int uCapMode; uniform float uCapId; uniform vec4 uCapProj;\n#endif\n';
    C.alphatest_fragment += `
      if (uCapMode > 0) {
        float cz = 1.0 / gl_FragCoord.w; // metres in front of the camera
        vec3 cp = vec3((gl_FragCoord.xy * uCapProj.zw * 2.0 - 1.0) * uCapProj.xy * cz, -cz);
        vec3 cn = normalize(cross(dFdx(cp), dFdy(cp)));
        float cl = 0.30 + 0.45 * max(dot(cn, normalize(vec3(-0.35, 0.8, 0.5))), 0.0) + 0.2 * max(cn.z, 0.0);
        gl_FragColor = vec4(uCapId, cz, mix(cl, 0.82, 1.0 - exp(-cz * 0.012)), 1.0); // id number, metres, clay shade: one drawing for all passes
        return;
      }`;
  };
  let T; // three.js fills its global step by step: catch the chunk table when it lands
  Object.defineProperty(window, 'THREE', { configurable: true, get: () => T, set: (v) => {
    T = v; if (v.ShaderChunk) { patch(v.ShaderChunk); return; }
    let c; Object.defineProperty(v, 'ShaderChunk', { configurable: true, enumerable: true, get: () => c, set: (x) => { c = x; patch(x); } });
  } });
}

function capSetup() {
  const gl = renderer.getContext(), P = { mode: 0, prog: null, loc: new Map(), id: 0, cam: camera, w: 1, h: 1, skipped: new Set() };
  const useProgram = gl.useProgram.bind(gl); P.prog = gl.getParameter(gl.CURRENT_PROGRAM);
  gl.useProgram = (p) => { P.prog = p; useProgram(p); };
  const locs = (p) => { let l = P.loc.get(p); if (!l) { l = ['uCapMode', 'uCapId', 'uCapProj'].map((n) => gl.getUniformLocation(p, n)); P.loc.set(p, l); } return l; };
  for (const fn of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const f = gl[fn].bind(gl);
    gl[fn] = (...a) => {
      const l = locs(P.prog);
      if (P.mode && !l[0]) return; // a shader of its own (sky, particles): not a surface
      if (l[0]) {
        gl.uniform1i(l[0], P.mode);
        if (P.mode) { const e = P.cam.projectionMatrix.elements; gl.uniform1f(l[1], P.id); gl.uniform4f(l[2], 1 / e[0], 1 / e[5], 1 / P.w, 1 / P.h); }
      }
      f(...a);
    };
  }
  /* id colours: soldiers and guns get their own strong colour, the set gets one per material */
  const legend = new Map(), hsl = new THREE.Color(), pal = new Float32Array(256 * 4), palTex = new THREE.DataTexture(pal, 256, 1, THREE.RGBAFormat, THREE.FloatType);
  const colour = (key) => { // number of this thing in the palette, 1 to 255 (0 is the sky)
    let c = legend.get(key); if (c) return c.n;
    const n = legend.size + 1;
    hsl.setHSL((n * 0.61803) % 1, 0.55 + 0.45 * ((n * 7) % 3) / 2, 0.32 + 0.36 * ((n * 5) % 4) / 3);
    c = [hsl.r, hsl.g, hsl.b].map((x) => Math.round(x * 255) / 255); if (n > 255) throw new Error('more than 255 ids');
    legend.set(key, { n, c }); pal.set([...c, key.startsWith('set: ') ? 0 : 1], n * 4); palTex.needsUpdate = true; return n;
  };
  const roots = new Map();
  const mark = () => {
    roots.clear();
    entities.forEach((e, i) => { if (!e.model) return; const n = e.isPlayer ? 'player' : 'soldier ' + i; roots.set(e.model.root, n + ' body'); if (e.model.gun) roots.set(e.model.gun, n + ' gun'); });
    for (const a of [VM.arms.R, VM.arms.L]) for (const o of [a, ...Object.values(a)]) if (o && o.isObject3D) roots.set(o, 'own hands');
  };
  const keyOf = (o, m) => {
    let q = o; for (; q; q = q.parent) { if (roots.has(q)) return roots.get(q); if (q === vmScene) return 'own gun'; }
    return 'set: ' + (m.name || (/^[0-9a-f]{8}-/.test(m.uuid) ? m.uuid.slice(0, 8) : m.uuid));
  };
  const rbd = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (cam, sc, geo, mat, obj, grp) {
    if (P.mode) { if ((mat.transparent && !mat.alphaTest) || !mat.depthWrite || !mat.colorWrite) return; P.id = colour(keyOf(obj, mat)); }
    return rbd.call(this, cam, sc, geo, mat, obj, grp);
  };
  /* the lens bends the beauty picture: bend the passes with the same curve, hard pixels, no blending between ids */
  const quadMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, pal: { value: palTex }, mode: { value: 1 }, uK: { value: 0 }, uA: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D t, pal; uniform int mode; uniform float uK, uA; varying vec2 vUv;
      void main(){ vec2 asp = vec2(uA, 1.0), d = vUv - 0.5; float r2 = dot(d * asp, d * asp) / dot(0.5 * asp, 0.5 * asp);
        vec3 g = texture2D(t, 0.5 + d * (1.0 + uK * r2) / (1.0 + uK)).rgb;
        vec4 c = g.x < 0.5 ? vec4(0.0) : texture2D(pal, vec2((g.x + 0.5) / 256.0, 0.5));
        if (mode == 1) g = c.rgb;
        else if (mode == 4) g = g.z * mix(vec3(1.0), 0.35 + 0.65 * c.rgb, c.a); // guide: clay with soldiers and guns in their clown colour
        else if (mode == 2) g = vec3(4.0 / (g.y + 4.0)); // near is white; metres = 4 / v - 4
        else g = vec3(g.z);
        gl_FragColor = vec4(g, 1.0); }` });
  const quad = new THREE.FullScreenQuad(quadMat), rts = {};
  const surfaces = () => { // draws id, metres and clay shade of everything solid
    const w = canvas.width, h = canvas.height, k = w + 'x' + h;
    const rt = rts[k] = rts[k] || new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const sm = renderer.shadowMap, au = sm.autoUpdate, nu = sm.needsUpdate, ac = renderer.autoClear;
    sm.autoUpdate = false; sm.needsUpdate = false; renderer.autoClear = false; P.w = w; P.h = h;
    renderer.setRenderTarget(rt); renderer.clearDepth(); gl.clearBufferfv(gl.COLOR, 0, [0, 1e6, 0.82, 1]); // sky: no id, endless depth, pale clay
    try {
      P.mode = 1; P.cam = camera; renderer.render(scene, camera);
      if (vmScene.visible) { renderer.clearDepth(); P.cam = vmCamera; renderer.render(vmScene, vmCamera); }
    } finally { P.mode = 0; renderer.setRenderTarget(null); sm.autoUpdate = au; sm.needsUpdate = nu; renderer.autoClear = ac; }
    quadMat.uniforms.t.value = rt.texture; quadMat.uniforms.uA.value = w / h;
    quadMat.uniforms.uK.value = EFC_LENS.pass && EFC_LENS.pass.enabled ? EFC_LENS.pass.mat.uniforms.uK.value : 0;
  };
  const pass = (mode) => { quadMat.uniforms.mode.value = mode; renderer.setRenderTarget(null); quad.render(renderer); return canvas.toDataURL('image/png'); };
  let size = [innerWidth, innerHeight];
  viewMeasure = () => size;
  const setSize = (s) => { if (s[0] === VIEW.w && s[1] === VIEW.h) return; size = s; onResize(); };
  /* One moment in time, in every format and pass. fmts: [{ name, w, h, fov, vmFov }] (fov only for formats that need their own) */
  PLATES.shoot = (fmts, passes) => {
    mark(); const out = {}, f0 = camera.fov, v0 = vmCamera.fov;
    for (const f of fmts) {
      setSize([f.w, f.h]);
      camera.fov = f.fov ? f.fov : f0; vmCamera.fov = f.vmFov ? f.vmFov : v0; camera.updateProjectionMatrix(); vmCamera.updateProjectionMatrix();
      camera.updateMatrixWorld(); updateShadows(); renderer.info.reset(); renderFrame(0);
      const r = { beauty: canvas.toDataURL('image/jpeg', 0.96) };
      if (passes.length) surfaces();
      passes.forEach((p) => { r[p] = pass({ clown: 1, depth: 2, clay: 3, guide: 4 }[p]); });
      out[f.name] = r;
    }
    camera.fov = f0; vmCamera.fov = v0; camera.updateProjectionMatrix(); vmCamera.updateProjectionMatrix();
    return out;
  };
  /* The game's own frame loop on a clock we hold: same picture however slow the machine is. Drawing is skipped here, shoot() draws. */
  PLATES.step = (ms) => { PLATES.vt += ms; const rf = renderFrame; renderFrame = () => {}; try { frame(PLATES.vt); } finally { renderFrame = rf; } };
  PLATES.legend = () => Object.fromEntries([...legend].map(([k, v]) => [k, '#' + v.c.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('')]));
  PLATES.vt = 1e6; lastT = PLATES.vt;
}
if (typeof module !== 'undefined') module.exports = { capPatch, capSetup };
