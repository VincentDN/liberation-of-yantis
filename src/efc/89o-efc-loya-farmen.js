/* LoYa: fewer things to hand to the graphics card per soldier, and simpler men far away (roadmap: large battles run smoothly). In a battle of
   seventy men about half of all that was drawn was soldiers: a gun came in two to five pieces, one per colour, and its shadow in two more.
   - A soldier's gun is one piece: each point carries the colour, roughness and metal of its old material (EFC_ONE.mat), so it looks the same.
     The magazine is apart only while the hands move it; on a far man (89g: under EFC_LITE.farPx tall) it always stays part of the gun.
   - A man's shadow is one piece, body and gun: the gun hangs from a 32nd bone of his skeleton. While he pulls his magazine they are apart again.
   - A far man in the picture is posed every other step, with the time of both, and thinks, walks and shoots every other step too while that stays
     within the engine's longest step (EFC_ANIML.think). In between he moves on with his pose, so that he does not jerk.
   EFC_ONE.off = true builds and draws the old way from then on (for comparing). Guns on the ground, on the range and on racks are one piece too
   (efcOneWorldGun, U15: they have a piece per colour of the real gun, up to nine). */
const EFC_ONE = { off: false, building: false, mat: null, guns: new WeakMap(), men: new WeakMap(), minDt: 1 / 30, slid: 0, waited: 0 };

/* ---------- The gun ---------- */
function efcOneMat() { return EFC_ONE.mat || (EFC_ONE.mat = efcOneMatNew()); }
function efcOneMatNew() { // one of its own, for a gun that lights up when you look at it (66)
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 1 });
  m.defines.EFC_ONE_GUN = ''; // (its own programs: the cache key of patched materials is the same text for all, see csmSetup)
  m.userData.patch = m.onBeforeCompile = (s) => {
    envCubeHook(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 efcPbr; varying vec2 vEfcPbr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEfcPbr = efcPbr;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vEfcPbr;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vEfcPbr.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vEfcPbr.y;');
  };
  return csmMaterial(m);
}
/* A plain colour: nothing but colour, roughness and metal to carry over (a camouflage paints by itself) */
function efcOnePlain(m) {
  const M = m.material;
  return M.isMeshStandardMaterial && !M.isMeshPhysicalMaterial && !M.map && !M.transparent && !M.userData.patch && !M.userData.camo && M.side === THREE.FrontSide && !M.emissive.getHex() && Object.prototype.hasOwnProperty.call(M, 'color') && (M.userData.csmOn || !Object.prototype.hasOwnProperty.call(M, 'onBeforeCompile'));
}
/* One geometry from pieces of several materials; geos[i] with the look of mats[i], at place at[i] */
function efcOneMerge(geos, mats, at) {
  const g = mergeGunParts(geos.map((geo, i) => ({ geo, m: at[i] }))), n = g.attributes.position.count, col = new Float32Array(n * 3), pbr = new Float32Array(n * 2); let v = 0;
  geos.forEach((geo, i) => { const M = mats[i]; for (let k = geo.attributes.position.count; k > 0; k--, v++) { M.color.toArray(col, v * 3); pbr[v * 2] = M.roughness; pbr[v * 2 + 1] = M.metalness; } });
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('efcPbr', new THREE.BufferAttribute(pbr, 2));
  g.userData.shared = true; // (every man with this gun has the same one: it does not go with one of them)
  return g;
}
/* What is made from a geometry, kept under it until it goes. The listener goes with it: a man's gun is let go when he is (09c), and every listener left
   behind held the shapes of that time for ever */
function efcOneKept(W, geo) {
  let C = W.get(geo); if (C) return C;
  W.set(geo, C = new Map()); const gone = () => { geo.removeEventListener('dispose', gone); W.delete(geo); for (const g of C.values()) if (g) g.dispose(); C.clear(); };
  geo.addEventListener('dispose', gone); return C;
}
/* Kept under the first piece's geometry, with the looks as they were then (a painted gun has other colours than a plain one) */
function efcOneGeo(what, l, geos) {
  const key = what + ':' + l.map((m, i) => geos[i].id + '/' + m.material.color.getHexString() + m.material.roughness + '/' + m.material.metalness).join(',');
  const C = efcOneKept(EFC_ONE.guns, geos[0]);
  let g = C.get(key); if (!g) { for (const m of l) m.updateMatrix(); C.set(key, g = efcOneMerge(geos, l.map((m) => m.material), l.map((m) => m.matrix))); }
  return g;
}
function efcOneGun(G) {
  const mag = G.magParts || (G.magParts = []), kids = G.group.children, full = (g) => g.attributes.position.array.length && (!g.index || g.index.array.length); for (const lod of ['hi', 'lo']) { let fixed = null; for (const inMag of [false, true]) {
    const l = kids.filter((m) => m.isMesh && m.userData.gunLod === lod && mag.includes(m) === inMag);
    if (!l.length || !l.every((m) => efcOnePlain(m) && full(m.geometry) && (lod === 'hi' || (m.userData.lite && m.userData.lite.every(full))))) continue;
    const lite = lod === 'lo' ? [0, 1].map((i) => efcOneGeo('lite' + i, l, l.map((m) => m.userData.lite[i]))) : null, one = new THREE.Mesh(lite ? lite[0] : efcOneGeo('hi', l, l.map((m) => m.geometry)), efcOneMat());
    one.name = 'gun'; one.castShadow = false; one.receiveShadow = l[0].receiveShadow; Object.assign(one.userData, { noPrepass: true, gunLod: lod }); if (lite) one.userData.lite = lite;
    for (const m of l) { G.group.remove(m); if (inMag) mag.splice(mag.indexOf(m), 1); }
    G.group.add(one); if (inMag) mag.push(one);
    if (!inMag) fixed = one; else if (fixed) { // and one with the magazine, for as long as it stays put
      const steps = (m) => m.userData.lite || [m.geometry], a = steps(fixed), b = steps(one); fixed.userData.efcAll = a.map((g, i) => efcOneJoin([g, b[i]])); fixed.userData.efcOwn = a; fixed.userData.efcMag = one;
    }
  } }
  return G;
}
/* Two pieces that are of the one material already */
function efcOneJoin(geos) {
  const C = efcOneKept(EFC_ONE.guns, geos[1]);
  let g = C.get(geos[0].id);
  if (!g) {
    const I = new THREE.Matrix4(); C.set(geos[0].id, g = mergeGunParts(geos.map((geo) => ({ geo, m: I }))));
    for (const [name, S] of [['color', 3], ['efcPbr', 2]]) { const a = new Float32Array(g.attributes.position.count * S); a.set(geos[0].attributes[name].array); a.set(geos[1].attributes[name].array, geos[0].attributes[name].array.length); g.setAttribute(name, new THREE.BufferAttribute(a, S)); }
    g.userData.shared = true;
  }
  return g;
}
const efcOneBuild0 = buildWorldGun;
buildWorldGun = function (key) { const G = efcOneBuild0(key); return EFC_ONE.building && !EFC_ONE.off ? efcOneGun(G) : G; }; // eslint-disable-line no-func-assign
function efcOneWorldGun(key) { const was = EFC_ONE.building; EFC_ONE.building = true; try { return buildWorldGun(key); } finally { EFC_ONE.building = was; } }
const efcOneSet0 = setSoldierGun;
setSoldierGun = function (model, key) { // eslint-disable-line no-func-assign
  EFC_ONE.building = true; try { efcOneSet0(model, key); } finally { EFC_ONE.building = false; }
  const K = model.lod && model.lod.lo && model.lod.lo.skeleton; if (!K) return;
  if (K.bones.length === SOLDIER_NB) { // a skeleton of its own list: the model's bones stay 31
    K.bones = K.bones.concat(model.gun); K.boneInverses = K.boneInverses.concat(new THREE.Matrix4());
    if (K.boneMatrices.length < K.bones.length * 16) { const a = new Float32Array(K.bones.length * 16); a.set(K.boneMatrices); K.boneMatrices = a; }
  } else K.bones[SOLDIER_NB] = model.gun;
  K.efcDone = false;
};
/* With or without the magazine: apart only while the hands move it, or when it is out (an empty launcher). On a far man it stays in */
const efcOneLods0 = updateSoldierLods;
updateSoldierLods = function () { // eslint-disable-line no-func-assign
  efcOneLods0();
  for (const e of entities) {
    const M = e.model, L = M && M.lod; if (!L || !M.gun || !M.root.visible) continue;
    for (const m of M.gun.children) {
      const all = m.userData.efcAll; if (!all || !m.visible || m.layers.mask === MASK_SHADOW) continue;
      const P = m.userData.efcMag, p = P.position, k = L.far && all[1] ? 1 : 0, whole = P.visible && (k === 1 || !(p.x || p.y || p.z));
      m.geometry = (whole ? all : m.userData.efcOwn)[k]; P.layers.mask = whole ? 0 : m.layers.mask;
    }
  }
};

/* ---------- The shadow ---------- */
/* A body's shadow shape with the gun's, on the gun's own bone */
function efcOneShadow(body, guns) {
  const C = efcOneKept(EFC_ONE.men, body);
  const key = guns.map((g) => g.id).join(); let g = C.get(key); if (g !== undefined) return g;
  const A = body.attributes, l = [body, ...guns];
  if (!l.every((x) => x.index && x.index.array.length && x.attributes.position.array.length)) { C.set(key, null); return null; }
  const nb = A.position.count, n = l.reduce((a, x) => a + x.attributes.position.count, 0), ni = l.reduce((a, x) => a + x.index.count, 0), idx = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  g = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); let v = 0, i = 0;
  for (const x of l) { pos.set(x.attributes.position.array, v * 3); const I = x.index.array; for (let k = 0; k < I.length; k++) idx[i++] = I[k] + v; v += x.attributes.position.count; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  for (const name of ['skinIndex', 'skinWeight']) {
    const B = A[name], S = B.itemSize, a = new B.array.constructor(n * S), one = !B.normalized ? 1 : B.array instanceof Uint16Array ? 65535 : 255; a.set(B.array);
    for (let k = nb; k < n; k++) a[k * S] = name === 'skinIndex' ? SOLDIER_NB : one;
    g.setAttribute(name, new THREE.BufferAttribute(a, S, B.normalized));
  }
  g.boundingSphere = body.boundingSphere.clone(); g.boundingSphere.radius += 0.5;
  const gone = () => { for (const x of guns) x.removeEventListener('dispose', gone); g.dispose(); C.delete(key); }; for (const x of guns) x.addEventListener('dispose', gone);
  C.set(key, g); return g;
}
/* What is known of one man's shadow in this list, on his body and his gun. Kept from picture to picture: a Map emptied and filled for each shadow map was a fifth
   of what the large memory cleanups had to collect (U03) */
const efcOneSceneShadow0 = efcSceneShadow, _oneL = []; let _oneAt = 0;
function efcOneOf(m) { const x = m.isSkinnedMesh ? m : m.parent, o = x && x.efcOne; return o && o.at === _oneAt && (o.lo === x || o.gun === x) ? o : null; }
efcSceneShadow = function (far, put) { // eslint-disable-line no-func-assign
  const bag = efcOneSceneShadow0(far, put), list = bag.children; if (EFC_ONE.off) return bag;
  _oneAt++; _oneL.length = 0;
  for (const e of entities) { const M = e.model; if (e.isPlayer || !M || !M.gun || !M.gun.visible || !M.lod || !M.lod.lo || M.lod.lo.skeleton.bones[SOLDIER_NB] !== M.gun) continue; const lo = M.lod.lo, o = lo.efcOne || (lo.efcOne = { at: 0, lo, gun: null, body: false, sh: [], ok: true, shadow: null }); o.at = _oneAt; o.gun = M.gun; o.body = false; o.sh.length = 0; o.ok = true; o.shadow = null; M.gun.efcOne = o; _oneL.push(o); }
  for (const m of list) {
    const o = efcOneOf(m); if (!o) continue;
    if (m === o.lo) o.body = true; else if (m.userData.gunLod === 'sh') { o.sh.push(m); const p = m.position; if (p.x || p.y || p.z) o.ok = false; }
  }
  // (a shape that cannot be made, its points are gone from memory: body and gun stay two things. Decided before the list is rewritten: it only ever gets shorter)
  for (const o of _oneL) if (o.body && o.ok && o.sh.length && !o.shadow && !(o.shadow = efcOneShadow(o.lo.geometry, o.sh.map((s) => s.geometry)))) o.ok = false;
  let n = 0;
  for (const m of list) {
    const o = m.isSkinnedMesh || m.userData.gunLod === 'sh' ? efcOneOf(m) : null;
    if (o && o.body && o.ok && o.sh.length) { if (m !== o.lo) continue; put(m, o.shadow); }
    list[n++] = m;
  }
  list.length = n; return bag;
};

/* ---------- Far men every other step ---------- */
/* efcAt: where he stood at his last pose. In between, everything that hangs from him (bones, joints, gun) goes the way he went */
const efcOneAnim0 = animSoldier, _oneD = new V3();
function efcOneFar(e) { const M = e.model; return !EFC_ONE.off && EFC_ANIML.on && !e.isPlayer && e.alive && M && M.efcAt && M.lod && M.lod.far && !M.rag; }
function efcOneSlide(M, d) { for (const b of M.bones) b.position.add(d); for (const j of M.J) j.add(d); if (M.gun) M.gun.position.add(d); M.efcAt.add(d); }
animSoldier = function (e, dt) { // eslint-disable-line no-func-assign
  const M = e.model, A = EFC_ANIML, owed = e.efcFarOwed || 0;
  if (!owed && dt < EFC_ONE.minDt && !A.both && efcOneFar(e) && !e.efcAnimOwed && !efcAnimUnseen(e)) {
    const d = _oneD.subVectors(e.pos, M.efcAt);
    if (d.lengthSq() < 0.25) { // (put elsewhere: posed at once)
      if (d.x || d.y || d.z) efcOneSlide(M, d);
      e.efcFarOwed = dt; EFC_ONE.slid++; return undefined;
    }
  }
  e.efcFarOwed = 0; if (e.efcBotOwed) e.efcSlid = true; // (posed outside his own step: his bones moved after all, 89i)
  const r = efcOneAnim0(e, dt + owed); if (M && !e.isPlayer) (M.efcAt || (M.efcAt = new V3())).copy(e.pos);
  return r;
};
/* The step he waits for (89h does the same for men nobody sees): he slides on as fast as he was going */
const efcOneBot0 = updateBot;
updateBot = function (b, dt, now) { // eslint-disable-line no-func-assign
  const A = EFC_ANIML;
  if (!b.efcBotOwed && b.id % 2 === A.turn && dt * 2 <= A.think && !b.off && !b.isRemote && efcOneFar(b) && !b.efcFarOwed && !efcAnimUnseen(b)) {
    b.efcBotOwed = dt; b.efcSlid = true; EFC_ONE.waited++; const v = b.vel; if (v.x || v.z) efcOneSlide(b.model, _oneD.set(v.x * dt, 0, v.z * dt));
    return undefined;
  }
  b.efcSlid = false; return efcOneBot0(b, dt, now);
};
