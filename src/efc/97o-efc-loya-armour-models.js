/* The Occupier's MRAP, wheeled APC and helicopter as real models (made for us in Magnific, 23 Dec 2026), in place of the code-built ones in 97, 94 and 08d. */

/* Baked by tools/dev/loya/build-armour.py into assets/scenery/loya-armour.glb: per kind a hull, a turret about its ring and the gun about
   its pivot, nose to +z, wheels on y 0, all on one picture. This file gives the two kinds of 97-efc-loya-vehicles.js their looks and the
   measures that go with them (arches, ring, muzzle); health, armour, driving, aim and the collision box stay as they were. Until the file
   is in, or without it (offline, failed), the box models stand in. The wheels are built here: the models have empty arches. */
const EFC_ARMOUR = {
  file: 'loya-armour', state: '', parts: null, at: null, map: null, geo: {}, parked: {}, m: null,
  // the map's own light: its three shadow cascades as one sun, and the baked light in the shade (without them a material gets three suns)
  get mat() { if (!this.m && this.map) { this.m = csmMaterial(volumeLit(new THREE.MeshStandardMaterial({ vertexColors: true, map: this.map, roughness: 0.85, metalness: 0.08 }))); this.m.userData.efcKeep = true; } return this.m; },
};
const EFC_ARMOUR_KIND = { mrap: { wheelR: 0.6, wheelX: 1.33, h: 2.85 }, apc: { wheelR: 0.5, wheelX: 1.33, h: 2.5 } };
const EFC_ARMOUR_WHITE = [0.5, 0.995]; // the plain white strip of the picture, for parts that only have a vertex colour

/* One look of a part: the vertex colours are white on the live vehicle; burnt out they blacken the paint, with rust where it burnt through */
function efcArmourLook(src, burnt, drop = 0) {
  const g = new THREE.BufferGeometry(), P = src.attributes.position, n = P.count, col = new Float32Array(n * 3).fill(1);
  for (const k of ['normal', 'uv']) g.setAttribute(k, src.attributes[k]);
  g.setIndex(src.index);
  if (!burnt) g.setAttribute('position', P);
  else {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      pos[i * 3] = x; pos[i * 3 + 1] = y - drop; pos[i * 3 + 2] = z;
      const rust = smoothstep(0.25, 0.8, Math.sin(x * 2.3 + z * 1.7) * Math.sin(y * 3.1 - z * 1.1 + 0.8) + 0.25 * Math.sin(z * 7 + y * 5)), soot = 0.09;
      col[i * 3] = lerp(soot, 0.42, rust); col[i * 3 + 1] = lerp(soot, 0.17, rust); col[i * 3 + 2] = lerp(soot, 0.09, rust);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere(); g.userData.efcKeep = true;
  return g;
}
/* Vertex-coloured parts ([geometry, colour, matrix], as for efcWmMerge) that can wear this file's material */
function efcArmourPlain(parts) {
  const g = efcWmMerge(parts), n = g.attributes.position.count, uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { uv[i * 2] = EFC_ARMOUR_WHITE[0]; uv[i * 2 + 1] = EFC_ARMOUR_WHITE[1]; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.userData.efcKeep = true;
  return g;
}
/* One axle: two tyres with a shoulder, a painted rim and a hub */
function efcArmourAxle(K, burnt) {
  const C = EFC_LM_APC, P = [], tyre = burnt ? C.char : C.tyre, r = K.wheelR;
  const Y = (rad, l, n, hex, x) => P.push([efcWmCyl(rad, l, n), hex, efcWmM(x, 0, 0, 0, 0, Math.PI / 2)]);
  for (const s of [-1, 1]) {
    Y(r, 0.28, 14, tyre, s * K.wheelX); Y(r * 0.92, 0.38, 14, tyre, s * K.wheelX);
    Y(r * 0.58, 0.4, 10, burnt ? C.rust : 0x5b5c49, s * K.wheelX); Y(r * 0.4, 0.42, 8, burnt ? C.char : EFC_VEH_COL.steel, s * K.wheelX); Y(r * 0.16, 0.48, 6, burnt ? C.rust : 0x5b5c49, s * K.wheelX);
  }
  Y(0.09, K.wheelX * 2, 6, burnt ? C.char : C.dark, 0);
  return efcArmourPlain(P);
}
/* Every geometry of a kind, once for the session; baseW and gunW: the burnt turret */
function efcArmourGeo(kind) {
  const A = EFC_ARMOUR, K = EFC_VEH_KINDS[kind], p = (part) => A.parts[kind + '_' + part];
  return A.geo[kind] || (A.geo[kind] = {
    hull: efcArmourLook(p('hull')), wreck: efcArmourLook(p('hull'), true, 0.14), base: efcArmourLook(p('base')), baseW: efcArmourLook(p('base'), true),
    gun: efcArmourLook(p('gun')), gunW: efcArmourLook(p('gun'), true), axle: efcArmourAxle(K, false), axleW: efcArmourAxle(K, true),
  });
}
function efcArmourKind(kind) {
  const E = EFC_ARMOUR.at[kind];
  // a new entry, not a changed one: a vehicle that already drives keeps the measures of the model it wears
  EFC_VEH_KINDS[kind] = Object.assign({}, EFC_VEH_KINDS[kind], EFC_ARMOUR_KIND[kind], {
    wheels: E.wheels, turretAt: E.turretAt, gunY: E.gunAt[1], barrel: E.barrel,
    geo: () => efcArmourGeo(kind), material: () => EFC_ARMOUR.mat,
    onMake(V) { V.gun.position.set(...E.gunAt); V.armour = true; },
    onKill(V) { if (!V.armour) return; const G = efcArmourGeo(kind); V.turret.children[0].geometry = G.baseW; V.gun.children[0].geometry = G.gunW; },
  });
  delete EFC_VEH.geo[kind];
}

/* ---------- The APCs that stand on the maps (efcLmApc, 94-efc-loya-mapkit.js) ---------- */
/* One mesh, whole or burnt out with its turret on the ground beside it; null until the model is in */
function efcArmourParked(wreck) {
  const A = EFC_ARMOUR, key = wreck ? 'wreck' : 'whole';
  if (A.state !== 'ready') return null;
  if (!A.parked[key]) {
    const K = EFC_VEH_KINDS.apc, G = efcArmourGeo('apc'), E = A.at.apc, T = wreck ? efcWmM(2.9, 0.75, -0.8, 0.25, 0.9, -1.1) : efcWmM(...E.turretAt);
    const list = [[G[wreck ? 'wreck' : 'hull'], new THREE.Matrix4()], [G[wreck ? 'baseW' : 'base'], T], [G[wreck ? 'gunW' : 'gun'], T.clone().multiply(efcWmM(...E.gunAt))]];
    for (const z of K.wheels) list.push([G[wreck ? 'axleW' : 'axle'], efcWmM(0, K.wheelR - (wreck ? 0.14 : 0), z)]);
    const o = { position: [], normal: [], uv: [], color: [] }, v = new THREE.Vector3();
    for (const [g, m] of list) {
      const Q = g.attributes, I = g.index, n = I ? I.count : Q.position.count;
      for (let i = 0; i < n; i++) {
        const k = I ? I.getX(i) : i;
        v.fromBufferAttribute(Q.position, k).applyMatrix4(m); o.position.push(v.x, v.y, v.z);
        v.fromBufferAttribute(Q.normal, k).transformDirection(m); o.normal.push(v.x, v.y, v.z);
        o.uv.push(Q.uv.getX(k), Q.uv.getY(k)); o.color.push(Q.color.getX(k), Q.color.getY(k), Q.color.getZ(k));
      }
    }
    const g = (A.parked[key] = new THREE.BufferGeometry());
    for (const k of Object.keys(o)) g.setAttribute(k, new THREE.Float32BufferAttribute(o[k], k === 'uv' ? 2 : 3));
    g.computeBoundingSphere(); g.userData.efcKeep = true;
  }
  return new THREE.Mesh(A.parked[key].clone(), A.mat); // a copy: the map frees its own geometries when it goes
}

/* ---------- The helicopter (fly-overs, the intro's fleet, the wreck on every map) ---------- */
/* Takes the place of the hull in the engine's own kit (heliGeometry, 08d-heli.js), so everything that flies or lies as a wreck uses it;
   rotors, their speed and the sound stay the engine's. mast, tail: where the model has its hubs. The kit's canopy is part of the hull's
   picture now: its own mesh shrinks to a speck inside the hull. low: hull points that tell the wreck where the ground is (91c) */
const EFC_ARMOUR_HELI = { mast: 2.36, tail: [0.3, 2.02, 5.86] };
function efcArmourHeli() {
  if (typeof heliGeometry !== 'function') return;
  const E = EFC_ARMOUR_HELI, H = heliGeometry(), src = EFC_ARMOUR.parts.heli, P = src.attributes.position, up = E.mast - HELI_ROTOR.y, low = [];
  H.gRotor = H.gRotor.clone().translate(0, up, 0); H.disc = H.disc.clone().translate(0, up, 0);
  HELI_ROTOR.y = E.mast; HELI_ROTOR.tail = E.tail;
  H.gBody = efcArmourLook(src);
  H.gDark = efcWmMerge([[efcWmCyl(0.1, 0.7, 10), 0xffffff, efcWmM(0, E.mast - 0.3, 0)], [efcWmCyl(0.26, 0.12, 10), 0xffffff, efcWmM(0, E.mast - 0.5, 0)]]);
  H.gGlass = new THREE.BoxGeometry(0.01, 0.01, 0.01);
  for (const g of [H.gDark, H.gGlass]) g.userData.efcKeep = true;
  H.body = csmMaterial(new THREE.MeshStandardMaterial({ map: EFC_ARMOUR.map, vertexColors: true, roughness: 0.75, metalness: 0.1, envMapIntensity: 0.75 }));
  for (let i = 0; i < P.count; i += 7) if (Math.abs(P.getX(i)) < 0.95 && P.getY(i) > -1.5) low.push([P.getX(i), P.getY(i), P.getZ(i)]);
  H.low = low; EFC_GUNSHIP.mats = null;
}

/* ---------- Loading ---------- */
function efcArmourRead(f) {
  const A = EFC_ARMOUR, parts = {}, at = {};
  let map = null;
  f.scene.traverse((o) => {
    if (!o.isMesh) return;
    parts[o.name] = o.geometry; map = o.material.map || map;
    if (o.userData.turretAt) at[o.name.split('_')[0]] = o.userData;
  });
  for (const kind of Object.keys(EFC_ARMOUR_KIND)) for (const k of ['hull', 'base', 'gun']) if (!parts[kind + '_' + k] || !at[kind]) throw new Error('no ' + kind + ' ' + k);
  if (!map || !parts.heli) throw new Error(map ? 'no heli' : 'no picture');
  map.anisotropy = 4; map.userData.efcKeep = true;
  A.parts = parts; A.at = at; A.map = map;
}
function efcArmourLoad() {
  const A = EFC_ARMOUR, url = efcGlbGunUrls()[A.file];
  if (A.state || !url || typeof THREE.GLTFLoader !== 'function') return;
  A.state = 'loading';
  new THREE.GLTFLoader().load(url, (f) => {
    try { efcArmourRead(f); for (const kind of Object.keys(EFC_ARMOUR_KIND)) efcArmourKind(kind); efcArmourHeli(); A.state = 'ready'; efcEmit('armour:ready'); }
    catch (e) { A.state = 'failed'; console.error('[efc] armour: could not read the models', e); }
  }, undefined, (e) => { A.state = 'failed'; console.warn('[efc] armour: ' + (e && e.message)); });
}
efcArmourLoad();
