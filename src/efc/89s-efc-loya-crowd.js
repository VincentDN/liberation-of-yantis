/* LoYa: a crowd is drawn as groups, not man by man (docs/loya/LARGE-BATTLES.md, SC6: the battle size Front, 60 rebels and 90 Occupiers at once).
   With the soldiers' thinking on the second core, drawing them is most of what the page still does. The picture is the same:
   - Far men (89g: under EFC_LITE.farPx tall) who wear the same outfit are one object; so are their guns, kind by kind. The bones of all of them lie in
     one picture (EFC_CROWD.tex, a row a man), and each copy knows its row. Those outside the picture are not handed over at all.
   - In the two far shadow maps, whose dots are several centimetres wide, all far men of one side share one body and one gun, in their own poses.
   - The chevrons and names over your allies are one drawing instead of sixty pieces of the page, whose style the browser worked out at every picture.
   Works only in a large battle on the second core (EFC_CORE2.on), so it is switched on with it. EFC_CROWD.off = true draws the old way (for comparing). */
const EFC_CROWD = { off: false, rows: 160, bones: SOLDIER_NB + 1, tex: null, sk: null, n: 0, men: [], of: new Map(), groups: new Map(), guns: new Map(), mats: new WeakMap(), shade: new Map(), hid: [], live: [], shadeAt: -1, drawn: { men: 0, groups: 0 } };
function efcCrowdOn() { return !EFC_CROWD.off && EFC_CORE2.on && !EFC_CORE2.worker && !!efcBattleOp() && MATCH.state !== 'menu' && !KC.active && !EFC_SCENE.off && !EFC_ONE.off; }

/* ---------- One object, many men ---------- */
function efcCrowdSetup() {
  const C = EFC_CROWD; if (C.tex) return;
  C.tex = new THREE.DataTexture(new Float32Array(C.rows * C.bones * 16), C.bones * 4, C.rows, THREE.RGBAFormat, THREE.FloatType);
  C.sk = { boneTexture: C.tex, boneTextureSize: C.bones * 4, bones: [], frame: -1, update() {}, dispose() {} }; // what the renderer asks of a skeleton
}
/* A bone is looked for in the man's own row */
function efcCrowdPatch(s) {
  const C = EFC_CROWD, chunk = THREE.ShaderChunk.skinning_pars_vertex, i = chunk.indexOf('mat4 getBoneMatrix'), end = chunk.indexOf('return bone;');
  if (i < 0 || end < 0) throw new Error('crowd: the skinning shader has changed');
  const own = `attribute float efcRow;
mat4 getBoneMatrix(const in float i) {
  float x = i * 4.0, y = (efcRow + 0.5) / ${C.rows}.0, d = 1.0 / ${C.bones * 4}.0;
  return mat4(texture2D(boneTexture, vec2((x + 0.5) * d, y)), texture2D(boneTexture, vec2((x + 1.5) * d, y)), texture2D(boneTexture, vec2((x + 2.5) * d, y)), texture2D(boneTexture, vec2((x + 3.5) * d, y)));
}
`;
  s.vertexShader = s.vertexShader.replace('#include <skinning_pars_vertex>', chunk.slice(0, i) + own + chunk.slice(chunk.indexOf('}', end) + 1));
}
/* The same material for a group: its own program, the same pictures, colours and patches */
function efcCrowdMat(m, more) {
  let c = EFC_CROWD.mats.get(m); if (c) return c;
  const U = m.userData, base = U.patch; c = new THREE.MeshStandardMaterial();
  m.userData = {}; try { c.copy(m); } finally { m.userData = U; } // (copy would write the patches out as text)
  c.defines = {}; for (const k in m.defines) if (!/CSM/.test(k)) c.defines[k] = m.defines[k];
  c.defines.EFC_CROWD = more ? 1 : 2;
  c.userData = { skU: U.skU, patch: (s) => { if (base) base(s); if (more) more(s); } }; c.onBeforeCompile = c.userData.patch;
  EFC_CROWD.mats.set(m, csmMaterial(c)); return c;
}
function efcCrowdMesh(geo, mat) {
  const C = EFC_CROWD, g = new THREE.InstancedBufferGeometry(); efcCrowdSetup();
  for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index);
  const row = new THREE.InstancedBufferAttribute(new Float32Array(C.rows), 1); row.setUsage(THREE.DynamicDrawUsage); g.setAttribute('efcRow', row); g.instanceCount = 0;
  const m = new THREE.SkinnedMesh(g, mat); m.bind(C.sk, new THREE.Matrix4()); m.frustumCulled = false; m.matrixAutoUpdate = false; m.userData.noPrepass = true; m.name = 'crowd';
  m.efcRow = row; m.efcN = 0; return m;
}
/* Lets go of what is the group's own; the shape itself belongs to the outfit */
function efcCrowdDrop(m) {
  if (m.parent) m.parent.remove(m); m.efcOf.removeEventListener('dispose', m.efcGone); // (the shape outlives the group: it would keep it)
  if (m.isInstancedMesh) { m.dispose(); return; }
  const g = m.geometry; for (const k in g.attributes) if (k !== 'efcRow') g.deleteAttribute(k); g.setIndex(null); g.dispose();
}
/* A group goes when its shape does */
function efcCrowdWith(m, geo, list, key) { m.efcOf = geo; m.efcGone = () => { if (list.get(key) === m) { list.delete(key); efcCrowdDrop(m); } }; geo.addEventListener('dispose', m.efcGone); }
function efcCrowdBody(geo, mat) {
  const C = EFC_CROWD, key = geo.id + '|' + mat.id; let m = C.groups.get(key);
  if (!m) {
    m = efcCrowdMesh(geo, efcCrowdMat(mat, efcCrowdPatch)); m.receiveShadow = true; m.layers.mask = 1; C.groups.set(key, m); scene.add(m);
    efcCrowdWith(m, geo, C.groups, key);
  }
  return m;
}
function efcCrowdGun(geo) {
  const C = EFC_CROWD; let m = C.guns.get(geo);
  if (!m) {
    m = new THREE.InstancedMesh(geo, efcCrowdMat(efcOneMat(), null), C.rows); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.efcN = 0; m.name = 'crowd guns';
    m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = true; m.layers.mask = 1; m.userData.noPrepass = true; C.guns.set(geo, m); scene.add(m);
    efcCrowdWith(m, geo, C.guns, geo);
  }
  return m;
}

/* ---------- Each picture ---------- */
const _crF = new THREE.Frustum(), _crM = new THREE.Matrix4(), _crB = new THREE.Sphere(new V3(), 1.7);
/* After the bones' matrices are done (89i), before anything is drawn: who is far, his row, his group */
function efcCrowdGather() {
  const C = EFC_CROWD; C.n = 0; C.of.clear(); C.live.length = 0; C.hid.length = 0; C.shadeAt = -1; efcCrowdSetup();
  _crF.setFromProjectionMatrix(_crM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const D = C.tex.image.data, S = C.bones * 16, use = (m) => { if (!m.efcN) C.live.push(m); return m.efcN++; }, hide = (m) => { C.hid.push(m, m.layers.mask); m.layers.mask = 0; };
  for (const e of entities) {
    const M = e.model, L = M && M.lod; if (e.isPlayer || C.n >= C.rows || !L || !L.far || L.hiOn || !L.lo || !M.root.visible || M.root.matrixWorldAutoUpdate || !M.gun) continue;
    const lo = L.lo, K = lo.skeleton; if (K.bones.length !== C.bones || lo.layers.mask !== 1 || !lo.visible) continue;
    K.update(); const row = C.n++; D.set(K.boneMatrices.length === S ? K.boneMatrices : K.boneMatrices.subarray(0, S), row * S); C.of.set(lo, row); C.of.set(M.gun, row);
    _crB.center.copy(M.P.pelvis.position); const seen = _crF.intersectsSphere(_crB) && !EFC_UNSEEN.cast.includes(M.root); hide(lo); // (89y: behind a wall)
    if (seen) { const m = efcCrowdBody(lo.geometry, lo.material); m.efcRow.array[use(m)] = row; C.drawn.men++; }
    for (const g of M.gun.children) {
      if (g.layers.mask !== 1 || !g.visible || g.material !== EFC_ONE.mat) continue; hide(g);
      if (seen && M.gun.visible) { const m = efcCrowdGun(g.geometry); m.setMatrixAt(use(m), g.matrixWorld); }
    }
  }
  if (C.n) C.tex.needsUpdate = true;
  for (const m of C.live) { if (m.isInstancedMesh) { m.count = m.efcN; m.instanceMatrix.needsUpdate = true; } else { m.geometry.instanceCount = m.efcN; m.efcRow.needsUpdate = true; } }
  for (const L of [C.groups, C.guns]) for (const m of L.values()) m.visible = m.efcN > 0;
  C.drawn.groups = C.live.length;
}
function efcCrowdBack() {
  const C = EFC_CROWD, H = C.hid; for (let i = 0; i < H.length; i += 2) H[i].layers.mask = H[i + 1];
  H.length = 0; C.of.clear(); C.n = 0; for (const m of C.live) { m.efcN = 0; m.visible = false; } C.live.length = 0;
}
const efcCrowdFrame0 = renderFrame;
renderFrame = function (dt) { // eslint-disable-line no-func-assign
  if (!efcCrowdOn()) return efcCrowdFrame0(dt);
  const own = Object.prototype.hasOwnProperty.call(composer, 'render') ? composer.render : null, draw = composer.render; EFC_CROWD.drawn.men = 0;
  composer.render = function (d) { efcCrowdGather(); try { return draw.call(this, d); } finally { efcCrowdBack(); } }; // (89i puts its own round this one and has done the matrices by then)
  try { return efcCrowdFrame0(dt); } finally { if (own) composer.render = own; else delete composer.render; }
};

/* ---------- Their shadows ---------- */
/* The near map draws them one by one as ever, so there they are themselves again */
{
  const sm = renderer.shadowMap, render = sm.render;
  sm.render = function (...a) {
    const H = EFC_CROWD.hid; if (!H.length) return render.apply(this, a);
    for (let i = 0; i < H.length; i += 2) H[i].layers.mask = H[i + 1];
    try { return render.apply(this, a); } finally { for (let i = 0; i < H.length; i += 2) H[i].layers.mask = 0; }
  };
}
/* The shape that stands for a side: the first man's thinned body with his gun */
function efcCrowdShade(side, lo, gun) {
  const C = EFC_CROWD; let m = C.shade.get(side); if (m) return m;
  const sh = gun.children.filter((k) => k.userData.gunLod === 'sh' && k.userData.lite).map((k) => k.userData.lite[1]), body = efcBodyShadowGeo(lo.geometry, true), geo = (sh.length && efcOneShadow(body, sh)) || body;
  m = efcCrowdMesh(geo, lo.material); m.castShadow = true; m.layers.mask = MASK_SHADOW | 1; m.visible = true;
  m.customDepthMaterial = C.depth || (C.depth = Object.assign(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { onBeforeCompile: efcCrowdPatch, defines: { EFC_CROWD: 1 } }));
  C.shade.set(side, m); efcCrowdWith(m, geo, C.shade, side);
  return m;
}
const efcCrowdSceneShadow0 = efcSceneShadow;
efcSceneShadow = function (far, put) { // eslint-disable-line no-func-assign
  const bag = efcCrowdSceneShadow0(far, put), C = EFC_CROWD, list = bag.children; if (!far || !C.n) return bag;
  const first = C.shadeAt !== EFC_SCENE.frame, sides = new Set(); C.shadeAt = EFC_SCENE.frame; if (first) for (const m of C.shade.values()) m.efcN = 0; // (both far maps have the same men: written once)
  let n = 0;
  for (const m of list) {
    const row = m.isSkinnedMesh ? C.of.get(m) : m.userData.gunLod === 'sh' ? C.of.get(m.parent) : undefined; if (row === undefined) { list[n++] = m; continue; }
    if (first && m.isSkinnedMesh) { const e = efcCrowdMan(m), q = efcCrowdShade(e.squad === 'w' ? 'w' : 'r', m, e.model.gun); q.efcRow.array[q.efcN++] = row; sides.add(q); }
  }
  list.length = n;
  if (first) for (const q of sides) { q.geometry.instanceCount = q.efcN; q.efcRow.needsUpdate = true; }
  for (const q of C.shade.values()) if (q.efcN) list.push(q);
  return bag;
};
function efcCrowdMan(lo) { let e = lo.efcMan; if (!e || !e.model || e.model.lod.lo !== lo) e = lo.efcMan = entities.find((b) => b.model && b.model.lod && b.model.lod.lo === lo); return e; }

/* The groups' programs, on the loading screen */
efcRaidWarm((W) => {
  if (EFC_CORE2.worker || EFC_CROWD.off || !EFC_CORE2.on || !efcBattleOp()) return;
  let gun = false;
  for (const e of entities) {
    const M = e.model, lo = M && M.lod && M.lod.lo; if (!lo || e.isPlayer || !M.gun) continue;
    const at = (m) => { scene.remove(m); W.object(m); }; at(efcCrowdBody(lo.geometry, lo.material));
    if (!gun) for (const g of M.gun.children) if (!gun && g.userData.gunLod === 'lo' && g.material === EFC_ONE.mat) { at(efcCrowdGun(g.geometry)); gun = true; }
  }
});
efcOn('raid:begin', () => { const C = EFC_CROWD; for (const L of [C.groups, C.guns]) for (const m of L.values()) { m.visible = false; if (m.parent !== scene) scene.add(m); } });
/* Nothing of a battle stays after it */
function efcCrowdClear() { const C = EFC_CROWD; for (const L of [C.groups, C.guns, C.shade]) { for (const m of L.values()) efcCrowdDrop(m); L.clear(); } }
efcOn('battle:left', efcCrowdClear);
efcOn('ui:screen', (name) => { if (MATCH.state === 'menu' && name !== 'deploy' && !EFC_BATTLE.on && !EFC_BATTLE.again && EFC_CROWD.groups.size) efcCrowdClear(); }); // a large battle of the campaign

/* ---------- The marks over your allies (09m-marqueurs.js), as one drawing ---------- */
const EFC_CMARK = { cv: null, g: null, key: '', names: new Map(), box: null, chev: null, shown: false, fade: 0.06 }; // fade: s, about the page's own .18 s ease
function efcCmarkLook() {
  const Q = EFC_CMARK, k = Math.min(2, devicePixelRatio || 1), key = `${VIEW.w}|${VIEW.h}|${k}|${Settings.hudScale}`;
  if (!Q.cv) { AM.root = AM.root || $('allyMarks'); Q.cv = document.createElement('canvas'); Q.cv.id = 'efcCrowdMarks'; Q.cv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none'; AM.root.prepend(Q.cv); Q.g = Q.cv.getContext('2d'); }
  if (Q.key === key && Q.chev) return;
  Q.key = key; Q.names.clear(); Q.k = k; Q.box = null; Q.cv.width = Math.round(VIEW.w * k); Q.cv.height = Math.round(VIEW.h * k); Q.cv.style.width = VIEW.w + 'px'; Q.cv.style.height = VIEW.h + 'px';
  const el = amEl(0), b = getComputedStyle(el.nm), v = getComputedStyle(el.el.querySelector('svg')), w = parseFloat(v.width) || 20, h = parseFloat(v.height) || 15, z = Math.min(w / 22, h / 16) * k; // sizes and colours as the page has them
  Object.assign(Q, { w, h, font: parseFloat(b.fontSize) || 16, face: b.fontFamily, color: b.color });
  const c = Q.chev = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const g = c.getContext('2d');
  g.translate((c.width - 22 * z) / 2, (c.height - 16 * z) / 2); g.scale(z, z); const p = new Path2D('M2.5 2.5h17L11 14z'); g.lineWidth = 2.4; g.lineJoin = 'round'; g.strokeStyle = v.stroke; g.stroke(p); g.fillStyle = v.fill; g.fill(p);
}
function efcCmarkName(t) {
  const Q = EFC_CMARK; let c = Q.names.get(t); if (c) return c; if (Q.names.size > 200) Q.names.clear();
  c = document.createElement('canvas'); let g = c.getContext('2d'); const f = `700 ${Q.font * Q.k}px ${Q.face}`, pad = 5 * Q.k, set = () => { g.font = f; if ('letterSpacing' in g) g.letterSpacing = 0.02 * Q.font * Q.k + 'px'; }; set();
  const w = Math.ceil(g.measureText(t).width); c.width = w + pad * 2; c.height = Math.ceil(Q.font * Q.k + pad * 2); g = c.getContext('2d'); set(); g.textBaseline = 'middle'; g.fillStyle = Q.color; g.shadowColor = 'rgba(0,0,0,.95)';
  g.shadowBlur = 3 * Q.k; g.fillText(t, pad, c.height / 2); g.shadowBlur = 2 * Q.k; g.shadowOffsetY = Q.k; g.fillText(t, pad, c.height / 2);
  c.efcW = w / Q.k; c.efcPad = pad; Q.names.set(t, c); return c;
}
function efcCmarkClear() { const Q = EFC_CMARK, b = Q.box; if (b) Q.g.clearRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); Q.box = null; }
function efcCmarkDraw() {
  const Q = EFC_CMARK, me = PL.ent, now = performance.now(), dt = Math.min(0.1, (now - (Q.at || now)) / 1000), cp = camera.position; Q.at = now;
  if (MATCH.state === 'paused') Q.key = ''; // the settings may change now
  if (!Settings.allyMarks || !me.alive || (MATCH.state !== 'playing' && MATCH.state !== 'paused') || $('scope').classList.contains('on')) { if (Q.g) efcCmarkClear(); return; }
  efcCmarkLook(); efcCmarkClear(); camera.updateMatrixWorld();
  const g = Q.g, k = Q.k, W = VIEW.w, H = VIEW.h, ease = 1 - Math.exp(-dt / Q.fade), names = [], B = [1e9, 1e9, -1e9, -1e9];
  const put = (im, x, y, w, h) => { g.drawImage(im, x, y, w, h); B[0] = Math.min(B[0], x); B[1] = Math.min(B[1], y); B[2] = Math.max(B[2], x + w); B[3] = Math.max(B[3], y + h); };
  for (const o of entities) {
    if (o === me || !o.alive || o.off || !allied(o, me)) { o.efcMarkA = 0; continue; }
    entHead(o, _amH); _amH.y += 0.35; const d = _amH.distanceTo(cp); _amP.copy(_amH).project(camera);
    if (!(d > 0.5 && d < AM.range && _amP.z < 1 && Math.abs(_amP.x) < 1.04 && Math.abs(_amP.y) < 1.04)) { o.efcMarkA = 0; continue; }
    if (o.markT === undefined || now - o.markT > 150) { o.markT = now - Math.random() * 40; o.markVis = lineClear(cp, _amH) || (entChest(o, _amC), lineClear(cp, _amC)); }
    const want = (o.markVis ? 0.9 : 0.42) * clamp((d - 3) / 3, 0, 1), a = o.efcMarkA = (o.efcMarkA || 0) + (want - (o.efcMarkA || 0)) * ease; if (a < 0.01) continue;
    const s = lerp(1, 0.62, clamp((d - 14) / 70, 0, 1)), px = Math.round((_amP.x * 0.5 + 0.5) * W), py = Math.round((-_amP.y * 0.5 + 0.5) * H), z = s * k;
    g.globalAlpha = a; put(Q.chev, px * k - Q.w * z / 2, py * k - Q.h * z, Q.w * z, Q.h * z);
    const na = clamp((AM.nameRange - d) / 8, 0, 1); if (na <= 0 || !o.name) continue;
    const c = efcCmarkName(o.name), w = c.efcW * s, h = Q.font * s; let up = 0; // two names in the same place: the later one moves above the other
    while (up < 6 && names.some((q) => Math.abs(q.x - px) < (q.w + w) / 2 && Math.abs(q.y - (py - up * h)) < h)) up++; names.push({ x: px, y: py - up * h, w });
    g.globalAlpha = a * na; put(c, px * k - c.width * s / 2, (py - (Q.h + 1) * s - (up + 1) * h) * k - c.efcPad * s, c.width * s, c.height * s);
  }
  if (B[2] > B[0]) Q.box = [Math.floor(B[0]) - 2, Math.floor(B[1]) - 2, Math.ceil(B[2]) + 2, Math.ceil(B[3]) + 2];
}
const efcCmarkBase = allyMarksUpdate;
allyMarksUpdate = function () { // eslint-disable-line no-func-assign
  const Q = EFC_CMARK, on = efcCrowdOn(); if (on) { allyMarksHide(); Q.shown = true; efcCmarkDraw(); return; }
  if (Q.shown) { Q.shown = false; efcCmarkClear(); } efcCmarkBase();
};
